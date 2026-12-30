/**
 * scene3d_cinema_endgame.js — All 31 Bespoke Act II–IV 3D Orb Cinema Dioramas & Directors
 *
 * Covers:
 *  - Act II Reverse Circle Shadow Twins (14):
 *      R01 reverse_graveyard, R02 reverse_poster, R03 burning_masks, R04 broken_temple,
 *      R05 wounded_siren, R06 stomped_offering, R07 marked_body, R08 crew_interrogation,
 *      R09 admiral_receives, R10 checkpoints, R11 exposed_daylight, R12 obsessed_captain,
 *      R13 first_blood, R14 two_compasses
 *  - Act II Old Man History Shards (4 distinct mural tours):
 *      S01, S02, S03, S04 (old_man_shard when orb.id !== 'I02')
 *  - Act III The Erased Sea to The End (4):
 *      E01 explorer_wrecks, E02 scarred_hilt, E03 the_end_fortress, E04 vault_history (+ searchlight cut!)
 *  - Act IV Beyond The End & Sunken Kingdom Climax (9):
 *      F01_WAR battle_the_end, F02_ID carybrl_alert, F03_GATE blocked_gate, F04_SEER vereth_seer,
 *      F05_DIVE underwater_dive, F06_HOME sunken_homeland, F07_HALL guardian_ambush,
 *      F08_BLOW giant_key_blow, F09_WHY final_why (+ Wake-Up Coast white-flash reset!)
 *
 * Honors Blender (+Y front -> Three.js -Z front) exact facing math (`yawToDir`, `facePoint`) everywhere!
 */

import { THREE, loadModel, findNode } from './model_loader.js';

const STAGE_Z = -900;
const CABIN_OFFSET_X = 65;
const CUT_OFFSET_X = -65; // Dedicated secondary set offset (Peacekeeper deck / Bow searchlight / Vault cut)

function yawToDir(dx, dz) {
  return Math.atan2(-dx, -dz);
}

function facePoint(actor, tx, tz) {
  if (!actor) return;
  actor.rotation.y = yawToDir(tx - actor.position.x, tz - actor.position.z);
}

export const ENDGAME_SCENE_TYPES = new Set([
  'reverse_graveyard', 'reverse_poster', 'burning_masks', 'broken_temple',
  'wounded_siren', 'stomped_offering', 'marked_body', 'crew_interrogation',
  'admiral_receives', 'checkpoints', 'exposed_daylight', 'obsessed_captain',
  'first_blood', 'two_compasses',
  'explorer_wrecks', 'scarred_hilt', 'the_end_fortress', 'vault_history',
  'battle_the_end', 'carybrl_alert', 'blocked_gate', 'vereth_seer',
  'underwater_dive', 'sunken_homeland', 'guardian_ambush', 'giant_key_blow', 'final_why',
]);

export function handlesEndgameOrb(orb) {
  if (!orb) return false;
  if (ENDGAME_SCENE_TYPES.has(orb.sceneType)) return true;
  if (orb.sceneType === 'old_man_shard' && orb.id !== 'I02') return true;
  return false;
}

function addBox(parent, w, h, d, hex, x, y, z, roughness = 0.85, metalness = 0.05) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: hex, roughness, metalness, flatShading: true })
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function addParticles(cinema, count, size, colors, bounds, extraFn) {
  const arr = Array.isArray(colors) ? colors : [colors];
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(
      new THREE.IcosahedronGeometry(size * (0.7 + (i % 4) * 0.16), 0),
      new THREE.MeshBasicMaterial({ color: arr[i % arr.length], transparent: true, opacity: 0.85 })
    );
    p.position.set(
      (bounds.cx || 0) + (Math.random() - 0.5) * bounds.wx,
      (bounds.y0 || 0) + Math.random() * bounds.wy,
      (bounds.cz || 0) + (Math.random() - 0.5) * bounds.wz
    );
    p.userData = { spd: 0.7 + Math.random() * 1.3, ph: i / Math.max(1, count), baseX: p.position.x, baseZ: p.position.z };
    if (extraFn) extraFn(p, i);
    cinema.actorsGroup.add(p);
    cinema.fxParticles.push(p);
  }
}

/* ── 1. BUILD ENDGAME DIORAMA ────────────────────────────────────────────── */

