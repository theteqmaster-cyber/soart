"""
build_batch8_npcs.py — Batch 8 Forward Journey Living NPCs & Ambient Sea Traffic for SoarT.

Builds and exports 5 lightweight modular low-poly flat-shaded GLB packs (<350 KB total):
 38. npc_crew_deckhands.glb       (Young Runaway {{crew0}} w/ Fishing_Rod_Pivot + Older Net-Mender {{crew1}} w/ lantern)
 39. npc_z1_coastal_folk.glb      (Straw-hatted Fisherman, Dock Porter carrying salt crate, Lighthouse Keeper)
 40. npc_z2_shrine_and_spy.glb    (Elderly Shrine Priestess w/ Bow_Pivot, Kneeling Devotee w/ lantern, Market Vendor, Unbowed WG Spy)
 41. npc_z3_mask_villagers.glb    (Mask Villager w/ Mask_Arm_Pivot lifting cedar mask + Late Fisherman & Wife pair!)
 42. ship_merchant_schooner.glb   (Lively single-masted Zone 1 coastal merchant/fishing cutter w/ striped sail & crew!)
"""

import os
import sys
import math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio_kit as sk
from build_batch3_characters import _build_humanoid_rig


def build_crew_deckhands():
    sk.reset_scene()
    pack = sk.make_empty("NPC_Crew_Deckhands_Pack")

    # 1. Young Runaway Deckhand ({{crew0}} — e.g. Pip! Joins Zone 1B, leaves in F04!)
    r_root, r_torso, r_head, rs = _build_humanoid_rig(
        "Crew_Runaway_Root", height=1.62, skin="skin_captain",
        torso_mat="shirt_grey", pants_mat="wood_dark", boot_mat="boots_dark",
        sleeve_mat="paper_aged", coat_skirt=False, shoulder_w=0.39
    )
    r_root.location.x = -0.85
    r_root.parent = pack
    # Youthful cloth sailor cap + bright red neckerchief
    sk.add_lathe("Runaway_Cap", [(0.105*rs, 0.175*rs), (0.118*rs, 0.22*rs), (0.09*rs, 0.26*rs), (0.0, 0.27*rs)],
                 segs=8, mat="flag_blue", parent=r_head)
    sk.add_lathe("Runaway_Kerchief", [(0.11*rs, 0.50*rs), (0.125*rs, 0.54*rs), (0.105*rs, 0.58*rs)],
                 segs=8, mat="flag_red", parent=r_torso)
    # Animated Fishing Rod Pivot held forward over the rail!
    rod = sk.make_empty("Fishing_Rod_Pivot", loc=(0.24*rs, 0.22*rs, 0.14*rs), rot=(0.45, 0, -0.15), parent=r_torso)
    sk.add_cyl("Rod_Pole", 0.018, 0.006, 1.85, 6, loc=(0, 0.85, 0.42), rot=(-1.12, 0, 0), mat="wood_oak", parent=rod)
    sk.add_tube("Rod_Line", [(0, 1.68, 0.82), (0, 1.85, -0.85)], radius=0.005, segs=4, mat="paper_page", parent=rod)

    # 2. Older Net-Mender ({{crew1}} — e.g. Ansel! Joins late Zone 1, calm warm deck presence!)
    n_root, n_torso, n_head, ns = _build_humanoid_rig(
        "Crew_NetMender_Root", height=1.74, skin="skin_vc_human",
        torso_mat="vest_brown", pants_mat="iron", boot_mat="boots_dark",
        sleeve_mat="wood_weathered", coat_skirt=False, shoulder_w=0.43
    )
    n_root.location.x = 0.85
    n_root.parent = pack
    # Grey knit cap & short grey beard + carried deck lantern!
    sk.add_tapered_box("NM_Beard", (0.10*ns, 0.11*ns), (0.15*ns, 0.15*ns), 0.095*ns,
                       loc=(0, 0.035*ns, 0.025*ns), mat="beard_grey", parent=n_head, bevel=0.015*ns)
    sk.add_lathe("NM_Hat", [(0.11*ns, 0.18*ns), (0.12*ns, 0.23*ns), (0.08*ns, 0.28*ns), (0.0, 0.29*ns)],
                 segs=8, mat="wood_weathered", parent=n_head)
    sk.build_lantern_assembly("NM_DeckLantern", loc=(-0.28*ns, 0.18*ns, 0.04*ns), scale=0.68, parent=n_torso, with_chain=True)

    sk.export_glb("npc_crew_deckhands.glb")
    return sk.render_preview("b8_01_crew_deckhands.png", cam_loc=(0.0, 4.1, 1.55), cam_target=(0, 0.2, 0.95), lens=40, bg_hex="#233444")


