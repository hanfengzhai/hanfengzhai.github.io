(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const K = EduDeck.LabKit;

  /* ------------------------------------------------------------------------
     Shared Numerical & Drawing Utilities
     ------------------------------------------------------------------------ */

  function sigmoid(x) {
    if (x >= 0) {
      const z = Math.exp(-x);
      return 1 / (1 + z);
    }
    const z = Math.exp(x);
    return z / (1 + z);
  }

  function softplus(x) {
    if (x > 20) return x;
    if (x < -20) return Math.exp(x);
    return Math.log(1 + Math.exp(x));
  }

  function makeRng(seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (1664525 * s + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function solveLinearSystem(A, b) {
    const n = b.length;
    const M = new Array(n);
    for (let i = 0; i < n; i++) {
      M[i] = new Float64Array(n + 1);
      for (let j = 0; j < n; j++) M[i][j] = A[i][j];
      M[i][n] = b[i];
    }
    for (let col = 0; col < n; col++) {
      let pivot = col;
      let maxAbs = Math.abs(M[col][col]);
      for (let r = col + 1; r < n; r++) {
        const av = Math.abs(M[r][col]);
        if (av > maxAbs) {
          maxAbs = av;
          pivot = r;
        }
      }
      if (maxAbs < 1e-14) continue;
      if (pivot !== col) {
        const tmp = M[col];
        M[col] = M[pivot];
        M[pivot] = tmp;
      }
      const diag = M[col][col];
      for (let r = col + 1; r < n; r++) {
        const factor = M[r][col] / diag;
        if (Math.abs(factor) < 1e-16) continue;
        for (let c = col; c <= n; c++) {
          M[r][c] -= factor * M[col][c];
        }
      }
    }
    const x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let sum = M[i][n];
      for (let j = i + 1; j < n; j++) sum -= M[i][j] * x[j];
      x[i] = Math.abs(M[i][i]) > 1e-14 ? sum / M[i][i] : 0;
    }
    return x;
  }

  function ridgeFit(features, targets, lambda) {
    const N = features.length;
    if (!N) return new Float64Array(0);
    const D = features[0].length;
    const ATA = new Array(D);
    const ATy = new Float64Array(D);
    for (let i = 0; i < D; i++) {
      ATA[i] = new Float64Array(D);
      ATA[i][i] = lambda;
    }
    for (let n = 0; n < N; n++) {
      const f = features[n];
      const y = targets[n];
      for (let i = 0; i < D; i++) {
        ATy[i] += f[i] * y;
        const fi = f[i];
        for (let j = i; j < D; j++) {
          ATA[i][j] += fi * f[j];
        }
      }
    }
    for (let i = 0; i < D; i++) {
      for (let j = 0; j < i; j++) ATA[i][j] = ATA[j][i];
    }
    return solveLinearSystem(ATA, ATy);
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r || 0, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawLegendRow(ctx, x, y, items, pal, maxRight) {
    ctx.save();
    ctx.font = K.FONTS.sans;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const limit = maxRight || 9999;
    let cx = x;
    let cy = y;
    let rows = 1;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const labelW = ctx.measureText(it.label).width;
      const drawW = 24 + labelW;
      if (cx > x && cx + drawW > limit) {
        cx = x;
        cy += 20;
        rows += 1;
      }
      ctx.save();
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.lw || 2.4;
      if (it.dash) ctx.setLineDash(it.dash);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 18, cy);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = pal.text;
      if (limit < 9000) {
        K.drawFittedText(ctx, it.label, cx + 24, cy, Math.max(24, limit - (cx + 24)));
      } else {
        ctx.fillText(it.label, cx + 24, cy);
      }
      cx += drawW + 16;
    }
    ctx.restore();
    return { rows: rows, bottomY: cy + 10 };
  }

  function drawPolyline(ctx, xs, ys, toX, toY, color, lw, dash) {
    if (!xs.length) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < xs.length; i++) {
      const xv = xs[i];
      const yv = ys[i];
      if (!Number.isFinite(xv) || !Number.isFinite(yv)) {
        started = false;
        continue;
      }
      const px = toX(xv);
      const py = toY(yv);
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     01 · Hero Background Lab: Unrolled Recurrent Chain + 2D ConvLSTM Pulse
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('hero-rnn', function (mountEl, api) {
    mountEl.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-canvas';
    mountEl.appendChild(canvas);

    let pal = api.getPalette();
    let phase = 0;

    function draw() {
      const fit = K.fitCanvas(canvas, 360, { minH: 360, mobileMinH: 280 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      /* Clear with hero page background so text scrim blends cleanly */
      ctx.save();
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const isDark = pal.theme === 'dark';
      const lineAlpha = isDark ? 0.16 : 0.14;
      const accentAlpha = isDark ? 0.34 : 0.28;
      const gridAlpha = isDark ? 0.045 : 0.04;

      /* Architectural subtle background grid */
      ctx.strokeStyle = K.withAlpha(pal.ink, gridAlpha);
      ctx.lineWidth = 1;
      const step = 36;
      for (let gx = step; gx < w; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx + 0.5, 0);
        ctx.lineTo(gx + 0.5, h);
        ctx.stroke();
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy + 0.5);
        ctx.lineTo(w, gy + 0.5);
        ctx.stroke();
      }

      /* Left / Lower-Left: Unrolled Recurrent Cell Chain + Memory Highway */
      const nCells = w < 640 ? 4 : 5;
      const chainLeft = Math.max(28, w * 0.05);
      const chainW = Math.min(w * 0.54, 520);
      const cellSpacing = chainW / Math.max(1, nCells - 1);
      const highwayY = h * 0.68;
      const cellY = h * 0.78;
      const cellSize = Math.min(46, Math.max(30, cellSpacing * 0.36));

      /* Subtle wave trace above highway */
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.blue, lineAlpha * 1.1);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let px = chainLeft - 14; px <= chainLeft + chainW + 24; px += 4) {
        const u = (px - chainLeft) / Math.max(1, chainW);
        const py = highwayY - 38 + Math.sin(u * Math.PI * 3.2 - phase * 1.1) * 16;
        if (px === chainLeft - 14) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      /* Teal carry highway line */
      ctx.strokeStyle = K.withAlpha(pal.teal, accentAlpha);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(chainLeft - 24, highwayY);
      ctx.lineTo(chainLeft + chainW + 30, highwayY);
      ctx.stroke();

      /* Moving carry pulse along highway */
      const pulseFrac = (phase * 0.18) % 1;
      const pulseX = chainLeft - 14 + pulseFrac * (chainW + 36);
      const grad = ctx.createRadialGradient(pulseX, highwayY, 2, pulseX, highwayY, 34);
      grad.addColorStop(0, K.withAlpha(pal.teal, isDark ? 0.55 : 0.42));
      grad.addColorStop(1, K.withAlpha(pal.teal, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pulseX, highwayY, 34, 0, Math.PI * 2);
      ctx.fill();

      /* Unrolled hidden cells */
      for (let i = 0; i < nCells; i++) {
        const cx = chainLeft + i * cellSpacing;
        const waveAct = 0.5 + 0.5 * Math.sin(phase * 1.4 - i * 0.9);

        if (i < nCells - 1) {
          const nx = chainLeft + (i + 1) * cellSpacing;
          K.drawArrow(
            ctx,
            cx + cellSize * 0.5 + 3,
            cellY,
            nx - cellSize * 0.5 - 3,
            cellY,
            K.withAlpha(pal.blue, accentAlpha),
            1.8,
            7
          );
        }

        /* Vertical highway link */
        ctx.strokeStyle = K.withAlpha(pal.teal, lineAlpha * 1.2);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cellY - cellSize * 0.5);
        ctx.lineTo(cx, highwayY + 6);
        ctx.stroke();

        /* Gate dot on highway */
        ctx.fillStyle = pal.bg;
        ctx.strokeStyle = K.withAlpha(pal.teal, accentAlpha * 1.2);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, highwayY, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        /* Cell box */
        drawRoundedRect(ctx, cx - cellSize * 0.5, cellY - cellSize * 0.5, cellSize, cellSize, 5);
        ctx.fillStyle = K.withAlpha(pal.cardinal, 0.05 + 0.14 * waveAct);
        ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.22 + 0.24 * waveAct);
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();

        /* Input stem below */
        ctx.strokeStyle = K.withAlpha(pal.ink, lineAlpha);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, cellY + cellSize * 0.5 + 22);
        ctx.lineTo(cx, cellY + cellSize * 0.5 + 3);
        ctx.stroke();

        ctx.fillStyle = K.withAlpha(pal.ink, lineAlpha * 1.3);
        ctx.beginPath();
        ctx.arc(cx, cellY + cellSize * 0.5 + 24, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Right side: 2D Spatiotemporal ConvLSTM Lattice with Drifting Wave Blob */
      const gridN = 8;
      const cellPx = Math.min(26, Math.max(16, Math.min(w * 0.28, h * 0.44) / gridN));
      const gridSide = gridN * cellPx;
      const gx0 = w - gridSide - Math.max(28, w * 0.055);
      const gy0 = Math.max(28, h * 0.16);

      if (gx0 > w * 0.48) {
        const bx = 3.5 + 2.1 * Math.cos(phase * 0.55);
        const by = 3.5 + 2.1 * Math.sin(phase * 0.43);

        for (let r = 0; r < gridN; r++) {
          for (let c = 0; c < gridN; c++) {
            const d2 = (c - bx) * (c - bx) + (r - by) * (r - by);
            const val = Math.exp(-d2 / 3.4);
            const px = gx0 + c * cellPx;
            const py = gy0 + r * cellPx;
            ctx.fillStyle = K.withAlpha(pal.cardinal, val * (isDark ? 0.34 : 0.24));
            ctx.fillRect(px + 1, py + 1, cellPx - 2, cellPx - 2);
            ctx.strokeStyle = K.withAlpha(pal.ink, isDark ? 0.11 : 0.09);
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 0.5, py + 0.5, cellPx - 1, cellPx - 1);
          }
        }

        /* Moving 3x3 convolutional kernel footprint */
        const kc = K.clamp(Math.round(bx) - 1, 0, gridN - 3);
        const kr = K.clamp(Math.round(by) - 1, 0, gridN - 3);
        ctx.strokeStyle = K.withAlpha(pal.teal, accentAlpha * 1.4);
        ctx.lineWidth = 2;
        ctx.strokeRect(gx0 + kc * cellPx + 0.5, gy0 + kr * cellPx + 0.5, 3 * cellPx - 1, 3 * cellPx - 1);

        /* Faint ghost trailing frame offset */
        ctx.strokeStyle = K.withAlpha(pal.blue, lineAlpha);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(gx0 - 16, gy0 - 16, gridSide, gridSide);
        ctx.setLineDash([]);
      }

      ctx.restore();
    }

    api.registerAnimationLoop(function (dt) {
      phase += dt;
      draw();
    });

    draw();

    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     02 · Learning from sequences: Memoryless MLP vs Stateful RNN
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-problem', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Sequence prediction comparing memoryless MLP against stateful RNN'
    });

    let pal = api.getPalette();
    let signalType = 'oscillator';
    let inspectT = 16;
    let playing = false;
    let playAccum = 0;

    const N = 40;
    let data = null;

    function buildData() {
      const x = new Float64Array(N + 1);
      for (let t = 0; t <= N; t++) {
        if (signalType === 'oscillator') {
          x[t] = Math.sin(0.36 * t + 0.25);
        } else if (signalType === 'wave') {
          const env = 0.45 + 0.55 * Math.exp(-Math.pow((t - 20) / 11, 2));
          x[t] = env * Math.sin(0.48 * t);
        } else {
          /* Running signed pulse memory: sign flips whenever an impulse occurs */
          let s = 0.65;
          for (let k = 1; k <= t; k++) {
            if (k === 8 || k === 19 || k === 31) s = -s;
          }
          x[t] = s * Math.sin(0.32 * t);
        }
      }

      /* Fit Memoryless MLP proxy: y_hat(t) = a0 + a1*x_t + a2*tanh(2*x_t) + a3*x_t^3 */
      const mlpFeats = [];
      const targets = [];
      for (let t = 0; t < N; t++) {
        const v = x[t];
        mlpFeats.push([1, v, Math.tanh(2.2 * v), v * v * v]);
        targets.push(x[t + 1]);
      }
      const wMlp = ridgeFit(mlpFeats, targets, 1e-3);
      const mlpPred = new Float64Array(N);
      let mlpSq = 0;
      for (let t = 0; t < N; t++) {
        const f = mlpFeats[t];
        const p = wMlp[0] * f[0] + wMlp[1] * f[1] + wMlp[2] * f[2] + wMlp[3] * f[3];
        mlpPred[t] = p;
        mlpSq += (p - targets[t]) * (p - targets[t]);
      }

      /* Fit Stateful 4-unit Elman RNN readout: h_t = tanh(W_h h_{t-1} + W_x x_t) */
      const Wh = [
        [0.62, -0.52, 0.14, 0.08],
        [0.52, 0.62, -0.10, 0.12],
        [-0.18, 0.24, 0.72, -0.30],
        [0.12, -0.20, 0.30, 0.70]
      ];
      const Wx = [0.75, 0.22, -0.58, 0.46];
      const hPrev = [0, 0, 0, 0];
      const rnnFeats = [];
      for (let t = 0; t < N; t++) {
        const hNext = [0, 0, 0, 0];
        for (let i = 0; i < 4; i++) {
          let z = Wx[i] * x[t];
          for (let j = 0; j < 4; j++) z += Wh[i][j] * hPrev[j];
          hNext[i] = Math.tanh(z);
        }
        for (let i = 0; i < 4; i++) hPrev[i] = hNext[i];
        rnnFeats.push([1, x[t], hNext[0], hNext[1], hNext[2], hNext[3]]);
      }
      const wRnn = ridgeFit(rnnFeats, targets, 1e-3);
      const rnnPred = new Float64Array(N);
      let rnnSq = 0;
      for (let t = 0; t < N; t++) {
        const f = rnnFeats[t];
        let p = 0;
        for (let j = 0; j < f.length; j++) p += wRnn[j] * f[j];
        rnnPred[t] = p;
        rnnSq += (p - targets[t]) * (p - targets[t]);
      }

      /* Find pair of steps with near-identical x_t but opposite next-step velocity */
      let bestPair = [6, 15];
      let bestScore = -Infinity;
      for (let a = 3; a < N - 6; a++) {
        for (let b = a + 4; b < N - 2; b++) {
          const dx = Math.abs(x[a] - x[b]);
          const dv = Math.abs((x[a + 1] - x[a]) - (x[b + 1] - x[b]));
          const score = dv - 4.5 * dx;
          if (score > bestScore) {
            bestScore = score;
            bestPair = [a, b];
          }
        }
      }

      data = {
        x: x,
        targets: targets,
        mlpPred: mlpPred,
        rnnPred: rnnPred,
        mlpRmse: Math.sqrt(mlpSq / N),
        rnnRmse: Math.sqrt(rnnSq / N),
        ambigPair: bestPair
      };
    }

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'oscillator', label: 'Oscillator' },
        { value: 'wave', label: 'Wave Packet' },
        { value: 'flip', label: 'Phase Flip' }
      ],
      value: signalType,
      onChange: function (v) {
        signalType = v;
        buildData();
        draw();
      }
    });

    const stepSlider = K.addSlider(ui.toolbar, {
      label: 'Step t',
      min: 2,
      max: N - 2,
      step: 1,
      value: inspectT,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) {
        inspectT = Math.round(v);
        draw();
      }
    });

    const playBtn = K.addButton(ui.toolbar, 'Play', function () {
      playing = !playing;
      playBtn.setLabel(playing ? 'Pause' : 'Play');
      playBtn.setActive(playing);
    });

    function draw() {
      if (!data) buildData();
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const narrow = w < 440;
      const padL = 66;
      const padR = 18;
      const splitGap = 14;
      const errH = Math.max(54, Math.round(h * 0.23));

      /* Top legend (wraps cleanly onto 2 rows on narrow phones) */
      const leg = drawLegendRow(ctx, narrow ? 14 : padL, narrow ? 14 : 18, [
        { label: 'True x(t+1)', color: pal.inkStrong, lw: 2.2 },
        { label: 'Stateful RNN', color: pal.teal, lw: 2.5 },
        { label: 'Memoryless MLP', color: pal.cardinal, lw: 2.2, dash: [6, 4] }
      ], pal, w - 10);

      const topY = Math.max(40, leg.bottomY + 8);
      const mainH = Math.max(82, h - topY - errH - splitGap - 46);

      /* Main trajectory plot (shares x-axis with error panel below) */
      const mainRect = { x: padL, y: topY, w: w - padL - padR, h: mainH };
      const ax1 = K.drawAxesFrame(ctx, mainRect, pal, {
        xMin: 0,
        xMax: N - 1,
        yMin: -1.25,
        yMax: 1.25,
        yTicks: [-1, 0, 1],
        xTicks: [],
        yLabel: 'Next value',
        yLabelOffset: 48
      });

      const ts = new Array(N);
      for (let t = 0; t < N; t++) ts[t] = t;

      ctx.save();
      ctx.beginPath();
      ctx.rect(mainRect.x, mainRect.y, mainRect.w, mainRect.h);
      ctx.clip();

      /* Highlight ambiguous pair where x_a approx x_b */
      const pa = data.ambigPair[0];
      const pb = data.ambigPair[1];
      [pa, pb].forEach(function (idx) {
        const px = ax1.toX(idx);
        ctx.fillStyle = pal.amberSoft;
        ctx.fillRect(px - 6, mainRect.y, 12, mainRect.h);
      });

      drawPolyline(ctx, ts, data.targets, ax1.toX, ax1.toY, pal.inkStrong, 2.2);
      drawPolyline(ctx, ts, data.mlpPred, ax1.toX, ax1.toY, pal.cardinal, 2.2, [6, 4]);
      drawPolyline(ctx, ts, data.rnnPred, ax1.toX, ax1.toY, pal.teal, 2.6);

      /* Active cursor line at inspectT */
      const curX = ax1.toX(inspectT);
      ctx.strokeStyle = K.withAlpha(pal.blue, 0.72);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(curX, mainRect.y);
      ctx.lineTo(curX, mainRect.y + mainRect.h);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Dots at active step */
      const dots = [
        { y: data.targets[inspectT], c: pal.inkStrong, r: 4.5 },
        { y: data.mlpPred[inspectT], c: pal.cardinal, r: 4.5 },
        { y: data.rnnPred[inspectT], c: pal.teal, r: 4.5 }
      ];
      dots.forEach(function (d) {
        ctx.fillStyle = d.c;
        ctx.beginPath();
        ctx.arc(curX, ax1.toY(d.y), d.r, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();

      /* Bottom absolute error strip */
      const errRect = { x: padL, y: topY + mainH + splitGap, w: w - padL - padR, h: errH };
      const mlpErr = new Float64Array(N);
      const rnnErr = new Float64Array(N);
      let maxErr = 0.35;
      for (let t = 0; t < N; t++) {
        mlpErr[t] = Math.abs(data.mlpPred[t] - data.targets[t]);
        rnnErr[t] = Math.abs(data.rnnPred[t] - data.targets[t]);
        if (mlpErr[t] > maxErr) maxErr = mlpErr[t];
      }
      const yErrMax = Math.ceil(maxErr * 5) / 5;

      const ax2 = K.drawAxesFrame(ctx, errRect, pal, {
        xMin: 0,
        xMax: N - 1,
        yMin: 0,
        yMax: yErrMax,
        yTicks: [0, Number((yErrMax * 0.5).toFixed(1)), yErrMax],
        xInt: true,
        xLabel: 'Time step t',
        yLabel: '|Error|',
        yLabelOffset: 48
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(errRect.x, errRect.y, errRect.w, errRect.h);
      ctx.clip();

      const barW = Math.max(2, (errRect.w / N) * 0.55);
      for (let t = 0; t < N; t++) {
        const bx = ax2.toX(t) - barW * 0.5;
        const y0 = ax2.toY(0);
        const yM = ax2.toY(mlpErr[t]);
        ctx.fillStyle = K.withAlpha(pal.cardinal, t === inspectT ? 0.85 : 0.35);
        ctx.fillRect(bx, yM, barW, y0 - yM);

        const yR = ax2.toY(rnnErr[t]);
        ctx.fillStyle = K.withAlpha(pal.teal, t === inspectT ? 0.95 : 0.72);
        ctx.fillRect(bx, yR, barW, y0 - yR);
      }
      ctx.restore();

      ui.setReadout([
        { key: 'Step t', val: String(inspectT) },
        { key: 'x_t', val: K.fmt(data.x[inspectT], 2) },
        { key: 'MLP RMSE', val: K.fmt(data.mlpRmse, 3) },
        { key: 'RNN RMSE', val: K.fmt(data.rnnRmse, 3) }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      playAccum += dt;
      if (playAccum >= 0.22) {
        playAccum = 0;
        inspectT = inspectT >= N - 2 ? 2 : inspectT + 1;
        stepSlider.setValue(inspectT, true);
        draw();
      }
    });

    buildData();
    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     04 · Vanilla RNN & state: Interactive Elman Cell
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-vanilla', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Interactive Elman RNN cell state trajectory'
    });

    let pal = api.getPalette();
    let Wh = 0.85;
    let Wx = 0.70;
    let bias = 0.0;
    let inputKind = 'pulse';

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'pulse', label: 'Pulse' },
        { value: 'step', label: 'Step' },
        { value: 'sine', label: 'Sine' }
      ],
      value: inputKind,
      onChange: function (v) { inputKind = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'W_h',
      min: -1.6,
      max: 1.6,
      step: 0.05,
      value: Wh,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { Wh = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'W_x',
      min: -1.5,
      max: 1.5,
      step: 0.05,
      value: Wx,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { Wx = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Bias b',
      min: -0.6,
      max: 0.6,
      step: 0.05,
      value: bias,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { bias = v; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const T = 32;
      const ts = new Array(T + 1);
      const xs = new Float64Array(T + 1);
      const hs = new Float64Array(T + 1);

      let maxAbsH = 0;
      for (let t = 0; t <= T; t++) {
        ts[t] = t;
        if (inputKind === 'pulse') {
          xs[t] = (t === 3 || t === 4) ? 1.0 : (t === 18 ? -0.9 : 0.0);
        } else if (inputKind === 'step') {
          xs[t] = t >= 5 && t <= 16 ? 0.8 : 0.0;
        } else {
          xs[t] = 0.85 * Math.sin(0.38 * t);
        }
        if (t === 0) {
          hs[t] = 0;
        } else {
          hs[t] = Math.tanh(Wh * hs[t - 1] + Wx * xs[t] + bias);
        }
        if (Math.abs(hs[t]) > maxAbsH) maxAbsH = Math.abs(hs[t]);
      }

      /* Top mini Elman cell schematic strip */
      const stripH = 76;
      const cx = w * 0.5;
      const cy = 50;
      const boxW = Math.min(220, Math.max(182, w * 0.44));
      const boxH = 36;

      /* Self-loop arc labeled W_h */
      ctx.save();
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + boxW * 0.34, cy - boxH * 0.5);
      ctx.bezierCurveTo(cx + boxW * 0.42, cy - boxH * 0.96, cx - boxW * 0.42, cy - boxH * 0.96, cx - boxW * 0.34, cy - boxH * 0.5);
      ctx.stroke();

      ctx.font = K.FONTS.monoBold;
      ctx.fillStyle = pal.cardinal;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('W_h', cx, 4);

      /* Input arrow W_x */
      const leftStart = Math.max(42, cx - boxW * 0.5 - 58);
      K.drawArrow(ctx, leftStart, cy, cx - boxW * 0.5 - 3, cy, pal.blue, 2.2, 8);
      /* Output arrow h_t */
      const rightEnd = Math.min(w - 42, cx + boxW * 0.5 + 58);
      K.drawArrow(ctx, cx + boxW * 0.5 + 3, cy, rightEnd, cy, pal.teal, 2.2, 8);

      drawRoundedRect(ctx, cx - boxW * 0.5, cy - boxH * 0.5, boxW, boxH, 5);
      ctx.fillStyle = pal.surface;
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.6;
      ctx.fill();
      ctx.stroke();

      ctx.font = K.FONTS.monoBold;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('tanh(Wh·h + Wx·x)', cx, cy);

      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.blue;
      ctx.textAlign = 'right';
      ctx.fillText('x_t', leftStart - 6, cy);
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'left';
      ctx.fillText('h_t', rightEnd + 6, cy);
      ctx.restore();

      /* Trajectory chart below schematic */
      const narrow = w < 440;
      const padL = 74;
      const padR = 18;

      const leg = drawLegendRow(ctx, narrow ? 14 : padL, stripH + 14, [
        { label: 'Hidden state h_t', color: pal.cardinal, lw: 2.6 },
        { label: 'Input x_t', color: pal.blue, lw: 2.0, dash: [5, 4] }
      ], pal, w - 10);

      const plotY = Math.max(stripH + 34, leg.bottomY + 8);
      const plotH = Math.max(94, h - plotY - 48);

      const rect = { x: padL, y: plotY, w: w - padL - padR, h: plotH };
      const ax = K.drawAxesFrame(ctx, rect, pal, {
        xMin: 0,
        xMax: T,
        yMin: -1.15,
        yMax: 1.15,
        yTicks: [-1, -0.5, 0, 0.5, 1],
        xInt: true,
        xLabel: 'Time step t',
        yLabel: 'State / Input',
        yLabelOffset: 54
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();

      /* Zero baseline */
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rect.x, ax.toY(0));
      ctx.lineTo(rect.x + rect.w, ax.toY(0));
      ctx.stroke();

      /* Draw input stems + curve */
      drawPolyline(ctx, ts, xs, ax.toX, ax.toY, pal.blue, 2.0, [5, 4]);
      drawPolyline(ctx, ts, hs, ax.toX, ax.toY, pal.cardinal, 2.6);

      /* Discrete markers on h_t */
      ctx.fillStyle = pal.cardinal;
      for (let t = 0; t <= T; t += 2) {
        ctx.beginPath();
        ctx.arc(ax.toX(t), ax.toY(hs[t]), 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      let regime = 'Fading memory';
      if (Math.abs(Wh) > 1.05) {
        regime = Wh < 0 ? 'Limit cycle' : 'Saturated latch';
      } else if (Wh < -0.15) {
        regime = 'Damped oscillate';
      } else if (Math.abs(Wh) >= 0.9) {
        regime = 'Slow decay';
      }

      ui.setReadout([
        { key: 'W_h', val: K.fmt(Wh, 2) },
        { key: 'W_x', val: K.fmt(Wx, 2) },
        { key: 'max |h_t|', val: K.fmt(maxAbsH, 2) },
        { key: 'Regime', val: regime }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     05 · Unrolling through time: Folded Loop vs T-Step DAG
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-unroll', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Folded RNN feedback loop unrolled into T time steps with shared weights'
    });

    let pal = api.getPalette();
    let stepsT = 5;
    let activeStep = 3;
    let viewMode = 'both';

    const stepSlider = K.addSlider(ui.toolbar, {
      label: 'Horizon T',
      min: 3,
      max: 7,
      step: 1,
      value: stepsT,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) {
        stepsT = Math.round(v);
        if (activeStep > stepsT) activeStep = stepsT;
        draw();
      }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'both', label: 'Folded + Unrolled' },
        { value: 'unrolled', label: 'Unrolled Focus' }
      ],
      value: viewMode,
      onChange: function (v) { viewMode = v; draw(); }
    });

    K.addButton(ui.toolbar, 'Step Forward', function () {
      activeStep = activeStep >= stepsT ? 1 : activeStep + 1;
      draw();
    }, { primary: true });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      /* Compute concrete forward activations along T steps */
      const xs = new Float64Array(stepsT);
      const hs = new Float64Array(stepsT);
      const ys = new Float64Array(stepsT);
      let hPrev = 0;
      for (let t = 0; t < stepsT; t++) {
        xs[t] = Math.sin(0.9 * (t + 1));
        hs[t] = Math.tanh(0.72 * hPrev + 0.85 * xs[t]);
        ys[t] = 0.90 * hs[t];
        hPrev = hs[t];
      }

      const midY = h * 0.52;
      const topY = Math.max(46, midY - 88);
      const botY = Math.min(h - 38, midY + 88);

      let unrollLeft = 36;
      if (viewMode === 'both' && w >= 420) {
        /* Left folded loop */
        const fx = Math.max(62, w * 0.14);
        const fSize = 48;

        ctx.save();
        ctx.font = K.FONTS.title;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('Folded', fx, 14);

        /* Self-loop arc */
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(fx + fSize * 0.45, midY - fSize * 0.35, 22, -Math.PI * 0.72, Math.PI * 0.55);
        ctx.stroke();

        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = pal.cardinal;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('W_h', fx + fSize * 0.50, midY - fSize * 0.85);

        /* Folded box */
        drawRoundedRect(ctx, fx - fSize * 0.5, midY - fSize * 0.5, fSize, fSize, 6);
        ctx.fillStyle = pal.surface;
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.2;
        ctx.fill();
        ctx.stroke();

        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('h', fx, midY);

        /* Input / output stems */
        K.drawArrow(ctx, fx, botY - 12, fx, midY + fSize * 0.5 + 3, pal.blue, 2.0, 7);
        K.drawArrow(ctx, fx, midY - fSize * 0.5 - 3, fx, topY + 14, pal.teal, 2.0, 7);

        ctx.font = K.FONTS.mono;
        ctx.fillStyle = pal.blue;
        ctx.textBaseline = 'top';
        ctx.fillText('x', fx, botY - 8);
        ctx.fillStyle = pal.teal;
        ctx.textBaseline = 'bottom';
        ctx.fillText('y', fx, topY + 10);

        /* Divider arrow into unrolled panel */
        const divX = Math.max(144, w * 0.28);
        ctx.strokeStyle = pal.border;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(divX - 16, 28);
        ctx.lineTo(divX - 16, h - 22);
        ctx.stroke();
        ctx.setLineDash([]);

        K.drawArrow(ctx, divX - 28, midY, divX - 4, midY, pal.inkMuted, 2.0, 7);
        ctx.restore();

        unrollLeft = divX + 16;
      }

      /* Right unrolled T-step computational graph */
      const unrollRight = w - 22;
      const availW = Math.max(120, unrollRight - unrollLeft);
      const spacing = availW / Math.max(1, stepsT);
      const cellW = Math.min(54, Math.max(30, spacing * 0.54));
      const cellH = 48;

      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      K.drawFittedText(
        ctx,
        'Unrolled ' + stepsT + ' steps (shared W_h)',
        unrollLeft,
        14,
        Math.max(100, w - unrollLeft - 14)
      );
      ctx.restore();

      for (let t = 0; t < stepsT; t++) {
        const cx = unrollLeft + (t + 0.5) * spacing;
        const isActive = (t + 1) === activeStep;
        const isVisited = (t + 1) <= activeStep;

        /* Horizontal recurrent shared-weight arrow W_h */
        if (t < stepsT - 1) {
          const nx = unrollLeft + (t + 1.5) * spacing;
          const activeLink = (t + 1) < activeStep;
          K.drawArrow(
            ctx,
            cx + cellW * 0.5 + 2,
            midY,
            nx - cellW * 0.5 - 3,
            midY,
            activeLink ? pal.cardinal : K.withAlpha(pal.cardinal, 0.55),
            activeLink ? 2.8 : 2.0,
            7
          );
          if (spacing >= 56) {
            ctx.save();
            ctx.font = K.FONTS.mono;
            ctx.fillStyle = pal.cardinal;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText('W_h', (cx + nx) * 0.5, midY - 7);
            ctx.restore();
          }
        }

        /* Input arrow W_x */
        K.drawArrow(ctx, cx, botY - 14, cx, midY + cellH * 0.5 + 3, isVisited ? pal.blue : K.withAlpha(pal.blue, 0.45), 2.0, 7);
        /* Output arrow W_y */
        K.drawArrow(ctx, cx, midY - cellH * 0.5 - 3, cx, topY + 14, isVisited ? pal.teal : K.withAlpha(pal.teal, 0.45), 2.0, 7);

        /* Cell box with live activation fill bar */
        drawRoundedRect(ctx, cx - cellW * 0.5, midY - cellH * 0.5, cellW, cellH, 5);
        ctx.fillStyle = isActive ? pal.cardinalSoft : pal.surface;
        ctx.strokeStyle = isActive ? pal.cardinal : (isVisited ? pal.inkStrong : pal.borderStrong);
        ctx.lineWidth = isActive ? 2.4 : 1.5;
        ctx.fill();
        ctx.stroke();

        /* Activation level indicator bar inside bottom of cell */
        const barFrac = Math.min(1, Math.abs(hs[t]));
        const barColor = hs[t] >= 0 ? pal.teal : pal.amber;
        ctx.fillStyle = K.withAlpha(barColor, 0.35);
        ctx.fillRect(cx - cellW * 0.5 + 3, midY + cellH * 0.5 - 4 - barFrac * (cellH - 10), cellW - 6, barFrac * (cellH - 10));

        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('h' + (t + 1), cx, midY);

        /* Input and output labels */
        ctx.font = K.FONTS.mono;
        ctx.fillStyle = pal.blue;
        ctx.textBaseline = 'top';
        ctx.fillText('x' + (t + 1), cx, botY - 9);

        ctx.fillStyle = pal.teal;
        ctx.textBaseline = 'bottom';
        ctx.fillText('y' + (t + 1), cx, topY + 10);
      }

      const dH = 64;
      const dX = 32;
      const dY = 32;
      const uniqueParams = dH * dH + dH * dX + dY * dH + dH + dY;

      ui.setReadout([
        { key: 'Horizon T', val: String(stepsT) },
        { key: 'Active step', val: 't = ' + activeStep },
        { key: 'h_t value', val: K.fmt(hs[activeStep - 1], 2) },
        { key: 'Shared params (64,32)', val: K.fmtInt(uniqueParams) + ' (fixed)' }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     06 · Vanishing gradients: Live BPTT Log-Magnitude over T=40 Steps
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-bptt', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'BPTT gradient norm over 40 steps versus spectral radius'
    });

    let pal = api.getPalette();
    let rho = 0.78;
    let actKind = 'tanh';
    let showLstm = true;

    K.addSlider(ui.toolbar, {
      label: 'Spectral ρ(W_h)',
      min: 0.50,
      max: 1.40,
      step: 0.02,
      value: rho,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { rho = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'tanh', label: 'tanh' },
        { value: 'linear', label: 'Linear' },
        { value: 'leaky', label: 'LeakyReLU' }
      ],
      value: actKind,
      onChange: function (v) { actKind = v; draw(); }
    });

    K.addToggle(ui.toolbar, 'LSTM ref', showLstm, function (flag) {
      showLstm = flag;
      draw();
    });

    function computeBptt() {
      const T = 40;
      const D = 4;
      /* 4x4 orthogonal rotation matrix scaled by rho so exact spectral radius = rho */
      const c1 = Math.cos(0.47);
      const s1 = Math.sin(0.47);
      const c2 = Math.cos(0.83);
      const s2 = Math.sin(0.83);
      const Q = [
        [c1, -s1, 0, 0],
        [s1, c1, 0, 0],
        [0, 0, c2, -s2],
        [0, 0, s2, c2]
      ];
      const W = Q.map(function (row) {
        return row.map(function (v) { return v * rho; });
      });

      /* Forward pass to get realistic pre-activations and derivatives */
      const hHist = [];
      const dActHist = [];
      let hVec = [0.25, -0.18, 0.22, -0.12];
      for (let t = 0; t < T; t++) {
        const xIn = [
          0.32 * Math.sin(0.31 * t),
          0.26 * Math.cos(0.23 * t),
          0.28 * Math.sin(0.41 * t + 0.5),
          0.20 * Math.cos(0.37 * t)
        ];
        const nextH = [0, 0, 0, 0];
        const dAct = [1, 1, 1, 1];
        for (let i = 0; i < D; i++) {
          let z = xIn[i];
          for (let j = 0; j < D; j++) z += W[i][j] * hVec[j];
          if (actKind === 'tanh') {
            const th = Math.tanh(z);
            nextH[i] = th;
            dAct[i] = 1 - th * th;
          } else if (actKind === 'leaky') {
            nextH[i] = z > 0 ? Math.min(z, 50) : Math.max(0.1 * z, -50);
            dAct[i] = z > 0 ? 1 : 0.1;
          } else {
            nextH[i] = K.clamp(z, -50, 50);
            dAct[i] = 1;
          }
        }
        hVec = nextH;
        hHist.push(hVec);
        dActHist.push(dAct);
      }

      /* Backward BPTT propagation of unit loss gradient g_T = [0.5, 0.5, 0.5, 0.5] */
      const lags = [];
      const rnnNorms = [];
      const lstmNorms = [];
      let g = [0.5, 0.5, 0.5, 0.5];
      for (let lag = 0; lag < T; lag++) {
        const k = T - 1 - lag;
        const norm = Math.hypot(g[0], g[1], g[2], g[3]);
        lags.push(lag);
        rnnNorms.push(K.clamp(norm, 1e-14, 1e8));
        lstmNorms.push(Math.pow(0.965, lag));

        /* g_{k-1} = W^T (dAct_k * g_k) */
        const d = dActHist[k];
        const scaled = [d[0] * g[0], d[1] * g[1], d[2] * g[2], d[3] * g[3]];
        const gPrev = [0, 0, 0, 0];
        for (let j = 0; j < D; j++) {
          let acc = 0;
          for (let i = 0; i < D; i++) acc += W[i][j] * scaled[i];
          gPrev[j] = K.clamp(acc, -1e9, 1e9);
        }
        g = gPrev;
      }

      return { lags: lags, rnnNorms: rnnNorms, lstmNorms: lstmNorms };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const res = computeBptt();
      const actLabel = actKind === 'leaky' ? 'LeakyReLU' : actKind;
      const series = [
        {
          label: 'RNN (' + actLabel + ', ρ=' + K.fmt(rho, 2) + ')',
          xs: res.lags,
          values: res.rnnNorms,
          color: pal.cardinal,
          lw: 2.6,
          marker: true
        }
      ];
      if (showLstm) {
        series.push({
          label: 'LSTM highway (f=0.965)',
          xs: res.lags,
          values: res.lstmNorms,
          color: pal.teal,
          lw: 2.3,
          dash: [6, 4]
        });
      }

      K.drawLogPlot(ctx, { x: 8, y: 8, w: w - 16, h: h - 16 }, series, pal, {
        title: 'Backward Gradient Norm ||∂L_T / ∂h_k|| vs. Lag (T - k)',
        xLabel: 'Backprop lag (T - k steps)',
        yLabel: '||∂L_T / ∂h_k||',
        xMin: 0,
        xMax: 39,
        yMinExp: -10,
        yMaxExp: 5,
        tol: 1e-6,
        tolLabel: 'vanished floor (1e-6)',
        legendPos: 'top'
      });

      const g10 = res.rnnNorms[10];
      const g35 = res.rnnNorms[35];
      let status = 'Stable band';
      if (g35 < 1e-4) status = 'Vanishing';
      else if (g35 > 50) status = 'Exploding';

      ui.setReadout([
        { key: 'ρ(W_h)', val: K.fmt(rho, 2) },
        { key: 'Lag 10', val: K.fmtSci(g10, 1) },
        { key: 'Lag 35', val: K.fmtSci(g35, 1) },
        { key: 'Diagnosis', val: status }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     07 · Gradient clipping: 2D Steep-Cliff Loss Landscape
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-clip', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: '2D steep-cliff loss landscape comparing unclipped versus norm-clipped gradient descent'
    });

    let pal = api.getPalette();
    let tau = 0.75;
    let lr = 0.20;
    let maxSteps = 18;

    K.addSlider(ui.toolbar, {
      label: 'Clip τ',
      min: 0.20,
      max: 2.50,
      step: 0.05,
      value: tau,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { tau = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Step η',
      min: 0.08,
      max: 0.34,
      step: 0.01,
      value: lr,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { lr = v; draw(); }
    });

    const stepBtn = K.addSlider(ui.toolbar, {
      label: 'Iters',
      min: 1,
      max: 24,
      step: 1,
      value: maxSteps,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { maxSteps = Math.round(v); draw(); }
    });

    /* Steep recurrent cliff loss: gentle bowl + exponential wall on right */
    function lossFn(w1, w2) {
      const wallArg = K.clamp(6.0 * (w1 - 0.62), -20, 12);
      return 0.38 * (w1 + 0.62) * (w1 + 0.62) + 0.68 * (w2 - 0.05) * (w2 - 0.05) + 0.14 * Math.exp(wallArg);
    }

    function gradFn(w1, w2) {
      const wallArg = K.clamp(6.0 * (w1 - 0.62), -20, 12);
      const dw1 = 0.76 * (w1 + 0.62) + 0.84 * Math.exp(wallArg);
      const dw2 = 1.36 * (w2 - 0.05);
      return [dw1, dw2];
    }

    function rollout(useClip) {
      let w1 = 0.94;
      let w2 = 0.76;
      const pts = [[w1, w2]];
      let maxNorm = 0;
      let clippedCount = 0;

      for (let k = 0; k < maxSteps; k++) {
        const g = gradFn(w1, w2);
        const norm = Math.hypot(g[0], g[1]);
        if (norm > maxNorm) maxNorm = norm;
        let scale = 1;
        if (useClip && norm > tau) {
          scale = tau / norm;
          clippedCount += 1;
        }
        w1 = K.clamp(w1 - lr * g[0] * scale, -2.5, 2.5);
        w2 = K.clamp(w2 - lr * g[1] * scale, -2.0, 2.0);
        pts.push([w1, w2]);
      }
      return { pts: pts, maxNorm: maxNorm, clippedCount: clippedCount, finalL: lossFn(w1, w2) };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const raw = rollout(false);
      const clipped = rollout(true);

      const narrow = w < 440;
      const padL = 78;
      const padR = 18;
      const padB = 48;

      const leg = drawLegendRow(ctx, narrow ? 14 : padL, narrow ? 14 : 18, [
        { label: 'Clipped GD', color: pal.teal, lw: 2.6 },
        { label: 'Unclipped GD', color: pal.cardinal, lw: 2.2, dash: [6, 4] }
      ], pal, w - 10);

      const padT = Math.max(40, leg.bottomY + 8);
      const rect = { x: padL, y: padT, w: w - padL - padR, h: h - padT - padB };

      const xMin = -1.75;
      const xMax = 1.25;
      const yMin = -1.05;
      const yMax = 1.15;

      /* Render smooth log-loss contour field inside plot rect */
      const cols = 42;
      const rows = 28;
      const cw = rect.w / cols;
      const ch = rect.h / rows;
      for (let r = 0; r < rows; r++) {
        const wy = yMax - ((r + 0.5) / rows) * (yMax - yMin);
        for (let c = 0; c < cols; c++) {
          const wx = xMin + ((c + 0.5) / cols) * (xMax - xMin);
          const lv = Math.log10(1 + lossFn(wx, wy));
          const t = K.clamp(lv / 2.2, 0, 1);
          const col = K.mixRgb(pal.surface, pal.amber, t * 0.55);
          ctx.fillStyle = col;
          ctx.fillRect(rect.x + c * cw, rect.y + r * ch, cw + 0.8, ch + 0.8);
        }
      }

      const ax = K.drawAxesFrame(ctx, rect, pal, {
        xMin: xMin,
        xMax: xMax,
        yMin: yMin,
        yMax: yMax,
        yTicks: [-1, -0.5, 0, 0.5, 1],
        xLabel: narrow ? 'Weight w_1 (cliff wall on right)' : 'Recurrent weight w_1 (cliff wall on right)',
        yLabel: 'Weight w_2',
        yLabelOffset: 60
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();

      /* Cliff wall indicator line */
      const cliffX = ax.toX(0.76);
      ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.55);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cliffX, rect.y);
      ctx.lineTo(cliffX, rect.y + rect.h);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = K.FONTS.sansBold;
      const cliffLbl = 'Steep cliff →';
      const cliffW = ctx.measureText(cliffLbl).width;
      ctx.fillStyle = K.withAlpha(pal.canvasBg, 0.82);
      ctx.fillRect(cliffX - 11 - cliffW, rect.y + 6, cliffW + 6, 19);
      ctx.fillStyle = pal.cardinal;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(cliffLbl, cliffX - 8, rect.y + 8);

      /* Minimum dot at (-0.62, 0.05) */
      const mx = ax.toX(-0.62);
      const my = ax.toY(0.05);
      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(mx, my, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = K.FONTS.sansBold;
      const minW = ctx.measureText('min').width;
      ctx.fillStyle = K.withAlpha(pal.canvasBg, 0.82);
      ctx.fillRect(mx - minW * 0.5 - 3, my + 7, minW + 6, 18);
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('min', mx, my + 9);

      /* Draw unclipped trajectory */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let i = 0; i < raw.pts.length; i++) {
        const px = ax.toX(raw.pts[i][0]);
        const py = ax.toY(raw.pts[i][1]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 1; i < Math.min(4, raw.pts.length); i++) {
        ctx.fillStyle = pal.cardinal;
        ctx.beginPath();
        ctx.arc(ax.toX(raw.pts[i][0]), ax.toY(raw.pts[i][1]), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Draw clipped trajectory */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < clipped.pts.length; i++) {
        const px = ax.toX(clipped.pts[i][0]);
        const py = ax.toY(clipped.pts[i][1]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      for (let i = 0; i < clipped.pts.length; i++) {
        ctx.fillStyle = i === 0 ? pal.inkStrong : pal.teal;
        ctx.beginPath();
        ctx.arc(ax.toX(clipped.pts[i][0]), ax.toY(clipped.pts[i][1]), i === 0 ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Start label placed below start marker with crisp halo clear of cliff label */
      const sx = ax.toX(0.94);
      const sy = ax.toY(0.76);
      ctx.font = K.FONTS.monoBold;
      const startX = Math.min(rect.x + rect.w - 6, sx + 14);
      const startW = ctx.measureText('start').width;
      ctx.fillStyle = K.withAlpha(pal.canvasBg, 0.84);
      ctx.fillRect(startX - startW - 3, sy + 9, startW + 6, 18);
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('start', startX, sy + 11);

      ctx.restore();

      ui.setReadout([
        { key: 'Clip τ', val: K.fmt(tau, 2) },
        { key: 'Peak ||g||', val: K.fmt(raw.maxNorm, 1) },
        { key: 'Clipped iters', val: String(clipped.clippedCount) },
        { key: 'Final L (Clip/Raw)', val: K.fmt(clipped.finalL, 3) + ' / ' + K.fmt(raw.finalL, 2) }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     08 · LSTM cell & forget gate: Additive Memory Highway
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-lstm-forget', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'LSTM additive memory highway and forget gate retention over 45 steps'
    });

    let pal = api.getPalette();
    let forgetF = 0.97;
    let inputI = 0.15;
    let mode = 'memory';

    K.addSlider(ui.toolbar, {
      label: 'Forget f',
      min: 0.45,
      max: 1.00,
      step: 0.01,
      value: forgetF,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { forgetF = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Input i',
      min: 0.00,
      max: 0.60,
      step: 0.05,
      value: inputI,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { inputI = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'memory', label: 'Cell Memory c_t' },
        { value: 'grad', label: 'Gradient Flow' }
      ],
      value: mode,
      onChange: function (v) { mode = v; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const T = 45;
      const ts = new Array(T + 1);
      const cLstm = new Float64Array(T + 1);
      const hRnn = new Float64Array(T + 1);
      const gLstm = new Float64Array(T + 1);
      const gRnn = new Float64Array(T + 1);

      let c = 0;
      let hr = 0;
      for (let t = 0; t <= T; t++) {
        ts[t] = t;
        const noise = t > 2 ? 0.25 * Math.sin(0.9 * t) : 0;
        c = forgetF * c + (t === 2 ? 1.0 : inputI * noise);
        hr = Math.tanh(0.78 * hr + (t === 2 ? 1.0 : 0.15 * noise));
        cLstm[t] = c;
        hRnn[t] = hr;
        gLstm[t] = Math.pow(Math.max(forgetF, 1e-4), t);
        gRnn[t] = Math.pow(0.74, t);
      }

      if (mode === 'grad') {
        K.drawLogPlot(ctx, { x: 8, y: 8, w: w - 16, h: h - 16 }, [
          { label: 'LSTM ∂c_T/∂c_k = f^lag', xs: ts, values: Array.from(gLstm), color: pal.teal, lw: 2.8, marker: true },
          { label: 'Vanilla RNN (ρ=0.74)', xs: ts, values: Array.from(gRnn), color: pal.cardinal, lw: 2.3, dash: [6, 4] }
        ], pal, {
          title: 'Memory Highway Gradient Survival (45 Steps)',
          xLabel: 'Backprop lag (T - k steps)',
          yLabel: 'Gradient gain',
          xMin: 0,
          xMax: T,
          yMinExp: -7,
          yMaxExp: 0,
          tol: 0.1,
          tolLabel: '10% intact',
          legendPos: 'top'
        });
      } else {
        /* Top highway schematic strip */
        const narrow = w < 440;
        const hy = narrow ? 26 : 30;
        const padL = 66;
        const padR = 18;

        ctx.save();
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 3.0;
        K.drawArrow(ctx, padL, hy, w - padR, hy, pal.teal, 3.0, 9);

        const nodes = 5;
        for (let k = 0; k < nodes; k++) {
          const nx = padL + ((k + 0.5) / nodes) * (w - padL - padR);
          ctx.fillStyle = pal.surface;
          ctx.strokeStyle = pal.teal;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(nx, hy, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = K.FONTS.monoBold;
          ctx.fillStyle = pal.teal;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('×f', nx, hy);
        }
        ctx.restore();

        const leg = drawLegendRow(ctx, narrow ? 14 : padL, narrow ? 52 : 58, [
          { label: 'LSTM cell c_t (f=' + K.fmt(forgetF, 2) + ')', color: pal.teal, lw: 2.6 },
          { label: 'Vanilla RNN h_t', color: pal.cardinal, lw: 2.2, dash: [6, 4] }
        ], pal, w - 10);

        const plotY = Math.max(76, leg.bottomY + 8);
        const rect = { x: padL, y: plotY, w: w - padL - padR, h: Math.max(96, h - plotY - 48) };
        const ax = K.drawAxesFrame(ctx, rect, pal, {
          xMin: 0,
          xMax: T,
          yMin: -0.35,
          yMax: 1.25,
          yTicks: [0, 0.5, 1],
          xInt: true,
          xLabel: narrow ? 'Time step t (pulse at t = 2)' : 'Time step t (initial memory pulse at t = 2)',
          yLabel: 'Stored state',
          yLabelOffset: 48
        });

        ctx.save();
        ctx.beginPath();
        ctx.rect(rect.x, rect.y, rect.w, rect.h);
        ctx.clip();

        /* Initial cue marker */
        const px2 = ax.toX(2);
        ctx.fillStyle = pal.amberSoft;
        ctx.fillRect(px2 - 5, rect.y, 10, rect.h);

        drawPolyline(ctx, ts, hRnn, ax.toX, ax.toY, pal.cardinal, 2.2, [6, 4]);
        drawPolyline(ctx, ts, cLstm, ax.toX, ax.toY, pal.teal, 2.8);
        ctx.restore();
      }

      const halfLife = forgetF >= 0.999 ? Infinity : (Math.log(0.5) / Math.log(forgetF));
      ui.setReadout([
        { key: 'Forget f', val: K.fmt(forgetF, 2) },
        { key: 'Half-life', val: Number.isFinite(halfLife) ? K.fmt(halfLife, 1) + ' steps' : 'Infinite' },
        { key: 'Grad at lag 40', val: K.fmtSci(Math.pow(forgetF, 40), 1) },
        { key: 'Final c_45', val: K.fmt(cLstm[T], 2) }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     09 · LSTM input & output gates: Interactive Full Cell Diagram
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-lstm-gates', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Interactive full LSTM cell diagram with forget, input, and output gates'
    });

    let pal = api.getPalette();
    let fGate = 0.85;
    let iGate = 0.70;
    let oGate = 0.80;
    let cPrev = 0.60;
    let signal = 1.0;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: '1', label: 'Pulse +1' },
        { value: '-1', label: 'Pulse -1' },
        { value: '0', label: 'Zero 0' }
      ],
      value: '1',
      onChange: function (v) { signal = Number(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'f_t',
      min: 0,
      max: 1,
      step: 0.05,
      value: fGate,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { fGate = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'i_t',
      min: 0,
      max: 1,
      step: 0.05,
      value: iGate,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { iGate = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'o_t',
      min: 0,
      max: 1,
      step: 0.05,
      value: oGate,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { oGate = v; draw(); }
    });

    K.addButton(ui.toolbar, 'Step Cell', function () {
      const cCand = Math.tanh(signal);
      cPrev = K.clamp(fGate * cPrev + iGate * cCand, -2.5, 2.5);
      draw();
    }, { primary: true });

    K.addButton(ui.toolbar, 'Reset', function () {
      cPrev = 0.60;
      draw();
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const cCand = Math.tanh(signal);
      const cNext = fGate * cPrev + iGate * cCand;
      const hNext = oGate * Math.tanh(cNext);

      /* Main outer LSTM cell frame */
      const padX = Math.max(46, w * 0.11);
      const cellX = padX;
      const cellW = w - 2 * padX;
      const cellY = 26;
      const cellH = h - 54;

      drawRoundedRect(ctx, cellX, cellY, cellW, cellH, 8);
      ctx.fillStyle = pal.surface;
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.6;
      ctx.fill();
      ctx.stroke();

      const highY = cellY + cellH * 0.23;
      const busY = cellY + cellH * 0.87;
      const barTop = cellY + cellH * 0.39;
      const barH = Math.min(68, Math.max(40, cellH * 0.27));

      const xF = cellX + cellW * 0.15;
      const xI = cellX + cellW * 0.34;
      const xC = cellX + cellW * 0.49;
      const xO = cellX + cellW * 0.66;

      /* Top cell-state carry highway */
      K.drawArrow(ctx, 14, highY, w - 14, highY, pal.teal, 3.0, 9);

      /* Bottom hidden-state bus */
      K.drawArrow(ctx, 14, busY, cellX + cellW * 0.72, busY, pal.blue, 2.2, 8);

      /* Gate vertical connectors */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(xF, barTop);
      ctx.lineTo(xF, highY + 13);
      ctx.stroke();

      /* Input * Candidate merge into highway (+) */
      const mergeX = (xI + xC) * 0.5;
      const mergeY = highY + (barTop - highY) * 0.52;
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(xI, barTop);
      ctx.lineTo(mergeX, mergeY);
      ctx.moveTo(xC, barTop);
      ctx.lineTo(mergeX, mergeY);
      ctx.moveTo(mergeX, mergeY);
      ctx.lineTo(mergeX, highY + 13);
      ctx.stroke();

      /* Output tap from highway down through o_t to h_t */
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(xO, highY);
      ctx.lineTo(xO, barTop);
      ctx.stroke();

      const barW = Math.min(34, Math.max(22, cellW * 0.08));
      const outY = barTop + barH * 0.55;
      K.drawArrow(ctx, xO + barW * 0.5 + 3, outY, w - 14, outY, pal.blue, 2.6, 8);

      /* Highway operators: (x) forget, (+) add */
      function drawOpNode(cx, cy, sym, col) {
        ctx.fillStyle = pal.canvasBg;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = col;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sym, cx, cy);
      }
      drawOpNode(xF, highY, '×', pal.cardinal);
      drawOpNode(mergeX, highY, '+', pal.teal);

      /* Four live gate bar meters */
      const gates = [
        { x: xF, val: fGate, abs: fGate, lbl: 'f_t', col: pal.cardinal },
        { x: xI, val: iGate, abs: iGate, lbl: 'i_t', col: pal.teal },
        { x: xC, val: cCand, abs: Math.abs(cCand), lbl: 'c̃_t', col: pal.amber },
        { x: xO, val: oGate, abs: oGate, lbl: 'o_t', col: pal.blue }
      ];

      gates.forEach(function (g) {
        drawRoundedRect(ctx, g.x - barW * 0.5, barTop, barW, barH, 3);
        ctx.fillStyle = pal.surface2;
        ctx.strokeStyle = g.col;
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();

        const fh = K.clamp(g.abs, 0, 1) * (barH - 4);
        ctx.fillStyle = K.withAlpha(g.col, 0.78);
        ctx.fillRect(g.x - barW * 0.5 + 2, barTop + barH - 2 - fh, barW - 4, fh);

        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(g.lbl, g.x, barTop + barH + 4);
      });

      /* Left / Right state badges clearly above highway circles and clear of o_t bar */
      ctx.font = K.FONTS.monoBold;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      K.drawFittedText(ctx, 'c_{t-1}=' + K.fmt(cPrev, 2), cellX + 8, highY - 17, Math.max(60, cellW * 0.48));

      ctx.textAlign = 'right';
      K.drawFittedText(ctx, 'c_t=' + K.fmt(cNext, 2), cellX + cellW - 8, highY - 17, Math.max(60, cellW * 0.44));

      ctx.fillStyle = pal.blue;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      const hLblMaxW = Math.max(48, (w - 14) - (xO + barW * 0.5 + 8));
      K.drawFittedText(ctx, 'h_t=' + K.fmt(hNext, 2), w - 14, outY - 8, hLblMaxW);

      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.blue;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('[h_{t-1}, x_t]', cellX + 8, busY + 5);

      let behavior = 'Blend update';
      if (fGate > 0.85 && iGate < 0.2) behavior = 'Hold memory';
      else if (fGate < 0.25 && iGate > 0.65) behavior = 'Overwrite memory';
      else if (oGate < 0.2) behavior = 'Shield hidden output';

      ui.setReadout([
        { key: 'c_{t-1}', val: K.fmt(cPrev, 2) },
        { key: 'c_t', val: K.fmt(cNext, 2) },
        { key: 'h_t', val: K.fmt(hNext, 2) },
        { key: 'Behavior', val: behavior }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     10 · GRU simplified gating: Coupled Update/Reset + 3/4 Parameter Count
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-gru', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'GRU state trajectory and parameter count comparison against LSTM'
    });

    let pal = api.getPalette();
    let zGate = 0.25;
    let rGate = 0.70;
    let dimH = 256;

    K.addSlider(ui.toolbar, {
      label: 'Update z',
      min: 0.02,
      max: 0.95,
      step: 0.03,
      value: zGate,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { zGate = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Reset r',
      min: 0.00,
      max: 1.00,
      step: 0.05,
      value: rGate,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { rGate = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Width d',
      min: 64,
      max: 512,
      step: 64,
      value: dimH,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { dimH = Math.round(v); draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const T = 30;
      const ts = new Array(T + 1);
      const hGru = new Float64Array(T + 1);
      const hLstm = new Float64Array(T + 1);

      let hg = 0;
      let cl = 0;
      const fMatch = 1 - zGate;
      for (let t = 0; t <= T; t++) {
        ts[t] = t;
        const x = (t >= 3 && t <= 7) ? 0.95 : (t >= 17 && t <= 20 ? -0.9 : 0.0);
        const hCand = Math.tanh(0.8 * (rGate * hg) + 1.15 * x);
        hg = (1 - zGate) * hg + zGate * hCand;
        cl = fMatch * cl + zGate * Math.tanh(1.15 * x);
        hGru[t] = hg;
        hLstm[t] = 0.92 * Math.tanh(cl);
      }

      /* Top panel: state trajectory (GRU vs matched LSTM) */
      const narrow = w < 440;
      const padL = 60;
      const padR = 18;
      const barPanelH = 74;

      const leg = drawLegendRow(ctx, narrow ? 14 : padL, narrow ? 14 : 18, [
        { label: 'GRU h_t (3 gates)', color: pal.teal, lw: 2.6 },
        { label: 'Matched LSTM h_t (4 gates)', color: pal.blue, lw: 2.2, dash: [6, 4] }
      ], pal, w - 10);

      const barY0 = h - barPanelH + 4;
      const topPlotY = Math.max(38, leg.bottomY + 8);
      const topPlotH = Math.max(66, barY0 - topPlotY - 46);

      const rect = { x: padL, y: topPlotY, w: w - padL - padR, h: topPlotH };
      const ax = K.drawAxesFrame(ctx, rect, pal, {
        xMin: 0,
        xMax: T,
        yMin: -1.05,
        yMax: 1.05,
        yTicks: [-1, 0, 1],
        xInt: true,
        xLabel: 'Time step t (+pulse at t=3..7, -pulse at t=17..20)',
        yLabel: 'State',
        yLabelOffset: 42
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();
      drawPolyline(ctx, ts, hLstm, ax.toX, ax.toY, pal.blue, 2.2, [6, 4]);
      drawPolyline(ctx, ts, hGru, ax.toX, ax.toY, pal.teal, 2.7);
      ctx.restore();

      /* Bottom panel: Exact parameter count comparison bars (LSTM vs GRU vs Vanilla, d_x = d_h = d) */
      const pLstm = 4 * dimH * (2 * dimH + 1);
      const pGru = 3 * dimH * (2 * dimH + 1);
      const pRnn = 1 * dimH * (2 * dimH + 1);

      const barLeft = narrow ? 74 : padL + 56;
      const barMaxW = Math.max(80, w - barLeft - 104);

      const rows = [
        { lbl: 'LSTM', val: pLstm, col: pal.blue, tag: '100%' },
        { lbl: 'GRU', val: pGru, col: pal.teal, tag: '75% (3/4x)' },
        { lbl: 'Vanilla', val: pRnn, col: pal.cardinal, tag: '25%' }
      ];

      ctx.save();
      rows.forEach(function (row, idx) {
        const ry = barY0 + idx * 22;
        const bw = (row.val / pLstm) * barMaxW;

        ctx.font = K.FONTS.sansBold;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(row.lbl, barLeft - 10, ry + 8);

        ctx.fillStyle = pal.surface2;
        ctx.fillRect(barLeft, ry + 1, barMaxW, 13);
        ctx.fillStyle = row.col;
        ctx.fillRect(barLeft, ry + 1, bw, 13);

        ctx.font = K.FONTS.mono;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'left';
        const tagX = barLeft + barMaxW + 10;
        K.drawFittedText(ctx, row.tag, tagX, ry + 8, Math.max(40, w - tagX - 8));
      });
      ctx.restore();

      ui.setReadout([
        { key: 'Keep (1 - z)', val: K.fmt(1 - zGate, 2) },
        { key: 'Reset r', val: K.fmt(rGate, 2) },
        { key: 'LSTM params', val: K.fmtInt(pLstm) },
        { key: 'GRU params', val: K.fmtInt(pGru) }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     11 · Bidirectional & deep RNN: Stacked Multi-Layer Receptive Field
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-bi-deep', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Stacked unidirectional versus bidirectional RNN receptive field across tokens'
    });

    let pal = api.getPalette();
    let biMode = true;
    let layers = 2;
    let queryIdx = 1; /* 0-indexed: "bank" */
    const tokens = ['The', 'bank', 'by', 'the', 'river', 'floods', 'fast'];

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'uni', label: 'Forward Only' },
        { value: 'bi', label: 'Bidirectional' }
      ],
      value: 'bi',
      onChange: function (v) { biMode = v === 'bi'; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Layers L',
      min: 1,
      max: 3,
      step: 1,
      value: layers,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { layers = Math.round(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Query t',
      min: 1,
      max: tokens.length,
      step: 1,
      value: queryIdx + 1,
      format: function (v) { return tokens[Math.round(v) - 1]; },
      onInput: function (v) { queryIdx = Math.round(v) - 1; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const narrow = w < 440;
      const S = tokens.length;
      const padL = 44;
      const padR = 14;

      /* Legend header (wraps cleanly on narrow screens) */
      const leg = drawLegendRow(ctx, narrow ? 12 : 18, narrow ? 14 : 18, [
        { label: 'Forward →', color: pal.teal, lw: 2.3 },
        { label: 'Backward ←', color: pal.blue, lw: 2.3 },
        { label: 'Visible cue', color: pal.cardinal, lw: 2.6 }
      ], pal, w - 10);

      const topY = Math.max(48, leg.bottomY + 14);
      const botY = h - 42;
      const colSpan = (w - padL - padR) / S;
      const rowStep = (botY - topY) / (layers + 1);

      const xPos = function (s) { return padL + (s + 0.5) * colSpan; };
      const yPos = function (l) { return botY - l * rowStep; }; /* l=0 tokens, l=1..L layers */
      const nw = Math.min(28, Math.max(20, colSpan * 0.56));
      const nh = 24;

      /* Draw horizontal layer arrows */
      for (let l = 1; l <= layers; l++) {
        const y = yPos(l);

        /* Layer label on left */
        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText('L' + l, padL - 12, y);

        for (let s = 0; s < S - 1; s++) {
          const x1 = xPos(s) + nw * 0.5 + 2;
          const x2 = xPos(s + 1) - nw * 0.5 - 2;
          const fwdActive = s < queryIdx;
          K.drawArrow(ctx, x1, y - (biMode ? 4 : 0), x2, y - (biMode ? 4 : 0),
            fwdActive ? pal.teal : K.withAlpha(pal.teal, 0.25),
            fwdActive ? 2.4 : 1.5, 6);

          if (biMode) {
            const bwdActive = (s + 1) > queryIdx;
            K.drawArrow(ctx, x2, y + 5, x1, y + 5,
              bwdActive ? pal.blue : K.withAlpha(pal.blue, 0.25),
              bwdActive ? 2.4 : 1.5, 6);
          }
        }
      }

      /* Vertical inter-layer links */
      for (let s = 0; s < S; s++) {
        const inField = biMode ? true : s <= queryIdx;
        const x = xPos(s);
        for (let l = 0; l < layers; l++) {
          const yLow = yPos(l) - (l === 0 ? 16 : 14);
          const yHigh = yPos(l + 1) + 14;
          K.drawArrow(ctx, x, yLow, x, yHigh,
            inField ? K.withAlpha(pal.inkStrong, 0.55) : K.withAlpha(pal.borderStrong, 0.45),
            inField ? 1.8 : 1.2, 5);
        }
      }

      /* Draw hidden layer nodes */
      for (let l = 1; l <= layers; l++) {
        const y = yPos(l);
        for (let s = 0; s < S; s++) {
          const x = xPos(s);
          const isTarget = (l === layers && s === queryIdx);
          const inField = biMode ? true : s <= queryIdx;
          drawRoundedRect(ctx, x - nw * 0.5, y - nh * 0.5, nw, nh, 4);
          ctx.fillStyle = isTarget ? pal.cardinal : (inField ? pal.surface : pal.surface2);
          ctx.strokeStyle = isTarget ? pal.cardinal : (inField ? pal.teal : pal.border);
          ctx.lineWidth = isTarget ? 2.4 : 1.5;
          ctx.fill();
          ctx.stroke();

          ctx.font = K.FONTS.mono;
          ctx.fillStyle = isTarget ? pal.white : pal.text;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(biMode ? '⇄' : '→', x, y);
        }
      }

      /* Output stem above selected query node */
      const qx = xPos(queryIdx);
      const qy = yPos(layers);
      K.drawArrow(ctx, qx, qy - 13, qx, Math.max(topY - 10, qy - 34), pal.cardinal, 2.4, 7);

      /* Bottom input token row */
      for (let s = 0; s < S; s++) {
        const x = xPos(s);
        const y = yPos(0);
        const visible = biMode ? true : s <= queryIdx;
        const isQuery = s === queryIdx;

        ctx.font = isQuery ? K.FONTS.sansBold : K.FONTS.sans;
        ctx.fillStyle = isQuery ? pal.cardinal : (visible ? pal.inkStrong : pal.textMuted);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        K.drawFittedText(ctx, tokens[s], x, y + 6, Math.max(24, colSpan - 4));

        /* Small dot indicator under visible tokens */
        ctx.fillStyle = isQuery ? pal.cardinal : (visible ? pal.teal : pal.border);
        ctx.beginPath();
        ctx.arc(x, y - 10, isQuery ? 4.5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      const visCount = biMode ? S : (queryIdx + 1);
      const seesRiver = biMode || queryIdx >= 4;
      ui.setReadout([
        { key: 'Query', val: '"' + tokens[queryIdx] + '" (t=' + (queryIdx + 1) + ')' },
        { key: 'Visible', val: visCount + ' / ' + S + ' tokens' },
        { key: 'Sees "river"', val: seesRiver ? 'Yes' : 'No (future)' },
        { key: 'Depth', val: layers + ' layers' }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     12 · Seq2Seq encoder-decoder: Fixed Context Bottleneck Drop-off
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-seq2seq', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Seq2Seq encoder-decoder compression bottleneck accuracy versus sequence length'
    });

    let pal = api.getPalette();
    let seqLen = 20;
    let bottleDim = 32;
    let reverseSrc = false;

    K.addSlider(ui.toolbar, {
      label: 'Length S',
      min: 4,
      max: 48,
      step: 2,
      value: seqLen,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { seqLen = Math.round(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Bottleneck d',
      min: 16,
      max: 128,
      step: 16,
      value: bottleDim,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { bottleDim = Math.round(v); draw(); }
    });

    K.addToggle(ui.toolbar, 'Reverse src', reverseSrc, function (flag) {
      reverseSrc = flag;
      draw();
    });

    function seqAccuracy(S, d, rev) {
      /* Capacity-limited accuracy curve: stays high below knee S_knee ~ 0.45 * d, then drops */
      const knee = (rev ? 0.56 : 0.44) * d;
      const overload = Math.max(0, S - knee);
      const acc = 94 * Math.exp(-Math.pow(overload / (0.62 * d + 6), 1.45));
      return K.clamp(acc, 14, 96);
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      /* Top compact Encoder -> Bottleneck c -> Decoder schematic */
      const narrow = w < 440;
      const diagY = narrow ? 28 : 30;
      const midX = w * 0.5;
      const encLeft = narrow ? 16 : 28;
      const encRight = midX - 42;
      const decLeft = midX + 42;
      const decRight = w - (narrow ? 16 : 28);
      const maxEncFit = Math.max(2, Math.floor((encRight - encLeft) / 34));
      const nEnc = Math.min(maxEncFit, Math.min(5, Math.max(2, Math.round(seqLen / 8))));
      const encBox = Math.min(24, Math.max(16, (encRight - encLeft) / nEnc - 10));

      ctx.save();
      /* Encoder cells */
      for (let i = 0; i < nEnc; i++) {
        const cx = encLeft + (i + 0.5) * ((encRight - encLeft) / nEnc);
        drawRoundedRect(ctx, cx - encBox * 0.5, diagY - encBox * 0.5, encBox, encBox, 4);
        ctx.fillStyle = pal.blueSoft;
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();
        if (i < nEnc - 1) {
          const nx = encLeft + (i + 1.5) * ((encRight - encLeft) / nEnc);
          K.drawArrow(ctx, cx + encBox * 0.5 + 1, diagY, nx - encBox * 0.5 - 1, diagY, pal.blue, 1.8, 5);
        }
      }

      /* Bottleneck vector c */
      const ratio = seqLen / Math.max(1, bottleDim);
      const stressed = ratio > 0.55;
      K.drawArrow(ctx, encRight - 2, diagY, midX - 24, diagY, pal.cardinal, 2.4, 7);
      drawRoundedRect(ctx, midX - 22, diagY - 17, 44, 34, 5);
      ctx.fillStyle = stressed ? pal.cardinalSoft : pal.tealSoft;
      ctx.strokeStyle = stressed ? pal.cardinal : pal.teal;
      ctx.lineWidth = 2.2;
      ctx.fill();
      ctx.stroke();

      ctx.font = K.FONTS.monoBold;
      ctx.fillStyle = stressed ? pal.cardinal : pal.teal;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('c', midX, diagY);

      K.drawArrow(ctx, midX + 24, diagY, decLeft + 2, diagY, pal.teal, 2.4, 7);

      /* Decoder cells */
      const nDec = Math.min(3, Math.max(2, Math.floor((decRight - decLeft) / 34)));
      const decBox = Math.min(24, Math.max(16, (decRight - decLeft) / nDec - 10));
      for (let i = 0; i < nDec; i++) {
        const cx = decLeft + (i + 0.5) * ((decRight - decLeft) / nDec);
        drawRoundedRect(ctx, cx - decBox * 0.5, diagY - decBox * 0.5, decBox, decBox, 4);
        ctx.fillStyle = pal.tealSoft;
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();
        if (i < nDec - 1) {
          const nx = decLeft + (i + 1.5) * ((decRight - decLeft) / nDec);
          K.drawArrow(ctx, cx + decBox * 0.5 + 1, diagY, nx - decBox * 0.5 - 1, diagY, pal.teal, 1.8, 5);
        }
      }

      ctx.font = K.FONTS.sans;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      K.drawFittedText(ctx, 'Encoder (S=' + seqLen + ')', (encLeft + encRight) * 0.5, diagY + 18, Math.max(60, encRight - encLeft + 16));
      K.drawFittedText(ctx, 'Decoder', (decLeft + decRight) * 0.5, diagY + 18, Math.max(60, decRight - decLeft + 16));
      ctx.restore();

      /* Bottom accuracy vs length curve */
      const padL = 66;
      const padR = 18;

      const leg = drawLegendRow(ctx, narrow ? 14 : padL, 76, [
        { label: 'Fixed bottleneck c', color: pal.cardinal, lw: 2.6 },
        { label: 'With Attention', color: pal.teal, lw: 2.1, dash: [5, 4] }
      ], pal, w - 10);

      const plotY = Math.max(96, leg.bottomY + 8);
      const plotH = Math.max(94, h - plotY - 48);

      const rect = { x: padL, y: plotY, w: w - padL - padR, h: plotH };
      const ax = K.drawAxesFrame(ctx, rect, pal, {
        xMin: 4,
        xMax: 48,
        yMin: 0,
        yMax: 100,
        yTicks: [0, 25, 50, 75, 100],
        xInt: true,
        xLabel: 'Input sequence length S',
        yLabel: 'Recall %',
        yLabelOffset: 48
      });

      const ss = [];
      const accNoAtt = [];
      const accAtt = [];
      for (let s = 4; s <= 48; s += 2) {
        ss.push(s);
        accNoAtt.push(seqAccuracy(s, bottleDim, reverseSrc));
        accAtt.push(94 - 0.10 * s);
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();

      drawPolyline(ctx, ss, accAtt, ax.toX, ax.toY, pal.teal, 2.0, [5, 4]);
      drawPolyline(ctx, ss, accNoAtt, ax.toX, ax.toY, pal.cardinal, 2.8);

      /* Active marker at current seqLen */
      const curAcc = seqAccuracy(seqLen, bottleDim, reverseSrc);
      const px = ax.toX(seqLen);
      const py = ax.toY(curAcc);
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ui.setReadout([
        { key: 'Input S', val: String(seqLen) },
        { key: 'Bottleneck d', val: String(bottleDim) },
        { key: 'Load S / d', val: K.fmt(ratio, 2) },
        { key: 'Seq2Seq Acc', val: K.fmt(curAcc, 1) + '%' }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     13 · Attention over states: Interactive Softmax Alignment Matrix α_{t,s}
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-attention', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 320,
      ariaLabel: 'Interactive attention alignment matrix connecting decoder steps to encoder states'
    });

    let pal = api.getPalette();
    let decStep = 3; /* 1..6 */
    let temp = 0.65;
    let taskKind = 'translate';

    const tasks = {
      translate: {
        src: ['The', 'fast', 'blue', 'wave', 'runs', 'far'],
        tgt: ['La', 'vive', 'onde', 'bleue', 'file', 'loin'],
        /* Raw compatibility logits e_{t,s} showing noun/adjective swap (blue/wave -> onde/bleue) */
        logits: [
          [2.4, 0.3, -0.4, -0.5, -0.8, -0.9],
          [0.2, 2.5, 0.4, 0.1, -0.7, -0.6],
          [-0.2, 0.2, 0.5, 2.7, 0.1, -0.6],
          [-0.3, 0.4, 2.6, 0.6, -0.5, -0.5],
          [-0.7, -0.4, -0.3, 0.3, 2.6, 0.5],
          [-0.8, -0.5, -0.4, -0.3, 0.4, 2.6]
        ]
      },
      reorder: {
        src: ['t1', 't2', 't3', 't4', 't5', 't6'],
        tgt: ['y1', 'y2', 'y3', 'y4', 'y5', 'y6'],
        logits: [
          [-0.5, -0.4, -0.2, 0.1, 0.5, 2.6],
          [-0.4, -0.2, 0.1, 0.4, 2.6, 0.5],
          [-0.2, 0.2, 0.5, 2.6, 0.4, -0.1],
          [0.1, 0.4, 2.6, 0.5, 0.0, -0.3],
          [0.4, 2.6, 0.4, 0.0, -0.3, -0.5],
          [2.6, 0.5, 0.0, -0.3, -0.5, -0.6]
        ]
      }
    };

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'translate', label: 'EN → FR Swap' },
        { value: 'reorder', label: 'Reverse Copy' }
      ],
      value: taskKind,
      onChange: function (v) { taskKind = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Decoder t',
      min: 1,
      max: 6,
      step: 1,
      value: decStep,
      format: function (v) { return tasks[taskKind].tgt[Math.round(v) - 1]; },
      onInput: function (v) { decStep = Math.round(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Temp τ',
      min: 0.25,
      max: 2.00,
      step: 0.05,
      value: temp,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { temp = v; draw(); }
    });

    function computeAlpha() {
      const spec = tasks[taskKind];
      const M = [];
      for (let r = 0; r < 6; r++) {
        const row = spec.logits[r];
        let maxL = -Infinity;
        for (let c = 0; c < 6; c++) {
          const z = row[c] / temp;
          if (z > maxL) maxL = z;
        }
        let sum = 0;
        const probs = new Array(6);
        for (let c = 0; c < 6; c++) {
          probs[c] = Math.exp(row[c] / temp - maxL);
          sum += probs[c];
        }
        for (let c = 0; c < 6; c++) probs[c] /= sum;
        M.push(probs);
      }
      return M;
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 320, { minH: 320, mobileMinH: 260 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const spec = tasks[taskKind];
      const M = computeAlpha();
      const rIdx = decStep - 1;
      const weights = M[rIdx];

      const wide = w >= 560;
      const matW = wide ? Math.round(w * 0.65) : w - 16;

      K.drawMatrixHeatmap(ctx, { x: 8, y: 8, w: matW, h: h - 16 }, M, pal, {
        title: 'Attention Weights α_{t,s}',
        rowLabels: spec.tgt,
        colLabels: spec.src,
        mode: 'magnitude',
        maxAbs: 1.0,
        digits: 2,
        highlightRow: rIdx,
        square: false
      });

      /* Right side: Dynamic weighted focus bar readout for active decoder step */
      if (wide) {
        const rx = matW + 18;
        const rw = w - rx - 14;
        ctx.save();
        ctx.font = K.FONTS.title;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        K.drawFittedText(ctx, 'Focus for "' + spec.tgt[rIdx] + '"', rx, 14, Math.max(60, rw));

        const rowTop = 52;
        const rowStep = Math.min(38, (h - rowTop - 20) / 6);
        const barX = rx + 62;
        const barMaxW = Math.max(40, rw - 66);

        for (let s = 0; s < 6; s++) {
          const y = rowTop + s * rowStep;
          const a = weights[s];
          ctx.font = K.FONTS.mono;
          ctx.fillStyle = a > 0.3 ? pal.cardinal : pal.text;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(spec.src[s], barX - 8, y + 8);

          ctx.fillStyle = pal.surface2;
          ctx.fillRect(barX, y + 1, barMaxW, 14);
          ctx.fillStyle = a > 0.3 ? pal.cardinal : pal.teal;
          ctx.fillRect(barX, y + 1, a * barMaxW, 14);
        }
        ctx.restore();
      }

      let peakVal = -1;
      let peakIdx = 0;
      let entropy = 0;
      for (let s = 0; s < 6; s++) {
        if (weights[s] > peakVal) {
          peakVal = weights[s];
          peakIdx = s;
        }
        if (weights[s] > 1e-9) entropy -= weights[s] * Math.log2(weights[s]);
      }

      ui.setReadout([
        { key: 'Decoder', val: spec.tgt[rIdx] },
        { key: 'Top source', val: spec.src[peakIdx] },
        { key: 'Peak α', val: K.fmt(peakVal, 2) },
        { key: 'Entropy H', val: K.fmt(entropy, 2) + ' bits' }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     14 · ConvRNN & ConvLSTM: Live 2D Spatiotemporal Moving Wave Simulator
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-convlstm', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Live 2D ConvLSTM spatiotemporal moving Gaussian blob simulator'
    });

    let pal = api.getPalette();
    let kernelSize = 3; /* 1, 3, or 5 */
    let speed = 1.0;
    let playing = true;
    let simTime = 0;
    let stepCount = 0;
    let accum = 0;

    const G = 16;
    let trueField = new Float64Array(G * G);
    let cellState = new Float64Array(G * G);
    let hiddenState = new Float64Array(G * G);

    function evalTrueField(tVal) {
      const out = new Float64Array(G * G);
      const cx = 7.5 + 4.2 * Math.cos(0.42 * tVal);
      const cy = 7.5 + 4.0 * Math.sin(0.35 * tVal);
      for (let r = 0; r < G; r++) {
        for (let c = 0; c < G; c++) {
          const d2 = (c - cx) * (c - cx) + (r - cy) * (r - cy);
          out[r * G + c] = Math.exp(-d2 / 5.2);
        }
      }
      return out;
    }

    function resetSim() {
      simTime = 0;
      stepCount = 0;
      trueField = evalTrueField(0);
      for (let i = 0; i < G * G; i++) {
        cellState[i] = trueField[i];
        hiddenState[i] = trueField[i];
      }
    }

    function stepConvLstm() {
      const prevCx = 7.5 + 4.2 * Math.cos(0.42 * simTime);
      const prevCy = 7.5 + 4.0 * Math.sin(0.35 * simTime);
      simTime += 0.28 * speed;
      stepCount += 1;
      const nextCx = 7.5 + 4.2 * Math.cos(0.42 * simTime);
      const nextCy = 7.5 + 4.0 * Math.sin(0.35 * simTime);
      const vx = nextCx - prevCx;
      const vy = nextCy - prevCy;

      const obs = evalTrueField(simTime);
      trueField = obs;

      /* Build 2D spatial convolution advection kernel of size k x k */
      const rad = (kernelSize - 1) >> 1;
      const nextC = new Float64Array(G * G);
      const nextH = new Float64Array(G * G);

      for (let r = 0; r < G; r++) {
        for (let c = 0; c < G; c++) {
          let convH = 0;
          let wSum = 0;
          if (rad === 0) {
            /* 1x1 pointwise: zero spatial neighbor awareness */
            convH = hiddenState[r * G + c];
            wSum = 1;
          } else {
            const sigma = rad === 1 ? 0.72 : 0.92;
            for (let dr = -rad; dr <= rad; dr++) {
              const sr = K.clamp(r + dr, 0, G - 1);
              for (let dc = -rad; dc <= rad; dc++) {
                const sc = K.clamp(c + dc, 0, G - 1);
                /* Upwind advection weight inside k x k stencil */
                const dx = dc + vx;
                const dy = dr + vy;
                const wt = Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
                convH += wt * hiddenState[sr * G + sc];
                wSum += wt;
              }
            }
          }
          const spatialPred = convH / Math.max(1e-9, wSum);
          const idx = r * G + c;
          const xVal = obs[idx];

          /* ConvLSTM gates: 1x1 relies on stale local pixel, 3x3/5x5 advects crisp spatial motion */
          const fGate = rad === 0 ? 0.86 : 0.72;
          const iGate = rad === 0 ? 0.28 : 0.68;
          const cand = rad === 0 ? Math.tanh(0.65 * xVal + 0.35 * spatialPred) : Math.tanh(0.48 * xVal + 0.78 * spatialPred);
          const cNew = fGate * cellState[idx] * (rad === 0 ? 0.92 : 0.38) + iGate * cand + (rad > 0 ? 0.36 * spatialPred : 0);
          nextC[idx] = K.clamp(cNew, 0, 1.3);
          nextH[idx] = K.clamp(Math.tanh(1.15 * nextC[idx]), 0, 1);
        }
      }
      cellState = nextC;
      hiddenState = nextH;
    }

    K.addSegControl(ui.toolbar, {
      options: [
        { value: '1', label: '1×1 (Point)' },
        { value: '3', label: '3×3 Conv' },
        { value: '5', label: '5×5 Conv' }
      ],
      value: '3',
      onChange: function (v) {
        kernelSize = Number(v);
        draw();
      }
    });

    K.addSlider(ui.toolbar, {
      label: 'Speed',
      min: 0.4,
      max: 1.8,
      step: 0.1,
      value: speed,
      format: function (v) { return K.fmt(v, 1) + '×'; },
      onInput: function (v) { speed = v; }
    });

    const playBtn = K.addButton(ui.toolbar, 'Pause', function () {
      playing = !playing;
      playBtn.setLabel(playing ? 'Pause' : 'Play');
      playBtn.setActive(playing);
    }, { active: true });

    K.addButton(ui.toolbar, 'Reset', function () {
      resetSim();
      draw();
    });

    function drawFieldPanel(ctx, box, arr, title, showStencil) {
      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      K.drawFittedText(ctx, title, box.x + box.s * 0.5, box.y - 8, box.s + 16);

      const cell = box.s / G;
      let peakR = 0;
      let peakC = 0;
      let peakV = -1;
      for (let r = 0; r < G; r++) {
        for (let c = 0; c < G; c++) {
          const v = arr[r * G + c];
          if (v > peakV) {
            peakV = v;
            peakR = r;
            peakC = c;
          }
          ctx.fillStyle = K.magnitudeColor(K.clamp(v, 0, 1), pal);
          ctx.fillRect(box.x + c * cell, box.y + r * cell, cell + 0.5, cell + 0.5);
        }
      }

      /* Outer frame */
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.s - 1, box.s - 1);

      /* Highlight k x k spatial receptive kernel around peak */
      if (showStencil) {
        const rad = (kernelSize - 1) >> 1;
        const c0 = K.clamp(peakC - rad, 0, G - kernelSize);
        const r0 = K.clamp(peakR - rad, 0, G - kernelSize);
        ctx.strokeStyle = pal.white;
        ctx.lineWidth = 2.4;
        ctx.strokeRect(box.x + c0 * cell + 1, box.y + r0 * cell + 1, kernelSize * cell - 2, kernelSize * cell - 2);
      }
      ctx.restore();
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const gap = 28;
      const topPad = 36;
      const botPad = 16;
      const availW = (w - 32 - gap) * 0.5;
      const availH = h - topPad - botPad;
      const side = Math.max(96, Math.floor(Math.min(availW, availH)));
      const totalW = 2 * side + gap;
      const leftX = Math.round((w - totalW) * 0.5);
      const topY = Math.round(topPad + (availH - side) * 0.5);

      drawFieldPanel(ctx, { x: leftX, y: topY, s: side }, trueField, 'Input X_t (' + kernelSize + '×' + kernelSize + ')', true);
      drawFieldPanel(ctx, { x: leftX + side + gap, y: topY, s: side }, hiddenState, 'ConvLSTM H_t', false);

      /* Arrow between panels */
      K.drawArrow(ctx, leftX + side + 4, topY + side * 0.5, leftX + side + gap - 4, topY + side * 0.5, pal.teal, 2.2, 7);

      /* Compute spatial RMSE and correlation */
      let mse = 0;
      let sumX = 0;
      let sumY = 0;
      for (let i = 0; i < G * G; i++) {
        const d = hiddenState[i] - trueField[i];
        mse += d * d;
        sumX += trueField[i];
        sumY += hiddenState[i];
      }
      const meanX = sumX / (G * G);
      const meanY = sumY / (G * G);
      let cov = 0;
      let vx = 0;
      let vy = 0;
      for (let i = 0; i < G * G; i++) {
        const dx = trueField[i] - meanX;
        const dy = hiddenState[i] - meanY;
        cov += dx * dy;
        vx += dx * dx;
        vy += dy * dy;
      }
      const corr = (vx > 1e-12 && vy > 1e-12) ? cov / Math.sqrt(vx * vy) : 0;

      ui.setReadout([
        { key: 'Step t', val: String(stepCount) },
        { key: 'Kernel', val: kernelSize + '×' + kernelSize },
        { key: 'Spatial RMSE', val: K.fmt(Math.sqrt(mse / (G * G)), 3) },
        { key: '2D Corr', val: K.fmt(corr, 3) }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      accum += dt;
      if (accum >= 0.14) {
        accum = 0;
        stepConvLstm();
        draw();
      }
    });

    resetSim();
    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     15 · ConvGRU & PredRNN: Space-Time Architecture & Zigzag Memory Path
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-convgru', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Space-time architecture comparison of ConvLSTM, ConvGRU, and PredRNN zigzag memory'
    });

    let pal = api.getPalette();
    let arch = 'predrnn';
    let depthL = 3;
    let activeT = 2;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'convlstm', label: 'ConvLSTM' },
        { value: 'convgru', label: 'ConvGRU' },
        { value: 'predrnn', label: 'PredRNN' }
      ],
      value: arch,
      onChange: function (v) { arch = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Layers L',
      min: 2,
      max: 4,
      step: 1,
      value: depthL,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { depthL = Math.round(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Step t',
      min: 1,
      max: 4,
      step: 1,
      value: activeT,
      format: function (v) { return 't=' + Math.round(v); },
      onInput: function (v) { activeT = Math.round(v); draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const T = 4;
      const padL = 46;
      const padR = 16;

      /* Legend strip */
      const legItems = arch === 'predrnn'
        ? [
          { label: 'Temporal C_t', color: pal.teal, lw: 2.2 },
          { label: 'Zigzag M_t^l', color: pal.cardinal, lw: 2.8 }
        ]
        : (arch === 'convgru'
          ? [{ label: 'Merged H_t (3 conv gates)', color: pal.teal, lw: 2.5 }]
          : [
            { label: 'Horizontal C_t', color: pal.teal, lw: 2.4 },
            { label: 'Vertical H_t', color: pal.blue, lw: 2.0 }
          ]);
      const leg = drawLegendRow(ctx, w < 440 ? 12 : 18, 16, legItems, pal, w - 10);

      const colStep = (w - padL - padR) / T;
      const bw = Math.min(62, Math.max(42, colStep * 0.44));
      const bh = Math.min(34, Math.max(26, (h - (leg.bottomY + 14) - 34) / (depthL + 0.65)));
      const topY = leg.bottomY + 12 + bh * 0.5;
      const botY = h - 32 - bh * 0.5;
      const rowStep = (botY - topY) / Math.max(1, depthL - 1);

      const cellX = function (t) { return padL + (t + 0.5) * colStep; };
      const cellY = function (l) { return botY - l * rowStep; }; /* l=0 bottom, l=depthL-1 top */

      /* Horizontal & vertical links */
      for (let l = 0; l < depthL; l++) {
        const y = cellY(l);
        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText('L' + (l + 1), padL - 10, y);

        for (let t = 0; t < T; t++) {
          const x = cellX(t);
          /* Horizontal state arrow */
          if (t < T - 1) {
            const nx = cellX(t + 1);
            const hl = (t + 1) <= activeT;
            K.drawArrow(ctx, x + bw * 0.5 + 2, y, nx - bw * 0.5 - 3, y,
              hl ? pal.teal : K.withAlpha(pal.teal, 0.35),
              hl ? 2.4 : 1.7, 7);
          }
          /* Vertical upward arrow */
          if (l < depthL - 1) {
            const ny = cellY(l + 1);
            const isActiveCol = (t + 1) === activeT;
            const col = arch === 'predrnn' ? pal.cardinal : pal.blue;
            K.drawArrow(ctx, x, y - bh * 0.5 - 2, x, ny + bh * 0.5 + 3,
              isActiveCol ? col : K.withAlpha(col, 0.42),
              isActiveCol ? 2.6 : 1.7, 7);
          }
        }
      }

      /* PredRNN diagonal zigzag memory path: top layer (t, L) -> bottom layer (t+1, 1) */
      if (arch === 'predrnn') {
        for (let t = 0; t < T - 1; t++) {
          const xTop = cellX(t) + bw * 0.35;
          const yTop = cellY(depthL - 1) + bh * 0.5 + 2;
          const xBot = cellX(t + 1) - bw * 0.35;
          const yBot = cellY(0) - bh * 0.5 - 2;
          const activeZig = (t + 1) === activeT;
          ctx.save();
          if (!activeZig) ctx.setLineDash([5, 4]);
          K.drawArrow(ctx, xTop, yTop, xBot, yBot,
            activeZig ? pal.cardinal : K.withAlpha(pal.cardinal, 0.48),
            activeZig ? 2.8 : 1.8, 8);
          ctx.restore();
        }
      }

      /* Draw cells */
      for (let l = 0; l < depthL; l++) {
        for (let t = 0; t < T; t++) {
          const x = cellX(t);
          const y = cellY(l);
          const isAct = (t + 1) === activeT;
          drawRoundedRect(ctx, x - bw * 0.5, y - bh * 0.5, bw, bh, 5);
          ctx.fillStyle = isAct ? (arch === 'predrnn' ? pal.cardinalSoft : pal.tealSoft) : pal.surface;
          ctx.strokeStyle = isAct ? (arch === 'predrnn' ? pal.cardinal : pal.teal) : pal.borderStrong;
          ctx.lineWidth = isAct ? 2.2 : 1.4;
          ctx.fill();
          ctx.stroke();

          ctx.font = K.FONTS.monoBold;
          ctx.fillStyle = pal.inkStrong;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const lbl = arch === 'convgru' ? 'GRU' : (arch === 'predrnn' ? 'ST' : 'LSTM');
          ctx.fillText(lbl, x, y);
        }
      }

      /* Bottom time step labels */
      for (let t = 0; t < T; t++) {
        ctx.font = K.FONTS.mono;
        ctx.fillStyle = (t + 1) === activeT ? pal.cardinal : pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('t = ' + (t + 1), cellX(t), h - 22);
      }

      const info = {
        convlstm: { gates: '4 conv pairs', rel: '1.00×', flow: 'Per-layer C_t' },
        convgru: { gates: '3 conv pairs', rel: '0.75×', flow: 'Merged H_t' },
        predrnn: { gates: 'Dual C_t + M_t', rel: '1.35×', flow: 'Zigzag across L & t' }
      }[arch];

      ui.setReadout([
        { key: 'Model', val: arch === 'convlstm' ? 'ConvLSTM' : (arch === 'convgru' ? 'ConvGRU' : 'PredRNN') },
        { key: 'Conv gates', val: info.gates },
        { key: 'Rel. params', val: info.rel },
        { key: 'Memory flow', val: info.flow }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     16 · Echo state & reservoirs: Live ESN Nonlinear Wave Predictor
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-esn', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Live Echo State Network reservoir dynamics and ridge regression prediction'
    });

    let pal = api.getPalette();
    let rho = 0.90;
    let leak = 0.55;
    let logLambda = -2.5;

    /* Build fixed sparse N=20 reservoir once with exact unit spectral radius */
    const Nres = 20;
    const rng = makeRng(20261129);
    const Wbase = new Array(Nres);
    const Win = new Float64Array(Nres);
    for (let i = 0; i < Nres; i++) {
      Wbase[i] = new Float64Array(Nres);
      Win[i] = (rng() * 2 - 1) * 0.9;
      for (let j = 0; j < Nres; j++) {
        Wbase[i][j] = rng() < 0.28 ? (rng() * 2 - 1) : 0;
      }
    }
    /* Power iteration on Wbase to normalize spectral radius -> 1.0 */
    let v = new Float64Array(Nres);
    for (let i = 0; i < Nres; i++) v[i] = 1 / Math.sqrt(Nres);
    let estRad = 1;
    for (let it = 0; it < 40; it++) {
      const nv = new Float64Array(Nres);
      let norm = 0;
      for (let i = 0; i < Nres; i++) {
        let s = 0;
        for (let j = 0; j < Nres; j++) s += Wbase[i][j] * v[j];
        nv[i] = s;
        norm += s * s;
      }
      estRad = Math.sqrt(norm) || 1;
      for (let i = 0; i < Nres; i++) v[i] = nv[i] / estRad;
    }
    for (let i = 0; i < Nres; i++) {
      for (let j = 0; j < Nres; j++) Wbase[i][j] /= estRad;
    }

    K.addSlider(ui.toolbar, {
      label: 'Spectral ρ',
      min: 0.20,
      max: 1.35,
      step: 0.05,
      value: rho,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { rho = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Leak α',
      min: 0.15,
      max: 1.00,
      step: 0.05,
      value: leak,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { leak = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'log₁₀ λ',
      min: -4.0,
      max: -0.5,
      step: 0.5,
      value: logLambda,
      format: function (v) { return '1e' + K.fmt(v, 1); },
      onInput: function (v) { logLambda = v; draw(); }
    });

    function runEsn() {
      const total = 115;
      const wash = 20;
      const trainEnd = 75;
      const u = new Float64Array(total + 1);
      const yTrue = new Float64Array(total);

      for (let t = 0; t <= total; t++) {
        u[t] = 0.55 * Math.sin(0.27 * t) + 0.30 * Math.cos(0.61 * t);
      }
      for (let t = 0; t < total; t++) {
        /* Nonlinear target wave depending on delayed nonlinear interaction */
        const uLag = t >= 2 ? u[t - 2] : 0;
        yTrue[t] = 0.65 * u[t + 1] + 0.38 * u[t] * uLag;
      }

      const state = new Float64Array(Nres);
      const states = [];
      const traces = [[], [], []];

      for (let t = 0; t < total; t++) {
        const nextS = new Float64Array(Nres);
        for (let i = 0; i < Nres; i++) {
          let z = Win[i] * u[t];
          for (let j = 0; j < Nres; j++) z += (rho * Wbase[i][j]) * state[j];
          nextS[i] = (1 - leak) * state[i] + leak * Math.tanh(z);
        }
        for (let i = 0; i < Nres; i++) state[i] = nextS[i];
        const feat = new Float64Array(Nres + 2);
        feat[0] = 1;
        feat[1] = u[t];
        for (let i = 0; i < Nres; i++) feat[i + 2] = state[i];
        states.push(feat);
        traces[0].push(state[0]);
        traces[1].push(state[4]);
        traces[2].push(state[11]);
      }

      /* Solve exact closed-form ridge regression on train split [wash, trainEnd) */
      const trainFeats = [];
      const trainY = [];
      for (let t = wash; t < trainEnd; t++) {
        trainFeats.push(states[t]);
        trainY.push(yTrue[t]);
      }
      const lam = Math.pow(10, logLambda);
      const wOut = ridgeFit(trainFeats, trainY, lam);

      const yPred = new Float64Array(total);
      let trSq = 0;
      let teSq = 0;
      for (let t = wash; t < total; t++) {
        let p = 0;
        const f = states[t];
        for (let j = 0; j < f.length; j++) p += wOut[j] * f[j];
        yPred[t] = K.clamp(p, -2.5, 2.5);
        const err = yPred[t] - yTrue[t];
        if (t < trainEnd) trSq += err * err;
        else teSq += err * err;
      }

      return {
        wash: wash,
        trainEnd: trainEnd,
        total: total,
        yTrue: yTrue,
        yPred: yPred,
        traces: traces,
        trainRmse: Math.sqrt(trSq / (trainEnd - wash)),
        testRmse: Math.sqrt(teSq / (total - trainEnd))
      };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const res = runEsn();
      const narrow = w < 440;
      const padL = 60;
      const padR = 18;
      const resStripH = Math.max(52, Math.round(h * 0.22));

      /* Top strip: 3 sample reservoir neuron echoes */
      const resRect = { x: padL, y: 28, w: w - padL - padR, h: resStripH };
      const axRes = K.drawAxesFrame(ctx, resRect, pal, {
        xMin: res.wash,
        xMax: res.total - 1,
        yMin: -1.1,
        yMax: 1.1,
        yTicks: [-1, 0, 1],
        xTicks: [],
        title: 'Frozen Reservoir Neurons (N=20, untrained)',
        yLabel: 'h_t',
        yLabelOffset: 42
      });

      const ts = [];
      for (let t = res.wash; t < res.total; t++) ts.push(t);
      const traceCols = [pal.blue, pal.amber, pal.teal];

      ctx.save();
      ctx.beginPath();
      ctx.rect(resRect.x, resRect.y, resRect.w, resRect.h);
      ctx.clip();
      for (let k = 0; k < 3; k++) {
        const vals = res.traces[k].slice(res.wash);
        drawPolyline(ctx, ts, vals, axRes.toX, axRes.toY, K.withAlpha(traceCols[k], 0.8), 1.6);
      }
      ctx.restore();

      /* Bottom plot: Trained Ridge Readout on Train & Held-out Test */
      const legY = 28 + resStripH + 18;
      const leg = drawLegendRow(ctx, narrow ? 14 : padL, legY, [
        { label: 'Target wave', color: pal.inkStrong, lw: 2.0 },
        { label: 'Train fit', color: pal.blue, lw: 2.4 },
        { label: 'Held-out test', color: rho > 1.05 ? pal.cardinal : pal.teal, lw: 2.6 }
      ], pal, w - 10);

      const predY = leg.bottomY + 8;
      const predH = Math.max(96, h - predY - 48);
      const predRect = { x: padL, y: predY, w: w - padL - padR, h: predH };
      const axP = K.drawAxesFrame(ctx, predRect, pal, {
        xMin: res.wash,
        xMax: res.total - 1,
        yMin: -1.2,
        yMax: 1.2,
        yTicks: [-1, 0, 1],
        xInt: true,
        xLabel: 'Time step t (vertical line = train / test split)',
        yLabel: 'Output',
        yLabelOffset: 42
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(predRect.x, predRect.y, predRect.w, predRect.h);
      ctx.clip();

      /* Split marker */
      const splitX = axP.toX(res.trainEnd);
      ctx.fillStyle = pal.surface2;
      ctx.fillRect(splitX, predRect.y, predRect.x + predRect.w - splitX, predRect.h);
      ctx.strokeStyle = pal.borderStrong;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(splitX, predRect.y);
      ctx.lineTo(splitX, predRect.y + predRect.h);
      ctx.stroke();
      ctx.setLineDash([]);

      const yTrueSlice = Array.from(res.yTrue.slice(res.wash));
      drawPolyline(ctx, ts, yTrueSlice, axP.toX, axP.toY, pal.inkStrong, 2.0);

      const tsTrain = [];
      const yTrain = [];
      const tsTest = [];
      const yTest = [];
      for (let t = res.wash; t < res.total; t++) {
        if (t <= res.trainEnd) {
          tsTrain.push(t);
          yTrain.push(res.yPred[t]);
        }
        if (t >= res.trainEnd) {
          tsTest.push(t);
          yTest.push(res.yPred[t]);
        }
      }
      drawPolyline(ctx, tsTrain, yTrain, axP.toX, axP.toY, pal.blue, 2.4);
      drawPolyline(ctx, tsTest, yTest, axP.toX, axP.toY, rho > 1.05 ? pal.cardinal : pal.teal, 2.6);
      ctx.restore();

      const echoStatus = rho < 1.0 ? 'Echo stable' : (rho <= 1.05 ? 'Edge of chaos' : 'Chaotic drift');
      ui.setReadout([
        { key: 'Spectral ρ', val: K.fmt(rho, 2) },
        { key: 'Property', val: echoStatus },
        { key: 'Train RMSE', val: K.fmt(res.trainRmse, 3) },
        { key: 'Test RMSE', val: K.fmt(res.testRmse, 3) }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     17 · Linear RNNs & Mamba SSM: Parallel Scan + Input-Selective Δ_t
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-ssm', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Linear time-invariant SSM versus selective Mamba state space and parallel scan'
    });

    let pal = api.getPalette();
    let ssmMode = 'mamba';
    let baseDelta = 0.25;
    let viewMode = 'recurrence';

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'lti', label: 'LTI Linear SSM' },
        { value: 'mamba', label: 'Selective Mamba' }
      ],
      value: ssmMode,
      onChange: function (v) { ssmMode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Base Δ',
      min: 0.05,
      max: 0.80,
      step: 0.05,
      value: baseDelta,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { baseDelta = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'recurrence', label: 'State Selectivity' },
        { value: 'parallel', label: 'Kernel & Scan' }
      ],
      value: viewMode,
      onChange: function (v) { viewMode = v; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const T = 36;
      const A = -1.2; /* Continuous decay pole */
      const B = 1.2;
      const ts = new Array(T);
      const xTok = new Float64Array(T);
      const isSignal = new Uint8Array(T);
      const hLti = new Float64Array(T);
      const hMamba = new Float64Array(T);
      const deltaSeq = new Float64Array(T);

      /* Signal pulses at t=4 (+1) and t=22 (-1), distractor noise elsewhere */
      for (let t = 0; t < T; t++) {
        ts[t] = t;
        if (t === 4 || t === 5) {
          xTok[t] = 1.0;
          isSignal[t] = 1;
        } else if (t === 22 || t === 23) {
          xTok[t] = -1.0;
          isSignal[t] = 1;
        } else {
          xTok[t] = 0.42 * Math.sin(1.9 * t + 0.4);
        }
      }

      let sL = 0;
      let sM = 0;
      let sigEnergy = 0;
      let noiseEnergy = 0;
      for (let t = 0; t < T; t++) {
        const aBarL = Math.exp(baseDelta * A);
        const bBarL = (1 - aBarL) / Math.max(1e-6, -A) * B;
        sL = aBarL * sL + bBarL * xTok[t];
        hLti[t] = sL;

        /* Input-selective Δ_t: opens wide on high-salience tokens (|x|>0.75), shrinks near 0 on noise */
        const salience = Math.abs(xTok[t]) - 0.65;
        const dtSel = baseDelta * (0.04 + 2.4 * softplus(6.0 * salience));
        deltaSeq[t] = dtSel;
        const aBarM = Math.exp(dtSel * A);
        const bBarM = (1 - aBarM) / Math.max(1e-6, -A) * B;
        sM = aBarM * sM + bBarM * xTok[t];
        hMamba[t] = sM;

        if (t >= 6 && t < 20) {
          const val = ssmMode === 'mamba' ? sM : sL;
          sigEnergy += val * val;
          noiseEnergy += (val - 0.85) * (val - 0.85);
        }
      }

      if (viewMode === 'parallel') {
        /* Top: Discrete convolution impulse kernel K_k = C A_bar^k B_bar */
        const padL = 66;
        const padR = 18;
        const topH = Math.max(82, Math.round(h * 0.34));
        const rect = { x: padL, y: 32, w: w - padL - padR, h: topH };
        const Klen = 20;
        const aBar = Math.exp(baseDelta * A);
        const bBar = (1 - aBar) / Math.max(1e-6, -A) * B;

        const ax = K.drawAxesFrame(ctx, rect, pal, {
          xMin: 0,
          xMax: Klen - 1,
          yMin: 0,
          yMax: Math.max(0.4, Math.ceil(bBar * 12) / 10),
          xInt: true,
          title: 'Global LTI Convolution Kernel K_k = C Ā^k B̄',
          yLabel: 'K_k',
          yLabelOffset: 48
        });

        for (let k = 0; k < Klen; k++) {
          const kv = Math.pow(aBar, k) * bBar;
          const px = ax.toX(k);
          const py = ax.toY(kv);
          const y0 = ax.toY(0);
          ctx.strokeStyle = pal.teal;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(px, y0);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.fillStyle = pal.teal;
          ctx.beginPath();
          ctx.arc(px, py, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }

        /* Bottom: O(log T) Associative Parallel Prefix Scan Tree (8 leaves -> 3 merge levels -> 1 root) */
        const treeTop = 32 + topH + 46;
        const treeBot = h - 14;
        const leaves = 8;
        const span = (w - 48) / leaves;

        ctx.save();
        ctx.font = K.FONTS.title;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        K.drawFittedText(
          ctx,
          w < 440 ? 'Parallel Scan Tree: Depth = log₂(T)' : 'Parallel Associative Scan Tree: Depth = log₂(T)',
          w < 440 ? 14 : 24,
          treeTop - 6,
          Math.max(120, w - 28)
        );

        const yBot = treeBot - 6;
        const yTop = treeTop + 8;
        const lvlY = [
          yBot,
          yBot - (yBot - yTop) * (1 / 3),
          yBot - (yBot - yTop) * (2 / 3),
          yTop
        ];
        const nodeR = h < 270 ? 4.4 : 5.0;
        for (let lv = 0; lv < 4; lv++) {
          const stride = 1 << lv;
          for (let i = 0; i < leaves; i += stride) {
            const x = 24 + (i + stride * 0.5) * span;
            const y = lvlY[lv];
            if (lv > 0) {
              const half = stride >> 1;
              const xl = 24 + (i + half * 0.5) * span;
              const xr = 24 + (i + half + half * 0.5) * span;
              ctx.strokeStyle = lv === 3 ? pal.cardinal : (lv === 2 ? pal.teal : pal.blue);
              ctx.lineWidth = 1.7;
              ctx.beginPath();
              ctx.moveTo(xl, lvlY[lv - 1] - nodeR);
              ctx.lineTo(x, y + nodeR);
              ctx.moveTo(xr, lvlY[lv - 1] - nodeR);
              ctx.lineTo(x, y + nodeR);
              ctx.stroke();
            }
            ctx.fillStyle = lv === 3 ? pal.cardinal : (lv >= 1 ? pal.teal : pal.blue);
            ctx.beginPath();
            ctx.arc(x, y, nodeR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      } else {
        /* Recurrence / Selective gating plot */
        const narrow = w < 440;
        const padL = 60;
        const padR = 18;

        const leg = drawLegendRow(ctx, narrow ? 12 : padL, narrow ? 14 : 18, [
          { label: 'Selective Mamba h_t', color: pal.teal, lw: 2.7 },
          { label: 'LTI Linear SSM h_t', color: pal.blue, lw: 2.1, dash: [6, 4] },
          { label: 'Input x_t', color: pal.amber, lw: 1.8 }
        ], pal, w - 10);

        const plotY = Math.max(40, leg.bottomY + 8);
        const plotH = Math.max(140, h - plotY - 50);

        const rect = { x: padL, y: plotY, w: w - padL - padR, h: plotH };
        const ax = K.drawAxesFrame(ctx, rect, pal, {
          xMin: 0,
          xMax: T - 1,
          yMin: -1.2,
          yMax: 1.2,
          yTicks: [-1, 0, 1],
          xInt: true,
          xLabel: 'Token step t (signal at t = 4, 22, noise between)',
          yLabel: 'State h_t',
          yLabelOffset: 42
        });

        ctx.save();
        ctx.beginPath();
        ctx.rect(rect.x, rect.y, rect.w, rect.h);
        ctx.clip();

        /* Input stems */
        const y0 = ax.toY(0);
        for (let t = 0; t < T; t++) {
          const px = ax.toX(t);
          const py = ax.toY(xTok[t]);
          ctx.strokeStyle = isSignal[t] ? pal.cardinal : K.withAlpha(pal.amber, 0.45);
          ctx.lineWidth = isSignal[t] ? 3.2 : 1.6;
          ctx.beginPath();
          ctx.moveTo(px, y0);
          ctx.lineTo(px, py);
          ctx.stroke();
        }

        drawPolyline(ctx, ts, hLti, ax.toX, ax.toY, pal.blue, ssmMode === 'lti' ? 2.8 : 1.9, [6, 4]);
        drawPolyline(ctx, ts, hMamba, ax.toX, ax.toY, pal.teal, ssmMode === 'mamba' ? 2.9 : 1.9);
        ctx.restore();
      }

      const snr = 10 * Math.log10((sigEnergy + 1e-4) / (noiseEnergy + 1e-4));
      ui.setReadout([
        { key: 'Model', val: ssmMode === 'mamba' ? 'Selective Mamba' : 'LTI SSM' },
        { key: 'Base Δ', val: K.fmt(baseDelta, 2) },
        { key: 'Train depth', val: 'O(log T)' },
        { key: 'Hold fidelity', val: K.fmt(snr, 1) + ' dB' }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ------------------------------------------------------------------------
     18 · RNN family comparison: 8-Architecture Benchmark Selector
     ------------------------------------------------------------------------ */

  EduDeck.registerLab('rnn-compare', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Interactive benchmark comparison across eight recurrent neural network architectures'
    });

    let pal = api.getPalette();
    let selectedId = 'mamba';
    let viewMode = 'bars';

    const MODELS = [
      { id: 'vanilla', name: 'Vanilla RNN', family: 'Core', mem: 2.5, spatial: 1.5, parallel: 2.0, infer: 9.5, stepCost: 'O(1)', trainMode: 'O(T) seq', domain: 'Short 1D series' },
      { id: 'lstm', name: 'LSTM', family: 'Gated', mem: 8.2, spatial: 1.5, parallel: 2.0, infer: 9.0, stepCost: 'O(1)', trainMode: 'O(T) seq', domain: 'General 1D tasks' },
      { id: 'gru', name: 'GRU', family: 'Gated', mem: 8.0, spatial: 1.5, parallel: 2.5, infer: 9.4, stepCost: 'O(1)', trainMode: 'O(T) seq', domain: 'Lean 1D control' },
      { id: 'bilstm', name: 'BiLSTM', family: 'Gated', mem: 9.0, spatial: 1.5, parallel: 2.0, infer: 3.5, stepCost: 'Offline', trainMode: 'O(T) bi', domain: 'Full-seq tagging' },
      { id: 'convlstm', name: 'ConvLSTM', family: 'Spatial', mem: 8.0, spatial: 9.4, parallel: 2.0, infer: 8.2, stepCost: 'O(1) grid', trainMode: 'O(T) seq', domain: '2D radar & PDEs' },
      { id: 'convgru', name: 'ConvGRU', family: 'Spatial', mem: 7.8, spatial: 9.2, parallel: 2.5, infer: 8.8, stepCost: 'O(1) grid', trainMode: 'O(T) seq', domain: 'Fast 2D fields' },
      { id: 'esn', name: 'ESN', family: 'Reservoir', mem: 6.2, spatial: 2.0, parallel: 8.8, infer: 9.8, stepCost: 'O(1) tiny', trainMode: 'Ridge fit', domain: 'Chaotic systems' },
      { id: 'mamba', name: 'SSM / Mamba', family: 'Modern', mem: 9.6, spatial: 4.5, parallel: 9.4, infer: 9.6, stepCost: 'O(1) scan', trainMode: 'O(log T)', domain: 'Ultra-long seqs' }
    ];

    K.addSelect(ui.toolbar, {
      label: 'Focus',
      value: selectedId,
      options: MODELS.map(function (m) { return { value: m.id, label: m.name }; }),
      onChange: function (v) { selectedId = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'bars', label: 'Score Matrix' },
        { value: 'radar', label: '4-Axis Profile' }
      ],
      value: viewMode,
      onChange: function (v) { viewMode = v; draw(); }
    });

    function getModel(id) {
      for (let i = 0; i < MODELS.length; i++) {
        if (MODELS[i].id === id) return MODELS[i];
      }
      return MODELS[0];
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const sel = getModel(selectedId);

      const narrow = w < 440;

      if (viewMode === 'radar') {
        const cx = w * 0.5;
        const cy = h * 0.55;
        const R = narrow ? Math.min(w * 0.18, h * 0.25) : Math.min(w * 0.24, h * 0.30);

        const axes = [
          { lbl: narrow ? 'Memory' : 'Memory Horizon', key: 'mem', ang: -Math.PI * 0.5 },
          { lbl: narrow ? 'Parallel' : 'Parallel Train', key: 'parallel', ang: 0 },
          { lbl: narrow ? 'O(1) Step' : 'O(1) Inference', key: 'infer', ang: Math.PI * 0.5 },
          { lbl: narrow ? '2D Grid' : '2D Spatial', key: 'spatial', ang: Math.PI }
        ];

        drawLegendRow(ctx, narrow ? 12 : 18, 16, [
          { label: sel.name, color: pal.cardinal, lw: 2.8 },
          { label: 'LSTM ref', color: pal.teal, lw: 2.0, dash: [5, 4] }
        ], pal, w - 10);

        ctx.save();
        /* Concentric grid rings */
        [0.25, 0.5, 0.75, 1.0].forEach(function (frac) {
          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          axes.forEach(function (a, i) {
            const px = cx + Math.cos(a.ang) * R * frac;
            const py = cy + Math.sin(a.ang) * R * frac;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.closePath();
          ctx.stroke();
        });

        /* Axis spokes & labels */
        const lblGap = narrow ? 10 : 18;
        axes.forEach(function (a) {
          const ex = cx + Math.cos(a.ang) * R;
          const ey = cy + Math.sin(a.ang) * R;
          ctx.strokeStyle = pal.borderStrong;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(ex, ey);
          ctx.stroke();

          ctx.font = K.FONTS.sansBold;
          ctx.fillStyle = pal.inkStrong;
          const cosA = Math.cos(a.ang);
          const sinA = Math.sin(a.ang);
          const lx = cx + cosA * (R + lblGap);
          const ly = cy + sinA * (R + lblGap);
          ctx.textAlign = Math.abs(cosA) < 0.2 ? 'center' : (cosA > 0 ? 'left' : 'right');
          ctx.textBaseline = Math.abs(sinA) < 0.2 ? 'middle' : (sinA > 0 ? 'top' : 'bottom');
          const maxW = Math.abs(cosA) < 0.2
            ? Math.max(60, w - 16)
            : (cosA > 0 ? Math.max(40, w - 8 - lx) : Math.max(40, lx - 8));
          K.drawFittedText(ctx, a.lbl, lx, ly, maxW);
        });

        function drawPoly(model, stroke, fill, lw, dash) {
          ctx.save();
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw;
          if (dash) ctx.setLineDash(dash);
          ctx.beginPath();
          axes.forEach(function (a, i) {
            const frac = model[a.key] / 10;
            const px = cx + Math.cos(a.ang) * R * frac;
            const py = cy + Math.sin(a.ang) * R * frac;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.closePath();
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
          }
          ctx.stroke();
          ctx.restore();
        }

        drawPoly(getModel('lstm'), pal.teal, null, 2.0, [5, 4]);
        drawPoly(sel, pal.cardinal, pal.cardinalSoft, 2.8, null);
        ctx.restore();
      } else {
        /* 8-row clean architectural score matrix across 4 dimensions */
        const nameW = narrow ? 116 : 122;
        const padR = narrow ? 10 : 16;
        const headY = 18;
        const cols = [
          { key: 'mem', label: narrow ? 'Mem' : 'Memory', col: pal.teal },
          { key: 'spatial', label: narrow ? '2D' : '2D Grid', col: pal.blue },
          { key: 'parallel', label: narrow ? 'Par' : 'Parallel', col: pal.amber },
          { key: 'infer', label: narrow ? 'O(1)' : 'O(1) Step', col: pal.cardinal }
        ];
        const colW = (w - nameW - padR) / cols.length;
        const rowTop = 34;
        const rowH = Math.max(24, (h - rowTop - 8) / MODELS.length);

        ctx.save();
        /* Column headers fitted strictly within each column */
        ctx.font = K.FONTS.sansBold;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        cols.forEach(function (c, ci) {
          ctx.fillStyle = c.col;
          K.drawFittedText(ctx, c.label, nameW + (ci + 0.5) * colW, headY, Math.max(24, colW - 8));
        });

        /* Rows */
        MODELS.forEach(function (m, ri) {
          const y = rowTop + ri * rowH;
          const isSel = m.id === selectedId;

          if (isSel) {
            ctx.fillStyle = pal.cardinalSoft;
            ctx.fillRect(8, y, w - 16, rowH - 2);
            ctx.strokeStyle = pal.cardinal;
            ctx.lineWidth = 1.6;
            ctx.strokeRect(8.5, y + 0.5, w - 17, rowH - 3);
          }

          ctx.font = isSel ? K.FONTS.sansBold : K.FONTS.sans;
          ctx.fillStyle = isSel ? pal.cardinal : pal.inkStrong;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          K.drawFittedText(ctx, m.name, nameW - 10, y + rowH * 0.5, Math.max(40, nameW - 18));

          cols.forEach(function (c, ci) {
            const bx = nameW + ci * colW + (narrow ? 6 : 8);
            const bw = Math.max(20, colW - (narrow ? 12 : 16));
            const by = y + (rowH - 12) * 0.5;
            const frac = K.clamp(m[c.key] / 10, 0, 1);

            ctx.fillStyle = pal.surface2;
            ctx.fillRect(bx, by, bw, 11);
            ctx.fillStyle = isSel ? c.col : K.withAlpha(c.col, 0.72);
            ctx.fillRect(bx, by, bw * frac, 11);
          });
        });
        ctx.restore();
      }

      ui.setReadout([
        { key: 'Selected', val: sel.name },
        { key: 'Inference', val: sel.stepCost },
        { key: 'Training', val: sel.trainMode },
        { key: 'Best domain', val: sel.domain }
      ]);
    }

    draw();

    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });
})();
