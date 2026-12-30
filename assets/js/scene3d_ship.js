/**
 * scene3d_ship.js — Real-Time 3D Interactive Carybrl Ship, 4 Camera Views,
 * Pendulum Lantern Physics, 5 Raycast-Clickable Cabin Relics & Articulated Characters.
 *
 * Uses our custom Blender 4.2.9 LTS .glb assets snapped cleanly to named Anchor_* empties:
 *   - View 1: Inside Cabin (3-bay open stern window onto live 3D ocean, swinging ceiling lanterns,
 *             dynamic flickering PointLights, 5 clickable relics, living grey-beanie Captain!)
 *   - View 2: Bow Deck (CARYBRL plaque, bowsprit, capstan, coiled rope, Vice Captain at rail)
 *   - View 3: Stern Deck (rotating 8-spoke Helm Wheel, twin swinging davit lanterns, foaming wake & gulls)
 *   - View 4: Full 3-Masted Carybrl (billowing patched sails, swapping Zone 1C disguise pennant, glowing stern)
 */

import { THREE, loadModel, loadSubModel, findNode } from './model_loader.js';

const VINYL_COLORS = [0xd97706, 0x64748b, 0x0d9488, 0x3b82f6, 0xd946ef]; // idx 4 = MSpot Sea Vault magenta!

function yawToDir(dx, dz) {
  return Math.atan2(-dx, -dz);
}

