/**
 * world_renderer.js — Unified Stylized Painted Forward Cycle Exterior Renderer (Views 2, 3, 4)
 *
 * Powers all 3 Exterior Views across the complete Forward Cycle (Zones 1 -> 4) using your
 * curated 1600x900 stylized painted indie-game plates with living atmospheric layers on top:
 *   - View 2 (Bow): Carybrl carved bowsprit & Captain at rail (`view_bow_z1` / `view_bow_deep`)
 *   - View 3 (Stern): Carybrl carved helm, lantern, foaming wake & gulls (`view_stern_twilight` / `view_stern_dusk`)
 *   - View 4 (Side Profile — Living Moving Wallpaper): Evolves smoothly across all 4 Forward Zones
 *     cycling gently between each Zone's flagship Carybrl plate and its iconic passing coastal vistas:
 *       * Zone 1 (Human Sea): golden/turquoise swells + Wake-Up Mediterranean village
 *       * Zone 2 (Superstition Sea): lantern-lit twilight ship + floating market, shrines & sea monuments
 *       * Zone 3 (Cursed Sea): eclipse bioluminescent ship + giant turtle island, floating falls & empty village
 *       * Zone 4 (Captain's Sea): silver mirror ship + pale lighthouse & misty stone coast
 *   - Live breathing camera sway, parallax, sparkling water shimmer, flickering brass lanterns,
 *     drifting gulls, rain/suspended rain, bioluminescent motes, upward-drifting Zone 4 ash, and circadian grading!
 */

export class WorldRenderer {
  constructor() {
    this.scrollDist = 0;
    this.rainIntensity = 0;
    this.vistaClock = 0;

    const v = (window.SOART_BOOT && window.SOART_BOOT.assetV) || '1';
    this.imgCache = {};
    this._v = v;

    // Preload core View 2/3 & Zone 1 immediately; lazy-load Zones 2-4 cleanly on approach
    for (const key of [
      'view_bow_z1', 'view_bow_deep',
      'view_stern_twilight', 'view_stern_dusk',
      'side_z1_ship_a', 'side_z1_ship_b', 'side_z1_ship_c',
      'vista_z1_village_a', 'vista_z1_village_b',
      'side_z2_ship', 'vista_z2_market', 'vista_z2_shrines', 'vista_z2_monuments',
      'side_z3_ship', 'vista_z3_turtle', 'vista_z3_floating', 'vista_z3_empty',
      'side_z4_ship', 'vista_z4_lighthouse', 'vista_z4_coast',
    ]) {
      this._getPlate(key);
    }

    this.gulls = Array.from({ length: 6 }, (_, i) => ({
      x: 0.14 + i * 0.16,
      y: 0.13 + (i % 3) * 0.08,
      ph: i * 1.3,
      sz: 5.5 + (i % 3) * 2.2,
      spd: 0.020 + (i % 4) * 0.007,
    }));
    this.rainDrops = Array.from({ length: 120 }, (_, i) => ({
      x: ((i * 89) % 1000) / 1000,
      y: ((i * 53) % 1000) / 1000,
      len: 12 + (i % 5) * 6,
      spd: 0.95 + (i % 4) * 0.30,
    }));
    this.ashMotes = Array.from({ length: 58 }, (_, i) => ({
      x: ((i * 67) % 1000) / 1000,
      y: ((i * 43) % 1000) / 1000,
      r: 1.2 + (i % 3) * 0.9,
      spd: 0.042 + (i % 5) * 0.015,
      ph: i * 0.8,
    }));
    this.biolumMotes = Array.from({ length: 42 }, (_, i) => ({
      x: ((i * 79) % 1000) / 1000,
      y: 0.55 + ((i * 37) % 420) / 1000,
      r: 1.4 + (i % 3) * 1.1,
      ph: i * 1.2,
    }));
  }

  _getPlate(key) {
    if (!this.imgCache[key]) {
      const img = new Image();
      img._ready = false;
      img.onload = () => { img._ready = true; };
      img.src = `/soart/assets/art/forward/${key}.jpg?v=${this._v}`;
      this.imgCache[key] = img;
    }
    return this.imgCache[key];
  }

  _drawCover(ctx, img, W, H, overscan = 1.07, ox = 0, oy = 0, alpha = 1.0, flipX = false) {
    if (!img || !img._ready) return null;
    const iw = img.naturalWidth || 1600;
    const ih = img.naturalHeight || 900;
    const scale = Math.max(W / iw, H / ih) * overscan;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (W - dw) * 0.5 + ox;
    const dy = (H - dh) * 0.5 + oy;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (flipX) {
      ctx.translate(W * 0.5, 0);
      ctx.scale(-1, 1);
      ctx.translate(-W * 0.5, 0);
    }
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
    return { dx, dy, dw, dh };
  }

