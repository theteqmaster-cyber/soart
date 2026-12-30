"""
build_batch4_z1_z2.py — Batch 4 Zone 1 & Zone 2 World Landmarks & Orb Props for SoarT.

Builds and exports (7 GLBs):
 19. ship_wg_warship.glb          (F02: Spotless white & gold WG tall-masted frigate — zero modern steel!)
 20. landmark_wake_lighthouse.glb (Zone 1 & F14: Iconic Mediterranean cliff lighthouse + village houses + beacon)
 21. landmark_trade_pier.glb      (Zone 1 & F01: Harbor wooden pier, alley wall, salt crates, barrels & lamp)
 22. landmark_z2_shrine_pier.glb  (Zone 2 & F03/F05: Mangrove cliff, shrine archway, wind chimes + offering lantern boat)
 23. landmark_z2_sea_monuments.glb(Zone 2: Weathered carved sea monolith heads + floating lantern market raft)
 24. prop_rowboat_skiff.glb       (F04 & F05: Wooden skiff with animated Oar_L / Oar_R pivots & supply sack)
 25. prop_wax_letter_desk.glb     (F05: Tallow candle, folded parchment dispatch, red wax seal & pale WG signet ring)
"""

import os
import sys
import math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk


def build_wg_warship():
    """
    Colossal First-Rate World Government Flagship Dreadnought (F02 Armada Upgrade!):
    ~28m multi-tier spotless white Man-o'-War with 32 dual-deck cannons, raised Quarterdeck
    Command Balcony & Podium, gleaming double-tier billowing emblem sails, gilded stern gallery,
    vertical deck naval standards, and exact `WG_Anchor_Captain` / `WG_Anchor_MainDeck` empties!
    """
    sk.reset_scene()
    root = sk.make_empty("WG_Warship_Root")

    import bmesh
    # Towering 28m First-Rate Multi-Tier Naval Hull (Y = -13.0 stern .. +15.2 bow)
    stations = [
        (-13.0, 2.4, 3.65, -0.65, 4.55, 5.55),  # High Quarterdeck Stern
        (-9.2,  3.1, 4.10, -1.30, 4.55, 5.45),  # Quarterdeck Mid
        (-5.0,  3.4, 4.25, -1.65, 2.95, 4.10),  # Waist Break
        ( 0.5,  3.5, 4.30, -1.75, 2.95, 4.05),  # Broad Midships
        ( 6.5,  3.1, 3.90, -1.55, 2.95, 4.15),  # Fore Waist
        (11.2,  1.8, 2.60, -0.85, 3.45, 4.55),  # High Forecastle
        (14.2,  0.45, 0.95,  0.10, 3.85, 4.85), # Sharp Naval Prow
        (15.4,  0.08, 0.16,  0.95, 4.15, 5.05), # Cutwater Tip
    ]
    bm = bmesh.new()
    rings = []
    for (y, wb, wt, zk, zd, zr) in stations:
        rings.append([
            bm.verts.new((0, y, zk)),
            bm.verts.new((wb, y, (zk + zd) * 0.42)),
            bm.verts.new((wt, y, zr)),
            bm.verts.new((wt * 0.88, y, zd)),
            bm.verts.new((-wt * 0.88, y, zd)),
            bm.verts.new((-wt, y, zr)),
            bm.verts.new((-wb, y, (zk + zd) * 0.42)),
        ])
    for i in range(len(rings) - 1):
        for s in range(7):
            ns = (s + 1) % 7
            bm.faces.new((rings[i][s], rings[i + 1][s], rings[i + 1][ns], rings[i][ns]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    sk._finish_mesh("WG_Hull", bm, "wg_white", parent=root)

    # Bold Gold Railings, Dual Navy Waterline Bands & 32 Stacked Dual-Deck Broadside Cannons!
    for side in (-1, 1):
        pts_gold = [(side * (wt + 0.10), y, zr - 0.10) for (y, wb, wt, zk, zd, zr) in stations]
        pts_navy1 = [(side * (wt * 0.98 + 0.08), y, 2.65) for (y, wb, wt, zk, zd, zr) in stations]
        pts_navy2 = [(side * (wt * 0.94 + 0.08), y, 1.35) for (y, wb, wt, zk, zd, zr) in stations]
        sk.add_tube(f"WG_GoldTrim_{side}", pts_gold, radius=0.14, segs=4, mat="wg_gold", parent=root)
        sk.add_tube(f"WG_NavyBandTop_{side}", pts_navy1, radius=0.18, segs=4, mat="wg_navy", parent=root)
        sk.add_tube(f"WG_NavyBandLow_{side}", pts_navy2, radius=0.18, segs=4, mat="wg_navy", parent=root)

        # 8 Lower-Deck + 8 Upper-Deck Heavy Iron Broadside Cannons per side (32 guns total!)
        for cy in (-4.0, -2.2, -0.4, 1.4, 3.2, 5.0, 6.8, 8.6):
            sk.add_cyl(f"WG_GunLow_{side}_{cy:.1f}", 0.17, 0.13, 1.55, 7,
                       loc=(side * 3.85, cy, 1.75), rot=(0, side * math.pi / 2, 0), mat="iron", parent=root)
            sk.add_cyl(f"WG_GunTop_{side}_{cy:.1f}", 0.16, 0.12, 1.50, 7,
                       loc=(side * 4.02, cy, 3.10), rot=(0, side * math.pi / 2, 0), mat="iron", parent=root)

        # 4 Tall Vertical Naval Standards along the gleaming gunwales!
        for sy in (-11.0, -6.0, 2.5, 9.5):
            sz = 5.5 if sy < -4.8 else 4.1
            sk.add_cyl(f"WG_StdPole_{side}_{sy:.0f}", 0.06, 0.05, 3.2, 6, loc=(side * 3.65, sy, sz + 1.5), mat="wg_gold", parent=root)
            sk.add_box(f"WG_StdCloth_{side}_{sy:.0f}", (0.06, 0.72, 1.85), loc=(side * 3.65, sy - 0.38, sz + 2.0), mat="flag_blue", parent=root)

    # Spacious Main Parade Deck + Raised Quarterdeck Command Balcony + Forecastle Deck!
    sk.add_box("WG_MainDeck", (7.4, 15.6, 0.18), loc=(0, 2.6, 2.88), mat="wood_deck_alt", parent=root)
    sk.add_box("WG_QuarterDeck", (7.2, 8.4, 0.22), loc=(0, -8.8, 4.58), mat="wood_deck_alt", parent=root)
    sk.add_box("WG_QuarterWall", (7.4, 0.45, 1.85), loc=(0, -4.65, 3.72), mat="wg_white", parent=root)
    sk.add_box("WG_QuarterDoor", (1.6, 0.52, 1.45), loc=(0, -4.65, 3.55), mat="wg_navy", parent=root)
    # Ornate White & Gold Command Balcony Balustrade + Raised Captain's Podium!
    sk.add_box("WG_BalconyRail", (7.2, 0.24, 0.18), loc=(0, -4.75, 5.55), mat="wg_gold", parent=root)
    for bx in (-3.2, -1.6, 0.0, 1.6, 3.2):
        sk.add_cyl(f"WG_BalPost_{bx:.1f}", 0.09, 0.09, 0.92, 6, loc=(bx, -4.75, 5.05), mat="wg_white", parent=root)
    sk.add_box("WG_CommandPodium", (2.4, 1.6, 0.35), loc=(0, -5.65, 4.82), mat="wg_white", parent=root, bevel=0.04)
    sk.add_box("WG_PodiumTrim", (2.52, 1.72, 0.10), loc=(0, -5.65, 4.98), mat="wg_gold", parent=root)

    # Ornate Gilded Stern War Gallery + Glowing Cabin Windows + Twin Stern Lanterns!
    sk.add_box("WG_SternGallery", (6.8, 0.55, 2.1), loc=(0, -13.15, 3.65), mat="wg_navy", parent=root)
    for wx in (-2.4, -1.2, 0.0, 1.2, 2.4):
        sk.add_box(f"WG_SternWin_{wx:.1f}", (0.78, 0.62, 1.25), loc=(wx, -13.20, 3.75), mat="lantern_glow", parent=root)
    sk.add_box("WG_SternCrest", (3.2, 0.30, 0.65), loc=(0, -13.25, 5.15), mat="wg_gold", parent=root)
    for sx in (-2.9, 2.9):
        sk.build_lantern_assembly(f"WG_SternLant_{sx:.1f}", loc=(sx, -13.2, 5.65), scale=1.45, parent=root, with_chain=False)

    # Grand White Bowsprit + Gilded World Government Prow Shield Crest!
    sk.add_cyl("WG_Bowsprit", 0.30, 0.12, 9.2, 8, loc=(0, 18.2, 5.95), rot=(-1.14, 0, 0), mat="wg_white", parent=root)
    sk.add_ico("WG_ProwCrest", 0.85, 1, loc=(0, 15.2, 4.55), scale=(0.65, 0.85, 1.35), mat="wg_gold", parent=root)

    # 3 Towering Masts with Double-Tier Billowing Crisp White Sails + Navy Stripes + Gold Diamond Emblems!
    def add_wg_sail(name, my, z_top, w, h, parent):
        # Solid billowing 2-face sail curved cleanly forward so sunlight catches BOTH sides brightly!
        sbm = bmesh.new()
        nx, nz = 4, 4
        front, back = [], []
        for iz in range(nz + 1):
            fz = iz / nz
            z = z_top - fz * h
            billow = math.sin(fz * math.pi) * 0.65
            rf, rb = [], []
            for ix in range(nx + 1):
                fx = (ix / nx) - 0.5
                x = fx * w
                curve = billow * (1.0 - (fx * 1.45) ** 2)
                rf.append(sbm.verts.new((x, my + 0.62 + curve, z)))
                rb.append(sbm.verts.new((x, my + 0.50 + curve, z)))
            front.append(rf)
            back.append(rb)
        for iz in range(nz):
            for ix in range(nx):
                sbm.faces.new((front[iz][ix], front[iz][ix+1], front[iz+1][ix+1], front[iz+1][ix]))
                sbm.faces.new((back[iz][ix], back[iz+1][ix], back[iz+1][ix+1], back[iz][ix+1]))
        bmesh.ops.recalc_face_normals(sbm, faces=sbm.faces)
        sk._finish_mesh(name, sbm, "wg_white", parent=parent)
        # Navy horizontal naval band + Bold Gold World Government Diamond Emblem on BOTH front & back!
        zc = z_top - h * 0.5
        sk.add_box(f"{name}_Stripe", (w * 0.94, 0.28, h * 0.14), loc=(0, my + 1.15, zc), mat="wg_navy", parent=parent)
        sk.add_ico(f"{name}_Crest", min(w, h) * 0.24, 0, loc=(0, my + 1.17, zc), scale=(1.0, 0.32, 1.35), mat="wg_gold", parent=parent)

    mast_specs = [
        ("Fore",    8.4, 15.8, 7.6, 5.2, 5.6, 3.8),
        ("Main",    1.2, 19.2, 9.4, 6.2, 6.8, 4.6),
        ("Mizzen", -7.8, 14.5, 6.4, 4.4, 4.8, 3.4),
    ]
    for mname, my, mh, w1, h1, w2, h2 in mast_specs:
        base_z = 4.6 if mname == "Mizzen" else 2.9
        sk.add_cyl(f"WG_Mast_{mname}", 0.30, 0.14, mh, 8, loc=(0, my, base_z + mh * 0.5), mat="wg_white", parent=root)
        # Crow's nest fighting top!
        sk.add_cyl(f"WG_Top_{mname}", 0.95, 0.72, 0.42, 8, loc=(0, my, base_z + mh * 0.54), mat="wg_navy", parent=root)
        # Lower Course Sail + Upper Topsail!
        y1_z = base_z + mh * 0.48
        y2_z = base_z + mh * 0.84
        sk.add_cyl(f"WG_YardLow_{mname}", 0.12, 0.09, w1 + 1.2, 6, loc=(0, my + 0.26, y1_z), rot=(0, math.pi / 2, 0), mat="wg_gold", parent=root)
        sk.add_cyl(f"WG_YardTop_{mname}", 0.10, 0.07, w2 + 1.0, 6, loc=(0, my + 0.26, y2_z), rot=(0, math.pi / 2, 0), mat="wg_gold", parent=root)
        add_wg_sail(f"WG_SailLow_{mname}", my, y1_z, w1, h1, root)
        add_wg_sail(f"WG_SailTop_{mname}", my, y2_z, w2, h2, root)
        # Long dramatic navy-and-gold streaming War Pennant at masthead!
        sk.add_extruded_poly(f"WG_Flag_{mname}", [(0, 0), (-3.8, 0.26), (-3.2, -0.28), (0, -0.62)], depth=0.06,
                             loc=(0, my, base_z + mh), rot=(math.pi / 2, 0, math.pi / 2), mat="flag_blue", parent=root)

    # Named deck anchors for crisp military formation placement in Three.js!
    sk.make_empty("WG_Anchor_Captain",  loc=(0, -5.65, 5.02), parent=root)
    sk.make_empty("WG_Anchor_MainDeck", loc=(0,  2.20, 2.98), parent=root)

    sk.export_glb("ship_wg_warship.glb")
    return sk.render_preview("b4_01_wg_warship.png", cam_loc=(28.0, -21.0, 12.5), cam_target=(0, 1.0, 8.2), lens=36, bg_hex="#4EB2B8")


def build_wake_lighthouse():
    """Iconic Mediterranean cliffside Lighthouse & Village of {{wakePort}} (Zone 1 & F14 Circle Complete)!"""
    sk.reset_scene()
    root = sk.make_empty("Landmark_WakeLighthouse_Root")

    # Stepped Mediterranean sandstone cliff island
    sk.add_ico("Cliff_Base", 6.2, 2, loc=(0, 0, 0.2), scale=(1.35, 1.0, 0.42), mat="stone_grey", parent=root, jitter=0.14, seed=11)
    sk.add_ico("Cliff_Peak", 3.6, 2, loc=(0.8, 0.4, 2.4), scale=(1.1, 0.9, 0.55), mat="stone_white", parent=root, jitter=0.10, seed=12)
    sk.add_ico("Beach_Sand", 5.8, 1, loc=(-2.2, -1.6, -0.2), scale=(1.1, 0.85, 0.18), mat="sand", parent=root, jitter=0.08, seed=13)

    # Signature Tall Striped Stone Lighthouse Tower with Rotating Beacon Pivot!
    lh = sk.make_empty("Lighthouse_Tower", loc=(1.1, 0.5, 3.6), parent=root)
    sk.add_cyl("LH_Base", 1.45, 1.15, 2.6, 8, loc=(0, 0, 1.3), mat="stone_white", parent=lh)
    sk.add_cyl("LH_Stripe1", 1.15, 0.98, 1.3, 8, loc=(0, 0, 3.25), mat="roof_terracotta", parent=lh)
    sk.add_cyl("LH_Mid", 0.98, 0.84, 2.2, 8, loc=(0, 0, 5.0), mat="stone_white", parent=lh)
    sk.add_cyl("LH_Gallery", 1.12, 1.12, 0.28, 8, loc=(0, 0, 6.22), mat="stone_dark", parent=lh)
    sk.add_cyl("LH_LanternGlass", 0.72, 0.72, 1.15, 8, loc=(0, 0, 6.92), mat="lantern_glow", parent=lh)
    sk.add_cyl("LH_Roof", 0.92, 0.05, 1.10, 8, loc=(0, 0, 8.02), mat="roof_terracotta", parent=lh)
    beacon = sk.make_empty("Lighthouse_Beacon", loc=(0, 0, 6.95), parent=lh)
    sk.add_ico("Beacon_Core", 0.35, 1, loc=(0, 0, 0), mat="lantern_core", parent=beacon)

    # Mediterranean whitewashed village houses perched cleanly atop the cliff terrace!
    houses = [(-3.2, -1.6, 2.35, 1.75, 1.45, 1.45, 0.25), (-1.2, -2.5, 2.25, 1.55, 1.35, 1.35, -0.15), (-2.8, 1.4, 2.55, 1.80, 1.45, 1.50, 0.4)]
    for idx, (hx, hy, hz, w, d, h, yaw) in enumerate(houses):
        hm = sk.make_empty(f"House_{idx}", loc=(hx, hy, hz), rot=(0, 0, yaw), parent=root)
        sk.add_box(f"HouseBody_{idx}", (w, d, h), loc=(0, 0, h * 0.5), mat="stone_white", parent=hm, bevel=0.04)
        sk.add_tapered_box(f"HouseRoof_{idx}", (w + 0.25, d + 0.25), (0.2, d + 0.1), 0.78,
                           loc=(0, 0, h + 0.36), mat="roof_terracotta", parent=hm)
        sk.add_box(f"HouseWin_{idx}", (0.36, 0.08, 0.42), loc=(0, -d * 0.5 - 0.02, h * 0.55), mat="lantern_glow", parent=hm)

    # Coastal cypress/olive trees
    for idx, (tx, ty, tz) in enumerate([(-4.6, 0.2, 1.8), (-0.4, 2.4, 2.8), (3.8, -1.2, 2.1)]):
        sk.add_cyl(f"TreeTrunk_{idx}", 0.16, 0.09, 1.0, 6, loc=(tx, ty, tz + 0.5), mat="wood_dark", parent=root)
        sk.add_ico(f"TreeCrown_{idx}", 0.85, 1, loc=(tx, ty, tz + 1.55), scale=(0.8, 0.8, 1.6), mat="foliage_green", parent=root)

    sk.export_glb("landmark_wake_lighthouse.glb")
    return sk.render_preview("b4_02_lighthouse.png", cam_loc=(15.5, -21.5, 12.0), cam_target=(0, 0, 5.4), lens=35, bg_hex="#5EC0CC")


def build_trade_pier():
    """Night harbor timber pier, alley stone wall, stacked salt crates & streetlamp (F01 Soul Borrowing)!"""
    sk.reset_scene()
    root = sk.make_empty("Landmark_TradePier_Root")

    # Timber jetty pilings & plank deck
    for px in (-3.2, -1.6, 0.0, 1.6, 3.2):
        for py in (-1.4, 1.4):
            sk.add_cyl(f"Piling_{px:.1f}_{py:.1f}", 0.18, 0.16, 2.8, 7, loc=(px, py, -0.4), mat="wood_deep", parent=root)
    for i in range(14):
        sk.add_box(f"PierPlank_{i}", (0.52, 3.4, 0.14), loc=(-3.4 + i * 0.54, 0, 0.78),
                   mat="wood_oak" if i % 2 == 0 else "wood_deck", parent=root, bevel=0.01)

    # Dark stone alley warehouse wall behind pier
    sk.add_box("AlleyWall", (7.4, 0.55, 3.4), loc=(0, 1.85, 2.45), mat="stone_grey", parent=root, bevel=0.04)
    sk.add_box("AlleyRoofTrim", (7.6, 0.85, 0.25), loc=(0, 1.75, 4.20), mat="wood_dark", parent=root)
    sk.add_box("AlleyDoor", (1.2, 0.15, 2.1), loc=(-1.8, 1.56, 1.90), mat="wood_deep", parent=root, bevel=0.02)

    # Stacked Wooden Salt Crates & Barrels where dockhand sleeps in F01!
    for idx, (cx, cy, cz, sz, yaw) in enumerate([
        (1.4, 0.85, 1.28, 0.82, 0.12), (2.25, 0.95, 1.24, 0.74, -0.18), (1.75, 0.90, 2.02, 0.68, 0.35),
        (-2.6, 0.70, 1.24, 0.72, 0.08),
    ]):
        sk.add_box(f"SaltCrate_{idx}", (sz, sz, sz), loc=(cx, cy, cz), rot=(0, 0, yaw), mat="wood_deck", parent=root, bevel=0.025)
    for bx, by in ((-1.9, 0.45), (-2.35, -0.1), (2.8, 0.15)):
        sk.add_cyl(f"PierBarrel_{bx:.1f}", 0.28, 0.26, 0.72, 8, loc=(bx, by, 1.21), mat="wood_dark", parent=root)

    # Harbor Iron Post & Hanging Warm Streetlamp
    sk.add_cyl("LampPost", 0.09, 0.07, 3.2, 6, loc=(0.45, 0.95, 2.42), mat="iron", parent=root)
    sk.add_box("LampArm", (0.85, 0.07, 0.07), loc=(0.05, 0.95, 3.92), mat="iron", parent=root)
    sk.build_lantern_assembly("Pier_Lantern", loc=(-0.32, 0.95, 3.88), scale=1.25, parent=root, with_chain=True)

    sk.export_glb("landmark_trade_pier.glb")
    return sk.render_preview("b4_03_trade_pier.png", cam_loc=(-5.8, -6.2, 4.2), cam_target=(0.2, 0.6, 1.8), lens=36, bg_hex="#132234")


def build_z2_shrine_pier():
    """Zone 2 Mangrove Shrine Pier, Torii-like Archway, Wind Chimes & Floating Offering Lantern Boat (F03)!"""
    sk.reset_scene()
    root = sk.make_empty("Landmark_Z2_ShrinePier_Root")

    # Mossy mangrove rock outcrop + gnarled mangrove tree
    sk.add_ico("ShrineCliff", 4.6, 2, loc=(0, 2.6, 0.6), scale=(1.4, 1.0, 0.65), mat="stone_moss", parent=root, jitter=0.14, seed=21)
    sk.add_tube("MangroveTrunk", [(-2.6, 1.8, 1.2), (-2.9, 1.6, 3.0), (-2.1, 1.2, 4.4)], radius=0.36, r_end=0.18, segs=6, mat="wood_deep", parent=root)
    sk.add_ico("MangroveCanopy", 1.9, 1, loc=(-2.2, 1.2, 4.8), scale=(1.35, 1.15, 0.62), mat="foliage_dark", parent=root, jitter=0.12, seed=22)

    # Misty wet timber shrine pier extending forward (-Y)
    for i in range(10):
        sk.add_box(f"ShrinePlank_{i}", (2.6, 0.44, 0.12), loc=(0, -3.2 + i * 0.50, 0.65), mat="wood_dark", parent=root, bevel=0.01)
    for sx in (-1.1, 1.1):
        for py in (-3.0, -1.2, 0.6):
            sk.add_cyl(f"SPile_{sx}_{py}", 0.14, 0.14, 2.2, 6, loc=(sx, py, -0.35), mat="wood_deep", parent=root)

    # Iconic Weathered Wooden Shrine Archway + Hanging Lanterns & Wind Chimes
    for sx in (-1.35, 1.35):
        sk.add_cyl(f"ArchPost_{sx}", 0.18, 0.15, 3.6, 7, loc=(sx, 0.35, 2.45), mat="wood_dark", parent=root)
    sk.add_box("ArchLintel_Top", (3.8, 0.30, 0.24), loc=(0, 0.35, 4.15), mat="wood_oak", parent=root, bevel=0.02)
    sk.add_box("ArchLintel_Sub", (3.2, 0.20, 0.16), loc=(0, 0.35, 3.55), mat="wood_dark", parent=root)
    sk.build_lantern_assembly("Shrine_Lantern_L", loc=(-1.05, 0.35, 3.48), scale=1.1, parent=root, with_chain=True)
    sk.build_lantern_assembly("Shrine_Lantern_R", loc=( 1.05, 0.35, 3.48), scale=1.1, parent=root, with_chain=True)

    # Hero Floating Wooden Offering Lantern Boat sitting in water just off the pier (separate pivot!)
    boat = sk.make_empty("Offering_Lantern_Boat", loc=(0.0, -4.85, 0.08), parent=root)
    sk.add_tapered_box("Offer_Hull", (0.48, 0.92), (0.68, 1.24), 0.24, loc=(0, 0, 0.12), mat="wood_oak", parent=boat, bevel=0.02)
    sk.add_box("Offer_LanternBox", (0.28, 0.28, 0.38), loc=(0, 0.08, 0.42), mat="lantern_glow", parent=boat, bevel=0.01)
    sk.add_tapered_box("Offer_Roof", (0.38, 0.38), (0.08, 0.08), 0.14, loc=(0, 0.08, 0.68), mat="wood_dark", parent=boat)
    # Tiny flower & fruit offerings around the paper lantern!
    for fx, fy, fm in ((-0.16, -0.22, "flower_pale"), (0.15, -0.25, "orb_amber"), (0.0, -0.32, "wax_red")):
        sk.add_ico(f"Offer_Item_{fx:.2f}", 0.08, 1, loc=(fx, fy, 0.28), mat=fm, parent=boat)

    sk.export_glb("landmark_z2_shrine_pier.glb")
    return sk.render_preview("b4_04_shrine_pier.png", cam_loc=(6.8, -8.5, 4.4), cam_target=(0, -0.5, 1.8), lens=34, bg_hex="#183038")


def build_z2_sea_monuments():
    """Zone 2 Giant Carved Sea Monolith Heads + Floating Night Market Lantern Raft!"""
    sk.reset_scene()
    pack = sk.make_empty("Z2_Monuments_Pack")

    # 1. Colossal Ancient Carved Stone Sea Monolith Head emerging from fog (X=-3.5)
    mono = sk.make_empty("Sea_Monolith_Root", loc=(-3.2, 0, 0), parent=pack)
    sk.add_tapered_box("Mono_Torso", (2.8, 2.2), (2.1, 1.7), 5.6, loc=(0, 0, 2.8), mat="stone_moss", parent=mono, bevel=0.12)
    sk.add_tapered_box("Mono_Head", (1.8, 1.6), (1.5, 1.4), 2.8, loc=(0, 0.15, 6.8), mat="stone_grey", parent=mono, bevel=0.10)
    sk.add_box("Mono_Brow", (1.65, 0.55, 0.38), loc=(0, -0.68, 7.45), mat="stone_grey", parent=mono, bevel=0.05)
    sk.add_tapered_box("Mono_Nose", (0.45, 0.55), (0.28, 0.35), 1.25, loc=(0, -0.82, 6.68), mat="stone_grey", parent=mono, bevel=0.05)
    # Glowing carved eye slits!
    for sx in (-0.42, 0.42):
        sk.add_box(f"Mono_Eye_{sx:.1f}", (0.30, 0.15, 0.14), loc=(sx, -0.74, 7.12), mat="orb_amber", parent=mono)

    # 2. Floating Lantern-Lit Night Market Raft (X=+3.0)
    raft = sk.make_empty("Market_Raft_Root", loc=(3.2, 0, 0), parent=pack)
    for i in range(7):
        sk.add_cyl(f"RaftLog_{i}", 0.22, 0.22, 4.4, 6, loc=(-1.5 + i * 0.50, 0, 0.15), rot=(math.pi / 2, 0, 0), mat="wood_dark", parent=raft)
    sk.add_box("RaftDeck", (3.2, 3.8, 0.12), loc=(0, 0, 0.38), mat="wood_oak", parent=raft)
    # Market canopy posts & pitched warm awning + hanging golden lanterns
    for sx in (-1.35, 1.35):
        for sy in (-1.35, 1.35):
            sk.add_cyl(f"StallPost_{sx}_{sy}", 0.08, 0.07, 2.4, 6, loc=(sx, sy, 1.6), mat="wood_dark", parent=raft)
    sk.add_tapered_box("StallRoof", (3.4, 3.4), (0.4, 3.2), 0.95, loc=(0, 0, 3.22), mat="roof_terracotta", parent=raft)
    sk.build_lantern_assembly("Market_Lantern_L", loc=(-1.2, -1.35, 2.75), scale=1.0, parent=raft, with_chain=True)
    sk.build_lantern_assembly("Market_Lantern_R", loc=( 1.2, -1.35, 2.75), scale=1.0, parent=raft, with_chain=True)
    sk.add_box("Market_Crates", (1.2, 0.75, 0.72), loc=(0, 0.65, 0.80), mat="wood_deck", parent=raft, bevel=0.02)

    sk.export_glb("landmark_z2_sea_monuments.glb")
    return sk.render_preview("b4_05_z2_monuments.png", cam_loc=(0.5, -13.5, 6.2), cam_target=(0, 0, 3.2), lens=36, bg_hex="#183038")


def build_rowboat_skiff():
    """Wooden Rowboat Skiff with animated Oar_L / Oar_R pivots + lantern & supply sack (F04 & F05)!"""
    sk.reset_scene()
    root = sk.make_empty("Prop_Rowboat_Root")

    # Open hollow wooden skiff hull (outer & inner plank walls + bottom floorboard so interior seats show!)
    import bmesh
    pts = [(-1.6, 0.36, 0.54), (-0.8, 0.56, 0.72), (0.0, 0.60, 0.76), (0.9, 0.50, 0.66), (1.75, 0.06, 0.12)]
    bm = bmesh.new()
    outer_r, inner_r = [], []
    for y, wb, wt in pts:
        outer_r.append([
            bm.verts.new((-wt, y, 0.58)), bm.verts.new((-wb, y, 0.16)),
            bm.verts.new((0, y, 0.0)),    bm.verts.new((wb, y, 0.16)), bm.verts.new((wt, y, 0.58)),
        ])
        inner_r.append([
            bm.verts.new((-max(0.02, wt-0.08), y, 0.58)), bm.verts.new((-max(0.02, wb-0.08), y, 0.22)),
            bm.verts.new((0, y, 0.14)),                   bm.verts.new((max(0.02, wb-0.08), y, 0.22)),
            bm.verts.new((max(0.02, wt-0.08), y, 0.58)),
        ])
    for i in range(len(pts) - 1):
        for s in range(4):
            bm.faces.new((outer_r[i][s], outer_r[i+1][s], outer_r[i+1][s+1], outer_r[i][s+1]))
            bm.faces.new((inner_r[i][s], inner_r[i][s+1], inner_r[i+1][s+1], inner_r[i+1][s]))
        # Gunwale top rim planks (left & right!)
        bm.faces.new((outer_r[i][0], inner_r[i][0], inner_r[i+1][0], outer_r[i+1][0]))
        bm.faces.new((outer_r[i][4], outer_r[i+1][4], inner_r[i+1][4], inner_r[i][4]))
    # Stern transom board
    sk.add_box("Skiff_Transom", (1.08, 0.09, 0.52), loc=(0, -1.60, 0.32), mat="wood_dark", parent=root, bevel=0.01)
    sk._finish_mesh("Skiff_Hull", bm, "wood_oak", parent=root)

    # Rowing bench seats & bow supply bundle + lantern sitting clearly INSIDE the hollow skiff!
    sk.add_box("Seat_Mid", (1.36, 0.30, 0.06), loc=(0, -0.05, 0.42), mat="wood_deck", parent=root, bevel=0.008)
    sk.add_box("Seat_Aft", (1.06, 0.30, 0.06), loc=(0, -1.15, 0.42), mat="wood_deck", parent=root, bevel=0.008)
    sk.add_ico("Supply_Sack", 0.26, 1, loc=(0.14, 0.72, 0.38), scale=(1.1, 1.3, 0.85), mat="sail_patch", parent=root)
    sk.build_lantern_assembly("Skiff_Lantern", loc=(-0.18, 1.05, 0.24), scale=0.72, parent=root, with_chain=False)

    # Articulated Oar_L & Oar_R pivots right at the oarlocks!
    for side, tag in ((-1, "L"), (1, "R")):
        oar = sk.make_empty(f"Oar_{tag}", loc=(side * 0.68, -0.10, 0.58), rot=(0, side * 0.32, 0), parent=root)
        sk.add_cyl(f"OarShaft_{tag}", 0.024, 0.020, 2.25, 6, loc=(side * 0.62, 0, 0), rot=(0, math.pi / 2, 0), mat="wood_deck", parent=oar)
        sk.add_tapered_box(f"OarBlade_{tag}", (0.02, 0.14), (0.015, 0.06), 0.58,
                           loc=(side * 1.65, 0, 0), rot=(0, side * math.pi / 2, 0), mat="wood_oak", parent=oar)

    sk.export_glb("prop_rowboat_skiff.glb")
    return sk.render_preview("b4_06_skiff.png", cam_loc=(3.4, -3.2, 2.2), cam_target=(0, 0, 0.35), lens=40, bg_hex="#1D364B")


def build_wax_letter_desk():
    """F05 Spy's Letter close-up vignette: Tallow candle, parchment dispatch, crimson wax seal & pale WG signet ring!"""
    sk.reset_scene()
    root = sk.make_empty("Prop_WaxLetter_Root")

    # Small rough tavern tabletop slab
    sk.add_box("TavernSlab", (0.78, 0.58, 0.05), loc=(0, 0, -0.025), mat="wood_deep", parent=root, bevel=0.008)
    # Folded parchment dispatch letter
    sk.add_box("Spy_Letter", (0.26, 0.19, 0.012), loc=(-0.05, -0.02, 0.006), rot=(0, 0, 0.14), mat="paper_page", parent=root, bevel=0.002)
    sk.add_cyl("Wax_Seal", 0.032, 0.036, 0.010, 10, loc=(-0.05, -0.02, 0.015), mat="wax_red", parent=root)
    # Dripping tallow candle in brass saucer + glowing flame!
    sk.add_cyl("CandleDish", 0.075, 0.062, 0.016, 10, loc=(0.20, 0.08, 0.008), mat="brass_dark", parent=root)
    sk.add_cyl("CandleWax", 0.026, 0.024, 0.16, 8, loc=(0.20, 0.08, 0.095), mat="paper_page", parent=root)
    sk.add_ico("CandleFlame", 0.018, 1, loc=(0.20, 0.08, 0.195), scale=(0.8, 0.8, 1.8), mat="fire_glow", parent=root)
    # Pale World Government Signet Ring beside the seal!
    ring_pts = [(0.14 + math.cos(a) * 0.024, -0.10 + math.sin(a) * 0.024, 0.014) for a in [i * math.pi / 5.0 for i in range(11)]]
    sk.add_tube("WG_SignetBand", ring_pts, radius=0.006, segs=6, mat="wg_white", parent=root)
    sk.add_box("WG_SignetFace", (0.024, 0.028, 0.014), loc=(0.14, -0.124, 0.018), mat="wg_gold", parent=root)

    sk.export_glb("prop_wax_letter_desk.glb")
    return sk.render_preview("b4_07_wax_letter.png", cam_loc=(0.45, -0.58, 0.42), cam_target=(0.04, 0.0, 0.06), lens=44, bg_hex="#141820")


if __name__ == "__main__":
    ps = [
        build_wg_warship(),
        build_wake_lighthouse(),
        build_trade_pier(),
        build_z2_shrine_pier(),
        build_z2_sea_monuments(),
        build_rowboat_skiff(),
        build_wax_letter_desk(),
    ]
    print("BATCH 4 COMPLETE:", ps)
