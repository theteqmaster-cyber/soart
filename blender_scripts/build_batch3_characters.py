"""
build_batch3_characters.py — Serious-Adventure Stylized Low-Poly Articulated Characters & Wildlife for SoarT.

Upgraded anatomical silhouette rig (zero floating action-figure gaps, sloped shoulders/trapezius,
sculpted cranium/jaw/brow faces, natural relaxed maritime posture, layered weathered attire)
while preserving 100% of canonical Three.js named animation pivots (Torso, Head, Arm_L/R,
Forearm_L/R, Leg_L/R, Wing_L/R, Eyelid_Top/Bot, Pupil_Pivot).

Builds and exports:
 12. char_captain.glb                 (Snug watch-cap, integrated full beard, draped scarf, split greatcoat, cross-belt)
 13. char_vice_captain_human.glb      (Weathered open vest, layered linen shirt, rolled sleeves, swept hair, hip gear)
 14. char_vice_captain_thalori.glb    (Sculpted ocean-indigo physique, cascading locs, shoulder mantle, fine cyan runes)
 15. char_sailor_npc.glb              (Expressive sailor with draped wool scarf, tunic, cap & belt pouch)
 16. char_wg_soldier_and_admiral.glb  (Broad double-breasted WG Marine + towering multi-fold caped White Admiral)
 17. wildlife_seagull.glb             (Articulated Wing_L / Wing_R low-poly seagull)
 18a. creature_siren_and_leviathan.glb (Singing Sea Creature silhouette + colossal Leviathan dorsal shadow)
 18b. creature_abyssal_eye.glb        (Colossal lidded Eye Beneath the Hull)
"""

import os
import sys
import math
import bmesh
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk


def _add_loft(name, rings, segs=8, mat="wood_oak", loc=(0, 0, 0), rot=(0, 0, 0),
              parent=None, cap_bot=True, cap_top=True, alpha=1.0):
    """
    Loft an anatomical multi-ring cross-section:
      rings = [(rx, ry, cx, cy, z), ...]
    Creates crisp stylized flat-shaded organic forms (torsos, heads, limbs, coats, cloaks)
    with ZERO robotic rectangular boxes!
    """
    bm = bmesh.new()
    v_rings = []
    for (rx, ry, cx, cy, z) in rings:
        if rx <= 1e-5 and ry <= 1e-5:
            v_rings.append([bm.verts.new((cx, cy, z))])
        else:
            ring = []
            for k in range(segs):
                a = (2.0 * math.pi * k) / segs + (math.pi / segs)
                ring.append(bm.verts.new((cx + math.cos(a) * rx, cy + math.sin(a) * ry, z)))
            v_rings.append(ring)

    for i in range(len(v_rings) - 1):
        rA, rB = v_rings[i], v_rings[i + 1]
        if len(rA) == 1 and len(rB) > 1:
            for k in range(segs):
                bm.faces.new((rA[0], rB[(k + 1) % segs], rB[k]))
        elif len(rA) > 1 and len(rB) == 1:
            for k in range(segs):
                bm.faces.new((rA[k], rA[(k + 1) % segs], rB[0]))
        elif len(rA) > 1 and len(rB) > 1:
            for k in range(segs):
                nk = (k + 1) % segs
                bm.faces.new((rA[k], rA[nk], rB[nk], rB[k]))

    if cap_bot and len(v_rings[0]) > 2:
        bm.faces.new(list(reversed(v_rings[0])))
    if cap_top and len(v_rings[-1]) > 2:
        bm.faces.new(v_rings[-1])

    return sk._finish_mesh(name, bm, mat, loc, rot, (1, 1, 1), parent, bevel=0.0, alpha=alpha)


