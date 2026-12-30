"""
build_batch7_bonus.py — 3 Story-Bible Bonus Low-Poly Micro-Assets for SoarT Forward Cycle:
  35. wildlife_dolphin.glb         (Zone 1 leaping bow-wake dolphin with Tail_Pivot!)
  36. landmark_z1_gov_fortress.glb (Zone 1C clean white World Government coastal naval fortress & cannons)
  37. landmark_z3_upside_trees.glb (Zone 3 surreal upside-down trees islet + abandoned warm-food glowing cottage!)
"""

import os
import sys
import math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk


def build_dolphin():
    sk.reset_scene()
    root = sk.make_empty("Wildlife_Dolphin_Root")
    # Sleek faceted coastal dolphin body facing +Y
    sk.add_lathe("Dolphin_Body", [
        (0.0, -0.58), (0.07, -0.35), (0.17, -0.05), (0.20, 0.25),
        (0.16, 0.52), (0.09, 0.72), (0.045, 0.90), (0.015, 0.98)
    ], segs=7, rot=(-math.pi / 2, 0, 0), mat="coat_captain", parent=root)
    # Pale belly stripe
    sk.add_tapered_box("Dolphin_Belly", (0.16, 0.62), (0.10, 0.45), 0.08,
                       loc=(0, 0.16, -0.14), mat="stone_white", parent=root)
    # Dorsal fin + side pectoral fins
    sk.add_extruded_poly("Dolphin_Dorsal", [(0, 0), (-0.16, 0.22), (-0.24, 0)], depth=0.03,
                         loc=(0, 0.12, 0.17), rot=(math.pi / 2, 0, math.pi / 2), mat="coat_captain", parent=root)
    for side in (-1, 1):
        sk.add_extruded_poly(f"Dolphin_Pec_{side}", [(0, 0.06), (side * 0.28, -0.10), (side * 0.12, -0.16), (0, -0.06)],
                             depth=0.025, loc=(side * 0.14, 0.28, -0.06), rot=(0, side * 0.35, 0), mat="coat_captain", parent=root)
    # Animated Tail_Pivot for smooth swimming flex!
    tail = sk.make_empty("Tail_Pivot", loc=(0, -0.45, 0), parent=root)
    sk.add_cyl("Dolphin_TailPed", 0.07, 0.035, 0.36, 6, loc=(0, -0.18, 0), rot=(math.pi / 2, 0, 0), mat="coat_captain", parent=tail)
    sk.add_extruded_poly("Dolphin_Fluke", [(0, 0), (-0.28, -0.18), (0, -0.08), (0.28, -0.18)], depth=0.026,
                         loc=(0, -0.34, 0), mat="coat_captain", parent=tail)

    sk.export_glb("wildlife_dolphin.glb")
    return sk.render_preview("b7_01_dolphin.png", cam_loc=(1.55, 1.35, 0.72), cam_target=(0, 0.1, 0), lens=44, bg_hex="#4EB8C4")


def build_z1_gov_fortress():
    """Zone 1C Government Coast: Spotless white stone coastal naval fortress, turrets & crisp blue WG banners!"""
    sk.reset_scene()
    root = sk.make_empty("Landmark_Z1_GovFortress_Root")

    sk.add_ico("GovCliff", 7.2, 2, loc=(0, 0, 0.3), scale=(1.45, 1.0, 0.38), mat="stone_grey", parent=root, jitter=0.10, seed=71)
    # Clean white stepped bastion curtain walls
    sk.add_box("Fort_Curtain", (8.8, 3.6, 2.8), loc=(0, 0.4, 2.4), mat="wg_white", parent=root, bevel=0.06)
    sk.add_box("Fort_NavyBand", (9.0, 3.75, 0.38), loc=(0, 0.4, 3.55), mat="wg_navy", parent=root)
    # Twin octagonal naval corner watchtowers + central citadel keep!
    for sx in (-4.0, 4.0):
        sk.add_cyl(f"Fort_Tower_{sx}", 1.25, 1.15, 4.4, 8, loc=(sx, -0.8, 3.3), mat="wg_white", parent=root)
        sk.add_cyl(f"Fort_TowerTop_{sx}", 1.38, 1.38, 0.45, 8, loc=(sx, -0.8, 5.55), mat="wg_navy", parent=root)
        sk.add_cyl(f"Fort_Pole_{sx}", 0.05, 0.04, 2.4, 6, loc=(sx, -0.8, 6.8), mat="wg_gold", parent=root)
        sk.add_extruded_poly(f"Fort_Flag_{sx}", [(0, 0), (-1.4, 0.12), (-1.2, -0.22), (0, -0.40)], depth=0.04,
                             loc=(sx, -0.8, 7.85), rot=(math.pi / 2, 0, math.pi / 2), mat="flag_blue", parent=root)
    # Central white citadel keep & fortress sea cannons
    sk.add_box("Fort_Keep", (3.6, 2.6, 3.6), loc=(0, 0.8, 4.4), mat="wg_white", parent=root, bevel=0.06)
    sk.add_tapered_box("Fort_KeepRoof", (3.9, 2.9), (0.6, 0.6), 1.25, loc=(0, 0.8, 6.75), mat="wg_navy", parent=root)
    for cx in (-2.0, 0.0, 2.0):
        sk.add_cyl(f"Fort_Cannon_{cx}", 0.16, 0.13, 1.25, 7, loc=(cx, -1.55, 3.25), rot=(math.pi / 2, 0, 0), mat="iron", parent=root)

    sk.export_glb("landmark_z1_gov_fortress.glb")
    return sk.render_preview("b7_02_gov_fortress.png", cam_loc=(13.5, -18.0, 9.5), cam_target=(0, 0, 3.6), lens=36, bg_hex="#5EC0CC")


