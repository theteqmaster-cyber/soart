/**
 * scene3d_prologue.js — Prestige Opening Cinematic: "The Captain's Dream & Dawn at Wake-Up Coast" (P00_DREAM)
 *
 * Designed as the high-craft 60 FPS narrative hook for SoarT: The Cursed Voyage:
 *  - Smooth Catmull-Rom spline camera dollies + quintic smootherstep easing + organic breathing sway
 *  - Multi-joint character acting: weighted White Admiral strides + Blade of Justice raise,
 *    Captain jolting upright in cold sweat & clutching his chest before logging Day 1,
 *    rowing harbor fishing skiffs, wheeling gulls, spinning hilltop windmill, and calm Bow Vice Captain
 *  - Synced frame-by-frame to 7 mastered Old Man Narrator clips + bespoke 3-movement orchestral score
 *  - Custom 2D atmospheric bloom, volumetric dawn sunbeams, heartbeat vignette, minimal title card,
 *    and seamless letterbox-open handoff straight into live View 1 (Inside the Cabin)!
 *  - Strictly obeys all 8 Protected Unknowns (never reveals Guardian's Hall mural, Admiral identity, or twist).
 */

import { THREE, loadModel, loadSubModel, findNode } from './model_loader.js';
import { PROLOGUE_EVENT, interpolateLore } from './lore_data.js';

const STAGE_Z = -1350;
const COAST_X = 95;
const CABIN_X = -95;
const BOW_X = -180;

function smootherstep(x) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function yawToDir(dx, dz) {
  return Math.atan2(-dx, -dz);
}

function findPrefix(root, prefix) {
  if (!root) return null;
  let found = null;
  root.traverse((n) => {
    if (!found && n.name && (n.name === prefix || n.name.startsWith(prefix + '.'))) {
      found = n;
    }
  });
  return found;
}