def _build_humanoid_rig(root_name, height=1.78, skin="skin_captain", torso_mat="coat_captain",
                        pants_mat="boots_dark", boot_mat="boots_dark", sleeve_mat=None,
                        forearm_mat=None, coat_skirt=True, shoulder_w=0.45,
                        add_face_features=True, brow_mat="boots_dark", eye_mat="vinyl_black"):
    """
    Serious-Adventure Stylized Low-Poly Humanoid Rig:
     - Natural adult proportions (sloped trapezius/shoulders, contoured chest & waist, muscular limbs)
     - Seamless overlapping shoulder, elbow, knee & boot cuffs (ZERO floating toy gaps!)
     - Sculpted low-poly anatomical cranium/jaw/brow/nose/ears
     - Relaxed subtle maritime stance (10 deg bent elbows, natural foot width)
     - Preserves exact named pivots: Leg_L/R, Torso, Arm_L/R, Forearm_L/R, Head.
    """
    s = height / 1.78
    sm = sleeve_mat or torso_mat
    fm = forearm_mat or sm
    root = sk.make_empty(root_name)

    # ── 1. ANATOMICAL LEGS & FLARED SEA BOOTS (Pivoted at hip Z=0.88*s) ──
    for side, tag in ((-1, "L"), (1, "R")):
        hip = sk.make_empty(f"Leg_{tag}", loc=(side * 0.115 * s, 0, 0.88 * s),
                            rot=(0.0, 0.0, side * -0.05), parent=root)
        # Overlapping rounded hip & tapered muscular thigh
        _add_loft(f"Thigh_{tag}", [
            (0.068*s, 0.072*s, 0.0, 0.004*s, -0.44*s),  # Knee
            (0.082*s, 0.086*s, 0.0, 0.002*s, -0.22*s),  # Mid thigh
            (0.092*s, 0.095*s, side*-0.005*s, 0.0, 0.03*s),  # Overlapping hip cap
        ], segs=8, mat=pants_mat, parent=hip)
        # Sculpted maritime boot shaft + folded top cuff + contoured boot foot
        _add_loft(f"Boot_{tag}", [
            (0.056*s, 0.064*s, 0.0, -0.005*s, -0.80*s), # Ankle
            (0.068*s, 0.074*s, 0.0, -0.008*s, -0.60*s), # Calf
            (0.078*s, 0.082*s, 0.0, 0.002*s, -0.43*s),  # Flared cuff base
            (0.084*s, 0.088*s, 0.0, 0.004*s, -0.39*s),  # Turned boot cuff top
        ], segs=8, mat=boot_mat, parent=hip)
        _add_loft(f"Foot_{tag}", [
            (0.062*s, 0.125*s, 0.0, 0.045*s, -0.88*s),  # Sole
            (0.058*s, 0.118*s, 0.0, 0.042*s, -0.83*s),  # Mid vamp
            (0.052*s, 0.078*s, 0.0, 0.012*s, -0.78*s),  # Instep
        ], segs=8, mat=boot_mat, parent=hip)

    # ── 2. CONTOURED TORSO WITH NATURAL SLOPED SHOULDERS & TRAPEZIUS (Z=0.88*s) ──
    torso = sk.make_empty("Torso", loc=(0, 0, 0.88 * s), parent=root)
    hw = shoulder_w * 0.5
    # Pelvis bridge sealing hips cleanly
    _add_loft("Pelvis", [
        (0.165*s, 0.112*s, 0, 0, -0.07*s),
        (0.185*s, 0.124*s, 0, 0.004*s, 0.02*s),
        (0.160*s, 0.110*s, 0, 0.004*s, 0.09*s),
    ], segs=8, mat=pants_mat if not coat_skirt else torso_mat, parent=torso)

    # Sculpted tapered ribcage, broad chest & naturally sloped shoulders/trapezius!
    _add_loft("Chest", [
        (0.158*s, 0.112*s, 0, 0.002*s, 0.02*s),         # Waist
        (0.188*s, 0.132*s, 0, 0.010*s, 0.24*s),         # Mid ribcage
        (hw*1.04*s, 0.142*s, 0, 0.012*s, 0.45*s),       # Broad chest / upper back
        (hw*0.92*s, 0.124*s, 0, 0.005*s, 0.525*s),      # Natural shoulder slope!
        (0.115*s, 0.092*s, 0, -0.004*s, 0.585*s),       # Trapezius blending into neck!
    ], segs=10, mat=torso_mat, parent=torso)

    # Optional structured mariner coat skirt (flared split panels, NOT a stiff flat cylinder!)
    if coat_skirt:
        # Back & side sweeping coat panels
        _add_loft("CoatSkirt_Main", [
            (0.245*s, 0.168*s, 0, -0.018*s, -0.38*s),
            (0.212*s, 0.146*s, 0, -0.010*s, -0.15*s),
            (0.172*s, 0.124*s, 0, 0.000*s, 0.04*s),
        ], segs=10, mat=torso_mat, parent=torso, cap_bot=True)
        # Subtle front hem vent split detail
        sk.add_box("CoatVent_Shadow", (0.022*s, 0.045*s, 0.34*s),
                   loc=(0, 0.142*s, -0.20*s), mat="wood_deep", parent=torso)
        # Heavy leather waist belt + brass buckle
        _add_loft("CoatBelt", [
            (0.176*s, 0.126*s, 0, 0.002*s, 0.015*s),
            (0.178*s, 0.128*s, 0, 0.002*s, 0.072*s),
        ], segs=10, mat="leather_belt", parent=torso)
        sk.add_box("CoatBelt_Buckle", (0.062*s, 0.028*s, 0.068*s),
                   loc=(0, 0.126*s, 0.044*s), mat="brass", parent=torso, bevel=0.006*s)

    # ── 3. SEAMLESS OVERLAPPING ARTICULATED ARMS & CUPPED HANDS ──
    for side, tag in ((-1, "L"), (1, "R")):
        # Pivoted snugly inside the sloped shoulder socket!
        sh = sk.make_empty(f"Arm_{tag}", loc=(side * (hw * 0.98) * s, 0.0, 0.485 * s),
                           rot=(0.06, side * -0.11, 0.0), parent=torso)
        # Overlapping rounded deltoid & tapered upper arm sleeve
        _add_loft(f"UpperArm_{tag}", [
            (0.052*s, 0.056*s, 0, 0, -0.30*s),          # Elbow overlap
            (0.064*s, 0.068*s, 0, 0, -0.14*s),          # Bicep
            (0.076*s, 0.078*s, side*-0.012*s, 0, 0.01*s), # Shoulder cap nestled inside torso!
            (0.048*s, 0.054*s, side*-0.030*s, 0, 0.055*s),# Top shoulder seam
        ], segs=8, mat=sm, parent=sh)

        # Articulated Forearm with natural 12-degree relaxed elbow bend!
        fore = sk.make_empty(f"Forearm_{tag}", loc=(0, 0, -0.285 * s), rot=(0.22, 0, side * 0.05), parent=sh)
        _add_loft(f"LowerArm_{tag}", [
            (0.042*s, 0.046*s, 0, 0.004*s, -0.26*s),    # Wrist / cuff
            (0.054*s, 0.058*s, 0, 0.002*s, -0.10*s),    # Forearm muscle
            (0.056*s, 0.058*s, 0, 0.0, 0.03*s),         # Overlapping elbow cap (ZERO GAP!)
        ], segs=8, mat=fm, parent=fore)
        # Subtle sleeve cuff band
        if fm == sm:
            _add_loft(f"SleeveCuff_{tag}", [
                (0.048*s, 0.052*s, 0, 0.004*s, -0.255*s),
                (0.050*s, 0.054*s, 0, 0.004*s, -0.215*s),
            ], segs=8, mat=sm, parent=fore)
        else:
            # Rolled cuff ring when sleeves are rolled up to show forearms!
            _add_loft(f"RolledCuff_{tag}", [
                (0.060*s, 0.064*s, 0, 0.0, -0.05*s),
                (0.064*s, 0.068*s, 0, 0.0, 0.01*s),
            ], segs=8, mat=sm, parent=fore)
        # Contoured relaxed hand with thumb silhouette (slightly curved inward, NOT a flat plank!)
        _add_loft(f"Hand_{tag}", [
            (0.026*s, 0.042*s, side*-0.008*s, 0.012*s, -0.375*s),
            (0.034*s, 0.052*s, side*-0.004*s, 0.008*s, -0.310*s),
            (0.036*s, 0.044*s, 0.0, 0.004*s, -0.255*s),
        ], segs=6, mat=skin, parent=fore)
        sk.add_box(f"Thumb_{tag}", (0.024*s, 0.032*s, 0.052*s),
                   loc=(side*-0.024*s, 0.036*s, -0.315*s), rot=(0.25, 0, 0), mat=skin, parent=fore, bevel=0.006*s)

    # ── 4. PROPORTIONATE NECK + SCULPTED ANATOMICAL LOW-POLY HEAD (Z=0.64*s) ──
    _add_loft("Neck", [
        (0.078*s, 0.076*s, 0, -0.006*s, 0.54*s),
        (0.066*s, 0.068*s, 0, -0.002*s, 0.66*s),
    ], segs=8, mat=skin, parent=torso)

    head = sk.make_empty("Head", loc=(0, 0.004 * s, 0.64 * s), parent=torso)
    # Sculpted 10-sided contoured adult skull (chin -> jaw -> cheekbones -> brow -> rounded crown!)
    _add_loft("Head_Skull", [
        (0.042*s, 0.048*s, 0, 0.026*s, 0.005*s),        # Chin point
        (0.078*s, 0.088*s, 0, 0.018*s, 0.048*s),        # Jawline
        (0.098*s, 0.112*s, 0, 0.008*s, 0.115*s),        # Cheekbones & ears
        (0.104*s, 0.118*s, 0, 0.002*s, 0.185*s),        # Forehead / temples
        (0.088*s, 0.102*s, 0, -0.008*s, 0.242*s),       # Upper cranium
        (0.042*s, 0.050*s, 0, -0.012*s, 0.272*s),       # Crown
    ], segs=10, mat=skin, parent=head)

    # Subtle brow ridge & sculpted nose bridge (proportional, NOT a giant wedge!)
    sk.add_tapered_box("BrowRidge", (0.145*s, 0.034*s), (0.138*s, 0.028*s), 0.026*s,
                       loc=(0, 0.102*s, 0.168*s), mat=skin, parent=head, bevel=0.006*s)
    sk.add_tapered_box("Nose", (0.026*s, 0.034*s), (0.016*s, 0.020*s), 0.052*s,
                       loc=(0, 0.116*s, 0.128*s), rot=(0.22, 0, 0), mat=skin, parent=head, bevel=0.004*s)
    for side in (-1, 1):
        sk.add_tapered_box(f"Ear_{side}", (0.018*s, 0.036*s), (0.014*s, 0.030*s), 0.054*s,
                           loc=(side*0.098*s, -0.004*s, 0.125*s), rot=(0, 0, side*-0.22), mat=skin, parent=head, bevel=0.005*s)

    if add_face_features:
        for sx in (-1, 1):
            sk.add_box(f"Brow_{sx}", (0.046*s, 0.018*s, 0.014*s),
                       loc=(sx*0.040*s, 0.112*s, 0.167*s), rot=(0, 0, sx*-0.08), mat=brow_mat, parent=head)
            sk.add_box(f"Eye_{sx}", (0.022*s, 0.014*s, 0.013*s),
                       loc=(sx*0.039*s, 0.108*s, 0.145*s), mat=eye_mat, parent=head)

    return root, torso, head, s


