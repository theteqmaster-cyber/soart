"""
build_batch5_z3_z4.py — Batch 5 Zone 3 & Zone 4 World Landmarks & Orb Props for SoarT.

Builds and exports (7 GLBs):
 26. landmark_z3_mask_village.glb  (F06: Cliffside huts with glowing orange hearths, iron Sunset Bell Tower + hero Cedar Mask)
 27. landmark_z3_sunken_ruins.glb  (F07: Leaning broken statues + half-submerged Cadryla Temple Portal with Door_L/Door_R & cyan glow)
 28. landmark_z3_wonders.glb       (Zone 3: Giant Sea-Turtle Island, Floating Waterfall Islet & Jagged Black Siren Spire)
 29. landmark_z4_abandoned_pier.glb(F10: Silver abandoned brick wall with 3 layered peeling Wanted Posters!)
 30. landmark_z4_fruit_island.glb  (F11: Quiet pale-silver orchard island, stone jetty & hinged wooden Gangplank)
 31. landmark_z4_crew_graveyard.glb(F12: Sloping grey turf hill with weathered wooden crosses, pale blossoms & 1 freshly dug empty grave!)
 32. prop_blade_of_justice.glb     (F13: Scarred steel Blade of Justice + gouged hilt emblem + flickering iron wall torch sconce)
"""

import os
import sys
import math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk


def build_z3_mask_village():
    sk.reset_scene()
    root = sk.make_empty("Landmark_Z3_MaskVillage_Root")

    # Dramatic dark volcanic cliff island
    sk.add_ico("MaskCliff", 6.2, 2, loc=(0, 0, 0.5), scale=(1.35, 1.0, 0.55), mat="stone_dark", parent=root, jitter=0.14, seed=31)
    # Tilted timber cliff huts perched cleanly above cliff ridge with bright warm hearth windows!
    huts = [(-3.0, -0.6, 3.15, 1.9, 1.5, 1.6, 0.2), (-0.8, 0.8, 3.45, 2.2, 1.6, 1.8, -0.1), (2.4, -0.8, 3.05, 1.8, 1.4, 1.5, -0.3)]
    for idx, (hx, hy, hz, w, d, h, yaw) in enumerate(huts):
        hut = sk.make_empty(f"Hut_{idx}", loc=(hx, hy, hz), rot=(0, 0, yaw), parent=root)
        sk.add_tapered_box(f"HutBody_{idx}", (w, d), (w*0.92, d*0.92), h, loc=(0, 0, h*0.5), mat="wood_oak", parent=hut, bevel=0.04)
        sk.add_tapered_box(f"HutRoof_{idx}", (w+0.5, d+0.5), (0.2, d+0.2), 1.1, loc=(0, 0, h+0.52), mat="wood_dark", parent=hut)
        sk.add_box(f"HutHearth_{idx}", (0.48, 0.08, 0.50), loc=(0, -d*0.5-0.02, h*0.52), mat="fire_glow", parent=hut)

    # Central Iron Sunset Bell Tower (`Bell_Pivot` swings to toll sunset!)
    bt = sk.make_empty("Sunset_BellTower", loc=(0.5, -1.8, 3.25), parent=root)
    for sx in (-0.55, 0.55):
        sk.add_cyl(f"BellPost_{sx}", 0.11, 0.09, 3.4, 6, loc=(sx, 0, 1.7), mat="wood_dark", parent=bt)
    sk.add_box("BellBeam", (1.6, 0.22, 0.22), loc=(0, 0, 3.35), mat="wood_deep", parent=bt)
    sk.add_tapered_box("BellRoof", (1.8, 1.2), (0.3, 0.2), 0.75, loc=(0, 0, 3.82), mat="stone_dark", parent=bt)
    bell = sk.make_empty("Bell_Pivot", loc=(0, 0, 3.22), parent=bt)
    sk.add_lathe("Iron_Bell", [(0.08, 0.0), (0.24, -0.22), (0.34, -0.58), (0.42, -0.72), (0.36, -0.72)],
                 segs=8, mat="iron", parent=bell)

    # Hero Carved Cedar Wooden Mask Prop (`Prop_Cedar_Mask` — accessible as separate sub-tree!)
    mask = sk.make_empty("Prop_Cedar_Mask", loc=(-2.9, -4.2, 4.1), rot=(0, 0, 0.35), parent=root)
    sk.add_tapered_box("Mask_Face", (0.72, 0.20), (0.94, 0.24), 1.18, loc=(0, 0, 0), mat="wood_deck", parent=mask, bevel=0.06)
    for sx in (-0.20, 0.20):
        sk.add_box(f"Mask_EyeHole_{sx}", (0.18, 0.22, 0.11), loc=(sx, -0.06, 0.20), mat="vinyl_black", parent=mask)
    sk.add_box("Mask_Nose", (0.11, 0.18, 0.34), loc=(0, -0.12, -0.02), mat="wood_oak", parent=mask)
    sk.add_box("Mask_Mouth", (0.32, 0.20, 0.09), loc=(0, -0.06, -0.32), mat="vinyl_black", parent=mask)

    sk.export_glb("landmark_z3_mask_village.glb")
    return sk.render_preview("b5_01_mask_village.png", cam_loc=(9.2, -13.5, 7.2), cam_target=(0, 0, 2.8), lens=36, bg_hex="#181228")


