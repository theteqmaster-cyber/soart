"""
build_batch10_buildings.py — 30 Story-Linked Low-Poly Architectural Buildings across Forward Zones 1-4!

Exports 4 clean modular GLB atlases (each building has a distinct named root `B01_*` .. `B30_*`
so Three.js `loadSubModel()` places them cleanly along our continuous coastline cliffs, coves & piers!):
  47. buildings_z1_human.glb        (B01..B12: 1A Mediterranean, 1B Trade, 1C White Gov, 1D Border Ports)
  48. buildings_z2_superstition.glb (B13..B19: Foggy Shrines, Stilt Houses, Wind-Chime Pagoda, Charm Shack, Spy Tavern)
  49. buildings_z3_cursed.glb       (B20..B25: Mask Workshop, Empty Warm Cottage, Cadryla Obelisk, Root Hut, Colonnade, Belfry)
  50. buildings_z4_captain.glb      (B26..B30: Poster Warehouse, Ruined Broken Windmill, Empty Orchard Shed, Chapel, Dark Echo Lighthouse)
"""

import os
import sys
import math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk


def build_z1_human_buildings():
    sk.reset_scene()
    pack = sk.make_empty("Buildings_Z1_Human_Pack")

    # ── B01: 1A Coastal Stone Windmill (with rotating Windmill_Sails_Pivot!) ──
    b01 = sk.make_empty("B01_Windmill_Root", loc=(-18, 6, 0), parent=pack)
    sk.add_cyl("WM_Base", 1.85, 1.35, 5.2, 8, loc=(0, 0, 2.6), mat="stone_white", parent=b01)
    sk.add_cyl("WM_Cap", 1.55, 0.15, 1.65, 8, loc=(0, 0, 6.0), mat="roof_terracotta", parent=b01)
    sk.add_box("WM_Door", (0.72, 0.25, 1.25), loc=(0, -1.72, 0.65), mat="wood_dark", parent=b01)
    sk.add_box("WM_Win", (0.45, 0.25, 0.55), loc=(0, -1.48, 3.4), mat="lantern_glow", parent=b01)
    sails = sk.make_empty("Windmill_Sails_Pivot", loc=(0, -1.55, 4.95), parent=b01)
    sk.add_cyl("WM_Hub", 0.22, 0.22, 0.45, 6, loc=(0, -0.1, 0), rot=(math.pi/2, 0, 0), mat="wood_dark", parent=sails)
    for k in range(4):
        a = k * (math.pi * 0.5)
        arm = sk.make_empty(f"WM_Blade_{k}", loc=(0, -0.22, 0), rot=(0, a, 0), parent=sails)
        sk.add_box(f"WM_Spar_{k}", (0.12, 0.10, 3.1), loc=(0, 0, 1.55), mat="wood_oak", parent=arm)
        sk.add_box(f"WM_Cloth_{k}", (0.72, 0.05, 2.35), loc=(0.38, -0.02, 1.85), mat="sail_cream", parent=arm)

    # ── B02: 1A Terraced Cliffside Bell Chapel ──
    b02 = sk.make_empty("B02_BellChapel_Root", loc=(-10, 6, 0), parent=pack)
    sk.add_box("Ch_Nave", (3.6, 4.8, 2.8), loc=(0, 0, 1.4), mat="stone_white", parent=b02, bevel=0.06)
    sk.add_tapered_box("Ch_Roof", (4.0, 5.1), (0.3, 4.8), 1.25, loc=(0, 0, 3.4), mat="roof_terracotta", parent=b02)
    sk.add_box("Ch_Gable", (1.6, 0.45, 2.2), loc=(0, -2.35, 3.9), mat="stone_white", parent=b02)
    sk.add_lathe("Ch_Bell", [(0.10, 0), (0.28, -0.35), (0.34, -0.45)], segs=7, loc=(0, -2.35, 4.45), mat="brass", parent=b02)
    sk.add_cyl("Ch_Dome", 1.15, 0.25, 1.35, 8, loc=(0, 1.4, 3.95), mat="roof_terracotta", parent=b02)
    sk.add_box("Ch_Door", (0.95, 0.16, 1.65), loc=(0, -2.42, 0.85), mat="wood_dark", parent=b02)

    # ── B03: 1A Fisherman's Boathouse & Net-Drying Rack ──
    b03 = sk.make_empty("B03_Boathouse_Root", loc=(-2, 6, 0), parent=pack)
    sk.add_box("BH_WallL", (0.45, 4.4, 2.5), loc=(-1.6, 0, 1.25), mat="stone_white", parent=b03)
    sk.add_box("BH_WallR", (0.45, 4.4, 2.5), loc=( 1.6, 0, 1.25), mat="stone_white", parent=b03)
    sk.add_box("BH_Back", (3.6, 0.45, 2.5), loc=(0, 2.0, 1.25), mat="stone_white", parent=b03)
    sk.add_tapered_box("BH_Roof", (4.2, 4.9), (0.3, 4.6), 1.3, loc=(0, 0, 3.15), mat="roof_terracotta", parent=b03)
    sk.add_box("BH_Pier", (2.2, 2.6, 0.16), loc=(2.6, -1.2, 0.55), mat="wood_oak", parent=b03)
    # Net-drying rack & draped blue fishing net!
    for nx in (1.9, 3.4):
        sk.add_cyl(f"NetPost_{nx}", 0.08, 0.07, 2.2, 5, loc=(nx, -1.6, 1.65), mat="wood_dark", parent=b03)
    sk.add_box("NetBeam", (1.8, 0.08, 0.08), loc=(2.65, -1.6, 2.65), mat="wood_dark", parent=b03)
    sk.add_box("DryingNet", (1.45, 0.06, 1.55), loc=(2.65, -1.6, 1.80), mat="flag_blue", parent=b03)

    # ── B04: 1B Spice-Market Arcade & Striped Canopy Stalls ──
    b04 = sk.make_empty("B04_SpiceArcade_Root", loc=(7, 6, 0), parent=pack)
    sk.add_box("SA_Deck", (6.8, 3.2, 0.25), loc=(0, 0, 0.12), mat="wood_oak", parent=b04)
    for px in (-3.0, -1.0, 1.0, 3.0):
        for py in (-1.3, 1.3):
            sk.add_cyl(f"SA_P_{px}_{py}", 0.10, 0.09, 2.7, 6, loc=(px, py, 1.5), mat="wood_dark", parent=b04)
    # Colorful alternating saffron / crimson / indigo awning bays!
    for idx, (ax, amat) in enumerate([(-2.0, "beak_gold"), (0.0, "flag_red"), (2.0, "flag_blue")]):
        sk.add_box(f"SA_Awning_{idx}", (2.1, 3.6, 0.14), loc=(ax, 0, 2.95), rot=(0.22, 0, 0), mat=amat, parent=b04)
        sk.add_ico(f"SA_Sacks_{idx}", 0.48, 1, loc=(ax, 0.2, 0.55), scale=(1.2, 0.9, 0.8), mat="sand", parent=b04)
    sk.build_lantern_assembly("SA_Lant", loc=(0, -1.3, 2.8), scale=1.0, parent=b04, with_chain=True)

    # ── B05: 1B Harbor Timber Crane & Cargo Warehouse ──
    b05 = sk.make_empty("B05_CargoCrane_Root", loc=(16, 6, 0), parent=pack)
    sk.add_box("CW_Body", (4.8, 4.2, 4.4), loc=(0, 0, 2.2), mat="wood_oak", parent=b05, bevel=0.06)
    sk.add_tapered_box("CW_Roof", (5.4, 4.8), (0.5, 4.4), 1.5, loc=(0, 0, 5.15), mat="wood_deep", parent=b05)
    sk.add_box("CW_HoistDoor", (1.4, 0.14, 1.65), loc=(0, -2.12, 3.15), mat="lantern_glow", parent=b05)
    # Projecting wooden loading crane arm + hanging cargo net!
    sk.add_box("CW_CraneBoom", (0.24, 3.2, 0.24), loc=(0, -3.2, 4.85), rot=(-0.22, 0, 0), mat="wood_dark", parent=b05)
    sk.add_tube("CW_HoistRope", [(0, -4.4, 4.55), (0, -4.4, 1.95)], radius=0.04, segs=5, mat="rope", parent=b05)
    sk.add_box("CW_CargoCrate", (1.05, 1.05, 1.05), loc=(0, -4.4, 1.55), mat="wood_deck", parent=b05, bevel=0.04)

    # ── B06: 1B Cliffside Sailor's Tavern ("The Salt & Lantern") ──
    b06 = sk.make_empty("B06_SailorTavern_Root", loc=(-18, -5, 0), parent=pack)
    sk.add_box("TV_Floor1", (4.6, 3.8, 2.4), loc=(0, 0, 1.2), mat="stone_grey", parent=b06, bevel=0.05)
    sk.add_box("TV_Floor2", (5.2, 4.4, 2.2), loc=(0, -0.1, 3.45), mat="wood_oak", parent=b06, bevel=0.05)
    sk.add_tapered_box("TV_Roof", (5.8, 5.0), (0.4, 4.6), 1.65, loc=(0, -0.1, 5.35), mat="wood_deep", parent=b06)
    sk.add_box("TV_Chimney", (0.75, 0.75, 2.6), loc=(1.8, 1.1, 5.4), mat="stone_grey", parent=b06)
    for wx in (-1.3, 0.0, 1.3):
        sk.add_box(f"TV_Win_{wx}", (0.68, 0.14, 0.72), loc=(wx, -2.32, 3.45), mat="lantern_glow", parent=b06)
    sk.add_box("TV_SignArm", (0.08, 1.1, 0.08), loc=(-2.2, -2.6, 2.35), mat="iron", parent=b06)
    sk.add_box("TV_SignBoard", (0.10, 0.72, 0.55), loc=(-2.2, -3.0, 1.95), mat="wood_deck", parent=b06)

    # ── B07: 1C World Government Harbor Customs Archway ──
    b07 = sk.make_empty("B07_WGCustomsArch_Root", loc=(-10, -5, 0), parent=pack)
    for sx in (-2.4, 2.4):
        sk.add_box(f"WG_Pillar_{sx}", (1.5, 1.8, 5.4), loc=(sx, 0, 2.7), mat="wg_white", parent=b07, bevel=0.05)
        sk.add_box(f"WG_Band_{sx}", (1.62, 1.92, 0.42), loc=(sx, 0, 4.9), mat="wg_navy", parent=b07)
        sk.add_cyl(f"WG_Pole_{sx}", 0.06, 0.05, 2.6, 6, loc=(sx, 0, 6.7), mat="wg_gold", parent=b07)
        sk.add_extruded_poly(f"WG_Flag_{sx}", [(0, 0), (-1.5, 0.12), (-1.3, -0.25), (0, -0.42)], depth=0.04,
                             loc=(sx, 0, 7.85), rot=(math.pi/2, 0, math.pi/2), mat="flag_blue", parent=b07)
    sk.add_box("WG_ArchLintel", (6.6, 2.0, 1.35), loc=(0, 0, 5.8), mat="wg_white", parent=b07, bevel=0.06)
    sk.add_ico("WG_Crest", 0.52, 1, loc=(0, -1.06, 5.8), scale=(1.1, 0.25, 1.1), mat="wg_gold", parent=b07)

    # ── B08: 1C Naval Signal Semaphore Tower (with animated Semaphore_Arm_L/R!) ──
    b08 = sk.make_empty("B08_SemaphoreTower_Root", loc=(-2, -5, 0), parent=pack)
    sk.add_tapered_box("ST_Tower", (2.8, 2.8), (1.9, 1.9), 6.2, loc=(0, 0, 3.1), mat="wg_white", parent=b08, bevel=0.06)
    sk.add_box("ST_Deck", (2.6, 2.6, 0.35), loc=(0, 0, 6.35), mat="wg_navy", parent=b08)
    sk.add_cyl("ST_Mast", 0.14, 0.10, 3.2, 6, loc=(0, 0, 8.0), mat="wg_navy", parent=b08)
    for side, tag in ((-1, "L"), (1, "R")):
        arm = sk.make_empty(f"Semaphore_Arm_{tag}", loc=(side * 0.12, 0, 9.1), rot=(0, side * 0.55, 0), parent=b08)
        sk.add_box(f"SemPaddle_{tag}", (1.85, 0.08, 0.28), loc=(side * 0.92, 0, 0), mat="wg_gold", parent=arm)

    # ── B09: 1C White Stone Sea-Battery Bastion ──
    b09 = sk.make_empty("B09_SeaBattery_Root", loc=(7, -5, 0), parent=pack)
    sk.add_cyl("SB_Base", 3.6, 3.3, 2.6, 8, loc=(0, 0, 1.3), mat="wg_white", parent=b09)
    sk.add_cyl("SB_Trim", 3.45, 3.45, 0.32, 8, loc=(0, 0, 2.55), mat="wg_navy", parent=b09)
    for a in (-0.8, 0.0, 0.8):
        sk.add_cyl(f"SB_Can_{a:.1f}", 0.18, 0.14, 1.65, 7,
                   loc=(math.sin(a) * 3.1, -math.cos(a) * 3.1, 2.85), rot=(math.pi/2, 0, a), mat="iron", parent=b09)
    sk.build_lantern_assembly("SB_Lamp", loc=(0, 0, 2.65), scale=1.35, parent=b09, with_chain=False)

    # ── B10: 1C World Government Courthouse & Notice Hall ──
    b10 = sk.make_empty("B10_WGCourthouse_Root", loc=(16, -5, 0), parent=pack)
    sk.add_box("CH_Plinth", (6.2, 4.8, 0.65), loc=(0, 0, 0.32), mat="stone_grey", parent=b10)
    sk.add_box("CH_Hall", (5.4, 3.8, 3.4), loc=(0, 0.35, 2.35), mat="wg_white", parent=b10)
    for cx in (-2.2, -0.75, 0.75, 2.2):
        sk.add_cyl(f"CH_Col_{cx}", 0.22, 0.20, 3.3, 7, loc=(cx, -1.9, 2.3), mat="wg_white", parent=b10)
    sk.add_tapered_box("CH_Pediment", (6.0, 4.6), (0.4, 4.4), 1.35, loc=(0, 0, 4.72), mat="wg_navy", parent=b10)
    # Public wooden Wanted-Poster Notice Board standing outside!
    sk.add_box("Notice_Board", (1.6, 0.14, 1.25), loc=(2.6, -2.8, 1.35), mat="wood_dark", parent=b10)
    sk.add_box("Notice_Sheet", (0.52, 0.16, 0.68), loc=(2.4, -2.82, 1.42), mat="paper_page", parent=b10)

    # ── B11: 1D Tide-Bell Watchhouse (Border of Humanity!) ──
    b11 = sk.make_empty("B11_TideBellHouse_Root", loc=(-10, -15, 0), parent=pack)
    for sx in (-1.4, 1.4):
        for sy in (-1.4, 1.4):
            sk.add_cyl(f"TB_Stilt_{sx}_{sy}", 0.14, 0.14, 2.6, 6, loc=(sx, sy, 1.1), mat="wood_deep", parent=b11)
    sk.add_box("TB_Deck", (3.6, 3.8, 0.16), loc=(0, 0, 2.4), mat="wood_oak", parent=b11)
    sk.add_box("TB_Cabin", (2.6, 2.4, 2.3), loc=(0, 0.4, 3.6), mat="wood_dark", parent=b11)
    sk.add_tapered_box("TB_Roof", (3.2, 3.0), (0.3, 2.6), 1.2, loc=(0, 0.4, 5.35), mat="wood_weathered", parent=b11)
    sk.add_box("TB_Win", (0.55, 0.12, 0.62), loc=(0, -0.82, 3.7), mat="lantern_glow", parent=b11)
    # Giant hanging weathered iron fog-bell out over the surf!
    sk.add_box("TB_BellBeam", (0.22, 1.8, 0.22), loc=(0, -1.65, 4.65), mat="wood_deep", parent=b11)
    sk.add_lathe("TB_FogBell", [(0.12, 0), (0.38, -0.35), (0.56, -0.78)], segs=8, loc=(0, -2.25, 4.55), mat="iron", parent=b11)

    # ── B12: 1D Driftwood Shipwright Drydock (Half-Built Boat Ribcage!) ──
    b12 = sk.make_empty("B12_ShipwrightDock_Root", loc=(4, -15, 0), parent=pack)
    sk.add_box("DD_Slipway", (4.6, 6.2, 0.22), loc=(0, 0, 0.12), rot=(0.10, 0, 0), mat="wood_oak", parent=b12)
    # Curved exposed oak boat keel & ribs on wooden cradles!
    sk.add_box("DD_Keel", (0.26, 4.6, 0.34), loc=(0, 0, 0.68), mat="wood_dark", parent=b12)
    for ry in (-1.8, -0.9, 0.0, 0.9, 1.8):
        w = 1.25 - abs(ry) * 0.32
        pts = [(-w, ry, 1.95), (-w*0.85, ry, 1.05), (0, ry, 0.72), (w*0.85, ry, 1.05), (w, ry, 1.95)]
        sk.add_tube(f"DD_Rib_{ry:.1f}", pts, radius=0.09, segs=5, mat="wood_deck", parent=b12)
    # Slanted tarred timber shed beside slipway + single warm lantern!
    sk.add_box("DD_ShedWall", (2.2, 4.2, 2.5), loc=(3.2, 0.4, 1.25), mat="wood_deep", parent=b12)
    sk.add_box("DD_ShedRoof", (3.2, 4.8, 0.16), loc=(3.0, 0.4, 2.75), rot=(0, 0.24, 0), mat="wood_weathered", parent=b12)
    sk.build_lantern_assembly("DD_Lant", loc=(1.8, -1.6, 2.45), scale=1.0, parent=b12, with_chain=True)

    sk.export_glb("buildings_z1_human.glb")
    return sk.render_preview("b10_01_z1_buildings.png", cam_loc=(0, -34, 16), cam_target=(0, -3, 2.5), lens=32, bg_hex="#4EB2B8")


