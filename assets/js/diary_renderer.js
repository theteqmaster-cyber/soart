/**
 * diary_renderer.js — The Cursed Diary (High-Contrast Crisp Legibility Overhaul)
 *
 * Fixes every readability flaw:
 *  - Warm illuminated textured parchment rendered BEHIND crisp high-contrast dark ink (#1c1108)
 *    — NEVER darkened by a dim overlay veil on top of text!
 *  - Generous 17–19px serif typography, clean 30% outer Margin of Names column, zero text/sketch overlap.
 *  - Authentic layered cursive Overwritten Knot on Leaf II (stacked buried handwriting, NOT random ovals).
 *  - Living Paper Arc across golden (Z1), damp (Z2-3), ash (Z4), soot (Reverse/End), cyan (Sunken).
 */

export class DiaryRenderer {
  constructor() {
    this.spreadIndex = 0; // 0..6 (Leaves 1..14)
    this.bloomProgress = 0;
    this.spreadOpenTime = 0; // Staggered Vereth ghost-ink bloom timer (seconds since opening/flipping!)
    this.knotUnravelAnim = 0;
    this.smokeParticles = [];
    this.hotspots = { prevPage: null, nextPage: null, bookRect: null };
    this.grainCanvas = this._buildPaperGrain();
  }

  _buildPaperGrain() {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 180;
    c.height = 180;
    const g = c.getContext('2d');
    for (let i = 0; i < 1600; i++) {
      const x = (i * 73) % 180;
      const y = (i * 41 + Math.floor(i / 20) * 13) % 180;
      g.fillStyle = i % 3 === 0 ? 'rgba(92, 62, 32, 0.045)' : 'rgba(255, 248, 232, 0.05)';
      g.fillRect(x, y, 2, 1.5);
    }
    return c;
  }

  onOpen(knotUnraveled) {
    this.bloomProgress = 0.25; // Crisp fast ghost-ink bloom so ink is legible almost instantly
    this.spreadOpenTime = 0;
    this.knotUnravelAnim = knotUnraveled ? 1 : 0;
  }

  flipSpread(dir, audioEngine = null) {
    const next = Math.max(0, Math.min(6, this.spreadIndex + dir));
    if (next !== this.spreadIndex) {
      this.spreadIndex = next;
      this.bloomProgress = 0.25;
      this.spreadOpenTime = 0;
      if (audioEngine) audioEngine.playOrbCue('page');
      return true;
    }
    return false;
  }

  triggerKnotSmokeBurst(W, H) {
    this.smokeParticles = [];
    for (let i = 0; i < 42; i++) {
      this.smokeParticles.push({
        x: W * 0.64 + (Math.random() - 0.5) * 140,
        y: H * 0.48 + (Math.random() - 0.5) * 55,
        vx: (Math.random() - 0.5) * 18,
        vy: -14 - Math.random() * 26,
        r: 8 + Math.random() * 16,
        a: 0.65 + Math.random() * 0.35,
      });
    }
  }

  handleClick(x, y, audioEngine = null) {
    const { prevPage, nextPage, bookRect } = this.hotspots;
    if (!bookRect) return 'close';
    if (x < bookRect.x - 28 || x > bookRect.x + bookRect.w + 28 || y < bookRect.y - 28 || y > bookRect.y + bookRect.h + 28) {
      return 'close';
    }
    if (prevPage && x >= prevPage.x && x <= prevPage.x + prevPage.w && y >= prevPage.y && y <= prevPage.y + prevPage.h) {
      this.flipSpread(-1, audioEngine);
      return 'flipped';
    }
    if (nextPage && x >= nextPage.x && x <= nextPage.x + nextPage.w && y >= nextPage.y && y <= nextPage.y + nextPage.h) {
      this.flipSpread(1, audioEngine);
      return 'flipped';
    }
    return 'stay';
  }