def build_z3_sunken_ruins():
    """F07: Half-Submerged Clan Cadryla Stone Temple with glowing cyan crest & opening Door_L/Door_R!"""
    sk.reset_scene()
    root = sk.make_empty("Landmark_Z3_SunkenRuins_Root")

    # Submerged stone temple base & grand staircase descending into dark teal swells
    sk.add_box("Temple_Plinth", (8.8, 5.2, 1.4), loc=(0, 0, 0.2), mat="stone_moss", parent=root, bevel=0.08)
    for step in range(4):
        sk.add_box(f"Step_{step}", (5.6, 0.75, 0.32), loc=(0, -2.6 - step * 0.65, 0.70 - step * 0.28), mat="stone_dark", parent=root)

    # Ornate Carved Stone Portal Archway
    for sx in (-2.2, 2.2):
        sk.add_box(f"PortalPillar_{sx}", (1.15, 1.25, 5.2), loc=(sx, 0, 3.2), mat="stone_dark", parent=root, bevel=0.06)
    sk.add_box("PortalLintel", (6.4, 1.45, 1.15), loc=(0, 0, 6.25), mat="stone_moss", parent=root, bevel=0.08)
    # Glowing Cyan CLAN CADRYLA Crest carved right into the lintel!
    sk.add_ico("Cadryla_Crest_Core", 0.34, 1, loc=(0, -0.76, 6.25), scale=(1.0, 0.3, 1.35), mat="thalori_glow", parent=root)
    for sx in (-0.65, 0.65):
        sk.add_box(f"Cadryla_Crest_Wing_{sx}", (0.48, 0.12, 0.14), loc=(sx, -0.76, 6.25), rot=(0, sx * 0.45, 0), mat="thalori_glow", parent=root)

    # Interior cyan light chamber behind the stone doors!
    sk.add_box("Portal_InnerGlow", (3.2, 0.35, 4.4), loc=(0, 0.45, 3.1), mat="thalori_glow", parent=root)

    # Animated Stone Temple Doors (`Door_L` & `Door_R` crack open in F07!)
    dl = sk.make_empty("Door_L", loc=(-1.62, -0.15, 3.1), rot=(0, 0, 0.24), parent=root)
    sk.add_box("DoorSlab_L", (1.58, 0.32, 4.4), loc=(0.79, 0, 0), mat="stone_grey", parent=dl, bevel=0.04)
    dr = sk.make_empty("Door_R", loc=( 1.62, -0.15, 3.1), rot=(0, 0, -0.24), parent=root)
    sk.add_box("DoorSlab_R", (1.58, 0.32, 4.4), loc=(-0.79, 0, 0), mat="stone_grey", parent=dr, bevel=0.04)

    # Colossal Broken Leaning Ancient Statues flanking the temple + Stone Offering Bowls
    sk.add_tapered_box("LeaningStatue_L", (1.6, 1.5), (1.1, 1.0), 6.2, loc=(-5.2, -1.2, 2.2), rot=(0.25, -0.38, 0.3), mat="stone_moss", parent=root, bevel=0.10)
    sk.add_tapered_box("LeaningStatue_R", (1.5, 1.4), (0.9, 0.9), 4.6, loc=( 5.0, -0.6, 1.6), rot=(-0.18, 0.32, -0.2), mat="stone_dark", parent=root, bevel=0.10)
    for ox in (-2.8, 2.8):
        sk.add_lathe(f"OfferingBowl_{ox}", [(0.32, 0.0), (0.48, 0.25), (0.44, 0.38)], segs=8, loc=(ox, -1.95, 0.92), mat="stone_grey", parent=root)
        sk.add_ico(f"BowlGlow_{ox}", 0.22, 1, loc=(ox, -1.95, 1.24), mat="orb_cyan", parent=root)

    sk.export_glb("landmark_z3_sunken_ruins.glb")
    return sk.render_preview("b5_02_sunken_ruins.png", cam_loc=(6.5, -13.2, 5.2), cam_target=(0, 0, 3.0), lens=36, bg_hex="#071B22")


