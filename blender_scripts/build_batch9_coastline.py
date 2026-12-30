"""
build_batch9_coastline.py — Seamless Modular Continuous Low-Poly Shoreline Terrain for SoarT!

Transforms the Forward Journey background from lonely dotted islands into a sweeping, continuous
coastal ring (with rhythmic coastal cliffs, golden beaches, natural sea arches, terraced villages,
coastal cypress/palm groves, and distant layered mountain silhouettes — plus natural open-sea straits!).

Builds and exports 4 seamless terrain tiles (each ~68m long along Y -> Z in Three.js, tagged cleanly
with material names `M_CoastCliff`, `M_CoastBeach`, `M_CoastFoliage`, `M_CoastVillage` so Three.js
smoothly re-grades them from Zone 1 sunlit Mediterranean -> Zone 2 emerald fog -> Zone 3 dark volcanic
-> Zone 4 pale silver ghost shores!):
  43. coast_cliff_bay.glb         (Sweeping stepped cliff ridge + sandy cove + cliffside village terrace + cypresses)
  44. coast_beach_terrace.glb     (Wide golden beach crescent + rolling coastal hills + palm/pine grove + stone pier wall)
  45. coast_headland_arch.glb     (Dramatic rocky headland jutting toward the ship + carved natural sea arch + sea stacks)
  46. coast_distant_mountains.glb (Grand distant low-poly highland mountain ridge rising behind the shore into horizon fog)
"""

import os
import sys
import math
import random
import bpy
import bmesh
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk


def _build_coast_strip(name, length_y=72.0, width_x=44.0, nx=14, ny=20,
                       profile_fn=None, cliff_mat="stone_grey", beach_mat="sand",
                       grass_mat="foliage_green", seed=10):
    """
    Generates a crisp flat-shaded continuous coastal terrain mesh extending from Y=-L/2..+L/2
    and X=0 (seaward edge dipping smoothly below water z=-3.5) to X=+width_x (inland highland).
    Assigns beach / cliff / hilltop foliage materials cleanly by height & slope!
    """
    rng = random.Random(seed)
    bm = bmesh.new()
    grid = []
    for iy in range(ny + 1):
        fy = iy / ny  # 0..1
        y = (fy - 0.5) * length_y
        # Taper ends cleanly to match neighboring tiles seamlessly at fy=0 and fy=1!
        end_fade = math.sin(fy * math.pi)
        row = []
        for ix in range(nx + 1):
            fx = ix / nx  # 0 (seaward) .. 1 (inland)
            x = fx * width_x
            if profile_fn:
                z = profile_fn(fx, fy, end_fade)
            else:
                z = -3.2 + (fx ** 0.72) * 18.0
            # Subtle organic low-poly rock faceting (zero noise at tile seams iy==0 or iy==ny!)
            if 0 < iy < ny and fx > 0.05:
                z += rng.uniform(-0.85, 0.85) * (0.4 + 0.6 * fx)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)

    m_beach = sk.get_mat(beach_mat)
    m_cliff = sk.get_mat(cliff_mat)
    m_grass = sk.get_mat(grass_mat)

    for iy in range(ny):
        for ix in range(nx):
            v00, v10 = grid[iy][ix], grid[iy][ix + 1]
            v11, v01 = grid[iy + 1][ix + 1], grid[iy + 1][ix]
            # Split into crisp diagonal triangles for authentic faceted low-poly terrain!
            tris = [(v00, v10, v11), (v00, v11, v01)] if (ix + iy) % 2 == 0 else [(v00, v10, v01), (v10, v11, v01)]
            for tri in tris:
                f = bm.faces.new(tri)
                f.smooth = False
                avg_z = (tri[0].co.z + tri[1].co.z + tri[2].co.z) / 3.0
                nz = f.normal.z
                if avg_z < 2.2:
                    f.material_index = 0  # Beach / Sand shoreline
                elif avg_z > 6.5 and nz > 0.72:
                    f.material_index = 2  # Hilltop coastal greenery
                else:
                    f.material_index = 1  # Stepped cliff rock

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(m_beach)
    obj.data.materials.append(m_cliff)
    obj.data.materials.append(m_grass)
    return obj


def _add_coastal_tree(parent, loc, scale=1.0, idx=0, mat_crown="foliage_green"):
    sk.add_cyl(f"CTreeT_{idx}", 0.22*scale, 0.12*scale, 1.8*scale, 5,
               loc=(loc[0], loc[1], loc[2] + 0.85*scale), mat="wood_dark", parent=parent)
    sk.add_ico(f"CTreeC_{idx}", 1.35*scale, 1,
               loc=(loc[0], loc[1], loc[2] + 2.35*scale), scale=(0.95, 0.95, 1.35), mat=mat_crown, parent=parent)


