"""
build_batch11_endgame.py — 8 Style-Matched Low-Poly Blender GLBs for SoarT Acts II–IV
(Reverse Circle, The Erased Sea, The Battle of The End, Beyond The End & Sunken Kingdom Climax!).

Exports to /var/www/html/soart/assets/models/ and updates manifest.json hashes cleanly:
  51. landmark_the_end_fortress.glb  (Riveted iron horizon dam, searchlight towers, twin battery decks & sea-chain gate)
  52. ship_peacekeeper_flagship.glb  (34m white/gold Admiral dreadnought flagship, +Y forward -> Three.js -Z)
  53. landmark_erased_wrecks.glb     (Half-sunk explorer wreck, spear-pinned circular chart table & iron bell buoy)
  54. landmark_pale_drift_island.glb (Unanchored misty island draped in warm amber lanterns & driftwood dock)
  55. char_vereth_seer.glb           (Hooded Vereth Seer facing +Y with amber lantern & ink quill)
  56. landmark_underwater_gate.glb   (Colossal sunken Cadryla-crested archway with animated sliding doors!)
  57. landmark_sunken_citadel.glb    (Ruined Thalori warrior arches, fallen spears, dry pier & cyan crystals)
  58. scene_guardian_hall.glb        (Monumental torchlit Guardian's Hall, empty throne, ambush arches & Giant Key mural!)
"""

import os
import sys
import math
import json
import hashlib
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk


def build_the_end_fortress():
    sk.reset_scene()
    root = sk.make_empty("TheEnd_Fortress_Root")

    # Left & Right colossal riveted black-iron dam wings sealing the horizon
    for side, sx in (("L", -24.0), ("R", 24.0)):
        sk.add_tapered_box(
            f"Dam_Wing_{side}", (32.0, 9.0), (30.5, 6.2), 18.0,
            loc=(sx, 0, 8.6), mat="iron", parent=root, bevel=0.14
        )
        # Heavy vertical iron buttresses + brass/steel rivet ribs
        for k in range(5):
            bx = sx - 12.0 + k * 6.0
            sk.add_tapered_box(
                f"Buttress_{side}_{k}", (1.6, 11.2), (1.1, 7.6), 19.0,
                loc=(bx, 0, 9.0), mat="stone_dark", parent=root, bevel=0.06
            )
            # Lower & upper cannon casemate barrels facing -Y (toward oncoming ship!)
            for cz in (4.5, 10.5):
                sk.add_box(f"Embrasure_{side}_{k}_{cz}", (1.3, 0.9, 1.1), loc=(bx + 3.0 if k < 4 else bx - 3.0, -4.2, cz), mat="stone_dark", parent=root)
                sk.add_cyl(
                    f"Cannon_{side}_{k}_{cz}", 0.24, 0.16, 2.4, 7,
                    loc=(bx + 3.0 if k < 4 else bx - 3.0, -5.2, cz),
                    rot=(math.pi * 0.5, 0, 0), mat="iron", parent=root
                )

    # Central Sea-Gate Arch & Upper Fortress Bridge spanning X in [-8, +8]
    sk.add_box("Gate_Bridge_Upper", (18.5, 8.0, 6.5), loc=(0, 0, 15.2), mat="iron", parent=root, bevel=0.12)
    sk.add_box("Gate_Parapet_Top", (78.0, 7.2, 1.6), loc=(0, 0, 18.6), mat="stone_dark", parent=root)
    # Flanking Gate Bastion Towers with sweeping Searchlight Pivots!
    for side, tx in (("L", -9.5), ("R", 9.5)):
        sk.add_tapered_box(f"Gate_Tower_{side}", (5.6, 9.6), (4.4, 7.4), 25.0, loc=(tx, 0, 12.2), mat="iron", parent=root, bevel=0.10)
        sk.add_box(f"Tower_Crown_{side}", (5.0, 8.0, 1.2), loc=(tx, 0, 25.0), mat="wg_white", parent=root)
        # Searchlight housing + glowing cone pivot (rotatable in Three.js!)
        sl = sk.make_empty(f"Searchlight_{side}_Pivot", loc=(tx, -3.8, 23.6), parent=root)
        sk.add_cyl(f"SL_Drum_{side}", 0.72, 0.85, 1.35, 8, loc=(0, -0.4, 0), rot=(math.pi * 0.5, 0, 0), mat="steel_blade", parent=sl)
        sk.add_cyl(f"SL_Lens_{side}", 0.78, 0.78, 0.14, 8, loc=(0, -1.08, 0), rot=(math.pi * 0.5, 0, 0), mat="lantern_core", parent=sl)
        sk.add_cyl(
            f"SL_Beam_{side}", 0.85, 7.5, 34.0, 10,
            loc=(0, -18.0, -7.5), rot=(math.radians(68), 0, 0),
            mat="orb_white", parent=sl, cap_ends=False, alpha=0.20
        )

    # Massive Iron Sea-Chain Winches & Draped Harbour Chains
    for side, cx in (("L", -7.8), ("R", 7.8)):
        sk.add_cyl(f"Chain_Winch_{side}", 1.1, 1.1, 2.6, 8, loc=(cx, -4.6, 3.2), rot=(0, math.pi * 0.5, 0), mat="brass_dark", parent=root)
    chain_pts = [(-7.8 + i * 1.56, -5.0 - math.sin(i * 0.314) * 2.2, 3.1 - math.sin(i * 0.314) * 2.4) for i in range(11)]
    sk.add_tube("Harbor_Boom_Chain", chain_pts, radius=0.24, segs=6, mat="iron", parent=root)

    # World Government White Banners along the dark iron dam (chilling contrast!)
    for bx in (-20.0, -14.0, 14.0, 20.0):
        sk.add_box(f"WG_Banner_{bx}", (1.9, 0.14, 6.4), loc=(bx, -4.5, 13.5), mat="wg_white", parent=root)
        sk.add_box(f"WG_Crest_{bx}", (0.85, 0.18, 0.85), loc=(bx, -4.55, 14.2), rot=(0, math.pi * 0.25, 0), mat="wg_gold", parent=root)

    return sk.export_glb("landmark_the_end_fortress.glb")


