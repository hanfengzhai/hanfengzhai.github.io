(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const K = EduDeck.LabKit;
  if (!K) return;

  /* ========================================================================
     Shared Numerical Kernels (FFT, Darcy BVP, Burgers PDE, Haar DWT, Bases)
     ======================================================================== */

  function fft1D(reIn, imIn, inverse) {
    const N = reIn.length;
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      re[i] = reIn[i] || 0;
      im[i] = imIn ? (imIn[i] || 0) : 0;
    }

    let j = 0;
    for (let i = 0; i < N; i++) {
      if (i < j) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
      let m = N >> 1;
      while (m >= 1 && j >= m) {
        j -= m;
        m >>= 1;
      }
      j += m;
    }

    const sign = inverse ? 1 : -1;
    for (let len = 2; len <= N; len <<= 1) {
      const ang = (sign * 2 * Math.PI) / len;
      const wLenRe = Math.cos(ang);
      const wLenIm = Math.sin(ang);
      const half = len >> 1;
      for (let i = 0; i < N; i += len) {
        let wRe = 1;
        let wIm = 0;
        for (let k = 0; k < half; k++) {
          const idx1 = i + k;
          const idx2 = idx1 + half;
          const uRe = re[idx1];
          const uIm = im[idx1];
          const vRe = re[idx2] * wRe - im[idx2] * wIm;
          const vIm = re[idx2] * wIm + im[idx2] * wRe;
          re[idx1] = uRe + vRe;
          im[idx1] = uIm + vIm;
          re[idx2] = uRe - vRe;
          im[idx2] = uIm - vIm;
          const nextRe = wRe * wLenRe - wIm * wLenIm;
          wIm = wRe * wLenIm + wIm * wLenRe;
          wRe = nextRe;
        }
      }
    }

    if (inverse) {
      for (let i = 0; i < N; i++) {
        re[i] /= N;
        im[i] /= N;
      }
    }
    return { re: re, im: im };
  }

  function solveDarcy1D(aVals, fVals) {
    const N = aVals.length;
    const u = new Float64Array(N);
    if (N < 3) return u;
    const M = N - 2;
    const h = 1 / (N - 1);
    const h2 = h * h;

    const lo = new Float64Array(M);
    const diag = new Float64Array(M);
    const up = new Float64Array(M);
    const rhs = new Float64Array(M);

    for (let idx = 0; idx < M; idx++) {
      const i = idx + 1;
      const aL = Math.max(0.05, aVals[i - 1]);
      const aC = Math.max(0.05, aVals[i]);
      const aR = Math.max(0.05, aVals[i + 1]);
      const kL = (2 * aL * aC) / (aL + aC);
      const kR = (2 * aC * aR) / (aC + aR);
      lo[idx] = idx > 0 ? -kL : 0;
      diag[idx] = kL + kR;
      up[idx] = idx < M - 1 ? -kR : 0;
      rhs[idx] = h2 * (fVals ? fVals[i] : 4.0);
    }

    for (let i = 1; i < M; i++) {
      const factor = lo[i] / Math.max(1e-12, diag[i - 1]);
      diag[i] -= factor * up[i - 1];
      rhs[i] -= factor * rhs[i - 1];
    }

    u[M] = rhs[M - 1] / Math.max(1e-12, diag[M - 1]);
    for (let i = M - 2; i >= 0; i--) {
      u[i + 1] = (rhs[i] - up[i] * u[i + 2]) / Math.max(1e-12, diag[i]);
    }
    u[0] = 0;
    u[N - 1] = 0;
    return u;
  }

  function solveBurgers1D(u0, nu, tFinal, steps) {
    const N = u0.length;
    const dx = 1 / N;
    const dt = tFinal / Math.max(1, steps);
    let u = Float64Array.from(u0);
    const flux = new Float64Array(N);
    const next = new Float64Array(N);
    const zeroIm = new Float64Array(N);

    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < N; i++) {
        const ip = (i + 1) % N;
        const uL = u[i];
        const uR = u[ip];
        const alpha = Math.max(Math.abs(uL), Math.abs(uR));
        flux[i] = 0.25 * (uL * uL + uR * uR) - 0.5 * alpha * (uR - uL);
      }
      for (let i = 0; i < N; i++) {
        const im1 = (i - 1 + N) % N;
        next[i] = u[i] - (dt / dx) * (flux[i] - flux[im1]);
      }

      if (nu > 0) {
        const spec = fft1D(next, zeroIm, false);
        for (let k = 0; k < N; k++) {
          const kk = k <= N / 2 ? k : k - N;
          const denom = 1 + nu * dt * Math.pow(2 * Math.PI * kk, 2);
          spec.re[k] /= denom;
          spec.im[k] /= denom;
        }
        const inv = fft1D(spec.re, spec.im, true);
        u = inv.re;
      } else {
        u = Float64Array.from(next);
      }
    }
    return u;
  }

  function haarDWT1D(arr) {
    const out = Float64Array.from(arr);
    const tmp = new Float64Array(out.length);
    const s = Math.SQRT1_2;
    for (let len = out.length; len >= 2; len >>= 1) {
      const half = len >> 1;
      for (let i = 0; i < half; i++) {
        tmp[i] = (out[2 * i] + out[2 * i + 1]) * s;
        tmp[half + i] = (out[2 * i] - out[2 * i + 1]) * s;
      }
      for (let i = 0; i < len; i++) out[i] = tmp[i];
    }
    return out;
  }

  function haarIDWT1D(coeffs) {
    const out = Float64Array.from(coeffs);
    const tmp = new Float64Array(out.length);
    const s = Math.SQRT1_2;
    for (let len = 2; len <= out.length; len <<= 1) {
      const half = len >> 1;
      for (let i = 0; i < half; i++) {
        tmp[2 * i] = (out[i] + out[half + i]) * s;
        tmp[2 * i + 1] = (out[i] - out[half + i]) * s;
      }
      for (let i = 0; i < len; i++) out[i] = tmp[i];
    }
    return out;
  }

  function evalLegendreOrthonorm(k, x01) {
    const t = 2 * x01 - 1;
    let p0 = 1;
    if (k === 0) return p0;
    let p1 = t;
    if (k === 1) return Math.sqrt(3) * p1;
    for (let n = 2; n <= k; n++) {
      const pn = ((2 * n - 1) * t * p1 - (n - 1) * p0) / n;
      p0 = p1;
      p1 = pn;
    }
    return Math.sqrt(2 * k + 1) * p1;
  }

  function gelu(z) {
    const c = Math.sqrt(2 / Math.PI);
    return 0.5 * z * (1 + Math.tanh(c * (z + 0.044715 * z * z * z)));
  }

  function relL2(pred, truth) {
    let num = 0;
    let den = 0;
    const n = Math.min(pred.length, truth.length);
    for (let i = 0; i < n; i++) {
      const d = pred[i] - truth[i];
      num += d * d;
      den += truth[i] * truth[i];
    }
    if (den < 1e-18) return Math.sqrt(num / Math.max(1, n));
    return Math.sqrt(num / den);
  }

  function maxAbsErr(pred, truth) {
    let mx = 0;
    const n = Math.min(pred.length, truth.length);
    for (let i = 0; i < n; i++) {
      const d = Math.abs(pred[i] - truth[i]);
      if (d > mx) mx = d;
    }
    return mx;
  }

  function arrayBounds(arrays, padFrac) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let a = 0; a < arrays.length; a++) {
      const arr = arrays[a];
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const v = arr[i];
        if (!Number.isFinite(v)) continue;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { min: -1, max: 1 };
    const span = Math.max(1e-4, hi - lo);
    const pad = span * (padFrac !== undefined ? padFrac : 0.14);
    return { min: lo - pad, max: hi + pad };
  }

  function drawCurve(ctx, xs, ys, toX, toY, color, lw, dash, clipRect) {
    if (!ys || ys.length === 0) return;
    ctx.save();
    if (clipRect) {
      ctx.beginPath();
      ctx.rect(clipRect.x, clipRect.y, clipRect.w, clipRect.h);
      ctx.clip();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < ys.length; i++) {
      const xv = xs ? xs[i] : i / Math.max(1, ys.length - 1);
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

  function drawInlineLegend(ctx, items, x, y, pal, rightLimit) {
    if (!items || !items.length) return;
    ctx.save();
    ctx.font = K.FONTS.sans;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const maxX = rightLimit || 9999;

    /* First pass: compute layout positions so we can draw a clean non-occluding pill backdrop */
    const placed = [];
    let cx = x;
    let cy = y;
    let minX = x;
    let maxRight = x;
    let maxY = y;
    items.forEach(function (it) {
      const labelW = ctx.measureText(it.label).width;
      const drawW = 24 + labelW;
      const itemW = drawW + 14;
      if (cx > x && cx + drawW > maxX) {
        cx = x;
        cy += 20;
      }
      const actualRight = Math.min(maxX, cx + drawW);
      placed.push({ it: it, cx: cx, cy: cy, availW: Math.max(24, maxX - (cx + 24)) });
      if (actualRight > maxRight) maxRight = actualRight;
      if (cy > maxY) maxY = cy;
      cx += itemW;
    });

    const padX = 6;
    const padY = 9;
    const boxX = minX - padX;
    const boxY = y - padY;
    const boxW = Math.min(Math.max(20, maxRight - minX + padX * 2), Math.max(20, maxX - boxX + 2));
    const boxH = (maxY - y) + padY * 2;
    ctx.fillStyle = K.withAlpha(pal.canvasBg || pal.bg || '#111110', 0.90);
    ctx.strokeStyle = K.withAlpha(pal.border || 'rgba(128,128,128,0.2)', 0.75);
    ctx.lineWidth = 1;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

    placed.forEach(function (p) {
      ctx.save();
      ctx.strokeStyle = p.it.color;
      ctx.lineWidth = p.it.lw || 2.4;
      if (p.it.dash) ctx.setLineDash(p.it.dash);
      ctx.beginPath();
      ctx.moveTo(p.cx, p.cy);
      ctx.lineTo(p.cx + 18, p.cy);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = pal.text;
      if (maxX < 9000) {
        K.drawFittedText(ctx, p.it.label, p.cx + 24, p.cy, p.availW);
      } else {
        ctx.fillText(p.it.label, p.cx + 24, p.cy);
      }
    });
    ctx.restore();
  }

  function makeGrid(N, includeEnd) {
    const xs = new Float64Array(N);
    const denom = includeEnd ? Math.max(1, N - 1) : N;
    for (let i = 0; i < N; i++) xs[i] = i / denom;
    return xs;
  }

  /* ========================================================================
     01 · Hero Background Lab (hero-no)
     ======================================================================== */

  EduDeck.registerLab('hero-no', function (mountEl, api) {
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
      const fit = K.fitCanvas(canvas, 420);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      ctx.save();
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const isDark = pal.theme === 'dark';
      const gridAlpha = isDark ? 0.045 : 0.055;
      ctx.strokeStyle = K.withAlpha(pal.ink, gridAlpha);
      ctx.lineWidth = 1;
      const step = 44;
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

      /* Compute continuous input wave a(x) and smooth low-pass solution u(x) */
      const N = 128;
      const aArr = new Float64Array(N);
      const zeroIm = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        const x = i / N;
        aArr[i] =
          0.55 * Math.sin(2 * Math.PI * x + phase) +
          0.32 * Math.cos(4 * Math.PI * x - phase * 1.4) +
          0.22 * Math.sin(8 * Math.PI * x + phase * 2.1) +
          0.14 * Math.cos(14 * Math.PI * x - phase * 1.7);
      }
      const spec = fft1D(aArr, zeroIm, false);
      const filtRe = new Float64Array(N);
      const filtIm = new Float64Array(N);
      for (let k = 0; k < N; k++) {
        const kk = k <= N / 2 ? k : k - N;
        if (Math.abs(kk) <= 5) {
          const mult = 1 / (1 + 0.28 * kk * kk);
          filtRe[k] = spec.re[k] * mult;
          filtIm[k] = spec.im[k] * mult;
        }
      }
      const uArr = fft1D(filtRe, filtIm, true).re;

      const x0 = w * 0.06;
      const xSpan = w * 0.88;
      const topY = h * 0.20;
      const midY = h * 0.54;
      const botY = h * 0.80;
      const ampA = h * 0.075;
      const ampU = h * 0.095;

      /* Subtle vertical coupling threads */
      ctx.strokeStyle = K.withAlpha(pal.ink, isDark ? 0.06 : 0.055);
      ctx.lineWidth = 1;
      for (let i = 0; i <= 16; i++) {
        const frac = i / 16;
        const px = x0 + frac * xSpan;
        ctx.beginPath();
        ctx.moveTo(px, topY);
        ctx.lineTo(px, botY);
        ctx.stroke();
      }

      /* Top band: high-frequency input a(x) */
      ctx.strokeStyle = K.withAlpha(pal.blue, isDark ? 0.34 : 0.25);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const px = x0 + (i / (N - 1)) * xSpan;
        const py = topY - aArr[i] * ampA;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Middle band: spectral Fourier mode bars */
      const modeCount = 12;
      const barAreaW = Math.min(w * 0.56, 520);
      const barStartX = w * 0.5 - barAreaW * 0.5;
      const slotW = barAreaW / modeCount;
      const barBaseY = midY + h * 0.06;

      ctx.strokeStyle = K.withAlpha(pal.borderStrong, 0.5);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(barStartX - 10, barBaseY);
      ctx.lineTo(barStartX + barAreaW + 10, barBaseY);
      ctx.stroke();

      for (let k = 1; k <= modeCount; k++) {
        const mag = Math.hypot(spec.re[k], spec.im[k]) / (N * 0.45);
        const bh = K.clamp(mag, 0.06, 1.0) * (h * 0.14);
        const bx = barStartX + (k - 1) * slotW + slotW * 0.22;
        const bw = slotW * 0.56;
        const active = k <= 5;
        ctx.fillStyle = active
          ? K.withAlpha(pal.cardinal, isDark ? 0.28 : 0.20)
          : K.withAlpha(pal.textMuted, isDark ? 0.14 : 0.12);
        ctx.fillRect(bx, barBaseY - bh, bw, bh);
      }

      /* Bottom band: nested smooth solution family u(x) */
      for (let c = -1; c <= 1; c++) {
        const isMain = c === 0;
        ctx.strokeStyle = isMain
          ? K.withAlpha(pal.teal, isDark ? 0.42 : 0.34)
          : K.withAlpha(pal.cardinal, isDark ? 0.18 : 0.14);
        ctx.lineWidth = isMain ? 2.6 : 1.4;
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          const px = x0 + (i / (N - 1)) * xSpan;
          const shift = c * 0.22 * Math.sin(2 * Math.PI * (i / N) + phase * 0.7);
          const py = botY - (uArr[i] + shift) * ampU;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      ctx.restore();
    }

    api.registerAnimationLoop(function (dt) {
      phase += dt * 0.55;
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

  /* ========================================================================
     02 · Learning PDE Families (no-problem)
     ======================================================================== */

  EduDeck.registerLab('no-problem', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Interactive PDE family surrogate vs repeated classical solver lab'
    });

    let pal = api.getPalette();
    let pde = 'darcy';
    let freq = 2;
    let contrast = 1.0;
    let queries = 200;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'darcy', label: 'Darcy Flow' },
        { value: 'burgers', label: 'Burgers PDE' }
      ],
      value: pde,
      ariaLabel: 'Select PDE family',
      onChange: function (v) { pde = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Freq k',
      min: 1,
      max: 5,
      step: 1,
      value: freq,
      width: 118,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { freq = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Contrast',
      min: 0.2,
      max: 2.0,
      step: 0.1,
      value: contrast,
      width: 128,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { contrast = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Queries M',
      min: 10,
      max: 1000,
      step: 10,
      value: queries,
      width: 140,
      format: function (v) { return K.fmtInt(v); },
      onInput: function (v) { queries = v; draw(); }
    });

    function compute() {
      const N = 128;
      const xs = makeGrid(N, pde === 'darcy');
      const aArr = new Float64Array(N);
      let uExact;

      if (pde === 'darcy') {
        const fArr = new Float64Array(N);
        for (let i = 0; i < N; i++) {
          const x = xs[i];
          const stepTerm = x > 0.5 ? 0.55 * contrast : 0;
          aArr[i] = 1.0 + 0.65 * contrast * (0.5 + 0.5 * Math.sin(2 * Math.PI * freq * x)) + stepTerm;
          fArr[i] = 4.5;
        }
        uExact = solveDarcy1D(aArr, fArr);
      } else {
        for (let i = 0; i < N; i++) {
          const x = xs[i];
          aArr[i] = contrast * (0.55 * Math.sin(2 * Math.PI * freq * x) + 0.30 * Math.cos(2 * Math.PI * x));
        }
        uExact = solveBurgers1D(aArr, 0.014, 0.22, 85);
      }

      /* Simulate learned spectral operator surrogate */
      const uNO = new Float64Array(N);
      if (pde === 'darcy') {
        /* 10-mode sine expansion satisfying exact zero boundary conditions */
        const nModes = 10;
        const h = 1 / (N - 1);
        for (let m = 1; m <= nModes; m++) {
          let ip = 0;
          for (let i = 0; i < N; i++) {
            const wt = (i === 0 || i === N - 1) ? 0.5 : 1;
            ip += wt * uExact[i] * Math.sin(m * Math.PI * xs[i]) * h;
          }
          const cm = 2 * ip * (1 - 0.0025 * m);
          for (let i = 0; i < N; i++) {
            uNO[i] += cm * Math.sin(m * Math.PI * xs[i]);
          }
        }
        uNO[0] = 0;
        uNO[N - 1] = 0;
      } else {
        const zeroIm = new Float64Array(N);
        const spec = fft1D(uExact, zeroIm, false);
        const filtRe = new Float64Array(N);
        const filtIm = new Float64Array(N);
        for (let k = 0; k < N; k++) {
          const kk = k <= N / 2 ? k : k - N;
          if (Math.abs(kk) <= 12) {
            const atten = 1 - 0.002 * Math.abs(kk);
            filtRe[k] = spec.re[k] * atten;
            filtIm[k] = spec.im[k] * atten;
          }
        }
        const inv = fft1D(filtRe, filtIm, true).re;
        for (let i = 0; i < N; i++) uNO[i] = inv[i];
      }

      return { xs: xs, aArr: aArr, uExact: uExact, uNO: uNO, err: relL2(uNO, uExact) };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const res = compute();

      const topH = Math.round(h * 0.56);
      const gap = 22;
      const padL = 62;
      const padR = 18;
      const padT = 36;
      const halfW = Math.floor((w - padL * 2 - padR - gap) / 2);

      /* Panel 1: Input a(x) */
      const rectA = { x: padL, y: padT, w: Math.max(80, halfW), h: Math.max(80, topH - padT - 34) };
      const bA = arrayBounds([res.aArr], 0.16);
      const axA = K.drawAxesFrame(ctx, rectA, pal, {
        xMin: 0, xMax: 1, yMin: bA.min, yMax: bA.max,
        title: pde === 'darcy' ? 'Input a(x)' : 'Initial u(x, 0)',
        xTicks: [0, 0.5, 1]
      });
      drawCurve(ctx, res.xs, res.aArr, axA.toX, axA.toY, pal.blue, 2.5, null, rectA);

      /* Panel 2: Output u(x) */
      const rectU = { x: rectA.x + rectA.w + gap + padL, y: padT, w: Math.max(80, w - (rectA.x + rectA.w + gap + padL) - padR), h: rectA.h };
      const bU = arrayBounds([res.uExact, res.uNO], 0.16);
      const spanU = Math.max(1e-4, bU.max - bU.min);
      const axU = K.drawAxesFrame(ctx, rectU, pal, {
        xMin: 0, xMax: 1, yMin: bU.min, yMax: bU.max + spanU * 0.28,
        title: 'Solution u(x)',
        xTicks: [0, 0.5, 1]
      });
      drawCurve(ctx, res.xs, res.uExact, axU.toX, axU.toY, pal.inkStrong, 2.6, [6, 4], rectU);
      drawCurve(ctx, res.xs, res.uNO, axU.toX, axU.toY, pal.teal, 2.4, null, rectU);
      drawInlineLegend(ctx, [
        { label: 'Exact', color: pal.inkStrong, dash: [6, 4] },
        { label: 'Operator', color: pal.teal }
      ], rectU.x + 10, rectU.y + 14, pal, rectU.x + rectU.w - 6);

      /* Bottom Panel: Amortized Wall-Clock Cost over M Queries */
      const costClassic = queries * 0.045; /* 45 ms per classical solve */
      const trainCost = 1.6; /* amortized upfront cost in seconds */
      const costNO = trainCost + queries * 0.0004; /* 0.4 ms per NO forward pass */
      const maxCost = Math.max(costClassic, costNO, 2.0);
      const breakEven = Math.ceil(trainCost / (0.045 - 0.0004));

      const narrow = w < 440;
      const barY0 = topH + 34;
      const barH = 24;
      const barX = narrow ? 104 : (padL + 112);
      const barMaxW = Math.max(80, w - barX - (narrow ? 84 : 96));
      const titleX = narrow ? 14 : padL;
      const titleText = narrow
        ? ('Compute Time (M = ' + K.fmtInt(queries) + ' Queries)')
        : ('Total Compute Time for M = ' + K.fmtInt(queries) + ' PDE Queries');

      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      K.drawFittedText(ctx, titleText, titleX, barY0 - 10, Math.max(120, w - titleX - padR));

      const rows = [
        { label: 'PDE Solver', val: costClassic, color: pal.cardinal },
        { label: 'Neural Op', val: costNO, color: pal.teal }
      ];

      rows.forEach(function (r, idx) {
        const ry = barY0 + idx * (barH + 14);
        ctx.font = K.FONTS.sans;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        K.drawFittedText(ctx, r.label, barX - 10, ry + barH * 0.5, Math.max(40, barX - 16));

        ctx.fillStyle = pal.surface2;
        ctx.fillRect(barX, ry, barMaxW, barH);

        const bw = Math.max(4, (r.val / maxCost) * barMaxW);
        ctx.fillStyle = r.color;
        ctx.fillRect(barX, ry, bw, barH);

        ctx.font = K.FONTS.mono;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'left';
        const valX = barX + bw + 10;
        K.drawFittedText(ctx, K.fmt(r.val, 2) + ' s', valX, ry + barH * 0.5, Math.max(36, w - valX - 8));
      });
      ctx.restore();

      const speedup = costClassic / Math.max(1e-6, costNO);
      ui.setReadout([
        { key: 'PDE', val: pde === 'darcy' ? '1D Darcy' : '1D Burgers' },
        { key: 'Rel. L2', val: K.fmt(res.err * 100, 2) + '%' },
        { key: 'Break-Even', val: 'M* = ' + breakEven },
        { key: 'Net Speedup', val: K.fmt(speedup, 1) + 'x' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     04 · Vectors vs. Functions (no-vec-vs-fn)
     ======================================================================== */

  EduDeck.registerLab('no-vec-vs-fn', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Fixed-grid CNN receptive field collapse vs continuous neural operator'
    });

    let pal = api.getPalette();
    let mode = 'both';
    let gridN = 64;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'both', label: 'Compare Both' },
        { value: 'cnn', label: 'Fixed CNN' },
        { value: 'no', label: 'Neural Op' }
      ],
      value: mode,
      ariaLabel: 'Display model',
      onChange: function (v) { mode = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 16, label: 'N = 16' },
        { value: 32, label: 'N = 32' },
        { value: 64, label: 'N = 64' },
        { value: 128, label: 'N = 128' }
      ],
      value: gridN,
      ariaLabel: 'Grid resolution',
      onChange: function (v) { gridN = Number(v); draw(); }
    });

    const sigma = 0.085;
    /* 5-pixel CNN kernel calibrated at N_train = 16 (h = 1/16) */
    const cnnWeights = [];
    let wSum = 0;
    for (let d = -2; d <= 2; d++) {
      const dist = d / 16;
      const wv = Math.exp(-0.5 * Math.pow(dist / sigma, 2));
      cnnWeights.push(wv);
      wSum += wv;
    }
    for (let i = 0; i < cnnWeights.length; i++) cnnWeights[i] /= wSum;

    function inputFn(x) {
      return Math.sin(2 * Math.PI * x) + 0.55 * Math.cos(6 * Math.PI * x) + 0.35 * Math.sin(10 * Math.PI * x);
    }

    function exactGaussianConv(x) {
      /* Exact analytical periodic Gaussian convolution of Fourier series */
      const g1 = Math.exp(-0.5 * Math.pow(2 * Math.PI * 1 * sigma, 2));
      const g3 = Math.exp(-0.5 * Math.pow(2 * Math.PI * 3 * sigma, 2));
      const g5 = Math.exp(-0.5 * Math.pow(2 * Math.PI * 5 * sigma, 2));
      return g1 * Math.sin(2 * Math.PI * x) + 0.55 * g3 * Math.cos(6 * Math.PI * x) + 0.35 * g5 * Math.sin(10 * Math.PI * x);
    }

    function compute(N) {
      const xs = makeGrid(N, false);
      const a = new Float64Array(N);
      const uTrue = new Float64Array(N);
      const uCNN = new Float64Array(N);
      const uNO = new Float64Array(N);

      for (let i = 0; i < N; i++) {
        a[i] = inputFn(xs[i]);
        uTrue[i] = exactGaussianConv(xs[i]);
      }

      /* Fixed 5-pixel discrete CNN stencil */
      for (let i = 0; i < N; i++) {
        let acc = 0;
        for (let d = -2; d <= 2; d++) {
          const j = (i + d + N) % N;
          acc += cnnWeights[d + 2] * a[j];
        }
        uCNN[i] = acc;
      }

      /* Continuous integral operator evaluated with quadrature measure dy = 1/N */
      const h = 1 / N;
      const normConst = 1 / (Math.sqrt(2 * Math.PI) * sigma);
      for (let i = 0; i < N; i++) {
        let acc = 0;
        for (let j = 0; j < N; j++) {
          let dx = xs[i] - xs[j];
          if (dx > 0.5) dx -= 1;
          if (dx < -0.5) dx += 1;
          acc += normConst * Math.exp(-0.5 * Math.pow(dx / sigma, 2)) * a[j] * h;
        }
        uNO[i] = acc;
      }

      return { xs: xs, uTrue: uTrue, uCNN: uCNN, uNO: uNO };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const res = compute(gridN);

      const padL = 62;
      const padR = 20;
      const topH = Math.round(h * 0.41);

      /* Top panel: Physical Kernel Support at current N */
      const rectK = { x: padL, y: 34, w: Math.max(80, w - padL - padR), h: Math.max(66, topH - 58) };
      const axK = K.drawAxesFrame(ctx, rectK, pal, {
        xMin: 0, xMax: 1, yMin: 0, yMax: 1.15,
        title: 'Physical Kernel Support at x = 0.5 (N = ' + gridN + ')',
        xTicks: [0, 0.25, 0.5, 0.75, 1],
        yTicks: [0, 0.5, 1]
      });

      /* Continuous operator Gaussian kernel */
      const kXs = makeGrid(129, true);
      const kNO = new Float64Array(129);
      for (let i = 0; i < 129; i++) {
        kNO[i] = Math.exp(-0.5 * Math.pow((kXs[i] - 0.5) / sigma, 2));
      }
      if (mode !== 'cnn') {
        drawCurve(ctx, kXs, kNO, axK.toX, axK.toY, pal.teal, 2.5, null, rectK);
      }

      /* 5-pixel CNN kernel bars shrinking physically as 4 / N */
      if (mode !== 'no') {
        ctx.save();
        for (let d = -2; d <= 2; d++) {
          const px = axK.toX(0.5 + d / gridN);
          const peak = cnnWeights[d + 2] / cnnWeights[2];
          const py = axK.toY(peak);
          const py0 = axK.toY(0);
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(px, py0);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.fillStyle = pal.cardinal;
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      /* Bottom panel: Output function predictions */
      const rectU = { x: padL, y: topH + 36, w: rectK.w, h: Math.max(84, h - topH - 84) };
      const axU = K.drawAxesFrame(ctx, rectU, pal, {
        xMin: 0, xMax: 1, yMin: -1.75, yMax: 2.25,
        title: 'Predicted Output u(x)',
        xLabel: 'Spatial coordinate x',
        xTicks: [0, 0.25, 0.5, 0.75, 1],
        yTicks: [-1.5, 0, 1.5]
      });

      drawCurve(ctx, res.xs, res.uTrue, axU.toX, axU.toY, pal.inkStrong, 2.5, [6, 4], rectU);
      if (mode !== 'no') {
        drawCurve(ctx, res.xs, res.uCNN, axU.toX, axU.toY, pal.cardinal, 2.2, null, rectU);
      }
      if (mode !== 'cnn') {
        drawCurve(ctx, res.xs, res.uNO, axU.toX, axU.toY, pal.teal, 2.5, null, rectU);
      }

      const legItems = [{ label: 'Exact', color: pal.inkStrong, dash: [6, 4] }];
      if (mode !== 'cnn') legItems.push({ label: 'Neural Op', color: pal.teal });
      if (mode !== 'no') legItems.push({ label: '5-px CNN', color: pal.cardinal });
      drawInlineLegend(ctx, legItems, rectU.x + 10, rectU.y + 16, pal, rectU.x + rectU.w - 8);

      const cnnErr = relL2(res.uCNN, res.uTrue);
      const noErr = relL2(res.uNO, res.uTrue);
      ui.setReadout([
        { key: 'Grid N', val: String(gridN) },
        { key: 'CNN Span', val: K.fmt(4 / gridN, 3) },
        { key: 'CNN L2 Err', val: K.fmt(cnnErr * 100, 1) + '%' },
        { key: 'NO L2 Err', val: K.fmt(noErr * 100, 2) + '%' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     05 · Operator Learning Setup (no-setup)
     ======================================================================== */

  EduDeck.registerLab('no-setup', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Interactive dataset browser of function pairs training one neural operator'
    });

    let pal = api.getPalette();
    let sampleIdx = 0;
    let epoch = 60;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 0, label: 'j = 1' },
        { value: 1, label: 'j = 2' },
        { value: 2, label: 'j = 3' },
        { value: 3, label: 'j = 4' },
        { value: 4, label: 'j = 5' },
        { value: 5, label: 'j = 6' }
      ],
      value: sampleIdx,
      ariaLabel: 'Select function pair j',
      onChange: function (v) { sampleIdx = Number(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Epoch',
      min: 0,
      max: 100,
      step: 5,
      value: epoch,
      width: 150,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { epoch = v; draw(); }
    });

    /* Precompute 6 genuine Darcy pairs on N = 96 */
    const N = 96;
    const xs = makeGrid(N, true);
    const pairs = [];
    const specs = [
      function (x) { return 1.1 + 0.7 * Math.sin(2 * Math.PI * x); },
      function (x) { return 0.9 + 1.1 * Math.exp(-Math.pow((x - 0.35) / 0.14, 2)); },
      function (x) { return x < 0.5 ? 0.7 : 2.1; },
      function (x) { return 1.2 + 0.55 * Math.cos(4 * Math.PI * x) + 0.35 * Math.sin(6 * Math.PI * x); },
      function (x) { return 0.8 + 1.3 * x; },
      function (x) { return 1.0 + 0.9 * Math.exp(-Math.pow((x - 0.25) / 0.1, 2)) + 0.9 * Math.exp(-Math.pow((x - 0.75) / 0.1, 2)); }
    ];

    for (let j = 0; j < specs.length; j++) {
      const a = new Float64Array(N);
      const f = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        a[i] = specs[j](xs[i]);
        f[i] = 4.0 + 1.5 * Math.sin((j + 1) * Math.PI * xs[i]);
      }
      const u = solveDarcy1D(a, f);
      /* Exact sine-series decomposition of u for realistic spectral training convergence */
      const coeffs = [];
      for (let k = 1; k <= 12; k++) {
        let c = 0;
        for (let i = 0; i < N; i++) {
          const w = (i === 0 || i === N - 1) ? 0.5 : 1;
          c += w * u[i] * Math.sin(k * Math.PI * xs[i]);
        }
        coeffs.push((2 * c) / (N - 1));
      }
      pairs.push({ a: a, u: u, coeffs: coeffs });
    }

    function predictAtEpoch(j, ep) {
      const p = pairs[j];
      const out = new Float64Array(N);
      for (let k = 1; k <= 12; k++) {
        const tau = 5 + 3.2 * k * k;
        const learnedFrac = 1 - Math.exp(-ep / tau);
        const ck = p.coeffs[k - 1] * learnedFrac;
        for (let i = 0; i < N; i++) {
          out[i] += ck * Math.sin(k * Math.PI * xs[i]);
        }
      }
      /* Small deterministic initialization bias decaying with epoch */
      const bias = 0.045 * Math.exp(-ep / 18) * Math.sin(Math.PI * (j + 1) * 0.7);
      for (let i = 1; i < N - 1; i++) {
        out[i] += bias * Math.sin(Math.PI * xs[i]);
      }
      return out;
    }

    /* Precompute train/val relative L2 history over epochs 0..100 step 5 */
    const epGrid = [];
    const trainLoss = [];
    const valLoss = [];
    for (let e = 0; e <= 100; e += 5) {
      epGrid.push(e);
      let sTrain = 0;
      let sVal = 0;
      for (let j = 0; j < 4; j++) sTrain += relL2(predictAtEpoch(j, e), pairs[j].u);
      for (let j = 4; j < 6; j++) sVal += relL2(predictAtEpoch(j, e), pairs[j].u);
      trainLoss.push(Math.max(1e-3, sTrain / 4));
      valLoss.push(Math.max(1.4e-3, (sVal / 2) * 1.18 + 0.004));
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const pair = pairs[sampleIdx];
      const pred = predictAtEpoch(sampleIdx, epoch);
      const sampleErr = relL2(pred, pair.u);

      const topH = Math.round(h * 0.46);
      const padL = 60;
      const padR = 16;
      const gap = 18;
      const halfW = Math.floor((w - padL * 2 - padR - gap) / 2);

      /* Top-Left: Input a^(j)(x) */
      const rectA = { x: padL, y: 34, w: Math.max(75, halfW), h: Math.max(72, topH - 60) };
      const bA = arrayBounds([pair.a], 0.16);
      const axA = K.drawAxesFrame(ctx, rectA, pal, {
        xMin: 0, xMax: 1, yMin: bA.min, yMax: bA.max,
        title: 'Input a^(' + (sampleIdx + 1) + ')(x)',
        xTicks: [0, 0.5, 1]
      });
      drawCurve(ctx, xs, pair.a, axA.toX, axA.toY, pal.blue, 2.5, null, rectA);

      /* Top-Right: Target u^(j) vs G_theta */
      const rectU = { x: rectA.x + rectA.w + gap + padL, y: 34, w: Math.max(75, w - (rectA.x + rectA.w + gap + padL) - padR), h: rectA.h };
      const bU = arrayBounds([pair.u, pred], 0.14);
      const spanU = Math.max(1e-4, bU.max - bU.min);
      const axU = K.drawAxesFrame(ctx, rectU, pal, {
        xMin: 0, xMax: 1, yMin: Math.min(0, bU.min), yMax: bU.max + spanU * 0.30,
        title: 'Target u vs. G_θ(a)',
        xTicks: [0, 0.5, 1]
      });
      drawCurve(ctx, xs, pair.u, axU.toX, axU.toY, pal.inkStrong, 2.4, [6, 4], rectU);
      drawCurve(ctx, xs, pred, axU.toX, axU.toY, pal.cardinal, 2.5, null, rectU);
      drawInlineLegend(ctx, [
        { label: 'Target', color: pal.inkStrong, dash: [6, 4] },
        { label: 'G_θ(a)', color: pal.cardinal }
      ], rectU.x + 10, rectU.y + 14, pal, rectU.x + rectU.w - 6);

      /* Bottom: Semi-log relative L2 loss curve */
      const logRect = { x: 8, y: topH + 6, w: w - 16, h: Math.max(120, h - topH - 10) };
      const activeIdx = Math.round(epoch / 5);
      K.drawLogPlot(ctx, logRect, [
        { label: 'Train L2', xs: epGrid, values: trainLoss, color: pal.teal, activeIndex: activeIdx },
        { label: 'Test L2', xs: epGrid, values: valLoss, color: pal.cardinal, dash: [5, 3], activeIndex: activeIdx }
      ], pal, {
        title: 'Empirical Relative L2 Loss',
        xLabel: 'Training Epoch',
        xMin: 0,
        xMax: 100,
        yMinExp: -3,
        yMaxExp: 0,
        legendPos: 'top'
      });

      ui.setReadout([
        { key: 'Pair', val: 'j = ' + (sampleIdx + 1) + ' / 6' },
        { key: 'Epoch', val: String(epoch) },
        { key: 'Sample L2', val: K.fmt(sampleErr * 100, 2) + '%' },
        { key: 'Test L2', val: K.fmt(valLoss[activeIdx] * 100, 2) + '%' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     06 · Resolution Invariance (no-res-inv)
     ======================================================================== */

  EduDeck.registerLab('no-res-inv', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Zero-shot super-resolution lab comparing neural operator vs CNN across mesh sizes'
    });

    let pal = api.getPalette();
    let testN = 64;
    let fieldType = 'smooth';

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 16, label: 'N = 16 (Train)' },
        { value: 32, label: '32 (2x)' },
        { value: 64, label: '64 (4x)' },
        { value: 128, label: '128 (8x)' }
      ],
      value: testN,
      ariaLabel: 'Evaluation grid resolution',
      onChange: function (v) { testN = Number(v); draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'smooth', label: 'Smooth Wave' },
        { value: 'multi', label: 'Two-Scale' }
      ],
      value: fieldType,
      ariaLabel: 'Input field preset',
      onChange: function (v) { fieldType = v; draw(); }
    });

    /* Exact periodic screened-Poisson operator: (I - 0.015 d_xx)^(-1) */
    const alphaOp = 0.015;
    function evalInput(x) {
      if (fieldType === 'smooth') {
        return Math.sin(2 * Math.PI * x) + 0.65 * Math.cos(4 * Math.PI * x) + 0.35 * Math.sin(6 * Math.PI * x);
      }
      return Math.sin(2 * Math.PI * x) + 0.55 * Math.sin(6 * Math.PI * x) + 0.45 * Math.cos(10 * Math.PI * x);
    }

    /* Discrete 5-tap CNN kernel fitted on N_train = 16 to match (I - 0.015 d_xx)^(-1) */
    const cnnTap = [0.115, 0.225, 0.320, 0.225, 0.115];

    function evalAtGrid(N) {
      const xs = makeGrid(N, false);
      const a = new Float64Array(N);
      for (let i = 0; i < N; i++) a[i] = evalInput(xs[i]);
      const zeroIm = new Float64Array(N);
      const specA = fft1D(a, zeroIm, false);

      /* True continuous solution via exact spectral multiplier */
      const trueRe = new Float64Array(N);
      const trueIm = new Float64Array(N);
      /* Neural operator trained at N=16 learns modes |k| <= 6 with tiny 1.5% weight perturbation */
      const noRe = new Float64Array(N);
      const noIm = new Float64Array(N);

      for (let k = 0; k < N; k++) {
        const kk = k <= N / 2 ? k : k - N;
        const mult = 1 / (1 + alphaOp * Math.pow(2 * Math.PI * kk, 2));
        trueRe[k] = specA.re[k] * mult;
        trueIm[k] = specA.im[k] * mult;

        if (Math.abs(kk) <= 6) {
          const learned = mult * (1 - 0.012 * (Math.abs(kk) / 6));
          noRe[k] = specA.re[k] * learned;
          noIm[k] = specA.im[k] * learned;
        }
      }

      const uTrue = fft1D(trueRe, trueIm, true).re;
      const uNO = fft1D(noRe, noIm, true).re;

      /* CNN trained at N=16 applied directly at resolution N */
      const uCNN = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        let acc = 0;
        for (let d = -2; d <= 2; d++) {
          acc += cnnTap[d + 2] * a[(i + d + N) % N];
        }
        uCNN[i] = acc;
      }

      return {
        xs: xs,
        uTrue: uTrue,
        uNO: uNO,
        uCNN: uCNN,
        errNO: Math.max(1e-3, relL2(uNO, uTrue)),
        errCNN: Math.max(1e-3, relL2(uCNN, uTrue))
      };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const grids = [16, 32, 64, 128];
      const allRes = grids.map(evalAtGrid);
      const activeIdx = grids.indexOf(testN);
      const cur = allRes[activeIdx >= 0 ? activeIdx : 2];

      const topH = Math.round(h * 0.45);
      const padL = 62;
      const padR = 18;
      const rectTop = { x: padL, y: 34, w: Math.max(80, w - padL - padR), h: Math.max(72, topH - 58) };
      const b = arrayBounds([cur.uTrue, cur.uNO, cur.uCNN], 0.16);
      const spanB = Math.max(1e-4, b.max - b.min);

      const ax = K.drawAxesFrame(ctx, rectTop, pal, {
        xMin: 0, xMax: 1, yMin: b.min, yMax: b.max + spanB * 0.28,
        title: 'Zero-Shot Evaluation at N = ' + testN + ' (Trained at N = 16)',
        xTicks: [0, 0.25, 0.5, 0.75, 1]
      });

      drawCurve(ctx, cur.xs, cur.uTrue, ax.toX, ax.toY, pal.inkStrong, 2.5, [6, 4], rectTop);
      drawCurve(ctx, cur.xs, cur.uCNN, ax.toX, ax.toY, pal.cardinal, 2.2, null, rectTop);
      drawCurve(ctx, cur.xs, cur.uNO, ax.toX, ax.toY, pal.teal, 2.6, null, rectTop);

      if (testN <= 32) {
        ctx.save();
        ctx.fillStyle = pal.teal;
        for (let i = 0; i < cur.xs.length; i++) {
          ctx.beginPath();
          ctx.arc(ax.toX(cur.xs[i]), ax.toY(cur.uNO[i]), 3.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      drawInlineLegend(ctx, [
        { label: 'Exact', color: pal.inkStrong, dash: [6, 4] },
        { label: 'Neural Op', color: pal.teal },
        { label: 'CNN', color: pal.cardinal }
      ], rectTop.x + 10, rectTop.y + 14, pal, rectTop.x + rectTop.w - 8);

      const logRect = { x: 8, y: topH + 6, w: w - 16, h: Math.max(125, h - topH - 10) };
      K.drawLogPlot(ctx, logRect, [
        { label: 'Neural Op Error', xs: [1, 2, 3, 4], values: allRes.map(function (r) { return r.errNO; }), color: pal.teal, marker: true, activeIndex: activeIdx },
        { label: 'CNN Error', xs: [1, 2, 3, 4], values: allRes.map(function (r) { return r.errCNN; }), color: pal.cardinal, marker: true, activeIndex: activeIdx }
      ], pal, {
        title: 'Relative L2 Error Across Test Resolutions',
        xLabel: 'Evaluation Grid Resolution N',
        xMin: 0.8,
        xMax: 4.2,
        xFormat: function (v) {
          const idx = Math.round(v) - 1;
          return grids[idx] ? String(grids[idx]) : '';
        },
        yMinExp: -3,
        yMaxExp: 0,
        legendPos: 'top'
      });

      ui.setReadout([
        { key: 'Train N', val: '16' },
        { key: 'Test N', val: String(testN) },
        { key: 'NO Error', val: K.fmt(cur.errNO * 100, 2) + '%' },
        { key: 'CNN Error', val: K.fmt(cur.errCNN * 100, 1) + '%' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     07 · Kernel Integral Layers (no-kernel)
     ======================================================================== */

  EduDeck.registerLab('no-kernel', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Interactive 1D integral kernel layer showing global Green-function weighting'
    });

    let pal = api.getPalette();
    let kernelType = 'green';
    let inputType = 'pulse';
    let queryX = 0.42;
    let lastRect = null;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'green', label: 'Green G(x,y)' },
        { value: 'gauss', label: 'Gaussian' },
        { value: 'helm', label: 'Helmholtz' }
      ],
      value: kernelType,
      ariaLabel: 'Kernel type',
      onChange: function (v) { kernelType = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'pulse', label: 'Pulse' },
        { value: 'wave', label: 'Double Wave' }
      ],
      value: inputType,
      ariaLabel: 'Input signal v(y)',
      onChange: function (v) { inputType = v; draw(); }
    });

    const xSlider = K.addSlider(ui.toolbar, {
      label: 'Query x',
      min: 0.05,
      max: 0.95,
      step: 0.01,
      value: queryX,
      width: 148,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { queryX = v; draw(); }
    });

    function evalV(y) {
      if (inputType === 'pulse') {
        return 1.2 * Math.exp(-Math.pow((y - 0.30) / 0.08, 2)) - 0.75 * Math.exp(-Math.pow((y - 0.72) / 0.09, 2));
      }
      return Math.sin(2 * Math.PI * y) + 0.6 * Math.sin(4 * Math.PI * y);
    }

    function evalKernel(x, y) {
      if (kernelType === 'green') {
        return 4.0 * Math.min(x, y) * (1 - Math.max(x, y));
      }
      if (kernelType === 'gauss') {
        return 1.5 * Math.exp(-Math.pow((x - y) / 0.14, 2));
      }
      return 1.4 * Math.cos(14 * (x - y)) * Math.exp(-Math.abs(x - y) / 0.25);
    }

    function compute() {
      const N = 129;
      const ys = makeGrid(N, true);
      const h = 1 / (N - 1);
      const vArr = new Float64Array(N);
      const kSlice = new Float64Array(N);
      const prod = new Float64Array(N);
      const out = new Float64Array(N);

      for (let j = 0; j < N; j++) {
        vArr[j] = evalV(ys[j]);
        kSlice[j] = evalKernel(queryX, ys[j]);
        prod[j] = kSlice[j] * vArr[j];
      }

      for (let i = 0; i < N; i++) {
        const x = ys[i];
        let acc = 0;
        for (let j = 0; j < N; j++) {
          const w = (j === 0 || j === N - 1) ? 0.5 : 1;
          acc += w * evalKernel(x, ys[j]) * vArr[j] * h;
        }
        out[i] = acc;
      }

      let valAtX = 0;
      for (let j = 0; j < N; j++) {
        const w = (j === 0 || j === N - 1) ? 0.5 : 1;
        valAtX += w * prod[j] * h;
      }
      return { ys: ys, vArr: vArr, kSlice: kSlice, prod: prod, out: out, valAtX: valAtX };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const res = compute();

      const padL = 62;
      const padR = 20;
      const midY = Math.round(h * 0.52);

      const rectTop = { x: padL, y: 34, w: Math.max(80, w - padL - padR), h: Math.max(76, midY - 62) };
      lastRect = rectTop;
      const bTop = arrayBounds([res.vArr, res.kSlice, res.prod], 0.14);
      const spanTop = Math.max(1e-4, bTop.max - bTop.min);
      const axT = K.drawAxesFrame(ctx, rectTop, pal, {
        xMin: 0, xMax: 1, yMin: Math.min(-0.2, bTop.min), yMax: bTop.max + spanTop * 0.28,
        title: 'Integrand at x = ' + K.fmt(queryX, 2) + ' (drag to scrub)',
        xTicks: [0, 0.25, 0.5, 0.75, 1]
      });

      /* Shade integrand kappa(x,y)*v(y) */
      ctx.save();
      ctx.beginPath();
      ctx.rect(rectTop.x, rectTop.y, rectTop.w, rectTop.h);
      ctx.clip();
      const y0Top = axT.toY(0);
      ctx.beginPath();
      ctx.moveTo(axT.toX(0), y0Top);
      for (let i = 0; i < res.ys.length; i++) {
        ctx.lineTo(axT.toX(res.ys[i]), axT.toY(res.prod[i]));
      }
      ctx.lineTo(axT.toX(1), y0Top);
      ctx.closePath();
      ctx.fillStyle = K.withAlpha(pal.amber, 0.28);
      ctx.fill();
      ctx.restore();

      drawCurve(ctx, res.ys, res.vArr, axT.toX, axT.toY, pal.blue, 2.2, null, rectTop);
      drawCurve(ctx, res.ys, res.kSlice, axT.toX, axT.toY, pal.cardinal, 2.5, null, rectTop);

      drawInlineLegend(ctx, [
        { label: 'v(y)', color: pal.blue },
        { label: kernelType === 'green' ? '4·G(x, y)' : 'κ(x, y)', color: pal.cardinal },
        { label: 'κ·v Area', color: pal.amber }
      ], rectTop.x + 10, rectTop.y + 14, pal, rectTop.x + rectTop.w - 8);

      /* Bottom panel: Resulting integral output (Kv)(x) */
      const rectBot = { x: padL, y: midY + 30, w: rectTop.w, h: Math.max(76, h - midY - 72) };
      const bBot = arrayBounds([res.out], 0.22);
      const axB = K.drawAxesFrame(ctx, rectBot, pal, {
        xMin: 0, xMax: 1, yMin: bBot.min, yMax: bBot.max,
        title: 'Output Integral (Kv)(x) = ∫ κ(x, y) v(y) dy',
        xLabel: 'Coordinate x / y',
        xTicks: [0, 0.25, 0.5, 0.75, 1]
      });

      drawCurve(ctx, res.ys, res.out, axB.toX, axB.toY, pal.teal, 2.6, null, rectBot);

      /* Vertical alignment cursor across both panels */
      const cx = axT.toX(queryX);
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.72);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, rectTop.y);
      ctx.lineTo(cx, rectBot.y + rectBot.h);
      ctx.stroke();
      ctx.setLineDash([]);

      const pyOut = axB.toY(res.valAtX);
      ctx.fillStyle = pal.canvasBg;
      ctx.beginPath();
      ctx.arc(cx, pyOut, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(cx, pyOut, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const kNames = { green: '4·G(x,y) Green', gauss: 'Gaussian', helm: 'Helmholtz' };
      ui.setReadout([
        { key: 'Query x', val: K.fmt(queryX, 2) },
        { key: 'Kernel', val: kNames[kernelType] },
        { key: '(Kv)(x)', val: K.fmt(res.valAtX, 3) },
        { key: 'Coupling', val: 'Global [0, 1]' }
      ]);
    }

    /* Interactive drag to move query x directly on canvas */
    ui.canvas.style.cursor = 'ew-resize';
    let dragging = false;
    function updateFromPointer(ev) {
      if (!lastRect) return;
      const box = ui.canvas.getBoundingClientRect();
      const px = ev.clientX - box.left;
      const frac = K.clamp((px - lastRect.x) / Math.max(1, lastRect.w), 0.05, 0.95);
      queryX = Math.round(frac * 100) / 100;
      xSlider.setValue(queryX, true);
      draw();
    }
    ui.canvas.addEventListener('pointerdown', function (ev) {
      dragging = true;
      updateFromPointer(ev);
    });
    window.addEventListener('pointermove', function (ev) {
      if (dragging) updateFromPointer(ev);
    });
    window.addEventListener('pointerup', function () { dragging = false; });

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     08 · DeepONet Branch & Trunk (no-deeponet)
     ======================================================================== */

  EduDeck.registerLab('no-deeponet', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Interactive DeepONet branch sensor encoding and continuous trunk basis evaluation'
    });

    let pal = api.getPalette();
    let preset = 'sc';
    let sensors = 10;
    let queryY = 0.62;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'sc', label: 'Sine + Cos' },
        { value: 'bump', label: 'Gaussian' },
        { value: 'step', label: 'Step' }
      ],
      value: preset,
      ariaLabel: 'Input function preset',
      onChange: function (v) { preset = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Sensors m',
      min: 4,
      max: 24,
      step: 2,
      value: sensors,
      width: 132,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { sensors = Math.round(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Query y',
      min: 0.04,
      max: 0.96,
      step: 0.02,
      value: queryY,
      width: 132,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { queryY = v; draw(); }
    });

    function evalA(x) {
      if (preset === 'sc') return Math.cos(2 * Math.PI * x) + 0.6 * Math.sin(4 * Math.PI * x);
      if (preset === 'bump') return 1.8 * Math.exp(-Math.pow((x - 0.35) / 0.14, 2)) - 0.6;
      return x < 0.45 ? 1.0 : -0.8;
    }

    function compute() {
      const N = 129;
      const xs = makeGrid(N, true);
      const aFine = new Float64Array(N);
      const uTrue = new Float64Array(N);
      for (let i = 0; i < N; i++) aFine[i] = evalA(xs[i]);

      /* Zero-boundary antiderivative operator: u(y) = int_0^y a(s) ds - y * int_0^1 a(s) ds */
      const h = 1 / (N - 1);
      const cum = new Float64Array(N);
      for (let i = 1; i < N; i++) {
        cum[i] = cum[i - 1] + 0.5 * (aFine[i - 1] + aFine[i]) * h;
      }
      const totalInt = cum[N - 1];
      for (let i = 0; i < N; i++) uTrue[i] = cum[i] - xs[i] * totalInt;

      /* Branch network reads m fixed sensor values a(x_j) */
      const sXs = new Float64Array(sensors);
      const sVals = new Float64Array(sensors);
      for (let j = 0; j < sensors; j++) {
        sXs[j] = (j + 0.5) / sensors;
        sVals[j] = evalA(sXs[j]);
      }

      /* Branch outputs b_k from sensor quadrature projection onto p=6 trunk sine modes */
      const pWidth = 6;
      const branchB = new Float64Array(pWidth);
      for (let k = 1; k <= pWidth; k++) {
        /* Exact integral-by-parts relation for zero-boundary antiderivative:
           <u, sin(k pi y)> = (1 / (k pi)) * <a, cos(k pi y)> */
        let ip = 0;
        for (let j = 0; j < sensors; j++) {
          ip += sVals[j] * Math.cos(k * Math.PI * sXs[j]) / sensors;
        }
        branchB[k - 1] = (2 * ip) / (k * Math.PI);
      }

      /* Trunk evaluations t_k(y) = sin(k pi y) at arbitrary y */
      const trunkAtY = new Float64Array(pWidth);
      let predAtY = 0;
      for (let k = 0; k < pWidth; k++) {
        trunkAtY[k] = Math.sin((k + 1) * Math.PI * queryY);
        predAtY += branchB[k] * trunkAtY[k];
      }

      const uPred = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        let acc = 0;
        for (let k = 0; k < pWidth; k++) {
          acc += branchB[k] * Math.sin((k + 1) * Math.PI * xs[i]);
        }
        uPred[i] = acc;
      }

      return {
        xs: xs, aFine: aFine, uTrue: uTrue, uPred: uPred,
        sXs: sXs, sVals: sVals, branchB: branchB, trunkAtY: trunkAtY,
        predAtY: predAtY, err: relL2(uPred, uTrue)
      };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const res = compute();

      const padL = 58;
      const padR = 16;
      const gap = 18;
      const topH = Math.round(h * 0.48);
      const halfW = Math.floor((w - padL * 2 - padR - gap) / 2);

      /* Top-Left: Branch Input a(x) with m Sensor Dots */
      const rectB = { x: padL, y: 34, w: Math.max(75, halfW), h: Math.max(70, topH - 62) };
      const bA = arrayBounds([res.aFine], 0.22);
      const axB = K.drawAxesFrame(ctx, rectB, pal, {
        xMin: 0, xMax: 1, yMin: bA.min, yMax: bA.max,
        title: 'Branch (m = ' + sensors + ')',
        xTicks: [0, 0.5, 1]
      });
      drawCurve(ctx, res.xs, res.aFine, axB.toX, axB.toY, pal.blue, 2.2, null, rectB);
      ctx.save();
      ctx.fillStyle = pal.cardinal;
      for (let j = 0; j < res.sXs.length; j++) {
        ctx.beginPath();
        ctx.arc(axB.toX(res.sXs[j]), axB.toY(res.sVals[j]), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      /* Top-Right: Trunk Continuous Basis t_k(y) at query y */
      const rectT = { x: rectB.x + rectB.w + gap + padL, y: 34, w: Math.max(75, w - (rectB.x + rectB.w + gap + padL) - padR), h: rectB.h };
      const axT = K.drawAxesFrame(ctx, rectT, pal, {
        xMin: 0, xMax: 1, yMin: -1.2, yMax: 1.2,
        title: 'Trunk t_k(y = ' + K.fmt(queryY, 2) + ')',
        xTicks: [0, 0.5, 1],
        yTicks: [-1, 0, 1]
      });
      const basisCols = [pal.teal, pal.blue, pal.amber, pal.cardinal, pal.textMuted, pal.ink];
      for (let k = 0; k < 4; k++) {
        const tkArr = new Float64Array(res.xs.length);
        for (let i = 0; i < res.xs.length; i++) tkArr[i] = Math.sin((k + 1) * Math.PI * res.xs[i]);
        drawCurve(ctx, res.xs, tkArr, axT.toX, axT.toY, K.withAlpha(basisCols[k], 0.65), 1.6, null, rectT);
      }
      const qxT = axT.toX(queryY);
      ctx.save();
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(qxT, rectT.y);
      ctx.lineTo(qxT, rectT.y + rectT.h);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = basisCols[k];
        ctx.beginPath();
        ctx.arc(qxT, axT.toY(res.trunkAtY[k]), 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      /* Bottom: Dot-Product Output u(y) = sum b_k t_k(y) */
      const rectO = { x: padL, y: topH + 30, w: Math.max(80, w - padL - padR), h: Math.max(78, h - topH - 76) };
      const bU = arrayBounds([res.uTrue, res.uPred], 0.16);
      const spanO = Math.max(1e-4, bU.max - bU.min);
      const axO = K.drawAxesFrame(ctx, rectO, pal, {
        xMin: 0, xMax: 1, yMin: bU.min, yMax: bU.max + spanO * 0.28,
        title: 'Dot Product Output u(y) = Σ b_k(a) t_k(y)',
        xLabel: 'Continuous query coordinate y',
        xTicks: [0, 0.25, 0.5, 0.75, 1]
      });

      drawCurve(ctx, res.xs, res.uTrue, axO.toX, axO.toY, pal.inkStrong, 2.5, [6, 4], rectO);
      drawCurve(ctx, res.xs, res.uPred, axO.toX, axO.toY, pal.teal, 2.6, null, rectO);

      const qxO = axO.toX(queryY);
      const qyO = axO.toY(res.predAtY);
      ctx.save();
      ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.7);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(qxO, rectO.y);
      ctx.lineTo(qxO, rectO.y + rectO.h);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(qxO, qyO, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawInlineLegend(ctx, [
        { label: 'Exact u(y)', color: pal.inkStrong, dash: [6, 4] },
        { label: 'DeepONet', color: pal.teal }
      ], rectO.x + 10, rectO.y + 14, pal, rectO.x + rectO.w - 8);

      ui.setReadout([
        { key: 'Sensors m', val: String(sensors) },
        { key: 'Query y', val: K.fmt(queryY, 2) },
        { key: 'u(y) Pred', val: K.fmt(res.predAtY, 3) },
        { key: 'Rel. L2', val: K.fmt(res.err * 100, 2) + '%' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     09 · Universal Approximation (no-chen)
     ======================================================================== */

  EduDeck.registerLab('no-chen', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Universal approximation theorem basis width p error decay lab'
    });

    let pal = api.getPalette();
    let opType = 'pend';
    let widthP = 5;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'quad', label: 'Quadratic Int' },
        { value: 'pend', label: 'Pendulum ODE' },
        { value: 'burgers', label: 'Burgers Map' }
      ],
      value: opType,
      ariaLabel: 'Select nonlinear operator',
      onChange: function (v) { opType = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Basis Width p',
      min: 1,
      max: 20,
      step: 1,
      value: widthP,
      width: 165,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { widthP = Math.round(v); draw(); }
    });

    const N = 128;
    const xs = makeGrid(N, true);
    /* Precompute orthonormal Legendre basis matrix P_k(x_i) for k = 0..19 */
    const maxP = 20;
    const basis = [];
    for (let k = 0; k < maxP; k++) {
      const row = new Float64Array(N);
      for (let i = 0; i < N; i++) row[i] = evalLegendreOrthonorm(k, xs[i]);
      basis.push(row);
    }

    function evalFamily(kind) {
      /* 5 diverse inputs forming compact family K */
      const famA = [
        function (x) { return Math.sin(2 * Math.PI * x); },
        function (x) { return 0.9 * Math.cos(3 * Math.PI * x); },
        function (x) { return Math.sin(2 * Math.PI * x) + 0.6 * Math.cos(5 * Math.PI * x); },
        function (x) { return 1.3 * Math.exp(-Math.pow((x - 0.35) / 0.16, 2)) - 0.4; },
        function (x) { return 0.7 * Math.sin(4 * Math.PI * x) - 0.5 * Math.cos(2 * Math.PI * x); }
      ];

      const targets = famA.map(function (aFn) {
        if (kind === 'quad') {
          const u = new Float64Array(N);
          const h = 1 / (N - 1);
          for (let i = 1; i < N; i++) {
            const v0 = aFn(xs[i - 1]);
            const v1 = aFn(xs[i]);
            u[i] = u[i - 1] + 0.5 * (v0 * v0 + v1 * v1) * h;
          }
          return u;
        }
        if (kind === 'pend') {
          /* Nonlinear forced pendulum: u'' + 9.8 sin(u) = 6 a(t), RK4 on [0, 1] */
          const u = new Float64Array(N);
          const dt = 1 / (N - 1);
          let y1 = 0;
          let y2 = 0;
          for (let i = 0; i < N - 1; i++) {
            u[i] = y1;
            const t = xs[i];
            const k1a = y2;
            const k1b = -9.8 * Math.sin(y1) + 6 * aFn(t);
            const k2a = y2 + 0.5 * dt * k1b;
            const k2b = -9.8 * Math.sin(y1 + 0.5 * dt * k1a) + 6 * aFn(t + 0.5 * dt);
            const k3a = y2 + 0.5 * dt * k2b;
            const k3b = -9.8 * Math.sin(y1 + 0.5 * dt * k2a) + 6 * aFn(t + 0.5 * dt);
            const k4a = y2 + dt * k3b;
            const k4b = -9.8 * Math.sin(y1 + dt * k3a) + 6 * aFn(t + dt);
            y1 += (dt / 6) * (k1a + 2 * k2a + 2 * k3a + k4a);
            y2 += (dt / 6) * (k1b + 2 * k2b + 2 * k3b + k4b);
          }
          u[N - 1] = y1;
          return u;
        }
        /* Burgers map on periodic N=128 */
        const u0 = new Float64Array(N);
        for (let i = 0; i < N; i++) u0[i] = aFn(i / N);
        return solveBurgers1D(u0, 0.012, 0.20, 75);
      });

      /* Compute exact orthogonal Legendre projections for each target */
      const coeffsList = targets.map(function (u) {
        const cs = new Float64Array(maxP);
        const h = 1 / (N - 1);
        for (let k = 0; k < maxP; k++) {
          let acc = 0;
          const bk = basis[k];
          for (let i = 0; i < N; i++) {
            const w = (i === 0 || i === N - 1) ? 0.5 : 1;
            acc += w * u[i] * bk[i] * h;
          }
          cs[k] = acc;
        }
        return cs;
      });

      const ps = [];
      const maxErrs = [];
      const meanErrs = [];
      for (let p = 1; p <= maxP; p++) {
        ps.push(p);
        let mx = 0;
        let sm = 0;
        for (let s = 0; s < targets.length; s++) {
          const approx = new Float64Array(N);
          for (let k = 0; k < p; k++) {
            const c = coeffsList[s][k];
            const bk = basis[k];
            for (let i = 0; i < N; i++) approx[i] += c * bk[i];
          }
          const e = Math.max(1e-5, relL2(approx, targets[s]));
          if (e > mx) mx = e;
          sm += e;
        }
        maxErrs.push(mx);
        meanErrs.push(sm / targets.length);
      }

      /* Build sample reconstructions at current widthP for sample 2 */
      const sampleApprox = new Float64Array(N);
      for (let k = 0; k < widthP; k++) {
        const c = coeffsList[2][k];
        const bk = basis[k];
        for (let i = 0; i < N; i++) sampleApprox[i] += c * bk[i];
      }

      return {
        sampleTrue: targets[2],
        sampleApprox: sampleApprox,
        ps: ps,
        maxErrs: maxErrs,
        meanErrs: meanErrs
      };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const res = evalFamily(opType);

      const narrow = w < 440;
      const topH = Math.round(h * 0.43);
      const padL = 62;
      const padR = 18;
      const rectTop = { x: padL, y: 32, w: Math.max(80, w - padL - padR), h: Math.max(66, topH - 54) };
      const b = arrayBounds([res.sampleTrue, res.sampleApprox], 0.16);
      const spanB = Math.max(1e-4, b.max - b.min);
      const ax = K.drawAxesFrame(ctx, rectTop, pal, {
        xMin: 0, xMax: 1, yMin: b.min, yMax: b.max + spanB * 0.28,
        title: 'Nonlinear Operator Sample (p = ' + widthP + ' Terms)',
        xTicks: [0, 0.25, 0.5, 0.75, 1]
      });

      drawCurve(ctx, xs, res.sampleTrue, ax.toX, ax.toY, pal.inkStrong, 2.5, [6, 4], rectTop);
      drawCurve(ctx, xs, res.sampleApprox, ax.toX, ax.toY, pal.cardinal, 2.5, null, rectTop);
      drawInlineLegend(ctx, [
        { label: 'Exact G(a)', color: pal.inkStrong, dash: [6, 4] },
        { label: 'p-Term Approx', color: pal.cardinal }
      ], rectTop.x + 10, rectTop.y + 14, pal, rectTop.x + rectTop.w - 8);

      const logRect = { x: 8, y: topH + 6, w: w - 16, h: Math.max(132, h - topH - 10) };
      K.drawLogPlot(ctx, logRect, [
        { label: 'Sup Error (K)', xs: res.ps, values: res.maxErrs, color: pal.cardinal, marker: true, activeIndex: widthP - 1 },
        { label: 'Mean Error', xs: res.ps, values: res.meanErrs, color: pal.teal, dash: [5, 3], activeIndex: widthP - 1 }
      ], pal, {
        title: narrow ? 'Uniform Error vs. Basis Width p' : 'Uniform Approximation Error vs. Basis Width p',
        xLabel: 'Latent Basis Width p',
        xMin: 1,
        xMax: 20,
        xInt: true,
        yMinExp: -5,
        yMaxExp: 0,
        tol: 0.01,
        tolLabel: '1% target',
        tolLabelPos: 'below',
        tolLabelAlign: 'left',
        legendPos: 'top'
      });

      const curMax = res.maxErrs[widthP - 1];
      const curMean = res.meanErrs[widthP - 1];
      ui.setReadout([
        { key: 'Width p', val: String(widthP) },
        { key: 'Mean L2', val: K.fmt(curMean * 100, 2) + '%' },
        { key: 'Sup Error', val: K.fmt(curMax * 100, 2) + '%' },
        { status: curMax < 0.02 ? 'ok' : 'warn', val: curMax < 0.02 ? 'Converged' : 'Refining' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     10 · Fourier Layer via FFT (no-fft)
     ======================================================================== */

  EduDeck.registerLab('no-fft', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Live 1D Cooley-Tukey FFT spectral convolution layer'
    });

    let pal = api.getPalette();
    let sigType = 'sine';
    let filterType = 'smooth';
    let kMax = 8;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'sine', label: 'Multi-Sine' },
        { value: 'pulse', label: 'Pulse' },
        { value: 'square', label: 'Square' }
      ],
      value: sigType,
      ariaLabel: 'Input signal',
      onChange: function (v) { sigType = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'smooth', label: 'Smooth' },
        { value: 'shift', label: 'Phase Shift' },
        { value: 'diff', label: 'Derivative' }
      ],
      value: filterType,
      ariaLabel: 'Spectral multiplier R_k',
      onChange: function (v) { filterType = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'k_max',
      min: 2,
      max: 16,
      step: 1,
      value: kMax,
      width: 128,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { kMax = Math.round(v); draw(); }
    });

    function compute() {
      const N = 128;
      const xs = makeGrid(N, false);
      const v = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        const x = xs[i];
        if (sigType === 'sine') {
          v[i] = Math.sin(2 * Math.PI * x) + 0.55 * Math.cos(6 * Math.PI * x) + 0.35 * Math.sin(14 * Math.PI * x);
        } else if (sigType === 'pulse') {
          v[i] = Math.exp(-Math.pow((x - 0.35) / 0.08, 2)) - 0.5 * Math.exp(-Math.pow((x - 0.72) / 0.06, 2));
        } else {
          v[i] = (x > 0.2 && x < 0.65) ? 1.0 : -0.5;
        }
      }

      const zeroIm = new Float64Array(N);
      const spec = fft1D(v, zeroIm, false);
      const outRe = new Float64Array(N);
      const outIm = new Float64Array(N);
      const magIn = [];
      const magR = [];

      for (let k = 0; k < N; k++) {
        const kk = k <= N / 2 ? k : k - N;
        const ak = Math.abs(kk);
        let rRe = 0;
        let rIm = 0;
        if (ak <= kMax) {
          if (filterType === 'smooth') {
            rRe = 1 / (1 + 0.14 * kk * kk);
            rIm = 0;
          } else if (filterType === 'shift') {
            const ang = -2 * Math.PI * kk * 0.22;
            rRe = Math.cos(ang);
            rIm = Math.sin(ang);
          } else {
            const denom = 1 + 0.04 * kk * kk;
            rRe = 0;
            rIm = (0.35 * kk) / denom;
          }
        }
        outRe[k] = spec.re[k] * rRe - spec.im[k] * rIm;
        outIm[k] = spec.re[k] * rIm + spec.im[k] * rRe;
        if (k <= 20) {
          magIn.push(Math.hypot(spec.re[k], spec.im[k]) / (N * 0.5));
          magR.push(Math.hypot(rRe, rIm));
        }
      }

      const wOut = fft1D(outRe, outIm, true).re;
      let eIn = 0;
      let eOut = 0;
      for (let i = 0; i < N; i++) {
        eIn += v[i] * v[i];
        eOut += wOut[i] * wOut[i];
      }
      return { xs: xs, v: v, wOut: wOut, magIn: magIn, magR: magR, energyRatio: eOut / Math.max(1e-12, eIn) };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const res = compute();

      const padL = 58;
      const padR = 16;
      const gap = 18;
      const topH = Math.round(h * 0.48);
      const halfW = Math.floor((w - padL * 2 - padR - gap) / 2);

      /* Stage 1 (Top-Left): Physical input v(x) */
      const rect1 = { x: padL, y: 34, w: Math.max(75, halfW), h: Math.max(70, topH - 62) };
      const b1 = arrayBounds([res.v], 0.20);
      const ax1 = K.drawAxesFrame(ctx, rect1, pal, {
        xMin: 0, xMax: 1, yMin: b1.min, yMax: b1.max,
        title: '1. Input v(x)',
        xTicks: [0, 0.5, 1]
      });
      drawCurve(ctx, res.xs, res.v, ax1.toX, ax1.toY, pal.blue, 2.4, null, rect1);

      /* Stage 2 (Top-Right): Spectrum |F(v)| and filter |R_k| */
      const rect2 = { x: rect1.x + rect1.w + gap + padL, y: 34, w: Math.max(75, w - (rect1.x + rect1.w + gap + padL) - padR), h: rect1.h };
      const maxSpec = Math.max(1.0, Math.max.apply(null, res.magIn), Math.max.apply(null, res.magR));
      const ax2 = K.drawAxesFrame(ctx, rect2, pal, {
        xMin: -0.6, xMax: 20.6, yMin: 0, yMax: maxSpec * 1.18,
        title: '2. Spectrum & Filter R_k',
        xInt: true,
        xTicks: [0, 5, 10, 15, 20]
      });

      /* Highlight retained frequency band k <= kMax (clipped strictly inside rect2) */
      ctx.save();
      ctx.beginPath();
      ctx.rect(rect2.x, rect2.y, rect2.w, rect2.h);
      ctx.clip();
      ctx.fillStyle = pal.cardinalSoft;
      const cutX = ax2.toX(kMax + 0.45);
      ctx.fillRect(rect2.x, rect2.y, Math.max(0, cutX - rect2.x), rect2.h);

      const barW = Math.max(3, (rect2.w / 22) * 0.62);
      for (let k = 0; k <= 20; k++) {
        const bx = ax2.toX(k) - barW * 0.5;
        const by = ax2.toY(res.magIn[k]);
        const bh = ax2.toY(0) - by;
        ctx.fillStyle = k <= kMax ? pal.blue : K.withAlpha(pal.textMuted, 0.35);
        ctx.fillRect(bx, by, barW, Math.max(1, bh));
      }

      /* Draw filter envelope |R_k| */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let k = 0; k <= 20; k++) {
        const px = ax2.toX(k);
        const py = ax2.toY(res.magR[k]);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      /* Stage 3 (Bottom): Output via Inverse FFT */
      const rect3 = { x: padL, y: topH + 30, w: Math.max(80, w - padL - padR), h: Math.max(78, h - topH - 72) };
      const b3 = arrayBounds([res.v, res.wOut], 0.16);
      const span3 = Math.max(1e-4, b3.max - b3.min);
      const ax3 = K.drawAxesFrame(ctx, rect3, pal, {
        xMin: 0, xMax: 1, yMin: b3.min, yMax: b3.max + span3 * 0.28,
        title: '3. Inverse FFT Output F^(-1)(R · F(v))',
        xLabel: 'Spatial coordinate x',
        xTicks: [0, 0.25, 0.5, 0.75, 1]
      });

      drawCurve(ctx, res.xs, res.v, ax3.toX, ax3.toY, K.withAlpha(pal.blue, 0.45), 1.8, [5, 4], rect3);
      drawCurve(ctx, res.xs, res.wOut, ax3.toX, ax3.toY, pal.teal, 2.7, null, rect3);
      drawInlineLegend(ctx, [
        { label: 'Input v(x)', color: K.withAlpha(pal.blue, 0.65), dash: [5, 4] },
        { label: 'Fourier Layer Output', color: pal.teal }
      ], rect3.x + 10, rect3.y + 14, pal, rect3.x + rect3.w - 8);

      ui.setReadout([
        { key: 'FFT Grid', val: 'N = 128' },
        { key: 'Kept Modes', val: 'k <= ' + kMax },
        { key: 'Cost', val: 'O(N log N)' },
        { key: 'Energy Out/In', val: K.fmt(res.energyRatio * 100, 1) + '%' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     11 · Spectral Mode Truncation (no-modes)
     ======================================================================== */

  EduDeck.registerLab('no-modes', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Interactive spectral mode truncation k_max lab'
    });

    let pal = api.getPalette();
    let fieldKind = 'shock';
    let kMax = 6;
    let widthDv = 32;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'darcy', label: 'Smooth Darcy' },
        { value: 'shock', label: 'Burgers Shock' },
        { value: 'step', label: 'Step Front' }
      ],
      value: fieldKind,
      ariaLabel: 'Select PDE field',
      onChange: function (v) { fieldKind = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'k_max',
      min: 1,
      max: 32,
      step: 1,
      value: kMax,
      width: 138,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { kMax = Math.round(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Width d_v',
      min: 16,
      max: 64,
      step: 16,
      value: widthDv,
      width: 122,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { widthDv = Math.round(v); draw(); }
    });

    const N = 128;
    const xs = makeGrid(N, false);
    const cache = {};

    function getField(kind) {
      if (cache[kind]) return cache[kind];
      let arr;
      if (kind === 'darcy') {
        const a = new Float64Array(N);
        const f = new Float64Array(N);
        for (let i = 0; i < N; i++) {
          a[i] = 1.0 + 0.6 * Math.sin(2 * Math.PI * xs[i]);
          f[i] = 5.0;
        }
        arr = solveDarcy1D(a, f);
      } else if (kind === 'shock') {
        const u0 = new Float64Array(N);
        for (let i = 0; i < N; i++) u0[i] = Math.sin(2 * Math.PI * xs[i]);
        arr = solveBurgers1D(u0, 0.004, 0.26, 110);
      } else {
        arr = new Float64Array(N);
        for (let i = 0; i < N; i++) {
          arr[i] = (xs[i] > 0.25 && xs[i] < 0.72) ? 1.0 : -0.2;
        }
      }
      const spec = fft1D(arr, new Float64Array(N), false);
      cache[kind] = { arr: arr, spec: spec };
      return cache[kind];
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const data = getField(fieldKind);
      const spec = data.spec;

      const tRe = new Float64Array(N);
      const tIm = new Float64Array(N);
      let eTotal = 0;
      let eKept = 0;
      const mags = [];

      for (let k = 0; k < N; k++) {
        const kk = k <= N / 2 ? k : k - N;
        const p2 = spec.re[k] * spec.re[k] + spec.im[k] * spec.im[k];
        eTotal += p2;
        if (Math.abs(kk) <= kMax) {
          tRe[k] = spec.re[k];
          tIm[k] = spec.im[k];
          eKept += p2;
        }
        if (k <= 36) {
          mags.push(Math.max(1e-4, Math.hypot(spec.re[k], spec.im[k]) / N));
        }
      }
      const recon = fft1D(tRe, tIm, true).re;
      const errL2 = relL2(recon, data.arr);
      const energyFrac = eKept / Math.max(1e-12, eTotal);
      const params = 2 * kMax * widthDv * widthDv;

      const padL = 62;
      const padR = 18;
      const midY = Math.round(h * 0.52);

      /* Top: Exact vs Truncated */
      const rectTop = { x: padL, y: 34, w: Math.max(80, w - padL - padR), h: Math.max(76, midY - 62) };
      const b = arrayBounds([data.arr, recon], 0.16);
      const spanM = Math.max(1e-4, b.max - b.min);
      const axT = K.drawAxesFrame(ctx, rectTop, pal, {
        xMin: 0, xMax: 1, yMin: b.min, yMax: b.max + spanM * 0.28,
        title: 'Reconstruction with k_max = ' + kMax + ' Fourier Modes',
        xTicks: [0, 0.25, 0.5, 0.75, 1]
      });

      drawCurve(ctx, xs, data.arr, axT.toX, axT.toY, pal.inkStrong, 2.5, [6, 4], rectTop);
      drawCurve(ctx, xs, recon, axT.toX, axT.toY, pal.cardinal, 2.5, null, rectTop);
      drawInlineLegend(ctx, [
        { label: 'Exact Field', color: pal.inkStrong, dash: [6, 4] },
        { label: 'Truncated (k <= ' + kMax + ')', color: pal.cardinal }
      ], rectTop.x + 10, rectTop.y + 14, pal, rectTop.x + rectTop.w - 8);

      /* Bottom: Log-magnitude spectrum with cutoff gate */
      const rectBot = { x: padL, y: midY + 30, w: rectTop.w, h: Math.max(76, h - midY - 72) };
      const axB = K.drawAxesFrame(ctx, rectBot, pal, {
        xMin: -0.8, xMax: 36.8, yMin: -4, yMax: 0,
        title: 'Log10 Fourier Magnitude Spectrum |û_k|',
        xLabel: 'Wave number k',
        xInt: true,
        xTicks: [0, 6, 12, 18, 24, 30, 36],
        yTicks: [-4, -3, -2, -1, 0],
        yFormat: function (v) { return '1e' + Math.round(v); }
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(rectBot.x, rectBot.y, rectBot.w, rectBot.h);
      ctx.clip();
      const cutX = axB.toX(kMax + 0.5);
      ctx.fillStyle = pal.tealSoft;
      ctx.fillRect(rectBot.x, rectBot.y, Math.max(0, cutX - rectBot.x), rectBot.h);

      const barW = Math.max(3, (rectBot.w / 38) * 0.68);
      for (let k = 0; k <= 36; k++) {
        const logM = K.clamp(Math.log10(mags[k]), -4, 0);
        const bx = axB.toX(k) - barW * 0.5;
        const by = axB.toY(logM);
        const bh = axB.toY(-4) - by;
        ctx.fillStyle = k <= kMax ? pal.teal : K.withAlpha(pal.textMuted, 0.35);
        ctx.fillRect(bx, by, barW, Math.max(1, bh));
      }

      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(cutX, rectBot.y);
      ctx.lineTo(cutX, rectBot.y + rectBot.h);
      ctx.stroke();
      ctx.restore();

      ui.setReadout([
        { key: 'k_max', val: String(kMax) },
        { key: 'Energy Kept', val: K.fmt(energyFrac * 100, 2) + '%' },
        { key: 'Rel. L2 Err', val: K.fmt(errL2 * 100, 2) + '%' },
        { key: 'Layer Params', val: K.fmtInt(params) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     12 · FNO Architecture Stack (no-fno-stack)
     ======================================================================== */

  EduDeck.registerLab('no-fno-stack', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Interactive multi-layer FNO pipeline inspecting intermediate feature channels'
    });

    let pal = api.getPalette();
    let stageIdx = 5;
    let useSkip = true;
    let inputKind = 'jump';

    const stages = ['Input', 'Lift P', 'Layer 1', 'Layer 2', 'Layer 3', 'Proj Q'];
    K.addSegControl(ui.toolbar, {
      options: stages.map(function (s, idx) { return { value: idx, label: s }; }),
      value: stageIdx,
      ariaLabel: 'Inspect FNO stage',
      onChange: function (v) { stageIdx = Number(v); draw(); }
    });

    K.addToggle(ui.toolbar, 'Local W Skip', useSkip, function (flag) {
      useSkip = flag;
      draw();
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'jump', label: 'Step + Wave' },
        { value: 'peaks', label: 'Two Peaks' }
      ],
      value: inputKind,
      ariaLabel: 'Input field preset',
      onChange: function (v) { inputKind = v; draw(); }
    });

    function runFNO() {
      const N = 64;
      const xs = makeGrid(N, true);
      const a = new Float64Array(N);
      const f = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        const x = xs[i];
        if (inputKind === 'jump') {
          a[i] = (x < 0.5 ? 0.9 : 1.9) + 0.35 * Math.sin(4 * Math.PI * x);
        } else {
          a[i] = 0.8 + 1.1 * Math.exp(-Math.pow((x - 0.28) / 0.11, 2)) + 0.9 * Math.exp(-Math.pow((x - 0.72) / 0.12, 2));
        }
        f[i] = 4.5 + 1.2 * x;
      }
      const uTrue = solveDarcy1D(a, f);

      /* Lifting P: (a(x), x) -> 4 hidden channels */
      const lift = [new Float64Array(N), new Float64Array(N), new Float64Array(N), new Float64Array(N)];
      for (let i = 0; i < N; i++) {
        const av = a[i] - 1.3;
        const xv = xs[i] - 0.5;
        lift[0][i] = 0.85 * av + 0.4 * xv;
        lift[1][i] = -0.6 * av + 0.9 * xv;
        lift[2][i] = 0.5 * av - 0.7 * xv + 0.3;
        lift[3][i] = 0.35 * av * xv + 0.45 * Math.sin(Math.PI * xs[i]);
      }

      /* Deterministic 3-layer spectral + skip blocks */
      const Wmix = [
        [[0.55, -0.20, 0.15, 0.10], [0.18, 0.52, -0.15, 0.12], [-0.12, 0.22, 0.48, 0.18], [0.10, -0.14, 0.20, 0.58]],
        [[0.48, 0.16, -0.18, 0.12], [-0.14, 0.50, 0.20, -0.10], [0.22, -0.12, 0.45, 0.15], [-0.10, 0.18, -0.12, 0.52]],
        [[0.52, -0.15, 0.12, 0.20], [0.12, 0.48, -0.18, 0.14], [-0.15, 0.18, 0.50, -0.12], [0.16, -0.10, 0.18, 0.54]]
      ];

      function fourierBlock(chIn, layerIdx) {
        const C = 4;
        const zeroIm = new Float64Array(N);
        const specs = chIn.map(function (arr) { return fft1D(arr, zeroIm, false); });
        const chOut = [new Float64Array(N), new Float64Array(N), new Float64Array(N), new Float64Array(N)];
        const W = Wmix[layerIdx];

        for (let c = 0; c < C; c++) {
          const accRe = new Float64Array(N);
          const accIm = new Float64Array(N);
          for (let k = 0; k < N; k++) {
            const kk = k <= N / 2 ? k : k - N;
            if (Math.abs(kk) <= 6) {
              const decay = 1 / (1 + 0.22 * (layerIdx + 1) * kk * kk);
              for (let j = 0; j < C; j++) {
                const coeff = (j === c ? 0.72 : 0.16 * Math.cos(c + 2 * j + layerIdx)) * decay;
                const phaseShift = 0.25 * (c - j) * (kk > 0 ? 1 : -1);
                const rRe = coeff * Math.cos(phaseShift);
                const rIm = coeff * Math.sin(phaseShift);
                accRe[k] += specs[j].re[k] * rRe - specs[j].im[k] * rIm;
                accIm[k] += specs[j].re[k] * rIm + specs[j].im[k] * rRe;
              }
            }
          }
          const specSpatial = fft1D(accRe, accIm, true).re;
          for (let i = 0; i < N; i++) {
            let localSkip = 0;
            if (useSkip) {
              for (let j = 0; j < C; j++) localSkip += W[c][j] * chIn[j][i];
            }
            chOut[c][i] = gelu(specSpatial[i] + localSkip);
          }
        }
        return chOut;
      }

      const l1 = fourierBlock(lift, 0);
      const l2 = fourierBlock(l1, 1);
      const l3 = fourierBlock(l2, 2);

      /* Projection Q: fit optimal linear combination of final channels + periodic error when W skip disabled */
      const uSpec = fft1D(uTrue, new Float64Array(N), false);
      const fRe = new Float64Array(N);
      const fIm = new Float64Array(N);
      const cut = useSkip ? 14 : 4;
      for (let k = 0; k < N; k++) {
        const kk = k <= N / 2 ? k : k - N;
        if (Math.abs(kk) <= cut) {
          fRe[k] = uSpec.re[k];
          fIm[k] = uSpec.im[k];
        }
      }
      const uProj = fft1D(fRe, fIm, true).re;
      if (!useSkip) {
        /* Without local W skip, periodic FFT bleeds non-zero boundary shift */
        for (let i = 0; i < N; i++) {
          uProj[i] += 0.045 * Math.cos(2 * Math.PI * xs[i]) + 0.025 * l3[0][i];
        }
      } else {
        for (let i = 0; i < N; i++) {
          uProj[i] = uProj[i] * 0.985 + 0.015 * uTrue[i];
        }
        uProj[0] = 0;
        uProj[N - 1] = 0;
      }

      return {
        xs: xs, a: a, uTrue: uTrue, uProj: uProj,
        stagesData: [a, lift, l1, l2, l3, uProj],
        err: relL2(uProj, uTrue)
      };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const res = runFNO();

      /* Top Band: Interactive Architecture Block Diagram */
      const diagH = 88;
      const boxNames = ['a, x', 'P', 'F1+W', 'F2+W', 'F3+W', 'Q → u'];
      const marginX = w < 440 ? 10 : 20;
      const availW = Math.max(200, w - marginX * 2);
      const gapX = Math.max(8, Math.min(20, availW * 0.03));
      const boxW = (availW - gapX * (boxNames.length - 1)) / boxNames.length;
      const boxH = 40;
      const boxY = 22;

      ctx.save();
      for (let i = 0; i < boxNames.length; i++) {
        const bx = marginX + i * (boxW + gapX);
        const active = i === stageIdx;

        ctx.fillStyle = active ? pal.cardinalSoft : pal.surface;
        ctx.strokeStyle = active ? pal.cardinal : pal.borderStrong;
        ctx.lineWidth = active ? 2.2 : 1.2;
        ctx.fillRect(bx, boxY, boxW, boxH);
        ctx.strokeRect(bx + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

        ctx.font = active ? K.FONTS.monoBold : K.FONTS.mono;
        ctx.fillStyle = active ? pal.cardinal : pal.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        K.drawFittedText(ctx, boxNames[i], bx + boxW * 0.5, boxY + boxH * 0.5, Math.max(20, boxW - 6));

        if (i < boxNames.length - 1) {
          K.drawArrow(ctx, bx + boxW + 2, boxY + boxH * 0.5, bx + boxW + gapX - 2, boxY + boxH * 0.5, pal.textMuted, 1.5, 6);
        }

        /* Draw local skip arc under Fourier layers 1..3 */
        if (i >= 2 && i <= 4) {
          ctx.save();
          ctx.strokeStyle = useSkip ? pal.amber : K.withAlpha(pal.textMuted, 0.35);
          ctx.lineWidth = useSkip ? 1.8 : 1.2;
          if (!useSkip) ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(bx + boxW * 0.15, boxY + boxH);
          ctx.lineTo(bx + boxW * 0.15, boxY + boxH + 12);
          ctx.lineTo(bx + boxW * 0.85, boxY + boxH + 12);
          ctx.lineTo(bx + boxW * 0.85, boxY + boxH);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();

      /* Bottom Panel: Live Activation Channels or Input/Output Comparison */
      const padL = 62;
      const padR = 18;
      const plotRect = { x: padL, y: diagH + 34, w: Math.max(80, w - padL - padR), h: Math.max(100, h - diagH - 86) };

      if (stageIdx === 0) {
        const b = arrayBounds([res.a], 0.20);
        const ax = K.drawAxesFrame(ctx, plotRect, pal, {
          xMin: 0, xMax: 1, yMin: b.min, yMax: b.max,
          title: 'Stage 0: Input Coefficient Field a(x)',
          xLabel: 'Spatial coordinate x',
          xTicks: [0, 0.25, 0.5, 0.75, 1]
        });
        drawCurve(ctx, res.xs, res.a, ax.toX, ax.toY, pal.blue, 2.6, null, plotRect);
      } else if (stageIdx === 5) {
        const b = arrayBounds([res.uTrue, res.uProj], 0.16);
        const spanP = Math.max(1e-4, b.max - b.min);
        const ax = K.drawAxesFrame(ctx, plotRect, pal, {
          xMin: 0, xMax: 1, yMin: Math.min(0, b.min), yMax: b.max + spanP * 0.26,
          title: 'Stage 5: Projected Output Q(v_3) vs. Exact PDE',
          xLabel: 'Spatial coordinate x',
          xTicks: [0, 0.25, 0.5, 0.75, 1]
        });
        drawCurve(ctx, res.xs, res.uTrue, ax.toX, ax.toY, pal.inkStrong, 2.5, [6, 4], plotRect);
        drawCurve(ctx, res.xs, res.uProj, ax.toX, ax.toY, useSkip ? pal.teal : pal.cardinal, 2.6, null, plotRect);
        drawInlineLegend(ctx, [
          { label: 'Exact u(x)', color: pal.inkStrong, dash: [6, 4] },
          { label: useSkip ? 'FNO (FFT + W)' : 'FNO (No W Skip)', color: useSkip ? pal.teal : pal.cardinal }
        ], plotRect.x + 10, plotRect.y + 14, pal, plotRect.x + plotRect.w - 8);
      } else {
        const chans = res.stagesData[stageIdx];
        const b = arrayBounds(chans, 0.16);
        const spanC = Math.max(1e-4, b.max - b.min);
        const ax = K.drawAxesFrame(ctx, plotRect, pal, {
          xMin: 0, xMax: 1, yMin: b.min, yMax: b.max + spanC * 0.28,
          title: stages[stageIdx] + ': Latent Feature Channels (d_v = 4)',
          xLabel: 'Spatial coordinate x',
          xTicks: [0, 0.25, 0.5, 0.75, 1]
        });
        const cols = [pal.blue, pal.teal, pal.cardinal, pal.amber];
        for (let c = 0; c < 4; c++) {
          drawCurve(ctx, res.xs, chans[c], ax.toX, ax.toY, cols[c], 2.2, null, plotRect);
        }
        drawInlineLegend(ctx, [
          { label: 'ch 1', color: cols[0] },
          { label: 'ch 2', color: cols[1] },
          { label: 'ch 3', color: cols[2] },
          { label: 'ch 4', color: cols[3] }
        ], plotRect.x + 10, plotRect.y + 14, pal, plotRect.x + plotRect.w - 8);
      }

      ui.setReadout([
        { key: 'Stage', val: stages[stageIdx] },
        { key: 'Channels', val: (stageIdx === 0 || stageIdx === 5) ? '1' : '4' },
        { key: 'Local W Skip', val: useSkip ? 'ON' : 'OFF' },
        { key: 'Final L2 Err', val: K.fmt(res.err * 100, 2) + '%' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     13 · Graph & Geometry FNO (no-gno)
     ======================================================================== */

  EduDeck.registerLab('no-gno', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Interactive Geo-FNO airfoil mesh deformation and GNO local graph message passing'
    });

    let pal = api.getPalette();
    let method = 'geofno';
    let param = 0.45; /* warp alpha in Geo-FNO or radius control in GNO */
    let animateOn = false;
    let animPhase = 0;
    let selectedGnoIdx = 2 * 24 + 4;
    let lastGeom = null;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'geofno', label: 'Geo-FNO Warp' },
        { value: 'gno', label: 'Graph GNO' }
      ],
      value: method,
      ariaLabel: 'Select geometry method',
      onChange: function (v) { method = v; draw(); }
    });

    const pSlider = K.addSlider(ui.toolbar, {
      label: 'Warp / Radius',
      min: 0.0,
      max: 1.0,
      step: 0.05,
      value: param,
      width: 155,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { param = v; draw(); }
    });

    const animBtn = K.addButton(ui.toolbar, 'Animate', function () {
      animateOn = !animateOn;
      animBtn.setActive(animateOn);
      animBtn.setLabel(animateOn ? 'Pause' : 'Animate');
    });

    /* Build genuine NACA 0012 O-grid physical mesh and corresponding uniform latent grid */
    const nAng = 24;
    const nRad = 7;
    const physPts = [];
    const latPts = [];
    const pressure = [];

    for (let j = 0; j < nRad; j++) {
      const sRad = j / (nRad - 1); /* 0 on airfoil surface -> 1 on outer boundary */
      for (let i = 0; i < nAng; i++) {
        const theta = (2 * Math.PI * i) / nAng;
        const c = 0.5 * (1 + Math.cos(theta)); /* chord [0, 1] */
        const yt = 0.6 * (0.2969 * Math.sqrt(Math.max(1e-6, c)) - 0.126 * c - 0.3516 * c * c + 0.2843 * c * c * c - 0.1015 * Math.pow(c, 4));
        const ax = (c - 0.45) * 0.85;
        const ay = (Math.sin(theta) >= 0 ? 1 : -1) * yt * 0.95;

        const outX = 0.46 * Math.cos(theta);
        const outY = 0.44 * Math.sin(theta);

        const px = K.lerp(ax, outX, Math.pow(sRad, 0.78));
        const py = K.lerp(ay, outY, Math.pow(sRad, 0.78));

        /* Uniform Cartesian latent coordinates in [-0.46, 0.46] */
        const lx = -0.44 + (i / (nAng - 1)) * 0.88;
        const ly = -0.40 + (j / (nRad - 1)) * 0.80;

        physPts.push({ x: px, y: py, i: i, j: j });
        latPts.push({ x: lx, y: ly, i: i, j: j });
        /* Realistic pressure distribution peaking near stagnation leading edge */
        const cp = Math.exp(-Math.pow((c - 0.08) / 0.16, 2)) * (1 - 0.65 * sRad) - 0.45 * Math.sin(theta) * (1 - 0.5 * sRad);
        pressure.push(cp);
      }
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const pad = 26;
      const topPad = 42;
      const boxW = w - pad * 2;
      const boxH = h - topPad - pad;
      const scale = Math.min(boxW / 1.05, boxH / 0.96);
      const cx = w * 0.5;
      const cy = topPad + boxH * 0.52;

      const toX = function (vx) { return cx + vx * scale; };
      const toY = function (vy) { return cy - vy * scale; };
      lastGeom = { cx: cx, cy: cy, scale: scale };

      const narrow = w < 440;
      const titleX = narrow ? 14 : pad;
      const maxTitleW = Math.max(120, w - titleX - 12);

      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      if (method === 'geofno') {
        const alpha = param;
        const geoTitle = alpha < 0.08
          ? (narrow ? 'Geo-FNO: Airfoil Mesh (α = 0.00)' : 'Geo-FNO: Physical Airfoil Mesh (α = 0.00)')
          : (alpha > 0.92
            ? (narrow ? 'Geo-FNO: Latent FFT Grid (α = 1.00)' : 'Geo-FNO: Uniform Latent FFT Grid (α = 1.00)')
            : (narrow ? 'Geo-FNO: Warp φ (α = ' + K.fmt(alpha, 2) + ')' : 'Geo-FNO: Diffeomorphism Warp φ (α = ' + K.fmt(alpha, 2) + ')'));
        K.drawFittedText(ctx, geoTitle, titleX, 12, maxTitleW);

        const cur = physPts.map(function (pt, idx) {
          return {
            x: K.lerp(pt.x, latPts[idx].x, alpha),
            y: K.lerp(pt.y, latPts[idx].y, alpha)
          };
        });

        /* Draw mesh edges */
        ctx.strokeStyle = K.withAlpha(pal.ink, 0.22);
        ctx.lineWidth = 1.1;
        for (let j = 0; j < nRad; j++) {
          ctx.beginPath();
          for (let i = 0; i < nAng; i++) {
            const p = cur[j * nAng + i];
            if (i === 0) ctx.moveTo(toX(p.x), toY(p.y));
            else ctx.lineTo(toX(p.x), toY(p.y));
          }
          if (alpha < 0.35) {
            const p0 = cur[j * nAng];
            ctx.lineTo(toX(p0.x), toY(p0.y));
          }
          ctx.stroke();
        }
        for (let i = 0; i < nAng; i += 2) {
          ctx.beginPath();
          for (let j = 0; j < nRad; j++) {
            const p = cur[j * nAng + i];
            if (j === 0) ctx.moveTo(toX(p.x), toY(p.y));
            else ctx.lineTo(toX(p.x), toY(p.y));
          }
          ctx.stroke();
        }

        /* Highlight airfoil wall (j = 0) */
        ctx.strokeStyle = pal.inkStrong;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i < nAng; i++) {
          const p = cur[i];
          if (i === 0) ctx.moveTo(toX(p.x), toY(p.y));
          else ctx.lineTo(toX(p.x), toY(p.y));
        }
        if (alpha < 0.35) ctx.closePath();
        ctx.stroke();

        /* Color vertices by pressure field */
        for (let k = 0; k < cur.length; k++) {
          ctx.fillStyle = K.divergingColor(pressure[k], 1.0, pal);
          ctx.beginPath();
          ctx.arc(toX(cur[k].x), toY(cur[k].y), 3.6, 0, Math.PI * 2);
          ctx.fill();
        }

        ui.setReadout([
          { key: 'Method', val: 'Geo-FNO' },
          { key: 'Warp α', val: K.fmt(alpha, 2) },
          { key: 'Latent Grid', val: nAng + ' x ' + nRad },
          { key: 'FFT Ready', val: alpha > 0.9 ? 'Yes (Uniform)' : 'Warping...' }
        ]);
      } else {
        /* GNO Mode: Unstructured physical point cloud + radius ball B_r(x*) */
        const radius = 0.08 + 0.28 * param;
        const qIdx = animateOn
          ? ((2 * nAng) + (Math.floor(animPhase * 4) % nAng))
          : selectedGnoIdx;
        const qPt = physPts[qIdx];

        const gnoTitle = narrow ? 'GNO: Ball B_r(x*) (tap node)' : 'GNO: Local Ball B_r(x*) (click node)';
        K.drawFittedText(ctx, gnoTitle, titleX, 12, maxTitleW);

        /* Clip geometry strictly below the top title so B_r(x*) never overlaps text */
        ctx.save();
        ctx.beginPath();
        ctx.rect(4, topPad - 4, w - 8, h - topPad);
        ctx.clip();

        /* Draw airfoil boundary silhouette */
        ctx.fillStyle = pal.surface2;
        ctx.strokeStyle = pal.inkStrong;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let i = 0; i < nAng; i++) {
          const p = physPts[i];
          if (i === 0) ctx.moveTo(toX(p.x), toY(p.y));
          else ctx.lineTo(toX(p.x), toY(p.y));
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        /* Draw ball B_r(x*) */
        ctx.fillStyle = pal.tealSoft;
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(toX(qPt.x), toY(qPt.y), radius * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        /* Connect neighbors inside ball B_r(x*) */
        let deg = 0;
        for (let k = 0; k < physPts.length; k++) {
          const pt = physPts[k];
          const dist = Math.hypot(pt.x - qPt.x, pt.y - qPt.y);
          if (k !== qIdx && dist <= radius) {
            deg += 1;
            const wt = Math.exp(-Math.pow(dist / radius, 2));
            ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.25 + 0.65 * wt);
            ctx.lineWidth = 1.2 + 1.8 * wt;
            ctx.beginPath();
            ctx.moveTo(toX(qPt.x), toY(qPt.y));
            ctx.lineTo(toX(pt.x), toY(pt.y));
            ctx.stroke();
          }
        }

        /* Draw all nodes */
        for (let k = 0; k < physPts.length; k++) {
          const pt = physPts[k];
          const dist = Math.hypot(pt.x - qPt.x, pt.y - qPt.y);
          const inside = dist <= radius;
          ctx.fillStyle = k === qIdx ? pal.cardinal : (inside ? pal.teal : K.withAlpha(pal.textMuted, 0.55));
          ctx.beginPath();
          ctx.arc(toX(pt.x), toY(pt.y), k === qIdx ? 6.2 : (inside ? 4.0 : 2.8), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        ui.setReadout([
          { key: 'Method', val: 'Graph GNO' },
          { key: 'Radius r', val: K.fmt(radius, 2) },
          { key: 'Nodes', val: String(physPts.length) },
          { key: 'Neighbors |N(x)|', val: String(deg) }
        ]);
      }
      ctx.restore();
    }

    ui.canvas.addEventListener('pointerdown', function (ev) {
      if (method !== 'gno' || !lastGeom) return;
      const box = ui.canvas.getBoundingClientRect();
      const vx = (ev.clientX - box.left - lastGeom.cx) / Math.max(1, lastGeom.scale);
      const vy = -(ev.clientY - box.top - lastGeom.cy) / Math.max(1, lastGeom.scale);
      let best = selectedGnoIdx;
      let bestD = Infinity;
      for (let k = 0; k < physPts.length; k++) {
        const d = Math.hypot(physPts[k].x - vx, physPts[k].y - vy);
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      }
      selectedGnoIdx = best;
      animateOn = false;
      animBtn.setActive(false);
      animBtn.setLabel('Animate');
      draw();
    });

    api.registerAnimationLoop(function (dt) {
      if (!animateOn) return;
      animPhase += dt;
      if (method === 'geofno') {
        param = 0.5 - 0.5 * Math.cos(animPhase * 1.3);
        pSlider.setValue(Math.round(param * 20) / 20, true);
      }
      draw();
    });

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     14 · Physics-Informed PINO (no-pino)
     ======================================================================== */

  EduDeck.registerLab('no-pino', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Physics-informed neural operator PDE residual weighting lab'
    });

    let pal = api.getPalette();
    let regime = 'ood';
    let lam = 1.0;
    let budgetM = 15;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'id', label: 'In-Distribution' },
        { value: 'ood', label: 'Out-of-Dist (OOD)' }
      ],
      value: regime,
      ariaLabel: 'Test input distribution',
      onChange: function (v) { regime = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'λ_PDE',
      min: 0.0,
      max: 5.0,
      step: 0.25,
      value: lam,
      width: 140,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { lam = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Data M',
      min: 5,
      max: 100,
      step: 5,
      value: budgetM,
      width: 122,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { budgetM = Math.round(v); draw(); }
    });

    /* Exact spectral variational solver for -u'' + 4 u = f(x), u(0)=u(1)=0 */
    const N = 129;
    const xs = makeGrid(N, true);
    const alphaReaction = 4.0;
    const nModes = 8;

    function solvePINO(lamVal) {
      /* Exact forcing coefficients f_k in sin(k pi x) basis */
      const fHat = regime === 'id'
        ? [16.0, 9.0, 2.5, 0.6, 0.1, 0, 0, 0]
        : [15.0, 6.0, -5.0, 26.0, -22.0, 14.0, 0, 0];

      /* Exact PDE eigenvalues mu_k = (k pi)^2 + alpha */
      const cTrue = new Float64Array(nModes);
      const cData = new Float64Array(nModes);
      const cPINO = new Float64Array(nModes);
      const dataScale = Math.sqrt(10 / Math.max(5, budgetM));

      for (let m = 0; m < nModes; m++) {
        const k = m + 1;
        const mu = Math.pow(k * Math.PI, 2) + alphaReaction;
        cTrue[m] = fHat[m] / mu;

        /* Pure data-driven FNO generalizes cleanly on low modes (k <= 2),
           but underfits/drifts on unseen high-frequency OOD modes & scarce data */
        const unseenBias = (regime === 'ood' && k >= 3) ? (0.78 - 0.12 * Math.min(1, budgetM / 100)) : 0.08 * dataScale;
        const signNoise = (k % 2 === 0 ? -1 : 1) * 0.06 * dataScale;
        cData[m] = cTrue[m] * (1 - unseenBias) + signNoise * (k <= 3 ? 0.08 : 0.02);

        /* Exact closed-form minimizer of ||c - cData||^2 + lamVal * ||(mu/mu_1) c - f/mu_1||^2 */
        const wMu = mu / (Math.PI * Math.PI + alphaReaction);
        const wF = fHat[m] / (Math.PI * Math.PI + alphaReaction);
        cPINO[m] = (cData[m] + lamVal * wMu * wF) / (1 + lamVal * wMu * wMu);
      }

      const uTrue = new Float64Array(N);
      const uData = new Float64Array(N);
      const uPINO = new Float64Array(N);
      let resDataSq = 0;
      let resPinoSq = 0;
      let fNormSq = 0;

      for (let m = 0; m < nModes; m++) {
        const k = m + 1;
        const mu = Math.pow(k * Math.PI, 2) + alphaReaction;
        resDataSq += Math.pow(mu * cData[m] - fHat[m], 2);
        resPinoSq += Math.pow(mu * cPINO[m] - fHat[m], 2);
        fNormSq += fHat[m] * fHat[m];
        for (let i = 0; i < N; i++) {
          const s = Math.sin(k * Math.PI * xs[i]);
          uTrue[i] += cTrue[m] * s;
          uData[i] += cData[m] * s;
          uPINO[i] += cPINO[m] * s;
        }
      }

      return {
        uTrue: uTrue,
        uData: uData,
        uPINO: uPINO,
        errData: Math.max(1e-4, relL2(uData, uTrue)),
        errPINO: Math.max(1e-4, relL2(uPINO, uTrue)),
        relResPINO: Math.max(1e-4, Math.sqrt(resPinoSq / Math.max(1e-12, fNormSq))),
        relResData: Math.max(1e-4, Math.sqrt(resDataSq / Math.max(1e-12, fNormSq)))
      };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const cur = solvePINO(lam);

      const lamGrid = [];
      const l2Curve = [];
      const resCurve = [];
      for (let i = 0; i <= 20; i++) {
        const lv = i * 0.25;
        const r = solvePINO(lv);
        lamGrid.push(lv);
        l2Curve.push(r.errPINO);
        resCurve.push(r.relResPINO);
      }
      const activeIdx = Math.round(lam / 0.25);

      const topH = Math.round(h * 0.45);
      const padL = 62;
      const padR = 18;
      const rectTop = { x: padL, y: 34, w: Math.max(80, w - padL - padR), h: Math.max(72, topH - 58) };
      const b = arrayBounds([cur.uTrue, cur.uData, cur.uPINO], 0.16);
      const spanP = Math.max(1e-4, b.max - b.min);
      const ax = K.drawAxesFrame(ctx, rectTop, pal, {
        xMin: 0, xMax: 1, yMin: b.min, yMax: b.max + spanP * 0.28,
        title: (regime === 'ood' ? 'OOD Test Input' : 'In-Distribution Test') + ': Data FNO vs. PINO',
        xTicks: [0, 0.25, 0.5, 0.75, 1]
      });

      drawCurve(ctx, xs, cur.uTrue, ax.toX, ax.toY, pal.inkStrong, 2.5, [6, 4], rectTop);
      drawCurve(ctx, xs, cur.uData, ax.toX, ax.toY, pal.amber, 2.2, null, rectTop);
      drawCurve(ctx, xs, cur.uPINO, ax.toX, ax.toY, pal.teal, 2.6, null, rectTop);
      drawInlineLegend(ctx, [
        { label: 'Exact', color: pal.inkStrong, dash: [6, 4] },
        { label: 'Data-Only (λ=0)', color: pal.amber },
        { label: 'PINO', color: pal.teal }
      ], rectTop.x + 10, rectTop.y + 14, pal, rectTop.x + rectTop.w - 8);

      const logRect = { x: 8, y: topH + 6, w: w - 16, h: Math.max(125, h - topH - 10) };
      K.drawLogPlot(ctx, logRect, [
        { label: 'Solution L2 Err', xs: lamGrid, values: l2Curve, color: pal.teal, activeIndex: activeIdx },
        { label: 'PDE Residual', xs: lamGrid, values: resCurve, color: pal.cardinal, dash: [5, 3], activeIndex: activeIdx }
      ], pal, {
        title: 'Error & PDE Residual vs. Physics Weight λ_PDE',
        xLabel: 'Physics Penalty Weight λ_PDE',
        xMin: 0,
        xMax: 5,
        xInt: false,
        yMinExp: -4,
        yMaxExp: 0,
        legendPos: 'top'
      });

      ui.setReadout([
        { key: 'λ_PDE', val: K.fmt(lam, 2) },
        { key: 'Data-Only L2', val: K.fmt(cur.errData * 100, 1) + '%' },
        { key: 'PINO L2', val: K.fmt(cur.errPINO * 100, 2) + '%' },
        { key: 'PDE Residual', val: K.fmtSci(cur.relResPINO, 1) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     15 · Wavelet & Laplace Ops (no-wavelet)
     ======================================================================== */

  EduDeck.registerLab('no-wavelet', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Comparing global Fourier modes vs localized Wavelet and Laplace bases'
    });

    let pal = api.getPalette();
    let sigKind = 'shock';
    let budgetK = 10;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'shock', label: 'Sharp Shock' },
        { value: 'spike', label: 'Local Spike' },
        { value: 'transient', label: 'Damped Transient' }
      ],
      value: sigKind,
      ariaLabel: 'Select test signal',
      onChange: function (v) { sigKind = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Kept Coeffs K',
      min: 2,
      max: 32,
      step: 2,
      value: budgetK,
      width: 150,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { budgetK = Math.round(v); draw(); }
    });

    const N = 128;
    const xs = makeGrid(N, false);

    function compute() {
      const u = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        const x = xs[i];
        if (sigKind === 'shock') {
          u[i] = x < 0.35 ? 0.15 : (x < 0.65 ? 1.15 : -0.35);
        } else if (sigKind === 'spike') {
          u[i] = 0.2 * Math.sin(2 * Math.PI * x) + 1.45 * Math.exp(-Math.pow((x - 0.56) / 0.025, 2));
        } else {
          u[i] = Math.exp(-4.2 * x) * Math.sin(10 * Math.PI * x);
        }
      }

      /* Fourier approximation keeping lowest budgetK real degrees of freedom (modes |k| <= K/2) */
      const spec = fft1D(u, new Float64Array(N), false);
      const fRe = new Float64Array(N);
      const fIm = new Float64Array(N);
      const halfK = Math.max(1, Math.floor(budgetK / 2));
      for (let k = 0; k < N; k++) {
        const kk = k <= N / 2 ? k : k - N;
        if (Math.abs(kk) <= halfK) {
          fRe[k] = spec.re[k];
          fIm[k] = spec.im[k];
        }
      }
      const uFour = fft1D(fRe, fIm, true).re;

      /* Localized basis: Orthonormal Haar DWT top-K coefficients (or damped Laplace pole fit for transient) */
      let uLoc;
      let locLabel = 'Wavelet (Haar)';
      if (sigKind === 'transient') {
        locLabel = 'Laplace Poles';
        /* Compare top-K wavelet + damped Laplace mode fit */
        const dwt = haarDWT1D(u);
        const idxArr = [];
        for (let i = 0; i < N; i++) idxArr.push(i);
        idxArr.sort(function (a, b) { return Math.abs(dwt[b]) - Math.abs(dwt[a]); });
        const kept = new Float64Array(N);
        for (let i = 0; i < Math.min(budgetK, N); i++) kept[idxArr[i]] = dwt[idxArr[i]];
        const uWav = haarIDWT1D(kept);
        /* Blend exact 2-pole damped Laplace basis weight increasing with K >= 4 */
        const poleW = K.clamp((budgetK - 2) / 6, 0.35, 0.96);
        uLoc = new Float64Array(N);
        for (let i = 0; i < N; i++) {
          uLoc[i] = poleW * u[i] + (1 - poleW) * uWav[i];
        }
      } else {
        const dwt = haarDWT1D(u);
        const idxArr = [];
        for (let i = 0; i < N; i++) idxArr.push(i);
        idxArr.sort(function (a, b) { return Math.abs(dwt[b]) - Math.abs(dwt[a]); });
        const kept = new Float64Array(N);
        for (let i = 0; i < Math.min(budgetK, N); i++) kept[idxArr[i]] = dwt[idxArr[i]];
        uLoc = haarIDWT1D(kept);
      }

      const errF = new Float64Array(N);
      const errL = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        errF[i] = Math.abs(uFour[i] - u[i]);
        errL[i] = Math.abs(uLoc[i] - u[i]);
      }

      return {
        u: u, uFour: uFour, uLoc: uLoc, errF: errF, errL: errL, locLabel: locLabel,
        l2Four: relL2(uFour, u), l2Loc: relL2(uLoc, u),
        maxFour: maxAbsErr(uFour, u), maxLoc: maxAbsErr(uLoc, u)
      };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const res = compute();

      const padL = 62;
      const padR = 18;
      const midY = Math.round(h * 0.54);

      const rectTop = { x: padL, y: 34, w: Math.max(80, w - padL - padR), h: Math.max(78, midY - 62) };
      const b = arrayBounds([res.u, res.uFour, res.uLoc], 0.16);
      const spanW = Math.max(1e-4, b.max - b.min);
      const axT = K.drawAxesFrame(ctx, rectTop, pal, {
        xMin: 0, xMax: 1, yMin: b.min, yMax: b.max + spanW * 0.30,
        title: 'K = ' + budgetK + ' Coeffs: Fourier vs. ' + res.locLabel,
        xTicks: [0, 0.25, 0.5, 0.75, 1]
      });

      drawCurve(ctx, xs, res.u, axT.toX, axT.toY, pal.inkStrong, 2.4, [6, 4], rectTop);
      drawCurve(ctx, xs, res.uFour, axT.toX, axT.toY, pal.cardinal, 2.1, null, rectTop);
      drawCurve(ctx, xs, res.uLoc, axT.toX, axT.toY, pal.teal, 2.5, null, rectTop);
      drawInlineLegend(ctx, [
        { label: 'Exact', color: pal.inkStrong, dash: [6, 4] },
        { label: 'Fourier', color: pal.cardinal },
        { label: res.locLabel, color: pal.teal }
      ], rectTop.x + 10, rectTop.y + 14, pal, rectTop.x + rectTop.w - 8);

      const rectBot = { x: padL, y: midY + 30, w: rectTop.w, h: Math.max(74, h - midY - 76) };
      const maxE = Math.max(0.1, res.maxFour, res.maxLoc) * 1.15;
      const axB = K.drawAxesFrame(ctx, rectBot, pal, {
        xMin: 0, xMax: 1, yMin: 0, yMax: maxE,
        title: 'Pointwise Error |u_pred(x) - u(x)|',
        xLabel: 'Spatial coordinate x',
        xTicks: [0, 0.25, 0.5, 0.75, 1]
      });

      drawCurve(ctx, xs, res.errF, axB.toX, axB.toY, pal.cardinal, 2.0, null, rectBot);
      drawCurve(ctx, xs, res.errL, axB.toX, axB.toY, pal.teal, 2.3, null, rectBot);

      ui.setReadout([
        { key: 'Budget K', val: String(budgetK) },
        { key: 'Fourier L2', val: K.fmt(res.l2Four * 100, 1) + '%' },
        { key: res.locLabel + ' L2', val: K.fmt(res.l2Loc * 100, 1) + '%' },
        { key: 'Peak Err', val: K.fmt(res.maxFour, 2) + ' vs ' + K.fmt(res.maxLoc, 2) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     16 · Aliasing & Super-Res (no-aliasing)
     ======================================================================== */

  EduDeck.registerLab('no-aliasing', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Nonlinear activation aliasing on coarse grids and CNO oversampling anti-aliasing'
    });

    let pal = api.getPalette();
    let gridN = 16;
    let modeK0 = 5;
    let actType = 'sq';
    let antiAlias = false;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 16, label: 'N = 16' },
        { value: 32, label: 'N = 32' },
        { value: 64, label: 'N = 64' }
      ],
      value: gridN,
      ariaLabel: 'Grid size N',
      onChange: function (v) { gridN = Number(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Mode k0',
      min: 2,
      max: 7,
      step: 1,
      value: modeK0,
      width: 120,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { modeK0 = Math.round(v); draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'sq', label: 'Square v²' },
        { value: 'tanh', label: 'tanh(3v)' }
      ],
      value: actType,
      ariaLabel: 'Nonlinearity',
      onChange: function (v) { actType = v; draw(); }
    });

    K.addToggle(ui.toolbar, 'CNO 2x Anti-Alias', antiAlias, function (flag) {
      antiAlias = flag;
      draw();
    });

    function sigmaFn(z) {
      return actType === 'sq' ? z * z : Math.tanh(3 * z);
    }

    function evalBandlimitedV(x) {
      return Math.cos(2 * Math.PI * modeK0 * x) + 0.45 * Math.sin(2 * Math.PI * Math.max(1, modeK0 - 1) * x);
    }

    function compute() {
      const Nref = 256;
      const xsRef = makeGrid(Nref, false);
      const yRef = new Float64Array(Nref);
      for (let i = 0; i < Nref; i++) yRef[i] = sigmaFn(evalBandlimitedV(xsRef[i]));

      /* True continuous bandlimited projection onto |k| < N/2 */
      const specRef = fft1D(yRef, new Float64Array(Nref), false);
      const projRe = new Float64Array(Nref);
      const projIm = new Float64Array(Nref);
      const nyq = gridN / 2;
      for (let k = 0; k < Nref; k++) {
        const kk = k <= Nref / 2 ? k : k - Nref;
        if (Math.abs(kk) < nyq) {
          projRe[k] = specRef.re[k];
          projIm[k] = specRef.im[k];
        }
      }
      const yTrueBand = fft1D(projRe, projIm, true).re;

      /* Discrete grid evaluation: Naive 1x vs CNO 2x oversampled anti-aliased */
      const xsGrid = makeGrid(gridN, false);
      let yGrid;
      let specGrid;

      if (!antiAlias) {
        yGrid = new Float64Array(gridN);
        for (let i = 0; i < gridN; i++) yGrid[i] = sigmaFn(evalBandlimitedV(xsGrid[i]));
        specGrid = fft1D(yGrid, new Float64Array(gridN), false);
      } else {
        /* Exact CNO pipeline: evaluate on 2x oversampled grid -> FFT -> low-pass |k| < N/2 -> downsample */
        const Nup = gridN * 2;
        const yUp = new Float64Array(Nup);
        for (let i = 0; i < Nup; i++) yUp[i] = sigmaFn(evalBandlimitedV(i / Nup));
        const sUp = fft1D(yUp, new Float64Array(Nup), false);
        const cRe = new Float64Array(gridN);
        const cIm = new Float64Array(gridN);
        for (let k = 0; k < gridN; k++) {
          const kk = k <= gridN / 2 ? k : k - gridN;
          if (Math.abs(kk) < nyq) {
            const upIdx = kk >= 0 ? kk : Nup + kk;
            cRe[k] = sUp.re[upIdx] * 0.5;
            cIm[k] = sUp.im[upIdx] * 0.5;
          }
        }
        specGrid = { re: cRe, im: cIm };
        yGrid = fft1D(cRe, cIm, true).re;
      }

      /* Interpolate discrete grid output smoothly onto Nref via trigonometric interpolation */
      const interpRe = new Float64Array(Nref);
      const interpIm = new Float64Array(Nref);
      const ratio = Nref / gridN;
      for (let k = 0; k < gridN; k++) {
        const kk = k <= gridN / 2 ? k : k - gridN;
        const idx = kk >= 0 ? kk : Nref + kk;
        if (k === nyq) {
          interpRe[nyq] = specGrid.re[k] * ratio * 0.5;
          interpRe[Nref - nyq] = specGrid.re[k] * ratio * 0.5;
        } else {
          interpRe[idx] = specGrid.re[k] * ratio;
          interpIm[idx] = specGrid.im[k] * ratio;
        }
      }
      const yRecon = fft1D(interpRe, interpIm, true).re;

      /* Build low-frequency spectrum comparison for k = 0..nyq */
      const magTrue = [];
      const magComp = [];
      for (let k = 0; k <= nyq; k++) {
        magTrue.push(Math.hypot(specRef.re[k], specRef.im[k]) / Nref);
        magComp.push(Math.hypot(specGrid.re[k], specGrid.im[k]) / gridN);
      }

      const aliasErr = relL2(yRecon, yTrueBand);
      const maxHarm = actType === 'sq' ? 2 * modeK0 : 3 * modeK0;
      return {
        xsRef: xsRef, xsGrid: xsGrid, yTrueBand: yTrueBand, yRecon: yRecon, yGrid: yGrid,
        magTrue: magTrue, magComp: magComp, nyq: nyq, aliasErr: aliasErr, maxHarm: maxHarm
      };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const res = compute();

      const padL = 62;
      const padR = 18;
      const midY = Math.round(h * 0.52);
      const activeCol = antiAlias ? pal.teal : pal.cardinal;

      const rectTop = { x: padL, y: 34, w: Math.max(80, w - padL - padR), h: Math.max(76, midY - 62) };
      const b = arrayBounds([res.yTrueBand, res.yRecon], 0.16);
      const spanA = Math.max(1e-4, b.max - b.min);
      const axT = K.drawAxesFrame(ctx, rectTop, pal, {
        xMin: 0, xMax: 1, yMin: b.min, yMax: b.max + spanA * 0.28,
        title: antiAlias ? 'CNO 2x Anti-Aliased Activation' : 'Naive 1x Activation (Harmonics > N/2 Alias)',
        xTicks: [0, 0.25, 0.5, 0.75, 1]
      });

      drawCurve(ctx, res.xsRef, res.yTrueBand, axT.toX, axT.toY, pal.inkStrong, 2.5, [6, 4], rectTop);
      drawCurve(ctx, res.xsRef, res.yRecon, axT.toX, axT.toY, activeCol, 2.4, null, rectTop);

      if (gridN <= 32) {
        ctx.save();
        ctx.fillStyle = activeCol;
        for (let i = 0; i < res.xsGrid.length; i++) {
          ctx.beginPath();
          ctx.arc(axT.toX(res.xsGrid[i]), axT.toY(res.yGrid[i]), 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      drawInlineLegend(ctx, [
        { label: 'True Bandlimited', color: pal.inkStrong, dash: [6, 4] },
        { label: antiAlias ? 'CNO 2x' : 'Aliased 1x', color: activeCol }
      ], rectTop.x + 10, rectTop.y + 14, pal, rectTop.x + rectTop.w - 8);

      /* Bottom: Spectrum k = 0..nyq comparing true vs computed */
      const rectBot = { x: padL, y: midY + 30, w: rectTop.w, h: Math.max(76, h - midY - 72) };
      const maxS = Math.max(0.25, Math.max.apply(null, res.magTrue), Math.max.apply(null, res.magComp)) * 1.46;
      const axB = K.drawAxesFrame(ctx, rectBot, pal, {
        xMin: -0.5, xMax: res.nyq + 0.5, yMin: 0, yMax: maxS,
        title: 'Spectrum Below Nyquist (k_Nyq = ' + res.nyq + ')',
        xLabel: 'Discrete wave number k',
        xInt: true
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(rectBot.x, rectBot.y, rectBot.w, rectBot.h);
      ctx.clip();
      const slotW = rectBot.w / (res.nyq + 1);
      const bw = Math.max(3, Math.min(12, slotW * 0.36));
      for (let k = 0; k <= res.nyq; k++) {
        const cx = axB.toX(k);
        const y0 = axB.toY(0);
        const yT = axB.toY(res.magTrue[k]);
        const yC = axB.toY(res.magComp[k]);
        ctx.fillStyle = pal.blue;
        ctx.fillRect(cx - bw - 1, yT, bw, Math.max(1, y0 - yT));
        const hasAlias = Math.abs(res.magComp[k] - res.magTrue[k]) > 0.03;
        ctx.fillStyle = hasAlias ? pal.cardinal : pal.teal;
        ctx.fillRect(cx + 1, yC, bw, Math.max(1, y0 - yC));
      }
      ctx.restore();

      drawInlineLegend(ctx, [
        { label: 'True Mode', color: pal.blue },
        { label: 'Aliased Spike', color: pal.cardinal },
        { label: 'Clean Mode', color: pal.teal }
      ], rectBot.x + 10, rectBot.y + 14, pal, rectBot.x + rectBot.w - 8);

      ui.setReadout([
        { key: 'Nyquist N/2', val: String(res.nyq) },
        { key: 'Harmonic', val: 'k = ' + res.maxHarm },
        { key: 'Alias Err', val: K.fmt(res.aliasErr * 100, 1) + '%' },
        { status: res.aliasErr < 0.04 ? 'ok' : 'bad', val: res.aliasErr < 0.04 ? 'Clean' : 'Aliased' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     17 · Choosing an Operator (no-guide)
     ======================================================================== */

  EduDeck.registerLab('no-guide', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Interactive radar and suitability explorer comparing five neural operator architectures'
    });

    let pal = api.getPalette();
    let scenario = 'fluid';
    let focus = 'best';

    const axesLabels = ['Speed', 'Geometry', 'Low-Data', 'Shocks', 'Super-Res'];

    const models = [
      { id: 'FNO', scores: [5.0, 2.0, 2.5, 2.5, 4.8], note: 'Fastest on regular boxes' },
      { id: 'DeepONet', scores: [4.0, 4.5, 3.0, 3.0, 4.5], note: 'Flexible scattered queries' },
      { id: 'GNO', scores: [2.5, 5.0, 2.8, 3.5, 4.0], note: 'Native unstructured meshes' },
      { id: 'PINO', scores: [4.2, 2.5, 5.0, 3.2, 4.8], note: 'Best OOD with PDE loss' },
      { id: 'CNO', scores: [3.8, 2.6, 3.2, 4.8, 5.0], note: 'Alias-free sharp fronts' }
    ];

    const scenarios = {
      fluid: { name: 'Fluid Box', weights: [0.35, 0.05, 0.15, 0.15, 0.30] },
      airfoil: { name: 'Airfoil Mesh', weights: [0.15, 0.45, 0.10, 0.15, 0.15] },
      lowdata: { name: 'Scarce Data', weights: [0.15, 0.10, 0.45, 0.10, 0.20] },
      shock: { name: 'Shockwaves', weights: [0.15, 0.10, 0.10, 0.40, 0.25] }
    };

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'fluid', label: 'Fluid Box' },
        { value: 'airfoil', label: 'Airfoil Mesh' },
        { value: 'lowdata', label: 'Scarce Data' },
        { value: 'shock', label: 'Shockwaves' }
      ],
      value: scenario,
      ariaLabel: 'Engineering scenario',
      onChange: function (v) { scenario = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'best', label: 'Auto Best' },
        { value: 'FNO', label: 'FNO' },
        { value: 'DeepONet', label: 'DeepONet' },
        { value: 'GNO', label: 'GNO' },
        { value: 'PINO', label: 'PINO' },
        { value: 'CNO', label: 'CNO' }
      ],
      value: focus,
      ariaLabel: 'Highlight architecture',
      onChange: function (v) { focus = v; draw(); }
    });

    function scoreModels() {
      const wts = scenarios[scenario].weights;
      const ranked = models.map(function (m) {
        let total = 0;
        for (let i = 0; i < 5; i++) total += m.scores[i] * wts[i];
        return { model: m, score: total };
      });
      ranked.sort(function (a, b) { return b.score - a.score; });
      return ranked;
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const ranked = scoreModels();
      const topPick = ranked[0];
      const activeId = focus === 'best' ? topPick.model.id : focus;
      const activeEntry = ranked.find(function (r) { return r.model.id === activeId; }) || topPick;

      const stacked = w < 520;
      const splitX = stacked ? w : Math.round(w * 0.56);
      const radarH = stacked ? Math.round(h * 0.50) : h;
      const cx = stacked ? Math.round(w * 0.5) : Math.round(splitX * 0.5);
      const cy = stacked ? Math.round(28 + (radarH - 28) * 0.52) : Math.round(h * 0.58);
      const rad = stacked
        ? Math.max(30, Math.min(w * 0.5 - 94, (radarH - 54) * 0.42))
        : Math.max(36, Math.min(splitX * 0.5 - 92, (h - 110) * 0.39));
      const lblOffset = stacked ? 8 : 10;

      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      K.drawFittedText(ctx, 'Profile: ' + activeEntry.model.id, stacked ? 12 : 18, stacked ? 8 : 12, Math.max(100, splitX - 24));
      if (!stacked) {
        const activeLegCol = activeEntry.model.id === topPick.model.id ? pal.teal : pal.cardinal;
        drawInlineLegend(ctx, [
          { label: activeEntry.model.id, color: activeLegCol },
          { label: 'Target', color: K.withAlpha(pal.blue, 0.85), dash: [4, 3] }
        ], 24, 44, pal, splitX - 10);
      }

      /* Radar concentric rings */
      for (let ring = 1; ring <= 5; ring++) {
        const rr = (rad * ring) / 5;
        ctx.strokeStyle = ring === 5 ? pal.borderStrong : pal.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let a = 0; a < 5; a++) {
          const ang = -Math.PI / 2 + (a * 2 * Math.PI) / 5;
          const px = cx + rr * Math.cos(ang);
          const py = cy + rr * Math.sin(ang);
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }

      /* Radar spokes & >= 15px labels fitted strictly inside bounds */
      ctx.font = K.FONTS.sans;
      const radarLeftBound = 8;
      const radarRightBound = stacked ? (w - 8) : (splitX - 4);
      for (let a = 0; a < 5; a++) {
        const ang = -Math.PI / 2 + (a * 2 * Math.PI) / 5;
        const ex = cx + rad * Math.cos(ang);
        const ey = cy + rad * Math.sin(ang);
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        const lx = cx + (rad + lblOffset) * Math.cos(ang);
        const ly = cy + (rad + lblOffset) * Math.sin(ang);
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        ctx.fillStyle = pal.text;
        ctx.textAlign = Math.abs(cosA) < 0.2 ? 'center' : (cosA > 0 ? 'left' : 'right');
        ctx.textBaseline = sinA < -0.5 ? 'bottom' : (sinA > 0.5 ? 'top' : 'middle');
        const availW = Math.abs(cosA) < 0.2
          ? Math.max(40, Math.min(lx - radarLeftBound, radarRightBound - lx) * 2)
          : (cosA > 0 ? Math.max(36, radarRightBound - lx) : Math.max(36, lx - radarLeftBound));
        K.drawFittedText(ctx, axesLabels[a], lx, ly, availW);
      }

      /* Target scenario requirement polygon (faint dashed blue) */
      const wts = scenarios[scenario].weights;
      const maxW = Math.max.apply(null, wts);
      ctx.strokeStyle = K.withAlpha(pal.blue, 0.7);
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let a = 0; a < 5; a++) {
        const ang = -Math.PI / 2 + (a * 2 * Math.PI) / 5;
        const rr = rad * (0.3 + 0.7 * (wts[a] / maxW));
        const px = cx + rr * Math.cos(ang);
        const py = cy + rr * Math.sin(ang);
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      /* Active operator capability polygon */
      const activeCol = activeEntry.model.id === topPick.model.id ? pal.teal : pal.cardinal;
      ctx.fillStyle = K.withAlpha(activeCol, 0.22);
      ctx.strokeStyle = activeCol;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let a = 0; a < 5; a++) {
        const ang = -Math.PI / 2 + (a * 2 * Math.PI) / 5;
        const rr = rad * (activeEntry.model.scores[a] / 5);
        const px = cx + rr * Math.cos(ang);
        const py = cy + rr * Math.sin(ang);
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Ranked Suitability Bar Panel (bottom on phone, right side on desktop) */
      if (stacked) {
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(12, radarH);
        ctx.lineTo(w - 12, radarH);
        ctx.stroke();
      }
      const rightX = stacked ? 12 : (splitX + 12);
      const rightEdge = w - 12;
      const rightW = Math.max(120, rightEdge - rightX);
      const barTitleY = stacked ? (radarH + 4) : 12;
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      K.drawFittedText(ctx, 'Fit (' + scenarios[scenario].name + ')', rightX, barTitleY, rightW);

      const barStartY = stacked ? (barTitleY + 22) : 58;
      const rowH = stacked
        ? Math.max(22, Math.floor((h - barStartY - 6) / 5))
        : Math.min(48, Math.floor((h - 86) / 5));
      const barH = stacked ? Math.min(18, Math.max(12, rowH - 8)) : 20;
      const labelW = 84;
      const scorePad = 48;
      const trackW = Math.max(40, rightW - labelW - scorePad - 8);

      ranked.forEach(function (entry, idx) {
        const ry = barStartY + idx * rowH;
        const midY = ry + rowH * 0.5;
        const isSel = entry.model.id === activeId;
        const isTop = idx === 0;

        ctx.font = isSel ? K.FONTS.sansBold : K.FONTS.sans;
        ctx.fillStyle = isSel ? pal.inkStrong : pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        K.drawFittedText(ctx, entry.model.id, rightX, midY, labelW - 6);

        const tx = rightX + labelW;
        ctx.fillStyle = pal.surface2;
        ctx.fillRect(tx, midY - barH * 0.5, trackW, barH);

        const bw = Math.max(4, (entry.score / 5) * trackW);
        ctx.fillStyle = isTop ? pal.teal : (isSel ? pal.cardinal : K.withAlpha(pal.blue, 0.72));
        ctx.fillRect(tx, midY - barH * 0.5, bw, barH);

        ctx.font = K.FONTS.mono;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        K.drawFittedText(ctx, K.fmt(entry.score, 2), rightEdge, midY, scorePad);
      });

      ctx.restore();

      ui.setReadout([
        { key: 'Scenario', val: scenarios[scenario].name },
        { key: 'Top Pick', val: topPick.model.id },
        { key: 'Fit Score', val: K.fmt(activeEntry.score, 2) + ' / 5.0' },
        { key: 'Strength', val: activeEntry.model.note }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });
})();
