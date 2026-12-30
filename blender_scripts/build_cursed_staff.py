"""
build_cursed_staff.py — Sculpt the 7th Interactive Cabin Relic: The Cursed Staff (`relic_cursed_staff.glb`).

A tall dark-charred maritime staff bound in weathered brass collars and topped with a
faceted crimson-red glowing crystal gem held inside 4 iron talons.
Clicked inside the Cabin to summon the SoarT System Vitals & Complete Engine Shutdown ("Send Dead") overlay.
"""

import os
import sys
import math
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk


def build_cursed_staff():
    sk.reset_scene()
    root = sk.make_empty("Relic_CursedStaff_Root")

    # 1. Tapered Hexagonal Iron Butt Ferrule (grounded firmly at Z = 0.0)
    sk.add_cyl("Staff_Ferrule", 0.022, 0.032, 0.16, 6, loc=(0, 0, 0.08), mat="iron", parent=root)
    sk.add_cyl("Staff_FerruleRing", 0.036, 0.034, 0.026, 8, loc=(0, 0, 0.165), mat="brass_dark", parent=root)

    # 2. Gently Knotted Dark Charred-Driftwood Shaft (Z: 0.16 -> 1.38)
    shaft_pts = [
        (0.000,  0.000, 0.16),
        (0.010, -0.006, 0.42),
        (-0.008, 0.008, 0.72),
        (0.012,  0.005, 1.02),
        (-0.005, -0.008, 1.24),
        (0.000,  0.000, 1.38),
    ]
    sk.add_tube("Staff_Shaft", shaft_pts, radius=0.029, r_end=0.036, segs=7, mat="wood_deep", parent=root)

    # 3. Leather Grip Wrap + Antique Brass Binding Collars along the shaft
    sk.add_cyl("Staff_GripWrap", 0.035, 0.034, 0.24, 8, loc=(0.004, 0.006, 0.86), mat="leather_diary", parent=root)
    for idx, (cx, cy, cz, r) in enumerate([
        (0.007, -0.003, 0.50, 0.036),
        (0.004,  0.006, 0.74, 0.039),
        (0.005,  0.006, 0.98, 0.039),
        (-0.002, -0.004, 1.28, 0.043),
    ]):
        sk.add_cyl(f"Staff_BrassRing_{idx}", r, r * 1.04, 0.026, 8, loc=(cx, cy, cz), mat="brass", parent=root)

    # 4. Flared Ritual Crown Socket & Rune Cross-Collar (Z: 1.34 -> 1.48)
    sk.add_lathe("Staff_CrownCup", [
        (0.036, 0.00), (0.056, 0.04), (0.072, 0.09), (0.058, 0.12), (0.042, 0.13)
    ], segs=8, loc=(0, 0, 1.34), mat="brass_dark", parent=root)
    sk.add_cyl("Staff_CrownLip", 0.078, 0.068, 0.024, 8, loc=(0, 0, 1.43), mat="brass", parent=root)

    # Twin short curved brass cross-wings framing the crown silhouette cleanly from all angles!
    for side in (-1, 1):
        tag = "L" if side == -1 else "R"
        wing_pts = [
            (side * 0.055, 0.0, 1.42),
            (side * 0.135, 0.0, 1.48),
            (side * 0.155, 0.0, 1.58),
            (side * 0.115, 0.0, 1.66),
        ]
        sk.add_tube(f"Staff_Wing_{tag}", wing_pts, radius=0.014, r_end=0.006, segs=6, mat="brass", parent=root)

    # 5. Four Curved Dark-Iron Talons Cradling the Crimson Gem (Z: 1.43 -> 1.76)
    for k in range(4):
        ang = k * (math.pi * 0.5) + math.pi * 0.25
        ca, sa = math.cos(ang), math.sin(ang)
        talon_pts = [
            (ca * 0.062, sa * 0.062, 1.43),
            (ca * 0.132, sa * 0.132, 1.56),
            (ca * 0.125, sa * 0.125, 1.69),
            (ca * 0.058, sa * 0.058, 1.79),
        ]
        sk.add_tube(f"Staff_Talon_{k}", talon_pts, radius=0.014, r_end=0.005, segs=5, mat="iron", parent=root)

    # 6. Hero Faceted Glowing Crimson Gem (Named Pivot for Breathing Pulse & Thermal Warning!)
    gem_pivot = sk.make_empty("Staff_Crimson_Gem", loc=(0, 0, 1.63), parent=root)
    # Bold ruby-cut bipyramid crimson crystal unmistakable from across the Cabin!
    sk.add_lathe("Staff_Gem_Outer", [
        (0.003, -0.135),
        (0.088, -0.042),
        (0.105,  0.015),
        (0.070,  0.088),
        (0.003,  0.165),
    ], segs=6, loc=(0, 0, 0), mat="orb_crimson", parent=gem_pivot)
    # Inner faceted ruby core for extra jewel glow
    sk.add_ico("Staff_Gem_Core", 0.062, 1, loc=(0, 0, 0.01), scale=(0.88, 0.88, 1.38), mat="orb_crimson", parent=gem_pivot)

    sk.export_glb("relic_cursed_staff.glb")
    return sk.render_preview(
        "b2_08_cursed_staff.png",
        cam_loc=(1.10, -2.35, 1.35),
        cam_target=(0.0, 0.0, 0.96),
        lens=36,
        bg_hex="#18202B",
    )


if __name__ == "__main__":
    out = build_cursed_staff()
    print("CURSED STAFF COMPLETE:", out)
