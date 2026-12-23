/* ============================================================================
   iterative-petsc-labs.js
   Interactive HTML5 Canvas Numerical Linear Algebra Labs (10 Single-Focus Labs):
     - Part III: Stationary & Krylov Iterative Solvers
         1. stationary-smoothers-lab  (Stationary Splittings on Tridiagonal SPD)
         2. cg-vs-sd-lab              (Conjugate Gradient vs. Steepest Descent)
         3. gmres-arnoldi-lab         (GMRES Arnoldi Basis & Restarts)
         4. minres-indefinite-lab     (MINRES on Symmetric Indefinite Blocks)
         5. bicgstab-short-lab        (BiCGSTAB Short-Recurrence Krylov)
     - Part IV: Preconditioning, Incomplete Factorizations, Multigrid & Schwarz
         6. precond-spectrum-lab      (Left vs. Right Preconditioning & Clustering)
         7. ilu-fill-lab              (Incomplete Factorizations ILU(k) & ICC(k))
         8. multigrid-vcycle-lab      (Two-Level Multigrid V-Cycle / GAMG)
         9. additive-schwarz-lab      (Overlapping Additive Schwarz / ASM)
     - Synthesis: Interactive PETSc Mat + KSP + PC Composer
        10. petsc-composer-lab        (PETSc Solver Composer & Live Diagnostics)

   All curves, residuals, eigenvalues, factorizations, and diagnostics are
   computed live via window.LinAlgKernels in IEEE-754 double precision.
   Strict >= 15px Canvas typography via EduDeck.LabKit.FONTS.
   Full Dark Studio & Light Paper theme parity and responsive Canvas resizing.
   ============================================================================ */