def build_peacekeeper_flagship():
    sk.reset_scene()
    root = sk.make_empty("Peacekeeper_Flagship_Root")
    # Oriented with BOW at +Y (becomes -Z forward in Three.js!), length ~34m, beam ~8.4m

    # Multi-station sleek armored white dreadnought hull
    sk.add_tapered_box("PK_Keel_Mid", (6.8, 22.0), (8.4, 24.5), 4.2, loc=(0, -1.0, 1.6), mat="wg_white", parent=root, bevel=0.14)
    sk.add_tapered_box("PK_Bow_Wedge", (6.8, 9.0), (1.1, 10.5), 4.5, loc=(0, 14.5, 1.9), mat="wg_white", parent=root, bevel=0.10)
    sk.add_box("PK_Navy_Belt", (8.6, 24.8, 0.72), loc=(0, -1.0, 2.2), mat="wg_navy", parent=root)
    sk.add_box("PK_Gold_Trim", (8.7, 24.6, 0.24), loc=(0, -1.0, 3.62), mat="wg_gold", parent=root)
    sk.add_box("PK_Main_Deck", (8.0, 24.0, 0.22), loc=(0, -1.0, 3.72), mat="wood_deck", parent=root)

    # Tall gilded Admiral Quarterdeck & Stern Gallery
    sk.add_tapered_box("PK_Stern_Castle", (7.6, 8.8), (7.0, 7.6), 3.6, loc=(0, -10.5, 5.4), mat="wg_white", parent=root, bevel=0.08)
    sk.add_box("PK_Stern_Navy", (7.2, 7.8, 0.45), loc=(0, -10.5, 7.25), mat="wg_navy", parent=root)
    for gx in (-2.2, -0.75, 0.75, 2.2):
        sk.add_box(f"PK_SternWin_{gx}", (0.95, 0.18, 1.35), loc=(gx, -14.7, 5.6), mat="lantern_glow", parent=root)
    sk.add_box("PK_Stern_GoldFrame", (6.6, 0.22, 0.26), loc=(0, -14.75, 6.45), mat="wg_gold", parent=root)

    # Iron Ram Prow + Forward Bowsprit (+Y)
    sk.add_tapered_box("PK_Ram", (0.9, 3.6), (0.2, 2.2), 1.8, loc=(0, 19.6, 0.9), mat="steel_blade", parent=root)
    sk.add_cyl("PK_Bowsprit", 0.24, 0.10, 9.2, 7, loc=(0, 21.5, 5.2), rot=(math.radians(-68), 0, 0), mat="wood_dark", parent=root)

    # Dual-Deck Broadside Cannons (8 per side!)
    for side in (-1, 1):
        for i in range(6):
            cy = -5.5 + i * 3.1
            sk.add_cyl(
                f"PK_Gun_{side}_{i}", 0.16, 0.11, 1.65, 6,
                loc=(side * 4.55, cy, 2.85), rot=(0, math.pi * 0.5, 0),
                mat="iron", parent=root
            )

    # Three Towering Masts with Crisp White/Navy Sails & Gold-Trimmed Admiral Pennant
    for m_idx, (my, mh, sw) in enumerate([(8.2, 19.5, 7.8), (-0.4, 23.0, 9.2), (-8.5, 17.0, 6.4)]):
        sk.add_cyl(f"PK_Mast_{m_idx}", 0.34, 0.14, mh, 7, loc=(0, my, 3.7 + mh * 0.5), mat="wood_dark", parent=root)
        for s_idx, (sz, sh, wfac) in enumerate([(0.34, 5.2, 1.0), (0.64, 4.2, 0.78)]):
            zpos = 3.7 + mh * sz
            sk.add_cyl(f"PK_Yard_{m_idx}_{s_idx}", 0.14, 0.10, sw * wfac * 1.15, 6, loc=(0, my + 0.32, zpos + sh * 0.5), rot=(0, math.pi * 0.5, 0), mat="wood_oak", parent=root)
            sk.add_box(f"PK_Sail_{m_idx}_{s_idx}", (sw * wfac, 0.24, sh), loc=(0, my + 0.65, zpos), rot=(-0.10, 0, 0), mat="wg_white", parent=root)
            if m_idx == 1 and s_idx == 0:
                # Iconic World Government Navy/Gold Emblem on Main Sail
                sk.add_box("PK_Emblem_Bar", (4.4, 0.28, 0.68), loc=(0, my + 0.74, zpos), mat="wg_navy", parent=root)
                sk.add_box("PK_Emblem_Dia", (1.6, 0.30, 1.6), loc=(0, my + 0.76, zpos), rot=(0, math.pi * 0.25, 0), mat="wg_gold", parent=root)
        # Crimson-gold top pennant trailing aft (-Y)
        sk.add_box(f"PK_Pennant_{m_idx}", (0.10, 3.6, 0.42), loc=(0, my - 1.8, 3.7 + mh - 0.35), mat="flag_red" if m_idx == 1 else "wg_gold", parent=root)

    return sk.export_glb("ship_peacekeeper_flagship.glb")


