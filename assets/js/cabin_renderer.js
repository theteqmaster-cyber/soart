/**
 * cabin_renderer.js — View 1: Inside the Cabin of the Carybrl (Unified Forward Cycle Edition)
 *
 * Uses the user's unified stylized painted beanie-Captain Cabin plates with surgical live
 * stern-window transparency so our WebGL2 GLSL ocean & circadian sky shine straight through:
 *   - Normal Sailing: `forward/cabin_writing.png` (Captain seated writing at desk)
 *   - Thread of Time Tipped (Stasis): smoothly crossfades to `forward/cabin_standing.png`
 *     (Captain literally rises from his empty chair and stands calmly gazing out the frozen window!)
 *   - All 5 physical Cabin relics hit-mapped accurately in BOTH poses:
 *       1. Record Player (Gramophone — live spinning groove & record color incl. MSpot magenta)
 *       2. Cursed Diary (open ledger — click leans down to crisp 14-leaf DiaryRenderer)
 *       3. Special / Reverse Compass (live rotating needle — click leans into brass Compass closeup)
 *       4. The Thread of Time (live falling golden sand / stasis glow — click tips/rights hourglass)
 *       5. Magic Orb Shelf Portal (glowing crystal orb / shelf — pulses when missed events await;
 *          clicking opens the diegetic Carved Magic Orb Shelf lean-in with all 14 Circle + 7 History + 12 Deep sockets!)
 */

import { ORB_EVENTS } from './lore_data.js';