def build_z2_superstition_buildings():
    sk.reset_scene()
    pack = sk.make_empty("Buildings_Z2_Superstition_Pack")

    # ── B13: Cliffside Tide-Offering Shrine Pavilion ──
    b13 = sk.make_empty("B13_ShrinePavilion_Root", loc=(-14, 3, 0), parent=pack)
    for sx in (-1.8, 1.8):
        for sy in (-1.8, 1.8):
            sk.add_cyl(f"SP_Pile_{sx}_{sy}", 0.16, 0.15, 2.2, 6, loc=(sx, sy, 0.8), mat="wood_deep", parent=b13)
    sk.add_box("SP_Floor", (4.4, 4.4, 0.22), loc=(0, 0, 1.9), mat="wood_dark", parent=b13)
    for sx in (-1.6, 1.6):
        for sy in (-1.6, 1.6):
            sk.add_cyl(f"SP_Col_{sx}_{sy}", 0.14, 0.12, 2.8, 6, loc=(sx, sy, 3.35), mat="roof_terracotta", parent=b13)
    sk.add_tapered_box("SP_Roof1", (5.6, 5.6), (3.2, 3.2), 1.15, loc=(0, 0, 5.25), mat="stone_dark", parent=b13)
    sk.add_tapered_box("SP_Roof2", (4.0, 4.0), (0.6, 0.6), 1.25, loc=(0, 0, 6.40), mat="stone_dark", parent=b13)
    sk.build_lantern_assembly("SP_LantL", loc=(-1.6, -2.1, 4.6), scale=1.1, parent=b13, with_chain=True)
    sk.build_lantern_assembly("SP_LantR", loc=( 1.6, -2.1, 4.6), scale=1.1, parent=b13, with_chain=True)

    # ── B14: Stilt-Village Fog Houses (Linked by Rope Catwalk!) ──
    b14 = sk.make_empty("B14_StiltHouses_Root", loc=(-5, 3, 0), parent=pack)
    for idx, (hx, h) in enumerate([(-2.2, 3.2), (2.2, 3.8)]):
        for sx in (-0.9, 0.9):
            for sy in (-0.9, 0.9):
                sk.add_cyl(f"SH_Stilt_{idx}_{sx}_{sy}", 0.11, 0.10, h, 5, loc=(hx+sx, sy, h*0.5), mat="wood_deep", parent=b14)
        sk.add_box(f"SH_Home_{idx}", (2.4, 2.4, 2.2), loc=(hx, 0, h + 1.1), mat="wood_dark", parent=b14)
        sk.add_tapered_box(f"SH_Roof_{idx}", (3.0, 3.0), (0.3, 2.6), 1.5, loc=(hx, 0, h + 2.95), mat="stone_dark", parent=b14)
        sk.add_box(f"SH_Win_{idx}", (0.55, 0.12, 0.58), loc=(hx, -1.22, h + 1.15), mat="lantern_glow", parent=b14)
    # Catwalk plank bridge linking the two stilt houses!
    sk.add_box("SH_Bridge", (2.6, 0.85, 0.12), loc=(0, 0, 3.35), rot=(0, -0.18, 0), mat="wood_oak", parent=b14)

    # ── B15: Wind-Chime Cliff Pagoda Spire ──
    b15 = sk.make_empty("B15_WindChimeSpire_Root", loc=(4, 3, 0), parent=pack)
    sk.add_box("WC_Base", (2.6, 2.6, 1.4), loc=(0, 0, 0.7), mat="stone_moss", parent=b15)
    for tier in range(3):
        w = 2.4 - tier * 0.48
        z = 1.6 + tier * 2.15
        sk.add_box(f"WC_Core_{tier}", (w*0.65, w*0.65, 1.65), loc=(0, 0, z + 0.8), mat="wood_dark", parent=b15)
        sk.add_tapered_box(f"WC_Eave_{tier}", (w*1.35, w*1.35), (w*0.55, w*0.55), 0.75, loc=(0, 0, z + 1.85), mat="stone_dark", parent=b15)
        for sx in (-1, 1):
            sk.add_cyl(f"WC_Chime_{tier}_{sx}", 0.04, 0.04, 0.55, 5, loc=(sx*w*0.62, -w*0.62, z + 1.25), mat="paper_page", parent=b15)
    sk.add_cyl("WC_Finial", 0.10, 0.02, 1.5, 6, loc=(0, 0, 8.6), mat="brass", parent=b15)

    # ── B16: Low-Tide Lantern Fish-Market Wharf ──
    b16 = sk.make_empty("B16_LanternWharf_Root", loc=(13, 3, 0), parent=pack)
    sk.add_box("LW_Dock", (6.2, 3.8, 0.28), loc=(0, 0, 0.45), mat="wood_dark", parent=b16)
    for sx in (-2.0, 0.0, 2.0):
        sk.add_box(f"LW_Stall_{sx}", (1.5, 1.4, 0.95), loc=(sx, 0.4, 1.05), mat="wood_oak", parent=b16)
        sk.add_box(f"LW_Canopy_{sx}", (1.75, 2.0, 0.12), loc=(sx, 0.4, 2.65), rot=(0.2, 0, 0), mat="wood_weathered", parent=b16)
        sk.build_lantern_assembly(f"LW_Lant_{sx}", loc=(sx, -0.55, 2.55), scale=0.85, parent=b16, with_chain=True)

    # ── B17: Misty Harbor Apothecary & Charm Shack ──
    b17 = sk.make_empty("B17_CharmShack_Root", loc=(-10, -7, 0), parent=pack)
    sk.add_tapered_box("CS_Hut", (3.2, 2.8), (3.5, 3.1), 2.6, loc=(0, 0, 1.3), mat="wood_dark", parent=b17, bevel=0.05)
    sk.add_tapered_box("CS_Roof", (4.1, 3.7), (0.4, 3.3), 1.65, loc=(0, 0, 3.4), mat="stone_moss", parent=b17)
    sk.add_box("CS_Win", (0.65, 0.12, 0.65), loc=(0, -1.55, 1.45), mat="orb_cyan", parent=b17)
    # Glowing glass ward-bottles hanging under eaves!
    for bx in (-1.2, -0.4, 0.4, 1.2):
        sk.add_ico(f"CS_Charm_{bx}", 0.14, 1, loc=(bx, -1.75, 2.35), mat="orb_cyan" if bx < 0 else "orb_amber", parent=b17)

    # ── B18: Tide-Watcher's Stone Beacon Cairn ──
    b18 = sk.make_empty("B18_BeaconCairn_Root", loc=(0, -7, 0), parent=pack)
    sk.add_cyl("BC_Stack", 2.1, 0.95, 4.6, 7, loc=(0, 0, 2.3), mat="stone_moss", parent=b18)
    sk.add_lathe("BC_Brazier", [(0.65, 0), (1.05, 0.65), (0.95, 0.85)], segs=7, loc=(0, 0, 4.6), mat="iron", parent=b18)
    sk.add_ico("BC_Fire", 0.68, 1, loc=(0, 0, 5.55), scale=(1.0, 1.0, 1.45), mat="fire_glow", parent=b18)

    # ── B19: Smuggler's Pier Tavern (The Spy's Haunt!) ──
    b19 = sk.make_empty("B19_SpyTavern_Root", loc=(10, -7, 0), parent=pack)
    sk.add_box("SPYT_Body", (4.8, 3.4, 2.5), loc=(0, 0, 1.25), mat="wood_deep", parent=b19)
    sk.add_tapered_box("SPYT_Roof", (5.4, 4.0), (0.6, 3.6), 1.15, loc=(0, 0, 3.05), mat="stone_dark", parent=b19)
    # One solitary flickering back candlelit window (F05 atmosphere!)
    sk.add_box("SPYT_CandleWin", (0.58, 0.12, 0.62), loc=(1.1, -1.72, 1.35), mat="fire_glow", parent=b19)
    sk.add_box("SPYT_Overhang", (5.2, 1.6, 0.14), loc=(0, -2.2, 2.45), rot=(0.24, 0, 0), mat="wood_dark", parent=b19)

    sk.export_glb("buildings_z2_superstition.glb")
    return sk.render_preview("b10_02_z2_buildings.png", cam_loc=(0, -28, 13), cam_target=(0, -1, 2.5), lens=34, bg_hex="#183038")


