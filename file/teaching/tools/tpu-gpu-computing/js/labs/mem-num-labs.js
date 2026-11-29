/* ============================================================================
 * TPU & GPU Computing: Memory, Roofline, Numerics & Scientific Computing Labs
 * 12 Single-Focus Interactive HTML5 Canvas Simulators (Slides 13 through 24)
 *
 * Strictly enforces:
 *   - ONE airy single-focus visualization per canvas (zero stacked sub-charts)
 *   - >= 15px canvas font floor (exclusively via TPUGPU.utils.FONT_* constants)
 *   - Pure Swiss-editorial geometry (sharp 0-2px corners, matte mineral accents)
 *   - Dynamic dual-theme palette lookup via api.getPalette() on every draw()
 *   - Real quantitative computations via window.TPUGPU.models
 * ============================================================================ */

(function () {
  'use strict';

  const TPUGPU = (window.TPUGPU = window.TPUGPU || {});
  const M = TPUGPU.models || window.HwModels;
  const U = TPUGPU.utils;

  if (!M || !U) {
    console.warn('mem-num-labs: TPUGPU.models or TPUGPU.utils not loaded.');
    return;
  }

  /* =========================================================================
   * Shared Canvas & Formatting Helpers
   * ========================================================================= */

  function contrastOnFill(pal, accentKey) {
    if (pal && pal.theme === 'light') return '#FFFFFF';
    if (accentKey === 'cardinal') return '#FFFFFF';
    return '#111110';
  }

  function fitText(ctx, text, maxW) {
    const str = String(text == null ? '' : text);
    if (maxW <= 12) return '';
    if (ctx.measureText(str).width <= maxW) return str;
    const ell = '...';
    const ellW = ctx.measureText(ell).width;
    if (ellW >= maxW) return '';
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
    return str.slice(0, lo) + ell;
  }

  function drawClampedText(ctx, text, x, y, bounds, opts) {
    const o = opts || {};
    const str = String(text == null ? '' : text);
    ctx.save();
    ctx.font = o.font || U.FONT_SANS;
    ctx.fillStyle = o.color || '#ECE8DF';
    const align = o.align || 'left';
    const baseline = o.baseline || 'middle';
    const pad = typeof o.pad === 'number' ? o.pad : 4;
    const availW = bounds ? Math.max(16, bounds.w - pad * 2) : 10000;
    const drawn = fitText(ctx, str, o.maxW ? Math.min(o.maxW, availW) : availW);
    const tw = ctx.measureText(drawn).width;

    let tx = x;
    let ty = y;
    if (bounds) {
      const minLeft = bounds.x + pad;
      const maxRight = bounds.x + bounds.w - pad;
      if (align === 'left') {
        tx = U.clamp(x, minLeft, Math.max(minLeft, maxRight - tw));
      } else if (align === 'right') {
        tx = U.clamp(x, minLeft + tw, maxRight);
      } else {
        const half = tw * 0.5;
        tx = U.clamp(x, minLeft + half, Math.max(minLeft + half, maxRight - half));
      }
      const minY = bounds.y + pad + 8;
      const maxY = Math.max(minY, bounds.y + bounds.h - pad - 8);
      ty = U.clamp(y, minY, maxY);
    }

    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(drawn, tx, ty);
    ctx.restore();
  }

  function drawLegendRow(ctx, items, x, y, maxW, pal, opts) {
    const o = opts || {};
    const wrap = Boolean(o.wrap);
    const rowGap = o.rowGap || 20;
    ctx.save();
    ctx.font = U.FONT_SANS;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let cx = x;
    let cy = y;
    const swatch = 10;
    const gapLabel = 6;
    const gapItem = 16;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const lw = ctx.measureText(it.label).width;
      const itemW = swatch + gapLabel + lw;
      if (cx + itemW > x + maxW && cx > x) {
        if (wrap) {
          cx = x;
          cy += rowGap;
        } else {
          break;
        }
      }
      ctx.fillStyle = it.color;
      ctx.fillRect(cx, cy - swatch * 0.5, swatch, swatch);
      ctx.fillStyle = pal.text;
      ctx.fillText(it.label, cx + swatch + gapLabel, cy + 0.5);
      cx += itemW + gapItem;
    }
    ctx.restore();
    return cy;
  }

  function drawHatchedRect(ctx, x, y, w, h, strokeColor, spacing) {
    if (w <= 1 || h <= 1) return;
    const step = spacing || 8;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let d = -h; d < w + h; d += step) {
      ctx.moveTo(x + d, y + h);
      ctx.lineTo(x + d + h, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function fmtMB(mb) {
    if (!Number.isFinite(mb)) return 'Inf';
    if (mb >= 1000) return U.fmt(mb / 1000, 2) + ' GB';
    if (mb >= 100) return Math.round(mb) + ' MB';
    if (mb >= 10) return U.fmt(mb, 1) + ' MB';
    return U.fmt(mb, 2) + ' MB';
  }

  function fmtPct(rel) {
    if (!Number.isFinite(rel)) return 'Inf';
    const pct = rel * 100;
    if (pct === 0) return '0.00%';
    if (pct < 0.01) return pct.toExponential(1) + '%';
    if (pct < 1) return pct.toFixed(3) + '%';
    if (pct < 10) return pct.toFixed(2) + '%';
    return pct.toFixed(1) + '%';
  }

  function bindSlider(sliderObj, onChange) {
    if (!sliderObj || !sliderObj.input) return;
    sliderObj.input.addEventListener('input', function () {
      const v = parseFloat(sliderObj.input.value);
      sliderObj.valEl.textContent = sliderObj.spec.format ? sliderObj.spec.format(v) : String(v);
      onChange(v);
    });
  }

  /* =========================================================================
   * Lab 12: mem-ladder-lab (Slide 13 - Memory Hierarchy Ladder)
   * ========================================================================= */

  U.registerLab('mem-ladder-lab', function (mountEl, api) {
    const h100 = M.HARDWARE_SPECS.h100;
    const v5p = M.HARDWARE_SPECS.tpu_v5p;

    const PROFILES = {
      h100: {
        tag: 'GPU H100',
        sramBw: 33.0,
        hbmBw: h100.hbmTBps,
        tiers: [
          { name: 'Registers', bwTBps: 64.0, cap: '33 MB', accent: 'cardinal' },
          { name: 'Fast SRAM', bwTBps: 33.0, cap: '30 MB', accent: 'teal' },
          { name: 'L2 Cache', bwTBps: 12.0, cap: h100.l2CacheMB + ' MB', accent: 'amber' },
          { name: 'Main HBM3', bwTBps: h100.hbmTBps, cap: h100.hbmGB + ' GB', accent: 'blue' }
        ]
      },
      tpu_v5p: {
        tag: 'TPU v5p',
        sramBw: 24.0,
        hbmBw: v5p.hbmTBps,
        tiers: [
          { name: 'Vector Regs', bwTBps: 48.0, cap: '4 MB', accent: 'cardinal' },
          { name: 'Fast VMEM', bwTBps: 24.0, cap: v5p.sramMB + ' MB', accent: 'teal' },
          { name: 'Chip Buffer', bwTBps: 10.0, cap: '128 MB', accent: 'amber' },
          { name: 'Main HBM2e', bwTBps: v5p.hbmTBps, cap: v5p.hbmGB + ' GB', accent: 'blue' }
        ]
      }
    };

    const st = { hwKey: 'h100' };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'sramBw', label: 'Fast SRAM' },
        { id: 'hbmBw', label: 'Main HBM' },
        { id: 'gap', label: 'Speed Gap' }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'h100', label: 'GPU H100' },
        { id: 'tpu_v5p', label: 'TPU v5p' }
      ],
      st.hwKey,
      function (id) {
        st.hwKey = id;
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 300, { breakpoint: 460, minH: 330 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const prof = PROFILES[st.hwKey] || PROFILES.h100;
      const gapRatio = prof.sramBw / Math.max(0.01, prof.hbmBw);

      dom.readouts.sramBw.val.textContent = U.fmt(prof.sramBw, 1) + ' TB/s';
      dom.readouts.hbmBw.val.textContent = U.fmt(prof.hbmBw, 2) + ' TB/s';
      dom.readouts.gap.val.textContent = U.fmt(gapRatio, 1) + 'x';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 18;
      const capColW = w < 440 ? 74 : 88;
      const labelColW = w < 440 ? 104 : 122;
      const plotX = padX + labelColW;
      const plotW = Math.max(110, w - padX - labelColW - capColW - 10);
      const plotY = 48;
      const plotH = Math.max(150, h - plotY - 48);

      drawClampedText(ctx, 'Fast Chip Memory vs. Main Memory', padX, 22, { x: 0, y: 0, w: w - capColW - 8, h: 36 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });
      drawClampedText(ctx, 'Size', w - padX, 22, { x: w - capColW - padX, y: 0, w: capColW + padX, h: 36 }, {
        font: U.FONT_MONO,
        color: pal.textMuted,
        align: 'right'
      });

      const minLog = 0;   // 1 TB/s
      const maxLog = 2.0; // 100 TB/s
      const xTicks = [1, 3, 10, 30, 100];
      function mapX(tbps) {
        const lg = Math.log10(Math.max(1, tbps));
        return plotX + U.clamp((lg - minLog) / (maxLog - minLog), 0, 1) * plotW;
      }

      U.drawGrid(ctx, { x: plotX, y: plotY, w: plotW, h: plotH }, {
        pal: pal,
        xFracs: xTicks.map(function (v) { return (Math.log10(v) - minLog) / (maxLog - minLog); }),
        rows: 0,
        showAxes: true,
        boxed: true
      });

      // Reference line at HBM bandwidth
      const hbmX = mapX(prof.hbmBw);
      U.drawDashed(ctx, hbmX, plotY, hbmX, plotY + plotH, U.withAlpha(pal.blue, 0.7), [4, 4], 1.4);

      const n = prof.tiers.length;
      const rowH = plotH / n;
      const barH = Math.min(30, Math.max(18, rowH - 18));

      for (let i = 0; i < n; i++) {
        const tier = prof.tiers[i];
        const ry = plotY + i * rowH;
        const cy = ry + rowH * 0.5;
        const col = pal[tier.accent] || pal.teal;

        drawClampedText(ctx, tier.name, padX, cy, { x: padX, y: ry, w: labelColW - 8, h: rowH }, {
          font: U.FONT_SANS_BOLD,
          color: pal.inkStrong
        });

        const bwX = mapX(tier.bwTBps);
        const fillW = Math.max(6, bwX - plotX);
        U.drawRect(ctx, plotX + 1, cy - barH * 0.5, fillW - 1, barH, {
          fill: U.withAlpha(col, 0.24),
          stroke: col,
          lineWidth: 1.5,
          r: 2
        });

        const bwLbl = U.fmt(tier.bwTBps, tier.bwTBps < 10 ? 2 : 0) + ' TB/s';
        if (fillW >= 88) {
          drawClampedText(ctx, bwLbl, plotX + fillW - 8, cy, { x: plotX, y: ry, w: fillW, h: rowH }, {
            font: U.FONT_MONO_BOLD,
            color: pal.inkStrong,
            align: 'right'
          });
        } else {
          drawClampedText(ctx, bwLbl, plotX + fillW + 8, cy, { x: plotX, y: ry, w: plotW, h: rowH }, {
            font: U.FONT_MONO_BOLD,
            color: col,
            align: 'left'
          });
        }

        drawClampedText(ctx, tier.cap, w - padX, cy, { x: plotX + plotW + 4, y: ry, w: capColW, h: rowH }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right'
        });
      }

      // X-axis ticks & label
      for (let i = 0; i < xTicks.length; i++) {
        const v = xTicks[i];
        drawClampedText(ctx, String(v), mapX(v), plotY + plotH + 14, { x: plotX - 14, y: plotY + plotH, w: plotW + 28, h: 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'center'
        });
      }
      drawClampedText(ctx, 'Memory Speed (TB/s, log10 scale)', plotX + plotW * 0.5, h - 12, { x: 0, y: h - 24, w: w, h: 24 }, {
        font: U.FONT_SANS,
        color: pal.textMuted,
        align: 'center'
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
   * Lab 13: hbm-coalesce-lab (Slide 14 - Global HBM 128 B Cache-Line Coalescing)
   * ========================================================================= */

  U.registerLab('hbm-coalesce-lab', function (mountEl, api) {
    const st = { stride: 1 };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: false,
      readouts: [
        { id: 'lines', label: 'Blocks Loaded' },
        { id: 'eff', label: 'Useful Data' },
        { id: 'status', label: 'Read Pattern' }
      ],
      sliders: [
        {
          id: 'stride',
          label: 'Step size s',
          min: 1,
          max: 32,
          step: 1,
          value: st.stride,
          format: function (v) { return 's = ' + Math.round(v); }
        }
      ]
    });

    bindSlider(dom.sliders.stride, function (v) {
      st.stride = Math.round(v);
      draw();
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 300, { breakpoint: 460, minH: 330 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const res = M.simulateMemoryAccess({ mode: 'global', stride: st.stride, offset: 0 });
      const effPct = Math.round(res.coalescingEfficiency * 100);
      const statusText = res.uniqueLines === 1
        ? 'Clean Block'
        : (res.uniqueLines <= 4 ? 'Mixed' : 'Scattered');
      const accent = res.uniqueLines === 1
        ? pal.teal
        : (res.uniqueLines <= 4 ? pal.amber : pal.cardinal);

      dom.readouts.lines.val.textContent = String(res.uniqueLines);
      dom.readouts.eff.val.textContent = effPct + '%';
      dom.readouts.status.val.textContent = statusText;

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 18;
      const innerW = Math.max(200, w - padX * 2);

      // Header (strictly disjoint boxes)
      drawClampedText(ctx, 'Clean Block Reads vs. Scattered Reads', padX, 20, { x: 0, y: 0, w: w >= 470 ? w * 0.64 : w, h: 34 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });
      if (w >= 470) {
        drawClampedText(
          ctx,
          res.bytesRequested + ' B / ' + res.bytesTransferred + ' B',
          w - padX,
          20,
          { x: w * 0.64, y: 0, w: w * 0.36, h: 34 },
          { font: U.FONT_MONO, color: accent, align: 'right' }
        );
      }

      // Row 1: 32 Warp Threads
      const thY = 58;
      const thH = 34;
      const thStep = innerW / 32;
      const thBoxW = Math.max(4, thStep - 2);
      const lineIdxMap = new Map();
      for (let i = 0; i < res.uniqueLineIds.length; i++) {
        lineIdxMap.set(res.uniqueLineIds[i], i);
      }
      const cycleCols = [pal.teal, pal.blue, pal.amber, pal.cardinal];

      drawClampedText(ctx, '32 Parallel Threads (T0..T31)', padX, thY - 12, { x: 0, y: 34, w: w, h: 24 }, {
        font: U.FONT_MONO,
        color: pal.textMuted
      });

      const thCenters = new Array(32);
      for (let t = 0; t < 32; t++) {
        const tx = padX + t * thStep;
        const lIdx = lineIdxMap.get(res.threads[t].cacheLine) || 0;
        const col = res.uniqueLines === 1 ? pal.teal : cycleCols[lIdx % cycleCols.length];
        U.drawRect(ctx, tx + 1, thY, thBoxW, thH, {
          fill: U.withAlpha(col, 0.28),
          stroke: col,
          lineWidth: 1.1,
          r: 1
        });
        thCenters[t] = tx + thStep * 0.5;
      }

      // Row 2: Fetched 128 B Cache Lines
      const lnY = h - 92;
      const lnH = 44;
      const nLines = res.uniqueLines;
      const lineGap = nLines <= 8 ? 10 : (nLines <= 16 ? 5 : 2);
      const maxLineW = 140;
      const lnW = Math.min(maxLineW, Math.max(6, (innerW - lineGap * (nLines - 1)) / nLines));
      const totalLinesW = nLines * lnW + (nLines - 1) * lineGap;
      const lnStartX = padX + (innerW - totalLinesW) * 0.5;

      const lnCenters = new Array(nLines);
      for (let i = 0; i < nLines; i++) {
        lnCenters[i] = lnStartX + i * (lnW + lineGap) + lnW * 0.5;
      }

      // Connecting rays from threads to fetched 128 B lines
      ctx.save();
      ctx.lineWidth = nLines <= 4 ? 1.5 : 1.1;
      for (let t = 0; t < 32; t++) {
        const lIdx = lineIdxMap.get(res.threads[t].cacheLine) || 0;
        const col = res.uniqueLines === 1 ? pal.teal : cycleCols[lIdx % cycleCols.length];
        ctx.strokeStyle = U.withAlpha(col, nLines <= 4 ? 0.65 : 0.45);
        ctx.beginPath();
        ctx.moveTo(thCenters[t], thY + thH + 2);
        ctx.lineTo(lnCenters[lIdx], lnY - 3);
        ctx.stroke();
      }
      ctx.restore();

      // Draw cache-line blocks with active word highlights
      for (let i = 0; i < nLines; i++) {
        const lx = lnStartX + i * (lnW + lineGap);
        const col = res.uniqueLines === 1 ? pal.teal : cycleCols[i % cycleCols.length];
        U.drawRect(ctx, lx, lnY, lnW, lnH, {
          fill: pal.surface,
          stroke: col,
          lineWidth: 1.5,
          r: 2
        });

        // Fill useful fraction inside each 128 B line
        const usefulFrac = U.clamp(1 / nLines, 0.08, 1);
        ctx.fillStyle = U.withAlpha(col, 0.34);
        ctx.fillRect(lx + 1, lnY + 1, Math.max(2, (lnW - 2) * usefulFrac), lnH - 2);

        if (lnW >= 42) {
          drawClampedText(ctx, 'L' + res.uniqueLineIds[i], lx + lnW * 0.5, lnY + lnH * 0.5, { x: lx, y: lnY, w: lnW, h: lnH }, {
            font: U.FONT_MONO_BOLD,
            color: pal.inkStrong,
            align: 'center'
          });
        }
      }

      // Bottom summary
      drawClampedText(
        ctx,
        'Loaded: ' + nLines + ' × 128 B block' + (nLines > 1 ? 's' : '') + ' · ' + effPct + '% useful data',
        w * 0.5,
        h - 20,
        { x: padX, y: h - 38, w: innerW, h: 32 },
        { font: U.FONT_MONO_BOLD, color: accent, align: 'center' }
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
   * Lab 14: smem-banks-lab (Slide 15 - Shared Memory 32-Bank Conflicts)
   * ========================================================================= */

  U.registerLab('smem-banks-lab', function (mountEl, api) {
    const st = { stride: 1 };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: false,
      readouts: [
        { id: 'maxWay', label: 'Worst Jam' },
        { id: 'activeBanks', label: 'Lanes Used' },
        { id: 'status', label: 'Lane Status' }
      ],
      sliders: [
        {
          id: 'stride',
          label: 'Step size s',
          min: 1,
          max: 32,
          step: 1,
          value: st.stride,
          format: function (v) { return 's = ' + Math.round(v); }
        }
      ]
    });

    bindSlider(dom.sliders.stride, function (v) {
      st.stride = Math.round(v);
      draw();
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 300, { breakpoint: 460, minH: 330 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const res = M.simulateMemoryAccess({ mode: 'shared', stride: st.stride, offset: 0 });
      let activeBanks = 0;
      for (let b = 0; b < 32; b++) {
        if (res.bankCounts[b] > 0) activeBanks++;
      }

      const statusText = res.maxWay === 1
        ? 'No Waiting'
        : (res.maxWay <= 4 ? res.maxWay + 'x Slower' : 'Heavy Jam');
      const statusCol = res.maxWay === 1
        ? pal.teal
        : (res.maxWay <= 4 ? pal.amber : pal.cardinal);

      dom.readouts.maxWay.val.textContent = res.maxWay + '-way';
      dom.readouts.activeBanks.val.textContent = activeBanks + ' / 32';
      dom.readouts.status.val.textContent = statusText;

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padL = 50;
      const padR = 18;
      const padT = 46;
      const padB = 48;
      const pBox = {
        x: padL,
        y: padT,
        w: Math.max(160, w - padL - padR),
        h: Math.max(120, h - padT - padB)
      };

      drawClampedText(ctx, '32 Fast Memory Lanes (Banks)', 16, 20, { x: 0, y: 0, w: w >= 440 ? w * 0.70 : w, h: 34 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });
      if (w >= 440) {
        drawClampedText(
          ctx,
          res.serializationCycles + ' cycle' + (res.serializationCycles > 1 ? 's' : ''),
          w - 16,
          20,
          { x: w * 0.70, y: 0, w: w * 0.30, h: 34 },
          { font: U.FONT_MONO_BOLD, color: statusCol, align: 'right' }
        );
      }

      const yMax = res.maxWay <= 4 ? 4 : (res.maxWay <= 8 ? 8 : (res.maxWay <= 16 ? 16 : 32));
      const yTicks = [0, yMax * 0.25, yMax * 0.5, yMax * 0.75, yMax];
      U.drawGrid(ctx, pBox, {
        pal: pal,
        cols: 4,
        yFracs: yTicks.map(function (v) { return 1 - v / yMax; }),
        showAxes: true,
        boxed: true
      });

      // 1-way ideal horizontal reference line
      const idealY = pBox.y + (1 - 1 / yMax) * pBox.h;
      U.drawDashed(ctx, pBox.x, idealY, pBox.x + pBox.w, idealY, pal.teal, [4, 4], 1.4);

      const barStep = pBox.w / 32;
      const barW = Math.max(3, barStep - 2);
      let firstPeakX = -1;
      for (let b = 0; b < 32; b++) {
        const cnt = res.bankDistinctCounts[b];
        const bx = pBox.x + b * barStep + 1;
        if (cnt > 0) {
          const bh = Math.max(4, (cnt / yMax) * (pBox.h - 2));
          const by = pBox.y + pBox.h - bh - 1;
          const col = cnt === 1 ? pal.teal : (cnt <= 4 ? pal.amber : pal.cardinal);
          ctx.fillStyle = col;
          ctx.fillRect(bx, by, barW, bh);
          if (cnt === res.maxWay && firstPeakX < 0) {
            firstPeakX = bx + barW * 0.5;
          }
        }
      }

      if (res.maxWay > 1 && firstPeakX > 0) {
        U.drawLabelPill(ctx, res.maxWay + '-way lane jam', firstPeakX, pBox.y + 18, pal, {
          font: U.FONT_MONO_BOLD,
          bg: pal.surface,
          border: statusCol,
          color: statusCol,
          boxH: 24,
          padX: 8,
          clampTo: pBox
        });
      }

      // Y ticks
      for (let i = 0; i < yTicks.length; i++) {
        const v = yTicks[i];
        const ty = pBox.y + (1 - v / yMax) * pBox.h;
        drawClampedText(ctx, String(Math.round(v)), pBox.x - 8, ty, { x: 0, y: padT - 12, w: padL, h: pBox.h + 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right'
        });
      }

      // X ticks (banks 0, 8, 16, 24, 31)
      const xMarks = [0, 8, 16, 24, 31];
      for (let i = 0; i < xMarks.length; i++) {
        const b = xMarks[i];
        const tx = pBox.x + (b + 0.5) * barStep;
        drawClampedText(ctx, String(b), tx, pBox.y + pBox.h + 14, { x: pBox.x - 10, y: pBox.y + pBox.h, w: pBox.w + 20, h: 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'center'
        });
      }
      drawClampedText(ctx, 'Memory Lane Index (Bank 0 to 31)', pBox.x + pBox.w * 0.5, h - 12, { x: 0, y: h - 24, w: w, h: 24 }, {
        font: U.FONT_SANS,
        color: pal.textMuted,
        align: 'center'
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
   * Lab 15: roofline-hw-lab (Slide 16 - Hardware Roofline & Ridge Point)
   * ========================================================================= */

  U.registerLab('roofline-hw-lab', function (mountEl, api) {
    const st = {
      hwKey: 'h100',
      precision: 'bf16'
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'peak', label: 'Peak Math' },
        { id: 'hbm', label: 'Memory Speed' },
        { id: 'ridge', label: 'Balance Point' }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'a100', label: 'A100' },
        { id: 'h100', label: 'H100' },
        { id: 'b200', label: 'B200' },
        { id: 'tpu_v5e', label: 'TPU v5e' },
        { id: 'tpu_v5p', label: 'TPU v5p' }
      ],
      st.hwKey,
      function (id) {
        st.hwKey = id;
        draw();
      }
    );

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'fp64', label: 'FP64' },
        { id: 'bf16', label: 'BF16' },
        { id: 'fp8', label: 'FP8' }
      ],
      st.precision,
      function (id) {
        st.precision = id;
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 310, { breakpoint: 460, minH: 340 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const rf = M.evaluateRoofline({
        hwKey: st.hwKey,
        precision: st.precision,
        arithmeticIntensity: 1
      });
      const hwSpec = M.HARDWARE_SPECS[st.hwKey];
      const accent = hwSpec.archClass === 'tpu' ? pal.teal : pal.cardinal;

      dom.readouts.peak.val.textContent = U.fmt(rf.peakTflops, rf.peakTflops < 20 ? 1 : 0);
      dom.readouts.hbm.val.textContent = U.fmt(rf.hbmTBps, 2) + ' TB/s';
      dom.readouts.ridge.val.textContent = U.fmt(rf.ridgePoint, rf.ridgePoint < 10 ? 1 : 0) + ' FLOP/B';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padL = 58;
      const padR = 18;
      const padT = 42;
      const padB = 46;
      const pBox = {
        x: padL,
        y: padT,
        w: Math.max(160, w - padL - padR),
        h: Math.max(120, h - padT - padB)
      };

      drawClampedText(ctx, 'Memory Speed Wall vs. Math Speed Ceiling', 16, 18, { x: 0, y: 0, w: w >= 480 ? w * 0.68 : w, h: 32 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });
      if (w >= 480) {
        const hwTag = hwSpec.shortName + ' · ' + st.precision.toUpperCase() + (rf.nativePrecision ? '' : ' (Emu)');
        drawClampedText(ctx, hwTag, w - 16, 18, { x: w * 0.68, y: 0, w: w * 0.32, h: 32 }, {
          font: U.FONT_MONO_BOLD,
          color: rf.nativePrecision ? accent : pal.amber,
          align: 'right'
        });
      }

      const minLogX = -1; // 0.1
      const maxLogX = 4;  // 10000
      const minLogY = -0.3; // 0.5
      const maxLogY = 4;    // 10000

      function mapX(val) {
        const lg = Math.log10(Math.max(1e-4, val));
        return pBox.x + U.clamp((lg - minLogX) / (maxLogX - minLogX), 0, 1) * pBox.w;
      }
      function mapY(val) {
        const lg = Math.log10(Math.max(1e-4, val));
        return pBox.y + (1 - U.clamp((lg - minLogY) / (maxLogY - minLogY), 0, 1)) * pBox.h;
      }

      const xTicks = [0.1, 1, 10, 100, 1000, 10000];
      const yTicks = [1, 10, 100, 1000, 10000];

      // Shaded Memory-Bound (left of ridge) and Compute-Bound (right of ridge) regions
      const ridgeX = mapX(rf.ridgePoint);
      const peakY = mapY(rf.peakTflops);

      ctx.save();
      ctx.beginPath();
      ctx.rect(pBox.x, pBox.y, pBox.w, pBox.h);
      ctx.clip();

      // Memory-bound wedge under sloped ceiling
      ctx.fillStyle = U.withAlpha(pal.teal, 0.11);
      ctx.beginPath();
      ctx.moveTo(pBox.x, pBox.y + pBox.h);
      ctx.lineTo(pBox.x, mapY(Math.pow(10, minLogX) * rf.hbmTBps));
      ctx.lineTo(ridgeX, peakY);
      ctx.lineTo(ridgeX, pBox.y + pBox.h);
      ctx.closePath();
      ctx.fill();

      // Compute-bound rectangle under flat ceiling
      ctx.fillStyle = U.withAlpha(accent, 0.11);
      ctx.fillRect(ridgeX, peakY, pBox.x + pBox.w - ridgeX, pBox.y + pBox.h - peakY);
      ctx.restore();

      U.drawGrid(ctx, pBox, {
        pal: pal,
        xFracs: xTicks.map(function (v) { return (Math.log10(v) - minLogX) / (maxLogX - minLogX); }),
        yFracs: yTicks.map(function (v) { return 1 - (Math.log10(v) - minLogY) / (maxLogY - minLogY); }),
        showAxes: true,
        boxed: true
      });

      // Roofline ceiling polyline
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.6;
      if (!rf.nativePrecision) ctx.setLineDash([7, 4]);
      ctx.beginPath();
      const steps = 80;
      for (let i = 0; i <= steps; i++) {
        const lg = U.lerp(minLogX, maxLogX, i / steps);
        const inten = Math.pow(10, lg);
        const perf = Math.min(rf.peakTflops, inten * rf.hbmTBps);
        const px = mapX(inten);
        const py = mapY(perf);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Dashed vertical ridge line + marker
      U.drawDashed(ctx, ridgeX, peakY, ridgeX, pBox.y + pBox.h, pal.amber, [5, 4], 1.6);
      ctx.beginPath();
      ctx.arc(ridgeX, peakY, 6, 0, Math.PI * 2);
      ctx.fillStyle = pal.amber;
      ctx.fill();
      ctx.strokeStyle = pal.canvasBg;
      ctx.lineWidth = 2;
      ctx.stroke();

      U.drawLabelPill(
        ctx,
        'Balance = ' + U.fmt(rf.ridgePoint, rf.ridgePoint < 10 ? 1 : 0) + ' FLOP/B',
        ridgeX,
        peakY > pBox.y + 32 ? peakY - 22 : peakY + 24,
        pal,
        {
          font: U.FONT_MONO_BOLD,
          bg: pal.surface,
          border: pal.amber,
          color: pal.amber,
          boxH: 24,
          padX: 8,
          clampTo: pBox
        }
      );

      // Clean region captions at bottom of each shaded half
      const memW = ridgeX - pBox.x;
      const cmpW = pBox.x + pBox.w - ridgeX;
      if (memW >= 120) {
        drawClampedText(ctx, 'Memory-Limited', pBox.x + memW * 0.5, pBox.y + pBox.h - 16, { x: pBox.x, y: pBox.y, w: memW, h: pBox.h }, {
          font: U.FONT_SANS_BOLD,
          color: pal.teal,
          align: 'center'
        });
      }
      if (cmpW >= 115) {
        drawClampedText(ctx, 'Math-Limited', ridgeX + cmpW * 0.5, pBox.y + pBox.h - 16, { x: ridgeX, y: pBox.y, w: cmpW, h: pBox.h }, {
          font: U.FONT_SANS_BOLD,
          color: accent,
          align: 'center'
        });
      }

      // Axis ticks & titles
      drawClampedText(ctx, 'TFLOP/s', pBox.x + 8, pBox.y + 14, pBox, {
        font: U.FONT_MONO,
        color: pal.textMuted
      });
      for (let i = 0; i < xTicks.length; i++) {
        const v = xTicks[i];
        const lbl = v >= 1000 ? (v / 1000) + 'k' : String(v);
        drawClampedText(ctx, lbl, mapX(v), pBox.y + pBox.h + 14, { x: pBox.x - 16, y: pBox.y + pBox.h, w: pBox.w + 32, h: 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'center'
        });
      }
      for (let i = 0; i < yTicks.length; i++) {
        const v = yTicks[i];
        const lbl = v >= 1000 ? (v / 1000) + 'k' : String(v);
        drawClampedText(ctx, lbl, pBox.x - 8, mapY(v), { x: 0, y: pBox.y - 12, w: padL, h: pBox.h + 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right'
        });
      }
      drawClampedText(ctx, 'Math per Byte Moved (FLOP/B)', pBox.x + pBox.w * 0.5, h - 12, { x: 0, y: h - 24, w: w, h: 24 }, {
        font: U.FONT_SANS,
        color: pal.textMuted,
        align: 'center'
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
   * Lab 16: roofline-kernels-lab (Slide 17 - 5 Kernels on H100 BF16 Roofline)
   * ========================================================================= */

  U.registerLab('roofline-kernels-lab', function (mountEl, api) {
    const st = { batchSize: 64 };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: false,
      readouts: [
        { id: 'gemmI', label: 'Matrix Math/B' },
        { id: 'gemmTf', label: 'Matrix Speed' },
        { id: 'regime', label: 'Bottleneck' }
      ],
      sliders: [
        {
          id: 'batchSize',
          label: 'Batch size B',
          min: 1,
          max: 256,
          step: 1,
          value: st.batchSize,
          format: function (v) { return 'B = ' + Math.round(v); }
        }
      ]
    });

    bindSlider(dom.sliders.batchSize, function (v) {
      st.batchSize = Math.round(v);
      draw();
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 310, { breakpoint: 460, minH: 340 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const rf = M.evaluateRoofline({ hwKey: 'h100', precision: 'bf16', arithmeticIntensity: 1 });
      const allPts = M.getKernelPoints({
        hwKey: 'h100',
        precision: 'bf16',
        batchSize: st.batchSize,
        hiddenDim: 4096,
        seqLen: 2048
      });

      const byId = {};
      for (let i = 0; i < allPts.length; i++) byId[allPts[i].id] = allPts[i];
      const gemm = byId.dense_gemm;

      dom.readouts.gemmI.val.textContent = U.fmt(gemm.arithmeticIntensity, 1) + ' FLOP/B';
      dom.readouts.gemmTf.val.textContent = U.fmt(gemm.attainedTflops, 1) + ' TF/s';
      dom.readouts.regime.val.textContent = gemm.regime === 'Memory-Bound' ? 'Memory-Limited' : 'Math-Limited';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padL = 56;
      const padR = 18;
      const padT = 40;
      const padB = 46;
      const pBox = {
        x: padL,
        y: padT,
        w: Math.max(160, w - padL - padR),
        h: Math.max(120, h - padT - padB)
      };

      drawClampedText(ctx, 'Math per Byte Moved (Workload Intensity)', 16, 18, { x: 0, y: 0, w: w, h: 32 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });

      const minLogX = -1.0; // 0.1
      const maxLogX = 3.2;  // ~1585
      const minLogY = -0.5; // ~0.32
      const maxLogY = 3.2;  // ~1585

      function mapX(val) {
        const lg = Math.log10(Math.max(1e-4, val));
        return pBox.x + U.clamp((lg - minLogX) / (maxLogX - minLogX), 0, 1) * pBox.w;
      }
      function mapY(val) {
        const lg = Math.log10(Math.max(1e-4, val));
        return pBox.y + (1 - U.clamp((lg - minLogY) / (maxLogY - minLogY), 0, 1)) * pBox.h;
      }

      const xTicks = [0.1, 1, 10, 100, 1000];
      const yTicks = [1, 10, 100, 1000];

      U.drawGrid(ctx, pBox, {
        pal: pal,
        xFracs: xTicks.map(function (v) { return (Math.log10(v) - minLogX) / (maxLogX - minLogX); }),
        yFracs: yTicks.map(function (v) { return 1 - (Math.log10(v) - minLogY) / (maxLogY - minLogY); }),
        showAxes: true,
        boxed: true
      });

      // H100 BF16 roofline curve
      ctx.save();
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 70; i++) {
        const lg = U.lerp(minLogX, maxLogX, i / 70);
        const inten = Math.pow(10, lg);
        const perf = Math.min(rf.peakTflops, inten * rf.hbmTBps);
        const px = mapX(inten);
        const py = mapY(perf);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Ridge line
      const ridgeX = mapX(rf.ridgePoint);
      U.drawDashed(ctx, ridgeX, mapY(rf.peakTflops), ridgeX, pBox.y + pBox.h, U.withAlpha(pal.amber, 0.7), [4, 4], 1.4);
      drawClampedText(ctx, 'Bal=' + Math.round(rf.ridgePoint), ridgeX + 6, pBox.y + pBox.h - 14, pBox, {
        font: U.FONT_MONO,
        color: pal.amber
      });

      // 5 selected kernels with clean directional offsets so zero labels overlap
      const specs = [
        { id: 'spmv', label: 'SpMV', color: pal.blue, dx: 46, dy: 24 },
        { id: 'axpy', label: 'AXPY', color: pal.blue, dx: -16, dy: -28 },
        { id: 'decode_attn', label: 'Decode', color: pal.amber, dx: 52, dy: 20 },
        { id: 'prefill_attn', label: 'Prefill', color: pal.teal, dx: -48, dy: -22 },
        { id: 'dense_gemm', label: 'GEMM', color: pal.cardinal, dx: -48, dy: -24 }
      ];

      // Draw dots first, then collision-free pills with subtle leader ticks
      const placedBoxes = [];
      for (let i = 0; i < specs.length; i++) {
        const sp = specs[i];
        const pt = byId[sp.id];
        if (!pt) continue;
        const px = mapX(pt.arithmeticIntensity);
        const py = mapY(pt.attainedTflops);
        const isGemm = sp.id === 'dense_gemm';

        // Compute non-overlapping anchor
        let lx = px + sp.dx;
        let ly = py + sp.dy;
        if (isGemm && Math.abs(px - mapX(byId.prefill_attn.arithmeticIntensity)) < 48) {
          lx = px + 46;
          ly = py + 24;
        }
        // Check against already placed label pills and nudge vertically if needed
        for (let iter = 0; iter < 4; iter++) {
          let collided = false;
          for (let j = 0; j < placedBoxes.length; j++) {
            const pb = placedBoxes[j];
            if (Math.abs(lx - (pb.x + pb.w * 0.5)) < (pb.w * 0.5 + 36) && Math.abs(ly - (pb.y + pb.h * 0.5)) < 26) {
              ly += (ly > pBox.y + pBox.h * 0.5 ? -28 : 28);
              collided = true;
            }
          }
          if (!collided) break;
        }

        const pill = U.drawLabelPill(ctx, sp.label, lx, ly, pal, {
          font: isGemm ? U.FONT_SANS_BOLD : U.FONT_SANS,
          bg: isGemm ? pal.cardinal : pal.surface,
          border: sp.color,
          color: isGemm ? '#FFFFFF' : pal.inkStrong,
          boxH: 23,
          padX: 7,
          clampTo: pBox
        });
        placedBoxes.push(pill);

        // Crisp leader connector from dot to nearest edge of pill
        const pcx = pill.x + pill.w * 0.5;
        const pcy = pill.y + pill.h * 0.5;
        ctx.save();
        ctx.strokeStyle = U.withAlpha(sp.color, 0.7);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(U.clamp(px, pill.x, pill.x + pill.w), U.clamp(py, pill.y, pill.y + pill.h));
        ctx.stroke();
        ctx.restore();

        // Kernel marker dot
        ctx.beginPath();
        ctx.arc(px, py, isGemm ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fillStyle = sp.color;
        ctx.fill();
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        void pcx;
        void pcy;
      }

      // Axis ticks
      drawClampedText(ctx, 'TFLOP/s', pBox.x + 8, pBox.y + 14, pBox, {
        font: U.FONT_MONO,
        color: pal.textMuted
      });
      for (let i = 0; i < xTicks.length; i++) {
        const v = xTicks[i];
        const lbl = v >= 1000 ? '1k' : String(v);
        drawClampedText(ctx, lbl, mapX(v), pBox.y + pBox.h + 14, { x: pBox.x - 14, y: pBox.y + pBox.h, w: pBox.w + 28, h: 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'center'
        });
      }
      for (let i = 0; i < yTicks.length; i++) {
        const v = yTicks[i];
        const lbl = v >= 1000 ? '1k' : String(v);
        drawClampedText(ctx, lbl, pBox.x - 8, mapY(v), { x: 0, y: pBox.y - 12, w: padL, h: pBox.h + 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right'
        });
      }
      drawClampedText(ctx, 'Math per Byte Moved (FLOP/B)', pBox.x + pBox.w * 0.5, h - 12, { x: 0, y: h - 24, w: w, h: 24 }, {
        font: U.FONT_SANS,
        color: pal.textMuted,
        align: 'center'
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
   * Lab 17: sram-tiling-lab (Slide 18 - Animated HBM -> SRAM Tiling Dataflow)
   * ========================================================================= */

  U.registerLab('sram-tiling-lab', function (mountEl, api) {
    const st = {
      tileSize: 128,
      playing: true,
      active: false,
      phase: 0
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'pairs', label: 'Tile Steps' },
        { id: 'sramUsed', label: 'Chip Mem Used' },
        { id: 'sramFit', label: 'Fits on Chip' }
      ],
      sliders: [
        {
          id: 'tileSize',
          label: 'Tile size B_r',
          min: 32,
          max: 256,
          step: 32,
          value: st.tileSize,
          format: function (v) { const n = Math.round(v); return n + '×' + n; }
        }
      ]
    });

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'lab-btn';
    toggleBtn.textContent = 'Pause';
    toggleBtn.addEventListener('click', function () {
      st.playing = !st.playing;
      toggleBtn.textContent = st.playing ? 'Pause' : 'Play';
      draw();
    });
    dom.toolbar.appendChild(toggleBtn);

    bindSlider(dom.sliders.tileSize, function (v) {
      st.tileSize = Math.round(v);
      draw();
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 310, { breakpoint: 460, minH: 340 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const res = M.evaluateFlashAttention({
        seqLen: 4096,
        headDim: 64,
        sramKB: 128,
        tileBr: st.tileSize,
        tileBc: st.tileSize,
        bytesPerElem: 2
      });

      dom.readouts.pairs.val.textContent = res.Tr + '×' + res.Tc;
      dom.readouts.sramUsed.val.textContent = U.fmt(res.sramRequiredKB, 1) + ' KB';
      dom.readouts.sramFit.val.textContent = res.fitsSram ? 'Fits (128 KB)' : 'Too Large';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 20;
      const innerW = Math.max(200, w - padX * 2);

      drawClampedText(ctx, 'Reusing Tiles Inside Fast On-Chip Memory', padX, 20, { x: 0, y: 0, w: w, h: 32 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });

      const hbmY = 40;
      const hbmH = Math.round((h - 60) * 0.40);
      const gapH = Math.round((h - 60) * 0.20);
      const sramY = hbmY + hbmH + gapH;
      const sramH = Math.max(82, h - 18 - sramY);

      // Off-chip HBM box
      U.drawRect(ctx, padX, hbmY, innerW, hbmH, {
        fill: pal.surface,
        stroke: pal.border,
        lineWidth: 1.2,
        r: 2
      });
      drawClampedText(ctx, 'Main Memory (HBM · N = 4096, d = 64)', padX + 12, hbmY + 16, { x: padX, y: hbmY, w: innerW, h: 28 }, {
        font: U.FONT_MONO_BOLD,
        color: pal.textMuted
      });

      const visTiles = 4;
      const totalSteps = visTiles * visTiles;
      const stepFloat = (st.phase * 1.35) % totalSteps;
      const stepIdx = Math.floor(stepFloat);
      const frac = stepFloat - stepIdx;
      const activeI = Math.floor(stepIdx / visTiles);
      const activeJ = stepIdx % visTiles;

      const blocks = [
        { name: 'Q', color: pal.teal, active: activeI },
        { name: 'K', color: pal.blue, active: activeJ },
        { name: 'V', color: pal.amber, active: activeJ },
        { name: 'O', color: pal.teal, active: activeI }
      ];
      const matY = hbmY + 32;
      const matH = Math.max(40, hbmH - 42);
      const bGap = 14;
      const bW = Math.max(42, (innerW - 24 - bGap * 3) / 4);

      for (let b = 0; b < blocks.length; b++) {
        const bx = padX + 12 + b * (bW + bGap);
        const blk = blocks[b];
        U.drawRect(ctx, bx, matY, bW, matH, {
          fill: pal.canvasBg,
          stroke: pal.border,
          r: 1
        });
        const rowH = matH / visTiles;
        for (let r = 0; r < visTiles; r++) {
          const ry = matY + r * rowH;
          const isAct = r === blk.active;
          ctx.fillStyle = isAct ? U.withAlpha(blk.color, 0.72) : U.withAlpha(blk.color, 0.14);
          ctx.fillRect(bx + 1, ry + 1, bW - 2, Math.max(3, rowH - 2));
        }
        U.drawLabelPill(ctx, blk.name, bx + bW * 0.5, matY + matH * 0.5, pal, {
          font: U.FONT_MONO_BOLD,
          color: pal.inkStrong,
          bg: pal.canvasBg,
          border: blk.color,
          padX: 8,
          padY: 3
        });
      }

      // Streaming arrows between HBM and SRAM (wide lanes outside center status pill)
      const midY1 = hbmY + hbmH;
      const midY2 = sramY;
      const laneX = [padX + innerW * 0.14, padX + innerW * 0.86];

      U.drawDashed(ctx, laneX[0], midY1 + 2, laneX[0], midY2 - 2, pal.teal, [4, 4], 1.6);
      U.drawDashed(ctx, laneX[1], midY1 + 2, laneX[1], midY2 - 2, pal.amber, [4, 4], 1.6);
      const downY = U.lerp(midY1 + 6, midY2 - 6, frac);
      const upY = U.lerp(midY2 - 6, midY1 + 6, frac);
      ctx.fillStyle = pal.teal;
      ctx.fillRect(laneX[0] - 5, downY - 4, 10, 8);
      ctx.fillStyle = pal.amber;
      ctx.fillRect(laneX[1] - 5, upY - 4, 10, 8);

      U.drawLabelPill(
        ctx,
        'Tile (' + (activeI + 1) + ', ' + (activeJ + 1) + ') · Skips huge N×N write',
        w * 0.5,
        (midY1 + midY2) * 0.5,
        pal,
        {
          font: U.FONT_MONO,
          color: pal.textMuted,
          bg: pal.canvasBg,
          border: pal.border,
          clampTo: { x: padX + 4, y: midY1, w: innerW - 8, h: gapH }
        }
      );

      // On-chip SRAM box
      const sramAccent = res.fitsSram ? pal.teal : pal.cardinal;
      U.drawRect(ctx, padX, sramY, innerW, sramH, {
        fill: res.fitsSram ? pal.tealSoft : pal.cardinalSoft,
        stroke: sramAccent,
        lineWidth: 1.8,
        r: 2
      });
      drawClampedText(
        ctx,
        'Fast On-Chip Memory (' + U.fmt(res.sramRequiredKB, 1) + ' / 128 KB)',
        padX + 12,
        sramY + 16,
        { x: padX, y: sramY, w: innerW, h: 28 },
        { font: U.FONT_MONO_BOLD, color: res.fitsSram ? pal.inkStrong : pal.cardinal }
      );

      const subY = sramY + 32;
      const subH = Math.max(36, sramH - 42);
      const subGap = 12;
      const subW = (innerW - 24 - subGap) * 0.5;

      U.drawRect(ctx, padX + 12, subY, subW, subH, {
        fill: pal.canvasBg,
        stroke: pal.teal,
        r: 2
      });
      drawClampedText(
        ctx,
        'Tile Math (Q · K · V)',
        padX + 12 + subW * 0.5,
        subY + subH * 0.5,
        { x: padX + 12, y: subY, w: subW, h: subH },
        { font: U.FONT_MONO_BOLD, color: pal.inkStrong, align: 'center' }
      );

      const rx = padX + 12 + subW + subGap;
      U.drawRect(ctx, rx, subY, subW, subH, {
        fill: pal.canvasBg,
        stroke: pal.amber,
        r: 2
      });
      drawClampedText(
        ctx,
        'Running Softmax (m, l, O)',
        rx + subW * 0.5,
        subY + subH * 0.5,
        { x: rx, y: subY, w: subW, h: subH },
        { font: U.FONT_MONO_BOLD, color: pal.amber, align: 'center' }
      );
    }

    api.registerAnimationLoop(function (dt) {
      if (!st.playing || !st.active) return;
      st.phase += dt;
      draw();
    });

    draw();
    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: function () { st.active = true; draw(); },
      onSlideLeave: function () { st.active = false; }
    };
  });

  /* =========================================================================
   * Lab 18: flash-hbm-lab (Slide 19 - Standard vs. FlashAttention HBM Traffic)
   * ========================================================================= */

  U.registerLab('flash-hbm-lab', function (mountEl, api) {
    const st = {
      seqLen: 8192,
      tileSize: 128
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: false,
      readouts: [
        { id: 'stdHbm', label: 'Standard IO' },
        { id: 'flashHbm', label: 'Flash IO' },
        { id: 'cut', label: 'Traffic Cut' }
      ],
      sliders: [
        {
          id: 'seqLen',
          label: 'Sequence length N',
          min: 512,
          max: 16384,
          step: 512,
          value: st.seqLen,
          format: function (v) { return String(Math.round(v)); }
        },
        {
          id: 'tileSize',
          label: 'Tile size B_r',
          min: 32,
          max: 256,
          step: 32,
          value: st.tileSize,
          format: function (v) { const n = Math.round(v); return n + '×' + n; }
        }
      ]
    });

    bindSlider(dom.sliders.seqLen, function (v) { st.seqLen = Math.round(v); draw(); });
    bindSlider(dom.sliders.tileSize, function (v) { st.tileSize = Math.round(v); draw(); });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 300, { breakpoint: 460, minH: 330 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const res = M.evaluateFlashAttention({
        seqLen: st.seqLen,
        headDim: 64,
        sramKB: 128,
        tileBr: st.tileSize,
        tileBc: st.tileSize,
        bytesPerElem: 2
      });

      dom.readouts.stdHbm.val.textContent = fmtMB(res.standardHbmMB);
      dom.readouts.flashHbm.val.textContent = fmtMB(res.flashHbmMB);
      dom.readouts.cut.val.textContent = U.fmt(res.hbmTrafficReduction, 2) + 'x';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 20;
      const barW = Math.max(160, w - padX * 2);

      drawClampedText(
        ctx,
        'Keeping Attention Inside Fast Chip Memory',
        padX,
        22,
        { x: 0, y: 0, w: w >= 460 ? w * 0.72 : w, h: 36 },
        { font: U.FONT_SANS_BOLD, color: pal.inkStrong }
      );
      if (w >= 460) {
        drawClampedText(
          ctx,
          U.fmt(res.hbmTrafficReduction, 2) + 'x IO cut',
          w - padX,
          22,
          { x: w * 0.72, y: 0, w: w * 0.28, h: 36 },
          { font: U.FONT_MONO_BOLD, color: pal.teal, align: 'right' }
        );
      }

      const maxMB = Math.max(res.standardHbmMB, res.flashHbmMB, 1);
      const barH = 34;

      // Standard Attention bar
      const y1 = 68;
      drawClampedText(ctx, 'Standard Attention (writes full N×N)', padX, y1 - 14, { x: padX, y: y1 - 28, w: barW * 0.65, h: 24 }, {
        font: U.FONT_SANS,
        color: pal.textMuted
      });
      drawClampedText(ctx, fmtMB(res.standardHbmMB), padX + barW, y1 - 14, { x: padX + barW * 0.65, y: y1 - 28, w: barW * 0.35, h: 24 }, {
        font: U.FONT_MONO_BOLD,
        color: pal.cardinal,
        align: 'right'
      });
      U.drawRect(ctx, padX, y1, barW, barH, { fill: pal.surface, stroke: pal.border, r: 2 });
      const stdW = Math.max(6, (res.standardHbmMB / maxMB) * (barW - 2));
      ctx.fillStyle = pal.cardinal;
      ctx.fillRect(padX + 1, y1 + 1, stdW, barH - 2);

      // FlashAttention bar
      const y2 = y1 + barH + 46;
      drawClampedText(ctx, 'FlashAttention (tile = ' + st.tileSize + '×' + st.tileSize + ' on-chip)', padX, y2 - 14, { x: padX, y: y2 - 28, w: barW * 0.65, h: 24 }, {
        font: U.FONT_SANS,
        color: pal.textMuted
      });
      drawClampedText(ctx, fmtMB(res.flashHbmMB), padX + barW, y2 - 14, { x: padX + barW * 0.65, y: y2 - 28, w: barW * 0.35, h: 24 }, {
        font: U.FONT_MONO_BOLD,
        color: pal.teal,
        align: 'right'
      });
      U.drawRect(ctx, padX, y2, barW, barH, { fill: pal.surface, stroke: pal.border, r: 2 });
      const flW = Math.max(6, (res.flashHbmMB / maxMB) * (barW - 2));
      ctx.fillStyle = pal.teal;
      ctx.fillRect(padX + 1, y2 + 1, flW, barH - 2);

      // Saved HBM traffic callout inside the empty portion of FlashAttention track
      const gapStart = padX + flW + 6;
      const gapEnd = padX + barW - 6;
      if (gapEnd - gapStart > 90) {
        U.drawDashed(ctx, gapStart, y2 + barH * 0.5, gapEnd, y2 + barH * 0.5, pal.teal, [4, 4], 1.4);
        U.drawLabelPill(
          ctx,
          U.fmt(res.hbmTrafficReduction, 2) + 'x less memory traffic',
          (gapStart + gapEnd) * 0.5,
          y2 + barH * 0.5,
          pal,
          {
            font: U.FONT_MONO_BOLD,
            bg: pal.surface,
            border: pal.teal,
            color: pal.teal,
            boxH: 24,
            padX: 8,
            clampTo: { x: padX, y: y2 - 2, w: barW, h: barH + 4 }
          }
        );
      }

      // Clean bottom SRAM Fit meter
      const sramTop = Math.min(h - 62, y2 + barH + 34);
      U.drawDivider(ctx, padX, sramTop - 14, padX + barW, sramTop - 14, pal);

      const sramCol = res.fitsSram ? pal.teal : pal.cardinal;
      drawClampedText(ctx, 'Fast Chip Memory Used (128 KB limit)', padX, sramTop + 4, { x: padX, y: sramTop - 10, w: barW * 0.58, h: 26 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });
      drawClampedText(
        ctx,
        U.fmt(res.sramRequiredKB, 1) + ' / 128 KB · ' + (res.fitsSram ? 'Fits' : 'Too Large'),
        padX + barW,
        sramTop + 4,
        { x: padX + barW * 0.58, y: sramTop - 10, w: barW * 0.42, h: 26 },
        { font: U.FONT_MONO_BOLD, color: sramCol, align: 'right' }
      );

      const meterY = sramTop + 20;
      const meterH = 18;
      U.drawRect(ctx, padX, meterY, barW, meterH, {
        fill: pal.surface,
        stroke: res.fitsSram ? pal.border : pal.cardinal,
        lineWidth: res.fitsSram ? 1 : 1.6,
        r: 2
      });
      const fillF = U.clamp(res.sramUtilization, 0, 1);
      ctx.fillStyle = sramCol;
      ctx.fillRect(padX + 1, meterY + 1, Math.max(4, fillF * (barW - 2)), meterH - 2);
      if (!res.fitsSram) {
        drawHatchedRect(ctx, padX + 1, meterY + 1, barW - 2, meterH - 2, U.withAlpha('#FFFFFF', 0.35), 7);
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
   * Lab 19: fp-bits-lab (Slide 20 - Floating-Point Bit Layout Inspector)
   * ========================================================================= */

  U.registerLab('fp-bits-lab', function (mountEl, api) {
    const TEST_VALUE = 3.14159;
    const FORMAT_PILLS = [
      { id: 'FP32', label: 'FP32' },
      { id: 'TF32', label: 'TF32' },
      { id: 'BF16', label: 'BF16' },
      { id: 'FP16', label: 'FP16' },
      { id: 'FP8_E4M3', label: 'FP8 E4M3' }
    ];

    const st = { formatKey: 'BF16' };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'bits', label: 'Bit Split' },
        { id: 'quant', label: 'Stored Value' },
        { id: 'relErr', label: 'Rounding Error' }
      ]
    });

    U.createPillGroup(dom.toolbar, FORMAT_PILLS, st.formatKey, function (id) {
      st.formatKey = id;
      draw();
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 290, { breakpoint: 460, minH: 320 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const q = M.quantizeFloatFormat(TEST_VALUE, st.formatKey);
      const f = q.format;

      dom.readouts.bits.val.textContent = '1 · ' + f.expBits + ' · ' + f.mantBits;
      dom.readouts.quant.val.textContent = Number(q.quantized).toPrecision(6).replace(/0+$/, '').replace(/\.$/, '');
      dom.readouts.relErr.val.textContent = fmtPct(q.relError);

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 20;
      const innerW = Math.max(200, w - padX * 2);

      // Header (strictly disjoint left and right boxes)
      drawClampedText(ctx, 'Sign, Range (Exp), and Accuracy (Mantissa)', padX, 24, { x: 0, y: 0, w: w >= 480 ? w * 0.72 : w, h: 36 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });
      if (w >= 480) {
        drawClampedText(ctx, f.key.replace('_', ' ') + ' · π ≈ 3.14159', w - padX, 24, { x: w * 0.72, y: 0, w: w * 0.28, h: 36 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right'
        });
      }

      // Assemble bit array
      const bits = [{ v: q.sign[0], col: pal.cardinal, acc: 'cardinal', grp: 'S' }];
      for (let i = 0; i < q.exp.length; i++) bits.push({ v: q.exp[i], col: pal.teal, acc: 'teal', grp: 'E' });
      for (let i = 0; i < q.mant.length; i++) bits.push({ v: q.mant[i], col: pal.amber, acc: 'amber', grp: 'M' });

      const nBits = bits.length;
      const grpGap = 12;
      const minCellW = 17;
      const wrapTwo = nBits * minCellW + grpGap * 2 > innerW;

      let stripBottomY = 0;
      if (!wrapTwo) {
        const cellW = Math.min(46, Math.floor((innerW - grpGap * 2) / nBits));
        const stripW = cellW * nBits + grpGap * 2;
        const startX = padX + Math.floor((innerW - stripW) * 0.5);
        const cellH = Math.min(62, Math.max(46, Math.round(h * 0.24)));
        const cellY = Math.round(h * 0.32);

        let cx = startX;
        let expStartX = 0;
        let expEndX = 0;
        let mantStartX = 0;
        let mantEndX = 0;

        for (let i = 0; i < nBits; i++) {
          if (i === 1) {
            cx += grpGap;
            expStartX = cx;
          }
          if (i === 1 + f.expBits) {
            expEndX = cx - 2;
            cx += grpGap;
            mantStartX = cx;
          }
          const b = bits[i];
          U.drawRect(ctx, cx, cellY, cellW - 2, cellH, {
            fill: b.v ? b.col : U.withAlpha(b.col, 0.16),
            stroke: b.col,
            lineWidth: 1.4,
            r: 2
          });
          ctx.save();
          ctx.font = U.FONT_MONO_BOLD;
          ctx.fillStyle = b.v ? contrastOnFill(pal, b.acc) : pal.inkStrong;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(b.v), cx + (cellW - 2) * 0.5, cellY + cellH * 0.5 + 0.5);
          ctx.restore();
          cx += cellW;
        }
        mantEndX = cx - 2;
        stripBottomY = cellY + cellH;

        // Crisp architectural field brackets beneath the strip
        const brY = stripBottomY + 12;
        function drawBracket(x1, x2, col, label) {
          ctx.save();
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x1, brY - 4);
          ctx.lineTo(x1, brY);
          ctx.lineTo(x2, brY);
          ctx.lineTo(x2, brY - 4);
          ctx.stroke();
          ctx.restore();
          drawClampedText(ctx, label, (x1 + x2) * 0.5, brY + 16, { x: padX, y: brY, w: innerW, h: 30 }, {
            font: U.FONT_MONO_BOLD,
            color: col,
            align: 'center'
          });
        }
        drawBracket(startX, startX + cellW - 2, pal.cardinal, 'S');
        drawBracket(expStartX, expEndX, pal.teal, 'Range (' + f.expBits + 'b)');
        drawBracket(mantStartX, mantEndX, pal.amber, 'Acc (' + f.mantBits + 'b)');
        stripBottomY = brY + 34;
      } else {
        // Balanced 2-row strip for FP32 on narrow mobile screens
        const split = Math.ceil(nBits / 2);
        const rows = [bits.slice(0, split), bits.slice(split)];
        const cellH = 38;
        const startY = Math.round(h * 0.24);
        for (let r = 0; r < 2; r++) {
          const row = rows[r];
          const cw = Math.min(34, Math.floor((innerW - grpGap) / row.length));
          let cx = padX;
          const ry = startY + r * (cellH + 12);
          for (let i = 0; i < row.length; i++) {
            const gi = r * split + i;
            if (gi === 1 || gi === 1 + f.expBits) cx += grpGap * 0.5;
            const b = row[i];
            U.drawRect(ctx, cx, ry, Math.max(15, cw - 2), cellH, {
              fill: b.v ? b.col : U.withAlpha(b.col, 0.16),
              stroke: b.col,
              lineWidth: 1.2,
              r: 2
            });
            ctx.save();
            ctx.font = U.FONT_MONO_BOLD;
            ctx.fillStyle = b.v ? contrastOnFill(pal, b.acc) : pal.inkStrong;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(b.v), cx + Math.max(15, cw - 2) * 0.5, ry + cellH * 0.5 + 0.5);
            ctx.restore();
            cx += cw;
          }
          stripBottomY = ry + cellH;
        }
        drawLegendRow(
          ctx,
          [
            { label: 'Sign (1b)', color: pal.cardinal },
            { label: 'Range (' + f.expBits + 'b)', color: pal.teal },
            { label: 'Accuracy (' + f.mantBits + 'b)', color: pal.amber }
          ],
          padX,
          stripBottomY + 22,
          innerW,
          pal
        );
      }

      // Clean decoded formula footer
      const footY = h - 24;
      U.drawDivider(ctx, padX, footY - 18, w - padX, footY - 18, pal);
      drawClampedText(
        ctx,
        'Stored = ' + Number(q.quantized).toPrecision(6).replace(/0+$/, '').replace(/\.$/, '') + ' · Step ε = 2^-' + f.mantBits + ' · Bias ' + f.bias,
        w * 0.5,
        footY,
        { x: padX, y: footY - 14, w: innerW, h: 28 },
        { font: U.FONT_MONO, color: pal.text, align: 'center' }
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
   * Lab 20: fp-range-lab (Slide 21 - 6-Format Dynamic Range & Underflow Needle)
   * ========================================================================= */

  U.registerLab('fp-range-lab', function (mountEl, api) {
    const FORMAT_KEYS = ['FP32', 'TF32', 'BF16', 'FP16', 'FP8_E4M3', 'FP8_E5M2'];
    const FORMAT_LABELS = {
      FP32: 'FP32',
      TF32: 'TF32',
      BF16: 'BF16',
      FP16: 'FP16',
      FP8_E4M3: 'FP8 E4M3',
      FP8_E5M2: 'FP8 E5M2'
    };

    const st = { logMag: -8 };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: false,
      readouts: [
        { id: 'testX', label: 'Test Value' },
        { id: 'bf16', label: 'BF16 Status' },
        { id: 'fp16', label: 'FP16 Status' }
      ],
      sliders: [
        {
          id: 'logMag',
          label: 'Number size (10^x)',
          min: -12,
          max: 6,
          step: 0.25,
          value: st.logMag,
          format: function (v) { return '10^' + (v >= 0 ? '+' : '') + Number(v).toFixed(2); }
        }
      ]
    });

    bindSlider(dom.sliders.logMag, function (v) {
      st.logMag = v;
      draw();
    });

    function fmtState(q) {
      if (q.overflow) return q.format.hasInf ? 'Overflow' : 'Saturated';
      if (q.underflow) return 'Underflow';
      if (q.isSubnormal) return 'Subnormal';
      return 'Normal';
    }

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 310, { breakpoint: 460, minH: 350 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const xVal = Math.pow(10, st.logMag);
      const qBf16 = M.quantizeFloatFormat(xVal, 'BF16');
      const qFp16 = M.quantizeFloatFormat(xVal, 'FP16');

      dom.readouts.testX.val.textContent = xVal.toExponential(1);
      dom.readouts.bf16.val.textContent = fmtState(qBf16);
      dom.readouts.fp16.val.textContent = fmtState(qFp16);

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 16;
      const showStatusCol = w >= 480;
      const labelColW = 96;
      const statusColW = showStatusCol ? 96 : 0;
      const plotX = padX + labelColW;
      const plotW = Math.max(130, w - padX * 2 - labelColW - statusColW);
      const plotY = 48;
      const plotH = Math.max(160, h - plotY - 46);

      drawClampedText(ctx, 'Number Range vs. Decimal Accuracy', padX, 20, { x: 0, y: 0, w: w >= 470 ? w - 210 : w, h: 32 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });
      if (w >= 470) {
        drawLegendRow(
          ctx,
          [
            { label: 'Full Range', color: pal.teal },
            { label: 'Tiny Tail', color: pal.amber }
          ],
          w - padX - 196,
          20,
          196,
          pal
        );
      }

      const minLog = -15;
      const maxLog = 10;
      const ticks = [-12, -6, 0, 6];
      function mapX(lg) {
        return plotX + U.clamp((lg - minLog) / (maxLog - minLog), 0, 1) * plotW;
      }

      U.drawGrid(ctx, { x: plotX, y: plotY, w: plotW, h: plotH }, {
        pal: pal,
        xFracs: ticks.map(function (t) { return (t - minLog) / (maxLog - minLog); }),
        rows: 0,
        showAxes: true,
        boxed: true
      });

      const rowH = plotH / FORMAT_KEYS.length;
      const barH = Math.min(20, Math.max(12, rowH - 12));
      const needleX = mapX(st.logMag);

      for (let i = 0; i < FORMAT_KEYS.length; i++) {
        const fk = FORMAT_KEYS[i];
        const f = M.FLOAT_FORMATS[fk];
        const q = M.quantizeFloatFormat(xVal, fk);
        const stLbl = fmtState(q);
        const isAlert = q.overflow || q.underflow;
        const ry = plotY + i * rowH;
        const cy = ry + rowH * 0.5;

        drawClampedText(ctx, FORMAT_LABELS[fk], padX, cy, { x: padX, y: ry, w: labelColW - 6, h: rowH }, {
          font: U.FONT_MONO_BOLD,
          color: isAlert ? pal.cardinal : pal.inkStrong
        });

        const xSub = mapX(Math.log10(f.minSubnormal));
        const xMin = mapX(Math.log10(f.minNormal));
        const xMax = mapX(Math.log10(f.maxNormal));

        if (xMin > xSub + 1) {
          ctx.fillStyle = U.withAlpha(pal.amber, 0.72);
          ctx.fillRect(xSub, cy - barH * 0.5, xMin - xSub, barH);
        }
        ctx.fillStyle = isAlert ? U.withAlpha(pal.blue, 0.48) : U.withAlpha(pal.teal, 0.78);
        ctx.fillRect(xMin, cy - barH * 0.5, Math.max(3, xMax - xMin), barH);

        // Edge continuation triangles for 8-bit exponent formats (10^-38 .. 10^+38)
        if (Math.log10(f.minNormal) < minLog) {
          ctx.fillStyle = pal.inkStrong;
          ctx.beginPath();
          ctx.moveTo(plotX + 3, cy);
          ctx.lineTo(plotX + 10, cy - 5);
          ctx.lineTo(plotX + 10, cy + 5);
          ctx.closePath();
          ctx.fill();
        }
        if (Math.log10(f.maxNormal) > maxLog) {
          ctx.fillStyle = pal.inkStrong;
          ctx.beginPath();
          ctx.moveTo(plotX + plotW - 3, cy);
          ctx.lineTo(plotX + plotW - 10, cy - 5);
          ctx.lineTo(plotX + plotW - 10, cy + 5);
          ctx.closePath();
          ctx.fill();
        }

        // Intersection indicator dot on needle
        const dotCol = isAlert ? pal.cardinal : (q.isSubnormal ? pal.amber : pal.teal);
        ctx.beginPath();
        ctx.arc(needleX, cy, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = dotCol;
        ctx.fill();
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        if (showStatusCol) {
          drawClampedText(ctx, stLbl, w - padX, cy, { x: plotX + plotW + 6, y: ry, w: statusColW - 6, h: rowH }, {
            font: U.FONT_MONO,
            color: dotCol,
            align: 'right'
          });
        }
      }

      // Live vertical test needle
      U.drawDashed(ctx, needleX, plotY - 4, needleX, plotY + plotH + 4, pal.cardinal, [4, 3], 2);

      // X-axis ticks
      for (let i = 0; i < ticks.length; i++) {
        const tk = ticks[i];
        drawClampedText(ctx, '10^' + tk, mapX(tk), plotY + plotH + 14, { x: plotX - 14, y: plotY + plotH, w: plotW + 28, h: 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'center'
        });
      }
      drawClampedText(ctx, 'Number Size |x| (powers of 10)', plotX + plotW * 0.5, h - 11, { x: 0, y: h - 22, w: w, h: 22 }, {
        font: U.FONT_SANS,
        color: pal.textMuted,
        align: 'center'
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
   * Lab 21: scicomp-intensity-lab (Slide 22 - 5 Scientific Kernels Intensity I)
   * ========================================================================= */

  U.registerLab('scicomp-intensity-lab', function (mountEl, api) {
    const KERNEL_ORDER = [
      { id: 'spmv_csr', label: 'Sparse Mesh' },
      { id: 'stencil3d', label: '3D Stencil' },
      { id: 'fft3d', label: '3D Wave FFT' },
      { id: 'fno_surrogate', label: 'AI Physics' },
      { id: 'dense_gemm', label: 'Dense Matrix' }
    ];

    const st = { gridN: 128 };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: false,
      readouts: [
        { id: 'spmvI', label: 'Sparse Mesh' },
        { id: 'gemmI', label: 'Dense Matrix' },
        { id: 'ridge', label: '64-Bit Balance' }
      ],
      sliders: [
        {
          id: 'gridN',
          label: 'Grid size N',
          min: 32,
          max: 512,
          step: 32,
          value: st.gridN,
          format: function (v) { return 'N = ' + Math.round(v); }
        }
      ]
    });

    bindSlider(dom.sliders.gridN, function (v) {
      st.gridN = Math.round(v);
      draw();
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 310, { breakpoint: 460, minH: 340 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const results = KERNEL_ORDER.map(function (k) {
        return {
          label: k.label,
          res: M.evaluateSciCompKernel({ kernelId: k.id, gridN: st.gridN, precision: 'fp64' })
        };
      });

      const spmvRes = results[0].res;
      const gemmRes = results[4].res;
      const ridge = spmvRes.h100.ridgePoint; // 20.0 FLOP/B for H100 FP64

      dom.readouts.spmvI.val.textContent = U.fmt(spmvRes.arithmeticIntensity, 2) + ' FLOP/B';
      dom.readouts.gemmI.val.textContent = U.fmt(gemmRes.arithmeticIntensity, 0) + ' FLOP/B';
      dom.readouts.ridge.val.textContent = U.fmt(ridge, 1) + ' FLOP/B';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 16;
      const labelColW = w < 450 ? 114 : 134;
      const valColW = 72;
      const plotX = padX + labelColW;
      const plotW = Math.max(120, w - padX * 2 - labelColW - valColW);
      const plotY = 48;
      const plotH = Math.max(150, h - plotY - 46);

      drawClampedText(ctx, 'Physics Meshes vs. Dense AI Math', padX, 20, { x: 0, y: 0, w: w, h: 32 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });

      const minLog = -1; // 0.1
      const maxLog = 3;  // 1000
      const ticks = [0.1, 1, 10, 100, 1000];
      function mapX(val) {
        const lg = Math.log10(Math.max(0.1, val));
        return plotX + U.clamp((lg - minLog) / (maxLog - minLog), 0, 1) * plotW;
      }

      const ridgeX = mapX(ridge);

      // Subtle shaded compute-bound region right of ridge
      ctx.fillStyle = U.withAlpha(pal.teal, 0.08);
      ctx.fillRect(ridgeX, plotY, plotX + plotW - ridgeX, plotH);

      U.drawGrid(ctx, { x: plotX, y: plotY, w: plotW, h: plotH }, {
        pal: pal,
        xFracs: ticks.map(function (v) { return (Math.log10(v) - minLog) / (maxLog - minLog); }),
        rows: 0,
        showAxes: true,
        boxed: true
      });

      const rowH = plotH / results.length;
      const barH = Math.min(24, Math.max(14, rowH - 12));

      for (let i = 0; i < results.length; i++) {
        const item = results[i];
        const inten = item.res.arithmeticIntensity;
        const isComp = inten >= ridge;
        const col = isComp ? pal.teal : (inten < 0.5 ? pal.cardinal : pal.amber);
        const ry = plotY + i * rowH;
        const cy = ry + rowH * 0.5;

        drawClampedText(ctx, item.label, padX, cy, { x: padX, y: ry, w: labelColW - 8, h: rowH }, {
          font: U.FONT_SANS_BOLD,
          color: pal.inkStrong
        });

        const bw = Math.max(5, mapX(inten) - plotX);
        U.drawRect(ctx, plotX + 1, cy - barH * 0.5, bw - 1, barH, {
          fill: U.withAlpha(col, 0.30),
          stroke: col,
          lineWidth: 1.5,
          r: 2
        });

        const txt = inten < 1 ? U.fmt(inten, 2) : (inten < 10 ? U.fmt(inten, 1) : U.fmt(inten, 0));
        drawClampedText(ctx, txt, w - padX, cy, { x: plotX + plotW + 4, y: ry, w: valColW - 4, h: rowH }, {
          font: U.FONT_MONO_BOLD,
          color: col,
          align: 'right'
        });
      }

      // Vertical H100 FP64 ridge line
      U.drawDashed(ctx, ridgeX, plotY - 2, ridgeX, plotY + plotH + 2, pal.cardinal, [5, 4], 1.8);
      U.drawLabelPill(ctx, 'Balance = ' + U.fmt(ridge, 0), ridgeX, plotY + 14, pal, {
        font: U.FONT_MONO_BOLD,
        bg: pal.surface,
        border: pal.cardinal,
        color: pal.cardinal,
        boxH: 22,
        padX: 7,
        clampTo: { x: plotX, y: plotY, w: plotW, h: plotH }
      });

      // X ticks
      for (let i = 0; i < ticks.length; i++) {
        const v = ticks[i];
        const lbl = v >= 1000 ? '1k' : String(v);
        drawClampedText(ctx, lbl, mapX(v), plotY + plotH + 14, { x: plotX - 14, y: plotY + plotH, w: plotW + 28, h: 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'center'
        });
      }
      drawClampedText(ctx, 'Math per Byte Moved (FLOP/B, log10 scale)', plotX + plotW * 0.5, h - 11, { x: 0, y: h - 22, w: w, h: 22 }, {
        font: U.FONT_SANS,
        color: pal.textMuted,
        align: 'center'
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
   * Lab 22: scicomp-fp64-lab (Slide 23 - H100 Native FP64 vs. TPU v5p)
   * ========================================================================= */

  U.registerLab('scicomp-fp64-lab', function (mountEl, api) {
    const st = {
      kernelId: 'dense_gemm',
      precision: 'fp64'
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'h100', label: 'GPU H100' },
        { id: 'tpu', label: 'TPU v5p' },
        { id: 'leader', label: 'Best Fit' }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'stencil3d', label: '3D Stencil' },
        { id: 'spmv_csr', label: 'Sparse Mesh' },
        { id: 'dense_gemm', label: 'Dense Matrix' },
        { id: 'fno_surrogate', label: 'AI Physics' }
      ],
      st.kernelId,
      function (id) {
        st.kernelId = id;
        draw();
      }
    );

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'fp64', label: '64-Bit (FP64)' },
        { id: 'bf16', label: '16-Bit (BF16)' }
      ],
      st.precision,
      function (id) {
        st.precision = id;
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 300, { breakpoint: 460, minH: 330 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const res = M.evaluateSciCompKernel({
        kernelId: st.kernelId,
        gridN: 128,
        precision: st.precision
      });

      const hVal = res.h100.effectiveTflops;
      const tVal = res.tpuV5p.effectiveTflops;

      dom.readouts.h100.val.textContent = U.fmt(hVal, hVal < 10 ? 2 : 1) + ' TF/s';
      dom.readouts.tpu.val.textContent = U.fmt(tVal, tVal < 10 ? 2 : 1) + ' TF/s';
      dom.readouts.leader.val.textContent = res.recommended;

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 20;
      const ratio = res.speedupH100OverTpu;
      const ratioTxt = ratio >= 1.05
        ? 'H100 ' + U.fmt(ratio, ratio < 10 ? 1 : 0) + 'x faster'
        : (ratio <= 0.95 ? 'TPU ' + U.fmt(1 / ratio, 1) + 'x faster' : 'Parity');
      const rightTag = res.fp64EmulationWarning ? (ratioTxt + ' · Emulated') : ratioTxt;

      drawClampedText(
        ctx,
        '64-Bit Scientific Math vs. 16-Bit AI Math',
        padX,
        20,
        { x: 0, y: 0, w: w >= 470 ? w * 0.60 : w, h: 32 },
        { font: U.FONT_SANS_BOLD, color: pal.inkStrong }
      );
      if (w >= 470) {
        drawClampedText(ctx, rightTag, w - padX, 20, { x: w * 0.60, y: 0, w: w * 0.40, h: 32 }, {
          font: U.FONT_MONO_BOLD,
          color: res.fp64EmulationWarning ? pal.amber : (ratio >= 1.25 ? pal.cardinal : pal.teal),
          align: 'right'
        });
      }

      const plotY = 48;
      const plotH = Math.max(130, h - plotY - 68);
      const plotBox = { x: padX + 44, y: plotY, w: Math.max(160, w - padX * 2 - 44), h: plotH };

      const maxVal = Math.max(hVal, tVal, 1);
      const rawStep = (maxVal * 1.2) / 4;
      const pow10 = Math.pow(10, Math.floor(Math.log10(Math.max(1e-6, rawStep))));
      const normStep = rawStep / pow10;
      const niceUnit = normStep <= 1 ? 1 : normStep <= 2 ? 2 : normStep <= 2.5 ? 2.5 : normStep <= 5 ? 5 : 10;
      const yCap = niceUnit * pow10 * 4;

      U.drawGrid(ctx, plotBox, {
        pal: pal,
        cols: 0,
        rows: 4,
        showAxes: true,
        boxed: true
      });

      // Clean round Y ticks
      for (let i = 0; i <= 4; i++) {
        const frac = i / 4;
        const v = yCap * frac;
        const ty = plotBox.y + (1 - frac) * plotBox.h;
        const lbl = i === 0 ? '0' : (v >= 10 || Math.abs(v - Math.round(v)) < 0.01 ? String(Math.round(v)) : U.fmt(v, 1));
        drawClampedText(ctx, lbl, plotBox.x - 8, ty, { x: 0, y: plotBox.y - 12, w: plotBox.x, h: plotBox.h + 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right'
        });
      }

      // Side-by-side tall vertical columns (H100 vs TPU v5p)
      const cols = [
        {
          name: 'NVIDIA H100',
          val: hVal,
          suit: res.h100Suitability,
          color: pal.cardinal,
          cx: plotBox.x + plotBox.w * 0.30
        },
        {
          name: 'Google TPU v5p',
          val: tVal,
          suit: res.tpuSuitability,
          color: pal.teal,
          cx: plotBox.x + plotBox.w * 0.70
        }
      ];

      const colW = Math.min(116, Math.max(54, plotBox.w * 0.24));

      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        const barH = Math.max(6, (c.val / yCap) * (plotBox.h - 4));
        const bx = c.cx - colW * 0.5;
        const by = plotBox.y + plotBox.h - barH;

        U.drawRect(ctx, bx, by, colW, barH, {
          fill: U.withAlpha(c.color, 0.28),
          stroke: c.color,
          lineWidth: 2,
          r: 2
        });

        // Achieved TFLOP/s value cleanly above bar
        const valStr = U.fmt(c.val, c.val < 10 ? 2 : 1) + ' TF/s';
        drawClampedText(
          ctx,
          valStr,
          c.cx,
          Math.max(plotBox.y + 14, by - 14),
          { x: plotBox.x, y: plotBox.y, w: plotBox.w, h: plotBox.h },
          { font: U.FONT_MONO_BOLD, color: c.color, align: 'center' }
        );

        // Device label + suitability below baseline
        drawClampedText(ctx, c.name, c.cx, plotBox.y + plotBox.h + 18, { x: 0, y: plotBox.y + plotBox.h, w: w, h: 32 }, {
          font: U.FONT_SANS_BOLD,
          color: pal.inkStrong,
          align: 'center'
        });
        drawClampedText(ctx, 'Fit: ' + c.suit + '%', c.cx, plotBox.y + plotBox.h + 38, { x: 0, y: plotBox.y + plotBox.h + 22, w: w, h: 28 }, {
          font: U.FONT_MONO,
          color: c.color,
          align: 'center'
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
   * Lab 23: mixed-prec-lab (Slide 24 - Mixed-Precision Accumulation Drift)
   * ========================================================================= */

  U.registerLab('mixed-prec-lab', function (mountEl, api) {
    const MAX_K = 2048;

    // Precompute bit-exact quantized dot-product accumulation trajectories via M.quantizeFloatFormat
    const fp16ErrSeries = new Float64Array(MAX_K + 1);
    const mixedErrSeries = new Float64Array(MAX_K + 1);
    const fp32ErrSeries = new Float64Array(MAX_K + 1);

    (function buildExactDriftSeries() {
      let exactSum = 0;
      let fp16Acc = 0;
      let mixedAcc = 0;
      let fp32Acc = 0;

      for (let k = 1; k <= MAX_K; k++) {
        const a = 1.12 + 0.52 * Math.sin(0.63 * k + 0.25);
        const b = 0.96 + 0.44 * Math.cos(0.41 * k + 0.85);
        const prodExact = a * b;
        exactSum += prodExact;

        // 1. Pure FP16 multiply + FP16 accumulation (swamping as accumulator grows)
        const a16 = M.quantizeFloatFormat(a, 'FP16').quantized;
        const b16 = M.quantizeFloatFormat(b, 'FP16').quantized;
        const p16 = M.quantizeFloatFormat(a16 * b16, 'FP16').quantized;
        fp16Acc = M.quantizeFloatFormat(fp16Acc + p16, 'FP16').quantized;

        // 2. Mixed precision: BF16 x BF16 inputs accumulated in FP32
        const aBf = M.quantizeFloatFormat(a, 'BF16').quantized;
        const bBf = M.quantizeFloatFormat(b, 'BF16').quantized;
        mixedAcc = M.quantizeFloatFormat(mixedAcc + aBf * bBf, 'FP32').quantized;

        // 3. Pure FP32 reference
        const a32 = M.quantizeFloatFormat(a, 'FP32').quantized;
        const b32 = M.quantizeFloatFormat(b, 'FP32').quantized;
        fp32Acc = M.quantizeFloatFormat(fp32Acc + a32 * b32, 'FP32').quantized;

        const denom = Math.max(1e-12, Math.abs(exactSum));
        fp16ErrSeries[k] = Math.abs(fp16Acc - exactSum) / denom;
        mixedErrSeries[k] = Math.abs(mixedAcc - exactSum) / denom;
        fp32ErrSeries[k] = Math.abs(fp32Acc - exactSum) / denom;
      }
    })();

    const h100Spec = M.HARDWARE_SPECS.h100;
    const tensorSpeedup = h100Spec.peakTflops.bf16 / Math.max(1, h100Spec.peakTflops.fp32);

    const st = { vecK: 1536 };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: false,
      readouts: [
        { id: 'fp16Err', label: '16-Bit Error' },
        { id: 'mixedErr', label: 'Mixed 32b Error' },
        { id: 'speedup', label: 'Matrix Speedup' }
      ],
      sliders: [
        {
          id: 'vecK',
          label: 'Vector length K',
          min: 64,
          max: MAX_K,
          step: 64,
          value: st.vecK,
          format: function (v) { return 'K = ' + Math.round(v); }
        }
      ]
    });

    bindSlider(dom.sliders.vecK, function (v) {
      st.vecK = Math.round(v);
      draw();
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 310, { breakpoint: 460, minH: 340 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const K = U.clamp(st.vecK, 64, MAX_K);
      const err16 = fp16ErrSeries[K];
      const errMix = mixedErrSeries[K];

      dom.readouts.fp16Err.val.textContent = fmtPct(err16);
      dom.readouts.mixedErr.val.textContent = fmtPct(errMix);
      dom.readouts.speedup.val.textContent = U.fmt(tensorSpeedup, 1) + 'x';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padL = 62;
      const padR = 18;
      const padT = 46;
      const padB = 46;
      const pBox = {
        x: padL,
        y: padT,
        w: Math.max(160, w - padL - padR),
        h: Math.max(120, h - padT - padB)
      };

      const inlineLeg = w >= 580;
      drawClampedText(ctx, 'Fast Multiply + 32-Bit Safe Sum', 16, 18, {
        x: 0,
        y: 0,
        w: inlineLeg ? w - 310 : w,
        h: 32
      }, { font: U.FONT_SANS_BOLD, color: pal.inkStrong });

      if (inlineLeg) {
        drawLegendRow(
          ctx,
          [
            { label: '16b Sum', color: pal.cardinal },
            { label: 'Mixed 32b', color: pal.teal },
            { label: 'Full 32b', color: pal.blue }
          ],
          w - 304,
          18,
          296,
          pal
        );
      }

      // Log10 error % window: 1e-6 % (-6) to 100 % (+2)
      const minLogY = -6;
      const maxLogY = 2;
      const yExps = [-6, -4, -2, 0, 2];

      function mapX(kVal) {
        return pBox.x + U.clamp((kVal - 1) / Math.max(1, K - 1), 0, 1) * pBox.w;
      }
      function mapY(relErr) {
        const pct = Math.max(1e-6, relErr * 100);
        const lg = Math.log10(pct);
        return pBox.y + (1 - U.clamp((lg - minLogY) / (maxLogY - minLogY), 0, 1)) * pBox.h;
      }

      const xFracs = [0, 0.25, 0.5, 0.75, 1];
      U.drawGrid(ctx, pBox, {
        pal: pal,
        xFracs: xFracs,
        yFracs: yExps.map(function (e) { return 1 - (e - minLogY) / (maxLogY - minLogY); }),
        showAxes: true,
        boxed: true
      });

      function plotSeries(series, color, lw, dashed) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        if (dashed) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        const step = Math.max(1, Math.floor(K / 180));
        let started = false;
        for (let k = 1; k <= K; k += step) {
          const px = mapX(k);
          const py = mapY(series[k]);
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.lineTo(mapX(K), mapY(series[K]));
        ctx.stroke();
        ctx.restore();
      }

      plotSeries(fp32ErrSeries, pal.blue, 1.8, true);
      plotSeries(mixedErrSeries, pal.teal, 2.4, false);
      plotSeries(fp16ErrSeries, pal.cardinal, 2.4, false);

      // Endpoint dots at K
      const endX = mapX(K);
      const endDots = [
        { val: err16, color: pal.cardinal },
        { val: errMix, color: pal.teal }
      ];
      for (let i = 0; i < endDots.length; i++) {
        const ey = mapY(endDots[i].val);
        ctx.beginPath();
        ctx.arc(endX, ey, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = endDots[i].color;
        ctx.fill();
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      if (!inlineLeg) {
        drawLegendRow(
          ctx,
          [
            { label: '16b Sum', color: pal.cardinal },
            { label: 'Mixed 32b', color: pal.teal },
            { label: 'Full 32b', color: pal.blue }
          ],
          pBox.x + 8,
          pBox.y + 14,
          pBox.w - 16,
          pal
        );
      }

      // Y ticks
      const yLabels = { '-6': '10^-6', '-4': '10^-4', '-2': '0.01%', '0': '1%', '2': '100%' };
      for (let i = 0; i < yExps.length; i++) {
        const e = yExps[i];
        const ty = pBox.y + (1 - (e - minLogY) / (maxLogY - minLogY)) * pBox.h;
        drawClampedText(ctx, yLabels[String(e)] || ('10^' + e), pBox.x - 8, ty, { x: 0, y: pBox.y - 12, w: padL, h: pBox.h + 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right'
        });
      }

      // X ticks
      for (let i = 0; i < xFracs.length; i++) {
        const kv = Math.max(1, Math.round(xFracs[i] * K));
        const tx = pBox.x + xFracs[i] * pBox.w;
        drawClampedText(ctx, String(kv), tx, pBox.y + pBox.h + 14, { x: pBox.x - 16, y: pBox.y + pBox.h, w: pBox.w + 32, h: 24 }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'center'
        });
      }
      drawClampedText(ctx, 'Terms Added Together (1 .. K)', pBox.x + pBox.w * 0.5, h - 12, { x: 0, y: h - 24, w: w, h: 24 }, {
        font: U.FONT_SANS,
        color: pal.textMuted,
        align: 'center'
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
