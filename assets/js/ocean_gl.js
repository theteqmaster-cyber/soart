/**
 * ocean_gl.js — Lightweight WebGL2/WebGL1 GLSL Animated Maritime Ocean & Circadian Sky Engine
 *
 * Replaces flat 2D Canvas wave polygons with a real GPU perspective-projected ocean plane,
 * multi-octave directional wave swells, Fresnel sky reflections, sparkling sun/moon specular
 * shimmer trail, soft volumetric FBM clouds, rotating stars, and natural horizon atmospheric mist.
 *
 * Runs at ~5-8% GPU on Intel UHD Graphics 620 with DPR capped cleanly.
 */

function hexToVec3(hex) {
  const h = (hex || '#000000').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
function mixVec3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 vUv;

uniform vec2  uRes;
uniform float uTime;
uniform float uScroll;
uniform float uHorizon;
uniform float uDaylight;
uniform float uGolden;
uniform float uViewMode;   // 0=side/window, 1=bow(forward), 2=stern(aft)
uniform float uSubmerged;
uniform float uBiolum;
uniform float uMirror;
uniform float uFogDensity;
uniform vec2  uParallax;
uniform vec2  uSunPos;
uniform vec3  uSkyTop;
uniform vec3  uSkyMid;
uniform vec3  uSkyHor;
uniform vec3  uSeaDeep;
uniform vec3  uSeaMid;
uniform vec3  uSeaCrest;

// Fast value noise + FBM for volumetric painterly clouds and realistic wave ripples
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(13.1, 7.7);
    a *= 0.5;
  }
  return v;
}

float waveHeight(vec2 p, float t) {
  float h = 0.0;
  h += sin(p.x * 1.15 + p.y * 0.65 + t * 1.35) * 0.34;
  h += sin(p.x * -0.82 + p.y * 1.45 + t * 1.72) * 0.24;
  h += sin(p.x * 2.40 + p.y * -1.80 - t * 2.15) * 0.12;
  h += (noise(p * 1.9 + vec2(t * 0.45, -t * 0.35)) - 0.5) * 0.32;
  h += (noise(p * 4.4 - vec2(t * 0.8, t * 0.6)) - 0.5) * 0.14;
  return h;
}