def build_z3_wonders():
    """Zone 3 Ambient Wonders: Giant Sea-Turtle Island, Floating Waterfall Islet & Siren Spire!"""
    sk.reset_scene()
    pack = sk.make_empty("Z3_Wonders_Pack")

    # 1. Giant Sea-Turtle Island (X = -8)
    turt = sk.make_empty("Turtle_Island_Root", loc=(-7.5, 0, 0), parent=pack)
    sk.add_ico("Turtle_Shell", 4.6, 2, loc=(0, 0, 1.1), scale=(1.25, 1.48, 0.62), mat="stone_moss", parent=turt, jitter=0.10, seed=35)
    sk.add_tapered_box("Turtle_Head", (1.6, 2.4), (1.1, 1.7), 1.4, loc=(0, -6.2, 0.9), rot=(-0.22, 0, 0), mat="stone_dark", parent=turt, bevel=0.12)
    for sx in (-1, 1):
        sk.add_tapered_box(f"Turtle_Flipper_{sx}", (2.6, 1.4), (1.4, 0.9), 0.45, loc=(sx*5.4, -2.5, 0.2), rot=(0, 0, sx*0.4), mat="stone_dark", parent=turt)
    # Ancient mossy trees growing on turtle shell!
    for tx, ty, tz in ((-1.2, 0.6, 3.3), (1.4, -0.8, 3.2), (0.2, 1.8, 3.0)):
        sk.add_cyl(f"TT_{tx:.1f}", 0.22, 0.14, 1.8, 6, loc=(tx, ty, tz + 0.8), mat="wood_deep", parent=turt)
        sk.add_ico(f"TC_{tx:.1f}", 1.25, 1, loc=(tx, ty, tz + 2.2), scale=(1.2, 1.2, 0.85), mat="foliage_dark", parent=turt)

    # 2. Floating Waterfall Islet hovering above mist (X = +1)
    flt = sk.make_empty("Floating_Waterfall_Root", loc=(1.5, 0, 5.2), parent=pack)
    sk.add_lathe("Float_Rock", [(0.15, -3.2), (1.4, -1.5), (3.1, 0.0), (3.4, 0.85), (2.2, 1.2)], segs=7, mat="stone_dark", parent=flt)
    sk.add_ico("Float_TopGrass", 2.9, 1, loc=(0, 0, 1.15), scale=(1.05, 1.05, 0.30), mat="stone_moss", parent=flt)
    # Luminous glowing cyan waterfall ribbon cascading down into fog!
    sk.add_tapered_box("Waterfall_Ribbon", (1.45, 0.16), (0.95, 0.12), 6.4, loc=(0, -2.65, -2.2), mat="orb_cyan", parent=flt)

    # 3. Jagged Black Siren Spire (X = +8.5 — F08!)
    sp = sk.make_empty("Siren_Spire_Root", loc=(8.2, 0, 0), parent=pack)
    sk.add_tapered_box("Spire_Main", (2.8, 2.4), (0.45, 0.35), 7.4, loc=(0, 0, 3.5), rot=(0.08, -0.10, 0.2), mat="stone_dark", parent=sp, bevel=0.08)
    sk.add_tapered_box("Spire_Sub", (1.8, 1.6), (0.35, 0.30), 4.2, loc=(-1.4, -0.8, 1.9), rot=(-0.12, 0.16, 0), mat="stone_dark", parent=sp)

    sk.export_glb("landmark_z3_wonders.glb")
    return sk.render_preview("b5_03_z3_wonders.png", cam_loc=(1.0, -24.5, 9.2), cam_target=(0.5, 0, 3.4), lens=36, bg_hex="#13162A")