def build_captain():
    sk.reset_scene()
    root, torso, head, s = _build_humanoid_rig(
        "Char_Captain_Root", height=1.80, skin="skin_captain",
        torso_mat="coat_captain", pants_mat="iron", boot_mat="boots_dark",
        coat_skirt=True, shoulder_w=0.47, add_face_features=True, brow_mat="beard_grey"
    )

    # Heavy upturned weathered naval storm collar + layered draped knit scarf!
    _add_loft("Coat_Collar", [
        (0.142*s, 0.118*s, 0, -0.008*s, 0.50*s),
        (0.168*s, 0.136*s, 0, -0.012*s, 0.58*s),
        (0.156*s, 0.128*s, 0, -0.014*s, 0.655*s),
    ], segs=10, mat="coat_captain", parent=torso, cap_top=False)
    _add_loft("Neck_Scarf", [
        (0.112*s, 0.106*s, 0, 0.004*s, 0.525*s),
        (0.126*s, 0.118*s, 0, 0.008*s, 0.580*s),
        (0.106*s, 0.100*s, 0, 0.004*s, 0.630*s),
    ], segs=10, mat="scarf_tan", parent=torso)
    # Draped scarf tail falling warmly down the left lapel!
    sk.add_tapered_box("Scarf_Drape", (0.078*s, 0.032*s), (0.068*s, 0.028*s), 0.25*s,
                       loc=(-0.065*s, 0.136*s, 0.42*s), rot=(-0.10, 0.0, 0.12), mat="scarf_tan", parent=torso, bevel=0.008*s)

    # Leather diagonal cross-strap + weathered brass compass pouch on hip!
    sk.add_box("Captain_CrossBelt", (0.052*s, 0.285*s, 0.56*s),
               loc=(0.01*s, 0.008*s, 0.29*s), rot=(0, 0.56, 0), mat="leather_belt", parent=torso, bevel=0.006*s)
    sk.add_box("Captain_HipPouch", (0.085*s, 0.11*s, 0.12*s),
               loc=(0.185*s, 0.02*s, -0.02*s), mat="leather_diary", parent=torso, bevel=0.012*s)
    sk.add_cyl("Captain_BrassFob", 0.026*s, 0.026*s, 0.016*s, 8,
               loc=(-0.155*s, 0.095*s, -0.01*s), rot=(math.pi/2, 0, 0.3), mat="brass", parent=torso)

    # Double-breasted wooden toggles & aged brass coat buttons!
    for rz in (0.14, 0.26, 0.38):
        sk.add_cyl(f"Toggle_{rz:.2f}", 0.010*s, 0.010*s, 0.072*s, 6,
                   loc=(0.0, 0.145*s, rz*s), rot=(0, math.pi/2, 0), mat="wood_oak", parent=torso)
        for sx in (-1, 1):
            sk.add_cyl(f"Btn_{sx}_{rz:.2f}", 0.013*s, 0.013*s, 0.012*s, 6,
                       loc=(sx*0.078*s, 0.140*s, rz*s), rot=(math.pi/2, 0, 0), mat="brass_dark", parent=torso)

    # Integrated Sculpted Full Mariner's Beard & Sideburns hugging the jawline cleanly (ZERO floating block!)
    _add_loft("Captain_Beard", [
        (0.048*s, 0.052*s, 0, 0.044*s, -0.022*s),       # Tapered bearded chin
        (0.086*s, 0.092*s, 0, 0.032*s, 0.038*s),        # Full jaw beard
        (0.102*s, 0.104*s, 0, 0.018*s, 0.095*s),        # Cheek/sideburn blend
        (0.094*s, 0.086*s, 0, 0.002*s, 0.132*s),        # Sideburns tucked into beanie!
    ], segs=10, mat="beard_grey", parent=head)
    sk.add_tapered_box("Captain_Mustache", (0.104*s, 0.034*s), (0.086*s, 0.028*s), 0.026*s,
                       loc=(0, 0.112*s, 0.092*s), mat="beard_grey", parent=head, bevel=0.007*s)

    # Hair wrap at nape + Snug Ribbed Grey Wool Watch-Cap covering back of skull cleanly!
    _add_loft("Captain_NapeHair", [
        (0.088*s, 0.092*s, 0, -0.018*s, 0.085*s),
        (0.104*s, 0.114*s, 0, -0.012*s, 0.175*s),
    ], segs=10, mat="beard_grey", parent=head)
    _add_loft("Beanie_FoldedBrim", [
        (0.114*s, 0.126*s, 0, -0.008*s, 0.168*s),
        (0.120*s, 0.132*s, 0, -0.010*s, 0.210*s),
        (0.112*s, 0.124*s, 0, -0.012*s, 0.228*s),
    ], segs=12, rot=(-0.10, 0, 0), mat="beanie_grey", parent=head)
    _add_loft("Beanie_Crown", [
        (0.112*s, 0.122*s, 0, -0.014*s, 0.215*s),
        (0.102*s, 0.112*s, 0, -0.022*s, 0.268*s),
        (0.068*s, 0.076*s, 0, -0.030*s, 0.305*s),
        (0.000*s, 0.000*s, 0, -0.034*s, 0.318*s),
    ], segs=12, rot=(-0.14, 0, 0), mat="beanie_grey", parent=head)

    sk.export_glb("char_captain.glb")
    return sk.render_preview("b3_01_captain.png", cam_loc=(1.15, 3.05, 1.52), cam_target=(0, 0, 1.06), lens=42, bg_hex="#233444")