vec3 skyColorAt(vec2 uv, vec2 sunUv) {
  float h = clamp((uv.y - uHorizon) / max(0.05, 1.0 - uHorizon), 0.0, 1.0);
  vec3 sky = mix(uSkyHor, uSkyMid, smoothstep(0.0, 0.38, h));
  sky = mix(sky, uSkyTop, smoothstep(0.32, 0.96, h));

  // Warm horizontal sun/sunset atmospheric scatter
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 dSun = (uv - sunUv) * vec2(aspect, 1.0);
  float dist = length(dSun);

  if (uSubmerged > 0.5) {
    // Sunken Kingdom liquid-glass ocean ceiling caustic light shafts
    float shaft = sin(uv.x * 18.0 + uTime * 0.35 + noise(uv * 5.0) * 3.0) * 0.5 + 0.5;
    sky += vec3(0.12, 0.48, 0.58) * pow(shaft, 4.0) * (1.0 - h * 0.35) * 0.38;
    sky += vec3(0.08, 0.34, 0.44) * smoothstep(0.55, 1.0, h) * 0.55;
    return sky;
  }

  // Soft painterly FBM clouds drifting across sky dome
  vec2 cloudUv = vec2(uv.x * 3.2 + uScroll * 0.32 + uTime * 0.008, h * 4.6);
  float c = fbm(cloudUv);
  float cMask = smoothstep(0.45, 0.78, c) * smoothstep(0.02, 0.18, h) * smoothstep(0.95, 0.45, h);
  vec3 cloudBase = mix(uSkyMid * 0.75, vec3(0.95, 0.94, 0.92), uDaylight * 0.78);
  vec3 cloudRim  = mix(vec3(0.55, 0.65, 0.85), vec3(1.0, 0.72, 0.42), uGolden);
  vec3 cloudCol  = mix(cloudBase, cloudRim, exp(-dist * 2.2) * (0.45 + uGolden * 0.65));
  sky = mix(sky, cloudCol, cMask * (0.42 + uDaylight * 0.28));

  // Twinkling stars high in night / twilight sky
  float nightAmt = 1.0 - uDaylight;
  if (nightAmt > 0.12) {
    vec2 sGrid = floor((uv + vec2(uScroll * 0.03, 0.0)) * vec2(170.0, 110.0));
    float st = hash(sGrid);
    if (st > 0.992) {
      float tw = 0.5 + 0.5 * sin(uTime * 2.1 + st * 90.0);
      sky += vec3(0.88, 0.93, 1.0) * nightAmt * tw * smoothstep(0.08, 0.45, h) * (1.0 - cMask * 0.85);
    }
  }

  // Sun or Crescent Moon halo & disc
  if (uDaylight > 0.30) {
    vec3 sunTint = mix(vec3(1.0, 0.96, 0.86), vec3(1.0, 0.72, 0.36), uGolden);
    sky += sunTint * exp(-dist * 4.5) * (0.45 + uGolden * 0.55);
    sky += sunTint * smoothstep(0.042, 0.018, dist) * 0.95;
  } else {
    vec3 moonTint = vec3(0.76, 0.84, 0.98);
    sky += moonTint * exp(-dist * 6.5) * 0.38;
    float disc = smoothstep(0.030, 0.024, dist);
    float cut  = smoothstep(0.028, 0.022, length((uv - (sunUv + vec2(0.011, 0.005))) * vec2(aspect, 1.0)));
    sky += vec3(0.95, 0.94, 1.0) * max(0.0, disc - cut * 0.92) * 0.95;
  }

  return sky;
}