  getLighting(dayFrac, region) {
    const sunAngle = (dayFrac % 1) * Math.PI * 2;
    let daylight = Math.max(0, Math.min(1, 0.5 + 0.58 * Math.sin(sunAngle + 0.18)));
    if (region.id === 'zone3') daylight *= 0.52;
    if (region.id === 'erased') daylight *= 0.34;
    if (region.submerged) daylight = 0.28;
    const golden = Math.max(0, 1 - Math.abs(daylight - 0.42) * 3.1) * (region.submerged ? 0 : 1);
    return { daylight, golden, nightAmt: 1 - daylight };
  }

  update(dt, state, region, dayTimeFrac) {
    const frozen = !!state.thread_tipped;

    const weatherWave = 0.5 + 0.5 * Math.sin(dayTimeFrac * Math.PI * 4 + (region.zone || 1) * 1.7);
    const targetRain = region.rainChance > 0 && weatherWave > (1 - region.rainChance * 1.55)
      ? Math.min(1, (weatherWave - (1 - region.rainChance * 1.55)) * 2.2)
      : 0;
    this.rainIntensity += (targetRain - this.rainIntensity) * Math.min(1, dt * 0.35);

    if (!frozen) {
      const dir = region.reverse ? -1 : 1;
      this.scrollDist += dt * 0.02 * dir;
      this.vistaClock += dt;

      for (const g of this.gulls) {
        g.x -= g.spd * dt;
        g.ph += dt * 4.2;
        if (g.x < -0.1) { g.x = 1.1; g.y = 0.10 + Math.random() * 0.20; }
      }
      for (const a of this.ashMotes) {
        a.y -= a.spd * dt;
        if (a.y < -0.05) { a.y = 1.05; a.x = Math.random(); }
      }
    }

    const suspendedRain = region.id === 'zone3' && this.rainIntensity > 0.65;
    if (!frozen && !suspendedRain) {
      for (const r of this.rainDrops) {
        r.y += r.spd * dt;
        r.x -= r.spd * 0.16 * dt * (region.reverse ? -1 : 1);
        if (r.y > 1.05) { r.y = -0.05; r.x = Math.random(); }
        if (r.x < -0.05) r.x = 1.05;
        if (r.x > 1.05) r.x = -0.05;
      }
    }
  }

  /**
   * VIEW 2: BOW VIEW (Forward / Future)
   */
  renderBowView(ctx, W, H, t, state, cast, region, dayFrac, parX, parY) {
    const bob = Math.sin(t * 1.32) * 6.0;
    const roll = Math.sin(t * 0.85) * 0.011;
    const light = this.getLighting(dayFrac, region);

    // Zone 1 uses sunlit carved Carybrl bow (#45); deeper zones blend seamlessly into open-ocean bow (#15)
    const primary = region.zone === 1 ? this._getPlate('view_bow_z1') : this._getPlate('view_bow_deep');

    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);
    ctx.rotate(roll);
    ctx.translate(-W * 0.5, -H * 0.5);
    this._drawCover(ctx, primary, W, H, 1.09, parX * 0.65, bob + parY * 0.45, 1.0, !!region.reverse);
    ctx.restore();

