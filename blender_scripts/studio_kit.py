"""
studio_kit.py — Shared Low-Poly Flat-Shaded Blender 4.2 Studio Library for SoarT: The Cursed Voyage.

Enforces ONE cohesive stylized maritime indie-game aesthetic across all 33 Forward Cycle assets:
  - Crisp Shade Flat faceted geometry with clean beveled silhouettes
  - Unified warm wood / antique brass / parchment / Thalori-cyan material palette
  - Consistent 1 unit = 1m scale, Front/Forward = +Y (becomes -Z forward in Three.js via export_yup=True)
  - Named animated pivot Empties preserved in exported .glb files
  - Fast headless Cycles preview & contact-sheet builder so every asset is visually inspected!
"""

import os
import math
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

MODELS_DIR = "/var/www/html/soart/assets/models"
PREVIEW_DIR = "/home/mphatic/.gemini/antigravity/brain/1e68ae10-b683-4a2e-927f-322d64c416f3/scratch/blender_previews"
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)


def srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_rgba(h, alpha=1.0):
    h = h.lstrip("#")
    r = int(h[0:2], 16) / 255.0
    g = int(h[2:4], 16) / 255.0
    b = int(h[4:6], 16) / 255.0
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), alpha)


# Canonical Locked SoarT Low-Poly Palette
PALETTE = {
    "wood_deck":       ("#B68A5B", 0.86, 0.0, None, 0.0),
    "wood_deck_alt":   ("#C69B6C", 0.86, 0.0, None, 0.0),
    "wood_oak":        ("#8F623B", 0.85, 0.0, None, 0.0),
    "wood_dark":       ("#5F3F26", 0.86, 0.0, None, 0.0),
    "wood_deep":       ("#422A19", 0.88, 0.0, None, 0.0),
    "wood_weathered":  ("#7E766C", 0.90, 0.0, None, 0.0),
    "brass":           ("#CFA246", 0.34, 0.72, None, 0.0),
    "brass_dark":      ("#846229", 0.45, 0.62, None, 0.0),
    "iron":            ("#303640", 0.50, 0.65, None, 0.0),
    "steel_blade":     ("#C0CCD8", 0.25, 0.86, None, 0.0),
    "rope":            ("#CCB280", 0.94, 0.0, None, 0.0),
    "sail_cream":      ("#EAE0C8", 0.88, 0.0, None, 0.0),
    "sail_patch":      ("#D2BE9B", 0.90, 0.0, None, 0.0),
    "lantern_glow":    ("#FFE88A", 0.20, 0.0, "#FFE47A", 3.6),
    "lantern_core":    ("#FFF8D4", 0.10, 0.0, "#FFF6C2", 6.5),
    "glass_clear":     ("#C5E2EA", 0.16, 0.05, None, 0.0),
    "orb_cyan":        ("#5CEBEB", 0.18, 0.0, "#4CE8E8", 2.8),
    "orb_amber":       ("#F7BC4A", 0.18, 0.0, "#F5B841", 2.8),
    "orb_white":       ("#E8F5FA", 0.20, 0.0, "#DFF2FA", 2.2),
    "orb_crimson":     ("#DF3C4C", 0.22, 0.0, "#DC3545", 2.4),
    "leather_diary":   ("#623D2B", 0.82, 0.0, None, 0.0),
    "paper_page":      ("#EFE2C6", 0.92, 0.0, None, 0.0),
    "paper_aged":      ("#D4BE91", 0.94, 0.0, None, 0.0),
    "vinyl_black":     ("#1A1C22", 0.28, 0.08, None, 0.0),
    "skin_captain":    ("#CE9776", 0.82, 0.0, None, 0.0),
    "beard_grey":      ("#686460", 0.92, 0.0, None, 0.0),
    "beanie_grey":     ("#4A5D6A", 0.92, 0.0, None, 0.0),
    "coat_captain":    ("#394E5A", 0.86, 0.0, None, 0.0),
    "scarf_tan":       ("#7E705D", 0.92, 0.0, None, 0.0),
    "boots_dark":      ("#2C2420", 0.80, 0.0, None, 0.0),
    "skin_vc_human":   ("#B8815C", 0.82, 0.0, None, 0.0),
    "vest_brown":      ("#6D4D36", 0.88, 0.0, None, 0.0),
    "shirt_grey":      ("#5C656E", 0.90, 0.0, None, 0.0),
    "cloth_linen":     ("#CFC4AE", 0.90, 0.0, None, 0.0),
    "leather_belt":    ("#3D2516", 0.72, 0.05, None, 0.0),
    "rug_crimson":     ("#7E2B2B", 0.94, 0.0, None, 0.0),
    "rug_gold":        ("#C69A42", 0.90, 0.0, None, 0.0),
    "thalori_skin":    ("#2B4162", 0.58, 0.14, None, 0.0),
    "thalori_tunic":   ("#182738", 0.84, 0.04, None, 0.0),
    "thalori_dreads":  ("#121826", 0.82, 0.0, None, 0.0),
    "thalori_glow":    ("#5EF2FF", 0.15, 0.0, "#50EDFF", 4.5),
    "wg_white":        ("#F2F4F8", 0.72, 0.02, None, 0.0),
    "wg_navy":         ("#1B3152", 0.80, 0.05, None, 0.0),
    "wg_gold":         ("#E4B848", 0.30, 0.78, None, 0.0),
    "stone_white":     ("#E6DFD0", 0.88, 0.0, None, 0.0),
    "stone_grey":      ("#707882", 0.90, 0.0, None, 0.0),
    "stone_dark":      ("#2D343E", 0.88, 0.0, None, 0.0),
    "stone_moss":      ("#4C604B", 0.90, 0.0, None, 0.0),
    "sand":            ("#DCC292", 0.94, 0.0, None, 0.0),
    "earth_dark":      ("#3C2E24", 0.96, 0.0, None, 0.0),
    "foliage_green":   ("#406F39", 0.88, 0.0, None, 0.0),
    "foliage_dark":    ("#2B4D2B", 0.90, 0.0, None, 0.0),
    "foliage_pale":    ("#9EA8AC", 0.88, 0.0, None, 0.0),
    "roof_terracotta": ("#BC5D3C", 0.86, 0.0, None, 0.0),
    "flower_pale":     ("#E6ECF0", 0.85, 0.0, None, 0.0),
    "wax_red":         ("#A2242E", 0.45, 0.0, None, 0.0),
    "flag_red":        ("#9E342E", 0.88, 0.0, None, 0.0),
    "flag_blue":       ("#2A5E8A", 0.88, 0.0, None, 0.0),
    "scarf_blue":      ("#366796", 0.90, 0.0, None, 0.0),
    "gull_white":      ("#F4F6F9", 0.82, 0.0, None, 0.0),
    "gull_tip":        ("#38404B", 0.84, 0.0, None, 0.0),
    "beak_gold":       ("#E89E2D", 0.72, 0.0, None, 0.0),
    "water_bright":    ("#2FB6B8", 0.32, 0.05, None, 0.0),
    "fire_glow":       ("#FF9A3C", 0.15, 0.0, "#FF8C2A", 5.0),
}

