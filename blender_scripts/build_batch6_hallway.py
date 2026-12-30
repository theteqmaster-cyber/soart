"""
build_batch6_hallway.py — Batch 6 Interlude Hero Scene: The Underground Hallway Sanctuary (I01 & I02).

Builds and exports:
 33. scene_underground_hallway.glb —
     Cracked descending stone staircase, vaulted abandoned church-like Underground Stone Sanctuary
     with tall ribbed gothic pillars, dark water puddle reflection plane, and the Sculpted Relief
     Ancient History Mural Wall depicting:
       * Two Opposing Leaders facing over tiny crowds (First Leader vs First Guardian)
       * Four Sculpted Golden Keys of SoarT in one hand
       * An Unfamiliar Ancient Blade in the other hand
       * The Brass Special Compass carved directly between them
       * Stone Inscription Plinth beneath ("To reverse is to learn what was.")
"""

import os
import sys
import math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk


def build_underground_hallway():
    sk.reset_scene()
    root = sk.make_empty("Scene_UndergroundHallway_Root")

    # ── 1. CRACKED FLAGSTONE FLOOR + SHALLOW DRIPPING WATER PUDDLE (Y: -8 .. +8, X: -4.5 .. +4.5) ──
    for iy in range(10):
        for ix in range(5):
            fx = -3.6 + ix * 1.8
            fy = -6.8 + iy * 1.6
            mat = "stone_dark" if (ix + iy) % 2 == 0 else "stone_grey"
            sk.add_box(f"Flagstone_{ix}_{iy}", (1.74, 1.54, 0.14),
                       loc=(fx, fy, -0.07 + ((ix*3+iy) % 3) * 0.008), mat=mat, parent=root, bevel=0.015)

    # Descending cracked stone entrance staircase at rear (Y = -8.5 .. -5.8)
    for st in range(6):
        sk.add_box(f"EntryStep_{st}", (3.4, 0.58, 0.34),
                   loc=(0, -6.2 - st * 0.56, 0.15 + st * 0.32), mat="stone_grey", parent=root, bevel=0.02)

    # Shallow mirror-dark rainwater puddle catching mural & ember light
    sk.add_cyl("Floor_Puddle", 2.1, 2.1, 0.01, 12, loc=(0.2, 2.2, 0.015), mat="glass_clear", parent=root, alpha=0.55)

    # ── 2. VAULTED CHURCH-LIKE STONE PILLARS, ARCHES & SIDE WALLS ──
    for side in (-1, 1):
        sk.add_box(f"HallWall_{side}", (0.45, 16.5, 6.2), loc=(side * 4.45, 0.2, 3.0), mat="stone_dark", parent=root)
        for idx, py in enumerate([-4.2, -1.4, 1.4, 4.2]):
            # Tall faceted gothic stone column + plinth + capital
            sk.add_box(f"ColBase_{side}_{idx}", (0.85, 0.85, 0.55), loc=(side * 3.55, py, 0.28), mat="stone_grey", parent=root, bevel=0.03)
            sk.add_cyl(f"Column_{side}_{idx}", 0.34, 0.30, 5.2, 8, loc=(side * 3.55, py, 3.05), mat="stone_grey", parent=root)
            sk.add_tapered_box(f"ColCap_{side}_{idx}", (0.65, 0.65), (0.95, 0.95), 0.45, loc=(side * 3.55, py, 5.82), mat="stone_grey", parent=root, bevel=0.03)
            # Ribbed vault arch spanning overhead across the nave!
            if side == -1:
                arch_pts = [
                    (-3.55, py, 5.95), (-2.4, py, 6.95), (-1.1, py, 7.55),
                    (0.0, py, 7.82), (1.1, py, 7.55), (2.4, py, 6.95), (3.55, py, 5.95)
                ]
                sk.add_tube(f"VaultArch_{idx}", arch_pts, radius=0.22, segs=6, mat="stone_dark", parent=root)

    # Vaulted Stone Roof Slabs
    for side in (-1, 1):
        sk.add_box(f"VaultRoof_{side}", (5.2, 16.5, 0.35), loc=(side * 2.1, 0.2, 7.15), rot=(0, side * 0.44, 0), mat="stone_dark", parent=root)

    # ── 3. HERO SCULPTED ANCIENT HISTORY MURAL WALL (Y = +7.4 — Centerpiece of I01 & I02!) ──
    mural = sk.make_empty("Ancient_Mural_Wall", loc=(0, 7.4, 0), parent=root)
    sk.add_box("Mural_BackWall", (9.2, 0.65, 7.8), loc=(0, 0.25, 3.8), mat="stone_dark", parent=mural)
    # Recessed framed sanctuary niche for the Relief Mural
    sk.add_box("Mural_Slab", (6.6, 0.25, 4.4), loc=(0, -0.08, 3.85), mat="stone_grey", parent=mural, bevel=0.06)
    for sx in (-3.45, 3.45):
        sk.add_box(f"Mural_FrameV_{sx}", (0.35, 0.45, 4.8), loc=(sx, -0.16, 3.85), mat="stone_moss", parent=mural, bevel=0.04)
    sk.add_box("Mural_FrameTop", (7.3, 0.50, 0.42), loc=(0, -0.18, 6.22), mat="stone_moss", parent=mural, bevel=0.04)

    # LEFT RELIEF FIGURE: The First Leader (holding 4 Sculpted Golden KEYS OF SOART!)
    fl = sk.make_empty("Mural_FirstLeader", loc=(-1.75, -0.25, 3.65), parent=mural)
    sk.add_tapered_box("FL_Body", (0.72, 0.16), (0.58, 0.16), 1.85, loc=(0, 0, 0), mat="stone_white", parent=fl, bevel=0.03)
    sk.add_ico("FL_Head", 0.24, 1, loc=(0, -0.02, 1.18), scale=(1.0, 0.5, 1.15), mat="stone_white", parent=fl)
    sk.add_box("FL_ArmOut", (0.78, 0.12, 0.18), loc=(0.52, -0.04, 0.42), rot=(0, 0.12, 0), mat="stone_white", parent=fl)
    # Four Glowing Golden Keys of SoarT fanned in the Leader's outstretched hand!
    for k in range(4):
        ang = -0.45 + k * 0.30
        key_p = sk.make_empty(f"Key_SoarT_{k}", loc=(0.92, -0.10, 0.52), rot=(0, ang, 0), parent=fl)
        sk.add_cyl(f"KeyRing_{k}", 0.08, 0.08, 0.04, 6, loc=(0, 0, 0.42), rot=(math.pi / 2, 0, 0), mat="orb_amber", parent=key_p)
        sk.add_box(f"KeyShaft_{k}", (0.045, 0.04, 0.38), loc=(0, 0, 0.18), mat="orb_amber", parent=key_p)
        sk.add_box(f"KeyBit_{k}", (0.11, 0.04, 0.06), loc=(0.05, 0, 0.05), mat="orb_amber", parent=key_p)

    # RIGHT RELIEF FIGURE: The First Guardian (holding the Unfamiliar Ancient Sea Blade!)
    fg = sk.make_empty("Mural_FirstGuardian", loc=(1.75, -0.25, 3.65), parent=mural)
    sk.add_tapered_box("FG_Body", (0.78, 0.18), (0.68, 0.18), 1.98, loc=(0, 0, 0.04), mat="thalori_skin", parent=fg, bevel=0.03)
    sk.add_ico("FG_Head", 0.25, 1, loc=(0, -0.02, 1.24), scale=(1.0, 0.5, 1.2), mat="thalori_skin", parent=fg)
    sk.add_box("FG_ArmOut", (0.82, 0.14, 0.20), loc=(-0.54, -0.04, 0.46), rot=(0, -0.14, 0), mat="thalori_skin", parent=fg)
    # Unfamiliar Ancient Guardian Blade!
    sk.add_tapered_box("FG_AncientBlade", (0.14, 0.06), (0.03, 0.04), 1.48, loc=(-0.98, -0.10, 0.85), rot=(0, 0.28, 0), mat="thalori_glow", parent=fg)

    # CENTER RELIEF: Carved Brass Special Compass glowing between the Two Leaders!
    sk.add_cyl("Mural_CompassRing", 0.52, 0.52, 0.14, 12, loc=(0, -0.24, 3.95), rot=(math.pi / 2, 0, 0), mat="brass", parent=mural)
    sk.add_cyl("Mural_CompassFace", 0.40, 0.40, 0.16, 12, loc=(0, -0.25, 3.95), rot=(math.pi / 2, 0, 0), mat="orb_amber", parent=mural)
    sk.add_tapered_box("Mural_CompassNeedle", (0.10, 0.08), (0.02, 0.06), 0.72, loc=(0, -0.34, 3.95), mat="wood_deep", parent=mural)

    # Tiny Warring Crowds carved in bas-relief along the lower frieze!
    for i in range(15):
        cx = -2.8 + i * 0.40
        if abs(cx) < 0.35:
            continue
        cmat = "stone_white" if cx < 0 else "thalori_skin"
        sk.add_cyl(f"CrowdFig_{i}", 0.08, 0.06, 0.48, 5, loc=(cx, -0.24, 2.15), mat=cmat, parent=mural)

    # Stone Altar Plinth beneath Mural with Carved Inscription!
    sk.add_box("Altar_Plinth", (4.8, 0.95, 1.25), loc=(0, -0.42, 0.62), mat="stone_grey", parent=mural, bevel=0.04)
    sk.add_3d_text("Altar_Inscription", "TO REVERSE IS TO LEARN WHAT WAS", size=0.14, extrude=0.02,
                   loc=(0, -0.91, 0.78), rot=(math.pi / 2, 0, 0), mat="orb_amber", parent=mural)

    # Glowing Ancient Ember Braziers flanking the Mural Altar!
    for bx in (-2.95, 2.95):
        sk.add_lathe(f"Brazier_{bx}", [(0.35, 0.0), (0.22, 0.65), (0.48, 1.05), (0.44, 1.15)], segs=8, loc=(bx, -0.65, 0), mat="iron", parent=mural)
        sk.add_ico(f"BrazierEmber_{bx}", 0.26, 1, loc=(bx, -0.65, 1.18), scale=(1.1, 1.1, 0.75), mat="fire_glow", parent=mural)

    sk.export_glb("scene_underground_hallway.glb")
    return sk.render_preview(
        "b6_01_hallway.png",
        cam_loc=(0.0, -3.2, 2.4),
        cam_target=(0.0, 7.2, 3.3),
        lens=28,
        bg_hex="#090A12",
        key_energy=0.6,
        interior_lights=[
            ((-2.95, 6.6, 1.85), 140.0, (1.0, 0.74, 0.35)),
            (( 2.95, 6.6, 1.85), 140.0, (1.0, 0.74, 0.35)),
            (( 0.00, 5.2, 4.20), 110.0, (0.72, 0.85, 1.0)),
        ],
    )


if __name__ == "__main__":
    p = build_underground_hallway()
    print("BATCH 6 COMPLETE:", p)
