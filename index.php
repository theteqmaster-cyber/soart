<?php
/**
 * SoarT: The Cursed Voyage — Fullscreen Zero-HUD Diegetic PC Companion
 * Guarded by Central Intelligence Gateway (`ci_guard.php`).
 */
require_once('/var/www/html/ci_guard.php');
if (session_status() === PHP_SESSION_ACTIVE) {
    session_write_close();
}

$devMode = isset($_GET['dev']) && $_GET['dev'] === '1';
$assetV  = '20261230p1';
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>SoarT — The Cursed Voyage</title>
<style>
  *, *::before, *::after {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    user-select: none;
    -webkit-user-select: none;
  }
  html, body {
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: #04060c;
    color: #e6dfd1;
    font-family: Georgia, 'Times New Roman', serif;
  }
  .hidden { display: none !important; }

  /* Layer 0: Real-Time Low-Poly Three.js r160 3D World & Blender GLB Engine */
  #soart-3d {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    display: block;
    z-index: 0;
    background: #04060c;
  }
  /* Layer 1: Transparent 2D Diegetic Overlays (Diary, Wall Map, Compass, Magic Orb Shelf, Cinema Captions) */
  #soart-stage {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    display: block;
    z-index: 1;
    background: transparent;
    cursor: default;
  }
  #soart-stage.clickable {
    cursor: pointer;
  }
  /* Transition & Wake-Up Coast Reset Veil */
  #soart-veil {
    position: fixed;
    inset: 0;
    background: #000;
    opacity: 1;
    pointer-events: none;
    transition: opacity 0.85s ease;
    z-index: 20;
  }
  #soart-veil.white-flash {
    background: #f5fcff;
    transition: opacity 0.18s ease;
  }

  /* ── STAGED ENTRY / LOADING SCREEN, 0-FPS SLEEP SCREEN & SEVERED ENGINE SCREEN (0% GPU HTML/CSS) ── */
  .soart-gate-screen {
    position: fixed;
    inset: 0;
    z-index: 40;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(ellipse at center, #141926 0%, #070a12 64%, #030408 100%);
    padding: 24px;
    transition: opacity 0.6s ease;
  }
  .soart-gate-card {
    width: min(560px, 92vw);
    background: linear-gradient(165deg, rgba(28, 22, 18, 0.96), rgba(14, 12, 14, 0.98));
    border: 1px solid rgba(212, 164, 72, 0.38);
    box-shadow: 0 28px 80px rgba(0, 0, 0, 0.88), inset 0 0 0 1px rgba(255, 224, 150, 0.08);
    border-radius: 6px;
    padding: 36px 38px 32px;
    text-align: center;
  }
  .soart-crest {
    width: 48px;
    height: 48px;
    margin: 0 auto 14px;
    border-radius: 50%;
    border: 1.5px solid rgba(218, 174, 84, 0.55);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #e6be6a;
    font-size: 22px;
    background: radial-gradient(circle, rgba(218, 174, 84, 0.18), transparent 70%);
  }
  .soart-crest.crimson {
    border-color: rgba(232, 56, 74, 0.65);
    color: #f45c6c;
    background: radial-gradient(circle, rgba(220, 40, 58, 0.25), transparent 72%);
  }
  .soart-kicker {
    font-size: 11px;
    letter-spacing: 3px;
    text-transform: uppercase;
    color: rgba(218, 176, 98, 0.78);
    margin-bottom: 8px;
  }
  .soart-gate-title {
    font-size: 31px;
    font-weight: normal;
    letter-spacing: 1.2px;
    color: #f3e7cf;
    margin-bottom: 6px;
  }
  .soart-gate-sub {
    font-size: 14px;
    font-style: italic;
    color: rgba(226, 212, 186, 0.78);
    margin-bottom: 24px;
    min-height: 20px;
  }
  .soart-progress-wrap {
    margin: 0 auto 12px;
    width: 100%;
    height: 7px;
    background: rgba(255, 240, 210, 0.08);
    border: 1px solid rgba(212, 164, 72, 0.25);
    border-radius: 4px;
    overflow: hidden;
  }
  .soart-progress-fill {
    height: 100%;
    width: 4%;
    background: linear-gradient(90deg, #8c5a20, #dfb258, #f8d98c);
    transition: width 0.25s ease;
  }
  .soart-progress-label {
    font-size: 12.5px;
    color: rgba(224, 206, 172, 0.74);
    margin-bottom: 24px;
    min-height: 18px;
  }
  .soart-gate-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    justify-content: center;
  }
  .soart-btn {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 14px;
    letter-spacing: 0.6px;
    padding: 11px 22px;
    border-radius: 4px;
    cursor: pointer;
    border: 1px solid rgba(214, 168, 78, 0.55);
    transition: background 0.18s ease, border-color 0.18s ease, transform 0.12s ease, opacity 0.2s ease;
  }
  .soart-btn:active { transform: translateY(1px); }
  .soart-btn.primary {
    background: linear-gradient(180deg, rgba(164, 112, 38, 0.92), rgba(118, 76, 22, 0.96));
    color: #fdf6e6;
    box-shadow: 0 4px 20px rgba(214, 164, 62, 0.22);
  }
  .soart-btn.primary:hover:not(:disabled) {
    background: linear-gradient(180deg, rgba(190, 134, 48, 0.96), rgba(136, 88, 28, 0.98));
    border-color: #f3d286;
  }
  .soart-btn.primary:disabled {
    opacity: 0.42;
    cursor: wait;
  }
  .soart-btn.ghost {
    background: rgba(255, 245, 224, 0.05);
    color: #dfd2b8;
    border-color: rgba(214, 168, 78, 0.30);
  }
  .soart-btn.ghost:hover {
    background: rgba(255, 245, 224, 0.11);
    border-color: rgba(214, 168, 78, 0.60);
  }
  .soart-btn.danger {
    background: linear-gradient(180deg, rgba(145, 28, 38, 0.90), rgba(98, 16, 24, 0.95));
    color: #fde8ea;
    border-color: rgba(236, 86, 98, 0.58);
  }
  .soart-btn.danger:hover {
    background: linear-gradient(180deg, rgba(176, 36, 48, 0.95), rgba(122, 20, 30, 0.98));
    border-color: #ff7e8a;
  }
  .soart-gate-note {
    margin-top: 18px;
    font-size: 11.5px;
    color: rgba(198, 184, 158, 0.56);
    line-height: 1.5;
  }
  .soart-link-row {
    margin-top: 12px;
    display: flex;
    justify-content: center;
    gap: 16px;
  }
  .soart-link-btn {
    background: none;
    border: none;
    color: rgba(224, 192, 124, 0.78);
    font-family: Georgia, serif;
    font-size: 12.5px;
    font-style: italic;
    cursor: pointer;
    padding: 3px 6px;
    text-decoration: underline;
    text-underline-offset: 4px;
    transition: color 0.16s ease;
  }
  .soart-link-btn:hover { color: #f8e2ac; }
  .soart-confirm-box {
    margin-top: 16px;
    padding: 14px 16px;
    border-radius: 5px;
    background: rgba(120, 22, 30, 0.24);
    border: 1px solid rgba(232, 86, 98, 0.45);
  }
  .soart-confirm-box p {
    font-size: 12.5px;
    color: #f3dfd2;
    margin-bottom: 12px;
    line-height: 1.45;
  }

  /* ── THE CURSED STAFF VITALS & ENGINE EXIT MODAL ── */
  .soart-overlay-backdrop {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: rgba(5, 6, 11, 0.80);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
  }
  .soart-staff-card {
    position: relative;
    width: min(680px, 94vw);
    max-height: 92vh;
    overflow-y: auto;
    background: linear-gradient(165deg, rgba(30, 22, 19, 0.97), rgba(14, 11, 14, 0.98));
    border: 1.5px solid rgba(206, 82, 92, 0.48);
    box-shadow: 0 30px 90px rgba(0, 0, 0, 0.92), inset 0 0 0 1px rgba(218, 174, 88, 0.14);
    border-radius: 6px;
    padding: 26px 30px 22px;
    color: #eee2ca;
  }
  .soart-staff-seal {
    position: absolute;
    top: 14px;
    right: 16px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 1px solid rgba(224, 92, 102, 0.55);
    background: rgba(138, 26, 36, 0.72);
    color: #fbe6e8;
    font-family: Georgia, serif;
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
  }
  .soart-staff-seal:hover {
    background: rgba(182, 36, 48, 0.92);
  }
  .soart-staff-head {
    text-align: center;
    margin-bottom: 18px;
  }
  .soart-crimson-gem-icon {
    width: 24px;
    height: 32px;
    margin: 0 auto 8px;
    background: linear-gradient(155deg, #ff6b78, #dc2436 55%, #7e0c18);
    clip-path: polygon(50% 0%, 100% 42%, 50% 100%, 0% 42%);
    box-shadow: 0 0 22px rgba(236, 48, 66, 0.85);
    animation: staffGemPulse 2.4s ease-in-out infinite;
  }
  @keyframes staffGemPulse {
    0%, 100% { filter: brightness(0.95); transform: scale(1.0); }
    50% { filter: brightness(1.28); transform: scale(1.06); }
  }
  .soart-staff-kicker {
    font-size: 10.5px;
    letter-spacing: 2.8px;
    color: rgba(238, 126, 134, 0.86);
    margin-bottom: 4px;
  }
  .soart-staff-title {
    font-size: 25px;
    font-weight: normal;
    color: #f6ead4;
    margin-bottom: 4px;
  }
  .soart-staff-sub {
    font-size: 13px;
    font-style: italic;
    color: rgba(218, 200, 170, 0.74);
  }

  .soart-vitals-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 12px;
  }
  @media (max-width: 600px) {
    .soart-vitals-grid { grid-template-columns: 1fr; }
  }
  .soart-vital-tile {
    background: rgba(10, 9, 13, 0.62);
    border: 1px solid rgba(212, 166, 78, 0.24);
    border-radius: 5px;
    padding: 13px 14px 12px;
  }
  .soart-vital-label {
    font-size: 11px;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: rgba(216, 192, 146, 0.74);
    margin-bottom: 6px;
  }
  .soart-vital-value {
    font-size: 24px;
    color: #f7ebd3;
    margin-bottom: 8px;
  }
  .soart-vital-value.cool { color: #9ae6c4; }
  .soart-vital-value.warm { color: #f6c96a; }
  .soart-vital-value.hot  { color: #ff6b78; }
  .soart-vital-bar {
    width: 100%;
    height: 6px;
    background: rgba(255, 240, 210, 0.08);
    border-radius: 3px;
    overflow: hidden;
    margin-bottom: 7px;
  }
  .soart-vital-fill {
    height: 100%;
    width: 0%;
    border-radius: 3px;
    transition: width 0.45s ease;
    background: linear-gradient(90deg, #b88732, #e5be68);
  }
  .soart-vital-fill.cool { background: linear-gradient(90deg, #2d8a68, #6ad6ab); }
  .soart-vital-fill.warm { background: linear-gradient(90deg, #b57a22, #f2c35c); }
  .soart-vital-fill.hot  { background: linear-gradient(90deg, #a81e2c, #f25262); }
  .soart-vital-detail {
    font-size: 11.5px;
    color: rgba(210, 194, 166, 0.68);
    line-height: 1.35;
  }

  .soart-engine-strip {
    text-align: center;
    font-size: 12px;
    color: rgba(218, 200, 166, 0.72);
    background: rgba(255, 240, 205, 0.04);
    border: 1px solid rgba(212, 166, 78, 0.16);
    border-radius: 4px;
    padding: 7px 12px;
    margin-bottom: 14px;
  }

  .soart-staff-modes {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-bottom: 14px;
  }
  @media (max-width: 600px) {
    .soart-staff-modes { grid-template-columns: 1fr; }
  }
  .soart-staff-btn {
    font-family: Georgia, 'Times New Roman', serif;
    border-radius: 5px;
    cursor: pointer;
    transition: background 0.16s ease, border-color 0.16s ease;
  }
  .soart-staff-btn.mode {
    text-align: left;
    padding: 11px 13px;
    background: rgba(255, 242, 214, 0.04);
    border: 1px solid rgba(212, 166, 78, 0.30);
    color: #efe2c8;
  }
  .soart-staff-btn.mode:hover {
    background: rgba(255, 242, 214, 0.09);
    border-color: rgba(226, 184, 96, 0.65);
  }
  .soart-staff-btn.mode.active {
    background: rgba(48, 126, 94, 0.22);
    border-color: rgba(112, 214, 168, 0.65);
  }
  .soart-staff-btn.mode .btn-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13.5px;
    margin-bottom: 4px;
    color: #f6ead4;
  }
  .soart-staff-btn.mode .btn-title em {
    font-style: normal;
    font-size: 11px;
    padding: 2px 7px;
    border-radius: 3px;
    background: rgba(214, 168, 78, 0.18);
    color: #f0cf84;
  }
  .soart-staff-btn.mode.active .btn-title em {
    background: rgba(98, 212, 160, 0.24);
    color: #a4f0ca;
  }
  .soart-staff-btn.mode .btn-desc {
    display: block;
    font-size: 11.5px;
    color: rgba(214, 198, 170, 0.68);
    line-height: 1.38;
  }

  .soart-staff-divider {
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(214, 166, 82, 0.34), transparent);
    margin: 12px 0 14px;
  }
  .soart-staff-actions {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
  @media (max-width: 600px) {
    .soart-staff-actions { grid-template-columns: 1fr; }
  }
  .soart-staff-btn.resume,
  .soart-staff-btn.gateway,
  .soart-staff-btn.sever {
    padding: 10px 12px;
    font-size: 13px;
    text-align: center;
  }
  .soart-staff-btn.resume {
    background: rgba(255, 245, 224, 0.06);
    border: 1px solid rgba(214, 168, 78, 0.35);
    color: #efe2c8;
  }
  .soart-staff-btn.resume:hover {
    background: rgba(255, 245, 224, 0.12);
    border-color: rgba(232, 190, 102, 0.72);
  }
  .soart-staff-btn.gateway {
    background: rgba(142, 96, 32, 0.28);
    border: 1px solid rgba(214, 168, 78, 0.50);
    color: #f8e8c6;
  }
  .soart-staff-btn.gateway:hover {
    background: rgba(170, 116, 40, 0.44);
    border-color: #f0cc7c;
  }
  .soart-staff-btn.sever {
    background: linear-gradient(180deg, rgba(146, 26, 38, 0.88), rgba(96, 14, 22, 0.94));
    border: 1px solid rgba(242, 92, 104, 0.62);
    color: #ffeaec;
  }
  .soart-staff-btn.sever:hover {
    background: linear-gradient(180deg, rgba(182, 34, 48, 0.95), rgba(124, 18, 28, 0.98));
    border-color: #ff828e;
  }
  .soart-staff-foot {
    margin-top: 12px;
    text-align: center;
    font-size: 11px;
    font-style: italic;
    color: rgba(204, 188, 158, 0.55);
  }

  /* Hidden Dev Harness — ONLY mounted when ?dev=1 is requested; compact top-right so captions are NEVER covered! */
  #soart-dev-bar {
    position: fixed;
    top: 10px;
    right: 10px;
    z-index: 90;
    background: rgba(8, 12, 22, 0.82);
    border: 1px solid rgba(167, 139, 250, 0.35);
    border-radius: 10px;
    padding: 6px 8px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    color: #e2e8f0;
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    align-items: center;
    max-width: min(680px, calc(100vw - 20px));
    backdrop-filter: blur(8px);
  }
  #soart-dev-bar.collapsed > *:not(#soart-dev-toggle):not(#soart-dev-status) {
    display: none;
  }
  #soart-dev-bar button, #soart-dev-bar select {
    background: rgba(30, 41, 59, 0.9);
    color: #f1f5f9;
    border: 1px solid rgba(148, 163, 184, 0.35);
    border-radius: 5px;
    padding: 3px 6px;
    font-size: 10.5px;
    cursor: pointer;
    font-family: inherit;
  }
  #soart-dev-bar button:hover {
    border-color: #a78bfa;
    background: rgba(55, 48, 107, 0.78);
  }
  #soart-dev-status {
    color: #c4b5fd;
    padding-right: 6px;
    border-right: 1px solid rgba(148, 163, 184, 0.25);
  }
</style>
</head>
<body>
<canvas id="soart-3d"></canvas>
<canvas id="soart-stage"></canvas>
<div id="soart-veil"></div>

<!-- 1. Staged Preloader & Explicit Entry Gate (0 GPU FPS until user deliberately clicks Board!) -->
<div id="soart-loader" class="soart-gate-screen">
  <div class="soart-gate-card">
    <div class="soart-crest">&#10022;</div>
    <div class="soart-kicker">SOART &bull; THE CURSED VOYAGE</div>
    <h1 class="soart-gate-title">The Carybrl Awaits</h1>
    <p class="soart-gate-sub" id="loader-voyage-sub">Reading the persistent voyage log&hellip;</p>
    <div class="soart-progress-wrap">
      <div class="soart-progress-fill" id="loader-bar"></div>
    </div>
    <p class="soart-progress-label" id="loader-status">Preparing vessel systems (0%)</p>
    <div class="soart-gate-actions">
      <button id="loader-btn-board" class="soart-btn primary" type="button" disabled>Preparing Vessel&hellip;</button>
      <button id="loader-btn-new" class="soart-btn ghost hidden" type="button">Start From the Beginning</button>
      <button id="loader-btn-exit" class="soart-btn ghost" type="button">Return to Gateway</button>
    </div>
    <div id="loader-replay-row" class="soart-link-row hidden">
      <button id="loader-btn-replay" class="soart-link-btn" type="button">Replay Opening Dream (without resetting progress)</button>
    </div>
    <div id="loader-confirm" class="soart-confirm-box hidden">
      <p>Start a brand-new voyage from <strong>Day 0</strong> with the Opening Dream? Your current Cursed Diary &amp; unlocked Orbs will wipe clean.</p>
      <div class="soart-gate-actions">
        <button id="loader-btn-confirm-new" class="soart-btn danger" type="button">Yes, Begin From Day 0</button>
        <button id="loader-btn-cancel-new" class="soart-btn ghost" type="button">Cancel</button>
      </div>
    </div>
    <p class="soart-gate-note">
      Engine remains dormant until you board. Inside the Cabin, click the <strong>crimson-gem Cursed Staff</strong> (or press <strong>Esc</strong>) anytime to inspect live GPU, Temperature &amp; RAM or sever the engine completely.
    </p>
  </div>
</div>

<!-- 2. Manual 0-FPS Background Sail Screen (GPU Completely Idle while Story & Voyage Clock Advance!) -->
<div id="soart-bg-veil" class="soart-gate-screen hidden">
  <div class="soart-gate-card">
    <div class="soart-crest">&#9789;</div>
    <div class="soart-kicker">0 FPS BACKGROUND SAIL &bull; GPU RESTING</div>
    <h2 class="soart-gate-title">Sailing Beneath Quiet Stars</h2>
    <p class="soart-gate-sub" id="bg-sail-status">Loop 1 &bull; Day 1 / 25 &bull; The Human Sea</p>
    <p class="soart-progress-label" id="bg-sail-note">
      3D rendering is paused at 0 FPS to keep your laptop cool while the Voyage Clock, Diary entries &amp; Orbs continue quietly.
    </p>
    <div class="soart-gate-actions">
      <button id="bg-btn-wake" class="soart-btn primary" type="button">Return to Deck (Resume 3D)</button>
      <button id="bg-btn-sever" class="soart-btn danger" type="button">Sever Engine Completely</button>
      <button id="bg-btn-gateway" class="soart-btn ghost" type="button">Save &amp; Return to Gateway</button>
    </div>
  </div>
</div>

<!-- 3. Complete Hard-Shutdown Screen ("Send Dead": 0% GPU, 0% CPU, WebGL Context Released!) -->
<div id="soart-dead-screen" class="soart-gate-screen hidden">
  <div class="soart-gate-card">
    <div class="soart-crest crimson">&#10013;</div>
    <div class="soart-kicker">ENGINE SEVERED &bull; HARDWARE RELEASED</div>
    <h2 class="soart-gate-title">The Carybrl Lies Dormant</h2>
    <p class="soart-gate-sub" id="dead-saved-meta">Voyage saved cleanly &bull; GPU context released &bull; Audio halted</p>
    <p class="soart-progress-label">
      All render loops, shaders, textures, and audio streams have been completely terminated. Your progress is safely preserved.
    </p>
    <div class="soart-gate-actions">
      <button id="dead-btn-reawaken" class="soart-btn primary" type="button">Re-Awaken Voyage</button>
      <button id="dead-btn-gateway" class="soart-btn ghost" type="button">Return to Gateway</button>
    </div>
  </div>
</div>

<script>
  window.SOART_BOOT = {
    devMode: <?= $devMode ? 'true' : 'false' ?>,
    assetV: <?= json_encode($assetV) ?>,
    apiUrl: '/soart/api.php',
    gatewayUrl: '/',
    daySeconds: 288 // 4m 48s per in-world day (2.00 active hours = 25-day full loop)
  };
</script>
<script type="module" src="/soart/assets/js/engine.js?v=<?= $assetV ?>"></script>
</body>
</html>