export function buildEndgameDiorama(cinema, orb, tok) {
  const type = orb.sceneType;
  const grp = cinema.actorsGroup;

  // ── ACT II OLD MAN HISTORY SHARDS (S01..S04 — distinct mural chambers, NO compass flip!) ──
  if (type === 'old_man_shard') {
    cinema.stageWater.visible = false;
    const theme = {
      S01: { amb: 0x3a2c44, accent: 0xf59e0b, spot: 0xfbbf24, emb: [0xf59e0b, 0xf87171] },
      S02: { amb: 0x203c4a, accent: 0x38bdf8, spot: 0x7dd3fc, emb: [0x38bdf8, 0xfde68a] },
      S03: { amb: 0x421c1e, accent: 0xf97316, spot: 0xfb7185, emb: [0xf97316, 0xef4444] },
      S04: { amb: 0x282d46, accent: 0xc084fc, spot: 0xe9d5ff, emb: [0xc084fc, 0xfde68a] },
    }[orb.id] || { amb: 0x3a3852, accent: 0xffc04d, spot: 0xffd466, emb: [0xf5b841, 0xfef08a] };

    cinema.ambLight.color.setHex(theme.amb);
    cinema.ambLight.intensity = 0.72;
    cinema.keyLight.color.setHex(0xffd482);
    cinema.keyLight.intensity = 1.15;
    cinema.accentLight.color.setHex(theme.accent);
    cinema.accentLight.intensity = 12.0;
    cinema.accentLight.position.set(0, 3.6, -5.2);

    cinema._spawn('scene_underground_hallway.glb', 'hallway', (m) => { m.position.set(0, 0, 0); }, tok);

    const cone = cinema._makeLightCone(theme.spot, 0.45, 2.7, 6.4, 0.18);
    cone.position.set(0, 4.4, -6.5);
    cone.rotation.x = 0.25;
    grp.add(cone);
    cinema.fxNodes.spotCone = cone;

    // Dramatic symbolic relic floating softly in front of the mural for each shard
    if (orb.id === 'S02' || orb.id === 'S03') {
      cinema._spawnSub('prop_blade_of_justice.glb', 'Prop_Stone_Torch_Root', 'shardTorchL', (m) => {
        m.position.set(-2.6, 0, -5.4); m.scale.setScalar(1.2);
      }, tok);
      cinema._spawnSub('prop_blade_of_justice.glb', 'Prop_Stone_Torch_Root', 'shardTorchR', (m) => {
        m.position.set( 2.6, 0, -5.4); m.scale.setScalar(1.2);
      }, tok);
    } else if (orb.id === 'S04') {
      cinema._spawnSub('prop_blade_of_justice.glb', 'Blade_Of_Justice_Root', 'shardBlade', (m) => {
        m.position.set(0, 2.2, -5.2); m.rotation.set(0.3, 0.2, 0.38); m.scale.setScalar(1.6);
      }, tok);
    }

    addParticles(cinema, 38, 0.048, theme.emb, { cx: 0, y0: 0.2, cz: -6.0, wx: 8.0, wy: 5.5, wz: 3.0 });
    return;
  }

  // ── R01: THE UPROOTED GRAVEYARD ──
  if (type === 'reverse_graveyard') {
    cinema.stageWaterMat.color.set(0x3c434d);
    cinema._waterAmp = 0.10;
    cinema.ambLight.color.set(0xb2bbc6);
    cinema.ambLight.intensity = 1.15;
    cinema.keyLight.color.set(0xe8d5c0);
    cinema.keyLight.intensity = 1.65;

    cinema._spawn('landmark_z4_crew_graveyard.glb', 'gy', (m) => { m.position.set(0, -0.3, 0); }, tok);
    cinema._spawnSub('buildings_z4_captain.glb', 'B29_GraveyardChapel_Root', 'chapel', (m) => {
      m.position.set(-4.8, 2.9, -6.2); m.rotation.y = 0.22; m.scale.setScalar(0.88);
    }, tok);

    // 5 WG Soldiers tearing up crosses & standing over the freshly carved stranger grave
    const soldierPts = [[-2.4, 2.7, 1.2], [-0.5, 2.72, 0.6], [1.4, 2.7, 1.4], [2.9, 2.68, -0.5], [-1.2, 2.72, -1.5]];
    soldierPts.forEach(([x, y, z], i) => {
      cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', `wg${i}`, (m) => {
        m.position.set(x, y, z);
        facePoint(m, 0.4, 0.5);
        m.scale.setScalar(1.02);
      }, tok);
    });

    // Freshly overturned earth mound & stranger's newly carved stone slab
    const mound = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.95, 0),
      new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.96, flatShading: true })
    );
    mound.scale.set(1.5, 0.42, 0.9);
    mound.position.set(0.45, 2.82, 0.55);
    grp.add(mound);

    const newSlab = addBox(grp, 0.68, 1.15, 0.16, 0x9aa4b0, 0.45, 3.35, -0.15, 0.85);
    const carveGlow = addBox(grp, 0.44, 0.22, 0.04, 0xdc2626, 0.45, 3.45, -0.06, 0.5);
    carveGlow.material.emissive = new THREE.Color(0x991b1b);
    carveGlow.material.emissiveIntensity = 0.85;
    cinema.fxNodes.newSlab = newSlab;

    // 3 uprooted tilted wooden crosses lying in the turf
    for (let i = 0; i < 3; i++) {
      const cr = new THREE.Group();
      addBox(cr, 0.10, 1.1, 0.08, 0x5c4430, 0, 0.55, 0);
      addBox(cr, 0.55, 0.10, 0.08, 0x5c4430, 0, 0.85, 0);
      cr.position.set(-1.9 + i * 1.8, 2.75, 1.65 - (i % 2) * 0.6);
      cr.rotation.set(0.95 + i * 0.2, i * 0.6, 0.72);
      grp.add(cr);
      cinema.fxNodes[`cross${i}`] = cr;
    }
    addParticles(cinema, 30, 0.055, [0xd1d5db, 0x9ca3af], { cx: 0, y0: 2.5, cz: 0, wx: 14, wy: 6, wz: 12 });
    return;
  }

  // ── R02: BENEATH THE WANTED POSTER (Reverse Rain strips posters -> Twin Leaders Fresco!) ──
  if (type === 'reverse_poster') {
    cinema.stageWater.visible = false;
    cinema.ambLight.color.set(0x7e8a9c);
    cinema.ambLight.intensity = 1.05;
    cinema.keyLight.color.set(0xffd28a);
    cinema.keyLight.intensity = 1.6;
    cinema.accentLight.color.set(0xf59e0b);
    cinema.accentLight.intensity = 5.5;
    cinema.accentLight.position.set(0, 2.8, 2.2);

    // Wet cobbled quay floor & aged brick warehouse wall
    addBox(grp, 16, 0.4, 10, 0x2f343c, 0, -0.2, 2.0, 0.92);
    addBox(grp, 12, 6.5, 0.7, 0x5a4338, 0, 3.0, -0.4, 0.94);

    // Ancient Twin Leaders Painted Fresco recessed slightly into the brick underneath
    const frescoCvs = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    let frescoMat = new THREE.MeshStandardMaterial({ color: 0xd4a656, roughness: 0.75 });
    if (frescoCvs) {
      frescoCvs.width = 512; frescoCvs.height = 384;
      const g = frescoCvs.getContext('2d');
      g.fillStyle = '#382a1e'; g.fillRect(0, 0, 512, 384);
      g.strokeStyle = '#d4a656'; g.lineWidth = 10; g.strokeRect(14, 14, 484, 356);
      // Sun & Sea unity crest
      g.fillStyle = '#eab308'; g.beginPath(); g.arc(256, 92, 42, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#0ea5e9'; g.fillRect(42, 260, 428, 92);
      // Two towering leaders standing side by side in gold & cyan cloaks
      g.fillStyle = '#e2c07a'; g.fillRect(126, 130, 74, 195); // First Leader (Land)
      g.beginPath(); g.arc(163, 108, 28, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#38bdf8'; g.fillRect(312, 124, 78, 202); // First Guardian (Sea)
      g.beginPath(); g.arc(351, 102, 30, 0, Math.PI * 2); g.fill();
      // Clasped bridge between them
      g.strokeStyle = '#fef08a'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(200, 196); g.lineTo(312, 196); g.stroke();
      const tex = new THREE.CanvasTexture(frescoCvs);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      frescoMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, emissive: new THREE.Color(0x523914), emissiveIntensity: 0.45 });
    }
    const fresco = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.2), frescoMat);
    fresco.position.set(0, 2.55, 0.01);
    grp.add(fresco);
    cinema.fxNodes.fresco = fresco;

    // 3 peeling Wanted Posters pasted directly over the fresco!
    cinema.fxNodes.posters = [];
    for (let i = 0; i < 3; i++) {
      const pTex = cinema._makeWantedPosterTexture(i);
      const pm = new THREE.Mesh(
        new THREE.PlaneGeometry(1.45, 1.92),
        new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.85, side: THREE.DoubleSide })
      );
      pm.position.set(-1.35 + i * 1.35, 2.50 + (i === 1 ? 0.14 : -0.08), 0.08 + i * 0.02);
      pm.userData = { baseX: pm.position.x, baseY: pm.position.y };
      grp.add(pm);
      cinema.fxNodes.posters.push(pm);
    }

    // Reverse falling cold rain streaks
    addParticles(cinema, 75, 0.04, 0xb8d4f0, { cx: 0, y0: 0.2, cz: 1.5, wx: 10, wy: 7, wz: 5 });
    return;
  }

  // ── R03: THE BURNING MASK VILLAGE ──
  if (type === 'burning_masks') {
    cinema.stageWaterMat.color.set(0x160a0e);
    cinema._waterAmp = 0.22;
    cinema.ambLight.color.set(0x5c2620);
    cinema.ambLight.intensity = 0.88;
    cinema.keyLight.color.set(0xff7838);
    cinema.keyLight.intensity = 2.2;
    cinema.accentLight.color.set(0xff5518);
    cinema.accentLight.intensity = 10.5;
    cinema.accentLight.position.set(0, 2.4, 0.8);

    cinema._spawn('landmark_z3_mask_village.glb', 'village', (m) => { m.position.set(0, -0.35, -3.5); }, tok);

    // Cornered masked villager stepping forward to hurl his cedar mask into the bonfire!
    cinema._spawnSub('npc_z3_mask_villagers.glb', 'Z3_MaskVillager_Root', 'villager', (m) => {
      m.position.set(-1.8, 0.85, 1.4);
      facePoint(m, 3.2, 1.0);
      m.scale.setScalar(1.18);
    }, tok);

    // Cedar mask projectile tossed into the blazing brazier
    const maskFly = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.08, 6),
      new THREE.MeshStandardMaterial({ color: 0xc28a4e, roughness: 0.8, flatShading: true })
    );
    maskFly.rotation.x = Math.PI * 0.5;
    maskFly.position.set(-1.5, 2.1, 1.4);
    grp.add(maskFly);
    cinema.fxNodes.maskFly = maskFly;

    // 4 World Government riflemen advancing from right with torches
    for (let i = 0; i < 4; i++) {
      cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', `wg${i}`, (m) => {
        m.position.set(2.4 + i * 0.95, 0.85, 0.2 + (i % 2) * 1.45);
        facePoint(m, -1.8, 1.4);
        m.scale.setScalar(1.06);
      }, tok);
    }

    // Blazing fire cores & rising smoke/ember cloud
    const fireCore = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 1.8, 7),
      new THREE.MeshBasicMaterial({ color: 0xff7b22, transparent: true, opacity: 0.88 })
    );
    fireCore.position.set(0.15, 1.45, 0.9);
    grp.add(fireCore);
    cinema.fxNodes.fireCore = fireCore;

    addParticles(cinema, 55, 0.08, [0xff5518, 0xffaa33, 0x3b2c2a], { cx: 0, y0: 0.8, cz: 0, wx: 12, wy: 7, wz: 10 });
    return;
  }

  // ── R04: THE BROKEN TEMPLE ──
  if (type === 'broken_temple') {
    cinema.stageWaterMat.color.set(0x061b20);
    cinema._waterAmp = 0.28;
    cinema.ambLight.color.set(0x74a4b4);
    cinema.ambLight.intensity = 1.0;
    cinema.keyLight.color.set(0xcbe8f5);
    cinema.keyLight.intensity = 1.75;
    cinema.accentLight.color.set(0x38bdf8);
    cinema.accentLight.intensity = 6.5;
    cinema.accentLight.position.set(0, 2.2, 1.2);

    cinema._spawn('landmark_z3_sunken_ruins.glb', 'temple', (m) => { m.position.set(0, -0.4, -2.0); }, tok);
    cinema._spawn('ship_wg_warship.glb', 'warship', (m) => {
      m.position.set(-14.5, 0.15, -14.0);
      m.rotation.y = yawToDir(12, 10);
      m.scale.setScalar(0.82);
    }, tok);

    // Blasted masonry rubble + massive rusted warship iron chains draped across the shattered crest!
    const chainMat = new THREE.MeshStandardMaterial({ color: 0x3e3532, roughness: 0.72, metalness: 0.78, flatShading: true });
    for (let c = 0; c < 2; c++) {
      const chainGrp = new THREE.Group();
      for (let k = 0; k < 14; k++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 5, 10), chainMat);
        link.position.set(-4.2 + k * 0.62, 1.05 + Math.sin(k * 0.45) * 0.85, 0.2 + c * 0.9);
        link.rotation.y = (k % 2) * Math.PI * 0.5;
        chainGrp.add(link);
      }
      chainGrp.rotation.z = c === 0 ? 0.28 : -0.34;
      grp.add(chainGrp);
    }
    for (let r = 0; r < 10; r++) {
      const blk = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.45 + (r % 3) * 0.22, 0),
        new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.92, flatShading: true })
      );
      blk.position.set(-3.0 + r * 0.68, 0.35 + (r % 2) * 0.25, 1.4 + Math.sin(r * 2) * 1.1);
      grp.add(blk);
    }
    addParticles(cinema, 30, 0.055, [0x67e8f9, 0xcbd5e1], { cx: 0, y0: 0.5, cz: -1, wx: 10, wy: 6, wz: 8 });
    return;
  }

  // ── R05: THE WOUNDED SIREN ──
  if (type === 'wounded_siren') {
    cinema.stageWaterMat.color.set(0x041a1e);
    cinema._waterAmp = 0.26;
    cinema.ambLight.color.set(0x489a90);
    cinema.ambLight.intensity = 0.95;
    cinema.keyLight.color.set(0x88f5d2);
    cinema.keyLight.intensity = 1.6;
    cinema.accentLight.color.set(0x10b981);
    cinema.accentLight.intensity = 7.5;
    cinema.accentLight.position.set(0, 3.0, 1.8);

    cinema._spawnSub('landmark_z3_wonders.glb', 'Siren_Spire_Root', 'spire', (m) => { m.position.set(0, -0.4, -1.5); }, tok);
    cinema._spawnSub('creature_siren_and_leviathan.glb', 'Siren_Root', 'siren', (m) => {
      m.position.set(0.25, 2.85, -0.45);
      m.rotation.set(0.25, yawToDir(0, 1), 0.18); // Clinging wounded facing sea/camera
      m.scale.setScalar(1.22);
    }, tok);

    // Colossal iron prow of The Peacekeeper slicing out of emerald fog behind spire!
    cinema._spawn('ship_peacekeeper_flagship.glb', 'peacekeeper', (m) => {
      m.position.set(-14.0, 0.15, -24.0);
      m.rotation.y = yawToDir(12, 18);
      m.scale.setScalar(0.88);
    }, tok);

    // Dark ink droplets bleeding down black stone
    addParticles(cinema, 34, 0.075, [0x090b10, 0x10b981], { cx: 0.2, y0: 0.3, cz: -0.5, wx: 2.2, wy: 3.0, wz: 2.2 });

    // Cabin cut with backward-spinning Gramophone & Vice Captain listening in dread!
    cinema._spawnCabinCutSet(tok, { captain: true, vcDoorway: true });
    cinema._spawn('relic_gramophone.glb', 'cutGramo', (m) => {
      m.position.set(CABIN_OFFSET_X - 1.15, 0.96, -1.05);
      m.scale.setScalar(1.15);
    }, tok);
    return;
  }

  // ── R06: THE STOMPED OFFERING ──
  if (type === 'stomped_offering') {
    cinema.stageWaterMat.color.set(0x0c2128);
    cinema._waterAmp = 0.24;
    cinema.ambLight.color.set(0x7c8ca0);
    cinema.ambLight.intensity = 0.95;
    cinema.keyLight.color.set(0xe2eef8);
    cinema.keyLight.intensity = 1.9;

    cinema._spawn('landmark_z2_shrine_pier.glb', 'pier', (m) => { m.position.set(0, -0.35, 0); }, tok);
    cinema._spawnSub('npc_z2_shrine_and_spy.glb', 'Z2_Priestess_Root', 'priest', (m) => {
      m.position.set(-0.5, 0.85, 0.8);
      facePoint(m, -4.5, -2.0);
    }, tok);
    for (let i = 0; i < 4; i++) {
      cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', `wg${i}`, (m) => {
        m.position.set(-1.5 + i * 1.15, 0.85, 0.2 + (i % 2) * 1.3);
        facePoint(m, -4.5, -1.0);
      }, tok);
    }
    const slCone = cinema._makeLightCone(0xf0f8ff, 0.5, 4.2, 16, 0.22);
    slCone.position.set(1.5, 7.2, 2.5);
    slCone.rotation.set(0.32, 0, 0.25);
    grp.add(slCone);
    cinema.fxNodes.slCone = slCone;

    // Broken drifting flower petals & splintered lantern planks on the water
    addParticles(cinema, 40, 0.08, [0xfca5a5, 0xfef08a, 0xf87171], { cx: 0, y0: 0.08, cz: 3.5, wx: 11, wy: 0.3, wz: 7 });
    return;
  }

  // ── R07: THE MARKED BODY (Port Morgue Forensic Proof!) ──
  if (type === 'marked_body') {
    cinema.stageWater.visible = false;
    cinema.ambLight.color.set(0x526478);
    cinema.ambLight.intensity = 0.85;
    cinema.keyLight.color.set(0xdbeafe);
    cinema.keyLight.intensity = 1.65;
    cinema.accentLight.color.set(0xfacc15);
    cinema.accentLight.intensity = 6.5;
    cinema.accentLight.position.set(0, 2.2, 0);

    addBox(grp, 12, 0.4, 12, 0x1d232b, 0, -0.2, 0, 0.9);
    addBox(grp, 12, 5.5, 0.4, 0x262e38, 0, 2.5, -4.2, 0.9);
    // Steel morgue examination table
    addBox(grp, 2.6, 0.14, 1.15, 0x94a3b8, 0, 1.02, 0, 0.32, 0.72);
    addBox(grp, 0.14, 1.0, 0.14, 0x64748b, -1.0, 0.5, -0.4, 0.4, 0.6);
    addBox(grp, 0.14, 1.0, 0.14, 0x64748b,  1.0, 0.5, -0.4, 0.4, 0.6);
    addBox(grp, 0.14, 1.0, 0.14, 0x64748b, -1.0, 0.5,  0.4, 0.4, 0.6);
    addBox(grp, 0.14, 1.0, 0.14, 0x64748b,  1.0, 0.5,  0.4, 0.4, 0.6);

    // Supine victim beneath pale linen + unmistakable golden brow seal!
    cinema._spawn('char_sailor_npc.glb', 'victim', (m) => {
      m.position.set(-0.75, 1.18, 0.0);
      m.rotation.set(0, 0, -Math.PI * 0.5);
    }, tok);
    const linen = addBox(grp, 1.35, 0.22, 0.72, 0xe2e8f0, -0.35, 1.24, 0, 0.95);
    cinema.fxNodes.linen = linen;

    const seal = cinema._makeShockRing(0xfacc15, 0.04, 0.14, 0.95);
    seal.rotation.x = -Math.PI * 0.5;
    seal.position.set(0.68, 1.38, 0.0);
    grp.add(seal);
    cinema.fxNodes.browSeal = seal;

    // 3 WG investigators & commander slamming table
    cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', 'cmd', (m) => {
      m.position.set(0.25, 0, -1.25);
      facePoint(m, 0.25, 0.0);
    }, tok);
    for (const [key, x, z] of [['invL', -1.45, -1.1], ['invR', 1.55, -0.95]]) {
      cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', key, (m) => {
        m.position.set(x, 0, z);
        facePoint(m, 0.35, 0.0);
      }, tok);
    }
    const lampCone = cinema._makeLightCone(0xfffbeb, 0.25, 2.2, 3.8, 0.14);
    lampCone.position.set(0.1, 2.8, 0);
    grp.add(lampCone);
    return;
  }

  // ── R08: THE INTERROGATION ──
  if (type === 'crew_interrogation') {
    cinema.stageWater.visible = false;
    cinema.ambLight.color.set(0x475569);
    cinema.ambLight.intensity = 0.78;
    cinema.keyLight.color.set(0xfde68a);
    cinema.keyLight.intensity = 1.6;
    cinema.accentLight.color.set(0xffb85c);
    cinema.accentLight.intensity = 8.0;
    cinema.accentLight.position.set(0, 2.8, 0.4);

    addBox(grp, 10, 0.4, 10, 0x1e2228, 0, -0.2, 0, 0.94);
    addBox(grp, 10, 5.2, 0.4, 0x2a2f38, 0, 2.4, -3.4, 0.95);
    // Iron cell bars along rear alcove
    for (let b = -3; b <= 3; b++) {
      addBox(grp, 0.08, 4.6, 0.08, 0x1e242c, b * 0.55, 2.3, -2.5, 0.5, 0.7);
    }
    // Wooden interrogation chair & table
    addBox(grp, 0.65, 0.55, 0.65, 0x4b3624, 0, 0.28, -0.2, 0.9);
    addBox(grp, 1.8, 0.12, 0.85, 0x523b26, 0, 0.95, 1.0, 0.88);

    cinema._spawnSub('npc_crew_deckhands.glb', 'Crew_Runaway_Root', 'prisoner', (m) => {
      m.position.set(0.0, 0.08, -0.15);
      m.rotation.y = yawToDir(0, 1); // Facing interrogators (+Z)
    }, tok);
    cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', 'officer', (m) => {
      m.position.set(0.2, 0, 2.15);
      facePoint(m, 0.0, -0.15);
    }, tok);
    cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', 'guard', (m) => {
      m.position.set(-1.6, 0, 1.55);
      facePoint(m, 0.0, -0.15);
    }, tok);

    const hangCone = cinema._makeLightCone(0xffdf99, 0.18, 2.3, 3.6, 0.16);
    hangCone.position.set(0, 2.5, 0.2);
    grp.add(hangCone);
    cinema.fxNodes.hangCone = hangCone;
    return;
  }

  // ── R09: THE SPY'S RECIPIENT (The White Admiral Coat Awakens!) ──
  if (type === 'admiral_receives') {
    cinema.stageWaterMat.color.set(0x060b14);
    cinema._waterAmp = 0.16;
    cinema.ambLight.color.set(0x4b5c78);
    cinema.ambLight.intensity = 0.82;
    cinema.keyLight.color.set(0xe2eefc);
    cinema.keyLight.intensity = 1.95;
    cinema.rimLight.color.set(0xffffff);
    cinema.rimLight.intensity = 1.35;

    // Midnight riveted iron pier + distant moored Peacekeeper silhouette
    addBox(grp, 6.2, 1.2, 18, 0x202630, 0, 0.2, -1.0, 0.72, 0.45);
    cinema._spawn('ship_peacekeeper_flagship.glb', 'pk', (m) => {
      m.position.set(-15.0, 0.15, -10.0);
      m.rotation.y = yawToDir(0, 1);
      m.scale.setScalar(0.85);
    }, tok);

    cinema._spawnSub('npc_z2_shrine_and_spy.glb', 'Z2_WGSpy_Root', 'spy', (m) => {
      m.position.set(0.0, 0.8, 2.4);
      facePoint(m, 0.0, -2.5);
    }, tok);
    cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Admiral_Root', 'admiral', (m) => {
      m.position.set(0.0, 0.8, -4.6);
      facePoint(m, 0.0, 2.4); // Walks NOSE-FIRST toward spy (+Z)!
      m.scale.setScalar(1.38);
    }, tok);
    cinema._spawnSub('prop_blade_of_justice.glb', 'Blade_Of_Justice_Root', 'blade', (m) => {
      m.position.set(0.55, 1.85, -4.4);
      m.rotation.set(0.32, 0.15, -0.18);
      m.scale.setScalar(1.35);
    }, tok);

    addParticles(cinema, 34, 0.06, 0xcbd5e1, { cx: 0, y0: 0.9, cz: -1, wx: 10, wy: 4, wz: 12 });
    return;
  }

  // ── R10: THE FOREHEAD CHECKPOINTS (Martial Law at Trade Port) ──
  if (type === 'checkpoints') {
    cinema.stageWaterMat.color.set(0x163848);
    cinema._waterAmp = 0.28;
    cinema.ambLight.color.set(0xa4b8cc);
    cinema.ambLight.intensity = 1.25;
    cinema.keyLight.color.set(0xf0f7ff);
    cinema.keyLight.intensity = 2.0;

    cinema._spawn('landmark_trade_pier.glb', 'pier', (m) => { m.position.set(0, -0.35, -1.0); }, tok);
    // Timber martial-law barricades & stark white inspection poles
    for (let i = 0; i < 3; i++) {
      addBox(grp, 2.2, 1.05, 0.28, 0x5c422c, -2.6 + i * 2.6, 1.35, 1.2, 0.9);
      const lamp = cinema._makeLightCone(0xffffff, 0.22, 1.9, 4.2, 0.18);
      lamp.position.set(-2.2 + i * 2.2, 3.1, 0.6);
      grp.add(lamp);
    }
    // Line of sailors waiting for forehead inspection
    for (let i = 0; i < 4; i++) {
      cinema._spawn('char_sailor_npc.glb', `civ${i}`, (m) => {
        m.position.set(-3.2 + i * 1.45, 0.85, 0.25);
        facePoint(m, 1.8, 0.25);
      }, tok);
    }
    for (let i = 0; i < 3; i++) {
      cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', `wg${i}`, (m) => {
        m.position.set(1.6 + i * 1.15, 0.85, -0.35 + i * 0.55);
        facePoint(m, -1.0, 0.25);
      }, tok);
    }
    return;
  }

  // ── R11: EXPOSED IN DAYLIGHT (Disguise Flickers into Thalori!) ──
  if (type === 'exposed_daylight') {
    cinema.stageWaterMat.color.set(0x168ea4);
    cinema._waterAmp = 0.36;
    cinema.ambLight.color.set(0xfff1d6);
    cinema.ambLight.intensity = 1.5;
    cinema.keyLight.color.set(0xfff6dc);
    cinema.keyLight.intensity = 2.4;

    cinema._spawn('landmark_trade_pier.glb', 'pier', (m) => { m.position.set(0, -0.35, 0); }, tok);
    cinema._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
      m.position.set(10.5, 0.15, 2.0);
      m.rotation.y = yawToDir(0, -1);
      m.scale.setScalar(0.86);
    }, tok);

    cinema._spawn('char_vice_captain_human.glb', 'vcHuman', (m) => {
      m.position.set(-0.6, 0.85, 0.6);
      facePoint(m, 8.0, 1.5);
    }, tok);
    cinema._spawn('char_vice_captain_thalori.glb', 'vcThalori', (m) => {
      m.position.set(-0.6, 0.85, 0.6);
      facePoint(m, 8.0, 1.5);
      m.visible = false;
    }, tok);

    for (let i = 0; i < 4; i++) {
      cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', `wg${i}`, (m) => {
        m.position.set(-3.4 - i * 0.75, 0.85, -0.6 + (i % 3) * 1.1);
        facePoint(m, 0.5, 0.6);
      }, tok);
    }

    const burst = cinema._makeShockRing(0x38bdf8, 0.15, 1.85, 0.0);
    burst.position.set(-0.6, 1.85, 0.6);
    grp.add(burst);
    cinema.fxNodes.burst = burst;
    addParticles(cinema, 32, 0.065, [0x38bdf8, 0xf97316], { cx: 0, y0: 0.8, cz: 0.6, wx: 4, wy: 2.5, wz: 3 });
    return;
  }

  // ── R12: THE OBSESSED CAPTAIN ("No capture. Sink them.") ──
  if (type === 'obsessed_captain') {
    cinema.stageWater.visible = false;
    cinema.ambLight.color.set(0x4a2024);
    cinema.ambLight.intensity = 0.82;
    cinema.keyLight.color.set(0xffa06a);
    cinema.keyLight.intensity = 1.7;
    cinema.accentLight.color.set(0xdc2626);
    cinema.accentLight.intensity = 9.0;
    cinema.accentLight.position.set(0, 2.4, 0.6);

    addBox(grp, 10, 0.35, 10, 0x221614, 0, -0.18, 0, 0.92);
    addBox(grp, 10, 5.2, 0.4, 0x2d1c19, 0, 2.4, -3.2, 0.92);
    // Scorched map-strewn warship desk
    addBox(grp, 2.8, 0.95, 1.35, 0x3b2419, 0, 0.48, 0.2, 0.88);
    // Scattered charts + crimson wax-sealed dispatch from the Admiral
    for (let i = 0; i < 4; i++) {
      const sh = addBox(grp, 0.65, 0.02, 0.48, 0xd8ccb4, -0.9 + i * 0.58, 0.98, 0.1 + (i % 2) * 0.25, 0.9);
      sh.rotation.y = (i - 1.5) * 0.28;
    }
    const seal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: new THREE.Color(0x991b1b), emissiveIntensity: 0.9, roughness: 0.35 })
    );
    seal.position.set(0.05, 1.01, 0.35);
    grp.add(seal);
    cinema.fxNodes.seal = seal;

    cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', 'wgCap', (m) => {
      m.position.set(0.0, 0.0, -0.78);
      facePoint(m, 0.0, 0.8);
    }, tok);

    addParticles(cinema, 24, 0.05, [0xdc2626, 0xf97316], { cx: 0, y0: 0.8, cz: 0, wx: 6, wy: 3.5, wz: 5 });
    return;
  }

  // ── R13: FIRST BLOOD AT SEA (Daylight Naval Counterattack!) ──
  if (type === 'first_blood') {
    cinema.stageWaterMat.color.set(0x168da4);
    cinema._waterAmp = 0.58;
    cinema.ambLight.color.set(0xf0f8ff);
    cinema.ambLight.intensity = 1.55;
    cinema.keyLight.color.set(0xfff4d4);
    cinema.keyLight.intensity = 2.5;

    cinema._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
      m.position.set(-7.5, 0.2, 4.0);
      m.rotation.y = yawToDir(0.5, -1); // Swinging broadside!
    }, tok);
    cinema._spawn('ship_wg_warship.glb', 'cutter', (m) => {
      m.position.set(10.5, 0.2, -5.5);
      m.rotation.y = yawToDir(-1, 0.3);
      m.scale.setScalar(0.84);
    }, tok);
    cinema._spawn('ship_wg_warship.glb', 'escort', (m) => {
      m.position.set(22.0, 0.2, -18.0);
      m.rotation.y = yawToDir(-1, 0.4);
      m.scale.setScalar(0.75);
    }, tok);

    // Slow glowing cannon arcs slicing from Carybrl to WG patrol cutter!
    cinema.fxNodes.shells = [];
    for (let i = 0; i < 6; i++) {
      const ball = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.32, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffaa33 : 0xff5518 })
      );
      ball.userData = { ph: i / 6, dir: i < 4 ? 1 : -1 };
      grp.add(ball);
      cinema.fxNodes.shells.push(ball);
    }
    // Black battle smoke rising off the burning patrol cutter
    addParticles(cinema, 48, 0.55, [0x1c1917, 0x332d2b, 0xf97316], { cx: 10.5, y0: 1.5, cz: -5.5, wx: 7, wy: 8, wz: 7 });
    return;
  }

  // ── R14: TWO COMPASSES LOCK (Reverse Circle Closes + Peacekeeper's Second Compass!) ──
  if (type === 'two_compasses') {
    cinema.stageWaterMat.color.set(0x0b2238);
    cinema._waterAmp = 0.32;
    cinema.ambLight.color.set(0x74a2c8);
    cinema.ambLight.intensity = 1.1;
    cinema.keyLight.color.set(0xcbe8ff);
    cinema.keyLight.intensity = 1.9;

    cinema._spawn('landmark_wake_lighthouse.glb', 'lh', (m) => {
      m.position.set(9.5, -0.5, -10.0);
      m.scale.setScalar(1.38);
    }, tok);
    cinema._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
      m.position.set(-4.5, 0.15, 7.5);
      m.rotation.y = yawToDir(0, -1);
    }, tok);

    // Beat 1 Cabin Compass cut
    cinema._spawnCabinCutSet(tok, { compass: true });

    // Beat 2 Secondary Cut at X = CUT_OFFSET_X: The Peacekeeper & Admiral raising the second Special Compass!
    cinema._spawn('ship_peacekeeper_flagship.glb', 'pk', (m) => {
      m.position.set(CUT_OFFSET_X, 0.15, -2.0);
      m.rotation.y = yawToDir(0, -1);
    }, tok);
    cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Admiral_Root', 'admiral', (m) => {
      m.position.set(CUT_OFFSET_X, 3.1, -6.5);
      m.rotation.y = yawToDir(0, -1);
      m.scale.setScalar(1.28);
    }, tok);
    cinema._spawn('relic_special_compass.glb', 'admCompass', (m) => {
      m.position.set(CUT_OFFSET_X + 0.32, 4.35, -7.2);
      m.scale.setScalar(1.75);
      const lid = findNode(m, 'Lid_Pivot');
      if (lid) lid.rotation.x = -1.75;
    }, tok);
    return;
  }

  // ── E01: THE GRAVEYARD OF EXPLORERS (Erased Sea Wrecks + Pinned Circular Chart + Bell Buoy!) ──
  if (type === 'explorer_wrecks') {
    cinema.stageWaterMat.color.set(0x03060a);
    cinema._waterAmp = 0.14;
    cinema.ambLight.color.set(0x526274);
    cinema.ambLight.intensity = 0.92;
    cinema.keyLight.color.set(0xb8cde0);
    cinema.keyLight.intensity = 1.5;

    cinema._spawn('landmark_erased_wrecks.glb', 'wrecks', (m) => {
      m.position.set(0, -0.1, -2.0);
      m.scale.setScalar(1.15);
    }, tok);
    cinema._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
      m.position.set(-14.0, 0.15, 8.0);
      m.rotation.y = yawToDir(0.2, -1);
    }, tok);
    addParticles(cinema, 35, 0.06, [0x94a3b8, 0x64748b], { cx: 0, y0: 0.5, cz: -2, wx: 22, wy: 7, wz: 22 });
    return;
  }

  // ── E02: THE SCARRED HILT (Aboard The Peacekeeper + White Flares + Scarred Cadryla Crest!) ──
  if (type === 'scarred_hilt') {
    cinema.stageWaterMat.color.set(0x04070d);
    cinema._waterAmp = 0.24;
    cinema.ambLight.color.set(0x6e829c);
    cinema.ambLight.intensity = 1.0;
    cinema.keyLight.color.set(0xeef6ff);
    cinema.keyLight.intensity = 2.0;

    cinema._spawn('ship_peacekeeper_flagship.glb', 'pk', (m) => {
      m.position.set(0, 0.15, 0);
      m.rotation.y = yawToDir(0, -1);
    }, tok);
    cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Admiral_Root', 'admiral', (m) => {
      m.position.set(0, 2.85, -8.5);
      m.rotation.y = yawToDir(0, 1); // Facing stern/camera along clean white deck
      m.scale.setScalar(1.35);
    }, tok);
    cinema._spawnSub('prop_blade_of_justice.glb', 'Blade_Of_Justice_Root', 'blade', (m) => {
      m.position.set(0.62, 4.15, -7.85);
      m.rotation.set(0.22, 0.15, -0.15);
      m.scale.setScalar(1.9);
    }, tok);
    // Scarred crimson/cyan gouge highlight right across the steel hilt guard!
    const scarGlow = cinema._makeShockRing(0xe2e8f0, 0.06, 0.24, 0.85);
    scarGlow.position.set(0.62, 4.30, -7.62);
    grp.add(scarGlow);
    cinema.fxNodes.scarGlow = scarGlow;

    // White signal flares arcing skyward out of the fog
    cinema.fxNodes.flares = [];
    for (let i = 0; i < 3; i++) {
      const fl = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.32, 1),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      fl.userData = { ph: i / 3, side: i === 1 ? -1 : 1 };
      grp.add(fl);
      cinema.fxNodes.flares.push(fl);
    }
    return;
  }

  // ── E03: THE IRON HORIZON (Arrival at The End Fortress!) ──
  if (type === 'the_end_fortress') {
    cinema.stageWaterMat.color.set(0x04070e);
    cinema._waterAmp = 0.34;
    cinema.ambLight.color.set(0x606e82);
    cinema.ambLight.intensity = 1.05;
    cinema.keyLight.color.set(0xcfdceb);
    cinema.keyLight.intensity = 1.7;

    cinema._spawn('landmark_the_end_fortress.glb', 'fortress', (m) => {
      m.position.set(0, -0.35, -30.0);
      m.scale.setScalar(1.35);
    }, tok);
    cinema._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
      m.position.set(0, 0.2, 14.0);
      m.rotation.y = yawToDir(0, -1); // Holding course straight at the dam!
    }, tok);

    // Volumetric twin searchlight beams mounted directly in stage space aligned with the towers
    const beamL = cinema._makeLightCone(0xf0f8ff, 0.65, 5.8, 38, 0.20);
    beamL.position.set(-16.0, 14.5, -14.0);
    beamL.rotation.set(1.12, 0.2, 0.15);
    const beamR = cinema._makeLightCone(0xf0f8ff, 0.65, 5.8, 38, 0.20);
    beamR.position.set( 16.0, 14.5, -14.0);
    beamR.rotation.set(1.12, -0.2, -0.15);
    grp.add(beamL, beamR);
    cinema.fxNodes.beamL = beamL;
    cinema.fxNodes.beamR = beamR;
    return;
  }

  // ── E04: THE VAULT OF UNBURNED HISTORY + SHARP WHITE SEARCHLIGHT CUT! ──
  if (type === 'vault_history') {
    cinema.stageWater.visible = false;
    cinema.ambLight.color.set(0x3a3248);
    cinema.ambLight.intensity = 0.72;
    cinema.keyLight.color.set(0xffd27a);
    cinema.keyLight.intensity = 1.25;
    cinema.accentLight.color.set(0xfbbf24);
    cinema.accentLight.intensity = 12.0;
    cinema.accentLight.position.set(0, 3.6, -5.0);

    cinema._spawn('scene_underground_hallway.glb', 'vault', (m) => { m.position.set(0, 0, 0); }, tok);

    // Stacked unburned forbidden tomes along both flanks of the Vault!
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -1.5 - Math.floor(i / 2) * 1.1;
      addBox(grp, 0.95, 1.8 + (i % 3) * 0.4, 0.72, 0x3b281c, side * 3.1, 0.9, z, 0.88);
    }

    // Soul-transfer pale light beam shimmering across the stone Cadryla relief
    const reliefGlow = cinema._makeShockRing(0x67e8f9, 0.25, 1.65, 0.55);
    reliefGlow.position.set(0, 3.2, -7.2);
    grp.add(reliefGlow);
    cinema.fxNodes.reliefGlow = reliefGlow;
    addParticles(cinema, 36, 0.05, [0xfbbf24, 0x67e8f9], { cx: 0, y0: 0.4, cz: -5.8, wx: 7.5, wy: 5.4, wz: 4.0 });

    // Beat 4 SHARP CUT set at X = CUT_OFFSET_X: Carybrl Bow pinned in blinding white searchlight!
    cinema._spawn('carybrl_bow_deck.glb', 'cutBow', (m) => { m.position.set(CUT_OFFSET_X, 0, 0); }, tok);
    cinema._spawn('char_vice_captain_thalori.glb', 'cutVc', (m) => {
      m.position.set(CUT_OFFSET_X - 0.5, 0.35, -2.2);
      m.rotation.y = yawToDir(0, -1);
    }, tok);
    const pinCone = cinema._makeLightCone(0xffffff, 0.6, 4.8, 18, 0.45);
    pinCone.position.set(CUT_OFFSET_X, 5.2, -5.2);
    pinCone.rotation.x = 0.72;
    grp.add(pinCone);
    cinema.fxNodes.pinCone = pinCone;
    cinema.fxNodes.cutFired = false;
    return;
  }

  // ── F01_WAR: THE BATTLE OF THE END (Multi-Shot Fortress Siege + Chains + Thalori Might + Breakthrough!) ──
  if (type === 'battle_the_end') {
    cinema.stageWaterMat.color.set(0x09101a);
    cinema._waterAmp = 0.72;
    cinema.ambLight.color.set(0x6a3c32);
    cinema.ambLight.intensity = 1.15;
    cinema.keyLight.color.set(0xffaa5c);
    cinema.keyLight.intensity = 2.4;
    cinema.accentLight.color.set(0xff5518);
    cinema.accentLight.intensity = 12.0;
    cinema.accentLight.position.set(0, 6.0, -10.0);

    cinema._spawn('landmark_the_end_fortress.glb', 'fortress', (m) => {
      m.position.set(0, -0.35, -28.0);
      m.scale.setScalar(1.38);
    }, tok);
    cinema._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
      m.position.set(0, 0.2, 11.0);
      m.rotation.y = yawToDir(0, -1);
    }, tok);
    cinema._spawn('ship_wg_warship.glb', 'flagship', (m) => {
      m.position.set(-14.0, 0.2, -9.5);
      m.rotation.y = yawToDir(0.5, 1);
      m.scale.setScalar(0.95);
    }, tok);
    cinema._spawn('ship_wg_warship.glb', 'escortR', (m) => {
      m.position.set(15.5, 0.2, -11.5);
      m.rotation.y = yawToDir(-0.5, 1);
      m.scale.setScalar(0.82);
    }, tok);

    // Beat 1 Close-Up Waterline Set at X = CUT_OFFSET_X: Massive Iron Chains + Vice Captain Thalori ripping steel apart!
    cinema._spawn('char_vice_captain_thalori.glb', 'vcThalori', (m) => {
      m.position.set(CUT_OFFSET_X, 0.55, 0.0);
      m.rotation.y = yawToDir(0, 1);
      m.scale.setScalar(1.32);
    }, tok);
    const chainMat = new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.45, metalness: 0.85, flatShading: true });
    cinema.fxNodes.chainHalfL = new THREE.Group();
    cinema.fxNodes.chainHalfR = new THREE.Group();
    for (let k = 0; k < 7; k++) {
      const l1 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 6, 10), chainMat);
      l1.position.set(-0.2 - k * 0.48, 1.55, 0.45);
      l1.rotation.y = (k % 2) * Math.PI * 0.5;
      cinema.fxNodes.chainHalfL.add(l1);
      const l2 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 6, 10), chainMat);
      l2.position.set(0.2 + k * 0.48, 1.55, 0.45);
      l2.rotation.y = (k % 2) * Math.PI * 0.5;
      cinema.fxNodes.chainHalfR.add(l2);
    }
    cinema.fxNodes.chainHalfL.position.set(CUT_OFFSET_X, 0, 0);
    cinema.fxNodes.chainHalfR.position.set(CUT_OFFSET_X, 0, 0);
    grp.add(cinema.fxNodes.chainHalfL, cinema.fxNodes.chainHalfR);

    const tearRing = cinema._makeShockRing(0x38bdf8, 0.15, 2.5, 0.0);
    tearRing.position.set(CUT_OFFSET_X, 1.6, 0.5);
    grp.add(tearRing);
    cinema.fxNodes.tearRing = tearRing;

    // Beat 2 Stern Helm Cut at X = CABIN_OFFSET_X: Unblinking Captain gripping the wheel through embers!
    cinema._spawn('carybrl_stern_deck.glb', 'cutStern', (m) => { m.position.set(CABIN_OFFSET_X, 0, 0); }, tok);
    cinema._spawn('char_captain.glb', 'cutCap', (m) => {
      m.position.set(CABIN_OFFSET_X + 0.45, 0.25, 0.15);
      m.rotation.y = yawToDir(0, -1);
    }, tok);

    // Slow glowing cannonball arcs + battle fireballs & smoke
    cinema.fxNodes.shells = [];
    for (let i = 0; i < 10; i++) {
      const sh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.36, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffbb44 : 0xff4d18 })
      );
      sh.userData = { ph: i / 10, fromLeft: i % 2 === 0 };
      grp.add(sh);
      cinema.fxNodes.shells.push(sh);
    }
    addParticles(cinema, 64, 0.48, [0xff6b22, 0xfbbf24, 0x1e1b1a], { cx: 0, y0: 1.0, cz: -12, wx: 34, wy: 12, wz: 28 });
    return;
  }

  // ── F02_ID: CARYBRL IDENTIFIED (Smoking Ramparts + Exposed Carved CARYBRL Plaque + White Flare!) ──
  if (type === 'carybrl_alert') {
    cinema.stageWaterMat.color.set(0x0b1626);
    cinema._waterAmp = 0.24;
    cinema.ambLight.color.set(0x7c96b8);
    cinema.ambLight.intensity = 1.05;
    cinema.keyLight.color.set(0xdbeafe);
    cinema.keyLight.intensity = 1.8;

    cinema._spawn('landmark_the_end_fortress.glb', 'fortress', (m) => {
      m.position.set(0, -0.35, -24.0);
      m.scale.setScalar(1.25);
    }, tok);
    for (let i = 0; i < 3; i++) {
      cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', `wg${i}`, (m) => {
        m.position.set(-2.2 + i * 2.2, 0.65, 2.2);
        facePoint(m, 0.0, 4.5);
      }, tok);
    }

    // Scorched floating stern board with burned disguise cloth peeling off to reveal "CARYBRL"
    const plaqueCvs = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    let plaqueMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.85 });
    if (plaqueCvs) {
      plaqueCvs.width = 512; plaqueCvs.height = 160;
      const g = plaqueCvs.getContext('2d');
      g.fillStyle = '#382214'; g.fillRect(0, 0, 512, 160);
      g.strokeStyle = '#d4a656'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 140);
      g.fillStyle = '#f5d482'; g.font = 'bold 76px Georgia, serif'; g.textAlign = 'center';
      g.fillText('C A R Y B R L', 256, 106);
      const tex = new THREE.CanvasTexture(plaqueCvs);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      plaqueMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 });
    }
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 0.25), plaqueMat);
    plank.position.set(0, 0.45, 4.5);
    plank.rotation.x = -0.35;
    grp.add(plank);
    cinema.fxNodes.plank = plank;

    const burnCloth = addBox(grp, 3.5, 1.12, 0.06, 0x2a5e8a, 0, 0.56, 4.65, 0.92);
    burnCloth.rotation.x = -0.35;
    cinema.fxNodes.burnCloth = burnCloth;

    const flare = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    flare.position.set(0, 1.2, -16.0);
    grp.add(flare);
    cinema.fxNodes.flare = flare;
    addParticles(cinema, 40, 0.45, [0x242830, 0x475569, 0xf97316], { cx: 0, y0: 1.5, cz: -14, wx: 26, wy: 9, wz: 12 });
    return;
  }

  // ── F03_GATE: BLOCKED BY THE UNDERWATER GATE ──
  if (type === 'blocked_gate') {
    cinema.stageWaterMat.color.set(0x062040);
    cinema.stageWaterMat.transparent = true;
    cinema.stageWaterMat.opacity = 0.72;
    cinema._waterAmp = 0.65;
    cinema.ambLight.color.set(0x52b6d8);
    cinema.ambLight.intensity = 1.1;
    cinema.keyLight.color.set(0x88e8ff);
    cinema.keyLight.intensity = 2.0;

    cinema._spawn('landmark_underwater_gate.glb', 'gate', (m) => {
      m.position.set(0, -11.5, -14.0);
      m.scale.setScalar(1.35);
    }, tok);
    cinema._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
      m.position.set(0, 0.4, 2.5);
      m.rotation.y = yawToDir(0, -1);
    }, tok);

    const pushWave = cinema._makeShockRing(0x38bdf8, 0.8, 9.5, 0.0);
    pushWave.rotation.x = -Math.PI * 0.5;
    pushWave.position.set(0, 0.45, -2.0);
    grp.add(pushWave);
    cinema.fxNodes.pushWave = pushWave;

    cinema._spawnCabinCutSet(tok, { diary: true, captain: true, vcDoorway: true });
    return;
  }

  // ── F04_SEER: THE PALE DRIFT & THE VERETH SEER (4th-Wall Stare + Knot Unravel!) ──
  if (type === 'vereth_seer') {
    cinema.stageWaterMat.color.set(0x071832);
    cinema._waterAmp = 0.14;
    cinema.ambLight.color.set(0xa4b4cc);
    cinema.ambLight.intensity = 1.05;
    cinema.keyLight.color.set(0xffda8c);
    cinema.keyLight.intensity = 1.85;

    // Beat 0: Moving Island Pale Drift glowing with 7 warm amber lanterns beside Carybrl!
    cinema._spawn('landmark_pale_drift_island.glb', 'paleDrift', (m) => {
      m.position.set(16.0, -0.3, -12.0);
      m.scale.setScalar(1.18);
    }, tok);
    cinema._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
      m.position.set(-7.5, 0.15, 4.0);
      m.rotation.y = yawToDir(0.25, -1);
    }, tok);

    // Beats 1–4: Inside the Dead-Quiet Cabin with Captain, Blank Diary, Vereth Seer & Doorway Vice Captain!
    cinema._spawnCabinCutSet(tok, { diary: true, captain: true, vcDoorway: true });
    cinema._spawn('char_vereth_seer.glb', 'seer', (m) => {
      // Seated/standing across Captain's desk inside cutCabin (at CABIN_OFFSET_X), facing Captain!
      m.position.set(CABIN_OFFSET_X + 0.68, -0.18, -0.22);
      m.rotation.y = yawToDir(0, 1); // Facing Captain (+Z) initially, then turns head straight to Camera on Beat 2!
    }, tok);
    cinema._spawn('char_vice_captain_thalori.glb', 'cutVcThalori', (m) => {
      m.position.set(CABIN_OFFSET_X - 1.35, 0.0, 1.25);
      m.rotation.y = yawToDir(2.03, 0.27);
      m.visible = false;
    }, tok);

    // Dark Overwritten Knot smoke particles peeling off the Cursed Diary on Beat 3!
    addParticles(cinema, 34, 0.042, [0x141018, 0xf5b841, 0xfef08a], {
      cx: CABIN_OFFSET_X + 0.68, y0: 0.92, cz: 0.78, wx: 0.55, wy: 0.75, wz: 0.45,
    }, (p) => { p.visible = false; });
    return;
  }

  // ── F05_DIVE: THE DIVE BENEATH THE SEA ("Cadryla" -> Gate Opens -> Submerge!) ──
  if (type === 'underwater_dive') {
    cinema.stageWaterMat.color.set(0x052842);
    cinema._waterAmp = 0.22;
    cinema.ambLight.color.set(0x38c8e8);
    cinema.ambLight.intensity = 1.2;
    cinema.keyLight.color.set(0x88f4ff);
    cinema.keyLight.intensity = 2.1;
    cinema.accentLight.color.set(0x22d3ee);
    cinema.accentLight.intensity = 11.0;
    cinema.accentLight.position.set(0, 2.0, -10.0);

    cinema._spawn('carybrl_bow_deck.glb', 'bow', (m) => { m.position.set(0, 0.3, 6.0); }, tok);
    cinema._spawn('char_vice_captain_thalori.glb', 'vcThalori', (m) => {
      m.position.set(0.0, 0.65, 2.4);
      m.rotation.y = yawToDir(0, -1); // Stepping to figurehead facing forward (-Z)!
      m.scale.setScalar(1.18);
    }, tok);
    cinema._spawn('landmark_underwater_gate.glb', 'gate', (m) => {
      m.position.set(0, -8.5, -18.0);
      m.scale.setScalar(1.45);
    }, tok);

    const pulseRing = cinema._makeShockRing(0x38f2ff, 0.25, 4.5, 0.0);
    pulseRing.position.set(0, 1.5, -12.0);
    grp.add(pulseRing);
    cinema.fxNodes.pulseRing = pulseRing;

    // Silver bubble rush past Cabin glass on Beat 2!
    addParticles(cinema, 72, 0.09, [0xe0faff, 0x67e8f9, 0x22d3ee], { cx: 0, y0: -6, cz: -4, wx: 22, wy: 18, wz: 22 });
    return;
  }

  // ── F06_HOME: THE RUINED WARRIOR COUNTRY (Dry Stone under Reverse Curse!) ──
  if (type === 'sunken_homeland') {
    cinema.stageWaterMat.color.set(0x04283b);
    cinema._waterAmp = 0.08;
    cinema.ambLight.color.set(0x42b8d8);
    cinema.ambLight.intensity = 1.25;
    cinema.keyLight.color.set(0x98eeff);
    cinema.keyLight.intensity = 1.95;

    cinema._spawn('landmark_sunken_citadel.glb', 'citadel', (m) => {
      m.position.set(0, -0.25, -8.0);
      m.scale.setScalar(1.22);
    }, tok);
    cinema._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
      m.position.set(-10.5, 0.15, 7.5);
      m.rotation.y = yawToDir(0.5, -0.8);
      m.scale.setScalar(0.88);
    }, tok);
    // Dry stone gangplank pier + Captain stepping off onto solid dry stone (NO wave pushback!)
    addBox(grp, 2.2, 0.18, 6.2, 0x6c4c2e, -3.6, 0.85, 5.2, 0.88);
    cinema._spawn('char_captain.glb', 'cap', (m) => {
      m.position.set(-3.6, 0.94, 6.8);
      m.rotation.y = yawToDir(0, -1); // Walks NOSE-FIRST down gangplank onto dry stone (-Z)!
    }, tok);
    cinema._spawn('char_vice_captain_thalori.glb', 'vc', (m) => {
      m.position.set(-1.6, 0.65, 1.4);
      facePoint(m, -3.6, 2.5);
    }, tok);

    // Liquid-glass cyan ocean ceiling dome overhead + falling cyan bioluminescent snow!
    const dome = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshBasicMaterial({ color: 0x0b5878, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    dome.rotation.x = Math.PI * 0.5;
    dome.position.set(0, 26, -6);
    grp.add(dome);
    addParticles(cinema, 70, 0.085, [0x67e8f9, 0xa5f3fc, 0x22d3ee], { cx: 0, y0: 0.5, cz: -4, wx: 36, wy: 24, wz: 34 });
    return;
  }

  // ── F07_HALL: THE GUARDIAN'S HALL & AMBUSH ──
  if (type === 'guardian_ambush') {
    cinema.stageWater.visible = false;
    cinema.ambLight.color.set(0x3a4a62);
    cinema.ambLight.intensity = 0.85;
    cinema.keyLight.color.set(0xffc978);
    cinema.keyLight.intensity = 1.65;
    cinema.accentLight.color.set(0xf59e0b);
    cinema.accentLight.intensity = 12.0;
    cinema.accentLight.position.set(0, 5.2, -10.0);
    cinema.accentLight2.color.set(0x38bdf8);
    cinema.accentLight2.intensity = 6.5;
    cinema.accentLight2.position.set(0, 6.5, 4.0);

    cinema._spawn('scene_guardian_hall.glb', 'hall', (m) => { m.position.set(0, 0, 0); }, tok);
    cinema._spawn('char_captain.glb', 'cap', (m) => {
      m.position.set(-1.1, 0.0, 4.5);
      m.rotation.y = yawToDir(0, -1); // Facing empty throne (-Z)
    }, tok);
    cinema._spawn('char_vice_captain_thalori.glb', 'vc', (m) => {
      m.position.set(1.1, 0.0, 4.2);
      m.rotation.y = yawToDir(0, -1);
    }, tok);

    // 8 World Government ambush soldiers stepping out of colonnade arches!
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -6.5 + Math.floor(i / 2) * 4.2;
      cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', `wg${i}`, (m) => {
        m.position.set(side * 8.2, 0.0, z);
        facePoint(m, 0.0, 3.5);
        m.userData.side = side;
      }, tok);
    }

    // 4 Battered Thalori Warrior Clan Remnants surging forward from rear shadows on Beat 2!
    for (let i = 0; i < 4; i++) {
      cinema._spawn('char_vice_captain_thalori.glb', `clan${i}`, (m) => {
        m.position.set(-3.6 + i * 2.4, 0.0, 12.5);
        m.rotation.y = yawToDir(0, -1);
        m.scale.setScalar(0.96);
        m.visible = false;
      }, tok);
    }
    addParticles(cinema, 42, 0.06, [0xf59e0b, 0x67e8f9], { cx: 0, y0: 0.8, cz: -4, wx: 18, wy: 10, wz: 24 });
    return;
  }

  // ── F08_BLOW: THE GIANT KEY & THE FATAL BLOW ──
  if (type === 'giant_key_blow') {
    cinema.stageWater.visible = false;
    cinema.ambLight.color.set(0x3c1e28);
    cinema.ambLight.intensity = 0.82;
    cinema.keyLight.color.set(0xffb466);
    cinema.keyLight.intensity = 1.9;
    cinema.accentLight.color.set(0xf59e0b);
    cinema.accentLight.intensity = 14.0;
    cinema.accentLight.position.set(0, 7.5, -14.0);
    cinema.accentLight2.color.set(0xdc2626);
    cinema.accentLight2.intensity = 9.0;
    cinema.accentLight2.position.set(0, 2.5, 0.0);

    cinema._spawn('scene_guardian_hall.glb', 'hall', (m) => { m.position.set(0, 0, 0); }, tok);
    cinema._spawn('char_vice_captain_thalori.glb', 'vc', (m) => {
      m.position.set(-2.2, 0.0, 0.8);
      facePoint(m, 2.2, -0.8);
      m.scale.setScalar(1.12);
    }, tok);
    cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Admiral_Root', 'admiral', (m) => {
      m.position.set(2.2, 0.0, -0.8);
      facePoint(m, -2.2, 0.8);
      m.scale.setScalar(1.24);
    }, tok);
    cinema._spawnSub('prop_blade_of_justice.glb', 'Blade_Of_Justice_Root', 'blade', (m) => {
      m.position.set(1.4, 1.35, -0.4);
      m.rotation.set(0.1, yawToDir(-1, 0.35), 0.15);
      m.scale.setScalar(1.55);
    }, tok);
    cinema._spawn('char_captain.glb', 'cap', (m) => {
      m.position.set(-3.2, 0.0, 5.2);
      facePoint(m, 0.2, 0.0);
    }, tok);

    const clashRing = cinema._makeShockRing(0xfef08a, 0.15, 2.4, 0.0);
    clashRing.position.set(0.0, 1.45, 0.0);
    grp.add(clashRing);
    cinema.fxNodes.clashRing = clashRing;

    const keyHalo = cinema._makeShockRing(0xf5b841, 0.5, 6.2, 0.0);
    keyHalo.position.set(0.0, 7.6, -18.5);
    grp.add(keyHalo);
    cinema.fxNodes.keyHalo = keyHalo;

    addParticles(cinema, 48, 0.065, [0xfbbf24, 0xef4444, 0x38bdf8], { cx: 0, y0: 0.6, cz: -2, wx: 16, wy: 10, wz: 18 });
    return;
  }

  // ── F09_WHY: THE BORROWED FACE & THE UNANSWERED "WHY?" -> WAKE-UP RESET! ──
  if (type === 'final_why') {
    cinema.stageWater.visible = false;
    cinema.ambLight.color.set(0x2c2434);
    cinema.ambLight.intensity = 0.78;
    cinema.keyLight.color.set(0xf8fafc);
    cinema.keyLight.intensity = 1.8;
    cinema.accentLight.color.set(0xc084fc);
    cinema.accentLight.intensity = 10.0;
    cinema.accentLight.position.set(0, 2.8, 0.0);

    cinema._spawn('scene_guardian_hall.glb', 'hall', (m) => { m.position.set(0, 0, 0); }, tok);
    cinema._spawn('char_captain.glb', 'cap', (m) => {
      // Fallen on stone floor at center-front
      m.position.set(0.0, 0.25, 2.6);
      m.rotation.set(-Math.PI * 0.48, 0.0, 0.0);
    }, tok);
    cinema._spawn('char_vice_captain_thalori.glb', 'vcThalori', (m) => {
      m.position.set(-1.3, 0.0, -1.2);
      facePoint(m, 1.3, -1.2);
      m.scale.setScalar(1.12);
    }, tok);
    cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Admiral_Root', 'admDead', (m) => {
      m.position.set(1.3, 0.0, -1.2);
      facePoint(m, -1.3, -1.2);
      m.scale.setScalar(1.22);
    }, tok);
    // Vice Captain wearing the borrowed White Admiral Coat & face standing over the Captain (Beats 2-3!)
    cinema._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Admiral_Root', 'vcBorrowed', (m) => {
      m.position.set(0.0, 0.0, 0.65);
      facePoint(m, 0.0, 2.6); // Looking straight down at Captain (+Z)!
      m.scale.setScalar(1.26);
      m.visible = false;
    }, tok);
    cinema._spawnSub('prop_blade_of_justice.glb', 'Blade_Of_Justice_Root', 'blade', (m) => {
      m.position.set(0.55, 2.15, 0.95);
      m.rotation.set(-0.55, 0.0, 0.12);
      m.scale.setScalar(1.45);
      m.visible = false;
    }, tok);

    // Glowing Golden Key of SoarT drawn from the Captain's chest
    const keyProp = new THREE.Group();
    const kMat = new THREE.MeshStandardMaterial({ color: 0xf5b841, emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 1.8, roughness: 0.25, metalness: 0.85 });
    const kRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 12), kMat);
    const kShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 6), kMat);
    kShaft.position.y = -0.34;
    keyProp.add(kRing, kShaft);
    keyProp.position.set(-0.42, 1.35, 1.45);
    keyProp.visible = false;
    grp.add(keyProp);
    cinema.fxNodes.keyProp = keyProp;

    // Subtle Thalori cyan-violet eye glimmer visible on Beat 3 push-in!
    const eyeShimmer = cinema._makeShockRing(0x67e8f9, 0.02, 0.16, 0.0);
    eyeShimmer.position.set(0.0, 2.02, 0.82);
    grp.add(eyeShimmer);
    cinema.fxNodes.eyeShimmer = eyeShimmer;

    addParticles(cinema, 42, 0.06, [0xc084fc, 0xfde68a, 0x67e8f9], { cx: 0, y0: 0.4, cz: -1.0, wx: 5.5, wy: 3.5, wz: 4.5 });
  }
}

