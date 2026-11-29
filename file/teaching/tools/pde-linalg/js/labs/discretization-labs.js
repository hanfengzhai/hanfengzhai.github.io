(function () {
  'use strict';

  const DECK = (window.PDELA = window.PDELA || {});
  const C = DECK.core;
  const registerLab = function (id, fn) {
    if (typeof DECK.registerLab === 'function') DECK.registerLab(id, fn);
    else { DECK.labs = DECK.labs || {}; DECK.labs[id] = fn; }
  };

  /* =========================================================================
   * Shared Helpers for Matrix Spy & 1D Profiles
   * ========================================================================= */

  function drawMatrixGrid(ctx, A, x, y, size, pal, opts) {
    const o = opts || {};
    const n = A.length;
    const cell = size / n;
    let maxAbs = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const av = Math.abs(A[i][j]);
        if (av > maxAbs) maxAbs = av;
      }
    }
    if (maxAbs < 1e-12) maxAbs = 1;

    ctx.save();
    ctx.fillStyle = pal.surface;
    ctx.fillRect(x, y, size, size);

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = A[i][j];
        if (Math.abs(v) <= 1e-12) continue;
        const cx = x + j * cell;
        const cy = y + i * cell;
        if (o.monochromeColor) {
          const alpha = 0.28 + 0.72 * Math.min(1, Math.abs(v) / maxAbs);
          ctx.fillStyle = C.withAlpha(o.monochromeColor, alpha);
        } else {
          ctx.fillStyle = C.signedColor(v, maxAbs, pal);
        }
        const pad = cell > 6 ? 1 : 0.4;
        ctx.fillRect(cx + pad, cy + pad, Math.max(1.5, cell - 2 * pad), Math.max(1.5, cell - 2 * pad));
      }
    }

    if (typeof o.highlightRow === 'number' && o.highlightRow >= 0 && o.highlightRow < n) {
      ctx.fillStyle = C.withAlpha(o.highlightColor || pal.amber, 0.14);
      ctx.fillRect(x, y + o.highlightRow * cell, size, cell);
      ctx.strokeStyle = o.highlightColor || pal.amber;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, y + o.highlightRow * cell, size, cell);
    }

    if (typeof o.highlightCol === 'number' && o.highlightCol >= 0 && o.highlightCol < n) {
      ctx.strokeStyle = C.withAlpha(pal.blue, 0.7);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + o.highlightCol * cell, y, cell, size);
    }

    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, size, size);
    ctx.restore();
  }

  function icValue(x, shape) {
    const xp = ((x % 1) + 1) % 1;
    if (shape === 'step') return (xp >= 0.15 && xp <= 0.40) ? 1.0 : 0.0;
    if (shape === 'sine') return 0.5 + 0.45 * Math.sin(2 * Math.PI * xp);
    const d = xp - 0.26;
    const dWrap = d > 0.5 ? d - 1 : (d < -0.5 ? d + 1 : d);
    return Math.exp(-Math.pow(dWrap / 0.085, 2));
  }

  /* =========================================================================
   * 1. HERO LAB: 2D Mesh Field Coupled to Live Sparse Matrix A
   * ========================================================================= */

  registerLab('hero-matrix-field', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { hasToolbar: false, hasControls: false, hasReadouts: false, cursor: 'default' });
    const canvas = ui.canvas;
    const m = 6;
    const N = m * m;
    const A = C.build2DGridMatrix('fem-q1', m, 4.0, 2.0);
    let hoverIdx = 14;
    let time = 0;

    function layoutMetrics(w, h) {
      const rightStart = Math.max(w * 0.44, 340);
      const availW = Math.max(200, w - rightStart - 40);
      const meshSize = Math.min(availW * 0.46, h * 0.54, 290);
      const matSize = Math.min(availW * 0.46, h * 0.54, 290);
      const gap = Math.max(28, availW - meshSize - matSize);
      const xMesh = rightStart;
      const yMesh = (h - meshSize) * 0.52;
      const xMat = xMesh + meshSize + Math.min(gap, 64);
      const yMat = (h - matSize) * 0.52;
      return { xMesh: xMesh, yMesh: yMesh, meshSize: meshSize, xMat: xMat, yMat: yMat, matSize: matSize };
    }

    function draw() {
      const box = C.fitCanvas(canvas);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural drafting grid
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      const step = 36;
      for (let gx = step; gx < w; gx += step) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      if (w < 920) return;

      const L = layoutMetrics(w, h);
      const cellM = L.meshSize / (m - 1);

      // Draw 2D FEM quad mesh with animated traveling wave field
      for (let iy = 0; iy < m - 1; iy++) {
        for (let ix = 0; ix < m - 1; ix++) {
          const xc = (ix + 0.5) / (m - 1);
          const yc = (iy + 0.5) / (m - 1);
          const wave = 0.5 + 0.5 * Math.sin(5.2 * (xc - 0.18 * time) + 3.1 * yc);
          const px = L.xMesh + ix * cellM;
          const py = L.yMesh + iy * cellM;
          ctx.fillStyle = C.withAlpha(pal.teal, 0.06 + 0.20 * wave);
          ctx.fillRect(px, py, cellM, cellM);
          ctx.strokeStyle = C.withAlpha(pal.border, 0.9);
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, cellM, cellM);
          // Diagonal split hint
          ctx.strokeStyle = C.withAlpha(pal.border, 0.35);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + cellM, py + cellM);
          ctx.stroke();
        }
      }

      // Active stencil highlight on mesh
      const hix = hoverIdx % m;
      const hiy = Math.floor(hoverIdx / m);
      const hx = L.xMesh + hix * cellM;
      const hy = L.yMesh + hiy * cellM;

      for (let j = 0; j < N; j++) {
        if (Math.abs(A[hoverIdx][j]) <= 1e-12) continue;
        const jx = L.xMesh + (j % m) * cellM;
        const jy = L.yMesh + Math.floor(j / m) * cellM;
        if (j !== hoverIdx) {
          ctx.strokeStyle = C.withAlpha(pal.amber, 0.72);
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(jx, jy); ctx.stroke();
        }
      }

      for (let iy = 0; iy < m; iy++) {
        for (let ix = 0; ix < m; ix++) {
          const id = iy * m + ix;
          const px = L.xMesh + ix * cellM;
          const py = L.yMesh + iy * cellM;
          const coupled = Math.abs(A[hoverIdx][id]) > 1e-12;
          ctx.beginPath();
          ctx.arc(px, py, id === hoverIdx ? 5.5 : coupled ? 4.2 : 2.6, 0, Math.PI * 2);
          ctx.fillStyle = id === hoverIdx ? pal.cardinal : coupled ? pal.amber : C.withAlpha(pal.textMuted, 0.55);
          ctx.fill();
        }
      }

      // Projection rays from active node to row of sparse matrix A
      const matCell = L.matSize / N;
      const rowY = L.yMat + (hoverIdx + 0.5) * matCell;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.withAlpha(pal.cardinal, 0.65);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(hx + 6, hy);
      ctx.lineTo(L.xMat - 4, rowY);
      ctx.stroke();
      ctx.restore();

      // Draw live sparse matrix spy pattern
      drawMatrixGrid(ctx, A, L.xMat, L.yMat, L.matSize, pal, {
        highlightRow: hoverIdx,
        highlightColor: pal.cardinal
      });

      // Minimal crisp labels (>= 15px)
      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText('Mesh DOF ' + (hoverIdx + 1) + '  (Q1 stencil)', L.xMesh, L.yMesh - 14);
      ctx.fillText('Sparse A (' + N + '×' + N + ')  Row ' + (hoverIdx + 1), L.xMat, L.yMat - 14);
    }

    canvas.addEventListener('pointermove', function (e) {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const L = layoutMetrics(rect.width, rect.height);
      const cellM = L.meshSize / (m - 1);
      if (px >= L.xMesh - 16 && px <= L.xMesh + L.meshSize + 16 && py >= L.yMesh - 16 && py <= L.yMesh + L.meshSize + 16) {
        const ix = C.clamp(Math.round((px - L.xMesh) / cellM), 0, m - 1);
        const iy = C.clamp(Math.round((py - L.yMesh) / cellM), 0, m - 1);
        hoverIdx = iy * m + ix;
      } else if (px >= L.xMat && px <= L.xMat + L.matSize && py >= L.yMat && py <= L.yMat + L.matSize) {
        hoverIdx = C.clamp(Math.floor(((py - L.yMat) / L.matSize) * N), 0, N - 1);
      }
    });

    api.registerAnimationLoop(function (dt) {
      time += dt;
      draw();
    });

    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 2. MODEL PDE LAB: NS -> Incompressible Advection & Characteristics (Slide 3)
   * ========================================================================= */

  registerLab('pde-reduction-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 340, cursor: 'default' });
    let icShape = 'gaussian';
    let cSpeed = 0.65;
    let nuDiff = 0.0;
    let simT = 0;
    let playing = true;

    C.createPillGroup(ui.toolbar, [
      { value: 'gaussian', label: 'Gaussian' },
      { value: 'step', label: 'Top-Hat' },
      { value: 'sine', label: 'Wave' }
    ], icShape, function (v) { icShape = v; simT = 0; draw(); });

    const btnWrap = document.createElement('div');
    btnWrap.className = 'lab-btn-cluster';
    const playBtn = C.createActionBtn(btnWrap, 'Pause', function () {
      playing = !playing;
      playBtn.textContent = playing ? 'Pause' : 'Play';
    });
    C.createActionBtn(btnWrap, 'Reset', function () { simT = 0; draw(); });
    ui.toolbar.appendChild(btnWrap);

    C.createSlider(ui.controls, {
      label: 'Plug velocity <i>c</i>',
      min: 0.2, max: 1.4, step: 0.05, value: cSpeed,
      format: function (v) { return C.fmt(v, 2); },
      onChange: function (v) { cSpeed = v; draw(); }
    });

    C.createSlider(ui.controls, {
      label: 'Viscosity <i>μ</i> (0 = Euler)',
      min: 0, max: 0.015, step: 0.001, value: nuDiff,
      format: function (v) { return v === 0 ? '0 (pure)' : C.fmt(v, 3); },
      onChange: function (v) { nuDiff = v; draw(); }
    });

    function exactProfile(x, t) {
      const shifted = x - cSpeed * t;
      if (nuDiff <= 1e-6) return icValue(shifted, icShape);
      // Fourier diffusion damping on [0, 1] periodic domain
      if (icShape === 'sine') {
        const k = 2 * Math.PI;
        return 0.5 + 0.45 * Math.exp(-nuDiff * k * k * t) * Math.sin(k * shifted);
      }
      if (icShape === 'gaussian') {
        const s0 = 0.085;
        const st = Math.sqrt(s0 * s0 + 2 * nuDiff * t);
        const xp = ((shifted % 1) + 1) % 1;
        const d = xp - 0.26;
        const dw = d > 0.5 ? d - 1 : (d < -0.5 ? d + 1 : d);
        return (s0 / st) * Math.exp(-(dw * dw) / (2 * st * st));
      }
      // Step smoothed by short Fourier sum
      let sum = 0.25;
      for (let m = 1; m <= 16; m++) {
        const k = 2 * Math.PI * m;
        const a = (Math.sin(k * 0.40) - Math.sin(k * 0.15)) / (Math.PI * m);
        const b = (Math.cos(k * 0.15) - Math.cos(k * 0.40)) / (Math.PI * m);
        const decay = Math.exp(-nuDiff * k * k * t);
        sum += decay * (a * Math.cos(k * shifted) + b * Math.sin(k * shifted));
      }
      return sum;
    }

    function draw() {
      const box = C.fitCanvas(ui.canvas, 320);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const padL = 52, padR = 24, padT = 30, padB = 34;
      const plotW = w - padL - padR;
      const topH = Math.floor((h - padT - padB - 28) * 0.55);
      const botY = padT + topH + 34;
      const botH = h - botY - padB;

      // TOP: u(x, t) vs u(x, 0)
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(padL, padT, plotW, topH);

      // Dashed t=0 profile
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = C.withAlpha(pal.textMuted, 0.65);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const samples = 180;
      for (let s = 0; s <= samples; s++) {
        const x = s / samples;
        const u0 = icValue(x, icShape);
        const px = padL + x * plotW;
        const py = padT + topH - (0.08 + 0.82 * u0) * topH;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Solid u(x, t) profile
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let s = 0; s <= samples; s++) {
        const x = s / samples;
        const ut = exactProfile(x, simT);
        const px = padL + x * plotW;
        const py = padT + topH - (0.08 + 0.82 * ut) * topH;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Transport velocity arrow
      const arrY = padT + 22;
      const arrX = padL + plotW * 0.32;
      const arrLen = 40 + cSpeed * 55;
      C.drawArrow(ctx, arrX, arrY, arrX + arrLen, arrY, pal.teal, 2.2, 9);
      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'left';
      ctx.fillText('v = c e_x  (∇·v = 0)', arrX + arrLen + 8, arrY + 5);

      ctx.fillStyle = pal.text;
      ctx.font = C.FONT_SANS;
      ctx.fillText('u(x, t)', padL + 8, padT + 20);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.fillText('t = ' + C.fmt(simT, 2), padL + plotW - 8, padT + 20);

      // BOTTOM: Characteristic plane (x, t)
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(padL, botY, plotW, botH);

      const tSpan = 1.0;
      const nChar = 9;
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL, botY, plotW, botH);
      ctx.clip();
      for (let k = -4; k <= nChar + 2; k++) {
        const x0 = k / nChar;
        const x1 = x0 + cSpeed * tSpan;
        ctx.strokeStyle = C.withAlpha(pal.teal, 0.42);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(padL + x0 * plotW, botY + botH);
        ctx.lineTo(padL + x1 * plotW, botY);
        ctx.stroke();
      }
      // Highlight peak characteristic
      const peakX0 = 0.26;
      const tMod = simT % tSpan;
      const curY = botY + botH * (1 - tMod / tSpan);
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, curY);
      ctx.lineTo(padL + plotW, curY);
      ctx.stroke();
      ctx.setLineDash([]);

      const curPeakX = ((peakX0 + cSpeed * simT) % 1 + 1) % 1;
      ctx.beginPath();
      ctx.arc(padL + curPeakX * plotW, curY, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.cardinal;
      ctx.fill();
      ctx.restore();

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText('Characteristics: dx/dt = c', padL + 8, botY - 8);
      ctx.textAlign = 'right';
      ctx.fillText('x ∈ [0, 1]', padL + plotW, botY + botH + 22);
      ctx.textAlign = 'left';
      ctx.fillText('t', padL - 22, botY + 14);

      const regime = nuDiff === 0 ? 'Hyperbolic (Euler)' : 'Advection-Diffusion';
      C.setReadouts(ui.readouts, [
        { key: 'Regime', val: regime },
        { key: 'Shift c·t', val: C.fmt(cSpeed * simT, 2) },
        { key: 'Conservation', val: '∂ₜu + ∇·(uv) = ∂ₜu + (v·∇)u' }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (playing) {
        simT += dt * 0.45;
        if (simT > 3.0) simT = 0;
      }
      draw();
    });

    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 3. FDM LAB: Space-Time Stencil, CFL Blow-Up & Explicit vs Implicit Matrix (Slide 4)
   * ========================================================================= */

  registerLab('fdm-stencil-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 360, cursor: 'pointer' });
    const N = 24;
    let scheme = 'explicit-upwind';
    let cfl = 0.70;
    let u = [];
    let stepCount = 0;
    let playing = true;
    let accum = 0;
    let selectedNode = 10;

    function resetSim() {
      u = new Array(N);
      for (let i = 0; i < N; i++) u[i] = icValue(i / N, 'gaussian');
      stepCount = 0;
    }
    resetSim();

    C.createPillGroup(ui.toolbar, [
      { value: 'explicit-upwind', label: 'Explicit (A = I)' },
      { value: 'implicit-upwind', label: 'Implicit Upwind' },
      { value: 'implicit-central', label: 'Implicit Central' }
    ], scheme, function (v) { scheme = v; resetSim(); draw(); });

    const btnWrap = document.createElement('div');
    btnWrap.className = 'lab-btn-cluster';
    const playBtn = C.createActionBtn(btnWrap, 'Pause', function () {
      playing = !playing;
      playBtn.textContent = playing ? 'Pause' : 'Play';
    });
    C.createActionBtn(btnWrap, 'Step', function () { advanceStep(); draw(); });
    C.createActionBtn(btnWrap, 'Reset', function () { resetSim(); draw(); });
    ui.toolbar.appendChild(btnWrap);

    C.createSlider(ui.controls, {
      label: 'CFL number <i>ν = cΔt/Δx</i>',
      min: 0.15, max: 1.60, step: 0.05, value: cfl,
      format: function (v) { return C.fmt(v, 2); },
      onChange: function (v) { cfl = v; resetSim(); draw(); }
    });

    function buildFDMSystem() {
      const A = C.zeros(N, N);
      const B = C.zeros(N, N);
      for (let i = 0; i < N; i++) {
        const im = (i - 1 + N) % N;
        const ip = (i + 1) % N;
        if (scheme === 'explicit-upwind') {
          A[i][i] = 1;
          B[i][i] = 1 - cfl;
          B[i][im] = cfl;
        } else if (scheme === 'implicit-upwind') {
          A[i][i] = 1 + cfl;
          A[i][im] = -cfl;
          B[i][i] = 1;
        } else {
          A[i][i] = 1;
          A[i][ip] = 0.5 * cfl;
          A[i][im] = -0.5 * cfl;
          B[i][i] = 1;
        }
      }
      return { A: A, B: B };
    }

    function advanceStep() {
      const sys = buildFDMSystem();
      const rhs = C.matVec(sys.B, u);
      const next = scheme === 'explicit-upwind' ? rhs : (C.solveDenseLU(sys.A, rhs) || rhs);
      let maxVal = 0;
      for (let i = 0; i < N; i++) maxVal = Math.max(maxVal, Math.abs(next[i]));
      if (maxVal > 18 || !isFinite(maxVal)) {
        resetSim();
        return;
      }
      u = next;
      stepCount++;
      if (stepCount > 45) resetSim();
    }

    function draw() {
      const box = C.fitCanvas(ui.canvas, 340);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();
      const sys = buildFDMSystem();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const pad = 20;
      const matSize = Math.min(h - 62, w * 0.36, 220);
      const leftW = w - matSize - pad * 3;
      const plotX = pad + 26;
      const plotY = 30;
      const plotW = Math.max(160, leftW - 26);
      const plotH = Math.floor((h - 76) * 0.56);

      // TOP-LEFT: Solution profile u_i^n vs exact
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(plotX, plotY, plotW, plotH);

      // Exact curve (dashed)
      const shift = stepCount * cfl / N;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.withAlpha(pal.textMuted, 0.7);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let s = 0; s <= 120; s++) {
        const x = s / 120;
        const ue = icValue(x - shift, 'gaussian');
        const px = plotX + x * plotW;
        const py = plotY + plotH - C.clamp(0.15 + 0.72 * ue, 0.02, 0.98) * plotH;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // FDM discrete curve + nodes
      const unstable = scheme === 'explicit-upwind' && cfl > 1.001;
      const lineCol = unstable ? pal.cardinal : pal.teal;
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const px = plotX + (i / (N - 1)) * plotW;
        const py = plotY + plotH - C.clamp(0.15 + 0.72 * u[i], 0.02, 0.98) * plotH;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      for (let i = 0; i < N; i++) {
        const px = plotX + (i / (N - 1)) * plotW;
        const py = plotY + plotH - C.clamp(0.15 + 0.72 * u[i], 0.02, 0.98) * plotH;
        ctx.beginPath();
        ctx.arc(px, py, i === selectedNode ? 5.5 : 3.2, 0, Math.PI * 2);
        ctx.fillStyle = i === selectedNode ? pal.amber : lineCol;
        ctx.fill();
      }

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText('FDM nodes u_i^n  (step ' + stepCount + ')', plotX, plotY - 9);

      // BOTTOM-LEFT: Space-time stencil diagram (honoring PDF p.2!)
      const stY = plotY + plotH + 26;
      const stH = h - stY - 18;
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(plotX, stY, plotW, stH);

      const cx = plotX + plotW * 0.56;
      const dxPx = Math.min(plotW * 0.22, 66);
      const yTop = stY + stH * 0.30;
      const yBot = stY + stH * 0.74;

      // Grid lines
      ctx.strokeStyle = C.withAlpha(pal.border, 0.7);
      ctx.beginPath();
      ctx.moveTo(cx - dxPx * 1.18, yTop); ctx.lineTo(cx + dxPx * 1.18, yTop);
      ctx.moveTo(cx - dxPx * 1.18, yBot); ctx.lineTo(cx + dxPx * 1.18, yBot);
      ctx.stroke();

      // Stencil couplings
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.4;
      if (scheme === 'explicit-upwind') {
        ctx.beginPath();
        ctx.moveTo(cx - dxPx, yBot); ctx.lineTo(cx, yTop);
        ctx.moveTo(cx, yBot); ctx.lineTo(cx, yTop);
        ctx.stroke();
      } else if (scheme === 'implicit-upwind') {
        ctx.beginPath();
        ctx.moveTo(cx, yBot); ctx.lineTo(cx, yTop);
        ctx.stroke();
        ctx.strokeStyle = pal.cardinal;
        ctx.beginPath();
        ctx.moveTo(cx - dxPx, yTop); ctx.lineTo(cx, yTop);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx, yBot); ctx.lineTo(cx, yTop);
        ctx.stroke();
        ctx.strokeStyle = pal.cardinal;
        ctx.beginPath();
        ctx.moveTo(cx - dxPx, yTop); ctx.lineTo(cx + dxPx, yTop);
        ctx.stroke();
      }

      // Nodes in stencil
      function dotNode(x, y, col, r) {
        ctx.beginPath(); ctx.arc(x, y, r || 5.5, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
      }
      dotNode(cx, yBot, pal.teal, 5.5);
      if (scheme === 'explicit-upwind') dotNode(cx - dxPx, yBot, pal.teal, 5.5);
      dotNode(cx, yTop, pal.cardinal, 6);
      if (scheme !== 'explicit-upwind') dotNode(cx - dxPx, yTop, pal.cardinal, 5.5);
      if (scheme === 'implicit-central') dotNode(cx + dxPx, yTop, pal.cardinal, 5.5);

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.fillText('n+1', cx - dxPx * 1.18 - 10, yTop + 5);
      ctx.fillText('n', cx - dxPx * 1.18 - 10, yBot + 5);
      ctx.textAlign = 'center';
      ctx.fillText('i-1', cx - dxPx, yBot + 20);
      ctx.fillText('i', cx, yBot + 20);
      ctx.fillText('i+1', cx + dxPx, yBot + 20);

      // RIGHT: Live Matrix A
      const matX = w - matSize - pad;
      const matY = (h - matSize) * 0.5 + 8;
      drawMatrixGrid(ctx, sys.A, matX, matY, matSize, pal, { highlightRow: selectedNode });

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText('System A (' + N + '×' + N + ')', matX, matY - 10);

      const st = C.matrixStats(sys.A);
      const statusBadge = unstable
        ? { badge: 'Unstable (ν > 1)', tone: 'danger' }
        : (scheme === 'explicit-upwind'
          ? { badge: 'Stable · A = I (Trivial)', tone: 'safe' }
          : { badge: 'Unconditionally Stable · Solve A', tone: 'info' });

      C.setReadouts(ui.readouts, [
        statusBadge,
        { key: 'nnz(A)', val: String(st.nnz) },
        { key: 'Structure', val: scheme === 'explicit-upwind' ? 'Diagonal' : (scheme === 'implicit-upwind' ? 'Lower bidiag' : 'Tridiag') }
      ]);
    }

    ui.canvas.addEventListener('pointerdown', function (e) {
      const rect = ui.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const matSize = Math.min(rect.height - 62, rect.width * 0.36, 220);
      const plotX = 46;
      const plotW = Math.max(160, rect.width - matSize - 60 - 26);
      if (px >= plotX && px <= plotX + plotW) {
        selectedNode = C.clamp(Math.round(((px - plotX) / plotW) * (N - 1)), 0, N - 1);
        draw();
      }
    });

    api.registerAnimationLoop(function (dt) {
      if (playing) {
        accum += dt;
        if (accum >= 0.14) {
          accum = 0;
          advanceStep();
        }
      }
      draw();
    });

    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 4. FVM LAB: Control Volumes, Flux Cancellation & Stretched Mesh Conservation (Slide 5)
   * ========================================================================= */

  registerLab('fvm-flux-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 360, cursor: 'default' });
    const N = 16;
    let meshKind = 'stretched';
    let timeMode = 'explicit';
    let cfl = 0.55;
    let playing = true;
    let accum = 0;
    let stepCount = 0;
    let dx = [];
    let xFaces = [];
    let uFvm = [];
    let uFdm = [];
    let mass0 = 1;

    function buildMesh() {
      xFaces = [0];
      dx = [];
      let sumW = 0;
      const weights = [];
      for (let i = 0; i < N; i++) {
        const w = meshKind === 'uniform' ? 1 : (1 + 0.65 * Math.sin(2 * Math.PI * (i + 0.5) / N));
        weights.push(w);
        sumW += w;
      }
      for (let i = 0; i < N; i++) {
        const h = weights[i] / sumW;
        dx.push(h);
        xFaces.push(xFaces[xFaces.length - 1] + h);
      }
    }

    function resetSim() {
      buildMesh();
      uFvm = new Array(N);
      uFdm = new Array(N);
      mass0 = 0;
      for (let i = 0; i < N; i++) {
        const xc = 0.5 * (xFaces[i] + xFaces[i + 1]);
        const v = icValue(xc, 'gaussian');
        uFvm[i] = v;
        uFdm[i] = v;
        mass0 += v * dx[i];
      }
      stepCount = 0;
    }
    resetSim();

    C.createPillGroup(ui.toolbar, [
      { value: 'uniform', label: 'Uniform Mesh' },
      { value: 'stretched', label: 'Stretched Mesh' }
    ], meshKind, function (v) { meshKind = v; resetSim(); draw(); });

    C.createPillGroup(ui.toolbar, [
      { value: 'explicit', label: 'Explicit (A = I)' },
      { value: 'implicit', label: 'Implicit Flux A' }
    ], timeMode, function (v) { timeMode = v; resetSim(); draw(); });

    const btnWrap = document.createElement('div');
    btnWrap.className = 'lab-btn-cluster';
    const playBtn = C.createActionBtn(btnWrap, 'Pause', function () {
      playing = !playing;
      playBtn.textContent = playing ? 'Pause' : 'Play';
    });
    C.createActionBtn(btnWrap, 'Reset', function () { resetSim(); draw(); });
    ui.toolbar.appendChild(btnWrap);

    C.createSlider(ui.controls, {
      label: 'Max cell CFL <i>ν</i><sub>max</sub>',
      min: 0.20, max: 0.95, step: 0.05, value: cfl,
      format: function (v) { return C.fmt(v, 2); },
      onChange: function (v) { cfl = v; resetSim(); draw(); }
    });

    function buildFvmMatrix() {
      const minDx = Math.min.apply(null, dx);
      const dt = cfl * minDx; // c = 1
      const A = C.zeros(N, N);
      for (let i = 0; i < N; i++) {
        const im = (i - 1 + N) % N;
        const nu_i = dt / dx[i];
        if (timeMode === 'explicit') {
          A[i][i] = 1;
        } else {
          A[i][i] = 1 + nu_i;
          A[i][im] = -nu_i;
        }
      }
      return { A: A, dt: dt };
    }

    function advanceStep() {
      const sys = buildFvmMatrix();
      const dt = sys.dt;
      if (timeMode === 'explicit') {
        const nextFvm = new Array(N);
        const nextFdm = new Array(N);
        for (let i = 0; i < N; i++) {
          const im = (i - 1 + N) % N;
          // Exact conservative flux difference: (F_{i+1/2} - F_{i-1/2}) / dx_i
          const fluxR = uFvm[i];
          const fluxL = uFvm[im];
          nextFvm[i] = uFvm[i] - (dt / dx[i]) * (fluxR - fluxL);

          // Non-conservative pointwise upwind using center-to-center distance
          const xc = 0.5 * (xFaces[i] + xFaces[i + 1]);
          const xm = 0.5 * (xFaces[im] + xFaces[im + 1]);
          const dist = i === 0 ? (xc + (1 - xm)) : (xc - xm);
          nextFdm[i] = uFdm[i] - (dt / dist) * (uFdm[i] - uFdm[im]);
        }
        uFvm = nextFvm;
        uFdm = nextFdm;
      } else {
        uFvm = C.solveDenseLU(sys.A, uFvm) || uFvm;
        const Afdm = C.zeros(N, N);
        for (let i = 0; i < N; i++) {
          const im = (i - 1 + N) % N;
          const xc = 0.5 * (xFaces[i] + xFaces[i + 1]);
          const xm = 0.5 * (xFaces[im] + xFaces[im + 1]);
          const dist = i === 0 ? (xc + (1 - xm)) : (xc - xm);
          Afdm[i][i] = 1 + dt / dist;
          Afdm[i][im] = -dt / dist;
        }
        uFdm = C.solveDenseLU(Afdm, uFdm) || uFdm;
      }
      stepCount++;
      if (stepCount > 70) resetSim();
    }

    function draw() {
      const box = C.fitCanvas(ui.canvas, 340);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();
      const sys = buildFvmMatrix();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const pad = 20;
      const matSize = Math.min(h - 66, w * 0.32, 200);
      const plotX = pad + 22;
      const plotY = 30;
      const plotW = Math.max(180, w - matSize - pad * 3 - 22);
      const plotH = Math.floor((h - 86) * 0.62);

      // TOP-LEFT: Control volume piecewise-constant bars + face fluxes
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(plotX, plotY, plotW, plotH);

      for (let i = 0; i < N; i++) {
        const x0 = plotX + xFaces[i] * plotW;
        const bw = dx[i] * plotW;
        const bh = C.clamp(uFvm[i], 0, 1.2) * plotH * 0.80;
        const by = plotY + plotH - bh;
        ctx.fillStyle = C.withAlpha(pal.amber, 0.24);
        ctx.fillRect(x0, by, bw, bh);
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x0, by, bw, bh);
      }

      // Overlay naive FDM curve on stretched mesh to expose mass drift
      if (meshKind === 'stretched') {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          const xc = 0.5 * (xFaces[i] + xFaces[i + 1]);
          const px = plotX + xc * plotW;
          const py = plotY + plotH - C.clamp(uFdm[i], 0, 1.2) * plotH * 0.80;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText('Cell averages ū_i' + (meshKind === 'stretched' ? '  vs. dashed FDM' : '  (matches FDM)'), plotX, plotY - 9);

      // BOTTOM-LEFT: Telescoping interior flux diagram (honoring PDF p.4!)
      const stripY = plotY + plotH + 30;
      const stripH = 44;
      const showCells = 5;
      const startX = plotX + 36;
      const stripW = plotW - 72;
      const cw = stripW / showCells;

      for (let k = 0; k < showCells; k++) {
        const cx0 = startX + k * cw;
        ctx.fillStyle = k === 2 ? C.withAlpha(pal.amber, 0.16) : pal.surface;
        ctx.fillRect(cx0, stripY, cw, stripH);
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(cx0, stripY, cw, stripH);
        if (k > 0) {
          // Canceling face flux pair
          const fx = cx0;
          const midY = stripY + stripH * 0.5;
          C.drawArrow(ctx, fx - 14, midY - 6, fx + 14, midY - 6, pal.teal, 1.8, 7);
          C.drawArrow(ctx, fx + 14, midY + 6, fx - 14, midY + 6, C.withAlpha(pal.cardinal, 0.72), 1.8, 7);
        }
      }
      C.drawArrow(ctx, startX - 28, stripY + stripH * 0.5, startX - 4, stripY + stripH * 0.5, pal.cardinal, 2.2, 8);
      C.drawArrow(ctx, startX + stripW + 4, stripY + stripH * 0.5, startX + stripW + 28, stripY + stripH * 0.5, pal.cardinal, 2.2, 8);

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.fillText('Interior fluxes cancel ⇒ d/dt ∑ ū_i Δx_i = F_L − F_R', plotX + plotW * 0.5, stripY + stripH + 22);

      // RIGHT: Matrix A
      const matX = w - matSize - pad;
      const matY = (h - matSize) * 0.5 + 6;
      drawMatrixGrid(ctx, sys.A, matX, matY, matSize, pal, {});
      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText('Flux Matrix A', matX, matY - 10);

      let massFvm = 0, massFdm = 0;
      for (let i = 0; i < N; i++) {
        massFvm += uFvm[i] * dx[i];
        massFdm += uFdm[i] * dx[i];
      }
      const errFvm = Math.abs(massFvm - mass0) / mass0 * 100;
      const errFdm = Math.abs(massFdm - mass0) / mass0 * 100;

      C.setReadouts(ui.readouts, [
        { badge: 'FVM Mass Drift: ' + errFvm.toFixed(4) + '%', tone: 'safe' },
        { key: 'Pointwise FDM Drift', val: errFdm.toFixed(2) + '%' },
        { key: 'Matrix A', val: timeMode === 'explicit' ? 'I (explicit)' : 'M-matrix bidiag' }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (playing) {
        accum += dt;
        if (accum >= 0.13) {
          accum = 0;
          advanceStep();
        }
      }
      draw();
    });

    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 5. FEM LAB: Hat Basis, Consistent vs Lumped Mass M, Skew C & SUPG (Slide 6)
   * ========================================================================= */

  registerLab('fem-galerkin-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 360, cursor: 'pointer' });
    const N = 22;
    let massType = 'consistent';
    let stab = 'galerkin';
    let cfl = 0.65;
    let activeNode = 7;
    let u = [];
    let stepCount = 0;
    let playing = true;
    let accum = 0;

    function resetSim() {
      u = new Array(N);
      for (let i = 0; i < N; i++) u[i] = icValue(i / N, 'step');
      stepCount = 0;
    }
    resetSim();

    C.createPillGroup(ui.toolbar, [
      { value: 'consistent', label: 'Consistent M' },
      { value: 'lumped', label: 'Lumped M_L' }
    ], massType, function (v) { massType = v; resetSim(); draw(); });

    C.createPillGroup(ui.toolbar, [
      { value: 'galerkin', label: 'Galerkin' },
      { value: 'supg', label: '+ SUPG' }
    ], stab, function (v) { stab = v; resetSim(); draw(); });

    const btnWrap = document.createElement('div');
    btnWrap.className = 'lab-btn-cluster';
    const playBtn = C.createActionBtn(btnWrap, 'Pause', function () {
      playing = !playing;
      playBtn.textContent = playing ? 'Pause' : 'Play';
    });
    C.createActionBtn(btnWrap, 'Reset', function () { resetSim(); draw(); });
    ui.toolbar.appendChild(btnWrap);

    C.createSlider(ui.controls, {
      label: 'CFL <i>cΔt/h</i>',
      min: 0.20, max: 1.50, step: 0.05, value: cfl,
      format: function (v) { return C.fmt(v, 2); },
      onChange: function (v) { cfl = v; resetSim(); draw(); }
    });

    function getSystem() {
      return C.build1DPeriodicAdvection('fem', N, cfl, 0, {
        implicit: true,
        lumped: massType === 'lumped',
        supg: stab === 'supg'
      });
    }

    function advanceStep() {
      const sys = getSystem();
      const rhs = C.matVec(sys.B, u);
      u = C.solveDenseLU(sys.A, rhs) || u;
      stepCount++;
      if (stepCount > 45) resetSim();
    }

    function draw() {
      const box = C.fitCanvas(ui.canvas, 340);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();
      const sys = getSystem();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const pad = 18;
      const matSize = Math.min((h - 90) * 0.48, w * 0.28, 125);
      const leftW = w - matSize * 2 - pad * 4;
      const plotX = pad + 12;
      const plotY = 28;
      const plotW = Math.max(170, leftW - 12);
      const topH = Math.floor((h - 76) * 0.56);

      // TOP-LEFT: Backward Euler FEM profile vs exact top-hat
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(plotX, plotY, plotW, topH);

      const shift = stepCount * cfl / N;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.withAlpha(pal.textMuted, 0.7);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let s = 0; s <= 140; s++) {
        const x = s / 140;
        const ue = icValue(x - shift, 'step');
        const px = plotX + x * plotW;
        const py = plotY + topH - (0.18 + 0.66 * ue) * topH;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const px = plotX + (i / (N - 1)) * plotW;
        const py = plotY + topH - C.clamp(0.18 + 0.66 * u[i], 0.03, 0.97) * topH;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText('FEM u_h(x, t) · Step ' + stepCount, plotX, plotY - 8);

      // BOTTOM-LEFT: Interactive hat basis functions phi_i(x) (honoring PDF p.3!)
      const hatY = plotY + topH + 30;
      const hatH = h - hatY - 22;
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(plotX, hatY, plotW, hatH);

      const baseY = hatY + hatH - 14;
      const peakH = hatH - 28;
      for (let i = 0; i < N; i++) {
        const xL = plotX + ((i - 1) / (N - 1)) * plotW;
        const xC = plotX + (i / (N - 1)) * plotW;
        const xR = plotX + ((i + 1) / (N - 1)) * plotW;
        const isAct = i === activeNode;
        const isNbr = Math.abs(i - activeNode) === 1;
        ctx.strokeStyle = isAct ? pal.cardinal : isNbr ? pal.teal : C.withAlpha(pal.textMuted, 0.25);
        ctx.lineWidth = isAct ? 2.6 : isNbr ? 1.8 : 1.0;
        ctx.beginPath();
        if (i > 0) ctx.moveTo(xL, baseY); else ctx.moveTo(xC, baseY - peakH);
        ctx.lineTo(xC, baseY - peakH);
        if (i < N - 1) ctx.lineTo(xR, baseY);
        ctx.stroke();
      }
      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.cardinal;
      ctx.fillText('Test v = φ_' + (activeNode + 1) + '  (click node to inspect row)', plotX + 6, hatY - 8);

      // RIGHT: Three mini matrices M, C, and A = M/dt + c C
      const rightX = plotX + plotW + pad * 1.4;
      const mY = 30;
      drawMatrixGrid(ctx, sys.M, rightX, mY, matSize, pal, { highlightRow: activeNode, highlightColor: pal.teal });
      drawMatrixGrid(ctx, sys.C, rightX + matSize + pad, mY, matSize, pal, { highlightRow: activeNode, highlightColor: pal.blue });

      const aSize = Math.min(matSize * 1.38, h - mY - matSize - 52);
      const aX = rightX + (matSize * 2 + pad - aSize) * 0.5;
      const aY = mY + matSize + 38;
      drawMatrixGrid(ctx, sys.A, aX, aY, aSize, pal, { highlightRow: activeNode, highlightColor: pal.cardinal });

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.teal;
      ctx.fillText('M (SPD)', rightX, mY - 8);
      ctx.fillStyle = pal.blue;
      ctx.fillText('C (Skew)', rightX + matSize + pad, mY - 8);
      ctx.fillStyle = pal.cardinal;
      ctx.fillText('A = M/Δt + cC', aX, aY - 8);

      const stA = C.matrixStats(sys.A);
      C.setReadouts(ui.readouts, [
        { key: 'Mass M', val: massType === 'consistent' ? 'Tridiag [1/6, 4/6, 1/6]' : 'Diagonal M_L' },
        { key: '‖A − Aᵀ‖ / ‖A‖', val: C.fmt(stA.symRel, 2) },
        { badge: stab === 'supg' ? 'SUPG damped' : 'Pure Galerkin (dispersive)', tone: stab === 'supg' ? 'safe' : 'warn' }
      ]);
    }

    ui.canvas.addEventListener('pointerdown', function (e) {
      const rect = ui.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const pad = 18;
      const matSize = Math.min((rect.height - 90) * 0.48, rect.width * 0.28, 125);
      const plotX = pad + 12;
      const plotW = Math.max(170, rect.width - matSize * 2 - pad * 4 - 12);
      if (px >= plotX && px <= plotX + plotW) {
        activeNode = C.clamp(Math.round(((px - plotX) / plotW) * (N - 1)), 0, N - 1);
        draw();
      }
    });

    api.registerAnimationLoop(function (dt) {
      if (playing) {
        accum += dt;
        if (accum >= 0.14) {
          accum = 0;
          advanceStep();
        }
      }
      draw();
    });

    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 6. SIDE-BY-SIDE ARENA: FDM vs FVM vs FEM Matrix & Solution Compare (Slide 7)
   * ========================================================================= */

  registerLab('compare-arena-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 390, cursor: 'default' });
    let mode = '2d';
    let pe = 8.0;
    let implicit1D = true;

    C.createPillGroup(ui.toolbar, [
      { value: '2d', label: '2D Conv-Diff (5×5 Grid)' },
      { value: '1d', label: '1D Advection (Explicit vs Implicit)' }
    ], mode, function (v) { mode = v; draw(); });

    const implBtn = C.createActionBtn(ui.toolbar, '1D Time: Implicit', function () {
      implicit1D = !implicit1D;
      implBtn.textContent = implicit1D ? '1D Time: Implicit' : '1D Time: Explicit';
      draw();
    });

    C.createSlider(ui.controls, {
      label: 'Péclet / Advection strength <i>Pe</i>',
      min: 0, max: 30, step: 1, value: pe,
      format: function (v) { return C.fmt(v, 0); },
      onChange: function (v) { pe = v; draw(); }
    });

    function draw() {
      const box = C.fitCanvas(ui.canvas, 370);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      let cards;
      if (mode === '2d') {
        const m = 5;
        cards = [
          { name: 'FDM (5-pt)', color: pal.teal, A: C.build2DGridMatrix('fdm', m, pe, pe * 0.4), tag: 'Pointwise u_{i,j}' },
          { name: 'FVM (5-pt Flux)', color: pal.amber, A: C.build2DGridMatrix('fvm', m, pe, pe * 0.4), tag: 'Cell avg ū_{i,j}' },
          { name: 'FEM (9-pt Q1)', color: pal.cardinal, A: C.build2DGridMatrix('fem-q1', m, pe, pe * 0.4), tag: 'Nodal U_j' }
        ];
      } else {
        const N1 = 18;
        const cfl = 0.65;
        const diff = pe > 0 ? 0.25 / (1 + pe * 0.25) : 0.25;
        cards = [
          { name: 'FDM', color: pal.teal, A: C.build1DPeriodicAdvection('fdm', N1, cfl, diff, { implicit: implicit1D }).A, tag: implicit1D ? 'Implicit Bidiag' : 'Explicit A = I' },
          { name: 'FVM', color: pal.amber, A: C.build1DPeriodicAdvection('fvm', N1, cfl, diff, { implicit: implicit1D }).A, tag: implicit1D ? 'Flux Jacobian' : 'Explicit A = I' },
          { name: 'FEM (P1)', color: pal.cardinal, A: C.build1DPeriodicAdvection('fem', N1, cfl, diff, { implicit: implicit1D }).A, tag: implicit1D ? 'M/Δt + cC + κK' : 'Consistent Mass M' }
        ];
      }

      const gap = 22;
      const padX = 22;
      const colW = (w - padX * 2 - gap * 2) / 3;
      const matSize = Math.min(colW - 12, h - 135, 225);

      cards.forEach(function (card, idx) {
        const x0 = padX + idx * (colW + gap);
        const st = C.matrixStats(card.A);
        const symLabel = st.isSPD ? 'SPD' : (st.isSymmetric ? 'Sym' : 'Non-sym');

        // Header line
        ctx.fillStyle = card.color;
        ctx.fillRect(x0, 14, 7, 14);
        ctx.font = C.FONT_TITLE;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.fillText(card.name, x0 + 14, 27);

        ctx.font = C.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        ctx.fillText(card.tag, x0, 48);

        const mx = x0 + (colW - matSize) * 0.5;
        const my = 60;
        drawMatrixGrid(ctx, card.A, mx, my, matSize, pal, {});

        // Compact numeric metrics underneath
        const ly = my + matSize + 22;
        ctx.font = C.FONT_MONO;
        ctx.fillStyle = pal.text;
        ctx.fillText('nnz: ' + st.nnz + '   bw: ' + st.bandwidth, x0, ly);
        ctx.fillStyle = st.isSPD ? pal.teal : pal.amber;
        ctx.fillText(symLabel + '   κ₁ ≈ ' + C.fmtSci(st.cond1), x0, ly + 22);
      });

      const femSt = C.matrixStats(cards[2].A);
      const fdmSt = C.matrixStats(cards[0].A);
      C.setReadouts(ui.readouts, [
        { key: 'Matrix Size', val: fdmSt.n + ' × ' + fdmSt.n },
        { key: 'FDM / FVM nnz', val: String(fdmSt.nnz) },
        { key: 'FEM nnz', val: String(femSt.nnz) + ' (' + C.fmt(femSt.nnz / Math.max(1, fdmSt.nnz), 2) + '×)' },
        { badge: pe === 0 ? 'Pure Diffusion → SPD (CG / Cholesky)' : 'Convection Active → Non-sym (GMRES / LU)', tone: pe === 0 ? 'safe' : 'warn' }
      ]);
    }

    draw();
    return { onResize: draw, onThemeChange: draw };
  });
})();
