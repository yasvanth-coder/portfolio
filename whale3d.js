/* ==========================================================================
   3D Interactive Humpback Whale — Real-Time Bayer-Dithered Pixel Art!
   Renders the true 3D lofted humpback whale into a crisp low-res buffer,
   then runs EXACT 4x4 Bayer ordered dithering over its 3D shaded luminance
   so it matches the uploaded retro electric-blue dot-grid aesthetic!
   - Interactive: follows cursor in 3D, click to pump crisp pixel water spout
   - Dark Mode: glowing icy-blue & white Bayer dither dots across dark sea!
   - Dark → Light: whale rises, pumps towering pixel water geyser, screen
     turns pure WHITE for 0.5s, and switches to Light Mode!
   ========================================================================== */

(() => {
  'use strict';

  const canvas = document.getElementById('whaleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const whiteFlash = document.getElementById('whiteFlash');
  const themeBtn = document.getElementById('themeToggle');
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 4x4 Bayer ordered dithering matrix
  const BAYER4 = [
    [0 / 16, 8 / 16, 2 / 16, 10 / 16],
    [12 / 16, 4 / 16, 14 / 16, 6 / 16],
    [3 / 16, 11 / 16, 1 / 16, 9 / 16],
    [15 / 16, 7 / 16, 13 / 16, 5 / 16],
  ];

  // Deep navy + single cyan accent Bayer ramp for Dark Mode whale
  const DARK_WHALE_RAMP = [
    [10, 18, 40],    // 0: #0A1228 deep water shadow
    [28, 45, 82],    // 1: #1C2D52 mid navy
    [36, 118, 178],  // 2: crisp ocean cyan-blue
    [56, 189, 248],  // 3: single cyan accent glow!
    [214, 240, 255], // 4: bright icy specular crest
  ];

  const LIGHT_WHALE_RAMP = [
    [20, 90, 153],   // 0: #145A99 deep water
    [38, 116, 176],  // 1: mid oceanic blue
    [61, 155, 214],  // 2: #3D9BD6 mid waves
    [124, 196, 238], // 3: #7CC4EE sunlit blue
    [221, 241, 252], // 4: #DDF1FC soft crest highlight
  ];

  // Match oceanCanvas pixel scale!
  let PX = 3;
  let W = 0; // low-res logical pixel width
  let H = 0; // low-res logical pixel height
  let cssW = window.innerWidth;
  let cssH = window.innerHeight;

  const offCanvas = document.createElement('canvas');
  const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });

  const whale = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    vx: 0,
    vy: 0,
    yaw: 0.14,
    pitch: 0,
    roll: 0.22,
    dir: 1,
    scale: 1,
    cursorActive: false,
    cursorX: 0,
    cursorY: 0,
    transitioning: false,
  };

  let particles = [];
  let ripples = [];
  let lastBlow = { x: 0, y: 0 };
  let animationFrame = null;

  function resize() {
    cssW = window.innerWidth;
    cssH = window.innerHeight;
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
    offCtx.imageSmoothingEnabled = false;

    whale.scale = (cssW < 600 ? 0.65 : cssW < 1000 ? 0.85 : 1.05) / PX;
    if (whale.x === 0) {
      whale.x = W * 0.44;
      whale.y = H * 0.77;
    }
  }

  function bodyProfile(u) {
    let rY, rZ;
    if (u < 0.22) {
      const k = u / 0.22;
      rY = 4 + Math.sin(k * Math.PI * 0.5) * 20;
      rZ = 6 + Math.sin(k * Math.PI * 0.5) * 20;
    } else if (u < 0.52) {
      const k = (u - 0.22) / 0.3;
      rY = 24 + Math.sin(k * Math.PI) * 3.8;
      rZ = 26 - k * 2;
    } else if (u < 0.78) {
      const k = (u - 0.52) / 0.26;
      rY = 24 * (1 - k * 0.66);
      rZ = 24 * (1 - k * 0.74);
    } else {
      const k = (u - 0.78) / 0.22;
      rY = 8 * (1 - k * 0.68);
      rZ = 6.2 * (1 - k * 0.62);
    }
    return { rY, rZ };
  }

  function project3D(px, py, pz, cx, cy, yaw, pitch, roll, scale) {
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const y1 = py * cr - pz * sr;
    const z1 = py * sr + pz * cr;
    const x1 = px;

    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x2 = x1 * cp - y1 * sp;
    const y2 = x1 * sp + y1 * cp;
    const z2 = z1;

    const cyw = Math.cos(yaw), syw = Math.sin(yaw);
    const x3 = x2 * cyw + z2 * syw;
    const z3 = -x2 * syw + z2 * cyw;
    const y3 = y2;

    const fov = 560;
    const persp = fov / (fov + z3 * scale * PX);
    return {
      x: cx + x3 * scale * persp,
      y: cy + y3 * scale * persp,
      z: z3,
    };
  }

  // Render smooth shaded 3D whale into offCanvas, then run exact 4x4 Bayer dithering!
  function renderDitheredWhale(t, isDark) {
    offCtx.clearRect(0, 0, W, H);

    const segs = 22;
    const radial = 14;
    const length = 228;
    const cx = whale.x;
    const cy = whale.y;
    const sc = whale.scale;
    const yaw = whale.yaw;
    const pitch = whale.pitch;
    const roll = whale.roll;

    const spine = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = (0.5 - u) * length;
      const amp = Math.pow(u, 1.55) * 19;
      const waveY = Math.sin(t * 2.5 - u * 4.4) * amp;
      const waveZ = Math.cos(t * 1.15 - u * 2.2) * (Math.pow(u, 1.8) * 6);
      const hump = Math.exp(-Math.pow((u - 0.63) / 0.065, 2)) * -5.8;
      spine.push({ u, x, y: waveY + hump, z: waveZ, ...bodyProfile(u) });
    }

    const faces = [];

    for (let i = 0; i < segs; i++) {
      const s0 = spine[i];
      const s1 = spine[i + 1];
      for (let j = 0; j < radial; j++) {
        const a0 = (j / radial) * Math.PI * 2;
        const a1 = ((j + 1) / radial) * Math.PI * 2;
        const pts = [
          project3D(s0.x, s0.y + Math.sin(a0) * s0.rY, s0.z + Math.cos(a0) * s0.rZ, cx, cy, yaw, pitch, roll, sc),
          project3D(s0.x, s0.y + Math.sin(a1) * s0.rY, s0.z + Math.cos(a1) * s0.rZ, cx, cy, yaw, pitch, roll, sc),
          project3D(s1.x, s1.y + Math.sin(a1) * s1.rY, s1.z + Math.cos(a1) * s1.rZ, cx, cy, yaw, pitch, roll, sc),
          project3D(s1.x, s1.y + Math.sin(a0) * s1.rY, s1.z + Math.cos(a0) * s1.rZ, cx, cy, yaw, pitch, roll, sc),
        ];

        const avgZ = (pts[0].z + pts[1].z + pts[2].z + pts[3].z) * 0.25;
        const midA = (a0 + a1) * 0.5;
        const ny = Math.sin(midA);
        const nz = Math.cos(midA);
        const uMid = (s0.u + s1.u) * 0.5;

        // Luminance [0..1] for Bayer dithering!
        let lum = Math.max(0.05, Math.min(1, -ny * 0.72 + 0.42 + (nz > 0 ? 0.16 : -0.14)));
        const isBelly = ny > 0.28 && uMid < 0.72;
        const isPleat = isBelly && uMid > 0.08 && uMid < 0.44 && j % 2 === 0;
        if (isBelly) lum = Math.min(1, lum + 0.22);
        if (isPleat) lum = isDark ? 0.94 : 0.85;
        // Specular sunlight highlight stripe along the dorsal arch!
        if (ny < -0.58 && uMid > 0.12 && uMid < 0.62) {
          lum = Math.min(1, lum + 0.24);
        }
        if (isDark) {
          lum = Math.min(1, lum * 1.15); // luminous glowing dark-mode whale!
        }

        const gVal = Math.round(lum * 255);
        faces.push({ pts, z: avgZ, fill: `rgb(${gVal},${gVal},${gVal})` });
      }
    }

    // Long curved humpback pectoral flippers
    const sFin = spine[6];
    [-1, 1].forEach((side) => {
      const flap = Math.sin(t * 2.1 + side * 0.4) * 0.14;
      const finVerts = [
        [sFin.x + 12, sFin.y + 8, sFin.z + side * 21],
        [sFin.x - 8, sFin.y + 10, sFin.z + side * 22],
        [sFin.x - 28, sFin.y + 24 + flap * 42, sFin.z + side * 58],
        [sFin.x - 45, sFin.y + 35 + flap * 68, sFin.z + side * 88],
        [sFin.x - 32, sFin.y + 32 + flap * 60, sFin.z + side * 84],
        [sFin.x - 14, sFin.y + 22 + flap * 34, sFin.z + side * 54],
      ];
      const pts = finVerts.map(([vx, vy, vz]) => project3D(vx, vy, vz, cx, cy, yaw, pitch, roll, sc));
      const avgZ = pts.reduce((a, b) => a + b.z, 0) / pts.length;
      const gv = isDark ? 218 : 195;
      faces.push({ pts, z: avgZ, fill: `rgb(${gv},${gv},${gv})` });
    });

    // Wide forked tail flukes
    const sTail = spine[segs];
    [-1, 1].forEach((side) => {
      const flukeVerts = [
        [sTail.x + 6, sTail.y, sTail.z],
        [sTail.x - 8, sTail.y + 2, sTail.z + side * 19],
        [sTail.x - 29, sTail.y - 3, sTail.z + side * 46],
        [sTail.x - 16, sTail.y + 1, sTail.z + side * 14],
        [sTail.x - 11, sTail.y, sTail.z],
      ];
      const pts = flukeVerts.map(([vx, vy, vz]) => project3D(vx, vy, vz, cx, cy, yaw, pitch, roll, sc));
      const avgZ = pts.reduce((a, b) => a + b.z, 0) / pts.length;
      const gv = isDark ? 205 : 148;
      faces.push({ pts, z: avgZ, fill: `rgb(${gv},${gv},${gv})` });
    });

    faces.sort((a, b) => b.z - a.z);

    // Draw grayscale 3D luminance mask onto offCanvas
    for (const f of faces) {
      offCtx.beginPath();
      offCtx.moveTo(f.pts[0].x, f.pts[0].y);
      for (let k = 1; k < f.pts.length; k++) offCtx.lineTo(f.pts[k].x, f.pts[k].y);
      offCtx.closePath();
      offCtx.fillStyle = f.fill;
      offCtx.fill();
    }

    // Apply REAL 4x4 Bayer ordered dithering ONLY to the bounding box of the whale (blazingly fast!)
    const pad = Math.ceil(115 * sc) + 22;
    const minX = Math.max(0, Math.floor(cx - pad));
    const maxX = Math.min(W, Math.ceil(cx + pad));
    const minY = Math.max(0, Math.floor(cy - pad * 0.72));
    const maxY = Math.min(H, Math.ceil(cy + pad * 0.72));
    const bw = maxX - minX;
    const bh = maxY - minY;

    if (bw > 0 && bh > 0) {
      const box = offCtx.getImageData(minX, minY, bw, bh);
      const d = box.data;
      const ramp = isDark ? DARK_WHALE_RAMP : LIGHT_WHALE_RAMP;
      const maxIdx = ramp.length - 1;

      for (let y = 0; y < bh; y++) {
        const wy = minY + y;
        const bRow = BAYER4[wy & 3];
        for (let x = 0; x < bw; x++) {
          const i = (y * bw + x) * 4;
          const a = d[i + 3];
          if (a < 100) {
            d[i + 3] = 0;
            continue;
          }
          const lum = d[i] / 255;
          const scaled = Math.max(0, Math.min(maxIdx - 0.001, lum * maxIdx));
          const low = Math.floor(scaled);
          const frac = scaled - low;
          const idx = frac > bRow[(minX + x) & 3] ? Math.min(maxIdx, low + 1) : low;
          const rgb = ramp[idx];
          d[i] = rgb[0];
          d[i + 1] = rgb[1];
          d[i + 2] = rgb[2];
          d[i + 3] = 255;
        }
      }
      offCtx.putImageData(box, minX, minY);
    }

    // Crisp pixel eye dot
    const sHead = spine[3];
    const eyePt = project3D(sHead.x + 8, sHead.y + 3, sHead.z + 19, cx, cy, yaw, pitch, roll, sc);
    offCtx.fillStyle = isDark ? '#ffffff' : '#020408';
    offCtx.fillRect(Math.round(eyePt.x), Math.round(eyePt.y), 2, 2);

    // Subtle crisp pixel water ripples (logical grid)
    for (const rp of ripples) {
      const r = Math.round(rp.r);
      const alpha = 1 - rp.r / rp.maxR;
      offCtx.globalAlpha = Math.max(0, alpha * 0.85);
      offCtx.fillStyle = isDark ? '#38bdf8' : '#DDF1FC';
      for (let a = 0; a < Math.PI * 2; a += 0.25) {
        offCtx.fillRect(Math.round(rp.x + Math.cos(a) * r), Math.round(rp.y + Math.sin(a) * r * 0.16), 1, 1);
      }
    }
    offCtx.globalAlpha = 1;

    // Crisp pixel spout & glowing bio-bubbles!
    for (const pt of particles) {
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      offCtx.globalAlpha = alpha;
      offCtx.fillStyle = pt.kind === 'spout' ? '#DDF1FC' : isDark ? '#38bdf8' : '#DDF1FC';
      offCtx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    offCtx.globalAlpha = 1;

    // Blit crisp low-res Bayer-dithered whale buffer onto full-resolution screen!
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.save();
    if (isDark) {
      // Soft single-cyan accent glow behind the Bayer-dithered navy whale!
      ctx.shadowColor = 'rgba(56, 189, 248, 0.58)';
      ctx.shadowBlur = 18;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(offCanvas, 0, 0, cssW, cssH);
    ctx.restore();

    const sBlow = spine[2];
    return project3D(sBlow.x + 4, sBlow.y - sBlow.rY * 0.9, sBlow.z, cx, cy, yaw, pitch, roll, sc);
  }

  function spawnWaterSpout(x, y, power = 1, count = 28) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 6,
        y,
        vx: (Math.random() - 0.5) * 34 * power,
        vy: -(75 + Math.random() * 95) * power,
        g: 175,
        size: Math.random() > 0.55 ? 2 : 1,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.5,
        kind: 'spout',
      });
    }
    ripples.push({ x, y: Math.max(H * 0.65, y + 6), r: 4, maxR: 48 * power });
  }

  function spawnBio(x, y) {
    particles.push({
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 8,
      vx: -whale.dir * (4 + Math.random() * 6),
      vy: -(5 + Math.random() * 6),
      g: -2,
      size: Math.random() > 0.72 ? 2 : 1,
      life: 0,
      maxLife: 1.0 + Math.random() * 0.8,
      kind: 'bio',
    });
  }

  let time = 0;
  let lastTime = performance.now();
  let bioTimer = 0;

  function update(dt) {
    if (!whale.transitioning) {
      if (whale.cursorActive) {
        whale.targetX = Math.max(40, Math.min(W - 40, whale.cursorX));
        whale.targetY = Math.max(H * 0.62, Math.min(H * 0.86, whale.cursorY));
      } else {
        whale.targetX = W * 0.5 + Math.sin(time * 0.28) * Math.min(W * 0.3, 100);
        whale.targetY = H * 0.78 + Math.sin(time * 0.56) * 8;
      }

      const dx = whale.targetX - whale.x;
      const dy = whale.targetY - whale.y;
      whale.vx += (dx * 0.7 - whale.vx) * Math.min(1, dt * 2.4);
      whale.vy += (dy * 1.1 - whale.vy) * Math.min(1, dt * 2.4);
      whale.x += whale.vx * dt;
      whale.y += whale.vy * dt;

      if (Math.abs(whale.vx) > 2) whale.dir = whale.vx > 0 ? 1 : -1;

      const targetYaw = whale.dir > 0 ? 0.14 : Math.PI - 0.14;
      whale.yaw += (targetYaw - whale.yaw) * Math.min(1, dt * 3.2);
      const targetPitch = Math.max(-0.24, Math.min(0.24, (whale.vy / 80) * whale.dir));
      whale.pitch += (targetPitch - whale.pitch) * Math.min(1, dt * 3.5);
      whale.roll = 0.22 + Math.sin(time * 0.9) * 0.08;
    }

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    bioTimer -= dt;
    if (bioTimer <= 0) {
      spawnBio(whale.x - whale.dir * 20, whale.y + 3);
      bioTimer = isDark ? 0.16 : 0.34;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.g * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 38 * dt;
      if (rp.r >= rp.maxR) ripples.splice(i, 1);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    time += dt;
    update(dt);
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    lastBlow = renderDitheredWhale(time, isDark);
    animationFrame = document.hidden ? null : requestAnimationFrame(loop);
  }

  // Interactive cursor tracking & click-to-spout
  window.addEventListener('pointermove', (e) => {
    if (e.clientY > cssH * 0.48) {
      whale.cursorActive = true;
      whale.cursorX = e.clientX / PX;
      whale.cursorY = e.clientY / PX;
    } else {
      whale.cursorActive = false;
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (whale.transitioning) return;
    const lx = e.clientX / PX;
    const ly = Math.max(H * 0.62, e.clientY / PX);
    whale.cursorActive = true;
    whale.cursorX = lx;
    whale.cursorY = ly;
    spawnWaterSpout(lastBlow.x, lastBlow.y, 1.05, 32);
    ripples.push({ x: lx, y: ly, r: 3, maxR: 32 });
  });

  // Dark → Light: Whale pumps towering pixel water geyser → 0.5s pure white flash → Light Mode!
  window.__runWhaleSpoutTransition = function (targetTheme, syncIcon) {
    if (whale.transitioning || prefersReduced) {
      document.documentElement.setAttribute('data-theme', targetTheme);
      localStorage.setItem('yasvanth-theme', targetTheme);
      if (syncIcon) syncIcon();
      return;
    }

    whale.transitioning = true;
    if (themeBtn) themeBtn.disabled = true;

    const t0 = performance.now();
    const riseDur = 450;
    const spoutDur = 550;
    let spouted = false;
    let flashed = false;
    const startX = whale.x;
    const startY = whale.y;

    function step(now) {
      const elapsed = now - t0;
      if (elapsed < riseDur) {
        const k = elapsed / riseDur;
        const ease = 1 - Math.pow(1 - k, 3);
        whale.x = startX + (W * 0.5 - startX) * ease;
        whale.y = startY + (H * 0.72 - startY) * ease;
        whale.pitch = -0.34 * ease * whale.dir;
        requestAnimationFrame(step);
      } else if (elapsed < riseDur + spoutDur) {
        if (!spouted) {
          spouted = true;
          spawnWaterSpout(lastBlow.x, lastBlow.y, 1.9, 65);
          setTimeout(() => spawnWaterSpout(lastBlow.x, lastBlow.y, 2.2, 65), 140);
          setTimeout(() => spawnWaterSpout(lastBlow.x, lastBlow.y, 2.0, 55), 280);
        }
        requestAnimationFrame(step);
      } else if (!flashed) {
        flashed = true;
        if (whiteFlash) whiteFlash.classList.add('show');

        setTimeout(() => {
          document.documentElement.setAttribute('data-theme', targetTheme);
          localStorage.setItem('yasvanth-theme', targetTheme);
          if (syncIcon) syncIcon();
        }, 160);

        setTimeout(() => {
          if (whiteFlash) whiteFlash.classList.remove('show');
          whale.transitioning = false;
          whale.pitch = 0;
          if (themeBtn) themeBtn.disabled = false;
        }, 500);
      }
    }

    requestAnimationFrame(step);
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
  lastBlow = renderDitheredWhale(0, document.documentElement.getAttribute('data-theme') === 'dark');

  if (!prefersReduced && !document.hidden) animationFrame = requestAnimationFrame(loop);
})();