def build_z3_cursed_buildings():
    sk.reset_scene()
    pack = sk.make_empty("Buildings_Z3_Cursed_Pack")

    # ── B20: Mask-Carver's Cliff Workshop (F06 World!) ──
    b20 = sk.make_empty("B20_MaskWorkshop_Root", loc=(-12, 2, 0), parent=pack)
    sk.add_tapered_box("MW_Body", (3.8, 3.2), (3.4, 2.9), 2.7, loc=(0, 0, 1.35), mat="wood_oak", parent=b20)
    sk.add_tapered_box("MW_Roof", (4.6, 3.9), (0.4, 3.5), 1.6, loc=(0, 0, 3.45), mat="wood_deep", parent=b20)
    sk.add_box("MW_Hearth", (0.82, 0.14, 1.15), loc=(0, -1.62, 0.65), mat="fire_glow", parent=b20)
    # Giant carved wooden cedar mask sign hanging over doorway!
    sk.add_tapered_box("MW_MaskSign", (0.62, 0.14), (0.78, 0.16), 0.95, loc=(0, -1.78, 2.25), mat="wood_deck", parent=b20)

    # ── B21: Warm-Food Empty Cliff Cottage (Bright hearth, zero residents!) ──
    b21 = sk.make_empty("B21_WarmEmptyCottage_Root", loc=(-4, 2, 0), parent=pack)
    sk.add_box("WCot_Body", (3.6, 2.9, 2.3), loc=(0, 0, 1.15), mat="stone_grey", parent=b21)
    sk.add_tapered_box("WCot_Roof", (4.2, 3.5), (0.4, 3.2), 1.4, loc=(0, 0, 2.98), mat="wood_dark", parent=b21)
    sk.add_box("WCot_DoorGlow", (0.85, 0.14, 1.45), loc=(0, -1.48, 0.75), mat="fire_glow", parent=b21)
    sk.add_box("WCot_WinGlow", (0.65, 0.14, 0.65), loc=(1.1, -1.48, 1.35), mat="lantern_glow", parent=b21)
    sk.add_box("WCot_Chimney", (0.62, 0.62, 2.0), loc=(-1.1, 0.6, 3.2), mat="stone_dark", parent=b21)

    # ── B22: Half-Submerged Clan Cadryla Obelisk Gate (F07 World!) ──
    b22 = sk.make_empty("B22_CadrylaObelisk_Root", loc=(4, 2, 0), parent=pack)
    for sx in (-1.65, 1.65):
        sk.add_tapered_box(f"CO_Pillar_{sx}", (1.1, 1.1), (0.65, 0.65), 6.2,
                           loc=(sx, 0, 2.9), rot=(0.08, sx * -0.06, 0), mat="stone_dark", parent=b22)
        sk.add_box(f"CO_Rune_{sx}", (0.22, 1.15, 2.6), loc=(sx, 0, 3.2), mat="thalori_glow", parent=b22)
    sk.add_box("CO_BrokenLintel", (4.6, 1.15, 0.85), loc=(0, 0, 5.75), rot=(0, 0.08, 0), mat="stone_moss", parent=b22)

    # ── B23: Root-Cradled Cliff Monolith Hut ──
    b23 = sk.make_empty("B23_RootMonolithHut_Root", loc=(12, 2, 0), parent=pack)
    sk.add_ico("RM_BaseCanopy", 2.2, 1, loc=(0, 0, 0.7), scale=(1.2, 1.2, 0.55), mat="stone_moss", parent=b23)
    sk.add_cyl("RM_Trunk", 0.55, 0.75, 2.6, 6, loc=(0, 0, 2.0), mat="wood_deep", parent=b23)
    # Stone dwelling nestled up inside upturned roots!
    sk.add_box("RM_Hut", (2.4, 2.4, 2.2), loc=(0, 0, 3.9), mat="stone_dark", parent=b23)
    sk.add_box("RM_Glow", (0.62, 0.14, 0.68), loc=(0, -1.22, 3.9), mat="orb_cyan", parent=b23)
    for r in range(4):
        a = r * (math.pi * 0.5) + 0.4
        sk.add_tube(f"RM_Root_{r}", [(math.cos(a)*0.8, math.sin(a)*0.8, 3.2), (math.cos(a)*1.6, math.sin(a)*1.6, 5.8)],
                    radius=0.18, r_end=0.05, segs=5, mat="wood_deep", parent=b23)

    # ── B24: Drowned Tidal Colonnade ──
    b24 = sk.make_empty("B24_DrownedColonnade_Root", loc=(-6, -7, 0), parent=pack)
    sk.add_cyl("DC_Plinth", 4.4, 4.4, 0.6, 10, loc=(0, 0, 0.2), mat="stone_dark", parent=b24)
    for k in range(5):
        a = -1.2 + k * 0.6
        h = 4.2 - (k % 2) * 1.15
        sk.add_cyl(f"DC_Col_{k}", 0.42, 0.36, h, 7, loc=(math.sin(a)*3.4, math.cos(a)*3.4, h*0.5), mat="stone_grey", parent=b24)
    sk.add_ico("DC_CenterAltar", 0.55, 1, loc=(0, 0.5, 0.9), mat="orb_cyan", parent=b24)

    # ── B25: Eclipse Watch-Bell Sanctuary (with Eclipse_Bell_Pivot!) ──
    b25 = sk.make_empty("B25_EclipseBelfry_Root", loc=(6, -7, 0), parent=pack)
    sk.add_tapered_box("EB_Base", (2.8, 2.8), (2.2, 2.2), 3.6, loc=(0, 0, 1.8), mat="stone_dark", parent=b25)
    for sx in (-0.85, 0.85):
        sk.add_box(f"EB_Post_{sx}", (0.35, 0.35, 2.4), loc=(sx, 0, 4.8), mat="stone_dark", parent=b25)
    sk.add_tapered_box("EB_Spire", (2.8, 2.8), (0.15, 0.15), 2.8, loc=(0, 0, 7.35), mat="wood_deep", parent=b25)
    ebell = sk.make_empty("Eclipse_Bell_Pivot", loc=(0, 0, 5.8), parent=b25)
    sk.add_lathe("EB_Bell", [(0.12, 0), (0.36, -0.35), (0.50, -0.78)], segs=8, mat="iron", parent=ebell)

    sk.export_glb("buildings_z3_cursed.glb")
    return sk.render_preview("b10_03_z3_buildings.png", cam_loc=(0, -26, 12), cam_target=(0, -1, 2.8), lens=34, bg_hex="#13162A")


