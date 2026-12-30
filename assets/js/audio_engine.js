/**
 * audio_engine.js — 3-Layer Procedural Web Audio Studio + MSpot Sea Vault Vinyl DSP
 *
 * Layer 1 (The Ship): Swell surf, timber creaks, warm Cabin roof rain patter.
 * Layer 2 (The World): Dynamic zone ambience (bells, wind chimes, whale groans, iron buoys, underwater drone).
 * Layer 3 (The Record Player): 4 built-in offline procedural vinyls + 5th MSpot Sea Vault vinyl
 *                              streaming local /mspot/ tracks through live vinyl crackle & narrative DSP
 *                              (Cabin muffle, Siren hijack, Reverse echoes, Underwater low-pass, Searchlight scratch cut).
 */

export class SoarTAudioEngine {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.muted = false;
    this.masterVol = 0.72;
    this.recordIdx = 0; // 0..3 built-in, 4 = MSpot Sea Vault
    this.activeView = 1; // 1=Cabin, 2=Bow, 3=Stern, 4=Side
    this.region = null;
    this.rainIntensity = 0.0;
    this.searchlightSilenced = false;
    this.narrationDucked = false;
    this.duckGain = null;

    // Nodes
    this.masterGain = null;
    this.shipGain = null;
    this.zoneGain = null;
    this.vinylGain = null;
    this.vinylFilter = null;
    this.seaFilter = null;
    this.rainGain = null;
    this.rainFilter = null;
    this.crackleGain = null;

    // Timers / scheduling
    this._musicStep = 0;
    this._nextNoteTimer = null;
    this._creakTimer = null;
    this._zoneCueTimer = null;