def build_vice_captain_human():
    sk.reset_scene()
    # Rolled sleeves showing tanned forearms + weathered brown vest over layered linen sailor shirt!
    root, torso, head, s = _build_humanoid_rig(
        "Char_VC_Human_Root", height=1.86, skin="skin_vc_human",
        torso_mat="vest_brown", pants_mat="iron", boot_mat="boots_dark",
        sleeve_mat="cloth_linen", forearm_mat="skin_vc_human",
        coat_skirt=False, shoulder_w=0.47, add_face_features=True, brow_mat="boots_dark"
    )

    # Layered open-collar linen shirt V-front & rolled shirt collar!
    sk.add_tapered_box("VC_ShirtPlacket", (0.11*s, 0.045*s), (0.15*s, 0.045*s), 0.44*s,
                       loc=(0, 0.124*s, 0.30*s), mat="cloth_linen", parent=torso, bevel=0.008*s)
    _add_loft("VC_ShirtCollar", [
        (0.118*s, 0.104*s, 0, -0.004*s, 0.52*s),
        (0.134*s, 0.116*s, 0, -0.008*s, 0.59*s),
    ], segs=10, mat="cloth_linen", parent=torso, cap_top=False)
    # Vest lower flared tail hem + leather cross-strap & utility belt w/ brass buckle + coiled rope & dagger sheath!
    _add_loft("VC_VestHem", [
        (0.184*s, 0.130*s, 0, -0.006*s, -0.10*s),
        (0.172*s, 0.122*s, 0, 0.002*s, 0.04*s),
    ], segs=10, mat="vest_brown", parent=torso)
    _add_loft("VC_Belt", [
        (0.182*s, 0.130*s, 0, 0.002*s, 0.005*s),
        (0.184*s, 0.132*s, 0, 0.002*s, 0.068*s),
    ], segs=10, mat="leather_belt", parent=torso)
    sk.add_box("VC_BeltBuckle", (0.064*s, 0.030*s, 0.070*s),
               loc=(0, 0.132*s, 0.036*s), mat="brass", parent=torso, bevel=0.006*s)
    sk.add_box("VC_CrossStrap", (0.048*s, 0.285*s, 0.54*s),
               loc=(0, 0.008*s, 0.30*s), rot=(0, -0.52, 0), mat="leather_belt", parent=torso, bevel=0.006*s)
    # Sailor's hip knife sheath & small coiled line on belt!
    sk.add_tapered_box("VC_Sheath", (0.034*s, 0.048*s), (0.044*s, 0.056*s), 0.24*s,
                       loc=(-0.19*s, 0.02*s, -0.05*s), rot=(0.18, 0.12, 0), mat="wood_deep", parent=torso, bevel=0.006*s)
    sk.add_cyl("VC_RopeLoop", 0.062*s, 0.062*s, 0.032*s, 9,
               loc=(0.19*s, -0.02*s, -0.03*s), rot=(0, math.pi/2, 0), mat="rope", parent=torso)

    # Sculpted Swept Sailor Hair wrapping cleanly over temples, crown & nape!
    _add_loft("VC_HairWrap", [
        (0.092*s, 0.096*s, 0, -0.024*s, 0.075*s),       # Full nape coverage
        (0.108*s, 0.118*s, 0, -0.014*s, 0.165*s),       # Sides/temples
        (0.114*s, 0.126*s, 0, -0.006*s, 0.228*s),       # Swept crown volume
        (0.088*s, 0.104*s, 0, -0.008*s, 0.272*s),
        (0.025*s, 0.035*s, 0, -0.010*s, 0.292*s),
    ], segs=10, mat="boots_dark", parent=head)
    sk.add_tapered_box("VC_Forelock", (0.11*s, 0.045*s), (0.14*s, 0.058*s), 0.065*s,
                       loc=(0.015*s, 0.088*s, 0.228*s), rot=(0.24, 0, -0.18), mat="boots_dark", parent=head, bevel=0.012*s)

    sk.export_glb("char_vice_captain_human.glb")
    return sk.render_preview("b3_02_vc_human.png", cam_loc=(1.15, 3.15, 1.55), cam_target=(0, 0, 1.08), lens=42, bg_hex="#233444")


