"""
build_batch2_relics.py — Batch 2 Hero Interactive Cabin Relics & Core Props for SoarT.

Builds and exports (7 GLBs):
  5. relic_cursed_diary.glb      (Leather ledger + Cover_Top pivot + quill & brass inkpot)
  6. relic_special_compass.glb   (Hinged brass compass + Lid_Pivot + live Needle_Pivot)
  7. relic_thread_of_time.glb    (Brass/glass hourglass + center Hourglass_Pivot + Sand_Stream)
  8. relic_gramophone.glb        (Wooden cabinet + fluted brass horn + Vinyl_Platter + Vinyl_Label + vinyl crate)
  9. relic_magic_orbs.glb        (Glowing crystal orb + apothecary flasks + amber History shard)
 10. prop_brass_lantern.glb      (Standalone faceted brass desk/deck lantern with bail handle)
 11. prop_brass_spyglass.glb     (3-tier leather & brass telescoping spyglass)
"""

import os
import sys
import math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk


def build_cursed_diary():
    sk.reset_scene()
    root = sk.make_empty("Relic_Diary_Root")

    # Thick leather-bound Cursed Diary resting flat on desk (origin at center bottom Z=0)
    book = sk.make_empty("Diary_Book", loc=(-0.06, 0, 0), parent=root)
    # Bottom cover + spine
    sk.add_box("Diary_BackCover", (0.28, 0.36, 0.016), loc=(0, 0, 0.008), mat="leather_diary", parent=book, bevel=0.004)
    sk.add_cyl("Diary_Spine", 0.036, 0.036, 0.365, 8, loc=(-0.135, 0, 0.038),
               rot=(math.pi / 2, 0, 0), mat="leather_diary", parent=book)
    # Raised decorative spine bands
    for sy in (-0.13, -0.045, 0.045, 0.13):
        sk.add_cyl(f"SpineBand_{sy:.2f}", 0.041, 0.041, 0.016, 8, loc=(-0.135, sy, 0.038),
                   rot=(math.pi / 2, 0, 0), mat="wood_deep", parent=book)
    # Thick antique parchment page block
    sk.add_box("Diary_Pages", (0.255, 0.335, 0.046), loc=(0.006, 0, 0.038), mat="paper_page", parent=book, bevel=0.003)
    # Ribbon bookmark hanging out the bottom edge
    sk.add_tube("Diary_Ribbon", [(0.04, -0.16, 0.035), (0.06, -0.22, 0.02), (0.08, -0.255, 0.008)],
                radius=0.008, segs=4, mat="wax_red", parent=book)

    # Hinged Top Cover pivot along spine!
    cover_piv = sk.make_empty("Cover_Top", loc=(-0.135, 0, 0.066), parent=book)
    sk.add_box("Diary_FrontCover", (0.28, 0.36, 0.016), loc=(0.135, 0, 0.004), mat="leather_diary", parent=cover_piv, bevel=0.004)
    # Brass clasp & embossed corner guards
    sk.add_box("Diary_Clasp", (0.042, 0.065, 0.018), loc=(0.275, 0, -0.018), mat="brass", parent=cover_piv, bevel=0.003)
    for cy in (-0.16, 0.16):
        sk.add_box(f"Diary_Corner_{cy:.2f}", (0.045, 0.045, 0.020), loc=(0.255, cy, 0.005), mat="brass_dark", parent=cover_piv)

    # Companion Brass Inkpot & Feathered Quill right beside the Diary!
    ink = sk.make_empty("Inkpot_Quill", loc=(0.20, 0.06, 0), parent=root)
    sk.add_lathe("Inkpot_Body", [
        (0.044, 0.0), (0.048, 0.035), (0.042, 0.068), (0.022, 0.082), (0.028, 0.095), (0.020, 0.098)
    ], segs=8, mat="brass", parent=ink)
    sk.add_cyl("Ink_Pool", 0.018, 0.018, 0.006, 6, loc=(0, 0, 0.095), mat="vinyl_black", parent=ink)
    # Curved white feathered quill perched inside inkpot!
    quill_shaft = [(0, 0, 0.07), (0.02, 0.02, 0.16), (0.055, 0.045, 0.27), (0.095, 0.075, 0.36)]
    sk.add_tube("Quill_Shaft", quill_shaft, radius=0.005, r_end=0.002, segs=5, mat="paper_page", parent=ink)
    sk.add_extruded_poly("Quill_Feather", [
        (0.0, 0.0), (0.042, 0.08), (0.036, 0.18), (0.005, 0.23), (-0.026, 0.17), (-0.028, 0.07)
    ], depth=0.008, loc=(0.048, 0.040, 0.25), rot=(0.28, 0.28, -0.45), mat="gull_white", parent=ink)

    sk.export_glb("relic_cursed_diary.glb")
    return sk.render_preview("b2_01_diary.png", cam_loc=(0.45, -0.62, 0.44), cam_target=(0.04, 0.0, 0.09), lens=42, bg_hex="#22303D")


