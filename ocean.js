/* ==========================================================================
   Ordered Bayer-Dithered Pixel Ocean (up to ABOUT) + Hanging Dragonslayer
   - True 4x4 Bayer matrix ordered dithering matching the reference aesthetic!
   - Sharp square pixels (zero anti-aliasing), crisp limited-color palette
   - Dark Mode: obsidian black -> deep cobalt -> ice blue -> white moon glints
   - Light Mode: bright sunlit Bayer-dithered coastal ocean + hanging sword
   - Light → Dark: sword detaches from Sun button, slams into sea, floods
     pitch ink-black, then switches theme to Dark Mode!
   ========================================================================== */

(() => {
  'use strict';

  const canvas = document.getElementById('oceanCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const txCanvas = document.getElementById('transitionCanvas');
  const txCtx = txCanvas ? txCanvas.getContext('2d', { alpha: true }) : null;
  const themeBtn = document.getElementById('themeToggle');

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 4x4 Bayer ordered dithering matrix (values 0..15 normalized to 0..1)
  const BAYER4 = [
    [0 / 16, 8 / 16, 2 / 16, 10 / 16],
    [12 / 16, 4 / 16, 14 / 16, 6 / 16],
    [3 / 16, 11 / 16, 1 / 16, 9 / 16],
    [15 / 16, 7 / 16, 13 / 16, 5 / 16],
  ];

  // Crisp square pixel buffer size (matches the exact crisp dot density of the reference!)
  let PX = 3;
  let W = 0;
  let H = 0;
  let offCanvas = document.createElement('canvas');
  let offCtx = offCanvas.getContext('2d');
  let imgData = null;

  let stars = [];
  let clouds = [];
  let txRunning = false;
  let time = 0;
  let lastTime = performance.now();
  let animationFrame = null;

  // Refined Wave & Sky Bayer ramps
  // Dark: deep navy -> mid navy -> crest (#8FB8E8) with one cyan accent
  const DARK_RAMP = [
    [7, 11, 24],     // 0: #070B18 sky/abyss base
    [10, 18, 40],    // 1: #0A1228 deep water
    [17, 27, 54],    // 2: #111B36 far waves
    [28, 45, 82],    // 3: #1C2D52 mid waves
    [143, 184, 232], // 4: #8FB8E8 crests
  ];

  // Light: deep water -> mid waves -> far waves -> toned-down crests (#DDF1FC)
  const LIGHT_RAMP = [
    [20, 90, 153],   // 0: #145A99 deep water
    [61, 155, 214],  // 1: #3D9BD6 mid waves
    [124, 196, 238], // 2: #7CC4EE far waves
    [169, 214, 245], // 3: #A9D6F5 sunlit sky-blue blend
    [221, 241, 252], // 4: #DDF1FC toned-down crests
  ];

  function rpx(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function getSunAnchorLogical() {
    if (!themeBtn) return { x: Math.floor(W * 0.88), y: 20 };
    const rect = themeBtn.getBoundingClientRect();
    return {
      x: (rect.left + rect.width / 2) / PX,
      y: (rect.bottom + 2) / PX,
    };
  }

  function getSunAnchorViewport() {
    if (!themeBtn) return { x: window.innerWidth * 0.88, y: 54 };
    const rect = themeBtn.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.bottom + 2,
    };
  }

  function seedScenery() {
    stars = Array.from({ length: Math.max(46, Math.floor(W / 9)) }, () => ({
      x: Math.floor(Math.random() * W),
      y: Math.floor(Math.random() * Math.max(20, Math.floor(H * 0.36))),
      phase: Math.random() * Math.PI * 2,
      bright: Math.random() > 0.78,
    }));

    // Keep clouds away from top-left corner so nothing looks like a stray white block!
    clouds = Array.from({ length: 3 }, (_, i) => ({
      x: Math.floor(W * (0.28 + i * 0.27)),
      y: 22 + Math.floor(Math.random() * Math.max(12, Math.floor(H * 0.12))),
      w: 24 + Math.floor(Math.random() * 14),
      h: 7 + Math.floor(Math.random() * 3),
      speed: 1.4 + Math.random() * 1.2,
    }));
  }

  function resize() {
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    PX = cssW < 600 ? 2.5 : 3;
    W = Math.ceil(cssW / PX);
    H = Math.ceil(cssH / PX);

    offCanvas.width = W;
    offCanvas.height = H;
    imgData = offCtx.createImageData(W, H);

    seedScenery();
  }

  /* ==========================================================================
     ORDERED BAYER-DITHERED SKY & OCEAN RENDERER
     ========================================================================== */
  function renderDitheredOcean(isDark, t) {
    if (!imgData) return;
    const data = imgData.data;
    const ramp = isDark ? DARK_RAMP : LIGHT_RAMP;
    const maxIdx = ramp.length - 1;
    const horizonY = Math.floor(H * 0.48);
    const orbX = Math.floor(W * 0.44);
    const orbY = Math.floor(H * 0.17);

    for (let y = 0; y < H; y++) {
      const bayerRow = BAYER4[y & 3];

      if (y < horizonY) {
        // Sky gradient quantized cleanly with subtle Bayer dither!
        const sy = y / Math.max(1, horizonY);
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          const b = bayerRow[x & 3] - 0.5;
          if (isDark) {
            const v = sy * 0.45 + b * 0.1;
            const c = v > 0.36 ? [17, 27, 54] : v > 0.18 ? [10, 18, 40] : [7, 11, 24];
            data[i] = c[0];
            data[i + 1] = c[1];
            data[i + 2] = c[2];
            data[i + 3] = 255;
          } else {
            // Soft sky around #A9D6F5 brightening gently toward horizon #DDF1FC
            const v = sy + b * 0.16;
            const c = v > 0.72 ? [221, 241, 252] : v > 0.35 ? [188, 224, 248] : [169, 214, 245];
            data[i] = c[0];
            data[i + 1] = c[1];
            data[i + 2] = c[2];
            data[i + 3] = 255;
          }
        }
        continue;
      }

      // Ocean depth normalized 0 (horizon) -> 1 (bottom abyss)
      const depth = (y - horizonY) / Math.max(1, H - horizonY);

      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const bayer = bayerRow[x & 3];

        // Multi-frequency organic wave interference field
        const w1 = Math.sin(x * 0.065 + t * 1.15 + depth * 6.0);
        const w2 = Math.cos(x * 0.042 - t * 0.85 + Math.sin(depth * 11.0 + x * 0.025) * 1.8);
        const w3 = Math.sin(depth * 24.0 + w1 * 1.25 + w2 * 0.9 - t * 1.4);

        // Rolling surface swell crests (sharp bright foam bands!)
        const swell = Math.max(0, w3 * 0.5 + 0.5);

        // Moonlight / Sunlight vertical reflection column tapering from horizon down!
        const dx = Math.abs(x - orbX + Math.sin(y * 0.25 + t * 1.8) * (2.5 + depth * 6));
        const colWidth = 6 + depth * 28;
        const reflect = dx < colWidth ? Math.pow(1 - dx / colWidth, 1.8) * (1 - depth * 0.55) : 0;

        // Combine depth tone + wave swell + reflection glint into intensity [0..1]
        let lum;
        if (isDark) {
          const horizonGlow = Math.pow(1 - depth, 1.85) * 0.56;
          const waveBand = Math.pow(swell, 2.1) * (0.4 * (1 - depth * 0.48));
          lum = horizonGlow + waveBand + reflect * 0.66;
          if (swell > 0.93 && depth < 0.72 && ((x + Math.floor(t * 6)) % 5 === 0)) {
            lum += 0.22;
          }
        } else {
          // Toned-down crests so waves never overpower text or buttons
          const baseLight = 0.74 - depth * 0.66;
          const waveBand = (swell - 0.38) * 0.26;
          lum = baseLight + waveBand + reflect * 0.28;
          if (swell > 0.93 && depth < 0.72) {
            lum += 0.16;
          }
        }

        // Exact 4x4 Bayer ordered dithering quantization!
        const scaled = Math.max(0, Math.min(maxIdx - 0.001, lum * maxIdx));
        const low = Math.floor(scaled);
        const frac = scaled - low;
        const idx = frac > bayer ? Math.min(maxIdx, low + 1) : low;
        const rgb = ramp[idx];

        data[i] = rgb[0];
        data[i + 1] = rgb[1];
        data[i + 2] = rgb[2];
        data[i + 3] = 255;
      }
    }

    offCtx.putImageData(imgData, 0, 0);

    // Draw stars, clouds, sun/moon onto offCtx crisply at native pixel grid!
    if (isDark) {
      for (const s of stars) {
        const inTextBand = s.x > W * 0.34 && s.x < W * 0.66 && s.y > H * 0.04 && s.y < H * 0.16;
        const a = (0.28 + 0.72 * Math.abs(Math.sin(t * 1.4 + s.phase))) * (inTextBand ? 0.18 : 1);
        offCtx.globalAlpha = a;
        rpx(offCtx, s.x, s.y, s.bright ? 2 : 1, s.bright ? 2 : 1, '#ffffff');
      }
      offCtx.globalAlpha = 1;
    } else {
      // Softly rounded, subtle coastal pixel clouds (never a harsh white block at top-left!)
      for (const cl of clouds) {
        const cx = Math.floor((cl.x + t * cl.speed) % (W + 40)) - 20;
        if (cx < W * 0.12 && cl.y < 18) continue;
        offCtx.globalAlpha = 0.72;
        rpx(offCtx, cx + 3, cl.y + cl.h - 2, cl.w - 6, 2, '#9DCBF0');
        rpx(offCtx, cx + 1, cl.y + 1, cl.w - 2, cl.h - 2, '#DDF1FC');
        rpx(offCtx, cx + 5, cl.y - 1, Math.max(6, cl.w - 12), 2, '#EFF8FE');
        rpx(offCtx, cx + 8, cl.y - 2, Math.max(4, cl.w - 18), 1, '#EFF8FE');
        offCtx.globalAlpha = 1;
      }
    }

    // Crisp pixelated crescent MOON (#FDF1C7) in Dark Mode vs warm SUN (#FFC94D) in Light Mode!
    if (isDark) {
      for (let dy = -11; dy <= 11; dy++) {
        for (let dx = -11; dx <= 11; dx++) {
          const dOuter = Math.hypot(dx, dy);
          const dInner = Math.hypot(dx - 3.6, dy + 2.4);
          if (dOuter <= 7.2 && dInner > 5.8) {
            offCtx.fillStyle = dOuter > 6.2 ? '#d7cc9f' : '#FDF1C7';
            offCtx.fillRect(orbX + dx, orbY + dy, 1, 1);
          } else if (dOuter <= 10.6 && dInner > 5.4) {
            const halo = Math.max(0, 1 - (dOuter - 7.2) / 3.4);
            if (halo * 0.4 > BAYER4[(orbY + dy) & 3][(orbX + dx) & 3]) {
              offCtx.fillStyle = '#2d456e';
              offCtx.fillRect(orbX + dx, orbY + dy, 1, 1);
            }
          }
        }
      }
    } else {
      const sunCore = '#FFC94D';
      const sunRim = '#F4A62A';
      for (let dy = -9; dy <= 9; dy++) {
        for (let dx = -9; dx <= 9; dx++) {
          const dist = Math.hypot(dx, dy);
          if (dist <= 5.4) {
            offCtx.fillStyle = sunCore;
            offCtx.fillRect(orbX + dx, orbY + dy, 1, 1);
          } else if (dist <= 6.3) {
            offCtx.fillStyle = sunRim;
            offCtx.fillRect(orbX + dx, orbY + dy, 1, 1);
          } else if (dist <= 9.6) {
            const halo = 1 - (dist - 6.3) / 3.3;
            if (halo * 0.58 > BAYER4[(orbY + dy) & 3][(orbX + dx) & 3]) {
              offCtx.fillStyle = '#FFE08A';
              offCtx.fillRect(orbX + dx, orbY + dy, 1, 1);
            }
          }
        }
      }
    }

    // Softened horizon divider line matching each mode's crest palette
    offCtx.fillStyle = isDark ? '#8FB8E8' : '#DDF1FC';
    offCtx.fillRect(0, horizonY, W, 1);

    // LIGHT MODE: Dragonslayer hangs dead-still right below the Sun toggle button
    // Tinted blue-grey (#47708F) so it harmonizes smoothly with the coastal palette!
    if (!isDark && !txRunning) {
      const anchor = getSunAnchorLogical();
      rpx(offCtx, anchor.x, anchor.y - 1, 1, 5, '#2b4a62');
      rpx(offCtx, anchor.x - 1, anchor.y + 3, 2, 2, '#47708F');
      drawDragonslayer(offCtx, anchor.x, anchor.y + 4, 0.48, t, false, 0, true);
    }

    // Blit crisp low-res pixel canvas stretched to full screen with zero smoothing!
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.drawImage(offCanvas, 0, 0, window.innerWidth, window.innerHeight);
  }

  /* ==========================================================================
     PIXEL-ART DRAGONSLAYER GREATSWORD
     ========================================================================== */
  function drawDragonslayer(c, cx, topY, scale, t, falling, swayRad, lightTint) {
    c.save();
    c.translate(Math.round(cx), Math.round(topY));
    if (swayRad) c.rotate(swayRad);
    c.scale(scale, scale);

    const p = (x, y, w, h, col) => rpx(c, x, y, w, h, col);

    // Harmonized blue-grey (#47708F) steel palette for Light Mode vs deep slate for drop transition
    const ink = lightTint ? '#264359' : '#070B18';
    const slab = lightTint ? '#47708F' : '#111B36';
    const mid = lightTint ? '#5f87a6' : '#263a5c';
    const hi = lightTint ? '#99bcd4' : '#8FB8E8';
    const edgeHi = lightTint ? '#DDF1FC' : '#cbd5e1';
    const cloth1 = lightTint ? '#355873' : '#111B36';
    const cloth2 = lightTint ? '#47708F' : '#1C2D52';
    const cloth3 = lightTint ? '#6e94b0' : '#3a5480';

    // Tattered flowing ribbon cloth
    const wave = falling ? 0 : Math.sin(t * 3.1) * 1.5;
    const wave2 = falling ? 0 : Math.cos(t * 2.5) * 1.2;
    if (falling) {
      p(2, -16, 4, 19, ink);
      p(3, -15, 2, 16, mid);
      p(6, -12, 3, 14, cloth2);
      p(-4, -10, 2, 12, ink);
    } else {
      const rw = Math.round(wave);
      const rw2 = Math.round(wave2);
      p(3, 5, 6, 3, cloth1);
      p(8, 6 + rw * 0.3, 8, 3, cloth2);
      p(15, 7 + rw * 0.6, 8, 2, cloth3);
      p(22, 8 + rw, 6, 2, hi);
      p(4, 7, 5, 3, ink);
      p(9, 9 + rw2 * 0.4, 7, 3, cloth1);
      p(15, 11 + rw2 * 0.7, 7, 2, cloth2);
      p(3, 8, 4, 4, cloth1);
      p(6, 11 + rw * 0.4, 6, 3, cloth2);
      p(10, 7 + rw * 0.3, 4, 1, hi);
    }

    // Flat octagonal pommel
    p(-4, 0, 8, 5, ink);
    p(-3, 0, 6, 4, mid);
    p(-2, 1, 4, 2, edgeHi);
    p(-3, 4, 6, 1, slab);

    // Wrapped hilt
    p(-3, 5, 6, 22, ink);
    for (let y = 5; y < 27; y += 2) {
      p(-2, y, 4, 1, y % 4 === 1 ? hi : mid);
      p(-2, y + 1, 4, 1, slab);
    }
    p(-1, 6, 1, 20, edgeHi);

    // Guard shoulder
    p(-12, 26, 24, 3, ink);
    p(-11, 27, 22, 2, hi);
    p(-10, 27, 20, 1, edgeHi);

    // Broad blue-grey slab blade with beveled edges
    const bladeLen = 68;
    for (let r = 0; r < bladeLen; r++) {
      const taper = Math.floor(r / 34);
      const halfW = 12 - taper;
      const y = 29 + r;
      p(-halfW, y, 1, 1, ink);
      p(halfW - 1, y, 1, 1, ink);

      const nickL = r === 14 || r === 39 || r === 56;
      const nickR = r === 22 || r === 47;
      p(-halfW + 1, y, 3, 1, nickL ? ink : r % 5 === 0 ? mid : hi);
      p(-halfW + 1, y, 1, 1, nickL ? ink : edgeHi);
      p(halfW - 4, y, 3, 1, nickR ? ink : r % 6 === 0 ? slab : mid);
      p(halfW - 2, y, 1, 1, nickR ? ink : hi);

      p(-halfW + 4, y, 1, 1, ink);
      p(halfW - 5, y, 1, 1, ink);
      p(-halfW + 5, y, halfW * 2 - 9, 1, slab);

      if (r >= 10 && r <= 24) p(-halfW + 4 + (r - 10), y, 2, 1, mid);
      if (r >= 32 && r <= 44) p(halfW - 6 - (r - 32), y, 2, 1, cloth3);
      if (r >= 50 && r <= 60) p(-halfW + 5 + (r - 50), y, 1, 1, hi);
    }

    // Iron collar with U-ring bracket
    p(-5, 29, 10, 4, mid);
    p(-3, 33, 6, 2, slab);
    p(-2, 29, 4, 5, ink);
    p(-1, 30, 2, 3, edgeHi);

    // Heavy diamond / spear tip
    for (let tRow = 0; tRow < 16; tRow++) {
      const halfW = Math.max(1, Math.round(10 * (1 - tRow / 15)));
      const y = 29 + bladeLen + tRow;
      p(-halfW, y, halfW * 2, 1, ink);
      if (halfW > 2) {
        p(-halfW + 1, y, halfW - 1, 1, hi);
        p(0, y, halfW - 1, 1, mid);
        if (halfW > 4) p(-halfW + 4, y, (halfW - 4) * 2, 1, slab);
      }
    }

    c.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    time += dt;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    renderDitheredOcean(isDark, time);
    animationFrame = document.hidden ? null : requestAnimationFrame(loop);
  }

  /* ==========================================================================
     BRAND OF SACRIFICE (Berserk) — crisp uniform vector emblem!
     Drawn at full opacity onto a small reusable offscreen canvas so zero
     overlapping stroke artifacts appear when fading/zooming.
     ========================================================================== */
  const brandOff = document.createElement('canvas');
  brandOff.width = 512;
  brandOff.height = 512;
  const brandOffCtx = brandOff.getContext('2d');

  (function buildBrandSprite() {
    const c = brandOffCtx;
    c.clearRect(0, 0, 512, 512);
    c.save();
    c.translate(256, 256);
    c.scale(210, 210);
    c.lineCap = 'butt';
    c.lineJoin = 'miter';
    c.miterLimit = 10;
    c.strokeStyle = '#ef4444';
    c.fillStyle = '#ef4444';

    // Central vertical shaft
    c.lineWidth = 0.092;
    c.beginPath();
    c.moveTo(0, -0.82);
    c.lineTo(0, 0.94);
    c.stroke();

    // Clean crisp 3-pronged crown tip (center spire + angled horns)
    c.beginPath();
    c.moveTo(0, -1.04);
    c.lineTo(0.036, -0.81);
    c.lineTo(-0.036, -0.81);
    c.closePath();
    c.fill();

    c.beginPath();
    c.moveTo(-0.03, -0.78);
    c.lineTo(-0.115, -0.94);
    c.lineTo(-0.04, -0.83);
    c.closePath();
    c.fill();

    c.beginPath();
    c.moveTo(0.03, -0.78);
    c.lineTo(0.115, -0.94);
    c.lineTo(0.04, -0.83);
    c.closePath();
    c.fill();

    // Lower diamond
    c.lineWidth = 0.094;
    c.beginPath();
    c.moveTo(0, 0.02);
    c.lineTo(-0.56, 0.46);
    c.lineTo(0, 0.95);
    c.lineTo(0.56, 0.46);
    c.closePath();
    c.stroke();

    // Upper angular wings (sharp inward tips matching the uploaded image!)
    c.lineWidth = 0.092;
    c.beginPath();
    c.moveTo(0, 0.02);
    c.lineTo(-0.55, -0.46);
    c.lineTo(-0.33, -0.88);
    c.stroke();

    c.beginPath();
    c.moveTo(-0.295, -0.93);
    c.lineTo(-0.385, -0.78);
    c.lineTo(-0.295, -0.82);
    c.closePath();
    c.fill();

    c.beginPath();
    c.moveTo(0, 0.02);
    c.lineTo(0.55, -0.46);
    c.lineTo(0.33, -0.88);
    c.stroke();

    c.beginPath();
    c.moveTo(0.295, -0.93);
    c.lineTo(0.385, -0.78);
    c.lineTo(0.295, -0.82);
    c.closePath();
    c.fill();

    c.restore();
  })();

  function drawBrandOfSacrifice(c, cx, cy, size, glowAlpha) {
    const drawDim = size * 2.4;
    c.save();
    if (glowAlpha > 0) {
      c.shadowColor = `rgba(220, 38, 38, ${glowAlpha})`;
      c.shadowBlur = Math.min(54, Math.max(14, size * 0.25));
    }
    c.imageSmoothingEnabled = true;
    c.drawImage(brandOff, cx - drawDim / 2, cy - drawDim / 2, drawDim, drawDim);
    c.restore();
  }

  /* ==========================================================================
     LIGHT → DARK:
     1) Hanging Dragonslayer detaches from Sun button & plummets into the sea
     2) On impact: screen shake, ink splash, ocean floods pitch obsidian black
     3) The Brand of Sacrifice ignites in the center, ZOOMS IN right through
        the screen as darkness swallows the page, and theme switches to Dark!
     ========================================================================== */
  window.__runSwordDropTransition = function (targetTheme, syncIcon) {
    if (txRunning || !txCanvas || !txCtx || prefersReduced) {
      document.documentElement.setAttribute('data-theme', targetTheme);
      localStorage.setItem('yasvanth-theme', targetTheme);
      if (syncIcon) syncIcon();
      return;
    }

    txRunning = true;
    if (themeBtn) themeBtn.disabled = true;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    txCanvas.width = Math.floor(vw * dpr);
    txCanvas.height = Math.floor(vh * dpr);
    txCanvas.classList.add('active');

    const startAnchor = getSunAnchorViewport();
    const startX = startAnchor.x;
    const startTopY = startAnchor.y + 10;
    const startScale = 0.48 * PX;

    const impactX = Math.max(vw * 0.5, Math.min(vw * 0.82, startX));
    const targetScale = vw < 600 ? 2.5 : 3.1;
    const horizonY = vh * 0.48;
    const impactY = vh * 0.76;
    const endTopY = impactY - 113 * targetScale * 0.72;

    const inkDrops = [];
    let impacted = false;
    let themeSwitched = false;
    const duration = 2450;
    const t0 = performance.now();

    function drawTx(now) {
      const p = Math.min(1, (now - t0) / duration);
      const tSec = (now - t0) / 1000;

      txCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      txCtx.clearRect(0, 0, vw, vh);
      txCtx.imageSmoothingEnabled = false;

      let curX = startX;
      let curY = startTopY;
      let curScale = startScale;
      let isFalling = false;

      // Phase 1 (0 → 0.28): Sword drops straight down from the Sun button!
      if (p < 0.28) {
        isFalling = true;
        const k = p / 0.28;
        const accel = k * k * k;
        curX = startX + (impactX - startX) * Math.min(1, k * 1.1);
        curY = startTopY + (endTopY - startTopY) * accel;
        curScale = startScale + (targetScale - startScale) * Math.min(1, k * 1.25);

        txCtx.fillStyle = `rgba(240, 249, 255, ${0.55 * k})`;
        for (let i = 0; i < 6; i++) {
          const sx = curX + (i % 2 === 0 ? -1 : 1) * (18 + i * 11);
          const sy = curY - 40 - ((tSec * 950 + i * 95) % 180);
          txCtx.fillRect(Math.round(sx), Math.round(sy), 3, 46);
        }
      } else {
        curX = impactX;
        curY = endTopY;
        curScale = targetScale;

        if (!impacted) {
          impacted = true;
          document.body.classList.remove('screen-shake');
          void document.body.offsetWidth;
          document.body.classList.add('screen-shake');
          setTimeout(() => document.body.classList.remove('screen-shake'), 320);

          for (let i = 0; i < 46; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            inkDrops.push({
              x: impactX + (Math.random() - 0.5) * 44,
              y: impactY - 10,
              vx: side * (80 + Math.random() * 360),
              vy: -(220 + Math.random() * 440),
              g: 1050,
              size: Math.random() > 0.45 ? 9 : 6,
              dark: Math.random() > 0.28,
            });
          }
        }

        // Phase 2 (0.28 → 0.52): Ocean floods obsidian black outward from impact!
        const spreadK = Math.min(1, (p - 0.28) / 0.24);
        const easedSpread = 1 - Math.pow(1 - spreadK, 3);
        const floodW = vw * (0.14 + easedSpread * 2.1);
        const floodTop = horizonY - easedSpread * 18;

        if (!themeSwitched) {
          txCtx.fillStyle = '#070B18';
          txCtx.fillRect(Math.round(impactX - floodW / 2), Math.round(floodTop), Math.round(floodW), vh - floodTop);
          txCtx.fillStyle = '#8FB8E8';
          txCtx.fillRect(Math.round(impactX - floodW / 2), Math.round(floodTop), Math.round(floodW), 3);
          txCtx.fillStyle = `rgba(7, 11, 24, ${Math.min(0.95, spreadK * 1.15)})`;
          txCtx.fillRect(0, 0, vw, Math.round(floodTop));
        }

        // Phase 3 (0.42 → 0.78): Brand of Sacrifice IGNITES & ZOOMS IN RIGHT THROUGH THE SCREEN!
        if (p >= 0.42 && p < 0.80) {
          const zk = (p - 0.42) / 0.38;
          // Pure dark canvas backdrop once flood fills in
          if (!themeSwitched) {
            txCtx.fillStyle = `rgba(2, 4, 8, ${Math.min(1, zk * 2.6)})`;
            txCtx.fillRect(0, 0, vw, vh);
          }

          // Dramatic zoom-in: appears crisp in center, holds briefly, then plunges RIGHT AT THE CAMERA!
          const baseBrandSize = Math.min(vw, vh) * 0.22;
          let brandSize;
          if (zk < 0.36) {
            // Fast dramatic materialize to full emblem size
            const m = zk / 0.36;
            const easeOut = 1 - Math.pow(1 - m, 3);
            brandSize = baseBrandSize * (0.35 + easeOut * 0.78);
          } else {
            // Massive accelerating zoom-in directly through the screen!
            const z = (zk - 0.36) / 0.64;
            brandSize = baseBrandSize * (1.13 + Math.pow(z, 2.8) * 14.5);
          }

          // Crimson eclipse radial glow pulsing behind the Brand!
          const glowOpacity = Math.min(0.55, Math.sin(Math.min(1, zk * 1.1) * Math.PI) * 0.65);
          const halo = txCtx.createRadialGradient(vw / 2, vh / 2, 6, vw / 2, vh / 2, Math.max(vw, vh) * 0.55);
          halo.addColorStop(0, `rgba(220, 38, 38, ${glowOpacity})`);
          halo.addColorStop(0.5, `rgba(127, 29, 29, ${glowOpacity * 0.4})`);
          halo.addColorStop(1, 'rgba(2, 4, 8, 0)');
          txCtx.fillStyle = halo;
          txCtx.fillRect(0, 0, vw, vh);

          // Draw crisp uniform glowing Brand of Sacrifice centered!
          const brandAlpha = zk > 0.76 ? Math.max(0, 1 - (zk - 0.76) / 0.24) : Math.min(1, zk * 3.8);
          txCtx.globalAlpha = brandAlpha;
          drawBrandOfSacrifice(txCtx, vw / 2, vh / 2, brandSize, 0.95);
          txCtx.globalAlpha = 1;
        }

        // Flip to DARK THEME right at the climax of the Brand zoom-in!
        if (p >= 0.72 && !themeSwitched) {
          themeSwitched = true;
          document.documentElement.setAttribute('data-theme', targetTheme);
          localStorage.setItem('yasvanth-theme', targetTheme);
          if (syncIcon) syncIcon();
        }

        // Phase 4 (0.72 → 1.0): Smooth fade away revealing the dark Bayer-dithered ocean & glowing whale!
        if (themeSwitched) {
          const fade = Math.max(0, 1 - (p - 0.72) / 0.28);
          txCtx.globalAlpha = fade;
          txCtx.fillStyle = '#070B18';
          txCtx.fillRect(0, 0, vw, vh);
          txCtx.globalAlpha = 1;
        }
      }

      // Draw falling Dragonslayer sinking straight down beneath the black waves forever!
      if (p < 0.6) {
        let sinkY = curY;
        if (p >= 0.28) {
          const sinkK = (p - 0.28) / 0.32;
          // Heavy iron keeps sinking deep down beneath the dark ocean into the abyss!
          sinkY = endTopY + Math.pow(sinkK, 1.35) * (vh * 0.68);
          txCtx.globalAlpha = Math.max(0, 1 - Math.pow(sinkK, 1.6));
        }
        drawDragonslayer(txCtx, curX, sinkY, curScale, tSec, isFalling, 0);
        txCtx.globalAlpha = 1;
      }

      for (const d of inkDrops) {
        d.vy += d.g * 0.016;
        d.x += d.vx * 0.016;
        d.y += d.vy * 0.016;
        if (d.y < vh + 30 && p < 0.62) {
          txCtx.fillStyle = d.dark ? '#000000' : '#ffffff';
          txCtx.fillRect(Math.round(d.x), Math.round(d.y), d.size, d.size);
        }
      }

      if (p < 1) {
        requestAnimationFrame(drawTx);
      } else {
        txCanvas.classList.remove('active');
        txCtx.clearRect(0, 0, txCanvas.width, txCanvas.height);
        txRunning = false;
        if (themeBtn) themeBtn.disabled = false;
      }
    }

    requestAnimationFrame(drawTx);
  };

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
      animationFrame = null;
    } else if (!prefersReduced && animationFrame === null) {
      lastTime = performance.now();
      animationFrame = requestAnimationFrame(loop);
    }
  });
  resize();
  renderDitheredOcean(document.documentElement.getAttribute('data-theme') === 'dark', 0);

  if (!prefersReduced && !document.hidden) animationFrame = requestAnimationFrame(loop);
})();
