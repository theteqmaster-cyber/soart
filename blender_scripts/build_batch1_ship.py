"""
build_batch1_ship.py — Batch 1 Hero Ship & Core 4-View Architecture for SoarT: The Cursed Voyage.

Builds and exports:
  1. carybrl_cabin_interior.glb  (View 1: Curved oak ribs, 3-bay open stern gallery window,
                                  pendulum-pivoted ceiling lanterns, desk, wall sconces, orb shelf,
                                  plus exact named Anchor_* empties for Batch 2 relics & Captain!)
  2. carybrl_bow_deck.glb        (View 2: Foredeck planks, CARYBRL nameplate, angled bowsprit,
                                  rigging stays, capstan, coiled rope, figurehead, ratlines)
  3. carybrl_stern_deck.glb      (View 3: Quarterdeck, aft balustrade, CARYBRL binnacle + compass,
                                  rotating Helm_Wheel pivot, twin arched davits + swinging lanterns)
  4. carybrl_ship_full.glb       (View 4: Full 3-masted wooden Carybrl with curved hull, glowing
                                  stern gallery, patched cream sails, cannons, ratlines & Flag_Pennant)
"""

import os
import sys
import math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk


def build_cabin_interior():
    sk.reset_scene()
    root = sk.make_empty("Cabin_Root")

    # ── 1. PLANKED FLOOR (Y: -2.9 .. +2.9, X: -2.75 .. +2.75) ──
    num_planks = 18
    pw = 5.5 / num_planks
    for i in range(num_planks):
        x = -2.75 + (i + 0.5) * pw
        mat = "wood_deck" if i % 2 == 0 else "wood_deck_alt"
        sk.add_box(f"FloorPlank_{i}", (pw - 0.012, 5.9, 0.08),
                   loc=(x, 0.0, -0.04), mat=mat, parent=root, bevel=0.008)

    # ── 2. CURVED HULL SIDE WALLS (100% Watertight overlapping oak planks + outer hull & roof seal!) ──
    # Solid dark outer roof cap sealing the ceiling-to-wall joint completely
    sk.add_box("OuterRoofCap", (5.8, 6.4, 0.14), loc=(0, 0.0, 2.98), mat="wood_deep", parent=root)
    for side in (-1, 1):
        tag = "L" if side == -1 else "R"
        # Full-height solid dark outer hull shell sealing all horizontal & corner gaps
        sk.add_box(f"OuterHullShell_{tag}", (0.14, 6.4, 3.35),
                   loc=(side * 2.72, 0.0, 1.50), mat="wood_deep", parent=root)
        # Solid angled corner spandrel bulkhead closing the vertical seam behind Bay_L / Bay_R!
        sk.add_box(f"CornerSpandrel_{tag}", (0.72, 0.65, 3.10),
                   loc=(side * 2.38, 2.52, 1.48), rot=(0, 0, side * -0.34), mat="wood_dark", parent=root)
        for row in range(13):
            z = 0.10 + row * 0.23
            bulge = math.sin((row / 12.0) * math.pi) * 0.22
            x = side * (2.42 + bulge)
            tilt = side * (0.12 - (row / 12.0) * 0.24)
            mat = "wood_oak" if row % 2 == 0 else "wood_deck"
            sk.add_box(f"WallPlank_{tag}_{row}", (0.12, 6.15, 0.258),
                       loc=(x, 0.0, z), rot=(0, tilt, 0), mat=mat, parent=root, bevel=0.006)

    # ── 3. ARCHED CEILING PLANKS ──
    for i in range(11):
        frac = (i / 10.0) * 2.0 - 1.0  # -1..+1
        x = frac * 2.35
        z = 2.86 - (frac * frac) * 0.24
        tilt = frac * 0.20
        mat = "wood_oak" if i % 2 == 0 else "wood_deck"
        sk.add_box(f"CeilPlank_{i}", (0.50, 5.9, 0.08),
                   loc=(x, 0.0, z), rot=(0, tilt, 0), mat=mat, parent=root, bevel=0.008)

    # ── 4. HEAVY CURVED OAK HULL RIBS & CEILING BEAMS (4 Iconic Structural Frames!) ──
    rib_ys = [-2.05, -0.45, 1.15, 2.38]
    for idx, ry in enumerate(rib_ys):
        # Overhead slightly arched cross-beam
        sk.add_box(f"CeilBeam_{idx}", (4.88, 0.18, 0.18),
                   loc=(0, ry, 2.68), mat="wood_dark", parent=root, bevel=0.015)
        for side in (-1, 1):
            tag = "L" if side == -1 else "R"
            # Curved 3-segment rib climbing from floor to beam with knee brace!
            rib_pts = [
                (side * 2.32, ry, 0.0),
                (side * 2.52, ry, 0.95),
                (side * 2.50, ry, 1.95),
                (side * 2.18, ry, 2.66),
            ]
            sk.add_tube(f"HullRib_{tag}_{idx}", rib_pts, radius=0.11, segs=4,
                        mat="wood_dark", parent=root)
            # Flush curved corner gusset nestled tightly inside rib-to-beam corner (zero floating jut!)
            sk.add_box(f"KneeBrace_{tag}_{idx}", (0.12, 0.13, 0.56),
                       loc=(side * 2.24, ry, 2.46), rot=(0, side * 0.72, 0),
                       mat="wood_dark", parent=root, bevel=0.01)

    # ── 5. CURVED 3-BAY STERN GALLERY WINDOW WALL (Y ~ +2.68 .. +2.92 — 100% OPEN PANES!) ──
    # Left angled bay, Center straight bay, Right angled bay — matching user's Cabin reference!
    bays = [
        ("Bay_L", (-1.52, 2.58), 0.34, 1.38),
        ("Bay_C", ( 0.00, 2.82), 0.00, 1.88),
        ("Bay_R", ( 1.52, 2.58), -0.34, 1.38),
    ]
    for bname, (bx, by), yaw, bw in bays:
        bay = sk.make_empty(bname, loc=(bx, by, 0), rot=(0, 0, yaw), parent=root)
        # Lower wainscoted timber bulkhead beneath window sill (Z: 0..0.95)
        n_pan = 5 if bw > 1.5 else 4
        pw_b = bw / n_pan
        for k in range(n_pan):
            px = -bw * 0.5 + (k + 0.5) * pw_b
            sk.add_box(f"{bname}_Wainscot_{k}", (pw_b - 0.015, 0.12, 0.94),
                       loc=(px, 0, 0.47), mat="wood_oak" if k % 2 == 0 else "wood_deck",
                       parent=bay, bevel=0.008)
        # Wide wooden windowsill bench ledge
        sk.add_box(f"{bname}_Sill", (bw + 0.08, 0.28, 0.08),
                   loc=(0, -0.06, 0.96), mat="wood_dark", parent=bay, bevel=0.012)
        # Top window header beam
        sk.add_box(f"{bname}_Header", (bw + 0.08, 0.18, 0.36),
                   loc=(0, 0, 2.52), mat="wood_dark", parent=bay, bevel=0.012)
        # Left & right thick bay corner posts
        for sx in (-1, 1):
            sk.add_box(f"{bname}_Post_{sx}", (0.12, 0.16, 1.48),
                       loc=(sx * (bw * 0.5 - 0.02), 0, 1.68), mat="wood_dark", parent=bay, bevel=0.01)
        # Crisp interior window mullions (3 cols x 3 rows -> open panes to live 3D ocean!)
        cols = 3 if bw > 1.5 else 2
        for c in range(1, cols):
            mx = -bw * 0.5 + (bw / cols) * c
            sk.add_box(f"{bname}_VMull_{c}", (0.045, 0.06, 1.38),
                       loc=(mx, 0, 1.66), mat="wood_oak", parent=bay, bevel=0.005)
        for r in (1.36, 1.78, 2.16):
            sk.add_box(f"{bname}_HMull_{r:.1f}", (bw - 0.06, 0.055, 0.045),
                       loc=(0, 0, r), mat="wood_oak", parent=bay, bevel=0.005)

    # Back wall behind camera (Y = -2.85) so ambient bounce lighting stays warm & closed
    sk.add_box("BackWall", (5.4, 0.14, 3.0), loc=(0, -2.85, 1.45), mat="wood_dark", parent=root)

    # ── 6. HANGING CEILING BRASS LANTERNS (Real Pendulum Physics Pivots!) ──
    sk.build_lantern_assembly("Lantern_Ceiling_L", loc=(-1.35, 1.25, 2.60), scale=1.18, parent=root, with_chain=True)
    sk.build_lantern_assembly("Lantern_Ceiling_R", loc=( 0.92, 1.68, 2.60), scale=1.02, parent=root, with_chain=True)

    # ── 7. WALL SCONCE OIL LAMPS (Left & Right Hull Ribs) ──
    for side, tag in ((-1, "L"), (1, "R")):
        sc = sk.make_empty(f"Wall_Sconce_{tag}", loc=(side * 2.26, -0.35, 1.58), parent=root)
        sk.add_box(f"Sconce_Back_{tag}", (0.05, 0.14, 0.24), loc=(side * 0.06, 0, 0), mat="wood_dark", parent=sc)
        sk.add_box(f"Sconce_Arm_{tag}", (0.20, 0.04, 0.04), loc=(-side * 0.04, 0, -0.05), mat="brass_dark", parent=sc)
        sk.add_cyl(f"Sconce_Cup_{tag}", 0.085, 0.065, 0.09, 8, loc=(-side * 0.14, 0, -0.01), mat="brass", parent=sc)
        sk.add_lathe(f"Sconce_Chimney_{tag}", [
            (0.055, 0.03), (0.088, 0.12), (0.062, 0.25), (0.048, 0.34), (0.056, 0.38)
        ], segs=8, loc=(-side * 0.14, 0, 0), mat="lantern_glow", parent=sc)
        sk.add_ico(f"Sconce_Flame_{tag}", 0.035, 1, loc=(-side * 0.14, 0, 0.13), scale=(0.9, 0.9, 1.6),
                   mat="lantern_core", parent=sc)

    # ── 8. CAPTAIN'S FOREGROUND WOODEN DESK (Angled Warm Oak Planks!) ──
    desk = sk.make_empty("Captain_Desk", loc=(0.68, -0.78, 0.0), rot=(0, 0, 0.16), parent=root)
    # 5 individual beveled tabletop planks
    for p in range(5):
        py = -0.38 + p * 0.19
        sk.add_box(f"DeskTop_{p}", (1.82, 0.182, 0.065),
                   loc=(0, py, 0.80), mat="wood_oak" if p % 2 == 0 else "wood_deck",
                   parent=desk, bevel=0.009)
    # Apron frame + sturdy legs
    sk.add_box("DeskApron", (1.64, 0.78, 0.11), loc=(0, 0, 0.72), mat="wood_dark", parent=desk)
    for lx in (-0.78, 0.78):
        for ly in (-0.36, 0.36):
            sk.add_box(f"DeskLeg_{lx:.1f}_{ly:.1f}", (0.095, 0.095, 0.76),
                       loc=(lx, ly, 0.38), mat="wood_dark", parent=desk, bevel=0.01)
    sk.add_box("DeskStretcher_L", (0.06, 0.74, 0.07), loc=(-0.78, 0, 0.18), mat="wood_dark", parent=desk)
    sk.add_box("DeskStretcher_R", (0.06, 0.74, 0.07), loc=(0.78, 0, 0.18), mat="wood_dark", parent=desk)
    sk.add_box("DeskStretcher_Mid", (1.56, 0.06, 0.07), loc=(0, 0.15, 0.18), mat="wood_dark", parent=desk)

    # ── 9. GRAMOPHONE CRATE & RIGHT-WALL MAGIC ORB SHELF ──
    crate = sk.make_empty("Gramophone_Crate", loc=(0.56, 1.38, 0.0), rot=(0, 0, -0.18), parent=root)
    sk.add_box("CrateBody", (0.68, 0.62, 0.74), loc=(0, 0, 0.37), mat="wood_oak", parent=crate, bevel=0.012)
    for cz in (0.12, 0.37, 0.62):
        sk.add_box(f"CrateSlat_{cz:.1f}", (0.71, 0.65, 0.06), loc=(0, 0, cz), mat="wood_dark", parent=crate)

    shelf = sk.make_empty("Orb_Shelf_Mount", loc=(2.18, 0.92, 1.62), rot=(0, 0, -0.05), parent=root)
    sk.add_box("ShelfBoard", (0.34, 1.18, 0.055), loc=(0, 0, 0), mat="wood_oak", parent=shelf, bevel=0.01)
    for sy in (-0.42, 0.42):
        sk.add_box(f"ShelfBracket_{sy:.1f}", (0.26, 0.06, 0.18),
                   loc=(0.04, sy, -0.11), rot=(0, 0.35, 0), mat="wood_dark", parent=shelf)

    # ── 9B. NAILED VOYAGE DAY LOG POSTER FRAME ON LEFT OAK WALL (Framed cleanly beside stern window!) ──
    poster = sk.make_empty("Anchor_DayPoster", loc=(-2.40, 1.42, 1.56), rot=(0, 0, -math.pi * 0.5 + 0.16), parent=root)
    sk.add_box("Poster_FrameBack", (0.76, 0.03, 0.94), loc=(0, -0.018, 0), mat="wood_deep", parent=poster, bevel=0.006)
    # 4 corner brass tacks pinning the nautical parchment log into the timber wall!
    for tx in (-0.31, 0.31):
        for tz in (-0.40, 0.40):
            sk.add_cyl(f"Poster_Tack_{tx:.1f}_{tz:.1f}", 0.016, 0.014, 0.018, 6,
                       loc=(tx, 0.006, tz), rot=(math.pi / 2, 0, 0), mat="brass", parent=poster)

    # ── 9C. COZY LIVED-IN CABIN WARMTH PROPS (Rug, Chair, Ironbound Chest, Rolled Charts, Steaming Mug!) ──
    # Woven crimson & gold nautical carpet grounding the center bare floorboards!
    sk.add_box("Cabin_SeaRug_Outer", (2.15, 2.35, 0.022), loc=(-0.48, 0.35, 0.011), mat="rug_crimson", parent=root, bevel=0.005)
    sk.add_box("Cabin_SeaRug_Trim",  (1.88, 2.08, 0.025), loc=(-0.48, 0.35, 0.012), mat="rug_gold", parent=root)
    sk.add_box("Cabin_SeaRug_Inner", (1.68, 1.88, 0.028), loc=(-0.48, 0.35, 0.013), mat="rug_crimson", parent=root)

    # Carved Oak Captain's Desk Chair tucked neatly behind desk!
    chair = sk.make_empty("Captain_DeskChair", loc=(0.58, -1.48, 0.0), rot=(0, 0, -0.24), parent=root)
    sk.add_box("Chair_Seat", (0.50, 0.46, 0.06), loc=(0, 0, 0.46), mat="wood_oak", parent=chair, bevel=0.01)
    for clx in (-0.21, 0.21):
        for cly in (-0.19, 0.19):
            sk.add_box(f"Chair_Leg_{clx:.1f}_{cly:.1f}", (0.055, 0.055, 0.46), loc=(clx, cly, 0.23), mat="wood_dark", parent=chair)
        sk.add_box(f"Chair_Post_{clx:.1f}", (0.055, 0.055, 0.56), loc=(clx, -0.19, 0.74), mat="wood_dark", parent=chair)
    sk.add_box("Chair_BackTop", (0.52, 0.06, 0.14), loc=(0, -0.19, 0.96), mat="wood_oak", parent=chair, bevel=0.01)
    sk.add_box("Chair_BackMid", (0.44, 0.05, 0.08), loc=(0, -0.19, 0.72), mat="wood_oak", parent=chair, bevel=0.008)

    # Ironbound Captain's Sea Chest resting cleanly under left wall beside the rug!
    chest = sk.make_empty("Cabin_SeaChest", loc=(-1.98, 0.55, 0.0), rot=(0, 0, 0.06), parent=root)
    sk.add_box("Chest_Body", (0.52, 0.92, 0.44), loc=(0, 0, 0.22), mat="wood_dark", parent=chest, bevel=0.015)
    sk.add_cyl("Chest_Lid", 0.26, 0.26, 0.92, 8, loc=(0, 0, 0.44), rot=(math.pi/2, 0, 0), mat="wood_oak", parent=chest)
    for cy in (-0.34, 0.0, 0.34):
        sk.add_box(f"Chest_Band_{cy:.1f}", (0.55, 0.055, 0.47), loc=(0, cy, 0.23), mat="iron", parent=chest)
    sk.add_box("Chest_Lock", (0.05, 0.12, 0.12), loc=(0.26, 0, 0.38), mat="brass", parent=chest, bevel=0.006)

    # Rolled chart scroll + weathered ceramic sea mug on desk corner!
    sk.add_cyl("Desk_Scroll1", 0.036, 0.036, 0.46, 8, loc=(-0.66, 0.24, 0.87), rot=(0, math.pi/2, 0.32), mat="paper_aged", parent=desk)
    sk.add_cyl("Desk_ScrollBand", 0.040, 0.040, 0.03, 8, loc=(-0.66, 0.24, 0.87), rot=(0, math.pi/2, 0.32), mat="wax_red", parent=desk)
    mug = sk.make_empty("Anchor_CabinMug", loc=(-0.66, -0.20, 0.835), parent=desk)
    sk.add_cyl("Mug_Body", 0.052, 0.046, 0.11, 8, loc=(0, 0, 0.055), mat="stone_white", parent=mug)
    sk.add_cyl("Mug_Tea",  0.042, 0.042, 0.012, 8, loc=(0, 0, 0.102), mat="wood_deep", parent=mug)
    sk.add_box("Mug_Handle", (0.04, 0.018, 0.065), loc=(-0.055, 0, 0.058), mat="stone_white", parent=mug, bevel=0.005)

    # ── 10. EXACT NAMED ANCHOR EMPTIES (Three.js Snaps Batch 2 Relics & Captain Here!) ──
    sk.make_empty("Anchor_Compass",     loc=(-0.42, -0.10, 0.835), rot=(0, 0, 0.35), parent=desk)
    sk.make_empty("Anchor_Diary",       loc=( 0.05, -0.08, 0.835), rot=(0, 0, -0.22), parent=desk)
    sk.make_empty("Anchor_Quill",       loc=( 0.44,  0.04, 0.835), rot=(0, 0, 0.25), parent=desk)
    sk.make_empty("Anchor_Hourglass",   loc=( 0.28,  0.22, 0.835), rot=(0, 0, 0.0), parent=desk)
    sk.make_empty("Anchor_DeskLantern", loc=( 0.64,  0.02, 0.835), rot=(0, 0, -0.15), parent=desk)
    sk.make_empty("Anchor_Gramophone",  loc=( 0.00,  0.00, 0.745), rot=(0, 0, -0.45), parent=crate)
    sk.make_empty("Anchor_VinylCrate",  loc=(-0.48, -0.18, 0.000), rot=(0, 0, 0.28), parent=crate)
    sk.make_empty("Anchor_OrbShelf",    loc=(-0.02,  0.00, 0.032), rot=(0, 0, 0.0), parent=shelf)
    sk.make_empty("Anchor_Captain",     loc=( 1.32,  0.72, 0.000), rot=(0, 0, -2.55), parent=root)

    sk.export_glb("carybrl_cabin_interior.glb")
    return sk.render_preview(
        "b1_01_cabin.png",
        cam_loc=(-0.38, -2.42, 1.62),
        cam_target=(0.12, 1.45, 1.25),
        lens=26,
        bg_hex="#68B5C4",
        key_energy=1.6,
        interior_lights=[
            ((-1.35, 1.25, 2.15), 45.0, (1.0, 0.84, 0.55)),
            (( 0.92, 1.68, 2.15), 40.0, (1.0, 0.84, 0.55)),
            (( 0.50, -0.60, 1.55), 35.0, (1.0, 0.86, 0.62)),
        ],
    )