(function () {
  'use strict';

  var EduDeck = window.EduDeck;
  var LK = EduDeck && EduDeck.LabKit;
  var K = window.LinAlgKernels;
  if (!EduDeck || !LK || !K) {
    console.warn('iterative-petsc-labs.js: EduDeck, LabKit, or LinAlgKernels missing.');
    return;
  }

  var F = LK.FONTS;

  /* ==========================================================================
     Shared Formatting, Layout & Drawing Utilities (All Fonts >= 15px)
     ========================================================================== */

  function safeFmt(v, digits) {
    if (!Number.isFinite(v)) return 'N/A';
    return LK.fmt(v, digits === undefined ? 2 : digits);
  }

  function safeSci(v, digits) {
    if (!Number.isFinite(v)) return 'N/A';
    if (Math.abs(v) < 1e-300) return '0.0e+0';
    return LK.fmtSci(v, digits === undefined ? 1 : digits);
  }

  function fmtSolverStatus(res) {
    if (!res) return 'N/A';
    if (res.converged) {
      return res.iterations + (res.iterations === 1 ? ' iter' : ' iters');
    }
    var r = String(res.reason || '');
    if (r === 'diverged') return 'DIVERGED (k=' + res.iterations + ')';
    if (
      r.indexOf('breakdown') >= 0 ||
      r === 'not_spd' ||
      r === 'not_symmetric' ||
      r === 'precond_not_spd' ||
      r === 'ilu_zero_pivot' ||
      r === 'incompatible_operator'
    ) {
      return 'BREAKDOWN (k=' + res.iterations + ')';
    }
    if (r === 'preonly_inexact') {
      return 'INEXACT (' + safeSci(res.finalRelResidual, 1) + ')';
    }
    return 'STALLED (' + safeSci(res.finalRelResidual, 1) + ')';
  }

  function makeZeros(n) {
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = 0;
    return out;
  }

  function measureMaxWidth(ctx, font, labels) {
    ctx.save();
    ctx.font = font;
    var maxW = 0;
    for (var i = 0; i < labels.length; i++) {
      var w = ctx.measureText(String(labels[i])).width;
      if (w > maxW) maxW = w;
    }
    ctx.restore();
    return maxW;
  }

  function fitText(ctx, text, maxW) {
    var s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    while (s.length > 3 && ctx.measureText(s + '...').width > maxW) {
      s = s.slice(0, -1);
    }
    return s + '...';
  }

  function drawFitted(ctx, text, x, y, maxW) {
    if (LK && typeof LK.drawFittedText === 'function') {
      return LK.drawFittedText(ctx, text, x, y, maxW);
    }
    var s = String(text || '');
    if (maxW > 0 && ctx.measureText(s).width > maxW) {
      ctx.fillText(s, x, y, maxW);
    } else {
      ctx.fillText(s, x, y);
    }
  }

  /* Draws a wrapping horizontal legend strip at 15px font; returns total height */
  function drawLegendStrip(ctx, x, y, maxW, items, pal) {
    if (!items || !items.length) return 0;
    ctx.save();
    ctx.font = F.sans;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    var curX = 0;
    var row = 0;
    var rowH = 22;
    var avail = Math.max(120, maxW);

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var swW = it.kind === 'dot' ? 14 : (it.kind === 'box' ? 14 : 20);
      var lblW = ctx.measureText(it.label).width;
      var totalW = swW + 6 + lblW + 16;

      if (curX > 0 && curX + totalW > avail) {
        row += 1;
        curX = 0;
      }

      var lx = x + curX;
      var ly = y + row * rowH + 10;

      if (it.kind === 'dot') {
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.arc(lx + 6, ly, 4.5, 0, Math.PI * 2);
        ctx.fill();
        if (it.hollow) {
          ctx.fillStyle = pal.canvasBg || pal.bg;
          ctx.beginPath();
          ctx.arc(lx + 6, ly, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (it.kind === 'box') {
        ctx.fillStyle = it.color;
        ctx.fillRect(lx + 1, ly - 5, 10, 10);
      } else {
        ctx.save();
        ctx.strokeStyle = it.color;
        ctx.lineWidth = it.lw || 2.4;
        if (it.dash) ctx.setLineDash(it.dash);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 18, ly);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = pal.text;
      ctx.fillText(it.label, lx + swW + 6, ly);
      curX += totalW;
    }

    ctx.restore();
    return (row + 1) * rowH;
  }

  /* Crisp framed status tag inside canvas (>= 15px monoBold, uniform 1px border) */
  function drawCanvasTag(ctx, x, y, text, color, pal, alignRight) {
    ctx.save();
    ctx.font = F.monoBold;
    var tw = ctx.measureText(text).width;
    var padX = 9;
    var boxW = tw + padX * 2;
    var boxH = 26;
    var bx = Math.max(6, alignRight ? x - boxW : x);
    var by = y;

    ctx.fillStyle = LK.withAlpha(pal.canvasBg || pal.bg, 0.94);
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.fillStyle = LK.withAlpha(color, 0.14);
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = LK.withAlpha(color, 0.72);
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + padX, by + boxH * 0.5);
    ctx.restore();
    return { x: bx, y: by, w: boxW, h: boxH };
  }

  /* Computes word-wrapped lines inside maxW at a given >= 15px font */
  function wrapTextLines(ctx, text, maxW, maxLines, font) {
    ctx.save();
    ctx.font = font || F.sans;
    var words = String(text || '').split(/\s+/);
    var line = '';
    var lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? (line + ' ' + words[i]) : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    var count = maxLines ? Math.min(lines.length, maxLines) : lines.length;
    var out = [];
    for (var l = 0; l < count; l++) {
      var row = lines[l];
      if (l === count - 1 && lines.length > count) {
        while (row.length > 3 && ctx.measureText(row + '...').width > maxW) {
          row = row.slice(0, -1);
        }
        row += '...';
      }
      out.push(row);
    }
    ctx.restore();
    return out;
  }

  /* Word-wraps text cleanly inside maxWidth at 15px font without clipping */
  function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines, color, font) {
    var lines = wrapTextLines(ctx, text, maxW, maxLines, font);
    ctx.save();
    ctx.font = font || F.sans;
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (var l = 0; l < lines.length; l++) {
      ctx.fillText(lines[l], x, y + l * lineH);
    }
    ctx.restore();
    return lines.length * lineH;
  }

  /* Clean horizontal comparison bar section with zero text/bar overlap */
  function drawHorizontalBarSection(ctx, rect, title, items, pal) {
    ctx.save();
    ctx.fillStyle = pal.surface;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = pal.borderStrong;
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);

    var padX = 12;
    var padTop = 9;
    var innerW = Math.max(40, rect.w - 2 * padX);

    ctx.font = F.sansBold;
    ctx.fillStyle = pal.inkStrong;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(fitText(ctx, title, innerW), rect.x + padX, rect.y + padTop);

    var bodyY = rect.y + padTop + 24;
    var bodyH = Math.max(36, rect.h - (padTop + 24) - 8);
    var count = Math.max(1, items.length);
    var rowH = bodyH / count;

    var maxVal = 1;
    for (var i = 0; i < items.length; i++) {
      if (Number.isFinite(items[i].value) && items[i].value > maxVal) {
        maxVal = items[i].value;
      }
    }

    for (var r = 0; r < items.length; r++) {
      var it = items[r];
      var ry = bodyY + r * rowH;

      ctx.font = F.monoBold;
      var valStr = String(it.valueText || it.value);
      var valW = ctx.measureText(valStr).width;
      ctx.fillStyle = it.color;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(valStr, rect.x + rect.w - padX, ry);

      ctx.font = F.sans;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      var lblMaxW = Math.max(24, innerW - valW - 10);
      ctx.fillText(fitText(ctx, it.label, lblMaxW), rect.x + padX, ry);

      var barY = ry + 19;
      var barH = Math.max(5, Math.min(12, Math.floor(rowH - 23)));
      var frac = Number.isFinite(it.value) ? LK.clamp(it.value / maxVal, 0, 1) : 0;
      var fillW = it.value > 0 ? Math.max(4, Math.round(innerW * frac)) : 0;

      ctx.fillStyle = pal.surface2 || LK.withAlpha(pal.border, 0.35);
      ctx.fillRect(rect.x + padX, barY, innerW, barH);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(rect.x + padX + 0.5, barY + 0.5, innerW - 1, barH - 1);

      if (fillW > 0) {
        ctx.fillStyle = LK.withAlpha(it.color, 0.88);
        ctx.fillRect(rect.x + padX, barY, fillW, barH);
      }
    }

    ctx.restore();
  }

  /* Responsive stage sizing helper: ensures 1:1 unstretched CSS/canvas pixels */
  function fitStageCanvas(stage, canvas, desktopMinH, stackedMinH, stackThreshold) {
    var threshold = stackThreshold || 540;
    var currW = (stage && stage.clientWidth) || 320;
    var isStacked = currW < threshold;
    var targetMinH = isStacked ? (stackedMinH || 440) : (desktopMinH || 340);
    if (stage && stage.style.minHeight !== targetMinH + 'px') {
      stage.style.minHeight = targetMinH + 'px';
    }
    var fit = LK.fitCanvas(canvas, 220);
    return {
      ctx: fit.ctx,
      w: fit.w,
      h: fit.h,
      isStacked: fit.w < threshold
    };
  }

  /* Clean vertical/horizontal split rectangles with safe gutter */
  function splitRect(w, h, ratio, isStacked, pad) {
    var p = pad !== undefined ? pad : 12;
    var gap = isStacked ? 16 : 18;
    if (isStacked) {
      var availH = Math.max(120, h - 2 * p - gap);
      var h1 = Math.round(availH * ratio);
      var h2 = availH - h1;
      return {
        a: { x: p, y: p, w: Math.max(80, w - 2 * p), h: h1 },
        b: { x: p, y: p + h1 + gap, w: Math.max(80, w - 2 * p), h: h2 }
      };
    }
    var availW = Math.max(120, w - 2 * p - gap);
    var w1 = Math.round(availW * ratio);
    var w2 = availW - w1;
    return {
      a: { x: p, y: p, w: w1, h: Math.max(120, h - 2 * p) },
      b: { x: p + w1 + gap, y: p, w: w2, h: Math.max(120, h - 2 * p) }
    };
  }

  /* Build multi-mode initial error vector in the discrete sine eigenbasis of T_n */
  function buildMixedError(n) {
    var e = new Array(n);
    var highMode = Math.max(8, Math.min(n - 1, Math.round(0.65 * n)));
    for (var i = 0; i < n; i++) {
      var t = (i + 1) / (n + 1);
      e[i] = Math.sin(Math.PI * t) + 0.65 * Math.sin(4 * Math.PI * t) + 0.85 * Math.sin(highMode * Math.PI * t);
    }
    return e;
  }

  /* Compute exact MGS Arnoldi inner-product count across restarts */
  function countArnoldiDots(totalIter, restart) {
    if (totalIter <= 0) return 0;
    var r = Math.max(1, restart);
    var fullCycles = Math.floor(totalIter / r);
    var rem = totalIter % r;
    return fullCycles * ((r * (r + 1)) / 2) + (rem * (rem + 1)) / 2;
  }

  /* Draw subtle vertical restart markers and cycle dots for GMRES(m) */
  function drawGMRESRestartMarkers(ctx, plot, residuals, m, color, pal) {
    if (!residuals || residuals.length <= m || m < 1) return;
    var pxStep = plot.toX(m) - plot.toX(0);
    var strideMult = pxStep < 14 ? Math.ceil(14 / Math.max(1, pxStep)) : 1;
    var maxK = Math.min(residuals.length - 1, Math.floor(plot.xMax));

    ctx.save();
    ctx.beginPath();
    ctx.rect(plot.plotRect.x, plot.plotRect.y, plot.plotRect.w, plot.plotRect.h);
    ctx.clip();

    for (var k = m; k <= maxK; k += m) {
      var cycleIdx = Math.round(k / m);
      var px = plot.toX(k);
      if (cycleIdx % strideMult === 0) {
        ctx.strokeStyle = LK.withAlpha(color, 0.30);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(px, plot.plotRect.y);
        ctx.lineTo(px, plot.plotRect.y + plot.plotRect.h);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      var rv = residuals[k];
      if (Number.isFinite(rv) && rv > 0) {
        var py = plot.toY(rv);
        ctx.fillStyle = pal.canvasBg || pal.bg;
        ctx.beginPath();
        ctx.arc(px, py, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /* ==========================================================================
     LAB 1: stationary-smoothers-lab (Slide 11)
     Stationary Matrix Splittings on Tridiagonal SPD T_n
     ========================================================================== */
  EduDeck.registerLab('stationary-smoothers-lab', function (mountEl, api) {
    var N = 19;
    var MAX_SWEEPS = 40;
    var tMat = K.buildTridiagSPD(N);
    var mgHelper = K.buildTwoLevelMG(N);
    var omegaOpt = K.tridiagSPDOmegaOpt(N);
    var e0 = buildMixedError(N);
    var e0Norm = Math.max(K.norm2(e0), 1e-15);
    var modes0 = mgHelper.residualModes(e0);
    var high0Norm = 0;
    for (var hi0 = 9; hi0 < N; hi0++) {
      high0Norm += modes0.amplitudes[hi0] * modes0.amplitudes[hi0];
    }
    high0Norm = Math.max(Math.sqrt(high0Norm), 1e-15);
    var zeroB = makeZeros(N);

    var state = {
      method: 'jacobi',
      omegaByMethod: {
        jacobi: 0.67,
        gs: 1.00,
        sor: Math.round(omegaOpt * 100) / 100
      },
      sweeps: 5
    };

    var shell = LK.createLabShell(mountEl, {
      stageMinHeight: 385,
      controlsGrid: false,
      ariaLabel: 'Stationary splittings and tridiagonal SPD eigenmode damping studio'
    });
    shell.canvas.style.cursor = 'default';

    LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Stationary splitting method',
      value: state.method,
      options: [
        { value: 'jacobi', label: 'Jacobi' },
        { value: 'gs', label: 'GS', title: 'Gauss-Seidel' },
        { value: 'sor', label: 'SOR' }
      ],
      onChange: function (val) {
        state.method = val;
        var w = state.omegaByMethod[val];
        omegaSlider.setValue(w, true);
        omegaSlider.setDisabled(val === 'gs');
        recompute();
        draw();
      }
    });

    var omegaSlider = LK.addSlider(shell.toolbar, {
      label: '\u03c9',
      min: 0.20,
      max: 1.95,
      step: 0.01,
      value: state.omegaByMethod[state.method],
      width: 145,
      format: function (v) { return safeFmt(v, 2); },
      onInput: function (v) {
        state.omegaByMethod[state.method] = v;
        recompute();
        draw();
      }
    });

    var sweepSlider = LK.addSlider(shell.toolbar, {
      label: 'Sweeps k',
      min: 0,
      max: MAX_SWEEPS,
      step: 1,
      value: state.sweeps,
      width: 140,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) {
        state.sweeps = Math.round(v);
        draw();
      }
    });

    var cache = null;

    function recompute() {
      var w = state.method === 'gs' ? 1.0 : state.omegaByMethod[state.method];
      var sol = K.solveStationary(tMat.csr, zeroB, {
        method: state.method,
        omega: w,
        maxIter: MAX_SWEEPS,
        tol: 1e-15,
        x0: e0,
        snapshotEvery: 1
      });
      var spec = K.tridiagSPDSpectralRadius(N, state.method, w);
      cache = { sol: sol, spec: spec, omega: w };
    }

    function getSnapshotAt(k) {
      var snaps = cache.sol.snapshots;
      var best = snaps[0];
      for (var i = 0; i < snaps.length; i++) {
        if (snaps[i].iter <= k) best = snaps[i];
        else break;
      }
      var divergedEarly = k > best.iter && cache.sol.reason === 'diverged';
      return {
        iter: best.iter,
        vec: best.x,
        relRes: best.relRes,
        divergedEarly: divergedEarly
      };
    }

    function updateReadouts(snap, modesK) {
      var rho = cache.spec.rho;
      var unstable = rho >= 1.0 - 1e-9;
      var errRatio = K.norm2(snap.vec) / e0Norm;
      var highK = 0;
      for (var hi = 9; hi < N; hi++) {
        var amp = modesK.amplitudes[hi];
        if (Number.isFinite(amp)) highK += amp * amp;
      }
      var highRatio = Math.sqrt(highK) / high0Norm;

      var rhoChip = unstable
        ? { status: 'danger', val: '\u03c1(G) = ' + safeFmt(rho, 3) + ' \u2265 1' }
        : { key: '\u03c1(G)', val: safeFmt(rho, 4) };

      shell.setReadout([
        rhoChip,
        {
          key: '\u2016e\u207d\u1d4f\u207e\u2016/\u2016e\u207d\u2070\u207e\u2016',
          val: snap.divergedEarly ? 'DIVERGED' : safeSci(errRatio, 1)
        },
        {
          key: 'High-mode ratio',
          val: snap.divergedEarly ? 'DIVERGED' : safeSci(highRatio, 1)
        }
      ]);
    }

    function drawErrorModesView(ctx, w, h, isStacked, pal, snap, modesK) {
      var headH = 26;
      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      var mainTitle = 'Tridiagonal SPD T_n Error Modes (N = ' + N + ')';
      ctx.fillText(fitText(ctx, mainTitle, w - 28), 14, 10);
      ctx.restore();

      var subH = Math.max(140, h - headH - 6);
      var split = splitRect(w, subH, 0.50, isStacked, 14);
      var leftR = { x: split.a.x, y: split.a.y + headH, w: split.a.w, h: split.a.h };
      var rightR = { x: split.b.x, y: split.b.y + headH, w: split.b.w, h: split.b.h };

      var eK = snap.vec;

      /* --- Panel A: Componentwise Error Vector e^(k) --- */
      ctx.save();
      ctx.font = F.sansBold;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(fitText(ctx, 'Error Vector e⁽ᵏ⁾ (k = ' + snap.iter + ')', leftR.w - 8), leftR.x + 4, leftR.y);

      var legA = drawLegendStrip(ctx, leftR.x + 4, leftR.y + 22, leftR.w - 8, [
        { label: 'Initial e⁽⁰⁾', color: LK.withAlpha(pal.textMuted, 0.72), dash: [5, 4], lw: 1.8 },
        { label: 'Current e⁽ᵏ⁾', color: snap.divergedEarly ? pal.cardinal : pal.teal, lw: 2.5 }
      ], pal);

      var maxAbs = 2.6;
      for (var i = 0; i < N; i++) {
        var av = Math.abs(eK[i]);
        if (Number.isFinite(av) && av > maxAbs) maxAbs = av;
      }
      var yBound = maxAbs <= 2.6 ? 2.6 : Math.min(maxAbs * 1.12, 1e6);
      var yTicksA = [-yBound, 0, yBound];
      var yFmtA = function (v) {
        if (Math.abs(v) < 1e-9) return '0';
        return Math.abs(v) >= 100 ? safeSci(v, 0) : safeFmt(v, 1);
      };
      var yTickW = measureMaxWidth(ctx, F.mono, yTicksA.map(yFmtA));
      var padLA = Math.max(54, Math.ceil(yTickW) + 16);
      var plotA = {
        x: leftR.x + padLA,
        y: leftR.y + 24 + legA + 6,
        w: Math.max(60, leftR.w - padLA - 12),
        h: Math.max(60, leftR.h - (24 + legA + 6) - 52)
      };

      var axA = LK.drawAxesFrame(ctx, plotA, pal, {
        xMin: 0,
        xMax: N + 1,
        yMin: -yBound,
        yMax: yBound,
        xTicks: [1, 5, 10, 15, 19],
        yTicks: yTicksA,
        xFormat: function (v) { return String(Math.round(v)); },
        yFormat: yFmtA,
        xLabel: 'Component Index j'
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotA.x, plotA.y, plotA.w, plotA.h);
      ctx.clip();

      ctx.strokeStyle = LK.withAlpha(pal.axis, 0.65);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotA.x, axA.toY(0));
      ctx.lineTo(plotA.x + plotA.w, axA.toY(0));
      ctx.stroke();

      ctx.strokeStyle = LK.withAlpha(pal.textMuted, 0.58);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(axA.toX(0), axA.toY(0));
      for (var i0 = 0; i0 < N; i0++) {
        ctx.lineTo(axA.toX(i0 + 1), axA.toY(e0[i0]));
      }
      ctx.lineTo(axA.toX(N + 1), axA.toY(0));
      ctx.stroke();
      ctx.setLineDash([]);

      var errColor = snap.divergedEarly ? pal.cardinal : pal.teal;
      ctx.strokeStyle = errColor;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(axA.toX(0), axA.toY(0));
      for (var i1 = 0; i1 < N; i1++) {
        var val = LK.clamp(eK[i1], -yBound * 1.5, yBound * 1.5);
        ctx.lineTo(axA.toX(i1 + 1), axA.toY(val));
      }
      ctx.lineTo(axA.toX(N + 1), axA.toY(0));
      ctx.stroke();

      if (snap.divergedEarly) {
        drawCanvasTag(ctx, plotA.x + plotA.w - 8, plotA.y + 8, 'DIVERGED (ρ ≥ 1)', pal.cardinal, pal, true);
      }
      ctx.restore();
      ctx.restore();

      /* --- Panel B: Sine Eigenmode Amplitudes --- */
      ctx.save();
      ctx.font = F.sansBold;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(fitText(ctx, 'Eigenmode Amplitudes |ê_m⁽ᵏ⁾|', rightR.w - 8), rightR.x + 4, rightR.y);

      var legB = drawLegendStrip(ctx, rightR.x + 4, rightR.y + 22, rightR.w - 8, [
        { label: 'Low (m ≤ 9)', color: pal.blue, kind: 'box' },
        { label: 'High (m ≥ 10)', color: pal.cardinal, kind: 'box' },
        { label: 'k = 0', color: LK.withAlpha(pal.textMuted, 0.45), kind: 'box' }
      ], pal);

      var maxAmp = 0.5;
      for (var m0 = 0; m0 < N; m0++) {
        if (modes0.amplitudes[m0] > maxAmp) maxAmp = modes0.amplitudes[m0];
        if (Number.isFinite(modesK.amplitudes[m0]) && modesK.amplitudes[m0] > maxAmp) {
          maxAmp = modesK.amplitudes[m0];
        }
      }
      var yMaxB = Math.min(Math.ceil(maxAmp * 1.22 * 5) / 5, 1e6);
      if (yMaxB < 1.0) yMaxB = 1.0;
      var yFmtB = function (v) { return v >= 100 ? safeSci(v, 0) : safeFmt(v, 1); };
      var yTickWB = measureMaxWidth(ctx, F.mono, [yFmtB(0), yFmtB(yMaxB)]);
      var padLB = Math.max(52, Math.ceil(yTickWB) + 16);

      var plotB = {
        x: rightR.x + padLB,
        y: rightR.y + 24 + legB + 6,
        w: Math.max(60, rightR.w - padLB - 12),
        h: Math.max(60, rightR.h - (24 + legB + 6) - 52)
      };

      var axB = LK.drawAxesFrame(ctx, plotB, pal, {
        xMin: 0.4,
        xMax: N + 0.6,
        yMin: 0,
        yMax: yMaxB,
        xTicks: [1, 4, 8, 12, 16, 19],
        yTicks: [0, yMaxB * 0.5, yMaxB],
        xFormat: function (v) { return String(Math.round(v)); },
        yFormat: yFmtB,
        xLabel: 'Eigenmode Index m',
        gridX: false
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotB.x, plotB.y, plotB.w, plotB.h);
      ctx.clip();

      var divX = axB.toX(9.5);
      ctx.strokeStyle = LK.withAlpha(pal.amber, 0.72);
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(divX, plotB.y);
      ctx.lineTo(divX, plotB.y + plotB.h);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = F.mono;
      ctx.textBaseline = 'top';
      if (divX - plotB.x > 46) {
        var lwLow = ctx.measureText('Low').width + 6;
        ctx.fillStyle = LK.withAlpha(pal.canvasBg || pal.bg, 0.85);
        ctx.fillRect(divX - 6 - lwLow + 3, plotB.y + 4, lwLow, 18);
        ctx.fillStyle = pal.blue;
        ctx.textAlign = 'right';
        ctx.fillText('Low', divX - 6, plotB.y + 6);
      }
      if (plotB.x + plotB.w - divX > 48) {
        var lwHigh = ctx.measureText('High').width + 6;
        ctx.fillStyle = LK.withAlpha(pal.canvasBg || pal.bg, 0.85);
        ctx.fillRect(divX + 3, plotB.y + 4, lwHigh, 18);
        ctx.fillStyle = pal.cardinal;
        ctx.textAlign = 'left';
        ctx.fillText('High', divX + 6, plotB.y + 6);
      }

      var barW = Math.max(4, (plotB.w / (N + 1)) * 0.68);
      var yBase = axB.toY(0);

      for (var m = 0; m < N; m++) {
        var freq = m + 1;
        var cx = axB.toX(freq);
        var a0 = Math.min(modes0.amplitudes[m], yMaxB);
        var aK = Math.min(Number.isFinite(modesK.amplitudes[m]) ? modesK.amplitudes[m] : yMaxB, yMaxB);
        var isHigh = freq >= 10;

        if (a0 > 1e-4) {
          var y0Top = axB.toY(a0);
          ctx.fillStyle = LK.withAlpha(pal.textMuted, 0.24);
          ctx.fillRect(cx - barW * 0.5, y0Top, barW, Math.max(1, yBase - y0Top));
          ctx.strokeStyle = LK.withAlpha(pal.textMuted, 0.52);
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - barW * 0.5 + 0.5, y0Top + 0.5, Math.max(1, barW - 1), Math.max(1, yBase - y0Top - 1));
        }

        if (aK > 1e-5) {
          var yKTop = axB.toY(aK);
          ctx.fillStyle = isHigh ? pal.cardinal : pal.blue;
          ctx.fillRect(cx - barW * 0.42, yKTop, barW * 0.84, Math.max(1.5, yBase - yKTop));
        }
      }

      ctx.restore();
      ctx.restore();
    }

    function draw() {
      var pal = api.getPalette();
      var fit = fitStageCanvas(shell.stage, shell.canvas, 385, 490, 560);
      if (!fit.ctx) return;
      LK.clearCanvas(fit.ctx, fit.w, fit.h, pal);

      var snap = getSnapshotAt(state.sweeps);
      var modesK = mgHelper.residualModes(snap.vec);
      updateReadouts(snap, modesK);
      drawErrorModesView(fit.ctx, fit.w, fit.h, fit.isStacked, pal, snap, modesK);
    }

    recompute();
    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); }
    };
  });

  /* ==========================================================================
     LAB 2: cg-vs-sd-lab (Slide 12)
     Steepest Descent vs. Conjugate Gradient (2D Energy Contours & N-D Spectrum)
     ========================================================================== */
  EduDeck.registerLab('cg-vs-sd-lab', function (mountEl, api) {
    var THETA = (28 * Math.PI) / 180;
    var COS_T = Math.cos(THETA);
    var SIN_T = Math.sin(THETA);
    var ND_SIZE = 30;

    var state = {
      view: 'contours',
      kappa: 24,
      dist: 'clustered',
      customX0: null
    };

    var shell = LK.createLabShell(mountEl, {
      stageMinHeight: 385,
      controlsGrid: false,
      ariaLabel: 'Steepest Descent versus Conjugate Gradient convergence lab'
    });

    LK.addSegControl(shell.toolbar, {
      ariaLabel: 'CG Lab View',
      value: state.view,
      options: [
        { value: 'contours', label: '2D Contours' },
        { value: 'spectrum', label: 'Clusters' }
      ],
      onChange: function (val) {
        state.view = val;
        distSeg.el.style.display = val === 'spectrum' ? '' : 'none';
        shell.canvas.style.cursor = val === 'contours' ? 'grab' : 'default';
        recompute();
        draw();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: '\u03ba(A)',
      min: 4,
      max: 80,
      step: 2,
      value: state.kappa,
      width: 145,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) {
        state.kappa = Math.round(v);
        recompute();
        draw();
      }
    });

    var distSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Eigenvalue Distribution',
      value: state.dist,
      options: [
        { value: 'uniform', label: 'Uniform' },
        { value: 'clustered', label: '3 Clusters' },
        { value: 'outliers', label: 'Outliers' }
      ],
      onChange: function (val) {
        state.dist = val;
        recompute();
        draw();
      }
    });
    distSeg.el.style.display = 'none';

    var cache = null;
    var map2D = null;

    function build2DMatrix(kappa) {
      var a11 = COS_T * COS_T * kappa + SIN_T * SIN_T;
      var a12 = COS_T * SIN_T * (kappa - 1);
      var a22 = SIN_T * SIN_T * kappa + COS_T * COS_T;
      return [[a11, a12], [a12, a22]];
    }

    function default2DX0(kappa) {
      var u1 = 1.05 / Math.pow(kappa, 0.66);
      var u2 = 1.05;
      return [COS_T * u1 - SIN_T * u2, SIN_T * u1 + COS_T * u2];
    }

    function buildNDEigs(dist, kappa) {
      var eigs = new Array(ND_SIZE);
      var i;
      if (dist === 'uniform') {
        for (i = 0; i < ND_SIZE; i++) {
          eigs[i] = 1 + ((kappa - 1) * i) / (ND_SIZE - 1);
        }
      } else if (dist === 'clustered') {
        var c1 = 1.0;
        var c2 = 1.0 + 0.38 * (kappa - 1);
        var c3 = kappa;
        var spread = Math.max(0.015, 0.008 * (kappa - 1));
        for (i = 0; i < 10; i++) {
          eigs[i] = LK.clamp(c1 + (i / 9) * spread, 1.0, kappa);
        }
        for (i = 0; i < 10; i++) {
          eigs[10 + i] = LK.clamp(c2 + ((i - 4.5) / 4.5) * spread, 1.0, kappa);
        }
        for (i = 0; i < 10; i++) {
          eigs[20 + i] = LK.clamp(c3 - ((9 - i) / 9) * spread, 1.0, kappa);
        }
        eigs[0] = 1.0;
        eigs[ND_SIZE - 1] = kappa;
      } else {
        var topBase = Math.min(2.2, 1.0 + 0.06 * (kappa - 1));
        for (i = 0; i < ND_SIZE - 2; i++) {
          eigs[i] = 1.0 + ((topBase - 1.0) * i) / (ND_SIZE - 3);
        }
        eigs[ND_SIZE - 2] = 1.0 + 0.72 * (kappa - 1);
        eigs[ND_SIZE - 1] = kappa;
      }
      eigs.sort(function (a, b) { return a - b; });
      return eigs;
    }

    function recompute() {
      var kap = state.kappa;
      if (state.view === 'contours') {
        var A2 = build2DMatrix(kap);
        var b2 = [0, 0];
        var x0 = state.customX0 ? state.customX0.slice() : default2DX0(kap);
        var sd = K.solveSteepestDescent(A2, b2, {
          x0: x0,
          maxIter: 140,
          tol: 1e-8,
          recordIterates: true
        });
        var cg = K.solveCG(A2, b2, {
          x0: x0,
          maxIter: 20,
          tol: 1e-12,
          recordIterates: true
        });
        cache = { mode: 'contours', A2: A2, x0: x0, sd: sd, cg: cg, kappa: kap };
      } else {
        var eigs = buildNDEigs(state.dist, kap);
        var sys = K.buildDiagonalSpectrum(eigs, { seed: 20260501 });
        var maxIt = 60;
        var cgN = K.solveCG(sys.csr, sys.b, { maxIter: maxIt, tol: 1e-10, xTrue: sys.xTrue });
        var sdN = K.solveSteepestDescent(sys.csr, sys.b, { maxIter: maxIt, tol: 1e-10, xTrue: sys.xTrue });
        var q = (Math.sqrt(kap) - 1) / (Math.sqrt(kap) + 1);
        var cheb = new Array(maxIt + 1);
        for (var k = 0; k <= maxIt; k++) {
          cheb[k] = 2 * Math.pow(q, k);
        }
        cache = { mode: 'spectrum', eigs: eigs, sys: sys, cg: cgN, sd: sdN, cheb: cheb, kappa: kap };
      }
    }

    function updateReadouts() {
      var chebRate = (Math.sqrt(cache.kappa) - 1) / (Math.sqrt(cache.kappa) + 1);
      shell.setReadout([
        { key: 'CG', val: fmtSolverStatus(cache.cg) },
        { key: 'SD', val: fmtSolverStatus(cache.sd) },
        { key: 'Cheb. factor', val: safeFmt(chebRate, 3) }
      ]);
    }

    function draw2DContours(ctx, w, h, pal) {
      var pad = 12;
      var rect = { x: pad, y: pad, w: w - 2 * pad, h: h - 2 * pad };

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      var contourTitle = rect.w < 370
        ? 'Energy φ(x) = ½ xᵀAx (drag x₀)'
        : 'Quadratic Energy φ(x) = ½ xᵀAx  (drag x₀)';
      drawFitted(ctx, contourTitle, rect.x + 4, rect.y + 2, rect.w - 8);

      var legH = drawLegendStrip(ctx, rect.x + 4, rect.y + 24, rect.w - 8, [
        { label: 'CG (2 steps)', color: pal.teal, lw: 2.8 },
        { label: 'Steepest Descent', color: pal.amber, dash: [6, 4], lw: 2.0 },
        { label: 'x* minimizer', color: pal.cardinal, kind: 'dot' }
      ], pal);

      var plotBox = {
        x: rect.x + 8,
        y: rect.y + 26 + legH + 4,
        w: Math.max(100, rect.w - 16),
        h: Math.max(100, rect.h - (26 + legH + 4) - 8)
      };

      ctx.fillStyle = pal.surface;
      ctx.fillRect(plotBox.x, plotBox.y, plotBox.w, plotBox.h);
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      ctx.strokeRect(plotBox.x + 0.5, plotBox.y + 0.5, plotBox.w - 1, plotBox.h - 1);

      var x0 = cache.x0;
      var maxCoord = Math.max(1.12, Math.abs(x0[0]) * 1.20, Math.abs(x0[1]) * 1.20);
      var cx = plotBox.x + plotBox.w * 0.5;
      var cy = plotBox.y + plotBox.h * 0.5;
      var scale = Math.min(plotBox.w * 0.48, plotBox.h * 0.48) / maxCoord;

      var toX = function (vx) { return cx + vx * scale; };
      var toY = function (vy) { return cy - vy * scale; };
      map2D = {
        box: plotBox,
        fromPx: function (px, py) {
          return [
            LK.clamp((px - cx) / scale, -1.6, 1.6),
            LK.clamp(-(py - cy) / scale, -1.6, 1.6)
          ];
        }
      };

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotBox.x + 1, plotBox.y + 1, plotBox.w - 2, plotBox.h - 2);
      ctx.clip();

      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotBox.x, cy);
      ctx.lineTo(plotBox.x + plotBox.w, cy);
      ctx.moveTo(cx, plotBox.y);
      ctx.lineTo(cx, plotBox.y + plotBox.h);
      ctx.stroke();

      var Ax0 = K.matVec(cache.A2, x0);
      var phi0 = Math.max(0.05, 0.5 * K.dot(x0, Ax0));
      var fracs = [0.02, 0.08, 0.20, 0.42, 0.70, 1.0, 1.40, 1.90];
      var kap = cache.kappa;

      for (var fi = 0; fi < fracs.length; fi++) {
        var lvl = phi0 * fracs[fi];
        var rx = Math.sqrt((2 * lvl) / kap);
        var ry = Math.sqrt(2 * lvl);
        ctx.strokeStyle = fi === 5
          ? LK.withAlpha(pal.blue, 0.48)
          : LK.withAlpha(pal.axis, 0.28);
        ctx.lineWidth = fi === 5 ? 1.5 : 1.0;
        ctx.beginPath();
        for (var s = 0; s <= 96; s++) {
          var ang = (s / 96) * Math.PI * 2;
          var u1 = rx * Math.cos(ang);
          var u2 = ry * Math.sin(ang);
          var wx = COS_T * u1 - SIN_T * u2;
          var wy = SIN_T * u1 + COS_T * u2;
          if (s === 0) ctx.moveTo(toX(wx), toY(wy));
          else ctx.lineTo(toX(wx), toY(wy));
        }
        ctx.closePath();
        ctx.stroke();
      }

      var sdPts = cache.sd.iterates;
      if (sdPts && sdPts.length > 1) {
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([6, 4]);
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        for (var i = 0; i < sdPts.length; i++) {
          var sx = toX(sdPts[i][0]);
          var sy = toY(sdPts[i][1]);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = pal.amber;
        var dotCap = Math.min(sdPts.length, 24);
        for (var d = 1; d < dotCap; d++) {
          ctx.beginPath();
          ctx.arc(toX(sdPts[d][0]), toY(sdPts[d][1]), 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      function drawLabelHalo(txt, lx, ly, color, align, baseline) {
        ctx.save();
        ctx.font = F.monoBold;
        var tw = ctx.measureText(txt).width;
        var th = 16;
        var padX = 4;
        var padY = 2;
        var rx = align === 'right'
          ? (lx - tw - padX)
          : (align === 'center' ? (lx - tw * 0.5 - padX) : (lx - padX));
        var ry = baseline === 'bottom'
          ? (ly - th - padY)
          : (baseline === 'middle' ? (ly - th * 0.5 - padY) : (ly - padY));
        ctx.fillStyle = LK.withAlpha(pal.surface || pal.canvasBg || pal.bg, 0.92);
        ctx.fillRect(rx, ry, tw + padX * 2, th + padY * 2);
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.textBaseline = baseline;
        ctx.fillText(txt, lx, ly);
        ctx.restore();
      }

      var cgPts = cache.cg.iterates;
      if (cgPts && cgPts.length > 1) {
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 3.0;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (var c = 0; c < cgPts.length; c++) {
          var gx = toX(cgPts[c][0]);
          var gy = toY(cgPts[c][1]);
          if (c === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.stroke();

        for (var c2 = 1; c2 < cgPts.length - 1; c2++) {
          var mx = toX(cgPts[c2][0]);
          var my = toY(cgPts[c2][1]);
          ctx.fillStyle = pal.canvasBg || pal.bg;
          ctx.beginPath();
          ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = pal.teal;
          ctx.beginPath();
          ctx.arc(mx, my, 4.0, 0, Math.PI * 2);
          ctx.fill();
          if (c2 === 1) {
            var x1AlignRight = mx > plotBox.x + plotBox.w - 44;
            var x1Below = my < plotBox.y + 30;
            var x1Lx = x1AlignRight ? mx - 9 : mx + 9;
            var x1Ly = x1Below ? my + 7 : my - 6;
            if (Math.abs(x1Lx - (cx + 10)) < 36 && Math.abs(x1Ly - (cy + 7)) < 22) {
              x1Below = !x1Below;
              x1Ly = x1Below ? my + 9 : my - 9;
            }
            drawLabelHalo(
              'x\u2081',
              x1Lx,
              x1Ly,
              pal.teal,
              x1AlignRight ? 'right' : 'left',
              x1Below ? 'top' : 'bottom'
            );
          }
        }
      }

      var p0x = toX(x0[0]);
      var p0y = toY(x0[1]);
      ctx.fillStyle = pal.canvasBg || pal.bg;
      ctx.beginPath();
      ctx.arc(p0x, p0y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p0x, p0y, 6.2, 0, Math.PI * 2);
      ctx.stroke();

      /* Offset x0 label strictly outward along gradient +Ax0 away from contour rings */
      var gLen = Math.hypot(Ax0[0], Ax0[1]) || 1;
      var outDx = Ax0[0] / gLen;
      var outDy = -Ax0[1] / gLen;
      var x0Lx = LK.clamp(p0x + outDx * 22, plotBox.x + 20, plotBox.x + plotBox.w - 20);
      var x0Ly = LK.clamp(p0y + outDy * 22, plotBox.y + 15, plotBox.y + plotBox.h - 15);
      drawLabelHalo('x\u2080', x0Lx, x0Ly, pal.inkStrong, 'center', 'middle');

      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
      ctx.fill();
      drawLabelHalo('x*', cx + 10, cy + 7, pal.cardinal, 'left', 'top');

      ctx.restore();
      ctx.restore();
    }

    function drawNDSpectrum(ctx, w, h, isStacked, pal) {
      var split = splitRect(w, h, isStacked ? 0.34 : 0.35, isStacked, 12);
      var leftR = split.a;
      var rightR = split.b;

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawFitted(ctx, 'Eigenvalues λ_i (n = ' + ND_SIZE + ')', leftR.x + 4, leftR.y + 2, leftR.w - 8);

      var stripBox = {
        x: leftR.x + 10,
        y: leftR.y + 34,
        w: Math.max(80, leftR.w - 20),
        h: Math.max(66, leftR.h - 44)
      };

      ctx.fillStyle = pal.surface;
      ctx.fillRect(stripBox.x, stripBox.y, stripBox.w, stripBox.h);
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      ctx.strokeRect(stripBox.x + 0.5, stripBox.y + 0.5, stripBox.w - 1, stripBox.h - 1);

      var padX = 18;
      var lineX0 = stripBox.x + padX;
      var lineX1 = stripBox.x + stripBox.w - padX;
      var lineW = Math.max(40, lineX1 - lineX0);
      var axisY = stripBox.y + stripBox.h * 0.54;
      var kap = cache.kappa;
      var maxLam = Math.max(kap, 2);

      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lineX0, axisY);
      ctx.lineTo(lineX1, axisY);
      ctx.stroke();

      var tickH = Math.min(24, stripBox.h * 0.24);
      var eigs = cache.eigs;
      for (var i = 0; i < eigs.length; i++) {
        var frac = (eigs[i] - 0) / maxLam;
        var px = lineX0 + frac * lineW;
        ctx.strokeStyle = LK.withAlpha(pal.teal, 0.85);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(px, axisY - tickH);
        ctx.lineTo(px, axisY + tickH * 0.5);
        ctx.stroke();

        ctx.fillStyle = pal.teal;
        ctx.beginPath();
        ctx.arc(px, axisY - tickH, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = F.mono;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText('\u03bb\u2081=1', lineX0, axisY + tickH * 0.5 + 8);
      ctx.textAlign = 'right';
      ctx.fillText('\u03bb_n=' + kap, lineX1, axisY + tickH * 0.5 + 8);

      var distCaption = state.dist === 'uniform'
        ? 'Uniformly spread'
        : (state.dist === 'clustered' ? '3 tight clusters' : 'Cluster + 2 outliers');
      ctx.font = F.sans;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawFitted(ctx, distCaption, stripBox.x + 12, stripBox.y + 10, stripBox.w - 24);
      ctx.restore();

      var series = [
        { label: 'CG (actual)', values: cache.cg.residuals, color: pal.teal, lw: 2.7 },
        { label: 'Steepest Descent', values: cache.sd.residuals, color: pal.amber, lw: 2.2 },
        { label: 'Chebyshev bound', values: cache.cheb, color: pal.blue, dash: [6, 4], lw: 2.0 }
      ];

      LK.drawLogPlot(ctx, rightR, series, pal, {
        title: 'Relative Residual ‖r_k‖₂ / ‖b‖₂',
        xLabel: 'Iteration k',
        tol: 1e-10,
        tolLabel: 'tol = 1e-10',
        legendPos: 'top',
        xMin: 0,
        xMax: 60,
        yMaxExp: 1,
        yMinExp: -11
      });
    }

    var dragging = false;
    function updateX0FromEvent(ev) {
      if (state.view !== 'contours' || !map2D) return;
      var bounds = shell.canvas.getBoundingClientRect();
      var px = ev.clientX - bounds.left;
      var py = ev.clientY - bounds.top;
      if (px < map2D.box.x || px > map2D.box.x + map2D.box.w || py < map2D.box.y || py > map2D.box.y + map2D.box.h) {
        return;
      }
      var pt = map2D.fromPx(px, py);
      if (Math.hypot(pt[0], pt[1]) < 0.08) return;
      state.customX0 = pt;
      recompute();
      draw();
    }

    shell.canvas.addEventListener('pointerdown', function (ev) {
      if (state.view !== 'contours') return;
      dragging = true;
      if (shell.canvas.setPointerCapture) {
        try { shell.canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      }
      updateX0FromEvent(ev);
    });
    shell.canvas.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      updateX0FromEvent(ev);
    });
    shell.canvas.addEventListener('pointerup', function () { dragging = false; });
    shell.canvas.addEventListener('pointercancel', function () { dragging = false; });
    shell.canvas.addEventListener('dblclick', function () {
      if (state.view !== 'contours') return;
      state.customX0 = null;
      recompute();
      draw();
    });

    function draw() {
      var pal = api.getPalette();
      var fit = fitStageCanvas(shell.stage, shell.canvas, 385, 480, 560);
      if (!fit.ctx) return;
      LK.clearCanvas(fit.ctx, fit.w, fit.h, pal);
      updateReadouts();

      if (state.view === 'contours') {
        draw2DContours(fit.ctx, fit.w, fit.h, pal);
      } else {
        drawNDSpectrum(fit.ctx, fit.w, fit.h, fit.isStacked, pal);
      }
    }

    recompute();
    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); }
    };
  });

  /* ==========================================================================
     LAB 3: gmres-arnoldi-lab (Slide 13)
     Dedicated Single-Focus GMRES: Arnoldi Basis & Restart m Tradeoff
     ========================================================================== */
  EduDeck.registerLab('gmres-arnoldi-lab', function (mountEl, api) {
    var DIM_K = 9;
    var MAX_ITER = 80;
    var TOL = 1e-8;

    var state = {
      skew: 1.25,
      restart: 8,
      view: 'convergence'
    };

    var shell = LK.createLabShell(mountEl, {
      stageMinHeight: 385,
      controlsGrid: false,
      ariaLabel: 'GMRES Arnoldi basis and restart tradeoff lab'
    });
    shell.canvas.style.cursor = 'default';

    LK.addSegControl(shell.toolbar, {
      ariaLabel: 'GMRES visualization view',
      value: state.view,
      options: [
        { value: 'convergence', label: 'Convergence' },
        { value: 'cost', label: 'Basis Cost' }
      ],
      onChange: function (val) {
        state.view = val;
        draw();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Skew \u03b3',
      min: 0.0,
      max: 3.0,
      step: 0.25,
      value: state.skew,
      width: 145,
      format: function (v) { return safeFmt(v, 2); },
      onInput: function (v) {
        state.skew = Number(v);
        recompute();
        draw();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Restart m',
      min: 4,
      max: 40,
      step: 1,
      value: state.restart,
      width: 145,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) {
        state.restart = Math.round(v);
        recompute();
        draw();
      }
    });

    var cache = null;

    function recompute() {
      var sys = K.buildNonsymBanded2D(DIM_K, DIM_K, state.skew, { scheme: 'skew' });
      var m = state.restart;
      var m2 = Math.min(sys.n, m * 2);

      var gmresFull = K.solveGMRES(sys.csr, sys.b, {
        restart: sys.n,
        maxIter: MAX_ITER,
        tol: TOL
      });
      var gmresM = K.solveGMRES(sys.csr, sys.b, {
        restart: m,
        maxIter: MAX_ITER,
        tol: TOL
      });
      var gmres2M = K.solveGMRES(sys.csr, sys.b, {
        restart: m2,
        maxIter: MAX_ITER,
        tol: TOL
      });

      cache = {
        sys: sys,
        m: m,
        m2: m2,
        gmresFull: gmresFull,
        gmresM: gmresM,
        gmres2M: gmres2M,
        dotsFull: countArnoldiDots(gmresFull.iterations, sys.n),
        dotsM: countArnoldiDots(gmresM.iterations, m),
        dots2M: countArnoldiDots(gmres2M.iterations, m2)
      };
    }

    function updateReadouts() {
      var f = cache.gmresFull;
      var r = cache.gmresM;
      shell.setReadout([
        { key: 'Full GMRES', val: fmtSolverStatus(f) },
        { key: 'GMRES(' + cache.m + ')', val: fmtSolverStatus(r) },
        { key: 'Basis vecs', val: r.basisVectors + ' (full ' + f.basisVectors + ')' }
      ]);
    }

    function buildSeries(pal) {
      return [
        { label: 'Full GMRES', values: cache.gmresFull.residuals, color: pal.teal, lw: 2.8 },
        { label: 'GMRES(' + cache.m + ')', values: cache.gmresM.residuals, color: pal.amber, lw: 2.4 },
        { label: 'GMRES(' + cache.m2 + ')', values: cache.gmres2M.residuals, color: pal.blue, dash: [6, 4], lw: 2.2 }
      ];
    }

    function draw() {
      var pal = api.getPalette();
      var stackedH = state.view === 'cost' ? 660 : 420;
      var fit = fitStageCanvas(shell.stage, shell.canvas, 385, stackedH, 560);
      if (!fit.ctx) return;
      LK.clearCanvas(fit.ctx, fit.w, fit.h, pal);
      updateReadouts();

      var series = buildSeries(pal);
      var maxLen = Math.max(
        16,
        cache.gmresFull.residuals.length,
        cache.gmresM.residuals.length,
        cache.gmres2M.residuals.length
      );
      var xMax = Math.min(MAX_ITER, maxLen);

      if (state.view === 'convergence') {
        var rect = { x: 10, y: 10, w: fit.w - 20, h: fit.h - 20 };
        var plot = LK.drawLogPlot(fit.ctx, rect, series, pal, {
          title: 'True Residual ‖b - Ax_k‖₂ / ‖b‖₂  (A = A_sym + γS)',
          xLabel: 'Iteration k  (vertical ticks = restart m)',
          tol: TOL,
          tolLabel: 'tol = 1e-8',
          tolLabelAlign: 'left',
          legendPos: 'top',
          xMin: 0,
          xMax: xMax,
          yMaxExp: 1,
          yMinExp: -9
        });

        drawGMRESRestartMarkers(fit.ctx, plot, cache.gmresM.residuals, cache.m, pal.amber, pal);

        if (!cache.gmresM.converged) {
          var mRes = cache.gmresM.residuals;
          var mLast = mRes && mRes.length ? mRes[mRes.length - 1] : 1;
          var mLastY = Number.isFinite(mLast) && mLast > 0 ? plot.toY(mLast) : plot.plotRect.y + 8;
          var tagY = mLastY < plot.plotRect.y + 42
            ? Math.min(plot.plotRect.y + plot.plotRect.h - 36, Math.max(plot.plotRect.y + 8, mLastY + 12))
            : plot.plotRect.y + 8;
          drawCanvasTag(
            fit.ctx,
            plot.plotRect.x + plot.plotRect.w - 8,
            tagY,
            'GMRES(' + cache.m + ') STALLED',
            pal.amber,
            pal,
            true
          );
        }
      } else {
        var split = splitRect(fit.w, fit.h, fit.isStacked ? 0.44 : 0.55, fit.isStacked, 12);

        var plotL = LK.drawLogPlot(fit.ctx, split.a, series, pal, {
          title: 'GMRES(m) Convergence',
          xLabel: 'Iteration k',
          tol: TOL,
          tolLabel: '1e-8',
          legendPos: 'top',
          xMin: 0,
          xMax: xMax,
          yMaxExp: 1,
          yMinExp: -9
        });
        drawGMRESRestartMarkers(fit.ctx, plotL, cache.gmresM.residuals, cache.m, pal.amber, pal);

        /* Right panel: Two stacked horizontal bar cards for Basis RAM & MGS Inner Products */
        var rBox = split.b;
        var gapY = 12;
        var topH = Math.floor((rBox.h - gapY) * 0.5);
        var botH = rBox.h - gapY - topH;

        drawHorizontalBarSection(
          fit.ctx,
          { x: rBox.x, y: rBox.y, w: rBox.w, h: topH },
          'Stored Arnoldi Basis Vectors  O(mn)',
          [
            {
              label: 'Full GMRES',
              value: cache.gmresFull.basisVectors,
              valueText: cache.gmresFull.basisVectors + ' vecs',
              color: pal.teal
            },
            {
              label: 'GMRES(' + cache.m2 + ')',
              value: cache.gmres2M.basisVectors,
              valueText: cache.gmres2M.basisVectors + ' vecs',
              color: pal.blue
            },
            {
              label: 'GMRES(' + cache.m + ')',
              value: cache.gmresM.basisVectors,
              valueText: cache.gmresM.basisVectors + ' vecs',
              color: pal.amber
            }
          ],
          pal
        );

        drawHorizontalBarSection(
          fit.ctx,
          { x: rBox.x, y: rBox.y + topH + gapY, w: rBox.w, h: botH },
          'MGS Inner Products  O(m²n)  (iters)',
          [
            {
              label: 'Full GMRES',
              value: cache.dotsFull,
              valueText: cache.dotsFull + ' (' + cache.gmresFull.iterations + ' it)',
              color: pal.teal
            },
            {
              label: 'GMRES(' + cache.m2 + ')',
              value: cache.dots2M,
              valueText: cache.dots2M + ' (' + cache.gmres2M.iterations + ' it)',
              color: pal.blue
            },
            {
              label: 'GMRES(' + cache.m + ')',
              value: cache.dotsM,
              valueText: cache.dotsM + ' (' + cache.gmresM.iterations + ' it)',
              color: pal.amber
            }
          ],
          pal
        );
      }
    }

    recompute();
    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); }
    };
  });

  /* ==========================================================================
     LAB 4: minres-indefinite-lab (Slide 14)
     Dedicated Single-Focus MINRES for Symmetric Indefinite Block Matrices
     ========================================================================== */
  EduDeck.registerLab('minres-indefinite-lab', function (mountEl, api) {
    var NA = 24;
    var NB = 12;
    var MAX_ITER = 60;
    var TOL = 1e-8;

    var state = {
      shift: 0.0,
      view: 'spectrum'
    };

    var shell = LK.createLabShell(mountEl, {
      stageMinHeight: 385,
      controlsGrid: false,
      ariaLabel: 'MINRES symmetric indefinite spectrum and residual convergence lab'
    });
    shell.canvas.style.cursor = 'default';

    LK.addSegControl(shell.toolbar, {
      ariaLabel: 'MINRES display mode',
      value: state.view,
      options: [
        { value: 'spectrum', label: 'Spectrum + Res.' },
        { value: 'breakdown', label: 'CG Breakdown' }
      ],
      onChange: function (val) {
        state.view = val;
        draw();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Block Shift \u03c3',
      min: 0.0,
      max: 2.0,
      step: 0.1,
      value: state.shift,
      width: 165,
      format: function (v) { return safeFmt(v, 1); },
      onInput: function (v) {
        state.shift = Number(v);
        recompute();
        draw();
      }
    });

    var cache = null;

    function recompute() {
      var sys = K.buildSymIndefiniteBlock(NA, NB, state.shift);
      var eigs = sys.eigenvalues || K.computeEigenvaluesSmall(sys.A || sys.csr);

      var nPos = 0;
      var nZero = 0;
      var nNeg = 0;
      var minRe = Infinity;
      var maxRe = -Infinity;
      var maxNeg = -Infinity;
      var minPos = Infinity;

      for (var i = 0; i < eigs.length; i++) {
        var r = eigs[i].re;
        if (r < minRe) minRe = r;
        if (r > maxRe) maxRe = r;
        if (r > 1e-10) {
          nPos++;
          if (r < minPos) minPos = r;
        } else if (r < -1e-10) {
          nNeg++;
          if (r > maxNeg) maxNeg = r;
        } else {
          nZero++;
        }
      }

      var minres = K.solveMINRES(sys.csr, sys.b, { maxIter: MAX_ITER, tol: TOL });
      var gmres = K.solveGMRES(sys.csr, sys.b, { restart: sys.n, maxIter: MAX_ITER, tol: TOL });
      var cg = K.solveCG(sys.csr, sys.b, { maxIter: MAX_ITER, tol: TOL });

      cache = {
        sys: sys,
        eigs: eigs,
        inertia: { pos: nPos, zero: nZero, neg: nNeg },
        minRe: minRe,
        maxRe: maxRe,
        maxNeg: maxNeg,
        minPos: minPos,
        minres: minres,
        gmres: gmres,
        cg: cg
      };
    }

    function updateReadouts() {
      var cgChip = cache.cg.converged
        ? { key: 'CG', val: fmtSolverStatus(cache.cg) }
        : { status: 'danger', val: 'CG: BREAKDOWN (k=' + cache.cg.iterations + ')' };

      shell.setReadout([
        { key: 'MINRES', val: fmtSolverStatus(cache.minres) },
        cgChip,
        { key: '\u03bb_min / \u03bb_max', val: safeFmt(cache.minRe, 2) + ' / ' + safeFmt(cache.maxRe, 2) }
      ]);
    }

    function drawIndefiniteBlockDiagram(ctx, rect, pal) {
      var inr = cache.inertia;
      var hasShift = state.shift > 1e-9;

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        fitText(ctx, '2\u00d72 Indefinite Block A', rect.w - 8),
        rect.x + 4,
        rect.y + 2
      );

      var box = {
        x: rect.x + 4,
        y: rect.y + 28,
        w: Math.max(120, rect.w - 8),
        h: Math.max(96, rect.h - 30)
      };

      ctx.fillStyle = pal.surface;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);

      /* Bottom inertia summary footer strip */
      var footH = 30;
      var footY = box.y + box.h - footH;
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(box.x + 10, footY);
      ctx.lineTo(box.x + box.w - 10, footY);
      ctx.stroke();

      var inertiaTxt = 'Inertia: (' + inr.pos + ', ' + inr.zero + ', ' + inr.neg + ')';
      var nTxt = 'n=' + cache.sys.n;
      ctx.font = F.mono;
      var nW = ctx.measureText(nTxt).width;
      ctx.font = F.monoBold;
      var inrW = ctx.measureText(inertiaTxt).width;
      var footInnerW = box.w - 24;
      var showN = inrW + nW + 12 <= footInnerW;

      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        fitText(ctx, inertiaTxt, showN ? footInnerW - nW - 10 : footInnerW),
        box.x + 12,
        footY + footH * 0.5
      );
      if (showN) {
        ctx.font = F.mono;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.fillText(nTxt, box.x + box.w - 12, footY + footH * 0.5);
      }

      /* Upper body: proportional 2x2 block matrix [ K B^T ; B 0/-sigma I ] + block key */
      var bodyY = box.y + 8;
      var bodyH = Math.max(54, footY - bodyY - 8);
      var matSide = Math.min(bodyH - 4, Math.floor((box.w - 24) * 0.44), 124);
      matSide = Math.max(62, matSide);
      var matX = box.x + 18;
      var matY = Math.round(bodyY + (bodyH - matSide) * 0.5);
      var kW = Math.round(matSide * (NA / (NA + NB)));
      var bW = matSide - kW;

      var blocks = [
        { x: matX, y: matY, w: kW, h: kW, label: 'K', color: pal.teal, alpha: 0.22 },
        { x: matX + kW, y: matY, w: bW, h: kW, label: 'B\u1d40', color: pal.blue, alpha: 0.18 },
        { x: matX, y: matY + kW, w: kW, h: bW, label: 'B', color: pal.blue, alpha: 0.18 },
        {
          x: matX + kW,
          y: matY + kW,
          w: bW,
          h: bW,
          label: hasShift ? '-\u03c3I' : '0',
          color: pal.cardinal,
          alpha: 0.16
        }
      ];

      for (var bi = 0; bi < blocks.length; bi++) {
        var blk = blocks[bi];
        ctx.fillStyle = LK.withAlpha(blk.color, blk.alpha);
        ctx.fillRect(blk.x, blk.y, blk.w, blk.h);
        ctx.strokeStyle = LK.withAlpha(blk.color, 0.78);
        ctx.lineWidth = 1.2;
        ctx.strokeRect(blk.x + 0.5, blk.y + 0.5, blk.w - 1, blk.h - 1);

        ctx.font = F.monoBold;
        var bLbl = blk.label;
        if (bLbl === '-\u03c3I' && ctx.measureText(bLbl).width > blk.w - 4) {
          bLbl = '-\u03c3';
        }
        ctx.fillStyle = blk.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bLbl, blk.x + blk.w * 0.5, blk.y + blk.h * 0.5 + 0.5);
      }

      /* Crisp matrix brackets [ ] */
      var brGap = 5;
      var brHook = 5;
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(matX - brGap + brHook, matY);
      ctx.lineTo(matX - brGap, matY);
      ctx.lineTo(matX - brGap, matY + matSide);
      ctx.lineTo(matX - brGap + brHook, matY + matSide);
      ctx.moveTo(matX + matSide + brGap - brHook, matY);
      ctx.lineTo(matX + matSide + brGap, matY);
      ctx.lineTo(matX + matSide + brGap, matY + matSide);
      ctx.lineTo(matX + matSide + brGap - brHook, matY + matSide);
      ctx.stroke();

      /* Right side block dimension legend */
      var legX = matX + matSide + 18;
      var legW = Math.max(48, box.x + box.w - legX - 10);
      var keyRows = [
        { color: pal.teal, text: NA + '\u00d7' + NA + ' SPD K' },
        { color: pal.blue, text: NB + '\u00d7' + NA + ' B' },
        { color: pal.cardinal, text: NB + '\u00d7' + NB + (hasShift ? ' -\u03c3I' : ' Zero') }
      ];
      var rowSpan = Math.min(matSide, 84);
      var rowStep = rowSpan / keyRows.length;
      var rowStartY = matY + (matSide - rowSpan) * 0.5 + rowStep * 0.5;

      for (var ki = 0; ki < keyRows.length; ki++) {
        var ry = rowStartY + ki * rowStep;
        var kr = keyRows[ki];
        ctx.fillStyle = kr.color;
        ctx.fillRect(legX, ry - 5, 9, 9);
        ctx.font = F.mono;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(fitText(ctx, kr.text, legW - 15), legX + 15, ry);
      }

      ctx.restore();
    }

    function drawIndefiniteSpectrum(ctx, rect, pal, compact) {
      var inr = cache.inertia;
      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      var specTitle = compact
        ? ('Symmetric Indefinite \u039b(A) (n=' + cache.sys.n + ')')
        : 'Symmetric Indefinite \u039b(A)';
      ctx.fillText(
        fitText(ctx, specTitle, rect.w - 8),
        rect.x + 4,
        rect.y + 2
      );

      var box = {
        x: rect.x + 4,
        y: rect.y + 28,
        w: Math.max(80, rect.w - 8),
        h: Math.max(96, rect.h - 30)
      };

      ctx.fillStyle = pal.surface;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);

      /* Inertia line only in compact/breakdown mode (spectrum mode shows it in Block Matrix card) */
      var topOffset = 8;
      if (compact) {
        ctx.font = F.monoBold;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        var inertiaTxt = 'Inertia: (' + inr.pos + ', ' + inr.zero + ', ' + inr.neg + ')';
        ctx.fillText(fitText(ctx, inertiaTxt, box.w - 20), box.x + 12, box.y + 10);
        topOffset = 32;
      }

      var padX = 16;
      var lineX0 = box.x + padX;
      var lineX1 = box.x + box.w - padX;
      var lineW = Math.max(40, lineX1 - lineX0);

      var xLo = Math.min(-1.0, cache.minRe * 1.15);
      var xHi = Math.max(1.0, cache.maxRe * 1.15);
      var toX = function (v) { return lineX0 + ((v - xLo) / (xHi - xLo)) * lineW; };

      var tickH = compact
        ? Math.min(22, Math.max(14, box.h * 0.14))
        : Math.min(26, Math.max(16, box.h * 0.13));
      var axisY = compact
        ? (box.y + Math.max(topOffset + tickH + 22, box.h * 0.58))
        : (box.y + topOffset + 20 + tickH);

      /* Subtle negative and positive half-axis shading */
      var zeroX = toX(0);
      ctx.fillStyle = LK.withAlpha(pal.cardinal, 0.08);
      ctx.fillRect(lineX0, axisY - tickH - 4, Math.max(0, zeroX - lineX0), tickH * 1.5 + 4);
      ctx.fillStyle = LK.withAlpha(pal.teal, 0.08);
      ctx.fillRect(zeroX, axisY - tickH - 4, Math.max(0, lineX1 - zeroX), tickH * 1.5 + 4);

      /* Real axis */
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lineX0, axisY);
      ctx.lineTo(lineX1, axisY);
      ctx.stroke();

      /* Clear dashed zero reference line with label above */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(zeroX, axisY - tickH - 8);
      ctx.lineTo(zeroX, axisY + tickH * 0.55);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = F.monoBold;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('0', zeroX, axisY - tickH - 10);

      /* Eigenvalue ticks & dots: negative in cardinal, positive in teal */
      var eigs = cache.eigs;
      for (var i = 0; i < eigs.length; i++) {
        var lam = eigs[i].re;
        var px = toX(lam);
        var col = lam < 0 ? pal.cardinal : pal.teal;
        ctx.strokeStyle = LK.withAlpha(col, 0.85);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(px, axisY - tickH);
        ctx.lineTo(px, axisY + tickH * 0.45);
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, axisY - tickH, 3.1, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Endpoint labels safely below axis (adaptive width prevents collision) */
      var lblY = axisY + tickH * 0.50 + 5;
      var compactEnd = lineW < 225;
      ctx.font = F.mono;
      ctx.textBaseline = 'top';
      ctx.fillStyle = pal.cardinal;
      ctx.textAlign = 'left';
      ctx.fillText((compactEnd ? 'min ' : '\u03bb_min=') + safeFmt(cache.minRe, 2), lineX0, lblY);

      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'right';
      ctx.fillText((compactEnd ? 'max ' : '\u03bb_max=') + safeFmt(cache.maxRe, 2), lineX1, lblY);

      /* Lower diagnostic band with interval summary & memory comparison */
      var footY = lblY + 23;
      if (!compact && footY + 40 < box.y + box.h) {
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(box.x + 12, footY - 3);
        ctx.lineTo(box.x + box.w - 12, footY - 3);
        ctx.stroke();

        var availFootH = box.y + box.h - footY - 6;
        var stepLine = Math.min(24, Math.max(20, Math.floor(availFootH / 3)));

        ctx.font = F.mono;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = pal.cardinal;
        ctx.fillText(
          fitText(ctx, '\u03bb < 0: [' + safeFmt(cache.minRe, 2) + ', ' + safeFmt(cache.maxNeg, 2) + ']', box.w - 24),
          box.x + 12,
          footY + 4
        );
        ctx.fillStyle = pal.teal;
        ctx.fillText(
          fitText(ctx, '\u03bb > 0: [' + safeFmt(cache.minPos, 2) + ', ' + safeFmt(cache.maxRe, 2) + ']', box.w - 24),
          box.x + 12,
          footY + 4 + stepLine
        );

        if (footY + 4 + stepLine * 2 + 16 <= box.y + box.h) {
          ctx.font = F.sans;
          ctx.fillStyle = pal.textMuted;
          ctx.fillText(
            fitText(ctx, 'MINRES: 5 vecs vs GMRES: ' + cache.gmres.basisVectors + ' vecs', box.w - 24),
            box.x + 12,
            footY + 4 + stepLine * 2
          );
        }
      }

      ctx.restore();
    }

    function drawBreakdownCard(ctx, rect, pal) {
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(rect.x + 4, rect.y, rect.w - 8, rect.h);
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      ctx.strokeRect(rect.x + 4.5, rect.y + 0.5, rect.w - 9, rect.h - 1);

      var padX = 14;
      var innerW = Math.max(60, rect.w - 8 - 2 * padX);
      var x0 = rect.x + 4 + padX;
      var y0 = rect.y + 10;

      ctx.font = F.monoBold;
      ctx.fillStyle = pal.cardinal;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(fitText(ctx, 'CG vs. MINRES on Indefinite A', innerW), x0, y0);

      var rows = [
        {
          color: pal.cardinal,
          text: 'CG: ' + (cache.cg.converged ? fmtSolverStatus(cache.cg) : 'BREAKDOWN (pᵀAp ≤ 0 at k=' + cache.cg.iterations + ')')
        },
        {
          color: pal.teal,
          text: 'MINRES: ' + fmtSolverStatus(cache.minres) + ' · O(1) 5 vecs'
        },
        {
          color: pal.blue,
          text: 'Full GMRES: ' + fmtSolverStatus(cache.gmres) + ' · O(k) ' + cache.gmres.basisVectors + ' vecs'
        }
      ];

      var curY = y0 + 24;
      var stepY = Math.max(22, Math.floor((rect.h - 38) / rows.length));
      for (var i = 0; i < rows.length; i++) {
        if (curY + 18 > rect.y + rect.h - 4) break;
        ctx.font = F.sans;
        ctx.fillStyle = rows[i].color;
        ctx.fillText(fitText(ctx, rows[i].text, innerW), x0, curY);
        curY += stepY;
      }
      ctx.restore();
    }

    function draw() {
      var pal = api.getPalette();
      var fit = fitStageCanvas(shell.stage, shell.canvas, 385, 640, 560);
      if (!fit.ctx) return;
      LK.clearCanvas(fit.ctx, fit.w, fit.h, pal);
      updateReadouts();

      var split = splitRect(fit.w, fit.h, fit.isStacked ? 0.50 : 0.43, fit.isStacked, 12);
      var gap = 10;

      if (state.view === 'spectrum') {
        var topBlockH = Math.round((split.a.h - gap) * 0.47);
        var botSpecH = split.a.h - gap - topBlockH;
        drawIndefiniteBlockDiagram(fit.ctx, { x: split.a.x, y: split.a.y, w: split.a.w, h: topBlockH }, pal);
        drawIndefiniteSpectrum(fit.ctx, { x: split.a.x, y: split.a.y + topBlockH + gap, w: split.a.w, h: botSpecH }, pal, false);
      } else {
        var topH = Math.round((split.a.h - gap) * 0.56);
        var botH = split.a.h - gap - topH;
        drawIndefiniteSpectrum(fit.ctx, { x: split.a.x, y: split.a.y, w: split.a.w, h: topH }, pal, true);
        drawBreakdownCard(fit.ctx, { x: split.a.x, y: split.a.y + topH + gap, w: split.a.w, h: botH }, pal);
      }

      var isCompare = state.view === 'breakdown';
      var series = [
        { label: 'MINRES (5 vecs)', values: cache.minres.residuals, color: pal.teal, lw: 2.9 },
        { label: 'Full GMRES', values: cache.gmres.residuals, color: pal.blue, dash: [6, 4], lw: 2.2 },
        {
          label: cache.cg.converged ? 'CG' : 'CG (BREAKDOWN)',
          values: cache.cg.residuals,
          color: pal.cardinal,
          dash: isCompare ? null : [4, 4],
          lw: isCompare ? 2.6 : 2.0
        }
      ];

      var maxLen = Math.max(
        18,
        cache.minres.residuals.length,
        cache.gmres.residuals.length,
        cache.cg.residuals.length
      );

      var plot = LK.drawLogPlot(fit.ctx, split.b, series, pal, {
        title: 'True Relative Residual ‖b - Ax_k‖₂ / ‖b‖₂',
        xLabel: 'Iteration k',
        tol: TOL,
        tolLabel: 'tol = 1e-8',
        tolLabelAlign: 'left',
        legendPos: 'top',
        xMin: 0,
        xMax: Math.min(MAX_ITER, maxLen),
        yMaxExp: 2,
        yMinExp: -9
      });

      /* Explicit X marker and framed badge on CG breakdown */
      if (!cache.cg.converged) {
        var cgRes = cache.cg.residuals;
        var lastIdx = Math.max(0, cgRes.length - 1);
        var lastVal = cgRes[lastIdx];
        if (Number.isFinite(lastVal) && lastVal > 0) {
          var bx = LK.clamp(plot.toX(lastIdx), plot.plotRect.x + 12, plot.plotRect.x + plot.plotRect.w - 12);
          var by = LK.clamp(plot.toY(lastVal), plot.plotRect.y + 12, plot.plotRect.y + plot.plotRect.h - 12);
          fit.ctx.save();
          fit.ctx.strokeStyle = pal.cardinal;
          fit.ctx.lineWidth = 2.8;
          fit.ctx.beginPath();
          fit.ctx.moveTo(bx - 6, by - 6);
          fit.ctx.lineTo(bx + 6, by + 6);
          fit.ctx.moveTo(bx + 6, by - 6);
          fit.ctx.lineTo(bx - 6, by + 6);
          fit.ctx.stroke();
          fit.ctx.restore();
        }
        drawCanvasTag(
          fit.ctx,
          plot.plotRect.x + plot.plotRect.w - 8,
          plot.plotRect.y + 8,
          'CG BREAKDOWN (indefinite)',
          pal.cardinal,
          pal,
          true
        );
      }
    }

    recompute();
    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); }
    };
  });

  /* ==========================================================================
     LAB 5: bicgstab-short-lab (Slide 15)
     Dedicated Single-Focus BiCGSTAB Short-Recurrence Krylov Solver
     ========================================================================== */
  EduDeck.registerLab('bicgstab-short-lab', function (mountEl, api) {
    var DIM_K = 9;
    var MAX_ITER = 80;
    var TOL = 1e-8;

    var state = {
      skew: 1.25,
      refM: 10,
      xAxis: 'matvecs'
    };

    var shell = LK.createLabShell(mountEl, {
      stageMinHeight: 385,
      controlsGrid: false,
      ariaLabel: 'BiCGSTAB short recurrence versus GMRES memory and matvec lab'
    });
    shell.canvas.style.cursor = 'default';

    LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Convergence plot horizontal axis',
      value: state.xAxis,
      options: [
        { value: 'matvecs', label: 'Matvecs' },
        { value: 'iter', label: 'Iterations' }
      ],
      onChange: function (val) {
        state.xAxis = val;
        draw();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Skew \u03b3',
      min: 0.0,
      max: 3.0,
      step: 0.25,
      value: state.skew,
      width: 145,
      format: function (v) { return safeFmt(v, 2); },
      onInput: function (v) {
        state.skew = Number(v);
        recompute();
        draw();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'GMRES(m)',
      min: 6,
      max: 30,
      step: 1,
      value: state.refM,
      width: 145,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) {
        state.refM = Math.round(v);
        recompute();
        draw();
      }
    });

    var cache = null;

    function recompute() {
      var sys = K.buildNonsymBanded2D(DIM_K, DIM_K, state.skew, { scheme: 'skew' });
      var bicg = K.solveBiCGSTAB(sys.csr, sys.b, { maxIter: MAX_ITER, tol: TOL });
      var gmresFull = K.solveGMRES(sys.csr, sys.b, { restart: sys.n, maxIter: MAX_ITER, tol: TOL });
      var gmresM = K.solveGMRES(sys.csr, sys.b, { restart: state.refM, maxIter: MAX_ITER, tol: TOL });

      /* Exact per-step matvec axis for BiCGSTAB (2 SpMVs per full step, capped at bicg.matvecs) */
      var bicgMvXs = new Array(bicg.residuals.length);
      for (var i = 0; i < bicg.residuals.length; i++) {
        bicgMvXs[i] = i === 0 ? 0 : Math.min(i * 2, bicg.matvecs);
      }

      cache = {
        sys: sys,
        bicg: bicg,
        bicgMvXs: bicgMvXs,
        gmresFull: gmresFull,
        gmresM: gmresM
      };
    }

    function updateReadouts() {
      var bc = cache.bicg;
      var gf = cache.gmresFull;
      shell.setReadout([
        { key: 'BiCGSTAB', val: bc.matvecs + ' mv (' + fmtSolverStatus(bc) + ')' },
        { key: 'Full GMRES', val: gf.matvecs + ' mv' },
        { key: 'Stored vecs', val: '6 vs ' + gf.basisVectors }
      ]);
    }

    function draw() {
      var pal = api.getPalette();
      var fit = fitStageCanvas(shell.stage, shell.canvas, 385, 660, 580);
      if (!fit.ctx) return;
      LK.clearCanvas(fit.ctx, fit.w, fit.h, pal);
      updateReadouts();

      var split = splitRect(fit.w, fit.h, fit.isStacked ? 0.45 : 0.62, fit.isStacked, 12);
      var useMv = state.xAxis === 'matvecs';

      var series = [
        {
          label: 'BiCGSTAB',
          values: cache.bicg.residuals,
          xs: useMv ? cache.bicgMvXs : undefined,
          color: pal.teal,
          lw: 2.7
        },
        {
          label: 'Full GMRES',
          values: cache.gmresFull.residuals,
          color: pal.blue,
          dash: [6, 4],
          lw: 2.2
        },
        {
          label: 'GMRES(' + state.refM + ')',
          values: cache.gmresM.residuals,
          color: pal.amber,
          lw: 2.1
        }
      ];

      var maxX = useMv
        ? Math.max(24, cache.bicg.matvecs, cache.gmresFull.matvecs, cache.gmresM.matvecs)
        : Math.max(20, cache.bicg.residuals.length, cache.gmresFull.residuals.length, cache.gmresM.residuals.length);

      var plot = LK.drawLogPlot(fit.ctx, split.a, series, pal, {
        title: 'True Relative Residual ‖b - Ax_k‖₂ / ‖b‖₂',
        xLabel: useMv ? 'Cumulative Matvecs (SpMV)' : 'Iteration k',
        tol: TOL,
        tolLabel: 'tol = 1e-8',
        tolLabelAlign: 'left',
        legendPos: 'top',
        xMin: 0,
        xMax: Math.min(useMv ? MAX_ITER * 2 : MAX_ITER, maxX),
        yMaxExp: 2,
        yMinExp: -9
      });

      if (!cache.bicg.converged) {
        drawCanvasTag(
          fit.ctx,
          plot.plotRect.x + plot.plotRect.w - 8,
          plot.plotRect.y + 8,
          'BiCGSTAB: ' + cache.bicg.reason,
          pal.cardinal,
          pal,
          true
        );
      }

      /* Right 38%: Horizontal comparison bars for Peak Krylov Vectors & Total Matvecs */
      var rBox = split.b;
      var gapY = 12;
      var topH = Math.floor((rBox.h - gapY) * 0.5);
      var botH = rBox.h - gapY - topH;

      drawHorizontalBarSection(
        fit.ctx,
        { x: rBox.x, y: rBox.y, w: rBox.w, h: topH },
        rBox.w < 250 ? 'Peak Krylov Vectors' : 'Peak Krylov Vectors Stored',
        [
          {
            label: 'BiCGSTAB (O(1))',
            value: cache.bicg.basisVectors,
            valueText: cache.bicg.basisVectors + ' vecs',
            color: pal.teal
          },
          {
            label: 'GMRES(' + state.refM + ')',
            value: cache.gmresM.basisVectors,
            valueText: cache.gmresM.basisVectors + ' vecs',
            color: pal.amber
          },
          {
            label: 'Full GMRES',
            value: cache.gmresFull.basisVectors,
            valueText: cache.gmresFull.basisVectors + ' vecs',
            color: pal.blue
          }
        ],
        pal
      );

      drawHorizontalBarSection(
        fit.ctx,
        { x: rBox.x, y: rBox.y + topH + gapY, w: rBox.w, h: botH },
        'Total Matvecs (SpMV)',
        [
          {
            label: 'BiCGSTAB (2/it)',
            value: cache.bicg.matvecs,
            valueText: String(cache.bicg.matvecs),
            color: pal.teal
          },
          {
            label: 'GMRES(' + state.refM + ')',
            value: cache.gmresM.matvecs,
            valueText: String(cache.gmresM.matvecs),
            color: pal.amber
          },
          {
            label: 'Full GMRES (1/it)',
            value: cache.gmresFull.matvecs,
            valueText: String(cache.gmresFull.matvecs),
            color: pal.blue
          }
        ],
        pal
      );
    }

    recompute();
    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); }
    };
  });

  /* ==========================================================================
     LAB 6: precond-spectrum-lab (Slide 16)
     Eigenvalue Clustering & Left vs. Right Preconditioning Lab
     ========================================================================== */
  EduDeck.registerLab('precond-spectrum-lab', function (mountEl, api) {
    var DIM_K = 6;
    var MAX_ITER = 45;
    var TOL = 1e-8;

    var state = {
      pc: 'ilu0',
      skew: 1.0,
      side: 'right'
    };

    var shell = LK.createLabShell(mountEl, {
      stageMinHeight: 385,
      controlsGrid: false,
      ariaLabel: 'Preconditioned eigenvalue clustering and GMRES convergence lab'
    });
    shell.canvas.style.cursor = 'default';

    LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Preconditioner type',
      value: state.pc,
      options: [
        { value: 'none', label: 'None' },
        { value: 'jacobi', label: 'Jacobi' },
        { value: 'ssor', label: 'SSOR' },
        { value: 'ilu0', label: 'ILU(0)' }
      ],
      onChange: function (val) {
        state.pc = val;
        recompute();
        draw();
      }
    });

    LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Preconditioning side',
      value: state.side,
      options: [
        { value: 'left', label: 'Left' },
        { value: 'right', label: 'Right' }
      ],
      onChange: function (val) {
        state.side = val;
        recompute();
        draw();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Skew \u03b3',
      min: 0.0,
      max: 2.5,
      step: 0.25,
      value: state.skew,
      width: 140,
      format: function (v) { return safeFmt(v, 2); },
      onInput: function (v) {
        state.skew = Number(v);
        recompute();
        draw();
      }
    });

    var cache = null;

    function eigSpread(eigs) {
      var minM = Infinity;
      var maxM = 0;
      for (var i = 0; i < eigs.length; i++) {
        var mod = Math.hypot(eigs[i].re, eigs[i].im);
        if (mod < minM) minM = mod;
        if (mod > maxM) maxM = mod;
      }
      return minM > 1e-14 ? maxM / minM : Infinity;
    }

    function recompute() {
      var sys = K.buildNonsymBanded2D(DIM_K, DIM_K, state.skew, { scheme: 'skew' });
      var eigsA = K.computeEigenvaluesSmall(sys.csr);
      var gmresNoPC = K.solveGMRES(sys.csr, sys.b, {
        restart: sys.n,
        maxIter: MAX_ITER,
        tol: TOL
      });

      var pcObj = null;
      if (state.pc === 'jacobi') pcObj = K.buildJacobiPC(sys.csr);
      else if (state.pc === 'ssor') pcObj = K.buildSSORPC(sys.csr, 1.0);
      else if (state.pc === 'ilu0') pcObj = K.buildILUk(sys.csr, 0);

      var eigsPC;
      if (!pcObj) {
        eigsPC = eigsA;
      } else {
        var matPC = K.materializePreconditionedMatrix(sys.csr, pcObj, state.side);
        eigsPC = K.computeEigenvaluesSmall(matPC);
      }

      var gmresPC = !pcObj
        ? gmresNoPC
        : K.solveGMRES(sys.csr, sys.b, {
            precond: pcObj,
            side: state.side,
            restart: sys.n,
            maxIter: MAX_ITER,
            tol: TOL
          });

      cache = {
        sys: sys,
        eigsA: eigsA,
        eigsPC: eigsPC,
        spreadA: eigSpread(eigsA),
        spreadPC: eigSpread(eigsPC),
        gmresNoPC: gmresNoPC,
        gmresPC: gmresPC
      };
    }

    function updateReadouts() {
      shell.setReadout([
        { key: 'Spread(A)', val: safeFmt(cache.spreadA, 1) },
        { key: 'Spread(M\u207b\u00b9A)', val: safeFmt(cache.spreadPC, 2) },
        { key: 'GMRES', val: fmtSolverStatus(cache.gmresPC) + ' (no PC: ' + cache.gmresNoPC.iterations + ')' }
      ]);
    }

    function drawComplexPlane(ctx, rect, pal) {
      var opTitle = state.pc === 'none'
        ? 'Spectrum Λ(A)'
        : (state.side === 'left' ? 'Spectrum Λ(M⁻¹A)' : 'Spectrum Λ(AM⁻¹)');

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(opTitle, rect.x + 4, rect.y + 2);

      var legItems = [
        { label: 'Unprecond A', color: LK.withAlpha(pal.textMuted, 0.72), kind: 'dot', hollow: true },
        { label: state.pc === 'none' ? 'A (active)' : 'Precond', color: state.pc === 'none' ? pal.cardinal : pal.teal, kind: 'dot' }
      ];
      var legH = drawLegendStrip(ctx, rect.x + 4, rect.y + 24, rect.w - 8, legItems, pal);

      var reMin = 0;
      var reMax = 1.5;
      var imAbs = 0.8;
      var allLists = [cache.eigsA, cache.eigsPC];
      for (var li = 0; li < allLists.length; li++) {
        var list = allLists[li];
        for (var i = 0; i < list.length; i++) {
          if (list[i].re < reMin) reMin = list[i].re;
          if (list[i].re > reMax) reMax = list[i].re;
          var ai = Math.abs(list[i].im);
          if (ai > imAbs) imAbs = ai;
        }
      }
      var reSpan = Math.max(1.5, reMax - reMin);
      var xMin = Math.min(-0.2, reMin - 0.12 * reSpan);
      var xMax = reMax + 0.12 * reSpan;
      var yLim = Math.max(1.0, imAbs * 1.25);

      var yTickW = measureMaxWidth(ctx, F.mono, [safeFmt(-yLim, 1), safeFmt(yLim, 1)]);
      var yLblOff = Math.ceil(yTickW) + 18;
      var padL = Math.max(76, yLblOff + 20);

      var plotR = {
        x: rect.x + padL,
        y: rect.y + 26 + legH + 6,
        w: Math.max(80, rect.w - padL - 12),
        h: Math.max(80, rect.h - (26 + legH + 6) - 52)
      };

      var ax = LK.drawAxesFrame(ctx, plotR, pal, {
        xMin: xMin,
        xMax: xMax,
        yMin: -yLim,
        yMax: yLim,
        xFormat: function (v) { return safeFmt(v, 1); },
        yFormat: function (v) { return Math.abs(v) < 1e-9 ? '0.0' : safeFmt(v, 1); },
        xLabel: 'Re(λ)',
        yLabel: 'Im(λ)',
        yLabelOffset: yLblOff
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotR.x, plotR.y, plotR.w, plotR.h);
      ctx.clip();

      ctx.strokeStyle = LK.withAlpha(pal.axis, 0.55);
      ctx.lineWidth = 1;
      var xZero = ax.toX(0);
      var yZero = ax.toY(0);
      ctx.beginPath();
      ctx.moveTo(plotR.x, yZero);
      ctx.lineTo(plotR.x + plotR.w, yZero);
      if (xZero >= plotR.x && xZero <= plotR.x + plotR.w) {
        ctx.moveTo(xZero, plotR.y);
        ctx.lineTo(xZero, plotR.y + plotR.h);
      }
      ctx.stroke();

      var xOne = ax.toX(1.0);
      ctx.strokeStyle = LK.withAlpha(pal.amber, 0.72);
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(xOne, plotR.y);
      ctx.lineTo(xOne, plotR.y + plotR.h);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = LK.withAlpha(pal.amber, 0.85);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(xOne, yZero, 9, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = F.mono;
      var oneTxt = '(1,0)';
      var oneW = ctx.measureText(oneTxt).width;
      var oneX = LK.clamp(xOne + 12, plotR.x + 4, plotR.x + plotR.w - oneW - 6);
      var oneY = Math.min(yZero + 12, plotR.y + plotR.h - 20);
      ctx.fillStyle = LK.withAlpha(pal.canvasBg || pal.bg, 0.88);
      ctx.fillRect(oneX - 3, oneY - 1, oneW + 6, 18);
      ctx.fillStyle = pal.amber;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(oneTxt, oneX, oneY);

      if (state.pc !== 'none') {
        for (var a = 0; a < cache.eigsA.length; a++) {
          var ea = cache.eigsA[a];
          ctx.strokeStyle = LK.withAlpha(pal.textMuted, 0.55);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(ax.toX(ea.re), ax.toY(ea.im), 3.6, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      var dotColor = state.pc === 'none' ? pal.cardinal : pal.teal;
      ctx.fillStyle = dotColor;
      for (var b = 0; b < cache.eigsPC.length; b++) {
        var eb = cache.eigsPC[b];
        ctx.beginPath();
        ctx.arc(ax.toX(eb.re), ax.toY(eb.im), 4.0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      ctx.restore();
    }

    function draw() {
      var pal = api.getPalette();
      var fit = fitStageCanvas(shell.stage, shell.canvas, 385, 500, 560);
      if (!fit.ctx) return;
      LK.clearCanvas(fit.ctx, fit.w, fit.h, pal);
      updateReadouts();

      var split = splitRect(fit.w, fit.h, 0.48, fit.isStacked, 12);
      drawComplexPlane(fit.ctx, split.a, pal);

      var pcLabels = { none: 'No PC', jacobi: 'Jacobi', ssor: 'SSOR', ilu0: 'ILU(0)' };
      var pcLbl = pcLabels[state.pc] || state.pc;
      var series = [
        { label: 'No PC (true)', values: cache.gmresNoPC.residuals, color: LK.withAlpha(pal.textMuted, 0.85), dash: [5, 4], lw: 2.0 }
      ];
      if (state.pc !== 'none') {
        series.push({
          label: pcLbl + ' true ‖r‖',
          values: cache.gmresPC.residuals,
          color: pal.teal,
          lw: 2.7
        });
        if (state.side === 'left' && cache.gmresPC.precondResiduals) {
          series.push({
            label: '‖M⁻¹r‖ (left)',
            values: cache.gmresPC.precondResiduals,
            color: pal.amber,
            dash: [3, 3],
            lw: 1.9
          });
        }
      }

      LK.drawLogPlot(fit.ctx, split.b, series, pal, {
        title: 'GMRES True Residual',
        xLabel: 'Iteration k',
        tol: TOL,
        tolLabel: 'tol = 1e-8',
        tolLabelAlign: 'left',
        legendPos: 'top',
        xMin: 0,
        xMax: MAX_ITER,
        yMaxExp: 1,
        yMinExp: -9
      });
    }

    recompute();
    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); }
    };
  });

  /* ==========================================================================
     LAB 7: ilu-fill-lab (Slide 17)
     Level-of-Fill ILU(k) Sparsity Pattern & GMRES Convergence Tradeoff
     ========================================================================== */
  EduDeck.registerLab('ilu-fill-lab', function (mountEl, api) {
    var DIM_K = 6;
    var MAX_ITER = 36;
    var TOL = 1e-10;

    var state = {
      level: '1',
      skew: 1.2
    };

    var shell = LK.createLabShell(mountEl, {
      stageMinHeight: 385,
      controlsGrid: false,
      ariaLabel: 'ILU level of fill sparsity and GMRES convergence lab'
    });
    shell.canvas.style.cursor = 'default';

    LK.addSegControl(shell.toolbar, {
      ariaLabel: 'ILU fill level',
      value: state.level,
      options: [
        { value: '0', label: 'ILU(0)' },
        { value: '1', label: 'ILU(1)' },
        { value: '2', label: 'ILU(2)' },
        { value: 'exact', label: 'Exact LU' }
      ],
      onChange: function (val) {
        state.level = val;
        draw();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Skew \u03b3',
      min: 0.0,
      max: 3.0,
      step: 0.2,
      value: state.skew,
      width: 155,
      format: function (v) { return safeFmt(v, 1); },
      onInput: function (v) {
        state.skew = Number(v);
        recompute();
        draw();
      }
    });

    var cache = null;

    function recompute() {
      var sys = K.buildNonsymBanded2D(DIM_K, DIM_K, state.skew, { scheme: 'shifted' });
      var noPC = K.solveGMRES(sys.csr, sys.b, { restart: sys.n, maxIter: MAX_ITER, tol: TOL });
      var denseA = K.csrToDense(sys.csr);
      var normA = Math.max(K.frobeniusNorm(denseA), 1e-15);

      var keys = ['0', '1', '2', 'exact'];
      var iluMap = {};
      var gmresMap = {};
      var errMap = {};
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var levArg = k === 'exact' ? 'exact' : Number(k);
        var fac = K.buildILUk(sys.csr, levArg);
        var res = K.solveGMRES(sys.csr, sys.b, {
          precond: fac,
          side: 'right',
          restart: sys.n,
          maxIter: MAX_ITER,
          tol: TOL
        });
        var denseLU = K.matMul(K.csrToDense(fac.L), K.csrToDense(fac.U));
        var diff = new Array(sys.n);
        for (var r = 0; r < sys.n; r++) {
          diff[r] = new Array(sys.n);
          for (var c = 0; c < sys.n; c++) {
            diff[r][c] = denseA[r][c] - denseLU[r][c];
          }
        }
        iluMap[k] = fac;
        gmresMap[k] = res;
        errMap[k] = K.frobeniusNorm(diff) / normA;
      }

      cache = {
        sys: sys,
        noPC: noPC,
        ilu: iluMap,
        gmres: gmresMap,
        factErr: errMap
      };
    }

    function updateReadouts() {
      var fac = cache.ilu[state.level];
      var res = cache.gmres[state.level];
      var ratio = fac.nnzFactor / Math.max(1, fac.nnzOrig);

      shell.setReadout([
        { key: 'Fill nnz(LU)/nnz(A)', val: safeFmt(ratio, 2) + '\u00d7 (' + fac.nnzFactor + '/' + fac.nnzOrig + ')' },
        { key: 'GMRES', val: fmtSolverStatus(res) },
        { key: '||A\u2212LU||/||A||', val: safeSci(cache.factErr[state.level], 1) }
      ]);
    }

    function drawILUSpy(ctx, rect, fac, pal) {
      var n = fac.n;
      var activeTitle = (state.level === 'exact' ? 'Exact LU' : 'ILU(' + state.level + ')') + '  L + U (n=' + n + ')';

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFitted(ctx, activeTitle, rect.x + rect.w * 0.5, rect.y + 2, rect.w - 8);

      var topH = 28;
      var botH = 30;
      var availW = Math.max(40, rect.w - 12);
      var availH = Math.max(40, rect.h - topH - botH);
      var side = Math.min(availW, availH);
      var bx = Math.round(rect.x + (rect.w - side) * 0.5);
      var by = Math.round(rect.y + topH + (availH - side) * 0.5);
      var cell = side / n;

      ctx.fillStyle = pal.surface;
      ctx.fillRect(bx, by, side, side);

      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + side, by + side);
      ctx.stroke();

      var levelColors = [pal.teal, pal.amber, pal.blue, pal.cardinal];
      var dotSize = Math.max(2.0, cell * 0.80);
      var off = (cell - dotSize) * 0.5;
      var entries = fac.levels;

      for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        var cIdx = e.level <= 0 ? 0 : (e.level === 1 ? 1 : (e.level === 2 ? 2 : 3));
        ctx.fillStyle = levelColors[cIdx];
        ctx.fillRect(bx + e.j * cell + off, by + e.i * cell + off, dotSize, dotSize);
      }

      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, side - 1, side - 1);

      var items = [
        { label: 'ℓ=0', color: pal.teal },
        { label: 'ℓ=1', color: pal.amber },
        { label: 'ℓ=2', color: pal.blue },
        { label: 'ℓ≥3', color: pal.cardinal }
      ];
      ctx.font = F.mono;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      var itemGap = rect.w < 240 ? 7 : 12;
      var totalW = 0;
      for (var li = 0; li < items.length; li++) {
        totalW += 11 + ctx.measureText(items[li].label).width + (li < items.length - 1 ? itemGap : 0);
      }
      var lx = Math.max(rect.x + 4, bx + (side - totalW) * 0.5);
      var ly = by + side + 16;
      for (var li2 = 0; li2 < items.length; li2++) {
        ctx.fillStyle = items[li2].color;
        ctx.fillRect(lx, ly - 4, 8, 8);
        ctx.fillStyle = pal.text;
        ctx.fillText(items[li2].label, lx + 11, ly);
        lx += 11 + ctx.measureText(items[li2].label).width + itemGap;
      }

      ctx.restore();
    }

    function draw() {
      var pal = api.getPalette();
      var fit = fitStageCanvas(shell.stage, shell.canvas, 385, 500, 560);
      if (!fit.ctx) return;
      LK.clearCanvas(fit.ctx, fit.w, fit.h, pal);
      updateReadouts();

      var split = splitRect(fit.w, fit.h, 0.45, fit.isStacked, 12);
      drawILUSpy(fit.ctx, split.a, cache.ilu[state.level], pal);

      var alphaFor = function (key) {
        return state.level === key ? 1.0 : 0.42;
      };
      var lwFor = function (key) {
        return state.level === key ? 3.1 : 1.6;
      };

      var series = [
        { label: 'No PC', values: cache.noPC.residuals, color: LK.withAlpha(pal.textMuted, 0.72), dash: [5, 4], lw: 1.7 },
        { label: 'ILU(0)', values: cache.gmres['0'].residuals, color: LK.withAlpha(pal.teal, alphaFor('0')), lw: lwFor('0'), marker: state.level === '0' },
        { label: 'ILU(1)', values: cache.gmres['1'].residuals, color: LK.withAlpha(pal.amber, alphaFor('1')), lw: lwFor('1'), marker: state.level === '1' },
        { label: 'ILU(2)', values: cache.gmres['2'].residuals, color: LK.withAlpha(pal.blue, alphaFor('2')), lw: lwFor('2'), marker: state.level === '2' }
      ];
      if (state.level === 'exact') {
        series.push({
          label: 'Exact LU',
          values: cache.gmres.exact.residuals,
          color: pal.cardinal,
          lw: 3.1,
          marker: true
        });
      }

      LK.drawLogPlot(fit.ctx, split.b, series, pal, {
        title: 'GMRES Convergence vs. Fill k',
        xLabel: 'Iteration',
        tol: TOL,
        tolLabel: 'tol = 1e-10',
        tolLabelAlign: 'center',
        legendPos: 'top',
        xMin: 0,
        xMax: MAX_ITER,
        yMaxExp: 0,
        yMinExp: -12
      });
    }

    recompute();
    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); }
    };
  });

  /* ==========================================================================
     LAB 8: multigrid-vcycle-lab (Slide 18)
     Dedicated Single-Focus Two-Level Multigrid V-Cycle (GAMG)
     ========================================================================== */
  EduDeck.registerLab('multigrid-vcycle-lab', function (mountEl, api) {
    var MG_SIZES = [15, 31, 63];
    var TOL = 1e-8;

    var state = {
      dimN: 31,
      nu: 2,
      view: 'profile'
    };

    var shell = LK.createLabShell(mountEl, {
      stageMinHeight: 385,
      controlsGrid: false,
      ariaLabel: 'Two-level Multigrid V-cycle and dimension-independent convergence lab'
    });
    shell.canvas.style.cursor = 'default';

    LK.addSegControl(shell.toolbar, {
      ariaLabel: 'System dimension n',
      value: String(state.dimN),
      options: [
        { value: '15', label: 'n=15' },
        { value: '31', label: 'n=31' },
        { value: '63', label: 'n=63' }
      ],
      onChange: function (val) {
        state.dimN = Number(val);
        recompute();
        draw();
      }
    });

    LK.addSegControl(shell.toolbar, {
      ariaLabel: 'V-cycle stage view',
      value: state.view,
      options: [
        { value: 'profile', label: 'Profile' },
        { value: 'modes', label: 'Modes' }
      ],
      onChange: function (val) {
        state.view = val;
        draw();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Sweeps \u03bd',
      min: 1,
      max: 3,
      step: 1,
      value: state.nu,
      width: 140,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) {
        state.nu = Math.round(v);
        recompute();
        draw();
      }
    });

    var cache = null;

    function recompute() {
      var curves = {};
      for (var i = 0; i < MG_SIZES.length; i++) {
        var n = MG_SIZES[i];
        var tMat = K.buildTridiagSPD(n);
        var mg = K.buildTwoLevelMG(n, {
          smoother: 'jacobi',
          omega: 2 / 3,
          nu1: state.nu,
          nu2: state.nu
        });
        curves[n] = {
          mg: mg,
          tMat: tMat,
          solve: mg.solve(tMat.b, 28, TOL)
        };
      }

      var active = curves[state.dimN];
      var smootherOnly = K.solveStationary(active.tMat.csr, active.tMat.b, {
        method: 'jacobi',
        omega: 2 / 3,
        maxIter: 28,
        tol: TOL
      });

      var nAct = state.dimN;
      var e0 = buildMixedError(nAct);
      var z0 = makeZeros(nAct);
      var ePre = active.mg.smoothOnly(e0, z0, state.nu);
      var ePost = active.mg.applyVcycle(e0, z0);

      cache = {
        curves: curves,
        smootherOnly: smootherOnly,
        e0: e0,
        ePre: ePre,
        ePost: ePost,
        modes0: active.mg.residualModes(e0),
        modesPre: active.mg.residualModes(ePre),
        modesPost: active.mg.residualModes(ePost)
      };
    }

    function updateReadouts() {
      var act = cache.curves[state.dimN];
      var resArr = act.solve.residuals || [];
      var kUse = Math.max(1, resArr.length - 1);
      var r0 = resArr[0] > 0 ? resArr[0] : 1;
      var rEnd = resArr[resArr.length - 1] > 0 ? resArr[resArr.length - 1] : 1e-16;
      var contraction = Math.pow(rEnd / r0, 1 / kUse);

      shell.setReadout([
        { key: 'V-Cycles', val: fmtSolverStatus(act.solve) },
        { key: 'Contraction', val: safeFmt(contraction, 3) },
        { key: 'Coarse n_c', val: act.mg.nc + ' (of ' + state.dimN + ')' }
      ]);
    }

    function drawVCycleSchematic(ctx, schR, pal) {
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(schR.x, schR.y, schR.w, schR.h);
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      ctx.strokeRect(schR.x + 0.5, schR.y + 0.5, schR.w - 1, schR.h - 1);

      var padX = 12;
      var boxH = 28;
      var fineY = schR.y + 12;
      var coarseY = schR.y + schR.h - boxH - 12;
      var bw = Math.min(118, Math.max(82, Math.floor((schR.w - 2 * padX) * 0.34)));

      var leftBox = { x: schR.x + padX, y: fineY, w: bw, h: boxH };
      var rightBox = { x: schR.x + schR.w - padX - bw, y: fineY, w: bw, h: boxH };
      var botW = Math.min(138, Math.max(98, Math.floor(schR.w * 0.44)));
      var botBox = { x: Math.round(schR.x + (schR.w - botW) * 0.5), y: coarseY, w: botW, h: boxH };

      var drawNode = function (b, label, accent) {
        ctx.fillStyle = LK.withAlpha(accent, 0.14);
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
        ctx.font = F.mono;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, b.x + b.w * 0.5, b.y + b.h * 0.5);
      };

      drawNode(leftBox, 'Pre ν=' + state.nu, pal.amber);
      drawNode(botBox, 'Coarse A_c', pal.blue);
      drawNode(rightBox, 'Post ν=' + state.nu, pal.teal);

      var ax1 = leftBox.x + leftBox.w * 0.55;
      var ay1 = leftBox.y + leftBox.h + 2;
      var ax2 = botBox.x + botBox.w * 0.25;
      var ay2 = botBox.y - 2;
      LK.drawArrow(ctx, ax1, ay1, ax2, ay2, pal.amber, 2.0, 8);

      var bx1 = botBox.x + botBox.w * 0.75;
      var by1 = botBox.y - 2;
      var bx2 = rightBox.x + rightBox.w * 0.45;
      var by2 = rightBox.y + rightBox.h + 2;
      LK.drawArrow(ctx, bx1, by1, bx2, by2, pal.teal, 2.0, 8);

      ctx.font = F.monoBold;
      ctx.fillStyle = pal.amber;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('R', (ax1 + ax2) * 0.5 - 8, (ay1 + ay2) * 0.5);

      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'left';
      ctx.fillText('P', (bx1 + bx2) * 0.5 + 8, (by1 + by2) * 0.5);
      ctx.restore();
    }

    function drawMGLeft(ctx, rect, pal) {
      var topH = Math.max(94, Math.round(rect.h * 0.36));
      var gap = 10;
      var schR = { x: rect.x, y: rect.y, w: rect.w, h: topH };
      var botR = { x: rect.x, y: rect.y + topH + gap, w: rect.w, h: Math.max(96, rect.h - topH - gap) };

      drawVCycleSchematic(ctx, schR, pal);

      var nAct = state.dimN;
      ctx.save();
      var swKind = state.view === 'modes' ? 'box' : undefined;
      var legH = drawLegendStrip(ctx, botR.x + 4, botR.y, botR.w - 8, [
        { label: 'Init e⁰', color: LK.withAlpha(pal.textMuted, 0.72), dash: [4, 4], lw: 1.6, kind: swKind },
        { label: 'Pre-smooth', color: pal.amber, lw: 2.2, kind: swKind },
        { label: 'After V-cycle', color: pal.teal, lw: 2.6, kind: swKind }
      ], pal);

      if (state.view === 'profile') {
        var yMax = 2.6;
        var padL = 48;
        var plotR = {
          x: botR.x + padL,
          y: botR.y + legH + 4,
          w: Math.max(60, botR.w - padL - 10),
          h: Math.max(54, botR.h - legH - 46)
        };

        var ax = LK.drawAxesFrame(ctx, plotR, pal, {
          xMin: 0,
          xMax: nAct + 1,
          yMin: -yMax,
          yMax: yMax,
          xTicks: [1, Math.ceil(nAct / 2), nAct],
          yTicks: [-2, 0, 2],
          xFormat: function (v) { return String(Math.round(v)); },
          yFormat: function (v) { return String(Math.round(v)); },
          xLabel: 'Component Index j'
        });

        ctx.save();
        ctx.beginPath();
        ctx.rect(plotR.x, plotR.y, plotR.w, plotR.h);
        ctx.clip();

        ctx.strokeStyle = LK.withAlpha(pal.axis, 0.55);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plotR.x, ax.toY(0));
        ctx.lineTo(plotR.x + plotR.w, ax.toY(0));
        ctx.stroke();

        var drawVec = function (vec, color, lw, dash) {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          if (dash) ctx.setLineDash(dash);
          ctx.beginPath();
          ctx.moveTo(ax.toX(0), ax.toY(0));
          for (var k = 0; k < vec.length; k++) {
            ctx.lineTo(ax.toX(k + 1), ax.toY(vec[k]));
          }
          ctx.lineTo(ax.toX(nAct + 1), ax.toY(0));
          ctx.stroke();
          ctx.restore();
        };

        drawVec(cache.e0, LK.withAlpha(pal.textMuted, 0.55), 1.5, [4, 4]);
        drawVec(cache.ePre, pal.amber, 2.2, null);
        drawVec(cache.ePost, pal.teal, 2.6, null);

        ctx.restore();
      } else {
        /* Mode Spectrum View: Initial vs Pre-Smooth vs Post-V-Cycle eigenmode amplitudes */
        var a0 = cache.modes0.amplitudes;
        var aPre = cache.modesPre.amplitudes;
        var aPost = cache.modesPost.amplitudes;
        var maxAmp = 0.5;
        for (var m0 = 0; m0 < nAct; m0++) {
          if (a0[m0] > maxAmp) maxAmp = a0[m0];
          if (aPre[m0] > maxAmp) maxAmp = aPre[m0];
        }
        var yMaxM = Math.max(1.0, Math.ceil(maxAmp * 1.15 * 10) / 10);
        var padLM = 50;
        var plotM = {
          x: botR.x + padLM,
          y: botR.y + legH + 4,
          w: Math.max(60, botR.w - padLM - 10),
          h: Math.max(54, botR.h - legH - 46)
        };

        var midM = Math.floor(nAct / 2);
        var axM = LK.drawAxesFrame(ctx, plotM, pal, {
          xMin: 0.4,
          xMax: nAct + 0.6,
          yMin: 0,
          yMax: yMaxM,
          xTicks: [1, midM, nAct],
          yTicks: [0, yMaxM * 0.5, yMaxM],
          xFormat: function (v) { return String(Math.round(v)); },
          yFormat: function (v) { return safeFmt(v, 1); },
          xLabel: 'Eigenmode Index m',
          gridX: false
        });

        ctx.save();
        ctx.beginPath();
        ctx.rect(plotM.x, plotM.y, plotM.w, plotM.h);
        ctx.clip();

        var divX = axM.toX(midM + 0.5);
        ctx.strokeStyle = LK.withAlpha(pal.blue, 0.65);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(divX, plotM.y);
        ctx.lineTo(divX, plotM.y + plotM.h);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = F.mono;
        ctx.textBaseline = 'top';
        if (divX - plotM.x > 42) {
          var mwLow = ctx.measureText('Low').width + 6;
          ctx.fillStyle = LK.withAlpha(pal.canvasBg || pal.bg, 0.85);
          ctx.fillRect(divX - 6 - mwLow + 3, plotM.y + 2, mwLow, 18);
          ctx.fillStyle = pal.blue;
          ctx.textAlign = 'right';
          ctx.fillText('Low', divX - 6, plotM.y + 4);
        }
        if (plotM.x + plotM.w - divX > 44) {
          var mwHigh = ctx.measureText('High').width + 6;
          ctx.fillStyle = LK.withAlpha(pal.canvasBg || pal.bg, 0.85);
          ctx.fillRect(divX + 3, plotM.y + 2, mwHigh, 18);
          ctx.fillStyle = pal.amber;
          ctx.textAlign = 'left';
          ctx.fillText('High', divX + 6, plotM.y + 4);
        }

        var barW = Math.max(2.2, (plotM.w / (nAct + 1)) * 0.72);
        var yBase = axM.toY(0);

        for (var m = 0; m < nAct; m++) {
          var cx = axM.toX(m + 1);
          if (a0[m] > 1e-4) {
            var y0T = axM.toY(a0[m]);
            ctx.fillStyle = LK.withAlpha(pal.textMuted, 0.28);
            ctx.fillRect(cx - barW * 0.5, y0T, barW, Math.max(1, yBase - y0T));
          }
          if (aPre[m] > 1e-4) {
            var yPreT = axM.toY(aPre[m]);
            ctx.fillStyle = LK.withAlpha(pal.amber, 0.85);
            ctx.fillRect(cx - barW * 0.36, yPreT, barW * 0.72, Math.max(1.2, yBase - yPreT));
          }
          if (aPost[m] > 1e-4) {
            var yPostT = axM.toY(aPost[m]);
            ctx.fillStyle = pal.teal;
            ctx.fillRect(cx - barW * 0.24, yPostT, Math.max(1.5, barW * 0.48), Math.max(1.5, yBase - yPostT));
          }
        }
        ctx.restore();
      }
      ctx.restore();
    }

    function draw() {
      var pal = api.getPalette();
      var fit = fitStageCanvas(shell.stage, shell.canvas, 385, 520, 560);
      if (!fit.ctx) return;
      LK.clearCanvas(fit.ctx, fit.w, fit.h, pal);
      updateReadouts();

      var split = splitRect(fit.w, fit.h, 0.48, fit.isStacked, 12);
      drawMGLeft(fit.ctx, split.a, pal);

      var c15 = cache.curves[15].solve.residuals;
      var c31 = cache.curves[31].solve.residuals;
      var c63 = cache.curves[63].solve.residuals;
      var sm = cache.smootherOnly.residuals;

      var seriesMG = [
        { label: 'V-Cycle n=15', values: c15, color: pal.blue, lw: state.dimN === 15 ? 3.0 : 1.9, marker: state.dimN === 15 },
        { label: 'V-Cycle n=31', values: c31, color: pal.teal, lw: state.dimN === 31 ? 3.0 : 1.9, marker: state.dimN === 31 },
        { label: 'V-Cycle n=63', values: c63, color: pal.cardinal, lw: state.dimN === 63 ? 3.0 : 1.9, marker: state.dimN === 63 },
        { label: 'Smoother Only', values: sm, color: pal.amber, dash: [6, 4], lw: 2.1 }
      ];

      LK.drawLogPlot(fit.ctx, split.b, seriesMG, pal, {
        title: 'Dimension-Independent O(1) V-Cycle',
        xLabel: 'V-Cycles / Sweeps',
        tol: TOL,
        tolLabel: 'tol = 1e-8',
        legendPos: 'top',
        xMin: 0,
        xMax: 28,
        yMaxExp: 0,
        yMinExp: -9
      });
    }

    recompute();
    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); }
    };
  });

  /* ==========================================================================
     LAB 9: additive-schwarz-lab (Slide 19)
     Dedicated Single-Focus Overlapping Additive Schwarz (ASM) Preconditioner
     ========================================================================== */
  EduDeck.registerLab('additive-schwarz-lab', function (mountEl, api) {
    var BLOCK_DIM = 8;
    var TOL = 1e-8;
    var MAX_ITER = 40;

    var state = {
      subdomains: 4,
      overlap: 1
    };

    var shell = LK.createLabShell(mountEl, {
      stageMinHeight: 385,
      controlsGrid: false,
      ariaLabel: 'Overlapping Additive Schwarz block partition and PCG convergence lab'
    });
    shell.canvas.style.cursor = 'default';

    LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Number of subdomains P',
      value: String(state.subdomains),
      options: [
        { value: '2', label: 'P=2' },
        { value: '4', label: 'P=4' },
        { value: '8', label: 'P=8' }
      ],
      onChange: function (val) {
        state.subdomains = Number(val);
        recompute();
        draw();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Overlap \u03b4',
      min: 0,
      max: 3,
      step: 1,
      value: state.overlap,
      width: 155,
      format: function (v) { return String(Math.round(v)); },
      onInput: function (v) {
        state.overlap = Math.round(v);
        draw();
      }
    });

    var cache = null;

    function recompute() {
      var sys = K.buildNonsymBanded2D(BLOCK_DIM, BLOCK_DIM, 0);
      var noPC = K.solveCG(sys.csr, sys.b, { maxIter: MAX_ITER, tol: TOL });
      var byOv = {};
      for (var d = 0; d <= 3; d++) {
        var pc = K.buildAdditiveSchwarzPC(sys.csr, state.subdomains, d);
        var cg = K.solveCG(sys.csr, sys.b, { precond: pc, maxIter: MAX_ITER, tol: TOL });
        byOv[d] = { pc: pc, cg: cg };
      }
      cache = { sys: sys, noPC: noPC, byOv: byOv };
    }

    function updateReadouts() {
      var entry = cache.byOv[state.overlap];
      var subs = entry.pc.subdomains;
      var totalOv = 0;
      for (var s = 0; s < subs.length; s++) totalOv += subs[s].overlapCount;
      var haloPct = Math.round((totalOv / cache.sys.n) * 100);

      shell.setReadout([
        { key: 'PCG+ASM', val: fmtSolverStatus(entry.cg) },
        { key: 'Block Jacobi (\u03b4=0)', val: fmtSolverStatus(cache.byOv[0].cg) },
        { key: 'Halo overlap', val: '+' + haloPct + '% (P=' + state.subdomains + ')' }
      ]);
    }

    function drawASMPartition(ctx, rect, pal) {
      var entry = cache.byOv[state.overlap];
      var subs = entry.pc.subdomains;
      var N = cache.sys.n;

      var minSz = Infinity;
      var maxSz = 0;
      for (var si = 0; si < subs.length; si++) {
        if (subs[si].size < minSz) minSz = subs[si].size;
        if (subs[si].size > maxSz) maxSz = subs[si].size;
      }
      var sizeCaption = minSz === maxSz
        ? ('Local solve A_s⁻¹: ' + minSz + '×' + minSz)
        : ('Local solve A_s⁻¹: ' + minSz + '..' + maxSz + ' rows');

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        fitText(ctx, 'Index Blocks (P=' + state.subdomains + ', δ=' + state.overlap + ')', rect.w - 8),
        rect.x + rect.w * 0.5,
        rect.y + 2
      );

      ctx.font = F.mono;
      ctx.fillStyle = pal.textMuted;
      ctx.fillText(
        fitText(ctx, sizeCaption, rect.w - 8),
        rect.x + rect.w * 0.5,
        rect.y + 24
      );

      var topH = 48;
      var botH = 28;
      var availW = Math.max(40, rect.w - 16);
      var availH = Math.max(40, rect.h - topH - botH);
      var side = Math.min(availW, availH);
      var bx = Math.round(rect.x + (rect.w - side) * 0.5);
      var by = Math.round(rect.y + topH + (availH - side) * 0.5);
      var cell = side / BLOCK_DIM;

      var owner = new Int32Array(N);
      var count = new Int32Array(N);
      for (var s = 0; s < subs.length; s++) {
        var core = subs[s].core;
        for (var ci = 0; ci < core.length; ci++) owner[core[ci]] = s;
        var idxs = subs[s].indices;
        for (var ii = 0; ii < idxs.length; ii++) count[idxs[ii]] += 1;
      }

      var subPalette = [pal.teal, pal.blue, pal.amber, pal.cardinal];

      for (var iy = 0; iy < BLOCK_DIM; iy++) {
        for (var ix = 0; ix < BLOCK_DIM; ix++) {
          var id = iy * BLOCK_DIM + ix;
          var cx = bx + ix * cell;
          var cy = by + iy * cell;
          var baseColor = subPalette[owner[id] % subPalette.length];
          var isOverlap = count[id] >= 2;

          ctx.fillStyle = LK.withAlpha(baseColor, isOverlap ? 0.34 : 0.17);
          ctx.fillRect(cx, cy, cell, cell);

          if (isOverlap) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(cx, cy, cell, cell);
            ctx.clip();
            ctx.strokeStyle = LK.withAlpha(pal.amber, 0.88);
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(cx - 2, cy + cell + 2);
            ctx.lineTo(cx + cell + 2, cy - 2);
            ctx.stroke();
            ctx.restore();
          }

          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 1;
          ctx.strokeRect(cx + 0.5, cy + 0.5, cell - 1, cell - 1);
        }
      }

      var rowsPerSub = BLOCK_DIM / state.subdomains;
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.0;
      for (var b = 1; b < state.subdomains; b++) {
        var yLine = by + b * rowsPerSub * cell;
        ctx.beginPath();
        ctx.moveTo(bx, yLine);
        ctx.lineTo(bx + side, yLine);
        ctx.stroke();
      }

      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx + 0.5, by + 0.5, side - 1, side - 1);

      var footY = by + side + 15;
      var compactLeg = rect.w < 255;
      var items = [
        { label: compactLeg ? 'Core' : 'Core block', color: LK.withAlpha(pal.teal, 0.55) },
        { label: compactLeg ? 'Halo \u03b4' : 'Halo overlap \u03b4', color: pal.amber }
      ];
      ctx.font = F.sans;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      var totW = 0;
      for (var k = 0; k < items.length; k++) {
        totW += 14 + ctx.measureText(items[k].label).width + (k === 0 ? 16 : 0);
      }
      var lx = Math.max(rect.x + 4, bx + (side - totW) * 0.5);
      for (var k2 = 0; k2 < items.length; k2++) {
        ctx.fillStyle = items[k2].color;
        ctx.fillRect(lx, footY - 5, 10, 10);
        ctx.fillStyle = pal.text;
        ctx.fillText(items[k2].label, lx + 14, footY);
        lx += 14 + ctx.measureText(items[k2].label).width + 16;
      }

      ctx.restore();
    }

    function draw() {
      var pal = api.getPalette();
      var fit = fitStageCanvas(shell.stage, shell.canvas, 385, 520, 560);
      if (!fit.ctx) return;
      LK.clearCanvas(fit.ctx, fit.w, fit.h, pal);
      updateReadouts();

      var split = splitRect(fit.w, fit.h, 0.46, fit.isStacked, 12);
      drawASMPartition(fit.ctx, split.a, pal);

      var ovColors = [pal.cardinal, pal.amber, pal.blue, pal.teal];
      var seriesASM = [
        { label: 'CG (No PC)', values: cache.noPC.residuals, color: LK.withAlpha(pal.textMuted, 0.72), dash: [5, 4], lw: 1.7 }
      ];
      for (var d = 0; d <= 3; d++) {
        var active = state.overlap === d;
        seriesASM.push({
          label: 'δ=' + d,
          values: cache.byOv[d].cg.residuals,
          color: LK.withAlpha(ovColors[d], active ? 1.0 : 0.45),
          lw: active ? 3.0 : 1.7,
          marker: active
        });
      }

      LK.drawLogPlot(fit.ctx, split.b, seriesASM, pal, {
        title: 'PCG + ASM Convergence vs. δ',
        xLabel: 'PCG Iteration',
        tol: TOL,
        tolLabel: 'tol = 1e-8',
        legendPos: 'top',
        xMin: 0,
        xMax: 34,
        yMaxExp: 0,
        yMinExp: -9
      });
    }

    recompute();
    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); }
    };
  });

  /* ==========================================================================
     LAB 10: petsc-composer-lab (Slide 20, layout: 'lab-wide')
     Interactive PETSc Mat + KSP + PC Command Composer & Live Mini-Benchmark
     ========================================================================== */
  EduDeck.registerLab('petsc-composer-lab', function (mountEl, api) {
    var MAX_ITER = 60;
    var TOL = 1e-8;

    var state = {
      matrix: 'spd',
      ksp: 'cg',
      pc: 'gamg'
    };

    var shell = LK.createLabShell(mountEl, {
      stageMinHeight: 360,
      controlsGrid: false,
      ariaLabel: 'Interactive PETSc solver composer pipeline and benchmark'
    });
    shell.canvas.style.cursor = 'default';

    /* Compact single-row toolbar: Matrix class, -ksp_type, -pc_type */
    LK.addSelect(shell.toolbar, {
      label: 'Matrix',
      value: state.matrix,
      options: [
        { value: 'spd', label: 'SPD' },
        { value: 'nonsym', label: 'Nonsym. (\u03b3=1.2)' },
        { value: 'indef', label: 'Sym. Indefinite' }
      ],
      onChange: function (v) { state.matrix = v; recompute(); draw(); }
    });

    LK.addSelect(shell.toolbar, {
      label: '-ksp_type',
      value: state.ksp,
      options: [
        { value: 'cg', label: 'cg' },
        { value: 'minres', label: 'minres' },
        { value: 'gmres', label: 'gmres' },
        { value: 'bcgs', label: 'bcgs' },
        { value: 'preonly', label: 'preonly' }
      ],
      onChange: function (v) { state.ksp = v; recompute(); draw(); }
    });

    LK.addSelect(shell.toolbar, {
      label: '-pc_type',
      value: state.pc,
      options: [
        { value: 'none', label: 'none' },
        { value: 'jacobi', label: 'jacobi' },
        { value: 'ilu', label: 'ilu' },
        { value: 'gamg', label: 'gamg' },
        { value: 'asm', label: 'asm' },
        { value: 'lu', label: 'lu' },
        { value: 'cholesky', label: 'cholesky' }
      ],
      onChange: function (v) { state.pc = v; recompute(); draw(); }
    });

    /* Clean CLI strip with live compatibility badge and non-splitting nowrap flag tokens */
    var cliBar = document.createElement('div');
    cliBar.style.cssText = [
      'display:flex',
      'align-items:center',
      'justify-content:space-between',
      'flex-wrap:wrap',
      'gap:8px 14px',
      'padding:8px 12px',
      'border:1px solid var(--border-strong)',
      'border-radius:var(--r-sm)',
      'background:var(--surface)',
      'font-family:var(--font-mono)',
      'font-size:15px',
      'line-height:1.35',
      'color:var(--ink-strong)',
      'flex-shrink:0'
    ].join(';');

    var cliCode = document.createElement('code');
    cliCode.style.cssText = [
      'font-family:var(--font-mono)',
      'font-size:15px',
      'color:var(--ink-strong)',
      'display:flex',
      'flex-wrap:wrap',
      'align-items:center',
      'gap:4px 10px',
      'flex:1 1 300px'
    ].join(';');
    var rawCliText = '';

    var cliRight = document.createElement('div');
    cliRight.style.cssText = 'display:inline-flex;align-items:center;gap:12px;flex-shrink:0;';

    var cliBadge = document.createElement('span');
    cliBadge.className = 'lab-badge-status is-safe';

    var copyBtn = LK.addButton(cliRight, 'Copy', function () {
      var text = rawCliText || cliCode.textContent || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          copyBtn.setLabel('Copied');
          setTimeout(function () { copyBtn.setLabel('Copy'); }, 1200);
        }).catch(function () {});
      }
    });

    cliRight.insertBefore(cliBadge, copyBtn);
    cliBar.appendChild(cliCode);
    cliBar.appendChild(cliRight);
    shell.shell.insertBefore(cliBar, shell.stage);

    /* Cached test matrices so switching KSP/PC is instant */
    var sysCache = {};
    function getTestSystem(matrixKey) {
      if (sysCache[matrixKey]) return sysCache[matrixKey];
      var sys;
      if (matrixKey === 'spd') {
        sys = K.buildNonsymBanded2D(7, 7, 0);
        sys.dense = sys.A || K.csrToDense(sys.csr);
        sys.mg = K.buildTwoLevelMG([7, 7], { smoother: 'gs', nu1: 1, nu2: 1 });
      } else if (matrixKey === 'nonsym') {
        sys = K.buildNonsymBanded2D(7, 7, 1.2, { scheme: 'shifted' });
        sys.dense = sys.A || K.csrToDense(sys.csr);
        sys.mg = K.buildTwoLevelMG([7, 7], { smoother: 'gs', nu1: 1, nu2: 1 });
      } else {
        sys = K.buildSymIndefiniteBlock(30, 15, 0);
        sys.dense = sys.A || K.csrToDense(sys.csr);
        sys.mg = null;
      }
      sysCache[matrixKey] = sys;
      return sys;
    }

    function getRecommendation(matrixKey) {
      if (matrixKey === 'spd') {
        return { ksp: 'cg', pc: 'gamg', label: 'cg + gamg' };
      }
      if (matrixKey === 'nonsym') {
        return { ksp: 'gmres', pc: 'ilu', label: 'gmres + ilu' };
      }
      return { ksp: 'minres', pc: 'jacobi', label: 'minres + jacobi' };
    }

    function diagnoseConfig(matrixKey, ksp, pc, rec) {
      var errors = [];
      var warns = [];

      if (ksp === 'cg' && matrixKey !== 'spd') {
        errors.push('CG requires an SPD matrix and fails on ' + (matrixKey === 'nonsym' ? 'nonsymmetric' : 'indefinite') + ' A.');
      }
      if (ksp === 'minres' && matrixKey === 'nonsym') {
        errors.push('MINRES requires symmetry. Use gmres or bcgs on nonsymmetric A.');
      }
      if (ksp === 'minres' && pc === 'ilu') {
        errors.push('MINRES requires an SPD preconditioner, while ilu is nonsymmetric.');
      }
      if (pc === 'cholesky' && matrixKey !== 'spd') {
        errors.push('Cholesky requires an SPD matrix and breaks on ' + (matrixKey === 'nonsym' ? 'nonsymmetric' : 'indefinite') + ' A.');
      }
      if (pc === 'ilu' && matrixKey === 'indef') {
        errors.push('Unpivoted ILU hits zero diagonal pivots on the zero trailing block.');
      }
      if (ksp === 'preonly' && pc !== 'lu' && pc !== 'cholesky') {
        errors.push('preonly runs one PC step with no Krylov loop. Pair with lu or cholesky.');
      }
      if (matrixKey === 'indef' && pc === 'gamg') {
        errors.push('Standard GAMG targets SPD operators. Indefinite blocks need fieldsplit or lu.');
      }

      if (matrixKey === 'spd' && ksp === 'cg' && pc === 'ilu') {
        warns.push('ILU is nonsymmetric, whereas PCG expects an SPD preconditioner (gamg, asm, jacobi).');
      }
      if (matrixKey === 'nonsym' && pc === 'gamg') {
        warns.push('Standard GAMG degrades under strong skew-symmetry. Prefer ilu or asm.');
      }
      if (matrixKey === 'indef' && pc === 'asm') {
        warns.push('Contiguous-index ASM hits singular zero-diagonal blocks. Prefer lu or minres + jacobi.');
      }

      var status, badgeClass, badgeText, note;
      if (errors.length > 0) {
        status = 'error';
        badgeClass = 'danger';
        badgeText = 'Incompatible';
        note = errors[0];
      } else if (warns.length > 0) {
        status = 'warn';
        badgeClass = 'warn';
        badgeText = 'Warning';
        note = warns[0];
      } else if (ksp === rec.ksp && pc === rec.pc) {
        status = 'optimal';
        badgeClass = 'safe';
        badgeText = 'Optimal Pair';
        note = 'Matches PETSc best practice for ' + matrixKey.toUpperCase() + ' systems.';
      } else {
        status = 'valid';
        badgeClass = 'info';
        badgeText = 'Valid';
        note = 'Convergent pair, though ' + rec.label + ' gives stronger scaling.';
      }

      var tokens = ['./solve', '-ksp_type ' + ksp, '-pc_type ' + pc];
      if (pc === 'ilu') tokens.push('-pc_factor_levels 1');
      if (pc === 'asm') tokens.push('-pc_asm_overlap 1');
      if (ksp !== 'preonly') tokens.push('-ksp_rtol 1e-8');
      tokens.push('-ksp_converged_reason');

      return {
        status: status,
        badgeClass: badgeClass,
        badgeText: badgeText,
        note: note,
        tokens: tokens,
        cli: tokens.join(' ')
      };
    }

    function runCombo(matrixKey, ksp, pc) {
      var sys = getTestSystem(matrixKey);
      var pcObj = null;

      if (pc === 'none') {
        pcObj = null;
      } else if (pc === 'jacobi') {
        pcObj = K.buildJacobiPC(sys.csr);
      } else if (pc === 'lu') {
        var lu = K.luFactorSteps(sys.dense, { pivot: true, tol: 1e-14 });
        if (lu.breakdown) {
          return { converged: false, iterations: 0, residuals: [1.0], finalRelResidual: 1.0, reason: 'lu_breakdown' };
        }
        pcObj = { apply: function (v) { return K.luSolve(lu.L, lu.U, lu.P, v) || makeZeros(sys.n); } };
      } else if (pc === 'cholesky') {
        var chol = K.choleskyFactor(sys.dense);
        if (!chol.spd) {
          return { converged: false, iterations: 0, residuals: [1.0], finalRelResidual: 1.0, reason: chol.reason || 'not_spd' };
        }
        pcObj = { apply: function (v) { return K.choleskySolve(chol.L, v) || makeZeros(sys.n); } };
      } else if (pc === 'ilu') {
        var ilu = K.buildILUk(sys.csr, 1);
        if (ilu.breakdown) {
          return { converged: false, iterations: 0, residuals: [1.0], finalRelResidual: 1.0, reason: 'ilu_zero_pivot' };
        }
        pcObj = ilu;
      } else if (pc === 'asm') {
        pcObj = K.buildAdditiveSchwarzPC(sys.csr, 4, 1);
      } else if (pc === 'gamg') {
        if (!sys.mg) {
          return { converged: false, iterations: 0, residuals: [1.0], finalRelResidual: 1.0, reason: 'incompatible_operator' };
        }
        pcObj = sys.mg;
      }

      if (ksp === 'preonly') {
        var x1 = pcObj ? pcObj.apply(sys.b) : sys.b.slice();
        var rel = K.residualNorm(sys.csr, x1, sys.b).rel;
        var ok = Number.isFinite(rel) && rel <= TOL;
        return {
          x: x1,
          residuals: [1.0, Math.max(rel, 1e-16)],
          converged: ok,
          iterations: 1,
          finalRelResidual: rel,
          reason: ok ? 'converged' : 'preonly_inexact'
        };
      }
      if (ksp === 'cg') {
        return K.solveCG(sys.csr, sys.b, { precond: pcObj, maxIter: MAX_ITER, tol: TOL });
      }
      if (ksp === 'gmres') {
        return K.solveGMRES(sys.csr, sys.b, { precond: pcObj, side: 'right', restart: 30, maxIter: MAX_ITER, tol: TOL });
      }
      if (ksp === 'minres') {
        return K.solveMINRES(sys.csr, sys.b, { precond: pcObj, maxIter: MAX_ITER, tol: TOL });
      }
      return K.solveBiCGSTAB(sys.csr, sys.b, { precond: pcObj, maxIter: MAX_ITER, tol: TOL });
    }

    var cache = null;

    function recompute() {
      var rec = getRecommendation(state.matrix);
      var ksp = state.ksp;
      var pc = state.pc;

      var diag = diagnoseConfig(state.matrix, ksp, pc, rec);
      var userRes = runCombo(state.matrix, ksp, pc);
      var sameAsRec = ksp === rec.ksp && pc === rec.pc;
      var recRes = sameAsRec ? userRes : runCombo(state.matrix, rec.ksp, rec.pc);

      if (!userRes.converged && diag.status !== 'error') {
        var extraMsg = ' Solve ended: ' + userRes.reason + ' (' + safeSci(userRes.finalRelResidual, 1) + ').';
        if (diag.status === 'warn') {
          diag.note = diag.note + extraMsg;
        } else {
          diag.status = 'warn';
          diag.badgeClass = 'warn';
          diag.badgeText = 'Did Not Converge';
          diag.note = 'Solver ended with ' + userRes.reason + ' (residual ' + safeSci(userRes.finalRelResidual, 1) + ').';
        }
      }

      cache = {
        rec: rec,
        ksp: ksp,
        pc: pc,
        sameAsRec: sameAsRec,
        diag: diag,
        userRes: userRes,
        recRes: recRes
      };

      rawCliText = diag.cli;
      cliCode.innerHTML = '';
      diag.tokens.forEach(function (tok) {
        var span = document.createElement('span');
        span.className = 'nowrap';
        span.textContent = tok;
        cliCode.appendChild(span);
      });
      cliBadge.className = 'lab-badge-status is-' + diag.badgeClass;
      cliBadge.textContent = diag.badgeText;
    }

    function updateReadouts() {
      var d = cache.diag;
      var u = cache.userRes;
      shell.setReadout([
        { status: d.badgeClass, val: d.badgeText },
        { key: 'Iterations', val: fmtSolverStatus(u) },
        { key: '\u2016r_k\u2016 / \u2016b\u2016', val: safeSci(u.finalRelResidual, 1) }
      ]);
    }

    function getSolverProfile(ksp, pc) {
      if (ksp === 'cg') {
        return { requires: 'SPD A & SPD PC', ram: '4 vecs \u00b7 O(n)', work: '1 SpMV + 1 PC + 2 dots' };
      }
      if (ksp === 'minres') {
        return { requires: 'Sym. A & SPD PC', ram: '5 vecs \u00b7 O(n)', work: '1 SpMV + 1 PC + 2 dots' };
      }
      if (ksp === 'gmres') {
        return { requires: 'General A (m=30)', ram: 'm+2 vecs \u00b7 O(mn)', work: '1 SpMV + 1 PC + k dots' };
      }
      if (ksp === 'bcgs') {
        return { requires: 'General nonsym. A', ram: '6 vecs \u00b7 O(n)', work: '2 SpMVs + 2 PCs' };
      }
      return {
        requires: 'Direct PC (lu/chol.)',
        ram: 'Factor storage',
        work: (pc === 'lu' || pc === 'cholesky') ? '1 direct solve' : '1 PC apply'
      };
    }

    function drawPipeline(ctx, rect, pal) {
      var d = cache.diag;
      var u = cache.userRes;
      var statusColor = d.status === 'optimal'
        ? pal.teal
        : (d.status === 'valid' ? pal.blue : (d.status === 'warn' ? pal.amber : pal.cardinal));

      var matShort = state.matrix === 'spd'
        ? 'SPD (n=49)'
        : (state.matrix === 'nonsym' ? 'Nonsym \u03b3=1.2 (n=49)' : 'Indefinite (n=45)');

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(fitText(ctx, 'Pipeline \u00b7 ' + matShort, rect.w - 8), rect.x + 4, rect.y + 2);

      var cardR = {
        x: rect.x + 2,
        y: rect.y + 28,
        w: Math.max(120, rect.w - 4),
        h: Math.max(120, rect.h - 32)
      };

      ctx.fillStyle = pal.surface;
      ctx.fillRect(cardR.x, cardR.y, cardR.w, cardR.h);
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      ctx.strokeRect(cardR.x + 0.5, cardR.y + 0.5, cardR.w - 1, cardR.h - 1);

      var pcErr = d.status === 'error' && (
        (cache.pc === 'cholesky' && state.matrix !== 'spd') ||
        (cache.pc === 'ilu' && (state.matrix === 'indef' || cache.ksp === 'minres')) ||
        (cache.pc === 'gamg' && state.matrix === 'indef')
      );
      var kspErr = d.status === 'error' && !pcErr;

      var stages = [
        { title: 'Mat', sub: state.matrix, color: pal.blue },
        { title: 'PC', sub: cache.pc, color: pcErr ? pal.cardinal : (d.status === 'warn' ? pal.amber : pal.teal) },
        { title: 'KSP', sub: cache.ksp, color: kspErr ? pal.cardinal : (u.converged ? pal.teal : pal.amber) }
      ];

      var innerPad = 12;
      var boxTop = cardR.y + 12;
      var boxH = Math.min(56, Math.max(46, Math.round(cardR.h * 0.16)));
      var arrowW = 16;
      var boxW = Math.max(66, Math.floor((cardR.w - 2 * innerPad - 2 * arrowW) / 3));

      for (var i = 0; i < stages.length; i++) {
        var st = stages[i];
        var bx = cardR.x + innerPad + i * (boxW + arrowW);
        ctx.fillStyle = LK.withAlpha(st.color, 0.12);
        ctx.fillRect(bx, boxTop, boxW, boxH);
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bx + 0.5, boxTop + 0.5, boxW - 1, boxH - 1);

        ctx.font = F.monoBold;
        ctx.fillStyle = st.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(st.title, bx + boxW * 0.5, boxTop + 7);

        ctx.font = F.mono;
        ctx.fillStyle = pal.inkStrong;
        ctx.textBaseline = 'bottom';
        var sub = st.sub;
        while (sub.length > 4 && ctx.measureText(sub).width > boxW - 10) {
          sub = sub.slice(0, -1);
        }
        ctx.fillText(sub, bx + boxW * 0.5, boxTop + boxH - 7);

        if (i < stages.length - 1) {
          var ax1 = bx + boxW + 3;
          var ax2 = bx + boxW + arrowW - 3;
          var ay = boxTop + boxH * 0.5;
          LK.drawArrow(ctx, ax1, ay, ax2, ay, pal.axis, 2.0, 7);
        }
      }

      /* Middle: Compact auto-height diagnosis banner (never stretched into empty space) */
      var diagX = cardR.x + innerPad;
      var diagW = cardR.w - 2 * innerPad;
      var diagY = boxTop + boxH + 12;
      var diagLines = wrapTextLines(ctx, d.note, Math.max(80, diagW - 24), 2, F.sans);
      var diagH = 34 + Math.max(1, diagLines.length) * 20 + 10;

      ctx.fillStyle = LK.withAlpha(statusColor, 0.09);
      ctx.fillRect(diagX, diagY, diagW, diagH);
      ctx.strokeStyle = LK.withAlpha(statusColor, 0.55);
      ctx.lineWidth = 1;
      ctx.strokeRect(diagX + 0.5, diagY + 0.5, diagW - 1, diagH - 1);

      ctx.font = F.monoBold;
      ctx.fillStyle = statusColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(fitText(ctx, d.badgeText, diagW - 24), diagX + 12, diagY + 10);

      ctx.font = F.sans;
      ctx.fillStyle = pal.text;
      for (var dl = 0; dl < diagLines.length; dl++) {
        ctx.fillText(diagLines[dl], diagX + 12, diagY + 34 + dl * 20);
      }

      /* Bottom: Airy 3-row Solver Profile Table (+ Recommended row when suboptimal/incompatible) */
      var tableTop = diagY + diagH + 14;
      var tableBot = cardR.y + cardR.h - 10;
      var tableAvailH = tableBot - tableTop;

      if (tableAvailH >= 74) {
        var prof = getSolverProfile(cache.ksp, cache.pc);
        var rows = [
          { key: 'Requires', val: prof.requires, accent: null },
          { key: 'Krylov RAM', val: prof.ram, accent: null },
          { key: 'Work / Iter', val: prof.work, accent: null }
        ];
        if (!cache.sameAsRec) {
          rows.push({
            key: 'Recommended',
            val: '-ksp_type ' + cache.rec.ksp + ' -pc_type ' + cache.rec.pc,
            shortVal: cache.rec.ksp + ' + ' + cache.rec.pc,
            accent: pal.blue
          });
        }

        var showHeader = tableAvailH >= 138;
        var curY = tableTop;
        if (showHeader) {
          ctx.font = F.sansBold;
          ctx.fillStyle = pal.inkStrong;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText('Solver Profile', diagX + 2, curY);

          ctx.font = F.mono;
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'right';
          ctx.fillText(fitText(ctx, '-ksp_type ' + cache.ksp, diagW * 0.52), diagX + diagW - 2, curY);

          curY += 24;
          ctx.strokeStyle = pal.borderStrong;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(diagX, curY);
          ctx.lineTo(diagX + diagW, curY);
          ctx.stroke();
          curY += 4;
        }

        var rowsAvailH = Math.max(60, tableBot - curY);
        var rowH = Math.min(46, Math.max(24, Math.floor(rowsAvailH / rows.length)));

        for (var r = 0; r < rows.length; r++) {
          var row = rows[r];
          var ry = curY + r * rowH;
          if (ry + 20 > tableBot + 2) break;
          var rMidY = ry + rowH * 0.5;

          if (row.accent) {
            ctx.fillStyle = LK.withAlpha(row.accent, 0.08);
            ctx.fillRect(diagX, ry + 1, diagW, rowH - 2);
          }

          if (r > 0) {
            ctx.strokeStyle = pal.border;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(diagX, ry + 0.5);
            ctx.lineTo(diagX + diagW, ry + 0.5);
            ctx.stroke();
          }

          ctx.font = row.accent ? F.sansBold : F.sans;
          var keyStr = row.key;
          var keyW = ctx.measureText(keyStr).width;
          ctx.fillStyle = row.accent ? row.accent : pal.textMuted;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(keyStr, diagX + 6, rMidY);

          var valFont = row.accent ? F.monoBold : F.mono;
          ctx.font = valFont;
          var valMaxW = Math.max(48, diagW - keyW - 22);
          var valStr = row.val;
          if (row.shortVal && ctx.measureText(valStr).width > valMaxW) {
            valStr = row.shortVal;
          }
          ctx.fillStyle = row.accent ? row.accent : pal.inkStrong;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(fitText(ctx, valStr, valMaxW), diagX + diagW - 6, rMidY);
        }
      }

      ctx.restore();
    }

    function draw() {
      var pal = api.getPalette();
      var fit = fitStageCanvas(shell.stage, shell.canvas, 360, 580, 620);
      if (!fit.ctx) return;
      LK.clearCanvas(fit.ctx, fit.w, fit.h, pal);
      updateReadouts();

      var split = splitRect(fit.w, fit.h, fit.isStacked ? 0.48 : 0.39, fit.isStacked, 14);
      drawPipeline(fit.ctx, split.a, pal);

      var u = cache.userRes;
      var r = cache.recRes;
      var userColor = !u.converged
        ? pal.cardinal
        : (cache.diag.status === 'optimal' ? pal.teal : (cache.diag.status === 'warn' ? pal.amber : pal.teal));

      var series = [
        {
          label: 'Selected (' + cache.ksp + '+' + cache.pc + ')',
          values: u.residuals,
          color: userColor,
          lw: 2.8,
          marker: u.residuals.length <= 12
        }
      ];

      if (!cache.sameAsRec) {
        series.push({
          label: 'Recommended (' + cache.rec.ksp + '+' + cache.rec.pc + ')',
          values: r.residuals,
          color: pal.blue,
          dash: [6, 4],
          lw: 2.3,
          marker: r.residuals.length <= 12
        });
      }

      var maxLen = Math.max(10, u.residuals.length, r.residuals.length);
      var plot = LK.drawLogPlot(fit.ctx, split.b, series, pal, {
        title: 'Residual Convergence \u2016b \u2212 Ax_k\u2016\u2082 / \u2016b\u2016\u2082',
        xLabel: 'Iteration k',
        tol: TOL,
        tolLabel: 'rtol = 1e-8',
        legendPos: 'top',
        xMin: 0,
        xMax: Math.min(MAX_ITER, Math.max(12, maxLen)),
        yMaxExp: 1,
        yMinExp: -11
      });

      if (!u.converged) {
        var failLabel = u.reason === 'preonly_inexact'
          ? 'INEXACT (1 step only)'
          : 'FAILED: ' + u.reason;
        var uLast = u.residuals && u.residuals.length ? u.residuals[u.residuals.length - 1] : 1;
        var uLastY = Number.isFinite(uLast) && uLast > 0 ? plot.toY(uLast) : plot.plotRect.y + 8;
        var failY = (u.residuals && u.residuals.length > 6 && uLastY < plot.plotRect.y + 42)
          ? Math.min(plot.plotRect.y + plot.plotRect.h - 36, Math.max(plot.plotRect.y + 8, uLastY + 12))
          : plot.plotRect.y + 8;
        drawCanvasTag(fit.ctx, plot.plotRect.x + plot.plotRect.w - 8, failY, failLabel, pal.cardinal, pal, true);
      }
    }

    recompute();
    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); }
    };
  });
})();