function lerpAngle(cur, target, alpha) {
  let diff = ((target - cur + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return cur + diff * alpha;
}

const CAPTAIN_STATIONS = [
  { id: 'desk',       x:  1.15, z: -0.68, lookX:  0.68, lookZ:  0.78 }, // Leaning near Diary & Compass desk
  { id: 'window',     x: -0.05, z: -1.62, lookX: -0.05, lookZ: -4.20 }, // Gazing out the 3-bay stern glass
  { id: 'map',        x: -1.35, z: -0.70, lookX: -2.46, lookZ: -0.70 }, // Studying the pinned Wall Chart & Day Log!
  { id: 'gramophone', x: -0.18, z: -1.22, lookX:  0.56, lookZ: -1.38 }, // Listening beside spinning Gramophone crate
  { id: 'orbs',       x:  1.38, z: -0.78, lookX:  2.18, lookZ: -0.92 }, // Reflecting by the glowing Magic Orbs shelf
];

const VC_BOW_STATIONS = [
  { x: -1.15, z: -2.75, lookX: -1.6, lookZ: -9.0 }, // Classic Port Bow Watch
  { x: -0.32, z: -3.28, lookX:  0.0, lookZ: -10.5 }, // Bowsprit Forward Lookout
  { x:  0.62, z: -2.85, lookX:  6.0, lookZ: -5.5 }, // Starboard Coastline Gaze
  { x: -1.28, z: -1.92, lookX: -5.0, lookZ: -4.5 }, // Quiet Mid-Rail Vigil
];

export class Scene3DShip {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'Carybrl_Master_Root';
    scene.add(this.root);

    // 4 dedicated view rigs toggled cleanly by active_view (only active rig renders -> 60 FPS!)
    this.cabinRig = new THREE.Group();
    this.bowRig = new THREE.Group();
    this.sternRig = new THREE.Group();
    this.shipFullRig = new THREE.Group();

    // Stern rig rotated PI so aft balustrade faces +Z (straight down the foaming wake & seagulls!)
    this.sternRig.rotation.y = Math.PI;

    this.root.add(this.cabinRig, this.bowRig, this.sternRig, this.shipFullRig);

    // Dynamic physics states
    this.roll = 0;
    this.pitch = 0;
    this.heave = 0;
    this.lanternAngle = 0;
    this.lanternVel = 0;
    this.hourglassTip = 0;     // 0 = upright, 1 = tipped 90 deg (Stasis)
    this.compassAngle = 0;
    this.hoveredRelicId = null;

    // Autonomous Living Crew State Machines + Randomized Wind Gusts
    this._capAI = { idx: 0, timer: 14, walking: false, walkPhase: 0, yaw: yawToDir(-0.47, 1.46) };
    this._vcAI  = { idx: 0, timer: 18, walking: false, walkPhase: 0, yaw: 0.0 };
    this._fishAI = { tugTimer: 5.5, tugActive: 0, glanceTimer: 9.0, glanceAmt: 0 };
    this._menderAI = { targetZ: -1.15, timer: 20, walkPhase: 0 };
    this._sidePace = { rZ: -0.8, rTgt: 1.4, rTimer: 12, mZ: 1.6, mTgt: -0.6, mTimer: 16 };
    this._gust = { timer: 14, value: 0, target: 0 };

    // Dedicated View 4 warm sunset ocean-bounce fill light (keeps oak hull planks & cannons crisp at dusk!)
    this.sideHullFill = new THREE.DirectionalLight(0xffcb8c, 1.45);
    this.sideHullFill.position.set(28, 9, 10);
    this.sideHullFill.visible = false;
    this.root.add(this.sideHullFill);

    // Interactive raycast targets across ALL 4 Views (Zero HUD!)
    this.interactables = []; // View 1 Cabin relics (backward-compatible alias -> viewInteractables[1])
    this.viewInteractables = { 1: this.interactables, 2: [], 3: [], 4: [] };
    this.relicNodes = {};
    this.pivots = {};
    this.cabinLights = [];
    this.bowLights = [];
    this.sternLights = [];
    this._mugSteamPuffs = [];
    this.dustMotes = null;
    this.cabinRainStreaks = null;
    this.ready = false;

    // Tactile Deck Micro-Interaction States (Views 1–4)
    this.cabinDimMode = false;
    this.spyglassActive = false;
    this._spyglassBlend = 0;
    this.sideZoom = 1.0;        // 0.56 (Close Crew Shot) .. 1.55 (Wide Panorama)
    this._sideZoomTarget = 1.0;
    this._bellAngle = 0;
    this._bellVel = 0;
    this._capstanRot = 0;
    this._capstanTarget = 0;
    this._wheelNudge = 0;
    this._heelNudge = 0;
    this._flagDip = 0;
    this._fishLeap = 0;         // 0..1 leaping silver fish arc into Anchor_FishBucket!
    this._vcScanTimer = 0;      // Vice Captain raises hand/spyglass scanning horizon
    this._mugSteamTimer = 0;
    this._bowLanternBoost = 0;
    this._sternLanternBoost = 0;

    this._raycaster = new THREE.Raycaster();
    this._mouseNdc = new THREE.Vector2();
    this._seaPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._seaHit = new THREE.Vector3();
    this._camTargetVec = new THREE.Vector3();
    this._camWorldPos = new THREE.Vector3();
    this._camLookWorld = new THREE.Vector3();

    this.coreReadyPromise = this._initAssets();
  }

  async _initAssets() {
    this._buildCabinLightsAndDust();

    // Load View 1 Cabin + 6 Relics (including Cursed Staff!) + Captain first so startup is blazing fast!
    const [cabinModel, diary, compass, hourglass, gramophone, orbs, lantern, captain, cursedStaff] = await Promise.all([
      loadModel('carybrl_cabin_interior.glb'),
      loadModel('relic_cursed_diary.glb'),
      loadModel('relic_special_compass.glb'),
      loadModel('relic_thread_of_time.glb'),
      loadModel('relic_gramophone.glb'),
      loadModel('relic_magic_orbs.glb'),
      loadModel('prop_brass_lantern.glb'),
      loadModel('char_captain.glb'),
      loadModel('relic_cursed_staff.glb'),
    ]);

    this.cabinRig.add(cabinModel);
    this.pivots.cabinLanternL = findNode(cabinModel, 'Lantern_Ceiling_L');
    this.pivots.cabinLanternR = findNode(cabinModel, 'Lantern_Ceiling_R');

    // Attach dynamic flickering PointLights right inside the swinging ceiling lanterns!
    for (const [node, intensity, dist] of [
      [this.pivots.cabinLanternL, 4.2, 10],
      [this.pivots.cabinLanternR, 3.6, 10],
    ]) {
      if (node) {
        const pl = new THREE.PointLight(0xffcb78, intensity, dist, 1.4);
        pl.position.set(0, -0.42, 0);
        node.add(pl);
        this.cabinLights.push(pl);
      }
    }

    // Snap all 5 interactive relics + desk lantern onto exact Blender Anchor_* empties!
    this._mountRelic(cabinModel, 'Anchor_Diary', diary, 'diary', [0.55, 0.28, 0.55]);
    this._mountRelic(cabinModel, 'Anchor_Compass', compass, 'compass', [0.34, 0.25, 0.34]);
    this._mountRelic(cabinModel, 'Anchor_Hourglass', hourglass, 'thread_of_time', [0.32, 0.48, 0.32]);
    this._mountRelic(cabinModel, 'Anchor_Gramophone', gramophone, 'record_player', [0.72, 0.85, 0.72]);
    this._mountRelic(cabinModel, 'Anchor_OrbShelf', orbs, 'orb_shelf', [0.95, 0.45, 0.42]);

    // Scale orbs nicely along the right-wall shelf (local X -> shelf length along Z!)
    orbs.rotation.y = Math.PI * 0.5;
    orbs.scale.set(1.18, 1.18, 1.18);

    const aDeskLant = findNode(cabinModel, 'Anchor_DeskLantern');
    if (aDeskLant) {
      aDeskLant.add(lantern);
      const dpl = new THREE.PointLight(0xffd284, 3.2, 7.5, 1.5);
      dpl.position.set(0, 0.25, 0);
      lantern.add(dpl);
      this.cabinLights.push(dpl);
      // Clickable Desk Lantern -> toggles Bright Study Warmth vs Dim Night-Watch Ember!
      this._registerHit(1, aDeskLant, lantern, 'desk_lantern', [0.36, 0.42, 0.36], [0, 0.20, 0]);
    }

    // Clickable Steaming Ceramic Mug on Desk Corner!
    const aMug = findNode(cabinModel, 'Anchor_CabinMug');
    if (aMug) {
      this._registerHit(1, aMug, aMug, 'cabin_mug', [0.24, 0.24, 0.24], [0, 0.08, 0]);
      this._mugSteamPuffs = [];
      const sGeo = new THREE.DodecahedronGeometry(0.022, 0);
      for (let i = 0; i < 6; i++) {
        const sMat = new THREE.MeshBasicMaterial({ color: 0xfff6e4, transparent: true, opacity: 0.0, depthWrite: false });
        const sm = new THREE.Mesh(sGeo, sMat);
        sm.userData = { ph: i / 6 };
        aMug.add(sm);
        this._mugSteamPuffs.push(sm);
      }
    }

    // Cache internal relic animation pivots
    this.pivots.compassNeedle = findNode(compass, 'Needle_Pivot');
    this.pivots.hourglassPivot = findNode(hourglass, 'Hourglass_Pivot');
    this.pivots.sandStream = findNode(hourglass, 'Sand_Stream');
    this.pivots.vinylPlatter = findNode(gramophone, 'Vinyl_Platter');
    this.pivots.vinylLabel = findNode(gramophone, 'Vinyl_Label');
    this.pivots.orbsGroup = orbs;

    // Articulated Low-Poly Captain inside Cabin (mounted directly in cabinModel for free autonomous 5-station walks!)
    cabinModel.add(captain);
    captain.position.set(CAPTAIN_STATIONS[0].x, 0.0, CAPTAIN_STATIONS[0].z);
    captain.rotation.y = this._capAI.yaw;
    this.pivots.captainRoot = captain;
    this.pivots.captainBasePos = captain.position.clone();
    this.pivots.captainTorso = findNode(captain, 'Torso');
    this.pivots.captainHead = findNode(captain, 'Head');
    this.pivots.captainArmL = findNode(captain, 'Arm_L');
    this.pivots.captainArmR = findNode(captain, 'Arm_R');
    this.pivots.captainForeL = findNode(captain, 'Forearm_L');
    this.pivots.captainForeR = findNode(captain, 'Forearm_R');
    this.pivots.captainLegL = findNode(captain, 'Leg_L');
    this.pivots.captainLegR = findNode(captain, 'Leg_R');
    // Clickable Captain -> smoothly shifts to next living Cabin activity!
    this._registerHit(1, captain, captain, 'captain', [0.58, 1.85, 0.58], [0, 0.92, 0]);

    // Mount Diegetic Nailed Parchment Voyage Day Poster ('DAY 1 / 25') + Clickable Maritime Wall Map + Cursed Staff!
    this._initDayPoster(cabinModel);
    this._initWallMap(cabinModel);
    this._mountCursedStaff(cabinModel, cursedStaff);

    this.ready = true;

    // Load Views 2, 3, 4 & Vice Captain in parallel right behind Cabin!
    this.decksReadyPromise = Promise.all([
      loadModel('carybrl_bow_deck.glb'),
      loadModel('carybrl_stern_deck.glb'),
      loadModel('carybrl_ship_full.glb'),
      loadModel('char_vice_captain_human.glb'),
      loadModel('char_vice_captain_thalori.glb'),
    ]).then(([bow, stern, fullShip, vcHuman, vcThalori]) => {
      // View 2: Bow Deck + Vice Captain mounted directly on foredeck for autonomous 4-station lookout walks!
      this.bowRig.add(bow);
      const vcWrap = new THREE.Group();
      vcWrap.position.set(VC_BOW_STATIONS[0].x, 0.0, VC_BOW_STATIONS[0].z);
      vcWrap.add(vcHuman);
      vcWrap.add(vcThalori);
      vcThalori.visible = false;
      bow.add(vcWrap);
      this.pivots.vcWrap = vcWrap;
      this.pivots.vcHuman = vcHuman;
      this.pivots.vcThalori = vcThalori;
      this.pivots.vcHumanHead = findNode(vcHuman, 'Head');
      this.pivots.vcHumanTorso = findNode(vcHuman, 'Torso');
      this.pivots.vcHumanLegL = findNode(vcHuman, 'Leg_L');
      this.pivots.vcHumanLegR = findNode(vcHuman, 'Leg_L') ? findNode(vcHuman, 'Leg_R') : null;
      this.pivots.vcHumanArmL = findNode(vcHuman, 'Arm_L');
      this.pivots.vcHumanArmR = findNode(vcHuman, 'Arm_R');
      this.pivots.vcHumanForeL = findNode(vcHuman, 'Forearm_L');
      this.pivots.vcHumanForeR = findNode(vcHuman, 'Forearm_R');
      this._registerHit(2, vcWrap, vcWrap, 'bow_vc', [0.58, 1.88, 0.58], [0, 0.94, 0]);

      // View 2 Living Interactive Props: Ship's Bell, Warm Bow Lanterns, Spyglass Rack, Capstan & Fish Bucket!
      this.pivots.bowBell = findNode(bow, 'Bow_Bell_Pivot');
      if (this.pivots.bowBell) this._registerHit(2, this.pivots.bowBell, this.pivots.bowBell, 'bow_bell', [0.52, 0.72, 0.52], [0, -0.22, 0]);
      this.pivots.bowLanternL = findNode(bow, 'Bow_Lantern_L');
      this.pivots.bowLanternR = findNode(bow, 'Bow_Lantern_R');
      for (const [node, lid] of [[this.pivots.bowLanternL, 'bow_lantern_l'], [this.pivots.bowLanternR, 'bow_lantern_r']]) {
        if (node) {
          const bl = new THREE.PointLight(0xffcb78, 3.4, 9.5, 1.45);
          bl.position.set(0, -0.34, 0);
          node.add(bl);
          this.bowLights.push(bl);
          this._registerHit(2, node, node, lid, [0.46, 0.62, 0.46], [0, -0.25, 0]);
        }
      }
      const aBowSG = findNode(bow, 'Anchor_BowSpyglass');
      if (aBowSG) this._registerHit(2, aBowSG, aBowSG, 'bow_spyglass', [0.55, 0.45, 0.55], [0, 0.08, 0]);
      this.pivots.bowCapstan = findNode(bow, 'Capstan');
      if (this.pivots.bowCapstan) this._registerHit(2, this.pivots.bowCapstan, this.pivots.bowCapstan, 'bow_capstan', [0.76, 0.96, 0.76], [0, 0.48, 0]);
      const aBucket = findNode(bow, 'Anchor_FishBucket');
      if (aBucket) {
        this._registerHit(2, aBucket, aBucket, 'bow_fishing', [0.65, 0.75, 0.65], [0, 0.28, 0]);
        // Sculpted gleaming silver fish that leaps cleanly into Anchor_FishBucket when player tugs line!
        const fish = new THREE.Group();
        const fMat = new THREE.MeshStandardMaterial({ color: 0xcfe8f4, roughness: 0.25, metalness: 0.65, flatShading: true });
        const fBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), fMat);
        fBody.scale.set(0.45, 0.65, 1.75);
        const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 4), fMat);
        fTail.rotation.x = Math.PI * 0.5;
        fTail.position.z = -0.22;
        fish.add(fBody, fTail);
        fish.visible = false;
        aBucket.add(fish);
        this.pivots.leapingFish = fish;
      }

      // View 3: Stern Deck + Rotating Helm Wheel + Twin Swinging Davit Lanterns + Flagstaff + Crumb Tin!
      this.sternRig.add(stern);
      this.pivots.helmWheel = findNode(stern, 'Helm_Wheel');
      if (this.pivots.helmWheel) this._registerHit(3, this.pivots.helmWheel, this.pivots.helmWheel, 'stern_wheel', [1.48, 1.48, 0.45], [0, 0, 0]);
      this.pivots.sternLanternL = findNode(stern, 'Stern_Lantern_L');
      this.pivots.sternLanternR = findNode(stern, 'Stern_Lantern_R');
      for (const [node, lid] of [[this.pivots.sternLanternL, 'stern_lantern_l'], [this.pivots.sternLanternR, 'stern_lantern_r']]) {
        if (node) {
          const sl = new THREE.PointLight(0xffcb72, 2.8, 9, 1.5);
          sl.position.set(0, -0.45, 0);
          node.add(sl);
          this.sternLights.push(sl);
          this._registerHit(3, node, node, lid, [0.55, 0.78, 0.55], [0, -0.35, 0]);
        }
      }
      this.pivots.sternFlag = findNode(stern, 'Stern_Flag_Pivot');
      this.pivots.sternFlagCloth = findNode(stern, 'Stern_FlagCloth');
      const flagBase = findNode(stern, 'Stern_Flag_Base');
      this.pivots.sternFlagBase = flagBase;
      if (flagBase) this._registerHit(3, flagBase, flagBase, 'stern_flag', [0.85, 2.1, 0.85], [0, 1.15, 0]);
      const aCrumb = findNode(stern, 'Anchor_CrumbTin');
      if (aCrumb) this._registerHit(3, aCrumb, aCrumb, 'stern_crumbs', [0.62, 0.48, 0.52], [0, 0.14, 0]);
      const aSComp = findNode(stern, 'Anchor_SternCompass');
      if (aSComp) this._registerHit(3, aSComp, findNode(stern, 'BinnCompass_Body') || aSComp, 'stern_compass', [0.46, 0.36, 0.46], [0, 0.05, 0]);

      // View 4: Full 3-Masted Carybrl Ship + Clickable Sails & Glowing Stern Cabin Windows!
      this.shipFullRig.add(fullShip);
      this.pivots.sailFore = findNode(fullShip, 'Sail_Fore');
      this.pivots.sailMain = findNode(fullShip, 'Sail_Main');
      this.pivots.sailMizzen = findNode(fullShip, 'Sail_Mizzen');
      this.pivots.flagPennant = findNode(fullShip, 'Flag_Pennant');
      this.pivots.flagCloth = findNode(fullShip, 'Flag_Cloth');
      // Clickable Sails volume & Glowing Stern Gallery Windows in View 4!
      this._registerHit(4, fullShip, fullShip, 'side_sails', [5.8, 8.8, 12.2], [0, 7.6, 0.2]);
      this._registerHit(4, fullShip, fullShip, 'side_cabin_windows', [4.2, 2.4, 2.4], [0, 1.9, 6.8]);

      // Populate Revolving Mortal Crew & Deck Silhouettes on View 2 (Bow) & View 4 (Side Profile)!
      this._initRevolvingDeckCrew();
    }).catch((err) => console.warn('[Scene3DShip] Deck load warning:', err));
  }

  async _initRevolvingDeckCrew() {
    try {
      const [
        bowRunaway, bowNetMender,
        sternMender, sternCap,
        sideCap, sideVc, sideVcThalori, sideRunaway, sideNetMender, sideLanternHand
      ] = await Promise.all([
        loadSubModel('npc_crew_deckhands.glb', 'Crew_Runaway_Root'),
        loadSubModel('npc_crew_deckhands.glb', 'Crew_NetMender_Root'),
        loadSubModel('npc_crew_deckhands.glb', 'Crew_NetMender_Root'),
        loadModel('char_captain.glb'),
        loadModel('char_captain.glb'),
        loadModel('char_vice_captain_human.glb'),
        loadModel('char_vice_captain_thalori.glb'),
        loadSubModel('npc_crew_deckhands.glb', 'Crew_Runaway_Root'),
        loadSubModel('npc_crew_deckhands.glb', 'Crew_NetMender_Root'),
        loadModel('char_sailor_npc.glb'),
      ]);

      // View 2 (Bow Deck): Young Runaway ({{crew0}}) fishing starboard rail (Days 0.32 -> 1.58)!
      bowRunaway.position.set(1.42, 0.0, -2.55);
      bowRunaway.rotation.y = -0.78;
      this.bowRig.add(bowRunaway);
      this.pivots.bowRunaway = bowRunaway;
      this.pivots.bowRunawayRod = findNode(bowRunaway, 'Fishing_Rod_Pivot');
      this.pivots.bowRunawayHead = findNode(bowRunaway, 'Head');
      this.pivots.bowRunawayArmL = findNode(bowRunaway, 'Arm_L');
      this.pivots.bowRunawayArmR = findNode(bowRunaway, 'Arm_R');
      this.pivots.bowRunawayForeL = findNode(bowRunaway, 'Forearm_L');
      this.pivots.bowRunawayForeR = findNode(bowRunaway, 'Forearm_R');
      this._registerHit(2, bowRunaway, bowRunaway, 'bow_fishing', [0.75, 1.75, 0.95], [0, 0.92, -0.25]);

      // View 2 (Bow Deck): Older Net-Mender ({{crew1}}) aft-port watch (Days 0.78 -> 3.25)!
      bowNetMender.position.set(-1.62, 0.0, -1.15);
      bowNetMender.rotation.y = 0.55;
      this.bowRig.add(bowNetMender);
      this.pivots.bowNetMender = bowNetMender;

      // View 3 (Stern Deck): REAL ARTICULATED HELMSMAN gripping the spinning wheel!
      // Net-Mender takes watch in Z1–Z3; Captain takes the lonely helm himself in Zone 4!
      const helmWrap = new THREE.Group();
      helmWrap.position.set(0.60, 0.0, -0.14); // Right beside Helm Wheel rim (never blocks camera view of wake!)
      helmWrap.rotation.y = 0.72;              // Angled cleanly toward wheel spokes & aft wake horizon
      helmWrap.add(sternMender);
      helmWrap.add(sternCap);
      sternCap.visible = false;
      this.sternRig.add(helmWrap);
      this.pivots.sternHelmWrap = helmWrap;
      this.pivots.sternMender = sternMender;
      this.pivots.sternCap = sternCap;
      this.pivots.sternActors = [sternMender, sternCap].map((a) => ({
        root: a,
        torso: findNode(a, 'Torso'),
        head: findNode(a, 'Head'),
        armL: findNode(a, 'Arm_L'),
        armR: findNode(a, 'Arm_R'),
        foreL: findNode(a, 'Forearm_L'),
        foreR: findNode(a, 'Forearm_R'),
      }));

      // View 4 (Full Carybrl Side Profile): Captain at helm, Vice Captain at bow — BOTH facing forward (-Z)!
      sideCap.position.set(0.0, 2.34, 4.6);
      sideCap.rotation.y = 0.0;
      this.shipFullRig.add(sideCap);

      sideVc.position.set(-0.9, 1.98, -5.2);
      sideVc.rotation.y = 0.0;
      this.shipFullRig.add(sideVc);
      this.pivots.sideVcHuman = sideVc;

      sideVcThalori.position.set(-0.9, 1.98, -5.2);
      sideVcThalori.rotation.y = 0.0;
      sideVcThalori.visible = false;
      this.shipFullRig.add(sideVcThalori);
      this.pivots.sideVcThalori = sideVcThalori;

      sideRunaway.position.set(1.85, 1.52, -0.8);
      sideRunaway.rotation.y = -Math.PI * 0.5;
      this.shipFullRig.add(sideRunaway);
      this.pivots.sideRunaway = sideRunaway;
      this.pivots.sideRunawayRod = findNode(sideRunaway, 'Fishing_Rod_Pivot');

      sideNetMender.position.set(1.65, 1.52, 1.6);
      sideNetMender.rotation.y = -Math.PI * 0.35;
      this.shipFullRig.add(sideNetMender);
      this.pivots.sideNetMender = sideNetMender;

      sideLanternHand.position.set(-1.55, 1.52, 0.4);
      sideLanternHand.rotation.y = Math.PI * 0.4;
      this.shipFullRig.add(sideLanternHand);
      this.pivots.sideLanternHand = sideLanternHand;
    } catch (err) {
      console.warn('[Scene3DShip] Crew populate warning:', err);
    }
  }

  _initDayPoster(cabinModel) {
    const anchor = findNode(cabinModel, 'Anchor_DayPoster');
    if (!anchor || typeof document === 'undefined') return;
    const cvs = document.createElement('canvas');
    cvs.width = 512;
    cvs.height = 640;
    this._posterCanvas = cvs;
    this._posterCtx = cvs.getContext('2d');
    this._posterTex = new THREE.CanvasTexture(cvs);
    if ('colorSpace' in this._posterTex && THREE.SRGBColorSpace) {
      this._posterTex.colorSpace = THREE.SRGBColorSpace;
    }
    this._lastPosterKey = '';

    const geo = new THREE.PlaneGeometry(0.68, 0.86);
    const mat = new THREE.MeshStandardMaterial({
      map: this._posterTex,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    // Face cleanly into the Cabin interior (+Z local on Anchor_DayPoster after Blender export_yup!)
    mesh.position.set(0, 0, -0.002);
    mesh.rotation.y = Math.PI;
    anchor.add(mesh);
    // Allow clicking the nailed DAY 1/25 poster too to open the live Voyage Wall Map!
    const pHit = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.92, 0.16), new THREE.MeshBasicMaterial({ visible: false }));
    pHit.userData.relicId = 'wall_map';
    anchor.add(pHit);
    this.interactables.push({ id: 'wall_map', group: mesh, hitMesh: pHit });
    this._drawDayPoster(1, 'The Human Sea', 1);
  }

  /**
   * 6th Clickable Diegetic Relic: Aged Maritime Chart of Wanderyl pinned to the broad left Cabin wall!
   */
  _initWallMap(cabinModel) {
    if (typeof document === 'undefined') return;
    const cvs = document.createElement('canvas');
    cvs.width = 512;
    cvs.height = 384;
    this._wallMapCanvas = cvs;
    this._wallMapCtx = cvs.getContext('2d');
    this._wallMapTex = new THREE.CanvasTexture(cvs);
    if ('colorSpace' in this._wallMapTex && THREE.SRGBColorSpace) {
      this._wallMapTex.colorSpace = THREE.SRGBColorSpace;
    }
    this._lastWallMapKey = '';

    const mapGroup = new THREE.Group();
    mapGroup.name = 'Cabin_Wall_Map';
    // Framed cleanly on the left oak wall bay between Wall_Sconce_L (z=+0.35) and HullRib_L_2 (z=-1.15),
    // verified 100% inside both 16:9 and laptop Firefox camera frustums with zero clipping!
    mapGroup.position.set(-2.46, 1.50, -0.70);
    mapGroup.rotation.y = Math.PI * 0.5 - 0.08;

    // Aged parchment map sheet
    const sheetMat = new THREE.MeshStandardMaterial({
      map: this._wallMapTex,
      roughness: 0.90,
      metalness: 0.0,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.0,
    });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.56), sheetMat);
    sheet.userData.baseEmissive = new THREE.Color(0x000000);
    sheet.userData.baseEmissiveIntensity = 0.0;
    mapGroup.add(sheet);

    // Top & bottom thin dark-oak scroll dowels + 4 gleaming brass tack pins!
    const dowelMat = new THREE.MeshStandardMaterial({ color: 0x3b2212, roughness: 0.82, flatShading: true });
    for (const dy of [0.29, -0.29]) {
      const dowel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.70, 7), dowelMat);
      dowel.rotation.z = Math.PI * 0.5;
      dowel.position.set(0, dy, 0.014);
      mapGroup.add(dowel);
    }
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.35, metalness: 0.7, flatShading: true });
    for (const [px, py] of [[-0.29, 0.25], [0.29, 0.25], [-0.29, -0.25], [0.29, -0.25]]) {
      const pin = new THREE.Mesh(new THREE.IcosahedronGeometry(0.020, 0), pinMat);
      pin.position.set(px, py, 0.018);
      mapGroup.add(pin);
    }

    // Forgiving invisible click hit box
    const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.24), new THREE.MeshBasicMaterial({ visible: false }));
    hitMesh.userData.relicId = 'wall_map';
    mapGroup.add(hitMesh);

    cabinModel.add(mapGroup);
    this.interactables.push({ id: 'wall_map', group: mapGroup, hitMesh });
    this.relicNodes.wall_map = mapGroup;
    this._drawWallMapPreview(0.0);
  }

  /**
   * 7th Clickable Diegetic Relic: The Cursed Staff with Glowing Crimson Gem!
   * Stands leaning cleanly in the shadowed left stern corner beside the gallery window (100% visible
   * in both 16:9 and laptop Firefox viewports). Clicked to open System Vitals & Complete Engine Exit.
   */
  _mountCursedStaff(cabinModel, staffModel) {
    if (!staffModel) return;
    const wrap = new THREE.Group();
    wrap.name = 'Cabin_Cursed_Staff';
    wrap.position.set(-2.06, 0.0, -2.10);
    wrap.rotation.set(-0.05, 0.42, 0.08);
    wrap.add(staffModel);

    const gemPivot = findNode(staffModel, 'Staff_Crimson_Gem');
    this.pivots.staffGem = gemPivot;

    // Subtle glowing ruby-red ember light cast onto the dark oak corner planks!
    const gemLight = new THREE.PointLight(0xff2c40, 1.45, 4.0, 1.6);
    gemLight.position.set(0, 1.63, 0);
    staffModel.add(gemLight);
    this.pivots.staffLight = gemLight;

    staffModel.traverse((n) => {
      if (n.isMesh) {
        n.userData.relicId = 'cursed_staff';
        if (n.material && n.material.emissive) {
          if (n.name && n.name.includes('Staff_Gem')) {
            n.material.emissive.setHex(0xe8253a);
            n.material.emissiveIntensity = 2.4;
          }
          n.userData.baseEmissive = n.material.emissive.clone();
          n.userData.baseEmissiveIntensity = n.material.emissiveIntensity ?? 0.0;
        }
      }
    });

    // Generous invisible click target covering the whole staff & glowing gem crown
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 1.88, 0.46),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.set(0, 0.94, 0);
    hitMesh.userData.relicId = 'cursed_staff';
    wrap.add(hitMesh);

    cabinModel.add(wrap);
    this.interactables.push({ id: 'cursed_staff', group: wrap, hitMesh });
    this.relicNodes.cursed_staff = wrap;
  }

  _drawWallMapPreview(day) {
    const ctx = this._wallMapCtx;
    if (!ctx) return;
    const W = 512, H = 384;
    const d = Math.max(0, day || 0);

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#ecdcba');
    bg.addColorStop(0.5, '#e2cb9c');
    bg.addColorStop(1, '#cfa974');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(72, 44, 20, 0.78)';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, W - 32, H - 32);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    const cx = W * 0.5, cy = H * 0.54;

    if (d < 4.0) {
      // OPTION A PHASE 1 (Days 0..3.99): Linear Mariner's Strip Chart (ZERO Day-4 Circle Spoiler!)
      const x0 = 56, x1 = W - 56;
      const frac = d % 1.0;
      const sx = x0 + Math.max(0.04, frac) * (x1 - x0);
      // Hand-inked sailed coastline on bottom edge + blank uncharted parchment ahead!
      ctx.fillStyle = 'rgba(182, 152, 102, 0.78)';
      ctx.strokeStyle = 'rgba(66, 40, 18, 0.78)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x0, cy + 88);
      ctx.lineTo(x0, cy + 28);
      ctx.quadraticCurveTo((x0 + sx) * 0.5, cy + 12, sx, cy + 32);
      ctx.lineTo(sx, cy + 88);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.strokeStyle = '#9b2218';
      ctx.lineWidth = 4.5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(sx, cy); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#b91c1c';
      ctx.beginPath(); ctx.arc(sx, cy, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2.5; ctx.stroke();

      ctx.fillStyle = '#261408';
      ctx.font = 'bold 21px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('SEA LOG CHART', cx, 56);
    } else {
      // OPTION A PHASE 2 (Day 4.0+): True 4-Arc Wanderyl Ring around Hollow Forbidden Sea Center!
      const r = 104;
      ctx.fillStyle = 'rgba(28, 46, 62, 0.36)';
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.48, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(66, 40, 18, 0.82)';
      ctx.lineWidth = 14;
      for (const [a0, a1] of [[-2.4, -0.7], [-0.45, 0.85], [1.1, 2.35], [2.6, 3.65]]) {
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.76, a0, a1); ctx.stroke();
      }
      ctx.strokeStyle = '#9b2218';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#261408';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('WANDERYL RING', cx, 54);
    }

    this._wallMapTex.needsUpdate = true;
  }

  _drawDayPoster(dayNum, seaTitle, cycleNum) {
    const ctx = this._posterCtx;
    if (!ctx) return;
    const W = 512, H = 640;

    // Warm aged maritime parchment matching the Cursed Diary!
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#ead8b6');
    bg.addColorStop(0.5, '#e2cca3');
    bg.addColorStop(1, '#d3b888');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft aged edge vignette
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, 110, W * 0.5, H * 0.5, 380);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(62, 38, 18, 0.30)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // Vintage double nautical border
    ctx.strokeStyle = 'rgba(72, 46, 24, 0.72)';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // Subtle compass rose watermark in center
    ctx.save();
    ctx.translate(W * 0.5, H * 0.48);
    ctx.strokeStyle = 'rgba(84, 56, 28, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 145, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * (Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 145, Math.sin(a) * 145); ctx.stroke();
    }
    ctx.restore();

    // Header: THE CARYBRL • LOG
    ctx.fillStyle = '#3b2412';
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px Georgia, "Times New Roman", serif';
    ctx.fillText('THE CARYBRL', W * 0.5, 102);

    ctx.fillStyle = 'rgba(74, 48, 24, 0.78)';
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText('Voyage Log', W * 0.5, 136);

    // Decorative horizontal rule
    ctx.strokeStyle = 'rgba(72, 46, 24, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(110, 162); ctx.lineTo(W - 110, 162); ctx.stroke();

    // Hero Day Counter: 'DAY' + huge '1 / 25'
    ctx.fillStyle = '#5a3a1e';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('DAY', W * 0.5, 242);

    ctx.fillStyle = '#241409';
    ctx.font = 'bold 116px Georgia, "Times New Roman", serif';
    ctx.fillText(`${dayNum}/25`, W * 0.5, 366);

    // Subtle vintage tally marks (groups of 5!) for sailed days
    ctx.strokeStyle = 'rgba(58, 36, 18, 0.72)';
    ctx.lineWidth = 3;
    const shown = Math.min(25, Math.max(1, dayNum));
    const startX = 96;
    const baseY = 438;
    for (let i = 0; i < shown; i++) {
      const grp = Math.floor(i / 5);
      const pos = i % 5;
      const gx = startX + grp * 68;
      if (pos < 4) {
        ctx.beginPath();
        ctx.moveTo(gx + pos * 11, baseY - 16);
        ctx.lineTo(gx + pos * 11 - 2, baseY + 14);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(gx - 5, baseY + 8);
        ctx.lineTo(gx + 38, baseY - 12);
        ctx.stroke();
      }
    }

    // Bottom rule + Current Sea Name
    ctx.strokeStyle = 'rgba(72, 46, 24, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(90, 488); ctx.lineTo(W - 90, 488); ctx.stroke();

    const cleanSea = (seaTitle || 'The Human Sea').replace(/^Zone \d+\s*[—-]\s*/i, '');
    ctx.fillStyle = '#3b2412';
    ctx.font = 'italic 26px Georgia, serif';
    ctx.fillText(cleanSea, W * 0.5, 536);

    if (cycleNum > 1) {
      ctx.fillStyle = 'rgba(90, 58, 28, 0.60)';
      ctx.font = '16px Georgia, serif';
      ctx.fillText(`Cycle ${cycleNum}`, W * 0.5, 574);
    }

    if (this._posterTex) this._posterTex.needsUpdate = true;
  }

  _buildCabinLightsAndDust() {
    // Warm ambient cabin fill so timber planks & ribs always read rich and cozy
    this.cabinFill = new THREE.PointLight(0xffd8a0, 2.2, 11, 1.3);
    this.cabinFill.position.set(-0.2, 2.0, 0.8);
    this.cabinRig.add(this.cabinFill);

    // Floating golden dust motes inside the Cabin!
    const n = 56;
    const pos = new Float32Array(n * 3);
    this.dustBase = [];
    for (let i = 0; i < n; i++) {
      const x = (Math.random() - 0.5) * 4.4;
      const y = 0.55 + Math.random() * 2.0;
      const z = -2.2 + Math.random() * 3.8;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      this.dustBase.push({ x, y, z, ph: i * 0.95 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dustMotes = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xffe8b0, size: 0.032, transparent: true, opacity: 0.65 })
    );
    this.cabinRig.add(this.dustMotes);

    // Rain streaks sliding down outside the 3-bay Cabin stern window!
    const rn = 48;
    const rpos = new Float32Array(rn * 3);
    for (let i = 0; i < rn; i++) {
      rpos[i * 3] = (Math.random() - 0.5) * 4.2;
      rpos[i * 3 + 1] = 1.0 + Math.random() * 1.5;
      rpos[i * 3 + 2] = -2.68 - Math.random() * 0.15;
    }
    const rgeo = new THREE.BufferGeometry();
    rgeo.setAttribute('position', new THREE.BufferAttribute(rpos, 3));
    this.cabinRainMat = new THREE.PointsMaterial({ color: 0xd8f0ff, size: 0.045, transparent: true, opacity: 0.0 });
    this.cabinRainStreaks = new THREE.Points(rgeo, this.cabinRainMat);
    this.cabinRig.add(this.cabinRainStreaks);
  }

  _mountRelic(cabinModel, anchorName, relicGroup, relicId, hitBoxSize) {
    const anchor = findNode(cabinModel, anchorName);
    if (!anchor) return;
    anchor.add(relicGroup);

    // Tag all meshes + create an invisible forgiving hit volume so clicking is smooth while ship sways!
    const hitGeo = new THREE.BoxGeometry(hitBoxSize[0], hitBoxSize[1], hitBoxSize[2]);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = hitBoxSize[1] * 0.45;
    hitMesh.userData.relicId = relicId;
    anchor.add(hitMesh);

    relicGroup.traverse((n) => {
      if (n.isMesh) {
        n.userData.relicId = relicId;
        if (n.material && n.material.emissive) {
          n.userData.baseEmissive = n.material.emissive.clone();
          n.userData.baseEmissiveIntensity = n.material.emissiveIntensity ?? 1.0;
        }
      }
    });

    this.interactables.push({ id: relicId, group: relicGroup, hitMesh });
    this.relicNodes[relicId] = relicGroup;
  }

  _registerHit(viewNum, parentNode, visualGroup, id, size, offset = [0, 0, 0]) {
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(size[0], size[1], size[2]),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.set(offset[0], offset[1], offset[2]);
    hitMesh.userData.relicId = id;
    parentNode.add(hitMesh);
    if (visualGroup) {
      visualGroup.traverse((n) => {
        if (n.isMesh && n.material && n.material.emissive && !n.userData.baseEmissive) {
          n.userData.baseEmissive = n.material.emissive.clone();
          n.userData.baseEmissiveIntensity = n.material.emissiveIntensity ?? 0.0;
        }
      });
    }
    this.viewInteractables[viewNum].push({ id, group: visualGroup || parentNode, hitMesh });
  }

  /**
   * Unified 3D Raycast against all tactile physical props in the active Camera View (Views 1–4)!
   */
  hitTestActiveView(clientX, clientY, W, H, camera, view = 1) {
    const list = this.viewInteractables[view];
    if (!list || list.length === 0) return null;
    this._mouseNdc.x = (clientX / Math.max(1, W)) * 2 - 1;
    this._mouseNdc.y = -(clientY / Math.max(1, H)) * 2 + 1;
    this._raycaster.setFromCamera(this._mouseNdc, camera);
    const targets = list.filter((it) => it.group && it.group.visible !== false).map((it) => it.hitMesh);
    const hits = this._raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      return hits[0].object.userData.relicId || null;
    }
    return null;
  }

  hitTestCabin(clientX, clientY, W, H, camera) {
    return this.hitTestActiveView(clientX, clientY, W, H, camera, 1);
  }

  raycastOceanPoint(clientX, clientY, W, H, camera) {
    this._mouseNdc.x = (clientX / Math.max(1, W)) * 2 - 1;
    this._mouseNdc.y = -(clientY / Math.max(1, H)) * 2 + 1;
    this._raycaster.setFromCamera(this._mouseNdc, camera);
    const ok = this._raycaster.ray.intersectPlane(this._seaPlane, this._seaHit);
    return ok ? this._seaHit.clone() : null;
  }

  adjustSideZoom(delta) {
    this._sideZoomTarget = Math.max(0.56, Math.min(1.55, this._sideZoomTarget + delta));
  }

  /**
   * Executes tactile diegetic deck micro-interactions across Views 1–4 (Zero HUD, never derails story!).
   */
  triggerDeckAction(id, world, region, audio) {
    const zone = (region && region.zone) || 1;
    if (id === 'desk_lantern') {
      this.cabinDimMode = !this.cabinDimMode;
      if (audio) audio.playDeckFoley('lantern', zone);
    } else if (id === 'cabin_mug') {
      this._mugSteamTimer = 7.5;
      if (audio) audio.playDeckFoley('steam', zone);
    } else if (id === 'captain') {
      this._capAI.timer = 0.05; // Prompts Captain to stroll naturally to next Cabin activity!
      if (audio) audio.playDeckFoley('steam', zone);
    } else if (id === 'bow_bell') {
      this._bellVel = 5.4;
      this._vcScanTimer = 3.5; // Vice Captain glances over cleanly on bell chime!
      if (audio) audio.playDeckFoley('bell', zone);
    } else if (id === 'bow_spyglass') {
      this.spyglassActive = !this.spyglassActive;
      if (audio) audio.playDeckFoley('spyglass', zone);
    } else if (id === 'bow_fishing') {
      this._fishAI.tugActive = 2.0;
      this._fishLeap = 1.0; // Silver fish arcs cleanly out of the water into Anchor_FishBucket!
      if (audio) audio.playDeckFoley('fish_catch', zone);
    } else if (id === 'bow_lantern_l' || id === 'bow_lantern_r') {
      this._bowLanternBoost = (id === 'bow_lantern_l' ? 1 : -1) * 0.42;
      if (audio) audio.playDeckFoley('lantern', zone);
    } else if (id === 'bow_capstan') {
      this._capstanTarget += Math.PI * 0.5;
      if (audio) audio.playDeckFoley('capstan', zone);
    } else if (id === 'bow_vc') {
      this._vcScanTimer = 5.2;
      this._vcAI.timer = Math.min(this._vcAI.timer, 4.0);
      if (audio) audio.playDeckFoley('spyglass', zone);
    } else if (id === 'stern_wheel') {
      this._wheelNudge = (Math.random() < 0.5 ? 1 : -1) * 0.72;
      this._heelNudge = Math.sign(this._wheelNudge) * 0.045;
      if (audio) audio.playDeckFoley('wheel', zone);
    } else if (id === 'stern_crumbs') {
      if (world && world.triggerGullFeed) world.triggerGullFeed();
      if (audio) audio.playDeckFoley('crumbs', zone);
    } else if (id === 'stern_flag') {
      this._flagDip = 1.0;
      if (audio) audio.playDeckFoley('flag', zone);
    } else if (id === 'stern_lantern_l' || id === 'stern_lantern_r') {
      this._sternLanternBoost = (id === 'stern_lantern_l' ? 1 : -1) * 0.48;
      if (audio) audio.playDeckFoley('lantern', zone);
    } else if (id === 'side_sails') {
      this._gust.target = 1.0;
      this._gust.timer = 6.5;
      if (world && world.triggerSailGust) world.triggerSailGust();
      if (audio) audio.playDeckFoley('gust', zone);
    }
  }

  update(dt, t, state, region, orbsMap, world, camera, parX, parY) {
    const view = state.active_view || 1;
    const frozen = !!state.thread_tipped;
    if (view !== 2 && this.spyglassActive) this.spyglassActive = false;

    // Toggle active view rig + View 4 sunset ocean-bounce hull fill!
    this.cabinRig.visible = (view === 1);
    this.bowRig.visible = (view === 2);
    this.sternRig.visible = (view === 3);
    this.shipFullRig.visible = (view === 4);
    this.sideHullFill.visible = (view === 4);
    if (view === 4) {
      // Shift View 4 hull fill gently across zones (warm golden sunset in Z1, cool emerald Z2, cyan Z3, crisp silver Z4)
      const fCol = region.zone === 1 ? 0xffcb8c : region.zone === 2 ? 0x8cc2bc : region.zone === 3 ? 0x52b8c8 : 0xd8e2ec;
      this.sideHullFill.color.setHex(fCol);
      this.sideHullFill.intensity = region.zone === 3 ? 1.15 : 1.55;
    }

    // Randomized Organic Wind Gust Envelope (momentarily billows sails & sways lanterns!)
    if (!frozen) {
      this._gust.timer -= dt;
      if (this._gust.timer <= 0) {
        this._gust.timer = 11 + Math.random() * 19;
        this._gust.target = this._gust.target > 0.2 ? 0.0 : (0.35 + Math.random() * 0.65);
      }
      this._gust.value += (this._gust.target - this._gust.value) * Math.min(1, dt * 0.85);
    }

    // Decay tactile deck micro-interaction springs & envelopes
    this._heelNudge += (0 - this._heelNudge) * Math.min(1, dt * 1.45);
    this._wheelNudge += (0 - this._wheelNudge) * Math.min(1, dt * 1.85);
    this._bowLanternBoost += (0 - this._bowLanternBoost) * Math.min(1, dt * 1.6);
    this._sternLanternBoost += (0 - this._sternLanternBoost) * Math.min(1, dt * 1.6);
    if (this._flagDip > 0) this._flagDip = Math.max(0, this._flagDip - dt * 0.42);
    if (this._vcScanTimer > 0) this._vcScanTimer = Math.max(0, this._vcScanTimer - dt);
    if (this._mugSteamTimer > 0) this._mugSteamTimer = Math.max(0, this._mugSteamTimer - dt);
    if (this._fishLeap > 0) this._fishLeap = Math.max(0, this._fishLeap - dt * 0.92);
    this._capstanRot += (this._capstanTarget - this._capstanRot) * Math.min(1, dt * 5.2);

    // ── REAL MARITIME HULL ROLL, PITCH & HEAVE DRIVEN BY LIVE OCEAN SWELLS ──
    const waveAmp = 1.0 - (region.mirrorSea || 0) * 0.78;
    const wt = world.waveClock;
    const targetHeave = world.getWaveHeight(0, 0, waveAmp) * 0.42;
    const targetRoll = Math.sin(wt * 0.88) * 0.055 * (0.45 + waveAmp * 0.55) + this._heelNudge;
    const targetPitch = Math.cos(wt * 1.12) * 0.032 * (0.45 + waveAmp * 0.55);

    const prevRoll = this.roll;
    this.heave += (targetHeave - this.heave) * Math.min(1, dt * 4.0);
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 4.0);
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 4.0);
    const rollAccel = (this.roll - prevRoll) / Math.max(0.008, dt);

    // Real spring-damped pendulum physics for swinging brass lanterns & Bow Ship's Bell!
    const gravityK = 14.5;
    const damping = 1.35;
    const angularAcc = -gravityK * Math.sin(this.lanternAngle) - damping * this.lanternVel - rollAccel * 2.2;
    this.lanternVel += angularAcc * dt;
    this.lanternAngle = Math.max(-0.42, Math.min(0.42, this.lanternAngle + this.lanternVel * dt));

    const bellAcc = -24.0 * Math.sin(this._bellAngle) - 1.95 * this._bellVel - rollAccel * 1.1;
    this._bellVel += bellAcc * dt;
    this._bellAngle = Math.max(-0.62, Math.min(0.62, this._bellAngle + this._bellVel * dt));

    // Apply physical hull motion to the active rig
    this.cabinRig.position.set(0, 2.25 + this.heave * 0.55, 0);
    this.cabinRig.rotation.set(this.pitch * 0.85, 0, this.roll * 0.92);

    this.bowRig.position.set(0, 2.05 + this.heave * 0.85, 0);
    this.bowRig.rotation.set(this.pitch * 1.15, 0, this.roll * 1.05);

    this.sternRig.position.set(0, 2.05 + this.heave * 0.85, 0);
    this.sternRig.rotation.set(-this.pitch * 1.05, Math.PI, -this.roll * 1.05);

    this.shipFullRig.position.set(0, 0.25 + this.heave, 0);
    this.shipFullRig.rotation.set(this.pitch * 1.1, 0, this.roll * 1.2);

    // ── SWINGING PENDULUM LANTERNS & REGIONAL LIGHT COLOR (Pale Blue Flicker in Zone 3!) ──
    const swingZ = this.lanternAngle - this.roll * 0.85;
    const swingX = -this.pitch * 0.75 + Math.sin(wt * 1.3) * 0.04;
    if (this.pivots.cabinLanternL) {
      this.pivots.cabinLanternL.rotation.set(swingX, 0, swingZ);
    }
    if (this.pivots.cabinLanternR) {
      this.pivots.cabinLanternR.rotation.set(swingX * 0.9, 0, swingZ * 1.12 + 0.03);
    }
    if (this.pivots.bowLanternL) {
      this.pivots.bowLanternL.rotation.set(swingX * 1.1, 0, swingZ * 1.15 + this._bowLanternBoost);
    }
    if (this.pivots.bowLanternR) {
      this.pivots.bowLanternR.rotation.set(swingX * 1.0, 0, swingZ * 0.95 - this._bowLanternBoost * 0.85);
    }
    if (this.pivots.sternLanternL) {
      this.pivots.sternLanternL.rotation.set(-swingX, 0, -swingZ + this._sternLanternBoost);
    }
    if (this.pivots.sternLanternR) {
      this.pivots.sternLanternR.rotation.set(-swingX, 0, -swingZ * 0.92 - this._sternLanternBoost * 0.85);
    }

    const flick = 0.90 + 0.10 * Math.sin(t * 7.3) * Math.cos(t * 4.1);
    const lanternHex = region.id === 'zone3' ? 0x74d8ff : region.submerged ? 0x4ae8f5 : 0xffcb78;
    const cabinDimMul = this.cabinDimMode ? 0.42 : 1.0;
    for (const pl of this.cabinLights) {
      pl.color.setHex(lanternHex);
      pl.intensity = (region.id === 'zone3' ? 3.2 : 3.8) * flick * cabinDimMul;
    }
    if (this.cabinFill) {
      this.cabinFill.color.setHex(region.submerged ? 0x4ad8ea : region.id === 'zone3' ? 0x62b4d8 : 0xffd8a2);
      this.cabinFill.intensity = 2.2 * (this.cabinDimMode ? 0.46 : 1.0);
    }
    for (const bl of this.bowLights) {
      bl.color.setHex(lanternHex);
      bl.intensity = (region.id === 'zone3' ? 3.0 : 3.4) * flick;
    }
    for (const sl of this.sternLights) {
      sl.color.setHex(lanternHex);
      sl.intensity = (region.id === 'zone3' ? 2.6 : 2.8) * flick;
    }

    // ── SUBTLE DIEGETIC HOVER RIM GLOW ACROSS ACTIVE VIEW PROPS (Zero HUD!) ──
    const activeHits = this.viewInteractables[view] || [];
    for (const it of activeHits) {
      if (it.id === 'side_sails' || it.id === 'side_cabin_windows') continue; // Cursor cue only on full hull!
      const isHov = this.hoveredRelicId === it.id;
      it.group.traverse((n) => {
        if (n.isMesh && n.material && n.material.emissive && n.userData.baseEmissive) {
          if (it.id === 'cursed_staff' && n.name && n.name.includes('Staff_Gem')) return;
          if (isHov) {
            n.material.emissive.setHex(it.id === 'cursed_staff' ? 0xff4858 : 0xffd278);
            n.material.emissiveIntensity = Math.max(0.42, n.userData.baseEmissiveIntensity * 1.45);
          } else if (it.id !== 'orb_shelf' && n !== this.pivots.vinylLabel) {
            n.material.emissive.copy(n.userData.baseEmissive);
            n.material.emissiveIntensity = n.userData.baseEmissiveIntensity;
          }
        }
      });
    }

    // ── VIEW 1 CABIN RELIC ANIMATIONS & MULTI-JOINT CAPTAIN ──
    if (view === 1) {
      // 1. Gramophone spinning vinyl & live Record label color (idx 4 = MSpot Sea Vault magenta!)
      const dayNum = Math.min(25, Math.max(1, Math.floor(state.day || 0) + 1));
      const posterKey = `${dayNum}|${region.name}|${state.cycle_number || 1}`;
      if (this._posterCtx && posterKey !== this._lastPosterKey) {
        this._lastPosterKey = posterKey;
        this._drawDayPoster(dayNum, region.name, state.cycle_number || 1);
      }
      const mapKey = `${Math.floor((state.day || 0) * 40)}`;
      if (this._wallMapCtx && mapKey !== this._lastWallMapKey) {
        this._lastWallMapKey = mapKey;
        this._drawWallMapPreview(state.day || 0);
      }
      if (this.pivots.vinylPlatter) {
        this.pivots.vinylPlatter.rotation.y -= dt * 2.2;
      }
      if (this.pivots.vinylLabel && this.pivots.vinylLabel.material) {
        const recHex = VINYL_COLORS[(state.active_record || 0) % VINYL_COLORS.length];
        this.pivots.vinylLabel.material.color.setHex(recHex);
        if (this.pivots.vinylLabel.material.emissive) {
          this.pivots.vinylLabel.material.emissive.setHex(recHex);
          this.pivots.vinylLabel.material.emissiveIntensity = state.active_record === 4 ? 1.8 : 0.45;
        }
      }

      // 2. Special / Reverse Compass Needle (Locks dead straight toward Wanderyl center in Acts III–IV!)
      let targetC = ((state.day % 4) / 4) * Math.PI * 2;
      if (region.id === 'zone3') targetC = 2.4 + Math.sin(t * 1.4) * 0.08;
      else if (region.reverse) targetC = Math.PI - ((state.day - 4) / 8) * Math.PI * 2;
      else if (region.act >= 3) targetC = 0;
      this.compassAngle += (targetC - this.compassAngle) * Math.min(1, dt * 2.2);
      if (this.pivots.compassNeedle) {
        this.pivots.compassNeedle.rotation.y = this.compassAngle + (frozen ? 0 : Math.sin(t * 2.5) * 0.02);
      }

      // 3. The Thread of Time Hourglass (physically tips 90 deg sideways in Stasis!)
      const targetTip = frozen ? 1 : 0;
      this.hourglassTip += (targetTip - this.hourglassTip) * Math.min(1, dt * 5.2);
      if (this.pivots.hourglassPivot) {
        this.pivots.hourglassPivot.rotation.z = this.hourglassTip * (Math.PI * 0.5);
        this.pivots.hourglassPivot.position.y = 0.175 - this.hourglassTip * 0.065;
      }
      if (this.pivots.sandStream) {
        this.pivots.sandStream.visible = this.hourglassTip < 0.35;
      }

      // 4. Glowing Magic Orbs Shelf Pulse when unviewed events wait!
      let hasPulsing = false;
      for (const k of Object.keys(orbsMap || {})) {
        if (orbsMap[k] && orbsMap[k].status === 'pulsing') { hasPulsing = true; break; }
      }
      if (this.pivots.orbsGroup) {
        const pulse = hasPulsing ? (1.1 + 0.9 * Math.sin(t * 4.5)) : (0.85 + 0.15 * Math.sin(t * 1.6));
        this.pivots.orbsGroup.traverse((n) => {
          if (n.isMesh && n.material && n.material.emissiveIntensity > 0.5) {
            n.material.emissiveIntensity = 1.6 * pulse;
          }
        });
      }

      // 4B. Cursed Staff Crimson Crystal Breathing Ember Pulse (flares brighter on hover!)
      if (this.pivots.staffGem) {
        const staffHov = this.hoveredRelicId === 'cursed_staff';
        const beat = 0.85 + 0.28 * Math.sin(t * (staffHov ? 5.2 : 2.1));
        this.pivots.staffGem.rotation.y = t * (staffHov ? 1.45 : 0.42);
        this.pivots.staffGem.traverse((n) => {
          if (n.isMesh && n.material && n.material.emissive) {
            n.material.emissive.setHex(staffHov ? 0xff4052 : 0xe8253a);
            n.material.emissiveIntensity = (staffHov ? 3.4 : 2.2) * beat;
          }
        });
        if (this.pivots.staffLight) {
          this.pivots.staffLight.intensity = (staffHov ? 2.4 : 1.35) * beat;
        }
      }

      // 5. Steaming Ceramic Sea Mug Puffs (gentle idle wisp, rich curling burst when clicked!)
      if (this._mugSteamPuffs && this._mugSteamPuffs.length > 0) {
        const steamBoost = this._mugSteamTimer > 0 ? Math.min(1, this._mugSteamTimer / 1.5) : 0;
        const speed = 0.35 + steamBoost * 0.45;
        for (const p of this._mugSteamPuffs) {
          const u = (t * speed + p.userData.ph) % 1.0;
          p.position.set(
            Math.sin(t * 2.1 + p.userData.ph * 8) * (0.015 + u * 0.032),
            0.12 + u * (0.24 + steamBoost * 0.22),
            Math.cos(t * 1.8 + p.userData.ph * 6) * (0.014 + u * 0.025)
          );
          const sc = (0.55 + u * 1.15) * (0.75 + steamBoost * 0.55);
          p.scale.setScalar(sc);
          p.material.opacity = Math.sin(u * Math.PI) * (0.18 + steamBoost * 0.44);
        }
      }

      // 6. Autonomous Living Multi-Joint Captain (5 Cabin stations — MOVES FREELY EVEN IN STASIS!)
      if (this.pivots.captainRoot) {
        const cap = this.pivots.captainRoot;
        const ai = this._capAI;
        ai.timer -= dt;
        if (ai.timer <= 0) {
          const pool = frozen ? [1, 2, 0] : [0, 1, 2, 3, 4];
          let nextIdx = pool[Math.floor(Math.random() * pool.length)];
          if (nextIdx === ai.idx) nextIdx = (ai.idx + 1) % CAPTAIN_STATIONS.length;
          ai.idx = nextIdx;
          ai.timer = 16 + Math.random() * 24;
        }

        const st = CAPTAIN_STATIONS[ai.idx];
        const dx = st.x - cap.position.x;
        const dz = st.z - cap.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.06) {
          ai.walking = true;
          const step = Math.min(dist, dt * 0.62);
          cap.position.x += (dx / dist) * step;
          cap.position.z += (dz / dist) * step;
          ai.yaw = lerpAngle(ai.yaw, yawToDir(dx, dz), Math.min(1, dt * 4.5));
          ai.walkPhase += dt * 6.2;
        } else {
          ai.walking = false;
          const lookYaw = yawToDir(st.lookX - cap.position.x, st.lookZ - cap.position.z);
          ai.yaw = lerpAngle(ai.yaw, lookYaw, Math.min(1, dt * 3.0));
        }
        cap.rotation.y = ai.yaw;

        const stride = ai.walking ? Math.sin(ai.walkPhase) : 0;
        const blend = Math.min(1, dt * 6.0);
        if (this.pivots.captainTorso) {
          const lean = !ai.walking && (st.id === 'desk' || st.id === 'map') ? -0.09 : 0;
          this.pivots.captainTorso.position.y = 0.88 + Math.abs(stride) * 0.032 + Math.sin(t * 1.65) * 0.010;
          this.pivots.captainTorso.rotation.x += ((lean + Math.sin(t * 0.8) * 0.022) - this.pivots.captainTorso.rotation.x) * blend;
          this.pivots.captainTorso.rotation.y += ((ai.walking ? stride * 0.09 : 0) - this.pivots.captainTorso.rotation.y) * blend;
          this.pivots.captainTorso.rotation.z = -this.roll * 0.25;
        }
        if (this.pivots.captainHead) {
          this.pivots.captainHead.rotation.y = ai.walking ? stride * -0.06 : Math.sin(t * 0.42 + ai.idx) * 0.24;
          this.pivots.captainHead.rotation.x = (!ai.walking && st.id === 'desk') ? -0.20 : Math.sin(t * 0.31) * 0.07;
        }
        if (this.pivots.captainLegL) this.pivots.captainLegL.rotation.x = stride * 0.40;
        if (this.pivots.captainLegR) this.pivots.captainLegR.rotation.x = -stride * 0.40;

        // Station-aware natural arm & forearm poses (zero stiff straight rods!)
        let aL = 0.10, aR = 0.10, fL = 0.26, fR = 0.26;
        if (ai.walking) {
          aL = -stride * 0.34;
          aR =  stride * 0.34;
          fL = 0.24 + Math.max(0, -stride) * 0.32;
          fR = 0.24 + Math.max(0,  stride) * 0.32;
        } else if (st.id === 'desk') {
          // Quill writing stroke over Cursed Diary!
          aL = 0.36; fL = 0.54;
          aR = 0.56 + Math.sin(t * 2.2) * 0.04;
          fR = 0.72 + Math.sin(t * 5.6) * 0.10;
        } else if (st.id === 'window') {
          // Raising spyglass / brow shade gazing out the stern gallery!
          aL = 0.18; fL = 0.36;
          aR = 0.94 + Math.sin(t * 0.7) * 0.04;
          fR = 1.12;
        } else if (st.id === 'map') {
          // Tracing routes across the pinned Maritime Wall Chart!
          aL = 0.78 + Math.sin(t * 1.4) * 0.09;
          fL = 0.56 + Math.cos(t * 1.2) * 0.08;
          aR = 0.22; fR = 0.44;
        } else if (st.id === 'gramophone') {
          // Adjusting brass horn / resting beside spinning vinyl
          aL = 0.18; fL = 0.34;
          aR = 0.46 + Math.sin(t * 1.1) * 0.06;
          fR = 0.62;
        } else {
          // Calm contemplation beside Magic Orbs
          aL = 0.20 + Math.sin(t * 0.85) * 0.04; fL = 0.44;
          aR = 0.20 - Math.sin(t * 0.85) * 0.04; fR = 0.44;
        }
        if (this.pivots.captainArmL) this.pivots.captainArmL.rotation.x += (aL - this.pivots.captainArmL.rotation.x) * blend;
        if (this.pivots.captainArmR) this.pivots.captainArmR.rotation.x += (aR - this.pivots.captainArmR.rotation.x) * blend;
        if (this.pivots.captainForeL) this.pivots.captainForeL.rotation.x += (fL - this.pivots.captainForeL.rotation.x) * blend;
        if (this.pivots.captainForeR) this.pivots.captainForeR.rotation.x += (fR - this.pivots.captainForeR.rotation.x) * blend;
      }

      // 7. Floating Dust Motes & Cabin Window Rain Streaks!
      if (this.dustMotes) {
        const dp = this.dustMotes.geometry.attributes.position;
        const dustT = frozen ? 0 : t;
        for (let i = 0; i < this.dustBase.length; i++) {
          const b = this.dustBase[i];
          dp.setXYZ(i, b.x + Math.sin(dustT * 0.55 + b.ph) * 0.14, b.y + Math.cos(dustT * 0.42 + b.ph) * 0.09, b.z);
        }
        dp.needsUpdate = true;
      }
      if (this.cabinRainStreaks) {
        const suspended = region.id === 'zone3' && world.rainIntensity > 0.55;
        this.cabinRainMat.opacity = world.rainIntensity * 0.65;
        if (world.rainIntensity > 0.05 && !frozen && !suspended) {
          const rp = this.cabinRainStreaks.geometry.attributes.position;
          for (let i = 0; i < rp.count; i++) {
            let y = rp.getY(i) - dt * 1.8;
            if (y < 0.95) y = 2.48;
            rp.setY(i, y);
          }
          rp.needsUpdate = true;
        }
      }
    }

    // ── REVOLVING MORTAL CREW VISIBILITY & LIFE (Empty by Zone 4; FREEZE SOLID IN STASIS!) ──
    const day = state.day || 0;
    const hasRunaway = day >= 0.32 && day < 1.58;     // Boards Trade Coast, leaves in F04!
    const hasNetMender = day >= 0.78 && day < 3.25;   // Boards late Z1, gone by Zone 4!
    const hasLanternHand = day >= 0.42 && day < 1.25; // Transient Z1B-Z2A deckhand

    if (this.pivots.bowRunaway) this.pivots.bowRunaway.visible = hasRunaway;
    if (this.pivots.sideRunaway) this.pivots.sideRunaway.visible = hasRunaway;
    if (this.pivots.bowNetMender) this.pivots.bowNetMender.visible = hasNetMender;
    if (this.pivots.sideNetMender) this.pivots.sideNetMender.visible = hasNetMender;
    if (this.pivots.sideLanternHand) this.pivots.sideLanternHand.visible = hasLanternHand;

    if (!frozen) {
      // Runaway Deckhand: organic Poisson fish-bite rod tugs, multi-joint reeling & uneasy glances at VC!
      this._fishAI.tugTimer -= dt;
      if (this._fishAI.tugTimer <= 0) {
        this._fishAI.tugTimer = 4.5 + Math.random() * 8.5;
        this._fishAI.tugActive = 1.25;
      }
      if (this._fishAI.tugActive > 0) this._fishAI.tugActive = Math.max(0, this._fishAI.tugActive - dt);
      const tugJerk = this._fishAI.tugActive > 0 ? Math.sin(t * 18.0) * 0.24 * this._fishAI.tugActive : 0;
      const rodPitch = 0.45 + Math.sin(t * 1.6) * 0.06 + tugJerk;
      if (this.pivots.bowRunawayRod) this.pivots.bowRunawayRod.rotation.x = rodPitch;
      if (this.pivots.sideRunawayRod) this.pivots.sideRunawayRod.rotation.x = rodPitch;
      if (this.pivots.bowRunawayArmR) this.pivots.bowRunawayArmR.rotation.x = 0.62 + tugJerk * 1.1;
      if (this.pivots.bowRunawayArmL) this.pivots.bowRunawayArmL.rotation.x = 0.50 + tugJerk * 0.85;
      if (this.pivots.bowRunawayForeR) {
        this.pivots.bowRunawayForeR.rotation.x = 0.68 + (this._fishAI.tugActive > 0 ? Math.sin(t * 15) * 0.26 : Math.sin(t * 1.6) * 0.06);
      }
      if (this.pivots.bowRunawayForeL) {
        this.pivots.bowRunawayForeL.rotation.x = 0.60 + (this._fishAI.tugActive > 0 ? Math.cos(t * 15) * 0.22 : 0.04);
      }

      this._fishAI.glanceTimer -= dt;
      if (this._fishAI.glanceTimer <= 0) {
        this._fishAI.glanceTimer = region.zone === 2 ? (3.5 + Math.random() * 5.0) : (8.0 + Math.random() * 10.0);
        this._fishAI.glanceAmt = (Math.random() < 0.65 ? -0.58 : 0.28);
      }
      if (this.pivots.bowRunawayHead) {
        this.pivots.bowRunawayHead.rotation.y += (this._fishAI.glanceAmt - this.pivots.bowRunawayHead.rotation.y) * Math.min(1, dt * 2.2);
      }

      // Older Net-Mender: gently shifts along port bow rail working rigging!
      if (this.pivots.bowNetMender && hasNetMender) {
        this._menderAI.timer -= dt;
        if (this._menderAI.timer <= 0) {
          this._menderAI.timer = 18 + Math.random() * 22;
          this._menderAI.targetZ = -1.75 + Math.random() * 1.0;
        }
        const mdz = this._menderAI.targetZ - this.pivots.bowNetMender.position.z;
        if (Math.abs(mdz) > 0.04) {
          this.pivots.bowNetMender.position.z += Math.sign(mdz) * Math.min(Math.abs(mdz), dt * 0.36);
          this.pivots.bowNetMender.rotation.y = lerpAngle(this.pivots.bowNetMender.rotation.y, yawToDir(0, mdz), Math.min(1, dt * 4));
        } else {
          this.pivots.bowNetMender.rotation.y = lerpAngle(this.pivots.bowNetMender.rotation.y, 0.55 + Math.sin(t * 0.35) * 0.12, Math.min(1, dt * 2));
        }
      }

      // View 4 Side-Profile Deck Crew: slow organic waist pacing between masts!
      if (view === 4) {
        const sp = this._sidePace;
        if (this.pivots.sideRunaway && hasRunaway) {
          sp.rTimer -= dt;
          if (sp.rTimer <= 0) { sp.rTimer = 14 + Math.random() * 16; sp.rTgt = -1.6 + Math.random() * 3.4; }
          const dz = sp.rTgt - this.pivots.sideRunaway.position.z;
          if (Math.abs(dz) > 0.05) {
            this.pivots.sideRunaway.position.z += Math.sign(dz) * Math.min(Math.abs(dz), dt * 0.48);
            this.pivots.sideRunaway.rotation.y = lerpAngle(this.pivots.sideRunaway.rotation.y, yawToDir(0, dz), Math.min(1, dt * 4));
          } else {
            this.pivots.sideRunaway.rotation.y = lerpAngle(this.pivots.sideRunaway.rotation.y, -Math.PI * 0.5, Math.min(1, dt * 2.5));
          }
        }
        if (this.pivots.sideNetMender && hasNetMender) {
          sp.mTimer -= dt;
          if (sp.mTimer <= 0) { sp.mTimer = 16 + Math.random() * 18; sp.mTgt = -0.8 + Math.random() * 3.0; }
          const dz = sp.mTgt - this.pivots.sideNetMender.position.z;
          if (Math.abs(dz) > 0.05) {
            this.pivots.sideNetMender.position.z += Math.sign(dz) * Math.min(Math.abs(dz), dt * 0.42);
            this.pivots.sideNetMender.rotation.y = lerpAngle(this.pivots.sideNetMender.rotation.y, yawToDir(0, dz), Math.min(1, dt * 4));
          } else {
            this.pivots.sideNetMender.rotation.y = lerpAngle(this.pivots.sideNetMender.rotation.y, -Math.PI * 0.35, Math.min(1, dt * 2.5));
          }
        }
      }
    }

    // ── VIEW 2 BOW: SWINGING BELL, CAPSTAN, LEAPING FISH & MULTI-JOINT VICE CAPTAIN ──
    if (view === 2) {
      if (this.pivots.bowBell) {
        this.pivots.bowBell.rotation.set(-this.pitch * 0.65, 0, this._bellAngle);
      }
      if (this.pivots.bowCapstan) {
        this.pivots.bowCapstan.rotation.y = this._capstanRot;
      }
      if (this.pivots.leapingFish) {
        if (this._fishLeap > 0.01) {
          const u = 1.0 - this._fishLeap; // 0 (sea surface) -> 1 (lands in Anchor_FishBucket)
          this.pivots.leapingFish.visible = true;
          this.pivots.leapingFish.position.set(
            (1.0 - u) * 1.05,
            0.22 + Math.sin(u * Math.PI) * 1.38,
            (1.0 - u) * -0.45
          );
          this.pivots.leapingFish.rotation.set(-Math.PI * 0.42 + u * Math.PI * 1.35, -0.5, Math.sin(u * 22.0) * 0.32);
        } else {
          this.pivots.leapingFish.visible = false;
        }
      }

      if (this.pivots.vcWrap && this.pivots.vcHuman) {
        const showThalori = day >= 12.0 || (region.id === 'zone3' && Math.sin(t * 0.4) > 0.85);
        this.pivots.vcHuman.visible = !showThalori;
        if (this.pivots.vcThalori) this.pivots.vcThalori.visible = showThalori;
        if (!frozen) {
          const vai = this._vcAI;
          vai.timer -= dt;
          if (vai.timer <= 0) {
            vai.idx = (vai.idx + 1 + Math.floor(Math.random() * (VC_BOW_STATIONS.length - 1))) % VC_BOW_STATIONS.length;
            vai.timer = 18 + Math.random() * 22;
          }
          const vst = VC_BOW_STATIONS[vai.idx];
          const vdx = vst.x - this.pivots.vcWrap.position.x;
          const vdz = vst.z - this.pivots.vcWrap.position.z;
          const vdist = Math.hypot(vdx, vdz);
          if (vdist > 0.05) {
            vai.walking = true;
            const vstep = Math.min(vdist, dt * 0.54);
            this.pivots.vcWrap.position.x += (vdx / vdist) * vstep;
            this.pivots.vcWrap.position.z += (vdz / vdist) * vstep;
            vai.yaw = lerpAngle(vai.yaw, yawToDir(vdx, vdz), Math.min(1, dt * 4.2));
            vai.walkPhase += dt * 5.8;
          } else {
            vai.walking = false;
            vai.yaw = lerpAngle(vai.yaw, yawToDir(vst.lookX - this.pivots.vcWrap.position.x, vst.lookZ - this.pivots.vcWrap.position.z), Math.min(1, dt * 2.5));
          }
          this.pivots.vcWrap.rotation.y = vai.yaw;

          const vs = vai.walking ? Math.sin(vai.walkPhase) : 0;
          const vb = Math.min(1, dt * 6.0);
          if (this.pivots.vcHumanTorso) {
            this.pivots.vcHumanTorso.position.y = 0.91 + Math.abs(vs) * 0.028 + Math.sin(t * 1.5) * 0.009;
            this.pivots.vcHumanTorso.rotation.y += ((vai.walking ? vs * 0.08 : 0) - this.pivots.vcHumanTorso.rotation.y) * vb;
            this.pivots.vcHumanTorso.rotation.z = -this.roll * 0.28;
          }
          if (this.pivots.vcHumanHead) {
            this.pivots.vcHumanHead.rotation.y = vai.walking ? vs * -0.05 : Math.sin(t * (this._vcScanTimer > 0 ? 1.15 : 0.35) + vai.idx) * (this._vcScanTimer > 0 ? 0.42 : 0.22);
          }
          if (this.pivots.vcHumanLegL) this.pivots.vcHumanLegL.rotation.x = vs * 0.36;
          if (this.pivots.vcHumanLegR) this.pivots.vcHumanLegR.rotation.x = -vs * 0.36;

          let vaL = 0.22, vaR = 0.22, vfL = 0.42, vfR = 0.42;
          if (vai.walking) {
            vaL = -vs * 0.28; vaR = vs * 0.28;
            vfL = 0.24 + Math.max(0, -vs) * 0.26;
            vfR = 0.24 + Math.max(0,  vs) * 0.26;
          } else if (this._vcScanTimer > 0) {
            // Vice Captain lifts hand to brow scanning the horizon!
            vaL = 0.24; vfL = 0.42;
            vaR = 1.04; vfR = 1.20;
          }
          if (this.pivots.vcHumanArmL) this.pivots.vcHumanArmL.rotation.x += (vaL - this.pivots.vcHumanArmL.rotation.x) * vb;
          if (this.pivots.vcHumanArmR) this.pivots.vcHumanArmR.rotation.x += (vaR - this.pivots.vcHumanArmR.rotation.x) * vb;
          if (this.pivots.vcHumanForeL) this.pivots.vcHumanForeL.rotation.x += (vfL - this.pivots.vcHumanForeL.rotation.x) * vb;
          if (this.pivots.vcHumanForeR) this.pivots.vcHumanForeR.rotation.x += (vfR - this.pivots.vcHumanForeR.rotation.x) * vb;
        }
      }
    }

    // ── VIEW 3 STERN: ROTATING HELM WHEEL, REAL HELMSMAN & SALUTE FLAGSTAFF ──
    if (view === 3) {
      let wheelRot = 0;
      if (this.pivots.helmWheel) {
        if (!frozen) {
          this.pivots.helmWheel.rotation.z = Math.sin(t * 0.62) * 0.36 + Math.sin(t * 1.4) * 0.08 + this._gust.value * 0.25 + this._wheelNudge;
        }
        wheelRot = this.pivots.helmWheel.rotation.z;
      }

      // Real articulated Stern Helmsman (Net-Mender in Z1–Z3; Captain himself takes the lonely wheel in Z4!)
      if (this.pivots.sternMender && this.pivots.sternCap && this.pivots.sternActors) {
        const capAtHelm = day >= 3.25;
        this.pivots.sternMender.visible = !capAtHelm;
        this.pivots.sternCap.visible = capAtHelm;
        const activeHelm = capAtHelm ? this.pivots.sternActors[1] : this.pivots.sternActors[0];
        if (activeHelm && !frozen) {
          if (activeHelm.torso) {
            activeHelm.torso.rotation.y = wheelRot * 0.16;
            activeHelm.torso.rotation.z = this.roll * 0.32;
            activeHelm.torso.position.y = 0.88 + Math.sin(t * 1.45) * 0.008;
          }
          if (activeHelm.head) {
            activeHelm.head.rotation.y = -0.34 + Math.sin(t * 0.36) * 0.20;
            activeHelm.head.rotation.x = Math.sin(t * 0.28) * 0.06;
          }
          if (activeHelm.armL)  activeHelm.armL.rotation.x = 0.78 + wheelRot * 0.26;
          if (activeHelm.foreL) activeHelm.foreL.rotation.x = 0.64;
          if (activeHelm.armR)  activeHelm.armR.rotation.x = 0.64 - wheelRot * 0.22;
          if (activeHelm.foreR) activeHelm.foreR.rotation.x = 0.56;
        }
      }

      // Aft Flagstaff flutter, click salute dip & Zone 1C/Z2 disguise swap!
      if (this.pivots.sternFlag && !frozen) {
        this.pivots.sternFlag.rotation.y = Math.sin(wt * (4.2 + this._gust.value * 2.8)) * (0.22 + this._gust.value * 0.16);
        this.pivots.sternFlag.position.y = 1.88 - Math.sin(this._flagDip * Math.PI) * 0.62;
      }
      if (this.pivots.sternFlagCloth && this.pivots.sternFlagCloth.material) {
        const hex = region.subStretch === '1C' ? 0x2a5e8a : region.zone === 2 ? 0x2f6b5c : 0x9e342e;
        this.pivots.sternFlagCloth.material.color.setHex(hex);
      }
    }

    // ── VIEW 4 SIDE PROFILE: BILLOWING SAILS (+ BATTLE SCARRING!), THALORI DECK SWAP & PENNANT! ──
    if (view === 4) {
      const showThaloriSide = day >= 12.0;
      if (this.pivots.sideVcHuman) this.pivots.sideVcHuman.visible = !showThaloriSide;
      if (this.pivots.sideVcThalori) this.pivots.sideVcThalori.visible = showThaloriSide;

      const gBoost = this._gust.value * 0.14;
      const billow = 1.0 + Math.sin(wt * 1.8) * 0.08 + gBoost;
      const scarred = (state.ship_scarring || 0) >= 2;
      if (this._lastScarredState !== scarred) {
        this._lastScarredState = scarred;
        const scarMul = new THREE.Color(0x8e7c6c);
        for (const sNode of [this.pivots.sailFore, this.pivots.sailMain, this.pivots.sailMizzen]) {
          if (!sNode) continue;
          sNode.traverse((n) => {
            if (n.isMesh && n.material && n.material.color) {
              if (n.userData._origColorHex === undefined) n.userData._origColorHex = n.material.color.getHex();
              n.material.color.setHex(n.userData._origColorHex);
              if (scarred) n.material.color.multiply(scarMul);
            }
          });
        }
      }
      if (this.pivots.sailFore) this.pivots.sailFore.scale.z = billow;
      if (this.pivots.sailMain) this.pivots.sailMain.scale.z = 1.0 + Math.sin(wt * 1.8 + 0.5) * 0.09 + gBoost;
      if (this.pivots.sailMizzen) this.pivots.sailMizzen.rotation.y = Math.sin(wt * 1.3) * 0.08 + gBoost * 0.5;
      if (this.pivots.flagPennant) {
        this.pivots.flagPennant.rotation.y = Math.sin(wt * (4.5 + this._gust.value * 3.0)) * (0.24 + this._gust.value * 0.18);
      }
      if (this.pivots.flagCloth && this.pivots.flagCloth.material) {
        // Visibly swap merchant disguise pennant color in Zone 1C (Gov Coast) & scorch post-Battle of The End!
        const hex = scarred ? 0x3b2c2a : region.subStretch === '1C' ? 0x2a5e8a : region.zone === 2 ? 0x2f6b5c : 0x9e342e;
        this.pivots.flagCloth.material.color.setHex(hex);
      }
    }

    // ── UPDATE CAMERA POSITION, SPYGLASS ZOOM & SMOOTH SIDE FRAMING ──
    this._updateCamera(camera, view, dt, t, parX, parY);
  }

  _updateCamera(camera, view, dt, t, parX, parY) {
    const px = parX * 0.012;
    const py = parY * 0.008;

    // Smooth spyglass & View 4 zoom envelopes
    this._spyglassBlend += (((view === 2 && this.spyglassActive) ? 1 : 0) - this._spyglassBlend) * Math.min(1, dt * 7.5);
    this.sideZoom += (this._sideZoomTarget - this.sideZoom) * Math.min(1, dt * 6.0);

    if (view === 1) {
      // Inside Cabin: camera rides gently with Cabin hull!
      this.cabinRig.updateMatrixWorld(true);
      this._camWorldPos.set(-0.46 + px * 0.65, 1.62 - py * 0.45, 2.56).applyMatrix4(this.cabinRig.matrixWorld);
      this._camLookWorld.set(0.22 + px * 1.1, 1.24 - py * 0.65, -1.55).applyMatrix4(this.cabinRig.matrixWorld);
      camera.fov = 58;
      camera.position.copy(this._camWorldPos);
      camera.lookAt(this._camLookWorld);
    } else if (view === 2) {
      // Bow View: standing on foredeck (or peering cleanly through the mounted Brass Spyglass at FOV 24°!)
      this.bowRig.updateMatrixWorld(true);
      const sg = this._spyglassBlend;
      this._camWorldPos.set(0.0 + px * (0.8 - sg * 0.55), 1.98 - py * (0.45 - sg * 0.25), 0.52 - sg * 1.35).applyMatrix4(this.bowRig.matrixWorld);
      this._camLookWorld.set(0.0 + px * (1.6 + sg * 3.8), 1.38 - py * (0.85 + sg * 1.8), -8.5 - sg * 6.0).applyMatrix4(this.bowRig.matrixWorld);
      camera.fov = 54 - sg * 30;
      camera.position.copy(this._camWorldPos);
      camera.lookAt(this._camLookWorld);
    } else if (view === 3) {
      // Stern View: behind Helm Wheel looking aft down the foaming wake & seagulls!
      this.sternRig.updateMatrixWorld(true);
      this._camWorldPos.set(0.0 - px * 0.7, 1.76 - py * 0.4, 1.38).applyMatrix4(this.sternRig.matrixWorld);
      this._camLookWorld.set(0.0 - px * 1.5, 1.16 - py * 0.7, -4.5).applyMatrix4(this.sternRig.matrixWorld);
      camera.fov = 55;
      camera.position.copy(this._camWorldPos);
      camera.lookAt(this._camLookWorld);
    } else {
      // Side Profile View: detached cinematic tracking shot (scroll wheel zooms Close Crew <-> Ocean Panorama!)
      const driftX = Math.sin(t * 0.18) * 1.6;
      const driftY = Math.cos(t * 0.24) * 0.65;
      const z = this.sideZoom;
      camera.fov = 44;
      camera.position.set(
        (22.5 + driftX + px * 3.2) * z,
        (7.8 + driftY - py * 1.8) * (0.55 + 0.45 * z),
        (7.2 + Math.sin(t * 0.14) * 2.2) * z
      );
      camera.lookAt(0.0, 4.4 * (0.68 + 0.32 * z), -0.4);
    }
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }
}