def _add_cliff_house(parent, loc, yaw=0.0, scale=1.0, idx=0):
    h = sk.make_empty(f"CliffHouse_{idx}", loc=loc, rot=(0, 0, yaw), parent=parent)
    sk.add_box(f"CH_Body_{idx}", (2.4*scale, 2.0*scale, 1.9*scale), loc=(0, 0, 0.95*scale), mat="stone_white", parent=h, bevel=0.05)
    sk.add_tapered_box(f"CH_Roof_{idx}", (2.7*scale, 2.3*scale), (0.3*scale, 2.1*scale), 1.0*scale,
                       loc=(0, 0, 2.35*scale), mat="roof_terracotta", parent=h)
    sk.add_box(f"CH_Win_{idx}", (0.12*scale, 0.48*scale, 0.52*scale), loc=(-1.22*scale, 0, 1.05*scale), mat="lantern_glow", parent=h)


def build_coast_cliff_bay():
    sk.reset_scene()
    root = sk.make_empty("Coast_CliffBay_Root")

    def prof(fx, fy, end_fade):
        # Gentle sweeping bay cove curving inland in the middle & stepping up into dramatic cliffs!
        cove = math.sin(fy * math.pi) * 0.14
        sx = max(0.0, fx - cove)
        if sx < 0.08:
            return -3.2 + (sx / 0.08) * 3.8
        if sx < 0.22:
            return 0.6 + ((sx - 0.08) / 0.14) * 3.0
        # Stepped cliff face + terraced highland plateau
        return 3.6 + ((sx - 0.22) / 0.78) * (15.5 + 4.5 * end_fade)

    terr = _build_coast_strip("CliffBay_Terrain", length_y=74.0, width_x=48.0, profile_fn=prof, seed=101)
    terr.parent = root

    # Coastal cliff village cluster (tagged Village_Props so Zone 4 hides warm glowing houses easily!)
    vgrp = sk.make_empty("Coast_Village_Props", parent=root)
    for idx, (hx, hy, hz, yaw, sc) in enumerate([
        (16.5, -14.0, 7.2, 0.2, 1.15), (19.0, -9.5, 8.6, -0.15, 1.05),
        (17.5,  10.5, 7.6, 0.3, 1.10), (22.0, 15.0, 9.8, -0.25, 1.20),
    ]):
        _add_cliff_house(vgrp, (hx, hy, hz), yaw, sc, idx)

    # Coastal cypress & pine groves crowning the cliffs!
    fgrp = sk.make_empty("Coast_Foliage_Props", parent=root)
    for idx, (tx, ty, tz, sc) in enumerate([
        (14.5, -22.0, 6.4, 1.4), (21.5, -18.5, 9.8, 1.6), (18.0, -3.5, 8.2, 1.5),
        (24.0,  2.5, 11.4, 1.7), (15.5, 18.0, 6.8, 1.4), (22.5, 24.0, 10.2, 1.6),
    ]):
        _add_coastal_tree(fgrp, (tx, ty, tz), sc, idx)

    # Seaward rocky shoals & boulders breaking the waterline naturally
    for idx, (rx, ry, sc) in enumerate([(4.2, -24.0, 2.2), (6.5, 21.0, 2.6), (3.2, -8.5, 1.6)]):
        sk.add_ico(f"ShoalRock_{idx}", sc, 1, loc=(rx, ry, 0.3), scale=(1.3, 1.6, 0.7), mat="stone_grey", parent=root, jitter=0.18, seed=110+idx)

    sk.export_glb("coast_cliff_bay.glb")
    return sk.render_preview("b9_01_cliff_bay.png", cam_loc=(-38, -28, 16), cam_target=(14, 0, 6), lens=34, bg_hex="#56B5C2")


def build_coast_beach_terrace():
    sk.reset_scene()
    root = sk.make_empty("Coast_BeachTerrace_Root")

    def prof(fx, fy, end_fade):
        # Wide warm golden sandy shore rolling gradually into verdant coastal hills!
        wave_edge = math.sin(fy * math.pi * 2.0) * 0.05
        sx = max(0.0, fx - wave_edge)
        if sx < 0.25:
            return -2.8 + (sx / 0.25) * 4.4
        return 1.6 + ((sx - 0.25) / 0.75) ** 1.15 * (14.5 + 3.5 * end_fade)

    terr = _build_coast_strip("BeachTerrace_Terrain", length_y=74.0, width_x=48.0, profile_fn=prof, seed=202)
    terr.parent = root

    # Stone waterfront breakwater & wooden beach boathouse!
    vgrp = sk.make_empty("Coast_Village_Props", parent=root)
    sk.add_box("Beach_QuayWall", (5.5, 12.0, 2.6), loc=(7.5, -4.0, 1.1), mat="stone_white", parent=vgrp, bevel=0.08)
    _add_cliff_house(vgrp, (14.5, -5.0, 3.2), 0.12, 1.25, 0)
    _add_cliff_house(vgrp, (17.2,  1.2, 4.4), -0.18, 1.05, 1)

    fgrp = sk.make_empty("Coast_Foliage_Props", parent=root)
    for idx, (tx, ty, tz, sc) in enumerate([
        (13.0, -24.0, 2.6, 1.5), (16.0, -16.0, 4.0, 1.7), (22.0, -10.0, 6.8, 1.8),
        (14.0,  11.0, 3.0, 1.5), (20.5,  17.5, 6.2, 1.7), (15.5,  25.0, 3.6, 1.5),
    ]):
        _add_coastal_tree(fgrp, (tx, ty, tz), sc, idx)

    sk.export_glb("coast_beach_terrace.glb")
    return sk.render_preview("b9_02_beach_terrace.png", cam_loc=(-38, -28, 16), cam_target=(14, 0, 5), lens=34, bg_hex="#56B5C2")