def build_z4_abandoned_pier():
    """F10: Silver Abandoned Port Brick Wall with 3 Layered Peeling Wanted Posters!"""
    sk.reset_scene()
    root = sk.make_empty("Landmark_Z4_AbandonedPier_Root")

    # Silver weathered wooden quay & cracked brick harbor wall
    sk.add_box("Z4_QuayDeck", (7.2, 3.2, 0.22), loc=(0, -0.6, 0.11), mat="wood_weathered", parent=root, bevel=0.02)
    sk.add_box("Z4_BrickWall", (6.8, 0.65, 3.8), loc=(0, 0.95, 2.0), mat="stone_grey", parent=root, bevel=0.04)
    sk.add_box("Z4_WallCap", (7.0, 0.85, 0.24), loc=(0, 0.95, 3.98), mat="stone_white", parent=root)

    # 3 Stacked Layered Wanted Posters (each pivoted at top edge to peel up in Zone 4 wind!)
    layers = [
        ("Poster_Layer_3_Century", 0.59, "paper_aged", 0.04, 0.0),   # Deepest century-yellowed sheet
        ("Poster_Layer_2_Alias",   0.56, "paper_page", -0.05, 0.16),
        ("Poster_Layer_1_Recent",  0.53, "wg_white",   0.03, 0.34), # Top curling edge!
    ]
    for pname, py, pmat, yaw, curl in layers:
        piv = sk.make_empty(pname, loc=(0, py, 2.65), rot=(curl, 0, yaw), parent=root)
        sk.add_box(f"{pname}_Sheet", (0.92, 0.015, 1.24), loc=(0, 0, -0.62), mat=pmat, parent=piv)
        # Stylized Captain silhouette portrait & smudged reward lines on every poster!
        sk.add_box(f"{pname}_Frame", (0.64, 0.020, 0.62), loc=(0, -0.006, -0.48), mat="wood_weathered", parent=piv)
        sk.add_ico(f"{pname}_Head", 0.16, 1, loc=(0, -0.02, -0.45), scale=(1.0, 0.2, 1.2), mat="coat_captain", parent=piv)
        sk.add_box(f"{pname}_Line1", (0.58, 0.020, 0.06), loc=(0, -0.006, -0.92), mat="wood_deep", parent=piv)
        sk.add_box(f"{pname}_Line2", (0.42, 0.020, 0.05), loc=(0, -0.006, -1.04), mat="wax_red", parent=piv)

    sk.export_glb("landmark_z4_abandoned_pier.glb")
    return sk.render_preview("b5_04_wanted_wall.png", cam_loc=(1.6, -5.6, 2.2), cam_target=(0, 0.6, 2.0), lens=38, bg_hex="#5A6370")


