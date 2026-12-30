/**
 * scene3d_world.js — The 5-Layer Wanderyl Coastline Streamer & 26 Forward Scenery Details
 *
 * Implements:
 *  - Deterministic Chunk Hashing (`mulberry32`) + 6-Beat Coastal Composition Rhythm.
 *  - Exact Mathematical Terrain-Height Grounding (`sampleTileElevation`) + Solid Stone Retaining Plinths
 *    so ZERO coastal buildings ever float above beaches or cliffs!
 *  - No-Repeat Fisher-Yates Landmark Cooldown Deck (`maxActiveOnScreen = 1`, `cooldownChunks = 6`)
 *    interleaving unique Hero Landmarks with sculpted Minor Sea Features (ZERO duplicate twin lighthouses!).
 *  - Soft Feathered Multi-Layer Foaming V-Wake & Delicate Bow Spray (ZERO chunky hexagons!).
 *  - All 26 Forward Environment & Scenery Details across Zones 1A..1D -> Zone 2 -> Zone 3 -> Zone 4:
 *    lighthouse volumetric beams, rising hearth chimney smoke, bobbing channel buoys, breaking reef
 *    surf collars, coastal cliff waterfalls, anchored cove skiffs & bunting, WG searchlights & chain booms,
 *    drifting prayer-lantern flotillas, sea-shrine torii gates, low-skimming sea-mist ribbons, mangrove
 *    lantern reflections, cliff bonfire smoke, sea-glass ward-line poles, colossal submerged Z3 shadows,
 *    bioluminescent cyan spores, eclipse aurora veils, rising inverted waterfalls, pulsing Cadryla runes,
 *    frozen-rain crystal pockets, warm-hearth empty cottages, mirror-sea ghost reflections, bleached
 *    shipwreck ribs & derelict skiffs, broken tilted buoys, swirling silver ash currents, ghost trees,
 *    and the looming Day 3.78..3.98 white fog wall + phantom Wake-Up Lighthouse silhouette!
 *  - Organic Wildlife Encounter Director: off-schedule diving gull swoops, bow-crossing dolphin pods,
 *    and rare distant breaching whale spouts in Zones 1–2!
 */

import { THREE, loadModel, loadSubModel, findNode } from './model_loader.js';
import { getPassageForDay } from './lore_data.js';

