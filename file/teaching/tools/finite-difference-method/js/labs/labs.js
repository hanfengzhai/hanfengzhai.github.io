(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const K = EduDeck.LabKit;

  /* --------------------------------------------------------------------------
     Shared Numerical Solvers & Plotting Helpers
     -------------------------------------------------------------------------- */

  function solveTridiagonal(lower, diag, upper, rhs) {
    const n = diag.length;
    const c = new Float64Array(n);
    const d = new Float64Array(n);
    const x = new Float64Array(n);
    if (n === 0) return x;

    let denom = diag[0];
    if (Math.abs(denom) < 1e-14) denom = denom >= 0 ? 1e-14 : -1e-14;
    c[0] = n > 1 ? upper[0] / denom : 0;
    d[0] = rhs[0] / denom;

    for (let i = 1; i < n; i++) {
      const a = lower[i - 1];
      denom = diag[i] - a * c[i - 1];
      if (Math.abs(denom) < 1e-14) denom = denom >= 0 ? 1e-14 : -1e-14;
      c[i] = i < n - 1 ? upper[i] / denom : 0;
      d[i] = (rhs[i] - a * d[i - 1]) / denom;
    }

    x[n - 1] = d[n - 1];
    for (let i = n - 2; i >= 0; i--) {
      x[i] = d[i] - c[i] * x[i + 1];
    }
    return x;
  }

  function drawClippedCurve(ctx, rect, xs, ys, toX, toY, color, lw, dash) {
    if (!xs || !ys || xs.length === 0) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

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

  function measureLegendHeight(ctx, items, maxW) {
    if (!items || !items.length) return 0;
    ctx.save();
    ctx.font = K.FONTS.sans;
    let cx = 0;
    let rows = 1;
    const limit = maxW || 600;
    for (let i = 0; i < items.length; i++) {
      const itemW = 24 + ctx.measureText(items[i].label).width + 16;
      if (cx > 0 && cx + itemW > limit) {
        cx = 0;
        rows += 1;
      }
      cx += itemW;
    }
    ctx.restore();
    return rows * 20;
  }

  function drawLegendRow(ctx, x, y, items, pal, maxW) {
    if (!items || !items.length) return;
    ctx.save();
    ctx.font = K.FONTS.sans;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let cx = x;
    let cy = y;
    const limit = x + (maxW || 600);

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const textW = ctx.measureText(it.label).width;
      const itemW = 24 + textW + 16;
      if (cx > x && cx + itemW > limit) {
        cx = x;
        cy += 20;
      }
      ctx.save();
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.lw || 2.4;
      if (it.dash) ctx.setLineDash(it.dash);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 16, cy);
      ctx.stroke();
      ctx.restore();

      if (it.dot) {
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.arc(cx + 8, cy, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = pal.text;
      ctx.fillText(it.label, cx + 22, cy);
      cx += itemW;
    }
    ctx.restore();
  }

  /* --------------------------------------------------------------------------
     01 · Hero Background Lab: Animated 2D Finite Difference Grid & Stencil
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('hero-fdm', function (mountEl, api) {
    mountEl.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-canvas';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    mountEl.appendChild(canvas);

    let pal = api.getPalette();
    let phase = 0;

    function draw() {
      const { ctx, w, h } = K.fitCanvas(canvas, 420);
      if (!ctx || w < 40 || h < 40) return;

      /* Match hero surface background */
      ctx.save();
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const step = Math.max(42, Math.min(62, Math.round(Math.min(w, h) / 11)));
      const cols = Math.floor(w / step) + 2;
      const rows = Math.floor(h / step) + 2;
      const ox = (w - (cols - 1) * step) * 0.5;
      const oy = (h - (rows - 1) * step) * 0.5;

      /* Subtle Cartesian grid */
      ctx.strokeStyle = K.withAlpha(pal.ink, pal.theme === 'dark' ? 0.08 : 0.075);
      ctx.lineWidth = 1;
      for (let i = 0; i < cols; i++) {
        const x = Math.round(ox + i * step) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let j = 0; j < rows; j++) {
        const y = Math.round(oy + j * step) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      /* Smooth traveling active stencil coordinate (perimeter bias away from center text) */
      const cxIdx = Math.max(2, Math.min(cols - 3, Math.round((cols - 1) * (0.74 + 0.14 * Math.cos(phase * 0.42)))));
      const cyIdx = Math.max(2, Math.min(rows - 3, Math.round((rows - 1) * (0.34 + 0.22 * Math.sin(phase * 0.55)))));
      const sx = ox + cxIdx * step;
      const sy = oy + cyIdx * step;

      /* Secondary gentle wave field values on grid nodes */
      const w1x = w * 0.22;
      const w1y = h * 0.72;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const px = ox + i * step;
          const py = oy + j * step;
          const d1 = Math.hypot(px - sx, py - sy) / step;
          const d2 = Math.hypot(px - w1x, py - w1y) / step;
          const val =
            Math.exp(-d1 * d1 * 0.11) * Math.cos(d1 * 1.15 - phase * 1.9) +
            0.65 * Math.exp(-d2 * d2 * 0.09) * Math.cos(d2 * 1.05 - phase * 1.4);
          const mag = K.clamp(Math.abs(val), 0, 1);
          const r = 1.8 + mag * 3.1;
          ctx.fillStyle = val >= 0
            ? K.withAlpha(pal.cardinal, 0.09 + 0.24 * mag)
            : K.withAlpha(pal.teal, 0.09 + 0.24 * mag);
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      /* Highlighted 5-point cardinal/teal active stencil */
      const pulse = 0.5 + 0.5 * Math.sin(phase * 2.4);
      const haloR = step * (0.95 + 0.22 * pulse);
      const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, haloR);
      grad.addColorStop(0, K.withAlpha(pal.cardinal, pal.theme === 'dark' ? 0.22 : 0.14));
      grad.addColorStop(1, K.withAlpha(pal.cardinal, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.42);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx - step, sy);
      ctx.lineTo(sx + step, sy);
      ctx.moveTo(sx, sy - step);
      ctx.lineTo(sx, sy + step);
      ctx.stroke();

      const arms = [
        [sx - step, sy],
        [sx + step, sy],
        [sx, sy - step],
        [sx, sy + step]
      ];
      for (let a = 0; a < arms.length; a++) {
        ctx.fillStyle = pal.bg;
        ctx.strokeStyle = K.withAlpha(pal.teal, 0.72);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(arms[a][0], arms[a][1], 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = K.withAlpha(pal.cardinal, 0.82);
      ctx.beginPath();
      ctx.arc(sx, sy, 6.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.28 * (1 - 0.5 * pulse));
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sx, sy, 11 + 7 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    api.registerAnimationLoop(function (dt) {
      phase += dt;
      draw();
    });

    draw();
    return {
      onThemeChange: function (nextPal) {
        pal = nextPal;
        draw();
      },
      onResize: function () {
        draw();
      }
    };
  });

  /* --------------------------------------------------------------------------
     02 · Slide 02 Lab: Heat Along a Metal Rod (Discrete Grid vs Continuous)
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-problem', function (mountEl, api) {
    let pal = api.getPalette();
    let N = 8;
    let sourceMode = 'sine';
    const T0 = 20;
    const TL = 40;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 320,
      ariaLabel: 'Interactive 1D metal rod heat conduction lab comparing continuous curve with N finite difference nodes'
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'sine', label: 'Central heater' },
        { value: 'lamp', label: 'Off-center lamp' }
      ],
      value: sourceMode,
      onChange: function (v) {
        sourceMode = v;
        draw();
      }
    });

    K.addSlider(ui.toolbar, {
      label: 'Grid intervals N',
      min: 4,
      max: 32,
      step: 1,
      value: N,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) {
        N = Math.round(v);
        draw();
      }
    });

    function rhsSource(x) {
      if (sourceMode === 'sine') {
        return 60 * Math.PI * Math.PI * Math.sin(Math.PI * x);
      }
      const d = x - 0.38;
      return 1900 * Math.exp(-42 * d * d);
    }

    function solveRod(nIntervals) {
      const h = 1 / nIntervals;
      const m = nIntervals - 1;
      const lower = new Float64Array(Math.max(0, m - 1));
      const diag = new Float64Array(m);
      const upper = new Float64Array(Math.max(0, m - 1));
      const rhs = new Float64Array(m);

      for (let i = 0; i < m; i++) {
        const xi = (i + 1) * h;
        diag[i] = 2 / (h * h);
        if (i < m - 1) {
          lower[i] = -1 / (h * h);
          upper[i] = -1 / (h * h);
        }
        rhs[i] = rhsSource(xi);
      }
      rhs[0] += T0 / (h * h);
      rhs[m - 1] += TL / (h * h);

      const uInt = solveTridiagonal(lower, diag, upper, rhs);
      const xs = new Float64Array(nIntervals + 1);
      const us = new Float64Array(nIntervals + 1);
      xs[0] = 0;
      us[0] = T0;
      for (let i = 0; i < m; i++) {
        xs[i + 1] = (i + 1) * h;
        us[i + 1] = uInt[i];
      }
      xs[nIntervals] = 1;
      us[nIntervals] = TL;
      return { xs: xs, us: us, h: h };
    }

    function exactTemp(x, refLamp) {
      if (sourceMode === 'sine') {
        return T0 + (TL - T0) * x + 60 * Math.sin(Math.PI * x);
      }
      const idxF = K.clamp(x, 0, 1) * (refLamp.xs.length - 1);
      const i0 = Math.min(refLamp.xs.length - 2, Math.floor(idxF));
      const frac = idxF - i0;
      return K.lerp(refLamp.us[i0], refLamp.us[i0 + 1], frac);
    }

    function draw() {
      const { ctx, w, h } = K.fitCanvas(ui.canvas, 320);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const refLamp = sourceMode === 'lamp' ? solveRod(240) : null;
      const sol = solveRod(N);

      const samples = 180;
      const exX = new Float64Array(samples + 1);
      const exU = new Float64Array(samples + 1);
      let peakExact = -Infinity;
      for (let i = 0; i <= samples; i++) {
        const xv = i / samples;
        exX[i] = xv;
        exU[i] = exactTemp(xv, refLamp);
        if (exU[i] > peakExact) peakExact = exU[i];
      }

      let maxErr = 0;
      for (let i = 0; i < sol.xs.length; i++) {
        const err = Math.abs(sol.us[i] - exactTemp(sol.xs[i], refLamp));
        if (err > maxErr) maxErr = err;
      }

      const padL = 70;
      const padR = 24;
      const rodY = 34;
      const rodH = 26;
      const plotW = Math.max(60, w - padL - padR);
      const legendItems = [
        { label: 'Exact continuous u(x)', color: pal.blue, dash: [6, 4], lw: 2.2 },
        { label: 'FDM grid values u_i', color: pal.cardinal, lw: 2.4, dot: true }
      ];
      const legH = measureLegendHeight(ctx, legendItems, plotW);
      const plotTop = rodY + rodH + 14 + legH + 10;
      const padB = 54;
      const plotH = Math.max(80, h - plotTop - padB);

      /* Physical metal rod temperature bar at top */
      ctx.save();
      ctx.font = K.FONTS.sansBold;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Physical metal rod (x = 0 to L)', padL, rodY - 6);

      const yMin = 15;
      const yMax = Math.max(100, Math.ceil((peakExact + 10) / 10) * 10);
      const stripCols = Math.max(40, Math.min(180, Math.round(plotW / 2)));
      for (let k = 0; k < stripCols; k++) {
        const xv = (k + 0.5) / stripCols;
        const tv = exactTemp(xv, refLamp);
        const norm = K.clamp((tv - T0) / Math.max(1, peakExact - T0), 0, 1);
        const segX = padL + (k / stripCols) * plotW;
        const segW = plotW / stripCols + 1;
        ctx.fillStyle = K.magnitudeColor(norm, pal);
        ctx.fillRect(segX, rodY, segW, rodH);
      }
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(padL + 0.5, rodY + 0.5, plotW - 1, rodH - 1);

      /* Sensor pins on the metal rod */
      for (let i = 0; i < sol.xs.length; i++) {
        const px = padL + sol.xs[i] * plotW;
        ctx.strokeStyle = pal.white;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, rodY);
        ctx.lineTo(px, rodY + rodH);
        ctx.stroke();
      }
      ctx.restore();

      /* Legend strip above plot */
      drawLegendRow(ctx, padL, rodY + rodH + 18, legendItems, pal, plotW);

      const rect = { x: padL, y: plotTop, w: plotW, h: plotH };
      const axes = K.drawAxesFrame(ctx, rect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: yMin,
        yMax: yMax,
        xLabel: 'Position along rod x / L',
        yLabel: 'Temperature (°C)',
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return String(Math.round(v)); }
      });

      /* Vertical grid node drop lines */
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.18);
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      for (let i = 1; i < sol.xs.length - 1; i++) {
        const px = axes.toX(sol.xs[i]);
        ctx.beginPath();
        ctx.moveTo(px, axes.toY(sol.us[i]));
        ctx.lineTo(px, rect.y + rect.h);
        ctx.stroke();
      }
      ctx.restore();

      drawClippedCurve(ctx, rect, exX, exU, axes.toX, axes.toY, pal.blue, 2.4, [6, 4]);
      drawClippedCurve(ctx, rect, sol.xs, sol.us, axes.toX, axes.toY, pal.cardinal, 2.4, null);

      /* Discrete sample nodes */
      const nodeR = N > 20 ? 3.5 : 4.8;
      for (let i = 0; i < sol.xs.length; i++) {
        const px = axes.toX(sol.xs[i]);
        const py = axes.toY(sol.us[i]);
        ctx.fillStyle = (i === 0 || i === sol.xs.length - 1) ? pal.teal : pal.cardinal;
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, py, nodeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ui.setReadout([
        { key: 'Nodes', val: String(N + 1) },
        { key: 'Spacing h', val: K.fmt(sol.h, 3) },
        { key: 'Peak T', val: K.fmt(peakExact, 1) + ' °C' },
        { key: 'Max nodal err', val: K.fmtSci(maxErr, 2) + ' °C' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     04 · Slide 04 Lab: Taylor Series Basics (1st, 2nd, 3rd Order Polynomials)
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-taylor', function (mountEl, api) {
    let pal = api.getPalette();
    let fnKey = 'sin';
    let stepH = 0.70;
    let orderMode = 'all';
    const x0 = 0.70;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 320,
      ariaLabel: 'Interactive Taylor expansion comparing 1st, 2nd, and 3rd order polynomials at x + h'
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'sin', label: 'sin(1.4x)' },
        { value: 'exp', label: '0.5 exp(0.9x)' }
      ],
      value: fnKey,
      onChange: function (v) { fnKey = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'all', label: 'All orders' },
        { value: '1', label: '1st' },
        { value: '2', label: '2nd' },
        { value: '3', label: '3rd' }
      ],
      value: orderMode,
      onChange: function (v) { orderMode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Step h',
      min: 0.10,
      max: 1.30,
      step: 0.05,
      value: stepH,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { stepH = v; draw(); }
    });

    function evalFn(x) {
      if (fnKey === 'sin') return Math.sin(1.4 * x);
      return 0.5 * Math.exp(0.9 * x);
    }

    function derivsAtX0() {
      if (fnKey === 'sin') {
        const w = 1.4;
        return [
          Math.sin(w * x0),
          w * Math.cos(w * x0),
          -w * w * Math.sin(w * x0),
          -w * w * w * Math.cos(w * x0)
        ];
      }
      const a = 0.9;
      const base = 0.5 * Math.exp(a * x0);
      return [base, base * a, base * a * a, base * a * a * a];
    }

    function evalPoly(dx, d, order) {
      let s = d[0];
      if (order >= 1) s += d[1] * dx;
      if (order >= 2) s += 0.5 * d[2] * dx * dx;
      if (order >= 3) s += (d[3] / 6) * dx * dx * dx;
      return s;
    }

    function draw() {
      const { ctx, w, h } = K.fitCanvas(ui.canvas, 320);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const d = derivsAtX0();
      const xMin = 0.1;
      const xMax = 2.2;
      const yMin = fnKey === 'sin' ? -1.4 : 0.0;
      const yMax = fnKey === 'sin' ? 2.2 : 4.2;

      const padL = 74;
      const padR = 24;
      const padB = 54;
      const plotW = Math.max(60, w - padL - padR);

      const legendItems = [{ label: 'Exact u(x)', color: pal.inkStrong, lw: 2.6 }];
      if (orderMode === 'all' || orderMode === '1') legendItems.push({ label: '1st (linear)', color: pal.amber, dash: [6, 4], lw: 2.1 });
      if (orderMode === 'all' || orderMode === '2') legendItems.push({ label: '2nd (quad)', color: pal.blue, dash: [4, 3], lw: 2.2 });
      if (orderMode === 'all' || orderMode === '3') legendItems.push({ label: '3rd (cubic)', color: pal.teal, lw: 2.4 });
      const legH = measureLegendHeight(ctx, legendItems, plotW);
      const padT = 16 + legH + 10;
      const rect = { x: padL, y: padT, w: plotW, h: Math.max(80, h - padT - padB) };
      drawLegendRow(ctx, padL, 18, legendItems, pal, rect.w);

      const axes = K.drawAxesFrame(ctx, rect, pal, {
        xMin: xMin,
        xMax: xMax,
        yMin: yMin,
        yMax: yMax,
        xLabel: 'Coordinate x',
        yLabel: 'u(x)',
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      const M = 180;
      const xs = new Float64Array(M + 1);
      const yEx = new Float64Array(M + 1);
      const y1 = new Float64Array(M + 1);
      const y2 = new Float64Array(M + 1);
      const y3 = new Float64Array(M + 1);
      for (let i = 0; i <= M; i++) {
        const xv = xMin + (i / M) * (xMax - xMin);
        const dx = xv - x0;
        xs[i] = xv;
        yEx[i] = evalFn(xv);
        y1[i] = evalPoly(dx, d, 1);
        y2[i] = evalPoly(dx, d, 2);
        y3[i] = evalPoly(dx, d, 3);
      }

      if (orderMode === 'all' || orderMode === '1') drawClippedCurve(ctx, rect, xs, y1, axes.toX, axes.toY, pal.amber, 2.0, [6, 4]);
      if (orderMode === 'all' || orderMode === '2') drawClippedCurve(ctx, rect, xs, y2, axes.toX, axes.toY, pal.blue, 2.1, [4, 3]);
      if (orderMode === 'all' || orderMode === '3') drawClippedCurve(ctx, rect, xs, y3, axes.toX, axes.toY, pal.teal, 2.3, null);
      drawClippedCurve(ctx, rect, xs, yEx, axes.toX, axes.toY, pal.inkStrong, 2.6, null);

      /* Vertical probe at x0 + h */
      const xProbe = x0 + stepH;
      const px0 = axes.toX(x0);
      const pxP = axes.toX(xProbe);
      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();

      ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.48);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pxP, rect.y);
      ctx.lineTo(pxP, rect.y + rect.h);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Step bracket along bottom inside frame */
      const brY = rect.y + rect.h - 14;
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(px0, brY);
      ctx.lineTo(pxP, brY);
      ctx.moveTo(px0, brY - 5);
      ctx.lineTo(px0, brY + 5);
      ctx.moveTo(pxP, brY - 5);
      ctx.lineTo(pxP, brY + 5);
      ctx.stroke();

      ctx.font = K.FONTS.monoBold;
      const hLbl = 'h = ' + K.fmt(stepH, 2);
      const hLblW = ctx.measureText(hLbl).width;
      const hMidX = K.clamp((px0 + pxP) * 0.5, rect.x + hLblW * 0.5 + 8, rect.x + rect.w - hLblW * 0.5 - 8);
      ctx.fillStyle = K.withAlpha(pal.canvasBg, 0.88);
      ctx.fillRect(hMidX - hLblW * 0.5 - 4, brY - 21, hLblW + 8, 17);
      ctx.fillStyle = pal.cardinal;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(hLbl, hMidX, brY - 5);

      /* Dots at x0 and x0 + h */
      const exactP = evalFn(xProbe);
      const p1 = evalPoly(stepH, d, 1);
      const p2 = evalPoly(stepH, d, 2);
      const p3 = evalPoly(stepH, d, 3);

      const pts = [{ y: exactP, c: pal.inkStrong, r: 5.5 }];
      if (orderMode === 'all' || orderMode === '1') pts.push({ y: p1, c: pal.amber, r: 4.8 });
      if (orderMode === 'all' || orderMode === '2') pts.push({ y: p2, c: pal.blue, r: 4.8 });
      if (orderMode === 'all' || orderMode === '3') pts.push({ y: p3, c: pal.teal, r: 4.8 });

      for (let i = 0; i < pts.length; i++) {
        ctx.fillStyle = pts[i].c;
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pxP, axes.toY(pts[i].y), pts[i].r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      /* Anchor point x0 */
      ctx.fillStyle = pal.cardinal;
      ctx.strokeStyle = pal.canvasBg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px0, axes.toY(d[0]), 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ui.setReadout([
        { key: 'Step h', val: K.fmt(stepH, 2) },
        { key: '|T1 err|', val: K.fmtSci(Math.abs(p1 - exactP), 2) },
        { key: '|T2 err|', val: K.fmtSci(Math.abs(p2 - exactP), 2) },
        { key: '|T3 err|', val: K.fmtSci(Math.abs(p3 - exactP), 2) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     05 · Slide 05 Lab: Forward & Backward One-Sided Differences
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-one-sided', function (mountEl, api) {
    let pal = api.getPalette();
    let stepH = 0.45;
    let showMode = 'both';
    const x0 = 1.05;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 320,
      ariaLabel: 'Interactive forward and backward secant slope comparison against true tangent'
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'both', label: 'Both D+ & D-' },
        { value: 'fwd', label: 'Forward D+' },
        { value: 'bwd', label: 'Backward D-' }
      ],
      value: showMode,
      onChange: function (v) { showMode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Step h',
      min: 0.05,
      max: 0.85,
      step: 0.02,
      value: stepH,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { stepH = v; draw(); }
    });

    function u(x) { return Math.sin(1.45 * x) + 0.28 * x * x; }
    function du(x) { return 1.45 * Math.cos(1.45 * x) + 0.56 * x; }
    function d2u(x) { return -2.1025 * Math.sin(1.45 * x) + 0.56; }

    function draw() {
      const { ctx, w, h } = K.fitCanvas(ui.canvas, 320);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const padL = 68;
      const padR = 24;
      const padB = 54;
      const plotW = Math.max(60, w - padL - padR);

      const xMin = 0.0;
      const xMax = 2.1;
      const yMin = -0.1;
      const yMax = 1.85;

      const legendItems = [
        { label: 'Curve u(x)', color: pal.blue, lw: 2.4 },
        { label: "Tangent u'", color: pal.inkStrong, dash: [6, 4], lw: 2.0 }
      ];
      if (showMode === 'both' || showMode === 'fwd') legendItems.push({ label: 'Forward D+', color: pal.cardinal, lw: 2.5 });
      if (showMode === 'both' || showMode === 'bwd') legendItems.push({ label: 'Backward D-', color: pal.teal, lw: 2.5 });
      const legH = measureLegendHeight(ctx, legendItems, plotW);
      const padT = 16 + legH + 10;
      const rect = { x: padL, y: padT, w: plotW, h: Math.max(80, h - padT - padB) };
      drawLegendRow(ctx, padL, 18, legendItems, pal, rect.w);

      const axes = K.drawAxesFrame(ctx, rect, pal, {
        xMin: xMin,
        xMax: xMax,
        yMin: yMin,
        yMax: yMax,
        xLabel: 'x',
        yLabel: 'u(x)',
        yLabelOffset: 52,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      const M = 180;
      const xs = new Float64Array(M + 1);
      const ys = new Float64Array(M + 1);
      for (let i = 0; i <= M; i++) {
        xs[i] = xMin + (i / M) * (xMax - xMin);
        ys[i] = u(xs[i]);
      }
      drawClippedCurve(ctx, rect, xs, ys, axes.toX, axes.toY, pal.blue, 2.5, null);

      const u0 = u(x0);
      const exactSlope = du(x0);
      const uR = u(x0 + stepH);
      const uL = u(x0 - stepH);
      const dPlus = (uR - u0) / stepH;
      const dMinus = (u0 - uL) / stepH;

      /* True tangent line */
      const span = 0.72;
      drawClippedCurve(
        ctx,
        rect,
        [x0 - span, x0 + span],
        [u0 - exactSlope * span, u0 + exactSlope * span],
        axes.toX,
        axes.toY,
        pal.inkStrong,
        2.0,
        [6, 4]
      );

      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();

      if (showMode === 'both' || showMode === 'fwd') {
        /* Shaded forward step interval */
        ctx.fillStyle = pal.cardinalSoft;
        ctx.fillRect(axes.toX(x0), rect.y, axes.toX(x0 + stepH) - axes.toX(x0), rect.h);
        drawClippedCurve(
          ctx,
          rect,
          [x0 - 0.12, x0 + stepH + 0.18],
          [u0 - dPlus * 0.12, uR + dPlus * 0.18],
          axes.toX,
          axes.toY,
          pal.cardinal,
          2.6,
          null
        );
        ctx.fillStyle = pal.cardinal;
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(axes.toX(x0 + stepH), axes.toY(uR), 5.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (showMode === 'both' || showMode === 'bwd') {
        ctx.fillStyle = pal.tealSoft;
        ctx.fillRect(axes.toX(x0 - stepH), rect.y, axes.toX(x0) - axes.toX(x0 - stepH), rect.h);
        drawClippedCurve(
          ctx,
          rect,
          [x0 - stepH - 0.18, x0 + 0.12],
          [uL - dMinus * 0.18, u0 + dMinus * 0.12],
          axes.toX,
          axes.toY,
          pal.teal,
          2.6,
          null
        );
        ctx.fillStyle = pal.teal;
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(axes.toX(x0 - stepH), axes.toY(uL), 5.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      /* Center anchor node x0 */
      ctx.fillStyle = pal.inkStrong;
      ctx.strokeStyle = pal.canvasBg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(axes.toX(x0), axes.toY(u0), 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const errF = Math.abs(dPlus - exactSlope);
      const errB = Math.abs(dMinus - exactSlope);
      const leadPred = 0.5 * stepH * Math.abs(d2u(x0));

      ui.setReadout([
        { key: "Exact u'", val: K.fmt(exactSlope, 3) },
        { key: '|D+ err|', val: K.fmt(errF, 4) },
        { key: '|D- err|', val: K.fmt(errB, 4) },
        { key: 'h|u"|/2', val: K.fmt(leadPred, 4) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     06 · Slide 06 Lab: Central Difference O(h²) + Log-Log Convergence Slope
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-central', function (mountEl, api) {
    let pal = api.getPalette();
    let stepH = 0.36;
    let fnKey = 'trig';
    const x0 = 0.90;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Comparison of forward O(h) vs central O(h squared) secant slope and log-log convergence'
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'trig', label: 'sin(1.6x) + 0.3x²' },
        { value: 'exp', label: '0.45 exp(1.1x)' }
      ],
      value: fnKey,
      onChange: function (v) { fnKey = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Step h',
      min: 0.04,
      max: 0.70,
      step: 0.02,
      value: stepH,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { stepH = v; draw(); }
    });

    function u(x) {
      return fnKey === 'trig'
        ? Math.sin(1.6 * x) + 0.3 * x * x
        : 0.45 * Math.exp(1.1 * x);
    }

    function du(x) {
      return fnKey === 'trig'
        ? 1.6 * Math.cos(1.6 * x) + 0.6 * x
        : 0.45 * 1.1 * Math.exp(1.1 * x);
    }

    function draw() {
      const parentW = (ui.stage && ui.stage.clientWidth) || 580;
      const stacked = parentW < 540;
      const { ctx, w, h } = K.fitCanvas(ui.canvas, stacked ? 470 : 330);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const gap = 18;
      const leftBox = stacked
        ? { x: 0, y: 0, w: w, h: Math.floor((h - gap) * 0.5) }
        : { x: 0, y: 0, w: Math.floor((w - gap) * 0.52), h: h };
      const rightBox = stacked
        ? { x: 0, y: leftBox.h + gap, w: w, h: h - leftBox.h - gap }
        : { x: leftBox.w + gap, y: 0, w: w - leftBox.w - gap, h: h };

      /* Left panel: Curve + Forward vs Central secant */
      const padL = 68;
      const padR = 14;
      const padB = 50;
      const lPlotW = Math.max(50, leftBox.w - padL - padR);
      const lLegend = [
        { label: 'Tangent', color: pal.inkStrong, dash: [5, 4], lw: 2 },
        { label: 'D+ O(h)', color: pal.amber, lw: 2.3 },
        { label: 'D0 O(h²)', color: pal.cardinal, lw: 2.6 }
      ];
      const padT = 14 + measureLegendHeight(ctx, lLegend, lPlotW) + 10;
      const lRect = {
        x: leftBox.x + padL,
        y: leftBox.y + padT,
        w: lPlotW,
        h: Math.max(60, leftBox.h - padT - padB)
      };

      drawLegendRow(ctx, lRect.x, leftBox.y + 16, lLegend, pal, lRect.w);

      const xMin = 0.05;
      const xMax = 1.75;
      const yMin = fnKey === 'trig' ? 0.0 : 0.2;
      const yMax = fnKey === 'trig' ? 1.9 : 3.2;

      const lAxes = K.drawAxesFrame(ctx, lRect, pal, {
        xMin: xMin,
        xMax: xMax,
        yMin: yMin,
        yMax: yMax,
        xLabel: 'x',
        yLabel: 'u(x)',
        yLabelOffset: 52,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      const M = 140;
      const xs = new Float64Array(M + 1);
      const ys = new Float64Array(M + 1);
      for (let i = 0; i <= M; i++) {
        xs[i] = xMin + (i / M) * (xMax - xMin);
        ys[i] = u(xs[i]);
      }
      drawClippedCurve(ctx, lRect, xs, ys, lAxes.toX, lAxes.toY, pal.blue, 2.3, null);

      const u0 = u(x0);
      const uL = u(x0 - stepH);
      const uR = u(x0 + stepH);
      const exSlope = du(x0);
      const dFwd = (uR - u0) / stepH;
      const dCen = (uR - uL) / (2 * stepH);

      drawClippedCurve(ctx, lRect, [x0 - 0.65, x0 + 0.65], [u0 - exSlope * 0.65, u0 + exSlope * 0.65], lAxes.toX, lAxes.toY, pal.inkStrong, 2.0, [5, 4]);
      drawClippedCurve(ctx, lRect, [x0 - 0.1, x0 + stepH + 0.15], [u0 - dFwd * 0.1, uR + dFwd * 0.15], lAxes.toX, lAxes.toY, pal.amber, 2.3, null);
      drawClippedCurve(ctx, lRect, [x0 - stepH - 0.1, x0 + stepH + 0.1], [uL - dCen * 0.1, uR + dCen * 0.1], lAxes.toX, lAxes.toY, pal.cardinal, 2.7, null);

      ctx.save();
      ctx.beginPath();
      ctx.rect(lRect.x, lRect.y, lRect.w, lRect.h);
      ctx.clip();
      const nodes = [
        { x: x0 - stepH, y: uL, c: pal.teal, r: 5 },
        { x: x0 + stepH, y: uR, c: pal.teal, r: 5 },
        { x: x0, y: u0, c: pal.cardinal, r: 5.8 }
      ];
      for (let i = 0; i < nodes.length; i++) {
        ctx.fillStyle = nodes[i].c;
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(lAxes.toX(nodes[i].x), lAxes.toY(nodes[i].y), nodes[i].r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      /* Right panel: Genuine Log-Log Error vs Step Size h */
      const nPts = 36;
      const logHs = [];
      const errFwdArr = [];
      const errCenArr = [];
      const logMin = -2.0;
      const logMax = -0.15;
      let activeIdx = 0;
      let bestDist = Infinity;
      const curLogH = Math.log10(stepH);

      for (let i = 0; i < nPts; i++) {
        const lh = logMin + (i / (nPts - 1)) * (logMax - logMin);
        const hv = Math.pow(10, lh);
        logHs.push(lh);
        const ef = Math.max(1e-12, Math.abs((u(x0 + hv) - u0) / hv - exSlope));
        const ec = Math.max(1e-12, Math.abs((u(x0 + hv) - u(x0 - hv)) / (2 * hv) - exSlope));
        errFwdArr.push(ef);
        errCenArr.push(ec);
        if (Math.abs(lh - curLogH) < bestDist) {
          bestDist = Math.abs(lh - curLogH);
          activeIdx = i;
        }
      }

      K.drawLogPlot(
        ctx,
        rightBox,
        [
          { xs: logHs, values: errFwdArr, label: 'D+ slope 1', color: pal.amber, lw: 2.3, activeIndex: activeIdx },
          { xs: logHs, values: errCenArr, label: 'D0 slope 2', color: pal.cardinal, lw: 2.6, activeIndex: activeIdx }
        ],
        pal,
        {
          title: 'Log-Log Error vs. h',
          xMin: -2.0,
          xMax: 0.0,
          xInt: true,
          xLabel: 'Step size h',
          yLabel: '|Error|',
          legendPos: 'top',
          xFormat: function (v) { return '1e' + Math.round(v); }
        }
      );

      const curErrF = Math.abs(dFwd - exSlope);
      const curErrC = Math.abs(dCen - exSlope);
      const ratio = curErrC > 1e-14 ? curErrF / curErrC : 0;

      ui.setReadout([
        { key: 'Step h', val: K.fmt(stepH, 2) },
        { key: 'Forward err', val: K.fmtSci(curErrF, 2) },
        { key: 'Central err', val: K.fmtSci(curErrC, 2) },
        { key: 'Accuracy gain', val: K.fmt(ratio, 1) + '×' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     07 · Slide 07 Lab: Second Derivative Stencil [1, -2, 1] / h²
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-second', function (mountEl, api) {
    let pal = api.getPalette();
    let x0 = 1.15;
    let stepH = 0.28;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Interactive three-point second derivative stencil probing local curvature'
    });

    K.addSlider(ui.toolbar, {
      label: 'Probe x0',
      min: 0.55,
      max: 2.65,
      step: 0.05,
      value: x0,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { x0 = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Step h',
      min: 0.05,
      max: 0.50,
      step: 0.01,
      value: stepH,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { stepH = v; draw(); }
    });

    function u(x) { return Math.cos(1.8 * x) + 0.25 * Math.sin(3.2 * x); }
    function d2u(x) { return -3.24 * Math.cos(1.8 * x) - 2.56 * Math.sin(3.2 * x); }

    function draw() {
      const { ctx, w, h } = K.fitCanvas(ui.canvas, 370);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const xMin = 0.0;
      const xMax = 3.2;
      const padL = 74;
      const padR = 22;
      const plotW = Math.max(60, w - padL - padR);
      const topLegend = [
        { label: 'u(x)', color: pal.blue, lw: 2.4 },
        { label: 'Chord', color: pal.teal, dash: [5, 3], lw: 2.0 },
        { label: 'Sag (h²/2)D²u', color: pal.cardinal, lw: 2.6 }
      ];
      const botLegend = [
        { label: "Exact u''(x)", color: pal.inkStrong, dash: [6, 4], lw: 2.0 },
        { label: '3-pt D²u(x)', color: pal.teal, lw: 2.4 }
      ];
      const topPadT = 14 + measureLegendHeight(ctx, topLegend, plotW) + 10;
      const midGap = 14 + measureLegendHeight(ctx, botLegend, plotW) + 10;
      const botPadB = 54;
      const availH = Math.max(150, h - topPadT - midGap - botPadB);
      const topH = Math.floor(availH * 0.54);
      const botH = availH - topH;

      const topRect = { x: padL, y: topPadT, w: plotW, h: topH };
      const botRect = { x: padL, y: topRect.y + topRect.h + midGap, w: plotW, h: botH };

      /* Top panel: Function u(x) + 3-point chord sag visualization */
      drawLegendRow(ctx, padL, 16, topLegend, pal, topRect.w);

      const tAxes = K.drawAxesFrame(ctx, topRect, pal, {
        xMin: xMin,
        xMax: xMax,
        yMin: -1.45,
        yMax: 1.45,
        yLabel: 'u(x)',
        yLabelOffset: 56,
        xFormat: function () { return ''; },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      const M = 180;
      const xs = new Float64Array(M + 1);
      const ys = new Float64Array(M + 1);
      const d2Ex = new Float64Array(M + 1);
      const d2Num = new Float64Array(M + 1);
      for (let i = 0; i <= M; i++) {
        const xv = xMin + (i / M) * (xMax - xMin);
        xs[i] = xv;
        ys[i] = u(xv);
        d2Ex[i] = d2u(xv);
        d2Num[i] = (u(xv - stepH) - 2 * u(xv) + u(xv + stepH)) / (stepH * stepH);
      }
      drawClippedCurve(ctx, topRect, xs, ys, tAxes.toX, tAxes.toY, pal.blue, 2.4, null);

      const uL = u(x0 - stepH);
      const uC = u(x0);
      const uR = u(x0 + stepH);
      const midAvg = 0.5 * (uL + uR);
      const estD2 = (uL - 2 * uC + uR) / (stepH * stepH);
      const exactD2 = d2u(x0);

      /* Draw chord & curvature sag arrow inside top frame */
      ctx.save();
      ctx.beginPath();
      ctx.rect(topRect.x, topRect.y, topRect.w, topRect.h);
      ctx.clip();

      const pxL = tAxes.toX(x0 - stepH);
      const pyL = tAxes.toY(uL);
      const pxC = tAxes.toX(x0);
      const pyC = tAxes.toY(uC);
      const pxR = tAxes.toX(x0 + stepH);
      const pyR = tAxes.toY(uR);
      const pyMid = tAxes.toY(midAvg);

      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(pxL, pyL);
      ctx.lineTo(pxR, pyR);
      ctx.stroke();
      ctx.setLineDash([]);

      if (Math.abs(pyMid - pyC) > 3) {
        K.drawArrow(ctx, pxC, pyC, pxC, pyMid, pal.cardinal, 2.6, 8);
      }

      const pts = [
        { x: pxL, y: pyL, c: pal.teal, r: 5 },
        { x: pxR, y: pyR, c: pal.teal, r: 5 },
        { x: pxC, y: pyMid, c: pal.amber, r: 4.2 },
        { x: pxC, y: pyC, c: pal.cardinal, r: 5.8 }
      ];
      for (let i = 0; i < pts.length; i++) {
        ctx.fillStyle = pts[i].c;
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, pts[i].r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      /* Bottom panel: Curvature u''(x) exact vs D²u(x) */
      drawLegendRow(ctx, padL, topRect.y + topRect.h + 16, botLegend, pal, botRect.w);

      const bAxes = K.drawAxesFrame(ctx, botRect, pal, {
        xMin: xMin,
        xMax: xMax,
        yMin: -6.2,
        yMax: 6.2,
        xLabel: 'x',
        yLabel: "u''(x)",
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return String(Math.round(v)); }
      });

      drawClippedCurve(ctx, botRect, xs, d2Ex, bAxes.toX, bAxes.toY, pal.inkStrong, 2.0, [6, 4]);
      drawClippedCurve(ctx, botRect, xs, d2Num, bAxes.toX, bAxes.toY, pal.teal, 2.4, null);

      ctx.save();
      ctx.beginPath();
      ctx.rect(botRect.x, botRect.y, botRect.w, botRect.h);
      ctx.clip();
      ctx.fillStyle = pal.cardinal;
      ctx.strokeStyle = pal.canvasBg;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(bAxes.toX(x0), bAxes.toY(estD2), 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const err = Math.abs(estD2 - exactD2);
      ui.setReadout([
        { key: 'Probe x0', val: K.fmt(x0, 2) },
        { key: "Exact u''", val: K.fmt(exactD2, 3) },
        { key: 'Stencil D²u', val: K.fmt(estD2, 3) },
        { key: 'Abs error', val: K.fmtSci(err, 2) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     08 · Slide 08 Lab: Truncation vs. Roundoff V-Curve (Real IEEE 754 Float64)
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-roundoff', function (mountEl, api) {
    let pal = api.getPalette();
    let stencilMode = 'all';
    let logHProbe = -5.4;
    const x0 = 1.0;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Genuine IEEE 754 double precision log-log V-curve comparing truncation and roundoff error'
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'all', label: 'Compare All' },
        { value: 'fwd', label: 'D+ (1st)' },
        { value: 'cen', label: 'D0 (2nd)' },
        { value: 'sec', label: 'D² (curv)' }
      ],
      value: stencilMode,
      onChange: function (v) { stencilMode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Probe log10(h)',
      min: -15.0,
      max: -1.0,
      step: 0.2,
      value: logHProbe,
      format: function (v) { return '1e' + K.fmt(v, 1); },
      onInput: function (v) { logHProbe = v; draw(); }
    });

    /* Precompute genuine IEEE 754 Float64 finite differences for sin(x) at x0 = 1 */
    const nPts = 71;
    const logHs = [];
    const errFwd = [];
    const errCen = [];
    const errSec = [];
    const f0 = Math.sin(x0);
    const exact1 = Math.cos(x0);
    const exact2 = -Math.sin(x0);

    for (let i = 0; i < nPts; i++) {
      const lh = -15.0 + (i / (nPts - 1)) * 14.0;
      const hv = Math.pow(10, lh);
      logHs.push(lh);

      const fp = Math.sin(x0 + hv);
      const fm = Math.sin(x0 - hv);
      const ef = Math.abs((fp - f0) / hv - exact1);
      const ec = Math.abs((fp - fm) / (2 * hv) - exact1);
      const es = Math.abs((fm - 2 * f0 + fp) / (hv * hv) - exact2);

      errFwd.push(Math.max(1e-16, ef));
      errCen.push(Math.max(1e-16, ec));
      errSec.push(Math.max(1e-16, Math.min(1e12, es)));
    }

    function findMin(arr) {
      let bestI = 0;
      let bestV = Infinity;
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] < bestV) {
          bestV = arr[i];
          bestI = i;
        }
      }
      return { idx: bestI, h: Math.pow(10, logHs[bestI]), err: bestV };
    }

    const minFwd = findMin(errFwd);
    const minCen = findMin(errCen);
    const minSec = findMin(errSec);

    function draw() {
      const { ctx, w, h } = K.fitCanvas(ui.canvas, 330);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      let probeIdx = Math.round(((logHProbe + 15.0) / 14.0) * (nPts - 1));
      probeIdx = K.clamp(probeIdx, 0, nPts - 1);

      const series = [];
      if (stencilMode === 'all' || stencilMode === 'fwd') {
        series.push({ xs: logHs, values: errFwd, label: 'Forward D+', color: pal.amber, lw: 2.3, activeIndex: probeIdx });
      }
      if (stencilMode === 'all' || stencilMode === 'cen') {
        series.push({ xs: logHs, values: errCen, label: 'Central D0', color: pal.cardinal, lw: 2.6, activeIndex: probeIdx });
      }
      if (stencilMode === 'all' || stencilMode === 'sec') {
        series.push({ xs: logHs, values: errSec, label: 'Second D²', color: pal.teal, lw: 2.3, activeIndex: probeIdx });
      }

      const plot = K.drawLogPlot(
        ctx,
        { x: 6, y: 6, w: w - 12, h: h - 12 },
        series,
        pal,
        {
          title: 'Measured Float64 Error for sin(x) at x = 1',
          xMin: -15,
          xMax: -1,
          yMinExp: -14,
          yMaxExp: 2,
          xInt: true,
          xLabel: 'Step size h',
          yLabel: 'Absolute Error',
          legendPos: 'top',
          xFormat: function (v) { return '1e' + Math.round(v); }
        }
      );

      /* Draw probe line and collision-free regime labels inside plot frame */
      const pr = plot.plotRect;
      ctx.save();
      ctx.beginPath();
      ctx.rect(pr.x, pr.y, pr.w, pr.h);
      ctx.clip();

      const px = plot.toX(logHs[probeIdx]);
      ctx.strokeStyle = K.withAlpha(pal.inkStrong, 0.45);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px, pr.y);
      ctx.lineTo(px, pr.y + pr.h);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Regime tags in bottom corners with halo and width guard */
      ctx.font = K.FONTS.sans;
      const leftTag = '← Roundoff';
      const rightTag = 'Truncation →';
      const lwTag = ctx.measureText(leftTag).width;
      const rwTag = ctx.measureText(rightTag).width;
      if (pr.w >= lwTag + rwTag + 36) {
        ctx.fillStyle = K.withAlpha(pal.canvasBg, 0.86);
        ctx.fillRect(pr.x + 6, pr.y + pr.h - 24, lwTag + 8, 18);
        ctx.fillRect(pr.x + pr.w - rwTag - 14, pr.y + pr.h - 24, rwTag + 8, 18);
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(leftTag, pr.x + 10, pr.y + pr.h - 7);
        ctx.textAlign = 'right';
        ctx.fillText(rightTag, pr.x + pr.w - 10, pr.y + pr.h - 7);
      }
      ctx.restore();

      const curH = Math.pow(10, logHs[probeIdx]);
      if (stencilMode === 'fwd') {
        ui.setReadout([
          { key: 'Current h', val: K.fmtSci(curH, 1) },
          { key: 'D+ error', val: K.fmtSci(errFwd[probeIdx], 2) },
          { key: 'Best h_opt', val: K.fmtSci(minFwd.h, 1) },
          { key: 'Min error', val: K.fmtSci(minFwd.err, 2) }
        ]);
      } else if (stencilMode === 'sec') {
        ui.setReadout([
          { key: 'Current h', val: K.fmtSci(curH, 1) },
          { key: 'D² error', val: K.fmtSci(errSec[probeIdx], 2) },
          { key: 'Best h_opt', val: K.fmtSci(minSec.h, 1) },
          { key: 'Min error', val: K.fmtSci(minSec.err, 2) }
        ]);
      } else {
        ui.setReadout([
          { key: 'Current h', val: K.fmtSci(curH, 1) },
          { key: 'D+ err', val: K.fmtSci(errFwd[probeIdx], 2) },
          { key: 'D0 err', val: K.fmtSci(errCen[probeIdx], 2) },
          { key: 'D0 h_opt', val: K.fmtSci(minCen.h, 1) }
        ]);
      }
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     09 · Slide 09 Lab: 1D Poisson Tridiagonal Matrix & Thomas Solver
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-poisson-1d', function (mountEl, api) {
    let pal = api.getPalette();
    let N = 8;
    let forcing = 'sine';

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Interactive 1D Poisson tridiagonal matrix heatmap and Thomas algorithm solver'
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'sine', label: 'π² sin(πx)' },
        { value: 'const', label: 'Constant 8' },
        { value: 'peak', label: 'Gaussian' }
      ],
      value: forcing,
      onChange: function (v) { forcing = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Interior nodes N',
      min: 4,
      max: 24,
      step: 1,
      value: N,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { N = Math.round(v); draw(); }
    });

    function evalF(x) {
      if (forcing === 'sine') return Math.PI * Math.PI * Math.sin(Math.PI * x);
      if (forcing === 'const') return 8.0;
      const d = x - 0.5;
      return 36.0 * Math.exp(-38.0 * d * d);
    }

    function solvePoisson(nInt) {
      const h = 1 / (nInt + 1);
      const invH2 = 1 / (h * h);
      const lower = new Float64Array(Math.max(0, nInt - 1));
      const diag = new Float64Array(nInt);
      const upper = new Float64Array(Math.max(0, nInt - 1));
      const rhs = new Float64Array(nInt);
      for (let i = 0; i < nInt; i++) {
        diag[i] = 2 * invH2;
        if (i < nInt - 1) {
          lower[i] = -invH2;
          upper[i] = -invH2;
        }
        rhs[i] = evalF((i + 1) * h);
      }
      const uInt = solveTridiagonal(lower, diag, upper, rhs);
      const xs = new Float64Array(nInt + 2);
      const us = new Float64Array(nInt + 2);
      xs[0] = 0;
      us[0] = 0;
      for (let i = 0; i < nInt; i++) {
        xs[i + 1] = (i + 1) * h;
        us[i + 1] = uInt[i];
      }
      xs[nInt + 1] = 1;
      us[nInt + 1] = 0;
      return { xs: xs, us: us, h: h };
    }

    function draw() {
      const parentW = (ui.stage && ui.stage.clientWidth) || 580;
      const stacked = parentW < 540;
      const { ctx, w, h } = K.fitCanvas(ui.canvas, stacked ? 470 : 330);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const gap = 16;
      const leftBox = stacked
        ? { x: 8, y: 6, w: w - 16, h: Math.floor((h - gap) * 0.48) }
        : { x: 8, y: 6, w: Math.floor((w - gap - 16) * 0.44), h: h - 12 };
      const rightBox = stacked
        ? { x: 8, y: leftBox.h + gap + 6, w: w - 16, h: h - leftBox.h - gap - 12 }
        : { x: leftBox.x + leftBox.w + gap, y: 6, w: w - leftBox.w - gap - 16, h: h - 12 };

      /* Left panel: Scaled tridiagonal matrix h² A */
      const M = [];
      for (let r = 0; r < N; r++) {
        const row = new Float64Array(N);
        row[r] = 2;
        if (r > 0) row[r - 1] = -1;
        if (r < N - 1) row[r + 1] = -1;
        M.push(row);
      }

      K.drawMatrixHeatmap(ctx, leftBox, M, pal, {
        title: 'h²A (' + N + '×' + N + ')',
        mode: 'diverging',
        maxAbs: 2.2,
        zeroBlank: true,
        digits: 0,
        showNumbers: N <= 8 && (leftBox.w - 10) / N >= 26
      });

      /* Right panel: Thomas solution vs Exact */
      const sol = solvePoisson(N);
      const refPeak = forcing === 'peak' ? solvePoisson(260) : null;
      function exactU(x) {
        if (forcing === 'sine') return Math.sin(Math.PI * x);
        if (forcing === 'const') return 4 * x * (1 - x);
        const pos = K.clamp(x, 0, 1) * (refPeak.xs.length - 1);
        const i0 = Math.min(refPeak.xs.length - 2, Math.floor(pos));
        return K.lerp(refPeak.us[i0], refPeak.us[i0 + 1], pos - i0);
      }

      const samples = 160;
      const exX = new Float64Array(samples + 1);
      const exU = new Float64Array(samples + 1);
      let maxY = 1.05;
      for (let i = 0; i <= samples; i++) {
        const xv = i / samples;
        exX[i] = xv;
        exU[i] = exactU(xv);
        if (exU[i] > maxY) maxY = exU[i] * 1.15;
      }

      let maxErr = 0;
      for (let i = 0; i < sol.xs.length; i++) {
        const e = Math.abs(sol.us[i] - exactU(sol.xs[i]));
        if (e > maxErr) maxErr = e;
      }

      const padL = 68;
      const padR = 14;
      const padB = 50;
      const rPlotW = Math.max(50, rightBox.w - padL - padR);
      const rLegend = [
        { label: 'Exact u(x)', color: pal.blue, dash: [6, 4], lw: 2.2 },
        { label: 'Thomas u_i', color: pal.cardinal, lw: 2.4, dot: true }
      ];
      const padT = 14 + measureLegendHeight(ctx, rLegend, rPlotW) + 10;
      const rRect = {
        x: rightBox.x + padL,
        y: rightBox.y + padT,
        w: rPlotW,
        h: Math.max(60, rightBox.h - padT - padB)
      };

      drawLegendRow(ctx, rRect.x, rightBox.y + 16, rLegend, pal, rRect.w);

      const axes = K.drawAxesFrame(ctx, rRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: 0,
        yMax: Math.ceil(maxY * 5) / 5,
        xLabel: 'x',
        yLabel: 'u(x)',
        yLabelOffset: 52,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      drawClippedCurve(ctx, rRect, exX, exU, axes.toX, axes.toY, pal.blue, 2.3, [6, 4]);
      drawClippedCurve(ctx, rRect, sol.xs, sol.us, axes.toX, axes.toY, pal.cardinal, 2.4, null);

      const dotR = N > 16 ? 3.5 : 4.8;
      for (let i = 0; i < sol.xs.length; i++) {
        ctx.fillStyle = (i === 0 || i === sol.xs.length - 1) ? pal.teal : pal.cardinal;
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(axes.toX(sol.xs[i]), axes.toY(sol.us[i]), dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const nnz = 3 * N - 2;
      ui.setReadout([
        { key: 'Matrix', val: N + '×' + N },
        { key: 'Nonzeros', val: String(nnz) },
        { key: 'Thomas flops', val: '~' + String(8 * N) },
        { key: 'Max error', val: K.fmtSci(maxErr, 2) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     10 · Slide 10 Lab: Dirichlet, Neumann Ghost-Node & Robin BCs
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-bcs', function (mountEl, api) {
    let pal = api.getPalette();
    let bcType = 'neumann';
    let gVal = 1.0;
    let N = 8;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Interactive boundary condition lab visualizing Dirichlet, Neumann ghost node, and Robin conditions'
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'dirichlet', label: 'Dirichlet' },
        { value: 'neumann', label: 'Neumann (ghost)' },
        { value: 'robin', label: 'Robin (ghost)' }
      ],
      value: bcType,
      onChange: function (v) { bcType = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Left BC g',
      min: -1.5,
      max: 2.5,
      step: 0.25,
      value: gVal,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { gVal = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Intervals N',
      min: 5,
      max: 18,
      step: 1,
      value: N,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { N = Math.round(v); draw(); }
    });

    /* PDE: -u''(x) = pi^2 sin(pi x) + 4 on [0, 1], right BC u(1) = 0 */
    function rhsF(x) {
      return Math.PI * Math.PI * Math.sin(Math.PI * x) + 4.0;
    }

    function exactU(x) {
      let c1;
      if (bcType === 'dirichlet') c1 = gVal;
      else if (bcType === 'neumann') c1 = Math.PI + 2.0 - gVal;
      else c1 = (gVal + 0.5 * Math.PI + 1.0) / 1.5;
      return Math.sin(Math.PI * x) + 2.0 * x * (1.0 - x) + c1 * (1.0 - x);
    }

    function solveWithBC() {
      const h = 1.0 / N;
      const invH2 = 1.0 / (h * h);
      const xs = new Float64Array(N + 1);
      const us = new Float64Array(N + 1);
      for (let i = 0; i <= N; i++) xs[i] = i * h;

      let uGhost = null;
      if (bcType === 'dirichlet') {
        const m = N - 1;
        const lower = new Float64Array(Math.max(0, m - 1));
        const diag = new Float64Array(m);
        const upper = new Float64Array(Math.max(0, m - 1));
        const rhs = new Float64Array(m);
        for (let i = 0; i < m; i++) {
          diag[i] = 2 * invH2;
          if (i < m - 1) { lower[i] = -invH2; upper[i] = -invH2; }
          rhs[i] = rhsF((i + 1) * h);
        }
        rhs[0] += gVal * invH2;
        const uInt = solveTridiagonal(lower, diag, upper, rhs);
        us[0] = gVal;
        for (let i = 0; i < m; i++) us[i + 1] = uInt[i];
        us[N] = 0;
      } else {
        /* Unknowns are u_0, u_1, ..., u_{N-1} (u_N = 0) */
        const m = N;
        const lower = new Float64Array(Math.max(0, m - 1));
        const diag = new Float64Array(m);
        const upper = new Float64Array(Math.max(0, m - 1));
        const rhs = new Float64Array(m);

        if (bcType === 'neumann') {
          diag[0] = 2 * invH2;
          upper[0] = -2 * invH2;
          rhs[0] = rhsF(0) - (2 * gVal) / h;
        } else {
          /* Robin: u(0) - 0.5 u'(0) = g */
          diag[0] = (2 + 4 * h) * invH2;
          upper[0] = -2 * invH2;
          rhs[0] = rhsF(0) + (4 * gVal) / h;
        }

        for (let i = 1; i < m; i++) {
          lower[i - 1] = -invH2;
          diag[i] = 2 * invH2;
          if (i < m - 1) upper[i] = -invH2;
          rhs[i] = rhsF(i * h);
        }

        const uSol = solveTridiagonal(lower, diag, upper, rhs);
        for (let i = 0; i < m; i++) us[i] = uSol[i];
        us[N] = 0;

        if (bcType === 'neumann') {
          uGhost = us[1] - 2 * h * gVal;
        } else {
          uGhost = us[1] - 4 * h * (us[0] - gVal);
        }
      }

      return { xs: xs, us: us, h: h, uGhost: uGhost };
    }

    function draw() {
      const { ctx, w, h } = K.fitCanvas(ui.canvas, 330);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const sol = solveWithBC();
      const samples = 160;
      const exX = new Float64Array(samples + 1);
      const exU = new Float64Array(samples + 1);
      let yMin = 0;
      let yMax = 2.0;

      for (let i = 0; i <= samples; i++) {
        const xv = i / samples;
        exX[i] = xv;
        exU[i] = exactU(xv);
        if (exU[i] < yMin) yMin = exU[i];
        if (exU[i] > yMax) yMax = exU[i];
      }
      if (sol.uGhost !== null) {
        if (sol.uGhost < yMin) yMin = sol.uGhost;
        if (sol.uGhost > yMax) yMax = sol.uGhost;
      }
      const padY = Math.max(0.4, (yMax - yMin) * 0.14);
      yMin = Math.floor((yMin - padY) * 2) / 2;
      yMax = Math.ceil((yMax + padY) * 2) / 2;

      let maxErr = 0;
      for (let i = 0; i <= N; i++) {
        const e = Math.abs(sol.us[i] - exactU(sol.xs[i]));
        if (e > maxErr) maxErr = e;
      }

      const xMin = -Math.max(0.22, sol.h * 1.25);
      const xMax = 1.05;
      const padL = 74;
      const padR = 22;
      const padB = 54;
      const plotW = Math.max(60, w - padL - padR);

      const legendItems = [
        { label: 'Exact u(x)', color: pal.blue, dash: [6, 4], lw: 2.2 },
        { label: 'FDM nodes', color: pal.cardinal, lw: 2.4, dot: true }
      ];
      if (sol.uGhost !== null) legendItems.push({ label: 'Ghost node u(-1)', color: pal.amber, dash: [4, 3], lw: 2.2, dot: true });
      const padT = 14 + measureLegendHeight(ctx, legendItems, plotW) + 10;
      const rect = { x: padL, y: padT, w: plotW, h: Math.max(80, h - padT - padB) };
      drawLegendRow(ctx, padL, 16, legendItems, pal, rect.w);

      const axes = K.drawAxesFrame(ctx, rect, pal, {
        xMin: xMin,
        xMax: xMax,
        yMin: yMin,
        yMax: yMax,
        xLabel: 'x (exterior ghost zone x < 0)',
        yLabel: 'u(x)',
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      /* Shade exterior ghost region x < 0 */
      const x0Px = axes.toX(0);
      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();

      ctx.fillStyle = K.withAlpha(pal.amber, pal.theme === 'dark' ? 0.11 : 0.08);
      ctx.fillRect(rect.x, rect.y, Math.max(0, x0Px - rect.x), rect.h);

      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x0Px, rect.y);
      ctx.lineTo(x0Px, rect.y + rect.h);
      ctx.stroke();
      ctx.setLineDash([]);

      const wallLbl = 'Wall x = 0';
      ctx.font = K.FONTS.sans;
      const wallLblW = ctx.measureText(wallLbl).width;
      const wallNearTop = axes.toY(sol.us[0]) < rect.y + rect.h * 0.45;
      const wallLblY = wallNearTop ? rect.y + rect.h - 24 : rect.y + 8;
      ctx.fillStyle = K.withAlpha(pal.canvasBg, 0.86);
      ctx.fillRect(x0Px + 5, wallLblY - 1, wallLblW + 8, 18);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(wallLbl, x0Px + 9, wallLblY);
      ctx.restore();

      drawClippedCurve(ctx, rect, exX, exU, axes.toX, axes.toY, pal.blue, 2.4, [6, 4]);
      drawClippedCurve(ctx, rect, sol.xs, sol.us, axes.toX, axes.toY, pal.cardinal, 2.4, null);

      /* Ghost segment and node */
      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();
      if (sol.uGhost !== null) {
        const gPx = axes.toX(-sol.h);
        const gPy = axes.toY(sol.uGhost);
        const n0Px = axes.toX(0);
        const n0Py = axes.toY(sol.us[0]);
        const n1Px = axes.toX(sol.h);
        const n1Py = axes.toY(sol.us[1]);

        /* Dashed ghost-to-wall-to-u1 link & centered slope chord */
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 2.1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(gPx, gPy);
        ctx.lineTo(n0Px, n0Py);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(gPx, gPy);
        ctx.lineTo(n1Px, n1Py);
        ctx.stroke();

        ctx.fillStyle = pal.canvasBg;
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(gPx, gPy, 6.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const rNode = N > 14 ? 3.8 : 4.8;
      for (let i = 0; i <= N; i++) {
        ctx.fillStyle = (i === 0 || i === N) ? pal.teal : pal.cardinal;
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(axes.toX(sol.xs[i]), axes.toY(sol.us[i]), rNode, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      const bcLabel = bcType === 'dirichlet' ? 'Dirichlet' : (bcType === 'neumann' ? 'Neumann' : 'Robin');
      ui.setReadout([
        { key: 'Left BC', val: bcLabel },
        { key: 'u(0)', val: K.fmt(sol.us[0], 3) },
        { key: 'Ghost u(-1)', val: sol.uGhost !== null ? K.fmt(sol.uGhost, 3) : 'None' },
        { key: 'Max err', val: K.fmtSci(maxErr, 2) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     11 · Slide 11 Lab: 2D Five-Point Laplacian & Gauss-Seidel / SOR Solver
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-laplacian-2d', function (mountEl, api) {
    let pal = api.getPalette();
    let method = 'sor';
    let omega = 1.65;
    let running = false;
    const M = 17; /* 17x17 total grid, 15x15 interior */
    const hGrid = 1.0 / (M - 1);

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Interactive 2D five-point Laplacian Poisson solver with Jacobi, Gauss-Seidel, and SOR'
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'jacobi', label: 'Jacobi' },
        { value: 'gs', label: 'Gauss-Seidel' },
        { value: 'sor', label: 'SOR' }
      ],
      value: method,
      onChange: function (v) {
        method = v;
        resetField(12);
        draw();
      }
    });

    const omegaSlider = K.addSlider(ui.toolbar, {
      label: 'SOR ω',
      min: 1.0,
      max: 1.9,
      step: 0.05,
      value: omega,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) {
        omega = v;
        if (method === 'sor') {
          resetField(12);
          draw();
        }
      }
    });

    const playBtn = K.addButton(ui.toolbar, 'Run', function () {
      running = !running;
      playBtn.setLabel(running ? 'Pause' : 'Run');
      playBtn.setActive(running);
    }, { primary: true });

    K.addButton(ui.toolbar, 'Step ×5', function () {
      for (let k = 0; k < 5; k++) sweepOnce();
      draw();
    });

    K.addButton(ui.toolbar, 'Reset', function () {
      running = false;
      playBtn.setLabel('Run');
      playBtn.setActive(false);
      resetField(1);
      draw();
    });

    let U = new Float64Array(M * M);
    let Unext = new Float64Array(M * M);
    const F = new Float64Array(M * M);
    let sweeps = 0;
    let resHist = [];
    let stencilR = 8;
    let stencilC = 8;

    for (let r = 0; r < M; r++) {
      const y = r * hGrid;
      for (let c = 0; c < M; c++) {
        const x = c * hGrid;
        const dx = x - 0.72;
        const dy = y - 0.30;
        F[r * M + c] = 2 * Math.PI * Math.PI * Math.sin(Math.PI * x) * Math.sin(Math.PI * y) +
          48.0 * Math.exp(-36.0 * (dx * dx + dy * dy));
      }
    }

    function computeResidual() {
      let maxR = 0;
      const invH2 = 1.0 / (hGrid * hGrid);
      for (let r = 1; r < M - 1; r++) {
        for (let c = 1; c < M - 1; c++) {
          const idx = r * M + c;
          const lap = (4 * U[idx] - U[idx - 1] - U[idx + 1] - U[idx - M] - U[idx + M]) * invH2;
          const res = Math.abs(F[idx] - lap);
          if (res > maxR) maxR = res;
        }
      }
      return Math.max(1e-12, maxR);
    }

    function sweepOnce() {
      const h2 = hGrid * hGrid;
      if (method === 'jacobi') {
        Unext.fill(0);
        for (let r = 1; r < M - 1; r++) {
          for (let c = 1; c < M - 1; c++) {
            const idx = r * M + c;
            Unext[idx] = 0.25 * (U[idx - 1] + U[idx + 1] + U[idx - M] + U[idx + M] + h2 * F[idx]);
          }
        }
        const tmp = U;
        U = Unext;
        Unext = tmp;
      } else {
        const wFactor = method === 'sor' ? omega : 1.0;
        for (let r = 1; r < M - 1; r++) {
          for (let c = 1; c < M - 1; c++) {
            const idx = r * M + c;
            const gs = 0.25 * (U[idx - 1] + U[idx + 1] + U[idx - M] + U[idx + M] + h2 * F[idx]);
            U[idx] = (1 - wFactor) * U[idx] + wFactor * gs;
          }
        }
      }
      sweeps += 1;
      stencilR = 2 + ((sweeps * 3) % (M - 4));
      stencilC = 2 + ((sweeps * 5) % (M - 4));
      resHist.push(computeResidual());
      if (resHist.length > 160) resHist.shift();
    }

    function resetField(initialSweeps) {
      U.fill(0);
      sweeps = 0;
      resHist = [computeResidual()];
      const count = initialSweeps || 0;
      for (let k = 0; k < count; k++) sweepOnce();
    }

    resetField(14);

    let accum = 0;
    api.registerAnimationLoop(function (dt) {
      if (!running) return;
      accum += dt;
      if (accum >= 0.08) {
        accum = 0;
        sweepOnce();
        if (resHist[resHist.length - 1] < 1e-6 || sweeps >= 240) {
          running = false;
          playBtn.setLabel('Run');
          playBtn.setActive(false);
        }
        draw();
      }
    });

    function draw() {
      const parentW = (ui.stage && ui.stage.clientWidth) || 580;
      const stacked = parentW < 540;
      const { ctx, w, h } = K.fitCanvas(ui.canvas, stacked ? 480 : 340);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      omegaSlider.setDisabled(method !== 'sor');

      const gap = 14;
      const leftBox = stacked
        ? { x: 8, y: 6, w: w - 16, h: Math.floor((h - gap) * 0.54) }
        : { x: 8, y: 6, w: Math.floor((w - gap - 16) * 0.54), h: h - 12 };
      const rightBox = stacked
        ? { x: 8, y: leftBox.h + gap + 6, w: w - 16, h: h - leftBox.h - gap - 12 }
        : { x: leftBox.x + leftBox.w + gap, y: 6, w: w - leftBox.w - gap - 16, h: h - 12 };

      /* Left panel: 2D heatmap + active 5-point cross stencil */
      const hm = K.drawMatrixHeatmap(ctx, leftBox, U, pal, {
        rows: M,
        cols: M,
        mode: 'magnitude',
        maxAbs: 1.45,
        showNumbers: false,
        title: 'u(x,y) & 5-pt Stencil'
      });

      if (hm) {
        const cr = hm.cellRect(stencilR, stencilC);
        const cx = cr.x + cr.w * 0.5;
        const cy = cr.y + cr.h * 0.5;
        const dx = hm.cellW;
        const dy = hm.cellH;

        ctx.save();
        ctx.strokeStyle = pal.white;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - dx, cy);
        ctx.lineTo(cx + dx, cy);
        ctx.moveTo(cx, cy - dy);
        ctx.lineTo(cx, cy + dy);
        ctx.stroke();

        ctx.strokeStyle = pal.inkStrong;
        ctx.lineWidth = 1.6;
        const arms = [
          [cx - dx, cy],
          [cx + dx, cy],
          [cx, cy - dy],
          [cx, cy + dy]
        ];
        for (let i = 0; i < arms.length; i++) {
          ctx.fillStyle = pal.teal;
          ctx.beginPath();
          ctx.arc(arms[i][0], arms[i][1], Math.max(4, dx * 0.28), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = pal.cardinal;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(4.8, dx * 0.34), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      /* Right panel: Semi-log residual convergence */
      const startIter = Math.max(0, sweeps - resHist.length + 1);
      const iters = [];
      for (let i = 0; i < resHist.length; i++) iters.push(startIter + i);

      K.drawLogPlot(
        ctx,
        rightBox,
        [
          {
            xs: iters,
            values: resHist,
            label: method === 'jacobi' ? 'Jacobi' : (method === 'gs' ? 'Gauss-Seidel' : 'SOR (ω=' + K.fmt(omega, 2) + ')'),
            color: method === 'sor' ? pal.teal : (method === 'gs' ? pal.blue : pal.amber),
            lw: 2.5,
            activeIndex: resHist.length - 1
          }
        ],
        pal,
        {
          title: 'Residual History',
          xMin: Math.max(0, startIter),
          xMax: Math.max(25, sweeps + 2),
          yMinExp: -6,
          yMaxExp: 2,
          tol: 1e-4,
          tolLabel: 'tol 1e-4',
          xLabel: 'Sweep k',
          yLabel: '||r||_inf',
          legendPos: 'top'
        }
      );

      const curRes = resHist[resHist.length - 1];
      ui.setReadout([
        { key: 'Method', val: method === 'jacobi' ? 'Jacobi' : (method === 'gs' ? 'Gauss-Seidel' : 'SOR') },
        { key: 'Sweep k', val: String(sweeps) },
        { key: 'Residual', val: K.fmtSci(curRes, 2) },
        { key: 'ω', val: method === 'sor' ? K.fmt(omega, 2) : '1.00' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     12 · Slide 12 Lab: Higher-Order Stencils (2nd-Order 3-pt vs 4th-Order 5-pt)
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-high-order', function (mountEl, api) {
    let pal = api.getPalette();
    let freqM = 3;
    let N = 20;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Comparison of 2nd-order 3-point and 4th-order 5-point curvature stencils on an oscillatory wave'
    });

    K.addSlider(ui.toolbar, {
      label: 'Wave cycles m',
      min: 1,
      max: 5,
      step: 1,
      value: freqM,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { freqM = Math.round(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Grid nodes N',
      min: 12,
      max: 48,
      step: 2,
      value: N,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { N = Math.round(v); draw(); }
    });

    function evalCurvErrors(nNodes, m) {
      const k = 2 * Math.PI * m;
      const h = 1.0 / nNodes;
      const uArr = new Float64Array(nNodes);
      for (let i = 0; i < nNodes; i++) uArr[i] = Math.sin(k * i * h);

      let maxErr2 = 0;
      let maxErr4 = 0;
      const d2 = new Float64Array(nNodes + 1);
      const d4 = new Float64Array(nNodes + 1);
      const scale = k * k;

      for (let i = 0; i < nNodes; i++) {
        const im2 = (i - 2 + nNodes) % nNodes;
        const im1 = (i - 1 + nNodes) % nNodes;
        const ip1 = (i + 1) % nNodes;
        const ip2 = (i + 2) % nNodes;

        const v2 = (uArr[im1] - 2 * uArr[i] + uArr[ip1]) / (h * h);
        const v4 = (-uArr[im2] + 16 * uArr[im1] - 30 * uArr[i] + 16 * uArr[ip1] - uArr[ip2]) / (12 * h * h);
        const ex = -scale * uArr[i];

        d2[i] = v2 / scale;
        d4[i] = v4 / scale;
        const e2 = Math.abs(v2 - ex) / scale;
        const e4 = Math.abs(v4 - ex) / scale;
        if (e2 > maxErr2) maxErr2 = e2;
        if (e4 > maxErr4) maxErr4 = e4;
      }
      d2[nNodes] = d2[0];
      d4[nNodes] = d4[0];
      return { d2: d2, d4: d4, err2: Math.max(1e-14, maxErr2), err4: Math.max(1e-14, maxErr4) };
    }

    function draw() {
      const parentW = (ui.stage && ui.stage.clientWidth) || 580;
      const stacked = parentW < 540;
      const { ctx, w, h } = K.fitCanvas(ui.canvas, stacked ? 470 : 330);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const gap = 16;
      const leftBox = stacked
        ? { x: 0, y: 0, w: w, h: Math.floor((h - gap) * 0.5) }
        : { x: 0, y: 0, w: Math.floor((w - gap) * 0.54), h: h };
      const rightBox = stacked
        ? { x: 0, y: leftBox.h + gap, w: w, h: h - leftBox.h - gap }
        : { x: leftBox.w + gap, y: 0, w: w - leftBox.w - gap, h: h };

      /* Left panel: Normalized u''(x) / k² comparison */
      const padL = 74;
      const padR = 14;
      const padB = 50;
      const lPlotW = Math.max(50, leftBox.w - padL - padR);
      const lLegend = [
        { label: 'Exact', color: pal.inkStrong, dash: [5, 4], lw: 2 },
        { label: '3-pt O(h²)', color: pal.amber, lw: 2.3 },
        { label: '5-pt O(h⁴)', color: pal.teal, lw: 2.5 }
      ];
      const padT = 14 + measureLegendHeight(ctx, lLegend, lPlotW) + 10;
      const lRect = {
        x: leftBox.x + padL,
        y: leftBox.y + padT,
        w: lPlotW,
        h: Math.max(60, leftBox.h - padT - padB)
      };

      drawLegendRow(ctx, lRect.x, leftBox.y + 16, lLegend, pal, lRect.w);

      const axes = K.drawAxesFrame(ctx, lRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: -1.25,
        yMax: 1.25,
        xLabel: 'x',
        yLabel: "u'' / k²",
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      const M = 220;
      const exX = new Float64Array(M + 1);
      const exY = new Float64Array(M + 1);
      for (let i = 0; i <= M; i++) {
        exX[i] = i / M;
        exY[i] = -Math.sin(2 * Math.PI * freqM * exX[i]);
      }

      const cur = evalCurvErrors(N, freqM);
      const gX = new Float64Array(N + 1);
      for (let i = 0; i <= N; i++) gX[i] = i / N;

      drawClippedCurve(ctx, lRect, exX, exY, axes.toX, axes.toY, pal.inkStrong, 2.0, [5, 4]);
      drawClippedCurve(ctx, lRect, gX, cur.d2, axes.toX, axes.toY, pal.amber, 2.3, null);
      drawClippedCurve(ctx, lRect, gX, cur.d4, axes.toX, axes.toY, pal.teal, 2.5, null);

      /* Right panel: Log-log error vs N showing O(h²) vs O(h⁴) */
      const nList = [10, 12, 16, 20, 24, 30, 36, 48, 64];
      const logN = [];
      const err2Arr = [];
      const err4Arr = [];
      let activeIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < nList.length; i++) {
        const nv = nList[i];
        logN.push(Math.log10(nv));
        const res = evalCurvErrors(nv, freqM);
        err2Arr.push(res.err2);
        err4Arr.push(res.err4);
        if (Math.abs(nv - N) < bestDist) {
          bestDist = Math.abs(nv - N);
          activeIdx = i;
        }
      }

      K.drawLogPlot(
        ctx,
        rightBox,
        [
          { xs: logN, values: err2Arr, label: '3-pt O(h²)', color: pal.amber, lw: 2.3, marker: true, activeIndex: activeIdx },
          { xs: logN, values: err4Arr, label: '5-pt O(h⁴)', color: pal.teal, lw: 2.5, marker: true, activeIndex: activeIdx }
        ],
        pal,
        {
          title: 'Relative Error vs. Grid N',
          xMin: 0.95,
          xMax: 1.85,
          xInt: false,
          xLabel: 'Grid nodes N',
          yLabel: 'Rel. Error',
          legendPos: 'top',
          xFormat: function (v) { return String(Math.round(Math.pow(10, v))); }
        }
      );

      const ppw = N / freqM;
      const gain = cur.err2 / Math.max(1e-14, cur.err4);
      ui.setReadout([
        { key: 'Pts/wave', val: K.fmt(ppw, 1) },
        { key: '3-pt err', val: K.fmtSci(cur.err2, 2) },
        { key: '5-pt err', val: K.fmtSci(cur.err4, 2) },
        { key: '5-pt gain', val: K.fmt(gain, 1) + '×' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     13 · Slide 13 Lab: Explicit FTCS Heat Flow (Crossing r = 0.5 Limit)
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-ftcs', function (mountEl, api) {
    let pal = api.getPalette();
    const N = 32;
    const dx = 1.0 / N;
    const alpha = 0.01;
    let rParam = 0.42;
    let playing = true;
    let blownUp = false;
    let stepN = 0;
    let timeT = 0;
    let U = new Float64Array(N + 1);
    let Unext = new Float64Array(N + 1);

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Live animated FTCS heat diffusion solver showing stability limit at r = 0.5'
    });

    K.addSlider(ui.toolbar, {
      label: 'r = αΔt/Δx²',
      min: 0.10,
      max: 0.62,
      step: 0.02,
      value: rParam,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) {
        rParam = v;
        if (blownUp) {
          resetSim();
          playing = true;
          playBtn.setLabel('Pause');
          playBtn.setActive(true);
        }
        draw();
      }
    });

    const playBtn = K.addButton(ui.toolbar, 'Pause', function () {
      if (blownUp) resetSim();
      playing = !playing;
      playBtn.setLabel(playing ? 'Pause' : 'Play');
      playBtn.setActive(playing);
    }, { primary: true, active: true });

    K.addButton(ui.toolbar, 'Step', function () {
      if (blownUp) resetSim();
      stepFTCS();
      draw();
    });

    K.addButton(ui.toolbar, 'Reset', function () {
      resetSim();
      draw();
    });

    function resetSim() {
      stepN = 0;
      timeT = 0;
      blownUp = false;
      for (let i = 0; i <= N; i++) {
        const x = i * dx;
        if (i === 0 || i === N) {
          U[i] = 0;
        } else {
          const sawtooth = (i % 2 === 0 ? 1 : -1) * 0.018 * Math.sin(Math.PI * x);
          U[i] = Math.sin(Math.PI * x) + 0.35 * Math.sin(3 * Math.PI * x) + sawtooth;
        }
      }
    }

    function stepFTCS() {
      const dt = (rParam * dx * dx) / alpha;
      Unext[0] = 0;
      Unext[N] = 0;
      let maxAbs = 0;
      for (let i = 1; i < N; i++) {
        const v = U[i] + rParam * (U[i - 1] - 2 * U[i] + U[i + 1]);
        Unext[i] = Number.isFinite(v) ? K.clamp(v, -8, 8) : 8;
        if (Math.abs(Unext[i]) > maxAbs) maxAbs = Math.abs(Unext[i]);
      }
      const tmp = U;
      U = Unext;
      Unext = tmp;
      stepN += 1;
      timeT += dt;
      if (maxAbs > 3.2) {
        blownUp = true;
        playing = false;
        playBtn.setLabel('Play');
        playBtn.setActive(false);
      }
    }

    resetSim();

    let accum = 0;
    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      accum += dt;
      if (accum >= 0.09) {
        accum = 0;
        stepFTCS();
        if (timeT > 12.0 && !blownUp) resetSim();
        draw();
      }
    });

    function draw() {
      const { ctx, w, h } = K.fitCanvas(ui.canvas, 330);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const padL = 74;
      const padR = 24;
      const padB = 54;
      const plotW = Math.max(60, w - padL - padR);

      const unstable = rParam > 0.5001;
      const legendItems = [
        { label: 'Exact heat u(x,t)', color: pal.teal, dash: [6, 4], lw: 2.2 },
        { label: unstable ? 'FTCS (r > 0.5 unstable)' : 'FTCS (r ≤ 0.5 stable)', color: unstable ? pal.cardinal : pal.blue, lw: 2.5, dot: true }
      ];
      const padT = 14 + measureLegendHeight(ctx, legendItems, plotW) + 10;
      const rect = { x: padL, y: padT, w: plotW, h: Math.max(80, h - padT - padB) };
      drawLegendRow(ctx, padL, 16, legendItems, pal, rect.w);

      const axes = K.drawAxesFrame(ctx, rect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: -1.4,
        yMax: 1.8,
        xLabel: 'Position x',
        yLabel: 'u(x, t)',
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      const M = 140;
      const exX = new Float64Array(M + 1);
      const exU = new Float64Array(M + 1);
      const d1 = Math.exp(-alpha * Math.PI * Math.PI * timeT);
      const d3 = Math.exp(-alpha * 9 * Math.PI * Math.PI * timeT);
      for (let i = 0; i <= M; i++) {
        const xv = i / M;
        exX[i] = xv;
        exU[i] = d1 * Math.sin(Math.PI * xv) + 0.35 * d3 * Math.sin(3 * Math.PI * xv);
      }

      const gX = new Float64Array(N + 1);
      let maxAbs = 0;
      for (let i = 0; i <= N; i++) {
        gX[i] = i * dx;
        if (Math.abs(U[i]) > maxAbs) maxAbs = Math.abs(U[i]);
      }

      /* Subtle zero baseline */
      ctx.save();
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      const y0 = axes.toY(0);
      ctx.beginPath();
      ctx.moveTo(rect.x, y0);
      ctx.lineTo(rect.x + rect.w, y0);
      ctx.stroke();
      ctx.restore();

      drawClippedCurve(ctx, rect, exX, exU, axes.toX, axes.toY, pal.teal, 2.3, [6, 4]);
      drawClippedCurve(ctx, rect, gX, U, axes.toX, axes.toY, unstable ? pal.cardinal : pal.blue, 2.5, null);

      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();
      const cDot = unstable ? pal.cardinal : pal.blue;
      for (let i = 0; i <= N; i++) {
        ctx.fillStyle = cDot;
        ctx.beginPath();
        ctx.arc(axes.toX(gX[i]), axes.toY(U[i]), 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const stateText = blownUp ? 'Blowup!' : (unstable ? 'Unstable (r > 0.5)' : 'Stable (r ≤ 0.5)');
      ui.setReadout([
        { key: 'r', val: K.fmt(rParam, 2) },
        { key: 'Step n', val: String(stepN) },
        { key: 'Max |u|', val: K.fmt(maxAbs, 2) },
        { key: 'Regime', val: stateText }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     14 · Slide 14 Lab: Von Neumann Stability Amplification |G(θ)| & Complex Locus
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-von-neumann', function (mountEl, api) {
    let pal = api.getPalette();
    let scheme = 'ftcs';
    let param = 0.55;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Interactive von Neumann amplification factor |G| and complex unit circle stability diagram'
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'ftcs', label: 'Heat FTCS' },
        { value: 'be', label: 'Heat BE' },
        { value: 'cn', label: 'Heat CN' },
        { value: 'upwind', label: 'Adv Upwind' },
        { value: 'lw', label: 'Adv LW' }
      ],
      value: scheme,
      onChange: function (v) {
        scheme = v;
        if ((v === 'upwind' || v === 'lw') && param < 0.7) {
          param = 1.05;
          pSlider.setValue(param, true);
        } else if (v === 'ftcs' && param > 0.8) {
          param = 0.55;
          pSlider.setValue(param, true);
        }
        draw();
      }
    });

    const pSlider = K.addSlider(ui.toolbar, {
      label: 'Param r or ν',
      min: 0.10,
      max: 1.25,
      step: 0.05,
      value: param,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { param = v; draw(); }
    });

    function evalG(theta) {
      const s = Math.sin(0.5 * theta);
      const s2 = s * s;
      if (scheme === 'ftcs') {
        return { re: 1 - 4 * param * s2, im: 0 };
      }
      if (scheme === 'be') {
        return { re: 1 / (1 + 4 * param * s2), im: 0 };
      }
      if (scheme === 'cn') {
        return { re: (1 - 2 * param * s2) / (1 + 2 * param * s2), im: 0 };
      }
      if (scheme === 'upwind') {
        return { re: 1 - param * (1 - Math.cos(theta)), im: -param * Math.sin(theta) };
      }
      /* Lax-Wendroff */
      return { re: 1 - param * param * (1 - Math.cos(theta)), im: -param * Math.sin(theta) };
    }

    function draw() {
      const parentW = (ui.stage && ui.stage.clientWidth) || 580;
      const stacked = parentW < 540;
      const { ctx, w, h } = K.fitCanvas(ui.canvas, stacked ? 470 : 330);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const gap = 16;
      const leftBox = stacked
        ? { x: 0, y: 0, w: w, h: Math.floor((h - gap) * 0.5) }
        : { x: 0, y: 0, w: Math.floor((w - gap) * 0.56), h: h };
      const rightBox = stacked
        ? { x: 0, y: leftBox.h + gap, w: w, h: h - leftBox.h - gap }
        : { x: leftBox.w + gap, y: 0, w: w - leftBox.w - gap, h: h };

      const M = 180;
      const thetas = new Float64Array(M + 1);
      const mags = new Float64Array(M + 1);
      const res = new Float64Array(M + 1);
      const ims = new Float64Array(M + 1);
      let maxMag = 0;
      for (let i = 0; i <= M; i++) {
        const th = (i / M) * Math.PI;
        const g = evalG(th);
        const mag = Math.hypot(g.re, g.im);
        thetas[i] = th;
        mags[i] = mag;
        res[i] = g.re;
        ims[i] = g.im;
        if (mag > maxMag) maxMag = mag;
      }
      const stable = maxMag <= 1.0005;

      /* Left panel: |G(theta)| vs theta */
      const padL = 68;
      const padR = 14;
      const padB = 52;
      const lPlotW = Math.max(50, leftBox.w - padL - padR);
      const lLegend = [
        { label: '|G(θ)|', color: stable ? pal.teal : pal.cardinal, lw: 2.6 },
        { label: 'Limit |G| = 1', color: pal.inkStrong, dash: [6, 4], lw: 1.8 }
      ];
      const padT = 14 + measureLegendHeight(ctx, lLegend, lPlotW) + 10;
      const lRect = {
        x: leftBox.x + padL,
        y: leftBox.y + padT,
        w: lPlotW,
        h: Math.max(60, leftBox.h - padT - padB)
      };

      drawLegendRow(ctx, lRect.x, leftBox.y + 16, lLegend, pal, lRect.w);

      const yMax = Math.max(1.5, Math.min(4.2, Math.ceil((maxMag + 0.2) * 2) / 2));
      const axes = K.drawAxesFrame(ctx, lRect, pal, {
        xMin: 0,
        xMax: Math.PI,
        yMin: 0,
        yMax: yMax,
        xTicks: [0, Math.PI * 0.5, Math.PI],
        xFormat: function (v) {
          if (Math.abs(v) < 0.05) return '0';
          if (Math.abs(v - Math.PI * 0.5) < 0.05) return 'π/2';
          return 'π';
        },
        yFormat: function (v) { return K.fmt(v, 1); },
        xLabel: 'Phase angle θ = kΔx',
        yLabel: '|G(θ)|',
        yLabelOffset: 52
      });

      /* Shade unstable zone |G| > 1 */
      const yOne = axes.toY(1.0);
      ctx.save();
      ctx.beginPath();
      ctx.rect(lRect.x, lRect.y, lRect.w, lRect.h);
      ctx.clip();
      ctx.fillStyle = pal.cardinalSoft;
      ctx.fillRect(lRect.x, lRect.y, lRect.w, Math.max(0, yOne - lRect.y));
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(lRect.x, yOne);
      ctx.lineTo(lRect.x + lRect.w, yOne);
      ctx.stroke();
      ctx.restore();

      drawClippedCurve(ctx, lRect, thetas, mags, axes.toX, axes.toY, stable ? pal.teal : pal.cardinal, 2.7, null);

      /* Right panel: Complex plane (Re G, Im G) & Unit Circle */
      const rPadT = 36;
      const rPadB = 34;
      const rPadX = 16;
      const availW = Math.max(80, rightBox.w - 2 * rPadX);
      const availH = Math.max(80, rightBox.h - rPadT - rPadB);
      const side = Math.min(availW, availH);
      const cx = rightBox.x + rightBox.w * 0.5;
      const cy = rightBox.y + rPadT + availH * 0.5;
      const bound = Math.max(1.35, maxMag * 1.15);
      const scale = (side * 0.46) / bound;

      ctx.save();
      ctx.beginPath();
      ctx.rect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);
      ctx.clip();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      K.drawFittedText(ctx, 'Complex G-plane', cx, rightBox.y + 8, Math.max(80, rightBox.w - 16));

      /* Axes */
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - side * 0.48, cy);
      ctx.lineTo(cx + side * 0.48, cy);
      ctx.moveTo(cx, cy - side * 0.48);
      ctx.lineTo(cx, cy + side * 0.48);
      ctx.stroke();

      /* Unit circle |G| = 1 */
      const rUnit = scale * 1.0;
      ctx.fillStyle = pal.tealSoft;
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, rUnit, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      /* Full locus theta in [-pi, pi] */
      ctx.strokeStyle = stable ? pal.blue : pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= M; i++) {
        const px = cx + res[i] * scale;
        const py = cy - ims[i] * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Mirror conjugate half for advection schemes */
      if (scheme === 'upwind' || scheme === 'lw') {
        ctx.strokeStyle = K.withAlpha(stable ? pal.blue : pal.cardinal, 0.45);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i <= M; i++) {
          const px = cx + res[i] * scale;
          const py = cy + ims[i] * scale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      /* Mark theta = pi (Nyquist mode) */
      const gPi = evalG(Math.PI);
      const piX = cx + gPi.re * scale;
      const piY = cy - gPi.im * scale;
      ctx.fillStyle = stable ? pal.teal : pal.cardinal;
      ctx.strokeStyle = pal.canvasBg;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(piX, piY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      K.drawFittedText(ctx, 'Re(G) · dot: θ = π', cx, rightBox.y + rightBox.h - 24, Math.max(80, rightBox.w - 16));
      ctx.restore();

      const pName = (scheme === 'upwind' || scheme === 'lw') ? 'CFL ν' : 'Diff r';
      ui.setReadout([
        { key: pName, val: K.fmt(param, 2) },
        { key: 'max |G|', val: K.fmt(maxMag, 3) },
        { key: 'G(π)', val: K.fmt(gPi.re, 2) },
        { key: 'Verdict', val: stable ? 'Stable (|G| ≤ 1)' : 'Unstable (|G| > 1)' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     15 · Slide 15 Lab: Implicit Backward Euler & Crank-Nicolson (Thomas Solve)
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-implicit', function (mountEl, api) {
    let pal = api.getPalette();
    const N = 40;
    const dx = 1.0 / N;
    const alpha = 0.01;
    let rParam = 4.0;
    let icMode = 'smooth';
    let playing = true;
    let stepN = 0;
    let timeT = 0;
    let uBE = new Float64Array(N + 1);
    let uCN = new Float64Array(N + 1);

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Live Backward Euler and Crank-Nicolson implicit heat solvers staying stable at large r'
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'smooth', label: 'Smooth sine' },
        { value: 'box', label: 'Sharp box' }
      ],
      value: icMode,
      onChange: function (v) {
        icMode = v;
        resetSim();
        draw();
      }
    });

    K.addSlider(ui.toolbar, {
      label: 'r = αΔt/Δx²',
      min: 0.5,
      max: 8.0,
      step: 0.5,
      value: rParam,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) {
        rParam = v;
        resetSim();
        draw();
      }
    });

    const playBtn = K.addButton(ui.toolbar, 'Pause', function () {
      playing = !playing;
      playBtn.setLabel(playing ? 'Pause' : 'Play');
      playBtn.setActive(playing);
    }, { primary: true, active: true });

    K.addButton(ui.toolbar, 'Step', function () {
      stepImplicit();
      draw();
    });

    K.addButton(ui.toolbar, 'Reset', function () {
      resetSim();
      draw();
    });

    function initVal(x) {
      if (icMode === 'smooth') {
        return Math.sin(Math.PI * x) + 0.4 * Math.sin(3 * Math.PI * x);
      }
      return (x >= 0.30 && x <= 0.70) ? 1.0 : 0.0;
    }

    function exactVal(x, t) {
      if (icMode === 'smooth') {
        return Math.exp(-alpha * Math.PI * Math.PI * t) * Math.sin(Math.PI * x) +
          0.4 * Math.exp(-alpha * 9 * Math.PI * Math.PI * t) * Math.sin(3 * Math.PI * x);
      }
      /* Fourier sine series of top-hat [0.3, 0.7] */
      let s = 0;
      for (let k = 1; k <= 65; k += 2) {
        const kn = k * Math.PI;
        const bk = (2 / kn) * (Math.cos(0.3 * kn) - Math.cos(0.7 * kn));
        s += bk * Math.exp(-alpha * kn * kn * t) * Math.sin(kn * x);
      }
      return s;
    }

    function advanceTheta(uArr, thetaT) {
      const m = N - 1;
      const lower = new Float64Array(m - 1);
      const diag = new Float64Array(m);
      const upper = new Float64Array(m - 1);
      const rhs = new Float64Array(m);
      const a = thetaT * rParam;
      const b = (1 - thetaT) * rParam;

      for (let i = 0; i < m; i++) {
        diag[i] = 1 + 2 * a;
        if (i < m - 1) {
          lower[i] = -a;
          upper[i] = -a;
        }
        const idx = i + 1;
        rhs[i] = uArr[idx] + b * (uArr[idx - 1] - 2 * uArr[idx] + uArr[idx + 1]);
      }

      const sol = solveTridiagonal(lower, diag, upper, rhs);
      const out = new Float64Array(N + 1);
      for (let i = 0; i < m; i++) out[i + 1] = sol[i];
      return out;
    }

    function resetSim() {
      stepN = 0;
      timeT = 0;
      for (let i = 0; i <= N; i++) {
        const v = (i === 0 || i === N) ? 0 : initVal(i * dx);
        uBE[i] = v;
        uCN[i] = v;
      }
    }

    function stepImplicit() {
      const dt = (rParam * dx * dx) / alpha;
      uBE = advanceTheta(uBE, 1.0);
      uCN = advanceTheta(uCN, 0.5);
      stepN += 1;
      timeT += dt;
    }

    resetSim();
    stepImplicit();

    let accum = 0;
    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      accum += dt;
      if (accum >= 0.22) {
        accum = 0;
        stepImplicit();
        if (timeT > 16.0) resetSim();
        draw();
      }
    });

    function draw() {
      const { ctx, w, h } = K.fitCanvas(ui.canvas, 330);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const padL = 74;
      const padR = 24;
      const padB = 54;
      const plotW = Math.max(60, w - padL - padR);

      const legendItems = [
        { label: 'Exact', color: pal.inkStrong, dash: [6, 4], lw: 2.1 },
        { label: 'Backward Euler', color: pal.blue, lw: 2.4 },
        { label: 'Crank-Nicolson', color: pal.teal, lw: 2.6 }
      ];
      const padT = 14 + measureLegendHeight(ctx, legendItems, plotW) + 10;
      const rect = { x: padL, y: padT, w: plotW, h: Math.max(80, h - padT - padB) };
      drawLegendRow(ctx, padL, 16, legendItems, pal, rect.w);

      const axes = K.drawAxesFrame(ctx, rect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: -0.25,
        yMax: 1.45,
        xLabel: 'Position x',
        yLabel: 'u(x, t)',
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      const M = 160;
      const exX = new Float64Array(M + 1);
      const exU = new Float64Array(M + 1);
      for (let i = 0; i <= M; i++) {
        exX[i] = i / M;
        exU[i] = exactVal(exX[i], timeT);
      }

      const gX = new Float64Array(N + 1);
      let l2BE = 0;
      let l2CN = 0;
      for (let i = 0; i <= N; i++) {
        gX[i] = i * dx;
        const ex = exactVal(gX[i], timeT);
        l2BE += (uBE[i] - ex) * (uBE[i] - ex);
        l2CN += (uCN[i] - ex) * (uCN[i] - ex);
      }
      l2BE = Math.sqrt(l2BE / N);
      l2CN = Math.sqrt(l2CN / N);

      drawClippedCurve(ctx, rect, exX, exU, axes.toX, axes.toY, pal.inkStrong, 2.1, [6, 4]);
      drawClippedCurve(ctx, rect, gX, uBE, axes.toX, axes.toY, pal.blue, 2.4, null);
      drawClippedCurve(ctx, rect, gX, uCN, axes.toX, axes.toY, pal.teal, 2.6, null);

      ui.setReadout([
        { key: 'r (limit 0.5)', val: K.fmt(rParam, 1) + ' (' + K.fmt(rParam / 0.5, 0) + '×)' },
        { key: 'Step n', val: String(stepN) },
        { key: 'BE L2 err', val: K.fmtSci(l2BE, 2) },
        { key: 'CN L2 err', val: K.fmtSci(l2CN, 2) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     16 · Slide 16 Lab: 1D Linear Advection (Upwind vs. Lax-Wendroff vs. FTCS)
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-advection', function (mountEl, api) {
    let pal = api.getPalette();
    const N = 80;
    const dx = 1.0 / N;
    let cfl = 0.75;
    let waveType = 'gaussian';
    let showFtcs = false;
    let playing = true;
    let timeT = 0;
    let uUp = new Float64Array(N);
    let uLW = new Float64Array(N);
    let uFT = new Float64Array(N);
    let tmp = new Float64Array(N);

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Live 1D periodic advection lab comparing Upwind, Lax-Wendroff, and FTCS schemes'
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'gaussian', label: 'Gaussian' },
        { value: 'square', label: 'Square pulse' }
      ],
      value: waveType,
      onChange: function (v) {
        waveType = v;
        resetSim();
        draw();
      }
    });

    K.addSlider(ui.toolbar, {
      label: 'CFL ν',
      min: 0.20,
      max: 1.15,
      step: 0.05,
      value: cfl,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) {
        cfl = v;
        resetSim();
        draw();
      }
    });

    K.addToggle(ui.toolbar, 'FTCS', showFtcs, function (flag) {
      showFtcs = flag;
      resetSim();
      draw();
    });

    const playBtn = K.addButton(ui.toolbar, 'Pause', function () {
      playing = !playing;
      playBtn.setLabel(playing ? 'Pause' : 'Play');
      playBtn.setActive(playing);
    }, { primary: true, active: true });

    K.addButton(ui.toolbar, 'Reset', function () {
      resetSim();
      draw();
    });

    function initShape(x) {
      const xm = ((x % 1.0) + 1.0) % 1.0;
      if (waveType === 'gaussian') {
        const d = xm - 0.25;
        return Math.exp(-150 * d * d);
      }
      return (xm >= 0.14 && xm <= 0.36) ? 1.0 : 0.0;
    }

    function resetSim() {
      timeT = 0;
      for (let i = 0; i < N; i++) {
        const v = initShape(i * dx);
        uUp[i] = v;
        uLW[i] = v;
        uFT[i] = v;
      }
    }

    function stepAdv() {
      const dt = cfl * dx;

      /* Upwind */
      for (let i = 0; i < N; i++) {
        const im1 = (i - 1 + N) % N;
        tmp[i] = K.clamp(uUp[i] - cfl * (uUp[i] - uUp[im1]), -5, 5);
      }
      uUp.set(tmp);

      /* Lax-Wendroff */
      const c2 = 0.5 * cfl * cfl;
      const c1 = 0.5 * cfl;
      for (let i = 0; i < N; i++) {
        const im1 = (i - 1 + N) % N;
        const ip1 = (i + 1) % N;
        tmp[i] = K.clamp(uLW[i] - c1 * (uLW[ip1] - uLW[im1]) + c2 * (uLW[ip1] - 2 * uLW[i] + uLW[im1]), -5, 5);
      }
      uLW.set(tmp);

      /* FTCS (unconditionally unstable) */
      if (showFtcs) {
        for (let i = 0; i < N; i++) {
          const im1 = (i - 1 + N) % N;
          const ip1 = (i + 1) % N;
          tmp[i] = K.clamp(uFT[i] - c1 * (uFT[ip1] - uFT[im1]), -5, 5);
        }
        uFT.set(tmp);
      }

      timeT += dt;
    }

    resetSim();
    for (let k = 0; k < 12; k++) stepAdv();

    let accum = 0;
    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      accum += dt;
      if (accum >= 0.055) {
        accum = 0;
        stepAdv();
        if (timeT >= 1.8) resetSim();
        draw();
      }
    });

    function draw() {
      const { ctx, w, h } = K.fitCanvas(ui.canvas, 330);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const padL = 74;
      const padR = 24;
      const padB = 54;
      const plotW = Math.max(60, w - padL - padR);

      const legendItems = [
        { label: 'Exact shift', color: pal.inkStrong, dash: [6, 4], lw: 2.0 },
        { label: 'Upwind', color: pal.blue, lw: 2.4 },
        { label: 'Lax-Wendroff', color: pal.cardinal, lw: 2.5 }
      ];
      if (showFtcs) legendItems.push({ label: 'FTCS (unstable)', color: pal.amber, lw: 2.1 });
      const legH = measureLegendHeight(ctx, legendItems, plotW);
      const padT = 16 + legH + 10;
      const rect = { x: padL, y: padT, w: plotW, h: Math.max(80, h - padT - padB) };
      drawLegendRow(ctx, padL, 18, legendItems, pal, rect.w);

      const axes = K.drawAxesFrame(ctx, rect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: -0.45,
        yMax: 1.45,
        xLabel: 'Periodic domain x',
        yLabel: 'u(x, t)',
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      const M = 200;
      const exX = new Float64Array(M + 1);
      const exU = new Float64Array(M + 1);
      for (let i = 0; i <= M; i++) {
        exX[i] = i / M;
        exU[i] = initShape(exX[i] - timeT);
      }

      const gX = new Float64Array(N + 1);
      const upPlot = new Float64Array(N + 1);
      const lwPlot = new Float64Array(N + 1);
      const ftPlot = new Float64Array(N + 1);
      let errUp = 0;
      let errLW = 0;
      for (let i = 0; i < N; i++) {
        gX[i] = i * dx;
        upPlot[i] = uUp[i];
        lwPlot[i] = uLW[i];
        ftPlot[i] = uFT[i];
        const ex = initShape(gX[i] - timeT);
        errUp += (uUp[i] - ex) * (uUp[i] - ex);
        errLW += (uLW[i] - ex) * (uLW[i] - ex);
      }
      gX[N] = 1.0;
      upPlot[N] = uUp[0];
      lwPlot[N] = uLW[0];
      ftPlot[N] = uFT[0];
      errUp = Math.sqrt(errUp / N);
      errLW = Math.sqrt(errLW / N);

      drawClippedCurve(ctx, rect, exX, exU, axes.toX, axes.toY, pal.inkStrong, 2.0, [6, 4]);
      if (showFtcs) drawClippedCurve(ctx, rect, gX, ftPlot, axes.toX, axes.toY, pal.amber, 2.1, null);
      drawClippedCurve(ctx, rect, gX, upPlot, axes.toX, axes.toY, pal.blue, 2.4, null);
      drawClippedCurve(ctx, rect, gX, lwPlot, axes.toX, axes.toY, pal.cardinal, 2.5, null);

      ui.setReadout([
        { key: 'CFL ν', val: K.fmt(cfl, 2) + (cfl > 1 ? ' (>1!)' : '') },
        { key: 'Time t', val: K.fmt(timeT, 2) },
        { key: 'Upwind L2', val: K.fmt(errUp, 3) },
        { key: 'LW L2', val: K.fmt(errLW, 3) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* --------------------------------------------------------------------------
     17 · Slide 17 Lab: Numerical Dispersion & Dissipation vs. Wavenumber kΔx
     -------------------------------------------------------------------------- */

  EduDeck.registerLab('fdm-dispersion', function (mountEl, api) {
    let pal = api.getPalette();
    let cfl = 0.50;
    let ppw = 8.0;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Modified wavenumber phase speed and amplitude damping curves vs dimensionless wavenumber'
    });

    K.addSlider(ui.toolbar, {
      label: 'CFL ν',
      min: 0.10,
      max: 0.95,
      step: 0.05,
      value: cfl,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { cfl = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Pts / wave',
      min: 2.5,
      max: 24.0,
      step: 0.5,
      value: ppw,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { ppw = v; draw(); }
    });

    function evalMetrics(theta) {
      if (theta < 1e-5) {
        return { c2: 1, c4: 1, cUp: 1, cLW: 1, gUp: 1, gLW: 1 };
      }
      const c2 = Math.sin(theta) / theta;
      const c4 = ((4 / 3) * Math.sin(theta) - (1 / 6) * Math.sin(2 * theta)) / theta;

      const reUp = 1 - cfl * (1 - Math.cos(theta));
      const imUp = -cfl * Math.sin(theta);
      const phiUp = Math.atan2(-imUp, reUp);
      const cUp = phiUp / (cfl * theta);
      const gUp = Math.hypot(reUp, imUp);

      const reLW = 1 - cfl * cfl * (1 - Math.cos(theta));
      const imLW = -cfl * Math.sin(theta);
      const phiLW = Math.atan2(-imLW, reLW);
      const cLW = phiLW / (cfl * theta);
      const gLW = Math.hypot(reLW, imLW);

      return { c2: c2, c4: c4, cUp: cUp, cLW: cLW, gUp: gUp, gLW: gLW };
    }

    function draw() {
      const parentW = (ui.stage && ui.stage.clientWidth) || 580;
      const stacked = parentW < 540;
      const { ctx, w, h } = K.fitCanvas(ui.canvas, stacked ? 470 : 330);
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const gap = 16;
      const leftBox = stacked
        ? { x: 0, y: 0, w: w, h: Math.floor((h - gap) * 0.5) }
        : { x: 0, y: 0, w: Math.floor((w - gap) * 0.52), h: h };
      const rightBox = stacked
        ? { x: 0, y: leftBox.h + gap, w: w, h: h - leftBox.h - gap }
        : { x: leftBox.w + gap, y: 0, w: w - leftBox.w - gap, h: h };

      const M = 180;
      const th = new Float64Array(M + 1);
      const c2A = new Float64Array(M + 1);
      const c4A = new Float64Array(M + 1);
      const cUpA = new Float64Array(M + 1);
      const cLWA = new Float64Array(M + 1);
      const gUpA = new Float64Array(M + 1);
      const gLWA = new Float64Array(M + 1);

      for (let i = 0; i <= M; i++) {
        const t = (i / M) * Math.PI;
        const m = evalMetrics(t);
        th[i] = t;
        c2A[i] = m.c2;
        c4A[i] = m.c4;
        cUpA[i] = m.cUp;
        cLWA[i] = m.cLW;
        gUpA[i] = m.gUp;
        gLWA[i] = m.gLW;
      }

      const probeTh = K.clamp((2 * Math.PI) / ppw, 0.02, Math.PI);
      const probeM = evalMetrics(probeTh);

      /* Left & Right panel shared top margin so both plots stay horizontally aligned */
      const padL = 68;
      const padR = 14;
      const padB = 52;
      const lPlotW = Math.max(50, leftBox.w - padL - padR);
      const rPlotW = Math.max(50, rightBox.w - padL - padR);
      const lLegend = [
        { label: 'D0 2nd', color: pal.amber, lw: 2.2 },
        { label: 'D4 4th', color: pal.teal, lw: 2.3 },
        { label: 'Upwind', color: pal.blue, lw: 2.2 },
        { label: 'LW', color: pal.cardinal, lw: 2.5 }
      ];
      const rLegend = [
        { label: 'Exact |G|=1', color: pal.inkStrong, dash: [5, 4], lw: 1.8 },
        { label: 'Upwind |G|', color: pal.blue, lw: 2.4 },
        { label: 'LW |G|', color: pal.cardinal, lw: 2.5 }
      ];
      const padT = 14 + Math.max(
        measureLegendHeight(ctx, lLegend, lPlotW),
        measureLegendHeight(ctx, rLegend, rPlotW)
      ) + 10;
      const lRect = {
        x: leftBox.x + padL,
        y: leftBox.y + padT,
        w: lPlotW,
        h: Math.max(60, leftBox.h - padT - padB)
      };

      drawLegendRow(ctx, lRect.x, leftBox.y + 16, lLegend, pal, lRect.w);

      const lAxes = K.drawAxesFrame(ctx, lRect, pal, {
        xMin: 0,
        xMax: Math.PI,
        yMin: 0,
        yMax: 1.35,
        xTicks: [0, Math.PI * 0.5, Math.PI],
        xFormat: function (v) {
          if (Math.abs(v) < 0.05) return '0';
          if (Math.abs(v - Math.PI * 0.5) < 0.05) return 'π/2';
          return 'π';
        },
        yFormat: function (v) { return K.fmt(v, 1); },
        xLabel: 'Wavenumber kΔx',
        yLabel: 'Speed c_num / c',
        yLabelOffset: 52
      });

      /* Exact speed 1.0 reference */
      drawClippedCurve(ctx, lRect, [0, Math.PI], [1, 1], lAxes.toX, lAxes.toY, pal.inkStrong, 1.6, [5, 4]);
      drawClippedCurve(ctx, lRect, th, c2A, lAxes.toX, lAxes.toY, pal.amber, 2.2, null);
      drawClippedCurve(ctx, lRect, th, c4A, lAxes.toX, lAxes.toY, pal.teal, 2.3, null);
      drawClippedCurve(ctx, lRect, th, cUpA, lAxes.toX, lAxes.toY, pal.blue, 2.2, null);
      drawClippedCurve(ctx, lRect, th, cLWA, lAxes.toX, lAxes.toY, pal.cardinal, 2.5, null);

      /* Probe cursor on left panel */
      ctx.save();
      ctx.beginPath();
      ctx.rect(lRect.x, lRect.y, lRect.w, lRect.h);
      ctx.clip();
      const lpx = lAxes.toX(probeTh);
      ctx.strokeStyle = K.withAlpha(pal.inkStrong, 0.42);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(lpx, lRect.y);
      ctx.lineTo(lpx, lRect.y + lRect.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(lpx, lAxes.toY(probeM.cLW), 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(lpx, lAxes.toY(probeM.c4), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      /* Right panel: Amplitude damping |G(kΔx)| (Dissipation) */
      const rRect = {
        x: rightBox.x + padL,
        y: rightBox.y + padT,
        w: rPlotW,
        h: Math.max(60, rightBox.h - padT - padB)
      };

      drawLegendRow(ctx, rRect.x, rightBox.y + 16, rLegend, pal, rRect.w);

      const rAxes = K.drawAxesFrame(ctx, rRect, pal, {
        xMin: 0,
        xMax: Math.PI,
        yMin: 0,
        yMax: 1.15,
        xTicks: [0, Math.PI * 0.5, Math.PI],
        xFormat: function (v) {
          if (Math.abs(v) < 0.05) return '0';
          if (Math.abs(v - Math.PI * 0.5) < 0.05) return 'π/2';
          return 'π';
        },
        yFormat: function (v) { return K.fmt(v, 1); },
        xLabel: 'Wavenumber kΔx',
        yLabel: 'Damping |G|',
        yLabelOffset: 52
      });

      drawClippedCurve(ctx, rRect, [0, Math.PI], [1, 1], rAxes.toX, rAxes.toY, pal.inkStrong, 1.6, [5, 4]);
      drawClippedCurve(ctx, rRect, th, gUpA, rAxes.toX, rAxes.toY, pal.blue, 2.4, null);
      drawClippedCurve(ctx, rRect, th, gLWA, rAxes.toX, rAxes.toY, pal.cardinal, 2.5, null);

      ctx.save();
      ctx.beginPath();
      ctx.rect(rRect.x, rRect.y, rRect.w, rRect.h);
      ctx.clip();
      const rpx = rAxes.toX(probeTh);
      ctx.strokeStyle = K.withAlpha(pal.inkStrong, 0.42);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(rpx, rRect.y);
      ctx.lineTo(rpx, rRect.y + rRect.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.blue;
      ctx.beginPath();
      ctx.arc(rpx, rAxes.toY(probeM.gUp), 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(rpx, rAxes.toY(probeM.gLW), 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ui.setReadout([
        { key: 'kΔx', val: K.fmt(probeTh, 2) + ' rad' },
        { key: 'D0 k*/k', val: K.fmt(probeM.c2, 3) },
        { key: 'LW speed', val: K.fmt(probeM.cLW, 3) },
        { key: 'Upwind |G|', val: K.fmt(probeM.gUp, 3) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });
})();