  render(ctx, W, H, dt, state, cast, region, diaryEntries, t) {
    // Crisp fast bloom + staggered Vereth ghost-ink reveal so newly opened spreads surface organically!
    this.spreadOpenTime = Math.min(4.0, this.spreadOpenTime + dt);
    if (this.bloomProgress < 1) {
      this.bloomProgress = Math.min(1, this.bloomProgress + dt * 1.45);
    }
    if (state.knot_unraveled && this.knotUnravelAnim < 1) {
      this.knotUnravelAnim = Math.min(1, this.knotUnravelAnim + dt * 0.55);
    }

    ctx.save();
    // Darkened desk backdrop behind the open book
    ctx.fillStyle = 'rgba(4, 3, 6, 0.80)';
    ctx.fillRect(0, 0, W, H);

    const swayX = Math.sin(t * 0.7) * 14;
    const swayY = Math.cos(t * 0.5) * 6;
    const stage = (region && region.paperStage) || 'golden';

    // Generous open ledger size so typography has plenty of breathing room
    const bw = Math.min(W * 0.88, 1120);
    const bh = Math.min(H * 0.84, 680);
    const bx = (W - bw) * 0.5;
    const by = (H - bh) * 0.5;
    const halfW = bw * 0.5;

    this.hotspots.bookRect = { x: bx, y: by, w: bw, h: bh };
    this.hotspots.prevPage = { x: bx, y: by, w: halfW * 0.34, h: bh };
    this.hotspots.nextPage = { x: bx + bw - halfW * 0.34, y: by, w: halfW * 0.34, h: bh };

    // Deep drop shadow & salt-warped weathered dark leather cover
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#26150c';
    this._roundRect(ctx, bx - 18, by - 16, bw + 36, bh + 32, 12);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Subtle leather bevel border + antique brass corner clasps
    ctx.strokeStyle = 'rgba(130, 88, 46, 0.42)';
    ctx.lineWidth = 2;
    this._roundRect(ctx, bx - 13, by - 11, bw + 26, bh + 22, 9);
    ctx.stroke();

    ctx.fillStyle = '#8f6b32';
    const cSz = 18;
    ctx.fillRect(bx - 16, by - 14, cSz, cSz);
    ctx.fillRect(bx + bw + 16 - cSz, by - 14, cSz, cSz);
    ctx.fillRect(bx - 16, by + bh + 14 - cSz, cSz, cSz);
    ctx.fillRect(bx + bw + 16 - cSz, by + bh + 14 - cSz, cSz, cSz);

    // High-contrast Living Paper themes (warm bright parchment + deep rich crisp ink!)
    const paperThemes = {
      golden: { bg1: '#f3e7cb', bg2: '#e2cca1', ink: '#1d1108', marginInk: '#140b05', echoInk: '#3d1d0d', rule: 'rgba(128, 78, 38, 0.24)', light: 'rgba(255, 224, 150, 0.26)' },
      damp:   { bg1: '#e0decb', bg2: '#c4c1aa', ink: '#171916', marginInk: '#0e1110', echoInk: '#1d2d2f', rule: 'rgba(68, 84, 78, 0.26)', light: 'rgba(215, 228, 220, 0.18)' },
      ash:    { bg1: '#dfe2e6', bg2: '#c2c7cf', ink: '#161920', marginInk: '#0d1016', echoInk: '#2c303a', rule: 'rgba(72, 80, 92, 0.24)', light: 'rgba(240, 246, 255, 0.22)' },
      soot:   { bg1: '#ded2bc', bg2: '#baab91', ink: '#140c08', marginInk: '#0d0705', echoInk: '#4d1410', rule: 'rgba(110, 58, 34, 0.28)', light: 'rgba(255, 185, 115, 0.20)' },
      cyan:   { bg1: '#cfe6ea', bg2: '#a4c8d1', ink: '#081f29', marginInk: '#04141c', echoInk: '#0a3342', rule: 'rgba(20, 108, 128, 0.28)', light: 'rgba(90, 228, 248, 0.24)' },
    };
    const theme = paperThemes[stage] || paperThemes.golden;

    // 1. Parchment leaves (with subtle stacked page edges)
    ctx.fillStyle = theme.bg2;
    ctx.fillRect(bx - 4, by + 4, bw + 8, bh - 4);
    this._drawLeaf(ctx, bx, by, halfW, bh, theme, 'left', stage === 'damp' ? 4 : 1.5);
    this._drawLeaf(ctx, bx + halfW, by, halfW, bh, theme, 'right', stage === 'damp' ? 4 : 1.5);

    // Subtle tiled paper texture grain
    if (this.grainCanvas) {
      const pat = ctx.createPattern(this.grainCanvas, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(bx, by, bw, bh);
      }
    }

    // 2. Illuminate parchment UNDERNEATH ink with warm swaying lantern pool (never darkens text!)
    const lampPulse = 0.90 + 0.10 * Math.sin(t * 3.1) * Math.cos(t * 1.7);
    const lampG = ctx.createRadialGradient(
      W * 0.5 + swayX, by + bh * 0.28 + swayY, 20,
      W * 0.5 + swayX, by + bh * 0.48 + swayY, bw * 0.60
    );
    lampG.addColorStop(0, theme.light);
    lampG.addColorStop(1, 'rgba(255, 220, 160, 0)');
    ctx.save();
    ctx.globalAlpha = lampPulse;
    ctx.fillStyle = lampG;
    ctx.fillRect(bx, by, bw, bh);
    ctx.restore();

    // 3. Center stitched leather spine crease shadow + hand-sewn binding threads
    const spineG = ctx.createLinearGradient(bx + halfW - 26, 0, bx + halfW + 26, 0);
    spineG.addColorStop(0, 'rgba(25,14,6,0)');
    spineG.addColorStop(0.45, 'rgba(25,14,6,0.28)');
    spineG.addColorStop(0.5, 'rgba(12,6,2,0.52)');
    spineG.addColorStop(0.55, 'rgba(25,14,6,0.26)');
    spineG.addColorStop(1, 'rgba(25,14,6,0)');
    ctx.fillStyle = spineG;
    ctx.fillRect(bx + halfW - 26, by, 52, bh);
    ctx.strokeStyle = 'rgba(218, 195, 152, 0.34)';
    ctx.lineWidth = 1.1;
    for (let sy = by + 68; sy < by + bh - 60; sy += 76) {
      ctx.beginPath();
      ctx.moveTo(bx + halfW - 5, sy);
      ctx.lineTo(bx + halfW + 5, sy + 2);
      ctx.stroke();
    }

    // Crimson ribbon bookmark draping smoothly over bottom edge
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(bx + halfW - 5, by + bh - 8);
    ctx.lineTo(bx + halfW + 6, by + bh - 8);
    ctx.lineTo(bx + halfW + 9, by + bh + 34);
    ctx.lineTo(bx + halfW + 1, by + bh + 25);
    ctx.lineTo(bx + halfW - 7, by + bh + 35);
    ctx.closePath();
    ctx.fill();

    // 4. Weathering marks (water stains, ash specks, soot corner, cyan edge)
    this._drawPaperWeathering(ctx, bx, by, bw, bh, stage);

    // 5. Render crisp high-contrast ink ON TOP of illuminated parchment
    const leftLeaf = this.spreadIndex * 2 + 1;
    const rightLeaf = this.spreadIndex * 2 + 2;
    const leftEntries = diaryEntries.filter((e) => e.leaf_index === leftLeaf);
    const rightEntries = diaryEntries.filter((e) => e.leaf_index === rightLeaf);

    this._renderLeafContents(ctx, bx, by, halfW, bh, leftLeaf, leftEntries, theme, stage, state, cast, t);
    this._renderLeafContents(ctx, bx + halfW, by, halfW, bh, rightLeaf, rightEntries, theme, stage, state, cast, t);

    // Clean Roman leaf numerals & subtle page-turn shadow corners
    const romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'];
    ctx.fillStyle = theme.ink;
    ctx.globalAlpha = 0.56;
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(romans[leftLeaf - 1] || String(leftLeaf), bx + 28, by + bh - 20);
    ctx.textAlign = 'right';
    ctx.fillText(romans[rightLeaf - 1] || String(rightLeaf), bx + bw - 28, by + bh - 20);
    ctx.globalAlpha = 1;

    if (this.spreadIndex > 0) {
      ctx.fillStyle = 'rgba(40, 24, 12, 0.16)';
      ctx.beginPath();
      ctx.moveTo(bx, by + bh); ctx.lineTo(bx + 32, by + bh); ctx.lineTo(bx, by + bh - 32); ctx.closePath(); ctx.fill();
    }
    if (this.spreadIndex < 6) {
      ctx.fillStyle = 'rgba(40, 24, 12, 0.18)';
      ctx.beginPath();
      ctx.moveTo(bx + bw, by + bh); ctx.lineTo(bx + bw - 32, by + bh); ctx.lineTo(bx + bw, by + bh - 32); ctx.closePath(); ctx.fill();
    }

    // Smoke particles when Overwritten Knot unravels
    if (this.smokeParticles.length > 0) {
      for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
        const p = this.smokeParticles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += dt * 10;
        p.a -= dt * 0.42;
        if (p.a <= 0) { this.smokeParticles.splice(i, 1); continue; }
        ctx.fillStyle = `rgba(34, 24, 18, ${p.a * 0.45})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawLeaf(ctx, x, y, w, h, theme, side, curl) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, side === 'left' ? theme.bg2 : theme.bg1);
    g.addColorStop(0.55, theme.bg1);
    g.addColorStop(1, theme.bg2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + (side === 'left' ? curl : 0), y);
    ctx.lineTo(x + w - (side === 'right' ? curl : 0), y);
    ctx.quadraticCurveTo(x + w, y + h * 0.5, x + w - (side === 'right' ? curl : 0), y + h);
    ctx.lineTo(x + (side === 'left' ? curl : 0), y + h);
    ctx.quadraticCurveTo(x, y + h * 0.5, x + (side === 'left' ? curl : 0), y);
    ctx.closePath();
    ctx.fill();

    // Subtle vertical Margin of Names rule on outer edge
    const marginW = Math.min(158, w * 0.30);
    const marginX = side === 'left' ? x + marginW : x + w - marginW;
    ctx.strokeStyle = theme.rule;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(marginX, y + 34);
    ctx.lineTo(marginX, y + h - 42);
    ctx.stroke();

    // Faint ruled parchment writing lines across the body column
    const bodyStart = side === 'left' ? marginX + 18 : x + 32;
    const bodyEnd = side === 'left' ? x + w - 32 : marginX - 18;
    ctx.strokeStyle = 'rgba(92, 62, 34, 0.08)';
    ctx.lineWidth = 1;
    for (let ry = y + 74; ry < y + h - 50; ry += 28) {
      ctx.beginPath();
      ctx.moveTo(bodyStart, ry);
      ctx.lineTo(bodyEnd, ry);
      ctx.stroke();
    }
  }

  _drawPaperWeathering(ctx, bx, by, bw, bh, stage) {
    ctx.save();
    if (stage === 'damp') {
      ctx.strokeStyle = 'rgba(72, 86, 80, 0.16)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(bx + bw * 0.22, by + bh * 0.80, 44, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(bx + bw * 0.84, by + bh * 0.22, 32, 0, Math.PI * 2); ctx.stroke();
    } else if (stage === 'ash') {
      ctx.fillStyle = 'rgba(250, 252, 255, 0.55)';
      for (let i = 0; i < 36; i++) {
        const px = bx + ((i * 97) % Math.floor(bw));
        const py = by + ((i * 61) % Math.floor(bh));
        if (px < bx + 95 || px > bx + bw - 95 || py < by + 48) ctx.fillRect(px, py, 2.2, 2.2);
      }
    } else if (stage === 'soot') {
      const sg = ctx.createRadialGradient(bx + bw - 22, by + 20, 6, bx + bw - 48, by + 48, 128);
      sg.addColorStop(0, 'rgba(18, 12, 8, 0.62)');
      sg.addColorStop(0.5, 'rgba(42, 26, 16, 0.26)');
      sg.addColorStop(1, 'rgba(18, 12, 8, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(bx + bw - 180, by, 180, 180);
    } else if (stage === 'cyan') {
      const cg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      cg.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
      cg.addColorStop(0.5, 'rgba(34, 211, 238, 0.02)');
      cg.addColorStop(1, 'rgba(56, 189, 248, 0.16)');
      ctx.fillStyle = cg;
      ctx.fillRect(bx, by, bw, bh);
    }
    ctx.restore();
  }

  _renderLeafContents(ctx, lx, ly, lw, lh, leafNum, entries, theme, stage, state, cast, t) {
    const isLeft = leafNum % 2 === 1;
    const marginW = Math.min(158, lw * 0.30);
    const marginX = isLeft ? lx + 22 : lx + lw - marginW + 14;
    const marginInnerW = marginW - 32;
    const bodyX = isLeft ? lx + marginW + 22 : lx + 34;
    const bodyW = lw - marginW - 56;
    const alpha = Math.min(1, this.bloomProgress);

    // Special Leaf 2: The Overwritten Knot
    const knotEntry = entries.find((e) => e.layer_type === 'knot');
    if (knotEntry) {
      this._renderOverwrittenKnot(ctx, lx + 30, ly + 44, lw - 60, lh - 96, knotEntry.content_text, state, cast, theme, alpha);
      return;
    }

    if (entries.length === 0) return;

    const scale = stage === 'cyan' ? 0.90 : 1.0;
    const bodySize = Math.round(Math.max(16, Math.min(18.5, lw * 0.034)) * scale);
    const lineH = Math.round(bodySize * 1.54);
    const marginSize = Math.round(Math.max(12.5, Math.min(14, lw * 0.026)) * scale);

    // 1. Margin of Names (crisp outer column with staggered Vereth ghost-ink reveal!)
    const margins = entries.filter((e) => e.layer_type === 'margin');
    if (margins.length > 0) {
      let mY = ly + 62;
      ctx.save();
      ctx.fillStyle = theme.marginInk;
      ctx.font = `italic 600 ${marginSize}px Georgia, "Palatino Linotype", serif`;
      ctx.textAlign = 'left';
      margins.forEach((m, idx) => {
        const reveal = Math.max(0.18, Math.min(1, (this.spreadOpenTime - idx * 0.12) / 0.55));
        ctx.globalAlpha = alpha * reveal * 0.94;
        mY = this._drawWrappedText(ctx, m.content_text, marginX, mY, marginInnerW, Math.round(marginSize * 1.42)) + 18;
      });
      ctx.restore();
    }

    // 2. Main Body Column (Drift Notes + Event Echoes with gentle Vereth ghost-ink bloom!)
    let curY = ly + 64;
    const prose = entries.filter((e) => e.layer_type === 'drift' || e.layer_type === 'echo');
    const sketches = entries.filter((e) => e.layer_type === 'sketch');

    prose.forEach((entry, idx) => {
      const reveal = Math.max(0.16, Math.min(1, (this.spreadOpenTime - idx * 0.14) / 0.62));
      const halo = Math.max(0, 1 - reveal);
      ctx.save();
      ctx.globalAlpha = alpha * reveal * 0.96;
      ctx.textAlign = 'left';
      if (halo > 0.04) {
        ctx.shadowColor = stage === 'cyan' ? 'rgba(56, 224, 244, 0.45)' : 'rgba(180, 118, 42, 0.42)';
        ctx.shadowBlur = halo * 10;
      }
      if (entry.layer_type === 'echo') {
        ctx.fillStyle = theme.echoInk;
        ctx.font = `italic ${bodySize}px Georgia, "Palatino Linotype", serif`;
        ctx.beginPath();
        ctx.arc(bodyX - 8, curY - 5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = theme.ink;
        ctx.font = `${stage === 'damp' ? 'italic ' : ''}${bodySize}px Georgia, "Palatino Linotype", serif`;
      }
      curY = this._drawWrappedText(ctx, entry.content_text, bodyX, curY, bodyW, lineH) + 22;
      ctx.restore();
    });

    // 3. Dedicated Sketch Area (placed safely below prose so zero text ever overlaps!)
    if (sketches.length > 0) {
      const skReveal = Math.max(0.15, Math.min(1, (this.spreadOpenTime - prose.length * 0.12) / 0.72));
      const skY = Math.max(curY + 62, ly + lh - 140);
      if (skY < ly + lh - 48) {
        this._drawFracturedSketch(ctx, sketches[0].content_text, bodyX + bodyW * 0.5, skY, theme, alpha * skReveal);
      }
    }
  }

  /**
   * Leaf II: The Overwritten Knot — authentic stacked cursive names written over and over
   * across decades, peeling away cleanly after F04_SEER to reveal "[vcFirst] Cadryla".
   */
  _renderOverwrittenKnot(ctx, x, y, w, h, trueName, state, cast, theme, alpha) {
    const cx = x + w * 0.5;
    const cy = y + h * 0.45;
    const seed = ((cast && cast.cycle_number) || 1) * 23 + Math.round(((cast && cast.palette_shift) || 0) * 100);

    ctx.save();
    // 1. Original bottom ink ("[vcFirst] Cadryla")
    ctx.globalAlpha = alpha * (state.knot_unraveled ? (0.35 + 0.65 * this.knotUnravelAnim) : 0.25);
    ctx.fillStyle = theme.marginInk;
    ctx.font = 'italic 30px Georgia, "Palatino Linotype", serif';
    ctx.textAlign = 'center';
    ctx.fillText(trueName || 'Thalen Cadryla', cx, cy + 10);

    // 2. Dense stacked overwritten handwriting (realistic ink strokes, NOT geometric circles!)
    const knotOp = state.knot_unraveled ? Math.max(0, 1 - this.knotUnravelAnim) : 1;
    if (knotOp > 0.01) {
      const buriedNames = [
        'Thalen Cadryla', 'Orin Cadryla', 'Kaelen C—', 'Soren Cadryla',
        'Veylan —ryla', 'Maren Cadryla', 'Darian C—', 'Caelum Cadryla',
        'Toren Cadryla', 'Aurel —ryla', 'Lucian Cadryla', 'Bram C—',
      ];
      ctx.textAlign = 'center';
      for (let i = 0; i < 24; i++) {
        const ox = (((i * 31 + seed) % 76) - 38) * 0.7;
        const oy = (((i * 19 + seed * 2) % 36) - 18) * 0.75;
        const rot = (((i * 13 + seed) % 22) - 11) * 0.015;
        ctx.save();
        ctx.translate(cx + ox, cy + oy);
        ctx.rotate(rot);
        ctx.globalAlpha = alpha * knotOp * (0.42 + (i % 4) * 0.14);
        ctx.fillStyle = i % 3 === 0 ? '#120a06' : '#24140b';
        ctx.font = `italic ${22 + (i % 4) * 3}px Georgia, "Times New Roman", serif`;
        ctx.fillText(buriedNames[(i + seed) % buriedNames.length], 0, 0);
        ctx.restore();
      }
      // Nervous ink scratch-out strokes across the center knot
      ctx.globalAlpha = alpha * knotOp * 0.72;
      ctx.strokeStyle = '#140b06';
      ctx.lineWidth = 1.6;
      for (let s = 0; s < 14; s++) {
        const sy = cy - 18 + s * 2.8 + (((s * 7 + seed) % 5) - 2);
        ctx.beginPath();
        ctx.moveTo(cx - 112 + ((s * 17) % 22), sy);
        ctx.quadraticCurveTo(cx, sy + (((s * 11) % 9) - 4), cx + 112 - ((s * 13) % 24), sy + 2);
        ctx.stroke();
      }
    }

    if (state.knot_unraveled) {
      ctx.globalAlpha = alpha * this.knotUnravelAnim * 0.76;
      ctx.fillStyle = theme.ink;
      ctx.font = 'italic 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('— The Pale Drift', cx, cy + 62);
    }
    ctx.restore();
  }

  _drawFracturedSketch(ctx, sketchId, cx, cy, theme, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.84;
    ctx.strokeStyle = theme.ink;
    ctx.fillStyle = theme.ink;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (sketchId === 'admiral_silhouette') {
      // Rich multi-stroke fountain-ink etching: towering White Admiral greatcoat, epaulettes, violently crossed-out visage & diagonal hilt!
      ctx.beginPath();
      // Flaring Naval Greatcoat & High Collar
      ctx.moveTo(cx - 38, cy + 46); ctx.lineTo(cx - 28, cy - 16);
      ctx.lineTo(cx - 14, cy - 28); ctx.lineTo(cx, cy - 12);
      ctx.lineTo(cx + 14, cy - 28); ctx.lineTo(cx + 28, cy - 16);
      ctx.lineTo(cx + 38, cy + 46);
      // Center seam + coat hem + lapel folds
      ctx.moveTo(cx, cy - 12); ctx.lineTo(cx, cy + 46);
      ctx.moveTo(cx - 38, cy + 46); ctx.quadraticCurveTo(cx, cy + 42, cx + 38, cy + 46);
      ctx.moveTo(cx - 22, cy - 18); ctx.lineTo(cx - 36, cy - 12); ctx.lineTo(cx - 32, cy - 4);
      ctx.moveTo(cx + 22, cy - 18); ctx.lineTo(cx + 36, cy - 12); ctx.lineTo(cx + 32, cy - 4);
      ctx.stroke();
      // Double-breasted naval buttons + coat shading cross-hatching
      for (const by of [-2, 10, 22, 34]) {
        ctx.beginPath();
        ctx.arc(cx - 7, cy + by, 1.5, 0, Math.PI * 2);
        ctx.arc(cx + 7, cy + by, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.lineWidth = 0.8;
      for (let hx = -32; hx <= -18; hx += 4) {
        ctx.beginPath(); ctx.moveTo(cx + hx, cy + 12); ctx.lineTo(cx + hx - 4, cy + 42); ctx.stroke();
      }
      // Head outline violently scratched out in restless ink!
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy - 39, 10.5, 0, Math.PI * 2); ctx.stroke();
      for (let i = -11; i <= 11; i += 3.2) {
        ctx.beginPath();
        ctx.moveTo(cx - 17, cy - 41 + i * 0.72);
        ctx.lineTo(cx + 17, cy - 37 - i * 0.72);
        ctx.stroke();
      }
      // Unfamiliar angled sword across hip
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(cx + 18, cy + 6); ctx.lineTo(cx + 66, cy + 38);
      ctx.moveTo(cx + 25, cy - 3); ctx.lineTo(cx + 12, cy + 16);
      ctx.stroke();

    } else if (sketchId === 'scarred_blade') {
      // Finely inked Scarred Blade of Justice (F13): notched steel fuller, curved crossguard, wrapped leather grip, dry-stone torch strokes!
      ctx.save();
      ctx.translate(cx, cy + 4);
      ctx.rotate(-0.34);
      // Long double-edged blade with scarred battle notches along the edge!
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-42, -4); ctx.lineTo(14, -5);
      ctx.lineTo(19, -2); ctx.lineTo(23, -5.5); // Scarred notch 1
      ctx.lineTo(44, -4.5); ctx.lineTo(48, -1.5); ctx.lineTo(52, -4); // Scarred notch 2
      ctx.lineTo(74, 0); // Spear tip
      ctx.lineTo(48, 5); ctx.lineTo(28, 4.5); ctx.lineTo(25, 2.5); ctx.lineTo(21, 5.5);
      ctx.lineTo(-42, 4); ctx.closePath();
      ctx.stroke();
      // Center fuller line + steel fracture ticks
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-36, 0); ctx.lineTo(58, 0);
      ctx.moveTo(18, -5); ctx.lineTo(24, 3);
      ctx.moveTo(46, -4); ctx.lineTo(42, 4);
      ctx.stroke();
      // Ornate flared crossguard + wrapped hilt + pommel
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-42, -18); ctx.quadraticCurveTo(-36, 0, -42, 18);
      ctx.moveTo(-46, -15); ctx.quadraticCurveTo(-40, 0, -46, 15);
      ctx.moveTo(-45, -3.2); ctx.lineTo(-74, -2.5); ctx.lineTo(-74, 2.5); ctx.lineTo(-45, 3.2);
      ctx.stroke();
      for (let gx = -51; gx >= -70; gx -= 5) {
        ctx.beginPath(); ctx.moveTo(gx, -3); ctx.lineTo(gx - 2, 3); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(-78, 0, 4.5, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      // Faint dry-stone ink flecks below blade
      ctx.lineWidth = 0.9;
      for (const [dx, dy] of [[-46, 26], [-18, 30], [22, -26], [56, -18]]) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 1.3, 0, Math.PI * 2); ctx.fill();
      }

    } else if (sketchId === 'familiar_lighthouse') {
      // Detailed Wake-Up Coast Striped Lighthouse perched on hatched coastal cliffs with sweeping light beams & swells!
      ctx.lineWidth = 1.45;
      // Rocky cliff headland + sea swells beneath
      ctx.beginPath();
      ctx.moveTo(cx - 58, cy + 38); ctx.lineTo(cx - 34, cy + 28); ctx.lineTo(cx - 14, cy + 32);
      ctx.lineTo(cx + 14, cy + 32); ctx.lineTo(cx + 34, cy + 29); ctx.lineTo(cx + 58, cy + 39);
      ctx.stroke();
      ctx.lineWidth = 0.85;
      for (let sw = -48; sw <= 48; sw += 24) {
        ctx.beginPath();
        ctx.moveTo(cx + sw - 9, cy + 45); ctx.quadraticCurveTo(cx + sw, cy + 41, cx + sw + 9, cy + 45);
        ctx.stroke();
      }
      // Tapered lighthouse tower + painted horizontal maritime stripes + gallery & lantern dome!
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy + 32); ctx.lineTo(cx - 7.5, cy - 26);
      ctx.lineTo(cx + 7.5, cy - 26); ctx.lineTo(cx + 13, cy + 32);
      // Gallery balcony & domed roof
      ctx.moveTo(cx - 12, cy - 26); ctx.lineTo(cx + 12, cy - 26);
      ctx.moveTo(cx - 8, cy - 26); ctx.lineTo(cx - 8, cy - 35); ctx.lineTo(cx + 8, cy - 35); ctx.lineTo(cx + 8, cy - 26);
      ctx.moveTo(cx - 11, cy - 35); ctx.lineTo(cx, cy - 45); ctx.lineTo(cx + 11, cy - 35); ctx.closePath();
      ctx.stroke();
      // Hatched horizontal red/white lighthouse bands
      ctx.lineWidth = 0.9;
      for (const [y1, y2, hw] of [[10, 20, 11], [-10, 0, 9]]) {
        ctx.beginPath();
        ctx.moveTo(cx - hw, cy + y1); ctx.lineTo(cx + hw, cy + y1);
        ctx.moveTo(cx - hw - 1, cy + y2); ctx.lineTo(cx + hw + 1, cy + y2);
        for (let sx = -hw + 2; sx <= hw - 2; sx += 4) {
          ctx.moveTo(cx + sx, cy + y1); ctx.lineTo(cx + sx - 2, cy + y2);
        }
        ctx.stroke();
      }
      // Sweeping dashed beacon rays cutting across both horizons!
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + 9, cy - 32); ctx.lineTo(cx + 76, cy - 46);
      ctx.moveTo(cx + 9, cy - 29); ctx.lineTo(cx + 76, cy - 16);
      ctx.moveTo(cx - 9, cy - 31); ctx.lineTo(cx - 62, cy - 40);
      ctx.stroke();
      ctx.setLineDash([]);

    } else {
      // Underground Hallway Mural Glyph (Gothic Arch + Two Leaders + 4 Keys + Central Compass + Ancient Blade)
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(cx - 56, cy + 32); ctx.lineTo(cx - 56, cy - 12);
      ctx.quadraticCurveTo(cx, cy - 52, cx + 56, cy - 12); ctx.lineTo(cx + 56, cy + 32);
      ctx.moveTo(cx - 64, cy + 32); ctx.lineTo(cx + 64, cy + 32);
      ctx.stroke();
      // Central Compass Rose
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 13, 0, Math.PI * 2);
      ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 20);
      ctx.moveTo(cx - 18, cy + 2); ctx.lineTo(cx + 18, cy + 2);
      ctx.stroke();
      // 4 Key strokes on the left, upright Blade on the right
      for (let k = 0; k < 4; k++) {
        const kx = cx - 44 + k * 7;
        ctx.beginPath();
        ctx.arc(kx, cy - 10, 2.2, 0, Math.PI * 2);
        ctx.moveTo(kx, cy - 8); ctx.lineTo(kx, cy + 10);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx + 34, cy - 16); ctx.lineTo(cx + 34, cy + 16);
      ctx.moveTo(cx + 27, cy + 6); ctx.lineTo(cx + 41, cy + 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawWrappedText(ctx, text, x, y, maxW, lineH) {
    const words = String(text || '').split(/\s+/);
    let line = '';
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, curY);
        line = words[i];
        curY += lineH;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, curY);
      curY += lineH;
    }
    return curY;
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