const SKY_VERT = `
varying vec3 vWorldPos;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = normalize(position);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const SKY_FRAG = `
varying vec3 vWorldPos;
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uHor;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform float uDaylight;
uniform float uGolden;
void main() {
  float h = clamp(vWorldPos.y, -0.1, 1.0);
  vec3 col = mix(uHor, uMid, smoothstep(-0.02, 0.24, h));
  col = mix(col, uTop, smoothstep(0.20, 0.82, h));
  float sd = max(0.0, dot(normalize(vWorldPos), normalize(uSunDir)));
  col += uSunCol * pow(sd, 10.0) * (0.28 + uGolden * 0.45);
  col += uSunCol * smoothstep(0.9965, 0.9992, sd) * 0.9;
  gl_FragColor = vec4(col, 1.0);
}
`;

/** Deterministic fast PRNG for Wanderyl Coastline Streamer chunks */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Exact mathematical mirror of `build_batch9_coastline.py`'s `profile_fn(fx, fy, end_fade)`!
 * Computes ground elevation Y in world space for any starboard shoreline coordinate `(worldX, localZ)`
 * on `coast_cliff_bay.glb`, `coast_beach_terrace.glb`, or `coast_headland_arch.glb` (placed at X=44, Y=-0.5).
 */
export function sampleTileElevation(fname, worldX, localZ) {
  const fx = Math.max(0, Math.min(1, (worldX - 44.0) / 48.0));
  const fy = Math.max(0, Math.min(1, (-localZ / 74.0) + 0.5));
  const endFade = Math.sin(fy * Math.PI);
  let zB = 1.0;

  if (fname === 'coast_beach_terrace.glb') {
    const waveEdge = Math.sin(fy * Math.PI * 2.0) * 0.05;
    const sx = Math.max(0.0, fx - waveEdge);
    zB = sx < 0.25
      ? (-2.8 + (sx / 0.25) * 4.4)
      : (1.6 + Math.pow((sx - 0.25) / 0.75, 1.15) * (14.5 + 3.5 * endFade));
  } else if (fname === 'coast_headland_arch.glb') {
    const jut = Math.sin(fy * Math.PI) * 0.12;
    const sx = Math.min(1.0, fx + jut);
    zB = sx < 0.10
      ? (-3.4 + (sx / 0.10) * 4.5)
      : (1.1 + ((sx - 0.10) / 0.90) * (18.5 + 5.0 * endFade));
  } else {
    // coast_cliff_bay.glb
    const cove = Math.sin(fy * Math.PI) * 0.14;
    const sx = Math.max(0.0, fx - cove);
    if (sx < 0.08) zB = -3.2 + (sx / 0.08) * 3.8;
    else if (sx < 0.22) zB = 0.6 + ((sx - 0.08) / 0.14) * 3.0;
    else zB = 3.6 + ((sx - 0.22) / 0.78) * (15.5 + 4.5 * endFade);
  }
  return zB - 0.5;
}

export class Scene3DWorld {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'World_Environment_Group';
    scene.add(this.group);

    this.horizonScroll = 0; // Freezes cleanly when Thread of Time is tipped!
    this.waveClock = 0;     // Ripples gently even in Stasis!
    this.rainIntensity = 0;
    this.currentZoneKey = '';
    this._chunkSeq = 0;
    this._heroCooldown = new Map(); // heroModel -> lastChunkSeq used (enforces cooldown >= 6 & maxActive = 1!)
    this.activePassage = getPassageForDay(0, 1);
    this.devPassageOverride = -1; // >=0 only when user clicks "Next Passage" in ?dev=1!
    this._gustBoost = 0;
    this._gullFeedTimer = 0;
    this._gullPerchTimer = 0;

    this._tmpC1 = new THREE.Color();
    this._tmpC2 = new THREE.Color();
    this._tmpC3 = new THREE.Color();

    this._buildLights();
    this._buildSkyDomeAndStars();
    this._buildCloudsAuroraAndRainbow();
    this._buildFacetedOcean();
    this._buildOrganicWakeAndSpray();
    this._buildWeatherSporesAndMist();
    this._buildWildlifeAndEncounters();
    this._buildOpenSeaTraffic();
    this._buildContinuousCoastline();
    this._buildLandmarkStream();
    this._buildChimneySmokePool();
    this._buildPhantomApproach();
    this._buildPassageEnsemblesAndInteractiveFX();
    this._buildEndgameWorlds();
  }

  _buildLights() {
    this.hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x1a4b5c, 1.35);
    this.group.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    this.sunLight.position.set(60, 85, -90);
    this.group.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x88c5e8, 0.72);
    this.fillLight.position.set(-55, 35, 70);
    this.group.add(this.fillLight);
  }

  _buildSkyDomeAndStars() {
    this.skyUniforms = {
      uTop: { value: new THREE.Color('#1a5276') },
      uMid: { value: new THREE.Color('#4fa8c2') },
      uHor: { value: new THREE.Color('#f2d0a4') },
      uSunDir: { value: new THREE.Vector3(0.25, 0.35, -0.9).normalize() },
      uSunCol: { value: new THREE.Color('#ffe8a8') },
      uDaylight: { value: 1.0 },
      uGolden: { value: 0.3 },
    };
    const skyGeo = new THREE.SphereGeometry(340, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.group.add(this.skyDome);

    this.moonMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(9.5, 1),
      new THREE.MeshBasicMaterial({ color: 0xeaf2ff, fog: false })
    );
    this.group.add(this.moonMesh);

    const starCount = 420;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = 0.14 + Math.random() * 1.28;
      const r = 310;
      starPos[i * 3] = Math.cos(th) * Math.cos(ph) * r;
      starPos[i * 3 + 1] = Math.sin(ph) * r;
      starPos[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xf4f8ff, size: 1.7, transparent: true, opacity: 0.0, fog: false });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.group.add(this.stars);
  }

  _buildCloudsAuroraAndRainbow() {
    this.cloudGroup = new THREE.Group();
    this.group.add(this.cloudGroup);
    this.clouds = [];
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xf8efe2,
      roughness: 0.95,
      metalness: 0.0,
      flatShading: true,
      fog: true,
    });

    for (let i = 0; i < 16; i++) {
      const cg = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2 + (p % 2) * 2.2, 1), this.cloudMat);
        m.position.set((p - (puffs - 1) * 0.5) * 5.8, (p % 2) * 1.6, ((p * 7) % 3 - 1) * 2.4);
        m.scale.set(1.55, 0.56, 1.05);
        cg.add(m);
      }
      const angle = (i / 16) * Math.PI * 2;
      const dist = 95 + (i % 4) * 34;
      cg.position.set(Math.cos(angle) * dist, 34 + (i % 4) * 11, Math.sin(angle) * dist);
      cg.userData = { speed: 1.2 + (i % 4) * 0.45, baseZ: cg.position.z };
      this.cloudGroup.add(cg);
      this.clouds.push(cg);
    }

    // Zone 1 Brief Rain Rainbow Arc
    this.rainbowGroup = new THREE.Group();
    const rbCols = [0xf87171, 0xfbbf24, 0x34d399, 0x38bdf8, 0xa78bfa];
    rbCols.forEach((hex, idx) => {
      const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.0, side: THREE.DoubleSide, fog: false });
      const torus = new THREE.Mesh(new THREE.TorusGeometry(92 - idx * 2.1, 1.05, 4, 28, Math.PI), mat);
      this.rainbowGroup.add(torus);
    });
    this.rainbowGroup.position.set(-28, -8, -175);
    this.rainbowGroup.rotation.y = 0.22;
    this.group.add(this.rainbowGroup);

    // Detail #16: Zone 3 Eclipse-Sky Violet & Cyan Aurora Veils!
    this.auroraGroup = new THREE.Group();
    this.auroraBands = [];
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i === 1 ? 0x38e8d8 : 0x8b5cf6,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      });
      const band = new THREE.Mesh(new THREE.PlaneGeometry(180, 18, 12, 2), mat);
      band.position.set(-30 + i * 32, 72 + i * 10, -210 - i * 18);
      band.rotation.x = 0.35;
      band.rotation.z = (i - 1) * 0.14;
      band.userData = { baseY: band.position.y, ph: i * 1.9 };
      this.auroraGroup.add(band);
      this.auroraBands.push(band);
    }
    this.group.add(this.auroraGroup);

    // Zone 3 Vertical Parting Fog Wall + Zone 4 Looming White Mist Wall
    this.fogWallGroup = new THREE.Group();
    this.fogWallMat = new THREE.MeshBasicMaterial({
      color: 0x8cc2c6, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false
    });
    this.fogWallL = new THREE.Mesh(new THREE.PlaneGeometry(140, 85), this.fogWallMat);
    this.fogWallR = new THREE.Mesh(new THREE.PlaneGeometry(140, 85), this.fogWallMat);
    this.fogWallL.position.set(-72, 34, -95);
    this.fogWallR.position.set( 72, 34, -95);
    this.fogWallGroup.add(this.fogWallL, this.fogWallR);
    this.group.add(this.fogWallGroup);
  }

  _buildFacetedOcean() {
    const segs = 66;
    const size = 440;
    const baseGeo = new THREE.PlaneGeometry(size, size, segs, segs);
    baseGeo.rotateX(-Math.PI / 2);

    const geo = baseGeo.toNonIndexed();
    const pos = geo.attributes.position;
    const count = pos.count;
    this.oceanOrigX = new Float32Array(count);
    this.oceanOrigZ = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.oceanOrigX[i] = pos.getX(i);
      this.oceanOrigZ[i] = pos.getZ(i);
      colors[i * 3] = 0.1;
      colors[i * 3 + 1] = 0.6;
      colors[i * 3 + 2] = 0.7;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.oceanMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.12,
      flatShading: true,
      emissive: new THREE.Color(0x041820),
      emissiveIntensity: 0.25,
    });
    this.oceanMesh = new THREE.Mesh(geo, this.oceanMat);
    this.oceanMesh.position.y = -0.35;
    this.group.add(this.oceanMesh);
  }

  /**
   * Organic Layered Foaming V-Wake & Delicate Bow Spray (Replaces chunky floating hexagons & flat ruler plank!)
   */
  _buildOrganicWakeAndSpray() {
    this.wakeGroup = new THREE.Group();
    this.group.add(this.wakeGroup);

    // 2 Feather-Tapered Translucent V-Wake Crests trailing organically aft from Stern (+Z)!
    this.wakeRibbons = [];
    for (const [side, width, op] of [[-1, 1.85, 0.42], [1, 1.85, 0.42], [0, 3.2, 0.24]]) {
      const geo = new THREE.PlaneGeometry(width, 118, 4, 28);
      geo.rotateX(-Math.PI / 2);
      const wp = geo.attributes.position;
      for (let i = 0; i < wp.count; i++) {
        const z = wp.getZ(i); // -59..+59
        const frac = (z + 59) / 118; // 0 near stern -> 1 far horizon
        const spread = side === 0 ? (0.45 + frac * 2.4) : (0.55 + frac * 1.15);
        const offsetX = side * (1.25 + frac * 7.8 + Math.sin(frac * 14 + side) * 0.45);
        wp.setX(i, wp.getX(i) * spread + offsetX);
      }
      const mat = new THREE.MeshBasicMaterial({
        color: 0xeaf9fb,
        transparent: true,
        opacity: op,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, 0.14, 66);
      mesh.userData = { baseOp: op };
      this.wakeGroup.add(mesh);
      this.wakeRibbons.push(mesh);
    }

    // 18 Delicate Soft Water-Hugged Prow-Cut Foam & Stern Spray Wisps (NO floating mid-hull tiles!)
    this.sprayWisps = [];
    const wispGeo = new THREE.PlaneGeometry(0.68, 2.35);
    wispGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 18; i++) {
      const isBow = i < 10;
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf0fbff,
        transparent: true,
        opacity: isBow ? 0.34 : 0.24,
        depthWrite: false,
      });
      const m = new THREE.Mesh(wispGeo, mat);
      m.userData = {
        isBow,
        phase: i / (isBow ? 10 : 8),
        side: i % 2 === 0 ? 1 : -1,
        spread: 0.65 + (i % 4) * 0.28,
        baseOp: isBow ? 0.34 : 0.24,
      };
      this.wakeGroup.add(m);
      this.sprayWisps.push(m);
    }
  }

  _buildWeatherSporesAndMist() {
    // 3D Rain streaks (freeze mid-air in Zone 3 suspended rain!)
    const rainN = 320;
    const rPos = new Float32Array(rainN * 3);
    for (let i = 0; i < rainN; i++) {
      rPos[i * 3] = (Math.random() - 0.5) * 90;
      rPos[i * 3 + 1] = Math.random() * 44;
      rPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    this.rainMat = new THREE.PointsMaterial({ color: 0xd8ecff, size: 0.26, transparent: true, opacity: 0.0 });
    this.rainPoints = new THREE.Points(rGeo, this.rainMat);
    this.group.add(this.rainPoints);

    // Detail #24: Zone 4 Swirling Upward Pale Silver Ash Currents!
    const ashN = 220;
    const aPos = new Float32Array(ashN * 3);
    for (let i = 0; i < ashN; i++) {
      aPos[i * 3] = (Math.random() - 0.5) * 100;
      aPos[i * 3 + 1] = Math.random() * 36;
      aPos[i * 3 + 2] = (Math.random() - 0.5) * 100;
    }
    const aGeo = new THREE.BufferGeometry();
    aGeo.setAttribute('position', new THREE.BufferAttribute(aPos, 3));
    this.ashMat = new THREE.PointsMaterial({ color: 0xf1f5f9, size: 0.38, transparent: true, opacity: 0.0 });
    this.ashPoints = new THREE.Points(aGeo, this.ashMat);
    this.group.add(this.ashPoints);

    // Detail #15: Zone 3 Floating Bioluminescent Cyan/Violet Sea-Spores!
    const spN = 140;
    const spPos = new Float32Array(spN * 3);
    for (let i = 0; i < spN; i++) {
      spPos[i * 3] = (Math.random() - 0.5) * 84;
      spPos[i * 3 + 1] = 0.5 + Math.random() * 18;
      spPos[i * 3 + 2] = (Math.random() - 0.5) * 84;
    }
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
    this.sporeMat = new THREE.PointsMaterial({ color: 0x52f8ff, size: 0.34, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
    this.sporePoints = new THREE.Points(spGeo, this.sporeMat);
    this.group.add(this.sporePoints);

    // Detail #10: Zone 2 & 1D Low-Skimming Sea-Mist Ribbons drifting 1..4m above wave troughs!
    this.mistGroup = new THREE.Group();
    this.mistRibbons = [];
    const mistGeo = new THREE.PlaneGeometry(42, 6.5);
    for (let i = 0; i < 6; i++) {
      const mMat = new THREE.MeshBasicMaterial({
        color: 0xc2d8dc,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mr = new THREE.Mesh(mistGeo, mMat);
      mr.position.set((i % 2 === 0 ? -1 : 1) * (14 + i * 5), 2.2 + (i % 3) * 0.9, -110 + i * 38);
      mr.userData = { side: i % 2 === 0 ? -1 : 1, baseX: mr.position.x, z: mr.position.z, ph: i * 1.1 };
      this.mistGroup.add(mr);
      this.mistRibbons.push(mr);
    }
    this.group.add(this.mistGroup);

    // Detail #19: Zone 3 Localized Frozen-Rain Crystal Pocket that Carybrl physically sails THROUGH!
    this.frozenPocket = new THREE.Group();
    const fpN = 90;
    const fpPos = new Float32Array(fpN * 3);
    for (let i = 0; i < fpN; i++) {
      fpPos[i * 3] = (Math.random() - 0.5) * 26;
      fpPos[i * 3 + 1] = 0.8 + Math.random() * 14;
      fpPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const fpGeo = new THREE.BufferGeometry();
    fpGeo.setAttribute('position', new THREE.BufferAttribute(fpPos, 3));
    this.frozenPocketMat = new THREE.PointsMaterial({ color: 0xdcf5ff, size: 0.34, transparent: true, opacity: 0.0 });
    this.frozenPocket.add(new THREE.Points(fpGeo, this.frozenPocketMat));
    this.frozenPocket.position.set(0, 0, -90);
    this.frozenPocket.userData = { z: -90 };
    this.group.add(this.frozenPocket);
  }

  /**
   * Organic Wildlife & Unpredictable Sea Encounter Director!
   * Non-metronome Poisson bursts: diving gull flocks, bow-crossing dolphin pods,
   * rare distant breaching Whale + white spout (Zones 1–2), and colossal submerged Z3 Leviathan Shadow!
   */
  _buildWildlifeAndEncounters() {
    this.gullGroup = new THREE.Group();
    this.group.add(this.gullGroup);
    this.gulls = [];
    for (let i = 0; i < 8; i++) {
      loadModel('wildlife_seagull.glb').then((gull) => {
        const sc = 1.05 + (i % 3) * 0.22;
        gull.scale.set(sc, sc, sc);
        gull.userData = {
          angle: (i / 8) * Math.PI * 2,
          radiusX: 5.5 + (i % 4) * 3.8,
          radiusZ: 16 + (i % 3) * 9.5,
          centerZ: 22 + (i % 3) * 8,
          baseY: 6.2 + (i % 4) * 2.2,
          speed: 0.38 + (i % 3) * 0.14,
          flapPhase: i * 1.15,
          diveTimer: 8 + i * 4.5,
          diveProg: 0,
          wingL: findNode(gull, 'Wing_L'),
          wingR: findNode(gull, 'Wing_R'),
        };
        this.gullGroup.add(gull);
        this.gulls.push(gull);
      }).catch(() => {});
    }

    // Surprise Dolphin Pod (Poisson bursts, occasionally arcing right across the bow wave!)
    this.dolphinGroup = new THREE.Group();
    this.group.add(this.dolphinGroup);
    this.dolphins = [];
    this._podTimer = 6.0;
    this._podActive = 0;
    this._podSide = 1;
    this._podCrossBow = false;
    for (let i = 0; i < 3; i++) {
      loadModel('wildlife_dolphin.glb').then((dol) => {
        dol.scale.set(1.35, 1.35, 1.35);
        dol.userData = { offset: i * 0.16, tail: findNode(dol, 'Tail_Pivot') };
        this.dolphinGroup.add(dol);
        this.dolphins.push(dol);
      }).catch(() => {});
    }

    // Rare Distant Whale Breach & White Spout Encounter (Zones 1–2!)
    this.whaleGroup = new THREE.Group();
    const wBody = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.2, 1),
      new THREE.MeshStandardMaterial({ color: 0x1e3244, roughness: 0.65, flatShading: true })
    );
    wBody.scale.set(0.85, 0.72, 2.4);
    const wSpout = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 6.2, 6),
      new THREE.MeshBasicMaterial({ color: 0xecfbff, transparent: true, opacity: 0.78 })
    );
    wSpout.position.set(0, 4.4, -1.5);
    this.whaleGroup.add(wBody, wSpout);
    this.whaleGroup.visible = false;
    this.group.add(this.whaleGroup);
    this._whaleState = { timer: 24, active: 0, x: -42, z: -65 };
    this._whaleSpout = wSpout;

    // Detail #14: Rare Colossal Submerged Abyssal Shadow (Zone 3!)
    this.abyssalShadowGroup = new THREE.Group();
    this.abyssalShadowGroup.visible = false;
    this.group.add(this.abyssalShadowGroup);
    this._shadowState = { timer: 14, active: 0, side: -1, z: -95 };
    loadSubModel('creature_siren_and_leviathan.glb', 'Leviathan_Shadow_Root').then((lev) => {
      lev.scale.setScalar(5.8); // Colossal ~35m silhouette beneath the glowing cyan surface!
      this.abyssalShadowGroup.add(lev);
    }).catch(() => {});

    // Detail #8 & #11: Zone 2 Drifting Prayer-Lantern Flotillas (8 serpentine boats + shimmering water reflections!)
    this.offeringGroup = new THREE.Group();
    this.group.add(this.offeringGroup);
    this.offerings = [];
    for (let i = 0; i < 8; i++) {
      const og = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.24, 1.05),
        new THREE.MeshStandardMaterial({ color: 0x8f623b, flatShading: true })
      );
      const lant = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.42, 0.32),
        new THREE.MeshBasicMaterial({ color: 0xffe885 })
      );
      lant.position.y = 0.34;
      // Soft shimmering vertical amber reflection streak on the dark emerald water!
      const refl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.45, 2.2),
        new THREE.MeshBasicMaterial({ color: 0xffd268, transparent: true, opacity: 0.34, depthWrite: false })
      );
      refl.rotation.x = -Math.PI * 0.5;
      refl.position.y = -0.02;
      og.add(hull, lant, refl);
      const lane = i < 5 ? 1 : -1;
      og.userData = {
        side: lane,
        baseX: lane * (10 + (i % 4) * 3.8),
        z: -95 + i * 24,
        ph: i * 1.35,
      };
      this.offeringGroup.add(og);
      this.offerings.push(og);
    }
  }

  _buildChimneySmokePool() {
    // Detail #2, #12, #20: Pooled Rising Chimney Smoke & Bonfire Plumes (Zero GC allocation!)
    this.smokeGroup = new THREE.Group();
    this.group.add(this.smokeGroup);
    this.smokePuffs = [];
    const sGeo = new THREE.IcosahedronGeometry(0.78, 0);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xe6e0d4, transparent: true, opacity: 0.0, depthWrite: false });
      const m = new THREE.Mesh(sGeo, mat);
      m.userData = { slotIdx: i % 6, localX: 54 + (i % 3) * 4, localY: 8 + (i % 2) * 3, localZ: ((i * 11) % 30) - 15, phase: (i % 6) / 6 };
      this.smokeGroup.add(m);
      this.smokePuffs.push(m);
    }
  }

  _buildPhantomApproach() {
    // Detail #26: Looming White Fog Wall + Faint Phantom Wake-Up Lighthouse Silhouette near Day 3.78..3.98!
    this.phantomGroup = new THREE.Group();
    this.phantomGroup.visible = false;
    this.phantomGroup.position.set(16, -0.5, -135);
    this.group.add(this.phantomGroup);
    loadModel('landmark_wake_lighthouse.glb').then((lh) => {
      lh.scale.setScalar(2.6);
      lh.traverse((n) => {
        if (n.isMesh && n.material) {
          n.material.transparent = true;
          n.material.opacity = 0.28;
        }
      });
      this.phantomGroup.add(lh);
    }).catch(() => {});
  }

  _buildContinuousCoastline() {
    // 6-Beat Coastal Composition Rhythm:
    // Beat 0: Bay Cove (beach) | Beat 1: Hero Vista (cliff) | Beat 2: Headland & Waterfall (arch)
    // Beat 3: Open-Sea Strait Breather (null) | Beat 4: Terraced Settlement (cliff) | Beat 5: Promontory (arch)
    this.coastGroup = new THREE.Group();
    this.group.add(this.coastGroup);
    this.coastSlots = [];
    this.mountainSlots = [];
    this._lastCoastZone = -1;
    this._lastCoastBuildingKey = '';
    this.animatedBuildings = [];

    const tilePattern = [
      'coast_beach_terrace.glb',
      'coast_cliff_bay.glb',
      'coast_headland_arch.glb',
      null, // Beat 3: Open-Sea Strait Breather!
      'coast_cliff_bay.glb',
      'coast_headland_arch.glb',
    ];
    const tileLen = 72;
    tilePattern.forEach((fname, idx) => {
      const slot = new THREE.Group();
      const bGrp = new THREE.Group();
      bGrp.name = `Coast_Buildings_${idx}`;
      slot.add(bGrp);
      slot.userData = {
        beat: idx,
        z: -240 + idx * tileLen,
        fname,
        isGap: !fname,
        buildingsGroup: bGrp,
        buildingTag: '',
      };
      this.coastGroup.add(slot);
      this.coastSlots.push(slot);
      if (fname) {
        loadModel(fname).then((m) => {
          m.position.set(44, -0.5, 0);
          slot.userData.terrainMesh = m;
          slot.add(m);
          // Detail #5: Stepped Coastal Cliff Waterfall attached cleanly to Beat 2 & Beat 5 headlands!
          if (idx === 2 || idx === 5) {
            const wf = this._makeCliffWaterfall(idx === 2 ? -10 : 12);
            slot.userData.waterfall = wf;
            slot.add(wf);
          }
          if (this._lastCoastZone > 0) this._tintCoastSlot(slot, this._lastCoastZone);
        }).catch(() => {});
      }
    });

    for (let i = 0; i < 4; i++) {
      const mSlot = new THREE.Group();
      mSlot.userData = { z: -260 + i * 112 };
      this.coastGroup.add(mSlot);
      this.mountainSlots.push(mSlot);
      loadModel('coast_distant_mountains.glb').then((m) => {
        m.position.set(112, -1.5, 0);
        m.scale.set(1.15, 1.15, 1.0);
        mSlot.userData.terrainMesh = m;
        mSlot.add(m);
        if (this._lastCoastZone > 0) this._tintCoastSlot(mSlot, this._lastCoastZone);
      }).catch(() => {});
    }
  }

  _makeCliffWaterfall(localZ) {
    const grp = new THREE.Group();
    const wx = 53.5;
    const topY = sampleTileElevation('coast_headland_arch.glb', wx + 3.5, localZ);
    const chute = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, Math.max(4, topY + 1.5)),
      new THREE.MeshBasicMaterial({ color: 0x9ce8f5, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    chute.position.set(wx, topY * 0.5, localZ);
    chute.rotation.y = -Math.PI * 0.5;
    const foam = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 2.8, 12),
      new THREE.MeshBasicMaterial({ color: 0xeefcff, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
    );
    foam.rotation.x = -Math.PI * 0.5;
    foam.position.set(wx - 1.2, 0.25, localZ);
    grp.add(chute, foam);
    grp.userData = { chute, foam };
    return grp;
  }

  _tintCoastSlot(slot, zone) {
    const target = slot.userData && slot.userData.terrainMesh;
    if (!target) return;
    const palettes = {
      1: { cliff: 0x8e9399, beach: 0xdcc292, foliage: 0x406f39, showVillage: true },
      2: { cliff: 0x4b5e56, beach: 0x5d645b, foliage: 0x264434, showVillage: false },
      3: { cliff: 0x2a2f3a, beach: 0x1e252c, foliage: 0x1c4a4c, showVillage: false },
      4: { cliff: 0x8c949e, beach: 0x7a828c, foliage: 0xd2d8de, showVillage: false }, // Detail #25: Salt-bleached ghost trees in Z4!
    };
    const p = palettes[zone] || palettes[1];
    target.traverse((n) => {
      if (n.name === 'Coast_Village_Props') n.visible = p.showVillage;
      if (n.isMesh && n.material) {
        const mn = n.material.name || '';
        if (mn.includes('stone_grey') || mn.includes('stone_white')) n.material.color.setHex(p.cliff);
        else if (mn.includes('sand')) n.material.color.setHex(p.beach);
        else if (mn.includes('foliage_green')) n.material.color.setHex(p.foliage);
      }
    });
    // Waterfall color: pale blue Z1, mossy mist Z2, glowing cyan inverted Z3, frozen/hidden Z4!
    if (slot.userData.waterfall) {
      slot.userData.waterfall.visible = zone <= 3;
      const wc = zone === 3 ? 0x4cf8ff : zone === 2 ? 0x6ca8a0 : 0x9ce8f5;
      slot.userData.waterfall.userData.chute.material.color.setHex(wc);
    }
  }

  _getBuildingsForRegion(region) {
    if (region.zone === 1) {
      if (region.subStretch === '1A') {
        return [
          { file: 'buildings_z1_human.glb', sub: 'B01_Windmill_Root', tier: 'bluff', scale: 1.90, anim: 'windmill' },
          { file: 'buildings_z1_human.glb', sub: 'B02_BellChapel_Root', tier: 'mid', scale: 1.80 },
          { file: 'buildings_z1_human.glb', sub: 'B03_Boathouse_Root', tier: 'water', scale: 1.80 },
        ];
      }
      if (region.subStretch === '1B') {
        return [
          { file: 'buildings_z1_human.glb', sub: 'B04_SpiceArcade_Root', tier: 'water', scale: 1.78 },
          { file: 'buildings_z1_human.glb', sub: 'B05_CargoCrane_Root', tier: 'water', scale: 1.82 },
          { file: 'buildings_z1_human.glb', sub: 'B06_SailorTavern_Root', tier: 'mid', scale: 1.80 },
        ];
      }
      if (region.subStretch === '1C') {
        return [
          { file: 'buildings_z1_human.glb', sub: 'B07_WGCustomsArch_Root', tier: 'water', scale: 1.88 },
          { file: 'buildings_z1_human.glb', sub: 'B08_SemaphoreTower_Root', tier: 'bluff', scale: 1.92, anim: 'semaphore' },
          { file: 'buildings_z1_human.glb', sub: 'B09_SeaBattery_Root', tier: 'mid', scale: 1.86 },
          { file: 'buildings_z1_human.glb', sub: 'B10_WGCourthouse_Root', tier: 'mid', scale: 1.82 },
        ];
      }
      return [
        { file: 'buildings_z1_human.glb', sub: 'B11_TideBellHouse_Root', tier: 'water', scale: 1.86 },
        { file: 'buildings_z1_human.glb', sub: 'B12_ShipwrightDock_Root', tier: 'water', scale: 1.82 },
        { file: 'buildings_z1_human.glb', sub: 'B06_SailorTavern_Root', tier: 'mid', scale: 1.74 },
      ];
    }
    if (region.zone === 2) {
      return [
        { file: 'buildings_z2_superstition.glb', sub: 'B13_ShrinePavilion_Root', tier: 'water', scale: 1.88 },
        { file: 'buildings_z2_superstition.glb', sub: 'B14_StiltHouses_Root', tier: 'water', scale: 1.82 },
        { file: 'buildings_z2_superstition.glb', sub: 'B15_WindChimeSpire_Root', tier: 'bluff', scale: 1.95 },
        { file: 'buildings_z2_superstition.glb', sub: 'B16_LanternWharf_Root', tier: 'water', scale: 1.82 },
        { file: 'buildings_z2_superstition.glb', sub: 'B17_CharmShack_Root', tier: 'mid', scale: 1.82 },
        { file: 'buildings_z2_superstition.glb', sub: 'B18_BeaconCairn_Root', tier: 'bluff', scale: 1.96 },
        { file: 'buildings_z2_superstition.glb', sub: 'B19_SpyTavern_Root', tier: 'water', scale: 1.82 },
      ];
    }
    if (region.zone === 3) {
      return [
        { file: 'buildings_z3_cursed.glb', sub: 'B20_MaskWorkshop_Root', tier: 'mid', scale: 1.86 },
        { file: 'buildings_z3_cursed.glb', sub: 'B21_WarmEmptyCottage_Root', tier: 'mid', scale: 1.86 },
        { file: 'buildings_z3_cursed.glb', sub: 'B22_CadrylaObelisk_Root', tier: 'water', scale: 2.00 },
        { file: 'buildings_z3_cursed.glb', sub: 'B23_RootMonolithHut_Root', tier: 'mid', scale: 1.90 },
        { file: 'buildings_z3_cursed.glb', sub: 'B24_DrownedColonnade_Root', tier: 'water', scale: 1.90 },
        { file: 'buildings_z3_cursed.glb', sub: 'B25_EclipseBelfry_Root', tier: 'bluff', scale: 2.00, anim: 'eclipse_bell' },
      ];
    }
    return [
      { file: 'buildings_z4_captain.glb', sub: 'B26_AbandonedWarehouse_Root', tier: 'water', scale: 1.86 },
      { file: 'buildings_z4_captain.glb', sub: 'B27_RuinedWindmill_Root', tier: 'bluff', scale: 1.92 },
      { file: 'buildings_z4_captain.glb', sub: 'B28_OrchardShed_Root', tier: 'mid', scale: 1.82 },
      { file: 'buildings_z4_captain.glb', sub: 'B29_GraveyardChapel_Root', tier: 'bluff', scale: 1.92 },
      { file: 'buildings_z4_captain.glb', sub: 'B30_EchoLighthouse_Root', tier: 'bluff', scale: 2.00 },
    ];
  }

  _populateCoastBuildings(region, cycleNumber = 1) {
    const key = `${region.id}_${region.subStretch}`;
    this._lastCoastBuildingKey = key;
    this.animatedBuildings = [];
    const catalog = this._getBuildingsForRegion(region);
    const rng = mulberry32((cycleNumber * 7919) ^ (region.zone * 997) ^ key.charCodeAt(key.length - 1));
    let cursor = 0;

    // Tighter inland X bands & compact 3.4m stone retaining plinths -> ZERO beach-edge plinth overhang!
    const tierX = { water: 53.5, mid: 59.5, bluff: 65.5 };
    const plinthColors = { 1: 0x7b7e84, 2: 0x45554e, 3: 0x262c36, 4: 0x7e8690 };
    const plinthMat = new THREE.MeshStandardMaterial({
      color: plinthColors[region.zone] || 0x7b7e84,
      roughness: 0.92,
      flatShading: true,
    });

    this.coastSlots.forEach((slot, slotIdx) => {
      const grp = slot.userData.buildingsGroup;
      if (!grp || slot.userData.isGap) return;
      while (grp.children.length > 0) grp.remove(grp.children[0]);
      slot.userData.buildingTag = key;

      const zAnchors = [-21, 1, 22];
      for (let k = 0; k < 3; k++) {
        const spec = catalog[(cursor++) % catalog.length];
        const px = (tierX[spec.tier] || 59.5) + (rng() - 0.5) * 2.0;
        const tz = zAnchors[k] + (rng() - 0.5) * 4.5;
        // Exact mathematical grounding from build_batch9_coastline.py profile!
        const groundY = spec.tier === 'water'
          ? Math.max(0.22, sampleTileElevation(slot.userData.fname, px, tz) - 0.42)
          : sampleTileElevation(slot.userData.fname, px, tz) - 0.52;
        const yaw = -Math.PI * 0.5 + (rng() - 0.5) * 0.36;

        loadSubModel(spec.file, spec.sub).then((bldg) => {
          if (slot.userData.buildingTag !== key) return;
          bldg.position.set(px, groundY, tz);
          bldg.rotation.y = yaw;
          bldg.scale.setScalar(spec.scale || 1.82);

          // Compact Stone Retaining Plinth extending 3.2m straight into cliff slope (zero floating & zero edge overhang!)
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.3, 3.2, 3.3), plinthMat);
          plinth.position.set(0, -1.55, 0);
          bldg.add(plinth);

          grp.add(bldg);

          if (spec.anim === 'windmill') {
            const sails = findNode(bldg, 'Windmill_Sails_Pivot');
            if (sails) this.animatedBuildings.push({ kind: 'windmill', node: sails, phase: slotIdx + k });
          } else if (spec.anim === 'semaphore') {
            const armL = findNode(bldg, 'Semaphore_Arm_L');
            const armR = findNode(bldg, 'Semaphore_Arm_R');
            if (armL || armR) this.animatedBuildings.push({ kind: 'semaphore', armL, armR, phase: slotIdx * 1.3 + k });
          } else if (spec.anim === 'eclipse_bell') {
            const bell = findNode(bldg, 'Eclipse_Bell_Pivot');
            if (bell) this.animatedBuildings.push({ kind: 'eclipse_bell', node: bell, phase: slotIdx + k * 0.9 });
          }
        }).catch(() => {});
      }
    });
  }

  /* ── PROCEDURAL MINOR SEA FEATURES (Interleaved with Unique Hero Landmarks!) ── */

  _buildMinorSeaFeature(kind, zone) {
    const grp = new THREE.Group();

    if (kind === 'buoy_pair' || kind === 'broken_buoy') {
      // Details #3 & #23: Bobbing Red/Brass Harbor Channel Buoys (or Rusted Tilted Silent Buoys in Z4!)
      const broken = kind === 'broken_buoy';
      const bodyMat = new THREE.MeshStandardMaterial({ color: broken ? 0x5c626a : 0xb23228, roughness: 0.72, flatShading: true });
      const cageMat = new THREE.MeshStandardMaterial({ color: broken ? 0x454a52 : 0xd4a442, roughness: 0.55, flatShading: true });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 1.4, 7), bodyMat);
      base.position.y = 0.4;
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.78, 1.9, 6), cageMat);
      cage.position.y = 1.95;
      grp.add(base, cage);
      if (!broken) {
        const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0xffd268 }));
        lamp.position.y = 3.15;
        grp.add(lamp);
        grp.userData.blinkLamp = lamp;
      } else {
        grp.rotation.z = 0.42; // Silent tilted ghost buoy!
      }
      grp.userData.floatOnWave = true;

    } else if (kind === 'breaking_reef') {
      // Detail #4: Jagged Offshore Sea-Stack Reef w/ Animated Pulsing White Surf Collar!
      const rCol = zone === 3 ? 0x222832 : zone === 2 ? 0x3b4a46 : 0x727880;
      const rMat = new THREE.MeshStandardMaterial({ color: rCol, roughness: 0.92, flatShading: true });
      for (const [rx, ry, rz, s] of [[0, 0.8, 0, 3.2], [2.6, 0.3, 1.4, 2.1], [-2.2, 0.2, -1.5, 1.8]]) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rMat);
        rock.position.set(rx, ry, rz);
        rock.scale.set(1.2, 0.95, 1.1);
        grp.add(rock);
      }
      const collar = new THREE.Mesh(
        new THREE.RingGeometry(3.4, 5.4, 16),
        new THREE.MeshBasicMaterial({ color: zone === 3 ? 0x52f8ff : 0xedfaff, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false })
      );
      collar.rotation.x = -Math.PI * 0.5;
      collar.position.y = 0.16;
      grp.add(collar);
      grp.userData.surfCollar = collar;

    } else if (kind === 'chain_boom') {
      // Detail #7: Zone 1C Floating Black-Iron Naval Chain-Boom Barrier!
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.65, flatShading: true });
      for (let i = -2; i <= 2; i++) {
        const flt = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 1.2), ironMat);
        flt.position.set(i * 3.8, 0.25, 0);
        grp.add(flt);
      }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 16.0, 6), ironMat);
      bar.rotation.z = Math.PI * 0.5;
      bar.position.y = 0.45;
      grp.add(bar);
      grp.userData.floatOnWave = true;

    } else if (kind === 'torii_gate') {
      // Detail #9: Zone 2 Half-Submerged Sea-Shrine Torii Gate w/ Prayer Cloths!
      const wMat = new THREE.MeshStandardMaterial({ color: 0x5c2e22, roughness: 0.88, flatShading: true });
      for (const sx of [-2.4, 2.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 7.2, 7), wMat);
        post.position.set(sx, 2.8, 0);
        grp.add(post);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.65, 0.72), wMat);
      lintel.position.y = 6.2;
      const subBar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.38, 0.45), wMat);
      subBar.position.y = 4.9;
      grp.add(lintel, subBar);
      const clothMat = new THREE.MeshBasicMaterial({ color: 0xf4ecd8 });
      for (const cx of [-1.2, 0, 1.2]) {
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.05, 0.08), clothMat);
        cloth.position.set(cx, 4.2, 0);
        grp.add(cloth);
      }

    } else if (kind === 'ward_poles') {
      // Detail #13: Zone 2 Superstitious Driftwood Ward-Line Stakes w/ Glowing Sea-Glass Charm Bottles!
      const wMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.92, flatShading: true });
      const cMat = new THREE.MeshBasicMaterial({ color: 0x48f2e8 });
      for (let i = -1; i <= 1; i++) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 4.8, 5), wMat);
        pole.position.set(i * 3.0, 2.0, (i % 2) * 1.1);
        pole.rotation.z = i * 0.12;
        const bottle = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), cMat);
        bottle.position.set(i * 3.0, 3.8, (i % 2) * 1.1);
        grp.add(pole, bottle);
      }

    } else if (kind === 'cadryla_monoliths') {
      // Detail #18: Zone 3 Leaning Ancient Obelisks w/ Pulsing Cyan Cadryla Runes!
      const sMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.88, flatShading: true });
      const rMat = new THREE.MeshBasicMaterial({ color: 0x4cf6ff });
      for (const [ox, oz, h, tilt] of [[-2.2, 0, 8.5, 0.14], [1.8, -1.6, 6.8, -0.18]]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(1.5, h, 1.5), sMat);
        pil.position.set(ox, h * 0.4, oz);
        pil.rotation.z = tilt;
        const rune = new THREE.Mesh(new THREE.BoxGeometry(0.35, h * 0.55, 1.58), rMat);
        rune.position.set(ox, h * 0.45, oz);
        rune.rotation.z = tilt;
        grp.add(pil, rune);
      }

    } else if (kind === 'rising_waterfall') {
      // Detail #17: Zone 3 Impossible Rising Cyan Waterfall Spire!
      const rMat = new THREE.MeshStandardMaterial({ color: 0x1b202a, roughness: 0.9, flatShading: true });
      const spire = new THREE.Mesh(new THREE.ConeGeometry(3.2, 7.5, 7), rMat);
      spire.position.y = 2.8;
      const stream = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.65, 15.0, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x52f8ff, transparent: true, opacity: 0.46, side: THREE.DoubleSide, depthWrite: false })
      );
      stream.position.y = 9.5;
      const halo = new THREE.Mesh(
        new THREE.IcosahedronGeometry(3.4, 1),
        new THREE.MeshBasicMaterial({ color: 0x88f8ff, transparent: true, opacity: 0.28 })
      );
      halo.position.y = 17.5;
      halo.scale.set(1.4, 0.55, 1.4);
      grp.add(spire, stream, halo);

    } else {
      // Detail #22 & #25: Zone 4 Bleached Shipwreck Hull Ribs + Empty Derelict Skiff & Rotting Pier Pilings!
      const bMat = new THREE.MeshStandardMaterial({ color: 0xa6aeb8, roughness: 0.92, flatShading: true });
      const keel = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 7.5), bMat);
      keel.position.y = 0.25;
      grp.add(keel);
      for (let rz = -2.8; rz <= 2.8; rz += 1.4) {
        for (const sx of [-1, 1]) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 0.28), bMat);
          rib.position.set(sx * 1.15, 1.1, rz);
          rib.rotation.z = sx * -0.45;
          grp.add(rib);
        }
      }
      grp.userData.floatOnWave = true;
    }
    return grp;
  }

  _buildLandmarkStream() {
    this.landmarkGroup = new THREE.Group();
    this.group.add(this.landmarkGroup);
    this.landmarkSlots = [];
    for (let i = 0; i < 6; i++) {
      const slot = new THREE.Group();
      const onShore = i % 3 !== 2;
      slot.userData = {
        z: -235 + i * 68,
        side: onShore ? 1 : -1,
        distX: onShore ? (31 + (i % 2) * 6) : (48 + (i % 2) * 14),
        zoneTag: '',
        modelName: '',
        bobPhase: i * 1.1,
        breathe: false,
      };
      this.landmarkGroup.add(slot);
      this.landmarkSlots.push(slot);
    }
  }

  _getDeckForRegion(region) {
    if (region.zone === 1) {
      if (region.subStretch === '1A') {
        return {
          heroes: ['landmark_wake_lighthouse.glb', 'landmark_trade_pier.glb'],
          minors: ['breaking_reef', 'buoy_pair', 'breaking_reef'],
        };
      }
      if (region.subStretch === '1B') {
        return {
          heroes: ['landmark_trade_pier.glb'],
          minors: ['buoy_pair', 'breaking_reef', 'buoy_pair'],
        };
      }
      if (region.subStretch === '1C') {
        return {
          heroes: ['landmark_z1_gov_fortress.glb', 'ship_wg_warship.glb'],
          minors: ['chain_boom', 'buoy_pair', 'breaking_reef'],
        };
      }
      return {
        heroes: ['landmark_trade_pier.glb', 'landmark_z2_shrine_pier.glb'],
        minors: ['buoy_pair', 'breaking_reef', 'ward_poles'],
      };
    }
    if (region.zone === 2) {
      return {
        heroes: ['landmark_z2_shrine_pier.glb', 'landmark_z2_sea_monuments.glb'],
        minors: ['torii_gate', 'ward_poles', 'breaking_reef'],
      };
    }
    if (region.zone === 3) {
      return {
        heroes: ['landmark_z3_wonders.glb', 'landmark_z3_upside_trees.glb', 'landmark_z3_mask_village.glb', 'landmark_z3_sunken_ruins.glb'],
        minors: ['cadryla_monoliths', 'rising_waterfall', 'breaking_reef'],
      };
    }
    return {
      heroes: ['landmark_z4_crew_graveyard.glb', 'landmark_z4_fruit_island.glb', 'landmark_z4_abandoned_pier.glb'],
      minors: ['wreck_ribs', 'broken_buoy', 'wreck_ribs'],
    };
  }

  /**
   * No-Repeat Cooldown Deck Selector: guarantees `maxActiveOnScreen = 1` & `cooldown >= 6`
   * for EVERY Hero Landmark (mathematically eliminates duplicate twin lighthouses in one view!).
   */
  _pickNextLandmarkSpec(region, idx) {
    const seq = ++this._chunkSeq;
    const deck = this._getDeckForRegion(region);
    const activeNames = new Set(this.landmarkSlots.map((s) => s.userData.modelName).filter(Boolean));

    // Only attempt a Hero Landmark on even slots, and ONLY if not currently active AND cooled down!
    if (idx % 2 === 0 && deck.heroes.length > 0) {
      const candidates = deck.heroes.filter((h) => {
        if (activeNames.has(h)) return false;
        const last = this._heroCooldown.get(h);
        return last === undefined || (seq - last) >= 6;
      });
      if (candidates.length > 0) {
        const chosen = candidates[seq % candidates.length];
        this._heroCooldown.set(chosen, seq);
        return { isHero: true, name: chosen };
      }
    }
    const minor = deck.minors[seq % deck.minors.length];
    return { isHero: false, name: `minor:${minor}`, minorKind: minor };
  }

  _buildOpenSeaTraffic() {
    this.trafficGroup = new THREE.Group();
    this.group.add(this.trafficGroup);
    this.merchants = [];
    this.fishingSkiffs = [];

    for (let i = 0; i < 2; i++) {
      loadModel('ship_merchant_schooner.glb').then((ship) => {
        ship.scale.setScalar(1.05);
        const side = i === 0 ? -1 : 1;
        ship.userData = {
          side,
          x: side * (24 + i * 16),
          z: -145 + i * 115,
          speed: i === 0 ? 11.5 : 5.2,
          ph: i * 1.9,
        };
        ship.rotation.y = i === 0 ? Math.PI : 0;
        this.trafficGroup.add(ship);
        this.merchants.push(ship);
      }).catch(() => {});
    }

    for (let i = 0; i < 2; i++) {
      Promise.all([
        loadModel('prop_rowboat_skiff.glb'),
        loadSubModel('npc_z1_coastal_folk.glb', 'Z1_Fisherman_Root'),
      ]).then(([skiff, fisher]) => {
        const boat = new THREE.Group();
        boat.add(skiff);
        fisher.position.set(0, 0.34, 0.05);
        fisher.scale.setScalar(0.84);
        boat.add(fisher);
        const side = i === 0 ? 1 : -1;
        boat.userData = {
          side,
          x: side * (16 + i * 12),
          z: -85 + i * 95,
          ph: i * 2.1,
          oarL: findNode(skiff, 'Oar_L'),
          oarR: findNode(skiff, 'Oar_R'),
        };
        boat.scale.setScalar(1.18);
        this.trafficGroup.add(boat);
        this.fishingSkiffs.push(boat);
      }).catch(() => {});
    }
  }

  _populateLandmarkNPCs(modelRoot, chosen, region) {
    if (region.zone === 4) return;
    const addActor = (file, sub, pos, yaw = 0, scale = 1.0) => {
      loadSubModel(file, sub).then((npc) => {
        npc.position.set(pos[0], pos[1], pos[2]);
        npc.rotation.y = yaw;
        npc.scale.setScalar(scale);
        modelRoot.add(npc);
      }).catch(() => {});
    };

    if (chosen === 'landmark_wake_lighthouse.glb' && region.zone === 1) {
      addActor('npc_z1_coastal_folk.glb', 'Z1_LighthouseKeeper_Root', [1.1, 9.85, -0.9], 0.3, 0.65);
      addActor('npc_z1_coastal_folk.glb', 'Z1_Fisherman_Root', [-2.6, 2.4, 2.6], -0.4, 0.72);
      // Detail #1: Rotating Volumetric Golden Lighthouse Beam!
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(2.8, 18.0, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffe48c, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      beam.rotation.z = Math.PI * 0.5;
      beam.position.set(9.2, 10.6, -0.5);
      const beamPivot = new THREE.Group();
      beamPivot.name = 'Sweep_Beam_Pivot';
      beamPivot.position.set(1.1, 10.55, -0.5);
      beam.position.set(9.0, 0, 0);
      beamPivot.add(beam);
      modelRoot.add(beamPivot);
    } else if (chosen === 'landmark_trade_pier.glb' && region.zone === 1) {
      addActor('npc_z1_coastal_folk.glb', 'Z1_DockPorter_Root', [-0.8, 0.85, 0.2], 0.6, 0.85);
      addActor('npc_z1_coastal_folk.glb', 'Z1_DockPorter_Root', [1.9, 0.85, 0.4], -0.8, 0.85);
    } else if (chosen === 'landmark_z1_gov_fortress.glb') {
      for (const sx of [-4.0, 0.0, 4.0]) {
        addActor('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', [sx, 3.85, 1.0], 0, 0.80);
      }
      // Detail #7: Zone 1C Sweeping White Government Fortress Searchlight!
      const beamPivot = new THREE.Group();
      beamPivot.name = 'Sweep_Beam_Pivot';
      beamPivot.position.set(0, 5.2, 0.5);
      const sBeam = new THREE.Mesh(
        new THREE.ConeGeometry(2.4, 22.0, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      sBeam.rotation.z = Math.PI * 0.5;
      sBeam.position.set(11.0, 0, 0);
      beamPivot.add(sBeam);
      modelRoot.add(beamPivot);
    } else if (chosen === 'ship_wg_warship.glb') {
      addActor('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', [0, 5.02, 5.65], 0.0, 1.05);
      addActor('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', [-1.4, 2.98, 0.8], Math.PI, 0.92);
      addActor('char_wg_soldier_and_admiral.glb', 'WG_Marine_Root', [ 1.4, 2.98, 0.8], Math.PI, 0.92);
    } else if (chosen === 'landmark_z2_shrine_pier.glb') {
      addActor('npc_z2_shrine_and_spy.glb', 'Z2_Priestess_Root', [0.0, 0.72, 2.4], Math.PI, 0.85);
      addActor('npc_z2_shrine_and_spy.glb', 'Z2_Devotee_Root', [-0.75, 0.72, 1.4], Math.PI, 0.85);
      addActor('npc_z2_shrine_and_spy.glb', 'Z2_Devotee_Root', [ 0.75, 0.72, 1.4], Math.PI, 0.85);
      addActor('npc_z2_shrine_and_spy.glb', 'Z2_WGSpy_Root', [0.95, 0.72, -0.8], Math.PI, 0.88);
    } else if (chosen === 'landmark_z2_sea_monuments.glb') {
      addActor('npc_z2_shrine_and_spy.glb', 'Z2_MarketVendor_Root', [2.6, 0.45, 0.4], 0.4, 0.85);
      addActor('npc_z2_shrine_and_spy.glb', 'Z2_MarketVendor_Root', [3.8, 0.45, -0.3], -0.5, 0.85);
    } else if (chosen === 'landmark_z3_mask_village.glb') {
      addActor('npc_z3_mask_villagers.glb', 'Z3_MaskVillager_Root', [-1.6, 3.1, 1.6], Math.PI, 0.82);
      addActor('npc_z3_mask_villagers.glb', 'Z3_MaskVillager_Root', [ 1.4, 3.0, 1.4], Math.PI, 0.82);
    }
  }

  _populateSlot(slot, region, idx) {
    const spec = this._pickNextLandmarkSpec(region, idx);
    slot.userData.zoneTag = `${region.id}_${region.subStretch}`;
    slot.userData.modelName = spec.name;
    slot.userData.breathe = spec.name === 'landmark_z3_wonders.glb';
    slot.userData.minorRef = null;
    slot.userData.beamPivot = null;

    while (slot.children.length > 0) slot.remove(slot.children[0]);

    if (!spec.isHero) {
      const minor = this._buildMinorSeaFeature(spec.minorKind, region.zone);
      slot.userData.minorRef = minor;
      slot.add(minor);
      return;
    }

    const chosen = spec.name;
    loadModel(chosen).then((m) => {
      if (slot.userData.modelName !== chosen) return;
      const scale = chosen === 'ship_wg_warship.glb' ? 0.92 : chosen === 'landmark_z3_wonders.glb' ? 1.85 : 2.30;
      m.scale.set(scale, scale, scale);
      m.rotation.y = slot.userData.side > 0 ? -Math.PI * 0.45 : Math.PI * 0.45;
      m.position.y = chosen === 'ship_wg_warship.glb' ? 0.15 : -1.2;
      this._populateLandmarkNPCs(m, chosen, region);
      slot.userData.beamPivot = findNode(m, 'Sweep_Beam_Pivot');
      slot.add(m);
    }).catch(() => {});
  }

  getWaveHeight(x, z, amp = 1.0) {
    const t = this.waveClock;
    const zFlow = z - this.horizonScroll * 1.15;
    const w1 = Math.sin(x * 0.085 + t * 1.28) * 0.72;
    const w2 = Math.cos(zFlow * 0.075 - t * 1.48) * 0.85;
    const w3 = Math.sin((x * 0.055 - zFlow * 0.055) + t * 0.92) * 0.48;
    return (w1 + w2 + w3) * amp;
  }

  update(dt, t, state, region, dayFrac) {
    const frozen = !!state.thread_tipped;
    const dir = region.reverse ? -1 : 1;

    this.waveClock += dt * (frozen ? 0.55 : 1.0);
    if (!frozen) {
      this.horizonScroll += dt * 7.8 * dir;
    }

    const weatherWave = 0.5 + 0.5 * Math.sin(dayFrac * Math.PI * 4 + (region.zone || 1) * 1.7);
    const targetRain = region.rainChance > 0 && weatherWave > (1 - region.rainChance * 1.55)
      ? Math.min(1, (weatherWave - (1 - region.rainChance * 1.55)) * 2.2)
      : 0;
    this.rainIntensity += (targetRain - this.rainIntensity) * Math.min(1, dt * 0.4);

    // Circadian lighting
    const sunAngle = (dayFrac % 1) * Math.PI * 2;
    let daylight = Math.max(0, Math.min(1, 0.54 + 0.55 * Math.sin(sunAngle + 0.24)));
    if (region.id === 'zone3') daylight *= 0.44;
    if (region.id === 'erased') daylight *= 0.30;
    if (region.submerged) daylight = 0.28;
    const golden = Math.max(0, 1 - Math.abs(daylight - 0.45) * 3.0) * (region.submerged ? 0 : 1);

    this._tmpC1.set(region.nightTop).lerp(this._tmpC2.set(region.skyTop), daylight);
    this.skyUniforms.uTop.value.copy(this._tmpC1);

    this._tmpC1.set(region.nightHorizon).lerp(this._tmpC2.set(region.skyMid), daylight);
    this.skyUniforms.uMid.value.copy(this._tmpC1);

    this._tmpC1.set(region.nightHorizon).lerp(this._tmpC2.set(region.skyHorizon), Math.max(daylight, golden * 0.90));
    this.skyUniforms.uHor.value.copy(this._tmpC1);
    this.skyUniforms.uDaylight.value = daylight;
    this.skyUniforms.uGolden.value = golden;

    if (!this.scene.fog) {
      this.scene.fog = new THREE.FogExp2(this._tmpC1.getHex(), 0.0042);
    }
    this.scene.fog.color.copy(this._tmpC1);
    const targetFog = 0.0024 + (region.fogDensity || 0.15) * 0.0095;
    this.scene.fog.density += (targetFog - this.scene.fog.density) * Math.min(1, dt * 1.5);

    const sunElev = 0.14 + daylight * 0.58;
    const sunAz = -0.35 + Math.cos(sunAngle) * 0.45;
    this.skyUniforms.uSunDir.value.set(Math.sin(sunAz), sunElev, -Math.cos(sunAz)).normalize();
    this.sunLight.position.copy(this.skyUniforms.uSunDir.value).multiplyScalar(140);
    this.sunLight.intensity = 0.55 + daylight * 1.85;
    this.sunLight.color.set(golden > 0.35 ? 0xffc97a : daylight > 0.3 ? 0xfff5e0 : 0x99b8e6);
    this.hemiLight.intensity = 0.65 + daylight * 0.85;
    this.hemiLight.color.copy(this.skyUniforms.uMid.value);
    this.hemiLight.groundColor.set(region.seaDeep);

    const showMoon = daylight < 0.48 || region.id === 'zone3';
    this.moonMesh.visible = showMoon;
    if (showMoon) {
      const mScale = region.id === 'zone3' ? 2.65 : 1.0;
      this.moonMesh.scale.setScalar(mScale);
      this.moonMesh.position.set(-55, region.id === 'zone3' ? 56 : 95, -245);
    }
    this.starMat.opacity = Math.max(0, (0.55 - daylight) * 1.6);

    // Clouds (freeze in Stasis!)
    this.cloudMat.color.set(golden > 0.35 ? 0xffdfc0 : daylight > 0.35 ? 0xf7f2e8 : 0x3b4860);
    if (!frozen) {
      for (const c of this.clouds) {
        c.position.z += c.userData.speed * dt * dir;
        if (c.position.z > 190) c.position.z = -190;
        if (c.position.z < -190) c.position.z = 190;
      }
    }

    // Zone 1 Rainbow & Zone 3 Eclipse Aurora Veils (#16)
    const rbOp = region.zone === 1 && daylight > 0.55 && this.rainIntensity > 0.08 && this.rainIntensity < 0.65 ? 0.28 : 0.0;
    this.rainbowGroup.children.forEach((m) => {
      m.material.opacity += (rbOp - m.material.opacity) * Math.min(1, dt * 1.2);
    });
    const aurTarget = region.id === 'zone3' ? 0.24 : 0.0;
    for (const band of this.auroraBands) {
      band.material.opacity += (aurTarget - band.material.opacity) * Math.min(1, dt * 1.2);
      if (aurTarget > 0.01 && !frozen) {
        band.position.y = band.userData.baseY + Math.sin(t * 0.45 + band.userData.ph) * 4.5;
      }
    }

    // Zone 3 Parting Fog Wall & Detail #26: Zone 4 Approaching White Fog Wall + Phantom Wake-Up Lighthouse!
    const z4EndProx = region.id === 'zone4' && state.day > 3.74 ? Math.min(1, (state.day - 3.74) / 0.22) : 0;
    const fogWallTarget = region.id === 'zone3' ? 0.32 : z4EndProx * 0.72;
    this.fogWallMat.opacity += (fogWallTarget - this.fogWallMat.opacity) * Math.min(1, dt * 1.2);
    this.fogWallMat.color.set(region.id === 'zone4' ? 0xeef4f8 : 0x7ab4ba);
    const partAmt = region.id === 'zone4' ? (72 - z4EndProx * 28) : (68 + Math.sin(t * 0.35) * 14);
    this.fogWallL.position.x = -partAmt;
    this.fogWallR.position.x =  partAmt;
    if (this.phantomGroup) {
      this.phantomGroup.visible = z4EndProx > 0.15;
      if (this.phantomGroup.visible) {
        this.phantomGroup.position.z = -150 + z4EndProx * 45;
      }
    }

    // ── LIVE FACETED 3D OCEAN VERTICES & PER-FACET COLORS (+ Mirror Sheen in Zone 4!) ──
    const waveAmp = 1.0 - (region.mirrorSea || 0) * 0.84;
    const pos = this.oceanMesh.geometry.attributes.position;
    const col = this.oceanMesh.geometry.attributes.color;
    const cDeep = this._tmpC1.set(region.seaDeep);
    const cMid = this._tmpC2.set(region.seaMid);
    const cCrest = this._tmpC3.set(region.seaCrest);
    const biolum = region.biolum || 0;

    const count = pos.count;
    for (let i = 0; i < count; i += 3) {
      let avgH = 0;
      for (let k = 0; k < 3; k++) {
        const idx = i + k;
        const h = this.getWaveHeight(this.oceanOrigX[idx], this.oceanOrigZ[idx], waveAmp);
        pos.setY(idx, h);
        avgH += h;
      }
      avgH /= 3;
      const f = Math.max(0, Math.min(1, (avgH / Math.max(0.25, waveAmp * 1.85)) * 0.5 + 0.5));
      let r, g, b;
      if (f < 0.5) {
        const k2 = f * 2.0;
        r = cDeep.r + (cMid.r - cDeep.r) * k2;
        g = cDeep.g + (cMid.g - cDeep.g) * k2;
        b = cDeep.b + (cMid.b - cDeep.b) * k2;
      } else {
        const k2 = (f - 0.5) * 2.0;
        r = cMid.r + (cCrest.r - cMid.r) * k2;
        g = cMid.g + (cCrest.g - cMid.g) * k2;
        b = cMid.b + (cCrest.b - cMid.b) * k2;
      }
      if (biolum > 0.1 && f > 0.64) {
        const gGlow = (f - 0.64) * 2.6 * biolum;
        r += 0.08 * gGlow;
        g += 0.62 * gGlow;
        b += 0.64 * gGlow;
      }
      for (let k = 0; k < 3; k++) col.setXYZ(i + k, r, g, b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    this.oceanMesh.geometry.computeVertexNormals();
    this.oceanMat.roughness = region.mirrorSea > 0.5 ? 0.14 : 0.34;
    this.oceanMat.metalness = region.mirrorSea > 0.5 ? 0.36 : 0.12;
    this.oceanMat.emissive.set(biolum > 0.35 ? 0x063840 : 0x041620);

    // ── ORGANIC LAYERED V-WAKE RIBBONS & DELICATE BOW SPRAY ──
    const wakeHex = biolum > 0.4 ? 0x5ff2ec : 0xeaf9fb;
    for (const wr of this.wakeRibbons) {
      const wp = wr.geometry.attributes.position;
      for (let i = 0; i < wp.count; i++) {
        wp.setY(i, this.getWaveHeight(wp.getX(i), wp.getZ(i) + 66, waveAmp) + 0.18);
      }
      wp.needsUpdate = true;
      wr.material.color.setHex(wakeHex);
      wr.material.opacity = wr.userData.baseOp * (region.mirrorSea > 0.6 ? 0.45 : 1.0);
    }
    for (const sw of this.sprayWisps) {
      if (!frozen) sw.userData.phase = (sw.userData.phase + dt * (sw.userData.isBow ? 0.62 : 0.22)) % 1;
      const p = sw.userData.phase;
      const env = Math.sin(p * Math.PI);
      if (sw.userData.isBow) {
        // Tight prow-cut foam hugging where the bow actually slices the sea (-7.4 .. -11.0)!
        const boost = 1.0 + this._gustBoost * 0.45;
        const bx = sw.userData.side * (0.45 + p * 2.35 * boost);
        const bz = -9.6 + p * 4.4;
        sw.position.set(bx, this.getWaveHeight(bx, bz, waveAmp) + 0.10, bz);
        sw.rotation.y = sw.userData.side * -0.42;
        sw.scale.set(0.32 + env * 0.48 * boost, 1, 0.45 + env * 0.65 * boost);
      } else {
        const wx = sw.userData.side * (0.9 + p * 6.5 * sw.userData.spread);
        const wz = 7.5 + p * 62;
        sw.position.set(wx, this.getWaveHeight(wx, wz, waveAmp) + 0.14, wz);
        sw.rotation.y = 0;
        sw.scale.set(0.55 + p * 1.3, 1, 0.75 + p * 1.7);
      }
      sw.material.color.setHex(wakeHex);
      sw.material.opacity = sw.userData.baseOp * env * (1.0 + this._gustBoost * 0.35);
    }

    // ── RAIN, ZONE 4 SWIRLING ASH (#24), ZONE 3 SPORES (#15), SEA-MIST RIBBONS (#10) & FROZEN POCKET (#19) ──
    const suspendedRain = region.id === 'zone3' && this.rainIntensity > 0.55;
    this.rainMat.opacity = this.rainIntensity * (suspendedRain ? 0.85 : 0.55);
    if (this.rainIntensity > 0.04 && !frozen && !suspendedRain) {
      const rp = this.rainPoints.geometry.attributes.position;
      for (let i = 0; i < rp.count; i++) {
        let y = rp.getY(i) - dt * 28.0;
        if (y < 0) y = 44;
        rp.setY(i, y);
      }
      rp.needsUpdate = true;
    }

    const ashTarget = (region.ashUp || 0) * 0.78;
    this.ashMat.opacity += (ashTarget - this.ashMat.opacity) * Math.min(1, dt * 1.5);
    if (this.ashMat.opacity > 0.02 && !frozen) {
      const ap = this.ashPoints.geometry.attributes.position;
      for (let i = 0; i < ap.count; i++) {
        let y = ap.getY(i) + dt * 2.1;
        const x = ap.getX(i) + Math.sin(t * 0.8 + i) * dt * 1.1; // Swirling thermal updrafts!
        if (y > 36) y = 0.2;
        ap.setXYZ(i, x > 50 ? -50 : x < -50 ? 50 : x, y, ap.getZ(i));
      }
      ap.needsUpdate = true;
    }

    const sporeTarget = region.id === 'zone3' ? 0.78 : 0.0;
    this.sporeMat.opacity += (sporeTarget - this.sporeMat.opacity) * Math.min(1, dt * 1.5);
    if (this.sporeMat.opacity > 0.02 && !frozen) {
      const sp = this.sporePoints.geometry.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        let y = sp.getY(i) + dt * 0.85;
        if (y > 19) y = 0.5;
        sp.setY(i, y);
      }
      sp.needsUpdate = true;
    }

    const mistTarget = region.zone === 2 ? 0.24 : (region.subStretch === '1D' ? 0.14 : 0.0);
    for (const mr of this.mistRibbons) {
      mr.material.opacity += (mistTarget - mr.material.opacity) * Math.min(1, dt * 1.2);
      if (mistTarget > 0.01 && !frozen) {
        mr.userData.z += dt * 6.8 * dir;
        if (mr.userData.z > 95) mr.userData.z = -125;
        if (mr.userData.z < -125) mr.userData.z = 95;
        mr.position.set(mr.userData.baseX + Math.sin(t * 0.35 + mr.userData.ph) * 5.0, mr.position.y, mr.userData.z);
      }
    }

    // Detail #19: Zone 3 Frozen-Rain Crystal Pocket passing straight over Carybrl!
    const fpTarget = region.id === 'zone3' ? 0.78 : 0.0;
    this.frozenPocketMat.opacity += (fpTarget - this.frozenPocketMat.opacity) * Math.min(1, dt * 1.5);
    if (fpTarget > 0.02 && !frozen) {
      this.frozenPocket.userData.z += dt * 7.8 * dir;
      if (this.frozenPocket.userData.z > 85) this.frozenPocket.userData.z = -140;
      if (this.frozenPocket.userData.z < -140) this.frozenPocket.userData.z = 85;
      this.frozenPocket.position.z = this.frozenPocket.userData.z;
    }

    // ── ORGANIC WILDLIFE & SURPRISE SEA ENCOUNTERS (GULLS + FEEDING PERCH, POD DOLPHINS, WHALE, Z3 SHADOW!) ──
    if (!frozen && this._gustBoost > 0) this._gustBoost = Math.max(0, this._gustBoost - dt * 0.22);
    if (!frozen && this._gullFeedTimer > 0) this._gullFeedTimer = Math.max(0, this._gullFeedTimer - dt);
    if (!frozen && this._gullPerchTimer > 0) this._gullPerchTimer = Math.max(0, this._gullPerchTimer - dt);

    // Update tossed Stern bread crumbs & View 4 ocean click ripples!
    this._updateInteractiveFX(dt, t, frozen, waveAmp);

    this.gullGroup.visible = region.zone <= 2 && !region.submerged;
    if (this.gullGroup.visible) {
      this.gulls.forEach((g, gIdx) => {
        const ud = g.userData;
        if (!frozen) {
          ud.angle += dt * ud.speed;
          ud.flapPhase += dt * (this._gullFeedTimer > 0 && gIdx < 3 ? 9.5 : 5.8);
          ud.diveTimer -= dt;
          if (ud.diveTimer <= 0) {
            ud.diveTimer = 14 + Math.random() * 18;
            ud.diveProg = 1.0;
          }
          if (ud.diveProg > 0) ud.diveProg = Math.max(0, ud.diveProg - dt * 0.45);
        }

        // View 3 Stern Crumb-Feeding Payoff: Gull #0 lands & perches right on the aft wooden rail for ~13s!
        if (gIdx === 0 && this._gullPerchTimer > 0 && (state.active_view === 3)) {
          const perchX = -0.68, perchY = 3.28 + Math.sin(this.waveClock * 1.1) * 0.08, perchZ = 2.35;
          g.position.lerp(this._tmpPerchVec.set(perchX, perchY, perchZ), Math.min(1, dt * 3.2));
          g.rotation.y = Math.PI + Math.sin(t * 1.4) * 0.42;
          g.rotation.z = 0;
          if (ud.wingL) ud.wingL.rotation.z = -0.45; // Folded perched wings!
          if (ud.wingR) ud.wingR.rotation.z =  0.45;
          return;
        }

        const feedPull = (this._gullFeedTimer > 0 && gIdx < 3) ? 0.55 : 0.0;
        const gx = Math.sin(ud.angle) * ud.radiusX * (1 - feedPull * 0.65);
        const gz = (ud.centerZ * (1 - feedPull) + 9.5 * feedPull) + Math.cos(ud.angle * 0.7) * ud.radiusZ * (1 - feedPull * 0.55);
        const diveDip = ud.diveProg > 0 ? Math.sin(ud.diveProg * Math.PI) * 3.8 : 0;
        const gy = Math.max(1.4, (ud.baseY * (1 - feedPull) + 4.4 * feedPull) + Math.sin(ud.angle * 1.6) * 1.25 - diveDip);
        const dx = Math.cos(ud.angle) * ud.radiusX * ud.speed;
        const dz = -Math.sin(ud.angle * 0.7) * ud.radiusZ * ud.speed * 0.7;
        g.position.set(gx, gy, gz);
        g.rotation.y = Math.atan2(-dx, -dz); // Beak-first flight!
        g.rotation.z = -Math.cos(ud.angle) * 0.22;
        const flap = Math.sin(ud.flapPhase) * 0.48;
        if (ud.wingL) ud.wingL.rotation.z = flap;
        if (ud.wingR) ud.wingR.rotation.z = -flap;
      });
    }

    // Surprise Dolphin Pod Bursts (Poisson timer, sometimes leaping right across the bow!)
    this.dolphinGroup.visible = region.zone === 1 && !region.submerged;
    if (this.dolphinGroup.visible) {
      if (!frozen) {
        if (this._podActive > 0) {
          this._podActive = Math.max(0, this._podActive - dt * 0.18);
        } else {
          this._podTimer -= dt;
          if (this._podTimer <= 0) {
            this._podTimer = 12 + Math.random() * 18;
            this._podActive = 1.0;
            this._podSide = Math.random() < 0.5 ? 1 : -1;
            this._podCrossBow = Math.random() < 0.42;
          }
        }
      }
      for (const d of this.dolphins) {
        const ud = d.userData;
        const u = 1.0 - this._podActive - ud.offset;
        const leaping = u > 0 && u < 0.55;
        d.visible = leaping;
        if (leaping) {
          const p = u / 0.55;
          const arc = Math.sin(p * Math.PI);
          const x = this._podCrossBow
            ? (this._podSide * (12 - p * 24))
            : (this._podSide * (8.2 + ud.offset * 14));
          const z = this._podCrossBow ? (-14 - ud.offset * 12) : (-16 - ud.offset * 14 + (p - 0.5) * 16);
          d.position.set(x, arc * 3.4 - 0.55, z);
          d.rotation.x = (0.5 - p) * 2.4;
          d.rotation.y = this._podCrossBow ? Math.atan2(this._podSide, 0) : 0.0; // Nose-first leap!
          if (ud.tail) ud.tail.rotation.x = Math.sin(this.waveClock * 9.0 + ud.offset * 10) * 0.35;
        }
      }
    }

    // Rare Distant Whale Breach & Spout (Zones 1–2!)
    if (region.zone <= 2 && !region.submerged) {
      if (!frozen) {
        if (this._whaleState.active > 0) {
          this._whaleState.active = Math.max(0, this._whaleState.active - dt * 0.16);
        } else {
          this._whaleState.timer -= dt;
          if (this._whaleState.timer <= 0) {
            this._whaleState.timer = 32 + Math.random() * 38;
            this._whaleState.active = 1.0;
            this._whaleState.x = -34 - Math.random() * 30;
            this._whaleState.z = -55 - Math.random() * 45;
          }
        }
      }
      this.whaleGroup.visible = this._whaleState.active > 0;
      if (this.whaleGroup.visible) {
        const wp = 1.0 - this._whaleState.active;
        const arc = Math.sin(wp * Math.PI);
        this.whaleGroup.position.set(this._whaleState.x, arc * 3.8 - 2.6, this._whaleState.z + wp * 18);
        this.whaleGroup.rotation.x = (0.5 - wp) * 0.9;
        this._whaleSpout.scale.set(0.6 + arc * 0.8, 0.2 + arc * 1.2, 0.6 + arc * 0.8);
      }
    } else {
      this.whaleGroup.visible = false;
    }

    // Detail #14: Rare Colossal Submerged Abyssal Shadow gliding beneath Zone 3 bioluminescent water!
    if (region.id === 'zone3') {
      if (!frozen) {
        if (this._shadowState.active > 0) {
          this._shadowState.active = Math.max(0, this._shadowState.active - dt * 0.08);
        } else {
          this._shadowState.timer -= dt;
          if (this._shadowState.timer <= 0) {
            this._shadowState.timer = 22 + Math.random() * 28;
            this._shadowState.active = 1.0;
            this._shadowState.side = Math.random() < 0.5 ? -1 : 1;
          }
        }
      }
      this.abyssalShadowGroup.visible = this._shadowState.active > 0;
      if (this.abyssalShadowGroup.visible) {
        const sp = 1.0 - this._shadowState.active;
        this.abyssalShadowGroup.position.set(this._shadowState.side * 16, -1.6, -75 + sp * 155);
      }
    } else {
      this.abyssalShadowGroup.visible = false;
    }

    // ── ZONE 1 OPEN-SEA TRAFFIC & ZONE 2 PRAYER-LANTERN FLOTILLAS (#8) ──
    if (this.trafficGroup) {
      this.trafficGroup.visible = region.zone === 1 && !region.submerged;
      if (this.trafficGroup.visible) {
        const isLeavingHumanity = region.subStretch === '1D';
        for (const m of this.merchants) {
          m.visible = !isLeavingHumanity;
          if (!frozen && m.visible) {
            m.userData.z += dt * m.userData.speed * dir;
            if (m.userData.z > 125) m.userData.z = -185;
            if (m.userData.z < -185) m.userData.z = 125;
          }
          const my = this.getWaveHeight(m.userData.x, m.userData.z, waveAmp);
          m.position.set(m.userData.x, my + 0.15, m.userData.z);
          m.rotation.z = Math.sin(this.waveClock * 1.4 + m.userData.ph) * 0.08;
        }
        for (const skf of this.fishingSkiffs) {
          if (!frozen) {
            skf.userData.z += dt * (isLeavingHumanity ? 3.2 : 6.4) * dir;
            if (skf.userData.z > 110) skf.userData.z = -140;
            if (skf.userData.z < -140) skf.userData.z = 110;
            const rowAmt = isLeavingHumanity ? 0.0 : Math.sin(this.waveClock * 2.6 + skf.userData.ph) * 0.42;
            if (skf.userData.oarL) skf.userData.oarL.rotation.y = rowAmt;
            if (skf.userData.oarR) skf.userData.oarR.rotation.y = -rowAmt;
          }
          const sy = this.getWaveHeight(skf.userData.x, skf.userData.z, waveAmp);
          skf.position.set(skf.userData.x, sy + 0.08, skf.userData.z);
          skf.rotation.z = Math.sin(this.waveClock * 1.7 + skf.userData.ph) * 0.12;
        }
      }
    }

    this.offeringGroup.visible = region.zone === 2;
    if (this.offeringGroup.visible) {
      for (const o of this.offerings) {
        if (!frozen) {
          o.userData.z += dt * 4.6 * dir;
          if (o.userData.z > 95) o.userData.z = -115;
          if (o.userData.z < -115) o.userData.z = 95;
        }
        const ox = o.userData.baseX + Math.sin(this.waveClock * 0.45 + o.userData.ph) * 2.2;
        const oy = this.getWaveHeight(ox, o.userData.z, waveAmp);
        o.position.set(ox, oy + 0.12, o.userData.z);
        o.rotation.z = Math.sin(this.waveClock * 1.8 + o.userData.ph) * 0.15;
      }
    }

    // ── 7-PASSAGE MACRO DIRECTOR (Seamless Headlands, Bilateral Islands, Open Ocean, Harbors & Gov Bases!) ──
    const passage = getPassageForDay(state.day || 0, state.cycle_number || 1, this.devPassageOverride);
    this.activePassage = passage;
    const pid = passage.id;
    const wantMainland = pid === 'GRAND_COASTLINE' || pid === 'PORT_HEADLAND' || pid === 'HARBOR_CHANNEL' || pid === 'GOV_SEA_BASE' || pid === 'ZONE_BORDER';
    // In Act II Reverse Circle, every headland passes on the OPPOSITE rail (Leaf 8 of the Cursed Diary)!
    const wantPortMirror = region.reverse ? (pid !== 'PORT_HEADLAND') : (pid === 'PORT_HEADLAND');

    if (this.coastGroup) {
      this.coastGroup.visible = region.zone <= 4 && !region.submerged;
      if (this.coastGroup.visible) {
        if (this._lastCoastZone !== region.zone) {
          this._lastCoastZone = region.zone;
          for (const s of this.coastSlots) this._tintCoastSlot(s, region.zone);
          for (const m of this.mountainSlots) this._tintCoastSlot(m, region.zone);
        }
        const bKey = `${region.id}_${region.subStretch}`;
        if (this._lastCoastBuildingKey !== bKey) {
          this._populateCoastBuildings(region, state.cycle_number || 1);
        }
        if (!frozen && this.animatedBuildings.length > 0) {
          for (const ab of this.animatedBuildings) {
            if (ab.kind === 'windmill' && ab.node) ab.node.rotation.z += dt * 0.85;
            else if (ab.kind === 'semaphore') {
              if (ab.armL) ab.armL.rotation.z = -0.55 + Math.sin(t * 1.45 + ab.phase) * 0.55;
              if (ab.armR) ab.armR.rotation.z =  0.55 + Math.cos(t * 1.15 + ab.phase) * 0.55;
            } else if (ab.kind === 'eclipse_bell' && ab.node) {
              ab.node.rotation.z = Math.sin(t * 1.65 + ab.phase) * 0.34;
            }
          }
        }
        const shoreSpeed = 8.4;
        for (const s of this.coastSlots) {
          let wrapped = false;
          if (!frozen) {
            s.userData.z += dt * shoreSpeed * dir;
            if (dir > 0 && s.userData.z > 192) { s.userData.z -= 72 * this.coastSlots.length; wrapped = true; }
            if (dir < 0 && s.userData.z < -240) { s.userData.z += 72 * this.coastSlots.length; wrapped = true; }
          }
          // Seamless Headland Handoff: only update visibility/side when tile wraps far ahead of bow (ZERO pop-in!)
          if (wrapped || this._forcePassageSync) {
            s.visible = wantMainland && !s.userData.isGap;
            s.scale.x = wantPortMirror ? -1 : 1;
          }
          s.position.z = s.userData.z;
        }
        for (const m of this.mountainSlots) {
          let wrapped = false;
          if (!frozen) {
            m.userData.z += dt * (shoreSpeed * 0.72) * dir;
            if (dir > 0 && m.userData.z > 188) { m.userData.z -= 112 * this.mountainSlots.length; wrapped = true; }
            if (dir < 0 && m.userData.z < -260) { m.userData.z += 112 * this.mountainSlots.length; wrapped = true; }
          }
          if (wrapped || this._forcePassageSync) {
            m.visible = wantMainland;
            m.scale.x = wantPortMirror ? -1 : 1;
          }
          m.position.z = m.userData.z;
        }

        // Update Bilateral Small Island Archipelago + Flanking Port Harbor / Gov Sea Bastion Channels!
        this._updatePassageEnsembles(dt, t, frozen, dir, region, passage, waveAmp, daylight);
        this._forcePassageSync = false;

        // Pooled Rising Chimney Smoke / Ritual Bonfire Plumes (Active Z1–Z3 & darkened soot plumes in Reverse Circle!)
        const showSmoke = region.zone <= 3 || !!region.reverse;
        for (const sp of this.smokePuffs) {
          const ud = sp.userData;
          const hostSlot = this.coastSlots[ud.slotIdx];
          if (!showSmoke || !hostSlot || hostSlot.userData.isGap || !hostSlot.visible) {
            sp.material.opacity = 0;
            continue;
          }
          if (!frozen) ud.phase = (ud.phase + dt * 0.18) % 1;
          const p = ud.phase;
          const sxSign = hostSlot.scale.x < 0 ? -1 : 1;
          sp.position.set(
            sxSign * ud.localX + Math.sin(t * 0.9 + ud.slotIdx) * p * 2.5,
            ud.localY + p * (region.reverse ? 15.5 : 11.5),
            hostSlot.position.z + ud.localZ + p * 3.5
          );
          sp.scale.setScalar(0.55 + p * (region.reverse ? 2.8 : 2.2));
          sp.material.color.setHex(region.reverse ? 0x262124 : 0xd8dce0);
          sp.material.opacity = Math.sin(p * Math.PI) * (region.reverse ? 0.50 : region.zone === 2 ? 0.38 : 0.28);
        }
      }
    }

    // ── NO-REPEAT COOLDOWN LANDMARK & MINOR SEA FEATURE STREAMER ──
    const wantTag = `${region.id}_${region.subStretch}`;
    this.landmarkSlots.forEach((slot, idx) => {
      if (!frozen) slot.userData.z += dt * 8.4 * dir;
      const recycled = (dir > 0 && slot.userData.z > 130) || (dir < 0 && slot.userData.z < -250);
      if (recycled) {
        slot.userData.z = dir > 0 ? -245 : 125;
        slot.userData.distX = slot.userData.side > 0 ? (30 + (idx % 2) * 7) : (40 + ((idx * 17) % 24));
        // During OPEN_OCEAN, keep horizons serene & vast (suppress heavy shore hero landmarks cleanly!)
        slot.visible = pid !== 'OPEN_OCEAN' || (idx % 3 === 0);
        this._populateSlot(slot, region, idx + Math.floor(t));
      } else if (slot.userData.zoneTag !== wantTag) {
        this._populateSlot(slot, region, idx);
      }

      const breatheY = slot.userData.breathe ? Math.sin(this.waveClock * 0.55 + slot.userData.bobPhase) * 0.95 : 0;
      const minRef = slot.userData.minorRef;
      const floatY = (minRef && minRef.userData.floatOnWave)
        ? this.getWaveHeight(slot.userData.side * slot.userData.distX, slot.userData.z, waveAmp)
        : 0;
      slot.position.set(slot.userData.side * slot.userData.distX, breatheY + floatY, slot.userData.z);

      // Animate minor feature collars, blinking dusk buoy lights & sweeping volumetric lighthouse/fortress beams!
      if (minRef && minRef.userData.surfCollar && !frozen) {
        const pulse = 0.92 + Math.sin(this.waveClock * 2.0 + slot.userData.bobPhase) * 0.14;
        minRef.userData.surfCollar.scale.setScalar(pulse);
      }
      if (minRef && minRef.userData.blinkLamp) {
        minRef.userData.blinkLamp.visible = daylight < 0.65 && Math.sin(t * 2.8 + idx) > -0.2;
      }
      if (slot.userData.beamPivot && !frozen) {
        slot.userData.beamPivot.rotation.y += dt * 0.95;
        slot.userData.beamPivot.visible = daylight < 0.72 || region.subStretch === '1C' || pid === 'GOV_SEA_BASE';
      }
    });

    // ── ACTS II–IV ENDGAME WORLD LAYERS (Peacekeeper Pursuer, Erased Wrecks, The End Fortress, Pale Drift & Sunken Kingdom!) ──
    this._updateEndgameWorlds(dt, t, frozen, dir, state, region, waveAmp);
  }

  /* ── 7-PASSAGE BILATERAL ARCHIPELAGO, FLANKING HARBOR / GOV BASES & INTERACTIVE FX ── */

  setDevPassage(idx) {
    this.devPassageOverride = idx;
    this._forcePassageSync = true;
  }

  triggerSailGust() {
    this._gustBoost = 1.65;
  }

  triggerGullFeed() {
    this._gullFeedTimer = 9.0;
    this._gullPerchTimer = 13.5;
    if (this.crumbPuffs) {
      for (let i = 0; i < this.crumbPuffs.length; i++) {
        const c = this.crumbPuffs[i];
        c.visible = true;
        c.position.set(-1.1 + (Math.random() - 0.5) * 1.4, 3.35 + Math.random() * 0.4, 2.5 + Math.random() * 0.8);
        c.userData = {
          vx: (Math.random() - 0.5) * 2.4,
          vy: 1.8 + Math.random() * 1.6,
          vz: 3.4 + Math.random() * 3.8,
          life: 1.6 + Math.random() * 0.8,
        };
      }
    }
  }

  triggerWaterRipple(wx, wz, region) {
    if (!this.ripples) return;
    const isBio = region && (region.id === 'zone3' || region.biolum > 0.35);
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      if (!r.visible || r.userData.life <= 0) {
        r.visible = true;
        r.position.set(wx, 0.25, wz);
        r.scale.setScalar(0.35);
        r.material.color.setHex(isBio ? 0x52f8ff : 0xeefbff);
        r.material.opacity = isBio ? 0.85 : 0.62;
        r.userData = { life: 1.0, maxLife: 1.0, bio: isBio };
        break;
      }
    }
    // In Zones 1–2, clicking near the bow occasionally coaxes the dolphin pod into a bow-crossing surge!
    if (region && region.zone === 1 && this._podActive <= 0 && Math.random() < 0.65) {
      this._podActive = 1.0;
      this._podSide = wx < 0 ? -1 : 1;
      this._podCrossBow = true;
    }
  }

  _buildPassageEnsemblesAndInteractiveFX() {
    this._tmpPerchVec = new THREE.Vector3();
    this._forcePassageSync = false;

    // 1. Bilateral Small Island Archipelago Pool (6 rocky islets w/ trees, surf collars & lone buildings on BOTH Port & Starboard!)
    this.archipelagoGroup = new THREE.Group();
    this.group.add(this.archipelagoGroup);
    this.archipelagoSlots = [];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const isl = this._makeSculptedIslet(i, side);
      isl.visible = false;
      isl.userData.z = -240 + i * 64;
      isl.userData.side = side;
      isl.userData.distX = 24 + (i % 3) * 14;
      isl.userData.builtZone = -1;
      this.archipelagoGroup.add(isl);
      this.archipelagoSlots.push(isl);
    }

    // 2. Flanking Port-Side Channel Structures (X = -28..-34) for HARBOR_CHANNEL & GOV_SEA_BASE!
    this.portChannelGroup = new THREE.Group();
    this.group.add(this.portChannelGroup);
    this.portChannelSlots = [];
    for (let i = 0; i < 3; i++) {
      const slot = new THREE.Group();
      slot.visible = false;
      slot.userData = { z: -225 + i * 110, distX: -30 - (i % 2) * 5, modeTag: '', beamPivot: null };
      this.portChannelGroup.add(slot);
      this.portChannelSlots.push(slot);
    }

    // 3. Expanding Water Ripple Rings (View 4 ocean click & Zone 3 cyan blooms!)
    this.ripples = [];
    const ripGeo = new THREE.RingGeometry(0.85, 1.35, 18);
    ripGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const rMat = new THREE.MeshBasicMaterial({ color: 0xeefbff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
      const rm = new THREE.Mesh(ripGeo, rMat);
      rm.visible = false;
      rm.userData = { life: 0, maxLife: 1 };
      this.group.add(rm);
      this.ripples.push(rm);
    }

    // 4. Tossed Stern Hardtack Crumbs (View 3 Seagull Feeding!)
    this.crumbPuffs = [];
    const cGeo = new THREE.DodecahedronGeometry(0.08, 0);
    const cMat = new THREE.MeshBasicMaterial({ color: 0xf4e4bc });
    for (let i = 0; i < 12; i++) {
      const cm = new THREE.Mesh(cGeo, cMat);
      cm.visible = false;
      cm.userData = { life: 0 };
      this.group.add(cm);
      this.crumbPuffs.push(cm);
    }
  }

  _makeSculptedIslet(idx, side) {
    const grp = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x7d848c, roughness: 0.92, flatShading: true });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xdcc292, roughness: 0.94, flatShading: true });
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x3f6e3a, roughness: 0.88, flatShading: true });

    const rScale = 1.0 + (idx % 3) * 0.35;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.5 * rScale, 8.8 * rScale, 4.2, 8), rockMat);
    base.position.y = 0.9;
    const beach = new THREE.Mesh(new THREE.CylinderGeometry(7.2 * rScale, 9.6 * rScale, 1.2, 8), sandMat);
    beach.position.y = -0.25;
    const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4 * rScale, 0), rockMat);
    crag.position.set(side * 1.4, 3.4, -1.2);
    crag.scale.set(1.2, 1.4, 1.1);
    grp.add(base, beach, crag);

    // 3 Stylized low-poly trees per islet
    const trees = [];
    for (let t = 0; t < 3; t++) {
      const a = t * 2.1 + idx;
      const tr = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.6, 6), treeMat);
      tr.position.set(Math.cos(a) * 3.6 * rScale, 4.2, Math.sin(a) * 3.2 * rScale);
      grp.add(tr);
      trees.push(tr);
    }

    // Animated breaking surf collar around the islet waterline!
    const collar = new THREE.Mesh(
      new THREE.RingGeometry(8.6 * rScale, 11.2 * rScale, 16),
      new THREE.MeshBasicMaterial({ color: 0xeefcff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
    );
    collar.rotation.x = -Math.PI * 0.5;
    collar.position.y = 0.24;
    grp.add(collar);

    const topperGrp = new THREE.Group();
    topperGrp.position.set(0, 2.9, 0.5);
    grp.add(topperGrp);
    grp.userData = { rockMat, sandMat, treeMat, collar, topperGrp, rScale, idx };
    return grp;
  }

  _populateIsletTopper(isl, zone) {
    const ud = isl.userData;
    ud.builtZone = zone;
    const pal = {
      1: { rock: 0x7d848c, sand: 0xdcc292, tree: 0x3f6e3a, collar: 0xeefcff },
      2: { rock: 0x455650, sand: 0x586258, tree: 0x264434, collar: 0xb6ded8 },
      3: { rock: 0x262c38, sand: 0x1e242c, tree: 0x1b4c4e, collar: 0x52f8ff },
      4: { rock: 0x8a929c, sand: 0x767e88, tree: 0xd4dae0, collar: 0xd8e4ec },
    }[zone] || { rock: 0x7d848c, sand: 0xdcc292, tree: 0x3f6e3a, collar: 0xeefcff };

    ud.rockMat.color.setHex(pal.rock);
    ud.sandMat.color.setHex(pal.sand);
    ud.treeMat.color.setHex(pal.tree);
    ud.collar.material.color.setHex(pal.collar);

    while (ud.topperGrp.children.length > 0) ud.topperGrp.remove(ud.topperGrp.children[0]);
    if (ud.idx % 2 === 1) return; // Half of islets stay serene natural coves; half carry lone curated story buildings!

    const picks = {
      1: [
        ['buildings_z1_human.glb', 'B02_BellChapel_Root'],
        ['buildings_z1_human.glb', 'B03_Boathouse_Root'],
        ['buildings_z1_human.glb', 'B12_ShipwrightDock_Root'],
      ],
      2: [
        ['buildings_z2_superstition.glb', 'B18_BeaconCairn_Root'],
        ['buildings_z2_superstition.glb', 'B13_ShrinePavilion_Root'],
        ['buildings_z2_superstition.glb', 'B15_WindChimeSpire_Root'],
      ],
      3: [
        ['buildings_z3_cursed.glb', 'B21_WarmEmptyCottage_Root'],
        ['buildings_z3_cursed.glb', 'B22_CadrylaObelisk_Root'],
        ['buildings_z3_cursed.glb', 'B25_EclipseBelfry_Root'],
      ],
      4: [
        ['buildings_z4_captain.glb', 'B27_RuinedWindmill_Root'],
        ['buildings_z4_captain.glb', 'B28_OrchardShed_Root'],
        ['buildings_z4_captain.glb', 'B29_GraveyardChapel_Root'],
      ],
    }[zone];
    if (!picks) return;
    const [file, sub] = picks[Math.floor(ud.idx / 2) % picks.length];
    loadSubModel(file, sub).then((b) => {
      if (ud.builtZone !== zone) return;
      b.scale.setScalar(1.55);
      b.rotation.y = ud.side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      ud.topperGrp.add(b);
    }).catch(() => {});
  }

  _populatePortChannelSlot(slot, mode, zone, idx) {
    const tag = `${mode}_${zone}`;
    slot.userData.modeTag = tag;
    slot.userData.beamPivot = null;
    while (slot.children.length > 0) slot.remove(slot.children[0]);

    if (mode === 'HARBOR_CHANNEL') {
      // Flanking Port-Side Docking Pier / Working Quay!
      const pierSpec = zone === 1
        ? (idx % 2 === 0 ? { model: 'landmark_trade_pier.glb', scale: 2.15 } : { file: 'buildings_z1_human.glb', sub: 'B05_CargoCrane_Root', scale: 2.0 })
        : zone === 2
          ? { model: 'landmark_z2_shrine_pier.glb', scale: 2.10 }
          : zone === 3
            ? { file: 'buildings_z3_cursed.glb', sub: 'B24_DrownedColonnade_Root', scale: 2.1 }
            : { model: 'landmark_z4_abandoned_pier.glb', scale: 2.15 };

      const mount = (obj) => {
        if (slot.userData.modeTag !== tag) return;
        obj.scale.setScalar(pierSpec.scale);
        obj.rotation.y = Math.PI * 0.5;
        obj.position.y = pierSpec.model ? -0.9 : 0.4;
        if (!pierSpec.model) {
          const base = new THREE.Mesh(
            new THREE.BoxGeometry(5.5, 3.0, 5.5),
            new THREE.MeshStandardMaterial({ color: 0x5c4a38, roughness: 0.9, flatShading: true })
          );
          base.position.y = -1.5;
          obj.add(base);
        }
        slot.add(obj);
      };
      if (pierSpec.model) loadModel(pierSpec.model).then(mount).catch(() => {});
      else loadSubModel(pierSpec.file, pierSpec.sub).then(mount).catch(() => {});
      // Add bobbing red channel buoy marking the harbor edge!
      const buoy = this._buildMinorSeaFeature(zone === 4 ? 'broken_buoy' : 'buoy_pair', zone);
      buoy.position.set(11.5, 0, 12);
      slot.add(buoy);
    } else if (mode === 'GOV_SEA_BASE') {
      // Twin Angular Fortified Sea Bastions jutting straight out of the water on Port flank!
      const baseSpec = zone === 1
        ? (idx === 0 ? { model: 'landmark_z1_gov_fortress.glb', scale: 2.25 }
          : idx === 1 ? { file: 'buildings_z1_human.glb', sub: 'B09_SeaBattery_Root', scale: 2.3 }
          : { model: 'ship_wg_warship.glb', scale: 0.95 })
        : zone === 2
          ? { minor: 'torii_gate' }
          : zone === 3
            ? { file: 'buildings_z3_cursed.glb', sub: 'B22_CadrylaObelisk_Root', scale: 2.4 }
            : { file: 'buildings_z4_captain.glb', sub: 'B30_EchoLighthouse_Root', scale: 2.2 };

      if (baseSpec.minor) {
        slot.add(this._buildMinorSeaFeature(baseSpec.minor, zone));
      } else {
        const mount = (obj) => {
          if (slot.userData.modeTag !== tag) return;
          obj.scale.setScalar(baseSpec.scale);
          obj.rotation.y = baseSpec.model === 'ship_wg_warship.glb' ? 0 : Math.PI * 0.5;
          obj.position.y = baseSpec.model === 'ship_wg_warship.glb' ? 0.15 : (baseSpec.model ? -1.0 : 0.8);
          if (!baseSpec.model) {
            const plinth = new THREE.Mesh(
              new THREE.BoxGeometry(6.5, 4.2, 6.5),
              new THREE.MeshStandardMaterial({ color: zone === 1 ? 0xd2d6dc : 0x38404c, roughness: 0.88, flatShading: true })
            );
            plinth.position.y = -2.0;
            obj.add(plinth);
          }
          if (zone === 1 && baseSpec.model !== 'ship_wg_warship.glb') {
            const bp = new THREE.Group();
            bp.position.set(0, 4.8, 0);
            const cone = new THREE.Mesh(
              new THREE.ConeGeometry(2.2, 22, 10, 1, true),
              new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
            );
            cone.rotation.z = Math.PI * 0.5;
            cone.position.set(11, 0, 0);
            bp.add(cone);
            obj.add(bp);
            slot.userData.beamPivot = bp;
          }
          slot.add(obj);
        };
        if (baseSpec.model) loadModel(baseSpec.model).then(mount).catch(() => {});
        else loadSubModel(baseSpec.file, baseSpec.sub).then(mount).catch(() => {});
      }
    }
  }

  _updatePassageEnsembles(dt, t, frozen, dir, region, passage, waveAmp, daylight) {
    const pid = passage.id;
    const wantIslets = pid === 'ISLAND_ARCHIPELAGO';
    const wantChannel = pid === 'HARBOR_CHANNEL' || pid === 'GOV_SEA_BASE';

    // Bilateral Small Island Archipelago stream
    for (const isl of this.archipelagoSlots) {
      let wrapped = false;
      if (!frozen) {
        isl.userData.z += dt * 8.4 * dir;
        if (dir > 0 && isl.userData.z > 145) { isl.userData.z -= 64 * this.archipelagoSlots.length; wrapped = true; }
        if (dir < 0 && isl.userData.z < -245) { isl.userData.z += 64 * this.archipelagoSlots.length; wrapped = true; }
      }
      if (wrapped || this._forcePassageSync) {
        isl.visible = wantIslets;
      }
      if (isl.visible) {
        if (isl.userData.builtZone !== region.zone) this._populateIsletTopper(isl, region.zone);
        isl.position.set(isl.userData.side * isl.userData.distX, 0, isl.userData.z);
        if (isl.userData.collar && !frozen) {
          isl.userData.collar.scale.setScalar(0.94 + Math.sin(this.waveClock * 1.9 + isl.userData.idx) * 0.11);
        }
      }
    }

    // Flanking Port-Side Harbor & Gov Sea Bastion stream
    this.portChannelSlots.forEach((slot, idx) => {
      let wrapped = false;
      if (!frozen) {
        slot.userData.z += dt * 8.4 * dir;
        if (dir > 0 && slot.userData.z > 130) { slot.userData.z -= 110 * this.portChannelSlots.length; wrapped = true; }
        if (dir < 0 && slot.userData.z < -230) { slot.userData.z += 110 * this.portChannelSlots.length; wrapped = true; }
      }
      if (wrapped || this._forcePassageSync) {
        slot.visible = wantChannel;
        if (wantChannel) this._populatePortChannelSlot(slot, pid, region.zone, idx);
      }
      if (slot.visible) {
        if (slot.userData.modeTag !== `${pid}_${region.zone}`) {
          this._populatePortChannelSlot(slot, pid, region.zone, idx);
        }
        slot.position.set(slot.userData.distX, 0, slot.userData.z);
        if (slot.userData.beamPivot && !frozen) {
          slot.userData.beamPivot.rotation.y += dt * 0.85;
          slot.userData.beamPivot.visible = daylight < 0.78 || region.subStretch === '1C';
        }
      }
    });
  }

  _updateInteractiveFX(dt, t, frozen, waveAmp) {
    if (this.ripples) {
      for (const r of this.ripples) {
        if (!r.visible) continue;
        r.userData.life -= dt * 0.65;
        if (r.userData.life <= 0) {
          r.visible = false;
          continue;
        }
        const p = 1.0 - r.userData.life;
        r.scale.setScalar(0.4 + p * 6.8);
        r.position.y = this.getWaveHeight(r.position.x, r.position.z, waveAmp) + 0.18;
        r.material.opacity = r.userData.life * (r.userData.bio ? 0.85 : 0.58);
      }
    }
    if (this.crumbPuffs) {
      for (const c of this.crumbPuffs) {
        if (!c.visible) continue;
        c.userData.life -= dt;
        if (c.userData.life <= 0) {
          c.visible = false;
          continue;
        }
        if (!frozen) {
          c.userData.vy -= dt * 5.2;
          c.position.x += c.userData.vx * dt;
          c.position.y += c.userData.vy * dt;
          c.position.z += c.userData.vz * dt;
        }
        if (c.position.y < 0.1) c.visible = false;
      }
    }
  }

  /* ── ACTS II–IV LIVE 3D WORLD LAYERS (Reverse Pursuer -> Erased Sea -> The End -> Sunken Kingdom) ── */

  _buildEndgameWorlds() {
    this.endgameGroup = new THREE.Group();
    this.endgameGroup.name = 'Endgame_Acts_II_to_IV_Group';
    this.group.add(this.endgameGroup);

    // 1. Stalking Admiral Flagship ("The Peacekeeper") + Horizon Signal Flares (Reverse Circle & Erased Sea)
    this.pursuerGroup = new THREE.Group();
    this.pursuerGroup.visible = false;
    loadModel('ship_peacekeeper_flagship.glb').then((m) => {
      m.scale.setScalar(1.08);
      m.rotation.y = 0; // Sails forward (-Z) astern of Carybrl!
      this.pursuerGroup.add(m);
    }).catch(() => {});
    this.pursuerFlare = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.95, 1),
      new THREE.MeshBasicMaterial({ color: 0xff4433, fog: false })
    );
    this.pursuerFlare.position.set(0, 12, 0);
    this.pursuerGroup.add(this.pursuerFlare);
    this.endgameGroup.add(this.pursuerGroup);

    // 2. Act III Erased Sea Drifting Explorer Wrecks (3 gliding lanes across ink-black sea)
    this.erasedWrecksGroup = new THREE.Group();
    this.erasedWrecksGroup.visible = false;
    this.erasedWreckSlots = [];
    for (let i = 0; i < 3; i++) {
      const slot = new THREE.Group();
      const side = i % 2 === 0 ? 1 : -1;
      slot.userData = { side, distX: 28 + i * 9, z: -210 + i * 115, ph: i * 1.7 };
      loadModel('landmark_erased_wrecks.glb').then((m) => {
        m.scale.setScalar(1.45);
        m.rotation.y = side * 0.55;
        slot.add(m);
      }).catch(() => {});
      this.erasedWrecksGroup.add(slot);
      this.erasedWreckSlots.push(slot);
    }
    this.endgameGroup.add(this.erasedWrecksGroup);

    // 3. Act III -> IV Colossal Fortress "The End" + Sweeping Volumetric Searchlights!
    this.endFortressGroup = new THREE.Group();
    this.endFortressGroup.visible = false;
    loadModel('landmark_the_end_fortress.glb').then((m) => {
      m.scale.setScalar(2.45);
      this.endFortressGroup.add(m);
    }).catch(() => {});
    const beamGeo = new THREE.ConeGeometry(2.6, 52, 10, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xeef8ff, transparent: true, opacity: 0.16,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.endBeamL = new THREE.Mesh(beamGeo, beamMat);
    this.endBeamL.position.set(-28, 28, 16);
    this.endBeamL.rotation.set(1.05, 0.2, 0.15);
    this.endBeamR = new THREE.Mesh(beamGeo, beamMat);
    this.endBeamR.position.set( 28, 28, 16);
    this.endBeamR.rotation.set(1.05, -0.2, -0.15);
    this.endFortressGroup.add(this.endBeamL, this.endBeamR);
    this.endgameGroup.add(this.endFortressGroup);

    // 4. Act IV Hidden Water: Glowing Submerged Gate + Moving Lantern Island "The Pale Drift"
    this.hiddenGateGroup = new THREE.Group();
    this.hiddenGateGroup.visible = false;
    loadModel('landmark_underwater_gate.glb').then((m) => {
      m.scale.setScalar(1.9);
      m.position.y = -13.5;
      this.hiddenGateGroup.add(m);
    }).catch(() => {});
    this.endgameGroup.add(this.hiddenGateGroup);

    this.paleDriftGroup = new THREE.Group();
    this.paleDriftGroup.visible = false;
    loadModel('landmark_pale_drift_island.glb').then((m) => {
      m.scale.setScalar(1.85);
      this.paleDriftGroup.add(m);
    }).catch(() => {});
    this.endgameGroup.add(this.paleDriftGroup);

    // 5. Act IV Sunken Kingdom: Liquid-Glass Ocean Ceiling Dome + Bioluminescent Snow/Bubbles + Gliding Warrior Citadels!
    this.sunkenGroup = new THREE.Group();
    this.sunkenGroup.visible = false;

    const ceilDome = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 420, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x0b5878, transparent: true, opacity: 0.44, side: THREE.DoubleSide, fog: true })
    );
    ceilDome.rotation.x = Math.PI * 0.5;
    ceilDome.position.y = 48;
    this.sunkenGroup.add(ceilDome);

    const bCount = 260;
    const bPos = new Float32Array(bCount * 3);
    for (let i = 0; i < bCount; i++) {
      bPos[i * 3] = (Math.random() - 0.5) * 110;
      bPos[i * 3 + 1] = 1.0 + Math.random() * 44;
      bPos[i * 3 + 2] = (Math.random() - 0.5) * 110;
    }
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    this.sunkenSnowMat = new THREE.PointsMaterial({
      color: 0x72f6ff, size: 0.42, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.sunkenSnow = new THREE.Points(bGeo, this.sunkenSnowMat);
    this.sunkenGroup.add(this.sunkenSnow);

    this.sunkenCitadelSlots = [];
    for (let i = 0; i < 4; i++) {
      const slot = new THREE.Group();
      const side = i % 2 === 0 ? 1 : -1;
      slot.userData = { side, distX: 44 + (i % 2) * 10, z: -240 + i * 110 };
      loadModel('landmark_sunken_citadel.glb').then((m) => {
        m.scale.setScalar(2.05);
        m.rotation.y = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        slot.add(m);
      }).catch(() => {});
      this.sunkenGroup.add(slot);
      this.sunkenCitadelSlots.push(slot);
    }
    this.endgameGroup.add(this.sunkenGroup);
  }

  _updateEndgameWorlds(dt, t, frozen, dir, state, region, waveAmp) {
    const day = state.day || 0;

    // 1. Peacekeeper Pursuer & Flares (Reverse Circle Days 5.2..12.0 & Erased Sea Days 12.0..15.8)
    const showPursuer = (region.reverse && day >= 5.2) || (region.id === 'erased' && day < 15.8);
    this.pursuerGroup.visible = showPursuer;
    if (showPursuer) {
      const px = region.reverse ? -36 + Math.sin(t * 0.14) * 6 : -26 + Math.sin(t * 0.12) * 5;
      const pz = region.reverse ? 88 : 66;
      const py = this.getWaveHeight(px, pz, waveAmp);
      this.pursuerGroup.position.set(px, py + 0.15, pz);
      this.pursuerGroup.rotation.z = Math.sin(this.waveClock * 0.9) * 0.04;
      const flareCycle = (t * 0.16) % 1.0;
      this.pursuerFlare.visible = flareCycle < 0.45;
      if (this.pursuerFlare.visible) {
        const fp = flareCycle / 0.45;
        this.pursuerFlare.material.color.setHex(region.id === 'erased' ? 0xf8fafc : 0xef4444);
        this.pursuerFlare.position.set(0, 8 + Math.sin(fp * Math.PI) * 32, 0);
        this.pursuerFlare.scale.setScalar(0.65 + (1 - fp) * 0.9);
      }
    }

    // 2. Erased Sea Drifting Wrecks (Days 12.0..15.9)
    const showWrecks = region.id === 'erased';
    this.erasedWrecksGroup.visible = showWrecks;
    if (showWrecks) {
      for (const s of this.erasedWreckSlots) {
        if (!frozen) {
          s.userData.z += dt * 7.2;
          if (s.userData.z > 135) s.userData.z -= 115 * this.erasedWreckSlots.length;
        }
        const wx = s.userData.side * s.userData.distX;
        s.position.set(wx, this.getWaveHeight(wx, s.userData.z, waveAmp) - 0.15, s.userData.z);
        s.rotation.z = Math.sin(this.waveClock * 0.8 + s.userData.ph) * 0.05;
      }
    }

    // 3. The End Fortress looming ahead (Days 14.0..16.0) then receding smoking astern (Days 16.0..17.9)
    const approachingEnd = day >= 14.0 && day < 16.0;
    const leavingEnd = day >= 16.0 && day < 17.9;
    this.endFortressGroup.visible = approachingEnd || leavingEnd;
    if (this.endFortressGroup.visible) {
      if (approachingEnd) {
        const frac = (day - 14.0) / 2.0; // 0 -> 1
        this.endFortressGroup.position.set(0, -0.5, -245 + frac * 145);
        this.endFortressGroup.rotation.y = 0;
      } else {
        const frac = (day - 16.0) / 1.9;
        this.endFortressGroup.position.set(0, -0.5, 95 + frac * 155);
        this.endFortressGroup.rotation.y = Math.PI;
      }
      if (!frozen) {
        this.endBeamL.rotation.y = 0.2 + Math.sin(t * 0.72) * 0.65;
        this.endBeamR.rotation.y = -0.2 - Math.sin(t * 0.72 + 1.1) * 0.65;
      }
    }

    // 4. Hidden Water Submerged Gate (Days 18.0..20.6) & Moving Island Pale Drift (Days 19.2..20.45)
    this.hiddenGateGroup.visible = region.id === 'hidden_water' && day >= 18.0;
    if (this.hiddenGateGroup.visible) {
      this.hiddenGateGroup.position.set(0, 0, -45 + Math.sin(t * 0.22) * 8);
    }
    this.paleDriftGroup.visible = region.id === 'hidden_water' && day >= 19.15 && day <= 20.45;
    if (this.paleDriftGroup.visible) {
      const pdFrac = (day - 19.15) / 1.3;
      this.paleDriftGroup.position.set(38 - Math.sin(pdFrac * Math.PI) * 14, -0.3, -120 + pdFrac * 220);
    }

    // 5. Sunken Kingdom Underwater World (Days 20.6..25.0)
    const isSub = !!region.submerged;
    this.sunkenGroup.visible = isSub;
    if (isSub) {
      if (!frozen) {
        const sp = this.sunkenSnow.geometry.attributes.position;
        for (let i = 0; i < sp.count; i++) {
          let y = sp.getY(i) + (i % 2 === 0 ? dt * 1.45 : -dt * 0.85);
          if (y > 45) y = 1.0;
          if (y < 1.0) y = 45;
          sp.setY(i, y);
        }
        sp.needsUpdate = true;
      }
      for (const s of this.sunkenCitadelSlots) {
        if (!frozen) {
          s.userData.z += dt * 7.6;
          if (s.userData.z > 150) s.userData.z -= 110 * this.sunkenCitadelSlots.length;
        }
        s.position.set(s.userData.side * s.userData.distX, -1.0, s.userData.z);
      }
    }
  }
}
