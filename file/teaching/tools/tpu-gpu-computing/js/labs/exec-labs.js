/* ============================================================================
 * CPU, GPU, TPU & Quantum Computing: Execution Labs (11 Interactive Stages)
 *
 * Eleven airy, single-focus HTML5 Canvas labs with Swiss-editorial geometry:
 *   1. hero-systolic-warp    (Full-Bleed Systolic & Warp Hero Stage)
 *   2. die-budget-lab        (Chip Area Split: CPU / GPU / TPU)
 *   3. hw-peak-bw-lab        (From CPUs to Parallel Chips: Speed vs. Memory BW)
 *   4. simt-divergence-lab   (32-Thread GPU Team & Branch Divergence)
 *   5. warp-scheduler-lab    (Switching Thread Teams to Hide Memory Wait)
 *   6. occupancy-ceilings-lab (Core Workspace Limits)
 *   7. occupancy-grid-lab    (64 Thread-Team Slots per GPU Core)
 *   8. systolic-wave-lab     (4x4 Weight-Stationary Systolic Grid Wave)
 *   9. systolic-reuse-lab    (Grid Reuse & Fill Steps)
 *  10. tile-padding-lab      (Tile Size & Wasted Padding: GPU vs. TPU)
 *  11. irregularity-lab      (Handling Branchy & Uneven Work)
 *
 * Strictly enforces >= 15px canvas typography (U.FONT_* constants only),
 * dynamic dual-theme palette via api.getPalette(), zero overlap or clipping,
 * and exact quantitative outputs from window.TPUGPU.models.
 * ============================================================================ */