def build_z1_coastal_folk():
    sk.reset_scene()
    pack = sk.make_empty("NPC_Z1_CoastalFolk_Pack")

    # 1. Straw-Hatted Zone 1 Coastal Fisherman (X = -1.3)
    f_root, f_torso, f_head, fs = _build_humanoid_rig(
        "Z1_Fisherman_Root", height=1.70, skin="skin_vc_human",
        torso_mat="paper_aged", pants_mat="flag_blue", boot_mat="boots_dark",
        sleeve_mat="paper_aged", coat_skirt=False, shoulder_w=0.42
    )
    f_root.location.x = -1.35
    f_root.parent = pack
    # Iconic wide low-poly conical woven straw fisherman hat!
    sk.add_lathe("Fisherman_StrawHat", [
        (0.28*fs, 0.19*fs), (0.14*fs, 0.25*fs), (0.08*fs, 0.30*fs), (0.0, 0.32*fs)
    ], segs=10, mat="sand", parent=f_head)

    # 2. Trade Coast Dock Porter carrying a wooden salt crate! (X = 0.0)
    p_root, p_torso, p_head, ps = _build_humanoid_rig(
        "Z1_DockPorter_Root", height=1.74, skin="skin_captain",
        torso_mat="wood_oak", pants_mat="wood_deep", boot_mat="boots_dark",
        sleeve_mat="wood_deck", coat_skirt=False, shoulder_w=0.44
    )
    p_root.location.x = 0.0
    p_root.parent = pack
    sk.add_box("Porter_Crate", (0.46, 0.42, 0.42), loc=(0, 0.34, 0.32), mat="wood_deck_alt", parent=p_torso, bevel=0.015)
    sk.add_lathe("Porter_Hair", [(0.105*ps, 0.17*ps), (0.115*ps, 0.22*ps), (0.08*ps, 0.27*ps), (0.0, 0.28*ps)],
                 segs=8, mat="wood_deep", parent=p_head)

    # 3. Wake-Up Coast Lighthouse Keeper (warm oilskin yellow raincoat + glowing signal lantern! X = +1.35)
    l_root, l_torso, l_head, ls = _build_humanoid_rig(
        "Z1_LighthouseKeeper_Root", height=1.76, skin="skin_captain",
        torso_mat="beak_gold", pants_mat="wg_navy", boot_mat="boots_dark",
        sleeve_mat="beak_gold", coat_skirt=True, shoulder_w=0.43
    )
    l_root.location.x = 1.35
    l_root.parent = pack
    sk.add_lathe("Keeper_Souwester", [(0.19*ls, 0.18*ls), (0.12*ls, 0.23*ls), (0.09*ls, 0.29*ls), (0.0, 0.30*ls)],
                 segs=9, mat="brass_dark", parent=l_head)
    sk.build_lantern_assembly("Keeper_Lantern", loc=(0.28*ls, 0.22*ls, 0.05*ls), scale=0.72, parent=l_torso, with_chain=True)

    sk.export_glb("npc_z1_coastal_folk.glb")
    return sk.render_preview("b8_02_z1_folk.png", cam_loc=(0.0, 4.9, 1.65), cam_target=(0, 0, 0.98), lens=40, bg_hex="#3E8E9E")


