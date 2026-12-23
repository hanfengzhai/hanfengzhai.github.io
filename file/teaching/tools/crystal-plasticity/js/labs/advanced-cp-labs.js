(function () {
  'use strict';

  const CPDECK = (window.CPDECK = window.CPDECK || {});
  const U = CPDECK.labUtils;
  if (!U) {
    console.error('CPDECK.labUtils must be loaded before advanced-cp-labs.js');
    return;
  }

  /* =========================================================================
   * Shared Local Drawing & Numerics Helpers (strict >= 15px font floor)
   * ========================================================================= */
  function addStatusBadge(toolbar, text) {
    const badge = document.createElement('span');
    badge.className = 'lab-badge-status';
    badge.textContent = text || '';
    toolbar.appendChild(badge);
    return badge;
  }

  function fitText(ctx, text, maxW) {
    const str = String(text || '');
    if (maxW <= 12) return '';
    if (ctx.measureText(str).width <= maxW) return str;
    const ell = '..';
    let lo = 0;
    let hi = str.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(str.slice(0, mid) + ell).width <= maxW) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    return lo > 0 ? str.slice(0, lo) + ell : str.slice(0, 1);
  }

  function drawLegendBox(ctx, items, anchorX, anchorY, pal, opts) {
    if (!items || !items.length) return;
    const o = opts || {};
    ctx.save();
    ctx.font = U.FONT_SANS;
    const swW = 18;
    const gap = 7;
    const padX = 9;
    const padY = 6;
    const rowH = 21;
    let maxLabelW = 0;
    for (let i = 0; i < items.length; i++) {
      const mw = ctx.measureText(items[i].label).width;
      if (mw > maxLabelW) maxLabelW = mw;
    }
    const boxW = Math.ceil(padX * 2 + swW + gap + maxLabelW);
    const boxH = padY * 2 + items.length * rowH;

    let rx = anchorX;
    if (o.align === 'right') rx = anchorX - boxW;
    else if (o.align === 'center') rx = anchorX - boxW * 0.5;

    let ry = anchorY;
    if (o.valign === 'bottom') ry = anchorY - boxH;
    else if (o.valign === 'middle') ry = anchorY - boxH * 0.5;

    if (o.clampTo) {
      const pad = typeof o.clampPad === 'number' ? o.clampPad : 6;
      const minX = o.clampTo.x + pad;
      const maxX = Math.max(minX, o.clampTo.x + o.clampTo.w - boxW - pad);
      const minY = o.clampTo.y + pad;
      const maxY = Math.max(minY, o.clampTo.y + o.clampTo.h - boxH - pad);
      rx = U.clamp(rx, minX, maxX);
      ry = U.clamp(ry, minY, maxY);
    }

    ctx.fillStyle = U.withAlpha(pal.surface, 0.93);
    ctx.fillRect(rx, ry, boxW, boxH);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(rx, ry, boxW, boxH);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const cy = ry + padY + rowH * (i + 0.5);
      const sx = rx + padX;
      ctx.save();
      if (it.marker === 'dot') {
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.arc(sx + swW * 0.5, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = it.color;
        ctx.lineWidth = it.lw || 2.4;
        if (it.dash) ctx.setLineDash(it.dash);
        ctx.beginPath();
        ctx.moveTo(sx, cy);
        ctx.lineTo(sx + swW, cy);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = pal.text;
      ctx.fillText(it.label, sx + swW + gap, cy + 0.5);
    }
    ctx.restore();
  }

  function mapX(val, box, xMin, xMax) {
    return box.x + ((val - xMin) / (xMax - xMin)) * box.w;
  }

  function mapY(val, box, yMin, yMax) {
    return box.y + box.h - ((val - yMin) / (yMax - yMin)) * box.h;
  }

  function pickOpenLegendCorner(ctx, items, screenCurves, box, preferred) {
    ctx.save();
    ctx.font = U.FONT_SANS;
    let maxLabelW = 0;
    for (let i = 0; i < items.length; i++) {
      const mw = ctx.measureText(items[i].label).width;
      if (mw > maxLabelW) maxLabelW = mw;
    }
    ctx.restore();
    const boxW = Math.ceil(18 + 18 + 7 + maxLabelW);
    const boxH = 12 + items.length * 21;
    const pad = 6;

    const corners = {
      br: { x: box.x + box.w - pad, y: box.y + box.h - pad, align: 'right', valign: 'bottom', rx: box.x + box.w - pad - boxW, ry: box.y + box.h - pad - boxH },
      tr: { x: box.x + box.w - pad, y: box.y + pad, align: 'right', valign: 'top', rx: box.x + box.w - pad - boxW, ry: box.y + pad },
      tl: { x: box.x + pad, y: box.y + pad, align: 'left', valign: 'top', rx: box.x + pad, ry: box.y + pad },
      bl: { x: box.x + pad, y: box.y + box.h - pad, align: 'left', valign: 'bottom', rx: box.x + pad, ry: box.y + box.h - pad - boxH }
    };
    const order = preferred || ['br', 'tl', 'tr', 'bl'];
    let bestKey = order[0];
    let bestHits = Infinity;

    for (let oi = 0; oi < order.length; oi++) {
      const key = order[oi];
      const c = corners[key];
      const x0 = c.rx - 4;
      const x1 = c.rx + boxW + 4;
      const y0 = c.ry - 4;
      const y1 = c.ry + boxH + 4;
      let hits = 0;
      for (let s = 0; s < screenCurves.length; s++) {
        const pts = screenCurves[s];
        for (let k = 0; k < pts.length; k++) {
          const px = pts[k][0];
          const py = pts[k][1];
          if (px >= x0 && px <= x1 && py >= y0 && py <= y1) hits++;
        }
      }
      if (hits < bestHits) {
        bestHits = hits;
        bestKey = key;
      }
    }
    return corners[bestKey];
  }

  /* =========================================================================
   * LAB 9: Deformation Twinning & Kalidindi TWIP/HCP Model ('twinning-twip-lab')
   * ========================================================================= */
  U.registerLab('twinning-twip-lab', function (mountEl, api) {
    const state = {
      mode: 'twip',
      sTwRatio: 1.35,
      eps: 0.22,
      dTw: 45
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'ftw', label: 'Twin Vol f_tw', value: '--' },
        { id: 'slip', label: 'Slip Share', value: '--' },
        { id: 'lam', label: 'Mean Path Λ_tw', value: '--' },
        { id: 'sig', label: 'Stress σ', value: '--' }
      ],
      sliders: [
        {
          id: 'sTwRatio',
          label: 'Twin s_tw/τ_0',
          min: 0.8,
          max: 2.6,
          step: 0.05,
          value: state.sTwRatio,
          format: function (v) { return U.fmt(v, 2) + 'x'; }
        },
        {
          id: 'eps',
          label: 'Strain ε',
          min: 0.01,
          max: 0.40,
          step: 0.005,
          value: state.eps,
          format: function (v) { return U.fmt(v * 100, 1) + '%'; }
        },
        {
          id: 'dTw',
          label: 'Twin d_tw',
          min: 20,
          max: 120,
          step: 2,
          value: state.dTw,
          format: function (v) { return Math.round(v) + ' nm'; }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'twip', label: 'FCC TWIP Steel' },
        { id: 'mg_t', label: 'HCP Mg (Tension)' },
        { id: 'mg_c', label: 'HCP Mg (Comp)' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
        draw();
      }
    );
    const statusBadge = addStatusBadge(dom.toolbar, 'Polar Twin Active');

    Object.keys(dom.sliders).forEach(function (key) {
      const s = dom.sliders[key];
      s.input.addEventListener('input', function () {
        const val = parseFloat(s.input.value);
        state[key] = val;
        s.valEl.textContent = s.spec.format(val);
        draw();
      });
    });

    function integrateTwinning(mode, sTwRatio, dTwNm) {
      const nSteps = 200;
      const epsMax = 0.40;
      const dEps = epsMax / nSteps;
      const D0 = 15000; // 15 um grain size in nm

      let cfg;
      if (mode === 'twip') {
        cfg = {
          tau0: 95,
          M0: 3.06,
          Mtw: 3.06,
          gammaTw: Math.SQRT1_2, // 1/sqrt(2) = 0.7071 for FCC {111}<112>
          mTw: 0.33,
          fMax: 0.36,
          polarSign: 1,
          alphaMuB: 6400, // MPa * nm (alpha=0.35, mu=72 GPa, b=0.254 nm)
          b: 0.254,
          k1: 0.032,
          k2: 5.4,
          cLam: 0.16,
          twRate: 2.35,
          rho0: 2.0e-6,
          reorientBoost: 0.0
        };
      } else if (mode === 'mg_t') {
        // HCP Mg c-axis tension: {10-12}<10-11> extension twin (gamma_tw = 0.129)
        cfg = {
          tau0: 26,
          M0: 2.55,
          Mtw: 4.55,
          gammaTw: 0.129,
          mTw: 0.499,
          fMax: 0.86,
          polarSign: 1,
          alphaMuB: 2600,
          b: 0.321,
          k1: 0.034,
          k2: 7.2,
          cLam: 0.065,
          twRate: 1.55,
          rho0: 1.5e-6,
          reorientBoost: 0.45
        };
      } else {
        // HCP Mg c-axis compression: extension twin polar-blocked, hard <c+a> slip
        cfg = {
          tau0: 74,
          M0: 3.15,
          Mtw: 3.15,
          gammaTw: 0.129,
          mTw: 0.499,
          fMax: 0.86,
          polarSign: -1,
          alphaMuB: 3200,
          b: 0.321,
          k1: 0.044,
          k2: 8.6,
          cLam: 0.0,
          twRate: 0.0,
          rho0: 2.0e-6,
          reorientBoost: 0.0
        };
      }

      const epsArr = new Array(nSteps + 1);
      const sigArr = new Array(nSteps + 1);
      const sigSlipArr = new Array(nSteps + 1);
      const fArr = new Array(nSteps + 1);
      const slipShareArr = new Array(nSteps + 1);
      const lamArr = new Array(nSteps + 1);

      let rho = cfg.rho0;
      let rhoSlip = cfg.rho0;
      let fTw = 0;
      let epsSlCum = 0;
      let epsTwCum = 0;

      for (let i = 0; i <= nSteps; i++) {
        const e = i * dEps;
        epsArr[i] = e;

        const mEff = cfg.M0 + (cfg.Mtw - cfg.M0) * Math.pow(fTw / Math.max(cfg.fMax, 0.01), 1.45) * (1 + cfg.reorientBoost * fTw);
        const tauSl = cfg.tau0 + cfg.alphaMuB * Math.sqrt(Math.max(rho, 1e-12));
        const sig = mEff * tauSl;

        const tauSlOnly = cfg.tau0 + cfg.alphaMuB * Math.sqrt(Math.max(rhoSlip, 1e-12));
        const sigSlip = cfg.M0 * tauSlOnly;

        sigArr[i] = sig;
        sigSlipArr[i] = sigSlip;
        fArr[i] = fTw;
        const totCum = epsSlCum + epsTwCum;
        slipShareArr[i] = totCum > 1e-8 ? epsSlCum / totCum : 1.0;
        lamArr[i] = fTw > 1e-4 ? dTwNm * (1 - fTw) / fTw : D0;

        if (i === nSteps) break;

        // Polar resolved twinning stress: Macaulay bracket <tau_tw>+
        const tauTw = cfg.polarSign * cfg.mTw * sig;
        const sTw = sTwRatio * cfg.tau0;
        let dF = 0;
        if (tauTw > sTw && fTw < cfg.fMax - 1e-5 && cfg.twRate > 0) {
          const u = tauTw / sTw - 1.0;
          const drive = Math.pow(u, 1.55) / (0.055 + Math.pow(u, 1.55));
          const avail = Math.pow(Math.max(0, 1 - fTw / cfg.fMax), 1.6);
          const rateF = (cfg.twRate / cfg.gammaTw) * avail * drive;
          dF = Math.min(rateF * dEps, cfg.fMax - fTw);
        }

        // Partition total strain increment into polar twinning shear + crystallographic slip
        let dEpsTw = cfg.mTw * cfg.gammaTw * dF;
        if (dEpsTw > 0.72 * dEps) {
          dEpsTw = 0.72 * dEps;
          dF = dEpsTw / (cfg.mTw * cfg.gammaTw);
        }
        const dEpsSl = Math.max(0, dEps - dEpsTw);

        fTw = U.clamp(fTw + dF, 0, cfg.fMax);
        epsSlCum += dEpsSl;
        epsTwCum += dEpsTw;

        // Dynamic Hall-Petch mean free path Lambda_tw = d_tw * (1 - f_tw) / f_tw
        const invLam = fTw > 1e-4 ? cfg.cLam * fTw / (dTwNm * Math.max(1 - fTw, 0.05)) : 0;
        const dGam = mEff * dEpsSl;
        const dRho = ((1 / D0 + invLam + cfg.k1 * Math.sqrt(rho)) / cfg.b - cfg.k2 * rho) * dGam;
        rho = Math.max(cfg.rho0 * 0.5, rho + dRho);

        // Matched slip-only baseline (zero twinning)
        const dGamS = cfg.M0 * dEps;
        const dRhoS = ((1 / D0 + cfg.k1 * Math.sqrt(rhoSlip)) / cfg.b - cfg.k2 * rhoSlip) * dGamS;
        rhoSlip = Math.max(cfg.rho0 * 0.5, rhoSlip + dRhoS);
      }

      // Compute hardening rate theta = d sigma / d eps (in GPa)
      const thetaArr = new Array(nSteps + 1);
      const thetaSlipArr = new Array(nSteps + 1);
      for (let i = 0; i <= nSteps; i++) {
        const i0 = Math.max(0, i - 1);
        const i1 = Math.min(nSteps, i + 1);
        const de = epsArr[i1] - epsArr[i0];
        thetaArr[i] = Math.max(0, (sigArr[i1] - sigArr[i0]) / de) / 1000;
        thetaSlipArr[i] = Math.max(0, (sigSlipArr[i1] - sigSlipArr[i0]) / de) / 1000;
      }

      // Light 3-point binomial smoothing on interior points to eliminate finite-step ripple
      const thSmooth = thetaArr.slice();
      for (let i = 1; i < nSteps; i++) {
        thSmooth[i] = 0.25 * thetaArr[i - 1] + 0.5 * thetaArr[i] + 0.25 * thetaArr[i + 1];
      }

      return {
        epsArr: epsArr,
        sigArr: sigArr,
        sigSlipArr: sigSlipArr,
        thetaArr: thSmooth,
        thetaSlipArr: thetaSlipArr,
        fArr: fArr,
        slipShareArr: slipShareArr,
        lamArr: lamArr,
        cfg: cfg,
        D0: D0
      };
    }

    function drawGrainPanel(ctx, box, pal, curF, dTwNm, mode) {
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x, box.y, box.w, box.h);

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Crystal Grain', box.x + 10, box.y + 8);

      const cx = box.x + box.w * 0.5;
      const cy = box.y + box.h * 0.51;
      const rad = Math.min(box.w * 0.29, (box.h - 96) * 0.39);
      const isHcp = mode !== 'twip';
      const nSides = isHcp ? 6 : 8;
      const rotOff = isHcp ? Math.PI / 6 : Math.PI / 8;

      function traceGrainPath() {
        ctx.beginPath();
        for (let k = 0; k < nSides; k++) {
          const ang = rotOff + (k * Math.PI * 2) / nSides;
          const gx = cx + rad * Math.cos(ang);
          const gy = cy + rad * Math.sin(ang);
          if (k === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.closePath();
      }

      // Parent matrix fill
      traceGrainPath();
      ctx.fillStyle = U.withAlpha(pal.blue, 0.14);
      ctx.fill();

      // Clipped parallel twin lamellae matching exact volume fraction f_tw
      if (curF > 0.002) {
        ctx.save();
        traceGrainPath();
        ctx.clip();
        const tilt = isHcp ? -0.74 : -0.66;
        ctx.translate(cx, cy);
        ctx.rotate(tilt);

        // Number of lamellae scales inversely with d_tw and increases with f_tw
        const nBands = Math.max(2, Math.min(18, Math.round((420 / dTwNm) * (0.45 + 0.9 * curF))));
        const span = rad * 2.15;
        const pitch = span / nBands;
        const bandW = Math.max(1.5, pitch * U.clamp(curF, 0, 0.94));

        ctx.fillStyle = U.withAlpha(pal.cardinal, 0.72);
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 0.8;
        for (let b = 0; b < nBands; b++) {
          const y0 = -span * 0.5 + b * pitch + (pitch - bandW) * 0.5;
          ctx.fillRect(-rad * 1.4, y0, rad * 2.8, bandW);
          ctx.strokeRect(-rad * 1.4, y0, rad * 2.8, bandW);
        }

        // Polar shear vector along twin habit plane
        U.drawArrow(ctx, -rad * 0.55, 0, rad * 0.55, 0, pal.amber, 2.4, 9);
        ctx.restore();
      }

      // Crisp grain boundary outline
      traceGrainPath();
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Loading axis arrows (tension outward vs compression inward)
      const topY = cy - rad - 6;
      const botY = cy + rad + 6;
      const arrowLen = Math.min(18, Math.max(12, box.h * 0.065));
      if (mode === 'mg_c') {
        U.drawArrow(ctx, cx, topY - arrowLen, cx, topY, pal.teal, 2.2, 7);
        U.drawArrow(ctx, cx, botY + arrowLen, cx, botY, pal.teal, 2.2, 7);
      } else {
        U.drawArrow(ctx, cx, topY, cx, topY - arrowLen, pal.cardinal, 2.2, 7);
        U.drawArrow(ctx, cx, botY, cx, botY + arrowLen, pal.cardinal, 2.2, 7);
      }

      // Bottom pill inside grain panel
      const badgeText = mode === 'mg_c'
        ? 'Polar Blocked (τ < 0)'
        : (curF > 0.002 ? 'Twin f = ' + U.fmt(curF * 100, 1) + '%' : 'Slip Only (τ < s)');
      U.drawLabelPill(ctx, badgeText, cx, box.y + box.h - 17, pal, {
        color: mode === 'mg_c' ? pal.teal : (curF > 0.002 ? pal.cardinal : pal.textMuted),
        clampTo: box,
        clampPad: 5
      });

      ctx.restore();
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 320, { breakpoint: 540, minH: 520 });
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      U.clearCanvas(ctx, w, h, pal);

      const sim = integrateTwinning(state.mode, state.sTwRatio, state.dTw);
      const idx = U.clamp(Math.round((state.eps / 0.40) * (sim.epsArr.length - 1)), 0, sim.epsArr.length - 1);
      const curF = sim.fArr[idx];
      const curSlip = sim.slipShareArr[idx];
      const curLam = sim.lamArr[idx];
      const curSig = sim.sigArr[idx];

      // Update readouts & toolbar badge
      dom.readouts.ftw.val.textContent = U.fmt(curF * 100, 1) + '%';
      dom.readouts.slip.val.textContent = U.fmt(curSlip * 100, 1) + '%';
      dom.readouts.lam.val.textContent = curF > 1e-4
        ? (curLam >= 1000 ? U.fmt(curLam / 1000, 2) + ' μm' : Math.round(curLam) + ' nm')
        : '15.0 μm (D0)';
      dom.readouts.sig.val.textContent = Math.round(curSig) + ' MPa';

      if (state.mode === 'mg_c') {
        statusBadge.textContent = 'Polar Suppressed';
      } else if (curF > 0.005) {
        statusBadge.textContent = 'Twinning Active';
      } else {
        statusBadge.textContent = 'Stage A: Slip Only';
      }

      // Responsive layout: side-by-side when w >= 540, stacked when w < 540
      const dual = w >= 540;
      let grainBox, plotBox;
      if (dual) {
        const leftW = Math.round(U.clamp(w * 0.35, 185, 245));
        grainBox = { x: 10, y: 12, w: leftW - 14, h: h - 24 };
        plotBox = {
          x: leftW + 58,
          y: 36,
          w: Math.max(150, w - (leftW + 58) - 56),
          h: Math.max(130, h - 86)
        };
      } else {
        const topH = Math.round(h * 0.42);
        grainBox = { x: 12, y: 10, w: w - 24, h: topH - 16 };
        plotBox = {
          x: 60,
          y: topH + 34,
          w: Math.max(150, w - 116),
          h: Math.max(130, h - topH - 84)
        };
      }

      drawGrainPanel(ctx, grainBox, pal, curF, state.dTw, state.mode);

      // Compute clean plot bounds
      let sigMax = 0;
      let thMax = 0;
      for (let i = 0; i < sim.sigArr.length; i++) {
        if (sim.sigArr[i] > sigMax) sigMax = sim.sigArr[i];
        if (sim.sigSlipArr[i] > sigMax) sigMax = sim.sigSlipArr[i];
        if (sim.thetaArr[i] > thMax) thMax = sim.thetaArr[i];
        if (sim.thetaSlipArr[i] > thMax) thMax = sim.thetaSlipArr[i];
      }
      const ySigMax = Math.max(400, Math.ceil((sigMax * 1.18) / 200) * 200);
      const yThMax = Math.max(2.0, Math.ceil((thMax * 1.22) / 1.0) * 1.0);

      const xTicks = plotBox.w < 230 ? 4 : 4;
      const yTicks = plotBox.h < 170 ? 3 : 4;

      U.drawPlotAxes(ctx, plotBox, pal, {
        xMin: 0,
        xMax: 40,
        yMin: 0,
        yMax: ySigMax,
        xTicks: xTicks,
        yTicks: yTicks,
        xDigits: 0,
        yDigits: 0,
        title: 'σ (MPa)',
        xLabel: 'Strain ε (%)',
        yLabel: ''
      });

      // Right axis ticks & header for hardening rate theta (GPa)
      ctx.save();
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('θ (GPa)', plotBox.x + plotBox.w, plotBox.y - 8);

      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let j = 0; j <= yTicks; j++) {
        const val = U.lerp(0, yThMax, j / yTicks);
        const ty = plotBox.y + plotBox.h - (plotBox.h * j) / yTicks;
        ctx.fillText(U.fmt(val, 1), plotBox.x + plotBox.w + 8, ty);
      }
      ctx.restore();

      // Build curve point arrays
      const sigPts = [];
      const thPts = [];
      const thSlipPts = [];
      for (let i = 0; i < sim.epsArr.length; i++) {
        const ex = sim.epsArr[i] * 100;
        sigPts.push([ex, sim.sigArr[i]]);
        thPts.push([ex, sim.thetaArr[i]]);
        thSlipPts.push([ex, sim.thetaSlipArr[i]]);
      }

      // Draw slip-only hardening baseline, coupled theta, and stress sigma
      U.drawPolyline(ctx, thSlipPts, plotBox, 0, 40, 0, yThMax, pal.textMuted, 1.8, [5, 5]);
      U.drawPolyline(ctx, thPts, plotBox, 0, 40, 0, yThMax, pal.teal, 2.4);
      U.drawPolyline(ctx, sigPts, plotBox, 0, 40, 0, ySigMax, pal.cardinal, 2.6);

      // Vertical marker at current slider strain
      const curX = mapX(state.eps * 100, plotBox, 0, 40);
      U.drawDashed(ctx, curX, plotBox.y, curX, plotBox.y + plotBox.h, pal.amber, [4, 4], 1.5);

      const sigY = mapY(curSig, plotBox, 0, ySigMax);
      const thY = mapY(sim.thetaArr[idx], plotBox, 0, yThMax);

      ctx.save();
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(curX, sigY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(curX, thY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Dynamically place legend in the open corner with minimal curve overlap
      const twLegendItems = [
        { label: 'σ (MPa)', color: pal.cardinal, lw: 2.6 },
        { label: 'θ twin+slip', color: pal.teal, lw: 2.4 },
        { label: 'θ slip-only', color: pal.textMuted, lw: 1.8, dash: [5, 5] }
      ];
      const screenCurvesTw = [
        sigPts.map(function (p) { return [mapX(p[0], plotBox, 0, 40), mapY(p[1], plotBox, 0, ySigMax)]; }),
        thPts.map(function (p) { return [mapX(p[0], plotBox, 0, 40), mapY(p[1], plotBox, 0, yThMax)]; }),
        thSlipPts.map(function (p) { return [mapX(p[0], plotBox, 0, 40), mapY(p[1], plotBox, 0, yThMax)]; })
      ];
      const twCorner = pickOpenLegendCorner(ctx, twLegendItems, screenCurvesTw, plotBox, ['br', 'tl', 'tr', 'bl']);
      drawLegendBox(ctx, twLegendItems, twCorner.x, twCorner.y, pal, {
        align: twCorner.align,
        valign: twCorner.valign,
        clampTo: plotBox
      });
    }

    draw();
    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 10: Cyclic CP & Armstrong-Frederick Backstress ('cyclic-backstress-lab')
   * ========================================================================= */
  U.registerLab('cyclic-backstress-lab', function (mountEl, api) {
    const state = {
      mode: 'af',
      cMod: 950,
      dRec: 10,
      amp: 1.6
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'smax', label: 'Peak σ_max', value: '--' },
        { id: 'chi', label: 'Backstress χ', value: '--' },
        { id: 'bausch', label: 'Bauschinger |σ_r|/σ_f', value: '--' },
        { id: 'area', label: 'Loop Area', value: '--' }
      ],
      sliders: [
        {
          id: 'cMod',
          label: 'Kinematic c',
          min: 0,
          max: 1800,
          step: 50,
          value: state.cMod,
          format: function (v) { return Math.round(v) + ' MPa'; }
        },
        {
          id: 'dRec',
          label: 'Recovery d',
          min: 2,
          max: 30,
          step: 1,
          value: state.dRec,
          format: function (v) { return U.fmt(v, 0); }
        },
        {
          id: 'amp',
          label: 'Amplitude Δε',
          min: 0.5,
          max: 3.0,
          step: 0.1,
          value: state.amp,
          format: function (v) { return U.fmt(v, 1) + '%'; }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'af', label: 'Iso + Kin (AF)' },
        { id: 'iso', label: 'Isotropic Only' },
        { id: 'ratchet', label: 'Stress Ratchet' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
        draw();
      }
    );
    const statusBadge = addStatusBadge(dom.toolbar, 'Bauschinger Shift');

    Object.keys(dom.sliders).forEach(function (key) {
      const s = dom.sliders[key];
      s.input.addEventListener('input', function () {
        const val = parseFloat(s.input.value);
        state[key] = val;
        s.valEl.textContent = s.spec.format(val);
        draw();
      });
    });

    function runStrainControlledCycles(cEff, dRec, epsAmpPct) {
      const E = 75000; // MPa
      const M = 3.0;
      const g0 = 60; // MPa -> initial uniaxial yield 180 MPa
      const gInf = 84;
      const h0 = 180;
      const epsA = epsAmpPct / 100;

      // 3 full symmetric cycles: 0 -> +epsA -> -epsA -> +epsA -> -epsA -> +epsA -> -epsA -> +epsA
      const segTargets = [epsA, -epsA, epsA, -epsA, epsA, -epsA, epsA];
      const segSteps = [120, 220, 220, 220, 220, 220, 220];

      let eps = 0;
      let gamma = 0;
      let chi = 0;
      let g = g0;
      const pts = [{ eps: 0, sig: 0, chi: 0, cycle: 0, seg: 0 }];

      let sigF = 0;
      let epsF = epsA;
      let sigR = null;
      let epsR = null;
      let chiAtPeak = 0;

      for (let seg = 0; seg < segTargets.length; seg++) {
        const startE = eps;
        const endE = segTargets[seg];
        const steps = segSteps[seg];
        const dE = (endE - startE) / steps;

        for (let k = 1; k <= steps; k++) {
          eps = startE + dE * k;
          const tauTr = (E / M) * (eps - gamma / M);
          const diff = tauTr - chi;
          let dGam = 0;

          if (Math.abs(diff) > g) {
            const sgn = diff >= 0 ? 1 : -1;
            // Implicit backward Euler return mapping via safeguarded bisection
            const em2 = E / (M * M);
            const residual = function (dl) {
              const tauN = tauTr - sgn * em2 * dl;
              const chiN = (chi + sgn * cEff * dl) / (1 + dRec * dl);
              const gN = (g + h0 * dl) / (1 + (h0 / gInf) * dl);
              return sgn * (tauN - chiN) - gN;
            };
            let lo = 0;
            let hi = Math.max(1e-6, Math.abs(diff) / em2);
            while (residual(hi) > 0 && hi < 5.0) hi *= 2;
            for (let it = 0; it < 26; it++) {
              const mid = 0.5 * (lo + hi);
              if (residual(mid) > 0) lo = mid;
              else hi = mid;
            }
            const dl = 0.5 * (lo + hi);
            dGam = sgn * dl;
            gamma += dGam;
            chi = (chi + sgn * cEff * dl) / (1 + dRec * dl);
            g = (g + h0 * dl) / (1 + (h0 / gInf) * dl);

            if (seg === 1 && sigR === null) {
              sigR = E * (eps - gamma / M);
              epsR = eps;
            }
          }

          const sig = E * (eps - gamma / M);
          const cycIdx = seg === 0 ? 0 : Math.floor((seg + 1) / 2);
          pts.push({ eps: eps, sig: sig, chi: chi, cycle: cycIdx, seg: seg });

          if (seg === 0 && k === steps) {
            sigF = sig;
            epsF = eps;
            chiAtPeak = chi;
          }
        }
      }

      // Compute exact Cycle 3 loop area (segments 5 & 6) in MJ/m^3
      let loopArea = 0;
      let sigMaxC3 = 0;
      let chiPeakC3 = 0;
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        if (p1.seg >= 5) {
          loopArea += 0.5 * (p0.sig + p1.sig) * (p1.eps - p0.eps);
          if (p1.sig > sigMaxC3) sigMaxC3 = p1.sig;
          if (Math.abs(p1.chi) > chiPeakC3) chiPeakC3 = Math.abs(p1.chi);
        }
      }
      loopArea = Math.abs(loopArea);

      return {
        pts: pts,
        sigMax: sigMaxC3,
        chiPeak: chiPeakC3,
        sigF: sigF,
        epsF: epsF,
        sigR: sigR !== null ? sigR : -sigF,
        epsR: epsR !== null ? epsR : -epsA,
        chiAtPeak: chiAtPeak,
        loopArea: loopArea,
        ratchetDrift: 0
      };
    }

    function runStressRatchetCycles(cEff, dRec, ampSlider) {
      const E = 75000;
      const M = 3.0;
      const g0 = 58;
      const gInf = 74;
      const h0 = 90;
      const hLin = 55; // small residual slip modulus to guarantee finite strain for all c, d

      const satKin = cEff > 1 ? cEff / (dRec + 1.5) : 0;
      const sigCap = M * (gInf + satKin);
      const sigMean = 46;
      const desiredAmp = 185 + 24 * (ampSlider - 0.5);
      const sigMaxT = Math.min(sigMean + desiredAmp, Math.max(M * g0 + 38, 0.86 * sigCap));
      const sigMinT = Math.max(sigMean - desiredAmp, -(sigMaxT - 1.65 * sigMean));

      // 3 full stress cycles: 0 -> max -> min -> max -> min -> max -> min -> max
      const targets = [sigMaxT, sigMinT, sigMaxT, sigMinT, sigMaxT, sigMinT, sigMaxT];
      const segSteps = [110, 200, 200, 200, 200, 200, 200];

      let sig = 0;
      let gamma = 0;
      let chi = 0;
      let g = g0;
      const pts = [{ eps: 0, sig: 0, chi: 0, cycle: 0, seg: 0 }];
      const peakEps = [];

      let sigF = sigMaxT;
      let epsF = 0;
      let sigR = null;
      let epsR = null;

      for (let seg = 0; seg < targets.length; seg++) {
        const s0 = sig;
        const s1 = targets[seg];
        const steps = segSteps[seg];
        const dS = (s1 - s0) / steps;

        for (let k = 1; k <= steps; k++) {
          sig = s0 + dS * k;
          const tau = sig / M;
          const diff = tau - chi;
          if (Math.abs(diff) > g) {
            const sgn = diff >= 0 ? 1 : -1;
            const res = function (dl) {
              const chiN = (chi + sgn * cEff * dl) / (1 + dRec * dl);
              const gN = (g + h0 * dl) / (1 + (h0 / gInf) * dl) + hLin * dl;
              return sgn * (tau - chiN) - gN;
            };
            let lo = 0;
            let hi = 0.01;
            while (res(hi) > 0 && hi < 2.0) hi *= 2;
            for (let it = 0; it < 26; it++) {
              const mid = 0.5 * (lo + hi);
              if (res(mid) > 0) lo = mid;
              else hi = mid;
            }
            const dl = 0.5 * (lo + hi);
            gamma += sgn * dl;
            chi = (chi + sgn * cEff * dl) / (1 + dRec * dl);
            g = (g + h0 * dl) / (1 + (h0 / gInf) * dl) + 0.15 * hLin * dl;

            if (seg === 1 && sigR === null) {
              sigR = sig;
              epsR = sig / E + gamma / M;
            }
          }
          const eps = sig / E + gamma / M;
          const cycIdx = seg === 0 ? 0 : Math.floor((seg + 1) / 2);
          pts.push({ eps: eps, sig: sig, chi: chi, cycle: cycIdx, seg: seg });

          if (k === steps && seg % 2 === 0) {
            peakEps.push(eps);
            if (seg === 0) epsF = eps;
          }
        }
      }

      let loopArea = 0;
      let chiPeakC3 = 0;
      for (let i = 1; i < pts.length; i++) {
        if (pts[i].seg >= 5) {
          loopArea += 0.5 * (pts[i - 1].sig + pts[i].sig) * (pts[i].eps - pts[i - 1].eps);
          if (Math.abs(pts[i].chi) > chiPeakC3) chiPeakC3 = Math.abs(pts[i].chi);
        }
      }

      return {
        pts: pts,
        sigMax: sigMaxT,
        chiPeak: chiPeakC3,
        sigF: sigF,
        epsF: epsF,
        sigR: sigR !== null ? sigR : sigMinT,
        epsR: epsR !== null ? epsR : 0,
        chiAtPeak: chiPeakC3,
        loopArea: Math.abs(loopArea),
        peakEps: peakEps,
        ratchetDrift: peakEps.length >= 2 ? (peakEps[peakEps.length - 1] - peakEps[0]) : 0
      };
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 320);
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      U.clearCanvas(ctx, w, h, pal);

      const isRatchet = state.mode === 'ratchet';
      const cEff = state.mode === 'iso' ? 0 : state.cMod;
      const sim = isRatchet
        ? runStressRatchetCycles(cEff, state.dRec, state.amp)
        : runStrainControlledCycles(cEff, state.dRec, state.amp);

      const refIso = !isRatchet && state.mode === 'af' && cEff > 0
        ? runStrainControlledCycles(0, state.dRec, state.amp)
        : null;

      // Readouts
      dom.readouts.smax.val.textContent = Math.round(sim.sigMax) + ' MPa';
      dom.readouts.chi.val.textContent = U.fmt(sim.chiPeak, 1) + ' MPa';
      const bRatio = sim.sigF > 1e-3 ? Math.abs(sim.sigR) / sim.sigF : 1.0;
      dom.readouts.bausch.val.textContent = sim.sigR > 0
        ? '-' + U.fmt(bRatio, 2) + ' (early)'
        : U.fmt(bRatio, 2);
      dom.readouts.area.val.textContent = U.fmt(sim.loopArea, 2) + ' MJ/m³';

      if (isRatchet) {
        statusBadge.textContent = 'Ratchet +' + U.fmt(sim.ratchetDrift * 100, 2) + '%';
      } else if (state.mode === 'iso') {
        statusBadge.textContent = 'Symmetric Yield';
      } else {
        statusBadge.textContent = 'Bauschinger 2χ = ' + Math.round(2 * sim.chiPeak) + ' MPa';
      }

      // Compute clean symmetric or ratcheting bounds
      let eMin = 0, eMax = 0, sMin = 0, sMax = 0;
      const allSets = refIso ? [sim.pts, refIso.pts] : [sim.pts];
      allSets.forEach(function (arr) {
        for (let i = 0; i < arr.length; i++) {
          const ep = arr[i].eps * 100;
          const sg = arr[i].sig;
          if (ep < eMin) eMin = ep;
          if (ep > eMax) eMax = ep;
          if (sg < sMin) sMin = sg;
          if (sg > sMax) sMax = sg;
        }
      });

      let xMin, xMax, yMin, yMax;
      if (isRatchet) {
        const spanE = Math.max(1.2, eMax - eMin);
        xMin = Math.floor((eMin - 0.12 * spanE) * 2) / 2;
        xMax = Math.ceil((eMax + 0.14 * spanE) * 2) / 2;
        const absS = Math.max(260, Math.ceil(Math.max(Math.abs(sMin), Math.abs(sMax)) * 1.18 / 50) * 50);
        yMin = -absS;
        yMax = absS;
      } else {
        const absE = Math.max(0.8, Math.ceil(Math.max(Math.abs(eMin), Math.abs(eMax)) * 1.18 * 2) / 2);
        const absS = Math.max(280, Math.ceil(Math.max(Math.abs(sMin), Math.abs(sMax)) * 1.16 / 100) * 100);
        xMin = -absE;
        xMax = absE;
        yMin = -absS;
        yMax = absS;
      }

      const box = {
        x: 68,
        y: 36,
        w: Math.max(180, w - 94),
        h: Math.max(150, h - 86)
      };

      U.drawPlotAxes(ctx, box, pal, {
        xMin: xMin,
        xMax: xMax,
        yMin: yMin,
        yMax: yMax,
        xTicks: box.w < 300 ? 4 : 6,
        yTicks: 4,
        xDigits: 1,
        yDigits: 0,
        title: isRatchet ? 'Cyclic Stress Ratcheting (3 Cycles)' : '3-Cycle Hysteresis Loop',
        xLabel: 'Axial Strain ε (%)',
        yLabel: 'σ (MPa)'
      });

      // Zero axes crosshairs
      if (xMin < 0 && xMax > 0) {
        U.drawDashed(ctx, mapX(0, box, xMin, xMax), box.y, mapX(0, box, xMin, xMax), box.y + box.h, pal.axis, [3, 4], 1.0);
      }
      if (yMin < 0 && yMax > 0) {
        U.drawDashed(ctx, box.x, mapY(0, box, yMin, yMax), box.x + box.w, mapY(0, box, yMin, yMax), pal.axis, [3, 4], 1.0);
      }

      // Shaded Cycle 3 loop area in strain-controlled modes
      if (!isRatchet) {
        const c3Pts = sim.pts.filter(function (p) { return p.seg >= 5; });
        if (c3Pts.length > 4) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(box.x, box.y, box.w, box.h);
          ctx.clip();
          ctx.fillStyle = U.withAlpha(state.mode === 'iso' ? pal.blue : pal.cardinal, 0.10);
          ctx.beginPath();
          for (let i = 0; i < c3Pts.length; i++) {
            const px = mapX(c3Pts[i].eps * 100, box, xMin, xMax);
            const py = mapY(c3Pts[i].sig, box, yMin, yMax);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Ghosted Isotropic reference loop in AF mode
      if (refIso) {
        const isoLine = refIso.pts.filter(function (p) { return p.seg >= 5; }).map(function (p) {
          return [p.eps * 100, p.sig];
        });
        U.drawPolyline(ctx, isoLine, box, xMin, xMax, yMin, yMax, pal.textMuted, 1.8, [6, 5]);
      }

      // Draw cycles 1, 2, 3 with progressive accent contrast
      const segGroups = [
        { minS: 0, maxS: 2, color: U.withAlpha(pal.blue, 0.80), lw: 1.9 },
        { minS: 3, maxS: 4, color: U.withAlpha(pal.teal, 0.88), lw: 2.1 },
        { minS: 5, maxS: 6, color: state.mode === 'iso' ? pal.blue : pal.cardinal, lw: 2.8 }
      ];
      segGroups.forEach(function (grp) {
        const line = [];
        for (let i = 0; i < sim.pts.length; i++) {
          const p = sim.pts[i];
          if (p.seg >= grp.minS && p.seg <= grp.maxS) {
            line.push([p.eps * 100, p.sig]);
          }
        }
        U.drawPolyline(ctx, line, box, xMin, xMax, yMin, yMax, grp.color, grp.lw);
      });

      // Highlight forward yield peak sigma_f & reverse yield onset sigma_r
      const fx = mapX(sim.epsF * 100, box, xMin, xMax);
      const fy = mapY(sim.sigF, box, yMin, yMax);
      const rx = mapX(sim.epsR * 100, box, xMin, xMax);
      const ry = mapY(sim.sigR, box, yMin, yMax);

      ctx.save();
      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(fx, fy, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(rx, ry, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (isRatchet && sim.peakEps && sim.peakEps.length >= 2) {
        const x1 = mapX(sim.peakEps[0] * 100, box, xMin, xMax);
        const x2 = mapX(sim.peakEps[sim.peakEps.length - 1] * 100, box, xMin, xMax);
        const yTop = mapY(sim.sigMax, box, yMin, yMax) - 12;
        if (Math.abs(x2 - x1) > 12) {
          U.drawArrow(ctx, x1, yTop, x2, yTop, pal.amber, 2.2, 8);
          U.drawLabelPill(ctx, 'Ratchet Drift', 0.5 * (x1 + x2), yTop - 16, pal, {
            color: pal.amber,
            clampTo: box,
            clampPad: 6
          });
        }
      } else {
        // Show Bauschinger shift arrow between symmetric -sigma_f and actual reverse yield sigma_r
        if (state.mode === 'af' && cEff > 0 && sim.sigR > -sim.sigF + 25) {
          const ySym = mapY(-sim.sigF, box, yMin, yMax);
          const bxArrow = U.clamp(rx - 14, box.x + 16, box.x + box.w - 16);
          U.drawDashed(ctx, bxArrow - 12, ySym, rx + 8, ySym, pal.textMuted, [4, 4], 1.2);
          if (Math.abs(ySym - ry) > 14) {
            U.drawArrow(ctx, bxArrow, ySym, bxArrow, ry, pal.amber, 2.0, 7);
          }
        }
        U.drawLabelPill(ctx, 'σf', fx - 24, fy - 14, pal, {
          color: pal.amber,
          clampTo: box
        });
        U.drawLabelPill(ctx, 'σr (rev)', rx - 14, ry + 14, pal, {
          color: pal.teal,
          align: 'right',
          clampTo: box
        });
      }

      const legendItems = isRatchet
        ? [
            { label: 'Cycle 1', color: pal.blue, lw: 2.0 },
            { label: 'Cycle 2', color: pal.teal, lw: 2.2 },
            { label: 'Cycle 3', color: pal.cardinal, lw: 2.8 }
          ]
        : (refIso
            ? [
                { label: 'AF Cycle 3', color: pal.cardinal, lw: 2.8 },
                { label: 'AF Cycles 1-2', color: pal.teal, lw: 2.0 },
                { label: 'Iso Only', color: pal.textMuted, lw: 1.8, dash: [6, 5] }
              ]
            : [
                { label: 'Iso Cycle 3', color: pal.blue, lw: 2.8 },
                { label: 'Cycles 1-2', color: pal.teal, lw: 2.0 }
              ]);

      drawLegendBox(ctx, legendItems, box.x + 8, box.y + 8, pal, {
        align: 'left',
        valign: 'top',
        clampTo: box
      });
    }

    draw();
    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 11: Strain-Gradient CP & Nye Dislocation Tensor ('gnd-nye-lab')
   * ========================================================================= */
  U.registerLab('gnd-nye-lab', function (mountEl, api) {
    const state = {
      mode: 'hard',
      hOverL: 3.2,
      tauRatio: 1.85
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'meanGam', label: 'Mean γ', value: '--' },
        { id: 'peakRho', label: 'Peak ρ_G', value: '--' },
        { id: 'boost', label: 'Size Boost', value: '--' }
      ],
      sliders: [
        {
          id: 'hOverL',
          label: 'Thickness H/ℓ',
          min: 0.8,
          max: 12.0,
          step: 0.2,
          value: state.hOverL,
          format: function (v) { return U.fmt(v, 1); }
        },
        {
          id: 'tauRatio',
          label: 'Shear τ/τ_0',
          min: 1.1,
          max: 3.0,
          step: 0.05,
          value: state.tauRatio,
          format: function (v) { return U.fmt(v, 2); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'hard', label: 'Micro-Hard (GB)' },
        { id: 'free', label: 'Micro-Free' },
        { id: 'size', label: 'Size Curve' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
        draw();
      }
    );
    const statusBadge = addStatusBadge(dom.toolbar, 'Newton 10^-11');

    Object.keys(dom.sliders).forEach(function (key) {
      const s = dom.sliders[key];
      s.input.addEventListener('input', function () {
        const val = parseFloat(s.input.value);
        state[key] = val;
        s.valEl.textContent = s.spec.format(val);
        draw();
      });
    });

    // Exact 40-node tridiagonal finite-difference Newton-Raphson BVP solver:
    // -(kappaG / lambda^2) * gamma''(yhat) + tau_loc(gamma)/tau0 = tauApp/tau0
    const BVP_N = 40;
    const KAPPA_G = 12.0;
    const H_SLIP = 12.0;
    const GAM_E = 0.0015;
    const ELL_M = 2.0e-6; // 2.0 um intrinsic length
    const BURGERS_M = 2.56e-10; // 0.256 nm Burgers vector

    function tauLocNorm(g) {
      const t = Math.tanh(g / GAM_E);
      return t * (1 + (H_SLIP * g) / (1 + 2.5 * g));
    }

    function dTauLocNorm(g) {
      const x = g / GAM_E;
      const t = Math.tanh(x);
      const sech2 = 1 - t * t;
      const poly = 1 + (H_SLIP * g) / (1 + 2.5 * g);
      const dPoly = H_SLIP / ((1 + 2.5 * g) * (1 + 2.5 * g));
      return (sech2 / GAM_E) * poly + t * dPoly;
    }

    function solveTridiagonal(a, b, c, d) {
      const n = d.length;
      const cp = new Float64Array(n);
      const dp = new Float64Array(n);
      cp[0] = c[0] / b[0];
      dp[0] = d[0] / b[0];
      for (let i = 1; i < n; i++) {
        const denom = b[i] - a[i] * cp[i - 1];
        cp[i] = i < n - 1 ? c[i] / denom : 0;
        dp[i] = (d[i] - a[i] * dp[i - 1]) / denom;
      }
      const x = new Float64Array(n);
      x[n - 1] = dp[n - 1];
      for (let i = n - 2; i >= 0; i--) {
        x[i] = dp[i] - cp[i] * x[i + 1];
      }
      return x;
    }

    function solveMicroforceBVP(hOverL, tauApp, bcMode) {
      const N = BVP_N;
      const dy = 1.0 / (N - 1);
      const coeff = KAPPA_G / (hOverL * hOverL * dy * dy);
      const g = new Float64Array(N);

      // Smooth initial guess
      const gBulk = Math.max(0.002, (tauApp - 1.0) / Math.max(H_SLIP * 0.8, 1.0));
      for (let i = 0; i < N; i++) {
        const y = i * dy;
        g[i] = bcMode === 'hard' ? gBulk * 4 * y * (1 - y) : gBulk;
      }

      let maxRes = 1;
      let iters = 0;

      if (bcMode === 'hard') {
        const M = N - 2;
        const a = new Float64Array(M);
        const b = new Float64Array(M);
        const c = new Float64Array(M);
        const r = new Float64Array(M);
        for (let it = 0; it < 30; it++) {
          iters = it + 1;
          maxRes = 0;
          for (let j = 0; j < M; j++) {
            const i = j + 1;
            const lap = g[i - 1] - 2 * g[i] + g[i + 1];
            const res = -coeff * lap + tauLocNorm(g[i]) - tauApp;
            r[j] = -res;
            if (Math.abs(res) > maxRes) maxRes = Math.abs(res);
            a[j] = j > 0 ? -coeff : 0;
            c[j] = j < M - 1 ? -coeff : 0;
            b[j] = 2 * coeff + dTauLocNorm(g[i]);
          }
          if (maxRes < 1e-11) break;
          const dg = solveTridiagonal(a, b, c, r);
          let step = 1.0;
          for (let j = 0; j < M; j++) {
            if (g[j + 1] + step * dg[j] < 0) {
              step = Math.min(step, -0.8 * g[j + 1] / dg[j]);
            }
          }
          for (let j = 0; j < M; j++) {
            g[j + 1] = Math.max(0, g[j + 1] + step * dg[j]);
          }
        }
      } else {
        // Micro-Free Neumann BCs: gamma'(0)=0, gamma'(1)=0 via 2nd-order ghost nodes
        const a = new Float64Array(N);
        const b = new Float64Array(N);
        const c = new Float64Array(N);
        const r = new Float64Array(N);
        for (let it = 0; it < 25; it++) {
          iters = it + 1;
          maxRes = 0;
          for (let i = 0; i < N; i++) {
            const gL = i === 0 ? g[1] : g[i - 1];
            const gR = i === N - 1 ? g[N - 2] : g[i + 1];
            const res = -coeff * (gL - 2 * g[i] + gR) + tauLocNorm(g[i]) - tauApp;
            r[i] = -res;
            if (Math.abs(res) > maxRes) maxRes = Math.abs(res);
            a[i] = i === 0 ? 0 : (i === N - 1 ? -2 * coeff : -coeff);
            c[i] = i === N - 1 ? 0 : (i === 0 ? -2 * coeff : -coeff);
            b[i] = 2 * coeff + dTauLocNorm(g[i]);
          }
          if (maxRes < 1e-11) break;
          const dg = solveTridiagonal(a, b, c, r);
          for (let i = 0; i < N; i++) {
            g[i] = Math.max(0, g[i] + dg[i]);
          }
        }
      }

      // Compute mean plastic slip (trapezoidal) and GND density rho_G = |d gamma / dy| / b
      const yArr = new Float64Array(N);
      const rhoG = new Float64Array(N);
      const Hphys = hOverL * ELL_M;
      let meanGam = 0;
      let peakRho = 0;

      for (let i = 0; i < N; i++) {
        yArr[i] = i * dy;
        const wTrap = (i === 0 || i === N - 1) ? 0.5 : 1.0;
        meanGam += wTrap * g[i] * dy;

        let dGdy;
        if (i === 0) dGdy = (-3 * g[0] + 4 * g[1] - g[2]) / (2 * dy);
        else if (i === N - 1) dGdy = (3 * g[N - 1] - 4 * g[N - 2] + g[N - 3]) / (2 * dy);
        else dGdy = (g[i + 1] - g[i - 1]) / (2 * dy);

        const valRho = Math.abs(dGdy) / (Hphys * BURGERS_M);
        rhoG[i] = valRho < 1e4 ? 0 : valRho;
        if (rhoG[i] > peakRho) peakRho = rhoG[i];
      }

      return {
        y: yArr,
        gamma: g,
        rhoG: rhoG,
        meanGam: meanGam,
        peakRho: peakRho,
        iters: iters,
        maxRes: maxRes
      };
    }

    function solveFlowStressAtOffset(hOverL, bcMode, targetMeanGam) {
      let lo = 1.0;
      let hi = 2.0;
      while (solveMicroforceBVP(hOverL, hi, bcMode).meanGam < targetMeanGam && hi < 30.0) {
        hi *= 1.8;
      }
      for (let k = 0; k < 22; k++) {
        const mid = 0.5 * (lo + hi);
        if (solveMicroforceBVP(hOverL, mid, bcMode).meanGam < targetMeanGam) lo = mid;
        else hi = mid;
      }
      return 0.5 * (lo + hi);
    }

    // Precompute exact size curve once at init for 2% offset flow stress
    const TARGET_OFFSET = 0.020;
    const FLOW_FREE_REF = solveFlowStressAtOffset(6.0, 'free', TARGET_OFFSET);
    const SIZE_CURVE_PTS = [];
    for (let k = 0; k <= 28; k++) {
      const hl = 0.8 + (11.2 * k) / 28;
      const tf = solveFlowStressAtOffset(hl, 'hard', TARGET_OFFSET);
      SIZE_CURVE_PTS.push([hl, tf]);
    }

    function draw() {
      const isSize = state.mode === 'size';
      const setup = U.setupCanvas(dom.canvas, 320, isSize ? null : { breakpoint: 540, minH: 520 });
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      U.clearCanvas(ctx, w, h, pal);

      const activeBc = state.mode === 'free' ? 'free' : 'hard';
      const bvp = solveMicroforceBVP(state.hOverL, state.tauRatio, activeBc);
      const flowHardNow = solveFlowStressAtOffset(state.hOverL, 'hard', TARGET_OFFSET);
      const boostRatio = state.mode === 'free' ? 1.0 : flowHardNow / FLOW_FREE_REF;

      dom.readouts.meanGam.val.textContent = U.fmt(bvp.meanGam * 100, 2) + '%';
      dom.readouts.peakRho.val.textContent = bvp.peakRho > 0 ? U.fmtSci(bvp.peakRho) + ' m⁻²' : '0 m⁻²';
      dom.readouts.boost.val.textContent = U.fmt(boostRatio, 2) + 'x';
      statusBadge.textContent = 'Newton ' + bvp.iters + ' it (40 nodes)';

      if (isSize) {
        let yMax = 3.5;
        for (let i = 0; i < SIZE_CURVE_PTS.length; i++) {
          if (SIZE_CURVE_PTS[i][1] > yMax) yMax = SIZE_CURVE_PTS[i][1];
        }
        yMax = Math.ceil((yMax * 1.12) * 2) / 2;

        const box = { x: 64, y: 36, w: Math.max(180, w - 90), h: Math.max(150, h - 86) };
        U.drawPlotAxes(ctx, box, pal, {
          xMin: 0.8,
          xMax: 12.0,
          yMin: 1.0,
          yMax: yMax,
          xTicks: 4,
          yTicks: 4,
          xDigits: 1,
          yDigits: 1,
          title: 'Size Effect at <γ> = 2% Offset',
          xLabel: 'Specimen Thickness H / ℓ',
          yLabel: 'τf / τ0'
        });

        // Classical flat micro-free baseline
        const yFree = mapY(FLOW_FREE_REF, box, 1.0, yMax);
        U.drawDashed(ctx, box.x, yFree, box.x + box.w, yFree, pal.textMuted, [6, 5], 2.0);

        // User applied tau/tau0 horizontal reference line
        if (state.tauRatio >= 1.0 && state.tauRatio <= yMax) {
          const yApp = mapY(state.tauRatio, box, 1.0, yMax);
          U.drawDashed(ctx, box.x, yApp, box.x + box.w, yApp, pal.amber, [4, 4], 1.6);
        }

        // Exact Micro-Hard size curve
        U.drawPolyline(ctx, SIZE_CURVE_PTS, box, 0.8, 12.0, 1.0, yMax, pal.cardinal, 2.8);

        // Current H/l marker
        const mx = mapX(state.hOverL, box, 0.8, 12.0);
        const my = mapY(flowHardNow, box, 1.0, yMax);
        U.drawDashed(ctx, mx, my, mx, box.y + box.h, pal.cardinal, [3, 4], 1.4);
        ctx.save();
        ctx.fillStyle = pal.cardinal;
        ctx.beginPath();
        ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        const flipSizePill = state.hOverL > 8.0;
        U.drawLabelPill(ctx, U.fmt(boostRatio, 2) + 'x Bulk', mx + (flipSizePill ? -12 : 12), my - 18, pal, {
          color: pal.cardinal,
          align: flipSizePill ? 'right' : 'left',
          clampTo: box
        });

        drawLegendBox(
          ctx,
          [
            { label: 'Micro-Hard (GB)', color: pal.cardinal, lw: 2.8 },
            { label: 'Micro-Free (bulk)', color: pal.textMuted, lw: 2.0, dash: [6, 5] },
            { label: 'Applied τ/τ0', color: pal.amber, lw: 1.6, dash: [4, 4] }
          ],
          box.x + box.w - 8,
          box.y + 8,
          pal,
          { align: 'right', valign: 'top', clampTo: box }
        );
        return;
      }

      // Dual-panel profile view: Left = Plastic slip gamma(y), Right = GND density rho_G(y)
      const dual = w >= 540;
      let leftBox, rightBox;
      if (dual) {
        const half = Math.floor(w * 0.5);
        leftBox = { x: 60, y: 36, w: Math.max(130, half - 82), h: Math.max(130, h - 86) };
        rightBox = { x: half + 62, y: 36, w: Math.max(130, w - half - 84), h: Math.max(130, h - 86) };
      } else {
        const halfH = Math.floor(h * 0.5);
        leftBox = { x: 64, y: 36, w: Math.max(160, w - 88), h: Math.max(110, halfH - 82) };
        rightBox = { x: 64, y: halfH + 36, w: Math.max(160, w - 88), h: Math.max(110, h - halfH - 84) };
      }

      // Reference free-slip scale so user sees Micro-Hard suppression clearly
      const freeBvp = solveMicroforceBVP(state.hOverL, state.tauRatio, 'free');
      const gMaxPct = Math.max(4.0, Math.ceil(Math.max(freeBvp.meanGam, bvp.meanGam) * 100 * 1.25 / 2) * 2);

      U.drawPlotAxes(ctx, leftBox, pal, {
        xMin: 0,
        xMax: 1,
        yMin: 0,
        yMax: gMaxPct,
        xTicks: leftBox.w < 235 ? 2 : 4,
        yTicks: leftBox.h < 150 ? 3 : 4,
        xDigits: 2,
        yDigits: 0,
        title: 'Plastic Slip γ(y)',
        xLabel: 'Position y / H',
        yLabel: '%'
      });

      // Shaded slip profile
      const gPts = [];
      for (let i = 0; i < bvp.y.length; i++) {
        gPts.push([bvp.y[i], bvp.gamma[i] * 100]);
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(leftBox.x, leftBox.y, leftBox.w, leftBox.h);
      ctx.clip();
      ctx.fillStyle = U.withAlpha(pal.cardinal, 0.14);
      ctx.beginPath();
      ctx.moveTo(mapX(0, leftBox, 0, 1), leftBox.y + leftBox.h);
      for (let i = 0; i < gPts.length; i++) {
        ctx.lineTo(mapX(gPts[i][0], leftBox, 0, 1), mapY(gPts[i][1], leftBox, 0, gMaxPct));
      }
      ctx.lineTo(mapX(1, leftBox, 0, 1), leftBox.y + leftBox.h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Uniform free reference line & mean slip line
      if (state.mode === 'hard') {
        const yFreeG = mapY(freeBvp.meanGam * 100, leftBox, 0, gMaxPct);
        U.drawDashed(ctx, leftBox.x, yFreeG, leftBox.x + leftBox.w, yFreeG, pal.textMuted, [5, 5], 1.6);
      }
      const yMeanG = mapY(bvp.meanGam * 100, leftBox, 0, gMaxPct);
      U.drawDashed(ctx, leftBox.x, yMeanG, leftBox.x + leftBox.w, yMeanG, pal.amber, [4, 4], 1.7);
      U.drawPolyline(ctx, gPts, leftBox, 0, 1, 0, gMaxPct, pal.cardinal, 2.6);

      // Thick grain-boundary walls when Micro-Hard
      if (state.mode === 'hard') {
        ctx.save();
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(leftBox.x + 1.5, leftBox.y);
        ctx.lineTo(leftBox.x + 1.5, leftBox.y + leftBox.h);
        ctx.moveTo(leftBox.x + leftBox.w - 1.5, leftBox.y);
        ctx.lineTo(leftBox.x + leftBox.w - 1.5, leftBox.y + leftBox.h);
        ctx.stroke();
        ctx.restore();
      }

      // Right plot: GND density rho_G(y) in units of 10^14 m^-2
      const rhoScale = 1e14;
      const rhoMaxScaled = Math.max(1.0, Math.ceil((bvp.peakRho / rhoScale) * 1.25 * 2) / 2);

      U.drawPlotAxes(ctx, rightBox, pal, {
        xMin: 0,
        xMax: 1,
        yMin: 0,
        yMax: rhoMaxScaled,
        xTicks: rightBox.w < 235 ? 2 : 4,
        yTicks: rightBox.h < 150 ? 3 : 4,
        xDigits: 2,
        yDigits: 1,
        title: 'GND ρG(y)',
        xLabel: 'Position y / H',
        yLabel: '10¹⁴ m⁻²'
      });

      const rPts = [];
      for (let i = 0; i < bvp.y.length; i++) {
        rPts.push([bvp.y[i], bvp.rhoG[i] / rhoScale]);
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);
      ctx.clip();
      ctx.fillStyle = U.withAlpha(pal.teal, 0.16);
      ctx.beginPath();
      ctx.moveTo(mapX(0, rightBox, 0, 1), rightBox.y + rightBox.h);
      for (let i = 0; i < rPts.length; i++) {
        ctx.lineTo(mapX(rPts[i][0], rightBox, 0, 1), mapY(rPts[i][1], rightBox, 0, rhoMaxScaled));
      }
      ctx.lineTo(mapX(1, rightBox, 0, 1), rightBox.y + rightBox.h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      U.drawPolyline(ctx, rPts, rightBox, 0, 1, 0, rhoMaxScaled, pal.teal, 2.6);

      if (state.mode === 'hard') {
        U.drawLabelPill(ctx, 'GB Pile-Up (⊥)', rightBox.x + rightBox.w * 0.5, rightBox.y + 20, pal, {
          color: pal.teal,
          clampTo: rightBox
        });
      } else {
        U.drawLabelPill(ctx, 'Zero GNDs (Uniform Slip)', rightBox.x + rightBox.w * 0.5, rightBox.y + rightBox.h * 0.45, pal, {
          color: pal.textMuted,
          clampTo: rightBox
        });
      }
    }

    draw();
    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 12: Mechanism-Based Strain Gradient Continuum Bridge ('msg-size-lab')
   * ========================================================================= */
  U.registerLab('msg-size-lab', function (mountEl, api) {
    const state = {
      mode: 'torsion',
      ell: 5.0,
      nHard: 0.20
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'ratio', label: 'Small/Bulk Ratio', value: '--' },
        { id: 'gndRatio', label: 'ρ_G / ρ_S', value: '--' },
        { id: 'ellVal', label: 'Length ℓ', value: '--' },
        { id: 'modeVal', label: 'Mode', value: '--' }
      ],
      sliders: [
        {
          id: 'ell',
          label: 'Intrinsic ℓ',
          min: 1.0,
          max: 10.0,
          step: 0.2,
          value: state.ell,
          format: function (v) { return U.fmt(v, 1) + ' μm'; }
        },
        {
          id: 'nHard',
          label: 'Hardening N',
          min: 0.10,
          max: 0.35,
          step: 0.01,
          value: state.nHard,
          format: function (v) { return U.fmt(v, 2); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'torsion', label: 'Wire Torsion' },
        { id: 'bending', label: 'Foil Bending' },
        { id: 'indent', label: 'Indentation' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
        draw();
      }
    );
    const statusBadge = addStatusBadge(dom.toolbar, 'Gao-Huang MSG');

    Object.keys(dom.sliders).forEach(function (key) {
      const s = dom.sliders[key];
      s.input.addEventListener('input', function () {
        const val = parseFloat(s.input.value);
        state[key] = val;
        s.valEl.textContent = s.spec.format(val);
        draw();
      });
    });

    const EPS_REF = 0.01;
    const R_NYE = 1.90;

    // Exact MSG normalized torque Q / (sigma_Y * a^3) for wire diameter D_um (Infinity for classical J2)
    function computeTorsionTorque(gammaA, diamUm, ellUm, N) {
      if (gammaA <= 1e-7) return 0;
      const nQuad = 28;
      const dXi = 1.0 / nQuad;
      const aUm = diamUm * 0.5;
      const eta = isFinite(diamUm) ? (2 / Math.sqrt(3)) * R_NYE * (gammaA / aUm) : 0;
      const refScale = Math.pow(1 / EPS_REF, N);
      let integral = 0;
      for (let i = 0; i < nQuad; i++) {
        const xi = (i + 0.5) * dXi;
        const eps = (gammaA * xi) / Math.sqrt(3);
        const sigNorm = refScale * Math.sqrt(Math.pow(eps, 2 * N) + ellUm * eta);
        integral += sigNorm * xi * xi * dXi;
      }
      return (2 * Math.PI / Math.sqrt(3)) * integral;
    }

    // Exact MSG normalized bending moment M / (sigma_Y * b * h^2) for foil thickness h_um
    function computeBendingMoment(epsB, hUm, ellUm, N) {
      if (epsB <= 1e-7) return 0;
      const nQuad = 28;
      const dXi = 1.0 / nQuad;
      const eta = isFinite(hUm) ? (4 / Math.sqrt(3)) * R_NYE * (epsB / hUm) : 0;
      const refScale = Math.pow(1 / EPS_REF, N);
      let integral = 0;
      for (let i = 0; i < nQuad; i++) {
        const xi = (i + 0.5) * dXi;
        const eps = (2 / Math.sqrt(3)) * epsB * xi;
        const sigNorm = refScale * Math.sqrt(Math.pow(eps, 2 * N) + ellUm * eta);
        integral += sigNorm * xi * dXi;
      }
      return (1 / Math.sqrt(3)) * integral;
    }

    function computeNixGaoHStar(ellUm, N) {
      const tanTheta = Math.tan((24 * Math.PI) / 180);
      const epsRep = 0.04;
      return (tanTheta * tanTheta * ellUm) / (4 * Math.pow(epsRep, 2 * N));
    }

    function drawModeSchematic(ctx, box, pal, mode, ellUm) {
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x, box.y, box.w, box.h);

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const head = mode === 'torsion' ? 'Twisted Wire' : (mode === 'bending' ? 'Bent Thin Foil' : 'Conical Indenter');
      ctx.fillText(head, box.x + 10, box.y + 8);

      const cx = box.x + box.w * 0.5;
      const cy = box.y + box.h * 0.54;

      if (mode === 'torsion') {
        const r = Math.min(box.w * 0.30, (box.h - 70) * 0.42);
        // Concentric shear gradient rings
        for (let k = 4; k >= 1; k--) {
          const rk = (r * k) / 4;
          ctx.fillStyle = U.withAlpha(pal.cardinal, 0.07 * k);
          ctx.beginPath();
          ctx.arc(cx, cy, rk, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        // Radial line + twist arrow
        U.drawArrow(ctx, cx, cy, cx + r * 0.92, cy, pal.blue, 2.0, 7);
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 10, -Math.PI * 0.72, -Math.PI * 0.15);
        ctx.stroke();
        const ax = cx + (r + 10) * Math.cos(-Math.PI * 0.15);
        const ay = cy + (r + 10) * Math.sin(-Math.PI * 0.15);
        U.drawArrow(ctx, ax - 5, ay - 8, ax, ay, pal.cardinal, 2.4, 8);

        U.drawLabelPill(ctx, 'η = r̄·κ (GNDs)', cx, box.y + box.h - 17, pal, {
          color: pal.cardinal,
          clampTo: box
        });
      } else if (mode === 'bending') {
        const bw = Math.min(box.w * 0.72, 140);
        const bh = Math.min(box.h * 0.34, 62);
        // Bent beam cross-section with tension/compression gradient
        ctx.fillStyle = U.withAlpha(pal.cardinal, 0.18);
        ctx.fillRect(cx - bw * 0.5, cy - bh * 0.5, bw, bh * 0.5);
        ctx.fillStyle = U.withAlpha(pal.blue, 0.18);
        ctx.fillRect(cx - bw * 0.5, cy, bw, bh * 0.5);
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(cx - bw * 0.5, cy - bh * 0.5, bw, bh);

        // Neutral axis dashed line
        U.drawDashed(ctx, cx - bw * 0.58, cy, cx + bw * 0.58, cy, pal.amber, [5, 4], 1.8);
        // Strain profile arrows
        U.drawArrow(ctx, cx, cy - bh * 0.35, cx + bw * 0.34, cy - bh * 0.35, pal.cardinal, 2.2, 7);
        U.drawArrow(ctx, cx, cy + bh * 0.35, cx - bw * 0.34, cy + bh * 0.35, pal.blue, 2.2, 7);

        U.drawLabelPill(ctx, 'h vs ℓ=' + U.fmt(ellUm, 1) + ' μm', cx, box.y + box.h - 17, pal, {
          color: pal.amber,
          clampTo: box
        });
      } else {
        // Indentation schematic with prismatic GND loops beneath contact
        const surfY = cy - 12;
        const halfW = Math.min(box.w * 0.40, 82);
        ctx.fillStyle = U.withAlpha(pal.blue, 0.12);
        ctx.fillRect(cx - halfW, surfY, halfW * 2, box.y + box.h - surfY - 34);
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - halfW, surfY);
        ctx.lineTo(cx + halfW, surfY);
        ctx.stroke();

        // Conical indenter tip
        const tipY = surfY + 24;
        ctx.fillStyle = U.withAlpha(pal.cardinal, 0.30);
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 38, surfY - 22);
        ctx.lineTo(cx, tipY);
        ctx.lineTo(cx + 38, surfY - 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Hemispherical plastic zone + GND rings
        for (let k = 1; k <= 3; k++) {
          ctx.strokeStyle = U.withAlpha(pal.teal, 0.85 - 0.18 * k);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(cx, surfY + 4, 15 * k, 0.08 * Math.PI, 0.92 * Math.PI);
          ctx.stroke();
        }
        U.drawLabelPill(ctx, 'Nix-Gao GND Loops', cx, box.y + box.h - 17, pal, {
          color: pal.teal,
          clampTo: box
        });
      }
      ctx.restore();
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 320, { breakpoint: 540, minH: 520 });
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      U.clearCanvas(ctx, w, h, pal);

      const dual = w >= 540;
      let schBox, plotBox;
      if (dual) {
        const leftW = Math.round(U.clamp(w * 0.33, 178, 228));
        schBox = { x: 10, y: 12, w: leftW - 14, h: h - 24 };
        plotBox = { x: leftW + 60, y: 36, w: Math.max(160, w - (leftW + 60) - 24), h: Math.max(130, h - 86) };
      } else {
        const topH = Math.round(h * 0.38);
        schBox = { x: 12, y: 10, w: w - 24, h: topH - 14 };
        plotBox = { x: 62, y: topH + 34, w: Math.max(160, w - 86), h: Math.max(130, h - topH - 84) };
      }

      drawModeSchematic(ctx, schBox, pal, state.mode, state.ell);

      dom.readouts.ellVal.val.textContent = U.fmt(state.ell, 1) + ' μm';

      if (state.mode === 'torsion') {
        dom.readouts.modeVal.val.textContent = 'Torsion';
        statusBadge.textContent = 'Wire Torsion Q/a³';

        // Physical diameters 10, 25, 75, Inf um -> at default ell=5 um, 2a/ell = 2, 5, 15, Inf!
        const specs = [
          { D: 10, color: pal.cardinal, lw: 2.7 },
          { D: 25, color: pal.amber, lw: 2.3 },
          { D: 75, color: pal.teal, lw: 2.1 },
          { D: Infinity, color: pal.textMuted, lw: 2.0, dash: [6, 5] }
        ];
        const nPts = 60;
        const gMax = 0.25;
        let yMax = 2.0;
        const series = specs.map(function (sp) {
          const pts = [];
          for (let i = 0; i <= nPts; i++) {
            const ga = (gMax * i) / nPts;
            const q = computeTorsionTorque(ga, sp.D, state.ell, state.nHard);
            if (q > yMax) yMax = q;
            pts.push([ga, q]);
          }
          const lbl = isFinite(sp.D) ? '2a/ℓ=' + U.fmt(sp.D / state.ell, 1) : 'J2 (∞)';
          return { pts: pts, label: lbl, color: sp.color, lw: sp.lw, dash: sp.dash };
        });

        yMax = Math.ceil((yMax * 1.20) * 2) / 2;

        // Readout metrics evaluated at representative surface shear kappa*a = 0.12
        const gaRef = 0.12;
        const qSmall = computeTorsionTorque(gaRef, 10, state.ell, state.nHard);
        const qBulk = computeTorsionTorque(gaRef, Infinity, state.ell, state.nHard);
        const etaSmall = (2 / Math.sqrt(3)) * R_NYE * (gaRef / 5.0);
        const rhoRatio = (state.ell * etaSmall) / Math.pow(gaRef / Math.sqrt(3), 2 * state.nHard);

        dom.readouts.ratio.val.textContent = U.fmt(qSmall / Math.max(qBulk, 1e-6), 2) + 'x';
        dom.readouts.gndRatio.val.textContent = U.fmt(rhoRatio, 2);

        U.drawPlotAxes(ctx, plotBox, pal, {
          xMin: 0,
          xMax: gMax,
          yMin: 0,
          yMax: yMax,
          xTicks: plotBox.w < 230 ? 3 : 5,
          yTicks: 4,
          xDigits: 2,
          yDigits: 1,
          title: 'Normalized Torque',
          xLabel: 'Surface Shear κa',
          yLabel: 'Q/(σYa³)'
        });

        series.forEach(function (sr) {
          U.drawPolyline(ctx, sr.pts, plotBox, 0, gMax, 0, yMax, sr.color, sr.lw, sr.dash);
        });

        const torScreen = series.map(function (sr) {
          return sr.pts.map(function (p) { return [mapX(p[0], plotBox, 0, gMax), mapY(p[1], plotBox, 0, yMax)]; });
        });
        const torCorner = pickOpenLegendCorner(ctx, series, torScreen, plotBox, ['br', 'tl', 'tr', 'bl']);
        drawLegendBox(ctx, series, torCorner.x, torCorner.y, pal, {
          align: torCorner.align,
          valign: torCorner.valign,
          clampTo: plotBox
        });
      } else if (state.mode === 'bending') {
        dom.readouts.modeVal.val.textContent = 'Bending';
        statusBadge.textContent = 'Foil Bending M/bh²';

        // Physical foil thicknesses 5, 15, 50, Inf um -> at default ell=5 um, h/ell = 1, 3, 10, Inf!
        const specs = [
          { H: 5, color: pal.cardinal, lw: 2.7 },
          { H: 15, color: pal.amber, lw: 2.3 },
          { H: 50, color: pal.teal, lw: 2.1 },
          { H: Infinity, color: pal.textMuted, lw: 2.0, dash: [6, 5] }
        ];
        const nPts = 60;
        const eMax = 0.08;
        let yMax = 0.8;
        const series = specs.map(function (sp) {
          const pts = [];
          for (let i = 0; i <= nPts; i++) {
            const eb = (eMax * i) / nPts;
            const m = computeBendingMoment(eb, sp.H, state.ell, state.nHard);
            if (m > yMax) yMax = m;
            pts.push([eb * 100, m]);
          }
          const lbl = isFinite(sp.H) ? 'h/ℓ=' + U.fmt(sp.H / state.ell, 1) : 'J2 (∞)';
          return { pts: pts, label: lbl, color: sp.color, lw: sp.lw, dash: sp.dash };
        });

        yMax = Math.ceil((yMax * 1.20) * 4) / 4;

        const ebRef = 0.04;
        const mSmall = computeBendingMoment(ebRef, 5, state.ell, state.nHard);
        const mBulk = computeBendingMoment(ebRef, Infinity, state.ell, state.nHard);
        const etaSmall = (4 / Math.sqrt(3)) * R_NYE * (ebRef / 5.0);
        const rhoRatio = (state.ell * etaSmall) / Math.pow((2 / Math.sqrt(3)) * ebRef, 2 * state.nHard);

        dom.readouts.ratio.val.textContent = U.fmt(mSmall / Math.max(mBulk, 1e-6), 2) + 'x';
        dom.readouts.gndRatio.val.textContent = U.fmt(rhoRatio, 2);

        U.drawPlotAxes(ctx, plotBox, pal, {
          xMin: 0,
          xMax: eMax * 100,
          yMin: 0,
          yMax: yMax,
          xTicks: 4,
          yTicks: 4,
          xDigits: 0,
          yDigits: 2,
          title: 'Normalized Moment',
          xLabel: 'Surface Strain κh/2 (%)',
          yLabel: 'M/(σYbh²)'
        });

        series.forEach(function (sr) {
          U.drawPolyline(ctx, sr.pts, plotBox, 0, eMax * 100, 0, yMax, sr.color, sr.lw, sr.dash);
        });

        const bendScreen = series.map(function (sr) {
          return sr.pts.map(function (p) { return [mapX(p[0], plotBox, 0, eMax * 100), mapY(p[1], plotBox, 0, yMax)]; });
        });
        const bendCorner = pickOpenLegendCorner(ctx, series, bendScreen, plotBox, ['br', 'tl', 'tr', 'bl']);
        drawLegendBox(ctx, series, bendCorner.x, bendCorner.y, pal, {
          align: bendCorner.align,
          valign: bendCorner.valign,
          clampTo: plotBox
        });
      } else {
        dom.readouts.modeVal.val.textContent = 'Nix-Gao';
        const hStar = computeNixGaoHStar(state.ell, state.nHard);
        statusBadge.textContent = 'h* = ' + U.fmt(hStar, 2) + ' μm';

        const hdMin = 0.15;
        const hdMax = 2.50;
        const pts = [];
        const ptsSqrt = [];
        let yMax = 4.0;
        for (let i = 0; i <= 80; i++) {
          const hd = U.lerp(hdMin, hdMax, i / 80);
          const hh2 = 1 + hStar / hd;
          pts.push([hd, hh2]);
          ptsSqrt.push([hd, Math.sqrt(hh2)]);
          if (i === 0 && hh2 > yMax) yMax = Math.min(18, hh2);
        }
        yMax = Math.ceil(yMax * 1.12);

        const hdRef = 0.25;
        const gndRat = hStar / hdRef;
        dom.readouts.ratio.val.textContent = U.fmt(Math.sqrt(1 + gndRat), 2) + 'x';
        dom.readouts.gndRatio.val.textContent = U.fmt(gndRat, 2);

        U.drawPlotAxes(ctx, plotBox, pal, {
          xMin: 0,
          xMax: hdMax,
          yMin: 0,
          yMax: yMax,
          xTicks: 5,
          yTicks: 4,
          xDigits: 1,
          yDigits: 1,
          title: 'Nix-Gao Scaling',
          xLabel: 'Indent Depth hd (μm)',
          yLabel: '(H/H0)²'
        });

        const yBulk = mapY(1.0, plotBox, 0, yMax);
        U.drawDashed(ctx, plotBox.x, yBulk, plotBox.x + plotBox.w, yBulk, pal.textMuted, [6, 5], 1.8);
        U.drawPolyline(ctx, ptsSqrt, plotBox, 0, hdMax, 0, yMax, pal.teal, 2.2, [5, 4]);
        U.drawPolyline(ctx, pts, plotBox, 0, hdMax, 0, yMax, pal.cardinal, 2.8);

        // Characteristic depth marker hd = h* where (H/H0)^2 = 2
        if (hStar >= hdMin && hStar <= hdMax) {
          const hx = mapX(hStar, plotBox, 0, hdMax);
          const hy = mapY(2.0, plotBox, 0, yMax);
          U.drawDashed(ctx, hx, hy, hx, plotBox.y + plotBox.h, pal.amber, [4, 4], 1.5);
          ctx.save();
          ctx.fillStyle = pal.amber;
          ctx.beginPath();
          ctx.arc(hx, hy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          const flipHStar = hStar > 1.5;
          U.drawLabelPill(ctx, 'h*=' + U.fmt(hStar, 2) + ' μm', hx + (flipHStar ? -10 : 10), hy - 18, pal, {
            color: pal.amber,
            align: flipHStar ? 'right' : 'left',
            clampTo: plotBox
          });
        }

        drawLegendBox(
          ctx,
          [
            { label: '(H/H0)² = 1+h*/hd', color: pal.cardinal, lw: 2.8 },
            { label: 'H/H0 ratio', color: pal.teal, lw: 2.2, dash: [5, 4] },
            { label: 'Bulk limit = 1', color: pal.textMuted, lw: 1.8, dash: [6, 5] }
          ],
          plotBox.x + plotBox.w - 6,
          plotBox.y + 6,
          pal,
          { align: 'right', valign: 'top', clampTo: plotBox }
        );
      }
    }

    draw();
    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 13: Mean-Field Polycrystal Homogenization ('homogenization-lab')
   * ========================================================================= */
  U.registerLab('homogenization-lab', function (mountEl, api) {
    const state = {
      mode: 'bounds',
      eps: 0.20,
      nEff: 0.50
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'mTaylor', label: 'M_Taylor', value: '--' },
        { id: 'mVpsc', label: 'M_VPSC', value: '--' },
        { id: 'mSachs', label: 'M_Sachs', value: '--' },
        { id: 'scatter', label: 'Grain Scatter', value: '--' }
      ],
      sliders: [
        {
          id: 'eps',
          label: 'Strain ε',
          min: 0.02,
          max: 0.45,
          step: 0.01,
          value: state.eps,
          format: function (v) { return U.fmt(v * 100, 0) + '%'; }
        },
        {
          id: 'nEff',
          label: 'VPSC weight n^eff',
          min: 0.0,
          max: 1.0,
          step: 0.05,
          value: state.nEff,
          format: function (v) { return U.fmt(v, 2); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'bounds', label: 'All Bounds' },
        { id: 'vpsc', label: 'VPSC Focus' },
        { id: 'texture', label: 'Texture {111}' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
        draw();
      }
    );
    const statusBadge = addStatusBadge(dom.toolbar, '24-Grain FCC');

    Object.keys(dom.sliders).forEach(function (key) {
      const s = dom.sliders[key];
      s.input.addEventListener('input', function () {
        const val = parseFloat(s.input.value);
        state[key] = val;
        s.valEl.textContent = s.spec.format(val);
        draw();
      });
    });

    // Build all 28 exact Bishop-Hill FCC yield-polyhedron stress vertices in (A,B,C,F,G,H) / (sqrt(6)*tau_c)
    const SQRT6 = Math.sqrt(6);
    const BH_VERTICES = (function () {
      const v = [];
      // Family A (3): uniaxial normal differences
      v.push([1, -1, 0, 0, 0, 0], [-1, 0, 1, 0, 0, 0], [0, 1, -1, 0, 0, 0]);
      // Family B (3): pure shear
      v.push([0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 1]);
      // Family C (4): triple shear
      v.push([0, 0, 0, 0.5, 0.5, 0.5], [0, 0, 0, -0.5, 0.5, 0.5], [0, 0, 0, 0.5, -0.5, 0.5], [0, 0, 0, 0.5, 0.5, -0.5]);
      // Family D (6): paired normal + conjugate shear
      v.push([0.5, -0.5, 0, 0, 0, 0.5], [0.5, -0.5, 0, 0, 0, -0.5]);
      v.push([-0.5, 0, 0.5, 0, 0.5, 0], [-0.5, 0, 0.5, 0, -0.5, 0]);
      v.push([0, 0.5, -0.5, 0.5, 0, 0], [0, 0.5, -0.5, -0.5, 0, 0]);
      // Family E (12): mixed normal + dual shear
      const sgn2 = [[0.5, 0.5], [0.5, -0.5], [-0.5, 0.5], [-0.5, -0.5]];
      sgn2.forEach(function (p) {
        v.push([0, 0.5, -0.5, 0, p[0], p[1]]);
        v.push([-0.5, 0, 0.5, p[0], 0, p[1]]);
        v.push([0.5, -0.5, 0, p[0], p[1], 0]);
      });
      return v;
    })();

    const FCC_SYS = U.SLIP_FAMILIES.fcc;
    const FCC_111_POLES = [
      U.vecUnit([1, 1, 1]),
      U.vecUnit([-1, 1, 1]),
      U.vecUnit([1, -1, 1]),
      U.vecUnit([1, 1, -1])
    ];

    function rodriguesMat(omega) {
      const ang = U.vecNorm(omega);
      if (ang < 1e-12) {
        return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      }
      const kx = omega[0] / ang;
      const ky = omega[1] / ang;
      const kz = omega[2] / ang;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const v = 1 - c;
      return [
        [c + kx * kx * v, kx * ky * v - kz * s, kx * kz * v + ky * s],
        [ky * kx * v + kz * s, c + ky * ky * v, ky * kz * v - kx * s],
        [kz * kx * v - ky * s, kz * ky * v + kx * s, c + kz * kz * v]
      ];
    }

    function exactTaylorFactor(Q) {
      // Axisymmetric tension D_sample = diag(-0.5, -0.5, 1.0); D_c = Q^T D_sample Q
      const q02 = Q[2][0], q12 = Q[2][1], q22 = Q[2][2];
      // Since D_s = 1.5 * e3 (x) e3 - 0.5 * I, D_c = 1.5 * t_c (x) t_c - 0.5 * I
      const D11 = 1.5 * q02 * q02 - 0.5;
      const D22 = 1.5 * q12 * q12 - 0.5;
      const D33 = 1.5 * q22 * q22 - 0.5;
      const D23 = 1.5 * q12 * q22;
      const D31 = 1.5 * q22 * q02;
      const D12 = 1.5 * q02 * q12;

      const d23diff = D22 - D33;
      const d31diff = D33 - D11;
      const d12diff = D11 - D22;

      let best = 0;
      for (let k = 0; k < BH_VERTICES.length; k++) {
        const b = BH_VERTICES[k];
        const work = Math.abs(
          (b[0] * d23diff + b[1] * d31diff + b[2] * d12diff) / 3 +
          2 * (b[3] * D23 + b[4] * D31 + b[5] * D12)
        );
        if (work > best) best = work;
      }
      return best * SQRT6;
    }

    // Build deterministic isotropic 24-grain FCC aggregate using golden-ratio SO(3) sampling
    const GRAINS = (function () {
      const list = [];
      const N = 24;
      for (let g = 0; g < N; g++) {
        const u1 = ((g * 0.6180339887 + 0.17) % 1);
        const u2 = (g + 0.5) / N;
        const u3 = ((g * 0.3819660113 + 0.31) % 1);
        const phi1 = 2 * Math.PI * u1;
        const Phi = Math.acos(1 - 2 * u2);
        const phi2 = 2 * Math.PI * u3;
        const Q = U.bungeEulerToMat(phi1, Phi, phi2);
        const tC = [Q[2][0], Q[2][1], Q[2][2]]; // Q^T * e3
        let maxSchmid = 0;
        for (let a = 0; a < FCC_SYS.length; a++) {
          const sf = U.schmidFactor(tC, FCC_SYS[a]);
          if (sf > maxSchmid) maxSchmid = sf;
        }
        const mSachs = 1.0 / Math.max(maxSchmid, 0.25);
        const mTaylor = exactTaylorFactor(Q);
        list.push({
          id: g,
          Q0: Q,
          mSchmid: maxSchmid,
          M_S: mSachs,
          M_T: mTaylor
        });
      }
      return list;
    })();

    const AVG_M_TAYLOR = GRAINS.reduce(function (acc, g) { return acc + g.M_T; }, 0) / GRAINS.length;
    const AVG_M_SACHS = GRAINS.reduce(function (acc, g) { return acc + g.M_S; }, 0) / GRAINS.length;

    // Grain Voce elastoplastic flow curve sigma_g(eps_g)
    const E_MOD = 70000;
    const TAU0 = 50;
    const TAUS = 145;
    const H0_VOCE = 260;

    function tauVoce(Gamma) {
      return TAU0 + (TAUS - TAU0) * (1 - Math.exp((-H0_VOCE * Math.max(0, Gamma)) / (TAUS - TAU0)));
    }

    function grainStressOfStrain(epsG, mEff) {
      if (epsG <= 0) return 0;
      const sigY = mEff * TAU0;
      if (E_MOD * epsG <= sigY) return E_MOD * epsG;
      // Solve sig = mEff * tauVoce(mEff * (epsG - sig / E)) via fast Newton
      let sig = sigY;
      for (let it = 0; it < 6; it++) {
        const ep = Math.max(0, epsG - sig / E_MOD);
        const gam = mEff * ep;
        const tc = tauVoce(gam);
        const dTc = H0_VOCE * Math.exp((-H0_VOCE * gam) / (TAUS - TAU0));
        const r = sig - mEff * tc;
        const dr = 1 + (mEff * mEff * dTc) / E_MOD;
        sig -= r / dr;
      }
      return sig;
    }

    function solveGrainVpsc(barSig, barEps, w, mEff) {
      // Non-singular Eshelby interaction equation:
      // w * (sig_g(eps_g) - barSig) + (1 - w) * (barSig / barEps) * (eps_g - barEps) = 0
      if (w < 1e-6) {
        return { eps: barEps, sig: grainStressOfStrain(barEps, mEff) };
      }
      const slope = barEps > 1e-6 ? barSig / barEps : E_MOD;
      const fn = function (eg) {
        return w * (grainStressOfStrain(eg, mEff) - barSig) + (1 - w) * slope * (eg - barEps);
      };
      let lo = 0;
      let hi = Math.max(barEps * 2.5, 0.05);
      while (fn(hi) < 0 && hi < 5.0) hi *= 2;
      for (let it = 0; it < 22; it++) {
        const mid = 0.5 * (lo + hi);
        if (fn(mid) < 0) lo = mid;
        else hi = mid;
      }
      const eg = 0.5 * (lo + hi);
      return { eps: eg, sig: grainStressOfStrain(eg, mEff) };
    }

    function solveAggregateAtStrain(barEps, w) {
      // Find self-consistent barSig so mean(eps_g) === barEps
      if (w < 1e-6) {
        let sumS = 0;
        const states = GRAINS.map(function (gr) {
          const s = grainStressOfStrain(barEps, gr.M_T);
          sumS += s;
          return { eps: barEps, sig: s, mEff: gr.M_T };
        });
        return { barSig: sumS / GRAINS.length, states: states };
      }

      const mEffList = GRAINS.map(function (gr) {
        return (1 - w) * gr.M_T + w * gr.M_S;
      });

      let lo = 1.0;
      let hi = 700.0;
      for (let it = 0; it < 20; it++) {
        const mid = 0.5 * (lo + hi);
        let meanE = 0;
        for (let g = 0; g < GRAINS.length; g++) {
          meanE += solveGrainVpsc(mid, barEps, w, mEffList[g]).eps;
        }
        meanE /= GRAINS.length;
        if (meanE < barEps) lo = mid;
        else hi = mid;
      }
      const barSig = 0.5 * (lo + hi);
      const states = GRAINS.map(function (gr, g) {
        const st = solveGrainVpsc(barSig, barEps, w, mEffList[g]);
        return { eps: st.eps, sig: st.sig, mEff: mEffList[g] };
      });
      return { barSig: barSig, states: states };
    }

    function rotateGrainsToStrain(targetEps) {
      const nSteps = 22;
      const dE = targetEps / nSteps;
      const rotated = [];
      for (let g = 0; g < GRAINS.length; g++) {
        let Q = GRAINS[g].Q0;
        for (let s = 0; s < nSteps; s++) {
          const tC = [Q[2][0], Q[2][1], Q[2][2]];
          let sumWork = 0;
          const rates = new Float64Array(FCC_SYS.length);
          for (let a = 0; a < FCC_SYS.length; a++) {
            const sys = FCC_SYS[a];
            const mu = U.vecDot(tC, sys.m) * U.vecDot(tC, sys.s);
            const r = Math.pow(Math.abs(mu), 12) * (mu >= 0 ? 1 : -1);
            rates[a] = r;
            sumWork += Math.abs(r * mu);
          }
          if (sumWork < 1e-18) continue;
          const scale = dE / sumWork;
          let wx = 0, wy = 0, wz = 0;
          for (let a = 0; a < FCC_SYS.length; a++) {
            const dGam = rates[a] * scale;
            const c = U.vecCross(FCC_SYS[a].m, FCC_SYS[a].s);
            wx += 0.5 * dGam * c[0];
            wy += 0.5 * dGam * c[1];
            wz += 0.5 * dGam * c[2];
          }
          // Q_new = Q * R(-dTheta_c) rotates tensile axis t_c toward active slip direction s
          Q = U.mat3Mul(Q, rodriguesMat([-wx, -wy, -wz]));
        }
        rotated.push(Q);
      }
      return rotated;
    }

    // Precompute Taylor & Sachs macroscopic curves once (fast & exact)
    const EPS_GRID = [];
    const TAYLOR_CURVE = [];
    const SACHS_CURVE = [];
    for (let i = 0; i <= 24; i++) {
      const e = (0.45 * i) / 24;
      EPS_GRID.push(e);
      if (i === 0) {
        TAYLOR_CURVE.push([0, 0]);
        SACHS_CURVE.push([0, 0]);
      } else {
        TAYLOR_CURVE.push([e * 100, solveAggregateAtStrain(e, 0).barSig]);
        SACHS_CURVE.push([e * 100, solveAggregateAtStrain(e, 1).barSig]);
      }
    }

    function drawPoleFigure(ctx, box, pal, eps) {
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x, box.y, box.w, box.h);

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('{111} Pole Figure (TD/ND)', box.x + 10, box.y + 8);

      const cx = box.x + box.w * 0.5;
      const cy = box.y + box.h * 0.53;
      const rad = Math.min(box.w * 0.35, (box.h - 82) * 0.43);

      // Stereographic projection circle & 54.7 deg <100> fiber ring
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();

      const r54 = rad * Math.tan((54.7356 * Math.PI) / 360);
      ctx.save();
      ctx.strokeStyle = U.withAlpha(pal.teal, 0.55);
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, r54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Crosshairs
      U.drawDashed(ctx, cx - rad, cy, cx + rad, cy, pal.grid, [3, 4], 1.1);
      U.drawDashed(ctx, cx, cy - rad, cx, cy + rad, pal.grid, [3, 4], 1.1);

      // Center <111> fiber target marker
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.stroke();

      // Project all 24 * 4 = 96 {111} poles (initial ghost + deformed active)
      const rotMats = rotateGrainsToStrain(eps);
      for (let g = 0; g < GRAINS.length; g++) {
        const Q0 = GRAINS[g].Q0;
        const Q1 = rotMats[g];
        for (let p = 0; p < 4; p++) {
          const p0 = U.mat3Vec(Q0, FCC_111_POLES[p]);
          const s0 = p0[2] < 0 ? -1 : 1;
          const x0 = cx + rad * ((s0 * p0[0]) / (1 + s0 * p0[2]));
          const y0 = cy - rad * ((s0 * p0[1]) / (1 + s0 * p0[2]));

          const p1 = U.mat3Vec(Q1, FCC_111_POLES[p]);
          const s1 = p1[2] < 0 ? -1 : 1;
          const x1 = cx + rad * ((s1 * p1[0]) / (1 + s1 * p1[2]));
          const y1 = cy - rad * ((s1 * p1[1]) / (1 + s1 * p1[2]));

          // Motion trail from initial to deformed pole
          ctx.strokeStyle = U.withAlpha(pal.textMuted, 0.25);
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();

          // Color poles clustering near <111> center vs 54.7 deg <100> ring
          const distR = Math.hypot(x1 - cx, y1 - cy) / rad;
          const nearCenter = distR < 0.26;
          ctx.fillStyle = nearCenter ? pal.cardinal : pal.blue;
          ctx.beginPath();
          ctx.arc(x1, y1, nearCenter ? 3.8 : 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      U.drawLabelPill(ctx, '<111> center + <100> ring', cx, box.y + box.h - 17, pal, {
        color: pal.teal,
        clampTo: box
      });
      ctx.restore();
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 320, { breakpoint: 540, minH: 520 });
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      U.clearCanvas(ctx, w, h, pal);

      // Compute active VPSC macroscopic curve and live grain states at state.eps
      const vpscCurve = [[0, 0]];
      for (let i = 1; i < EPS_GRID.length; i++) {
        vpscCurve.push([EPS_GRID[i] * 100, solveAggregateAtStrain(EPS_GRID[i], state.nEff).barSig]);
      }

      const curVpsc = solveAggregateAtStrain(state.eps, state.nEff);
      const curTaylor = solveAggregateAtStrain(state.eps, 0);
      const curSachs = solveAggregateAtStrain(state.eps, 1);

      // Effective aggregate Taylor factor M_VPSC
      const mVpscAvg = (1 - state.nEff) * AVG_M_TAYLOR + state.nEff * AVG_M_SACHS;
      let sumSq = 0;
      for (let i = 0; i < curVpsc.states.length; i++) {
        const ds = curVpsc.states[i].sig - curVpsc.barSig;
        sumSq += ds * ds;
      }
      const cvPct = curVpsc.barSig > 1e-4 ? (100 * Math.sqrt(sumSq / curVpsc.states.length)) / curVpsc.barSig : 0;

      dom.readouts.mTaylor.val.textContent = U.fmt(AVG_M_TAYLOR, 2);
      dom.readouts.mVpsc.val.textContent = U.fmt(mVpscAvg, 2);
      dom.readouts.mSachs.val.textContent = U.fmt(AVG_M_SACHS, 2);
      dom.readouts.scatter.val.textContent = U.fmt(cvPct, 1) + '% CV';

      const schemeLabel = state.nEff <= 0.05 ? 'Taylor (Secant)'
        : (state.nEff >= 0.95 ? 'Sachs (Tangent)' : 'VPSC (n=' + U.fmt(state.nEff, 2) + ')');
      statusBadge.textContent = schemeLabel;

      const dual = w >= 540;
      let leftBox, rightBox;
      if (dual) {
        const splitX = Math.floor(w * 0.50);
        leftBox = { x: 60, y: 36, w: Math.max(150, splitX - 82), h: Math.max(130, h - 86) };
        rightBox = state.mode === 'texture'
          ? { x: splitX + 8, y: 12, w: w - splitX - 18, h: h - 24 }
          : { x: splitX + 60, y: 36, w: Math.max(150, w - splitX - 82), h: Math.max(130, h - 86) };
      } else {
        const splitY = Math.floor(h * 0.48);
        leftBox = { x: 60, y: 36, w: Math.max(160, w - 84), h: Math.max(110, splitY - 82) };
        rightBox = state.mode === 'texture'
          ? { x: 12, y: splitY + 8, w: w - 24, h: h - splitY - 18 }
          : { x: 60, y: splitY + 36, w: Math.max(160, w - 84), h: Math.max(110, h - splitY - 84) };
      }

      // Left Panel: Macroscopic stress-strain curves (Taylor, VPSC, Sachs)
      const yMaxSig = 550;
      U.drawPlotAxes(ctx, leftBox, pal, {
        xMin: 0,
        xMax: 45,
        yMin: 0,
        yMax: yMaxSig,
        xTicks: leftBox.w < 220 ? 3 : 5,
        yTicks: leftBox.h < 150 ? 3 : 4,
        xDigits: 0,
        yDigits: 0,
        title: 'Macro σ̄(ε)',
        xLabel: 'Strain ε (%)',
        yLabel: 'MPa'
      });

      // Shaded envelope between Sachs lower bound & Taylor upper bound
      ctx.save();
      ctx.beginPath();
      ctx.rect(leftBox.x, leftBox.y, leftBox.w, leftBox.h);
      ctx.clip();
      ctx.fillStyle = U.withAlpha(pal.teal, 0.08);
      ctx.beginPath();
      for (let i = 0; i < TAYLOR_CURVE.length; i++) {
        const px = mapX(TAYLOR_CURVE[i][0], leftBox, 0, 45);
        const py = mapY(TAYLOR_CURVE[i][1], leftBox, 0, yMaxSig);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let i = SACHS_CURVE.length - 1; i >= 0; i--) {
        ctx.lineTo(mapX(SACHS_CURVE[i][0], leftBox, 0, 45), mapY(SACHS_CURVE[i][1], leftBox, 0, yMaxSig));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const fadeOther = state.mode === 'vpsc' ? 0.45 : 0.95;
      U.drawPolyline(ctx, TAYLOR_CURVE, leftBox, 0, 45, 0, yMaxSig, U.withAlpha(pal.cardinal, fadeOther), 2.2, [6, 4]);
      U.drawPolyline(ctx, SACHS_CURVE, leftBox, 0, 45, 0, yMaxSig, U.withAlpha(pal.blue, fadeOther), 2.2, [4, 4]);
      U.drawPolyline(ctx, vpscCurve, leftBox, 0, 45, 0, yMaxSig, pal.teal, 2.9);

      const curX = mapX(state.eps * 100, leftBox, 0, 45);
      U.drawDashed(ctx, curX, leftBox.y, curX, leftBox.y + leftBox.h, pal.amber, [4, 4], 1.4);
      ctx.save();
      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(curX, mapY(curVpsc.barSig, leftBox, 0, yMaxSig), 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawLegendBox(
        ctx,
        [
          { label: 'Taylor (upper)', color: pal.cardinal, lw: 2.2, dash: [6, 4] },
          { label: 'VPSC (active)', color: pal.teal, lw: 2.9 },
          { label: 'Sachs (lower)', color: pal.blue, lw: 2.2, dash: [4, 4] }
        ],
        leftBox.x + leftBox.w - 6,
        leftBox.y + leftBox.h - 6,
        pal,
        { align: 'right', valign: 'bottom', clampTo: leftBox }
      );

      // Right Panel: Texture {111} pole figure OR Grain stress-vs-strain partitioning cloud
      if (state.mode === 'texture') {
        drawPoleFigure(ctx, rightBox, pal, state.eps);
      } else {
        let eLo = state.eps * 100 * 0.25;
        let eHi = state.eps * 100 * 1.85;
        curSachs.states.forEach(function (st) {
          const ep = st.eps * 100;
          if (ep < eLo) eLo = ep;
          if (ep > eHi) eHi = ep;
        });
        curVpsc.states.forEach(function (st) {
          const ep = st.eps * 100;
          if (ep < eLo) eLo = ep;
          if (ep > eHi) eHi = ep;
        });
        eLo = Math.max(0, Math.floor(eLo * 0.85));
        eHi = Math.max(eLo + 10, Math.ceil(eHi * 1.08));

        U.drawPlotAxes(ctx, rightBox, pal, {
          xMin: eLo,
          xMax: eHi,
          yMin: 0,
          yMax: yMaxSig,
          xTicks: rightBox.w < 220 ? 3 : 4,
          yTicks: rightBox.h < 150 ? 3 : 4,
          xDigits: 0,
          yDigits: 0,
          title: '24 Grains (σg vs εg)',
          xLabel: 'Grain Strain εg (%)',
          yLabel: 'MPa'
        });

        ctx.save();
        ctx.beginPath();
        ctx.rect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);
        ctx.clip();

        // Reference Taylor vertical line (iso-strain) & Sachs horizontal line (iso-stress)
        if (state.mode === 'bounds') {
          const tx = mapX(state.eps * 100, rightBox, eLo, eHi);
          U.drawDashed(ctx, tx, rightBox.y, tx, rightBox.y + rightBox.h, U.withAlpha(pal.cardinal, 0.45), [5, 4], 1.4);
          curTaylor.states.forEach(function (st) {
            ctx.fillStyle = U.withAlpha(pal.cardinal, 0.55);
            ctx.fillRect(tx - 3, mapY(st.sig, rightBox, 0, yMaxSig) - 3, 6, 6);
          });

          const sy = mapY(curSachs.barSig, rightBox, 0, yMaxSig);
          U.drawDashed(ctx, rightBox.x, sy, rightBox.x + rightBox.w, sy, U.withAlpha(pal.blue, 0.45), [4, 4], 1.4);
          curSachs.states.forEach(function (st) {
            ctx.fillStyle = U.withAlpha(pal.blue, 0.55);
            ctx.beginPath();
            ctx.arc(mapX(st.eps * 100, rightBox, eLo, eHi), sy, 3.2, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // VPSC Eshelby interaction line & active 24-grain cloud
        const mx = mapX(state.eps * 100, rightBox, eLo, eHi);
        const my = mapY(curVpsc.barSig, rightBox, 0, yMaxSig);

        if (state.mode === 'vpsc') {
          ctx.strokeStyle = U.withAlpha(pal.teal, 0.40);
          ctx.lineWidth = 1.2;
          curVpsc.states.forEach(function (st) {
            ctx.beginPath();
            ctx.moveTo(mx, my);
            ctx.lineTo(mapX(st.eps * 100, rightBox, eLo, eHi), mapY(st.sig, rightBox, 0, yMaxSig));
            ctx.stroke();
          });
        }

        curVpsc.states.forEach(function (st) {
          const gx = mapX(st.eps * 100, rightBox, eLo, eHi);
          const gy = mapY(st.sig, rightBox, 0, yMaxSig);
          ctx.fillStyle = pal.teal;
          ctx.beginPath();
          ctx.arc(gx, gy, 4.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.bg;
          ctx.lineWidth = 1;
          ctx.stroke();
        });

        // Macroscopic average crosshair marker
        ctx.fillStyle = pal.amber;
        ctx.fillRect(mx - 5, my - 5, 10, 10);
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(mx - 5, my - 5, 10, 10);
        ctx.restore();

        drawLegendBox(
          ctx,
          state.mode === 'bounds'
            ? [
                { label: 'VPSC grains', color: pal.teal, marker: 'dot' },
                { label: 'Taylor iso-ε', color: pal.cardinal, marker: 'dot' },
                { label: 'Sachs iso-σ', color: pal.blue, marker: 'dot' }
              ]
            : [
                { label: 'VPSC grains', color: pal.teal, marker: 'dot' },
                { label: 'Macro (ε̄, σ̄)', color: pal.amber, marker: 'dot' }
              ],
          rightBox.x + rightBox.w - 6,
          rightBox.y + 6,
          pal,
          { align: 'right', valign: 'top', clampTo: rightBox }
        );
      }
    }

    draw();
    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 14a: Full-Field CPFEM & RVE Stress Heterogeneity ('cpfem-rve-lab')
   * ========================================================================= */
  U.registerLab('cpfem-rve-lab', function (mountEl, api) {
    const GRID_SIZES = [16, 32, 64];
    const state = {
      mode: 'map',
      gridIdx: 1,
      contrast: 4.0
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'grid', label: 'Grid', value: '--' },
        { id: 'maxMean', label: 'Max/Mean σ', value: '--' },
        { id: 'contrast', label: 'Contrast', value: '--' }
      ],
      sliders: [
        {
          id: 'gridIdx',
          label: 'Grid N',
          min: 0,
          max: 2,
          step: 1,
          value: state.gridIdx,
          format: function (v) {
            const n = GRID_SIZES[Math.round(v)] || 32;
            return n + 'x' + n;
          }
        },
        {
          id: 'contrast',
          label: 'Contrast C_hi/C_lo',
          min: 1.5,
          max: 8.0,
          step: 0.25,
          value: state.contrast,
          format: function (v) { return U.fmt(v, 2) + 'x'; }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'map', label: 'Stress Map + PDF' },
        { id: 'zoom', label: 'Zoom Hot Spots' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
        draw();
      }
    );
    const statusBadge = addStatusBadge(dom.toolbar, '14-Grain RVE');

    Object.keys(dom.sliders).forEach(function (key) {
      const s = dom.sliders[key];
      s.input.addEventListener('input', function () {
        const val = parseFloat(s.input.value);
        state[key] = key === 'gridIdx' ? Math.round(val) : val;
        s.valEl.textContent = s.spec.format(state[key]);
        draw();
      });
    });

    // 14 deterministic well-spaced periodic Voronoi grain seeds & relative stiffness weights
    const VORONOI_SEEDS = [
      { x: 0.12, y: 0.15, w: 0.92 },
      { x: 0.39, y: 0.11, w: 0.18 },
      { x: 0.67, y: 0.16, w: 0.78 },
      { x: 0.90, y: 0.21, w: 0.34 },
      { x: 0.23, y: 0.38, w: 0.08 },
      { x: 0.52, y: 0.36, w: 0.96 },
      { x: 0.78, y: 0.44, w: 0.46 },
      { x: 0.08, y: 0.58, w: 0.70 },
      { x: 0.36, y: 0.62, w: 0.85 },
      { x: 0.61, y: 0.64, w: 0.14 },
      { x: 0.89, y: 0.70, w: 0.88 },
      { x: 0.19, y: 0.84, w: 0.26 },
      { x: 0.48, y: 0.87, w: 0.55 },
      { x: 0.76, y: 0.90, w: 0.04 }
    ];

    const rveCache = {};

    function solvePeriodicRve(gridN, contrast) {
      const M = Math.min(Math.max(gridN, 16), 64);
      const cacheKey = M + '_' + contrast.toFixed(2);
      if (rveCache[cacheKey]) return rveCache[cacheKey];

      const total = M * M;
      const grainId = new Int16Array(total);
      const C = new Float64Array(total);

      // Assign periodic Voronoi grain IDs and stiffness values
      for (let j = 0; j < M; j++) {
        const y = (j + 0.5) / M;
        for (let i = 0; i < M; i++) {
          const x = (i + 0.5) / M;
          let bestK = 0;
          let bestD2 = 1e9;
          for (let k = 0; k < VORONOI_SEEDS.length; k++) {
            let dx = Math.abs(x - VORONOI_SEEDS[k].x);
            let dy = Math.abs(y - VORONOI_SEEDS[k].y);
            if (dx > 0.5) dx = 1 - dx;
            if (dy > 0.5) dy = 1 - dy;
            const d2 = dx * dx + dy * dy;
            if (d2 < bestD2) {
              bestD2 = d2;
              bestK = k;
            }
          }
          const idx = j * M + i;
          grainId[idx] = bestK;
          C[idx] = Math.pow(contrast, VORONOI_SEEDS[bestK].w - 0.5);
        }
      }

      // Solve 2D periodic equilibrium div(C * (e_x + grad u_tilde)) = 0
      // using harmonic face conductances + Red-Black SOR (45 iterations)
      const u = new Float64Array(total);
      const cxFace = new Float64Array(total); // face between (i,j) and (i+1,j)
      const cyFace = new Float64Array(total); // face between (i,j) and (i,j+1)

      for (let j = 0; j < M; j++) {
        const jp = (j + 1) % M;
        for (let i = 0; i < M; i++) {
          const ip = (i + 1) % M;
          const idx = j * M + i;
          const c0 = C[idx];
          const cR = C[j * M + ip];
          const cU = C[jp * M + i];
          cxFace[idx] = (2 * c0 * cR) / (c0 + cR);
          cyFace[idx] = (2 * c0 * cU) / (c0 + cU);
        }
      }

      const hStep = 1.0 / M;
      const omega = 1.52;
      for (let it = 0; it < 45; it++) {
        for (let parity = 0; parity < 2; parity++) {
          for (let j = 0; j < M; j++) {
            const jm = (j + M - 1) % M;
            const jp = (j + 1) % M;
            for (let i = (j + parity) & 1; i < M; i += 2) {
              const im = (i + M - 1) % M;
              const ip = (i + 1) % M;
              const idx = j * M + i;
              const cE = cxFace[idx];
              const cW = cxFace[j * M + im];
              const cN = cyFace[idx];
              const cS = cyFace[jm * M + i];
              const rhs = hStep * (cW - cE);
              const uGS = (cE * u[j * M + ip] + cW * u[j * M + im] + cN * u[jp * M + i] + cS * u[jm * M + i] + rhs) / (cE + cW + cN + cS);
              u[idx] = u[idx] + omega * (uGS - u[idx]);
            }
          }
        }
      }

      // Compute stress field magnitude sigma_eq / <sigma>
      const sig = new Float64Array(total);
      let sumSig = 0;
      for (let j = 0; j < M; j++) {
        const jm = (j + M - 1) % M;
        const jp = (j + 1) % M;
        for (let i = 0; i < M; i++) {
          const im = (i + M - 1) % M;
          const ip = (i + 1) % M;
          const idx = j * M + i;
          const dudx = (u[j * M + ip] - u[j * M + im]) / (2 * hStep);
          const dudy = (u[jp * M + i] - u[jm * M + i]) / (2 * hStep);
          const sVal = C[idx] * Math.hypot(1.0 + dudx, 1.35 * dudy);
          sig[idx] = sVal;
          sumSig += sVal;
        }
      }
      const meanSig = Math.max(sumSig / total, 1e-12);
      let maxNorm = 0;
      let minNorm = 1e9;
      let maxI = 0;
      let maxJ = 0;
      for (let j = 0; j < M; j++) {
        for (let i = 0; i < M; i++) {
          const idx = j * M + i;
          const v = sig[idx] / meanSig;
          sig[idx] = v;
          if (v > maxNorm) {
            maxNorm = v;
            maxI = i;
            maxJ = j;
          }
          if (v < minNorm) minNorm = v;
        }
      }

      // Build 20-bin histogram on [0.2, max(2.4, maxNorm)]
      const histMax = Math.max(2.4, Math.ceil(maxNorm * 4) / 4);
      const nBins = 20;
      const bins = new Float64Array(nBins);
      for (let idx = 0; idx < total; idx++) {
        const b = U.clamp(Math.floor(((sig[idx] - 0.2) / (histMax - 0.2)) * nBins), 0, nBins - 1);
        bins[b] += 1;
      }
      let peakBin = 0;
      for (let b = 0; b < nBins; b++) {
        bins[b] /= total;
        if (bins[b] > peakBin) peakBin = bins[b];
      }

      const res = {
        M: M,
        grainId: grainId,
        sig: sig,
        minNorm: minNorm,
        maxNorm: maxNorm,
        maxI: maxI,
        maxJ: maxJ,
        bins: bins,
        histMax: histMax,
        peakBin: peakBin
      };
      rveCache[cacheKey] = res;
      return res;
    }

    function drawColorbar(ctx, cbX, rveY, rveSize, sLo, sHi, pal) {
      const cbW = 14;
      const cbSteps = 48;
      for (let k = 0; k < cbSteps; k++) {
        const frac = 1 - k / (cbSteps - 1);
        ctx.fillStyle = U.stressHeatColor(frac, pal, 0.95);
        ctx.fillRect(cbX, rveY + (rveSize * k) / cbSteps, cbW, Math.ceil(rveSize / cbSteps) + 1);
      }
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(cbX, rveY, cbW, rveSize);

      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(U.fmt(sHi, 1), cbX + cbW + 6, rveY);
      ctx.textBaseline = 'middle';
      ctx.fillText('1.0', cbX + cbW + 6, rveY + rveSize * (1 - (1.0 - sLo) / (sHi - sLo)));
      ctx.textBaseline = 'bottom';
      ctx.fillText(U.fmt(sLo, 1), cbX + cbW + 6, rveY + rveSize);
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 320, { breakpoint: 540, minH: 500 });
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      U.clearCanvas(ctx, w, h, pal);

      const nSide = GRID_SIZES[state.gridIdx] || 32;
      const rve = solvePeriodicRve(nSide, state.contrast);
      const isZoom = state.mode === 'zoom';

      dom.readouts.grid.val.textContent = rve.M + 'x' + rve.M;
      dom.readouts.maxMean.val.textContent = U.fmt(rve.maxNorm, 2) + 'x';
      dom.readouts.contrast.val.textContent = U.fmt(state.contrast, 2) + 'x';
      statusBadge.textContent = isZoom
        ? 'Hot Spot ' + U.fmt(rve.maxNorm, 2) + 'x'
        : '14-Grain RVE';

      const dual = w >= 540;
      let rveSize, rveX, rveY, rightBox;
      if (dual) {
        const leftAvailW = Math.floor(w * 0.50) - 66;
        const leftAvailH = h - 54;
        rveSize = Math.max(140, Math.min(leftAvailW, leftAvailH));
        rveX = 14;
        rveY = Math.round(32 + (leftAvailH - rveSize) * 0.5);
        const rightStart = rveX + rveSize + 68;
        rightBox = {
          x: rightStart + 44,
          y: 36,
          w: Math.max(130, w - (rightStart + 44) - 20),
          h: Math.max(130, h - 86)
        };
      } else {
        const topH = Math.floor(h * 0.52);
        rveSize = Math.max(140, Math.min(w - 96, topH - 44));
        rveX = Math.round((w - rveSize - 60) * 0.5);
        rveY = 32;
        rightBox = {
          x: 62,
          y: topH + 34,
          w: Math.max(160, w - 86),
          h: Math.max(110, h - topH - 82)
        };
      }

      const M = rve.M;
      const sLo = 0.35;
      const sHi = Math.max(1.8, rve.maxNorm);

      if (!isZoom) {
        // Mode 1: Full Periodic 14-Grain RVE Stress Map + Stress Tail PDF
        ctx.save();
        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Periodic RVE σ / <σ>', rveX, rveY - 8);

        const cellW = rveSize / M;
        for (let j = 0; j < M; j++) {
          const py = rveY + j * cellW;
          for (let i = 0; i < M; i++) {
            const px = rveX + i * cellW;
            const tNorm = (rve.sig[j * M + i] - sLo) / (sHi - sLo);
            ctx.fillStyle = U.stressHeatColor(tNorm, pal, 0.94);
            ctx.fillRect(px, py, Math.ceil(cellW), Math.ceil(cellW));
          }
        }

        // Crisp grain boundary overlay
        ctx.strokeStyle = U.withAlpha(pal.bg, 0.85);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let j = 0; j < M; j++) {
          for (let i = 0; i < M; i++) {
            const g0 = rve.grainId[j * M + i];
            const gR = rve.grainId[j * M + ((i + 1) % M)];
            const gD = rve.grainId[((j + 1) % M) * M + i];
            if (i < M - 1 && g0 !== gR) {
              const bx = rveX + (i + 1) * cellW;
              ctx.moveTo(bx, rveY + j * cellW);
              ctx.lineTo(bx, rveY + (j + 1) * cellW);
            }
            if (j < M - 1 && g0 !== gD) {
              const by = rveY + (j + 1) * cellW;
              ctx.moveTo(rveX + i * cellW, by);
              ctx.lineTo(rveX + (i + 1) * cellW, by);
            }
          }
        }
        ctx.stroke();

        // Subtle hot-spot square locator around peak voxel
        const pkX = rveX + (rve.maxI + 0.5) * cellW;
        const pkY = rveY + (rve.maxJ + 0.5) * cellW;
        const retHalf = Math.max(6, Math.min(12, cellW * 1.4));
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(
          U.clamp(pkX - retHalf, rveX + 2, rveX + rveSize - 2 * retHalf - 2),
          U.clamp(pkY - retHalf, rveY + 2, rveY + rveSize - 2 * retHalf - 2),
          2 * retHalf,
          2 * retHalf
        );

        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(rveX, rveY, rveSize, rveSize);
        drawColorbar(ctx, rveX + rveSize + 12, rveY, rveSize, sLo, sHi, pal);
        ctx.restore();

        // Right Panel: Stress Tail PDF histogram P(sigma / <sigma>)
        const pMax = Math.max(0.20, Math.ceil(rve.peakBin * 1.2 * 20) / 20);
        U.drawPlotAxes(ctx, rightBox, pal, {
          xMin: 0.2,
          xMax: rve.histMax,
          yMin: 0,
          yMax: pMax * 100,
          xTicks: rightBox.w < 190 ? 3 : 4,
          yTicks: 4,
          xDigits: 1,
          yDigits: 0,
          title: 'Stress Tail PDF',
          xLabel: 'Local σ / <σ>',
          yLabel: '%'
        });

        const nBins = rve.bins.length;
        const binSpan = (rve.histMax - 0.2) / nBins;
        ctx.save();
        ctx.beginPath();
        ctx.rect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);
        ctx.clip();
        for (let b = 0; b < nBins; b++) {
          const sCenter = 0.2 + (b + 0.5) * binSpan;
          const x0 = mapX(0.2 + b * binSpan, rightBox, 0.2, rve.histMax);
          const x1 = mapX(0.2 + (b + 1) * binSpan, rightBox, 0.2, rve.histMax);
          const yTop = mapY(rve.bins[b] * 100, rightBox, 0, pMax * 100);
          const tNorm = (sCenter - sLo) / (sHi - sLo);
          ctx.fillStyle = U.stressHeatColor(tNorm, pal, 0.85);
          ctx.fillRect(x0 + 1, yTop, Math.max(1, x1 - x0 - 2), rightBox.y + rightBox.h - yTop);
        }
        ctx.restore();

        const meanX = mapX(1.0, rightBox, 0.2, rve.histMax);
        U.drawDashed(ctx, meanX, rightBox.y, meanX, rightBox.y + rightBox.h, pal.text, [4, 4], 1.4);
        U.drawLabelPill(ctx, 'Hot spot ' + U.fmt(rve.maxNorm, 2) + 'x', rightBox.x + rightBox.w - 6, rightBox.y + 18, pal, {
          color: pal.cardinal,
          align: 'right',
          clampTo: rightBox
        });
      } else {
        // Mode 2: Periodic Hot-Spot Magnification + Horizontal GB Stress Line-Cut Profile
        const halfWin = Math.max(4, Math.round(M * 0.21));
        const win = 2 * halfWin + 1;
        const cellW = rveSize / win;

        ctx.save();
        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Hot-Spot Zoom σ / <σ>', rveX, rveY - 8);

        // Draw wrapped local cells centered on peak (maxI, maxJ)
        for (let dj = -halfWin; dj <= halfWin; dj++) {
          const gj = ((rve.maxJ + dj) % M + M) % M;
          const py = rveY + (dj + halfWin) * cellW;
          for (let di = -halfWin; di <= halfWin; di++) {
            const gi = ((rve.maxI + di) % M + M) % M;
            const px = rveX + (di + halfWin) * cellW;
            const tNorm = (rve.sig[gj * M + gi] - sLo) / (sHi - sLo);
            ctx.fillStyle = U.stressHeatColor(tNorm, pal, 0.95);
            ctx.fillRect(px, py, Math.ceil(cellW), Math.ceil(cellW));
          }
        }

        // Grain boundaries inside magnified window
        ctx.strokeStyle = U.withAlpha(pal.bg, 0.90);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let dj = -halfWin; dj <= halfWin; dj++) {
          const gj = ((rve.maxJ + dj) % M + M) % M;
          const gjD = ((rve.maxJ + dj + 1) % M + M) % M;
          for (let di = -halfWin; di <= halfWin; di++) {
            const gi = ((rve.maxI + di) % M + M) % M;
            const giR = ((rve.maxI + di + 1) % M + M) % M;
            const g0 = rve.grainId[gj * M + gi];
            if (di < halfWin && g0 !== rve.grainId[gj * M + giR]) {
              const bx = rveX + (di + halfWin + 1) * cellW;
              ctx.moveTo(bx, rveY + (dj + halfWin) * cellW);
              ctx.lineTo(bx, rveY + (dj + halfWin + 1) * cellW);
            }
            if (dj < halfWin && g0 !== rve.grainId[gjD * M + gi]) {
              const by = rveY + (dj + halfWin + 1) * cellW;
              ctx.moveTo(rveX + (di + halfWin) * cellW, by);
              ctx.lineTo(rveX + (di + halfWin + 1) * cellW, by);
            }
          }
        }
        ctx.stroke();

        // Horizontal scan line through peak voxel center
        const scanY = rveY + (halfWin + 0.5) * cellW;
        U.drawDashed(ctx, rveX, scanY, rveX + rveSize, scanY, pal.text, [5, 4], 1.5);

        // Crisp target frame on center peak voxel
        const ctrX = rveX + halfWin * cellW;
        const ctrY = rveY + halfWin * cellW;
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 2.0;
        ctx.strokeRect(ctrX, ctrY, cellW, cellW);

        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(rveX, rveY, rveSize, rveSize);
        drawColorbar(ctx, rveX + rveSize + 12, rveY, rveSize, sLo, sHi, pal);
        ctx.restore();

        // Right Panel: 1D Stress Line-Cut Profile across the hot spot and grain boundaries
        const xSpan = halfWin / M;
        const yMax = Math.max(2.2, Math.ceil(rve.maxNorm * 1.22 * 2) / 2);

        U.drawPlotAxes(ctx, rightBox, pal, {
          xMin: -xSpan,
          xMax: xSpan,
          yMin: 0,
          yMax: yMax,
          xTicks: rightBox.w < 260 ? 2 : 4,
          yTicks: 4,
          xDigits: 2,
          yDigits: 1,
          title: 'GB Stress Cut',
          xLabel: 'Offset Δx / L',
          yLabel: 'σ / <σ>'
        });

        const profPts = [];
        const gbXs = [];
        for (let di = -halfWin; di <= halfWin; di++) {
          const gi = ((rve.maxI + di) % M + M) % M;
          const sVal = rve.sig[rve.maxJ * M + gi];
          profPts.push([di / M, sVal]);
          if (di < halfWin) {
            const giR = ((rve.maxI + di + 1) % M + M) % M;
            if (rve.grainId[rve.maxJ * M + gi] !== rve.grainId[rve.maxJ * M + giR]) {
              gbXs.push((di + 0.5) / M);
            }
          }
        }

        // Subtle vertical dashed lines at grain-boundary crossings along the cut
        for (let k = 0; k < gbXs.length; k++) {
          const gx = mapX(gbXs[k], rightBox, -xSpan, xSpan);
          U.drawDashed(ctx, gx, rightBox.y, gx, rightBox.y + rightBox.h, pal.blue, [3, 4], 1.2);
        }

        // Mean macroscopic stress line σ / <σ> = 1.0
        const yMean = mapY(1.0, rightBox, 0, yMax);
        U.drawDashed(ctx, rightBox.x, yMean, rightBox.x + rightBox.w, yMean, pal.textMuted, [5, 4], 1.4);

        // Shaded profile fill + crisp polyline
        ctx.save();
        ctx.beginPath();
        ctx.rect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);
        ctx.clip();
        ctx.fillStyle = U.withAlpha(pal.cardinal, 0.14);
        ctx.beginPath();
        ctx.moveTo(mapX(profPts[0][0], rightBox, -xSpan, xSpan), rightBox.y + rightBox.h);
        for (let i = 0; i < profPts.length; i++) {
          ctx.lineTo(mapX(profPts[i][0], rightBox, -xSpan, xSpan), mapY(profPts[i][1], rightBox, 0, yMax));
        }
        ctx.lineTo(mapX(profPts[profPts.length - 1][0], rightBox, -xSpan, xSpan), rightBox.y + rightBox.h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        U.drawPolyline(ctx, profPts, rightBox, -xSpan, xSpan, 0, yMax, pal.cardinal, 2.6);

        // Peak hot-spot dot at Δx = 0
        const px0 = mapX(0, rightBox, -xSpan, xSpan);
        const py0 = mapY(rve.maxNorm, rightBox, 0, yMax);
        ctx.save();
        ctx.fillStyle = pal.cardinal;
        ctx.beginPath();
        ctx.arc(px0, py0, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();

        U.drawLabelPill(ctx, 'Peak ' + U.fmt(rve.maxNorm, 2) + 'x', rightBox.x + rightBox.w - 6, rightBox.y + 18, pal, {
          color: pal.cardinal,
          align: 'right',
          clampTo: rightBox
        });
      }
    }

    draw();
    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 14b: FFT Spectral Solver & O(N log N) Scaling ('fft-scaling-lab')
   * ========================================================================= */
  U.registerLab('fft-scaling-lab', function (mountEl, api) {
    const GRID_SIZES = [16, 32, 64, 128, 256];
    const state = {
      mode: 'time',
      gridIdx: 2,
      contrast: 4.0
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'voxels', label: 'Voxels N^3', value: '--' },
        { id: 'speedup', label: 'FFT Speedup', value: '--' },
        { id: 'memSaved', label: 'Memory Saved', value: '--' }
      ],
      sliders: [
        {
          id: 'gridIdx',
          label: 'Grid N',
          min: 0,
          max: 4,
          step: 1,
          value: state.gridIdx,
          format: function (v) {
            const n = GRID_SIZES[Math.round(v)] || 64;
            return n + '³';
          }
        },
        {
          id: 'contrast',
          label: 'Contrast C_hi/C_lo',
          min: 1.5,
          max: 8.0,
          step: 0.25,
          value: state.contrast,
          format: function (v) { return U.fmt(v, 2) + 'x'; }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'time', label: 'Wall Time' },
        { id: 'memory', label: 'Memory Footprint' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
        draw();
      }
    );
    const statusBadge = addStatusBadge(dom.toolbar, 'O(M log M)');

    Object.keys(dom.sliders).forEach(function (key) {
      const s = dom.sliders[key];
      s.input.addEventListener('input', function () {
        const val = parseFloat(s.input.value);
        state[key] = key === 'gridIdx' ? Math.round(val) : val;
        s.valEl.textContent = s.spec.format(state[key]);
        draw();
      });
    });

    function computeScaling(nSide, contrast) {
      const vox = nSide * nSide * nSide;
      const ref = 32 * 32 * 32;
      const r = vox / ref;
      const sqrtC = Math.sqrt(contrast);

      // Wall time per loading step (seconds):
      // DAMASK FFT: O(M log M), Krylov iterations scale weakly as sqrt(contrast)
      // Iterative CPFEM (AMG/ILU-CG on 3D Hex8): O(M^1.33)
      // Direct CPFEM (3D nested-dissection sparse LU): O(N^6) = O(M^2)
      const cFft = 1 + 0.14 * sqrtC;
      const cFem = 1 + 0.08 * sqrtC;
      const tFft = 0.36 * r * (Math.log2(vox) / Math.log2(ref)) * cFft;
      const tFemIt = 5.4 * Math.pow(r, 1.33) * cFem;
      const tFemDir = 82.0 * Math.pow(r, 2.0);

      // Double-precision memory footprint (GB):
      // Matrix-free FFT: O(M) field tensors + slip state + Krylov work arrays (~640 B/vox)
      // Iterative CPFEM: O(M) assembled CSR stiffness (243 nnz/elem * 12 B) + AMG/ILU + 8 GP states
      // Direct CPFEM: O(N^4) = O(M^1.33) 3D nested-dissection sparse LU fill-in (~600 N^4 B)
      const bFft = 640 * (1 + 0.04 * sqrtC);
      const bFemIt = 2916 * (1 + 1.7 * (1 + 0.05 * sqrtC)) + 2548;
      const memFft = (vox * bFft) / 1e9;
      const memFemIt = (vox * bFemIt) / 1e9;
      const memFemDir = memFemIt + (600 * nSide * vox) / 1e9;

      return {
        vox: vox,
        fft: tFft,
        femIt: tFemIt,
        femDir: tFemDir,
        memFft: memFft,
        memFemIt: memFemIt,
        memFemDir: memFemDir
      };
    }

    function fmtPow10(v) {
      const iv = Math.round(v);
      const supMap = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸' };
      return '10' + String(iv).split('').map(function (ch) { return supMap[ch] || ch; }).join('');
    }

    function fmtMem(gb) {
      if (gb >= 1000) return U.fmt(gb / 1000, 1) + ' TB';
      if (gb >= 10) return U.fmt(gb, 0) + ' GB';
      if (gb >= 1) return U.fmt(gb, 1) + ' GB';
      return U.fmt(gb * 1000, 0) + ' MB';
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 320);
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      U.clearCanvas(ctx, w, h, pal);

      const nSide = GRID_SIZES[state.gridIdx] || 64;
      const sc = computeScaling(nSide, state.contrast);
      const speedup = sc.femIt / sc.fft;
      const memRatio = sc.memFemIt / sc.memFft;
      const memSavedPct = 100 * (1 - sc.memFft / sc.memFemIt);
      const memSavedGb = sc.memFemIt - sc.memFft;
      const isMem = state.mode === 'memory';

      dom.readouts.voxels.val.textContent = sc.vox >= 1e6
        ? U.fmt(sc.vox / 1e6, 2) + 'M'
        : sc.vox.toLocaleString();
      dom.readouts.speedup.val.textContent = U.fmt(speedup, 1) + 'x';
      dom.readouts.memSaved.val.textContent = Math.round(memSavedPct) + '% (' + fmtMem(memSavedGb) + ')';

      statusBadge.textContent = isMem
        ? 'FFT ' + U.fmt(memRatio, 1) + 'x Less RAM'
        : 'FFT ' + U.fmt(speedup, 1) + 'x vs Iter. FEM';

      const xMin = 3.0; // log10(N^3): 10^3 to 10^8
      const xMax = 8.0;
      const yMin = isMem ? -3.0 : -2.0;
      const yMax = isMem ? 5.0 : 6.0;
      const box = { x: 68, y: 36, w: Math.max(180, w - 94), h: Math.max(150, h - 86) };

      U.drawPlotAxes(ctx, box, pal, {
        xMin: xMin,
        xMax: xMax,
        yMin: yMin,
        yMax: yMax,
        xTicks: 5,
        yTicks: 4,
        xFmt: fmtPow10,
        yFmt: fmtPow10,
        title: isMem ? '3D RVE Memory Footprint' : '3D RVE Runtime Scaling',
        xLabel: 'Total Voxels M = N³',
        yLabel: isMem ? 'RAM (GB)' : 'Time (s)'
      });

      const fftPts = [];
      const femItPts = [];
      const femDirPts = [];
      for (let i = 0; i <= 48; i++) {
        const nVal = Math.pow(2, 3.6 + (4.8 * i) / 48);
        const s = computeScaling(nVal, state.contrast);
        const lx = Math.log10(s.vox);
        if (isMem) {
          fftPts.push([lx, Math.log10(s.memFft)]);
          femItPts.push([lx, Math.log10(s.memFemIt)]);
          femDirPts.push([lx, Math.log10(s.memFemDir)]);
        } else {
          fftPts.push([lx, Math.log10(s.fft)]);
          femItPts.push([lx, Math.log10(s.femIt)]);
          femDirPts.push([lx, Math.log10(s.femDir)]);
        }
      }

      if (isMem) {
        // 64 GB Workstation / GPU node RAM reference line
        const y64 = mapY(Math.log10(64), box, yMin, yMax);
        U.drawDashed(ctx, box.x, y64, box.x + box.w, y64, pal.textMuted, [5, 5], 1.3);
        ctx.save();
        ctx.font = U.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const labelY = Math.max(y64 + 5, box.y + 88);
        ctx.fillText('64 GB Node RAM', box.x + 10, labelY);
        ctx.restore();
      }

      U.drawPolyline(ctx, femDirPts, box, xMin, xMax, yMin, yMax, pal.cardinal, 2.3, [6, 4]);
      U.drawPolyline(ctx, femItPts, box, xMin, xMax, yMin, yMax, pal.amber, 2.5);
      U.drawPolyline(ctx, fftPts, box, xMin, xMax, yMin, yMax, pal.teal, 2.9);

      // Live vertical cursor at selected N^3
      const curLx = Math.log10(sc.vox);
      const cx = mapX(curLx, box, xMin, xMax);
      U.drawDashed(ctx, cx, box.y, cx, box.y + box.h, pal.blue, [4, 4], 1.6);

      const yFft = mapY(Math.log10(isMem ? sc.memFft : sc.fft), box, yMin, yMax);
      const yFem = mapY(Math.log10(isMem ? sc.memFemIt : sc.femIt), box, yMin, yMax);

      // Vertical gap highlight between Iter. CPFEM and DAMASK FFT
      ctx.save();
      ctx.strokeStyle = U.withAlpha(pal.teal, 0.72);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, yFem);
      ctx.lineTo(cx, yFft);
      ctx.stroke();

      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(cx, yFft, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(cx, yFem, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      const pillText = isMem
        ? 'N=' + nSide + ': ' + fmtMem(sc.memFft) + ' vs ' + fmtMem(sc.memFemIt)
        : 'N=' + nSide + ': ' + U.fmt(speedup, 1) + 'x faster';
      const placeRight = cx < box.x + box.w * 0.56;
      const pillX = placeRight ? cx + 10 : cx - 10;
      let pillY = 0.5 * (yFft + yFem);
      // Guard against top-left legend overlap on compact stages
      if (!placeRight && pillY < box.y + 96) {
        pillY = Math.max(pillY, box.y + 98);
      }

      U.drawLabelPill(ctx, pillText, pillX, pillY, pal, {
        color: pal.teal,
        align: placeRight ? 'left' : 'right',
        clampTo: box,
        clampPad: 6
      });

      drawLegendBox(
        ctx,
        isMem
          ? [
              { label: 'Direct CPFEM O(M^1.33)', color: pal.cardinal, lw: 2.3, dash: [6, 4] },
              { label: 'Iter. CPFEM (CSR)', color: pal.amber, lw: 2.5 },
              { label: 'Matrix-Free FFT O(M)', color: pal.teal, lw: 2.9 }
            ]
          : [
              { label: 'Direct CPFEM O(M²)', color: pal.cardinal, lw: 2.3, dash: [6, 4] },
              { label: 'Iter. CPFEM O(M^1.33)', color: pal.amber, lw: 2.5 },
              { label: 'DAMASK FFT O(M log M)', color: pal.teal, lw: 2.9 }
            ],
        box.x + 8,
        box.y + 8,
        pal,
        { align: 'left', valign: 'top', clampTo: box }
      );
    }

    draw();
    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 15: Constitutive Time Integration & Stiffness Stability ('cp-integrator-lab')
   * ========================================================================= */
  U.registerLab('cp-integrator-lab', function (mountEl, api) {
    const state = {
      mode: 'stress',
      dEps: 0.015,
      nExp: 20
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'expStatus', label: 'Explicit Status', value: '--' },
        { id: 'impErr', label: 'Implicit Err', value: '--' },
        { id: 'nIters', label: 'Newton Iters', value: '--' },
        { id: 'stiff', label: 'Stiffness n', value: '--' }
      ],
      sliders: [
        {
          id: 'dEps',
          label: 'Strain step Δε',
          min: 0.002,
          max: 0.040,
          step: 0.001,
          value: state.dEps,
          format: function (v) { return U.fmt(v * 100, 1) + '%'; }
        },
        {
          id: 'nExp',
          label: 'Rate exp n=1/m',
          min: 5,
          max: 50,
          step: 1,
          value: state.nExp,
          format: function (v) { return String(Math.round(v)); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'stress', label: 'Stress Curve' },
        { id: 'newton', label: 'Newton Convergence' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
        draw();
      }
    );
    const statusBadge = addStatusBadge(dom.toolbar, 'Explicit Blow-Up');

    Object.keys(dom.sliders).forEach(function (key) {
      const s = dom.sliders[key];
      s.input.addEventListener('input', function () {
        const val = parseFloat(s.input.value);
        state[key] = key === 'nExp' ? Math.round(val) : val;
        s.valEl.textContent = s.spec.format(state[key]);
        draw();
      });
    });

    // 1D elastic-viscoplastic constitutive ODE:
    // d sigma / dt = E * (epsDot - gamDot0 * |sigma / g|^n * sgn(sigma))
    const E_MOD = 10000; // MPa
    const G0 = 200; // MPa
    const H_HARD = 350; // MPa
    const EPS_DOT = 1e-3;
    const GAM0 = 1e-3;
    const EPS_END = 0.12;

    function solveImplicitStep(sigK, gK, dEps, nExp, trackHistory) {
      const dt = dEps / EPS_DOT;
      const sigTr = sigK + E_MOD * dEps;
      const coeff = E_MOD * dt * GAM0;

      function evalRes(s) {
        const dGp = (sigTr - s) / E_MOD;
        const g = Math.max(G0 * 0.5, gK + H_HARD * dGp);
        const ratio = Math.max(0, s) / g;
        // Guard against overflow for extreme trial ratios at n=50
        const safeR = Math.min(ratio, Math.pow(1e120, 1 / nExp));
        const powN = Math.pow(safeR, nExp);
        const powNm1 = safeR > 0 ? Math.pow(safeR, nExp - 1) : 0;
        const R = s - sigTr + coeff * powN;
        const dRatioDs = (g + (H_HARD / E_MOD) * Math.max(0, s)) / (g * g);
        const dR = 1 + coeff * nExp * powNm1 * dRatioDs;
        return { R: R, dR: dR, g: g, dGp: dGp };
      }

      // Bracket [0, sigTr]: R(0) = -sigTr < 0 and R(sigTr) > 0 strictly
      let lo = 0;
      let hi = sigTr;
      // Warm initial guess near yield surface prevents 10^25 overflow while exercising real Newton iterations
      let s = sigTr > 1.18 * gK ? 1.18 * gK : sigTr;
      const hist = [];
      let iters = 0;

      for (let k = 0; k < 24; k++) {
        const ev = evalRes(s);
        const normR = Math.abs(ev.R) / G0;
        if (trackHistory) hist.push(Math.max(1e-15, normR));
        if (ev.R < 0) lo = Math.max(lo, s);
        else hi = Math.min(hi, s);
        if (normR < 1e-12) {
          iters = k;
          return { sig: s, g: ev.g, iters: iters, hist: hist };
        }
        let sNext = s - ev.R / ev.dR;
        if (!isFinite(sNext) || sNext <= lo || sNext >= hi) {
          sNext = 0.5 * (lo + hi);
        }
        s = sNext;
        iters = k + 1;
      }
      const fin = evalRes(s);
      return { sig: s, g: fin.g, iters: iters, hist: hist };
    }

    function runIntegrators(dEps, nExp) {
      // 1. Exact fine reference (600 substeps)
      const nRef = 600;
      const deRef = EPS_END / nRef;
      const refPts = [[0, 0]];
      const refSig = new Float64Array(nRef + 1);
      let sR = 0, gR = G0;
      for (let i = 1; i <= nRef; i++) {
        const step = solveImplicitStep(sR, gR, deRef, nExp, false);
        sR = step.sig;
        gR = step.g;
        refSig[i] = sR;
        refPts.push([i * deRef * 100, sR]);
      }

      function interpRef(eps) {
        const f = U.clamp(eps / deRef, 0, nRef);
        const i0 = Math.floor(f);
        const i1 = Math.min(nRef, i0 + 1);
        return U.lerp(refSig[i0], refSig[i1], f - i0);
      }

      // 2. Implicit Backward Euler at user step dEps
      const nSteps = Math.max(3, Math.round(EPS_END / dEps));
      const actualDe = EPS_END / nSteps;
      const impPts = [[0, 0]];
      let sI = 0, gI = G0;
      let maxIters = 0;
      let sqErrSum = 0;
      let bestHist = [1e-1, 1e-3, 1e-6, 1e-13];
      let capturedYieldHist = false;

      for (let i = 1; i <= nSteps; i++) {
        const eps = i * actualDe;
        const isYieldZone = !capturedYieldHist && (sI + E_MOD * actualDe) > G0 * 1.05;
        const step = solveImplicitStep(sI, gI, actualDe, nExp, isYieldZone);
        sI = step.sig;
        gI = step.g;
        if (step.iters > maxIters) maxIters = step.iters;
        if (isYieldZone && step.hist.length >= 2) {
          bestHist = step.hist;
          capturedYieldHist = true;
        }
        impPts.push([eps * 100, sI]);
        const refVal = interpRef(eps);
        const rel = (sI - refVal) / Math.max(refVal, 10);
        sqErrSum += rel * rel;
      }
      const impRmsPct = 100 * Math.sqrt(sqErrSum / nSteps);

      // 3. Explicit Forward Euler at user step dEps
      const expPts = [[0, 0]];
      let sE = 0, gE = G0;
      const dt = actualDe / EPS_DOT;
      let diverged = false;
      let oscCount = 0;
      let prevErrSign = 0;
      let maxExpRelErr = 0;

      for (let i = 1; i <= nSteps; i++) {
        const eps = i * actualDe;
        const ratio = Math.abs(sE) / Math.max(gE, G0 * 0.5);
        let gamDot = 0;
        if (ratio > 0) {
          const logRate = nExp * Math.log(ratio);
          if (logRate > 35) {
            diverged = true;
          } else {
            gamDot = GAM0 * Math.exp(logRate) * (sE >= 0 ? 1 : -1);
          }
        }
        if (diverged) {
          expPts.push([eps * 100, sE >= 0 ? -900 : 900]);
          break;
        }
        const dGp = gamDot * dt;
        const sNext = sE + E_MOD * (actualDe - dGp);
        gE = gE + H_HARD * Math.abs(dGp);
        sE = sNext;

        if (!isFinite(sE) || Math.abs(sE) > 900) {
          diverged = true;
          expPts.push([eps * 100, U.clamp(sE || 900, -900, 900)]);
          break;
        }
        expPts.push([eps * 100, sE]);

        const refVal = interpRef(eps);
        const err = sE - refVal;
        const rel = Math.abs(err) / Math.max(refVal, 10);
        if (rel > maxExpRelErr) maxExpRelErr = rel;
        const errSign = err > 4 ? 1 : (err < -4 ? -1 : 0);
        if (errSign !== 0 && prevErrSign !== 0 && errSign !== prevErrSign) {
          oscCount++;
        }
        if (errSign !== 0) prevErrSign = errSign;
      }

      const lambdaStab = (E_MOD * actualDe * nExp) / G0;
      let expStatus = 'Stable';
      if (diverged || maxExpRelErr > 0.85) expStatus = 'Blow-Up';
      else if (oscCount >= 1 || maxExpRelErr > 0.08 || lambdaStab > 2.0) expStatus = 'Oscillating';

      return {
        refPts: refPts,
        impPts: impPts,
        expPts: expPts,
        expStatus: expStatus,
        impRmsPct: impRmsPct,
        maxIters: maxIters,
        newtonHist: bestHist,
        lambdaStab: lambdaStab
      };
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 320);
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      U.clearCanvas(ctx, w, h, pal);

      const sim = runIntegrators(state.dEps, state.nExp);

      dom.readouts.expStatus.val.textContent = sim.expStatus;
      dom.readouts.impErr.val.textContent = U.fmt(sim.impRmsPct, 2) + '%';
      dom.readouts.nIters.val.textContent = sim.maxIters + ' iters';
      dom.readouts.stiff.val.textContent = 'n=' + state.nExp + ' (λ=' + U.fmt(sim.lambdaStab, 1) + ')';

      statusBadge.textContent = sim.expStatus === 'Stable'
        ? 'Explicit Stable (λ<2)'
        : (sim.expStatus === 'Oscillating' ? 'Explicit Oscillates' : 'Explicit Blow-Up (λ=' + U.fmt(sim.lambdaStab, 1) + ')');

      const box = { x: 66, y: 36, w: Math.max(180, w - 92), h: Math.max(150, h - 86) };

      if (state.mode === 'stress') {
        const yMin = sim.expStatus === 'Blow-Up' ? -80 : 0;
        const yMax = 360;

        U.drawPlotAxes(ctx, box, pal, {
          xMin: 0,
          xMax: 12,
          yMin: yMin,
          yMax: yMax,
          xTicks: 4,
          yTicks: 4,
          xDigits: 0,
          yDigits: 0,
          title: 'Explicit vs. Implicit Euler',
          xLabel: 'Axial Strain ε (%)',
          yLabel: 'σ (MPa)'
        });

        if (yMin < 0) {
          const y0 = mapY(0, box, yMin, yMax);
          U.drawDashed(ctx, box.x, y0, box.x + box.w, y0, pal.axis, [3, 4], 1.1);
        }

        // Exact fine reference
        U.drawPolyline(ctx, sim.refPts, box, 0, 12, yMin, yMax, pal.teal, 2.4);

        // Explicit Forward Euler (dashed cardinal + open circle markers)
        U.drawPolyline(ctx, sim.expPts, box, 0, 12, yMin, yMax, pal.cardinal, 2.2, [6, 4]);
        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();
        ctx.strokeStyle = pal.cardinal;
        ctx.fillStyle = pal.bg;
        ctx.lineWidth = 1.8;
        for (let i = 1; i < sim.expPts.length; i++) {
          const px = mapX(sim.expPts[i][0], box, 0, 12);
          const py = mapY(sim.expPts[i][1], box, yMin, yMax);
          if (py >= box.y - 10 && py <= box.y + box.h + 10) {
            ctx.beginPath();
            ctx.arc(px, py, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();

        // Implicit Backward Euler (solid blue + crisp square markers)
        U.drawPolyline(ctx, sim.impPts, box, 0, 12, yMin, yMax, pal.blue, 2.6);
        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();
        ctx.fillStyle = pal.blue;
        for (let i = 1; i < sim.impPts.length; i++) {
          const px = mapX(sim.impPts[i][0], box, 0, 12);
          const py = mapY(sim.impPts[i][1], box, yMin, yMax);
          ctx.fillRect(px - 3.2, py - 3.2, 6.4, 6.4);
        }
        ctx.restore();

        if (sim.expStatus === 'Blow-Up') {
          U.drawLabelPill(ctx, 'Explicit diverges: λ=' + U.fmt(sim.lambdaStab, 1) + ' > 2', box.x + box.w * 0.56, box.y + 24, pal, {
            color: pal.cardinal,
            clampTo: box
          });
        }

        drawLegendBox(
          ctx,
          [
            { label: 'Exact (600 steps)', color: pal.teal, lw: 2.4 },
            { label: 'Implicit BE (Newton)', color: pal.blue, lw: 2.6 },
            { label: 'Explicit FE', color: pal.cardinal, lw: 2.2, dash: [6, 4] }
          ],
          box.x + box.w - 8,
          box.y + box.h - 8,
          pal,
          { align: 'right', valign: 'bottom', clampTo: box }
        );
      } else {
        // Newton Convergence semi-log residual plot
        const hist = sim.newtonHist;
        const maxK = Math.max(6, hist.length);
        const yMin = -14;
        const yMax = 2;

        U.drawPlotAxes(ctx, box, pal, {
          xMin: 0,
          xMax: maxK,
          yMin: yMin,
          yMax: yMax,
          xTicks: Math.min(maxK, 6),
          yTicks: 4,
          xDigits: 0,
          yFmt: function (v) { return '1e' + Math.round(v); },
          title: 'Newton Residual |R(k)| / g0',
          xLabel: 'Newton Iteration k',
          yLabel: '|R|/g0'
        });

        // Tolerance threshold line at 10^-12
        const yTol = mapY(-12, box, yMin, yMax);
        U.drawDashed(ctx, box.x, yTol, box.x + box.w, yTol, pal.teal, [5, 4], 1.6);

        // Linear (Picard) comparison slope starting from same initial residual
        const logR0 = U.clamp(Math.log10(hist[0]), -14, 2);
        const linPts = [];
        for (let k = 0; k <= maxK; k++) {
          linPts.push([k, Math.max(-14, logR0 - 0.85 * k)]);
        }
        U.drawPolyline(ctx, linPts, box, 0, maxK, yMin, yMax, pal.textMuted, 1.8, [6, 5]);

        // Exact Newton quadratic convergence trace
        const nPts = [];
        for (let k = 0; k < hist.length; k++) {
          nPts.push([k, U.clamp(Math.log10(hist[k]), -14, 2)]);
        }
        U.drawPolyline(ctx, nPts, box, 0, maxK, yMin, yMax, pal.cardinal, 2.8);

        ctx.save();
        ctx.fillStyle = pal.cardinal;
        for (let k = 0; k < nPts.length; k++) {
          const px = mapX(nPts[k][0], box, 0, maxK);
          const py = mapY(nPts[k][1], box, yMin, yMax);
          ctx.beginPath();
          ctx.arc(px, py, 4.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        U.drawLabelPill(ctx, 'tol = 10^-12', box.x + box.w - 10, yTol - 14, pal, {
          color: pal.teal,
          align: 'right',
          clampTo: box
        });

        drawLegendBox(
          ctx,
          [
            { label: 'Newton (exact Calg)', color: pal.cardinal, lw: 2.8 },
            { label: 'Linear Picard ref.', color: pal.textMuted, lw: 1.8, dash: [6, 5] }
          ],
          box.x + box.w - 8,
          box.y + 8,
          pal,
          { align: 'right', valign: 'top', clampTo: box }
        );
      }
    }

    draw();
    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 16: Interactive CP Model Selector ('model-selector-lab')
   * ========================================================================= */
  U.registerLab('model-selector-lab', function (mountEl, api) {
    const PRESETS = {
      al_sheet: {
        label: 'Al Sheet',
        recommended: 'VPSC + Voce',
        flowLaw: 'Power-Law',
        solver: 'Mean-Field',
        costTier: 'Low',
        rows: [
          'FCC {111}<110>, 12 slip systems',
          'Voce + latent matrix q_αβ',
          'Local CP (grain D >> 10 μm)',
          'VPSC / Taylor + shell FEM',
          'Uniaxial + r-values (0/45/90°)',
          'Fast earing/texture, no bands'
        ],
        metrics: [
          { name: 'Fidelity', val: 72 },
          { name: 'Speed', val: 94 },
          { name: 'Calib. Effort', val: 32 },
          { name: 'Size Sens.', val: 12 }
        ]
      },
      bcc_steel: {
        label: 'BCC Steel/W',
        recommended: 'Non-Schmid CP',
        flowLaw: 'Kocks-Mecking',
        solver: 'CPFEM / FFT',
        costTier: 'Med',
        rows: [
          'BCC {110}/{112}<111> screw core',
          'Peierls barrier + forest ρ',
          'Local CP + grain Hall-Petch',
          'CPFEM / DAMASK non-Schmid',
          'T- & rate-dep. tension/comp.',
          'T/C asymmetry, extra params'
        ],
        metrics: [
          { name: 'Fidelity', val: 88 },
          { name: 'Speed', val: 62 },
          { name: 'Calib. Effort', val: 74 },
          { name: 'Size Sens.', val: 38 }
        ]
      },
      twip_mg: {
        label: 'TWIP / Mg',
        recommended: 'Kalidindi TWIP',
        flowLaw: 'Slip + Twin',
        solver: 'VPSC / FFT',
        costTier: 'Med-Hi',
        rows: [
          'FCC {111}<112> or HCP {10-12}',
          'Polar twin + dynamic Λ path',
          'Twin spacing (20-100 nm)',
          'VPSC-PTR or DAMASK FFT',
          'EBSD twin frac. + Stage B θ',
          'Polar hump, rich state vars'
        ],
        metrics: [
          { name: 'Fidelity', val: 90 },
          { name: 'Speed', val: 54 },
          { name: 'Calib. Effort', val: 82 },
          { name: 'Size Sens.', val: 70 }
        ]
      },
      micropillar: {
        label: 'Micropillar',
        recommended: 'SGCP / MSG',
        flowLaw: 'GND Force',
        solver: 'Nonlocal FEM',
        costTier: 'High',
        rows: [
          'Single-crystal slip + Nye Λ',
          'Taylor forest sqrt(ρS + ρG)',
          'Nonlocal length ℓ ~ 1-5 μm',
          'Higher-order SGCP (micro-BC)',
          'Multi-diameter pillar / wire',
          'Size boost, extra DOFs & BCs'
        ],
        metrics: [
          { name: 'Fidelity', val: 94 },
          { name: 'Speed', val: 30 },
          { name: 'Calib. Effort', val: 78 },
          { name: 'Size Sens.', val: 98 }
        ]
      },
      cyclic: {
        label: 'Cyclic Fatigue',
        recommended: 'Cyclic AF-CP',
        flowLaw: 'Iso + Kin χ',
        solver: 'Implicit FEM',
        costTier: 'High',
        rows: [
          'Slip-level backstress χ^α',
          'Voce iso + Armstrong-Fred.',
          'Grain-scale FIP / slip bands',
          'Implicit CPFEM return map',
          'Symmetric + mean-stress loops',
          'Bauschinger/ratchet, high cost'
        ],
        metrics: [
          { name: 'Fidelity', val: 91 },
          { name: 'Speed', val: 34 },
          { name: 'Calib. Effort', val: 85 },
          { name: 'Size Sens.', val: 45 }
        ]
      },
      rve_fft: {
        label: '3D RVE (FFT)',
        recommended: 'DAMASK FFT',
        flowLaw: 'Disloc. ρ',
        solver: 'Spectral FFT',
        costTier: 'Med (GPU)',
        rows: [
          '3D EBSD grain orientations',
          'Kocks-Mecking density ρ^α',
          'Periodic voxel grid 64³-128³',
          'Lippmann-Schwinger FFT',
          'DIC local strain + macro σ(ε)',
          '10-50x faster, periodic BCs'
        ],
        metrics: [
          { name: 'Fidelity', val: 95 },
          { name: 'Speed', val: 78 },
          { name: 'Calib. Effort', val: 68 },
          { name: 'Size Sens.', val: 52 }
        ]
      }
    };

    const ROW_TITLES = [
      '1. Lattice',
      '2. Hardening',
      '3. Length Scale',
      '4. Spatial Solver',
      '5. Calibration',
      '6. Tradeoff'
    ];

    const state = {
      preset: 'al_sheet',
      activeStep: 0
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: 'pointer',
      readouts: [
        { id: 'rec', label: 'Model', value: '--' },
        { id: 'flow', label: 'Flow', value: '--' },
        { id: 'solver', label: 'Solver', value: '--' },
        { id: 'cost', label: 'Cost', value: '--' }
      ]
    });
    if (dom.readoutRow) {
      dom.readoutRow.style.columnGap = '18px';
    }

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'al_sheet', label: 'Al Sheet' },
        { id: 'bcc_steel', label: 'BCC Steel/W' },
        { id: 'twip_mg', label: 'TWIP / Mg' },
        { id: 'micropillar', label: 'Micropillar' },
        { id: 'cyclic', label: 'Cyclic Fatigue' },
        { id: 'rve_fft', label: '3D RVE (FFT)' }
      ],
      state.preset,
      function (id) {
        state.preset = id;
        draw();
      }
    );

    let rowHitRects = [];

    // Allow clicking blueprint rows directly on canvas to sync highlight too
    dom.canvas.addEventListener('click', function (ev) {
      const rect = dom.canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      for (let i = 0; i < rowHitRects.length; i++) {
        const r = rowHitRects[i];
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
          state.activeStep = i;
          draw();
          break;
        }
      }
    });

    function onWorkflowStep(ev) {
      const d = ev && ev.detail;
      let idx = null;
      if (typeof d === 'number') idx = d;
      else if (d && typeof d.step === 'number') idx = d.step;
      else if (d && typeof d.index === 'number') idx = d.index;
      else if (d && typeof d.stepIndex === 'number') idx = d.stepIndex;

      if (idx !== null && isFinite(idx)) {
        state.activeStep = U.clamp(Math.round(idx), 0, 5);
        draw();
      }
    }
    window.addEventListener('cpdeck:workflow-step', onWorkflowStep);

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 330, { breakpoint: 540, minH: 540 });
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      U.clearCanvas(ctx, w, h, pal);

      const p = PRESETS[state.preset] || PRESETS.al_sheet;
      dom.readouts.rec.val.textContent = p.recommended;
      dom.readouts.flow.val.textContent = p.flowLaw;
      dom.readouts.solver.val.textContent = p.solver;
      dom.readouts.cost.val.textContent = p.costTier;

      const dual = w >= 540;
      let tableBox, profileBox;
      if (dual) {
        const leftW = Math.round(w * 0.65);
        tableBox = { x: 10, y: 10, w: leftW - 14, h: h - 20 };
        profileBox = { x: leftW + 4, y: 10, w: w - leftW - 14, h: h - 20 };
      } else {
        const topH = Math.round(h * 0.60);
        tableBox = { x: 10, y: 10, w: w - 20, h: topH - 14 };
        profileBox = { x: 10, y: topH + 4, w: w - 20, h: h - topH - 14 };
      }

      // Left Panel: 6-Row Architectural Specification Blueprint (uniform borders, zero left bars)
      ctx.save();
      ctx.font = U.FONT_TITLE;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(p.label + ' Blueprint', tableBox.x + 2, tableBox.y + 2);

      const rowsTop = tableBox.y + 28;
      const availH = Math.max(180, tableBox.h - 30);
      const gapY = 5;
      const rowH = Math.floor((availH - gapY * 5) / 6);
      const keyColW = Math.min(132, Math.round(tableBox.w * 0.34));
      rowHitRects = [];

      for (let i = 0; i < 6; i++) {
        const ry = rowsTop + i * (rowH + gapY);
        const active = i === state.activeStep;
        rowHitRects.push({ x: tableBox.x, y: ry, w: tableBox.w, h: rowH });

        ctx.fillStyle = active ? U.withAlpha(pal.cardinal, 0.14) : pal.surface;
        ctx.fillRect(tableBox.x, ry, tableBox.w, rowH);
        ctx.strokeStyle = active ? pal.cardinal : pal.border;
        ctx.lineWidth = active ? 1.8 : 1.0;
        ctx.strokeRect(tableBox.x, ry, tableBox.w, rowH);

        const midY = ry + rowH * 0.5 + 0.5;
        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = active ? pal.cardinal : pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(fitText(ctx, ROW_TITLES[i], keyColW - 12), tableBox.x + 10, midY);

        ctx.font = U.FONT_SANS;
        ctx.fillStyle = active ? pal.text : pal.textMuted;
        const valX = tableBox.x + keyColW + 4;
        const valW = tableBox.w - keyColW - 12;
        ctx.fillText(fitText(ctx, p.rows[i], valW), valX, midY);
      }
      ctx.restore();

      // Right Panel: 4-Metric Engineering Profile Bars
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(profileBox.x, profileBox.y, profileBox.w, profileBox.h);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(profileBox.x, profileBox.y, profileBox.w, profileBox.h);

      ctx.font = U.FONT_TITLE;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Model Profile', profileBox.x + 12, profileBox.y + 10);

      const barColors = [pal.cardinal, pal.teal, pal.amber, pal.blue];
      const padX = 12;
      const topOff = 42;
      const usableH = Math.max(120, profileBox.h - topOff - 12);
      const slotH = usableH / p.metrics.length;
      const barW = Math.max(60, profileBox.w - padX * 2);

      for (let m = 0; m < p.metrics.length; m++) {
        const met = p.metrics[m];
        const sy = profileBox.y + topOff + m * slotH;

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(met.name, profileBox.x + padX, sy);

        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = barColors[m];
        ctx.textAlign = 'right';
        ctx.fillText(met.val + '%', profileBox.x + padX + barW, sy);

        const trackY = sy + 22;
        const trackH = Math.min(14, Math.max(10, slotH - 32));
        ctx.fillStyle = U.withAlpha(pal.axis, 0.18);
        ctx.fillRect(profileBox.x + padX, trackY, barW, trackH);

        const fillW = Math.round((barW * U.clamp(met.val, 0, 100)) / 100);
        ctx.fillStyle = barColors[m];
        ctx.fillRect(profileBox.x + padX, trackY, fillW, trackH);

        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(profileBox.x + padX, trackY, barW, trackH);
      }
      ctx.restore();
    }

    draw();
    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });
})();