def build_vice_captain_thalori():
    sk.reset_scene()
    # Sculpted athletic deep-ocean slate-indigo warrior physique (catches light cleanly — NOT a crushed black box!)
    root, torso, head, s = _build_humanoid_rig(
        "Char_VC_Thalori_Root", height=1.94, skin="thalori_skin",
        torso_mat="thalori_skin", pants_mat="thalori_tunic", boot_mat="boots_dark",
        sleeve_mat="thalori_skin", forearm_mat="thalori_skin",
        coat_skirt=False, shoulder_w=0.50, add_face_features=True,
        brow_mat="thalori_dreads", eye_mat="thalori_glow"
    )

    # Asymmetrical Ancient Clan Cadryla Warrior Attire: layered waist war-sash, split draped skirt & shoulder mantle!
    _add_loft("Thalori_WarSash", [
        (0.195*s, 0.138*s, 0, -0.005*s, -0.18*s),
        (0.182*s, 0.128*s, 0, 0.002*s, 0.02*s),
        (0.186*s, 0.132*s, 0, 0.004*s, 0.14*s),
    ], segs=10, mat="thalori_tunic", parent=torso)
    # Draped asymmetrical shoulder mantle + hammered bronze clasp!
    _add_loft("Thalori_Mantle", [
        (0.245*s, 0.155*s, -0.04*s, -0.01*s, 0.42*s),
        (0.230*s, 0.142*s, -0.03*s, -0.008*s, 0.51*s),
        (0.142*s, 0.112*s, 0.0, -0.006*s, 0.585*s),
    ], segs=10, mat="thalori_tunic", parent=torso, cap_top=False)
    sk.add_box("Thalori_ShoulderClasp", (0.075*s, 0.045*s, 0.075*s),
               loc=(-0.155*s, 0.125*s, 0.49*s), rot=(0, 0, 0.35), mat="brass_dark", parent=torso, bevel=0.008*s)
    # Wrapped dark warrior forearm bracers with thin luminous cyan bands!
    for side, tag in ((-1, "L"), (1, "R")):
        fore = root.children[0]
        # Attach directly onto Forearm_L/R pivots so bracers & forearm runes animate seamlessly!
        for obj in root.children_recursive:
            if obj.name == f"Forearm_{tag}":
                _add_loft(f"Thalori_Bracer_{tag}", [
                    (0.050*s, 0.054*s, 0, 0.004*s, -0.23*s),
                    (0.058*s, 0.062*s, 0, 0.002*s, -0.10*s),
                ], segs=8, mat="thalori_tunic", parent=obj)
                _add_loft(f"Thalori_ArmRune_{tag}", [
                    (0.055*s, 0.059*s, 0, 0.003*s, -0.18*s),
                    (0.056*s, 0.060*s, 0, 0.003*s, -0.16*s),
                ], segs=8, mat="thalori_glow", parent=obj)

    # FINE LUMINOUS BIOLUMINESCENT CLAN CADRYLA RUNES (Graceful chevron brow, cheek arcs & collarbone V!)
    sk.add_tapered_box("Brow_Rune_Tip", (0.026*s, 0.012*s), (0.006*s, 0.010*s), 0.046*s,
                       loc=(0, 0.116*s, 0.194*s), mat="thalori_glow", parent=head)
    for sx in (-1, 1):
        sk.add_box(f"Cheek_Rune_{sx}", (0.032*s, 0.010*s, 0.008*s),
                   loc=(sx*0.054*s, 0.106*s, 0.112*s), rot=(0, 0, sx*-0.32), mat="thalori_glow", parent=head)
        # Fine angled collarbone / sternum markings (NOT clunky vertical blocks!)
        sk.add_box(f"Collar_Rune_{sx}", (0.095*s, 0.014*s, 0.012*s),
                   loc=(sx*0.075*s, 0.138*s, 0.435*s), rot=(0, sx*0.32, sx*-0.18), mat="thalori_glow", parent=torso)
        sk.add_box(f"Rib_Rune_{sx}", (0.055*s, 0.014*s, 0.010*s),
                   loc=(sx*0.088*s, 0.134*s, 0.285*s), rot=(0, sx*0.25, sx*-0.24), mat="thalori_glow", parent=torso)

    # Full Sweeping Organic Mane of 17 Cascading Dreadlocks draped over crown, shoulders & back!
    _add_loft("Dread_CrownCap", [
        (0.112*s, 0.124*s, 0, -0.014*s, 0.185*s),
        (0.118*s, 0.130*s, 0, -0.018*s, 0.245*s),
        (0.068*s, 0.082*s, 0, -0.022*s, 0.288*s),
    ], segs=10, mat="thalori_dreads", parent=head)
    for i in range(17):
        ang = -2.55 + (i / 16.0) * 5.10
        if abs(ang) < 0.58:
            continue
        sx_a = math.sin(ang)
        sy_a = math.cos(ang)
        back_ext = 0.44 if sy_a < 0 else 0.30
        pts = [
            (sx_a * 0.048 * s, sy_a * 0.048 * s - 0.01*s, 0.26 * s),
            (sx_a * 0.118 * s, sy_a * 0.122 * s - 0.01*s, 0.20 * s),
            (sx_a * 0.148 * s, sy_a * 0.136 * s - 0.03*s, 0.04 * s),
            (sx_a * 0.160 * s, sy_a * 0.125 * s - 0.06*s, (0.20 - back_ext) * s),
        ]
        sk.add_tube(f"Dread_{i}", pts, radius=0.025*s, r_end=0.015*s, segs=5, mat="thalori_dreads", parent=head)

    sk.export_glb("char_vice_captain_thalori.glb")
    return sk.render_preview("b3_03_vc_thalori.png", cam_loc=(1.15, 3.25, 1.62), cam_target=(0, 0, 1.12), lens=42, bg_hex="#132234")