def build_special_compass():
    sk.reset_scene()
    root = sk.make_empty("Relic_Compass_Root")

    # Ornate octagonal brushed-brass case
    sk.add_lathe("Compass_Case", [
        (0.105, 0.0), (0.118, 0.014), (0.120, 0.042), (0.110, 0.050), (0.096, 0.050), (0.094, 0.022)
    ], segs=12, mat="brass", parent=root)
    # Dial parchment face + inner brass ring
    sk.add_cyl("Compass_Dial", 0.094, 0.094, 0.008, 12, loc=(0, 0, 0.026), mat="paper_page", parent=root)
    for i in range(8):
        a = i * (math.pi / 4.0)
        sz = 0.018 if i % 2 == 0 else 0.011
        sk.add_box(f"Tick_{i}", (0.005, sz, 0.004),
                   loc=(math.sin(a) * 0.078, math.cos(a) * 0.078, 0.032),
                   rot=(0, 0, -a), mat="wood_deep", parent=root)

    # Hanging pocket-watch bow ring on +Y side
    sk.add_cyl("Compass_Crown", 0.014, 0.012, 0.026, 6, loc=(0, 0.125, 0.028), rot=(math.pi / 2, 0, 0), mat="brass_dark", parent=root)
    ring_pts = [(math.cos(a) * 0.028, 0.155 + math.sin(a) * 0.028, 0.028) for a in [i * math.pi / 5.0 for i in range(11)]]
    sk.add_tube("Compass_Ring", ring_pts, radius=0.0055, segs=5, mat="brass", parent=root)

    # Live rotating Needle_Pivot!
    needle = sk.make_empty("Needle_Pivot", loc=(0, 0, 0.036), parent=root)
    sk.add_tapered_box("Needle_North", (0.018, 0.004), (0.003, 0.004), 0.072,
                       loc=(0, 0.036, 0.0), rot=(-math.pi / 2, 0, 0), mat="wax_red", parent=needle)
    sk.add_tapered_box("Needle_South", (0.018, 0.004), (0.003, 0.004), 0.072,
                       loc=(0, -0.036, 0.0), rot=(math.pi / 2, 0, 0), mat="iron", parent=needle)
    sk.add_cyl("Needle_Pin", 0.012, 0.009, 0.014, 8, loc=(0, 0, 0.002), mat="brass", parent=needle)

    # Hinged Lid_Pivot propped open cleanly on -Y hinge!
    lid = sk.make_empty("Lid_Pivot", loc=(0, -0.115, 0.048), rot=(-1.85, 0, 0), parent=root)
    sk.add_lathe("Lid_Shell", [
        (0.112, 0.0), (0.116, 0.010), (0.106, 0.022), (0.0, 0.026)
    ], segs=12, loc=(0, 0.115, 0), mat="brass", parent=lid)
    sk.add_cyl("Lid_Inner", 0.095, 0.095, 0.005, 12, loc=(0, 0.115, 0.002), mat="brass_dark", parent=lid)

    sk.export_glb("relic_special_compass.glb")
    return sk.render_preview("b2_02_compass.png", cam_loc=(0.24, 0.28, 0.28), cam_target=(0.0, -0.02, 0.07), lens=44, bg_hex="#22303D")