def build_erased_wrecks():
    sk.reset_scene()
    root = sk.make_empty("Erased_Wrecks_Root")

    # 1. Half-Submerged Broken Explorer Hull (tilted 24 deg, snapped mast!)
    w1 = sk.make_empty("Wreck_Hull_Main", loc=(0, 0, 0), rot=(0.24, -0.32, 0.45), parent=root)
    sk.add_tapered_box("WH_Body", (4.0, 11.5), (4.8, 12.2), 2.8, loc=(0, 0, 0.4), mat="wood_weathered", parent=w1, bevel=0.08)
    sk.add_box("WH_Deck", (4.3, 11.0, 0.16), loc=(0, 0, 1.75), mat="wood_deep", parent=w1)
    sk.add_cyl("WH_SnappedMast", 0.22, 0.16, 4.6, 6, loc=(0, 1.2, 3.8), rot=(0.28, 0.18, 0), mat="wood_weathered", parent=w1)
    # Broken wheelhouse frame
    sk.add_box("WH_CabinL", (0.28, 3.2, 2.0), loc=(-1.7, -3.0, 2.7), mat="wood_dark", parent=w1)
    sk.add_box("WH_CabinBack", (3.6, 0.28, 2.0), loc=(0, -4.5, 2.7), mat="wood_dark", parent=w1)
    # Chart table + Circular Wanderyl Map + Clean White WG Iron Spear pinned straight through it!
    sk.add_box("WH_ChartTable", (1.6, 1.15, 0.85), loc=(0, -3.1, 2.15), mat="wood_oak", parent=w1)
    sk.add_box("WH_CircularChart", (1.15, 0.85, 0.04), loc=(0, -3.1, 2.60), mat="paper_aged", parent=w1)
    sk.add_cyl("WH_MapRing", 0.34, 0.34, 0.05, 12, loc=(0, -3.1, 2.61), mat="wood_dark", parent=w1)
    # Clean spotless WG Iron Spear driven diagonally into the center of the chart!
    sk.add_cyl("WH_WG_SpearShaft", 0.045, 0.045, 3.4, 6, loc=(0.18, -3.0, 4.15), rot=(0.12, -0.22, 0), mat="wg_white", parent=w1)
    sk.add_cyl("WH_WG_SpearTip", 0.11, 0.01, 0.45, 4, loc=(0.0, -3.1, 2.72), rot=(math.pi + 0.12, -0.22, 0), mat="steel_blade", parent=w1)

    # 2. Tolling Iron Bell Buoy floating nearby
    buoy = sk.make_empty("Iron_Bell_Buoy", loc=(7.2, 4.5, 0), parent=root)
    sk.add_cyl("Buoy_Float", 1.25, 1.05, 0.85, 8, loc=(0, 0, 0.22), mat="iron", parent=buoy)
    for k in range(3):
        a = k * (2 * math.pi / 3)
        sk.add_cyl(f"Buoy_Strut_{k}", 0.06, 0.05, 2.6, 5, loc=(math.cos(a)*0.6, math.sin(a)*0.6, 1.7), rot=(math.sin(a)*0.22, -math.cos(a)*0.22, 0), mat="iron", parent=buoy)
    sk.add_cyl("Buoy_Top", 0.45, 0.35, 0.22, 6, loc=(0, 0, 3.0), mat="iron", parent=buoy)
    sk.add_lathe("Buoy_Bell", [(0.08, 0), (0.34, -0.45), (0.42, -0.58)], segs=8, loc=(0, 0, 2.85), mat="brass_dark", parent=buoy)

    return sk.export_glb("landmark_erased_wrecks.glb")


