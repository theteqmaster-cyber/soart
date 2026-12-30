/**
 * scene3d_cinema.js — Take 3 Multi-Shot 3D Orb Cinema Director + World Government Armada + Exact Facing Math
 *
 * All 16 Forward & Interlude Orb Films (F01..F14, I01..I02):
 *  - Universal `yawToDir(dx, dz) = Math.atan2(-dx, -dz)` and `facePoint(actor, tx, tz)` honoring
 *    Blender's `+Y -> Three.js -Z` forward export axis — ZERO moonwalking or backward-facing actors!
 *  - Upgraded F02 World Government Armada: 28m First-Rate Flagship Dreadnought + 2 flanking Escort
 *    Warships + White Marble Citadel coastline + 18-Marine military parade regiment & Quarterdeck
 *    Command Captain + dedicated Officer's Quarters Dispatch Cut + rolling dual-deck broadside barrage!
 *  - Synced mathematically frame-by-frame to all 65 mastered offline Old Man Narrator voice clips.
 */

import { THREE, loadModel, loadSubModel, findNode } from './model_loader.js';
import { interpolateLore } from './lore_data.js';
import { handlesEndgameOrb, buildEndgameDiorama, animateEndgameDiorama } from './scene3d_cinema_endgame.js';

const STAGE_Z = -900;
const CABIN_OFFSET_X = 65;
const WG_QUARTERS_X = -65; // Dedicated F02 Beat 2 World Government Officer's Quarters set!

/**
 * Exact Blender (+Y front -> Three.js -Z front) facing yaw!
 * Returns rotation.y so an actor's face/nose points cleanly along direction (dx, dz).
 */
function yawToDir(dx, dz) {
  return Math.atan2(-dx, -dz);
}

function facePoint(actor, tx, tz) {
  if (!actor) return;
  actor.rotation.y = yawToDir(tx - actor.position.x, tz - actor.position.z);
}

export class Scene3DCinema {
  constructor(scene) {
    this.scene = scene;
    this.stage = new THREE.Group();
    this.stage.name = 'Orb_Cinema_Stage';
    this.stage.position.set(0, 0, STAGE_Z);
    this.stage.visible = false;
    scene.add(this.stage);

    this.active = false;
    this.orb = null;
    this.cast = null;
    this.elapsed = 0;
    this.duration = 24;
    this.barProgress = 0;
    this.closing = false;
    this.onFinish = null;
    this._audioEngine = null;

    // Offline Old Man Narrator manifest & voice playback
    this.narrationManifest = null;
    this.activeTimeline = [];
    this.currentFrameIdx = 0;
    this.frameLocalProg = 0;
    this._voiceEl = null;
    this._loadNarrationManifest();

    // 5-Light Elevated Cinema Rig
    this.ambLight = new THREE.HemisphereLight(0xaec8e8, 0x162434, 1.15);
    this.keyLight = new THREE.DirectionalLight(0xffe6bd, 2.0);
    this.keyLight.position.set(14, 22, 16);
    this.rimLight = new THREE.DirectionalLight(0x88ccff, 0.85);
    this.rimLight.position.set(-16, 16, -18);
    this.accentLight = new THREE.PointLight(0xffb85c, 4.0, 56, 1.2);
    this.accentLight.position.set(0, 5, 4);
    this.accentLight2 = new THREE.PointLight(0xffb85c, 4.5, 44, 1.25);
    this.accentLight2.position.set(CABIN_OFFSET_X + 0.68, 2.2, 0.78);
    this.stage.add(this.ambLight, this.keyLight, this.rimLight, this.accentLight, this.accentLight2);

    // Live Animated Low-Poly Faceted Stage Ocean
    const waterGeo = new THREE.PlaneGeometry(210, 210, 34, 34);
    waterGeo.rotateX(-Math.PI / 2);
    const nonIdxWater = waterGeo.toNonIndexed();
    const wp = nonIdxWater.attributes.position;
    this._waterOrigX = new Float32Array(wp.count);
    this._waterOrigZ = new Float32Array(wp.count);
    for (let i = 0; i < wp.count; i++) {
      this._waterOrigX[i] = wp.getX(i);
      this._waterOrigZ[i] = wp.getZ(i);
    }
    this.stageWaterMat = new THREE.MeshStandardMaterial({
      color: 0x0d5c6e,
      roughness: 0.34,
      metalness: 0.14,
      flatShading: true,
      emissive: new THREE.Color(0x031218),
      emissiveIntensity: 0.25,
    });
    this.stageWater = new THREE.Mesh(nonIdxWater, this.stageWaterMat);
    this.stageWater.position.y = -0.22;
    this.stage.add(this.stageWater);

    this.actorsGroup = new THREE.Group();
    this.stage.add(this.actorsGroup);

    this.actors = {};
    this.fxParticles = [];
    this.fxNodes = {};
    this._waterAmp = 0.42;
    this._stageId = 0;
    this._tmpColor = new THREE.Color();
    this._tmpColor2 = new THREE.Color();
    this._tmpVec = new THREE.Vector3();

    this._flashColor = '#ffffff';
    this._flashAlpha = 0;
    this._lastDrumFired = false;
  }