def build_thread_of_time():
    sk.reset_scene()
    root = sk.make_empty("Relic_Hourglass_Root")
    # Center pivot at mid-waist so tipping 90 deg rotates smoothly on the desk!
    piv = sk.make_empty("Hourglass_Pivot", loc=(0, 0, 0.175), parent=root)

    # Top & Bottom octagonal brass-trimmed oak caps
    for sgn, tag in ((-1, "Bot"), (1, "Top")):
        sk.add_cyl(f"HG_CapWood_{tag}", 0.098, 0.098, 0.022, 8, loc=(0, 0, sgn * 0.164), mat="wood_dark", parent=piv, bevel=0.004)
        sk.add_cyl(f"HG_CapBrass_{tag}", 0.088, 0.092, 0.016, 8, loc=(0, 0, sgn * 0.146), mat="brass", parent=piv)

    # 4 slim turned brass vertical struts framing the glass
    for i in range(4):
        a = i * (math.pi * 0.5) + math.pi * 0.25
        sk.add_cyl(f"HG_Rod_{i}", 0.0075, 0.0075, 0.30, 6,
                   loc=(math.cos(a) * 0.078, math.sin(a) * 0.078, 0.0), mat="brass", parent=piv)

    # Twin faceted translucent glass bulbs
    sk.add_lathe("HG_Glass", [
        (0.068, -0.138), (0.072, -0.095), (0.048, -0.042),
        (0.011,  0.000),
        (0.048,  0.042), (0.072,  0.095), (0.068,  0.138)
    ], segs=10, mat="glass_clear", parent=piv, cap_bot=False, cap_top=False, alpha=0.42)

    # Golden sand mounds inside upper & lower bulbs + falling stream!
    sk.add_lathe("Sand_Top", [
        (0.008, 0.012), (0.048, 0.056), (0.058, 0.082), (0.0, 0.078)
    ], segs=8, mat="sand", parent=piv)
    sk.add_lathe("Sand_Bot", [
        (0.060, -0.136), (0.056, -0.112), (0.028, -0.082), (0.0, -0.062)
    ], segs=8, mat="sand", parent=piv)
    sk.add_cyl("Sand_Stream", 0.0035, 0.0035, 0.095, 5, loc=(0, 0, -0.032), mat="lantern_glow", parent=piv)

    sk.export_glb("relic_thread_of_time.glb")
    return sk.render_preview("b2_03_hourglass.png", cam_loc=(0.38, -0.44, 0.28), cam_target=(0.0, 0.0, 0.17), lens=44, bg_hex="#22303D")