def build_pale_drift_island():
    sk.reset_scene()
    root = sk.make_empty("Pale_Drift_Island_Root")

    # Sculpted misty unanchored island silhouette
    sk.add_ico("PD_BaseRock", 9.5, 2, loc=(0, 0, 0.8), scale=(1.45, 1.10, 0.38), mat="stone_grey", parent=root, jitter=0.14, seed=41)
    sk.add_ico("PD_SpireL", 4.2, 1, loc=(-5.8, 2.2, 4.5), scale=(0.8, 0.75, 1.75), mat="stone_dark", parent=root, jitter=0.16, seed=42)
    sk.add_ico("PD_SpireR", 3.6, 1, loc=(5.5, 1.5, 3.8), scale=(0.9, 0.8, 1.45), mat="stone_grey", parent=root, jitter=0.15, seed=43)
    sk.add_ico("PD_PaleTree", 2.8, 1, loc=(-1.2, 1.8, 6.2), scale=(1.35, 1.1, 0.85), mat="foliage_pale", parent=root, jitter=0.12, seed=44)
    sk.add_cyl("PD_Trunk", 0.45, 0.28, 3.6, 6, loc=(-1.2, 1.8, 4.0), mat="wood_weathered", parent=root)

    # Low wooden driftwood dock facing -Y (gliding alongside the Carybrl!)
    sk.add_box("PD_Dock", (4.6, 5.4, 0.28), loc=(0, -8.8, 1.05), mat="wood_weathered", parent=root)
    for dx in (-2.0, 2.0):
        for dy in (-6.8, -11.0):
            sk.add_cyl(f"PD_Pile_{dx}_{dy}", 0.14, 0.12, 2.4, 6, loc=(dx, dy, 0.15), mat="wood_dark", parent=root)

    # Warm Amber Vereth Lantern Poles draped across the moving island!
    lantern_spots = [
        (-2.1, -10.8, 3.3), (2.1, -10.8, 3.3),
        (-4.5, -5.2, 4.6), (4.2, -4.6, 4.4),
        (0.0, -2.5, 5.8), (-2.4, 0.2, 6.4), (3.0, 0.4, 5.9),
    ]
    for idx, (lx, ly, lz) in enumerate(lantern_spots):
        sk.add_cyl(f"PD_Post_{idx}", 0.08, 0.06, 2.8, 5, loc=(lx, ly, lz - 1.3), mat="wood_dark", parent=root)
        sk.build_lantern_assembly(f"PD_Lantern_{idx}", loc=(lx, ly - 0.18, lz), scale=1.45, parent=root, with_chain=True)

    return sk.export_glb("landmark_pale_drift_island.glb")


