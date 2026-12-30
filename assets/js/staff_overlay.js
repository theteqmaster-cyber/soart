/**
 * staff_overlay.js — Diegetic Cursed Staff System Vitals & Complete Engine Control Overlay
 *
 * Summoned by clicking the Crimson-Gem Cursed Staff inside the Cabin (or pressing Escape):
 *  - Polls real native Linux hardware telemetry (`GET /soart/api.php?action=vitals`) ONLY while open
 *    (0 background overhead during sailing!):
 *      • GPU Load % (Intel UHD 620 RC6 idle-residency delta) + live MHz + Three.js FPS / Triangles
 *      • System Package Temperature (°C from x86_pkg_temp / coretemp) w/ thermal warning color
 *      • Active System RAM (GB & % from /proc/meminfo) + Three.js Geometries / Textures
 *  - Provides 4 explicit PC-preserving controls styled in SoarT antique serif parchment/crimson:
 *      1. Eco Sail (30 FPS Cap toggle — cuts UHD 620 heat nearly in half!)
 *      2. Sail in Background (0 FPS GPU Sleep while Voyage Clock & Story continue quietly!)
 *      3. Sever Engine Completely (Save -> Kill rAF, Audio, GPU buffers & WEBGL_lose_context!)
 *      4. Save & Return to Gateway (Full hard-teardown + clean exit to Master Gateway)
 */

export class StaffOverlay {
  constructor(opts = {}) {
    this.apiUrl = opts.apiUrl || '/soart/api.php';
    this.onClose = opts.onClose || (() => {});
    this.onToggleEco = opts.onToggleEco || (() => {});
    this.onEnterBackgroundSail = opts.onEnterBackgroundSail || (() => {});
    this.onSeverDead = opts.onSeverDead || (() => {});
    this.onExitGateway = opts.onExitGateway || (() => {});
    this.getEngineStats = opts.getEngineStats || (() => ({}));

    this.visible = false;
    this.pollTimer = null;
    this.inFlight = false;
    this._prevSample = null;
    this.lastTempC = null;

    this.root = null;
    this.els = {};
    if (typeof document !== 'undefined') {
      this._buildDom();
    }
  }

