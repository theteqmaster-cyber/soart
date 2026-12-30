#!/usr/bin/env python3
"""
pack_forward_cycle.py — Curates, optimizes (1600x900), corner-crops baked labels,
and punches clean stern-window alpha cutouts for SoarT's complete Forward Cycle
(Zones 1-4 + Interlude Underground Hallway) from `/var/www/html/soart/SoarT - Zone 1/`.

Leaves the original `SoarT - Zone 1/` folder 100% untouched (Reverse / Act III / Act IV parked safely).
"""
import os
import glob
import numpy as np
from PIL import Image, ImageFilter

SRC_DIR = "/var/www/html/soart/SoarT - Zone 1"
OUT_DIR = "/var/www/html/soart/assets/art/forward"
PREVIEW_DIR = "/home/mphatic/.gemini/antigravity/brain/1e68ae10-b683-4a2e-927f-322d64c416f3/scratch/forward_previews"

TARGET_W = 1600
TARGET_H = 900


def find_src(hash_suffix: str) -> str:
    matches = glob.glob(os.path.join(SRC_DIR, f"*{hash_suffix}.*"))
    if not matches:
        raise FileNotFoundError(f"Could not find source with suffix {hash_suffix} in {SRC_DIR}")
    return matches[0]


def export_jpg(hash_suffix: str, out_name: str, crop_margin: float = 0.0):
    src = find_src(hash_suffix)
    im = Image.open(src).convert("RGB")
    w, h = im.size
    if crop_margin > 0.0:
        mx = int(w * crop_margin)
        my = int(h * crop_margin)
        im = im.crop((mx, my, w - mx, h - my))
    im = im.resize((TARGET_W, TARGET_H), Image.Resampling.LANCZOS)
    dst = os.path.join(OUT_DIR, out_name)
    im.save(dst, format="JPEG", quality=86, optimize=True, progressive=True)
    print(f"[JPG] {out_name:28s} <- {os.path.basename(src)[:42]} ({os.path.getsize(dst)//1024} KB)")


