/* ============================================================================
 * DMD Interactive Slide Deck: Part II, Part III & Synthesis Labs (Slides 10-17)
 * Zero-dependency browser IIFE registering 8 numerical Canvas labs via DMD.registerLab.
 * Uses only verified DMD.LA and DMD.UI APIs. Strict >= 15px canvas typography floor.
 * ============================================================================ */
(function () {
  'use strict';

  const DMD = (window.DMD = window.DMD || {});
  const LA = DMD.LA;
  const UI = DMD.UI;

  if (!LA || !UI || typeof DMD.registerLab !== 'function') {
    return;
  }

  /* ==========================================================================
   * SHARED NUMERICAL & CANVAS LAYOUT HELPERS
   * ========================================================================== */

  function makeColMatrix(cols) {
    const m = cols.length;
    const n = m > 0 ? cols[0].length : 0;
    const M = LA.zeros(n, m);
    for (let j = 0; j < m; j++) {
      const c = cols[j];
      for (let i = 0; i < n; i++) M[i][j] = c[i];
    }
    return M;
  }

  function rk4Step(derivFn, y, dt) {
    const n = y.length;
    const k1 = derivFn(y);
    const y2 = new Array(n);
    for (let i = 0; i < n; i++) y2[i] = y[i] + 0.5 * dt * k1[i];
    const k2 = derivFn(y2);
    const y3 = new Array(n);
    for (let i = 0; i < n; i++) y3[i] = y[i] + 0.5 * dt * k2[i];
    const k3 = derivFn(y3);
    const y4 = new Array(n);
    for (let i = 0; i < n; i++) y4[i] = y[i] + dt * k3[i];
    const k4 = derivFn(y4);
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      out[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    }
    return out;
  }

  function orthonormalDCTBasis(n, count) {
    const basis = [];
    for (let p = 0; p < count; p++) {
      const v = new Array(n);
      const scale = p === 0 ? Math.sqrt(1 / n) : Math.sqrt(2 / n);
      for (let i = 0; i < n; i++) {
        v[i] = scale * Math.cos((Math.PI * (i + 0.5) * p) / n);
      }
      basis.push(v);
    }
    return basis;
  }

  function splitPanels(w, h, leftFrac, gap, stackBreakpoint) {
    const pad = 6;
    const g = typeof gap === 'number' ? gap : 16;
    const bp = typeof stackBreakpoint === 'number' ? stackBreakpoint : 520;
    const frac = typeof leftFrac === 'number' ? leftFrac : 0.5;
    if (w >= bp) {
      const usableW = Math.max(40, w - 2 * pad - g);
      const wL = Math.floor(usableW * frac);
      const wR = usableW - wL;
      const boxH = Math.max(40, h - 2 * pad);
      return {
        stacked: false,
        left: { x: pad, y: pad, w: wL, h: boxH },
        right: { x: pad + wL + g, y: pad, w: wR, h: boxH }
      };
    }
    const usableH = Math.max(40, h - 2 * pad - g);
    const hT = Math.floor(usableH * 0.5);
    const hB = usableH - hT;
    const boxW = Math.max(40, w - 2 * pad);
    return {
      stacked: true,
      left: { x: pad, y: pad, w: boxW, h: hT },
      right: { x: pad, y: pad + hT + g, w: boxW, h: hB }
    };
  }

  function splitVertical(box, topFrac, gap) {
    const g = typeof gap === 'number' ? gap : 12;
    const usableH = Math.max(40, box.h - g);
    const hT = Math.floor(usableH * topFrac);
    const hB = usableH - hT;
    return {
      top: { x: box.x, y: box.y, w: box.w, h: hT },
      bottom: { x: box.x, y: box.y + hT + g, w: box.w, h: hB }
    };
  }

  function drawClippedLine(ctx, plotBox, pts, color, lw, dash) {
    if (!pts || pts.length < 2) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(plotBox.x, plotBox.y, plotBox.w, plotBox.h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.1;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    let penDown = false;
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i][0];
      const py = pts[i][1];
      if (!isFinite(px) || !isFinite(py) || Math.abs(px) > 1e5 || Math.abs(py) > 1e5) {
        penDown = false;
        continue;
      }
      if (!penDown) {
        ctx.moveTo(px, py);
        penDown = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawInlineLegend(ctx, items, xRight, yMid, pal, minX) {
    if (!items || !items.length) return;
    ctx.save();
    ctx.font = UI.FONT_SANS;
    ctx.textBaseline = 'middle';
    const gap = 14;
    const swatchW = 14;
    const swatchGap = 5;
    const widths = items.map(function (it) {
      return swatchW + swatchGap + ctx.measureText(it.label).width;
    });
    let totalW = 0;
    for (let i = 0; i < widths.length; i++) {
      totalW += widths[i] + (i > 0 ? gap : 0);
    }
    let x = xRight - totalW;
    if (typeof minX === 'number' && x < minX) {
      // Drop trailing items if space is too narrow to avoid overlap
      let acc = 0;
      const fit = [];
      for (let i = 0; i < items.length; i++) {
        const wItem = widths[i] + (fit.length > 0 ? gap : 0);
        if (minX + acc + wItem <= xRight + 2) {
          fit.push({ item: items[i], w: widths[i] });
          acc += wItem;
        }
      }
      x = xRight - acc;
      for (let i = 0; i < fit.length; i++) {
        drawLegendEntry(ctx, fit[i].item, x, yMid, swatchW, swatchGap, pal);
        x += fit[i].w + gap;
      }
      ctx.restore();
      return;
    }
    for (let i = 0; i < items.length; i++) {
      drawLegendEntry(ctx, items[i], x, yMid, swatchW, swatchGap, pal);
      x += widths[i] + gap;
    }
    ctx.restore();
  }

  function drawLegendEntry(ctx, it, x, yMid, swatchW, swatchGap, pal) {
    ctx.save();
    if (it.kind === 'ring') {
      ctx.strokeStyle = it.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + swatchW * 0.5, yMid, 4.5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (it.kind === 'dot') {
      ctx.fillStyle = it.color;
      ctx.beginPath();
      ctx.arc(x + swatchW * 0.5, yMid, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (it.kind === 'cross') {
      const cx = x + swatchW * 0.5;
      const r = 4;
      ctx.strokeStyle = it.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - r, yMid - r);
      ctx.lineTo(cx + r, yMid + r);
      ctx.moveTo(cx + r, yMid - r);
      ctx.lineTo(cx - r, yMid + r);
      ctx.stroke();
    } else if (it.kind === 'box') {
      ctx.fillStyle = it.color;
      ctx.fillRect(x + 2, yMid - 5, swatchW - 4, 10);
    } else {
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.lw || 2.2;
      if (it.dash) ctx.setLineDash(it.dash);
      ctx.beginPath();
      ctx.moveTo(x, yMid);
      ctx.lineTo(x + swatchW, yMid);
      ctx.stroke();
    }
    ctx.fillStyle = pal.textMuted;
    ctx.font = UI.FONT_SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(it.label, x + swatchW + swatchGap, yMid);
    ctx.restore();
  }

  function drawCrossMarker(ctx, x, y, r, color, lw) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r, y - r);
    ctx.lineTo(x + r, y + r);
    ctx.moveTo(x + r, y - r);
    ctx.lineTo(x - r, y + r);
    ctx.stroke();
    ctx.restore();
  }

  function drawDiamondMarker(ctx, x, y, r, color, fill) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }

  function drawTriangleMarker(ctx, x, y, r, color, fill) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.92, y + r * 0.78);
    ctx.lineTo(x - r * 0.92, y + r * 0.78);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }

  function fmtPct(frac) {
    if (!isFinite(frac)) return '>999%';
    const p = frac * 100;
    if (p > 999) return '>999%';
    if (p < 0.005) return '0.00%';
    if (p < 1) return p.toFixed(2) + '%';
    if (p < 10) return p.toFixed(1) + '%';
    return Math.round(p) + '%';
  }

  function matchPairDist(estMu, trueMu) {
    if (!estMu || estMu.length < 2 || !trueMu || trueMu.length < 2) return NaN;
    const dA = Math.max(
      LA.cAbs(LA.cSub(estMu[0], trueMu[0])),
      LA.cAbs(LA.cSub(estMu[1], trueMu[1]))
    );
    const dB = Math.max(
      LA.cAbs(LA.cSub(estMu[0], trueMu[1])),
      LA.cAbs(LA.cSub(estMu[1], trueMu[0]))
    );
    return Math.min(dA, dB);
  }

  /* ==========================================================================
   * LAB 1 (SLIDE 10): KOOPMAN OPERATOR LIFTING LAB
   * Exact 3D closed lifting y = [x1, x2, x1^2]^T for dx1/dt = l1 x1, dx2/dt = l2 (x2 - x1^2)
   * ========================================================================== */

  DMD.registerLab('koopman-lifting-lab', function (mountEl, api, opts) {
    opts = opts || {};
    const stateOnly = opts.viewMode === 'state-only';
    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      touchAction: 'none',
      cursor: 'grab',
      readouts: [
        { id: 'lams', label: 'λ_1, λ_2', value: '--' },
        { id: 'lifted', label: '2λ_1 (lifted)', value: '--' },
        { id: 'dmdErr', label: 'DMD Err', value: '--' },
        { id: 'koopErr', label: 'Koopman Err', value: '--' }
      ],
      sliders: [
        {
          id: 'l1',
          label: 'λ_1',
          min: -0.80,
          max: -0.10,
          step: 0.02,
          value: -0.22,
          format: function (v) { return UI.fmt(Number(v), 2); }
        },
        {
          id: 'l2',
          label: 'λ_2',
          min: -2.20,
          max: -0.50,
          step: 0.05,
          value: -1.70,
          format: function (v) { return UI.fmt(Number(v), 2); }
        }
      ]
    });

    const state = {
      l1: -0.22,
      l2: -1.70,
      x0: [1.05, 0.25],
      preset: 'slow',
      dragging: false,
      hoveringHandle: false,
      cache: null,
      leftMap: null
    };

    const DT = 0.14;
    const ROLLOUT_STEPS = 42;

    const presets = UI.createPillGroup(
      dom.toolbar,
      [
        { id: 'slow', label: 'Slow Manifold' },
        { id: 'fast', label: 'Fast Collapse' }
      ],
      'slow',
      function (id) {
        state.preset = id;
        if (id === 'slow') {
          state.l1 = -0.22;
          state.l2 = -1.70;
          state.x0 = [1.05, 0.25];
        } else {
          state.l1 = -0.56;
          state.l2 = -2.10;
          state.x0 = [1.10, -0.15];
        }
        dom.sliders.l1.input.value = String(state.l1);
        dom.sliders.l1.valEl.textContent = UI.fmt(state.l1, 2);
        dom.sliders.l2.input.value = String(state.l2);
        dom.sliders.l2.valEl.textContent = UI.fmt(state.l2, 2);
        recomputeModels();
        render();
      }
    );

    const resetBtn = UI.createPillGroup(
      dom.toolbar,
      [{ id: 'reset', label: 'Reset x_0', actionOnly: true }],
      null,
      function () {
        state.x0 = state.preset === 'slow' ? [1.05, 0.25] : [1.10, -0.15];
        recomputeRollout();
        render();
      }
    );
    void presets;
    void resetBtn;

    function exactFlow(x0, t, l1, l2) {
      const e1 = Math.exp(l1 * t);
      const e2 = Math.exp(l2 * t);
      const x1 = x0[0] * e1;
      const gap = l2 - 2 * l1;
      let x2;
      if (Math.abs(gap) < 1e-5) {
        x2 = e2 * (x0[1] - l2 * x0[0] * x0[0] * t);
      } else {
        const b = l2 / gap;
        x2 = b * x0[0] * x0[0] * e1 * e1 + (x0[1] - b * x0[0] * x0[0]) * e2;
      }
      return [x1, x2];
    }

    function liftLinear(x) {
      return [x[0], x[1]];
    }

    function liftKoopman(x) {
      return [x[0], x[1], x[0] * x[0]];
    }

    function matchLiftedTwoLambda(muList, l1, l2) {
      const targets = [Math.exp(l1 * DT), Math.exp(l2 * DT), Math.exp(2 * l1 * DT)];
      const vals = muList.map(function (m) { return m.re; });
      if (vals.length < 3) return 2 * l1;
      const perms = [
        [0, 1, 2], [0, 2, 1], [1, 0, 2],
        [1, 2, 0], [2, 0, 1], [2, 1, 0]
      ];
      let bestP = perms[0];
      let bestCost = Infinity;
      for (let i = 0; i < perms.length; i++) {
        const p = perms[i];
        const cost =
          Math.abs(vals[p[0]] - targets[0]) +
          Math.abs(vals[p[1]] - targets[1]) +
          Math.abs(vals[p[2]] - targets[2]);
        if (cost < bestCost) {
          bestCost = cost;
          bestP = p;
        }
      }
      const mu2l1 = Math.max(1e-12, Math.abs(vals[bestP[2]]));
      return Math.log(mu2l1) / DT;
    }

    function recomputeModels() {
      const l1 = state.l1;
      const l2 = state.l2;
      const seeds = [
        [1.15, 0.15],
        [-1.10, 0.20],
        [0.85, 1.45],
        [-0.80, -0.35],
        [0.45, 0.90]
      ];
      const colsX = [];
      const colsXp = [];
      for (let s = 0; s < seeds.length; s++) {
        let cur = seeds[s];
        for (let k = 0; k < 14; k++) {
          const nxt = exactFlow(cur, DT, l1, l2);
          colsX.push(cur);
          colsXp.push(nxt);
          cur = nxt;
        }
      }
      const X = makeColMatrix(colsX);
      const Xp = makeColMatrix(colsXp);

      const linModel = LA.edmd(X, Xp, liftLinear, 0);
      const koopModel = LA.edmd(X, Xp, liftKoopman, 0);
      const liftedRate = matchLiftedTwoLambda(koopModel.mu, l1, l2);

      state.cache = {
        linModel: linModel,
        koopModel: koopModel,
        liftedRate: liftedRate,
        trueTraj: [],
        linTraj: [],
        koopTraj: [],
        dmdErr: 0,
        koopErr: 0
      };
      recomputeRollout();
    }

    function recomputeRollout() {
      const c = state.cache;
      if (!c) return;
      const trueTraj = new Array(ROLLOUT_STEPS + 1);
      for (let k = 0; k <= ROLLOUT_STEPS; k++) {
        trueTraj[k] = exactFlow(state.x0, k * DT, state.l1, state.l2);
      }
      const linTraj = c.linModel.predict(state.x0, ROLLOUT_STEPS).states;
      const koopTraj = c.koopModel.predict(state.x0, ROLLOUT_STEPS).states;

      let refSq = 0;
      let dmdSq = 0;
      let koopSq = 0;
      for (let k = 0; k <= ROLLOUT_STEPS; k++) {
        const tx = trueTraj[k];
        const lx = linTraj[k];
        const kx = koopTraj[k];
        refSq += tx[0] * tx[0] + tx[1] * tx[1];
        const dl0 = tx[0] - lx[0];
        const dl1 = tx[1] - lx[1];
        dmdSq += dl0 * dl0 + dl1 * dl1;
        const dk0 = tx[0] - kx[0];
        const dk1 = tx[1] - kx[1];
        koopSq += dk0 * dk0 + dk1 * dk1;
      }
      const refNrm = Math.sqrt(refSq) || 1;
      c.trueTraj = trueTraj;
      c.linTraj = linTraj;
      c.koopTraj = koopTraj;
      c.dmdErr = Math.sqrt(dmdSq) / refNrm;
      c.koopErr = Math.sqrt(koopSq) / refNrm;

      dom.readouts.lams.val.textContent = UI.fmt(state.l1, 2) + ', ' + UI.fmt(state.l2, 2);
      dom.readouts.lifted.val.textContent = UI.fmt(c.liftedRate, 3);
      dom.readouts.dmdErr.val.textContent = fmtPct(c.dmdErr);
      dom.readouts.koopErr.val.textContent = c.koopErr < 1e-6 ? '<1e-4%' : fmtPct(c.koopErr);
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 340, { breakpoint: 520, minH: 490 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const c = state.cache;

      ctx.clearRect(0, 0, w, h);

      const layout = stateOnly
        ? { stacked: false, left: { x: 6, y: 6, w: w - 12, h: h - 12 }, right: null }
        : splitPanels(w, h, 0.52, 16, 520);
      const padL = { left: 48, right: 12, top: 34, bottom: 44 };
      const padR = { left: 54, right: 12, top: 34, bottom: 44 };

      // --- Left Panel: Nonlinear Phase Portrait (x1, x2) ---
      const xRange = [-1.35, 1.35];
      const yRange = [-0.55, 1.85];
      const leftTitle = 'State (x₁, x₂)';
      const mapL = UI.drawGridAxes(ctx, layout.left, pal, xRange, yRange, {
        pad: padL,
        bg: pal.surface,
        xTicks: [-1, 0, 1],
        yTicks: [-0.5, 0, 0.5, 1.0, 1.5],
        title: leftTitle,
        xLabel: 'x₁',
        yLabel: 'x₂'
      });
      state.leftMap = mapL;

      const pbL = mapL.plotBox;

      // Subtle nonlinear vector field
      ctx.save();
      ctx.beginPath();
      ctx.rect(pbL.x, pbL.y, pbL.w, pbL.h);
      ctx.clip();

      const vecColor = UI.withAlpha(pal.textMuted, pal.theme === 'light' ? 0.34 : 0.28);
      for (let ix = 0; ix < 9; ix++) {
        const vx = UI.lerp(-1.18, 1.18, ix / 8);
        for (let iy = 0; iy < 7; iy++) {
          const vy = UI.lerp(-0.35, 1.62, iy / 6);
          const dx = state.l1 * vx;
          const dy = state.l2 * (vy - vx * vx);
          const mag = Math.hypot(dx, dy);
          if (mag < 1e-4) continue;
          const sx = mapL.toX(vx);
          const sy = mapL.toY(vy);
          const ux = (dx / mag) * (pbL.w / (xRange[1] - xRange[0]));
          const uy = -(dy / mag) * (pbL.h / (yRange[1] - yRange[0]));
          const sLen = Math.hypot(ux, uy) || 1;
          const aLen = Math.min(14, 7 + 5 * Math.min(1, mag / 2));
          UI.drawArrow(ctx, sx, sy, sx + (ux / sLen) * aLen, sy + (uy / sLen) * aLen, vecColor, 1.15, 4.5);
        }
      }

      // Attracting slow manifold parabola x2 = b x1^2
      const gap = state.l2 - 2 * state.l1;
      const isResonant = Math.abs(gap) < 0.08;
      const bVal = isResonant ? 1.0 : state.l2 / gap;
      if (!isResonant && Math.abs(bVal) <= 5.5) {
        const paraPts = [];
        for (let i = 0; i <= 70; i++) {
          const xv = UI.lerp(xRange[0], xRange[1], i / 70);
          paraPts.push([mapL.toX(xv), mapL.toY(bVal * xv * xv)]);
        }
        drawClippedLine(ctx, pbL, paraPts, pal.amber, 1.7, [6, 5]);
      }

      // True nonlinear trajectory
      const truePts = c.trueTraj.map(function (p) { return [mapL.toX(p[0]), mapL.toY(p[1])]; });
      const linPts = c.linTraj.map(function (p) { return [mapL.toX(p[0]), mapL.toY(p[1])]; });
      const koopPts = c.koopTraj.map(function (p) { return [mapL.toX(p[0]), mapL.toY(p[1])]; });

      drawClippedLine(ctx, pbL, truePts, pal.text, 2.6, null);
      drawClippedLine(ctx, pbL, linPts, pal.cardinal, 2.2, [6, 4]);

      // Koopman EDMD markers along exact trajectory
      ctx.fillStyle = pal.teal;
      for (let k = 0; k < koopPts.length; k += 3) {
        const kp = koopPts[k];
        ctx.beginPath();
        ctx.arc(kp[0], kp[1], 3.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Draggable initial condition handle x0
      const hx = mapL.toX(state.x0[0]);
      const hy = mapL.toY(state.x0[1]);
      ctx.save();
      ctx.beginPath();
      ctx.arc(hx, hy, state.dragging || state.hoveringHandle ? 12 : 10, 0, Math.PI * 2);
      ctx.fillStyle = UI.withAlpha(pal.teal, 0.22);
      ctx.fill();
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(hx, hy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.surface;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, hy, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = pal.teal;
      ctx.fill();
      ctx.restore();

      // Compact pill tag near handle (clamped inside plotBox)
      UI.drawLabelPill(ctx, 'Drag x₀', hx + 36, hy - 18, pal, {
        clampTo: pbL,
        clampPad: 6,
        color: pal.teal,
        border: UI.withAlpha(pal.teal, 0.55),
        bg: UI.withAlpha(pal.surface, 0.92),
        font: UI.FONT_SANS
      });

      // Left legend in top header strip (measured against title width to prevent overlap)
      ctx.save();
      ctx.font = UI.FONT_SANS_BOLD;
      const leftTitleW = ctx.measureText(leftTitle).width;
      ctx.restore();
      drawInlineLegend(
        ctx,
        [
          { label: 'True', color: pal.text },
          { label: 'DMD', color: pal.cardinal, dash: [5, 3] },
          { label: 'Koopman', color: pal.teal, kind: 'dot' }
        ],
        pbL.x + pbL.w,
        pbL.y - 13,
        pal,
        pbL.x + leftTitleW + 10
      );

      // --- Right Panel: Linear Koopman Eigenfunction Plane (phi1, phi2) ---
      if (!layout.right) return;
      const bCoord = isResonant ? 1.0 : UI.clamp(bVal, -3.5, 3.5);
      const phiTrue = c.trueTraj.map(function (p) {
        return [p[0], p[1] - bCoord * p[0] * p[0]];
      });
      const phiKoop = c.koopTraj.map(function (p) {
        return [p[0], p[1] - bCoord * p[0] * p[0]];
      });

      let maxPhi2 = 1.3;
      for (let i = 0; i < phiTrue.length; i++) {
        maxPhi2 = Math.max(maxPhi2, Math.abs(phiTrue[i][1]) * 1.18);
      }
      maxPhi2 = Math.min(5.5, Math.ceil(maxPhi2 * 2) / 2);

      const mapR = UI.drawGridAxes(ctx, layout.right, pal, [-1.35, 1.35], [-maxPhi2, maxPhi2], {
        pad: padR,
        bg: pal.surface,
        xTicks: [-1, 0, 1],
        yTickCount: 5,
        title: isResonant ? 'Lifted (x₁, x₂ − x₁²)' : 'Eigenfunctions (φ₁, φ₂)',
        xLabel: 'φ₁ = x₁',
        yLabel: isResonant ? 'x₂ − x₁²' : 'φ₂'
      });
      const pbR = mapR.plotBox;

      ctx.save();
      ctx.beginPath();
      ctx.rect(pbR.x, pbR.y, pbR.w, pbR.h);
      ctx.clip();

      // Reference linear eigenfunction orbits (d phi1/dt = l1 phi1, d phi2/dt = l2 phi2)
      const bgSeeds = [
        [1.2, maxPhi2 * 0.85], [-1.2, maxPhi2 * 0.85],
        [1.2, -maxPhi2 * 0.85], [-1.2, -maxPhi2 * 0.85],
        [1.2, maxPhi2 * 0.35], [-1.2, -maxPhi2 * 0.35]
      ];
      const orbitCol = UI.withAlpha(pal.blue, pal.theme === 'light' ? 0.34 : 0.30);
      for (let s = 0; s < bgSeeds.length; s++) {
        const oPts = [];
        for (let k = 0; k <= 34; k++) {
          const tt = k * 0.14;
          const p1 = bgSeeds[s][0] * Math.exp(state.l1 * tt);
          const p2 = bgSeeds[s][1] * Math.exp(state.l2 * tt);
          oPts.push([mapR.toX(p1), mapR.toY(p2)]);
        }
        drawClippedLine(ctx, pbR, oPts, orbitCol, 1.25, null);
      }

      // Linear axis arrows along eigenvectors
      const ox = mapR.toX(0);
      const oy = mapR.toY(0);
      UI.drawArrow(ctx, mapR.toX(1.12), oy, mapR.toX(0.32), oy, UI.withAlpha(pal.amber, 0.85), 1.8, 7);
      UI.drawArrow(ctx, ox, mapR.toY(maxPhi2 * 0.82), ox, mapR.toY(maxPhi2 * 0.25), UI.withAlpha(pal.teal, 0.85), 1.8, 7);

      // True & Koopman trajectory in eigenfunction coordinates
      const rTruePts = phiTrue.map(function (p) { return [mapR.toX(p[0]), mapR.toY(p[1])]; });
      const rKoopPts = phiKoop.map(function (p) { return [mapR.toX(p[0]), mapR.toY(p[1])]; });
      drawClippedLine(ctx, pbR, rTruePts, pal.text, 2.5, null);
      ctx.fillStyle = pal.teal;
      for (let k = 0; k < rKoopPts.length; k += 3) {
        ctx.beginPath();
        ctx.arc(rKoopPts[k][0], rKoopPts[k][1], 3.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Start marker
      ctx.fillStyle = pal.teal;
      ctx.strokeStyle = pal.surface;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rTruePts[0][0], rTruePts[0][1], 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Eigenvalue pill in bottom-right of right panel
      const specText = isResonant
        ? '2λ₁ ≈ λ₂ (resonant)'
        : 'b = ' + UI.fmt(bVal, 2);
      UI.drawLabelPill(ctx, specText, pbR.x + pbR.w - 8, pbR.y + pbR.h - 18, pal, {
        align: 'right',
        clampTo: pbR,
        clampPad: 6,
        color: pal.text,
        bg: UI.withAlpha(pal.surface, 0.90),
        font: UI.FONT_MONO
      });
    }

    function canvasPoint(ev) {
      const rect = dom.canvas.getBoundingClientRect();
      return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    }

    function updateHandleFromPointer(ev) {
      if (!state.leftMap) return;
      const pt = canvasPoint(ev);
      const x1 = UI.clamp(state.leftMap.fromX(pt.x), -1.28, 1.28);
      const x2 = UI.clamp(state.leftMap.fromY(pt.y), -0.45, 1.75);
      state.x0 = [x1, x2];
      recomputeRollout();
      render();
    }

    dom.canvas.addEventListener('pointerdown', function (ev) {
      if (!state.leftMap) return;
      const pt = canvasPoint(ev);
      const pb = state.leftMap.plotBox;
      if (pt.x >= pb.x - 16 && pt.x <= pb.x + pb.w + 16 && pt.y >= pb.y - 16 && pt.y <= pb.y + pb.h + 16) {
        state.dragging = true;
        dom.canvas.style.cursor = 'grabbing';
        if (dom.canvas.setPointerCapture) {
          try { dom.canvas.setPointerCapture(ev.pointerId); } catch (e) {}
        }
        updateHandleFromPointer(ev);
      }
    });

    dom.canvas.addEventListener('pointermove', function (ev) {
      if (state.dragging) {
        updateHandleFromPointer(ev);
        return;
      }
      if (!state.leftMap) return;
      const pt = canvasPoint(ev);
      const hx = state.leftMap.toX(state.x0[0]);
      const hy = state.leftMap.toY(state.x0[1]);
      const near = Math.hypot(pt.x - hx, pt.y - hy) < 22;
      if (near !== state.hoveringHandle) {
        state.hoveringHandle = near;
        dom.canvas.style.cursor = near ? 'grab' : 'crosshair';
        render();
      }
    });

    function endDrag(ev) {
      if (!state.dragging) return;
      state.dragging = false;
      dom.canvas.style.cursor = 'grab';
      if (dom.canvas.releasePointerCapture) {
        try { dom.canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
      }
      render();
    }

    dom.canvas.addEventListener('pointerup', endDrag);
    dom.canvas.addEventListener('pointercancel', endDrag);

    dom.sliders.l1.input.addEventListener('input', function () {
      state.l1 = parseFloat(dom.sliders.l1.input.value);
      dom.sliders.l1.valEl.textContent = UI.fmt(state.l1, 2);
      recomputeModels();
      render();
    });

    dom.sliders.l2.input.addEventListener('input', function () {
      state.l2 = parseFloat(dom.sliders.l2.input.value);
      dom.sliders.l2.valEl.textContent = UI.fmt(state.l2, 2);
      recomputeModels();
      render();
    });

    recomputeModels();
    render();

    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 2 (SLIDE 11): EXTENDED DMD & OBSERVABLE DICTIONARY LAB
   * Damped Duffing oscillator dx1/dt = x2, dx2/dt = -x1 - beta x1^3 - c x2
   * ========================================================================== */

  DMD.registerLab('edmd-dictionary-lab', function (mountEl, api, opts) {
    opts = opts || {};
    function sliderToReg(v) {
      return Math.pow(10, -6 + 4 * (Number(v) / 100));
    }

    const initBeta = typeof opts.defaultBeta === 'number' ? opts.defaultBeta : 1.25;
    const initRegSlider = typeof opts.defaultRegSlider === 'number' ? opts.defaultRegSlider : 25;

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      touchAction: 'pan-y',
      cursor: 'default',
      readouts: [
        { id: 'dim', label: 'Dict dim p', value: '--' },
        { id: 'train', label: 'Train Fit', value: '--' },
        { id: 'rollout', label: 'Rollout Err', value: '--' },
        { id: 'maxMu', label: 'max|μ|', value: '--' }
      ],
      sliders: [
        {
          id: 'beta',
          label: 'Nonlinearity β',
          min: 0.0,
          max: 2.0,
          step: 0.05,
          value: initBeta,
          format: function (v) { return UI.fmt(Number(v), 2); }
        },
        {
          id: 'reg',
          label: 'Ridge reg',
          min: 0,
          max: 100,
          step: 1,
          value: initRegSlider,
          format: function (v) { return UI.fmtSci(sliderToReg(v)); }
        }
      ]
    });

    const DAMPING = 0.22;
    const DT = 0.14;
    const TRAIN_TRAJ_STEPS = 22;
    const TEST_STEPS = 48;
    const TEST_X0 = [1.22, 0.32];

    // 8 deterministic RBF centers spanning the Duffing phase basin
    const RBF_CENTERS = [
      [1.15, 0.0], [-1.15, 0.0],
      [0.0, 1.15], [0.0, -1.15],
      [0.82, 0.82], [-0.82, 0.82],
      [0.82, -0.82], [-0.82, -0.82]
    ];

    const state = {
      dict: opts.defaultDict || 'poly3',
      beta: initBeta,
      reg: sliderToReg(initRegSlider),
      dataBeta: null,
      trainX: null,
      trainXp: null,
      trueTest: null,
      fit: null
    };

    const DICTS = {
      linear: {
        label: 'Linear',
        dim: 2,
        lift: function (x) { return [x[0], x[1]]; }
      },
      poly2: {
        label: 'Poly deg 2',
        dim: 6,
        lift: function (x) {
          const a = x[0];
          const b = x[1];
          return [1, a, b, a * a, a * b, b * b];
        }
      },
      poly3: {
        label: 'Poly deg 3',
        dim: 10,
        lift: function (x) {
          const a = x[0];
          const b = x[1];
          const a2 = a * a;
          const b2 = b * b;
          return [1, a, b, a2, a * b, b2, a2 * a, a2 * b, a * b2, b2 * b];
        }
      },
      rbf8: {
        label: 'RBF (8 centers)',
        dim: 11,
        lift: function (x) {
          const out = [1, x[0], x[1]];
          const inv2s2 = 1 / (2 * 1.18 * 1.18);
          for (let k = 0; k < RBF_CENTERS.length; k++) {
            const dx = x[0] - RBF_CENTERS[k][0];
            const dy = x[1] - RBF_CENTERS[k][1];
            out.push(Math.exp(-(dx * dx + dy * dy) * inv2s2));
          }
          return out;
        }
      }
    };

    UI.createPillGroup(
      dom.toolbar,
      [
        { id: 'linear', label: 'Linear (d=1)' },
        { id: 'poly2', label: 'Poly deg 2' },
        { id: 'poly3', label: 'Poly deg 3' },
        { id: 'rbf8', label: 'RBF (8 centers)' }
      ],
      state.dict,
      function (id) {
        state.dict = id;
        recomputeFit();
        render();
      }
    );

    function duffingStep(x, beta) {
      function deriv(y) {
        return [y[1], -y[0] - beta * y[0] * y[0] * y[0] - DAMPING * y[1]];
      }
      let cur = x;
      const sub = 4;
      const h = DT / sub;
      for (let s = 0; s < sub; s++) {
        cur = rk4Step(deriv, cur, h);
      }
      return cur;
    }

    function ensureTrajectories() {
      if (state.dataBeta === state.beta && state.trainX) return;
      const beta = state.beta;
      const trainSeeds = [
        [1.35, 0.0],
        [-1.25, 0.35],
        [0.25, 1.35],
        [-0.35, -1.25],
        [0.95, 0.85],
        [-0.92, -0.82]
      ];
      const colsX = [];
      const colsXp = [];
      for (let s = 0; s < trainSeeds.length; s++) {
        let cur = trainSeeds[s];
        for (let k = 0; k < TRAIN_TRAJ_STEPS; k++) {
          const nxt = duffingStep(cur, beta);
          colsX.push(cur);
          colsXp.push(nxt);
          cur = nxt;
        }
      }
      state.trainX = makeColMatrix(colsX);
      state.trainXp = makeColMatrix(colsXp);

      const testTraj = [TEST_X0.slice()];
      let curT = TEST_X0;
      for (let k = 0; k < TEST_STEPS; k++) {
        curT = duffingStep(curT, beta);
        testTraj.push(curT);
      }
      state.trueTest = testTraj;
      state.dataBeta = beta;
    }

    function recomputeFit() {
      ensureTrajectories();
      const spec = DICTS[state.dict];
      const model = LA.edmd(state.trainX, state.trainXp, spec.lift, state.reg);
      const pred = model.predict(TEST_X0, TEST_STEPS).states;

      let maxMu = 0;
      for (let k = 0; k < model.mu.length; k++) {
        const m = LA.cAbs(model.mu[k]);
        if (m > maxMu) maxMu = m;
      }

      let refSq = 0;
      let errSq = 0;
      for (let k = 0; k <= TEST_STEPS; k++) {
        const t = state.trueTest[k];
        const p = pred[k];
        refSq += t[0] * t[0] + t[1] * t[1];
        const d0 = t[0] - p[0];
        const d1 = t[1] - p[1];
        errSq += d0 * d0 + d1 * d1;
      }
      const rolloutErr = Math.sqrt(errSq) / (Math.sqrt(refSq) || 1);

      state.fit = {
        dim: spec.dim,
        model: model,
        pred: pred,
        trainErr: model.relError,
        rolloutErr: rolloutErr,
        maxMu: maxMu
      };

      dom.readouts.dim.val.textContent = String(spec.dim);
      dom.readouts.train.val.textContent = fmtPct(model.relError);
      dom.readouts.rollout.val.textContent = fmtPct(rolloutErr);
      dom.readouts.maxMu.val.textContent = UI.fmt(maxMu, 3);
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 340, { breakpoint: 520, minH: 490 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const f = state.fit;

      ctx.clearRect(0, 0, w, h);

      const layout = splitPanels(w, h, 0.48, 16, 520);

      // --- Left Panel: Phase Portrait (x1, x2) ---
      const mapL = UI.drawGridAxes(ctx, layout.left, pal, [-1.55, 1.55], [-1.75, 1.75], {
        pad: { left: 48, right: 12, top: 34, bottom: 44 },
        bg: pal.surface,
        xTicks: [-1, 0, 1],
        yTicks: [-1.5, -0.75, 0, 0.75, 1.5],
        title: 'Phase Portrait (x₁, x₂)',
        xLabel: 'x₁',
        yLabel: 'x₂'
      });
      const pbL = mapL.plotBox;

      if (state.dict === 'rbf8') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(pbL.x, pbL.y, pbL.w, pbL.h);
        ctx.clip();
        for (let k = 0; k < RBF_CENTERS.length; k++) {
          const cx = mapL.toX(RBF_CENTERS[k][0]);
          const cy = mapL.toY(RBF_CENTERS[k][1]);
          drawCrossMarker(ctx, cx, cy, 4, UI.withAlpha(pal.amber, 0.65), 1.5);
        }
        ctx.restore();
      }

      const truePhase = state.trueTest.map(function (p) { return [mapL.toX(p[0]), mapL.toY(p[1])]; });
      const edmdPhase = f.pred.map(function (p) { return [mapL.toX(p[0]), mapL.toY(p[1])]; });
      drawClippedLine(ctx, pbL, truePhase, pal.text, 2.3, null);
      drawClippedLine(ctx, pbL, edmdPhase, pal.teal, 2.2, [6, 4]);

      ctx.save();
      ctx.fillStyle = pal.amber;
      ctx.strokeStyle = pal.surface;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(truePhase[0][0], truePhase[0][1], 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // --- Right Panel: Time Series x1(t) + Dictionary & Closure Bar Strip ---
      const rightSplit = splitVertical(layout.right, 0.72, 12);
      const tMax = TEST_STEPS * DT;
      const tsTitle = 'Rollout x₁(t)';
      const mapR = UI.drawGridAxes(ctx, rightSplit.top, pal, [0, tMax], [-1.45, 1.45], {
        pad: { left: 48, right: 12, top: 34, bottom: 28 },
        bg: pal.surface,
        xTickCount: 4,
        yTicks: [-1, 0, 1],
        title: tsTitle
      });
      const pbR = mapR.plotBox;

      const trueTs = [];
      const edmdTs = [];
      for (let k = 0; k <= TEST_STEPS; k++) {
        const tk = k * DT;
        trueTs.push([mapR.toX(tk), mapR.toY(state.trueTest[k][0])]);
        edmdTs.push([mapR.toX(tk), mapR.toY(f.pred[k][0])]);
      }
      drawClippedLine(ctx, pbR, trueTs, pal.text, 2.3, null);
      drawClippedLine(ctx, pbR, edmdTs, pal.teal, 2.2, [6, 4]);

      ctx.save();
      ctx.font = UI.FONT_SANS_BOLD;
      const tsTitleW = ctx.measureText(tsTitle).width;
      ctx.restore();
      drawInlineLegend(
        ctx,
        [
          { label: 'RK4', color: pal.text },
          { label: 'EDMD', color: pal.teal, dash: [5, 3] }
        ],
        pbR.x + pbR.w,
        pbR.y - 13,
        pal,
        pbR.x + tsTitleW + 10
      );

      // Bottom meter box: Dictionary Dimension p & Closure Residual
      const mb = rightSplit.bottom;
      ctx.save();
      UI.drawRoundRect(ctx, mb.x, mb.y, mb.w, mb.h, 2);
      ctx.fillStyle = pal.surface;
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      const padX = 12;
      const labelW = 94;
      const valW = 64;
      const barX = mb.x + padX + labelW;
      const barW = Math.max(30, mb.w - 2 * padX - labelW - valW);
      const row1Y = mb.y + mb.h * 0.32;
      const row2Y = mb.y + mb.h * 0.72;
      const barH = 10;

      // Row 1: Dictionary size p (out of 12)
      ctx.font = UI.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Dict dim p', mb.x + padX, row1Y);

      ctx.fillStyle = pal.surface2;
      ctx.fillRect(barX, row1Y - barH * 0.5, barW, barH);
      ctx.fillStyle = pal.blue;
      ctx.fillRect(barX, row1Y - barH * 0.5, barW * UI.clamp(f.dim / 12, 0.05, 1), barH);

      ctx.font = UI.FONT_MONO_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'right';
      ctx.fillText('p=' + f.dim, mb.x + mb.w - padX, row1Y);

      // Row 2: Closure error
      ctx.font = UI.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText('Closure err', mb.x + padX, row2Y);

      ctx.fillStyle = pal.surface2;
      ctx.fillRect(barX, row2Y - barH * 0.5, barW, barH);
      const errFrac = UI.clamp(f.trainErr / 0.35, 0.02, 1);
      ctx.fillStyle = f.trainErr < 0.05 ? pal.teal : (f.trainErr < 0.15 ? pal.amber : pal.cardinal);
      ctx.fillRect(barX, row2Y - barH * 0.5, barW * errFrac, barH);

      ctx.font = UI.FONT_MONO_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'right';
      ctx.fillText(fmtPct(f.trainErr), mb.x + mb.w - padX, row2Y);
      ctx.restore();
    }

    dom.sliders.beta.input.addEventListener('input', function () {
      state.beta = parseFloat(dom.sliders.beta.input.value);
      dom.sliders.beta.valEl.textContent = UI.fmt(state.beta, 2);
      recomputeFit();
      render();
    });

    dom.sliders.reg.input.addEventListener('input', function () {
      const raw = parseFloat(dom.sliders.reg.input.value);
      state.reg = sliderToReg(raw);
      dom.sliders.reg.valEl.textContent = UI.fmtSci(state.reg);
      recomputeFit();
      render();
    });

    recomputeFit();
    render();

    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 3 (SLIDE 12): TIME-DELAY & HANKEL DMD LAB
   * Benchmarks: Standing Wave cos(wt) vs Lorenz Scalar (HAVOK delay attractor)
   * ========================================================================== */

  DMD.registerLab('hankel-delay-lab', function (mountEl, api, opts) {
    opts = opts || {};
    const lockedMode = opts.lockMode === 'wave' || opts.lockMode === 'lorenz' ? opts.lockMode : null;
    const initMode = lockedMode || 'wave';
    const initQ = typeof opts.defaultQ === 'number' ? opts.defaultQ : (initMode === 'lorenz' ? 10 : 4);
    const initR = typeof opts.defaultR === 'number' ? opts.defaultR : (initMode === 'lorenz' ? 5 : 2);

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: !lockedMode,
      touchAction: 'pan-y',
      cursor: 'default',
      readouts: [
        { id: 'q', label: 'Delays q', value: '--' },
        { id: 'r', label: 'Rank r', value: '--' },
        { id: 'mu1', label: '|μ_1|', value: '--' },
        { id: 'err', label: 'Recon Err', value: '--' }
      ],
      sliders: [
        {
          id: 'q',
          label: 'Delay depth q',
          min: 1,
          max: 14,
          step: 1,
          value: initQ,
          format: function (v) { return String(v); }
        },
        {
          id: 'r',
          label: 'Rank r',
          min: 1,
          max: 8,
          step: 1,
          value: initR,
          format: function (v) { return String(v); }
        }
      ]
    });

    // Precompute deterministic Standing Wave and Lorenz Scalar signals once
    const WAVE_DT = 0.08;
    const WAVE_OMEGA = 2 * Math.PI * 0.36;
    const WAVE_N = 90;
    const waveSeries = new Array(WAVE_N);
    for (let k = 0; k < WAVE_N; k++) {
      waveSeries[k] = Math.cos(WAVE_OMEGA * k * WAVE_DT);
    }

    const LORENZ_DT = 0.025;
    const LORENZ_N = 260;
    const lorenzSeries = (function buildLorenz() {
      const sigma = 10;
      const rho = 28;
      const beta = 8 / 3;
      function deriv(y) {
        return [
          sigma * (y[1] - y[0]),
          y[0] * (rho - y[2]) - y[1],
          y[0] * y[1] - beta * y[2]
        ];
      }
      let cur = [1.0, 1.0, 1.0];
      const h = 0.005;
      for (let i = 0; i < 600; i++) cur = rk4Step(deriv, cur, h);
      const raw = new Array(LORENZ_N);
      let mean = 0;
      for (let k = 0; k < LORENZ_N; k++) {
        raw[k] = cur[0];
        mean += cur[0];
        for (let s = 0; s < 5; s++) cur = rk4Step(deriv, cur, h);
      }
      mean /= LORENZ_N;
      let varSq = 0;
      for (let k = 0; k < LORENZ_N; k++) {
        const d = raw[k] - mean;
        varSq += d * d;
      }
      const std = Math.sqrt(varSq / LORENZ_N) || 1;
      for (let k = 0; k < LORENZ_N; k++) raw[k] = (raw[k] - mean) / std;
      return raw;
    })();

    const state = {
      mode: initMode,
      q: initQ,
      r: initR,
      res: null
    };

    if (!lockedMode) {
      UI.createPillGroup(
        dom.toolbar,
        [
          { id: 'wave', label: 'Standing Wave' },
          { id: 'lorenz', label: 'Lorenz Scalar (HAVOK)' }
        ],
        state.mode,
        function (id) {
          state.mode = id;
          if (id === 'wave') {
            state.q = 4;
            state.r = 2;
          } else {
            state.q = 10;
            state.r = 5;
          }
          dom.sliders.q.input.value = String(state.q);
          dom.sliders.q.valEl.textContent = String(state.q);
          dom.sliders.r.input.value = String(state.r);
          dom.sliders.r.valEl.textContent = String(state.r);
          recompute();
          render();
        }
      );
    }

    function recompute() {
      const isWave = state.mode === 'wave';
      const series = isWave ? waveSeries : lorenzSeries;
      const dt = isWave ? WAVE_DT : LORENZ_DT;
      const q = state.q;
      const rReq = Math.min(state.r, q);
      const dmd = LA.hankelDMD(series, q, rReq, { dt: dt });

      const m = dmd.H0.length > 0 ? dmd.H0[0].length : 0;
      let recon = new Array(m);
      let refSq = 0;
      let errSq = 0;

      if (isWave) {
        for (let k = 0; k < m; k++) {
          const recVec = dmd.reconstruct(k, null, true);
          recon[k] = recVec && recVec.length > 0 ? recVec[0] : 0;
          const diff = series[k] - recon[k];
          refSq += series[k] * series[k];
          errSq += diff * diff;
        }
      } else {
        // Rank-r Hankel SVD reconstruction of row 0 + eigen-time-delay coordinates
        const rEff = dmd.r;
        for (let k = 0; k < m; k++) {
          let val = 0;
          for (let j = 0; j < rEff; j++) {
            val += dmd.U[0][j] * dmd.S[j] * dmd.V[k][j];
          }
          recon[k] = val;
          const diff = series[k] - val;
          refSq += series[k] * series[k];
          errSq += diff * diff;
        }
      }

      // Stabilize SVD signs for smooth Lorenz butterfly orientation across q changes
      let v1 = null;
      let v2 = null;
      let vr = null;
      let vrThresh = 1;
      if (!isWave && dmd.V.length > 0 && dmd.r >= 2) {
        v1 = new Array(m);
        v2 = new Array(m);
        const rIdx = Math.max(0, dmd.r - 1);
        vr = new Array(m);
        let dot1 = 0;
        for (let k = 0; k < m; k++) {
          dot1 += dmd.V[k][0] * series[k];
        }
        const s1 = dot1 < 0 ? -1 : 1;
        let dot2 = 0;
        for (let k = 0; k < m - 1; k++) {
          dot2 += dmd.V[k][1] * (series[k + 1] - series[k]);
        }
        const s2 = dot2 < 0 ? -1 : 1;
        let vrSq = 0;
        for (let k = 0; k < m; k++) {
          v1[k] = s1 * dmd.V[k][0];
          v2[k] = s2 * dmd.V[k][1];
          vr[k] = dmd.V[k][rIdx];
          vrSq += vr[k] * vr[k];
        }
        vrThresh = 1.65 * Math.sqrt(vrSq / Math.max(1, m));
      }

      const leadMu = dmd.mu.length > 0 ? LA.cAbs(dmd.mu[0]) : 0;
      const reconErr = Math.sqrt(errSq) / (Math.sqrt(refSq) || 1);

      state.res = {
        isWave: isWave,
        series: series,
        dt: dt,
        m: m,
        dmd: dmd,
        recon: recon,
        reconErr: reconErr,
        leadMu: leadMu,
        v1: v1,
        v2: v2,
        vr: vr,
        vrThresh: vrThresh
      };

      dom.readouts.q.val.textContent = String(q);
      dom.readouts.r.val.textContent = String(dmd.r) + (rReq < state.r ? ' (max)' : '');
      dom.readouts.mu1.val.textContent = UI.fmt(leadMu, 3);
      dom.readouts.err.val.textContent = fmtPct(reconErr);
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 340, { breakpoint: 520, minH: 490 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const r = state.res;

      ctx.clearRect(0, 0, w, h);

      if (r.isWave) {
        const layout = splitPanels(w, h, 0.56, 16, 520);

        // Left: Standing wave x(t) vs Hankel DMD reconstruction
        const tMax = (r.m - 1) * r.dt;
        const mapL = UI.drawGridAxes(ctx, layout.left, pal, [0, tMax], [-1.35, 1.35], {
          pad: { left: 48, right: 12, top: 34, bottom: 28 },
          bg: pal.surface,
          xTickCount: 4,
          yTicks: [-1, 0, 1],
          title: 'Standing Wave x(t) = cos(ωt)'
        });
        const pbL = mapL.plotBox;

        const truePts = [];
        const recPts = [];
        for (let k = 0; k < r.m; k++) {
          const tk = k * r.dt;
          truePts.push([mapL.toX(tk), mapL.toY(r.series[k])]);
          recPts.push([mapL.toX(tk), mapL.toY(r.recon[k])]);
        }
        drawClippedLine(ctx, pbL, truePts, pal.text, 2.3, null);
        const recColor = state.q === 1 || r.dmd.r < 2 ? pal.cardinal : pal.teal;
        drawClippedLine(ctx, pbL, recPts, recColor, 2.3, [6, 4]);

        if (state.q === 1 || r.dmd.r < 2) {
          UI.drawLabelPill(ctx, 'Rank 1 real fit decays', pbL.x + pbL.w - 8, pbL.y + pbL.h - 18, pal, {
            align: 'right',
            clampTo: pbL,
            color: pal.cardinal,
            border: UI.withAlpha(pal.cardinal, 0.5),
            bg: UI.withAlpha(pal.surface, 0.94),
            font: UI.FONT_SANS
          });
        }

        // Right: Complex Unit Circle with Hankel DMD eigenvalues
        const rb = layout.right;
        ctx.save();
        UI.drawRoundRect(ctx, rb.x, rb.y + 28, rb.w, rb.h - 28, 2);
        ctx.fillStyle = pal.surface;
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = UI.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Hankel Spectrum μ', rb.x, rb.y + 22);
        ctx.restore();

        const cx = rb.x + rb.w * 0.5;
        const cy = rb.y + 28 + (rb.h - 28) * 0.5;
        const rad = Math.max(32, Math.min(rb.w * 0.5 - 56, (rb.h - 28) * 0.35));
        const circ = UI.drawUnitCircle(ctx, cx, cy, rad, pal, {
          rings: [0.5],
          axisScale: 1.24,
          maxRightX: rb.x + rb.w - 8
        });

        // True conjugate eigenvalues exp(+- i omega dt)
        const trueRe = Math.cos(WAVE_OMEGA * WAVE_DT);
        const trueIm = Math.sin(WAVE_OMEGA * WAVE_DT);
        ctx.save();
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 2;
        [trueIm, -trueIm].forEach(function (im) {
          ctx.beginPath();
          ctx.arc(circ.toX(trueRe), circ.toY(im), 8, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Recovered Hankel eigenvalues
        for (let k = 0; k < r.dmd.mu.length; k++) {
          const mk = r.dmd.mu[k];
          const px = circ.toX(mk.re);
          const py = circ.toY(mk.im);
          ctx.fillStyle = recColor;
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        ctx.save();
        ctx.font = UI.FONT_SANS_BOLD;
        const specTitleW = ctx.measureText('Hankel Spectrum μ').width;
        ctx.restore();
        drawInlineLegend(
          ctx,
          [
            { label: 'True', color: pal.text, kind: 'ring' },
            { label: 'Hankel', color: recColor, kind: 'dot' }
          ],
          rb.x + rb.w,
          rb.y + 14,
          pal,
          rb.x + specTitleW + 10
        );
        return;
      }

      // --- Lorenz Scalar (HAVOK) View ---
      const layout = splitPanels(w, h, 0.52, 16, 520);
      const leftSplit = splitVertical(layout.left, 0.55, 12);
      const tMax = (r.m - 1) * r.dt;

      // Top-Left: Scalar observable x(t) with forcing-burst shading
      const mapLT = UI.drawGridAxes(ctx, leftSplit.top, pal, [0, tMax], [-2.4, 2.4], {
        pad: { left: 46, right: 10, top: 32, bottom: 26 },
        bg: pal.surface,
        xTickCount: 4,
        yTicks: [-2, 0, 2],
        title: 'Scalar Sensor x(t)'
      });
      const pbLT = mapLT.plotBox;

      if (r.vr) {
        ctx.save();
        ctx.fillStyle = UI.withAlpha(pal.cardinal, pal.theme === 'light' ? 0.14 : 0.18);
        for (let k = 0; k < r.m; k++) {
          if (Math.abs(r.vr[k]) > r.vrThresh) {
            const xk = mapLT.toX(k * r.dt);
            const dx = pbLT.w / Math.max(1, r.m - 1);
            ctx.fillRect(xk - dx * 0.5, pbLT.y, dx + 0.8, pbLT.h);
          }
        }
        ctx.restore();
      }

      const lorPts = [];
      for (let k = 0; k < r.m; k++) {
        lorPts.push([mapLT.toX(k * r.dt), mapLT.toY(r.series[k])]);
      }
      drawClippedLine(ctx, pbLT, lorPts, pal.text, 1.9, null);

      // Bottom-Left: HAVOK intermittent forcing coordinate
      let vrMax = 0.05;
      if (r.vr) {
        for (let k = 0; k < r.m; k++) vrMax = Math.max(vrMax, Math.abs(r.vr[k]));
      }
      vrMax *= 1.18;
      const mapLB = UI.drawGridAxes(ctx, leftSplit.bottom, pal, [0, tMax], [-vrMax, vrMax], {
        pad: { left: 58, right: 10, top: 30, bottom: 28 },
        bg: pal.surface,
        xTickCount: 4,
        yTicks: [-vrMax * 0.8, 0, vrMax * 0.8],
        yFmt: function (v) { return UI.fmt(v, 2); },
        title: 'HAVOK Forcing (last mode)'
      });
      const pbLB = mapLB.plotBox;

      if (r.vr) {
        const thY1 = mapLB.toY(r.vrThresh);
        const thY2 = mapLB.toY(-r.vrThresh);
        UI.drawDashed(ctx, pbLB.x, thY1, pbLB.x + pbLB.w, thY1, UI.withAlpha(pal.cardinal, 0.55), [4, 4], 1.2);
        UI.drawDashed(ctx, pbLB.x, thY2, pbLB.x + pbLB.w, thY2, UI.withAlpha(pal.cardinal, 0.55), [4, 4], 1.2);

        const vrPts = [];
        for (let k = 0; k < r.m; k++) {
          vrPts.push([mapLB.toX(k * r.dt), mapLB.toY(r.vr[k])]);
        }
        drawClippedLine(ctx, pbLB, vrPts, pal.cardinal, 1.7, null);
      } else {
        UI.drawLabelPill(ctx, 'Set q ≥ 2, r ≥ 2', pbLB.x + pbLB.w * 0.5, pbLB.y + pbLB.h * 0.5, pal, {
          color: pal.textMuted,
          font: UI.FONT_SANS
        });
      }

      // Right Panel: Unfolded Delay Attractor (v1, v2) + Singular Value Spectrum
      const rightSplit = splitVertical(layout.right, 0.64, 12);
      let v1Max = 0.05;
      let v2Max = 0.05;
      if (r.v1 && r.v2) {
        for (let k = 0; k < r.m; k++) {
          v1Max = Math.max(v1Max, Math.abs(r.v1[k]));
          v2Max = Math.max(v2Max, Math.abs(r.v2[k]));
        }
      }
      v1Max *= 1.15;
      v2Max *= 1.15;

      const mapRT = UI.drawGridAxes(ctx, rightSplit.top, pal, [-v1Max, v1Max], [-v2Max, v2Max], {
        pad: { left: 48, right: 12, top: 32, bottom: 24 },
        bg: pal.surface,
        showTickLabels: false,
        title: 'Delay Attractor (v₁, v₂)',
        xLabel: 'v₁',
        yLabel: 'v₂'
      });
      const pbRT = mapRT.plotBox;

      if (r.v1 && r.v2) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(pbRT.x, pbRT.y, pbRT.w, pbRT.h);
        ctx.clip();
        ctx.lineWidth = 1.85;
        ctx.lineCap = 'round';
        for (let k = 0; k < r.m - 1; k++) {
          const burst = r.vr && Math.abs(r.vr[k]) > r.vrThresh;
          ctx.strokeStyle = burst ? pal.cardinal : pal.teal;
          ctx.beginPath();
          ctx.moveTo(mapRT.toX(r.v1[k]), mapRT.toY(r.v2[k]));
          ctx.lineTo(mapRT.toX(r.v1[k + 1]), mapRT.toY(r.v2[k + 1]));
          ctx.stroke();
        }
        ctx.restore();
      } else {
        UI.drawLabelPill(ctx, 'Increase q ≥ 2 & r ≥ 2', pbRT.x + pbRT.w * 0.5, pbRT.y + pbRT.h * 0.5, pal, {
          color: pal.cardinal,
          font: UI.FONT_SANS
        });
      }

      // Bottom-Right: Hankel Singular Values sigma / sigma1
      const S = r.dmd.S || [];
      const nBars = Math.min(S.length, 10);
      const sb = rightSplit.bottom;
      const mapRB = UI.drawGridAxes(ctx, sb, pal, [0.4, Math.max(2, nBars) + 0.6], [0, 1.08], {
        pad: { left: 46, right: 10, top: 28, bottom: 14 },
        bg: pal.surface,
        showXTicks: false,
        yTicks: [0, 0.5, 1],
        title: 'Hankel Singular Values σ / σ₁'
      });
      const pbRB = mapRB.plotBox;
      const s0 = S[0] || 1;
      const bw = Math.max(6, Math.min(20, (pbRB.w / Math.max(1, nBars)) * 0.62));
      for (let j = 0; j < nBars; j++) {
        const frac = S[j] / s0;
        const bx = mapRB.toX(j + 1) - bw * 0.5;
        const by = mapRB.toY(frac);
        const bh = mapRB.toY(0) - by;
        ctx.fillStyle = j < r.dmd.r ? (j === r.dmd.r - 1 ? pal.cardinal : pal.teal) : UI.withAlpha(pal.textMuted, 0.35);
        ctx.fillRect(bx, by, bw, Math.max(1, bh));
      }
    }

    dom.sliders.q.input.addEventListener('input', function () {
      state.q = parseInt(dom.sliders.q.input.value, 10);
      dom.sliders.q.valEl.textContent = String(state.q);
      recompute();
      render();
    });

    dom.sliders.r.input.addEventListener('input', function () {
      state.r = parseInt(dom.sliders.r.input.value, 10);
      dom.sliders.r.valEl.textContent = String(state.r);
      recompute();
      render();
    });

    recompute();
    render();

    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 4 (SLIDE 13): DMD WITH CONTROL (DMDc) LAB
   * Actuated 2D plant x_{k+1} = A x_k + B u_k comparing Naive DMD vs DMDc
   * ========================================================================== */

  DMD.registerLab('dmdc-control-lab', function (mountEl, api, opts) {
    opts = opts || {};
    const hideDmdc = Boolean(opts.hideDmdcCurve);
    const initBGain = typeof opts.defaultBGain === 'number' ? opts.defaultBGain : 0.85;
    const initInput = opts.defaultInput || 'prbs';

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      touchAction: 'pan-y',
      cursor: 'default',
      readouts: hideDmdc
        ? [
            { id: 'naiveErr', label: 'Naive Pole Err', value: '--' },
            { id: 'inputType', label: 'Input Type', value: '--' }
          ]
        : [
            { id: 'naiveErr', label: 'Naive Pole Err', value: '--' },
            { id: 'dmdcErr', label: 'DMDc Pole Err', value: '--' },
            { id: 'bErr', label: '||B − B̂||', value: '--' },
            { id: 'inputType', label: 'Input Type', value: '--' }
          ],
      sliders: [
        {
          id: 'bGain',
          label: 'Actuation ||B||',
          min: 0.0,
          max: 1.5,
          step: 0.05,
          value: initBGain,
          format: function (v) { return UI.fmt(Number(v), 2); }
        },
        {
          id: 'uEnergy',
          label: 'Input Energy',
          min: 0.2,
          max: 2.0,
          step: 0.05,
          value: 1.00,
          format: function (v) { return UI.fmt(Number(v), 2); }
        }
      ]
    });

    const M_STEPS = 70;
    const R_TRUE = 0.985;
    const THETA_TRUE = 0.34;
    const A_TRUE = [
      [R_TRUE * Math.cos(THETA_TRUE), -R_TRUE * Math.sin(THETA_TRUE)],
      [R_TRUE * Math.sin(THETA_TRUE), R_TRUE * Math.cos(THETA_TRUE)]
    ];
    const MU_TRUE = [
      { re: R_TRUE * Math.cos(THETA_TRUE), im: R_TRUE * Math.sin(THETA_TRUE) },
      { re: R_TRUE * Math.cos(THETA_TRUE), im: -R_TRUE * Math.sin(THETA_TRUE) }
    ];
    const B_DIR = [0.35, Math.sqrt(1 - 0.35 * 0.35)];
    const X0 = [1.0, 0.0];

    const INPUT_LABELS = {
      prbs: 'PRBS',
      step: 'Step',
      chirp: 'Chirp',
      fb: 'Stabilizing FB'
    };

    const state = {
      inputType: initInput,
      bGain: initBGain,
      uEnergy: 1.00,
      res: null
    };

    UI.createPillGroup(
      dom.toolbar,
      [
        { id: 'prbs', label: 'PRBS' },
        { id: 'step', label: 'Step' },
        { id: 'chirp', label: 'Chirp' },
        { id: 'fb', label: 'Stabilizing FB' }
      ],
      state.inputType,
      function (id) {
        state.inputType = id;
        recompute();
        render();
      }
    );

    function recompute() {
      const bVec = [state.bGain * B_DIR[0], state.bGain * B_DIR[1]];
      const rng = UI.seededRng(1309);
      const uSeq = new Array(M_STEPS);
      const xSeq = [X0.slice()];
      let cur = X0.slice();
      let prbsVal = 1;

      for (let k = 0; k < M_STEPS; k++) {
        if (k % 3 === 0) prbsVal = rng.rand() < 0.5 ? 1 : -1;
        let uk = 0;
        if (state.inputType === 'prbs') {
          uk = state.uEnergy * prbsVal;
        } else if (state.inputType === 'step') {
          uk = state.uEnergy * (k < 10 ? 0 : (k < 42 ? 1.0 : -0.75));
        } else if (state.inputType === 'chirp') {
          uk = state.uEnergy * Math.sin(0.08 * k + 0.0055 * k * k);
        } else {
          // Stabilizing state feedback plus small probing dither for rank-3 identifiability
          const kFb = -0.18 * cur[0] - 0.34 * cur[1];
          uk = state.uEnergy * (kFb + 0.22 * prbsVal);
        }
        uSeq[k] = uk;
        const ax = LA.matVec(A_TRUE, cur);
        cur = [ax[0] + bVec[0] * uk, ax[1] + bVec[1] * uk];
        xSeq.push(cur);
      }

      const X = makeColMatrix(xSeq.slice(0, M_STEPS));
      const Xp = makeColMatrix(xSeq.slice(1, M_STEPS + 1));
      const U = [uSeq];

      // Naive DMD ignoring control U vs DMDc (r=2 state rank, p=3 augmented [X;U] rank)
      const naive = LA.exactDMD(X, Xp, 2, { dt: 1 });
      const ctrl = LA.dmdc(X, Xp, U, 2, 3);

      const naiveErr = matchPairDist(naive.mu, MU_TRUE);
      const dmdcErr = matchPairDist(ctrl.mu, MU_TRUE);
      const bHat = ctrl.B && ctrl.B.length === 2 ? [ctrl.B[0][0], ctrl.B[1][0]] : [0, 0];
      const bErr = Math.hypot(bVec[0] - bHat[0], bVec[1] - bHat[1]);

      // Autonomous free responses from X0 (U = 0)
      const freeTrue = [X0.slice()];
      let curFree = X0.slice();
      for (let k = 0; k < M_STEPS; k++) {
        curFree = LA.matVec(A_TRUE, curFree);
        freeTrue.push(curFree);
      }
      const zeroU = [new Array(M_STEPS).fill(0)];
      const freeDmdc = ctrl.simulate(X0, zeroU);
      const Anaive = LA.matMul(Xp, LA.pinv(X, 1e-12));
      const freeNaive = [X0.slice()];
      let curN = X0.slice();
      for (let k = 0; k < M_STEPS; k++) {
        curN = LA.matVec(Anaive, curN);
        freeNaive.push(curN);
      }

      state.res = {
        xSeq: xSeq,
        uSeq: uSeq,
        naive: naive,
        ctrl: ctrl,
        naiveErr: naiveErr,
        dmdcErr: dmdcErr,
        bErr: bErr,
        freeTrue: freeTrue,
        freeDmdc: freeDmdc,
        freeNaive: freeNaive
      };

      if (dom.readouts.naiveErr) dom.readouts.naiveErr.val.textContent = UI.fmt(naiveErr, 3);
      if (dom.readouts.dmdcErr) dom.readouts.dmdcErr.val.textContent = dmdcErr < 1e-6 ? '<1e-6' : UI.fmtSci(dmdcErr);
      if (dom.readouts.bErr) dom.readouts.bErr.val.textContent = bErr < 1e-6 ? '<1e-6' : UI.fmtSci(bErr);
      if (dom.readouts.inputType) dom.readouts.inputType.val.textContent = INPUT_LABELS[state.inputType];
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 340, { breakpoint: 520, minH: 490 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const r = state.res;

      ctx.clearRect(0, 0, w, h);

      const layout = splitPanels(w, h, 0.45, 16, 520);

      // --- Left Panel: Unit Circle Spectrum Comparison ---
      const lb = layout.left;
      ctx.save();
      UI.drawRoundRect(ctx, lb.x, lb.y + 28, lb.w, lb.h - 28, 2);
      ctx.fillStyle = pal.surface;
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = UI.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Autonomous Poles μ(A)', lb.x, lb.y + 22);
      ctx.restore();

      const cx = lb.x + lb.w * 0.5;
      const cy = lb.y + 28 + (lb.h - 48) * 0.48;
      const rad = Math.max(30, Math.min(lb.w * 0.5 - 56, (lb.h - 56) * 0.33));
      const circ = UI.drawUnitCircle(ctx, cx, cy, rad, pal, {
        rings: [0.5],
        axisScale: 1.24,
        maxRightX: lb.x + lb.w - 8
      });

      // True poles (hollow ring)
      ctx.save();
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 2.1;
      for (let k = 0; k < MU_TRUE.length; k++) {
        ctx.beginPath();
        ctx.arc(circ.toX(MU_TRUE[k].re), circ.toY(MU_TRUE[k].im), 8.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Naive DMD poles (cardinal X)
      for (let k = 0; k < r.naive.mu.length; k++) {
        const mk = r.naive.mu[k];
        const px = circ.toX(UI.clamp(mk.re, -1.22, 1.22));
        const py = circ.toY(UI.clamp(mk.im, -1.22, 1.22));
        drawCrossMarker(ctx, px, py, 6.5, pal.cardinal, 2.3);
      }

      // DMDc poles (teal dot)
      if (!hideDmdc) {
        ctx.fillStyle = pal.teal;
        for (let k = 0; k < r.ctrl.mu.length; k++) {
          const mk = r.ctrl.mu[k];
          ctx.beginPath();
          ctx.arc(circ.toX(mk.re), circ.toY(mk.im), 4.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Legend at bottom of Left Panel
      drawInlineLegend(
        ctx,
        hideDmdc
          ? [
              { label: 'True', color: pal.text, kind: 'ring' },
              { label: 'Naive', color: pal.cardinal, kind: 'cross' }
            ]
          : [
              { label: 'True', color: pal.text, kind: 'ring' },
              { label: 'Naive', color: pal.cardinal, kind: 'cross' },
              { label: 'DMDc', color: pal.teal, kind: 'dot' }
            ],
        lb.x + lb.w - 10,
        lb.y + lb.h - 14,
        pal,
        lb.x + 8
      );

      // --- Right Panel: Free Response vs Actuated State + Control Input ---
      const rightSplit = splitVertical(layout.right, 0.62, 12);
      const showN = 56;
      let yLim = 1.35;
      for (let k = 0; k <= showN; k++) {
        yLim = Math.max(yLim, Math.abs(r.xSeq[k][0]) * 1.08);
      }
      yLim = Math.min(4.0, Math.ceil(yLim * 2) / 2);

      const rtTitle = 'Free Response x₁(k)';
      const mapRT = UI.drawGridAxes(ctx, rightSplit.top, pal, [0, showN], [-yLim, yLim], {
        pad: { left: 48, right: 12, top: 32, bottom: 26 },
        bg: pal.surface,
        xTickCount: 4,
        yTickCount: 5,
        title: rtTitle
      });
      const pbRT = mapRT.plotBox;

      const actPts = [];
      const freeTruePts = [];
      const freeNaivePts = [];
      const freeDmdcPts = [];
      for (let k = 0; k <= showN; k++) {
        actPts.push([mapRT.toX(k), mapRT.toY(r.xSeq[k][0])]);
        freeTruePts.push([mapRT.toX(k), mapRT.toY(r.freeTrue[k][0])]);
        freeNaivePts.push([mapRT.toX(k), mapRT.toY(r.freeNaive[k][0])]);
        freeDmdcPts.push([mapRT.toX(k), mapRT.toY(r.freeDmdc[k][0])]);
      }
      drawClippedLine(ctx, pbRT, actPts, UI.withAlpha(pal.amber, 0.35), 1.5, null);
      drawClippedLine(ctx, pbRT, freeTruePts, pal.text, 2.3, null);
      drawClippedLine(ctx, pbRT, freeNaivePts, pal.cardinal, 2.0, [5, 4]);
      if (!hideDmdc) {
        drawClippedLine(ctx, pbRT, freeDmdcPts, pal.teal, 2.2, [2, 4]);
      }

      ctx.save();
      ctx.font = UI.FONT_SANS_BOLD;
      const rtTitleW = ctx.measureText(rtTitle).width;
      ctx.restore();
      drawInlineLegend(
        ctx,
        hideDmdc
          ? [
              { label: 'Free', color: pal.text },
              { label: 'Naive', color: pal.cardinal, dash: [5, 3] }
            ]
          : [
              { label: 'Free', color: pal.text },
              { label: 'DMDc', color: pal.teal, dash: [3, 3] },
              { label: 'Naive', color: pal.cardinal, dash: [5, 3] }
            ],
        pbRT.x + pbRT.w,
        pbRT.y - 13,
        pal,
        pbRT.x + rtTitleW + 10
      );

      // Bottom-Right: Control Input u(k)
      let uLim = 0.5;
      for (let k = 0; k < showN; k++) uLim = Math.max(uLim, Math.abs(r.uSeq[k]));
      uLim = Math.ceil(uLim * 1.2 * 2) / 2;

      const mapRB = UI.drawGridAxes(ctx, rightSplit.bottom, pal, [0, showN], [-uLim, uLim], {
        pad: { left: 54, right: 12, top: 28, bottom: 28 },
        bg: pal.surface,
        xTickCount: 4,
        yTicks: [-uLim, 0, uLim],
        title: 'Control Input u(k)'
      });
      const pbRB = mapRB.plotBox;
      const y0 = mapRB.toY(0);

      ctx.save();
      ctx.beginPath();
      ctx.rect(pbRB.x, pbRB.y, pbRB.w, pbRB.h);
      ctx.clip();
      ctx.strokeStyle = pal.amber;
      ctx.fillStyle = UI.withAlpha(pal.amber, 0.24);
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      for (let k = 0; k < showN; k++) {
        const x1 = mapRB.toX(k);
        const x2 = mapRB.toX(k + 1);
        const yv = mapRB.toY(r.uSeq[k]);
        ctx.fillRect(x1, Math.min(y0, yv), Math.max(1, x2 - x1), Math.abs(yv - y0));
        if (k === 0) ctx.moveTo(x1, yv);
        else ctx.lineTo(x1, yv);
        ctx.lineTo(x2, yv);
      }
      ctx.stroke();
      ctx.restore();
    }

    dom.sliders.bGain.input.addEventListener('input', function () {
      state.bGain = parseFloat(dom.sliders.bGain.input.value);
      dom.sliders.bGain.valEl.textContent = UI.fmt(state.bGain, 2);
      recompute();
      render();
    });

    dom.sliders.uEnergy.input.addEventListener('input', function () {
      state.uEnergy = parseFloat(dom.sliders.uEnergy.input.value);
      dom.sliders.uEnergy.valEl.textContent = UI.fmt(state.uEnergy, 2);
      recompute();
      render();
    });

    recompute();
    render();

    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 5 (SLIDE 14): NOISE BIAS, fbDMD & TLS-DMD LAB
   * 16 Monte Carlo realizations comparing Standard DMD, fbDMD, and TLS-DMD
   * ========================================================================== */

  DMD.registerLab('noise-bias-lab', function (mountEl, api, opts) {
    opts = opts || {};
    const hideFilterBar = Boolean(opts.hideFilterBar);
    const allFilterPills = [
      { id: 'all', label: 'All 3' },
      { id: 'std', label: 'Standard DMD' },
      { id: 'fb', label: 'fbDMD' },
      { id: 'tls', label: 'TLS-DMD' }
    ];
    const filterPills = Array.isArray(opts.filterSubset) && opts.filterSubset.length > 0
      ? allFilterPills.filter(function (p) { return opts.filterSubset.indexOf(p.id) !== -1; })
      : allFilterPills;
    const initFilter = opts.defaultFilter || 'all';

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: !hideFilterBar,
      touchAction: 'pan-y',
      cursor: 'default',
      readouts: [
        { id: 'trueMag', label: 'True |μ|', value: '0.995' },
        { id: 'stdBias', label: 'Std DMD Bias', value: '--' },
        { id: 'fbBias', label: 'fbDMD Bias', value: '--' },
        { id: 'tlsBias', label: 'TLS Bias', value: '--' }
      ],
      sliders: [
        {
          id: 'sigma',
          label: 'Noise σ_n',
          min: 0.00,
          max: 0.32,
          step: 0.01,
          value: 0.16,
          format: function (v) { return UI.fmt(Number(v), 2); }
        },
        {
          id: 'm',
          label: 'Snapshots m',
          min: 24,
          max: 80,
          step: 4,
          value: 48,
          format: function (v) { return String(v); }
        }
      ]
    });

    const N_DIM = 12;
    const N_TRIALS = 16;
    const R_TRUE = 0.995;
    const THETA_TRUE = 0.42;
    const MU_TRUE = { re: R_TRUE * Math.cos(THETA_TRUE), im: R_TRUE * Math.sin(THETA_TRUE) };
    const BASIS = orthonormalDCTBasis(N_DIM, 2);

    const state = {
      filter: initFilter,
      sigma: 0.16,
      m: 48,
      mc: null
    };

    if (!hideFilterBar) {
      UI.createPillGroup(
        dom.toolbar,
        filterPills,
        state.filter,
        function (id) {
          state.filter = id;
          render();
        }
      );
    }

    function pickUpperRoot(muList) {
      if (!muList || !muList.length) return { re: 0, im: 0 };
      let best = muList[0];
      let bestD = Infinity;
      for (let k = 0; k < muList.length; k++) {
        const cand = { re: muList[k].re, im: Math.abs(muList[k].im) };
        const d = LA.cAbs(LA.cSub(cand, MU_TRUE));
        if (d < bestD) {
          bestD = d;
          best = cand;
        }
      }
      return best;
    }

    function summarize(roots) {
      let sumRe = 0;
      let sumIm = 0;
      let sumRad = 0;
      const n = roots.length || 1;
      for (let i = 0; i < n; i++) {
        sumRe += roots[i].re;
        sumIm += roots[i].im;
        sumRad += LA.cAbs(roots[i]);
      }
      const meanRe = sumRe / n;
      const meanIm = sumIm / n;
      const meanRad = sumRad / n;
      let varRad = 0;
      for (let i = 0; i < n; i++) {
        const d = LA.cAbs(roots[i]) - meanRad;
        varRad += d * d;
      }
      return {
        roots: roots,
        mean: { re: meanRe, im: meanIm },
        meanRad: meanRad,
        bias: meanRad - R_TRUE,
        stdRad: Math.sqrt(varRad / n)
      };
    }

    function recompute() {
      const m = state.m;
      const sig = state.sigma;

      // Clean 2-mode oscillating trajectory (n x (m + 1))
      const clean = LA.zeros(N_DIM, m + 1);
      for (let k = 0; k <= m; k++) {
        const env = Math.pow(R_TRUE, k);
        const c1 = env * Math.cos(k * THETA_TRUE);
        const c2 = env * Math.sin(k * THETA_TRUE);
        for (let i = 0; i < N_DIM; i++) {
          clean[i][k] = c1 * BASIS[0][i] + c2 * BASIS[1][i];
        }
      }

      const rng = UI.seededRng(1400 + m * 31 + Math.round(sig * 1000));
      const stdRoots = [];
      const fbRoots = [];
      const tlsRoots = [];

      for (let t = 0; t < N_TRIALS; t++) {
        const X = LA.zeros(N_DIM, m);
        const Xp = LA.zeros(N_DIM, m);
        // Generate noise per snapshot so X[:, k+1] shares exact noisy snapshot with Xp[:, k]
        const noisy = LA.zeros(N_DIM, m + 1);
        for (let i = 0; i < N_DIM; i++) {
          for (let k = 0; k <= m; k++) {
            noisy[i][k] = clean[i][k] + sig * rng.randn();
          }
        }
        for (let i = 0; i < N_DIM; i++) {
          for (let k = 0; k < m; k++) {
            X[i][k] = noisy[i][k];
            Xp[i][k] = noisy[i][k + 1];
          }
        }

        const rStd = LA.exactDMD(X, Xp, 2, { dt: 1 });
        const rFb = LA.fbDMD(X, Xp, 2, { dt: 1 });
        const rTls = LA.tlsDMD(X, Xp, 2, { dt: 1 });

        stdRoots.push(pickUpperRoot(rStd.mu));
        fbRoots.push(pickUpperRoot(rFb.mu));
        tlsRoots.push(pickUpperRoot(rTls.mu));
      }

      state.mc = {
        std: summarize(stdRoots),
        fb: summarize(fbRoots),
        tls: summarize(tlsRoots)
      };

      function fmtSigned(v) {
        const cleanV = Math.abs(v) < 0.0005 ? 0 : v;
        return (cleanV >= 0 ? '+' : '') + cleanV.toFixed(3);
      }

      dom.readouts.trueMag.val.textContent = UI.fmt(R_TRUE, 3);
      dom.readouts.stdBias.val.textContent = fmtSigned(state.mc.std.bias);
      dom.readouts.fbBias.val.textContent = fmtSigned(state.mc.fb.bias);
      dom.readouts.tlsBias.val.textContent = fmtSigned(state.mc.tls.bias);
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 340, { breakpoint: 520, minH: 490 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const mc = state.mc;

      ctx.clearRect(0, 0, w, h);

      const layout = splitPanels(w, h, 0.54, 16, 520);

      // --- Left Panel: Zoomed Complex Plane Around True Root ---
      const xRange = [0.64, 1.06];
      const yRange = [0.16, 0.58];
      const mapL = UI.drawGridAxes(ctx, layout.left, pal, xRange, yRange, {
        pad: { left: 52, right: 12, top: 34, bottom: 44 },
        bg: pal.surface,
        xTicks: [0.7, 0.8, 0.9, 1.0],
        yTicks: [0.2, 0.3, 0.4, 0.5],
        zeroLines: false,
        title: 'Zoomed Unit Circle (16 Trials)',
        xLabel: 'Re(μ)',
        yLabel: 'Im(μ)'
      });
      const pbL = mapL.plotBox;

      ctx.save();
      ctx.beginPath();
      ctx.rect(pbL.x, pbL.y, pbL.w, pbL.h);
      ctx.clip();

      // Unit circle arc |mu| = 1 and reference arc |mu| = 0.90
      function drawArc(radius, color, lw, dash) {
        const pts = [];
        for (let i = 0; i <= 60; i++) {
          const ang = UI.lerp(0.05, 0.95, i / 60);
          pts.push([mapL.toX(radius * Math.cos(ang)), mapL.toY(radius * Math.sin(ang))]);
        }
        drawClippedLine(ctx, pbL, pts, color, lw, dash);
      }

      // Subtle shading inside |mu| < 1
      ctx.beginPath();
      ctx.moveTo(mapL.toX(0.5), mapL.toY(0.0));
      for (let i = 0; i <= 60; i++) {
        const ang = UI.lerp(0.05, 0.95, i / 60);
        ctx.lineTo(mapL.toX(Math.cos(ang)), mapL.toY(Math.sin(ang)));
      }
      ctx.lineTo(mapL.toX(0.5), mapL.toY(0.8));
      ctx.closePath();
      ctx.fillStyle = UI.withAlpha(pal.teal, pal.theme === 'light' ? 0.05 : 0.065);
      ctx.fill();

      drawArc(1.0, pal.text, 1.8, null);
      drawArc(0.9, pal.grid, 1.2, [4, 4]);

      const specs = [
        { id: 'std', data: mc.std, color: pal.cardinal, kind: 'cross' },
        { id: 'fb', data: mc.fb, color: pal.teal, kind: 'diamond' },
        { id: 'tls', data: mc.tls, color: pal.blue, kind: 'tri' }
      ];

      // Draw Monte Carlo clouds
      for (let s = 0; s < specs.length; s++) {
        const sp = specs[s];
        const active = state.filter === 'all' || state.filter === sp.id;
        const dotAlpha = active ? 0.52 : 0.12;
        ctx.fillStyle = UI.withAlpha(sp.color, dotAlpha);
        for (let i = 0; i < sp.data.roots.length; i++) {
          const pt = sp.data.roots[i];
          ctx.beginPath();
          ctx.arc(mapL.toX(pt.re), mapL.toY(pt.im), 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw true eigenvalue hollow ring
      const tx = mapL.toX(MU_TRUE.re);
      const ty = mapL.toY(MU_TRUE.im);
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(tx, ty, 8.5, 0, Math.PI * 2);
      ctx.stroke();

      // Draw bias arrow for Standard DMD mean if active
      if (state.filter === 'all' || state.filter === 'std') {
        const mx = mapL.toX(mc.std.mean.re);
        const my = mapL.toY(mc.std.mean.im);
        if (Math.hypot(mx - tx, my - ty) > 10) {
          UI.drawDashed(ctx, tx, ty, mx, my, UI.withAlpha(pal.cardinal, 0.75), [4, 3], 1.6);
        }
      }

      // Draw ensemble mean markers
      for (let s = 0; s < specs.length; s++) {
        const sp = specs[s];
        const active = state.filter === 'all' || state.filter === sp.id;
        const col = active ? sp.color : UI.withAlpha(sp.color, 0.20);
        const mx = mapL.toX(sp.data.mean.re);
        const my = mapL.toY(sp.data.mean.im);
        if (sp.kind === 'cross') {
          drawCrossMarker(ctx, mx, my, 6.2, col, 2.4);
        } else if (sp.kind === 'diamond') {
          drawDiamondMarker(ctx, mx, my, 6.2, col, active ? pal.surface : null);
        } else {
          drawTriangleMarker(ctx, mx, my, 6.2, col, active ? pal.surface : null);
        }
      }
      ctx.restore();

      UI.drawLabelPill(ctx, '|μ| = 1', mapL.toX(0.955), mapL.toY(0.285), pal, {
        clampTo: pbL,
        clampPad: 6,
        color: pal.textMuted,
        bg: UI.withAlpha(pal.surface, 0.90),
        font: UI.FONT_MONO
      });

      // --- Right Panel: Radial Bias Comparison Bar Chart ---
      const maxAbsBias = Math.max(
        0.04,
        Math.abs(mc.std.bias) + mc.std.stdRad,
        Math.abs(mc.fb.bias) + mc.fb.stdRad,
        Math.abs(mc.tls.bias) + mc.tls.stdRad
      );
      const yMin = -Math.ceil(maxAbsBias * 12) / 10;
      const yMax = Math.max(0.03, Math.ceil(Math.max(mc.fb.bias + mc.fb.stdRad, mc.tls.bias + mc.tls.stdRad, 0.02) * 12) / 10);

      const mapR = UI.drawGridAxes(ctx, layout.right, pal, [0, 3], [yMin, yMax], {
        pad: { left: 58, right: 12, top: 34, bottom: 42 },
        bg: pal.surface,
        showXTicks: false,
        yTickCount: 5,
        yFmt: function (v) { return (v >= 0 ? '+' : '') + v.toFixed(2); },
        title: 'Radial Bias E[|μ|] − |μ*|'
      });
      const pbR = mapR.plotBox;
      const zeroY = mapR.toY(0);

      // Strong unbiased baseline at 0
      UI.drawDashed(ctx, pbR.x, zeroY, pbR.x + pbR.w, zeroY, pal.text, [5, 4], 1.4);

      const bars = [
        { id: 'std', label: 'Std DMD', data: mc.std, color: pal.cardinal },
        { id: 'fb', label: 'fbDMD', data: mc.fb, color: pal.teal },
        { id: 'tls', label: 'TLS', data: mc.tls, color: pal.blue }
      ];
      const barW = Math.min(46, pbR.w * 0.20);

      ctx.save();
      for (let i = 0; i < bars.length; i++) {
        const b = bars[i];
        const active = state.filter === 'all' || state.filter === b.id;
        const cxBar = mapR.toX(i + 0.5);
        const valY = mapR.toY(b.data.bias);
        const topY = Math.min(zeroY, valY);
        const height = Math.max(2, Math.abs(valY - zeroY));

        ctx.fillStyle = UI.withAlpha(b.color, active ? 0.85 : 0.22);
        ctx.fillRect(cxBar - barW * 0.5, topY, barW, height);

        // +/- 1 SD error bar
        const hiY = UI.clamp(mapR.toY(b.data.bias + b.data.stdRad), pbR.y + 4, pbR.y + pbR.h - 4);
        const loY = UI.clamp(mapR.toY(b.data.bias - b.data.stdRad), pbR.y + 4, pbR.y + pbR.h - 4);
        ctx.strokeStyle = active ? pal.text : UI.withAlpha(pal.textMuted, 0.3);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cxBar, hiY);
        ctx.lineTo(cxBar, loY);
        ctx.moveTo(cxBar - 6, hiY);
        ctx.lineTo(cxBar + 6, hiY);
        ctx.moveTo(cxBar - 6, loY);
        ctx.lineTo(cxBar + 6, loY);
        ctx.stroke();

        // X category label (15px)
        ctx.font = UI.FONT_SANS_BOLD;
        ctx.fillStyle = active ? pal.text : pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(b.label, cxBar, pbR.y + pbR.h + 10);
      }
      ctx.restore();
    }

    dom.sliders.sigma.input.addEventListener('input', function () {
      state.sigma = parseFloat(dom.sliders.sigma.input.value);
      dom.sliders.sigma.valEl.textContent = UI.fmt(state.sigma, 2);
      recompute();
      render();
    });

    dom.sliders.m.input.addEventListener('input', function () {
      state.m = parseInt(dom.sliders.m.input.value, 10);
      dom.sliders.m.valEl.textContent = String(state.m);
      recompute();
      render();
    });

    recompute();
    render();

    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 6 (SLIDE 15): spDMD (SPARSE) & mrDMD (MULTI-RESOLUTION) DUAL LAB
   * Syncs cleanly with Slide 15's content tabs.
   * ========================================================================== */

  DMD.registerLab('spdmd-mrdmd-lab', function (mountEl, api, opts) {
    opts = opts || {};
    const lockedMode = opts.lockMode === 'spdmd' || opts.lockMode === 'mrdmd' ? opts.lockMode : null;
    const initMode = lockedMode || 'spdmd';

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: !lockedMode,
      touchAction: 'pan-y',
      cursor: 'default',
      readouts: [
        { id: 'r1', label: 'Active nnz', value: '--' },
        { id: 'r2', label: 'Rel Err', value: '--' },
        { id: 'r3', label: 'γ', value: '--' },
        { id: 'r4', label: 'Pruned', value: '--' }
      ],
      sliders: [
        {
          id: 'gamma',
          label: 'Sparsity γ',
          min: 0,
          max: 100,
          step: 1,
          value: 24,
          format: function (v) { return String(v) + '%'; }
        },
        {
          id: 'level',
          label: 'Dyadic Level L',
          min: 1,
          max: 3,
          step: 1,
          value: 3,
          format: function (v) { return 'L = ' + v; }
        }
      ]
    });

    const state = {
      mode: initMode,
      gammaSlider: 24,
      level: 3,
      spCache: null,
      spCurrent: null,
      mrCache: null
    };

    const modePills = lockedMode
      ? { setActive: function () {} }
      : UI.createPillGroup(
          dom.toolbar,
          [
            { id: 'spdmd', label: 'spDMD (Sparse)' },
            { id: 'mrdmd', label: 'mrDMD (Multi-Scale)' }
          ],
          state.mode,
          function (id) {
            setMode(id, true);
          }
        );

    // Precompute spDMD 8-mode problem + 14-point Pareto grid
    function initSpDmd() {
      const n = 16;
      const m = 48;
      const dt = 0.1;
      const basis = orthonormalDCTBasis(n, 8);
      const rng = UI.seededRng(1501);
      const cols = [];

      for (let k = 0; k <= m; k++) {
        const xk = new Array(n).fill(0);
        // 3 dominant modes (1 slow real + 1 strong oscillating pair)
        const cDomReal = 0.90 * Math.pow(0.994, k);
        const cDomOsc1 = 1.05 * Math.pow(0.998, k) * Math.cos(0.36 * k);
        const cDomOsc2 = 1.05 * Math.pow(0.998, k) * Math.sin(0.36 * k);
        // 5 weak/spurious modes (2 weak pairs + 1 weak damped real)
        const cW1a = 0.24 * Math.pow(0.990, k) * Math.cos(0.94 * k);
        const cW1b = 0.24 * Math.pow(0.990, k) * Math.sin(0.94 * k);
        const cW2a = 0.14 * Math.pow(0.984, k) * Math.cos(1.58 * k);
        const cW2b = 0.14 * Math.pow(0.984, k) * Math.sin(1.58 * k);
        const cW3 = 0.09 * Math.pow(0.915, k);

        for (let i = 0; i < n; i++) {
          xk[i] =
            cDomReal * basis[0][i] +
            cDomOsc1 * basis[1][i] + cDomOsc2 * basis[2][i] +
            cW1a * basis[3][i] + cW1b * basis[4][i] +
            cW2a * basis[5][i] + cW2b * basis[6][i] +
            cW3 * basis[7][i] +
            0.008 * rng.randn();
        }
        cols.push(xk);
      }

      const X = makeColMatrix(cols.slice(0, m));
      const Xp = makeColMatrix(cols.slice(1, m + 1));
      const dmd = LA.exactDMD(X, Xp, 8, { dt: dt, Xfull: X });
      const base = LA.spDMD(dmd.PhiRe, dmd.PhiIm, dmd.mu, X, 0);
      const gammaMax = base.gammaMax || 1;

      const fracs = [0, 0.015, 0.035, 0.06, 0.095, 0.14, 0.20, 0.28, 0.38, 0.50, 0.64, 0.78, 0.92, 1.02];
      const pareto = [];
      for (let i = 0; i < fracs.length; i++) {
        const g = gammaMax * fracs[i];
        const res = LA.spDMD(dmd.PhiRe, dmd.PhiIm, dmd.mu, X, g);
        pareto.push({ gamma: g, nnz: res.nnz, relError: res.relError });
      }

      // Sort mode display indices by descending dense amplitude
      const denseMags = dmd.mu.map(function (_, k) {
        return Math.hypot(base.bDenseRe[k], base.bDenseIm[k]);
      });
      const order = dmd.mu.map(function (_, k) { return k; });
      order.sort(function (a, b) { return denseMags[b] - denseMags[a]; });

      state.spCache = {
        X: X,
        dmd: dmd,
        gammaMax: gammaMax,
        pareto: pareto,
        order: order,
        maxDense: denseMags[order[0]] || 1
      };
    }

    function updateSpCurrent() {
      const sp = state.spCache;
      const frac = Math.pow(state.gammaSlider / 100, 1.65);
      const gamma = sp.gammaMax * frac;
      state.spCurrent = LA.spDMD(sp.dmd.PhiRe, sp.dmd.PhiIm, sp.dmd.mu, sp.X, gamma);
    }

    // Precompute real recursive 3-level dyadic mrDMD using DMD.LA.exactDMD
    function initMrDmd() {
      const n = 8;
      const M = 64;
      const dt = 0.05;
      const basis = orthonormalDCTBasis(n, 6);
      const X = LA.zeros(n, M);
      const tArr = new Array(M);

      for (let k = 0; k < M; k++) {
        const t = k * dt;
        tArr[k] = t;
        const envBurst = Math.exp(-Math.pow((t - 2.0) / 0.18, 2));
        const s0 = 0.90 * Math.cos(0.95 * t);
        const s1 = 0.90 * Math.sin(0.95 * t);
        const m0 = 0.58 * Math.cos(5.4 * t);
        const m1 = 0.58 * Math.sin(5.4 * t);
        const b0 = 1.32 * envBurst * Math.cos(18.0 * (t - 2.0));
        const b1 = 1.32 * envBurst * Math.sin(18.0 * (t - 2.0));
        for (let i = 0; i < n; i++) {
          X[i][k] =
            s0 * basis[0][i] + s1 * basis[1][i] +
            m0 * basis[2][i] + m1 * basis[3][i] +
            b0 * basis[4][i] + b1 * basis[5][i];
        }
      }

      const cutoffs = [2.6, 10.5, 36.0];
      const levelRecon = [LA.zeros(n, M), LA.zeros(n, M), LA.zeros(n, M)];
      const tree = [[], [], []];
      let residual = LA.clone(X);
      const xNorm = LA.froNorm(X) || 1;

      for (let lev = 0; lev < 3; lev++) {
        const nWin = 1 << lev;
        const winLen = M / nWin;
        const rho = cutoffs[lev];

        for (let wIdx = 0; wIdx < nWin; wIdx++) {
          const c0 = wIdx * winLen;
          const c1 = c0 + winLen;
          const sub = LA.subMat(residual, 0, n, c0, c1);
          const subNorm = LA.froNorm(sub);

          let peeled = LA.zeros(n, winLen);
          let peakFreq = 0;
          let activeModes = 0;

          if (subNorm > 1e-4 && winLen >= 4) {
            const W0 = LA.subMat(sub, 0, n, 0, winLen - 1);
            const W1 = LA.subMat(sub, 0, n, 1, winLen);
            const dmd = LA.exactDMD(W0, W1, Math.min(4, winLen - 2), { dt: dt, Xfull: sub });
            const mask = new Array(dmd.r).fill(false);
            for (let k = 0; k < dmd.r; k++) {
              const omMag = Math.hypot(dmd.omega[k].re, dmd.omega[k].im);
              const muMag = LA.cAbs(dmd.mu[k]);
              if (omMag <= rho && muMag <= 1.32) {
                mask[k] = true;
                activeModes++;
                const fHz = Math.abs(dmd.omega[k].im) / (2 * Math.PI);
                if (fHz > peakFreq) peakFreq = fHz;
              }
            }
            if (activeModes > 0) {
              const cand = LA.zeros(n, winLen);
              for (let t = 0; t < winLen; t++) {
                const vec = dmd.reconstruct(t, null, true, mask);
                for (let i = 0; i < n; i++) cand[i][t] = vec[i];
              }
              const remNorm = LA.froNorm(LA.addMat(sub, cand, 1, -1));
              if (remNorm <= subNorm * 1.02) {
                peeled = cand;
              }
            }
          }

          const energy = LA.froNorm(peeled);
          for (let i = 0; i < n; i++) {
            for (let t = 0; t < winLen; t++) {
              levelRecon[lev][i][c0 + t] = peeled[i][t];
              residual[i][c0 + t] -= peeled[i][t];
            }
          }
          tree[lev].push({
            c0: c0,
            c1: c1,
            energy: energy,
            normEnergy: energy / Math.max(1e-6, xNorm / Math.sqrt(nWin)),
            peakFreq: peakFreq,
            activeModes: activeModes
          });
        }
      }

      // Cumulative reconstructions and residual errors per level
      const cumRecon = [];
      const cumErr = [];
      let acc = LA.zeros(n, M);
      for (let lev = 0; lev < 3; lev++) {
        acc = LA.addMat(acc, levelRecon[lev], 1, 1);
        cumRecon.push(acc);
        cumErr.push(LA.froNorm(LA.addMat(X, acc, 1, -1)) / xNorm);
      }

      // Find peak burst bin in L=3
      let bestBin = 0;
      let bestE = -1;
      for (let j = 0; j < tree[2].length; j++) {
        if (tree[2][j].energy > bestE) {
          bestE = tree[2][j].energy;
          bestBin = j;
        }
      }

      state.mrCache = {
        M: M,
        dt: dt,
        tArr: tArr,
        raw0: X[0].slice(),
        cumRecon0: cumRecon.map(function (mat) { return mat[0].slice(); }),
        slow0: levelRecon[0][0].slice(),
        cumErr: cumErr,
        tree: tree,
        burstBin: bestBin,
        burstFreq: tree[2][bestBin].peakFreq
      };
    }

    function updateReadoutsAndSliders() {
      const isSp = state.mode === 'spdmd';
      dom.sliders.gamma.wrap.style.display = isSp ? '' : 'none';
      dom.sliders.level.wrap.style.display = isSp ? 'none' : '';

      if (isSp) {
        const cur = state.spCurrent;
        const total = state.spCache.dmd.r;
        dom.readouts.r1.key.innerHTML = UI.formatMathHtml('Active nnz');
        dom.readouts.r1.val.textContent = cur.nnz + ' / ' + total;
        dom.readouts.r2.key.innerHTML = UI.formatMathHtml('Rel Err');
        dom.readouts.r2.val.textContent = fmtPct(cur.relError);
        dom.readouts.r3.key.innerHTML = UI.formatMathHtml('γ');
        dom.readouts.r3.val.textContent = UI.fmtSci(cur.gamma);
        dom.readouts.r4.key.innerHTML = UI.formatMathHtml('Pruned');
        dom.readouts.r4.val.textContent = String(total - cur.nnz);
        dom.sliders.gamma.valEl.textContent = UI.fmtSci(cur.gamma);
      } else {
        const mr = state.mrCache;
        const L = state.level;
        const nWins = (1 << L) - 1;
        dom.readouts.r1.key.innerHTML = UI.formatMathHtml('Level L');
        dom.readouts.r1.val.textContent = String(L);
        dom.readouts.r2.key.innerHTML = UI.formatMathHtml('Windows');
        dom.readouts.r2.val.textContent = String(nWins);
        dom.readouts.r3.key.innerHTML = UI.formatMathHtml('Burst Peak');
        dom.readouts.r3.val.textContent = L >= 3 ? ('Q' + (mr.burstBin + 1) + ' (' + UI.fmt(mr.burstFreq, 1) + ' Hz)') : 'Unresolved';
        dom.readouts.r4.key.innerHTML = UI.formatMathHtml('Residual');
        dom.readouts.r4.val.textContent = fmtPct(mr.cumErr[L - 1]);
      }
    }

    function setMode(nextMode, syncSlideTabs) {
      if (nextMode !== 'spdmd' && nextMode !== 'mrdmd') return;
      state.mode = nextMode;
      modePills.setActive(nextMode);
      if (syncSlideTabs) {
        const slideEl = mountEl.closest('.slide');
        if (slideEl) {
          const tabBtn = slideEl.querySelector('[data-content-tab="' + nextMode + '"]');
          if (tabBtn && !tabBtn.classList.contains('is-active')) {
            tabBtn.click();
          }
        }
      }
      updateReadoutsAndSliders();
      render();
    }

    // Listen for clicks on Slide 15's content tabs to keep lab synced
    const parentSlide = mountEl.closest('.slide');
    if (parentSlide) {
      parentSlide.addEventListener('click', function (ev) {
        const btn = ev.target.closest('[data-content-tab]');
        if (!btn) return;
        const tabId = btn.dataset.contentTab;
        if ((tabId === 'spdmd' || tabId === 'mrdmd') && tabId !== state.mode) {
          setMode(tabId, false);
        }
      });
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 350, { breakpoint: 420, minH: 430 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.clearRect(0, 0, w, h);

      const fullBox = { x: 6, y: 6, w: w - 12, h: h - 12 };
      const split = splitVertical(fullBox, 0.50, 14);

      if (state.mode === 'spdmd') {
        const sp = state.spCache;
        const cur = state.spCurrent;
        const total = sp.dmd.r;

        // Top: Pareto Frontier (Rel Error % vs Active Modes nnz)
        const mapT = UI.drawGridAxes(ctx, split.top, pal, [0, total + 0.5], [0, 105], {
          pad: { left: 54, right: 14, top: 32, bottom: 42 },
          bg: pal.surface,
          xTicks: [0, 2, 4, 6, 8],
          yTicks: [0, 25, 50, 75, 100],
          yFmt: function (v) { return Math.round(v) + '%'; },
          title: 'spDMD Pareto Frontier',
          xLabel: 'Active modes (nnz)'
        });
        const pbT = mapT.plotBox;

        // Deduplicate & sort Pareto points by nnz
        const byNnz = new Map();
        for (let i = 0; i < sp.pareto.length; i++) {
          const p = sp.pareto[i];
          if (!byNnz.has(p.nnz) || p.relError < byNnz.get(p.nnz).relError) {
            byNnz.set(p.nnz, p);
          }
        }
        const sortedPts = Array.from(byNnz.values()).sort(function (a, b) { return a.nnz - b.nnz; });
        const linePts = sortedPts.map(function (p) {
          return [mapT.toX(p.nnz), mapT.toY(Math.min(100, p.relError * 100))];
        });
        drawClippedLine(ctx, pbT, linePts, pal.blue, 2.2, null);

        ctx.save();
        for (let i = 0; i < linePts.length; i++) {
          ctx.fillStyle = pal.surface;
          ctx.strokeStyle = pal.blue;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(linePts[i][0], linePts[i][1], 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Highlight active operating point
        const curX = mapT.toX(cur.nnz);
        const curY = mapT.toY(Math.min(100, cur.relError * 100));
        ctx.fillStyle = pal.teal;
        ctx.strokeStyle = pal.surface;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(curX, curY, 6.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        UI.drawLabelPill(ctx, 'nnz=' + cur.nnz + ' (' + fmtPct(cur.relError) + ')', curX + 10, curY - 20, pal, {
          align: cur.nnz > 5 ? 'right' : 'left',
          clampTo: pbT,
          clampPad: 6,
          color: pal.teal,
          border: UI.withAlpha(pal.teal, 0.55),
          bg: UI.withAlpha(pal.surface, 0.94),
          font: UI.FONT_MONO
        });

        // Bottom: Modal Amplitude Bar Chart (Dense vs Polished Active)
        const ampTitle = 'Modal Amplitudes |b|';
        const mapB = UI.drawGridAxes(ctx, split.bottom, pal, [0.4, total + 0.6], [0, sp.maxDense * 1.15], {
          pad: { left: 54, right: 14, top: 32, bottom: 42 },
          bg: pal.surface,
          xTicks: [1, 2, 3, 4, 5, 6, 7, 8],
          yTickCount: 4,
          yFmt: function (v) { return UI.fmt(v, 1); },
          title: ampTitle,
          xLabel: 'Mode rank'
        });
        const pbB = mapB.plotBox;
        const baseY = mapB.toY(0);
        const bw = Math.min(30, (pbB.w / total) * 0.56);

        ctx.save();
        for (let idx = 0; idx < total; idx++) {
          const k = sp.order[idx];
          const denseAmp = Math.hypot(cur.bDenseRe[k], cur.bDenseIm[k]);
          const polAmp = Math.hypot(cur.bRe[k], cur.bIm[k]);
          const active = cur.activeMask[k];
          const cx = mapB.toX(idx + 1);

          // Ghost dense optimal bar
          const dY = mapB.toY(denseAmp);
          ctx.fillStyle = UI.withAlpha(pal.textMuted, 0.18);
          ctx.strokeStyle = UI.withAlpha(pal.textMuted, 0.45);
          ctx.lineWidth = 1;
          ctx.fillRect(cx - bw * 0.5, dY, bw, Math.max(1, baseY - dY));
          ctx.strokeRect(cx - bw * 0.5, dY, bw, Math.max(1, baseY - dY));

          if (active) {
            const pY = mapB.toY(polAmp);
            ctx.fillStyle = pal.teal;
            ctx.fillRect(cx - bw * 0.42, pY, bw * 0.84, Math.max(1, baseY - pY));
          } else {
            drawCrossMarker(ctx, cx, baseY - 7, 4.5, pal.cardinal, 2.0);
          }
        }
        ctx.restore();

        ctx.save();
        ctx.font = UI.FONT_SANS_BOLD;
        const ampTitleW = ctx.measureText(ampTitle).width;
        ctx.restore();
        drawInlineLegend(
          ctx,
          [
            { label: 'Active', color: pal.teal, kind: 'box' },
            { label: 'Pruned', color: pal.cardinal, kind: 'cross' }
          ],
          pbB.x + pbB.w,
          pbB.y - 13,
          pal,
          pbB.x + ampTitleW + 10
        );
        return;
      }

      // --- Mode B: mrDMD Multi-Scale View ---
      const mr = state.mrCache;
      const L = state.level;
      const tMax = (mr.M - 1) * mr.dt;

      // Top: Raw multi-scale signal vs cumulative mrDMD reconstruction
      const mrTitle = 'Signal & Level-' + L + ' Fit';
      const mapT = UI.drawGridAxes(ctx, split.top, pal, [0, tMax], [-2.1, 2.1], {
        pad: { left: 48, right: 12, top: 32, bottom: 28 },
        bg: pal.surface,
        xTickCount: 5,
        yTicks: [-2, 0, 2],
        title: mrTitle
      });
      const pbT = mapT.plotBox;

      const rawPts = [];
      const recPts = [];
      const slowPts = [];
      for (let k = 0; k < mr.M; k++) {
        const tx = mapT.toX(mr.tArr[k]);
        rawPts.push([tx, mapT.toY(mr.raw0[k])]);
        recPts.push([tx, mapT.toY(mr.cumRecon0[L - 1][k])]);
        slowPts.push([tx, mapT.toY(mr.slow0[k])]);
      }
      drawClippedLine(ctx, pbT, rawPts, UI.withAlpha(pal.textMuted, 0.65), 1.9, null);
      if (L >= 2) {
        drawClippedLine(ctx, pbT, slowPts, UI.withAlpha(pal.blue, 0.65), 1.5, [4, 4]);
      }
      drawClippedLine(ctx, pbT, recPts, pal.teal, 2.4, null);

      ctx.save();
      ctx.font = UI.FONT_SANS_BOLD;
      const mrTitleW = ctx.measureText(mrTitle).width;
      ctx.restore();
      drawInlineLegend(
        ctx,
        [
          { label: 'Signal', color: pal.textMuted },
          { label: 'mrDMD', color: pal.teal }
        ],
        pbT.x + pbT.w,
        pbT.y - 13,
        pal,
        pbT.x + mrTitleW + 10
      );

      // Bottom: Dyadic Time-Frequency Decomposition Tree (L = 1, 2, 3)
      const bb = split.bottom;
      const padL = 48;
      const padR = 12;
      const padT = 30;
      const padB = 12;
      const treeX = bb.x + padL;
      const treeY = bb.y + padT;
      const treeW = Math.max(40, bb.w - padL - padR);
      const treeH = Math.max(40, bb.h - padT - padB);

      ctx.save();
      ctx.font = UI.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Dyadic Time-Frequency Tree (Slow → Burst)', treeX, treeY - 6);

      const levelColors = [pal.blue, pal.amber, pal.cardinal];
      const levelNames = ['L1', 'L2', 'L3'];
      const rowGap = 6;
      const rowH = Math.max(18, (treeH - 2 * rowGap) / 3);

      for (let lev = 0; lev < 3; lev++) {
        const y0 = treeY + lev * (rowH + rowGap);
        const activeLevel = lev < L;
        const bins = mr.tree[lev];
        const nBins = bins.length;
        const binGap = 4;
        const binW = (treeW - (nBins - 1) * binGap) / nBins;

        // Level label on left
        ctx.font = UI.FONT_MONO_BOLD;
        ctx.fillStyle = activeLevel ? pal.text : pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(levelNames[lev], treeX - 10, y0 + rowH * 0.5);

        for (let b = 0; b < nBins; b++) {
          const bin = bins[b];
          const bx = treeX + b * (binW + binGap);
          const intensity = UI.clamp(bin.normEnergy * 1.15, 0.08, 1.0);
          const col = levelColors[lev];

          UI.drawRoundRect(ctx, bx, y0, binW, rowH, 2);
          if (activeLevel) {
            ctx.fillStyle = UI.withAlpha(col, 0.14 + 0.52 * intensity);
            ctx.fill();
            ctx.strokeStyle = intensity > 0.45 ? col : pal.border;
            ctx.lineWidth = intensity > 0.45 ? 1.6 : 1;
            ctx.stroke();
          } else {
            ctx.fillStyle = pal.surface;
            ctx.fill();
            ctx.strokeStyle = pal.border;
            ctx.lineWidth = 1;
            ctx.stroke();
          }

          if (activeLevel && binW >= 58) {
            const label = bin.normEnergy > 0.25 && bin.peakFreq > 0.05
              ? UI.fmt(bin.peakFreq, 1) + ' Hz'
              : (lev === 2 && b === mr.burstBin ? 'Burst' : 'quiet');
            ctx.font = UI.FONT_MONO;
            ctx.fillStyle = intensity > 0.45 ? pal.text : pal.textMuted;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, bx + binW * 0.5, y0 + rowH * 0.5 + 0.5);
          }
        }
      }
      ctx.restore();
    }

    dom.sliders.gamma.input.addEventListener('input', function () {
      state.gammaSlider = parseFloat(dom.sliders.gamma.input.value);
      updateSpCurrent();
      updateReadoutsAndSliders();
      render();
    });

    dom.sliders.level.input.addEventListener('input', function () {
      state.level = parseInt(dom.sliders.level.input.value, 10);
      dom.sliders.level.valEl.textContent = 'L = ' + state.level;
      updateReadoutsAndSliders();
      render();
    });

    initSpDmd();
    updateSpCurrent();
    initMrDmd();
    updateReadoutsAndSliders();
    render();

    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 7 (SLIDE 16): PHYSICS-INFORMED DMD (piDMD) MANIFOLD LAB
   * Noisy conservative periodic wave comparing matrix manifolds on unit circle & energy
   * ========================================================================== */

  DMD.registerLab('pidmd-manifold-lab', function (mountEl, api, opts) {
    opts = opts || {};
    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      touchAction: 'pan-y',
      cursor: 'default',
      readouts: [
        { id: 'manifold', label: 'Manifold', value: '--' },
        { id: 'specDev', label: 'max||μ|−1|', value: '--' },
        { id: 'eDrift', label: 'Energy Drift', value: '--' },
        { id: 'fitErr', label: 'Fit Err', value: '--' }
      ],
      sliders: [
        {
          id: 'sigma',
          label: 'Noise σ_n',
          min: 0.00,
          max: 0.25,
          step: 0.01,
          value: 0.10,
          format: function (v) { return UI.fmt(Number(v), 2); }
        },
        {
          id: 'steps',
          label: 'Rollout Steps',
          min: 40,
          max: 160,
          step: 10,
          value: 120,
          format: function (v) { return String(v); }
        }
      ]
    });

    const N_RING = 16;
    const M_SNAPS = 40;
    const RANK = 6;
    const WAVE_SPEED = 0.44;

    const MANIFOLD_LABELS = {
      unconstrained: 'Unconstrained',
      orthogonal: 'Orthogonal',
      symmetric: 'Symmetric',
      skew: 'Skew-Sym',
      circulant: 'Circulant'
    };

    // Exact conservative periodic shift operator on 16-node ring (unitary + circulant)
    const A_TRUE = (function buildPeriodicAdvection() {
      const A = LA.zeros(N_RING, N_RING);
      const firstCol = new Array(N_RING).fill(0);
      for (let p = 0; p < N_RING; p++) {
        let sr = 0;
        for (let k = 0; k < N_RING; k++) {
          const ks = k <= N_RING / 2 ? k : k - N_RING;
          const phase = (2 * Math.PI * k * p) / N_RING - (2 * Math.PI * ks * WAVE_SPEED) / N_RING;
          sr += Math.cos(phase);
        }
        firstCol[p] = sr / N_RING;
      }
      for (let r = 0; r < N_RING; r++) {
        for (let c = 0; c < N_RING; c++) {
          A[r][c] = firstCol[(r - c + N_RING) % N_RING];
        }
      }
      return A;
    })();

    // Band-limited 3-harmonic initial wave normalized to ||x0|| = 1
    const X0_CLEAN = (function buildInitWave() {
      const x = new Array(N_RING);
      for (let j = 0; j < N_RING; j++) {
        const th = (2 * Math.PI * j) / N_RING;
        x[j] = 0.85 * Math.cos(th) + 0.55 * Math.sin(2 * th + 0.4) + 0.30 * Math.cos(3 * th - 0.5);
      }
      const nrm = LA.vecNorm(x) || 1;
      for (let j = 0; j < N_RING; j++) x[j] /= nrm;
      return x;
    })();

    // Clean snapshot trajectory
    const CLEAN_SEQ = (function buildCleanSeq() {
      const seq = [X0_CLEAN.slice()];
      let cur = X0_CLEAN.slice();
      for (let k = 0; k < M_SNAPS; k++) {
        cur = LA.matVec(A_TRUE, cur);
        seq.push(cur);
      }
      return seq;
    })();

    const allManifoldPills = [
      { id: 'unconstrained', label: 'Unconstrained' },
      { id: 'orthogonal', label: 'Orthogonal (Unitary)' },
      { id: 'symmetric', label: 'Symmetric' },
      { id: 'skew', label: 'Skew-Sym' },
      { id: 'circulant', label: 'Circulant' }
    ];
    const allowedManifolds = Array.isArray(opts.manifoldSubset) && opts.manifoldSubset.length > 0
      ? allManifoldPills.filter(function (p) { return opts.manifoldSubset.indexOf(p.id) !== -1; })
      : allManifoldPills;
    const initManifold = opts.defaultManifold && allowedManifolds.some(function (p) { return p.id === opts.defaultManifold; })
      ? opts.defaultManifold
      : 'orthogonal';

    const state = {
      manifold: initManifold,
      sigma: 0.10,
      steps: 120,
      dataSigma: null,
      X: null,
      Xp: null,
      base: null,
      sel: null,
      eBase: null,
      eSel: null,
      specDev: 0,
      eDrift: 0
    };

    UI.createPillGroup(
      dom.toolbar,
      allowedManifolds,
      state.manifold,
      function (id) {
        state.manifold = id;
        recomputeFit();
        render();
      }
    );

    function ensureData() {
      if (state.dataSigma === state.sigma && state.X) return;
      const rng = UI.seededRng(1607 + Math.round(state.sigma * 1000));
      const noisy = new Array(M_SNAPS + 1);
      for (let k = 0; k <= M_SNAPS; k++) {
        const vec = new Array(N_RING);
        for (let i = 0; i < N_RING; i++) {
          vec[i] = CLEAN_SEQ[k][i] + state.sigma * rng.randn();
        }
        noisy[k] = vec;
      }
      state.X = makeColMatrix(noisy.slice(0, M_SNAPS));
      state.Xp = makeColMatrix(noisy.slice(1, M_SNAPS + 1));
      state.base = LA.piDMD(state.X, state.Xp, 'unconstrained', RANK);
      state.dataSigma = state.sigma;
    }

    function energyCurve(traj) {
      const e0 = Math.pow(LA.vecNorm(traj[0]), 2) || 1;
      const out = new Array(traj.length);
      for (let k = 0; k < traj.length; k++) {
        const nrm = LA.vecNorm(traj[k]);
        out[k] = (nrm * nrm) / e0;
      }
      return out;
    }

    function recomputeFit() {
      ensureData();
      state.sel = state.manifold === 'unconstrained'
        ? state.base
        : LA.piDMD(state.X, state.Xp, state.manifold, RANK);

      recomputeRollouts();
    }

    function recomputeRollouts() {
      const steps = state.steps;
      const trajBase = state.base.predict(X0_CLEAN, steps);
      const trajSel = state.sel.predict(X0_CLEAN, steps);
      state.eBase = energyCurve(trajBase);
      state.eSel = energyCurve(trajSel);

      let maxDev = 0;
      for (let k = 0; k < state.sel.mu.length; k++) {
        const mag = LA.cAbs(state.sel.mu[k]);
        if (mag < 1e-6) continue;
        const d = Math.abs(mag - 1);
        if (d > maxDev) maxDev = d;
      }
      state.specDev = maxDev;
      state.eDrift = Math.abs(state.eSel[steps] - 1);

      dom.readouts.manifold.val.textContent = MANIFOLD_LABELS[state.manifold];
      dom.readouts.specDev.val.textContent = maxDev < 1e-6 ? '0.000' : UI.fmt(maxDev, 3);
      dom.readouts.eDrift.val.textContent = state.eDrift < 1e-5 ? '0.00%' : fmtPct(state.eDrift);
      dom.readouts.fitErr.val.textContent = fmtPct(state.sel.relError);
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 340, { breakpoint: 520, minH: 490 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.clearRect(0, 0, w, h);

      const layout = splitPanels(w, h, 0.45, 16, 520);

      // --- Left Panel: Manifold Spectrum on Complex Unit Circle ---
      const lb = layout.left;
      ctx.save();
      UI.drawRoundRect(ctx, lb.x, lb.y + 28, lb.w, lb.h - 28, 2);
      ctx.fillStyle = pal.surface;
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = UI.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Manifold Spectrum μ', lb.x, lb.y + 22);
      ctx.restore();

      const cx = lb.x + lb.w * 0.5;
      const cy = lb.y + 28 + (lb.h - 48) * 0.48;
      const rad = Math.max(30, Math.min(lb.w * 0.5 - 56, (lb.h - 56) * 0.33));
      const circ = UI.drawUnitCircle(ctx, cx, cy, rad, pal, {
        rings: [0.5],
        axisScale: 1.24,
        maxRightX: lb.x + lb.w - 8
      });

      // Unconstrained baseline eigenvalues (cardinal X)
      if (state.manifold !== 'unconstrained') {
        for (let k = 0; k < state.base.mu.length; k++) {
          const mk = state.base.mu[k];
          if (LA.cAbs(mk) < 1e-6) continue;
          drawCrossMarker(
            ctx,
            circ.toX(UI.clamp(mk.re, -1.22, 1.22)),
            circ.toY(UI.clamp(mk.im, -1.22, 1.22)),
            5.2,
            UI.withAlpha(pal.cardinal, 0.72),
            1.9
          );
        }
      }

      // Selected manifold eigenvalues (teal filled dots with ring)
      const selColor = state.manifold === 'unconstrained' ? pal.cardinal : pal.teal;
      ctx.save();
      for (let k = 0; k < state.sel.mu.length; k++) {
        const mk = state.sel.mu[k];
        if (LA.cAbs(mk) < 1e-6) continue;
        const px = circ.toX(UI.clamp(mk.re, -1.22, 1.22));
        const py = circ.toY(UI.clamp(mk.im, -1.22, 1.22));
        ctx.fillStyle = selColor;
        ctx.strokeStyle = pal.surface;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, py, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      drawInlineLegend(
        ctx,
        state.manifold === 'unconstrained'
          ? [{ label: 'Unconstrained', color: pal.cardinal, kind: 'dot' }]
          : [
              { label: 'Unconstrained', color: pal.cardinal, kind: 'cross' },
              { label: MANIFOLD_LABELS[state.manifold], color: pal.teal, kind: 'dot' }
            ],
        lb.x + lb.w - 10,
        lb.y + lb.h - 14,
        pal,
        lb.x + 8
      );

      // --- Right Panel: Long-Horizon Energy E(t) / E(0) ---
      let eTop = 1.35;
      for (let k = 0; k <= state.steps; k++) {
        if (isFinite(state.eSel[k])) eTop = Math.max(eTop, Math.min(2.0, state.eSel[k] * 1.1));
        if (isFinite(state.eBase[k])) eTop = Math.max(eTop, Math.min(2.0, state.eBase[k] * 1.1));
      }
      eTop = Math.ceil(eTop * 4) / 4;

      const energyTitle = 'Energy E/E₀';
      const mapR = UI.drawGridAxes(ctx, layout.right, pal, [0, state.steps], [0, eTop], {
        pad: { left: 52, right: 12, top: 34, bottom: 44 },
        bg: pal.surface,
        xTickCount: 5,
        yTickCount: 5,
        title: energyTitle,
        xLabel: 'Rollout step k'
      });
      const pbR = mapR.plotBox;

      // Exact conservation line E = 1
      const yOne = mapR.toY(1.0);
      UI.drawDashed(ctx, pbR.x, yOne, pbR.x + pbR.w, yOne, pal.text, [6, 4], 1.7);

      const basePts = [];
      const selPts = [];
      for (let k = 0; k <= state.steps; k++) {
        const xk = mapR.toX(k);
        basePts.push([xk, mapR.toY(state.eBase[k])]);
        selPts.push([xk, mapR.toY(state.eSel[k])]);
      }

      if (state.manifold !== 'unconstrained') {
        drawClippedLine(ctx, pbR, basePts, pal.cardinal, 2.0, [5, 4]);
      }
      drawClippedLine(ctx, pbR, selPts, selColor, 2.5, null);

      ctx.save();
      ctx.font = UI.FONT_SANS_BOLD;
      const energyTitleW = ctx.measureText(energyTitle).width;
      ctx.restore();
      drawInlineLegend(
        ctx,
        state.manifold === 'unconstrained'
          ? [
              { label: 'True', color: pal.text, dash: [5, 3] },
              { label: 'Unc.', color: pal.cardinal }
            ]
          : [
              { label: 'True', color: pal.text, dash: [5, 3] },
              { label: 'Unc.', color: pal.cardinal, dash: [4, 3] },
              { label: 'piDMD', color: pal.teal }
            ],
        pbR.x + pbR.w,
        pbR.y - 13,
        pal,
        pbR.x + energyTitleW + 10
      );
    }

    dom.sliders.sigma.input.addEventListener('input', function () {
      state.sigma = parseFloat(dom.sliders.sigma.input.value);
      dom.sliders.sigma.valEl.textContent = UI.fmt(state.sigma, 2);
      recomputeFit();
      render();
    });

    dom.sliders.steps.input.addEventListener('input', function () {
      state.steps = parseInt(dom.sliders.steps.input.value, 10);
      dom.sliders.steps.valEl.textContent = String(state.steps);
      recomputeRollouts();
      render();
    });

    recomputeFit();
    render();

    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 8 (SLIDE 17): 7-STEP DMD WORKFLOW & VARIANT RECOMMENDER
   * Bidirectionally synced with Slide 17's checklist via 'dmd:workflow-step'.
   * ========================================================================== */

  DMD.registerLab('dmd-workflow-lab', function (mountEl, api) {
    function resolveSlideLabel(targetId) {
      const slides = (window.DMD && window.DMD.DECK_DATA && window.DMD.DECK_DATA.slides) || [];
      const idx = slides.findIndex(function (s) { return s.id === targetId; });
      const num = idx >= 0 ? (idx + 1 < 10 ? '0' + (idx + 1) : String(idx + 1)) : '--';
      return 'Slide ' + num;
    }

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      touchAction: 'pan-y',
      cursor: 'pointer',
      readouts: [
        { id: 'step', label: 'Active Step', value: '01 / 07' },
        { id: 'variant', label: 'Recommended', value: 'Exact DMD' },
        { id: 'target', label: 'Reference', value: resolveSlideLabel('reduced-operator') }
      ]
    });

    const STEPS = [
      { idx: 0, code: '01', short: 'Snapshots', check: 'Check uniform Δt < 1/(2 fmax) and log inputs Υ if actuated.', slideId: 'snapshot-pairs' },
      { idx: 1, code: '02', short: 'Lift / Delay', check: 'Lift observables ψ(x) for nonlinearity or stack q delays H.', slideId: 'koopman-operator' },
      { idx: 2, code: '03', short: 'SVD Rank r', check: 'Inspect σ decay and apply Gavish-Donoho threshold τ = ω(β) σmed.', slideId: 'svd-rank' },
      { idx: 3, code: '04', short: 'Regress A', check: 'Pick Exact DMD, DMDc, fbDMD/TLS for noise, or piDMD manifold.', slideId: 'reduced-operator' },
      { idx: 4, code: '05', short: 'Spectrum μ', check: 'Map μ to ω = ln(μ)/Δt and verify |μ| stability and conjugate pairing.', slideId: 'unit-circle-stability' },
      { idx: 5, code: '06', short: 'Amplitudes', check: 'Solve global Vandermonde b* or spDMD (γ) for sparse support.', slideId: 'optimal-amplitudes' },
      { idx: 6, code: '07', short: 'Validate', check: 'Audit held-out rollout error, energy drift, and transients (mrDMD).', slideId: 'pidmd-formulation' }
    ];

    const VARIANTS = {
      exact: {
        name: 'Exact DMD',
        formula: 'Ã = U* X\' V Σ⁻¹  (rank r)',
        check: 'Verify SVD rank r and unit-circle stability |μ|.',
        targetId: 'reduced-operator',
        slideLabel: 'Slide 08',
        stepIdx: 3,
        accent: 'cardinal'
      },
      edmd: {
        name: 'EDMD (Koopman)',
        formula: 'K = Ψ(X\') Ψ(X)⁺  (lifted dictionary)',
        check: 'Check dictionary closure error and max|μ| stability.',
        targetId: 'edmd-observables',
        slideLabel: 'Slide 19',
        stepIdx: 1,
        accent: 'teal'
      },
      hankel: {
        name: 'Hankel / HAVOK',
        formula: 'H = U Σ V*  (q time-delay rows)',
        check: 'Raise delay depth q until Hankel rank reveals hidden states.',
        targetId: 'hankel-standing',
        slideLabel: 'Slide 21',
        stepIdx: 1,
        accent: 'teal'
      },
      dmdc: {
        name: 'DMDc (Control)',
        formula: 'X\' = [A  B] [X; Υ]',
        check: 'Verify full rank of Ω = [X; Υ] and persistent input u.',
        targetId: 'dmdc-control',
        slideLabel: 'Slide 24',
        stepIdx: 3,
        accent: 'amber'
      },
      noise: {
        name: 'fbDMD / TLS-DMD',
        formula: 'Afb = (Afwd · Abwd⁻¹)^(1/2)',
        check: 'Compare forward vs backward |μ| to cancel inward bias.',
        targetId: 'fbdmd-debiasing',
        slideLabel: 'Slide 26',
        stepIdx: 3,
        accent: 'amber'
      },
      pidmd: {
        name: 'piDMD (Manifold)',
        formula: 'Api = argmin (A ∈ M) ||X\' − A X||F',
        check: 'Enforce orthogonal, symmetric, or circulant physics laws.',
        targetId: 'pidmd-formulation',
        slideLabel: 'Slide 30',
        stepIdx: 3,
        accent: 'blue'
      }
    };

    const state = {
      activeStep: 0,
      traits: {
        nonlinear: false,
        control: false,
        noise: false,
        scalar: false,
        physics: false
      },
      hitBoxes: [],
      hoverStep: -1
    };

    const traitGroup = document.createElement('div');
    traitGroup.className = 'lab-pill-group';
    dom.toolbar.appendChild(traitGroup);

    const traitSpecs = [
      { key: 'nonlinear', label: 'Nonlinear' },
      { key: 'control', label: 'Control U' },
      { key: 'noise', label: 'High Noise' },
      { key: 'scalar', label: 'Scalar Sensor' },
      { key: 'physics', label: 'Conservation Law' }
    ];

    traitSpecs.forEach(function (ts) {
      UI.createToggleButton(traitGroup, ts.label, false, function (active) {
        state.traits[ts.key] = active;
        const rec = getRecommendation();
        setStep(rec.primary.stepIdx, true);
      });
    });

    const jumpBtn = document.createElement('button');
    jumpBtn.type = 'button';
    jumpBtn.className = 'lab-pill is-active';
    jumpBtn.textContent = 'Jump to Slide →';
    jumpBtn.addEventListener('click', function () {
      const rec = getRecommendation();
      api.goToSlide(rec.primary.targetId);
    });
    dom.toolbar.appendChild(jumpBtn);

    function getRecommendation() {
      const t = state.traits;
      const matched = [];
      if (t.physics) matched.push(VARIANTS.pidmd);
      if (t.control) matched.push(VARIANTS.dmdc);
      if (t.noise) matched.push(VARIANTS.noise);
      if (t.scalar) matched.push(VARIANTS.hankel);
      if (t.nonlinear) matched.push(VARIANTS.edmd);

      const primary = matched.length > 0 ? matched[0] : VARIANTS.exact;
      const secondary = matched.slice(1).map(function (v) { return v.name.split(' ')[0]; });

      const affectedSteps = new Set();
      if (t.control) affectedSteps.add(0);
      if (t.nonlinear || t.scalar) affectedSteps.add(1);
      if (t.noise) affectedSteps.add(2);
      if (t.physics || t.control || t.noise || matched.length === 0) affectedSteps.add(3);
      if (t.physics) affectedSteps.add(6);

      return {
        primary: primary,
        secondary: secondary,
        affectedSteps: affectedSteps,
        hasTraits: matched.length > 0
      };
    }

    function updateReadouts() {
      const rec = getRecommendation();
      const step = STEPS[state.activeStep];
      const slideLbl = resolveSlideLabel(rec.primary.targetId);
      dom.readouts.step.val.textContent = step.code + ' · ' + step.short;
      dom.readouts.variant.val.textContent = rec.secondary.length > 0
        ? rec.primary.name + ' + ' + rec.secondary.join(' + ')
        : rec.primary.name;
      dom.readouts.target.val.textContent = slideLbl;
      jumpBtn.textContent = 'Open ' + slideLbl + ' →';
    }

    function setStep(idx, broadcast) {
      const clamped = UI.clamp(idx, 0, STEPS.length - 1);
      state.activeStep = clamped;
      updateReadouts();
      render();
      if (broadcast) {
        window.dispatchEvent(new CustomEvent('dmd:workflow-step', { detail: { step: clamped } }));
      }
    }

    window.addEventListener('dmd:workflow-step', function (ev) {
      if (!ev.detail || typeof ev.detail.step !== 'number') return;
      const next = UI.clamp(ev.detail.step, 0, STEPS.length - 1);
      if (next !== state.activeStep) {
        state.activeStep = next;
        updateReadouts();
        render();
      }
    });

    function truncateToWidth(ctx, text, maxW) {
      if (ctx.measureText(text).width <= maxW) return text;
      let s = text;
      while (s.length > 4 && ctx.measureText(s + '…').width > maxW) {
        s = s.slice(0, -1);
      }
      return s + '…';
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 350, { breakpoint: 480, minH: 420 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const rec = getRecommendation();
      const accentColor = pal[rec.primary.accent] || pal.blue;

      ctx.clearRect(0, 0, w, h);

      const pad = 8;
      const fullW = w - 2 * pad;
      const diagramH = Math.max(150, Math.floor((h - 2 * pad - 14) * 0.54));
      const cardY = pad + diagramH + 14;
      const cardH = Math.max(122, h - cardY - pad);

      // --- Top Section: 7-Step Flow Architecture (2 clean rows: 4 + 3) ---
      const gapX = Math.max(12, Math.min(20, fullW * 0.032));
      const gapY = Math.max(18, Math.min(26, diagramH * 0.15));
      const nodeH = Math.max(50, Math.min(62, (diagramH - gapY - 10) * 0.5));
      const nodeW = Math.max(66, (fullW - 3 * gapX) / 4);
      const row1Y = pad + 4;
      const row2Y = row1Y + nodeH + gapY;
      const row2StartX = pad + (fullW - (3 * nodeW + 2 * gapX)) * 0.5;

      const boxes = [];
      for (let i = 0; i < 4; i++) {
        boxes.push({
          idx: i,
          x: pad + i * (nodeW + gapX),
          y: row1Y,
          w: nodeW,
          h: nodeH
        });
      }
      for (let i = 0; i < 3; i++) {
        boxes.push({
          idx: 4 + i,
          x: row2StartX + i * (nodeW + gapX),
          y: row2Y,
          w: nodeW,
          h: nodeH
        });
      }
      state.hitBoxes = boxes;

      // Clean orthogonal connectors between consecutive steps
      const wireCol = UI.withAlpha(pal.axis, 0.72);
      for (let i = 0; i < 3; i++) {
        const a = boxes[i];
        const b = boxes[i + 1];
        UI.drawArrow(ctx, a.x + a.w + 2, a.y + a.h * 0.5, b.x - 2, b.y + b.h * 0.5, wireCol, 1.5, 6);
      }
      // Snake connector from Step 04 down to Step 05
      const b3 = boxes[3];
      const b4 = boxes[4];
      const midY = row1Y + nodeH + gapY * 0.5;
      ctx.save();
      ctx.strokeStyle = wireCol;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(b3.x + b3.w * 0.5, b3.y + b3.h + 1);
      ctx.lineTo(b3.x + b3.w * 0.5, midY);
      ctx.lineTo(b4.x + b4.w * 0.5, midY);
      ctx.stroke();
      ctx.restore();
      UI.drawArrow(ctx, b4.x + b4.w * 0.5, midY, b4.x + b4.w * 0.5, b4.y - 2, wireCol, 1.5, 6);

      for (let i = 4; i < 6; i++) {
        const a = boxes[i];
        const b = boxes[i + 1];
        UI.drawArrow(ctx, a.x + a.w + 2, a.y + a.h * 0.5, b.x - 2, b.y + b.h * 0.5, wireCol, 1.5, 6);
      }

      // Draw each step box (uniform hairline borders, zero left accent bars)
      ctx.save();
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        const step = STEPS[i];
        const isActive = i === state.activeStep;
        const isHover = i === state.hoverStep;
        const isAffected = rec.affectedSteps.has(i);

        UI.drawRoundRect(ctx, b.x, b.y, b.w, b.h, 2);
        if (isActive) {
          ctx.fillStyle = UI.withAlpha(accentColor, pal.theme === 'light' ? 0.14 : 0.22);
        } else if (isHover) {
          ctx.fillStyle = pal.surface2;
        } else {
          ctx.fillStyle = pal.surface;
        }
        ctx.fill();

        ctx.strokeStyle = isActive ? accentColor : (isHover ? pal.textMuted : pal.border);
        ctx.lineWidth = isActive ? 2.0 : 1.0;
        ctx.stroke();

        // Small trait-affected marker dot in top-right corner
        if (isAffected) {
          ctx.fillStyle = accentColor;
          ctx.beginPath();
          ctx.arc(b.x + b.w - 9, b.y + 9, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Step index (15px mono)
        ctx.font = UI.FONT_MONO_BOLD;
        ctx.fillStyle = isActive ? accentColor : pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(step.code, b.x + 8, b.y + 6);

        // Step short label (15px sans)
        ctx.font = isActive ? UI.FONT_SANS_BOLD : UI.FONT_SANS;
        ctx.fillStyle = pal.text;
        ctx.textBaseline = 'bottom';
        const labelTxt = truncateToWidth(ctx, step.short, b.w - 14);
        ctx.fillText(labelTxt, b.x + 8, b.y + b.h - 6);
      }
      ctx.restore();

      // --- Bottom Section: Clean Uniform-Bordered Diagnostic & Variant Plate ---
      ctx.save();
      UI.drawRoundRect(ctx, pad, cardY, fullW, cardH, 2);
      ctx.fillStyle = pal.surface;
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const cPadX = 16;
      const innerW = fullW - 2 * cPadX;
      const activeStepObj = STEPS[state.activeStep];

      // Row 1: Active Step Diagnostic
      ctx.font = UI.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Step ' + activeStepObj.code + ' · ' + activeStepObj.short, pad + cPadX, cardY + 10);

      ctx.font = UI.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.fillText(truncateToWidth(ctx, activeStepObj.check, innerW), pad + cPadX, cardY + 31);

      // Hairline divider
      const divY = cardY + Math.min(54, cardH * 0.44);
      UI.drawDivider(ctx, pad + cPadX, divY, pad + fullW - cPadX, divY, pal);

      // Row 2: Recommended Variant & Key Formula
      const recTitle = 'Variant: ' + rec.primary.name +
        (rec.secondary.length > 0 ? '  +  ' + rec.secondary.join(' + ') : '');
      ctx.font = UI.FONT_TITLE;
      ctx.fillStyle = accentColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(truncateToWidth(ctx, recTitle, innerW - 92), pad + cPadX, divY + 8);

      // Slide reference tag right-aligned
      ctx.font = UI.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.fillText(resolveSlideLabel(rec.primary.targetId), pad + fullW - cPadX, divY + 9);

      // Operator formula line (15px mono)
      ctx.font = UI.FONT_MONO_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText(truncateToWidth(ctx, rec.primary.formula, innerW), pad + cPadX, divY + 32);

      // Diagnostic tip if vertical space permits
      if (divY + 56 + 16 <= cardY + cardH - 6) {
        ctx.font = UI.FONT_SANS;
        ctx.fillStyle = pal.textMuted;
        ctx.fillText(truncateToWidth(ctx, rec.primary.check, innerW), pad + cPadX, divY + 55);
      }
      ctx.restore();
    }

    function hitTest(ev) {
      const rect = dom.canvas.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      for (let i = 0; i < state.hitBoxes.length; i++) {
        const b = state.hitBoxes[i];
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          return b.idx;
        }
      }
      return -1;
    }

    dom.canvas.addEventListener('click', function (ev) {
      const idx = hitTest(ev);
      if (idx >= 0) {
        setStep(idx, true);
      }
    });

    dom.canvas.addEventListener('pointermove', function (ev) {
      const idx = hitTest(ev);
      if (idx !== state.hoverStep) {
        state.hoverStep = idx;
        dom.canvas.style.cursor = idx >= 0 ? 'pointer' : 'default';
        render();
      }
    });

    dom.canvas.addEventListener('pointerleave', function () {
      if (state.hoverStep !== -1) {
        state.hoverStep = -1;
        render();
      }
    });

    updateReadouts();
    render();

    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });
})();