(function () {
  'use strict';

  const TPUGPU = (window.TPUGPU = window.TPUGPU || {});
  const U = TPUGPU.utils;
  const M = TPUGPU.models;

  if (!U || !M) {
    console.warn('exec-labs.js: TPUGPU.utils or TPUGPU.models missing.');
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
    const itemGap = typeof o.itemGap === 'number' ? o.itemGap : 18;
    const rowH = 24;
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
      const needed = swatchSize + 7 + labelW;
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
      ctx.fillText(it.label, cx + swatchSize + 7, cy + 0.5);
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

      // Subtle drafting coordinate grid
      const gridStep = w < 640 ? 38 : 50;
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

      const shiftX = (state.ptrX - 0.5) * (w < 640 ? 16 : 28);
      const shiftY = (state.ptrY - 0.5) * (w < 640 ? 14 : 22);

      // Systolic PE array on right-center field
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

      // Calm horizontal SIMT warp execution lanes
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

        ctx.strokeStyle = U.withAlpha(pal.border, isLight ? 0.55 : 0.45);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(w, ly);
        ctx.stroke();

        const speed = 0.95 + warpGroup * 0.12;
        const groupOffset = warpGroup * 0.31 + (state.ptrX - 0.5) * 0.32;
        const rawT = (state.phase * 0.22 * speed + groupOffset) % 1;
        const segW = compact ? 38 : 62;
        const divergeOffset = inDivergentBand && (l % 2 === 1) ? 0.11 : 0;
        const px = ((rawT + divergeOffset) % 1) * (w + segW * 2) - segW;

        let pulseColor = pal.teal;
        if (warpGroup === 0) pulseColor = pal.blue;
        else if (inDivergentBand && (l % 2 === 1)) pulseColor = pal.amber;
        else if (warpGroup === 3) pulseColor = pal.cardinal;

        ctx.fillStyle = U.withAlpha(pulseColor, laneAlpha + 0.14);
        ctx.fillRect(px, ly - 2.5, segW, 5);
        ctx.fillStyle = U.withAlpha(pulseColor, isLight ? 0.72 : 0.84);
        ctx.fillRect(px + segW - 5, ly - 3.5, 5, 7);

        const px2 = ((rawT + divergeOffset + 0.52) % 1) * (w + segW * 2) - segW;
        ctx.fillStyle = U.withAlpha(pulseColor, laneAlpha * 0.8);
        ctx.fillRect(px2, ly - 1.5, segW * 0.55, 3);
      }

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

      // Architectural frame around systolic core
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

      // Inter-PE neighbor wires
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

      // Diagonal systolic wavefronts
      const wavePeriod = gridN * 2.15;
      const wavePosA = (state.phase * 2.1) % wavePeriod;
      const wavePosB = (state.phase * 2.1 + wavePeriod * 0.5) % wavePeriod;
      const nodeSize = U.clamp(pitch * 0.44, 13, 24);
      const ptrPx = state.ptrX * w;
      const ptrPy = state.ptrY * h;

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

          if (c < gridN - 1 && intensityA > 0.15) {
            const frac = U.clamp((wavePosA - diag + 1.0) * 0.5, 0, 1);
            const dotX = x + frac * pitch;
            ctx.fillStyle = U.withAlpha(pal.teal, Math.min(1, intensityA * 0.95));
            ctx.fillRect(dotX - 3, y - 3, 6, 6);
          }

          if (r < gridN - 1 && intensityB > 0.15) {
            const frac = U.clamp((wavePosB - diag + 1.0) * 0.5, 0, 1);
            const dotY = y + frac * pitch;
            ctx.fillStyle = U.withAlpha(pal.cardinal, Math.min(1, intensityB * 0.95));
            ctx.fillRect(x - 3, dotY - 3, 6, 6);
          }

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

          if (totalAct > 0.35) {
            const coreS = Math.max(4, nodeSize * 0.28);
            ctx.fillStyle = intensityA >= intensityB ? pal.teal : pal.cardinal;
            ctx.fillRect(x - coreS * 0.5, y - coreS * 0.5, coreS, coreS);
          }
        }
      }

      if (w >= 720) {
        drawClampedText(ctx, 'CPU  /  GPU WARPS  /  TPU GRID  /  QUANTUM', w - 28, h - 22, {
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
   * 2. die-budget-lab (Chip Area Split: CPU / GPU / TPU)
   * ========================================================================== */

  U.registerLab('die-budget-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      hasToolbar: false,
      readouts: [
        { id: 'cpuMath', label: 'CPU Math Area', value: '--' },
        { id: 'gpuMath', label: 'GPU Math Area', value: '--' },
        { id: 'tpuMath', label: 'TPU Math Area', value: '--' }
      ]
    });

    function draw() {
      const cpu = M.DIE_BUDGETS.cpu;
      const gpu = M.DIE_BUDGETS.gpu;
      const tpu = M.DIE_BUDGETS.tpu;

      dom.readouts.cpuMath.val.textContent = Math.round((cpu.vector + cpu.matrix) * 100) + '%';
      dom.readouts.gpuMath.val.textContent = Math.round((gpu.vector + gpu.matrix) * 100) + '%';
      dom.readouts.tpuMath.val.textContent = Math.round((tpu.vector + tpu.matrix) * 100) + '%';

      const fit = U.resizeCanvas(dom.canvas, 330, { breakpoint: 500, minH: 365 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 22;
      const padT = 16;
      const padB = 16;
      const innerW = w - padX * 2;

      const titleStr = w >= 480
        ? 'Chip Area Split: Control, Cache, Math & Memory'
        : 'Chip Area Split';
      drawClampedText(ctx, truncateText(ctx, titleStr, innerW, U.FONT_SANS_BOLD), padX, padT + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: w - padX
      });

      const catColors = {
        control: pal.cardinal,
        sram: pal.blue,
        vector: pal.amber,
        matrix: pal.teal,
        io: pal.textMuted
      };

      const shortLabels = {
        control: 'Control',
        sram: 'Cache',
        vector: 'Vector Math',
        matrix: 'Matrix Math',
        io: 'Memory'
      };

      const legendItems = M.DIE_BUDGET_CATEGORIES.map(function (c) {
        return { label: shortLabels[c.key] || c.label, color: catColors[c.key] };
      });

      const legendY = padT + 24;
      const legendH = drawLegendRow(ctx, legendItems, padX, legendY, innerW, pal, { itemGap: 16 });
      const topY = legendY + legendH + 14;
      const availH = Math.max(160, h - topY - padB);
      const chips = [cpu, gpu, tpu];
      const rowSpan = availH / chips.length;
      const barH = U.clamp(rowSpan - 38, 32, 56);

      chips.forEach(function (chip, idx) {
        const y0 = topY + idx * rowSpan;
        const headerY = y0 + 10;
        const barY = y0 + 25;

        const mathPct = Math.round((chip.vector + chip.matrix) * 100);
        const ctrlPct = Math.round(chip.control * 100);
        const summaryStr = w >= 460
          ? 'Math ' + mathPct + '%  |  Control ' + ctrlPct + '%'
          : 'Math ' + mathPct + '% / Ctrl ' + ctrlPct + '%';
        const rightW = drawClampedText(ctx, summaryStr, w - padX, headerY, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right',
          minX: padX + 90,
          maxX: w - padX
        });

        const leftMaxW = Math.max(70, innerW - rightW - 12);
        drawClampedText(ctx, truncateText(ctx, chip.label, leftMaxW, U.FONT_SANS_BOLD), padX, headerY, {
          font: U.FONT_SANS_BOLD,
          color: pal.inkStrong,
          align: 'left',
          minX: padX,
          maxX: padX + leftMaxW
        });

        U.drawRect(ctx, padX, barY, innerW, barH, {
          r: 2,
          fill: pal.surface,
          stroke: pal.border,
          lineWidth: 1
        });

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

            const pctStr = Math.round(frac * 100) + '%';
            ctx.save();
            ctx.font = U.FONT_MONO_BOLD;
            const tw = ctx.measureText(pctStr).width;
            if (segW >= tw + 12) {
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

    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* ==========================================================================
   * 3. hw-peak-bw-lab (From CPUs to Parallel Chips: Speed vs. Memory BW)
   * ========================================================================== */

  U.registerLab('hw-peak-bw-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'maxPeak', label: 'Fastest Math', value: '--' },
        { id: 'maxHbm', label: 'Fastest Memory', value: '--' },
        { id: 'maxRidge', label: 'Max Balance I*', value: '--' }
      ]
    });
    if (dom.stage) {
      dom.stage.style.minHeight = '368px';
    }

    const state = {
      precision: 'bf16'
    };

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'bf16', label: 'BF16 (AI)' },
        { id: 'fp64', label: 'FP64 (Science)' },
        { id: 'fp8', label: 'FP8 (Fast AI)' }
      ],
      state.precision,
      function (id) {
        state.precision = id;
        draw();
      }
    );

    const HW_KEYS = ['server_cpu', 'a100', 'h100', 'b200', 'tpu_v5e', 'tpu_v5p'];

    function getHwList() {
      return HW_KEYS
        .map(function (k) { return M.HARDWARE_SPECS[k]; })
        .filter(Boolean);
    }

    function draw() {
      const hwList = getHwList();
      if (!hwList.length) return;
      const p = state.precision;
      const precLabel = p.toUpperCase();

      let topCompute = hwList[0];
      let topHbm = hwList[0];
      let topRidgeHw = hwList[0];
      let topRidgeVal = 0;

      hwList.forEach(function (hw) {
        const pf = hw.peakTflops[p] || 0;
        const ridge = pf / Math.max(1e-6, hw.hbmTBps);
        if (pf > (topCompute.peakTflops[p] || 0)) topCompute = hw;
        if (hw.hbmTBps > topHbm.hbmTBps) topHbm = hw;
        if (ridge > topRidgeVal) {
          topRidgeVal = ridge;
          topRidgeHw = hw;
        }
      });

      const topPeakVal = topCompute.peakTflops[p] || 0;
      dom.readouts.maxPeak.val.textContent =
        topCompute.shortName + ' ' + U.fmt(topPeakVal, topPeakVal < 20 ? 1 : 0) + ' TF/s';
      dom.readouts.maxHbm.val.textContent =
        topHbm.shortName + ' ' + U.fmt(topHbm.hbmTBps, 1) + ' TB/s';
      dom.readouts.maxRidge.val.textContent =
        topRidgeHw.shortName + ' ' + U.fmt(topRidgeVal, topRidgeVal < 20 ? 1 : 0) + ' F/B';

      const fit = U.resizeCanvas(dom.canvas, 368, { breakpoint: 540, minH: 400 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const cpuCol = pal.slate || pal.textMuted;

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 20;
      const padT = 12;
      const padB = 10;
      const innerW = w - padX * 2;

      const legendItems = [
        { label: 'CPU', color: cpuCol },
        { label: 'GPU (' + precLabel + ')', color: pal.cardinal },
        { label: 'TPU (' + precLabel + ')', color: pal.teal },
        { label: 'Memory BW', color: pal.blue }
      ];
      const legendH = drawLegendRow(ctx, legendItems, padX, padT, innerW, pal, { itemGap: 14 });
      const topY = padT + legendH + 22;
      const availH = Math.max(200, h - topY - padB);
      const rowH = availH / hwList.length;

      let maxFlops = 1;
      let maxBw = 1;
      hwList.forEach(function (hw) {
        const pf = hw.peakTflops[p] || 0;
        if (pf > maxFlops) maxFlops = pf;
        if (hw.hbmTBps > maxBw) maxBw = hw.hbmTBps;
      });

      const showRatioCol = w >= 490;
      const nameW = w < 440 ? 86 : 104;
      const ratioW = showRatioCol ? 78 : 0;
      const barAreaX = padX + nameW;
      const barAreaW = Math.max(110, innerW - nameW - ratioW - (showRatioCol ? 10 : 0));
      const barMaxW = Math.max(48, barAreaW - 104);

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
        const subBarH = U.clamp((rowH - 10) * 0.44, 15, 19);
        const topBarY = midY - subBarH - 2;
        const botBarY = midY + 2;

        if (idx > 0) {
          U.drawDivider(ctx, padX, y0, w - padX, y0, pal);
        }

        drawClampedText(ctx, truncateText(ctx, hw.shortName, nameW - 8, U.FONT_SANS_BOLD), padX, midY, {
          font: U.FONT_SANS_BOLD,
          color: hw.archClass === 'cpu' ? cpuCol : pal.inkStrong,
          align: 'left',
          minX: padX,
          maxX: barAreaX - 8
        });

        const pf = hw.peakTflops[p] || 0;
        const compFrac = U.clamp(pf / maxFlops, 0, 1);
        const compW = Math.max(3, compFrac * barMaxW);
        const compCol = hw.archClass === 'cpu'
          ? cpuCol
          : (hw.archClass === 'tpu' ? pal.teal : pal.cardinal);

        ctx.fillStyle = U.withAlpha(pal.border, 0.45);
        ctx.fillRect(barAreaX, topBarY, barMaxW, subBarH);
        ctx.fillStyle = compCol;
        ctx.fillRect(barAreaX, topBarY, compW, subBarH);

        const pfStr = U.fmt(pf, pf < 20 ? 1 : 0) + ' TF/s';
        drawClampedText(ctx, pfStr, barAreaX + compW + 8, topBarY + subBarH * 0.5, {
          font: U.FONT_MONO,
          color: pal.inkStrong,
          align: 'left',
          minX: barAreaX + 4,
          maxX: barAreaX + barAreaW
        });

        const bwFrac = U.clamp(hw.hbmTBps / maxBw, 0, 1);
        const bwW = Math.max(3, bwFrac * barMaxW);
        ctx.fillStyle = U.withAlpha(pal.border, 0.45);
        ctx.fillRect(barAreaX, botBarY, barMaxW, subBarH);
        ctx.fillStyle = pal.blue;
        ctx.fillRect(barAreaX, botBarY, bwW, subBarH);

        const bwStr = U.fmt(hw.hbmTBps, 2) + ' TB/s';
        drawClampedText(ctx, bwStr, barAreaX + bwW + 8, botBarY + subBarH * 0.5, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'left',
          minX: barAreaX + 4,
          maxX: barAreaX + barAreaW
        });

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

    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* ==========================================================================
   * 4. simt-divergence-lab (32-Thread GPU Team & Branch Divergence)
   * ========================================================================== */

  U.registerLab('simt-divergence-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'activeEff', label: 'Active Threads', value: '--' },
        { id: 'serial', label: 'Slowdown', value: '--' },
        { id: 'lanesA', label: 'Path A Threads', value: '--' }
      ],
      sliders: [
        {
          id: 'split',
          label: 'Branch split %',
          min: 0,
          max: 100,
          step: 5,
          value: 25,
          format: function (v) { return v + '%'; }
        }
      ]
    });

    const state = {
      splitPct: 25
    };

    dom.sliders.split.input.addEventListener('input', function () {
      state.splitPct = Number(dom.sliders.split.input.value);
      dom.sliders.split.valEl.textContent = dom.sliders.split.spec.format(state.splitPct);
      draw();
    });

    function draw() {
      const res = M.simulateWarpExecution({
        branchProb: state.splitPct / 100,
        residentWarps: 8,
        memLatencyCycles: 40,
        numCycles: 24
      });

      dom.readouts.activeEff.val.textContent = Math.round(res.branchLaneEfficiency * 100) + '%';
      dom.readouts.serial.val.textContent = res.serializationFactor + 'x';
      dom.readouts.lanesA.val.textContent = res.activeLanesA + ' / 32';

      const fit = U.resizeCanvas(dom.canvas, 310, { breakpoint: 480, minH: 340 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 22;
      const padT = 20;
      const innerW = w - padX * 2;

      // Header row
      const statusText = res.divergent
        ? (w >= 540
            ? 'Path A: ' + res.activeLanesA + ' | Path B: ' + res.activeLanesB + ' (2x slower)'
            : 'A:' + res.activeLanesA + ' B:' + res.activeLanesB + ' (2x)')
        : (res.activeLanesA === 32 ? 'All on Path A (1x)' : 'All on Path B (1x)');
      const rightW = drawClampedText(ctx, statusText, w - padX, padT + 8, {
        font: U.FONT_MONO,
        color: res.divergent ? pal.cardinal : pal.teal,
        align: 'right',
        minX: padX + 120,
        maxX: w - padX
      });
      const leftMaxW = Math.max(90, innerW - rightW - 12);
      const warpHeading = w >= 480 ? '32-Thread GPU Team (Warp)' : '32-Thread Team (Warp)';
      drawClampedText(ctx, truncateText(ctx, warpHeading, leftMaxW, U.FONT_SANS_BOLD), padX, padT + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: padX + leftMaxW
      });

      // Legend row
      const legendY = padT + 26;
      const legendH = drawLegendRow(
        ctx,
        [
          { label: 'Path A (if)', color: pal.teal },
          { label: 'Path B (else)', color: pal.amber },
          { label: 'Paused (masked)', color: pal.surface2, stroke: pal.border }
        ],
        padX,
        legendY,
        innerW,
        pal,
        { itemGap: 18 }
      );

      // Spacious 32-lane bitmask strip
      const lanesY = legendY + legendH + 14;
      const laneH = U.clamp(h * 0.17, 36, 56);
      const laneGap = w < 480 ? 2 : 3;
      const cellW = (innerW - laneGap * 31) / 32;

      for (let i = 0; i < 32; i++) {
        const lx = padX + i * (cellW + laneGap);
        const isA = res.laneMaskA[i] === 1;
        ctx.fillStyle = isA ? pal.teal : pal.amber;
        ctx.fillRect(lx, lanesY, Math.max(2, cellW), laneH);
      }

      // Thread indices
      const ticks = [0, 8, 16, 24, 31];
      const tickY = lanesY + laneH + 14;
      ticks.forEach(function (idx) {
        const lx = padX + idx * (cellW + laneGap) + cellW * 0.5;
        drawClampedText(ctx, 'T' + idx, lx, tickY, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: idx === 0 ? 'left' : (idx === 31 ? 'right' : 'center'),
          minX: padX,
          maxX: w - padX
        });
      });

      // Divider into Serialized Execution Passes
      const divY = tickY + 20;
      U.drawDivider(ctx, padX, divY, w - padX, divY, pal);

      const passHeadY = divY + 18;
      drawClampedText(
        ctx,
        res.divergent ? 'Split Execution: 2 Serial Passes' : 'Lockstep Execution: 1 Fast Pass',
        padX,
        passHeadY,
        {
          font: U.FONT_SANS_BOLD,
          color: pal.inkStrong,
          align: 'left',
          minX: padX,
          maxX: w - padX
        }
      );

      const passTopY = passHeadY + 20;
      const passAvailH = Math.max(54, h - passTopY - 20);
      const fracA = res.activeLanesA / 32;
      const fracB = res.activeLanesB / 32;
      const labelW = w < 460 ? 64 : 82;
      const barX = padX + labelW;
      const barW = Math.max(80, innerW - labelW);

      if (res.divergent) {
        const gapPasses = 12;
        const barH = U.clamp((passAvailH - gapPasses) * 0.5, 24, 42);

        // Pass 1: Path A active, Path B paused
        drawClampedText(ctx, 'Pass 1', padX, passTopY + barH * 0.5, {
          font: U.FONT_MONO_BOLD,
          color: pal.teal,
          align: 'left',
          minX: padX,
          maxX: barX - 6
        });
        ctx.fillStyle = pal.surface2;
        ctx.fillRect(barX, passTopY, barW, barH);
        ctx.fillStyle = pal.teal;
        ctx.fillRect(barX, passTopY, barW * fracA, barH);
        drawHatchRect(ctx, barX + barW * fracA, passTopY, barW * fracB, barH, U.withAlpha(pal.border, 0.85), 8);
        ctx.strokeStyle = pal.border;
        ctx.strokeRect(barX + 0.5, passTopY + 0.5, barW - 1, barH - 1);

        const p1Str = 'Path A (' + res.activeLanesA + '/32)';
        ctx.save();
        ctx.font = U.FONT_MONO_BOLD;
        if (barW * fracA >= ctx.measureText(p1Str).width + 14) {
          ctx.fillStyle = contrastInk(pal.teal);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p1Str, barX + barW * fracA * 0.5, passTopY + barH * 0.5 + 0.5);
        }
        ctx.restore();

        // Pass 2: Path A paused, Path B active
        const p2Y = passTopY + barH + gapPasses;
        drawClampedText(ctx, 'Pass 2', padX, p2Y + barH * 0.5, {
          font: U.FONT_MONO_BOLD,
          color: pal.amber,
          align: 'left',
          minX: padX,
          maxX: barX - 6
        });
        ctx.fillStyle = pal.surface2;
        ctx.fillRect(barX, p2Y, barW, barH);
        drawHatchRect(ctx, barX, p2Y, barW * fracA, barH, U.withAlpha(pal.border, 0.85), 8);
        ctx.fillStyle = pal.amber;
        ctx.fillRect(barX + barW * fracA, p2Y, barW * fracB, barH);
        ctx.strokeStyle = pal.border;
        ctx.strokeRect(barX + 0.5, p2Y + 0.5, barW - 1, barH - 1);

        const p2Str = 'Path B (' + res.activeLanesB + '/32)';
        ctx.save();
        ctx.font = U.FONT_MONO_BOLD;
        if (barW * fracB >= ctx.measureText(p2Str).width + 14) {
          ctx.fillStyle = contrastInk(pal.amber);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p2Str, barX + barW * fracA + barW * fracB * 0.5, p2Y + barH * 0.5 + 0.5);
        }
        ctx.restore();
      } else {
        const barH = U.clamp(passAvailH * 0.55, 34, 48);
        const barY = passTopY + (passAvailH - barH) * 0.35;
        const activeCol = res.activeLanesA === 32 ? pal.teal : pal.amber;
        drawClampedText(ctx, '1 Pass', padX, barY + barH * 0.5, {
          font: U.FONT_MONO_BOLD,
          color: activeCol,
          align: 'left',
          minX: padX,
          maxX: barX - 6
        });
        ctx.fillStyle = activeCol;
        ctx.fillRect(barX, barY, barW, barH);
        const fullText = w >= 480 ? 'All 32 threads active together (100%)' : 'All 32 threads active (100%)';
        drawClampedText(ctx, fullText, barX + barW * 0.5, barY + barH * 0.5, {
          font: U.FONT_SANS_BOLD,
          color: contrastInk(activeCol),
          align: 'center',
          minX: barX + 8,
          maxX: barX + barW - 8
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
   * 5. warp-scheduler-lab (Switching Thread Teams to Hide Memory Wait)
   * ========================================================================== */

  U.registerLab('warp-scheduler-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'issueUtil', label: 'Busy Core %', value: '--' },
        { id: 'warpsReq', label: 'Teams Needed', value: '--' },
        { id: 'hideRatio', label: 'Wait Coverage', value: '--' }
      ],
      sliders: [
        {
          id: 'residentWarps',
          label: 'Active Teams',
          min: 1,
          max: 32,
          step: 1,
          value: 8,
          format: function (v) { return String(v); }
        },
        {
          id: 'memLatency',
          label: 'Memory wait',
          min: 20,
          max: 400,
          step: 10,
          value: 80,
          format: function (v) { return v + ' cyc'; }
        }
      ]
    });

    const state = {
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
    bindSlider('residentWarps', 'residentWarps');
    bindSlider('memLatency', 'memLatency');

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 340, { breakpoint: 500, minH: 380 });
      const simCycles = fit && fit.w < 480 ? 44 : 64;
      const res = M.simulateWarpExecution({
        branchProb: 0,
        residentWarps: state.residentWarps,
        memLatencyCycles: state.memLatency,
        numCycles: simCycles
      });

      const hideRatio = state.residentWarps / Math.max(1, res.warpsNeededToHideLatency);
      dom.readouts.issueUtil.val.textContent = U.fmt(res.littlesLawUtilization * 100, 1) + '%';
      dom.readouts.warpsReq.val.textContent = String(res.warpsNeededToHideLatency);
      dom.readouts.hideRatio.val.textContent = U.fmt(hideRatio, 2) + 'x';

      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 20;
      const padT = 14;
      const innerW = w - padX * 2;

      const titleText = w >= 480
        ? 'Switching Thread Teams to Hide Memory Wait'
        : 'Hide Memory Wait by Switching Teams';
      drawClampedText(ctx, truncateText(ctx, titleText, innerW, U.FONT_SANS_BOLD), padX, padT + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: w - padX
      });

      const legendY = padT + 24;
      const legendItems = [
        { label: 'Working', color: pal.teal },
        { label: 'Mem Fetch', color: pal.blue },
        { label: 'Ready', color: U.withAlpha(pal.teal, 0.28), stroke: pal.teal },
        { label: 'Waiting', color: U.withAlpha(pal.cardinal, isLight ? 0.34 : 0.40), stroke: pal.cardinal }
      ];
      const legendH = drawLegendRow(ctx, legendItems, padX, legendY, innerW, pal, { itemGap: 16 });

      const timelineTop = legendY + legendH + 10;
      const lawBlockH = 42;
      const axisTickH = 22;
      const timelineBot = h - lawBlockH - axisTickH - 10;
      const labelColW = w < 460 ? 54 : 68;
      const gridX = padX + labelColW;
      const gridW = Math.max(90, innerW - labelColW);
      const cycW = gridW / res.numCycles;

      // Guarantee >= 22px vertical pitch per row for 15px mono labels
      const maxSlots = Math.max(2, Math.floor((timelineBot - timelineTop) / 22));
      const maxVisibleWarps = Math.min(res.residentWarps, Math.max(1, Math.min(6, maxSlots - 1)));
      const totalRows = 1 + maxVisibleWarps;
      const rowPitch = Math.max(22, (timelineBot - timelineTop) / totalRows);
      const cellH = U.clamp(rowPitch - 5, 13, 21);

      function stateColor(st) {
        if (st === 'active') return pal.teal;
        if (st === 'issue') return pal.blue;
        if (st === 'ready') return U.withAlpha(pal.teal, 0.25);
        return U.withAlpha(pal.cardinal, isLight ? 0.26 : 0.32);
      }

      // Row 0: Combined GPU Core Issue Slot
      const smY = timelineTop + (rowPitch - cellH) * 0.5;
      drawClampedText(ctx, 'Core', padX, smY + cellH * 0.5, {
        font: U.FONT_MONO_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: gridX - 8
      });
      for (let c = 0; c < res.numCycles; c++) {
        const entry = res.smIssueTimeline[c];
        const x = gridX + c * cycW;
        ctx.fillStyle = stateColor(entry.state);
        ctx.fillRect(x, smY, Math.max(1.5, cycW - 1), cellH);
      }
      ctx.strokeStyle = pal.axis;
      ctx.strokeRect(gridX + 0.5, smY + 0.5, gridW - 1, cellH - 1);

      // Individual Thread-Team Rows T0..Tk
      for (let wi = 0; wi < maxVisibleWarps; wi++) {
        const ry = timelineTop + (wi + 1) * rowPitch + (rowPitch - cellH) * 0.5;
        const isLastWithMore = wi === maxVisibleWarps - 1 && res.residentWarps > maxVisibleWarps;
        const rowLabel = isLastWithMore ? '+' + (res.residentWarps - maxVisibleWarps + 1) + 'T' : 'T' + wi;
        drawClampedText(ctx, rowLabel, padX, ry + cellH * 0.5, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'left',
          minX: padX,
          maxX: gridX - 8
        });

        const rowData = res.timeline[wi];
        for (let c = 0; c < res.numCycles; c++) {
          const x = gridX + c * cycW;
          ctx.fillStyle = stateColor(rowData[c]);
          ctx.fillRect(x, ry, Math.max(1.5, cycW - 1), cellH);
        }
      }

      // Cycle tick marks along bottom of timeline
      const tickY = timelineTop + totalRows * rowPitch + 10;
      const tickFracs = [0, 0.25, 0.5, 0.75, 1];
      tickFracs.forEach(function (f) {
        const cycIdx = Math.round(f * res.numCycles);
        const tx = gridX + f * gridW;
        drawClampedText(ctx, 't=' + cycIdx, tx, tickY, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: f === 0 ? 'left' : (f === 1 ? 'right' : 'center'),
          minX: gridX,
          maxX: gridX + gridW
        });
      });

      // Bottom Little's Law Latency-Hiding Gauge
      const meterY = h - 36;
      const meterH = 26;
      const meterLabelW = w < 460 ? 92 : 122;
      const meterX = padX + meterLabelW;
      const meterW = Math.max(80, innerW - meterLabelW);
      const covFrac = U.clamp(res.littlesLawUtilization, 0, 1);
      const hidden = state.residentWarps >= res.warpsNeededToHideLatency;
      const covCol = hidden ? pal.teal : (covFrac >= 0.55 ? pal.amber : pal.cardinal);

      drawClampedText(ctx, "Little's Law", padX, meterY + meterH * 0.5, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: meterX - 8
      });

      U.drawRect(ctx, meterX, meterY, meterW, meterH, {
        r: 2,
        fill: pal.surface,
        stroke: pal.border,
        lineWidth: 1
      });
      ctx.fillStyle = U.withAlpha(covCol, isLight ? 0.22 : 0.30);
      ctx.fillRect(meterX + 1, meterY + 1, Math.max(0, (meterW - 2) * covFrac), meterH - 2);
      ctx.fillStyle = covCol;
      ctx.fillRect(meterX + 1, meterY + meterH - 4, Math.max(0, (meterW - 2) * covFrac), 3);

      const meterText = 'Teams: ' + state.residentWarps + ' / ' + res.warpsNeededToHideLatency + ' needed (' + Math.round(covFrac * 100) + '%)';
      drawClampedText(ctx, truncateText(ctx, meterText, meterW - 14, U.FONT_MONO_BOLD), meterX + meterW * 0.5, meterY + meterH * 0.5, {
        font: U.FONT_MONO_BOLD,
        color: pal.inkStrong,
        align: 'center',
        minX: meterX + 8,
        maxX: meterX + meterW - 8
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
   * 6. occupancy-ceilings-lab (Core Workspace Limits)
   * ========================================================================== */

  U.registerLab('occupancy-ceilings-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'occ', label: 'Core Usage', value: '--' },
        { id: 'warps', label: 'Active Teams', value: '--' },
        { id: 'limiter', label: 'Bottleneck', value: '--' }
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
          label: 'Regs / thread',
          min: 16,
          max: 256,
          step: 8,
          value: 64,
          format: function (v) { return String(v); }
        }
      ]
    });

    const state = {
      threadsPerBlock: 256,
      regsPerThread: 64,
      smemKB: 32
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
    bindSlider('threads', 'threadsPerBlock');
    bindSlider('regs', 'regsPerThread');

    function friendlyLimiterName(lim) {
      if (lim === 'Registers') return 'Regs (Desk)';
      if (lim === 'Shared Mem') return 'SRAM (Board)';
      if (lim === 'Block Limit') return 'Block Slots';
      return 'Thread Slots';
    }

    function draw() {
      const res = M.computeOccupancy({
        smProfile: 'h100',
        threadsPerBlock: state.threadsPerBlock,
        regsPerThread: state.regsPerThread,
        smemKB: state.smemKB
      });

      dom.readouts.occ.val.textContent = U.fmt(res.occupancyPct, 1) + '%';
      dom.readouts.warps.val.textContent = res.activeWarps + ' / ' + res.maxWarps;
      dom.readouts.limiter.val.textContent = friendlyLimiterName(res.limiter);

      const fit = U.resizeCanvas(dom.canvas, 320, { breakpoint: 480, minH: 350 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 22;
      const padT = 18;
      const padB = 34;
      const innerW = w - padX * 2;
      const smProf = M.HARDWARE_SPECS.h100.smProfile;

      const hdrText = w >= 480
        ? 'Core Workspace Limits (H100 Core, 32 KB SRAM / block)'
        : 'Core Workspace Limits (H100)';
      drawClampedText(ctx, truncateText(ctx, hdrText, innerW, U.FONT_SANS_BOLD), padX, padT + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: w - padX
      });

      const gauges = [
        { key: 'Threads', label: 'Thread Slots', blocks: res.blocksByThreads, detail: res.blocksByThreads + ' blk' },
        { key: 'Registers', label: 'Regs (Desk)', blocks: res.blocksByRegs, detail: res.blocksByRegs + ' blk' },
        { key: 'Shared Mem', label: w >= 470 ? 'SRAM (Whiteboard)' : 'SRAM (Board)', blocks: res.blocksBySmem, detail: res.blocksBySmem + ' blk' },
        { key: 'Block Limit', label: 'Block Slots', blocks: res.blocksByMax, detail: smProf.maxBlocks + ' max' }
      ];

      const gTop = padT + 34;
      const gBot = h - padB - 10;
      const gRowH = (gBot - gTop) / gauges.length;
      const barH = U.clamp(gRowH - 16, 22, 42);
      const labelW = w < 470 ? 116 : 158;
      const rightColW = w < 470 ? 78 : 118;
      const barX = padX + labelW;
      const barW = Math.max(70, innerW - labelW - rightColW - 10);

      // Subtle vertical team ticks at 0, 16, 32, 48, 64
      const warpTicks = [0, 16, 32, 48, 64];
      ctx.save();
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      warpTicks.forEach(function (wt) {
        const tx = barX + (wt / res.maxWarps) * barW;
        ctx.beginPath();
        ctx.moveTo(tx, gTop);
        ctx.lineTo(tx, gBot);
        ctx.stroke();
      });
      ctx.restore();

      gauges.forEach(function (g, idx) {
        const cy = gTop + idx * gRowH + gRowH * 0.5;
        const by = cy - barH * 0.5;
        const isLim = res.limiter === g.key;
        const capWarps = Math.min(res.maxWarps, g.blocks * res.warpsPerBlock);
        const frac = U.clamp(capWarps / res.maxWarps, 0, 1);

        drawClampedText(ctx, truncateText(ctx, g.label, labelW - 8, isLim ? U.FONT_SANS_BOLD : U.FONT_SANS), padX, cy, {
          font: isLim ? U.FONT_SANS_BOLD : U.FONT_SANS,
          color: isLim ? pal.cardinal : pal.text,
          align: 'left',
          minX: padX,
          maxX: barX - 8
        });

        U.drawRect(ctx, barX, by, barW, barH, {
          r: 2,
          fill: pal.surface,
          stroke: isLim ? pal.cardinal : pal.border,
          lineWidth: isLim ? 1.6 : 1
        });

        const fillW = Math.max(0, (barW - 2) * frac);
        const fillCol = isLim ? pal.cardinal : pal.teal;
        if (fillW > 0.5) {
          ctx.fillStyle = U.withAlpha(fillCol, isLim ? (isLight ? 0.86 : 0.90) : (isLight ? 0.34 : 0.38));
          ctx.fillRect(barX + 1, by + 1, fillW, barH - 2);
        }

        const tagText = isLim ? 'BOTTLENECK' : (capWarps + ' teams');
        ctx.save();
        ctx.font = U.FONT_MONO_BOLD;
        const tagW = ctx.measureText(tagText).width;
        if (fillW >= tagW + 14) {
          ctx.fillStyle = isLim ? contrastInk(pal.cardinal) : pal.inkStrong;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(tagText, barX + 10, cy + 0.5);
        }
        ctx.restore();

        const rightStr = w < 470 ? g.detail : (g.detail + ' (' + capWarps + 't)');
        drawClampedText(ctx, rightStr, w - padX, cy, {
          font: isLim ? U.FONT_MONO_BOLD : U.FONT_MONO,
          color: isLim ? pal.cardinal : pal.textMuted,
          align: 'right',
          minX: barX + barW + 6,
          maxX: w - padX
        });
      });

      // Vertical dashed cutoff at effective activeWarps
      const activeX = barX + barW * U.clamp(res.activeWarps / res.maxWarps, 0, 1);
      U.drawDashed(ctx, activeX, gTop - 4, activeX, gBot + 4, pal.cardinal, [5, 4], 1.8);

      // X-axis team scale labels
      warpTicks.forEach(function (wt) {
        const tx = barX + (wt / res.maxWarps) * barW;
        const lbl = wt === 64 ? '64 teams' : String(wt);
        drawClampedText(ctx, lbl, tx, gBot + 16, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: wt === 0 ? 'left' : (wt === 64 ? 'right' : 'center'),
          minX: barX,
          maxX: barX + barW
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

  /* ==========================================================================
   * 7. occupancy-grid-lab (64 Thread-Team Slots per GPU Core)
   * ========================================================================== */

  U.registerLab('occupancy-grid-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'blocks', label: 'Active Blocks', value: '--' },
        { id: 'warps', label: 'Active Teams', value: '--' },
        { id: 'smemUsed', label: 'SRAM Used', value: '--' }
      ],
      sliders: [
        {
          id: 'smem',
          label: 'Shared SRAM KB',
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
      smemKB: 32
    };

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'h100', label: 'H100 Core (228 KB)' },
        { id: 'a100', label: 'A100 Core (164 KB)' }
      ],
      state.profile,
      function (id) {
        state.profile = id;
        draw();
      }
    );

    dom.sliders.smem.input.addEventListener('input', function () {
      state.smemKB = Number(dom.sliders.smem.input.value);
      dom.sliders.smem.valEl.textContent = dom.sliders.smem.spec.format(state.smemKB);
      draw();
    });

    function friendlyGridLimiter(lim) {
      if (lim === 'Registers') return 'Regs (Desk)';
      if (lim === 'Shared Mem') return 'SRAM (Whiteboard)';
      if (lim === 'Block Limit') return 'Block Slots';
      return 'Thread Slots';
    }

    function draw() {
      const hwSpec = M.HARDWARE_SPECS[state.profile] || M.HARDWARE_SPECS.h100;
      const maxSmemKB = hwSpec.smProfile.maxSmemKB;

      const res = M.computeOccupancy({
        smProfile: state.profile,
        threadsPerBlock: 256,
        regsPerThread: 64,
        smemKB: state.smemKB
      });

      const usedKB = res.activeBlocks * state.smemKB;
      dom.readouts.blocks.val.textContent = String(res.activeBlocks);
      dom.readouts.warps.val.textContent = res.activeWarps + ' / ' + res.maxWarps;
      dom.readouts.smemUsed.val.textContent = usedKB + ' / ' + maxSmemKB + ' KB';

      const fit = U.resizeCanvas(dom.canvas, 310, { breakpoint: 480, minH: 340 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 22;
      const padT = 18;
      const innerW = w - padX * 2;

      const rightInfo = w >= 520 ? hwSpec.shortName + ' (256 thr, 64 reg)' : (hwSpec.shortName + ' 256T');
      const rightW = drawClampedText(ctx, rightInfo, w - padX, padT + 8, {
        font: U.FONT_MONO,
        color: pal.textMuted,
        align: 'right',
        minX: padX + 140,
        maxX: w - padX
      });
      const leftMaxW = Math.max(90, innerW - rightW - 10);
      const titleStr = w >= 480 ? '64 Thread-Team Slots per GPU Core' : '64 Team Slots per Core';
      drawClampedText(ctx, truncateText(ctx, titleStr, leftMaxW, U.FONT_SANS_BOLD), padX, padT + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: padX + leftMaxW
      });

      const legendY = padT + 26;
      const legendH = drawLegendRow(
        ctx,
        [
          { label: 'Even Blocks (B0, B2)', color: pal.teal },
          { label: 'Odd Blocks (B1, B3)', color: pal.blue },
          { label: 'Empty Slots', color: pal.surface, stroke: pal.border }
        ],
        padX,
        legendY,
        innerW,
        pal,
        { itemGap: 16 }
      );

      // Spacious 4 x 16 SM sub-partition grid
      const cols = 16;
      const rows = 4;
      const spLabelW = 48;
      const gridX = padX + spLabelW;
      const gridY = legendY + legendH + 14;
      const footH = 34;
      const gridW = innerW - spLabelW;
      const gridH = Math.max(120, h - gridY - footH - 10);
      const gapX = w < 480 ? 3 : 5;
      const gapY = 8;
      const slotW = (gridW - gapX * (cols - 1)) / cols;
      const slotH = U.clamp((gridH - gapY * (rows - 1)) / rows, 24, 52);
      const totalGridH = rows * slotH + (rows - 1) * gapY;
      const startGridY = gridY + Math.max(0, (gridH - totalGridH) * 0.45);

      for (let r = 0; r < rows; r++) {
        const sy = startGridY + r * (slotH + gapY);
        drawClampedText(ctx, 'Q' + r, padX, sy + slotH * 0.5, {
          font: U.FONT_MONO_BOLD,
          color: pal.textMuted,
          align: 'left',
          minX: padX,
          maxX: gridX - 8
        });

        for (let c = 0; c < cols; c++) {
          const warpIdx = r * cols + c;
          const sx = gridX + c * (slotW + gapX);
          const isActive = warpIdx < res.activeWarps;

          if (isActive) {
            const blockIdx = Math.floor(warpIdx / Math.max(1, res.warpsPerBlock));
            const bCol = (blockIdx % 2 === 0) ? pal.teal : pal.blue;
            U.drawRect(ctx, sx, sy, slotW, slotH, {
              r: 2,
              fill: U.withAlpha(bCol, isLight ? 0.82 : 0.86),
              stroke: bCol,
              lineWidth: 1
            });

            // Label first team of each active block if slot is wide enough
            if (warpIdx % res.warpsPerBlock === 0 && slotW >= 24) {
              drawClampedText(ctx, 'B' + blockIdx, sx + slotW * 0.5, sy + slotH * 0.5, {
                font: U.FONT_MONO_BOLD,
                color: contrastInk(bCol),
                align: 'center',
                minX: sx,
                maxX: sx + slotW
              });
            }
          } else {
            U.drawRect(ctx, sx, sy, slotW, slotH, {
              r: 2,
              fill: pal.surface,
              stroke: pal.border,
              lineWidth: 1
            });
          }
        }
      }

      // Clean footer status line
      const limCol = res.limiter === 'Shared Mem' ? pal.cardinal : pal.textMuted;
      const footStr = 'Bottleneck: ' + friendlyGridLimiter(res.limiter) + '  |  Core Usage: ' + U.fmt(res.occupancyPct, 1) + '%';
      drawClampedText(ctx, truncateText(ctx, footStr, innerW, U.FONT_MONO), w * 0.5, h - 18, {
        font: U.FONT_MONO,
        color: limCol,
        align: 'center',
        minX: padX,
        maxX: w - padX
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
   * 8. systolic-wave-lab (Spacious 4x4 Weight-Stationary Systolic Grid Wave)
   * ========================================================================== */

  U.registerLab('systolic-wave-lab', function (mountEl, api) {
    const sim = M.simulateSystolicMatmul(4, 4, 'weight-stationary');
    const N = sim.N;
    const maxCyc = sim.totalCycles - 1;

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'cycle', label: 'Step', value: '--' },
        { id: 'activePes', label: 'Active Cells', value: '--' },
        { id: 'wavefront', label: 'Stage', value: '--' }
      ],
      sliders: [
        {
          id: 'cycle',
          label: 'Time Step',
          min: 0,
          max: maxCyc,
          step: 1,
          value: 3,
          format: function (v) { return v + ' / ' + maxCyc; }
        }
      ]
    });
    if (dom.stage) {
      dom.stage.style.minHeight = '328px';
    }

    const state = {
      cycle: 3,
      playing: true,
      accumSec: 0,
      stopLoop: null
    };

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
      dom.sliders.cycle.valEl.textContent = '0 / ' + maxCyc;
      draw();
    });

    function setPlaying(next) {
      state.playing = Boolean(next);
      playBtn.textContent = state.playing ? 'Pause' : 'Play';
      playBtn.classList.toggle('is-active', state.playing);
      if (state.playing) startAnim();
      else stopAnim();
    }

    dom.sliders.cycle.input.addEventListener('input', function () {
      state.cycle = U.clamp(Number(dom.sliders.cycle.input.value), 0, maxCyc);
      dom.sliders.cycle.valEl.textContent = state.cycle + ' / ' + maxCyc;
      if (state.playing) setPlaying(false);
      draw();
    });

    function phaseLabel(cyc, activeCount) {
      if (activeCount === 0) return 'Complete';
      if (cyc < N - 1) return 'Fill';
      if (cyc <= N + sim.M - 2) return 'Steady';
      return 'Drain';
    }

    function draw() {
      const cyc = U.clamp(state.cycle, 0, maxCyc);
      const snap = sim.snapshots[cyc];

      dom.readouts.cycle.val.textContent = cyc + ' / ' + maxCyc;
      dom.readouts.activePes.val.textContent = snap.activeCount + ' / ' + (N * N);
      dom.readouts.wavefront.val.textContent = phaseLabel(cyc, snap.activeCount);

      const fit = U.resizeCanvas(dom.canvas, 328, { breakpoint: 500, minH: 360 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const compact = h < 360;
      const padX = 20;
      const padT = compact ? 10 : 14;
      const padB = compact ? 8 : 14;
      const innerW = w - padX * 2;

      const legendH = drawLegendRow(
        ctx,
        [
          { label: 'A flows east', color: pal.teal },
          { label: 'Sum flows south', color: pal.amber },
          { label: 'Fixed weight w', color: pal.surface2, stroke: pal.border }
        ],
        padX,
        padT,
        innerW,
        pal,
        { itemGap: 16 }
      );

      // Center spacious 4x4 PE matrix across canvas, guaranteeing all 4 rows + bottom C labels fit
      const leftFeedW = w < 460 ? 54 : 68;
      const topFeedH = compact ? 26 : 32;
      const botDrainH = compact ? 28 : 32;
      const legendGap = compact ? 4 : 10;
      const availW = Math.max(140, innerW - leftFeedW - 12);
      const availH = Math.max(140, h - (padT + legendH + legendGap) - topFeedH - botDrainH - padB);
      const peGapX = w < 460 ? 12 : 18;
      const peGapY = compact ? 10 : 16;
      const maxCellW = (availW - peGapX * (N - 1)) / N;
      const maxCellH = (availH - peGapY * (N - 1)) / N;
      const cellH = U.clamp(Math.floor(maxCellH), 38, 76);
      const cellW = U.clamp(Math.floor(Math.min(maxCellW, Math.max(cellH, 64))), 44, 78);
      const gridW = cellW * N + peGapX * (N - 1);
      const gridH = cellH * N + peGapY * (N - 1);

      const totalBlockW = leftFeedW + gridW;
      const gx0 = padX + Math.max(leftFeedW, (innerW - totalBlockW) * 0.5 + leftFeedW);
      const gy0 = padT + legendH + legendGap + topFeedH + Math.max(0, (availH - gridH) * 0.5);

      // Left skewed activation A stream
      drawClampedText(ctx, 'A ->', gx0 - leftFeedW * 0.55, gy0 - 14, {
        font: U.FONT_MONO_BOLD,
        color: pal.teal,
        align: 'center',
        minX: padX,
        maxX: gx0 - 4
      });

      for (let r = 0; r < N; r++) {
        const cy = gy0 + r * (cellH + peGapY) + cellH * 0.5;
        const inp = snap.leftInputs[r];
        const boxW = Math.min(40, leftFeedW - 18);
        const boxH = Math.min(30, cellH - 8);
        const bx = gx0 - leftFeedW + 2;

        if (inp) {
          U.drawRect(ctx, bx, cy - boxH * 0.5, boxW, boxH, {
            r: 2,
            fill: U.withAlpha(pal.teal, isLight ? 0.18 : 0.24),
            stroke: pal.teal,
            lineWidth: 1.4
          });
          drawClampedText(ctx, String(inp.value), bx + boxW * 0.5, cy, {
            font: U.FONT_MONO_BOLD,
            color: pal.inkStrong,
            align: 'center',
            minX: bx,
            maxX: bx + boxW
          });
          U.drawArrow(ctx, bx + boxW + 2, cy, gx0 - 3, cy, pal.teal, 2.0, 7);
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

      // Top zero partial-sum stream
      for (let c = 0; c < N; c++) {
        const cx = gx0 + c * (cellW + peGapX) + cellW * 0.5;
        const topY = gy0 - topFeedH + 2;
        drawClampedText(ctx, '0', cx, topY + 6, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'center',
          minX: gx0,
          maxX: gx0 + gridW
        });
        U.drawArrow(ctx, cx, topY + 13, cx, gy0 - 3, U.withAlpha(pal.amber, 0.7), 1.5, 5.5);
      }

      // PE Grid + directional inter-PE arrows
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const pe = snap.pes[r][c];
          const px = gx0 + c * (cellW + peGapX);
          const py = gy0 + r * (cellH + peGapY);
          const cx = px + cellW * 0.5;
          const cy = py + cellH * 0.5;

          if (c < N - 1) {
            U.drawArrow(
              ctx,
              px + cellW + 2,
              cy,
              px + cellW + peGapX - 2,
              cy,
              pe.active ? pal.teal : U.withAlpha(pal.border, 0.75),
              pe.active ? 2.0 : 1,
              Math.min(7, peGapX * 0.55)
            );
          }
          if (r < N - 1) {
            U.drawArrow(
              ctx,
              cx,
              py + cellH + 2,
              cx,
              py + cellH + peGapY - 2,
              pe.active ? pal.amber : U.withAlpha(pal.border, 0.75),
              pe.active ? 2.0 : 1,
              Math.min(6, peGapY * 0.55)
            );
          }

          U.drawRect(ctx, px, py, cellW, cellH, {
            r: 2,
            fill: pe.active ? U.withAlpha(pal.teal, isLight ? 0.16 : 0.22) : pal.surface,
            stroke: pe.active ? pal.teal : pal.border,
            lineWidth: pe.active ? 2 : 1
          });

          // Stationary weight on upper line, live partial sum on lower line
          drawClampedText(ctx, 'w=' + pe.bVal, cx, py + cellH * 0.30, {
            font: U.FONT_MONO,
            color: pe.active ? pal.inkStrong : pal.textMuted,
            align: 'center',
            minX: px + 2,
            maxX: px + cellW - 2
          });

          if (pe.active && pe.partialSum !== null) {
            drawClampedText(ctx, '=' + pe.partialSum, cx, py + cellH * 0.72, {
              font: U.FONT_MONO_BOLD,
              color: pal.amber,
              align: 'center',
              minX: px + 2,
              maxX: px + cellW - 2
            });
          }
        }
      }

      // Bottom draining outputs C (always cleanly below row 4)
      const drainArrowEnd = gy0 + gridH + 12;
      const drainTextY = gy0 + gridH + 22;
      for (let c = 0; c < N; c++) {
        const cx = gx0 + c * (cellW + peGapX) + cellW * 0.5;
        const botPe = snap.pes[N - 1][c];
        if (botPe.active && botPe.partialSum !== null) {
          U.drawArrow(ctx, cx, gy0 + gridH + 2, cx, drainArrowEnd, pal.amber, 2.0, 5.5);
          drawClampedText(ctx, 'C=' + botPe.partialSum, cx, drainTextY, {
            font: U.FONT_MONO_BOLD,
            color: pal.amber,
            align: 'center',
            minX: gx0 - 10,
            maxX: gx0 + gridW + 10
          });
        }
      }
    }

    function tick(dt) {
      if (!state.playing) return;
      state.accumSec += dt;
      const period = state.cycle === maxCyc ? 1.4 : 0.9;
      if (state.accumSec >= period) {
        state.accumSec = 0;
        state.cycle = (state.cycle + 1) % sim.totalCycles;
        dom.sliders.cycle.input.value = String(state.cycle);
        dom.sliders.cycle.valEl.textContent = state.cycle + ' / ' + maxCyc;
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
   * 9. systolic-reuse-lab (Grid Reuse & Fill Steps)
   * ========================================================================== */

  U.registerLab('systolic-reuse-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'reuse', label: 'Reuse per Load', value: '--' },
        { id: 'fill', label: 'Fill Steps', value: '--' },
        { id: 'util', label: 'Busy Grid %', value: '--' }
      ],
      sliders: [
        {
          id: 'sizeN',
          label: 'Grid size N',
          min: 4,
          max: 128,
          step: 4,
          value: 64,
          format: function (v) { return v + 'x' + v; }
        }
      ]
    });

    const state = {
      dataflow: 'weight-stationary',
      N: 64
    };

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'weight-stationary', label: 'Weights Fixed' },
        { id: 'output-stationary', label: 'Outputs Fixed' }
      ],
      state.dataflow,
      function (id) {
        state.dataflow = id;
        draw();
      }
    );

    dom.sliders.sizeN.input.addEventListener('input', function () {
      state.N = Number(dom.sliders.sizeN.input.value);
      dom.sliders.sizeN.valEl.textContent = dom.sliders.sizeN.spec.format(state.N);
      draw();
    });

    function draw() {
      const M_batch = 128;
      const bpe = 2; // BF16
      const N = state.N;
      const reuseI = N / bpe;
      const fillCycles = N - 1;
      const totalCycles = 2 * N + M_batch - 1;
      const utilPct = (M_batch / totalCycles) * 100;

      // Exact micro-simulation verification for active dataflow
      const microSim = M.simulateSystolicMatmul(4, 4, state.dataflow);

      dom.readouts.reuse.val.textContent = U.fmt(reuseI, 1) + ' F/B';
      dom.readouts.fill.val.textContent = fillCycles + ' steps';
      dom.readouts.util.val.textContent = U.fmt(utilPct, 1) + '%';

      const fit = U.resizeCanvas(dom.canvas, 340, { breakpoint: 500, minH: 375 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padL = 62;
      const padR = 62;
      const padT = 14;
      const padB = 46;
      const innerW = w - 40;

      const utilCol = state.dataflow === 'weight-stationary' ? pal.teal : pal.blue;
      const modeTag = state.dataflow === 'weight-stationary'
        ? 'Weights Fixed | C=A*B verified (' + microSim.totalMacs + ' ops, err ' + microSim.maxAbsError + ')'
        : 'Outputs Fixed | C=A*B verified (' + microSim.totalMacs + ' ops, err ' + microSim.maxAbsError + ')';

      drawClampedText(ctx, 'Grid Reuse & Fill Steps', 20, padT + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: 20,
        maxX: w - 20
      });

      const legendY = padT + 24;
      const legendH = drawLegendRow(
        ctx,
        [
          { label: 'Busy Grid % (M=128)', color: utilCol },
          { label: 'Reuse per Load (N/2)', color: pal.cardinal }
        ],
        20,
        legendY,
        innerW,
        pal,
        { itemGap: 18 }
      );

      const box = {
        x: padL,
        y: legendY + legendH + 22,
        w: Math.max(120, w - padL - padR),
        h: Math.max(116, h - (legendY + legendH + 22) - padB)
      };

      const nMin = 4;
      const nMax = 128;
      const maxReuse = 64;

      function mapX(nVal) {
        return box.x + U.clamp((nVal - nMin) / (nMax - nMin), 0, 1) * box.w;
      }
      function mapUtilY(pct) {
        return box.y + (1 - U.clamp(pct / 100, 0, 1)) * box.h;
      }
      function mapReuseY(iVal) {
        return box.y + (1 - U.clamp(iVal / maxReuse, 0, 1)) * box.h;
      }

      // Clean 4x4 grid
      const xTicks = [4, 32, 64, 96, 128];
      const xFracs = xTicks.map(function (v) { return (v - nMin) / (nMax - nMin); });
      const yFracs = [0, 0.25, 0.5, 0.75, 1];

      U.drawGrid(ctx, box, {
        pal: pal,
        xFracs: xFracs,
        yFracs: yFracs,
        showAxes: true,
        boxed: true
      });

      // Mode annotation cleanly inside top-center above box
      drawClampedText(ctx, truncateText(ctx, modeTag, box.w, U.FONT_MONO), box.x + box.w * 0.5, box.y - 11, {
        font: U.FONT_MONO,
        color: pal.textMuted,
        align: 'center',
        minX: box.x,
        maxX: box.x + box.w
      });

      // Left Y-axis ticks (Busy Grid %)
      [0, 25, 50, 75, 100].forEach(function (v) {
        const y = mapUtilY(v);
        drawClampedText(ctx, v + '%', box.x - 8, y, {
          font: U.FONT_MONO,
          color: utilCol,
          align: 'right',
          minX: 4,
          maxX: box.x - 6,
          minY: box.y,
          maxY: box.y + box.h
        });
      });

      // Right Y-axis ticks (Reuse per Load FLOP/B)
      [0, 16, 32, 48, 64].forEach(function (v) {
        const y = mapReuseY(v);
        drawClampedText(ctx, String(v), box.x + box.w + 8, y, {
          font: U.FONT_MONO,
          color: pal.cardinal,
          align: 'left',
          minX: box.x + box.w + 6,
          maxX: w - 4,
          minY: box.y,
          maxY: box.y + box.h
        });
      });

      // X-axis ticks (Grid Size N)
      xTicks.forEach(function (v) {
        drawClampedText(ctx, String(v), mapX(v), box.y + box.h + 14, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: v === 4 ? 'left' : (v === 128 ? 'right' : 'center'),
          minX: box.x,
          maxX: box.x + box.w
        });
      });

      drawClampedText(ctx, 'TPU Grid Size N (Batch M = 128, BF16)', box.x + box.w * 0.5, h - 10, {
        font: U.FONT_SANS,
        color: pal.text,
        align: 'center',
        minX: padL,
        maxX: w - padR
      });

      // Subtle shaded area under Utilization curve
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.w, box.h);
      ctx.clip();

      ctx.beginPath();
      ctx.moveTo(mapX(nMin), box.y + box.h);
      for (let nv = nMin; nv <= nMax; nv += 2) {
        const u = (M_batch / (2 * nv + M_batch - 1)) * 100;
        ctx.lineTo(mapX(nv), mapUtilY(u));
      }
      ctx.lineTo(mapX(nMax), box.y + box.h);
      ctx.closePath();
      ctx.fillStyle = U.withAlpha(utilCol, isLight ? 0.08 : 0.11);
      ctx.fill();

      // Busy Grid curve
      ctx.strokeStyle = utilCol;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let nv = nMin; nv <= nMax; nv += 2) {
        const u = (M_batch / (2 * nv + M_batch - 1)) * 100;
        const px = mapX(nv);
        const py = mapUtilY(u);
        if (nv === nMin) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Linear Reuse curve I = N/2 (cardinal)
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(mapX(nMin), mapReuseY(nMin / bpe));
      ctx.lineTo(mapX(nMax), mapReuseY(nMax / bpe));
      ctx.stroke();

      // Dashed vertical line at active N
      const curX = mapX(N);
      U.drawDashed(ctx, curX, box.y, curX, box.y + box.h, pal.axis, [5, 5], 1.4);
      ctx.restore();

      // Active curve markers
      const curUtilY = mapUtilY(utilPct);
      const curReuseY = mapReuseY(reuseI);

      U.drawRect(ctx, curX - 5, curUtilY - 5, 10, 10, {
        r: 1,
        fill: utilCol,
        stroke: pal.canvasBg,
        lineWidth: 1.5
      });
      U.drawRect(ctx, curX - 5, curReuseY - 5, 10, 10, {
        r: 1,
        fill: pal.cardinal,
        stroke: pal.canvasBg,
        lineWidth: 1.5
      });

      // Collision-free value pills placed cleanly opposite each other around curX
      const placeLeft = curX > box.x + box.w * 0.62;
      const alignDir = placeLeft ? 'right' : 'left';
      const dx = placeLeft ? -12 : 12;

      let uPillY = curUtilY;
      let rPillY = curReuseY;
      if (Math.abs(uPillY - rPillY) < 30) {
        if (uPillY <= rPillY) {
          uPillY -= 16;
          rPillY += 16;
        } else {
          rPillY -= 16;
          uPillY += 16;
        }
      }

      U.drawLabelPill(ctx, 'Busy ' + U.fmt(utilPct, 0) + '%', curX + dx, uPillY, pal, {
        font: U.FONT_MONO_BOLD,
        color: utilCol,
        bg: pal.surface,
        border: utilCol,
        align: alignDir,
        padX: 7,
        boxH: 24,
        clampTo: box,
        clampPad: 6
      });

      U.drawLabelPill(ctx, 'Reuse ' + U.fmt(reuseI, 0), curX + dx, rPillY, pal, {
        font: U.FONT_MONO_BOLD,
        color: pal.cardinal,
        bg: pal.surface,
        border: pal.cardinal,
        align: alignDir,
        padX: 7,
        boxH: 24,
        clampTo: box,
        clampPad: 6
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
   * 10. tile-padding-lab (Tile Size & Wasted Padding: GPU 16x16 vs. TPU 128x128)
   * ========================================================================== */

  U.registerLab('tile-padding-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'gpuEff', label: 'GPU Useful %', value: '--' },
        { id: 'tpuEff', label: 'TPU Useful %', value: '--' },
        { id: 'tpuWaste', label: 'TPU Padding Waste', value: '--' }
      ],
      sliders: [
        {
          id: 'M',
          label: 'Rows M',
          min: 16,
          max: 512,
          step: 16,
          value: 160,
          format: function (v) { return String(v); }
        },
        {
          id: 'N',
          label: 'Cols N',
          min: 32,
          max: 512,
          step: 32,
          value: 160,
          format: function (v) { return String(v); }
        }
      ]
    });

    const state = {
      M: 160,
      N: 160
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
    bindSlider('N', 'N');

    function drawTilePanel(ctx, box, pal, opts) {
      const isLight = pal.theme === 'light';
      const accent = opts.accent;
      const tileM = opts.tileM;
      const tileN = opts.tileN;
      const paddedM = Math.ceil(state.M / tileM) * tileM;
      const paddedN = Math.ceil(state.N / tileN) * tileN;
      const maxDim = Math.max(paddedM, paddedN, tileM, tileN);

      drawClampedText(ctx, truncateText(ctx, opts.title, box.w, U.FONT_SANS_BOLD), box.x, box.y + 8, {
        font: U.FONT_SANS_BOLD,
        color: accent,
        align: 'left',
        minX: box.x,
        maxX: box.x + box.w
      });

      drawClampedText(ctx, truncateText(ctx, opts.subtitle, box.w, U.FONT_MONO), box.x, box.y + 27, {
        font: U.FONT_MONO,
        color: pal.textMuted,
        align: 'left',
        minX: box.x,
        maxX: box.x + box.w
      });

      const footH = 24;
      const gridTop = box.y + 44;
      const availW = box.w - 12;
      const availH = Math.max(88, box.y + box.h - gridTop - footH - 8);
      const scale = Math.min(availW / maxDim, availH / maxDim);
      const drawPadW = paddedN * scale;
      const drawPadH = paddedM * scale;
      const drawActW = state.N * scale;
      const drawActH = state.M * scale;
      const gx = box.x + (box.w - drawPadW) * 0.5;
      const gy = gridTop + (availH - drawPadH) * 0.5;

      // Full padded area (hatched overhang)
      U.drawRect(ctx, gx, gy, drawPadW, drawPadH, {
        r: 1,
        fill: pal.surface,
        stroke: pal.border,
        lineWidth: 1
      });
      drawHatchRect(ctx, gx, gy, drawPadW, drawPadH, U.withAlpha(pal.cardinal, isLight ? 0.22 : 0.28), 8);

      // Active workload area M x N
      ctx.fillStyle = U.withAlpha(accent, isLight ? 0.26 : 0.34);
      ctx.fillRect(gx, gy, drawActW, drawActH);

      // Hardware tile grid lines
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

      if (opts.subTileM && opts.subTileN && opts.subTileN * scale >= 5 && opts.subTileM * scale >= 5) {
        ctx.strokeStyle = U.withAlpha(accent, 0.25);
        ctx.lineWidth = 0.75;
        for (let x = opts.subTileN; x < state.N; x += opts.subTileN) {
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

      // Solid active outline
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(gx + 0.5, gy + 0.5, Math.max(2, drawActW - 1), Math.max(2, drawActH - 1));

      // Footer
      const wasteStr = 'Padding waste: ' + U.fmt(opts.wastePct, 1) + '% (' + paddedM + 'x' + paddedN + ')';
      drawClampedText(ctx, truncateText(ctx, wasteStr, box.w, U.FONT_MONO), box.x + box.w * 0.5, box.y + box.h - 10, {
        font: U.FONT_MONO,
        color: opts.wastePct > 35 ? pal.cardinal : pal.textMuted,
        align: 'center',
        minX: box.x,
        maxX: box.x + box.w
      });
    }

    function draw() {
      const res = M.compareArchEfficiency({
        M: state.M,
        N: state.N,
        K: state.N,
        sparsityIrregularity: 0,
        precision: 'bf16',
        hwGpuKey: 'h100',
        hwTpuKey: 'tpu_v5p'
      });

      dom.readouts.gpuEff.val.textContent = U.fmt(res.gpu.tileEfficiency * 100, 1) + '%';
      dom.readouts.tpuEff.val.textContent = U.fmt(res.tpu.tileEfficiency * 100, 1) + '%';
      dom.readouts.tpuWaste.val.textContent = U.fmt(res.tpu.paddingWastePct, 1) + '%';

      const fit = U.resizeCanvas(dom.canvas, 330, { breakpoint: 480, minH: 360 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const pad = 20;
      const innerW = w - pad * 2;
      const titleH = 26;

      drawClampedText(ctx, 'Tile Size & Wasted Padding', pad, pad + 4, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: pad,
        maxX: w - pad
      });

      const panelY = pad + titleH;
      const panelH = Math.max(180, h - panelY - pad);
      const colGap = 28;
      const halfW = (innerW - colGap) * 0.5;

      drawTilePanel(ctx, { x: pad, y: panelY, w: halfW, h: panelH }, pal, {
        title: w >= 540 ? 'GPU 16x16 (Small Tiles)' : 'GPU 16x16',
        subtitle: '64x64 wave / fine grid',
        accent: pal.cardinal,
        tileM: res.gpu.waveTile.m,
        tileN: res.gpu.waveTile.n,
        subTileM: res.gpu.tileDims.m,
        subTileN: res.gpu.tileDims.n,
        wastePct: res.gpu.paddingWastePct
      });

      U.drawDivider(ctx, pad + halfW + colGap * 0.5, panelY, pad + halfW + colGap * 0.5, h - pad, pal);

      drawTilePanel(ctx, { x: pad + halfW + colGap, y: panelY, w: halfW, h: panelH }, pal, {
        title: w >= 540 ? 'TPU 128x128 (Large Grid)' : 'TPU 128x128',
        subtitle: 'Fixed 128x128 array',
        accent: pal.teal,
        tileM: res.tpu.tileDims.m,
        tileN: res.tpu.tileDims.n,
        wastePct: res.tpu.paddingWastePct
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
   * 11. irregularity-lab (Handling Branchy & Uneven Work)
   * ========================================================================== */

  U.registerLab('irregularity-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'gpuTf', label: 'GPU Speed', value: '--' },
        { id: 'tpuTf', label: 'TPU Speed', value: '--' },
        { id: 'leader', label: 'Best Fit', value: '--' }
      ],
      sliders: [
        {
          id: 'irreg',
          label: 'Branchy / uneven work %',
          min: 0,
          max: 100,
          step: 5,
          value: 25,
          format: function (v) { return v + '%'; }
        }
      ]
    });

    const state = {
      irregPct: 25
    };

    dom.sliders.irreg.input.addEventListener('input', function () {
      state.irregPct = Number(dom.sliders.irreg.input.value);
      dom.sliders.irreg.valEl.textContent = dom.sliders.irreg.spec.format(state.irregPct);
      draw();
    });

    function draw() {
      const res = M.compareArchEfficiency({
        M: 512,
        N: 512,
        K: 512,
        sparsityIrregularity: state.irregPct / 100,
        precision: 'bf16',
        hwGpuKey: 'h100',
        hwTpuKey: 'tpu_v5p'
      });

      dom.readouts.gpuTf.val.textContent = U.fmt(res.gpu.achievedTflops, 0) + ' TF/s';
      dom.readouts.tpuTf.val.textContent = U.fmt(res.tpu.achievedTflops, 0) + ' TF/s';
      dom.readouts.leader.val.textContent = res.winnerByUtil === 'tpu' ? 'TPU (Static)' : 'GPU (Dynamic)';

      const fit = U.resizeCanvas(dom.canvas, 340, { breakpoint: 480, minH: 375 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 24;
      const padT = 14;
      const padB = 16;
      const innerW = w - padX * 2;

      drawClampedText(ctx, 'Handling Branchy & Uneven Work', padX, padT + 8, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong,
        align: 'left',
        minX: padX,
        maxX: w - padX
      });

      const legendY = padT + 24;
      const legendH = drawLegendRow(
        ctx,
        [
          { label: 'GPU (Dynamic, H100)', color: pal.cardinal },
          { label: 'TPU (Static, v5p)', color: pal.teal }
        ],
        padX,
        legendY,
        innerW,
        pal,
        { itemGap: 18 }
      );

      const topY = legendY + legendH + 10;
      const footH = 24;
      const availH = Math.max(170, h - topY - footH - padB);
      const maxPeak = Math.max(res.gpu.peakTflops, res.tpu.peakTflops);

      const groups = [
        {
          heading: 'Useful Chip Efficiency (% of Peak, 512x512)',
          bars: [
            {
              label: w >= 480 ? 'GPU (Dynamic)' : 'GPU (Dyn)',
              val: res.gpu.utilizationPct,
              peak: 100,
              maxRef: 100,
              valStr: U.fmt(res.gpu.utilizationPct, 1) + '%',
              color: pal.cardinal
            },
            {
              label: w >= 480 ? 'TPU (Static)' : 'TPU (Stat)',
              val: res.tpu.utilizationPct,
              peak: 100,
              maxRef: 100,
              valStr: U.fmt(res.tpu.utilizationPct, 1) + '%',
              color: pal.teal
            }
          ]
        },
        {
          heading: 'Achieved Math Speed (BF16 TFLOP/s)',
          bars: [
            {
              label: 'GPU (H100)',
              val: res.gpu.achievedTflops,
              peak: res.gpu.peakTflops,
              maxRef: maxPeak,
              valStr: w >= 490
                ? U.fmt(res.gpu.achievedTflops, 0) + ' / ' + U.fmt(res.gpu.peakTflops, 0) + ' TF/s'
                : U.fmt(res.gpu.achievedTflops, 0) + ' TF/s',
              color: pal.cardinal
            },
            {
              label: 'TPU (v5p)',
              val: res.tpu.achievedTflops,
              peak: res.tpu.peakTflops,
              maxRef: maxPeak,
              valStr: w >= 490
                ? U.fmt(res.tpu.achievedTflops, 0) + ' / ' + U.fmt(res.tpu.peakTflops, 0) + ' TF/s'
                : U.fmt(res.tpu.achievedTflops, 0) + ' TF/s',
              color: pal.teal
            }
          ]
        }
      ];

      const groupGap = 20;
      const groupH = (availH - groupGap) * 0.5;
      const labelW = w < 480 ? 96 : 126;
      const valColW = w < 490 ? 96 : 158;
      const barX = padX + labelW;
      const barW = Math.max(72, innerW - labelW - valColW - 10);

      groups.forEach(function (grp, gi) {
        const gy = topY + gi * (groupH + groupGap);
        if (gi > 0) {
          U.drawDivider(ctx, padX, gy - groupGap * 0.5, w - padX, gy - groupGap * 0.5, pal);
        }

        drawClampedText(ctx, truncateText(ctx, grp.heading, innerW, U.FONT_SANS_BOLD), padX, gy + 8, {
          font: U.FONT_SANS_BOLD,
          color: pal.inkStrong,
          align: 'left',
          minX: padX,
          maxX: w - padX
        });

        const barsTop = gy + 26;
        const rowH = (groupH - 26) / grp.bars.length;
        const barH = U.clamp(rowH - 10, 17, 28);

        grp.bars.forEach(function (b, bi) {
          const cy = barsTop + bi * rowH + rowH * 0.5;
          const by = cy - barH * 0.5;

          drawClampedText(ctx, truncateText(ctx, b.label, labelW - 8, U.FONT_SANS_BOLD), padX, cy, {
            font: U.FONT_SANS_BOLD,
            color: pal.text,
            align: 'left',
            minX: padX,
            maxX: barX - 8
          });

          U.drawRect(ctx, barX, by, barW, barH, {
            r: 2,
            fill: pal.surface,
            stroke: pal.border,
            lineWidth: 1
          });

          if (b.peak < b.maxRef) {
            const peakW = (b.peak / b.maxRef) * barW;
            ctx.fillStyle = U.withAlpha(b.color, isLight ? 0.08 : 0.12);
            ctx.fillRect(barX + 1, by + 1, Math.max(0, peakW - 2), barH - 2);
            U.drawDashed(ctx, barX + peakW, by, barX + peakW, by + barH, U.withAlpha(b.color, 0.75), [3, 3], 1.4);
          }

          const fillW = U.clamp(b.val / b.maxRef, 0, 1) * (barW - 2);
          ctx.fillStyle = b.color;
          ctx.fillRect(barX + 1, by + 1, Math.max(3, fillW), barH - 2);

          drawClampedText(ctx, b.valStr, w - padX, cy, {
            font: U.FONT_MONO,
            color: pal.inkStrong,
            align: 'right',
            minX: barX + barW + 6,
            maxX: w - padX
          });
        });
      });

      const footStr = 'Work retained: GPU ' + Math.round(res.gpu.irregularityFactor * 100) +
        '%  |  TPU ' + Math.round(res.tpu.irregularityFactor * 100) + '%';
      drawClampedText(ctx, truncateText(ctx, footStr, innerW, U.FONT_MONO), w * 0.5, h - 12, {
        font: U.FONT_MONO,
        color: pal.textMuted,
        align: 'center',
        minX: padX,
        maxX: w - padX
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