def punch_cabin_window(hash_suffix: str, out_name: str, roi_box: tuple, circle_protects: list, flood_seeds: list = None):
    """
    Surgical window-pane cutout for warm oak Cabin plates (#17 & #12):
    Uses connected-component flood-fill from clean glass pane interiors + luminance/warmth keying
    so window cutouts hug wooden mullions, the glass orb, the lantern wire, AND the Captain's
    exact hair/coat silhouette with ZERO rectangular mask edges!
    """
    from collections import deque
    src = find_src(hash_suffix)
    im = Image.open(src).convert("RGB").resize((TARGET_W, TARGET_H), Image.Resampling.LANCZOS)
    arr = np.asarray(im, dtype=np.float32)
    h, w, _ = arr.shape
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    x0, y0, x1, y1 = roi_box
    roi = np.zeros((h, w), dtype=bool)
    roi[int(h * y0):int(h * y1), int(w * x0):int(w * x1)] = True

    # Protect circular props (like the crystal orb on the sill) tightly with exact circles!
    yy, xx = np.ogrid[:h, :w]
    for (cx, cy, rx, ry) in circle_protects:
        dist2 = ((xx - cx * w) / (rx * w))**2 + ((yy - cy * h) / (ry * h))**2
        roi[dist2 <= 1.0] = False

    warmth = r - b
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    cool_bright = np.maximum(g, b)

    # Glass pane likelihood: cool bright turquoise sea OR bright pale sky (never warm wood, never dark navy coat!)
    t_cool = np.clip((12.0 - warmth) / 18.0, 0.0, 1.0)
    t_lum  = np.clip((cool_bright - 142.0) / 36.0, 0.0, 1.0)
    sky_white = np.clip((lum - 188.0) / 28.0, 0.0, 1.0) * np.clip((18.0 - warmth) / 14.0, 0.0, 1.0)
    pane_prob = np.maximum(t_cool * t_lum, sky_white) * roi.astype(np.float32)

    # If flood_seeds provided (e.g. #12 where Captain stands right in front of the window),
    # flood-fill ONLY connected bright glass regions so Captain's bright collar highlights stay 100% solid!
    if flood_seeds:
        passable = (pane_prob > 0.12)
        visited = np.zeros((h, w), dtype=bool)
        q = deque()
        for (sx, sy) in flood_seeds:
            ix, iy = int(sx * w), int(sy * h)
            if 0 <= ix < w and 0 <= iy < h and passable[iy, ix]:
                visited[iy, ix] = True
                q.append((iy, ix))
        while q:
            cy_, cx_ = q.popleft()
            for ny, nx in ((cy_-1, cx_), (cy_+1, cx_), (cy_, cx_-1), (cy_, cx_+1)):
                if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and passable[ny, nx]:
                    visited[ny, nx] = True
                    q.append((ny, nx))
        # Dilate visited by 1px to include smooth anti-aliased edge pixels
        v_img = Image.fromarray((visited * 255).astype(np.uint8), mode="L").filter(ImageFilter.MaxFilter(3))
        pane_prob *= (np.asarray(v_img, dtype=np.float32) / 255.0)

    alpha = np.clip(1.0 - pane_prob, 0.0, 1.0)
    a_img = Image.fromarray((alpha * 255).astype(np.uint8), mode="L")
    a_blur = np.asarray(a_img.filter(ImageFilter.GaussianBlur(radius=0.65)), dtype=np.float32) / 255.0
    alpha_final = np.where(alpha > 0.96, 1.0, np.where(alpha < 0.04, 0.0, a_blur))

    edge = (alpha_final < 0.98) & (alpha_final > 0.02)
    b_out = np.where(edge, np.minimum(b, r * 0.95 + 12), b)
    g_out = np.where(edge, np.minimum(g, r * 0.98 + 14), g)

    rgba = np.stack([
        r.astype(np.uint8),
        g_out.astype(np.uint8),
        b_out.astype(np.uint8),
        (alpha_final * 255).astype(np.uint8),
    ], axis=-1)

    out_im = Image.fromarray(rgba, mode="RGBA")
    dst = os.path.join(OUT_DIR, out_name)
    out_im.save(dst, format="PNG", optimize=True)
    trans_pct = (alpha_final < 0.1).mean() * 100.0
    print(f"[PNG] {out_name:28s} <- {os.path.basename(src)[:42]} ({os.path.getsize(dst)//1024} KB, window={trans_pct:.1f}%)")

    bg = np.zeros((TARGET_H, TARGET_W, 3), dtype=np.uint8)
    for y in range(TARGET_H):
        f = y / TARGET_H
        if f < 0.36:
            t = f / 0.36
            bg[y, :, 0] = int(18 + t * 185)
            bg[y, :, 1] = int(26 + t * 92)
            bg[y, :, 2] = int(58 + t * 42)
        else:
            t = (f - 0.36) / 0.64
            bg[y, :, 0] = int(22 - t * 14)
            bg[y, :, 1] = int(68 - t * 38)
            bg[y, :, 2] = int(95 - t * 48)
    comp = Image.fromarray(bg, mode="RGB").convert("RGBA")
    comp.alpha_composite(out_im)
    comp.convert("RGB").save(os.path.join(PREVIEW_DIR, f"preview_{out_name.replace('.png', '.jpg')}"), quality=88)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(PREVIEW_DIR, exist_ok=True)

    # 1. Cabin Interactive Plates (Live Stern Window Cutouts — ZERO rectangular artifacts!)
    # #17 Captain writing at desk: tight circular mask ONLY over the crystal orb (0.553, 0.377), lantern wire stays naturally dark!
    punch_cabin_window(
        "48788805", "cabin_writing.png",
        roi_box=(0.53, 0.12, 0.92, 0.43),
        circle_protects=[(0.554, 0.378, 0.032, 0.060)],
        flood_seeds=[(0.59, 0.22), (0.59, 0.35), (0.72, 0.22), (0.72, 0.35), (0.85, 0.22), (0.85, 0.35), (0.89, 0.35)]
    )
    # #12 Captain standing at window (Thread of Time stasis!): flood-fill every pane right up to Captain's beanie & coat!
    punch_cabin_window(
        "738f3695", "cabin_standing.png",
        roi_box=(0.51, 0.08, 0.96, 0.60),
        circle_protects=[],
        flood_seeds=[
            (0.54, 0.27), (0.54, 0.38), (0.54, 0.48),
            (0.57, 0.27), (0.57, 0.38), (0.57, 0.48),
            (0.61, 0.25), (0.74, 0.25), (0.74, 0.44), (0.69, 0.44),
            (0.85, 0.20), (0.85, 0.36), (0.85, 0.50),
            (0.92, 0.20), (0.92, 0.36), (0.92, 0.50),
        ]
    )
    # #05 Empty Cabin reference (useful for Orb Shelf backdrop lean-in!)
    export_jpg("5acc9563", "cabin_shelf_bg.jpg")

    # 2. Exterior Camera Views (Bow, Stern, Side Profile across Forward Zones 1 -> 4!)
    export_jpg("5df4eb74", "view_bow_z1.jpg")             # #45 Sunlit Carybrl bow + Captain
    export_jpg("cf9fcca9", "view_bow_deep.jpg")           # #15 Open ocean bow view
    export_jpg("62b3f718", "view_stern_twilight.jpg")     # #44 Carybrl stern helm + lantern + gulls + port sparks
    export_jpg("a51deee2", "view_stern_dusk.jpg")         # #67 Carybrl stern dusk wake

    # Zone 1 Side & Coastal Vistas
    export_jpg("97813a17", "side_z1_ship_a.jpg")          # #62 Carybrl golden swells
    export_jpg("7fd161f9", "side_z1_ship_b.jpg")          # #97 Carybrl warm afternoon
    export_jpg("e3125e50", "side_z1_ship_c.jpg")          # #98 Carybrl turquoise swells
    export_jpg("30f68f9c", "vista_z1_village_a.jpg")      # #31 Mediterranean fishing village
    export_jpg("2f83074f", "vista_z1_village_b.jpg")      # #32 Dawn coastal village

    # Zone 2 Side & Superstition Vistas
    export_jpg("fd637c32", "side_z2_ship.jpg", crop_margin=0.06)  # #63 Lantern-lit Superstition Sea (cropped clean!)
    export_jpg("a97a64d2", "vista_z2_market.jpg")         # #33 Floating mangrove market
    export_jpg("7e02b7cf", "vista_z2_shrines.jpg")        # #42 Cliffside shrines & tide lanterns
    export_jpg("5c6950fc", "vista_z2_monuments.jpg")      # #50 Sea-creature stone monuments

    # Zone 3 Side & Cursed Sea Vistas
    export_jpg("93125fa2", "side_z3_ship.jpg")            # #57 Eclipse bioluminescent Carybrl
    export_jpg("161735b2", "vista_z3_turtle.jpg")         # #02 Giant breathing turtle island
    export_jpg("6171413e", "vista_z3_floating.jpg")       # #04 Floating eclipse waterfall islands
    export_jpg("3514de66", "vista_z3_empty.jpg")          # #28 Empty moonlit village

    # Zone 4 Side & Captain's Sea Vistas
    export_jpg("4460c089", "side_z4_ship.jpg")            # #61 Silver mirror water Carybrl
    export_jpg("df7f4b36", "vista_z4_lighthouse.jpg", crop_margin=0.06)  # #43 Pale lighthouse (cropped clean!)
    export_jpg("9b194815", "vista_z4_coast.jpg")          # #58 Misty stone coast

    # 3. All 14 Forward Circle Orb Events (F01..F14) + Interlude (I01..I02)
    export_jpg("5f4445e5", "orb_F01.jpg")                 # #89 Soul Borrowing (glowing golden forehead mark!)
    export_jpg("28312f86", "orb_F02.jpg")                 # #91 Tall-masted white Gov. frigate firing cannons!
    export_jpg("fb7faa40", "orb_F03_a.jpg")               # #84 Bowing & floating offering boat (shot 1)
    export_jpg("930fbe5c", "orb_F03_b.jpg")               # #85 Villagers launching offering toward Carybrl (shot 2)
    export_jpg("bd421830", "orb_F04.jpg")                 # #82 Vice Captain handing provisions to leaving crewman
    export_jpg("6752cb3b", "orb_F05.jpg")                 # #47 Cloaked spy handing wax-sealed letter on foggy pier
    export_jpg("6d479713", "orb_F06_a.jpg")               # #86 Mask Village at dusk (shot 1)
    export_jpg("f4216680", "orb_F06_b.jpg")               # #87 Melting face reaching for wooden mask (shot 2)
    export_jpg("cabd25ad", "orb_F07_a.jpg")               # #01 Sunken Cadryla temple glowing doorway (shot 1)
    export_jpg("691f9aec", "orb_F07_b.jpg")               # #75 Drowned statues & floating offerings (shot 2)
    export_jpg("335b19e1", "orb_F08.jpg")                 # #94 Siren diving under oversized moon as VC watches
    export_jpg("c880028c", "orb_F09_a.jpg")               # #25 Colossal glowing eye under Carybrl keel (shot 1)
    export_jpg("312ce5bc", "orb_F09_b.jpg")               # #26 Eye studying Vice Captain under suspended rain (shot 2)
    export_jpg("e5445d71", "orb_F10.jpg")                 # #93 Generations of wanted posters of Beanie Captain
    export_jpg("9b194815", "orb_F11.jpg")                 # #58 Wooden Carybrl pushed away from quiet misty shore (temp until wooden-pier regen)
    export_jpg("8d4d5071", "orb_F12.jpg")                 # #29 Vice Captain laying flowers at Crew Graveyard + empty grave
    export_jpg("e251cad3", "orb_F13.jpg")                 # #10 Captain jolting awake at desk, Vice Captain in doorway!
    export_jpg("410e5be2", "orb_I01_a.jpg")               # #77 Underground Hallway cracked church mural (shot 1)
    export_jpg("e6923ed1", "orb_I01_b.jpg")               # #78 Closer view of 2 men, keys, sword & Reverse Compass (shot 2)
    export_jpg("eed19775", "orb_I02.jpg")                 # #20 Captain & Vice Captain watching Compass flip beside Orb Shelf!

    total_kb = sum(os.path.getsize(os.path.join(OUT_DIR, f)) for f in os.listdir(OUT_DIR)) // 1024
    print(f"\nDONE! Packed {len(os.listdir(OUT_DIR))} Forward Cycle assets -> {OUT_DIR} ({total_kb/1024:.1f} MB total)")


if __name__ == "__main__":
    main()