def build_sailor_npc():
    sk.reset_scene()
    root, torso, head, s = _build_humanoid_rig(
        "Char_NPC_Root", height=1.74, skin="skin_captain",
        torso_mat="wood_oak", pants_mat="wood_deep", boot_mat="boots_dark",
        sleeve_mat="cloth_linen", forearm_mat="skin_captain",
        coat_skirt=False, shoulder_w=0.43, add_face_features=True, brow_mat="wood_deep"
    )
    # Layered draped blue wool scarf (F01 Tomas / dockhand) + leather belt & pouch!
    _add_loft("Scarf_Wrap", [
        (0.115*s, 0.108*s, 0, 0.004*s, 0.51*s),
        (0.128*s, 0.118*s, 0, 0.008*s, 0.57*s),
        (0.106*s, 0.100*s, 0, 0.004*s, 0.62*s),
    ], segs=10, mat="scarf_blue", parent=torso)
    sk.add_tapered_box("Scarf_Tail", (0.068*s, 0.028*s), (0.056*s, 0.024*s), 0.25*s,
                       loc=(0.052*s, 0.132*s, 0.40*s), rot=(-0.10, 0, -0.08), mat="scarf_blue", parent=torso, bevel=0.006*s)
    _add_loft("NPC_Belt", [
        (0.168*s, 0.122*s, 0, 0.002*s, 0.01*s),
        (0.170*s, 0.124*s, 0, 0.002*s, 0.065*s),
    ], segs=10, mat="leather_belt", parent=torso)
    # Snug traveler cap + nape hair
    _add_loft("NPC_Hair", [
        (0.088*s, 0.094*s, 0, -0.020*s, 0.08*s),
        (0.106*s, 0.116*s, 0, -0.012*s, 0.175*s),
    ], segs=10, mat="wood_dark", parent=head)
    _add_loft("NPC_Cap", [
        (0.110*s, 0.122*s, 0, -0.006*s, 0.180*s),
        (0.116*s, 0.128*s, 0, -0.010*s, 0.235*s),
        (0.072*s, 0.082*s, 0, -0.016*s, 0.285*s),
        (0.000*s, 0.000*s, 0, -0.018*s, 0.298*s),
    ], segs=10, mat="wood_dark", parent=head)

    sk.export_glb("char_sailor_npc.glb")
    return sk.render_preview("b3_04_npc.png", cam_loc=(1.1, 3.00, 1.48), cam_target=(0, 0, 1.02), lens=42, bg_hex="#233444")


