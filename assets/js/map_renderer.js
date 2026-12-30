/**
 * map_renderer.js — Canonical Option A Two-Phase Wall Chart of Wanderyl (6th Cabin Relic!)
 *
 * Strictly faithful to the post-Division geography of Wanderyl & the author's mBoard sketch:
 *  - PHASE 1 (Days 0.0 -> 3.99 — Before Event 14 "Beginning Again"):
 *      Hand-inked Mariner's LINEAR DEAD-RECKONING STRIP CHART (left -> right):
 *        • Preserves "no satellites or aerial maps" AND protects the Day 4 circular-world twist!
 *        • Only inks shores, small island clusters, open-sea crossings, docking ports & Gov sea bases
 *          ACTUALLY sailed past so far (1-to-1 synced with `getPassageForDay()`!).
 *        • Everything ahead fades into blank "Uncharted Waters" parchment (ZERO Zone 2–4 spoilers on Day 1!).
 *        • Subtle eerie clue: hand-inked compass bearings along the top edge drift slightly (E -> ESE -> SE -> S...).
 *  - PHASE 2 (Day 4.0+ — Right After Event 14 proves the circular world!):
 *      Transforms into the TRUE 4-ARC WANDERYL RING AROUND THE HOLLOW FORBIDDEN CENTER:
 *        • 4 separate curved Zone landmasses (Z1 Top, Z2 Right, Z3 Bottom, Z4 Left) — NO central continent!
 *        • Swirling mist-shrouded hollow center sea (Infinity Sea / twin hidden heart) staying dark until Act III.
 *        • Outer ring tracks Forward (clockwise, crimson) & Reverse (counter-clockwise, violet).
 *        • Act III–IV (Day 12+): breaks off the ring and plunges STRAIGHT INWARD into the dark center!
 */

import { ORB_EVENTS, getPassageForDay } from './lore_data.js';

export class MapRenderer {
  constructor() {
    this.openProgress = 0;
    this.chartRect = null;
    this.grainCanvas = this._buildParchmentGrain();
  }

  _buildParchmentGrain() {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const g = c.getContext('2d');
    if (!g) return null;
    for (let i = 0; i < 1200; i++) {
      const x = (i * 67) % 160;
      const y = (i * 43 + Math.floor(i / 18) * 11) % 160;
      g.fillStyle = i % 3 === 0 ? 'rgba(98, 66, 34, 0.05)' : 'rgba(255, 246, 224, 0.05)';
      g.fillRect(x, y, 2, 1.5);
    }
    return c;
  }

  onOpen() {
    this.openProgress = 0.05;
  }

  handleClick(x, y) {
    if (!this.chartRect) return 'close';
    const r = this.chartRect;
    if (x < r.x - 24 || x > r.x + r.w + 24 || y < r.y - 24 || y > r.y + r.h + 24) {
      return 'close';
    }
    if (x > r.x + r.w - 52 && y < r.y + 52) {
      return 'close';
    }
    return 'stay';
  }

  _dayToRingAngle(day) {
    const f = ((day % 4.0) + 4.0) % 4.0;
    return -Math.PI * 0.5 + (f / 4.0) * Math.PI * 2.0;
  }

  _reverseDayToRingAngle(day) {
    const frac = Math.max(0, Math.min(1, (day - 4.0) / 8.0));
    return -Math.PI * 0.5 - frac * Math.PI * 2.0;
  }