def build_z3_upside_trees():
    """Zone 3 Unnatural Island: Upside-Down Floating-Root Trees + Abandoned Warm-Food Glowing Cottage!"""
    sk.reset_scene()
    root = sk.make_empty("Landmark_Z3_UpsideTrees_Root")

    sk.add_ico("CursedIsle", 6.2, 2, loc=(0, 0, 0.3), scale=(1.35, 1.0, 0.42), mat="stone_dark", parent=root, jitter=0.12, seed=75)
    # Surreal Upside-Down Trees (glowing teal foliage crowns embedded in stone, gnarled bare roots clawing UP into eclipse sky!)
    for idx, (tx, ty, tz, sc) in enumerate([(-2.8, 0.6, 2.1, 1.15), (-0.8, 2.2, 2.3, 1.0), (2.6, 0.8, 2.0, 1.25)]):
        tr = sk.make_empty(f"UpsideTree_{idx}", loc=(tx, ty, tz), parent=root)
        # Canopy resting on ground
        sk.add_ico(f"UT_Canopy_{idx}", 1.15*sc, 1, loc=(0, 0, 0.4*sc), scale=(1.1, 1.1, 0.72), mat="stone_moss", parent=tr)
        # Trunk rising up
        sk.add_cyl(f"UT_Trunk_{idx}", 0.16*sc, 0.24*sc, 2.4*sc, 6, loc=(0, 0, 1.65*sc), mat="wood_deep", parent=tr)
        # Clawing upturned roots branching skyward with faint eerie cyan glow tips!
        for r in range(5):
            a = r * (2 * math.pi / 5.0)
            pts = [(0, 0, 2.65*sc), (math.cos(a)*0.65*sc, math.sin(a)*0.65*sc, 3.35*sc),
                   (math.cos(a)*1.05*sc, math.sin(a)*1.05*sc, 3.85*sc)]
            sk.add_tube(f"UT_Root_{idx}_{r}", pts, radius=0.09*sc, r_end=0.025*sc, segs=5, mat="wood_deep", parent=tr)
            sk.add_ico(f"UT_Tip_{idx}_{r}", 0.08*sc, 1, loc=pts[-1], mat="orb_cyan", parent=tr)

    # Abandoned Cozy Warm-Food Cottage (warm glowing hearth door & chimney smoke in totally empty village!)
    cot = sk.make_empty("Abandoned_WarmCottage", loc=(0.4, -1.2, 2.35), rot=(0, 0, -0.18), parent=root)
    sk.add_box("Cot_Body", (2.2, 1.7, 1.55), loc=(0, 0, 0.78), mat="wood_oak", parent=cot, bevel=0.04)
    sk.add_tapered_box("Cot_Roof", (2.6, 2.1), (0.3, 1.8), 1.05, loc=(0, 0, 2.02), mat="wood_dark", parent=cot)
    sk.add_box("Cot_OpenDoorGlow", (0.62, 0.10, 1.05), loc=(0, -0.84, 0.55), mat="fire_glow", parent=cot)
    sk.add_box("Cot_WarmWin", (0.45, 0.10, 0.45), loc=(0.68, -0.84, 0.88), mat="lantern_glow", parent=cot)
    sk.add_box("Cot_Chimney", (0.42, 0.42, 1.2), loc=(-0.7, 0.3, 2.35), mat="stone_grey", parent=cot)

    sk.export_glb("landmark_z3_upside_trees.glb")
    return sk.render_preview("b7_03_upside_trees.png", cam_loc=(9.2, -13.8, 7.0), cam_target=(0, 0, 3.0), lens=36, bg_hex="#13162A")


if __name__ == "__main__":
    ps = [build_dolphin(), build_z1_gov_fortress(), build_z3_upside_trees()]
    print("BATCH 7 BONUS COMPLETE:", ps)
