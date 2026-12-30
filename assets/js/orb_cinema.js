/**
 * orb_cinema.js — Multi-Shot Letterboxed Painterly Motion-Diorama Engine
 *
 * Upgraded to support smooth 2-shot cinematic crossfades (`artFrames: ['forward/orb_F03_a.jpg', 'forward/orb_F03_b.jpg']`)
 * across all 14 Forward Circle Orb Events + Interlude Underground Hallway + our 4 late-Act murals,
 * with slow Ken Burns drift, subtle live atmospheric FX (glowing forehead seal, soul wisps,
 * cannon flashes, flickering torches, suspended rain), and crisp unobstructed lower-letterbox captions!
 */

import { interpolateLore } from './lore_data.js';

export class OrbCinema {
  constructor() {
    this.active = false;
    this.orb = null;
    this.cast = null;
    this.elapsed = 0;
    this.duration = 22;
    this.barProgress = 0;
    this.closing = false;
    this.onFinish = null;
    this.narrationEl = null;

    this.artCache = {};
    this._v = (window.SOART_BOOT && window.SOART_BOOT.assetV) || '1';
  }

  _getArt(relPath) {
    if (!relPath) return null;
    if (!this.artCache[relPath]) {
      const img = new Image();
      img._ready = false;
      img.onload = () => { img._ready = true; };
      img.src = `/soart/assets/art/${relPath}?v=${this._v}`;
      this.artCache[relPath] = img;
    }
    return this.artCache[relPath];
  }

  play(orb, cast, audioEngine, onFinish) {
    this.active = true;
    this.orb = orb;
    this.cast = cast;
    this.elapsed = 0;
    this.duration = orb.duration || 22;
    this.barProgress = 0;
    this.closing = false;
    this.onFinish = onFinish || null;

    // Preload shots for this orb immediately
    const shots = this._getOrbShots(orb);
    for (const s of shots) this._getArt(s);

    if (audioEngine) {
      if (orb.sceneType === 'siren_song' || orb.sceneType === 'wounded_siren') {
        audioEngine.playOrbCue('siren');
      } else if (orb.sceneType === 'old_man_shard' || orb.sceneType === 'battle_the_end') {
        audioEngine.playOrbCue('drum');
      } else {
        audioEngine.playOrbCue('enter');
      }
    }

    if (orb.oldManAudio) {
      this._tryOldManAudio(orb.oldManAudio);
    }
  }

  _getOrbShots(orb) {
    if (!orb) return [];
    if (Array.isArray(orb.artShots) && orb.artShots.length > 0) return orb.artShots;
    if (orb.artKey) return [`${orb.artKey}.jpg`];
    return [];
  }

  _tryOldManAudio(key) {
    this._stopOldManAudio();
    try {
      const a = new Audio(`/soart/assets/audio/${key}.ogg`);
      a.volume = 0.85;
      a.play().catch(() => {});
      this.narrationEl = a;
    } catch (_) {}
  }

  _stopOldManAudio() {
    if (this.narrationEl) {
      try { this.narrationEl.pause(); } catch (_) {}
      this.narrationEl = null;
    }
  }

  requestExit() {
    if (!this.active || this.closing) return;
    this.closing = true;
    this._stopOldManAudio();
  }

  update(dt, audioEngine) {
    if (!this.active) return;

    if (this.closing) {
      this.barProgress = Math.max(0, this.barProgress - dt * 1.8);
      if (this.barProgress <= 0.001) {
        const cb = this.onFinish;
        const finishedOrb = this.orb;
        this.active = false;
        this.orb = null;
        this.onFinish = null;
        if (finishedOrb && finishedOrb.onCompleteAudio === 'searchlight_cut' && audioEngine) {
          audioEngine.triggerSearchlightCut();
        }
        if (cb) cb(finishedOrb);
      }
      return;
    }

    this.barProgress = Math.min(1, this.barProgress + dt * 1.45);
    this.elapsed += dt;
    if (this.elapsed >= this.duration) {
      this.requestExit();
    }
  }