_MAT_CACHE = {}


def reset_scene():
    """Completely clear Blender scene & material cache for a fresh asset build."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _MAT_CACHE.clear()


def get_mat(name, alpha=1.0):
    key = (name, round(alpha, 2))
    if key in _MAT_CACHE and _MAT_CACHE[key].name in bpy.data.materials:
        return _MAT_CACHE[key]
    spec = PALETTE.get(name, ("#CCCCCC", 0.8, 0.0, None, 0.0))
    col_hex, rough, metal, em_hex, em_str = spec
    mat = bpy.data.materials.new(name=f"M_{name}" if alpha >= 0.99 else f"M_{name}_a{int(alpha*100)}")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba(col_hex, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if alpha < 0.99:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "OPAQUE"
    if em_hex and em_str > 0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = hex_rgba(em_hex, 1.0)
            bsdf.inputs["Emission Strength"].default_value = em_str
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = hex_rgba(em_hex, 1.0)
    _MAT_CACHE[key] = mat
    return mat


def make_empty(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = "PLAIN_AXES"
    obj.empty_display_size = 0.2
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    bpy.context.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def _finish_mesh(name, bm, mat_name="wood_oak", loc=(0, 0, 0), rot=(0, 0, 0),
                 scale=(1, 1, 1), parent=None, bevel=0.0, alpha=1.0):
    if bevel > 0.0 and len(bm.edges) > 0:
        try:
            bmesh.ops.bevel(
                bm, geom=list(bm.edges), offset=bevel, offset_type="OFFSET",
                segments=1, profile=0.5, affect="EDGES", clamp_overlap=True
            )
        except Exception:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = False
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.scale = Vector(scale)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(get_mat(mat_name, alpha=alpha))
    if parent:
        obj.parent = parent
    return obj


def add_box(name, size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0),
            mat="wood_oak", parent=None, bevel=0.0, alpha=1.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    return _finish_mesh(name, bm, mat, loc, rot, (1, 1, 1), parent, bevel, alpha)


def add_tapered_box(name, bot=(1, 1), top=(0.7, 0.7), height=1.0, loc=(0, 0, 0),
                    rot=(0, 0, 0), mat="wood_oak", parent=None, bevel=0.0, alpha=1.0):
    """Creates a clean frustum/tapered beam centered on XY with Z in [-height/2, +height/2]."""
    bm = bmesh.new()
    bx, by = bot[0] * 0.5, bot[1] * 0.5
    tx, ty = top[0] * 0.5, top[1] * 0.5
    hz = height * 0.5
    v = [
        bm.verts.new((-bx, -by, -hz)), bm.verts.new((bx, -by, -hz)),
        bm.verts.new((bx, by, -hz)),   bm.verts.new((-bx, by, -hz)),
        bm.verts.new((-tx, -ty, hz)),  bm.verts.new((tx, -ty, hz)),
        bm.verts.new((tx, ty, hz)),    bm.verts.new((-tx, ty, hz)),
    ]
    bm.faces.new((v[0], v[3], v[2], v[1]))
    bm.faces.new((v[4], v[5], v[6], v[7]))
    bm.faces.new((v[0], v[1], v[5], v[4]))
    bm.faces.new((v[1], v[2], v[6], v[5]))
    bm.faces.new((v[2], v[3], v[7], v[6]))
    bm.faces.new((v[3], v[0], v[4], v[7]))
    return _finish_mesh(name, bm, mat, loc, rot, (1, 1, 1), parent, bevel, alpha)


def add_cyl(name, r1=0.5, r2=0.5, depth=1.0, segs=8, loc=(0, 0, 0), rot=(0, 0, 0),
            mat="wood_oak", parent=None, cap_ends=True, bevel=0.0, alpha=1.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=cap_ends, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth
    )
    return _finish_mesh(name, bm, mat, loc, rot, (1, 1, 1), parent, bevel, alpha)


def add_ico(name, radius=0.5, subdiv=1, loc=(0, 0, 0), rot=(0, 0, 0),
            scale=(1, 1, 1), mat="orb_cyan", parent=None, alpha=1.0, jitter=0.0, seed=1):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    if jitter > 0:
        import random
        rng = random.Random(seed)
        for v in bm.verts:
            f = 1.0 + rng.uniform(-jitter, jitter)
            v.co *= f
    return _finish_mesh(name, bm, mat, loc, rot, scale, parent, 0.0, alpha)


def add_lathe(name, profile, segs=10, loc=(0, 0, 0), rot=(0, 0, 0),
              mat="brass", parent=None, cap_bot=True, cap_top=True, alpha=1.0):
    """Revolve [(r, z), ...] profile around Z axis to build crisp low-poly vases, horns, lanterns, capstans."""
    bm = bmesh.new()
    rings = []
    for (r, z) in profile:
        if r <= 1e-5:
            rings.append([bm.verts.new((0.0, 0.0, z))])
        else:
            ring = []
            for s in range(segs):
                a = (2.0 * math.pi * s) / segs
                ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
            rings.append(ring)
    for i in range(len(rings) - 1):
        rA, rB = rings[i], rings[i + 1]
        if len(rA) == 1 and len(rB) > 1:
            for s in range(segs):
                bm.faces.new((rA[0], rB[(s + 1) % segs], rB[s]))
        elif len(rA) > 1 and len(rB) == 1:
            for s in range(segs):
                bm.faces.new((rA[s], rA[(s + 1) % segs], rB[0]))
        elif len(rA) > 1 and len(rB) > 1:
            for s in range(segs):
                ns = (s + 1) % segs
                bm.faces.new((rA[s], rA[ns], rB[ns], rB[s]))
    if cap_bot and len(rings[0]) > 2:
        bm.faces.new(list(reversed(rings[0])))
    if cap_top and len(rings[-1]) > 2:
        bm.faces.new(rings[-1])
    return _finish_mesh(name, bm, mat, loc, rot, (1, 1, 1), parent, 0.0, alpha)


def add_tube(name, points, radius=0.04, segs=6, mat="rope", parent=None,
             r_end=None, cap=True, alpha=1.0):
    """Sweep a crisp low-poly polygonal tube along a 3D polyline [(x,y,z), ...]."""
    bm = bmesh.new()
    pts = [Vector(p) for p in points]
    n = len(pts)
    if n < 2:
        return None
    r_e = radius if r_end is None else r_end
    rings = []
    for i, p in enumerate(pts):
        t = i / max(1, n - 1)
        rad = radius * (1 - t) + r_e * t
        if i == 0:
            tang = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            tang = (pts[-1] - pts[-2]).normalized()
        else:
            tang = (pts[i + 1] - pts[i - 1]).normalized()
        ref = Vector((0, 0, 1)) if abs(tang.z) < 0.92 else Vector((1, 0, 0))
        u = tang.cross(ref).normalized()
        v = tang.cross(u).normalized()
        ring = []
        for s in range(segs):
            a = (2.0 * math.pi * s) / segs
            offset = (u * math.cos(a) + v * math.sin(a)) * rad
            ring.append(bm.verts.new(p + offset))
        rings.append(ring)
    for i in range(n - 1):
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new((rings[i][s], rings[i][ns], rings[i + 1][ns], rings[i + 1][s]))
    if cap:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    return _finish_mesh(name, bm, mat, (0, 0, 0), (0, 0, 0), (1, 1, 1), parent, 0.0, alpha)


def add_extruded_poly(name, pts_2d, depth=0.1, loc=(0, 0, 0), rot=(0, 0, 0),
                      mat="wood_oak", parent=None, bevel=0.0, alpha=1.0):
    """Extrude a 2D polygon [(x,y), ...] centered along Z in [-depth/2, +depth/2]."""
    bm = bmesh.new()
    hz = depth * 0.5
    bot = [bm.verts.new((x, y, -hz)) for (x, y) in pts_2d]
    top = [bm.verts.new((x, y, hz)) for (x, y) in pts_2d]
    n = len(pts_2d)
    bm.faces.new(list(reversed(bot)))
    bm.faces.new(top)
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new((bot[i], bot[ni], top[ni], top[i]))
    return _finish_mesh(name, bm, mat, loc, rot, (1, 1, 1), parent, bevel, alpha)


def add_3d_text(name, text_str, size=0.14, extrude=0.018, loc=(0, 0, 0),
                rot=(0, 0, 0), mat="brass", parent=None, align_x="CENTER"):
    """Create crisp low-poly 3D beveled signage like 'CARYBRL'."""
    curve = bpy.data.curves.new(name=f"{name}_curve", type="FONT")
    curve.body = text_str
    curve.size = size
    curve.extrude = extrude
    curve.resolution_u = 2
    curve.align_x = align_x
    curve.align_y = "CENTER"
    obj = bpy.data.objects.new(name, curve)
    obj.location = Vector(loc)
    obj.rotation_euler = Euler(rot, "XYZ")
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.view_layer.objects.active
    for p in obj.data.polygons:
        p.use_smooth = False
    obj.data.materials.clear()
    obj.data.materials.append(get_mat(mat))
    obj.select_set(False)
    if parent:
        obj.parent = parent
    return obj


def build_lantern_assembly(name, loc=(0, 0, 0), scale=1.0, parent=None, with_chain=True):
    """Reusable stylized faceted brass ship lantern (pivot at top hook/ring if with_chain=True)."""
    root = make_empty(name, loc=loc, parent=parent)
    z0 = 0.0
    if with_chain:
        # Hanging chain + top hook
        add_cyl(f"{name}_Hook", 0.022*scale, 0.022*scale, 0.16*scale, 6,
                loc=(0, 0, -0.08*scale), mat="brass_dark", parent=root)
        add_cyl(f"{name}_Ring", 0.045*scale, 0.045*scale, 0.018*scale, 8,
                loc=(0, 0, -0.17*scale), rot=(math.pi/2, 0, 0), mat="brass", parent=root)
        z0 = -0.22 * scale
    else:
        # Sitting desk lantern (origin at base Z=0)
        z0 = 0.36 * scale

    # Top dome cap + chimney
    add_lathe(f"{name}_Cap", [
        (0.02*scale, z0 + 0.04*scale),
        (0.055*scale, z0 + 0.02*scale),
        (0.125*scale, z0 - 0.04*scale),
        (0.14*scale, z0 - 0.065*scale),
        (0.105*scale, z0 - 0.065*scale),
    ], segs=6, mat="brass_dark", parent=root)

    # Glowing glass housing (6-sided faceted amber lantern!)
    add_cyl(f"{name}_Glass", 0.085*scale, 0.102*scale, 0.21*scale, 6,
            loc=(0, 0, z0 - 0.17*scale), mat="lantern_glow", parent=root)
    add_ico(f"{name}_Core", 0.042*scale, 1, loc=(0, 0, z0 - 0.175*scale),
            scale=(1, 1, 1.35), mat="lantern_core", parent=root)

    # 4 protective corner brass struts
    for i in range(4):
        a = (i * math.pi * 0.5) + math.pi * 0.25
        add_cyl(f"{name}_Strut{i}", 0.010*scale, 0.010*scale, 0.22*scale, 5,
                loc=(math.cos(a)*0.108*scale, math.sin(a)*0.108*scale, z0 - 0.17*scale),
                mat="brass_dark", parent=root)

    # Base reservoir + pedestal foot
    add_lathe(f"{name}_Base", [
        (0.115*scale, z0 - 0.275*scale),
        (0.13*scale,  z0 - 0.295*scale),
        (0.12*scale,  z0 - 0.34*scale),
        (0.135*scale, z0 - 0.36*scale),
    ], segs=6, mat="brass", parent=root)

    # Bail handle for desk lantern
    if not with_chain:
        bail_pts = [
            (math.cos(a)*0.145*scale, 0, z0 - 0.18*scale + math.sin(a)*0.27*scale)
            for a in [math.pi * (i / 8.0) for i in range(9)]
        ]
        add_tube(f"{name}_Bail", bail_pts, radius=0.008*scale, segs=5, mat="brass_dark", parent=root)

    return root


def export_glb(filename):
    """Force crisp flat shading on all meshes and export clean binary GLB to MODELS_DIR."""
    out_path = os.path.join(MODELS_DIR, filename)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.data.objects:
        if obj.type in ("MESH", "EMPTY"):
            obj.select_set(True)
            if obj.type == "MESH" and obj.data:
                for p in obj.data.polygons:
                    p.use_smooth = False
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_normals=True,
    )
    size_kb = os.path.getsize(out_path) / 1024.0
    tris = sum(
        sum(max(1, len(p.vertices) - 2) for p in o.data.polygons)
        for o in bpy.data.objects if o.type == "MESH"
    )
    print(f"[EXPORT] {filename}: {size_kb:.1f} KB, {tris} tris")
    return out_path, size_kb, tris


def render_preview(preview_name, cam_loc, cam_target=(0, 0, 0), lens=36,
                   res=(640, 400), bg_hex="#1D364B", key_energy=3.2,
                   interior_lights=None, samples=16):
    """Render a crisp flat-shaded Cycles studio preview of the current scene."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 3
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 1
    scene.render.resolution_x = res[0]
    scene.render.resolution_y = res[1]
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "Standard"

    # Clean sky/studio background
    world = bpy.data.worlds.new("PrevWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = hex_rgba(bg_hex)
        bg.inputs["Strength"].default_value = 0.72

    tmp_objs = []

    # Camera
    cam_data = bpy.data.cameras.new("PrevCam")
    cam_data.lens = lens
    cam_data.clip_end = 500.0
    cam = bpy.data.objects.new("PrevCam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = Vector(cam_loc)
    direction = Vector(cam_target) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    tmp_objs.append(cam)

    # Warm sun key + cool sky rim
    sun_d = bpy.data.lights.new("SunKey", type="SUN")
    sun_d.energy = key_energy
    sun_d.color = (1.0, 0.93, 0.80)
    sun = bpy.data.objects.new("SunKey", sun_d)
    sun.rotation_euler = Euler((math.radians(48), math.radians(15), math.radians(-38)), "XYZ")
    scene.collection.objects.link(sun)
    tmp_objs.append(sun)

    rim_d = bpy.data.lights.new("SkyFill", type="SUN")
    rim_d.energy = 1.15
    rim_d.color = (0.72, 0.88, 1.0)
    rim = bpy.data.objects.new("SkyFill", rim_d)
    rim.rotation_euler = Euler((math.radians(65), 0, math.radians(135)), "XYZ")
    scene.collection.objects.link(rim)
    tmp_objs.append(rim)

    if interior_lights:
        for idx, (lpos, energy, col) in enumerate(interior_lights):
            pl_d = bpy.data.lights.new(f"Pt{idx}", type="POINT")
            pl_d.energy = energy
            pl_d.color = col
            pl_d.shadow_soft_size = 0.25
            pl = bpy.data.objects.new(f"Pt{idx}", pl_d)
            pl.location = Vector(lpos)
            scene.collection.objects.link(pl)
            tmp_objs.append(pl)

    out_png = os.path.join(PREVIEW_DIR, preview_name)
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)

    # Cleanup temp camera & lights
    for o in tmp_objs:
        bpy.data.objects.remove(o, do_unlink=True)
    return out_png