def build_z4_captain_buildings():
    sk.reset_scene()
    pack = sk.make_empty("Buildings_Z4_Captain_Pack")

    # ── B26: Abandoned Silver Customs Warehouse (Boarded & Poster-Covered!) ──
    b26 = sk.make_empty("B26_AbandonedWarehouse_Root", loc=(-14, 0, 0), parent=pack)
    sk.add_box("AW_Body", (5.4, 3.8, 3.6), loc=(0, 0, 1.8), mat="stone_grey", parent=b26)
    sk.add_tapered_box("AW_Roof", (5.8, 4.2), (0.6, 3.8), 1.25, loc=(0, 0, 4.2), mat="wood_weathered", parent=b26)
    # Boarded-up door planks + peeling poster patches
    sk.add_box("AW_Door", (1.3, 0.14, 2.1), loc=(0, -1.92, 1.05), mat="wood_deep", parent=b26)
    sk.add_box("AW_Board1", (1.6, 0.22, 0.22), loc=(0, -1.96, 1.4), rot=(0, 0.18, 0), mat="wood_weathered", parent=b26)
    for px, pz in ((-1.7, 1.8), (-1.1, 1.5), (1.6, 1.7)):
        sk.add_box(f"AW_Poster_{px}", (0.52, 0.08, 0.68), loc=(px, -1.93, pz), mat="paper_aged", parent=b26)

    # ── B27: Silent Ruined Windmill (BROKEN SAILS — Ghost Echo of Zone 1A B01!) ──
    b27 = sk.make_empty("B27_RuinedWindmill_Root", loc=(-6, 0, 0), parent=pack)
    sk.add_cyl("RWM_Base", 1.85, 1.35, 5.0, 8, loc=(0, 0, 2.5), mat="wood_weathered", parent=b27)
    sk.add_cyl("RWM_Cap", 1.50, 0.35, 1.35, 8, loc=(0, 0, 5.65), rot=(0.12, -0.10, 0), mat="stone_grey", parent=b27)
    # Motionless broken wooden sail arms missing half their ribs!
    for k, slen in [(0, 2.8), (1, 1.6), (2, 2.4), (3, 1.1)]:
        a = k * (math.pi * 0.5) + 0.38
        arm = sk.make_empty(f"RWM_Arm_{k}", loc=(0, -1.55, 4.75), rot=(0, a, 0), parent=b27)
        sk.add_box(f"RWM_Spar_{k}", (0.12, 0.10, slen), loc=(0, 0, slen * 0.5), mat="wood_weathered", parent=arm)

    # ── B28: Empty Orchard Caretaker's Shed (F11 World!) ──
    b28 = sk.make_empty("B28_OrchardShed_Root", loc=(1, 0, 0), parent=pack)
    sk.add_box("OS_Body", (3.2, 2.6, 2.1), loc=(0, 0, 1.05), mat="wood_weathered", parent=b28)
    sk.add_tapered_box("OS_Roof", (3.7, 3.1), (0.3, 2.8), 1.1, loc=(0, 0, 2.65), mat="stone_grey", parent=b28)
    sk.add_box("OS_OpenDoor", (0.75, 0.12, 1.45), loc=(-0.2, -1.35, 0.72), rot=(0, 0, 0.55), mat="wood_dark", parent=b28)

    # ── B29: Graveyard Hill Memorial Chapel (F12 -> Underground Hallway!) ──
    b29 = sk.make_empty("B29_GraveyardChapel_Root", loc=(8, 0, 0), parent=pack)
    sk.add_box("GC_Body", (3.6, 4.6, 2.8), loc=(0, 0, 1.4), mat="stone_grey", parent=b29)
    sk.add_tapered_box("GC_Roof", (4.1, 5.0), (0.3, 4.6), 1.65, loc=(0, 0, 3.6), mat="stone_dark", parent=b29)
    sk.add_box("GC_DarkPortal", (1.25, 0.25, 2.05), loc=(0, -2.28, 1.05), mat="vinyl_black", parent=b29)
    sk.add_box("GC_CrossV", (0.14, 0.14, 1.25), loc=(0, -2.35, 4.9), mat="stone_white", parent=b29)
    sk.add_box("GC_CrossH", (0.72, 0.14, 0.14), loc=(0, -2.35, 5.18), mat="stone_white", parent=b29)

    # ── B30: The Captain's Dark Echo Lighthouse (Unlit Silver Twin of Wake-Up Lighthouse!) ──
    b30 = sk.make_empty("B30_EchoLighthouse_Root", loc=(15, 0, 0), parent=pack)
    sk.add_cyl("ELH_Base", 1.55, 1.20, 3.0, 8, loc=(0, 0, 1.5), mat="stone_grey", parent=b30)
    sk.add_cyl("ELH_Stripe", 1.20, 1.02, 1.5, 8, loc=(0, 0, 3.75), mat="wood_weathered", parent=b30)
    sk.add_cyl("ELH_Mid", 1.02, 0.86, 2.5, 8, loc=(0, 0, 5.75), mat="stone_grey", parent=b30)
    sk.add_cyl("ELH_Gallery", 1.18, 1.18, 0.30, 8, loc=(0, 0, 7.12), mat="stone_dark", parent=b30)
    # Dark unlit lantern room — eerie silent twin before F14!
    sk.add_cyl("ELH_DarkGlass", 0.74, 0.74, 1.20, 8, loc=(0, 0, 7.85), mat="stone_dark", parent=b30)
    sk.add_cyl("ELH_Roof", 0.96, 0.06, 1.15, 8, loc=(0, 0, 9.0), mat="wood_weathered", parent=b30)

    sk.export_glb("buildings_z4_captain.glb")
    return sk.render_preview("b10_04_z4_buildings.png", cam_loc=(0, -28, 11), cam_target=(0.5, 0, 3.4), lens=36, bg_hex="#687280")


if __name__ == "__main__":
    ps = [
        build_z1_human_buildings(),
        build_z2_superstition_buildings(),
        build_z3_cursed_buildings(),
        build_z4_captain_buildings(),
    ]
    print("BATCH 10 (30 BUILDINGS) COMPLETE:", ps)