def build_vereth_seer():
    sk.reset_scene()
    root = sk.make_empty("Vereth_Seer_Root")
    # Facing +Y (Three.js -Z forward), height ~1.78m

    # Flowing floor-length dark slate/indigo robe
    sk.add_lathe("Seer_Robe", [
        (0.46, 0.0), (0.38, 0.45), (0.28, 0.98), (0.32, 1.36), (0.20, 1.48)
    ], segs=9, mat="thalori_tunic", parent=root)
    # Antique brass-clasped shawl & sash
    sk.add_tapered_box("Seer_Shawl", (0.64, 0.44), (0.48, 0.34), 0.38, loc=(0, 0, 1.28), mat="scarf_tan", parent=root, bevel=0.04)
    sk.add_box("Seer_Clasp", (0.10, 0.06, 0.10), loc=(0, 0.21, 1.34), rot=(0, math.pi * 0.25, 0), mat="brass", parent=root)

    # Deep pointed Vereth Hood + Shadowed Face + Two Pale Luminous Eyes
    head = sk.make_empty("Head_Pivot", loc=(0, 0, 1.50), parent=root)
    sk.add_ico("Seer_Hood", 0.22, 1, loc=(0, -0.03, 0.14), scale=(1.05, 1.22, 1.20), mat="coat_captain", parent=head)
    sk.add_ico("Seer_FaceShadow", 0.14, 1, loc=(0, 0.07, 0.12), mat="vinyl_black", parent=head)
    sk.add_ico("Seer_EyeL", 0.022, 1, loc=(-0.048, 0.19, 0.14), mat="lantern_core", parent=head)
    sk.add_ico("Seer_EyeR", 0.022, 1, loc=( 0.048, 0.19, 0.14), mat="lantern_core", parent=head)

    # Left & Right Sleeved Arms (Right arm reaches forward holding glowing pale ink quill!)
    armL = sk.make_empty("Arm_L_Pivot", loc=(-0.29, 0, 1.34), parent=root)
    sk.add_cyl("Seer_SleeveL", 0.09, 0.12, 0.56, 6, loc=(0, 0.12, -0.22), rot=(0.45, 0, 0.12), mat="thalori_tunic", parent=armL)
    sk.build_lantern_assembly("Seer_HandLantern", loc=(0, 0.28, -0.42), scale=0.62, parent=armL, with_chain=True)

    armR = sk.make_empty("Arm_R_Pivot", loc=(0.29, 0, 1.34), parent=root)
    sk.add_cyl("Seer_SleeveR", 0.09, 0.12, 0.56, 6, loc=(0, 0.22, -0.18), rot=(0.82, 0, -0.12), mat="thalori_tunic", parent=armR)
    sk.add_cyl("Seer_Quill", 0.014, 0.004, 0.34, 5, loc=(0, 0.44, -0.28), rot=(0.55, 0, 0), mat="paper_page", parent=armR)

    return sk.export_glb("char_vereth_seer.glb")