    this._drawLiveWaterShimmer(ctx, W, H, t, region, light, 0.42);
    this._drawZoneGradingAndWeather(ctx, W, H, t, state, region, light, parX, parY);
  }

  /**
   * VIEW 3: STERN VIEW (Past / Memory — Carybrl Carved Helm & Trailing Wake)
   */
  renderSternView(ctx, W, H, t, state, cast, region, dayFrac, parX, parY) {
    const bob = Math.sin(t * 1.25 + 1.1) * 5.5;
    const roll = Math.sin(t * 0.82) * 0.010;
    const light = this.getLighting(dayFrac, region);

    // Crossfade softly between twilight helm (#44) and golden dusk wake (#67) by circadian light!
    const imgNight = this._getPlate('view_stern_twilight');
    const imgDusk = this._getPlate('view_stern_dusk');
    const duskAmt = Math.max(0, Math.min(1, light.daylight * 1.1));

    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);
    ctx.rotate(roll);
    ctx.translate(-W * 0.5, -H * 0.5);

    const cov = this._drawCover(ctx, imgNight, W, H, 1.09, parX * 0.65, bob + parY * 0.45, 1.0, !!region.reverse);
    if (duskAmt > 0.02) {
      this._drawCover(ctx, imgDusk, W, H, 1.09, parX * 0.65, bob + parY * 0.45, duskAmt * 0.85, !!region.reverse);
    }

    // Flickering warm glow on the stern brass lantern
    if (cov) {
      const lx = cov.dx + (duskAmt > 0.5 ? 0.268 : 0.490) * cov.dw;
      const ly = cov.dy + (duskAmt > 0.5 ? 0.568 : 0.515) * cov.dh;
      const flick = 0.88 + 0.12 * Math.sin(t * 7.4);
      ctx.globalCompositeOperation = 'screen';
      const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, cov.dw * 0.14);
      lg.addColorStop(0, region.id === 'zone3' ? `rgba(96, 195, 255, ${0.42 * flick})` : `rgba(255, 196, 98, ${0.46 * flick})`);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, ly, cov.dw * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();

    // Distant blinking white flares from The Peacekeeper in Acts II & III
    if (region.act === 2 || region.act === 3) {
      const flare = Math.max(0, Math.sin(t * 0.9) - 0.55) * 2.2;
      if (flare > 0.02) {
        const fx = W * 0.53 + parX * 0.25;
        const fy = H * 0.34 - flare * 20;
        const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 42 * flare);
        fg.addColorStop(0, `rgba(255,255,255,${flare * 0.95})`);
        fg.addColorStop(1, 'rgba(186,230,253,0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(fx, fy, 42 * flare, 0, Math.PI * 2); ctx.fill();
      }
    }

    this._drawLiveWaterShimmer(ctx, W, H, t, region, light, 0.38);
    this._drawZoneGradingAndWeather(ctx, W, H, t, state, region, light, parX, parY);
  }

  /**
   * VIEW 4: SIDE PROFILE / MOVING LIVING PAINTING (Evolves Seamlessly Across Zones 1 -> 4!)
   */
  renderSideProfileView(ctx, W, H, t, state, cast, region, dayFrac, parX, parY) {
    const light = this.getLighting(dayFrac, region);

    // Curated living reel per Forward Zone: alternates gently between Carybrl sailing & passing coastal vistas
    const reels = {
      1: ['side_z1_ship_c', 'vista_z1_village_b', 'side_z1_ship_b', 'vista_z1_village_a', 'side_z1_ship_a'],
      2: ['side_z2_ship', 'vista_z2_shrines', 'vista_z2_market', 'vista_z2_monuments'],
      3: ['side_z3_ship', 'vista_z3_floating', 'vista_z3_turtle', 'vista_z3_empty'],
      4: ['side_z4_ship', 'vista_z4_lighthouse', 'vista_z4_coast'],
    };
    const reel = reels[region.zone] || reels[1];

    // Smooth slow transition every 45 seconds of active sailing (freezes cleanly when Thread of Time is tipped!)
    const segDur = 45.0;
    const rawIdx = this.vistaClock / segDur;
    const idxA = Math.floor(rawIdx) % reel.length;
    const idxB = (idxA + 1) % reel.length;
    const segFrac = rawIdx - Math.floor(rawIdx);
    const blend = segFrac > 0.88 ? (segFrac - 0.88) / 0.12 : 0;

    // Gentle living Ken Burns breathing pan + subtle maritime roll
    const panX = Math.sin(t * 0.08) * 18 + parX * 0.55;
    const panY = Math.cos(t * 0.11) * 7 + parY * 0.38;
    const zoom = 1.07 + Math.sin(t * 0.06) * 0.02;

    const imgA = this._getPlate(reel[idxA]);
    const imgB = this._getPlate(reel[idxB]);

    this._drawCover(ctx, imgA, W, H, zoom, panX, panY, 1.0, !!region.reverse);
    if (blend > 0.005) {
      this._drawCover(ctx, imgB, W, H, zoom, -panX * 0.6, panY, blend, !!region.reverse);
    }

    this._drawLiveWaterShimmer(ctx, W, H, t, region, light, 0.54);
    this._drawZoneGradingAndWeather(ctx, W, H, t, state, region, light, parX, parY);
  }

  /**
   * Subtle animated light caustics dancing across the sea surface so painted water breathes live!
   */
  _drawLiveWaterShimmer(ctx, W, H, t, region, light, seaTopFrac) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const startY = H * seaTopFrac;
    const col = region.biolum > 0.35
      ? 'rgba(56, 228, 220,'
      : light.golden > 0.3
        ? 'rgba(255, 212, 138,'
        : 'rgba(220, 238, 255,';

    for (let i = 0; i < 18; i++) {
      const f = i / 18;
      const y = startY + f * (H - startY) * 0.92;
      const x = W * (0.12 + ((i * 37) % 76) * 0.01) + Math.sin(t * 1.1 + i * 1.7) * 26;
      const w = 22 + f * 64 + Math.cos(t * 1.9 + i) * 12;
      const a = (0.04 + 0.055 * Math.max(0, Math.sin(t * 2.1 + i * 2.3))) * (1 - region.mirrorSea * 0.4);
      ctx.fillStyle = `${col} ${a})`;
      ctx.fillRect(x - w * 0.5, y, w, 1.8 + f * 1.2);
    }
    ctx.restore();
  }

  /**
   * Live circadian tinting, drifting gulls, rain/suspended rain, bioluminescent motes & Zone 4 upward ash.
   */
  _drawZoneGradingAndWeather(ctx, W, H, t, state, region, light, parX, parY) {
    ctx.save();

    // Subtle circadian day/night glaze (gentle so the artist's rich palette always stays gorgeous!)
    if (region.zone === 1 && light.nightAmt > 0.45) {
      ctx.fillStyle = `rgba(6, 14, 34, ${(light.nightAmt - 0.45) * 0.55})`;
      ctx.fillRect(0, 0, W, H);
    } else if (region.zone === 1 && light.golden > 0.45) {
      ctx.fillStyle = `rgba(245, 165, 72, ${(light.golden - 0.45) * 0.14})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Live drifting seabirds in Zone 1 & 2 (freeze mid-wingbeat during Thread of Time stasis!)
    if ((region.zone <= 2 || region.id === 'rzone1') && !region.submerged && region.id !== 'erased') {
      ctx.strokeStyle = light.daylight > 0.35 ? 'rgba(245, 248, 252, 0.52)' : 'rgba(180, 196, 220, 0.32)';
      ctx.lineWidth = 1.25;
      for (const g of this.gulls) {
        const gx = g.x * W + parX * 0.3;
        const gy = g.y * H * 0.45 + parY * 0.2;
        const flap = Math.sin(g.ph) * g.sz * 0.52;
        ctx.beginPath();
        ctx.moveTo(gx - g.sz, gy - flap);
        ctx.quadraticCurveTo(gx - g.sz * 0.3, gy - 1.5, gx, gy);
        ctx.quadraticCurveTo(gx + g.sz * 0.3, gy - 1.5, gx + g.sz, gy - flap);
        ctx.stroke();
      }
    }

    // Zone 3 Bioluminescent floating plankton glow
    if (region.biolum > 0.35) {
      ctx.globalCompositeOperation = 'screen';
      for (const m of this.biolumMotes) {
        const glow = 0.22 + 0.28 * Math.sin(t * 2.2 + m.ph);
        ctx.fillStyle = `rgba(45, 228, 218, ${glow * region.biolum})`;
        ctx.beginPath();
        ctx.arc(m.x * W + Math.sin(t * 0.6 + m.ph) * 8, m.y * H, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    // Live rain (or Zone 3 eerie frozen mid-air rain needles!)
    if (this.rainIntensity > 0.04 && !region.submerged) {
      const suspended = region.id === 'zone3' && this.rainIntensity > 0.65;
      ctx.strokeStyle = suspended ? 'rgba(205, 238, 255, 0.55)' : `rgba(210, 228, 242, ${this.rainIntensity * 0.30})`;
      ctx.lineWidth = suspended ? 1.4 : 1.0;
      const count = Math.floor(this.rainDrops.length * this.rainIntensity);
      for (let i = 0; i < count; i++) {
        const r = this.rainDrops[i];
        const rx = r.x * W;
        const ry = r.y * H;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - (suspended ? 0 : 2.5 * (region.reverse ? -1 : 1)), ry + (suspended ? 5 : r.len));
        ctx.stroke();
      }
    }

    // Zone 4 Upward-drifting pale ash!
    if (region.ashUp > 0.05) {
      ctx.fillStyle = `rgba(240, 244, 250, ${region.ashUp * 0.56})`;
      for (const a of this.ashMotes) {
        ctx.beginPath(); ctx.arc(a.x * W, a.y * H, a.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Subtle film vignette framing all exterior views
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.35, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, state.thread_tipped ? 'rgba(110, 175, 220, 0.22)' : 'rgba(2, 4, 10, 0.32)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    ctx.restore();
  }
}