def build_wg_soldier_and_admiral():
    sk.reset_scene()
    pack = sk.make_empty("WG_Characters_Pack")

    # ── 1. BROAD CRISP WORLD GOVERNMENT MARINE OFFICER (Left: X=-0.95) ──
    m_root, m_torso, m_head, ms = _build_humanoid_rig(
        "WG_Marine_Root", height=1.80, skin="skin_captain",
        torso_mat="wg_white", pants_mat="wg_navy", boot_mat="boots_dark",
        coat_skirt=True, shoulder_w=0.47, add_face_features=True, brow_mat="boots_dark"
    )
    m_root.location.x = -0.95
    m_root.parent = pack
    # Crisp navy standing collar + double-breasted lapel + gold buttons + crossed officer bandolier!
    _add_loft("Marine_Collar", [
        (0.118*ms, 0.106*ms, 0, -0.004*ms, 0.52*ms),
        (0.128*ms, 0.114*ms, 0, -0.006*ms, 0.60*ms),
    ], segs=10, mat="wg_navy", parent=m_torso, cap_top=False)
    sk.add_tapered_box("Marine_Lapel", (0.14*ms, 0.036*ms), (0.19*ms, 0.036*ms), 0.34*ms,
                       loc=(0, 0.132*ms, 0.37*ms), mat="wg_navy", parent=m_torso, bevel=0.006*ms)
    sk.add_box("Marine_CrossBelt", (0.044*ms, 0.285*ms, 0.55*ms),
               loc=(0, 0.008*ms, 0.29*ms), rot=(0, 0.54, 0), mat="leather_belt", parent=m_torso)
    for sx in (-1, 1):
        sk.add_box(f"Marine_Ep_{sx}", (0.125*ms, 0.095*ms, 0.034*ms),
                   loc=(sx*0.205*ms, 0.004*ms, 0.535*ms), rot=(0, sx*0.18, 0), mat="wg_gold", parent=m_torso, bevel=0.006*ms)
    # Structured Peaked Naval Cap + nape hair
    _add_loft("Marine_Hair", [
        (0.088*ms, 0.092*ms, 0, -0.020*ms, 0.08*ms),
        (0.104*ms, 0.114*ms, 0, -0.012*ms, 0.175*ms),
    ], segs=10, mat="boots_dark", parent=m_head)
    _add_loft("Marine_CapBand", [
        (0.110*ms, 0.122*ms, 0, -0.005*ms, 0.185*ms),
        (0.112*ms, 0.124*ms, 0, -0.005*ms, 0.215*ms),
    ], segs=12, mat="wg_navy", parent=m_head)
    _add_loft("Marine_CapCrown", [
        (0.112*ms, 0.124*ms, 0, -0.005*ms, 0.212*ms),
        (0.146*ms, 0.156*ms, 0, 0.008*ms, 0.280*ms),
        (0.136*ms, 0.144*ms, 0, 0.008*ms, 0.295*ms),
    ], segs=12, mat="wg_white", parent=m_head)
    sk.add_tapered_box("Marine_CapVisor", (0.16*ms, 0.11*ms), (0.12*ms, 0.08*ms), 0.016*ms,
                       loc=(0, 0.132*ms, 0.186*ms), rot=(0.22, 0, 0), mat="wg_navy", parent=m_head, bevel=0.004*ms)

    # ── 2. TOWERING FACELESS WHITE ADMIRAL (Right: X=+0.95 — F13 Nightmare!) ──
    a_root, a_torso, a_head, as_ = _build_humanoid_rig(
        "WG_Admiral_Root", height=2.08, skin="vinyl_black",
        torso_mat="wg_white", pants_mat="wg_white", boot_mat="boots_dark",
        coat_skirt=True, shoulder_w=0.55, add_face_features=False
    )
    a_root.location.x = 0.95
    a_root.parent = pack

    # Dramatic Multi-Fold Sweeping Draped Justice Cloak (drapes cleanly off broad epaulettes!)
    cape_specs = [
        (-0.28, -0.14, 0.21, 1.32, -0.19, 0.14, -0.10),
        (-0.14, -0.17, 0.23, 1.38, -0.16, 0.11, -0.04),
        ( 0.00, -0.19, 0.25, 1.40, -0.15, 0.10,  0.00),
        ( 0.14, -0.17, 0.23, 1.38, -0.16, 0.11,  0.04),
        ( 0.28, -0.14, 0.21, 1.32, -0.19, 0.14,  0.10),
    ]
    for idx, (cx, cy, w, h, cz, tilt_x, tilt_z) in enumerate(cape_specs):
        sk.add_tapered_box(
            f"Admiral_CapeFold_{idx}",
            (w * 1.34 * as_, 0.072 * as_),
            (w * 0.72 * as_, 0.058 * as_),
            h * as_,
            loc=(cx * as_, cy * as_, cz * as_),
            rot=(tilt_x, tilt_z, 0),
            mat="wg_white", parent=a_torso, bevel=0.014 * as_
        )
    # Broad draped cloak shoulder mantle + massive fringed gold Admiral epaulettes!
    _add_loft("Admiral_CloakMantle", [
        (0.32*as_, 0.18*as_, 0, -0.02*as_, 0.44*as_),
        (0.28*as_, 0.16*as_, 0, -0.02*as_, 0.54*as_),
        (0.18*as_, 0.14*as_, 0, -0.01*as_, 0.62*as_),
    ], segs=10, mat="wg_white", parent=a_torso, cap_top=False)
    for sx in (-1, 1):
        sk.add_box(f"Admiral_Ep_{sx}", (0.165*as_, 0.125*as_, 0.050*as_),
                   loc=(sx*0.26*as_, 0.006*as_, 0.56*as_), rot=(0, sx*0.14, 0), mat="wg_gold", parent=a_torso, bevel=0.01*as_)
    # Towering high storm collar hiding the black shadowed face + gold-braided Admiral sash & scabbard!
    _add_loft("Admiral_HighCollar", [
        (0.150*as_, 0.135*as_, 0, -0.01*as_, 0.52*as_),
        (0.182*as_, 0.162*as_, 0, -0.01*as_, 0.63*as_),
        (0.198*as_, 0.175*as_, 0, -0.01*as_, 0.72*as_),
    ], segs=10, mat="wg_white", parent=a_torso, cap_top=False)
    sk.add_tapered_box("Admiral_FrontLapel", (0.16*as_, 0.04*as_), (0.21*as_, 0.04*as_), 0.38*as_,
                       loc=(0, 0.148*as_, 0.36*as_), mat="wg_navy", parent=a_torso, bevel=0.008*as_)
    sk.add_box("Admiral_GoldSash", (0.062*as_, 0.31*as_, 0.54*as_),
               loc=(0, 0.01*as_, 0.31*as_), rot=(0, 0.52, 0), mat="wg_gold", parent=a_torso, bevel=0.008*as_)
    # Tall structured Admiral peaked cap with gold crown trim & ominous low visor!
    _add_loft("Admiral_CapBand", [
        (0.114*as_, 0.126*as_, 0, 0, 0.185*as_),
        (0.118*as_, 0.130*as_, 0, 0, 0.222*as_),
    ], segs=12, mat="wg_gold", parent=a_head)
    _add_loft("Admiral_CapCrown", [
        (0.118*as_, 0.130*as_, 0, 0, 0.220*as_),
        (0.164*as_, 0.174*as_, 0, 0.012*as_, 0.305*as_),
        (0.152*as_, 0.160*as_, 0, 0.012*as_, 0.322*as_),
    ], segs=12, mat="wg_white", parent=a_head)
    sk.add_tapered_box("Admiral_Visor", (0.18*as_, 0.125*as_), (0.13*as_, 0.09*as_), 0.020*as_,
                       loc=(0, 0.140*as_, 0.182*as_), rot=(0.28, 0, 0), mat="wg_gold", parent=a_head, bevel=0.005*as_)

    sk.export_glb("char_wg_soldier_and_admiral.glb")
    return sk.render_preview("b3_05_wg_admiral.png", cam_loc=(0.0, 4.45, 1.72), cam_target=(0, 0, 1.15), lens=40, bg_hex="#1A2230")


def build_seagull():
    sk.reset_scene()
    root = sk.make_empty("Wildlife_Seagull_Root")
    sk.add_lathe("Gull_Body", [
        (0.0, -0.26), (0.045, -0.16), (0.078, -0.02), (0.068, 0.12), (0.042, 0.20), (0.0, 0.24)
    ], segs=6, rot=(-math.pi / 2, 0, 0), mat="gull_white", parent=root)
    sk.add_extruded_poly("Gull_Tail", [(0, 0), (-0.11, -0.18), (0.11, -0.18)], depth=0.016,
                         loc=(0, -0.18, 0.01), mat="gull_white", parent=root)
    sk.add_cyl("Gull_Beak", 0.018, 0.002, 0.085, 5, loc=(0, 0.27, 0.01), rot=(-math.pi / 2 + 0.12, 0, 0), mat="beak_gold", parent=root)

    for side, tag in ((-1, "L"), (1, "R")):
        w = sk.make_empty(f"Wing_{tag}", loc=(side * 0.06, 0.03, 0.02), parent=root)
        sk.add_extruded_poly(f"WingInner_{tag}", [
            (0, 0.08), (side * 0.34, 0.05), (side * 0.30, -0.09), (0, -0.09)
        ], depth=0.022, loc=(0, 0, 0), rot=(0, side * -0.18, 0), mat="gull_white", parent=w)
        sk.add_extruded_poly(f"WingOuter_{tag}", [
            (0, 0.055), (side * 0.32, -0.04), (side * 0.24, -0.11), (0, -0.085)
        ], depth=0.018, loc=(side * 0.31, 0, 0.055), rot=(0, side * 0.22, 0), mat="gull_tip", parent=w)

    sk.export_glb("wildlife_seagull.glb")
    return sk.render_preview("b3_06_seagull.png", cam_loc=(0.75, 0.72, 0.45), cam_target=(0, 0, 0), lens=44, bg_hex="#4EB8C4")