def build_z2_shrine_and_spy():
    sk.reset_scene()
    pack = sk.make_empty("NPC_Z2_ShrineAndSpy_Pack")

    # 1. Elderly Shrine Priestess with Bow_Pivot (F03 — bows deeply to Vice Captain! X = -1.6)
    pr = sk.make_empty("Z2_Priestess_Root", loc=(-1.65, 0, 0), parent=pack)
    sk.add_tapered_box("Pr_RobeBase", (0.52, 0.44), (0.34, 0.28), 0.90, loc=(0, 0, 0.45), mat="paper_aged", parent=pr, bevel=0.025)
    bow = sk.make_empty("Bow_Pivot", loc=(0, 0, 0.88), rot=(0.35, 0, 0), parent=pr)
    sk.add_tapered_box("Pr_UpperRobe", (0.34, 0.26), (0.42, 0.26), 0.54, loc=(0, 0, 0.27), mat="wood_weathered", parent=bow, bevel=0.025)
    sk.add_lathe("Pr_Shawl", [(0.24, 0.36), (0.28, 0.46), (0.16, 0.56)], segs=8, mat="roof_terracotta", parent=bow)
    sk.add_ico("Pr_Head", 0.125, 1, loc=(0, 0.02, 0.68), scale=(0.95, 1.0, 1.15), mat="skin_captain", parent=bow)
    sk.add_lathe("Pr_BunHair", [(0.115, 0.68), (0.125, 0.76), (0.06, 0.82)], segs=8, mat="stone_white", parent=bow)

    # 2. Kneeling Shrine Devotee holding warm glowing offering paper lantern! (X = -0.55)
    dv = sk.make_empty("Z2_Devotee_Root", loc=(-0.55, 0, 0), parent=pack)
    sk.add_tapered_box("Dv_KneelBase", (0.44, 0.52), (0.34, 0.32), 0.52, loc=(0, -0.06, 0.26), mat="coat_captain", parent=dv, bevel=0.025)
    sk.add_tapered_box("Dv_Torso", (0.32, 0.24), (0.38, 0.24), 0.48, loc=(0, 0.08, 0.72), rot=(0.28, 0, 0), mat="wood_oak", parent=dv, bevel=0.02)
    sk.add_ico("Dv_Head", 0.115, 1, loc=(0, 0.18, 1.06), mat="skin_vc_human", parent=dv)
    sk.add_box("Dv_OfferLantern", (0.16, 0.16, 0.22), loc=(0, 0.36, 0.62), mat="lantern_glow", parent=dv, bevel=0.01)

    # 3. Hooded Floating-Market Vendor (X = +0.55)
    mv = sk.make_empty("Z2_MarketVendor_Root", loc=(0.55, 0, 0), parent=pack)
    sk.add_tapered_box("MV_Cloak", (0.56, 0.46), (0.38, 0.30), 1.38, loc=(0, 0, 0.69), mat="vest_brown", parent=mv, bevel=0.03)
    sk.add_ico("MV_Head", 0.12, 1, loc=(0, 0.02, 1.50), mat="skin_vc_human", parent=mv)
    sk.add_lathe("MV_ConicalHat", [(0.32, 1.52), (0.16, 1.62), (0.0, 1.74)], segs=8, mat="wood_oak", parent=mv)

    # 4. THE UNBOWED WORLD GOVERNMENT SPY (F05 — tall rigid dark wool cloak, pale signet ring! X = +1.65)
    sp_root, sp_torso, sp_head, sps = _build_humanoid_rig(
        "Z2_WGSpy_Root", height=1.82, skin="skin_captain",
        torso_mat="stone_dark", pants_mat="iron", boot_mat="boots_dark",
        sleeve_mat="stone_dark", coat_skirt=True, shoulder_w=0.45
    )
    sp_root.location.x = 1.65
    sp_root.parent = pack
    # Heavy hooded dark rain cloak + gleaming white/gold WG signet ring on right hand!
    sk.add_tapered_box("Spy_CloakCape", (0.72*sps, 0.18*sps), (0.48*sps, 0.16*sps), 1.24*sps,
                       loc=(0, -0.13*sps, -0.04*sps), mat="stone_dark", parent=sp_torso, bevel=0.02*sps)
    sk.add_lathe("Spy_Hood", [(0.165*sps, 0.02*sps), (0.185*sps, 0.16*sps), (0.14*sps, 0.28*sps), (0.0, 0.31*sps)],
                 segs=8, loc=(0, -0.02*sps, 0), mat="stone_dark", parent=sp_head)
    sk.add_ico("Spy_SignetGlint", 0.028*sps, 1, loc=(0.24*sps, 0.06*sps, -0.10*sps), mat="wg_white", parent=sp_torso)

    sk.export_glb("npc_z2_shrine_and_spy.glb")
    return sk.render_preview("b8_03_z2_shrine_spy.png", cam_loc=(0.0, 5.6, 1.75), cam_target=(0, 0, 0.95), lens=38, bg_hex="#183038")


