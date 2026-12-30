/**
 * engine.js — Real-Time Low-Poly 3D Master Orchestrator for SoarT: The Cursed Voyage
 *
 * Lifecycle & Hardware Protection Architecture:
 *  - 'loading'    : Staged preloader fetches saved SQLite state + preloads all core Cabin/Deck/Coast GLBs
 *                   with a real progress bar and ZERO continuous GPU rendering.
 *  - 'ready_gate' : Engine compiled & ready at 0 FPS — waits explicitly for the user to click
 *                   "Board the Carybrl" so restored browser tabs NEVER burn GPU unattended!
 *  - 'active'     : Live 3D rendering at normal 60 FPS or Eco Sail 30 FPS cap (persisted).
 *  - 'bg_sleep'   : 0-FPS Background Sail (automatic on tab hide OR manual from Cursed Staff!) —
 *                   cancels requestAnimationFrame so GPU rests completely at 0 FPS while a quiet
 *                   wall-clock timer keeps advancing active_seconds, Diary entries, and pulsing Orbs!
 *  - 'severed'    : Complete Hard Shutdown ("Send Dead") — saves progress -> cancels all timers & rAF ->
 *                   closes AudioContext & cinema narrator -> disposes EVERY geometry/material/texture
 *                   & GLB cache -> invokes WEBGL_lose_context so Intel UHD 620 drops immediately to idle!
 */

import { THREE, initModelRegistry, preloadModels, clearModelCache } from './model_loader.js';
import {
  DAY_SECONDS,
  CYCLE_DAYS,
  ORB_EVENTS,
  DRIFT_DIARY_SCHEDULE,
  VINYL_RECORDS,
  getRegionForDay,
  interpolateLore,
} from './lore_data.js';
import { SoarTAudioEngine } from './audio_engine.js';
import { Scene3DWorld } from './scene3d_world.js';
import { Scene3DShip } from './scene3d_ship.js';
import { Scene3DCinema } from './scene3d_cinema.js';
import { Scene3DPrologue } from './scene3d_prologue.js';
import { CabinRenderer } from './cabin_renderer.js';
import { DiaryRenderer } from './diary_renderer.js';
import { MapRenderer } from './map_renderer.js';
import { StaffOverlay } from './staff_overlay.js';

const BOOT = (typeof window !== 'undefined' && window.SOART_BOOT) || {
  devMode: false,
  apiUrl: '/soart/api.php',
  gatewayUrl: '/',
  daySeconds: DAY_SECONDS,
};

const CABIN_PRELOAD_GLBS = [
  'carybrl_cabin_interior.glb',
  'relic_cursed_diary.glb',
  'relic_special_compass.glb',
  'relic_thread_of_time.glb',
  'relic_gramophone.glb',
  'relic_magic_orbs.glb',
  'prop_brass_lantern.glb',
  'char_captain.glb',
  'relic_cursed_staff.glb',
];

const WORLD_PRELOAD_GLBS = [
  'carybrl_bow_deck.glb',
  'carybrl_stern_deck.glb',
  'carybrl_ship_full.glb',
  'char_vice_captain_human.glb',
  'coast_beach_terrace.glb',
  'coast_cliff_bay.glb',
  'coast_headland_arch.glb',
  'coast_distant_mountains.glb',
  'wildlife_seagull.glb',
  'landmark_wake_lighthouse.glb',
  'landmark_trade_pier.glb',
  'buildings_z1_human.glb',
  'prop_rowboat_skiff.glb',
  'char_wg_soldier_and_admiral.glb',
  'prop_blade_of_justice.glb',
];

export class SoarTEngine {
  constructor() {
    this.canvas3d = document.getElementById('soart-3d');
    this.canvas2d = document.getElementById('soart-stage');
    this.ctx = this.canvas2d.getContext('2d');
    this.veil = document.getElementById('soart-veil');

    // Lifecycle UI screens (0% GPU HTML/CSS overlays)
    this.loaderEl = document.getElementById('soart-loader');
    this.loaderSub = document.getElementById('loader-voyage-sub');
    this.loaderBar = document.getElementById('loader-bar');
    this.loaderStatus = document.getElementById('loader-status');
    this.loaderBoardBtn = document.getElementById('loader-btn-board');
    this.loaderNewBtn = document.getElementById('loader-btn-new');
    this.loaderReplayRow = document.getElementById('loader-replay-row');
    this.loaderReplayBtn = document.getElementById('loader-btn-replay');
    this.loaderConfirmBox = document.getElementById('loader-confirm');
    this.loaderConfirmNewBtn = document.getElementById('loader-btn-confirm-new');
    this.loaderCancelNewBtn = document.getElementById('loader-btn-cancel-new');
    this.loaderExitBtn = document.getElementById('loader-btn-exit');

    this.bgVeilEl = document.getElementById('soart-bg-veil');
    this.bgStatusEl = document.getElementById('bg-sail-status');
    this.bgWakeBtn = document.getElementById('bg-btn-wake');
    this.bgSeverBtn = document.getElementById('bg-btn-sever');
    this.bgGatewayBtn = document.getElementById('bg-btn-gateway');

    this.deadEl = document.getElementById('soart-dead-screen');
    this.deadMetaEl = document.getElementById('dead-saved-meta');
    this.deadReawakenBtn = document.getElementById('dead-btn-reawaken');
    this.deadGatewayBtn = document.getElementById('dead-btn-gateway');

    // Engine lifecycle: 'loading' | 'ready_gate' | 'active' | 'bg_sleep' | 'severed'
    this.lifecycle = 'loading';
    this.manualBgSleep = false;
    this.rafId = null;
    this.bgTickTimer = null;
    this.bgLastWallMs = 0;

    // Eco Sail 30 FPS Cap (persisted cleanly in localStorage)
    let savedEco = false;
    try { savedEco = localStorage.getItem('soart_eco_sail') === '1'; } catch (_) {}
    this.ecoSail = savedEco;
    this.lastRenderTs = 0;
    this.currentFps = 0;
    this._fpsSamples = 0;
    this._fpsAccumMs = 0;

    // Subsystems initialized during staged preloader (NOT before!)
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.ship3d = null;
    this.world3d = null;
    this.cinema3d = null;
    this.prologue3d = null;

    // Audio & Diegetic Overlays
    this.audio = new SoarTAudioEngine();
    this.cabinOverlay = new CabinRenderer();
    this.diary = new DiaryRenderer();
    this.mapOverlay = new MapRenderer();
    this.staffOverlay = new StaffOverlay({
      apiUrl: BOOT.apiUrl,
      onClose: () => {
        if (this.focusMode === 'staff') this.focusMode = 'none';
      },
      onToggleEco: () => this._toggleEcoSail(),
      onEnterBackgroundSail: () => this._enterBackgroundSleep(true),
      onSeverDead: () => this._severEngine(false),
      onExitGateway: () => this._severEngine(true),
      getEngineStats: () => this._getEngineStats(),
    });

    // Canonical hydrated state from SQLite
    this.state = {
      cycle_number: 1,
      active_seconds: 0,
      day: 0,
      thread_tipped: false,
      active_view: 1, // 1=Cabin, 2=Bow, 3=Stern, 4=Side
      active_record: 0,
      knot_unraveled: false,
      submerged: false,
      ship_scarring: 0,
    };
    this.cast = {};
    this.orbs = {};
    this.diaryEntries = [];

    // Diegetic focus overlays ('none' | 'diary' | 'map' | 'compass' | 'orb_shelf' | 'staff')
    this.focusMode = 'none';

    // Pointer & subtle smooth parallax
    this.mouseX = 0.5;
    this.mouseY = 0.5;
    this.parX = 0;
    this.parY = 0;

    // Runtime timing
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.t = 0;
    this.lastFrame = 0;
    this.syncAccum = 0;
    this.pendingSyncOrbs = {};
    this.pendingSyncDiary = [];
    this.resetInFlight = false;
    this.devStatusEl = null;
    this._cinemaBg = new THREE.Color();
    this._resizeBound = () => this._resize();
  }