def build_siren_and_leviathan():
    sk.reset_scene()
    pack = sk.make_empty("Creature_Pack_Root")

    siren = sk.make_empty("Siren_Root", loc=(-1.2, 0, 0), parent=pack)
    tail_pts = [(0, 0, 0.95), (0.08, -0.22, 0.62), (-0.12, -0.45, 0.32), (0.18, -0.68, 0.14), (0.45, -0.82, 0.08)]
    sk.add_tube("Siren_Tail", tail_pts, radius=0.14, r_end=0.045, segs=6, mat="thalori_skin", parent=siren)
    sk.add_extruded_poly("Siren_Fluke", [(0, 0), (-0.28, -0.28), (0, -0.14), (0.28, -0.28)], depth=0.03,
                         loc=(0.48, -0.85, 0.08), rot=(0.2, 0, -0.6), mat="orb_cyan", parent=siren)
    _add_loft("Siren_Torso", [
        (0.11, 0.08, 0, 0.02, 0.92),
        (0.15, 0.11, 0, 0.04, 1.24),
        (0.12, 0.09, 0, 0.03, 1.44),
    ], segs=8, mat="thalori_skin", parent=siren)
    sk.add_ico("Siren_Head", 0.12, 1, loc=(0, 0.06, 1.56), scale=(0.9, 1.05, 1.15), mat="thalori_skin", parent=siren)
    sk.add_extruded_poly("Siren_Crest", [(0, 0), (0, 0.34), (-0.22, 0.18), (-0.18, -0.18)], depth=0.022,
                         loc=(0, -0.08, 1.48), rot=(math.pi/2, 0, math.pi/2), mat="thalori_glow", parent=siren)
    for sx in (-1, 1):
        sk.add_box(f"Siren_Eye_{sx}", (0.025, 0.015, 0.014), loc=(sx*0.042, 0.16, 1.58), mat="thalori_glow", parent=siren)

    lev = sk.make_empty("Leviathan_Shadow_Root", loc=(1.5, 0, 0.35), parent=pack)
    spine_pts = [(0, -2.6, -0.2), (0.15, -1.2, 0.45), (-0.10, 0.2, 0.65), (0.12, 1.6, 0.35), (0, 2.8, -0.25)]
    sk.add_tube("Lev_Body", spine_pts, radius=0.45, r_end=0.22, segs=6, mat="stone_dark", parent=lev)
    for idx, (x, y, z) in enumerate([(0.10, -0.9, 0.72), (-0.05, 0.1, 0.92), (0.08, 1.1, 0.70)]):
        sk.add_extruded_poly(f"Lev_Fin_{idx}", [(0, 0), (-0.45, 0.58), (-0.55, 0.0)], depth=0.06,
                             loc=(x, y, z), rot=(math.pi/2, 0, math.pi/2), mat="thalori_glow", parent=lev)

    sk.export_glb("creature_siren_and_leviathan.glb")
    return sk.render_preview("b3_07_siren_lev.png", cam_loc=(0.2, 4.8, 2.1), cam_target=(0.2, 0, 0.75), lens=38, bg_hex="#081C24")


def build_abyssal_eye():
    """Hero colossal Eye Beneath the Hull (F09) with opening Eyelid_Top / Eyelid_Bot & Pupil pivots!"""
    sk.reset_scene()
    root = sk.make_empty("Creature_AbyssalEye_Root")
    sk.add_ico("Eye_Sclera", 2.2, 2, loc=(0, 0, -0.65), scale=(1.25, 0.92, 0.48), mat="stone_dark", parent=root)
    sk.add_cyl("Eye_IrisOuter", 1.18, 1.05, 0.18, 14, loc=(0, 0, 0.26), mat="orb_cyan", parent=root)
    sk.add_cyl("Eye_IrisInner", 0.78, 0.72, 0.22, 14, loc=(0, 0, 0.30), mat="thalori_glow", parent=root)
    pupil = sk.make_empty("Pupil_Pivot", loc=(0, 0, 0.42), parent=root)
    sk.add_tapered_box("Eye_Pupil", (0.24, 1.28), (0.14, 1.05), 0.08, loc=(0, 0, 0), mat="vinyl_black", parent=pupil, bevel=0.02)

    for sgn, tag in ((1, "Top"), (-1, "Bot")):
        lid = sk.make_empty(f"Eyelid_{tag}", loc=(0, sgn * 1.65, 0.15), rot=(sgn * -0.32, 0, 0), parent=root)
        sk.add_tapered_box(f"LidSlab_{tag}", (5.2, 1.35), (4.2, 1.15), 0.36,
                           loc=(0, -sgn * 0.55, 0.25), mat="thalori_skin", parent=lid, bevel=0.08)

    sk.export_glb("creature_abyssal_eye.glb")
    return sk.render_preview("b3_08_abyssal_eye.png", cam_loc=(0.0, -5.8, 5.2), cam_target=(0, 0, 0.2), lens=38, bg_hex="#040D14")


if __name__ == "__main__":
    ps = [
        build_captain(),
        build_vice_captain_human(),
        build_vice_captain_thalori(),
        build_sailor_npc(),
        build_wg_soldier_and_admiral(),
        build_seagull(),
        build_siren_and_leviathan(),
        build_abyssal_eye(),
    ]
    print("BATCH 3 COMPLETE:", ps)
