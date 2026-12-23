(function () {
  'use strict';

  const CPDECK = (window.CPDECK = window.CPDECK || {});
  const U = CPDECK.labUtils;
  if (!U) return;

  /* =========================================================================
   * Shared Private Helpers (zero duplicated boilerplate across the 10 labs)
   * ========================================================================= */
  function isDarkPalette(pal) {
    if (pal && typeof pal.isDark === 'boolean') return pal.isDark;
    const rgb = U.parseColorRgb(pal && pal.bg);
    return 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2] < 128;
  }

  function getCanvasPoint(canvas, evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: evt.clientX - rect.left,
      y: evt.clientY - rect.top
    };
  }

  function bindSlider(sliderObj, onChange) {
    if (!sliderObj || !sliderObj.input) return;
    sliderObj.input.addEventListener('input', function () {
      const val = parseFloat(sliderObj.input.value);
      sliderObj.valEl.textContent = sliderObj.spec.format
        ? sliderObj.spec.format(val)
        : String(val);
      onChange(val);
    });
  }

  function setSliderValue(sliderObj, val) {
    if (!sliderObj || !sliderObj.input) return;
    sliderObj.input.value = String(val);
    sliderObj.valEl.textContent = sliderObj.spec.format
      ? sliderObj.spec.format(val)
      : String(val);
  }

  function drawLegendBox(ctx, items, x, y, pal, opts) {
    const o = opts || {};
    ctx.save();
    ctx.font = U.FONT_SANS;
    const lineH = 22;
    const padX = 10;
    const padY = 6;
    const swatchW = 20;
    const gap = 8;
    let maxW = 0;
    for (let i = 0; i < items.length; i++) {
      const tw = ctx.measureText(items[i].label).width;
      if (tw > maxW) maxW = tw;
    }
    const boxW = padX * 2 + swatchW + gap + maxW;
    const boxH = padY * 2 + items.length * lineH;
    let rx = o.align === 'right' ? x - boxW : x;
    let ry = o.baseline === 'bottom' ? y - boxH : y;
    if (o.clampTo) {
      const pad = 6;
      rx = U.clamp(rx, o.clampTo.x + pad, Math.max(o.clampTo.x + pad, o.clampTo.x + o.clampTo.w - boxW - pad));
      ry = U.clamp(ry, o.clampTo.y + pad, Math.max(o.clampTo.y + pad, o.clampTo.y + o.clampTo.h - boxH - pad));
    }

    ctx.fillStyle = U.withAlpha(pal.surface, 0.92);
    ctx.fillRect(rx, ry, boxW, boxH);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(rx, ry, boxW, boxH);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const cy = ry + padY + (i + 0.5) * lineH;
      ctx.save();
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.lw || 2.5;
      if (it.dash) ctx.setLineDash(it.dash);
      ctx.beginPath();
      ctx.moveTo(rx + padX, cy);
      ctx.lineTo(rx + padX + swatchW, cy);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = pal.text;
      ctx.fillText(it.label, rx + padX + swatchW + gap, cy + 0.5);
    }
    ctx.restore();
  }

  function safePlotTitle(ctx, box, pal, title, yLabel) {
    if (!title && !yLabel) return;
    ctx.save();
    ctx.font = U.FONT_SANS_BOLD;
    const tW = title ? ctx.measureText(title).width : 0;
    ctx.font = U.FONT_SANS;
    const yW = yLabel ? ctx.measureText(yLabel).width : 0;
    const showBoth = title && yLabel && tW + yW + 16 <= box.w;
    if (title) {
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const maxTW = showBoth ? Math.max(60, box.w - yW - 16) : Math.max(60, box.w);
      U.drawFittedText(ctx, title, box.x, box.y - 8, maxTW);
    }
    if (yLabel && (showBoth || !title)) {
      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      U.drawFittedText(ctx, yLabel, box.x + box.w, box.y - 8, Math.max(50, box.w));
    }
    ctx.restore();
  }

  function seededRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  /* =========================================================================
   * LAB 1: 'hero-polycrystal' (Slide 01 Full-Bleed Background Voronoi Polycrystal)
   * ========================================================================= */
  U.registerLab('hero-polycrystal', function (mountEl, api) {
    mountEl.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.pointerEvents = 'none';
    mountEl.appendChild(canvas);

    // Deterministic 28-grain stratified Voronoi seeds (7 x 4 grid with jitter)
    const rng = seededRng(3352026);
    const cols = 7;
    const rows = 4;
    const seeds = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u = (c + 0.18 + 0.64 * rng()) / cols;
        const v = (r + 0.18 + 0.64 * rng()) / rows;
        seeds.push({
          u: u,
          v: v,
          phi: rng() * Math.PI
        });
      }
    }

    let cachedW = 0;
    let cachedH = 0;
    let cells = [];

    // Sutherland-Hodgman half-plane clip: keep points where (p - M) . d <= 0
    function clipPolyHalfPlane(poly, mx, my, dx, dy) {
      if (poly.length < 3) return [];
      const out = [];
      let prev = poly[poly.length - 1];
      let prevDot = (prev[0] - mx) * dx + (prev[1] - my) * dy;
      for (let i = 0; i < poly.length; i++) {
        const curr = poly[i];
        const currDot = (curr[0] - mx) * dx + (curr[1] - my) * dy;
        const prevIn = prevDot <= 0;
        const currIn = currDot <= 0;
        if (prevIn && currIn) {
          out.push(curr);
        } else if (prevIn && !currIn) {
          const denom = prevDot - currDot;
          const t = Math.abs(denom) > 1e-12 ? prevDot / denom : 0;
          out.push([prev[0] + t * (curr[0] - prev[0]), prev[1] + t * (curr[1] - prev[1])]);
        } else if (!prevIn && currIn) {
          const denom = prevDot - currDot;
          const t = Math.abs(denom) > 1e-12 ? prevDot / denom : 0;
          out.push([prev[0] + t * (curr[0] - prev[0]), prev[1] + t * (curr[1] - prev[1])]);
          out.push(curr);
        }
        prev = curr;
        prevDot = currDot;
      }
      return out;
    }

    function buildCells(w, h) {
      cachedW = w;
      cachedH = h;
      const pts = seeds.map(function (s) {
        return [s.u * w, s.v * h];
      });
      cells = [];
      for (let i = 0; i < pts.length; i++) {
        let poly = [
          [0, 0],
          [w, 0],
          [w, h],
          [0, h]
        ];
        const pi = pts[i];
        for (let j = 0; j < pts.length; j++) {
          if (i === j) continue;
          const pj = pts[j];
          const mx = 0.5 * (pi[0] + pj[0]);
          const my = 0.5 * (pi[1] + pj[1]);
          poly = clipPolyHalfPlane(poly, mx, my, pj[0] - pi[0], pj[1] - pi[1]);
          if (poly.length < 3) break;
        }
        let cx = pi[0], cy = pi[1], maxR = 40;
        if (poly.length >= 3) {
          let sx = 0, sy = 0;
          for (let k = 0; k < poly.length; k++) {
            sx += poly[k][0];
            sy += poly[k][1];
          }
          cx = sx / poly.length;
          cy = sy / poly.length;
          maxR = 0;
          for (let k = 0; k < poly.length; k++) {
            const dist = Math.hypot(poly[k][0] - cx, poly[k][1] - cy);
            if (dist > maxR) maxR = dist;
          }
        }
        cells.push({
          poly: poly,
          cx: cx,
          cy: cy,
          radius: maxR,
          phi: seeds[i].phi
        });
      }
    }

    let thetaLoad = 0.28;
    let targetTheta = 0.28;
    let pointerActiveUntil = 0;
    let isActive = true;
    let lastNow = performance.now();
    let rafId = null;

    function onPointerMove(evt) {
      if (!isActive) return;
      const vw = Math.max(window.innerWidth || 1, 1);
      const vh = Math.max(window.innerHeight || 1, 1);
      const nx = U.clamp(evt.clientX / vw, 0, 1);
      const ny = U.clamp(evt.clientY / vh, 0, 1);
      targetTheta = (nx - 0.5) * Math.PI + (ny - 0.5) * 0.45;
      pointerActiveUntil = performance.now() + 2600;
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    function draw() {
      const setup = U.setupCanvas(canvas, 320);
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      const dark = isDarkPalette(pal);

      if (Math.abs(w - cachedW) > 1 || Math.abs(h - cachedH) > 1 || cells.length === 0) {
        buildCells(w, h);
      }

      U.clearCanvas(ctx, w, h, pal);

      const cLow = U.parseColorRgb(pal.teal);
      const cMid = U.parseColorRgb(pal.amber);
      const cHigh = U.parseColorRgb(pal.cardinal);

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        if (cell.poly.length < 3) continue;

        // Real 2D double-slip Schmid factor m_g in [0, 0.5]
        const m1 = 0.5 * Math.abs(Math.sin(2 * (cell.phi - thetaLoad)));
        const m2 = 0.5 * Math.abs(Math.sin(2 * (cell.phi + Math.PI / 3 - thetaLoad)));
        const mg = m1 >= m2 ? m1 : m2;
        const activeAngle = m1 >= m2 ? cell.phi : cell.phi + Math.PI / 3;
        const t = U.clamp((mg - 0.16) / 0.34, 0, 1);

        // Keep shading subtle so Slide 01 foreground title remains highly legible
        let rgb;
        if (t < 0.5) {
          rgb = U.mixRgb(cLow, cMid, t * 2);
        } else {
          rgb = U.mixRgb(cMid, cHigh, (t - 0.5) * 2);
        }
        const fillAlpha = dark
          ? U.lerp(0.035, 0.165, t * t)
          : U.lerp(0.03, 0.135, t * t);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cell.poly[0][0], cell.poly[0][1]);
        for (let k = 1; k < cell.poly.length; k++) {
          ctx.lineTo(cell.poly[k][0], cell.poly[k][1]);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + fillAlpha.toFixed(3) + ')';
        ctx.fill();

        // Fine parallel active slip-band traces inside high-Schmid grains
        if (mg > 0.34) {
          const bandStrength = U.clamp((mg - 0.34) / 0.16, 0, 1);
          ctx.save();
          ctx.clip();
          const ux = Math.cos(activeAngle);
          const uy = Math.sin(activeAngle);
          const nx = -uy;
          const ny = ux;
          const spacing = U.lerp(13, 8, bandStrength);
          const span = cell.radius + 12;
          const bandAlpha = bandStrength * (dark ? 0.24 : 0.21);
          ctx.strokeStyle = U.withAlpha(mg > 0.43 ? pal.cardinal : pal.amber, bandAlpha);
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          for (let d = -span; d <= span; d += spacing) {
            const ox = cell.cx + nx * d;
            const oy = cell.cy + ny * d;
            ctx.moveTo(ox - ux * span, oy - uy * span);
            ctx.lineTo(ox + ux * span, oy + uy * span);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Crisp grain boundary
        ctx.strokeStyle = U.withAlpha(pal.border, dark ? 0.58 : 0.72);
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }

      // Soft matte readability veil centered slightly left where Slide 01 title sits
      const grad = ctx.createRadialGradient(w * 0.38, h * 0.48, Math.min(w, h) * 0.06, w * 0.42, h * 0.5, Math.max(w, h) * 0.72);
      grad.addColorStop(0, U.withAlpha(pal.bg, dark ? 0.48 : 0.52));
      grad.addColorStop(0.55, U.withAlpha(pal.bg, dark ? 0.18 : 0.20));
      grad.addColorStop(1, U.withAlpha(pal.bg, 0.0));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    function step() {
      if (!isActive) return;
      const now = performance.now();
      const dt = U.clamp((now - lastNow) * 0.001, 0.001, 0.08);
      lastNow = now;
      if (now > pointerActiveUntil) {
        targetTheta += dt * 0.095;
      }
      thetaLoad += (targetTheta - thetaLoad) * (1 - Math.exp(-dt * 4.5));
      draw();
    }

    const usesDeckLoop = api && typeof api.registerAnimationLoop === 'function';
    if (usesDeckLoop) {
      api.registerAnimationLoop(step);
    }

    function startFallbackRaf() {
      if (usesDeckLoop || rafId !== null) return;
      function loop() {
        if (!isActive) {
          rafId = null;
          return;
        }
        step();
        rafId = window.requestAnimationFrame(loop);
      }
      rafId = window.requestAnimationFrame(loop);
    }

    draw();
    startFallbackRaf();

    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: function () {
        isActive = true;
        lastNow = performance.now();
        draw();
        startFallbackRaf();
      },
      onSlideLeave: function () {
        isActive = false;
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    };
  });

  /* =========================================================================
   * LAB 2: 'model-landscape' (Slide 02 Interactive 5-Tier CP Model Hierarchy)
   * ========================================================================= */
  U.registerLab('model-landscape', function (mountEl, api) {
    function resolveTierLabel(tier) {
      const slides = (window.CPDECK && window.CPDECK.DECK_DATA && window.CPDECK.DECK_DATA.slides) || [];
      const idx = slides.findIndex(function (s) { return s.id === tier.targetId; });
      const num = idx >= 0 ? (idx + 1 < 10 ? '0' + (idx + 1) : String(idx + 1)) : '--';
      return 'Slide ' + num + ': ' + tier.topicLabel;
    }

    const TIERS = [
      {
        id: 'phenom',
        num: '01',
        title: 'Phenomenological',
        shortTitle: 'Phenom.',
        sub: 'PAN / Voce',
        targetId: 'phenom-hardening',
        topicLabel: 'Hardening',
        scaleText: '10 μm to 10 mm',
        scaleLog: [1.0, 4.0],
        stateVars: 'g_α (12-24)',
        dofCost: 'Low (1x)',
        detail: 'Empirical slip resistance g(γ) for fast macroscopic hardening fits.',
        colorKey: 'blue'
      },
      {
        id: 'disloc',
        num: '02',
        title: 'Dislocation-Density',
        shortTitle: 'Disloc.-Density',
        phoneTitle: 'Disloc. ρ',
        sub: 'Taylor / KM',
        targetId: 'taylor-passing',
        topicLabel: 'Dislocations',
        scaleText: '0.5 μm to 1 mm',
        scaleLog: [-0.3, 3.0],
        stateVars: 'ρ_α, T, ε̇',
        dofCost: 'Moderate (2x)',
        detail: 'Coupled storage and dynamic recovery driving Taylor flow stress.',
        colorKey: 'teal'
      },
      {
        id: 'nonschmid',
        num: '03',
        title: 'Non-Schmid & Twin',
        shortTitle: 'Non-Schmid',
        sub: 'BCC / TWIP',
        targetId: 'bcc-non-schmid',
        topicLabel: 'Non-Schmid',
        scaleText: '5 nm to 0.5 mm',
        scaleLog: [-2.3, 2.7],
        stateVars: 'a_i, f_tw, τ_P',
        dofCost: 'Moderate (3x)',
        detail: 'Screw-core Peierls barrier, T-C asymmetry, and twin volume.',
        colorKey: 'amber'
      },
      {
        id: 'gradient',
        num: '04',
        title: 'Strain-Gradient',
        shortTitle: 'Strain-Grad.',
        sub: 'Nye GND / MSG',
        targetId: 'gradient-gnd',
        topicLabel: 'Gradient',
        scaleText: '0.1 μm to 50 μm',
        scaleLog: [-1.0, 1.7],
        stateVars: 'Λ (Nye), ρ_G',
        dofCost: 'High (10x)',
        detail: 'Lattice curvature produces GNDs and Hall-Petch size effects.',
        colorKey: 'cardinal'
      },
      {
        id: 'homog',
        num: '05',
        title: 'Homogenization',
        shortTitle: 'Homogeniz.',
        sub: 'VPSC / FFT',
        targetId: 'homogenization',
        topicLabel: 'Polycrystals',
        scaleText: '1 μm to 100 mm',
        scaleLog: [0.0, 5.0],
        stateVars: 'Q_g, σ_g, ε_g',
        dofCost: '1x to 1000x',
        detail: 'Taylor, Sachs, self-consistent, and full-field FFT polycrystals.',
        colorKey: 'blue'
      }
    ];

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: 'pointer',
      readouts: [
        { id: 'scale', label: 'Scale', value: TIERS[0].scaleText },
        { id: 'state', label: 'State', value: TIERS[0].stateVars },
        { id: 'cost', label: 'Cost', value: TIERS[0].dofCost },
        { id: 'target', label: 'Target', value: resolveTierLabel(TIERS[0]) }
      ]
    });

    let selectedIdx = 0;
    let hoveredIdx = -1;
    let cardRects = [];
    let jumpBtnRect = null;

    function navigateToTier(idx) {
      const tier = TIERS[idx];
      if (!tier) return;
      if (api && typeof api.goToSlide === 'function') {
        api.goToSlide(tier.targetId);
      } else {
        window.location.hash = '#' + tier.targetId;
      }
    }

    const hintEl = document.createElement('span');
    hintEl.className = 'lab-badge-status';
    hintEl.textContent = 'Click a tier to inspect, or double-click to jump';
    dom.toolbar.appendChild(hintEl);

    const jumpGroup = U.createPillGroup(
      dom.toolbar,
      [{ id: 'jump', label: 'Jump to slide ->', actionOnly: true }],
      '',
      function () {
        navigateToTier(selectedIdx);
      }
    );
    const jumpPillBtn = jumpGroup.buttons.jump;

    function updateReadouts(idx) {
      const t = TIERS[idx];
      const lbl = resolveTierLabel(t);
      dom.readouts.scale.val.textContent = t.scaleText;
      dom.readouts.state.val.innerHTML = U.formatMathHtml(t.stateVars);
      dom.readouts.cost.val.textContent = t.dofCost;
      dom.readouts.target.val.textContent = lbl;
      if (jumpPillBtn) {
        jumpPillBtn.textContent = lbl + ' ->';
      }
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 360, { breakpoint: 960, minH: 440 });
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      const dark = isDarkPalette(pal);

      U.clearCanvas(ctx, w, h, pal);

      const activeIdx = hoveredIdx >= 0 ? hoveredIdx : selectedIdx;
      updateReadouts(activeIdx);

      const narrowPhone = w < 440;
      const padX = narrowPhone ? 10 : 18;
      const twoRows = w < 960;
      const extraH = !twoRows ? U.clamp(h - 340, 0, 180) : U.clamp(h - 430, 0, 120);
      const topY = Math.round((narrowPhone ? 10 : (twoRows ? 14 : 18)) + extraH * 0.12);
      cardRects = [];

      let cardsBottomY = 0;
      if (!twoRows) {
        const arrowGap = 24;
        const cardW = (w - padX * 2 - arrowGap * 4) / 5;
        const cardH = Math.round(108 + extraH * 0.24);
        for (let i = 0; i < TIERS.length; i++) {
          const x = padX + i * (cardW + arrowGap);
          cardRects.push({ x: x, y: topY, w: cardW, h: cardH });
        }
        cardsBottomY = topY + cardH;
        // Connecting flow arrows between blocks
        for (let i = 0; i < 4; i++) {
          const r1 = cardRects[i];
          const r2 = cardRects[i + 1];
          const cy = r1.y + r1.h * 0.5;
          U.drawArrow(ctx, r1.x + r1.w + 3, cy, r2.x - 3, cy, pal.axis, 1.6, 7);
        }
      } else {
        const gapX = narrowPhone ? 8 : 14;
        const gapY = narrowPhone ? 10 : 14;
        const cardH = Math.round((narrowPhone ? 82 : 86) + extraH * 0.12);
        const wTop = (w - padX * 2 - gapX * 2) / 3;
        for (let i = 0; i < 3; i++) {
          cardRects.push({ x: padX + i * (wTop + gapX), y: topY, w: wTop, h: cardH });
        }
        const row2Y = topY + cardH + gapY;
        const wBot = narrowPhone
          ? (w - padX * 2 - gapX) / 2
          : Math.min(wTop * 1.15, (w - padX * 2 - gapX) / 2);
        const startX2 = (w - (wBot * 2 + gapX)) * 0.5;
        for (let i = 0; i < 2; i++) {
          cardRects.push({ x: startX2 + i * (wBot + gapX), y: row2Y, w: wBot, h: cardH });
        }
        cardsBottomY = row2Y + cardH;
      }

      // Render 5 clean uniform-bordered architectural tier blocks (no left stripe bars)
      const innerPad = narrowPhone ? 8 : 12;
      for (let i = 0; i < TIERS.length; i++) {
        const t = TIERS[i];
        const r = cardRects[i];
        const isSel = i === activeIdx;
        const accent = pal[t.colorKey] || pal.blue;
        const maxCardTxtW = Math.max(24, r.w - innerPad * 2);

        ctx.save();
        ctx.fillStyle = isSel
          ? U.withAlpha(accent, dark ? 0.18 : 0.12)
          : pal.surface;
        ctx.fillRect(r.x, r.y, r.w, r.h);

        ctx.strokeStyle = isSel ? accent : pal.border;
        ctx.lineWidth = isSel ? 2.0 : 1.1;
        ctx.strokeRect(r.x, r.y, r.w, r.h);

        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = isSel ? accent : pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        U.drawFittedText(ctx, 'TIER ' + t.num, r.x + innerPad, r.y + (narrowPhone ? 9 : 11), maxCardTxtW);

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        let cardTitle = t.title;
        if (ctx.measureText(cardTitle).width > maxCardTxtW) {
          cardTitle = t.shortTitle;
        }
        if (ctx.measureText(cardTitle).width > maxCardTxtW && t.phoneTitle) {
          cardTitle = t.phoneTitle;
        }
        U.drawFittedText(ctx, cardTitle, r.x + innerPad, r.y + (narrowPhone ? 33 : 36), maxCardTxtW);

        ctx.font = U.FONT_SANS;
        ctx.fillStyle = pal.textMuted;
        U.drawFittedText(ctx, t.sub, r.x + innerPad, r.y + (narrowPhone ? 57 : 61), maxCardTxtW);

        if (r.h >= 122) {
          ctx.font = U.FONT_MONO;
          ctx.fillStyle = isSel ? pal.text : pal.textMuted;
          U.drawFittedText(ctx, t.scaleText, r.x + innerPad, r.y + r.h - 28, maxCardTxtW);
        }
        ctx.restore();
      }

      // Physical Length-Scale Bar: 10^-3 um (1 nm) to 10^5 um (100 mm)
      const logMin = -3.0;
      const logMax = 5.0;
      const scaleTop = cardsBottomY + Math.round((narrowPhone ? 16 : 18) + extraH * 0.12);
      const barX = narrowPhone ? 10 : padX + 12;
      const barW = w - barX * 2;
      const barY = scaleTop + 24;
      const barH = Math.round((narrowPhone ? 42 : 46) + extraH * 0.18);
      const sel = TIERS[activeIdx];
      const selAccent = pal[sel.colorKey] || pal.blue;

      ctx.save();
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const scaleHdr = 'Physical Length Scale (log scale)';
      const scaleHdrW = ctx.measureText(scaleHdr).width;
      const rightHdrTxt = sel.title + ': ' + sel.scaleText;
      ctx.font = U.FONT_MONO;
      const rightHdrW = ctx.measureText(rightHdrTxt).width;
      const showRightHdr = barW >= 440 && scaleHdrW + rightHdrW + 16 <= barW;

      ctx.font = U.FONT_SANS_BOLD;
      U.drawFittedText(ctx, scaleHdr, barX, scaleTop, showRightHdr ? barW - rightHdrW - 14 : barW);

      if (showRightHdr) {
        ctx.font = U.FONT_MONO;
        ctx.fillStyle = selAccent;
        ctx.textAlign = 'right';
        ctx.fillText(rightHdrTxt, barX + barW, scaleTop);
      }

      ctx.fillStyle = pal.surface;
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);

      // Tick marks along log scale (spaced cleanly with collision guard on narrow widths)
      const allTicks = [
        { log: -3, label: '1 nm' },
        { log: -1, label: '100 nm' },
        { log: 0, label: '1 μm' },
        { log: 2, label: '100 μm' },
        { log: 3, label: '1 mm' },
        { log: 5, label: '100 mm' }
      ];
      const ticks = barW < 420
        ? [
            { log: -3, label: '1 nm' },
            { log: 0, label: '1 μm' },
            { log: 3, label: '1 mm' },
            { log: 5, label: '100 mm' }
          ]
        : allTicks;

      ctx.font = U.FONT_MONO;
      ctx.textBaseline = 'top';
      const lastTickW = ctx.measureText(ticks[ticks.length - 1].label).width;
      const lastTickLeft = barX + barW - lastTickW;
      let prevTickRight = -Infinity;

      for (let k = 0; k < ticks.length; k++) {
        const frac = (ticks[k].log - logMin) / (logMax - logMin);
        const tx = barX + frac * barW;
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx, barY);
        ctx.lineTo(tx, barY + barH);
        ctx.stroke();

        const tw = ctx.measureText(ticks[k].label).width;
        let align = 'center';
        let leftEdge = tx - tw * 0.5;
        let rightEdge = tx + tw * 0.5;
        if (k === 0) {
          align = 'left';
          leftEdge = tx;
          rightEdge = tx + tw;
        } else if (k === ticks.length - 1) {
          align = 'right';
          leftEdge = tx - tw;
          rightEdge = tx;
        }

        // Guard against tick overlap on any viewport width
        const isLast = k === ticks.length - 1;
        if (k > 0 && leftEdge < prevTickRight + 10) {
          if (!isLast) continue;
        }
        if (!isLast && k > 0 && rightEdge > lastTickLeft - 10) {
          continue;
        }

        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = align;
        ctx.fillText(ticks[k].label, tx, barY + barH + 6);
        prevTickRight = rightEdge;
      }

      // Draw all 5 tier scale spans as clean bands, highlighting active tier
      const bandStep = (barH - 12) / 5;
      for (let i = 0; i < TIERS.length; i++) {
        const t = TIERS[i];
        const accent = pal[t.colorKey] || pal.blue;
        const f0 = U.clamp((t.scaleLog[0] - logMin) / (logMax - logMin), 0, 1);
        const f1 = U.clamp((t.scaleLog[1] - logMin) / (logMax - logMin), 0, 1);
        const sx = barX + f0 * barW;
        const sw = Math.max(8, (f1 - f0) * barW);
        const sy = barY + 6 + i * bandStep;
        const isSel = i === activeIdx;
        ctx.fillStyle = isSel ? accent : U.withAlpha(accent, dark ? 0.30 : 0.25);
        ctx.fillRect(sx, sy, sw, Math.max(5, bandStep - 3));
      }
      ctx.restore();

      // Bottom detail bar + explicit clickable slide jump button
      const ticksBottomY = barY + barH + 26;
      const detailTopMin = ticksBottomY + 8;
      const availDetailH = h - detailTopMin - 10;
      const detailH = narrowPhone
        ? Math.max(88, availDetailH)
        : Math.min(76, Math.max(54, availDetailH));
      const detailY = Math.max(detailTopMin, h - detailH - 10);

      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(barX, detailY, barW, detailH);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, detailY, barW, detailH);

      ctx.font = U.FONT_SANS_BOLD;
      const jumpTxt = resolveTierLabel(sel) + ' ->';
      const measuredBtnW = ctx.measureText(jumpTxt).width + 24;

      if (narrowPhone) {
        // Stacked layout on phone: 2 wrapped description lines above, full-width jump button below
        const textMaxW = Math.max(60, barW - 24);
        ctx.font = U.FONT_SANS;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        U.drawWrappedText(ctx, sel.title + ': ' + sel.detail, barX + 12, detailY + 10, textMaxW, 21, 2);

        const btnH = 34;
        const btnW = Math.min(barW - 20, Math.max(180, measuredBtnW));
        const btnX = barX + (barW - btnW) * 0.5;
        const btnY = detailY + detailH - btnH - 10;
        jumpBtnRect = { x: btnX, y: btnY, w: btnW, h: btnH };

        ctx.fillStyle = U.withAlpha(selAccent, dark ? 0.24 : 0.16);
        ctx.fillRect(btnX, btnY, btnW, btnH);
        ctx.strokeStyle = selAccent;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(btnX, btnY, btnW, btnH);

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        U.drawFittedText(ctx, jumpTxt, btnX + btnW * 0.5, btnY + btnH * 0.5 + 0.5, btnW - 16);
      } else {
        // Side-by-side on desktop: wrapped 2-line description on left, clickable jump button on right
        const btnW = Math.min(240, Math.max(168, measuredBtnW));
        const btnH = Math.min(38, detailH - 16);
        const btnX = barX + barW - btnW - 10;
        const btnY = detailY + (detailH - btnH) * 0.5;
        jumpBtnRect = { x: btnX, y: btnY, w: btnW, h: btnH };

        ctx.fillStyle = U.withAlpha(selAccent, dark ? 0.24 : 0.16);
        ctx.fillRect(btnX, btnY, btnW, btnH);
        ctx.strokeStyle = selAccent;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(btnX, btnY, btnW, btnH);

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        U.drawFittedText(ctx, jumpTxt, btnX + btnW * 0.5, btnY + btnH * 0.5 + 0.5, btnW - 16);

        const textMaxW = Math.max(60, btnX - (barX + 14) - 14);
        ctx.font = U.FONT_SANS;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        const fullDesc = sel.title + ': ' + sel.detail;
        if (ctx.measureText(fullDesc).width <= textMaxW) {
          ctx.textBaseline = 'middle';
          ctx.fillText(fullDesc, barX + 14, detailY + detailH * 0.5 + 0.5);
        } else {
          ctx.textBaseline = 'middle';
          U.drawWrappedText(ctx, fullDesc, barX + 14, detailY + detailH * 0.5 - 10, textMaxW, 21, 2);
        }
      }
      ctx.restore();
    }

    function hitCard(pt) {
      for (let i = 0; i < cardRects.length; i++) {
        const r = cardRects[i];
        if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
          return i;
        }
      }
      return -1;
    }

    function hitJump(pt) {
      if (!jumpBtnRect) return false;
      return (
        pt.x >= jumpBtnRect.x &&
        pt.x <= jumpBtnRect.x + jumpBtnRect.w &&
        pt.y >= jumpBtnRect.y &&
        pt.y <= jumpBtnRect.y + jumpBtnRect.h
      );
    }

    dom.canvas.addEventListener('pointermove', function (evt) {
      const pt = getCanvasPoint(dom.canvas, evt);
      const idx = hitCard(pt);
      const overJump = hitJump(pt);
      dom.canvas.style.cursor = idx >= 0 || overJump ? 'pointer' : 'default';
      if (idx !== hoveredIdx) {
        hoveredIdx = idx;
        draw();
      }
    });

    dom.canvas.addEventListener('pointerleave', function () {
      if (hoveredIdx !== -1) {
        hoveredIdx = -1;
        draw();
      }
    });

    dom.canvas.addEventListener('click', function (evt) {
      const pt = getCanvasPoint(dom.canvas, evt);
      if (hitJump(pt)) {
        navigateToTier(selectedIdx);
        return;
      }
      const idx = hitCard(pt);
      if (idx >= 0) {
        selectedIdx = idx;
        draw();
      }
    });

    dom.canvas.addEventListener('dblclick', function (evt) {
      const pt = getCanvasPoint(dom.canvas, evt);
      const idx = hitCard(pt);
      if (idx >= 0) {
        selectedIdx = idx;
        navigateToTier(idx);
      }
    });

    draw();
    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 3: 'fp-fe-decomp' (Slide 04 Multiplicative Kinematics F = F^e F^p)
   * ========================================================================= */
  U.registerLab('fp-fe-decomp', function (mountEl, api) {
    let mode = 'single';
    let gamma = 0.35;
    let lambdaE = 1.08;
    let thetaDeg = 14;

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'detFp', label: 'det(F^p)', value: '1.000' },
        { id: 'detFe', label: 'det(F^e)', value: '1.031' },
        { id: 'detF', label: 'det(F)', value: '1.031' },
        { id: 'thetaE', label: 'Spin θ_e', value: '+14.0°' }
      ],
      sliders: [
        {
          id: 'gamma',
          label: 'Plastic shear γ',
          min: 0,
          max: 0.70,
          step: 0.01,
          value: gamma,
          format: function (v) { return U.fmt(v, 2); }
        },
        {
          id: 'lambdaE',
          label: 'Elastic stretch λ_e',
          min: 0.88,
          max: 1.18,
          step: 0.01,
          value: lambdaE,
          format: function (v) { return U.fmt(v, 2); }
        },
        {
          id: 'thetaE',
          label: 'Lattice rotation θ_e',
          min: -25,
          max: 25,
          step: 1,
          value: thetaDeg,
          format: function (v) { return (v >= 0 ? '+' : '') + U.fmt(v, 0) + '°'; }
        }
      ]
    });

    const pillCtrl = U.createPillGroup(
      dom.toolbar,
      [
        { id: 'single', label: 'Single Slip' },
        { id: 'double', label: 'Double Slip' },
        { id: 'reset', label: 'Reset', actionOnly: true }
      ],
      'single',
      function (id) {
        if (id === 'reset') {
          mode = 'single';
          gamma = 0.35;
          lambdaE = 1.08;
          thetaDeg = 14;
          pillCtrl.setActive('single');
          setSliderValue(dom.sliders.gamma, gamma);
          setSliderValue(dom.sliders.lambdaE, lambdaE);
          setSliderValue(dom.sliders.thetaE, thetaDeg);
        } else {
          mode = id;
        }
        draw();
      }
    );

    bindSlider(dom.sliders.gamma, function (v) { gamma = v; draw(); });
    bindSlider(dom.sliders.lambdaE, function (v) { lambdaE = v; draw(); });
    bindSlider(dom.sliders.thetaE, function (v) { thetaDeg = v; draw(); });

    // Exact traceless 2x2 exponential embedded in 3x3: guarantees det(F^p) = 1.000000
    function computeFpMat3() {
      if (mode === 'single') {
        return [
          [1, gamma, 0],
          [0, 1, 0],
          [0, 0, 1]
        ];
      }
      // Double slip: system 1 (horizontal) + system 2 (60 deg conjugate)
      const g1 = 0.65 * gamma;
      const g2 = 0.55 * gamma;
      const c60 = 0.5;
      const s60 = Math.sqrt(3) * 0.5;
      // A = g1 (s1 x m1) + g2 (s2 x m2), trace(A) = 0 identically
      const a00 = g2 * c60 * (-s60);
      const a01 = g1 + g2 * c60 * c60;
      const a10 = g2 * s60 * (-s60);
      const a11 = g2 * s60 * c60;
      const detA = a00 * a11 - a01 * a10;
      const d = -detA;
      let c0, c1;
      if (d > 1e-12) {
        const w = Math.sqrt(d);
        c0 = Math.cosh(w);
        c1 = Math.sinh(w) / w;
      } else if (d < -1e-12) {
        const w = Math.sqrt(-d);
        c0 = Math.cos(w);
        c1 = Math.sin(w) / w;
      } else {
        c0 = 1;
        c1 = 1;
      }
      return [
        [c0 + c1 * a00, c1 * a01, 0],
        [c1 * a10, c0 + c1 * a11, 0],
        [0, 0, 1]
      ];
    }

    function computeFeMat3() {
      const nu = 0.30;
      const lat = Math.pow(lambdaE, -nu);
      const rad = (thetaDeg * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      const R = [
        [c, -s, 0],
        [s, c, 0],
        [0, 0, 1]
      ];
      const Ue = [
        [lambdaE, 0, 0],
        [0, lat, 0],
        [0, 0, lat]
      ];
      return U.mat3Mul(R, Ue);
    }

    function apply2D(M, x, y) {
      return [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y];
    }

    function drawCrystalPanel(ctx, cx, cy, scale, outerMat, latticeMat, title, subLabel, pal, dark, accentColor, showSlipBands, titleY, subY) {
      // Transform outer unit square [-0.5, 0.5]^2
      const corners = [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5]
      ];
      const screenPoly = corners.map(function (pt) {
        const p = apply2D(outerMat, pt[0], pt[1]);
        return [cx + p[0] * scale, cy - p[1] * scale];
      });

      ctx.save();
      // Header text and footer caption with explicit non-overlapping anchors
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(title, cx, titleY !== undefined ? titleY : cy - scale * 0.96);

      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'bottom';
      ctx.fillText(subLabel, cx, subY !== undefined ? subY : cy + scale * 1.02);

      // Outer crystal polygon path
      ctx.beginPath();
      ctx.moveTo(screenPoly[0][0], screenPoly[0][1]);
      for (let i = 1; i < screenPoly.length; i++) {
        ctx.lineTo(screenPoly[i][0], screenPoly[i][1]);
      }
      ctx.closePath();
      ctx.fillStyle = U.withAlpha(accentColor, dark ? 0.12 : 0.08);
      ctx.fill();

      // Clip interior to draw true atomic lattice vectors transformed ONLY by latticeMat
      ctx.save();
      ctx.clip();

      const step = 0.22;
      const e1 = apply2D(latticeMat, step, 0);
      const e2 = apply2D(latticeMat, 0, step);

      // Subtle active slip plane lines inside intermediate / current configs
      if (showSlipBands && gamma > 0.02) {
        ctx.strokeStyle = U.withAlpha(pal.amber, dark ? 0.36 : 0.40);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        for (let k = -4; k <= 4; k++) {
          const ox = cx + e2[0] * k * scale;
          const oy = cy - e2[1] * k * scale;
          ctx.beginPath();
          ctx.moveTo(ox - e1[0] * 10 * scale, oy + e1[1] * 10 * scale);
          ctx.lineTo(ox + e1[0] * 10 * scale, oy - e1[1] * 10 * scale);
          ctx.stroke();
        }
        if (mode === 'double') {
          const s2 = apply2D(latticeMat, step * 0.5, step * Math.sqrt(3) * 0.5);
          const m2 = apply2D(latticeMat, -step * Math.sqrt(3) * 0.5, step * 0.5);
          ctx.strokeStyle = U.withAlpha(pal.teal, dark ? 0.34 : 0.36);
          for (let k = -4; k <= 4; k++) {
            const ox = cx + m2[0] * k * scale;
            const oy = cy - m2[1] * k * scale;
            ctx.beginPath();
            ctx.moveTo(ox - s2[0] * 10 * scale, oy + s2[1] * 10 * scale);
            ctx.lineTo(ox + s2[0] * 10 * scale, oy - s2[1] * 10 * scale);
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);
      }

      // Lattice bonds
      ctx.strokeStyle = U.withAlpha(pal.axis, dark ? 0.36 : 0.32);
      ctx.lineWidth = 1;
      const nGrid = 5;
      for (let i = -nGrid; i <= nGrid; i++) {
        const a0 = [cx + (i * e1[0] - nGrid * e2[0]) * scale, cy - (i * e1[1] - nGrid * e2[1]) * scale];
        const a1 = [cx + (i * e1[0] + nGrid * e2[0]) * scale, cy - (i * e1[1] + nGrid * e2[1]) * scale];
        ctx.beginPath();
        ctx.moveTo(a0[0], a0[1]);
        ctx.lineTo(a1[0], a1[1]);
        ctx.stroke();

        const b0 = [cx + (-nGrid * e1[0] + i * e2[0]) * scale, cy - (-nGrid * e1[1] + i * e2[1]) * scale];
        const b1 = [cx + (nGrid * e1[0] + i * e2[0]) * scale, cy - (nGrid * e1[1] + i * e2[1]) * scale];
        ctx.beginPath();
        ctx.moveTo(b0[0], b0[1]);
        ctx.lineTo(b1[0], b1[1]);
        ctx.stroke();
      }

      // Lattice atoms
      ctx.fillStyle = U.withAlpha(pal.text, dark ? 0.72 : 0.65);
      for (let i = -nGrid; i <= nGrid; i++) {
        for (let j = -nGrid; j <= nGrid; j++) {
          const ax = cx + (i * e1[0] + j * e2[0]) * scale;
          const ay = cy - (i * e1[1] + j * e2[1]) * scale;
          ctx.beginPath();
          ctx.arc(ax, ay, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Crisp outer boundary stroke
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(screenPoly[0][0], screenPoly[0][1]);
      for (let i = 1; i < screenPoly.length; i++) {
        ctx.lineTo(screenPoly[i][0], screenPoly[i][1]);
      }
      ctx.closePath();
      ctx.stroke();

      // Slip direction s and plane normal m pushed forward by latticeMat (F^e for current, I for ref/int)
      const sVec = apply2D(latticeMat, 0.36, 0);
      // Normal transforms contravariantly as (Fe^-T) m; compute exact 2x2 inverse-transpose
      const detL = latticeMat[0][0] * latticeMat[1][1] - latticeMat[0][1] * latticeMat[1][0];
      const invT01 = -latticeMat[1][0] / detL;
      const invT11 = latticeMat[0][0] / detL;
      const mNorm = Math.hypot(invT01, invT11) || 1;
      const mVec = [(invT01 / mNorm) * 0.34, (invT11 / mNorm) * 0.34];

      U.drawArrow(ctx, cx, cy, cx + sVec[0] * scale, cy - sVec[1] * scale, pal.teal, 2.4, 9);
      U.drawArrow(ctx, cx, cy, cx + mVec[0] * scale, cy - mVec[1] * scale, pal.amber, 2.4, 9);

      // Place s and m labels cleanly beyond arrow tips with a crisp matte halo
      const sLen = Math.hypot(sVec[0], sVec[1]) || 1;
      const mLen = Math.hypot(mVec[0], mVec[1]) || 1;
      const sLx = cx + sVec[0] * scale + (sVec[0] / sLen) * 14;
      const sLy = cy - sVec[1] * scale - (sVec[1] / sLen) * 14;
      const mLx = cx + mVec[0] * scale + (mVec[0] / mLen) * 14;
      const mLy = cy - mVec[1] * scale - (mVec[1] / mLen) * 14;

      ctx.font = U.FONT_MONO_BOLD;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = U.withAlpha(pal.bg, 0.88);
      ctx.beginPath();
      ctx.arc(sLx, sLy, 9, 0, Math.PI * 2);
      ctx.arc(mLx, mLy, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.teal;
      ctx.fillText('s', sLx, sLy);

      ctx.fillStyle = pal.amber;
      ctx.fillText('m', mLx, mLy);
      ctx.restore();
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 320, { breakpoint: 560, minH: 540 });
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      const dark = isDarkPalette(pal);

      U.clearCanvas(ctx, w, h, pal);

      const I3 = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1]
      ];
      const Fp = computeFpMat3();
      const Fe = computeFeMat3();
      const F = U.mat3Mul(Fe, Fp);

      const detFp = U.mat3Det(Fp);
      const detFe = U.mat3Det(Fe);
      const detF = U.mat3Det(F);

      dom.readouts.detFp.val.textContent = U.fmt(detFp, 3);
      dom.readouts.detFe.val.textContent = U.fmt(detFe, 3);
      dom.readouts.detF.val.textContent = U.fmt(detF, 3);
      dom.readouts.thetaE.val.textContent = (thetaDeg >= 0 ? '+' : '') + U.fmt(thetaDeg, 1) + '°';

      const stacked = w < 560;
      if (!stacked) {
        const colW = w / 3;
        const scale = Math.min(colW * 0.32, h * 0.31, 92);
        const cy = h * 0.58;
        const c1 = colW * 0.5;
        const c2 = colW * 1.5;
        const c3 = colW * 2.5;
        const titleY = 34;
        const subY = h - 10;

        drawCrystalPanel(ctx, c1, cy, scale, I3, I3, 'B₀ Reference', 'Unstressed lattice', pal, dark, pal.blue, false, titleY, subY);
        drawCrystalPanel(ctx, c2, cy, scale, Fp, I3, 'B* Intermediate', 'Lattice unrotated', pal, dark, pal.teal, true, titleY, subY);
        drawCrystalPanel(ctx, c3, cy, scale, F, Fe, 'B Current', 'Lattice rotated', pal, dark, pal.cardinal, true, titleY, subY);

        // Mapping arrows cleanly seated between title band and deformed crystals
        const aY = Math.max(82, cy - scale * 0.88);
        const gapHalf = Math.min(colW * 0.17, 42);
        U.drawArrow(ctx, c1 + colW * 0.5 - gapHalf, aY, c1 + colW * 0.5 + gapHalf, aY, pal.teal, 2.0, 9);
        U.drawLabelPill(ctx, 'Fp', c1 + colW * 0.5, aY - 17, pal, { font: U.FONT_MONO_BOLD, color: pal.teal, boxH: 22 });

        U.drawArrow(ctx, c2 + colW * 0.5 - gapHalf, aY, c2 + colW * 0.5 + gapHalf, aY, pal.cardinal, 2.0, 9);
        U.drawLabelPill(ctx, 'Fe', c2 + colW * 0.5, aY - 17, pal, { font: U.FONT_MONO_BOLD, color: pal.cardinal, boxH: 22 });

        // Top composite label
        ctx.font = U.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('F = Fe · Fp  (isochoric slip, then elastic stretch & spin)', w * 0.5, 8);
      } else {
        const rowH = (h - 20) / 3;
        const scale = Math.min(w * 0.30, rowH * 0.34, 76);
        const cx = w * 0.5;
        drawCrystalPanel(ctx, cx, 12 + rowH * 0.52, scale, I3, I3, 'B₀ Reference', 'Unstressed', pal, dark, pal.blue, false, 14, 12 + rowH - 6);
        drawCrystalPanel(ctx, cx, 12 + rowH * 1.52, scale, Fp, I3, 'B* Intermediate (Fp)', 'Lattice fixed', pal, dark, pal.teal, true, 12 + rowH + 2, 12 + rowH * 2 - 6);
        drawCrystalPanel(ctx, cx, 12 + rowH * 2.52, scale, F, Fe, 'B Current (Fe · Fp)', 'Lattice spun', pal, dark, pal.cardinal, true, 12 + rowH * 2 + 2, h - 8);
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
   * LAB 3B: 'slip-tensor-lab' (Slide 05 Plastic Velocity Gradient L^p = D^p + W^p)
   * ========================================================================= */
  U.registerLab('slip-tensor-lab', function (mountEl, api) {
    let mode = 'single';
    let phiDeg = 30;
    let gammaDot = 1.0;

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'trLp', label: 'tr(L^p)', value: '0.000' },
        { id: 'normDp', label: '|D^p|', value: '0.707 s⁻¹' },
        { id: 'spinW12', label: 'Spin W^p_12', value: '+0.500 s⁻¹' }
      ],
      sliders: [
        {
          id: 'phi',
          label: 'Slip plane angle φ',
          min: 0,
          max: 90,
          step: 1,
          value: phiDeg,
          format: function (v) { return U.fmt(v, 0) + '°'; }
        },
        {
          id: 'gammaDot',
          label: 'Slip rate γ̇ (s^-1)',
          min: 0.1,
          max: 2.0,
          step: 0.05,
          value: gammaDot,
          format: function (v) { return U.fmt(v, 2); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'single', label: 'Single Slip' },
        { id: 'double', label: 'Double Slip (Symmetric)' }
      ],
      'single',
      function (id) {
        mode = id;
        draw();
      }
    );

    const statusBadge = document.createElement('span');
    statusBadge.className = 'lab-badge-status';
    statusBadge.textContent = 'Shear + lattice spin';
    dom.toolbar.appendChild(statusBadge);

    bindSlider(dom.sliders.phi, function (v) { phiDeg = v; draw(); });
    bindSlider(dom.sliders.gammaDot, function (v) { gammaDot = v; draw(); });

    function computeTensors() {
      const rad = (phiDeg * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      const s1 = [c, s];
      const m1 = [-s, c];
      const s2 = [-c, s];
      const m2 = [s, c];

      let Lp;
      if (mode === 'single') {
        Lp = [
          [gammaDot * s1[0] * m1[0], gammaDot * s1[0] * m1[1]],
          [gammaDot * s1[1] * m1[0], gammaDot * s1[1] * m1[1]]
        ];
      } else {
        const gHalf = 0.5 * gammaDot;
        Lp = [
          [
            gHalf * (s1[0] * m1[0] + s2[0] * m2[0]),
            gHalf * (s1[0] * m1[1] + s2[0] * m2[1])
          ],
          [
            gHalf * (s1[1] * m1[0] + s2[1] * m2[0]),
            gHalf * (s1[1] * m1[1] + s2[1] * m2[1])
          ]
        ];
      }

      const d12 = 0.5 * (Lp[0][1] + Lp[1][0]);
      const w12 = 0.5 * (Lp[0][1] - Lp[1][0]);
      const Dp = [
        [Lp[0][0], d12],
        [d12, Lp[1][1]]
      ];
      const Wp = [
        [0, w12],
        [-w12, 0]
      ];
      const trLp = Lp[0][0] + Lp[1][1];
      const normDp = Math.sqrt(
        Dp[0][0] * Dp[0][0] + 2 * Dp[0][1] * Dp[0][1] + Dp[1][1] * Dp[1][1]
      );

      return {
        s1: s1,
        m1: m1,
        s2: s2,
        m2: m2,
        Lp: Lp,
        Dp: Dp,
        Wp: Wp,
        trLp: trLp,
        normDp: normDp,
        w12: w12
      };
    }

    function fmtSigned(v) {
      if (!isFinite(v) || Math.abs(v) < 5e-4) return '0.00';
      return (v > 0 ? '+' : '') + v.toFixed(2);
    }

    function drawMatrixCard(ctx, box, mat, symbol, subText, accentKey, maxScale, pal, dark, highlightZero) {
      ctx.save();
      ctx.fillStyle = highlightZero
        ? U.withAlpha(pal.teal, dark ? 0.08 : 0.06)
        : pal.bg;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeStyle = highlightZero ? U.withAlpha(pal.teal, 0.55) : pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x, box.y, box.w, box.h);

      const padX = 10;
      const padY = 6;
      const innerW = box.w - padX * 2;
      const innerH = box.h - padY * 2;
      const gap = 4;
      const tileH = Math.max(24, Math.floor((innerH - gap) / 2));
      const tileW = Math.max(58, Math.min(82, Math.floor((innerW - 86) / 2)));
      const matW = tileW * 2 + gap;
      const matH = tileH * 2 + gap;
      const matX = box.x + box.w - padX - matW - 4;
      const matY = box.y + (box.h - matH) * 0.5;

      // Left matrix title and physical role
      const labelMaxW = Math.max(30, matX - box.x - padX - 8);
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x + padX, box.y + 2, labelMaxW, box.h - 4);
      ctx.clip();

      ctx.font = U.FONT_TITLE;
      ctx.fillStyle = pal[accentKey] || pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, box.x + padX, box.y + box.h * 0.36);

      ctx.font = U.FONT_SANS;
      ctx.fillStyle = highlightZero ? pal.teal : pal.textMuted;
      U.drawFittedText(ctx, subText, box.x + padX, box.y + box.h * 0.69, labelMaxW);
      ctx.restore();

      // Square matrix brackets around 2x2 tile grid
      const brk = 5;
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(matX - 1 + brk, matY - 1);
      ctx.lineTo(matX - 3, matY - 1);
      ctx.lineTo(matX - 3, matY + matH + 1);
      ctx.lineTo(matX - 1 + brk, matY + matH + 1);
      ctx.moveTo(matX + matW + 1 - brk, matY - 1);
      ctx.lineTo(matX + matW + 3, matY - 1);
      ctx.lineTo(matX + matW + 3, matY + matH + 1);
      ctx.lineTo(matX + matW + 1 - brk, matY + matH + 1);
      ctx.stroke();

      // 2x2 signed heat-tiles with >= 15px monospace values
      const posColor = accentKey === 'amber' ? pal.amber : pal.cardinal;
      const negColor = pal.blue;
      const maxAlpha = dark ? 0.34 : 0.24;

      ctx.font = U.FONT_MONO_BOLD;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const val = mat[r][c];
          const tx = matX + c * (tileW + gap);
          const ty = matY + r * (tileH + gap);
          const mag = Math.abs(val);
          const isZero = mag < 5e-4;

          if (isZero) {
            ctx.fillStyle = pal.surface2;
          } else {
            const norm = U.clamp(mag / Math.max(maxScale, 0.25), 0, 1);
            const alpha = 0.08 + norm * (maxAlpha - 0.08);
            ctx.fillStyle = U.withAlpha(val > 0 ? posColor : negColor, alpha);
          }
          ctx.fillRect(tx, ty, tileW, tileH);
          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 0.8;
          ctx.strokeRect(tx, ty, tileW, tileH);

          ctx.fillStyle = isZero ? pal.textMuted : pal.text;
          ctx.fillText(fmtSigned(val), tx + tileW * 0.5, ty + tileH * 0.5 + 0.5);
        }
      }
      ctx.restore();
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 340, { breakpoint: 520, minH: 580 });
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      const dark = isDarkPalette(pal);

      U.clearCanvas(ctx, w, h, pal);

      const res = computeTensors();
      const isDouble = mode === 'double';

      dom.readouts.trLp.val.textContent = U.fmt(res.trLp, 3);
      dom.readouts.normDp.val.textContent = U.fmt(res.normDp, 3) + ' s⁻¹';
      const wSign = res.w12 > 5e-4 ? '+' : '';
      dom.readouts.spinW12.val.textContent = wSign + U.fmt(res.w12, 3) + ' s⁻¹';

      if (isDouble) {
        statusBadge.textContent = res.normDp < 1e-3
          ? 'Opposite shears cancel (Lᵖ = 0)'
          : 'Symmetric slip: Wᵖ = 0 (spin-free)';
      } else {
        statusBadge.textContent = 'Single slip: shear + spin';
      }

      const stacked = w < 520;
      const leftBox = stacked
        ? { x: 8, y: 8, w: w - 16, h: Math.floor(h * 0.47) }
        : { x: 8, y: 8, w: Math.floor(w * 0.49) - 10, h: h - 16 };
      const rightBox = stacked
        ? { x: 8, y: leftBox.y + leftBox.h + 10, w: w - 16, h: h - leftBox.h - 26 }
        : { x: leftBox.x + leftBox.w + 10, y: 8, w: w - leftBox.w - 26, h: h - 16 };

      // ---------------------------------------------------------------------
      // LEFT PANEL: Material element, slip plane (s, m), and v^p = L^p x field
      // ---------------------------------------------------------------------
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(leftBox.x, leftBox.y, leftBox.w, leftBox.h);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(leftBox.x, leftBox.y, leftBox.w, leftBox.h);

      const lPad = 12;
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(isDouble ? 'Symmetric Double Slip' : 'Single Slip Velocity', leftBox.x + lPad, leftBox.y + 10);

      if (leftBox.w >= 285) {
        ctx.font = U.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.fillText('φ = ' + U.fmt(phiDeg, 0) + '°', leftBox.x + leftBox.w - lPad, leftBox.y + 10);
      }

      const plotTop = leftBox.y + 36;
      const plotBot = leftBox.y + leftBox.h - 32;
      const availW = Math.max(80, leftBox.w - 24);
      const availH = Math.max(80, plotBot - plotTop);
      const cx = leftBox.x + leftBox.w * 0.5;
      const cy = plotTop + availH * 0.5;
      const R = Math.max(34, Math.min(availW, availH) * 0.30);

      // Clip interior geometry strictly inside leftBox plot region
      ctx.save();
      ctx.beginPath();
      ctx.rect(leftBox.x + 2, plotTop, leftBox.w - 4, availH);
      ctx.clip();

      // Subtle reference axes
      U.drawDashed(ctx, cx - R * 1.48, cy, cx + R * 1.48, cy, pal.grid, [4, 4], 1);
      U.drawDashed(ctx, cx, cy - R * 1.48, cx, cy + R * 1.48, pal.grid, [4, 4], 1);

      // Oriented slip plane traces through center
      const planeSpan = R * 1.42;
      U.drawDashed(
        ctx,
        cx - res.s1[0] * planeSpan,
        cy + res.s1[1] * planeSpan,
        cx + res.s1[0] * planeSpan,
        cy - res.s1[1] * planeSpan,
        U.withAlpha(pal.teal, 0.55),
        [6, 4],
        1.5
      );
      if (isDouble) {
        U.drawDashed(
          ctx,
          cx - res.s2[0] * planeSpan,
          cy + res.s2[1] * planeSpan,
          cx + res.s2[0] * planeSpan,
          cy - res.s2[1] * planeSpan,
          U.withAlpha(pal.teal, 0.38),
          [4, 4],
          1.3
        );
      }

      // Reference circular material element
      ctx.fillStyle = U.withAlpha(pal.blue, dark ? 0.10 : 0.07);
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Instantaneous displaced boundary x + dt * L^p x (shows stretch + spin)
      const dtVis = 0.21;
      const nLoop = 64;
      ctx.strokeStyle = U.withAlpha(pal.cardinal, 0.58);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i <= nLoop; i++) {
        const ang = (i / nLoop) * Math.PI * 2;
        const x1 = Math.cos(ang);
        const x2 = Math.sin(ang);
        const v1 = res.Lp[0][0] * x1 + res.Lp[0][1] * x2;
        const v2 = res.Lp[1][0] * x1 + res.Lp[1][1] * x2;
        const px = cx + (x1 + dtVis * v1) * R;
        const py = cy - (x2 + dtVis * v2) * R;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      // Perimeter velocity field arrows v^p = L^p x
      const vScale = R * 0.23;
      const nArrows = 12;
      for (let k = 0; k < nArrows; k++) {
        const ang = (k / nArrows) * Math.PI * 2;
        const x1 = Math.cos(ang);
        const x2 = Math.sin(ang);
        const v1 = res.Lp[0][0] * x1 + res.Lp[0][1] * x2;
        const v2 = res.Lp[1][0] * x1 + res.Lp[1][1] * x2;
        const sx = cx + x1 * R;
        const sy = cy - x2 * R;
        const tx = sx + v1 * vScale;
        const ty = sy - v2 * vScale;
        if (Math.hypot(tx - sx, ty - sy) >= 2.2) {
          U.drawArrow(ctx, sx, sy, tx, ty, pal.cardinal, 2.0, 8);
        }
      }

      // Conjugate system 2 faint arrows in symmetric double slip
      if (isDouble) {
        const secLen = R * 0.42;
        U.drawArrow(ctx, cx, cy, cx + res.s2[0] * secLen, cy - res.s2[1] * secLen, U.withAlpha(pal.teal, 0.48), 1.8, 7);
        U.drawArrow(ctx, cx, cy, cx + res.m2[0] * secLen, cy - res.m2[1] * secLen, U.withAlpha(pal.amber, 0.48), 1.8, 7);
      }

      // Primary unit slip direction s (teal) and normal m (amber)
      const vecLen = R * 0.56;
      U.drawArrow(ctx, cx, cy, cx + res.s1[0] * vecLen, cy - res.s1[1] * vecLen, pal.teal, 2.5, 9);
      U.drawArrow(ctx, cx, cy, cx + res.m1[0] * vecLen, cy - res.m1[1] * vecLen, pal.amber, 2.5, 9);

      // Clean non-overlapping s and m vector labels (always 90 deg apart) with crisp halo
      const lblR = R * 0.75;
      const sxLbl = cx + res.s1[0] * lblR;
      const syLbl = cy - res.s1[1] * lblR;
      const mxLbl = cx + res.m1[0] * lblR;
      const myLbl = cy - res.m1[1] * lblR;
      ctx.fillStyle = U.withAlpha(pal.surface, 0.85);
      ctx.beginPath();
      ctx.arc(sxLbl, syLbl, 10, 0, Math.PI * 2);
      ctx.arc(mxLbl, myLbl, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = U.FONT_MONO_BOLD;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pal.teal;
      ctx.fillText(isDouble ? 's₁' : 's', sxLbl, syLbl);
      ctx.fillStyle = pal.amber;
      ctx.fillText(isDouble ? 'm₁' : 'm', mxLbl, myLbl);

      // Clockwise plastic spin arc indicator in top-right of plot when W^p != 0
      if (Math.abs(res.w12) > 5e-4) {
        const spinX = leftBox.x + leftBox.w - 30;
        const spinY = plotTop + 26;
        const spinR = 13;
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(spinX, spinY, spinR, -Math.PI * 0.85, Math.PI * 0.35, false);
        ctx.stroke();
        const aEnd = Math.PI * 0.35;
        const ax = spinX + Math.cos(aEnd) * spinR;
        const ay = spinY + Math.sin(aEnd) * spinR;
        const tx = -Math.sin(aEnd);
        const ty = Math.cos(aEnd);
        U.drawArrow(ctx, ax - tx * 8, ay - ty * 8, ax + tx * 2, ay + ty * 2, pal.amber, 2.0, 7);
      }
      ctx.restore();

      // Compact bottom key inside leftBox (strictly >= 15px)
      const footY = leftBox.y + leftBox.h - 16;
      ctx.font = U.FONT_MONO;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      let kx = leftBox.x + lPad;
      const keyItems = [
        { label: 's', color: pal.teal },
        { label: 'm', color: pal.amber },
        { label: 'vᵖ', color: pal.cardinal }
      ];
      for (let i = 0; i < keyItems.length; i++) {
        ctx.strokeStyle = keyItems[i].color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(kx, footY);
        ctx.lineTo(kx + 12, footY);
        ctx.stroke();
        ctx.fillStyle = pal.text;
        ctx.fillText(keyItems[i].label, kx + 16, footY + 0.5);
        kx += 16 + ctx.measureText(keyItems[i].label).width + 14;
      }
      if (leftBox.w >= 250) {
        ctx.font = U.FONT_MONO;
        ctx.textAlign = 'right';
        ctx.fillStyle = isDouble ? pal.teal : pal.amber;
        ctx.fillText(isDouble ? 'Wᵖ = 0' : 'Wᵖ ≠ 0', leftBox.x + leftBox.w - lPad, footY + 0.5);
      }
      ctx.restore();

      // ---------------------------------------------------------------------
      // RIGHT PANEL: 2x2 Matrix Heat-Tiles for L^p, D^p, and W^p
      // ---------------------------------------------------------------------
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);

      const rPad = 12;
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Lᵖ = Dᵖ + Wᵖ', rightBox.x + rPad, rightBox.y + 10);

      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'right';
      ctx.fillText('tr(Lᵖ) = 0', rightBox.x + rightBox.w - rPad, rightBox.y + 10);

      const cardsTop = rightBox.y + 38;
      const cardsGap = 8;
      const cardsAvailH = Math.max(180, rightBox.h - 48);
      const cardH = Math.floor((cardsAvailH - cardsGap * 2) / 3);
      const cardW = rightBox.w - rPad * 2;
      const maxScale = Math.max(gammaDot, 0.5);

      drawMatrixCard(
        ctx,
        { x: rightBox.x + rPad, y: cardsTop, w: cardW, h: cardH },
        res.Lp,
        'Lᵖ',
        'Total',
        'cardinal',
        maxScale,
        pal,
        dark,
        false
      );
      drawMatrixCard(
        ctx,
        { x: rightBox.x + rPad, y: cardsTop + cardH + cardsGap, w: cardW, h: cardH },
        res.Dp,
        'Dᵖ',
        'Stretch',
        'teal',
        maxScale,
        pal,
        dark,
        false
      );
      drawMatrixCard(
        ctx,
        { x: rightBox.x + rPad, y: cardsTop + (cardH + cardsGap) * 2, w: cardW, h: cardH },
        res.Wp,
        'Wᵖ',
        isDouble ? 'Zero spin' : 'Spin',
        'amber',
        maxScale,
        pal,
        dark,
        isDouble
      );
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

  /* =========================================================================
   * LAB 4: 'schmid-fcc-bcc' (Slide 06 Schmid Law & Interactive Stereographic Triangle)
   * ========================================================================= */
  U.registerLab('schmid-fcc-bcc', function (mountEl, api) {
    let crystal = 'fcc';
    // Stereographic coordinates (X, Y) in standard sector
    let stereoX = 0.24;
    let stereoY = 0.11;
    let isDragging = false;

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      touchAction: 'none',
      cursor: 'grab',
      readouts: [
        { id: 'hkl', label: 'Loading [hkl]', value: '[123]' },
        { id: 'maxM', label: 'Max m', value: '0.467' },
        { id: 'yieldRatio', label: 'Yield σ/τ_0', value: '2.14' }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'fcc', label: 'FCC {111}<110>' },
        { id: 'bcc', label: 'BCC {110}<111>' },
        { id: 'hcp', label: 'HCP (Mg)' }
      ],
      'fcc',
      function (id) {
        crystal = id;
        if (crystal === 'hcp') {
          stereoX = 0.39;
          stereoY = 0.09;
        } else {
          stereoX = 0.24;
          stereoY = 0.11;
        }
        heatCache.key = '';
        draw();
      }
    );

    const hintBadge = document.createElement('span');
    hintBadge.className = 'lab-badge-status';
    hintBadge.textContent = 'Drag handle in triangle';
    dom.toolbar.appendChild(hintBadge);

    const SQRT2 = Math.SQRT2;
    const X_MAX_CUBIC = SQRT2 - 1; // 0.41421356
    const Y_MAX_CUBIC = (Math.sqrt(3) - 1) * 0.5; // 0.3660254
    const HCP_ANGLE = Math.PI / 6; // 30 deg wedge

    function clampStereo(x, y, mode) {
      if (mode === 'hcp') {
        const rx = Math.max(0, x);
        const ry = Math.max(0, y);
        let r = Math.hypot(rx, ry);
        let ang = r > 1e-9 ? Math.atan2(ry, rx) : 0;
        ang = U.clamp(ang, 0, HCP_ANGLE);
        r = U.clamp(r, 0, 1.0);
        return [r * Math.cos(ang), r * Math.sin(ang)];
      }
      let cx = Math.max(0, x);
      let cy = Math.max(0, y);
      if (cy > cx) {
        const m = 0.5 * (cx + cy);
        cx = m;
        cy = m;
      }
      const dx = cx + 1;
      const dy = cy;
      const dist = Math.hypot(dx, dy);
      if (dist > SQRT2) {
        cx = -1 + (SQRT2 * dx) / dist;
        cy = (SQRT2 * dy) / dist;
        if (cy < 0) cy = 0;
        if (cy > cx) {
          cx = Y_MAX_CUBIC;
          cy = Y_MAX_CUBIC;
        }
      }
      return [cx, cy];
    }

    function insideSector(x, y, mode) {
      if (mode === 'hcp') {
        if (x < 0 || y < 0) return false;
        const r2 = x * x + y * y;
        if (r2 > 1.0001) return false;
        return y <= x * Math.tan(HCP_ANGLE) + 1e-6;
      }
      if (y < -1e-6 || y > x + 1e-6) return false;
      return (x + 1) * (x + 1) + y * y <= 2.0002;
    }

    function stereoToAxis(x, y, mode) {
      const r2 = x * x + y * y;
      const inv = 1 / (1 + r2);
      if (mode === 'hcp') {
        return U.vecUnit([2 * x * inv, 2 * y * inv, (1 - r2) * inv]);
      }
      // Standard triangle [001]-[011]-[111]: u_z >= u_y >= u_x >= 0
      return U.vecUnit([2 * y * inv, 2 * x * inv, (1 - r2) * inv]);
    }

    function evaluateAxis(u, mode) {
      const systems = U.SLIP_FAMILIES[mode] || U.SLIP_FAMILIES.fcc;
      const list = [];
      for (let i = 0; i < systems.length; i++) {
        const sys = systems[i];
        const mVal = U.schmidFactor(u, sys);
        const eff = mVal / (sys.crssRel || 1.0);
        list.push({
          sys: sys,
          m: mVal,
          eff: eff
        });
      }
      list.sort(function (a, b) {
        return b.eff - a.eff;
      });
      return list;
    }

    function formatMillerAxis(u, mode) {
      if (mode === 'hcp') {
        const chi = (Math.acos(U.clamp(u[2], -1, 1)) * 180) / Math.PI;
        const psi = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
        return 'χ=' + U.fmt(chi, 0) + '°, ψ=' + U.fmt(psi, 0) + '°';
      }
      let best = [0, 0, 1];
      let bestDot = -1;
      for (let l = 1; l <= 7; l++) {
        for (let k = 0; k <= l; k++) {
          for (let h = 0; h <= k; h++) {
            const norm = Math.hypot(h, k, l);
            const d = (h * u[0] + k * u[1] + l * u[2]) / norm;
            if (d > bestDot + 1e-6) {
              bestDot = d;
              best = [h, k, l];
            }
          }
        }
      }
      return '[' + best[0] + best[1] + best[2] + ']';
    }

    const heatCache = {
      key: '',
      canvas: document.createElement('canvas')
    };

    let mapBox = { ox: 0, oy: 0, scale: 100 };

    function stereoToScreen(sx, sy) {
      return [mapBox.ox + sx * mapBox.scale, mapBox.oy - sy * mapBox.scale];
    }

    function screenToStereo(px, py) {
      return [(px - mapBox.ox) / mapBox.scale, (mapBox.oy - py) / mapBox.scale];
    }

    function ensureHeatmap(boxW, boxH, pal) {
      const dark = isDarkPalette(pal);
      const key = crystal + '_' + boxW + '_' + boxH + '_' + (dark ? 'd' : 'l');
      if (heatCache.key === key) return;
      heatCache.key = key;
      const off = heatCache.canvas;
      const stepPx = 2;
      const gw = Math.max(4, Math.floor(boxW / stepPx));
      const gh = Math.max(4, Math.floor(boxH / stepPx));
      off.width = gw;
      off.height = gh;
      const octx = off.getContext('2d');
      octx.clearRect(0, 0, gw, gh);

      const effMin = crystal === 'hcp' ? 0.05 : 0.25;
      const effMax = 0.50;
      const systems = U.SLIP_FAMILIES[crystal];

      for (let j = 0; j < gh; j++) {
        const py = (j + 0.5) * stepPx;
        for (let i = 0; i < gw; i++) {
          const px = (i + 0.5) * stepPx;
          const sx = (px - mapBox.localOx) / mapBox.scale;
          const sy = (mapBox.localOy - py) / mapBox.scale;
          if (!insideSector(sx, sy, crystal)) continue;
          const u = stereoToAxis(sx, sy, crystal);
          let bestEff = 0;
          for (let s = 0; s < systems.length; s++) {
            const sys = systems[s];
            const eff = U.schmidFactor(u, sys) / (sys.crssRel || 1.0);
            if (eff > bestEff) bestEff = eff;
          }
          const tNorm = U.clamp((bestEff - effMin) / (effMax - effMin), 0, 1);
          octx.fillStyle = U.stressHeatColor(tNorm, pal, dark ? 0.90 : 0.86);
          octx.fillRect(i, j, 1, 1);
        }
      }
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 340, { breakpoint: 560, minH: 520 });
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      const dark = isDarkPalette(pal);

      U.clearCanvas(ctx, w, h, pal);

      const stacked = w < 560;
      const leftBox = stacked
        ? { x: 14, y: 12, w: w - 28, h: Math.floor(h * 0.50) }
        : { x: 14, y: 12, w: Math.floor(w * 0.50) - 18, h: h - 24 };
      const rightBox = stacked
        ? { x: 14, y: leftBox.y + leftBox.h + 12, w: w - 28, h: h - leftBox.h - 32 }
        : { x: leftBox.x + leftBox.w + 14, y: 12, w: w - leftBox.w - 42, h: h - 24 };

      // Configure stereographic mapping inside leftBox
      const xSpan = crystal === 'hcp' ? 1.0 : X_MAX_CUBIC;
      const ySpan = crystal === 'hcp' ? 0.5 : Y_MAX_CUBIC;
      const padL = 32;
      const padR = 54;
      const padT = 54;
      const padB = 64;
      const availW = Math.max(60, leftBox.w - padL - padR);
      const availH = Math.max(60, leftBox.h - padT - padB);
      const scale = Math.min(availW / xSpan, availH / ySpan);
      const usedW = xSpan * scale;
      const usedH = ySpan * scale;
      const localOx = padL + (availW - usedW) * 0.45;
      const localOy = padT + (availH + usedH) * 0.5;
      mapBox = {
        ox: leftBox.x + localOx,
        oy: leftBox.y + localOy,
        localOx: localOx,
        localOy: localOy,
        scale: scale
      };

      // Left title
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        crystal === 'hcp' ? 'HCP Inverse Pole Sector' : 'Standard Stereographic Triangle',
        leftBox.x + 6,
        leftBox.y + 4
      );

      // Paint cached high-res heatmap
      ensureHeatmap(Math.floor(leftBox.w), Math.floor(leftBox.h), pal);
      ctx.drawImage(heatCache.canvas, leftBox.x, leftBox.y, leftBox.w, leftBox.h);

      // Draw crisp sector boundary
      ctx.save();
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const p0 = stereoToScreen(0, 0);
      ctx.moveTo(p0[0], p0[1]);
      if (crystal === 'hcp') {
        const p1 = stereoToScreen(1, 0);
        ctx.lineTo(p1[0], p1[1]);
        for (let k = 1; k <= 36; k++) {
          const ang = (HCP_ANGLE * k) / 36;
          const pt = stereoToScreen(Math.cos(ang), Math.sin(ang));
          ctx.lineTo(pt[0], pt[1]);
        }
        ctx.closePath();
      } else {
        const p1 = stereoToScreen(X_MAX_CUBIC, 0);
        ctx.lineTo(p1[0], p1[1]);
        const aMax = Math.atan2(Y_MAX_CUBIC, Y_MAX_CUBIC + 1);
        for (let k = 1; k <= 36; k++) {
          const ang = (aMax * k) / 36;
          const sx = -1 + SQRT2 * Math.cos(ang);
          const sy = SQRT2 * Math.sin(ang);
          const pt = stereoToScreen(sx, sy);
          ctx.lineTo(pt[0], pt[1]);
        }
        ctx.closePath();
      }
      ctx.stroke();

      // Vertex labels cleanly placed outside corners
      ctx.font = U.FONT_MONO_BOLD;
      ctx.fillStyle = pal.text;
      if (crystal === 'hcp') {
        const v0 = stereoToScreen(0, 0);
        const v1 = stereoToScreen(1, 0);
        const v2 = stereoToScreen(Math.cos(HCP_ANGLE), Math.sin(HCP_ANGLE));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('[0001]', v0[0], v0[1] + 8);
        ctx.textAlign = 'right';
        ctx.fillText('[2-1-10]', v1[0] + 10, v1[1] + 8);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('[10-10]', v2[0] - 12, v2[1] - 6);
      } else {
        const v0 = stereoToScreen(0, 0);
        const v1 = stereoToScreen(X_MAX_CUBIC, 0);
        const v2 = stereoToScreen(Y_MAX_CUBIC, Y_MAX_CUBIC);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('[001]', v0[0], v0[1] + 8);
        ctx.fillText('[011]', v1[0], v1[1] + 8);
        ctx.textBaseline = 'bottom';
        ctx.fillText('[111]', v2[0], v2[1] - 8);
      }

      // Horizontal colorbar below sector
      const cbX = leftBox.x + 14;
      const cbW = Math.min(220, leftBox.w - 28);
      const cbY = leftBox.y + leftBox.h - 24;
      const cbH = 10;
      for (let i = 0; i < cbW; i++) {
        ctx.fillStyle = U.stressHeatColor(i / Math.max(1, cbW - 1), pal, 0.92);
        ctx.fillRect(cbX + i, cbY, 1.5, cbH);
      }
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(cbX, cbY, cbW, cbH);
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(crystal === 'hcp' ? '0.05' : '0.25', cbX, cbY - 3);
      ctx.textAlign = 'center';
      ctx.fillText(crystal === 'hcp' ? 'Eff. m' : 'Max m', cbX + cbW * 0.5, cbY - 3);
      ctx.textAlign = 'right';
      ctx.fillText('0.50', cbX + cbW, cbY - 3);

      // Evaluate current loading axis
      const clamped = clampStereo(stereoX, stereoY, crystal);
      stereoX = clamped[0];
      stereoY = clamped[1];
      const u = stereoToAxis(stereoX, stereoY, crystal);
      const ranked = evaluateAxis(u, crystal);
      const top1 = ranked[0];
      const yieldRatio = 1 / Math.max(top1.eff, 1e-4);

      dom.readouts.hkl.val.textContent = formatMillerAxis(u, crystal);
      dom.readouts.maxM.val.textContent = U.fmt(top1.m, 3);
      dom.readouts.yieldRatio.val.textContent = U.fmt(yieldRatio, 2);

      // Draw draggable handle on stereographic sector
      const hp = stereoToScreen(stereoX, stereoY);
      ctx.fillStyle = pal.bg;
      ctx.beginPath();
      ctx.arc(hp[0], hp[1], 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(hp[0], hp[1], 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Right Panel: Top-3 Slip Systems bars + 2D Slip Geometry Schematic
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);

      const pad = 12;
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Top-3 Active Slip Systems', rightBox.x + pad, rightBox.y + 10);

      const barColors = [pal.cardinal, pal.teal, pal.blue];
      const rowStartY = rightBox.y + 38;
      const rowH = 44;
      const maxBarW = Math.max(60, rightBox.w - pad * 2);
      for (let i = 0; i < 3 && i < ranked.length; i++) {
        const item = ranked[i];
        const ry = rowStartY + i * rowH;
        const sysLabel = item.sys.label.replace(' (0001)', ' ');
        let metricStr = crystal === 'hcp'
          ? 'η=' + U.fmt(item.eff, 2) + ' (m=' + U.fmt(item.m, 2) + ')'
          : 'm = ' + U.fmt(item.m, 3);
        ctx.font = U.FONT_SANS;
        const lwLabel = ctx.measureText(sysLabel).width;
        ctx.font = U.FONT_MONO;
        if (lwLabel + ctx.measureText(metricStr).width + 10 > maxBarW) {
          metricStr = crystal === 'hcp' ? 'η=' + U.fmt(item.eff, 2) : U.fmt(item.m, 3);
        }

        ctx.font = U.FONT_SANS;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(sysLabel, rightBox.x + pad, ry);

        ctx.font = U.FONT_MONO;
        ctx.textAlign = 'right';
        ctx.fillStyle = barColors[i];
        ctx.fillText(metricStr, rightBox.x + rightBox.w - pad, ry);

        const trackY = ry + 21;
        const trackH = 10;
        ctx.fillStyle = U.withAlpha(pal.axis, 0.18);
        ctx.fillRect(rightBox.x + pad, trackY, maxBarW, trackH);
        const fillFrac = U.clamp(item.eff / 0.5, 0, 1);
        ctx.fillStyle = barColors[i];
        ctx.fillRect(rightBox.x + pad, trackY, maxBarW * fillFrac, trackH);
      }

      // Bottom half of right panel: 2D projected slip plane (phi, lambda) schematic
      const geomTop = rowStartY + 3 * rowH + 6;
      const geomH = rightBox.y + rightBox.h - geomTop - 10;
      if (geomH >= 74) {
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rightBox.x + pad, geomTop);
        ctx.lineTo(rightBox.x + rightBox.w - pad, geomTop);
        ctx.stroke();

        const cosPhi = U.clamp(Math.abs(U.vecDot(u, top1.sys.m)), 0, 1);
        const cosLam = U.clamp(Math.abs(U.vecDot(u, top1.sys.s)), 0, 1);
        const phiDeg = (Math.acos(cosPhi) * 180) / Math.PI;
        const lamDeg = (Math.acos(cosLam) * 180) / Math.PI;

        const rodCx = rightBox.x + Math.min(46, rightBox.w * 0.18);
        const rodCy = geomTop + geomH * 0.54;
        const rodW = 28;
        const rodH = Math.min(geomH * 0.70, 72);

        // Crystal cylinder silhouette
        ctx.fillStyle = U.withAlpha(pal.blue, dark ? 0.14 : 0.09);
        ctx.fillRect(rodCx - rodW * 0.5, rodCy - rodH * 0.5, rodW, rodH);
        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(rodCx - rodW * 0.5, rodCy - rodH * 0.5, rodW, rodH);

        // Vertical tensile axis arrow
        U.drawArrow(ctx, rodCx, rodCy + rodH * 0.52, rodCx, rodCy - rodH * 0.66, pal.textMuted, 1.5, 7);

        // Slip plane trace tilted by phi from horizontal (normal at phi from vertical)
        const phiRad = (phiDeg * Math.PI) / 180;
        const px = Math.cos(phiRad) * (rodW * 0.65);
        const py = Math.sin(phiRad) * (rodW * 0.65);
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(rodCx - px, rodCy + py);
        ctx.lineTo(rodCx + px, rodCy - py);
        ctx.stroke();

        // Slip plane normal m vector (angle phi from vertical)
        const nx = Math.sin(phiRad) * 26;
        const ny = -Math.cos(phiRad) * 26;
        U.drawArrow(ctx, rodCx, rodCy, rodCx + nx, rodCy + ny, pal.amber, 2.0, 7);

        // Angle readouts to the right of the schematic (clipped cleanly to rightBox)
        const tx = rodCx + rodW * 0.5 + 20;
        ctx.save();
        ctx.beginPath();
        ctx.rect(tx - 2, geomTop + 2, Math.max(20, rightBox.x + rightBox.w - tx - 6), geomH);
        ctx.clip();
        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('Primary Geometry', tx, geomTop + 10);

        ctx.font = U.FONT_MONO;
        ctx.fillStyle = pal.amber;
        ctx.fillText('φ = ' + U.fmt(phiDeg, 1) + '° (u,m)', tx, geomTop + 34);
        ctx.fillStyle = pal.teal;
        ctx.fillText('λ = ' + U.fmt(lamDeg, 1) + '° (u,s)', tx, geomTop + 56);
        ctx.restore();
      }
      ctx.restore();
    }

    function updateFromPointer(evt) {
      const pt = getCanvasPoint(dom.canvas, evt);
      const s = screenToStereo(pt.x, pt.y);
      const clamped = clampStereo(s[0], s[1], crystal);
      stereoX = clamped[0];
      stereoY = clamped[1];
      draw();
    }

    dom.canvas.addEventListener('pointerdown', function (evt) {
      isDragging = true;
      dom.canvas.style.cursor = 'grabbing';
      if (dom.canvas.setPointerCapture) dom.canvas.setPointerCapture(evt.pointerId);
      updateFromPointer(evt);
    });

    dom.canvas.addEventListener('pointermove', function (evt) {
      if (!isDragging) return;
      updateFromPointer(evt);
    });

    function endDrag(evt) {
      if (!isDragging) return;
      isDragging = false;
      dom.canvas.style.cursor = 'grab';
      if (dom.canvas.releasePointerCapture && evt && evt.pointerId !== undefined) {
        try { dom.canvas.releasePointerCapture(evt.pointerId); } catch (e) {}
      }
    }
    dom.canvas.addEventListener('pointerup', endDrag);
    dom.canvas.addEventListener('pointercancel', endDrag);

    draw();
    return {
      onResize: draw,
      onThemeChange: function () {
        heatCache.key = '';
        draw();
      },
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 5: 'rate-indep-vs-visco' (Slide 06 Rate-Independent vs. Viscoplastic)
   * ========================================================================= */
  U.registerLab('rate-indep-vs-visco', function (mountEl, api) {
    let viewMode = 'both';
    let mSens = 0.08;
    let thetaDeg = 45;

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'mVal', label: 'm', value: '0.080' },
        { id: 'nVal', label: 'n = 1/m', value: '12.5' },
        { id: 'f1', label: 'γ̇_1/γ̇_tot', value: '0.500' },
        { id: 'f2', label: 'γ̇_2/γ̇_tot', value: '0.500' }
      ],
      sliders: [
        {
          id: 'mSens',
          label: 'Rate sensitivity m',
          min: 0.02,
          max: 0.25,
          step: 0.005,
          value: mSens,
          format: function (v) { return U.fmt(v, 3); }
        },
        {
          id: 'theta',
          label: 'Stress angle θ',
          min: 0,
          max: 90,
          step: 1,
          value: thetaDeg,
          format: function (v) { return U.fmt(v, 0) + '°'; }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'yield', label: 'Yield Surface' },
        { id: 'flow', label: 'Flow Curve' },
        { id: 'both', label: 'Both' }
      ],
      'both',
      function (id) {
        viewMode = id;
        draw();
      }
    );

    const statusBadge = document.createElement('span');
    statusBadge.className = 'lab-badge-status';
    statusBadge.textContent = 'Vertex fan vs. unique γ̇';
    dom.toolbar.appendChild(statusBadge);

    bindSlider(dom.sliders.mSens, function (v) { mSens = v; draw(); });
    bindSlider(dom.sliders.theta, function (v) { thetaDeg = v; draw(); });

    // Overflow-safe viscoplastic equipotential radius: (|cos|^p + |sin|^p)^(-1/p)
    function viscoRadius(ang, m) {
      const p = 1 + 1 / m;
      const ca = Math.abs(Math.cos(ang));
      const sa = Math.abs(Math.sin(ang));
      const big = Math.max(ca, sa, 1e-12);
      const sum = Math.pow(ca / big, p) + Math.pow(sa / big, p);
      return (1 / big) * Math.pow(sum, -1 / p);
    }

    // Overflow-safe slip-rate fractions at stress angle theta
    function slipFractions(ang, m) {
      const n = 1 / m;
      const ca = Math.abs(Math.cos(ang));
      const sa = Math.abs(Math.sin(ang));
      const big = Math.max(ca, sa, 1e-12);
      const w1 = Math.pow(ca / big, n);
      const w2 = Math.pow(sa / big, n);
      const tot = w1 + w2;
      return [w1 / tot, w2 / tot];
    }

    function drawYieldSurface(ctx, region, pal, dark) {
      const padL = 62;
      const padR = 22;
      const padT = 38;
      const padB = 50;
      const side = Math.max(80, Math.min(region.w - padL - padR, region.h - padT - padB));
      const box = {
        x: region.x + padL + (region.w - padL - padR - side) * 0.5,
        y: region.y + padT + (region.h - padT - padB - side) * 0.5,
        w: side,
        h: side
      };

      const lim = 1.4;
      const nT = side < 200 ? 2 : 4;
      U.drawPlotAxes(ctx, box, pal, {
        xMin: -lim,
        xMax: lim,
        yMin: -lim,
        yMax: lim,
        xTicks: nT,
        yTicks: nT,
        xDigits: 1,
        yDigits: 1,
        xLabel: 'τ₁ / g',
        title: ''
      });
      safePlotTitle(ctx, box, pal, 'Yield Surface (τ₁/g, τ₂/g)', '');

      function toX(v) { return box.x + ((v + lim) / (2 * lim)) * box.w; }
      function toY(v) { return box.y + box.h - ((v + lim) / (2 * lim)) * box.h; }

      // Origin crosshair
      U.drawDashed(ctx, toX(-lim), toY(0), toX(lim), toY(0), pal.axis, [3, 4], 1);
      U.drawDashed(ctx, toX(0), toY(-lim), toX(0), toY(lim), pal.axis, [3, 4], 1);

      // Rate-independent sharp square yield polygon: |tau1/g|<=1, |tau2/g|<=1
      ctx.save();
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(toX(-1), toY(1), toX(1) - toX(-1), toY(-1) - toY(1));
      ctx.setLineDash([]);

      // Smooth viscoplastic equipotential contour
      const nPts = 240;
      ctx.beginPath();
      for (let i = 0; i <= nPts; i++) {
        const ang = (i / nPts) * Math.PI * 2;
        const r = viscoRadius(ang, mSens);
        const px = toX(r * Math.cos(ang));
        const py = toY(r * Math.sin(ang));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = U.withAlpha(pal.teal, dark ? 0.14 : 0.10);
      ctx.fill();
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Vertex ambiguity normal cone fan at (1, 1) when theta is near 45 deg
      const nearVertex = Math.abs(thetaDeg - 45) <= 8;
      if (nearVertex) {
        const vx = toX(1);
        const vy = toY(1);
        const fanR = Math.min(34, box.w * 0.16);
        ctx.fillStyle = U.withAlpha(pal.amber, dark ? 0.28 : 0.24);
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.arc(vx, vy, fanR, -Math.PI * 0.5, 0, false);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Stress vector at angle theta and unique viscoplastic flow normal
      const thRad = (thetaDeg * Math.PI) / 180;
      const rTh = viscoRadius(thRad, mSens);
      const t1 = rTh * Math.cos(thRad);
      const t2 = rTh * Math.sin(thRad);
      const sx = toX(t1);
      const sy = toY(t2);

      U.drawArrow(ctx, toX(0), toY(0), sx, sy, pal.text, 2.0, 9);

      const fr = slipFractions(thRad, mSens);
      const fnLen = Math.hypot(fr[0], fr[1]) || 1;
      const ux = fr[0] / fnLen;
      const uy = fr[1] / fnLen;
      const normPx = Math.min(44, box.w * 0.21);
      U.drawArrow(ctx, sx, sy, sx + ux * normPx, sy - uy * normPx, pal.cardinal, 2.6, 10);

      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawFlowCurve(ctx, region, pal) {
      const box = {
        x: region.x + 60,
        y: region.y + 38,
        w: Math.max(80, region.w - 84),
        h: Math.max(80, region.h - 88)
      };

      const xMin = 0;
      const xMax = 1.20;
      const yMin = 0;
      const yMax = 3.0;

      U.drawPlotAxes(ctx, box, pal, {
        xMin: xMin,
        xMax: xMax,
        yMin: yMin,
        yMax: yMax,
        xTicks: box.w < 260 ? 3 : 4,
        yTicks: 3,
        xDigits: 1,
        yDigits: 1,
        xLabel: '|τ / g|',
        title: ''
      });
      safePlotTitle(ctx, box, pal, 'Power-Law Flow |γ̇ / γ̇₀|', '');

      // Rate-independent vertical step at |tau/g| = 1
      const xOne = box.x + ((1.0 - xMin) / (xMax - xMin)) * box.w;
      U.drawDashed(ctx, xOne, box.y, xOne, box.y + box.h, pal.blue, [6, 4], 1.8);

      // Reference ghost curve m = 0.20
      const refPts = [];
      const curPts = [];
      const steps = 160;
      for (let i = 0; i <= steps; i++) {
        const ratio = (i / steps) * xMax;
        const yRef = Math.min(yMax * 1.2, Math.pow(ratio, 1 / 0.20));
        const yCur = Math.min(yMax * 1.2, Math.pow(ratio, 1 / mSens));
        refPts.push([ratio, yRef]);
        curPts.push([ratio, yCur]);
      }
      U.drawPolyline(ctx, refPts, box, xMin, xMax, yMin, yMax, U.withAlpha(pal.amber, 0.55), 1.6, [4, 4]);
      U.drawPolyline(ctx, curPts, box, xMin, xMax, yMin, yMax, pal.cardinal, 2.7);

      // Active stress markers tau1/g and tau2/g
      const thRad = (thetaDeg * Math.PI) / 180;
      const rTh = viscoRadius(thRad, mSens);
      const t1 = Math.abs(rTh * Math.cos(thRad));
      const t2 = Math.abs(rTh * Math.sin(thRad));
      const markers = [
        { val: t1, color: pal.teal },
        { val: t2, color: pal.amber }
      ];
      for (let i = 0; i < markers.length; i++) {
        const mv = markers[i].val;
        const gy = Math.pow(mv, 1 / mSens);
        if (gy <= yMax && mv <= xMax) {
          const px = box.x + ((mv - xMin) / (xMax - xMin)) * box.w;
          const py = box.y + box.h - ((gy - yMin) / (yMax - yMin)) * box.h;
          ctx.fillStyle = markers[i].color;
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.bg;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }

      drawLegendBox(
        ctx,
        [
          { label: 'm = ' + U.fmt(mSens, 3), color: pal.cardinal, lw: 2.6 },
          { label: 'm = 0.20 ref', color: pal.amber, lw: 1.6, dash: [4, 4] },
          { label: 'Rate-indep', color: pal.blue, lw: 1.8, dash: [6, 4] }
        ],
        box.x + 8,
        box.y + 8,
        pal,
        { align: 'left', clampTo: box }
      );
    }

    function draw() {
      const needStack = viewMode === 'both';
      const setup = U.setupCanvas(
        dom.canvas,
        330,
        needStack ? { breakpoint: 560, minH: 540 } : null
      );
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      const dark = isDarkPalette(pal);

      U.clearCanvas(ctx, w, h, pal);

      const thRad = (thetaDeg * Math.PI) / 180;
      const fr = slipFractions(thRad, mSens);
      dom.readouts.mVal.val.textContent = U.fmt(mSens, 3);
      dom.readouts.nVal.val.textContent = U.fmt(1 / mSens, 1);
      dom.readouts.f1.val.textContent = U.fmt(fr[0], 3);
      dom.readouts.f2.val.textContent = U.fmt(fr[1], 3);
      statusBadge.textContent = Math.abs(thetaDeg - 45) <= 8
        ? 'Vertex fan vs. unique γ̇'
        : 'Unique viscoplastic normal γ̇';

      if (viewMode === 'yield') {
        drawYieldSurface(ctx, { x: 0, y: 0, w: w, h: h }, pal, dark);
      } else if (viewMode === 'flow') {
        drawFlowCurve(ctx, { x: 0, y: 0, w: w, h: h }, pal);
      } else if (w < 560) {
        const halfH = Math.floor(h * 0.5);
        drawYieldSurface(ctx, { x: 0, y: 0, w: w, h: halfH }, pal, dark);
        drawFlowCurve(ctx, { x: 0, y: halfH, w: w, h: h - halfH }, pal);
      } else {
        const halfW = Math.floor(w * 0.5);
        drawYieldSurface(ctx, { x: 0, y: 0, w: halfW, h: h }, pal, dark);
        drawFlowCurve(ctx, { x: halfW, y: 0, w: w - halfW, h: h }, pal);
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
   * LAB 6: 'hardening-laws-lab' (Slide 08 PAN vs. Voce-Kalidindi vs. Linear)
   * ========================================================================= */
  U.registerLab('hardening-laws-lab', function (mountEl, api) {
    let viewMode = 'stress';
    let h0 = 320;
    let satRatio = 2.8;
    let expA = 2.0;
    let latentQ = 1.4;
    const tau0 = 60.0; // MPa reference initial CRSS
    const M_TAYLOR = 3.06;

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'tauPan', label: 'g_PAN(0.3)', value: '--' },
        { id: 'tauVoce', label: 'g_Voce(0.3)', value: '--' },
        { id: 'latRatio', label: 'Latent g_2/g_1', value: '--' }
      ],
      sliders: [
        {
          id: 'h0',
          label: 'Initial slope h_0 (MPa)',
          min: 100,
          max: 600,
          step: 10,
          value: h0,
          format: function (v) { return U.fmt(v, 0); }
        },
        {
          id: 'satRatio',
          label: 'Saturation g_∞ / g_0',
          min: 1.5,
          max: 4.5,
          step: 0.1,
          value: satRatio,
          format: function (v) { return U.fmt(v, 1); }
        },
        {
          id: 'expA',
          label: 'Voce exponent a',
          min: 1.0,
          max: 3.5,
          step: 0.1,
          value: expA,
          format: function (v) { return U.fmt(v, 1); }
        },
        {
          id: 'latentQ',
          label: 'Latent ratio q',
          min: 1.0,
          max: 1.6,
          step: 0.05,
          value: latentQ,
          format: function (v) { return U.fmt(v, 2); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'stress', label: 'Stress-Strain σ(ε)' },
        { id: 'km', label: 'Kocks-Mecking θ(σ)' },
        { id: 'latent', label: 'Self vs. Latent g' }
      ],
      'stress',
      function (id) {
        viewMode = id;
        draw();
      }
    );

    bindSlider(dom.sliders.h0, function (v) { h0 = v; draw(); });
    bindSlider(dom.sliders.satRatio, function (v) { satRatio = v; draw(); });
    bindSlider(dom.sliders.expA, function (v) { expA = v; draw(); });
    bindSlider(dom.sliders.latentQ, function (v) { latentQ = v; draw(); });

    function integrateHardening() {
      const tauS = satRatio * tau0;
      const gMax = 0.50;
      const N = 250;
      const dg = gMax / N;

      let pan1 = tau0, pan2 = tau0;
      let voc1 = tau0, voc2 = tau0;
      let lin1 = tau0;

      const gammas = [];
      const pan1Arr = [], pan2Arr = [], panThArr = [];
      const voc1Arr = [], voc2Arr = [], vocThArr = [];
      const lin1Arr = [], linThArr = [];

      function hPan(g) {
        const arg = (h0 * g) / Math.max(tauS - tau0, 1e-6);
        const c = Math.cosh(Math.min(arg, 25));
        return h0 / (c * c);
      }

      function hVoce(gVal) {
        const rem = Math.max(0, 1 - gVal / tauS);
        return h0 * Math.pow(rem, expA);
      }

      for (let i = 0; i <= N; i++) {
        const g = i * dg;
        gammas.push(g);
        pan1Arr.push(pan1);
        pan2Arr.push(pan2);
        panThArr.push(hPan(g));
        voc1Arr.push(voc1);
        voc2Arr.push(voc2);
        vocThArr.push(hVoce(voc1));
        lin1Arr.push(lin1);
        linThArr.push(h0);

        if (i === N) break;

        // RK4 step for PAN
        const kp1 = hPan(g);
        const kp2 = hPan(g + 0.5 * dg);
        const kp3 = hPan(g + 0.5 * dg);
        const kp4 = hPan(g + dg);
        const dPan = (dg / 6) * (kp1 + 2 * kp2 + 2 * kp3 + kp4);
        pan1 += dPan;
        pan2 += latentQ * dPan;

        // RK4 step for Voce-Kalidindi
        const kv1 = hVoce(voc1);
        const kv2 = hVoce(voc1 + 0.5 * dg * kv1);
        const kv3 = hVoce(voc1 + 0.5 * dg * kv2);
        const kv4 = hVoce(voc1 + dg * kv3);
        const dVoc = (dg / 6) * (kv1 + 2 * kv2 + 2 * kv3 + kv4);
        voc1 = Math.min(tauS, voc1 + dVoc);
        voc2 += latentQ * dVoc;

        // Exact Linear
        lin1 += h0 * dg;
      }

      // Index for gamma = 0.30
      const idx03 = Math.round((0.30 / gMax) * N);
      return {
        tauS: tauS,
        gMax: gMax,
        gammas: gammas,
        pan1: pan1Arr,
        pan2: pan2Arr,
        panTh: panThArr,
        voc1: voc1Arr,
        voc2: voc2Arr,
        vocTh: vocThArr,
        lin1: lin1Arr,
        linTh: linThArr,
        tauPan03: pan1Arr[idx03],
        tauVoce03: voc1Arr[idx03],
        latRatio03: pan2Arr[idx03] / Math.max(pan1Arr[idx03], 1e-6)
      };
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 330);
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();

      U.clearCanvas(ctx, w, h, pal);

      const res = integrateHardening();
      dom.readouts.tauPan.val.textContent = U.fmt(res.tauPan03, 1) + ' MPa';
      dom.readouts.tauVoce.val.textContent = U.fmt(res.tauVoce03, 1) + ' MPa';
      dom.readouts.latRatio.val.textContent = U.fmt(res.latRatio03, 2);

      const box = {
        x: 68,
        y: 38,
        w: Math.max(120, w - 94),
        h: Math.max(120, h - 88)
      };

      if (viewMode === 'stress') {
        const epsMax = res.gMax / M_TAYLOR;
        const sigSat = M_TAYLOR * res.tauS;
        const yMax = Math.ceil((Math.max(sigSat * 1.35, M_TAYLOR * (tau0 + h0 * 0.28)) / 100)) * 100;

        U.drawPlotAxes(ctx, box, pal, {
          xMin: 0,
          xMax: epsMax,
          yMin: 0,
          yMax: yMax,
          xTicks: 4,
          yTicks: 4,
          xDigits: 2,
          yDigits: 0,
          xLabel: 'Macroscopic strain ε = γ / M  (M = 3.06)',
          title: ''
        });
        safePlotTitle(ctx, box, pal, 'Flow Stress σ(ε) (MPa)', 'g₀ = 60 MPa');

        // Saturation asymptote
        const satY = box.y + box.h - (sigSat / yMax) * box.h;
        if (satY >= box.y && satY <= box.y + box.h) {
          U.drawDashed(ctx, box.x, satY, box.x + box.w, satY, pal.axis, [5, 5], 1.2);
        }

        const ptsPan = res.gammas.map(function (g, i) { return [g / M_TAYLOR, M_TAYLOR * res.pan1[i]]; });
        const ptsVoc = res.gammas.map(function (g, i) { return [g / M_TAYLOR, M_TAYLOR * res.voc1[i]]; });
        const ptsLin = res.gammas.map(function (g, i) { return [g / M_TAYLOR, M_TAYLOR * res.lin1[i]]; });

        U.drawPolyline(ctx, ptsLin, box, 0, epsMax, 0, yMax, pal.amber, 2.0, [6, 4]);
        U.drawPolyline(ctx, ptsVoc, box, 0, epsMax, 0, yMax, pal.teal, 2.6);
        U.drawPolyline(ctx, ptsPan, box, 0, epsMax, 0, yMax, pal.cardinal, 2.7);

        drawLegendBox(
          ctx,
          [
            { label: 'PAN (sech²)', color: pal.cardinal, lw: 2.7 },
            { label: 'Voce-Kalidindi', color: pal.teal, lw: 2.6 },
            { label: 'Linear (Stage II)', color: pal.amber, lw: 2.0, dash: [6, 4] }
          ],
          box.x + box.w - 8,
          box.y + box.h - 8,
          pal,
          { align: 'right', baseline: 'bottom', clampTo: box }
        );
      } else if (viewMode === 'km') {
        const sigMin = M_TAYLOR * tau0;
        const sigMax = M_TAYLOR * res.tauS * 1.08;
        const thMax = Math.ceil((M_TAYLOR * M_TAYLOR * h0 * 1.15) / 500) * 500;

        U.drawPlotAxes(ctx, box, pal, {
          xMin: sigMin * 0.9,
          xMax: sigMax,
          yMin: 0,
          yMax: thMax,
          xTicks: 4,
          yTicks: 4,
          xDigits: 0,
          yDigits: 0,
          xLabel: 'Flow stress σ = M τ (MPa)',
          title: ''
        });
        safePlotTitle(ctx, box, pal, 'Kocks-Mecking Rate θ = dσ/dε (MPa)', 'a = ' + U.fmt(expA, 1));

        const ptsPan = res.pan1.map(function (t, i) { return [M_TAYLOR * t, M_TAYLOR * M_TAYLOR * res.panTh[i]]; });
        const ptsVoc = res.voc1.map(function (t, i) { return [M_TAYLOR * t, M_TAYLOR * M_TAYLOR * res.vocTh[i]]; });
        const ptsLin = [
          [sigMin, M_TAYLOR * M_TAYLOR * h0],
          [sigMax, M_TAYLOR * M_TAYLOR * h0]
        ];

        U.drawPolyline(ctx, ptsLin, box, sigMin * 0.9, sigMax, 0, thMax, pal.amber, 2.0, [6, 4]);
        U.drawPolyline(ctx, ptsVoc, box, sigMin * 0.9, sigMax, 0, thMax, pal.teal, 2.6);
        U.drawPolyline(ctx, ptsPan, box, sigMin * 0.9, sigMax, 0, thMax, pal.cardinal, 2.7);

        drawLegendBox(
          ctx,
          [
            { label: 'PAN (concave)', color: pal.cardinal, lw: 2.7 },
            { label: 'Voce (a=' + U.fmt(expA, 1) + ')', color: pal.teal, lw: 2.6 },
            { label: 'Linear (const θ)', color: pal.amber, lw: 2.0, dash: [6, 4] }
          ],
          box.x + 8,
          box.y + box.h - 8,
          pal,
          { align: 'left', baseline: 'bottom', clampTo: box }
        );
      } else {
        const yMax = Math.ceil((Math.max(res.pan2[res.pan2.length - 1], res.voc2[res.voc2.length - 1]) * 1.15) / 50) * 50;

        U.drawPlotAxes(ctx, box, pal, {
          xMin: 0,
          xMax: res.gMax,
          yMin: 0,
          yMax: yMax,
          xTicks: 5,
          yTicks: 4,
          xDigits: 1,
          yDigits: 0,
          xLabel: 'Accumulated primary slip γ',
          title: ''
        });
        safePlotTitle(ctx, box, pal, 'Self g₁ vs. Latent g₂ (MPa)', 'q = ' + U.fmt(latentQ, 2));

        const ptsPan1 = res.gammas.map(function (g, i) { return [g, res.pan1[i]]; });
        const ptsPan2 = res.gammas.map(function (g, i) { return [g, res.pan2[i]]; });
        const ptsVoc1 = res.gammas.map(function (g, i) { return [g, res.voc1[i]]; });
        const ptsVoc2 = res.gammas.map(function (g, i) { return [g, res.voc2[i]]; });

        U.drawPolyline(ctx, ptsPan2, box, 0, res.gMax, 0, yMax, pal.cardinal, 2.2, [6, 4]);
        U.drawPolyline(ctx, ptsPan1, box, 0, res.gMax, 0, yMax, pal.cardinal, 2.7);
        U.drawPolyline(ctx, ptsVoc2, box, 0, res.gMax, 0, yMax, pal.teal, 2.2, [6, 4]);
        U.drawPolyline(ctx, ptsVoc1, box, 0, res.gMax, 0, yMax, pal.teal, 2.7);

        drawLegendBox(
          ctx,
          [
            { label: 'PAN active g₁', color: pal.cardinal, lw: 2.7 },
            { label: 'PAN latent g₂', color: pal.cardinal, lw: 2.2, dash: [6, 4] },
            { label: 'Voce active g₁', color: pal.teal, lw: 2.7 },
            { label: 'Voce latent g₂', color: pal.teal, lw: 2.2, dash: [6, 4] }
          ],
          box.x + box.w - 8,
          box.y + box.h - 8,
          pal,
          { align: 'right', baseline: 'bottom', clampTo: box }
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
   * LAB 6B: 'taylor-forest-lab' (Slide 09 Taylor Forest Strengthening & FCC a_ab)
   * ========================================================================= */
  U.registerLab('taylor-forest-lab', function (mountEl, api) {
    let preset = 'equal';
    let logRho = 14.0;
    let alpha = 0.35;

    // FCC Copper constants (matching kocks-mecking-lab)
    const MU_MPA = 48000.0;      // MPa
    const BURGERS_B = 2.56e-10;  // m
    const MU_B = MU_MPA * BURGERS_B; // MPa * m (= 12.288e-6 MPa*m = 12.288 N/m)

    // Exact Madec / Franciosi FCC {111}<110> interaction coefficients (12 systems total)
    const INTERACTIONS = [
      { id: 'collinear', label: 'Collinear', coeff: 0.625, mult: 1, colorKey: 'cardinal' },
      { id: 'glissile',  label: 'Glissile',  coeff: 0.137, mult: 4, colorKey: 'amber' },
      { id: 'self',      label: 'Self',      coeff: 0.122, mult: 1, colorKey: 'blue' },
      { id: 'coplanar',  label: 'Coplanar',  coeff: 0.122, mult: 2, colorKey: 'teal' },
      { id: 'lomer',     label: 'Lomer',     coeff: 0.122, mult: 2, colorKey: 'blue' },
      { id: 'hirth',     label: 'Hirth',     coeff: 0.070, mult: 2, colorKey: 'teal' }
    ];

    const PRESETS = {
      equal: {
        name: 'Equal Forest',
        weights: {
          collinear: 1 / 12,
          glissile: 4 / 12,
          self: 1 / 12,
          coplanar: 2 / 12,
          lomer: 2 / 12,
          hirth: 2 / 12
        },
        dominant: ['collinear', 'glissile'],
        accentKey: 'amber'
      },
      collinear: {
        name: 'Collinear Dominant',
        weights: {
          collinear: 0.75,
          glissile: 0.25 * (4 / 11),
          self: 0.25 * (1 / 11),
          coplanar: 0.25 * (2 / 11),
          lomer: 0.25 * (2 / 11),
          hirth: 0.25 * (2 / 11)
        },
        dominant: ['collinear'],
        accentKey: 'cardinal'
      },
      coplanar: {
        name: 'Coplanar Soft',
        weights: {
          collinear: 0.0,
          glissile: 0.0,
          self: 0.0,
          coplanar: 0.75,
          lomer: 0.0,
          hirth: 0.25
        },
        dominant: ['coplanar', 'hirth'],
        accentKey: 'teal'
      }
    };

    // Deterministic stratified 120-tree forest catalog (shuffled order -> smooth slider populate)
    const rng = seededRng(202609);
    const forestPts = [];
    const fCols = 12;
    const fRows = 10;
    for (let r = 0; r < fRows; r++) {
      for (let c = 0; c < fCols; c++) {
        forestPts.push({
          u: (c + 0.18 + 0.64 * rng()) / fCols,
          v: (r + 0.18 + 0.64 * rng()) / fRows,
          roll: rng(),
          order: rng()
        });
      }
    }
    forestPts.sort(function (a, b) { return a.order - b.order; });

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'spacing', label: 'Mean Spacing L', value: '100 nm' },
        { id: 'tauC', label: 'Passing τ_c', value: '49.2 MPa' },
        { id: 'sqrtRho', label: '√ρ Scaling', value: '10^7.0 m⁻¹' }
      ],
      sliders: [
        {
          id: 'logRho',
          label: 'Density log_10 ρ (m^-2)',
          min: 11.0,
          max: 15.0,
          step: 0.05,
          value: logRho,
          format: function (v) { return U.fmt(v, 2); }
        },
        {
          id: 'alpha',
          label: 'Taylor scale α_T',
          min: 0.20,
          max: 0.50,
          step: 0.01,
          value: alpha,
          format: function (v) { return U.fmt(v, 2); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'equal', label: 'Equal Forest' },
        { id: 'collinear', label: 'Collinear Dominant' },
        { id: 'coplanar', label: 'Coplanar Soft' }
      ],
      'equal',
      function (id) {
        preset = id;
        draw();
      }
    );

    bindSlider(dom.sliders.logRho, function (v) { logRho = v; draw(); });
    bindSlider(dom.sliders.alpha, function (v) { alpha = v; draw(); });

    function computeTaylorState() {
      const pSpec = PRESETS[preset] || PRESETS.equal;
      let aEff = 0;
      for (let i = 0; i < INTERACTIONS.length; i++) {
        const it = INTERACTIONS[i];
        aEff += (pSpec.weights[it.id] || 0) * it.coeff;
      }
      const rho = Math.pow(10, logRho);
      const sqrtRho = Math.sqrt(rho);
      const spacingL = 1 / Math.max(sqrtRho, 1e-12); // m
      // Madec FCC a_ab already embeds alpha_self^2 = 0.122 (alpha_T = 0.35); scale cleanly by alpha / sqrt(0.122)
      const tauC = (alpha / Math.sqrt(0.122)) * MU_B * Math.sqrt(Math.max(aEff, 1e-9) * rho); // MPa
      const radiusR = MU_B / Math.max(2 * tauC, 1e-12); // m
      const rOverL = radiusR / Math.max(spacingL, 1e-15);
      return {
        spec: pSpec,
        aEff: aEff,
        rho: rho,
        sqrtRho: sqrtRho,
        spacingL: spacingL,
        tauC: tauC,
        radiusR: radiusR,
        rOverL: rOverL
      };
    }

    function fmtLength(meters) {
      if (!isFinite(meters) || meters <= 0) return '--';
      if (meters >= 1e-6) return U.fmt(meters * 1e6, 2) + ' μm';
      return U.fmt(meters * 1e9, 0) + ' nm';
    }

    function drawForestMark(ctx, x, y, size, color, lw) {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw || 1.4;
      ctx.beginPath();
      ctx.moveTo(x - size, y + size * 0.55);
      ctx.lineTo(x + size, y + size * 0.55);
      ctx.moveTo(x, y + size * 0.55);
      ctx.lineTo(x, y - size * 0.85);
      ctx.stroke();
    }

    function drawBowedSegment(ctx, x0, y0, x1, y1, sinHalf, outPts) {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const d = Math.hypot(dx, dy);
      if (d < 1e-6) return { apexX: x0, apexY: y0 };
      const sH = U.clamp(sinHalf, 0.05, 0.90);
      const arcR = (0.5 * d) / sH;
      const hCenter = Math.sqrt(Math.max(0, arcR * arcR - 0.25 * d * d));
      const mx = 0.5 * (x0 + x1);
      const my = 0.5 * (y0 + y1);
      // Downward normal (-uy, ux) puts circle center below chord -> arc bows upward (-y)
      const ux = dx / d;
      const uy = dy / d;
      const cxArc = mx - uy * hCenter;
      const cyArc = my + ux * hCenter;
      const a0 = Math.atan2(y0 - cyArc, x0 - cxArc);
      const a1 = Math.atan2(y1 - cyArc, x1 - cxArc);
      let dA = a1 - a0;
      if (dA < 0) dA += Math.PI * 2;
      if (dA > Math.PI) dA -= Math.PI * 2;

      const steps = 16;
      for (let k = 0; k <= steps; k++) {
        const ang = a0 + (dA * k) / steps;
        const px = cxArc + arcR * Math.cos(ang);
        const py = cyArc + arcR * Math.sin(ang);
        if (k > 0 || outPts.length === 0) outPts.push([px, py]);
      }
      const midAng = a0 + dA * 0.5;
      return {
        apexX: cxArc + arcR * Math.cos(midAng),
        apexY: cyArc + arcR * Math.sin(midAng),
        cxArc: cxArc,
        cyArc: cyArc,
        arcR: arcR
      };
    }

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 340, { breakpoint: 520, minH: 580 });
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      const dark = isDarkPalette(pal);

      U.clearCanvas(ctx, w, h, pal);

      const st = computeTaylorState();
      const accent = pal[st.spec.accentKey] || pal.amber;

      dom.readouts.spacing.val.textContent = fmtLength(st.spacingL);
      dom.readouts.tauC.val.textContent =
        (st.tauC < 10 ? U.fmt(st.tauC, 2) : U.fmt(st.tauC, 1)) + ' MPa';
      dom.readouts.sqrtRho.val.innerHTML =
        '10<sup>' + U.fmt(logRho * 0.5, 2) + '</sup> m<sup>-1</sup>';

      const stacked = w < 520;
      const leftBox = stacked
        ? { x: 8, y: 8, w: w - 16, h: Math.floor(h * 0.49) }
        : { x: 8, y: 8, w: Math.floor(w * 0.51) - 10, h: h - 16 };
      const rightBox = stacked
        ? { x: 8, y: leftBox.y + leftBox.h + 10, w: w - 16, h: h - leftBox.h - 26 }
        : { x: leftBox.x + leftBox.w + 10, y: 8, w: w - leftBox.w - 26, h: h - 16 };

      // ---------------------------------------------------------------------
      // LEFT PANEL: 2D Slip-Plane Forest Cross-Section & Bowed Dislocation Line
      // ---------------------------------------------------------------------
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(leftBox.x, leftBox.y, leftBox.w, leftBox.h);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(leftBox.x, leftBox.y, leftBox.w, leftBox.h);

      const lPad = 12;
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        leftBox.w >= 305 ? 'Slip-Plane Forest & Bow-Out' : 'Slip-Plane Forest',
        leftBox.x + lPad,
        leftBox.y + 10
      );

      const planeBox = {
        x: leftBox.x + lPad,
        y: leftBox.y + 38,
        w: Math.max(80, leftBox.w - lPad * 2),
        h: Math.max(80, leftBox.h - 74)
      };

      ctx.fillStyle = pal.bg;
      ctx.fillRect(planeBox.x, planeBox.y, planeBox.w, planeBox.h);
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(planeBox.x, planeBox.y, planeBox.w, planeBox.h);

      // Clip interior slip plane rendering
      ctx.save();
      ctx.beginPath();
      ctx.rect(planeBox.x + 1, planeBox.y + 1, planeBox.w - 2, planeBox.h - 2);
      ctx.clip();

      // Subtle crystallographic lattice grid on the slip plane
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      const gStep = 28;
      for (let gx = planeBox.x + gStep; gx < planeBox.x + planeBox.w; gx += gStep) {
        ctx.beginPath();
        ctx.moveTo(gx, planeBox.y);
        ctx.lineTo(gx, planeBox.y + planeBox.h);
        ctx.stroke();
      }
      for (let gy = planeBox.y + gStep; gy < planeBox.y + planeBox.h; gy += gStep) {
        ctx.beginPath();
        ctx.moveTo(planeBox.x, gy);
        ctx.lineTo(planeBox.x + planeBox.w, gy);
        ctx.stroke();
      }

      // Deterministic forest intersection symbols scaled cleanly to log10(rho)
      const densFrac = U.clamp((logRho - 11.0) / 4.0, 0, 1);
      const nForest = Math.round(14 + 106 * densFrac);
      const glideBandV = 0.57;
      for (let i = 0; i < nForest && i < forestPts.length; i++) {
        const fp = forestPts[i];
        // Keep visual clearance on the pinning glide band and bottom-left shear badge
        if (Math.abs(fp.v - glideBandV) < 0.085) continue;
        if (fp.u < 0.24 && fp.v > 0.72) continue;
        const fx = planeBox.x + fp.u * planeBox.w;
        const fy = planeBox.y + fp.v * planeBox.h;
        let markColor = U.withAlpha(pal.blue, dark ? 0.58 : 0.52);
        if (preset === 'collinear') {
          markColor = fp.roll < 0.72
            ? U.withAlpha(pal.cardinal, dark ? 0.72 : 0.65)
            : U.withAlpha(pal.blue, 0.42);
        } else if (preset === 'coplanar') {
          markColor = U.withAlpha(pal.teal, dark ? 0.64 : 0.58);
        } else {
          if (fp.roll < 0.14) markColor = U.withAlpha(pal.cardinal, 0.68);
          else if (fp.roll < 0.48) markColor = U.withAlpha(pal.amber, 0.65);
          else if (fp.roll < 0.78) markColor = U.withAlpha(pal.teal, 0.62);
        }
        drawForestMark(ctx, fx, fy, 4.2, markColor, 1.35);
      }

      // Active pinning obstacles spaced at L = 1 / sqrt(rho) across the glide plane
      const nPins = Math.round(U.lerp(2, 6, densFrac));
      const glideY = planeBox.y + planeBox.h * glideBandV;
      const pinOffsets = [-0.025, 0.03, -0.02, 0.028, -0.032, 0.022];
      const nodes = [[planeBox.x, glideY]];
      for (let k = 0; k < nPins; k++) {
        const px = planeBox.x + ((k + 1) / (nPins + 1)) * planeBox.w;
        const py = glideY + pinOffsets[k % pinOffsets.length] * planeBox.h;
        nodes.push([px, py]);
      }
      nodes.push([planeBox.x + planeBox.w, glideY]);

      // Circular-arc bow-out curvature proportional to 1/R = 2*tau_c/(mu*b)
      const sinHalf = U.clamp(alpha * Math.sqrt(st.aEff) * 2.15, 0.11, 0.88);
      const linePts = [];
      const arcs = [];
      for (let k = 0; k < nodes.length - 1; k++) {
        const info = drawBowedSegment(
          ctx,
          nodes[k][0],
          nodes[k][1],
          nodes[k + 1][0],
          nodes[k + 1][1],
          sinHalf,
          linePts
        );
        arcs.push(info);
      }

      // Soft swept slip-area tint below the bowed dislocation line
      if (linePts.length >= 2) {
        ctx.fillStyle = U.withAlpha(accent, dark ? 0.14 : 0.10);
        ctx.beginPath();
        ctx.moveTo(planeBox.x, planeBox.y + planeBox.h);
        for (let i = 0; i < linePts.length; i++) {
          ctx.lineTo(linePts[i][0], linePts[i][1]);
        }
        ctx.lineTo(planeBox.x + planeBox.w, planeBox.y + planeBox.h);
        ctx.closePath();
        ctx.fill();

        // Crisp mobile gliding dislocation line
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 2.6;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(linePts[0][0], linePts[0][1]);
        for (let i = 1; i < linePts.length; i++) {
          ctx.lineTo(linePts[i][0], linePts[i][1]);
        }
        ctx.stroke();
      }

      // Draw pinned forest obstacle nodes along the dislocation line
      for (let k = 1; k < nodes.length - 1; k++) {
        const nx = nodes[k][0];
        const ny = nodes[k][1];
        ctx.fillStyle = pal.bg;
        ctx.beginPath();
        ctx.arc(nx, ny, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(nx, ny, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dimension bracket for obstacle spacing L between central pair of pins
      const midSeg = Math.floor(arcs.length * 0.5);
      const pA = nodes[midSeg];
      const pB = nodes[midSeg + 1];
      const brY = Math.min(planeBox.y + planeBox.h - 28, Math.max(pA[1], pB[1]) + 18);
      ctx.strokeStyle = pal.textMuted;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pA[0], brY - 4);
      ctx.lineTo(pA[0], brY + 4);
      ctx.moveTo(pA[0], brY);
      ctx.lineTo(pB[0], brY);
      ctx.moveTo(pB[0], brY - 4);
      ctx.lineTo(pB[0], brY + 4);
      ctx.stroke();

      ctx.font = U.FONT_MONO_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('L', 0.5 * (pA[0] + pB[0]), brY + 5);

      // Curvature indicator R cleanly above the central bowed arc
      const midArc = arcs[midSeg];
      if (midArc) {
        const rLblY = Math.max(planeBox.y + 20, midArc.apexY - 10);
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = accent;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('R', midArc.apexX, rLblY);
      }

      // Clean high-contrast applied shear stress badge (bottom-left inside frame)
      const badgeW = 46;
      const badgeH = Math.min(34, Math.max(24, planeBox.y + planeBox.h - glideY - 22));
      const badgeX = planeBox.x + 8;
      const badgeY = planeBox.y + planeBox.h - badgeH - 8;
      if (badgeH >= 24) {
        ctx.fillStyle = U.withAlpha(pal.surface, dark ? 0.92 : 0.95);
        ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

        const arrowX = badgeX + 14;
        U.drawArrow(ctx, arrowX, badgeY + badgeH - 5, arrowX, badgeY + 5, accent, 1.9, 7);
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('τ', badgeX + 25, badgeY + badgeH * 0.5 + 0.5);
      }
      ctx.restore();

      // Clean footer under slip-plane frame (>= 15px)
      const fY = leftBox.y + leftBox.h - 16;
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('R = ' + U.fmt(st.rOverL, 2) + ' L', leftBox.x + lPad, fY);
      if (leftBox.w >= 260) {
        ctx.textAlign = 'right';
        ctx.fillStyle = accent;
        ctx.fillText('μb = 12.3 N/m', leftBox.x + leftBox.w - lPad, fY);
      }
      ctx.restore();

      // ---------------------------------------------------------------------
      // RIGHT PANEL: 6 Exact Madec/Franciosi FCC Interaction Bars a_ab
      // ---------------------------------------------------------------------
      ctx.save();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);

      const rPad = 12;
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        rightBox.w >= 265 ? 'FCC Matrix a(αβ)' : 'FCC Matrix',
        rightBox.x + rPad,
        rightBox.y + 10
      );

      // Right-aligned effective interaction value
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = accent;
      ctx.textAlign = 'right';
      ctx.fillText('eff = ' + U.fmt(st.aEff, 3), rightBox.x + rightBox.w - rPad, rightBox.y + 10);

      const listTop = rightBox.y + 42;
      const listH = Math.max(180, rightBox.h - 56);
      const rowH = listH / INTERACTIONS.length;
      const barW = Math.max(70, rightBox.w - rPad * 2);
      const maxCoeff = 0.68;

      for (let i = 0; i < INTERACTIONS.length; i++) {
        const it = INTERACTIONS[i];
        const ry = listTop + i * rowH;
        const isDom = st.spec.dominant.indexOf(it.id) >= 0;
        const barColor = pal[it.colorKey] || pal.blue;

        if (isDom && preset !== 'equal') {
          ctx.fillStyle = U.withAlpha(barColor, dark ? 0.12 : 0.08);
          ctx.fillRect(rightBox.x + 6, ry - 3, rightBox.w - 12, rowH - 3);
        }

        ctx.font = isDom ? U.FONT_SANS_BOLD : U.FONT_SANS;
        ctx.fillStyle = isDom || preset === 'equal' ? pal.text : pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(it.label, rightBox.x + rPad, ry);

        ctx.font = U.FONT_MONO;
        ctx.fillStyle = isDom || preset === 'equal' ? barColor : pal.textMuted;
        ctx.textAlign = 'right';
        ctx.fillText(U.fmt(it.coeff, 3), rightBox.x + rightBox.w - rPad, ry);

        const trackY = ry + 20;
        const trackH = rowH >= 40 ? 10 : 8;
        ctx.fillStyle = U.withAlpha(pal.axis, 0.18);
        ctx.fillRect(rightBox.x + rPad, trackY, barW, trackH);

        const fillW = U.clamp(it.coeff / maxCoeff, 0, 1) * barW;
        ctx.fillStyle = isDom || preset === 'equal'
          ? barColor
          : U.withAlpha(barColor, dark ? 0.36 : 0.30);
        ctx.fillRect(rightBox.x + rPad, trackY, fillW, trackH);
      }

      // Vertical dashed marker showing weighted effective interaction a_eff across bars
      const effX = rightBox.x + rPad + U.clamp(st.aEff / maxCoeff, 0, 1) * barW;
      U.drawDashed(ctx, effX, listTop - 4, effX, listTop + listH - 4, accent, [4, 4], 1.5);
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

  /* =========================================================================
   * LAB 7: 'kocks-mecking-lab' (Slide 10 Dislocation-Density CP: KM & Ma-Roters)
   * ========================================================================= */
  U.registerLab('kocks-mecking-lab', function (mountEl, api) {
    let viewMode = 'curves';
    let tempK = 300;
    let logEpsDot = -2.0;
    let storageK = 45;
    let recYcB = 9.0;

    // FCC Copper physical constants
    const T_MELT = 1358.0;       // K
    const BURGERS_B = 2.56e-10;  // m
    const MU_300 = 48000.0;      // MPa
    const ALPHA_TAYLOR = 0.35;
    const M_TAYLOR = 3.06;
    const KB_EV = 8.617333e-5;   // eV/K
    const Q_REC_EV = 0.042;      // eV dynamic recovery thermal barrier
    const DF0_EV = 0.85;         // eV KAA forest obstacle barrier
    const TAU_TH_HAT = 38.0;     // MPa
    const TAU_ATH = 10.0;        // MPa
    const EPS_DOT_0 = 1.0e7;     // s^-1
    const RHO_INIT = 2.0e12;     // m^-2

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'sigY', label: 'Yield σ_y', value: '--' },
        { id: 'sigSat', label: 'Sat. σ_sat', value: '--' },
        { id: 'rhoMax', label: 'Peak ρ', value: '--' }
      ],
      sliders: [
        {
          id: 'tempK',
          label: 'Temperature T (K)',
          min: 150,
          max: 600,
          step: 10,
          value: tempK,
          format: function (v) { return U.fmt(v, 0) + ' K'; }
        },
        {
          id: 'logEpsDot',
          label: 'Strain rate log_10 ε̇',
          min: -4,
          max: 1,
          step: 0.25,
          value: logEpsDot,
          format: function (v) { return (v >= 0 ? '+' : '') + U.fmt(v, 2); }
        },
        {
          id: 'storageK',
          label: 'Storage K',
          min: 20,
          max: 90,
          step: 1,
          value: storageK,
          format: function (v) { return U.fmt(v, 0); }
        },
        {
          id: 'recYcB',
          label: 'Recovery y_c / b',
          min: 4,
          max: 20,
          step: 0.5,
          value: recYcB,
          format: function (v) { return U.fmt(v, 1); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'curves', label: 'σ(ε) & ρ(ε)' },
        { id: 'km', label: 'θ vs. σ (KM Plot)' }
      ],
      'curves',
      function (id) {
        viewMode = id;
        draw();
      }
    );

    const homBadge = document.createElement('span');
    homBadge.className = 'lab-badge-status';
    homBadge.textContent = 'T / Tₘ = 0.22';
    dom.toolbar.appendChild(homBadge);

    bindSlider(dom.sliders.tempK, function (v) { tempK = v; draw(); });
    bindSlider(dom.sliders.logEpsDot, function (v) { logEpsDot = v; draw(); });
    bindSlider(dom.sliders.storageK, function (v) { storageK = v; draw(); });
    bindSlider(dom.sliders.recYcB, function (v) { recYcB = v; draw(); });

    function solveKocksMecking(T, logRate, K, yc0OverB) {
      const epsDot = Math.pow(10, logRate);
      const mu = Math.max(25000, MU_300 * (1 - 0.5 * ((T - 300) / T_MELT)));

      // Thermally assisted dynamic recovery distance y_c(T, epsDot)
      const kBT = KB_EV * T;
      const rateFactor = Math.pow(1e-2 / epsDot, 0.045);
      const ycOverB = Math.max(0.05, yc0OverB * Math.exp(-Q_REC_EV / kBT) * rateFactor);
      const yc = ycOverB * BURGERS_B;

      // Kocks-Argon-Ashby thermal stress tau_th(T, epsDot)
      const lnRatio = Math.max(0, Math.log(EPS_DOT_0 / epsDot));
      const arg = (kBT * lnRatio) / DF0_EV;
      const pKaa = 0.5;
      const qKaa = 1.5;
      const bracket = Math.max(0, 1 - Math.pow(Math.max(0, arg), 1 / qKaa));
      const tauTh = TAU_TH_HAT * Math.pow(bracket, 1 / pKaa);

      const taylorCoeff = ALPHA_TAYLOR * mu * BURGERS_B; // MPa * m

      // Analytical steady-state saturation density and stress
      const sqrtRhoSat = 1 / (2 * K * yc);
      const rhoSat = sqrtRhoSat * sqrtRhoSat;
      const sigSat = M_TAYLOR * (TAU_ATH + tauTh + taylorCoeff * sqrtRhoSat);

      // RK4 integration over macroscopic plastic strain eps in [0, 0.35]
      const epsMax = 0.35;
      const N = 240;
      const dEps = epsMax / N;
      const dGam = M_TAYLOR * dEps;

      function drhoDgam(rhoVal) {
        const r = Math.max(rhoVal, 1e9);
        return (Math.sqrt(r) / K - 2 * yc * r) / BURGERS_B;
      }

      const epsArr = [];
      const sigArr = [];
      const logRhoArr = [];
      const thetaArr = [];

      let rho = RHO_INIT;
      let rhoMax = rho;
      for (let i = 0; i <= N; i++) {
        const eps = i * dEps;
        const rSafe = Math.max(rho, 1e9);
        if (rSafe > rhoMax) rhoMax = rSafe;
        const sqrtR = Math.sqrt(rSafe);
        const tau = TAU_ATH + tauTh + taylorCoeff * sqrtR;
        const sig = M_TAYLOR * tau;

        // Exact instantaneous Kocks-Mecking hardening rate d(sigma)/d(eps)
        const dRho = drhoDgam(rSafe);
        const dTauDgam = (0.5 * taylorCoeff / sqrtR) * dRho;
        const theta = M_TAYLOR * M_TAYLOR * dTauDgam;

        epsArr.push(eps);
        sigArr.push(sig);
        logRhoArr.push(Math.log10(rSafe));
        thetaArr.push(theta);

        if (i === N) break;

        const k1 = drhoDgam(rSafe);
        const k2 = drhoDgam(Math.max(1e9, rSafe + 0.5 * dGam * k1));
        const k3 = drhoDgam(Math.max(1e9, rSafe + 0.5 * dGam * k2));
        const k4 = drhoDgam(Math.max(1e9, rSafe + dGam * k3));
        rho = Math.max(1e9, rSafe + (dGam / 6) * (k1 + 2 * k2 + 2 * k3 + k4));
      }

      return {
        epsMax: epsMax,
        eps: epsArr,
        sig: sigArr,
        logRho: logRhoArr,
        theta: thetaArr,
        sigY: sigArr[0],
        sigSat: sigSat,
        rhoSat: rhoSat,
        rhoMax: rhoMax,
        thetaII: (M_TAYLOR * M_TAYLOR * ALPHA_TAYLOR * mu) / (2 * K)
      };
    }

    function draw() {
      const needStack = viewMode === 'curves';
      const setup = U.setupCanvas(
        dom.canvas,
        335,
        needStack ? { breakpoint: 560, minH: 520 } : null
      );
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();

      U.clearCanvas(ctx, w, h, pal);

      const res = solveKocksMecking(tempK, logEpsDot, storageK, recYcB);
      const ref300 = solveKocksMecking(300, -2.0, storageK, recYcB);

      dom.readouts.sigY.val.textContent = U.fmt(res.sigY, 0) + ' MPa';
      dom.readouts.sigSat.val.textContent =
        (res.sigSat >= 10000 ? U.fmtSci(res.sigSat) : U.fmt(res.sigSat, 0)) + ' MPa';
      dom.readouts.rhoMax.val.textContent = U.fmtSci(res.rhoMax) + ' m⁻²';
      homBadge.textContent = 'T / Tₘ = ' + U.fmt(tempK / T_MELT, 2);

      if (viewMode === 'curves') {
        const stacked = w < 560;
        const leftRegion = stacked
          ? { x: 0, y: 0, w: w, h: Math.floor(h * 0.5) }
          : { x: 0, y: 0, w: Math.floor(w * 0.5), h: h };
        const rightRegion = stacked
          ? { x: 0, y: Math.floor(h * 0.5), w: w, h: h - Math.floor(h * 0.5) }
          : { x: Math.floor(w * 0.5), y: 0, w: w - Math.floor(w * 0.5), h: h };

        // Left plot: sigma(eps)
        const boxL = {
          x: leftRegion.x + 64,
          y: leftRegion.y + 38,
          w: Math.max(90, leftRegion.w - 86),
          h: Math.max(90, leftRegion.h - 88)
        };
        const sigPeak = Math.max(res.sig[res.sig.length - 1], ref300.sig[ref300.sig.length - 1], 240);
        const yMaxSig = Math.ceil((sigPeak * 1.18) / 100) * 100;

        U.drawPlotAxes(ctx, boxL, pal, {
          xMin: 0,
          xMax: res.epsMax,
          yMin: 0,
          yMax: yMaxSig,
          xTicks: boxL.w < 240 ? 2 : 4,
          yTicks: 4,
          xDigits: 2,
          yDigits: 0,
          xLabel: 'Plastic strain ε',
          title: ''
        });
        safePlotTitle(ctx, boxL, pal, 'Flow Stress σ(ε) (MPa)', '');

        // Saturation asymptote when inside frame
        if (res.sigSat > 0 && res.sigSat <= yMaxSig) {
          const sy = boxL.y + boxL.h - (res.sigSat / yMaxSig) * boxL.h;
          U.drawDashed(ctx, boxL.x, sy, boxL.x + boxL.w, sy, pal.axis, [5, 5], 1.2);
        }

        const refSigPts = ref300.eps.map(function (e, i) { return [e, ref300.sig[i]]; });
        const curSigPts = res.eps.map(function (e, i) { return [e, res.sig[i]]; });
        U.drawPolyline(ctx, refSigPts, boxL, 0, res.epsMax, 0, yMaxSig, U.withAlpha(pal.blue, 0.55), 1.8, [5, 4]);
        U.drawPolyline(ctx, curSigPts, boxL, 0, res.epsMax, 0, yMaxSig, pal.cardinal, 2.7);

        drawLegendBox(
          ctx,
          [
            { label: U.fmt(tempK, 0) + ' K', color: pal.cardinal, lw: 2.7 },
            { label: '300 K ref', color: pal.blue, lw: 1.8, dash: [5, 4] }
          ],
          boxL.x + boxL.w - 8,
          boxL.y + boxL.h - 8,
          pal,
          { align: 'right', baseline: 'bottom', clampTo: boxL }
        );

        // Right plot: log10(rho(eps))
        const boxR = {
          x: rightRegion.x + 60,
          y: rightRegion.y + 38,
          w: Math.max(90, rightRegion.w - 84),
          h: Math.max(90, rightRegion.h - 88)
        };
        const lrMin = 12.0;
        const lrPeak = Math.max(res.logRho[res.logRho.length - 1], ref300.logRho[ref300.logRho.length - 1], 14.5);
        const lrMax = Math.ceil((lrPeak + 0.35) * 2) / 2;

        U.drawPlotAxes(ctx, boxR, pal, {
          xMin: 0,
          xMax: res.epsMax,
          yMin: lrMin,
          yMax: lrMax,
          xTicks: boxR.w < 240 ? 2 : 4,
          yTicks: 4,
          xDigits: 2,
          yDigits: 1,
          xLabel: 'Plastic strain ε',
          title: ''
        });
        safePlotTitle(ctx, boxR, pal, 'Density log₁₀ ρ (m⁻²)', '');

        const lrSat = Math.log10(Math.max(res.rhoSat, 1e9));
        if (lrSat >= lrMin && lrSat <= lrMax) {
          const sy = boxR.y + boxR.h - ((lrSat - lrMin) / (lrMax - lrMin)) * boxR.h;
          U.drawDashed(ctx, boxR.x, sy, boxR.x + boxR.w, sy, pal.axis, [5, 5], 1.2);
        }

        const refRhoPts = ref300.eps.map(function (e, i) { return [e, ref300.logRho[i]]; });
        const curRhoPts = res.eps.map(function (e, i) { return [e, res.logRho[i]]; });
        U.drawPolyline(ctx, refRhoPts, boxR, 0, res.epsMax, lrMin, lrMax, U.withAlpha(pal.blue, 0.55), 1.8, [5, 4]);
        U.drawPolyline(ctx, curRhoPts, boxR, 0, res.epsMax, lrMin, lrMax, pal.teal, 2.7);
      } else {
        // Kocks-Mecking theta vs sigma plot
        const box = {
          x: 72,
          y: 38,
          w: Math.max(120, w - 98),
          h: Math.max(120, h - 88)
        };
        const xMax = Math.ceil((Math.max(res.sig[res.sig.length - 1], Math.min(res.sigSat, 1600), ref300.sigSat, 300) * 1.12) / 100) * 100;
        const yMax = Math.ceil((Math.max(res.thetaII, ref300.thetaII, 1000) * 1.15) / 500) * 500;

        U.drawPlotAxes(ctx, box, pal, {
          xMin: 0,
          xMax: xMax,
          yMin: 0,
          yMax: yMax,
          xTicks: 5,
          yTicks: 4,
          xDigits: 0,
          yDigits: 0,
          xLabel: 'Flow stress σ (MPa)',
          title: ''
        });
        safePlotTitle(ctx, box, pal, 'Kocks-Mecking Plot θ = dσ/dε (MPa)', 'Linear Stage III');

        // Stage II horizontal ceiling
        const yII = box.y + box.h - (res.thetaII / yMax) * box.h;
        if (yII >= box.y && yII <= box.y + box.h) {
          U.drawDashed(ctx, box.x, yII, box.x + box.w, yII, pal.amber, [5, 5], 1.4);
        }

        const refKmPts = ref300.sig.map(function (s, i) { return [s, Math.max(0, ref300.theta[i])]; });
        const curKmPts = res.sig.map(function (s, i) { return [s, Math.max(0, res.theta[i])]; });

        U.drawPolyline(ctx, refKmPts, box, 0, xMax, 0, yMax, U.withAlpha(pal.blue, 0.55), 1.8, [5, 4]);
        U.drawPolyline(ctx, curKmPts, box, 0, xMax, 0, yMax, pal.cardinal, 2.8);

        // Extrapolated linear Stage III intercept to sigma_sat on x-axis
        if (res.sigSat <= xMax && res.sig[res.sig.length - 1] < res.sigSat) {
          const lastIdx = res.sig.length - 1;
          U.drawPolyline(
            ctx,
            [
              [res.sig[lastIdx], Math.max(0, res.theta[lastIdx])],
              [res.sigSat, 0]
            ],
            box,
            0,
            xMax,
            0,
            yMax,
            U.withAlpha(pal.cardinal, 0.45),
            1.6,
            [4, 4]
          );
          const sx = box.x + (res.sigSat / xMax) * box.w;
          ctx.fillStyle = pal.cardinal;
          ctx.beginPath();
          ctx.arc(sx, box.y + box.h, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        drawLegendBox(
          ctx,
          [
            { label: 'Active (' + U.fmt(tempK, 0) + ' K)', color: pal.cardinal, lw: 2.8 },
            { label: '300 K ref', color: pal.blue, lw: 1.8, dash: [5, 4] },
            { label: 'Stage II θ₀', color: pal.amber, lw: 1.4, dash: [5, 5] }
          ],
          box.x + box.w - 8,
          box.y + 8,
          pal,
          { align: 'right', clampTo: box }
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
   * LAB 8: 'bcc-nonschmid-lab' (Slide 11 BCC Non-Schmid & Peierls Kink-Pair)
   * ========================================================================= */
  U.registerLab('bcc-nonschmid-lab', function (mountEl, api) {
    let viewMode = 'tc';
    let tRatio = 0.35;
    let a1 = 0.35;
    let a2 = 0.20;

    // KAA Peierls kink-pair envelope parameters (alpha-Fe / Ta representative)
    const TAU_ATH = 45.0;   // MPa
    const TAU_P_HAT = 420.0; // MPa
    const P_KAA = 0.75;
    const Q_KAA = 1.25;

    // Build exact 24 polarized BCC {110}<111> slip systems with canonical twinning plane m'
    function buildPolarizedBccSystems() {
      const planes = [
        [1, 1, 0],
        [1, -1, 0],
        [1, 0, 1],
        [1, 0, -1],
        [0, 1, 1],
        [0, 1, -1]
      ];
      const dirs = [
        [1, 1, 1],
        [-1, 1, 1],
        [1, -1, 1],
        [1, 1, -1],
        [-1, -1, -1],
        [1, -1, -1],
        [-1, 1, -1],
        [-1, -1, 1]
      ];
      const out = [];
      const invS2 = 1 / Math.SQRT2;
      const invS3 = 1 / Math.sqrt(3);

      for (let p = 0; p < planes.length; p++) {
        const pl = planes[p];
        for (let d = 0; d < dirs.length; d++) {
          const dr = dirs[d];
          if (pl[0] * dr[0] + pl[1] * dr[1] + pl[2] * dr[2] !== 0) continue;

          // Identify indices: k where pl[k]===0, j where pl[j]*dr[j]===+1, i where pl[i]*dr[i]===-1
          let idxK = -1, idxJ = -1;
          for (let c = 0; c < 3; c++) {
            if (pl[c] === 0) idxK = c;
            else if (pl[c] * dr[c] > 0) idxJ = c;
          }
          // Canonical 60-deg twinning plane m': +dr[idxJ] at idxJ, -dr[idxK] at idxK, 0 at idxI
          const mpRaw = [0, 0, 0];
          mpRaw[idxJ] = dr[idxJ];
          mpRaw[idxK] = -dr[idxK];

          const m = [pl[0] * invS2, pl[1] * invS2, pl[2] * invS2];
          const s = [dr[0] * invS3, dr[1] * invS3, dr[2] * invS3];
          const mp = [mpRaw[0] * invS2, mpRaw[1] * invS2, mpRaw[2] * invS2];

          // Polar edge-normal vectors perpendicular to s in glide plane m and twin plane mp
          const tGlide = U.vecUnit([
            mp[0] - 0.5 * m[0],
            mp[1] - 0.5 * m[1],
            mp[2] - 0.5 * m[2]
          ]);
          const tTwin = U.vecUnit([
            m[0] - 0.5 * mp[0],
            m[1] - 0.5 * mp[1],
            m[2] - 0.5 * mp[2]
          ]);

          out.push({
            m: m,
            s: s,
            mp: mp,
            tGlide: tGlide,
            tTwin: tTwin
          });
        }
      }
      return out;
    }

    const BCC_POLAR = buildPolarizedBccSystems();

    function peierlsStress(tr) {
      if (tr >= 1.0) return 0.0;
      const base = Math.max(0, 1 - Math.pow(Math.max(0, tr), 1 / Q_KAA));
      return TAU_P_HAT * Math.pow(base, 1 / P_KAA);
    }

    function totalCrss(tr) {
      return TAU_ATH + peierlsStress(tr);
    }

    // Compute uniaxial yield stress magnitude for loading unit vector u and sign (+1 tension, -1 comp)
    function computeYieldStress(u, sign, tr, c1, c2) {
      const tauP = peierlsStress(tr);
      const tauY = TAU_ATH + tauP;
      const wP = tauP / Math.max(tauY, 1e-6);
      const a1Eff = c1 * wP;
      const a2Eff = c2 * wP;

      let bestEff = 0;
      for (let i = 0; i < BCC_POLAR.length; i++) {
        const sys = BCC_POLAR[i];
        const um = U.vecDot(u, sys.m);
        const us = U.vecDot(u, sys.s);
        const tauGlide = sign * us * um;
        if (tauGlide <= 1e-7) continue;

        const ump = U.vecDot(u, sys.mp);
        const utg = U.vecDot(u, sys.tGlide);
        const utw = U.vecDot(u, sys.tTwin);
        const tauMr = sign * us * ump;
        const tauNg = 0.5 * sign * (utg * um + utw * ump);
        const eff = tauGlide + a1Eff * tauMr + a2Eff * tauNg;
        if (eff > bestEff) bestEff = eff;
      }
      return tauY / Math.max(bestEff, 0.05);
    }

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'tauP', label: 'Peierls τ_P', value: '--' },
        { id: 'tc011', label: 'T/C [011]', value: '--' },
        { id: 'tc001', label: 'T/C [001]', value: '--' }
      ],
      sliders: [
        {
          id: 'tRatio',
          label: 'Temperature T / T_a',
          min: 0.05,
          max: 1.15,
          step: 0.01,
          value: tRatio,
          format: function (v) { return U.fmt(v, 2); }
        },
        {
          id: 'a1',
          label: 'Non-Schmid a_1 (twin/anti-twin)',
          min: 0,
          max: 0.65,
          step: 0.01,
          value: a1,
          format: function (v) { return U.fmt(v, 2); }
        },
        {
          id: 'a2',
          label: 'Non-Schmid a_2 (non-glide)',
          min: 0,
          max: 0.45,
          step: 0.01,
          value: a2,
          format: function (v) { return U.fmt(v, 2); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'tc', label: 'Tension vs. Comp' },
        { id: 'thermal', label: 'Thermal τ_y(T)' }
      ],
      'tc',
      function (id) {
        viewMode = id;
        draw();
      }
    );

    const regimeBadge = document.createElement('span');
    regimeBadge.className = 'lab-badge-status';
    regimeBadge.textContent = 'Peierls Core';
    dom.toolbar.appendChild(regimeBadge);

    bindSlider(dom.sliders.tRatio, function (v) { tRatio = v; draw(); });
    bindSlider(dom.sliders.a1, function (v) { a1 = v; draw(); });
    bindSlider(dom.sliders.a2, function (v) { a2 = v; draw(); });

    function draw() {
      const setup = U.setupCanvas(dom.canvas, 335);
      if (!setup) return;
      const ctx = setup.ctx;
      const w = setup.w;
      const h = setup.h;
      const pal = api.getPalette();
      const dark = isDarkPalette(pal);

      U.clearCanvas(ctx, w, h, pal);

      const u001 = [0, 0, 1];
      const u011 = U.vecUnit([0, 1, 1]);
      const u111 = U.vecUnit([1, 1, 1]);

      const tauP = peierlsStress(tRatio);
      const sigT011 = computeYieldStress(u011, 1, tRatio, a1, a2);
      const sigC011 = computeYieldStress(u011, -1, tRatio, a1, a2);
      const sigT001 = computeYieldStress(u001, 1, tRatio, a1, a2);
      const sigC001 = computeYieldStress(u001, -1, tRatio, a1, a2);

      dom.readouts.tauP.val.textContent = U.fmt(tauP, 1) + ' MPa';
      dom.readouts.tc011.val.textContent = U.fmt(sigT011 / Math.max(sigC011, 1e-6), 2);
      dom.readouts.tc001.val.textContent = U.fmt(sigT001 / Math.max(sigC001, 1e-6), 2);
      regimeBadge.textContent =
        tRatio >= 1.0 ? 'Athermal (Schmid)' : tRatio >= 0.70 ? 'Transition' : 'Peierls Core';

      const box = {
        x: 70,
        y: 38,
        w: Math.max(120, w - 96),
        h: Math.max(120, h - 88)
      };

      if (viewMode === 'tc') {
        // Sample orientation path s in [0, 2]: [001] (0) -> [011] (1) -> [111] (2)
        const N = 120;
        const ptsT = [];
        const ptsC = [];
        const ptsSch = [];
        let maxSig = 200;

        for (let i = 0; i <= N; i++) {
          const s = (2 * i) / N;
          let u;
          if (s <= 1.0) {
            u = U.vecUnit([0, s, 1]); // exact geodesic [001] -> [011]
          } else {
            const f = s - 1.0;
            u = U.vecUnit([f, 1, 1]); // exact geodesic [011] -> [111]
          }
          const st = computeYieldStress(u, 1, tRatio, a1, a2);
          const sc = computeYieldStress(u, -1, tRatio, a1, a2);
          const ss = computeYieldStress(u, 1, tRatio, 0, 0);
          ptsT.push([s, st]);
          ptsC.push([s, sc]);
          ptsSch.push([s, ss]);
          if (st > maxSig) maxSig = st;
          if (sc > maxSig) maxSig = sc;
          if (ss > maxSig) maxSig = ss;
        }

        const yMax = Math.ceil((maxSig * 1.15) / 100) * 100;

        U.drawPlotAxes(ctx, box, pal, {
          xMin: 0,
          xMax: 2,
          yMin: 0,
          yMax: yMax,
          xTicks: 2,
          yTicks: 4,
          yDigits: 0,
          showXTicks: false,
          xLabel: w < 480 ? 'Crystal loading orientation' : 'Crystal loading orientation along stereographic boundary',
          title: ''
        });
        safePlotTitle(ctx, box, pal, 'BCC Yield Stress σy (MPa)', 'T/Ta = ' + U.fmt(tRatio, 2));

        // Custom crystallographic orientation ticks [001], [011], [111]
        ctx.save();
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textBaseline = 'top';
        const orientLabels = [
          { s: 0, text: '[001]', align: w < 440 ? 'left' : 'center' },
          { s: 1, text: '[011]', align: 'center' },
          { s: 2, text: '[111]', align: w < 440 ? 'right' : 'center' }
        ];
        for (let k = 0; k < orientLabels.length; k++) {
          const tx = box.x + (orientLabels[k].s / 2) * box.w;
          ctx.textAlign = orientLabels[k].align;
          ctx.fillText(orientLabels[k].text, tx, box.y + box.h + 6);
        }
        ctx.restore();

        // Shade signed T-C asymmetry gap between Tension and Compression curves
        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();
        for (let i = 0; i < N; i++) {
          const x0 = box.x + (ptsT[i][0] / 2) * box.w;
          const x1 = box.x + (ptsT[i + 1][0] / 2) * box.w;
          const yt0 = box.y + box.h - (ptsT[i][1] / yMax) * box.h;
          const yt1 = box.y + box.h - (ptsT[i + 1][1] / yMax) * box.h;
          const yc0 = box.y + box.h - (ptsC[i][1] / yMax) * box.h;
          const yc1 = box.y + box.h - (ptsC[i + 1][1] / yMax) * box.h;
          const tensHarder = 0.5 * (ptsT[i][1] + ptsT[i + 1][1]) >= 0.5 * (ptsC[i][1] + ptsC[i + 1][1]);
          ctx.fillStyle = U.withAlpha(tensHarder ? pal.cardinal : pal.teal, dark ? 0.16 : 0.13);
          ctx.beginPath();
          ctx.moveTo(x0, yt0);
          ctx.lineTo(x1, yt1);
          ctx.lineTo(x1, yc1);
          ctx.lineTo(x0, yc0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        U.drawPolyline(ctx, ptsSch, box, 0, 2, 0, yMax, pal.textMuted, 1.8, [6, 4]);
        U.drawPolyline(ctx, ptsC, box, 0, 2, 0, yMax, pal.teal, 2.7);
        U.drawPolyline(ctx, ptsT, box, 0, 2, 0, yMax, pal.cardinal, 2.8);

        drawLegendBox(
          ctx,
          [
            { label: 'Tension σy (T)', color: pal.cardinal, lw: 2.8 },
            { label: 'Comp |σy| (C)', color: pal.teal, lw: 2.7 },
            { label: 'Pure Schmid', color: pal.textMuted, lw: 1.8, dash: [6, 4] }
          ],
          box.x + 8,
          box.y + 8,
          pal,
          { align: 'left', clampTo: box }
        );
      } else {
        // Thermal Peierls kink-pair CRSS envelope tau_y(T) vs T/T_a
        const xMax = 1.25;
        const yMax = 520;

        U.drawPlotAxes(ctx, box, pal, {
          xMin: 0,
          xMax: xMax,
          yMin: 0,
          yMax: yMax,
          xTicks: 5,
          yTicks: 4,
          xDigits: 2,
          yDigits: 0,
          xLabel: w < 440 ? 'Normalized T / Ta' : 'Normalized temperature T / Ta',
          title: ''
        });
        safePlotTitle(ctx, box, pal, 'Peierls Kink-Pair CRSS τy(T) (MPa)', 'p=0.75, q=1.25');

        // Vertical athermal transition line at T/T_a = 1
        const xTa = box.x + (1.0 / xMax) * box.w;
        U.drawDashed(ctx, xTa, box.y, xTa, box.y + box.h, pal.amber, [5, 5], 1.5);

        // Horizontal athermal floor tau_ath
        const yAth = box.y + box.h - (TAU_ATH / yMax) * box.h;
        U.drawDashed(ctx, box.x, yAth, box.x + box.w, yAth, pal.blue, [6, 4], 1.6);

        // Shaded Peierls thermal stress contribution above tau_ath
        const envPts = [];
        const N = 150;
        for (let i = 0; i <= N; i++) {
          const x = (i / N) * xMax;
          envPts.push([x, totalCrss(x)]);
        }

        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();
        ctx.beginPath();
        ctx.moveTo(box.x, yAth);
        for (let i = 0; i <= N; i++) {
          const px = box.x + (envPts[i][0] / xMax) * box.w;
          const py = box.y + box.h - (envPts[i][1] / yMax) * box.h;
          ctx.lineTo(px, py);
        }
        ctx.lineTo(box.x + box.w, yAth);
        ctx.closePath();
        ctx.fillStyle = U.withAlpha(pal.cardinal, dark ? 0.16 : 0.12);
        ctx.fill();
        ctx.restore();

        U.drawPolyline(ctx, envPts, box, 0, xMax, 0, yMax, pal.cardinal, 2.8);

        // Live operating point marker
        const curTau = totalCrss(tRatio);
        const mx = box.x + (tRatio / xMax) * box.w;
        const my = box.y + box.h - (curTau / yMax) * box.h;
        U.drawDashed(ctx, mx, my, mx, box.y + box.h, pal.textMuted, [3, 4], 1.2);
        ctx.fillStyle = pal.cardinal;
        ctx.beginPath();
        ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        U.drawLabelPill(
          ctx,
          'τy = ' + U.fmt(curTau, 0) + ' MPa',
          mx + (tRatio > 0.75 ? -10 : 10),
          my - 18,
          pal,
          {
            align: tRatio > 0.75 ? 'right' : 'left',
            font: U.FONT_MONO_BOLD,
            color: pal.cardinal,
            clampTo: box
          }
        );

        drawLegendBox(
          ctx,
          [
            { label: 'Total τy(T)', color: pal.cardinal, lw: 2.8 },
            { label: 'Athermal τ(ath)', color: pal.blue, lw: 1.6, dash: [6, 4] },
            { label: 'Knee T = Ta', color: pal.amber, lw: 1.5, dash: [5, 5] }
          ],
          box.x + box.w - 8,
          box.y + 8,
          pal,
          { align: 'right', clampTo: box }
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
})();
