/* ==========================================================================
   3D Bayer-Dithered Pixelated Globe — B.Yasvanth Blog
   - Real simplified world continent polygons rasterized into a fast 360x180
     equirectangular land mask (zero external dependencies, 100% offline!)
   - Exact 4x4 Bayer ordered dithering matching the site's electric-blue
     cobalt & obsidian-black pixel aesthetic
   - Interactive drag-to-spin with inertia + smooth fly-to when clicking any
     location pin or timeline card
   - Pins: Chandigarh (CURRENT LOCATION), Finland, Japan, Australia,
     New Zealand, and California — connected by 3D great-circle arcs!
   ========================================================================== */

(() => {
  'use strict';

  const canvas = document.getElementById('globeCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const BAYER4 = [
    [0 / 16, 8 / 16, 2 / 16, 10 / 16],
    [12 / 16, 4 / 16, 14 / 16, 6 / 16],
    [3 / 16, 11 / 16, 1 / 16, 9 / 16],
    [15 / 16, 7 / 16, 13 / 16, 5 / 16],
  ];

  // Key locations plotted by real latitude & longitude
  const LOCATIONS = [
    {
      id: 'chandigarh',
      name: 'Chandigarh',
      region: 'India',
      lat: 30.73,
      lon: 76.78,
      tz: 'Asia/Kolkata',
      badge: 'CURRENT',
      isCurrent: true,
      note: 'Home base · Chandigarh University · #AlgOlympia hackathon (7 Aug 2026)',
    },
    {
      id: 'finland',
      name: 'Finland',
      region: 'Northern Europe',
      lat: 61.92,
      lon: 25.75,
      tz: 'Europe/Helsinki',
      badge: 'ON RADAR',
      isCurrent: false,
      note: 'Aurora skies, calm lakes, and minimal Nordic design',
    },
    {
      id: 'japan',
      name: 'Japan',
      region: 'East Asia',
      lat: 36.2,
      lon: 138.25,
      tz: 'Asia/Tokyo',
      badge: 'ON RADAR',
      isCurrent: false,
      note: 'Anime roots, late-night Tokyo neon, and craft engineering',
    },
    {
      id: 'australia',
      name: 'Australia',
      region: 'Oceania',
      lat: -25.27,
      lon: 133.77,
      tz: 'Australia/Sydney',
      badge: 'ON RADAR',
      isCurrent: false,
      note: 'Wide ocean coastlines, coral reefs, and sunlit tech hubs',
    },
    {
      id: 'newzealand',
      name: 'New Zealand',
      region: 'Oceania',
      lat: -40.9,
      lon: 174.88,
      tz: 'Pacific/Auckland',
      badge: 'ON RADAR',
      isCurrent: false,
      note: 'Dramatic mountain fjords, clear night stars, and quiet shores',
    },
    {
      id: 'california',
      name: 'California',
      region: 'United States',
      lat: 36.78,
      lon: -119.42,
      tz: 'America/Los_Angeles',
      badge: 'ON RADAR',
      isCurrent: false,
      note: 'Pacific coast highways, open-source culture, and builder energy',
    },
  ];

  // Simplified real-world continent polygons in [lon, lat] degrees
  const CONTINENTS = [
    // North America
    [[-168, 65], [-162, 70], [-140, 70], [-125, 69], [-110, 68], [-94, 68], [-82, 62], [-78, 53], [-66, 54], [-56, 51], [-61, 46], [-70, 42], [-75, 36], [-80, 31], [-81, 25], [-84, 29], [-90, 29], [-97, 26], [-96, 19], [-90, 21], [-87, 17], [-83, 10], [-79, 8], [-84, 10], [-92, 15], [-104, 19], [-110, 24], [-114, 31], [-117, 32], [-122, 37], [-124, 42], [-125, 49], [-134, 56], [-142, 60], [-152, 59], [-161, 56], [-166, 60]],
    // Greenland
    [[-52, 60], [-42, 60], [-22, 70], [-18, 80], [-36, 83], [-58, 81], [-70, 77], [-58, 69]],
    // South America
    [[-79, 9], [-72, 12], [-61, 10], [-50, 1], [-40, -3], [-35, -7], [-38, -14], [-42, -23], [-52, -33], [-62, -41], [-67, -53], [-72, -55], [-75, -46], [-72, -32], [-71, -18], [-81, -5], [-78, 2]],
    // Europe + Scandinavia (includes Finland!)
    [[-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 58], [5, 61], [10, 65], [16, 69], [28, 71], [32, 69], [29, 64], [24, 60], [29, 60], [32, 55], [40, 52], [44, 46], [38, 45], [30, 46], [26, 41], [23, 37], [18, 40], [14, 45], [16, 38], [12, 42], [6, 43], [0, 39], [-5, 36]],
    // UK & Ireland
    [[-6, 50], [-4, 54], [-6, 58], [-2, 58], [1, 53], [1, 51]],
    // Iceland
    [[-24, 64], [-14, 64], [-14, 66], [-23, 66]],
    // Africa
    [[-17, 15], [-16, 22], [-10, 30], [-6, 35], [10, 37], [20, 33], [32, 31], [36, 24], [43, 12], [51, 11], [47, 4], [41, -3], [40, -14], [35, -24], [29, -32], [20, -35], [15, -26], [12, -14], [9, -2], [9, 4], [2, 6], [-8, 5], [-15, 11]],
    // Madagascar
    [[44, -25], [47, -25], [50, -14], [47, -14], [44, -19]],
    // Asia (includes India, Russia, SE Asia, China)
    [[29, 41], [42, 42], [50, 46], [42, 52], [32, 55], [30, 62], [32, 69], [48, 69], [66, 71], [85, 73], [112, 74], [142, 71], [170, 68], [178, 65], [162, 59], [158, 52], [142, 54], [136, 45], [129, 39], [129, 35], [124, 39], [121, 32], [121, 24], [115, 22], [108, 21], [109, 13], [104, 10], [102, 14], [100, 12], [103, 2], [99, 6], [97, 16], [92, 22], [88, 22], [85, 18], [80, 13], [77, 8], [73, 15], [70, 21], [67, 25], [58, 25], [56, 23], [59, 21], [52, 15], [44, 13], [36, 28], [35, 34], [28, 36]],
    // Japan (Honshu / Hokkaido / Kyushu rough archipelago)
    [[130, 31], [133, 33], [137, 35], [141, 36], [142, 40], [140, 41], [136, 37], [131, 34]],
    [[140, 42], [145, 43], [144, 45], [141, 44]],
    // Sri Lanka
    [[80, 6], [82, 7], [81, 10], [79, 8]],
    // Philippines / Indonesia rough islands
    [[120, 14], [124, 14], [126, 7], [122, 8]],
    [[96, 5], [104, -3], [105, -6], [99, -2]],
    [[106, -6], [114, -8], [114, -7], [106, -5]],
    [[110, 1], [118, 4], [117, -3], [110, -2]],
    // Australia
    [[114, -22], [122, -17], [131, -12], [136, -12], [142, -11], [146, -18], [153, -27], [151, -34], [147, -38], [141, -38], [135, -35], [126, -33], [115, -34], [113, -26]],
    // Tasmania
    [[145, -41], [148, -41], [147, -43], [145, -43]],
    // New Zealand (North & South Islands!)
    [[173, -35], [178, -37], [175, -41], [173, -39]],
    [[167, -46], [170, -45], [174, -41], [171, -41], [168, -44]],
    // Antarctica strip at very bottom
    [[-180, -72], [-120, -74], [-60, -68], [0, -71], [60, -69], [120, -68], [180, -72], [180, -90], [-180, -90]],
  ];

  // Highlighted target regions rendered as RED Bayer-dithered countries + crisp RED borders!
  const RED_REGIONS = [
    // Finland
    [[20.8, 60.0], [21.4, 63.0], [24.2, 65.8], [20.8, 69.0], [25.5, 70.1], [29.5, 69.0], [30.2, 66.0], [31.6, 62.9], [28.3, 61.0], [24.8, 60.0], [22.6, 59.8]],
    // Japan (Honshu / Kyushu / Shikoku)
    [[130.0, 31.0], [132.5, 33.0], [136.5, 34.8], [140.8, 35.6], [141.9, 39.6], [140.5, 41.4], [139.2, 38.8], [136.2, 36.8], [132.4, 35.1], [130.0, 33.4]],
    // Japan (Hokkaido)
    [[140.0, 41.5], [145.6, 43.2], [144.8, 44.8], [141.6, 45.4], [140.2, 43.3]],
    // Australia (Mainland)
    [[114.0, -22.0], [122.0, -17.0], [131.0, -12.0], [136.0, -12.0], [142.0, -11.0], [146.0, -18.0], [153.0, -27.0], [151.0, -34.0], [147.0, -38.0], [141.0, -38.0], [135.0, -35.0], [126.0, -33.0], [115.0, -34.0], [113.0, -26.0]],
    // Australia (Tasmania)
    [[145.0, -41.0], [148.2, -41.0], [147.4, -43.5], [145.1, -43.0]],
    // New Zealand (North Island)
    [[172.7, -34.5], [175.6, -36.8], [178.4, -37.7], [176.8, -40.2], [174.8, -41.4], [173.8, -39.2], [173.0, -36.5]],
    // New Zealand (South Island)
    [[172.7, -40.7], [174.2, -41.4], [171.2, -44.2], [168.4, -46.6], [166.5, -45.6], [168.6, -43.5], [171.3, -41.8]],
    // California, USA
    [[-124.4, 42.0], [-120.0, 42.0], [-120.0, 39.0], [-114.6, 35.0], [-114.1, 32.7], [-117.1, 32.5], [-118.4, 33.7], [-120.6, 34.5], [-121.9, 36.6], [-122.5, 37.8], [-123.7, 39.0], [-124.4, 40.5]],
  ];

  // Rasterize polygons into a crisp 720 x 360 equirectangular mask:
  // R = land, G = red highlighted country fill, B = crisp red country boundary!
  const MASK_W = 720;
  const MASK_H = 360;
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = MASK_W;
  maskCanvas.height = MASK_H;
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
  maskCtx.fillStyle = '#000000';
  maskCtx.fillRect(0, 0, MASK_W, MASK_H);

  // Use additive 'lighter' blending so R/G/B channels stack cleanly!
  maskCtx.globalCompositeOperation = 'lighter';

  // Red channel: all world continents
  maskCtx.fillStyle = 'rgb(255, 0, 0)';
  for (const poly of CONTINENTS) {
    maskCtx.beginPath();
    poly.forEach(([lon, lat], i) => {
      const mx = (lon + 180) * 2;
      const my = (90 - lat) * 2;
      if (i === 0) maskCtx.moveTo(mx, my);
      else maskCtx.lineTo(mx, my);
    });
    maskCtx.closePath();
    maskCtx.fill();
  }

  // Green channel: highlighted red country interiors
  maskCtx.fillStyle = 'rgb(0, 255, 0)';
  for (const poly of RED_REGIONS) {
    maskCtx.beginPath();
    poly.forEach(([lon, lat], i) => {
      const mx = (lon + 180) * 2;
      const my = (90 - lat) * 2;
      if (i === 0) maskCtx.moveTo(mx, my);
      else maskCtx.lineTo(mx, my);
    });
    maskCtx.closePath();
    maskCtx.fill();
  }

  // Blue channel: crisp red country outer boundaries
  maskCtx.strokeStyle = 'rgb(0, 0, 255)';
  maskCtx.lineWidth = 3.2;
  maskCtx.lineJoin = 'round';
  for (const poly of RED_REGIONS) {
    maskCtx.beginPath();
    poly.forEach(([lon, lat], i) => {
      const mx = (lon + 180) * 2;
      const my = (90 - lat) * 2;
      if (i === 0) maskCtx.moveTo(mx, my);
      else maskCtx.lineTo(mx, my);
    });
    maskCtx.closePath();
    maskCtx.stroke();
  }

  maskCtx.globalCompositeOperation = 'source-over';
  const maskBytes = maskCtx.getImageData(0, 0, MASK_W, MASK_H).data;

  function sampleMask(latDeg, lonDeg) {
    const lon = ((lonDeg + 180) % 360 + 360) % 360;
    const x = Math.min(MASK_W - 1, Math.floor(lon * 2));
    const y = Math.max(0, Math.min(MASK_H - 1, Math.floor((90 - latDeg) * 2)));
    const idx = (y * MASK_W + x) * 4;
    return {
      land: maskBytes[idx] > 100 || maskBytes[idx + 1] > 100,
      redFill: maskBytes[idx + 1] > 100,
      redBorder: maskBytes[idx + 2] > 100,
    };
  }

  // Convert lat/lon to unit 3D vector
  function latLonToVec(latDeg, lonDeg) {
    const lat = (latDeg * Math.PI) / 180;
    const lon = (lonDeg * Math.PI) / 180;
    return {
      x: Math.cos(lat) * Math.sin(lon),
      y: Math.sin(lat),
      z: Math.cos(lat) * Math.cos(lon),
    };
  }

  // Globe state (starts focused neatly toward Chandigarh, India!)
  const DEG = Math.PI / 180;
  let rotLon = 76.78 * DEG; // longitude centered facing camera
  let rotLat = 20 * DEG;    // slight top-down tilt
  let targetLon = rotLon;
  let targetLat = rotLat;
  let flying = false;
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let velLon = 0;
  let activeId = 'chandigarh';
  let hoverId = null;
  let time = 0;
  let lastNow = performance.now();

  // Crisp low-res pixel buffer for the Bayer-dithered globe!
  let PX = 3;
  let GW = 0;
  let GH = 0;
  let cssSize = 420;
  const offCanvas = document.createElement('canvas');
  const offCtx = offCanvas.getContext('2d');
  let imgData = null;

  // Starfield around the globe
  let stars = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    cssSize = Math.max(240, Math.min(540, Math.floor(rect.width || 420)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(cssSize * dpr);
    canvas.height = Math.floor(cssSize * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    PX = cssSize < 340 ? 2 : 3;
    GW = Math.ceil(cssSize / PX);
    GH = Math.ceil(cssSize / PX);

    offCanvas.width = GW;
    offCanvas.height = GH;
    imgData = offCtx.createImageData(GW, GH);

    stars = Array.from({ length: 42 }, () => ({
      x: Math.floor(Math.random() * GW),
      y: Math.floor(Math.random() * GH),
      phase: Math.random() * Math.PI * 2,
    }));
  }

  // Rotate world vector -> camera space (facing viewer along +Z)
  function worldToCam(v) {
    // Rotate around Y by -rotLon
    const cY = Math.cos(-rotLon);
    const sY = Math.sin(-rotLon);
    const x1 = v.x * cY + v.z * sY;
    const z1 = -v.x * sY + v.z * cY;
    const y1 = v.y;

    // Rotate around X by +rotLat
    const cX = Math.cos(rotLat);
    const sX = Math.sin(rotLat);
    const y2 = y1 * cX - z1 * sX;
    const z2 = y1 * sX + z1 * cX;

    return { x: x1, y: y2, z: z2 };
  }

  // Inverse rotate camera vector -> world lat/lon
  function camToLatLon(cx, cy, cz) {
    const cX = Math.cos(-rotLat);
    const sX = Math.sin(-rotLat);
    const y1 = cy * cX - cz * sX;
    const z1 = cy * sX + cz * cX;
    const x1 = cx;

    const cY = Math.cos(rotLon);
    const sY = Math.sin(rotLon);
    const wx = x1 * cY + z1 * sY;
    const wz = -x1 * sY + z1 * cY;
    const wy = y1;

    const lat = Math.asin(Math.max(-1, Math.min(1, wy))) / DEG;
    const lon = Math.atan2(wx, wz) / DEG;
    return { lat, lon };
  }

  // Crisp monochrome BLACK & WHITE Bayer ramps (selective-color manga aesthetic!)
  const OCEAN_RAMP = [
    [0, 0, 0],       // pure abyss black
    [8, 8, 10],      // deep obsidian
    [24, 24, 28],    // dark charcoal ocean
    [68, 68, 76],    // subtle silver grid / horizon shimmer
    [152, 152, 162], // crisp moonlight glint
  ];

  const LAND_RAMP = [
    [14, 14, 18],    // dark side land
    [68, 68, 74],    // mid gray land
    [164, 164, 172], // bright silver land
    [224, 224, 228], // crisp white-gray land
    [255, 255, 255], // pure white highlight
  ];

  // Crisp crimson RED Bayer-dithered ramp for highlighted countries!
  const RED_LAND_RAMP = [
    [42, 4, 10],     // dark side crimson
    [130, 12, 22],   // deep red
    [214, 28, 42],   // vivid pixel red
    [255, 76, 76],   // bright glowing coral-red
    [255, 196, 196], // specular red-white highlight
  ];

  // Key light coming from top-left-front (just like the uploaded planet!)
  const LX = -0.35;
  const LY = 0.45;
  const LZ = 0.82;

  let projectedPins = [];

  function render() {
    if (!imgData) return;
    const data = imgData.data;
    const cx = GW * 0.5;
    const cy = GH * 0.5;
    const R = Math.min(GW, GH) * 0.41;

    for (let y = 0; y < GH; y++) {
      const bRow = BAYER4[y & 3];
      const ny = -(y - cy) / R;
      for (let x = 0; x < GW; x++) {
        const i = (y * GW + x) * 4;
        const nx = (x - cx) / R;
        const r2 = nx * nx + ny * ny;

        if (r2 > 1.0) {
          // Transparent outside globe with subtle atmospheric rim glow!
          if (r2 < 1.18) {
            const dist = Math.sqrt(r2) - 1.0;
            const glow = Math.max(0, 1 - dist / 0.18) * 0.42;
            if (glow > bRow[x & 3]) {
              data[i] = 190;
              data[i + 1] = 190;
              data[i + 2] = 198;
              data[i + 3] = 200;
              continue;
            }
          }
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
          data[i + 3] = 0;
          continue;
        }

        const nz = Math.sqrt(Math.max(0, 1 - r2));
        const { lat, lon } = camToLatLon(nx, ny, nz);
        const { land, redFill, redBorder } = sampleMask(lat, lon);

        // Subtle pixel lat/lon graticule grid every 30 degrees on the ocean
        const onGrid = !land && (Math.abs(lat % 30) < 0.9 || Math.abs(((lon + 180) % 30) - 15) < 0.55);

        // Directional sphere lighting + crisp rim Fresnel highlight
        const diff = Math.max(0, nx * LX + ny * LY + nz * LZ);
        const rim = Math.pow(1 - nz, 3.0) * 0.34;
        let lum;
        if (redBorder) {
          // Razor-sharp glowing red country boundary pixels!
          data[i] = diff > 0.1 ? 255 : 196;
          data[i + 1] = diff > 0.25 ? 72 : 24;
          data[i + 2] = diff > 0.25 ? 72 : 34;
          data[i + 3] = 255;
          continue;
        }
        if (redFill) {
          lum = Math.min(1, 0.32 + diff * 0.65 + rim * 0.5);
        } else if (land) {
          lum = Math.min(1, 0.24 + diff * 0.72 + rim * 0.65);
        } else {
          lum = Math.min(1, 0.04 + diff * 0.34 + rim * 0.55 + (onGrid ? 0.14 : 0));
        }

        const ramp = redFill ? RED_LAND_RAMP : land ? LAND_RAMP : OCEAN_RAMP;
        const maxIdx = ramp.length - 1;
        const scaled = Math.max(0, Math.min(maxIdx - 0.001, lum * maxIdx));
        const low = Math.floor(scaled);
        const frac = scaled - low;
        const idx = frac > bRow[x & 3] ? Math.min(maxIdx, low + 1) : low;
        const rgb = ramp[idx];

        // Razor-sharp outer planet rim highlight on lit edge
        if (r2 > 0.96 && diff > 0.12) {
          data[i] = 248;
          data[i + 1] = 248;
          data[i + 2] = 252;
          data[i + 3] = 255;
        } else {
          data[i] = rgb[0];
          data[i + 1] = rgb[1];
          data[i + 2] = rgb[2];
          data[i + 3] = 255;
        }
      }
    }

    offCtx.putImageData(imgData, 0, 0);

    // Subtle twinkling stars around outside of the sphere
    for (const s of stars) {
      const dx = s.x - cx;
      const dy = s.y - cy;
      if (dx * dx + dy * dy < R * R * 1.15) continue;
      offCtx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(time * 1.5 + s.phase));
      offCtx.fillStyle = '#e0f2fe';
      offCtx.fillRect(s.x, s.y, 1, 1);
    }
    offCtx.globalAlpha = 1;

    // Blit crisp low-res Bayer globe onto high-DPI canvas!
    ctx.clearRect(0, 0, cssSize, cssSize);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(offCanvas, 0, 0, cssSize, cssSize);

    // Prepare pin projection constants
    const Rpx = R * PX;
    const cxPx = cssSize * 0.5;
    const cyPx = cssSize * 0.5;

    // Draw interactive crisp location pins & labels!
    projectedPins = [];
    for (const loc of LOCATIONS) {
      const v = latLonToVec(loc.lat, loc.lon);
      const cv = worldToCam(v);
      const px = cxPx + cv.x * Rpx;
      const py = cyPx - cv.y * Rpx;
      const visible = cv.z > 0.05;
      projectedPins.push({ loc, x: px, y: py, visible, z: cv.z });

      if (!visible) continue;

      const isActive = loc.id === activeId;
      const isHover = loc.id === hoverId;
      const pinColor = loc.isCurrent ? '#facc15' : isActive || isHover ? '#ff3b3b' : '#ef4444';

      // Pulse ring on active / current location
      if (isActive || loc.isCurrent) {
        const pulse = (Math.sin(time * 3.8) * 0.5 + 0.5);
        ctx.strokeStyle = loc.isCurrent
          ? `rgba(250, 204, 21, ${0.85 - pulse * 0.55})`
          : `rgba(239, 68, 68, ${0.9 - pulse * 0.55})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 7 + pulse * 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crisp pixel square beacon dot
      ctx.fillStyle = '#020408';
      ctx.fillRect(Math.round(px - 5), Math.round(py - 5), 10, 10);
      ctx.fillStyle = pinColor;
      ctx.fillRect(Math.round(px - 3), Math.round(py - 3), 6, 6);

      // Compact pill label (auto-flips left & clamps inside canvas so labels never clip!)
      if (isActive || isHover || loc.isCurrent) {
        ctx.font = '700 11px "JetBrains Mono", monospace';
        const label = loc.name.toUpperCase();
        const tw = ctx.measureText(label).width;
        const boxW = tw + 8;
        let lx = Math.round(px + 9);
        if (lx + boxW > cssSize - 4) {
          lx = Math.round(px - boxW - 9);
        }
        lx = Math.max(4, Math.min(cssSize - boxW - 4, lx));
        const ly = Math.max(14, Math.min(cssSize - 8, Math.round(py - 8)));
        ctx.fillStyle = 'rgba(2, 6, 14, 0.9)';
        ctx.fillRect(lx - 3, ly - 10, boxW, 15);
        ctx.strokeStyle = pinColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(lx - 3, ly - 10, boxW, 15);
        ctx.fillStyle = pinColor;
        ctx.fillText(label, lx + 1, ly + 1);
      }
    }
  }

  function updateInspector(loc) {
    const nameEl = document.getElementById('locName');
    const regionEl = document.getElementById('locRegion');
    const badgeEl = document.getElementById('locBadge');
    const noteEl = document.getElementById('locNote');
    const coordsEl = document.getElementById('locCoords');
    const timeEl = document.getElementById('locTime');

    if (nameEl) nameEl.textContent = loc.name;
    if (regionEl) regionEl.textContent = loc.region;
    if (badgeEl) {
      badgeEl.textContent = loc.badge;
      badgeEl.classList.toggle('is-current', loc.isCurrent);
    }
    if (noteEl) noteEl.textContent = loc.note;
    if (coordsEl) {
      const latS = `${Math.abs(loc.lat).toFixed(2)}°${loc.lat >= 0 ? 'N' : 'S'}`;
      const lonS = `${Math.abs(loc.lon).toFixed(2)}°${loc.lon >= 0 ? 'E' : 'W'}`;
      coordsEl.textContent = `${latS}, ${lonS}`;
    }
    if (timeEl) {
      try {
        timeEl.textContent = new Intl.DateTimeFormat('en-IN', {
          timeZone: loc.tz,
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        }).format(new Date()).toLowerCase();
      } catch {
        timeEl.textContent = '--:--';
      }
    }

    // Highlight active location pill
    document.querySelectorAll('.loc-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.loc === loc.id);
    });

    // Highlight matching timeline entry
    document.querySelectorAll('.timeline-item').forEach((item) => {
      item.classList.toggle('is-selected', item.dataset.loc === loc.id);
    });
  }

  function shortestAngleDelta(from, to) {
    let d = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function focusLocation(id, shouldScroll = false) {
    const loc = LOCATIONS.find((l) => l.id === id);
    if (!loc) return;
    activeId = loc.id;
    targetLon = loc.lon * DEG;
    targetLat = Math.max(-52 * DEG, Math.min(58 * DEG, loc.lat * DEG));
    flying = true;
    velLon = 0;
    updateInspector(loc);

    if (shouldScroll) {
      const card = document.querySelector(`.timeline-item[data-loc="${loc.id}"]`);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  // Wire up location chips & timeline cards
  document.querySelectorAll('.loc-chip').forEach((btn) => {
    btn.addEventListener('click', () => focusLocation(btn.dataset.loc, false));
  });

  document.querySelectorAll('.timeline-item').forEach((item) => {
    item.addEventListener('click', (e) => {
      // Don't hijack clicks on external links or zoomable photo
      if (e.target.closest('a, button, .photo-frame')) return;
      focusLocation(item.dataset.loc, false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // Update active destination live clock every second
  setInterval(() => {
    const loc = LOCATIONS.find((l) => l.id === activeId);
    if (loc) updateInspector(loc);
  }, 15000);

  // Pointer drag-to-rotate + click pins directly on the globe!
  function getCanvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function findPin(x, y) {
    for (const p of projectedPins) {
      if (!p.visible) continue;
      if (Math.hypot(p.x - x, p.y - y) < 18) return p.loc;
    }
    return null;
  }

  let moved = false;
  canvas.addEventListener('pointerdown', (e) => {
    const pos = getCanvasPos(e);
    dragging = true;
    flying = false;
    moved = false;
    dragStartX = pos.x;
    dragStartY = pos.y;
    velLon = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', (e) => {
    const pos = getCanvasPos(e);
    if (dragging) {
      const dx = pos.x - dragStartX;
      const dy = pos.y - dragStartY;
      if (Math.hypot(dx, dy) > 3) moved = true;
      rotLon -= dx * 0.0085;
      rotLat = Math.max(-55 * DEG, Math.min(62 * DEG, rotLat + dy * 0.007));
      velLon = -dx * 0.0014;
      dragStartX = pos.x;
      dragStartY = pos.y;
      return;
    }

    const hit = findPin(pos.x, pos.y);
    hoverId = hit ? hit.id : null;
    canvas.style.cursor = hit ? 'pointer' : 'grab';
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = hoverId ? 'pointer' : 'grab';
    if (!moved) {
      const pos = getCanvasPos(e);
      const hit = findPin(pos.x, pos.y);
      if (hit) focusLocation(hit.id, true);
    }
  });

  function loop(now) {
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    time += dt;

    if (flying) {
      const dLon = shortestAngleDelta(rotLon, targetLon);
      const dLat = targetLat - rotLat;
      rotLon += dLon * Math.min(1, dt * 4.5);
      rotLat += dLat * Math.min(1, dt * 4.5);
      if (Math.abs(dLon) < 0.004 && Math.abs(dLat) < 0.004) {
        flying = false;
      }
    } else if (!dragging) {
      // Gentle inertia decay + subtle calm auto-spin
      if (Math.abs(velLon) > 0.0005) {
        rotLon += velLon;
        velLon *= 0.94;
      } else {
        rotLon += 0.045 * dt;
      }
    }

    render();
    requestAnimationFrame(loop);
  }

  // Expose helper for global tests if needed
  window.__focusGlobeLocation = focusLocation;

  window.addEventListener('resize', resize);
  resize();
  updateInspector(LOCATIONS[0]);
  render();
  requestAnimationFrame(loop);
})();
