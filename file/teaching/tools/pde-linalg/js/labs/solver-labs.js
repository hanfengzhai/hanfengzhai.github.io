(function () {
  'use strict';

  const DECK = (window.PDELA = window.PDELA || {});
  const C = DECK.core;
  const registerLab = function (id, fn) {
    if (typeof DECK.registerLab === 'function') DECK.registerLab(id, fn);
    else { DECK.labs = DECK.labs || {}; DECK.labs[id] = fn; }
  };

  /* =========================================================================
   * 7. SPARSE STORAGE LAB: Mesh <-> Matrix <-> COO / CSR (PETSc AIJ) / CSC (Slide 8)
   * ========================================================================= */

  registerLab('sparse-storage-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 370, cursor: 'pointer' });
    let stencil = 'fdm';
    let format = 'csr';
    let m = 3;
    let activeRow = 4;

    C.createPillGroup(ui.toolbar, [
      { value: 'fdm', label: '5-pt FDM / FVM' },
      { value: 'fem-q1', label: '9-pt FEM Q1' }
    ], stencil, function (v) { stencil = v; draw(); });

    C.createPillGroup(ui.toolbar, [
      { value: 'csr', label: 'CSR (PETSc AIJ)' },
      { value: 'coo', label: 'COO (Triplets)' },
      { value: 'csc', label: 'CSC (Col-major)' }
    ], format, function (v) { format = v; draw(); });

    C.createSlider(ui.controls, {
      label: 'Grid <i>m × m</i>',
      min: 3, max: 4, step: 1, value: m,
      format: function (v) { return v + '×' + v + ' (N=' + (v * v) + ')'; },
      onChange: function (v) { m = Math.round(v); activeRow = Math.min(activeRow, m * m - 1); draw(); }
    });

    function getGeom(w, h) {
      const pad = 18;
      const topH = Math.floor((h - 40) * 0.56);
      const meshS = Math.min(topH - 26, w * 0.34, 170);
      const matS = Math.min(topH - 26, w * 0.42, 185);
      const xMesh = pad + 8;
      const yMesh = 34;
      const xMat = xMesh + meshS + Math.max(36, (w - pad * 2 - meshS - matS) * 0.45);
      const yMat = 34;
      const arrY = Math.max(yMesh + meshS, yMat + matS) + 34;
      return { pad: pad, meshS: meshS, matS: matS, xMesh: xMesh, yMesh: yMesh, xMat: xMat, yMat: yMat, arrY: arrY };
    }

    function draw() {
      const box = C.fitCanvas(ui.canvas, 355);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const A = C.build2DGridMatrix(stencil, m, 0, 0);
      const sp = C.denseToSparseFormats(A);
      const N = sp.n;
      const G = getGeom(w, h);

      // TOP-LEFT: Interactive 2D mesh nodes
      const cellM = G.meshS / (m - 1);
      ctx.strokeStyle = C.withAlpha(pal.border, 0.9);
      ctx.lineWidth = 1.2;
      for (let iy = 0; iy < m; iy++) {
        for (let ix = 0; ix < m; ix++) {
          const px = G.xMesh + ix * cellM;
          const py = G.yMesh + iy * cellM;
          if (ix < m - 1) {
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + cellM, py); ctx.stroke();
          }
          if (iy < m - 1) {
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + cellM); ctx.stroke();
          }
          if (stencil === 'fem-q1' && ix < m - 1 && iy < m - 1) {
            ctx.strokeStyle = C.withAlpha(pal.border, 0.4);
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + cellM, py + cellM); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(px + cellM, py); ctx.lineTo(px, py + cellM); ctx.stroke();
            ctx.strokeStyle = C.withAlpha(pal.border, 0.9);
          }
        }
      }

      const hx = G.xMesh + (activeRow % m) * cellM;
      const hy = G.yMesh + Math.floor(activeRow / m) * cellM;
      for (let j = 0; j < N; j++) {
        if (Math.abs(A[activeRow][j]) <= 1e-12) continue;
        const jx = G.xMesh + (j % m) * cellM;
        const jy = G.yMesh + Math.floor(j / m) * cellM;
        if (j !== activeRow) {
          ctx.strokeStyle = pal.amber;
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(jx, jy); ctx.stroke();
        }
      }
      for (let id = 0; id < N; id++) {
        const px = G.xMesh + (id % m) * cellM;
        const py = G.yMesh + Math.floor(id / m) * cellM;
        const coupled = Math.abs(A[activeRow][id]) > 1e-12;
        ctx.beginPath();
        ctx.arc(px, py, id === activeRow ? 7 : coupled ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fillStyle = id === activeRow ? pal.cardinal : coupled ? pal.amber : pal.surface2;
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText('Mesh (click node ' + activeRow + ')', G.xMesh, G.yMesh - 12);

      // TOP-RIGHT: Matrix A with active row/col highlight
      const cellA = G.matS / N;
      ctx.fillStyle = pal.surface;
      ctx.fillRect(G.xMat, G.yMat, G.matS, G.matS);
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const v = A[i][j];
          if (Math.abs(v) <= 1e-12) continue;
          const isAct = format === 'csc' ? (j === activeRow) : (i === activeRow);
          ctx.fillStyle = isAct ? pal.cardinal : C.withAlpha(pal.teal, 0.55);
          ctx.fillRect(G.xMat + j * cellA + 1, G.yMat + i * cellA + 1, Math.max(2, cellA - 2), Math.max(2, cellA - 2));
        }
      }
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 1.8;
      if (format === 'csc') {
        ctx.strokeRect(G.xMat + activeRow * cellA, G.yMat, cellA, G.matS);
      } else {
        ctx.strokeRect(G.xMat, G.yMat + activeRow * cellA, G.matS, cellA);
      }
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(G.xMat, G.yMat, G.matS, G.matS);

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.fillText('A (' + N + '×' + N + ', nnz=' + sp.nnz + ')', G.xMat, G.yMat - 12);

      // BOTTOM: Interactive Sparse Array Strips (row_ptr / col_idx / val)
      const startK = format === 'csc' ? sp.csc.colPtr[activeRow] : sp.csr.rowPtr[activeRow];
      const endK = format === 'csc' ? sp.csc.colPtr[activeRow + 1] : sp.csr.rowPtr[activeRow + 1];

      function drawStrip(label, arr, yPos, hlStart, hlEnd, isPtr) {
        const labelW = 92;
        const availW = w - G.pad * 2 - labelW;
        const maxSlots = Math.min(arr.length, Math.max(12, Math.floor(availW / 32)));
        const slotW = Math.min(40, availW / maxSlots);
        const boxH = 26;

        ctx.font = C.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'left';
        ctx.fillText(label, G.pad, yPos + 18);

        // Window around highlighted slice if array is long
        let offset = 0;
        if (arr.length > maxSlots) {
          offset = C.clamp(Math.floor((hlStart + hlEnd) * 0.5 - maxSlots * 0.5), 0, arr.length - maxSlots);
        }

        for (let s = 0; s < maxSlots; s++) {
          const idx = offset + s;
          if (idx >= arr.length) break;
          const sx = G.pad + labelW + s * slotW;
          const inRange = isPtr ? (idx === activeRow || idx === activeRow + 1) : (idx >= hlStart && idx < hlEnd);
          ctx.fillStyle = inRange ? C.withAlpha(pal.cardinal, 0.24) : pal.surface;
          ctx.fillRect(sx, yPos, slotW - 2, boxH);
          ctx.strokeStyle = inRange ? pal.cardinal : pal.border;
          ctx.lineWidth = inRange ? 1.6 : 1;
          ctx.strokeRect(sx, yPos, slotW - 2, boxH);

          ctx.font = C.FONT_MONO;
          ctx.fillStyle = inRange ? pal.text : pal.textMuted;
          ctx.textAlign = 'center';
          const raw = arr[idx];
          const txt = typeof raw === 'number' && !Number.isInteger(raw) ? C.fmt(raw, 1) : String(raw);
          ctx.fillText(txt, sx + (slotW - 2) * 0.5, yPos + 18);
        }
      }

      if (format === 'csr') {
        drawStrip('row_ptr', sp.csr.rowPtr, G.arrY, activeRow, activeRow + 2, true);
        drawStrip('col_idx', sp.csr.colIdx, G.arrY + 34, startK, endK, false);
        drawStrip('val', sp.csr.vals, G.arrY + 68, startK, endK, false);
      } else if (format === 'coo') {
        drawStrip('row[]', sp.coo.rows, G.arrY, startK, endK, false);
        drawStrip('col[]', sp.coo.cols, G.arrY + 34, startK, endK, false);
        drawStrip('val[]', sp.coo.vals, G.arrY + 68, startK, endK, false);
      } else {
        drawStrip('col_ptr', sp.csc.colPtr, G.arrY, activeRow, activeRow + 2, true);
        drawStrip('row_idx', sp.csc.rowIdx, G.arrY + 34, startK, endK, false);
        drawStrip('val', sp.csc.vals, G.arrY + 68, startK, endK, false);
      }

      // Compute 1M-DOF memory comparison (float64 = 8B, int32 = 4B)
      const nnzPerRow = stencil === 'fdm' ? 5 : 9;
      const csrMB = ((nnzPerRow * 12 + 4) * 1e6) / (1024 * 1024);
      const denseTB = (8 * 1e12) / (1024 * 1024 * 1024 * 1024);

      C.setReadouts(ui.readouts, [
        { key: 'Active Slice', val: '[' + startK + '..' + endK + ') (' + (endK - startK) + ' nnz)' },
        { key: 'At N = 10⁶ · Dense', val: C.fmt(denseTB, 1) + ' TB' },
        { badge: 'CSR / PETSc AIJ: ' + C.fmt(csrMB, 0) + ' MB', tone: 'safe' }
      ]);
    }

    ui.canvas.addEventListener('pointerdown', function (e) {
      const rect = ui.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const G = getGeom(rect.width, rect.height);
      const N = m * m;
      if (px >= G.xMesh - 16 && px <= G.xMesh + G.meshS + 16 && py >= G.yMesh - 16 && py <= G.yMesh + G.meshS + 16) {
        const cellM = G.meshS / (m - 1);
        const ix = C.clamp(Math.round((px - G.xMesh) / cellM), 0, m - 1);
        const iy = C.clamp(Math.round((py - G.yMesh) / cellM), 0, m - 1);
        activeRow = iy * m + ix;
        draw();
      } else if (px >= G.xMat && px <= G.xMat + G.matS && py >= G.yMat && py <= G.yMat + G.matS) {
        const idx = format === 'csc'
          ? Math.floor(((px - G.xMat) / G.matS) * N)
          : Math.floor(((py - G.yMat) / G.matS) * N);
        activeRow = C.clamp(idx, 0, N - 1);
        draw();
      }
    });

    draw();
    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 8. LU & CHOLESKY STEPPER LAB (Slide 9)
   * ========================================================================= */

  registerLab('lu-cholesky-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 365, cursor: 'default' });
    let matSource = 'fem-spd';
    let factorKind = 'lu';
    let stepIdx = 0;
    let steps = [];
    let currentA = [];

    function rebuild() {
      if (matSource === 'fem-spd') {
        currentA = C.build2DGridMatrix('fdm', 3, 0, 0); // 9x9 SPD 2D Laplacian
      } else if (matSource === 'adv-nonsym') {
        currentA = C.build2DGridMatrix('fdm', 3, 18, 6); // 9x9 non-symmetric advection-diffusion
      } else {
        // 8x8 symmetric indefinite saddle-point block (0 on pressure diag!)
        currentA = [
          [ 4, -1,  0, -1,  0,  0,  1,  0],
          [-1,  4, -1,  0, -1,  0, -1,  1],
          [ 0, -1,  4,  0,  0, -1,  0, -1],
          [-1,  0,  0,  4, -1,  0,  1,  0],
          [ 0, -1,  0, -1,  4, -1, -1,  1],
          [ 0,  0, -1,  0, -1,  4,  0, -1],
          [ 1, -1,  0,  1, -1,  0,  0,  0],
          [ 0,  1, -1,  0,  1, -1,  0,  0]
        ];
      }
      steps = factorKind === 'cholesky'
        ? C.choleskyTrace(currentA)
        : C.luTrace(currentA, factorKind === 'lu');
      stepIdx = Math.min(steps.length - 1, Math.max(0, Math.min(stepIdx, steps.length - 1)));
      stepSlider.setRange(0, Math.max(1, steps.length - 1), 1);
      stepSlider.setValue(stepIdx);
    }

    C.createPillGroup(ui.toolbar, [
      { value: 'fem-spd', label: 'SPD Laplacian' },
      { value: 'adv-nonsym', label: 'Non-Sym Adv' },
      { value: 'saddle', label: 'Indefinite Saddle' }
    ], matSource, function (v) { matSource = v; stepIdx = 0; rebuild(); draw(); });

    C.createPillGroup(ui.toolbar, [
      { value: 'lu', label: 'PA = LU (Pivot)' },
      { value: 'lu-nopiv', label: 'A = LU (No Pivot)' },
      { value: 'cholesky', label: 'Cholesky LLᵀ' }
    ], factorKind, function (v) { factorKind = v; stepIdx = 0; rebuild(); draw(); });

    const btnWrap = document.createElement('div');
    btnWrap.className = 'lab-btn-cluster';
    C.createActionBtn(btnWrap, 'Step +1', function () {
      stepIdx = (stepIdx + 1) % steps.length;
      stepSlider.setValue(stepIdx);
      draw();
    });
    C.createActionBtn(btnWrap, 'End', function () {
      stepIdx = steps.length - 1;
      stepSlider.setValue(stepIdx);
      draw();
    });
    ui.toolbar.appendChild(btnWrap);

    const stepSlider = C.createSlider(ui.controls, {
      label: 'Elimination pivot step <i>k</i>',
      min: 0, max: 9, step: 1, value: 0,
      format: function (v) { return v === 0 ? 'Initial A' : 'k = ' + v; },
      onChange: function (v) { stepIdx = Math.round(v); draw(); }
    });

    rebuild();
    stepIdx = Math.min(3, steps.length - 1);
    stepSlider.setValue(stepIdx);

    function drawFactorMatrix(ctx, M, fillMask, x, y, size, pal, activeK, kind) {
      const n = M.length;
      const cell = size / n;
      let maxAbs = 1;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) maxAbs = Math.max(maxAbs, Math.abs(M[i][j]));
      }

      ctx.fillStyle = pal.surface;
      ctx.fillRect(x, y, size, size);

      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const v = M[i][j];
          const isFill = fillMask && fillMask[i][j] === 1 && Math.abs(v) > 1e-12;
          if (Math.abs(v) <= 1e-12) continue;
          const cx = x + j * cell;
          const cy = y + i * cell;
          if (isFill) {
            ctx.fillStyle = pal.amber;
          } else if (kind === 'L') {
            ctx.fillStyle = i === j ? C.withAlpha(pal.teal, 0.88) : C.withAlpha(pal.teal, 0.35 + 0.55 * Math.min(1, Math.abs(v) / maxAbs));
          } else {
            ctx.fillStyle = C.withAlpha(pal.cardinal, 0.30 + 0.65 * Math.min(1, Math.abs(v) / maxAbs));
          }
          ctx.fillRect(cx + 1.5, cy + 1.5, cell - 3, cell - 3);
        }
      }

      if (activeK >= 0 && activeK < n) {
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 2;
        if (kind === 'L') {
          ctx.strokeRect(x + activeK * cell, y + activeK * cell, cell, (n - activeK) * cell);
        } else {
          ctx.strokeRect(x + activeK * cell, y + activeK * cell, (n - activeK) * cell, (n - activeK) * cell);
        }
      }

      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, size, size);
    }

    function draw() {
      const box = C.fitCanvas(ui.canvas, 345);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();
      const st = steps[stepIdx] || steps[0];

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const pad = 22;
      const gap = 28;
      const matSize = Math.min((w - pad * 2 - gap) * 0.48, h - 86, 235);
      const totalW = matSize * 2 + gap;
      const xL = (w - totalW) * 0.5;
      const xR = xL + matSize + gap;
      const yM = 40;

      if (factorKind === 'cholesky') {
        const LT = C.transpose(st.L);
        const fillT = C.transpose(st.fillMask);
        drawFactorMatrix(ctx, st.L, st.fillMask, xL, yM, matSize, pal, st.k, 'L');
        drawFactorMatrix(ctx, LT, fillT, xR, yM, matSize, pal, st.k, 'U');
        ctx.font = C.FONT_MONO;
        ctx.fillStyle = pal.teal;
        ctx.textAlign = 'left';
        ctx.fillText('Lower factor L', xL, yM - 12);
        ctx.fillStyle = pal.cardinal;
        ctx.fillText('Transpose Lᵀ', xR, yM - 12);
      } else {
        drawFactorMatrix(ctx, st.L, st.fillMask, xL, yM, matSize, pal, st.k, 'L');
        drawFactorMatrix(ctx, st.U, st.fillMask, xR, yM, matSize, pal, st.k, 'U');
        ctx.font = C.FONT_MONO;
        ctx.fillStyle = pal.teal;
        ctx.textAlign = 'left';
        ctx.fillText('Multipliers L', xL, yM - 12);
        ctx.fillStyle = pal.cardinal;
        ctx.fillText('Schur / Upper U', xR, yM - 12);
      }

      // Legend line at bottom
      const legY = yM + matSize + 28;
      ctx.font = C.FONT_MONO;
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.amber;
      ctx.fillRect(xL, legY - 12, 12, 12);
      ctx.fillStyle = pal.text;
      ctx.fillText('Fill-in (new nonzeros where A_ij = 0)', xL + 18, legY);

      if (st.failed) {
        const bx = xL - 4;
        const by = yM + matSize * 0.36;
        const bw = totalW + 8;
        const bh = 50;
        ctx.fillStyle = C.withAlpha(pal.bg, 0.94);
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = C.withAlpha(pal.cardinal, 0.16);
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(bx, by, bw, bh);
        ctx.font = C.FONT_MONO_BOLD;
        ctx.fillStyle = pal.cardinal;
        ctx.textAlign = 'center';
        ctx.fillText('BREAKDOWN at k=' + (st.k + 1) + ': ' + (st.reason || 'Zero pivot: enable pivoting!'), w * 0.5, by + 31);
      }

      let fillTotal = 0;
      for (let i = 0; i < st.fillMask.length; i++) {
        for (let j = 0; j < st.fillMask.length; j++) if (st.fillMask[i][j]) fillTotal++;
      }

      const status = st.failed
        ? { badge: 'Factorization Failed', tone: 'danger' }
        : (st.swapped ? { badge: 'Row Swap P (row ' + (st.k + 1) + ' ↔ ' + (st.pivRow + 1) + ')', tone: 'warn' }
          : { badge: factorKind === 'cholesky' ? '½ Flops · SPD' : 'Active Pivot k=' + (st.k + 1), tone: 'safe' });

      C.setReadouts(ui.readouts, [
        status,
        { key: 'Fill-in entries', val: String(fillTotal) },
        { key: 'Flops', val: String(st.flops) }
      ]);
    }

    draw();
    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 9. QR FACTORIZATION & ORTHOGONALITY STABILITY LAB (Slide 10)
   * ========================================================================= */

  registerLab('qr-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 365, cursor: 'default' });
    let mode = 'householder';
    let stepIdx = 0;
    let logKappa = 5;

    // 6x6 banded non-symmetric PDE-like matrix for step-by-step QR
    const A0 = [
      [ 3.0, -1.0,  0.0, -0.4,  0.0,  0.0],
      [-1.4,  3.2, -0.9,  0.0, -0.4,  0.0],
      [ 0.0, -1.4,  3.2,  0.0,  0.0, -0.4],
      [-0.8,  0.0,  0.0,  3.0, -1.0,  0.0],
      [ 0.0, -0.8,  0.0, -1.4,  3.2, -0.9],
      [ 0.0,  0.0, -0.8,  0.0, -1.4,  3.2]
    ];
    const hhSteps = C.qrHouseholderTrace(A0);
    const gvSteps = C.qrGivensTrace(A0);

    // Precompute stability curves across log10(kappa) = 1..8
    const stabilityData = [];
    for (let lk = 1; lk <= 8; lk += 0.5) {
      const res = C.orthogonalityLossBenchmark(6, lk);
      stabilityData.push({ lk: lk, cgs: res.cgs, mgs: res.mgs, hh: res.hh });
    }

    C.createPillGroup(ui.toolbar, [
      { value: 'householder', label: 'Householder QR' },
      { value: 'givens', label: 'Givens Rotations' },
      { value: 'stability', label: 'CGS vs MGS vs HH' }
    ], mode, function (v) {
      mode = v;
      if (mode === 'householder') {
        stepIdx = Math.min(stepIdx, hhSteps.length - 1);
        slider.setRange(0, hhSteps.length - 1, 1);
        slider.setValue(stepIdx);
        slider.wrap.querySelector('span').innerHTML = 'Reflector step <i>k</i>';
      } else if (mode === 'givens') {
        stepIdx = Math.min(stepIdx, gvSteps.length - 1);
        slider.setRange(0, gvSteps.length - 1, 1);
        slider.setValue(stepIdx);
        slider.wrap.querySelector('span').innerHTML = 'Rotation step <i>k</i>';
      } else {
        slider.setRange(1, 8, 0.5);
        slider.setValue(logKappa);
        slider.wrap.querySelector('span').innerHTML = 'Condition number <i>log₁₀ κ(A)</i>';
      }
      draw();
    });

    const stepBtn = C.createActionBtn(ui.toolbar, 'Step +1', function () {
      if (mode === 'stability') return;
      const arr = mode === 'householder' ? hhSteps : gvSteps;
      stepIdx = (stepIdx + 1) % arr.length;
      slider.setValue(stepIdx);
      draw();
    });

    const slider = C.createSlider(ui.controls, {
      label: 'Reflector step <i>k</i>',
      min: 0, max: hhSteps.length - 1, step: 1, value: 2,
      format: function (v) {
        return mode === 'stability' ? '10^' + C.fmt(v, 1) : (v === 0 ? 'Start' : 'k = ' + Math.round(v));
      },
      onChange: function (v) {
        if (mode === 'stability') logKappa = v;
        else stepIdx = Math.round(v);
        draw();
      }
    });
    stepIdx = 2;

    function draw() {
      const box = C.fitCanvas(ui.canvas, 345);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      if (mode === 'stability') {
        stepBtn.style.display = 'none';
        const padL = 72, padR = 26, padT = 36, padB = 46;
        const pw = w - padL - padR;
        const ph = h - padT - padB;

        ctx.strokeStyle = pal.border;
        ctx.strokeRect(padL, padT, pw, ph);

        // Log y-axis from -16 to 0
        const yMap = function (val) {
          const lv = C.clamp(Math.log10(Math.max(1e-16, val)), -16, 0.5);
          return padT + ph * (1 - (lv + 16) / 16.5);
        };
        const xMap = function (lk) {
          return padL + ((lk - 1) / 7) * pw;
        };

        // Horizontal grid ticks
        ctx.font = C.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        [-15, -10, -5, 0].forEach(function (exp) {
          const yy = yMap(Math.pow(10, exp));
          ctx.strokeStyle = pal.grid;
          ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + pw, yy); ctx.stroke();
          ctx.fillText('10^' + exp, padL - 8, yy + 5);
        });

        const series = [
          { key: 'cgs', color: pal.cardinal, label: 'Classical GS (O(ε κ²))' },
          { key: 'mgs', color: pal.amber, label: 'Modified GS (O(ε κ))' },
          { key: 'hh', color: pal.teal, label: 'Householder QR (O(ε))' }
        ];

        series.forEach(function (s, si) {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          stabilityData.forEach(function (pt, idx) {
            const px = xMap(pt.lk);
            const py = yMap(pt[s.key]);
            if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          });
          ctx.stroke();

          ctx.fillStyle = s.color;
          ctx.textAlign = 'left';
          ctx.fillText(s.label, padL + 12, padT + 22 + si * 22);
        });

        // Vertical cursor at current logKappa
        const cx = xMap(logKappa);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx, padT); ctx.lineTo(cx, padT + ph); ctx.stroke();
        ctx.restore();

        const cur = C.orthogonalityLossBenchmark(6, logKappa);
        ctx.font = C.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'center';
        ctx.fillText('Condition number log₁₀ κ(A)', padL + pw * 0.5, h - 12);
        ctx.textAlign = 'left';
        ctx.fillStyle = pal.text;
        ctx.fillText('Orthogonality loss ‖QᵀQ − I‖_F', padL, padT - 12);

        C.setReadouts(ui.readouts, [
          { key: 'CGS err', val: C.fmtSci(cur.cgs) },
          { key: 'MGS err', val: C.fmtSci(cur.mgs) },
          { badge: 'Householder: ' + C.fmtSci(cur.hh), tone: 'safe' }
        ]);
        return;
      }

      stepBtn.style.display = '';
      const arr = mode === 'householder' ? hhSteps : gvSteps;
      const st = arr[Math.min(stepIdx, arr.length - 1)];
      const n = A0.length;
      const pad = 22;
      const gap = 30;
      const matS = Math.min((w - pad * 2 - gap) * 0.46, h - 84, 225);
      const xQ = (w - (matS * 2 + gap)) * 0.5;
      const xR = xQ + matS + gap;
      const yM = 40;
      const cell = matS / n;

      function drawDenseHeat(M, x0, y0, title, accentCol, hlType) {
        let maxV = 1;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) maxV = Math.max(maxV, Math.abs(M[i][j]));
        ctx.fillStyle = pal.surface;
        ctx.fillRect(x0, y0, matS, matS);

        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            const v = M[i][j];
            if (Math.abs(v) <= 1e-10) continue;
            ctx.fillStyle = C.signedColor(v, maxV, pal);
            ctx.fillRect(x0 + j * cell + 1.5, y0 + i * cell + 1.5, cell - 3, cell - 3);
            if (cell >= 28) {
              ctx.font = C.FONT_MONO;
              ctx.fillStyle = Math.abs(v) > maxV * 0.45 ? pal.white : pal.text;
              ctx.textAlign = 'center';
              ctx.fillText(C.fmt(v, 1), x0 + (j + 0.5) * cell, y0 + (i + 0.65) * cell);
            }
          }
        }
        if (hlType === 'R' && mode === 'householder' && st.activeCol >= 0) {
          ctx.strokeStyle = pal.amber;
          ctx.lineWidth = 2;
          ctx.strokeRect(x0 + st.activeCol * cell, y0 + st.activeCol * cell, cell, (n - st.activeCol) * cell);
        }
        if (hlType === 'R' && mode === 'givens' && st.pair) {
          ctx.strokeStyle = pal.amber;
          ctx.lineWidth = 2;
          ctx.strokeRect(x0, y0 + st.pair[0] * cell, matS, cell * 2);
        }
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(x0, y0, matS, matS);

        ctx.font = C.FONT_MONO;
        ctx.fillStyle = accentCol;
        ctx.textAlign = 'left';
        ctx.fillText(title, x0, y0 - 12);
      }

      drawDenseHeat(st.Q, xQ, yM, 'Orthogonal Q  (QᵀQ = I)', pal.teal, 'Q');
      drawDenseHeat(st.R, xR, yM, 'Upper Triangular R', pal.cardinal, 'R');

      const QR = C.matMul(st.Q, st.R);
      let res2 = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) res2 += Math.pow(A0[i][j] - QR[i][j], 2);
      const recErr = Math.sqrt(res2);

      C.setReadouts(ui.readouts, [
        { key: '‖QᵀQ − I‖_F', val: C.fmtSci(st.orthoErr) },
        { key: '‖A − QR‖_F', val: C.fmtSci(recErr) },
        { badge: mode === 'householder' ? 'Dense Column Reflector' : 'Sparse Pairwise Rotation', tone: 'info' }
      ]);
    }

    draw();
    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 10. FILL-IN & REORDERING STUDIO: Natural vs RCM vs AMD vs ND (Slide 11)
   * ========================================================================= */

  registerLab('reordering-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 390, cursor: 'default' });
    let ordering = 'nd';
    let stencil = 'fdm';
    let m = 6;

    C.createPillGroup(ui.toolbar, [
      { value: 'natural', label: 'Natural' },
      { value: 'rcm', label: 'RCM' },
      { value: 'amd', label: 'Min-Degree (AMD)' },
      { value: 'nd', label: 'Nested Dissection (ND)' }
    ], ordering, function (v) { ordering = v; draw(); });

    C.createPillGroup(ui.toolbar, [
      { value: 'fdm', label: '5-pt FDM / FVM' },
      { value: 'fem-q1', label: '9-pt FEM Q1' }
    ], stencil, function (v) { stencil = v; draw(); });

    C.createSlider(ui.controls, {
      label: '2D Mesh <i>m × m</i>',
      min: 5, max: 8, step: 1, value: m,
      format: function (v) { return v + '×' + v + ' (N=' + (v * v) + ')'; },
      onChange: function (v) { m = Math.round(v); draw(); }
    });

    function computeAllOrderings() {
      const A = C.build2DGridMatrix(stencil, m, 0, 0);
      const N = m * m;
      const natPerm = [];
      for (let i = 0; i < N; i++) natPerm.push(i);
      const rcmPerm = C.rcmOrdering(A);
      const amdPerm = C.minDegreeOrdering(A);
      const ndRes = C.nestedDissectionOrdering(m);

      const map = {
        natural: { label: 'Natural', flag: 'natural', perm: natPerm, levels: null },
        rcm: { label: 'RCM', flag: 'rcm', perm: rcmPerm, levels: null },
        amd: { label: 'AMD', flag: 'amd', perm: amdPerm, levels: null },
        nd: { label: 'ND', flag: 'nd', perm: ndRes.perm, levels: ndRes.levels }
      };
      Object.keys(map).forEach(function (k) {
        const Ap = C.permuteSymmetric(A, map[k].perm);
        map[k].fill = C.symbolicFactorFill(Ap);
      });
      return map;
    }

    function draw() {
      const box = C.fitCanvas(ui.canvas, 370);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const all = computeAllOrderings();
      const cur = all[ordering];
      const N = m * m;

      // Inverse perm: invPerm[origNode] = elimination index 0..N-1
      const invPerm = new Array(N);
      for (let i = 0; i < N; i++) invPerm[cur.perm[i]] = i;

      const pad = 22;
      const gap = 28;
      const panelSize = Math.min((w - pad * 2 - gap * 2) * 0.34, h - 82, 240);
      const xGraph = pad;
      const yTop = 42;
      const xMat = xGraph + panelSize + gap;
      const xBar = xMat + panelSize + gap;
      const barW = Math.max(170, w - xBar - pad);

      // PANEL 1: Numbered 2D elimination graph
      const cellG = panelSize / (m - 1);
      ctx.strokeStyle = C.withAlpha(pal.border, 0.85);
      ctx.lineWidth = 1.2;
      for (let iy = 0; iy < m; iy++) {
        for (let ix = 0; ix < m; ix++) {
          const px = xGraph + ix * cellG;
          const py = yTop + iy * cellG;
          if (ix < m - 1) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + cellG, py); ctx.stroke(); }
          if (iy < m - 1) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + cellG); ctx.stroke(); }
        }
      }
      for (let iy = 0; iy < m; iy++) {
        for (let ix = 0; ix < m; ix++) {
          const orig = iy * m + ix;
          const ord = invPerm[orig];
          const t = ord / Math.max(1, N - 1);
          const px = xGraph + ix * cellG;
          const py = yTop + iy * cellG;
          const rgb = C.mixRgb(C.parseColorRgb(pal.teal), C.parseColorRgb(pal.cardinal), t);
          ctx.beginPath();
          ctx.arc(px, py, m <= 5 ? 12 : 8.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
          ctx.fill();
          if (m <= 5) {
            ctx.font = C.FONT_MONO_BOLD;
            ctx.fillStyle = pal.white;
            ctx.textAlign = 'center';
            ctx.fillText(String(ord + 1), px, py + 5);
          }
        }
      }
      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText('Elimination Order (' + cur.label + ')', xGraph, yTop - 14);

      // PANEL 2: Permuted Matrix PAP^T + Symbolic LU Fill-in (Amber!)
      const f = cur.fill;
      const cellM = panelSize / N;
      ctx.fillStyle = pal.surface;
      ctx.fillRect(xMat, yTop, panelSize, panelSize);
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          if (!f.pat[i][j]) continue;
          ctx.fillStyle = f.orig[i][j] ? pal.teal : pal.amber;
          ctx.fillRect(xMat + j * cellM + 0.4, yTop + i * cellM + 0.4, Math.max(1.5, cellM - 0.8), Math.max(1.5, cellM - 0.8));
        }
      }
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(xMat, yTop, panelSize, panelSize);

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.fillText('PAPᵀ + Fill-in', xMat, yTop - 14);

      // PANEL 3: Live nnz(L+U) bar comparison across all 4 orderings
      const keys = ['natural', 'rcm', 'amd', 'nd'];
      const maxNnz = Math.max.apply(null, keys.map(function (k) { return all[k].fill.nnzLU; }));
      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.fillText('Factor nnz(L + U)', xBar, yTop - 14);

      keys.forEach(function (k, idx) {
        const item = all[k];
        const by = yTop + idx * 54 + 6;
        const isSel = k === ordering;
        const fracA = item.fill.nnzA / maxNnz;
        const fracTot = item.fill.nnzLU / maxNnz;

        ctx.font = isSel ? C.FONT_MONO_BOLD : C.FONT_MONO;
        ctx.fillStyle = isSel ? pal.text : pal.textMuted;
        ctx.textAlign = 'left';
        ctx.fillText(item.label, xBar, by + 13);
        ctx.textAlign = 'right';
        ctx.fillText(String(item.fill.nnzLU) + ' (' + C.fmt(item.fill.nnzLU / item.fill.nnzA, 2) + '×)', xBar + barW, by + 13);

        const trackY = by + 22;
        const trackH = 16;
        ctx.fillStyle = pal.surface2;
        ctx.fillRect(xBar, trackY, barW, trackH);
        // Original nnz(A)
        ctx.fillStyle = pal.teal;
        ctx.fillRect(xBar, trackY, barW * fracA, trackH);
        // Fill-in nnz
        ctx.fillStyle = isSel ? pal.amber : C.withAlpha(pal.amber, 0.52);
        ctx.fillRect(xBar + barW * fracA, trackY, barW * (fracTot - fracA), trackH);

        if (isSel) {
          ctx.strokeStyle = pal.text;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(xBar, trackY, barW, trackH);
        }
      });

      C.setReadouts(ui.readouts, [
        { key: 'PETSc Flag', val: '-pc_factor_mat_ordering_type ' + cur.flag },
        { key: 'Fill-in Ratio', val: C.fmt(f.nnzLU / f.nnzA, 2) + '×' },
        { key: 'Bandwidth', val: String(f.bandwidth) },
        { badge: 'Flops: ' + f.flops.toLocaleString(), tone: ordering === 'nd' || ordering === 'amd' ? 'safe' : 'warn' }
      ]);
    }

    draw();
    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 11. KRYLOV SUBSPACE LAB: CG vs GMRES vs BiCGSTAB + 2D Contours (Slide 12)
   * ========================================================================= */

  registerLab('krylov-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 365, cursor: 'default' });
    let view = 'race';
    let pe = 0;
    let restart = 12;
    let cond2D = 12;

    C.createPillGroup(ui.toolbar, [
      { value: 'race', label: '2D Solver Race' },
      { value: 'contours', label: 'CG vs Steepest Descent' }
    ], view, function (v) {
      view = v;
      peSlider.wrap.style.display = v === 'race' ? '' : 'none';
      restSlider.wrap.style.display = v === 'race' ? '' : 'none';
      kappaSlider.wrap.style.display = v === 'contours' ? '' : 'none';
      draw();
    });

    const peSlider = C.createSlider(ui.controls, {
      label: 'Convection <i>Pe</i> (0 = SPD)',
      min: 0, max: 32, step: 2, value: pe,
      format: function (v) { return v === 0 ? '0 (SPD)' : String(v); },
      onChange: function (v) { pe = v; draw(); }
    });

    const restSlider = C.createSlider(ui.controls, {
      label: 'GMRES restart <i>m</i>',
      min: 2, max: 25, step: 1, value: restart,
      format: function (v) { return 'm = ' + v; },
      onChange: function (v) { restart = Math.round(v); draw(); }
    });

    const kappaSlider = C.createSlider(ui.controls, {
      label: 'Condition number <i>κ(A)</i>',
      min: 2, max: 24, step: 1, value: cond2D,
      format: function (v) { return String(v); },
      onChange: function (v) { cond2D = v; draw(); }
    });
    kappaSlider.wrap.style.display = 'none';

    function draw() {
      const box = C.fitCanvas(ui.canvas, 345);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      if (view === 'contours') {
        // Real 2D quadratic bowl: A = R diag(1, cond2D) R^T rotated by 28 deg
        const th = 0.48;
        const cs = Math.cos(th), sn = Math.sin(th);
        const l1 = 1, l2 = cond2D;
        const A2 = [
          [l1 * cs * cs + l2 * sn * sn, (l1 - l2) * cs * sn],
          [(l1 - l2) * cs * sn, l1 * sn * sn + l2 * cs * cs]
        ];
        const x0 = [-2.2, 1.35];

        // Steepest descent trace
        const sdPts = [x0.slice()];
        let xs = x0.slice();
        for (let k = 0; k < 22; k++) {
          const r = C.matVec(A2, xs).map(function (v) { return -v; });
          const Ar = C.matVec(A2, r);
          const alpha = C.dot(r, r) / Math.max(1e-12, C.dot(r, Ar));
          xs = [xs[0] + alpha * r[0], xs[1] + alpha * r[1]];
          sdPts.push(xs.slice());
          if (C.norm2(r) < 1e-4) break;
        }

        // Exact CG trace (converges in <= 2 steps!)
        const cgPts = [x0.slice()];
        let xc = x0.slice();
        let rc = C.matVec(A2, xc).map(function (v) { return -v; });
        let pc = rc.slice();
        for (let k = 0; k < 2; k++) {
          const Ap = C.matVec(A2, pc);
          const alpha = C.dot(rc, rc) / Math.max(1e-12, C.dot(pc, Ap));
          xc = [xc[0] + alpha * pc[0], xc[1] + alpha * pc[1]];
          cgPts.push(xc.slice());
          const rNew = [rc[0] - alpha * Ap[0], rc[1] - alpha * Ap[1]];
          const beta = C.dot(rNew, rNew) / Math.max(1e-12, C.dot(rc, rc));
          pc = [rNew[0] + beta * pc[0], rNew[1] + beta * pc[1]];
          rc = rNew;
        }

        const cx = w * 0.54;
        const cy = h * 0.52;
        const scale = Math.min(w, h) * 0.16;
        const toPx = function (pt) { return [cx + pt[0] * scale, cy - pt[1] * scale]; };

        // Draw energy ellipses 0.5 x^T A x = E
        [0.4, 1.4, 3.2, 6.2, 10.5, 16.5].forEach(function (E) {
          ctx.strokeStyle = C.withAlpha(pal.border, 0.9);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          for (let s = 0; s <= 90; s++) {
            const ang = (s / 90) * Math.PI * 2;
            const u1 = Math.sqrt(2 * E / l1) * Math.cos(ang);
            const u2 = Math.sqrt(2 * E / l2) * Math.sin(ang);
            const gx = cs * u1 - sn * u2;
            const gy = sn * u1 + cs * u2;
            const pp = toPx([gx, gy]);
            if (s === 0) ctx.moveTo(pp[0], pp[1]); else ctx.lineTo(pp[0], pp[1]);
          }
          ctx.stroke();
        });

        // Draw SD path
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        sdPts.forEach(function (pt, idx) {
          const pp = toPx(pt);
          if (idx === 0) ctx.moveTo(pp[0], pp[1]); else ctx.lineTo(pp[0], pp[1]);
        });
        ctx.stroke();

        // Draw CG path
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        cgPts.forEach(function (pt, idx) {
          const pp = toPx(pt);
          if (idx === 0) ctx.moveTo(pp[0], pp[1]); else ctx.lineTo(pp[0], pp[1]);
        });
        ctx.stroke();

        cgPts.forEach(function (pt) {
          const pp = toPx(pt);
          ctx.beginPath(); ctx.arc(pp[0], pp[1], 5, 0, Math.PI * 2);
          ctx.fillStyle = pal.teal; ctx.fill();
        });
        const pStar = toPx([0, 0]);
        ctx.beginPath(); ctx.arc(pStar[0], pStar[1], 6, 0, Math.PI * 2);
        ctx.fillStyle = pal.cardinal; ctx.fill();

        ctx.font = C.FONT_MONO;
        ctx.textAlign = 'left';
        ctx.fillStyle = pal.teal;
        ctx.fillText('CG: 2 A-orthogonal steps', 20, 28);
        ctx.fillStyle = pal.amber;
        ctx.fillText('Steepest Descent: ' + (sdPts.length - 1) + ' zig-zag steps', 20, 50);

        C.setReadouts(ui.readouts, [
          { key: 'κ(A)', val: String(cond2D) },
          { badge: 'CG Rate: (√κ−1)/(√κ+1)', tone: 'safe' },
          { key: 'SD Rate', val: '(κ−1)/(κ+1)' }
        ]);
        return;
      }

      // RACE MODE: 5x5 2D Convection-Diffusion (N = 25)
      const m = 5;
      const A = C.build2DGridMatrix('fdm', m, pe, pe * 0.35);
      const N = m * m;
      const b = new Array(N);
      for (let i = 0; i < N; i++) b[i] = Math.sin(0.7 * i + 0.5) + 1.0;

      const maxIt = 40;
      const resCG = C.solveKSP(A, b, 'cg', 'none', { maxIter: maxIt, tol: 1e-8 });
      const resGM = C.solveKSP(A, b, 'gmres', 'none', { maxIter: maxIt, tol: 1e-8, restart: restart });
      const resBI = C.solveKSP(A, b, 'bicgstab', 'none', { maxIter: maxIt, tol: 1e-8 });
      const resJA = C.solveKSP(A, b, 'jacobi', 'none', { maxIter: maxIt, tol: 1e-8 });

      const padL = 70, padR = 24, padT = 36, padB = 44;
      const pw = w - padL - padR;
      const ph = h - padT - padB;
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(padL, padT, pw, ph);

      const yMap = function (val) {
        const lv = C.clamp(Math.log10(Math.max(1e-9, val)), -9, 2);
        return padT + ph * (1 - (lv + 9) / 11);
      };
      const xMap = function (it) {
        return padL + (it / maxIt) * pw;
      };

      // Grid lines
      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      [-8, -6, -4, -2, 0].forEach(function (exp) {
        const yy = yMap(Math.pow(10, exp));
        ctx.strokeStyle = pal.grid;
        ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + pw, yy); ctx.stroke();
        ctx.fillText('10^' + exp, padL - 8, yy + 5);
      });

      // Target tolerance line
      const yTol = yMap(1e-8);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.withAlpha(pal.teal, 0.55);
      ctx.beginPath(); ctx.moveTo(padL, yTol); ctx.lineTo(padL + pw, yTol); ctx.stroke();
      ctx.restore();

      const curves = [
        { name: 'CG', res: resCG, color: pal.teal },
        { name: 'GMRES(' + restart + ')', res: resGM, color: pal.cardinal },
        { name: 'BiCGSTAB', res: resBI, color: pal.blue },
        { name: 'Jacobi', res: resJA, color: pal.textMuted }
      ];

      curves.forEach(function (cv, ci) {
        ctx.strokeStyle = cv.color;
        ctx.lineWidth = ci === 3 ? 1.6 : 2.5;
        ctx.beginPath();
        cv.res.history.forEach(function (val, k) {
          const px = xMap(k);
          const py = yMap(val);
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();

        // Compact legend top-right
        ctx.fillStyle = cv.color;
        ctx.textAlign = 'right';
        ctx.fillText(cv.name + ' (' + (cv.res.converged ? cv.res.iters + ' it' : 'stall/div') + ')', padL + pw - 10, padT + 22 + ci * 22);
      });

      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText('Relative residual ‖r_k‖ / ‖b‖', padL, padT - 12);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.fillText('Krylov iteration k', padL + pw * 0.5, h - 10);

      C.setReadouts(ui.readouts, [
        { badge: pe === 0 ? 'A is SPD → CG Optimal' : 'A Non-Sym → CG Fails, GMRES/BiCGSTAB Win', tone: pe === 0 ? 'safe' : 'warn' },
        { key: 'GMRES(' + restart + ')', val: resGM.converged ? resGM.iters + ' iters' : '>' + maxIt },
        { key: 'BiCGSTAB', val: resBI.converged ? resBI.iters + ' iters' : 'breakdown' }
      ]);
    }

    draw();
    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 12. PRECONDITIONING & EIGENVALUE CLUSTERING LAB (Slide 13)
   * ========================================================================= */

  registerLab('precond-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 365, cursor: 'default' });
    let pcType = 'ilu0';
    let pe = 10;

    C.createPillGroup(ui.toolbar, [
      { value: 'none', label: 'None' },
      { value: 'jacobi', label: 'Jacobi' },
      { value: 'sor', label: 'SSOR' },
      { value: 'ilu0', label: 'ILU(0)' },
      { value: 'ilu1', label: 'ILU(1)' },
      { value: 'gamg', label: '2-Grid MG' }
    ], pcType, function (v) { pcType = v; draw(); });

    C.createSlider(ui.controls, {
      label: 'Convection <i>Pe</i>',
      min: 0, max: 24, step: 2, value: pe,
      format: function (v) { return String(v); },
      onChange: function (v) { pe = v; draw(); }
    });

    function draw() {
      const box = C.fitCanvas(ui.canvas, 345);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      // 4x4 2D advection-diffusion (N = 16) for crisp real-time Hessenberg-QR spectrum
      const m = 4;
      const A = C.build2DGridMatrix('fdm', m, pe, pe * 0.4);
      const N = m * m;
      const b = new Array(N);
      for (let i = 0; i < N; i++) b[i] = 1 + 0.5 * Math.cos(i * 1.1);

      const pc = C.buildPreconditioner(A, pcType);
      // Explicit M^{-1} A matrix for exact eigenvalue plot
      const MA = C.zeros(N, N);
      for (let j = 0; j < N; j++) {
        const col = new Array(N);
        for (let i = 0; i < N; i++) col[i] = A[i][j];
        const pCol = pc.apply(col);
        for (let i = 0; i < N; i++) MA[i][j] = pCol[i];
      }

      const eigA = C.computeEigenvaluesQR(A, 500);
      const eigMA = C.computeEigenvaluesQR(MA, 500);
      const resRaw = C.solveKSP(A, b, 'gmres', 'none', { maxIter: 30, tol: 1e-8, restart: 30 });
      const resPC = C.solveKSP(A, b, 'gmres', pcType, { maxIter: 30, tol: 1e-8, restart: 30 });

      const pad = 22;
      const gap = 36;
      const leftW = Math.floor((w - pad * 2 - gap) * 0.54);
      const rightW = w - pad * 2 - gap - leftW;
      const plotY = 38;
      const plotH = h - plotY - 40;

      // LEFT: Complex Eigenvalue Plane (Re, Im)
      const lx = pad + 26;
      const lw = leftW - 26;
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(lx, plotY, lw, plotH);

      let maxRe = 2.0, maxIm = 1.0;
      eigA.concat(eigMA).forEach(function (e) {
        if (Math.abs(e.re) > maxRe) maxRe = Math.abs(e.re);
        if (Math.abs(e.im) > maxIm) maxIm = Math.abs(e.im);
      });
      maxRe = Math.max(maxRe * 1.12, 2.2);
      maxIm = Math.max(maxIm * 1.25, 1.2);

      const mapRe = function (re) { return lx + ((re + 0.15 * maxRe) / (1.2 * maxRe)) * lw; };
      const mapIm = function (im) { return plotY + plotH * 0.5 - (im / maxIm) * (plotH * 0.44); };

      // Axes & target point (1, 0)
      const x0 = mapRe(0);
      const y0 = mapIm(0);
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(lx, y0); ctx.lineTo(lx + lw, y0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0, plotY); ctx.lineTo(x0, plotY + plotH); ctx.stroke();

      // Unit cluster crosshair at (1, 0)
      const x1 = mapRe(1);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.withAlpha(pal.teal, 0.7);
      ctx.beginPath(); ctx.arc(x1, y0, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // Unpreconditioned eigenvalues (ghost circles)
      eigA.forEach(function (e) {
        ctx.beginPath();
        ctx.arc(mapRe(e.re), mapIm(e.im), 4.2, 0, Math.PI * 2);
        ctx.strokeStyle = C.withAlpha(pal.textMuted, 0.55);
        ctx.lineWidth = 1.4;
        ctx.stroke();
      });

      // Preconditioned eigenvalues M^{-1} A (solid cardinal)
      eigMA.forEach(function (e) {
        ctx.beginPath();
        ctx.arc(mapRe(e.re), mapIm(e.im), 4.8, 0, Math.PI * 2);
        ctx.fillStyle = pal.cardinal;
        ctx.fill();
      });

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText('Spectrum λ(M⁻¹A) vs λ(A)', lx, plotY - 12);
      ctx.fillStyle = pal.teal;
      ctx.fillText('target (1, 0)', x1 + 10, y0 - 20);

      // RIGHT: GMRES Convergence (Raw vs Preconditioned)
      const rx = lx + lw + gap + 22;
      const rw = Math.max(120, rightW - 22);
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(rx, plotY, rw, plotH);

      const maxIt = 24;
      const yRes = function (v) {
        const lv = C.clamp(Math.log10(Math.max(1e-9, v)), -9, 0.5);
        return plotY + plotH * (1 - (lv + 9) / 9.5);
      };
      const xRes = function (k) { return rx + (k / maxIt) * rw; };

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = pal.textMuted;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      resRaw.history.forEach(function (v, k) {
        if (k > maxIt) return;
        const px = xRes(k), py = yRes(v);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      resPC.history.forEach(function (v, k) {
        if (k > maxIt) return;
        const px = xRes(k), py = yRes(v);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText('GMRES Residuals', rx, plotY - 12);
      ctx.textAlign = 'right';
      ctx.fillStyle = pal.teal;
      ctx.fillText(pcType.toUpperCase() + ': ' + resPC.iters + ' it', rx + rw - 10, plotY + 22);
      ctx.fillStyle = pal.textMuted;
      ctx.fillText('None: ' + resRaw.iters + ' it', rx + rw - 10, plotY + 44);

      const kappaRaw = C.conditionNumber1(A);
      const kappaPC = C.conditionNumber1(MA);
      C.setReadouts(ui.readouts, [
        { key: 'κ₁(A)', val: C.fmtSci(kappaRaw) },
        { key: 'κ₁(M⁻¹A)', val: C.fmtSci(kappaPC) },
        { badge: 'Iters: ' + resRaw.iters + ' → ' + resPC.iters, tone: resPC.iters < resRaw.iters ? 'safe' : 'info' }
      ]);
    }

    draw();
    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 13. MULTIGRID V-CYCLE & FOURIER SMOOTHING LAB (Slide 14)
   * ========================================================================= */

  registerLab('multigrid-lab', function (mountEl, api) {
    const ui = C.createLabShell(mountEl, { minHeight: 365, cursor: 'default' });
    const N = 31; // interior nodes on [0, 1] (32 intervals -> coarse has 15 interior nodes)
    const Nc = 15;
    let err = [];
    let coarseErr = null;
    let stageLabel = 'Initial composite error (low + high modes)';
    let vCount = 0;

    function build1DLap(n) {
      const A = C.zeros(n, n);
      for (let i = 0; i < n; i++) {
        A[i][i] = 2;
        if (i > 0) A[i][i - 1] = -1;
        if (i < n - 1) A[i][i + 1] = -1;
      }
      return A;
    }

    const Af = build1DLap(N);
    const Ac = build1DLap(Nc);
    // Scale coarse Ac by 1/4 for h_c = 2 h_f, then Galerkin R A P has factor 1/2
    for (let i = 0; i < Nc; i++) for (let j = 0; j < Nc; j++) Ac[i][j] *= 0.5;

    function resetErr() {
      err = new Array(N);
      for (let i = 0; i < N; i++) {
        const x = (i + 1) / (N + 1);
        err[i] = 0.85 * Math.sin(Math.PI * x) + 0.55 * Math.sin(3 * Math.PI * x)
          + 0.65 * Math.sin(11 * Math.PI * x) + 0.55 * Math.sin(19 * Math.PI * x);
      }
      coarseErr = null;
      vCount = 0;
      stageLabel = 'Initial composite error';
    }
    resetErr();

    function smoothSteps(k) {
      const omega = 2 / 3;
      for (let s = 0; s < k; s++) {
        const Ae = C.matVec(Af, err);
        for (let i = 0; i < N; i++) err[i] -= omega * 0.5 * Ae[i];
      }
    }

    function restrictToCoarse() {
      // Compute residual r = A_f e and full-weighting restrict to Nc
      const rf = C.matVec(Af, err);
      const rc = new Array(Nc);
      for (let j = 0; j < Nc; j++) {
        const fi = 2 * j + 1;
        rc[j] = 0.25 * rf[fi - 1] + 0.5 * rf[fi] + 0.25 * rf[fi + 1];
      }
      return rc;
    }

    function prolongateAdd(ec) {
      for (let j = 0; j < Nc; j++) {
        const fi = 2 * j + 1;
        err[fi] -= ec[j];
        err[fi - 1] -= 0.5 * ec[j];
        err[fi + 1] -= 0.5 * ec[j];
      }
    }

    function computeDST(v) {
      const modes = [];
      for (let k = 1; k <= 24; k++) {
        let s = 0;
        for (let i = 0; i < N; i++) {
          const x = (i + 1) / (N + 1);
          s += v[i] * Math.sin(k * Math.PI * x);
        }
        modes.push(Math.abs(s) * 2 / (N + 1));
      }
      return modes;
    }

    const btnWrap = document.createElement('div');
    btnWrap.className = 'lab-btn-cluster';
    C.createActionBtn(btnWrap, '1. Smooth (×2)', function () {
      smoothSteps(2);
      coarseErr = null;
      stageLabel = 'After 2 weighted-Jacobi sweeps (high modes crushed!)';
      draw();
    });
    C.createActionBtn(btnWrap, '2. Coarse Solve', function () {
      const rc = restrictToCoarse();
      coarseErr = C.solveDenseLU(Ac, rc);
      stageLabel = 'Restricted residual solved on coarse 2h grid';
      draw();
    });
    C.createActionBtn(btnWrap, '3. Prolongate', function () {
      if (!coarseErr) {
        coarseErr = C.solveDenseLU(Ac, restrictToCoarse());
      }
      prolongateAdd(coarseErr);
      coarseErr = null;
      smoothSteps(1);
      vCount++;
      stageLabel = 'Coarse correction applied (low modes crushed!)';
      draw();
    });
    C.createActionBtn(btnWrap, 'Full V-Cycle', function () {
      smoothSteps(2);
      const ec = C.solveDenseLU(Ac, restrictToCoarse());
      prolongateAdd(ec);
      smoothSteps(2);
      coarseErr = null;
      vCount++;
      stageLabel = 'Completed V-cycle #' + vCount;
      draw();
    }, 'primary');
    C.createActionBtn(btnWrap, 'Reset', function () { resetErr(); draw(); });
    ui.toolbar.appendChild(btnWrap);

    ui.controls.style.display = 'none';

    function draw() {
      const box = C.fitCanvas(ui.canvas, 345);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const padL = 44, padR = 22, padT = 32, padB = 34;
      const pw = w - padL - padR;
      const topH = Math.floor((h - padT - padB - 34) * 0.54);
      const botY = padT + topH + 38;
      const botH = h - botY - padB;

      // TOP: Spatial error e_h(x)
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(padL, padT, pw, topH);
      const midY = padT + topH * 0.5;
      ctx.strokeStyle = pal.axis;
      ctx.beginPath(); ctx.moveTo(padL, midY); ctx.lineTo(padL + pw, midY); ctx.stroke();

      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(padL, midY);
      for (let i = 0; i < N; i++) {
        const px = padL + ((i + 1) / (N + 1)) * pw;
        const py = midY - C.clamp(err[i], -2.2, 2.2) * (topH * 0.21);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(padL + pw, midY);
      ctx.stroke();

      if (coarseErr) {
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(padL, midY);
        for (let j = 0; j < Nc; j++) {
          const px = padL + ((2 * j + 2) / (N + 1)) * pw;
          const py = midY - C.clamp(coarseErr[j], -2.2, 2.2) * (topH * 0.21);
          ctx.lineTo(px, py);
        }
        ctx.lineTo(padL + pw, midY);
        ctx.stroke();
      }

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText(stageLabel, padL, padT - 10);

      // BOTTOM: Fourier mode bars (k = 1..24)
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(padL, botY, pw, botH);
      const modes = computeDST(err);
      const barW = pw / modes.length;
      const splitX = padL + 8 * barW;

      // Shade high-frequency smoother band
      ctx.fillStyle = C.withAlpha(pal.teal, 0.08);
      ctx.fillRect(splitX, botY, pw - 8 * barW, botH);

      modes.forEach(function (amp, idx) {
        const bh = Math.min(1, amp / 1.0) * (botH - 12);
        const bx = padL + idx * barW + 2;
        ctx.fillStyle = idx < 8 ? pal.amber : pal.teal;
        ctx.fillRect(bx, botY + botH - bh, Math.max(3, barW - 4), bh);
      });

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.amber;
      ctx.textAlign = 'left';
      ctx.fillText('Low modes (coarse grid)', padL + 8, botY - 8);
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'right';
      ctx.fillText('High modes (smoother)', padL + pw - 8, botY - 8);

      const errNorm = C.norm2(err);
      C.setReadouts(ui.readouts, [
        { key: '‖e_h‖₂', val: C.fmtSci(errNorm) },
        { key: 'V-Cycles', val: String(vCount) },
        { badge: 'PETSc: -pc_type gamg · O(N)', tone: 'safe' }
      ]);
    }

    draw();
    return { onResize: draw, onThemeChange: draw };
  });

  /* =========================================================================
   * 14. LIVE PETSC SOLVER WORKBENCH (Slide 15, lab-wide)
   * ========================================================================= */

  registerLab('petsc-workbench-lab', function (mountEl, api) {
    mountEl.innerHTML = '';
    const shell = document.createElement('div');
    shell.className = 'lab-shell';

    // Top live PETSc CLI bar
    const cmdBar = document.createElement('div');
    cmdBar.className = 'petsc-cmd-bar';
    const cmdCode = document.createElement('code');
    cmdCode.className = 'petsc-cmd-text';
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'lab-action-btn';
    copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(cmdCode.textContent).then(function () {
          copyBtn.textContent = 'Copied';
          setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1200);
        }).catch(function () {});
      }
    });
    cmdBar.appendChild(cmdCode);
    cmdBar.appendChild(copyBtn);
    shell.appendChild(cmdBar);

    const toolbar = document.createElement('div');
    toolbar.className = 'lab-toolbar';
    shell.appendChild(toolbar);

    const toolbar2 = document.createElement('div');
    toolbar2.className = 'lab-toolbar';
    shell.appendChild(toolbar2);

    const stage = document.createElement('div');
    stage.className = 'lab-stage';
    stage.style.minHeight = '320px';
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    canvas.style.cursor = 'default';
    stage.appendChild(canvas);
    shell.appendChild(stage);

    const readouts = document.createElement('div');
    readouts.className = 'lab-readout-row';
    shell.appendChild(readouts);
    mountEl.appendChild(shell);

    let problem = 'fem-adv';
    let ksp = 'gmres';
    let pc = 'ilu';

    C.createPillGroup(toolbar, [
      { value: 'fdm-diff', label: 'FDM Diff (SPD)' },
      { value: 'fvm-adv', label: 'FVM Adv (Non-Sym)' },
      { value: 'fem-diff', label: 'FEM Q1 (SPD)' },
      { value: 'fem-adv', label: 'FEM Adv-Diff' },
      { value: 'stokes', label: 'Stokes Saddle' }
    ], problem, function (v) { problem = v; draw(); });

    C.createPillGroup(toolbar2, [
      { value: 'preonly', label: 'preonly' },
      { value: 'cg', label: 'cg' },
      { value: 'minres', label: 'minres' },
      { value: 'gmres', label: 'gmres' },
      { value: 'bicgstab', label: 'bicgstab' }
    ], ksp, function (v) { ksp = v; draw(); });

    C.createPillGroup(toolbar2, [
      { value: 'none', label: 'none' },
      { value: 'jacobi', label: 'jacobi' },
      { value: 'sor', label: 'sor' },
      { value: 'ilu', label: 'ilu' },
      { value: 'gamg', label: 'gamg' },
      { value: 'lu', label: 'lu' },
      { value: 'cholesky', label: 'cholesky' },
      { value: 'qr', label: 'qr' }
    ], pc, function (v) { pc = v; draw(); });

    function buildProblem() {
      const m = 4;
      if (problem === 'fdm-diff') return { A: C.build2DGridMatrix('fdm', m, 0, 0), rec: '-ksp_type cg -pc_type gamg' };
      if (problem === 'fvm-adv') return { A: C.build2DGridMatrix('fvm', m, 18, 8), rec: '-ksp_type gmres -pc_type ilu' };
      if (problem === 'fem-diff') return { A: C.build2DGridMatrix('fem-q1', m, 0, 0), rec: '-ksp_type cg -pc_type cholesky | gamg' };
      if (problem === 'fem-adv') return { A: C.build2DGridMatrix('fem-q1', m, 18, 8), rec: '-ksp_type gmres -pc_type ilu | lu' };
      return { A: C.build2DGridMatrix('stokes', 3, 0, 0), rec: '-ksp_type minres | preonly -pc_type lu' };
    }

    function draw() {
      const box = C.fitCanvas(canvas, 310);
      if (!box) return;
      const ctx = box.ctx;
      const w = box.w;
      const h = box.h;
      const pal = api.getPalette();

      const prob = buildProblem();
      const A = prob.A;
      const N = A.length;
      const b = new Array(N);
      for (let i = 0; i < N; i++) b[i] = Math.sin(0.9 * i + 0.3) + 0.8;

      const st = C.matrixStats(A);
      const matClass = st.isSPD ? 'SPD' : (st.isSymmetric ? 'Symmetric Indefinite' : 'Non-Symmetric');
      const extraFlag = (pc === 'lu' || pc === 'cholesky') ? ' -pc_factor_mat_ordering_type nd' : '';
      cmdCode.textContent = './solve -mat_type aij -ksp_type ' + ksp + ' -pc_type ' + pc + extraFlag;

      const res = C.solveKSP(A, b, ksp, pc, { maxIter: 40, tol: 1e-8, restart: 20 });

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const pad = 22;
      const matS = Math.min(h - 88, w * 0.30, 220);
      const xMat = pad;
      const yMat = 38;

      // LEFT: Live matrix spy plot
      const cell = matS / N;
      let maxV = 1;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) maxV = Math.max(maxV, Math.abs(A[i][j]));
      ctx.fillStyle = pal.surface;
      ctx.fillRect(xMat, yMat, matS, matS);
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          if (Math.abs(A[i][j]) <= 1e-12) continue;
          ctx.fillStyle = C.signedColor(A[i][j], maxV, pal);
          ctx.fillRect(xMat + j * cell + 0.6, yMat + i * cell + 0.6, Math.max(1.5, cell - 1.2), Math.max(1.5, cell - 1.2));
        }
      }
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(xMat, yMat, matS, matS);

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText('MatAIJ (' + N + '×' + N + ')', xMat, yMat - 12);
      ctx.fillStyle = st.isSPD ? pal.teal : pal.amber;
      ctx.fillText(matClass, xMat, yMat + matS + 24);

      // RIGHT: Live PETSc residual log curve
      const rx = xMat + matS + 68;
      const rw = Math.max(180, w - rx - pad);
      const rh = matS;
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(rx, yMat, rw, rh);

      const maxX = Math.max(12, res.history.length - 1);
      const yMap = function (v) {
        const lv = C.clamp(Math.log10(Math.max(1e-12, v)), -10, 2);
        return yMat + rh * (1 - (lv + 10) / 12);
      };
      const xMap = function (k) { return rx + (k / maxX) * rw; };

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      [-8, -4, 0].forEach(function (exp) {
        const yy = yMap(Math.pow(10, exp));
        ctx.strokeStyle = pal.grid;
        ctx.beginPath(); ctx.moveTo(rx, yy); ctx.lineTo(rx + rw, yy); ctx.stroke();
        ctx.fillText('10^' + exp, rx - 8, yy + 5);
      });

      const yTol = yMap(1e-8);
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.withAlpha(pal.teal, 0.55);
      ctx.beginPath(); ctx.moveTo(rx, yTol); ctx.lineTo(rx + rw, yTol); ctx.stroke();
      ctx.restore();

      const col = res.converged ? pal.teal : pal.cardinal;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      res.history.forEach(function (v, k) {
        const px = xMap(k), py = yMap(v);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();

      res.history.forEach(function (v, k) {
        if (res.history.length <= 22 || k === res.history.length - 1) {
          ctx.beginPath();
          ctx.arc(xMap(k), yMap(v), 3.6, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
        }
      });

      ctx.font = C.FONT_MONO;
      ctx.fillStyle = col;
      ctx.textAlign = 'left';
      ctx.fillText(res.reason, rx, yMat - 12);

      C.setReadouts(readouts, [
        { badge: res.converged ? 'Converged in ' + res.iters + ' iters' : 'Failed / Stalled', tone: res.converged ? 'safe' : 'danger' },
        { key: 'Final ‖r‖/‖b‖', val: C.fmtSci(res.history[res.history.length - 1]) },
        { key: 'Recommended', val: prob.rec }
      ]);
    }

    draw();
    return { onResize: draw, onThemeChange: draw };
  });
})();