def build_z4_fruit_island():
    """F11: Quiet Pale-Silver Orchard Island, Stone Jetty & Hinged Wooden Gangplank!"""
    sk.reset_scene()
    root = sk.make_empty("Landmark_Z4_FruitIsland_Root")

    sk.add_ico("Orchard_Isle", 6.2, 2, loc=(0, 2.8, 0.2), scale=(1.35, 1.0, 0.38), mat="stone_grey", parent=root, jitter=0.10, seed=41)
    sk.add_ico("Orchard_Gravel", 5.2, 1, loc=(0, 1.2, 0.4), scale=(1.2, 0.8, 0.22), mat="wood_weathered", parent=root)

    # Pale silver orchard fruit trees
    for idx, (tx, ty, tz) in enumerate([(-2.8, 2.6, 1.6), (0.4, 3.6, 2.0), (2.9, 2.2, 1.5)]):
        sk.add_cyl(f"FruitTrunk_{idx}", 0.18, 0.11, 2.2, 6, loc=(tx, ty, tz + 1.0), mat="wood_weathered", parent=root)
        sk.add_ico(f"FruitCanopy_{idx}", 1.45, 1, loc=(tx, ty, tz + 2.55), scale=(1.15, 1.15, 0.85), mat="foliage_pale", parent=root, jitter=0.10, seed=42+idx)
        # Tiny pale golden fruit dots
        for fx, fy in ((-0.5, -0.6), (0.55, -0.45), (0.0, -0.82)):
            sk.add_ico(f"Fruit_{idx}_{fx:.1f}", 0.11, 1, loc=(tx+fx, ty+fy, tz+2.25), mat="orb_amber", parent=root)

    # Stone Jetty + Hinged Wooden Gangplank (`Gangplank_Pivot`)!
    sk.add_box("Stone_Jetty", (2.6, 4.4, 1.1), loc=(0, -1.8, 0.35), mat="stone_grey", parent=root, bevel=0.06)
    gp = sk.make_empty("Gangplank_Pivot", loc=(0, -3.95, 0.92), rot=(-0.12, 0, 0), parent=root)
    sk.add_box("Gangplank_Board", (1.15, 3.4, 0.12), loc=(0, -1.7, 0), mat="wood_oak", parent=gp, bevel=0.015)
    for ry in (-0.4, -1.1, -1.8, -2.5, -3.1):
        sk.add_box(f"GP_Cleat_{ry:.1f}", (1.12, 0.08, 0.04), loc=(0, ry, 0.075), mat="wood_dark", parent=gp)

    sk.export_glb("landmark_z4_fruit_island.glb")
    return sk.render_preview("b5_05_fruit_island.png", cam_loc=(9.5, -11.5, 5.2), cam_target=(0, 0, 1.6), lens=36, bg_hex="#687280")


def build_z4_crew_graveyard():
    """F12: Sloping Grey Turf Hill studded with salt-bleached Wooden Crosses, Blossoms & 1 Empty Grave!"""
    sk.reset_scene()
    root = sk.make_empty("Landmark_Z4_Graveyard_Root")

    # Sloping pale grey graveyard hill
    sk.add_ico("GraveHill", 6.8, 2, loc=(0, 0.8, 0.2), scale=(1.35, 1.1, 0.44), mat="wood_weathered", parent=root, jitter=0.08, seed=45)

    # Rows of salt-bleached wooden crosses + pale flowers laid by Vice Captain!
    cross_coords = [
        (-2.8, 1.2, 2.55, 0.06), (-1.3, 1.5, 2.88, -0.05), (0.3, 1.6, 2.95, 0.04), (1.9, 1.3, 2.65, -0.08),
        (-2.4, -0.7, 2.48, -0.04), (-0.8, -0.5, 2.75, 0.07), (0.8, -0.6, 2.65, -0.03),
    ]
    for idx, (gx, gy, gz, tilt) in enumerate(cross_coords):
        cr = sk.make_empty(f"Cross_{idx}", loc=(gx, gy, gz), rot=(0, tilt, 0), parent=root)
        sk.add_box(f"CrossV_{idx}", (0.16, 0.14, 1.75), loc=(0, 0, 0.85), mat="stone_white", parent=cr, bevel=0.015)
        sk.add_box(f"CrossH_{idx}", (0.96, 0.14, 0.16), loc=(0, 0, 1.28), mat="stone_white", parent=cr, bevel=0.015)
        for fx, fy in ((-0.20, -0.22), (0.16, -0.26)):
            sk.add_ico(f"Blossom_{idx}_{fx:.1f}", 0.11, 1, loc=(fx, fy, 0.10), mat="flower_pale", parent=cr)

    # ONE FRESHLY DUG EMPTY GRAVE right on the visible foreground right ridge (canonical F12!)
    eg = sk.make_empty("Empty_Grave", loc=(2.45, -1.55, 2.42), rot=(0.14, 0.10, -0.22), parent=root)
    sk.add_box("Grave_OpenCut", (1.08, 2.15, 0.30), loc=(0, 0, 0.04), mat="earth_dark", parent=eg)
    sk.add_ico("Grave_DirtMound", 0.82, 1, loc=(1.05, 0.05, 0.24), scale=(0.85, 1.45, 0.56), mat="earth_dark", parent=eg, jitter=0.14, seed=46)
    sk.add_cyl("Grave_ShovelHandle", 0.035, 0.035, 1.25, 6, loc=(1.15, 0.2, 0.82), rot=(0.22, -0.18, 0), mat="wood_oak", parent=eg)

    sk.export_glb("landmark_z4_crew_graveyard.glb")
    return sk.render_preview("b5_06_graveyard.png", cam_loc=(6.4, -10.8, 6.8), cam_target=(0.3, -0.2, 2.7), lens=36, bg_hex="#636D7A")