  render(ctx, W, H, dt, state, cast, region, orbs, t) {
    if (this.openProgress < 1) {
      this.openProgress = Math.min(1, this.openProgress + dt * 3.8);
    }
    const ease = 1 - Math.pow(1 - this.openProgress, 3);
    const day = Math.max(0, state.day || 0);
    const dayNum = Math.min(25, Math.max(1, Math.floor(day) + 1));
    const cycleNum = state.cycle_number || 1;
    const isCircleRevealed = day >= 4.0;
    const passage = getPassageForDay(day, cycleNum);

    ctx.save();
    ctx.fillStyle = `rgba(4, 5, 9, ${0.84 * ease})`;
    ctx.fillRect(0, 0, W, H);

    // Chart scroll dimensions
    const cw = Math.min(W * 0.88, 1080);
    const ch = Math.min(H * 0.84, 660);
    const cx0 = (W - cw) * 0.5;
    const cy0 = (H - ch) * 0.5 + (1 - ease) * 26;
    this.chartRect = { x: cx0, y: cy0, w: cw, h: ch };

    // Drop shadow + dark oak scroll frame
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 45;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#3b2414';
    this._roundRect(ctx, cx0 - 16, cy0 - 14, cw + 32, ch + 28, 10);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Warm antique cartographer parchment
    const bg = ctx.createLinearGradient(cx0, cy0, cx0 + cw, cy0 + ch);
    bg.addColorStop(0, '#efe1bf');
    bg.addColorStop(0.5, '#e6d2a4');
    bg.addColorStop(1, '#d5bc88');
    ctx.fillStyle = bg;
    ctx.fillRect(cx0, cy0, cw, ch);

    if (this.grainCanvas) {
      const pat = ctx.createPattern(this.grainCanvas, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(cx0, cy0, cw, ch);
      }
    }

    // Swaying warm Cabin lantern glow across parchment
    const lx = W * 0.5 + Math.sin(t * 0.65) * 18;
    const ly = cy0 + ch * 0.38 + Math.cos(t * 0.48) * 10;
    const lg = ctx.createRadialGradient(lx, ly, 25, lx, ly, cw * 0.62);
    lg.addColorStop(0, 'rgba(255, 228, 158, 0.30)');
    lg.addColorStop(1, 'rgba(92, 54, 24, 0.24)');
    ctx.fillStyle = lg;
    ctx.fillRect(cx0, cy0, cw, ch);

    // Double nautical border + 4 brass tack pins
    ctx.strokeStyle = 'rgba(74, 46, 22, 0.74)';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(cx0 + 18, cy0 + 18, cw - 36, ch - 36);
    ctx.lineWidth = 1.1;
    ctx.strokeRect(cx0 + 25, cy0 + 25, cw - 50, ch - 50);

    for (const [px, py] of [[cx0 + 12, cy0 + 12], [cx0 + cw - 12, cy0 + 12], [cx0 + 12, cy0 + ch - 12], [cx0 + cw - 12, cy0 + ch - 12]]) {
      ctx.fillStyle = '#a87d38';
      ctx.beginPath(); ctx.arc(px, py, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f6df98';
      ctx.beginPath(); ctx.arc(px - 1.5, py - 1.5, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    // Left 62% = Active Map Area; Right 34% = Voyage Cartouche
    const mapBox = { x: cx0 + 40, y: cy0 + 44, w: cw * 0.60, h: ch - 88 };

    if (!isCircleRevealed) {
      this._renderLinearStripChart(ctx, mapBox, day, cycleNum, cast, orbs, t);
    } else {
      this._renderFourArcRingChart(ctx, mapBox, day, cycleNum, cast, orbs, t);
    }

    // Right-hand Voyage Cartouche Panel
    this._renderCartouche(ctx, cx0, cy0, cw, ch, state, day, dayNum, cycleNum, cast, region, passage, orbs, isCircleRevealed);

    // Top-right Crimson Wax Close Seal
    const sx = cx0 + cw - 28;
    const sy = cy0 + 28;
    ctx.fillStyle = '#8b1e24';
    ctx.beginPath(); ctx.arc(sx, sy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 180, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#fae8cf';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('×', sx, sy + 5.5);

    ctx.restore();
  }

  /**
   * PHASE 1 (Days 0.0 -> 3.99): Hand-Inked Linear Mariner's Dead-Reckoning Strip Chart!
   *  - Shows ONLY sailed waters left -> right; uncharted parchment fades blank ahead!
   *  - 1-to-1 synced with `getPassageForDay()` so shores, small islands, ports, Gov bases & open sea match 3D!
   *  - Subtle drifting compass bearings along top edge (E -> ESE -> SE -> S...) quietly foreshadow the Circle!
   */
  _renderLinearStripChart(ctx, box, day, cycleNum, cast, orbs, t) {
    const padX = 28;
    const x0 = box.x + padX;
    const x1 = box.x + box.w - padX;
    const spanW = x1 - x0;
    const midY = box.y + box.h * 0.54;

    // Viewport spans current 1.0-day horizon window (scrolling smoothly as you progress into Days 1, 2, 3!)
    const windowStart = Math.max(0, Math.floor(day));
    const windowSpan = 1.0; // Shows the current Day's sailing stretch (0..1, 1..2, 2..3, 3..4) cleanly!
    const dayToX = (d) => x0 + Math.max(0, Math.min(1, (d - windowStart) / windowSpan)) * spanW;

    // Subtle latitude/longitude nautical rhumb grid
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 62, 32, 0.13)';
    ctx.lineWidth = 1.0;
    for (let i = 0; i <= 4; i++) {
      const gx = x0 + (i / 4) * spanW;
      ctx.beginPath(); ctx.moveTo(gx, box.y + 38); ctx.lineTo(gx, box.y + box.h - 24); ctx.stroke();
    }
    for (let j = 0; j <= 3; j++) {
      const gy = box.y + 62 + (j / 3) * (box.h - 110);
      ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x1, gy); ctx.stroke();
    }

    // Header: Mariner's Dead-Reckoning Strip + Subtle Drifting Compass Bearings!
    ctx.fillStyle = '#3b2412';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('CAPTAIN’S DEAD-RECKONING LOG  •  FORWARD COURSE', x0, box.y + 16);

    const bearings = ['E', 'E by S', 'ESE', 'SE by E', 'SE', 'SE by S', 'SSE', 'S by E', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNE'];
    ctx.font = 'italic 10.5px Georgia, serif';
    ctx.fillStyle = 'rgba(78, 50, 26, 0.70)';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const dMark = windowStart + (i / 4) * windowSpan;
      if (dMark > day + 0.06) continue;
      const bIdx = Math.floor((dMark / 4.0) * bearings.length) % bearings.length;
      ctx.fillText(`Heading ${bearings[bIdx]}`, x0 + (i / 4) * spanW, box.y + 34);
    }

    // Draw 1-to-1 Passage Geography ONLY up to current live `day`!
    const samples = 48;
    const sailedEnd = Math.min(windowStart + windowSpan, Math.max(windowStart + 0.02, day));
    const shipX = dayToX(day);

    // Subtle sea wash behind sailed track
    const seaColors = {
      0: 'rgba(26, 138, 158, 0.16)',
      1: 'rgba(42, 104, 96, 0.18)',
      2: 'rgba(54, 42, 92, 0.18)',
      3: 'rgba(104, 112, 122, 0.18)',
    };
    ctx.fillStyle = seaColors[Math.min(3, Math.floor(day))] || seaColors[0];
    ctx.fillRect(x0, midY - 78, Math.max(12, shipX - x0 + 26), 156);

    // Ink coastal passages, island clusters, docking ports & Gov sea bases matched 1-to-1 with 3D world!
    for (let i = 0; i < samples; i++) {
      const d0 = windowStart + (i / samples) * windowSpan;
      const d1 = windowStart + ((i + 1) / samples) * windowSpan;
      if (d0 > sailedEnd + 0.015) break;
      const p = getPassageForDay(d0, cycleNum);
      const px0 = dayToX(d0);
      const px1 = dayToX(Math.min(d1, sailedEnd + 0.015));
      const midPx = (px0 + px1) * 0.5;
      const segW = Math.max(4, px1 - px0);

      if (p.id === 'GRAND_COASTLINE' || p.id === 'ZONE_BORDER') {
        // Starboard (lower side of left->right sailing course!) sweeping shore landmass
        const bump = 28 + Math.sin(i * 1.4 + cycleNum) * 14;
        ctx.fillStyle = 'rgba(186, 158, 110, 0.78)';
        ctx.strokeStyle = 'rgba(72, 46, 22, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px0, midY + 94);
        ctx.lineTo(px0, midY + 24 + (i % 2) * 8);
        ctx.quadraticCurveTo(midPx, midY + 18 + bump * 0.35, px1, midY + 28);
        ctx.lineTo(px1, midY + 94);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (i % 3 === 0) this._drawTinyMountain(ctx, midPx, midY + 62, 7);
      } else if (p.id === 'PORT_HEADLAND') {
        // Port (upper side!) headland curving into the channel
        ctx.fillStyle = 'rgba(186, 158, 110, 0.74)';
        ctx.strokeStyle = 'rgba(72, 46, 22, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px0, midY - 94);
        ctx.lineTo(px0, midY - 30);
        ctx.quadraticCurveTo(midPx, midY - 22, px1, midY - 34);
        ctx.lineTo(px1, midY - 94);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.id === 'ISLAND_ARCHIPELAGO') {
        // Small islands on BOTH Port (above) and Starboard (below)!
        ctx.fillStyle = 'rgba(188, 160, 114, 0.82)';
        ctx.strokeStyle = 'rgba(72, 46, 22, 0.76)';
        ctx.lineWidth = 1.2;
        const sideSign = (i % 2 === 0) ? 1 : -1;
        const iy = midY + sideSign * (34 + (i % 3) * 14);
        ctx.beginPath();
        ctx.ellipse(midPx, iy, Math.max(5, segW * 0.65), 6.5, (i % 3) * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.id === 'HARBOR_CHANNEL') {
        // Flanking docking piers!
        ctx.strokeStyle = '#5c3416';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(midPx, midY + 52); ctx.lineTo(midPx, midY + 22);
        ctx.moveTo(midPx - 4, midY + 26); ctx.lineTo(midPx + 4, midY + 26);
        ctx.moveTo(midPx, midY - 46); ctx.lineTo(midPx, midY - 24);
        ctx.stroke();
      } else if (p.id === 'GOV_SEA_BASE') {
        // Twin angular sea bastion square icons flanking the strait!
        ctx.fillStyle = 'rgba(218, 222, 228, 0.85)';
        ctx.strokeStyle = '#2d3a4e';
        ctx.lineWidth = 1.4;
        ctx.fillRect(midPx - 5, midY + 26, 10, 10);
        ctx.strokeRect(midPx - 5, midY + 26, 10, 10);
        ctx.fillRect(midPx - 4, midY - 38, 8, 8);
        ctx.strokeRect(midPx - 4, midY - 38, 8, 8);
      } else {
        // OPEN_OCEAN — delicate hand-inked wave ticks!
        if (i % 2 === 0) {
          ctx.strokeStyle = 'rgba(34, 96, 118, 0.36)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(midPx - 4, midY + 34, 4, Math.PI * 0.15, Math.PI * 0.85);
          ctx.arc(midPx + 4, midY - 28, 4, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();
        }
      }
    }

    // Uncharted Mist Fade ahead of the ship (NO spoilers for future zones!)
    const fogStart = Math.min(x1 - 10, shipX + 24);
    const fogGrad = ctx.createLinearGradient(fogStart - 22, 0, x1 + 12, 0);
    fogGrad.addColorStop(0, 'rgba(232, 212, 168, 0.0)');
    fogGrad.addColorStop(0.28, 'rgba(232, 212, 168, 0.92)');
    fogGrad.addColorStop(1, 'rgba(224, 202, 154, 0.98)');
    ctx.fillStyle = fogGrad;
    ctx.fillRect(fogStart - 22, box.y + 42, (x1 + 12) - (fogStart - 22), box.h - 68);

    if (shipX < x1 - 85) {
      ctx.fillStyle = 'rgba(84, 54, 28, 0.50)';
      ctx.font = 'italic 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Uncharted Waters Ahead', (fogStart + x1) * 0.52, midY - 4);
      ctx.font = 'italic 11px Georgia, serif';
      ctx.fillText('No sky-charts exist — coastline inks only as we sail', (fogStart + x1) * 0.52, midY + 16);
    }

    // Crimson dotted sailed course line (left -> shipX)
    ctx.strokeStyle = '#9b2218';
    ctx.lineWidth = 3.0;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(x0, midY);
    ctx.lineTo(shipX, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Unlocked Port & Orb Brass Pins along this day's strip!
    const ports = (cast && cast.ports) || {};
    if (windowStart === 0) {
      const z1Ports = [
        { d: 0.02, name: ports.wake || 'Wake-Up Coast' },
        { d: 0.34, name: ports.trade || 'Trade Coast' },
        { d: 0.62, name: ports.gov || 'Gov Citadel' },
        { d: 0.88, name: ports.edge || 'Border Point' },
      ];
      ctx.font = 'bold 10px Georgia, serif';
      ctx.textAlign = 'center';
      for (const pt of z1Ports) {
        if (day < pt.d) continue;
        const px = dayToX(pt.d);
        ctx.fillStyle = '#5c2410';
        ctx.beginPath(); ctx.arc(px, midY + 16, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillText(pt.name, px, midY + 114);
      }
    }

    for (const o of ORB_EVENTS) {
      if (o.act !== 1 || o.slotGroup !== 'circle') continue;
      if (o.triggerDay < windowStart || o.triggerDay > windowStart + windowSpan) continue;
      const st = orbs && orbs[o.id];
      if (!st) continue;
      const ox = dayToX(o.triggerDay);
      ctx.fillStyle = st.status === 'pulsing' ? '#f59e0b' : '#78350f';
      ctx.beginPath(); ctx.arc(ox, midY, st.status === 'pulsing' ? 5.4 : 4.0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    // Hand-inked miniature Carybrl pin bobbing at live position!
    this._drawShipPin(ctx, shipX, midY + Math.sin(t * 2.8) * 2.2);

    // Subtle legend footer under strip
    ctx.fillStyle = 'rgba(78, 50, 26, 0.72)';
    ctx.font = 'italic 11px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('▲ Shore / Headland   ● Small Islands   ╤ Docking Port   ■ Naval Base   ∿ Open Sea', x0, box.y + box.h - 4);
    ctx.restore();
  }

  /**
   * PHASE 2 (Day 4.0+ — After Event 14 "Beginning Again" proves Wanderyl is a Circle!):
   * Exact canonical mBoard Page 1 topology:
   *  - 4 separate curved Zone landmasses (Z1 Top, Z2 Right, Z3 Bottom, Z4 Left) with straits between!
   *  - HOLLOW FORBIDDEN SEA CENTER (NO continent!) -> swirling dark Infinity Sea + twin hidden heart!
   *  - Outer clockwise Forward & counter-clockwise Reverse tracks, plus Act III–IV INWARD plunge to center!
   */
  _renderFourArcRingChart(ctx, box, day, cycleNum, cast, orbs, t) {
    const mapCx = box.x + box.w * 0.50;
    const mapCy = box.y + box.h * 0.52;
    const outerR = Math.min(box.w * 0.38, box.h * 0.40);
    const landR = outerR * 0.76;
    const laneR = outerR * 0.97;
    const centerSeaR = outerR * 0.48;

    ctx.save();
    // Compass rhumb lines radiating from the forbidden center
    ctx.strokeStyle = 'rgba(96, 66, 36, 0.13)';
    ctx.lineWidth = 1.0;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(mapCx, mapCy);
      ctx.lineTo(mapCx + Math.cos(a) * (outerR * 1.25), mapCy + Math.sin(a) * (outerR * 1.25));
      ctx.stroke();
    }

    // 1. HOLLOW FORBIDDEN CENTER SEA (Infinity Sea — NOT a continent!)
    const cg = ctx.createRadialGradient(mapCx, mapCy, 8, mapCx, mapCy, centerSeaR);
    cg.addColorStop(0, day >= 16.0 ? 'rgba(12, 74, 110, 0.58)' : 'rgba(18, 28, 44, 0.52)');
    cg.addColorStop(0.65, 'rgba(30, 52, 68, 0.24)');
    cg.addColorStop(1, 'rgba(30, 52, 68, 0.0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(mapCx, mapCy, centerSeaR, 0, Math.PI * 2); ctx.fill();

    // Subtle swirling abyssal currents inside the forbidden center
    ctx.strokeStyle = day >= 16.0 ? 'rgba(56, 189, 248, 0.42)' : 'rgba(42, 58, 76, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.arc(mapCx, mapCy, centerSeaR * 0.54, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = day >= 12.0 ? 'rgba(26, 48, 68, 0.80)' : 'rgba(58, 46, 36, 0.52)';
    ctx.font = 'italic 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(day >= 16.0 ? 'INFINITY SEA' : day >= 12.0 ? 'THE ERASED CENTER' : 'FORBIDDEN SEA', mapCx, mapCy + 4);

    // 2. FOUR SEPARATE CURVED ZONE ARC LANDMASSES (Exact Page 1 Sketch: Z1 Top, Z2 Right, Z3 Bottom, Z4 Left!)
    const arcs = [
      { id: 1, name: 'I. HUMAN SEA',      a0: -Math.PI * 0.78, a1: -Math.PI * 0.22, fill: 'rgba(196, 170, 122, 0.82)', stroke: '#1c6b7c' },
      { id: 2, name: 'II. SUPERSTITION',  a0: -Math.PI * 0.14, a1:  Math.PI * 0.28, fill: 'rgba(154, 166, 134, 0.80)', stroke: '#235e54' },
      { id: 3, name: 'III. CURSED SEA',   a0:  Math.PI * 0.34, a1:  Math.PI * 0.76, fill: 'rgba(140, 132, 148, 0.80)', stroke: '#3c2c6e' },
      { id: 4, name: "IV. CAPTAIN'S SEA", a0:  Math.PI * 0.84, a1:  Math.PI * 1.16, fill: 'rgba(176, 178, 176, 0.80)', stroke: '#525a64' },
    ];
    for (const z of arcs) {
      ctx.save();
      ctx.fillStyle = z.fill;
      ctx.strokeStyle = 'rgba(66, 42, 20, 0.78)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const steps = 18;
      // Outer organic arc edge
      for (let k = 0; k <= steps; k++) {
        const a = z.a0 + (k / steps) * (z.a1 - z.a0);
        const r = landR + 16 + Math.sin(k * 1.9 + z.id) * 4.5;
        const px = mapCx + Math.cos(a) * r, py = mapCy + Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      // Inner organic arc edge facing the hollow center sea
      for (let k = steps; k >= 0; k--) {
        const a = z.a0 + (k / steps) * (z.a1 - z.a0);
        const r = landR - 15 + Math.cos(k * 2.1 + z.id) * 4.0;
        ctx.lineTo(mapCx + Math.cos(a) * r, mapCy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Label curving outside each arc
      const midA = (z.a0 + z.a1) * 0.5;
      const lr = outerR + 24;
      ctx.fillStyle = '#26170b';
      ctx.font = 'bold 10.5px Georgia, serif';
      ctx.textAlign = Math.abs(Math.cos(midA)) < 0.3 ? 'center' : (Math.cos(midA) > 0 ? 'left' : 'right');
      ctx.fillText(z.name, mapCx + Math.cos(midA) * lr, mapCy + Math.sin(midA) * lr + 4);
      ctx.restore();
    }

    // 3. Outer Forward Completed Ring (Crimson dashed)
    ctx.strokeStyle = 'rgba(155, 34, 24, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.arc(mapCx, mapCy, laneR, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // 4. Reverse Circle Track (Days 4..12 counter-clockwise around the outer ring!)
    const revFrac = Math.min(1.0, Math.max(0, (day - 4.0) / 8.0));
    if (revFrac > 0.002) {
      ctx.strokeStyle = '#6d28d9';
      ctx.lineWidth = 3.0;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(mapCx, mapCy, laneR + 7, -Math.PI * 0.5, -Math.PI * 0.5 - revFrac * Math.PI * 2.0, true);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 5. ACT III–IV INWARD CENTER CHANNEL (Matches Page 1 vertical straight plunge INTO the hollow center!)
    if (day >= 12.0) {
      const plunge = Math.min(1.0, (day - 12.0) / 13.0);
      const startY = mapCy - laneR;
      const endY = startY + plunge * laneR; // Plunges DEAD STRAIGHT INWARD from top seam to (mapCx, mapCy)!
      ctx.strokeStyle = day >= 16.0 ? '#0284c7' : '#1e293b';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(mapCx, startY);
      ctx.lineTo(mapCx, endY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 6. Unlocked Circle Orb Brass Pins
    for (const o of ORB_EVENTS) {
      if (o.act !== 1 || o.slotGroup !== 'circle') continue;
      const st = orbs && orbs[o.id];
      if (!st) continue;
      const a = this._dayToRingAngle(o.triggerDay);
      ctx.fillStyle = st.status === 'pulsing' ? '#f59e0b' : '#78350f';
      ctx.beginPath(); ctx.arc(mapCx + Math.cos(a) * laneR, mapCy + Math.sin(a) * laneR, 3.8, 0, Math.PI * 2); ctx.fill();
    }

    // 7. Live Ship Pin Position
    let shipX = mapCx, shipY = mapCy - laneR;
    if (day < 12.0) {
      const sa = this._reverseDayToRingAngle(day);
      shipX = mapCx + Math.cos(sa) * (laneR + 7);
      shipY = mapCy + Math.sin(sa) * (laneR + 7);
    } else {
      const plunge = Math.min(1.0, (day - 12.0) / 13.0);
      shipX = mapCx;
      shipY = (mapCy - laneR) + plunge * laneR;
    }
    this._drawShipPin(ctx, shipX, shipY + Math.sin(t * 2.8) * 2.2);

    ctx.fillStyle = '#3b2412';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE TRUE RING OF WANDERYL  •  DISCOVERED DAY 4', mapCx, box.y + 14);
    ctx.restore();
  }

  _drawTinyMountain(ctx, x, y, s) {
    ctx.strokeStyle = 'rgba(76, 50, 26, 0.52)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - s, y + s * 0.55);
    ctx.lineTo(x, y - s * 0.55);
    ctx.lineTo(x + s, y + s * 0.55);
    ctx.stroke();
  }

  _drawShipPin(ctx, shipX, shipY) {
    ctx.save();
    ctx.translate(shipX, shipY);
    ctx.fillStyle = 'rgba(255, 248, 226, 0.94)';
    ctx.strokeStyle = '#9b2218';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath(); ctx.moveTo(-7, 2); ctx.lineTo(7, 2); ctx.lineTo(4.5, 6.5); ctx.lineTo(-4.5, 6.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9b2218';
    ctx.beginPath(); ctx.moveTo(0, -8.5); ctx.lineTo(6.5, 0.5); ctx.lineTo(0, 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3b2414';
    ctx.beginPath(); ctx.moveTo(-1, -7.5); ctx.lineTo(-5.5, 0.5); ctx.lineTo(-1, 0.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  _renderCartouche(ctx, cx0, cy0, cw, ch, state, day, dayNum, cycleNum, cast, region, passage, orbs, isCircleRevealed) {
    const cardW = Math.min(315, cw * 0.31);
    const cardX = cx0 + cw - cardW - 42;
    const cardY = cy0 + 52;
    const cardH = ch - 104;

    ctx.fillStyle = 'rgba(246, 236, 212, 0.72)';
    ctx.strokeStyle = 'rgba(84, 54, 28, 0.58)';
    ctx.lineWidth = 1.6;
    this._roundRect(ctx, cardX, cardY, cardW, cardH, 6);
    ctx.fill();
    ctx.stroke();

    const tx = cardX + cardW * 0.5;
    ctx.fillStyle = '#3b2412';
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(isCircleRevealed ? 'CHART OF WANDERYL' : 'MARINER’S LOG CHART', tx, cardY + 34);

    ctx.strokeStyle = 'rgba(84, 54, 28, 0.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(cardX + 26, cardY + 46); ctx.lineTo(cardX + cardW - 26, cardY + 46); ctx.stroke();

    ctx.fillStyle = '#211309';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(`Day ${dayNum} / 25`, tx, cardY + 94);

    const activeHrs = (day * 2.5).toFixed(1);
    ctx.fillStyle = '#5a3a1e';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText(`Cycle ${cycleNum}  •  ${activeHrs} hrs sailed`, tx, cardY + 118);

    // Current Sea & Passage Readout
    const seaName = (region && region.name) || 'The Human Sea';
    const ports = (cast && cast.ports) || {};
    const stretchTitle = region && region.zone === 1
      ? (region.subStretch === '1A' ? `Wake-Up Coast (${ports.wake || 'Port Solis'})`
        : region.subStretch === '1B' ? `Trade Coast (${ports.trade || 'Bramwell Keys'})`
        : region.subStretch === '1C' ? `Gov Coast (${ports.gov || 'Fort Alabaster'})`
        : `Border Coast (${ports.edge || 'Tide-Bell Point'})`)
      : (region && region.reverse ? 'Reverse Circle' : seaName);

    ctx.fillStyle = '#2a180c';
    ctx.font = 'bold 14.5px Georgia, serif';
    ctx.fillText(`Zone ${region.zone || 1} — ${seaName}`, tx, cardY + 162);
    ctx.fillStyle = '#5c3b1e';
    ctx.font = 'italic 12.5px Georgia, serif';
    ctx.fillText(stretchTitle, tx, cardY + 184);

    // Active Macro Passage Badge!
    ctx.fillStyle = 'rgba(138, 86, 32, 0.16)';
    this._roundRect(ctx, cardX + 24, cardY + 198, cardW - 48, 28, 4);
    ctx.fill();
    ctx.fillStyle = '#3b2412';
    ctx.font = 'bold 11.5px Georgia, serif';
    ctx.fillText(`Passage: ${passage.label}`, tx, cardY + 216);

    // Progress Bar (Day Strip Progress before Day 4; Full Voyage Progress Day 4+!)
    const barX = cardX + 24;
    const barW = cardW - 48;
    const barY = cardY + 258;
    const progFrac = !isCircleRevealed ? (day % 1.0) : Math.min(1, day / 25.0);
    ctx.fillStyle = '#4a2e16';
    ctx.font = 'bold 10.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(!isCircleRevealed ? `DAY ${dayNum} LOGGED HORIZON` : '25-DAY VOYAGE PROGRESS', barX, barY - 8);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(progFrac * 100)}%`, barX + barW, barY - 8);

    ctx.fillStyle = 'rgba(84, 54, 28, 0.18)';
    ctx.fillRect(barX, barY, barW, 8);
    ctx.fillStyle = '#9b2218';
    ctx.fillRect(barX, barY, Math.max(4, barW * progFrac), 8);

    // Unlocked Memories Counter
    let fwdUnlocked = 0;
    for (const o of ORB_EVENTS) {
      if (o.act === 1 && o.slotGroup === 'circle' && orbs && orbs[o.id]) fwdUnlocked++;
    }
    ctx.fillStyle = '#3a2210';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Memories Logged: ${fwdUnlocked} / 14`, tx, barY + 38);

    // Legend
    const legY = barY + 76;
    ctx.textAlign = 'left';
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillStyle = '#9b2218';
    ctx.beginPath(); ctx.arc(barX + 6, legY - 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2210';
    ctx.fillText('The Carybrl (Live Position)', barX + 18, legY);

    ctx.fillStyle = '#78350f';
    ctx.beginPath(); ctx.arc(barX + 6, legY + 20, 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2210';
    ctx.fillText('Unlocked Sea Memory', barX + 18, legY + 24);

    if (state && state.thread_tipped) {
      ctx.fillStyle = '#1e40af';
      ctx.font = 'bold 11.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('⏳ Thread of Time Tipped (Stasis)', tx, cardY + cardH - 54);
    }

    // Small decorative compass rose at bottom of cartouche
    const ry = cardY + cardH - 26;
    ctx.strokeStyle = 'rgba(84, 54, 28, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(tx, ry, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx, ry - 15); ctx.lineTo(tx, ry + 15);
    ctx.moveTo(tx - 15, ry); ctx.lineTo(tx + 15, ry);
    ctx.stroke();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