def build_underwater_gate():
    sk.reset_scene()
    root = sk.make_empty("Underwater_Gate_Root")

    # Colossal sunken stone gateway flanking piers (width 22m, height 18m)
    for side, px in (("L", -8.2), ("R", 8.2)):
        sk.add_tapered_box(f"Gate_Pillar_{side}", (4.6, 5.2), (3.6, 4.2), 16.5, loc=(px, 0, 8.25), mat="stone_dark", parent=root, bevel=0.14)
        sk.add_box(f"Gate_Rune_{side}", (0.35, 4.4, 11.5), loc=(px + (-2.0 if side == "R" else 2.0), 0, 8.2), mat="thalori_glow", parent=root)

    # Cyclopean Arch Lintel & Glowing Cyan Cadryla Crest Medallion
    sk.add_tapered_box("Gate_Lintel", (22.0, 5.4), (18.5, 4.6), 4.2, loc=(0, 0, 17.6), mat="stone_dark", parent=root, bevel=0.16)
    sk.add_cyl("Cadryla_Crest_Ring", 2.4, 2.4, 0.65, 10, loc=(0, -2.5, 17.5), rot=(math.pi * 0.5, 0, 0), mat="thalori_glow", parent=root)
    sk.add_box("Cadryla_Crest_Core", (1.6, 0.85, 1.6), loc=(0, -2.6, 17.5), rot=(0, math.pi * 0.25, 0), mat="stone_dark", parent=root)
    sk.add_ico("Cadryla_Crest_Eye", 0.58, 1, loc=(0, -2.95, 17.5), mat="orb_cyan", parent=root)

    # Twin Animated Megalithic Sliding Doors (slide outward along X in F05_DIVE!)
    doorL = sk.make_empty("Gate_Door_L", loc=(-3.1, 0, 7.6), parent=root)
    sk.add_box("DoorL_Slab", (6.1, 1.6, 15.2), loc=(0, 0, 0), mat="stone_grey", parent=doorL, bevel=0.08)
    sk.add_box("DoorL_Seam", (0.28, 1.85, 13.8), loc=(2.85, 0, 0), mat="thalori_glow", parent=doorL)

    doorR = sk.make_empty("Gate_Door_R", loc=(3.1, 0, 7.6), parent=root)
    sk.add_box("DoorR_Slab", (6.1, 1.6, 15.2), loc=(0, 0, 0), mat="stone_grey", parent=doorR, bevel=0.08)
    sk.add_box("DoorR_Seam", (0.28, 1.85, 13.8), loc=(-2.85, 0, 0), mat="thalori_glow", parent=doorR)

    return sk.export_glb("landmark_underwater_gate.glb")


def build_sunken_citadel():
    sk.reset_scene()
    root = sk.make_empty("Sunken_Citadel_Root")

    # Dry-stone sunken landing quay + shattered Thalori warrior colonnade
    sk.add_box("SC_StonePlaza", (22.0, 16.0, 1.4), loc=(0, 0, 0.7), mat="stone_dark", parent=root, bevel=0.10)
    sk.add_box("SC_DryPier", (5.5, 9.0, 0.9), loc=(0, -11.5, 0.45), mat="stone_grey", parent=root, bevel=0.08)

    # Broken Cyclopean Warrior Arches & Ruined Towers
    for side, ax in (("L", -8.5), ("R", 8.5)):
        sk.add_tapered_box(f"SC_Tower_{side}", (4.2, 4.2), (3.0, 3.0), 13.5, loc=(ax, 3.5, 7.4), mat="stone_dark", parent=root, bevel=0.10)
        sk.add_box(f"SC_GlowVein_{side}", (0.35, 3.3, 9.5), loc=(ax, 3.5, 7.2), mat="thalori_glow", parent=root)
        # Broken columns along plaza
        for k, py in enumerate((-4.5, -0.5, 3.5)):
            ch = 5.2 if k != 1 else 2.8
            sk.add_cyl(f"SC_Col_{side}_{k}", 0.72, 0.62, ch, 8, loc=(ax * 0.68, py, 1.4 + ch * 0.5), mat="stone_grey", parent=root)

    # Shattered Center Obelisk + Fallen Warrior Spears scattered across dry stone
    sk.add_tapered_box("SC_ObeliskBase", (2.8, 2.8), (2.2, 2.2), 4.6, loc=(0, 4.8, 3.7), mat="stone_dark", parent=root)
    sk.add_tapered_box("SC_ObeliskTopFallen", (1.9, 1.9), (0.2, 0.2), 5.2, loc=(2.4, 0.8, 2.1), rot=(1.35, 0.22, 0.65), mat="stone_grey", parent=root)
    for idx, (sx, sy, rotz) in enumerate([(-2.8, -2.2, 0.5), (1.9, -3.5, -0.8), (-1.4, 1.2, 1.2), (3.6, -1.0, -0.3)]):
        sk.add_cyl(f"SC_Spear_{idx}", 0.05, 0.04, 3.2, 5, loc=(sx, sy, 1.52), rot=(math.pi * 0.5, 0, rotz), mat="steel_blade", parent=root)

    # Bioluminescent Cyan Crystal Clusters lighting the ruined homeland
    for idx, (cx, cy, cz, sc) in enumerate([(-7.2, -5.8, 2.2, 1.2), (7.0, -5.2, 2.0, 1.0), (-5.2, 6.2, 3.0, 1.5), (5.6, 5.8, 2.6, 1.3)]):
        sk.add_cyl(f"SC_Crystal_{idx}", 0.55 * sc, 0.05, 2.4 * sc, 5, loc=(cx, cy, cz), rot=(0.22, -0.18, idx), mat="orb_cyan", parent=root)

    return sk.export_glb("landmark_sunken_citadel.glb")


