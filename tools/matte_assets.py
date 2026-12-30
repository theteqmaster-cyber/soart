#!/usr/bin/env python3
"""
matte_assets.py — Zero-Token Surgical Chroma-Cyan (#48E5FF) Alpha Matting & Despill Tool for SoarT

Converts flat chroma-cyan keyed painterly plates into clean anti-aliased RGBA PNGs with:
  - Soft chroma-distance alpha ramp (no harsh jagged binary edges!)
  - Cyan edge despill (eliminates cyan fringe/halos on rigging, hair, wood mullions, and cream sails!)
  - Safe preservation of warm wood, dark navy coats, cream parchment sails, brass, and skin tones.
  - Visual proof preview composited over deep twilight sea for instant verification.
"""
import os
import sys
import numpy as np
from PIL import Image, ImageFilter

ART_DIR = "/var/www/html/soart/assets/art"
BRAIN_DIR = "/home/mphatic/.gemini/antigravity/brain/1e68ae10-b683-4a2e-927f-322d64c416f3"

JOBS = [
    ("captains_cabin_scene_1798249297063.jpg", "z1_cabin.png", "cabin_window"),
    ("bow_forward_deck_foreground_plate_v2_1798249319704.jpg", "z1_bow.png", "full_cyan"),
    ("quarterdeck_stern_plate_v2_1798249314678.jpg", "z1_stern.png", "full_cyan"),
    ("carybrl_ship_side_profile_painterly_1798249301839.jpg", "z1_carybrl_side.png", "full_cyan"),
]


def matte_cyan(img: Image.Image, mode: str) -> Image.Image:
    arr = np.asarray(img.convert("RGB"), dtype=np.float32)
    h, w, _ = arr.shape
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # Sample exact key cyan color from top-left pixel (for full_cyan) or window pane center (for cabin_window)
    if mode == "cabin_window":
        # Window pane lies roughly at (0.37*w, 0.35*h)
        sy, sx = int(h * 0.35), int(w * 0.37)
        key_rgb = arr[sy, sx]
    else:
        key_rgb = arr[12, 12]

    # Cyan-ness metric:
    # True chroma-cyan has high G and high B, and MUCH lower R than both G and B.
    # Warm timber, brass, skin, cream sails, and dark navy coats NEVER have (min(G,B) - R) high!
    cyan_excess = np.minimum(g, b) - r
    # Also compute Euclidean distance to sampled key cyan
    dist_key = np.sqrt((r - key_rgb[0])**2 + (g - key_rgb[1])**2 + (b - key_rgb[2])**2)

    # Soft alpha mask:
    #   alpha = 0 (transparent) where pixel is strongly cyan (cyan_excess > 62 and dist_key < 115)
    #   alpha = 1 (opaque)      where pixel is NOT cyan (cyan_excess < 18 or dist_key > 165)
    # Smooth linear ramp in between for anti-aliased hair, rigging ropes, and mullions!
    t_excess = np.clip((cyan_excess - 18.0) / 48.0, 0.0, 1.0)
    t_dist   = np.clip((160.0 - dist_key) / 60.0, 0.0, 1.0)
    key_prob = t_excess * t_dist

    # For cabin_window, restrict keying strictly to the window bounding box so nothing in the cabin can ever be touched!
    if mode == "cabin_window":
        roi = np.zeros((h, w), dtype=np.float32)
        roi[int(h * 0.24):int(h * 0.62), int(w * 0.28):int(w * 0.72)] = 1.0
        key_prob *= roi

    alpha = np.clip(1.0 - key_prob, 0.0, 1.0)

    # Gentle cyan edge despill on semi-transparent boundary pixels & adjacent edge pixels
    # Clamps excess G and B down toward R + small cool tolerance so zero turquoise halo shows over dark night skies!
    edge_zone = (alpha < 0.995) | (cyan_excess > 12.0)
    if mode == "cabin_window":
        roi_bool = np.zeros((h, w), dtype=bool)
        roi_bool[int(h * 0.23):int(h * 0.63), int(w * 0.27):int(w * 0.73)] = True
        edge_zone = edge_zone & roi_bool

    # Despill strength stronger where cyan_excess is positive
    spill = np.clip((np.minimum(g, b) - r - 6.0), 0.0, 255.0)
    despill_mask = edge_zone.astype(np.float32)
    r_out = np.clip(r + spill * 0.12 * despill_mask, 0, 255)
    g_out = np.clip(g - spill * 0.78 * despill_mask, 0, 255)
    b_out = np.clip(b - spill * 0.88 * despill_mask, 0, 255)

    # Subtle 0.6px alpha smoothing to prevent crisp staircase artifacts while keeping rigging lines sharp
    alpha_img = Image.fromarray((alpha * 255).astype(np.uint8), mode="L")
    alpha_smooth = np.asarray(alpha_img.filter(ImageFilter.GaussianBlur(radius=0.55)), dtype=np.float32) / 255.0
    # Preserve solid interior opacity (don't blur opaque core down)
    alpha_final = np.where(alpha > 0.98, 1.0, np.where(alpha < 0.02, 0.0, alpha_smooth))

    rgba = np.stack([
        r_out.astype(np.uint8),
        g_out.astype(np.uint8),
        b_out.astype(np.uint8),
        (alpha_final * 255).astype(np.uint8),
    ], axis=-1)

    return Image.fromarray(rgba, mode="RGBA")