export class Scene3DPrologue {
  constructor(scene) {
    this.scene = scene;
    this.stage = new THREE.Group();
    this.stage.name = 'Prologue_Cinema_Stage';
    this.stage.position.set(0, 0, STAGE_Z);
    this.stage.visible = false;
    scene.add(this.stage);

    this.active = false;
    this.closing = false;
    this.elapsed = 0;
    this.duration = 64;
    this.barProgress = 0;
    this.currentFrameIdx = 0;
    this.frameLocalProg = 0;
    this.cast = {};
    this.onFinish = null;
    this._audioEngine = null;

    this.manifest = null;
    this.timeline = [];
    this._voiceEl = null;
    this._scoreEl = null;
    this._stageId = 0;

    // 5-Light High-Craft Film Rig
    this.ambLight = new THREE.HemisphereLight(0x3a2838, 0x09080e, 0.75);
    this.keyLight = new THREE.DirectionalLight(0xffdca8, 2.2);
    this.keyLight.position.set(18, 26, 18);
    this.rimLight = new THREE.DirectionalLight(0x88ccff, 1.0);
    this.rimLight.position.set(-18, 16, -20);
    this.accentLight = new THREE.PointLight(0xf5b841, 6.0, 42, 1.25);
    this.accentLight.position.set(0, 3.0, 0);
    this.cabinLight = new THREE.PointLight(0xffcb78, 5.2, 14, 1.35);
    this.cabinLight.position.set(CABIN_X + 0.68, 2.15, 0.75);
    this.stage.add(this.ambLight, this.keyLight, this.rimLight, this.accentLight, this.cabinLight);

    // Sparkling Faceted Turquoise Harbor Ocean (centered under Coast Set B & Bow Set D)
    const waterGeo = new THREE.PlaneGeometry(360, 260, 48, 36);
    waterGeo.rotateX(-Math.PI / 2);
    const nonIdx = waterGeo.toNonIndexed();
    const wp = nonIdx.attributes.position;
    this._waterOrigX = new Float32Array(wp.count);
    this._waterOrigZ = new Float32Array(wp.count);
    for (let i = 0; i < wp.count; i++) {
      this._waterOrigX[i] = wp.getX(i);
      this._waterOrigZ[i] = wp.getZ(i);
    }
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x128ca6,
      roughness: 0.24,
      metalness: 0.18,
      flatShading: true,
      emissive: new THREE.Color(0x042430),
      emissiveIntensity: 0.25,
    });
    this.waterMesh = new THREE.Mesh(nonIdx, this.waterMat);
    this.waterMesh.position.set(COAST_X, -0.25, -10);
    this.stage.add(this.waterMesh);

    this.actorsGroup = new THREE.Group();
    this.stage.add(this.actorsGroup);

    this.actors = {};
    this.fx = {};
    this.particles = [];
    this.gulls = [];
    this.skiffs = [];

    // Smooth camera state & spline curves
    this._smoothPos = new THREE.Vector3();
    this._smoothLook = new THREE.Vector3();
    this._camInitialized = false;
    this._lastBeatIdx = -1;
    this._bgColor = new THREE.Color('#050408');
    this._tmpColor = new THREE.Color();
    this._tmpPos = new THREE.Vector3();
    this._tmpLook = new THREE.Vector3();

    // 2D Overlay FX envelopes
    this._flashColor = '#ffffff';
    this._flashAlpha = 0;
    this._heartbeatPulse = 0;
    this._sunbeamAlpha = 0;
    this._skipRect = null;
    this._skipHovered = false;

    this._loadManifest();
  }

  _loadManifest() {
    if (typeof fetch !== 'function') return;
    const v = (typeof window !== 'undefined' && window.SOART_BOOT && window.SOART_BOOT.assetV) || '1';
    fetch(`/soart/assets/audio/narration/manifest.json?v=${v}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && data.orbs && data.orbs.P00_DREAM) {
          this.manifest = data.orbs.P00_DREAM;
        }
      })
      .catch(() => {});
  }

  _buildTimeline() {
    if (this.manifest && Array.isArray(this.manifest.frames) && this.manifest.frames.length > 0) {
      this.duration = this.manifest.totalDuration;
      return this.manifest.frames.map((ft) => ({ ...ft, _played: false }));
    }
    const dur = PROLOGUE_EVENT.duration || 64;
    this.duration = dur;
    return PROLOGUE_EVENT.frames.map((f, idx) => {
      const startSec = f.t * dur;
      const nextT = idx + 1 < PROLOGUE_EVENT.frames.length ? PROLOGUE_EVENT.frames[idx + 1].t : 1.0;
      return {
        frameIdx: idx,
        file: `P00_DREAM_${String(idx).padStart(2, '0')}.mp3`,
        startSec,
        endSec: nextT * dur,
        _played: false,
      };
    });
  }

  _stopAudio() {
    if (this._voiceEl) {
      try { this._voiceEl.pause(); this._voiceEl.currentTime = 0; } catch (_) {}
      this._voiceEl = null;
    }
    if (this._scoreEl) {
      try { this._scoreEl.pause(); this._scoreEl.currentTime = 0; } catch (_) {}
      this._scoreEl = null;
    }
  }

  _playScore() {
    if (typeof Audio === 'undefined') return;
    try {
      const v = (typeof window !== 'undefined' && window.SOART_BOOT && window.SOART_BOOT.assetV) || '1';
      const src = (this.manifest && this.manifest.scoreFile) || PROLOGUE_EVENT.scoreFile;
      const a = new Audio(`${src}?v=${v}`);
      a.volume = 0.72;
      a.play().catch(() => {});
      this._scoreEl = a;
    } catch (_) {}
  }

  _playVoice(file) {
    if (this._voiceEl) {
      try { this._voiceEl.pause(); } catch (_) {}
      this._voiceEl = null;
    }
    if (!file || typeof Audio === 'undefined') return;
    try {
      const v = (typeof window !== 'undefined' && window.SOART_BOOT && window.SOART_BOOT.assetV) || '1';
      const a = new Audio(`/soart/assets/audio/narration/${file}?v=${v}`);
      a.volume = 0.98;
      a.play().catch(() => {});
      this._voiceEl = a;
    } catch (_) {}
  }

  play(cast, audioEngine, onFinish) {
    this.active = true;
    this.closing = false;
    this.elapsed = 0;
    this.barProgress = 0;
    this.currentFrameIdx = 0;
    this.frameLocalProg = 0;
    this.cast = cast || {};
    this.onFinish = onFinish || null;
    this._audioEngine = audioEngine || null;
    this._camInitialized = false;
    this._lastBeatIdx = -1;
    this._flashAlpha = 0;
    this._heartbeatPulse = 0;
    this._sunbeamAlpha = 0;
    this.stage.visible = true;

    this._stopAudio();
    this.timeline = this._buildTimeline();
    this._buildSets();

    // Gently mute live Cabin vinyl while bespoke orchestral score + Old Man Narrator play!
    if (audioEngine && typeof audioEngine.setPrologueMute === 'function') {
      audioEngine.setPrologueMute(true);
    }
    this._playScore();
  }

  requestSkip() {
    if (!this.active || this.closing) return;
    this.closing = true;
    this._stopAudio();
  }

  hitTestSkip(x, y) {
    const r = this._skipRect;
    if (!r) return false;
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  _clearSets() {
    while (this.actorsGroup.children.length > 0) {
      this.actorsGroup.remove(this.actorsGroup.children[0]);
    }
    this.actors = {};
    this.fx = {};
    this.particles = [];
    this.gulls = [];
    this.skiffs = [];
  }

  _spawn(filename, key, setupFn, tok) {
    return loadModel(filename).then((m) => {
      if (this._stageId !== tok) return null;
      if (setupFn) setupFn(m);
      this.actorsGroup.add(m);
      this.actors[key] = m;
      return m;
    }).catch(() => null);
  }

  _spawnSub(filename, subName, key, setupFn, tok) {
    return loadSubModel(filename, subName).then((m) => {
      if (this._stageId !== tok) return null;
      if (setupFn) setupFn(m);
      this.actorsGroup.add(m);
      this.actors[key] = m;
      return m;
    }).catch(() => null);
  }

  _buildSets() {
    this._clearSets();
    const tok = ++this._stageId;
    const grp = this.actorsGroup;

    // ═══════════════════════════════════════════════════════════════════════
    // SET A (X = 0): THE FRACTURED NIGHTMARE (Beats 0–2 — Zero Spoilers!)
    // ═══════════════════════════════════════════════════════════════════════
    const obsFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 46),
      new THREE.MeshStandardMaterial({ color: 0x0c0b12, roughness: 0.24, metalness: 0.36, flatShading: true })
    );
    obsFloor.rotation.x = -Math.PI * 0.5;
    obsFloor.position.set(0, 0, -4);
    grp.add(obsFloor);

    // Fog-veiled weathered dark stone pillars framing the nightmare corridor (NO Giant Key reveal!)
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1b1a24, roughness: 0.88, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -12 + Math.floor(i / 2) * 5.2;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 9.0, 7), pillarMat);
      pil.position.set(side * 4.4, 4.5, z);
      grp.add(pil);
    }

    // Custom Sculpted Golden Key of SoarT pulsing warmly in the darkness, then sputtering as the blade strikes!
    const keyGrp = new THREE.Group();
    const keyMat = new THREE.MeshStandardMaterial({
      color: 0xf6c352, emissive: new THREE.Color(0xea981c), emissiveIntensity: 1.9,
      roughness: 0.25, metalness: 0.88, flatShading: true,
    });
    const bowRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.065, 6, 14), keyMat);
    const innerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xfff4c2 }));
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.96, 7), keyMat);
    shaft.position.y = -0.72;
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.05), keyMat);
    tooth1.position.set(0.14, -0.96, 0);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.05), keyMat);
    tooth2.position.set(0.11, -1.12, 0);
    keyGrp.add(bowRing, innerGem, shaft, tooth1, tooth2);
    keyGrp.position.set(0, 2.05, 1.4);
    grp.add(keyGrp);
    this.fx.keyGrp = keyGrp;
    this.fx.keyMat = keyMat;

    const keyHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.95, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24, transparent: true, opacity: 0.55,
        side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      })
    );
    keyHalo.position.copy(keyGrp.position);
    grp.add(keyHalo);
    this.fx.keyHalo = keyHalo;

    // Towering White Admiral striding NOSE-FIRST (+Z toward camera) with Blade of Justice!
    this._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Admiral_Root', 'admiral', (m) => {
      m.position.set(0, 0, -9.5);
      m.rotation.y = yawToDir(0, 1); // Math.PI -> strides nose-first toward camera (+Z)!
      m.scale.setScalar(1.42);
      this.fx.admJoints = {
        legL: findPrefix(m, 'Leg_L'),
        legR: findPrefix(m, 'Leg_R'),
        armL: findPrefix(m, 'Arm_L'),
        armR: findPrefix(m, 'Arm_R'),
        foreR: findPrefix(m, 'Forearm_R'),
      };
    }, tok);

    this._spawnSub('prop_blade_of_justice.glb', 'Blade_Of_Justice_Root', 'blade', (m) => {
      m.position.set(0.55, 1.55, -8.8);
      m.rotation.set(0.45, 0.15, -0.18);
      m.scale.setScalar(1.65);
    }, tok);

    // Nightmare volumetric cold spotlight + crimson-gold rising ember snow
    const mistBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 4.8, 12, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xdbeafe, transparent: true, opacity: 0.12,
        side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      })
    );
    mistBeam.position.set(0, 5.8, -5.5);
    grp.add(mistBeam);
    this.fx.mistBeam = mistBeam;

    for (let i = 0; i < 48; i++) {
      const emb = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.055 + (i % 3) * 0.02, 0),
        new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xff5a36 : 0xfbbf24, transparent: true, opacity: 0.85 })
      );
      emb.position.set((Math.random() - 0.5) * 10, Math.random() * 6.5, -10 + Math.random() * 14);
      emb.userData = { set: 'dream', spd: 0.7 + Math.random() * 1.1, ph: i * 0.4 };
      grp.add(emb);
      this.particles.push(emb);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // SET B (X = COAST_X): DAWN AT WAKE-UP COAST (Zone 1A Mediterranean Harbor!)
    // ═══════════════════════════════════════════════════════════════════════
    this._spawn('coast_beach_terrace.glb', 'coastTile', (m) => {
      m.position.set(COAST_X + 22, -0.5, -24);
      m.rotation.y = 0.08;
    }, tok);

    this._spawn('landmark_wake_lighthouse.glb', 'lighthouse', (m) => {
      m.position.set(COAST_X + 18, -0.45, -34);
      m.rotation.y = -0.55;
      m.scale.setScalar(1.42);
    }, tok);

    this._spawn('landmark_trade_pier.glb', 'harborPier', (m) => {
      m.position.set(COAST_X + 11, -0.45, -2);
      m.rotation.y = -Math.PI * 0.46;
      m.scale.setScalar(1.25);
    }, tok);

    // Mediterranean village crowning the sunlit cliffs: spinning Windmill + Bell Chapel + Boathouse w/ nets!
    this._spawnSub('buildings_z1_human.glb', 'B01_Windmill_Root', 'windmill', (m) => {
      m.position.set(COAST_X + 34, 7.6, -26);
      m.rotation.y = -Math.PI * 0.42;
      m.scale.setScalar(1.85);
    }, tok);
    this._spawnSub('buildings_z1_human.glb', 'B02_BellChapel_Root', 'chapel', (m) => {
      m.position.set(COAST_X + 31, 6.2, -14);
      m.rotation.y = -Math.PI * 0.48;
      m.scale.setScalar(1.75);
    }, tok);
    this._spawnSub('buildings_z1_human.glb', 'B03_Boathouse_Root', 'boathouse', (m) => {
      m.position.set(COAST_X + 24, 1.35, -8);
      m.rotation.y = -Math.PI * 0.5;
      m.scale.setScalar(1.55);
    }, tok);

    // Cozy unscarred Carybrl moored by the wooden pier, then slipping out into open turquoise water!
    this._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
      m.position.set(COAST_X - 4.0, 0.2, 2.0);
      m.rotation.y = yawToDir(-0.25, -1); // Nose pointed out toward open sunrise sea (-Z)!
      m.scale.setScalar(1.05);
    }, tok);

    // 2 Rowing Harbor Fishing Skiffs bobbing gently on turquoise swells
    for (let i = 0; i < 2; i++) {
      this._spawn('prop_rowboat_skiff.glb', `skiff${i}`, (m) => {
        m.position.set(COAST_X - 16 + i * 24, 0.15, 8 - i * 22);
        m.rotation.y = i === 0 ? 0.55 : -1.1;
        m.scale.setScalar(1.15);
        m.userData = {
          baseX: m.position.x,
          baseZ: m.position.z,
          ph: i * 2.1,
          oarL: findNode(m, 'Oar_L'),
          oarR: findNode(m, 'Oar_R'),
        };
        this.skiffs.push(m);
      }, tok);
    }

    // 8 Sunlit Harbor Seagulls wheeling beak-first with real wingbeats!
    for (let i = 0; i < 8; i++) {
      this._spawn('wildlife_seagull.glb', `gull${i}`, (m) => {
        const sc = 1.05 + (i % 3) * 0.2;
        m.scale.setScalar(sc);
        m.userData = {
          ang: (i / 8) * Math.PI * 2,
          rx: 12 + (i % 3) * 7,
          rz: 14 + (i % 4) * 5,
          by: 8.5 + (i % 4) * 2.1,
          spd: 0.42 + (i % 3) * 0.12,
          ph: i * 1.1,
          wL: findNode(m, 'Wing_L'),
          wR: findNode(m, 'Wing_R'),
        };
        this.gulls.push(m);
      }, tok);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // SET C (X = CABIN_X): INSIDE THE SUNLIT CABIN (Beat 4 Awakening!)
    // ═══════════════════════════════════════════════════════════════════════
    this._spawn('carybrl_cabin_interior.glb', 'cabin', (cab) => {
      cab.position.set(CABIN_X, 0, 0);

      const mount = (file, anchorName, setup) => {
        loadModel(file).then((obj) => {
          if (this._stageId !== tok) return;
          const a = findNode(cab, anchorName);
          if (setup) setup(obj);
          if (a) a.add(obj);
        }).catch(() => {});
      };
      mount('relic_cursed_diary.glb', 'Anchor_Diary', (d) => {
        const cov = findNode(d, 'Cover_Top');
        if (cov) cov.rotation.z = -2.75; // Open blank ledger!
        this.actors.diary = d;
      });
      mount('relic_special_compass.glb', 'Anchor_Compass', (c) => {
        const lid = findNode(c, 'Lid_Pivot');
        if (lid) lid.rotation.x = -1.72;
        this.actors.compass = c;
      });
      mount('relic_thread_of_time.glb', 'Anchor_Hourglass');
      mount('relic_gramophone.glb', 'Anchor_Gramophone', (g) => { this.actors.gramo = g; });
      mount('prop_brass_lantern.glb', 'Anchor_DeskLantern');
      // Empty / dark Magic Orb Shelf (Day 1 — zero orbs unlocked yet!)
      mount('relic_magic_orbs.glb', 'Anchor_OrbShelf', (o) => {
        o.rotation.y = Math.PI * 0.5;
        o.scale.setScalar(1.18);
        o.traverse((n) => {
          if (n.isMesh && n.material && n.material.emissiveIntensity > 0.3) {
            n.material = n.material.clone();
            n.material.emissiveIntensity = 0.08;
            n.material.color.setHex(0x28323e);
          }
        });
      });

      // Multi-joint Captain seated at desk — starts slumped forward in cold sweat, then JOLTS UPRIGHT!
      loadModel('char_captain.glb').then((cap) => {
        if (this._stageId !== tok) return;
        cap.position.set(0.68, -0.22, 1.48);
        cap.rotation.y = yawToDir(0, -1); // Facing desk & stern morning glass (-Z)
        cab.add(cap);
        this.actors.captain = cap;
        this.fx.capJoints = {
          torso: findNode(cap, 'Torso'),
          head: findNode(cap, 'Head'),
          armL: findNode(cap, 'Arm_L'),
          armR: findNode(cap, 'Arm_R'),
          foreL: findNode(cap, 'Forearm_L'),
          foreR: findNode(cap, 'Forearm_R'),
        };
      }).catch(() => {});
    }, tok);

    // Floating golden morning dust motes inside the sunlit Cabin!
    for (let i = 0; i < 32; i++) {
      const dust = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.014, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.72 })
      );
      dust.position.set(CABIN_X + (Math.random() - 0.5) * 3.8, 0.7 + Math.random() * 1.9, -1.6 + Math.random() * 3.0);
      dust.userData = { set: 'cabin', bx: dust.position.x, by: dust.position.y, ph: i * 0.8 };
      grp.add(dust);
      this.particles.push(dust);
    }

    // ═══════════════════════════════════════════════════════════════════════
    // SET D (X = BOW_X): SUNLIT BOW DECK & LOYAL VICE CAPTAIN (Beat 5!)
    // ═══════════════════════════════════════════════════════════════════════
    this._spawn('carybrl_bow_deck.glb', 'bowDeck', (m) => {
      m.position.set(BOW_X, 0.2, 0);
    }, tok);
    this._spawn('char_vice_captain_human.glb', 'bowVc', (m) => {
      m.position.set(BOW_X - 0.85, 0.2, -2.55);
      m.rotation.y = yawToDir(0.15, -1); // Calm vigil gazing out past the bowsprit (-Z)
      this.fx.vcJoints = {
        torso: findNode(m, 'Torso'),
        head: findNode(m, 'Head'),
        armL: findNode(m, 'Arm_L'),
        armR: findNode(m, 'Arm_R'),
      };
    }, tok);
  }

  _setAtmos(bgHex, fogDensity) {
    this._bgColor.set(bgHex);
    this.scene.background = this._bgColor;
    if (this.scene.fog) {
      this.scene.fog.color.copy(this._bgColor);
      this.scene.fog.density = fogDensity;
    }
  }

  _applySmoothCamera(camera, targetPos, targetLook, fov, rollZ, dt, hardCut) {
    if (!this._camInitialized || hardCut) {
      this._smoothPos.copy(targetPos);
      this._smoothLook.copy(targetLook);
      camera.fov = fov;
      this._camInitialized = true;
    } else {
      const k = Math.min(1, dt * 6.5);
      this._smoothPos.lerp(targetPos, k);
      this._smoothLook.lerp(targetLook, k);
      camera.fov += (fov - camera.fov) * k;
    }
    camera.position.copy(this._smoothPos);
    camera.lookAt(this._smoothLook);
    if (Math.abs(rollZ) > 0.0005) camera.rotateZ(rollZ);
    camera.updateProjectionMatrix();
  }

  update(dt, t, camera, audioEngine) {
    if (!this.active) return;

    if (this.closing) {
      this.barProgress = Math.max(0, this.barProgress - dt * 1.6);
      if (this._scoreEl) {
        this._scoreEl.volume = Math.max(0, this._scoreEl.volume - dt * 1.2);
      }
      if (this.barProgress <= 0.001) {
        const cb = this.onFinish;
        this.active = false;
        this.stage.visible = false;
        this.onFinish = null;
        this._stopAudio();
        this._clearSets();
        if (audioEngine && typeof audioEngine.setPrologueMute === 'function') {
          audioEngine.setPrologueMute(false);
        }
        if (cb) cb();
      }
      return;
    }

    this.elapsed += dt;
    if (this.elapsed >= this.duration) {
      this.closing = true;
      return;
    }

    // Ease letterbox bars smoothly open in the final 2.0 seconds for seamless handoff to live View 1 Cabin!
    const timeRemaining = this.duration - this.elapsed;
    if (timeRemaining < 2.0) {
      this.barProgress = Math.max(0, timeRemaining / 2.0);
    } else {
      this.barProgress = Math.min(1, this.barProgress + dt * 1.1);
    }

    // Determine active narrated beat
    let fi = 0;
    let u = 0;
    const tl = this.timeline;
    if (tl && tl.length > 0) {
      for (let i = 0; i < tl.length; i++) {
        if (this.elapsed >= tl[i].startSec) {
          fi = tl[i].frameIdx;
          if (!tl[i]._played && tl[i].file) {
            tl[i]._played = true;
            this._playVoice(tl[i].file);
          }
          const nextStart = i + 1 < tl.length ? tl[i + 1].startSec : this.duration;
          const span = Math.max(0.4, nextStart - tl[i].startSec);
          u = Math.max(0, Math.min(1, (this.elapsed - tl[i].startSec) / span));
        }
      }
    }
    const hardCut = fi !== this._lastBeatIdx;
    this._lastBeatIdx = fi;
    this.currentFrameIdx = fi;
    this.frameLocalProg = u;
    const eu = smootherstep(u);

    // Animate sparkling turquoise harbor water when coastal/bow sets are visible (Beats 3, 5, 6)
    const showSea = fi === 3 || fi === 5 || fi === 6;
    this.waterMesh.visible = showSea;
    if (showSea) {
      this.waterMesh.position.x = fi === 5 ? BOW_X : COAST_X;
      const wp = this.waterMesh.geometry.attributes.position;
      for (let i = 0; i < wp.count; i++) {
        const x = this._waterOrigX[i];
        const z = this._waterOrigZ[i];
        wp.setY(i, (Math.sin(x * 0.12 + t * 1.5) * 0.55 + Math.cos(z * 0.11 - t * 1.35) * 0.45) * 0.36);
      }
      wp.needsUpdate = true;
      this.waterMesh.geometry.computeVertexNormals();
    }

    // Continuous living motion across sets
    if (this.actors.windmill) {
      const sails = findNode(this.actors.windmill, 'Windmill_Sails_Pivot');
      if (sails) sails.rotation.z += dt * 0.85;
    }
    if (this.actors.lighthouse) {
      const beacon = findNode(this.actors.lighthouse, 'Lighthouse_Beacon');
      if (beacon) beacon.rotation.y = t * 1.35;
    }
    if (this.actors.gramo) {
      const pl = findNode(this.actors.gramo, 'Vinyl_Platter');
      if (pl) pl.rotation.y -= dt * 1.8;
    }
    for (const sk of this.skiffs) {
      const ud = sk.userData;
      sk.position.y = 0.14 + Math.sin(t * 1.8 + ud.ph) * 0.12;
      sk.rotation.z = Math.sin(t * 1.4 + ud.ph) * 0.08;
      const row = Math.sin(t * 2.4 + ud.ph) * 0.42;
      if (ud.oarL) ud.oarL.rotation.y = row;
      if (ud.oarR) ud.oarR.rotation.y = -row;
    }
    for (const g of this.gulls) {
      const ud = g.userData;
      ud.ang += dt * ud.spd;
      const nx = COAST_X + Math.cos(ud.ang) * ud.rx;
      const nz = -12 + Math.sin(ud.ang) * ud.rz;
      const vx = -Math.sin(ud.ang) * ud.rx;
      const vz = Math.cos(ud.ang) * ud.rz;
      g.position.set(nx, ud.by + Math.sin(t * 1.3 + ud.ph) * 0.9, nz);
      g.rotation.y = yawToDir(vx, vz); // Always flies BEAK-FIRST!
      const flap = Math.sin(t * 6.8 + ud.ph) * 0.48;
      if (ud.wL) ud.wL.rotation.z = flap;
      if (ud.wR) ud.wR.rotation.z = -flap;
    }
    for (const p of this.particles) {
      if (p.userData.set === 'dream') {
        p.position.y += dt * p.userData.spd * (fi === 2 ? 2.2 : 0.9);
        if (p.position.y > 6.8) p.position.y = 0.2;
      } else {
        p.position.x = p.userData.bx + Math.sin(t * 0.65 + p.userData.ph) * 0.12;
        p.position.y = p.userData.by + Math.cos(t * 0.5 + p.userData.ph) * 0.08;
      }
    }

    // Smooth cinematic breathing micro-sway
    const swayX = Math.sin(t * 0.95) * 0.045;
    const swayY = Math.cos(t * 0.72) * 0.032;
    this._flashAlpha = 0;
    this._heartbeatPulse = 0;
    this._sunbeamAlpha = 0;

    const sz = STAGE_Z;

    // ═══════════════════════════════════════════════════════════════════════
    // 7-BEAT PRESTIGE DIRECTOR
    // ═══════════════════════════════════════════════════════════════════════
    if (fi === 0) {
      // BEAT 0: THE FAILING KEY OF SOART IN DEEP DARKNESS
      this._setAtmos('#050408', 0.042);
      this.ambLight.color.setHex(0x281e30); this.ambLight.intensity = 0.55;
      this.keyLight.color.setHex(0xffc966); this.keyLight.intensity = 1.4;
      this.accentLight.color.setHex(0xf5b841);
      const sputter = u > 0.65 ? (0.45 + 0.55 * Math.abs(Math.sin(t * 16.0))) : 1.0;
      this.accentLight.intensity = 7.5 * sputter;
      this.accentLight.position.set(0, 2.05, 1.4);
      this._heartbeatPulse = 0.25 + 0.2 * Math.max(0, Math.sin(t * 3.8));

      if (this.fx.keyGrp) {
        this.fx.keyGrp.visible = true;
        this.fx.keyGrp.rotation.y = t * 0.65;
        this.fx.keyGrp.position.y = 2.05 + Math.sin(t * 1.6) * 0.08;
        this.fx.keyMat.emissiveIntensity = 2.1 * sputter;
      }
      if (this.fx.keyHalo) {
        this.fx.keyHalo.visible = true;
        this.fx.keyHalo.scale.setScalar(0.85 + Math.sin(t * 2.5) * 0.12);
        this.fx.keyHalo.material.opacity = 0.55 * sputter;
      }

      // Smooth curved arc dolly circling into the glowing Key of SoarT
      const ang = -0.55 + eu * 0.95;
      const dist = 4.4 - eu * 1.65;
      this._tmpPos.set(Math.sin(ang) * dist + swayX, 2.25 - eu * 0.2 + swayY, sz + 1.4 + Math.cos(ang) * dist);
      this._tmpLook.set(0, 1.85, sz + 1.4);
      this._applySmoothCamera(camera, this._tmpPos, this._tmpLook, 36, -0.025, dt, hardCut);

    } else if (fi === 1) {
      // BEAT 1: THE TOWERING WHITE ADMIRAL STRIDES OUT OF COLD MIST
      this._setAtmos('#09080f', 0.036);
      this.ambLight.color.setHex(0x4b5872); this.ambLight.intensity = 0.85;
      this.keyLight.color.setHex(0xeef6ff); this.keyLight.intensity = 2.15;
      this.accentLight.color.setHex(0xef4444); this.accentLight.intensity = 5.5;
      this.accentLight.position.set(0, 1.6, -2.5);
      this._heartbeatPulse = 0.45 + 0.35 * Math.max(0, Math.sin(t * 4.8));

      if (this.fx.keyGrp) this.fx.keyGrp.visible = false;
      if (this.fx.keyHalo) this.fx.keyHalo.visible = false;

      if (this.actors.admiral) {
        const az = -9.5 + eu * 5.8;
        this.actors.admiral.position.set(0, 0, az);
        const stride = Math.sin(t * 3.4);
        const aj = this.fx.admJoints || {};
        if (aj.legL) aj.legL.rotation.x = stride * 0.38;
        if (aj.legR) aj.legR.rotation.x = -stride * 0.38;
        if (aj.armL) aj.armL.rotation.x = -stride * 0.24;
        if (aj.armR) aj.armR.rotation.x = 0.22 + stride * 0.14;
        if (this.actors.blade) {
          this.actors.blade.position.set(0.58, 1.48 + Math.abs(stride) * 0.05, az + 0.72);
          this.actors.blade.rotation.set(0.52, 0.12, -0.15);
        }
      }

      // Low heroic-menacing dolly pulling subtly back as the White Coat advances!
      this._tmpPos.set(-1.35 + eu * 1.9 + swayX, 1.25 + eu * 0.45 + swayY, sz + 2.8 - eu * 1.4);
      this._tmpLook.set(0, 2.05, sz - 6.5 + eu * 3.5);
      this._applySmoothCamera(camera, this._tmpPos, this._tmpLook, 38, 0.035 * Math.sin(eu * Math.PI), dt, hardCut);

    } else if (fi === 2) {
      // BEAT 2: THE UNFAMILIAR BLADE RISES & STRIKES -> BLINDING TURQUOISE-WHITE FLASH CUT!
      this._setAtmos('#12070c', 0.032);
      this.ambLight.color.setHex(0x663038); this.ambLight.intensity = 0.92;
      this.keyLight.color.setHex(0xfff4e0); this.keyLight.intensity = 2.6;
      this.accentLight.color.setHex(0xdc2626); this.accentLight.intensity = 8.5 + eu * 6.0;
      this._heartbeatPulse = 0.65 + 0.35 * Math.max(0, Math.sin(t * 7.2));

      const lift = smootherstep(Math.min(1, u * 1.35));
      const lunge = u > 0.66 ? smootherstep((u - 0.66) / 0.22) : 0;
      if (this.actors.admiral) {
        this.actors.admiral.position.set(0, 0, -3.7 + lunge * 2.4);
        const aj = this.fx.admJoints || {};
        if (aj.armR) aj.armR.rotation.x = 0.22 + lift * 1.55 - lunge * 1.35;
        if (aj.foreR) aj.foreR.rotation.x = lift * 0.65;
        if (this.actors.blade) {
          this.actors.blade.position.set(
            0.52 - lunge * 0.42,
            1.55 + lift * 1.15 - lunge * 0.72,
            -2.95 + lunge * 3.85
          );
          this.actors.blade.rotation.set(0.45 - lift * 0.95 + lunge * 1.35, 0.08, -0.14);
        }
      }

      // Dramatic tight push-in -> sharp crimson-to-blinding-white flash at final 18%!
      if (u > 0.80) {
        const fU = (u - 0.80) / 0.20;
        this._flashColor = fU < 0.35 ? '#fecaca' : '#f0fdff';
        this._flashAlpha = Math.min(1, fU * 1.15);
      }
      this._tmpPos.set(0.55 - eu * 0.55 + swayX, 1.55 + lift * 0.25 + swayY, sz + 1.45 - eu * 0.95);
      this._tmpLook.set(0.1, 1.85 - lunge * 0.25, sz - 2.6 + lunge * 2.2);
      this._applySmoothCamera(camera, this._tmpPos, this._tmpLook, 34 - lunge * 6, -0.045 * lift, dt, hardCut);

    } else if (fi === 3) {
      // BEAT 3: BLINDING DAWN AT WAKE-UP COAST (Sweeping Mediterranean Harbor Crane!)
      this._setAtmos('#72c0db', 0.0042);
      this.ambLight.color.setHex(0xeef8ff); this.ambLight.intensity = 1.65;
      this.keyLight.color.setHex(0xffe6b0); this.keyLight.intensity = 2.65;
      this.keyLight.position.set(COAST_X - 40, 32, -45);
      this.rimLight.color.setHex(0xfff4d8); this.rimLight.intensity = 1.25;
      this._sunbeamAlpha = 0.45 + 0.15 * Math.sin(t * 0.9);

      if (u < 0.18) {
        this._flashColor = '#f4feff';
        this._flashAlpha = (1 - u / 0.18) * 0.92;
      }

      if (this.actors.carybrl) {
        this.actors.carybrl.position.set(COAST_X - 4.0, 0.22 + Math.sin(t * 1.2) * 0.12, 2.0);
        this.actors.carybrl.rotation.z = Math.sin(t * 0.9) * 0.03;
      }

      // Sweeping sunrise aerial crane over lighthouse, stone village, fishing boats & moored Carybrl!
      const cX = COAST_X - 24 + eu * 26;
      const cY = 14.5 - eu * 7.8;
      const cZ = sz + 26 - eu * 13;
      this._tmpPos.set(cX + swayX * 2, cY + swayY * 2, cZ);
      this._tmpLook.set(COAST_X + 10 - eu * 12, 3.8 - eu * 1.4, sz - 12 + eu * 11);
      this._applySmoothCamera(camera, this._tmpPos, this._tmpLook, 44, 0, dt, hardCut);

    } else if (fi === 4) {
      // BEAT 4: AWAKENING INSIDE THE WARM CABIN (Captain Jolts Upright in Cold Sweat!)
      this._setAtmos('#1e1510', 0.012);
      this.ambLight.color.setHex(0xffdda8); this.ambLight.intensity = 1.25;
      this.keyLight.color.setHex(0xffe09c); this.keyLight.intensity = 1.95;
      this.cabinLight.intensity = 5.4 + Math.sin(t * 6.5) * 0.4;
      this._sunbeamAlpha = 0.62;

      // Multi-joint Captain acting: slumped -> JOLT UPRIGHT clutching chest -> ragged breath -> steady gaze at blank Diary!
      const cj = this.fx.capJoints || {};
      const jolt = smootherstep(Math.min(1, Math.max(0, (u - 0.10) / 0.22)));
      const settle = smootherstep(Math.min(1, Math.max(0, (u - 0.48) / 0.35)));
      const heave = Math.sin(t * 4.8) * (1 - settle * 0.75) * 0.045;
      if (cj.torso) {
        cj.torso.rotation.x = 0.44 * (1 - jolt) - 0.10 * jolt * (1 - settle) + 0.08 * settle + heave;
      }
      if (cj.head) {
        cj.head.rotation.x = 0.36 * (1 - jolt) - 0.18 * jolt + 0.24 * settle;
        cj.head.rotation.y = Math.sin(t * 0.8) * 0.12 * settle;
      }
      if (cj.armR) cj.armR.rotation.x = 0.32 + jolt * (1 - settle * 0.45) * 0.78;
      if (cj.foreR) cj.foreR.rotation.x = 0.40 + jolt * (1 - settle * 0.35) * 0.92;
      if (cj.armL) cj.armL.rotation.x = 0.28 + settle * 0.28;
      if (cj.foreL) cj.foreL.rotation.x = 0.45;

      // Trembling Special Compass needle on desk
      if (this.actors.compass) {
        const ndl = findNode(this.actors.compass, 'Needle_Pivot');
        if (ndl) ndl.rotation.y = Math.sin(t * 3.8) * 0.18;
      }

      // Smooth warm interior glide from Captain's face over the open blank Diary & Compass!
      this._tmpPos.set(CABIN_X - 0.65 + eu * 0.45 + swayX, 1.56 - eu * 0.08 + swayY, sz + 2.35 - eu * 0.35);
      this._tmpLook.set(CABIN_X + 0.62, 1.18 - eu * 0.16, sz + 0.78);
      this._applySmoothCamera(camera, this._tmpPos, this._tmpLook, 44 - eu * 4, 0, dt, hardCut);

    } else if (fi === 5) {
      // BEAT 5: LOGGING DAY ONE -> SUNLIT BOW DECK WITH LOYAL VICE CAPTAIN!
      const onBow = u >= 0.34;
      if (!onBow) {
        // First third: intimate macro shot of the Captain's quill moving across the blank Diary!
        this._setAtmos('#1e1510', 0.012);
        this._sunbeamAlpha = 0.48;
        const local = u / 0.34;
        if (this.actors.diary) {
          const q = findNode(this.actors.diary, 'Inkpot_Quill');
          if (q) q.rotation.z = Math.sin(t * 8.0) * 0.16;
        }
        this._tmpPos.set(CABIN_X + 0.15 + local * 0.22, 1.52 - local * 0.14, sz + 1.52 - local * 0.20);
        this._tmpLook.set(CABIN_X + 0.68, 0.90, sz + 0.78);
        this._applySmoothCamera(camera, this._tmpPos, this._tmpLook, 32, 0, dt, hardCut);
      } else {
        // Remaining two-thirds: smooth sunlit sweep around the loyal Vice Captain on the Bow Deck!
        const bU = smootherstep((u - 0.34) / 0.66);
        const justCut = (u - 0.34) < 0.03;
        this._setAtmos('#66b8d8', 0.0045);
        this.ambLight.color.setHex(0xeef8ff); this.ambLight.intensity = 1.6;
        this.keyLight.color.setHex(0xffe9ba); this.keyLight.intensity = 2.5;
        this._sunbeamAlpha = 0.35;

        const vj = this.fx.vcJoints || {};
        if (vj.head) vj.head.rotation.y = 0.35 - bU * 0.45; // Turns slowly from harbor toward open horizon!
        if (vj.torso) vj.torso.rotation.z = Math.sin(t * 1.1) * 0.025;

        this._tmpPos.set(BOW_X + 1.8 - bU * 2.4 + swayX, 1.88 + bU * 0.25 + swayY, sz + 0.55 - bU * 1.25);
        this._tmpLook.set(BOW_X - 0.55, 1.52, sz - 3.6 - bU * 3.0);
        this._applySmoothCamera(camera, this._tmpPos, this._tmpLook, 44, 0, dt, justCut);
      }

    } else {
      // BEAT 6: SETTING SAIL PAST WAKE-UP COAST + TITLE REVEAL + SEAMLESS HANDOFF TO VIEW 1 CABIN!
      this._setAtmos('#68bcd8', 0.0038);
      this.ambLight.color.setHex(0xeef8ff); this.ambLight.intensity = 1.65;
      this.keyLight.color.setHex(0xffdf9e); this.keyLight.intensity = 2.6;
      this._sunbeamAlpha = 0.40 * (1 - Math.max(0, (u - 0.72) / 0.28));

      if (this.actors.carybrl) {
        // Carybrl sails cleanly out of Wake-Up Harbor with billowing patched canvas!
        this.actors.carybrl.position.set(COAST_X - 4.0 - eu * 9.5, 0.22 + Math.sin(t * 1.3) * 0.14, 2.0 - eu * 24.0);
        this.actors.carybrl.rotation.z = Math.sin(t * 0.95) * 0.035;
      }

      this._tmpPos.set(COAST_X - 24.5 - eu * 6.0 + swayX * 2, 7.6 + eu * 2.2 + swayY * 2, sz + 8.5 - eu * 18.0);
      this._tmpLook.set(COAST_X - 4.0 - eu * 8.5, 4.4, sz - 1.0 - eu * 22.0);
      this._applySmoothCamera(camera, this._tmpPos, this._tmpLook, 42, 0, dt, hardCut);
    }
  }

  renderOverlay(ctx, W, H) {
    if (!this.active) return;
    const alpha = Math.min(1, this.elapsed / 0.85);
    const fadeOut = Math.min(1, Math.max(0, (this.duration - this.elapsed) / 1.4));
    const masterA = alpha * fadeOut;

    ctx.save();

    // 1. Nightmare Heartbeat Crimson-Dark Vignette Pulse (Beats 0–2)
    if (this._heartbeatPulse > 0.01) {
      const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.22, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(0.75, `rgba(42, 6, 12, ${(0.34 * this._heartbeatPulse).toFixed(3)})`);
      vg.addColorStop(1, `rgba(8, 2, 5, ${(0.78 * this._heartbeatPulse).toFixed(3)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Warm Additive Volumetric Sunrise Rays (Beats 3–6)
    if (this._sunbeamAlpha > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const sg = ctx.createLinearGradient(W * 0.82, 0, W * 0.18, H * 0.92);
      sg.addColorStop(0, `rgba(255, 224, 148, ${(0.34 * this._sunbeamAlpha * fadeOut).toFixed(3)})`);
      sg.addColorStop(0.45, `rgba(255, 206, 120, ${(0.12 * this._sunbeamAlpha * fadeOut).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(255, 195, 100, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // 3. Fatal-Cut / Dawn-Bloom Flash
    if (this._flashAlpha > 0.005) {
      ctx.globalAlpha = this._flashAlpha;
      ctx.fillStyle = this._flashColor;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    // 4. Anamorphic Letterbox Bars (ease smoothly open on final 2 seconds into live Cabin View!)
    const barH = H * 0.125 * this.barProgress;
    ctx.fillStyle = '#030306';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);

    // 5. Minimal Antique Title Card Reveal on Beat 6 ("SOART — THE CURSED VOYAGE")
    if (this.currentFrameIdx === 6 && this.frameLocalProg > 0.08 && this.frameLocalProg < 0.86) {
      const lu = (this.frameLocalProg - 0.08) / 0.78;
      const tA = lu < 0.22 ? lu / 0.22 : lu > 0.72 ? (1 - lu) / 0.28 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, tA)) * 0.94;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = '#f6ebd2';
      const titlePx = Math.max(36, Math.min(62, Math.round(W * 0.044)));
      ctx.font = `normal ${titlePx}px Georgia, "Times New Roman", serif`;
      ctx.fillText('S O A R T', W * 0.5, H * 0.44);
      ctx.fillStyle = 'rgba(236, 206, 138, 0.92)';
      ctx.font = `italic ${Math.max(14, Math.round(titlePx * 0.30))}px Georgia, serif`;
      ctx.fillText('THE CURSED VOYAGE', W * 0.5, H * 0.44 + titlePx * 0.58);
      ctx.restore();
    }

    // 6. Top Prologue Header (Beats 0..1)
    if (this.currentFrameIdx <= 1 && barH > 22) {
      const hdrA = this.currentFrameIdx === 0 ? Math.min(1, this.frameLocalProg * 2.5) : Math.max(0, 1 - this.frameLocalProg * 1.4);
      ctx.globalAlpha = hdrA * 0.84;
      ctx.fillStyle = '#e8d9b8';
      ctx.font = 'italic 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText("Prologue — The Captain's Dream", W * 0.5, barH * 0.56);
    }

    // 7. Synchronized Story Caption in Bottom Letterbox
    const frameSpec = PROLOGUE_EVENT.frames[this.currentFrameIdx];
    if (frameSpec && frameSpec.caption && barH > 24) {
      const cap = interpolateLore(frameSpec.caption, this.cast);
      ctx.globalAlpha = masterA * 0.96;
      ctx.fillStyle = this.currentFrameIdx <= 2 ? '#f3e5c6' : '#f6f0e2';
      const fSize = Math.max(15, Math.min(19, Math.round(W * 0.0135)));
      ctx.font = `${fSize}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      this._drawWrapped(ctx, cap, W * 0.5, H - barH * 0.52, Math.min(W * 0.76, 900), 24);
    }

    // 8. Quiet Subtle Bottom-Right "Skip ›" Cue (never intrudes on the 3D image!)
    if (this.elapsed > 2.2 && !this.closing && barH > 26) {
      const sw = 98, sh = 26;
      const sx = W - sw - 22;
      const sy = H - barH * 0.5 - sh * 0.5;
      this._skipRect = { x: sx, y: sy, w: sw, h: sh };
      ctx.globalAlpha = this._skipHovered ? 0.92 : 0.42;
      ctx.fillStyle = '#e6d7b6';
      ctx.font = '12px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('Skip Prologue ›', W - 26, H - barH * 0.5 + 4);
    } else {
      this._skipRect = null;
    }

    ctx.restore();
  }

  _drawWrapped(ctx, text, cx, y, maxW, lineH) {
    const words = text.split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    const startY = y - ((lines.length - 1) * lineH) * 0.5;
    lines.forEach((l, idx) => ctx.fillText(l, cx, startY + idx * lineH));
  }
}
