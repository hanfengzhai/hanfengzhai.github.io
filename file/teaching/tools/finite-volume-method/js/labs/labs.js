(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const K = EduDeck.LabKit;

  /* ========================================================================
     Shared Numerical Kernels & Drawing Helpers (All fonts strictly >= 15px)
     ======================================================================== */

  function solveTridiag(lower, diag, upper, rhs) {
    const n = diag.length;
    const c = new Float64Array(n);
    const d = new Float64Array(n);
    const x = new Float64Array(n);
    if (n === 0) return x;

    let denom = Math.abs(diag[0]) < 1e-14 ? 1e-14 : diag[0];
    c[0] = n > 1 ? upper[0] / denom : 0;
    d[0] = rhs[0] / denom;

    for (let i = 1; i < n; i++) {
      denom = diag[i] - lower[i] * c[i - 1];
      if (Math.abs(denom) < 1e-14) denom = denom >= 0 ? 1e-14 : -1e-14;
      c[i] = i < n - 1 ? upper[i] / denom : 0;
      d[i] = (rhs[i] - lower[i] * d[i - 1]) / denom;
    }

    x[n - 1] = d[n - 1];
    for (let i = n - 2; i >= 0; i--) {
      x[i] = d[i] - c[i] * x[i + 1];
    }
    return x;
  }

  function burgersGodunovFlux(uL, uR) {
    const fL = 0.5 * uL * uL;
    const fR = 0.5 * uR * uR;
    if (uL <= uR) {
      if (uL <= 0 && uR >= 0) return 0;
      return Math.min(fL, fR);
    }
    return Math.max(fL, fR);
  }

  function burgersGodunovState(uL, uR) {
    if (uL <= uR) {
      if (uL <= 0 && uR >= 0) return { uStar: 0, regime: 'Sonic fan' };
      return uL > 0
        ? { uStar: uL, regime: 'Right fan' }
        : { uStar: uR, regime: 'Left fan' };
    }
    const s = 0.5 * (uL + uR);
    return s >= 0
      ? { uStar: uL, regime: 'Right shock' }
      : { uStar: uR, regime: 'Left shock' };
  }

  function limiterPsi(name, r) {
    if (!Number.isFinite(r)) return 0;
    if (name === 'godunov') return 0;
    if (name === 'unlimited') return 1;
    if (r <= 0) return 0;
    if (name === 'minmod') return Math.min(1, r);
    if (name === 'vanleer') return (2 * r) / (1 + r);
    if (name === 'mc') return Math.min(0.5 * (1 + r), 2, 2 * r);
    if (name === 'superbee') return Math.max(Math.min(2 * r, 1), Math.min(r, 2));
    return 0;
  }

  function computeTV(arr) {
    let tv = 0;
    for (let i = 0; i < arr.length - 1; i++) {
      tv += Math.abs(arr[i + 1] - arr[i]);
    }
    return tv;
  }

  function drawFitted(ctx, text, x, y, maxW) {
    if (typeof K.drawFittedText === 'function') {
      K.drawFittedText(ctx, text, x, y, maxW);
    } else if (maxW && maxW > 0) {
      ctx.fillText(text, x, y, maxW);
    } else {
      ctx.fillText(text, x, y);
    }
  }

  function drawPillLabel(ctx, text, x, y, color, pal, opts) {
    const o = opts || {};
    ctx.save();
    ctx.font = o.font || K.FONTS.mono;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = o.baseline || 'middle';
    const maxW = o.maxW || 0;
    const rawW = ctx.measureText(text).width;
    const tw = maxW > 0 ? Math.min(rawW, maxW) : rawW;
    const padX = o.padX !== undefined ? o.padX : 5;
    const padY = o.padY !== undefined ? o.padY : 3;
    const hPx = 16;
    let bx = x - tw * 0.5 - padX;
    if (ctx.textAlign === 'left') bx = x - padX;
    else if (ctx.textAlign === 'right') bx = x - tw - padX;
    let by = y - hPx * 0.5 - padY;
    if (ctx.textBaseline === 'top') by = y - padY;
    else if (ctx.textBaseline === 'bottom') by = y - hPx - padY;
    ctx.fillStyle = K.withAlpha(pal.canvasBg || pal.bg || '#111110', o.alpha !== undefined ? o.alpha : 0.88);
    ctx.fillRect(bx, by, tw + padX * 2, hPx + padY * 2);
    ctx.fillStyle = color;
    if (maxW > 0 && rawW > maxW) {
      drawFitted(ctx, text, x, y, maxW);
    } else {
      ctx.fillText(text, x, y);
    }
    ctx.restore();
  }

  function countLegendRows(ctx, items, maxW) {
    if (!maxW || !items.length) return 1;
    ctx.save();
    ctx.font = K.FONTS.sans;
    let cx = 0;
    let rows = 1;
    for (let i = 0; i < items.length; i++) {
      const drawnW = 23 + ctx.measureText(items[i].label).width;
      if (cx > 0 && cx + drawnW > maxW) {
        cx = 0;
        rows += 1;
      }
      cx += drawnW + 16;
    }
    ctx.restore();
    return rows;
  }

  function drawLegendRow(ctx, x, y, items, pal, maxW) {
    ctx.save();
    ctx.font = K.FONTS.sans;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const limitX = maxW ? x + maxW : Infinity;
    let cx = x;
    let cy = y;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const textW = ctx.measureText(it.label).width;
      const drawnW = 23 + textW;
      if (cx > x && cx + drawnW > limitX) {
        cx = x;
        cy += 20;
      }
      ctx.save();
      ctx.strokeStyle = it.color;
      ctx.fillStyle = it.color;
      ctx.lineWidth = it.lw || 2.6;
      if (it.dash) ctx.setLineDash(it.dash);
      if (it.box) {
        ctx.fillStyle = K.withAlpha(it.color, 0.28);
        ctx.fillRect(cx, cy - 6, 14, 12);
        ctx.strokeRect(cx, cy - 6, 14, 12);
      } else {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + 18, cy);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = pal.text;
      const availTextW = Number.isFinite(limitX) ? Math.max(24, limitX - (cx + 23)) : 0;
      if (availTextW > 0 && textW > availTextW) {
        drawFitted(ctx, it.label, cx + 23, cy, availTextW);
      } else {
        ctx.fillText(it.label, cx + 23, cy);
      }
      cx += drawnW + 16;
    }
    ctx.restore();
  }

  function polygonAreaAndCentroid(pts) {
    let area2 = 0;
    let cx = 0;
    let cy = 0;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const cross = a.x * b.y - b.x * a.y;
      area2 += cross;
      cx += (a.x + b.x) * cross;
      cy += (a.y + b.y) * cross;
    }
    const area = 0.5 * area2;
    if (Math.abs(area) < 1e-12) return { area: 0, cx: 0, cy: 0 };
    return { area: Math.abs(area), signedArea: area, cx: cx / (6 * area), cy: cy / (6 * area) };
  }

  function solveAdvDiffFVM(N, a, k, scheme) {
    const dx = 1 / N;
    const D = k / dx;
    const lower = new Float64Array(N);
    const diag = new Float64Array(N);
    const upper = new Float64Array(N);
    const rhs = new Float64Array(N);

    for (let i = 0; i < N; i++) {
      let aW = 0;
      let aE = 0;
      let aP = 0;
      let b = 0;

      /* Left face i-1/2 */
      if (i === 0) {
        /* Dirichlet u(0) = 0 at distance dx/2 */
        const gL = 2 * D;
        if (scheme === 'upwind') {
          aP += gL + Math.max(0, -a);
          b += (gL + Math.max(0, a)) * 0;
        } else {
          aP += gL;
          b += (gL + a) * 0;
        }
      } else {
        if (scheme === 'upwind') {
          aW = D + Math.max(0, a);
          aP += D + Math.max(0, -a);
        } else {
          aW = D + 0.5 * a;
          aP += D - 0.5 * a;
        }
      }

      /* Right face i+1/2 */
      if (i === N - 1) {
        /* Dirichlet u(1) = 1 at distance dx/2 */
        const gR = 2 * D;
        if (scheme === 'upwind') {
          aP += gR + Math.max(0, a);
          b += (gR + Math.max(0, -a)) * 1;
        } else {
          aP += gR;
          b += (gR - a) * 1;
        }
      } else {
        if (scheme === 'upwind') {
          aE = D + Math.max(0, -a);
          aP += D + Math.max(0, a);
        } else {
          aE = D - 0.5 * a;
          aP += D + 0.5 * a;
        }
      }

      lower[i] = -aW;
      diag[i] = aP;
      upper[i] = -aE;
      rhs[i] = b;
    }

    return solveTridiag(lower, diag, upper, rhs);
  }

  function exactAdvDiff(x, Pe) {
    if (Math.abs(Pe) < 1e-4) return x;
    if (Pe > 40) return Math.exp(Pe * (x - 1));
    if (Pe < -40) return 1 - Math.exp(Pe * x);
    return (Math.exp(Pe * x) - 1) / (Math.exp(Pe) - 1);
  }

  /* ========================================================================
     01 · Hero Lab: Subtle Animated Control Volumes & Balanced Fluxes
     ======================================================================== */

  EduDeck.registerLab('hero-fvm', function (mountEl, api) {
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
      const fit = K.fitCanvas(canvas, 360);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      /* Clear with pal.bg so the hero canvas blends seamlessly into the slide */
      ctx.save();
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const cols = Math.max(7, Math.round(w / 108));
      const rows = Math.max(5, Math.round(h / 96));
      const cw = w / cols;
      const ch = h / rows;

      /* Deterministic perturbed mesh vertices forming unstructured control volumes */
      const verts = [];
      for (let r = 0; r <= rows; r++) {
        const rowArr = [];
        for (let c = 0; c <= cols; c++) {
          const edgeX = c === 0 || c === cols ? 0 : 1;
          const edgeY = r === 0 || r === rows ? 0 : 1;
          const jitterX = edgeX * cw * 0.16 * Math.sin(r * 2.13 + c * 1.41 + 0.5);
          const jitterY = edgeY * ch * 0.16 * Math.cos(r * 1.71 - c * 2.27 + 0.3);
          rowArr.push({ x: c * cw + jitterX, y: r * ch + jitterY });
        }
        verts.push(rowArr);
      }

      const waveCenter = ((phase * 0.14) % 1.4) - 0.2;
      const isDark = pal.theme === 'dark';
      const cellAlphaBase = isDark ? 0.13 : 0.095;
      const edgeAlpha = isDark ? 0.14 : 0.11;

      /* Draw control-volume cells shaded softly by the traveling wave */
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p0 = verts[r][c];
          const p1 = verts[r][c + 1];
          const p2 = verts[r + 1][c + 1];
          const p3 = verts[r + 1][c];
          const cx = 0.25 * (p0.x + p1.x + p2.x + p3.x);
          const cy = 0.25 * (p0.y + p1.y + p2.y + p3.y);

          const xn = cx / w;
          const yn = cy / h;
          const frontDist = (xn + 0.12 * Math.sin(yn * Math.PI * 2)) - waveCenter;
          const level = 1 / (1 + Math.exp(frontDist * 11));
          const nearFront = Math.exp(-frontDist * frontDist * 38);

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.closePath();

          if (level > 0.04) {
            ctx.fillStyle = K.withAlpha(pal.teal, cellAlphaBase * level);
            ctx.fill();
          }
          if (nearFront > 0.12) {
            ctx.fillStyle = K.withAlpha(pal.cardinal, cellAlphaBase * 0.85 * nearFront);
            ctx.fill();
          }

          ctx.strokeStyle = K.withAlpha(pal.ink, edgeAlpha);
          ctx.lineWidth = 1;
          ctx.stroke();

          /* Subtle cell centroid dot */
          ctx.fillStyle = K.withAlpha(nearFront > 0.35 ? pal.cardinal : pal.teal, isDark ? 0.26 : 0.22);
          ctx.beginPath();
          ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      /* Draw balanced face flux arrows across vertical interior cell faces */
      for (let r = 0; r < rows; r++) {
        for (let c = 1; c < cols; c++) {
          const a = verts[r][c];
          const b = verts[r + 1][c];
          const mx = 0.5 * (a.x + b.x);
          const my = 0.5 * (a.y + b.y);
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          /* Outward normal pointing roughly right */
          const nx = dy / len;
          const ny = -dx / len;

          const xn = mx / w;
          const yn = my / h;
          const frontDist = (xn + 0.12 * Math.sin(yn * Math.PI * 2)) - waveCenter;
          const pulse = 0.35 + 0.65 * Math.exp(-frontDist * frontDist * 18);
          const arrowLen = (11 + 10 * pulse) * (0.85 + 0.15 * Math.sin(phase * 2.1 + r + c));
          const col = Math.abs(frontDist) < 0.12 ? pal.cardinal : pal.teal;
          const alpha = (isDark ? 0.28 : 0.24) * pulse + 0.07;

          K.drawArrow(
            ctx,
            mx - nx * arrowLen * 0.5,
            my - ny * arrowLen * 0.5,
            mx + nx * arrowLen * 0.5,
            my + ny * arrowLen * 0.5,
            K.withAlpha(col, alpha),
            1.6,
            6.5
          );
        }
      }

      ctx.restore();
    }

    api.registerAnimationLoop(function (dt) {
      phase += dt;
      draw();
    });

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     02 · Motivating Problem: Conservative FVM vs. Non-Conservative Point Update
     ======================================================================== */

  EduDeck.registerLab('fvm-problem', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive comparison of conservative FVM and non-conservative point update on a Burgers shock'
    });

    let pal = api.getPalette();
    let playing = true;
    let tCur = 0.55;
    let N = 60;
    const x0 = 0.20;
    const uLeftVal = 1.0;
    const uRightVal = 0.2;
    const exactSpeed = 0.5 * (uLeftVal + uRightVal);

    const btnPlay = K.addButton(ui.toolbar, 'Pause', function () {
      playing = !playing;
      btnPlay.setLabel(playing ? 'Pause' : 'Play');
    }, { primary: true });

    K.addButton(ui.toolbar, 'Reset', function () {
      tCur = 0.0;
      timeSlider.setValue(0, true);
      draw();
    });

    const timeSlider = K.addSlider(ui.toolbar, {
      label: 'Time t',
      min: 0,
      max: 1.0,
      step: 0.01,
      value: tCur,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) {
        tCur = v;
        playing = false;
        btnPlay.setLabel('Play');
        draw();
      }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 40, label: 'N = 40' },
        { value: 60, label: 'N = 60' },
        { value: 90, label: 'N = 90' }
      ],
      value: N,
      onChange: function (v) {
        N = Number(v);
        draw();
      }
    });

    function runBurgersBoth(cells, tTarget) {
      const dx = 1 / cells;
      const uFvm = new Float64Array(cells);
      const uNon = new Float64Array(cells);
      for (let i = 0; i < cells; i++) {
        const fracLeft = K.clamp((x0 - i * dx) / dx, 0, 1);
        const v = uRightVal + (uLeftVal - uRightVal) * fracLeft;
        uFvm[i] = v;
        uNon[i] = v;
      }

      const dtMax = 0.45 * dx;
      const steps = Math.max(0, Math.round(tTarget / dtMax));
      const dt = steps > 0 ? tTarget / steps : 0;
      const lam = dt / dx;

      const nextFvm = new Float64Array(cells);
      const nextNon = new Float64Array(cells);

      for (let s = 0; s < steps; s++) {
        for (let i = 0; i < cells; i++) {
          const uL = i === 0 ? uLeftVal : uFvm[i - 1];
          const uC = uFvm[i];
          const uR = i === cells - 1 ? uRightVal : uFvm[i + 1];
          const fL = burgersGodunovFlux(uL, uC);
          const fR = burgersGodunovFlux(uC, uR);
          nextFvm[i] = uC - lam * (fR - fL);

          /* Non-conservative upwind point form: u_t + u * u_x = 0 */
          const unL = i === 0 ? uLeftVal : uNon[i - 1];
          const unC = uNon[i];
          nextNon[i] = unC - lam * unC * (unC - unL);
        }
        uFvm.set(nextFvm);
        uNon.set(nextNon);
      }

      return { dx: dx, uFvm: uFvm, uNon: uNon };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const sim = runBurgersBoth(N, tCur);
      const dx = sim.dx;

      const legendItems = [
        { label: 'Exact', color: pal.inkMuted, dash: [6, 4], lw: 2 },
        { label: 'Conservative FVM', color: pal.teal, lw: 2.8 },
        { label: 'Non-Cons. Point', color: pal.cardinal, lw: 2.8 }
      ];
      const legendMaxW = Math.max(80, w - 68 - 10);
      const legendRows = countLegendRows(ctx, legendItems, legendMaxW);
      const legendY = legendRows > 1 ? 14 : 22;
      const plotTop = legendRows > 1 ? 14 + (legendRows - 1) * 20 + 18 : 46;
      const plotRect = { x: 68, y: plotTop, w: Math.max(60, w - 88), h: Math.max(60, h - plotTop - 56) };
      drawLegendRow(ctx, plotRect.x, legendY, legendItems, pal, legendMaxW);

      const axes = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: 0,
        yMax: 1.2,
        xLabel: 'Position x',
        yLabel: 'Velocity u(x, t)',
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      const xsExact = x0 + exactSpeed * tCur;

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Exact shock profile */
      ctx.strokeStyle = pal.inkMuted;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), axes.toY(uLeftVal));
      ctx.lineTo(axes.toX(xsExact), axes.toY(uLeftVal));
      ctx.lineTo(axes.toX(xsExact), axes.toY(uRightVal));
      ctx.lineTo(axes.toX(1), axes.toY(uRightVal));
      ctx.stroke();
      ctx.setLineDash([]);

      /* Conservative FVM piecewise-constant bars & outline */
      ctx.fillStyle = K.withAlpha(pal.teal, 0.14);
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const xL = axes.toX(i * dx);
        const xR = axes.toX((i + 1) * dx);
        const yV = axes.toY(sim.uFvm[i]);
        const y0 = axes.toY(0);
        ctx.fillRect(xL, Math.min(yV, y0), xR - xL, Math.abs(y0 - yV));
        if (i === 0) ctx.moveTo(xL, yV);
        else ctx.lineTo(xL, yV);
        ctx.lineTo(xR, yV);
      }
      ctx.stroke();

      /* Non-conservative point update curve */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const px = axes.toX((i + 0.5) * dx);
        const py = axes.toY(sim.uNon[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Highlight shock location lag */
      const uMidThresh = 0.5 * (uLeftVal + uRightVal);
      let xNonShock = x0;
      for (let i = 0; i < N; i++) {
        if (sim.uNon[i] >= uMidThresh) xNonShock = (i + 0.5) * dx;
      }
      const pxNon = axes.toX(xNonShock);
      const pxExact = axes.toX(xsExact);
      if (tCur > 0.08 && pxExact - pxNon > 22) {
        const yMid = axes.toY(uMidThresh);
        K.drawArrow(ctx, pxNon + 3, yMid, pxExact - 3, yMid, pal.cardinal, 2, 8);
        if (pxExact - pxNon > 28) {
          const lagX = K.clamp(0.5 * (pxNon + pxExact), plotRect.x + 24, plotRect.x + plotRect.w - 24);
          drawPillLabel(ctx, 'Lag', lagX, yMid - 8, pal.cardinal, pal, {
            font: K.FONTS.mono,
            align: 'center',
            baseline: 'bottom',
            padX: 4,
            padY: 1
          });
        }
      }

      ctx.restore();

      /* Compute exact vs discrete masses */
      const massExact = uRightVal + (uLeftVal - uRightVal) * Math.min(1, xsExact);
      let massFvm = 0;
      let massNon = 0;
      for (let i = 0; i < N; i++) {
        massFvm += sim.uFvm[i] * dx;
        massNon += sim.uNon[i] * dx;
      }
      const errFvmPct = ((massFvm - massExact) / Math.max(massExact, 1e-6)) * 100;
      const errNonPct = ((massNon - massExact) / Math.max(massExact, 1e-6)) * 100;

      ui.setReadout([
        { key: 'Exact x_s', val: K.fmt(xsExact, 2) },
        { key: 'FVM Mass Δ', val: (errFvmPct >= 0 ? '+' : '') + K.fmt(errFvmPct, 2) + '%' },
        { key: 'Point Mass Δ', val: K.fmt(errNonPct, 1) + '%' },
        { status: Math.abs(errNonPct) > 2 ? 'bad' : 'ok', val: Math.abs(errNonPct) > 2 ? 'Point loses mass' : 'Initial step' }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      tCur += dt * 0.22;
      if (tCur > 1.0) tCur = 0;
      timeSlider.setValue(tCur, true);
      draw();
    });

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     04 · Control Volume Balance: Single Cell Box + Live Rate of Change
     ======================================================================== */

  EduDeck.registerLab('fvm-balance', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      controlsGrid: true,
      readout: true,
      stageMinHeight: 280,
      ariaLabel: 'Interactive single control volume showing inflow, outflow, internal source, and live storage change'
    });

    let pal = api.getPalette();
    let fL = 2.4;
    let fR = 1.6;
    let src = 0.0;
    let uBar = 0.45;
    let flowPhase = 0;
    const history = [];
    for (let i = 0; i < 120; i++) history.push(uBar);

    K.addButton(ui.toolbar, 'Reset Level', function () {
      uBar = 0.45;
      for (let i = 0; i < history.length; i++) history[i] = uBar;
      draw();
    });
    K.addButton(ui.toolbar, 'Balance Steady', function () {
      fR = K.clamp(fL + src, 0, 4);
      sFR.setValue(fR, true);
      draw();
    });

    const sFL = K.addSlider(ui.controlsGrid, {
      label: 'Inflow F_L',
      min: 0,
      max: 4,
      step: 0.1,
      value: fL,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { fL = v; draw(); }
    });
    const sFR = K.addSlider(ui.controlsGrid, {
      label: 'Outflow F_R',
      min: 0,
      max: 4,
      step: 0.1,
      value: fR,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { fR = v; draw(); }
    });
    K.addSlider(ui.controlsGrid, {
      label: 'Source S',
      min: -2,
      max: 2,
      step: 0.1,
      value: src,
      format: function (v) { return (v > 0 ? '+' : '') + K.fmt(v, 1); },
      onInput: function (v) { src = v; draw(); }
    });

    /* Unused variable guard */
    void sFL;

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 280, { minH: 270 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const rate = (fL - fR) + src;

      const leftW = Math.max(220, Math.min(w * 0.56, 360));
      const boxW = Math.min(136, leftW * 0.40);
      const boxH = Math.min(156, h * 0.56);
      const bx = leftW * 0.5 - boxW * 0.5;
      const by = h * 0.52 - boxH * 0.5;

      /* Title on left schematic */
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Control Volume Ω_i', bx + boxW * 0.5, by - 14);

      /* Filled storage inside cell */
      const fillFrac = K.clamp(uBar, 0, 1);
      const fillH = fillFrac * (boxH - 4);
      ctx.fillStyle = K.withAlpha(pal.blue, 0.22);
      ctx.fillRect(bx + 2, by + boxH - 2 - fillH, boxW - 4, fillH);

      /* Top meniscus line */
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bx + 2, by + boxH - 2 - fillH);
      ctx.lineTo(bx + boxW - 2, by + boxH - 2 - fillH);
      ctx.stroke();

      /* Cell outer boundary */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(bx, by, boxW, boxH);

      /* Label inside cell */
      ctx.font = K.FONTS.monoBold;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawFitted(ctx, 'ū = ' + K.fmt(uBar, 2), bx + boxW * 0.5, by + boxH * 0.42, boxW - 10);

      /* Source badge inside cell */
      const srcColor = src > 0.05 ? pal.teal : (src < -0.05 ? pal.cardinal : pal.textMuted);
      ctx.font = K.FONTS.mono;
      ctx.fillStyle = srcColor;
      drawFitted(ctx, 'S = ' + (src > 0 ? '+' : '') + K.fmt(src, 1), bx + boxW * 0.5, by + boxH * 0.68, boxW - 10);

      /* Left inflow arrow + moving flow dots */
      const rightX = leftW + 46;
      const rightW = w - rightX - 18;
      const arrowMax = Math.max(32, Math.min(68, bx - 12));
      const lenL = 16 + (fL / 4) * (arrowMax - 16);
      const midY = by + boxH * 0.5;
      if (fL > 0.05) {
        K.drawArrow(ctx, bx - lenL - 4, midY, bx - 4, midY, pal.teal, 3, 10);
        for (let k = 0; k < 3; k++) {
          const frac = (flowPhase * (0.4 + 0.35 * fL) + k / 3) % 1;
          const px = bx - lenL - 4 + frac * (lenL - 8);
          ctx.fillStyle = pal.teal;
          ctx.beginPath();
          ctx.arc(px, midY, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      drawFitted(ctx, 'F_L=' + K.fmt(fL, 1), bx - 8, midY - 12, Math.max(40, bx - 14));

      /* Right outflow arrow + moving dots */
      const maxRightLabelW = rightW >= 110
        ? Math.max(42, (rightX - 42) - (bx + boxW + 8))
        : Math.max(42, w - (bx + boxW + 14));
      const lenR = 16 + (fR / 4) * (Math.min(arrowMax, maxRightLabelW) - 16);
      if (fR > 0.05) {
        K.drawArrow(ctx, bx + boxW + 4, midY, bx + boxW + 4 + lenR, midY, pal.cardinal, 3, 10);
        for (let k = 0; k < 3; k++) {
          const frac = (flowPhase * (0.4 + 0.35 * fR) + k / 3) % 1;
          const px = bx + boxW + 6 + frac * (lenR - 10);
          ctx.fillStyle = pal.cardinal;
          ctx.beginPath();
          ctx.arc(px, midY, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = pal.cardinal;
      ctx.textAlign = 'left';
      drawFitted(ctx, 'F_R=' + K.fmt(fR, 1), bx + boxW + 8, midY - 12, maxRightLabelW);

      /* Right panel: Live ū(t) trace */
      if (rightW >= 110) {
        const plotRect = { x: rightX, y: 44, w: rightW, h: Math.max(80, h - 94) };
        const axes = K.drawAxesFrame(ctx, plotRect, pal, {
          xMin: 0,
          xMax: history.length - 1,
          yMin: 0,
          yMax: 1,
          xTicks: [],
          yTicks: [0, 0.5, 1],
          title: 'Live Storage ū(t)',
          xLabel: 'Recent Time',
          yFormat: function (v) { return K.fmt(v, 1); }
        });

        ctx.save();
        ctx.beginPath();
        ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
        ctx.clip();
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i < history.length; i++) {
          const px = axes.toX(i);
          const py = axes.toY(history[i]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      const stateLabel = Math.abs(rate) < 0.05 ? 'Steady' : (rate > 0 ? 'Accumulating' : 'Depleting');
      const statusType = Math.abs(rate) < 0.05 ? 'ok' : 'warn';
      ui.setReadout([
        { key: 'F_L - F_R', val: (fL - fR >= 0 ? '+' : '') + K.fmt(fL - fR, 1) },
        { key: 'Source S', val: (src >= 0 ? '+' : '') + K.fmt(src, 1) },
        { key: 'dū/dt', val: (rate >= 0 ? '+' : '') + K.fmt(rate, 2) },
        { status: statusType, val: stateLabel }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      flowPhase += dt;
      const rate = (fL - fR) + src;
      uBar = K.clamp(uBar + rate * dt * 0.14, 0, 1);
      history.push(uBar);
      if (history.length > 120) history.shift();
      draw();
    });

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     05 · Gauss Divergence Theorem: 2D Polygon Outward Normals & Face Flux Sum
     ======================================================================== */

  EduDeck.registerLab('fvm-gauss', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive 2D polygonal cell illustrating Gauss divergence theorem via face flux dot products'
    });

    let pal = api.getPalette();
    let shape = 'hex';
    let fieldType = 'source';
    let angleDeg = 12;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'square', label: 'Square' },
        { value: 'hex', label: 'Hexagon' },
        { value: 'skew', label: 'Skew Quad' }
      ],
      value: shape,
      onChange: function (v) { shape = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'uniform', label: 'Uniform (div=0)' },
        { value: 'source', label: 'Source (div=2)' },
        { value: 'sink', label: 'Sink (div=-1)' }
      ],
      value: fieldType,
      onChange: function (v) { fieldType = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Rotate θ',
      min: 0,
      max: 90,
      step: 1,
      value: angleDeg,
      format: function (v) { return Math.round(v) + '°'; },
      onInput: function (v) { angleDeg = v; draw(); }
    });

    function evalField(x, y) {
      if (fieldType === 'uniform') return { qx: 1.2, qy: 0.4, div: 0 };
      if (fieldType === 'source') return { qx: x + 0.35, qy: y - 0.15, div: 2.0 };
      return { qx: -0.6 * x + 0.4 * y + 0.2, qy: -0.4 * y - 0.3 * x, div: -1.0 };
    }

    function getPolygon(kind, deg) {
      let base;
      if (kind === 'square') {
        base = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];
      } else if (kind === 'skew') {
        base = [{ x: -1.15, y: -0.85 }, { x: 1.05, y: -1.05 }, { x: 1.2, y: 0.95 }, { x: -0.65, y: 1.1 }];
      } else {
        base = [];
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          base.push({ x: 1.15 * Math.cos(a), y: 1.15 * Math.sin(a) });
        }
      }
      const rad = (deg * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      return base.map(function (pt) {
        return { x: pt.x * c - pt.y * s, y: pt.x * s + pt.y * c };
      });
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const gaussLegend = [
        { label: 'Outflow (+)', color: pal.teal, lw: 2.8 },
        { label: 'Inflow (-)', color: pal.cardinal, lw: 2.8 },
        { label: 'Normal n_f', color: pal.blue, lw: 2.2 }
      ];
      const legendRows = countLegendRows(ctx, gaussLegend, w - 32);
      const topPad = legendRows > 1 ? 52 : 36;
      drawLegendRow(ctx, 18, legendRows > 1 ? 14 : 20, gaussLegend, pal, w - 32);

      const scale = Math.min(w * 0.195, (h - topPad) * 0.235);
      const ox = w * 0.5;
      const oy = topPad + (h - topPad) * 0.50;
      const toSX = function (x) { return ox + x * scale; };
      const toSY = function (y) { return oy - y * scale; };

      /* Background vector field arrows */
      const step = 0.65;
      for (let gx = -2.6; gx <= 2.61; gx += step) {
        for (let gy = -1.7; gy <= 1.71; gy += step) {
          const sx = toSX(gx);
          const sy = toSY(gy);
          if (sx < 16 || sx > w - 16 || sy < topPad + 6 || sy > h - 16) continue;
          const q = evalField(gx, gy);
          const mag = Math.hypot(q.qx, q.qy);
          if (mag < 1e-4) continue;
          const drawLen = Math.min(20, 7 + mag * 7);
          const ux = q.qx / mag;
          const uy = q.qy / mag;
          K.drawArrow(
            ctx,
            sx - ux * drawLen * 0.4,
            sy + uy * drawLen * 0.4,
            sx + ux * drawLen * 0.6,
            sy - uy * drawLen * 0.6,
            K.withAlpha(pal.textMuted, 0.24),
            1.2,
            5
          );
        }
      }

      const pts = getPolygon(shape, angleDeg);
      const geom = polygonAreaAndCentroid(pts);
      const divVal = evalField(0, 0).div;
      const volIntegral = geom.area * divVal;

      /* Draw control volume polygon */
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const sx = toSX(pts[i].x);
        const sy = toSY(pts[i].y);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fillStyle = K.withAlpha(pal.teal, 0.13);
      ctx.fill();
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      /* Face normals & boundary flux dot products (exact for linear vector fields using face midpoint) */
      let faceFluxSum = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const mx = 0.5 * (a.x + b.x);
        const my = 0.5 * (a.y + b.y);
        const ex = b.x - a.x;
        const ey = b.y - a.y;
        const fLen = Math.hypot(ex, ey) || 1;
        /* Counter-clockwise polygon -> outward normal is (ey, -ex) / fLen */
        const nx = ey / fLen;
        const ny = -ex / fLen;
        const tx = ex / fLen;
        const ty = ey / fLen;

        const q = evalField(mx, my);
        const dot = q.qx * nx + q.qy * ny;
        const fluxF = dot * fLen;
        faceFluxSum += fluxF;

        const smx = toSX(mx);
        const smy = toSY(my);

        /* Outward unit normal in blue, shifted slightly along tangent so flux arrow never hides it */
        const nLenPx = Math.min(26, scale * 0.42);
        const shiftT = 7;
        const nStartX = smx + tx * shiftT;
        const nStartY = smy - ty * shiftT;
        K.drawArrow(ctx, nStartX, nStartY, nStartX + nx * nLenPx, nStartY - ny * nLenPx, pal.blue, 2.0, 7);

        /* Flux magnitude vector along normal */
        const fColor = fluxF >= 0 ? pal.teal : pal.cardinal;
        const dir = fluxF >= 0 ? 1 : -1;
        const maxOut = Math.min(40, scale * 0.62);
        const maxIn = Math.min(32, scale * 0.48);
        const fArrowPx = dir > 0
          ? K.clamp(Math.abs(fluxF) * 16, 12, maxOut)
          : K.clamp(Math.abs(fluxF) * 16, 12, maxIn);
        K.drawArrow(
          ctx,
          smx + nx * 2,
          smy - ny * 2,
          smx + nx * (2 + dir * fArrowPx),
          smy - ny * (2 + dir * fArrowPx),
          fColor,
          3.0,
          9
        );

        /* Numeric flux label placed cleanly outside arrow tip with pill backing */
        const lblDist = Math.max(nLenPx, dir > 0 ? fArrowPx : 14) + 18;
        let lx = smx + nx * lblDist;
        let ly = smy - ny * lblDist;
        const minY = topPad + 12;
        const maxY = h - 14;
        if (ly < minY || ly > maxY) {
          /* Slide tangentially aside from vertical arrow tip when near top/bottom edge */
          lx = smx + (nx >= 0 ? 1 : -1) * Math.max(38, Math.abs(nx * lblDist)) + (Math.abs(nx) < 0.3 ? 34 : 0);
          ly = K.clamp(smy - ny * Math.max(18, lblDist * 0.55), minY, maxY);
        }
        lx = K.clamp(lx, 36, w - 36);
        ly = K.clamp(ly, minY, maxY);
        drawPillLabel(ctx, (fluxF >= 0 ? '+' : '') + K.fmt(fluxF, 2), lx, ly, fColor, pal, {
          font: K.FONTS.mono,
          padX: 4,
          padY: 1
        });
      }

      /* Centroid dot & Ω_i label */
      ctx.fillStyle = pal.inkStrong;
      ctx.beginPath();
      ctx.arc(toSX(geom.cx), toSY(geom.cy), 4.5, 0, Math.PI * 2);
      ctx.fill();
      drawPillLabel(ctx, 'Ω_i', toSX(geom.cx), toSY(geom.cy) - 10, pal.inkStrong, pal, {
        font: K.FONTS.title,
        baseline: 'bottom',
        padX: 4,
        padY: 1,
        alpha: 0.78
      });

      const mismatch = Math.abs(faceFluxSum - volIntegral);
      ui.setReadout([
        { key: 'Area |Ω|', val: K.fmt(geom.area, 2) },
        { key: 'Σ(q·n)|f|', val: K.fmt(faceFluxSum, 3) },
        { key: '∫(∇·q)dV', val: K.fmt(volIntegral, 3) },
        { status: mismatch < 1e-6 ? 'ok' : 'warn', val: 'Diff ' + K.fmtSci(mismatch, 1) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     06 · Cell Averages & Face Flux: Continuous u(x) vs Piecewise-Constant Bars
     ======================================================================== */

  EduDeck.registerLab('fvm-averages', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive projection of a continuous profile onto piecewise-constant finite volume cell averages'
    });

    let pal = api.getPalette();
    let profile = 'wave';
    let N = 8;
    let showCancel = true;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'wave', label: 'Smooth Wave' },
        { value: 'step', label: 'Step + Peak' },
        { value: 'layer', label: 'Boundary Layer' }
      ],
      value: profile,
      onChange: function (v) { profile = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Cells N',
      min: 4,
      max: 28,
      step: 1,
      value: N,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { N = Math.round(v); draw(); }
    });

    K.addToggle(ui.toolbar, 'Area Cancel', showCancel, function (flag) {
      showCancel = flag;
      draw();
    });

    function evalU(x) {
      if (profile === 'wave') {
        return 0.55 + 0.34 * Math.sin(2 * Math.PI * x) + 0.12 * Math.cos(4 * Math.PI * x);
      }
      if (profile === 'step') {
        const step = x < 0.36 ? 0.85 : 0.25;
        const bump = 0.52 * Math.exp(-Math.pow((x - 0.72) / 0.085, 2));
        return step + bump;
      }
      return exactAdvDiff(x, 12);
    }

    /* 8-point Gauss-Legendre nodes & weights on [-1, 1] */
    const GL_X = [-0.96028986, -0.79666648, -0.52553241, -0.18343464, 0.18343464, 0.52553241, 0.79666648, 0.96028986];
    const GL_W = [0.10122854, 0.22238103, 0.31370665, 0.36268378, 0.36268378, 0.31370665, 0.22238103, 0.10122854];

    function integrateCell(a, b) {
      const mid = 0.5 * (a + b);
      const half = 0.5 * (b - a);
      let sum = 0;
      for (let k = 0; k < GL_X.length; k++) {
        sum += GL_W[k] * evalU(mid + half * GL_X[k]);
      }
      return sum * half;
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const legendItems = [
        { label: 'Continuous u(x)', color: pal.inkStrong, lw: 2.2 },
        { label: 'Cell Average ū_i', color: pal.teal, box: true, lw: 2.2 }
      ];
      const legendMaxW = Math.max(80, w - 68 - 10);
      const legendRows = countLegendRows(ctx, legendItems, legendMaxW);
      const legendY = legendRows > 1 ? 14 : 22;
      const plotTop = legendRows > 1 ? 14 + (legendRows - 1) * 20 + 18 : 46;
      const plotRect = { x: 68, y: plotTop, w: Math.max(60, w - 88), h: Math.max(60, h - plotTop - 56) };

      drawLegendRow(ctx, plotRect.x, legendY, legendItems, pal, legendMaxW);

      const axes = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: 0,
        yMax: 1.15,
        xLabel: 'Domain x',
        yLabel: 'Field u(x)',
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      const dx = 1 / N;
      const bars = new Float64Array(N);
      let sumDiscrete = 0;
      for (let i = 0; i < N; i++) {
        const area = integrateCell(i * dx, (i + 1) * dx);
        bars[i] = area / dx;
        sumDiscrete += area;
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Cell-average bars & vertical face guides */
      for (let i = 0; i < N; i++) {
        const x0 = i * dx;
        const x1 = (i + 1) * dx;
        const px0 = axes.toX(x0);
        const px1 = axes.toX(x1);
        const pyBar = axes.toY(bars[i]);
        const pyZero = axes.toY(0);

        ctx.fillStyle = K.withAlpha(pal.teal, 0.14);
        ctx.fillRect(px0, pyBar, px1 - px0, pyZero - pyBar);

        /* Optional positive/negative error cancellation shading inside cell */
        if (showCancel) {
          const subs = 14;
          for (let s = 0; s < subs; s++) {
            const xa = x0 + (s / subs) * dx;
            const xb = x0 + ((s + 1) / subs) * dx;
            const xm = 0.5 * (xa + xb);
            const uVal = evalU(xm);
            const diff = uVal - bars[i];
            ctx.fillStyle = K.withAlpha(diff >= 0 ? pal.cardinal : pal.blue, 0.24);
            const topY = axes.toY(Math.max(uVal, bars[i]));
            const botY = axes.toY(Math.min(uVal, bars[i]));
            ctx.fillRect(axes.toX(xa), topY, Math.max(1, axes.toX(xb) - axes.toX(xa)), Math.max(0, botY - topY));
          }
        }

        /* Vertical face dashed divider */
        if (i > 0) {
          ctx.strokeStyle = K.withAlpha(pal.ink, 0.18);
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(px0, plotRect.y);
          ctx.lineTo(px0, plotRect.y + plotRect.h);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        /* Crisp cell-average horizontal cap */
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(px0, pyBar);
        ctx.lineTo(px1, pyBar);
        ctx.stroke();

        if (N <= 16) {
          ctx.fillStyle = pal.teal;
          ctx.beginPath();
          ctx.arc(0.5 * (px0 + px1), pyBar, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      /* Continuous curve u(x) */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const samples = 240;
      let errSq = 0;
      let exactInt = 0;
      for (let s = 0; s <= samples; s++) {
        const xv = s / samples;
        const uv = evalU(xv);
        if (s < samples) {
          const xm = (s + 0.5) / samples;
          const um = evalU(xm);
          const cm = Math.min(N - 1, Math.floor(xm * N));
          errSq += Math.pow(um - bars[cm], 2) / samples;
          exactInt += um / samples;
        }
        const px = axes.toX(xv);
        const py = axes.toY(uv);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      const l2Err = Math.sqrt(errSq);
      ui.setReadout([
        { key: 'Cells N', val: String(N) },
        { key: '∫u dx', val: K.fmt(exactInt, 4) },
        { key: 'Σū_i Δx', val: K.fmt(sumDiscrete, 4) },
        { key: 'L² Error', val: K.fmt(l2Err, 3) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     07 · Telescoping Conservation: Cancelling Interior Fluxes
     ======================================================================== */

  EduDeck.registerLab('fvm-telescope', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive chain of finite volume cells showing interior fluxes cancelling identically'
    });

    let pal = api.getPalette();
    let N = 5;
    let mode = 'sum';
    let seed = 1;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'cells', label: 'Per-Cell View' },
        { value: 'sum', label: 'Sum All (Cancel)' }
      ],
      value: mode,
      onChange: function (v) { mode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Cells N',
      min: 3,
      max: 7,
      step: 1,
      value: N,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { N = Math.round(v); draw(); }
    });

    K.addButton(ui.toolbar, 'New Fluxes', function () {
      seed += 1;
      draw();
    });

    function getFaceFluxes(count, s) {
      const f = [];
      for (let i = 0; i <= count; i++) {
        const val = 1.6 + 1.15 * Math.sin(i * 1.45 + s * 2.1) + 0.45 * Math.cos(i * 2.7 - s * 1.3);
        f.push(Math.round(val * 10) / 10);
      }
      return f;
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const fluxes = getFaceFluxes(N, seed);

      const padX = Math.max(58, Math.min(68, Math.round(w * 0.14)));
      const chainW = Math.max(120, w - padX * 2);
      const gap = mode === 'cells' ? Math.min(12, Math.max(6, Math.floor(chainW / (N * 6)))) : 4;
      const cellW = (chainW - gap * (N - 1)) / N;
      const cellH = Math.min(110, h * 0.36);
      const cy = h * 0.52;
      const topY = cy - cellH * 0.5;
      const facePitch = cellW + gap;

      /* Header caption */
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const captionX = w < 440 ? 10 : 18;
      const caption = w < 440
        ? (mode === 'sum' ? 'Interior (+F, -F) cancel identically' : 'Adjacent cells share every face flux')
        : (mode === 'sum' ? 'Interior pairs (+F and -F) cancel identically' : 'Every cell shares its face flux with neighbors');
      drawFitted(ctx, caption, captionX, 12, Math.max(80, w - captionX - 10));

      let interiorNet = 0;
      let totalNet = 0;

      for (let i = 0; i < N; i++) {
        const x0 = padX + i * (cellW + gap);
        const fL = fluxes[i];
        const fR = fluxes[i + 1];
        const netI = fL - fR;
        totalNet += netI;

        /* Cell box */
        ctx.fillStyle = K.withAlpha(pal.blue, 0.12);
        ctx.fillRect(x0, topY, cellW, cellH);
        ctx.strokeStyle = pal.inkStrong;
        ctx.lineWidth = 2;
        ctx.strokeRect(x0, topY, cellW, cellH);

        /* Cell index & local balance */
        ctx.font = K.FONTS.sansBold;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFitted(ctx, (cellW < 52 ? 'C' : 'Cell ') + (i + 1), x0 + cellW * 0.5, cy - 12, Math.max(24, cellW - 8));

        ctx.font = K.FONTS.mono;
        ctx.fillStyle = netI >= 0 ? pal.teal : pal.cardinal;
        drawFitted(ctx, (netI >= 0 ? '+' : '') + K.fmt(netI, 1), x0 + cellW * 0.5, cy + 16, Math.max(24, cellW - 8));

        /* Left outer boundary flux (i === 0) */
        if (i === 0) {
          const arrowLen = Math.min(38, padX - 16);
          const lblX = x0 - padX * 0.52;
          K.drawArrow(ctx, x0 - arrowLen - 4, cy, x0 - 4, cy, pal.teal, 3.2, 10);
          ctx.font = K.FONTS.monoBold;
          ctx.fillStyle = pal.teal;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          drawFitted(ctx, '+' + K.fmt(fL, 1), lblX, cy - 10, padX - 8);
          ctx.textBaseline = 'top';
          drawFitted(ctx, 'F_in', lblX, cy + 10, padX - 8);
        }

        /* Right outer boundary flux (i === N - 1) */
        if (i === N - 1) {
          const rx = x0 + cellW;
          const arrowLen = Math.min(38, padX - 16);
          const lblX = rx + padX * 0.52;
          K.drawArrow(ctx, rx + 4, cy, rx + 4 + arrowLen, cy, pal.cardinal, 3.2, 10);
          ctx.font = K.FONTS.monoBold;
          ctx.fillStyle = pal.cardinal;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          drawFitted(ctx, '-' + K.fmt(fR, 1), lblX, cy - 10, padX - 8);
          ctx.textBaseline = 'top';
          drawFitted(ctx, 'F_out', lblX, cy + 10, padX - 8);
        }

        /* Interior face i+1/2 between cell i and cell i+1 */
        if (i < N - 1) {
          const fx = x0 + cellW + gap * 0.5;
          interiorNet += (-fR) + (+fR);

          if (mode === 'sum') {
            /* Cancelled interior face markers above and below */
            ctx.save();
            ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.55);
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(fx, topY - 34);
            ctx.lineTo(fx, topY + cellH + 34);
            ctx.stroke();
            ctx.setLineDash([]);

            /* Crisp cross-out badge showing +F - F = 0 */
            ctx.fillStyle = pal.surface;
            ctx.strokeStyle = pal.borderStrong;
            ctx.lineWidth = 1.2;
            const bw = Math.min(40, Math.max(26, facePitch - 8));
            const bh = 22;
            ctx.fillRect(fx - bw * 0.5, topY - 36, bw, bh);
            ctx.strokeRect(fx - bw * 0.5, topY - 36, bw, bh);

            ctx.font = K.FONTS.mono;
            ctx.fillStyle = pal.textMuted;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            drawFitted(ctx, '= 0', fx, topY - 25, bw - 4);

            /* Diagonal strike across the pair */
            const strikeHalf = Math.min(14, facePitch * 0.30);
            ctx.strokeStyle = pal.cardinal;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(fx - strikeHalf, topY + cellH + 14);
            ctx.lineTo(fx + strikeHalf, topY + cellH + 30);
            ctx.stroke();
            ctx.font = K.FONTS.mono;
            ctx.fillStyle = pal.textMuted;
            drawFitted(ctx, K.fmt(fR, 1), fx, topY + cellH + 22, Math.max(24, facePitch - 6));
            ctx.restore();
          } else {
            /* Per-cell paired opposing arrows */
            const pairArrow = Math.min(16, Math.max(10, facePitch * 0.28));
            K.drawArrow(ctx, fx - pairArrow - 2, topY - 18, fx - 2, topY - 18, pal.cardinal, 2.2, 7);
            K.drawArrow(ctx, fx + 2, topY + cellH + 18, fx + 2 + pairArrow, topY + cellH + 18, pal.teal, 2.2, 7);
            ctx.font = K.FONTS.mono;
            ctx.textAlign = 'center';
            ctx.fillStyle = pal.cardinal;
            ctx.textBaseline = 'bottom';
            drawFitted(ctx, '-' + K.fmt(fR, 1), fx, topY - 24, Math.max(26, facePitch - 6));
            ctx.fillStyle = pal.teal;
            ctx.textBaseline = 'top';
            drawFitted(ctx, '+' + K.fmt(fR, 1), fx, topY + cellH + 24, Math.max(26, facePitch - 6));
          }
        }
      }

      /* Bottom summary banner equation */
      const fIn = fluxes[0];
      const fOut = fluxes[N];
      ctx.font = K.FONTS.monoBold;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      drawFitted(
        ctx,
        'Σ(F_L - F_R) = ' + K.fmt(fIn, 1) + ' - ' + K.fmt(fOut, 1) + ' = ' + (totalNet >= 0 ? '+' : '') + K.fmt(totalNet, 1),
        w * 0.5,
        h - 10,
        Math.max(80, w - 16)
      );

      ui.setReadout([
        { key: 'F_in', val: K.fmt(fIn, 1) },
        { key: 'F_out', val: K.fmt(fOut, 1) },
        { key: 'Interior Sum', val: K.fmt(interiorNet, 3) },
        { status: 'ok', val: 'Global dM/dt = ' + (totalNet >= 0 ? '+' : '') + K.fmt(totalNet, 1) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     08 · Diffusive Face Gradients: Live 1D Steady Diffusion FVM Solver
     ======================================================================== */

  EduDeck.registerLab('fvm-diffusion', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Live 1D steady finite volume diffusion solver showing cell averages and face fluxes'
    });

    let pal = api.getPalette();
    let src = 4.0;
    let kCond = 1.0;
    let N = 8;

    K.addSlider(ui.toolbar, {
      label: 'Source S',
      min: -4,
      max: 8,
      step: 0.5,
      value: src,
      format: function (v) { return (v > 0 ? '+' : '') + K.fmt(v, 1); },
      onInput: function (v) { src = v; draw(); }
    });
    K.addSlider(ui.toolbar, {
      label: 'Diffusivity k',
      min: 0.4,
      max: 2.0,
      step: 0.1,
      value: kCond,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { kCond = v; draw(); }
    });
    K.addSlider(ui.toolbar, {
      label: 'Cells N',
      min: 4,
      max: 24,
      step: 1,
      value: N,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { N = Math.round(v); draw(); }
    });

    function solveSteadyDiffusion(cells, k, S) {
      const dx = 1 / cells;
      const D = k / dx;
      const lower = new Float64Array(cells);
      const diag = new Float64Array(cells);
      const upper = new Float64Array(cells);
      const rhs = new Float64Array(cells);

      for (let i = 0; i < cells; i++) {
        let aW = i > 0 ? D : 0;
        let aE = i < cells - 1 ? D : 0;
        let aP = aW + aE;
        let b = S * dx;
        if (i === 0) {
          aP += 2 * D;
          b += 2 * D * 0;
        }
        if (i === cells - 1) {
          aP += 2 * D;
          b += 2 * D * 1;
        }
        lower[i] = -aW;
        diag[i] = aP;
        upper[i] = -aE;
        rhs[i] = b;
      }
      return solveTridiag(lower, diag, upper, rhs);
    }

    function exactDiffusion(x, k, S) {
      return x + (S / (2 * k)) * x * (1 - x);
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const uFvm = solveSteadyDiffusion(N, kCond, src);
      const dx = 1 / N;

      /* Dynamic y-bounds */
      let yMin = 0;
      let yMax = 1.1;
      for (let s = 0; s <= 100; s++) {
        const uv = exactDiffusion(s / 100, kCond, src);
        if (uv < yMin) yMin = uv;
        if (uv > yMax) yMax = uv;
      }
      const pad = Math.max(0.15, (yMax - yMin) * 0.12);
      yMin = Math.floor((yMin - pad) * 5) / 5;
      yMax = Math.ceil((yMax + pad) * 5) / 5;

      const legendItems = [
        { label: 'Exact u(x)', color: pal.inkMuted, dash: [6, 4], lw: 2 },
        { label: 'FVM Cell Avg', color: pal.teal, box: true, lw: 2.4 },
        { label: 'Face Flux F', color: pal.amber, lw: 2.2 }
      ];
      const legendMaxW = Math.max(80, w - 72 - 10);
      const legendRows = countLegendRows(ctx, legendItems, legendMaxW);
      const legendY = legendRows > 1 ? 14 : 20;
      const plotTop = legendRows > 1 ? 14 + (legendRows - 1) * 20 + 18 : 44;
      const plotRect = { x: 72, y: plotTop, w: Math.max(60, w - 92), h: Math.max(80, h - plotTop - 56) };
      drawLegendRow(ctx, plotRect.x, legendY, legendItems, pal, legendMaxW);

      const axes = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: yMin,
        yMax: yMax,
        xLabel: 'Domain x (u(0)=0, u(1)=1)',
        yLabel: 'Field u(x)',
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* FVM cell bars */
      const yZero = axes.toY(0);
      let maxErr = 0;
      for (let i = 0; i < N; i++) {
        const xc = (i + 0.5) * dx;
        const ue = exactDiffusion(xc, kCond, src);
        maxErr = Math.max(maxErr, Math.abs(uFvm[i] - ue));

        const px0 = axes.toX(i * dx);
        const px1 = axes.toX((i + 1) * dx);
        const pyV = axes.toY(uFvm[i]);
        ctx.fillStyle = K.withAlpha(pal.teal, 0.14);
        ctx.fillRect(px0, Math.min(pyV, yZero), px1 - px0, Math.abs(yZero - pyV));

        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(px0, pyV);
        ctx.lineTo(px1, pyV);
        ctx.stroke();

        ctx.fillStyle = pal.teal;
        ctx.beginPath();
        ctx.arc(0.5 * (px0 + px1), pyV, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Exact parabola */
      ctx.strokeStyle = pal.inkMuted;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let s = 0; s <= 160; s++) {
        const xv = s / 160;
        const px = axes.toX(xv);
        const py = axes.toY(exactDiffusion(xv, kCond, src));
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      /* Interior face flux arrows along the profile */
      const stepFace = Math.max(1, Math.floor(N / 7));
      for (let i = 0; i < N - 1; i += stepFace) {
        const fVal = -kCond * (uFvm[i + 1] - uFvm[i]) / dx;
        const fx = axes.toX((i + 1) * dx);
        const fy = axes.toY(0.5 * (uFvm[i] + uFvm[i + 1]));
        const dir = fVal >= 0 ? 1 : -1;
        const len = K.clamp(Math.abs(fVal) * 7, 10, 32);
        K.drawArrow(ctx, fx - dir * len * 0.5, fy, fx + dir * len * 0.5, fy, pal.amber, 2.2, 7);
      }
      ctx.restore();

      const fLeft = -kCond * (uFvm[0] - 0) / (0.5 * dx);
      const fRight = -kCond * (1 - uFvm[N - 1]) / (0.5 * dx);
      const balErr = Math.abs((fRight - fLeft) - src);

      ui.setReadout([
        { key: 'Max |u-u_ex|', val: K.fmt(maxErr, 4) },
        { key: 'F(0)', val: K.fmt(fLeft, 2) },
        { key: 'F(1)', val: K.fmt(fRight, 2) },
        { status: balErr < 1e-6 ? 'ok' : 'warn', val: 'F(1)-F(0) = ' + K.fmt(fRight - fLeft, 2) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     09 · Harmonic Conductivity: Composite Material Jump k1 != k2
     ======================================================================== */

  EduDeck.registerLab('fvm-harmonic', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive comparison of harmonic and arithmetic interface conductivity across a material jump'
    });

    let pal = api.getPalette();
    let logRatio = 1.0; /* k1 / k2 = 10^logRatio */
    let N = 6; /* even so interface x=0.5 sits cleanly on face N/2 */

    K.addSlider(ui.toolbar, {
      label: 'Ratio k₁/k₂',
      min: -2.0,
      max: 2.0,
      step: 0.1,
      value: logRatio,
      format: function (v) {
        const r = Math.pow(10, v);
        return r >= 10 ? K.fmt(r, 0) + '×' : (r >= 1 ? K.fmt(r, 1) + '×' : K.fmt(r, 2) + '×');
      },
      onInput: function (v) { logRatio = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Cells N',
      min: 4,
      max: 16,
      step: 2,
      value: N,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { N = Math.round(v); draw(); }
    });

    function solveComposite(cells, k1, k2, avgType) {
      const dx = 1 / cells;
      const half = cells / 2;
      const kCell = new Float64Array(cells);
      for (let i = 0; i < cells; i++) kCell[i] = i < half ? k1 : k2;

      const lower = new Float64Array(cells);
      const diag = new Float64Array(cells);
      const upper = new Float64Array(cells);
      const rhs = new Float64Array(cells);

      for (let i = 0; i < cells; i++) {
        let aW = 0;
        let aE = 0;
        let aP = 0;
        let b = 0;

        if (i === 0) {
          const gL = (2 * kCell[0]) / dx;
          aP += gL;
        } else {
          const kl = kCell[i - 1];
          const kr = kCell[i];
          const kf = avgType === 'harmonic' ? (2 * kl * kr) / (kl + kr) : 0.5 * (kl + kr);
          aW = kf / dx;
          aP += aW;
        }

        if (i === cells - 1) {
          const gR = (2 * kCell[cells - 1]) / dx;
          aP += gR;
          b += gR * 1;
        } else {
          const kl = kCell[i];
          const kr = kCell[i + 1];
          const kf = avgType === 'harmonic' ? (2 * kl * kr) / (kl + kr) : 0.5 * (kl + kr);
          aE = kf / dx;
          aP += aE;
        }

        lower[i] = -aW;
        diag[i] = aP;
        upper[i] = -aE;
        rhs[i] = b;
      }

      const u = solveTridiag(lower, diag, upper, rhs);
      const kfMid = avgType === 'harmonic' ? (2 * k1 * k2) / (k1 + k2) : 0.5 * (k1 + k2);
      const fluxMid = -kfMid * (u[half] - u[half - 1]) / dx;
      return { u: u, flux: fluxMid };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const ratio = Math.pow(10, logRatio);
      const k2 = 1.0;
      const k1 = ratio * k2;
      const uMidExact = k2 / (k1 + k2);
      const fluxExact = -(2 * k1 * k2) / (k1 + k2);

      const resHarm = solveComposite(N, k1, k2, 'harmonic');
      const resArith = solveComposite(N, k1, k2, 'arithmetic');
      const dx = 1 / N;

      const legendItems = [
        { label: 'Exact', color: pal.inkMuted, dash: [6, 4], lw: 2.2 },
        { label: 'Harmonic FVM', color: pal.teal, lw: 2.8 },
        { label: 'Arithmetic Mean', color: pal.cardinal, lw: 2.6 }
      ];
      const legendMaxW = Math.max(80, w - 68 - 10);
      const legendRows = countLegendRows(ctx, legendItems, legendMaxW);
      const legendY = legendRows > 1 ? 14 : 22;
      const plotTop = legendRows > 1 ? 14 + (legendRows - 1) * 20 + 18 : 46;
      const plotRect = { x: 68, y: plotTop, w: Math.max(60, w - 88), h: Math.max(60, h - plotTop - 56) };
      drawLegendRow(ctx, plotRect.x, legendY, legendItems, pal, legendMaxW);

      const axes = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: 0,
        yMax: 1.05,
        xLabel: w < 420 ? 'Domain x (Seam at x = 0.5)' : 'Composite Domain x (Seam at x = 0.5)',
        yLabel: 'Temperature u(x)',
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Material region shading */
      const seamX = axes.toX(0.5);
      ctx.fillStyle = K.withAlpha(pal.blue, 0.07);
      ctx.fillRect(plotRect.x, plotRect.y, seamX - plotRect.x, plotRect.h);
      ctx.fillStyle = K.withAlpha(pal.amber, 0.07);
      ctx.fillRect(seamX, plotRect.y, plotRect.x + plotRect.w - seamX, plotRect.h);

      /* Interface vertical seam */
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(seamX, plotRect.y);
      ctx.lineTo(seamX, plotRect.y + plotRect.h);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Material k labels placed cleanly in open plot space away from curves */
      const k1Y = uMidExact > 0.55 ? (plotRect.y + plotRect.h - 14) : (plotRect.y + 14);
      const k2Y = plotRect.y + plotRect.h - 14;
      drawPillLabel(
        ctx,
        'k₁ = ' + (k1 >= 10 ? K.fmt(k1, 0) : K.fmt(k1, 2)),
        plotRect.x + (seamX - plotRect.x) * 0.5,
        k1Y,
        pal.textMuted,
        pal,
        { font: K.FONTS.mono, padX: 4, padY: 1, alpha: 0.78 }
      );
      drawPillLabel(
        ctx,
        'k₂ = 1.00',
        seamX + (plotRect.x + plotRect.w - seamX) * 0.5,
        k2Y,
        pal.textMuted,
        pal,
        { font: K.FONTS.mono, padX: 4, padY: 1, alpha: 0.78 }
      );

      /* Exact kinked solution */
      ctx.strokeStyle = pal.inkMuted;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), axes.toY(0));
      ctx.lineTo(axes.toX(0.5), axes.toY(uMidExact));
      ctx.lineTo(axes.toX(1), axes.toY(1));
      ctx.stroke();
      ctx.setLineDash([]);

      /* Arithmetic mean curve (wrong interface flux) */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), axes.toY(0));
      for (let i = 0; i < N; i++) {
        ctx.lineTo(axes.toX((i + 0.5) * dx), axes.toY(resArith.u[i]));
      }
      ctx.lineTo(axes.toX(1), axes.toY(1));
      ctx.stroke();
      for (let i = 0; i < N; i++) {
        ctx.fillStyle = pal.cardinal;
        ctx.beginPath();
        ctx.arc(axes.toX((i + 0.5) * dx), axes.toY(resArith.u[i]), 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Harmonic mean curve (exact cell centers!) */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), axes.toY(0));
      for (let i = 0; i < N; i++) {
        ctx.lineTo(axes.toX((i + 0.5) * dx), axes.toY(resHarm.u[i]));
      }
      ctx.lineTo(axes.toX(1), axes.toY(1));
      ctx.stroke();
      for (let i = 0; i < N; i++) {
        ctx.fillStyle = pal.surface;
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(axes.toX((i + 0.5) * dx), axes.toY(resHarm.u[i]), 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();

      const harmErrPct = (Math.abs(resHarm.flux - fluxExact) / Math.max(Math.abs(fluxExact), 1e-12)) * 100;
      const arithErrPct = (Math.abs(resArith.flux - fluxExact) / Math.max(Math.abs(fluxExact), 1e-12)) * 100;

      ui.setReadout([
        { key: 'Exact |q|', val: K.fmt(Math.abs(fluxExact), 3) },
        { key: 'Harmonic Err', val: K.fmt(harmErrPct, 2) + '%' },
        { key: 'Arith Err', val: K.fmt(arithErrPct, 1) + '%' },
        { status: arithErrPct > 5 ? 'bad' : 'ok', val: arithErrPct > 5 ? 'Arithmetic off' : 'Nearly equal' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     10 · Upwind vs. Central Flux: Steady 1D Advection-Diffusion FVM
     ======================================================================== */

  EduDeck.registerLab('fvm-advect', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Live 1D advection-diffusion FVM solver comparing upwind and central face interpolation'
    });

    let pal = api.getPalette();
    let speedA = 24;
    let N = 10;
    let viewMode = 'both';

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'both', label: 'Both' },
        { value: 'upwind', label: 'Upwind' },
        { value: 'central', label: 'Central' }
      ],
      value: viewMode,
      onChange: function (v) { viewMode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Speed a',
      min: 0,
      max: 45,
      step: 1,
      value: speedA,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { speedA = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Cells N',
      min: 6,
      max: 28,
      step: 1,
      value: N,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) { N = Math.round(v); draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const k = 1.0;
      const Pe = speedA / k;
      const PeCell = Pe / N;
      const dx = 1 / N;

      const uUp = solveAdvDiffFVM(N, speedA, k, 'upwind');
      const uCen = solveAdvDiffFVM(N, speedA, k, 'central');

      let minCen = 0;
      let errUp = 0;
      let errCen = 0;
      for (let i = 0; i < N; i++) {
        const xc = (i + 0.5) * dx;
        const ue = exactAdvDiff(xc, Pe);
        errUp += Math.pow(uUp[i] - ue, 2) * dx;
        errCen += Math.pow(uCen[i] - ue, 2) * dx;
        if (uCen[i] < minCen) minCen = uCen[i];
      }
      errUp = Math.sqrt(errUp);
      errCen = Math.sqrt(errCen);

      const yLow = Math.min(-0.15, Math.floor((minCen - 0.08) * 5) / 5);
      const legend = [{ label: 'Exact', color: pal.inkMuted, dash: [6, 4], lw: 2.2 }];
      if (viewMode !== 'central') legend.push({ label: 'Upwind FVM', color: pal.teal, lw: 2.6 });
      if (viewMode !== 'upwind') legend.push({ label: 'Central FVM', color: pal.cardinal, lw: 2.6 });
      const legendMaxW = Math.max(80, w - 72 - 10);
      const legendRows = countLegendRows(ctx, legend, legendMaxW);
      const legendY = legendRows > 1 ? 14 : 22;
      const plotTop = legendRows > 1 ? 14 + (legendRows - 1) * 20 + 18 : 46;
      const plotRect = { x: 72, y: plotTop, w: Math.max(60, w - 92), h: Math.max(60, h - plotTop - 56) };
      drawLegendRow(ctx, plotRect.x, legendY, legend, pal, legendMaxW);

      const axes = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: yLow,
        yMax: 1.12,
        xLabel: 'Domain x (Flow left to right)',
        yLabel: 'Scalar u(x)',
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Zero reference line */
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotRect.x, axes.toY(0));
      ctx.lineTo(plotRect.x + plotRect.w, axes.toY(0));
      ctx.stroke();

      /* Exact curve */
      ctx.strokeStyle = pal.inkMuted;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let s = 0; s <= 180; s++) {
        const xv = s / 180;
        const px = axes.toX(xv);
        const py = axes.toY(exactAdvDiff(xv, Pe));
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (viewMode !== 'central') {
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(axes.toX(0), axes.toY(0));
        for (let i = 0; i < N; i++) {
          ctx.lineTo(axes.toX((i + 0.5) * dx), axes.toY(uUp[i]));
        }
        ctx.lineTo(axes.toX(1), axes.toY(1));
        ctx.stroke();
        for (let i = 0; i < N; i++) {
          ctx.fillStyle = pal.teal;
          ctx.beginPath();
          ctx.arc(axes.toX((i + 0.5) * dx), axes.toY(uUp[i]), 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (viewMode !== 'upwind') {
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(axes.toX(0), axes.toY(0));
        for (let i = 0; i < N; i++) {
          ctx.lineTo(axes.toX((i + 0.5) * dx), axes.toY(uCen[i]));
        }
        ctx.lineTo(axes.toX(1), axes.toY(1));
        ctx.stroke();
        for (let i = 0; i < N; i++) {
          ctx.fillStyle = pal.surface;
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(axes.toX((i + 0.5) * dx), axes.toY(uCen[i]), 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      ctx.restore();

      ui.setReadout([
        { key: 'Pe_Δ', val: K.fmt(PeCell, 2) },
        { key: 'Upwind L²', val: K.fmt(errUp, 3) },
        { key: 'Central L²', val: K.fmt(errCen, 3) },
        { status: PeCell <= 2 ? 'ok' : 'bad', val: PeCell <= 2 ? 'Central Monotone' : 'Central Wiggles' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     11 · Cell Péclet Oscillation: Direct Pe_Δ Threshold & East Weight a_E
     ======================================================================== */

  EduDeck.registerLab('fvm-peclet', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Interactive Cell Peclet threshold showing central flux oscillations starting cleanly above Pe = 2'
    });

    let pal = api.getPalette();
    let peCell = 3.2;
    const N = 12;

    const peSlider = K.addSlider(ui.toolbar, {
      label: 'Cell Pe_Δ',
      min: 0.2,
      max: 6.0,
      step: 0.1,
      value: peCell,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { peCell = v; draw(); }
    });

    K.addButton(ui.toolbar, 'Pe_Δ=1', function () { peCell = 1.0; peSlider.setValue(1.0, true); draw(); });
    K.addButton(ui.toolbar, 'Pe_Δ=2', function () { peCell = 2.0; peSlider.setValue(2.0, true); draw(); });
    K.addButton(ui.toolbar, 'Pe_Δ=4', function () { peCell = 4.0; peSlider.setValue(4.0, true); draw(); });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 310, { minH: 300 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const Pe = peCell * N;
      const dx = 1 / N;
      const uCen = solveAdvDiffFVM(N, Pe, 1.0, 'central');
      const uUp = solveAdvDiffFVM(N, Pe, 1.0, 'upwind');

      let minCen = 0;
      for (let i = 0; i < N; i++) {
        if (uCen[i] < minCen) minCen = uCen[i];
      }

      const legendItems = [
        { label: 'Exact', color: pal.inkMuted, dash: [6, 4], lw: 2 },
        { label: 'Central', color: pal.cardinal, lw: 2.6 },
        { label: 'Upwind', color: pal.teal, lw: 2.4 }
      ];
      const legendMaxW = Math.max(80, w - 72 - 10);
      const legendRows = countLegendRows(ctx, legendItems, legendMaxW);
      const legendY = legendRows > 1 ? 14 : 18;
      const plotTop = legendRows > 1 ? 14 + (legendRows - 1) * 20 + 18 : 40;
      const topH = Math.max(120, Math.round(h * 0.58));
      const plotRect = { x: 72, y: plotTop, w: Math.max(60, w - 92), h: Math.max(60, topH - plotTop - 16) };

      drawLegendRow(ctx, plotRect.x, legendY, legendItems, pal, legendMaxW);

      const yMin = Math.min(-0.25, Math.floor((minCen - 0.1) * 4) / 4);
      const axes = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: yMin,
        yMax: 1.15,
        yLabel: 'u(x)',
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Negative undershoot danger band */
      if (yMin < 0) {
        ctx.fillStyle = K.withAlpha(pal.cardinal, 0.08);
        ctx.fillRect(plotRect.x, axes.toY(0), plotRect.w, plotRect.y + plotRect.h - axes.toY(0));
      }

      /* Exact */
      ctx.strokeStyle = pal.inkMuted;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let s = 0; s <= 150; s++) {
        const xv = s / 150;
        const px = axes.toX(xv);
        const py = axes.toY(exactAdvDiff(xv, Pe));
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      /* Upwind */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), axes.toY(0));
      for (let i = 0; i < N; i++) ctx.lineTo(axes.toX((i + 0.5) * dx), axes.toY(uUp[i]));
      ctx.lineTo(axes.toX(1), axes.toY(1));
      ctx.stroke();

      /* Central */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), axes.toY(0));
      for (let i = 0; i < N; i++) ctx.lineTo(axes.toX((i + 0.5) * dx), axes.toY(uCen[i]));
      ctx.lineTo(axes.toX(1), axes.toY(1));
      ctx.stroke();
      for (let i = 0; i < N; i++) {
        ctx.fillStyle = uCen[i] < -1e-4 ? pal.cardinal : pal.surface;
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(axes.toX((i + 0.5) * dx), axes.toY(uCen[i]), 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      /* Bottom stability gauge: East neighbor coefficient a_E / D = 1 - Pe_Δ / 2 */
      const gaugeRect = { x: plotRect.x, y: topH + 38, w: plotRect.w, h: Math.max(36, h - topH - 54) };
      const toGX = function (p) { return gaugeRect.x + (p / 6.0) * gaugeRect.w; };
      const splitX = toGX(2.0);

      /* Safe & unstable zones */
      ctx.fillStyle = K.withAlpha(pal.teal, 0.16);
      ctx.fillRect(gaugeRect.x, gaugeRect.y, splitX - gaugeRect.x, gaugeRect.h);
      ctx.fillStyle = K.withAlpha(pal.cardinal, 0.14);
      ctx.fillRect(splitX, gaugeRect.y, gaugeRect.x + gaugeRect.w - splitX, gaugeRect.h);
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(gaugeRect.x, gaugeRect.y, gaugeRect.w, gaugeRect.h);

      /* Threshold Pe_Δ = 2 line */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(splitX, gaugeRect.y - 4);
      ctx.lineTo(splitX, gaugeRect.y + gaugeRect.h + 4);
      ctx.stroke();

      ctx.font = K.FONTS.sansBold;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'center';
      drawFitted(ctx, w < 440 ? 'a_E ≥ 0' : 'a_E ≥ 0 (Safe)', 0.5 * (gaugeRect.x + splitX), gaugeRect.y + gaugeRect.h * 0.5, Math.max(40, splitX - gaugeRect.x - 8));
      ctx.fillStyle = pal.cardinal;
      drawFitted(ctx, w < 440 ? 'a_E < 0 (Osc.)' : 'a_E < 0 (Oscillates)', 0.5 * (splitX + gaugeRect.x + gaugeRect.w), gaugeRect.y + gaugeRect.h * 0.5, Math.max(40, gaugeRect.x + gaugeRect.w - splitX - 8));

      /* Current Pe_Δ marker needle */
      const curX = toGX(peCell);
      ctx.strokeStyle = peCell <= 2 ? pal.teal : pal.cardinal;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(curX, gaugeRect.y - 4);
      ctx.lineTo(curX, gaugeRect.y + gaugeRect.h + 4);
      ctx.stroke();

      ctx.font = K.FONTS.monoBold;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      drawFitted(ctx, w < 440 ? 'Pe_Δ = 2' : 'Threshold Pe_Δ = 2', splitX + 8, gaugeRect.y - 8, Math.max(40, w - splitX - 16));

      const aERatio = 1 - 0.5 * peCell;
      ui.setReadout([
        { key: 'Pe_Δ', val: K.fmt(peCell, 1) },
        { key: 'a_E / D', val: (aERatio >= 0 ? '+' : '') + K.fmt(aERatio, 2) },
        { key: 'Central Min', val: K.fmt(minCen, 3) },
        { status: aERatio >= -1e-9 ? 'ok' : 'bad', val: aERatio >= -1e-9 ? 'Monotone' : 'Oscillatory' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     12 · Nonlinear Burgers Shock: Smooth Wave Steepening Into a Shock
     ======================================================================== */

  EduDeck.registerLab('fvm-burgers', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Animated inviscid Burgers equation solver showing smooth wave steepening into a sharp shock'
    });

    let pal = api.getPalette();
    let icType = 'sine';
    let playing = true;
    let tCur = 0.0;
    const N = 110;

    const btnPlay = K.addButton(ui.toolbar, 'Pause', function () {
      playing = !playing;
      btnPlay.setLabel(playing ? 'Pause' : 'Play');
    }, { primary: true });

    K.addButton(ui.toolbar, 'Reset', function () {
      tCur = 0.0;
      tSlider.setValue(0, true);
      draw();
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'sine', label: 'Sine Wave' },
        { value: 'gauss', label: 'Gaussian' }
      ],
      value: icType,
      onChange: function (v) {
        icType = v;
        tCur = 0;
        tSlider.setValue(0, true);
        draw();
      }
    });

    const tSlider = K.addSlider(ui.toolbar, {
      label: 'Time t',
      min: 0,
      max: 0.9,
      step: 0.01,
      value: tCur,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) {
        tCur = v;
        playing = false;
        btnPlay.setLabel('Play');
        draw();
      }
    });

    function initVal(x) {
      if (icType === 'sine') return 0.5 + 0.5 * Math.sin(2 * Math.PI * x);
      return 0.15 + 0.85 * Math.exp(-Math.pow((x - 0.3) / 0.12, 2));
    }

    function solveBurgersPeriodic(tTarget) {
      const dx = 1 / N;
      const u = new Float64Array(N);
      const u0 = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        const val = initVal((i + 0.5) * dx);
        u[i] = val;
        u0[i] = val;
      }

      const dtMax = 0.45 * dx;
      const steps = Math.max(0, Math.round(tTarget / dtMax));
      const dt = steps > 0 ? tTarget / steps : 0;
      const lam = dt / dx;
      const next = new Float64Array(N);

      for (let s = 0; s < steps; s++) {
        for (let i = 0; i < N; i++) {
          const iL = (i - 1 + N) % N;
          const iR = (i + 1) % N;
          const fL = burgersGodunovFlux(u[iL], u[i]);
          const fR = burgersGodunovFlux(u[i], u[iR]);
          next[i] = u[i] - lam * (fR - fL);
        }
        u.set(next);
      }
      return { u: u, u0: u0, dx: dx };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const sim = solveBurgersPeriodic(tCur);
      const dx = sim.dx;
      const tBreak = icType === 'sine' ? (1 / Math.PI) : ((0.12 * Math.sqrt(2 * Math.E)) / 1.7);

      const legendItems = [
        { label: 'Initial u(x,0)', color: pal.inkMuted, dash: [5, 4], lw: 2 },
        { label: 'FVM u(x,t)', color: pal.cardinal, lw: 2.8 },
        { label: 'Wave Speed u', color: pal.teal, lw: 2.2 }
      ];
      const legendMaxW = Math.max(80, w - 68 - 10);
      const legendRows = countLegendRows(ctx, legendItems, legendMaxW);
      const legendY = legendRows > 1 ? 14 : 22;
      const plotTop = legendRows > 1 ? 14 + (legendRows - 1) * 20 + 18 : 46;
      const plotRect = { x: 68, y: plotTop, w: Math.max(60, w - 88), h: Math.max(60, h - plotTop - 56) };
      drawLegendRow(ctx, plotRect.x, legendY, legendItems, pal, legendMaxW);

      const axes = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: -0.05,
        yMax: 1.25,
        xLabel: 'Periodic Domain x',
        yLabel: 'Velocity u(x, t)',
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Initial wave dashed */
      ctx.strokeStyle = pal.inkMuted;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const px = axes.toX((i + 0.5) * dx);
        const py = axes.toY(sim.u0[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      /* Current wave filled + bold stroke */
      ctx.fillStyle = K.withAlpha(pal.cardinal, 0.12);
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), axes.toY(0));
      for (let i = 0; i < N; i++) {
        ctx.lineTo(axes.toX((i + 0.5) * dx), axes.toY(sim.u[i]));
      }
      ctx.lineTo(axes.toX(1), axes.toY(0));
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const px = axes.toX((i + 0.5) * dx);
        const py = axes.toY(sim.u[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Velocity arrows showing taller crests move faster */
      let maxIdx = 0;
      let steepIdx = 0;
      let maxDrop = 0;
      let mass = 0;
      for (let i = 0; i < N; i++) {
        mass += sim.u[i] * dx;
        if (sim.u[i] > sim.u[maxIdx]) maxIdx = i;
        const drop = (sim.u[i] - sim.u[(i + 1) % N]) / dx;
        if (drop > maxDrop) {
          maxDrop = drop;
          steepIdx = i;
        }
      }

      const arrowIndices = [maxIdx, (maxIdx + Math.round(N * 0.45)) % N];
      for (let k = 0; k < arrowIndices.length; k++) {
        const idx = arrowIndices[k];
        const px = axes.toX((idx + 0.5) * dx);
        const py = Math.max(plotRect.y + 28, axes.toY(sim.u[idx]) - 8);
        const len = 10 + sim.u[idx] * 40;
        K.drawArrow(ctx, px, py, Math.min(plotRect.x + plotRect.w - 6, px + len), py, pal.teal, 2.4, 8);
      }

      /* Mark shock front once formed */
      if (tCur >= tBreak * 0.95) {
        const sx = axes.toX((steepIdx + 0.5) * dx);
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(sx, plotRect.y + 6);
        ctx.lineTo(sx, plotRect.y + plotRect.h);
        ctx.stroke();
        ctx.setLineDash([]);
        const placeLeft = sx > plotRect.x + plotRect.w - 76;
        drawPillLabel(ctx, 'Shock', sx + (placeLeft ? -6 : 6), plotRect.y + 4, pal.amber, pal, {
          font: K.FONTS.sansBold,
          align: placeLeft ? 'right' : 'left',
          baseline: 'top',
          padX: 4,
          padY: 1
        });
      }
      ctx.restore();

      ui.setReadout([
        { key: 'Time t', val: K.fmt(tCur, 2) },
        { key: 'Break t_b', val: K.fmt(tBreak, 2) },
        { key: 'Mass ∫u dx', val: K.fmt(mass, 3) },
        { status: tCur >= tBreak ? 'warn' : 'ok', val: tCur >= tBreak ? 'Shock Active' : 'Steepening' }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      tCur += dt * 0.22;
      if (tCur > 0.9) tCur = 0;
      tSlider.setValue(tCur, true);
      draw();
    });

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     13 · Rankine-Hugoniot Jump: Space-Time (x, t) Characteristics & Fan
     ======================================================================== */

  EduDeck.registerLab('fvm-rh', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive space-time characteristic diagram showing Rankine-Hugoniot shock speed versus rarefaction fan'
    });

    let pal = api.getPalette();
    let uL = 1.4;
    let uR = 0.2;

    const sUL = K.addSlider(ui.toolbar, {
      label: 'Left u_L',
      min: -1.0,
      max: 2.0,
      step: 0.1,
      value: uL,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { uL = v; draw(); }
    });
    const sUR = K.addSlider(ui.toolbar, {
      label: 'Right u_R',
      min: -1.0,
      max: 2.0,
      step: 0.1,
      value: uR,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { uR = v; draw(); }
    });
    K.addButton(ui.toolbar, 'Shock', function () {
      uL = 1.5; uR = 0.3;
      sUL.setValue(uL, true); sUR.setValue(uR, true);
      draw();
    });
    K.addButton(ui.toolbar, 'Rarefaction', function () {
      uL = -0.4; uR = 1.4;
      sUL.setValue(uL, true); sUR.setValue(uR, true);
      draw();
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const splitMode = w >= 470;
      const leftRect = {
        x: 66,
        y: 44,
        w: splitMode ? Math.round((w - 144) * 0.58) : Math.max(80, w - 86),
        h: Math.max(80, h - 98)
      };

      const isShock = uL > uR + 1e-6;
      const isFan = uL < uR - 1e-6;
      const shockSpeed = 0.5 * (uL + uR);

      const axesXT = K.drawAxesFrame(ctx, leftRect, pal, {
        xMin: -1.6,
        xMax: 1.6,
        yMin: 0,
        yMax: 1.0,
        title: 'Space-Time (x, t) Rays',
        xLabel: 'Position x',
        yLabel: 'Time t',
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(leftRect.x, leftRect.y, leftRect.w, leftRect.h);
      ctx.clip();

      /* Vertical x = 0 reference */
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(axesXT.toX(0), leftRect.y);
      ctx.lineTo(axesXT.toX(0), leftRect.y + leftRect.h);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Left characteristics starting at x0 < 0 */
      ctx.strokeStyle = K.withAlpha(pal.blue, 0.72);
      ctx.lineWidth = 1.6;
      for (let x0 = -1.8; x0 <= -0.15; x0 += 0.28) {
        let tEnd = 1.0;
        if (isShock && uL > shockSpeed) {
          const tHit = -x0 / (uL - shockSpeed);
          if (tHit > 0 && tHit < tEnd) tEnd = tHit;
        }
        ctx.beginPath();
        ctx.moveTo(axesXT.toX(x0), axesXT.toY(0));
        ctx.lineTo(axesXT.toX(x0 + uL * tEnd), axesXT.toY(tEnd));
        ctx.stroke();
      }

      /* Right characteristics starting at x0 > 0 */
      ctx.strokeStyle = K.withAlpha(pal.amber, 0.78);
      ctx.lineWidth = 1.6;
      for (let x0 = 0.15; x0 <= 1.8; x0 += 0.28) {
        let tEnd = 1.0;
        if (isShock && uR < shockSpeed) {
          const tHit = -x0 / (uR - shockSpeed);
          if (tHit > 0 && tHit < tEnd) tEnd = tHit;
        }
        ctx.beginPath();
        ctx.moveTo(axesXT.toX(x0), axesXT.toY(0));
        ctx.lineTo(axesXT.toX(x0 + uR * tEnd), axesXT.toY(tEnd));
        ctx.stroke();
      }

      if (isShock) {
        /* Bold Rankine-Hugoniot shock ray x = s * t */
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(axesXT.toX(0), axesXT.toY(0));
        ctx.lineTo(axesXT.toX(shockSpeed * 1.0), axesXT.toY(1.0));
        ctx.stroke();

        const rayX = axesXT.toX(shockSpeed * 0.72);
        const ly = axesXT.toY(0.72);
        const putRight = rayX + 78 < leftRect.x + leftRect.w - 6;
        const lx = putRight
          ? Math.max(leftRect.x + 8, rayX + 10)
          : Math.min(leftRect.x + leftRect.w - 8, rayX - 10);
        drawPillLabel(ctx, 's=' + K.fmt(shockSpeed, 2), lx, ly, pal.cardinal, pal, {
          font: K.FONTS.monoBold,
          align: putRight ? 'left' : 'right',
          baseline: 'middle',
          padX: 4,
          padY: 1
        });
      } else if (isFan) {
        /* Shaded rarefaction fan wedge */
        ctx.fillStyle = K.withAlpha(pal.teal, 0.18);
        ctx.beginPath();
        ctx.moveTo(axesXT.toX(0), axesXT.toY(0));
        ctx.lineTo(axesXT.toX(uL), axesXT.toY(1));
        ctx.lineTo(axesXT.toX(uR), axesXT.toY(1));
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 1.8;
        const fanRays = 7;
        for (let k = 0; k <= fanRays; k++) {
          const speed = K.lerp(uL, uR, k / fanRays);
          ctx.beginPath();
          ctx.moveTo(axesXT.toX(0), axesXT.toY(0));
          ctx.lineTo(axesXT.toX(speed), axesXT.toY(1));
          ctx.stroke();
        }
      }
      ctx.restore();

      /* Right panel: Spatial snapshot u(x, t=0.6) */
      if (splitMode) {
        const rightRect = {
          x: leftRect.x + leftRect.w + 62,
          y: 44,
          w: Math.max(80, w - (leftRect.x + leftRect.w + 80)),
          h: leftRect.h
        };
        const axesU = K.drawAxesFrame(ctx, rightRect, pal, {
          xMin: -1.6,
          xMax: 1.6,
          yMin: -1.2,
          yMax: 2.2,
          title: 'Wave at t = 0.6',
          xLabel: 'x',
          yFormat: function (v) { return K.fmt(v, 1); },
          xFormat: function (v) { return K.fmt(v, 1); }
        });

        const tSnap = 0.6;
        ctx.save();
        ctx.beginPath();
        ctx.rect(rightRect.x, rightRect.y, rightRect.w, rightRect.h);
        ctx.clip();

        ctx.strokeStyle = isShock ? pal.cardinal : pal.teal;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        if (isShock) {
          const xs = shockSpeed * tSnap;
          ctx.moveTo(axesU.toX(-1.6), axesU.toY(uL));
          ctx.lineTo(axesU.toX(xs), axesU.toY(uL));
          ctx.lineTo(axesU.toX(xs), axesU.toY(uR));
          ctx.lineTo(axesU.toX(1.6), axesU.toY(uR));
        } else if (isFan) {
          ctx.moveTo(axesU.toX(-1.6), axesU.toY(uL));
          ctx.lineTo(axesU.toX(uL * tSnap), axesU.toY(uL));
          ctx.lineTo(axesU.toX(uR * tSnap), axesU.toY(uR));
          ctx.lineTo(axesU.toX(1.6), axesU.toY(uR));
        } else {
          ctx.moveTo(axesU.toX(-1.6), axesU.toY(uL));
          ctx.lineTo(axesU.toX(1.6), axesU.toY(uR));
        }
        ctx.stroke();
        ctx.restore();
      }

      const fJump = 0.5 * uR * uR - 0.5 * uL * uL;
      const uJump = uR - uL;
      ui.setReadout([
        { key: 'u_L / u_R', val: K.fmt(uL, 1) + ' / ' + K.fmt(uR, 1) },
        { key: isShock ? 'Shock s' : 'Fan [u_L,u_R]', val: isShock ? K.fmt(shockSpeed, 2) : '[' + K.fmt(uL, 1) + ',' + K.fmt(uR, 1) + ']' },
        { key: '[f]/[u]', val: Math.abs(uJump) > 1e-6 ? K.fmt(fJump / uJump, 2) : '0.00' },
        { status: isShock ? 'warn' : 'ok', val: isShock ? 'Shock Wave' : (isFan ? 'Rarefaction Fan' : 'Constant') }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     14 · Godunov Riemann Solver: Exact Interface Flux F^G from (u_L, u_R)
     ======================================================================== */

  EduDeck.registerLab('fvm-godunov', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive Godunov Riemann solver showing flux parabola optimization and interface state'
    });

    let pal = api.getPalette();
    let uL = 1.2;
    let uR = -0.4;

    const sUL = K.addSlider(ui.toolbar, {
      label: 'Cell u_L',
      min: -1.5,
      max: 1.5,
      step: 0.1,
      value: uL,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { uL = v; draw(); }
    });
    const sUR = K.addSlider(ui.toolbar, {
      label: 'Cell u_R',
      min: -1.5,
      max: 1.5,
      step: 0.1,
      value: uR,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { uR = v; draw(); }
    });
    K.addButton(ui.toolbar, 'Right Shock', function () {
      uL = 1.2; uR = -0.4;
      sUL.setValue(uL, true); sUR.setValue(uR, true);
      draw();
    });
    K.addButton(ui.toolbar, 'Sonic Fan', function () {
      uL = -0.9; uR = 1.1;
      sUL.setValue(uL, true); sUR.setValue(uR, true);
      draw();
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const fluxG = burgersGodunovFlux(uL, uR);
      const info = burgersGodunovState(uL, uR);
      const uStar = info.uStar;
      const splitMode = w >= 460;

      /* Left panel: Flux Parabola f(u) = 0.5 u^2 with min/max highlight */
      const leftRect = {
        x: 70,
        y: 44,
        w: splitMode ? Math.round((w - 118) * 0.52) : Math.max(80, w - 90),
        h: Math.max(80, h - 98)
      };

      const axes = K.drawAxesFrame(ctx, leftRect, pal, {
        xMin: -1.7,
        xMax: 1.7,
        yMin: -0.1,
        yMax: 1.3,
        title: uL <= uR ? 'min f(u) on [u_L, u_R]' : 'max f(u) on [u_R, u_L]',
        xLabel: 'State u',
        yLabel: 'Flux f(u) = ½u²',
        yLabelOffset: 54,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(leftRect.x, leftRect.y, leftRect.w, leftRect.h);
      ctx.clip();

      /* Shaded active interval between u_L and u_R */
      const uLo = Math.min(uL, uR);
      const uHi = Math.max(uL, uR);
      ctx.fillStyle = K.withAlpha(uL <= uR ? pal.teal : pal.cardinal, 0.11);
      ctx.fillRect(axes.toX(uLo), leftRect.y, axes.toX(uHi) - axes.toX(uLo), leftRect.h);

      /* Full parabola */
      ctx.strokeStyle = pal.textMuted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let s = 0; s <= 120; s++) {
        const uv = -1.7 + (3.4 * s) / 120;
        const px = axes.toX(uv);
        const py = axes.toY(0.5 * uv * uv);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Bold active segment */
      ctx.strokeStyle = uL <= uR ? pal.teal : pal.cardinal;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      for (let s = 0; s <= 60; s++) {
        const uv = K.lerp(uLo, uHi, s / 60);
        const px = axes.toX(uv);
        const py = axes.toY(0.5 * uv * uv);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Points u_L, u_R, and Godunov u* */
      const pts = [
        { u: uL, lbl: 'u_L', col: pal.blue },
        { u: uR, lbl: 'u_R', col: pal.amber }
      ];
      pts.forEach(function (pt) {
        const px = axes.toX(pt.u);
        const py = axes.toY(0.5 * pt.u * pt.u);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
      });

      /* Selected Godunov point u* */
      const pxS = axes.toX(uStar);
      const pyS = axes.toY(fluxG);
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = pal.surface;
      ctx.beginPath();
      ctx.arc(pxS, pyS, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(pxS, pyS, 3.6, 0, Math.PI * 2);
      ctx.fill();

      const putBelow = pyS - 26 < leftRect.y + 4;
      drawPillLabel(
        ctx,
        'u*=' + K.fmt(uStar, 1),
        K.clamp(pxS, leftRect.x + 38, leftRect.x + leftRect.w - 38),
        putBelow ? (pyS + 14) : (pyS - 12),
        pal.inkStrong,
        pal,
        {
          font: K.FONTS.monoBold,
          align: 'center',
          baseline: putBelow ? 'top' : 'bottom',
          padX: 4,
          padY: 1
        }
      );
      ctx.restore();

      /* Right panel: Two adjacent cells & exact interface face flux */
      if (splitMode) {
        const rx = leftRect.x + leftRect.w + 26;
        const rw = Math.max(120, w - rx - 16);
        const midX = rx + rw * 0.5;
        const barTop = leftRect.y + 30;
        const barBot = leftRect.y + leftRect.h - 52;
        const baseY = 0.5 * (barTop + barBot);
        const unitH = Math.max(12, ((barBot - barTop) * 0.45) / 1.5);

        ctx.font = K.FONTS.title;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        drawFitted(ctx, 'Interface i+½', midX, leftRect.y - 8, rw);

        /* Zero baseline */
        ctx.strokeStyle = pal.borderStrong;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(rx + 8, baseY);
        ctx.lineTo(rx + rw - 8, baseY);
        ctx.stroke();

        const cellW = rw * 0.42;
        const hL = uL * unitH;
        const hR = uR * unitH;

        /* Left cell bar */
        ctx.fillStyle = K.withAlpha(pal.blue, 0.22);
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 2.2;
        ctx.fillRect(midX - cellW, Math.min(baseY, baseY - hL), cellW, Math.abs(hL));
        ctx.strokeRect(midX - cellW, Math.min(baseY, baseY - hL), cellW, Math.abs(hL));

        /* Right cell bar */
        ctx.fillStyle = K.withAlpha(pal.amber, 0.22);
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 2.2;
        ctx.fillRect(midX, Math.min(baseY, baseY - hR), cellW, Math.abs(hR));
        ctx.strokeRect(midX, Math.min(baseY, baseY - hR), cellW, Math.abs(hR));

        /* Interface dashed line */
        ctx.strokeStyle = pal.inkStrong;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(midX, barTop - 4);
        ctx.lineTo(midX, barBot + 6);
        ctx.stroke();
        ctx.setLineDash([]);

        /* Face flux arrow across interface strictly below cell bar region */
        const arrowLen = K.clamp(fluxG * 44, 0, cellW * 0.85);
        const arrowY = leftRect.y + leftRect.h - 14;
        if (arrowLen > 4) {
          K.drawArrow(ctx, midX - arrowLen * 0.5, arrowY, midX + arrowLen * 0.5, arrowY, pal.teal, 3.2, 10);
        }
        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = pal.teal;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        drawFitted(ctx, 'F^G = ' + K.fmt(fluxG, 2), midX, arrowY - 10, rw - 8);

        /* Cell labels strictly above cell bar region */
        ctx.font = K.FONTS.mono;
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = pal.blue;
        drawFitted(ctx, 'u_L=' + K.fmt(uL, 1), midX - cellW * 0.5, barTop - 6, cellW - 4);
        ctx.fillStyle = pal.amber;
        drawFitted(ctx, 'u_R=' + K.fmt(uR, 1), midX + cellW * 0.5, barTop - 6, cellW - 4);
      }

      ui.setReadout([
        { key: 'u*', val: K.fmt(uStar, 2) },
        { key: 'F^G = f(u*)', val: K.fmt(fluxG, 3) },
        { status: 'ok', val: info.regime }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     15 · MUSCL Slope Limiters: Advecting a Square Pulse + Smooth Hump
     ======================================================================== */

  EduDeck.registerLab('fvm-muscl', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Live finite volume advection comparing Godunov, Unlimited, Minmod, and Superbee slope limiters'
    });

    let pal = api.getPalette();
    let scheme = 'superbee';
    let playing = true;
    const N = 84;
    const cfl = 0.5;
    let stepCount = 0;
    let uCur = new Float64Array(N);
    let accumTime = 0;

    function exactProfile(x) {
      const xm = ((x % 1) + 1) % 1;
      let val = 0;
      if (xm >= 0.12 && xm <= 0.32) val += 1.0;
      if (xm >= 0.54 && xm <= 0.86) {
        const s = (xm - 0.70) / 0.16;
        val += Math.pow(Math.cos(0.5 * Math.PI * s), 2);
      }
      return val;
    }

    function resetSim() {
      stepCount = 0;
      const dx = 1 / N;
      for (let i = 0; i < N; i++) {
        uCur[i] = exactProfile((i + 0.5) * dx);
      }
    }

    function advanceOneStep() {
      const next = new Float64Array(N);
      const flux = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        const iL = (i - 1 + N) % N;
        const iR = (i + 1) % N;
        const dUp = uCur[i] - uCur[iL];
        const dDn = uCur[iR] - uCur[i];
        let corr = 0;
        if (scheme === 'unlimited') {
          corr = 0.5 * (1 - cfl) * dDn;
        } else if (scheme !== 'godunov' && Math.abs(dDn) > 1e-12) {
          const theta = dUp / dDn;
          corr = 0.5 * (1 - cfl) * limiterPsi(scheme, theta) * dDn;
        }
        flux[i] = uCur[i] + corr;
      }
      for (let i = 0; i < N; i++) {
        const iL = (i - 1 + N) % N;
        next[i] = uCur[i] - cfl * (flux[i] - flux[iL]);
      }
      uCur = next;
      stepCount += 1;
    }

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'godunov', label: 'Godunov' },
        { value: 'unlimited', label: 'Unlimited' },
        { value: 'minmod', label: 'Minmod' },
        { value: 'superbee', label: 'Superbee' }
      ],
      value: scheme,
      onChange: function (v) {
        scheme = v;
        resetSim();
        /* Immediately march half a period so differences appear right away */
        const warmup = Math.round(N * 0.8);
        for (let k = 0; k < warmup; k++) advanceOneStep();
        draw();
      }
    });

    const btnPlay = K.addButton(ui.toolbar, 'Pause', function () {
      playing = !playing;
      btnPlay.setLabel(playing ? 'Pause' : 'Play');
    }, { primary: true });

    K.addButton(ui.toolbar, 'Reset', function () {
      resetSim();
      draw();
    });

    resetSim();
    for (let k = 0; k < Math.round(N * 0.6); k++) advanceOneStep();

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);
      const dx = 1 / N;
      const tCur = stepCount * cfl * dx;

      let uMin = Infinity;
      let uMax = -Infinity;
      let l1Err = 0;
      for (let i = 0; i < N; i++) {
        const v = uCur[i];
        if (v < uMin) uMin = v;
        if (v > uMax) uMax = v;
        const uEx = exactProfile((i + 0.5) * dx - tCur);
        l1Err += Math.abs(v - uEx) * dx;
      }
      const tv = computeTV(uCur) + Math.abs(uCur[0] - uCur[N - 1]);
      const overshoot = uMax > 1.005 || uMin < -0.005;

      const legendItems = [
        { label: 'Exact Advected', color: pal.inkMuted, dash: [5, 4], lw: 2 },
        { label: 'FVM Scheme', color: overshoot ? pal.cardinal : pal.teal, lw: 2.8 }
      ];
      const legendMaxW = Math.max(80, w - 72 - 10);
      const legendRows = countLegendRows(ctx, legendItems, legendMaxW);
      const legendY = legendRows > 1 ? 14 : 22;
      const plotTop = legendRows > 1 ? 14 + (legendRows - 1) * 20 + 18 : 46;
      const plotRect = { x: 72, y: plotTop, w: Math.max(60, w - 92), h: Math.max(60, h - plotTop - 56) };
      drawLegendRow(ctx, plotRect.x, legendY, legendItems, pal, legendMaxW);

      const axes = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: -0.22,
        yMax: 1.28,
        xLabel: 'Periodic Domain x (CFL = 0.5)',
        yLabel: 'Scalar u(x, t)',
        yLabelOffset: 56,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Bounds guides y=0 and y=1 */
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotRect.x, axes.toY(0));
      ctx.lineTo(plotRect.x + plotRect.w, axes.toY(0));
      ctx.moveTo(plotRect.x, axes.toY(1));
      ctx.lineTo(plotRect.x + plotRect.w, axes.toY(1));
      ctx.stroke();

      /* Exact shifted profile */
      ctx.strokeStyle = pal.inkMuted;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let s = 0; s <= 240; s++) {
        const xv = s / 240;
        const px = axes.toX(xv);
        const py = axes.toY(exactProfile(xv - tCur));
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      /* Numerical profile */
      const col = overshoot ? pal.cardinal : pal.teal;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const px = axes.toX((i + 0.5) * dx);
        const py = axes.toY(uCur[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      ui.setReadout([
        { key: 't', val: K.fmt(tCur, 2) },
        { key: 'Range', val: K.fmt(uMin, 2) + '..' + K.fmt(uMax, 2) },
        { key: 'L¹ Err', val: K.fmt(l1Err, 3) },
        { status: overshoot ? 'bad' : 'ok', val: overshoot ? 'Overshoot (TV=' + K.fmt(tv, 2) + ')' : 'TVD (TV=' + K.fmt(tv, 2) + ')' }
      ]);
    }

    api.registerAnimationLoop(function (dt) {
      if (!playing) return;
      accumTime += dt;
      const stepPeriod = 0.045;
      while (accumTime >= stepPeriod) {
        accumTime -= stepPeriod;
        advanceOneStep();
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
     16 · Unstructured Polygons: Voronoi/Polygonal Non-Orthogonality Correction
     ======================================================================== */

  EduDeck.registerLab('fvm-voronoi', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive unstructured polygonal mesh illustrating face normal decomposition into orthogonal and skew vectors'
    });

    let pal = api.getPalette();
    let skewness = 0.35;
    let activeFace = 0;
    let showSplit = true;

    K.addSlider(ui.toolbar, {
      label: 'Skewness',
      min: 0,
      max: 0.65,
      step: 0.02,
      value: skewness,
      format: function (v) { return Math.round(v * 100) + '%'; },
      onInput: function (v) { skewness = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 0, label: 'Face 1' },
        { value: 1, label: 'Face 2' },
        { value: 2, label: 'Face 3' }
      ],
      value: activeFace,
      onChange: function (v) { activeFace = Number(v); draw(); }
    });

    K.addToggle(ui.toolbar, 'Show E + T', showSplit, function (flag) {
      showSplit = flag;
      draw();
    });

    function buildMesh(skew) {
      /* Shear/perturb vertex coordinates smoothly while preserving conformal shared edges */
      function warp(pt) {
        const shearX = pt.x + skew * 0.72 * pt.y + skew * 0.14 * Math.sin(pt.y * 1.4);
        const shearY = pt.y + skew * 0.18 * Math.cos(pt.x * 1.3);
        return { x: shearX, y: shearY };
      }

      const R = 1.0;
      const inner = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        inner.push(warp({ x: R * Math.cos(a), y: R * Math.sin(a) }));
      }

      /* Build 6 conformal neighboring hexagons around the central polygon */
      const neighbors = [];
      for (let i = 0; i < 6; i++) {
        const aMid = (i * Math.PI) / 3;
        const centerRaw = { x: Math.sqrt(3) * R * Math.cos(aMid), y: Math.sqrt(3) * R * Math.sin(aMid) };
        const poly = [];
        for (let k = 0; k < 6; k++) {
          const ak = (k * Math.PI) / 3 - Math.PI / 6;
          poly.push(warp({ x: centerRaw.x + R * Math.cos(ak), y: centerRaw.y + R * Math.sin(ak) }));
        }
        neighbors.push(poly);
      }

      return { inner: inner, neighbors: neighbors };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const mesh = buildMesh(skewness);
      const voroLegend = [
        { label: 'Face S_f', color: pal.cardinal, lw: 2.8 },
        { label: 'd_PN', color: pal.blue, lw: 2.2 },
        { label: 'Orth E_f', color: pal.teal, lw: 2.6 },
        { label: 'Skew T_f', color: pal.amber, lw: 2.6 }
      ];
      const legendRows = countLegendRows(ctx, voroLegend, w - 32);
      const topPad = legendRows > 1 ? 52 : 34;
      drawLegendRow(ctx, 18, legendRows > 1 ? 14 : 20, voroLegend, pal, w - 32);

      const scale = Math.min(w * 0.175, (h - topPad) * 0.195);
      const ox = w * 0.5;
      const oy = topPad + (h - topPad) * 0.52;
      const toSX = function (x) { return ox + x * scale; };
      const toSY = function (y) { return oy - y * scale; };

      const geomP = polygonAreaAndCentroid(mesh.inner);

      /* Draw neighbor cells */
      for (let i = 0; i < mesh.neighbors.length; i++) {
        const poly = mesh.neighbors[i];
        ctx.beginPath();
        for (let k = 0; k < poly.length; k++) {
          const sx = toSX(poly[k].x);
          const sy = toSY(poly[k].y);
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        if (i === activeFace) {
          ctx.fillStyle = K.withAlpha(pal.blue, 0.13);
          ctx.fill();
          ctx.strokeStyle = pal.blue;
          ctx.lineWidth = 2;
        } else {
          ctx.strokeStyle = K.withAlpha(pal.ink, 0.18);
          ctx.lineWidth = 1.2;
        }
        ctx.stroke();
      }

      /* Draw central polygon P */
      ctx.beginPath();
      for (let k = 0; k < mesh.inner.length; k++) {
        const sx = toSX(mesh.inner[k].x);
        const sy = toSY(mesh.inner[k].y);
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fillStyle = K.withAlpha(pal.teal, 0.16);
      ctx.fill();
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      /* Compute local flux conservation residual for a constant gradient field q = (1.3, -0.7) */
      let fluxResidual = 0;
      for (let i = 0; i < mesh.inner.length; i++) {
        const va = mesh.inner[i];
        const vb = mesh.inner[(i + 1) % mesh.inner.length];
        const sfx = vb.y - va.y;
        const sfy = -(vb.x - va.x);
        fluxResidual += 1.3 * sfx - 0.7 * sfy;
      }

      /* Inspect active shared face */
      const va = mesh.inner[activeFace];
      const vb = mesh.inner[(activeFace + 1) % mesh.inner.length];
      const fm = { x: 0.5 * (va.x + vb.x), y: 0.5 * (va.y + vb.y) };
      const sf = { x: vb.y - va.y, y: -(vb.x - va.x) };
      const sfMag = Math.hypot(sf.x, sf.y) || 1;

      const geomN = polygonAreaAndCentroid(mesh.neighbors[activeFace]);
      const dPN = { x: geomN.cx - geomP.cx, y: geomN.cy - geomP.cy };
      const dMag = Math.hypot(dPN.x, dPN.y) || 1;

      const dotDS = dPN.x * sf.x + dPN.y * sf.y;
      const cosTh = K.clamp(dotDS / (dMag * sfMag), -1, 1);
      const thetaDeg = (Math.acos(cosTh) * 180) / Math.PI;

      /* Over-relaxed decomposition: E_f = (|S_f|^2 / (d_PN . S_f)) * d_PN, T_f = S_f - E_f */
      const coeff = (sfMag * sfMag) / Math.max(dotDS, 1e-6);
      const ef = { x: coeff * dPN.x, y: coeff * dPN.y };
      const tf = { x: sf.x - ef.x, y: sf.y - ef.y };
      const tfRatio = Math.hypot(tf.x, tf.y) / sfMag;

      /* Highlight shared face edge */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(toSX(va.x), toSY(va.y));
      ctx.lineTo(toSX(vb.x), toSY(vb.y));
      ctx.stroke();

      /* Centroid connector d_PN */
      K.drawArrow(ctx, toSX(geomP.cx), toSY(geomP.cy), toSX(geomN.cx), toSY(geomN.cy), pal.blue, 2.2, 8);

      /* Draw S_f, E_f, and T_f anchored at face midpoint */
      const vScale = 0.85;
      const sfxEnd = toSX(fm.x + sf.x * vScale);
      const sfyEnd = toSY(fm.y + sf.y * vScale);
      K.drawArrow(ctx, toSX(fm.x), toSY(fm.y), sfxEnd, sfyEnd, pal.cardinal, 3, 9);

      if (showSplit) {
        const efxEnd = toSX(fm.x + ef.x * vScale);
        const efyEnd = toSY(fm.y + ef.y * vScale);
        K.drawArrow(ctx, toSX(fm.x), toSY(fm.y), efxEnd, efyEnd, pal.teal, 2.8, 9);
        if (Math.hypot(tf.x, tf.y) > 0.04) {
          K.drawArrow(ctx, efxEnd, efyEnd, sfxEnd, sfyEnd, pal.amber, 2.8, 9);
        }
      }

      /* Centroid dots & P, N labels placed outside the d_PN connector so arrows never overlap them */
      const pSX = toSX(geomP.cx);
      const pSY = toSY(geomP.cy);
      const nSX = toSX(geomN.cx);
      const nSY = toSY(geomN.cy);
      const udx = (nSX - pSX) / (Math.hypot(nSX - pSX, nSY - pSY) || 1);
      const udy = (nSY - pSY) / (Math.hypot(nSX - pSX, nSY - pSY) || 1);

      ctx.fillStyle = pal.inkStrong;
      ctx.beginPath();
      ctx.arc(pSX, pSY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.blue;
      ctx.beginPath();
      ctx.arc(nSX, nSY, 5, 0, Math.PI * 2);
      ctx.fill();

      drawPillLabel(
        ctx,
        'P',
        K.clamp(pSX - udx * 16, 18, w - 18),
        K.clamp(pSY - udy * 16, topPad + 12, h - 14),
        pal.inkStrong,
        pal,
        { font: K.FONTS.sansBold, padX: 4, padY: 1, alpha: 0.84 }
      );
      drawPillLabel(
        ctx,
        'N',
        K.clamp(nSX + udx * 16, 18, w - 18),
        K.clamp(nSY + udy * 16, topPad + 12, h - 14),
        pal.blue,
        pal,
        { font: K.FONTS.sansBold, padX: 4, padY: 1, alpha: 0.84 }
      );

      ui.setReadout([
        { key: 'Angle θ_f', val: K.fmt(thetaDeg, 1) + '°' },
        { key: '|T_f|/|S_f|', val: K.fmt(tfRatio, 2) },
        { key: 'Σ q·S_f', val: K.fmtSci(Math.abs(fluxResidual), 1) },
        { status: thetaDeg < 15 ? 'ok' : 'warn', val: thetaDeg < 15 ? 'Nearly Orthogonal' : 'Needs T_f Correction' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     17 · TVD Stability & Choice: Sweby Limiter Diagram + Live TV Verification
     ======================================================================== */

  EduDeck.registerLab('fvm-tvd', function (mountEl, api) {
    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 300,
      ariaLabel: 'Interactive Sweby TVD limiter diagram with live total variation verification'
    });

    let pal = api.getPalette();
    let limiter = 'vanleer';
    let rQuery = 1.4;

    K.addSegControl(ui.toolbar, {
      options: [
        { value: 'minmod', label: 'Minmod' },
        { value: 'vanleer', label: 'Van Leer' },
        { value: 'mc', label: 'MC' },
        { value: 'superbee', label: 'Superbee' },
        { value: 'unlimited', label: 'Unlimited' }
      ],
      value: limiter,
      onChange: function (v) { limiter = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Slope Ratio r',
      min: -0.5,
      max: 4.0,
      step: 0.1,
      value: rQuery,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { rQuery = v; draw(); }
    });

    function runStepTest(limName) {
      const N = 48;
      const cfl = 0.5;
      let u = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        u[i] = i >= 6 && i <= 20 ? 1.0 : 0.0;
      }
      const tv0 = computeTV(u) + Math.abs(u[0] - u[N - 1]);
      const steps = 22;
      for (let s = 0; s < steps; s++) {
        const next = new Float64Array(N);
        const flux = new Float64Array(N);
        for (let i = 0; i < N; i++) {
          const iL = (i - 1 + N) % N;
          const iR = (i + 1) % N;
          const dUp = u[i] - u[iL];
          const dDn = u[iR] - u[i];
          let corr = 0;
          if (limName === 'unlimited') {
            corr = 0.5 * (1 - cfl) * dDn;
          } else if (Math.abs(dDn) > 1e-12) {
            corr = 0.5 * (1 - cfl) * limiterPsi(limName, dUp / dDn) * dDn;
          }
          flux[i] = u[i] + corr;
        }
        for (let i = 0; i < N; i++) {
          const iL = (i - 1 + N) % N;
          next[i] = u[i] - cfl * (flux[i] - flux[iL]);
        }
        u = next;
      }
      const tvEnd = computeTV(u) + Math.abs(u[0] - u[N - 1]);
      return { u: u, tvRatio: tvEnd / Math.max(tv0, 1e-12) };
    }

    function isInsideTVD(r, psi) {
      if (r <= 0) return Math.abs(psi) < 1e-9;
      return psi >= -1e-9 && psi <= Math.min(2 * r, 2) + 1e-9;
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 300, { minH: 290 });
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      K.clearCanvas(ctx, w, h, pal);

      const splitMode = w >= 470;
      const leftRect = {
        x: 70,
        y: 44,
        w: splitMode ? Math.round((w - 148) * 0.62) : Math.max(80, w - 90),
        h: Math.max(80, h - 98)
      };

      const axes = K.drawAxesFrame(ctx, leftRect, pal, {
        xMin: -0.5,
        xMax: 4.0,
        yMin: -0.2,
        yMax: 2.35,
        title: 'Sweby TVD Limiter Diagram',
        xLabel: 'Slope Ratio r',
        yLabel: 'Limiter ψ(r)',
        yLabelOffset: 54,
        xFormat: function (v) { return K.fmt(v, 1); },
        yFormat: function (v) { return K.fmt(v, 1); }
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(leftRect.x, leftRect.y, leftRect.w, leftRect.h);
      ctx.clip();

      /* Full TVD region: 0 <= psi <= min(2r, 2) */
      ctx.fillStyle = K.withAlpha(pal.teal, 0.09);
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), axes.toY(0));
      ctx.lineTo(axes.toX(1), axes.toY(2));
      ctx.lineTo(axes.toX(4), axes.toY(2));
      ctx.lineTo(axes.toX(4), axes.toY(0));
      ctx.closePath();
      ctx.fill();

      /* Second-order TVD Sweby wedge: min(r, 1) <= psi <= max(min(2r, 1), min(r, 2)) */
      ctx.fillStyle = K.withAlpha(pal.teal, 0.20);
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), axes.toY(0));
      ctx.lineTo(axes.toX(0.5), axes.toY(1));
      ctx.lineTo(axes.toX(1), axes.toY(1));
      ctx.lineTo(axes.toX(2), axes.toY(2));
      ctx.lineTo(axes.toX(4), axes.toY(2));
      ctx.lineTo(axes.toX(4), axes.toY(1));
      ctx.lineTo(axes.toX(1), axes.toY(1));
      ctx.lineTo(axes.toX(0), axes.toY(0));
      ctx.closePath();
      ctx.fill();

      /* Sweby wedge borders */
      ctx.strokeStyle = K.withAlpha(pal.teal, 0.65);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), axes.toY(0));
      ctx.lineTo(axes.toX(1), axes.toY(2));
      ctx.lineTo(axes.toX(4), axes.toY(2));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), axes.toY(0));
      ctx.lineTo(axes.toX(1), axes.toY(1));
      ctx.lineTo(axes.toX(4), axes.toY(1));
      ctx.stroke();
      ctx.setLineDash([]);

      /* Zero axes */
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(axes.toX(0), leftRect.y);
      ctx.lineTo(axes.toX(0), leftRect.y + leftRect.h);
      ctx.moveTo(leftRect.x, axes.toY(0));
      ctx.lineTo(leftRect.x + leftRect.w, axes.toY(0));
      ctx.stroke();

      /* Label inside 2nd-order TVD region positioned clear of every limiter curve */
      const tvdLabelY = limiter === 'vanleer' ? 1.82 : 1.50;
      drawPillLabel(ctx, '2nd-Order TVD', axes.toX(3.88), axes.toY(tvdLabelY), pal.teal, pal, {
        font: K.FONTS.sans,
        align: 'right',
        baseline: 'middle',
        maxW: Math.max(70, axes.toX(3.88) - axes.toX(1.6)),
        padX: 4,
        padY: 1,
        alpha: 0.80
      });

      /* Selected limiter curve */
      const psiAtR = limiterPsi(limiter, rQuery);
      const validAtR = isInsideTVD(rQuery, psiAtR);
      const curveColor = limiter === 'unlimited' ? pal.cardinal : pal.blue;

      ctx.strokeStyle = curveColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let s = 0; s <= 180; s++) {
        const rv = -0.5 + (4.5 * s) / 180;
        const pv = limiterPsi(limiter, rv);
        const px = axes.toX(rv);
        const py = axes.toY(pv);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Live query crosshair (r, psi(r)) */
      const qx = axes.toX(rQuery);
      const qy = axes.toY(psiAtR);
      ctx.strokeStyle = K.withAlpha(pal.ink, 0.35);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(qx, axes.toY(0));
      ctx.lineTo(qx, qy);
      ctx.lineTo(axes.toX(0), qy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = validAtR ? pal.teal : pal.cardinal;
      ctx.beginPath();
      ctx.arc(qx, qy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.surface;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      /* Right panel: Step advection TV check */
      const test = runStepTest(limiter);
      if (splitMode) {
        const rightRect = {
          x: leftRect.x + leftRect.w + 62,
          y: 44,
          w: Math.max(80, w - (leftRect.x + leftRect.w + 80)),
          h: leftRect.h
        };
        const axesStep = K.drawAxesFrame(ctx, rightRect, pal, {
          xMin: 0,
          xMax: 1,
          yMin: -0.25,
          yMax: 1.28,
          title: 'Step Test (TV)',
          xLabel: 'x',
          xFormat: function (v) { return K.fmt(v, 1); },
          yFormat: function (v) { return K.fmt(v, 1); }
        });

        ctx.save();
        ctx.beginPath();
        ctx.rect(rightRect.x, rightRect.y, rightRect.w, rightRect.h);
        ctx.clip();

        ctx.strokeStyle = test.tvRatio > 1.001 ? pal.cardinal : pal.teal;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        const nS = test.u.length;
        for (let i = 0; i < nS; i++) {
          const px = axesStep.toX((i + 0.5) / nS);
          const py = axesStep.toY(test.u[i]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      const tvdOk = test.tvRatio <= 1.001;
      ui.setReadout([
        { key: 'r', val: K.fmt(rQuery, 1) },
        { key: 'ψ(r)', val: K.fmt(psiAtR, 2) },
        { key: 'TVⁿ / TV⁰', val: K.fmt(test.tvRatio, 3) },
        { status: tvdOk && validAtR ? 'ok' : 'bad', val: tvdOk ? 'TVD Stable' : 'TV Grows (Non-TVD)' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (p) { pal = p; draw(); },
      onResize: function () { draw(); }
    };
  });
})();