export class CabinRenderer {
  constructor() {
    this.hotspots = [];
    this.shelfHotspots = [];
    this.hoveredId = null;

    const v = (window.SOART_BOOT && window.SOART_BOOT.assetV) || '1';
    this.plateWriting = this._loadImg(`/soart/assets/art/forward/cabin_writing.png?v=${v}`);
    this.plateStanding = this._loadImg(`/soart/assets/art/forward/cabin_standing.png?v=${v}`);
    this.plateShelfBg = this._loadImg(`/soart/assets/art/forward/cabin_shelf_bg.jpg?v=${v}`);

    this.stasisBlend = 0; // Smooth 0 (seated writing) -> 1 (standing at window)
    this.dust = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 83 + 17) % 1000) / 1000,
      y: ((i * 59 + 31) % 1000) / 1000,
      r: 0.9 + (i % 3) * 0.75,
      ph: i * 1.1,
    }));
    this.windowRain = Array.from({ length: 36 }, (_, i) => ({
      x: ((i * 47) % 1000) / 1000,
      y: ((i * 71) % 1000) / 1000,
      spd: 0.16 + (i % 4) * 0.06,
      len: 10 + (i % 4) * 5,
    }));
    this.vinylAngle = 0;
    this.compassAngle = 0;
    this.evaporateAlpha = 0;
    this.captainWriteCycle = 0;
  }

  _loadImg(src) {
    const img = new Image();
    img._ready = false;
    img.onload = () => { img._ready = true; };
    img.src = src;
    return img;
  }

  _computeCover(W, H) {
    const iw = 1600;
    const ih = 900;
    const scale = Math.max(W / iw, H / ih) * 1.045;
    const dw = iw * scale;
    const dh = ih * scale;
    return { dx: (W - dw) * 0.5, dy: (H - dh) * 0.5, dw, dh, scale };
  }

  update(dt, state, region, worldRain) {
    this.vinylAngle += dt * 1.85;

    // Smooth crossfade between seated writing Captain & standing stasis Captain!
    const targetStasis = state.thread_tipped ? 1 : 0;
    this.stasisBlend += (targetStasis - this.stasisBlend) * Math.min(1, dt * 2.4);

    // Subtle quill ink evaporation pulse over the desk ledger
    this.captainWriteCycle = (this.captainWriteCycle + dt * 0.09) % 1;
    if (this.captainWriteCycle > 0.22 && this.captainWriteCycle < 0.48) {
      this.evaporateAlpha = Math.min(1, (this.captainWriteCycle - 0.22) * 4.8);
    } else if (this.captainWriteCycle >= 0.48 && this.captainWriteCycle < 0.68) {
      this.evaporateAlpha = Math.max(0, 1 - (this.captainWriteCycle - 0.48) * 5.0);
    } else {
      this.evaporateAlpha = 0;
    }

    // Special / Reverse Compass angle
    let targetCompass = ((state.day % 4) / 4) * Math.PI * 2;
    if (region.id === 'zone3') {
      targetCompass = 2.4 + Math.sin(this.vinylAngle * 0.3) * 0.08;
    } else if (region.reverse) {
      targetCompass = Math.PI - ((state.day - 4) / 8) * Math.PI * 2;
    } else if (region.act >= 3) {
      targetCompass = 0;
    }
    this.compassAngle += (targetCompass - this.compassAngle) * Math.min(1, dt * 1.8);

    // Rain streaks on glass freeze when Thread of Time is tipped!
    if (!state.thread_tipped && worldRain > 0.05) {
      for (const d of this.windowRain) {
        d.y += d.spd * dt * (0.55 + worldRain);
        if (d.y > 1.05) { d.y = -0.05; d.x = Math.random(); }
      }
    }
  }

  hitTest(x, y, inShelfCloseup = false) {
    const list = inShelfCloseup ? this.shelfHotspots : this.hotspots;
    for (let i = list.length - 1; i >= 0; i--) {
      const h = list[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        return h;
      }
    }
    return null;
  }

  /**
   * Main Inside Cabin View (View 1)
   */
  render(ctx, W, H, t, state, cast, region, dayFrac, orbsMap, worldRenderer, parX, parY) {
    this.hotspots = [];
    const swayX = Math.sin(t * 0.92) * 3.2 + parX * 0.52;
    const swayY = Math.cos(t * 1.22) * 2.4 + parY * 0.42;
    const roll = Math.sin(t * 0.78) * 0.005;

    const cov = this._computeCover(W, H);
    const px = (nx) => cov.dx + nx * cov.dw + swayX;
    const py = (ny) => cov.dy + ny * cov.dh + swayY;

    const standingMode = this.stasisBlend > 0.5;

    // 1. Window rain streaks & subtle atmospheric wildlife clipped right behind the stern window!
    const winX = px(0.50);
    const winY = py(0.08);
    const winW = 0.46 * cov.dw;
    const winH = 0.52 * cov.dh;
    ctx.save();
    ctx.beginPath();
    ctx.rect(winX, winY, winW, winH);
    ctx.clip();
    if (!region.submerged && worldRenderer.rainIntensity > 0.06) {
      ctx.strokeStyle = `rgba(220, 238, 255, ${worldRenderer.rainIntensity * 0.42})`;
      ctx.lineWidth = 1.3;
      for (const d of this.windowRain) {
        const rx = winX + d.x * winW;
        const ry = winY + d.y * winH;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 1.5, ry + d.len); ctx.stroke();
      }
    }
    ctx.restore();

    // 2. Render Unified Beanie-Captain Cabin Plates (smoothly crossfading Seated Writing <-> Standing Stasis!)
    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);
    ctx.rotate(roll);
    ctx.translate(-W * 0.5, -H * 0.5);

    if (this.stasisBlend < 0.995 && this.plateWriting._ready) {
      ctx.globalAlpha = 1 - this.stasisBlend;
      ctx.drawImage(this.plateWriting, cov.dx + swayX, cov.dy + swayY, cov.dw, cov.dh);
    }
    if (this.stasisBlend > 0.005 && this.plateStanding._ready) {
      ctx.globalAlpha = this.stasisBlend;
      ctx.drawImage(this.plateStanding, cov.dx + swayX, cov.dy + swayY, cov.dw, cov.dh);
    }
    ctx.globalAlpha = 1;

    // Subtle circadian/regional interior tint so night/Zone 3/Zone 4 feel truly cohesive with the window sky!
    const light = worldRenderer.getLighting(dayFrac, region);
    if (region.submerged) {
      ctx.fillStyle = 'rgba(8, 92, 122, 0.24)';
      ctx.fillRect(0, 0, W, H);
    } else if (region.id === 'zone3') {
      ctx.fillStyle = 'rgba(14, 34, 58, 0.24)';
      ctx.fillRect(0, 0, W, H);
    } else if (region.id === 'zone4') {
      ctx.fillStyle = 'rgba(165, 178, 195, 0.12)';
      ctx.fillRect(0, 0, W, H);
    } else if (light.nightAmt > 0.3) {
      ctx.fillStyle = `rgba(6, 10, 22, ${light.nightAmt * 0.32})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Check if any Orb is pulsing (missed event awaiting discovery!) or how many unlocked
    let pulsingCount = 0;
    let unlockedCount = 0;
    for (const k of Object.keys(orbsMap)) {
      if (orbsMap[k] && orbsMap[k].status !== 'locked') {
        unlockedCount++;
        if (orbsMap[k].status === 'pulsing') pulsingCount++;
      }
    }

    // 3. Exact Measured Relics & Live Overlays matched to active Cabin Pose!
    if (!standingMode) {
      // ── SEATED WRITING CABIN (cabin_writing.png) ──
      // Relic 1: Gramophone (left shelf)
      this.hotspots.push({ id: 'record_player', x: px(0.115), y: py(0.240), w: 0.115 * cov.dw, h: 0.235 * cov.dh });
      this._drawGramophoneFX(ctx, px(0.172), py(0.388), cov.dw * 0.025, state);

      // Relic 2: Cursed Diary (open desk ledger)
      const dRect = { x: px(0.405), y: py(0.695), w: 0.285 * cov.dw, h: 0.260 * cov.dh };
      this.hotspots.push({ id: 'diary', ...dRect });
      this._drawDiaryFX(ctx, dRect);

      // Relic 3: Special / Reverse Compass
      const cX = px(0.678), cY = py(0.672), cR = cov.dw * 0.028;
      this.hotspots.push({ id: 'compass', x: cX - cR * 1.4, y: cY - cR * 1.2, w: cR * 2.8, h: cR * 2.4 });
      this._drawCompassFX(ctx, cX, cY, cR, region);

      // Relic 4: The Thread of Time Hourglass
      const hX = px(0.763), hY = py(0.620), hH = cov.dh * 0.22;
      this.hotspots.push({ id: 'thread_of_time', x: px(0.720), y: py(0.495), w: 0.085 * cov.dw, h: 0.250 * cov.dh });
      this._drawHourglassFX(ctx, hX, hY, hH, state, t);

      // Relic 5: Magic Orb Portal (glowing crystal orb on back sill!)
      const oX = px(0.553), oY = py(0.376), oR = cov.dw * 0.032;
      this.hotspots.push({ id: 'orb_shelf', x: oX - oR * 1.25, y: oY - oR * 1.45, w: oR * 2.5, h: oR * 2.9 });
      this._drawOrbPortalFX(ctx, oX, oY, oR, pulsingCount, unlockedCount, region, t);

      // Live flickering warm glow on the foreground right brass lantern
      this._drawLanternBloom(ctx, px(0.892), py(0.625), cov.dw * 0.28, region, t);
    } else {
      // ── STANDING STASIS CABIN (cabin_standing.png) ──
      // Relic 1: Gramophone (back center-left cabinet)
      this.hotspots.push({ id: 'record_player', x: px(0.240), y: py(0.320), w: 0.125 * cov.dw, h: 0.230 * cov.dh });
      this._drawGramophoneFX(ctx, px(0.312), py(0.472), cov.dw * 0.024, state);

      // Relic 2: Cursed Diary (open desk ledger)
      const dRect = { x: px(0.195), y: py(0.665), w: 0.160 * cov.dw, h: 0.125 * cov.dh };
      this.hotspots.push({ id: 'diary', ...dRect });
      this._drawDiaryFX(ctx, dRect);

      // Relic 3: Special / Reverse Compass
      const cX = px(0.338), cY = py(0.772), cR = cov.dw * 0.025;
      this.hotspots.push({ id: 'compass', x: cX - cR * 1.4, y: cY - cR * 1.2, w: cR * 2.8, h: cR * 2.4 });
      this._drawCompassFX(ctx, cX, cY, cR, region);

      // Relic 4: The Thread of Time Hourglass (foreground left of desk)
      const hX = px(0.160), hY = py(0.710), hH = cov.dh * 0.26;
      this.hotspots.push({ id: 'thread_of_time', x: px(0.105), y: py(0.560), w: 0.110 * cov.dw, h: 0.305 * cov.dh });
      this._drawHourglassFX(ctx, hX, hY, hH, state, t);

      // Relic 5: Magic Orb Shelf (glowing glass orbs on upper-left timber shelf!)
      const oX = px(0.105), oY = py(0.285), oR = cov.dw * 0.048;
      this.hotspots.push({ id: 'orb_shelf', x: px(0.020), y: py(0.195), w: 0.165 * cov.dw, h: 0.165 * cov.dh });
      this._drawOrbPortalFX(ctx, oX, oY, oR, pulsingCount, unlockedCount, region, t);

      // Flickering desk + ceiling brass lanterns
      this._drawLanternBloom(ctx, px(0.072), py(0.615), cov.dw * 0.22, region, t);
      this._drawLanternBloom(ctx, px(0.352), py(0.180), cov.dw * 0.24, region, t);
    }

    // 4. Floating Golden Dust Motes (FREEZE solid during Thread of Time stasis!)
    const dustT = state.thread_tipped ? 0 : t;
    for (const d of this.dust) {
      const dx = d.x * W + Math.sin(dustT * 0.45 + d.ph) * 14;
      const dy = d.y * H + Math.cos(dustT * 0.35 + d.ph) * 9;
      ctx.fillStyle = `rgba(255, 228, 175, ${0.14 + 0.13 * Math.sin(dustT * 1.2 + d.ph)})`;
      ctx.beginPath(); ctx.arc(dx, dy, d.r, 0, Math.PI * 2); ctx.fill();
    }

    // Subtle cool silver-blue rim vignette when Thread of Time stasis is active
    if (this.stasisBlend > 0.05) {
      const vg = ctx.createRadialGradient(W * 0.62, H * 0.45, cov.dw * 0.18, W * 0.5, H * 0.5, cov.dw * 0.65);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, `rgba(125, 195, 238, ${0.20 * this.stasisBlend})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  _drawLanternBloom(ctx, x, y, r, region, t) {
    const flick = 0.91 + 0.09 * Math.sin(t * 7.1) * Math.cos(t * 3.7);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    const c = region.id === 'zone3' ? 'rgba(96, 195, 255,' : region.submerged ? 'rgba(64, 224, 245,' : 'rgba(255, 190, 92,';
    g.addColorStop(0, `${c} ${0.34 * flick})`);
    g.addColorStop(0.45, `${c} ${0.10 * flick})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  _drawGramophoneFX(ctx, x, y, r, state) {
    const hovered = this.hoveredId === 'record_player';
    ctx.save();
    if (hovered) {
      ctx.globalCompositeOperation = 'screen';
      const hg = ctx.createRadialGradient(x, y - r * 0.6, 4, x, y - r * 0.4, r * 3.1);
      hg.addColorStop(0, 'rgba(255, 214, 130, 0.40)');
      hg.addColorStop(1, 'rgba(255, 214, 130, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(x, y - r * 0.4, r * 3.1, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    // Live spinning vinyl highlight & colored label (magenta = MSpot Sea Vault!)
    ctx.translate(x, y);
    ctx.scale(1, 0.34);
    const cols = ['#d97706', '#64748b', '#0d9488', '#3b82f6', '#d946ef'];
    ctx.fillStyle = cols[state.active_record % 5] || '#d97706';
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.46)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.72, this.vinylAngle, this.vinylAngle + 0.95); ctx.stroke();
    ctx.restore();
  }

  _drawDiaryFX(ctx, rect) {
    const hovered = this.hoveredId === 'diary';
    ctx.save();
    if (hovered) {
      const cx = rect.x + rect.w * 0.5;
      const cy = rect.y + rect.h * 0.5;
      ctx.globalCompositeOperation = 'screen';
      const hg = ctx.createRadialGradient(cx, cy, 8, cx, cy, rect.w * 0.72);
      hg.addColorStop(0, 'rgba(255, 224, 150, 0.30)');
      hg.addColorStop(1, 'rgba(255, 224, 150, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(cx, cy, rect.w * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    if (this.evaporateAlpha > 0.04) {
      ctx.fillStyle = `rgba(255, 238, 195, ${this.evaporateAlpha * 0.14})`;
      ctx.beginPath();
      ctx.ellipse(rect.x + rect.w * 0.54, rect.y + rect.h * 0.46, rect.w * 0.20, rect.h * 0.18, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawCompassFX(ctx, x, y, r, region) {
    const hovered = this.hoveredId === 'compass';
    ctx.save();
    if (hovered) {
      ctx.globalCompositeOperation = 'screen';
      const hg = ctx.createRadialGradient(x, y, 4, x, y, r * 2.6);
      hg.addColorStop(0, 'rgba(251, 191, 36, 0.48)');
      hg.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.translate(x, y);
    ctx.scale(1, 0.48);
    ctx.rotate(this.compassAngle);
    ctx.fillStyle = region.reverse ? '#c084fc' : region.submerged ? '#22d3ee' : '#fde047';
    ctx.beginPath(); ctx.moveTo(0, -r * 0.68); ctx.lineTo(r * 0.15, 0); ctx.lineTo(-r * 0.15, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  _drawHourglassFX(ctx, x, y, h, state, t) {
    const hovered = this.hoveredId === 'thread_of_time';
    ctx.save();
    if (hovered || state.thread_tipped) {
      ctx.globalCompositeOperation = 'screen';
      const hg = ctx.createRadialGradient(x, y, 4, x, y, h * 0.72);
      hg.addColorStop(0, state.thread_tipped ? 'rgba(125, 211, 252, 0.56)' : 'rgba(251, 191, 36, 0.36)');
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(x, y, h * 0.72, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    if (!state.thread_tipped) {
      ctx.strokeStyle = 'rgba(254, 240, 178, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([2.5, 3]);
      ctx.lineDashOffset = -t * 16;
      ctx.beginPath(); ctx.moveTo(x, y - h * 0.04); ctx.lineTo(x, y + h * 0.24); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, h * 0.22, h * 0.075, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  _drawOrbPortalFX(ctx, x, y, r, pulsingCount, unlockedCount, region, t) {
    const hovered = this.hoveredId === 'orb_shelf';
    const hasPulse = pulsingCount > 0;
    const pulse = hasPulse ? (0.55 + 0.45 * Math.sin(t * 4.2)) : (0.72 + 0.28 * Math.sin(t * 1.4));
    const glowR = r * (hovered ? 3.2 : hasPulse ? 2.8 : unlockedCount > 0 ? 2.2 : 1.5);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(x, y, 2, x, y, glowR);
    if (hasPulse) {
      g.addColorStop(0, `rgba(254, 240, 178, ${0.82 * pulse})`);
      g.addColorStop(0.45, `rgba(245, 184, 65, ${0.42 * pulse})`);
    } else {
      g.addColorStop(0, `rgba(186, 230, 253, ${(hovered ? 0.62 : 0.36) * pulse})`);
      g.addColorStop(0.45, `rgba(96, 165, 250, ${(hovered ? 0.28 : 0.16) * pulse})`);
    }
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, glowR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /**
   * Diegetic Close-Up Lean-In: The Magic Orb Shelf (Opened by clicking the Glowing Crystal Orb in Cabin!)
   * Displays all 3 canonical tiers cleanly:
   *   - Circle Rows (2 / 3 / 4 / 5 = 14 Forward Orbs, splitting into Shadow Twins in Reverse)
   *   - History Tray (7 amber slots — Interlude + 4 Reverse Shards + Vault)
   *   - Deep Rail (12 lower shadow sockets — Erased Sea + Beyond The End)
   */
  renderOrbShelfCloseup(ctx, W, H, t, state, orbsMap) {
    this.shelfHotspots = [];
    ctx.save();

    // Softly blurred/darkened Cabin Shelf backdrop (#05)
    if (this.plateShelfBg && this.plateShelfBg._ready) {
      const cov = this._computeCover(W, H);
      ctx.globalAlpha = 0.28;
      ctx.drawImage(this.plateShelfBg, cov.dx, cov.dy, cov.dw, cov.dh);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(5, 6, 12, 0.80)';
    ctx.fillRect(0, 0, W, H);

    // Carved weathered dark-oak Magic Orb Shelf cabinet centered cleanly
    const sw = Math.min(W * 0.78, 860);
    const sh = Math.min(H * 0.80, 580);
    const sx = (W - sw) * 0.5;
    const sy = (H - sh) * 0.5;

    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 45;
    ctx.fillStyle = '#1b110b';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#5c3c22';
    ctx.lineWidth = 6;
    ctx.strokeRect(sx, sy, sw, sh);
    ctx.strokeStyle = 'rgba(218, 178, 108, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx + 8, sy + 8, sw - 16, sh - 16);

    // Three dark oak horizontal shelf ledges separating Circle Rows / History Tray / Deep Rail
    const yCircleEnd = sy + sh * 0.58;
    const yHistoryEnd = sy + sh * 0.78;
    ctx.fillStyle = '#3d2515';
    ctx.fillRect(sx - 8, yCircleEnd, sw + 16, 10);
    ctx.fillRect(sx - 8, yHistoryEnd, sw + 16, 10);

    const drawSocket = (orb, ox, oy, rad) => {
      const st = orbsMap[orb.id];
      const shadowTwin = ORB_EVENTS.find((o) => o.slotGroup === 'shadow' && o.pairOf === orb.id);
      const twinSt = shadowTwin ? orbsMap[shadowTwin.id] : null;
      const activeOrb = (twinSt && twinSt.status !== 'locked') ? shadowTwin : orb;
      const activeSt = (twinSt && twinSt.status !== 'locked') ? twinSt : st;
      const unlocked = !!(activeSt && activeSt.status !== 'locked');
      const pulsing = !!(activeSt && activeSt.status === 'pulsing');
      const hovered = this.hoveredId === `orb:${activeOrb.id}`;

      if (unlocked) {
        this.shelfHotspots.push({
          id: `orb:${activeOrb.id}`,
          orbId: activeOrb.id,
          x: ox - rad - 8, y: oy - rad - 8, w: (rad + 8) * 2, h: (rad + 8) * 2,
        });
      }

      // Recessed dark velvet glass socket
      ctx.fillStyle = 'rgba(5, 7, 13, 0.90)';
      ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = hovered ? '#fde68a' : unlocked ? 'rgba(220, 195, 145, 0.45)' : 'rgba(130, 115, 98, 0.22)';
      ctx.lineWidth = hovered ? 2.4 : 1.2;
      ctx.stroke();

      if (!unlocked) return;

      const pulseAmp = pulsing ? (0.62 + 0.38 * Math.sin(t * 4.5)) : 1.0;
      const glowR = rad * (hovered ? 2.6 : pulsing ? 2.35 : 1.7);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = pulseAmp;
      const og = ctx.createRadialGradient(ox, oy, 2, ox, oy, glowR);
      og.addColorStop(0, activeOrb.glow || '#fde68a');
      og.addColorStop(0.45, activeOrb.color || '#f5b841');
      og.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(ox, oy, glowR, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';

      ctx.fillStyle = activeOrb.color;
      ctx.beginPath(); ctx.arc(ox, oy, rad * 0.80, 0, Math.PI * 2); ctx.fill();

      // Reverse Circle split shadow seam
      if (state.day >= 4.0 && orb.slotGroup === 'circle') {
        ctx.fillStyle = twinSt && twinSt.status !== 'locked' ? twinSt.color : 'rgba(10, 6, 16, 0.72)';
        ctx.beginPath(); ctx.arc(ox, oy, rad * 0.80, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();
      }

      // Glass sphere specular gleam
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath(); ctx.arc(ox - rad * 0.28, oy - rad * 0.28, rad * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    // Tier 1: Circle Rows (2 / 3 / 4 / 5)
    const rowCounts = [2, 3, 4, 5];
    const circleOrbs = ORB_EVENTS.filter((o) => o.slotGroup === 'circle');
    const rStep = (yCircleEnd - sy - 24) / 4;
    const radC = Math.min(24, sw / 30);
    for (const o of circleOrbs) {
      const cnt = rowCounts[o.row];
      const ox = sx + 48 + ((sw - 96) / (cnt + 1)) * (o.col + 1);
      const oy = sy + 18 + rStep * (o.row + 0.5);
      drawSocket(o, ox, oy, radC);
    }

    // Tier 2: History Tray (7 amber slots)
    const histOrbs = ORB_EVENTS.filter((o) => o.slotGroup === 'history');
    const radH = Math.min(20, sw / 34);
    histOrbs.forEach((o, i) => {
      const ox = sx + 48 + ((sw - 96) / (histOrbs.length + 1)) * (i + 1);
      const oy = yCircleEnd + (yHistoryEnd - yCircleEnd) * 0.54;
      drawSocket(o, ox, oy, radH);
    });

    // Tier 3: Deep Rail (12 lower sockets)
    const deepOrbs = ORB_EVENTS.filter((o) => o.slotGroup === 'deep');
    const radD = Math.min(16, sw / 42);
    deepOrbs.forEach((o, i) => {
      const ox = sx + 34 + ((sw - 68) / (deepOrbs.length + 1)) * (i + 1);
      const oy = yHistoryEnd + (sy + sh - yHistoryEnd) * 0.54;
      drawSocket(o, ox, oy, radD);
    });

    ctx.restore();
  }

  /**
   * Tactile Close-Up Lean-In: The Special / Reverse Compass
   */
  renderCompassCloseup(ctx, W, H, t, state, region) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 5, 10, 0.84)';
    ctx.fillRect(0, 0, W, H);

    const cx = W * 0.5;
    const cy = H * 0.5;
    const r = Math.min(W, H) * 0.28;

    const bg = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r * 1.12);
    bg.addColorStop(0, '#e3be72');
    bg.addColorStop(0.65, '#8c6525');
    bg.addColorStop(1, '#3b270b');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.08, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = region.reverse ? '#160c24' : region.submerged ? '#051f2d' : '#0b1424';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(218, 184, 114, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.arc(cx, cy, r * 0.48, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI * 2) / 36;
      const major = i % 9 === 0;
      ctx.strokeStyle = major ? 'rgba(245, 208, 128, 0.82)' : 'rgba(218, 184, 114, 0.28)';
      ctx.lineWidth = major ? 2.4 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * (major ? 0.73 : 0.82), cy + Math.sin(a) * r * (major ? 0.73 : 0.82));
      ctx.lineTo(cx + Math.cos(a) * r * 0.90, cy + Math.sin(a) * r * 0.90);
      ctx.stroke();
    }

    const tremor = state.thread_tipped ? 0 : Math.sin(t * 2.2) * 0.015;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.compassAngle + tremor);
    ctx.fillStyle = region.reverse ? '#c084fc' : region.submerged ? '#22d3ee' : '#f5b841';
    ctx.beginPath(); ctx.moveTo(0, -r * 0.76); ctx.lineTo(r * 0.10, 0); ctx.lineTo(-r * 0.10, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.moveTo(0, r * 0.76); ctx.lineTo(r * 0.08, 0); ctx.lineTo(-r * 0.08, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}