def build_z3_mask_villagers():
    """F06: Mask Village Townsfolk with articulated Mask_Arm raising cedar mask + Late Fisherman & Wife pair!"""
    sk.reset_scene()
    pack = sk.make_empty("NPC_Z3_MaskVillagers_Pack")

    # 1. Mask Villager with articulated Mask_Arm_Pivot raising carved cedar mask over face! (X = -1.1)
    v_root, v_torso, v_head, vs = _build_humanoid_rig(
        "Z3_MaskVillager_Root", height=1.72, skin="skin_captain",
        torso_mat="wood_dark", pants_mat="iron", boot_mat="boots_dark",
        sleeve_mat="wood_oak", coat_skirt=True, shoulder_w=0.42
    )
    v_root.location.x = -1.10
    v_root.parent = pack
    sk.add_lathe("MVil_Hair", [(0.11*vs, 0.17*vs), (0.12*vs, 0.23*vs), (0.08*vs, 0.28*vs), (0.0, 0.29*vs)],
                 segs=8, mat="boots_dark", parent=v_head)
    # Articulated Mask_Pivot held right in front of face/chest (raises cleanly when Sunset Bell tolls!)
    mp = sk.make_empty("Mask_Lift_Pivot", loc=(0, 0.16*vs, 0.56*vs), parent=v_torso)
    sk.add_tapered_box("Villager_CedarMask", (0.17*vs, 0.05*vs), (0.21*vs, 0.06*vs), 0.26*vs,
                       loc=(0, 0, 0.16*vs), mat="wood_deck", parent=mp, bevel=0.014*vs)
    for sx in (-0.045, 0.045):
        sk.add_box(f"VM_Eye_{sx:.2f}", (0.036*vs, 0.06*vs, 0.022*vs), loc=(sx*vs, 0.01*vs, 0.20*vs), mat="vinyl_black", parent=mp)

    # 2. The Late Fisherman (head slightly warped/rippling under eclipse twilight! X = +0.25)
    lf_root, lf_torso, lf_head, lfs = _build_humanoid_rig(
        "Z3_LateFisherman_Root", height=1.74, skin="stone_white",
        torso_mat="coat_captain", pants_mat="wood_deep", boot_mat="boots_dark",
        sleeve_mat="coat_captain", coat_skirt=False, shoulder_w=0.43
    )
    lf_root.location.x = 0.25
    lf_root.parent = pack
    # Subtle eerie rippling distortion shard on Late Fisherman's cheek until Wife applies mask!
    sk.add_ico("Warp_Ripple", 0.075*lfs, 1, loc=(0.05*lfs, 0.11*lfs, 0.12*lfs), scale=(1.4, 0.4, 1.3), mat="orb_cyan", parent=lf_head)

    # 3. Fisherman's Wife rushing beside him holding his wooden mask out! (X = +1.15)
    wf_root, wf_torso, wf_head, wfs = _build_humanoid_rig(
        "Z3_Wife_Root", height=1.64, skin="skin_captain",
        torso_mat="roof_terracotta", pants_mat="wood_dark", boot_mat="boots_dark",
        sleeve_mat="paper_aged", coat_skirt=True, shoulder_w=0.38
    )
    wf_root.location.x = 1.15
    wf_root.rotation_euler.z = 0.65
    wf_root.parent = pack
    sk.add_lathe("Wife_Scarf", [(0.12*wfs, 0.16*wfs), (0.14*wfs, 0.23*wfs), (0.10*wfs, 0.29*wfs)],
                 segs=8, mat="paper_aged", parent=wf_head)
    sk.add_tapered_box("Wife_HeldMask", (0.17, 0.05), (0.21, 0.06), 0.26,
                       loc=(-0.18, 0.30, 0.44), rot=(0, 0, 0.4), mat="wood_deck", parent=wf_torso, bevel=0.012)

    sk.export_glb("npc_z3_mask_villagers.glb")
    return sk.render_preview("b8_04_z3_mask_folk.png", cam_loc=(0.0, 4.9, 1.65), cam_target=(0, 0, 0.96), lens=40, bg_hex="#181228")