def build_gramophone():
    sk.reset_scene()
    root = sk.make_empty("Relic_Gramophone_Root")

    # Mahogany Gramophone Cabinet Box (0.36 x 0.36 x 0.17)
    sk.add_box("Gram_BaseTrim", (0.38, 0.38, 0.035), loc=(0, 0, 0.018), mat="wood_deep", parent=root, bevel=0.006)
    sk.add_box("Gram_Box", (0.34, 0.34, 0.145), loc=(0, 0, 0.105), mat="wood_dark", parent=root, bevel=0.008)
    sk.add_box("Gram_TopTrim", (0.36, 0.36, 0.024), loc=(0, 0, 0.185), mat="wood_oak", parent=root, bevel=0.005)
    # Side brass winding crank
    sk.add_tube("Gram_Crank", [(0.17, 0, 0.10), (0.23, 0, 0.10), (0.23, -0.06, 0.08), (0.26, -0.06, 0.08)],
                radius=0.008, segs=5, mat="brass", parent=root)

    # Spinning Vinyl_Platter + Swappable Center Vinyl_Label (Magenta = MSpot Sea Vault!)
    platter = sk.make_empty("Vinyl_Platter", loc=(0, 0.02, 0.205), parent=root)
    sk.add_cyl("Platter_Rim", 0.145, 0.148, 0.014, 16, loc=(0, 0, 0.0), mat="brass_dark", parent=platter)
    sk.add_cyl("Vinyl_Disc", 0.142, 0.142, 0.006, 18, loc=(0, 0, 0.010), mat="vinyl_black", parent=platter)
    sk.add_cyl("Vinyl_Label", 0.048, 0.048, 0.007, 12, loc=(0, 0, 0.011), mat="orb_amber", parent=platter)
    sk.add_cyl("Vinyl_Spindle", 0.006, 0.005, 0.026, 6, loc=(0, 0, 0.018), mat="brass", parent=platter)

    # Brass Tonearm Pivot
    arm = sk.make_empty("Arm_Pivot", loc=(-0.125, -0.115, 0.215), parent=root)
    sk.add_cyl("Arm_Post", 0.018, 0.014, 0.055, 8, loc=(0, 0, 0.02), mat="brass_dark", parent=arm)
    sk.add_tube("Arm_Tube", [(0, 0, 0.045), (0.06, 0.065, 0.052), (0.105, 0.125, 0.036)],
                radius=0.007, segs=6, mat="brass", parent=arm)
    sk.add_cyl("Arm_Head", 0.022, 0.022, 0.012, 8, loc=(0.11, 0.13, 0.028), rot=(0, 0.5, 0.4), mat="brass", parent=arm)

    # Iconic Curved Fluted Brass Horn rising from back-left elbow!
    sk.add_tube("Horn_Elbow", [(-0.125, -0.115, 0.24), (-0.145, -0.145, 0.34), (-0.095, -0.115, 0.43), (-0.03, -0.055, 0.48)],
                radius=0.018, r_end=0.034, segs=8, mat="brass_dark", parent=root)
    # Flared morning-glory bell horn oriented forward & slightly upward
    sk.add_lathe("Gram_Horn", [
        (0.032, 0.00), (0.052, 0.07), (0.088, 0.14), (0.145, 0.21), (0.215, 0.26), (0.205, 0.255)
    ], segs=10, loc=(-0.03, -0.055, 0.48), rot=(-1.12, 0.0, -0.45), mat="brass", parent=root, cap_bot=False, cap_top=False)

    # Companion Vinyl Record Sleeve leaning beside cabinet!
    crate = sk.make_empty("Vinyl_Sleeves", loc=(-0.32, 0.02, 0.0), rot=(0, 0, 0.22), parent=root)
    sk.add_box("Sleeve_1", (0.018, 0.28, 0.28), loc=(0, 0, 0.14), rot=(0, 0.16, 0), mat="paper_page", parent=crate, bevel=0.003)
    sk.add_cyl("Sleeve_Disc", 0.125, 0.125, 0.006, 16, loc=(0.016, 0.02, 0.15), rot=(0, math.pi / 2 + 0.16, 0), mat="vinyl_black", parent=crate)
    sk.add_cyl("Sleeve_Label", 0.042, 0.042, 0.008, 10, loc=(0.016, 0.02, 0.15), rot=(0, math.pi / 2 + 0.16, 0), mat="paper_page", parent=crate)
    sk.add_box("Sleeve_2", (0.018, 0.28, 0.28), loc=(-0.035, -0.02, 0.14), rot=(0, 0.22, 0), mat="wood_oak", parent=crate, bevel=0.003)

    sk.export_glb("relic_gramophone.glb")
    return sk.render_preview("b2_04_gramophone.png", cam_loc=(0.55, 0.72, 0.56), cam_target=(-0.05, 0.0, 0.30), lens=42, bg_hex="#22303D")


