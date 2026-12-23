(function () {
  'use strict';

  const TPUGPU = (window.TPUGPU = window.TPUGPU || {});
  const M = TPUGPU.models || window.HwModels;
  const U = TPUGPU.utils;

  if (!M || !U) {
    console.warn('cpu-quantum-labs.js requires TPUGPU.models and TPUGPU.utils.');
    return;
  }

  const FALLBACK_DARK = {
    theme: 'dark',
    bg: '#141413',
    canvasBg: '#111110',
    surface: '#1A1A18',
    surface2: '#232320',
    grid: 'rgba(236, 232, 224, 0.06)',
    axis: 'rgba(236, 232, 224, 0.42)',
    text: '#ECE8DF',
    textMuted: '#9E988C',
    cardinal: '#D14D41',
    cardinalSoft: 'rgba(209, 77, 65, 0.16)',
    teal: '#52A391',
    tealSoft: 'rgba(82, 163, 145, 0.16)',
    amber: '#D49B38',
    amberSoft: 'rgba(212, 155, 56, 0.16)',
    blue: '#6B96C2',
    blueSoft: 'rgba(107, 150, 194, 0.16)',
    violet: '#9B7EDE',
    violetSoft: 'rgba(155, 126, 222, 0.18)',
    slate: '#859DB0',
    slateSoft: 'rgba(133, 157, 176, 0.16)',
    border: 'rgba(236, 232, 224, 0.16)',
    white: '#F5F2EB'
  };

  function getPal(api) {
    const raw = api && typeof api.getPalette === 'function' ? api.getPalette() : null;
    const base = Object.assign({}, FALLBACK_DARK, raw || {});
    const isLight = base.theme === 'light';
    if (!raw || !raw.violet) {
      base.violet = isLight ? '#5B3B8C' : '#9B7EDE';
    }
    if (!raw || !raw.violetSoft) {
      base.violetSoft = isLight ? 'rgba(91, 59, 140, 0.12)' : 'rgba(155, 126, 222, 0.18)';
    }
    if (!raw || !raw.slate) {
      base.slate = isLight ? '#3D5160' : '#859DB0';
    }
    if (!raw || !raw.slateSoft) {
      base.slateSoft = isLight ? 'rgba(61, 81, 96, 0.12)' : 'rgba(133, 157, 176, 0.16)';
    }
    return base;
  }

  function drawHatchedRect(ctx, x, y, w, h, color, step) {
    if (w <= 1 || h <= 1) return;
    const sp = step || 8;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.1;
    for (let d = -h; d < w + h; d += sp) {
      ctx.beginPath();
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d - h, y + h);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLegendRow(ctx, items, xRight, y, pal) {
    ctx.save();
    ctx.font = U.FONT_SANS;
    ctx.textBaseline = 'middle';
    const gap = 14;
    const sw = 12;
    let totalW = 0;
    const widths = items.map(function (it) {
      const tw = ctx.measureText(it.label).width;
      const w = sw + 6 + tw;
      totalW += w;
      return { tw: tw, w: w };
    });
    totalW += gap * Math.max(0, items.length - 1);

    let cx = Math.max(12, xRight - totalW);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.hatched) {
        U.drawRect(ctx, cx, y - 6, sw, 12, { fill: pal.surface2, stroke: pal.border, r: 1 });
        drawHatchedRect(ctx, cx, y - 6, sw, 12, it.color, 5);
      } else {
        U.drawRect(ctx, cx, y - 6, sw, 12, { fill: it.color, r: 1 });
      }
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText(it.label, cx + sw + 6, y + 0.5);
      cx += widths[i].w + gap;
    }
    ctx.restore();
  }

  function fmtPower10(log10Val) {
    if (!Number.isFinite(log10Val)) return 'Inf';
    if (log10Val < 3) return String(Math.max(1, Math.round(Math.pow(10, log10Val))));
    const exp = Math.floor(log10Val);
    const mant = Math.pow(10, log10Val - exp);
    if (exp < 6) return (Math.pow(10, log10Val) / 1e3).toFixed(1) + 'K';
    return mant.toFixed(1) + ' x 10^' + exp;
  }

  /* =========================================================================
   * LAB 1: 'cpu-power-wall-lab' (Slide 03)
   * Clock speed vs dynamic power curve hitting thermal ceiling vs multi-core
   * ========================================================================= */
  U.registerLab('cpu-power-wall-lab', function (mountEl, api) {
    const state = {
      numCores: 1,
      freqGHz: 4.0
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'power', label: 'Chip Power', value: '--' },
        { id: 'speed', label: 'Total Work', value: '--' },
        { id: 'heat', label: 'Heat Limit', value: '--' }
      ],
      sliders: [
        {
          id: 'freq',
          label: 'Clock Speed (GHz)',
          min: 1.5,
          max: 5.5,
          step: 0.1,
          value: state.freqGHz,
          format: function (v) { return U.fmt(v, 1) + ' GHz'; }
        }
      ],
      caption: 'Pushing one core faster raises heat cubically, whereas 16 slower cores do far more work safely.'
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: '1', label: '1 Fast Core' },
        { id: '16', label: '16 Efficient Cores' }
      ],
      '1',
      function (id) {
        state.numCores = parseInt(id, 10);
        state.freqGHz = state.numCores === 16 ? 2.0 : 4.2;
        dom.sliders.freq.input.value = String(state.freqGHz);
        dom.sliders.freq.valEl.textContent = U.fmt(state.freqGHz, 1) + ' GHz';
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 270);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const res = M.evaluateCpuPowerWall({
        freqGHz: state.freqGHz,
        numCores: state.numCores
      });

      dom.readouts.power.val.textContent = Math.round(res.totalPowerW) + ' W';
      dom.readouts.speed.val.textContent = U.fmt(res.multiCoreThroughput, 1) + 'x';
      dom.readouts.heat.val.textContent = res.thermalLimitExceeded ? 'Overheat!' : 'Safe';

      const plot = {
        x: 68,
        y: 44,
        w: Math.max(120, w - 92),
        h: Math.max(110, h - 98)
      };

      const minF = 1.5;
      const maxF = 5.5;
      const maxW = 260;

      function xOf(f) {
        return plot.x + U.clamp((f - minF) / (maxF - minF), 0, 1) * plot.w;
      }
      function yOf(watts) {
        return plot.y + plot.h - U.clamp(watts / maxW, 0, 1) * plot.h;
      }

      // Header
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Power vs. Clock', 14, 12);

      drawLegendRow(
        ctx,
        [
          { label: '1 Core', color: pal.cardinal },
          { label: '16 Cores', color: pal.teal }
        ],
        w - 14,
        21,
        pal
      );

      // Shaded overheat danger band above thermalLimitW
      const limY = yOf(res.thermalLimitW);
      U.drawRect(ctx, plot.x, plot.y, plot.w, Math.max(0, limY - plot.y), {
        fill: U.withAlpha(pal.cardinal, 0.11),
        r: 0
      });

      U.drawGrid(ctx, plot, { pal: pal, cols: 4, rows: 4, showAxes: true });

      // Dashed thermal ceiling line (placed opposite active operating point to avoid pill collisions)
      const curX = xOf(state.freqGHz);
      const curY = yOf(res.totalPowerW);
      U.drawDashed(ctx, plot.x, limY, plot.x + plot.w, limY, pal.cardinal, [6, 4], 1.8);
      const ceilOnLeft = curX > plot.x + plot.w * 0.48;
      U.drawLabelPill(
        ctx,
        'Thermal Ceiling (160 W)',
        ceilOnLeft ? plot.x + 8 : plot.x + plot.w - 8,
        limY - 16,
        pal,
        {
          align: ceilOnLeft ? 'left' : 'right',
          font: U.FONT_SANS_BOLD,
          border: pal.cardinal,
          color: pal.cardinal,
          bg: pal.surface,
          clampTo: plot
        }
      );

      // Draw both power curves strictly clipped inside plot bounds
      function drawCurve(cores, color, isActive) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.x, plot.y, plot.w, plot.h);
        ctx.clip();
        ctx.strokeStyle = isActive ? color : U.withAlpha(color, 0.42);
        ctx.lineWidth = isActive ? 2.8 : 1.6;
        if (!isActive) ctx.setLineDash([5, 4]);
        ctx.beginPath();
        let started = false;
        const steps = 80;
        for (let i = 0; i <= steps; i++) {
          const f = U.lerp(minF, maxF, i / steps);
          const p = M.evaluateCpuPowerWall({ freqGHz: f, numCores: cores }).totalPowerW;
          const px = xOf(f);
          const py = plot.y + plot.h - (p / maxW) * plot.h;
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
          if (p > maxW * 1.25) break;
        }
        ctx.stroke();
        ctx.restore();
      }

      drawCurve(1, pal.cardinal, state.numCores === 1);
      drawCurve(16, pal.teal, state.numCores === 16);

      // Active operating point marker
      const dotColor = res.thermalLimitExceeded ? pal.cardinal : (state.numCores === 16 ? pal.teal : pal.amber);
      U.drawDashed(ctx, curX, plot.y, curX, plot.y + plot.h, U.withAlpha(dotColor, 0.65), [4, 3], 1.5);

      ctx.save();
      ctx.fillStyle = dotColor;
      ctx.strokeStyle = pal.surface;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(curX, curY, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const pillLabel = Math.round(res.totalPowerW) + ' W · ' + U.fmt(res.multiCoreThroughput, 1) + 'x work';
      U.drawLabelPill(ctx, pillLabel, curX, curY > plot.y + 52 ? curY - 24 : curY + 24, pal, {
        font: U.FONT_MONO_BOLD,
        border: dotColor,
        color: pal.text,
        bg: pal.surface,
        clampTo: plot
      });

      // Axis ticks
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      [1.5, 2.5, 3.5, 4.5, 5.5].forEach(function (f, idx) {
        ctx.textAlign = idx === 0 ? 'left' : (idx === 4 ? 'right' : 'center');
        ctx.fillText(U.fmt(f, 1), xOf(f), plot.y + plot.h + 8);
      });

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      [0, 80, 160, 240].forEach(function (wt) {
        ctx.fillText(wt + 'W', plot.x - 10, yOf(wt));
      });

      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Clock Speed (GHz)', plot.x + plot.w, h - 4);
    }

    dom.sliders.freq.input.addEventListener('input', function () {
      state.freqGHz = parseFloat(dom.sliders.freq.input.value);
      dom.sliders.freq.valEl.textContent = U.fmt(state.freqGHz, 1) + ' GHz';
      draw();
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
   * LAB 2: 'cpu-pipeline-lab' (Slide 05)
   * Clean 5-stage CPU conveyor belt with flush bubbles on branch mispredict
   * ========================================================================= */
  U.registerLab('cpu-pipeline-lab', function (mountEl, api) {
    const state = {
      mispredict: false,
      cycle: 4,
      playing: true,
      accum: 0,
      visible: true
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'ipc', label: 'Throughput', value: '--' },
        { id: 'waste', label: 'Wasted Cycles', value: '--' },
        { id: 'cyc', label: 'Clock Cycle', value: '--' }
      ],
      caption: 'A clean pipeline finishes 1 instruction per cycle, while a bad branch guess flushes wrong work.'
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'clean', label: 'Clean Code' },
        { id: 'miss', label: 'Branch Mispredict' }
      ],
      'clean',
      function (id) {
        state.mispredict = id === 'miss';
        state.cycle = state.mispredict ? 4 : 4;
        state.accum = 0;
        draw();
      }
    );

    const playGroup = document.createElement('div');
    playGroup.className = 'lab-pill-group';
    const stepBtn = document.createElement('button');
    stepBtn.type = 'button';
    stepBtn.className = 'lab-btn';
    stepBtn.textContent = 'Step';
    stepBtn.addEventListener('click', function () {
      state.playing = false;
      toggleBtn.textContent = 'Play';
      state.cycle = (state.cycle + 1) % 12;
      draw();
    });
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'lab-btn';
    toggleBtn.textContent = 'Pause';
    toggleBtn.addEventListener('click', function () {
      state.playing = !state.playing;
      toggleBtn.textContent = state.playing ? 'Pause' : 'Play';
    });
    playGroup.appendChild(stepBtn);
    playGroup.appendChild(toggleBtn);
    dom.toolbar.appendChild(playGroup);

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 265);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const res = M.evaluateCpuPipeline({
        mispredictPct: state.mispredict ? 50 : 0,
        stages: 5
      });
      const snap = res.conveyorByCycle[state.cycle % res.numCycles];

      dom.readouts.ipc.val.textContent = U.fmt(res.effectiveIpc, 2) + ' / cyc';
      dom.readouts.waste.val.textContent = Math.round(res.wastedBubblePct) + '%';
      dom.readouts.cyc.val.textContent = 'Cycle ' + (snap.cycle + 1) + ' / 12';

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('5-Stage CPU Pipeline', 14, 12);

      const wrapLegend = w < 440;
      drawLegendRow(
        ctx,
        [
          { label: 'Active', color: pal.teal },
          { label: 'Guess', color: pal.amber },
          { label: 'Flush', color: pal.cardinal, hatched: true }
        ],
        w - 14,
        wrapLegend ? 38 : 21,
        pal
      );

      // Single clean 5-stage horizontal conveyor
      const padX = 16;
      const arrowGap = Math.max(14, Math.min(24, w * 0.032));
      const totalW = Math.max(220, w - padX * 2);
      const boxW = (totalW - arrowGap * 4) / 5;
      const boxH = U.clamp(h * 0.35, 74, 104);
      const boxY = Math.max(wrapLegend ? 58 : 50, h * 0.47 - boxH * 0.5);

      for (let s = 0; s < snap.slots.length; s++) {
        const slot = snap.slots[s];
        const bx = padX + s * (boxW + arrowGap);

        let bg = pal.surface;
        let stroke = pal.border;
        let textCol = pal.textMuted;
        let hatched = false;

        if (slot.status === 'ok') {
          bg = pal.tealSoft;
          stroke = pal.teal;
          textCol = pal.text;
        } else if (slot.status === 'branch') {
          bg = pal.blueSoft;
          stroke = pal.blue;
          textCol = pal.text;
        } else if (slot.status === 'speculative') {
          bg = pal.amberSoft;
          stroke = pal.amber;
          textCol = pal.text;
        } else if (slot.status === 'flushed' || slot.status === 'bubble') {
          bg = pal.cardinalSoft;
          stroke = pal.cardinal;
          textCol = pal.cardinal;
          hatched = true;
        }

        U.drawRect(ctx, bx, boxY, boxW, boxH, {
          fill: bg,
          stroke: stroke,
          lineWidth: slot.status === 'idle' ? 1.1 : 2,
          r: 2
        });
        if (hatched) {
          drawHatchedRect(ctx, bx + 1, boxY + 1, boxW - 2, boxH - 2, U.withAlpha(pal.cardinal, 0.35), 8);
        }

        // Stage name at top of box (abbreviate cleanly on very narrow widths)
        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const stageText = boxW < 64 && slot.stageLabel.length > 4
          ? slot.stageLabel.slice(0, 3)
          : slot.stageLabel;
        ctx.fillText(stageText, bx + boxW * 0.5, boxY + 10);

        // Instruction or Flush badge in center of box
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = textCol;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const mainLbl = slot.status === 'idle' ? '--' : slot.instrLabel;
        ctx.fillText(mainLbl, bx + boxW * 0.5, boxY + boxH * 0.62);

        if (s < snap.slots.length - 1) {
          const ax1 = bx + boxW + 3;
          const ax2 = bx + boxW + arrowGap - 3;
          const ay = boxY + boxH * 0.5;
          U.drawArrow(ctx, ax1, ay, ax2, ay, pal.axis, 1.8, 7);
        }
      }

      // Status note pill below conveyor
      const noteText = !state.mispredict
        ? 'Smooth flow: 1 instruction finishes per cycle'
        : (snap.cycle === 2 || snap.cycle === 3)
          ? 'Speculating ahead on branch I1 guess...'
          : (snap.cycle >= 4 && snap.cycle <= 7)
            ? 'Bad branch guess! Flushing leaves empty bubbles'
            : 'Pipeline recovering on true instruction path';

      const noteY = Math.min(h - 46, boxY + boxH + 24);
      U.drawLabelPill(ctx, noteText, w * 0.5, noteY, pal, {
        font: U.FONT_SANS,
        border: state.mispredict && snap.cycle >= 4 && snap.cycle <= 7 ? pal.cardinal : pal.border,
        color: pal.text,
        bg: pal.surface,
        clampTo: { x: 8, y: boxY + boxH + 6, w: w - 16, h: 40 }
      });

      // Clean 12-cycle progress strip at bottom
      const stripY = h - 18;
      const segGap = 4;
      const segW = (totalW - segGap * 11) / 12;
      for (let c = 0; c < 12; c++) {
        const isCur = c === snap.cycle;
        const isFlushCyc = state.mispredict && c >= 4 && c <= 7;
        U.drawRect(ctx, padX + c * (segW + segGap), stripY, segW, 7, {
          fill: isCur ? (isFlushCyc ? pal.cardinal : pal.teal) : (c < snap.cycle ? U.withAlpha(pal.axis, 0.5) : pal.surface2),
          stroke: pal.border,
          lineWidth: 0.8,
          r: 1
        });
      }
    }

    draw();

    api.registerAnimationLoop(function (dt) {
      if (!state.visible || !state.playing) return;
      state.accum += dt;
      if (state.accum >= 0.95) {
        state.accum = 0;
        state.cycle = (state.cycle + 1) % 12;
        draw();
      }
    });

    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: function () { state.visible = true; draw(); },
      onSlideLeave: function () { state.visible = false; }
    };
  });

  /* =========================================================================
   * LAB 3: 'cpu-cache-lab' (Slide 06)
   * Horizontal stacked latency bar comparing L1 Cache, Average Wait, and RAM
   * ========================================================================= */
  U.registerLab('cpu-cache-lab', function (mountEl, api) {
    const state = { hitRatePct: 95 };

    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'amat', label: 'Avg Wait', value: '--' },
        { id: 'speedup', label: 'Speedup vs RAM', value: '--' },
        { id: 'miss', label: 'RAM Misses', value: '--' }
      ],
      sliders: [
        {
          id: 'hit',
          label: 'Cache Hit Rate',
          min: 50,
          max: 99.5,
          step: 0.5,
          value: state.hitRatePct,
          format: function (v) { return U.fmt(v, 1) + '%'; }
        }
      ],
      caption: 'Even a 5% miss rate adds 10 cycles of RAM wait, whereas hitting 99% makes RAM feel nearly instant.'
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 265);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const res = M.evaluateCpuCache({
        hitRatePct: state.hitRatePct,
        l1Cycles: 4,
        ramCycles: 200
      });

      dom.readouts.amat.val.textContent = U.fmt(res.amatCycles, 1) + ' cyc';
      dom.readouts.speedup.val.textContent = U.fmt(res.speedupVsRam, 1) + 'x';
      dom.readouts.miss.val.textContent = U.fmt(res.missRatePct, 1) + '%';

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Memory Wait Time', 14, 12);

      drawLegendRow(
        ctx,
        [
          { label: 'L1 (4)', color: pal.teal },
          { label: 'Miss', color: pal.amber },
          { label: 'RAM', color: pal.slate }
        ],
        w - 14,
        21,
        pal
      );

      const leftW = 116;
      const rightW = 112;
      const plot = {
        x: leftW,
        y: 50,
        w: Math.max(100, w - leftW - rightW),
        h: Math.max(110, h - 102)
      };

      U.drawGrid(ctx, plot, { pal: pal, cols: 4, rows: 0, showAxes: true });

      const maxCyc = 200;
      function xOf(c) {
        return plot.x + U.clamp(c / maxCyc, 0, 1) * plot.w;
      }

      const rows = [
        {
          label: 'L1 Cache',
          sub: 'Best case',
          hit: res.l1Cycles,
          miss: 0,
          total: res.l1Cycles,
          missColor: pal.teal
        },
        {
          label: 'Avg Wait',
          sub: U.fmt(state.hitRatePct, 1) + '% hits',
          hit: res.hitTimeCycles,
          miss: res.missPenaltyCycles,
          total: res.amatCycles,
          missColor: pal.amber
        },
        {
          label: 'Main RAM',
          sub: 'No cache',
          hit: 0,
          miss: res.ramCycles,
          total: res.ramCycles,
          missColor: pal.slate
        }
      ];

      const rowH = plot.h / rows.length;
      const barH = U.clamp(rowH * 0.48, 22, 34);

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const midY = plot.y + (i + 0.5) * rowH;
        const by = midY - barH * 0.5;

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(r.label, plot.x - 12, midY);

        ctx.font = U.FONT_SANS;
        ctx.fillStyle = pal.textMuted;
        ctx.textBaseline = 'top';
        ctx.fillText(r.sub, plot.x - 12, midY + 2);

        let curX = plot.x;
        if (r.hit > 0) {
          const hw = Math.max(4, xOf(r.hit) - plot.x);
          U.drawRect(ctx, curX, by, hw, barH, { fill: pal.teal, r: 1 });
          curX += hw;
        }
        if (r.miss > 0) {
          const mw = Math.max(2, xOf(r.hit + r.miss) - curX);
          U.drawRect(ctx, curX, by, mw, barH, { fill: r.missColor, r: 1 });
        }

        const endX = Math.max(curX, xOf(r.total));
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = i === 1 ? pal.text : pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const cycLabel = (Math.abs(r.total - Math.round(r.total)) < 0.05 ? String(Math.round(r.total)) : U.fmt(r.total, 1)) + ' cyc';
        ctx.fillText(cycLabel, endX + 10, midY + 0.5);
      }

      // Bottom ticks (numeric only to prevent horizontal overlap)
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      const cacheTicks = plot.w < 220 ? [0, 100, 200] : [0, 50, 100, 150, 200];
      cacheTicks.forEach(function (v, idx) {
        ctx.textAlign = idx === 0 ? 'left' : idx === cacheTicks.length - 1 ? 'right' : 'center';
        ctx.fillText(String(v), xOf(v), plot.y + plot.h + 8);
      });
      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Wait Time (cycles)', plot.x + plot.w, h - 4);
    }

    dom.sliders.hit.input.addEventListener('input', function () {
      state.hitRatePct = parseFloat(dom.sliders.hit.input.value);
      dom.sliders.hit.valEl.textContent = U.fmt(state.hitRatePct, 1) + '%';
      draw();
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
   * LAB 4: 'amdahl-law-lab' (Slide 07)
   * Speedup curve S(P) with dashed asymptotic ceiling Max = 1 / (1 - f)
   * ========================================================================= */
  U.registerLab('amdahl-law-lab', function (mountEl, api) {
    const CORE_STEPS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024];

    const state = {
      parallelPct: 90,
      coreIdx: 5 // 32 cores
    };

    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'speedup', label: 'Speedup', value: '--' },
        { id: 'ceiling', label: 'Max Ceiling', value: '--' },
        { id: 'serial', label: 'Serial Time', value: '--' }
      ],
      sliders: [
        {
          id: 'parallel',
          label: 'Parallel Share f',
          min: 50,
          max: 99,
          step: 1,
          value: state.parallelPct,
          format: function (v) { return Math.round(v) + '%'; }
        },
        {
          id: 'cores',
          label: 'Cores P',
          min: 0,
          max: 10,
          step: 1,
          value: state.coreIdx,
          format: function (v) { return String(CORE_STEPS[Math.round(v)]); }
        }
      ],
      caption: 'Even with 1,024 cores, the small serial part (1 - f) caps maximum possible speedup.'
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 270);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const P = CORE_STEPS[state.coreIdx];
      const res = M.evaluateAmdahl({ parallelPct: state.parallelPct, numCores: P });

      dom.readouts.speedup.val.textContent = U.fmt(res.speedup, 1) + 'x';
      dom.readouts.ceiling.val.textContent = U.fmt(res.maxSpeedup, 1) + 'x';
      dom.readouts.serial.val.textContent = Math.round(res.serialSharePct) + '%';

      const plot = {
        x: 68,
        y: 44,
        w: Math.max(110, w - 92),
        h: Math.max(110, h - 98)
      };

      const maxLogX = Math.log2(1024);
      const yMax = Math.max(4, res.maxSpeedup * 1.28);

      function xOf(cores) {
        return plot.x + U.clamp(Math.log2(Math.max(1, cores)) / maxLogX, 0, 1) * plot.w;
      }
      function yOf(sp) {
        return plot.y + plot.h - U.clamp(sp / yMax, 0, 1) * plot.h;
      }

      const xTicks = [1, 8, 64, 1024];
      const xFracs = xTicks.map(function (c) { return Math.log2(c) / maxLogX; });
      U.drawGrid(ctx, plot, { pal: pal, xFracs: xFracs, rows: 4, showAxes: true });

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText("Amdahl's Law (f = " + state.parallelPct + '%)', 14, 12);

      // Dashed asymptotic ceiling line (placed opposite active point to avoid pill collision)
      const ceilY = yOf(res.maxSpeedup);
      const curX = xOf(P);
      const curY = yOf(res.speedup);
      U.drawDashed(ctx, plot.x, ceilY, plot.x + plot.w, ceilY, pal.cardinal, [6, 4], 1.8);
      const maxOnLeft = curX > plot.x + plot.w * 0.48;
      U.drawLabelPill(
        ctx,
        'Max = ' + U.fmt(res.maxSpeedup, 1) + 'x',
        maxOnLeft ? plot.x + 8 : plot.x + plot.w - 8,
        ceilY - 16,
        pal,
        {
          align: maxOnLeft ? 'left' : 'right',
          font: U.FONT_MONO_BOLD,
          border: pal.cardinal,
          color: pal.cardinal,
          bg: pal.surface,
          clampTo: plot
        }
      );

      // Speedup curve S(P)
      ctx.save();
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < res.curve.length; i++) {
        const pt = res.curve[i];
        const px = xOf(pt.cores);
        const py = yOf(pt.speedup);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Current P marker
      U.drawDashed(ctx, curX, plot.y, curX, plot.y + plot.h, pal.amber, [4, 3], 1.5);
      ctx.save();
      ctx.fillStyle = pal.amber;
      ctx.strokeStyle = pal.surface;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(curX, curY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      U.drawLabelPill(ctx, P + ' cores -> ' + U.fmt(res.speedup, 1) + 'x', curX, curY + 24, pal, {
        font: U.FONT_MONO_BOLD,
        border: pal.amber,
        color: pal.text,
        bg: pal.surface,
        clampTo: plot
      });

      // Axis tick labels
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      xTicks.forEach(function (c, idx) {
        ctx.textAlign = idx === 0 ? 'left' : (idx === xTicks.length - 1 ? 'right' : 'center');
        ctx.fillText(String(c), xOf(c), plot.y + plot.h + 8);
      });

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let k = 0; k <= 4; k++) {
        const v = (yMax * k) / 4;
        ctx.fillText(U.fmt(v, v >= 10 ? 0 : 1) + 'x', plot.x - 10, yOf(v));
      }

      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Cores P (log scale)', plot.x + plot.w, h - 4);
    }

    dom.sliders.parallel.input.addEventListener('input', function () {
      state.parallelPct = Math.round(parseFloat(dom.sliders.parallel.input.value));
      dom.sliders.parallel.valEl.textContent = state.parallelPct + '%';
      draw();
    });
    dom.sliders.cores.input.addEventListener('input', function () {
      state.coreIdx = Math.round(parseFloat(dom.sliders.cores.input.value));
      dom.sliders.cores.valEl.textContent = String(CORE_STEPS[state.coreIdx]);
      draw();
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
   * LAB 5: 'quantum-qubit-lab' (Slide 38)
   * 2D Bloch cross-section circle + live P(0)/P(1) bars & 100-shot sampling
   * ========================================================================= */
  U.registerLab('quantum-qubit-lab', function (mountEl, api) {
    const state = {
      thetaDeg: 60,
      phiDeg: 0,
      sampleZeros: null,
      sampleOnes: null
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'p0', label: 'P(0)', value: '--' },
        { id: 'p1', label: 'P(1)', value: '--' },
        { id: 'shots', label: '100-Shot Split', value: '--' }
      ],
      sliders: [
        {
          id: 'theta',
          label: 'Tilt Angle θ',
          min: 0,
          max: 180,
          step: 5,
          value: state.thetaDeg,
          format: function (v) { return Math.round(v) + '°'; }
        },
        {
          id: 'phi',
          label: 'Phase φ',
          min: 0,
          max: 360,
          step: 15,
          value: state.phiDeg,
          format: function (v) { return Math.round(v) + '°'; }
        }
      ],
      caption: 'Tilt θ sets the odds of reading 0 or 1, while phase φ twists the wave without changing single-qubit odds.'
    });

    function runSample(p0) {
      let zeros = 0;
      for (let i = 0; i < 100; i++) {
        if (Math.random() < p0) zeros += 1;
      }
      state.sampleZeros = zeros;
      state.sampleOnes = 100 - zeros;
    }

    const sampleBtn = document.createElement('button');
    sampleBtn.type = 'button';
    sampleBtn.className = 'lab-btn';
    sampleBtn.textContent = 'Sample 100x';
    sampleBtn.addEventListener('click', function () {
      const q = M.evaluateQubitState({ thetaDeg: state.thetaDeg, phiDeg: state.phiDeg });
      runSample(q.p0);
      draw();
    });
    dom.toolbar.appendChild(sampleBtn);

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 280);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const q = M.evaluateQubitState({ thetaDeg: state.thetaDeg, phiDeg: state.phiDeg });
      if (state.sampleZeros === null) {
        state.sampleZeros = Math.round(q.p0 * 100);
        state.sampleOnes = 100 - state.sampleZeros;
      }

      dom.readouts.p0.val.textContent = Math.round(q.p0 * 100) + '%';
      dom.readouts.p1.val.textContent = Math.round(q.p1 * 100) + '%';
      dom.readouts.shots.val.textContent = state.sampleZeros + ' / ' + state.sampleOnes;

      // Left half: 2D Bloch cross-section circle
      const splitX = Math.round(w * 0.48);
      const cx = Math.round(splitX * 0.52);
      const cy = Math.round(h * 0.54);
      const R = U.clamp(Math.min(splitX * 0.36, (h - 78) * 0.44), 46, 86);

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Qubit State Sphere', 14, 12);

      // Outer circle
      ctx.save();
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle equatorial ellipse showing phase plane
      ctx.strokeStyle = U.withAlpha(pal.axis, 0.45);
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, R, R * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Vertical |0> to |1> axis
      ctx.beginPath();
      ctx.moveTo(cx, cy - R);
      ctx.lineTo(cx, cy + R);
      ctx.stroke();
      ctx.restore();

      // Pole labels |0> and |1>
      ctx.font = U.FONT_MONO_BOLD;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('|0>', cx, cy - R - 6);
      ctx.fillStyle = pal.violet;
      ctx.textBaseline = 'top';
      ctx.fillText('|1>', cx, cy + R + 6);

      // Phase marker on equator
      const phiRad = (state.phiDeg * Math.PI) / 180;
      const eqX = cx + R * Math.cos(phiRad);
      const eqY = cy + R * 0.28 * Math.sin(phiRad);
      ctx.save();
      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(eqX, eqY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // State vector arrow projected cleanly (horizontal tilt = sin(theta) * cos(phi), vertical = -cos(theta))
      const thetaRad = (state.thetaDeg * Math.PI) / 180;
      const vx = cx + R * Math.sin(thetaRad) * Math.cos(phiRad);
      const vy = cy - R * Math.cos(thetaRad) + R * 0.22 * Math.sin(thetaRad) * Math.sin(phiRad);
      U.drawArrow(ctx, cx, cy, vx, vy, pal.violet, 3, 11);

      ctx.save();
      ctx.fillStyle = pal.violet;
      ctx.strokeStyle = pal.surface;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(vx, vy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Divider
      U.drawDivider(ctx, splitX, 38, splitX, h - 18, pal);

      // Right half: Measurement probability bars + 100-shot outcome ticks
      const rx = splitX + 20;
      const rw = Math.max(120, w - rx - 20);
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Measurement Odds', rx, 12);

      const barRows = [
        { label: 'Read 0', prob: q.p0, shots: state.sampleZeros, color: pal.teal },
        { label: 'Read 1', prob: q.p1, shots: state.sampleOnes, color: pal.violet }
      ];

      const startY = Math.max(58, h * 0.28);
      const pitch = Math.max(66, (h - startY - 36) / 2);
      const barH = 26;

      for (let i = 0; i < barRows.length; i++) {
        const b = barRows[i];
        const y = startY + i * pitch;

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(b.label, rx, y - 4);

        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = b.color;
        ctx.textAlign = 'right';
        const oddsStr = rw < 185
          ? Math.round(b.prob * 100) + '% (' + b.shots + ')'
          : Math.round(b.prob * 100) + '% (got ' + b.shots + ')';
        ctx.fillText(oddsStr, rx + rw, y - 4);

        U.drawRect(ctx, rx, y, rw, barH, {
          fill: pal.surface2,
          stroke: pal.border,
          lineWidth: 1,
          r: 2
        });
        U.drawRect(ctx, rx, y, b.prob * rw, barH, {
          fill: b.color,
          r: 1
        });

        // 100-shot measured tick mark
        const sx = rx + (b.shots / 100) * rw;
        ctx.save();
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, y - 4);
        ctx.lineTo(sx, y + barH + 4);
        ctx.stroke();
        ctx.restore();
      }

      // Subtle legend at bottom right (compact to stay cleanly right of divider)
      drawLegendRow(
        ctx,
        [
          { label: 'Theory', color: pal.violet },
          { label: '100-Shot', color: pal.amber }
        ],
        rx + rw,
        h - 16,
        pal
      );
    }

    dom.sliders.theta.input.addEventListener('input', function () {
      state.thetaDeg = parseFloat(dom.sliders.theta.input.value);
      dom.sliders.theta.valEl.textContent = Math.round(state.thetaDeg) + '°';
      const q = M.evaluateQubitState({ thetaDeg: state.thetaDeg, phiDeg: state.phiDeg });
      state.sampleZeros = Math.round(q.p0 * 100);
      state.sampleOnes = 100 - state.sampleZeros;
      draw();
    });
    dom.sliders.phi.input.addEventListener('input', function () {
      state.phiDeg = parseFloat(dom.sliders.phi.input.value);
      dom.sliders.phi.valEl.textContent = Math.round(state.phiDeg) + '°';
      draw();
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
   * LAB 6: 'quantum-gate-lab' (Slide 39)
   * Step-by-step signed amplitude bars showing wave cancellation & reinforcement
   * ========================================================================= */
  U.registerLab('quantum-gate-lab', function (mountEl, api) {
    const PRESETS = {
      mix: { id: 'mix', label: 'H (Mix)', seqText: 'H', gates: ['H'], note: 'H splits |0> into equal +0.71 waves.' },
      cancel: { id: 'cancel', label: 'H -> H (Cancel)', seqText: 'H -> H', gates: ['H', 'H'], note: 'Second H cancels |1> back to 0.' },
      flip: { id: 'flip', label: 'H -> Z -> H (Flip)', seqText: 'H -> Z -> H', gates: ['H', 'Z', 'H'], note: 'Z flips |1> negative so the second H reaches 100% |1>.' },
      not: { id: 'not', label: 'X (NOT Flip)', seqText: 'X', gates: ['X'], note: 'X swaps |0> and |1> like a NOT gate.' }
    };

    const state = { presetId: 'flip' };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'seq', label: 'Gate Sequence', value: '--' },
        { id: 'p0', label: 'Final P(0)', value: '--' },
        { id: 'p1', label: 'Final P(1)', value: '--' }
      ],
      caption: 'Quantum amplitudes can be positive (up) or negative (down), allowing waves to cancel out.'
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'mix', label: 'H: Mix' },
        { id: 'cancel', label: 'H -> H: Cancel' },
        { id: 'flip', label: 'H -> Z -> H: Flip' },
        { id: 'not', label: 'X: NOT' }
      ],
      state.presetId,
      function (id) {
        state.presetId = id;
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 280);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const preset = PRESETS[state.presetId];
      const res = M.applyQuantumGateSequence(preset.gates);

      dom.readouts.seq.val.textContent = preset.seqText;
      dom.readouts.p0.val.textContent = Math.round(res.p0 * 100) + '%';
      dom.readouts.p1.val.textContent = Math.round(res.p1 * 100) + '%';

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Signed Wave Amplitudes', 14, 12);

      drawLegendRow(
        ctx,
        [
          { label: 'Amp |0>', color: pal.teal },
          { label: 'Amp |1>', color: pal.violet }
        ],
        w - 14,
        21,
        pal
      );

      const steps = res.history;
      const nCols = steps.length;
      const padX = nCols >= 4 && w < 520 ? 10 : 18;
      const arrowW = nCols >= 4 ? (w < 520 ? 22 : 28) : 40;
      const availW = Math.max(200, w - padX * 2);
      const colW = (availW - arrowW * (nCols - 1)) / nCols;

      const topY = 48;
      const bottomPad = 38;
      const colH = Math.max(128, h - topY - bottomPad);
      const zeroY = topY + colH * 0.54;
      const maxAmpH = Math.max(20, colH * 0.25);

      for (let i = 0; i < nCols; i++) {
        const st = steps[i];
        const cx0 = padX + i * (colW + arrowW);
        const isLast = i === nCols - 1;

        U.drawRect(ctx, cx0, topY, colW, colH, {
          fill: pal.surface,
          stroke: isLast ? pal.violet : pal.border,
          lineWidth: isLast ? 1.8 : 1,
          r: 2
        });

        // Step label header
        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = isLast ? pal.text : pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const stepTitle = i === 0 ? 'Start' : (colW < 92 ? st.gate : 'After ' + st.gate);
        ctx.fillText(stepTitle, cx0 + colW * 0.5, topY + 8);

        // Zero baseline inside column
        U.drawDivider(ctx, cx0 + 6, zeroY, cx0 + colW - 6, zeroY, pal);

        const gap = Math.max(6, Math.min(12, colW * 0.1));
        const barW = Math.min(34, Math.max(18, (colW - 16 - gap) * 0.48));
        const x0 = cx0 + colW * 0.5 - barW - gap * 0.5;
        const x1 = cx0 + colW * 0.5 + gap * 0.5;
        const compactDigits = colW < 124 ? 1 : 2;

        const amps = [
          { lbl: '|0>', val: st.aRe, x: x0, color: pal.teal },
          { lbl: '|1>', val: st.bRe, x: x1, color: pal.violet }
        ];

        for (let k = 0; k < 2; k++) {
          const a = amps[k];
          const bh = Math.abs(a.val) * maxAmpH;
          if (bh > 1) {
            const by = a.val >= 0 ? zeroY - bh : zeroY;
            U.drawRect(ctx, a.x, by, barW, bh, { fill: a.color, r: 1 });
          }

          // Numeric amplitude value cleanly above positive or below negative bar
          ctx.font = U.FONT_MONO;
          ctx.fillStyle = pal.text;
          ctx.textAlign = 'center';
          const numStr = Math.abs(a.val) < 0.005
            ? '0'
            : (a.val > 0 ? '+' : '') + U.fmt(a.val, compactDigits);
          if (a.val >= 0) {
            ctx.textBaseline = 'bottom';
            ctx.fillText(numStr, a.x + barW * 0.5, zeroY - bh - 4);
          } else {
            ctx.textBaseline = 'top';
            ctx.fillText(numStr, a.x + barW * 0.5, zeroY + bh + 4);
          }

          // |0> / |1> label at bottom of card
          ctx.font = U.FONT_MONO_BOLD;
          ctx.fillStyle = a.color;
          ctx.textBaseline = 'bottom';
          ctx.fillText(a.lbl, a.x + barW * 0.5, topY + colH - 6);
        }

        // Gate arrow to next column
        if (i < nCols - 1) {
          const nextGate = steps[i + 1].gate;
          const ax1 = cx0 + colW + 4;
          const ax2 = cx0 + colW + arrowW - 4;
          const ay = zeroY;
          U.drawArrow(ctx, ax1, ay, ax2, ay, pal.amber, 2.2, 8);
          ctx.font = U.FONT_MONO_BOLD;
          ctx.fillStyle = pal.amber;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(nextGate, (ax1 + ax2) * 0.5, ay - 6);
        }
      }

      // Concise bottom takeaway
      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(preset.note, w * 0.5, h - 8);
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
   * LAB 7: 'quantum-entangle-lab' (Slide 40)
   * Exponential classical RAM growth curve + correlated Bell-pair measurement
   * ========================================================================= */
  U.registerLab('quantum-entangle-lab', function (mountEl, api) {
    const state = {
      numQubits: 30,
      bellOutcome: '00',
      bellFlips: 0
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'states', label: 'States 2^n', value: '--' },
        { id: 'ram', label: 'Classical RAM', value: '--' },
        { id: 'bell', label: 'Bell Pair', value: '00 (match)' }
      ],
      sliders: [
        {
          id: 'qubits',
          label: 'Qubits n',
          min: 2,
          max: 50,
          step: 2,
          value: state.numQubits,
          format: function (v) { return Math.round(v) + ' qubits'; }
        }
      ],
      caption: 'Every added qubit doubles the classical RAM needed to store the state, and entangled pairs always match.'
    });

    const bellBtn = document.createElement('button');
    bellBtn.type = 'button';
    bellBtn.className = 'lab-btn';
    bellBtn.textContent = 'Measure Bell Pair';
    bellBtn.addEventListener('click', function () {
      state.bellFlips += 1;
      state.bellOutcome = Math.random() < 0.5 ? '00' : '11';
      draw();
    });
    dom.toolbar.appendChild(bellBtn);

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 275);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const res = M.evaluateQuantumStateSpace(state.numQubits);
      dom.readouts.states.val.textContent = res.formattedStates;
      dom.readouts.ram.val.textContent = res.formattedMemory;
      dom.readouts.bell.val.textContent = '|' + state.bellOutcome + '> match';

      const plot = {
        x: 74,
        y: 44,
        w: Math.max(120, w - 98),
        h: Math.max(115, h - 98)
      };

      const minN = 2;
      const maxN = 50;
      const minLogB = 1;  // ~10 B
      const maxLogB = 17; // ~100 PB

      function xOf(n) {
        return plot.x + U.clamp((n - minN) / (maxN - minN), 0, 1) * plot.w;
      }
      function yOf(logB) {
        return plot.y + plot.h - U.clamp((logB - minLogB) / (maxLogB - minLogB), 0, 1) * plot.h;
      }

      const xTicks = [10, 20, 30, 40, 50];
      const xFracs = xTicks.map(function (n) { return (n - minN) / (maxN - minN); });
      const yMarks = [
        { lbl: '1 KB', logB: 3 },
        { lbl: '1 MB', logB: 6 },
        { lbl: '1 GB', logB: 9 },
        { lbl: '1 TB', logB: 12 },
        { lbl: '1 PB', logB: 15 }
      ];
      const yFracs = yMarks.map(function (m) { return 1 - (m.logB - minLogB) / (maxLogB - minLogB); });

      U.drawGrid(ctx, plot, { pal: pal, xFracs: xFracs, yFracs: yFracs, showAxes: true });

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Classical Memory to Simulate n Qubits', 14, 12);

      // Exponential RAM line on log-Y scale
      ctx.save();
      ctx.strokeStyle = pal.violet;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let n = minN; n <= maxN; n += 2) {
        const st = M.evaluateQuantumStateSpace(n);
        const px = xOf(n);
        const py = yOf(st.log10Bytes);
        if (n === minN) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Reference milestone dots (n=30 Laptop, n=40 Server, n=50 Supercomputer)
      [
        { n: 30, tag: '16 GB' },
        { n: 40, tag: '16 TB' },
        { n: 50, tag: '16 PB' }
      ].forEach(function (ms) {
        const st = M.evaluateQuantumStateSpace(ms.n);
        const mx = xOf(ms.n);
        const my = yOf(st.log10Bytes);
        ctx.save();
        ctx.fillStyle = pal.textMuted;
        ctx.beginPath();
        ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Selected n marker
      const curX = xOf(state.numQubits);
      const curY = yOf(res.log10Bytes);
      U.drawDashed(ctx, curX, plot.y, curX, plot.y + plot.h, pal.amber, [4, 3], 1.5);
      ctx.save();
      ctx.fillStyle = pal.violet;
      ctx.strokeStyle = pal.surface;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(curX, curY, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      U.drawLabelPill(ctx, 'n=' + state.numQubits + ' -> ' + res.formattedMemory, curX, curY > plot.y + 42 ? curY - 22 : curY + 22, pal, {
        font: U.FONT_MONO_BOLD,
        border: pal.violet,
        color: pal.text,
        bg: pal.surface,
        clampTo: plot
      });

      // Integrated compact Bell-pair badge in the open upper-left space above the diagonal
      const bellCol = state.bellOutcome === '00' ? pal.teal : pal.violet;
      const bellLabel = 'Bell Pair: ' + state.bellOutcome[0] + ' <-> ' + state.bellOutcome[1];
      U.drawLabelPill(ctx, bellLabel, plot.x + 10, plot.y + 18, pal, {
        align: 'left',
        font: U.FONT_MONO_BOLD,
        border: bellCol,
        color: bellCol,
        bg: pal.surface,
        clampTo: plot
      });

      // Axis labels
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      xTicks.forEach(function (n, idx) {
        ctx.textAlign = idx === xTicks.length - 1 ? 'right' : 'center';
        ctx.fillText(String(n), xOf(n), plot.y + plot.h + 8);
      });

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      yMarks.forEach(function (m) {
        ctx.fillText(m.lbl, plot.x - 10, yOf(m.logB));
      });

      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Number of Qubits n', plot.x + plot.w, h - 4);
    }

    dom.sliders.qubits.input.addEventListener('input', function () {
      state.numQubits = Math.round(parseFloat(dom.sliders.qubits.input.value));
      dom.sliders.qubits.valEl.textContent = state.numQubits + ' qubits';
      draw();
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
   * LAB 8: 'quantum-noise-lab' (Slide 41)
   * Survival fidelity curve F(D) with signal zone vs random noise floor
   * ========================================================================= */
  U.registerLab('quantum-noise-lab', function (mountEl, api) {
    const state = {
      gateErrorPct: 0.30,
      circuitDepth: 100
    };

    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'fid', label: 'Signal Fidelity', value: '--' },
        { id: 'thresh', label: 'QEC Threshold', value: '--' },
        { id: 'phys', label: 'Phys / Logical', value: '--' }
      ],
      sliders: [
        {
          id: 'err',
          label: 'Gate Error %',
          min: 0.05,
          max: 2.0,
          step: 0.05,
          value: state.gateErrorPct,
          format: function (v) { return U.fmt(v, 2) + '%'; }
        },
        {
          id: 'depth',
          label: 'Circuit Depth D',
          min: 10,
          max: 400,
          step: 10,
          value: state.circuitDepth,
          format: function (v) { return Math.round(v) + ' gates'; }
        }
      ],
      caption: 'Small gate errors multiply every step, and cutting error below 1% unlocks quantum error correction.'
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 275);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const res = M.evaluateQuantumNoise({
        gateErrorPct: state.gateErrorPct,
        circuitDepth: state.circuitDepth,
        t2Steps: 600
      });

      dom.readouts.fid.val.textContent = U.fmt(res.fidelityPct, 1) + '%';
      dom.readouts.thresh.val.textContent = res.belowThreshold ? 'Below 1% (OK)' : 'Above 1% Wall';
      dom.readouts.phys.val.textContent = res.physicalPerLogical ? '~' + res.physicalPerLogical : 'Unstable';

      const wrapLegend = w < 460;
      const plot = {
        x: 68,
        y: wrapLegend ? 56 : 44,
        w: Math.max(110, w - 92),
        h: Math.max(110, h - (wrapLegend ? 110 : 98))
      };

      const maxD = 400;
      function xOf(d) {
        return plot.x + U.clamp(d / maxD, 0, 1) * plot.w;
      }
      function yOf(f) {
        return plot.y + plot.h - U.clamp(f, 0, 1) * plot.h;
      }

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Signal Survival vs. Depth', 14, 12);

      drawLegendRow(
        ctx,
        [
          { label: 'Signal >50%', color: pal.teal },
          { label: 'Noise <20%', color: pal.cardinal }
        ],
        w - 14,
        wrapLegend ? 38 : 21,
        pal
      );

      // Soft signal (>50%) and noise (<20%) zones
      const y50 = yOf(0.5);
      const y20 = yOf(0.2);
      U.drawRect(ctx, plot.x, plot.y, plot.w, y50 - plot.y, { fill: U.withAlpha(pal.teal, 0.09), r: 0 });
      U.drawRect(ctx, plot.x, y20, plot.w, plot.y + plot.h - y20, { fill: U.withAlpha(pal.cardinal, 0.10), r: 0 });

      U.drawGrid(ctx, plot, { pal: pal, cols: 4, rows: 4, showAxes: true });
      U.drawDashed(ctx, plot.x, y50, plot.x + plot.w, y50, U.withAlpha(pal.teal, 0.6), [5, 4], 1.3);
      U.drawDashed(ctx, plot.x, y20, plot.x + plot.w, y20, U.withAlpha(pal.cardinal, 0.6), [5, 4], 1.3);

      // Survival fidelity curve
      ctx.save();
      ctx.strokeStyle = pal.violet;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < res.curve.length; i++) {
        const pt = res.curve[i];
        const px = xOf(pt.depth);
        const py = yOf(pt.fidelity);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Current depth marker
      const cx = xOf(state.circuitDepth);
      const cy = yOf(res.fidelity);
      const col = res.fidelity >= 0.5 ? pal.teal : (res.fidelity >= 0.2 ? pal.amber : pal.cardinal);
      U.drawDashed(ctx, cx, plot.y, cx, plot.y + plot.h, col, [4, 3], 1.6);

      ctx.save();
      ctx.fillStyle = col;
      ctx.strokeStyle = pal.surface;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const statusLbl = 'D=' + state.circuitDepth + ' -> ' + U.fmt(res.fidelityPct, 0) + '%';
      U.drawLabelPill(ctx, statusLbl, cx, cy > plot.y + 42 ? cy - 22 : cy + 22, pal, {
        font: U.FONT_MONO_BOLD,
        border: col,
        color: pal.text,
        bg: pal.surface,
        clampTo: plot
      });

      // Axis ticks
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      [0, 100, 200, 300, 400].forEach(function (d, idx) {
        ctx.textAlign = idx === 0 ? 'left' : (idx === 4 ? 'right' : 'center');
        ctx.fillText(String(d), xOf(d), plot.y + plot.h + 8);
      });

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      [0, 25, 50, 75, 100].forEach(function (pct) {
        ctx.fillText(pct + '%', plot.x - 10, yOf(pct / 100));
      });

      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Circuit Depth D (gates)', plot.x + plot.w, h - 4);
    }

    dom.sliders.err.input.addEventListener('input', function () {
      state.gateErrorPct = parseFloat(dom.sliders.err.input.value);
      dom.sliders.err.valEl.textContent = U.fmt(state.gateErrorPct, 2) + '%';
      draw();
    });
    dom.sliders.depth.input.addEventListener('input', function () {
      state.circuitDepth = Math.round(parseFloat(dom.sliders.depth.input.value));
      dom.sliders.depth.valEl.textContent = state.circuitDepth + ' gates';
      draw();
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
   * LAB 9: 'quantum-speedup-lab' (Slide 42)
   * Honest log-scale step comparison: where Quantum wins vs where GPU/TPU wins
   * ========================================================================= */
  U.registerLab('quantum-speedup-lab', function (mountEl, api) {
    const state = {
      problemId: 'molecule',
      logN: 36
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'classical', label: 'Classical Steps', value: '--' },
        { id: 'quantum', label: 'Quantum Steps', value: '--' },
        { id: 'winner', label: 'Winner', value: '--' }
      ],
      sliders: [
        {
          id: 'size',
          label: 'Problem Size',
          min: 10,
          max: 50,
          step: 2,
          value: state.logN,
          format: function (v) { return 'Scale ' + Math.round(v); }
        }
      ],
      caption: 'Quantum hardware wins on quantum chemistry, while GPUs and TPUs win overwhelmingly on dense AI.'
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'molecule', label: 'Molecule Simulation' },
        { id: 'search', label: 'Unsorted Search' },
        { id: 'dense_ai', label: 'Dense AI Math' }
      ],
      state.problemId,
      function (id) {
        state.problemId = id;
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 275);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const res = M.evaluateQuantumSpeedup({
        problemId: state.problemId,
        logN: state.logN
      });

      const clStr = fmtPower10(res.classicalLog10);
      const qStr = fmtPower10(res.quantumLog10);

      dom.readouts.classical.val.textContent = clStr;
      dom.readouts.quantum.val.textContent = qStr;
      dom.readouts.winner.val.textContent = res.winner;

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const fullHdr = res.title + ' (' + res.sizeLabel + ')';
      const hdrText = ctx.measureText(fullHdr).width <= w - 28 ? fullHdr : res.title;
      ctx.fillText(hdrText, 14, 12);

      const leftW = 112;
      const rightW = 136;
      const plot = {
        x: leftW,
        y: 46,
        w: Math.max(96, w - leftW - rightW),
        h: Math.max(96, h - 114)
      };

      const maxLog = Math.max(12, Math.ceil(Math.max(res.classicalLog10, res.quantumLog10) / 4) * 4);
      function xOf(logVal) {
        return plot.x + U.clamp(logVal / maxLog, 0.03, 1) * plot.w;
      }

      U.drawGrid(ctx, plot, { pal: pal, cols: 4, rows: 0, showAxes: true });

      const quantumBetter = res.quantumLog10 < res.classicalLog10;
      const shortSubCl = state.problemId === 'molecule' ? 'O(2^n)' : (state.problemId === 'search' ? 'O(N)' : 'GPU / TPU');
      const shortSubQ = state.problemId === 'molecule' ? 'O(n^3)' : (state.problemId === 'search' ? 'O(sqrt N)' : 'I/O + Shots');
      const bars = [
        {
          label: 'Classical',
          sub: shortSubCl,
          logVal: res.classicalLog10,
          str: clStr,
          color: !quantumBetter ? pal.teal : pal.slate,
          isWinner: !quantumBetter
        },
        {
          label: 'Quantum',
          sub: shortSubQ,
          logVal: res.quantumLog10,
          str: qStr,
          color: quantumBetter ? pal.violet : pal.cardinal,
          isWinner: quantumBetter
        }
      ];

      const rowH = plot.h / 2;
      const barH = U.clamp(rowH * 0.48, 22, 36);

      for (let i = 0; i < bars.length; i++) {
        const b = bars[i];
        const midY = plot.y + (i + 0.5) * rowH;
        const by = midY - barH * 0.5;

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(b.label, plot.x - 12, midY);

        ctx.font = U.FONT_SANS;
        ctx.fillStyle = pal.textMuted;
        ctx.textBaseline = 'top';
        ctx.fillText(b.sub, plot.x - 12, midY + 2);

        const bw = Math.max(6, xOf(b.logVal) - plot.x);
        U.drawRect(ctx, plot.x, by, bw, barH, {
          fill: b.color,
          stroke: b.isWinner ? pal.text : null,
          lineWidth: b.isWinner ? 1.2 : 0,
          r: 2
        });

        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = b.isWinner ? b.color : pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.str, plot.x + bw + 8, midY + 0.5);
      }

      // Log-scale axis ticks
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      for (let k = 0; k <= 4; k++) {
        const lv = Math.round((maxLog * k) / 4);
        ctx.textAlign = k === 0 ? 'left' : k === 4 ? 'right' : 'center';
        ctx.fillText('10^' + lv, plot.x + (plot.w * k) / 4, plot.y + plot.h + 8);
      }

      // Honest verdict badge at bottom
      const gapOrders = Math.abs(res.speedupLog10);
      const verdictText = quantumBetter
        ? 'Lower is faster: Quantum saves ~10^' + U.fmt(gapOrders, 1) + 'x steps'
        : 'Lower is faster: GPU / TPU wins by ~10^' + U.fmt(gapOrders, 1) + 'x (I/O wall)';
      U.drawLabelPill(ctx, verdictText, w * 0.5, h - 18, pal, {
        font: U.FONT_SANS_BOLD,
        border: quantumBetter ? pal.violet : pal.teal,
        color: pal.text,
        bg: pal.surface,
        clampTo: { x: 8, y: h - 36, w: w - 16, h: 32 }
      });
    }

    dom.sliders.size.input.addEventListener('input', function () {
      state.logN = Math.round(parseFloat(dom.sliders.size.input.value));
      dom.sliders.size.valEl.textContent = 'Scale ' + state.logN;
      draw();
    });

    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });
})();
