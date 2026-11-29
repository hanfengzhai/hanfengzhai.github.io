/* ============================================================================
 * TPU & GPU Computing: Architecture & Memory Interactive Canvas Labs (1 - 8)
 *
 * Registered labs:
 *   1. hero-systolic-warp   (Slide 01: Full-Bleed Hero Stage)
 *   2. accelerator-map      (Slide 02: Silicon Die Budget & Peak vs. HBM)
 *   3. simt-warp-lab        (Slide 04: SIMT Warps, Divergence & Little's Law)
 *   4. occupancy-lab        (Slide 05: SM Resource Ceilings & 64 Warp Slots)
 *   5. systolic-mxu-lab     (Slide 06: Cycle-Accurate Systolic MXU Wavefront)
 *   6. arch-compare-lab     (Slide 07: GPU Tensor Cores vs. TPU MXU Tiling)
 *   7. memory-coalesce-lab  (Slide 08: 128B HBM Coalescing & 32-Bank SRAM)
 *   8. roofline-lab         (Slide 09: Interactive Log-Log Roofline Model)
 *
 * Strictly enforces >= 15px canvas typography (U.FONT_* constants only),
 * dual-theme live palette queries via api.getPalette(), zero overlap or
 * clipping, and exact quantitative outputs from window.TPUGPU.models.
 * ============================================================================ */