def build_coast_headland_arch():
    """Dramatic rocky headland jutting toward the sailing lane with a carved low-poly Sea Arch!"""
    sk.reset_scene()
    root = sk.make_empty("Coast_HeadlandArch_Root")

    def prof(fx, fy, end_fade):
        # Promontory pushing closer to the ship in the middle of the tile!
        jut = math.sin(fy * math.pi) * 0.12
        sx = min(1.0, fx + jut)
        if sx < 0.10:
            return -3.4 + (sx / 0.10) * 4.5
        return 1.1 + ((sx - 0.10) / 0.90) * (18.5 + 5.0 * end_fade)

    terr = _build_coast_strip("Headland_Terrain", length_y=74.0, width_x=48.0, profile_fn=prof, seed=303)
    terr.parent = root

    # Dramatic Natural Coastal Sea Arch jutting straight out into the waves (`X = -10..+6`)!
    arch_pts = [
        (6.0, 0.0, -2.0), (4.5, 0.0, 5.5), (0.0, 0.0, 9.2),
        (-5.5, 0.0, 8.8), (-9.2, 0.0, 4.8), (-10.2, 0.0, -2.5)
    ]
    sk.add_tube("Natural_SeaArch", arch_pts, radius=2.6, r_end=2.2, segs=6, mat="stone_grey", parent=root)
    # Tall dramatic coastal sea stacks flanking the headland!
    sk.add_tapered_box("SeaStack_1", (5.2, 4.6), (1.8, 1.6), 11.5, loc=(-6.5, -18.0, 4.2), rot=(0.06, -0.08, 0.2), mat="stone_grey", parent=root, bevel=0.18)
    sk.add_tapered_box("SeaStack_2", (4.2, 3.8), (1.4, 1.2), 8.2, loc=(-4.0,  19.0, 2.8), rot=(-0.05, 0.09, -0.3), mat="stone_grey", parent=root, bevel=0.15)

    fgrp = sk.make_empty("Coast_Foliage_Props", parent=root)
    for idx, (tx, ty, tz, sc) in enumerate([
        (-1.5, 0.0, 10.6, 1.3), (12.0, -14.0, 8.8, 1.6), (16.0, 12.0, 10.5, 1.7), (20.0, -2.0, 13.0, 1.8)
    ]):
        _add_coastal_tree(fgrp, (tx, ty, tz), sc, idx)

    sk.export_glb("coast_headland_arch.glb")
    return sk.render_preview("b9_03_headland_arch.png", cam_loc=(-42, -28, 16), cam_target=(4, 0, 7), lens=34, bg_hex="#56B5C2")


def build_distant_mountains():
    """Grand atmospheric low-poly highland mountain ridge rising behind the shoreline cliffs!"""
    sk.reset_scene()
    root = sk.make_empty("Coast_DistantMountains_Root")

    # 5 overlapping faceted mountain peaks spanning 120m along Y!
    peaks = [
        (0.0, -44.0, 22.0, 16.0, 28.0),
        (6.0, -18.0, 26.0, 19.0, 42.0),
        (-4.0, 10.0, 24.0, 18.0, 34.0),
        (8.0,  36.0, 28.0, 20.0, 46.0),
        (2.0,  58.0, 20.0, 15.0, 26.0),
    ]
    for idx, (px, py, rx, ry, h) in enumerate(peaks):
        sk.add_cyl(f"MtnPeak_{idx}", max(rx, ry), 1.8, h, 7,
                   loc=(px, py, h * 0.44 - 2.0), rot=(0, 0, idx * 0.7), mat="stone_grey", parent=root)
        # Soft sunlit ridge crest cap on taller peaks!
        if h > 35:
            sk.add_cyl(f"MtnCap_{idx}", 8.5, 1.6, h * 0.28, 7,
                       loc=(px, py, h * 0.78 - 2.0), rot=(0, 0, idx * 0.7), mat="stone_white", parent=root)

    sk.export_glb("coast_distant_mountains.glb")
    return sk.render_preview("b9_04_mountains.png", cam_loc=(-95, -45, 28), cam_target=(0, 5, 14), lens=36, bg_hex="#56B5C2")


if __name__ == "__main__":
    ps = [
        build_coast_cliff_bay(),
        build_coast_beach_terrace(),
        build_coast_headland_arch(),
        build_distant_mountains(),
    ]
    print("BATCH 9 COASTLINE TERRAIN COMPLETE:", ps)