/* ── 2. ANIMATE ENDGAME DIORAMA & CAMERA ────────────────────────────────── */

export function animateEndgameDiorama(cinema, fi, u, prog, dt, t, camera, audioEngine) {
  const type = cinema.orb.sceneType;
  const sz = STAGE_Z;
  const a = cinema.actors;
  const fx = cinema.fxNodes;
  camera.fov = 44;

  // ── OLD MAN SHARDS (S01..S04 — NO Reverse Compass flip!) ──
  if (type === 'old_man_shard') {
    cinema.stageWater.visible = false;
    const bgHex = { S01: '#0d0914', S02: '#07101a', S03: '#14080a', S04: '#090a16' }[cinema.orb.id] || '#0b0812';
    cinema._setStageAtmosphere(bgHex, 0.017);

    const spotX = fi === 0 ? (-2.8 + u * 5.6) : fi === 1 ? (2.6 - u * 5.2) : (-0.8 + u * 1.6);
    cinema.accentLight.position.set(spotX, 3.6, -5.2);
    cinema.accentLight.intensity = 11.0 + Math.sin(t * 5.5) * 1.8;
    if (fx.spotCone) {
      fx.spotCone.position.x = spotX;
      fx.spotCone.rotation.z = -spotX * 0.08;
    }
    if (a.shardBlade) a.shardBlade.rotation.y = t * 0.55;
    cinema.fxParticles.forEach((p) => {
      p.position.y += dt * p.userData.spd * 0.7;
      if (p.position.y > 6.2) p.position.y = 0.2;
    });

    if (fi === 0) {
      camera.position.set(-2.0 + u * 3.8, 3.25, sz - 0.5 - u * 0.7);
      camera.lookAt(spotX * 0.45, 3.45, sz - 7.5);
    } else if (fi === 1) {
      camera.fov = 36;
      camera.position.set(2.2 - u * 4.4, 3.55, sz - 2.3);
      camera.lookAt(spotX * 0.5, 3.45, sz - 7.5);
    } else {
      camera.fov = 34;
      camera.position.set(0.0, 3.15 + u * 0.4, sz - 1.4 - u * 2.4);
      camera.lookAt(0.0, 3.35, sz - 7.5);
    }
    return;
  }

  // ── R01: THE UPROOTED GRAVEYARD ──
  if (type === 'reverse_graveyard') {
    cinema._setStageAtmosphere('#181b22', 0.017);
    cinema.fxParticles.forEach((p) => {
      p.position.y += dt * p.userData.spd * 0.55;
      if (p.position.y > 8.5) p.position.y = 2.5;
    });
    if (fi === 0) {
      camera.position.set(-5.8 + u * 5.2, 5.2 - u * 0.6, sz + 7.5 - u * 2.2);
      camera.lookAt(0.2, 3.2, sz + 0.2);
    } else if (fi === 1) {
      camera.fov = 36;
      camera.position.set(1.6 - u * 1.1, 4.1 - u * 0.35, sz + 3.2 - u * 1.2);
      camera.lookAt(0.45, 3.25, sz - 0.1);
    } else {
      camera.position.set(-2.5 + u * 4.5, 6.2 + u * 1.8, sz + 8.5 + u * 3.5);
      camera.lookAt(0.0, 3.1, sz - 1.5);
    }
    return;
  }

  // ── R02: BENEATH THE WANTED POSTER ──
  if (type === 'reverse_poster') {
    cinema.stageWater.visible = false;
    cinema._setStageAtmosphere('#14161c', 0.02);
    cinema.fxParticles.forEach((p) => {
      p.position.y -= dt * 7.2;
      if (p.position.y < 0.1) p.position.y = 7.2;
    });
    if (fx.posters) {
      fx.posters.forEach((pm, i) => {
        const drop = Math.max(0, Math.min(1, (prog - 0.16 - i * 0.12) * 2.6));
        pm.position.y = pm.userData.baseY - drop * 2.65;
        pm.position.z = 0.08 + drop * 0.85;
        pm.rotation.x = drop * 1.25;
        pm.rotation.z = (i - 1) * drop * 0.55;
      });
    }
    if (fi === 0) {
      camera.position.set(-1.4 + u * 2.8, 2.75, sz + 5.2 - u * 0.8);
      camera.lookAt(0, 2.5, sz);
    } else if (fi === 1) {
      camera.fov = 36;
      camera.position.set(0.2 - u * 0.4, 2.6, sz + 4.4 - u * 1.3);
      camera.lookAt(0, 2.55, sz);
    } else {
      camera.fov = 34;
      camera.position.set(0.0, 2.55, sz + 3.1 - u * 0.6);
      camera.lookAt(0, 2.55, sz);
    }
    return;
  }

  // ── R03: THE BURNING MASK VILLAGE ──
  if (type === 'burning_masks') {
    cinema._setStageAtmosphere('#1a0a0c', 0.017);
    cinema.accentLight.intensity = 9.5 + Math.sin(t * 11) * 2.2;
    if (fx.fireCore) {
      fx.fireCore.scale.set(1 + Math.sin(t * 13) * 0.15, 0.9 + Math.cos(t * 15) * 0.25, 1);
    }
    if (fx.maskFly) {
      const throwU = fi === 0 ? 0 : fi === 1 ? Math.min(1, u * 1.5) : 1;
      fx.maskFly.position.set(-1.5 + throwU * 1.65, 2.1 + Math.sin(throwU * Math.PI) * 1.15 - throwU * 0.8, 1.4 - throwU * 0.5);
      fx.maskFly.rotation.z = throwU * 7.5;
      fx.maskFly.visible = throwU < 0.95;
    }
    if (a.villager) {
      const charge = fi === 1 ? Math.max(0, (u - 0.38) / 0.62) : fi >= 2 ? 1 : 0;
      a.villager.position.x = -1.8 + charge * 2.9;
      a.villager.rotation.y = yawToDir(1, -0.1);
    }
    cinema.fxParticles.forEach((p) => {
      p.position.y += dt * p.userData.spd * 1.6;
      if (p.position.y > 7.8) p.position.y = 0.8;
    });
    if (fi === 0) {
      camera.position.set(-4.5 + u * 4.5, 4.2, sz + 9.5 - u * 2.5);
      camera.lookAt(0.0, 2.2, sz - 0.5);
    } else if (fi === 1) {
      camera.fov = 38;
      camera.position.set(0.2 + u * 1.2, 2.8, sz + 5.8 - u * 1.4);
      camera.lookAt(0.4, 1.9, sz + 1.0);
    } else {
      camera.position.set(2.5 + u * 4.5, 5.2 + u * 2.2, sz + 9.5 + u * 4.5);
      camera.lookAt(0.0, 2.6, sz - 2.5);
    }
    return;
  }

  // ── R04: THE BROKEN TEMPLE ──
  if (type === 'broken_temple') {
    cinema._setStageAtmosphere('#091418', 0.015);
    cinema.fxParticles.forEach((p) => {
      p.position.y += dt * p.userData.spd * 0.4;
      if (p.position.y > 6.5) p.position.y = 0.5;
    });
    if (fi === 0) {
      camera.position.set(-5.0 + u * 5.0, 4.4, sz + 9.5 - u * 2.8);
      camera.lookAt(0, 2.2, sz - 1.5);
    } else if (fi === 1) {
      camera.fov = 36;
      camera.position.set(1.8 - u * 3.4, 2.45, sz + 4.8 - u * 0.9);
      camera.lookAt(0, 1.55, sz + 0.4);
    } else {
      camera.position.set(5.5 + u * 2.5, 5.4, sz + 9.0);
      camera.lookAt(-6.5, 2.6, sz - 8.5);
    }
    return;
  }

  // ── R05: THE WOUNDED SIREN (Backward Vinyl Cut + Iron Prow Slicing Fog!) ──
  if (type === 'wounded_siren') {
    cinema.stageWater.visible = fi !== 1;
    cinema._setStageAtmosphere(fi === 1 ? '#121010' : '#051418', 0.016);
    if (a.peacekeeper) a.peacekeeper.position.set(-14.0 + prog * 12.0, 0.15, -24.0 + prog * 16.0);
    if (a.cutGramo) {
      const pl = findNode(a.cutGramo, 'Vinyl_Platter');
      if (pl) pl.rotation.y += dt * 4.5; // Spins BACKWARD!
    }
    cinema.fxParticles.forEach((p) => {
      p.position.y -= dt * p.userData.spd * 0.9;
      if (p.position.y < 0.2) p.position.y = 3.2;
    });
    if (fi === 0) {
      camera.position.set(-2.5 + u * 3.8, 3.8, sz + 6.4 - u * 1.4);
      camera.lookAt(0.25, 2.8, sz - 0.5);
    } else if (fi === 1) {
      camera.fov = 40;
      camera.position.set(CABIN_OFFSET_X + 0.6 - u * 1.2, 1.75, sz + 2.4 - u * 0.9);
      camera.lookAt(CABIN_OFFSET_X - 1.15, 1.2, sz - 0.8);
    } else {
      camera.position.set(5.5 - u * 4.0, 4.8, sz + 7.5);
      camera.lookAt(-2.5, 2.8, sz - 9.0);
    }
    return;
  }

  // ── R06: THE STOMPED OFFERING ──
  if (type === 'stomped_offering') {
    cinema._setStageAtmosphere('#0e141c', 0.018);
    if (fx.slCone) fx.slCone.rotation.z = 0.25 + Math.sin(t * 1.3) * 0.16;
    if (a.priest && fi >= 1) {
      a.priest.position.x = -0.5 - u * 2.8;
      a.priest.position.z = 0.8 - u * 1.4;
    }
    for (let i = 0; i < 4; i++) {
      if (a[`wg${i}`] && fi >= 1) a[`wg${i}`].position.x = (-1.5 + i * 1.15) - u * 2.2;
    }
    cinema.fxParticles.forEach((p) => { p.position.x += dt * 0.65; if (p.position.x > 6) p.position.x = -6; });
    if (fi === 0) {
      camera.position.set(4.5 - u * 3.0, 3.6, sz + 7.2 - u * 1.6);
      camera.lookAt(0, 1.4, sz + 0.6);
    } else if (fi === 1) {
      camera.position.set(-1.5 - u * 2.5, 3.1, sz + 5.8);
      camera.lookAt(-1.8, 1.6, sz + 0.2);
    } else {
      camera.fov = 38;
      camera.position.set(0.0, 2.2, sz + 7.8 - u * 1.2);
      camera.lookAt(0.0, 0.25, sz + 3.5);
    }
    return;
  }

  // ── R07: THE MARKED BODY ──
  if (type === 'marked_body') {
    cinema.stageWater.visible = false;
    cinema._setStageAtmosphere('#0a0e14', 0.022);
    if (fx.linen) {
      const pull = fi === 0 ? u * 0.65 : 0.72;
      fx.linen.position.x = -0.35 - pull * 0.55;
    }
    if (fx.browSeal) {
      fx.browSeal.material.opacity = 0.55 + Math.sin(t * 5.0) * 0.35;
      fx.browSeal.rotation.z = t * 1.4;
    }
    if (fi === 0) {
      camera.position.set(-2.6 + u * 2.4, 2.6, sz + 3.8 - u * 0.9);
      camera.lookAt(0.0, 1.15, sz);
    } else if (fi === 1) {
      camera.fov = 32;
      camera.position.set(0.68, 2.55 - u * 0.65, sz + 1.2 - u * 0.35);
      camera.lookAt(0.68, 1.32, sz);
    } else {
      camera.position.set(1.8 - u * 1.2, 2.15, sz + 3.4);
      camera.lookAt(0.25, 1.45, sz - 0.8);
    }
    return;
  }

  // ── R08: THE INTERROGATION ──
  if (type === 'crew_interrogation') {
    cinema.stageWater.visible = false;
    cinema._setStageAtmosphere('#080b10', 0.022);
    if (fx.hangCone) fx.hangCone.rotation.z = Math.sin(t * 1.4) * 0.08;
    if (fi === 0) {
      camera.position.set(-2.4 + u * 2.0, 2.1, sz + 4.4 - u * 1.0);
      camera.lookAt(0, 1.1, sz - 0.15);
    } else if (fi === 1) {
      camera.fov = 36;
      camera.position.set(1.9 - u * 1.3, 1.85, sz + 3.0 - u * 0.8);
      camera.lookAt(0, 1.2, sz + 0.1);
    } else {
      camera.position.set(0.0, 2.4 + u * 0.8, sz + 4.2 + u * 1.5);
      camera.lookAt(0, 1.0, sz - 0.4);
    }
    return;
  }

  // ── R09: THE SPY'S RECIPIENT (The White Admiral Coat!) ──
  if (type === 'admiral_receives') {
    cinema._setStageAtmosphere('#070a12', 0.018);
    if (a.admiral) {
      const z = -4.6 + Math.min(1, prog * 1.35) * 4.4;
      a.admiral.position.z = z;
      if (a.blade) a.blade.position.set(0.55, 1.85, z + 0.25);
    }
    cinema.fxParticles.forEach((p) => { p.position.x += dt * 0.45; if (p.position.x > 5) p.position.x = -5; });
    if (fi === 0) {
      camera.position.set(3.8 - u * 2.2, 2.4, sz + 5.8 - u * 1.5);
      camera.lookAt(0, 1.6, sz + 1.2);
    } else if (fi === 1) {
      camera.fov = 36;
      camera.position.set(-2.0 + u * 1.6, 2.1 + u * 0.65, sz + 3.8 - u * 0.9);
      camera.lookAt(0, 2.2, sz - 1.2);
    } else {
      camera.fov = 30;
      camera.position.set(1.6 - u * 0.5, 1.95, sz + 1.9 - u * 0.6);
      camera.lookAt(0.55, 1.85, sz - 0.15);
    }
    return;
  }

  // ── R10: THE FOREHEAD CHECKPOINTS ──
  if (type === 'checkpoints') {
    cinema._setStageAtmosphere('#141e28', 0.016);
    if (fi === 0) {
      camera.position.set(-5.8 + u * 4.8, 3.8, sz + 8.0 - u * 1.8);
      camera.lookAt(0, 1.6, sz + 0.4);
    } else if (fi === 1) {
      camera.fov = 36;
      camera.position.set(-0.6 + u * 2.6, 2.2, sz + 4.4);
      camera.lookAt(0.5, 1.75, sz + 0.15);
    } else {
      camera.position.set(4.5 + u * 2.5, 5.0, sz + 9.0 + u * 2.5);
      camera.lookAt(0, 1.6, sz);
    }
    return;
  }

  // ── R11: EXPOSED IN DAYLIGHT ──
  if (type === 'exposed_daylight') {
    cinema._setStageAtmosphere('#3a4854', 0.012);
    const transformed = fi >= 1 && u > 0.25 || fi >= 2;
    if (a.vcHuman) a.vcHuman.visible = !transformed;
    if (a.vcThalori) {
      a.vcThalori.visible = transformed;
      const run = fi === 1 ? Math.max(0, (u - 0.28) / 0.72) : fi >= 2 ? 1 : 0;
      a.vcThalori.position.x = -0.6 + run * 7.8;
      a.vcThalori.rotation.y = yawToDir(1, 0.15);
    }
    if (fx.burst) {
      const bU = fi === 1 ? Math.max(0, 1 - Math.abs(u - 0.28) * 6.0) : 0;
      fx.burst.material.opacity = bU * 0.9;
      fx.burst.scale.setScalar(0.6 + (1 - bU) * 2.4);
    }
    if (fi === 0) {
      camera.position.set(-4.8 + u * 3.2, 2.8, sz + 6.5 - u * 1.6);
      camera.lookAt(-0.8, 1.7, sz + 0.5);
    } else if (fi === 1) {
      camera.position.set(0.5 + u * 4.5, 3.0, sz + 6.2);
      camera.lookAt(1.5 + u * 4.0, 1.7, sz + 0.6);
    } else {
      camera.position.set(4.5 + u * 3.5, 4.8, sz + 11.5);
      camera.lookAt(8.5, 2.2, sz + 1.5);
    }
    return;
  }

  // ── R12: THE OBSESSED CAPTAIN ──
  if (type === 'obsessed_captain') {
    cinema.stageWater.visible = false;
    cinema._setStageAtmosphere('#120709', 0.022);
    cinema.accentLight.intensity = 8.0 + Math.sin(t * 7) * 1.8;
    if (fx.seal) fx.seal.scale.setScalar(fi >= 1 ? (1.0 + Math.sin(t * 6) * 0.12) : 1.0);
    cinema.fxParticles.forEach((p) => { p.position.y += dt * 0.6; if (p.position.y > 4.2) p.position.y = 0.8; });
    if (fi === 0) {
      camera.position.set(-2.2 + u * 2.0, 2.25, sz + 3.6 - u * 0.8);
      camera.lookAt(0, 1.35, sz - 0.5);
    } else if (fi === 1) {
      camera.fov = 32;
      camera.position.set(0.35, 2.15 - u * 0.45, sz + 1.85 - u * 0.55);
      camera.lookAt(0.05, 1.02, sz + 0.35);
    } else {
      camera.position.set(2.0 - u * 1.2, 2.1, sz + 3.4);
      camera.lookAt(0, 1.45, sz - 0.7);
    }
    return;
  }

  // ── R13: FIRST BLOOD AT SEA ──
  if (type === 'first_blood') {
    cinema._setStageAtmosphere('#3a5568', 0.011);
    if (a.cutter && fi >= 1) {
      a.cutter.rotation.z = (fi === 1 ? u : 1) * 0.32;
      a.cutter.position.y = 0.2 - (fi === 1 ? u : 1) * 0.7;
    }
    if (fx.shells) {
      fx.shells.forEach((sh) => {
        const sp = (t * 0.72 + sh.userData.ph) % 1;
        const x0 = sh.userData.dir > 0 ? -5.5 : 9.5;
        const x1 = sh.userData.dir > 0 ? 10.5 : -7.5;
        sh.position.set(x0 + (x1 - x0) * sp, 1.8 + Math.sin(sp * Math.PI) * 5.2, 3.0 - sp * 8.5);
      });
    }
    cinema.fxParticles.forEach((p) => {
      p.position.y += dt * p.userData.spd * 1.5;
      if (p.position.y > 11.0) p.position.y = 1.4;
    });
    if (fi === 0) {
      camera.position.set(-14.5 + u * 5.5, 6.2, sz + 15.5 - u * 3.0);
      camera.lookAt(0.0, 2.8, sz - 1.5);
    } else if (fi === 1) {
      camera.position.set(-1.5 + u * 7.5, 5.2, sz + 12.0 - u * 3.5);
      camera.lookAt(9.5, 3.2, sz - 5.5);
    } else {
      camera.position.set(4.0 + u * 5.0, 8.2 + u * 2.0, sz + 16.5);
      camera.lookAt(4.0, 3.2, sz - 5.0);
    }
    return;
  }

  // ── R14: TWO COMPASSES LOCK ──
  if (type === 'two_compasses') {
    cinema.stageWater.visible = fi !== 1;
    cinema._setStageAtmosphere(fi === 1 ? '#0e0a16' : '#0b182c', 0.014);
    if (a.carybrl) a.carybrl.position.z = 7.5 - prog * 11.0;
    if (a.cutCompass) {
      const n = findNode(a.cutCompass, 'Needle_Pivot');
      if (n) n.rotation.y = (1 - Math.min(1, u * 2.5)) * Math.PI; // Snaps dead straight north (0)!
    }
    if (a.admCompass) {
      const n2 = findNode(a.admCompass, 'Needle_Pivot');
      if (n2) n2.rotation.y = 0; // Exact same heading!
    }
    if (fi === 0) {
      camera.position.set(-11.0 + u * 6.0, 6.5, sz + 14.0 - u * 4.5);
      camera.lookAt(2.0, 4.2, sz - 6.0);
    } else if (fi === 1) {
      cinema._focusAnchorCompass(camera, u);
    } else {
      camera.fov = 36;
      camera.position.set(CUT_OFFSET_X + 2.4 - u * 1.4, 5.1 - u * 0.4, sz - 4.2 - u * 1.8);
      camera.lookAt(CUT_OFFSET_X + 0.2, 4.35, sz - 7.1);
    }
    return;
  }

  // ── E01: THE GRAVEYARD OF EXPLORERS ──
  if (type === 'explorer_wrecks') {
    cinema._setStageAtmosphere('#06080f', 0.019);
    if (a.carybrl) a.carybrl.position.z = 8.0 - prog * 12.0;
    if (a.wrecks) {
      const buoy = findNode(a.wrecks, 'Iron_Bell_Buoy');
      if (buoy) buoy.rotation.z = Math.sin(t * 1.6) * 0.14;
    }
    cinema.fxParticles.forEach((p) => { p.position.x += dt * 0.4; if (p.position.x > 11) p.position.x = -11; });
    if (fi === 0) {
      camera.position.set(-9.5 + u * 7.0, 5.2, sz + 12.5 - u * 3.5);
      camera.lookAt(0, 1.4, sz - 2.0);
    } else if (fi === 1) {
      camera.fov = 34;
      camera.position.set(1.8 - u * 1.4, 2.85 - u * 0.45, sz + 2.4 - u * 1.5);
      camera.lookAt(0.0, 1.75, sz - 2.2);
    } else {
      camera.position.set(6.5 - u * 2.5, 3.6, sz + 7.5);
      camera.lookAt(5.0, 1.5, sz - 3.5);
    }
    return;
  }

  // ── E02: THE SCARRED HILT ──
  if (type === 'scarred_hilt') {
    cinema._setStageAtmosphere('#080c14', 0.017);
    if (fx.flares) {
      fx.flares.forEach((fl) => {
        const fp = (t * 0.45 + fl.userData.ph) % 1;
        fl.position.set(fl.userData.side * (6 + fp * 6), 2.0 + Math.sin(fp * Math.PI) * 16.0, -14.0 - fp * 8.0);
      });
    }
    if (fx.scarGlow) {
      fx.scarGlow.material.opacity = 0.55 + Math.sin(t * 6.0) * 0.35;
      fx.scarGlow.scale.setScalar(0.85 + Math.sin(t * 4.0) * 0.25);
    }
    if (fi === 0) {
      camera.position.set(9.5 - u * 6.0, 6.2, sz + 12.5 - u * 6.5);
      camera.lookAt(0, 3.2, sz - 4.0);
    } else if (fi === 1) {
      camera.fov = 38;
      camera.position.set(-2.4 + u * 2.8, 5.1, sz - 2.5 - u * 1.5);
      camera.lookAt(0.2, 4.1, sz - 8.2);
    } else {
      camera.fov = 26;
      camera.position.set(1.55 - u * 0.45, 4.45, sz - 5.9 - u * 0.75);
      camera.lookAt(0.62, 4.25, sz - 7.85);
    }
    return;
  }

  // ── E03: THE IRON HORIZON (Arrival at The End) ──
  if (type === 'the_end_fortress') {
    cinema._setStageAtmosphere('#0a0e16', 0.014);
    if (a.carybrl) a.carybrl.position.z = 14.0 - prog * 14.0;
    if (fx.beamL) fx.beamL.rotation.y = 0.2 + Math.sin(t * 0.85) * 0.55;
    if (fx.beamR) fx.beamR.rotation.y = -0.2 - Math.sin(t * 0.85 + 0.9) * 0.55;
    if (fi === 0) {
      camera.position.set(-14.0 + u * 10.0, 8.5 + u * 4.5, sz + 24.0 - u * 6.0);
      camera.lookAt(0, 10.0, sz - 28.0);
    } else if (fi === 1) {
      camera.position.set(12.0 - u * 16.0, 11.5, sz + 8.0 - u * 6.0);
      camera.lookAt(0, 9.5, sz - 28.0);
    } else {
      camera.position.set(-7.5 + u * 3.5, 4.2, sz + 11.5 - u * 6.5);
      camera.lookAt(0, 6.5, sz - 26.0);
    }
    return;
  }

  // ── E04: VAULT OF UNBURNED HISTORY + SHARP SEARCHLIGHT CUT! ──
  if (type === 'vault_history') {
    const isCut = fi >= 4;
    cinema.stageWater.visible = isCut;
    cinema._setStageAtmosphere(isCut ? '#0a101a' : '#08070e', isCut ? 0.012 : 0.018);

    if (isCut) {
      if (!fx.cutFired) {
        fx.cutFired = true;
        if (audioEngine) audioEngine.triggerSearchlightCut();
      }
      if (u < 0.25) {
        cinema._flashColor = '#ffffff';
        cinema._flashAlpha = (1 - u / 0.25) * 0.92;
      }
      camera.fov = 38;
      camera.position.set(CUT_OFFSET_X + 2.8 - u * 2.2, 2.8, sz + 3.2 - u * 1.4);
      camera.lookAt(CUT_OFFSET_X - 0.3, 1.5, sz - 2.2);
      return;
    }

    cinema.accentLight.position.set(Math.sin(t * 0.7) * 2.2, 3.6, -5.0);
    if (fx.reliefGlow) {
      fx.reliefGlow.scale.setScalar(0.95 + Math.sin(t * 2.5) * 0.14);
      fx.reliefGlow.material.opacity = 0.42 + Math.sin(t * 3.0) * 0.2;
    }
    cinema.fxParticles.forEach((p) => { p.position.y += dt * 0.55; if (p.position.y > 5.8) p.position.y = 0.4; });

    if (fi === 0) {
      camera.position.set(0.0, 2.8, sz + 3.5 - u * 3.2);
      camera.lookAt(0, 2.8, sz - 7.2);
    } else if (fi === 1) {
      camera.fov = 36;
      camera.position.set(-2.2 + u * 4.4, 3.2, sz - 1.5);
      camera.lookAt(0, 3.2, sz - 7.2);
    } else if (fi === 2) {
      camera.fov = 34;
      camera.position.set(0.0, 3.2, sz - 1.8 - u * 2.0);
      camera.lookAt(0, 3.2, sz - 7.2);
    } else {
      camera.fov = 38;
      camera.position.set(0.0, 2.6 + u * 0.8, sz - 3.6 + u * 2.4);
      camera.lookAt(0, 3.0, sz - 7.2);
    }
    return;
  }

  // ── F01_WAR: THE BATTLE OF THE END (Fortress Siege -> Chains Ripped -> Helm -> Breakthrough!) ──
  if (type === 'battle_the_end') {
    cinema._setStageAtmosphere(fi === 3 ? '#0a162c' : '#18090c', fi === 3 ? 0.012 : 0.015);
    cinema.accentLight.intensity = 10.0 + Math.sin(t * 14) * 3.5;

    if (fx.shells) {
      fx.shells.forEach((sh) => {
        const sp = (t * 0.88 + sh.userData.ph) % 1;
        const sx = sh.userData.fromLeft ? (-16 + sp * 22) : (16 - sp * 22);
        sh.position.set(sx, 2.2 + Math.sin(sp * Math.PI) * 7.8, -24 + sp * 34);
      });
    }
    cinema.fxParticles.forEach((p) => { p.position.y += dt * p.userData.spd * 1.8; if (p.position.y > 14) p.position.y = 1.0; });

    if (fi === 0) {
      if (a.carybrl) a.carybrl.position.z = 12.0 - u * 7.0;
      camera.position.set(-14.0 + u * 11.0, 8.2, sz + 22.0 - u * 6.0);
      camera.lookAt(0, 5.5, sz - 16.0);
    } else if (fi === 1) {
      // Waterline close-up: Vice Captain Thalori ripping the iron chains apart!
      const snap = Math.max(0, (u - 0.35) / 0.65);
      if (fx.chainHalfL) { fx.chainHalfL.position.x = CUT_OFFSET_X - snap * 3.8; fx.chainHalfL.rotation.z = snap * 0.55; }
      if (fx.chainHalfR) { fx.chainHalfR.position.x = CUT_OFFSET_X + snap * 3.8; fx.chainHalfR.rotation.z = -snap * 0.55; }
      if (fx.tearRing) {
        fx.tearRing.material.opacity = snap > 0 ? (1 - snap) * 0.92 : 0;
        fx.tearRing.scale.setScalar(0.5 + snap * 3.2);
      }
      if (Math.abs(u - 0.38) < 0.08) { cinema._flashColor = '#7dd3fc'; cinema._flashAlpha = 0.65; }
      camera.fov = 38;
      camera.position.set(CUT_OFFSET_X + 1.8 - u * 3.6, 2.2, sz + 5.2 - u * 1.0);
      camera.lookAt(CUT_OFFSET_X, 1.55, sz + 0.3);
    } else if (fi === 2) {
      // Stern helm cut: Captain unblinking at the wheel while fortress flagship sinks!
      if (a.flagship) { a.flagship.rotation.z = u * 0.48; a.flagship.position.y = 0.2 - u * 1.8; }
      camera.fov = 38;
      camera.position.set(CABIN_OFFSET_X - 1.6 + u * 2.4, 2.2, sz + 3.2 - u * 0.8);
      camera.lookAt(CABIN_OFFSET_X + 0.4, 1.55, sz + 0.1);
    } else {
      // Breakthrough past the broken iron boom into glass-indigo Hidden Water!
      if (a.carybrl) a.carybrl.position.z = -12.0 - u * 28.0;
      if (a.fortress) {
        const boom = findNode(a.fortress, 'Harbor_Boom_Chain');
        if (boom) boom.position.y = -4.5;
      }
      camera.position.set(9.0 - u * 5.0, 6.2, sz - 6.0 - u * 18.0);
      camera.lookAt(0, 3.2, sz - 28.0 - u * 12.0);
    }
    return;
  }

  // ── F02_ID: CARYBRL IDENTIFIED ──
  if (type === 'carybrl_alert') {
    cinema._setStageAtmosphere('#0b1322', 0.015);
    if (fx.burnCloth && fi >= 1) {
      fx.burnCloth.position.y = 0.56 + (fi === 1 ? u : 1) * 1.4;
      fx.burnCloth.material.opacity = Math.max(0, 1 - (fi === 1 ? u : 1));
      fx.burnCloth.material.transparent = true;
    }
    if (fx.flare && fi >= 2) {
      fx.flare.position.y = 1.2 + u * 28.0;
      if (u < 0.2) { cinema._flashColor = '#e0f2fe'; cinema._flashAlpha = (1 - u / 0.2) * 0.5; }
    }
    cinema.fxParticles.forEach((p) => { p.position.y += dt * 1.1; if (p.position.y > 12) p.position.y = 1.5; });
    if (fi === 0) {
      camera.position.set(-7.5 + u * 6.5, 4.8, sz + 9.5 - u * 2.5);
      camera.lookAt(0, 3.2, sz - 12.0);
    } else if (fi === 1) {
      camera.fov = 34;
      camera.position.set(0.8 - u * 0.8, 2.35 - u * 0.45, sz + 8.6 - u * 1.4);
      camera.lookAt(0, 0.5, sz + 4.5);
    } else {
      camera.position.set(2.5, 3.2 + u * 5.0, sz + 6.0);
      camera.lookAt(0, 4.0 + u * 16.0, sz - 16.0);
    }
    return;
  }

  // ── F03_GATE: BLOCKED BY THE UNDERWATER GATE ──
  if (type === 'blocked_gate') {
    cinema.stageWater.visible = fi !== 2;
    cinema._setStageAtmosphere(fi === 2 ? '#0e0c14' : '#041226', 0.015);
    if (a.gate) {
      const eye = findNode(a.gate, 'Cadryla_Crest_Eye');
      if (eye) eye.rotation.z = t * 0.9;
    }
    if (fx.pushWave && fi === 1) {
      fx.pushWave.material.opacity = Math.sin(u * Math.PI) * 0.85;
      fx.pushWave.scale.setScalar(0.5 + u * 2.4);
      if (a.carybrl) {
        a.carybrl.position.z = 2.5 + u * 6.5;
        a.carybrl.rotation.x = Math.sin(u * Math.PI) * 0.22;
      }
    }
    if (fi === 0) {
      camera.position.set(-6.5 + u * 6.5, 5.2, sz + 11.0 - u * 4.5);
      camera.lookAt(0, -5.5, sz - 12.0);
    } else if (fi === 1) {
      camera.position.set(11.5 - u * 3.0, 5.6, sz + 12.0 + u * 4.0);
      camera.lookAt(0, 1.8, sz + 2.5);
    } else {
      camera.fov = 38;
      camera.position.set(CABIN_OFFSET_X + 0.2, 1.65, sz + 2.4 - u * 0.6);
      camera.lookAt(CABIN_OFFSET_X + 0.68, 1.05, sz + 0.78);
    }
    return;
  }

  // ── F04_SEER: THE PALE DRIFT & THE VERETH SEER (4th-Wall Stare + Knot Unravel!) ──
  if (type === 'vereth_seer') {
    const insideCabin = fi >= 1 && fi <= 3;
    cinema.stageWater.visible = !insideCabin;
    cinema._setStageAtmosphere(insideCabin ? '#0d0c16' : '#0b1426', insideCabin ? 0.014 : 0.017);

    // Beat 2: Vereth Seer slowly turns hooded head STRAIGHT INTO THE CAMERA (4th wall!)
    if (a.seer) {
      const head = findNode(a.seer, 'Head_Pivot') || findNode(a.seer, 'Head');
      if (head) {
        const stare = fi === 2 ? Math.min(1, u * 1.8) : 0;
        head.rotation.y = stare * -0.58;
        head.rotation.x = stare * -0.08;
      }
    }
    // Beat 3: Dark Overwritten Knot peels away in smoky golden wisps over the Diary!
    cinema.fxParticles.forEach((p) => {
      p.visible = fi === 3;
      if (p.visible) {
        const kp = (t * 0.65 + p.userData.ph) % 1;
        p.position.y = 0.92 + kp * 1.15;
        p.position.x = CABIN_OFFSET_X + 0.68 + Math.sin(t * 4 + p.userData.ph * 10) * (0.1 + kp * 0.35);
      }
    });
    // Beat 4: Vice Captain flickers between human & Thalori silhouette in doorway as Pale Drift fades!
    if (fi >= 4) {
      const flick = Math.sin(t * 22.0) > 0;
      if (a.cutVcDoor) a.cutVcDoor.visible = flick;
      if (a.cutVcThalori) a.cutVcThalori.visible = !flick;
      if (a.paleDrift) a.paleDrift.position.x = 16.0 + u * 22.0;
    }

    if (fi === 0) {
      if (a.paleDrift) a.paleDrift.position.x = 24.0 - u * 11.0;
      camera.position.set(-14.0 + u * 8.0, 5.4, sz + 15.0 - u * 3.5);
      camera.lookAt(6.0, 3.0, sz - 8.0);
    } else if (fi === 1) {
      camera.fov = 40;
      camera.position.set(CABIN_OFFSET_X - 1.2 + u * 0.6, 1.65, sz + 2.2 - u * 0.4);
      camera.lookAt(CABIN_OFFSET_X + 0.68, 1.15, sz + 0.25);
    } else if (fi === 2) {
      // Dead-quiet 4th-wall camera push toward the Seer's hooded gaze!
      camera.fov = 34;
      camera.position.set(CABIN_OFFSET_X - 0.85, 1.52, sz + 1.95 - u * 0.45);
      camera.lookAt(CABIN_OFFSET_X + 0.68, 1.38, sz - 0.22);
    } else if (fi === 3) {
      camera.fov = 30;
      camera.position.set(CABIN_OFFSET_X + 0.45, 1.78 - u * 0.28, sz + 1.65 - u * 0.35);
      camera.lookAt(CABIN_OFFSET_X + 0.68, 0.92, sz + 0.78);
    } else {
      camera.fov = 38;
      camera.position.set(CABIN_OFFSET_X + 0.35, 1.58, sz + 1.85);
      camera.lookAt(CABIN_OFFSET_X - 1.35, 1.28, sz + 1.25);
    }
    return;
  }

  // ── F05_DIVE: THE DIVE BENEATH THE SEA ──
  if (type === 'underwater_dive') {
    cinema._setStageAtmosphere(fi === 2 ? '#031d30' : '#031324', fi === 2 ? 0.022 : 0.014);
    const openFrac = fi === 0 ? 0 : fi === 1 ? Math.min(1, u * 1.25) : 1;
    if (a.gate) {
      const dL = findNode(a.gate, 'Gate_Door_L');
      const dR = findNode(a.gate, 'Gate_Door_R');
      if (dL) dL.position.x = -2.8 - openFrac * 5.8;
      if (dR) dR.position.x =  2.8 + openFrac * 5.8;
    }
    if (fx.pulseRing && fi === 1) {
      fx.pulseRing.material.opacity = Math.sin(u * Math.PI) * 0.88;
      fx.pulseRing.scale.setScalar(0.6 + u * 4.5);
    }
    cinema.fxParticles.forEach((p) => {
      p.visible = fi >= 1;
      p.position.y += dt * (fi === 2 ? 6.5 : 2.2) * p.userData.spd;
      if (p.position.y > 12) p.position.y = -6;
    });
    if (fi === 0) {
      camera.position.set(2.4 - u * 1.8, 2.2, sz + 5.6 - u * 1.5);
      camera.lookAt(0, 1.5, sz + 1.8);
    } else if (fi === 1) {
      camera.position.set(-4.0 + u * 4.0, 2.5 - u * 5.0, sz + 4.0 - u * 6.0);
      camera.lookAt(0, -4.5, sz - 18.0);
    } else {
      if (a.bow) a.bow.position.y = 0.3 - u * 7.5;
      camera.position.set(0.0, 1.2 - u * 8.5, sz + 6.5 - u * 5.0);
      camera.lookAt(0, -5.5 - u * 4.0, sz - 18.0);
    }
    return;
  }

  // ── F06_HOME: THE RUINED WARRIOR COUNTRY ──
  if (type === 'sunken_homeland') {
    cinema._setStageAtmosphere('#031b2c', 0.015);
    cinema.fxParticles.forEach((p) => {
      p.position.y -= dt * 0.65 * p.userData.spd;
      if (p.position.y < 0.4) p.position.y = 24;
    });
    if (a.cap && fi >= 2) {
      a.cap.position.z = 6.8 - u * 4.8; // Steps steadily off gangplank onto solid dry stone!
      a.cap.position.y = 0.94 - Math.min(1, u * 1.4) * 0.25;
      const lL = findNode(a.cap, 'Leg_L'), lR = findNode(a.cap, 'Leg_R');
      const st = Math.sin(t * 7.0) * 0.38;
      if (lL) lL.rotation.x = st;
      if (lR) lR.rotation.x = -st;
    }
    if (fi === 0) {
      camera.position.set(-14.0 + u * 14.0, 10.5 - u * 2.5, sz + 14.0 - u * 6.0);
      camera.lookAt(0, 4.5, sz - 8.0);
    } else if (fi === 1) {
      camera.position.set(12.0 - u * 10.0, 6.2, sz + 4.0 - u * 4.0);
      camera.lookAt(0, 3.2, sz - 9.0);
    } else {
      camera.fov = 36;
      camera.position.set(-0.2 - u * 1.4, 2.35, sz + 8.6 - u * 3.8);
      camera.lookAt(-3.2, 1.35, sz + 3.6 - u * 1.8);
    }
    return;
  }

  // ── F07_HALL: THE GUARDIAN'S HALL & AMBUSH ──
  if (type === 'guardian_ambush') {
    cinema.stageWater.visible = false;
    cinema._setStageAtmosphere('#0a0e18', 0.015);
    cinema.accentLight.intensity = 11.0 + Math.sin(t * 8.0) * 2.0;

    // Beat 1: WG troops step smoothly inward from the colonnade arches!
    const stepIn = fi === 0 ? 0 : fi === 1 ? Math.min(1, u * 1.3) : 1;
    for (let i = 0; i < 8; i++) {
      const m = a[`wg${i}`];
      if (m) m.position.x = m.userData.side * (8.2 - stepIn * 4.2);
    }
    // Beat 2: Battered Thalori warrior remnants surge forward from rear shadows!
    for (let i = 0; i < 4; i++) {
      const c = a[`clan${i}`];
      if (c) {
        c.visible = fi >= 2;
        if (fi >= 2) c.position.z = 12.5 - u * 6.8;
      }
    }
    cinema.fxParticles.forEach((p) => { p.position.y += dt * 0.55; if (p.position.y > 11) p.position.y = 0.8; });
    if (fi === 0) {
      camera.position.set(0.0, 4.2, sz + 11.0 - u * 7.5);
      camera.lookAt(0, 3.2, sz - 12.0);
    } else if (fi === 1) {
      camera.position.set(-4.8 + u * 9.6, 3.4, sz + 9.2 - u * 2.0);
      camera.lookAt(0, 1.8, sz + 1.5);
    } else {
      camera.position.set(4.5 - u * 3.5, 3.2, sz + 13.5 - u * 3.0);
      camera.lookAt(0, 1.8, sz + 4.5);
    }
    return;
  }

  // ── F08_BLOW: THE GIANT KEY & THE FATAL BLOW ──
  if (type === 'giant_key_blow') {
    cinema.stageWater.visible = false;
    cinema._setStageAtmosphere(fi === 3 ? '#1a060a' : '#0b0810', 0.015);

    if (fi === 0) {
      // Fierce brother duel across torchlit floor
      const osc = Math.sin(t * 7.5) * 0.55;
      if (a.vc) a.vc.position.x = -1.6 + osc;
      if (a.admiral) a.admiral.position.x = 1.6 + osc;
      if (a.blade) a.blade.position.set(0.8 + osc, 1.45, -0.3);
      if (fx.clashRing) {
        fx.clashRing.material.opacity = 0.4 + Math.abs(Math.sin(t * 9.0)) * 0.55;
        fx.clashRing.scale.setScalar(0.6 + Math.abs(Math.sin(t * 9.0)) * 1.1);
      }
      camera.position.set(-4.5 + u * 8.5, 3.0, sz + 6.5 - u * 1.5);
      camera.lookAt(0, 1.5, sz);
    } else if (fi === 1) {
      // Captain sprints nose-first straight between the Admiral's lunge and Vice Captain!
      if (a.cap) {
        a.cap.position.set(-3.2 + u * 3.4, 0.0, 5.2 - u * 5.2);
        facePoint(a.cap, 1.4, -0.4);
      }
      if (a.admiral) a.admiral.position.set(2.2 - u * 1.4, 0.0, -0.8 + u * 0.6);
      if (a.blade) a.blade.position.set(1.4 - u * 1.2, 1.35, -0.4 + u * 0.4);
      camera.fov = 38;
      camera.position.set(-1.5 + u * 3.0, 2.25, sz + 5.8 - u * 2.0);
      camera.lookAt(0.2, 1.45, sz + 0.2);
    } else if (fi === 2) {
      // Dramatic crane reveal up to the colossal golden Giant Key Mural on the rear wall!
      if (fx.keyHalo) {
        fx.keyHalo.material.opacity = 0.45 + u * 0.45;
        fx.keyHalo.scale.setScalar(0.8 + u * 0.65);
      }
      camera.fov = 40;
      camera.position.set(0.0, 2.2 + u * 5.5, sz + 4.5 - u * 7.5);
      camera.lookAt(0.0, 5.8 + u * 2.4, sz - 18.5);
    } else {
      // Fatal blow cuts through -> crimson flash -> Captain falls!
      if (u < 0.22) {
        cinema._flashColor = '#dc2626';
        cinema._flashAlpha = (1 - u / 0.22) * 0.85;
      }
      if (a.cap) {
        a.cap.position.set(0.2, Math.max(0.22, 0.6 - u * 0.4), 0.1);
        a.cap.rotation.x = -Math.min(1, u * 1.8) * Math.PI * 0.48;
      }
      camera.fov = 36;
      camera.position.set(-2.4 + u * 1.2, 2.1 - u * 0.8, sz + 4.2);
      camera.lookAt(0.2, 0.75, sz + 0.1);
    }
    return;
  }

  // ── F09_WHY: THE BORROWED FACE & THE UNANSWERED "WHY?" -> WHITE FLASH LOOP RESET! ──
  if (type === 'final_why') {
    cinema.stageWater.visible = false;
    cinema._setStageAtmosphere(fi === 3 ? '#120810' : '#08070e', 0.015);

    if (fi === 0) {
      // Soul-borrowing takeover: Vice Captain seizes his brother's soul in violet-gold vortex!
      if (a.admDead) a.admDead.rotation.x = Math.min(1, u * 1.5) * Math.PI * 0.48;
      cinema.fxParticles.forEach((p) => {
        const sp = (t * 0.9 + p.userData.ph) % 1;
        p.position.set(1.3 - sp * 2.6, 0.9 + Math.sin(sp * Math.PI) * 1.6, -1.2 + Math.cos(t * 6 + sp * 8) * 0.35);
      });
      if (u > 0.78) { cinema._flashColor = '#c084fc'; cinema._flashAlpha = (u - 0.78) / 0.22 * 0.65; }
      camera.position.set(0.0, 2.6, sz + 4.5 - u * 1.8);
      camera.lookAt(0.0, 1.4, sz - 1.2);
    } else if (fi === 1) {
      // Heavy silence -> Captain impossibly gasps and wakes up from death on the stone floor!
      if (a.vcThalori) a.vcThalori.visible = false;
      if (a.admDead) a.admDead.visible = false;
      if (a.vcBorrowed) a.vcBorrowed.visible = true;
      if (a.cap) {
        a.cap.rotation.x = -Math.PI * 0.48 + Math.min(1, u * 1.4) * 0.38;
      }
      camera.fov = 34;
      camera.position.set(1.8 - u * 0.8, 0.95 + u * 0.2, sz + 4.4 - u * 0.7);
      camera.lookAt(0.0, 0.55, sz + 2.5);
    } else if (fi === 2) {
      // Captain's low floor POV looking up as White Admiral draws the golden Key & lifts the Blade!
      if (a.vcBorrowed) a.vcBorrowed.visible = true;
      if (a.blade) {
        a.blade.visible = true;
        a.blade.rotation.x = -0.55 - u * 0.45;
      }
      if (fx.keyProp) {
        fx.keyProp.visible = true;
        fx.keyProp.position.y = 1.15 + u * 0.75;
        fx.keyProp.rotation.y = t * 2.2;
      }
      camera.fov = 38;
      camera.position.set(0.0, 0.65, sz + 2.45);
      camera.lookAt(0.0, 1.78, sz + 0.65);
    } else {
      // Beat 3: Slow intense push-in straight into the Admiral's eyes -> faint Thalori shimmer -> WHITE FLASH!
      if (a.vcBorrowed) a.vcBorrowed.visible = true;
      if (a.blade) a.blade.visible = true;
      if (fx.keyProp) fx.keyProp.visible = true;
      if (fx.eyeShimmer) {
        fx.eyeShimmer.material.opacity = Math.sin(u * Math.PI) * 0.85;
        fx.eyeShimmer.scale.setScalar(0.8 + u * 0.6);
      }
      if (u > 0.76) {
        cinema._flashColor = '#f5fcff';
        cinema._flashAlpha = Math.min(1, (u - 0.76) / 0.24);
      }
      camera.fov = 26;
      camera.position.set(0.0, 1.85 + u * 0.14, sz + 2.25 - u * 0.85);
      camera.lookAt(0.0, 1.98, sz + 0.65);
    }
  }
}