def build_magic_orbs():
    """Multi-vessel Magic Orb shelf set matching user's glowing Cabin shelf vessels + crystal sphere!"""
    sk.reset_scene()
    root = sk.make_empty("Relic_MagicOrbs_Root")

    # 1. Tall Cyan Apothecary Orb Vessel (like user's Cabin shelf!)
    v1 = sk.make_empty("Orb_Vessel_Cyan", loc=(-0.32, 0, 0), parent=root)
    sk.add_lathe("Orb_Cyan_Glass", [
        (0.052, 0.0), (0.095, 0.045), (0.102, 0.115), (0.072, 0.175),
        (0.036, 0.205), (0.038, 0.245), (0.048, 0.258)
    ], segs=10, mat="orb_cyan", parent=v1)
    sk.add_cyl("Orb_Cyan_Cork", 0.032, 0.026, 0.035, 8, loc=(0, 0, 0.272), mat="wood_oak", parent=v1)

    # 2. Classic Crystal Orb on Carved Brass Pedestal
    v2 = sk.make_empty("Orb_Sphere_White", loc=(-0.08, 0, 0), parent=root)
    sk.add_lathe("Orb_Stand", [
        (0.062, 0.0), (0.046, 0.022), (0.054, 0.042)
    ], segs=8, mat="brass_dark", parent=v2)
    sk.add_ico("Orb_White_Core", 0.076, 2, loc=(0, 0, 0.108), mat="orb_white", parent=v2)

    # 3. Amber History Shard Vessel (Old Man Fragments!)
    v3 = sk.make_empty("Orb_Shard_Amber", loc=(0.15, 0, 0), parent=root)
    sk.add_lathe("Orb_Amber_Glass", [
        (0.058, 0.0), (0.090, 0.05), (0.086, 0.125), (0.048, 0.17), (0.030, 0.21), (0.038, 0.222)
    ], segs=10, mat="orb_amber", parent=v3)
    sk.add_cyl("Orb_Amber_Stopper", 0.026, 0.022, 0.032, 8, loc=(0, 0, 0.235), mat="brass", parent=v3)

    # 4. Small Cyan Vial
    v4 = sk.make_empty("Orb_Small_Vial", loc=(0.34, 0, 0), parent=root)
    sk.add_lathe("Orb_Small_Glass", [
        (0.038, 0.0), (0.056, 0.038), (0.052, 0.088), (0.022, 0.12), (0.026, 0.145)
    ], segs=8, mat="orb_cyan", parent=v4)
    sk.add_cyl("Orb_Small_Cork", 0.020, 0.017, 0.025, 6, loc=(0, 0, 0.155), mat="wood_oak", parent=v4)

    sk.export_glb("relic_magic_orbs.glb")
    return sk.render_preview("b2_05_orbs.png", cam_loc=(0.0, -0.82, 0.26), cam_target=(0.0, 0.0, 0.13), lens=44, bg_hex="#18222E")


def build_brass_lantern():
    sk.reset_scene()
    sk.build_lantern_assembly("Prop_Brass_Lantern", loc=(0, 0, 0), scale=1.0, with_chain=False)
    sk.export_glb("prop_brass_lantern.glb")
    return sk.render_preview("b2_06_lantern.png", cam_loc=(0.45, -0.52, 0.34), cam_target=(0.0, 0.0, 0.19), lens=44, bg_hex="#18222E")


def build_brass_spyglass():
    sk.reset_scene()
    root = sk.make_empty("Prop_Spyglass_Root")
    # 3 telescoping tiers extending along +Y
    sk.add_cyl("SG_Eyepiece", 0.018, 0.020, 0.14, 10, loc=(0, -0.14, 0.03), rot=(math.pi / 2, 0, 0), mat="brass", parent=root)
    sk.add_cyl("SG_Mid", 0.024, 0.026, 0.15, 10, loc=(0, 0.0, 0.03), rot=(math.pi / 2, 0, 0), mat="brass_dark", parent=root)
    sk.add_cyl("SG_Grip", 0.031, 0.034, 0.18, 10, loc=(0, 0.14, 0.03), rot=(math.pi / 2, 0, 0), mat="leather_diary", parent=root)
    sk.add_cyl("SG_Collar1", 0.035, 0.035, 0.022, 10, loc=(0, 0.055, 0.03), rot=(math.pi / 2, 0, 0), mat="brass", parent=root)
    sk.add_cyl("SG_Collar2", 0.037, 0.039, 0.032, 10, loc=(0, 0.23, 0.03), rot=(math.pi / 2, 0, 0), mat="brass", parent=root)
    sk.add_cyl("SG_Lens", 0.033, 0.033, 0.008, 10, loc=(0, 0.246, 0.03), rot=(math.pi / 2, 0, 0), mat="glass_clear", parent=root)
    sk.export_glb("prop_brass_spyglass.glb")
    return sk.render_preview("b2_07_spyglass.png", cam_loc=(0.38, 0.28, 0.22), cam_target=(0.04, 0.04, 0.03), lens=44, bg_hex="#22303D")


if __name__ == "__main__":
    ps = [
        build_cursed_diary(),
        build_special_compass(),
        build_thread_of_time(),
        build_gramophone(),
        build_magic_orbs(),
        build_brass_lantern(),
        build_brass_spyglass(),
    ]
    print("BATCH 2 COMPLETE:", ps)