  _loadNarrationManifest() {
    if (typeof fetch !== 'function') return;
    const v = (typeof window !== 'undefined' && window.SOART_BOOT && window.SOART_BOOT.assetV) || '1';
    fetch(`/soart/assets/audio/narration/manifest.json?v=${v}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && data.orbs) this.narrationManifest = data;
      })
      .catch(() => {});
  }

  _buildTimelineForOrb(orb) {
    const entry = this.narrationManifest && this.narrationManifest.orbs && this.narrationManifest.orbs[orb.id];
    if (entry && Array.isArray(entry.frames) && entry.frames.length > 0) {
      this.duration = entry.totalDuration;
      return entry.frames.map((ft) => ({ ...ft, _played: false }));
    }
    const frames = orb.frames || [];
    const dur = orb.duration || 24;
    this.duration = dur;
    return frames.map((f, idx) => {
      const startSec = (f.t || 0) * dur;
      const nextT = idx + 1 < frames.length ? frames[idx + 1].t : 1.0;
      const endSec = nextT * dur;
      return {
        frameIdx: idx,
        file: null,
        startSec,
        endSec,
        startFrac: f.t || 0,
        endFrac: nextT,
        durationSec: Math.max(0.5, endSec - startSec),
        _played: false,
      };
    });
  }

  _playVoiceClip(filename) {
    this._stopVoiceClip();
    if (!filename || typeof Audio === 'undefined') return;
    try {
      const a = new Audio(`/soart/assets/audio/narration/${filename}`);
      a.volume = 0.96;
      a.play().catch(() => {});
      this._voiceEl = a;
    } catch (_) {}
  }

  _stopVoiceClip() {
    if (this._voiceEl) {
      try {
        this._voiceEl.pause();
        this._voiceEl.currentTime = 0;
      } catch (_) {}
      this._voiceEl = null;
    }
  }

  play(orb, cast, audioEngine, onFinish) {
    this.active = true;
    this.orb = orb;
    this.cast = cast;
    this._audioEngine = audioEngine || null;
    this.elapsed = 0;
    this.barProgress = 0;
    this.closing = false;
    this.onFinish = onFinish || null;
    this.stage.visible = true;
    this._flashAlpha = 0;
    this._lastDrumFired = false;
    this.currentFrameIdx = 0;
    this.frameLocalProg = 0;

    this._stopVoiceClip();
    this.activeTimeline = this._buildTimelineForOrb(orb);
    this._buildDiorama(orb);

    if (audioEngine) {
      audioEngine.setNarrationDucking(true);
      if (orb.sceneType === 'siren_song' || orb.sceneType === 'wounded_siren') {
        audioEngine.playOrbCue('siren');
      } else if (orb.sceneType === 'old_man_shard' || orb.sceneType === 'battle_the_end') {
        audioEngine.playOrbCue('drum');
      } else {
        audioEngine.playOrbCue('enter');
      }
    }
  }

  requestExit() {
    if (!this.active || this.closing) return;
    this.closing = true;
    this._stopVoiceClip();
    if (this._audioEngine) this._audioEngine.setNarrationDucking(false);
  }

  _clearActors() {
    while (this.actorsGroup.children.length > 0) {
      this.actorsGroup.remove(this.actorsGroup.children[0]);
    }
    this.actors = {};
    this.fxParticles = [];
    this.fxNodes = {};
  }

  _spawn(filename, key, setupFn, stageToken) {
    return loadModel(filename).then((m) => {
      if (this._stageId !== stageToken) return null;
      if (setupFn) setupFn(m);
      this.actorsGroup.add(m);
      this.actors[key] = m;
      return m;
    }).catch(() => null);
  }

  _spawnSub(filename, subName, key, setupFn, stageToken) {
    return loadSubModel(filename, subName).then((m) => {
      if (this._stageId !== stageToken) return null;
      if (setupFn) setupFn(m);
      this.actorsGroup.add(m);
      this.actors[key] = m;
      return m;
    }).catch(() => null);
  }

  /* ── PROCEDURAL CINEMA FX FACTORIES ─────────────────────────────────────── */

  _makeLightCone(colorHex, rTop, rBot, height, opacity = 0.20) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, height, 12, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return new THREE.Mesh(geo, mat);
  }

  _makeShockRing(colorHex, innerR, outerR, opacity = 0.85) {
    const geo = new THREE.RingGeometry(innerR, outerR, 28);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return new THREE.Mesh(geo, mat);
  }

  _makeWantedPosterTexture(layerIdx) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 340;
    const g = c.getContext('2d');
    if (!g) return null;

    const pal = [
      { bg: '#ece1c8', edge: '#bfb08d', ink: '#1d150f', stamp: '#8a2018', label: 'REWARD SMUDGED', sub: 'CRIME: [SCRATCHED]' },
      { bg: '#d6c49d', edge: '#9e855c', ink: '#261a10', stamp: '#6e2816', label: 'ALIAS — 34 YRS', sub: 'DEAD OR ALIVE' },
      { bg: '#bba376', edge: '#7d623b', ink: '#291c11', stamp: '#4e2612', label: 'CENTURY ARCHIVE', sub: 'SAME UNAGING EYES' },
    ][layerIdx] || { bg: '#ece1c8', edge: '#bfb08d', ink: '#1d150f', stamp: '#8a2018', label: 'WANTED', sub: '' };

    g.fillStyle = pal.bg;
    g.fillRect(0, 0, 256, 340);
    g.strokeStyle = pal.edge;
    g.lineWidth = 14;
    g.strokeRect(7, 7, 242, 326);
    g.strokeStyle = pal.ink;
    g.lineWidth = 3;
    g.strokeRect(18, 18, 220, 304);

    g.fillStyle = pal.stamp;
    g.font = 'bold 36px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('WANTED', 128, 60);

    g.fillStyle = layerIdx === 2 ? '#9f875c' : '#d4c5a3';
    g.fillRect(40, 74, 176, 162);
    g.strokeStyle = pal.ink;
    g.lineWidth = 2.5;
    g.strokeRect(40, 74, 176, 162);

    g.fillStyle = '#241e1c';
    g.beginPath();
    g.moveTo(62, 234); g.lineTo(78, 182); g.lineTo(178, 182); g.lineTo(194, 234); g.closePath();
    g.fill();
    g.fillStyle = '#d3b899';
    g.beginPath();
    g.moveTo(96, 114); g.lineTo(160, 114); g.lineTo(154, 178); g.lineTo(128, 194); g.lineTo(102, 178); g.closePath();
    g.fill();
    g.fillStyle = '#1b1615';
    g.beginPath();
    g.moveTo(90, 122); g.lineTo(98, 90); g.lineTo(158, 92); g.lineTo(166, 122); g.lineTo(154, 112); g.lineTo(102, 112); g.closePath();
    g.fill();
    g.fillStyle = '#140e0a';
    g.fillRect(106, 138, 16, 6);
    g.fillRect(134, 138, 16, 6);
    g.fillStyle = '#faf5ea';
    g.fillRect(112, 139, 5, 4);
    g.fillRect(140, 139, 5, 4);

    g.fillStyle = pal.ink;
    g.font = 'bold 17px Georgia, serif';
    g.fillText(pal.label, 128, 268);
    g.font = 'italic 14px Georgia, serif';
    g.fillText(pal.sub, 128, 296);
    if (layerIdx === 0) {
      g.strokeStyle = pal.ink;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(54, 292); g.lineTo(202, 298);
      g.moveTo(62, 300); g.lineTo(194, 288);
      g.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _setStageAtmosphere(bgHex, fogDensity = 0.014) {
    this._tmpColor.set(bgHex);
    this.scene.background = this._tmpColor;
    if (this.scene.fog) {
      this.scene.fog.color.copy(this._tmpColor);
      this.scene.fog.density = fogDensity;
    }
  }

  /**
   * Secondary Cabin Cut Set at X = +CABIN_OFFSET_X.
   * Snaps all relics onto `carybrl_cabin_interior.glb`'s exact `Anchor_*` empties,
   * and faces Captain toward the desk (`-Z` = 0.0) & Vice Captain directly toward Captain!
   */
  _spawnCabinCutSet(tok, opts = {}) {
    const cx = CABIN_OFFSET_X;
    this._spawn('carybrl_cabin_interior.glb', 'cutCabin', (cabin) => {
      cabin.position.set(cx, 0, 0);

      loadModel('prop_brass_lantern.glb').then((lant) => {
        if (this._stageId !== tok) return;
        const aL = findNode(cabin, 'Anchor_DeskLantern');
        if (aL) aL.add(lant);
      }).catch(() => {});

      if (opts.diary) {
        loadModel('relic_cursed_diary.glb').then((diary) => {
          if (this._stageId !== tok) return;
          const cov = findNode(diary, 'Cover_Top');
          if (cov) cov.rotation.z = -2.75;
          const aD = findNode(cabin, 'Anchor_Diary');
          if (aD) aD.add(diary);
          this.actors.cutDiary = diary;
        }).catch(() => {});
      }

      if (opts.compass) {
        loadModel('relic_special_compass.glb').then((comp) => {
          if (this._stageId !== tok) return;
          comp.scale.setScalar(1.38);
          const lid = findNode(comp, 'Lid_Pivot');
          if (lid) lid.rotation.x = -1.72;
          const aC = findNode(cabin, 'Anchor_Compass');
          if (aC) aC.add(comp);
          this.actors.cutCompass = comp;
        }).catch(() => {});
      }

      if (opts.captain) {
        loadModel('char_captain.glb').then((cap) => {
          if (this._stageId !== tok) return;
          // Behind Captain_Desk (at local z=+0.78), facing -Z (0.0) squarely at the open Diary!
          cap.position.set(0.68, -0.22, 1.52);
          cap.rotation.y = yawToDir(0, -1); // 0.0 -> faces desk!
          cabin.add(cap);
          this.actors.cutCaptain = cap;
        }).catch(() => {});
      }

      if (opts.vcDoorway) {
        loadModel('char_vice_captain_human.glb').then((vc) => {
          if (this._stageId !== tok) return;
          vc.position.set(-1.35, 0.0, 1.25);
          facePoint(vc, 0.68, 1.52); // Faces directly toward the Captain across the Cabin!
          cabin.add(vc);
          this.actors.cutVcDoor = vc;
        }).catch(() => {});
      }
    }, tok);
  }

  /* ── DIORAMA BUILDERS FOR ALL 16 FORWARD & INTERLUDE ORBS ───────────────── */

  _buildDiorama(orb) {
    this._clearActors();
    const tok = ++this._stageId;
    const type = orb.sceneType;

    // Defaults
    this.stageWater.visible = true;
    this._waterAmp = 0.42;
    this.stageWaterMat.transparent = false;
    this.stageWaterMat.opacity = 1.0;
    this.stageWaterMat.color.set(0x0f5c70);
    this.stageWaterMat.roughness = 0.34;
    this.stageWaterMat.metalness = 0.14;
    this.stageWaterMat.emissive.set(0x031218);
    this.ambLight.color.set(0x9ec5e6);
    this.ambLight.groundColor.set(0x162434);
    this.ambLight.intensity = 1.1;
    this.keyLight.color.set(0xffe6bd);
    this.keyLight.intensity = 2.0;
    this.keyLight.position.set(14, 22, 16);
    this.rimLight.color.set(0x88c8f8);
    this.rimLight.intensity = 0.85;
    this.rimLight.position.set(-16, 16, -18);
    this.accentLight.color.set(0xffb85c);
    this.accentLight.intensity = 4.0;
    this.accentLight.position.set(0, 4.5, 4);
    this.accentLight2.color.set(0xffb85c);
    this.accentLight2.intensity = 5.0;
    this.accentLight2.position.set(CABIN_OFFSET_X + 0.68, 2.05, 0.78);

    // Delegate all 31 bespoke Act II–IV Endgame Orbs (R01..R14, S01..S04, E01..E04, F01_WAR..F09_WHY) cleanly!
    if (handlesEndgameOrb(orb)) {
      buildEndgameDiorama(this, orb, tok);
      return;
    }

    if (type === 'soul_borrowing') {
      // ── F01: Thalori walks NOSE-FIRST left->right toward sleeping dockhand + browSeal squarely on forehead! ──
      this.stageWaterMat.color.set(0x081a2a);
      this.ambLight.intensity = 0.55;
      this.keyLight.color.set(0x7ca2d4);
      this.keyLight.intensity = 1.05;
      this.rimLight.color.set(0x52e5ff);
      this.rimLight.intensity = 0.9;
      this.accentLight.color.set(0xf5b841);
      this.accentLight.intensity = 6.5;
      this.accentLight.position.set(0.75, 3.6, 0.75);

      this._spawn('landmark_trade_pier.glb', 'pier', (m) => { m.position.set(0, 0, 0); }, tok);
      this._spawnSub('buildings_z1_human.glb', 'B05_CargoCrane_Root', 'bgCrane', (m) => {
        m.position.set(7.5, 0.3, -6.5);
        m.rotation.y = -0.35;
        m.scale.setScalar(1.15);
      }, tok);
      this._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
        m.position.set(-10.5, 0.1, 3.2);
        m.rotation.y = 0.28;
      }, tok);
      // Sleeping dockhand lying cleanly on OPEN front pier planks: boots at z=+1.25, FOREHEAD cleanly at (1.18, 1.12, -0.22)!
      this._spawn('char_sailor_npc.glb', 'host', (m) => {
        m.position.set(1.18, 0.96, 1.25);
        m.rotation.set(-Math.PI * 0.48, 0.0, 0.0);
      }, tok);
      // Thalori walks left->right (+X) facing RIGHT (-PI/2) squarely toward the sleeping dockhand!
      this._spawn('char_vice_captain_thalori.glb', 'vcThalori', (m) => {
        m.position.set(-2.6, 0.85, 0.15);
        m.rotation.y = yawToDir(1, -0.1);
      }, tok);
      this._spawn('char_vice_captain_human.glb', 'vcHuman', (m) => {
        m.position.set(0.28, 0.85, 0.05);
        facePoint(m, 1.18, -0.22);
        m.visible = false;
      }, tok);

      const cone = this._makeLightCone(0xffca68, 0.22, 2.45, 4.2, 0.14);
      cone.position.set(0.75, 2.55, 0.45);
      this.actorsGroup.add(cone);
      this.fxNodes.lampCone = cone;

      // Luminous golden forehead seal ("One Without a Soul") directly over the sleeping dockhand's forehead!
      const browSeal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0 })
      );
      browSeal.position.set(1.18, 1.22, -0.22);
      this.actorsGroup.add(browSeal);
      this.fxNodes.browSeal = browSeal;

      for (let i = 0; i < 20; i++) {
        const p = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.052, 0),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfef08a : 0xf5b841 })
        );
        p.userData = { ph: i / 20, r: 0.11 + (i % 4) * 0.06 };
        p.visible = false;
        this.actorsGroup.add(p);
        this.fxParticles.push(p);
      }

      this._spawnCabinCutSet(tok, { diary: true, captain: true });

    } else if (type === 'gov_warship') {
      // ── F02: COLOSSAL WORLD GOVERNMENT NAVAL ARMADA! (3 Warships + White Citadel + 18-Marine Parade Regiment + Officer's Quarters Cut + Rolling Dual-Deck Broadside!) ──
      this.stageWaterMat.color.set(0x1494a8);
      this._waterAmp = 0.58;
      this.ambLight.color.set(0xeef8ff);
      this.ambLight.groundColor.set(0x4a8298);
      this.ambLight.intensity = 1.65;
      this.keyLight.color.set(0xfff6e0);
      this.keyLight.intensity = 2.6;
      this.keyLight.position.set(22, 28, 24);
      // Bright sun bounce from opposite side so white WG sails NEVER fall into dark grey shadow!
      this.rimLight.color.set(0xfff4e0);
      this.rimLight.intensity = 1.55;
      this.rimLight.position.set(-24, 20, -22);

      // 1. Flagship Dreadnought (28m Man-o'-War!) with 19 Officers & Marines parented directly onto her decks!
      this._spawn('ship_wg_warship.glb', 'warship', (flagship) => {
        flagship.position.set(-14.0, 0.2, -5.0);
        flagship.rotation.y = 0.12;
        flagship.scale.setScalar(1.04);

        // WG Warship Captain towering on Quarterdeck Command Podium (local z=+5.65, y=5.02) facing -Z toward his regiment!
        loadSubModel('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root').then((cap) => {
          if (this._stageId !== tok) return;
          cap.position.set(0.0, 5.02, 5.65);
          cap.rotation.y = yawToDir(0, -1); // Faces -Z squarely down over the 16 Marines!
          cap.scale.setScalar(1.18);
          flagship.add(cap);
          this.actors.wgCap = cap;
        }).catch(() => {});

        // 2 Flanking Flag Officers on the Quarterdeck Balcony facing -Z!
        for (const [tag, ox] of [['wgOffL', -2.0], ['wgOffR', 2.0]]) {
          loadSubModel('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root').then((off) => {
            if (this._stageId !== tok) return;
            off.position.set(ox, 4.68, 6.25);
            off.rotation.y = yawToDir(0, -1);
            off.scale.setScalar(1.06);
            flagship.add(off);
            this.actors[tag] = off;
          }).catch(() => {});
        }

        // 16 Disciplined Marines in crisp 4x4 Military Parade Formation on Main Parade Deck — ALL facing +Z up at their Captain!
        const cols = [-2.25, -0.75, 0.75, 2.25];
        const rows = [2.6, 0.8, -1.0, -2.8];
        let mIdx = 0;
        for (const rz of rows) {
          for (const rx of cols) {
            const idx = mIdx++;
            loadSubModel('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root').then((m) => {
              if (this._stageId !== tok) return;
              m.position.set(rx, 2.98, rz);
              m.rotation.y = yawToDir(0, 1); // Math.PI -> Faces +Z straight up at Captain on Quarterdeck!
              flagship.add(m);
              this.actors[`wgCrew${idx}`] = m;
            }).catch(() => {});
          }
        }
      }, tok);

      // 2. Twin Flanking Escort Warships in Naval Armada V-Formation!
      this._spawn('ship_wg_warship.glb', 'escortL', (m) => {
        m.position.set(-34, 0.2, -22);
        m.rotation.y = 0.14;
        m.scale.setScalar(0.72);
      }, tok);
      this._spawn('ship_wg_warship.glb', 'escortR', (m) => {
        m.position.set(-31, 0.2, 15);
        m.rotation.y = 0.10;
        m.scale.setScalar(0.72);
      }, tok);

      // 3. Gleaming White Marble World Government Citadel Horizon Backdrop!
      this._spawn('landmark_z1_gov_fortress.glb', 'bgFort', (m) => {
        m.position.set(-22, 0.2, -56);
        m.scale.setScalar(2.2);
      }, tok);
      this._spawnSub('buildings_z1_human.glb', 'B07_WGCustomsArch_Root', 'bgArch', (m) => {
        m.position.set(-46, 0.4, -44);
        m.scale.setScalar(2.1);
      }, tok);
      this._spawnSub('buildings_z1_human.glb', 'B09_SeaBattery_Root', 'bgBat', (m) => {
        m.position.set(2, 0.4, -52);
        m.scale.setScalar(2.0);
      }, tok);
      this._spawnSub('buildings_z1_human.glb', 'B08_SemaphoreTower_Root', 'bgSem', (m) => {
        m.position.set(-8, 1.2, -54);
        m.scale.setScalar(2.2);
      }, tok);

      // 4. Outnumbered yet calm Carybrl slicing turquoise swells across the broadside!
      this._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
        m.position.set(16.0, 0.1, 4.5);
        m.rotation.y = -0.35;
      }, tok);

      // 5. Rolling Dual-Deck Broadside Barrage: 8 arcing cannonballs + 8 billowing gunsmoke clouds + 6 multi-puff frothy splash clusters!
      for (let i = 0; i < 8; i++) {
        const deckY = i % 2 === 0 ? 2.1 : 3.4;
        const ball = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.28, 0),
          new THREE.MeshBasicMaterial({ color: 0xffb347 })
        );
        ball.userData = { kind: 'ball', ph: i * 0.125, lane: (i - 3.5) * 1.6, deckY };
        ball.visible = false;
        this.actorsGroup.add(ball);
        this.fxParticles.push(ball);

        const smoke = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.35, 1),
          new THREE.MeshStandardMaterial({ color: 0xe6edf4, flatShading: true, transparent: true, opacity: 0.78 })
        );
        smoke.userData = { kind: 'smoke', ph: i * 0.125, lane: (i - 3.5) * 1.8, deckY };
        smoke.visible = false;
        this.actorsGroup.add(smoke);
        this.fxParticles.push(smoke);
      }
      for (let i = 0; i < 6; i++) {
        const grp = new THREE.Group();
        const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf6fdff, transparent: true, opacity: 0.92 });
        for (let p = 0; p < 5; p++) {
          const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62 + (p % 2) * 0.36, 1), whiteMat);
          puff.position.set((p - 2) * 0.38, p * 0.80, ((p * 3) % 3 - 1) * 0.34);
          grp.add(puff);
        }
        const ring = this._makeShockRing(0xeefaff, 0.85, 1.65, 0.85);
        ring.rotation.x = -Math.PI * 0.5;
        ring.position.y = 0.25;
        grp.add(ring);
        grp.userData = { kind: 'splash', ph: i * 0.167, x: 10.5 + (i % 3) * 4.2, z: -1.5 + i * 2.2 };
        grp.visible = false;
        this.actorsGroup.add(grp);
        this.fxParticles.push(grp);
      }

      // 6. Dedicated Beat 2 "Private Quarters" Dispatch Cut Set (X = WG_QUARTERS_X = -65)!
      const qx = WG_QUARTERS_X;
      const qRoom = new THREE.Mesh(
        new THREE.BoxGeometry(9, 5.5, 9),
        new THREE.MeshStandardMaterial({ color: 0x1e2c3e, side: THREE.BackSide, flatShading: true })
      );
      qRoom.position.set(qx, 2.75, 0);
      this.actorsGroup.add(qRoom);
      const qTrim = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 0.22, 8.8),
        new THREE.MeshStandardMaterial({ color: 0xd4a644, side: THREE.BackSide, flatShading: true })
      );
      qTrim.position.set(qx, 2.4, 0);
      this.actorsGroup.add(qTrim);
      const qTable = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.88, 1.3),
        new THREE.MeshStandardMaterial({ color: 0x3b2416, flatShading: true })
      );
      qTable.position.set(qx, 0.44, 0);
      this.actorsGroup.add(qTable);
      this._spawn('prop_wax_letter_desk.glb', 'wgDispatch', (m) => {
        m.position.set(qx, 0.90, 0.05);
        m.scale.setScalar(1.85);
      }, tok);
      this._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', 'wgQCap', (m) => {
        m.position.set(qx, 0.0, -1.05);
        m.rotation.y = yawToDir(0, 1); // Faces +Z across the dispatch table toward camera & courier!
        m.scale.setScalar(1.16);
      }, tok);
      this._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', 'wgQCourier', (m) => {
        m.position.set(qx + 1.25, 0.0, 1.15);
        facePoint(m, qx, -1.05); // Faces Captain cleanly!
      }, tok);

      // 7. Beat 4 Calm Carybrl Deck Contrast Set (X = +CABIN_OFFSET_X) — exact facePoint!
      this._spawn('carybrl_stern_deck.glb', 'cutStern', (m) => { m.position.set(CABIN_OFFSET_X, 0, 0); }, tok);
      this._spawn('relic_gramophone.glb', 'cutGramo', (m) => {
        m.position.set(CABIN_OFFSET_X - 1.25, 0.96, 0.85);
        m.scale.setScalar(1.38);
      }, tok);
      this._spawn('char_captain.glb', 'cutCap', (m) => {
        m.position.set(CABIN_OFFSET_X - 0.45, 0.22, 1.12);
        facePoint(m, CABIN_OFFSET_X - 1.25, 0.85); // Faces straight at the spinning Gramophone!
      }, tok);
      this._spawn('char_vice_captain_human.glb', 'cutVc', (m) => {
        m.position.set(CABIN_OFFSET_X + 1.15, 0.22, 0.92);
        facePoint(m, CABIN_OFFSET_X + 1.55, 0.85); // Faces straight at the swapping pennant!
      }, tok);
      const swapFlag = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.54, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xb83428, flatShading: true })
      );
      swapFlag.position.set(CABIN_OFFSET_X + 1.55, 2.25, 0.85);
      this.actorsGroup.add(swapFlag);
      this.fxNodes.swapFlag = swapFlag;

    } else if (type === 'shrine_offering') {
      // ── F03: Priestess, Devotees & Unbowed Spy face SEAWARD (+Z) toward Carybrl; Bow Deck Crew face FORWARD (-Z)! ──
      this.stageWaterMat.color.set(0x0b3a42);
      this._waterAmp = 0.34;
      this.ambLight.color.set(0x7ba4b0);
      this.ambLight.intensity = 1.15;
      this.keyLight.color.set(0xbad6e4);
      this.keyLight.intensity = 1.25;
      this.accentLight.color.set(0xffe08a);
      this.accentLight.intensity = 7.5;
      this.accentLight.position.set(0, 3.2, 1.5);

      this._spawn('landmark_z2_shrine_pier.glb', 'shrine', (m) => { m.position.set(0, 0, -2.0); }, tok);
      this._spawnSub('buildings_z2_superstition.glb', 'B13_ShrinePavilion_Root', 'bgPav', (m) => {
        m.position.set(-7.5, 0.2, -7.5);
        m.rotation.y = 0.4;
      }, tok);
      this._spawnSub('buildings_z2_superstition.glb', 'B15_WindChimeSpire_Root', 'bgSpire', (m) => {
        m.position.set(8.5, 0.6, -9.0);
      }, tok);
      this._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
        m.position.set(2.5, 0.1, 16.5);
        m.rotation.y = -1.35;
      }, tok);

      // Everyone on the pier faces +Z (Math.PI) straight seaward toward the arriving Carybrl!
      this._spawnSub('npc_z2_shrine_and_spy.glb', 'Z2_Priestess_Root', 'priestess', (m) => {
        m.position.set(0.0, 0.72, 0.85);
        m.rotation.y = yawToDir(0, 1);
      }, tok);
      for (const [idx, dx, dz] of [[0, -1.05, -0.05], [1, 1.05, -0.05], [2, -0.9, -1.05], [3, 0.9, -1.05], [4, -0.1, -1.5]]) {
        this._spawnSub('npc_z2_shrine_and_spy.glb', 'Z2_Devotee_Root', `dev${idx}`, (m) => {
          m.position.set(dx, 0.72, dz);
          m.rotation.y = yawToDir(0, 1);
        }, tok);
      }
      this._spawnSub('npc_z2_shrine_and_spy.glb', 'Z2_WGSpy_Root', 'spyBack', (m) => {
        m.position.set(1.25, 0.72, -2.45);
        m.rotation.y = yawToDir(0, 1);
      }, tok);

      // Cut 4 Bow Deck: Captain & VC face FORWARD (-Z = 0.0) toward the offering boat & camera!
      this._spawn('carybrl_bow_deck.glb', 'cutBow', (m) => { m.position.set(CABIN_OFFSET_X, 0, 0); }, tok);
      this._spawn('char_vice_captain_human.glb', 'cutVc', (m) => {
        m.position.set(CABIN_OFFSET_X - 0.68, 0.35, -1.15);
        m.rotation.y = yawToDir(0, -1); // 0.0 -> faces bow & camera!
      }, tok);
      this._spawn('char_captain.glb', 'cutCap', (m) => {
        m.position.set(CABIN_OFFSET_X + 0.72, 0.35, -1.05);
        m.rotation.y = yawToDir(-0.15, -1);
      }, tok);

    } else if (type === 'crew_leaves') {
      // ── F04: Quarterdeck trio face EACH OTHER cleanly using facePoint! ──
      this.stageWaterMat.color.set(0x072834);
      this._waterAmp = 0.45;
      this.ambLight.intensity = 0.62;
      this.keyLight.color.set(0x88b0dc);
      this.accentLight.color.set(0xffb858);
      this.accentLight.intensity = 5.5;

      this._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
        m.position.set(0, 0.1, 10.5);
        m.rotation.y = Math.PI;
      }, tok);
      this._spawn('prop_rowboat_skiff.glb', 'skiff', (m) => { m.position.set(0, 0.05, 1.0); }, tok);
      this._spawnSub('npc_crew_deckhands.glb', 'Crew_Runaway_Root', 'crewRow', (m) => {
        m.position.set(0, 0.36, 1.08);
        m.rotation.y = yawToDir(0, 1); // Seated rower faces stern (+Z) pulling oars toward -Z mist!
        m.scale.setScalar(0.84);
        const rod = findNode(m, 'Fishing_Rod_Pivot');
        if (rod) rod.visible = false;
      }, tok);

      this._spawn('carybrl_stern_deck.glb', 'cutStern', (m) => { m.position.set(CABIN_OFFSET_X, 0, 0); }, tok);
      this._spawnSub('npc_crew_deckhands.glb', 'Crew_Runaway_Root', 'crewDeck', (m) => {
        m.position.set(CABIN_OFFSET_X - 1.15, 0.22, 1.15);
        facePoint(m, CABIN_OFFSET_X + 0.48, 0.92); // Looks directly at Captain!
        const rod = findNode(m, 'Fishing_Rod_Pivot');
        if (rod) rod.visible = false;
      }, tok);
      this._spawn('char_captain.glb', 'cutCap', (m) => {
        m.position.set(CABIN_OFFSET_X + 0.48, 0.22, 0.92);
        facePoint(m, CABIN_OFFSET_X - 1.15, 1.15); // Looks directly at Runaway!
      }, tok);
      this._spawn('char_vice_captain_human.glb', 'cutVc', (m) => {
        m.position.set(CABIN_OFFSET_X + 1.25, 0.22, 1.48);
        facePoint(m, CABIN_OFFSET_X - 1.15, 1.15); // Looks directly at Runaway!
      }, tok);

      for (let i = 0; i < 55; i++) {
        const drop = new THREE.Mesh(
          new THREE.BoxGeometry(0.028, 0.52, 0.028),
          new THREE.MeshBasicMaterial({ color: 0xc2def4, transparent: true, opacity: 0.58 })
        );
        const onDeck = i < 28;
        drop.userData = {
          baseX: (onDeck ? CABIN_OFFSET_X : 0) + (Math.random() - 0.5) * 14,
          baseZ: (Math.random() - 0.5) * 14,
          y: Math.random() * 10,
          spd: 12 + Math.random() * 5,
        };
        this.actorsGroup.add(drop);
        this.fxParticles.push(drop);
      }

    } else if (type === 'spy_letter') {
      // ── F05: Kneeling crowd faces seaward (+Z), Spy stands upright facing +Z watching; Courier rows cleanly! ──
      this.stageWaterMat.color.set(0x071a28);
      this._waterAmp = 0.36;
      this.ambLight.intensity = 0.55;
      this.keyLight.color.set(0x7a9cc2);
      this.keyLight.intensity = 0.95;

      this._spawn('landmark_z2_shrine_pier.glb', 'spyPier', (m) => { m.position.set(-38, 0, -1.5); }, tok);
      for (let k = 0; k < 4; k++) {
        this._spawnSub('npc_z2_shrine_and_spy.glb', 'Z2_Devotee_Root', `sDev${k}`, (m) => {
          m.position.set(-39.3 + k * 0.85, 0.72, 0.35);
          m.rotation.y = yawToDir(0, 1);
        }, tok);
      }
      this._spawnSub('npc_z2_shrine_and_spy.glb', 'Z2_WGSpy_Root', 'spyTall', (m) => {
        m.position.set(-37.8, 0.72, -1.15);
        m.rotation.y = yawToDir(0, 1); // Unbowed Spy facing +Z straight toward camera/sea!
      }, tok);

      const deskBackdrop = new THREE.Mesh(
        new THREE.BoxGeometry(10, 8, 10),
        new THREE.MeshStandardMaterial({ color: 0x0b0a0e, side: THREE.BackSide, flatShading: true })
      );
      deskBackdrop.position.set(0, 2.5, 0);
      this.actorsGroup.add(deskBackdrop);
      this._spawn('prop_wax_letter_desk.glb', 'desk', (m) => {
        m.position.set(0, 0.25, 0);
        m.scale.setScalar(3.6);
      }, tok);
      this._spawnSub('npc_z2_shrine_and_spy.glb', 'Z2_WGSpy_Root', 'spyDesk', (m) => {
        m.position.set(-0.25, -0.65, -1.35);
        m.rotation.y = yawToDir(0, 1); // Looms behind candlelit letter facing +Z toward desk!
        m.scale.setScalar(1.1);
      }, tok);
      const glint = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.10, 0),
        new THREE.MeshBasicMaterial({ color: 0xfff8d6, transparent: true, opacity: 0.92 })
      );
      glint.position.set(0.38, 0.46, 0.28);
      this.actorsGroup.add(glint);
      this.fxNodes.signetGlint = glint;

      this._spawn('prop_rowboat_skiff.glb', 'courierSkiff', (m) => {
        m.position.set(CABIN_OFFSET_X, 0.08, 6);
        m.traverse((n) => {
          if (n.isMesh && n.material) n.material.color.multiplyScalar(0.55);
        });
      }, tok);
      this._spawnSub('npc_z2_shrine_and_spy.glb', 'Z2_WGSpy_Root', 'courierRow', (m) => {
        m.position.set(CABIN_OFFSET_X, 0.36, 6.1);
        m.rotation.y = yawToDir(0, 1); // Seated rower pulling oars toward -Z Human Sea!
        m.scale.setScalar(0.82);
      }, tok);
      const wakeGeo = new THREE.PlaneGeometry(2.6, 11.5, 2, 6);
      wakeGeo.rotateX(-Math.PI * 0.5);
      const wakeMat = new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.42, depthWrite: false });
      const wakeRibbon = new THREE.Mesh(wakeGeo, wakeMat);
      wakeRibbon.position.set(CABIN_OFFSET_X, 0.06, 12.6);
      this.actorsGroup.add(wakeRibbon);
      this.fxNodes.courierWake = wakeRibbon;

    } else if (type === 'mask_village') {
      // ── F06: Villagers face CAMERA (+Z), Wife runs NOSE-FIRST toward husband, VC faces CAMERA (-Z) touching cheek! ──
      this.stageWaterMat.color.set(0x0c1b28);
      this._waterAmp = 0.28;
      this._spawn('landmark_z3_mask_village.glb', 'village', (m) => {
        m.position.set(0, -0.5, 0);
        const bigMask = findNode(m, 'Prop_Cedar_Mask');
        if (bigMask) bigMask.visible = false;
      }, tok);
      this._spawnSub('buildings_z3_cursed.glb', 'B20_MaskWorkshop_Root', 'bgShop', (m) => {
        m.position.set(-7.2, 2.2, -4.5);
        m.rotation.y = 0.35;
      }, tok);
      this._spawnSub('buildings_z3_cursed.glb', 'B25_EclipseBelfry_Root', 'bgBelfry', (m) => {
        m.position.set(6.8, 2.5, -5.2);
        m.rotation.y = -0.35;
      }, tok);

      this._spawnSub('npc_z3_mask_villagers.glb', 'Z3_MaskVillager_Root', 'mv1', (m) => {
        m.position.set(-2.1, 2.7, 1.6);
        m.rotation.y = yawToDir(0.2, 1); // Faces +Z toward camera so cedar mask lifts cleanly on face!
      }, tok);
      this._spawnSub('npc_z3_mask_villagers.glb', 'Z3_MaskVillager_Root', 'mv2', (m) => {
        m.position.set(-1.05, 2.7, 1.35);
        m.rotation.y = yawToDir(-0.15, 1);
      }, tok);
      this._spawnSub('npc_z3_mask_villagers.glb', 'Z3_LateFisherman_Root', 'lateFish', (m) => {
        m.position.set(0.35, 2.74, 2.1);
        m.rotation.y = yawToDir(0, 1); // Faces +Z camera!
      }, tok);
      this._spawnSub('npc_z3_mask_villagers.glb', 'Z3_Wife_Root', 'wife', (m) => {
        m.position.set(1.75, 2.72, 2.15);
        facePoint(m, 0.35, 2.1); // Runs NOSE-FIRST left toward Late Fisherman!
      }, tok);

      for (let i = 0; i < 3; i++) {
        const r = this._makeShockRing(0x7dd3fc, 0.22, 0.27, 0.0);
        r.position.set(0.35, 4.18, 2.18);
        r.userData = { ph: i / 3 };
        this.actorsGroup.add(r);
        this.fxParticles.push(r);
      }

      this._spawn('carybrl_bow_deck.glb', 'cutBow', (m) => { m.position.set(CABIN_OFFSET_X, 0, 0); }, tok);
      this._spawn('char_vice_captain_human.glb', 'cutVc', (m) => {
        m.position.set(CABIN_OFFSET_X, 0.38, -1.15);
        m.rotation.y = yawToDir(0, -1); // 0.0 -> Faces bow & camera at z=-3.05 so we see his face & cheek touch!
      }, tok);

    } else if (type === 'sunken_ruins') {
      // ── F07: VC faces glowing Cadryla doorway; Captain faces +Z squarely gripping Helm_Wheel! ──
      this.stageWaterMat.color.set(0x04222b);
      this.stageWaterMat.emissive.set(0x043038);
      this._waterAmp = 0.44;
      this.ambLight.color.set(0x367888);
      this.accentLight.color.set(0x4cf2ff);
      this.accentLight.intensity = 8.0;
      this.accentLight.position.set(0, 3.2, 2.2);

      this._spawn('landmark_z3_sunken_ruins.glb', 'ruins', (m) => { m.position.set(0, -0.4, -2.0); }, tok);
      this._spawnSub('buildings_z3_cursed.glb', 'B22_CadrylaObelisk_Root', 'bgObelisk', (m) => {
        m.position.set(-7.5, -0.6, 2.5);
        m.rotation.y = 0.45;
        m.scale.setScalar(1.3);
      }, tok);
      this._spawnSub('buildings_z3_cursed.glb', 'B24_DrownedColonnade_Root', 'bgCol', (m) => {
        m.position.set(8.5, -0.5, 1.5);
        m.scale.setScalar(1.25);
      }, tok);
      this._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
        m.position.set(5.2, 0.1, 9.2);
        m.rotation.y = -0.35;
      }, tok);
      this._spawn('char_vice_captain_thalori.glb', 'vc', (m) => {
        m.position.set(3.2, 1.45, 5.8);
        facePoint(m, 0.0, -2.0); // Faces straight toward the Cadryla temple portal!
      }, tok);

      const beam = this._makeLightCone(0x48f5ff, 0.55, 3.4, 12.0, 0.0);
      beam.position.set(0, 2.6, 2.5);
      beam.rotation.x = Math.PI * 0.5;
      this.actorsGroup.add(beam);
      this.fxNodes.portalBeam = beam;

      for (let i = 0; i < 28; i++) {
        const bub = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.055 + (i % 3) * 0.025, 0),
          new THREE.MeshBasicMaterial({ color: 0x7ffaff, transparent: true, opacity: 0.78 })
        );
        bub.userData = { x: (Math.random() - 0.5) * 3.8, z: -1.6 + Math.random() * 4.2, ph: i / 28 };
        this.actorsGroup.add(bub);
        this.fxParticles.push(bub);
      }

      this._spawn('carybrl_stern_deck.glb', 'cutStern', (m) => { m.position.set(CABIN_OFFSET_X, 0, 0); }, tok);
      this._spawn('char_captain.glb', 'cutCap', (m) => {
        m.position.set(CABIN_OFFSET_X, 0.22, -1.15);
        facePoint(m, CABIN_OFFSET_X, -0.56); // Math.PI -> Faces +Z squarely gripping Helm_Wheel!
      }, tok);

    } else if (type === 'siren_song') {
      // ── F08: Siren faces camera (+Z); tranceCrew & vcDeck walk/face FORWARD (-Z) over the bow rail! ──
      this.stageWaterMat.color.set(0x041e24);
      this.stageWaterMat.emissive.set(0x074038);
      this._waterAmp = 0.50;
      this.ambLight.color.set(0x2d746e);
      this.ambLight.intensity = 1.1;
      this.keyLight.color.set(0x88f4d8);
      this.keyLight.intensity = 1.45;
      this.accentLight.color.set(0x34f0b8);
      this.accentLight.intensity = 7.5;
      this.accentLight.position.set(0, 4.5, 3.2);

      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(2.4, 5.2, 7),
        new THREE.MeshStandardMaterial({ color: 0x1a2228, roughness: 0.9, flatShading: true })
      );
      spire.position.set(0, 1.9, 0);
      this.actorsGroup.add(spire);
      const spireRock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.85, 0),
        new THREE.MeshStandardMaterial({ color: 0x1e2830, roughness: 0.9, flatShading: true })
      );
      spireRock.position.set(1.6, 0.3, 0.8);
      this.actorsGroup.add(spireRock);

      this._spawnSub('creature_siren_and_leviathan.glb', 'Siren_Root', 'siren', (m) => {
        m.position.set(0, 3.65, 0.15);
        m.rotation.y = yawToDir(0, 1); // Math.PI -> glowing singing eyes straight at camera!
        m.scale.setScalar(1.38);
      }, tok);
      this._spawnSub('creature_siren_and_leviathan.glb', 'Leviathan_Shadow_Root', 'leviathan', (m) => {
        m.position.set(-14, -0.35, 1.5);
        m.rotation.y = yawToDir(1, 0); // -PI/2 -> Glides NOSE-FIRST left->right (+X)!
        m.scale.setScalar(3.4);
      }, tok);

      const fogMat = new THREE.MeshBasicMaterial({ color: 0x3b7876, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false });
      const fogL = new THREE.Mesh(new THREE.PlaneGeometry(18, 20), fogMat);
      const fogR = new THREE.Mesh(new THREE.PlaneGeometry(18, 20), fogMat);
      fogL.position.set(-4.5, 6, 5.8);
      fogR.position.set( 4.5, 6, 5.8);
      this.actorsGroup.add(fogL, fogR);
      this.fxNodes.fogL = fogL;
      this.fxNodes.fogR = fogR;

      const splashGrp = new THREE.Group();
      const spMat = new THREE.MeshBasicMaterial({ color: 0xc2fcf5, transparent: true, opacity: 0.0 });
      for (let k = 0; k < 5; k++) {
        const pf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65, 1), spMat);
        pf.position.set((k - 2) * 0.5, k * 0.45, ((k * 3) % 3 - 1) * 0.4);
        splashGrp.add(pf);
      }
      splashGrp.position.set(0, 0.2, 1.2);
      this.actorsGroup.add(splashGrp);
      this.fxNodes.sirenSplash = splashGrp;
      this.fxNodes.sirenSplashMat = spMat;

      this._spawn('carybrl_bow_deck.glb', 'cutBow', (m) => { m.position.set(CABIN_OFFSET_X, 0, 0); }, tok);
      this._spawnSub('npc_crew_deckhands.glb', 'Crew_NetMender_Root', 'tranceCrew', (m) => {
        m.position.set(CABIN_OFFSET_X - 0.85, 0.35, -0.35);
        m.rotation.y = yawToDir(0, -1); // 0.0 -> Walks NOSE-FIRST forward toward bow rail (-Z)!
      }, tok);
      this._spawn('char_vice_captain_human.glb', 'vcDeck', (m) => {
        m.position.set(CABIN_OFFSET_X + 0.65, 0.35, -1.35);
        m.rotation.y = yawToDir(0, -1); // 0.0 -> Faces forward (-Z) firing acoustic shockwave!
      }, tok);

      const ring1 = this._makeShockRing(0x52f8ff, 0.45, 0.72, 0.0);
      const ring2 = this._makeShockRing(0xa5f3fc, 0.35, 0.55, 0.0);
      ring1.position.set(CABIN_OFFSET_X + 0.65, 1.85, -1.8);
      ring2.position.set(CABIN_OFFSET_X + 0.65, 1.85, -1.8);
      this.actorsGroup.add(ring1, ring2);
      this.fxNodes.shock1 = ring1;
      this.fxNodes.shock2 = ring2;

    } else if (type === 'giant_eye') {
      // ── F09: Frozen Rain + Anchor_Compass + Unobstructed High Crane Over Colossal Abyssal Eye ──
      this.stageWaterMat.color.set(0x020812);
      this.stageWaterMat.roughness = 0.12;
      this.stageWaterMat.metalness = 0.35;
      this._waterAmp = 0.55;
      this.ambLight.intensity = 0.48;
      this.accentLight.color.set(0x4cf2ff);
      this.accentLight.intensity = 9.0;
      this.accentLight.position.set(0, 2.2, 0);

      this._spawn('creature_abyssal_eye.glb', 'eye', (m) => {
        m.position.set(-1.2, -0.52, -0.8);
        m.scale.setScalar(4.0);
      }, tok);
      this._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
        m.position.set(1.6, 0.35, 1.2);
        m.scale.setScalar(0.62);
      }, tok);

      for (let i = 0; i < 60; i++) {
        const drop = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.08, 0),
          new THREE.MeshBasicMaterial({ color: 0xd0f4ff })
        );
        drop.position.set((Math.random() - 0.5) * 20, 1.2 + Math.random() * 11, (Math.random() - 0.5) * 18);
        drop.scale.set(0.55, 2.4, 0.55);
        drop.userData = { spd: 11 + Math.random() * 6 };
        this.actorsGroup.add(drop);
        this.fxParticles.push(drop);
      }

      this._spawnCabinCutSet(tok, { compass: true });

    } else if (type === 'wanted_posters') {
      // ── F10: Crisp UV-Mapped Peeling Wanted Posters ──
      this.stageWaterMat.color.set(0x5c6672);
      this._waterAmp = 0.12;
      this.ambLight.color.set(0xdbe4ee);
      this.ambLight.intensity = 1.45;
      this.keyLight.color.set(0xf4f8fc);
      this.keyLight.intensity = 1.85;
      this.keyLight.position.set(4, 14, 18);
      this.accentLight.color.set(0xf5f0e2);
      this.accentLight.intensity = 4.5;
      this.accentLight.position.set(0, 2.4, 3.0);

      this._spawn('landmark_z4_abandoned_pier.glb', 'wall', (m) => {
        m.position.set(0, 0, 0);
        const names = ['Poster_Layer_1_Recent', 'Poster_Layer_2_Alias', 'Poster_Layer_3_Century'];
        names.forEach((pName, idx) => {
          const piv = findNode(m, pName);
          const tex = this._makeWantedPosterTexture(idx);
          if (piv && tex) {
            piv.children.forEach((ch) => { ch.visible = false; });
            const plane = new THREE.Mesh(
              new THREE.PlaneGeometry(0.94, 1.26),
              new THREE.MeshStandardMaterial({
                map: tex,
                roughness: 0.78,
                metalness: 0.0,
                side: THREE.DoubleSide,
              })
            );
            plane.position.set(0, -0.62, 0.02 + (2 - idx) * 0.015);
            piv.add(plane);
          }
        });
      }, tok);
      this._spawnSub('buildings_z4_captain.glb', 'B26_AbandonedWarehouse_Root', 'bgWh', (m) => {
        m.position.set(-7.2, 0.2, -5.5);
        m.rotation.y = 0.3;
        m.scale.setScalar(1.25);
      }, tok);
      this._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
        m.position.set(9.5, 0.05, 8.5);
        m.rotation.y = -1.25;
      }, tok);

      for (let i = 0; i < 42; i++) {
        const ash = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.055, 0),
          new THREE.MeshBasicMaterial({ color: 0xf1f5f9 })
        );
        ash.position.set((Math.random() - 0.5) * 20, Math.random() * 8, (Math.random() - 0.5) * 16);
        ash.userData = { spd: 0.65 + Math.random() * 0.5 };
        this.actorsGroup.add(ash);
        this.fxParticles.push(ash);
      }

    } else if (type === 'gangplank_reject') {
      // ── F11: Both VC & Captain walk NOSE-FIRST (-Z = 0.0) onto the Fruit Island! ──
      this.stageWaterMat.color.set(0x64707c);
      this._waterAmp = 0.06;
      this.ambLight.color.set(0xdce4ee);
      this.ambLight.intensity = 1.4;
      this.keyLight.position.set(12, 18, 16);

      this._spawn('landmark_z4_fruit_island.glb', 'isle', (m) => { m.position.set(0, -0.2, -4.5); }, tok);
      this._spawnSub('buildings_z4_captain.glb', 'B28_OrchardShed_Root', 'bgShed', (m) => {
        m.position.set(5.4, 0.55, -7.2);
        m.rotation.y = -0.35;
      }, tok);
      this._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
        m.position.set(-0.5, 0.05, 5.8);
        m.rotation.y = Math.PI * 0.5;
      }, tok);
      this._spawn('char_vice_captain_human.glb', 'vc', (m) => {
        m.position.set(0.55, 0.72, -0.8);
        m.rotation.y = yawToDir(0, -1); // 0.0 -> Walks NOSE-FIRST inland (-Z)!
      }, tok);
      this._spawn('char_captain.glb', 'cap', (m) => {
        m.position.set(0.0, 0.88, 2.55);
        m.rotation.y = yawToDir(0, -1); // 0.0 -> Steps NOSE-FIRST shoreward (-Z) before barrier pushes him back!
      }, tok);

      const barrier = this._makeShockRing(0xffffff, 0.12, 2.1, 0.0);
      barrier.position.set(0.0, 1.65, -0.25);
      this.actorsGroup.add(barrier);
      this.fxNodes.barrier = barrier;

      const recoilWave = new THREE.Mesh(
        new THREE.BoxGeometry(10.0, 0.75, 1.4),
        new THREE.MeshBasicMaterial({ color: 0xf4faff, transparent: true, opacity: 0.0 })
      );
      recoilWave.position.set(0.0, 0.30, 0.6);
      this.actorsGroup.add(recoilWave);
      this.fxNodes.recoilWave = recoilWave;

    } else if (type === 'crew_graveyard') {
      // ── F12: VC walks NOSE-FIRST left->right (+X) along crosses; Captain faces FORWARD (-Z) holding horizontal spyglass! ──
      this.stageWaterMat.color.set(0x525d6a);
      this._waterAmp = 0.10;
      this.ambLight.color.set(0xcfd8e2);
      this.ambLight.intensity = 1.3;

      this._spawn('landmark_z4_crew_graveyard.glb', 'gy', (m) => { m.position.set(0, -0.3, 0); }, tok);
      this._spawnSub('buildings_z4_captain.glb', 'B29_GraveyardChapel_Root', 'bgChapel', (m) => {
        m.position.set(-4.6, 2.9, -6.4);
        m.rotation.y = 0.25;
        m.scale.setScalar(0.86);
      }, tok);
      this._spawn('char_vice_captain_human.glb', 'vc', (m) => {
        m.position.set(-2.0, 2.72, 0.85);
        m.rotation.y = yawToDir(1, 0.15); // Walks NOSE-FIRST left->right (+X) past the crosses!
      }, tok);

      for (let i = 0; i < 36; i++) {
        const ash = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.055, 0),
          new THREE.MeshBasicMaterial({ color: 0xeef4fa })
        );
        ash.position.set((Math.random() - 0.5) * 18, Math.random() * 9, (Math.random() - 0.5) * 14);
        ash.userData = { spd: 0.55 + Math.random() * 0.45 };
        this.actorsGroup.add(ash);
        this.fxParticles.push(ash);
      }

      this._spawn('carybrl_bow_deck.glb', 'cutBow', (m) => { m.position.set(CABIN_OFFSET_X, 0, 0); }, tok);
      this._spawn('char_captain.glb', 'cutCap', (m) => {
        m.position.set(CABIN_OFFSET_X, 0.35, -1.25);
        m.rotation.y = yawToDir(0, -1); // 0.0 -> Faces forward (-Z) straight toward Graveyard & camera!
        const armR = findNode(m, 'Arm_R') || findNode(m, 'RightArm');
        if (armR) {
          armR.rotation.x = -1.45;
          armR.rotation.z = 0.25;
        }
      }, tok);
      this._spawn('prop_brass_spyglass.glb', 'cutSpyglass', (m) => {
        m.position.set(CABIN_OFFSET_X + 0.08, 1.88, -1.58);
        m.rotation.set(0.0, 0.0, 0.0); // Horizontal pointing straight forward (-Z)!
        m.scale.setScalar(1.45);
      }, tok);

    } else if (type === 'dream_sharpens') {
      // ── F13: Front-facing White Admiral striding +Z + Cabin Captain facing desk + VC facing Captain! ──
      this.stageWater.visible = false;

      const stoneFloor = new THREE.Mesh(
        new THREE.BoxGeometry(22, 0.5, 22),
        new THREE.MeshStandardMaterial({ color: 0x2a2426, roughness: 0.92, flatShading: true })
      );
      stoneFloor.position.set(0, -0.25, 0);
      this.actorsGroup.add(stoneFloor);

      this._spawnSub('char_wg_soldier_and_admiral.glb', 'WG_Admiral_Root', 'admiral', (m) => {
        m.position.set(-0.25, 0, -1.8);
        m.rotation.y = yawToDir(0, 1); // Math.PI -> Strides NOSE-FIRST toward camera (+Z)!
        m.scale.setScalar(1.42);
      }, tok);
      this._spawnSub('prop_blade_of_justice.glb', 'Blade_Of_Justice_Root', 'blade', (m) => {
        m.position.set(0.45, 1.38, -1.15);
        m.rotation.set(0.42, 0.1, -0.18);
        m.scale.setScalar(1.55);
      }, tok);
      this._spawnSub('prop_blade_of_justice.glb', 'Prop_Stone_Torch_Root', 'torchL', (m) => {
        m.position.set(-2.6, 0, -0.8);
        m.scale.setScalar(1.35);
      }, tok);
      this._spawnSub('prop_blade_of_justice.glb', 'Prop_Stone_Torch_Root', 'torchR', (m) => {
        m.position.set( 2.6, 0, -0.8);
        m.scale.setScalar(1.35);
      }, tok);

      for (let i = 0; i < 35; i++) {
        const emb = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.065, 0),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff6b4a : 0xffbb55 })
        );
        emb.position.set((Math.random() - 0.5) * 9, Math.random() * 5, (Math.random() - 0.5) * 8);
        emb.userData = { spd: 1.8 + Math.random() * 1.4 };
        this.actorsGroup.add(emb);
        this.fxParticles.push(emb);
      }

      this._spawnCabinCutSet(tok, { diary: true, captain: true, vcDoorway: true });

    } else if (type === 'circle_complete') {
      // ── F14: Mist Tear + Beak-First Flapping Gulls + Opposite Wake-Up Lighthouse + Anchor_Compass ──
      this.stageWaterMat.color.set(0x64707c);
      this._waterAmp = 0.14;
      this._spawn('carybrl_ship_full.glb', 'carybrl', (m) => {
        m.position.set(-5.5, 0.1, 10.5);
        m.rotation.y = 0.22;
      }, tok);
      this._spawnSub('buildings_z4_captain.glb', 'B30_EchoLighthouse_Root', 'echoLh', (m) => {
        m.position.set(9.5, -0.4, 9.0);
        m.scale.setScalar(1.5);
      }, tok);
      this._spawn('landmark_wake_lighthouse.glb', 'wakeLh', (m) => {
        m.position.set(3.5, -0.5, -14.0);
        m.rotation.y = Math.PI * 0.72;
        m.scale.setScalar(1.45);
      }, tok);

      const wallMat = new THREE.MeshBasicMaterial({ color: 0xf4f8fc, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false });
      const wallL = new THREE.Mesh(new THREE.PlaneGeometry(36, 26), wallMat);
      const wallR = new THREE.Mesh(new THREE.PlaneGeometry(36, 26), wallMat);
      wallL.position.set(-14, 9, 1.5);
      wallR.position.set( 14, 9, 1.5);
      this.actorsGroup.add(wallL, wallR);
      this.fxNodes.wallL = wallL;
      this.fxNodes.wallR = wallR;

      for (let i = 0; i < 6; i++) {
        this._spawn('wildlife_seagull.glb', `gull${i}`, (m) => {
          m.position.set(-10 + i * 4.0, 7.5 + (i % 3) * 1.6, -4 - i * 2.2);
          m.scale.setScalar(1.25);
          m.visible = false;
        }, tok);
      }

      this._spawnCabinCutSet(tok, { compass: true });

    } else if (type === 'hallway_mural') {
      // ── I01: Silent Stair Descent -> Puddle Ripples -> Mural Climb -> Glowing Inscription ──
      this.stageWater.visible = false;
      this.ambLight.color.set(0x3a435a);
      this.ambLight.intensity = 0.65;
      this.keyLight.color.set(0xffd284);
      this.keyLight.intensity = 1.25;
      this.accentLight.color.set(0xff9c38);
      this.accentLight.intensity = 8.5;
      this.accentLight.position.set(-2.4, 2.2, -3.5);
      this.accentLight2.color.set(0xffa842);
      this.accentLight2.intensity = 8.5;
      this.accentLight2.position.set( 2.4, 2.2, -3.5);

      this._spawn('scene_underground_hallway.glb', 'hallway', (m) => { m.position.set(0, 0, 0); }, tok);

      for (let i = 0; i < 3; i++) {
        const rip = this._makeShockRing(0x88c8dc, 0.12, 0.17, 0.65);
        rip.rotation.x = -Math.PI * 0.5;
        rip.position.set(0.15, 0.06, -1.6);
        rip.userData = { ph: i / 3 };
        this.actorsGroup.add(rip);
        this.fxParticles.push(rip);
      }
      const drip = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.04, 0),
        new THREE.MeshBasicMaterial({ color: 0xb8ebff })
      );
      drip.position.set(0.15, 3.5, -1.6);
      this.actorsGroup.add(drip);
      this.fxNodes.drip = drip;

    } else {
      // ── I02: Moving Golden Narration Spotlight + Embers + War-Drum Reverse Flip ──
      this.stageWater.visible = false;
      this.ambLight.color.set(0x403c58);
      this.ambLight.intensity = 0.68;
      this.keyLight.color.set(0xffd482);
      this.keyLight.intensity = 1.15;
      this.accentLight.color.set(0xffc04d);
      this.accentLight.intensity = 11.0;
      this.accentLight.position.set(0, 3.6, -5.2);

      this._spawn('scene_underground_hallway.glb', 'hallway', (m) => { m.position.set(0, 0, 0); }, tok);

      const spotCone = this._makeLightCone(0xffd466, 0.45, 2.6, 6.2, 0.16);
      spotCone.position.set(0, 4.4, -6.5);
      spotCone.rotation.x = 0.25;
      this.actorsGroup.add(spotCone);
      this.fxNodes.spotCone = spotCone;

      for (let i = 0; i < 36; i++) {
        const emb = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.045, 0),
          new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xfef08a : 0xf5b841 })
        );
        emb.position.set((Math.random() - 0.5) * 7.5, Math.random() * 5.8, -5.5 - Math.random() * 2.5);
        emb.userData = { spd: 0.48 + Math.random() * 0.55 };
        this.actorsGroup.add(emb);
        this.fxParticles.push(emb);
      }

      this._spawnCabinCutSet(tok, { compass: true });
      const revGlow = this._makeShockRing(0xc084fc, 0.08, 0.62, 0.0);
      revGlow.rotation.x = -Math.PI * 0.5;
      revGlow.position.set(CABIN_OFFSET_X + 0.26, 0.90, 0.88);
      this.actorsGroup.add(revGlow);
      this.fxNodes.revGlow = revGlow;
    }
  }

  /* ── LIVE PER-FRAME AUDIO-LOCKED ANIMATION & CAMERA DIRECTOR ────────────── */

  update(dt, t, camera, audioEngine) {
    if (!this.active) return;

    if (this.closing) {
      this.barProgress = Math.max(0, this.barProgress - dt * 1.9);
      if (this.barProgress <= 0.001) {
        const cb = this.onFinish;
        const done = this.orb;
        this.active = false;
        this.stage.visible = false;
        this.orb = null;
        this.onFinish = null;
        this._stopVoiceClip();
        if (audioEngine) audioEngine.setNarrationDucking(false);
        const cutAlreadyFired = !!(this.fxNodes && this.fxNodes.cutFired);
        this._clearActors();
        if (done && done.onCompleteAudio === 'searchlight_cut' && !cutAlreadyFired && audioEngine) {
          audioEngine.triggerSearchlightCut();
        }
        if (cb) cb(done);
      }
      return;
    }

    this.barProgress = Math.min(1, this.barProgress + dt * 1.5);
    this.elapsed += dt;
    if (this.elapsed >= this.duration) {
      this.requestExit();
      return;
    }

    let fi = 0;
    let localU = 0;
    const tl = this.activeTimeline;
    if (tl && tl.length > 0) {
      for (let i = 0; i < tl.length; i++) {
        if (this.elapsed >= tl[i].startSec) {
          fi = tl[i].frameIdx;
          if (!tl[i]._played && tl[i].file) {
            tl[i]._played = true;
            this._playVoiceClip(tl[i].file);
          }
          const span = Math.max(0.25, (i + 1 < tl.length ? tl[i + 1].startSec : this.duration) - tl[i].startSec);
          localU = Math.max(0, Math.min(1, (this.elapsed - tl[i].startSec) / span));
        }
      }
    }
    this.currentFrameIdx = fi;
    this.frameLocalProg = localU;

    if (this.stageWater.visible) {
      const amp = this._waterAmp;
      const wp = this.stageWater.geometry.attributes.position;
      for (let i = 0; i < wp.count; i++) {
        const x = this._waterOrigX[i];
        const z = this._waterOrigZ[i];
        const h = amp > 0.005
          ? (Math.sin(x * 0.14 + t * 1.6) * 0.55 + Math.cos(z * 0.13 - t * 1.4) * 0.45) * amp
          : 0;
        wp.setY(i, h);
      }
      wp.needsUpdate = true;
      this.stageWater.geometry.computeVertexNormals();
    }

    const prog = Math.max(0, Math.min(1, this.elapsed / this.duration));
    this._flashAlpha = 0;
    this._animateDioramaAndCamera(fi, localU, prog, dt, t, camera, audioEngine);
  }

  _focusAnchorCompass(camera, u) {
    this.stageWater.visible = false;
    camera.fov = 34;
    let tx = CABIN_OFFSET_X + 0.28;
    let ty = 0.85;
    let tz = STAGE_Z + 0.86;
    if (this.actors.cutCompass) {
      this.actors.cutCompass.getWorldPosition(this._tmpVec);
      tx = this._tmpVec.x;
      ty = this._tmpVec.y + 0.04;
      tz = this._tmpVec.z;
    }
    camera.position.set(tx - 0.10 + u * 0.10, ty + 0.72 - u * 0.14, tz - 0.36 + u * 0.06);
    camera.lookAt(tx, ty, tz);
  }

  _focusAnchorDiary(camera, u) {
    this.stageWater.visible = false;
    camera.fov = 38;
    let tx = CABIN_OFFSET_X + 0.72;
    let ty = 0.86;
    let tz = STAGE_Z + 0.84;
    if (this.actors.cutDiary) {
      this.actors.cutDiary.getWorldPosition(this._tmpVec);
      tx = this._tmpVec.x;
      ty = this._tmpVec.y + 0.05;
      tz = this._tmpVec.z;
    }
    camera.position.set(tx - 0.55 + u * 0.18, ty + 0.65 - u * 0.10, tz - 0.85 + u * 0.18);
    camera.lookAt(tx, ty + 0.08, tz + 0.15);
  }

  _animateDioramaAndCamera(fi, u, prog, dt, t, camera, audioEngine) {
    const type = this.orb ? this.orb.sceneType : '';
    const sz = STAGE_Z;
    const cx = CABIN_OFFSET_X;
    camera.fov = 44;

    if (handlesEndgameOrb(this.orb)) {
      animateEndgameDiorama(this, fi, u, prog, dt, t, camera, audioEngine);
      camera.updateProjectionMatrix();
      return;
    }

    if (type === 'soul_borrowing') {
      const inCabin = fi >= 4;
      this.stageWater.visible = !inCabin;
      this._setStageAtmosphere(inCabin ? '#120b07' : '#070c18', 0.015);
      const swapped = fi >= 3 && u >= 0.36;

      if (this.actors.vcThalori) {
        this.actors.vcThalori.visible = !swapped;
        const walkP = fi === 0 ? 0.1 : fi === 1 ? (0.1 + u * 0.9) : 1.0;
        this.actors.vcThalori.position.x = -2.6 + walkP * 2.88;
        this.actors.vcThalori.position.z = 0.15 - walkP * 0.10;
        facePoint(this.actors.vcThalori, 1.18, -0.22); // Always faces sleeping dockhand's forehead!
        const kneel = fi >= 2 ? 1.0 : 0.0;
        this.actors.vcThalori.position.y = 0.85 - kneel * 0.22;
        this.actors.vcThalori.rotation.x = -kneel * 0.22; // Bows FORWARD cleanly toward host!
      }
      if (this.actors.vcHuman) {
        this.actors.vcHuman.visible = swapped;
        const rise = swapped ? Math.min(1, (u - 0.36) / 0.45) : 0;
        this.actors.vcHuman.position.y = 0.68 + rise * 0.18;
        // Gently turns toward camera looking down at his new borrowed human hands in sorrow!
        this.actors.vcHuman.rotation.y = yawToDir(0.8 - rise * 0.6, -0.2 + rise * 1.1);
        const head = findNode(this.actors.vcHuman, 'Head');
        if (head) head.rotation.x = -0.30 * rise;
      }
      if (this.fxNodes.browSeal) {
        const sealOp = fi === 2 ? Math.sin(u * Math.PI) : fi === 3 && u < 0.45 ? (1 - u / 0.45) : 0;
        this.fxNodes.browSeal.material.opacity = sealOp * 0.94;
        this.fxNodes.browSeal.scale.setScalar(0.55 + sealOp * 0.85);
        this.fxNodes.browSeal.rotation.y = t * 2.4;
      }
      this.fxParticles.forEach((p) => {
        p.visible = (fi === 2 && u > 0.55) || (fi === 3 && u < 0.72);
        if (p.visible) {
          const lp = (t * 0.75 + p.userData.ph) % 1;
          p.position.set(
            1.18 - lp * 0.90 + Math.cos(t * 5 + lp * 9) * p.userData.r,
            1.22 + Math.sin(lp * Math.PI) * 0.78,
            -0.22 + lp * 0.27 + Math.sin(t * 5 + lp * 9) * p.userData.r
          );
        }
      });
      if (fi === 3 && Math.abs(u - 0.36) < 0.08) {
        this._flashColor = '#fde68a';
        this._flashAlpha = (1 - Math.abs(u - 0.36) / 0.08) * 0.56;
      }
      if (this.actors.cutDiary) {
        const quill = findNode(this.actors.cutDiary, 'Inkpot_Quill');
        if (quill) quill.rotation.z = Math.sin(t * 7.5) * 0.14;
      }

      if (fi === 0) {
        camera.position.set(-9.0 + u * 4.5, 4.8 - u * 0.6, sz + 9.2 - u * 1.8);
        camera.lookAt(-2.2 + u * 1.4, 1.5, sz + 0.4);
      } else if (fi === 1) {
        camera.position.set(-3.2 + u * 3.8, 2.85, sz + 5.8 - u * 1.4);
        camera.lookAt(-1.0 + u * 1.5, 1.55, sz + 0.15);
      } else if (fi === 2) {
        camera.fov = 38;
        camera.position.set(2.35 - u * 0.55, 2.02, sz + 2.85 - u * 0.45);
        camera.lookAt(0.85, 1.18, sz + 0.05);
      } else if (fi === 3) {
        const ang = -0.25 + u * 0.85;
        camera.position.set(0.55 + Math.sin(ang) * 3.2, 2.08, sz + 0.15 + Math.cos(ang) * 3.2);
        camera.lookAt(0.45, 1.48, sz + 0.05);
      } else {
        this._focusAnchorDiary(camera, u);
      }

    } else if (type === 'gov_warship') {
      // ── 5 Audio-Locked Beats: 0=Colossal 3-Ship Armada -> 1=16-Marine Regiment & Quarterdeck Captain Speech -> 2=Cold Officer's Quarters Dispatch -> 3=Dual-Deck Armada Broadside -> 4=Calm Carybrl Deck! ──
      const inQuarters = fi === 2;
      this.stageWater.visible = !inQuarters;
      this._setStageAtmosphere(inQuarters ? '#0d1522' : '#4fa8d2', inQuarters ? 0.016 : 0.0042);

      if (this.actors.warship) this.actors.warship.rotation.z = Math.sin(t * 1.3) * 0.028;
      if (this.actors.escortL) this.actors.escortL.rotation.z = Math.sin(t * 1.4 + 1.0) * 0.032;
      if (this.actors.escortR) this.actors.escortR.rotation.z = Math.sin(t * 1.35 + 2.1) * 0.032;
      if (this.actors.carybrl) this.actors.carybrl.rotation.z = Math.cos(t * 1.6) * 0.065;

      // Semaphore tower flashes patrol signals on the horizon!
      if (this.actors.bgSem) {
        const aL = findNode(this.actors.bgSem, 'Semaphore_Arm_L');
        const aR = findNode(this.actors.bgSem, 'Semaphore_Arm_R');
        if (aL) aL.rotation.z = -0.55 + Math.sin(t * 2.2) * 0.55;
        if (aR) aR.rotation.z =  0.55 + Math.cos(t * 1.8) * 0.55;
      }

      // Synchronized 16-Marine Regiment salute/cheer during Captain's speech (Beat 1)!
      const cheering = fi === 1;
      for (let k = 0; k < 16; k++) {
        const m = this.actors[`wgCrew${k}`];
        if (m) {
          const wave = cheering ? Math.max(0, Math.sin(t * 6.5 - (k % 4) * 0.4)) : 0;
          m.position.y = 2.98 + wave * 0.14;
          const armR = findNode(m, 'Arm_R') || findNode(m, 'RightArm');
          if (armR) armR.rotation.x = cheering ? -1.8 - wave * 0.85 : 0;
        }
      }
      if (this.actors.wgCap) {
        const capArm = findNode(this.actors.wgCap, 'Arm_R') || findNode(this.actors.wgCap, 'RightArm');
        if (capArm) capArm.rotation.x = cheering ? -1.4 - Math.sin(t * 4.0) * 0.45 : 0;
      }

      // Dual-deck rolling Armada broadside fire (Beat 3)!
      const firing = fi === 3;
      this.fxParticles.forEach((p) => {
        p.visible = firing;
        if (!firing) return;
        const lu = (t * 1.05 + p.userData.ph) % 1;
        if (p.userData.kind === 'ball') {
          p.position.set(-9.5 + lu * 25.0, p.userData.deckY + Math.sin(lu * Math.PI) * 5.8, -4.0 + lu * 8.5 + p.userData.lane * 0.45);
        } else if (p.userData.kind === 'smoke') {
          p.position.set(-9.8 + lu * 5.2, p.userData.deckY + lu * 2.8, -4.5 + p.userData.lane);
          p.scale.setScalar(0.65 + lu * 2.1);
          p.material.opacity = Math.max(0, (1 - lu) * 0.82);
        } else if (p.userData.kind === 'splash') {
          const sp = Math.sin(lu * Math.PI);
          p.position.set(p.userData.x, sp * 1.9 - 0.35, p.userData.z);
          p.scale.set(0.70 + sp * 0.92, 0.40 + sp * 1.35, 0.70 + sp * 0.92);
        }
      });
      this.accentLight.intensity = firing ? 4.0 + Math.max(0, Math.sin(t * 16)) * 12.0 : inQuarters ? 5.5 : 1.5;

      if (this.actors.cutGramo) {
        const pl = findNode(this.actors.cutGramo, 'Vinyl_Platter');
        if (pl) pl.rotation.y = t * 3.8;
      }
      if (this.fxNodes.swapFlag) {
        this.fxNodes.swapFlag.material.color.set(fi === 4 && u > 0.45 ? 0x2a6696 : 0xb83428);
        this.fxNodes.swapFlag.rotation.y = Math.sin(t * 5.0) * 0.14;
      }

      if (fi === 0) {
        // Grand low-ocean sweeping Armada establishing shot: 3 WG Warships + White Citadel behind!
        camera.fov = 46;
        camera.position.set(10.0 - u * 14.0, 6.2 + u * 2.4, sz + 22.0 - u * 7.0);
        camera.lookAt(-16.0, 5.2, sz - 8.0);
      } else if (fi === 1) {
        // Epic over-regiment shot cleanly under the Main Sail looking past 16 cheering Marines up at the Quarterdeck Command Captain!
        camera.fov = 42;
        camera.position.set(-10.4 - u * 2.0, 4.90 + u * 0.45, sz - 9.8 + u * 2.2);
        camera.lookAt(-14.0, 5.25, sz + 0.6);
      } else if (fi === 2) {
        // Cold Steel-Lit Officer's Quarters Dispatch Cut!
        const qx = WG_QUARTERS_X;
        this.accentLight.color.set(0x88b4dc);
        this.accentLight.position.set(qx, 2.8, 0.6);
        camera.fov = 36;
        camera.position.set(qx - 1.2 + u * 0.8, 2.15 - u * 0.12, sz + 2.75 - u * 0.65);
        camera.lookAt(qx, 1.55, sz - 0.85);
      } else if (fi === 3) {
        // Wide dramatic Armada dual-deck broadside barrage vs tiny agile Carybrl!
        camera.fov = 46;
        camera.position.set(-10 + u * 22, 10.2 + Math.sin(u * Math.PI) * 2.2, sz + 29 - u * 5);
        camera.lookAt(1.5, 3.8, sz + 0.0);
      } else {
        // Beat 4 Calm Carybrl Stern Deck contrast — Captain facing spinning Gramophone, VC hoisting blue pennant!
        camera.fov = 40;
        camera.position.set(cx + 0.35 - u * 0.55, 2.25, sz + 3.65 - u * 0.45);
        camera.lookAt(cx + 0.10, 1.38, sz + 0.95);
      }

    } else if (type === 'shrine_offering') {
      this.stageWater.visible = true;
      this._setStageAtmosphere('#162e38', 0.019);

      const bow = this.actors.priestess ? findNode(this.actors.priestess, 'Bow_Pivot') : null;
      // Negative X pitch bows local -Z (front!) gracefully FORWARD toward the sea!
      if (bow) bow.rotation.x = fi >= 1 ? -0.18 - Math.min(1, (fi === 1 ? u : 1) * 1.5) * 0.62 : -0.06;
      const boat = this.actors.shrine ? findNode(this.actors.shrine, 'Offering_Lantern_Boat') : null;
      const boatZ = fi < 2 ? 4.6 : 4.6 + (fi === 2 ? u : 1) * 8.5;
      if (boat) {
        boat.position.z = boatZ;
        boat.position.y = 0.10 + Math.sin(t * 2.5) * 0.09;
      }
      // Beat 3: Vice Captain turns face uncomfortably away from forward (0 -> +0.95)!
      if (this.actors.cutVc) this.actors.cutVc.rotation.y = fi === 3 ? u * 0.95 : 0.0;

      if (fi === 0) {
        camera.position.set(8.5 - u * 4.5, 4.2 - u * 0.8, sz + 13.5 - u * 4.0);
        camera.lookAt(0, 1.8, sz - 1.5);
      } else if (fi === 1) {
        camera.fov = 39;
        camera.position.set(2.4 - u * 1.1, 2.55, sz + 4.2 - u * 0.5);
        camera.lookAt(0.35, 1.55, sz - 1.2);
      } else if (fi === 2) {
        camera.position.set(2.4 - u * 0.8, 1.22, sz + boatZ - 2.0 + 3.0);
        camera.lookAt(0.0, 0.55, sz + boatZ - 2.0);
      } else {
        camera.fov = 40;
        camera.position.set(cx + 0.15, 2.05, sz - 4.15 + u * 0.45);
        camera.lookAt(cx + 0.0, 1.52, sz - 1.1);
      }

    } else if (type === 'crew_leaves') {
      this.stageWater.visible = true;
      this._setStageAtmosphere('#061420', 0.022);
      this.accentLight2.position.set(cx, 2.8, 1.2);

      this.fxParticles.forEach((d) => {
        d.userData.y -= dt * d.userData.spd;
        if (d.userData.y < 0) d.userData.y = 10;
        d.position.set(d.userData.baseX, d.userData.y, d.userData.baseZ);
      });
      if (this.actors.crewDeck) this.actors.crewDeck.rotation.z = Math.sin(t * 24.0) * 0.045;
      if (this.actors.cutCap) {
        const head = findNode(this.actors.cutCap, 'Head');
        if (head) head.rotation.x = fi === 2 ? -Math.sin(u * Math.PI) * 0.34 : 0; // Forward solemn nod!
      }
      if (this.actors.skiff) {
        const skiffZ = fi < 3 ? 1.0 : 1.0 - u * 16.5;
        this.actors.skiff.position.z = skiffZ;
        this.actors.skiff.rotation.z = Math.sin(t * 1.9) * 0.07;
        const oarL = findNode(this.actors.skiff, 'Oar_L');
        const oarR = findNode(this.actors.skiff, 'Oar_R');
        if (oarL) oarL.rotation.y = Math.sin(t * 3.0) * 0.48;
        if (oarR) oarR.rotation.y = -Math.sin(t * 3.0) * 0.48;
        if (this.actors.crewRow) this.actors.crewRow.position.z = skiffZ + 0.08;
      }

      if (fi === 0) {
        camera.fov = 38;
        camera.position.set(cx - 2.4 + u * 0.4, 2.05, sz + 3.2 - u * 0.3);
        camera.lookAt(cx - 1.0, 1.48, sz + 1.15);
      } else if (fi === 1) {
        camera.fov = 40;
        camera.position.set(cx - 1.8 + u * 0.8, 2.15, sz + 3.6 - u * 0.3);
        camera.lookAt(cx + 0.4, 1.48, sz + 1.2);
      } else if (fi === 2) {
        camera.fov = 39;
        camera.position.set(cx - 0.6 + u * 0.6, 2.05, sz + 3.4 - u * 0.3);
        camera.lookAt(cx + 0.72, 1.48, sz + 1.05);
      } else {
        camera.position.set(1.6 - u * 1.2, 5.95, sz + 8.8);
        camera.lookAt(0, 0.7, sz + 1.0 - u * 15.0);
      }

    } else if (type === 'spy_letter') {
      this._setStageAtmosphere('#080d16', 0.019);
      if (this.fxNodes.signetGlint) {
        this.fxNodes.signetGlint.rotation.y = t * 3.5;
        this.fxNodes.signetGlint.scale.setScalar(0.65 + Math.abs(Math.sin(t * 4.2)) * 0.8);
      }
      const cz = fi < 3 ? 6.0 : 6.0 - u * 21.0;
      if (this.actors.courierSkiff) {
        this.actors.courierSkiff.position.z = cz;
        this.actors.courierSkiff.rotation.z = Math.sin(t * 3.2) * 0.05;
        const oarL = findNode(this.actors.courierSkiff, 'Oar_L');
        const oarR = findNode(this.actors.courierSkiff, 'Oar_R');
        if (oarL) oarL.rotation.y = Math.sin(t * 5.2) * 0.52;
        if (oarR) oarR.rotation.y = -Math.sin(t * 5.2) * 0.52;
      }
      if (this.actors.courierRow) this.actors.courierRow.position.z = cz + 0.1;
      if (this.fxNodes.courierWake) {
        this.fxNodes.courierWake.position.z = cz + 6.4;
        this.fxNodes.courierWake.material.opacity = 0.36 + Math.sin(t * 6.0) * 0.08;
      }

      if (fi === 0) {
        this.stageWater.visible = true;
        this.accentLight.color.set(0x9ec6ee);
        this.accentLight.intensity = 7.2;
        this.accentLight.position.set(-37.2, 3.6, 1.8);
        camera.fov = 38;
        camera.position.set(-39.6 + u * 1.2, 2.25, sz + 3.2 - u * 0.6);
        camera.lookAt(-37.8, 1.65, sz - 1.1);
      } else if (fi === 1 || fi === 2) {
        this.stageWater.visible = false;
        this.accentLight.color.set(0xffa43c);
        this.accentLight.intensity = 5.8 + Math.sin(t * 10.5) * 1.4;
        this.accentLight.position.set(0.28, 0.92, 0.22);
        camera.fov = 35;
        const d = fi === 1 ? u * 0.5 : 0.5 + u * 0.5;
        camera.position.set(1.5 - d * 1.25, 1.72 - d * 0.30, sz + 1.95 - d * 0.42);
        camera.lookAt(0.12, 0.46, sz + 0.06);
      } else {
        this.stageWater.visible = true;
        this.accentLight2.color.set(0x8ec0ec);
        this.accentLight2.intensity = 7.5;
        this.accentLight2.position.set(cx + 2.4, 3.8, cz + 2.2);
        camera.position.set(cx + 5.2 - u * 1.4, 2.55, sz + cz + 5.2);
        camera.lookAt(cx, 0.55, sz + cz - 1.5);
      }

    } else if (type === 'mask_village') {
      const eclipsed = fi >= 1 && (fi > 1 || u >= 0.35);
      this.stageWater.visible = true;
      this._setStageAtmosphere(eclipsed ? '#0d0920' : '#2c1922', 0.013);
      this.ambLight.color.set(eclipsed ? 0x563d80 : 0xd88c5a);
      this.keyLight.color.set(eclipsed ? 0x8674c4 : 0xffaa55);
      this.keyLight.intensity = eclipsed ? 1.35 : 2.2;
      this.accentLight.color.set(eclipsed ? 0x9074d6 : 0xff9438);
      this.accentLight.intensity = 6.5;
      this.accentLight.position.set(0.5, 5.2, 3.5);

      if (fi === 1 && Math.abs(u - 0.35) < 0.08) {
        this._flashColor = '#3b1c5a';
        this._flashAlpha = (1 - Math.abs(u - 0.35) / 0.08) * 0.52;
      }
      const bell = this.actors.village ? findNode(this.actors.village, 'Bell_Pivot') : null;
      if (bell) bell.rotation.z = fi >= 1 ? Math.sin(t * 6.5) * 0.55 : Math.sin(t * 1.2) * 0.08;

      for (const mk of ['mv1', 'mv2']) {
        const mv = this.actors[mk];
        if (mv) {
          const lift = findNode(mv, 'Mask_Lift_Pivot');
          if (lift) lift.position.y = 0.34 + (eclipsed ? 0.30 : 0);
        }
      }
      const warping = fi === 2 && u < 0.72;
      if (this.actors.lateFish) {
        const head = findNode(this.actors.lateFish, 'Head');
        if (head) {
          head.rotation.z = warping ? Math.sin(t * 32.0) * 0.22 : 0;
          head.scale.x = warping ? 1.0 + Math.sin(t * 24.0) * 0.24 : 1.0;
        }
      }
      if (this.actors.wife) {
        const rush = fi < 2 ? 0 : fi === 2 ? Math.min(1, Math.max(0, (u - 0.22) / 0.48)) : 1;
        this.actors.wife.position.x = 1.75 - rush * 1.02;
        facePoint(this.actors.wife, 0.35, 2.1); // Always faces her husband nose-first!
      }
      this.fxParticles.forEach((ring) => {
        ring.visible = warping;
        if (warping) {
          const rp = (t * 1.25 + ring.userData.ph) % 1;
          ring.scale.setScalar(0.65 + rp * 2.1);
          ring.material.opacity = (1 - rp) * 0.72;
        }
      });

      if (this.actors.cutVc) {
        const armR = findNode(this.actors.cutVc, 'Arm_R') || findNode(this.actors.cutVc, 'RightArm');
        const liftAmt = fi === 3 ? Math.min(1, u * 1.6) : 0;
        if (armR) {
          armR.rotation.x = -liftAmt * 2.15;
          armR.rotation.z =  liftAmt * 0.52;
        }
      }

      if (fi === 0) {
        camera.position.set(10.2 - u * 4.5, 6.6 - u * 0.6, sz + 13.5 - u * 2.0);
        camera.lookAt(-0.4, 3.3, sz + 0.5);
      } else if (fi === 1) {
        camera.fov = 38;
        camera.position.set(2.2 - u * 0.8, 3.9, sz + 6.8 - u * 1.0);
        camera.lookAt(0.0, 6.0, sz - 0.5);
      } else if (fi === 2) {
        camera.fov = 36;
        camera.position.set(1.8 - u * 1.4, 4.15, sz + 5.6 - u * 1.0);
        camera.lookAt(0.35, 3.65, sz + 2.0);
      } else {
        camera.fov = 37;
        camera.position.set(cx + 0.85 - u * 0.35, 2.0, sz - 3.05 + u * 0.3);
        camera.lookAt(cx, 1.72, sz - 1.15);
      }

    } else if (type === 'sunken_ruins') {
      this.stageWater.visible = true;
      this._setStageAtmosphere('#04161e', 0.015);

      const doorOpen = fi < 2 ? 0 : fi === 2 ? Math.min(1, u * 1.25) : 1;
      if (this.actors.ruins) {
        const dL = findNode(this.actors.ruins, 'Door_L');
        const dR = findNode(this.actors.ruins, 'Door_R');
        if (dL) dL.rotation.y = 0.08 + doorOpen * 0.82;
        if (dR) dR.rotation.y = -0.08 - doorOpen * 0.82;
      }
      if (this.fxNodes.portalBeam) {
        this.fxNodes.portalBeam.material.opacity = doorOpen * 0.26;
        this.fxNodes.portalBeam.scale.set(0.6 + doorOpen * 0.8, 1, 0.6 + doorOpen * 0.8);
      }
      this.fxParticles.forEach((b) => {
        const bp = (t * 0.42 + b.userData.ph) % 1;
        b.position.set(b.userData.x, -0.2 + bp * 6.0, b.userData.z);
        b.visible = doorOpen > 0.05;
      });
      if (this.actors.cutStern) {
        const wheel = findNode(this.actors.cutStern, 'Helm_Wheel');
        if (wheel) wheel.rotation.z = (fi === 3 ? u : 0) * 5.2;
        this.actors.cutStern.rotation.z = -(fi === 3 ? u : 0) * 0.14;
      }

      if (fi === 0) {
        camera.position.set(-7.5 + u * 7.5, 5.2 - u * 0.8, sz + 15.5 - u * 4.0);
        camera.lookAt(0, 2.6, sz - 1.5);
      } else if (fi === 1) {
        camera.fov = 36;
        camera.position.set(1.2 + u * 0.6, 2.95, sz + 3.2 - u * 0.4);
        camera.lookAt(3.1, 2.75, sz + 5.7);
      } else if (fi === 2) {
        camera.position.set(2.2 - u * 2.2, 3.6 - u * 0.5, sz + 9.2 - u * 3.8);
        camera.lookAt(0, 2.7, sz - 2.0);
      } else {
        this.accentLight2.color.set(0x52e8ff);
        this.accentLight2.intensity = 7.8;
        this.accentLight2.position.set(cx + 1.2, 2.4, 0.4);
        camera.fov = 40;
        camera.position.set(cx + 1.9 - u * 0.6, 2.25, sz + 1.65 - u * 0.35);
        camera.lookAt(cx, 1.45, sz - 0.85);
      }

    } else if (type === 'siren_song') {
      this.stageWater.visible = true;
      this._setStageAtmosphere('#04161a', 0.017);

      const part = fi === 0 ? (4.5 + u * 10.5) : 16.0;
      if (this.fxNodes.fogL) this.fxNodes.fogL.position.x = -part;
      if (this.fxNodes.fogR) this.fxNodes.fogR.position.x =  part;

      if (this.actors.tranceCrew) {
        this.actors.tranceCrew.position.z = -0.35 - (fi >= 1 ? (fi === 1 ? u : 1) * 1.1 : 0);
      }
      if (this.fxNodes.shock1 && this.fxNodes.shock2) {
        const w1 = fi === 2 ? Math.min(1, u * 1.35) : 0;
        const w2 = fi === 2 && u > 0.25 ? Math.min(1, (u - 0.25) * 1.35) : 0;
        this.fxNodes.shock1.scale.setScalar(0.5 + w1 * 16.0);
        this.fxNodes.shock1.material.opacity = w1 > 0 ? (1 - w1) * 0.92 : 0;
        this.fxNodes.shock2.scale.setScalar(0.5 + w2 * 13.0);
        this.fxNodes.shock2.material.opacity = w2 > 0 ? (1 - w2) * 0.78 : 0;
      }
      if (this.actors.siren) {
        this.actors.siren.position.y = fi === 3 ? 3.65 - Math.min(1, u * 2.2) * 5.4 : 3.65 + Math.sin(t * 2.2) * 0.14;
      }
      if (this.fxNodes.sirenSplashMat) {
        const sp = fi === 3 && u > 0.18 && u < 0.62 ? Math.sin(((u - 0.18) / 0.44) * Math.PI) : 0;
        this.fxNodes.sirenSplashMat.opacity = sp * 0.90;
        this.fxNodes.sirenSplash.scale.set(0.75 + sp * 1.1, 0.35 + sp * 1.4, 0.75 + sp * 1.1);
      }
      if (this.actors.leviathan) {
        this.actors.leviathan.position.x = fi < 3 ? -14 : -11 + u * 22.0;
      }

      if (fi === 0) {
        camera.position.set(1.2 - u * 0.8, 4.4, sz + 11.2 - u * 2.6);
        camera.lookAt(0, 4.2, sz + 0.1);
      } else if (fi === 1) {
        this.accentLight2.color.set(0x4cf0c8);
        this.accentLight2.intensity = 7.0;
        this.accentLight2.position.set(cx, 2.8, -2.5);
        camera.fov = 40;
        camera.position.set(cx + 0.3, 2.15, sz - 4.4 + u * 0.45);
        camera.lookAt(cx - 0.4, 1.55, sz - 0.8);
      } else if (fi === 2) {
        this.accentLight2.color.set(0x52f8ff);
        this.accentLight2.intensity = 8.5;
        this.accentLight2.position.set(cx + 0.65, 2.4, -2.6);
        camera.fov = 42;
        camera.position.set(cx + 2.6 - u * 0.8, 2.45, sz - 5.2 - u * 0.8);
        camera.lookAt(cx + 0.65, 1.75, sz - 1.4);
      } else {
        camera.position.set(2.5 - u * 2.0, 11.5, sz + 11.5 - u * 1.5);
        camera.lookAt(0, 0.4, sz + 0.8);
      }

    } else if (type === 'giant_eye') {
      this.stageWater.visible = fi !== 1;
      this._setStageAtmosphere('#020710', 0.013);

      const rainSpeedFactor = fi === 0 ? Math.max(0, 1 - u * 1.8) : fi === 3 && u > 0.35 ? Math.min(1, (u - 0.35) / 0.35) : 0.0;
      this._waterAmp = 0.55 * rainSpeedFactor;
      this.fxParticles.forEach((drop) => {
        if (rainSpeedFactor > 0.01) {
          drop.position.y -= dt * drop.userData.spd * rainSpeedFactor;
          if (drop.position.y < 0.2) drop.position.y = 11.8;
        }
      });

      if (this.actors.cutCompass) {
        const ndl = findNode(this.actors.cutCompass, 'Needle_Pivot');
        if (ndl) ndl.rotation.y = fi === 1 && u < 0.55 ? t * 18.0 : 0.42;
      }
      if (this.actors.eye) {
        const lidT = findNode(this.actors.eye, 'Eyelid_Top');
        const lidB = findNode(this.actors.eye, 'Eyelid_Bot');
        const pupil = findNode(this.actors.eye, 'Pupil_Pivot');
        const openAmt = fi < 2 ? 0 : fi === 2 ? Math.min(1, u * 1.6) : Math.max(0, 1 - u * 2.4);
        if (lidT) lidT.rotation.x = -0.10 - openAmt * 0.88;
        if (lidB) lidB.rotation.x =  0.10 + openAmt * 0.88;
        if (pupil) pupil.position.x = Math.sin(t * 0.95) * 0.45;
      }

      if (fi === 0) {
        camera.position.set(6.5 - u * 1.4, 3.4, sz + 8.0 - u * 1.2);
        camera.lookAt(1.2, 2.2, sz + 1.0);
      } else if (fi === 1) {
        this._focusAnchorCompass(camera, u);
      } else if (fi === 2) {
        camera.position.set(1.8 - u * 1.8, 20.5 - u * 3.5, sz + 11.0 - u * 2.0);
        camera.lookAt(-0.4, -0.2, sz + 0.0);
      } else {
        camera.position.set(4.5, 5.8 - u * 1.6, sz + 9.2);
        camera.lookAt(0.5, 1.4, sz + 0.5);
      }

    } else if (type === 'wanted_posters') {
      this.stageWater.visible = true;
      this._setStageAtmosphere('#909aa6', 0.012);

      this.fxParticles.forEach((a) => {
        a.position.y += dt * a.userData.spd;
        if (a.position.y > 8.5) a.position.y = 0.1;
      });
      if (this.actors.wall) {
        const p1 = findNode(this.actors.wall, 'Poster_Layer_1_Recent');
        const p2 = findNode(this.actors.wall, 'Poster_Layer_2_Alias');
        const peel1 = fi < 1 ? 0 : fi === 1 ? Math.min(1, Math.max(0, (u - 0.30) / 0.55)) : 1;
        const peel2 = fi < 2 ? 0 : fi === 2 ? Math.min(1, Math.max(0, (u - 0.15) / 0.55)) : 1;
        if (p1) p1.rotation.x = 0.04 + peel1 * 1.75 + Math.sin(t * 4.2) * 0.04;
        if (p2) p2.rotation.x = 0.02 + peel2 * 1.65 + Math.sin(t * 3.6) * 0.04;
      }

      if (fi === 0) {
        camera.position.set(-6.5 + u * 6.5, 3.6 - u * 0.8, sz + 10.5 - u * 3.2);
        camera.lookAt(-0.5, 2.1, sz - 0.5);
      } else if (fi === 1) {
        camera.fov = 36;
        camera.position.set(0.3 - u * 0.3, 2.12, sz + 3.4 - u * 0.65);
        camera.lookAt(0, 2.04, sz - 0.5);
      } else if (fi === 2) {
        camera.fov = 34;
        camera.position.set(0.0, 2.08, sz + 2.75 - u * 0.45);
        camera.lookAt(0, 2.02, sz - 0.5);
      } else {
        camera.position.set(4.5 + u * 6.0, 5.2 + u * 1.5, sz + 14.5 + u * 4.0);
        camera.lookAt(4.5, 2.0, sz + 4.0);
      }

    } else if (type === 'gangplank_reject') {
      this.stageWater.visible = true;
      this._setStageAtmosphere('#9aa4b0', 0.011);

      if (this.actors.vc) {
        const walk = fi < 1 ? 0 : fi === 1 ? u : 1;
        this.actors.vc.position.z = -0.8 - walk * 2.2;
        this.actors.vc.position.y = 0.72 + walk * 0.32;
      }
      const pushed = fi < 2 ? 0 : fi === 2 ? Math.max(0, (u - 0.32) / 0.55) : 1;
      const easePush = 1 - Math.pow(1 - Math.min(1, pushed), 3);
      if (this.actors.cap) {
        const stepIn = fi < 2 ? 0 : fi === 2 && u < 0.32 ? (u / 0.32) * 2.15 : 2.15;
        this.actors.cap.position.z = 2.55 - stepIn + easePush * 5.4;
        this.actors.cap.position.y = 0.88 + easePush * 0.82;
      }
      if (this.actors.carybrl) {
        this.actors.carybrl.position.z = 5.8 + easePush * 4.6;
        this.actors.carybrl.rotation.z = Math.sin(Math.min(1, pushed) * Math.PI) * 0.08;
      }
      if (this.fxNodes.barrier) {
        const bFlash = fi === 2 && u >= 0.30 && u < 0.65 ? Math.sin(((u - 0.30) / 0.35) * Math.PI) : 0;
        this.fxNodes.barrier.material.opacity = bFlash * 0.92;
        this.fxNodes.barrier.scale.setScalar(0.5 + bFlash * 2.4);
      }
      if (this.fxNodes.recoilWave) {
        const wPulse = fi === 2 && u >= 0.32 && u < 0.82 ? (u - 0.32) / 0.50 : 0;
        this.fxNodes.recoilWave.position.z = 0.5 + wPulse * 6.5;
        this.fxNodes.recoilWave.material.opacity = wPulse > 0 ? Math.sin(wPulse * Math.PI) * 0.85 : 0;
      }
      this._waterAmp = 0.06 + (pushed > 0 && pushed < 1 ? 0.50 : 0);

      if (fi === 0) {
        camera.position.set(-10.5 + u * 4.0, 5.8 - u * 0.6, sz + 11.5 - u * 2.0);
        camera.lookAt(0, 1.4, sz - 0.5);
      } else if (fi === 1) {
        camera.fov = 38;
        camera.position.set(5.4 - u * 1.2, 2.8, sz + 1.8 - u * 2.0);
        camera.lookAt(0.5, 1.45, sz - 1.8);
      } else if (fi === 2) {
        camera.position.set(9.2 - u * 1.2, 4.2, sz + 5.5 + easePush * 2.5);
        camera.lookAt(0.0, 1.55, sz + 2.5 + easePush * 2.5);
      } else {
        camera.fov = 36;
        const cz = this.actors.cap ? this.actors.cap.position.z : 6.0;
        camera.position.set(3.4 - u * 0.6, 3.15, sz + cz - 2.6);
        camera.lookAt(0.0, 2.25, sz + cz);
      }

    } else if (type === 'crew_graveyard') {
      this.stageWater.visible = true;
      this._setStageAtmosphere('#8c96a4', 0.013);

      this.fxParticles.forEach((a) => {
        a.position.y += dt * a.userData.spd;
        if (a.position.y > 9.5) a.position.y = 0.2;
      });
      if (this.actors.vc) this.actors.vc.position.x = -2.2 + prog * 3.6;

      if (fi === 0) {
        camera.position.set(8.8 - u * 3.0, 8.2 - u * 1.0, sz + 13.5 - u * 2.2);
        camera.lookAt(-0.4, 3.0, sz - 0.8);
      } else if (fi === 1) {
        camera.fov = 38;
        const vcx = this.actors.vc ? this.actors.vc.position.x : 0;
        camera.position.set(vcx + 1.6, 4.15, sz + 5.2 - u * 0.8);
        camera.lookAt(vcx, 3.55, sz + 0.85);
      } else if (fi === 2) {
        const eg = this.actors.gy ? findNode(this.actors.gy, 'Empty_Grave') : null;
        const gx = eg ? eg.position.x : 2.45;
        const gz = eg ? eg.position.z : 1.55;
        this.accentLight.color.set(0xe4edf6);
        this.accentLight.intensity = 6.5;
        this.accentLight.position.set(gx + 0.8, 4.6, gz + 1.4);
        camera.fov = 36;
        camera.position.set(gx + 1.8 - u * 0.7, 4.8 - u * 0.8, sz + gz + 3.8 - u * 1.0);
        camera.lookAt(gx + 0.2, 2.55, sz + gz);
      } else {
        camera.fov = 36;
        camera.position.set(cx + 1.75 - u * 0.45, 2.08, sz - 3.35 + u * 0.30);
        camera.lookAt(cx + 0.02, 1.82, sz - 1.38);
      }

    } else if (type === 'dream_sharpens') {
      const inNightmare = fi === 1 || fi === 2;
      this.stageWater.visible = false;
      this._setStageAtmosphere(inNightmare ? '#240508' : '#08070d', 0.019);
      this.ambLight.color.set(inNightmare ? 0x62161c : 0x554a42);
      this.ambLight.intensity = inNightmare ? 0.80 : 0.48;
      this.keyLight.color.set(inNightmare ? 0xff5a42 : 0xffbd75);
      this.keyLight.intensity = inNightmare ? 2.1 : 0.75;
      this.accentLight.color.set(0xff923c);
      this.accentLight.position.set(0, 2.6, 2.2);
      this.accentLight.intensity = inNightmare ? (8.0 + Math.sin(t * 15) * 2.8) : 0.0;
      this.accentLight2.intensity = inNightmare ? 0.0 : (fi === 0 ? 2.8 + Math.sin(t * 8) * 0.6 : 4.5);

      this.fxParticles.forEach((e) => {
        e.visible = inNightmare;
        if (inNightmare) {
          e.position.y += dt * e.userData.spd;
          if (e.position.y > 5.5) e.position.y = 0.1;
        }
      });

      if (this.actors.admiral) {
        this.actors.admiral.position.z = -1.8 + (fi === 1 ? u : fi === 2 ? 1 : 0) * 1.35;
      }
      if (this.actors.blade) {
        const adv = fi === 1 ? u * 1.35 : fi === 2 ? 1.35 + u * 2.65 : 0;
        this.actors.blade.position.z = -1.15 + adv;
        this.actors.blade.position.y = 1.38 + (fi === 2 ? u * 0.42 : 0);
        this.actors.blade.rotation.x = 0.42 + (fi === 2 ? u * 1.05 : 0);
      }

      if (fi === 2 && u > 0.72) {
        const peak = (u - 0.72) / 0.28;
        this._flashColor = u < 0.88 ? '#ef4444' : '#ffffff';
        this._flashAlpha = Math.min(0.95, peak * 0.95);
      }
      if (this.actors.cutCaptain) {
        const jolt = fi === 3 ? Math.min(1, u * 4.5) : 0;
        // Negative X pitches -Z front forward onto the open Diary in Cut 1, jolting upright in Cut 4!
        this.actors.cutCaptain.rotation.x = -0.34 * (1 - jolt);
      }
      if (this.actors.cutVcDoor) this.actors.cutVcDoor.visible = fi >= 3;

      if (fi === 0) {
        this._focusAnchorDiary(camera, u);
      } else if (fi === 1) {
        camera.fov = 42;
        camera.position.set(0.35 - u * 0.35, 2.08, sz + 5.2 - u * 1.4);
        camera.lookAt(0.0, 1.85, sz - 0.8);
      } else if (fi === 2) {
        camera.fov = 46 + u * 10;
        camera.position.set(0.15, 1.92, sz + 3.8 - u * 1.0);
        camera.lookAt(0.35, 1.65, sz + 0.8);
      } else {
        camera.fov = 42;
        const pan = Math.max(0, (u - 0.28) / 0.72);
        camera.position.set(cx + 0.35 - pan * 0.45, 1.55, sz + 0.10 - pan * 0.35);
        camera.lookAt(cx + 0.65 - pan * 1.95, 1.42, sz + 1.45 - pan * 0.20);
      }

    } else if (type === 'circle_complete') {
      const bloom = fi === 0 ? 0 : fi === 1 ? Math.min(1, u * 1.45) : 1;
      this.stageWater.visible = fi !== 3;
      this._tmpColor.set('#7e8894').lerp(this._tmpColor2.set('#4ea8ce'), bloom);
      this.scene.background = this._tmpColor;
      if (this.scene.fog) {
        this.scene.fog.color.copy(this._tmpColor);
        this.scene.fog.density = 0.018 - bloom * 0.012;
      }
      this.stageWaterMat.color.set('#5e6974').lerp(this._tmpColor2.set('#18a2b6'), bloom);
      this._waterAmp = 0.14 + bloom * 0.46;
      this.ambLight.intensity = 1.2 + bloom * 0.45;
      this.keyLight.intensity = 1.6 + bloom * 1.3;

      const partX = 14 + bloom * 26;
      if (this.fxNodes.wallL) {
        this.fxNodes.wallL.position.x = -partX;
        this.fxNodes.wallL.material.opacity = 0.92 * (1 - bloom);
      }
      if (this.fxNodes.wallR) {
        this.fxNodes.wallR.position.x =  partX;
        this.fxNodes.wallR.material.opacity = 0.92 * (1 - bloom);
      }
      if (fi === 1 && u < 0.16) {
        this._flashColor = '#f4faff';
        this._flashAlpha = (1 - u / 0.16) * 0.68;
      }
      if (this.actors.carybrl) this.actors.carybrl.position.z = 10.5 - prog * 12.0;

      for (let i = 0; i < 6; i++) {
        const g = this.actors[`gull${i}`];
        if (g) {
          g.visible = fi >= 1;
          const vx = Math.cos(t * 0.9 + i) * 3.15;
          g.position.x = -12 + i * 4.5 + Math.sin(t * 0.9 + i) * 3.5;
          g.position.y = 7.2 + Math.cos(t * 1.4 + i) * 1.2;
          g.rotation.y = yawToDir(vx, -1.5); // Flies BEAK-FIRST!
          const wL = findNode(g, 'Wing_L');
          const wR = findNode(g, 'Wing_R');
          const fl = Math.sin(t * 6.5 + i) * 0.45;
          if (wL) wL.rotation.z = fl;
          if (wR) wR.rotation.z = -fl;
        }
      }
      const beacon = this.actors.wakeLh ? findNode(this.actors.wakeLh, 'Lighthouse_Beacon') : null;
      if (beacon) beacon.rotation.y = t * 1.8;
      if (this.actors.cutCompass) {
        const ndl = findNode(this.actors.cutCompass, 'Needle_Pivot');
        if (ndl) ndl.rotation.y = (fi === 3 ? u : 0) * Math.PI * 2.0;
      }

      if (fi === 0) {
        camera.position.set(1.5 - u * 1.8, 5.2, sz + 18.0 - u * 3.5);
        camera.lookAt(0, 3.2, sz + 2.0);
      } else if (fi === 1) {
        camera.position.set(-16.5 + u * 6.5, 7.6, sz + 14.5 - u * 4.5);
        camera.lookAt(1.5, 4.4, sz - 9.0);
      } else if (fi === 2) {
        camera.position.set(-6.5 + u * 11.5, 8.2 - u * 1.4, sz + 4.5 - u * 4.5);
        camera.lookAt(3.5, 6.2, sz - 14.0);
      } else {
        this._focusAnchorCompass(camera, u);
      }

    } else if (type === 'hallway_mural') {
      this.stageWater.visible = false;
      this._setStageAtmosphere('#080911', 0.018);

      this.accentLight.intensity = 7.8 + Math.sin(t * 6.5) * 1.4;
      this.accentLight2.intensity = 7.8 + Math.cos(t * 7.1) * 1.4;

      if (this.fxNodes.drip) {
        const dp = (t * 0.65) % 1;
        this.fxNodes.drip.position.y = 3.8 - dp * 3.74;
      }
      this.fxParticles.forEach((rip) => {
        const rp = (t * 0.45 + rip.userData.ph) % 1;
        rip.scale.setScalar(0.5 + rp * 6.5);
        rip.material.opacity = (1 - rp) * 0.72;
      });

      if (fi === 0) {
        camera.position.set(0.0, 3.8 - u * 1.2, sz + 5.2 - u * 2.6);
        camera.lookAt(0, 2.2, sz - 5.5);
      } else if (fi === 1) {
        camera.fov = 38;
        camera.position.set(1.3 - u * 1.2, 0.72, sz + 0.6 - u * 1.2);
        camera.lookAt(0.15, 0.22, sz - 1.8);
      } else if (fi === 2) {
        camera.position.set(0.0, 2.2 + u * 1.45, sz - 1.2 - u * 1.2);
        camera.lookAt(0, 2.8 + u * 1.65, sz - 7.5);
      } else {
        camera.fov = 34;
        camera.position.set(0.0, 1.75, sz - 2.6 - u * 1.3);
        camera.lookAt(0, 1.45, sz - 7.5);
      }

    } else {
      const inReverseCut = fi >= 3;
      this.stageWater.visible = false;
      this._setStageAtmosphere(inReverseCut ? '#120820' : '#0b0812', 0.017);

      const spotX = fi === 0 ? (-2.4 + u * 4.8) : fi === 1 ? (-2.6 + u * 5.2) : 0.0;
      this.accentLight.position.set(spotX, 3.6, -5.2);
      this.accentLight.intensity = 10.5 + Math.sin(t * 5.5) * 1.8;
      if (this.fxNodes.spotCone) {
        this.fxNodes.spotCone.position.x = spotX;
        this.fxNodes.spotCone.rotation.z = -spotX * 0.08;
      }

      this.fxParticles.forEach((e) => {
        e.position.y += dt * e.userData.spd;
        if (e.position.y > 6.2) e.position.y = 0.2;
      });

      if (inReverseCut) {
        if (!this._lastDrumFired && audioEngine) {
          this._lastDrumFired = true;
          audioEngine.playOrbCue('drum');
        }
        this.accentLight2.color.set(0xc084fc);
        this.accentLight2.intensity = 9.0;
        if (u < 0.14) {
          this._flashColor = '#a855f7';
          this._flashAlpha = (1 - u / 0.14) * 0.62;
        }
        if (this.actors.cutCompass) {
          const ndl = findNode(this.actors.cutCompass, 'Needle_Pivot');
          if (ndl) ndl.rotation.y = Math.min(1, u * 2.0) * Math.PI;
        }
        if (this.fxNodes.revGlow) {
          this.fxNodes.revGlow.material.opacity = 0.5 + 0.35 * Math.sin(t * 7.0);
          this.fxNodes.revGlow.scale.setScalar(1.0 + u * 0.85);
        }
      }

      if (fi === 0) {
        camera.position.set(-1.6 + u * 3.2, 3.25, sz - 0.6 - u * 0.6);
        camera.lookAt(spotX * 0.5, 3.45, sz - 7.5);
      } else if (fi === 1) {
        camera.fov = 36;
        camera.position.set(-2.4 + u * 4.8, 3.55, sz - 2.4);
        camera.lookAt(-2.4 + u * 4.8, 3.55, sz - 7.5);
      } else if (fi === 2) {
        camera.fov = 34;
        camera.position.set(0.0, 3.45, sz - 1.8 - u * 2.0);
        camera.lookAt(0.0, 3.35, sz - 7.5);
      } else {
        this._focusAnchorCompass(camera, u);
      }
    }

    camera.updateProjectionMatrix();
  }

  renderOverlay(ctx, W, H, devMode = false) {
    if (!this.active || !this.orb) return;
    const prog = Math.max(0, Math.min(1, this.elapsed / this.duration));
    const alpha = Math.min(1, this.barProgress * 1.25);

    ctx.save();
    if (this._flashAlpha > 0.005) {
      ctx.globalAlpha = this._flashAlpha * alpha;
      ctx.fillStyle = this._flashColor;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(0,0,0,${0.48 * alpha})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    const barH = H * 0.13 * this.barProgress;
    ctx.fillStyle = '#030306';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);

    const suppressTitle = this.orb.sceneType === 'hallway_mural' && this.currentFrameIdx === 0;
    if (!suppressTitle && prog < 0.42 && this.orb.title) {
      const startT = this.orb.sceneType === 'hallway_mural' ? 0.16 : 0.0;
      const local = Math.max(0, prog - startT);
      const tAlpha = local < 0.06 ? local / 0.06 : prog > 0.34 ? (0.42 - prog) / 0.08 : 1;
      const tx = devMode ? Math.min(W * 0.22, 240) : W * 0.5;
      ctx.globalAlpha = alpha * Math.max(0, Math.min(1, tAlpha)) * 0.88;
      ctx.fillStyle = '#ede3cc';
      ctx.font = 'italic 17px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.orb.title, tx, barH * 0.50);
      if (this.orb.subtitle) {
        ctx.fillStyle = 'rgba(215, 204, 180, 0.65)';
        ctx.font = '11.5px Georgia, serif';
        ctx.fillText(interpolateLore(this.orb.subtitle, this.cast), tx, barH * 0.78);
      }
    }

    const frames = this.orb.frames || [];
    const currentFrame = frames[this.currentFrameIdx] || frames[0] || null;
    if (currentFrame && currentFrame.caption) {
      const cap = interpolateLore(currentFrame.caption, this.cast);
      ctx.globalAlpha = alpha * 0.96;
      ctx.fillStyle = this.orb.sceneType === 'old_man_shard' ? '#f5e2ae' : '#f1eadb';
      const fSize = Math.max(15, Math.min(18.5, Math.round(W * 0.013)));
      ctx.font = `${this.orb.sceneType === 'old_man_shard' ? 'italic ' : ''}${fSize}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      this._drawWrapped(ctx, cap, W * 0.5, H - barH * 0.52, Math.min(W * 0.78, 920), 24);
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