def build_bow_deck():
    sk.reset_scene()
    root = sk.make_empty("Bow_Root")

    # ── 1. TAPERED V-SHAPED FOREDECK PLANKING (Y: -2.2 .. +5.5, 100% sealed into bulwarks!) ──
    # Solid dark under-deck subfloor extending cleanly beneath bulwark edges so zero sea peeks through!
    sk.add_extruded_poly("BowSubfloor", [
        (-2.55, -2.25), (2.55, -2.25), (2.48, 0.0), (2.25, 2.0), (1.70, 3.7),
        (0.92, 4.90), (0.0, 5.65), (-0.92, 4.90), (-1.70, 3.7), (-2.25, 2.0), (-2.48, 0.0)
    ], depth=0.18, loc=(0, 0, -0.10), mat="wood_oak", parent=root)
    for i in range(15):
        x = -2.35 + i * 0.335
        dist = abs(x)
        y_front = max(-0.5, 5.52 - (dist ** 1.55) * 1.32)
        y_back = -2.2
        plen = y_front - y_back
        yc = (y_front + y_back) * 0.5
        mat = "wood_deck" if i % 2 == 0 else "wood_deck_alt"
        sk.add_box(f"BowPlank_{i}", (0.326, plen, 0.09),
                   loc=(x, yc, -0.02), mat=mat, parent=root, bevel=0.008)

    # ── 2. CURVED WOODEN BULWARKS (100% Watertight with extended miter overlaps & corner posts!) ──
    bulwark_curve = [
        (2.45, -2.2),
        (2.38,  0.0),
        (2.15,  2.0),
        (1.60,  3.7),
        (0.82,  4.85),
        (0.05,  5.58),
    ]
    for side in (-1, 1):
        tag = "L" if side == -1 else "R"
        for k in range(len(bulwark_curve) - 1):
            x1, y1 = bulwark_curve[k]
            x2, y2 = bulwark_curve[k + 1]
            p1 = (side * x1, y1)
            p2 = (side * x2, y2)
            dx, dy = p2[0] - p1[0], p2[1] - p1[1]
            seg_len = math.hypot(dx, dy) + 0.22  # Clean overlap seals every angled corner!
            ang = math.atan2(dy, dx)
            mx, my = (p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5
            z_rise = (my + 2.2) * 0.055
            # Solid watertight outer hull skirt sealing well below foredeck level!
            sk.add_box(f"HullSkirt_{tag}_{k}", (seg_len + 0.06, 0.14, 1.45),
                       loc=(mx, my, -0.35 + z_rise), rot=(0, 0, ang), mat="wood_deep", parent=root)
            # 4 horizontal wall strakes
            for st in range(-1, 3):
                sk.add_box(f"Bulwark_{tag}_{k}_{st}", (seg_len, 0.16, 0.34),
                           loc=(mx, my, 0.16 + st * 0.31 + z_rise), rot=(0, 0, ang),
                           mat="wood_oak" if st != 1 else "wood_deck", parent=root, bevel=0.012)
            # Thick top cap rail
            sk.add_box(f"CapRail_{tag}_{k}", (seg_len + 0.06, 0.28, 0.13),
                       loc=(mx, my, 1.08 + z_rise), rot=(0, 0, ang),
                       mat="wood_dark", parent=root, bevel=0.015)
            # Solid vertical miter post sealing every corner bend inside & outside!
            sk.add_box(f"Stanchion_{tag}_{k}", (0.20, 0.22, 1.35),
                       loc=(side * (x1 - 0.06), y1, 0.48 + z_rise),
                       mat="wood_dark", parent=root, bevel=0.012)
        # Prow cheek block sealing right behind the stempost
        sk.add_box(f"ProwSeal_{tag}", (0.42, 0.42, 1.45),
                   loc=(side * 0.22, 5.25, 0.52), mat="wood_dark", parent=root)

    # ── 3. CARVED 'CARYBRL' PLAQUE ON PORT INNER BULWARK (Exact Match to Reference!) ──
    plaque = sk.make_empty("Plaque_Carybrl", loc=(-0.92, 4.46, 0.84), rot=(0, 0, -0.78), parent=root)
    sk.add_box("Plaque_Board", (0.76, 0.06, 0.22), loc=(0, 0, 0), mat="wood_dark", parent=plaque, bevel=0.012)
    sk.add_3d_text("Plaque_Text", "CARYBRL", size=0.115, extrude=0.015,
                   loc=(0, -0.032, 0), rot=(math.pi / 2, 0, 0), mat="brass", parent=plaque)

    # ── 4. CENTRAL BOWSPRIT, COLLARS, RIGGING STAYS & FIGUREHEAD ──
    sk.add_tapered_box("StemPost", (0.42, 0.48), (0.36, 0.36), 1.65,
                       loc=(0, 5.45, 0.72), rot=(-0.22, 0, 0), mat="wood_dark", parent=root, bevel=0.02)
    # Angled tapered wooden bowsprit jutting dramatically forward!
    sk.add_cyl("Bowsprit_Spar", 0.21, 0.085, 6.2, segs=8,
               loc=(0, 7.25, 2.38), rot=(-1.16, 0, 0), mat="wood_oak", parent=root, bevel=0.01)
    # Bowsprit collar bands
    for d in (0.0, 0.65, 2.2):
        sk.add_cyl(f"Bowsprit_Band_{d:.1f}", 0.23 - d*0.02, 0.23 - d*0.02, 0.14, 8,
                   loc=(0, 5.45 + d*0.92, 1.65 + d*0.38), rot=(-1.16, 0, 0), mat="wood_dark", parent=root)
    # Rigging ropes tying bowsprit to port/starboard bulwarks + forestay rising up!
    sk.add_tube("Stay_L", [(-1.58, 3.65, 1.25), (0.0, 7.60, 2.55)], radius=0.026, segs=6, mat="rope", parent=root)
    sk.add_tube("Stay_R", [( 1.58, 3.65, 1.25), (0.0, 7.60, 2.55)], radius=0.026, segs=6, mat="rope", parent=root)
    sk.add_tube("Stay_Top", [(0.0, 7.60, 2.55), (0.0, 1.2, 8.8)], radius=0.024, segs=6, mat="rope", parent=root)
    sk.add_tube("Bobstay", [(0.0, 5.55, 0.05), (0.0, 8.85, 3.05)], radius=0.024, segs=6, mat="rope", parent=root)

    # Stylized faceted wooden Figurehead beneath bowsprit
    fig = sk.make_empty("Figurehead", loc=(0, 6.05, 1.15), rot=(-0.55, 0, 0), parent=root)
    sk.add_tapered_box("Fig_Torso", (0.28, 0.22), (0.36, 0.28), 0.72, loc=(0, 0, 0), mat="wood_deck", parent=fig, bevel=0.02)
    sk.add_ico("Fig_Head", 0.16, 1, loc=(0, 0.05, 0.50), mat="wood_deck", parent=fig)
    sk.add_tapered_box("Fig_Wings", (0.72, 0.10), (0.45, 0.08), 0.55, loc=(0, -0.14, 0.18),
                       rot=(0.35, 0, 0), mat="wood_oak", parent=fig, bevel=0.015)

    # ── 5. WOODEN CAPSTAN & COILED ROPE ON FOREDECK (Exact Match to Reference!) ──
    cap = sk.make_empty("Capstan", loc=(0.0, 3.35, 0.0), parent=root)
    sk.add_box("CapBase", (0.64, 0.64, 0.12), loc=(0, 0, 0.06), mat="wood_dark", parent=cap, bevel=0.012)
    sk.add_lathe("CapDrum", [
        (0.24, 0.12), (0.18, 0.36), (0.19, 0.58), (0.26, 0.70), (0.25, 0.82), (0.14, 0.86)
    ], segs=8, mat="wood_weathered", parent=cap)
    # Coiled spiral hemp rope resting beside capstan!
    coil_pts = []
    for k in range(34):
        ang = k * 0.65
        rad = 0.14 + k * 0.014
        coil_pts.append((0.72 + math.cos(ang) * rad, 2.85 + math.sin(ang) * rad, 0.045))
    sk.add_tube("Coiled_Rope", coil_pts, radius=0.036, segs=6, mat="rope", parent=root)
    sk.add_tube("Rope_Lead", [(0.18, 3.35, 0.38), (0.38, 3.12, 0.14), (0.72, 2.98, 0.05)],
                radius=0.034, segs=6, mat="rope", parent=root)

    # ── 6. STARBOARD RATLINE SHROUDS & DEADEYE BLOCK (Framing Right Edge!) ──
    sk.add_tube("Shroud_1", [(2.12, 1.55, 1.15), (1.35, 0.65, 7.5)], radius=0.028, segs=6, mat="wood_dark", parent=root)
    sk.add_tube("Shroud_2", [(1.98, 2.25, 1.15), (1.28, 1.15, 7.5)], radius=0.028, segs=6, mat="wood_dark", parent=root)
    sk.add_cyl("Deadeye_R", 0.14, 0.14, 0.09, 8, loc=(2.05, 1.90, 1.28), rot=(0, math.pi/2, 0.2), mat="wood_oak", parent=root)
    for r in range(8):
        f = 0.10 + r * 0.09
        p1 = (2.12*(1-f) + 1.35*f, 1.55*(1-f) + 0.65*f, 1.15*(1-f) + 7.5*f)
        p2 = (1.98*(1-f) + 1.28*f, 2.25*(1-f) + 1.15*f, 1.15*(1-f) + 7.5*f)
        sk.add_tube(f"Ratline_{r}", [p1, p2], radius=0.015, segs=5, mat="rope", parent=root)

    # ── 7. LIVING BOW DECK PROPS (Brass Ship's Bell, Warm Rail Lanterns, Spyglass Rack, Barrels & Fish Bucket!) ──
    # Wooden Foredeck Belfry Arch + Articulated Swinging Brass Ship's Bell (`Bow_Bell_Pivot`)!
    belfry = sk.make_empty("Bow_Belfry", loc=(-0.82, 3.35, 0.0), rot=(0, 0, 0.18), parent=root)
    for sx in (-0.28, 0.28):
        sk.add_box(f"Belfry_Post_{sx:.1f}", (0.09, 0.09, 1.32), loc=(sx, 0, 0.66), mat="wood_dark", parent=belfry, bevel=0.01)
    sk.add_box("Belfry_Beam", (0.76, 0.12, 0.11), loc=(0, 0, 1.32), mat="wood_oak", parent=belfry, bevel=0.012)
    bell_piv = sk.make_empty("Bow_Bell_Pivot", loc=(0, 0, 1.24), parent=belfry)
    sk.add_lathe("Ship_Bell_Body", [
        (0.145, -0.26), (0.115, -0.21), (0.088, -0.12), (0.072, -0.04), (0.032, 0.0)
    ], segs=10, mat="brass", parent=bell_piv)
    sk.add_ico("Ship_Bell_Clapper", 0.032, 1, loc=(0, 0, -0.26), mat="brass_dark", parent=bell_piv)
    sk.add_tube("Ship_Bell_Lanyard", [(0, 0, -0.28), (0.02, 0.04, -0.56)], radius=0.012, segs=5, mat="rope", parent=bell_piv)

    # Twin Warm Brass Bow Rail Lanterns illuminating the Vice Captain & Runaway at sunset/night!
    for side, tag in ((-1, "L"), (1, "R")):
        sk.add_tube(f"Bow_LantPost_{tag}", [
            (side * 1.98, 2.55, 1.15), (side * 1.96, 2.55, 1.78), (side * 1.72, 2.55, 1.92)
        ], radius=0.055, r_end=0.042, segs=6, mat="wood_dark", parent=root)
        sk.build_lantern_assembly(f"Bow_Lantern_{tag}", loc=(side * 1.72, 2.55, 1.88), scale=0.95, parent=root, with_chain=True)

    # Mounted Brass Spyglass Rest clamped to port-center bow rail (`Anchor_BowSpyglass`)!
    sg_rack = sk.make_empty("Anchor_BowSpyglass", loc=(-0.56, 4.76, 1.34), rot=(0, 0, -0.35), parent=root)
    sk.add_box("SGRack_Clamp", (0.14, 0.14, 0.10), loc=(0, 0, 0), mat="brass_dark", parent=sg_rack, bevel=0.008)
    sk.add_cyl("SGRack_Tube", 0.034, 0.042, 0.44, 8, loc=(0, 0.04, 0.07), rot=(-1.42, 0, 0), mat="brass", parent=sg_rack)

    # Lashed Oak Supply Barrels, Deck Crate & Runaway's Wooden Fish Bucket!
    sk.add_cyl("Bow_Barrel_L1", 0.25, 0.25, 0.62, 8, loc=(-1.85, 0.85, 0.31), mat="wood_oak", parent=root)
    sk.add_cyl("Bow_Barrel_L2", 0.23, 0.23, 0.56, 8, loc=(-1.42, 0.55, 0.28), mat="wood_dark", parent=root)
    sk.add_box("Bow_Crate_R",   (0.56, 0.52, 0.44), loc=(1.82, 1.05, 0.22), rot=(0, 0, 0.25), mat="wood_oak", parent=root, bevel=0.015)
    bucket = sk.make_empty("Anchor_FishBucket", loc=(1.10, 2.32, 0.0), parent=root)
    sk.add_cyl("Bucket_Body", 0.15, 0.19, 0.32, 8, loc=(0, 0, 0.16), mat="wood_oak", parent=bucket)
    sk.add_cyl("Bucket_Rim",  0.195, 0.195, 0.025, 8, loc=(0, 0, 0.28), mat="iron", parent=bucket)
    sk.add_cyl("Bucket_Water",0.165, 0.165, 0.015, 8, loc=(0, 0, 0.24), mat="water_bright", parent=bucket)

    # Anchor for Vice Captain watching the sea at port bow rail!
    sk.make_empty("Anchor_ViceCaptain", loc=(-1.15, 2.75, 0.0), rot=(0, 0, -0.35), parent=root)

    sk.export_glb("carybrl_bow_deck.glb")
    return sk.render_preview(
        "b1_02_bow.png",
        cam_loc=(0.0, -0.65, 1.92),
        cam_target=(0.0, 6.2, 1.45),
        lens=26,
        bg_hex="#4FB5C2",
        key_energy=3.0,
    )


def build_stern_deck():
    sk.reset_scene()
    root = sk.make_empty("Stern_Root")

    # ── 1. QUARTERDECK PLANK FLOOR (Looking aft toward +Y = Horizon Wake!) ──
    for i in range(15):
        x = -2.8 + i * 0.40
        mat = "wood_deck" if i % 2 == 0 else "wood_deck_alt"
        sk.add_box(f"SternPlank_{i}", (0.385, 4.8, 0.12),
                   loc=(x, 0.4, -0.06), mat=mat, parent=root, bevel=0.008)

    # ── 2. AFT BALUSTRADE RAILING + SIDE RAILS ──
    # Heavy top & bottom stern rails at Y = +2.35
    sk.add_box("AftRail_Top", (5.5, 0.24, 0.13), loc=(0, 2.35, 1.12), mat="wood_oak", parent=root, bevel=0.015)
    sk.add_box("AftRail_Bot", (5.5, 0.22, 0.14), loc=(0, 2.35, 0.08), mat="wood_dark", parent=root, bevel=0.01)
    for b in range(13):
        bx = -2.4 + b * 0.40
        sk.add_lathe(f"Baluster_{b}", [
            (0.065, 0.12), (0.045, 0.35), (0.072, 0.62), (0.048, 0.88), (0.065, 1.06)
        ], segs=6, loc=(bx, 2.35, 0), mat="wood_oak", parent=root)

    # Side bulwark wings framing left & right edges
    for side in (-1, 1):
        tag = "L" if side == -1 else "R"
        sk.add_box(f"SideRail_Top_{tag}", (0.24, 4.4, 0.14), loc=(side * 2.68, 0.2, 1.12), mat="wood_oak", parent=root, bevel=0.015)
        sk.add_box(f"SideWall_{tag}", (0.16, 4.4, 1.02), loc=(side * 2.68, 0.2, 0.52), mat="wood_dark", parent=root, bevel=0.01)

    # ── 3. TWO ARCHED TIMBER DAVIT ARMS WITH SWINGING BRASS LANTERNS (Smooth Low-Poly Arch!) ──
    for side, tag in ((-1, "L"), (1, "R")):
        davit_pts = [
            (side * 2.52, 2.28, 0.0),
            (side * 2.54, 2.28, 0.85),
            (side * 2.50, 2.28, 1.55),
            (side * 2.38, 2.28, 2.08),
            (side * 2.15, 2.28, 2.38),
            (side * 1.92, 2.28, 2.42),
            (side * 1.82, 2.28, 2.28),
        ]
        sk.add_tube(f"Davit_Arch_{tag}", davit_pts, radius=0.13, r_end=0.10, segs=6, mat="wood_oak", parent=root)
        sk.build_lantern_assembly(f"Stern_Lantern_{tag}", loc=(side * 1.82, 2.28, 2.24),
                                  scale=1.18, parent=root, with_chain=True)

    # ── 4. CENTRAL 'CARYBRL' BINNACLE PEDESTAL + BRASS COMPASS ──
    binn = sk.make_empty("Binnacle", loc=(0, 1.12, 0), parent=root)
    sk.add_tapered_box("Binnacle_Pedestal", (0.82, 0.62), (0.72, 0.52), 1.12,
                       loc=(0, 0, 0.56), mat="wood_oak", parent=binn, bevel=0.015)
    sk.add_box("Binnacle_Cap", (0.78, 0.58, 0.07), loc=(0, 0, 1.14), mat="wood_dark", parent=binn, bevel=0.01)
    sk.add_3d_text("Binnacle_Text", "CARYBRL", size=0.12, extrude=0.014,
                   loc=(0, -0.295, 0.88), rot=(math.pi / 2, 0, 0), mat="wood_deep", parent=binn)
    # Mounted Brass Compass sitting right atop the binnacle!
    sk.add_cyl("BinnCompass_Body", 0.16, 0.17, 0.07, 8, loc=(0, 0.06, 1.21), mat="brass", parent=binn)
    sk.add_cyl("BinnCompass_Face", 0.13, 0.13, 0.02, 8, loc=(0, 0.06, 1.245), mat="paper_page", parent=binn)
    sk.add_tapered_box("BinnCompass_Needle", (0.03, 0.18), (0.006, 0.02), 0.018,
                       loc=(0, 0.06, 1.265), rot=(0, 0, 0.45), mat="brass_dark", parent=binn)

    # ── 5. ROTATING 8-SPOKE WOODEN HELM WHEEL (Pivot 'Helm_Wheel' rotates around Y axis!) ──
    sk.add_cyl("Helm_Axle", 0.09, 0.09, 0.45, 8, loc=(0, 0.72, 0.94), rot=(math.pi / 2, 0, 0),
               mat="wood_dark", parent=root)
    wheel = sk.make_empty("Helm_Wheel", loc=(0, 0.56, 0.94), parent=root)
    # Central hub with brass boss
    sk.add_cyl("Wheel_Hub", 0.17, 0.17, 0.18, 8, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0), mat="wood_dark", parent=wheel)
    sk.add_cyl("Wheel_Boss", 0.09, 0.07, 0.21, 8, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0), mat="brass", parent=wheel)
    # Outer octagonal rim built from 8 crisp beveled wooden arcs
    rim_r = 0.66
    for i in range(8):
        a = (i + 0.5) * (math.pi / 4.0)
        rx = math.cos(a) * rim_r
        rz = math.sin(a) * rim_r
        sk.add_box(f"WheelRim_{i}", (0.11, 0.11, 0.56),
                   loc=(rx, 0, rz), rot=(0, -a, 0), mat="wood_oak", parent=wheel, bevel=0.012)
    # 8 turned spokes protruding past the rim as handles + brass bolt studs!
    for i in range(8):
        a = i * (math.pi / 4.0) + math.pi / 8.0
        sk.add_cyl(f"WheelSpoke_{i}", 0.038, 0.028, 0.92, 6,
                   loc=(math.cos(a) * 0.48, 0, math.sin(a) * 0.48),
                   rot=(0, math.pi / 2 - a, 0), mat="wood_dark", parent=wheel)
        sk.add_ico(f"WheelHandle_{i}", 0.048, 1,
                   loc=(math.cos(a) * 0.94, 0, math.sin(a) * 0.94), mat="wood_oak", parent=wheel)
        sk.add_cyl(f"WheelStud_{i}", 0.024, 0.024, 0.125, 6,
                   loc=(math.cos(a) * rim_r, 0, math.sin(a) * rim_r),
                   rot=(math.pi / 2, 0, 0), mat="brass", parent=wheel)

    # ── 6. LIVING STERN QUARTERDECK PROPS (Flagstaff, Seagull Crumb Tin, Water Cask, Coiled Lines & Helmsman!) ──
    # Aft Flagstaff & Fluttering Pennant (`Stern_Flag_Pivot`) angled off port aft rail!
    flag_base = sk.make_empty("Stern_Flag_Base", loc=(-1.42, 2.40, 1.15), rot=(0.24, -0.18, 0), parent=root)
    sk.add_cyl("Stern_FlagPole", 0.042, 0.028, 2.15, 7, loc=(0, 0, 1.05), mat="wood_dark", parent=flag_base)
    sk.add_ico("Stern_FlagFinial", 0.055, 1, loc=(0, 0, 2.15), mat="brass", parent=flag_base)
    sflag_piv = sk.make_empty("Stern_Flag_Pivot", loc=(0, 0, 1.88), parent=flag_base)
    sk.add_extruded_poly("Stern_FlagCloth", [
        (0.0, 0.0), (1.15, 0.16), (0.92, -0.14), (1.12, -0.36), (0.0, -0.38)
    ], depth=0.025, loc=(0, 0, 0), rot=(math.pi / 2, 0, -0.35), mat="flag_red", parent=sflag_piv)

    # Sailor's Wooden Hardtack / Crumb Tin resting on starboard aft rail (`Anchor_CrumbTin` — click to feed gulls!)
    tin = sk.make_empty("Anchor_CrumbTin", loc=(1.12, 2.34, 1.19), rot=(0, 0, -0.22), parent=root)
    sk.add_box("CrumbTin_Box", (0.34, 0.24, 0.16), loc=(0, 0, 0.08), mat="wood_oak", parent=tin, bevel=0.012)
    sk.add_box("CrumbTin_Lid", (0.36, 0.26, 0.03), loc=(0, -0.12, 0.19), rot=(-0.75, 0, 0), mat="wood_dark", parent=tin, bevel=0.008)
    sk.add_box("CrumbTin_Hardtack1", (0.11, 0.11, 0.035), loc=(-0.06, 0.01, 0.155), mat="paper_aged", parent=tin, bevel=0.006)
    sk.add_box("CrumbTin_Hardtack2", (0.10, 0.10, 0.035), loc=(0.06, -0.02, 0.162), rot=(0, 0, 0.35), mat="sand", parent=tin, bevel=0.006)

    # Coiled mooring rope, belaying pins & oak water cask framing quarterdeck sides!
    sk.add_cyl("Stern_WaterCask", 0.28, 0.28, 0.72, 8, loc=(-2.22, 1.15, 0.36), mat="wood_oak", parent=root)
    sk.add_cyl("Stern_CaskBand1", 0.292, 0.292, 0.04, 8, loc=(-2.22, 1.15, 0.56), mat="iron", parent=root)
    sk.add_cyl("Stern_CaskBand2", 0.292, 0.292, 0.04, 8, loc=(-2.22, 1.15, 0.18), mat="iron", parent=root)
    sk.add_box("Stern_CrateR", (0.54, 0.48, 0.42), loc=(2.18, 1.25, 0.21), rot=(0, 0, -0.18), mat="wood_dark", parent=root, bevel=0.015)
    scoil = [(2.12 + math.cos(k*0.7)*(0.12+k*0.012), 1.92 + math.sin(k*0.7)*(0.12+k*0.012), 0.035) for k in range(22)]
    sk.add_tube("Stern_RopeCoil", scoil, radius=0.028, segs=5, mat="rope", parent=root)

    # Anchors for Stern Compass click, Aft Seagull Perch, and Real Helmsman!
    sk.make_empty("Anchor_SternCompass", loc=(0, 1.18, 1.24), parent=root)
    sk.make_empty("Anchor_GullPerch",    loc=(0.68, 2.35, 1.20), parent=root)
    sk.make_empty("Anchor_Helmsman",     loc=(0.56, 0.18, 0.0), parent=root)

    sk.export_glb("carybrl_stern_deck.glb")
    return sk.render_preview(
        "b1_03_stern.png",
        cam_loc=(0.0, -1.35, 1.72),
        cam_target=(0.0, 2.8, 1.10),
        lens=26,
        bg_hex="#4EB8C4",
        key_energy=3.0,
    )