  _buildDom() {
    const backdrop = document.createElement('div');
    backdrop.id = 'soart-staff-modal';
    backdrop.className = 'soart-overlay-backdrop hidden';
    backdrop.innerHTML = `
      <div class="soart-staff-card" role="dialog" aria-modal="true" aria-label="The Cursed Staff">
        <button class="soart-staff-seal" id="staff-close-x" title="Return to Cabin">&times;</button>

        <div class="soart-staff-head">
          <div class="soart-crimson-gem-icon" aria-hidden="true"></div>
          <div class="soart-staff-kicker">THE CURSED STAFF &bull; VESSEL VITALS</div>
          <h2 class="soart-staff-title">Ward of the Iron Hull</h2>
          <p class="soart-staff-sub" id="staff-voyage-meta">Cycle 1 &bull; Day 1 / 25 &bull; The Human Sea</p>
        </div>

        <div class="soart-vitals-grid">
          <div class="soart-vital-tile">
            <div class="soart-vital-label">Graphics Load (GPU)</div>
            <div class="soart-vital-value" id="vital-gpu-val">&mdash;</div>
            <div class="soart-vital-bar"><div class="soart-vital-fill gpu" id="vital-gpu-bar"></div></div>
            <div class="soart-vital-detail" id="vital-gpu-sub">Reading Intel UHD sensors&hellip;</div>
          </div>

          <div class="soart-vital-tile">
            <div class="soart-vital-label">Core Temperature</div>
            <div class="soart-vital-value" id="vital-temp-val">&mdash;</div>
            <div class="soart-vital-bar"><div class="soart-vital-fill temp" id="vital-temp-bar"></div></div>
            <div class="soart-vital-detail" id="vital-temp-sub">Checking die package&hellip;</div>
          </div>

          <div class="soart-vital-tile">
            <div class="soart-vital-label">Active System RAM</div>
            <div class="soart-vital-value" id="vital-ram-val">&mdash;</div>
            <div class="soart-vital-bar"><div class="soart-vital-fill ram" id="vital-ram-bar"></div></div>
            <div class="soart-vital-detail" id="vital-ram-sub">Reading memory&hellip;</div>
          </div>
        </div>

        <div class="soart-engine-strip" id="vital-engine-strip">
          Engine: &mdash; FPS &bull; Draw Calls: &mdash; &bull; Geometries: &mdash; &bull; Textures: &mdash;
        </div>

        <div class="soart-staff-modes">
          <button class="soart-staff-btn mode" id="staff-btn-eco" type="button">
            <span class="btn-title">Eco Sail Mode <em id="staff-eco-badge">OFF (60 FPS)</em></span>
            <span class="btn-desc">Caps rendering to 30 FPS to cut GPU heat nearly in half while sailing smoothly.</span>
          </button>

          <button class="soart-staff-btn mode" id="staff-btn-bgsail" type="button">
            <span class="btn-title">Sail Quietly in Background <em>0 FPS</em></span>
            <span class="btn-desc">Stops 3D GPU rendering completely while the Voyage Clock &amp; Story keep advancing.</span>
          </button>
        </div>

        <div class="soart-staff-divider"></div>

        <div class="soart-staff-actions">
          <button class="soart-staff-btn resume" id="staff-btn-resume" type="button">Return to Cabin</button>
          <button class="soart-staff-btn gateway" id="staff-btn-gateway" type="button">Save &amp; Return to Gateway</button>
          <button class="soart-staff-btn sever" id="staff-btn-sever" type="button">Sever Engine Completely</button>
        </div>

        <p class="soart-staff-foot">
          Auto-protection active: switching browser tabs automatically drops GPU rendering to 0 FPS while the voyage continues quietly.
        </p>
      </div>
    `;

    // Clicking outside the card returns gently to the Cabin
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) this.close();
    });

    document.body.appendChild(backdrop);
    this.root = backdrop;

    const q = (id) => backdrop.querySelector(`#${id}`);
    this.els = {
      closeX: q('staff-close-x'),
      meta: q('staff-voyage-meta'),
      gpuVal: q('vital-gpu-val'),
      gpuBar: q('vital-gpu-bar'),
      gpuSub: q('vital-gpu-sub'),
      tempVal: q('vital-temp-val'),
      tempBar: q('vital-temp-bar'),
      tempSub: q('vital-temp-sub'),
      ramVal: q('vital-ram-val'),
      ramBar: q('vital-ram-bar'),
      ramSub: q('vital-ram-sub'),
      engineStrip: q('vital-engine-strip'),
      ecoBtn: q('staff-btn-eco'),
      ecoBadge: q('staff-eco-badge'),
      bgBtn: q('staff-btn-bgsail'),
      resumeBtn: q('staff-btn-resume'),
      gatewayBtn: q('staff-btn-gateway'),
      severBtn: q('staff-btn-sever'),
    };

    this.els.closeX.addEventListener('click', () => this.close());
    this.els.resumeBtn.addEventListener('click', () => this.close());
    this.els.ecoBtn.addEventListener('click', () => {
      const next = this.onToggleEco();
      this.syncEcoState(!!next);
    });
    this.els.bgBtn.addEventListener('click', () => {
      this.close(true);
      this.onEnterBackgroundSail();
    });
    this.els.gatewayBtn.addEventListener('click', () => {
      this.close(true);
      this.onExitGateway();
    });
    this.els.severBtn.addEventListener('click', () => {
      this.close(true);
      this.onSeverDead();
    });
  }

  syncEcoState(isEco) {
    if (!this.els.ecoBadge) return;
    this.els.ecoBadge.textContent = isEco ? 'ON (30 FPS)' : 'OFF (60 FPS)';
    this.els.ecoBtn.classList.toggle('active', !!isEco);
  }

  open(state, region, ecoEnabled) {
    if (!this.root) return;
    this.visible = true;
    this._prevSample = null;
    this.syncEcoState(!!ecoEnabled);

    const dayNum = Math.min(25, Math.max(1, Math.floor(state.day || 0) + 1));
    const sea = (region && region.name) || 'The Human Sea';
    const stasisTag = state.thread_tipped ? ' • Stasis Active' : '';
    this.els.meta.textContent = `Loop ${state.cycle_number || 1} • Day ${dayNum} of 25 (${(state.day || 0).toFixed(2)}) • ${sea}${stasisTag}`;

    this.root.classList.remove('hidden');
    this._renderEngineStrip();
    this._pollVitals(true);

    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      if (this.visible) {
        this._renderEngineStrip();
        this._pollVitals(false);
      }
    }, 1500);
  }

  close(silent = false) {
    if (!this.visible) return;
    this.visible = false;
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.root) {
      this.root.classList.add('hidden');
    }
    if (!silent) {
      this.onClose();
    }
  }

  _renderEngineStrip() {
    if (!this.els.engineStrip) return;
    const st = this.getEngineStats() || {};
    const fps = Number.isFinite(st.fps) ? Math.round(st.fps) : 0;
    const cap = st.eco ? '30 cap' : '60 cap';
    const calls = st.calls ?? 0;
    const tris = st.triangles ? st.triangles.toLocaleString() : '0';
    const geos = st.geometries ?? 0;
    const tex = st.textures ?? 0;
    this.els.engineStrip.textContent = `Engine: ${fps} FPS (${cap}) • ${tris} tris (${calls} draws) • ${geos} geometries • ${tex} textures`;
  }

  async _pollVitals(isInit) {
    if (this.inFlight) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    this.inFlight = true;
    try {
      const qs = isInit ? '?action=vitals&init=1' : '?action=vitals';
      const res = await fetch(`${this.apiUrl}${qs}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || !data.ok) return;
      this.applyVitals(data);
    } catch (_) {
      // Quietly tolerate transient network hiccups
    } finally {
      this.inFlight = false;
    }
  }

  applyVitals(data) {
    if (!this.els.gpuVal) return;

    // 1. Exact GPU Busy % via RC6 idle-residency delta across polls (or PHP init=1 delta)
    let gpuPct = data.gpu && typeof data.gpu.busy_pct === 'number' ? data.gpu.busy_pct : null;
    const prev = this._prevSample;
    if (prev && data.gpu && data.gpu.rc6_ms !== null && prev.rc6_ms !== null && data.ts_ms > prev.ts_ms) {
      const dtMs = data.ts_ms - prev.ts_ms;
      const dRc6 = data.gpu.rc6_ms - prev.rc6_ms;
      if (dtMs > 50 && dRc6 >= 0) {
        gpuPct = Math.round(Math.max(0, Math.min(100, 100 * (1 - dRc6 / dtMs))) * 10) / 10;
      }
    }

    // 2. Exact CPU Busy % via /proc/stat delta
    let cpuPct = data.cpu && typeof data.cpu.busy_pct === 'number' ? data.cpu.busy_pct : null;
    if (prev && data.cpu && data.cpu.total !== null && prev.cpu_total !== null && data.cpu.total > prev.cpu_total) {
      const dTot = data.cpu.total - prev.cpu_total;
      const dIdle = data.cpu.idle - prev.cpu_idle;
      cpuPct = Math.round(Math.max(0, Math.min(100, 100 * (1 - dIdle / dTot))) * 10) / 10;
    }

    this._prevSample = {
      ts_ms: data.ts_ms,
      rc6_ms: data.gpu ? data.gpu.rc6_ms : null,
      cpu_idle: data.cpu ? data.cpu.idle : null,
      cpu_total: data.cpu ? data.cpu.total : null,
    };

    // Render GPU Tile
    const actMhz = data.gpu && data.gpu.act_mhz;
    const maxMhz = data.gpu && data.gpu.max_mhz;
    if (gpuPct !== null) {
      this.els.gpuVal.textContent = `${gpuPct.toFixed(0)}%`;
      this.els.gpuBar.style.width = `${Math.max(3, Math.min(100, gpuPct))}%`;
      this.els.gpuBar.className = `soart-vital-fill gpu ${gpuPct >= 80 ? 'hot' : gpuPct >= 50 ? 'warm' : 'cool'}`;
    } else {
      this.els.gpuVal.textContent = 'N/A';
      this.els.gpuBar.style.width = '0%';
    }
    const clkStr = actMhz && maxMhz ? `${actMhz} / ${maxMhz} MHz` : 'Intel UHD Graphics';
    const cpuStr = cpuPct !== null ? ` • CPU ${cpuPct.toFixed(0)}%` : '';
    this.els.gpuSub.textContent = `${clkStr}${cpuStr}`;

    // Render Temperature Tile
    const tempC = data.temp && typeof data.temp.celsius === 'number' ? data.temp.celsius : null;
    this.lastTempC = tempC;
    if (tempC !== null) {
      this.els.tempVal.textContent = `${tempC.toFixed(1)} °C`;
      const norm = Math.max(4, Math.min(100, ((tempC - 30) / 65) * 100));
      const band = tempC >= 80 ? 'hot' : tempC >= 66 ? 'warm' : 'cool';
      const label = tempC >= 80 ? 'Running Hot — Consider Eco or 0 FPS Sail' : tempC >= 66 ? 'Warm Thermal Load' : 'Cool & Comfortable';
      this.els.tempVal.className = `soart-vital-value ${band}`;
      this.els.tempBar.style.width = `${norm}%`;
      this.els.tempBar.className = `soart-vital-fill temp ${band}`;
      this.els.tempSub.textContent = `${label} (${data.temp.source || 'pkg'})`;
    } else {
      this.els.tempVal.textContent = 'N/A';
      this.els.tempSub.textContent = 'Thermal sensor unavailable';
    }

    // Render RAM Tile
    if (data.ram && data.ram.total_gb > 0) {
      this.els.ramVal.textContent = `${data.ram.used_gb.toFixed(2)} GB`;
      const pct = Math.max(3, Math.min(100, data.ram.pct || 0));
      this.els.ramBar.style.width = `${pct}%`;
      this.els.ramBar.className = `soart-vital-fill ram ${pct >= 85 ? 'hot' : pct >= 68 ? 'warm' : 'cool'}`;
      this.els.ramSub.textContent = `${pct.toFixed(0)}% of ${data.ram.total_gb.toFixed(2)} GB total`;
    } else {
      this.els.ramVal.textContent = 'N/A';
      this.els.ramSub.textContent = 'Memory telemetry unavailable';
    }
  }

  destroy() {
    this.close(true);
    if (this.root && this.root.parentNode) {
      this.root.parentNode.removeChild(this.root);
    }
    this.root = null;
  }
}