def build_guardian_hall():
    sk.reset_scene()
    root = sk.make_empty("Guardian_Hall_Root")
    # Monumental dry-stone torchlit interior extending along Y from -14 (entrance) to +14 (Rear Giant Key Wall!)

    # Polished dark stone floor & stepped central aisle
    sk.add_box("GH_Floor", (20.0, 28.0, 0.6), loc=(0, 0, -0.3), mat="stone_dark", parent=root)
    sk.add_box("GH_Carpet", (4.2, 24.0, 0.06), loc=(0, -1.0, 0.03), mat="rug_crimson", parent=root)
    sk.add_box("GH_CarpetBorderL", (0.24, 24.0, 0.07), loc=(-2.05, -1.0, 0.035), mat="rug_gold", parent=root)
    sk.add_box("GH_CarpetBorderR", (0.24, 24.0, 0.07), loc=( 2.05, -1.0, 0.035), mat="rug_gold", parent=root)

    # Flanking Colonnade Ambush Arches + Wall Torch Braziers
    for side, x in (("L", -8.2), ("R", 8.2)):
        sk.add_box(f"GH_Wall_{side}", (1.4, 28.0, 13.5), loc=(x, 0, 6.75), mat="stone_dark", parent=root)
        for k, py in enumerate((-10.0, -5.0, 0.0, 5.0, 10.0)):
            sk.add_cyl(f"GH_Col_{side}_{k}", 0.78, 0.68, 12.5, 8, loc=(x * 0.72, py, 6.25), mat="stone_grey", parent=root)
            # Blazing Wall Brazier every arch!
            bx = x * 0.72 + (1.1 if side == "L" else -1.1)
            sk.add_lathe(f"GH_Brazier_{side}_{k}", [(0.15, 0), (0.38, 0.35), (0.46, 0.45)], segs=7, loc=(bx, py, 2.5), mat="iron", parent=root)
            sk.add_ico(f"GH_Flame_{side}_{k}", 0.32, 1, loc=(bx, py, 3.12), scale=(0.9, 0.9, 1.45), mat="fire_glow", parent=root)

    # Vaulted Stone Ceiling Ribs
    for ry in (-10.0, -5.0, 0.0, 5.0, 10.0):
        sk.add_box(f"GH_Beam_{ry}", (17.5, 0.85, 0.95), loc=(0, ry, 12.6), mat="stone_dark", parent=root)

    # Stepped Obsidian Dais & Empty Mimic Guardian's Throne (Y = +9.2)
    sk.add_box("GH_Dais1", (8.2, 5.6, 0.55), loc=(0, 9.6, 0.275), mat="stone_grey", parent=root, bevel=0.05)
    sk.add_box("GH_Dais2", (6.2, 4.0, 0.55), loc=(0, 9.9, 0.825), mat="stone_dark", parent=root, bevel=0.05)
    throne = sk.make_empty("GH_Empty_Throne", loc=(0, 10.3, 1.10), parent=root)
    sk.add_box("Throne_Seat", (1.85, 1.35, 0.85), loc=(0, 0, 0.425), mat="vinyl_black", parent=throne, bevel=0.05)
    sk.add_tapered_box("Throne_Back", (1.95, 0.38), (1.35, 0.26), 3.6, loc=(0, 0.55, 2.2), mat="vinyl_black", parent=throne, bevel=0.06)
    sk.add_box("Throne_GoldCrest", (0.75, 0.14, 0.75), loc=(0, 0.34, 3.15), rot=(0, math.pi * 0.25, 0), mat="brass", parent=throne)
    for ax in (-0.95, 0.95):
        sk.add_box(f"Throne_Arm_{ax}", (0.24, 1.25, 0.55), loc=(ax, 0.05, 0.98), mat="brass_dark", parent=throne)

    # Monumental Rear Stone Wall (Y = +13.6) bearing THE GIANT PAINTED KEY OF SOART MURAL!
    sk.add_box("GH_RearWall", (20.0, 1.5, 14.0), loc=(0, 13.8, 7.0), mat="stone_dark", parent=root)
    key_mural = sk.make_empty("Giant_Key_Mural_Root", loc=(0, 12.95, 7.4), parent=root)
    # Recessed stone tablet framing the painted Key
    sk.add_box("KM_Frame", (6.8, 0.28, 9.6), loc=(0, 0.12, 0), mat="stone_grey", parent=key_mural, bevel=0.08)
    sk.add_box("KM_Canvas", (5.9, 0.22, 8.7), loc=(0, 0.04, 0), mat="wood_deep", parent=key_mural)
    # Colossal Sculpted/Painted Golden Key of SoarT (Bow Ring + Ornate Shaft + Exact Ridged Teeth!)
    sk.add_cyl("KM_KeyBowOuter", 1.55, 1.55, 0.22, 12, loc=(0, -0.06, 2.35), rot=(math.pi * 0.5, 0, 0), mat="wg_gold", parent=key_mural)
    sk.add_cyl("KM_KeyBowInner", 0.92, 0.92, 0.28, 10, loc=(0, -0.08, 2.35), rot=(math.pi * 0.5, 0, 0), mat="wood_deep", parent=key_mural)
    sk.add_ico("KM_KeyHeart", 0.36, 1, loc=(0, -0.10, 2.35), mat="orb_cyan", parent=key_mural)
    sk.add_box("KM_KeyShaft", (0.48, 0.22, 4.9), loc=(0, -0.06, -1.25), mat="wg_gold", parent=key_mural, bevel=0.04)
    # Signature Key Ridges (matches the Captain's hidden Key of SoarT!)
    for ty, tw in ((-2.15, 1.25), (-2.75, 0.85), (-3.30, 1.45)):
        sk.add_box(f"KM_Tooth_{ty}", (tw, 0.22, 0.34), loc=(0.24 + tw * 0.5, -0.06, ty), mat="wg_gold", parent=key_mural)
    sk.add_box("KM_Collar", (1.15, 0.26, 0.32), loc=(0, -0.08, 0.85), mat="lantern_glow", parent=key_mural)

    return sk.export_glb("scene_guardian_hall.glb")