    // MSpot Sea Vault stream bridge
    this.mspotEl = null;
    this.mspotSrc = null;
    this.mspotQueue = [];
    this.mspotIndex = 0;
    this.mspotLoading = false;
    this.mspotCurrentTitle = '';
    this.prologueMuted = false;
  }

  /**
   * Initialize AudioContext gently on first user gesture.
   */
  unlock() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    this.started = true;

    // Master chain (with smooth narration ducking bus so the Old Man's voice always cuts through cleanly!)
    this.duckGain = this.ctx.createGain();
    this.duckGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
    this.duckGain.connect(this.ctx.destination);

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    this.masterGain.gain.exponentialRampToValueAtTime(this.muted ? 0.0001 : this.masterVol, this.ctx.currentTime + 1.6);
    this.masterGain.connect(this.duckGain);

    // Layer 1: Ship + Ocean Surf + Rain
    this.shipGain = this.ctx.createGain();
    this.shipGain.gain.value = 0.34;
    this.shipGain.connect(this.masterGain);
    this._buildSeaAndRain();

    // Layer 2: Zone Ambience
    this.zoneGain = this.ctx.createGain();
    this.zoneGain.gain.value = 0.28;
    this.zoneGain.connect(this.masterGain);

    // Layer 3: Record Player Vinyl Bus (Crackle + Warm Filter + Narrative DSP)
    this.vinylFilter = this.ctx.createBiquadFilter();
    this.vinylFilter.type = 'lowpass';
    this.vinylFilter.frequency.value = 4200;
    this.vinylFilter.Q.value = 0.7;

    this.vinylGain = this.ctx.createGain();
    this.vinylGain.gain.value = 0.42;

    this.vinylFilter.connect(this.vinylGain);
    this.vinylGain.connect(this.masterGain);
    this._buildVinylCrackle();

    this._scheduleCreaks();
    this._scheduleZoneCues();
    this._startRecordPlayback();
  }

  _createNoiseBuffer(seconds = 4, type = 'pink') {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = this.ctx.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let lastBrown = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'brown') {
        lastBrown = (lastBrown + 0.02 * white) / 1.02;
        out[i] = lastBrown * 3.2;
      } else if (type === 'crackle') {
        const pop = Math.random() < 0.00085 ? (Math.random() * 2 - 1) * 0.45 : 0;
        const dust = Math.random() < 0.004 ? (Math.random() * 2 - 1) * 0.1 : 0;
        out[i] = pop + dust + white * 0.006;
      } else {
        // Pink noise
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
    return buf;
  }

  _buildSeaAndRain() {
    // Ocean surf (brown noise modulated by slow swell LFO)
    const surfSrc = this.ctx.createBufferSource();
    surfSrc.buffer = this._createNoiseBuffer(6, 'brown');
    surfSrc.loop = true;

    this.seaFilter = this.ctx.createBiquadFilter();
    this.seaFilter.type = 'lowpass';
    this.seaFilter.frequency.value = 340;

    const surfGain = this.ctx.createGain();
    surfGain.gain.value = 0.42;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.11; // Slow rhythmic wave swell
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(this.seaFilter.frequency);
    lfo.start();

    surfSrc.connect(this.seaFilter);
    this.seaFilter.connect(surfGain);
    surfGain.connect(this.shipGain);
    surfSrc.start();

    // Rain layer (pink noise filtered)
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this._createNoiseBuffer(5, 'pink');
    rainSrc.loop = true;

    this.rainFilter = this.ctx.createBiquadFilter();
    this.rainFilter.type = 'bandpass';
    this.rainFilter.frequency.value = 1600;
    this.rainFilter.Q.value = 0.55;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;

    rainSrc.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.shipGain);
    rainSrc.start();
  }

  _buildVinylCrackle() {
    const crSrc = this.ctx.createBufferSource();
    crSrc.buffer = this._createNoiseBuffer(4, 'crackle');
    crSrc.loop = true;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;

    this.crackleGain = this.ctx.createGain();
    this.crackleGain.gain.value = 0.16;

    crSrc.connect(hp);
    hp.connect(this.crackleGain);
    this.crackleGain.connect(this.vinylGain);
    crSrc.start();
  }

  /**
   * Update acoustic character dynamically based on active view, region, and weather.
   */
  updateAtmosphere({ view, region, rainIntensity = 0 }) {
    this.activeView = view;
    this.region = region;
    this.rainIntensity = rainIntensity;
    if (!this.started || !this.ctx) return;

    const now = this.ctx.currentTime;
    const inCabin = view === 1;
    const isSubmerged = !!(region && region.submerged);
    const isSuspendedRain = !!(region && region.id === 'zone3' && rainIntensity > 0.65);

    // Sea filter: warmer & deeper inside Cabin or Underwater
    const seaCutoff = isSubmerged ? 150 : inCabin ? 240 : 480;
    this.seaFilter.frequency.setTargetAtTime(seaCutoff, now, 0.8);

    // Rain filter & level (dead silent if Zone 3 suspended rain!)
    const targetRain = isSubmerged || isSuspendedRain ? 0.0 : (this.recordIdx === 3 ? Math.max(0.32, rainIntensity * 0.45) : rainIntensity * 0.35);
    this.rainGain.gain.setTargetAtTime(targetRain, now, 0.8);
    this.rainFilter.frequency.setTargetAtTime(inCabin ? 900 : 1950, now, 0.8);

    // Record player DSP: underwater deep low-pass, cabin rain muffle, deck distance attenuation
    let vinylCutoff = 4600;
    let vinylVol = inCabin ? 0.44 : 0.24;
    if (isSubmerged) {
      vinylCutoff = 460;
      vinylVol = inCabin ? 0.38 : 0.22;
    } else if (inCabin && rainIntensity > 0.2) {
      vinylCutoff = 2200;
    } else if (region && region.reverse) {
      vinylCutoff = 2900;
    }
    if (this.searchlightSilenced) {
      vinylVol = 0.0001;
    }
    this.vinylFilter.frequency.setTargetAtTime(vinylCutoff, now, 0.7);
    this.vinylGain.gain.setTargetAtTime(vinylVol, now, 0.7);
  }

  setNarrationDucking(active) {
    this.narrationDucked = !!active;
    if (!this.started || !this.ctx || !this.duckGain) return;
    const now = this.ctx.currentTime;
    const target = this.prologueMuted ? 0.0001 : (this.narrationDucked ? 0.36 : 1.0);
    // Gently dip sea & Gramophone music (-8.5 dB) while Old Man Narrator speaks, then swell smoothly back!
    this.duckGain.gain.setTargetAtTime(target, now, 0.35);
  }

  /**
   * Mutes live sea & Gramophone cleanly while the bespoke Opening Prologue orchestral score plays,
   * then swells smoothly back into the Cabin vinyl on handoff to View 1!
   */
  setPrologueMute(active) {
    this.prologueMuted = !!active;
    if (!this.started || !this.ctx || !this.duckGain) return;
    const now = this.ctx.currentTime;
    const target = this.prologueMuted ? 0.0001 : (this.narrationDucked ? 0.36 : 1.0);
    this.duckGain.gain.setTargetAtTime(target, now, this.prologueMuted ? 0.15 : 0.85);
  }

  setMute(mute) {
    this.muted = !!mute;
    if (!this.started || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0.0001 : this.masterVol, now, 0.15);
  }

  toggleMute() {
    this.setMute(!this.muted);
    return this.muted;
  }

  adjustVolume(delta) {
    this.masterVol = Math.max(0.1, Math.min(1.0, this.masterVol + delta));
    if (this.started && !this.muted && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.masterVol, this.ctx.currentTime, 0.12);
    }
  }

  setRecord(idx) {
    const next = ((idx % 5) + 5) % 5;
    this.recordIdx = next;
    this.searchlightSilenced = false;
    if (!this.started) {
      this.unlock();
      return;
    }
    this._playNeedleDrop();
    this._startRecordPlayback();
  }

  cycleRecord() {
    this.setRecord((this.recordIdx + 1) % 5);
    return this.recordIdx;
  }

  _playNeedleDrop() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.08);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.vinylGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  _stopProceduralRecord() {
    if (this._nextNoteTimer) {
      clearTimeout(this._nextNoteTimer);
      this._nextNoteTimer = null;
    }
    if (this.mspotEl) {
      try { this.mspotEl.pause(); } catch (_) {}
    }
  }

  _startRecordPlayback() {
    this._stopProceduralRecord();
    if (!this.started || !this.ctx) return;
    if (this.recordIdx === 4) {
      this._startMspotVinyl();
      return;
    }
    this._musicStep = 0;
    this._tickProceduralVinyl();
  }

  /**
   * 5th Vinyl: MSpot Sea Vault — pulls real local tracks from /mspot/api.php & streams
   * through our live vinyl crackle + narrative DSP filter bus!
   */
  async _startMspotVinyl() {
    if (this.mspotQueue.length === 0 && !this.mspotLoading) {
      this.mspotLoading = true;
      try {
        const randPage = 1 + Math.floor(Math.random() * 14);
        let res = await fetch(`/mspot/api.php?action=library&filter=all&limit=60&page=${randPage}`, { cache: 'no-store' });
        let data = res.ok ? await res.json() : null;
        if (!data || !Array.isArray(data.tracks) || data.tracks.length === 0) {
          res = await fetch('/mspot/api.php?action=library&filter=all&limit=60&page=1', { cache: 'no-store' });
          data = res.ok ? await res.json() : null;
        }
        if (data && Array.isArray(data.tracks) && data.tracks.length > 0) {
          // Fisher-Yates shuffle
          const list = data.tracks.slice();
          for (let i = list.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [list[i], list[j]] = [list[j], list[i]];
          }
          this.mspotQueue = list;
          this.mspotIndex = 0;
        }
      } catch (_) {
        // Fallback gracefully to Lo-Fi Drift if MSpot offline
      } finally {
        this.mspotLoading = false;
      }
    }

    if (this.recordIdx !== 4) return;
    if (this.mspotQueue.length === 0) {
      // Fallback seamlessly to Lo-Fi Drift if library empty
      this._tickProceduralVinyl('lofi');
      return;
    }

    if (!this.mspotEl) {
      this.mspotEl = new Audio();
      this.mspotEl.crossOrigin = 'anonymous';
      this.mspotEl.preload = 'auto';
      this.mspotEl.addEventListener('ended', () => {
        if (this.recordIdx === 4) {
          this.mspotIndex = (this.mspotIndex + 1) % this.mspotQueue.length;
          this._playCurrentMspotTrack();
        }
      });
      this.mspotEl.addEventListener('error', () => {
        if (this.recordIdx === 4 && this.mspotQueue.length > 1) {
          this.mspotIndex = (this.mspotIndex + 1) % this.mspotQueue.length;
          setTimeout(() => this._playCurrentMspotTrack(), 600);
        }
      });
      try {
        this.mspotSrc = this.ctx.createMediaElementSource(this.mspotEl);
        this.mspotSrc.connect(this.vinylFilter);
      } catch (_) {}
    }

    this._playCurrentMspotTrack();
  }

  _playCurrentMspotTrack() {
    if (this.recordIdx !== 4 || !this.mspotEl || this.mspotQueue.length === 0) return;
    const track = this.mspotQueue[this.mspotIndex % this.mspotQueue.length];
    if (!track || !track.id) return;
    this.mspotCurrentTitle = track.title || '';
    const streamUrl = track.stream_url || `/mspot/stream.php?id=${encodeURIComponent(track.id)}`;
    this.mspotEl.src = streamUrl;
    this.mspotEl.play().catch(() => {
      // If autoplay or codec fails, fall back cleanly to procedural vinyl
      this._tickProceduralVinyl('lofi');
    });
  }

  /**
   * Warm generative offline vinyl synth for Records 0..3.
   */
  _tickProceduralVinyl(forcedMode = null) {
    if (!this.started || !this.ctx || (this.recordIdx === 4 && !forcedMode)) return;
    const now = this.ctx.currentTime;
    const mode = forcedMode || (['lofi', 'piano', 'shanty', 'rain_vinyl'][this.recordIdx] || 'lofi');
    const isReverse = !!(this.region && this.region.reverse);

    let intervalMs = 3400;

    if (mode === 'lofi') {
      // Warm Rhodes-style seventh chords with slight vinyl detune
      const chords = [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [164.81, 196.0, 246.94, 293.66], // Em7
        [146.83, 174.61, 220.0, 329.63], // Dm9
        [130.81, 196.0, 246.94, 329.63], // Cmaj7
      ];
      const chord = chords[this._musicStep % chords.length];
      chord.forEach((freq, idx) => {
        const delay = idx * 0.06;
        this._playWarmVoice(freq, now + delay, 3.6, 0.055, 'sine', isReverse);
      });
      intervalMs = 3800;
    } else if (mode === 'piano') {
      // Sparse contemplative felt piano in D Dorian
      const notes = [293.66, 349.23, 440.0, 392.0, 329.63, 261.63, 220.0, 349.23, 523.25, 440.0];
      const f = notes[(this._musicStep * 3) % notes.length];
      this._playWarmVoice(f, now, 2.8, 0.075, 'triangle', isReverse);
      if (this._musicStep % 3 === 0) {
        this._playWarmVoice(f * 0.5, now + 0.08, 4.0, 0.065, 'sine', isReverse);
      }
      intervalMs = 1550 + Math.random() * 900;
    } else if (mode === 'shanty') {
      // Lonely maritime cello/concertina fifths & modal folk air
      const droneRoot = [110.0, 110.0, 98.0, 130.81][Math.floor(this._musicStep / 2) % 4];
      this._playWarmVoice(droneRoot, now, 4.4, 0.075, 'sawtooth', false, 480);
      this._playWarmVoice(droneRoot * 1.5, now + 0.1, 4.2, 0.045, 'triangle', false, 700);
      const melody = [220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 246.94, 220.0];
      const m = melody[this._musicStep % melody.length];
      this._playWarmVoice(m, now + 0.45, 2.2, 0.05, 'triangle', isReverse, 1100);
      intervalMs = 3200;
    } else {
      // Night Rain Vinyl: ultra-gentle warm sub-pad + soft hearth chime
      const pad = [130.81, 164.81, 196.0, 146.83][this._musicStep % 4];
      this._playWarmVoice(pad, now, 5.2, 0.055, 'sine', false, 600);
      this._playWarmVoice(pad * 2, now + 0.3, 4.6, 0.025, 'sine', isReverse, 900);
      intervalMs = 4600;
    }

    this._musicStep++;
    this._nextNoteTimer = setTimeout(() => this._tickProceduralVinyl(forcedMode), intervalMs);
  }

  _playWarmVoice(freq, startTime, dur, gainAmt, waveType = 'sine', reverseEnv = false, customCutoff = null) {
    if (!this.ctx || !this.vinylFilter) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = waveType;
    // Slight vinyl wow/detune
    const detune = (Math.random() - 0.5) * 6;
    osc.frequency.setValueAtTime(freq, startTime);
    osc.detune.setValueAtTime(detune, startTime);

    if (reverseEnv) {
      // Subtle eerie Reverse-Circle reversed-envelope note
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.exponentialRampToValueAtTime(gainAmt, startTime + dur * 0.82);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    } else {
      g.gain.setValueAtTime(0.0001, startTime);
      g.gain.linearRampToValueAtTime(gainAmt, startTime + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    }

    if (customCutoff) {
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = customCutoff;
      osc.connect(f);
      f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(this.vinylFilter);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.05);
  }

  _scheduleCreaks() {
    const fire = () => {
      if (this.started && this.ctx && !this.muted && this.ctx.state === 'running') {
        // Soft weathered wooden ship creak
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const filt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        const base = 75 + Math.random() * 55;
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 0.62, now + 0.45);
        filt.type = 'bandpass';
        filt.frequency.value = 260 + Math.random() * 140;
        filt.Q.value = 5.5;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.032, now + 0.14);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.shipGain);
        osc.start(now);
        osc.stop(now + 0.58);
      }
      this._creakTimer = setTimeout(fire, 6500 + Math.random() * 9000);
    };
    this._creakTimer = setTimeout(fire, 4200);
  }

  _scheduleZoneCues() {
    const fire = () => {
      if (this.started && this.ctx && !this.muted && this.region && this.ctx.state === 'running') {
        const now = this.ctx.currentTime;
        const z = this.region.audioZone;
        if (z === 'human') {
          // Distant soft harbor bell
          this._playBellTone(587.33, now, 3.5, 0.045);
        } else if (z === 'superstition') {
          // Soft shrine wind chimes or distant foghorn
          if (Math.random() < 0.6) {
            this._playBellTone(784 + Math.random() * 240, now, 2.4, 0.035);
            this._playBellTone(987 + Math.random() * 180, now + 0.35, 2.2, 0.028);
          } else {
            this._playDroneHorn(82.4, now, 4.2, 0.055);
          }
        } else if (z === 'cursed') {
          // Deep whale groan or sunken bronze bell
          if (Math.random() < 0.55) {
            this._playWhaleGroan(now);
          } else {
            this._playBellTone(220, now, 5.2, 0.055);
          }
        } else if (z === 'captain' || z === 'erased') {
          // Solitary iron bell buoy in mist
          this._playBellTone(196, now, 4.8, 0.05);
        } else if (z === 'reverse') {
          // Distant Reverse-Circle low iron foghorn or hollow warning bell
          if (Math.random() < 0.55) {
            this._playDroneHorn(73.4, now, 4.6, 0.06);
          } else {
            this._playBellTone(246.94, now, 4.2, 0.045);
          }
        } else if (z === 'hidden') {
          // Glass-indigo Beyond-The-End resonant harmonic shimmer
          this._playBellTone(392.0, now, 5.0, 0.04);
          this._playBellTone(587.33, now + 0.5, 4.8, 0.025);
        } else if (z === 'underwater') {
          // Resonant cavern harmonic
          this._playBellTone(293.66, now, 6.0, 0.04);
        }
      }
      this._zoneCueTimer = setTimeout(fire, 9500 + Math.random() * 11000);
    };
    this._zoneCueTimer = setTimeout(fire, 7000);
  }

  _playBellTone(freq, startTime, dur, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(vol, startTime + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(g);
    g.connect(this.zoneGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.05);
  }

  _playDroneHorn(freq, startTime, dur, vol) {
    const osc = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);
    f.type = 'lowpass';
    f.frequency.value = 240;
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(vol, startTime + 1.1);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(f);
    f.connect(g);
    g.connect(this.zoneGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.08);
  }

  _playWhaleGroan(startTime) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, startTime);
    osc.frequency.exponentialRampToValueAtTime(76, startTime + 3.2);
    osc.frequency.exponentialRampToValueAtTime(102, startTime + 5.2);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(0.055, startTime + 1.2);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 5.4);
    osc.connect(g);
    g.connect(this.zoneGain);
    osc.start(startTime);
    osc.stop(startTime + 5.5);
  }

  /**
   * Narrative Audio Events (Siren hijack, Searchlight needle scratch dead silence, Orb entry cue)
   */
  triggerSearchlightCut() {
    this.searchlightSilenced = true;
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Harsh vinyl needle scratch sweep
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.30);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
    this.vinylGain.gain.setTargetAtTime(0.0001, now + 0.08, 0.05);
    // Resume softly after 14s when Battle of The End settles
    setTimeout(() => {
      this.searchlightSilenced = false;
      if (this.region) {
        this.updateAtmosphere({ view: this.activeView, region: this.region, rainIntensity: this.rainIntensity });
      }
    }, 14000);
  }

  playOrbCue(type = 'enter') {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (type === 'drum') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.85);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.15);
    } else if (type === 'siren') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.linearRampToValueAtTime(622.25, now + 1.4);
      osc.frequency.linearRampToValueAtTime(493.88, now + 3.0);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      osc.connect(g);
      g.connect(this.vinylFilter);
      osc.start(now);
      osc.stop(now + 3.3);
    } else if (type === 'page') {
      const src = this.ctx.createBufferSource();
      src.buffer = this._createNoiseBuffer(0.25, 'pink');
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2400;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.24);
    } else if (type === 'hourglass') {
      this._playBellTone(392, now, 1.8, 0.08);
      this._playBellTone(587.33, now + 0.14, 1.8, 0.06);
    } else {
      // Soft atmospheric shimmer entering an Orb
      this._playBellTone(329.63, now, 3.0, 0.065);
      this._playBellTone(493.88, now + 0.22, 2.8, 0.045);
    }
  }

  /**
   * Tactile Diegetic Deck Foley for all View 1–4 micro-interactions (100% procedural Web Audio!)
   */
  playDeckFoley(kind, zone = 1) {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;

    if (kind === 'bell') {
      // Bronze ship's bell: crisp Z1, hollow mist-damped Z2, eerie long decay Z3/Z4!
      const baseF = zone === 3 ? 370 : zone === 2 ? 415 : 466;
      const decay = zone === 3 ? 4.2 : 2.6;
      this._playBellTone(baseF, now, decay, 0.14);
      this._playBellTone(baseF * 2.02, now, decay * 0.65, 0.06);
      this._playBellTone(baseF * 2.98, now, decay * 0.35, 0.03);
    } else if (kind === 'fish_catch' || kind === 'splash') {
      const src = this.ctx.createBufferSource();
      src.buffer = this._createNoiseBuffer(0.65, 'pink');
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(kind === 'fish_catch' ? 1400 : 880, now);
      bp.frequency.exponentialRampToValueAtTime(340, now + 0.55);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(kind === 'fish_catch' ? 0.20 : 0.14, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      src.connect(bp); bp.connect(g); g.connect(this.masterGain);
      src.start(now); src.stop(now + 0.60);
    } else if (kind === 'wheel' || kind === 'capstan') {
      const clicks = kind === 'capstan' ? 3 : 2;
      for (let i = 0; i < clicks; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(kind === 'capstan' ? 145 : 98, now + i * 0.14);
        osc.frequency.exponentialRampToValueAtTime(52, now + i * 0.14 + 0.11);
        g.gain.setValueAtTime(0.14, now + i * 0.14);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.12);
        osc.connect(g); g.connect(this.masterGain);
        osc.start(now + i * 0.14); osc.stop(now + i * 0.14 + 0.13);
      }
    } else if (kind === 'lantern' || kind === 'spyglass') {
      this._playBellTone(kind === 'spyglass' ? 1180 : 1480, now, 0.35, 0.055);
      if (kind === 'spyglass') this._playBellTone(880, now + 0.06, 0.22, 0.04);
    } else if (kind === 'flag' || kind === 'gust') {
      const src = this.ctx.createBufferSource();
      src.buffer = this._createNoiseBuffer(kind === 'gust' ? 2.2 : 0.45, 'brown');
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(kind === 'gust' ? 320 : 620, now);
      bp.frequency.linearRampToValueAtTime(kind === 'gust' ? 640 : 280, now + (kind === 'gust' ? 1.0 : 0.35));
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(kind === 'gust' ? 0.22 : 0.18, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'gust' ? 2.1 : 0.42));
      src.connect(bp); bp.connect(g); g.connect(this.masterGain);
      src.start(now); src.stop(now + (kind === 'gust' ? 2.15 : 0.44));
    } else if (kind === 'crumbs') {
      // Soft scatter + cheerful gull cry in Z1/Z2!
      const src = this.ctx.createBufferSource();
      src.buffer = this._createNoiseBuffer(0.3, 'pink');
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 2600;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      src.connect(hp); hp.connect(g); g.connect(this.masterGain);
      src.start(now); src.stop(now + 0.26);
      if (zone <= 2) {
        const gull = this.ctx.createOscillator();
        const gg = this.ctx.createGain();
        gull.type = 'sine';
        gull.frequency.setValueAtTime(1650, now + 0.18);
        gull.frequency.exponentialRampToValueAtTime(2250, now + 0.32);
        gull.frequency.exponentialRampToValueAtTime(1380, now + 0.56);
        gg.gain.setValueAtTime(0.0001, now + 0.18);
        gg.gain.linearRampToValueAtTime(0.045, now + 0.28);
        gg.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
        gull.connect(gg); gg.connect(this.masterGain);
        gull.start(now + 0.18); gull.stop(now + 0.60);
      }
    } else if (kind === 'steam') {
      this._playBellTone(980, now, 0.22, 0.035);
    }
  }

  /**
   * Quietly suspends Web Audio & MSpot stream during 0-FPS Background Sleep or Tab Hide.
   */
  suspendQuietly() {
    if (this.mspotEl && !this.mspotEl.paused) {
      this._mspotWasPlaying = true;
      try { this.mspotEl.pause(); } catch (_) {}
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  /**
   * Smoothly resumes Web Audio when returning to the active Deck.
   */
  resumeFromSleep() {
    if (!this.started || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this._mspotWasPlaying && this.mspotEl && !this.muted) {
      this._mspotWasPlaying = false;
      this.mspotEl.play().catch(() => {});
    }
  }

  /**
   * Complete Hard Shutdown ("Send Dead"): clears all timers, stops MSpot, and closes AudioContext.
   */
  shutdown() {
    if (this._nextNoteTimer) { clearTimeout(this._nextNoteTimer); this._nextNoteTimer = null; }
    if (this._creakTimer) { clearTimeout(this._creakTimer); this._creakTimer = null; }
    if (this._zoneCueTimer) { clearTimeout(this._zoneCueTimer); this._zoneCueTimer = null; }
    if (this.mspotEl) {
      try {
        this.mspotEl.pause();
        this.mspotEl.removeAttribute('src');
        this.mspotEl.load();
      } catch (_) {}
      this.mspotEl = null;
    }
    if (this.ctx) {
      const c = this.ctx;
      this.ctx = null;
      this.started = false;
      c.close().catch(() => {});
    }
  }
}