void main() {
  vec2 uv = vUv + uParallax;
  vec2 sunUv = uSunPos + uParallax * 0.45;
  float aspect = uRes.x / max(1.0, uRes.y);

  if (uv.y >= uHorizon) {
    vec3 col = skyColorAt(uv, sunUv);
    // Subtle mist right at horizon seam
    float seam = exp(-abs(uv.y - uHorizon) * 28.0);
    col = mix(col, uSkyHor, seam * (0.28 + uFogDensity * 0.55));
    gl_FragColor = vec4(col, 1.0);
    return;
  }

  // Perspective-projected ocean plane below horizon
  float depth = max(0.004, uHorizon - uv.y);
  float z = 0.62 / depth;
  float x = (uv.x - 0.5) * aspect * z;

  vec2 wp;
  if (uViewMode > 1.5) {
    // Stern view: water pulls away aft
    wp = vec2(x * 0.55, z * 0.52 - uScroll * 4.2);
  } else if (uViewMode > 0.5) {
    // Bow view: water rushes smoothly toward ship prow
    wp = vec2(x * 0.55, z * 0.52 + uScroll * 4.2);
  } else {
    // Side & Cabin window view: water glides smoothly sideways
    wp = vec2(x * 0.52 + uScroll * 4.4, z * 0.55);
  }

  float waveAmp = mix(1.0, 0.16, uMirror);
  float eps = 0.09;
  float h0 = waveHeight(wp, uTime) * waveAmp;
  float hx = waveHeight(wp + vec2(eps, 0.0), uTime) * waveAmp;
  float hz = waveHeight(wp + vec2(0.0, eps), uTime) * waveAmp;
  vec3 N = normalize(vec3((h0 - hx) * 1.45, 1.0, (h0 - hz) * 1.45));

  // View vector & Fresnel sky reflection
  vec3 V = normalize(vec3((uv.x - 0.5) * aspect, -depth * 2.2, 1.0));
  float fresnel = pow(1.0 - clamp(dot(N, vec3(0.0, 1.0, 0.0)), 0.0, 1.0), 3.0);
  fresnel = clamp(fresnel * 1.4 + exp(-depth * 7.5) * 0.68, 0.08, 0.92);

  // Sample reflected sky slightly perturbed by wave normal
  vec2 reflUv = vec2(uv.x + N.x * 0.055, uHorizon + depth * 0.85 + abs(N.z) * 0.05);
  vec3 reflCol = skyColorAt(clamp(reflUv, vec2(0.0, uHorizon + 0.002), vec2(1.0, 0.995)), sunUv);

  // Deep water body shading with crest highlight
  vec3 waterBody = mix(uSeaDeep, uSeaMid, smoothstep(0.0, 0.48, exp(-depth * 3.5)));
  waterBody = mix(waterBody, uSeaCrest, smoothstep(0.18, 0.62, h0) * 0.42);

  // Subtle foaming wave caps in mid/near field
  float foam = smoothstep(0.42, 0.72, h0 + noise(wp * 3.4) * 0.25) * smoothstep(0.015, 0.18, depth);
  waterBody = mix(waterBody, mix(uSeaCrest, vec3(0.86, 0.93, 0.97), 0.55), foam * 0.34);

  // Zone 3 / Underwater bioluminescent crest glow
  if (uBiolum > 0.05) {
    waterBody += vec3(0.08, 0.76, 0.72) * foam * uBiolum * 0.65;
  }

  vec3 col = mix(waterBody, reflCol, fresnel * 0.72);

  // Sparkling Sun / Moon specular glint trail across wave normals!
  vec3 L = normalize(vec3((sunUv.x - 0.5) * aspect, max(0.18, sunUv.y - uHorizon) * 1.8, 1.0));
  vec3 Hvec = normalize(L + normalize(vec3(0.0, 0.45, 1.0)));
  float spec = pow(max(0.0, dot(N, Hvec)), 64.0);
  float shimmerLane = exp(-abs(uv.x - sunUv.x) * (6.5 + depth * 8.0));
  vec3 glintCol = uDaylight > 0.30
    ? mix(vec3(1.0, 0.95, 0.82), vec3(1.0, 0.76, 0.42), uGolden)
    : vec3(0.78, 0.88, 1.0);
  col += glintCol * spec * shimmerLane * (1.45 + uGolden * 0.85) * (1.0 - uSubmerged * 0.65);

  // Atmospheric distance haze blending smoothly into the horizon
  float mist = exp(-depth * (9.5 - uFogDensity * 4.5));
  col = mix(col, uSkyHor, clamp(mist * (0.58 + uFogDensity * 0.38), 0.0, 0.92));

  gl_FragColor = vec4(col, 1.0);
}
`;

export class OceanGL {
  constructor(canvasEl) {
    this.canvas = canvasEl;
    this.gl = null;
    this.ready = false;
    this.scroll = 0;
    this._init();
  }

  _init() {
    if (!this.canvas) return;
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' })
      || this.canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return;
    this.gl = gl;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn('OceanGL shader compile warning:', gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('OceanGL link warning:', gl.getProgramInfoLog(prog));
      return;
    }
    this.prog = prog;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const names = [
      'uRes', 'uTime', 'uScroll', 'uHorizon', 'uDaylight', 'uGolden',
      'uViewMode', 'uSubmerged', 'uBiolum', 'uMirror', 'uFogDensity',
      'uParallax', 'uSunPos', 'uSkyTop', 'uSkyMid', 'uSkyHor',
      'uSeaDeep', 'uSeaMid', 'uSeaCrest',
    ];
    this.u = {};
    for (const n of names) this.u[n] = gl.getUniformLocation(prog, n);
    this.ready = true;
  }

  resize(w, h) {
    if (!this.canvas || !this.gl) return;
    // Cap GLSL ocean resolution gently at 1.25 DPR for crisp waves + whisper-quiet Intel UHD 620 fans
    const scale = Math.min(window.devicePixelRatio || 1, 1.25);
    const cw = Math.max(1, Math.floor(w * scale));
    const ch = Math.max(1, Math.floor(h * scale));
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    this.gl.viewport(0, 0, cw, ch);
  }

  update(dt, state, region) {
    if (!state.thread_tipped) {
      const dir = region && region.reverse ? -1 : 1;
      this.scroll += dt * 0.24 * dir;
    }
  }

  render({ t, state, region, dayFrac, view, parX, parY, W, H, stasisBlend = 0 }) {
    if (!this.ready || !this.gl) return;
    const gl = this.gl;
    gl.useProgram(this.prog);

    // Circadian lighting
    const sunAngle = (dayFrac % 1) * Math.PI * 2;
    let daylight = Math.max(0, Math.min(1, 0.5 + 0.58 * Math.sin(sunAngle + 0.18)));
    if (region.id === 'zone3') daylight *= 0.52;
    if (region.id === 'erased') daylight *= 0.34;
    if (region.submerged) daylight = 0.28;
    const golden = Math.max(0, 1 - Math.abs(daylight - 0.42) * 3.1) * (region.submerged ? 0 : 1);

    // Horizon height in UV space (0=bottom, 1=top) matched cleanly to the unified Cabin stern windows!
    // Seated cabin_writing.png (#17): window spans UV 0.57..0.88 -> horizon at 0.645 UV
    // Standing cabin_standing.png (#12): window spans UV 0.40..0.92 -> horizon at 0.600 UV
    const cabinHorizon = 0.645 * (1 - stasisBlend) + 0.600 * stasisBlend;
    const horizonUv = view === 1 ? cabinHorizon : view === 2 ? 0.50 : view === 3 ? 0.53 : 0.47;
    const viewMode = view === 2 ? 1.0 : view === 3 ? 2.0 : 0.0;

    // Position Sun/Moon glint right through the right-hand Cabin stern window (x ~ 0.72) in View 1!
    const sunX = view === 2 ? 0.54 : view === 3 ? 0.46 : view === 1 ? 0.72 : 0.76;
    const sunY = horizonUv + 0.06 + daylight * 0.18;

    const skyTop = mixVec3(hexToVec3(region.nightTop), hexToVec3(region.skyTop), daylight);
    const skyMid = mixVec3(hexToVec3(region.nightHorizon), hexToVec3(region.skyMid), daylight);
    const skyHor = mixVec3(hexToVec3(region.nightHorizon), hexToVec3(region.skyHorizon), Math.max(daylight, golden * 0.88));
    const seaDeep = hexToVec3(region.seaDeep);
    const seaMid = hexToVec3(region.seaMid);
    const seaCrest = hexToVec3(region.seaCrest);

    gl.uniform2f(this.u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u.uTime, t);
    gl.uniform1f(this.u.uScroll, this.scroll);
    gl.uniform1f(this.u.uHorizon, horizonUv);
    gl.uniform1f(this.u.uDaylight, daylight);
    gl.uniform1f(this.u.uGolden, golden);
    gl.uniform1f(this.u.uViewMode, viewMode);
    gl.uniform1f(this.u.uSubmerged, region.submerged ? 1.0 : 0.0);
    gl.uniform1f(this.u.uBiolum, region.biolum || 0.0);
    gl.uniform1f(this.u.uMirror, region.mirrorSea || 0.0);
    gl.uniform1f(this.u.uFogDensity, region.fogDensity || 0.15);
    gl.uniform2f(this.u.uParallax, (parX / Math.max(1, W)) * 0.45, -(parY / Math.max(1, H)) * 0.45);
    gl.uniform2f(this.u.uSunPos, sunX, sunY);
    gl.uniform3fv(this.u.uSkyTop, skyTop);
    gl.uniform3fv(this.u.uSkyMid, skyMid);
    gl.uniform3fv(this.u.uSkyHor, skyHor);
    gl.uniform3fv(this.u.uSeaDeep, seaDeep);
    gl.uniform3fv(this.u.uSeaMid, seaMid);
    gl.uniform3fv(this.u.uSeaCrest, seaCrest);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