def build_ship_full():
    """Full 3-masted low-poly Carybrl matching the user's stylized side-profile sailing reference!"""
    sk.reset_scene()
    root = sk.make_empty("Carybrl_Ship_Root")

    # ── 1. SCULPTED LOW-POLY WOODEN HULL (Bow at +Y = +8.5, Stern at -Y = -7.2) ──
    import bpy, bmesh
    from mathutils import Vector

    stations = [
        # (y, half_beam_bot, half_beam_top, z_keel, z_deck, z_rail)
        (-7.2, 1.35, 2.05, -0.35, 2.35, 3.25),  # High ornate stern castle
        (-5.2, 1.75, 2.45, -0.80, 2.10, 2.95),
        (-2.5, 2.05, 2.68, -1.05, 1.45, 2.25),  # Midship waist
        ( 1.2, 2.02, 2.65, -1.05, 1.45, 2.25),
        ( 4.4, 1.55, 2.25, -0.85, 1.78, 2.55),  # Forecastle rise
        ( 6.8, 0.65, 1.25, -0.40, 2.05, 2.85),
        ( 8.6, 0.06, 0.14,  0.35, 2.25, 3.05),  # Sharp bow stem
    ]

    bm = bmesh.new()
    rings = []
    for (y, wb, wt, zk, zd, zr) in stations:
        ring = [
            bm.verts.new(( 0.0, y, zk)),          # 0 keel
            bm.verts.new(( wb,  y, (zk+zd)*0.4)), # 1 stbd bilge
            bm.verts.new(( wt,  y, zr)),          # 2 stbd rail
            bm.verts.new(( wt*0.86, y, zd)),      # 3 stbd deck edge
            bm.verts.new((-wt*0.86, y, zd)),      # 4 port deck edge
            bm.verts.new((-wt,  y, zr)),          # 5 port rail
            bm.verts.new((-wb,  y, (zk+zd)*0.4)), # 6 port bilge
        ]
        rings.append(ring)

    for i in range(len(rings) - 1):
        r1, r2 = rings[i], rings[i + 1]
        for s in range(7):
            ns = (s + 1) % 7
            bm.faces.new((r1[s], r2[s], r2[ns], r1[ns]))
    # Cap stern transom cleanly
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    sk._finish_mesh("Hull_Main", bm, "wood_oak", parent=root)

    # Dark outer hull rub-rails & sheer ribs for crisp low-poly silhouette!
    for side in (-1, 1):
        pts_top = [(side * (wt + 0.06), y, zr - 0.08) for (y, wb, wt, zk, zd, zr) in stations]
        pts_mid = [(side * (wt * 0.96 + 0.05), y, zd - 0.25) for (y, wb, wt, zk, zd, zr) in stations]
        sk.add_tube(f"RubRailTop_{side}", pts_top, radius=0.11, segs=4, mat="wood_dark", parent=root)
        sk.add_tube(f"RubRailMid_{side}", pts_mid, radius=0.09, segs=4, mat="wood_dark", parent=root)

    # Deck planking slabs (Midship + Forecastle + Quarterdeck)
    sk.add_box("Deck_Waist", (4.5, 6.4, 0.14), loc=(0, -0.6, 1.46), mat="wood_deck", parent=root)
    sk.add_box("Deck_Quarter", (4.2, 4.0, 0.14), loc=(0, -5.2, 2.28), mat="wood_deck_alt", parent=root)
    sk.add_box("Deck_Fore", (3.6, 3.6, 0.14), loc=(0, 5.2, 1.92), mat="wood_deck", parent=root)

    # Ornate Stern Cabin Gallery with 3 glowing amber windows + 'THE CARYBRL' stern sign!
    for wx in (-0.95, 0.0, 0.95):
        sk.add_box(f"SternWinFrame_{wx:.1f}", (0.64, 0.18, 0.72), loc=(wx, -7.24, 1.72), mat="wood_dark", parent=root)
        sk.add_box(f"SternWinGlow_{wx:.1f}", (0.48, 0.20, 0.56), loc=(wx, -7.27, 1.72), mat="lantern_glow", parent=root)
    sk.add_3d_text("Stern_Title", "THE CARYBRL", size=0.28, extrude=0.03,
                   loc=(0, -7.30, 2.48), rot=(math.pi / 2, 0, math.pi), mat="brass", parent=root)

    # Stern & Quarterdeck glowing lanterns + barrels + lashed mid-deck rowboat skiff + deck cannons!
    sk.build_lantern_assembly("Hull_Lantern_SL", loc=(-1.92, -7.05, 3.30), scale=1.35, parent=root, with_chain=False)
    sk.build_lantern_assembly("Hull_Lantern_SR", loc=( 1.92, -7.05, 3.30), scale=1.35, parent=root, with_chain=False)
    sk.build_lantern_assembly("Hull_Lantern_Mid", loc=(2.25, -2.6, 2.25), scale=1.15, parent=root, with_chain=False)
    sk.build_lantern_assembly("Hull_Lantern_MidF", loc=(2.22,  2.1, 2.25), scale=1.12, parent=root, with_chain=False)
    for bx, by in ((-1.2, -5.6), (-0.75, -5.8), (1.3, -4.5), (-1.45, -1.8), (1.45, -1.9)):
        sk.add_cyl(f"DeckBarrel_{bx:.1f}_{by:.1f}", 0.26, 0.26, 0.65, 8, loc=(bx, by, 2.66 if by < -3.0 else 1.82), mat="wood_dark", parent=root)
    # Lashed Wooden Ship's Rowboat Skiff resting neatly in midship waist!
    skiff = sk.make_empty("Deck_LashedSkiff", loc=(-0.35, -1.85, 1.62), parent=root)
    sk.add_tapered_box("LSkiff_Hull", (0.78, 2.15), (1.06, 2.55), 0.44, loc=(0, 0, 0.22), mat="wood_oak", parent=skiff, bevel=0.03)
    sk.add_box("LSkiff_Inside", (0.82, 2.10, 0.08), loc=(0, 0, 0.40), mat="wood_deep", parent=skiff)
    sk.add_box("LSkiff_Bench",  (0.86, 0.24, 0.06), loc=(0, 0, 0.44), mat="wood_deck", parent=skiff)
    # Broadside iron cannons (3 per side)
    for side in (-1, 1):
        for cy in (-1.4, 0.4, 2.2):
            sk.add_cyl(f"Cannon_{side}_{cy:.1f}", 0.14, 0.10, 1.25, 7,
                       loc=(side * 2.32, cy, 1.85), rot=(0, side * math.pi / 2, 0), mat="iron", parent=root)

    # ── 2. BOWSPRIT & FIGUREHEAD ──
    sk.add_cyl("Ship_Bowsprit", 0.24, 0.09, 6.4, 8,
               loc=(0, 10.6, 3.65), rot=(-1.12, 0, 0), mat="wood_dark", parent=root)
    sk.add_tapered_box("Ship_Figurehead", (0.4, 0.3), (0.5, 0.4), 1.0,
                       loc=(0, 8.95, 2.55), rot=(-0.55, 0, 0), mat="wood_deck", parent=root)

    # ── 3. THREE MASTS, YARDS, BILLOWING PATCHED SAILS & RIGGING! ──
    def build_curved_sail(name, width, height, loc, parent, mat_main="sail_cream", mat_patch="sail_patch"):
        """Builds a graceful wind-filled solid thin curved sail with a sewn dark canvas patch!"""
        s_bm = bmesh.new()
        nx, nz = 5, 4
        front, back = [], []
        for iz in range(nz + 1):
            rf, rb = [], []
            fz = iz / nz
            z = (0.5 - fz) * height
            w_row = width * (0.94 + 0.12 * fz)
            for ix in range(nx + 1):
                fx = ix / nx - 0.5
                x = fx * w_row
                billow = math.sin(fz * math.pi) * math.cos(fx * math.pi) * (width * 0.22)
                rf.append(s_bm.verts.new((x, billow + 0.03, z)))
                rb.append(s_bm.verts.new((x, billow - 0.03, z)))
            front.append(rf)
            back.append(rb)
        for iz in range(nz):
            for ix in range(nx):
                s_bm.faces.new((front[iz][ix], front[iz][ix+1], front[iz+1][ix+1], front[iz+1][ix]))
                s_bm.faces.new((back[iz][ix], back[iz+1][ix], back[iz+1][ix+1], back[iz][ix+1]))
        # Stitch outer edges cleanly
        for ix in range(nx):
            s_bm.faces.new((front[0][ix], back[0][ix], back[0][ix+1], front[0][ix+1]))
            s_bm.faces.new((front[nz][ix], front[nz][ix+1], back[nz][ix+1], back[nz][ix]))
        for iz in range(nz):
            s_bm.faces.new((front[iz][0], front[iz+1][0], back[iz+1][0], back[iz][0]))
            s_bm.faces.new((front[iz][nx], back[iz][nx], back[iz+1][nx], front[iz+1][nx]))
        sail_obj = sk._finish_mesh(name, s_bm, mat_main, loc=loc, parent=parent)
        sk.add_box(f"{name}_Patch", (width * 0.28, 0.08, height * 0.26),
                   loc=(width * 0.20, width * 0.13, -height * 0.16),
                   mat=mat_patch, parent=sail_obj)
        return sail_obj

    masts = [
        # (name, y, base_z, mast_h, sail_w, sail_h, upper_w, upper_h, is_mizzen)
        ("Fore",   4.6, 1.9,  9.2, 4.4, 3.4, 3.2, 2.3, False),
        ("Main",   0.2, 1.4, 11.4, 5.6, 4.2, 4.0, 2.9, False),
        ("Mizzen", -4.4, 2.3, 8.0, 3.2, 3.4, 0.0, 0.0, True),
    ]
    for mname, my, bz, mh, sw, sh, uw, uh, is_mizzen in masts:
        sk.add_cyl(f"Mast_{mname}", 0.22, 0.11, mh, 8, loc=(0, my, bz + mh * 0.5), mat="wood_dark", parent=root)
        # Crow's nest platform
        sk.add_cyl(f"CrowsNest_{mname}", 0.65, 0.78, 0.35, 8,
                   loc=(0, my, bz + mh * 0.66), mat="wood_oak", parent=root)
        sail_piv = sk.make_empty(f"Sail_{mname}", loc=(0, my + 0.18, bz + mh * 0.44), parent=root)
        if not is_mizzen:
            # Lower yard + sail
            sk.add_cyl(f"Yard_{mname}_Lo", 0.09, 0.07, sw + 0.8, 6,
                       loc=(0, 0, sh * 0.52), rot=(0, math.pi / 2, 0), mat="wood_dark", parent=sail_piv)
            build_curved_sail(f"Canvas_{mname}_Lo", sw, sh, (0, 0.06, 0), sail_piv)
            # Upper yard + topsail
            if uw > 0:
                uz = sh * 0.52 + uh * 0.58 + 0.35
                sk.add_cyl(f"Yard_{mname}_Hi", 0.07, 0.055, uw + 0.6, 6,
                           loc=(0, 0, uz + uh * 0.48), rot=(0, math.pi / 2, 0), mat="wood_dark", parent=sail_piv)
                build_curved_sail(f"Canvas_{mname}_Hi", uw, uh, (0, 0.04, uz), sail_piv)
        else:
            # Classic gaff-rigged aft mizzen sail!
            sk.add_cyl("Mizzen_Boom", 0.08, 0.06, 3.8, 6, loc=(0, -1.8, -1.6), rot=(math.pi / 2, 0, 0), mat="wood_dark", parent=sail_piv)
            sk.add_cyl("Mizzen_Gaff", 0.07, 0.05, 3.4, 6, loc=(0, -1.5, 1.5), rot=(1.15, 0, 0), mat="wood_dark", parent=sail_piv)
            sk.add_extruded_poly("Canvas_Mizzen", [
                (0, -1.5), (-3.2, -1.5), (-2.8, 1.8), (0, 1.0)
            ], depth=0.05, loc=(0, -0.2, 0), rot=(math.pi / 2, 0, math.pi / 2), mat="sail_cream", parent=sail_piv)

        # Side shroud ladders (port & starboard!)
        for side in (-1, 1):
            sk.add_tube(f"Shroud_{mname}_{side}_a",
                        [(side * 2.35, my - 0.55, bz + 0.65), (side * 0.16, my, bz + mh * 0.68)],
                        radius=0.032, segs=5, mat="wood_deep", parent=root)
            sk.add_tube(f"Shroud_{mname}_{side}_b",
                        [(side * 2.35, my + 0.55, bz + 0.65), (side * 0.16, my, bz + mh * 0.68)],
                        radius=0.032, segs=5, mat="wood_deep", parent=root)

    # Inter-mast forestays
    sk.add_tube("Stay_Bow_Fore", [(0, 12.6, 4.5), (0, 4.6, 10.6)], radius=0.03, segs=5, mat="rope", parent=root)
    sk.add_tube("Stay_Fore_Main", [(0, 4.6, 9.2), (0, 0.2, 12.2)], radius=0.03, segs=5, mat="rope", parent=root)
    sk.add_tube("Stay_Main_Miz", [(0, 0.2, 10.5), (0, -4.4, 9.8)], radius=0.03, segs=5, mat="rope", parent=root)

    # Animated Flag Pennant at Mainmast Peak! (Color swappable in Three.js for F02!)
    flag_piv = sk.make_empty("Flag_Pennant", loc=(0, 0.2, 12.75), parent=root)
    sk.add_extruded_poly("Flag_Cloth", [
        (0.0, 0.0), (-1.9, 0.25), (-1.6, -0.18), (0.0, -0.42)
    ], depth=0.04, loc=(0, 0, 0), rot=(math.pi / 2, 0, math.pi / 2), mat="flag_red", parent=flag_piv)

    sk.export_glb("carybrl_ship_full.glb")
    return sk.render_preview(
        "b1_04_ship_full.png",
        cam_loc=(15.5, -13.0, 7.8),
        cam_target=(0.0, 0.5, 4.4),
        lens=36,
        bg_hex="#4EB2B8",
        key_energy=3.2,
    )


if __name__ == "__main__":
    p1 = build_cabin_interior()
    p2 = build_bow_deck()
    p3 = build_stern_deck()
    p4 = build_ship_full()
    print("BATCH 1 COMPLETE:", [p1, p2, p3, p4])
