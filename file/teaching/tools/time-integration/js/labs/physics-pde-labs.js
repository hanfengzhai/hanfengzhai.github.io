(function () {
  'use strict';

  var EduDeck = (window.EduDeck = window.EduDeck || {});
  var LK = EduDeck.LabKit;
  var K = window.TimeIntKernels;

  if (!LK || !K || typeof EduDeck.registerLab !== 'function') {
    console.warn('physics-pde-labs.js: Missing EduDeck, LabKit, or TimeIntKernels.');
    return;
  }

  /* =========================================================================
   * Shared Canvas & Numerical Helpers (Strict >= 15px Font Floor)
   * ========================================================================= */

  function clearStage(ctx, w, h, pal) {
    ctx.save();
    ctx.fillStyle = pal.surface;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, Math.max(0, w - 1), Math.max(0, h - 1));
    ctx.restore();
  }

  function makeBox(panel, padL, padR, padT, padB) {
    var x = panel.x + padL;
    var y = panel.y + padT;
    var w = Math.max(40, panel.w - padL - padR);
    var h = Math.max(40, panel.h - padT - padB);
    return { x: x, y: y, w: w, h: h };
  }

  function drawPanelHeader(ctx, panel, pal, title, rightBadge) {
    ctx.save();
    ctx.font = LK.FONTS.title;
    ctx.fillStyle = pal.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    var titleW = ctx.measureText(title).width;
    ctx.fillText(title, panel.x + 10, panel.y + 6);
    if (rightBadge) {
      ctx.font = LK.FONTS.mono;
      var badgeW = ctx.measureText(rightBadge).width;
      if (titleW + badgeW + 28 <= panel.w) {
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(rightBadge, panel.x + panel.w - 10, panel.y + 7);
      }
    }
    ctx.restore();
  }

  function clipBox(ctx, box, drawFn) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    drawFn();
    ctx.restore();
  }

  function strokePolyline(ctx, xs, ys, ax, color, lw, dash) {
    if (!xs || !ys || xs.length < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.1;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (Array.isArray(dash) && dash.length) ctx.setLineDash(dash);
    ctx.beginPath();
    var started = false;
    for (var i = 0; i < xs.length; i++) {
      var xv = xs[i];
      var yv = ys[i];
      if (!Number.isFinite(xv) || !Number.isFinite(yv)) {
        started = false;
        continue;
      }
      var px = ax.toX(xv);
      var py = ax.toY(yv);
      if (!Number.isFinite(px) || !Number.isFinite(py) || Math.abs(px) > 1e5 || Math.abs(py) > 1e5) {
        started = false;
        continue;
      }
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

  function splitDualHorizontalOrStack(w, h, breakpoint, leftRatio, gap) {
    var bp = breakpoint || 560;
    var lr = typeof leftRatio === 'number' ? leftRatio : 0.5;
    var g = typeof gap === 'number' ? gap : 12;
    if (w >= bp) {
      var lw = Math.floor((w - g) * lr);
      var rw = w - g - lw;
      return {
        stacked: false,
        left: { x: 0, y: 0, w: lw, h: h },
        right: { x: lw + g, y: 0, w: rw, h: h }
      };
    }
    var th = Math.floor((h - g) * 0.5);
    var bh = h - g - th;
    return {
      stacked: true,
      left: { x: 0, y: 0, w: w, h: th },
      right: { x: 0, y: th + g, w: w, h: bh }
    };
  }

  function splitVertical(panel, topRatio, gap) {
    var g = typeof gap === 'number' ? gap : 8;
    var th = Math.floor((panel.h - g) * topRatio);
    var bh = Math.max(40, panel.h - g - th);
    return {
      top: { x: panel.x, y: panel.y, w: panel.w, h: th },
      bottom: { x: panel.x, y: panel.y + th + g, w: panel.w, h: bh }
    };
  }

  /**
   * Build cached offscreen image for |R(z)| <= 1 shading plus razor-sharp marching-squares contour.
   */
  function buildStabilityOverlayCanvas(grid, colorHex, alphaFill) {
    var nx = grid.nx;
    var ny = grid.ny;
    var vals = grid.values;
    var off = document.createElement('canvas');
    off.width = nx;
    off.height = ny;
    var octx = off.getContext('2d');
    var img = octx.createImageData(nx, ny);
    var data = img.data;
    var rgb = LK.parseColorRgb(colorHex);
    var aBase = Math.round(LK.clamp(alphaFill || 0.22, 0.04, 0.7) * 255);

    for (var py = 0; py < ny; py++) {
      var j = ny - 1 - py;
      var rowOff = j * nx;
      var pixRow = py * nx * 4;
      for (var i = 0; i < nx; i++) {
        var v = vals[rowOff + i];
        var idx = pixRow + i * 4;
        if (v <= 1.0 + 1e-6) {
          // Subtle gradient: stronger damping (smaller |R|) gets slightly richer tint
          var boost = 0.75 + 0.25 * (1.0 - LK.clamp(v, 0, 1));
          data[idx] = rgb[0];
          data[idx + 1] = rgb[1];
          data[idx + 2] = rgb[2];
          data[idx + 3] = Math.round(aBase * boost);
        } else {
          data[idx + 3] = 0;
        }
      }
    }
    octx.putImageData(img, 0, 0);
    return off;
  }

  function strokeStabilityContour(ctx, box, grid, ax, color, lw) {
    var nx = grid.nx;
    var ny = grid.ny;
    var xs = grid.xs;
    var ys = grid.ys;
    var vals = grid.values;

    function logVal(v) {
      if (!Number.isFinite(v) || v > 1e6) return Math.log(1e6);
      if (v <= 1e-6) return Math.log(1e-6);
      return Math.log(v);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();

    for (var j = 0; j < ny - 1; j++) {
      var y0 = ys[j];
      var y1 = ys[j + 1];
      var r0 = j * nx;
      var r1 = (j + 1) * nx;
      for (var i = 0; i < nx - 1; i++) {
        var f00 = logVal(vals[r0 + i]);
        var f10 = logVal(vals[r0 + i + 1]);
        var f11 = logVal(vals[r1 + i + 1]);
        var f01 = logVal(vals[r1 + i]);

        var c00 = f00 <= 0 ? 1 : 0;
        var c10 = f10 <= 0 ? 1 : 0;
        var c11 = f11 <= 0 ? 1 : 0;
        var c01 = f01 <= 0 ? 1 : 0;
        var mask = c00 | (c10 << 1) | (c11 << 2) | (c01 << 3);
        if (mask === 0 || mask === 15) continue;

        var x0 = xs[i];
        var x1 = xs[i + 1];
        var pts = [];

        if (c00 !== c10) {
          var t0 = f00 / (f00 - f10);
          pts.push([ax.toX(x0 + t0 * (x1 - x0)), ax.toY(y0)]);
        }
        if (c10 !== c11) {
          var t1 = f10 / (f10 - f11);
          pts.push([ax.toX(x1), ax.toY(y0 + t1 * (y1 - y0))]);
        }
        if (c11 !== c01) {
          var t2 = f01 / (f01 - f11);
          pts.push([ax.toX(x0 + t2 * (x1 - x0)), ax.toY(y1)]);
        }
        if (c01 !== c00) {
          var t3 = f00 / (f00 - f01);
          pts.push([ax.toX(x0), ax.toY(y0 + t3 * (y1 - y0))]);
        }

        if (pts.length === 2) {
          ctx.moveTo(pts[0][0], pts[0][1]);
          ctx.lineTo(pts[1][0], pts[1][1]);
        } else if (pts.length === 4) {
          var avg = 0.25 * (f00 + f10 + f11 + f01);
          if ((avg <= 0 && c00 === 1) || (avg > 0 && c00 === 0)) {
            ctx.moveTo(pts[0][0], pts[0][1]);
            ctx.lineTo(pts[3][0], pts[3][1]);
            ctx.moveTo(pts[1][0], pts[1][1]);
            ctx.lineTo(pts[2][0], pts[2][1]);
          } else {
            ctx.moveTo(pts[0][0], pts[0][1]);
            ctx.lineTo(pts[1][0], pts[1][1]);
            ctx.moveTo(pts[2][0], pts[2][1]);
            ctx.lineTo(pts[3][0], pts[3][1]);
          }
        }
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function setReadout(dom, id, text, color) {
    var r = dom.readouts[id];
    if (!r) return;
    r.val.textContent = text;
    r.val.style.color = color || '';
  }

  function fitLinearSlope(xs, ys) {
    if (xs.length < 2) return NaN;
    var n = xs.length;
    var mx = 0, my = 0;
    for (var i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
    mx /= n; my /= n;
    var sxx = 0, sxy = 0;
    for (var j = 0; j < n; j++) {
      var dx = xs[j] - mx;
      sxx += dx * dx;
      sxy += dx * (ys[j] - my);
    }
    return sxx > 1e-15 ? sxy / sxx : NaN;
  }

  /* =========================================================================
   * LAB 1 (Slide 11): irk-sdirk-lab
   * Implicit Runge-Kutta: Gauss-2, Radau IIA-2, SDIRK2, SDIRK3
   * ========================================================================= */

  EduDeck.registerLab('irk-sdirk-lab', function (mountEl, api) {
    var view = (api && api.config && api.config.view) || 'all';
    var S2G = K.constants.SDIRK2_GAMMA;
    var S2_TABLEAU = {
      A: [[S2G, 0], [1 - S2G, S2G]],
      b: [1 - S2G, S2G],
      c: [S2G, 1]
    };

    var METHODS = {
      gauss2: {
        id: 'gauss2',
        label: 'Gauss-2 (p=4)',
        short: 'Gauss-2',
        order: '4',
        stageOrder: '2',
        rInf: '+1.00 (A)',
        luPerStep: '1 (2d×2d)',
        scaling: '(sN)³',
        coupled: true,
        tableau: K.constants.GAUSS2_TABLEAU,
        colorKey: 'amber'
      },
      radau2: {
        id: 'radau2',
        label: 'Radau IIA-2 (p=3)',
        short: 'Radau IIA-2',
        order: '3',
        stageOrder: '2',
        rInf: '0.00 (L)',
        luPerStep: '1 (2d×2d)',
        scaling: '(sN)³',
        coupled: true,
        tableau: K.constants.RADAU2_TABLEAU,
        colorKey: 'teal'
      },
      sdirk2: {
        id: 'sdirk2',
        label: 'SDIRK2 (p=2)',
        short: 'SDIRK2',
        order: '2',
        stageOrder: '1',
        rInf: '0.00 (L)',
        luPerStep: '1 (d×d ×2)',
        scaling: 's·N³ (1 LU)',
        coupled: false,
        gamma: S2G,
        tableau: S2_TABLEAU,
        colorKey: 'blue'
      },
      sdirk3: {
        id: 'sdirk3',
        label: 'SDIRK3 (p=3)',
        short: 'SDIRK3',
        order: '3',
        stageOrder: '1',
        rInf: '0.00 (L)',
        luPerStep: '1 (d×d ×3)',
        scaling: 's·N³ (1 LU)',
        coupled: false,
        gamma: K.constants.SDIRK3_GAMMA,
        tableau: K.constants.SDIRK3_TABLEAU,
        colorKey: 'cardinal'
      }
    };
    var METHOD_ORDER = ['gauss2', 'radau2', 'sdirk2', 'sdirk3'];

    var defaultMethod = view === 'sdirk-cost' ? 'sdirk2' : (view === 'spectrum' ? 'gauss2' : 'radau2');
    var defaultLambdaDt = view === 'spectrum' ? -3.5 : (view === 'gauss-radau' ? -24.0 : -12.0);
    var state = {
      method: defaultMethod,
      grFocus: 'both',
      lambdaDt: defaultLambdaDt
    };

    var readoutDefs;
    if (view === 'spectrum') {
      readoutDefs = [
        { id: 'order', label: 'Order p', value: '4' },
        { id: 'stageOrder', label: 'Stage Order q', value: '2' },
        { id: 'rInf', label: 'R(-∞)', value: '+1.00' },
        { id: 'nodes', label: 'Nodes c_i', value: '0.21, 0.79' }
      ];
    } else if (view === 'gauss-radau') {
      readoutDefs = [
        { id: 'rGauss', label: '|R(λΔt)| Gauss', value: '--' },
        { id: 'rRadau', label: '|R(λΔt)| Radau', value: '--' },
        { id: 'infGauss', label: 'R(-∞) Gauss', value: '+1.00 (A)' },
        { id: 'infRadau', label: 'R(-∞) Radau', value: '0.00 (L)' }
      ];
    } else if (view === 'sdirk-cost') {
      readoutDefs = [
        { id: 'struct', label: 'Structure', value: 'Lower-Tri' },
        { id: 'scale', label: 'Solve Cost', value: 's·N³' },
        { id: 'lu', label: 'LU / Step', value: '1 (d×d ×2)' },
        { id: 'stageOrder', label: 'Stage Order q', value: '1' }
      ];
    } else {
      readoutDefs = [
        { id: 'order', label: 'Order p', value: '3' },
        { id: 'stageOrder', label: 'Stage Order q', value: '2' },
        { id: 'rInf', label: 'R(-∞)', value: '0.00' },
        { id: 'lu', label: 'LU / Step', value: '1 (2d×2d)' }
      ];
    }

    var dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: readoutDefs,
      sliders: [
        {
          id: 'lambdaDt',
          label: 'Stiff λΔt',
          min: -40,
          max: -1,
          step: 0.5,
          value: state.lambdaDt,
          format: function (v) { return LK.fmt(v, 1); }
        }
      ]
    });

    if (view === 'gauss-radau') {
      LK.createPillGroup(
        dom.toolbar,
        [
          { id: 'both', label: 'Compare Both' },
          { id: 'gauss2', label: 'Gauss-2 (p=4)' },
          { id: 'radau2', label: 'Radau IIA-2 (p=3)' }
        ],
        state.grFocus,
        function (id) {
          state.grFocus = id;
          draw();
        }
      );
    } else {
      LK.createPillGroup(
        dom.toolbar,
        METHOD_ORDER.map(function (id) { return { id: id, label: METHODS[id].label }; }),
        state.method,
        function (id) {
          state.method = id;
          draw();
        }
      );
    }

    dom.sliders.lambdaDt.input.addEventListener('input', function () {
      state.lambdaDt = parseFloat(this.value);
      dom.sliders.lambdaDt.valEl.textContent = LK.fmt(state.lambdaDt, 1);
      draw();
    });

    // Cached real |R(x)| curves for x in [-40, 0]
    var xAxisPts = [];
    for (var xi = 0; xi <= 200; xi++) xAxisPts.push(-40 + (40 * xi) / 200);
    var rCurves = {};
    METHOD_ORDER.forEach(function (id) {
      rCurves[id] = xAxisPts.map(function (x) {
        return K.stabilityFunction(id, x, 0).abs;
      });
    });

    // Cached 2D stability grids & theme-aware overlays
    var stabBounds = { xMin: -6.0, xMax: 6.0, yMin: -5.5, yMax: 5.5 };
    var gridCache = {};
    var overlayCache = {};

    function getStabGrid(id) {
      if (!gridCache[id]) {
        gridCache[id] = K.stabilityGrid(id, stabBounds, 88, 80);
      }
      return gridCache[id];
    }

    function getStabOverlay(id, pal) {
      var col = pal[METHODS[id].colorKey];
      var key = id + '|' + pal.theme + '|' + col;
      if (!overlayCache[key]) {
        overlayCache[key] = buildStabilityOverlayCanvas(getStabGrid(id), col, 0.22);
      }
      return overlayCache[key];
    }

    // Real Newton residual convergence on monotone stiff nonlinear ODE:
    //   y' = lambda * ((y - 0.5) + 0.25 * (y - 0.5)^3), dt = 1, y_n = 1.8
    var newtonCache = {};
    function computeNewtonConvergence(methodId, lambdaDt) {
      var key = methodId + '|' + lambdaDt.toFixed(2);
      if (newtonCache[key]) return newtonCache[key];

      var m = METHODS[methodId];
      var A = m.tableau.A;
      var s = A.length;
      var yn = 1.8;

      function f(y) {
        var d = y - 0.5;
        return lambdaDt * (d + 0.25 * d * d * d);
      }
      function df(y) {
        var d = y - 0.5;
        return lambdaDt * (1.0 + 0.75 * d * d);
      }

      var residuals = [];
      if (m.coupled) {
        // Coupled s x s full Newton solve for G(Y) = Y - yn*1 - A*F(Y) = 0
        var Y = new Array(s);
        for (var i = 0; i < s; i++) Y[i] = yn;
        for (var it = 0; it <= 6; it++) {
          var F = new Array(s);
          var G = new Array(s);
          var maxR = 0;
          for (var r = 0; r < s; r++) F[r] = f(Y[r]);
          for (var r2 = 0; r2 < s; r2++) {
            var sum = 0;
            for (var c = 0; c < s; c++) sum += A[r2][c] * F[c];
            G[r2] = Y[r2] - yn - sum;
            maxR = Math.max(maxR, Math.abs(G[r2]));
          }
          residuals.push(Math.max(maxR, 1e-15));
          if (maxR < 1e-14 || it === 6) break;
          var J = new Array(s);
          var negG = new Array(s);
          for (var jr = 0; jr < s; jr++) {
            J[jr] = new Array(s);
            negG[jr] = -G[jr];
            for (var jc = 0; jc < s; jc++) {
              J[jr][jc] = (jr === jc ? 1.0 : 0.0) - A[jr][jc] * df(Y[jc]);
            }
          }
          var sol = K.solveLinearSystem(J, negG);
          if (sol.singular) break;
          for (var u = 0; u < s; u++) Y[u] += sol.x[u];
        }
      } else {
        // SDIRK sequential stage solve (track final stage Newton residual with shared 1/(1 - gamma*df))
        var ks = new Array(s);
        var lastStageRes = [];
        for (var st = 0; st < s; st++) {
          var rhs = yn;
          for (var pr = 0; pr < st; pr++) rhs += A[st][pr] * ks[pr];
          var gamma = A[st][st];
          var yStage = yn;
          var stageRes = [];
          for (var iter = 0; iter <= 6; iter++) {
            var res = yStage - rhs - gamma * f(yStage);
            var absR = Math.abs(res);
            stageRes.push(Math.max(absR, 1e-15));
            if (absR < 1e-14 || iter === 6) break;
            var jDiag = 1.0 - gamma * df(yStage);
            yStage -= res / jDiag;
          }
          ks[st] = f(yStage);
          if (st === s - 1) lastStageRes = stageRes;
        }
        residuals = lastStageRes;
      }

      // Pad cleanly if converged early
      while (residuals.length < 6) residuals.push(1e-15);
      newtonCache[key] = residuals;
      return residuals;
    }

    function drawButcherPanel(ctx, panel, pal, m) {
      var col = pal[m.colorKey];
      drawPanelHeader(ctx, panel, pal, 'Butcher Matrix A', m.coupled ? 'Coupled sd×sd' : '1 LU (γ=' + LK.fmt(m.gamma, 3) + ')');

      var A = m.tableau.A;
      var s = A.length;
      var topY = panel.y + 32;
      var availH = Math.max(66, panel.h - 40);
      var availW = Math.max(150, panel.w - 20);
      var showSideInfo = availW >= s * 56 + 86;
      var gridAvailW = showSideInfo ? (availW - 84) : availW;
      var cellW = Math.min(Math.floor(gridAvailW / s), 68);
      var cellH = Math.min(Math.floor(availH / s), 48);
      var gridW = cellW * s;
      var gridH = cellH * s;
      var gx = panel.x + (showSideInfo ? 12 : Math.floor((panel.w - gridW) * 0.5));
      var gy = topY + Math.floor((availH - gridH) * 0.5);

      ctx.save();
      for (var r = 0; r < s; r++) {
        for (var c = 0; c < s; c++) {
          var val = A[r][c];
          var isZero = Math.abs(val) < 1e-12;
          var isDiag = r === c;
          var cx = gx + c * cellW;
          var cy = gy + r * cellH;

          if (isZero) {
            ctx.fillStyle = pal.surface2;
            ctx.fillRect(cx + 2, cy + 2, cellW - 4, cellH - 4);
            ctx.strokeStyle = pal.border;
            ctx.setLineDash([4, 3]);
            ctx.lineWidth = 1;
            ctx.strokeRect(cx + 2.5, cy + 2.5, cellW - 5, cellH - 5);
            ctx.setLineDash([]);
          } else {
            var fillA = isDiag && !m.coupled ? 0.32 : (m.coupled ? 0.24 : 0.14);
            ctx.fillStyle = LK.withAlpha(col, fillA);
            ctx.fillRect(cx + 2, cy + 2, cellW - 4, cellH - 4);
            ctx.strokeStyle = isDiag && !m.coupled ? col : LK.withAlpha(col, 0.72);
            ctx.lineWidth = isDiag && !m.coupled ? 2.0 : 1.2;
            ctx.strokeRect(cx + 2.5, cy + 2.5, cellW - 5, cellH - 5);
          }

          ctx.font = isDiag && !m.coupled ? LK.FONTS.monoBold : LK.FONTS.mono;
          ctx.fillStyle = isZero ? pal.textMuted : pal.text;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          var txt = isZero ? '0' : (isDiag && !m.coupled ? 'γ' : LK.fmt(val, 2));
          ctx.fillText(txt, cx + cellW * 0.5, cy + cellH * 0.5 + 0.5);
        }
      }

      // Compact structure annotation to the right of matrix
      var infoX = gx + gridW + 12;
      if (showSideInfo && infoX + 68 <= panel.x + panel.w) {
        var midY = gy + gridH * 0.5;
        ctx.font = LK.FONTS.monoBold;
        ctx.fillStyle = col;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(m.coupled ? 'Dense' : 'Triang.', infoX, midY - 12);
        ctx.font = LK.FONTS.mono;
        ctx.fillStyle = pal.textMuted;
        ctx.fillText(m.coupled ? (s + '×' + s + ' blk') : ('1 LU ×' + s), infoX, midY + 11);
      }
      ctx.restore();
    }

    function drawStabilityMini(ctx, panel, pal, m) {
      var col = pal[m.colorKey];
      drawPanelHeader(ctx, panel, pal, '|R(z)| ≤ 1 Region', 'A-Stable');

      var box = makeBox(panel, 58, 20, 38, 42);
      var grid = getStabGrid(m.id);
      var overlay = getStabOverlay(m.id, pal);

      var ax = LK.drawAxesGrid(ctx, box, [stabBounds.xMin, stabBounds.xMax], [stabBounds.yMin, stabBounds.yMax], pal, {
        xTicks: [-6, -3, 0, 3, 6],
        yTicks: [-4, 0, 4],
        xLabel: 'Re(z)',
        showGrid: true,
        showZeroAxes: true
      });

      ctx.save();
      ctx.drawImage(overlay, box.x, box.y, box.w, box.h);
      ctx.restore();
      strokeStabilityContour(ctx, box, grid, ax, col, 2.0);

      // Marker for current lambda*dt along negative real axis
      var xMark = LK.clamp(state.lambdaDt, stabBounds.xMin + 0.25, 0);
      var px = ax.toX(xMark);
      var py = ax.toY(0);
      ctx.save();
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.surface;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (state.lambdaDt < stabBounds.xMin) {
        LK.drawArrow(ctx, px + 16, py - 14, px + 1, py - 14, pal.cardinal, 1.8, 7);
      }
      ctx.restore();
    }

    function drawRealAxisR(ctx, panel, pal, activeM) {
      drawPanelHeader(ctx, panel, pal, '|R(x)| on x ∈ [-40, 0]');

      var legendItems = METHOD_ORDER.map(function (id) {
        var m = METHODS[id];
        return {
          label: m.short,
          color: pal[m.colorKey],
          active: id === activeM.id,
          lineWidth: id === activeM.id ? 2.8 : 1.6
        };
      });
      var leg = LK.drawLegendRow(ctx, legendItems, panel.x + 10, panel.y + 25, panel.w - 20, pal, { itemGap: 12, rowH: 20 });

      var box = makeBox(panel, 58, 20, Math.max(38, 28 + leg.height), 42);
      var ax = LK.drawAxesGrid(ctx, box, [-40, 0], [0, 1.15], pal, {
        xTicks: [-40, -30, -20, -10, 0],
        yTicks: [0, 0.5, 1.0],
        xLabel: 'x = λΔt',
        showGrid: true,
        showZeroAxes: false
      });

      // Reference line |R| = 1
      LK.drawDashed(ctx, box.x, ax.toY(1.0), box.x + box.w, ax.toY(1.0), pal.axis, [5, 4], 1.2);

      // Vertical marker at lambdaDt
      var xPix = ax.toX(state.lambdaDt);
      LK.drawDashed(ctx, xPix, box.y, xPix, box.y + box.h, LK.withAlpha(pal.textMuted, 0.55), [4, 4], 1.2);

      clipBox(ctx, box, function () {
        METHOD_ORDER.forEach(function (id) {
          if (id === activeM.id) return;
          var m = METHODS[id];
          strokePolyline(ctx, xAxisPts, rCurves[id], ax, LK.withAlpha(pal[m.colorKey], 0.35), 1.6);
        });
        strokePolyline(ctx, xAxisPts, rCurves[activeM.id], ax, pal[activeM.colorKey], 2.8);
      });

      // Active point dot + compact value pill
      var curR = K.stabilityFunction(activeM.id, state.lambdaDt, 0).abs;
      var py = ax.toY(LK.clamp(curR, 0, 1.15));
      ctx.save();
      ctx.fillStyle = pal[activeM.colorKey];
      ctx.beginPath();
      ctx.arc(xPix, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.surface;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      LK.drawLabelPill(
        ctx,
        '|R|=' + LK.fmt(curR, 3),
        xPix + (state.lambdaDt < -20 ? 52 : -52),
        py + (curR > 0.72 ? 20 : -18),
        pal,
        {
          font: LK.FONTS.mono,
          color: pal[activeM.colorKey],
          border: pal[activeM.colorKey],
          clampTo: box,
          clampPad: 6
        }
      );
    }

    function drawNewtonPanel(ctx, panel, pal, activeM) {
      var resArr = computeNewtonConvergence(activeM.id, state.lambdaDt);
      var col = pal[activeM.colorKey];
      drawPanelHeader(ctx, panel, pal, 'Newton Residual log₁₀‖G‖', 'λΔt=' + LK.fmt(state.lambdaDt, 1));

      var box = makeBox(panel, 58, 20, 38, 42);
      var ax = LK.drawAxesGrid(ctx, box, [0, 5], [-15, 3], pal, {
        xTicks: [0, 1, 2, 3, 4, 5],
        yTicks: [-15, -10, -5, 0],
        xLabel: 'Newton Iter m',
        showGrid: true,
        showZeroAxes: false
      });

      var xs = [];
      var ys = [];
      for (var i = 0; i < Math.min(6, resArr.length); i++) {
        xs.push(i);
        ys.push(LK.clamp(Math.log10(resArr[i]), -15, 3));
      }

      clipBox(ctx, box, function () {
        strokePolyline(ctx, xs, ys, ax, col, 2.5);
        ctx.save();
        for (var j = 0; j < xs.length; j++) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(ax.toX(xs[j]), ax.toY(ys[j]), 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    }

    var stiffTrajCache = {};
    function getGaussRadauTraj(lambdaDt) {
      var key = lambdaDt.toFixed(1);
      if (stiffTrajCache[key]) return stiffTrajCache[key];
      var dt = 0.2;
      var tEnd = 2.4;
      var lam = Math.max(1.0, Math.abs(lambdaDt) / dt);
      var ch = K.problems.curtissHirschfelder(lam);
      var gRun = K.integrateODE('gauss2', ch.f, 2.0, 0.0, tEnd, dt, { jac: ch.jac });
      var rRun = K.integrateODE('radau2', ch.f, 2.0, 0.0, tEnd, dt, { jac: ch.jac });
      var refT = [], refY = [];
      for (var i = 0; i <= 180; i++) {
        var ti = (tEnd * i) / 180;
        refT.push(ti);
        refY.push(ch.exact(ti, 2.0));
      }
      var res = { tEnd: tEnd, dt: dt, lam: lam, refT: refT, refY: refY, gauss: gRun, radau: rRun };
      var keys = Object.keys(stiffTrajCache);
      if (keys.length > 24) delete stiffTrajCache[keys[0]];
      stiffTrajCache[key] = res;
      return res;
    }

    function drawCollocationNodesBar(ctx, panel, pal, m) {
      var col = pal[m.colorKey];
      var cNodes = m.tableau.c;
      var bWts = m.tableau.b;
      var isRightAnchored = Math.abs(cNodes[cNodes.length - 1] - 1.0) < 1e-6;
      drawPanelHeader(ctx, panel, pal, 'Collocation Nodes c_i on [0, 1]', isRightAnchored ? 'c_s = 1 (Stiffly Acc.)' : 'Interior Gauss');

      var padL = 56;
      var padR = 28;
      var x0 = panel.x + padL;
      var x1 = panel.x + panel.w - padR;
      var spanW = Math.max(80, x1 - x0);
      var lineY = panel.y + Math.max(64, Math.floor(panel.h * 0.64));

      ctx.save();
      // Baseline [0, 1]
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(x0, lineY);
      ctx.lineTo(x1, lineY);
      ctx.stroke();

      // End ticks 0 and 1
      [0, 0.5, 1].forEach(function (tv) {
        var px = x0 + tv * spanW;
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px, lineY - 6);
        ctx.lineTo(px, lineY + 6);
        ctx.stroke();
        ctx.font = LK.FONTS.mono;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(tv === 0 ? '0' : (tv === 1 ? '1' : '0.5'), px, lineY + 8);
      });

      // Plot each collocation node c_i with subtle weight bar
      for (var i = 0; i < cNodes.length; i++) {
        var ci = cNodes[i];
        var pxN = x0 + ci * spanW;
        var bi = bWts[i];
        var stemH = Math.max(8, Math.min(18, Math.abs(bi) * 18));
        ctx.strokeStyle = LK.withAlpha(col, 0.7);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pxN, lineY);
        ctx.lineTo(pxN, lineY - stemH);
        ctx.stroke();

        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(pxN, lineY, 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.surface;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.font = LK.FONTS.monoBold;
        ctx.fillStyle = col;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(LK.fmt(ci, 2), pxN, lineY - stemH - 3);
      }
      ctx.restore();
    }

    function drawGaussRadauCompare(ctx, w, h, pal) {
      var rG = K.stabilityFunction('gauss2', state.lambdaDt, 0).abs;
      var rR = K.stabilityFunction('radau2', state.lambdaDt, 0).abs;
      setReadout(dom, 'rGauss', LK.fmt(rG, 3), pal.amber);
      setReadout(dom, 'rRadau', LK.fmt(rR, 3), pal.teal);
      setReadout(dom, 'infGauss', '+1.00 (A)', pal.amber);
      setReadout(dom, 'infRadau', '0.00 (L)', pal.teal);

      var cols = splitDualHorizontalOrStack(w, h, 560, 0.50, 10);
      if (!cols.stacked) {
        LK.drawDivider(ctx, cols.left.w + 5, 8, cols.left.w + 5, h - 8, pal);
      } else {
        LK.drawDivider(ctx, 8, cols.left.h + 5, w - 8, cols.left.h + 5, pal);
      }

      var showG = state.grFocus !== 'radau2';
      var showR = state.grFocus !== 'gauss2';

      // Left: |R(x)| on x in [-40, 0]
      drawPanelHeader(ctx, cols.left, pal, '|R(x)| Decay: Gauss vs Radau');
      var legL = LK.drawLegendRow(
        ctx,
        [
          { label: 'Gauss-2 (p=4)', color: pal.amber, active: showG },
          { label: 'Radau IIA-2 (p=3)', color: pal.teal, active: showR }
        ],
        cols.left.x + 10,
        cols.left.y + 26,
        cols.left.w - 20,
        pal,
        { itemGap: 14, rowH: 20 }
      );
      var boxL = makeBox(cols.left, 58, 20, Math.max(38, 28 + legL.height), 44);
      var axL = LK.drawAxesGrid(ctx, boxL, [-40, 0], [0, 1.15], pal, {
        xTicks: [-40, -30, -20, -10, 0],
        yTicks: [0, 0.25, 0.5, 0.75, 1.0],
        xLabel: 'x = λΔt',
        showGrid: true,
        showZeroAxes: false
      });

      LK.drawDashed(ctx, boxL.x, axL.toY(1.0), boxL.x + boxL.w, axL.toY(1.0), pal.axis, [5, 4], 1.2);
      var xPix = axL.toX(state.lambdaDt);
      LK.drawDashed(ctx, xPix, boxL.y, xPix, boxL.y + boxL.h, LK.withAlpha(pal.textMuted, 0.55), [4, 4], 1.2);

      clipBox(ctx, boxL, function () {
        strokePolyline(ctx, xAxisPts, rCurves.gauss2, axL, showG ? pal.amber : LK.withAlpha(pal.amber, 0.28), showG ? 2.8 : 1.5);
        strokePolyline(ctx, xAxisPts, rCurves.radau2, axL, showR ? pal.teal : LK.withAlpha(pal.teal, 0.28), showR ? 2.8 : 1.5);

        if (showG) {
          ctx.fillStyle = pal.amber;
          ctx.beginPath();
          ctx.arc(xPix, axL.toY(LK.clamp(rG, 0, 1.15)), 5.2, 0, Math.PI * 2);
          ctx.fill();
        }
        if (showR) {
          ctx.fillStyle = pal.teal;
          ctx.beginPath();
          ctx.arc(xPix, axL.toY(LK.clamp(rR, 0, 1.15)), 5.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      LK.drawLabelPill(ctx, 'R(-∞) = +1', boxL.x + 8, boxL.y + 16, pal, { align: 'left', font: LK.FONTS.mono, color: pal.amber, border: pal.amber, clampTo: boxL, clampPad: 4 });
      LK.drawLabelPill(ctx, 'R(-∞) = 0', boxL.x + 8, axL.toY(0.28), pal, { align: 'left', font: LK.FONTS.mono, color: pal.teal, border: pal.teal, clampTo: boxL, clampPad: 4 });

      // Right: Real Stiff Transient Damping Trajectory
      var tr = getGaussRadauTraj(state.lambdaDt);
      drawPanelHeader(ctx, cols.right, pal, 'Stiff Layer Damping y(t)', 'λΔt=' + LK.fmt(state.lambdaDt, 1));
      var legR = LK.drawLegendRow(
        ctx,
        [
          { label: 'Exact', color: pal.textMuted, dash: [5, 4] },
          { label: 'Gauss-2', color: pal.amber, active: showG },
          { label: 'Radau IIA', color: pal.teal, active: showR }
        ],
        cols.right.x + 10,
        cols.right.y + 26,
        cols.right.w - 20,
        pal,
        { itemGap: 12, rowH: 20 }
      );
      var boxR = makeBox(cols.right, 58, 20, Math.max(38, 28 + legR.height), 44);
      var axR = LK.drawAxesGrid(ctx, boxR, [0, tr.tEnd], [-1.1, 2.15], pal, {
        xTicks: [0, 0.6, 1.2, 1.8, 2.4],
        yTicks: [-1, 0, 1, 2],
        xLabel: 'Time t',
        showGrid: true,
        showZeroAxes: true
      });

      clipBox(ctx, boxR, function () {
        strokePolyline(ctx, tr.refT, tr.refY, axR, pal.textMuted, 1.8, [5, 4]);
        if (showG) {
          strokePolyline(ctx, tr.gauss.t, tr.gauss.y, axR, pal.amber, 2.5);
          ctx.save();
          ctx.fillStyle = pal.amber;
          for (var gi = 0; gi < tr.gauss.t.length; gi++) {
            ctx.beginPath();
            ctx.arc(axR.toX(tr.gauss.t[gi]), axR.toY(tr.gauss.y[gi]), 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        if (showR) {
          strokePolyline(ctx, tr.radau.t, tr.radau.y, axR, pal.teal, 2.5);
          ctx.save();
          ctx.fillStyle = pal.teal;
          for (var ri = 0; ri < tr.radau.t.length; ri++) {
            ctx.beginPath();
            ctx.arc(axR.toX(tr.radau.t[ri]), axR.toY(tr.radau.y[ri]), 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      });

      LK.drawLabelPill(
        ctx,
        'Radau damps fast mode',
        boxR.x + boxR.w - 8,
        boxR.y + 16,
        pal,
        { align: 'right', font: LK.FONTS.mono, color: pal.teal, border: pal.teal, clampTo: boxR, clampPad: 6 }
      );
    }

    function draw() {
      var pal = api.getPalette();
      var minH = view === 'all' ? 390 : 360;
      var stackH = view === 'all' ? 620 : 560;
      var fit = LK.fitCanvas(dom.canvas, minH, { breakpoint: 560, minH: stackH });
      if (!fit) return;
      var ctx = fit.ctx;
      var w = fit.w;
      var h = fit.h;

      clearStage(ctx, w, h, pal);

      if (view === 'gauss-radau') {
        drawGaussRadauCompare(ctx, w, h, pal);
        return;
      }

      var m = METHODS[state.method];
      var col = pal[m.colorKey];

      if (view === 'spectrum') {
        var cStr = m.tableau.c.map(function (v) { return LK.fmt(v, 2); }).join(', ');
        setReadout(dom, 'order', m.order, col);
        setReadout(dom, 'stageOrder', m.stageOrder, pal.text);
        setReadout(dom, 'rInf', m.rInf, m.id === 'gauss2' ? pal.amber : pal.teal);
        setReadout(dom, 'nodes', cStr, col);

        var rows = splitVertical({ x: 0, y: 0, w: w, h: h }, 0.33, 8);
        LK.drawDivider(ctx, 8, rows.top.h + 4, w - 8, rows.top.h + 4, pal);
        drawCollocationNodesBar(ctx, rows.top, pal, m);
        drawStabilityMini(ctx, rows.bottom, pal, m);
        return;
      }

      if (view === 'sdirk-cost') {
        setReadout(dom, 'struct', m.coupled ? 'Dense IRK' : 'Lower-Tri SDIRK', col);
        setReadout(dom, 'scale', m.scaling, m.coupled ? pal.amber : pal.teal);
        setReadout(dom, 'lu', m.luPerStep, m.coupled ? pal.text : pal.teal);
        setReadout(dom, 'stageOrder', m.stageOrder, pal.text);

        var colsCost = splitDualHorizontalOrStack(w, h, 560, 0.48, 10);
        if (!colsCost.stacked) {
          LK.drawDivider(ctx, colsCost.left.w + 5, 8, colsCost.left.w + 5, h - 8, pal);
        } else {
          LK.drawDivider(ctx, 8, colsCost.left.h + 5, w - 8, colsCost.left.h + 5, pal);
        }
        drawButcherPanel(ctx, colsCost.left, pal, m);
        drawNewtonPanel(ctx, colsCost.right, pal, m);
        return;
      }

      // Default 'all' view
      setReadout(dom, 'order', m.order, col);
      setReadout(dom, 'stageOrder', m.stageOrder, pal.text);
      setReadout(dom, 'rInf', m.rInf, m.id === 'gauss2' ? pal.amber : pal.teal);
      setReadout(dom, 'lu', m.luPerStep, m.coupled ? pal.text : pal.teal);

      var cols = splitDualHorizontalOrStack(w, h, 560, 0.44, 10);
      if (!cols.stacked) {
        LK.drawDivider(ctx, cols.left.w + 5, 8, cols.left.w + 5, h - 8, pal);
      } else {
        LK.drawDivider(ctx, 8, cols.left.h + 5, w - 8, cols.left.h + 5, pal);
      }

      var leftSplit = splitVertical(cols.left, 0.48, 8);
      var rightSplit = splitVertical(cols.right, 0.56, 8);

      drawButcherPanel(ctx, leftSplit.top, pal, m);
      drawStabilityMini(ctx, leftSplit.bottom, pal, m);
      drawRealAxisR(ctx, rightSplit.top, pal, m);
      drawNewtonPanel(ctx, rightSplit.bottom, pal, m);
    }

    draw();
    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 2 (Slide 12): symplectic-lab
   * Symplectic & Geometric Integrators (Kepler Orbit & Nonlinear Pendulum)
   * ========================================================================= */

  EduDeck.registerLab('symplectic-lab', function (mountEl, api) {
    var view = (api && api.config && api.config.view) || 'all';
    var state = {
      problem: view === 'phase' ? 'pendulum' : 'kepler',
      dt: view === 'phase' ? 0.20 : 0.14,
      orbits: view === 'energy' ? 15 : (view === 'phase' ? 8 : 10),
      active: {
        verlet: true,
        sympEuler: view !== 'phase',
        rk4: true,
        febe: view === 'phase'
      }
    };

    var readoutDefs = view === 'phase'
      ? [
          { id: 'detV', label: 'det(Φ) Verlet', value: '1.0000' },
          { id: 'detR', label: 'det(Φ) RK4', value: '--' },
          { id: 'dhVerlet', label: 'max |ΔH| (Verlet)', value: '--' },
          { id: 'steps', label: 'Steps', value: '--' }
        ]
      : [
          { id: 'dhVerlet', label: 'max |ΔH| (Verlet)', value: '--' },
          { id: 'dhRk4', label: 'max |ΔH| (RK4)', value: '--' },
          { id: 'detPhi', label: 'Area det(Φ)', value: '1.0000' },
          { id: 'steps', label: 'Steps', value: '--' }
        ];

    var dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: readoutDefs,
      sliders: [
        {
          id: 'dt',
          label: 'Step Δt',
          min: 0.04,
          max: 0.35,
          step: 0.01,
          value: state.dt,
          format: function (v) { return LK.fmt(v, 2); }
        },
        {
          id: 'orbits',
          label: 'Orbits / T',
          min: 3,
          max: 25,
          step: 1,
          value: state.orbits,
          format: function (v) { return String(Math.round(v)); }
        }
      ]
    });

    LK.createPillGroup(
      dom.toolbar,
      [
        { id: 'kepler', label: 'Kepler Orbit' },
        { id: 'pendulum', label: 'Nonlinear Pendulum' }
      ],
      state.problem,
      function (id) {
        state.problem = id;
        draw();
      }
    );

    LK.createToggleRow(
      dom.toolbar,
      [
        { id: 'verlet', label: 'Verlet', color: 'teal', active: state.active.verlet },
        { id: 'sympEuler', label: 'Symp. Euler', color: 'blue', active: state.active.sympEuler },
        { id: 'rk4', label: 'RK4', color: 'amber', active: state.active.rk4 },
        { id: 'febe', label: 'FE / BE', color: 'cardinal', active: state.active.febe }
      ],
      function (nextState) {
        state.active = nextState;
        draw();
      },
      { minActive: 1, ariaLabel: 'Symplectic integrators' }
    );

    dom.sliders.dt.input.addEventListener('input', function () {
      state.dt = parseFloat(this.value);
      dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 2);
      draw();
    });
    dom.sliders.orbits.input.addEventListener('input', function () {
      state.orbits = parseInt(this.value, 10);
      dom.sliders.orbits.valEl.textContent = String(state.orbits);
      draw();
    });

    var cache = {};
    function getRuns() {
      var key = state.problem + '|' + state.dt.toFixed(3) + '|' + state.orbits + '|' + (state.active.febe ? '1' : '0');
      if (cache[key]) return cache[key];

      var sys = state.problem === 'kepler' ? K.problems.kepler(0.5) : K.problems.pendulum();
      var period = state.problem === 'kepler' ? sys.period : 8.63;
      var tEnd = state.orbits * period;

      var verlet = K.integrateHamiltonian('stormer-verlet', sys, sys.q0, sys.p0, tEnd, state.dt);
      var sympEuler = K.integrateHamiltonian('symplectic-euler', sys, sys.q0, sys.p0, tEnd, state.dt);
      var rk4 = K.integrateHamiltonian('rk4', sys, sys.q0, sys.p0, tEnd, state.dt);
      var fe = state.active.febe ? K.integrateHamiltonian('fe', sys, sys.q0, sys.p0, tEnd, state.dt) : null;
      var be = state.active.febe ? K.integrateHamiltonian('be', sys, sys.q0, sys.p0, Math.min(tEnd, period * 6), state.dt) : null;

      var res = { sys: sys, tEnd: tEnd, verlet: verlet, sympEuler: sympEuler, rk4: rk4, fe: fe, be: be };
      // Limit cache size
      var keys = Object.keys(cache);
      if (keys.length > 24) delete cache[keys[0]];
      cache[key] = res;
      return res;
    }

    function maxAbsArr(arr) {
      var m = 0;
      for (var i = 0; i < arr.length; i++) {
        var a = Math.abs(arr[i]);
        if (Number.isFinite(a) && a > m) m = a;
      }
      return m;
    }

    function draw() {
      var pal = api.getPalette();
      var fit = LK.fitCanvas(dom.canvas, 360, view === 'all' ? { breakpoint: 560, minH: 560 } : undefined);
      if (!fit) return;
      var ctx = fit.ctx;
      var w = fit.w;
      var h = fit.h;

      clearStage(ctx, w, h, pal);
      var runs = getRuns();
      var isKepler = state.problem === 'kepler';

      var dhV = maxAbsArr(runs.verlet.dH);
      var dhR = maxAbsArr(runs.rk4.dH);
      var detV = runs.verlet.phaseAreaRatio[runs.verlet.phaseAreaRatio.length - 1];
      var detR = runs.rk4.phaseAreaRatio[runs.rk4.phaseAreaRatio.length - 1];

      if (view === 'phase') {
        setReadout(dom, 'detV', LK.fmt(detV, 4), pal.teal);
        setReadout(dom, 'detR', runs.rk4.diverged ? 'Diverged' : LK.fmt(detR, 4), runs.rk4.diverged ? pal.cardinal : pal.amber);
        setReadout(dom, 'dhVerlet', LK.fmtSci(dhV), pal.teal);
        setReadout(dom, 'steps', String(runs.verlet.steps), pal.text);
      } else {
        setReadout(dom, 'dhVerlet', LK.fmtSci(dhV), pal.teal);
        setReadout(dom, 'dhRk4', runs.rk4.diverged ? 'Diverged' : LK.fmtSci(dhR), runs.rk4.diverged ? pal.cardinal : pal.amber);
        setReadout(
          dom,
          'detPhi',
          state.active.verlet ? LK.fmt(detV, 4) : (state.active.rk4 ? LK.fmt(detR, 3) : '1.0000'),
          state.active.verlet ? pal.teal : pal.amber
        );
        setReadout(dom, 'steps', String(runs.verlet.steps), pal.text);
      }

      // Legend items shared across plots
      var legendItems = [];
      if (state.active.verlet) legendItems.push({ label: 'Verlet', color: pal.teal });
      if (state.active.sympEuler) legendItems.push({ label: 'Symp-E', color: pal.blue });
      if (state.active.rk4) legendItems.push({ label: 'RK4', color: pal.amber });
      if (state.active.febe) {
        legendItems.push({ label: 'FE', color: pal.cardinal, dash: [5, 3] });
        legendItems.push({ label: 'BE', color: pal.textMuted, dash: [2, 3] });
      }

      function drawPhasePanel(panel) {
        drawPanelHeader(ctx, panel, pal, isKepler ? 'Kepler Orbit (q₁, q₂)' : 'Phase Portrait (q, p)', view === 'phase' ? ('Δt=' + LK.fmt(state.dt, 2)) : '');
        var legL = LK.drawLegendRow(ctx, legendItems, panel.x + 10, panel.y + 26, panel.w - 20, pal, { itemGap: 14, rowH: 20 });
        var boxL = makeBox(panel, 58, 20, Math.max(38, 28 + legL.height), 42);

        var xRangeL, yRangeL;
        if (isKepler) {
          var cx = -0.5;
          var spanY = 2.6;
          var spanX = Math.max(2.9, spanY * (boxL.w / Math.max(40, boxL.h)));
          var halfX = spanX * 0.5;
          var halfY = (spanX * boxL.h / Math.max(40, boxL.w)) * 0.5;
          xRangeL = [cx - halfX, cx + halfX];
          yRangeL = [-halfY, halfY];
        } else {
          xRangeL = [-2.8, 2.8];
          yRangeL = [-2.4, 2.4];
        }

        var axL = LK.drawAxesGrid(ctx, boxL, xRangeL, yRangeL, pal, {
          xTicks: 5,
          yTicks: 5,
          xLabel: isKepler ? 'q₁' : 'q',
          showGrid: true,
          showZeroAxes: true
        });

        function extractXY(run) {
          var xs = new Array(run.q.length);
          var ys = new Array(run.q.length);
          for (var i = 0; i < run.q.length; i++) {
            xs[i] = run.q[i][0];
            ys[i] = isKepler ? run.q[i][1] : run.p[i][0];
          }
          return { xs: xs, ys: ys };
        }

        clipBox(ctx, boxL, function () {
          if (isKepler) {
            var exX = [], exY = [];
            var ecc = 0.5;
            for (var k = 0; k <= 180; k++) {
              var th = (2 * Math.PI * k) / 180;
              var r = (1 - ecc * ecc) / (1 + ecc * Math.cos(th));
              exX.push(r * Math.cos(th));
              exY.push(r * Math.sin(th));
            }
            strokePolyline(ctx, exX, exY, axL, LK.withAlpha(pal.textMuted, 0.45), 1.4, [4, 4]);
            ctx.save();
            ctx.fillStyle = pal.amber;
            ctx.beginPath();
            ctx.arc(axL.toX(0), axL.toY(0), 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          if (state.active.febe && runs.be) {
            var beXY = extractXY(runs.be);
            strokePolyline(ctx, beXY.xs, beXY.ys, axL, pal.textMuted, 1.6, [3, 3]);
          }
          if (state.active.febe && runs.fe) {
            var feXY = extractXY(runs.fe);
            strokePolyline(ctx, feXY.xs, feXY.ys, axL, pal.cardinal, 1.8, [5, 3]);
          }
          if (state.active.rk4) {
            var rXY = extractXY(runs.rk4);
            strokePolyline(ctx, rXY.xs, rXY.ys, axL, pal.amber, 2.0);
          }
          if (state.active.sympEuler) {
            var sXY = extractXY(runs.sympEuler);
            strokePolyline(ctx, sXY.xs, sXY.ys, axL, LK.withAlpha(pal.blue, 0.85), 1.8);
          }
          if (state.active.verlet) {
            var vXY = extractXY(runs.verlet);
            strokePolyline(ctx, vXY.xs, vXY.ys, axL, pal.teal, 2.3);
          }
        });

        if (view === 'phase' && state.active.verlet) {
          LK.drawLabelPill(
            ctx,
            'Area det(Φ) = 1.000',
            boxL.x + boxL.w - 8,
            boxL.y + 18,
            pal,
            { align: 'right', font: LK.FONTS.mono, color: pal.teal, border: pal.teal, clampTo: boxL, clampPad: 6 }
          );
        }
      }

      function drawEnergyPanel(panel, showLegend) {
        drawPanelHeader(ctx, panel, pal, 'Energy Error ΔH(t) = H(t) - H(0)', showLegend ? (state.orbits + ' orbits') : '');
        var padTop = 38;
        if (showLegend) {
          var legE = LK.drawLegendRow(ctx, legendItems, panel.x + 10, panel.y + 26, panel.w - 20, pal, { itemGap: 14, rowH: 20 });
          padTop = Math.max(38, 28 + legE.height);
        }
        var boxR = makeBox(panel, 78, 20, padTop, 42);

        var yMax = 0;
        if (state.active.verlet) yMax = Math.max(yMax, dhV);
        if (state.active.sympEuler) yMax = Math.max(yMax, maxAbsArr(runs.sympEuler.dH));
        if (state.active.rk4 && !runs.rk4.diverged) yMax = Math.max(yMax, Math.min(dhR, 1.5));
        if (yMax < 1e-6) {
          yMax = Math.max(dhV, Math.min(dhR, 1.0), 0.05);
        }
        var yLim = yMax * 1.25;

        var axR = LK.drawAxesGrid(ctx, boxR, [0, runs.tEnd], [-yLim, yLim], pal, {
          xTicks: 5,
          yTicks: 5,
          xLabel: 'Time t',
          yFormat: function (v) {
            if (Math.abs(v) < 1e-12) return '0';
            return Math.abs(yLim) < 0.02 ? v.toExponential(1) : LK.fmt(v, yLim < 0.2 ? 3 : 2);
          },
          showGrid: true,
          showZeroAxes: true
        });

        clipBox(ctx, boxR, function () {
          if (view === 'energy' && state.active.verlet && dhV > 0 && dhV < yLim) {
            LK.drawDashed(ctx, boxR.x, axR.toY(dhV), boxR.x + boxR.w, axR.toY(dhV), LK.withAlpha(pal.teal, 0.45), [4, 4], 1.1);
            LK.drawDashed(ctx, boxR.x, axR.toY(-dhV), boxR.x + boxR.w, axR.toY(-dhV), LK.withAlpha(pal.teal, 0.45), [4, 4], 1.1);
          }
          if (state.active.febe && runs.be) {
            strokePolyline(ctx, runs.be.t, runs.be.dH, axR, pal.textMuted, 1.6, [3, 3]);
          }
          if (state.active.febe && runs.fe) {
            strokePolyline(ctx, runs.fe.t, runs.fe.dH, axR, pal.cardinal, 1.9, [5, 3]);
          }
          if (state.active.sympEuler) {
            strokePolyline(ctx, runs.sympEuler.t, runs.sympEuler.dH, axR, LK.withAlpha(pal.blue, 0.85), 1.8);
          }
          if (state.active.rk4) {
            strokePolyline(ctx, runs.rk4.t, runs.rk4.dH, axR, pal.amber, 2.2);
          }
          if (state.active.verlet) {
            strokePolyline(ctx, runs.verlet.t, runs.verlet.dH, axR, pal.teal, 2.4);
          }
        });

        if (state.active.verlet) {
          LK.drawLabelPill(
            ctx,
            view === 'energy' ? 'Shadow H bounded' : 'Verlet bounded',
            boxR.x + boxR.w - 6,
            boxR.y + 16,
            pal,
            { align: 'right', font: LK.FONTS.mono, color: pal.teal, border: pal.teal, clampTo: boxR, clampPad: 6 }
          );
        }
      }

      if (view === 'phase') {
        drawPhasePanel({ x: 0, y: 0, w: w, h: h });
        return;
      }
      if (view === 'energy') {
        drawEnergyPanel({ x: 0, y: 0, w: w, h: h }, true);
        return;
      }

      var cols = splitDualHorizontalOrStack(w, h, 560, 0.48, 10);
      if (!cols.stacked) {
        LK.drawDivider(ctx, cols.left.w + 5, 8, cols.left.w + 5, h - 8, pal);
      } else {
        LK.drawDivider(ctx, 8, cols.left.h + 5, w - 8, cols.left.h + 5, pal);
      }
      drawPhasePanel(cols.left);
      drawEnergyPanel(cols.right, false);
    }

    draw();
    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 3 (Slide 13): newmark-hht-lab
   * Second-Order Structural Dynamics: Newmark-beta & HHT-alpha
   * ========================================================================= */

  EduDeck.registerLab('newmark-hht-lab', function (mountEl, api) {
    var view = (api && api.config && api.config.view) || 'all';
    var PRESETS = {
      'avg-accel': { label: 'Avg. Accel (β=¼, γ=½)', beta: 0.25, gamma: 0.5, alpha: 0.0, isHht: false },
      'central-diff': { label: 'Central Diff (β=0, γ=½)', beta: 0.0, gamma: 0.5, alpha: 0.0, isHht: false },
      'lin-accel': { label: 'Linear Accel (β=⅙, γ=½)', beta: 1 / 6, gamma: 0.5, alpha: 0.0, isHht: false },
      'damped-nm': { label: 'Damped (γ=0.6)', beta: 0.3025, gamma: 0.6, alpha: 0.0, isHht: false },
      'hht-alpha': { label: 'HHT-α', beta: 0.36, gamma: 0.7, alpha: -0.20, isHht: true },
      'hht-30': { label: 'HHT-α (α=-0.3)', beta: 0.4225, gamma: 0.8, alpha: -0.30, isHht: true }
    };

    var isNewmarkView = view === 'newmark';
    var isHhtView = view === 'hht';

    var state = {
      preset: isNewmarkView ? 'avg-accel' : 'hht-alpha',
      alpha: isNewmarkView ? 0.0 : -0.20,
      gamma: isNewmarkView ? 0.50 : 0.70,
      beta: isNewmarkView ? 0.25 : 0.36,
      dt: 0.14
    };

    var sliderDefs;
    if (isNewmarkView) {
      sliderDefs = [
        {
          id: 'beta',
          label: 'Newmark β',
          min: 0.00,
          max: 0.50,
          step: 0.025,
          value: state.beta,
          format: function (v) { return LK.fmt(v, 3); }
        },
        {
          id: 'gamma',
          label: 'Newmark γ',
          min: 0.50,
          max: 0.85,
          step: 0.025,
          value: state.gamma,
          format: function (v) { return LK.fmt(v, 3); }
        }
      ];
    } else if (isHhtView) {
      sliderDefs = [
        {
          id: 'alpha',
          label: 'HHT α',
          min: -0.33,
          max: 0.0,
          step: 0.01,
          value: state.alpha,
          format: function (v) { return LK.fmt(v, 2); }
        },
        {
          id: 'dt',
          label: 'Step Δt',
          min: 0.02,
          max: 0.40,
          step: 0.01,
          value: state.dt,
          format: function (v) { return LK.fmt(v, 2); }
        }
      ];
    } else {
      sliderDefs = [
        {
          id: 'alpha',
          label: 'HHT α',
          min: -0.33,
          max: 0.0,
          step: 0.01,
          value: state.alpha,
          format: function (v) { return LK.fmt(v, 2); }
        },
        {
          id: 'gamma',
          label: 'Newmark γ',
          min: 0.50,
          max: 0.80,
          step: 0.02,
          value: state.gamma,
          format: function (v) { return LK.fmt(v, 2); }
        },
        {
          id: 'dt',
          label: 'Step Δt',
          min: 0.02,
          max: 0.40,
          step: 0.01,
          value: state.dt,
          format: function (v) { return LK.fmt(v, 2); }
        }
      ];
    }

    var dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'rhoInf', label: 'ρ_∞', value: isNewmarkView ? '1.000' : '0.667' },
        { id: 'stable', label: 'Uncond. Stable?', value: 'Yes' },
        { id: 'crit', label: '2β - γ', value: isNewmarkView ? '0.000' : '0.020' },
        { id: 'perErr', label: isNewmarkView ? 'Period Err (Ω=1)' : 'Period Err', value: '--' }
      ],
      sliders: sliderDefs
    });

    var presetPills = isNewmarkView
      ? [
          { id: 'avg-accel', label: 'Avg. Accel (β=1/4, γ=1/2)' },
          { id: 'central-diff', label: 'Central Diff (β=0, γ=1/2)' },
          { id: 'lin-accel', label: 'Linear Accel (β=1/6, γ=1/2)' },
          { id: 'damped-nm', label: 'Damped (γ=0.6)' }
        ]
      : (isHhtView
        ? [
            { id: 'hht-alpha', label: 'HHT-α (α=-0.2)' },
            { id: 'hht-30', label: 'HHT-α (α=-0.3)' },
            { id: 'avg-accel', label: 'Avg. Accel (α=0)' },
            { id: 'central-diff', label: 'Central Diff' }
          ]
        : [
            { id: 'avg-accel', label: 'Avg. Accel (β=1/4, γ=1/2)' },
            { id: 'central-diff', label: 'Central Diff (β=0, γ=1/2)' },
            { id: 'lin-accel', label: 'Linear Accel (β=1/6, γ=1/2)' },
            { id: 'hht-alpha', label: 'HHT-α' }
          ]);

    var pillCtrl = LK.createPillGroup(
      dom.toolbar,
      presetPills,
      state.preset,
      function (id) {
        applyPreset(id);
        draw();
      }
    );

    function syncSlidersUI() {
      if (dom.sliders.alpha) {
        dom.sliders.alpha.input.value = String(state.alpha);
        dom.sliders.alpha.valEl.textContent = LK.fmt(state.alpha, 2);
      }
      if (dom.sliders.beta) {
        dom.sliders.beta.input.value = String(LK.clamp(state.beta, 0, 0.5));
        dom.sliders.beta.valEl.textContent = LK.fmt(state.beta, 3);
      }
      if (dom.sliders.gamma) {
        var gMax = isNewmarkView ? 0.85 : 0.80;
        dom.sliders.gamma.input.value = String(LK.clamp(state.gamma, 0.5, gMax));
        dom.sliders.gamma.valEl.textContent = LK.fmt(state.gamma, isNewmarkView ? 3 : 2);
      }
      if (dom.sliders.dt) {
        dom.sliders.dt.input.value = String(state.dt);
        dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 2);
      }
    }

    function applyPreset(id) {
      state.preset = id;
      var p = PRESETS[id];
      if (p.isHht) {
        state.alpha = id === 'hht-30' ? -0.30 : (state.alpha >= -0.01 || id === 'hht-alpha' ? p.alpha : state.alpha);
        var hht = K.hhtAlphaParams(state.alpha);
        state.beta = hht.beta;
        state.gamma = hht.gamma;
      } else {
        state.alpha = 0.0;
        state.beta = p.beta;
        state.gamma = p.gamma;
      }
      syncSlidersUI();
    }

    if (dom.sliders.alpha) {
      dom.sliders.alpha.input.addEventListener('input', function () {
        state.alpha = parseFloat(this.value);
        state.preset = 'hht-alpha';
        pillCtrl.setActive('hht-alpha');
        var hht = K.hhtAlphaParams(state.alpha);
        state.beta = hht.beta;
        state.gamma = hht.gamma;
        syncSlidersUI();
        draw();
      });
    }

    if (dom.sliders.beta) {
      dom.sliders.beta.input.addEventListener('input', function () {
        state.beta = parseFloat(this.value);
        state.alpha = 0.0;
        syncSlidersUI();
        draw();
      });
    }

    if (dom.sliders.gamma) {
      dom.sliders.gamma.input.addEventListener('input', function () {
        var g = parseFloat(this.value);
        if (state.preset === 'hht-alpha' || state.preset === 'hht-30') {
          state.alpha = LK.clamp(0.5 - g, -0.33, 0.0);
          var hht = K.hhtAlphaParams(state.alpha);
          state.beta = hht.beta;
          state.gamma = hht.gamma;
        } else {
          state.gamma = g;
          state.alpha = 0.0;
        }
        syncSlidersUI();
        draw();
      });
    }

    if (dom.sliders.dt) {
      dom.sliders.dt.input.addEventListener('input', function () {
        state.dt = parseFloat(this.value);
        dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 2);
        draw();
      });
    }

    var W_LOW = 1.5;
    var W_HIGH = 24.0;
    var omegaGrid = [];
    for (var oi = 0; oi <= 160; oi++) omegaGrid.push((10.0 * oi) / 160);

    var specCache = {};
    function getSpectralCurves(useHht, alpha, beta, gamma) {
      var key = (useHht ? 'hht' : 'nm') + '|' + alpha.toFixed(3) + '|' + beta.toFixed(4) + '|' + gamma.toFixed(3);
      if (specCache[key]) return specCache[key];

      var rhos = new Array(omegaGrid.length);
      var perErrs = new Array(omegaGrid.length);
      var avgPerErrs = new Array(omegaGrid.length);

      for (var i = 0; i < omegaGrid.length; i++) {
        var O = omegaGrid[i];
        var res = useHht
          ? K.newmarkAmplificationMatrix(O, 0.0, beta, gamma, { alpha: alpha })
          : K.newmarkAmplificationMatrix(O, 0.0, beta, gamma);
        rhos[i] = res.rho;
        perErrs[i] = Number.isFinite(res.periodError) ? res.periodError * 100.0 : NaN;

        var avgR = K.newmarkAmplificationMatrix(O, 0.0, 0.25, 0.5);
        avgPerErrs[i] = Number.isFinite(avgR.periodError) ? avgR.periodError * 100.0 : NaN;
      }

      var infRes = useHht
        ? K.hhtAlphaParams(alpha).rhoInf
        : K.newmarkAmplificationMatrix(1e4, 0.0, beta, gamma).rho;

      var out = { rhos: rhos, perErrs: perErrs, avgPerErrs: avgPerErrs, rhoInf: infRes };
      var keys = Object.keys(specCache);
      if (keys.length > 32) delete specCache[keys[0]];
      specCache[key] = out;
      return out;
    }

    function draw() {
      var pal = api.getPalette();
      var fit = LK.fitCanvas(dom.canvas, view === 'all' ? 390 : 360, { breakpoint: 560, minH: view === 'all' ? 620 : 560 });
      if (!fit) return;
      var ctx = fit.ctx;
      var w = fit.w;
      var h = fit.h;

      clearStage(ctx, w, h, pal);

      var useHht = !isNewmarkView && (state.preset === 'hht-alpha' || state.preset === 'hht-30');
      var spec = getSpectralCurves(useHht, state.alpha, state.beta, state.gamma);
      var twoBetaMinusGamma = 2.0 * state.beta - state.gamma;
      var isUncond = useHht
        ? (state.alpha >= -1 / 3 - 1e-6 && state.alpha <= 1e-6)
        : (state.gamma >= 0.5 - 1e-9 && twoBetaMinusGamma >= -1e-9);

      var omega1Dt = W_LOW * state.dt;
      var omega2Dt = W_HIGH * state.dt;
      var diagOmega = isNewmarkView ? 1.0 : omega1Dt;
      var lowDiag = useHht
        ? K.newmarkAmplificationMatrix(diagOmega, 0.0, state.beta, state.gamma, { alpha: state.alpha })
        : K.newmarkAmplificationMatrix(diagOmega, 0.0, state.beta, state.gamma);

      setReadout(dom, 'rhoInf', spec.rhoInf > 10 ? '∞ (Unst.)' : LK.fmt(spec.rhoInf, 3), spec.rhoInf <= 1.0001 ? pal.teal : pal.cardinal);
      setReadout(dom, 'stable', isUncond ? 'Yes' : 'Cond.', isUncond ? pal.teal : pal.amber);
      setReadout(dom, 'crit', LK.fmt(twoBetaMinusGamma, 3), twoBetaMinusGamma >= -1e-6 ? pal.teal : pal.cardinal);
      setReadout(
        dom,
        'perErr',
        Number.isFinite(lowDiag.periodError) ? (LK.fmt(lowDiag.periodError * 100, 2) + '%') : 'N/A',
        pal.text
      );

      var activeCol = isUncond ? pal.teal : pal.cardinal;

      function drawRhoPanel(panel, showModeDots) {
        var badge = useHht
          ? ('ρ∞=' + LK.fmt(spec.rhoInf, 2))
          : (!isUncond && state.gamma >= 0.5 ? ('Ω_c=' + LK.fmt(1.0 / Math.sqrt(Math.max(1e-9, 0.5 * state.gamma - state.beta)), 2)) : ('β=' + LK.fmt(state.beta, 2)));
        drawPanelHeader(ctx, panel, pal, 'Spectral Radius ρ(ωΔt)', badge);
        var boxRho = makeBox(panel, 58, 20, 38, 42);
        var axRho = LK.drawAxesGrid(ctx, boxRho, [0, 10], [0.4, 1.3], pal, {
          xTicks: [0, 2, 4, 6, 8, 10],
          yTicks: [0.5, 0.75, 1.0, 1.25],
          xLabel: 'Ω = ωΔt',
          showGrid: true,
          showZeroAxes: false
        });

        LK.drawDashed(ctx, boxRho.x, axRho.toY(1.0), boxRho.x + boxRho.w, axRho.toY(1.0), pal.axis, [5, 4], 1.2);
        if (spec.rhoInf <= 1.0 && spec.rhoInf >= 0.4) {
          LK.drawDashed(ctx, boxRho.x, axRho.toY(spec.rhoInf), boxRho.x + boxRho.w, axRho.toY(spec.rhoInf), LK.withAlpha(pal.teal, 0.7), [3, 4], 1.3);
        }

        clipBox(ctx, boxRho, function () {
          strokePolyline(ctx, omegaGrid, spec.rhos, axRho, activeCol, 2.6);
          if (!isUncond && state.gamma >= 0.5 && (0.5 * state.gamma - state.beta) > 1e-6) {
            var oCrit = 1.0 / Math.sqrt(0.5 * state.gamma - state.beta);
            if (oCrit <= 10.0) {
              var cxC = axRho.toX(oCrit);
              LK.drawDashed(ctx, cxC, boxRho.y, cxC, boxRho.y + boxRho.h, LK.withAlpha(pal.cardinal, 0.7), [4, 3], 1.4);
            }
          }
          if (showModeDots) {
            [
              { O: omega1Dt, tag: 'ω₁', c: pal.blue },
              { O: omega2Dt, tag: 'ω₂', c: pal.amber }
            ].forEach(function (mk) {
              if (mk.O > 10) return;
              var rAt = useHht
                ? K.newmarkAmplificationMatrix(mk.O, 0.0, state.beta, state.gamma, { alpha: state.alpha }).rho
                : K.newmarkAmplificationMatrix(mk.O, 0.0, state.beta, state.gamma).rho;
              var px = axRho.toX(mk.O);
              var py = axRho.toY(LK.clamp(rAt, 0.4, 1.3));
              ctx.save();
              ctx.fillStyle = mk.c;
              ctx.beginPath();
              ctx.arc(px, py, 5.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = pal.surface;
              ctx.lineWidth = 1.4;
              ctx.stroke();
              ctx.restore();
            });
          }
        });

        if (isHhtView && spec.rhoInf <= 0.99 && spec.rhoInf >= 0.45) {
          LK.drawLabelPill(
            ctx,
            'ρ∞ = ' + LK.fmt(spec.rhoInf, 2),
            boxRho.x + boxRho.w - 8,
            axRho.toY(spec.rhoInf) + 18,
            pal,
            { align: 'right', font: LK.FONTS.mono, color: pal.teal, border: pal.teal, clampTo: boxRho, clampPad: 4 }
          );
        }
      }

      function drawPeriodPanel(panel) {
        drawPanelHeader(ctx, panel, pal, 'Period Error ΔT/T (%)');
        var boxPer = makeBox(panel, 58, 20, 38, 42);
        var axPer = LK.drawAxesGrid(ctx, boxPer, [0, 5], [-15, 45], pal, {
          xTicks: [0, 1, 2, 3, 4, 5],
          yTicks: [-10, 0, 20, 40],
          xLabel: 'Ω = ωΔt',
          showGrid: true,
          showZeroAxes: true
        });
        clipBox(ctx, boxPer, function () {
          strokePolyline(ctx, omegaGrid, spec.avgPerErrs, axPer, LK.withAlpha(pal.textMuted, 0.55), 1.6, [4, 4]);
          strokePolyline(ctx, omegaGrid, spec.perErrs, axPer, activeCol, 2.5);
        });
        if (isNewmarkView) {
          LK.drawLabelPill(
            ctx,
            'Dashed = Avg. Accel.',
            boxPer.x + boxPer.w - 8,
            boxPer.y + boxPer.h - 18,
            pal,
            { align: 'right', font: LK.FONTS.mono, color: pal.textMuted, clampTo: boxPer, clampPad: 6 }
          );
        }
      }

      function drawTransient2DofPanel(panel) {
        var tEnd = 8.4;
        var sim = K.integrateNewmark2DOF(
          {
            omega1: W_LOW,
            omega2: W_HIGH,
            u0: [1.0, 0.64],
            v0: [0.0, 0.0],
            schemes: [
              'avg-accel',
              { id: 'active', name: 'Active', beta: state.beta, gamma: state.gamma, alpha: useHht ? state.alpha : 0.0 }
            ]
          },
          tEnd,
          state.dt
        );
        var activeSim = sim.schemes.active;
        var avgSim = sim.schemes['avg-accel'];

        drawPanelHeader(ctx, panel, pal, '2-DOF Response u₁(t)', 'ω₁=1.5, ω₂=24');
        var legR = LK.drawLegendRow(
          ctx,
          [
            { label: 'Active', color: activeCol, lineWidth: 2.5 },
            { label: 'Avg. Accel.', color: pal.amber, lineWidth: 1.7 },
            { label: 'Low Mode', color: pal.textMuted, dash: [5, 4], lineWidth: 1.5 }
          ],
          panel.x + 10,
          panel.y + 26,
          panel.w - 20,
          pal,
          { itemGap: 12, rowH: 20 }
        );
        var boxR = makeBox(panel, 58, 20, Math.max(38, 28 + legR.height), 42);
        var axR = LK.drawAxesGrid(ctx, boxR, [0, tEnd], [-1.35, 1.35], pal, {
          xTicks: [0, 2, 4, 6, 8],
          yTicks: [-1, -0.5, 0, 0.5, 1],
          xLabel: 'Time t',
          showGrid: true,
          showZeroAxes: true
        });

        var refT = [], refU = [];
        for (var ri = 0; ri <= 180; ri++) {
          var tr = (tEnd * ri) / 180;
          refT.push(tr);
          refU.push(0.82 * Math.cos(W_LOW * tr));
        }
        var avgU1 = avgSim.u.map(function (v) { return v[0]; });
        var actU1 = activeSim.u.map(function (v) { return v[0]; });

        clipBox(ctx, boxR, function () {
          strokePolyline(ctx, refT, refU, axR, LK.withAlpha(pal.textMuted, 0.65), 1.6, [5, 4]);
          strokePolyline(ctx, avgSim.t, avgU1, axR, LK.withAlpha(pal.amber, 0.72), 1.7);
          strokePolyline(ctx, activeSim.t, actU1, axR, activeCol, 2.5);
        });

        var maxDisp = 0;
        for (var di = 0; di < actU1.length; di++) {
          if (Math.abs(actU1[di]) > maxDisp) maxDisp = Math.abs(actU1[di]);
        }

        if (activeSim.diverged || maxDisp > 3.0) {
          LK.drawLabelPill(
            ctx,
            'Unstable (ω₂Δt=' + LK.fmt(omega2Dt, 1) + ')',
            boxR.x + boxR.w - 8,
            boxR.y + 18,
            pal,
            { align: 'right', font: LK.FONTS.monoBold, color: pal.cardinal, border: pal.cardinal, clampTo: boxR, clampPad: 6 }
          );
        } else if (useHht && state.alpha < -0.05) {
          LK.drawLabelPill(
            ctx,
            'High mode damped',
            boxR.x + boxR.w - 8,
            boxR.y + 18,
            pal,
            { align: 'right', font: LK.FONTS.mono, color: pal.teal, border: pal.teal, clampTo: boxR, clampPad: 6 }
          );
        }
      }

      var cols = splitDualHorizontalOrStack(w, h, 560, isHhtView ? 0.45 : 0.50, 10);
      if (!cols.stacked) {
        LK.drawDivider(ctx, cols.left.w + 5, 8, cols.left.w + 5, h - 8, pal);
      } else {
        LK.drawDivider(ctx, 8, cols.left.h + 5, w - 8, cols.left.h + 5, pal);
      }

      if (isNewmarkView) {
        drawRhoPanel(cols.left, false);
        drawPeriodPanel(cols.right);
        return;
      }

      if (isHhtView) {
        drawRhoPanel(cols.left, true);
        drawTransient2DofPanel(cols.right);
        return;
      }

      // Default 'all' view
      var leftSplit = splitVertical(cols.left, 0.56, 8);
      drawRhoPanel(leftSplit.top, true);
      drawPeriodPanel(leftSplit.bottom);
      drawTransient2DofPanel(cols.right);
    }

    draw();
    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 4 (Slide 14): splitting-imex-lab
   * Operator Splitting (Lie-Trotter vs Strang) & IMEX on 1D Periodic ADR
   * ========================================================================= */

  EduDeck.registerLab('splitting-imex-lab', function (mountEl, api) {
    var view = (api && api.config && api.config.view) || 'all';
    var N_GRID = 48;
    var C_ADV = 0.4;
    var R_REACT = 3.0;
    var T_END = 0.4;

    var isSplitView = view === 'splitting';
    var isImexView = view === 'imex';

    var state = {
      dt: 0.025,
      nu: isImexView ? 0.014 : 0.012,
      active: {
        exact: true,
        lie: !isImexView,
        strang: !isImexView,
        imex: !isSplitView,
        explicit: isImexView
      }
    };

    var readoutDefs = isSplitView
      ? [
          { id: 'lieOrder', label: 'Lie Order p', value: '--' },
          { id: 'strangOrder', label: 'Strang Order p', value: '--' },
          { id: 'lieErr', label: 'Lie L2 Err', value: '--' },
          { id: 'strangErr', label: 'Strang L2 Err', value: '--' }
        ]
      : (isImexView
        ? [
            { id: 'rDiff', label: 'r = νΔt/Δx^2', value: '--' },
            { id: 'cfl', label: 'CFL ν_a', value: '--' },
            { id: 'imexErr', label: 'IMEX L2 Err', value: '--' },
            { id: 'explStat', label: 'Explicit', value: '--' }
          ]
        : [
            { id: 'rDiff', label: 'r = νΔt/Δx^2', value: '--' },
            { id: 'cfl', label: 'CFL ν_a', value: '--' },
            { id: 'lieErr', label: 'Lie L2 Err', value: '--' },
            { id: 'strangErr', label: 'Strang L2 Err', value: '--' }
          ]);

    var dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: readoutDefs,
      sliders: [
        {
          id: 'dt',
          label: 'Step Δt',
          min: 0.005,
          max: 0.050,
          step: 0.005,
          value: state.dt,
          format: function (v) { return LK.fmt(v, 3); }
        },
        {
          id: 'nu',
          label: 'Diffusion ν',
          min: 0.002,
          max: 0.030,
          step: 0.002,
          value: state.nu,
          format: function (v) { return LK.fmt(v, 3); }
        }
      ]
    });

    var toggleItems = isSplitView
      ? [
          { id: 'exact', label: 'Exact Ref', color: 'teal', active: state.active.exact },
          { id: 'lie', label: 'Lie-Trotter', color: 'amber', active: state.active.lie },
          { id: 'strang', label: 'Strang', color: 'blue', active: state.active.strang }
        ]
      : (isImexView
        ? [
            { id: 'exact', label: 'Exact Ref', color: 'teal', active: state.active.exact },
            { id: 'imex', label: 'IMEX', color: 'teal', active: state.active.imex },
            { id: 'explicit', label: 'Explicit', color: 'cardinal', active: state.active.explicit }
          ]
        : [
            { id: 'exact', label: 'Exact Ref', color: 'teal', active: state.active.exact },
            { id: 'lie', label: 'Lie-Trotter', color: 'amber', active: state.active.lie },
            { id: 'strang', label: 'Strang', color: 'blue', active: state.active.strang },
            { id: 'imex', label: 'IMEX', color: 'teal', active: state.active.imex },
            { id: 'explicit', label: 'Explicit', color: 'cardinal', active: state.active.explicit }
          ]);

    LK.createToggleRow(
      dom.toolbar,
      toggleItems,
      function (nextState) {
        Object.keys(nextState).forEach(function (k) { state.active[k] = nextState[k]; });
        draw();
      },
      { minActive: 1, ariaLabel: 'Splitting and IMEX methods' }
    );

    dom.sliders.dt.input.addEventListener('input', function () {
      state.dt = parseFloat(this.value);
      dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 3);
      draw();
    });
    dom.sliders.nu.input.addEventListener('input', function () {
      state.nu = parseFloat(this.value);
      dom.sliders.nu.valEl.textContent = LK.fmt(state.nu, 3);
      draw();
    });

    var sweepCache = {};
    var profileCache = {};

    function l2NormDiff(a, b, dx) {
      var s = 0;
      for (var i = 0; i < a.length; i++) {
        var d = a[i] - b[i];
        if (!Number.isFinite(d)) return Infinity;
        s += d * d;
      }
      return Math.sqrt(s * dx);
    }

    function getNuBundle(nu) {
      var key = nu.toFixed(4);
      if (sweepCache[key]) return sweepCache[key];

      var baseOpts = { N: N_GRID, L: 1.0, c: C_ADV, nu: nu, r: R_REACT, tEnd: T_END, advection: 'upwind', computeRef: false };
      var ref = K.advectionDiffusionReaction1D('strang', Object.assign({}, baseOpts, { dt: 0.0005 }));
      var dts = [0.05, 0.025, 0.0125, 0.00625, 0.003125];
      var logDts = dts.map(function (d) { return Math.log10(d); });

      function sweepScheme(schemeId) {
        var errs = [];
        var logX = [], logY = [];
        for (var i = 0; i < dts.length; i++) {
          var run = K.advectionDiffusionReaction1D(schemeId, Object.assign({}, baseOpts, { dt: dts[i] }));
          var e = run.diverged ? NaN : l2NormDiff(run.u, ref.u, ref.dx);
          errs.push(e);
          if (Number.isFinite(e) && e > 1e-12 && e < 10) {
            logX.push(Math.log10(dts[i]));
            logY.push(Math.log10(e));
          }
        }
        return { errs: errs, logErrs: errs.map(function (e) { return Number.isFinite(e) && e > 0 ? Math.log10(e) : NaN; }), slope: fitLinearSlope(logX, logY) };
      }

      var bundle = {
        ref: ref,
        dts: dts,
        logDts: logDts,
        lie: sweepScheme('lie'),
        strang: sweepScheme('strang'),
        imex: sweepScheme('imex-cn')
      };
      var keys = Object.keys(sweepCache);
      if (keys.length > 20) delete sweepCache[keys[0]];
      sweepCache[key] = bundle;
      return bundle;
    }

    function getProfiles(nu, dt) {
      var key = nu.toFixed(4) + '|' + dt.toFixed(4);
      if (profileCache[key]) return profileCache[key];
      var bundle = getNuBundle(nu);
      var opts = { N: N_GRID, L: 1.0, c: C_ADV, nu: nu, r: R_REACT, tEnd: T_END, dt: dt, advection: 'upwind', computeRef: false };
      var lie = K.advectionDiffusionReaction1D('lie', opts);
      var strang = K.advectionDiffusionReaction1D('strang', opts);
      var imex = K.advectionDiffusionReaction1D('imex-cn', opts);
      var expl = K.advectionDiffusionReaction1D('explicit', opts);

      var out = {
        ref: bundle.ref,
        lie: lie,
        strang: strang,
        imex: imex,
        explicit: expl,
        lieErr: lie.diverged ? Infinity : l2NormDiff(lie.u, bundle.ref.u, bundle.ref.dx),
        strangErr: strang.diverged ? Infinity : l2NormDiff(strang.u, bundle.ref.u, bundle.ref.dx),
        imexErr: imex.diverged ? Infinity : l2NormDiff(imex.u, bundle.ref.u, bundle.ref.dx)
      };
      var keys = Object.keys(profileCache);
      if (keys.length > 32) delete profileCache[keys[0]];
      profileCache[key] = out;
      return out;
    }

    function draw() {
      var pal = api.getPalette();
      var fit = LK.fitCanvas(dom.canvas, view === 'all' ? 400 : 360, { breakpoint: 560, minH: view === 'all' ? 450 : 540 });
      if (!fit) return;
      var ctx = fit.ctx;
      var w = fit.w;
      var h = fit.h;

      clearStage(ctx, w, h, pal);

      var bundle = getNuBundle(state.nu);
      var prof = getProfiles(state.nu, state.dt);
      var rDiff = prof.strang.diffNum;
      var cfl = prof.strang.cfl;

      if (isSplitView) {
        setReadout(dom, 'lieOrder', LK.fmt(bundle.lie.slope, 2), pal.amber);
        setReadout(dom, 'strangOrder', LK.fmt(bundle.strang.slope, 2), pal.blue);
        setReadout(dom, 'lieErr', LK.fmtSci(prof.lieErr), pal.amber);
        setReadout(dom, 'strangErr', LK.fmtSci(prof.strangErr), pal.blue);
      } else if (isImexView) {
        var explBad = prof.explicit.diverged || rDiff > 0.5;
        setReadout(dom, 'rDiff', LK.fmt(rDiff, 2), rDiff > 0.5 ? pal.cardinal : pal.teal);
        setReadout(dom, 'cfl', LK.fmt(cfl, 2), cfl > 1.0 ? pal.cardinal : pal.text);
        setReadout(dom, 'imexErr', LK.fmtSci(prof.imexErr), pal.teal);
        setReadout(dom, 'explStat', explBad ? 'Blow-up (r>0.5)' : 'Stable', explBad ? pal.cardinal : pal.teal);
      } else {
        setReadout(dom, 'rDiff', LK.fmt(rDiff, 2), rDiff > 0.5 ? pal.cardinal : pal.teal);
        setReadout(dom, 'cfl', LK.fmt(cfl, 2), cfl > 1.0 ? pal.cardinal : pal.text);
        setReadout(dom, 'lieErr', LK.fmtSci(prof.lieErr), pal.amber);
        setReadout(dom, 'strangErr', LK.fmtSci(prof.strangErr), pal.blue);
      }

      function drawProfilePanel(panel) {
        drawPanelHeader(ctx, panel, pal, '1D Periodic Profile u(x, T)', 'r=' + LK.fmt(rDiff, 2));
        var legItems = [];
        if (state.active.exact) legItems.push({ label: 'Exact', color: pal.text, dash: [5, 4] });
        if (state.active.lie) legItems.push({ label: 'Lie', color: pal.amber });
        if (state.active.strang) legItems.push({ label: 'Strang', color: pal.blue });
        if (state.active.imex) legItems.push({ label: 'IMEX', color: pal.teal });
        if (state.active.explicit) legItems.push({ label: 'Explicit', color: pal.cardinal });
        var legT = LK.drawLegendRow(ctx, legItems, panel.x + 10, panel.y + 24, panel.w - 20, pal, { itemGap: 14, rowH: 20 });

        var boxT = makeBox(panel, 58, 20, Math.max(38, 28 + legT.height), 42);
        var axT = LK.drawAxesGrid(ctx, boxT, [0, 1], [-0.05, 1.15], pal, {
          xTicks: [0, 0.25, 0.5, 0.75, 1.0],
          yTicks: [0, 0.5, 1.0],
          xLabel: 'x',
          showGrid: true,
          showZeroAxes: false
        });

        var xPts = prof.ref.x.concat([1.0]);
        function wrapPeriodic(u) { return u.concat([u[0]]); }

        clipBox(ctx, boxT, function () {
          if (state.active.exact) {
            strokePolyline(ctx, xPts, wrapPeriodic(prof.ref.u), axT, pal.text, 2.0, [6, 4]);
          }
          if (state.active.explicit) {
            strokePolyline(ctx, xPts, wrapPeriodic(prof.explicit.u), axT, pal.cardinal, 1.9);
          }
          if (state.active.lie) {
            strokePolyline(ctx, xPts, wrapPeriodic(prof.lie.u), axT, pal.amber, 2.2);
          }
          if (state.active.imex) {
            strokePolyline(ctx, xPts, wrapPeriodic(prof.imex.u), axT, pal.teal, 2.2);
          }
          if (state.active.strang) {
            strokePolyline(ctx, xPts, wrapPeriodic(prof.strang.u), axT, pal.blue, 2.4);
          }
        });

        if (state.active.explicit && (prof.explicit.diverged || rDiff > 0.5)) {
          LK.drawLabelPill(
            ctx,
            'Explicit blow-up (r > 0.5)',
            boxT.x + boxT.w - 8,
            boxT.y + 16,
            pal,
            { align: 'right', font: LK.FONTS.monoBold, color: pal.cardinal, border: pal.cardinal, clampTo: boxT, clampPad: 6 }
          );
        }
      }

      function drawConvergencePanel(panel, imexOnly) {
        var titleStr = imexOnly ? 'IMEX Error vs Diffusive r' : 'Log-Log Splitting Error';
        var rightStr = imexOnly
          ? ('p_IMEX=' + LK.fmt(bundle.imex.slope, 2))
          : ('p: Lie ' + LK.fmt(bundle.lie.slope, 2) + ', Str ' + LK.fmt(bundle.strang.slope, 2));
        drawPanelHeader(ctx, panel, pal, titleStr, rightStr);
        var boxB = makeBox(panel, 58, 20, 38, 42);

        if (imexOnly) {
          var dx2 = bundle.ref.dx * bundle.ref.dx;
          var rVals = bundle.dts.map(function (d) { return (state.nu * d) / dx2; });
          var rMax = Math.max(1.2, Math.max.apply(null, rVals) * 1.12, rDiff * 1.15);
          var imLY = bundle.imex.logErrs.filter(Number.isFinite);
          var minIE = imLY.length ? Math.floor(Math.min.apply(null, imLY)) - 0.5 : -5.5;
          var maxIE = imLY.length ? Math.ceil(Math.max.apply(null, imLY)) + 0.5 : -1.0;
          if (maxIE - minIE < 2.5) minIE = maxIE - 2.5;

          var axI = LK.drawAxesGrid(ctx, boxB, [0, rMax], [minIE, maxIE], pal, {
            xTicks: 5,
            yTicks: 4,
            xLabel: 'Diffusion Number r = νΔt/Δx²',
            showGrid: true,
            showZeroAxes: false
          });

          clipBox(ctx, boxB, function () {
            if (0.5 < rMax) {
              var xCrit = axI.toX(0.5);
              ctx.save();
              ctx.fillStyle = LK.withAlpha(pal.cardinal, 0.11);
              ctx.fillRect(xCrit, boxB.y, boxB.x + boxB.w - xCrit, boxB.h);
              ctx.restore();
              LK.drawDashed(ctx, xCrit, boxB.y, xCrit, boxB.y + boxB.h, pal.cardinal, [5, 4], 1.5);
            }
            strokePolyline(ctx, rVals, bundle.imex.logErrs, axI, pal.teal, 2.6);
            ctx.save();
            ctx.fillStyle = pal.teal;
            for (var ii = 0; ii < rVals.length; ii++) {
              if (!Number.isFinite(bundle.imex.logErrs[ii])) continue;
              ctx.beginPath();
              ctx.arc(axI.toX(rVals[ii]), axI.toY(bundle.imex.logErrs[ii]), 4.4, 0, Math.PI * 2);
              ctx.fill();
            }
            // Active operating point
            if (Number.isFinite(prof.imexErr) && prof.imexErr > 0) {
              var curY = LK.clamp(Math.log10(prof.imexErr), minIE, maxIE);
              ctx.fillStyle = pal.amber;
              ctx.beginPath();
              ctx.arc(axI.toX(rDiff), axI.toY(curY), 5.6, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = pal.surface;
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }
            ctx.restore();
          });

          if (0.5 < rMax) {
            LK.drawLabelPill(
              ctx,
              'Explicit unstable (r > 0.5)',
              boxB.x + boxB.w - 6,
              boxB.y + boxB.h - 18,
              pal,
              { align: 'right', font: LK.FONTS.mono, color: pal.cardinal, border: pal.cardinal, clampTo: boxB, clampPad: 4 }
            );
          }
          return;
        }

        var minLY = -6.0;
        var maxLY = -1.0;
        var allLY = bundle.lie.logErrs.concat(bundle.strang.logErrs, isSplitView ? [] : bundle.imex.logErrs).filter(Number.isFinite);
        if (allLY.length) {
          minLY = Math.floor(Math.min.apply(null, allLY)) - 0.4;
          maxLY = Math.ceil(Math.max.apply(null, allLY)) + 0.4;
          if (maxLY - minLY < 2.5) minLY = maxLY - 2.5;
        }

        var axB = LK.drawAxesGrid(ctx, boxB, [-2.6, -1.2], [minLY, maxLY], pal, {
          xTicks: [-2.5, -2.0, -1.5],
          yTicks: 4,
          xLabel: 'log₁₀(Δt)',
          showGrid: true,
          showZeroAxes: false
        });

        var curLogDt = Math.log10(state.dt);
        if (curLogDt >= -2.6 && curLogDt <= -1.2) {
          LK.drawDashed(ctx, axB.toX(curLogDt), boxB.y, axB.toX(curLogDt), boxB.y + boxB.h, LK.withAlpha(pal.textMuted, 0.55), [4, 4], 1.2);
        }

        clipBox(ctx, boxB, function () {
          var xRef0 = -2.45;
          var xRef1 = -1.75;
          var yAnchor1 = maxLY - 0.9;
          var yAnchor2 = minLY + 1.3;
          LK.drawDashed(ctx, axB.toX(xRef0), axB.toY(yAnchor1 - (xRef1 - xRef0)), axB.toX(xRef1), axB.toY(yAnchor1), LK.withAlpha(pal.amber, 0.45), [4, 4], 1.3);
          LK.drawDashed(ctx, axB.toX(xRef0), axB.toY(yAnchor2 - 2 * (xRef1 - xRef0)), axB.toX(xRef1), axB.toY(yAnchor2), LK.withAlpha(pal.blue, 0.45), [4, 4], 1.3);

          function plotConv(logErrs, color, active) {
            if (!active) return;
            strokePolyline(ctx, bundle.logDts, logErrs, axB, color, 2.4);
            ctx.save();
            ctx.fillStyle = color;
            for (var i = 0; i < bundle.logDts.length; i++) {
              if (!Number.isFinite(logErrs[i])) continue;
              ctx.beginPath();
              ctx.arc(axB.toX(bundle.logDts[i]), axB.toY(logErrs[i]), 4.2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          plotConv(bundle.lie.logErrs, pal.amber, state.active.lie);
          if (!isSplitView) plotConv(bundle.imex.logErrs, pal.teal, state.active.imex);
          plotConv(bundle.strang.logErrs, pal.blue, state.active.strang);
        });
      }

      if (isSplitView || isImexView) {
        var cols = splitDualHorizontalOrStack(w, h, 560, isImexView ? 0.55 : 0.50, 10);
        if (!cols.stacked) {
          LK.drawDivider(ctx, cols.left.w + 5, 8, cols.left.w + 5, h - 8, pal);
        } else {
          LK.drawDivider(ctx, 8, cols.left.h + 5, w - 8, cols.left.h + 5, pal);
        }
        drawProfilePanel(cols.left);
        drawConvergencePanel(cols.right, isImexView);
        return;
      }

      // Default 'all' view (stacked top/bottom)
      var rows = splitVertical({ x: 0, y: 0, w: w, h: h }, 0.52, 8);
      LK.drawDivider(ctx, 8, rows.top.h + 4, w - 8, rows.top.h + 4, pal);
      drawProfilePanel(rows.top);
      drawConvergencePanel(rows.bottom, false);
    }

    draw();
    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 5 (Slide 15): mol-spectrum-lab
   * Method of Lines: Spatial Eigenvalues z_k = Δt λ_k(A_h) in |R(z)| <= 1
   * ========================================================================= */

  EduDeck.registerLab('mol-spectrum-lab', function (mountEl, api) {
    var view = (api && api.config && api.config.view) || 'all';
    var isSpectrumView = view === 'spectrum';
    var N_DEFAULT = 32;
    var C_ADV = 1.0;
    var NU_DIFF = 0.006;

    var state = {
      spatialOp: isSpectrumView ? 'upwind-adv' : 'central-adv',
      timeScheme: 'rk4',
      dt: 0.06,
      gridN: N_DEFAULT
    };

    var readoutDefs = isSpectrumView
      ? [
          { id: 'gridN', label: 'Grid N', value: '32' },
          { id: 'maxLam', label: 'max |λ_k|', value: '--' },
          { id: 'scaling', label: 'Scaling Law', value: 'O(N)' },
          { id: 'minRe', label: 'min Re(λ)', value: '--' }
        ]
      : [
          { id: 'maxR', label: 'max |R(Δt λ_k)|', value: '--' },
          { id: 'outside', label: 'Outside Modes', value: '0' },
          { id: 'cflR', label: 'CFL / r', value: '--' },
          { id: 'status', label: 'Status', value: 'Stable' }
        ];

    var sliderDefs = isSpectrumView
      ? [
          {
            id: 'gridN',
            label: 'Grid Points N',
            min: 8,
            max: 64,
            step: 4,
            value: state.gridN,
            format: function (v) { return String(Math.round(v)); }
          }
        ]
      : [
          {
            id: 'dt',
            label: 'Step Δt',
            min: 0.004,
            max: 0.120,
            step: 0.002,
            value: state.dt,
            format: function (v) { return LK.fmt(v, 3); }
          }
        ];

    var dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: readoutDefs,
      sliders: sliderDefs
    });

    LK.createPillGroup(
      dom.toolbar,
      [
        { id: 'central-adv', label: 'Central Adv.' },
        { id: 'upwind-adv', label: 'Upwind Adv.' },
        { id: 'central-diff', label: 'Central Diff.' },
        { id: 'adv-diff', label: 'Adv-Diff' }
      ],
      state.spatialOp,
      function (id) {
        state.spatialOp = id;
        draw();
      }
    );

    if (!isSpectrumView) {
      LK.createPillGroup(
        dom.toolbar,
        [
          { id: 'fe', label: 'FE' },
          { id: 'rk2', label: 'RK2' },
          { id: 'rk4', label: 'RK4' },
          { id: 'bdf2', label: 'BDF2' },
          { id: 'cn', label: 'CN' }
        ],
        state.timeScheme,
        function (id) {
          state.timeScheme = id;
          draw();
        }
      );

      dom.sliders.dt.input.addEventListener('input', function () {
        state.dt = parseFloat(this.value);
        dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 3);
        draw();
      });
    } else {
      dom.sliders.gridN.input.addEventListener('input', function () {
        state.gridN = parseInt(this.value, 10);
        dom.sliders.gridN.valEl.textContent = String(state.gridN);
        draw();
      });
    }

    var bdf2Coeff = K.lmmCoefficients('bdf2');
    var gridCache = {};
    var overlayCache = {};

    function evalAmp(schemeId, re, im) {
      if (schemeId === 'bdf2') {
        return K.lmmRoots(bdf2Coeff.alpha, bdf2Coeff.beta, re, im).maxAbs;
      }
      return K.stabilityFunction(schemeId, re, im).abs;
    }

    function getStabGrid(schemeId, bounds) {
      var key = schemeId + '|' + bounds.xMin.toFixed(2) + '|' + bounds.xMax.toFixed(2) + '|' + bounds.yMin.toFixed(2) + '|' + bounds.yMax.toFixed(2);
      if (!gridCache[key]) {
        gridCache[key] = K.stabilityGrid(schemeId, bounds, 128, 108);
      }
      return gridCache[key];
    }

    function getOverlay(schemeId, bounds, pal) {
      var key = schemeId + '|' + bounds.xMin.toFixed(2) + '|' + bounds.xMax.toFixed(2) + '|' + pal.theme;
      if (!overlayCache[key]) {
        var grid = getStabGrid(schemeId, bounds);
        overlayCache[key] = buildStabilityOverlayCanvas(grid, pal.teal, 0.22);
      }
      return overlayCache[key];
    }

    var N_SWEEP = [8, 12, 16, 24, 32, 48, 64];
    var logNSweep = N_SWEEP.map(function (n) { return Math.log10(n); });
    var advScalePts = N_SWEEP.map(function (n) { return Math.log10(K.molEigenvalues('upwind-adv', n, 1 / n, C_ADV, NU_DIFF).maxAbs); });
    var diffScalePts = N_SWEEP.map(function (n) { return Math.log10(K.molEigenvalues('central-diff', n, 1 / n, C_ADV, NU_DIFF).maxAbs); });

    function drawSpectrumOnly(ctx, w, h, pal) {
      var N = state.gridN;
      var dx = 1.0 / N;
      var mol = K.molEigenvalues(state.spatialOp, N, dx, C_ADV, NU_DIFF);
      var isDiffDominated = state.spatialOp === 'central-diff' || state.spatialOp === 'adv-diff';
      var opCol = state.spatialOp === 'central-diff' ? pal.cardinal : (state.spatialOp === 'adv-diff' ? pal.amber : pal.blue);

      setReadout(dom, 'gridN', String(N), pal.text);
      setReadout(dom, 'maxLam', LK.fmt(mol.maxAbs, 1), opCol);
      setReadout(dom, 'scaling', isDiffDominated ? 'O(N²)' : 'O(N)', isDiffDominated ? pal.cardinal : pal.blue);
      setReadout(dom, 'minRe', LK.fmt(mol.minRe, 1), pal.text);

      var cols = splitDualHorizontalOrStack(w, h, 560, 0.56, 10);
      if (!cols.stacked) {
        LK.drawDivider(ctx, cols.left.w + 5, 8, cols.left.w + 5, h - 8, pal);
      } else {
        LK.drawDivider(ctx, 8, cols.left.h + 5, w - 8, cols.left.h + 5, pal);
      }

      // Left: Raw spatial eigenvalues lambda_k(A_h) in C
      drawPanelHeader(ctx, cols.left, pal, 'Spatial Spectrum λ_k(A_h) in ℂ', 'N=' + N);
      var boxL = makeBox(cols.left, 60, 20, 38, 44);
      var axL = LK.drawAxesGrid(ctx, boxL, [-135, 15], [-70, 70], pal, {
        xTicks: [-120, -80, -40, 0],
        yTicks: [-60, -30, 0, 30, 60],
        xLabel: 'Re(λ)',
        showGrid: true,
        showZeroAxes: true
      });

      clipBox(ctx, boxL, function () {
        ctx.save();
        ctx.strokeStyle = LK.withAlpha(opCol, 0.50);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (var i = 0; i <= mol.N; i++) {
          var idx = i % mol.N;
          var px = axL.toX(mol.re[idx]);
          var py = axL.toY(mol.im[idx]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        for (var k = 0; k < mol.N; k++) {
          ctx.fillStyle = opCol;
          ctx.beginPath();
          ctx.arc(axL.toX(mol.re[k]), axL.toY(mol.im[k]), 4.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
        ctx.restore();
      });

      LK.drawLabelPill(
        ctx,
        'max |λ| = ' + LK.fmt(mol.maxAbs, 1),
        boxL.x + 8,
        boxL.y + 18,
        pal,
        { align: 'left', font: LK.FONTS.mono, color: opCol, border: opCol, clampTo: boxL, clampPad: 6 }
      );

      // Right: Spectral radius growth vs N (O(N) advection vs O(N^2) diffusion)
      drawPanelHeader(ctx, cols.right, pal, 'Spectral Radius vs Grid N');
      var legR = LK.drawLegendRow(
        ctx,
        [
          { label: 'Adv. ~ N', color: pal.blue },
          { label: 'Diff. ~ N²', color: pal.cardinal }
        ],
        cols.right.x + 10,
        cols.right.y + 26,
        cols.right.w - 20,
        pal,
        { itemGap: 12, rowH: 20 }
      );
      var boxR = makeBox(cols.right, 58, 20, Math.max(38, 28 + legR.height), 44);
      var axR = LK.drawAxesGrid(ctx, boxR, [0.85, 1.9], [0.0, 2.3], pal, {
        xTicks: [Math.log10(8), Math.log10(16), Math.log10(32), Math.log10(64)],
        xFormat: function (v) { return String(Math.round(Math.pow(10, v))); },
        yTicks: [0, 1, 2],
        yFormat: function (v) { return String(Math.round(Math.pow(10, v))); },
        xLabel: 'Grid Size N (log scale)',
        showGrid: true,
        showZeroAxes: false
      });

      var curLogN = Math.log10(N);
      var curLogLam = Math.log10(Math.max(1e-6, mol.maxAbs));
      LK.drawDashed(ctx, axR.toX(curLogN), boxR.y, axR.toX(curLogN), boxR.y + boxR.h, LK.withAlpha(pal.textMuted, 0.5), [4, 4], 1.2);

      clipBox(ctx, boxR, function () {
        strokePolyline(ctx, logNSweep, advScalePts, axR, pal.blue, 2.3);
        strokePolyline(ctx, logNSweep, diffScalePts, axR, pal.cardinal, 2.3);
        ctx.save();
        ctx.fillStyle = opCol;
        ctx.beginPath();
        ctx.arc(axR.toX(curLogN), axR.toY(curLogLam), 5.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.surface;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      });
    }

    function draw() {
      var pal = api.getPalette();
      var fit = LK.fitCanvas(dom.canvas, 360, isSpectrumView ? { breakpoint: 560, minH: 540 } : undefined);
      if (!fit) return;
      var ctx = fit.ctx;
      var w = fit.w;
      var h = fit.h;

      clearStage(ctx, w, h, pal);

      if (isSpectrumView) {
        drawSpectrumOnly(ctx, w, h, pal);
        return;
      }

      var DX = 1.0 / N_DEFAULT;
      var mol = K.molEigenvalues(state.spatialOp, N_DEFAULT, DX, C_ADV, NU_DIFF);
      var cfl = (C_ADV * state.dt) / DX;
      var rDiff = (NU_DIFF * state.dt) / (DX * DX);

      var maxAmp = 0;
      var outsideCount = 0;
      var worstIdx = 0;
      var scaled = new Array(mol.N);
      for (var k = 0; k < mol.N; k++) {
        var zr = state.dt * mol.re[k];
        var zi = state.dt * mol.im[k];
        var amp = evalAmp(state.timeScheme, zr, zi);
        var inside = Number.isFinite(amp) && amp <= 1.0 + 1e-6;
        if (!inside) outsideCount += 1;
        if (amp > maxAmp) {
          maxAmp = amp;
          worstIdx = k;
        }
        scaled[k] = { re: zr, im: zi, amp: amp, inside: inside };
      }

      var isStable = outsideCount === 0;
      setReadout(dom, 'maxR', maxAmp > 100 ? '>100' : LK.fmt(maxAmp, 3), isStable ? pal.teal : pal.cardinal);
      setReadout(dom, 'outside', outsideCount + ' / ' + mol.N, isStable ? pal.teal : pal.cardinal);
      var paramStr = state.spatialOp === 'central-diff'
        ? ('r=' + LK.fmt(rDiff, 2))
        : (state.spatialOp === 'adv-diff' ? ('ν=' + LK.fmt(cfl, 2) + ', r=' + LK.fmt(rDiff, 2)) : ('CFL=' + LK.fmt(cfl, 2)));
      setReadout(dom, 'cflR', paramStr, pal.text);
      setReadout(dom, 'status', isStable ? 'STABLE' : 'UNSTABLE', isStable ? pal.teal : pal.cardinal);

      var panel = { x: 0, y: 0, w: w, h: h };
      drawPanelHeader(ctx, panel, pal, 'MOL Spectrum Δt·λ(A_h) vs |R(z)| ≤ 1', state.timeScheme.toUpperCase());

      var leg = LK.drawLegendRow(
        ctx,
        [
          { label: '|R(z)| ≤ 1', color: pal.teal, marker: 'swatch' },
          { label: 'Stable Mode', color: pal.teal, marker: 'dot' },
          { label: 'Unstable Mode', color: pal.cardinal, marker: 'dot' }
        ],
        panel.x + 10,
        panel.y + 26,
        panel.w - 20,
        pal,
        { itemGap: 14, rowH: 20 }
      );

      var box = makeBox(panel, 60, 22, 28 + leg.height, 44);

      // 1:1 true aspect ratio complex plane centered around Re in [-6.0, 2.2]
      var yHalf = 4.2;
      var xSpan = Math.max(8.2, (2 * yHalf * box.w) / Math.max(60, box.h));
      var xMax = Math.min(2.8, xSpan * 0.28);
      var xMin = xMax - xSpan;
      // Snap bounds to 0.5 increments so cache hits cleanly on resize
      xMin = Math.round(xMin * 2) / 2;
      xMax = Math.round(xMax * 2) / 2;
      var bounds = { xMin: xMin, xMax: xMax, yMin: -yHalf, yMax: yHalf };

      var ax = LK.drawAxesGrid(ctx, box, [bounds.xMin, bounds.xMax], [bounds.yMin, bounds.yMax], pal, {
        xTicks: 6,
        yTicks: [-4, -2, 0, 2, 4],
        xLabel: 'Re(z)',
        showGrid: true,
        showZeroAxes: true
      });

      var grid = getStabGrid(state.timeScheme, bounds);
      var overlay = getOverlay(state.timeScheme, bounds, pal);

      ctx.save();
      ctx.drawImage(overlay, box.x, box.y, box.w, box.h);
      ctx.restore();
      strokeStabilityContour(ctx, box, grid, ax, pal.teal, 2.2);

      // Draw spectrum locus and discrete eigenvalue dots
      clipBox(ctx, box, function () {
        // Subtle closed locus connecting periodic Fourier modes
        ctx.save();
        ctx.strokeStyle = LK.withAlpha(pal.textMuted, 0.45);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (var i = 0; i <= scaled.length; i++) {
          var pt = scaled[i % scaled.length];
          var px = ax.toX(pt.re);
          var py = ax.toY(pt.im);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Eigenvalue dots
        for (var m = 0; m < scaled.length; m++) {
          var spt = scaled[m];
          var ex = ax.toX(spt.re);
          var ey = ax.toY(spt.im);
          ctx.fillStyle = spt.inside ? pal.teal : pal.cardinal;
          ctx.beginPath();
          ctx.arc(ex, ey, spt.inside ? 4.0 : 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Highlight worst mode
        var wp = scaled[worstIdx];
        if (!wp.inside) {
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(ax.toX(wp.re), ax.toY(wp.im), 8.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      });

      // Crisp diagnostic pill in top-right corner of plot
      var diagMsg = isStable
        ? 'All ' + mol.N + ' modes inside S'
        : outsideCount + ' modes outside S (UNSTABLE)';
      LK.drawLabelPill(
        ctx,
        diagMsg,
        box.x + box.w - 8,
        box.y + 18,
        pal,
        {
          align: 'right',
          font: LK.FONTS.monoBold,
          color: isStable ? pal.teal : pal.cardinal,
          border: isStable ? pal.teal : pal.cardinal,
          clampTo: box,
          clampPad: 6
        }
      );
    }

    draw();
    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 6 (Slide 16): von-neumann-cfl-lab
   * Von Neumann Analysis |G(ξ)|, Dispersion & Live 1D Wave / Diffusion PDE
   * ========================================================================= */

  EduDeck.registerLab('von-neumann-cfl-lab', function (mountEl, api) {
    var view = (api && api.config && api.config.view) || 'all';
    var isPolarView = view === 'polar';
    var isWaveView = view === 'wave';
    var N_GRID = 80;
    var DX = 1.0 / N_GRID;

    var ADV_SCHEMES = [
      { id: 'upwind', label: 'Upwind' },
      { id: 'lax-friedrichs', label: 'Lax-Friedrichs' },
      { id: 'lax-wendroff', label: 'Lax-Wendroff' },
      { id: 'crank-nicolson-adv', label: 'CN-Adv' },
      { id: 'ftcs-adv', label: 'FTCS-Adv' }
    ];
    var DIFF_SCHEMES = [
      { id: 'ftcs-diff', label: 'FTCS' },
      { id: 'btcs-diff', label: 'BTCS' },
      { id: 'cn-diff', label: 'CN-Diff' }
    ];

    var state = {
      mode: 'advection',
      scheme: 'lax-wendroff',
      cfl: 0.75,
      r: 0.45,
      stepCount: 24,
      playing: false,
      slideActive: true,
      accumSec: 0
    };

    var readoutDefs = isWaveView
      ? [
          { id: 'stepN', label: 'Step n', value: '24' },
          { id: 'maxG', label: 'max |G(ξ)|', value: '--' },
          { id: 'param', label: 'CFL ν / r', value: '0.75' },
          { id: 'stab', label: 'Stability', value: 'Stable' }
        ]
      : [
          { id: 'maxG', label: 'max |G(ξ)|', value: '--' },
          { id: 'param', label: 'CFL ν / r', value: '0.75' },
          { id: 'phase', label: 'Phase Ratio', value: '--' },
          { id: 'stab', label: 'Stability', value: 'Stable' }
        ];

    var dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: readoutDefs,
      sliders: [
        {
          id: 'param',
          label: 'CFL ν',
          min: 0.10,
          max: 1.40,
          step: 0.05,
          value: state.cfl,
          format: function (v) { return LK.fmt(v, 2); }
        }
      ]
    });

    // Mode toggle pills
    LK.createPillGroup(
      dom.toolbar,
      [
        { id: 'advection', label: 'Advection' },
        { id: 'diffusion', label: 'Diffusion' }
      ],
      state.mode,
      function (id) {
        if (state.mode === id) return;
        state.mode = id;
        state.scheme = id === 'advection' ? 'lax-wendroff' : 'ftcs-diff';
        state.playing = false;
        updatePlayButton();
        rebuildSchemePills();
        syncParamSlider();
        draw();
      }
    );

    var schemeWrap = document.createElement('div');
    schemeWrap.style.display = 'inline-flex';
    dom.toolbar.appendChild(schemeWrap);

    function rebuildSchemePills() {
      schemeWrap.innerHTML = '';
      var list = state.mode === 'advection' ? ADV_SCHEMES : DIFF_SCHEMES;
      LK.createPillGroup(schemeWrap, list, state.scheme, function (id) {
        state.scheme = id;
        draw();
      });
    }
    rebuildSchemePills();

    // Play / Step / Reset actions (shown in wave and all views)
    var actionCtrl = null;
    if (!isPolarView) {
      actionCtrl = LK.createPillGroup(
        dom.toolbar,
        [
          { id: 'play', label: 'Play', actionOnly: true },
          { id: 'step', label: '+4 Steps', actionOnly: true },
          { id: 'reset', label: 'Reset', actionOnly: true }
        ],
        null,
        function (id) {
          if (id === 'play') {
            state.playing = !state.playing;
            updatePlayButton();
          } else if (id === 'step') {
            state.playing = false;
            updatePlayButton();
            state.stepCount = (state.stepCount + 4) % 140;
            draw();
          } else if (id === 'reset') {
            state.playing = false;
            updatePlayButton();
            state.stepCount = 0;
            draw();
          }
        }
      );
    }

    function updatePlayButton() {
      if (!actionCtrl || !actionCtrl.buttons.play) return;
      var btn = actionCtrl.buttons.play;
      btn.textContent = state.playing ? 'Pause' : 'Play';
      btn.classList.toggle('is-active', state.playing);
    }

    function syncParamSlider() {
      var s = dom.sliders.param;
      if (state.mode === 'advection') {
        s.labelEl.innerHTML = LK.formatMathHtml('CFL ν');
        s.input.min = '0.10';
        s.input.max = '1.40';
        s.input.step = '0.05';
        s.input.value = String(state.cfl);
        s.valEl.textContent = LK.fmt(state.cfl, 2);
      } else {
        s.labelEl.innerHTML = LK.formatMathHtml('Fourier r');
        s.input.min = '0.10';
        s.input.max = '1.50';
        s.input.step = '0.05';
        s.input.value = String(state.r);
        s.valEl.textContent = LK.fmt(state.r, 2);
      }
    }

    dom.sliders.param.input.addEventListener('input', function () {
      var val = parseFloat(this.value);
      if (state.mode === 'advection') state.cfl = val;
      else state.r = val;
      dom.sliders.param.valEl.textContent = LK.fmt(val, 2);
      if (state.stepCount === 0) state.stepCount = 20;
      draw();
    });

    // Smooth periodic initial conditions & exact analytical evolutions
    var xGrid = new Array(N_GRID);
    var u0Adv = new Array(N_GRID);
    var u0Diff = new Array(N_GRID);
    var DIFF_SIGMA = 0.085;
    var DIFF_MODES = 18;
    var diffFourierA = [];
    for (var mIdx = 0; mIdx <= DIFF_MODES; mIdx++) {
      var weight = mIdx === 0 ? 1.0 : 2.0;
      diffFourierA.push(weight * Math.sqrt(2 * Math.PI) * DIFF_SIGMA * Math.exp(-2 * Math.PI * Math.PI * DIFF_SIGMA * DIFF_SIGMA * mIdx * mIdx));
    }

    function evalAdvInitial(x) {
      var u = (((x - 0.28) % 1.0) + 1.0) % 1.0;
      var d = u > 0.5 ? u - 1.0 : u;
      // Smooth super-Gaussian packet: exposes both numerical diffusion and dispersion clearly
      return Math.exp(-Math.pow(d / 0.095, 4));
    }

    function evalDiffExact(x, steps, rVal) {
      var sum = 0;
      for (var m = 0; m <= DIFF_MODES; m++) {
        var kDx = 2 * Math.PI * m * DX;
        var decay = Math.exp(-rVal * steps * kDx * kDx);
        sum += diffFourierA[m] * decay * Math.cos(2 * Math.PI * m * (x - 0.5));
      }
      return sum;
    }

    for (var gi = 0; gi < N_GRID; gi++) {
      xGrid[gi] = gi * DX;
      u0Adv[gi] = evalAdvInitial(xGrid[gi]);
      u0Diff[gi] = evalDiffExact(xGrid[gi], 0, 0);
    }

    var xiGrid = [];
    for (var xi = 0; xi <= 120; xi++) xiGrid.push((Math.PI * xi) / 120);

    function draw() {
      var pal = api.getPalette();
      var fit = LK.fitCanvas(dom.canvas, 370, isWaveView ? undefined : { breakpoint: 560, minH: 580 });
      if (!fit) return;
      var ctx = fit.ctx;
      var w = fit.w;
      var h = fit.h;

      clearStage(ctx, w, h, pal);

      var isAdv = state.mode === 'advection';
      var absG = new Array(xiGrid.length);
      var reG = new Array(xiGrid.length);
      var imG = new Array(xiGrid.length);
      var phaseR = new Array(xiGrid.length);
      var exactDiffG = new Array(xiGrid.length);
      var maxG = 0;

      for (var i = 0; i < xiGrid.length; i++) {
        var th = xiGrid[i];
        var vn = K.vonNeumannAnalysis(state.scheme, th, state.cfl, state.r);
        absG[i] = vn.abs;
        reG[i] = vn.re;
        imG[i] = vn.im;
        if (vn.abs > maxG) maxG = vn.abs;
        phaseR[i] = isAdv && Number.isFinite(vn.phaseSpeedRatio) ? vn.phaseSpeedRatio : NaN;
        exactDiffG[i] = Math.exp(-state.r * th * th);
      }

      var vnMid = K.vonNeumannAnalysis(state.scheme, Math.PI * 0.5, state.cfl, state.r);
      var isStable = maxG <= 1.0 + 1e-6;

      if (isWaveView) {
        setReadout(dom, 'stepN', String(state.stepCount), pal.text);
        setReadout(dom, 'maxG', LK.fmt(maxG, 3), isStable ? pal.teal : pal.cardinal);
        setReadout(dom, 'param', isAdv ? ('ν=' + LK.fmt(state.cfl, 2)) : ('r=' + LK.fmt(state.r, 2)), pal.text);
        setReadout(dom, 'stab', isStable ? 'STABLE' : 'UNSTABLE', isStable ? pal.teal : pal.cardinal);
      } else {
        setReadout(dom, 'maxG', LK.fmt(maxG, 3), isStable ? pal.teal : pal.cardinal);
        setReadout(dom, 'param', isAdv ? ('ν=' + LK.fmt(state.cfl, 2)) : ('r=' + LK.fmt(state.r, 2)), pal.text);
        setReadout(
          dom,
          'phase',
          isAdv && Number.isFinite(vnMid.phaseSpeedRatio) ? LK.fmt(vnMid.phaseSpeedRatio, 3) : 'Pure Damp',
          pal.blue
        );
        setReadout(dom, 'stab', isStable ? 'STABLE' : 'UNSTABLE', isStable ? pal.teal : pal.cardinal);
      }

      function drawPolarComplexPanel(panel) {
        drawPanelHeader(ctx, panel, pal, 'Complex Locus G(ξ) in ℂ', isStable ? '|G| ≤ 1' : '|G| > 1');
        var boxP = makeBox(panel, 58, 20, 38, 44);
        var lim = Math.max(1.35, Math.min(2.4, maxG * 1.15));
        var spanY = 2 * lim;
        var spanX = Math.max(spanY, (spanY * boxP.w) / Math.max(40, boxP.h));
        var halfX = spanX * 0.5;
        var halfY = (spanX * boxP.h / Math.max(40, boxP.w)) * 0.5;

        var axP = LK.drawAxesGrid(ctx, boxP, [-halfX, halfX], [-halfY, halfY], pal, {
          xTicks: 5,
          yTicks: 5,
          xLabel: 'Re(G)',
          showGrid: true,
          showZeroAxes: true
        });

        clipBox(ctx, boxP, function () {
          // Unit circle |G| = 1
          var ucX = [], ucY = [];
          for (var u = 0; u <= 120; u++) {
            var a = (2 * Math.PI * u) / 120;
            ucX.push(Math.cos(a));
            ucY.push(Math.sin(a));
          }
          ctx.save();
          ctx.fillStyle = LK.withAlpha(pal.teal, 0.10);
          ctx.beginPath();
          for (var u2 = 0; u2 < ucX.length; u2++) {
            if (u2 === 0) ctx.moveTo(axP.toX(ucX[u2]), axP.toY(ucY[u2]));
            else ctx.lineTo(axP.toX(ucX[u2]), axP.toY(ucY[u2]));
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          strokePolyline(ctx, ucX, ucY, axP, pal.axis, 1.5, [5, 4]);

          // Mirror for full xi in [-pi, pi]
          var fullRe = reG.slice().reverse().concat(reG.slice(1));
          var fullIm = imG.map(function (v) { return -v; }).reverse().concat(imG.slice(1));
          strokePolyline(ctx, fullRe, fullIm, axP, isStable ? pal.teal : pal.cardinal, 2.5);

          // Highlight xi = pi/2 and xi = pi points
          var vnPi = K.vonNeumannAnalysis(state.scheme, Math.PI, state.cfl, state.r);
          ctx.save();
          ctx.fillStyle = pal.amber;
          ctx.beginPath();
          ctx.arc(axP.toX(vnMid.re), axP.toY(vnMid.im), 5.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.fillStyle = vnPi.abs <= 1.0 + 1e-6 ? pal.blue : pal.cardinal;
          ctx.beginPath();
          ctx.arc(axP.toX(vnPi.re), axP.toY(vnPi.im), 5.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
      }

      function drawGainPhasePanel(panel) {
        drawPanelHeader(ctx, panel, pal, isAdv ? '|G(ξ)| & Phase Speed' : 'Amplification |G(ξ)|');
        var legL = LK.drawLegendRow(
          ctx,
          isAdv
            ? [
                { label: '|G(ξ)|', color: isStable ? pal.teal : pal.cardinal },
                { label: 'c_num / c', color: pal.blue, dash: [5, 3] }
              ]
            : [
                { label: '|G(ξ)|', color: isStable ? pal.teal : pal.cardinal },
                { label: 'Exact exp(-rξ²)', color: pal.textMuted, dash: [5, 4] }
              ],
          panel.x + 10,
          panel.y + 26,
          panel.w - 20,
          pal,
          { itemGap: 12, rowH: 20 }
        );

        var boxL = makeBox(panel, 58, 20, Math.max(38, 28 + legL.height), 44);
        var yMaxL = Math.max(1.35, Math.min(2.6, maxG * 1.12));
        var axL = LK.drawAxesGrid(ctx, boxL, [0, Math.PI], [0, yMaxL], pal, {
          xTicks: [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75, Math.PI],
          xFormat: function (v) {
            if (v < 0.1) return '0';
            if (Math.abs(v - Math.PI * 0.5) < 0.1) return 'π/2';
            if (Math.abs(v - Math.PI) < 0.1) return 'π';
            return '';
          },
          yTicks: 4,
          xLabel: 'ξ = kΔx',
          showGrid: true,
          showZeroAxes: false
        });

        LK.drawDashed(ctx, boxL.x, axL.toY(1.0), boxL.x + boxL.w, axL.toY(1.0), pal.axis, [5, 4], 1.3);

        clipBox(ctx, boxL, function () {
          if (isAdv) {
            strokePolyline(ctx, xiGrid, phaseR, axL, pal.blue, 2.0, [5, 3]);
          } else {
            strokePolyline(ctx, xiGrid, exactDiffG, axL, pal.textMuted, 1.8, [5, 4]);
          }
          strokePolyline(ctx, xiGrid, absG, axL, isStable ? pal.teal : pal.cardinal, 2.6);
        });
      }

      function drawWavePanel(panel) {
        var stepsRun = state.stepCount;
        var u0 = isAdv ? u0Adv : u0Diff;
        var pde = stepsRun > 0
          ? K.stepPDE1D(state.scheme, u0, state.cfl, state.r, stepsRun)
          : { u: u0, diverged: false, steps: 0, maxAbs: 1.0 };

        var uExact = new Array(N_GRID);
        for (var k = 0; k < N_GRID; k++) {
          uExact[k] = isAdv
            ? evalAdvInitial(xGrid[k] - stepsRun * state.cfl * DX)
            : evalDiffExact(xGrid[k], stepsRun, state.r);
        }

        drawPanelHeader(ctx, panel, pal, isAdv ? '1D Advection Wave' : '1D Diffusion Profile', 'n=' + pde.steps);
        var legR = LK.drawLegendRow(
          ctx,
          [
            { label: 'Numerical', color: pde.diverged || !isStable ? pal.cardinal : pal.teal },
            { label: 'Exact', color: pal.textMuted, dash: [5, 4] }
          ],
          panel.x + 10,
          panel.y + 26,
          panel.w - 20,
          pal,
          { itemGap: 14, rowH: 20 }
        );

        var boxR = makeBox(panel, 58, 20, Math.max(38, 28 + legR.height), 42);
        var axR = LK.drawAxesGrid(ctx, boxR, [0, 1], [-0.45, 1.45], pal, {
          xTicks: [0, 0.25, 0.5, 0.75, 1.0],
          yTicks: [-0.4, 0, 0.5, 1.0, 1.4],
          xLabel: 'x',
          showGrid: true,
          showZeroAxes: true
        });

        var xWrap = xGrid.concat([1.0]);
        clipBox(ctx, boxR, function () {
          strokePolyline(ctx, xWrap, uExact.concat([uExact[0]]), axR, pal.textMuted, 1.9, [5, 4]);
          strokePolyline(ctx, xWrap, pde.u.concat([pde.u[0]]), axR, pde.diverged || !isStable ? pal.cardinal : pal.teal, 2.5);
        });

        if (pde.diverged || (!isStable && pde.maxAbs > 1.5)) {
          LK.drawLabelPill(
            ctx,
            'Blow-up (|G|=' + LK.fmt(maxG, 2) + ')',
            boxR.x + boxR.w - 8,
            boxR.y + 18,
            pal,
            { align: 'right', font: LK.FONTS.monoBold, color: pal.cardinal, border: pal.cardinal, clampTo: boxR, clampPad: 6 }
          );
        }
      }

      if (isWaveView) {
        drawWavePanel({ x: 0, y: 0, w: w, h: h });
        return;
      }

      var cols = splitDualHorizontalOrStack(w, h, 560, 0.47, 10);
      if (!cols.stacked) {
        LK.drawDivider(ctx, cols.left.w + 5, 8, cols.left.w + 5, h - 8, pal);
      } else {
        LK.drawDivider(ctx, 8, cols.left.h + 5, w - 8, cols.left.h + 5, pal);
      }

      if (isPolarView) {
        drawPolarComplexPanel(cols.left);
        drawGainPhasePanel(cols.right);
        return;
      }

      drawGainPhasePanel(cols.left);
      drawWavePanel(cols.right);
    }

    api.registerAnimationLoop(function (dtSec) {
      if (!state.playing || !state.slideActive) return;
      state.accumSec += dtSec;
      if (state.accumSec >= 0.085) {
        state.accumSec = 0;
        state.stepCount = (state.stepCount + 1) % 120;
        draw();
      }
    });

    draw();
    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () {
        state.slideActive = true;
        draw();
      },
      onSlideLeave: function () {
        state.slideActive = false;
        state.playing = false;
        updatePlayButton();
      }
    };
  });

  /* =========================================================================
   * LAB 7 (Slide 17): parareal-lab
   * Parallel-in-Time Parareal Convergence, Exact Slice Lock-In & Speedup
   * ========================================================================= */

  EduDeck.registerLab('parareal-lab', function (mountEl, api) {
    var view = (api && api.config && api.config.view) || 'all';
    var isPipeView = view === 'pipeline';
    var isSpeedView = view === 'speedup';
    var K_MAX = 6;

    var state = {
      preset: 'oscillator',
      iterK: 2,
      P: 8,
      costRatio: 0.06
    };

    var readoutDefs = isPipeView
      ? [
          { id: 'iterK', label: 'Iter k', value: '2' },
          { id: 'maxErr', label: 'Max Error', value: '--' },
          { id: 'exactSlices', label: 'Exact Slices', value: '2 / 8' },
          { id: 'slicesP', label: 'Slices P', value: '8' }
        ]
      : (isSpeedView
        ? [
            { id: 'iterK', label: 'Iter k', value: '2' },
            { id: 'maxErr', label: 'Max Error', value: '--' },
            { id: 'speedup', label: 'Speedup S', value: '--' },
            { id: 'bound', label: 'Bound P/k', value: '4.00×' }
          ]
        : [
            { id: 'iterK', label: 'Iter k', value: '2' },
            { id: 'maxErr', label: 'Max Error', value: '--' },
            { id: 'exactSlices', label: 'Exact Slices', value: '2 / 8' },
            { id: 'speedup', label: 'Speedup S', value: '--' }
          ]);

    var sliderDefs = [
      {
        id: 'iterK',
        label: 'Iteration k',
        min: 0,
        max: K_MAX,
        step: 1,
        value: state.iterK,
        format: function (v) { return String(Math.round(v)); }
      },
      {
        id: 'P',
        label: 'Slices P',
        min: 4,
        max: 16,
        step: 2,
        value: state.P,
        format: function (v) { return String(Math.round(v)); }
      }
    ];
    if (!isPipeView) {
      sliderDefs.push({
        id: 'costRatio',
        label: 'Cost c_G / c_F',
        min: 0.02,
        max: 0.20,
        step: 0.02,
        value: state.costRatio,
        format: function (v) { return LK.fmt(v, 2); }
      });
    }

    var dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: readoutDefs,
      sliders: sliderDefs
    });

    LK.createPillGroup(
      dom.toolbar,
      [
        { id: 'oscillator', label: 'Damped Oscillator' },
        { id: 'stiff', label: 'Stiff Decay' }
      ],
      state.preset,
      function (id) {
        state.preset = id;
        draw();
      }
    );

    dom.sliders.iterK.input.addEventListener('input', function () {
      state.iterK = parseInt(this.value, 10);
      dom.sliders.iterK.valEl.textContent = String(state.iterK);
      draw();
    });
    dom.sliders.P.input.addEventListener('input', function () {
      state.P = parseInt(this.value, 10);
      dom.sliders.P.valEl.textContent = String(state.P);
      draw();
    });
    if (dom.sliders.costRatio) {
      dom.sliders.costRatio.input.addEventListener('input', function () {
        state.costRatio = parseFloat(this.value);
        dom.sliders.costRatio.valEl.textContent = LK.fmt(state.costRatio, 2);
        draw();
      });
    }

    var pararealCache = {};
    function getPararealRun(preset, P) {
      var key = preset + '|' + P;
      if (pararealCache[key]) return pararealCache[key];

      var res;
      if (preset === 'oscillator') {
        res = K.runParareal({
          P: P,
          kMax: K_MAX + 1,
          t0: 0.0,
          tEnd: 8.0,
          omega: 1.5,
          zeta: 0.30,
          nonlinearity: 0.15,
          y0: [1.0, 0.0],
          coarseMethod: 'rk2',
          coarseSubsteps: 2,
          fineMethod: 'rk4',
          fineSubsteps: 28
        });
      } else {
        var ch = K.problems.curtissHirschfelder(24.0);
        res = K.runParareal({
          P: P,
          kMax: K_MAX + 1,
          t0: 0.0,
          tEnd: 6.0,
          f: ch.f,
          jac: ch.jac,
          y0: 2.0,
          coarseMethod: 'be',
          coarseSubsteps: 1,
          fineMethod: 'radau2',
          fineSubsteps: 14
        });
      }
      pararealCache[key] = res;
      return res;
    }

    function scalarVal(y) {
      return Array.isArray(y) ? y[0] : y;
    }

    function draw() {
      var pal = api.getPalette();
      var fit = LK.fitCanvas(dom.canvas, view === 'all' ? 390 : 370, isPipeView ? undefined : { breakpoint: 560, minH: view === 'all' ? 620 : 560 });
      if (!fit) return;
      var ctx = fit.ctx;
      var w = fit.w;
      var h = fit.h;

      clearStage(ctx, w, h, pal);

      var pr = getPararealRun(state.preset, state.P);
      var k = state.iterK;
      var errK = pr.errByIter[k];
      var lockedSlices = Math.min(k, state.P);
      var speedupK = state.P / (k + state.P * state.costRatio);

      setReadout(dom, 'iterK', String(k), pal.text);
      setReadout(dom, 'maxErr', errK < 1e-13 ? '<1e-13' : LK.fmtSci(errK), errK < 1e-3 ? pal.teal : pal.amber);
      if (isPipeView) {
        setReadout(dom, 'exactSlices', lockedSlices + ' / ' + state.P, pal.teal);
        setReadout(dom, 'slicesP', String(state.P), pal.text);
      } else if (isSpeedView) {
        setReadout(
          dom,
          'speedup',
          k === 0 ? 'Coarse' : (LK.fmt(speedupK, 2) + '×'),
          k === 0 ? pal.textMuted : (speedupK >= 1.0 ? pal.teal : pal.cardinal)
        );
        setReadout(dom, 'bound', k === 0 ? 'Inf' : (LK.fmt(state.P / k, 2) + '×'), pal.blue);
      } else {
        setReadout(dom, 'exactSlices', lockedSlices + ' / ' + state.P, pal.teal);
        setReadout(
          dom,
          'speedup',
          k === 0 ? 'Coarse' : (LK.fmt(speedupK, 2) + '×'),
          k === 0 ? pal.textMuted : (speedupK >= 1.0 ? pal.teal : pal.cardinal)
        );
      }

      function drawTrajectoryPanel(panel) {
        drawPanelHeader(ctx, panel, pal, 'Parareal U^k(t) vs Fine', 'P=' + state.P + ', k=' + k);
        var legL = LK.drawLegendRow(
          ctx,
          [
            { label: 'Fine Ref', color: pal.textMuted, dash: [5, 4] },
            { label: 'Locked (n≤k)', color: pal.teal },
            { label: 'Active Slice', color: pal.cardinal }
          ],
          panel.x + 10,
          panel.y + 26,
          panel.w - 20,
          pal,
          { itemGap: 12, rowH: 20 }
        );

        var boxL = makeBox(panel, 58, 20, Math.max(38, 28 + legL.height), 44);
        var yRangeL = state.preset === 'oscillator' ? [-1.15, 1.25] : [-1.25, 2.2];
        var axL = LK.drawAxesGrid(ctx, boxL, [pr.t0, pr.tEnd], yRangeL, pal, {
          xTicks: 5,
          yTicks: 5,
          xLabel: 'Time t',
          showGrid: true,
          showZeroAxes: true
        });

        clipBox(ctx, boxL, function () {
          if (lockedSlices > 0) {
            var xLockEnd = axL.toX(pr.sliceTimes[lockedSlices]);
            ctx.save();
            ctx.fillStyle = LK.withAlpha(pal.teal, 0.11);
            ctx.fillRect(boxL.x, boxL.y, xLockEnd - boxL.x, boxL.h);
            ctx.restore();
          }

          for (var sIdx = 1; sIdx < state.P; sIdx++) {
            var sx = axL.toX(pr.sliceTimes[sIdx]);
            LK.drawDashed(ctx, sx, boxL.y, sx, boxL.y + boxL.h, LK.withAlpha(pal.border, 0.9), [3, 4], 1.0);
          }

          var fineY = pr.fineRef.y.map(scalarVal);
          strokePolyline(ctx, pr.fineRef.t, fineY, axL, pal.textMuted, 1.9, [5, 4]);

          var slicesK = pr.fineSlicesByIter[k];
          var nodesK = pr.nodesByIter[k];

          if (slicesK) {
            for (var n = 0; n < state.P; n++) {
              var seg = slicesK[n];
              var isLocked = n < lockedSlices;
              var segCol = isLocked ? pal.teal : pal.cardinal;
              var segY = seg.y.map(scalarVal);
              strokePolyline(ctx, seg.t, segY, axL, segCol, isLocked ? 2.5 : 2.2);

              if (n < state.P - 1) {
                var yEndSlice = segY[segY.length - 1];
                var yNextNode = scalarVal(nodesK[n + 1]);
                if (Math.abs(yEndSlice - yNextNode) > 1e-3) {
                  var jx = axL.toX(pr.sliceTimes[n + 1]);
                  LK.drawDashed(ctx, jx, axL.toY(yEndSlice), jx, axL.toY(yNextNode), pal.amber, [2, 2], 1.8);
                }
              }
            }
          }

          ctx.save();
          for (var nn = 0; nn <= state.P; nn++) {
            var nx = axL.toX(pr.sliceTimes[nn]);
            var ny = axL.toY(scalarVal(nodesK[nn]));
            ctx.fillStyle = nn <= lockedSlices ? pal.teal : pal.amber;
            ctx.beginPath();
            ctx.arc(nx, ny, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = pal.surface;
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
          ctx.restore();
        });
      }

      function drawPipelineBar(panel) {
        drawPanelHeader(ctx, panel, pal, 'Parallel Fine Slabs F_n (Iter k=' + k + ')', 'Serial G + Parallel F');
        var padL = 58;
        var padR = 20;
        var barX = panel.x + padL;
        var barW = Math.max(80, panel.w - padL - padR);
        var barY = panel.y + 34;
        var barH = Math.max(24, Math.min(34, panel.h - 42));
        var sliceW = barW / state.P;

        ctx.save();
        for (var n = 0; n < state.P; n++) {
          var isLocked = n < lockedSlices;
          var rx = barX + n * sliceW;
          var rw = Math.max(4, sliceW - 3);
          ctx.fillStyle = LK.withAlpha(isLocked ? pal.teal : pal.cardinal, isLocked ? 0.24 : 0.16);
          ctx.fillRect(rx, barY, rw, barH);
          ctx.strokeStyle = isLocked ? pal.teal : pal.cardinal;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(rx + 0.5, barY + 0.5, Math.max(2, rw - 1), barH - 1);

          if (sliceW >= 34) {
            ctx.font = LK.FONTS.mono;
            ctx.fillStyle = pal.text;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('S' + (n + 1), rx + rw * 0.5, barY + barH * 0.5 + 0.5);
          }
        }
        ctx.restore();
      }

      function drawErrorPanel(panel) {
        drawPanelHeader(ctx, panel, pal, 'log₁₀‖U^k - U_fine‖', state.preset === 'oscillator' ? 'Oscillator' : 'Stiff Decay');
        var boxE = makeBox(panel, 58, 20, 38, 42);
        var axE = LK.drawAxesGrid(ctx, boxE, [0, K_MAX], [-14, 1], pal, {
          xTicks: [0, 1, 2, 3, 4, 5, 6],
          yTicks: [-12, -8, -4, 0],
          xLabel: 'Iter k',
          showGrid: true,
          showZeroAxes: false
        });

        var kPts = [];
        var logErrPts = [];
        for (var ik = 0; ik <= K_MAX; ik++) {
          kPts.push(ik);
          logErrPts.push(LK.clamp(Math.log10(Math.max(pr.errByIter[ik], 1e-14)), -14, 1));
        }

        clipBox(ctx, boxE, function () {
          strokePolyline(ctx, kPts, logErrPts, axE, pal.blue, 2.5);
          ctx.save();
          for (var ii = 0; ii < kPts.length; ii++) {
            var isCur = ii === k;
            ctx.fillStyle = isCur ? pal.cardinal : pal.blue;
            ctx.beginPath();
            ctx.arc(axE.toX(kPts[ii]), axE.toY(logErrPts[ii]), isCur ? 5.6 : 3.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });
      }

      function drawSpeedupPanel(panel) {
        drawPanelHeader(ctx, panel, pal, 'Speedup S(k)', 'P=' + state.P);
        var boundMax = isSpeedView ? Math.min(state.P, state.P * 1.1) : (state.P / (1 + state.P * state.costRatio)) * 1.18;
        var sMax = Math.max(2.5, Math.ceil(boundMax));
        var padTopS = 38;
        if (isSpeedView) {
          var legS = LK.drawLegendRow(
            ctx,
            [
              { label: 'Speedup S(k)', color: pal.teal },
              { label: 'Bound P/k', color: pal.textMuted, dash: [5, 4] }
            ],
            panel.x + 10,
            panel.y + 26,
            panel.w - 20,
            pal,
            { itemGap: 12, rowH: 20 }
          );
          padTopS = Math.max(38, 28 + legS.height);
        }
        var boxS = makeBox(panel, 58, 20, padTopS, 42);
        var axS = LK.drawAxesGrid(ctx, boxS, [1, K_MAX], [0, sMax], pal, {
          xTicks: [1, 2, 3, 4, 5, 6],
          yTicks: 4,
          xLabel: 'Iter k',
          showGrid: true,
          showZeroAxes: false
        });

        LK.drawDashed(ctx, boxS.x, axS.toY(1.0), boxS.x + boxS.w, axS.toY(1.0), pal.axis, [5, 4], 1.3);

        var ksS = [];
        var spVals = [];
        var idealVals = [];
        for (var sk = 1; sk <= K_MAX; sk++) {
          ksS.push(sk);
          spVals.push(state.P / (sk + state.P * state.costRatio));
          idealVals.push(state.P / sk);
        }

        clipBox(ctx, boxS, function () {
          if (isSpeedView) {
            strokePolyline(ctx, ksS, idealVals, axS, LK.withAlpha(pal.textMuted, 0.55), 1.7, [5, 4]);
          }
          strokePolyline(ctx, ksS, spVals, axS, pal.teal, 2.5);
          ctx.save();
          for (var j = 0; j < ksS.length; j++) {
            var isCurS = ksS[j] === k;
            var sCol = spVals[j] >= 1.0 ? pal.teal : pal.cardinal;
            ctx.fillStyle = isCurS ? pal.amber : sCol;
            ctx.beginPath();
            ctx.arc(axS.toX(ksS[j]), axS.toY(spVals[j]), isCurS ? 5.6 : 3.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });

        LK.drawLabelPill(
          ctx,
          'S=1 breakeven',
          boxS.x + 8,
          axS.toY(1.0) - 14,
          pal,
          { align: 'left', font: LK.FONTS.mono, color: pal.textMuted, clampTo: boxS, clampPad: 4 }
        );
      }

      if (isPipeView) {
        var pipeRows = splitVertical({ x: 0, y: 0, w: w, h: h }, 0.74, 8);
        LK.drawDivider(ctx, 8, pipeRows.top.h + 4, w - 8, pipeRows.top.h + 4, pal);
        drawTrajectoryPanel(pipeRows.top);
        drawPipelineBar(pipeRows.bottom);
        return;
      }

      if (isSpeedView) {
        var colsSp = splitDualHorizontalOrStack(w, h, 560, 0.50, 10);
        if (!colsSp.stacked) {
          LK.drawDivider(ctx, colsSp.left.w + 5, 8, colsSp.left.w + 5, h - 8, pal);
        } else {
          LK.drawDivider(ctx, 8, colsSp.left.h + 5, w - 8, colsSp.left.h + 5, pal);
        }
        drawErrorPanel(colsSp.left);
        drawSpeedupPanel(colsSp.right);
        return;
      }

      // Default 'all' view
      var cols = splitDualHorizontalOrStack(w, h, 560, 0.56, 10);
      if (!cols.stacked) {
        LK.drawDivider(ctx, cols.left.w + 5, 8, cols.left.w + 5, h - 8, pal);
      } else {
        LK.drawDivider(ctx, 8, cols.left.h + 5, w - 8, cols.left.h + 5, pal);
      }
      drawTrajectoryPanel(cols.left);
      var rightSplit = splitVertical(cols.right, 0.52, 8);
      drawErrorPanel(rightSplit.top);
      drawSpeedupPanel(rightSplit.bottom);
    }

    draw();
    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 8 (Slide 18): method-selector-lab
   * Widescreen Integrator Benchmark & Work-Precision Pareto Front Workbench
   * ========================================================================= */

  EduDeck.registerLab('method-selector-lab', function (mountEl, api) {
    var view = (api && api.config && api.config.view) || 'all';
    var BENCHMARKS = [
      { id: 'oscillator', label: 'Damped Oscillator', stiffClass: 'Non-Stiff' },
      { id: 'stiff', label: 'Stiff Decay (λ=80)', stiffClass: 'Stiff (κ=80)' },
      { id: 'kepler', label: 'Kepler Orbit', stiffClass: 'Hamiltonian' },
      { id: 'vdp', label: 'Van der Pol (μ=15)', stiffClass: 'Stiff Nonlinear' },
      { id: 'advdiff', label: 'Advection-Diffusion', stiffClass: 'Stiff MOL PDE' }
    ];

    var INTEGRATORS = [
      { id: 'fe', label: 'FE', colorKey: 'cardinal', dash: [5, 3], marker: 'circle', defaultOn: true },
      { id: 'rk2', label: 'RK2', colorKey: 'amber', dash: [3, 3], marker: 'square', defaultOn: false },
      { id: 'rk4', label: 'RK4', colorKey: 'amber', dash: null, marker: 'diamond', defaultOn: true },
      { id: 'dopri5', label: 'DOPRI5', colorKey: 'teal', dash: null, marker: 'star', defaultOn: true },
      { id: 'cn', label: 'CN', colorKey: 'blue', dash: [6, 3], marker: 'triangle', defaultOn: true },
      { id: 'be', label: 'BE', colorKey: 'textMuted', dash: [4, 4], marker: 'circle', defaultOn: false },
      { id: 'bdf2', label: 'BDF2', colorKey: 'blue', dash: null, marker: 'square', defaultOn: true },
      { id: 'radau2', label: 'Radau IIA', colorKey: 'cardinal', dash: null, marker: 'diamond', defaultOn: true },
      { id: 'verlet', label: 'Verlet', colorKey: 'teal', dash: [4, 2], marker: 'triangle', defaultOn: true }
    ];

    var cfgBench = api && api.config && api.config.benchmark;
    var validBench = BENCHMARKS.some(function (b) { return b.id === cfgBench; });
    var state = {
      view: view,
      benchmark: validBench ? cfgBench : 'stiff',
      active: {}
    };
    INTEGRATORS.forEach(function (m) { state.active[m.id] = m.defaultOn; });

    var dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'bestPareto', label: 'Best Pareto', value: '--' },
        { id: 'stiffClass', label: 'Stiffness Class', value: 'Stiff (κ=80)' },
        { id: 'fastest', label: 'Fastest @ 1e-3', value: '--' },
        { id: 'diverged', label: 'Diverged Count', value: '0' }
      ]
    });

    LK.createPillGroup(
      dom.toolbar,
      BENCHMARKS.map(function (b) { return { id: b.id, label: b.label }; }),
      state.benchmark,
      function (id) {
        state.benchmark = id;
        draw();
      }
    );

    LK.createToggleRow(
      dom.toolbar,
      INTEGRATORS.map(function (m) {
        return {
          id: m.id,
          label: m.label,
          color: m.colorKey === 'textMuted' ? 'var(--ink-muted)' : m.colorKey,
          active: state.active[m.id]
        };
      }),
      function (nextState) {
        state.active = nextState;
        draw();
      },
      { minActive: 1, ariaLabel: 'Benchmark integrators' }
    );

    function vecErr2(a, b) {
      if (typeof a === 'number') {
        var d0 = a - b;
        return Number.isFinite(d0) ? Math.abs(d0) : Infinity;
      }
      var s = 0;
      for (var i = 0; i < a.length; i++) {
        var d = a[i] - b[i];
        if (!Number.isFinite(d)) return Infinity;
        s += d * d;
      }
      return Math.sqrt(s);
    }

    // Build exact 1D periodic MOL Advection-Diffusion benchmark (N = 20)
    function makeAdvDiffBench() {
      var N = 20;
      var dx = 1.0 / N;
      var c = 0.5;
      var nu = 0.015;
      var tEnd = 0.5;
      var x = new Array(N);
      var u0 = new Array(N);
      for (var i = 0; i < N; i++) {
        x[i] = i * dx;
        var s = Math.sin(Math.PI * (x[i] - 0.3));
        u0[i] = Math.exp(-16.0 * s * s);
      }

      // Constant sparse-band Jacobian A_h
      var A = new Array(N);
      for (var r = 0; r < N; r++) {
        A[r] = new Array(N);
        for (var col = 0; col < N; col++) A[r][col] = 0;
        var rm = (r - 1 + N) % N;
        var rp = (r + 1) % N;
        A[r][rm] += c / dx + nu / (dx * dx);
        A[r][r] += -c / dx - (2 * nu) / (dx * dx);
        A[r][rp] += nu / (dx * dx);
      }

      function f(t, u) {
        var out = new Array(N);
        for (var k = 0; k < N; k++) {
          var km = (k - 1 + N) % N;
          var kp = (k + 1) % N;
          out[k] = (-c * (u[k] - u[km])) / dx + (nu * (u[kp] - 2 * u[k] + u[km])) / (dx * dx);
        }
        return out;
      }
      function jac() { return A; }

      // Exact semi-discrete Fourier solution at time t
      function exactAt(t) {
        var reHat = new Array(N);
        var imHat = new Array(N);
        for (var k = 0; k < N; k++) {
          var sr = 0, si = 0;
          for (var j = 0; j < N; j++) {
            var ang = (-2 * Math.PI * k * j) / N;
            sr += u0[j] * Math.cos(ang);
            si += u0[j] * Math.sin(ang);
          }
          var th = (2 * Math.PI * k) / N;
          var lamRe = -(c / dx) * (1 - Math.cos(th)) - (4 * nu / (dx * dx)) * Math.pow(Math.sin(0.5 * th), 2);
          var lamIm = -(c / dx) * Math.sin(th);
          var eRe = Math.exp(lamRe * t);
          var cE = Math.cos(lamIm * t);
          var sE = Math.sin(lamIm * t);
          reHat[k] = eRe * (sr * cE - si * sE);
          imHat[k] = eRe * (sr * sE + si * cE);
        }
        var uT = new Array(N);
        for (var n = 0; n < N; n++) {
          var val = 0;
          for (var m = 0; m < N; m++) {
            var ang2 = (2 * Math.PI * m * n) / N;
            val += reHat[m] * Math.cos(ang2) - imHat[m] * Math.sin(ang2);
          }
          uT[n] = val / N;
        }
        return uT;
      }

      return { N: N, x: x, dx: dx, u0: u0, tEnd: tEnd, f: f, jac: jac, exactEnd: exactAt(tEnd) };
    }

    var benchCache = {};

    function runBenchmarkSuite(benchId) {
      if (benchCache[benchId]) return benchCache[benchId];

      var f, jac, y0, tEnd, exactEnd, dts, rtolList, trajDt, refCurve;
      var keplerSys = null;
      var advBench = null;
      var isOrbit = false;
      var isProfile = false;

      if (benchId === 'oscillator') {
        var om = 2.0, ze = 0.08, omd = om * Math.sqrt(1 - ze * ze);
        f = function (t, y) { return [y[1], -om * om * y[0] - 2 * ze * om * y[1]]; };
        jac = function () { return [[0, 1], [-om * om, -2 * ze * om]]; };
        y0 = [1.0, 0.0];
        tEnd = 10.0;
        var exactOsc = function (t) {
          var e = Math.exp(-ze * om * t);
          var c = Math.cos(omd * t);
          var s = Math.sin(omd * t);
          var u = e * (c + (ze * om / omd) * s);
          var v = -e * (om * om / omd) * s;
          return [u, v];
        };
        exactEnd = exactOsc(tEnd);
        dts = [0.5, 0.25, 0.125, 0.0625, 0.03125];
        rtolList = [1e-2, 1e-3, 1e-4, 1e-6, 1e-8];
        trajDt = 0.25;
        var rT = [], rY = [];
        for (var i = 0; i <= 180; i++) {
          var ti = (tEnd * i) / 180;
          rT.push(ti);
          rY.push(exactOsc(ti)[0]);
        }
        refCurve = { x: rT, y: rY, xLabel: 'Time t', yTitle: 'Displacement y₁(t)', xRange: [0, tEnd], yRange: [-1.15, 1.25] };
      } else if (benchId === 'stiff') {
        var ch = K.problems.curtissHirschfelder(80.0);
        f = ch.f;
        jac = ch.jac;
        y0 = 2.0;
        tEnd = 2.4;
        exactEnd = ch.exact(tEnd, y0);
        dts = [0.24, 0.12, 0.06, 0.03, 0.015, 0.0075];
        rtolList = [1e-2, 1e-3, 1e-4, 1e-6, 1e-7];
        trajDt = 0.06;
        var sT = [], sY = [];
        for (var si = 0; si <= 180; si++) {
          var ts = (tEnd * si) / 180;
          sT.push(ts);
          sY.push(ch.exact(ts, y0));
        }
        refCurve = { x: sT, y: sY, xLabel: 'Time t', yTitle: 'Stiff Trajectory y(t)', xRange: [0, tEnd], yRange: [-1.2, 2.2] };
      } else if (benchId === 'kepler') {
        keplerSys = K.problems.kepler(0.5);
        f = keplerSys.f;
        jac = keplerSys.jac;
        y0 = keplerSys.y0;
        tEnd = 4.0 * keplerSys.period;
        exactEnd = keplerSys.y0; // Exact 4-orbit return to initial state!
        dts = [0.20, 0.10, 0.05, 0.025];
        rtolList = [1e-2, 1e-3, 1e-4, 1e-6, 1e-8];
        trajDt = 0.10;
        isOrbit = true;
        var kX = [], kY = [];
        for (var ki = 0; ki <= 180; ki++) {
          var th = (2 * Math.PI * ki) / 180;
          var r = (1 - 0.25) / (1 + 0.5 * Math.cos(th));
          kX.push(r * Math.cos(th));
          kY.push(r * Math.sin(th));
        }
        refCurve = { x: kX, y: kY, xLabel: 'q₁', yTitle: 'Kepler Orbit (q₁, q₂)', xRange: [-1.85, 0.85], yRange: [-1.25, 1.25] };
      } else if (benchId === 'vdp') {
        var vdp = K.problems.vanDerPol(15.0);
        f = vdp.f;
        jac = vdp.jac;
        y0 = vdp.y0;
        tEnd = 12.0;
        var refVdp = K.integrateAdaptiveRK45(f, y0, 0, tEnd, { rtol: 1e-9, atol: 1e-11, maxSteps: 8000 });
        exactEnd = refVdp.y[refVdp.y.length - 1];
        dts = [0.16, 0.08, 0.04, 0.02, 0.01];
        rtolList = [1e-2, 1e-3, 1e-4, 1e-6, 1e-8];
        trajDt = 0.04;
        refCurve = {
          x: refVdp.t,
          y: refVdp.y.map(function (v) { return v[0]; }),
          xLabel: 'Time t',
          yTitle: 'Van der Pol y₁(t)',
          xRange: [0, tEnd],
          yRange: [-2.6, 2.6]
        };
      } else {
        advBench = makeAdvDiffBench();
        f = advBench.f;
        jac = advBench.jac;
        y0 = advBench.u0;
        tEnd = advBench.tEnd;
        exactEnd = advBench.exactEnd;
        dts = [0.125, 0.0625, 0.03125, 0.015625, 0.008];
        rtolList = [1e-2, 1e-3, 1e-4, 1e-6];
        trajDt = 0.0625;
        isProfile = true;
        refCurve = {
          x: advBench.x.concat([1.0]),
          y: exactEnd.concat([exactEnd[0]]),
          xLabel: 'x',
          yTitle: 'MOL Profile u(x, T)',
          xRange: [0, 1],
          yRange: [-0.15, 1.15]
        };
      }

      var methodResults = {};
      var solverOpts = { jac: jac, newtonTol: 1e-10, newtonMaxIter: 20, maxAbsLimit: 1e5 };

      INTEGRATORS.forEach(function (m) {
        var pts = [];
        var divCount = 0;
        var traj = null;
        var applicable = true;

        if (m.id === 'verlet' && benchId !== 'kepler' && benchId !== 'oscillator') {
          applicable = false;
        }

        if (applicable && m.id === 'dopri5') {
          for (var ti = 0; ti < rtolList.length; ti++) {
            var tol = rtolList[ti];
            var ad = K.integrateAdaptiveRK45(f, y0, 0, tEnd, { rtol: tol, atol: tol * 1e-3, maxSteps: 6000, maxAbsLimit: 1e5 });
            if (ad.diverged || !ad.reachedEnd) {
              divCount += 1;
            } else {
              var yE = ad.y[ad.y.length - 1];
              var err = isProfile ? (vecErr2(yE, exactEnd) * Math.sqrt(advBench.dx)) : vecErr2(yE, exactEnd);
              pts.push({ work: ad.evals, err: Math.max(err, 1e-13), label: 'tol=' + tol });
              if (ti === 1) {
                traj = extractBenchTraj(ad.t, ad.y, isOrbit, isProfile, advBench);
              }
            }
          }
        } else if (applicable && m.id === 'verlet') {
          for (var vi = 0; vi < dts.length; vi++) {
            var h = dts[vi];
            var vRes;
            if (benchId === 'kepler') {
              vRes = K.integrateHamiltonian('stormer-verlet', keplerSys, keplerSys.q0, keplerSys.p0, tEnd, h);
              if (vRes.diverged) {
                divCount += 1;
              } else {
                var qL = vRes.q[vRes.q.length - 1];
                var pL = vRes.p[vRes.p.length - 1];
                var errV = vecErr2([qL[0], qL[1], pL[0], pL[1]], exactEnd);
                pts.push({ work: vRes.evals, err: Math.max(errV, 1e-13), dt: h });
                if (Math.abs(h - trajDt) < 1e-9) {
                  traj = {
                    x: vRes.q.map(function (q) { return q[0]; }),
                    y: vRes.q.map(function (q) { return q[1]; })
                  };
                }
              }
            } else {
              // Damped oscillator velocity-Verlet (exact linear damping midpoint)
              var om2 = 4.0, twoZO = 0.32;
              var nSt = Math.round(tEnd / h);
              var qv = 1.0, pv = 0.0;
              var tsV = [0], ysV = [1.0];
              for (var s = 0; s < nSt; s++) {
                var a0 = -om2 * qv - twoZO * pv;
                var pHalf = pv + 0.5 * h * a0;
                qv = qv + h * pHalf;
                pv = (pHalf - 0.5 * h * om2 * qv) / (1 + 0.5 * h * twoZO);
                tsV.push((s + 1) * h);
                ysV.push(qv);
              }
              var errO = vecErr2([qv, pv], exactEnd);
              pts.push({ work: nSt, err: Math.max(errO, 1e-13), dt: h });
              if (Math.abs(h - trajDt) < 1e-9) traj = { x: tsV, y: ysV };
            }
          }
        } else if (applicable) {
          var isImplicit = (m.id === 'cn' || m.id === 'be' || m.id === 'bdf2' || m.id === 'radau2');
          for (var di = 0; di < dts.length; di++) {
            var dt = dts[di];
            var run = K.integrateODE(m.id, f, y0, 0, tEnd, dt, solverOpts);
            if (run.diverged || run.y.length === 0) {
              divCount += 1;
            } else {
              var yEnd = run.y[run.y.length - 1];
              var eVal = isProfile ? (vecErr2(yEnd, exactEnd) * Math.sqrt(advBench.dx)) : vecErr2(yEnd, exactEnd);
              if (!Number.isFinite(eVal) || eVal > 1e4) {
                divCount += 1;
              } else {
                var work = isImplicit ? (run.evals + 2 * run.newtonIters) : run.evals;
                pts.push({ work: Math.max(1, work), err: Math.max(eVal, 1e-13), dt: dt });
              }
            }
            if (Math.abs(dt - trajDt) < 1e-9 && run.y.length > 1) {
              traj = extractBenchTraj(run.t, run.y, isOrbit, isProfile, advBench);
            }
          }
        }

        // Sort points by ascending work
        pts.sort(function (a, b) { return a.work - b.work; });
        methodResults[m.id] = {
          id: m.id,
          applicable: applicable,
          points: pts,
          diverged: divCount,
          totalRuns: applicable ? (m.id === 'dopri5' ? rtolList.length : dts.length) : 0,
          traj: traj
        };
      });

      var suite = {
        benchId: benchId,
        refCurve: refCurve,
        trajDt: trajDt,
        isOrbit: isOrbit,
        isProfile: isProfile,
        results: methodResults
      };
      benchCache[benchId] = suite;
      return suite;
    }

    function extractBenchTraj(ts, ys, isOrbit, isProfile, advBench) {
      if (isProfile) {
        var uLast = ys[ys.length - 1];
        return { x: advBench.x.concat([1.0]), y: uLast.concat([uLast[0]]) };
      }
      if (isOrbit) {
        return {
          x: ys.map(function (v) { return v[0]; }),
          y: ys.map(function (v) { return v[1]; })
        };
      }
      return {
        x: ts,
        y: ys.map(function (v) { return Array.isArray(v) ? v[0] : v; })
      };
    }

    function drawMarker(ctx, shape, x, y, r, color, strokeCol) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (shape === 'square') {
        ctx.rect(x - r, y - r, 2 * r, 2 * r);
      } else if (shape === 'diamond') {
        ctx.moveTo(x, y - r * 1.25);
        ctx.lineTo(x + r * 1.25, y);
        ctx.lineTo(x, y + r * 1.25);
        ctx.lineTo(x - r * 1.25, y);
        ctx.closePath();
      } else if (shape === 'triangle') {
        ctx.moveTo(x, y - r * 1.2);
        ctx.lineTo(x + r * 1.15, y + r);
        ctx.lineTo(x - r * 1.15, y + r);
        ctx.closePath();
      } else if (shape === 'star') {
        var rOut = r * 1.45;
        var rIn = r * 0.62;
        for (var si = 0; si < 10; si++) {
          var rad = si % 2 === 0 ? rOut : rIn;
          var ang = -Math.PI * 0.5 + (si * Math.PI) / 5;
          var sx = x + rad * Math.cos(ang);
          var sy = y + rad * Math.sin(ang);
          if (si === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
      } else {
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function draw() {
      var pal = api.getPalette();
      var fit = LK.fitCanvas(dom.canvas, 390, { breakpoint: 640, minH: 620 });
      if (!fit) return;
      var ctx = fit.ctx;
      var w = fit.w;
      var h = fit.h;

      clearStage(ctx, w, h, pal);

      var suite = runBenchmarkSuite(state.benchmark);
      var benchMeta = BENCHMARKS.filter(function (b) { return b.id === state.benchmark; })[0];

      // Gather all valid points from active methods for Pareto front + diagnostics
      var allPts = [];
      var totalDiv = 0;
      var totalRuns = 0;
      var fastest1e3 = null;

      INTEGRATORS.forEach(function (m) {
        if (!state.active[m.id]) return;
        var mr = suite.results[m.id];
        if (!mr || !mr.applicable) return;
        totalDiv += mr.diverged;
        totalRuns += mr.totalRuns;
        mr.points.forEach(function (pt) {
          allPts.push({ method: m, work: pt.work, err: pt.err, logW: Math.log10(pt.work), logE: Math.log10(pt.err) });
          if (pt.err <= 1e-3) {
            if (!fastest1e3 || pt.work < fastest1e3.work) {
              fastest1e3 = { method: m, work: pt.work, err: pt.err };
            }
          }
        });
      });

      // Exact lower-left Pareto frontier (sorted by ascending work, strictly improving err)
      var sortedPts = allPts.slice().sort(function (a, b) {
        return a.work !== b.work ? (a.work - b.work) : (a.err - b.err);
      });
      var pareto = [];
      var bestErrSoFar = Infinity;
      var paretoCounts = {};
      for (var pi = 0; pi < sortedPts.length; pi++) {
        var sp = sortedPts[pi];
        if (sp.err < bestErrSoFar * 0.999) {
          pareto.push(sp);
          bestErrSoFar = sp.err;
          paretoCounts[sp.method.id] = (paretoCounts[sp.method.id] || 0) + 1;
        }
      }

      // Winner on Pareto front (prefer fastest@1e-3 if present, else highest Pareto count / lowest err)
      var bestParetoLabel = '--';
      if (fastest1e3) {
        bestParetoLabel = fastest1e3.method.label;
      } else if (pareto.length) {
        var bestM = pareto[pareto.length - 1].method;
        bestParetoLabel = bestM.label;
      }

      setReadout(dom, 'bestPareto', bestParetoLabel, pal.teal);
      setReadout(dom, 'stiffClass', benchMeta.stiffClass, state.benchmark === 'stiff' || state.benchmark === 'vdp' || state.benchmark === 'advdiff' ? pal.amber : pal.blue);
      setReadout(
        dom,
        'fastest',
        fastest1e3 ? (fastest1e3.method.label + ' (' + Math.round(fastest1e3.work) + ')') : 'None ≤1e-3',
        fastest1e3 ? pal.teal : pal.cardinal
      );
      setReadout(dom, 'diverged', totalDiv + ' / ' + totalRuns, totalDiv > 0 ? pal.cardinal : pal.teal);

      var cols = splitDualHorizontalOrStack(w, h, 640, 0.56, 12);
      if (!cols.stacked) {
        LK.drawDivider(ctx, cols.left.w + 6, 8, cols.left.w + 6, h - 8, pal);
      } else {
        LK.drawDivider(ctx, 8, cols.left.h + 6, w - 8, cols.left.h + 6, pal);
      }

      // ---- LEFT PANEL: Work-Precision Pareto Front ----
      drawPanelHeader(ctx, cols.left, pal, 'Work-Precision Pareto Front', 'log₁₀(Err) vs log₁₀(Work)');

      var activeLegend = [];
      INTEGRATORS.forEach(function (m) {
        if (!state.active[m.id]) return;
        var mr = suite.results[m.id];
        if (!mr || !mr.applicable) return;
        activeLegend.push({ label: m.label, color: pal[m.colorKey], dash: m.dash });
      });
      var legL = LK.drawLegendRow(ctx, activeLegend, cols.left.x + 10, cols.left.y + 26, cols.left.w - 20, pal, { itemGap: 12, rowH: 20 });

      var boxL = makeBox(cols.left, 62, 20, 28 + legL.height, 44);

      var minW = 1.0, maxW = 3.8, minE = -9.0, maxE = 0.5;
      if (allPts.length) {
        var lwMin = Infinity, lwMax = -Infinity, leMin = Infinity, leMax = -Infinity;
        allPts.forEach(function (p) {
          if (p.logW < lwMin) lwMin = p.logW;
          if (p.logW > lwMax) lwMax = p.logW;
          if (p.logE < leMin) leMin = p.logE;
          if (p.logE > leMax) leMax = p.logE;
        });
        minW = Math.floor((lwMin - 0.18) * 2) / 2;
        maxW = Math.ceil((lwMax + 0.50) * 2) / 2;
        minE = Math.max(-13, Math.floor(leMin - 0.5));
        maxE = Math.min(2.0, Math.ceil(leMax + 0.5));
        if (maxW - minW < 1.2) maxW = minW + 1.2;
        if (maxE - minE < 3.0) minE = maxE - 3.0;
      }

      var axL = LK.drawAxesGrid(ctx, boxL, [minW, maxW], [minE, maxE], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'log₁₀(Work: RHS + Solve Cost)',
        showGrid: true,
        showZeroAxes: false
      });

      // Reference tolerance line at 1e-3
      if (-3 >= minE && -3 <= maxE) {
        LK.drawDashed(ctx, boxL.x, axL.toY(-3), boxL.x + boxL.w, axL.toY(-3), LK.withAlpha(pal.teal, 0.55), [5, 4], 1.2);
      }

      clipBox(ctx, boxL, function () {
        // Pareto lower-left envelope
        if (pareto.length >= 2) {
          var pXs = pareto.map(function (p) { return p.logW; });
          var pYs = pareto.map(function (p) { return p.logE; });
          strokePolyline(ctx, pXs, pYs, axL, LK.withAlpha(pal.text, 0.52), 2.2, [6, 4]);
        }

        // Method curves + markers
        var labelAnchorList = [];
        INTEGRATORS.forEach(function (m) {
          if (!state.active[m.id]) return;
          var mr = suite.results[m.id];
          if (!mr || !mr.applicable || mr.points.length === 0) return;
          var col = pal[m.colorKey];
          var xs = mr.points.map(function (p) { return Math.log10(p.work); });
          var ys = mr.points.map(function (p) { return Math.log10(p.err); });
          strokePolyline(ctx, xs, ys, axL, col, 2.3, m.dash);
          for (var j = 0; j < xs.length; j++) {
            drawMarker(ctx, m.marker, axL.toX(xs[j]), axL.toY(ys[j]), 4.4, col, pal.surface);
          }
          // Anchor label near lowest-error point
          var bestPt = mr.points[mr.points.length - 1];
          labelAnchorList.push({
            label: m.label,
            color: col,
            px: axL.toX(Math.log10(bestPt.work)),
            py: axL.toY(Math.log10(bestPt.err))
          });
        });

        // Ring Pareto-optimal points
        ctx.save();
        pareto.forEach(function (p) {
          ctx.strokeStyle = pal.text;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(axL.toX(p.logW), axL.toY(p.logE), 7.2, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.restore();

        // Compact non-overlapping end-of-curve labels (two-pass top/bottom relaxation)
        labelAnchorList.sort(function (a, b) { return a.py - b.py; });
        var minGap = 20;
        var yTop = boxL.y + 12;
        var yBot = boxL.y + boxL.h - 12;
        var lys = labelAnchorList.map(function (lb) { return LK.clamp(lb.py, yTop, yBot); });
        for (var li = 1; li < lys.length; li++) {
          if (lys[li] < lys[li - 1] + minGap) lys[li] = lys[li - 1] + minGap;
        }
        if (lys.length && lys[lys.length - 1] > yBot) {
          lys[lys.length - 1] = yBot;
          for (var lj = lys.length - 2; lj >= 0; lj--) {
            if (lys[lj] > lys[lj + 1] - minGap) lys[lj] = lys[lj + 1] - minGap;
          }
        }
        ctx.save();
        ctx.font = LK.FONTS.mono;
        ctx.textBaseline = 'middle';
        labelAnchorList.forEach(function (lb, idx) {
          var ly = lys[idx];
          if (ly < yTop - 2 || ly > yBot + 2) return;
          var tw = ctx.measureText(lb.label).width;
          var placeRight = lb.px + 10 + tw < boxL.x + boxL.w - 4;
          var tx = placeRight ? (lb.px + 9) : (lb.px - 9);
          if (Math.abs(ly - lb.py) > 4) {
            ctx.strokeStyle = LK.withAlpha(lb.color, 0.55);
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(lb.px, lb.py);
            ctx.lineTo(tx + (placeRight ? -2 : 2), ly);
            ctx.stroke();
          }
          ctx.fillStyle = lb.color;
          ctx.textAlign = placeRight ? 'left' : 'right';
          ctx.fillText(lb.label, tx, ly);
        });
        ctx.restore();
      });

      if (-3 >= minE && -3 <= maxE) {
        LK.drawLabelPill(
          ctx,
          'tol 10⁻³',
          boxL.x + 8,
          axL.toY(-3) - 14,
          pal,
          { align: 'left', font: LK.FONTS.mono, color: pal.teal, clampTo: boxL, clampPad: 4 }
        );
      }

      // ---- RIGHT PANEL: Selected Trajectories vs Reference ----
      var rc = suite.refCurve;
      drawPanelHeader(ctx, cols.right, pal, rc.yTitle, 'Δt=' + LK.fmt(suite.trajDt, suite.trajDt < 0.08 ? 3 : 2));
      var boxR = makeBox(cols.right, 58, 20, 38, 44);

      var xRangeR = rc.xRange;
      var yRangeR = rc.yRange;
      if (suite.isOrbit) {
        var cx = -0.5;
        var spanY = 2.6;
        var spanX = Math.max(2.8, (spanY * boxR.w) / Math.max(40, boxR.h));
        xRangeR = [cx - spanX * 0.5, cx + spanX * 0.5];
        yRangeR = [-spanY * 0.5, spanY * 0.5];
      }

      var axR = LK.drawAxesGrid(ctx, boxR, xRangeR, yRangeR, pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: rc.xLabel,
        showGrid: true,
        showZeroAxes: true
      });

      clipBox(ctx, boxR, function () {
        // Exact reference curve
        strokePolyline(ctx, rc.x, rc.y, axR, pal.text, 2.0, [5, 4]);

        // Active integrator trajectories
        INTEGRATORS.forEach(function (m) {
          if (!state.active[m.id]) return;
          var mr = suite.results[m.id];
          if (!mr || !mr.applicable || !mr.traj) return;
          strokePolyline(ctx, mr.traj.x, mr.traj.y, axR, pal[m.colorKey], 2.1, m.dash);
        });
      });

      LK.drawLabelPill(
        ctx,
        'Dashed = Exact Ref',
        boxR.x + boxR.w - 8,
        boxR.y + 16,
        pal,
        { align: 'right', font: LK.FONTS.mono, color: pal.textMuted, clampTo: boxR, clampPad: 6 }
      );
    }

    draw();
    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });
})();