  _drawKenBurns(ctx, img, W, H, localProg, alpha, dirSign = 1) {
    if (!img || !img._ready) return;
    const zoom = 1.04 + localProg * 0.09;
    const panX = (localProg - 0.5) * W * 0.036 * dirSign;
    const panY = Math.sin(localProg * Math.PI) * H * -0.014;
    const imgAspect = img.naturalWidth / img.naturalHeight;
    const viewAspect = W / H;
    let dw, dh;
    if (viewAspect > imgAspect) {
      dw = W * zoom;
      dh = dw / imgAspect;
    } else {
      dh = H * zoom;
      dw = dh * imgAspect;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (W - dw) * 0.5 + panX, (H - dh) * 0.5 + panY, dw, dh);
    ctx.restore();
  }

  render(ctx, W, H, t) {
    if (!this.active || !this.orb) return;
    const prog = Math.max(0, Math.min(1, this.elapsed / this.duration));
    const alpha = Math.min(1, this.barProgress * 1.25);

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Base atmospheric color backdrop
    const [c0, c1, c2] = this.orb.palette || ['#080a12', '#1a2030', '#e5c176'];
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, c0);
    bg.addColorStop(0.65, c1);
    bg.addColorStop(1, c0);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 2. Render Multi-Shot or Single-Shot Painted Artwork with Smooth Crossfade & Ken Burns Drift!
    const shots = this._getOrbShots(this.orb);
    if (shots.length === 1) {
      const img = this._getArt(shots[0]);
      const artOp = this.orb.sceneType === 'old_man_shard' ? 0.68 : 0.94;
      this._drawKenBurns(ctx, img, W, H, prog, alpha * artOp, 1);
    } else if (shots.length >= 2) {
      const seg = 1 / shots.length;
      const idx = Math.min(shots.length - 1, Math.floor(prog / seg));
      const localP = (prog - idx * seg) / seg;
      const imgCur = this._getArt(shots[idx]);
      const artOp = this.orb.sceneType === 'old_man_shard' ? 0.68 : 0.94;

      this._drawKenBurns(ctx, imgCur, W, H, localP, alpha * artOp, idx % 2 === 0 ? 1 : -1);

      // Smooth 18% crossfade into next shot
      if (idx + 1 < shots.length && localP > 0.82) {
        const cf = (localP - 0.82) / 0.18;
        const imgNext = this._getArt(shots[idx + 1]);
        this._drawKenBurns(ctx, imgNext, W, H, cf * 0.25, alpha * artOp * cf, (idx + 1) % 2 === 0 ? 1 : -1);
      }
    }

    // 3. Subtle Live Atmospheric FX Enhancing the Painting (zero clunky geometric placeholders!)
    this._renderAtmosphericFX(ctx, W, H, prog, t, this.orb, c2);