  _setLoadProgress(pct, label) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (this.loaderBar) this.loaderBar.style.width = `${clamped}%`;
    if (this.loaderStatus) this.loaderStatus.textContent = `${label} (${clamped}%)`;
  }

  async start() {
    this._bindGateButtons();
    this._setLoadProgress(6, 'Reading the persistent voyage log...');

    // Stage 1: Fetch real saved voyage state + 3D Studio manifest/overrides registry (0% GPU!)
    await Promise.all([
      initModelRegistry(),
      fetch(`${BOOT.apiUrl}?action=state`, { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && data.ok) this._applySnapshot(data);
        })
        .catch(() => {}),
    ]);

    // In normal mode (never ?dev=1), reconcile client safety checkpoint if tab closed mid-sync!
    // Require matching day_seconds scale so stale 9000s/day checkpoints never overwrite migrated 288s/day progress!
    if (!BOOT.devMode) {
      try {
        const raw = localStorage.getItem('soart_safe_checkpoint');
        if (raw) {
          const cp = JSON.parse(raw);
          if (cp && cp.cycle_number === this.state.cycle_number &&
              cp.day_seconds === DAY_SECONDS &&
              typeof cp.active_seconds === 'number' &&
              cp.active_seconds > this.state.active_seconds &&
              cp.active_seconds - this.state.active_seconds < 120) {
            this.state.active_seconds = cp.active_seconds;
            this.state.day = this.state.active_seconds / DAY_SECONDS;
            this._syncToServer(false);
          }
        }
      } catch (_) {}
    }

    this._evaluateMilestones(false);

    const reg = getRegionForDay(this.state.day, this.state.submerged);
    const dNum = Math.min(25, Math.max(1, Math.floor(this.state.day) + 1));
    if (this.loaderSub) {
      const modeTag = BOOT.devMode ? 'Sandbox • ' : '';
      this.loaderSub.textContent = `${modeTag}Loop ${this.state.cycle_number} • Day ${dNum} of 25 (${this.state.day.toFixed(2)}) • ${reg.name}`;
    }

    // Stage 2: Preload Cabin, 6 Relics (including Cursed Staff!) & Captain GLBs into cache
    this._setLoadProgress(16, 'Forging the Carybrl Cabin, Relics & Cursed Staff...');
    await preloadModels(CABIN_PRELOAD_GLBS, (done, total) => {
      this._setLoadProgress(16 + (done / total) * 42, `Forging Cabin & Relics (${done}/${total})...`);
    });

    if (this.lifecycle === 'severed') return;

    // Stage 3: Preload Decks, Coastline Tiles & Ocean Wildlife GLBs
    this._setLoadProgress(60, 'Charting the Decks, Horizon & Wanderyl Coastline...');
    await preloadModels(WORLD_PRELOAD_GLBS, (done, total) => {
      this._setLoadProgress(60 + (done / total) * 28, `Charting Coastline & Decks (${done}/${total})...`);
    });

    if (this.lifecycle === 'severed') return;

    // Stage 4: Construct Three.js r160 WebGLRenderer + Subsystems & Compile Shaders via 1 single warm-up frame!
    this._setLoadProgress(92, 'Assembling 3D world & compiling shaders...');
    this._init3DSubsystems();
    this._resize();
    window.addEventListener('resize', this._resizeBound);
    this._bindInputs();

    // Await core Cabin + Relics + Cursed Staff mounting cleanly (capped at 3.5s so nothing can ever hang!)
    await Promise.race([
      this.ship3d.coreReadyPromise.catch(() => {}),
      new Promise((r) => setTimeout(r, 3500)),
    ]);
    if (this.lifecycle === 'severed') return;

    // Render 1 single silent warm-up frame so GPU shaders compile BEFORE entering, then STOP at 0 FPS!
    this._renderOneFrame(0.016);
    this._setLoadProgress(100, 'Vessel ready — engine resting at 0 FPS until you board');

    this.lifecycle = 'ready_gate';
    const hasProgress = (this.state.active_seconds || 0) > 3.0 || (this.state.cycle_number || 1) > 1;
    if (this.loaderBoardBtn) {
      this.loaderBoardBtn.disabled = false;
      this.loaderBoardBtn.textContent = BOOT.devMode
        ? (hasProgress ? 'Continue Sandbox' : 'Begin Sandbox Voyage')
        : (hasProgress ? 'Continue Voyage' : 'Begin the Voyage');
    }
    if (this.loaderNewBtn && hasProgress) {
      this.loaderNewBtn.classList.remove('hidden');
    }
    if (this.loaderReplayRow && hasProgress) {
      this.loaderReplayRow.classList.remove('hidden');
    }
  }

  _init3DSubsystems() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas3d,
      antialias: true,
      alpha: false,
      powerPreference: 'default',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    if ('outputColorSpace' in this.renderer && THREE.SRGBColorSpace) {
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(54, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 700);

    // Core 3D Subsystems (Cabin/Ship FIRST so Cabin & Cursed Staff mount instantaneously from preloaded cache!)
    this.ship3d = new Scene3DShip(this.scene);
    this.world3d = new Scene3DWorld(this.scene);
    this.cinema3d = new Scene3DCinema(this.scene);
    this.prologue3d = new Scene3DPrologue(this.scene);
  }

  _bindGateButtons() {
    if (this.loaderBoardBtn) {
      this.loaderBoardBtn.addEventListener('click', () => {
        if (this.lifecycle !== 'ready_gate') return;
        const isFreshDay0 = (this.state.active_seconds || 0) <= 3.0 && (this.state.cycle_number || 1) <= 1;
        this._enterActiveVoyage({ playPrologue: isFreshDay0, forceCabinView: isFreshDay0 });
      });
    }
    if (this.loaderNewBtn) {
      this.loaderNewBtn.addEventListener('click', () => {
        if (this.lifecycle !== 'ready_gate') return;
        if (this.loaderConfirmBox) this.loaderConfirmBox.classList.remove('hidden');
      });
    }
    if (this.loaderCancelNewBtn) {
      this.loaderCancelNewBtn.addEventListener('click', () => {
        if (this.loaderConfirmBox) this.loaderConfirmBox.classList.add('hidden');
      });
    }
    if (this.loaderConfirmNewBtn) {
      this.loaderConfirmNewBtn.addEventListener('click', async () => {
        if (this.lifecycle !== 'ready_gate') return;
        this.loaderConfirmNewBtn.disabled = true;
        this.loaderConfirmNewBtn.textContent = 'Resetting to Day 0...';
        await this._startFreshFromBeginning();
      });
    }
    if (this.loaderReplayBtn) {
      this.loaderReplayBtn.addEventListener('click', () => {
        if (this.lifecycle !== 'ready_gate') return;
        this._enterActiveVoyage({ playPrologue: true, forceCabinView: false });
      });
    }
    if (this.loaderExitBtn) {
      this.loaderExitBtn.addEventListener('click', () => {
        this._severEngine(true);
      });
    }
    if (this.bgWakeBtn) {
      this.bgWakeBtn.addEventListener('click', () => {
        this._wakeFromBackgroundSleep();
      });
    }
    if (this.bgSeverBtn) {
      this.bgSeverBtn.addEventListener('click', () => {
        this._severEngine(false);
      });
    }
    if (this.bgGatewayBtn) {
      this.bgGatewayBtn.addEventListener('click', () => {
        this._severEngine(true);
      });
    }
    if (this.deadReawakenBtn) {
      this.deadReawakenBtn.addEventListener('click', () => {
        window.location.reload();
      });
    }
    if (this.deadGatewayBtn) {
      this.deadGatewayBtn.addEventListener('click', () => {
        window.location.href = BOOT.gatewayUrl || '/';
      });
    }
  }

  async _startFreshFromBeginning() {
    if (BOOT.devMode) {
      // Sandbox-only reset to Loop 1 • Day 0 • Cabin View (NEVER touches real soart.db!)
      this.state.cycle_number = 1;
      this.state.active_seconds = 0;
      this.state.day = 0;
      this.state.active_view = 1;
      this.state.active_record = 0;
      this.state.thread_tipped = false;
      this.state.knot_unraveled = false;
      this.state.submerged = false;
      this.state.ship_scarring = 0;
      this.orbs = {};
      this.diaryEntries = [];
      this.diary.spreadIndex = 0;
      this._evaluateMilestones(false);
    } else {
      try {
        localStorage.removeItem('soart_safe_checkpoint');
        const res = await fetch(`${BOOT.apiUrl}?action=new_voyage`, { method: 'POST' });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok) {
            this._applySnapshot(data);
            this.pendingSyncOrbs = {};
            this.pendingSyncDiary = [];
            this.diary.spreadIndex = 0;
          }
        }
      } catch (_) {}
    }
    this.state.active_view = 1;
    this._enterActiveVoyage({ playPrologue: true, forceCabinView: true });
  }

  _playOpeningPrologue(forceCabinView = true) {
    if (!this.prologue3d) return;
    if (this.focusMode === 'staff') this.staffOverlay.close(true);
    this.focusMode = 'none';
    if (forceCabinView) this.state.active_view = 1;
    this.prologue3d.play(this.cast, this.audio, () => {
      if (this.lifecycle === 'severed') return;
      if (forceCabinView) {
        this.state.active_view = 1;
        this._syncToServer(false);
      }
      if (this.veil) {
        this.veil.style.opacity = '0.32';
        setTimeout(() => {
          if (this.veil) this.veil.style.opacity = '0';
        }, 120);
      }
    });
  }

  _enterActiveVoyage(opts = {}) {
    if (this.lifecycle === 'severed') return;
    this.lifecycle = 'active';
    this.audio.unlock();

    if (opts.forceCabinView) {
      this.state.active_view = 1;
    }

    if (BOOT.devMode && !this.devStatusEl) {
      this._mountDevHarness();
    }

    if (this.loaderEl) {
      this.loaderEl.style.opacity = '0';
      setTimeout(() => {
        if (this.loaderEl) this.loaderEl.classList.add('hidden');
      }, 620);
    }

    if (opts.playPrologue && this.prologue3d) {
      this._playOpeningPrologue(!!opts.forceCabinView);
    }

    requestAnimationFrame(() => {
      if (this.veil) this.veil.style.opacity = '0';
    });

    this.lastFrame = performance.now();
    this.lastRenderTs = 0;
    this._scheduleNextFrame();
  }

  _scheduleNextFrame() {
    if (this.lifecycle !== 'active') return;
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame((ts) => {
      this.rafId = null;
      this._loop(ts);
    });
  }

  _toggleEcoSail() {
    this.ecoSail = !this.ecoSail;
    try { localStorage.setItem('soart_eco_sail', this.ecoSail ? '1' : '0'); } catch (_) {}
    return this.ecoSail;
  }

  /**
   * 0-FPS Background Sail:
   *  - Cancels requestAnimationFrame completely so GPU load drops to 0 FPS!
   *  - Suspends Web Audio gently to preserve CPU & battery.
   *  - Keeps advancing active_seconds, Diary drift entries & pulsing Orb unlocks on a quiet 1s timer!
   */
  _enterBackgroundSleep(isManual = false) {
    if (this.lifecycle === 'severed' || this.lifecycle === 'loading' || this.lifecycle === 'ready_gate') return;
    if (this.lifecycle === 'bg_sleep') {
      if (isManual) {
        this.manualBgSleep = true;
        if (this.bgVeilEl) this.bgVeilEl.classList.remove('hidden');
      }
      return;
    }

    this.lifecycle = 'bg_sleep';
    this.manualBgSleep = !!isManual;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.currentFps = 0;
    this.audio.suspendQuietly();
    this._syncToServer(false);

    if (isManual && this.bgVeilEl) {
      this._updateBgSleepReadout();
      this.bgVeilEl.classList.remove('hidden');
    }

    this.bgLastWallMs = performance.now();
    this.bgSyncAccum = 0;
    if (this.bgTickTimer) clearInterval(this.bgTickTimer);
    this.bgTickTimer = setInterval(() => this._backgroundTick(), 1000);
  }

  _backgroundTick() {
    if (this.lifecycle !== 'bg_sleep') return;
    const now = performance.now();
    // Use real wall-clock delta (capped at 65s per tick in case laptop suspended) so Chrome/Firefox tab throttling never skews voyage time!
    const rawElapsed = Math.max(0, (now - this.bgLastWallMs) / 1000);
    this.bgLastWallMs = now;
    const dt = Math.min(65, rawElapsed);

    if (!this.state.thread_tipped && !this.resetInFlight) {
      this.state.active_seconds = Math.min(DAY_SECONDS * CYCLE_DAYS, this.state.active_seconds + dt);
      this.state.day = this.state.active_seconds / DAY_SECONDS;
      this._evaluateMilestones(false); // Silently appends Diary notes & marks new Orbs 'pulsing' without firing cinema!
      this.bgSyncAccum += dt;
      if (this.bgSyncAccum >= 15) {
        this.bgSyncAccum = 0;
        this._syncToServer(false);
      }
    }

    if (this.manualBgSleep) {
      this._updateBgSleepReadout();
    }
  }

  _updateBgSleepReadout() {
    if (!this.bgStatusEl) return;
    const reg = getRegionForDay(this.state.day, this.state.submerged);
    const dNum = Math.min(25, Math.max(1, Math.floor(this.state.day) + 1));
    const stTag = this.state.thread_tipped ? ' • Stasis (Clock Frozen)' : ' • Advancing Quietly';
    this.bgStatusEl.textContent = `Loop ${this.state.cycle_number} • Day ${dNum} of 25 (${this.state.day.toFixed(2)}) • ${reg.name}${stTag}`;
  }

  _wakeFromBackgroundSleep() {
    if (this.lifecycle !== 'bg_sleep') return;
    // Catch up any final fractional second before waking 3D
    this._backgroundTick();
    if (this.bgTickTimer) {
      clearInterval(this.bgTickTimer);
      this.bgTickTimer = null;
    }
    this.manualBgSleep = false;
    if (this.bgVeilEl) this.bgVeilEl.classList.add('hidden');

    this.lifecycle = 'active';
    this.audio.resumeFromSleep();
    this._syncToServer(false);
    this.lastFrame = performance.now();
    this.lastRenderTs = 0;
    this._scheduleNextFrame();
  }

  /**
   * COMPLETE HARD ENGINE SHUTDOWN ("Send It Dead"):
   *  - Saves voyage progress atomically -> halts rAF & all timers -> closes AudioContext & narrator ->
   *    disposes EVERY Three.js geometry/material/texture & GLB cache -> invokes WEBGL_lose_context ->
   *    leaves a static 0%-GPU / 0%-CPU dormant screen (or navigates cleanly back to Gateway).
   */
  _severEngine(navigateToGateway = false) {
    const wasBooted = this.lifecycle === 'active' || this.lifecycle === 'bg_sleep';
    this.lifecycle = 'severed';

    // 1. Stop every loop & interval immediately
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.bgTickTimer) {
      clearInterval(this.bgTickTimer);
      this.bgTickTimer = null;
    }
    this.staffOverlay.close(true);
    window.removeEventListener('resize', this._resizeBound);

    // 2. Persist real voyage progress cleanly (NEVER loses progress; NEVER mutates in ?dev=1!)
    if (wasBooted && !BOOT.devMode) {
      this._beaconPause(false);
    }

    // 3. Hard-kill all audio (Web Audio Context + MSpot stream + Cinema & Prologue Narrators!)
    try {
      if (this.cinema3d && typeof this.cinema3d._stopVoiceClip === 'function') {
        this.cinema3d._stopVoiceClip();
      }
      if (this.prologue3d && typeof this.prologue3d._stopAudio === 'function') {
        this.prologue3d._stopAudio();
      }
      this.audio.shutdown();
    } catch (_) {}

    // 4. Dispose EVERY Three.js GPU resource + GLB cache + force WEBGL_lose_context!
    try {
      if (this.ship3d) {
        if (this.ship3d._posterTex) this.ship3d._posterTex.dispose();
        if (this.ship3d._wallMapTex) this.ship3d._wallMapTex.dispose();
      }
      if (this.scene) {
        this.scene.traverse((obj) => {
          if (obj.isMesh || obj.isPoints || obj.isLine) {
            if (obj.geometry) obj.geometry.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (!m) continue;
              for (const k of Object.keys(m)) {
                const v = m[k];
                if (v && v.isTexture) v.dispose();
              }
              m.dispose();
            }
          }
        });
        while (this.scene.children.length > 0) {
          this.scene.remove(this.scene.children[0]);
        }
      }
      clearModelCache();

      if (this.renderer) {
        if (this.renderer.renderLists) this.renderer.renderLists.dispose();
        this.renderer.dispose();
        if (typeof this.renderer.forceContextLoss === 'function') {
          this.renderer.forceContextLoss();
        }
        this.renderer = null;
      }
    } catch (_) {}

    this.scene = null;
    this.world3d = null;
    this.ship3d = null;
    this.cinema3d = null;
    this.prologue3d = null;

    // 5. Hide canvases & clear 2D surface completely
    if (this.ctx) this.ctx.clearRect(0, 0, this.W, this.H);
    if (this.canvas3d) this.canvas3d.style.display = 'none';
    if (this.canvas2d) this.canvas2d.style.display = 'none';
    if (this.loaderEl) this.loaderEl.classList.add('hidden');
    if (this.bgVeilEl) this.bgVeilEl.classList.add('hidden');
    if (this.veil) this.veil.style.opacity = '0';

    if (navigateToGateway) {
      window.location.href = BOOT.gatewayUrl || '/';
      return;
    }

    // Show calm 0%-GPU / 0%-CPU static dormant screen!
    if (this.deadMetaEl) {
      const reg = getRegionForDay(this.state.day, this.state.submerged);
      const dNum = Math.min(25, Math.max(1, Math.floor(this.state.day) + 1));
      this.deadMetaEl.textContent = `Saved: Loop ${this.state.cycle_number} • Day ${dNum} of 25 (${this.state.day.toFixed(2)}) • ${reg.name} • GPU Context Released`;
    }
    if (this.deadEl) this.deadEl.classList.remove('hidden');
  }

  _getEngineStats() {
    const info = this.renderer && this.renderer.info;
    return {
      fps: this.currentFps,
      eco: this.ecoSail,
      calls: info && info.render ? info.render.calls : 0,
      triangles: info && info.render ? info.render.triangles : 0,
      geometries: info && info.memory ? info.memory.geometries : 0,
      textures: info && info.memory ? info.memory.textures : 0,
    };
  }

  _openStaffMenu() {
    if (this.lifecycle !== 'active') return;
    if ((this.cinema3d && this.cinema3d.active) || (this.prologue3d && this.prologue3d.active)) return;
    const region = getRegionForDay(this.state.day, this.state.submerged);
    this.focusMode = 'staff';
    this.ship3d.hoveredRelicId = null;
    this.canvas2d.classList.remove('clickable');
    this.audio.playOrbCue('enter');
    this.staffOverlay.open(this.state, region, this.ecoSail);
  }

  _applySnapshot(data) {
    if (data.state) this.state = { ...this.state, ...data.state };
    if (data.cast) this.cast = data.cast;
    if (data.orbs) this.orbs = data.orbs;
    if (Array.isArray(data.diary)) this.diaryEntries = data.diary;
    this.state.day = this.state.active_seconds / DAY_SECONDS;
    this.audio.recordIdx = this.state.active_record || 0;
  }

  _resize() {
    if (!this.renderer || !this.camera) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = window.innerWidth;
    this.H = window.innerHeight;

    this.renderer.setSize(this.W, this.H, false);
    this.camera.aspect = this.W / Math.max(1, this.H);
    this.camera.updateProjectionMatrix();

    this.canvas2d.width = Math.floor(this.W * dpr);
    this.canvas2d.height = Math.floor(this.H * dpr);
    this.canvas2d.style.width = `${this.W}px`;
    this.canvas2d.style.height = `${this.H}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _bindInputs() {
    window.addEventListener('mousemove', (e) => {
      if (this.lifecycle !== 'active') return;
      this.mouseX = e.clientX / Math.max(1, this.W);
      this.mouseY = e.clientY / Math.max(1, this.H);

      if (this.prologue3d && this.prologue3d.active) {
        const overSkip = this.prologue3d.hitTestSkip(e.clientX, e.clientY);
        this.prologue3d._skipHovered = overSkip;
        this.canvas2d.classList.toggle('clickable', overSkip);
        return;
      }
      if (this.cinema3d.active || this.focusMode === 'staff') {
        this.ship3d.hoveredRelicId = null;
        this.cabinOverlay.hoveredId = null;
        this.canvas2d.classList.remove('clickable');
        return;
      }
      if (this.focusMode === 'orb_shelf') {
        const hit = this.cabinOverlay.hitTest(e.clientX, e.clientY, true);
        this.cabinOverlay.hoveredId = hit ? hit.id : null;
        this.ship3d.hoveredRelicId = null;
        this.canvas2d.classList.toggle('clickable', !!hit);
        return;
      }
      if (this.focusMode !== 'none') {
        this.ship3d.hoveredRelicId = null;
        this.cabinOverlay.hoveredId = null;
        this.canvas2d.classList.toggle('clickable', this.focusMode === 'diary' || this.focusMode === 'map');
        return;
      }
      const view = this.state.active_view || 1;
      if (view === 2 && this.ship3d.spyglassActive) {
        this.ship3d.hoveredRelicId = null;
        this.canvas2d.classList.add('clickable');
        return;
      }
      const hitId = this.ship3d.hitTestActiveView(e.clientX, e.clientY, this.W, this.H, this.camera, view);
      this.ship3d.hoveredRelicId = hitId;
      this.canvas2d.classList.toggle('clickable', !!hitId);
    });

    this.canvas2d.addEventListener('click', (e) => {
      if (this.lifecycle !== 'active') return;
      this.audio.unlock();
      const x = e.clientX;
      const y = e.clientY;

      if (this.prologue3d && this.prologue3d.active) {
        if (this.prologue3d.hitTestSkip(x, y)) {
          this.prologue3d.requestSkip();
        }
        return;
      }
      if (this.cinema3d.active) {
        this.cinema3d.requestExit();
        return;
      }

      if (this.focusMode === 'staff') return;

      if (this.focusMode === 'diary') {
        const act = this.diary.handleClick(x, y, this.audio);
        if (act === 'close') this.focusMode = 'none';
        return;
      }

      if (this.focusMode === 'map') {
        const act = this.mapOverlay.handleClick(x, y);
        if (act === 'close') this.focusMode = 'none';
        return;
      }

      if (this.focusMode === 'compass') {
        this.focusMode = 'none';
        return;
      }

      if (this.focusMode === 'orb_shelf') {
        const hit = this.cabinOverlay.hitTest(x, y, true);
        if (hit && hit.orbId) {
          this._playOrbById(hit.orbId, false);
        } else {
          this.focusMode = 'none';
          this.cabinOverlay.hoveredId = null;
        }
        return;
      }

      const view = this.state.active_view || 1;
      const region = getRegionForDay(this.state.day, this.state.submerged);

      // Clicking anywhere while peering through the Bow Brass Spyglass smoothly lowers it!
      if (view === 2 && this.ship3d.spyglassActive) {
        this.ship3d.spyglassActive = false;
        this.audio.playDeckFoley('spyglass', region.zone);
        return;
      }

      const targetId = this.ship3d.hitTestActiveView(x, y, this.W, this.H, this.camera, view);
      if (targetId) {
        if (targetId === 'diary') {
          this.focusMode = 'diary';
          this.diary.onOpen(this.state.knot_unraveled);
          this.audio.playOrbCue('page');
        } else if (targetId === 'compass' || targetId === 'stern_compass') {
          this.focusMode = 'compass';
          this.audio.playOrbCue('enter');
        } else if (targetId === 'thread_of_time') {
          this._toggleThreadOfTime();
        } else if (targetId === 'record_player') {
          const nextRec = this.audio.cycleRecord();
          this.state.active_record = nextRec;
          this._syncToServer(false);
        } else if (targetId === 'orb_shelf') {
          this.focusMode = 'orb_shelf';
          this.cabinOverlay.hoveredId = null;
          this.audio.playOrbCue('enter');
        } else if (targetId === 'wall_map') {
          this.focusMode = 'map';
          this.mapOverlay.onOpen();
          this.audio.playOrbCue('page');
        } else if (targetId === 'cursed_staff') {
          this._openStaffMenu();
        } else if (targetId === 'side_cabin_windows') {
          this.audio.playOrbCue('enter');
          this._switchView(1);
        } else {
          this.ship3d.triggerDeckAction(targetId, this.world3d, region, this.audio);
        }
        return;
      }

      // View 4 Side Profile: clicking open ocean water creates expanding ripples (+ Z3 cyan bloom / Z1 dolphin coax!)
      if (view === 4) {
        const oceanPt = this.ship3d.raycastOceanPoint(x, y, this.W, this.H, this.camera);
        if (oceanPt && this.world3d.triggerWaterRipple) {
          this.world3d.triggerWaterRipple(oceanPt.x, oceanPt.z, region);
          this.audio.playDeckFoley('splash', region.zone);
        }
      }
    });

    this.canvas2d.addEventListener('wheel', (e) => {
      if (this.lifecycle !== 'active') return;
      if (this.focusMode === 'diary') {
        this.diary.flipSpread(e.deltaY > 0 ? 1 : -1, this.audio);
      } else if (this.state.active_view === 1 && this.ship3d.hoveredRelicId === 'record_player') {
        this.audio.adjustVolume(e.deltaY > 0 ? -0.07 : 0.07);
      } else if (this.state.active_view === 4 && this.focusMode === 'none' && !this.cinema3d.active) {
        this.ship3d.adjustSideZoom(e.deltaY > 0 ? 0.10 : -0.10);
      }
    }, { passive: true });

    // Right-click quietly cycles the 4 Camera Views (Cabin -> Bow -> Stern -> Side) with zero HUD chrome
    this.canvas2d.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.lifecycle !== 'active') return;
      this.audio.unlock();
      if (this.prologue3d && this.prologue3d.active) {
        this.prologue3d.requestSkip();
        return;
      }
      if (this.cinema3d.active) {
        this.cinema3d.requestExit();
        return;
      }
      if (this.focusMode === 'staff') {
        this.staffOverlay.close();
        return;
      }
      if (this.focusMode !== 'none') {
        this.focusMode = 'none';
        return;
      }
      this._switchView((this.state.active_view % 4) + 1);
    });

    window.addEventListener('keydown', (e) => {
      if (this.lifecycle !== 'active') return;
      this.audio.unlock();

      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        if (this.cinema3d.active || (this.prologue3d && this.prologue3d.active)) return;
        if (this.focusMode === 'staff') this.staffOverlay.close();
        this.focusMode = 'none';
        this._switchView(parseInt(e.key, 10));
        return;
      }
      if (e.key === 'ArrowLeft' && this.focusMode === 'diary') {
        this.diary.flipSpread(-1, this.audio);
        return;
      }
      if (e.key === 'ArrowRight' && this.focusMode === 'diary') {
        this.diary.flipSpread(1, this.audio);
        return;
      }
      if (e.key === ' ' && !this.cinema3d.active && !(this.prologue3d && this.prologue3d.active) && this.focusMode === 'none') {
        e.preventDefault();
        this._toggleThreadOfTime();
        return;
      }
      if ((e.key === 'm' || e.key === 'M') && this.focusMode !== 'staff') {
        this.audio.toggleMute();
        return;
      }
      if (e.key === 'Escape') {
        if (this.prologue3d && this.prologue3d.active) {
          this.prologue3d.requestSkip();
          return;
        }
        if (this.cinema3d.active) {
          this.cinema3d.requestExit();
          return;
        }
        if (this.state.active_view === 2 && this.ship3d && this.ship3d.spyglassActive) {
          this.ship3d.spyglassActive = false;
          this.audio.playDeckFoley('spyglass', 1);
          return;
        }
        if (this.focusMode === 'staff') {
          this.staffOverlay.close();
          return;
        }
        if (this.focusMode !== 'none') {
          this.focusMode = 'none';
          return;
        }
        // Pressing Escape from any view summons the Cursed Staff Vitals & Engine Exit Menu cleanly!
        this._openStaffMenu();
      }
    });

    // AUTOMATIC 0-FPS BACKGROUND SAIL ON TAB HIDE -> AUTOMATIC RESUME AT NORMAL/ECO FPS ON RETURN!
    document.addEventListener('visibilitychange', () => {
      if (this.lifecycle === 'severed' || this.lifecycle === 'loading' || this.lifecycle === 'ready_gate') return;
      if (document.hidden) {
        if (this.lifecycle === 'active') {
          this._enterBackgroundSleep(false);
        }
      } else {
        // Automatically return to active 3D rendering unless user explicitly chose manual 0-FPS Background Sail!
        if (this.lifecycle === 'bg_sleep' && !this.manualBgSleep) {
          this._wakeFromBackgroundSleep();
        }
      }
    });

    window.addEventListener('pagehide', () => {
      if (this.lifecycle === 'active' || this.lifecycle === 'bg_sleep') this._beaconPause(false);
    });
    window.addEventListener('beforeunload', () => {
      if (this.lifecycle === 'active' || this.lifecycle === 'bg_sleep') this._beaconPause(false);
    });
  }

  _switchView(v) {
    if (this.state.active_view === v) return;
    this.veil.style.opacity = '0.46';
    setTimeout(() => {
      if (this.lifecycle === 'severed') return;
      this.state.active_view = v;
      this.veil.style.opacity = '0';
      this._syncToServer(false);
    }, 160);
  }

  _toggleThreadOfTime() {
    this.state.thread_tipped = !this.state.thread_tipped;
    this.audio.playOrbCue('hourglass');
    this._syncToServer(false);
  }

  _playOrbById(orbId, isLiveTrigger = false) {
    const orb = ORB_EVENTS.find((o) => o.id === orbId);
    if (!orb || !this.cinema3d) return;

    if (this.focusMode === 'staff') this.staffOverlay.close(true);
    this.focusMode = 'none';
    this.orbs[orb.id] = {
      status: 'watched',
      unlocked_at: (this.orbs[orb.id] && this.orbs[orb.id].unlocked_at) ?? this.state.day,
      watched_at: this.state.day,
      watch_count: ((this.orbs[orb.id] && this.orbs[orb.id].watch_count) || 0) + 1,
    };
    this.pendingSyncOrbs[orb.id] = this.orbs[orb.id];
    this._unlockOrbDiaryEntries(orb);
    this._syncToServer(false);

    this.cinema3d.play(orb, this.cast, this.audio, (doneOrb) => {
      if (!doneOrb || this.lifecycle === 'severed') return;
      if (doneOrb.unravelsKnot && !this.state.knot_unraveled) {
        this.state.knot_unraveled = true;
        this.diary.triggerKnotSmokeBurst(this.W, this.H);
        this._syncToServer(false);
      }
      if (doneOrb.setsSubmerged && !this.state.submerged) {
        this.state.submerged = true;
        this._syncToServer(false);
      }
      if (doneOrb.setsScarring && this.state.ship_scarring < doneOrb.setsScarring) {
        this.state.ship_scarring = doneOrb.setsScarring;
        this._syncToServer(false);
      }
      if (doneOrb.triggersReset && isLiveTrigger) {
        this._triggerWakeUpReset();
      }
    });
  }

  _unlockOrbDiaryEntries(orb) {
    const addEntry = (spec) => {
      if (!spec) return;
      if (this.diaryEntries.some((d) => d.entry_key === spec.key)) return;
      const entry = {
        leaf_index: spec.leaf,
        layer_type: spec.layer,
        entry_key: spec.key,
        content_text: interpolateLore(spec.text, this.cast),
        unlocked_at_day: this.state.day,
      };
      this.diaryEntries.push(entry);
      this.pendingSyncDiary.push(entry);
    };
    addEntry(orb.diaryEcho);
    addEntry(orb.diaryMargin);
    addEntry(orb.diarySketch);
  }

  _evaluateMilestones(allowLiveCinema = true) {
    const day = this.state.day;

    for (const item of DRIFT_DIARY_SCHEDULE) {
      if (day >= item.day && !this.diaryEntries.some((d) => d.entry_key === item.key)) {
        const entry = {
          leaf_index: item.leaf,
          layer_type: item.layer,
          entry_key: item.key,
          content_text: interpolateLore(item.text, this.cast),
          unlocked_at_day: day,
        };
        this.diaryEntries.push(entry);
        this.pendingSyncDiary.push(entry);
      }
    }

    if (day >= 2.1 && this.state.ship_scarring < 1) this.state.ship_scarring = 1;
    if (day >= 16.4 && this.state.ship_scarring < 2) this.state.ship_scarring = 2;
    if (day >= 20.6 && !this.state.submerged) this.state.submerged = true;
    if (day >= 19.85 && !this.state.knot_unraveled) this.state.knot_unraveled = true;

    let liveCandidate = null;
    for (const orb of ORB_EVENTS) {
      if (day >= orb.triggerDay && !this.orbs[orb.id]) {
        this.orbs[orb.id] = { status: 'pulsing', unlocked_at: day, watched_at: null, watch_count: 0 };
        this.pendingSyncOrbs[orb.id] = this.orbs[orb.id];
        this._unlockOrbDiaryEntries(orb);
        if (allowLiveCinema && this.lifecycle === 'active' && !liveCandidate && !document.hidden && this.cinema3d && !this.cinema3d.active && this.focusMode === 'none') {
          liveCandidate = orb;
        }
      }
    }

    if (liveCandidate) {
      this._playOrbById(liveCandidate.id, true);
    }

    if (day >= CYCLE_DAYS && (!this.cinema3d || !this.cinema3d.active) && !this.resetInFlight) {
      this._triggerWakeUpReset();
    }
  }

  async _triggerWakeUpReset() {
    if (this.resetInFlight) return;
    this.resetInFlight = true;

    if (this.veil) {
      this.veil.classList.add('white-flash');
      this.veil.style.opacity = '1';
    }

    if (BOOT.devMode) {
      // Dev Sandbox Reset: NEVER resets or overwrites the real SQLite voyage!
      this.state.cycle_number = (this.state.cycle_number || 1) + 1;
      this.state.active_seconds = 0;
      this.state.day = 0;
      this.state.thread_tipped = false;
      this.state.knot_unraveled = false;
      this.state.submerged = false;
      this.state.ship_scarring = 0;
      this.orbs = {};
      this.diaryEntries = [];
      this.focusMode = 'none';
      this.diary.spreadIndex = 0;
      this._evaluateMilestones(false);
    } else {
      try {
        localStorage.removeItem('soart_safe_checkpoint');
        const res = await fetch(`${BOOT.apiUrl}?action=reset_cycle`, { method: 'POST' });
        if (res.ok) {
          const data = await res.json();
          if (data && data.ok) {
            this._applySnapshot(data);
            this.pendingSyncOrbs = {};
            this.pendingSyncDiary = [];
            this.focusMode = 'none';
            this.diary.spreadIndex = 0;
          }
        }
      } catch (_) {}
    }

    setTimeout(() => {
      if (this.veil) this.veil.style.opacity = '0';
      setTimeout(() => {
        if (this.veil) this.veil.classList.remove('white-flash');
        this.resetInFlight = false;
      }, 950);
    }, 650);
  }

  _saveLocalCheckpoint() {
    if (BOOT.devMode) return;
    try {
      localStorage.setItem('soart_safe_checkpoint', JSON.stringify({
        cycle_number: this.state.cycle_number,
        day_seconds: DAY_SECONDS,
        active_seconds: this.state.active_seconds,
        ts: Date.now(),
      }));
    } catch (_) {}
  }

  async _syncToServer(forceDev = false, clearFuture = false) {
    // STRICT SANDBOX GUARD: ?dev=1 NEVER writes, mutates, or poisons real soart.db progress!
    if (BOOT.devMode) {
      this.pendingSyncOrbs = {};
      this.pendingSyncDiary = [];
      return;
    }
    this._saveLocalCheckpoint();
    const body = {
      active_seconds: this.state.active_seconds,
      thread_tipped: this.state.thread_tipped,
      active_view: this.state.active_view,
      active_record: this.state.active_record,
      knot_unraveled: this.state.knot_unraveled,
      submerged: this.state.submerged,
      ship_scarring: this.state.ship_scarring,
      orbs: this.pendingSyncOrbs,
      diary: this.pendingSyncDiary,
      force_dev: forceDev,
      clear_future: clearFuture,
    };
    this.pendingSyncOrbs = {};
    this.pendingSyncDiary = [];
    try {
      await fetch(`${BOOT.apiUrl}?action=sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch (_) {}
  }

  _beaconPause(markTipped = false) {
    // STRICT SANDBOX GUARD: closing ?dev=1 tab NEVER touches real SQLite progress!
    if (BOOT.devMode) return;
    this._saveLocalCheckpoint();
    const payload = JSON.stringify({
      active_seconds: this.state.active_seconds,
      thread_tipped: markTipped ? true : this.state.thread_tipped,
      active_view: this.state.active_view,
      active_record: this.state.active_record,
      knot_unraveled: this.state.knot_unraveled,
      submerged: this.state.submerged,
      ship_scarring: this.state.ship_scarring,
      orbs: this.pendingSyncOrbs,
      diary: this.pendingSyncDiary,
    });
    this.pendingSyncOrbs = {};
    this.pendingSyncDiary = [];
    let sent = false;
    if (navigator.sendBeacon) {
      sent = navigator.sendBeacon(`${BOOT.apiUrl}?action=sync`, new Blob([payload], { type: 'application/json' }));
    }
    if (!sent) {
      try {
        fetch(`${BOOT.apiUrl}?action=sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      } catch (_) {}
    }
  }

  _renderOneFrame(rawDt) {
    if (!this.renderer || !this.scene || !this.camera || !this.world3d || !this.ship3d) return;

    const region = getRegionForDay(this.state.day, this.state.submerged);
    const dayFrac = this.state.day % 1;

    // Smooth mouse parallax
    const targetParX = (this.mouseX - 0.5) * -28;
    const targetParY = (this.mouseY - 0.5) * -16;
    this.parX += (targetParX - this.parX) * Math.min(1, rawDt * 4.5);
    this.parY += (targetParY - this.parY) * Math.min(1, rawDt * 4.5);

    // ── LAYER 0: REAL-TIME THREE.JS 3D WORLD, OPENING PROLOGUE & LIVE ORB CINEMA! ──
    const inPrologue = !!(this.prologue3d && this.prologue3d.active);
    const inCinema = !inPrologue && !!(this.cinema3d && this.cinema3d.active);
    this.world3d.group.visible = !inCinema && !inPrologue;
    this.ship3d.root.visible = !inCinema && !inPrologue;

    if (inPrologue) {
      this.prologue3d.update(rawDt, this.t, this.camera, this.audio);
    } else if (inCinema) {
      const pal = (this.cinema3d.orb && this.cinema3d.orb.palette) || ['#0a101c', '#182438', '#f5b841'];
      this._cinemaBg.set(pal[0]);
      this.scene.background = this._cinemaBg;
      if (this.scene.fog) {
        this.scene.fog.color.copy(this._cinemaBg);
        this.scene.fog.density = 0.014;
      }
      this.cinema3d.update(rawDt, this.t, this.camera, this.audio);
    } else {
      this.scene.background = null; // SkyDome shader handles rich horizon/sky gradient!
      this.world3d.update(rawDt, this.t, this.state, region, dayFrac);
      this.ship3d.update(rawDt, this.t, this.state, region, this.orbs, this.world3d, this.camera, this.parX, this.parY);
    }

    this.audio.updateAtmosphere({
      view: this.state.active_view,
      region,
      rainIntensity: this.world3d.rainIntensity,
    });

    this.renderer.render(this.scene, this.camera);

    // ── LAYER 1: TRANSPARENT 2D OVERLAYS (Diary / Map / Compass / Magic Orb Shelf / Cinema Captions) ──
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    // Subtle Antique Circular Brass Spyglass Lens Vignette when peering through Bow Spyglass!
    if (this.state.active_view === 2 && !inCinema && this.focusMode === 'none' && this.ship3d._spyglassBlend > 0.02) {
      const a = this.ship3d._spyglassBlend;
      const cx = this.W * 0.5, cy = this.H * 0.5;
      const r = Math.min(this.W, this.H) * (0.62 - a * 0.22);
      ctx.save();
      const sg = ctx.createRadialGradient(cx, cy, r * 0.78, cx, cy, r * 1.12);
      sg.addColorStop(0, 'rgba(0,0,0,0)');
      sg.addColorStop(0.72, `rgba(12, 9, 6, ${(0.28 * a).toFixed(3)})`);
      sg.addColorStop(0.90, `rgba(8, 6, 4, ${(0.88 * a).toFixed(3)})`);
      sg.addColorStop(1, `rgba(3, 3, 4, ${(0.97 * a).toFixed(3)})`);
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, this.W, this.H);

      // Hairline antique brass ring + delicate reticle ticks
      ctx.strokeStyle = `rgba(218, 174, 88, ${(0.42 * a).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.91, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = `rgba(218, 174, 88, ${(0.24 * a).toFixed(3)})`;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx * r * 0.78, cy + dy * r * 0.78);
        ctx.lineTo(cx + dx * r * 0.90, cy + dy * r * 0.90);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Subtle cool stasis rim vignette when Thread of Time is tipped!
    if (this.state.thread_tipped && !inCinema && this.focusMode === 'none') {
      const vg = ctx.createRadialGradient(this.W * 0.5, this.H * 0.5, Math.min(this.W, this.H) * 0.34, this.W * 0.5, this.H * 0.5, Math.max(this.W, this.H) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(120, 195, 240, 0.22)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    if (this.focusMode === 'diary') {
      this.diary.render(ctx, this.W, this.H, rawDt, this.state, this.cast, region, this.diaryEntries, this.t);
    } else if (this.focusMode === 'map') {
      this.mapOverlay.render(ctx, this.W, this.H, rawDt, this.state, this.cast, region, this.orbs, this.t);
    } else if (this.focusMode === 'compass') {
      this.cabinOverlay.compassAngle = this.ship3d.compassAngle;
      this.cabinOverlay.renderCompassCloseup(ctx, this.W, this.H, this.t, this.state, region);
    } else if (this.focusMode === 'orb_shelf') {
      this.cabinOverlay.renderOrbShelfCloseup(ctx, this.W, this.H, this.t, this.state, this.orbs);
    }

    if (inPrologue) {
      this.prologue3d.renderOverlay(ctx, this.W, this.H);
    } else if (inCinema) {
      this.cinema3d.renderOverlay(ctx, this.W, this.H, BOOT.devMode);
    }

    if (this.devStatusEl) {
      const rec = VINYL_RECORDS[this.state.active_record] || VINYL_RECORDS[0];
      const dNum = Math.min(25, Math.max(1, Math.floor(this.state.day) + 1));
      const ecoTag = this.ecoSail ? ' [ECO 30]' : '';
      const passTag = this.world3d && this.world3d.activePassage ? ` • ${this.world3d.activePassage.id}` : '';
      this.devStatusEl.textContent = `[SANDBOX] Loop ${this.state.cycle_number} • Day ${dNum}/25 (${this.state.day.toFixed(2)}) • ${region.id}(${region.subStretch})${passTag} • View ${this.state.active_view} • ${rec.name}${this.state.thread_tipped ? ' [STASIS]' : ''}${ecoTag}`;
    }
  }

  _loop(ts) {
    if (this.lifecycle !== 'active') return;

    // Eco Sail Mode: clean 30 FPS hardware thermal throttle (bypassed during Opening Prologue for silky 60 FPS!)
    const inPrologue = !!(this.prologue3d && this.prologue3d.active);
    if (this.ecoSail && !inPrologue && this.lastRenderTs > 0 && (ts - this.lastRenderTs) < 32.5) {
      this._scheduleNextFrame();
      return;
    }

    const frameDeltaMs = this.lastRenderTs > 0 ? Math.max(1, ts - this.lastRenderTs) : 16.6;
    this.lastRenderTs = ts;

    // Smooth live FPS counter for the Cursed Staff overlay
    this._fpsAccumMs += frameDeltaMs;
    this._fpsSamples += 1;
    if (this._fpsAccumMs >= 500) {
      this.currentFps = (this._fpsSamples * 1000) / this._fpsAccumMs;
      this._fpsSamples = 0;
      this._fpsAccumMs = 0;
    }

    const rawDt = Math.min(0.08, Math.max(0.001, (ts - this.lastFrame) / 1000));
    this.lastFrame = ts;
    this.t += rawDt;

    const inCinema = !!(this.cinema3d && this.cinema3d.active);
    if (!document.hidden && !this.state.thread_tipped && !this.resetInFlight && !inCinema && !inPrologue) {
      this.state.active_seconds = Math.min(DAY_SECONDS * CYCLE_DAYS, this.state.active_seconds + rawDt);
      this.state.day = this.state.active_seconds / DAY_SECONDS;
      this.syncAccum += rawDt;
      if (this.syncAccum >= 5) {
        this.syncAccum = 0;
        this._syncToServer(false);
      }
      this._evaluateMilestones(true);
    }

    this._renderOneFrame(rawDt);
    this._scheduleNextFrame();
  }

  /**
   * Compact Collapsible Top-Right Dev Harness — ONLY mounted when ?dev=1 is passed!
   */
  _mountDevHarness() {
    const bar = document.createElement('div');
    bar.id = 'soart-dev-bar';

    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'soart-dev-toggle';
    toggleBtn.textContent = 'Dev ▴';
    toggleBtn.onclick = () => {
      const col = bar.classList.toggle('collapsed');
      toggleBtn.textContent = col ? 'Dev ▾' : 'Dev ▴';
    };
    bar.appendChild(toggleBtn);

    const status = document.createElement('span');
    status.id = 'soart-dev-status';
    this.devStatusEl = status;
    bar.appendChild(status);

    const jumps = [
      ['Z1 Wake', 0.08],
      ['Z1 Gov', 0.62],
      ['Z2 Fog', 1.35],
      ['Z3 Cursed', 2.45],
      ['Z4 Ash', 3.45],
      ['Hallway', 4.00],
      ['Rev Z4', 4.70],
      ['Rev Z3', 6.50],
      ['Rev Z2', 8.40],
      ['Rev Z1', 10.40],
      ['Erased', 13.00],
      ['The End', 15.55],
      ['Battle', 16.40],
      ['Pale Drift', 19.75],
      ['Sunken', 21.80],
      ['Hall', 24.30],
    ];
    for (const [label, targetDay] of jumps) {
      const btn = document.createElement('button');
      btn.textContent = label;
      btn.onclick = () => this._devJumpToDay(targetDay);
      bar.appendChild(btn);
    }

    for (const [vl, vn] of [['V1 Cabin', 1], ['V2 Bow', 2], ['V3 Stern', 3], ['V4 Side', 4]]) {
      const vb = document.createElement('button');
      vb.textContent = vl;
      vb.onclick = () => this._switchView(vn);
      bar.appendChild(vb);
    }

    const orbSel = document.createElement('select');
    const defOpt = document.createElement('option');
    defOpt.value = '';
    defOpt.textContent = 'Play 3D Orb...';
    orbSel.appendChild(defOpt);
    for (const o of ORB_EVENTS) {
      const opt = document.createElement('option');
      opt.value = o.id;
      opt.textContent = `${o.id} — ${o.title}`;
      orbSel.appendChild(opt);
    }
    orbSel.onchange = () => {
      if (orbSel.value) {
        this.audio.unlock();
        this._playOrbById(orbSel.value, orbSel.value === 'F09_WHY');
        orbSel.value = '';
      }
    };
    bar.appendChild(orbSel);

    const passBtn = document.createElement('button');
    let devPassIdx = -1;
    passBtn.textContent = 'Passage: Auto';
    passBtn.onclick = () => {
      devPassIdx = devPassIdx >= 6 ? -1 : devPassIdx + 1;
      if (this.world3d && this.world3d.setDevPassage) this.world3d.setDevPassage(devPassIdx);
      passBtn.textContent = devPassIdx < 0 ? 'Passage: Auto' : `Passage #${devPassIdx + 1}`;
    };
    bar.appendChild(passBtn);

    const proBtn = document.createElement('button');
    proBtn.textContent = 'Prologue';
    proBtn.onclick = () => {
      this.audio.unlock();
      this._playOpeningPrologue(true);
    };
    bar.appendChild(proBtn);

    const stasisBtn = document.createElement('button');
    stasisBtn.textContent = 'Stasis';
    stasisBtn.onclick = () => this._toggleThreadOfTime();
    bar.appendChild(stasisBtn);

    const staffBtn = document.createElement('button');
    staffBtn.textContent = 'Cursed Staff';
    staffBtn.onclick = () => this._openStaffMenu();
    bar.appendChild(staffBtn);

    const resetBtn = document.createElement('button');
    resetBtn.textContent = 'Reset Loop';
    resetBtn.onclick = () => this._triggerWakeUpReset();
    bar.appendChild(resetBtn);

    document.body.appendChild(bar);
  }

  async _devJumpToDay(targetDay) {
    // 100% In-Memory Sandbox Jump — NEVER writes to real SQLite soart.db!
    this.audio.unlock();
    this.state.active_seconds = targetDay * DAY_SECONDS;
    this.state.day = targetDay;
    this.state.submerged = targetDay >= 20.6;
    this.state.knot_unraveled = targetDay >= 19.85;
    this.state.ship_scarring = targetDay >= 16.4 ? 2 : targetDay >= 2.1 ? 1 : 0;
    this.orbs = {};
    this.diaryEntries = [];
    this._evaluateMilestones(false);
  }
}

if (typeof document !== 'undefined' && document.getElementById('soart-3d')) {
  const engine = new SoarTEngine();
  engine.start();
}