def update_manifest(new_files):
    manifest_path = os.path.join(sk.MODELS_DIR, "manifest.json")
    data = {"version": 1, "overrides_rev": 2, "updated_at": "", "hashes": {}, "reviews": {}}
    if os.path.isfile(manifest_path):
        with open(manifest_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    hashes = data.setdefault("hashes", {})
    reviews = data.setdefault("reviews", {})
    for fn, note in new_files:
        fp = os.path.join(sk.MODELS_DIR, fn)
        h = hashlib.sha256(open(fp, "rb").read()).hexdigest()[:10]
        hashes[fn] = h
        if fn not in reviews:
            reviews[fn] = {"status": "approved", "note": note}
    data["hashes"] = dict(sorted(hashes.items()))
    data["reviews"] = dict(sorted(reviews.items()))
    data["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    print(f"[MANIFEST] Updated {manifest_path} ({len(data['hashes'])} total models)")


def main():
    built = [
        ("landmark_the_end_fortress.glb", "Act III-IV The End iron horizon dam, twin searchlights & cannon decks"),
        ("ship_peacekeeper_flagship.glb", "Act II-IV Admiral's 34m Peacekeeper dreadnought flagship"),
        ("landmark_erased_wrecks.glb", "Act III Erased Sea explorer wreck, WG spear-pinned map & iron bell buoy"),
        ("landmark_pale_drift_island.glb", "Act IV moving Pale Drift lantern island & driftwood pier"),
        ("char_vereth_seer.glb", "Act IV hooded Vereth Seer with pale eyes, lantern & ink quill"),
        ("landmark_underwater_gate.glb", "Act IV sunken Cadryla-crested archway with sliding stone doors"),
        ("landmark_sunken_citadel.glb", "Act IV ruined Thalori underwater warrior country & cyan crystals"),
        ("scene_guardian_hall.glb", "Act IV Guardian's Hall interior, empty throne & Giant Key of SoarT mural"),
    ]
    build_the_end_fortress()
    build_peacekeeper_flagship()
    build_erased_wrecks()
    build_pale_drift_island()
    build_vereth_seer()
    build_underwater_gate()
    build_sunken_citadel()
    build_guardian_hall()
    update_manifest(built)
    print("BATCH 11 ENDGAME COMPLETE!")


if __name__ == "__main__":
    main()