    // 4. Soft Cinema Vignette
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.26, W * 0.5, H * 0.5, Math.max(W, H) * 0.74);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.68)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // 5. Cinema Letterbox Bars (12.5% top & bottom)
    const barH = H * 0.13 * this.barProgress;
    ctx.fillStyle = '#030306';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);

    // 6. Subtle Opening Title in Top Letterbox & Unobstructed Narrative Caption in Bottom Letterbox
    if (prog < 0.36 && this.orb.title) {
      const tAlpha = prog < 0.08 ? prog / 0.08 : prog > 0.28 ? (0.36 - prog) / 0.08 : 1;
      ctx.save();
      ctx.globalAlpha = alpha * tAlpha * 0.84;
      ctx.fillStyle = '#ede3cc';
      ctx.font = 'italic 17px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.orb.title, W * 0.5, barH * 0.50);
      if (this.orb.subtitle) {
        ctx.fillStyle = 'rgba(215, 204, 180, 0.62)';
        ctx.font = '11.5px Georgia, serif';
        ctx.fillText(interpolateLore(this.orb.subtitle, this.cast), W * 0.5, barH * 0.78);
      }
      ctx.restore();
    }

    const frames = this.orb.frames || [];
    let currentFrame = frames[0] || null;
    for (const f of frames) {
      if (prog >= f.t) currentFrame = f;
    }

    if (currentFrame && currentFrame.caption) {
      const cap = interpolateLore(currentFrame.caption, this.cast);
      ctx.save();
      ctx.globalAlpha = alpha * 0.96;
      ctx.fillStyle = this.orb.sceneType === 'old_man_shard' ? '#f5e2ae' : '#f1eadb';
      ctx.font = `${this.orb.sceneType === 'old_man_shard' ? 'italic ' : ''}${Math.max(15, Math.min(18.5, Math.round(W * 0.013)))}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      this._drawCenteredWrapped(ctx, cap, W * 0.5, H - barH * 0.52, Math.min(W * 0.78, 920), 24);
      ctx.restore();
    }

    ctx.restore();
  }

  _renderAtmosphericFX(ctx, W, H, prog, t, orb, accent) {
    const cx = W * 0.5;
    const cy = H * 0.5;
    const type = orb.sceneType;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    if (type === 'soul_borrowing') {
      // Soft animated golden shimmer pulsing over the glowing forehead seal & drifting soul wisps!
      const pulse = 0.6 + 0.4 * Math.sin(t * 3.4);
      const gx = W * 0.555;
      const gy = H * 0.71;
      const mg = ctx.createRadialGradient(gx, gy, 2, gx, gy, 58);
      mg.addColorStop(0, `rgba(254, 240, 178, ${0.55 * pulse})`);
      mg.addColorStop(1, 'rgba(245, 184, 65, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(gx, gy, 58, 0, Math.PI * 2); ctx.fill();

      for (let i = 0; i < 16; i++) {
        const p = (prog * 1.4 + i * 0.06) % 1;
        const mx = gx - p * W * 0.08 + Math.sin(t * 2 + i) * 14;
        const my = gy - p * H * 0.24;
        ctx.fillStyle = `rgba(254, 242, 185, ${Math.sin(p * Math.PI) * 0.46})`;
        ctx.beginPath(); ctx.arc(mx, my, 1.8 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
    } else if (type === 'gov_warship' || type === 'first_blood' || type === 'battle_the_end') {
      // Subtle animated golden cannon flare pulses
      const fl = Math.max(0, Math.sin(t * 3.8)) * 0.34;
      const fg = ctx.createRadialGradient(W * 0.44, H * 0.56, 4, W * 0.44, H * 0.56, 130);
      fg.addColorStop(0, `rgba(255, 200, 110, ${fl})`);
      fg.addColorStop(1, 'rgba(255, 140, 50, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(W * 0.44, H * 0.56, 130, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'vereth_seer' && prog > 0.62) {
      const reveal = Math.min(1, (prog - 0.62) / 0.25);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(253, 224, 130, ${reveal * 0.92})`;
      ctx.font = 'italic 38px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(245, 158, 11, 0.85)';
      ctx.shadowBlur = 22;
      ctx.fillText(interpolateLore('{{vcFull}}', this.cast), cx, cy + 16);
      ctx.shadowBlur = 0;
    } else if (type === 'final_why' && prog > 0.78) {
      const fa = Math.min(1, (prog - 0.78) / 0.16);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(255, 255, 255, ${fa * 0.94})`;
      ctx.font = 'italic 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Why?', cx, cy);
    } else {
      // Gentle atmospheric drifting dust / lantern sparks / mist motes matching the orb's palette
      for (let i = 0; i < 18; i++) {
        const mx = ((i * 59 + prog * 30) % 100) * W * 0.01;
        const my = ((i * 43 - prog * 24 + 100) % 100) * H * 0.01;
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.16 + 0.22 * Math.sin(t * 2 + i);
        ctx.beginPath(); ctx.arc(mx, my, 1.5 + (i % 3) * 0.8, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawCenteredWrapped(ctx, text, cx, y, maxW, lineH) {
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