def main():
    os.makedirs(ART_DIR, exist_ok=True)
    preview_dir = os.path.join(BRAIN_DIR, "scratch", "matte_previews")
    os.makedirs(preview_dir, exist_ok=True)

    # Build a dark golden-twilight ocean backdrop to visually stress-test edge quality!
    for src_name, dst_name, mode in JOBS:
        src_path = os.path.join(BRAIN_DIR, src_name)
        if not os.path.exists(src_path):
            print(f"[SKIP] Missing {src_path}")
            continue
        img = Image.open(src_path)
        w, h = img.size
        out = matte_cyan(img, mode)

        # Save cleanly at crisp 1600px max width (keeps loading fast while super crisp on 1080p/4K!)
        if w > 1600:
            nh = int(round(h * (1600 / w)))
            out = out.resize((1600, nh), Image.Resampling.LANCZOS)

        dst_path = os.path.join(ART_DIR, dst_name)
        out.save(dst_path, format="PNG", optimize=True)

        # Compute transparency stats
        a = np.asarray(out)[:, :, 3]
        trans_pct = (a < 20).mean() * 100.0
        print(f"[OK] {dst_name}: {out.size[0]}x{out.size[1]} ({os.path.getsize(dst_path)//1024} KB), transparent={trans_pct:.1f}%")

        # Save proof composite over dark twilight gradient so we can inspect edges directly!
        pw, ph = out.size
        bg = np.zeros((ph, pw, 3), dtype=np.uint8)
        for y in range(ph):
            frac = y / ph
            if frac < 0.52:
                # Twilight sky
                t = frac / 0.52
                bg[y, :, 0] = int(12 + t * 95)
                bg[y, :, 1] = int(20 + t * 65)
                bg[y, :, 2] = int(42 + t * 48)
            else:
                # Deep twilight sea
                t = (frac - 0.52) / 0.48
                bg[y, :, 0] = int(16 - t * 10)
                bg[y, :, 1] = int(48 - t * 28)
                bg[y, :, 2] = int(68 - t * 38)
        comp = Image.fromarray(bg, mode="RGB").convert("RGBA")
        comp.alpha_composite(out)
        comp.convert("RGB").save(os.path.join(preview_dir, f"preview_{dst_name.replace('.png', '.jpg')}"), quality=88)


if __name__ == "__main__":
    main()