def build_merchant_schooner():
    """Lively single-masted Zone 1 coastal trading cutter with striped sail & tiny helmsman on deck!"""
    sk.reset_scene()
    root = sk.make_empty("Ship_MerchantSchooner_Root")

    import bmesh
    pts = [(-4.2, 0.95, 1.35, -0.2, 1.25), (-1.6, 1.25, 1.65, -0.5, 1.05), (1.8, 1.10, 1.50, -0.45, 1.12), (4.6, 0.12, 0.22, 0.1, 1.35)]
    bm = bmesh.new()
    rings = []
    for y, wb, wt, zk, zr in pts:
        rings.append([
            bm.verts.new((0, y, zk)), bm.verts.new((wb, y, (zk+zr)*0.4)),
            bm.verts.new((wt, y, zr)), bm.verts.new((-wt, y, zr)), bm.verts.new((-wb, y, (zk+zr)*0.4)),
        ])
    for i in range(len(rings) - 1):
        for s in range(5):
            ns = (s + 1) % 5
            bm.faces.new((rings[i][s], rings[i+1][s], rings[i+1][ns], rings[i][ns]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    sk._finish_mesh("Merch_Hull", bm, "wood_oak", parent=root)

    sk.add_box("Merch_Deck", (2.6, 7.0, 0.12), loc=(0, -0.2, 1.02), mat="wood_deck", parent=root)
    sk.add_box("Merch_Cabin", (1.6, 1.8, 0.85), loc=(0, -2.5, 1.48), mat="stone_white", parent=root, bevel=0.04)
    sk.add_cyl("Merch_Bowsprit", 0.11, 0.05, 3.2, 6, loc=(0, 5.8, 1.85), rot=(-1.18, 0, 0), mat="wood_dark", parent=root)

    # Single tall mast + warm cream/terracotta striped triangular + square merchant sails!
    sk.add_cyl("Merch_Mast", 0.14, 0.08, 7.6, 7, loc=(0, 0.4, 4.8), mat="wood_dark", parent=root)
    sk.add_cyl("Merch_Boom", 0.07, 0.05, 4.4, 6, loc=(0, -1.6, 2.35), rot=(math.pi / 2, 0, 0), mat="wood_dark", parent=root)
    # Main gaff sail with terracotta merchant stripe
    sk.add_extruded_poly("Merch_MainSail", [(0, 0), (-3.8, 0.1), (-3.2, 4.6), (0, 5.2)], depth=0.06,
                         loc=(0, 0.35, 2.45), rot=(math.pi / 2, 0, math.pi / 2), mat="sail_cream", parent=root)
    sk.add_box("Merch_SailStripe", (0.10, 3.3, 0.65), loc=(0, -1.35, 4.75), mat="roof_terracotta", parent=root)
    # Forward jib sail
    sk.add_extruded_poly("Merch_JibSail", [(0, 0), (3.8, 0.0), (0, 5.0)], depth=0.05,
                         loc=(0, 0.55, 2.2), rot=(math.pi / 2, 0, math.pi / 2), mat="sail_cream", parent=root)
    # Tiny coastal sailor silhouette & cargo barrels on deck!
    sk.add_cyl("Merch_SailorBody", 0.18, 0.14, 0.95, 6, loc=(0.45, -1.1, 1.55), mat="flag_blue", parent=root)
    sk.add_ico("Merch_SailorHead", 0.13, 1, loc=(0.45, -1.1, 2.15), mat="sand", parent=root)
    sk.add_cyl("Merch_Cargo", 0.24, 0.24, 0.58, 7, loc=(-0.55, 0.9, 1.36), mat="wood_dark", parent=root)
    sk.build_lantern_assembly("Merch_SternLantern", loc=(0, -4.15, 1.55), scale=0.95, parent=root, with_chain=False)

    sk.export_glb("ship_merchant_schooner.glb")
    return sk.render_preview("b8_05_merchant_schooner.png", cam_loc=(11.5, -9.5, 5.8), cam_target=(0, 0.2, 3.2), lens=38, bg_hex="#4EB2B8")


if __name__ == "__main__":
    ps = [
        build_crew_deckhands(),
        build_z1_coastal_folk(),
        build_z2_shrine_and_spy(),
        build_z3_mask_villagers(),
        build_merchant_schooner(),
    ]
    print("BATCH 8 NPC PACKS COMPLETE:", ps)
