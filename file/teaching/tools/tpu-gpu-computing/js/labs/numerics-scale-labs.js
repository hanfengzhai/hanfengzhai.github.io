/* ============================================================================
 * TPU & GPU Computing: Numerics, Scientific Computing & Distributed Scaling Labs
 * Interactive HTML5 Canvas Simulators (Labs 9 through 16, Slides 10 through 17)
 *
 * Strictly enforces:
 *   - >= 15px canvas font floor (exclusively via TPUGPU.utils.FONT_* constants)
 *   - Pure Swiss-editorial geometry (sharp 0-2px corners, matte mineral accents)
 *   - Dynamic dual-theme palette lookup via api.getPalette() on every draw()
 *   - Real quantitative physics bindings via window.TPUGPU.models
 * ============================================================================ */

(function () {
  'use strict';

  const TPUGPU = (window.TPUGPU = window.TPUGPU || {});
  const M = TPUGPU.models || window.HwModels;
  const U = TPUGPU.utils;

  if (!M || !U) {
    console.warn('numerics-scale-labs: TPUGPU.models or TPUGPU.utils not loaded.');
    return;
  }

  /* =========================================================================
   * Shared Canvas & Formatting Helpers
   * ========================================================================= */

  function contrastOnFill(pal, accentKey) {
    if (pal && pal.theme === 'light') {
      return '#FFFFFF';
    }
    if (accentKey === 'cardinal') {
      return '#FFFFFF';
    }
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
    const gapItem = 14;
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
      if (it.hatched) {
        U.drawRect(ctx, cx, cy - swatch * 0.5, swatch, swatch, {
          fill: pal.surface,
          stroke: pal.border,
          r: 1
        });
        drawHatchedRect(ctx, cx, cy - swatch * 0.5, swatch, swatch, it.color, 4);
      } else {
        ctx.fillStyle = it.color;
        ctx.fillRect(cx, cy - swatch * 0.5, swatch, swatch);
      }
      ctx.fillStyle = pal.text;
      ctx.fillText(it.label, cx + swatch + gapLabel, cy + 0.5);
      cx += itemW + gapItem;
    }
    ctx.restore();
    return cy;
  }

  function fmtMB(mb) {
    if (!Number.isFinite(mb)) return 'Inf';
    if (mb >= 1000) return U.fmt(mb / 1000, 2) + ' GB';
    if (mb >= 100) return Math.round(mb) + ' MB';
    if (mb >= 10) return U.fmt(mb, 1) + ' MB';
    return U.fmt(mb, 2) + ' MB';
  }

  function fmtMs(ms) {
    if (!Number.isFinite(ms)) return 'Inf';
    if (ms >= 100) return U.fmt(ms, 0) + ' ms';
    if (ms >= 10) return U.fmt(ms, 1) + ' ms';
    if (ms >= 1) return U.fmt(ms, 2) + ' ms';
    return U.fmt(ms, 3) + ' ms';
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
   * Lab 9: tiling-sram-lab (Slide 10 - Tiling, Fusion & FlashAttention)
   * ========================================================================= */

  U.registerLab('tiling-sram-lab', function (mountEl, api) {
    const st = {
      mode: 'flash',
      playing: true,
      active: false,
      seqLen: 8192,
      tileSize: 128,
      sramKB: 192,
      phase: 0
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'stdHbm', label: 'Std HBM' },
        { id: 'flashHbm', label: 'Flash HBM' },
        { id: 'reduction', label: 'HBM Reduction' },
        { id: 'sramFit', label: 'SRAM Fit' }
      ],
      sliders: [
        {
          id: 'seqLen',
          label: 'Seq len N',
          min: 512,
          max: 16384,
          step: 512,
          value: st.seqLen,
          format: function (v) { return String(Math.round(v)); }
        },
        {
          id: 'tileSize',
          label: 'Tile size B_r = B_c',
          min: 32,
          max: 256,
          step: 32,
          value: st.tileSize,
          format: function (v) { const n = Math.round(v); return n + '×' + n; }
        },
        {
          id: 'sramKB',
          label: 'SRAM (KB)',
          min: 64,
          max: 256,
          step: 32,
          value: st.sramKB,
          format: function (v) { return Math.round(v) + ' KB'; }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'flash', label: 'FlashAttention (Tiled)' },
        { id: 'standard', label: 'Standard Attention' }
      ],
      st.mode,
      function (id) {
        st.mode = id;
        draw();
      }
    );

    const playGroup = U.createPillGroup(
      dom.toolbar,
      [{ id: 'toggle', label: 'Pause', actionOnly: true }],
      '',
      function () {
        st.playing = !st.playing;
        playGroup.buttons.toggle.textContent = st.playing ? 'Pause' : 'Play';
        draw();
      }
    );

    bindSlider(dom.sliders.seqLen, function (v) { st.seqLen = Math.round(v); draw(); });
    bindSlider(dom.sliders.tileSize, function (v) { st.tileSize = Math.round(v); draw(); });
    bindSlider(dom.sliders.sramKB, function (v) { st.sramKB = Math.round(v); draw(); });

    function drawDataflowPanel(ctx, box, pal, res) {
      const isFlash = st.mode === 'flash';
      const pad = 12;
      const innerX = box.x + pad;
      const innerW = Math.max(120, box.w - pad * 2);

      drawClampedText(
        ctx,
        isFlash ? 'FlashAttention: SRAM Tiled Stream' : 'Standard Attention: HBM N×N Write',
        innerX,
        box.y + 14,
        box,
        { font: U.FONT_SANS_BOLD, color: pal.inkStrong, align: 'left' }
      );

      const hbmY = box.y + 32;
      const hbmH = Math.max(76, Math.round((box.h - 46) * 0.42));
      const gapH = Math.max(30, Math.round((box.h - 46) * 0.16));
      const sramY = hbmY + hbmH + gapH;
      const sramH = Math.max(74, box.y + box.h - pad - sramY);

      // Off-chip HBM container
      U.drawRect(ctx, innerX, hbmY, innerW, hbmH, {
        fill: pal.surface,
        stroke: isFlash ? pal.border : pal.cardinal,
        lineWidth: isFlash ? 1 : 1.5,
        r: 2
      });
      drawClampedText(ctx, 'HBM (Off-Chip DRAM)', innerX + 8, hbmY + 13, { x: innerX, y: hbmY, w: innerW, h: hbmH }, {
        font: U.FONT_MONO_BOLD,
        color: pal.textMuted
      });

      const visTiles = 4;
      const totalSteps = visTiles * visTiles;
      const stepFloat = (st.phase * 1.4) % totalSteps;
      const stepIdx = Math.floor(stepFloat);
      const frac = stepFloat - stepIdx;
      const activeI = Math.floor(stepIdx / visTiles);
      const activeJ = stepIdx % visTiles;

      const matY = hbmY + 26;
      const matH = Math.max(34, hbmH - 34);

      if (isFlash) {
        const blocks = [
          { name: 'Q', color: pal.teal, activeIdx: activeI },
          { name: 'K', color: pal.blue, activeIdx: activeJ },
          { name: 'V', color: pal.amber, activeIdx: activeJ },
          { name: 'O', color: pal.teal, activeIdx: activeI }
        ];
        const bGap = 8;
        const bW = Math.max(32, (innerW - 16 - bGap * 3) / 4);
        for (let b = 0; b < blocks.length; b++) {
          const bx = innerX + 8 + b * (bW + bGap);
          const blk = blocks[b];
          U.drawRect(ctx, bx, matY, bW, matH, {
            fill: pal.canvasBg,
            stroke: pal.border,
            r: 1
          });
          const rowH = matH / visTiles;
          for (let r = 0; r < visTiles; r++) {
            const ry = matY + r * rowH;
            const isActive = r === blk.activeIdx;
            ctx.fillStyle = isActive ? U.withAlpha(blk.color, 0.72) : U.withAlpha(blk.color, 0.14);
            ctx.fillRect(bx + 1, ry + 1, bW - 2, Math.max(2, rowH - 2));
          }
          drawClampedText(ctx, blk.name, bx + bW * 0.5, matY + matH * 0.5, { x: bx, y: matY, w: bW, h: matH }, {
            font: U.FONT_MONO_BOLD,
            color: pal.inkStrong,
            align: 'center'
          });
        }
      } else {
        // Standard attention: Q, K, V plus giant quadratic S/P (N x N) matrix in HBM
        const leftGrpW = Math.max(84, innerW * 0.42);
        const rightMatX = innerX + 8 + leftGrpW + 10;
        const rightMatW = Math.max(60, innerX + innerW - 8 - rightMatX);
        const smallGap = 5;
        const sW = Math.max(22, (leftGrpW - smallGap * 2) / 3);
        const names = ['Q', 'K', 'V'];
        const cols = [pal.teal, pal.blue, pal.amber];
        for (let b = 0; b < 3; b++) {
          const bx = innerX + 8 + b * (sW + smallGap);
          U.drawRect(ctx, bx, matY, sW, matH, {
            fill: U.withAlpha(cols[b], 0.22),
            stroke: cols[b],
            r: 1
          });
          drawClampedText(ctx, names[b], bx + sW * 0.5, matY + matH * 0.5, { x: bx, y: matY, w: sW, h: matH }, {
            font: U.FONT_MONO_BOLD,
            color: pal.inkStrong,
            align: 'center'
          });
        }

        // Materialized N x N score/prob matrix in HBM
        const pulse = 0.22 + 0.24 * Math.abs(Math.sin(st.phase * 2.2));
        U.drawRect(ctx, rightMatX, matY, rightMatW, matH, {
          fill: U.withAlpha(pal.cardinal, pulse),
          stroke: pal.cardinal,
          lineWidth: 1.5,
          r: 1
        });
        const cellW = rightMatW / visTiles;
        const cellH = matH / visTiles;
        ctx.strokeStyle = U.withAlpha(pal.cardinal, 0.4);
        ctx.lineWidth = 1;
        for (let k = 1; k < visTiles; k++) {
          ctx.beginPath();
          ctx.moveTo(rightMatX + k * cellW, matY);
          ctx.lineTo(rightMatX + k * cellW, matY + matH);
          ctx.moveTo(rightMatX, matY + k * cellH);
          ctx.lineTo(rightMatX + rightMatW, matY + k * cellH);
          ctx.stroke();
        }
        drawClampedText(
          ctx,
          'S, P (N×N)',
          rightMatX + rightMatW * 0.5,
          matY + matH * 0.5,
          { x: rightMatX, y: matY, w: rightMatW, h: matH },
          { font: U.FONT_MONO_BOLD, color: pal.inkStrong, align: 'center' }
        );
      }

      // Transfer channel between HBM and SRAM
      const midY1 = hbmY + hbmH;
      const midY2 = sramY;
      if (isFlash) {
        const lanes = [
          { x: innerX + innerW * 0.22, dir: 1, color: pal.teal, label: 'Q,K,V' },
          { x: innerX + innerW * 0.78, dir: -1, color: pal.teal, label: 'O_i' }
        ];
        for (let l = 0; l < lanes.length; l++) {
          const ln = lanes[l];
          U.drawDashed(ctx, ln.x, midY1 + 2, ln.x, midY2 - 2, U.withAlpha(ln.color, 0.55), [4, 4], 1.5);
          const py = ln.dir > 0
            ? U.lerp(midY1 + 5, midY2 - 5, frac)
            : U.lerp(midY2 - 5, midY1 + 5, frac);
          ctx.fillStyle = ln.color;
          ctx.fillRect(ln.x - 5, py - 4, 10, 8);
        }
        drawClampedText(
          ctx,
          'Tile (' + (activeI + 1) + ',' + (activeJ + 1) + ') streamed',
          innerX + innerW * 0.5,
          (midY1 + midY2) * 0.5,
          { x: innerX, y: midY1, w: innerW, h: gapH },
          { font: U.FONT_MONO, color: pal.textMuted, align: 'center' }
        );
      } else {
        const tripX = [innerX + innerW * 0.22, innerX + innerW * 0.5, innerX + innerW * 0.78];
        for (let k = 0; k < tripX.length; k++) {
          const tx = tripX[k];
          U.drawArrow(ctx, tx - 5, midY1 + 3, tx - 5, midY2 - 3, pal.cardinal, 1.5, 7);
          U.drawArrow(ctx, tx + 5, midY2 - 3, tx + 5, midY1 + 3, pal.cardinal, 1.5, 7);
          const py = U.lerp(midY1 + 5, midY2 - 5, (frac + k * 0.33) % 1);
          ctx.fillStyle = pal.cardinal;
          ctx.fillRect(tx - 8, py - 3, 6, 6);
        }
      }

      // On-chip SRAM container
      const sramStroke = isFlash ? (res.fitsSram ? pal.teal : pal.cardinal) : pal.border;
      U.drawRect(ctx, innerX, sramY, innerW, sramH, {
        fill: isFlash ? (res.fitsSram ? pal.tealSoft : pal.cardinalSoft) : pal.surface,
        stroke: sramStroke,
        lineWidth: 1.5,
        r: 2
      });
      drawClampedText(
        ctx,
        'On-Chip SRAM (' + st.sramKB + ' KB)',
        innerX + 8,
        sramY + 13,
        { x: innerX, y: sramY, w: innerW, h: sramH },
        { font: U.FONT_MONO_BOLD, color: isFlash && !res.fitsSram ? pal.cardinal : pal.inkStrong }
      );

      const boxY = sramY + 26;
      const boxH = Math.max(30, sramH - 34);

      if (isFlash) {
        const subGap = 6;
        const leftW = (innerW - 16 - subGap) * 0.52;
        const rightW = innerW - 16 - subGap - leftW;
        U.drawRect(ctx, innerX + 8, boxY, leftW, boxH, {
          fill: pal.canvasBg,
          stroke: pal.teal,
          r: 1
        });
        drawClampedText(
          ctx,
          'Q_i · K_j · V_j',
          innerX + 8 + leftW * 0.5,
          boxY + boxH * 0.5,
          { x: innerX + 8, y: boxY, w: leftW, h: boxH },
          { font: U.FONT_MONO, color: pal.inkStrong, align: 'center' }
        );

        const rx = innerX + 8 + leftW + subGap;
        U.drawRect(ctx, rx, boxY, rightW, boxH, {
          fill: pal.canvasBg,
          stroke: pal.amber,
          r: 1
        });
        drawClampedText(
          ctx,
          'Online Softmax (m,l)',
          rx + rightW * 0.5,
          boxY + boxH * 0.5,
          { x: rx, y: boxY, w: rightW, h: boxH },
          { font: U.FONT_MONO, color: pal.amber, align: 'center' }
        );
      } else {
        const stages = ['1. QK^T → HBM', '2. Softmax → HBM', '3. PV → HBM'];
        const sGap = 6;
        const stW = Math.max(36, (innerW - 16 - sGap * 2) / 3);
        const curStage = Math.floor((st.phase * 1.1) % 3);
        for (let k = 0; k < stages.length; k++) {
          const sx = innerX + 8 + k * (stW + sGap);
          const act = k === curStage;
          U.drawRect(ctx, sx, boxY, stW, boxH, {
            fill: act ? pal.cardinalSoft : pal.canvasBg,
            stroke: act ? pal.cardinal : pal.border,
            r: 1
          });
          drawClampedText(
            ctx,
            stages[k],
            sx + stW * 0.5,
            boxY + boxH * 0.5,
            { x: sx, y: boxY, w: stW, h: boxH },
            { font: U.FONT_MONO, color: act ? pal.cardinal : pal.textMuted, align: 'center' }
          );
        }
      }
    }

    function drawMetricsPanel(ctx, box, pal, res) {
      const pad = 12;
      const x0 = box.x + pad;
      const w0 = Math.max(100, box.w - pad * 2);
      const compact = box.h < 275;

      drawClampedText(ctx, 'HBM Traffic (per head)', x0, box.y + 14, box, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });

      const maxMB = Math.max(res.standardHbmMB, res.flashHbmMB, 1);
      const barH = compact ? 16 : 20;
      const row1Y = box.y + (compact ? 42 : 46);
      const row2Y = row1Y + (compact ? 42 : 48);

      // Standard HBM bar
      drawClampedText(ctx, 'Standard', x0, row1Y - 10, box, { font: U.FONT_SANS, color: pal.textMuted });
      drawClampedText(ctx, fmtMB(res.standardHbmMB), x0 + w0, row1Y - 10, box, {
        font: U.FONT_MONO_BOLD,
        color: pal.cardinal,
        align: 'right'
      });
      U.drawRect(ctx, x0, row1Y + 2, w0, barH, { fill: pal.surface, stroke: pal.border, r: 1 });
      const stdW = Math.max(4, (res.standardHbmMB / maxMB) * (w0 - 2));
      ctx.fillStyle = pal.cardinal;
      ctx.fillRect(x0 + 1, row1Y + 3, stdW, barH - 2);

      // Flash HBM bar
      drawClampedText(ctx, 'FlashAttention', x0, row2Y - 10, box, { font: U.FONT_SANS, color: pal.textMuted });
      drawClampedText(ctx, fmtMB(res.flashHbmMB), x0 + w0, row2Y - 10, box, {
        font: U.FONT_MONO_BOLD,
        color: pal.teal,
        align: 'right'
      });
      U.drawRect(ctx, x0, row2Y + 2, w0, barH, { fill: pal.surface, stroke: pal.border, r: 1 });
      const flW = Math.max(4, (res.flashHbmMB / maxMB) * (w0 - 2));
      ctx.fillStyle = pal.teal;
      ctx.fillRect(x0 + 1, row2Y + 3, flW, barH - 2);

      // Divider
      const divY = row2Y + barH + (compact ? 11 : 16);
      U.drawDivider(ctx, x0, divY, x0 + w0, divY, pal);

      // Arithmetic Intensity readout line
      const intY = divY + (compact ? 16 : 20);
      drawClampedText(
        ctx,
        'Intensity: ' + U.fmt(res.standardIntensity, 0) + ' → ' + U.fmt(res.flashIntensity, 0) + ' FLOP/B',
        x0,
        intY,
        box,
        { font: U.FONT_MONO, color: pal.text }
      );

      // SRAM Fit meter
      const sramLabelY = intY + (compact ? 23 : 28);
      drawClampedText(ctx, 'SRAM Fit', x0, sramLabelY, box, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });
      drawClampedText(
        ctx,
        Math.round(res.sramRequiredKB) + ' / ' + st.sramKB + ' KB',
        x0 + w0,
        sramLabelY,
        box,
        {
          font: U.FONT_MONO_BOLD,
          color: res.fitsSram ? pal.teal : pal.cardinal,
          align: 'right'
        }
      );

      const meterY = sramLabelY + 12;
      const meterH = compact ? 16 : 20;
      U.drawRect(ctx, x0, meterY, w0, meterH, {
        fill: pal.surface,
        stroke: res.fitsSram ? pal.border : pal.cardinal,
        lineWidth: res.fitsSram ? 1 : 1.5,
        r: 1
      });
      const fillFrac = U.clamp(res.sramUtilization, 0, 1);
      ctx.fillStyle = res.fitsSram ? pal.teal : pal.cardinal;
      ctx.fillRect(x0 + 1, meterY + 1, Math.max(3, fillFrac * (w0 - 2)), meterH - 2);
      if (!res.fitsSram) {
        drawHatchedRect(ctx, x0 + 1, meterY + 1, w0 - 2, meterH - 2, U.withAlpha('#FFFFFF', 0.35), 7);
      }

      const statusY = Math.min(box.y + box.h - 12, meterY + meterH + 17);
      drawClampedText(
        ctx,
        res.fitsSram
          ? 'Fits on-chip · ' + U.fmt(res.hbmTrafficReduction, 2) + 'x IO cut'
          : 'Spills SRAM · shrink B_r or raise SRAM',
        x0,
        statusY,
        box,
        { font: U.FONT_SANS, color: res.fitsSram ? pal.teal : pal.cardinal }
      );
    }

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 310, { breakpoint: 540, minH: 520 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const res = M.evaluateFlashAttention({
        seqLen: st.seqLen,
        headDim: 128,
        sramKB: st.sramKB,
        tileBr: st.tileSize,
        tileBc: st.tileSize,
        bytesPerElem: 2
      });

      dom.readouts.stdHbm.val.textContent = fmtMB(res.standardHbmMB);
      dom.readouts.flashHbm.val.textContent = fmtMB(res.flashHbmMB);
      dom.readouts.reduction.val.textContent = U.fmt(res.hbmTrafficReduction, 2) + 'x';
      dom.readouts.sramFit.val.textContent = res.fitsSram
        ? 'OK (' + Math.round(res.sramRequiredKB) + ' KB)'
        : 'Spill (' + Math.round(res.sramRequiredKB) + ' KB)';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const stacked = w < 540;
      if (stacked) {
        const topH = Math.round(h * 0.52);
        const topBox = { x: 0, y: 0, w: w, h: topH };
        const botBox = { x: 0, y: topH + 2, w: w, h: h - topH - 2 };
        drawDataflowPanel(ctx, topBox, pal, res);
        U.drawDivider(ctx, 12, topH + 1, w - 12, topH + 1, pal);
        drawMetricsPanel(ctx, botBox, pal, res);
      } else {
        const leftW = Math.round(w * 0.57);
        const leftBox = { x: 0, y: 0, w: leftW, h: h };
        const rightBox = { x: leftW + 2, y: 0, w: w - leftW - 2, h: h };
        drawDataflowPanel(ctx, leftBox, pal, res);
        U.drawDivider(ctx, leftW + 1, 12, leftW + 1, h - 12, pal);
        drawMetricsPanel(ctx, rightBox, pal, res);
      }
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
   * Lab 10: precision-bit-lab (Slide 11 - Low-Precision Arithmetic & Formats)
   * ========================================================================= */

  U.registerLab('precision-bit-lab', function (mountEl, api) {
    const FORMAT_KEYS = ['FP32', 'TF32', 'BF16', 'FP16', 'FP8_E4M3', 'FP8_E5M2'];
    const FORMAT_LABELS = {
      FP32: 'FP32',
      TF32: 'TF32',
      BF16: 'BF16',
      FP16: 'FP16',
      FP8_E4M3: 'FP8 E4M3',
      FP8_E5M2: 'FP8 E5M2'
    };

    const st = {
      formatKey: 'BF16',
      sign: 1,
      logMag: 0,
      mantOffset: 3.14
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'inputX', label: 'Input x' },
        { id: 'quantX', label: 'Quantized x̂' },
        { id: 'relErr', label: 'Rel Error' },
        { id: 'status', label: 'Status' }
      ],
      sliders: [
        {
          id: 'logMag',
          label: 'Log_10 magnitude',
          min: -12,
          max: 6,
          step: 0.25,
          value: st.logMag,
          format: function (v) { return (v >= 0 ? '+' : '') + Number(v).toFixed(2); }
        },
        {
          id: 'mantOffset',
          label: 'Mantissa offset',
          min: 1.0,
          max: 9.99,
          step: 0.03,
          value: st.mantOffset,
          format: function (v) { return Number(v).toFixed(2); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      FORMAT_KEYS.map(function (k) { return { id: k, label: FORMAT_LABELS[k] }; }),
      st.formatKey,
      function (id) {
        st.formatKey = id;
        draw();
      }
    );

    const signGroup = U.createPillGroup(
      dom.toolbar,
      [{ id: 'flip', label: 'Sign: +', actionOnly: true }],
      '',
      function () {
        st.sign = -st.sign;
        signGroup.buttons.flip.textContent = st.sign > 0 ? 'Sign: +' : 'Sign: -';
        draw();
      }
    );

    bindSlider(dom.sliders.logMag, function (v) { st.logMag = v; draw(); });
    bindSlider(dom.sliders.mantOffset, function (v) { st.mantOffset = v; draw(); });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 340, { breakpoint: 480, minH: 440 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const xVal = st.sign * st.mantOffset * Math.pow(10, st.logMag);
      const q = M.quantizeFloatFormat(xVal, st.formatKey);
      const fmtSpec = q.format;

      dom.readouts.inputX.val.textContent = U.fmtSci(q.input);
      dom.readouts.quantX.val.textContent = Number.isFinite(q.quantized)
        ? U.fmtSci(q.quantized)
        : (q.quantized > 0 ? '+Inf' : '-Inf');

      if (q.overflow) {
        dom.readouts.relErr.val.textContent = fmtSpec.hasInf ? 'Inf' : U.fmtSci(q.relError);
        dom.readouts.status.val.textContent = fmtSpec.hasInf ? 'Overflow (Inf)' : 'Saturated';
      } else if (q.underflow) {
        dom.readouts.relErr.val.textContent = '100%';
        dom.readouts.status.val.textContent = 'Underflow (0)';
      } else {
        dom.readouts.relErr.val.textContent = q.relError === 0
          ? '0.00%'
          : (q.relError < 1e-4 ? q.relError.toExponential(1) : (q.relError * 100).toFixed(2) + '%');
        dom.readouts.status.val.textContent = q.isSubnormal ? 'Subnormal' : 'Normal';
      }

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 14;
      const innerW = Math.max(180, w - padX * 2);

      // Build unified bit list with group tags
      const allBits = [];
      allBits.push({ bit: q.sign[0], group: 'sign', color: pal.cardinal, accent: 'cardinal' });
      for (let i = 0; i < q.exp.length; i++) {
        allBits.push({ bit: q.exp[i], group: 'exp', color: pal.teal, accent: 'teal' });
      }
      for (let i = 0; i < q.mant.length; i++) {
        allBits.push({ bit: q.mant[i], group: 'mant', color: pal.amber, accent: 'amber' });
      }

      const nBits = allBits.length;
      const groupGap = 8;
      const minCellW = 16;
      const needsWrap = nBits * minCellW + groupGap * 2 > innerW;
      const topZoneH = Math.round(h * (needsWrap ? 0.42 : 0.36));

      /* ---------- Top Zone: Exact Bit-Field Cells ---------- */
      drawClampedText(
        ctx,
        FORMAT_LABELS[st.formatKey] + ' (' + fmtSpec.totalBits + 'b: 1S · ' + fmtSpec.expBits + 'E · ' + fmtSpec.mantBits + 'M)',
        padX,
        16,
        { x: 0, y: 0, w: w >= 430 ? w - 110 : w, h: 32 },
        { font: U.FONT_SANS_BOLD, color: pal.inkStrong }
      );
      if (w >= 430) {
        drawClampedText(
          ctx,
          'ε = 2^-' + fmtSpec.mantBits,
          w - padX,
          16,
          { x: w - 115, y: 0, w: 115, h: 32 },
          { font: U.FONT_MONO, color: pal.textMuted, align: 'right' }
        );
      }

      let cellEndY = 0;
      if (!needsWrap) {
        const cellW = Math.min(34, Math.floor((innerW - groupGap * 2) / nBits));
        const totalStripW = cellW * nBits + groupGap * 2;
        const startX = padX + Math.floor((innerW - totalStripW) * 0.5);
        const cellH = Math.min(38, Math.max(28, topZoneH - 68));
        const cellY = 34;

        let cx = startX;
        for (let i = 0; i < nBits; i++) {
          if (i === 1 || i === 1 + fmtSpec.expBits) cx += groupGap;
          const b = allBits[i];
          U.drawRect(ctx, cx, cellY, cellW - 1, cellH, {
            fill: b.bit ? b.color : U.withAlpha(b.color, 0.16),
            stroke: b.color,
            lineWidth: 1,
            r: 1
          });
          ctx.save();
          ctx.font = U.FONT_MONO_BOLD;
          ctx.fillStyle = b.bit ? contrastOnFill(pal, b.accent) : pal.inkStrong;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(b.bit), cx + (cellW - 1) * 0.5, cellY + cellH * 0.5 + 0.5);
          ctx.restore();
          cx += cellW;
        }
        cellEndY = cellY + cellH;
      } else {
        // Split cleanly into two balanced rows so every 0/1 bit stays >= 15px readable
        const splitIdx = Math.ceil(nBits / 2);
        const row1 = allBits.slice(0, splitIdx);
        const row2 = allBits.slice(splitIdx);
        const cellH = 26;
        const expEnd = 1 + fmtSpec.expBits;
        const r1Gaps = (1 < splitIdx ? 1 : 0) + (expEnd < splitIdx ? 1 : 0);
        const r1W = Math.min(28, Math.floor((innerW - r1Gaps * groupGap) / row1.length));
        const r2W = Math.min(28, Math.floor(innerW / Math.max(1, row2.length)));
        let cx = padX;
        for (let i = 0; i < row1.length; i++) {
          if (i === 1 || i === expEnd) cx += groupGap;
          const b = row1[i];
          U.drawRect(ctx, cx, 32, Math.max(15, r1W - 1), cellH, {
            fill: b.bit ? b.color : U.withAlpha(b.color, 0.16),
            stroke: b.color,
            r: 1
          });
          ctx.save();
          ctx.font = U.FONT_MONO_BOLD;
          ctx.fillStyle = b.bit ? contrastOnFill(pal, b.accent) : pal.inkStrong;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(b.bit), cx + Math.max(15, r1W - 1) * 0.5, 32 + cellH * 0.5 + 0.5);
          ctx.restore();
          cx += r1W;
        }
        cx = padX;
        const y2 = 32 + cellH + 6;
        for (let i = 0; i < row2.length; i++) {
          const b = row2[i];
          U.drawRect(ctx, cx, y2, Math.max(15, r2W - 1), cellH, {
            fill: b.bit ? b.color : U.withAlpha(b.color, 0.16),
            stroke: b.color,
            r: 1
          });
          ctx.save();
          ctx.font = U.FONT_MONO_BOLD;
          ctx.fillStyle = b.bit ? contrastOnFill(pal, b.accent) : pal.inkStrong;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(b.bit), cx + Math.max(15, r2W - 1) * 0.5, y2 + cellH * 0.5 + 0.5);
          ctx.restore();
          cx += r2W;
        }
        cellEndY = y2 + cellH;
      }

      // Field legend row under bit cells
      const legY = Math.max(cellEndY + 16, topZoneH - 12);
      drawLegendRow(
        ctx,
        [
          { label: 'Sign (1b)', color: pal.cardinal },
          { label: 'Exp (' + fmtSpec.expBits + 'b)', color: pal.teal },
          { label: 'Mant (' + fmtSpec.mantBits + 'b)', color: pal.amber }
        ],
        padX,
        legY,
        innerW,
        pal
      );

      /* ---------- Bottom Zone: Dynamic Range Comparison Across 6 Formats ---------- */
      const divY = Math.max(topZoneH, legY + 14);
      U.drawDivider(ctx, padX, divY, w - padX, divY, pal);

      const botTitleY = divY + 16;
      drawClampedText(ctx, 'Log10 Dynamic Range (Normal & Subnormal)', padX, botTitleY, { x: 0, y: divY, w: w, h: 30 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });

      const labelColW = 98;
      const plotX = padX + labelColW;
      const plotW = Math.max(120, w - padX - plotX - 10);
      const plotY = botTitleY + 14;
      const axisReserveH = 26;
      const plotH = Math.max(88, h - plotY - axisReserveH);

      const minLog = -15;
      const maxLog = 10;
      function mapLogX(lg) {
        const t = (U.clamp(lg, minLog, maxLog) - minLog) / (maxLog - minLog);
        return plotX + t * plotW;
      }

      // Grid lines at log10 decades
      const ticks = [-12, -6, 0, 6];
      const tickFracs = ticks.map(function (tk) { return (tk - minLog) / (maxLog - minLog); });
      U.drawGrid(ctx, { x: plotX, y: plotY, w: plotW, h: plotH }, {
        pal: pal,
        xFracs: tickFracs,
        rows: 0,
        showAxes: true,
        boxed: true
      });

      const rowH = plotH / FORMAT_KEYS.length;
      const barH = Math.max(10, Math.min(16, rowH - 6));

      for (let i = 0; i < FORMAT_KEYS.length; i++) {
        const fk = FORMAT_KEYS[i];
        const f = M.FLOAT_FORMATS[fk];
        const ry = plotY + i * rowH;
        const cy = ry + rowH * 0.5;
        const isAct = fk === st.formatKey;

        if (isAct) {
          ctx.fillStyle = U.withAlpha(pal.teal, 0.12);
          ctx.fillRect(padX, ry + 1, w - padX * 2, rowH - 2);
        }

        drawClampedText(ctx, FORMAT_LABELS[fk], padX + 2, cy, { x: padX, y: ry, w: labelColW - 4, h: rowH }, {
          font: isAct ? U.FONT_MONO_BOLD : U.FONT_MONO,
          color: isAct ? pal.inkStrong : pal.textMuted
        });

        const logSub = Math.log10(f.minSubnormal);
        const logMin = Math.log10(f.minNormal);
        const logMax = Math.log10(f.maxNormal);

        const xSub = mapLogX(logSub);
        const xMin = mapLogX(logMin);
        const xMax = mapLogX(logMax);

        // Subnormal bar segment
        if (xMin > xSub + 1) {
          ctx.fillStyle = U.withAlpha(pal.amber, isAct ? 0.65 : 0.32);
          ctx.fillRect(xSub, cy - barH * 0.5, xMin - xSub, barH);
        }
        // Normal range bar
        const normW = Math.max(2, xMax - xMin);
        ctx.fillStyle = isAct ? pal.teal : U.withAlpha(pal.blue, 0.58);
        ctx.fillRect(xMin, cy - barH * 0.5, normW, barH);

        // Edge continuation ticks if format exceeds plotted window (-15..+10 -> 10^-38..10^38)
        if (logMin < minLog) {
          ctx.fillStyle = isAct ? pal.inkStrong : pal.textMuted;
          ctx.beginPath();
          ctx.moveTo(plotX + 2, cy);
          ctx.lineTo(plotX + 8, cy - 4);
          ctx.lineTo(plotX + 8, cy + 4);
          ctx.closePath();
          ctx.fill();
        }
        if (logMax > maxLog) {
          ctx.fillStyle = isAct ? pal.inkStrong : pal.textMuted;
          ctx.beginPath();
          ctx.moveTo(plotX + plotW - 2, cy);
          ctx.lineTo(plotX + plotW - 8, cy - 4);
          ctx.lineTo(plotX + plotW - 8, cy + 4);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Vertical test value needle
      const absLog = Math.log10(Math.max(1e-30, Math.abs(xVal)));
      const needleX = mapLogX(absLog);
      const isAlert = q.overflow || q.underflow;
      const needleColor = isAlert ? pal.cardinal : pal.amber;

      U.drawDashed(ctx, needleX, plotY - 2, needleX, plotY + plotH + 2, needleColor, [4, 3], 2);

      // Intersection dot on active format row
      const actIdx = FORMAT_KEYS.indexOf(st.formatKey);
      const actCy = plotY + (actIdx + 0.5) * rowH;
      ctx.beginPath();
      ctx.arc(needleX, actCy, 5, 0, Math.PI * 2);
      ctx.fillStyle = needleColor;
      ctx.fill();
      ctx.strokeStyle = pal.canvasBg;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (isAlert) {
        U.drawLabelPill(
          ctx,
          q.overflow ? (fmtSpec.hasInf ? 'OVERFLOW' : 'SATURATED') : 'UNDERFLOW',
          needleX,
          plotY + 13,
          pal,
          {
            font: U.FONT_MONO_BOLD,
            bg: pal.cardinal,
            border: pal.cardinal,
            color: '#FFFFFF',
            boxH: 22,
            padX: 6,
            clampTo: { x: plotX, y: plotY, w: plotW, h: plotH }
          }
        );
      }

      // X-axis tick labels
      const tickY = plotY + plotH + 14;
      for (let i = 0; i < ticks.length; i++) {
        const tk = ticks[i];
        const tx = mapLogX(tk);
        drawClampedText(ctx, '10^' + tk, tx, tickY, { x: plotX - 10, y: plotY + plotH, w: plotW + 20, h: axisReserveH }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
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
   * Lab 11: scicomp-spmv-lab (Slide 12 - Scientific Computing: PDEs, FFT, SpMV)
   * ========================================================================= */

  U.registerLab('scicomp-spmv-lab', function (mountEl, api) {
    const KERNEL_PILLS = [
      { id: 'stencil3d', label: '3D Stencil' },
      { id: 'spmv_csr', label: 'CSR SpMV' },
      { id: 'fft3d', label: '3D FFT' },
      { id: 'dense_gemm', label: 'Dense GEMM' },
      { id: 'fno_surrogate', label: 'FNO Surrogate' }
    ];

    const st = {
      kernelId: 'spmv_csr',
      precision: 'fp64',
      gridN: 128
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'intensity', label: 'Intensity I' },
        { id: 'h100Perf', label: 'H100 TFLOP/s' },
        { id: 'tpuPerf', label: 'TPU v5p TFLOP/s' },
        { id: 'regime', label: 'Regime' }
      ],
      sliders: [
        {
          id: 'gridN',
          label: 'Grid / Matrix N',
          min: 32,
          max: 512,
          step: 32,
          value: st.gridN,
          format: function (v) { return 'N = ' + Math.round(v); }
        }
      ]
    });

    U.createPillGroup(dom.toolbar, KERNEL_PILLS, st.kernelId, function (id) {
      st.kernelId = id;
      draw();
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'fp64', label: 'FP64' },
        { id: 'bf16', label: 'BF16' }
      ],
      st.precision,
      function (id) {
        st.precision = id;
        draw();
      }
    );

    bindSlider(dom.sliders.gridN, function (v) { st.gridN = Math.round(v); draw(); });

    function drawRooflineZone(ctx, box, pal, res) {
      const h100Hw = M.HARDWARE_SPECS.h100;
      const tpuHw = M.HARDWARE_SPECS.tpu_v5p;
      const h100Peak = res.h100.peakTflops;
      const tpuPeak = res.tpuV5p.peakTflops;

      const padL = 56;
      const padR = 14;
      const padT = 34;
      const padB = 44;
      const pBox = {
        x: box.x + padL,
        y: box.y + padT,
        w: Math.max(90, box.w - padL - padR),
        h: Math.max(80, box.h - padT - padB)
      };

      drawClampedText(
        ctx,
        'Roofline (' + st.precision.toUpperCase() + ')',
        box.x + 12,
        box.y + 14,
        { x: box.x, y: box.y, w: Math.min(165, box.w * 0.5), h: 28 },
        { font: U.FONT_SANS_BOLD, color: pal.inkStrong }
      );
      if (box.w >= 310) {
        drawLegendRow(
          ctx,
          [
            { label: 'H100', color: pal.cardinal },
            { label: 'TPU v5p', color: pal.teal }
          ],
          Math.max(box.x + 150, box.x + box.w - 165),
          box.y + 14,
          160,
          pal
        );
      }

      const minLogX = -1.2; // ~0.063
      const maxLogX = 3.2;  // ~1585
      const minLogY = -1.0; // 0.1 TFLOP/s
      const maxLogY = 3.2;  // ~1585 TFLOP/s

      function mapX(val) {
        const lg = Math.log10(Math.max(1e-4, val));
        return pBox.x + U.clamp((lg - minLogX) / (maxLogX - minLogX), 0, 1) * pBox.w;
      }
      function mapY(val) {
        const lg = Math.log10(Math.max(1e-4, val));
        return pBox.y + (1 - U.clamp((lg - minLogY) / (maxLogY - minLogY), 0, 1)) * pBox.h;
      }

      const xTicks = [0.1, 1, 10, 100, 1000];
      const yTicks = [0.1, 1, 10, 100, 1000];

      U.drawGrid(ctx, pBox, {
        pal: pal,
        xFracs: xTicks.map(function (v) { return (Math.log10(v) - minLogX) / (maxLogX - minLogX); }),
        yFracs: yTicks.map(function (v) { return 1 - (Math.log10(v) - minLogY) / (maxLogY - minLogY); }),
        showAxes: true,
        boxed: true
      });

      function strokeRoofline(peak, bw, color, dashed) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        if (dashed) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        const steps = 60;
        for (let i = 0; i <= steps; i++) {
          const lg = U.lerp(minLogX, maxLogX, i / steps);
          const inten = Math.pow(10, lg);
          const perf = Math.min(peak, inten * bw);
          const px = mapX(inten);
          const py = mapY(perf);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      strokeRoofline(h100Peak, h100Hw.hbmTBps, pal.cardinal, false);
      strokeRoofline(tpuPeak, tpuHw.hbmTBps, pal.teal, st.precision === 'fp64');

      // Active arithmetic intensity vertical marker
      const kx = mapX(res.arithmeticIntensity);
      U.drawDashed(ctx, kx, pBox.y, kx, pBox.y + pBox.h, U.withAlpha(pal.amber, 0.8), [4, 4], 1.5);

      // Achieved effective TFLOP/s markers
      const hy = mapY(res.h100.effectiveTflops);
      const ty = mapY(res.tpuV5p.effectiveTflops);

      // Ideal-to-effective penalty drop line if significant
      const hIdealY = mapY(res.h100.rooflineTflops);
      if (Math.abs(hy - hIdealY) > 4) {
        U.drawDashed(ctx, kx, hIdealY, kx, hy, U.withAlpha(pal.cardinal, 0.5), [2, 2], 1.4);
      }
      const tIdealY = mapY(res.tpuV5p.rooflineTflops);
      if (Math.abs(ty - tIdealY) > 4) {
        U.drawDashed(ctx, kx, tIdealY, kx, ty, U.withAlpha(pal.teal, 0.5), [2, 2], 1.4);
      }

      // Draw H100 marker (square)
      ctx.fillStyle = pal.cardinal;
      ctx.fillRect(kx - 6, hy - 6, 12, 12);
      ctx.strokeStyle = pal.canvasBg;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(kx - 6, hy - 6, 12, 12);

      // Draw TPU v5p marker (circle)
      ctx.beginPath();
      ctx.arc(kx, ty, 6, 0, Math.PI * 2);
      ctx.fillStyle = pal.teal;
      ctx.fill();
      ctx.strokeStyle = pal.canvasBg;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Emulation warning pill if FP64 on TPU
      if (res.fp64EmulationWarning) {
        U.drawLabelPill(ctx, 'TPU FP64 Emulated', pBox.x + pBox.w - 6, pBox.y + pBox.h - 16, pal, {
          font: U.FONT_MONO,
          bg: pal.surface,
          border: pal.amber,
          color: pal.amber,
          align: 'right',
          boxH: 22,
          padX: 7,
          clampTo: pBox
        });
      }

      // Axis ticks and units
      drawClampedText(ctx, 'TFLOP/s', pBox.x + 6, pBox.y + 12, pBox, {
        font: U.FONT_MONO,
        color: pal.textMuted,
        align: 'left'
      });
      for (let i = 0; i < xTicks.length; i++) {
        const v = xTicks[i];
        const lbl = v >= 1000 ? '1k' : String(v);
        drawClampedText(ctx, lbl, mapX(v), pBox.y + pBox.h + 12, box, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'center'
        });
      }
      for (let i = 0; i < yTicks.length; i++) {
        const v = yTicks[i];
        const lbl = v >= 1000 ? '1k' : String(v);
        drawClampedText(ctx, lbl, pBox.x - 6, mapY(v), box, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right'
        });
      }
      drawClampedText(ctx, 'Intensity I (FLOP/B)', pBox.x + pBox.w * 0.5, box.y + box.h - 10, box, {
        font: U.FONT_SANS,
        color: pal.textMuted,
        align: 'center',
        baseline: 'middle'
      });
    }

    function drawGaugeZone(ctx, box, pal, res) {
      const pad = 12;
      const x0 = box.x + pad;
      const w0 = Math.max(100, box.w - pad * 2);
      const compact = box.h < 270;

      drawClampedText(ctx, res.kernelLabel, x0, box.y + 14, box, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });

      const maxTf = Math.max(res.h100.effectiveTflops, res.tpuV5p.effectiveTflops, 0.1);
      const barH = compact ? 16 : 18;

      // Achieved TFLOP/s section
      let cy = box.y + (compact ? 38 : 42);
      drawClampedText(ctx, 'H100 (TFLOP/s)', x0, cy, box, { font: U.FONT_MONO, color: pal.text });
      drawClampedText(
        ctx,
        U.fmt(res.h100.effectiveTflops, res.h100.effectiveTflops < 10 ? 2 : 1),
        x0 + w0,
        cy,
        box,
        { font: U.FONT_MONO_BOLD, color: pal.cardinal, align: 'right' }
      );
      cy += 11;
      U.drawRect(ctx, x0, cy, w0, barH, { fill: pal.surface, stroke: pal.border, r: 1 });
      ctx.fillStyle = pal.cardinal;
      ctx.fillRect(x0 + 1, cy + 1, Math.max(3, (res.h100.effectiveTflops / maxTf) * (w0 - 2)), barH - 2);

      cy += barH + (compact ? 16 : 20);
      drawClampedText(ctx, 'TPU v5p', x0, cy, box, { font: U.FONT_MONO, color: pal.text });
      drawClampedText(
        ctx,
        U.fmt(res.tpuV5p.effectiveTflops, res.tpuV5p.effectiveTflops < 10 ? 2 : 1),
        x0 + w0,
        cy,
        box,
        { font: U.FONT_MONO_BOLD, color: pal.teal, align: 'right' }
      );
      cy += 11;
      U.drawRect(ctx, x0, cy, w0, barH, { fill: pal.surface, stroke: pal.border, r: 1 });
      ctx.fillStyle = pal.teal;
      ctx.fillRect(x0 + 1, cy + 1, Math.max(3, (res.tpuV5p.effectiveTflops / maxTf) * (w0 - 2)), barH - 2);

      // Divider
      cy += barH + (compact ? 11 : 15);
      U.drawDivider(ctx, x0, cy, x0 + w0, cy, pal);

      // Suitability gauges
      const gBarH = compact ? 13 : 15;
      cy += compact ? 15 : 18;
      drawClampedText(ctx, 'GPU Fit', x0, cy, box, { font: U.FONT_MONO, color: pal.textMuted });
      drawClampedText(ctx, res.h100Suitability + '%', x0 + w0, cy, box, {
        font: U.FONT_MONO_BOLD,
        color: pal.cardinal,
        align: 'right'
      });
      cy += 10;
      U.drawRect(ctx, x0, cy, w0, gBarH, { fill: pal.surface, stroke: pal.border, r: 1 });
      ctx.fillStyle = pal.cardinal;
      ctx.fillRect(x0 + 1, cy + 1, Math.max(3, (res.h100Suitability / 100) * (w0 - 2)), gBarH - 2);

      cy += gBarH + (compact ? 15 : 18);
      drawClampedText(ctx, 'TPU Fit', x0, cy, box, { font: U.FONT_MONO, color: pal.textMuted });
      drawClampedText(ctx, res.tpuSuitability + '%', x0 + w0, cy, box, {
        font: U.FONT_MONO_BOLD,
        color: pal.teal,
        align: 'right'
      });
      cy += 10;
      U.drawRect(ctx, x0, cy, w0, gBarH, { fill: pal.surface, stroke: pal.border, r: 1 });
      ctx.fillStyle = pal.teal;
      ctx.fillRect(x0 + 1, cy + 1, Math.max(3, (res.tpuSuitability / 100) * (w0 - 2)), gBarH - 2);

      const footY = Math.min(box.y + box.h - 12, cy + gBarH + 18);
      drawClampedText(ctx, 'Best: ' + res.recommended, x0, footY, box, {
        font: U.FONT_SANS_BOLD,
        color: res.recommended.indexOf('GPU') >= 0 ? pal.cardinal : (res.recommended.indexOf('TPU') >= 0 ? pal.teal : pal.amber)
      });
    }

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 320, { breakpoint: 540, minH: 520 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const res = M.evaluateSciCompKernel({
        kernelId: st.kernelId,
        gridN: st.gridN,
        precision: st.precision
      });

      dom.readouts.intensity.val.textContent = U.fmt(
        res.arithmeticIntensity,
        res.arithmeticIntensity < 10 ? 2 : 1
      ) + ' FLOP/B';
      dom.readouts.h100Perf.val.textContent = U.fmt(
        res.h100.effectiveTflops,
        res.h100.effectiveTflops < 10 ? 2 : 1
      );
      dom.readouts.tpuPerf.val.textContent = U.fmt(
        res.tpuV5p.effectiveTflops,
        res.tpuV5p.effectiveTflops < 10 ? 2 : 1
      );
      dom.readouts.regime.val.textContent = res.h100.regime;

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      if (w < 540) {
        const topH = Math.round(h * 0.54);
        drawRooflineZone(ctx, { x: 0, y: 0, w: w, h: topH }, pal, res);
        U.drawDivider(ctx, 12, topH + 1, w - 12, topH + 1, pal);
        drawGaugeZone(ctx, { x: 0, y: topH + 2, w: w, h: h - topH - 2 }, pal, res);
      } else {
        const leftW = Math.round(w * 0.60);
        drawRooflineZone(ctx, { x: 0, y: 0, w: leftW, h: h }, pal, res);
        U.drawDivider(ctx, leftW + 1, 12, leftW + 1, h - 12, pal);
        drawGaugeZone(ctx, { x: leftW + 2, y: 0, w: w - leftW - 2, h: h }, pal, res);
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
   * Lab 12: topology-lab (Slide 13 - Scale-Up & Scale-Out Fabrics)
   * ========================================================================= */

  U.registerLab('topology-lab', function (mountEl, api) {
    const CHIP_COUNTS = [8, 16, 27, 64];
    const TOPO_LABELS = {
      ring: 'Ring',
      torus2d: '2D Torus',
      torus3d: '3D Torus',
      fattree: 'Fat-Tree / NVSwitch'
    };

    const st = {
      topoId: 'torus3d',
      chipIdx: 1,
      srcNode: 0,
      dstNode: 10,
      pickNext: 'dst',
      hoverNode: -1,
      lastPositions: []
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: 'pointer',
      readouts: [
        { id: 'hops', label: 'Hops (src→dst)' },
        { id: 'diameter', label: 'Diameter' },
        { id: 'degree', label: 'Links / Chip' },
        { id: 'bisection', label: 'Bisection BW' }
      ],
      sliders: [
        {
          id: 'chipIdx',
          label: 'Chip count P',
          min: 0,
          max: 3,
          step: 1,
          value: st.chipIdx,
          format: function (i) { return String(CHIP_COUNTS[Math.round(i)] || 16); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'ring', label: 'Ring' },
        { id: 'torus2d', label: '2D Torus' },
        { id: 'torus3d', label: '3D Torus' },
        { id: 'fattree', label: 'Fat-Tree / NVSwitch' }
      ],
      st.topoId,
      function (id) {
        st.topoId = id;
        st.srcNode = 0;
        const req = CHIP_COUNTS[st.chipIdx];
        st.dstNode = Math.max(1, Math.floor(Math.min(req, 32) / 2));
        draw();
      }
    );

    bindSlider(dom.sliders.chipIdx, function (v) {
      st.chipIdx = Math.round(v);
      st.srcNode = 0;
      const req = CHIP_COUNTS[st.chipIdx];
      st.dstNode = Math.max(1, Math.floor(Math.min(req, 32) / 2));
      draw();
    });

    function hitTestChip(clientX, clientY) {
      const rect = dom.canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      let bestId = -1;
      let bestDist = 24;
      for (let i = 0; i < st.lastPositions.length; i++) {
        const p = st.lastPositions[i];
        if (p.isSwitch) continue;
        const d = Math.hypot(px - p.px, py - p.py);
        if (d < bestDist) {
          bestDist = d;
          bestId = p.id;
        }
      }
      return bestId;
    }

    dom.canvas.addEventListener('pointerdown', function (e) {
      const hit = hitTestChip(e.clientX, e.clientY);
      if (hit < 0) return;
      if (st.pickNext === 'src') {
        st.srcNode = hit;
        st.pickNext = 'dst';
      } else {
        st.dstNode = hit;
        st.pickNext = 'src';
      }
      draw();
    });

    dom.canvas.addEventListener('pointermove', function (e) {
      const hit = hitTestChip(e.clientX, e.clientY);
      if (hit !== st.hoverNode) {
        st.hoverNode = hit;
        draw();
      }
    });

    dom.canvas.addEventListener('pointerleave', function () {
      if (st.hoverNode !== -1) {
        st.hoverNode = -1;
        draw();
      }
    });

    function edgeCurveCtrl(p1, p2, graphBox) {
      const mx = (p1.px + p2.px) * 0.5;
      const my = (p1.py + p2.py) * 0.5;
      const cx = graphBox.x + graphBox.w * 0.5;
      const cy = graphBox.y + graphBox.h * 0.5;
      let dx = mx - cx;
      let dy = my - cy;
      const len = Math.hypot(dx, dy);
      if (len < 1) {
        dx = -(p2.py - p1.py);
        dy = p2.px - p1.px;
      }
      const nLen = Math.max(1, Math.hypot(dx, dy));
      const bow = Math.min(28, Math.hypot(p2.px - p1.px, p2.py - p1.py) * 0.16);
      return {
        qx: U.clamp(mx + (dx / nLen) * bow, graphBox.x + 8, graphBox.x + graphBox.w - 8),
        qy: U.clamp(my + (dy / nLen) * bow, graphBox.y + 8, graphBox.y + graphBox.h - 8)
      };
    }

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 310, { breakpoint: 480, minH: 360 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const reqChips = CHIP_COUNTS[st.chipIdx] || 16;
      const res = M.evaluateTopology({
        topoId: st.topoId,
        numChips: reqChips,
        srcNode: st.srcNode,
        dstNode: st.dstNode
      });
      st.srcNode = res.srcNode;
      st.dstNode = res.dstNode;

      dom.readouts.hops.val.textContent = String(res.hopCount);
      dom.readouts.diameter.val.textContent = String(res.diameter);
      dom.readouts.degree.val.textContent = String(res.degree);
      dom.readouts.bisection.val.textContent = res.bisectionLinks + ' · ' + res.bisectionScaling;

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const topH = 34;
      const botH = 44;
      const graphBox = {
        x: 16,
        y: topH,
        w: Math.max(160, w - 32),
        h: Math.max(120, h - topH - botH)
      };

      // Top header (strictly disjoint left and right zones)
      const dimTag = st.topoId === 'fattree'
        ? res.numChips + ' chips · ' + res.dims[1] + 'L/' + res.dims[2] + 'S'
        : res.dims.join('×') + ' (' + res.numChips + ' chips)';
      drawClampedText(ctx, TOPO_LABELS[st.topoId] + ' · ' + dimTag, 14, 17, { x: 0, y: 0, w: w * 0.57, h: topH }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });
      drawClampedText(
        ctx,
        'Click chip: ' + (st.pickNext === 'src' ? 'Src' : 'Dst'),
        w - 14,
        17,
        { x: w * 0.57, y: 0, w: w * 0.43, h: topH },
        { font: U.FONT_MONO, color: st.pickNext === 'src' ? pal.teal : pal.cardinal, align: 'right' }
      );

      // Compute pixel node coordinates
      const padInX = 24;
      const padInY = 20;
      const innerW = Math.max(80, graphBox.w - padInX * 2);
      const innerH = Math.max(60, graphBox.h - padInY * 2);
      const posMap = new Array(res.nodes.length);
      st.lastPositions = [];
      for (let i = 0; i < res.nodes.length; i++) {
        const nd = res.nodes[i];
        const px = graphBox.x + padInX + nd.x * innerW;
        const py = graphBox.y + padInY + nd.y * innerH;
        const rec = { id: nd.id, label: nd.label, px: px, py: py, isSwitch: nd.isSwitch };
        posMap[nd.id] = rec;
        st.lastPositions.push(rec);
      }

      // Build lookup sets for shortest path
      const pathEdgeSet = new Set();
      const pathNodeSet = new Set(res.shortestPath);
      for (let i = 0; i < res.pathEdges.length; i++) {
        const pe = res.pathEdges[i];
        pathEdgeSet.add(Math.min(pe.u, pe.v) + ':' + Math.max(pe.u, pe.v));
      }

      // Draw background edges
      for (let i = 0; i < res.edges.length; i++) {
        const e = res.edges[i];
        const key = Math.min(e.u, e.v) + ':' + Math.max(e.u, e.v);
        if (pathEdgeSet.has(key)) continue;
        const p1 = posMap[e.u];
        const p2 = posMap[e.v];
        if (!p1 || !p2) continue;

        ctx.save();
        ctx.strokeStyle = e.isWrap ? U.withAlpha(pal.blue, 0.34) : U.withAlpha(pal.axis, 0.36);
        ctx.lineWidth = e.isWrap ? 1.1 : 1.25;
        if (e.isWrap) ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.px, p1.py);
        if (e.isWrap) {
          const ctrl = edgeCurveCtrl(p1, p2, graphBox);
          ctx.quadraticCurveTo(ctrl.qx, ctrl.qy, p2.px, p2.py);
        } else {
          ctx.lineTo(p2.px, p2.py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Draw active BFS shortest path edges in cardinal
      const edgeWrapMap = new Map();
      for (let i = 0; i < res.edges.length; i++) {
        const e = res.edges[i];
        edgeWrapMap.set(Math.min(e.u, e.v) + ':' + Math.max(e.u, e.v), e.isWrap);
      }
      for (let i = 0; i < res.pathEdges.length; i++) {
        const pe = res.pathEdges[i];
        const p1 = posMap[pe.u];
        const p2 = posMap[pe.v];
        if (!p1 || !p2) continue;
        const isWrap = Boolean(edgeWrapMap.get(Math.min(pe.u, pe.v) + ':' + Math.max(pe.u, pe.v)));

        ctx.save();
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p1.px, p1.py);
        if (isWrap) {
          const ctrl = edgeCurveCtrl(p1, p2, graphBox);
          ctx.quadraticCurveTo(ctrl.qx, ctrl.qy, p2.px, p2.py);
        } else {
          ctx.lineTo(p2.px, p2.py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Draw nodes
      const nodeRad = res.numChips <= 16 ? 13 : (res.numChips <= 27 ? 10 : 7);
      for (let i = 0; i < posMap.length; i++) {
        const nd = posMap[i];
        const isSrc = nd.id === res.srcNode;
        const isDst = nd.id === res.dstNode;
        const onPath = pathNodeSet.has(nd.id);
        const isHov = nd.id === st.hoverNode;

        if (nd.isSwitch) {
          const swW = 24;
          const swH = 16;
          U.drawRect(ctx, nd.px - swW * 0.5, nd.py - swH * 0.5, swW, swH, {
            fill: onPath ? pal.cardinalSoft : pal.surface2,
            stroke: onPath ? pal.cardinal : pal.blue,
            lineWidth: onPath ? 2 : 1.2,
            r: 2
          });
        } else {
          ctx.save();
          ctx.beginPath();
          ctx.arc(nd.px, nd.py, isSrc || isDst ? nodeRad + 2 : nodeRad, 0, Math.PI * 2);
          ctx.fillStyle = isSrc
            ? pal.teal
            : (isDst ? pal.cardinal : (onPath ? pal.surface2 : pal.surface));
          ctx.fill();
          ctx.strokeStyle = isSrc
            ? pal.teal
            : (isDst ? pal.cardinal : (onPath ? pal.cardinal : (isHov ? pal.amber : pal.axis)));
          ctx.lineWidth = isSrc || isDst || isHov ? 2.2 : (onPath ? 2 : 1.2);
          ctx.stroke();

          if (res.numChips <= 16 && (isSrc || isDst)) {
            ctx.font = U.FONT_MONO_BOLD;
            ctx.fillStyle = contrastOnFill(pal, isSrc ? 'teal' : 'cardinal');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(isSrc ? 'S' : 'D', nd.px, nd.py + 0.5);
          }
          ctx.restore();
        }
      }

      // Crisp clamped pills for Src and Dst endpoints (flip below when near top edge)
      const srcP = posMap[res.srcNode];
      const dstP = posMap[res.dstNode];
      if (srcP) {
        const srcYOff = srcP.py < graphBox.y + 42 ? nodeRad + 16 : -(nodeRad + 16);
        U.drawLabelPill(ctx, 'Src ' + srcP.label, srcP.px, srcP.py + srcYOff, pal, {
          font: U.FONT_MONO_BOLD,
          bg: pal.teal,
          border: pal.teal,
          color: contrastOnFill(pal, 'teal'),
          boxH: 22,
          padX: 6,
          clampTo: graphBox
        });
      }
      if (dstP && dstP.id !== srcP.id) {
        const nearTop = dstP.py < graphBox.y + 42;
        const closeToSrc = Math.abs(dstP.py - srcP.py) < 28 && Math.abs(dstP.px - srcP.px) < 92;
        const yOff = (nearTop || closeToSrc) ? nodeRad + 16 : -(nodeRad + 16);
        U.drawLabelPill(ctx, 'Dst ' + dstP.label, dstP.px, dstP.py + yOff, pal, {
          font: U.FONT_MONO_BOLD,
          bg: pal.cardinal,
          border: pal.cardinal,
          color: '#FFFFFF',
          boxH: 22,
          padX: 6,
          clampTo: graphBox
        });
      }

      // Bottom metrics strip
      const stripY = h - botH;
      U.drawDivider(ctx, 14, stripY, w - 14, stripY, pal);
      const midStripY = stripY + botH * 0.5;
      drawClampedText(
        ctx,
        'Diam ' + res.diameter + ' · Deg ' + res.degree + ' · Path ' + res.hopCount + ' hops',
        14,
        midStripY,
        { x: 0, y: stripY, w: w * 0.58, h: botH },
        { font: U.FONT_MONO, color: pal.text }
      );

      // Normalized Bisection BW gauge on right of bottom strip
      const bwBarW = Math.min(130, Math.max(60, w * 0.24));
      const bwBarX = w - 14 - bwBarW;
      const bwBarH = 12;
      U.drawRect(ctx, bwBarX, midStripY - bwBarH * 0.5, bwBarW, bwBarH, {
        fill: pal.surface,
        stroke: pal.border,
        r: 1
      });
      ctx.fillStyle = pal.teal;
      ctx.fillRect(bwBarX + 1, midStripY - bwBarH * 0.5 + 1, Math.max(3, res.normalizedBisection * (bwBarW - 2)), bwBarH - 2);
      if (w >= 460) {
        drawClampedText(ctx, 'Bisect', bwBarX - 8, midStripY, { x: w * 0.52, y: stripY, w: w * 0.28, h: botH }, {
          font: U.FONT_SANS,
          color: pal.textMuted,
          align: 'right'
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
   * Lab 13: collectives-lab (Slide 14 - Collective Communication)
   * ========================================================================= */

  U.registerLab('collectives-lab', function (mountEl, api) {
    const st = {
      opId: 'allreduce',
      algoId: 'ring',
      chipExp: 2, // P = 4 * 2^chipExp -> 16 chips
      msgLog: 3,  // M = 2^msgLog -> 8 MB
      phase: 0,
      active: false
    };

    function getP() { return Math.pow(2, st.chipExp + 2); }
    function getMsgMB() { return Math.pow(2, st.msgLog); }

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'ringMs', label: 'Ring ms' },
        { id: 'treeMs', label: 'Tree ms' },
        { id: 'torusMs', label: 'Torus ms' },
        { id: 'busBw', label: 'BusBW (GB/s)' }
      ],
      sliders: [
        {
          id: 'chipExp',
          label: 'Chips P',
          min: 0,
          max: 6,
          step: 1,
          value: st.chipExp,
          format: function (i) { return String(Math.pow(2, Math.round(i) + 2)); }
        },
        {
          id: 'msgLog',
          label: 'Message M (MB)',
          min: -4,
          max: 8,
          step: 0.5,
          value: st.msgLog,
          format: function (v) {
            const mb = Math.pow(2, v);
            if (mb < 0.1) return mb.toFixed(4) + ' MB';
            if (mb < 1) return mb.toFixed(2) + ' MB';
            if (mb < 10) return mb.toFixed(1) + ' MB';
            return Math.round(mb) + ' MB';
          }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'allreduce', label: 'AllReduce' },
        { id: 'reducescatter', label: 'ReduceScatter' },
        { id: 'allgather', label: 'AllGather' },
        { id: 'alltoall', label: 'All-to-All' }
      ],
      st.opId,
      function (id) {
        st.opId = id;
        draw();
      }
    );

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'ring', label: 'Ring' },
        { id: 'tree', label: 'Tree' },
        { id: 'torus3d', label: '3D Torus' }
      ],
      st.algoId,
      function (id) {
        st.algoId = id;
        draw();
      }
    );

    bindSlider(dom.sliders.chipExp, function (v) { st.chipExp = Math.round(v); draw(); });
    bindSlider(dom.sliders.msgLog, function (v) { st.msgLog = v; draw(); });

    function drawPacketZone(ctx, box, pal, P) {
      const pad = 12;
      const algoNames = { ring: 'Ring', tree: 'Tree', torus3d: '3D Torus' };
      const opNames = {
        allreduce: 'AllReduce',
        reducescatter: 'ReduceScatter',
        allgather: 'AllGather',
        alltoall: 'All-to-All'
      };

      drawClampedText(
        ctx,
        opNames[st.opId] + ' · ' + algoNames[st.algoId] + ' Flow (' + P + ' chips)',
        box.x + pad,
        box.y + 14,
        box,
        { font: U.FONT_SANS_BOLD, color: pal.inkStrong }
      );

      const flowArea = {
        x: box.x + pad,
        y: box.y + 28,
        w: Math.max(140, box.w - pad * 2),
        h: Math.max(54, box.h - 34)
      };

      const visN = flowArea.w < 300 ? Math.min(P, 6) : Math.min(P, 8);
      const t = (st.phase * 0.65) % 1;
      const pktColor = st.opId === 'reducescatter'
        ? pal.teal
        : (st.opId === 'allgather' ? pal.amber : (st.opId === 'alltoall' ? pal.blue : (t < 0.5 ? pal.teal : pal.amber)));

      if (st.algoId === 'ring') {
        const yMid = flowArea.y + flowArea.h * 0.54;
        const margin = 24;
        const span = Math.max(40, flowArea.w - margin * 2);
        const xs = [];
        for (let i = 0; i < visN; i++) {
          xs.push(flowArea.x + margin + (visN > 1 ? (i / (visN - 1)) * span : span * 0.5));
        }

        // Top return loop arc
        ctx.save();
        ctx.strokeStyle = U.withAlpha(pal.axis, 0.5);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(xs[0], yMid);
        ctx.lineTo(xs[visN - 1], yMid);
        ctx.stroke();

        const loopTop = flowArea.y + 6;
        ctx.beginPath();
        ctx.moveTo(xs[visN - 1], yMid - 10);
        ctx.lineTo(xs[visN - 1], loopTop);
        ctx.lineTo(xs[0], loopTop);
        ctx.lineTo(xs[0], yMid - 10);
        ctx.stroke();
        ctx.restore();

        // Moving packets between adjacent ranks
        const hopFrac = (st.phase * 1.4) % 1;
        for (let i = 0; i < visN - 1; i++) {
          const px = U.lerp(xs[i] + 10, xs[i + 1] - 10, hopFrac);
          ctx.fillStyle = pktColor;
          ctx.fillRect(px - 4, yMid - 4, 8, 8);
        }
        // Packet on return wrap link
        const retX = U.lerp(xs[visN - 1], xs[0], hopFrac);
        ctx.fillStyle = pktColor;
        ctx.fillRect(retX - 4, loopTop - 4, 8, 8);

        // Rank nodes
        for (let i = 0; i < visN; i++) {
          U.drawRect(ctx, xs[i] - 14, yMid - 11, 28, 22, {
            fill: pal.surface,
            stroke: pal.cardinal,
            lineWidth: 1.4,
            r: 2
          });
          drawClampedText(ctx, 'R' + i, xs[i], yMid, flowArea, {
            font: U.FONT_MONO,
            color: pal.inkStrong,
            align: 'center'
          });
        }
      } else if (st.algoId === 'tree') {
        // 3-tier binary reduction / broadcast tree (root + 2 + 4)
        const tiers = [
          [{ x: 0.5, lbl: 'R0' }],
          [{ x: 0.28, lbl: 'R1' }, { x: 0.72, lbl: 'R2' }],
          [{ x: 0.14, lbl: 'R3' }, { x: 0.40, lbl: 'R4' }, { x: 0.60, lbl: 'R5' }, { x: 0.86, lbl: 'R6' }]
        ];
        const tierYs = [
          flowArea.y + 12,
          flowArea.y + flowArea.h * 0.52,
          flowArea.y + flowArea.h - 12
        ];
        const treeEdges = [
          [0, 0, 1, 0], [0, 0, 1, 1],
          [1, 0, 2, 0], [1, 0, 2, 1],
          [1, 1, 2, 2], [1, 1, 2, 3]
        ];
        const upPhase = t < 0.5;
        const pFrac = upPhase ? t * 2 : (t - 0.5) * 2;

        for (let i = 0; i < treeEdges.length; i++) {
          const e = treeEdges[i];
          const x1 = flowArea.x + tiers[e[0]][e[1]].x * flowArea.w;
          const y1 = tierYs[e[0]];
          const x2 = flowArea.x + tiers[e[2]][e[3]].x * flowArea.w;
          const y2 = tierYs[e[2]];
          ctx.strokeStyle = U.withAlpha(pal.axis, 0.55);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          const px = upPhase ? U.lerp(x2, x1, pFrac) : U.lerp(x1, x2, pFrac);
          const py = upPhase ? U.lerp(y2, y1, pFrac) : U.lerp(y1, y2, pFrac);
          ctx.fillStyle = upPhase ? pal.teal : pal.amber;
          ctx.fillRect(px - 4, py - 4, 8, 8);
        }

        for (let r = 0; r < tiers.length; r++) {
          for (let c = 0; c < tiers[r].length; c++) {
            const nx = flowArea.x + tiers[r][c].x * flowArea.w;
            const ny = tierYs[r];
            U.drawRect(ctx, nx - 14, ny - 10, 28, 20, {
              fill: pal.surface,
              stroke: r === 0 ? pal.amber : pal.border,
              lineWidth: r === 0 ? 1.6 : 1.2,
              r: 2
            });
            drawClampedText(ctx, tiers[r][c].lbl, nx, ny, flowArea, {
              font: U.FONT_MONO,
              color: pal.inkStrong,
              align: 'center'
            });
          }
        }
      } else {
        // 3D Torus: 2x2x2 cube pulsing X -> Y -> Z axes sequentially
        const axisStage = Math.floor((st.phase * 1.1) % 3);
        const axisFrac = (st.phase * 1.1) % 1;
        const axisColors = [pal.teal, pal.amber, pal.blue];
        const axisNames = ['Axis X', 'Axis Y', 'Axis Z'];
        const cx = flowArea.x + flowArea.w * 0.42;
        const cy = flowArea.y + flowArea.h * 0.54;
        const dx = Math.min(72, flowArea.w * 0.16);
        const dy = Math.min(26, flowArea.h * 0.28);
        const dzx = dx * 0.46;
        const dzy = dy * 0.65;

        const pts = [];
        for (let z = 0; z < 2; z++) {
          for (let y = 0; y < 2; y++) {
            for (let x = 0; x < 2; x++) {
              pts.push({
                px: cx + (x - 0.5) * dx + (z - 0.5) * dzx,
                py: cy + (y - 0.5) * dy - (z - 0.5) * dzy
              });
            }
          }
        }
        const cubeEdges = [
          [0, 1, 0], [2, 3, 0], [4, 5, 0], [6, 7, 0],
          [0, 2, 1], [1, 3, 1], [4, 6, 1], [5, 7, 1],
          [0, 4, 2], [1, 5, 2], [2, 6, 2], [3, 7, 2]
        ];
        for (let i = 0; i < cubeEdges.length; i++) {
          const e = cubeEdges[i];
          const p1 = pts[e[0]];
          const p2 = pts[e[1]];
          const act = e[2] === axisStage;
          ctx.strokeStyle = act ? axisColors[e[2]] : U.withAlpha(pal.axis, 0.4);
          ctx.lineWidth = act ? 2.2 : 1.2;
          ctx.beginPath();
          ctx.moveTo(p1.px, p1.py);
          ctx.lineTo(p2.px, p2.py);
          ctx.stroke();

          if (act) {
            const qx = U.lerp(p1.px, p2.px, axisFrac);
            const qy = U.lerp(p1.py, p2.py, axisFrac);
            ctx.fillStyle = axisColors[e[2]];
            ctx.fillRect(qx - 4, qy - 4, 8, 8);
          }
        }
        for (let i = 0; i < pts.length; i++) {
          ctx.beginPath();
          ctx.arc(pts[i].px, pts[i].py, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = pal.surface;
          ctx.fill();
          ctx.strokeStyle = pal.teal;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        drawClampedText(
          ctx,
          'Active: ' + axisNames[axisStage],
          flowArea.x + flowArea.w - 4,
          flowArea.y + flowArea.h * 0.5,
          flowArea,
          { font: U.FONT_MONO_BOLD, color: axisColors[axisStage], align: 'right' }
        );
      }
    }

    function drawLogPlotZone(ctx, box, pal, P, msgMB, ringRes, treeRes, torusRes) {
      const padL = 56;
      const padR = 14;
      const padT = 32;
      const padB = 42;
      const pBox = {
        x: box.x + padL,
        y: box.y + padT,
        w: Math.max(120, box.w - padL - padR),
        h: Math.max(76, box.h - padT - padB)
      };

      const inlineLegend = box.w >= 490;
      drawClampedText(ctx, 'Time (ms) vs. Message (log-log)', box.x + 12, box.y + 13, {
        x: box.x,
        y: box.y,
        w: inlineLegend ? box.w - 252 : box.w,
        h: 28
      }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });
      if (inlineLegend) {
        drawLegendRow(
          ctx,
          [
            { label: 'Ring', color: pal.cardinal },
            { label: 'Tree', color: pal.amber },
            { label: '3D Torus', color: pal.teal }
          ],
          Math.max(box.x + 250, box.x + box.w - 246),
          box.y + 13,
          240,
          pal
        );
      }

      const algos = [
        { id: 'ring', color: pal.cardinal },
        { id: 'tree', color: pal.amber },
        { id: 'torus3d', color: pal.teal }
      ];
      const nSamples = 49;
      const minLog2M = -4;
      const maxLog2M = 8;
      const curves = {};
      let minT = Infinity;
      let maxT = -Infinity;

      for (let a = 0; a < algos.length; a++) {
        const aid = algos[a].id;
        const pts = [];
        for (let i = 0; i < nSamples; i++) {
          const l2 = U.lerp(minLog2M, maxLog2M, i / (nSamples - 1));
          const mb = Math.pow(2, l2);
          const ev = M.evaluateCollective({
            algoId: aid,
            opId: st.opId,
            numChips: P,
            msgMB: mb,
            alphaUs: 5,
            bwGBps: 400
          });
          pts.push({ l2: l2, t: ev.totalTimeMs });
          if (ev.totalTimeMs < minT) minT = ev.totalTimeMs;
          if (ev.totalTimeMs > maxT) maxT = ev.totalTimeMs;
        }
        curves[aid] = pts;
      }

      const minLogY = Math.floor(Math.log10(Math.max(1e-3, minT)));
      const maxLogY = Math.ceil(Math.log10(Math.max(1e-2, maxT)));
      const spanLogY = Math.max(1, maxLogY - minLogY);

      function mapX(l2) {
        return pBox.x + ((U.clamp(l2, minLog2M, maxLog2M) - minLog2M) / (maxLog2M - minLog2M)) * pBox.w;
      }
      function mapY(ms) {
        const lg = Math.log10(Math.max(1e-4, ms));
        return pBox.y + (1 - U.clamp((lg - minLogY) / spanLogY, 0, 1)) * pBox.h;
      }

      const xLogTicks = [-4, -1, 2, 5, 8];
      const yLogTicks = [];
      for (let e = minLogY; e <= maxLogY; e++) yLogTicks.push(e);

      U.drawGrid(ctx, pBox, {
        pal: pal,
        xFracs: xLogTicks.map(function (v) { return (v - minLog2M) / (maxLog2M - minLog2M); }),
        yFracs: yLogTicks.map(function (e) { return 1 - (e - minLogY) / spanLogY; }),
        showAxes: true,
        boxed: true
      });

      // Plot all 3 curves
      for (let a = 0; a < algos.length; a++) {
        const alg = algos[a];
        const pts = curves[alg.id];
        ctx.save();
        ctx.strokeStyle = alg.color;
        ctx.lineWidth = alg.id === st.algoId ? 2.8 : 1.7;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const px = mapX(pts[i].l2);
          const py = mapY(pts[i].t);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Crossover marker between Ring and Tree
      if (ringRes.crossoverMB !== null && ringRes.crossoverMB >= 0.0625 && ringRes.crossoverMB <= 256) {
        const xCross = mapX(Math.log2(ringRes.crossoverMB));
        const crossPillY = inlineLegend ? pBox.y + 14 : pBox.y + pBox.h - 14;
        U.drawDashed(ctx, xCross, pBox.y, xCross, pBox.y + pBox.h, U.withAlpha(pal.textMuted, 0.7), [3, 4], 1.2);
        U.drawLabelPill(
          ctx,
          'Cross ' + U.fmt(ringRes.crossoverMB, ringRes.crossoverMB < 1 ? 2 : 1) + ' MB',
          xCross,
          crossPillY,
          pal,
          {
            font: U.FONT_MONO,
            bg: pal.surface,
            border: pal.border,
            color: pal.text,
            boxH: 22,
            padX: 6,
            clampTo: pBox
          }
        );
      }

      // Active M vertical marker and dots
      const curX = mapX(Math.log2(msgMB));
      U.drawDashed(ctx, curX, pBox.y, curX, pBox.y + pBox.h, pal.inkStrong, [4, 3], 1.5);

      const dotSpecs = [
        { val: ringRes.totalTimeMs, color: pal.cardinal },
        { val: treeRes.totalTimeMs, color: pal.amber },
        { val: torusRes.totalTimeMs, color: pal.teal }
      ];
      for (let d = 0; d < dotSpecs.length; d++) {
        const dy = mapY(dotSpecs[d].val);
        ctx.beginPath();
        ctx.arc(curX, dy, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = dotSpecs[d].color;
        ctx.fill();
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // X ticks
      for (let i = 0; i < xLogTicks.length; i++) {
        const l2 = xLogTicks[i];
        const mb = Math.pow(2, l2);
        const lbl = mb < 1 ? mb.toFixed(mb < 0.1 ? 2 : 1) : String(Math.round(mb));
        drawClampedText(ctx, lbl, mapX(l2), pBox.y + pBox.h + 12, box, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'center'
        });
      }
      // Y ticks
      for (let i = 0; i < yLogTicks.length; i++) {
        const e = yLogTicks[i];
        const v = Math.pow(10, e);
        const lbl = e < 0 ? v.toFixed(-e) : String(Math.round(v));
        drawClampedText(ctx, lbl, pBox.x - 6, mapY(v), box, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right'
        });
      }
      if (!inlineLegend) {
        drawLegendRow(
          ctx,
          [
            { label: 'Ring', color: pal.cardinal },
            { label: 'Tree', color: pal.amber },
            { label: 'Torus', color: pal.teal }
          ],
          pBox.x + 6,
          pBox.y + 12,
          pBox.w - 12,
          pal
        );
      }
      drawClampedText(ctx, 'Message Size M (MB)', pBox.x + pBox.w * 0.5, box.y + box.h - 10, box, {
        font: U.FONT_SANS,
        color: pal.textMuted,
        align: 'center',
        baseline: 'middle'
      });
    }

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 330, { breakpoint: 480, minH: 410 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const P = getP();
      const msgMB = getMsgMB();

      const ringRes = M.evaluateCollective({ algoId: 'ring', opId: st.opId, numChips: P, msgMB: msgMB, alphaUs: 5, bwGBps: 400 });
      const treeRes = M.evaluateCollective({ algoId: 'tree', opId: st.opId, numChips: P, msgMB: msgMB, alphaUs: 5, bwGBps: 400 });
      const torusRes = M.evaluateCollective({ algoId: 'torus3d', opId: st.opId, numChips: P, msgMB: msgMB, alphaUs: 5, bwGBps: 400 });
      const activeRes = st.algoId === 'ring' ? ringRes : (st.algoId === 'tree' ? treeRes : torusRes);

      dom.readouts.ringMs.val.textContent = fmtMs(ringRes.totalTimeMs);
      dom.readouts.treeMs.val.textContent = fmtMs(treeRes.totalTimeMs);
      dom.readouts.torusMs.val.textContent = fmtMs(torusRes.totalTimeMs);
      dom.readouts.busBw.val.textContent = U.fmt(activeRes.busbwGBps, 1);

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const topH = Math.round(h * 0.36);
      drawPacketZone(ctx, { x: 0, y: 0, w: w, h: topH }, pal, P);
      U.drawDivider(ctx, 12, topH + 1, w - 12, topH + 1, pal);
      drawLogPlotZone(ctx, { x: 0, y: topH + 2, w: w, h: h - topH - 2 }, pal, P, msgMB, ringRes, treeRes, torusRes);
    }

    api.registerAnimationLoop(function (dt) {
      if (!st.active) return;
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
   * Lab 14: parallelism-3d-lab (Slide 15 - Data, Tensor & Pipeline Parallelism)
   * ========================================================================= */

  U.registerLab('parallelism-3d-lab', function (mountEl, api) {
    const POW2_4 = [1, 2, 4, 8];

    const st = {
      zeroStage: 1,
      paramsB: 70,
      tpIdx: 2, // TP = 4
      ppIdx: 2, // PP = 4
      microbatches: 12,
      dp: 4
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'memChip', label: 'Mem / Chip' },
        { id: 'bubble', label: '1F1B Bubble' },
        { id: 'mfu', label: 'Est MFU' },
        { id: 'hbmStatus', label: 'HBM Status' }
      ],
      sliders: [
        {
          id: 'paramsB',
          label: 'Params (B)',
          min: 7,
          max: 175,
          step: 7,
          value: st.paramsB,
          format: function (v) { return Math.round(v) + 'B'; }
        },
        {
          id: 'tpIdx',
          label: 'TP',
          min: 0,
          max: 3,
          step: 1,
          value: st.tpIdx,
          format: function (i) { return String(POW2_4[Math.round(i)] || 4); }
        },
        {
          id: 'ppIdx',
          label: 'PP',
          min: 0,
          max: 3,
          step: 1,
          value: st.ppIdx,
          format: function (i) { return String(POW2_4[Math.round(i)] || 4); }
        },
        {
          id: 'microbatches',
          label: 'Microbatches m',
          min: 4,
          max: 32,
          step: 4,
          value: st.microbatches,
          format: function (v) { return String(Math.round(v)); }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: '0', label: 'ZeRO-0' },
        { id: '1', label: 'ZeRO-1' },
        { id: '2', label: 'ZeRO-2' },
        { id: '3', label: 'ZeRO-3' }
      ],
      String(st.zeroStage),
      function (id) {
        st.zeroStage = parseInt(id, 10);
        draw();
      }
    );

    bindSlider(dom.sliders.paramsB, function (v) { st.paramsB = Math.round(v); draw(); });
    bindSlider(dom.sliders.tpIdx, function (v) { st.tpIdx = Math.round(v); draw(); });
    bindSlider(dom.sliders.ppIdx, function (v) { st.ppIdx = Math.round(v); draw(); });
    bindSlider(dom.sliders.microbatches, function (v) { st.microbatches = Math.round(v); draw(); });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 330, { breakpoint: 500, minH: 420 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const tp = POW2_4[st.tpIdx] || 4;
      const pp = POW2_4[st.ppIdx] || 4;

      const res = M.evaluate3DParallelism({
        paramsB: st.paramsB,
        dp: st.dp,
        tp: tp,
        pp: pp,
        microbatches: st.microbatches,
        zeroStage: st.zeroStage,
        hbmGB: 80
      });

      dom.readouts.memChip.val.textContent = U.fmt(res.totalMemoryGB, 1) + ' GB';
      dom.readouts.bubble.val.textContent = U.fmt(res.bubblePct, 1) + '%';
      dom.readouts.mfu.val.textContent = res.oom ? '0.0% (OOM)' : U.fmt(res.mfuPct, 1) + '%';
      dom.readouts.hbmStatus.val.textContent = res.oom
        ? 'OOM (> 80 GB)'
        : 'OK (' + Math.round(res.memoryUtilizationPct) + '%)';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 14;
      const topH = Math.round(h * 0.56);

      /* ---------- Top Zone: Exact 1F1B Pipeline Gantt Schedule ---------- */
      drawClampedText(ctx, '1F1B Pipeline Schedule', padX, 15, { x: 0, y: 0, w: w * 0.56, h: 30 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });
      if (w >= 430) {
        drawLegendRow(
          ctx,
          [
            { label: 'Fwd', color: pal.teal },
            { label: 'Bwd', color: pal.amber },
            { label: 'Bubble', color: pal.axis, hatched: true }
          ],
          Math.max(210, w - 235),
          15,
          228,
          pal
        );
      }

      const sched = res.schedule1F1B;
      const ganttX = padX + 38;
      const ganttY = 30;
      const ganttW = Math.max(120, w - ganttX - padX);
      const ganttH = Math.max(66, topH - ganttY - 22);
      const stageH = ganttH / Math.max(1, sched.stages);
      const laneGap = sched.stages > 4 ? 2 : 4;
      const msSpan = Math.max(1, sched.makespan);

      // Draw stage labels and hatched bubble background
      for (let s = 0; s < sched.stages; s++) {
        const sy = ganttY + s * stageH + laneGap * 0.5;
        const sh = Math.max(8, stageH - laneGap);

        drawClampedText(ctx, 'S' + s, ganttX - 6, sy + sh * 0.5, { x: 0, y: ganttY, w: ganttX, h: ganttH }, {
          font: U.FONT_MONO,
          color: pal.textMuted,
          align: 'right'
        });

        U.drawRect(ctx, ganttX, sy, ganttW, sh, {
          fill: pal.surface,
          stroke: pal.border,
          r: 1
        });
        drawHatchedRect(ctx, ganttX + 1, sy + 1, ganttW - 2, sh - 2, U.withAlpha(pal.axis, 0.25), 7);
      }

      // Draw exact F and B blocks
      for (let i = 0; i < sched.events.length; i++) {
        const ev = sched.events[i];
        const sy = ganttY + ev.stage * stageH + laneGap * 0.5;
        const sh = Math.max(8, stageH - laneGap);
        const bx = ganttX + (ev.start / msSpan) * ganttW;
        const bw = Math.max(2, ((ev.end - ev.start) / msSpan) * ganttW);
        const isF = ev.type === 'F';
        const col = isF ? pal.teal : pal.amber;

        ctx.fillStyle = col;
        ctx.fillRect(bx, sy, Math.max(1.5, bw - 1), sh);
        ctx.strokeStyle = pal.canvasBg;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, sy, Math.max(1.5, bw - 1), sh);

        if (bw >= 24 && sh >= 18) {
          ctx.save();
          ctx.font = U.FONT_MONO;
          ctx.fillStyle = contrastOnFill(pal, isF ? 'teal' : 'amber');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(ev.microbatch), bx + (bw - 1) * 0.5, sy + sh * 0.5 + 0.5);
          ctx.restore();
        }
      }

      drawClampedText(
        ctx,
        'Time (makespan ' + sched.makespan + ' slots' + (st.microbatches > 16 ? ', 16/' + st.microbatches + ' shown' : '') + ')',
        ganttX + ganttW,
        ganttY + ganttH + 12,
        { x: 0, y: ganttY + ganttH, w: w, h: 22 },
        { font: U.FONT_MONO, color: pal.textMuted, align: 'right' }
      );

      /* ---------- Bottom Zone: Per-Chip HBM Stacked Memory Bar ---------- */
      U.drawDivider(ctx, padX, topH + 1, w - padX, topH + 1, pal);

      const memTitleY = topH + 18;
      drawClampedText(
        ctx,
        'Per-Chip HBM (DP=' + st.dp + ', ' + res.totalChips + ' chips)',
        padX,
        memTitleY,
        { x: 0, y: topH, w: w * 0.56, h: 30 },
        { font: U.FONT_SANS_BOLD, color: pal.inkStrong }
      );
      drawClampedText(
        ctx,
        res.oom ? 'OOM · ' + U.fmt(res.totalMemoryGB, 1) + ' / 80 GB' : U.fmt(res.totalMemoryGB, 1) + ' / 80 GB',
        w - padX,
        memTitleY,
        { x: w * 0.56, y: topH, w: w * 0.44, h: 30 },
        { font: U.FONT_MONO_BOLD, color: res.oom ? pal.cardinal : pal.teal, align: 'right' }
      );

      const barX = padX;
      const barW = Math.max(140, w - padX * 2);
      const barY = memTitleY + 18;
      const narrowLegend = barW < 470;
      const barH = Math.min(32, Math.max(22, h - barY - (narrowLegend ? 58 : 42)));
      const scaleMaxGB = Math.max(100, Math.ceil((res.totalMemoryGB * 1.08) / 20) * 20);

      U.drawRect(ctx, barX, barY, barW, barH, {
        fill: pal.surface,
        stroke: res.oom ? pal.cardinal : pal.border,
        lineWidth: res.oom ? 2 : 1,
        r: 2
      });

      const parts = [
        { key: 'W', label: 'Weights', gb: res.weightsGB, color: pal.blue },
        { key: 'G', label: 'Grads', gb: res.gradientsGB, color: pal.teal },
        { key: 'O', label: 'Opt', gb: res.optimizerGB, color: pal.amber },
        { key: 'A', label: 'Act', gb: res.activationsGB, color: pal.cardinal }
      ];

      let curX = barX + 1;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const segW = Math.max(0, (p.gb / scaleMaxGB) * (barW - 2));
        if (segW > 0.5) {
          ctx.fillStyle = p.color;
          ctx.fillRect(curX, barY + 1, segW, barH - 2);
          curX += segW;
        }
      }

      // 80 GB HBM limit line and crisp pill label
      const limX = barX + (80 / scaleMaxGB) * barW;
      U.drawDashed(ctx, limX, barY - 6, limX, barY + barH + 6, pal.cardinal, [4, 3], 2);
      U.drawLabelPill(ctx, res.oom ? 'OOM · 80 GB' : '80 GB Limit', limX, barY + barH * 0.5, pal, {
        font: U.FONT_MONO_BOLD,
        bg: res.oom ? pal.cardinal : pal.surface,
        border: pal.cardinal,
        color: res.oom ? '#FFFFFF' : pal.cardinal,
        boxH: 22,
        padX: 6,
        clampTo: { x: barX, y: barY - 4, w: barW, h: barH + 8 }
      });

      // Component breakdown legend below bar (wraps cleanly to 2 rows on narrow viewports)
      const legY = barY + barH + 18;
      const legItems = parts.map(function (p) {
        return { label: p.label + ' ' + U.fmt(p.gb, 1) + 'G', color: p.color };
      });
      drawLegendRow(ctx, legItems, barX, legY, barW, pal, { wrap: true, rowGap: 20 });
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
   * Lab 15: compiler-stack-lab (Slide 16 - Software Stack: CUDA, Triton, XLA)
   * ========================================================================= */

  U.registerLab('compiler-stack-lab', function (mountEl, api) {
    const st = {
      mode: 'fused',
      opChainLen: 5,
      elemCountM: 16,
      launchUs: 15
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'eagerTime', label: 'Eager Time' },
        { id: 'fusedTime', label: 'Fused Time' },
        { id: 'speedup', label: 'Speedup' },
        { id: 'hbmCut', label: 'HBM Traffic Cut' }
      ],
      sliders: [
        {
          id: 'opChainLen',
          label: 'Chained ops L',
          min: 2,
          max: 10,
          step: 1,
          value: st.opChainLen,
          format: function (v) { return Math.round(v) + ' ops'; }
        },
        {
          id: 'elemCountM',
          label: 'Tensor size (M elems)',
          min: 1,
          max: 64,
          step: 1,
          value: st.elemCountM,
          format: function (v) { return Math.round(v) + 'M'; }
        },
        {
          id: 'launchUs',
          label: 'Launch latency (μs)',
          min: 5,
          max: 40,
          step: 5,
          value: st.launchUs,
          format: function (v) { return Math.round(v) + ' μs'; }
        }
      ]
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'eager', label: 'Eager (Unfused)' },
        { id: 'fused', label: 'Fused (XLA / Triton)' }
      ],
      st.mode,
      function (id) {
        st.mode = id;
        draw();
      }
    );

    bindSlider(dom.sliders.opChainLen, function (v) { st.opChainLen = Math.round(v); draw(); });
    bindSlider(dom.sliders.elemCountM, function (v) { st.elemCountM = Math.round(v); draw(); });
    bindSlider(dom.sliders.launchUs, function (v) { st.launchUs = Math.round(v); draw(); });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 260, { breakpoint: 500, minH: 310 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const res = M.evaluateCompilerFusion({
        opChainLen: st.opChainLen,
        elemCountM: st.elemCountM,
        launchUs: st.launchUs,
        hbmTBps: 3.35,
        bytesPerElem: 2,
        fused: st.mode === 'fused'
      });

      dom.readouts.eagerTime.val.textContent = U.fmt(res.eager.totalUs, 1) + ' μs';
      dom.readouts.fusedTime.val.textContent = U.fmt(res.fusedResult.totalUs, 1) + ' μs';
      dom.readouts.speedup.val.textContent = U.fmt(res.speedup, 2) + 'x';
      dom.readouts.hbmCut.val.textContent = U.fmt(res.hbmReductionFactor, 1) + 'x';

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 16;
      const trackW = Math.max(160, w - padX * 2);

      // Phase legend at top
      drawLegendRow(
        ctx,
        [
          { label: 'Launch', color: pal.amber },
          { label: 'HBM Read', color: pal.blue },
          { label: 'Compute', color: pal.teal },
          { label: 'HBM Write', color: pal.cardinal }
        ],
        padX,
        16,
        trackW,
        pal
      );

      const phaseColors = {
        launch: pal.amber,
        hbm_read: pal.blue,
        compute: pal.teal,
        hbm_write: pal.cardinal
      };

      const totalUs = Math.max(1, res.eager.totalUs);
      const axisH = 26;
      const usableH = Math.max(140, h - 34 - axisH);
      const trackGap = 14;
      const trackBoxH = Math.floor((usableH - trackGap) * 0.5);
      const t1Y = 34;
      const t2Y = t1Y + trackBoxH + trackGap;

      function drawTrack(boxY, isActive, accent, titleText, stages, totalTrackUs) {
        const box = { x: padX, y: boxY, w: trackW, h: trackBoxH };
        U.drawRect(ctx, box.x, box.y, box.w, box.h, {
          fill: pal.surface,
          stroke: isActive ? accent : pal.border,
          lineWidth: isActive ? 1.8 : 1,
          r: 2
        });

        drawClampedText(ctx, titleText, box.x + 10, box.y + 15, box, {
          font: isActive ? U.FONT_SANS_BOLD : U.FONT_SANS,
          color: isActive ? pal.inkStrong : pal.textMuted
        });

        const barX = box.x + 10;
        const barW = Math.max(80, box.w - 20);
        const barY = box.y + 30;
        const barH = Math.max(22, box.h - 40);

        U.drawRect(ctx, barX, barY, barW, barH, {
          fill: pal.canvasBg,
          stroke: pal.border,
          r: 1
        });

        ctx.save();
        if (!isActive) ctx.globalAlpha = 0.72;
        for (let i = 0; i < stages.length; i++) {
          const s = stages[i];
          const sx = barX + (s.startUs / totalUs) * barW;
          const rawW = (s.durUs / totalUs) * barW;
          const sw = Math.max(s.phase === 'compute' ? 2.5 : 1.5, rawW);
          ctx.fillStyle = phaseColors[s.phase] || pal.teal;
          ctx.fillRect(sx, barY + 1, Math.min(sw, barX + barW - sx - 1), barH - 2);
        }

        // Draw subtle op boundaries in eager track
        if (stages.length > 4) {
          ctx.strokeStyle = pal.canvasBg;
          ctx.lineWidth = 1.2;
          for (let i = 4; i < stages.length; i += 4) {
            const bx = barX + (stages[i].startUs / totalUs) * barW;
            ctx.beginPath();
            ctx.moveTo(bx, barY);
            ctx.lineTo(bx, barY + barH);
            ctx.stroke();
          }
        }
        ctx.restore();

        return { barX: barX, barY: barY, barW: barW, barH: barH, endX: barX + (totalTrackUs / totalUs) * barW };
      }

      drawTrack(
        t1Y,
        st.mode === 'eager',
        pal.cardinal,
        'Eager (Unfused): ' + res.eager.launches + ' launches · ' + res.eager.hbmTransfers + ' HBM trips (' + fmtMB(res.eager.hbmMB) + ')',
        res.eager.stages,
        res.eager.totalUs
      );

      const fusedBar = drawTrack(
        t2Y,
        st.mode === 'fused',
        pal.teal,
        'Fused (XLA / Triton): 1 launch · 2 HBM trips (' + fmtMB(res.fusedResult.hbmMB) + ') · SRAM chained',
        res.fusedResult.stages,
        res.fusedResult.totalUs
      );

      // Dimension callout over saved time in Fused track (adapts label width cleanly)
      const savedX1 = fusedBar.endX + 4;
      const savedX2 = fusedBar.barX + fusedBar.barW - 4;
      const savedSpan = savedX2 - savedX1;
      if (savedSpan > 82) {
        const midY = fusedBar.barY + fusedBar.barH * 0.5;
        U.drawDashed(ctx, savedX1, midY, savedX2, midY, pal.teal, [4, 4], 1.4);
        const savedUs = res.eager.totalUs - res.fusedResult.totalUs;
        const calloutTxt = savedSpan >= 210
          ? 'Saved ' + U.fmt(savedUs, 0) + ' μs (' + U.fmt(res.speedup, 2) + 'x)'
          : U.fmt(res.speedup, 2) + 'x faster';
        U.drawLabelPill(
          ctx,
          calloutTxt,
          (savedX1 + savedX2) * 0.5,
          midY,
          pal,
          {
            font: U.FONT_MONO_BOLD,
            bg: pal.surface,
            border: pal.teal,
            color: pal.teal,
            boxH: 22,
            padX: 7,
            clampTo: { x: fusedBar.barX, y: fusedBar.barY - 2, w: fusedBar.barW, h: fusedBar.barH + 4 }
          }
        );
      }

      // Shared time axis at bottom
      const axY = h - axisH + 4;
      const axX0 = padX + 10;
      const axW = Math.max(80, trackW - 20);
      U.drawDivider(ctx, axX0, axY, axX0 + axW, axY, pal);

      const nTicks = w < 460 ? 3 : 5;
      for (let i = 0; i < nTicks; i++) {
        const frac = i / (nTicks - 1);
        const tx = axX0 + frac * axW;
        const tVal = frac * totalUs;
        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx, axY - 3);
        ctx.lineTo(tx, axY + 3);
        ctx.stroke();

        drawClampedText(
          ctx,
          Math.round(tVal) + ' μs',
          tx,
          axY + 13,
          { x: padX, y: axY, w: trackW, h: axisH },
          {
            font: U.FONT_MONO,
            color: pal.textMuted,
            align: i === 0 ? 'left' : (i === nTicks - 1 ? 'right' : 'center')
          }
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
   * Lab 16: design-playbook-lab (Slide 17 - Optimization & Hardware Playbook)
   * ========================================================================= */

  U.registerLab('design-playbook-lab', function (mountEl, api) {
    const WORKLOAD_PILLS = [
      { id: 'fp64_pde', label: 'FP64 PDE' },
      { id: 'llm_pretrain', label: 'LLM Pretrain' },
      { id: 'llm_decode', label: 'LLM Decode' },
      { id: 'moe_sparse', label: 'MoE Sparse' },
      { id: 'ml_surrogate', label: 'ML Surrogate' }
    ];

    const PLAYBOOK_STEPS = [
      {
        title: 'Measure roofline',
        axes: ['compute', 'hbm'],
        action: 'Profile I vs. I* to separate HBM and compute limits.'
      },
      {
        title: 'Select precision',
        axes: ['precision'],
        action: 'Keep FP64 for stiff PDEs; use BF16 / FP8 for dense ML.'
      },
      {
        title: 'Coalesce & pad',
        axes: ['hbm', 'irregularity'],
        action: 'Align 128 B HBM bursts and pad SRAM to break bank stalls.'
      },
      {
        title: 'Tile & fuse',
        axes: ['compute', 'hbm'],
        action: 'Cache tiles in SRAM / VMEM and fuse chains via Triton / XLA.'
      },
      {
        title: 'Overlap collectives',
        axes: ['interconnect'],
        action: 'Hide AllReduce and All-to-All behind backward GEMMs.'
      },
      {
        title: 'Match fabric',
        axes: ['interconnect', 'irregularity'],
        action: 'Choose GPU NVLink for irregular/FP64; TPU 3D torus for dense pods.'
      }
    ];

    const st = {
      workloadId: 'llm_pretrain',
      activeStep: 0
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'primaryLimit', label: 'Primary Limit' },
        { id: 'gpuScore', label: 'GPU Score' },
        { id: 'tpuScore', label: 'TPU Score' },
        { id: 'bestFit', label: 'Best Fit' }
      ]
    });

    U.createPillGroup(dom.toolbar, WORKLOAD_PILLS, st.workloadId, function (id) {
      st.workloadId = id;
      draw();
    });

    function onWorkflowStep(ev) {
      const idx = ev && ev.detail ? parseInt(ev.detail.step, 10) : NaN;
      if (!isNaN(idx) && idx >= 0 && idx < PLAYBOOK_STEPS.length) {
        st.activeStep = idx;
        draw();
      }
    }
    window.addEventListener('tpugpu:workflow-step', onWorkflowStep);

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 330, { breakpoint: 480, minH: 410 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      const res = M.adviseWorkload({ workloadId: st.workloadId });
      const stepSpec = PLAYBOOK_STEPS[st.activeStep] || PLAYBOOK_STEPS[0];

      dom.readouts.primaryLimit.val.textContent = res.keyMetrics.regime;
      dom.readouts.gpuScore.val.textContent = res.gpuScore + ' / 100';
      dom.readouts.tpuScore.val.textContent = res.tpuScore + ' / 100';
      dom.readouts.bestFit.val.textContent = res.recommended;

      U.clearCanvas(ctx, w, h, pal.canvasBg);

      const padX = 14;
      const innerW = Math.max(160, w - padX * 2);

      /* ---------- Band 1: Active Playbook Step Callout ---------- */
      const callY = 10;
      const callH = 54;
      U.drawRect(ctx, padX, callY, innerW, callH, {
        fill: pal.surface,
        stroke: pal.cardinal,
        lineWidth: 1.2,
        r: 2
      });
      // Crisp 7x7 square indicator matching Swiss-editorial header style
      ctx.fillStyle = pal.cardinal;
      ctx.fillRect(padX + 10, callY + 13, 7, 7);

      drawClampedText(
        ctx,
        'STEP ' + (st.activeStep + 1) + ' / 6 · ' + stepSpec.title,
        padX + 24,
        callY + 17,
        { x: padX, y: callY, w: w >= 450 ? innerW - 126 : innerW, h: 28 },
        { font: U.FONT_MONO_BOLD, color: pal.inkStrong }
      );
      if (w >= 450) {
        drawClampedText(
          ctx,
          res.keyMetrics.precision,
          padX + innerW - 10,
          callY + 17,
          { x: padX + innerW - 124, y: callY, w: 124, h: 28 },
          { font: U.FONT_MONO, color: pal.amber, align: 'right' }
        );
      }
      drawClampedText(
        ctx,
        stepSpec.action,
        padX + 10,
        callY + 39,
        { x: padX, y: callY + 24, w: innerW, h: 28 },
        { font: U.FONT_SANS, color: pal.textMuted }
      );

      /* ---------- Band 2: 5-Axis Horizontal Bottleneck Profile ---------- */
      const midTitleY = callY + callH + 18;
      drawClampedText(ctx, 'Bottleneck Profile: ' + res.shortLabel, padX, midTitleY, { x: 0, y: callY + callH, w: w, h: 26 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.inkStrong
      });

      const axes = res.axes;
      const botZoneH = 98;
      const chartY = midTitleY + 16;
      const chartH = Math.max(115, h - chartY - botZoneH - 10);
      const rowH = chartH / Math.max(1, axes.length);
      const labelW = Math.min(156, Math.max(112, innerW * 0.34));
      const valW = 42;
      const barX = padX + labelW;
      const barW = Math.max(70, innerW - labelW - valW);
      const barH = Math.min(18, Math.max(12, rowH - 8));

      for (let i = 0; i < axes.length; i++) {
        const ax = axes[i];
        const score = U.clamp(Number(res.bottlenecks[ax.key]) || 0, 0, 100);
        const isHit = stepSpec.axes.indexOf(ax.key) >= 0;
        const ry = chartY + i * rowH;
        const cy = ry + rowH * 0.5;

        if (isHit) {
          U.drawRect(ctx, padX, ry + 1, innerW, rowH - 2, {
            fill: pal.surface2,
            stroke: pal.border,
            r: 1
          });
          ctx.fillStyle = pal.cardinal;
          ctx.fillRect(padX + 6, cy - 3.5, 7, 7);
        }

        drawClampedText(
          ctx,
          ax.label,
          padX + (isHit ? 18 : 6),
          cy,
          { x: padX, y: ry, w: labelW - 6, h: rowH },
          { font: isHit ? U.FONT_SANS_BOLD : U.FONT_SANS, color: isHit ? pal.inkStrong : pal.textMuted }
        );

        U.drawRect(ctx, barX, cy - barH * 0.5, barW, barH, {
          fill: pal.surface,
          stroke: isHit ? pal.axis : pal.border,
          r: 1
        });

        const baseColor = score >= 80 ? pal.cardinal : (score >= 55 ? pal.amber : pal.teal);
        ctx.fillStyle = isHit ? baseColor : U.withAlpha(baseColor, 0.58);
        ctx.fillRect(barX + 1, cy - barH * 0.5 + 1, Math.max(3, (score / 100) * (barW - 2)), barH - 2);

        drawClampedText(
          ctx,
          String(score),
          padX + innerW - 4,
          cy,
          { x: barX + barW, y: ry, w: valW, h: rowH },
          { font: isHit ? U.FONT_MONO_BOLD : U.FONT_MONO, color: isHit ? pal.inkStrong : pal.textMuted, align: 'right' }
        );
      }

      /* ---------- Band 3: GPU vs TPU Hardware Suitability Bars ---------- */
      const divY = h - botZoneH;
      U.drawDivider(ctx, padX, divY, w - padX, divY, pal);

      const suitY = divY + 14;
      const hwLabelW = 92;
      const hwBarX = padX + hwLabelW;
      const hwBarW = Math.max(70, innerW - hwLabelW - 46);
      const hwBarH = 16;

      // GPU row
      drawClampedText(ctx, 'GPU Fit', padX + 4, suitY + hwBarH * 0.5, { x: padX, y: suitY - 4, w: hwLabelW, h: 24 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.cardinal
      });
      U.drawRect(ctx, hwBarX, suitY, hwBarW, hwBarH, { fill: pal.surface, stroke: pal.border, r: 1 });
      ctx.fillStyle = pal.cardinal;
      ctx.fillRect(hwBarX + 1, suitY + 1, Math.max(3, (res.gpuScore / 100) * (hwBarW - 2)), hwBarH - 2);
      drawClampedText(ctx, String(res.gpuScore), padX + innerW - 4, suitY + hwBarH * 0.5, { x: hwBarX + hwBarW, y: suitY - 4, w: 46, h: 24 }, {
        font: U.FONT_MONO_BOLD,
        color: pal.cardinal,
        align: 'right'
      });

      // TPU row
      const tpuY = suitY + hwBarH + 12;
      drawClampedText(ctx, 'TPU Fit', padX + 4, tpuY + hwBarH * 0.5, { x: padX, y: tpuY - 4, w: hwLabelW, h: 24 }, {
        font: U.FONT_SANS_BOLD,
        color: pal.teal
      });
      U.drawRect(ctx, hwBarX, tpuY, hwBarW, hwBarH, { fill: pal.surface, stroke: pal.border, r: 1 });
      ctx.fillStyle = pal.teal;
      ctx.fillRect(hwBarX + 1, tpuY + 1, Math.max(3, (res.tpuScore / 100) * (hwBarW - 2)), hwBarH - 2);
      drawClampedText(ctx, String(res.tpuScore), padX + innerW - 4, tpuY + hwBarH * 0.5, { x: hwBarX + hwBarW, y: tpuY - 4, w: 46, h: 24 }, {
        font: U.FONT_MONO_BOLD,
        color: pal.teal,
        align: 'right'
      });

      // Target platform footer (strictly disjoint left/right boxes)
      const footY = Math.min(h - 12, tpuY + hwBarH + 18);
      drawClampedText(
        ctx,
        'Target: ' + res.primaryHardware,
        padX + 4,
        footY,
        { x: padX, y: footY - 12, w: w >= 450 ? innerW * 0.56 : innerW, h: 24 },
        { font: U.FONT_SANS, color: pal.text }
      );
      if (w >= 450) {
        drawClampedText(
          ctx,
          'I: ' + res.keyMetrics.arithmeticIntensity,
          padX + innerW - 4,
          footY,
          { x: padX + innerW * 0.56, y: footY - 12, w: innerW * 0.44, h: 24 },
          { font: U.FONT_MONO, color: pal.textMuted, align: 'right' }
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