(function () {
  'use strict';

  const TPUGPU = (window.TPUGPU = window.TPUGPU || {});
  const U = TPUGPU.utils;
  const M = TPUGPU.models;

  if (!U || !M) {
    console.warn('arch-memory-labs.js: TPUGPU.utils or TPUGPU.models missing.');
    return;
  }

  /* ==========================================================================
   * Shared Drafting & Layout Helpers
   * ========================================================================== */

  function contrastInk(color) {
    const rgb = U.parseColorRgb(color);
    const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
    return lum > 142 ? '#111110' : '#F5F2EB';
  }

  function truncateText(ctx, text, maxW, font) {
    const str = String(text);
    if (maxW <= 8) return '';
    ctx.save();
    if (font) ctx.font = font;
    if (ctx.measureText(str).width <= maxW) {
      ctx.restore();
      return str;
    }
    const ell = '..';
    const ellW = ctx.measureText(ell).width;
    if (ellW >= maxW) {
      ctx.restore();
      return '';
    }
    let lo = 0;
    let hi = str.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(str.slice(0, mid)).width + ellW <= maxW) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    ctx.restore();
    return lo > 0 ? str.slice(0, lo) + ell : '';
  }

  function drawClampedText(ctx, text, x, y, opts) {
    const o = opts || {};
    const str = String(text);
    ctx.save();
    ctx.font = o.font || U.FONT_SANS;
    ctx.fillStyle = o.color || '#ECE8DF';
    ctx.textBaseline = o.baseline || 'middle';
    const align = o.align || 'left';
    const tw = ctx.measureText(str).width;
    const minX = typeof o.minX === 'number' ? o.minX : 6;
    const maxX = typeof o.maxX === 'number' ? o.maxX : 1e6;
    const minY = typeof o.minY === 'number' ? o.minY : 10;
    const maxY = typeof o.maxY === 'number' ? o.maxY : 1e6;

    let drawX = x;
    if (align === 'center') {
      drawX = U.clamp(x, minX + tw * 0.5, Math.max(minX + tw * 0.5, maxX - tw * 0.5));
    } else if (align === 'right') {
      drawX = U.clamp(x, minX + tw, maxX);
    } else {
      drawX = U.clamp(x, minX, Math.max(minX, maxX - tw));
    }
    const drawY = U.clamp(y, minY, Math.max(minY, maxY));

    ctx.textAlign = align;
    ctx.fillText(str, drawX, drawY);
    ctx.restore();
    return tw;
  }

  function drawLegendRow(ctx, items, startX, startY, maxW, pal, opts) {
    const o = opts || {};
    const swatchSize = 10;
    const itemGap = typeof o.itemGap === 'number' ? o.itemGap : 16;
    const rowH = 22;
    ctx.save();
    ctx.font = o.font || U.FONT_SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    let cx = startX;
    let cy = startY + rowH * 0.5;
    let rows = 1;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const labelW = ctx.measureText(it.label).width;
      const needed = swatchSize + 6 + labelW;
      if (cx > startX && cx + needed > startX + maxW) {
        cx = startX;
        cy += rowH;
        rows += 1;
      }
      ctx.fillStyle = it.color;
      ctx.fillRect(cx, cy - swatchSize * 0.5, swatchSize, swatchSize);
      if (it.stroke) {
        ctx.strokeStyle = it.stroke;
        ctx.lineWidth = 1;
        ctx.strokeRect(cx + 0.5, cy - swatchSize * 0.5 + 0.5, swatchSize - 1, swatchSize - 1);
      }
      ctx.fillStyle = pal.text;
      ctx.fillText(it.label, cx + swatchSize + 6, cy + 0.5);
      cx += needed + itemGap;
    }

    ctx.restore();
    return rows * rowH;
  }

  function drawHatchRect(ctx, x, y, w, h, color, step) {
    if (w <= 1 || h <= 1) return;
    const sp = step || 9;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let d = -h; d < w + h; d += sp) {
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d - h, y + h);
    }
    ctx.stroke();
    ctx.restore();
  }

  function createActionButton(parent, label, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lab-btn';
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    parent.appendChild(btn);
    return btn;
  }

  /* ==========================================================================
   * 1. hero-systolic-warp (Slide 01: Full-Bleed Architectural Hero Stage)
   * ========================================================================== */

  U.registerLab('hero-systolic-warp', function (mountEl, api) {
    mountEl.innerHTML = '';

    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.cursor = 'default';
    mountEl.appendChild(canvas);

    const state = {
      phase: 0,
      ptrX: 0.72,
      ptrY: 0.48,
      tgtX: 0.72,
      tgtY: 0.48,
      pointerActive: false,
      stopLoop: null
    };

    const slideEl = mountEl.closest('.slide') || mountEl;

    function onPointerMove(e) {
      const rect = mountEl.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      state.tgtX = U.clamp((e.clientX - rect.left) / rect.width, 0.05, 0.95);
      state.tgtY = U.clamp((e.clientY - rect.top) / rect.height, 0.08, 0.92);
      state.pointerActive = true;
    }

    function onPointerLeave() {
      state.pointerActive = false;
      state.tgtX = 0.72;
      state.tgtY = 0.48;
    }

    slideEl.addEventListener('pointermove', onPointerMove, { passive: true });
    slideEl.addEventListener('pointerleave', onPointerLeave, { passive: true });

    function draw() {
      const fit = U.resizeCanvas(canvas, 320);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      U.clearCanvas(ctx, w, h, pal.bg);

      // Subtle architectural coordinate grid
      const gridStep = w < 640 ? 36 : 48;
      ctx.save();
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = gridStep; gx < w; gx += gridStep) {
        ctx.moveTo(gx + 0.5, 0);
        ctx.lineTo(gx + 0.5, h);
      }
      for (let gy = gridStep; gy < h; gy += gridStep) {
        ctx.moveTo(0, gy + 0.5);
        ctx.lineTo(w, gy + 0.5);
      }
      ctx.stroke();
      ctx.restore();

      const shiftX = (state.ptrX - 0.5) * (w < 640 ? 16 : 30);
      const shiftY = (state.ptrY - 0.5) * (w < 640 ? 14 : 24);

      // Geometry of the systolic PE array positioned on the right-center visual field
      const compact = w < 720;
      const gridN = compact ? 6 : 8;
      const availW = compact ? w * 0.72 : w * 0.42;
      const availH = compact ? h * 0.54 : h * 0.64;
      const pitch = U.clamp(Math.min(availW, availH) / gridN, 28, 56);
      const arraySpan = pitch * (gridN - 1);
      const centerX = (compact ? w * 0.58 : w * 0.71) + shiftX * 0.55;
      const centerY = (compact ? h * 0.64 : h * 0.48) + shiftY * 0.55;
      const originX = centerX - arraySpan * 0.5;
      const originY = centerY - arraySpan * 0.5;

      // SIMT Warp Lane Ribbons sweeping horizontally across the canvas & interfacing with the MXU
      const laneCount = compact ? 10 : 16;
      const laneAreaTop = h * 0.14;
      const laneAreaBot = h * 0.88;
      const lanePitch = (laneAreaBot - laneAreaTop) / Math.max(1, laneCount - 1);

      ctx.save();
      for (let l = 0; l < laneCount; l++) {
        const ly = laneAreaTop + l * lanePitch + shiftY * (0.12 + (l % 4) * 0.04);
        const warpGroup = Math.floor(l / 4);
        const inDivergentBand = warpGroup === 1 || warpGroup === 2;
        const laneAlpha = isLight ? 0.16 : 0.22;

        // Horizontal drafting bus hairline
        ctx.strokeStyle = U.withAlpha(pal.border, isLight ? 0.55 : 0.45);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(w, ly);
        ctx.stroke();

        // Warp lockstep pulse segments traveling left-to-right
        const speed = 1.0 + warpGroup * 0.14;
        const groupOffset = warpGroup * 0.31 + (state.ptrX - 0.5) * 0.35;
        const rawT = (state.phase * 0.26 * speed + groupOffset) % 1;
        const segW = compact ? 38 : 62;
        const divergeOffset = inDivergentBand && (l % 2 === 1) ? 0.11 : 0;
        const px = ((rawT + divergeOffset) % 1) * (w + segW * 2) - segW;

        let pulseColor = pal.teal;
        if (warpGroup === 0) pulseColor = pal.blue;
        else if (inDivergentBand && (l % 2 === 1)) pulseColor = pal.amber;
        else if (warpGroup === 3) pulseColor = pal.cardinal;

        ctx.fillStyle = U.withAlpha(pulseColor, laneAlpha + 0.14);
        ctx.fillRect(px, ly - 2.5, segW, 5);
        // Leading edge crisp square head
        ctx.fillStyle = U.withAlpha(pulseColor, isLight ? 0.72 : 0.85);
        ctx.fillRect(px + segW - 5, ly - 3.5, 5, 7);

        // Secondary echo packet
        const px2 = ((rawT + divergeOffset + 0.52) % 1) * (w + segW * 2) - segW;
        ctx.fillStyle = U.withAlpha(pulseColor, laneAlpha * 0.8);
        ctx.fillRect(px2, ly - 1.5, segW * 0.55, 3);
      }

      // Crisp vertical SIMT reconvergence barrier lines on left/right flanks
      const barrierX1 = originX - pitch * 1.15;
      const barrierX2 = originX + arraySpan + pitch * 1.05;
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = U.withAlpha(pal.axis, 0.35);
      ctx.lineWidth = 1;
      if (barrierX1 > 30) {
        ctx.beginPath();
        ctx.moveTo(barrierX1, originY - pitch * 0.7);
        ctx.lineTo(barrierX1, originY + arraySpan + pitch * 0.7);
        ctx.stroke();
      }
      if (barrierX2 < w - 20) {
        ctx.beginPath();
        ctx.moveTo(barrierX2, originY - pitch * 0.7);
        ctx.lineTo(barrierX2, originY + arraySpan + pitch * 0.7);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();

      // Architectural frame border around the systolic MXU core
      const framePad = pitch * 0.56;
      U.drawRect(
        ctx,
        originX - framePad,
        originY - framePad,
        arraySpan + framePad * 2,
        arraySpan + framePad * 2,
        {
          r: 2,
          fill: U.withAlpha(pal.surface, isLight ? 0.72 : 0.62),
          stroke: U.withAlpha(pal.border, isLight ? 0.9 : 0.8),
          lineWidth: 1
        }
      );

      // Inter-PE east and south neighbor wires
      ctx.save();
      ctx.strokeStyle = U.withAlpha(pal.axis, isLight ? 0.32 : 0.28);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let r = 0; r < gridN; r++) {
        const y = originY + r * pitch;
        ctx.moveTo(originX - pitch * 0.45, y);
        ctx.lineTo(originX + arraySpan + pitch * 0.35, y);
      }
      for (let c = 0; c < gridN; c++) {
        const x = originX + c * pitch;
        ctx.moveTo(x, originY - pitch * 0.45);
        ctx.lineTo(x, originY + arraySpan + pitch * 0.35);
      }
      ctx.stroke();
      ctx.restore();

      // Diagonal systolic wavefront choreography
      const wavePeriod = gridN * 2.15;
      const wavePosA = (state.phase * 2.4) % wavePeriod;
      const wavePosB = (state.phase * 2.4 + wavePeriod * 0.5) % wavePeriod;
      const nodeSize = U.clamp(pitch * 0.44, 13, 24);
      const ptrPx = state.ptrX * w;
      const ptrPy = state.ptrY * h;

      // Traveling square data pulses along east & south systolic edges
      for (let r = 0; r < gridN; r++) {
        for (let c = 0; c < gridN; c++) {
          const x = originX + c * pitch;
          const y = originY + r * pitch;
          const diag = r + c;

          const distA = Math.abs(diag - wavePosA);
          const distB = Math.abs(diag - wavePosB);
          const intensityA = Math.max(0, 1 - distA / 1.9);
          const intensityB = Math.max(0, 1 - distB / 1.9);

          const ptrDist = Math.hypot(x - ptrPx, y - ptrPy);
          const ptrBoost = state.pointerActive ? Math.max(0, 1 - ptrDist / (pitch * 3.4)) * 0.35 : 0;

          // East-traveling activation dot (teal)
          if (c < gridN - 1 && intensityA > 0.15) {
            const frac = U.clamp((wavePosA - diag + 1.0) * 0.5, 0, 1);
            const dotX = x + frac * pitch;
            ctx.fillStyle = U.withAlpha(pal.teal, Math.min(1, intensityA * 0.95));
            ctx.fillRect(dotX - 3, y - 3, 6, 6);
          }

          // South-traveling partial-sum dot (cardinal)
          if (r < gridN - 1 && intensityB > 0.15) {
            const frac = U.clamp((wavePosB - diag + 1.0) * 0.5, 0, 1);
            const dotY = y + frac * pitch;
            ctx.fillStyle = U.withAlpha(pal.cardinal, Math.min(1, intensityB * 0.95));
            ctx.fillRect(x - 3, dotY - 3, 6, 6);
          }

          // PE Node tile
          const totalAct = Math.max(intensityA, intensityB, ptrBoost);
          let fillCol = pal.surface2;
          let strokeCol = pal.border;
          let lw = 1;

          if (intensityA >= intensityB && intensityA > 0.08) {
            fillCol = U.withAlpha(pal.teal, (isLight ? 0.18 : 0.24) + intensityA * 0.58);
            strokeCol = pal.teal;
            lw = 1.6;
          } else if (intensityB > 0.08) {
            fillCol = U.withAlpha(pal.cardinal, (isLight ? 0.16 : 0.22) + intensityB * 0.56);
            strokeCol = pal.cardinal;
            lw = 1.6;
          } else if (ptrBoost > 0.05) {
            fillCol = U.withAlpha(pal.amber, ptrBoost * 0.7);
            strokeCol = pal.amber;
            lw = 1.4;
          }

          U.drawRect(ctx, x - nodeSize * 0.5, y - nodeSize * 0.5, nodeSize, nodeSize, {
            r: 1,
            fill: fillCol,
            stroke: strokeCol,
            lineWidth: lw
          });

          // Crisp center register square inside active PE
          if (totalAct > 0.35) {
            const coreS = Math.max(4, nodeSize * 0.28);
            ctx.fillStyle = intensityA >= intensityB ? pal.teal : pal.cardinal;
            ctx.fillRect(x - coreS * 0.5, y - coreS * 0.5, coreS, coreS);
          }
        }
      }

      // Subtle architectural corner annotation in bottom-right (desktop only, strictly >= 15px)
      if (w >= 720) {
        drawClampedText(ctx, 'SYSTOLIC MXU  /  SIMT WARP LANES', w - 28, h - 22, {
          font: U.FONT_MONO,
          color: U.withAlpha(pal.textMuted, isLight ? 0.78 : 0.68),
          align: 'right',
          baseline: 'middle',
          minX: 16,
          maxX: w - 16,
          minY: 16,
          maxY: h - 14
        });
      }
    }

    function tick(dt) {
      state.phase += dt;
      const smooth = 1 - Math.exp(-dt * 6.5);
      state.ptrX = U.lerp(state.ptrX, state.tgtX, smooth);
      state.ptrY = U.lerp(state.ptrY, state.tgtY, smooth);
      draw();
    }

    function startLoop() {
      if (state.stopLoop) return;
      state.stopLoop = api.registerAnimationLoop(tick);
    }

    function stopLoop() {
      if (state.stopLoop) {
        state.stopLoop();
        state.stopLoop = null;
      }
    }

    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: function () {
        startLoop();
        draw();
      },
      onSlideLeave: function () {
        stopLoop();
      }
    };
  });

  /* ==========================================================================
   * 2. accelerator-map (Slide 02: Silicon Die Budget & Peak Compute vs. HBM)
   * ========================================================================== */

  U.registerLab('accelerator-map', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'r1', label: 'CPU Matrix', value: '--' },
        { id: 'r2', label: 'GPU Matrix', value: '--' },
        { id: 'r3', label: 'TPU Matrix', value: '--' },
        { id: 'r4', label: 'Control Cut', value: '--' }
      ]
    });

    const state = {
      mode: 'die',
      precision: 'bf16'
    };

    const modePills = U.createPillGroup(
      dom.toolbar,
      [
        { id: 'die', label: 'Die Area Budget (CPU / GPU / TPU)' },
        { id: 'perf', label: 'Peak Compute vs. HBM BW' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
        precPills.group.style.display = state.mode === 'perf' ? 'flex' : 'none';
        draw();
      }
    );

    const precPills = U.createPillGroup(
      dom.toolbar,
      [
        { id: 'bf16', label: 'BF16' },
        { id: 'fp64', label: 'FP64' },
        { id: 'fp8', label: 'FP8' }
      ],
      state.precision,
      function (id) {
        state.precision = id;
        draw();
      }
    );
    precPills.group.style.display = 'none';

    const hwList = ['a100', 'h100', 'b200', 'tpu_v5e', 'tpu_v5p']
      .map(function (k) { return M.HARDWARE_SPECS[k]; })
      .filter(Boolean);

    function setReadout(id, keyText, valText) {
      const r = dom.readouts[id];
      if (!r) return;
      r.key.textContent = keyText;
      r.val.textContent = valText;
    }

    function updateReadouts() {
      if (state.mode === 'die') {
        const cpu = M.DIE_BUDGETS.cpu;
        const gpu = M.DIE_BUDGETS.gpu;
        const tpu = M.DIE_BUDGETS.tpu;
        setReadout('r1', 'CPU Matrix', Math.round(cpu.matrix * 100) + '%');
        setReadout('r2', 'GPU Matrix', Math.round(gpu.matrix * 100) + '%');
        setReadout('r3', 'TPU Matrix', Math.round(tpu.matrix * 100) + '%');
        setReadout('r4', 'Control Ratio', U.fmt(cpu.control / Math.max(0.01, tpu.control), 1) + 'x');
      } else {
        const p = state.precision;
        let topCompute = hwList[0];
        let topHbm = hwList[0];
        hwList.forEach(function (hw) {
          if ((hw.peakTflops[p] || 0) > (topCompute.peakTflops[p] || 0)) topCompute = hw;
          if (hw.hbmTBps > topHbm.hbmTBps) topHbm = hw;
        });
        const h100 = M.HARDWARE_SPECS.h100;
        const v5p = M.HARDWARE_SPECS.tpu_v5p;
        const h100Ratio = (h100.peakTflops[p] || 0) / h100.hbmTBps;
        const v5pRatio = (v5p.peakTflops[p] || 0) / v5p.hbmTBps;
        const topVal = topCompute.peakTflops[p] || 0;
        setReadout('r1', 'Top Peak', topCompute.shortName + ' ' + U.fmt(topVal, topVal < 20 ? 1 : 0) + ' TF/s');
        setReadout('r2', 'Top HBM', topHbm.shortName + ' ' + U.fmt(topHbm.hbmTBps, 1) + ' TB/s');
        setReadout('r3', 'H100 I*', U.fmt(h100Ratio, h100Ratio < 20 ? 1 : 0) + ' F/B');
        setReadout('r4', 'v5p I*', U.fmt(v5pRatio, v5pRatio < 20 ? 1 : 0) + ' F/B');
      }
    }

    function drawDieMode(ctx, w, h, pal) {
      const padX = 16;
      const padT = 14;
      const padB = 14;
      const innerW = w - padX * 2;

      const catColors = {
        control: pal.cardinal,
        sram: pal.blue,
        vector: pal.amber,
        matrix: pal.teal,
        io: pal.textMuted
      };

      const shortLabels = {
        control: 'Control',
        sram: 'Cache / SRAM',
        vector: 'Vector / ALU',
        matrix: 'Matrix Units',
        io: 'HBM / IO'
      };

      const legendItems = M.DIE_BUDGET_CATEGORIES.map(function (c) {
        return { label: shortLabels[c.key] || c.label, color: catColors[c.key] };
      });

      const legendH = drawLegendRow(ctx, legendItems, padX, padT, innerW, pal, { itemGap: 14 });
      const topY = padT + legendH + 10;
      const availH = Math.max(150, h - topY - padB);
      const chips = [M.DIE_BUDGETS.cpu, M.DIE_BUDGETS.gpu, M.DIE_BUDGETS.tpu];
      const rowSpan = availH / chips.length;
      const barH = U.clamp(rowSpan - 34, 28, 52);

      chips.forEach(function (chip, idx) {
        const y0 = topY + idx * rowSpan;
        const headerY = y0 + 10;
        const barY = y0 + 24;

        // Chip label on left, key numerical highlight on right
        const summaryStr = w >= 450
          ? 'Matrix ' + Math.round(chip.matrix * 100) + '%  |  Control ' + Math.round(chip.control * 100) + '%'
          : 'Mat ' + Math.round(chip.matrix * 100) + '% / Ctrl ' + Math.round(chip.control * 100) + '%';
        const rightW = drawClampedText(ctx, summaryStr, w - padX, headerY, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right',
          minX: padX + 90,
          maxX: w - padX
        });
        const leftMaxW = Math.max(60, innerW - rightW - 10);
        drawClampedText(ctx, truncateText(ctx, chip.label, leftMaxW, U.FONT_SANS_BOLD), padX, headerY, {
          font: U.FONT_SANS_BOLD,
          color: pal.inkStrong,
          align: 'left',
          minX: padX,
          maxX: padX + leftMaxW
        });

        // Outer die frame
        U.drawRect(ctx, padX, barY, innerW, barH, {
          r: 2,
          fill: pal.surface,
          stroke: pal.border,
          lineWidth: 1
        });

        // Proportional silicon blocks
        let cx = padX;
        M.DIE_BUDGET_CATEGORIES.forEach(function (cat, ci) {
          const frac = chip[cat.key] || 0;
          const segW = ci === M.DIE_BUDGET_CATEGORIES.length - 1
            ? Math.max(0, padX + innerW - cx)
            : frac * innerW;

          if (segW > 0.5) {
            const col = catColors[cat.key];
            ctx.fillStyle = col;
            ctx.fillRect(cx, barY, segW, barH);

            if (ci > 0) {
              ctx.fillStyle = pal.canvasBg;
              ctx.fillRect(cx - 0.75, barY, 1.5, barH);
            }

            // Inline >= 15px percentage label strictly guarded by measured width
            const pctStr = Math.round(frac * 100) + '%';
            ctx.save();
            ctx.font = U.FONT_MONO_BOLD;
            const tw = ctx.measureText(pctStr).width;
            if (segW >= tw + 10) {
              ctx.fillStyle = contrastInk(col);
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(pctStr, cx + segW * 0.5, barY + barH * 0.5 + 0.5);
            }
            ctx.restore();
          }
          cx += segW;
        });
      });
    }

    function drawPerfMode(ctx, w, h, pal) {
      const padX = 16;
      const padT = 12;
      const padB = 12;
      const innerW = w - padX * 2;
      const p = state.precision;
      const precLabel = p.toUpperCase();

      const legendItems = [
        { label: 'GPU ' + precLabel + ' (TF/s)', color: pal.cardinal },
        { label: 'TPU ' + precLabel + ' (TF/s)', color: pal.teal },
        { label: 'HBM BW (TB/s)', color: pal.blue }
      ];
      const legendH = drawLegendRow(ctx, legendItems, padX, padT, innerW, pal, { itemGap: 14 });
      const topY = padT + legendH + 8;
      const availH = Math.max(160, h - topY - padB);
      const rowH = availH / hwList.length;

      let maxFlops = 1;
      let maxBw = 1;
      hwList.forEach(function (hw) {
        const pf = hw.peakTflops[p] || 0;
        if (pf > maxFlops) maxFlops = pf;
        if (hw.hbmTBps > maxBw) maxBw = hw.hbmTBps;
      });

      const showRatioCol = w >= 470;
      const nameW = w < 420 ? 74 : 84;
      const ratioW = showRatioCol ? 82 : 0;
      const barAreaX = padX + nameW;
      const barAreaW = Math.max(96, innerW - nameW - ratioW - (showRatioCol ? 10 : 0));
      const barMaxW = Math.max(48, barAreaW - 96);

      // Subtle column header for balance ratio
      if (showRatioCol) {
        drawClampedText(ctx, 'I* (F/B)', w - padX, topY - 4, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right',
          baseline: 'bottom',
          minX: barAreaX,
          maxX: w - padX
        });
      }

      hwList.forEach(function (hw, idx) {
        const y0 = topY + idx * rowH;
        const midY = y0 + rowH * 0.5;
        const subBarH = U.clamp((rowH - 12) * 0.44, 15, 19);
        const topBarY = midY - subBarH - 2;
        const botBarY = midY + 2;

        if (idx > 0) {
          U.drawDivider(ctx, padX, y0, w - padX, y0, pal);
        }

        // Accelerator short name
        drawClampedText(ctx, hw.shortName, padX, midY, {
          font: U.FONT_SANS_BOLD,
          color: pal.inkStrong,
          align: 'left',
          minX: padX,
          maxX: barAreaX - 6
        });

        // Compute bar
        const pf = hw.peakTflops[p] || 0;
        const compFrac = U.clamp(pf / maxFlops, 0, 1);
        const compW = Math.max(3, compFrac * barMaxW);
        const compCol = hw.archClass === 'tpu' ? pal.teal : pal.cardinal;

        ctx.fillStyle = U.withAlpha(pal.border, 0.45);
        ctx.fillRect(barAreaX, topBarY, barMaxW, subBarH);
        ctx.fillStyle = compCol;
        ctx.fillRect(barAreaX, topBarY, compW, subBarH);

        const pfStr = U.fmt(pf, pf < 20 ? 1 : 0) + ' TF/s';
        drawClampedText(ctx, pfStr, barAreaX + compW + 7, topBarY + subBarH * 0.5, {
          font: U.FONT_MONO,
          color: pal.inkStrong,
          align: 'left',
          minX: barAreaX + 4,
          maxX: barAreaX + barAreaW
        });

        // HBM bandwidth bar
        const bwFrac = U.clamp(hw.hbmTBps / maxBw, 0, 1);
        const bwW = Math.max(3, bwFrac * barMaxW);
        ctx.fillStyle = U.withAlpha(pal.border, 0.45);
        ctx.fillRect(barAreaX, botBarY, barMaxW, subBarH);
        ctx.fillStyle = pal.blue;
        ctx.fillRect(barAreaX, botBarY, bwW, subBarH);

        const bwStr = U.fmt(hw.hbmTBps, 2) + ' TB/s';
        drawClampedText(ctx, bwStr, barAreaX + bwW + 7, botBarY + subBarH * 0.5, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'left',
          minX: barAreaX + 4,
          maxX: barAreaX + barAreaW
        });

        // Compute-to-HBM balance ratio
        if (showRatioCol) {
          const ratio = pf / Math.max(1e-6, hw.hbmTBps);
          drawClampedText(ctx, U.fmt(ratio, ratio < 20 ? 1 : 0), w - padX, midY, {
            font: U.FONT_MONO_BOLD,
            color: compCol,
            align: 'right',
            minX: barAreaX + barAreaW,
            maxX: w - padX
          });
        }
      });
    }

    function draw() {
      updateReadouts();
      const fit = U.resizeCanvas(dom.canvas, 340, { breakpoint: 520, minH: 360 });
      if (!fit) return;
      const ctx = fit.ctx;
      const pal = api.getPalette();
      U.clearCanvas(ctx, fit.w, fit.h, pal.canvasBg);

      if (state.mode === 'die') {
        drawDieMode(ctx, fit.w, fit.h, pal);
      } else {
        drawPerfMode(ctx, fit.w, fit.h, pal);
      }
    }

    draw();
    modePills.setActive(state.mode);

    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* ==========================================================================
   * 3. simt-warp-lab (Slide 04: GPU SIMT Warps, Divergence & Latency Hiding)
   * ========================================================================== */

  U.registerLab('simt-warp-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'activeEff', label: 'Active Eff', value: '--' },
        { id: 'serial', label: 'Serial Factor', value: '--' },
        { id: 'issueUtil', label: 'Issue Util', value: '--' },
        { id: 'warpsReq', label: 'Warps Needed', value: '--' }
      ],
      sliders: [
        {
          id: 'branchProb',
          label: 'Branch divergence',
          min: 0,
          max: 100,
          step: 5,
          value: 25,
          format: function (v) { return v + '%'; }
        },
        {
          id: 'residentWarps',
          label: 'Resident warps',
          min: 1,
          max: 32,
          step: 1,
          value: 8,
          format: function (v) { return String(v); }
        },
        {
          id: 'memLatency',
          label: 'Memory latency (cycles)',
          min: 20,
          max: 400,
          step: 10,
          value: 80,
          format: function (v) { return v + ' cyc'; }
        }
      ]
    });

    const state = {
      branchPct: 25,
      residentWarps: 8,
      memLatency: 80
    };

    function bindSlider(id, key) {
      const s = dom.sliders[id];
      s.input.addEventListener('input', function () {
        const val = Number(s.input.value);
        state[key] = val;
        s.valEl.textContent = s.spec.format(val);
        draw();
      });
    }
    bindSlider('branchProb', 'branchPct');
    bindSlider('residentWarps', 'residentWarps');
    bindSlider('memLatency', 'memLatency');

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 320, { breakpoint: 500, minH: 370 });
      const simCycles = fit && fit.w < 480 ? 48 : 72;
      const res = M.simulateWarpExecution({
        branchProb: state.branchPct / 100,
        residentWarps: state.residentWarps,
        memLatencyCycles: state.memLatency,
        numCycles: simCycles
      });

      const steadyActiveEff = res.littlesLawUtilization * res.simdLaneEfficiency;
      dom.readouts.activeEff.val.textContent = U.fmt(steadyActiveEff * 100, 1) + '%';
      dom.readouts.serial.val.textContent = res.serializationFactor + 'x';
      dom.readouts.issueUtil.val.textContent = U.fmt(res.littlesLawUtilization * 100, 1) + '%';
      dom.readouts.warpsReq.val.textContent = String(res.warpsNeededToHideLatency);

      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 14;
      const innerW = w - padX * 2;

      // ---------- TOP ZONE: 32-Lane SIMT Warp Bitmask & Serialization ----------
      const topY = 12;
      const splitY = Math.round(h * 0.41);

      const statusText = res.divergent
        ? (w >= 560
            ? 'Path A: ' + res.activeLanesA + ' | Path B: ' + res.activeLanesB + ' (2x)'
            : 'A:' + res.activeLanesA + ' B:' + res.activeLanesB + ' (2x)')
        : (res.activeLanesA === 32 ? 'Uniform Path A (1x)' : 'Uniform Path B (1x)');
      const statusW = drawClampedText(ctx, statusText, w - padX, topY + 8, {
        font: U.FONT_MONO,
        color: res.divergent ? pal.cardinal : pal.teal,
        align: 'right',
        minX: padX + 110,
        maxX: w - padX
      });
      const leftHeadMaxW = Math.max(80, innerW - statusW - 10);
      const warpTitle = w >= 540 ? '32-Thread Warp Bitmask' : 'Warp Bitmask';
      drawClampedText(ctx, truncateText(ctx, warpTitle, leftHeadMaxW, U.FONT_SANS_BOLD), padX, topY + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: padX + leftHeadMaxW
      });

      // 32 lane cells
      const lanesY = topY + 26;
      const laneH = U.clamp((splitY - lanesY) * 0.38, 18, 28);
      const laneGap = w < 480 ? 1 : 2;
      const cellW = (innerW - laneGap * 31) / 32;

      for (let i = 0; i < 32; i++) {
        const lx = padX + i * (cellW + laneGap);
        const isA = res.laneMaskA[i] === 1;
        const fillCol = isA ? pal.teal : pal.amber;
        ctx.fillStyle = fillCol;
        ctx.fillRect(lx, lanesY, Math.max(2, cellW), laneH);
      }

      // Lane index markers (0, 8, 16, 24, 31)
      const tickIndices = [0, 8, 16, 24, 31];
      const tickY = lanesY + laneH + 11;
      for (let ti = 0; ti < tickIndices.length; ti++) {
        const idx = tickIndices[ti];
        const lx = padX + idx * (cellW + laneGap) + cellW * 0.5;
        drawClampedText(ctx, 'L' + idx, lx, tickY, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: idx === 0 ? 'left' : (idx === 31 ? 'right' : 'center'),
          minX: padX,
          maxX: w - padX
        });
      }

      // Serialization execution pass strip(s)
      const passTopY = tickY + 13;
      const passAvailH = Math.max(18, splitY - passTopY - 8);
      const fracA = res.activeLanesA / 32;
      const fracB = res.activeLanesB / 32;

      if (res.divergent) {
        const barH = U.clamp((passAvailH - 6) * 0.5, 10, 17);
        const passLabelW = w < 460 ? 58 : 74;
        const barX = padX + passLabelW;
        const barW = Math.max(60, innerW - passLabelW);

        // Pass 1: Path A active, Path B masked
        drawClampedText(ctx, 'Pass 1', padX, passTopY + barH * 0.5, {
          font: U.FONT_MONO,
          color: pal.teal,
          align: 'left',
          minX: padX,
          maxX: barX - 4
        });
        ctx.fillStyle = U.withAlpha(pal.surface2, 0.9);
        ctx.fillRect(barX, passTopY, barW, barH);
        ctx.fillStyle = pal.teal;
        ctx.fillRect(barX, passTopY, barW * fracA, barH);
        drawHatchRect(ctx, barX + barW * fracA, passTopY, barW * fracB, barH, U.withAlpha(pal.border, 0.8), 7);
        ctx.strokeStyle = pal.border;
        ctx.strokeRect(barX + 0.5, passTopY + 0.5, barW - 1, barH - 1);

        // Pass 2: Path A masked, Path B active
        const p2Y = passTopY + barH + 5;
        drawClampedText(ctx, 'Pass 2', padX, p2Y + barH * 0.5, {
          font: U.FONT_MONO,
          color: pal.amber,
          align: 'left',
          minX: padX,
          maxX: barX - 4
        });
        ctx.fillStyle = U.withAlpha(pal.surface2, 0.9);
        ctx.fillRect(barX, p2Y, barW, barH);
        drawHatchRect(ctx, barX, p2Y, barW * fracA, barH, U.withAlpha(pal.border, 0.8), 7);
        ctx.fillStyle = pal.amber;
        ctx.fillRect(barX + barW * fracA, p2Y, barW * fracB, barH);
        ctx.strokeStyle = pal.border;
        ctx.strokeRect(barX + 0.5, p2Y + 0.5, barW - 1, barH - 1);
      } else {
        const barH = U.clamp(passAvailH * 0.72, 16, 24);
        const passLabelW = w < 460 ? 58 : 74;
        const barX = padX + passLabelW;
        const barW = Math.max(60, innerW - passLabelW);
        const activeCol = res.activeLanesA === 32 ? pal.teal : pal.amber;
        drawClampedText(ctx, '1 Pass', padX, passTopY + barH * 0.5, {
          font: U.FONT_MONO,
          color: activeCol,
          align: 'left',
          minX: padX,
          maxX: barX - 4
        });
        ctx.fillStyle = activeCol;
        ctx.fillRect(barX, passTopY, barW, barH);
        drawClampedText(ctx, 'All 32 lanes active (zero serialization)', barX + barW * 0.5, passTopY + barH * 0.5, {
          font: U.FONT_SANS_BOLD,
          color: contrastInk(activeCol),
          align: 'center',
          minX: barX + 6,
          maxX: barX + barW - 6
        });
      }

      U.drawDivider(ctx, padX, splitY, w - padX, splitY, pal);

      // ---------- BOTTOM ZONE: SM Warp Scheduler Timeline & Little's Law ----------
      const botY = splitY + 10;
      const legendItems = [
        { label: 'Active', color: pal.teal },
        { label: 'Masked', color: pal.amber },
        { label: 'Mem Load', color: pal.blue },
        { label: 'Stalled', color: U.withAlpha(pal.cardinal, isLight ? 0.42 : 0.48), stroke: pal.cardinal }
      ];

      drawClampedText(ctx, 'SM Scheduler Timeline', padX, botY + 9, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: w - padX
      });

      const legendY = botY + 22;
      const legendH = drawLegendRow(ctx, legendItems, padX, legendY, innerW, pal, { itemGap: 14 });

      const timelineTop = legendY + legendH + 6;
      const lawBarH = 26;
      const timelineBot = h - lawBarH - 12;
      const labelColW = w < 460 ? 52 : 64;
      const gridX = padX + labelColW;
      const gridW = Math.max(80, innerW - labelColW);
      const cycW = gridW / res.numCycles;

      // Reserve top row for combined SM Issue slot, guarantee >= 20px row pitch for 15px labels
      const maxSlotsForHeight = Math.max(2, Math.floor((timelineBot - timelineTop) / 20));
      const maxVisibleWarps = Math.min(res.residentWarps, Math.max(1, Math.min(5, maxSlotsForHeight - 1)));
      const totalRows = 1 + maxVisibleWarps;
      const rowPitch = Math.max(20, (timelineBot - timelineTop) / totalRows);
      const cellH = U.clamp(rowPitch - 5, 10, 16);

      function stateColor(st) {
        if (st === 'active') return pal.teal;
        if (st === 'masked') return pal.amber;
        if (st === 'issue') return pal.blue;
        if (st === 'ready') return U.withAlpha(pal.teal, 0.25);
        return U.withAlpha(pal.cardinal, isLight ? 0.26 : 0.30);
      }

      // Row 0: Combined SM Issue Slot
      const smY = timelineTop + (rowPitch - cellH) * 0.5;
      drawClampedText(ctx, 'SM', padX, smY + cellH * 0.5, {
        font: U.FONT_MONO_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: gridX - 6
      });
      for (let c = 0; c < res.numCycles; c++) {
        const entry = res.smIssueTimeline[c];
        const x = gridX + c * cycW;
        ctx.fillStyle = stateColor(entry.state);
        ctx.fillRect(x, smY, Math.max(1.5, cycW - 0.8), cellH);
      }
      ctx.strokeStyle = pal.border;
      ctx.strokeRect(gridX + 0.5, smY + 0.5, gridW - 1, cellH - 1);

      // Individual Warp Rows W0 .. W(k-1)
      for (let wi = 0; wi < maxVisibleWarps; wi++) {
        const ry = timelineTop + (wi + 1) * rowPitch + (rowPitch - cellH) * 0.5;
        const isLastWithMore = wi === maxVisibleWarps - 1 && res.residentWarps > maxVisibleWarps;
        const rowLabel = isLastWithMore ? '+' + (res.residentWarps - maxVisibleWarps + 1) + 'W' : 'W' + wi;
        drawClampedText(ctx, rowLabel, padX, ry + cellH * 0.5, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'left',
          minX: padX,
          maxX: gridX - 6
        });

        const rowData = res.timeline[wi];
        for (let c = 0; c < res.numCycles; c++) {
          const x = gridX + c * cycW;
          ctx.fillStyle = stateColor(rowData[c]);
          ctx.fillRect(x, ry, Math.max(1.5, cycW - 0.8), cellH);
        }
      }

      // Bottom Little's Law Latency-Hiding Meter
      const meterY = h - lawBarH - 6;
      const meterBarH = 20;
      const meterLabelW = w < 460 ? 86 : 114;
      const meterX = padX + meterLabelW;
      const meterW = Math.max(70, innerW - meterLabelW);
      const covFrac = U.clamp(res.littlesLawUtilization, 0, 1);
      const hidden = res.residentWarps >= res.warpsNeededToHideLatency;
      const covCol = hidden ? pal.teal : (covFrac >= 0.55 ? pal.amber : pal.cardinal);

      drawClampedText(ctx, 'Latency Hide', padX, meterY + meterBarH * 0.5, {
        font: U.FONT_SANS_BOLD,
        color: pal.text,
        align: 'left',
        minX: padX,
        maxX: meterX - 6
      });

      U.drawRect(ctx, meterX, meterY, meterW, meterBarH, {
        r: 2,
        fill: pal.surface,
        stroke: pal.border,
        lineWidth: 1
      });
      ctx.fillStyle = U.withAlpha(covCol, isLight ? 0.24 : 0.32);
      ctx.fillRect(meterX + 1, meterY + 1, Math.max(0, (meterW - 2) * covFrac), meterBarH - 2);
      ctx.fillStyle = covCol;
      ctx.fillRect(meterX + 1, meterY + meterBarH - 4, Math.max(0, (meterW - 2) * covFrac), 3);

      const meterText = 'W = ' + res.residentWarps + ' / ' + res.warpsNeededToHideLatency + ' req (' + Math.round(covFrac * 100) + '%)';
      drawClampedText(ctx, meterText, meterX + meterW * 0.5, meterY + meterBarH * 0.5, {
        font: U.FONT_MONO_BOLD,
        color: pal.inkStrong,
        align: 'center',
        minX: meterX + 6,
        maxX: meterX + meterW - 6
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

  /* ==========================================================================
   * 4. occupancy-lab (Slide 05: SM Occupancy & Resource Limits)
   * ========================================================================== */

  U.registerLab('occupancy-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'occ', label: 'Occupancy', value: '--' },
        { id: 'warps', label: 'Active Warps', value: '--' },
        { id: 'blocks', label: 'Active Blocks', value: '--' },
        { id: 'limiter', label: 'Limiter', value: '--' }
      ],
      sliders: [
        {
          id: 'threads',
          label: 'Threads / block',
          min: 32,
          max: 1024,
          step: 32,
          value: 256,
          format: function (v) { return String(v); }
        },
        {
          id: 'regs',
          label: 'Registers / thread',
          min: 16,
          max: 256,
          step: 8,
          value: 64,
          format: function (v) { return String(v); }
        },
        {
          id: 'smem',
          label: 'Shared mem / block (KB)',
          min: 0,
          max: 164,
          step: 4,
          value: 32,
          format: function (v) { return v + ' KB'; }
        }
      ]
    });

    const state = {
      profile: 'h100',
      threadsPerBlock: 256,
      regsPerThread: 64,
      smemKB: 32
    };

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'h100', label: 'H100 SM (228 KB)' },
        { id: 'a100', label: 'A100 SM (164 KB)' }
      ],
      state.profile,
      function (id) {
        state.profile = id;
        draw();
      }
    );

    function bindSlider(id, key) {
      const s = dom.sliders[id];
      s.input.addEventListener('input', function () {
        const val = Number(s.input.value);
        state[key] = val;
        s.valEl.textContent = s.spec.format(val);
        draw();
      });
    }
    bindSlider('threads', 'threadsPerBlock');
    bindSlider('regs', 'regsPerThread');
    bindSlider('smem', 'smemKB');

    function draw() {
      const res = M.computeOccupancy({
        smProfile: state.profile,
        threadsPerBlock: state.threadsPerBlock,
        regsPerThread: state.regsPerThread,
        smemKB: state.smemKB
      });

      dom.readouts.occ.val.textContent = U.fmt(res.occupancyPct, 1) + '%';
      dom.readouts.warps.val.textContent = res.activeWarps + ' / ' + res.maxWarps;
      dom.readouts.blocks.val.textContent = String(res.activeBlocks);
      dom.readouts.limiter.val.textContent = res.limiter;

      const fit = U.resizeCanvas(dom.canvas, 330, { breakpoint: 500, minH: 380 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 14;
      const innerW = w - padX * 2;
      const hwSpec = M.HARDWARE_SPECS[state.profile] || M.HARDWARE_SPECS.h100;
      const smProf = hwSpec.smProfile;

      // ---------- TOP ZONE: 4 Resource Ceilings ----------
      const topY = 12;
      const splitY = Math.round(h * 0.54);

      drawClampedText(ctx, 'SM Resource Ceilings (Effective Warp Cap)', padX, topY + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: w - padX
      });

      const gauges = [
        {
          key: 'Threads',
          label: 'Threads',
          blocks: res.blocksByThreads,
          detail: res.blocksByThreads + ' blk'
        },
        {
          key: 'Registers',
          label: 'Registers',
          blocks: res.blocksByRegs,
          detail: res.blocksByRegs + ' blk'
        },
        {
          key: 'Shared Mem',
          label: 'Shared Mem',
          blocks: res.blocksBySmem,
          detail: state.smemKB > 0 ? res.blocksBySmem + ' blk' : 'No limit'
        },
        {
          key: 'Block Limit',
          label: 'Block Slots',
          blocks: res.blocksByMax,
          detail: smProf.maxBlocks + ' max'
        }
      ];

      const gTop = topY + 28;
      const gAvail = Math.max(100, splitY - gTop - 10);
      const gRowH = gAvail / gauges.length;
      const barH = U.clamp(gRowH - 10, 14, 24);
      const labelW = w < 460 ? 96 : 112;
      const rightColW = w < 460 ? 84 : 118;
      const barX = padX + labelW;
      const barW = Math.max(70, innerW - labelW - rightColW - 8);

      gauges.forEach(function (g, idx) {
        const cy = gTop + idx * gRowH + gRowH * 0.5;
        const by = cy - barH * 0.5;
        const isLim = res.limiter === g.key;
        const capWarps = Math.min(res.maxWarps, g.blocks * res.warpsPerBlock);
        const frac = U.clamp(capWarps / res.maxWarps, 0, 1);

        drawClampedText(ctx, g.label, padX, cy, {
          font: isLim ? U.FONT_SANS_BOLD : U.FONT_SANS,
          color: isLim ? pal.cardinal : pal.text,
          align: 'left',
          minX: padX,
          maxX: barX - 6
        });

        // Track
        U.drawRect(ctx, barX, by, barW, barH, {
          r: 2,
          fill: pal.surface,
          stroke: isLim ? pal.cardinal : pal.border,
          lineWidth: isLim ? 1.5 : 1
        });

        // Filled capacity bar
        const fillW = Math.max(0, (barW - 2) * frac);
        const fillCol = isLim ? pal.cardinal : pal.teal;
        if (fillW > 0.5) {
          ctx.fillStyle = U.withAlpha(fillCol, isLim ? (isLight ? 0.85 : 0.90) : (isLight ? 0.34 : 0.38));
          ctx.fillRect(barX + 1, by + 1, fillW, barH - 2);
        }

        // Inline LIMITER / warp cap text inside bar if wide enough
        const tagText = isLim ? 'LIMITER' : (capWarps + 'w');
        ctx.save();
        ctx.font = U.FONT_MONO_BOLD;
        const tagW = ctx.measureText(tagText).width;
        if (fillW >= tagW + 12) {
          ctx.fillStyle = isLim ? contrastInk(pal.cardinal) : pal.inkStrong;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(tagText, barX + 8, cy + 0.5);
        }
        ctx.restore();

        // Right-aligned block / warp count
        const rightStr = g.detail + ' (' + capWarps + 'w)';
        drawClampedText(ctx, w < 460 ? g.detail : rightStr, w - padX, cy, {
          font: isLim ? U.FONT_MONO_BOLD : U.FONT_MONO,
          color: isLim ? pal.cardinal : pal.textMuted,
          align: 'right',
          minX: barX + barW + 4,
          maxX: w - padX
        });
      });

      // Vertical dashed line cutting across all 4 bars at actual activeWarps
      const activeX = barX + barW * U.clamp(res.activeWarps / res.maxWarps, 0, 1);
      U.drawDashed(ctx, activeX, gTop - 2, activeX, splitY - 6, pal.cardinal, [4, 4], 1.5);

      U.drawDivider(ctx, padX, splitY, w - padX, splitY, pal);

      // ---------- BOTTOM ZONE: 64 SM Warp Slot Grid (4 sub-partitions x 16) ----------
      const botY = splitY + 10;
      const subRight = w >= 460
        ? res.activeBlocks + ' blk x ' + res.warpsPerBlock + ' w/blk'
        : res.activeBlocks + 'x' + res.warpsPerBlock + 'w';
      const subRightW = drawClampedText(ctx, subRight, w - padX, botY + 8, {
        font: U.FONT_MONO,
        color: pal.textMuted,
        align: 'right',
        minX: padX + 130,
        maxX: w - padX
      });
      const slotLeftMaxW = Math.max(90, innerW - subRightW - 10);
      const slotTitle = w >= 460
        ? 'SM Warp Slots (' + res.activeWarps + ' / ' + res.maxWarps + ' active)'
        : 'Warp Slots (' + res.activeWarps + '/' + res.maxWarps + ')';
      drawClampedText(ctx, truncateText(ctx, slotTitle, slotLeftMaxW, U.FONT_SANS_BOLD), padX, botY + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: padX + slotLeftMaxW
      });

      const cols = 16;
      const rows = 4;
      const spLabelW = 42;
      const gridX = padX + spLabelW;
      const gridY = botY + 26;
      const gridW = innerW - spLabelW;
      const gridH = Math.max(58, h - gridY - 12);
      const gapX = w < 460 ? 3 : 4;
      const gapY = 4;
      const slotW = (gridW - gapX * (cols - 1)) / cols;
      const slotH = (gridH - gapY * (rows - 1)) / rows;

      for (let r = 0; r < rows; r++) {
        const sy = gridY + r * (slotH + gapY);
        drawClampedText(ctx, 'SP' + r, padX, sy + slotH * 0.5, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'left',
          minX: padX,
          maxX: gridX - 6
        });

        for (let c = 0; c < cols; c++) {
          const warpIdx = r * cols + c;
          const sx = gridX + c * (slotW + gapX);
          const isActive = warpIdx < res.activeWarps;

          if (isActive) {
            const blockIdx = Math.floor(warpIdx / Math.max(1, res.warpsPerBlock));
            const bCol = (blockIdx % 2 === 0) ? pal.teal : pal.blue;
            U.drawRect(ctx, sx, sy, slotW, slotH, {
              r: 1,
              fill: U.withAlpha(bCol, isLight ? 0.80 : 0.84),
              stroke: bCol,
              lineWidth: 1
            });
          } else {
            U.drawRect(ctx, sx, sy, slotW, slotH, {
              r: 1,
              fill: pal.surface,
              stroke: pal.border,
              lineWidth: 1
            });
          }
        }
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

  /* ==========================================================================
   * 5. systolic-mxu-lab (Slide 06: Cycle-Accurate TPU Systolic Array MXU)
   * ========================================================================== */

  U.registerLab('systolic-mxu-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'cycle', label: 'Cycle', value: '--' },
        { id: 'activePes', label: 'Active PEs', value: '--' },
        { id: 'util', label: 'Avg Util', value: '--' },
        { id: 'intensity', label: 'Intensity', value: '--' }
      ],
      sliders: [
        {
          id: 'cycle',
          label: 'Cycle',
          min: 0,
          max: 10,
          step: 1,
          value: 3,
          format: function (v) { return String(v); }
        }
      ]
    });

    const state = {
      dataflow: 'weight-stationary',
      N: 4,
      cycle: 3,
      playing: true,
      accumSec: 0,
      stopLoop: null,
      sim: null
    };

    function recomputeSim(resetCycle) {
      state.sim = M.simulateSystolicMatmul(state.N, state.N, state.dataflow);
      const maxCyc = state.sim.totalCycles - 1;
      dom.sliders.cycle.input.max = String(maxCyc);
      if (resetCycle) {
        state.cycle = 0;
        state.accumSec = 0;
      } else {
        state.cycle = U.clamp(state.cycle, 0, maxCyc);
      }
      dom.sliders.cycle.input.value = String(state.cycle);
      dom.sliders.cycle.valEl.textContent = state.cycle + ' / ' + maxCyc;
    }

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'weight-stationary', label: 'Weight-Stationary' },
        { id: 'output-stationary', label: 'Output-Stationary' }
      ],
      state.dataflow,
      function (id) {
        state.dataflow = id;
        recomputeSim(false);
        draw();
      }
    );

    U.createPillGroup(
      dom.toolbar,
      [
        { id: '4', label: '4\u00D74' },
        { id: '6', label: '6\u00D76' }
      ],
      String(state.N),
      function (id) {
        state.N = Number(id);
        recomputeSim(true);
        state.cycle = Math.min(3, state.sim.totalCycles - 1);
        dom.sliders.cycle.input.value = String(state.cycle);
        dom.sliders.cycle.valEl.textContent = state.cycle + ' / ' + (state.sim.totalCycles - 1);
        draw();
      }
    );

    const btnGroup = document.createElement('div');
    btnGroup.className = 'lab-pill-group';
    dom.toolbar.appendChild(btnGroup);

    const playBtn = createActionButton(btnGroup, 'Pause', function () {
      setPlaying(!state.playing);
    });
    createActionButton(btnGroup, 'Reset', function () {
      state.cycle = 0;
      state.accumSec = 0;
      dom.sliders.cycle.input.value = '0';
      dom.sliders.cycle.valEl.textContent = '0 / ' + (state.sim.totalCycles - 1);
      draw();
    });

    function setPlaying(next) {
      state.playing = Boolean(next);
      playBtn.textContent = state.playing ? 'Pause' : 'Play';
      playBtn.classList.toggle('is-active', state.playing);
      if (state.playing) {
        startAnim();
      } else {
        stopAnim();
      }
    }

    dom.sliders.cycle.input.addEventListener('input', function () {
      const val = Number(dom.sliders.cycle.input.value);
      state.cycle = U.clamp(val, 0, state.sim.totalCycles - 1);
      dom.sliders.cycle.valEl.textContent = state.cycle + ' / ' + (state.sim.totalCycles - 1);
      if (state.playing) setPlaying(false);
      draw();
    });

    function draw() {
      if (!state.sim) recomputeSim(false);
      const sim = state.sim;
      const N = sim.N;
      const maxCyc = sim.totalCycles - 1;
      const cyc = U.clamp(state.cycle, 0, maxCyc);
      const snap = sim.snapshots[cyc];

      dom.readouts.cycle.val.textContent = cyc + ' / ' + maxCyc;
      dom.readouts.activePes.val.textContent = snap.activeCount + ' / ' + (N * N);
      dom.readouts.util.val.textContent = U.fmt(sim.simulatedUtilization * 100, 1) + '%';
      dom.readouts.intensity.val.textContent = U.fmt(sim.arithmeticIntensity, 1) + ' FLOP/B';

      const fit = U.resizeCanvas(dom.canvas, 330, { breakpoint: 520, minH: 370 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';
      const isWS = state.dataflow === 'weight-stationary';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 14;
      const padT = 12;
      const padB = 12;

      // Top title and compact dataflow legend
      const modeTitle = isWS
        ? 'Weight-Stationary: B fixed, A -> east, pSum v south'
        : 'Output-Stationary: C acc fixed, A -> east, B v south';
      drawClampedText(ctx, truncateText(ctx, modeTitle, w - padX * 2, U.FONT_SANS_BOLD), padX, padT + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: w - padX
      });

      const showOutputPanel = w >= (N === 6 ? 590 : 510);
      const outputPanelW = showOutputPanel ? U.clamp(w * 0.28, N === 6 ? 168 : 144, 206) : 0;
      const leftFeedW = w < 460 ? 44 : 56;
      const topFeedH = 30;
      const botDrainH = 26;

      const matrixAreaX = padX + leftFeedW;
      const matrixAreaY = padT + 26 + topFeedH;
      const matrixAvailW = w - padX * 2 - leftFeedW - (showOutputPanel ? outputPanelW + 18 : 0);
      const matrixAvailH = h - matrixAreaY - botDrainH - padB;

      const peGap = N === 6 ? (w < 500 ? 6 : 8) : (w < 500 ? 8 : 12);
      const maxCellW = (matrixAvailW - peGap * (N - 1)) / N;
      const maxCellH = (matrixAvailH - peGap * (N - 1)) / N;
      const cellS = U.clamp(Math.min(maxCellW, maxCellH), 28, 68);
      const gridSpan = cellS * N + peGap * (N - 1);
      const gx0 = matrixAreaX + Math.max(0, (matrixAvailW - gridSpan) * 0.5);
      const gy0 = matrixAreaY + Math.max(0, (matrixAvailH - gridSpan) * 0.5);

      const activeAccent = isWS ? pal.teal : pal.amber;
      const vertAccent = isWS ? pal.amber : pal.cardinal;

      // Left skewed activation A stream inputs
      drawClampedText(ctx, 'A', gx0 - leftFeedW * 0.52, gy0 - 16, {
        font: U.FONT_MONO_BOLD,
        color: pal.teal,
        align: 'center',
        minX: padX,
        maxX: gx0 - 4
      });

      for (let r = 0; r < N; r++) {
        const cy = gy0 + r * (cellS + peGap) + cellS * 0.5;
        const inp = snap.leftInputs[r];
        const boxW = Math.min(34, leftFeedW - 14);
        const boxH = Math.min(26, cellS - 2);
        const bx = gx0 - leftFeedW + 2;

        if (inp) {
          U.drawRect(ctx, bx, cy - boxH * 0.5, boxW, boxH, {
            r: 2,
            fill: U.withAlpha(pal.teal, isLight ? 0.18 : 0.24),
            stroke: pal.teal,
            lineWidth: 1.25
          });
          drawClampedText(ctx, String(inp.value), bx + boxW * 0.5, cy, {
            font: U.FONT_MONO_BOLD,
            color: pal.inkStrong,
            align: 'center',
            minX: bx,
            maxX: bx + boxW
          });
          U.drawArrow(ctx, bx + boxW + 2, cy, gx0 - 2, cy, pal.teal, 1.8, 6);
        } else {
          U.drawRect(ctx, bx, cy - boxH * 0.5, boxW, boxH, {
            r: 2,
            fill: pal.surface,
            stroke: pal.border,
            lineWidth: 1
          });
          drawClampedText(ctx, '-', bx + boxW * 0.5, cy, {
            font: U.FONT_MONO,
            color: pal.textMuted,
            align: 'center',
            minX: bx,
            maxX: bx + boxW
          });
        }
      }

      // Top stream inputs (0 partial sums in WS, weights B in OS)
      for (let c = 0; c < N; c++) {
        const cx = gx0 + c * (cellS + peGap) + cellS * 0.5;
        const topY = gy0 - topFeedH + 2;
        if (isWS) {
          drawClampedText(ctx, '0', cx, topY + 6, {
            font: U.FONT_MONO,
            color: pal.textMuted,
            align: 'center',
            minX: gx0,
            maxX: gx0 + gridSpan
          });
          U.drawArrow(ctx, cx, topY + 15, cx, gy0 - 2, U.withAlpha(pal.amber, 0.7), 1.4, 5);
        } else {
          const tInp = snap.topInputs[c];
          if (tInp) {
            drawClampedText(ctx, String(tInp.value), cx, topY + 6, {
              font: U.FONT_MONO_BOLD,
              color: pal.cardinal,
              align: 'center',
              minX: gx0,
              maxX: gx0 + gridSpan
            });
            U.drawArrow(ctx, cx, topY + 15, cx, gy0 - 2, pal.cardinal, 1.8, 6);
          } else {
            drawClampedText(ctx, '-', cx, topY + 8, {
              font: U.FONT_MONO,
              color: pal.textMuted,
              align: 'center',
              minX: gx0,
              maxX: gx0 + gridSpan
            });
          }
        }
      }

      // Inter-PE wires + PE cells
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const pe = snap.pes[r][c];
          const px = gx0 + c * (cellS + peGap);
          const py = gy0 + r * (cellS + peGap);
          const cx = px + cellS * 0.5;
          const cy = py + cellS * 0.5;

          // East wire to next PE
          if (c < N - 1) {
            U.drawArrow(
              ctx,
              px + cellS + 1,
              cy,
              px + cellS + peGap - 1,
              cy,
              pe.active ? pal.teal : U.withAlpha(pal.border, 0.75),
              pe.active ? 1.8 : 1,
              Math.min(5, peGap * 0.65)
            );
          }
          // South wire to next PE
          if (r < N - 1) {
            U.drawArrow(
              ctx,
              cx,
              py + cellS + 1,
              cx,
              py + cellS + peGap - 1,
              pe.active ? vertAccent : U.withAlpha(pal.border, 0.75),
              pe.active ? 1.8 : 1,
              Math.min(5, peGap * 0.65)
            );
          }

          // PE frame
          U.drawRect(ctx, px, py, cellS, cellS, {
            r: 2,
            fill: pe.active ? U.withAlpha(activeAccent, isLight ? 0.18 : 0.24) : pal.surface,
            stroke: pe.active ? activeAccent : pal.border,
            lineWidth: pe.active ? 2 : 1
          });

          // Crisp >= 15px PE internal value(s), responsive to cell size
          const twoLines = cellS >= 46;
          if (isWS) {
            if (twoLines) {
              drawClampedText(ctx, 'w' + pe.bVal, cx, py + cellS * 0.30, {
                font: U.FONT_MONO,
                color: pe.active ? pal.inkStrong : pal.textMuted,
                align: 'center',
                minX: px + 2,
                maxX: px + cellS - 2
              });
              if (pe.active && pe.partialSum !== null) {
                drawClampedText(ctx, '=' + pe.partialSum, cx, py + cellS * 0.72, {
                  font: U.FONT_MONO_BOLD,
                  color: pal.amber,
                  align: 'center',
                  minX: px + 2,
                  maxX: px + cellS - 2
                });
              }
            } else {
              const singleStr = pe.active && pe.partialSum !== null ? String(pe.partialSum) : String(pe.bVal);
              drawClampedText(ctx, singleStr, cx, cy, {
                font: pe.active ? U.FONT_MONO_BOLD : U.FONT_MONO,
                color: pe.active ? pal.inkStrong : pal.textMuted,
                align: 'center',
                minX: px + 1,
                maxX: px + cellS - 1
              });
            }
          } else {
            // Output-stationary: stationary accumulator in PE
            if (twoLines) {
              drawClampedText(ctx, String(pe.stationaryVal), cx, py + cellS * 0.34, {
                font: pe.active ? U.FONT_MONO_BOLD : U.FONT_MONO,
                color: pe.stationaryVal > 0 ? pal.inkStrong : pal.textMuted,
                align: 'center',
                minX: px + 2,
                maxX: px + cellS - 2
              });
              if (pe.active && pe.aVal !== null && pe.bVal !== null) {
                drawClampedText(ctx, pe.aVal + 'x' + pe.bVal, cx, py + cellS * 0.74, {
                  font: U.FONT_MONO,
                  color: pal.teal,
                  align: 'center',
                  minX: px + 2,
                  maxX: px + cellS - 2
                });
              }
            } else {
              drawClampedText(ctx, String(pe.stationaryVal), cx, cy, {
                font: pe.active ? U.FONT_MONO_BOLD : U.FONT_MONO,
                color: pe.stationaryVal > 0 ? pal.inkStrong : pal.textMuted,
                align: 'center',
                minX: px + 1,
                maxX: px + cellS - 1
              });
            }
          }
        }
      }

      // Bottom draining output indicators (WS drains bottom row)
      const drainY = gy0 + gridSpan + 12;
      for (let c = 0; c < N; c++) {
        const cx = gx0 + c * (cellS + peGap) + cellS * 0.5;
        const botPe = snap.pes[N - 1][c];
        if (isWS && botPe.active && botPe.partialSum !== null) {
          U.drawArrow(ctx, cx, gy0 + gridSpan + 1, cx, drainY + 2, pal.amber, 1.8, 5);
          drawClampedText(ctx, String(botPe.partialSum), cx, Math.min(h - 10, drainY + 11), {
            font: U.FONT_MONO_BOLD,
            color: pal.amber,
            align: 'center',
            minX: gx0,
            maxX: gx0 + gridSpan
          });
        }
      }

      // Right Output Matrix C = A * B Panel (desktop)
      if (showOutputPanel) {
        const panelX = w - padX - outputPanelW;
        U.drawDivider(ctx, panelX - 10, padT + 26, panelX - 10, h - padB, pal);

        drawClampedText(ctx, 'Output C = A*B', panelX + outputPanelW * 0.5, padT + 38, {
          font: U.FONT_SANS_BOLD,
          color: pal.inkStrong,
          align: 'center',
          minX: panelX,
          maxX: w - padX
        });

        const outGap = N === 6 ? 3 : 4;
        const outAvailW = outputPanelW - 4;
        const outAvailH = Math.max(80, h - (padT + 64) - 34);
        const maxOutCell = Math.min((outAvailW - outGap * (N - 1)) / N, (outAvailH - outGap * (N - 1)) / N);
        const outS = U.clamp(maxOutCell, 18, 42);
        const outSpan = outS * N + outGap * (N - 1);
        const ox0 = panelX + (outputPanelW - outSpan) * 0.5;
        const oy0 = padT + 58 + Math.max(0, (outAvailH - outSpan) * 0.45);

        let doneCount = 0;
        for (let i = 0; i < N; i++) {
          for (let j = 0; j < N; j++) {
            const val = snap.completedOutputs[i][j];
            const ox = ox0 + j * (outS + outGap);
            const oy = oy0 + i * (outS + outGap);
            const done = val !== null;
            if (done) doneCount += 1;

            U.drawRect(ctx, ox, oy, outS, outS, {
              r: 1,
              fill: done ? U.withAlpha(pal.amber, isLight ? 0.18 : 0.24) : pal.surface,
              stroke: done ? pal.amber : pal.border,
              lineWidth: done ? 1.4 : 1
            });

            drawClampedText(ctx, done ? String(val) : '.', ox + outS * 0.5, oy + outS * 0.5, {
              font: done ? U.FONT_MONO_BOLD : U.FONT_MONO,
              color: done ? pal.inkStrong : pal.textMuted,
              align: 'center',
              minX: ox,
              maxX: ox + outS
            });
          }
        }

        const progStr = doneCount === N * N ? 'Exact (err 0)' : doneCount + ' / ' + (N * N) + ' done';
        drawClampedText(ctx, progStr, panelX + outputPanelW * 0.5, h - padB - 10, {
          font: U.FONT_MONO,
          color: doneCount === N * N ? pal.teal : pal.textMuted,
          align: 'center',
          minX: panelX,
          maxX: w - padX
        });
      }
    }

    function tick(dt) {
      if (!state.playing || !state.sim) return;
      state.accumSec += dt;
      const stepPeriod = state.cycle === state.sim.totalCycles - 1 ? 1.5 : 0.85;
      if (state.accumSec >= stepPeriod) {
        state.accumSec = 0;
        state.cycle = (state.cycle + 1) % state.sim.totalCycles;
        dom.sliders.cycle.input.value = String(state.cycle);
        dom.sliders.cycle.valEl.textContent = state.cycle + ' / ' + (state.sim.totalCycles - 1);
        draw();
      }
    }

    function startAnim() {
      if (state.stopLoop) return;
      state.stopLoop = api.registerAnimationLoop(tick);
    }

    function stopAnim() {
      if (state.stopLoop) {
        state.stopLoop();
        state.stopLoop = null;
      }
    }

    recomputeSim(false);
    playBtn.classList.add('is-active');
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: function () {
        if (state.playing) startAnim();
        draw();
      },
      onSlideLeave: function () {
        stopAnim();
      }
    };
  });

  /* ==========================================================================
   * 6. arch-compare-lab (Slide 07: GPU Tensor Cores vs. TPU MXU)
   * ========================================================================== */

  U.registerLab('arch-compare-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'gpuUtil', label: 'GPU Util', value: '--' },
        { id: 'tpuUtil', label: 'TPU Util', value: '--' },
        { id: 'gpuTf', label: 'GPU TFLOP/s', value: '--' },
        { id: 'tpuTf', label: 'TPU TFLOP/s', value: '--' }
      ],
      sliders: [
        {
          id: 'M',
          label: 'Batch / Rows M',
          min: 16,
          max: 512,
          step: 16,
          value: 160,
          format: function (v) { return String(v); }
        },
        {
          id: 'NK',
          label: 'Dim N = K',
          min: 32,
          max: 512,
          step: 32,
          value: 160,
          format: function (v) { return String(v); }
        },
        {
          id: 'irreg',
          label: 'Irregularity',
          min: 0,
          max: 100,
          step: 5,
          value: 15,
          format: function (v) { return v + '%'; }
        }
      ]
    });

    const state = {
      M: 160,
      NK: 160,
      irregPct: 15
    };

    function bindSlider(id, key) {
      const s = dom.sliders[id];
      s.input.addEventListener('input', function () {
        const val = Number(s.input.value);
        state[key] = val;
        s.valEl.textContent = s.spec.format(val);
        draw();
      });
    }
    bindSlider('M', 'M');
    bindSlider('NK', 'NK');
    bindSlider('irreg', 'irregPct');

    function drawTilePanel(ctx, box, pal, opts) {
      const isLight = pal.theme === 'light';
      const accent = opts.accent;
      const tileM = opts.tileM;
      const tileN = opts.tileN;
      const paddedM = Math.ceil(state.M / tileM) * tileM;
      const paddedN = Math.ceil(state.NK / tileN) * tileN;
      const maxDim = Math.max(paddedM, paddedN, tileM, tileN);

      drawClampedText(ctx, opts.title, box.x, box.y + 8, {
        font: U.FONT_SANS_BOLD,
        color: accent,
        align: 'left',
        minX: box.x,
        maxX: box.x + box.w
      });

      drawClampedText(ctx, opts.subtitle, box.x, box.y + 26, {
        font: U.FONT_MONO,
        color: pal.textMuted,
        align: 'left',
        minX: box.x,
        maxX: box.x + box.w
      });

      const footH = 22;
      const gridTop = box.y + 42;
      const availW = box.w - 8;
      const availH = Math.max(76, box.y + box.h - gridTop - footH - 6);
      const scale = Math.min(availW / maxDim, availH / maxDim);
      const drawPadW = paddedN * scale;
      const drawPadH = paddedM * scale;
      const drawActW = state.NK * scale;
      const drawActH = state.M * scale;
      const gx = box.x + (box.w - drawPadW) * 0.5;
      const gy = gridTop + (availH - drawPadH) * 0.5;

      // Full padded allocation area (wasted padding shown with hatch)
      U.drawRect(ctx, gx, gy, drawPadW, drawPadH, {
        r: 1,
        fill: pal.surface,
        stroke: pal.border,
        lineWidth: 1
      });
      drawHatchRect(ctx, gx, gy, drawPadW, drawPadH, U.withAlpha(pal.cardinal, isLight ? 0.22 : 0.28), 8);

      // Useful active matrix area M x N
      ctx.fillStyle = U.withAlpha(accent, isLight ? 0.26 : 0.34);
      ctx.fillRect(gx, gy, drawActW, drawActH);

      // Hardware tile grid lines (64x64 wave for GPU, 128x128 MXU for TPU)
      ctx.save();
      ctx.strokeStyle = U.withAlpha(pal.axis, 0.55);
      ctx.lineWidth = 1;
      for (let x = tileN; x < paddedN; x += tileN) {
        const px = gx + x * scale;
        ctx.beginPath();
        ctx.moveTo(px, gy);
        ctx.lineTo(px, gy + drawPadH);
        ctx.stroke();
      }
      for (let y = tileM; y < paddedM; y += tileM) {
        const py = gy + y * scale;
        ctx.beginPath();
        ctx.moveTo(gx, py);
        ctx.lineTo(gx + drawPadW, py);
        ctx.stroke();
      }

      // Optional GPU 16x8 fine MMA micro-grid inside active region when readable
      if (opts.subTileM && opts.subTileN && opts.subTileN * scale >= 4 && opts.subTileM * scale >= 4) {
        ctx.strokeStyle = U.withAlpha(accent, 0.25);
        ctx.lineWidth = 0.75;
        for (let x = opts.subTileN; x < state.NK; x += opts.subTileN) {
          const px = gx + x * scale;
          ctx.beginPath();
          ctx.moveTo(px, gy);
          ctx.lineTo(px, gy + drawActH);
          ctx.stroke();
        }
        for (let y = opts.subTileM; y < state.M; y += opts.subTileM) {
          const py = gy + y * scale;
          ctx.beginPath();
          ctx.moveTo(gx, py);
          ctx.lineTo(gx + drawActW, py);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Solid active region boundary
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(gx + 0.5, gy + 0.5, Math.max(2, drawActW - 1), Math.max(2, drawActH - 1));

      // Footer metrics
      const wasteStr = 'Pad waste: ' + U.fmt(opts.wastePct, 1) + '%  (' + paddedM + 'x' + paddedN + ')';
      drawClampedText(ctx, truncateText(ctx, wasteStr, box.w, U.FONT_MONO), box.x + box.w * 0.5, box.y + box.h - 10, {
        font: U.FONT_MONO,
        color: opts.wastePct > 35 ? pal.cardinal : pal.textMuted,
        align: 'center',
        minX: box.x,
        maxX: box.x + box.w
      });
    }

    function drawBarsPanel(ctx, box, pal, res) {
      const isLight = pal.theme === 'light';
      drawClampedText(ctx, 'Achieved BF16 Throughput', box.x, box.y + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: box.x,
        maxX: box.x + box.w
      });

      const maxPeak = Math.max(res.gpu.peakTflops, res.tpu.peakTflops);
      const bars = [
        {
          label: 'H100',
          val: res.gpu.achievedTflops,
          peak: res.gpu.peakTflops,
          maxRef: maxPeak,
          valStr: U.fmt(res.gpu.achievedTflops, 0) + ' / ' + U.fmt(res.gpu.peakTflops, 0) + ' TF/s',
          color: pal.cardinal
        },
        {
          label: 'TPU v5p',
          val: res.tpu.achievedTflops,
          peak: res.tpu.peakTflops,
          maxRef: maxPeak,
          valStr: U.fmt(res.tpu.achievedTflops, 0) + ' / ' + U.fmt(res.tpu.peakTflops, 0) + ' TF/s',
          color: pal.teal
        },
        {
          label: 'GPU Eff',
          val: res.gpu.utilizationPct,
          peak: 100,
          maxRef: 100,
          valStr: U.fmt(res.gpu.utilizationPct, 1) + '%',
          color: pal.cardinal
        },
        {
          label: 'TPU Eff',
          val: res.tpu.utilizationPct,
          peak: 100,
          maxRef: 100,
          valStr: U.fmt(res.tpu.utilizationPct, 1) + '%',
          color: pal.teal
        }
      ];

      const topY = box.y + 30;
      const footH = 22;
      const availH = Math.max(100, box.y + box.h - topY - footH - 6);
      const rowH = availH / bars.length;

      bars.forEach(function (b, idx) {
        const y0 = topY + idx * rowH;
        const barH = U.clamp(rowH - 22, 10, 18);
        const barY = y0 + 18;

        drawClampedText(ctx, b.label, box.x, y0 + 8, {
          font: U.FONT_SANS_BOLD,
          color: pal.text,
          align: 'left',
          minX: box.x,
          maxX: box.x + box.w * 0.45
        });

        drawClampedText(ctx, b.valStr, box.x + box.w, y0 + 8, {
          font: U.FONT_MONO,
          color: pal.inkStrong,
          align: 'right',
          minX: box.x + box.w * 0.35,
          maxX: box.x + box.w
        });

        // Background track
        U.drawRect(ctx, box.x, barY, box.w, barH, {
          r: 2,
          fill: pal.surface,
          stroke: pal.border,
          lineWidth: 1
        });

        // Peak reference outline for TFLOP/s bars
        if (b.peak < b.maxRef) {
          const peakW = (b.peak / b.maxRef) * box.w;
          ctx.fillStyle = U.withAlpha(b.color, isLight ? 0.08 : 0.12);
          ctx.fillRect(box.x + 1, barY + 1, Math.max(0, peakW - 2), barH - 2);
          U.drawDashed(ctx, box.x + peakW, barY, box.x + peakW, barY + barH, U.withAlpha(b.color, 0.7), [2, 2], 1.2);
        }

        const fillW = U.clamp(b.val / b.maxRef, 0, 1) * (box.w - 2);
        ctx.fillStyle = b.color;
        ctx.fillRect(box.x + 1, barY + 1, Math.max(2, fillW), barH - 2);
      });

      const irregFoot = 'Irreg keep: GPU ' + Math.round(res.gpu.irregularityFactor * 100) +
        '% | TPU ' + Math.round(res.tpu.irregularityFactor * 100) + '%';
      drawClampedText(ctx, truncateText(ctx, irregFoot, box.w, U.FONT_MONO), box.x + box.w * 0.5, box.y + box.h - 10, {
        font: U.FONT_MONO,
        color: pal.textMuted,
        align: 'center',
        minX: box.x,
        maxX: box.x + box.w
      });
    }

    function draw() {
      const res = M.compareArchEfficiency({
        M: state.M,
        N: state.NK,
        K: state.NK,
        sparsityIrregularity: state.irregPct / 100,
        precision: 'bf16',
        hwGpuKey: 'h100',
        hwTpuKey: 'tpu_v5p'
      });

      dom.readouts.gpuUtil.val.textContent = U.fmt(res.gpu.utilizationPct, 1) + '%';
      dom.readouts.tpuUtil.val.textContent = U.fmt(res.tpu.utilizationPct, 1) + '%';
      dom.readouts.gpuTf.val.textContent = U.fmt(res.gpu.achievedTflops, 0) + ' TF/s';
      dom.readouts.tpuTf.val.textContent = U.fmt(res.tpu.achievedTflops, 0) + ' TF/s';

      const fit = U.resizeCanvas(dom.canvas, 290, { breakpoint: 680, minH: 430 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const pad = 14;
      const innerW = w - pad * 2;
      const innerH = h - pad * 2;

      if (w >= 680) {
        const colGap = 22;
        const colW1 = (innerW - colGap * 2) * 0.33;
        const colW2 = (innerW - colGap * 2) * 0.33;
        const colW3 = innerW - colW1 - colW2 - colGap * 2;

        const b1 = { x: pad, y: pad, w: colW1, h: innerH };
        const b2 = { x: pad + colW1 + colGap, y: pad, w: colW2, h: innerH };
        const b3 = { x: b2.x + colW2 + colGap, y: pad, w: colW3, h: innerH };

        drawTilePanel(ctx, b1, pal, {
          title: 'GPU Tensor Core (H100)',
          subtitle: '16x8 MMA / 64x64 wave',
          accent: pal.cardinal,
          tileM: res.gpu.waveTile.m,
          tileN: res.gpu.waveTile.n,
          subTileM: res.gpu.tileDims.m,
          subTileN: res.gpu.tileDims.n,
          wastePct: res.gpu.paddingWastePct
        });

        U.drawDivider(ctx, b1.x + b1.w + colGap * 0.5, pad, b1.x + b1.w + colGap * 0.5, h - pad, pal);

        drawTilePanel(ctx, b2, pal, {
          title: 'TPU Systolic MXU (v5p)',
          subtitle: '128x128 static array',
          accent: pal.teal,
          tileM: res.tpu.tileDims.m,
          tileN: res.tpu.tileDims.n,
          wastePct: res.tpu.paddingWastePct
        });

        U.drawDivider(ctx, b2.x + b2.w + colGap * 0.5, pad, b2.x + b2.w + colGap * 0.5, h - pad, pal);

        drawBarsPanel(ctx, b3, pal, res);
      } else {
        // Stacked responsive layout for narrow screens
        const topH = Math.round(innerH * 0.50);
        const botH = innerH - topH - 14;
        const halfW = (innerW - 16) * 0.5;

        drawTilePanel(ctx, { x: pad, y: pad, w: halfW, h: topH }, pal, {
          title: 'GPU (64x64)',
          subtitle: '16x8 MMA',
          accent: pal.cardinal,
          tileM: res.gpu.waveTile.m,
          tileN: res.gpu.waveTile.n,
          wastePct: res.gpu.paddingWastePct
        });

        U.drawDivider(ctx, pad + halfW + 8, pad, pad + halfW + 8, pad + topH, pal);

        drawTilePanel(ctx, { x: pad + halfW + 16, y: pad, w: halfW, h: topH }, pal, {
          title: 'TPU (128x128)',
          subtitle: 'MXU array',
          accent: pal.teal,
          tileM: res.tpu.tileDims.m,
          tileN: res.tpu.tileDims.n,
          wastePct: res.tpu.paddingWastePct
        });

        U.drawDivider(ctx, pad, pad + topH + 7, w - pad, pad + topH + 7, pal);

        drawBarsPanel(ctx, { x: pad, y: pad + topH + 14, w: innerW, h: botH }, pal, res);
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

  /* ==========================================================================
   * 7. memory-coalesce-lab (Slide 08: Global HBM Coalescing & 32-Bank SRAM)
   * ========================================================================== */

  U.registerLab('memory-coalesce-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'tx', label: 'Transactions', value: '--' },
        { id: 'eff', label: 'Efficiency', value: '--' },
        { id: 'active', label: 'Active Lines', value: '--' },
        { id: 'status', label: 'Status', value: '--' }
      ],
      sliders: [
        {
          id: 'stride',
          label: 'Stride s',
          min: 1,
          max: 32,
          step: 1,
          value: 1,
          format: function (v) { return String(v); }
        },
        {
          id: 'offset',
          label: 'Base Offset',
          min: 0,
          max: 31,
          step: 1,
          value: 0,
          format: function (v) { return v + ' w'; }
        }
      ]
    });

    const state = {
      mode: 'global',
      stride: 1,
      offset: 0
    };

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'global', label: 'Global HBM (128B Lines)' },
        { id: 'shared', label: 'Shared Mem (32 Banks)' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
        draw();
      }
    );

    function bindSlider(id, key) {
      const s = dom.sliders[id];
      s.input.addEventListener('input', function () {
        const val = Number(s.input.value);
        state[key] = val;
        s.valEl.textContent = s.spec.format(val);
        draw();
      });
    }
    bindSlider('stride', 'stride');
    bindSlider('offset', 'offset');

    function draw() {
      const res = M.simulateMemoryAccess({
        mode: state.mode,
        stride: state.stride,
        offset: state.offset
      });

      if (state.mode === 'global') {
        dom.readouts.tx.key.textContent = 'Transactions';
        dom.readouts.tx.val.textContent = res.uniqueLines + ' x 128B';
        dom.readouts.eff.val.textContent = U.fmt(res.coalescingEfficiency * 100, 1) + '%';
        dom.readouts.active.key.textContent = 'Active Lines';
        dom.readouts.active.val.textContent = res.uniqueLines + ' (' + res.bytesTransferred + ' B)';
        const stLabel = res.uniqueLines === 1
          ? 'Coalesced'
          : (res.uniqueLines === 2 && state.stride === 1 ? 'Misaligned' : 'Strided');
        dom.readouts.status.val.textContent = stLabel;
      } else {
        let activeBanks = 0;
        for (let b = 0; b < 32; b++) {
          if (res.bankCounts[b] > 0) activeBanks += 1;
        }
        dom.readouts.tx.key.textContent = 'Max-Way';
        dom.readouts.tx.val.textContent = res.maxWay + '-way';
        dom.readouts.eff.val.textContent = U.fmt(res.smemEfficiency * 100, 1) + '%';
        dom.readouts.active.key.textContent = 'Active Banks';
        dom.readouts.active.val.textContent = activeBanks + ' / 32';
        const stLabel = res.isBroadcast
          ? 'Broadcast'
          : (res.maxWay === 1 ? 'Conflict-Free' : res.maxWay + '-Way Conflict');
        dom.readouts.status.val.textContent = stLabel;
      }

      const fit = U.resizeCanvas(dom.canvas, 320, { breakpoint: 500, minH: 360 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 14;
      const innerW = w - padX * 2;
      const topY = 12;

      // Top header
      const formulaStr = w >= 480
        ? 'idx = ' + state.offset + ' + t*' + state.stride
        : 'i=' + state.offset + '+t*' + state.stride;
      const formulaW = drawClampedText(ctx, formulaStr, w - padX, topY + 8, {
        font: U.FONT_MONO,
        color: pal.textMuted,
        align: 'right',
        minX: padX + 140,
        maxX: w - padX
      });
      const hdrMaxW = Math.max(100, innerW - formulaW - 10);
      const hdrStr = w >= 480 ? 'Warp Threads (T0..T31, 4B words)' : 'Warp Threads (T0..T31)';
      drawClampedText(ctx, truncateText(ctx, hdrStr, hdrMaxW, U.FONT_SANS_BOLD), padX, topY + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: padX + hdrMaxW
      });

      // 32 Thread Boxes across top
      const threadY = topY + 26;
      const threadH = 22;
      const tGap = w < 460 ? 1 : 2;
      const tW = (innerW - tGap * 31) / 32;
      const threadCenters = new Array(32);

      for (let t = 0; t < 32; t++) {
        const tx = padX + t * (tW + tGap);
        threadCenters[t] = tx + tW * 0.5;
        U.drawRect(ctx, tx, threadY, Math.max(2, tW), threadH, {
          r: 1,
          fill: pal.surface2,
          stroke: pal.border,
          lineWidth: 1
        });
      }

      const tickIdx = [0, 8, 16, 24, 31];
      for (let k = 0; k < tickIdx.length; k++) {
        const ti = tickIdx[k];
        drawClampedText(ctx, 'T' + ti, threadCenters[ti], threadY + threadH + 10, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: ti === 0 ? 'left' : (ti === 31 ? 'right' : 'center'),
          minX: padX,
          maxX: w - padX
        });
      }

      const routeTopY = threadY + threadH + 20;

      if (state.mode === 'global') {
        // ---------- GLOBAL HBM 128B CACHE LINES ----------
        const targetTopY = Math.round(h * 0.52);
        const footH = 30;
        const bucketH = Math.max(54, h - targetTopY - footH - 22);
        const lines = res.uniqueLineIds;
        const numLines = lines.length;

        // Count how many threads land in each cache line
        const lineHits = {};
        for (let t = 0; t < 32; t++) {
          const lid = res.threads[t].cacheLine;
          lineHits[lid] = (lineHits[lid] || 0) + 1;
        }

        const bucketGap = numLines <= 4 ? 10 : (numLines <= 12 ? 5 : 2);
        const bucketW = (innerW - bucketGap * (numLines - 1)) / numLines;
        const lineCenterMap = {};
        for (let i = 0; i < numLines; i++) {
          const bx = padX + i * (bucketW + bucketGap);
          lineCenterMap[lines[i]] = bx + bucketW * 0.5;
        }

        // Routing lines from threads to cache-line buckets
        const routeColor = numLines === 1 ? pal.teal : (numLines <= 4 ? pal.amber : pal.cardinal);
        ctx.save();
        ctx.strokeStyle = U.withAlpha(routeColor, numLines > 12 ? 0.55 : 0.72);
        ctx.lineWidth = numLines > 16 ? 1.1 : 1.4;
        for (let t = 0; t < 32; t++) {
          const lid = res.threads[t].cacheLine;
          const x1 = threadCenters[t];
          const x2 = lineCenterMap[lid];
          const midY = (routeTopY + targetTopY) * 0.5;
          ctx.beginPath();
          ctx.moveTo(x1, routeTopY);
          ctx.bezierCurveTo(x1, midY, x2, midY, x2, targetTopY - 2);
          ctx.stroke();
        }
        ctx.restore();

        // Cache-line buckets: bottom fill = useful bytes, top hatch = wasted bytes
        for (let i = 0; i < numLines; i++) {
          const lid = lines[i];
          const hits = lineHits[lid] || 0;
          const usefulFrac = U.clamp(hits / 32, 0, 1);
          const bx = padX + i * (bucketW + bucketGap);
          const usefulH = Math.max(2, bucketH * usefulFrac);
          const wasteH = Math.max(0, bucketH - usefulH);

          // Wasted transfer zone (top portion)
          if (wasteH > 0.5) {
            ctx.fillStyle = U.withAlpha(pal.cardinal, isLight ? 0.14 : 0.20);
            ctx.fillRect(bx, targetTopY, bucketW, wasteH);
            drawHatchRect(ctx, bx, targetTopY, bucketW, wasteH, U.withAlpha(pal.cardinal, 0.35), 7);
          }

          // Useful requested words (bottom portion)
          ctx.fillStyle = U.withAlpha(pal.teal, isLight ? 0.80 : 0.85);
          ctx.fillRect(bx, targetTopY + wasteH, bucketW, usefulH);

          // Bucket frame
          ctx.strokeStyle = usefulFrac < 1 ? pal.cardinal : pal.teal;
          ctx.lineWidth = numLines > 16 ? 1 : 1.4;
          ctx.strokeRect(bx + 0.5, targetTopY + 0.5, Math.max(1, bucketW - 1), bucketH - 1);

          // Inline label inside bucket only if wide enough for >= 15px text
          if (bucketW >= 62) {
            const capText = 'L' + lid + ' (' + hits + '/32)';
            ctx.save();
            ctx.font = U.FONT_MONO_BOLD;
            if (ctx.measureText(capText).width + 10 <= bucketW) {
              drawClampedText(ctx, capText, bx + bucketW * 0.5, targetTopY + bucketH * 0.5, {
                font: U.FONT_MONO_BOLD,
                color: usefulFrac >= 0.6 ? contrastInk(pal.teal) : pal.inkStrong,
                align: 'center',
                minX: bx + 2,
                maxX: bx + bucketW - 2
              });
            }
            ctx.restore();
          }
        }

        // Bottom legend / transfer summary
        const wastedBytes = Math.max(0, res.bytesTransferred - res.bytesRequested);
        const footY = h - 18;
        const wasteStr = w >= 460
          ? 'Wasted: ' + wastedBytes + ' B (' + numLines + ' lines)'
          : 'Waste: ' + wastedBytes + ' B (' + numLines + 'L)';
        drawClampedText(ctx, 'Useful: ' + res.bytesRequested + ' B', padX, footY, {
          font: U.FONT_MONO_BOLD,
          color: pal.teal,
          align: 'left',
          minX: padX,
          maxX: w * 0.48
        });
        drawClampedText(ctx, wasteStr, w - padX, footY, {
          font: U.FONT_MONO_BOLD,
          color: wastedBytes > 0 ? pal.cardinal : pal.textMuted,
          align: 'right',
          minX: w * 0.44,
          maxX: w - padX
        });
      } else {
        // ---------- SHARED MEMORY 32 SRAM BANKS ----------
        const bankTopY = Math.round(h * 0.54);
        const footH = 38;
        const bankMaxH = Math.max(54, h - bankTopY - footH - 14);
        const bankBaseY = bankTopY + bankMaxH;
        const bGap = w < 460 ? 1 : 2;
        const bW = (innerW - bGap * 31) / 32;
        const bankCenters = new Array(32);

        let maxHits = 1;
        for (let b = 0; b < 32; b++) {
          bankCenters[b] = padX + b * (bW + bGap) + bW * 0.5;
          if (res.bankCounts[b] > maxHits) maxHits = res.bankCounts[b];
        }
        const scaleMax = Math.max(4, maxHits);

        function bankColor(b) {
          const dist = res.bankDistinctCounts[b];
          if (dist <= 1) return pal.teal;
          if (dist <= 4) return pal.amber;
          return pal.cardinal;
        }

        // Routing lines from each thread to its SRAM bank
        ctx.save();
        for (let t = 0; t < 32; t++) {
          const b = res.threads[t].bank;
          const col = bankColor(b);
          const x1 = threadCenters[t];
          const x2 = bankCenters[b];
          const midY = (routeTopY + bankTopY) * 0.5;
          ctx.strokeStyle = U.withAlpha(col, 0.68);
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(x1, routeTopY);
          ctx.bezierCurveTo(x1, midY, x2, midY, x2, bankTopY - 2);
          ctx.stroke();
        }
        ctx.restore();

        // 32 Bank columns with stacked conflict bars
        for (let b = 0; b < 32; b++) {
          const bx = padX + b * (bW + bGap);
          const count = res.bankCounts[b];
          const col = bankColor(b);

          // Recessed bank outline
          U.drawRect(ctx, bx, bankTopY, Math.max(2, bW), bankMaxH, {
            r: 1,
            fill: pal.surface,
            stroke: pal.border,
            lineWidth: 1
          });

          if (count > 0) {
            const barH = Math.max(6, (count / scaleMax) * (bankMaxH - 2));
            const by = bankBaseY - 1 - barH;
            ctx.fillStyle = col;
            ctx.fillRect(bx + 1, by, Math.max(1, bW - 2), barH);

            // Subtle segment dividers inside small multi-way stacks
            if (count > 1 && count <= 8) {
              ctx.fillStyle = pal.canvasBg;
              for (let s = 1; s < count; s++) {
                const sy = bankBaseY - 1 - (s / count) * barH;
                ctx.fillRect(bx + 1, sy, Math.max(1, bW - 2), 1);
              }
            }
          }
        }

        // Bank index ticks (0, 8, 16, 24, 31)
        for (let k = 0; k < tickIdx.length; k++) {
          const bi = tickIdx[k];
          drawClampedText(ctx, 'B' + bi, bankCenters[bi], bankBaseY + 12, {
            font: U.FONT_MONO,
            color: pal.textMuted,
            align: bi === 0 ? 'left' : (bi === 31 ? 'right' : 'center'),
            minX: padX,
            maxX: w - padX
          });
        }

        // Conflict summary footer
        const conflictCol = res.maxWay === 1 ? pal.teal : (res.maxWay <= 4 ? pal.amber : pal.cardinal);
        const msg = res.isBroadcast
          ? 'Broadcast: 1 SRAM cycle (all hits share address)'
          : (res.maxWay === 1
              ? 'Conflict-Free: 1 SRAM cycle (stride ' + state.stride + ' coprime to 32)'
              : res.maxWay + '-Way Bank Conflict: serialized into ' + res.serializationCycles + ' cycles');
        drawClampedText(ctx, truncateText(ctx, msg, innerW, U.FONT_SANS_BOLD), w * 0.5, h - 12, {
          font: U.FONT_SANS_BOLD,
          color: conflictCol,
          align: 'center',
          minX: padX,
          maxX: w - padX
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

  /* ==========================================================================
   * 8. roofline-lab (Slide 09: Interactive Log-Log Roofline Model)
   * ========================================================================== */

  U.registerLab('roofline-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'peak', label: 'Peak TFLOP/s', value: '--' },
        { id: 'bw', label: 'HBM BW', value: '--' },
        { id: 'ridge', label: 'Ridge I*', value: '--' },
        { id: 'regime', label: 'GEMM Regime', value: '--' }
      ],
      sliders: [
        {
          id: 'batch',
          label: 'Batch B',
          min: 1,
          max: 256,
          step: 1,
          value: 32,
          format: function (v) { return String(v); }
        },
        {
          id: 'dim',
          label: 'Hidden dim d',
          min: 256,
          max: 8192,
          step: 256,
          value: 4096,
          format: function (v) { return String(v); }
        }
      ]
    });

    const state = {
      hwKey: 'h100',
      precision: 'bf16',
      batchSize: 32,
      hiddenDim: 4096
    };

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'a100', label: 'A100' },
        { id: 'h100', label: 'H100' },
        { id: 'b200', label: 'B200' },
        { id: 'tpu_v5e', label: 'TPU v5e' },
        { id: 'tpu_v5p', label: 'TPU v5p' }
      ],
      state.hwKey,
      function (id) {
        state.hwKey = id;
        draw();
      }
    );

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'fp64', label: 'FP64' },
        { id: 'fp32', label: 'FP32' },
        { id: 'bf16', label: 'BF16' },
        { id: 'fp8', label: 'FP8' }
      ],
      state.precision,
      function (id) {
        state.precision = id;
        draw();
      }
    );

    function bindSlider(id, key) {
      const s = dom.sliders[id];
      s.input.addEventListener('input', function () {
        const val = Number(s.input.value);
        state[key] = val;
        s.valEl.textContent = s.spec.format(val);
        draw();
      });
    }
    bindSlider('batch', 'batchSize');
    bindSlider('dim', 'hiddenDim');

    const KERNEL_SHORT = {
      axpy: 'AXPY',
      spmv: 'SpMV',
      layernorm: 'LayerNorm',
      decode_attn: 'Decode',
      prefill_attn: 'Prefill',
      dense_gemm: 'GEMM'
    };

    function boxOverlapArea(a, b, pad) {
      const p = pad || 3;
      const x1 = Math.max(a.x - p, b.x - p);
      const y1 = Math.max(a.y - p, b.y - p);
      const x2 = Math.min(a.x + a.w + p, b.x + b.w + p);
      const y2 = Math.min(a.y + a.h + p, b.y + b.h + p);
      if (x2 <= x1 || y2 <= y1) return 0;
      return (x2 - x1) * (y2 - y1);
    }

    function draw() {
      const rfRef = M.evaluateRoofline({
        hwKey: state.hwKey,
        precision: state.precision,
        arithmeticIntensity: 64
      });
      const kernels = M.getKernelPoints({
        batchSize: state.batchSize,
        hiddenDim: state.hiddenDim,
        seqLen: 2048,
        precision: state.precision,
        hwKey: state.hwKey
      });

      const gemmPt = kernels.find(function (k) { return k.id === 'dense_gemm'; }) || kernels[kernels.length - 1];

      dom.readouts.peak.val.textContent = U.fmt(rfRef.peakTflops, rfRef.peakTflops < 20 ? 1 : 0) + ' TF/s';
      dom.readouts.bw.val.textContent = U.fmt(rfRef.hbmTBps, 2) + ' TB/s';
      dom.readouts.ridge.val.textContent = U.fmt(rfRef.ridgePoint, 1) + ' F/B';
      dom.readouts.regime.val.textContent = gemmPt ? gemmPt.regime : '--';

      const fit = U.resizeCanvas(dom.canvas, 320, { breakpoint: 500, minH: 360 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      // Explicit plot box margins sized for >= 15px axis labels
      const padL = 62;
      const padR = 16;
      const padT = 32;
      const padB = 46;
      const box = {
        x: padL,
        y: padT,
        w: Math.max(120, w - padL - padR),
        h: Math.max(110, h - padT - padB)
      };

      // Fixed log10 bounds covering all 5 chips & 4 precisions cleanly (incl. TPU v5e FP64 AXPY)
      const logXMin = -1.25; // ~0.056 FLOP/B
      const logXMax = 3.55;  // ~3550 FLOP/B
      const logYMin = -1.25; // ~0.056 TFLOP/s
      const logYMax = 3.95;  // ~8910 TFLOP/s

      function mapX(intensity) {
        const lx = Math.log10(Math.max(1e-4, intensity));
        return box.x + U.clamp((lx - logXMin) / (logXMax - logXMin), 0, 1) * box.w;
      }

      function mapY(tflops) {
        const ly = Math.log10(Math.max(1e-4, tflops));
        return box.y + (1 - U.clamp((ly - logYMin) / (logYMax - logYMin), 0, 1)) * box.h;
      }

      const xRidge = mapX(rfRef.ridgePoint);
      const yPeak = mapY(rfRef.peakTflops);

      // Shaded Memory-Bound vs Compute-Bound regions
      ctx.fillStyle = U.withAlpha(pal.blue, isLight ? 0.055 : 0.065);
      ctx.fillRect(box.x, box.y, Math.max(0, xRidge - box.x), box.h);

      ctx.fillStyle = U.withAlpha(pal.teal, isLight ? 0.055 : 0.065);
      ctx.fillRect(xRidge, box.y, Math.max(0, box.x + box.w - xRidge), box.h);

      // Log-log grid lines & tick labels
      const xTicks = [
        { v: 0.1, lbl: '0.1' },
        { v: 1, lbl: '1' },
        { v: 10, lbl: '10' },
        { v: 100, lbl: '100' },
        { v: 1000, lbl: '1k' }
      ];
      const yTicks = [
        { v: 0.1, lbl: '0.1' },
        { v: 1, lbl: '1' },
        { v: 10, lbl: '10' },
        { v: 100, lbl: '100' },
        { v: 1000, lbl: '1k' }
      ];

      const xFracs = xTicks.map(function (t) { return (Math.log10(t.v) - logXMin) / (logXMax - logXMin); });
      const yFracs = yTicks.map(function (t) { return 1 - (Math.log10(t.v) - logYMin) / (logYMax - logYMin); });

      U.drawGrid(ctx, box, {
        pal: pal,
        xFracs: xFracs,
        yFracs: yFracs,
        showAxes: true,
        boxed: false
      });

      // X-axis tick labels
      xTicks.forEach(function (t) {
        const tx = mapX(t.v);
        drawClampedText(ctx, t.lbl, tx, box.y + box.h + 13, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'center',
          minX: box.x,
          maxX: box.x + box.w
        });
      });

      // Y-axis tick labels
      yTicks.forEach(function (t) {
        const ty = mapY(t.v);
        drawClampedText(ctx, t.lbl, box.x - 8, ty, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right',
          minX: 4,
          maxX: box.x - 6,
          minY: box.y,
          maxY: box.y + box.h
        });
      });

      // Axis titles
      drawClampedText(ctx, 'Arithmetic Intensity I (FLOP / Byte)', box.x + box.w * 0.5, h - 10, {
        font: U.FONT_SANS,
        color: pal.text,
        align: 'center',
        minX: padL,
        maxX: w - padR
      });
      drawClampedText(ctx, 'TF/s', 8, padT - 15, {
        font: U.FONT_MONO,
        color: pal.textMuted,
        align: 'left',
        minX: 6,
        maxX: padL + 20
      });

      // Regime header annotations above plot box
      if (xRidge - box.x > 110) {
        drawClampedText(ctx, 'Memory-Bound', (box.x + xRidge) * 0.5, padT - 15, {
          font: U.FONT_SANS_BOLD,
          color: pal.blue,
          align: 'center',
          minX: box.x + 12,
          maxX: xRidge - 8
        });
      }
      if (box.x + box.w - xRidge > 115) {
        drawClampedText(ctx, 'Compute-Bound', (xRidge + box.x + box.w) * 0.5, padT - 15, {
          font: U.FONT_SANS_BOLD,
          color: pal.teal,
          align: 'center',
          minX: xRidge + 8,
          maxX: box.x + box.w - 4
        });
      }

      // Exact bandwidth slope & flat compute ceiling (clipped inside plot box)
      const iMinVal = Math.pow(10, logXMin);
      const yMinVal = Math.pow(10, logYMin);
      const iStartSlope = Math.max(iMinVal, yMinVal / rfRef.hbmTBps);
      const xSlope0 = mapX(iStartSlope);
      const ySlope0 = mapY(iStartSlope * rfRef.hbmTBps);

      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.w, box.h);
      ctx.clip();

      // Bandwidth roof segment (blue)
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(xSlope0, ySlope0);
      ctx.lineTo(xRidge, yPeak);
      ctx.stroke();

      // Compute peak ceiling (cardinal)
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(xRidge, yPeak);
      ctx.lineTo(box.x + box.w, yPeak);
      ctx.stroke();

      // Dashed vertical ridge line I*
      U.drawDashed(ctx, xRidge, yPeak, xRidge, box.y + box.h, pal.axis, [5, 5], 1.4);
      ctx.restore();

      // Ridge corner marker
      U.drawRect(ctx, xRidge - 4, yPeak - 4, 8, 8, {
        r: 1,
        fill: pal.canvasBg,
        stroke: pal.inkStrong,
        lineWidth: 2
      });

      // Pre-seeded collision boxes (Peak label + Ridge label)
      const placedBoxes = [];

      const ridgeLabelStr = 'I*=' + U.fmt(rfRef.ridgePoint, rfRef.ridgePoint < 20 ? 1 : 0);
      const ridgePill = U.drawLabelPill(ctx, ridgeLabelStr, xRidge, box.y + box.h - 18, pal, {
        font: U.FONT_MONO_BOLD,
        color: pal.inkStrong,
        bg: pal.surface,
        border: pal.axis,
        padX: 6,
        boxH: 24,
        clampTo: box,
        clampPad: 4
      });
      placedBoxes.push(ridgePill);

      const peakTag = rfRef.shortName + ' ' + state.precision.toUpperCase() + ' (' + U.fmt(rfRef.peakTflops, rfRef.peakTflops < 20 ? 1 : 0) + ')';
      const peakPillY = yPeak > box.y + 32 ? yPeak - 17 : yPeak + 18;
      const peakPill = U.drawLabelPill(ctx, peakTag, box.x + box.w - 6, peakPillY, pal, {
        font: U.FONT_MONO,
        color: pal.cardinal,
        bg: pal.surface,
        border: U.withAlpha(pal.cardinal, 0.55),
        align: 'right',
        padX: 6,
        boxH: 24,
        clampTo: box,
        clampPad: 4
      });
      placedBoxes.push(peakPill);

      // Prepare kernel marker coordinates & semantic colors
      const markerPts = kernels.map(function (k) {
        let col = pal.blue;
        if (k.id === 'dense_gemm') col = pal.cardinal;
        else if (k.id === 'prefill_attn') col = pal.teal;
        else if (k.id === 'layernorm' || k.id === 'decode_attn') col = pal.amber;

        return {
          id: k.id,
          label: KERNEL_SHORT[k.id] || k.label,
          px: mapX(k.arithmeticIntensity),
          py: mapY(k.attainedTflops),
          color: col,
          isGemm: k.id === 'dense_gemm',
          intensity: k.arithmeticIntensity,
          tflops: k.attainedTflops
        };
      });

      // Reserve tiny point circles so labels do not sit directly on top of dots
      const dotBoxes = markerPts.map(function (p) {
        return { x: p.px - 7, y: p.py - 7, w: 14, h: 14 };
      });

      // Collision-free label placement (sorted left to right, GEMM placed first for priority)
      const ordered = markerPts.slice().sort(function (a, b) {
        if (a.isGemm !== b.isGemm) return a.isGemm ? -1 : 1;
        return a.px - b.px;
      });

      const candidateOffsets = [
        { dx: 12, dy: -24, align: 'left' },
        { dx: -12, dy: 26, align: 'right' },
        { dx: 12, dy: 26, align: 'left' },
        { dx: -12, dy: -24, align: 'right' },
        { dx: 0, dy: -34, align: 'center' },
        { dx: 0, dy: 36, align: 'center' },
        { dx: 18, dy: -50, align: 'left' },
        { dx: -18, dy: 52, align: 'right' },
        { dx: 18, dy: 52, align: 'left' },
        { dx: -18, dy: -50, align: 'right' },
        { dx: 0, dy: -66, align: 'center' },
        { dx: 0, dy: 68, align: 'center' }
      ];

      const labelPlans = [];

      ordered.forEach(function (pt) {
        ctx.save();
        ctx.font = pt.isGemm ? U.FONT_SANS_BOLD : U.FONT_SANS;
        const tw = ctx.measureText(pt.label).width;
        ctx.restore();
        const padXBox = 7;
        const boxW = tw + padXBox * 2;
        const boxH = 24;

        let best = null;
        let bestCost = Infinity;

        for (let ci = 0; ci < candidateOffsets.length; ci++) {
          const cand = candidateOffsets[ci];
          let rx = pt.px + cand.dx;
          if (cand.align === 'center') rx = pt.px + cand.dx - boxW * 0.5;
          else if (cand.align === 'right') rx = pt.px + cand.dx - boxW;
          let ry = pt.py + cand.dy - boxH * 0.5;

          const clampedX = U.clamp(rx, box.x + 4, Math.max(box.x + 4, box.x + box.w - boxW - 4));
          const clampedY = U.clamp(ry, box.y + 4, Math.max(box.y + 4, box.y + box.h - boxH - 4));
          const rect = { x: clampedX, y: clampedY, w: boxW, h: boxH };

          let overlap = 0;
          for (let j = 0; j < placedBoxes.length; j++) {
            overlap += boxOverlapArea(rect, placedBoxes[j], 3);
          }
          for (let j = 0; j < dotBoxes.length; j++) {
            overlap += boxOverlapArea(rect, dotBoxes[j], 2) * 0.6;
          }

          const clampPenalty = (Math.abs(clampedX - rx) + Math.abs(clampedY - ry)) * 1.5;
          const dist = Math.hypot(clampedX + boxW * 0.5 - pt.px, clampedY + boxH * 0.5 - pt.py);
          const cost = overlap * 80 + clampPenalty + dist * 0.6 + ci * 2;

          if (cost < bestCost) {
            bestCost = cost;
            best = rect;
          }
        }

        if (best) {
          placedBoxes.push(best);
          labelPlans.push({ pt: pt, rect: best });
        }
      });

      // Draw leader lines first, then kernel dots, then crisp pills on top
      labelPlans.forEach(function (plan) {
        const pt = plan.pt;
        const r = plan.rect;
        const cx = U.clamp(pt.px, r.x, r.x + r.w);
        const cy = U.clamp(pt.py, r.y, r.y + r.h);
        if (Math.hypot(cx - pt.px, cy - pt.py) > 6) {
          ctx.save();
          ctx.strokeStyle = U.withAlpha(pt.color, 0.7);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(pt.px, pt.py);
          ctx.lineTo(cx, cy);
          ctx.stroke();
          ctx.restore();
        }
      });

      // Vertical intensity guide for Dense GEMM
      if (gemmPt) {
        const gx = mapX(gemmPt.arithmeticIntensity);
        const gy = mapY(gemmPt.attainedTflops);
        U.drawDashed(ctx, gx, gy, gx, box.y + box.h, U.withAlpha(pal.cardinal, 0.55), [3, 4], 1.2);
      }

      // Draw marker points
      markerPts.forEach(function (pt) {
        const sz = pt.isGemm ? 10 : 8;
        U.drawRect(ctx, pt.px - sz * 0.5, pt.py - sz * 0.5, sz, sz, {
          r: 1,
          fill: pt.color,
          stroke: pal.canvasBg,
          lineWidth: 1.5
        });
      });

      // Draw collision-free kernel label pills
      labelPlans.forEach(function (plan) {
        const pt = plan.pt;
        const r = plan.rect;
        U.drawLabelPill(ctx, pt.label, r.x + r.w * 0.5, r.y + r.h * 0.5, pal, {
          font: pt.isGemm ? U.FONT_SANS_BOLD : U.FONT_SANS,
          color: pt.isGemm ? pal.cardinal : pal.inkStrong,
          bg: pal.surface,
          border: pt.isGemm ? pal.cardinal : U.withAlpha(pt.color, 0.65),
          lineWidth: pt.isGemm ? 1.5 : 1,
          padX: 7,
          boxH: r.h,
          clamp: false
        });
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
})();
