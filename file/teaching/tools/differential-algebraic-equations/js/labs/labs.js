(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const K = EduDeck.LabKit;

  /* ========================================================================
     Shared Numerical & Drawing Utilities
     ======================================================================== */

  function solveLinear(A, b) {
    const n = b.length;
    const M = new Array(n);
    const rhs = new Array(n);
    for (let i = 0; i < n; i++) {
      M[i] = A[i].slice();
      rhs[i] = b[i];
    }
    for (let col = 0; col < n; col++) {
      let pivRow = col;
      let pivVal = Math.abs(M[col][col]);
      for (let r = col + 1; r < n; r++) {
        const av = Math.abs(M[r][col]);
        if (av > pivVal) {
          pivVal = av;
          pivRow = r;
        }
      }
      if (!Number.isFinite(pivVal) || pivVal < 1e-14) return null;
      if (pivRow !== col) {
        const tmpRow = M[col];
        M[col] = M[pivRow];
        M[pivRow] = tmpRow;
        const tmpB = rhs[col];
        rhs[col] = rhs[pivRow];
        rhs[pivRow] = tmpB;
      }
      const diag = M[col][col];
      for (let r = col + 1; r < n; r++) {
        const factor = M[r][col] / diag;
        M[r][col] = 0;
        for (let c = col + 1; c < n; c++) {
          M[r][c] -= factor * M[col][c];
        }
        rhs[r] -= factor * rhs[col];
      }
    }
    const x = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let sum = rhs[i];
      for (let c = i + 1; c < n; c++) {
        sum -= M[i][c] * x[c];
      }
      x[i] = sum / M[i][i];
      if (!Number.isFinite(x[i])) return null;
    }
    return x;
  }

  function stepThetaRK4(theta, omega, dt, gAcc, L) {
    const f1 = function (th, om) { return om; };
    const f2 = function (th) { return -(gAcc / L) * Math.sin(th); };
    const k1t = f1(theta, omega);
    const k1w = f2(theta);
    const k2t = f1(theta + 0.5 * dt * k1t, omega + 0.5 * dt * k1w);
    const k2w = f2(theta + 0.5 * dt * k1t);
    const k3t = f1(theta + 0.5 * dt * k2t, omega + 0.5 * dt * k2w);
    const k3w = f2(theta + 0.5 * dt * k2t);
    const k4t = f1(theta + dt * k3t, omega + dt * k3w);
    const k4w = f2(theta + dt * k3t);
    return {
      theta: theta + (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t),
      omega: omega + (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w)
    };
  }

  function drawPivotMount(ctx, cx, cy, pal) {
    ctx.save();
    ctx.strokeStyle = pal.inkStrong;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy);
    ctx.lineTo(cx + 24, cy);
    ctx.stroke();

    ctx.strokeStyle = K.withAlpha(pal.ink, 0.35);
    ctx.lineWidth = 1.2;
    for (let dx = -20; dx <= 20; dx += 8) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy);
      ctx.lineTo(cx + dx + 5, cy - 7);
      ctx.stroke();
    }
    ctx.fillStyle = pal.inkStrong;
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function fitText(ctx, text, x, y, maxW) {
    if (typeof K.drawFittedText === 'function') {
      K.drawFittedText(ctx, text, x, y, maxW);
    } else if (maxW && maxW > 0) {
      ctx.fillText(text, x, y, maxW);
    } else {
      ctx.fillText(text, x, y);
    }
  }

  function countLegendRows(ctx, x, items, maxRight) {
    if (!maxRight || maxRight <= x) return 1;
    ctx.save();
    ctx.font = K.FONTS.sans;
    let cx = x;
    let rows = 1;
    items.forEach(function (it, idx) {
      const tw = ctx.measureText(it.label).width;
      const itemW = 21 + tw;
      if (idx > 0 && cx > x && cx + itemW > maxRight) {
        cx = x;
        rows += 1;
      }
      const availW = Math.max(24, maxRight - (cx + 21));
      cx += 21 + Math.min(tw, availW) + 14;
    });
    ctx.restore();
    return rows;
  }

  function drawLegendRow(ctx, x, y, items, pal, maxRight, rowGap) {
    const rightLimit = maxRight || 1e6;
    const dy = rowGap || 20;
    ctx.save();
    ctx.font = K.FONTS.sans;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let cx = x;
    let cy = y;
    let rows = 1;
    items.forEach(function (it, idx) {
      const swatchW = 16;
      const gapSw = 5;
      const tw = ctx.measureText(it.label).width;
      const itemW = swatchW + gapSw + tw;
      if (idx > 0 && cx > x && cx + itemW > rightLimit) {
        cx = x;
        cy += dy;
        rows += 1;
      }
      ctx.save();
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.lw || 2.4;
      if (it.dash) ctx.setLineDash(it.dash);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + swatchW, cy);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = pal.text;
      const availW = Math.max(24, rightLimit - (cx + swatchW + gapSw));
      if (tw > availW) {
        fitText(ctx, it.label, cx + swatchW + gapSw, cy, availW);
      } else {
        ctx.fillText(it.label, cx + swatchW + gapSw, cy);
      }
      cx += swatchW + gapSw + Math.min(tw, availW) + 14;
    });
    ctx.restore();
    return rows;
  }

  /* ========================================================================
     01 · Hero Lab: Subtle Animated Constrained Trajectory on Circular Manifold
     ======================================================================== */

  EduDeck.registerLab('hero-dae', function (mountEl, api) {
    mountEl.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-canvas';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    mountEl.appendChild(canvas);

    let pal = api.getPalette();
    const gAcc = 9.81;
    const L = 1.0;
    let theta = 1.15;
    let omega = 0;
    const trail = [];

    function draw() {
      const fit = K.fitCanvas(canvas, 360);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      /* Match Hero background seamlessly (pal.bg, not pal.canvasBg) */
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      /* Architectural faint blueprint grid */
      const step = 36;
      ctx.strokeStyle = K.withAlpha(pal.ink, pal.theme === 'dark' ? 0.045 : 0.045);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = step; gx < w; gx += step) {
        ctx.moveTo(gx + 0.5, 0);
        ctx.lineTo(gx + 0.5, h);
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.moveTo(0, gy + 0.5);
        ctx.lineTo(w, gy + 0.5);
      }
      ctx.stroke();

      const cx = w * 0.72;
      const cy = h * 0.42;
      const R = Math.min(w * 0.25, h * 0.37);

      /* Concentric ghost level sets g(x,y) = c */
      [0.72, 1.24].forEach(function (scale) {
        ctx.strokeStyle = K.withAlpha(pal.teal, pal.theme === 'dark' ? 0.10 : 0.09);
        ctx.lineWidth = 1.1;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(cx, cy, R * scale, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      /* Primary circular constraint manifold g(x,y) = 0 */
      ctx.strokeStyle = K.withAlpha(pal.teal, pal.theme === 'dark' ? 0.42 : 0.36);
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Projection ticks pulling nearby level sets onto the manifold */
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * Math.PI * 2 + 0.25;
        const xOut = cx + R * 1.22 * Math.cos(ang);
        const yOut = cy + R * 1.22 * Math.sin(ang);
        const xIn = cx + R * 1.03 * Math.cos(ang);
        const yIn = cy + R * 1.03 * Math.sin(ang);
        K.drawArrow(ctx, xOut, yOut, xIn, yIn, K.withAlpha(pal.blue, 0.25), 1.3, 6);
      }

      /* Coordinate crosshairs through pivot */
      ctx.strokeStyle = K.withAlpha(pal.ink, 0.14);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - R * 1.35, cy);
      ctx.lineTo(cx + R * 1.35, cy);
      ctx.moveTo(cx, cy - R * 0.8);
      ctx.lineTo(cx, cy + R * 1.32);
      ctx.stroke();

      /* Tapering trajectory ribbon along manifold */
      if (trail.length > 2) {
        for (let i = 1; i < trail.length; i++) {
          const frac = i / trail.length;
          ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.08 + 0.42 * frac);
          ctx.lineWidth = 1.6 + 2.4 * frac;
          ctx.beginPath();
          ctx.moveTo(cx + R * Math.sin(trail[i - 1]), cy + R * Math.cos(trail[i - 1]));
          ctx.lineTo(cx + R * Math.sin(trail[i]), cy + R * Math.cos(trail[i]));
          ctx.stroke();
        }
      }

      const bx = cx + R * Math.sin(theta);
      const by = cy + R * Math.cos(theta);

      /* Rigid rod */
      ctx.strokeStyle = K.withAlpha(pal.inkStrong, 0.55);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(bx, by);
      ctx.stroke();

      /* Pivot dot */
      ctx.fillStyle = K.withAlpha(pal.inkStrong, 0.65);
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();

      /* Exact Lagrange tension multiplier arrow inward */
      const tension = Math.max(0.25, L * omega * omega + gAcc * Math.cos(theta));
      const fLen = K.clamp(tension * (R * 0.032), 20, R * 0.58);
      const nx = (cx - bx) / R;
      const ny = (cy - by) / R;
      K.drawArrow(ctx, bx, by, bx + nx * fLen, by + ny * fLen, K.withAlpha(pal.cardinal, 0.78), 2.5, 9);

      /* Tangent velocity arrow */
      const tx = Math.cos(theta);
      const ty = -Math.sin(theta);
      const vLen = K.clamp(omega * R * 0.14, -R * 0.45, R * 0.45);
      if (Math.abs(vLen) > 6) {
        K.drawArrow(ctx, bx, by, bx + tx * vLen, by + ty * vLen, K.withAlpha(pal.blue, 0.68), 2.2, 8);
      }

      /* Constrained mass bob */
      ctx.fillStyle = K.withAlpha(pal.cardinal, 0.18);
      ctx.beginPath();
      ctx.arc(bx, by, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(bx, by, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.bg;
      ctx.beginPath();
      ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    api.registerAnimationLoop(function (dt) {
      const sub = 4;
      const hStep = (dt * 0.62) / sub;
      for (let i = 0; i < sub; i++) {
        const next = stepThetaRK4(theta, omega, hStep, gAcc, L);
        theta = next.theta;
        omega = next.omega;
      }
      trail.push(theta);
      if (trail.length > 52) trail.shift();
      draw();
    });

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     02 · Motivating Problem: Free Fall vs. Constrained Rigid Pendulum
     ======================================================================== */

  EduDeck.registerLab('dae-problem', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Constrained pendulum compared with unconstrained free-fall mass'
    });

    const gAcc = 9.81;
    const L = 1.0;
    let theta0Deg = 68;
    let playing = true;
    let showForces = true;
    let simTime = 0;
    let theta = (theta0Deg * Math.PI) / 180;
    let omega = 0;
    let arcTrail = [];
    let fallTrail = [];

    function resetSim() {
      simTime = 0;
      theta = (theta0Deg * Math.PI) / 180;
      omega = 0;
      arcTrail = [{ x: L * Math.sin(theta), y: -L * Math.cos(theta) }];
      fallTrail = [{ x: L * Math.sin(theta), y: -L * Math.cos(theta) }];
      draw();
    }

    const playBtn = K.addButton(ui.toolbar, 'Pause', function () {
      playing = !playing;
      playBtn.setLabel(playing ? 'Pause' : 'Play');
    }, { primary: true });

    K.addButton(ui.toolbar, 'Reset', resetSim);

    K.addSlider(ui.toolbar, {
      label: 'Release θ₀',
      min: 25,
      max: 115,
      step: 1,
      value: theta0Deg,
      format: function (v) { return Math.round(v) + '°'; },
      onInput: function (v) {
        theta0Deg = v;
        resetSim();
      }
    });

    K.addToggle(ui.toolbar, 'Force Vectors', showForces, function (v) {
      showForces = v;
      draw();
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const compact = w < 440;
      const legItems = [
        { label: 'Constrained DAE', color: pal.cardinal },
        { label: 'Unconstrained ODE', color: pal.amber, dash: [4, 4] }
      ];
      const legX = compact ? 12 : 18;
      const legRows = countLegendRows(ctx, legX, legItems, w - 10);
      const legBottom = 20 + (legRows - 1) * 18 + 12;
      const topMargin = Math.max(compact ? 54 : 38, legBottom + 8);
      const scale = Math.min(w * (compact ? 0.27 : 0.32), (h - topMargin - 28) * 0.46);
      const cx = w * 0.5;
      const cy = topMargin + scale + 4;

      const toX = function (x) { return cx + x * scale; };
      const toY = function (y) { return cy - y * scale; };

      /* Subtle axes through pivot */
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(20, cy);
      ctx.lineTo(w - 20, cy);
      ctx.moveTo(cx, Math.max(36, legBottom + 2));
      ctx.lineTo(cx, h - 20);
      ctx.stroke();

      /* Algebraic manifold circle x^2 + y^2 = L^2 */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, L * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Manifold label placed cleanly in bottom-left away from force vectors */
      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      fitText(ctx, 'x² + y² = L²', 14, h - 10, Math.max(80, cx - 20));

      /* Free-fall trajectory (unconstrained ODE) */
      const x0 = L * Math.sin((theta0Deg * Math.PI) / 180);
      const y0 = -L * Math.cos((theta0Deg * Math.PI) / 180);
      const fallT = simTime % 1.45;
      const fx = x0;
      const fy = y0 - 0.5 * gAcc * fallT * fallT;

      const x = L * Math.sin(theta);
      const y = -L * Math.cos(theta);
      const bx = toX(x);
      const by = toY(y);

      ctx.strokeStyle = K.withAlpha(pal.amber, 0.72);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(x0), toY(y0));
      ctx.lineTo(toX(fx), Math.min(h - 16, toY(fy)));
      ctx.stroke();
      ctx.setLineDash([]);

      if (toY(fy) < h - 12) {
        ctx.fillStyle = pal.amber;
        ctx.beginPath();
        ctx.arc(toX(fx), toY(fy), 6.5, 0, Math.PI * 2);
        ctx.fill();
        if (fallT > 0.08 && Math.hypot(toX(fx) - bx, toY(fy) - by) > 32) {
          ctx.font = K.FONTS.sans;
          ctx.fillStyle = pal.amber;
          const ffW = ctx.measureText('Free fall').width;
          const ffY = K.clamp(toY(fy), legBottom + 16, h - 16);
          if (toX(fx) + 11 + ffW <= w - 8) {
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText('Free fall', toX(fx) + 11, ffY);
          } else {
            ctx.textAlign = 'right';
            ctx.textBaseline = 'bottom';
            ctx.fillText('Free fall', w - 8, K.clamp(toY(fy) - 12, legBottom + 18, h - 14));
          }
        }
      }

      /* Constrained arc trail */
      if (arcTrail.length > 1) {
        ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.35);
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < arcTrail.length; i++) {
          const px = toX(arcTrail[i].x);
          const py = toY(arcTrail[i].y);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      /* Rigid rod */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(bx, by);
      ctx.stroke();
      drawPivotMount(ctx, cx, cy, pal);

      /* Force vectors */
      const tension = L * omega * omega + gAcc * Math.cos(theta);
      if (showForces) {
        const fScale = scale * 0.042;
        /* Gravity downward */
        K.drawArrow(ctx, bx, by, bx, by + gAcc * fScale, pal.blue, 2.4, 9);
        ctx.font = K.FONTS.mono;
        ctx.fillStyle = pal.blue;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('mg₀', Math.min(w - 38, bx + 8), Math.min(h - 22, by + gAcc * fScale - 14));

        /* Rod constraint force -2λ(x,y) along rod */
        const dirX = -x / L;
        const dirY = -y / L;
        const tPix = K.clamp(tension * fScale, -scale * 0.65, scale * 0.72);
        if (Math.abs(tPix) > 6) {
          const endX = bx + dirX * tPix;
          const endY = by - dirY * tPix;
          K.drawArrow(ctx, bx, by, endX, endY, pal.cardinal, 2.6, 9);
          ctx.fillStyle = pal.cardinal;
          const midX = bx + dirX * tPix * 0.65;
          const midY = by - dirY * tPix * 0.65;
          const sideSign = x >= 0 ? -1 : 1;
          ctx.textAlign = sideSign < 0 ? 'right' : 'left';
          ctx.textBaseline = 'middle';
          const tx2 = K.clamp(midX + sideSign * 14, sideSign < 0 ? 44 : 12, sideSign < 0 ? w - 12 : w - 44);
          const ty2 = K.clamp(midY - 8, legBottom + 16, h - 18);
          ctx.fillText('2λL', tx2, ty2);
        }
      }

      /* Constrained mass bob */
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.canvasBg;
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();

      drawLegendRow(ctx, legX, 20, legItems, pal, w - 10, 18);

      const gVal = x * x + y * y - L * L;
      const gap = Math.hypot(fx, fy) - L;
      ui.setReadout([
        { key: 't', val: K.fmt(simTime, 2) + ' s' },
        { key: 'g(x,y)', val: K.fmtSci(Math.abs(gVal), 1) },
        { key: 'Tension 2λL', val: K.fmt(tension, 2) + ' N' },
        { key: 'Free-fall Δr', val: K.fmt(Math.max(0, gap), 2) + ' m' }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      const sub = 4;
      const hStep = (dt * 0.85) / sub;
      for (let i = 0; i < sub; i++) {
        const nxt = stepThetaRK4(theta, omega, hStep, gAcc, L);
        theta = nxt.theta;
        omega = nxt.omega;
      }
      simTime += dt * 0.85;
      arcTrail.push({ x: L * Math.sin(theta), y: -L * Math.cos(theta) });
      if (arcTrail.length > 64) arcTrail.shift();
      draw();
    });

    resetSim();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     04 · Explicit ODE vs. DAE: Singular Perturbation Limit ε → 0
     ======================================================================== */

  EduDeck.registerLab('dae-vs-ode', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Singular perturbation stiff ODE collapsing onto DAE manifold as epsilon approaches zero'
    });

    let logEps = -1.2;
    let exactDae = false;
    let z0 = -0.35;
    const x0 = 1.2;

    const epsSlider = K.addSlider(ui.toolbar, {
      label: 'log₁₀ ε',
      min: -3.0,
      max: 0.0,
      step: 0.05,
      value: logEps,
      format: function (v) { return exactDae ? '0 (DAE)' : Math.pow(10, v).toExponential(1); },
      onInput: function (v) {
        logEps = v;
        exactDae = false;
        epsSlider.output.textContent = Math.pow(10, v).toExponential(1);
        draw();
      }
    });

    K.addSlider(ui.toolbar, {
      label: 'Initial z₀',
      min: -0.7,
      max: 1.5,
      step: 0.05,
      value: z0,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) {
        z0 = v;
        draw();
      }
    });

    K.addButton(ui.toolbar, 'Snap ε = 0', function () {
      exactDae = true;
      epsSlider.output.textContent = '0 (DAE)';
      draw();
    }, { primary: true });

    function simulatePerturb(eps) {
      const T = 3.2;
      const dt = 0.008;
      const N = Math.round(T / dt);
      const ts = new Array(N + 1);
      const xs = new Array(N + 1);
      const zs = new Array(N + 1);
      let x = x0;
      let z = eps === 0 ? (x0 * x0 - 0.55) : z0;
      ts[0] = 0;
      xs[0] = x;
      zs[0] = z;

      for (let n = 0; n < N; n++) {
        let xn = x;
        let zn = z;
        for (let it = 0; it < 6; it++) {
          const F1 = (1 + 0.55 * dt) * xn - 0.45 * dt * zn - x;
          const F2 = -dt * xn * xn + (eps + dt) * zn - eps * z + 0.55 * dt;
          const j11 = 1 + 0.55 * dt;
          const j12 = -0.45 * dt;
          const j21 = -2 * dt * xn;
          const j22 = eps + dt;
          const det = j11 * j22 - j12 * j21;
          if (Math.abs(det) < 1e-14) break;
          const dx = (F1 * j22 - F2 * j12) / det;
          const dz = (j11 * F2 - j21 * F1) / det;
          xn -= dx;
          zn -= dz;
          if (Math.hypot(dx, dz) < 1e-12) break;
        }
        x = xn;
        z = zn;
        ts[n + 1] = (n + 1) * dt;
        xs[n + 1] = x;
        zs[n + 1] = z;
      }
      return { ts: ts, xs: xs, zs: zs };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const eps = exactDae ? 0 : Math.pow(10, logEps);
      const sol = simulatePerturb(eps);
      const dae = simulatePerturb(0);

      const compact = w < 460;
      const legItems = [
        { label: compact ? 'g=0 (DAE)' : 'Manifold / Exact DAE', color: pal.teal },
        { label: exactDae ? 'DAE path' : 'Trajectory (ε>0)', color: pal.cardinal }
      ];
      const legX = compact ? 12 : 70;
      const legRows = countLegendRows(ctx, legX, legItems, w - 10);
      const topY = 14 + legRows * 20 + 24;
      drawLegendRow(ctx, legX, 16, legItems, pal, w - 10, 18);

      const leftX = compact ? 62 : 72;
      const gap = compact ? 66 : 80;
      const availW = Math.max(180, w - leftX - gap - (compact ? 12 : 18));
      const leftW = Math.max(92, Math.round(availW * 0.52));
      const rightW = Math.max(88, availW - leftW);
      const plotH = Math.max(110, h - topY - 48);
      const leftRect = { x: leftX, y: topY, w: leftW, h: plotH };
      const rightRect = { x: leftRect.x + leftRect.w + gap, y: topY, w: rightW, h: plotH };

      /* Left Panel: Phase plane (x, z) */
      const leftOpts = {
        xMin: -0.6,
        xMax: 1.4,
        yMin: -0.8,
        yMax: 1.6,
        xLabel: compact ? 'x (diff)' : 'x (differential)',
        yLabel: compact ? 'z' : 'z (fast / alg)',
        yLabelOffset: compact ? 44 : 52,
        title: compact ? 'Phase (x, z)' : 'Phase Plane (x, z)'
      };
      if (compact) {
        leftOpts.xTicks = [-0.5, 0.5, 1.4];
        leftOpts.yTicks = [0, 1];
        leftOpts.yFormat = function (v) { return String(v); };
      }
      const axL = K.drawAxesFrame(ctx, leftRect, pal, leftOpts);

      ctx.save();
      ctx.beginPath();
      ctx.rect(leftRect.x, leftRect.y, leftRect.w, leftRect.h);
      ctx.clip();

      /* Algebraic manifold z = x^2 - 0.55 */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const xv = -0.6 + (2.0 * i) / 80;
        const zv = xv * xv - 0.55;
        const px = axL.toX(xv);
        const py = axL.toY(zv);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Vertical snap line at ε = 0 from off-manifold z0 */
      if (exactDae) {
        K.drawArrow(ctx, axL.toX(x0), axL.toY(z0), axL.toX(x0), axL.toY(x0 * x0 - 0.55), pal.amber, 2.2, 8);
      }

      /* Simulated trajectory */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i < sol.xs.length; i++) {
        const px = axL.toX(sol.xs[i]);
        const py = axL.toY(sol.zs[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Start dot */
      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(axL.toX(x0), axL.toY(z0), 5.2, 0, Math.PI * 2);
      ctx.fill();

      /* End dot */
      const last = sol.xs.length - 1;
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(axL.toX(sol.xs[last]), axL.toY(sol.zs[last]), 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      /* Right Panel: z(t) time response showing fast boundary layer */
      const rightOpts = {
        xMin: 0,
        xMax: 3.2,
        yMin: -0.8,
        yMax: 1.6,
        xLabel: 'time t',
        yLabel: 'z(t)',
        yLabelOffset: compact ? 42 : 52,
        title: compact ? 'Layer z(t)' : 'Transient Layer z(t)'
      };
      if (compact) {
        rightOpts.xTicks = [0, 1.5, 3];
        rightOpts.yTicks = [0, 1];
        rightOpts.yFormat = function (v) { return String(v); };
      }
      const axR = K.drawAxesFrame(ctx, rightRect, pal, rightOpts);

      ctx.save();
      ctx.beginPath();
      ctx.rect(rightRect.x, rightRect.y, rightRect.w, rightRect.h);
      ctx.clip();

      /* Exact DAE curve (dashed teal) */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let i = 0; i < dae.ts.length; i++) {
        const px = axR.toX(dae.ts[i]);
        const py = axR.toY(dae.zs[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      /* Stiff ODE / DAE curve */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < sol.ts.length; i++) {
        const px = axR.toX(sol.ts[i]);
        const py = axR.toY(sol.zs[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      let maxGAfter = 0;
      for (let i = Math.floor(sol.xs.length * 0.25); i < sol.xs.length; i++) {
        const g = Math.abs(sol.xs[i] * sol.xs[i] - 0.55 - sol.zs[i]);
        if (g > maxGAfter) maxGAfter = g;
      }

      ui.setReadout([
        { key: 'ε', val: exactDae ? '0 (exact DAE)' : eps.toExponential(1) },
        { key: 'det(M)', val: exactDae ? '0 (singular)' : eps.toExponential(1) },
        { key: 'Slow |g| (t>0.8)', val: K.fmtSci(maxGAfter, 1) },
        { status: exactDae ? 'info' : (eps < 0.02 ? 'warn' : 'ok'), val: exactDae ? 'Index-1 DAE' : (eps < 0.02 ? 'Stiff layer' : 'Smooth ODE') }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     05 · Semi-Explicit DAE Form: Differential x Driving Algebraic z
     ======================================================================== */

  EduDeck.registerLab('dae-semi', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Semi-explicit DAE showing smooth differential x slaving algebraic z on manifold g(x,z)=0'
    });

    let mode = 'monotone';
    let playing = true;
    let t = 0;
    let xVal = 0.4;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'monotone', label: 'Monotone' },
        { value: 'steep', label: 'Steep' },
        { value: 'fold', label: 'Fold check' }
      ],
      value: mode,
      onChange: function (v) {
        mode = v;
        draw();
      }
    });

    const playBtn = K.addButton(ui.toolbar, 'Pause', function () {
      playing = !playing;
      playBtn.setLabel(playing ? 'Pause' : 'Play');
    }, { primary: true });

    const xSlider = K.addSlider(ui.toolbar, {
      label: 'State x',
      min: -1.6,
      max: 1.6,
      step: 0.02,
      value: xVal,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) {
        playing = false;
        playBtn.setLabel('Play');
        xVal = v;
        draw();
      }
    });

    function gEval(x, z) {
      if (mode === 'monotone') return z + 0.25 * Math.sin(2.0 * z) - x;
      if (mode === 'steep') return z + 0.45 * Math.sin(2.0 * z) - x;
      /* fold check: z^3 - 1.05 z - x = 0 has folds at z = ±sqrt(0.35) */
      return z * z * z - 1.05 * z - x;
    }

    function gzEval(z) {
      if (mode === 'monotone') return 1 + 0.50 * Math.cos(2.0 * z);
      if (mode === 'steep') return 1 + 0.90 * Math.cos(2.0 * z);
      return 3 * z * z - 1.05;
    }

    function solveZ(x, guess) {
      if (mode === 'fold') {
        /* Upper positive branch z > sqrt(0.35) when x > -0.414, else unique real root */
        let z = guess !== undefined ? guess : (x >= -0.38 ? 1.2 : -1.2);
        for (let it = 0; it < 20; it++) {
          const r = gEval(x, z);
          const dg = gzEval(z);
          if (Math.abs(dg) < 1e-6) break;
          const dz = r / dg;
          z -= K.clamp(dz, -0.6, 0.6);
          if (Math.abs(r) < 1e-13) break;
        }
        return z;
      }
      let z = x * 0.7;
      for (let it = 0; it < 16; it++) {
        const r = gEval(x, z);
        const dg = gzEval(z);
        z -= r / Math.max(0.04, dg);
        if (Math.abs(r) < 1e-13) break;
      }
      return z;
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const rect = { x: 72, y: 42, w: w - 98, h: h - 96 };
      const axes = K.drawAxesFrame(ctx, rect, pal, {
        xMin: -1.8,
        xMax: 1.8,
        yMin: -1.6,
        yMax: 1.6,
        xLabel: 'Differential state x(t)',
        yLabel: 'Algebraic state z(t)',
        yLabelOffset: 52,
        title: mode === 'fold' ? 'Fold Manifold: g(x,z) = z³ − 1.05z − x = 0' : 'Index-1 Manifold: g(x,z) = 0'
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();

      /* Draw complete manifold curve parametrically via z -> x(z) */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const steps = 160;
      for (let i = 0; i <= steps; i++) {
        const zv = -1.6 + (3.2 * i) / steps;
        let xv;
        if (mode === 'monotone') xv = zv + 0.25 * Math.sin(2.0 * zv);
        else if (mode === 'steep') xv = zv + 0.45 * Math.sin(2.0 * zv);
        else xv = zv * zv * zv - 1.05 * zv;
        const px = axes.toX(xv);
        const py = axes.toY(zv);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Highlight singular fold points if in fold mode */
      if (mode === 'fold') {
        const zf = Math.sqrt(1.05 / 3);
        const xf = zf * zf * zf - 1.05 * zf;
        [[-xf, -zf], [xf, zf]].forEach(function (pt) {
          ctx.fillStyle = pal.amber;
          ctx.beginPath();
          ctx.arc(axes.toX(pt[0]), axes.toY(pt[1]), 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = K.FONTS.mono;
          ctx.fillStyle = pal.amber;
          ctx.textAlign = pt[0] > 0 ? 'left' : 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText('g_z = 0', axes.toX(pt[0]) + (pt[0] > 0 ? 10 : -10), axes.toY(pt[1]));
        });
      }

      const zVal = solveZ(xVal);
      const gz = gzEval(zVal);
      const res = Math.abs(gEval(xVal, zVal));

      /* Projection guide lines from x-axis to manifold to z-axis */
      const px = axes.toX(xVal);
      const py = axes.toY(zVal);
      ctx.strokeStyle = K.withAlpha(pal.blue, 0.72);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(px, rect.y + rect.h);
      ctx.lineTo(px, py);
      ctx.lineTo(rect.x, py);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Tangent arrow along manifold in true screen aspect ratio */
      if (Math.abs(gz) > 0.05) {
        const slope = 1 / gz;
        const sx = rect.w / 3.6;
        const sy = rect.h / 3.2;
        const dir = Math.cos(t) >= 0 ? 1 : -1;
        const vx = dir * sx;
        const vy = -dir * slope * sy;
        const vNorm = Math.hypot(vx, vy);
        const len = 42;
        K.drawArrow(
          ctx,
          px,
          py,
          px + (vx / vNorm) * len,
          py + (vy / vNorm) * len,
          pal.cardinal,
          2.2,
          8
        );
      }

      /* Active state dot */
      ctx.fillStyle = K.withAlpha(pal.cardinal, 0.22);
      ctx.beginPath();
      ctx.arc(px, py, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(px, py, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const nearFold = Math.abs(gz) < 0.22;
      ui.setReadout([
        { key: 'x(t)', val: K.fmt(xVal, 2) },
        { key: 'z(t)', val: K.fmt(zVal, 2) },
        { key: '∂g/∂z', val: K.fmt(gz, 2) },
        { key: '|g|', val: K.fmtSci(res, 1) },
        { status: nearFold ? 'warn' : 'ok', val: nearFold ? 'Near fold (g_z→0)' : 'Index-1 regular' }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      t += dt * 1.05;
      xVal = 1.35 * Math.sin(t);
      xSlider.setValue(xVal, true);
      draw();
    });

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     06 · Circuit Kirchhoff DAE: Live RC / RLC Nodal Network
     ======================================================================== */

  EduDeck.registerLab('dae-circuit', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'RC and RLC Kirchhoff circuit DAE showing instantaneous algebraic node jumps and smooth capacitor voltage'
    });

    let topology = 'RC';
    let inputWave = 'square';
    let capC = 0.8;
    let resR3 = 1.2;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'RC', label: 'RC DAE' },
        { value: 'RLC', label: 'RLC DAE' }
      ],
      value: topology,
      onChange: function (v) { topology = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'step', label: 'Step' },
        { value: 'square', label: 'Square' },
        { value: 'sine', label: 'Sine' }
      ],
      value: inputWave,
      onChange: function (v) { inputWave = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'C',
      min: 0.2,
      max: 2.0,
      step: 0.1,
      value: capC,
      format: function (v) { return K.fmt(v, 1) + ' F'; },
      onInput: function (v) { capC = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Load R₃',
      min: 0.4,
      max: 3.0,
      step: 0.1,
      value: resR3,
      format: function (v) { return K.fmt(v, 1) + ' Ω'; },
      onInput: function (v) { resR3 = v; draw(); }
    });

    function vinOf(t) {
      if (inputWave === 'step') return t >= 0.6 ? 1.0 : 0.0;
      if (inputWave === 'square') return (Math.floor(t / 2.2) % 2 === 0) ? 1.0 : -0.4;
      return 0.85 * Math.sin(1.9 * t) + 0.15;
    }

    function simulateCircuit() {
      const R1 = 1.0;
      const R2 = 0.8;
      const Lval = 0.55;
      const G1 = 1 / R1;
      const G2 = 1 / R2;
      const G3 = 1 / resR3;
      const T = 6.6;
      const dt = 0.015;
      const N = Math.round(T / dt);

      const ts = new Array(N + 1);
      const vins = new Array(N + 1);
      const v1s = new Array(N + 1);
      const vcs = new Array(N + 1);

      let vc = 0;
      let iL = 0;
      let maxKcl = 0;

      for (let n = 0; n <= N; n++) {
        const t = n * dt;
        const vin = vinOf(t);
        ts[n] = t;
        vins[n] = vin;

        if (n === 0) {
          const v1Init = topology === 'RC'
            ? (G1 * vin + G2 * vc) / (G1 + G2 + G3)
            : (G1 * vin - iL) / (G1 + G3);
          v1s[0] = v1Init;
          vcs[0] = vc;
          continue;
        }

        if (topology === 'RC') {
          /* Implicit Backward Euler exact 2x2 descriptor solve for (vc, v1) */
          const A = [
            [capC / dt + G2, -G2],
            [-G2, G1 + G2 + G3]
          ];
          const b = [(capC / dt) * vc, G1 * vin];
          const sol = solveLinear(A, b);
          if (sol) {
            vc = sol[0];
            v1s[n] = sol[1];
            vcs[n] = vc;
            const kcl = Math.abs((sol[1] - vin) * G1 + (sol[1] - vc) * G2 + sol[1] * G3);
            if (kcl > maxKcl) maxKcl = kcl;
          }
        } else {
          /* RLC DAE: C vc' = iL, L iL' = v1 - vc - R2 iL, 0 = (v1 - vin)G1 + v1 G3 + iL */
          const A = [
            [capC / dt, -1, 0],
            [1, Lval / dt + R2, -1],
            [0, 1, G1 + G3]
          ];
          const b = [(capC / dt) * vc, (Lval / dt) * iL, G1 * vin];
          const sol = solveLinear(A, b);
          if (sol) {
            vc = sol[0];
            iL = sol[1];
            v1s[n] = sol[2];
            vcs[n] = vc;
            const kcl = Math.abs((sol[2] - vin) * G1 + sol[2] * G3 + iL);
            if (kcl > maxKcl) maxKcl = kcl;
          }
        }
      }
      return { ts: ts, vins: vins, v1s: v1s, vcs: vcs, maxKcl: maxKcl };
    }

    function drawCircuitSchematic(ctx, box) {
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);

      const yTop = box.y + box.h * (box.h < 95 ? 0.38 : 0.36);
      const yBot = box.y + box.h * (box.h < 95 ? 0.72 : 0.74);
      const xIn = box.x + box.w * 0.14;
      const xN1 = box.x + box.w * 0.50;
      const xC = box.x + box.w * 0.84;

      /* Wires */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xIn, yBot);
      ctx.lineTo(xC, yBot);
      ctx.moveTo(xIn, yTop);
      ctx.lineTo(xIn, yTop + 14);
      ctx.moveTo(xIn, yBot - 14);
      ctx.lineTo(xIn, yBot);
      /* Top wire segments */
      ctx.moveTo(xIn, yTop);
      ctx.lineTo(xN1, yTop);
      ctx.lineTo(xC, yTop);
      /* R3 branch */
      ctx.moveTo(xN1, yTop);
      ctx.lineTo(xN1, yBot);
      /* Capacitor branch */
      ctx.moveTo(xC, yTop);
      ctx.lineTo(xC, yTop + (yBot - yTop) * 0.42);
      ctx.moveTo(xC, yTop + (yBot - yTop) * 0.58);
      ctx.lineTo(xC, yBot);
      ctx.stroke();

      /* Source circle */
      const yMid = (yTop + yBot) * 0.5;
      ctx.fillStyle = pal.surface;
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(xIn, yMid, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      /* Resistor boxes */
      const drawRes = function (rx, ry, rw, rh, lbl) {
        ctx.fillStyle = pal.surface2;
        ctx.strokeStyle = pal.inkStrong;
        ctx.lineWidth = 1.6;
        ctx.fillRect(rx - rw * 0.5, ry - rh * 0.5, rw, rh);
        ctx.strokeRect(rx - rw * 0.5, ry - rh * 0.5, rw, rh);
        ctx.font = K.FONTS.mono;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(lbl, rx, ry - rh * 0.5 - 4);
      };

      drawRes((xIn + xN1) * 0.5, yTop, 30, 11, 'R₁');
      drawRes((xN1 + xC) * 0.5, yTop, 32, 11, topology === 'RLC' ? 'R₂+L' : 'R₂');
      drawRes(xN1, yMid, 12, 28, '');
      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('R₃', xN1 + 10, yMid);

      /* Capacitor plates */
      const yCap1 = yTop + (yBot - yTop) * 0.42;
      const yCap2 = yTop + (yBot - yTop) * 0.58;
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(xC - 13, yCap1);
      ctx.lineTo(xC + 13, yCap1);
      ctx.moveTo(xC - 13, yCap2);
      ctx.lineTo(xC + 13, yCap2);
      ctx.stroke();

      /* Node badges */
      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(xN1, yTop, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = K.FONTS.monoBold;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(box.w < 410 ? 'v₁' : 'v₁ (alg)', xN1, yTop - 8);

      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(xC, yTop, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.cardinal;
      ctx.fillText('v_C', xC, yTop - 8);

      ctx.fillStyle = pal.blue;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('v_in', xIn, yBot + 4);
      ctx.restore();
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 260 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const sim = simulateCircuit();
      const compact = w < 440;

      /* Top schematic strip + wrapped legend + Bottom waveform plot */
      const schemY = compact ? 10 : 12;
      const schemH = compact ? 84 : Math.min(116, Math.max(92, h * 0.34));
      drawCircuitSchematic(ctx, { x: compact ? 12 : 18, y: schemY, w: w - (compact ? 24 : 36), h: schemH });

      const legItems = compact
        ? [
            { label: 'v_in(t)', color: pal.textMuted, dash: [5, 4] },
            { label: 'v₁ alg. (jumps)', color: pal.teal },
            { label: 'v_C diff. (smooth)', color: pal.cardinal }
          ]
        : [
            { label: 'v_in(t)', color: pal.textMuted, dash: [5, 4] },
            { label: 'v₁ algebraic (jumps)', color: pal.teal },
            { label: 'v_C differential (smooth)', color: pal.cardinal }
          ];
      const legX = compact ? 14 : 68;
      const legStartY = schemY + schemH + 14;
      const legRowGap = 20;
      const legRows = countLegendRows(ctx, legX, legItems, w - 10);
      const legBottomY = legStartY + (legRows - 1) * legRowGap + 10;

      const plotY = Math.max(schemY + schemH + 34, legBottomY + 8);
      const plotX = 72;
      const plotRect = { x: plotX, y: plotY, w: w - plotX - (compact ? 14 : 20), h: Math.max(88, h - plotY - 46) };
      const ax = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 6.6,
        yMin: -0.6,
        yMax: 1.25,
        xLabel: 'time t [s]',
        yLabel: 'Voltage [V]',
        yLabelOffset: 52
      });

      drawLegendRow(ctx, legX, legStartY, legItems, pal, w - 10, legRowGap);

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      const drawTrace = function (vals, color, lw, dash) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        if (dash) ctx.setLineDash(dash);
        ctx.beginPath();
        for (let i = 0; i < sim.ts.length; i++) {
          const px = ax.toX(sim.ts[i]);
          const py = ax.toY(vals[i]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      };

      drawTrace(sim.vins, pal.textMuted, 1.8, [5, 4]);
      drawTrace(sim.v1s, pal.teal, 2.4, null);
      drawTrace(sim.vcs, pal.cardinal, 2.7, null);
      ctx.restore();

      const last = sim.ts.length - 1;
      ui.setReadout([
        { key: 'Topology', val: topology + ' (Index 1)' },
        { key: 'End v₁', val: K.fmt(sim.v1s[last], 2) + ' V' },
        { key: 'End v_C', val: K.fmt(sim.vcs[last], 2) + ' V' },
        { key: 'Max KCL', val: K.fmtSci(sim.maxKcl, 1) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     07 · Pendulum Lagrange DAE: Live States (x, y, u, v, λ)
     ======================================================================== */

  EduDeck.registerLab('dae-pendulum', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Cartesian pendulum showing live Lagrange multiplier tension waveform'
    });

    const gAcc = 9.81;
    let L = 1.0;
    let theta0Deg = 105;
    let playing = true;
    let simTime = 0;
    let theta = (theta0Deg * Math.PI) / 180;
    let omega = 0;
    const hist = [];

    function resetSim() {
      simTime = 0;
      theta = (theta0Deg * Math.PI) / 180;
      omega = 0;
      hist.length = 0;
      pushSample();
      draw();
    }

    function pushSample() {
      const x = L * Math.sin(theta);
      const y = -L * Math.cos(theta);
      const u = L * omega * Math.cos(theta);
      const v = L * omega * Math.sin(theta);
      const lam = (u * u + v * v - gAcc * y) / (2 * L * L);
      hist.push({ t: simTime, x: x, y: y, u: u, v: v, lam: lam });
      if (hist.length > 220) hist.shift();
    }

    const playBtn = K.addButton(ui.toolbar, 'Pause', function () {
      playing = !playing;
      playBtn.setLabel(playing ? 'Pause' : 'Play');
    }, { primary: true });

    K.addButton(ui.toolbar, 'Reset', resetSim);

    K.addSlider(ui.toolbar, {
      label: 'Release θ₀',
      min: 20,
      max: 150,
      step: 5,
      value: theta0Deg,
      format: function (v) { return Math.round(v) + '°'; },
      onInput: function (v) { theta0Deg = v; resetSim(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Length L',
      min: 0.7,
      max: 1.4,
      step: 0.1,
      value: L,
      format: function (v) { return K.fmt(v, 1) + ' m'; },
      onInput: function (v) { L = v; resetSim(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 300, mobileMinH: 250 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const cur = hist[hist.length - 1] || { t: 0, x: L, y: 0, u: 0, v: 0, lam: 0 };

      /* Left zone: Cartesian pendulum */
      const leftW = Math.min(w * 0.44, 290);
      const cx = leftW * 0.52;
      const cy = h * 0.50;
      const pxScale = Math.min(leftW * 0.38, h * 0.36) / L;

      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(16, cy);
      ctx.lineTo(leftW - 10, cy);
      ctx.moveTo(cx, 24);
      ctx.lineTo(cx, h - 24);
      ctx.stroke();

      /* Constraint circle */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, L * pxScale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const bx = cx + cur.x * pxScale;
      const by = cy - cur.y * pxScale;

      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(bx, by);
      ctx.stroke();
      drawPivotMount(ctx, cx, cy, pal);

      /* Multiplier tension vector (-2λx, -2λy) */
      const fx = -2 * cur.lam * cur.x;
      const fy = -2 * cur.lam * cur.y;
      const fScale = pxScale * 0.04;
      const flen = Math.hypot(fx, fy) * fScale;
      if (flen > 5) {
        const cap = Math.min(flen, L * pxScale * 0.78) / flen;
        K.drawArrow(ctx, bx, by, bx + fx * fScale * cap, by - fy * fScale * cap, pal.cardinal, 2.6, 9);
      }

      /* Velocity vector (u, v) */
      const vScale = pxScale * 0.14;
      const vlen = Math.hypot(cur.u, cur.v) * vScale;
      if (vlen > 5) {
        const cap = Math.min(vlen, L * pxScale * 0.58) / vlen;
        K.drawArrow(ctx, bx, by, bx + cur.u * vScale * cap, by - cur.v * vScale * cap, pal.blue, 2.2, 8);
      }

      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(bx, by, 7.8, 0, Math.PI * 2);
      ctx.fill();

      /* Right zone: Live λ(t) waveform */
      const plotRect = { x: leftW + 66, y: 42, w: Math.max(115, w - leftW - 84), h: h - 94 };
      const tMax = Math.max(4.5, cur.t);
      const tMin = Math.max(0, tMax - 4.5);
      const lamBound = Math.max(12, Math.ceil((2.2 * gAcc) / L));
      const ax = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: tMin,
        xMax: tMax,
        yMin: -lamBound * 0.35,
        yMax: lamBound,
        xLabel: 'time t [s]',
        yLabel: 'λ(t)',
        yLabelOffset: 48,
        title: 'Lagrange Multiplier λ(t)'
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Zero line highlighting compression threshold λ < 0 */
      const yZero = ax.toY(0);
      ctx.strokeStyle = K.withAlpha(pal.amber, 0.7);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plotRect.x, yZero);
      ctx.lineTo(plotRect.x + plotRect.w, yZero);
      ctx.stroke();
      ctx.setLineDash([]);

      if (hist.length > 1) {
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < hist.length; i++) {
          const px = ax.toX(hist[i].t);
          const py = ax.toY(hist[i].lam);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(ax.toX(cur.t), ax.toY(cur.lam), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const speed = Math.hypot(cur.u, cur.v);
      ui.setReadout([
        { key: '(x, y)', val: '(' + K.fmt(cur.x, 2) + ', ' + K.fmt(cur.y, 2) + ')' },
        { key: '|v|', val: K.fmt(speed, 2) + ' m/s' },
        { key: 'λ(t)', val: K.fmt(cur.lam, 2) },
        { status: cur.lam >= 0 ? 'ok' : 'warn', val: cur.lam >= 0 ? 'Rod in tension' : 'Rod in compression' }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      const sub = 4;
      const hStep = (dt * 0.85) / sub;
      for (let i = 0; i < sub; i++) {
        const nxt = stepThetaRK4(theta, omega, hStep, gAcc, L);
        theta = nxt.theta;
        omega = nxt.omega;
      }
      simTime += dt * 0.85;
      pushSample();
      draw();
    });

    resetSim();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     08 · Differential Index: Step-by-Step Differentiation Visualizer
     ======================================================================== */

  EduDeck.registerLab('dae-index', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Step-by-step differentiation ladder counting differential index'
    });

    const SYSTEMS = {
      pendulum: {
        name: 'Rigid Pendulum',
        index: 3,
        steps: [
          { tag: 'k = 0  Original', eq: 'x² + y² − L² = 0', vars: 'Positions (x, y) only, λ absent', done: false },
          { tag: 'k = 1  First d/dt', eq: 'x u + y v = 0', vars: 'Velocities (u, v) appear, λ absent', done: false },
          { tag: 'k = 2  Second d/dt', eq: 'u² + v² − g₀ y − 2λL²/m = 0', vars: 'Multiplier λ solved algebraically', done: false },
          { tag: 'k = 3  Third d/dt', eq: 'dλ/dt = −(3 m g₀ / 2L²) v', vars: 'Explicit ODE for λ̇ reached (ν = 3)', done: true }
        ]
      },
      stokes: {
        name: 'Incompressible Flow',
        index: 2,
        steps: [
          { tag: 'k = 0  Original', eq: 'D u = 0  (div u = 0)', vars: 'Velocity u constrained, pressure p absent', done: false },
          { tag: 'k = 1  First d/dt', eq: 'D M⁻¹(f − G p) = 0', vars: 'Pressure Poisson equation yields p', done: false },
          { tag: 'k = 2  Second d/dt', eq: 'dp/dt = (D M⁻¹ G)⁻¹ D M⁻¹ ḟ', vars: 'Explicit ODE for ṗ reached (ν = 2)', done: true }
        ]
      },
      circuit: {
        name: 'RC Kirchhoff Circuit',
        index: 1,
        steps: [
          { tag: 'k = 0  Original', eq: '(G₁+G₂+G₃)v₁ = G₂v_C + G₁v_in', vars: '∂g/∂v₁ nonzero and directly invertible', done: false },
          { tag: 'k = 1  First d/dt', eq: 'dv₁/dt = (G₂ v̇_C + G₁ v̇_in)/G_tot', vars: 'Explicit ODE for v̇₁ reached (ν = 1)', done: true }
        ]
      }
    };

    let sysKey = 'pendulum';
    let stepK = 0;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'pendulum', label: 'Pendulum (ν=3)' },
        { value: 'stokes', label: 'Stokes (ν=2)' },
        { value: 'circuit', label: 'RC (ν=1)' }
      ],
      value: sysKey,
      onChange: function (v) {
        sysKey = v;
        stepK = 0;
        draw();
      }
    });

    K.addButton(ui.toolbar, 'Differentiate (d/dt)', function () {
      const maxK = SYSTEMS[sysKey].index;
      stepK = stepK < maxK ? stepK + 1 : 0;
      draw();
    }, { primary: true });

    K.addButton(ui.toolbar, 'Reset', function () {
      stepK = 0;
      draw();
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 330, { minH: 330, mobileMinH: 280 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const sys = SYSTEMS[sysKey];
      const nSteps = sys.steps.length;
      const compact = w < 440;
      const padX = compact ? 10 : 24;
      const padY = compact ? 10 : 20;
      const gapY = compact ? 18 : 20;
      const innerPad = compact ? 10 : 14;
      const boxW = w - padX * 2;
      const boxH = Math.min(68, (h - padY * 2 - gapY * (nSteps - 1)) / nSteps);
      const totalH = nSteps * boxH + (nSteps - 1) * gapY;
      const startY = (h - totalH) * 0.5;
      const vInset = boxH < 56 ? 6 : 9;

      for (let i = 0; i < nSteps; i++) {
        const st = sys.steps[i];
        const bx = padX;
        const by = startY + i * (boxH + gapY);
        const reached = i <= stepK;
        const isCurrent = i === stepK;

        /* Clean uniform-bordered card (zero left colored vertical stripe) */
        ctx.save();
        ctx.fillStyle = isCurrent
          ? (st.done ? pal.tealSoft : pal.cardinalSoft)
          : (reached ? pal.surface : K.withAlpha(pal.surface2, 0.55));
        ctx.strokeStyle = isCurrent
          ? (st.done ? pal.teal : pal.cardinal)
          : (reached ? pal.borderStrong : pal.border);
        ctx.lineWidth = isCurrent ? 2 : 1.2;
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

        /* Step badge text */
        const tagLabel = compact ? ('k=' + i + ':') : st.tag;
        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = isCurrent ? (st.done ? pal.teal : pal.cardinal) : (reached ? pal.inkStrong : pal.textMuted);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const tagW = ctx.measureText(tagLabel).width;
        ctx.fillText(tagLabel, bx + innerPad, by + vInset);

        /* Equation */
        ctx.font = K.FONTS.mono;
        ctx.fillStyle = reached ? pal.inkStrong : pal.textMuted;
        if (compact) {
          const eqX = bx + innerPad + tagW + 10;
          ctx.textAlign = 'left';
          fitText(ctx, st.eq, eqX, by + vInset, Math.max(60, bx + boxW - innerPad - eqX));
        } else {
          ctx.textAlign = 'right';
          fitText(ctx, st.eq, bx + boxW - innerPad, by + vInset, Math.max(60, boxW - innerPad * 2 - tagW - 14));
        }

        /* Description row */
        ctx.font = K.FONTS.sans;
        ctx.fillStyle = reached ? pal.text : pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        fitText(ctx, st.vars, bx + innerPad, by + boxH - (vInset - 1), Math.max(80, boxW - innerPad * 2));
        ctx.restore();

        /* Arrow to next step */
        if (i < nSteps - 1) {
          const ax = w * 0.5;
          const y1 = by + boxH + 2;
          const y2 = by + boxH + gapY - 2;
          const activeEdge = i < stepK;
          K.drawArrow(ctx, ax, y1, ax, y2, activeEdge ? pal.cardinal : pal.borderStrong, activeEdge ? 2.2 : 1.4, 7);
          ctx.font = K.FONTS.mono;
          ctx.fillStyle = activeEdge ? pal.cardinal : pal.textMuted;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText('d/dt', ax + 10, (y1 + y2) * 0.5);
        }
      }

      const done = stepK === sys.index;
      ui.setReadout([
        { key: 'System', val: sys.name },
        { key: 'Step k', val: stepK + ' / ' + sys.index },
        { key: 'Index ν', val: String(sys.index) },
        { status: done ? 'ok' : 'info', val: done ? 'Explicit ODE reached' : 'Click Differentiate' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     09 · Index-1 vs. Index-2 & 3: Derivative Noise Amplification Test
     ======================================================================== */

  EduDeck.registerLab('dae-index-compare', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Perturbation amplification across index-1, index-2, and index-3 differential algebraic equations'
    });

    let amp = 0.025;
    let omega = 10;
    let viewMode = 'waves';

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'waves', label: 'Waveforms' },
        { value: 'gain', label: 'Gain vs ω' }
      ],
      value: viewMode,
      onChange: function (v) { viewMode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Noise A',
      min: 0.0,
      max: 0.06,
      step: 0.005,
      value: amp,
      format: function (v) { return K.fmt(v, 3); },
      onInput: function (v) { amp = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Freq ω',
      min: 2,
      max: 24,
      step: 1,
      value: omega,
      format: function (v) { return Math.round(v) + ' rad/s'; },
      onInput: function (v) { omega = v; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 330, { minH: 330, mobileMinH: 270 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      if (viewMode === 'waves') {
        const N = 260;
        const T = 3.0;
        const padL = 68;
        const padR = 20;
        const gapY = 28;
        const rowH = Math.max(52, (h - 78 - gapY * 2) / 3);
        const panels = [
          {
            idx: 1,
            title: 'Index 1: z₁ = q + δ(t)',
            color: pal.teal,
            yLim: 1.5,
            base: function (t) { return Math.sin(1.4 * t); },
            pert: function (t) { return Math.sin(1.4 * t) + amp * Math.sin(omega * t); }
          },
          {
            idx: 2,
            title: 'Index 2: z₂ = q̇ + δ̇(t)  (×ω)',
            color: pal.amber,
            yLim: 2.5,
            base: function (t) { return 1.4 * Math.cos(1.4 * t); },
            pert: function (t) { return 1.4 * Math.cos(1.4 * t) + amp * omega * Math.cos(omega * t); }
          },
          {
            idx: 3,
            title: 'Index 3: z₃ = q̈ + δ̈(t)  (×ω²)',
            color: pal.cardinal,
            yLim: Math.max(4.5, 2.5 + amp * omega * omega * 1.1),
            base: function (t) { return -1.96 * Math.sin(1.4 * t); },
            pert: function (t) { return -1.96 * Math.sin(1.4 * t) - amp * omega * omega * Math.sin(omega * t); }
          }
        ];

        panels.forEach(function (p, k) {
          const rect = { x: padL, y: 24 + k * (rowH + gapY), w: w - padL - padR, h: rowH };
          const tLim = Math.max(1, Math.floor(p.yLim));
          const ax = K.drawAxesFrame(ctx, rect, pal, {
            xMin: 0,
            xMax: T,
            yMin: -p.yLim,
            yMax: p.yLim,
            yTicks: [-tLim, 0, tLim],
            xTicks: k === 2 ? [0, 1, 2, 3] : [],
            xLabel: k === 2 ? 'time t' : null
          });

          ctx.save();
          ctx.beginPath();
          ctx.rect(rect.x, rect.y, rect.w, rect.h);
          ctx.clip();

          /* Smooth exact solution */
          ctx.strokeStyle = K.withAlpha(pal.ink, 0.45);
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          for (let i = 0; i <= N; i++) {
            const tv = (T * i) / N;
            const px = ax.toX(tv);
            const py = ax.toY(p.base(tv));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.setLineDash([]);

          /* Perturbed solution */
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i <= N; i++) {
            const tv = (T * i) / N;
            const px = ax.toX(tv);
            const py = ax.toY(p.pert(tv));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();

          /* Inline panel label above top-left */
          ctx.font = K.FONTS.sansBold;
          ctx.fillStyle = p.color;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'bottom';
          fitText(ctx, p.title, rect.x + 2, rect.y - 3, Math.max(80, rect.w - 4));
        });
      } else {
        const ws = [];
        const g1 = [];
        const g2 = [];
        const g3 = [];
        for (let wv = 1; wv <= 24; wv++) {
          ws.push(wv);
          g1.push(1);
          g2.push(wv);
          g3.push(wv * wv);
        }
        const activeIdx = Math.round(omega) - 1;
        K.drawLogPlot(
          ctx,
          { x: 14, y: 12, w: w - 28, h: h - 22 },
          [
            { label: 'Index 1 (1×)', xs: ws, values: g1, color: pal.teal, activeIndex: activeIdx },
            { label: 'Index 2 (ω×)', xs: ws, values: g2, color: pal.amber, activeIndex: activeIdx },
            { label: 'Index 3 (ω²×)', xs: ws, values: g3, color: pal.cardinal, activeIndex: activeIdx }
          ],
          pal,
          {
            title: 'Error Amplification Factor vs. Frequency ω',
            xLabel: 'Perturbation frequency ω [rad/s]',
            yLabel: 'Gain factor',
            yMinExp: 0,
            yMaxExp: 3,
            legendPos: 'top-left'
          }
        );
      }

      const e1 = amp;
      const e2 = amp * omega;
      const e3 = amp * omega * omega;
      ui.setReadout([
        { key: 'Idx-1 err', val: K.fmt(e1, 3) },
        { key: 'Idx-2 err', val: K.fmt(e2, 2) },
        { key: 'Idx-3 err', val: K.fmt(e3, 2) },
        { status: e3 > 2.0 ? 'err' : (e3 > 0.6 ? 'warn' : 'ok'), val: e3 > 2.0 ? 'Severe blowup' : 'Moderate error' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     10 · Consistent Initial Values: Drag Off Manifold & Project onto T M
     ======================================================================== */

  EduDeck.registerLab('dae-ic', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Interactive initial state projection onto consistent constraint manifold and tangent velocity'
    });

    const L = 1.0;
    const gAcc = 9.81;
    let x0 = 0.85;
    let y0 = -0.92;
    let velAngleDeg = -18;
    const speedMag = 1.5;
    let dragging = false;
    let projProgress = 0;
    let projActive = false;
    let geom = { cx: 200, cy: 150, scale: 100 };

    K.addButton(ui.toolbar, 'Project Consistent', function () {
      projActive = true;
      projProgress = 0;
    }, { primary: true });

    K.addButton(ui.toolbar, 'Perturb Off', function () {
      projActive = false;
      projProgress = 0;
      x0 = 0.88;
      y0 = -0.94;
      velAngleDeg = -15;
      velSlider.setValue(velAngleDeg, true);
      draw();
    });

    const velSlider = K.addSlider(ui.toolbar, {
      label: 'Velocity dir',
      min: -180,
      max: 180,
      step: 5,
      value: velAngleDeg,
      format: function (v) { return Math.round(v) + '°'; },
      onInput: function (v) {
        velAngleDeg = v;
        projActive = false;
        projProgress = 0;
        draw();
      }
    });

    function computeProjection() {
      const r = Math.max(0.12, Math.hypot(x0, y0));
      const xs = (L * x0) / r;
      const ys = (L * y0) / r;
      const ang = (velAngleDeg * Math.PI) / 180;
      const u0 = speedMag * Math.cos(ang);
      const v0 = speedMag * Math.sin(ang);
      const radDot = (u0 * xs + v0 * ys) / (L * L);
      const us = u0 - radDot * xs;
      const vs = v0 - radDot * ys;
      const lamS = (us * us + vs * vs - gAcc * ys) / (2 * L * L);
      return {
        xs: xs, ys: ys,
        u0: u0, v0: v0,
        us: us, vs: vs,
        gErr: x0 * x0 + y0 * y0 - L * L,
        gDotErr: 2 * (x0 * u0 + y0 * v0),
        lamS: lamS
      };
    }

    function updatePointer(ev) {
      const rect = ui.canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const nx = (px - geom.cx) / geom.scale;
      const ny = -(py - geom.cy) / geom.scale;
      const r = Math.hypot(nx, ny);
      if (r > 0.18 && r < 1.75) {
        x0 = nx;
        y0 = ny;
        projActive = false;
        projProgress = 0;
        draw();
      }
    }

    ui.canvas.style.cursor = 'grab';
    ui.canvas.addEventListener('pointerdown', function (ev) {
      dragging = true;
      ui.canvas.style.cursor = 'grabbing';
      if (ui.canvas.setPointerCapture) ui.canvas.setPointerCapture(ev.pointerId);
      updatePointer(ev);
    });
    ui.canvas.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      updatePointer(ev);
    });
    ui.canvas.addEventListener('pointerup', function () {
      dragging = false;
      ui.canvas.style.cursor = 'grab';
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 305, { minH: 305, mobileMinH: 255 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const compact = w < 440;
      const legItems = [
        { label: 'Drag initial state (q₀, v₀)', color: pal.cardinal },
        { label: 'Projected tangent state', color: pal.teal }
      ];
      const legX = compact ? 12 : 18;
      const legTop = 18;
      const legGap = 20;
      const legRows = countLegendRows(ctx, legX, legItems, w - 10);
      const legBottom = legTop + (legRows - 1) * legGap + 12;

      const cx = w * 0.5;
      const cy = legBottom + (h - legBottom - 12) * 0.52;
      const scale = Math.min(w * 0.28, (h - legBottom - 26) * 0.42);
      geom = { cx: cx, cy: cy, scale: scale };
      const toX = function (x) { return cx + x * scale; };
      const toY = function (y) { return cy - y * scale; };

      /* Axes */
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(24, cy);
      ctx.lineTo(w - 24, cy);
      ctx.moveTo(cx, legBottom + 6);
      ctx.lineTo(cx, h - 16);
      ctx.stroke();

      /* Constraint manifold circle */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, L * scale, 0, Math.PI * 2);
      ctx.stroke();

      const p = computeProjection();

      /* Tangent line at projected point (xs, ys) */
      const tx = -p.ys / L;
      const ty = p.xs / L;
      ctx.strokeStyle = K.withAlpha(pal.blue, 0.52);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(p.xs - tx * 0.9), toY(p.ys - ty * 0.9));
      ctx.lineTo(toX(p.xs + tx * 0.9), toY(p.ys + ty * 0.9));
      ctx.stroke();
      ctx.setLineDash([]);

      /* Projection arrow from raw (x0, y0) to (xs, ys) */
      if (Math.hypot(x0 - p.xs, y0 - p.ys) > 0.03) {
        K.drawArrow(ctx, toX(x0), toY(y0), toX(p.xs), toY(p.ys), pal.amber, 2, 8);
      }

      /* Raw inconsistent state (cardinal) */
      const vScale = scale * 0.44;
      K.drawArrow(ctx, toX(x0), toY(y0), toX(x0) + p.u0 * vScale, toY(y0) - p.v0 * vScale, K.withAlpha(pal.cardinal, 0.78), 2.2, 8);
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(toX(x0), toY(y0), 7.5, 0, Math.PI * 2);
      ctx.fill();

      /* Consistent projected state (teal) */
      K.drawArrow(ctx, toX(p.xs), toY(p.ys), toX(p.xs) + p.us * vScale, toY(p.ys) - p.vs * vScale, pal.blue, 2.6, 9);
      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(toX(p.xs), toY(p.ys), 6.2, 0, Math.PI * 2);
      ctx.fill();

      /* Hint & legend */
      drawLegendRow(ctx, legX, legTop, legItems, pal, w - 10, legGap);

      const consistent = Math.abs(p.gErr) < 0.02 && Math.abs(p.gDotErr) < 0.04;
      ui.setReadout([
        { key: '|g(q₀)|', val: K.fmt(Math.abs(p.gErr), 3) },
        { key: '|ġ(q₀,v₀)|', val: K.fmt(Math.abs(p.gDotErr), 3) },
        { key: 'Consistent λ*', val: K.fmt(p.lamS, 2) },
        { status: consistent ? 'ok' : 'warn', val: consistent ? 'Consistent IC' : 'Needs projection' }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (!projActive) return;
      projProgress = Math.min(1, projProgress + dt * 2.4);
      const p = computeProjection();
      const rate = 1 - Math.exp(-10 * dt);
      x0 = K.lerp(x0, p.xs, rate);
      y0 = K.lerp(y0, p.ys, rate);
      const targetAng = Math.hypot(p.us, p.vs) > 1e-6
        ? (Math.atan2(p.vs, p.us) * 180) / Math.PI
        : (Math.atan2(p.xs, -p.ys) * 180) / Math.PI;
      let diff = targetAng - velAngleDeg;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      velAngleDeg += diff * rate;
      velSlider.setValue(velAngleDeg, true);
      if (projProgress >= 1) {
        x0 = p.xs;
        y0 = p.ys;
        velAngleDeg = targetAng;
        velSlider.setValue(velAngleDeg, true);
        projActive = false;
      }
      draw();
    });

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     11 · Hidden Constraints: Position, Velocity & Acceleration Manifolds
     ======================================================================== */

  EduDeck.registerLab('dae-hidden', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Pendulum displaying position, velocity, and acceleration constraint manifolds simultaneously'
    });

    const gAcc = 9.81;
    const L = 1.0;
    let theta0Deg = 85;
    let playing = true;
    let theta = (theta0Deg * Math.PI) / 180;
    let omega = 0;

    function resetSim() {
      theta = (theta0Deg * Math.PI) / 180;
      omega = 0;
      draw();
    }

    const playBtn = K.addButton(ui.toolbar, 'Pause', function () {
      playing = !playing;
      playBtn.setLabel(playing ? 'Pause' : 'Play');
    }, { primary: true });

    K.addButton(ui.toolbar, 'Reset', resetSim);

    K.addSlider(ui.toolbar, {
      label: 'Release θ₀',
      min: 30,
      max: 135,
      step: 5,
      value: theta0Deg,
      format: function (v) { return Math.round(v) + '°'; },
      onInput: function (v) { theta0Deg = v; resetSim(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 305, { minH: 305, mobileMinH: 255 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const x = L * Math.sin(theta);
      const y = -L * Math.cos(theta);
      const u = L * omega * Math.cos(theta);
      const v = L * omega * Math.sin(theta);
      const lam = (u * u + v * v - gAcc * y) / (2 * L * L);
      const gPos = x * x + y * y - L * L;
      const gVel = 2 * (x * u + y * v);
      const gAccRes = 2 * (u * u + v * v - gAcc * y - 2 * lam * L * L);

      const compact = w < 440;
      const gap = compact ? 8 : 16;
      const pad = compact ? 8 : 16;
      const colW = Math.max(70, (w - pad * 2 - gap * 2) / 3);
      const boxY = 38;
      const boxH = h - 58;

      /* Helper to frame each manifold panel */
      const framePanel = function (idx, title, color) {
        const bx = pad + idx * (colW + gap);
        ctx.fillStyle = pal.surface;
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.fillRect(bx, boxY, colW, boxH);
        ctx.strokeRect(bx + 0.5, boxY + 0.5, colW - 1, boxH - 1);
        ctx.font = K.FONTS.sansBold;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        fitText(ctx, title, bx + colW * 0.5, boxY - 6, Math.max(40, colW - 4));
        return { x: bx, y: boxY, w: colW, h: boxH };
      };

      /* Panel 1: Position manifold g = x^2 + y^2 - L^2 = 0 */
      const p1 = framePanel(0, compact ? 'g = 0 (Pos)' : 'g = 0 (Position)', pal.teal);
      const c1x = p1.x + p1.w * 0.5;
      const c1y = p1.y + p1.h * 0.5;
      const r1 = Math.min(p1.w, p1.h) * 0.35;
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(c1x, c1y, r1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c1x, c1y);
      ctx.lineTo(c1x + (x / L) * r1, c1y - (y / L) * r1);
      ctx.stroke();
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(c1x + (x / L) * r1, c1y - (y / L) * r1, 6.2, 0, Math.PI * 2);
      ctx.fill();

      /* Panel 2: Velocity manifold ġ = 2(xu + yv) = 0 -> v_radial = 0 */
      const p2 = framePanel(1, compact ? 'ġ = 0 (Vel)' : 'ġ = 0 (Velocity)', pal.blue);
      const c2x = p2.x + p2.w * 0.5;
      const c2y = p2.y + p2.h * 0.50;
      const span2 = p2.w * 0.4;
      const vt = L * omega;
      const vtMax = Math.sqrt(2 * gAcc * L * (1 - Math.cos((theta0Deg * Math.PI) / 180))) + 0.5;

      /* Forbidden radial axis cleanly bounded between top and bottom labels */
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(c2x, p2.y + 34);
      ctx.lineTo(c2x, p2.y + p2.h - 34);
      ctx.stroke();

      /* Allowed tangent line v_r = 0 */
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(c2x - span2, c2y);
      ctx.lineTo(c2x + span2, c2y);
      ctx.stroke();

      const vxPix = c2x + K.clamp(vt / vtMax, -1, 1) * span2;
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(vxPix, c2y, 6.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      fitText(ctx, 'v_t = ' + K.fmt(vt, 2), c2x, p2.y + 10, Math.max(40, p2.w - 8));
      ctx.textBaseline = 'bottom';
      fitText(ctx, compact ? 'v_r = 0' : 'v_r = 0 (locked)', c2x, p2.y + p2.h - 10, Math.max(40, p2.w - 8));

      /* Panel 3: Acceleration manifold g̈ = 0 -> λ(θ) curve */
      const p3 = framePanel(2, compact ? 'g̈ = 0 (Acc)' : 'g̈ = 0 (Accel / λ)', pal.cardinal);
      const th0 = (theta0Deg * Math.PI) / 180;
      const m3 = { x: p3.x + (compact ? 10 : 14), y: p3.y + 20, w: p3.w - (compact ? 20 : 28), h: p3.h - 54 };
      const lamMax = Math.max(12, (gAcc / (2 * L)) * (3 - 2 * Math.cos(th0)) + 2);
      const lamMin = -4;
      const toX3 = function (th) { return m3.x + ((th + Math.PI) / (2 * Math.PI)) * m3.w; };
      const toY3 = function (lv) { return m3.y + m3.h - ((lv - lamMin) / (lamMax - lamMin)) * m3.h; };

      /* Subtle λ = 0 reference line */
      ctx.strokeStyle = K.withAlpha(pal.borderStrong, 0.7);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(m3.x, toY3(0));
      ctx.lineTo(m3.x + m3.w, toY3(0));
      ctx.stroke();
      ctx.setLineDash([]);

      /* Exact energy-shell λ(θ) = (g/2L)(3cosθ - 2cosθ0) */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const thv = -th0 + (2 * th0 * i) / 80;
        const lv = (gAcc / (2 * L)) * (3 * Math.cos(thv) - 2 * Math.cos(th0));
        const px = toX3(thv);
        const py = toY3(lv);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(toX3(theta), toY3(lam), 6.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      fitText(ctx, 'λ = ' + K.fmt(lam, 2), p3.x + p3.w * 0.5, p3.y + p3.h - 8, Math.max(40, p3.w - 8));

      ui.setReadout([
        { key: '|g|', val: K.fmtSci(Math.abs(gPos), 1) },
        { key: '|ġ|', val: K.fmtSci(Math.abs(gVel), 1) },
        { key: '|g̈|', val: K.fmtSci(Math.abs(gAccRes), 1) },
        { key: 'λ(t)', val: K.fmt(lam, 2) }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      const sub = 4;
      const hStep = (dt * 0.85) / sub;
      for (let i = 0; i < sub; i++) {
        const nxt = stepThetaRK4(theta, omega, hStep, gAcc, L);
        theta = nxt.theta;
        omega = nxt.omega;
      }
      draw();
    });

    resetSim();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     12 · Constraint Drift Problem: Unstabilized Index-1 Pendulum
     ======================================================================== */

  EduDeck.registerLab('dae-drift', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Unstabilized index-1 pendulum showing quadratic constraint drift off circular manifold'
    });

    const gAcc = 9.81;
    const L = 1.0;
    let method = 'heun';
    let hStep = 0.04;
    let horizon = 12;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'euler', label: 'Euler' },
        { value: 'heun', label: 'Heun (RK2)' },
        { value: 'rk4', label: 'RK4' }
      ],
      value: method,
      onChange: function (v) { method = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Step h',
      min: 0.01,
      max: 0.07,
      step: 0.005,
      value: hStep,
      format: function (v) { return K.fmt(v, 3) + ' s'; },
      onInput: function (v) { hStep = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Horizon T',
      min: 6,
      max: 24,
      step: 2,
      value: horizon,
      format: function (v) { return Math.round(v) + ' s'; },
      onInput: function (v) { horizon = v; draw(); }
    });

    function rhsIndex1(s) {
      const x = s[0], y = s[1], u = s[2], v = s[3];
      const r2 = Math.max(0.04, x * x + y * y);
      const lam = (u * u + v * v - gAcc * y) / (2 * r2);
      return [u, v, -2 * lam * x, -gAcc - 2 * lam * y];
    }

    function integrateDrift() {
      const th0 = 1.15;
      let s = [L * Math.sin(th0), -L * Math.cos(th0), 0, 0];
      const N = Math.min(2400, Math.round(horizon / hStep));
      const ts = [];
      const xs = [];
      const ys = [];
      const gErrs = [];
      const gdErrs = [];

      for (let n = 0; n <= N; n++) {
        const t = n * hStep;
        ts.push(t);
        xs.push(s[0]);
        ys.push(s[1]);
        gErrs.push(Math.max(1e-15, Math.abs(s[0] * s[0] + s[1] * s[1] - L * L)));
        gdErrs.push(Math.max(1e-15, Math.abs(2 * (s[0] * s[2] + s[1] * s[3]))));

        if (Math.hypot(s[0], s[1]) > 5.0) break;

        if (method === 'euler') {
          const k1 = rhsIndex1(s);
          s = [s[0] + hStep * k1[0], s[1] + hStep * k1[1], s[2] + hStep * k1[2], s[3] + hStep * k1[3]];
        } else if (method === 'heun') {
          const k1 = rhsIndex1(s);
          const sp = [s[0] + hStep * k1[0], s[1] + hStep * k1[1], s[2] + hStep * k1[2], s[3] + hStep * k1[3]];
          const k2 = rhsIndex1(sp);
          s = [
            s[0] + 0.5 * hStep * (k1[0] + k2[0]),
            s[1] + 0.5 * hStep * (k1[1] + k2[1]),
            s[2] + 0.5 * hStep * (k1[2] + k2[2]),
            s[3] + 0.5 * hStep * (k1[3] + k2[3])
          ];
        } else {
          const k1 = rhsIndex1(s);
          const s2 = [s[0] + 0.5 * hStep * k1[0], s[1] + 0.5 * hStep * k1[1], s[2] + 0.5 * hStep * k1[2], s[3] + 0.5 * hStep * k1[3]];
          const k2 = rhsIndex1(s2);
          const s3 = [s[0] + 0.5 * hStep * k2[0], s[1] + 0.5 * hStep * k2[1], s[2] + 0.5 * hStep * k2[2], s[3] + 0.5 * hStep * k2[3]];
          const k3 = rhsIndex1(s3);
          const s4 = [s[0] + hStep * k3[0], s[1] + hStep * k3[1], s[2] + hStep * k3[2], s[3] + hStep * k3[3]];
          const k4 = rhsIndex1(s4);
          s = [
            s[0] + (hStep / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
            s[1] + (hStep / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
            s[2] + (hStep / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
            s[3] + (hStep / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3])
          ];
        }
      }
      return { ts: ts, xs: xs, ys: ys, gErrs: gErrs, gdErrs: gdErrs };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 305, { minH: 305, mobileMinH: 255 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const sim = integrateDrift();

      /* Left: (x, y) orbit showing outward spiral drift */
      const compact = w < 440;
      const leftW = Math.min(w * 0.42, 270);
      const cx = leftW * 0.52;
      const cy = h * 0.52;
      let maxR = 1.35;
      for (let i = 0; i < sim.xs.length; i++) {
        const r = Math.hypot(sim.xs[i], sim.ys[i]);
        if (r > maxR && r < 2.6) maxR = r;
      }
      const scale = Math.min(leftW * 0.38, (h - 52) * 0.42) / (maxR * 0.96);

      ctx.save();
      ctx.beginPath();
      ctx.rect(6, 32, Math.max(40, leftW - 12), Math.max(40, h - 38));
      ctx.clip();

      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, L * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      for (let i = 0; i < sim.xs.length; i++) {
        const px = cx + sim.xs[i] * scale;
        const py = cy - sim.ys[i] * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      drawPivotMount(ctx, cx, cy, pal);
      ctx.restore();

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const orbitTitle = compact ? 'Drifting Orbit' : 'Drifting Orbit (x, y)';
      fitText(ctx, orbitTitle, cx, 10, Math.max(60, Math.min(leftW - 12, (cx - 8) * 2)));

      /* Right: Semi-log drift plot */
      K.drawLogPlot(
        ctx,
        { x: leftW + 8, y: 8, w: Math.max(150, w - leftW - 14), h: h - 16 },
        [
          { label: compact ? '|g(t)|' : 'Position |g(t)|', xs: sim.ts, values: sim.gErrs, color: pal.cardinal },
          { label: compact ? '|ġ(t)|' : 'Velocity |ġ(t)|', xs: sim.ts, values: sim.gdErrs, color: pal.amber, dash: [5, 3] }
        ],
        pal,
        {
          title: compact ? 'Constraint Drift' : 'Secular Constraint Drift',
          xLabel: 'time t [s]',
          yLabel: 'Drift error',
          xInt: false,
          yMinExp: -9,
          yMaxExp: 1,
          legendPos: 'top'
        }
      );

      const last = sim.gErrs.length - 1;
      ui.setReadout([
        { key: 'Integrator', val: method.toUpperCase() },
        { key: 'Final |g(T)|', val: K.fmtSci(sim.gErrs[last], 1) },
        { key: 'Final |ġ(T)|', val: K.fmtSci(sim.gdErrs[last], 1) },
        { status: sim.gErrs[last] > 0.05 ? 'err' : 'warn', val: sim.gErrs[last] > 0.05 ? 'Severe drift' : 'Growing drift' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     13 · Baumgarte Stabilization: Damped Attractor Pullback
     ======================================================================== */

  EduDeck.registerLab('dae-baumgarte', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Baumgarte stabilization pulling drifting pendulum trajectories back onto circular manifold'
    });

    const gAcc = 9.81;
    const L = 1.0;
    let alpha = 5.0;
    let beta = 5.0;
    let initErr = 0.16;

    const alphaSlider = K.addSlider(ui.toolbar, {
      label: 'α (damp)',
      min: 0,
      max: 12,
      step: 0.5,
      value: alpha,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { alpha = v; draw(); }
    });

    const betaSlider = K.addSlider(ui.toolbar, {
      label: 'β (stiff)',
      min: 0,
      max: 12,
      step: 0.5,
      value: beta,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { beta = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Start Δr₀',
      min: 0.0,
      max: 0.25,
      step: 0.025,
      value: initErr,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { initErr = v; draw(); }
    });

    K.addButton(ui.toolbar, 'Critical (α=β=5)', function () {
      alpha = 5.0;
      beta = 5.0;
      alphaSlider.setValue(5.0, true);
      betaSlider.setValue(5.0, true);
      draw();
    }, { primary: true });

    function simBaumgarte(aVal, bVal) {
      const hStep = 0.025;
      const T = 8.0;
      const N = Math.round(T / hStep);
      const r0 = L + initErr;
      const th0 = 1.05;
      let s = [r0 * Math.sin(th0), -r0 * Math.cos(th0), 0, 0];

      const rhs = function (st) {
        const x = st[0], y = st[1], u = st[2], v = st[3];
        const r2 = Math.max(0.05, x * x + y * y);
        const gPos = r2 - L * L;
        const gVel = 2 * (x * u + y * v);
        const lam = (u * u + v * v - gAcc * y + aVal * gVel + 0.5 * bVal * bVal * gPos) / (2 * r2);
        return [u, v, -2 * lam * x, -gAcc - 2 * lam * y];
      };

      const ts = [];
      const xs = [];
      const ys = [];
      const errs = [];
      for (let n = 0; n <= N; n++) {
        ts.push(n * hStep);
        xs.push(s[0]);
        ys.push(s[1]);
        errs.push(Math.max(1e-13, Math.abs(s[0] * s[0] + s[1] * s[1] - L * L)));
        if (Math.hypot(s[0], s[1]) > 4.0) break;

        const k1 = rhs(s);
        const s2 = [s[0] + 0.5 * hStep * k1[0], s[1] + 0.5 * hStep * k1[1], s[2] + 0.5 * hStep * k1[2], s[3] + 0.5 * hStep * k1[3]];
        const k2 = rhs(s2);
        const s3 = [s[0] + 0.5 * hStep * k2[0], s[1] + 0.5 * hStep * k2[1], s[2] + 0.5 * hStep * k2[2], s[3] + 0.5 * hStep * k2[3]];
        const k3 = rhs(s3);
        const s4 = [s[0] + hStep * k3[0], s[1] + hStep * k3[1], s[2] + hStep * k3[2], s[3] + hStep * k3[3]];
        const k4 = rhs(s4);
        s = [
          s[0] + (hStep / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
          s[1] + (hStep / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
          s[2] + (hStep / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
          s[3] + (hStep / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3])
        ];
      }
      return { ts: ts, xs: xs, ys: ys, errs: errs };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 305, { minH: 305, mobileMinH: 255 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const raw = simBaumgarte(0, 0);
      const stab = simBaumgarte(alpha, beta);

      /* Left: Trajectory pulling onto circle */
      const compact = w < 440;
      const leftW = Math.min(w * 0.42, 265);
      const cx = leftW * 0.52;
      const cy = h * 0.52;
      const scale = Math.min(leftW * 0.34, (h - 52) * 0.36);

      ctx.save();
      ctx.beginPath();
      ctx.rect(6, 32, Math.max(40, leftW - 12), Math.max(40, h - 38));
      ctx.clip();

      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, L * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Stabilized path */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      for (let i = 0; i < stab.xs.length; i++) {
        const px = cx + stab.xs[i] * scale;
        const py = cy - stab.ys[i] * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Start dot */
      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(cx + stab.xs[0] * scale, cy - stab.ys[0] * scale, 5.5, 0, Math.PI * 2);
      ctx.fill();
      drawPivotMount(ctx, cx, cy, pal);
      ctx.restore();

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const pbTitle = compact ? 'Pullback (x, y)' : 'Manifold Pullback';
      fitText(ctx, pbTitle, cx, 10, Math.max(60, Math.min(leftW - 12, (cx - 8) * 2)));

      /* Right: Semi-log comparison */
      K.drawLogPlot(
        ctx,
        { x: leftW + 8, y: 8, w: Math.max(150, w - leftW - 14), h: h - 16 },
        [
          { label: compact ? 'Raw' : 'Unstabilized (α=β=0)', xs: raw.ts, values: raw.errs, color: pal.amber, dash: [5, 4] },
          { label: compact ? 'Stab' : 'Baumgarte', xs: stab.ts, values: stab.errs, color: pal.teal }
        ],
        pal,
        {
          title: compact ? 'Violation |g(t)|' : 'Constraint Violation |g(t)|',
          xLabel: 'time t [s]',
          yLabel: '|g(t)|',
          xInt: false,
          yMinExp: -9,
          yMaxExp: 0,
          legendPos: 'top'
        }
      );

      const finalErr = stab.errs[stab.errs.length - 1];
      const zeta = beta > 0.01 ? alpha / beta : 0;
      let statusVal = 'Critically damped';
      let statusKind = 'ok';
      if (alpha === 0 && beta === 0) {
        statusVal = 'No stabilization';
        statusKind = 'warn';
      } else if (beta === 0) {
        statusVal = 'Zero restoring β';
        statusKind = 'warn';
      } else if (zeta < 0.85) {
        statusVal = 'Underdamped (ζ<1)';
        statusKind = 'info';
      } else if (zeta > 1.15) {
        statusVal = 'Overdamped (ζ>1)';
        statusKind = 'info';
      }

      ui.setReadout([
        { key: 'ζ = α/β', val: beta > 0.01 ? K.fmt(zeta, 2) : '0.00' },
        { key: 'Final |g(T)|', val: K.fmtSci(finalErr, 1) },
        { key: 'No-stab |g|', val: K.fmtSci(raw.errs[raw.errs.length - 1], 1) },
        { status: statusKind, val: statusVal }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     14 · Index Reduction & GGL: Stabilized Index-2 Pendulum
     ======================================================================== */

  EduDeck.registerLab('dae-ggl', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Gear-Gupta-Leimkuhler stabilized index-2 pendulum maintaining both position and velocity constraints'
    });

    const gAcc = 9.81;
    const L = 1.0;
    let hStep = 0.045;
    let theta0Deg = 95;
    let compareMode = 'naive';

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'naive', label: 'vs. Naive Idx-1' },
        { value: 'baumgarte', label: 'vs. Baumgarte' }
      ],
      value: compareMode,
      onChange: function (v) { compareMode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Step h',
      min: 0.015,
      max: 0.07,
      step: 0.005,
      value: hStep,
      format: function (v) { return K.fmt(v, 3) + ' s'; },
      onInput: function (v) { hStep = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Angle θ₀',
      min: 35,
      max: 130,
      step: 5,
      value: theta0Deg,
      format: function (v) { return Math.round(v) + '°'; },
      onInput: function (v) { theta0Deg = v; draw(); }
    });

    function runGGL() {
      const T = 6.0;
      const N = Math.round(T / hStep);
      const th0 = (theta0Deg * Math.PI) / 180;
      let x = L * Math.sin(th0);
      let y = -L * Math.cos(th0);
      let u = 0;
      let v = 0;
      let lam = (-gAcc * y) / (2 * L * L);
      let mu = 0;

      const ts = [0];
      const gErr = [1e-15];
      const gdErr = [1e-15];
      const mus = [0];

      for (let n = 1; n <= N; n++) {
        let xn = x + hStep * u;
        let yn = y + hStep * v;
        let un = u - hStep * 2 * lam * x;
        let vn = v - hStep * (gAcc + 2 * lam * y);
        let ln = lam;
        let mn = 0;

        for (let it = 0; it < 14; it++) {
          const xm = 0.5 * (x + xn);
          const ym = 0.5 * (y + yn);
          const um = 0.5 * (u + un);
          const vm = 0.5 * (v + vn);

          const R = [
            xn - x - hStep * (um - 2 * mn * xm),
            yn - y - hStep * (vm - 2 * mn * ym),
            un - u - hStep * (-2 * ln * xm),
            vn - v - hStep * (-gAcc - 2 * ln * ym),
            xn * xn + yn * yn - L * L,
            2 * (xn * un + yn * vn)
          ];
          let normR = 0;
          for (let k = 0; k < 6; k++) normR = Math.max(normR, Math.abs(R[k]));
          if (normR < 1e-13) break;

          const J = [
            [1 + hStep * mn, 0, -0.5 * hStep, 0, 0, 2 * hStep * xm],
            [0, 1 + hStep * mn, 0, -0.5 * hStep, 0, 2 * hStep * ym],
            [hStep * ln, 0, 1, 0, 2 * hStep * xm, 0],
            [0, hStep * ln, 0, 1, 2 * hStep * ym, 0],
            [2 * xn, 2 * yn, 0, 0, 0, 0],
            [2 * un, 2 * vn, 2 * xn, 2 * yn, 0, 0]
          ];
          const delta = solveLinear(J, R);
          if (!delta) break;
          let maxD = 0;
          for (let k = 0; k < 4; k++) maxD = Math.max(maxD, Math.abs(delta[k]));
          const damp = maxD > 1.2 ? 1.2 / maxD : 1.0;
          xn -= damp * delta[0];
          yn -= damp * delta[1];
          un -= damp * delta[2];
          vn -= damp * delta[3];
          ln -= damp * delta[4];
          mn -= damp * delta[5];
        }

        x = xn; y = yn; u = un; v = vn; lam = ln; mu = mn;
        ts.push(n * hStep);
        gErr.push(Math.max(1e-15, Math.abs(x * x + y * y - L * L)));
        gdErr.push(Math.max(1e-15, Math.abs(2 * (x * u + y * v))));
        mus.push(mu);
      }
      return { ts: ts, gErr: gErr, gdErr: gdErr, mus: mus };
    }

    function runBaseline() {
      const T = 6.0;
      const N = Math.round(T / hStep);
      const th0 = (theta0Deg * Math.PI) / 180;
      let s = [L * Math.sin(th0), -L * Math.cos(th0), 0, 0];
      const a = compareMode === 'baumgarte' ? 5.0 : 0;
      const b = compareMode === 'baumgarte' ? 5.0 : 0;

      const rhs = function (st) {
        const x = st[0], y = st[1], u = st[2], v = st[3];
        const r2 = Math.max(0.05, x * x + y * y);
        const lam = (u * u + v * v - gAcc * y + a * 2 * (x * u + y * v) + 0.5 * b * b * (r2 - L * L)) / (2 * r2);
        return [u, v, -2 * lam * x, -gAcc - 2 * lam * y];
      };

      const ts = [];
      const gErr = [];
      for (let n = 0; n <= N; n++) {
        ts.push(n * hStep);
        gErr.push(Math.max(1e-15, Math.abs(s[0] * s[0] + s[1] * s[1] - L * L)));
        const k1 = rhs(s);
        const s2 = [s[0] + 0.5 * hStep * k1[0], s[1] + 0.5 * hStep * k1[1], s[2] + 0.5 * hStep * k1[2], s[3] + 0.5 * hStep * k1[3]];
        const k2 = rhs(s2);
        const s3 = [s[0] + 0.5 * hStep * k2[0], s[1] + 0.5 * hStep * k2[1], s[2] + 0.5 * hStep * k2[2], s[3] + 0.5 * hStep * k2[3]];
        const k3 = rhs(s3);
        const s4 = [s[0] + hStep * k3[0], s[1] + hStep * k3[1], s[2] + hStep * k3[2], s[3] + hStep * k3[3]];
        const k4 = rhs(s4);
        s = [
          s[0] + (hStep / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
          s[1] + (hStep / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
          s[2] + (hStep / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]),
          s[3] + (hStep / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3])
        ];
      }
      return { ts: ts, gErr: gErr };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 305, { minH: 305, mobileMinH: 255 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const ggl = runGGL();
      const base = runBaseline();

      const compact = w < 460;
      const splitX = Math.round(w * (compact ? 0.54 : 0.55));

      /* Left: Semi-log constraint residuals */
      K.drawLogPlot(
        ctx,
        { x: 10, y: 8, w: splitX - 14, h: h - 16 },
        [
          { label: compareMode === 'naive' ? (compact ? 'Naive |g|' : 'Naive Idx-1 |g|') : (compact ? 'Baum. |g|' : 'Baumgarte |g|'), xs: base.ts, values: base.gErr, color: pal.cardinal },
          { label: compact ? 'GGL |g|' : 'GGL |g| (pos)', xs: ggl.ts, values: ggl.gErr, color: pal.teal },
          { label: compact ? 'GGL |ġ|' : 'GGL |ġ| (vel)', xs: ggl.ts, values: ggl.gdErr, color: pal.blue, dash: [5, 3] }
        ],
        pal,
        {
          title: compact ? 'Constraints' : 'Position & Velocity Constraints',
          xLabel: 'time t [s]',
          yLabel: 'Residual',
          xInt: false,
          yMinExp: -15,
          yMaxExp: 0,
          legendPos: 'top'
        }
      );

      /* Right: Auxiliary multiplier μ(t) scaled by 10^exp for compact non-overlapping ticks */
      let maxMu = 1e-6;
      for (let i = 0; i < ggl.mus.length; i++) {
        if (Math.abs(ggl.mus[i]) > maxMu) maxMu = Math.abs(ggl.mus[i]);
      }
      const muExp = Math.floor(Math.log10(maxMu));
      const muScale = Math.pow(10, muExp);
      const muScaledLim = Math.ceil((maxMu / muScale) * 1.25);
      const rightX = splitX + (compact ? 56 : 66);
      const rightRect = { x: rightX, y: 44, w: Math.max(82, w - rightX - 14), h: h - 98 };
      const axR = K.drawAxesFrame(ctx, rightRect, pal, {
        xMin: 0,
        xMax: 6.0,
        yMin: -muScaledLim,
        yMax: muScaledLim,
        yTicks: [-muScaledLim, 0, muScaledLim],
        xTicks: compact ? [0, 3, 6] : [0, 2, 4, 6],
        xLabel: 'time t [s]',
        yLabel: 'μ / 1e' + muExp,
        yLabelOffset: compact ? 38 : 44,
        yFormat: function (v) { return String(Math.round(v)); },
        title: compact ? 'GGL μ(t)' : 'GGL Multiplier μ(t)'
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(rightRect.x, rightRect.y, rightRect.w, rightRect.h);
      ctx.clip();

      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rightRect.x, axR.toY(0));
      ctx.lineTo(rightRect.x + rightRect.w, axR.toY(0));
      ctx.stroke();

      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i < ggl.ts.length; i++) {
        const px = axR.toX(ggl.ts[i]);
        const py = axR.toY(ggl.mus[i] / muScale);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      let maxG = 0, maxGd = 0, maxBase = 0;
      for (let i = 0; i < ggl.gErr.length; i++) {
        if (ggl.gErr[i] > maxG) maxG = ggl.gErr[i];
        if (ggl.gdErr[i] > maxGd) maxGd = ggl.gdErr[i];
      }
      for (let i = 0; i < base.gErr.length; i++) {
        if (base.gErr[i] > maxBase) maxBase = base.gErr[i];
      }

      ui.setReadout([
        { key: 'GGL max |g|', val: K.fmtSci(maxG, 1) },
        { key: 'GGL max |ġ|', val: K.fmtSci(maxGd, 1) },
        { key: 'Max |μ|', val: K.fmtSci(maxMu, 1) },
        { key: 'Baseline |g|', val: K.fmtSci(maxBase, 1) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     15 · BDF for Index-1 DAEs: Implicit BDF-1 & BDF-2 Newton Solver
     ======================================================================== */

  EduDeck.registerLab('dae-bdf', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Implicit BDF-1 and BDF-2 Newton solver stepping a nonlinear index-1 DAE directly on the manifold'
    });

    let method = 'both';
    let hStep = 0.16;
    let newtonTolExp = -12;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'bdf1', label: 'BDF-1' },
        { value: 'bdf2', label: 'BDF-2' },
        { value: 'both', label: 'Compare Both' }
      ],
      value: method,
      onChange: function (v) { method = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Step h',
      min: 0.05,
      max: 0.35,
      step: 0.025,
      value: hStep,
      format: function (v) { return K.fmt(v, 3); },
      onInput: function (v) { hStep = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: -5, label: 'tol 1e-5' },
        { value: -9, label: 'tol 1e-9' },
        { value: -12, label: 'tol 1e-12' }
      ],
      value: newtonTolExp,
      onChange: function (v) { newtonTolExp = v; draw(); }
    });

    /* Nonlinear Index-1 DAE: x' = -0.8x - 1.6z + 1.4 sin(2t),  0 = z^3 + z - x - 0.5 cos(t) */
    function fDae(t, x, z) { return -0.8 * x - 1.6 * z + 1.4 * Math.sin(2 * t); }
    function gDae(t, x, z) { return z * z * z + z - x - 0.5 * Math.cos(t); }

    function solveZInit(t, x) {
      let z = 0;
      for (let it = 0; it < 16; it++) {
        const r = gDae(t, x, z);
        z -= r / (3 * z * z + 1);
        if (Math.abs(r) < 1e-14) break;
      }
      return z;
    }

    function runBDF(order, h, tol) {
      const T = 5.0;
      const N = Math.round(T / h);
      const ts = [0];
      const xs = [0.6];
      const zs = [solveZInit(0, 0.6)];
      const gRes = [1e-15];
      let totalIters = 0;

      for (let n = 1; n <= N; n++) {
        const t = n * h;
        const useBdf2 = order === 2 && n >= 2;
        const alpha0 = useBdf2 ? 1.5 : 1.0;
        const rhsHist = useBdf2 ? (2.0 * xs[n - 1] - 0.5 * xs[n - 2]) : xs[n - 1];

        let xn = xs[n - 1];
        let zn = zs[n - 1];
        let iters = 0;
        for (let it = 0; it < 15; it++) {
          iters += 1;
          const R1 = alpha0 * xn - rhsHist - h * fDae(t, xn, zn);
          const R2 = gDae(t, xn, zn);
          if (Math.max(Math.abs(R1), Math.abs(R2)) < tol) break;
          const j11 = alpha0 + 0.8 * h;
          const j12 = 1.6 * h;
          const j21 = -1.0;
          const j22 = 3 * zn * zn + 1.0;
          const det = j11 * j22 - j12 * j21;
          xn -= (R1 * j22 - R2 * j12) / det;
          zn -= (j11 * R2 - j21 * R1) / det;
        }
        totalIters += iters;
        ts.push(t);
        xs.push(xn);
        zs.push(zn);
        gRes.push(Math.max(1e-15, Math.abs(gDae(t, xn, zn))));
      }
      return { ts: ts, xs: xs, zs: zs, gRes: gRes, avgIters: totalIters / Math.max(1, N) };
    }

    /* High-accuracy reference solution */
    const refSol = runBDF(2, 0.005, 1e-13);
    function interpRefX(t) {
      const idx = Math.min(refSol.ts.length - 2, Math.max(0, Math.floor(t / 0.005)));
      const frac = (t - refSol.ts[idx]) / 0.005;
      return K.lerp(refSol.xs[idx], refSol.xs[idx + 1], K.clamp(frac, 0, 1));
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 305, { minH: 305, mobileMinH: 255 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const tol = Math.pow(10, newtonTolExp);
      const b1 = runBDF(1, hStep, tol);
      const b2 = runBDF(2, hStep, tol);

      const compact = w < 440;
      const splitX = Math.round(w * 0.50);

      /* Left Panel: x(t) & z(t) time curves with aligned header & legend */
      const leftX = compact ? 56 : 70;
      const leftLegItems = [
        { label: 'x(t)', color: method === 'bdf1' ? pal.amber : pal.cardinal },
        { label: 'z(t)', color: pal.teal }
      ];
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      fitText(ctx, compact ? 'Index-1 States' : 'Coupled Index-1 Solution', compact ? 12 : leftX, 12, Math.max(80, splitX - (compact ? 18 : leftX + 6)));
      drawLegendRow(ctx, compact ? 12 : leftX, 40, leftLegItems, pal, splitX - 8, 18);

      const leftRect = {
        x: leftX,
        y: 58,
        w: Math.max(80, splitX - (compact ? 66 : 86)),
        h: h - 110
      };
      const leftOpts = {
        xMin: 0,
        xMax: 5.0,
        yMin: -1.2,
        yMax: 1.2,
        xLabel: 'time t',
        yLabel: 'States x, z',
        yLabelOffset: compact ? 42 : 54
      };
      if (compact) {
        leftOpts.xTicks = [0, 2.5, 5];
        leftOpts.yTicks = [-1, 0, 1];
        leftOpts.yFormat = function (v) { return String(v); };
      }
      const axL = K.drawAxesFrame(ctx, leftRect, pal, leftOpts);

      ctx.save();
      ctx.beginPath();
      ctx.rect(leftRect.x, leftRect.y, leftRect.w, leftRect.h);
      ctx.clip();

      /* Reference x(t) dashed */
      ctx.strokeStyle = K.withAlpha(pal.ink, 0.45);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i < refSol.ts.length; i += 4) {
        const px = axL.toX(refSol.ts[i]);
        const py = axL.toY(refSol.xs[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const drawSeries = function (sol, arr, color, lw) {
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.beginPath();
        for (let i = 0; i < sol.ts.length; i++) {
          const px = axL.toX(sol.ts[i]);
          const py = axL.toY(arr[i]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };

      if (method === 'bdf1' || method === 'both') drawSeries(b1, b1.xs, pal.amber, 2.2);
      if (method === 'bdf2' || method === 'both') {
        drawSeries(b2, b2.xs, pal.cardinal, 2.5);
        drawSeries(b2, b2.zs, pal.teal, 2.2);
      } else {
        drawSeries(b1, b1.zs, pal.teal, 2.2);
      }
      ctx.restore();

      /* Right Panel: Semi-log State Error & Algebraic Residual */
      const err1 = b1.ts.map(function (t, i) { return Math.max(1e-14, Math.abs(b1.xs[i] - interpRefX(t))); });
      const err2 = b2.ts.map(function (t, i) { return Math.max(1e-14, Math.abs(b2.xs[i] - interpRefX(t))); });
      const seriesR = [];
      if (method === 'bdf1' || method === 'both') {
        seriesR.push({ label: compact ? 'BDF-1' : 'BDF-1 |x−x*|', xs: b1.ts, values: err1, color: pal.amber });
      }
      if (method === 'bdf2' || method === 'both') {
        seriesR.push({ label: compact ? 'BDF-2' : 'BDF-2 |x−x*|', xs: b2.ts, values: err2, color: pal.cardinal });
      }
      const activeForG = method === 'bdf1' ? b1 : b2;
      seriesR.push({ label: compact ? '|g|' : 'Manifold |g|', xs: activeForG.ts, values: activeForG.gRes, color: pal.teal, dash: [5, 3] });

      K.drawLogPlot(
        ctx,
        { x: splitX + 4, y: 8, w: Math.max(120, w - splitX - 10), h: h - 16 },
        seriesR,
        pal,
        {
          title: compact ? 'Error & |g|' : 'Global Error & Manifold Residual',
          xLabel: 'time t',
          yLabel: 'Error',
          xInt: false,
          yMinExp: -15,
          yMaxExp: 0,
          tol: tol,
          tolLabel: compact ? 'tol' : 'Newton tol',
          legendPos: 'top'
        }
      );

      let maxE1 = 0, maxE2 = 0, maxG = 0;
      for (let i = 0; i < err1.length; i++) if (err1[i] > maxE1) maxE1 = err1[i];
      for (let i = 0; i < err2.length; i++) if (err2[i] > maxE2) maxE2 = err2[i];
      for (let i = 0; i < activeForG.gRes.length; i++) if (activeForG.gRes[i] > maxG) maxG = activeForG.gRes[i];

      ui.setReadout([
        { key: 'BDF-1 err', val: K.fmtSci(maxE1, 1) },
        { key: 'BDF-2 err', val: K.fmtSci(maxE2, 1) },
        { key: 'Max |g|', val: K.fmtSci(maxG, 1) },
        { key: 'Newton iters', val: K.fmt(activeForG.avgIters, 1) + '/step' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     16 · Implicit RK (Radau IIA): Explicit RK4 vs. Midpoint vs. Radau IIA
     ======================================================================== */

  EduDeck.registerLab('dae-radau', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Comparison of explicit RK4, implicit midpoint, and stiffly accurate 2-stage Radau IIA on a nonlinear stiff DAE'
    });

    let hStep = 0.16;
    let kappa = 14;
    let showMidpoint = true;

    K.addSlider(ui.toolbar, {
      label: 'Step h',
      min: 0.05,
      max: 0.35,
      step: 0.025,
      value: hStep,
      format: function (v) { return K.fmt(v, 3); },
      onInput: function (v) { hStep = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Stiffness κ',
      min: 2,
      max: 32,
      step: 2,
      value: kappa,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { kappa = v; draw(); }
    });

    K.addToggle(ui.toolbar, 'Show Midpoint', showMidpoint, function (v) {
      showMidpoint = v;
      draw();
    });

    /* Stiff nonlinear Index-1 DAE:
       x' = -kappa * (x - cos(1.5t)) + 0.5 z,   0 = g(x,z) = z + 0.6 z^3 - sin(1.4 x) */
    function fSys(t, x, z) { return -kappa * (x - Math.cos(1.5 * t)) + 0.5 * z; }
    function gSys(x, z) { return z + 0.6 * z * z * z - Math.sin(1.4 * x); }
    function gxSys(x) { return -1.4 * Math.cos(1.4 * x); }
    function gzSys(z) { return 1.0 + 1.8 * z * z; }

    function solveZExact(x) {
      let z = Math.sin(1.4 * x) * 0.7;
      for (let it = 0; it < 16; it++) {
        const r = gSys(x, z);
        z -= r / gzSys(z);
        if (Math.abs(r) < 1e-14) break;
      }
      return z;
    }

    function runRadauIIA(h) {
      const T = 4.2;
      const N = Math.round(T / h);
      const a11 = 5 / 12, a12 = -1 / 12, a21 = 3 / 4, a22 = 1 / 4;
      const c1 = 1 / 3, c2 = 1;
      let x = 1.0;
      let z = solveZExact(x);
      const ts = [0], xs = [x], zs = [z], gRes = [1e-15];

      for (let n = 0; n < N; n++) {
        const t1 = (n + c1) * h;
        const t2 = (n + c2) * h;
        let X1 = x, Z1 = z, X2 = x, Z2 = z;

        for (let it = 0; it < 12; it++) {
          const f1 = fSys(t1, X1, Z1);
          const f2 = fSys(t2, X2, Z2);
          const R = [
            X1 - x - h * (a11 * f1 + a12 * f2),
            gSys(X1, Z1),
            X2 - x - h * (a21 * f1 + a22 * f2),
            gSys(X2, Z2)
          ];
          if (Math.max(Math.abs(R[0]), Math.abs(R[1]), Math.abs(R[2]), Math.abs(R[3])) < 1e-13) break;
          const fx = -kappa;
          const fz = 0.5;
          const J = [
            [1 - h * a11 * fx, -h * a11 * fz, -h * a12 * fx, -h * a12 * fz],
            [gxSys(X1), gzSys(Z1), 0, 0],
            [-h * a21 * fx, -h * a21 * fz, 1 - h * a22 * fx, -h * a22 * fz],
            [0, 0, gxSys(X2), gzSys(Z2)]
          ];
          const d = solveLinear(J, R);
          if (!d) break;
          X1 -= d[0]; Z1 -= d[1]; X2 -= d[2]; Z2 -= d[3];
        }
        /* Stiffly accurate endpoint y_{n+1} = Y_2 */
        x = X2; z = Z2;
        if (!Number.isFinite(x) || !Number.isFinite(z)) break;
        ts.push((n + 1) * h);
        xs.push(x); zs.push(z);
        gRes.push(Math.max(1e-15, Math.abs(gSys(x, z))));
      }
      return { ts: ts, xs: xs, zs: zs, gRes: gRes };
    }

    function runMidpoint(h) {
      const T = 4.2;
      const N = Math.round(T / h);
      let x = 1.0;
      let z = solveZExact(x);
      const ts = [0], xs = [x], zs = [z], gRes = [1e-15];

      for (let n = 0; n < N; n++) {
        const tm = (n + 0.5) * h;
        let Xm = x, Zm = z;
        for (let it = 0; it < 12; it++) {
          const R1 = Xm - x - 0.5 * h * fSys(tm, Xm, Zm);
          const R2 = gSys(Xm, Zm);
          if (Math.max(Math.abs(R1), Math.abs(R2)) < 1e-13) break;
          const j11 = 1 + 0.5 * h * kappa;
          const j12 = -0.25 * h;
          const j21 = gxSys(Xm);
          const j22 = gzSys(Zm);
          const det = j11 * j22 - j12 * j21;
          if (Math.abs(det) < 1e-14) break;
          Xm -= (R1 * j22 - R2 * j12) / det;
          Zm -= (j11 * R2 - j21 * R1) / det;
        }
        /* Non-stiffly-accurate extrapolation off curved manifold */
        x = 2 * Xm - x;
        z = 2 * Zm - z;
        if (!Number.isFinite(x) || !Number.isFinite(z)) break;
        ts.push((n + 1) * h);
        xs.push(x); zs.push(z);
        gRes.push(Math.max(1e-15, Math.abs(gSys(x, z))));
      }
      return { ts: ts, xs: xs, zs: zs, gRes: gRes };
    }

    function runRK4(h) {
      const T = 4.2;
      const N = Math.round(T / h);
      let x = 1.0;
      let z = solveZExact(x);
      const ts = [0], xs = [x], zs = [z], gRes = [1e-15];
      let blewUp = false;

      const rhs = function (t, xv, zv) {
        const dx = fSys(t, xv, zv);
        const dz = -(gxSys(xv) / gzSys(zv)) * dx;
        return [dx, dz];
      };

      for (let n = 0; n < N; n++) {
        const t = n * h;
        const k1 = rhs(t, x, z);
        const k2 = rhs(t + 0.5 * h, x + 0.5 * h * k1[0], z + 0.5 * h * k1[1]);
        const k3 = rhs(t + 0.5 * h, x + 0.5 * h * k2[0], z + 0.5 * h * k2[1]);
        const k4 = rhs(t + h, x + h * k3[0], z + h * k3[1]);
        x += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
        z += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
        if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 8 || Math.abs(z) > 8) {
          blewUp = true;
          break;
        }
        ts.push((n + 1) * h);
        xs.push(x); zs.push(z);
        gRes.push(Math.max(1e-15, Math.abs(gSys(x, z))));
      }
      return { ts: ts, xs: xs, zs: zs, gRes: gRes, blewUp: blewUp };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 305, { minH: 305, mobileMinH: 255 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const rad = runRadauIIA(hStep);
      const mid = runMidpoint(hStep);
      const rk4 = runRK4(hStep);

      const compact = w < 440;
      const splitX = Math.round(w * (compact ? 0.50 : 0.48));

      /* Left Panel: Manifold (x, z) with discrete steps */
      const leftRect = {
        x: compact ? 56 : 70,
        y: 42,
        w: Math.max(80, splitX - (compact ? 66 : 84)),
        h: h - 94
      };
      const leftOpts = {
        xMin: -1.4,
        xMax: 1.4,
        yMin: -1.3,
        yMax: 1.3,
        xLabel: compact ? 'x (diff)' : 'x (differential)',
        yLabel: compact ? 'z (alg)' : 'z (algebraic)',
        yLabelOffset: compact ? 42 : 54,
        title: compact ? 'Manifold g(x,z)=0' : 'Steps on Manifold g(x,z) = 0'
      };
      if (compact) {
        leftOpts.xTicks = [-1, 0, 1];
        leftOpts.yTicks = [-1, 0, 1];
        leftOpts.yFormat = function (v) { return String(v); };
      }
      const axL = K.drawAxesFrame(ctx, leftRect, pal, leftOpts);

      ctx.save();
      ctx.beginPath();
      ctx.rect(leftRect.x, leftRect.y, leftRect.w, leftRect.h);
      ctx.clip();

      /* Exact nonlinear manifold */
      ctx.strokeStyle = K.withAlpha(pal.teal, 0.5);
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const xv = -1.4 + (2.8 * i) / 100;
        const zv = solveZExact(xv);
        const px = axL.toX(xv);
        const py = axL.toY(zv);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* RK4 drifting / diverging points */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < rk4.xs.length; i++) {
        const px = axL.toX(rk4.xs[i]);
        const py = axL.toY(rk4.zs[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Midpoint off-manifold bounces */
      if (showMidpoint) {
        ctx.fillStyle = pal.amber;
        for (let i = 0; i < mid.xs.length; i++) {
          ctx.beginPath();
          ctx.arc(axL.toX(mid.xs[i]), axL.toY(mid.zs[i]), 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      /* Radau IIA exact-on-manifold dots */
      ctx.fillStyle = pal.teal;
      for (let i = 0; i < rad.xs.length; i++) {
        ctx.beginPath();
        ctx.arc(axL.toX(rad.xs[i]), axL.toY(rad.zs[i]), 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      /* Right Panel: Semi-log manifold residual */
      const series = [
        { label: compact ? 'RK4' : 'Explicit RK4', xs: rk4.ts, values: rk4.gRes, color: pal.cardinal },
        { label: compact ? 'Radau' : 'Radau IIA (stiff-acc)', xs: rad.ts, values: rad.gRes, color: pal.teal }
      ];
      if (showMidpoint) {
        series.splice(1, 0, { label: compact ? 'Midpt' : 'Implicit Midpoint', xs: mid.ts, values: mid.gRes, color: pal.amber, dash: [5, 3] });
      }

      K.drawLogPlot(
        ctx,
        { x: splitX + 4, y: 8, w: Math.max(120, w - splitX - 10), h: h - 16 },
        series,
        pal,
        {
          title: compact ? 'Residual |g|' : 'Manifold Residual |g(x_n, z_n)|',
          xLabel: 'time t',
          yLabel: '|g|',
          xInt: false,
          yMinExp: -15,
          yMaxExp: 1,
          legendPos: 'top'
        }
      );

      let maxRad = 0, maxRk = 0;
      for (let i = 0; i < rad.gRes.length; i++) if (rad.gRes[i] > maxRad) maxRad = rad.gRes[i];
      for (let i = 0; i < rk4.gRes.length; i++) if (rk4.gRes[i] > maxRk) maxRk = rk4.gRes[i];

      ui.setReadout([
        { key: 'κ · h', val: K.fmt(kappa * hStep, 2) },
        { key: 'Radau IIA |g|', val: K.fmtSci(maxRad, 1) },
        { key: 'RK4 |g|', val: rk4.blewUp ? 'Diverged' : K.fmtSci(maxRk, 1) },
        { status: rk4.blewUp ? 'err' : 'ok', val: rk4.blewUp ? 'RK4 unstable (κh>2.78)' : 'Radau locked on g=0' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     17 · Practical DAE Checklist: Application Diagnostic Workbench
     ======================================================================== */

  EduDeck.registerLab('dae-guide', function (mountEl, api) {
    let pal = api.getPalette();
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 335,
      ariaLabel: 'Practical DAE diagnostic workbench comparing circuits, multibody mechanics, Navier-Stokes, and chemical equilibrium'
    });

    const CASES = {
      circuit: {
        name: 'Electrical Circuits',
        rawIndex: 1,
        redIndex: 1,
        rawLabels: ['v_C', 'i_L', 'v₁', 'v₂'],
        rawM: [
          [1, 0, 0, 0],
          [0, 1, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0]
        ],
        redLabels: ['v_C', 'i_L', 'v₁', 'v₂'],
        redM: [
          [1, 0, 0, 0],
          [0, 1, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0]
        ],
        multiplier: 'Node voltages v₁, v₂ (KCL)',
        shortMultiplier: 'Nodes v₁, v₂ (KCL)',
        pitfall: 'Stiff switching transients',
        shortPitfall: 'Stiff switching',
        solver: 'Variable-order BDF (IDA / SPICE)',
        shortSolver: 'Var-order BDF (IDA)',
        note: 'Already index 1 for regular RLC nets',
        shortNote: 'Index 1 for regular RLC'
      },
      multibody: {
        name: 'Multibody Mechanics',
        rawIndex: 3,
        redIndex: 2,
        rawLabels: ['q', 'v', 'λ'],
        rawM: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 0]
        ],
        redLabels: ['q', 'v', 'λ', 'μ'],
        redM: [
          [1, 0, 0, 0],
          [0, 1, 0, 0],
          [0, 0, 0, 0],
          [0, 0, 0, 0]
        ],
        multiplier: 'Joint reaction forces λ (+ GGL μ)',
        shortMultiplier: 'Reaction λ (+ GGL μ)',
        pitfall: 'Index-3 noise & position drift',
        shortPitfall: 'Idx-3 noise & drift',
        solver: 'GGL index-2 + Radau IIA / BDF',
        shortSolver: 'GGL idx-2 + Radau/BDF',
        note: 'GGL enforces both g=0 and Gv=0',
        shortNote: 'Enforces g=0 & Gv=0'
      },
      navier: {
        name: 'Navier-Stokes (Incomp.)',
        rawIndex: 2,
        redIndex: 2,
        rawLabels: ['u_x', 'u_y', 'p'],
        rawM: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 0]
        ],
        redLabels: ['u_x', 'u_y', 'p'],
        redM: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 0]
        ],
        multiplier: 'Pressure p enforcing div(u) = 0',
        shortMultiplier: 'Pressure p (div u = 0)',
        pitfall: 'Spurious pressure oscillations',
        shortPitfall: 'Pressure oscillations',
        solver: 'Saddle-point BDF / Projection',
        shortSolver: 'Saddle BDF / Proj.',
        note: 'Pressure p has no time derivative',
        shortNote: 'No dp/dt time term'
      },
      chemistry: {
        name: 'Chemical Equilibrium',
        rawIndex: 1,
        redIndex: 1,
        rawLabels: ['c_A', 'c_B', 'c_eq'],
        rawM: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 0]
        ],
        redLabels: ['c_A', 'c_B', 'c_eq'],
        redM: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 0]
        ],
        multiplier: 'Fast equilibrium species c_eq',
        shortMultiplier: 'Fast species c_eq',
        pitfall: 'Extreme stiffness & positivity',
        shortPitfall: 'Stiffness & positivity',
        solver: 'BDF (IDA/CVODE) or Radau IIA',
        shortSolver: 'BDF or Radau IIA',
        note: 'Mass-action law K c_A = c_B c_eq',
        shortNote: 'Law K c_A = c_B c_eq'
      }
    };

    let selected = 'multibody';
    let showReduced = false;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'circuit', label: 'Circuits' },
        { value: 'multibody', label: 'Multibody' },
        { value: 'navier', label: 'Navier-Stokes' },
        { value: 'chemistry', label: 'Chemistry' }
      ],
      value: selected,
      onChange: function (v) { selected = v; draw(); }
    });

    K.addToggle(ui.toolbar, 'Index Reduction', showReduced, function (v) {
      showReduced = v;
      draw();
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 335, { minH: 335, mobileMinH: 280 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const compact = w < 440;
      const c = CASES[selected];
      const M = showReduced ? c.redM : c.rawM;
      const labels = showReduced ? c.redLabels : c.rawLabels;
      const activeIdx = showReduced ? c.redIndex : c.rawIndex;

      const leftW = compact ? Math.round(w * 0.43) : Math.min(w * 0.44, 275);
      const hmX = compact ? 10 : 14;
      K.drawMatrixHeatmap(ctx, { x: hmX, y: 14, w: Math.max(80, leftW - hmX), h: h - 28 }, M, pal, {
        title: showReduced
          ? (compact ? 'Reduced M' : 'Reduced Mass M')
          : (compact ? 'Mass M' : 'Mass Matrix M'),
        rowLabels: labels,
        colLabels: compact ? null : labels,
        mode: 'magnitude',
        digits: 0,
        zeroBlank: false,
        maxAbs: 1
      });

      /* Right diagnostic scorecard (clean uniform borders, >= 15px fonts) */
      const rx = leftW + (compact ? 8 : 18);
      const rw = Math.max(120, w - rx - (compact ? 8 : 18));
      const cardPad = compact ? 10 : 16;
      const maxTextW = Math.max(60, rw - cardPad * 2);
      const cardY = compact ? 14 : 18;
      const cardH = h - cardY * 2;

      ctx.fillStyle = pal.surface;
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.fillRect(rx, cardY, rw, cardH);
      ctx.strokeRect(rx + 0.5, cardY + 0.5, rw - 1, cardH - 1);

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      fitText(ctx, c.name, rx + cardPad, cardY + 12, maxTextW);

      /* Differential index difficulty bar */
      const barY = cardY + 42;
      const barW = rw - cardPad * 2;
      const segW = (barW - 12) / 3;
      const idxColor = activeIdx === 1 ? pal.teal : (activeIdx === 2 ? pal.amber : pal.cardinal);

      for (let k = 1; k <= 3; k++) {
        const sx = rx + cardPad + (k - 1) * (segW + 6);
        const filled = k <= activeIdx;
        ctx.fillStyle = filled ? K.withAlpha(idxColor, 0.22) : pal.surface2;
        ctx.strokeStyle = filled ? idxColor : pal.border;
        ctx.lineWidth = filled ? 1.8 : 1;
        ctx.fillRect(sx, barY, segW, 28);
        ctx.strokeRect(sx + 0.5, barY + 0.5, segW - 1, 27);
        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = filled ? idxColor : pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        fitText(ctx, 'ν = ' + k, sx + segW * 0.5, barY + 14, Math.max(24, segW - 6));
      }

      const rows = [
        { k: 'Algebraic state', v: compact ? c.shortMultiplier : c.multiplier, col: pal.blue },
        { k: 'Main challenge', v: compact ? c.shortPitfall : c.pitfall, col: pal.amber },
        { k: 'Best solver', v: compact ? c.shortSolver : c.solver, col: pal.teal },
        { k: 'Key property', v: compact ? c.shortNote : c.note, col: pal.inkStrong }
      ];

      let ry = barY + 36;
      const availRowH = Math.max(132, cardY + cardH - 8 - ry);
      const rowStep = availRowH / rows.length;
      rows.forEach(function (row) {
        ctx.font = K.FONTS.mono;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        fitText(ctx, row.k, rx + cardPad, ry, maxTextW);

        ctx.font = K.FONTS.sansBold;
        ctx.fillStyle = row.col;
        fitText(ctx, row.v, rx + cardPad, ry + 17, maxTextW);
        ry += rowStep;
      });

      let zeroRows = 0;
      for (let r = 0; r < M.length; r++) {
        let sum = 0;
        for (let col = 0; col < M[r].length; col++) sum += Math.abs(M[r][col]);
        if (sum === 0) zeroRows += 1;
      }

      ui.setReadout([
        { key: 'Index ν', val: String(activeIdx) },
        { key: 'Zero rows', val: zeroRows + ' / ' + M.length },
        { key: 'Solver', val: c.solver.split(' ')[0] + ' ' + (c.solver.split(' ')[1] || '') },
        { status: activeIdx === 3 ? 'warn' : 'ok', val: activeIdx === 3 ? 'Reduce before solve' : 'Ready for implicit DAE' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });
})();