def build_blade_of_justice():
    """F13: Scarred Steel Blade of Justice + Gouged Hilt Emblem + Flickering Iron Wall Torch!"""
    sk.reset_scene()
    pack = sk.make_empty("Prop_Blade_And_Torch_Pack")

    # 1. The Blade of Justice (standing angled slightly left)
    sw = sk.make_empty("Blade_Of_Justice_Root", loc=(-0.22, 0, 0), parent=pack)
    # Grip + Pommel + Ornate White/Gold Crossguard with GOUGED/SCARRED Emblem!
    sk.add_cyl("Sw_Pommel", 0.042, 0.032, 0.06, 8, loc=(0, 0, 0.04), mat="wg_gold", parent=sw)
    sk.add_cyl("Sw_Grip", 0.024, 0.026, 0.24, 8, loc=(0, 0, 0.18), mat="wg_navy", parent=sw)
    sk.add_tapered_box("Sw_Guard", (0.34, 0.06), (0.28, 0.05), 0.065, loc=(0, 0, 0.32), mat="wg_gold", parent=sw, bevel=0.008)
    # Gouged Clan Cadryla scar mark across crossguard center!
    sk.add_box("Sw_ScarMark", (0.09, 0.072, 0.016), loc=(0, 0, 0.32), rot=(0, 0.55, 0), mat="vinyl_black", parent=sw)
    # Long scarred gleaming steel blade with visible battle-notch!
    sk.add_tapered_box("Sw_BladeLo", (0.088, 0.022), (0.076, 0.020), 0.55, loc=(0, 0, 0.62), mat="steel_blade", parent=sw, bevel=0.004)
    sk.add_tapered_box("Sw_BladeHi", (0.074, 0.020), (0.010, 0.008), 0.52, loc=(0, 0, 1.15), mat="steel_blade", parent=sw, bevel=0.003)
    sk.add_box("Sw_NotchScar", (0.035, 0.028, 0.035), loc=(0.032, 0, 0.88), rot=(0, 0.4, 0), mat="iron", parent=sw)

    # 2. Iron Wall Torch Sconce (F13 dry stone nightmare & I01 Underground Hallway!)
    tc = sk.make_empty("Prop_Stone_Torch_Root", loc=(0.35, 0, 0.25), parent=pack)
    sk.add_box("Torch_Bracket", (0.07, 0.04, 0.26), loc=(0, 0.14, 0.22), mat="iron", parent=tc)
    sk.add_box("Torch_Ring", (0.11, 0.18, 0.05), loc=(0, 0.06, 0.24), mat="iron", parent=tc)
    sk.add_cyl("Torch_Shaft", 0.024, 0.044, 0.56, 7, loc=(0, 0.0, 0.28), rot=(0.24, 0, 0), mat="wood_deep", parent=tc)
    sk.add_cyl("Torch_Head", 0.055, 0.072, 0.16, 7, loc=(0, -0.06, 0.56), rot=(0.24, 0, 0), mat="iron", parent=tc)
    sk.add_ico("Torch_Flame", 0.095, 1, loc=(0, -0.08, 0.72), scale=(0.85, 0.85, 1.75), mat="fire_glow", parent=tc)

    sk.export_glb("prop_blade_of_justice.glb")
    return sk.render_preview("b5_07_blade_torch.png", cam_loc=(0.55, -1.95, 0.92), cam_target=(0.05, 0, 0.72), lens=42, bg_hex="#180A0D")


if __name__ == "__main__":
    ps = [
        build_z3_mask_village(),
        build_z3_sunken_ruins(),
        build_z3_wonders(),
        build_z4_abandoned_pier(),
        build_z4_fruit_island(),
        build_z4_crew_graveyard(),
        build_blade_of_justice(),
    ]
    print("BATCH 5 COMPLETE:", ps)
