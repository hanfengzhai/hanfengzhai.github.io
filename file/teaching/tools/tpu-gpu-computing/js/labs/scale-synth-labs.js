(function () {
  'use strict';

  const TPUGPU = (window.TPUGPU = window.TPUGPU || {});
  const M = TPUGPU.models || window.HwModels;
  const U = TPUGPU.utils;

  if (!M || !U) {
    console.warn('scale-synth-labs.js requires TPUGPU.models and TPUGPU.utils.');
    return;
  }

  const FALLBACK_PAL = {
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
    violet: '#9B7AD6',
    violetSoft: 'rgba(155, 122, 214, 0.16)',
    slate: '#8FA3B0',
    slateSoft: 'rgba(143, 163, 176, 0.16)',
    border: 'rgba(236, 232, 224, 0.16)',
    white: '#F5F2EB'
  };

  function getPal(api) {
    const p = api && typeof api.getPalette === 'function' ? api.getPalette() : null;
    return p ? Object.assign({}, FALLBACK_PAL, p) : FALLBACK_PAL;
  }

  function getPointer(canvas, ev) {
    const r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  function drawHatchedRect(ctx, x, y, w, h, color, step) {
    if (w <= 1 || h <= 1) return;
    const sp = step || 9;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    for (let d = -h; d < w + h; d += sp) {
      ctx.beginPath();
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d - h, y + h);
      ctx.stroke();
    }
    ctx.restore();
  }

  function wrapLines(ctx, text, maxW) {
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = words[i];
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function fitText(ctx, text, maxW) {
    const str = String(text || '');
    if (maxW <= 12) return '';
    if (ctx.measureText(str).width <= maxW) return str;
    const ell = '...';
    let lo = 0;
    let hi = str.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) * 0.5);
      if (ctx.measureText(str.slice(0, mid) + ell).width <= maxW) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    return str.slice(0, Math.max(1, lo)) + ell;
  }

  function measureLegendWidth(ctx, items) {
    if (!items || !items.length) return 0;
    ctx.save();
    ctx.font = U.FONT_SANS;
    const gap = 14;
    const sw = 12;
    let totalW = 0;
    for (let i = 0; i < items.length; i++) {
      totalW += sw + 6 + ctx.measureText(items[i].label).width;
    }
    totalW += gap * Math.max(0, items.length - 1);
    ctx.restore();
    return totalW;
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

    let cx = Math.max(14, xRight - totalW);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.hatched) {
        U.drawRect(ctx, cx, y - 6, sw, 12, { fill: pal.surface2, stroke: pal.border, r: 1 });
        drawHatchedRect(ctx, cx, y - 6, sw, 12, it.color, 5);
      } else {
        U.drawRect(ctx, cx, y - 6, sw, 12, { fill: it.color, stroke: it.stroke || null, r: 1 });
      }
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText(it.label, cx + sw + 6, y + 0.5);
      cx += widths[i].w + gap;
    }
    ctx.restore();
  }

  function drawHeaderBar(ctx, title, legendItems, w, pal) {
    const padX = 14;
    ctx.save();
    ctx.font = U.FONT_SANS_BOLD;
    const titleW = ctx.measureText(title).width;
    ctx.restore();

    const legendW = measureLegendWidth(ctx, legendItems);
    const sameRow = !legendItems || !legendItems.length || (padX + titleW + 18 + legendW + padX <= w);

    ctx.save();
    ctx.font = U.FONT_SANS_BOLD;
    ctx.fillStyle = pal.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const maxTitleW = sameRow && legendW > 0 ? Math.max(80, w - padX * 2 - legendW - 18) : Math.max(80, w - padX * 2);
    ctx.fillText(fitText(ctx, title, maxTitleW), padX, sameRow ? 12 : 10);
    ctx.restore();

    if (legendItems && legendItems.length) {
      if (sameRow) {
        drawLegendRow(ctx, legendItems, w - padX, 21, pal);
        return 44;
      }
      drawLegendRow(ctx, legendItems, w - padX, 40, pal);
      return 56;
    }
    return 40;
  }

  function fmtBytesMB(mb) {
    if (mb < 1) return Math.round(mb * 1024) + ' KB';
    if (mb < 10) return U.fmt(mb, 1) + ' MB';
    return Math.round(mb) + ' MB';
  }

  /* =========================================================================
   * LAB 24: 'topology-graph-lab' (Slide 25)
   * Spacious clickable interconnect graph with live BFS shortest path
   * ========================================================================= */
  U.registerLab('topology-graph-lab', function (mountEl, api) {
    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: 'pointer',
      readouts: [
        { id: 'hops', label: 'Path Hops', value: '--' },
        { id: 'diam', label: 'Max Hops', value: '--' },
        { id: 'deg', label: 'Links / Chip', value: '--' }
      ],
      caption: 'Click any chip to move Start or End and trace the shortest path across the chip highway.'
    });

    const state = {
      topoId: 'torus2d',
      srcNode: 0,
      dstNode: 10,
      moveDstNext: true,
      screenNodes: []
    };

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'ring', label: 'Ring' },
        { id: 'torus2d', label: '2D Grid' },
        { id: 'torus3d', label: '3D Grid' },
        { id: 'fattree', label: 'Switch Tree' }
      ],
      state.topoId,
      function (id) {
        state.topoId = id;
        state.srcNode = 0;
        state.dstNode = id === 'ring' ? 7 : 10;
        state.moveDstNext = true;
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 305);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const res = M.evaluateTopology({
        topoId: state.topoId,
        numChips: 16,
        srcNode: state.srcNode,
        dstNode: state.dstNode
      });
      state.srcNode = res.srcNode;
      state.dstNode = res.dstNode;

      dom.readouts.hops.val.textContent = String(res.hopCount);
      dom.readouts.diam.val.textContent = String(res.diameter);
      dom.readouts.deg.val.textContent = String(res.degree);

      const headerBottom = drawHeaderBar(
        ctx,
        'Chip Highways: Switches vs. 3D Grid',
        [
          { label: 'Start', color: pal.teal },
          { label: 'End', color: pal.cardinal },
          { label: 'Path', color: pal.cardinal }
        ],
        w,
        pal
      );

      const pad = { top: headerBottom + 8, bottom: 24, left: 32, right: 32 };
      const plotW = Math.max(80, w - pad.left - pad.right);
      const plotH = Math.max(80, h - pad.top - pad.bottom);

      const coords = res.nodes.map(function (nd) {
        return {
          node: nd,
          x: pad.left + nd.x * plotW,
          y: pad.top + nd.y * plotH
        };
      });
      state.screenNodes = coords;

      const pathEdgeSet = new Set();
      for (let i = 0; i < res.pathEdges.length; i++) {
        const pe = res.pathEdges[i];
        pathEdgeSet.add(Math.min(pe.u, pe.v) + ':' + Math.max(pe.u, pe.v));
      }
      const pathNodeSet = new Set(res.shortestPath);

      const cxMid = pad.left + plotW * 0.5;
      const cyMid = pad.top + plotH * 0.5;

      function drawLink(uIdx, vIdx, isWrap, isPath) {
        const a = coords[uIdx];
        const b = coords[vIdx];
        if (!a || !b) return;
        ctx.save();
        ctx.strokeStyle = isPath ? pal.cardinal : U.withAlpha(pal.axis, isWrap ? 0.25 : 0.42);
        ctx.lineWidth = isPath ? 3.2 : 1.3;
        if (isWrap && !isPath) ctx.setLineDash([4, 4]);
        ctx.beginPath();
        if (isWrap) {
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          const dx = mx - cxMid;
          const dy = my - cyMid;
          const dLen = Math.hypot(dx, dy) || 1;
          const bow = Math.min(plotW, plotH) * 0.14;
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(mx + (dx / dLen) * bow, my + (dy / dLen) * bow, b.x, b.y);
        } else {
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Background edges first
      for (let i = 0; i < res.edges.length; i++) {
        const e = res.edges[i];
        const key = Math.min(e.u, e.v) + ':' + Math.max(e.u, e.v);
        if (!pathEdgeSet.has(key)) drawLink(e.u, e.v, e.isWrap, false);
      }
      // Highlighted shortest-path edges on top
      for (let i = 0; i < res.edges.length; i++) {
        const e = res.edges[i];
        const key = Math.min(e.u, e.v) + ':' + Math.max(e.u, e.v);
        if (pathEdgeSet.has(key)) drawLink(e.u, e.v, e.isWrap, true);
      }

      // Draw nodes
      const chipSize = U.clamp(Math.min(plotW, plotH) * 0.105, 22, 32);
      for (let i = 0; i < coords.length; i++) {
        const item = coords[i];
        const nd = item.node;
        const isSrc = nd.id === res.srcNode;
        const isDst = nd.id === res.dstNode;
        const onPath = pathNodeSet.has(nd.id);

        if (nd.isSwitch) {
          const sw = 30;
          const sh = 20;
          U.drawRect(ctx, item.x - sw * 0.5, item.y - sh * 0.5, sw, sh, {
            fill: onPath ? U.mixColors(pal.surface, pal.cardinal, 0.16) : pal.surface2,
            stroke: onPath ? pal.cardinal : pal.axis,
            lineWidth: onPath ? 2 : 1.2,
            r: 2
          });
          ctx.font = U.FONT_MONO;
          ctx.fillStyle = onPath ? pal.text : pal.textMuted;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(nd.label, item.x, item.y + 0.5);
        } else {
          const fill = isSrc
            ? pal.teal
            : isDst
              ? pal.cardinal
              : onPath
                ? U.mixColors(pal.surface, pal.cardinal, 0.14)
                : pal.surface;
          const stroke = isSrc
            ? pal.teal
            : isDst || onPath
              ? pal.cardinal
              : pal.border;
          U.drawRect(ctx, item.x - chipSize * 0.5, item.y - chipSize * 0.5, chipSize, chipSize, {
            fill: fill,
            stroke: stroke,
            lineWidth: isSrc || isDst || onPath ? 2 : 1.2,
            r: 2
          });
          ctx.font = U.FONT_MONO;
          ctx.fillStyle = isSrc || isDst ? '#FFFFFF' : pal.text;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(nd.id), item.x, item.y + 0.5);
        }
      }
    }

    function onClick(ev) {
      const pt = getPointer(dom.canvas, ev);
      let bestId = -1;
      let bestDist = 28;
      for (let i = 0; i < state.screenNodes.length; i++) {
        const item = state.screenNodes[i];
        if (item.node.isSwitch) continue;
        const d = Math.hypot(pt.x - item.x, pt.y - item.y);
        if (d < bestDist) {
          bestDist = d;
          bestId = item.node.id;
        }
      }
      if (bestId < 0) return;
      if (state.moveDstNext) {
        if (bestId !== state.srcNode) {
          state.dstNode = bestId;
          state.moveDstNext = false;
        }
      } else {
        if (bestId !== state.dstNode) {
          state.srcNode = bestId;
          state.moveDstNext = true;
        }
      }
      draw();
    }

    dom.canvas.addEventListener('click', onClick);
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: draw,
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 25: 'topology-scale-lab' (Slide 26)
   * Clean paired scaling comparison: Diameter & Normalized Bisection BW
   * ========================================================================= */
  U.registerLab('topology-scale-lab', function (mountEl, api) {
    const CHIP_STEPS = [8, 16, 27, 64];
    const TOPOS = [
      { id: 'ring', label: 'Ring' },
      { id: 'torus2d', label: '2D Grid' },
      { id: 'torus3d', label: '3D Grid' },
      { id: 'fattree', label: 'Switch Tree' }
    ];

    const state = { stepIdx: 2 };

    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'diam3d', label: '3D Grid Hops', value: '--' },
        { id: 'diamFt', label: 'Switch Hops', value: '--' },
        { id: 'bis3d', label: '3D Grid BW', value: '--' }
      ],
      sliders: [
        {
          id: 'chips',
          label: 'Total chips',
          min: 0,
          max: 3,
          step: 1,
          value: state.stepIdx,
          format: function (v) { return CHIP_STEPS[Math.round(v)] + ' chips'; }
        }
      ],
      caption: '3D chip grids keep hop counts small while sustaining high cross-cut bandwidth without giant switches.'
    });

    function evalForCount(topoId, P) {
      // Evaluate exact scaling metrics even beyond visual graph caps (e.g., P=64)
      if (topoId === 'ring') {
        const diam = Math.floor(P / 2);
        const normBis = U.clamp(2 / Math.max(1, P / 2), 0, 1);
        return { diameter: diam, normalizedBisection: normBis };
      }
      if (topoId === 'fattree') {
        return { diameter: 4, normalizedBisection: 1.0 };
      }
      const res = M.evaluateTopology({ topoId: topoId, numChips: P });
      return { diameter: res.diameter, normalizedBisection: res.normalizedBisection };
    }

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 305);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const P = CHIP_STEPS[state.stepIdx];
      const rows = TOPOS.map(function (t) {
        const m = evalForCount(t.id, P);
        return { id: t.id, label: t.label, diameter: m.diameter, bisPct: m.normalizedBisection * 100 };
      });

      const r3d = rows[2];
      const rFt = rows[3];
      dom.readouts.diam3d.val.textContent = r3d.diameter + ' hops';
      dom.readouts.diamFt.val.textContent = rFt.diameter + ' hops';
      dom.readouts.bis3d.val.textContent = Math.round(r3d.bisPct) + '%';

      const maxDiam = Math.max(4, rows[0].diameter);

      const headerBottom = drawHeaderBar(
        ctx,
        'Network Hops vs. Total Bandwidth',
        [
          { label: 'Max Hops', color: pal.cardinal },
          { label: 'Cross-Cut BW', color: pal.teal }
        ],
        w,
        pal
      );

      const leftLabelW = 104;
      const rightValW = 84;
      const plot = {
        x: leftLabelW,
        y: headerBottom + 6,
        w: Math.max(90, w - leftLabelW - rightValW),
        h: Math.max(120, h - headerBottom - 24)
      };

      U.drawGrid(ctx, plot, { pal: pal, cols: 4, rows: 0, showAxes: true });

      const rowH = plot.h / rows.length;
      const barH = U.clamp(rowH * 0.27, 12, 18);
      const barGap = 6;

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const midY = plot.y + (i + 0.5) * rowH;
        const y1 = midY - barH - barGap * 0.5;
        const y2 = midY + barGap * 0.5;

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(row.label, plot.x - 12, midY);

        // Diameter bar (normalized against Ring max diameter)
        const dFrac = U.clamp(row.diameter / maxDiam, 0.03, 1);
        const dW = dFrac * plot.w;
        U.drawRect(ctx, plot.x, y1, dW, barH, { fill: pal.cardinal, r: 1 });
        ctx.font = U.FONT_MONO;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(row.diameter + ' h', plot.x + dW + 8, y1 + barH * 0.5 + 0.5);

        // Bisection BW bar (0..100%)
        const bFrac = U.clamp(row.bisPct / 100, 0.03, 1);
        const bW = bFrac * plot.w;
        U.drawRect(ctx, plot.x, y2, bW, barH, { fill: pal.teal, r: 1 });
        ctx.fillStyle = pal.textMuted;
        ctx.fillText(Math.round(row.bisPct) + '%', plot.x + bW + 8, y2 + barH * 0.5 + 0.5);
      }
    }

    dom.sliders.chips.input.addEventListener('input', function () {
      state.stepIdx = Math.round(parseFloat(dom.sliders.chips.input.value));
      dom.sliders.chips.valEl.textContent = CHIP_STEPS[state.stepIdx] + ' chips';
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
   * LAB 26: 'collective-flow-lab' (Slide 27)
   * Spacious animated 8-chip ring packet flow visualizer
   * ========================================================================= */
  U.registerLab('collective-flow-lab', function (mountEl, api) {
    const OPS = {
      allreduce: {
        label: 'AllReduce',
        dataMoved: '2x per chip',
        pattern: 'Sum & Share',
        useCase: 'AI Gradient Sync'
      },
      reducescatter: {
        label: 'ReduceScatter',
        dataMoved: '1x per chip',
        pattern: 'Sum & Split',
        useCase: 'Sharded Memory'
      },
      allgather: {
        label: 'AllGather',
        dataMoved: '1x per chip',
        pattern: 'Copy to All',
        useCase: 'Rebuild Weights'
      },
      alltoall: {
        label: 'All-to-All',
        dataMoved: '1x per chip',
        pattern: 'Full Shuffle',
        useCase: 'MoE / 3D FFT'
      }
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'data', label: 'Data Moved', value: '--' },
        { id: 'pattern', label: 'What It Does', value: '--' },
        { id: 'usecase', label: 'Used For', value: '--' }
      ],
      caption: 'Watch how 8 chips pass data slices around a ring or across chords during a group sync.'
    });

    const state = {
      opId: 'allreduce',
      phase: 0,
      visible: true
    };

    function syncReadouts() {
      const info = OPS[state.opId];
      dom.readouts.data.val.textContent = info.dataMoved;
      dom.readouts.pattern.val.textContent = info.pattern;
      dom.readouts.usecase.val.textContent = info.useCase;
    }

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'allreduce', label: 'AllReduce' },
        { id: 'reducescatter', label: 'ReduceScatter' },
        { id: 'allgather', label: 'AllGather' },
        { id: 'alltoall', label: 'All-to-All' }
      ],
      state.opId,
      function (id) {
        state.opId = id;
        state.phase = 0;
        syncReadouts();
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 310);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const headerBottom = drawHeaderBar(ctx, 'Group Sync Patterns Across Chips', [], w, pal);

      const N = 8;
      const cx = w * 0.5;
      const availH = Math.max(150, h - headerBottom - 16);
      const Rx = Math.max(88, Math.min(w * 0.38, availH * 0.56));
      const Ry = Math.max(66, Math.min(availH * 0.39, 108));
      const cy = headerBottom + availH * 0.5;

      const pts = [];
      for (let i = 0; i < N; i++) {
        const ang = (2 * Math.PI * i) / N - Math.PI * 0.5;
        pts.push({
          x: cx + Rx * Math.cos(ang),
          y: cy + Ry * Math.sin(ang),
          ang: ang
        });
      }

      const p = state.phase;
      const isSecondHalf = p >= 0.5;
      const subP = state.opId === 'allreduce' ? (p * 2) % 1 : p;

      // Subtle guide ring
      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Rx, Ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const chunkColors = [pal.teal, pal.blue, pal.amber, pal.cardinal];

      if (state.opId === 'alltoall') {
        const step = 1 + (Math.floor(p * 3) % 3);
        const tLocal = (p * 3) % 1;
        for (let i = 0; i < N; i++) {
          const j = (i + step + 1) % N;
          const a = pts[i];
          const b = pts[j];
          ctx.save();
          ctx.strokeStyle = U.withAlpha(pal.blue, 0.25);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.restore();

          const px = U.lerp(a.x, b.x, tLocal);
          const py = U.lerp(a.y, b.y, tLocal);
          U.drawRect(ctx, px - 5, py - 5, 10, 10, {
            fill: chunkColors[i % 4],
            stroke: pal.bg,
            lineWidth: 1,
            r: 1
          });
        }
      } else {
        const pktColor = state.opId === 'reducescatter'
          ? pal.amber
          : state.opId === 'allgather'
            ? pal.teal
            : isSecondHalf ? pal.teal : pal.amber;

        // Ring edges + moving packets along ellipse circumference
        for (let i = 0; i < N; i++) {
          const a = pts[i];
          const tEdge = (subP * 2) % 1;

          // Subtle directional arc stroke
          ctx.save();
          ctx.strokeStyle = U.withAlpha(pktColor, 0.48);
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, Rx, Ry, 0, a.ang + 0.14, a.ang + (2 * Math.PI) / N - 0.14);
          ctx.stroke();
          ctx.restore();

          const pktAng = a.ang + ((2 * Math.PI) / N) * tEdge;
          const px = cx + Rx * Math.cos(pktAng);
          const py = cy + Ry * Math.sin(pktAng);
          U.drawRect(ctx, px - 6, py - 6, 12, 12, {
            fill: pktColor,
            stroke: pal.bg,
            lineWidth: 1.2,
            r: 2
          });
        }
      }

      // Draw 8 chip nodes with tiny 4-chunk ownership strip
      const boxW = 46;
      const boxH = 34;
      for (let i = 0; i < N; i++) {
        const pt = pts[i];
        U.drawRect(ctx, pt.x - boxW * 0.5, pt.y - boxH * 0.5, boxW, boxH, {
          fill: pal.surface,
          stroke: pal.axis,
          lineWidth: 1.4,
          r: 2
        });
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('C' + i, pt.x, pt.y - 4);

        // 4 compact shard indicators along bottom of chip box
        const segW = 8;
        const segGap = 2;
        const startX = pt.x - (4 * segW + 3 * segGap) * 0.5;
        const segY = pt.y + 8;
        for (let s = 0; s < 4; s++) {
          let col = pal.surface2;
          if (state.opId === 'allreduce') {
            col = isSecondHalf ? pal.teal : (s === i % 4 ? pal.amber : U.withAlpha(pal.amber, 0.28));
          } else if (state.opId === 'reducescatter') {
            col = s === i % 4 ? pal.amber : U.withAlpha(pal.border, 0.5);
          } else if (state.opId === 'allgather') {
            const filled = Math.floor(subP * 4) + 1;
            col = s < filled ? pal.teal : U.withAlpha(pal.border, 0.5);
          } else {
            col = chunkColors[(i + s) % 4];
          }
          U.drawRect(ctx, startX + s * (segW + segGap), segY, segW, 5, { fill: col, r: 1 });
        }
      }

      // Center stage label pill (compact so it never overlaps chip nodes)
      const centerMsg = state.opId === 'allreduce'
        ? (isSecondHalf ? '2: Copy to All' : '1: Sum & Split')
        : state.opId === 'reducescatter'
          ? 'Sum & Split'
          : state.opId === 'allgather'
            ? 'Copy to All'
            : 'Swap Slices';

      const pillAccent = state.opId === 'reducescatter' || (state.opId === 'allreduce' && !isSecondHalf)
        ? pal.amber
        : state.opId === 'alltoall' ? pal.blue : pal.teal;

      U.drawLabelPill(ctx, centerMsg, cx, cy, pal, {
        font: U.FONT_SANS_BOLD,
        border: pillAccent,
        color: pal.text,
        bg: pal.surface,
        padX: 10,
        boxH: 26
      });
    }

    syncReadouts();
    draw();

    api.registerAnimationLoop(function (dt) {
      if (!state.visible) return;
      state.phase = (state.phase + dt * 0.24) % 1;
      draw();
    });

    return {
      onResize: draw,
      onThemeChange: draw,
      onSlideEnter: function () { state.visible = true; draw(); },
      onSlideLeave: function () { state.visible = false; }
    };
  });

  /* =========================================================================
   * LAB 27: 'collective-alpha-beta-lab' (Slide 28)
   * Spacious log-log collective time vs message size plot (Ring, Tree, 3D Torus)
   * ========================================================================= */
  U.registerLab('collective-alpha-beta-lab', function (mountEl, api) {
    const P_STEPS = [4, 8, 16, 32, 64, 128, 256];

    const state = {
      pIdx: 3,      // P = 32
      msgExp: 3     // 2^3 = 8 MB
    };

    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'ringMs', label: 'Ring Time', value: '--' },
        { id: 'treeMs', label: 'Tree Time', value: '--' },
        { id: 'winner', label: 'Faster Way', value: '--' }
      ],
      sliders: [
        {
          id: 'chips',
          label: 'Chips',
          min: 0,
          max: 6,
          step: 1,
          value: state.pIdx,
          format: function (v) { return String(P_STEPS[Math.round(v)]); }
        },
        {
          id: 'msg',
          label: 'Message size',
          min: -4,
          max: 8,
          step: 0.5,
          value: state.msgExp,
          format: function (v) { return fmtBytesMB(Math.pow(2, v)); }
        }
      ],
      caption: 'Startup delay slows small messages where Tree wins, while link speed governs large messages where Ring wins.'
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 305);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const P = P_STEPS[state.pIdx];
      const msgMB = Math.pow(2, state.msgExp);
      const alphaUs = 5;
      const bwGBps = 400;

      const curRing = M.evaluateCollective({ algoId: 'ring', opId: 'allreduce', numChips: P, msgMB: msgMB, alphaUs: alphaUs, bwGBps: bwGBps });
      const curTree = M.evaluateCollective({ algoId: 'tree', opId: 'allreduce', numChips: P, msgMB: msgMB, alphaUs: alphaUs, bwGBps: bwGBps });
      const curTorus = M.evaluateCollective({ algoId: 'torus3d', opId: 'allreduce', numChips: P, msgMB: msgMB, alphaUs: alphaUs, bwGBps: bwGBps });

      dom.readouts.ringMs.val.textContent = U.fmtSci(curRing.totalTimeMs) + ' ms';
      dom.readouts.treeMs.val.textContent = U.fmtSci(curTree.totalTimeMs) + ' ms';
      dom.readouts.winner.val.textContent = curTree.totalTimeMs < curRing.totalTimeMs ? 'Tree (Startup)' : 'Ring (Speed)';

      const headerBottom = drawHeaderBar(
        ctx,
        'Ring vs. Tree Time (ms)',
        [
          { label: 'Ring', color: pal.cardinal },
          { label: 'Tree', color: pal.teal },
          { label: '3D Grid', color: pal.blue }
        ],
        w,
        pal
      );

      const plot = {
        x: 74,
        y: headerBottom + 4,
        w: Math.max(100, w - 100),
        h: Math.max(105, h - headerBottom - 54)
      };

      const minLogX = Math.log10(0.0625);
      const maxLogX = Math.log10(256);

      const algos = [
        { id: 'ring', label: 'Ring', color: pal.cardinal, dash: null },
        { id: 'tree', label: 'Tree', color: pal.teal, dash: null },
        { id: 'torus3d', label: '3D Torus', color: pal.blue, dash: [6, 4] }
      ];

      const nPts = 56;
      const curves = algos.map(function (a) {
        const pts = [];
        for (let i = 0; i <= nPts; i++) {
          const lx = U.lerp(minLogX, maxLogX, i / nPts);
          const mb = Math.pow(10, lx);
          const ev = M.evaluateCollective({ algoId: a.id, opId: 'allreduce', numChips: P, msgMB: mb, alphaUs: alphaUs, bwGBps: bwGBps });
          pts.push({ lx: lx, ly: Math.log10(Math.max(1e-4, ev.totalTimeMs)) });
        }
        return { spec: a, pts: pts };
      });

      let minLogY = Infinity;
      let maxLogY = -Infinity;
      curves.forEach(function (c) {
        c.pts.forEach(function (pt) {
          if (pt.ly < minLogY) minLogY = pt.ly;
          if (pt.ly > maxLogY) maxLogY = pt.ly;
        });
      });
      minLogY = Math.floor(minLogY);
      maxLogY = Math.ceil(maxLogY);
      if (maxLogY <= minLogY) maxLogY = minLogY + 2;

      function xOf(mb) {
        const f = (Math.log10(mb) - minLogX) / (maxLogX - minLogX);
        return plot.x + U.clamp(f, 0, 1) * plot.w;
      }
      function yOf(ms) {
        const f = (Math.log10(Math.max(1e-4, ms)) - minLogY) / (maxLogY - minLogY);
        return plot.y + plot.h - U.clamp(f, 0, 1) * plot.h;
      }

      const xTickVals = [0.0625, 1, 16, 256];
      const xFracs = xTickVals.map(function (v) { return (Math.log10(v) - minLogX) / (maxLogX - minLogX); });
      const yTickExps = [];
      for (let e = minLogY; e <= maxLogY; e++) yTickExps.push(e);
      const yFracs = yTickExps.map(function (e) { return 1 - (e - minLogY) / (maxLogY - minLogY); });

      U.drawGrid(ctx, plot, { pal: pal, xFracs: xFracs, yFracs: yFracs, showAxes: true });

      // Crossover vertical line (drawn behind curves; pill placed cleanly after markers)
      let cxCross = null;
      if (curRing.crossoverMB && curRing.crossoverMB >= 0.0625 && curRing.crossoverMB <= 256) {
        cxCross = xOf(curRing.crossoverMB);
        U.drawDashed(ctx, cxCross, plot.y, cxCross, plot.y + plot.h, U.withAlpha(pal.textMuted, 0.55), [4, 4], 1.3);
      }

      // Draw curves
      curves.forEach(function (c) {
        ctx.save();
        ctx.strokeStyle = c.spec.color;
        ctx.lineWidth = 2.5;
        if (c.spec.dash) ctx.setLineDash(c.spec.dash);
        ctx.beginPath();
        for (let i = 0; i < c.pts.length; i++) {
          const px = plot.x + ((c.pts[i].lx - minLogX) / (maxLogX - minLogX)) * plot.w;
          const py = plot.y + plot.h - ((c.pts[i].ly - minLogY) / (maxLogY - minLogY)) * plot.h;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      });

      // Selected message size vertical marker + dots
      const mx = xOf(msgMB);
      U.drawDashed(ctx, mx, plot.y, mx, plot.y + plot.h, pal.amber, [5, 3], 1.8);
      [
        { val: curRing.totalTimeMs, color: pal.cardinal },
        { val: curTree.totalTimeMs, color: pal.teal },
        { val: curTorus.totalTimeMs, color: pal.blue }
      ].forEach(function (d) {
        const py = yOf(d.val);
        ctx.save();
        ctx.fillStyle = d.color;
        ctx.strokeStyle = pal.surface;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mx, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Crossover pill positioned cleanly away from the selected message marker
      if (cxCross !== null) {
        const placeRight = (mx <= cxCross)
          ? (cxCross < plot.x + plot.w - 138)
          : (cxCross < plot.x + 138);
        U.drawLabelPill(
          ctx,
          'Switch @ ' + fmtBytesMB(curRing.crossoverMB),
          placeRight ? cxCross + 8 : cxCross - 8,
          plot.y + 18,
          pal,
          {
            align: placeRight ? 'left' : 'right',
            font: U.FONT_MONO,
            border: pal.border,
            color: pal.text,
            bg: pal.surface,
            clampTo: plot
          }
        );
      }

      // Axis ticks
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      xTickVals.forEach(function (v, idx) {
        ctx.textAlign = idx === 0 ? 'left' : (idx === xTickVals.length - 1 ? 'right' : 'center');
        const tx = idx === 0 ? plot.x + 6 : xOf(v);
        ctx.fillText(fmtBytesMB(v).replace(' ', ''), tx, plot.y + plot.h + 8);
      });

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      yTickExps.forEach(function (e) {
        const lbl = e === 0 ? '1' : e === 1 ? '10' : e === -1 ? '0.1' : '1e' + e;
        ctx.fillText(lbl, plot.x - 10, yOf(Math.pow(10, e)));
      });

      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Message Size', plot.x + plot.w, h - 4);
    }

    dom.sliders.chips.input.addEventListener('input', function () {
      state.pIdx = Math.round(parseFloat(dom.sliders.chips.input.value));
      dom.sliders.chips.valEl.textContent = String(P_STEPS[state.pIdx]);
      draw();
    });
    dom.sliders.msg.input.addEventListener('input', function () {
      state.msgExp = parseFloat(dom.sliders.msg.input.value);
      dom.sliders.msg.valEl.textContent = fmtBytesMB(Math.pow(2, state.msgExp));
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
   * LAB 28: 'zero-mem-lab' (Slide 29)
   * Spacious stacked per-chip HBM memory bar against dashed 80 GB cap
   * ========================================================================= */
  U.registerLab('zero-mem-lab', function (mountEl, api) {
    const state = {
      zeroStage: 0,
      paramsB: 70
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'mem', label: 'Memory / Chip', value: '--' },
        { id: 'opt', label: 'Optimizer Split', value: '--' },
        { id: 'status', label: '80 GB Limit', value: '--' }
      ],
      sliders: [
        {
          id: 'params',
          label: 'Model size',
          min: 7,
          max: 175,
          step: 7,
          value: state.paramsB,
          format: function (v) { return Math.round(v) + 'B params'; }
        }
      ],
      caption: 'Across 32 chips, splitting optimizer states, gradients, and weights shrinks memory so huge models fit.'
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: '0', label: 'ZeRO-0 (Copy)' },
        { id: '1', label: 'ZeRO-1 (Opt)' },
        { id: '2', label: 'ZeRO-2 (+Grad)' },
        { id: '3', label: 'ZeRO-3 (+Wts)' }
      ],
      '0',
      function (id) {
        state.zeroStage = parseInt(id, 10);
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 285);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const hbmGB = 80;
      const res = M.evaluate3DParallelism({
        paramsB: state.paramsB,
        dp: 8,
        tp: 2,
        pp: 2,
        microbatches: 16,
        zeroStage: state.zeroStage,
        hbmGB: hbmGB
      });

      dom.readouts.mem.val.textContent = U.fmt(res.totalMemoryGB, 1) + ' GB';
      dom.readouts.opt.val.textContent = state.zeroStage >= 1 ? '1 / 8 Split' : 'Full Copy';
      dom.readouts.status.val.textContent = res.oom ? 'Overflow' : 'Fits 80 GB';

      const segs = [
        { key: 'Weights', gb: res.weightsGB, color: pal.teal },
        { key: 'Gradients', gb: res.gradientsGB, color: pal.blue },
        { key: 'Optimizer', gb: res.optimizerGB, color: pal.amber },
        { key: 'Activations', gb: res.activationsGB, color: pal.cardinal }
      ];

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(fitText(ctx, 'Splitting Model Memory Across Chips', w - 28), 14, 12);

      const maxGB = res.oom ? res.totalMemoryGB : Math.max(100, hbmGB * 1.25);
      const padL = 22;
      const padR = 24;
      const barW = Math.max(120, w - padL - padR);
      const barH = 54;
      const barY = Math.max(84, h * 0.42 - barH * 0.5);

      function xOf(gb) {
        return padL + U.clamp(gb / maxGB, 0, 1) * barW;
      }

      // Subtle track background (shows 80 GB chip capacity when fitting; fills full span when overflowing)
      const trackW = res.oom ? barW : (xOf(hbmGB) - padL);
      U.drawRect(ctx, padL, barY, trackW, barH, {
        fill: pal.surface2,
        stroke: pal.border,
        lineWidth: 1,
        r: 2
      });

      // Stacked segments
      let curGB = 0;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const x0 = xOf(curGB);
        const x1 = xOf(curGB + s.gb);
        const sw = Math.max(0, x1 - x0);
        if (sw > 0.5) {
          U.drawRect(ctx, x0, barY, sw, barH, {
            fill: s.color,
            stroke: pal.surface,
            lineWidth: 1,
            r: 1
          });
          if (sw >= 58) {
            ctx.font = U.FONT_MONO_BOLD;
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(U.fmt(s.gb, 1) + 'G', x0 + sw * 0.5, barY + barH * 0.5 + 0.5);
          }
        }
        curGB += s.gb;
      }

      // 80 GB dashed cap line
      const capX = xOf(hbmGB);
      U.drawDashed(ctx, capX, barY - 22, capX, barY + barH + 18, pal.cardinal, [5, 4], 2);
      U.drawLabelPill(ctx, '80 GB Chip Limit', capX, barY - 24, pal, {
        font: U.FONT_SANS_BOLD,
        border: pal.cardinal,
        color: pal.cardinal,
        bg: pal.surface,
        clampTo: { x: 8, y: 38, w: w - 16, h: h - 46 }
      });

      // Status pill at end of bar
      const statusText = res.oom
        ? 'Overflow (+' + U.fmt(res.totalMemoryGB - hbmGB, 1) + ' GB)'
        : 'Fits (' + U.fmt(hbmGB - res.totalMemoryGB, 1) + ' GB free)';
      U.drawLabelPill(ctx, statusText, xOf(res.totalMemoryGB), barY + barH + 26, pal, {
        font: U.FONT_MONO_BOLD,
        border: res.oom ? pal.cardinal : pal.teal,
        color: res.oom ? pal.cardinal : pal.teal,
        bg: pal.surface,
        clampTo: { x: 8, y: barY + barH + 6, w: w - 16, h: 42 }
      });

      // Clean 4-item breakdown strip near bottom
      const legY = Math.min(h - 32, barY + barH + 68);
      const colW = (w - padL - padR) / 4;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const lx = padL + i * colW;
        U.drawRect(ctx, lx, legY - 7, 12, 12, { fill: s.color, r: 1 });
        ctx.font = U.FONT_SANS;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(fitText(ctx, s.key, colW - 22), lx + 18, legY);
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = pal.text;
        ctx.fillText(U.fmt(s.gb, 1) + ' GB', lx, legY + 20);
      }
    }

    dom.sliders.params.input.addEventListener('input', function () {
      state.paramsB = Math.round(parseFloat(dom.sliders.params.input.value));
      dom.sliders.params.valEl.textContent = state.paramsB + 'B params';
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
   * LAB 29: 'pipeline-gantt-lab' (Slide 30)
   * Spacious 1F1B Pipeline Schedule Gantt chart with hatched bubble gaps
   * ========================================================================= */
  U.registerLab('pipeline-gantt-lab', function (mountEl, api) {
    const state = {
      stages: 4,
      microbatches: 12
    };

    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'bubble', label: 'Idle Bubble', value: '--' },
        { id: 'eff', label: 'Chip Busy', value: '--' },
        { id: 'makespan', label: 'Total Steps', value: '--' }
      ],
      sliders: [
        {
          id: 'stages',
          label: 'Pipeline stages',
          min: 2,
          max: 6,
          step: 1,
          value: state.stages,
          format: function (v) { return String(Math.round(v)); }
        },
        {
          id: 'microbatches',
          label: 'Microbatches',
          min: 4,
          max: 24,
          step: 2,
          value: state.microbatches,
          format: function (v) { return String(Math.round(v)); }
        }
      ],
      caption: 'Feeding more microbatches fills the assembly line and shrinks idle startup and drain gaps.'
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 305);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const res = M.evaluate3DParallelism({
        paramsB: 70,
        dp: 2,
        tp: 4,
        pp: state.stages,
        microbatches: state.microbatches,
        zeroStage: 1,
        hbmGB: 80
      });

      const exactMakespan = (state.microbatches + state.stages - 1) * 3;
      dom.readouts.bubble.val.textContent = U.fmt(res.bubblePct, 1) + '%';
      dom.readouts.eff.val.textContent = U.fmt(res.pipelineEfficiency * 100, 1) + '%';
      dom.readouts.makespan.val.textContent = exactMakespan + ' t';

      const sched = res.schedule1F1B;
      const visPP = sched.stages;
      const visSpan = Math.max(1, sched.makespan);

      const headerBottom = drawHeaderBar(
        ctx,
        'Assembly-Line Training Stages (1F1B)',
        [
          { label: 'Fwd', color: pal.teal },
          { label: 'Bwd', color: pal.amber },
          { label: 'Idle', color: U.withAlpha(pal.axis, 0.45), hatched: true }
        ],
        w,
        pal
      );

      const plot = {
        x: 54,
        y: headerBottom + 4,
        w: Math.max(120, w - 74),
        h: Math.max(110, h - headerBottom - 44)
      };

      const rowPitch = plot.h / visPP;
      const rowH = Math.min(38, rowPitch * 0.72);

      for (let s = 0; s < visPP; s++) {
        const ry = plot.y + s * rowPitch + (rowPitch - rowH) * 0.5;
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText('S' + s, plot.x - 12, ry + rowH * 0.5 + 0.5);

        // Hatched bubble backdrop across the entire stage row
        U.drawRect(ctx, plot.x, ry, plot.w, rowH, {
          fill: pal.surface2,
          stroke: pal.border,
          lineWidth: 1,
          r: 1
        });
        drawHatchedRect(ctx, plot.x, ry, plot.w, rowH, U.withAlpha(pal.axis, 0.28), 8);
      }

      // Draw scheduled Fwd & Bwd events over hatched backdrop
      for (let i = 0; i < sched.events.length; i++) {
        const ev = sched.events[i];
        const ry = plot.y + ev.stage * rowPitch + (rowPitch - rowH) * 0.5;
        const bx = plot.x + (ev.start / visSpan) * plot.w;
        const bw = Math.max(2, ((ev.end - ev.start) / visSpan) * plot.w);
        const fill = ev.type === 'F' ? pal.teal : pal.amber;

        U.drawRect(ctx, bx + 0.5, ry + 0.5, Math.max(1, bw - 1), rowH - 1, {
          fill: fill,
          stroke: pal.bg,
          lineWidth: 1,
          r: 1
        });

        if (bw >= 22) {
          ctx.font = U.FONT_MONO;
          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(ev.microbatch), bx + bw * 0.5, ry + rowH * 0.5 + 0.5);
        }
      }

      // Bottom time axis
      U.drawDivider(ctx, plot.x, plot.y + plot.h + 6, plot.x + plot.w, plot.y + plot.h + 6, pal);
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText('0', plot.x, plot.y + plot.h + 12);
      ctx.textAlign = 'center';
      ctx.fillText(Math.round(visSpan * 0.5) + ' t', plot.x + plot.w * 0.5, plot.y + plot.h + 12);
      ctx.textAlign = 'right';
      const rightAxisLbl = plot.w >= 460 ? (visSpan + ' steps (F=1, B=2)') : (visSpan + ' steps');
      ctx.fillText(rightAxisLbl, plot.x + plot.w, plot.y + plot.h + 12);
    }

    dom.sliders.stages.input.addEventListener('input', function () {
      state.stages = Math.round(parseFloat(dom.sliders.stages.input.value));
      dom.sliders.stages.valEl.textContent = String(state.stages);
      draw();
    });
    dom.sliders.microbatches.input.addEventListener('input', function () {
      state.microbatches = Math.round(parseFloat(dom.sliders.microbatches.input.value));
      dom.sliders.microbatches.valEl.textContent = String(state.microbatches);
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
   * LAB 30: 'tp-comm-lab' (Slide 31)
   * Compute vs AllReduce overlap: NVLink/ICI (900 GB/s) vs Slow Link (50 GB/s)
   * ========================================================================= */
  U.registerLab('tp-comm-lab', function (mountEl, api) {
    const TP_VALS = [1, 2, 4, 8];
    const state = { tpIdx: 2 }; // TP = 4

    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'comp', label: 'Layer Math', value: '--' },
        { id: 'nv', label: 'Fast Link Sync', value: '--' },
        { id: 'slow', label: 'Slow Link Sync', value: '--' }
      ],
      sliders: [
        {
          id: 'tp',
          label: 'Chips per layer',
          min: 0,
          max: 3,
          step: 1,
          value: state.tpIdx,
          format: function (v) { return TP_VALS[Math.round(v)] + ' chips (TP=' + TP_VALS[Math.round(v)] + ')'; }
        }
      ],
      caption: 'Splitting one layer speeds up math, but slow inter-node cables turn chip sync into the main stall.'
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 300);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const tp = TP_VALS[state.tpIdx];
      const baseComputeMs = 1.60;
      const computeMs = baseComputeMs / tp;

      // 2 AllReduces per Transformer layer on 64 MB BF16 activation slice
      let nvCommMs = 0;
      let slowCommMs = 0;
      if (tp > 1) {
        const nvOne = M.evaluateCollective({
          algoId: 'ring',
          opId: 'allreduce',
          numChips: tp,
          msgMB: 64,
          alphaUs: 5,
          bwGBps: 900
        });
        const slowOne = M.evaluateCollective({
          algoId: 'ring',
          opId: 'allreduce',
          numChips: tp,
          msgMB: 64,
          alphaUs: 20,
          bwGBps: 50
        });
        nvCommMs = 2 * nvOne.totalTimeMs;
        slowCommMs = 2 * slowOne.totalTimeMs;
      }

      dom.readouts.comp.val.textContent = U.fmt(computeMs, 2) + ' ms';
      dom.readouts.nv.val.textContent = U.fmt(nvCommMs, 2) + ' ms';
      dom.readouts.slow.val.textContent = U.fmt(slowCommMs, 2) + ' ms';

      const headerBottom = drawHeaderBar(
        ctx,
        'Splitting One Layer Across Chips',
        [
          { label: 'Math', color: pal.teal },
          { label: 'Fast Link', color: pal.blue },
          { label: 'Slow Link', color: pal.cardinal }
        ],
        w,
        pal
      );

      const leftW = 148;
      const rightW = 86;
      const plot = {
        x: leftW,
        y: headerBottom + 8,
        w: Math.max(100, w - leftW - rightW),
        h: Math.max(115, h - headerBottom - 44)
      };

      const maxMs = Math.max(2.0, computeMs + slowCommMs * 1.08);
      function xOf(ms) {
        return plot.x + U.clamp(ms / maxMs, 0, 1) * plot.w;
      }

      U.drawGrid(ctx, plot, { pal: pal, cols: 4, rows: 0, showAxes: true });

      const tracks = [
        {
          label: 'Layer Math',
          sub: 'Ideal (no sync)',
          comp: computeMs,
          comm: 0,
          commColor: pal.teal,
          total: computeMs
        },
        {
          label: 'Fast Chip Link',
          sub: '900 GB/s NVLink',
          comp: computeMs,
          comm: nvCommMs,
          commColor: pal.blue,
          total: computeMs + nvCommMs
        },
        {
          label: 'Standard Net',
          sub: '50 GB/s cable',
          comp: computeMs,
          comm: slowCommMs,
          commColor: pal.cardinal,
          total: computeMs + slowCommMs
        }
      ];

      const rowH = plot.h / tracks.length;
      const barH = U.clamp(rowH * 0.44, 22, 34);

      for (let i = 0; i < tracks.length; i++) {
        const tr = tracks[i];
        const midY = plot.y + (i + 0.5) * rowH;
        const by = midY - barH * 0.5;

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(tr.label, plot.x - 12, midY);
        ctx.font = U.FONT_SANS;
        ctx.fillStyle = pal.textMuted;
        ctx.textBaseline = 'top';
        ctx.fillText(tr.sub, plot.x - 12, midY + 2);

        const cW = Math.max(2, xOf(tr.comp) - plot.x);
        U.drawRect(ctx, plot.x, by, cW, barH, { fill: pal.teal, r: 1 });

        if (tr.comm > 0) {
          const mW = Math.max(2, xOf(tr.comp + tr.comm) - xOf(tr.comp));
          U.drawRect(ctx, plot.x + cW, by, mW, barH, { fill: tr.commColor, r: 1 });
        }

        const endX = xOf(tr.total);
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = tr.comm > tr.comp ? tr.commColor : pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(U.fmt(tr.total, 2) + ' ms', endX + 8, midY + 0.5);
      }

      // Compute reference line
      const compX = xOf(computeMs);
      U.drawDashed(ctx, compX, plot.y, compX, plot.y + plot.h, U.withAlpha(pal.teal, 0.7), [4, 4], 1.4);

      // X ticks (append unit only on rightmost tick to avoid crowding on narrow widths)
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      const nTicks = plot.w < 240 ? 2 : 4;
      for (let k = 0; k <= nTicks; k++) {
        const v = (maxMs * k) / nTicks;
        ctx.textAlign = k === 0 ? 'left' : k === nTicks ? 'right' : 'center';
        const lbl = k === nTicks ? U.fmt(v, 1) + ' ms' : U.fmt(v, 1);
        ctx.fillText(lbl, plot.x + (plot.w * k) / nTicks, plot.y + plot.h + 8);
      }
    }

    dom.sliders.tp.input.addEventListener('input', function () {
      state.tpIdx = Math.round(parseFloat(dom.sliders.tp.input.value));
      dom.sliders.tp.valEl.textContent = TP_VALS[state.tpIdx] + ' chips (TP=' + TP_VALS[state.tpIdx] + ')';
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
   * LAB 31: 'compiler-layers-lab' (Slide 32)
   * Clean 4-stage interactive compilation pipeline diagram
   * ========================================================================= */
  U.registerLab('compiler-layers-lab', function (mountEl, api) {
    const STAGES = [
      {
        id: 'frontend',
        num: '01',
        short: 'Python',
        title: 'High-Level Python (PyTorch / JAX)',
        gpuTarget: 'PyTorch / Triton',
        tpuTarget: 'JAX / jax.jit',
        gpuNote: 'Traces tensor ops via torch.compile into an FX graph.',
        tpuNote: 'Traces pure Python arrays via jax.jit into a static jaxpr.',
        transform: 'y = gelu(x @ W + b)',
        detail: 'Records tensor shapes and math steps into a clean blueprint before running on hardware.'
      },
      {
        id: 'ir',
        num: '02',
        short: 'Math Graph',
        title: 'Intermediate Math Graph (IR)',
        gpuTarget: 'Inductor / TTIR',
        tpuTarget: 'StableHLO / HLO',
        gpuNote: 'Lowers ops into Triton block IR with explicit memory shapes.',
        tpuNote: 'Lowers ops into XLA StableHLO for whole-program sharding.',
        transform: '%0 = dot(%x, %W) -> %1 = add(%0, %b) -> %2 = gelu(%1)',
        detail: 'Turns Python code into a simplified dependency map so the compiler can safely reorder math.'
      },
      {
        id: 'fusion',
        num: '03',
        short: 'Tile & Fuse',
        title: 'Memory Tiling & Op Fusion',
        gpuTarget: 'SRAM Tile + Fuse',
        tpuTarget: 'VMEM + MXU Fuse',
        gpuNote: 'Packs tiles into GPU shared SRAM and merges bias + GELU.',
        tpuNote: 'Streams VMEM blocks through the MXU and fuses VPU activations.',
        transform: 'fused_kernel = fuse(dot, add, gelu) [in-SRAM epilogue]',
        detail: 'Combines chained steps inside fast on-chip memory, skipping slow round trips to main memory.'
      },
      {
        id: 'codegen',
        num: '04',
        short: 'Chip Code',
        title: 'Native Chip Instructions',
        gpuTarget: 'PTX -> SASS',
        tpuTarget: 'TPU VLIW Bundle',
        gpuNote: 'Emits Tensor Core wgmma instructions and warp register plans.',
        tpuNote: 'Packs MXU, VPU, and DMA prefetches into fixed VLIW clock slots.',
        transform: 'GPU: wgmma.mma_async  |  TPU: MXU + VPU VLIW slot',
        detail: 'Generates low-level matrix instructions, register schedules, and background data prefetches.'
      }
    ];

    const state = { activeIdx: 2, stageBoxes: [] };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: 'pointer',
      readouts: [
        { id: 'stage', label: 'Current Stage', value: '--' },
        { id: 'gpu', label: 'GPU Stack', value: '--' },
        { id: 'tpu', label: 'TPU Stack', value: '--' }
      ],
      caption: 'Click any stage to trace how readable Python math compiles into fast chip instructions.'
    });

    const pills = U.createPillGroup(
      dom.toolbar,
      STAGES.map(function (s, idx) { return { id: String(idx), label: s.short }; }),
      String(state.activeIdx),
      function (id) {
        state.activeIdx = parseInt(id, 10);
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 315);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const active = STAGES[state.activeIdx];
      dom.readouts.stage.val.textContent = active.short;
      dom.readouts.gpu.val.textContent = active.gpuTarget;
      dom.readouts.tpu.val.textContent = active.tpuTarget;

      const headerBottom = drawHeaderBar(ctx, 'From Python Code to Chip Instructions', [], w, pal);

      const padX = 16;
      const topY = headerBottom + 2;
      const arrowGap = 22;
      const availW = Math.max(200, w - padX * 2);
      const boxW = (availW - arrowGap * 3) / 4;
      const boxH = 66;

      state.stageBoxes = [];

      for (let i = 0; i < STAGES.length; i++) {
        const st = STAGES[i];
        const bx = padX + i * (boxW + arrowGap);
        const isSel = i === state.activeIdx;
        const isPast = i < state.activeIdx;
        state.stageBoxes.push({ x: bx, y: topY, w: boxW, h: boxH, idx: i });

        U.drawRect(ctx, bx, topY, boxW, boxH, {
          fill: isSel ? pal.cardinalSoft : pal.surface,
          stroke: isSel ? pal.cardinal : isPast ? pal.teal : pal.border,
          lineWidth: isSel ? 2.2 : 1.2,
          r: 2
        });

        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = isSel ? pal.cardinal : isPast ? pal.teal : pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(st.num, bx + 10, topY + 8);

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(fitText(ctx, st.short, boxW - 18), bx + 10, topY + 32);

        if (i < STAGES.length - 1) {
          const ax1 = bx + boxW + 4;
          const ax2 = bx + boxW + arrowGap - 4;
          const ay = topY + boxH * 0.5;
          U.drawArrow(ctx, ax1, ay, ax2, ay, i < state.activeIdx ? pal.teal : pal.axis, 2, 8);
        }
      }

      // Unified transformation inspector card below pipeline
      const cardY = topY + boxH + 18;
      const cardH = Math.max(128, h - cardY - 14);
      U.drawRect(ctx, padX, cardY, availW, cardH, {
        fill: pal.surface,
        stroke: pal.border,
        lineWidth: 1.2,
        r: 2
      });

      // Active stage title
      ctx.font = U.FONT_TITLE;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(fitText(ctx, active.num + ' · ' + active.title, availW - 32), padX + 16, cardY + 12);

      // Monospace IR / lowering box
      const codeY = cardY + 42;
      const codeH = 34;
      U.drawRect(ctx, padX + 16, codeY, availW - 32, codeH, {
        fill: pal.surface2,
        stroke: pal.cardinal,
        lineWidth: 1.2,
        r: 2
      });
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.save();
      ctx.beginPath();
      ctx.rect(padX + 24, codeY, availW - 48, codeH);
      ctx.clip();
      ctx.fillText(active.transform, padX + 26, codeY + codeH * 0.5 + 0.5);
      ctx.restore();

      // Wrapped plain explanation
      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const lines = wrapLines(ctx, active.detail, availW - 32);
      for (let l = 0; l < Math.min(2, lines.length); l++) {
        ctx.fillText(lines[l], padX + 16, codeY + codeH + 14 + l * 21);
      }

      // GPU vs TPU stack breakdown panels (fills lower card with real side-by-side detail)
      const splitTop = codeY + codeH + 14 + Math.min(2, lines.length) * 21 + 18;
      const splitH = cardY + cardH - splitTop - 16;
      if (splitH >= 74) {
        const colGap = 16;
        const innerW = availW - 32;
        const colW = (innerW - colGap) * 0.5;
        const tracks = [
          { tag: 'GPU Path', tool: active.gpuTarget, note: active.gpuNote, color: pal.cardinal, x: padX + 16 },
          { tag: 'TPU Path', tool: active.tpuTarget, note: active.tpuNote, color: pal.teal, x: padX + 16 + colW + colGap }
        ];
        tracks.forEach(function (tr) {
          U.drawRect(ctx, tr.x, splitTop, colW, splitH, {
            fill: pal.canvasBg,
            stroke: pal.border,
            lineWidth: 1,
            r: 4
          });
          ctx.font = U.FONT_MONO_BOLD;
          ctx.fillStyle = tr.color;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(tr.tag, tr.x + 14, splitTop + 12);

          ctx.font = U.FONT_MONO;
          ctx.fillStyle = pal.text;
          ctx.textAlign = 'right';
          ctx.fillText(fitText(ctx, tr.tool, colW - 110), tr.x + colW - 14, splitTop + 12);

          ctx.font = U.FONT_SANS;
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'left';
          const nLines = wrapLines(ctx, tr.note, colW - 28);
          for (let k = 0; k < Math.min(3, nLines.length); k++) {
            ctx.fillText(nLines[k], tr.x + 14, splitTop + 40 + k * 21);
          }
        });
      }
    }

    dom.canvas.addEventListener('click', function (ev) {
      const pt = getPointer(dom.canvas, ev);
      for (let i = 0; i < state.stageBoxes.length; i++) {
        const b = state.stageBoxes[i];
        if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
          state.activeIdx = b.idx;
          pills.setActive(String(b.idx));
          draw();
          return;
        }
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
   * LAB 32: 'kernel-fusion-lab' (Slide 33)
   * Spacious Eager vs Fused dual-track timeline on shared time axis
   * ========================================================================= */
  U.registerLab('kernel-fusion-lab', function (mountEl, api) {
    const state = {
      mode: 'fused',
      opChainLen: 5
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'eager', label: 'Separate Time', value: '--' },
        { id: 'fused', label: 'Merged Time', value: '--' },
        { id: 'speedup', label: 'Speedup', value: '--' }
      ],
      sliders: [
        {
          id: 'ops',
          label: 'Chained ops',
          min: 2,
          max: 10,
          step: 1,
          value: state.opChainLen,
          format: function (v) { return Math.round(v) + ' ops'; }
        }
      ],
      caption: 'Merging chained math ops cuts extra kernel launches and skips slow round trips to main memory.'
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'eager', label: 'Separate Ops' },
        { id: 'fused', label: 'Merged (Fused)' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 300);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const res = M.evaluateCompilerFusion({
        opChainLen: state.opChainLen,
        elemCountM: 16,
        launchUs: 8,
        hbmTBps: 3.35,
        fused: state.mode === 'fused'
      });

      dom.readouts.eager.val.textContent = U.fmt(res.eager.totalUs, 1) + ' μs';
      dom.readouts.fused.val.textContent = U.fmt(res.fusedResult.totalUs, 1) + ' μs';
      dom.readouts.speedup.val.textContent = U.fmt(res.speedup, 1) + 'x';

      const headerBottom = drawHeaderBar(
        ctx,
        'Merging Ops to Skip Slow Memory Trips',
        [
          { label: 'Launch', color: pal.amber },
          { label: 'Main Mem', color: pal.cardinal },
          { label: 'Math', color: pal.teal }
        ],
        w,
        pal
      );

      const plot = {
        x: 96,
        y: headerBottom + 10,
        w: Math.max(120, w - 116),
        h: Math.max(120, h - headerBottom - 50)
      };

      const maxUs = Math.max(1, res.eager.totalUs);

      function phaseColor(ph) {
        if (ph === 'launch') return pal.amber;
        if (ph === 'compute') return pal.teal;
        return pal.cardinal;
      }

      function drawTrack(label, sub, stages, totalUs, rowY, barH, isHighlighted) {
        ctx.save();
        ctx.globalAlpha = isHighlighted ? 1.0 : 0.45;

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(label, plot.x - 12, rowY + barH * 0.5);
        ctx.font = U.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        ctx.textBaseline = 'top';
        ctx.fillText(sub, plot.x - 12, rowY + barH * 0.5 + 2);

        U.drawRect(ctx, plot.x, rowY, plot.w, barH, {
          fill: pal.surface2,
          stroke: isHighlighted ? pal.axis : pal.border,
          lineWidth: isHighlighted ? 1.4 : 1,
          r: 2
        });

        for (let i = 0; i < stages.length; i++) {
          const st = stages[i];
          const sx = plot.x + (st.startUs / maxUs) * plot.w;
          const sw = Math.max(1.5, (st.durUs / maxUs) * plot.w);
          U.drawRect(ctx, sx, rowY + 1, sw, barH - 2, {
            fill: phaseColor(st.phase),
            r: 0
          });
        }

        // Subtle dividers between eager kernel launches
        if (stages.length > 4) {
          ctx.strokeStyle = pal.bg;
          ctx.lineWidth = 1.2;
          for (let i = 4; i < stages.length; i += 4) {
            const dx = plot.x + (stages[i].startUs / maxUs) * plot.w;
            ctx.beginPath();
            ctx.moveTo(dx, rowY);
            ctx.lineTo(dx, rowY + barH);
            ctx.stroke();
          }
        }

        ctx.restore();
      }

      const barH = 44;
      const yEager = plot.y + 8;
      const yFused = plot.y + Math.max(76, plot.h * 0.54);

      drawTrack(
        'Separate',
        res.eager.hbmTransfers + ' trips',
        res.eager.stages,
        res.eager.totalUs,
        yEager,
        barH,
        state.mode === 'eager'
      );

      drawTrack(
        'Merged',
        res.fusedResult.hbmTransfers + ' trips',
        res.fusedResult.stages,
        res.fusedResult.totalUs,
        yFused,
        barH,
        state.mode === 'fused'
      );

      // Highlight saved time span on Fused track
      const fusedEndX = plot.x + (res.fusedResult.totalUs / maxUs) * plot.w;
      const savedW = plot.x + plot.w - fusedEndX;
      if (savedW > 70) {
        const midSavedX = fusedEndX + savedW * 0.5;
        U.drawArrow(ctx, plot.x + plot.w - 6, yFused + barH * 0.5, fusedEndX + 8, yFused + barH * 0.5, pal.teal, 1.8, 8);
        U.drawLabelPill(ctx, U.fmt(res.speedup, 1) + 'x faster', midSavedX, yFused + barH * 0.5, pal, {
          font: U.FONT_MONO_BOLD,
          border: pal.teal,
          color: pal.teal,
          bg: pal.surface,
          clampTo: plot
        });
      }

      // Shared bottom time axis
      const axisY = plot.y + plot.h;
      U.drawDivider(ctx, plot.x, axisY, plot.x + plot.w, axisY, pal);
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText('0 μs', plot.x, axisY + 8);
      ctx.textAlign = 'center';
      ctx.fillText(U.fmt(maxUs * 0.5, 0) + ' μs', plot.x + plot.w * 0.5, axisY + 8);
      ctx.textAlign = 'right';
      ctx.fillText(U.fmt(maxUs, 1) + ' μs', plot.x + plot.w, axisY + 8);
    }

    dom.sliders.ops.input.addEventListener('input', function () {
      state.opChainLen = Math.round(parseFloat(dom.sliders.ops.input.value));
      dom.sliders.ops.valEl.textContent = state.opChainLen + ' ops';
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
   * LAB 33: 'playbook-ladder-lab' (Slide 34)
   * Synchronized 6-step diagnostic ladder + MFU gain gauge
   * ========================================================================= */
  U.registerLab('playbook-ladder-lab', function (mountEl, api) {
    const STEPS = [
      {
        num: '01',
        title: 'Find the Speed Wall',
        metric: 'Math / Byte',
        target: 'Memory vs. Math',
        tool: 'Nsight / XProf',
        symptom: 'Code runs slowly without knowing whether memory speed or chip math is the real limit.',
        fix: 'Measure math per byte moved and compare it against the chip roofline ridge point.',
        mfuPct: 18
      },
      {
        num: '02',
        title: 'Pick Right Precision',
        metric: 'Number Format',
        target: 'BF16 AI / FP64 Sci',
        tool: 'Tensor / MXU Stats',
        symptom: 'Running dense AI math in 32-bit floats leaves 4x to 16x chip speed unused.',
        fix: 'Keep 64-bit precision for sensitive physics; cast dense AI layers to BF16 or FP8.',
        mfuPct: 32
      },
      {
        num: '03',
        title: 'Clean Memory Reads',
        metric: 'Blocks & Lanes',
        target: '100% / 1-Way',
        tool: 'Memory Profiler',
        symptom: 'Scattered main-memory reads waste cache blocks and fast-memory lane pileups stall threads.',
        fix: 'Read neighboring elements together and pad shared tiles by 1 word to break lane conflicts.',
        mfuPct: 43
      },
      {
        num: '04',
        title: 'Tile & Merge Ops',
        metric: 'Memory Trips',
        target: '1 Merged Pass',
        tool: 'Triton / XLA Graph',
        symptom: 'Running small ops separately and saving giant attention tables thrashes slow main memory.',
        fix: 'Keep working tiles in fast on-chip SRAM (FlashAttention) and merge op chains into one pass.',
        mfuPct: 53
      },
      {
        num: '05',
        title: 'Hide Sync Wait',
        metric: 'Exposed Wait',
        target: '< 10% Step Time',
        tool: 'NCCL / XLA Trace',
        symptom: 'Chips sit idle waiting on group syncs or long pipeline startup and drain gaps.',
        fix: 'Overlap background syncs behind backward math and raise microbatches to fill the pipeline.',
        mfuPct: 60
      },
      {
        num: '06',
        title: 'Match the Chip',
        metric: 'Cluster Busy %',
        target: '> 55% Sustained',
        tool: '4-Way Advisor',
        symptom: 'Wrong hardware stalls 64-bit sparse jobs on TPUs or starves large AI clusters on slow links.',
        fix: 'Put branchy code on CPUs, 64-bit or sparse work on GPUs, dense AI on TPUs, and molecules on QPUs.',
        mfuPct: 65
      }
    ];

    const state = { step: 0, nodeHits: [], barHits: [] };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: false,
      cursor: 'pointer',
      readouts: [
        { id: 'step', label: 'Active Step', value: '--' },
        { id: 'metric', label: 'Check What', value: '--' },
        { id: 'target', label: 'Goal', value: '--' }
      ],
      caption: 'Click any step on the slide or ladder above to see the bottleneck, fix, and utilization gain.'
    });

    function setStep(idx, syncSlideList) {
      const clamped = U.clamp(Math.round(idx), 0, STEPS.length - 1);
      state.step = clamped;
      if (syncSlideList) {
        const slideRoot = mountEl.closest ? mountEl.closest('.slide') : null;
        if (slideRoot) {
          slideRoot.querySelectorAll('[data-workflow-step]').forEach(function (li) {
            li.classList.toggle('is-step-active', parseInt(li.dataset.workflowStep, 10) === clamped);
          });
        }
      }
      draw();
    }

    function onWorkflowEvent(ev) {
      if (ev && ev.detail && typeof ev.detail.step === 'number') {
        setStep(ev.detail.step, false);
      }
    }
    window.addEventListener('tpugpu:workflow-step', onWorkflowEvent);

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 355, { breakpoint: 460, minH: 385 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const cur = STEPS[state.step];
      dom.readouts.step.val.textContent = cur.num + ' / 06';
      dom.readouts.metric.val.textContent = cur.metric;
      dom.readouts.target.val.textContent = cur.target;

      const headerBottom = drawHeaderBar(ctx, 'Six Steps to Faster Code', [], w, pal);

      const padX = 18;
      const availW = Math.max(200, w - padX * 2);

      // Step ladder row (01 .. 06)
      const ladderY = headerBottom + 14;
      const nodeSize = 30;
      state.nodeHits = [];

      const spanX = availW - nodeSize;
      for (let i = 0; i < STEPS.length; i++) {
        const cx = padX + nodeSize * 0.5 + (spanX * i) / (STEPS.length - 1);
        state.nodeHits.push({ x: cx, y: ladderY, r: 20, idx: i });

        if (i < STEPS.length - 1) {
          const nx = padX + nodeSize * 0.5 + (spanX * (i + 1)) / (STEPS.length - 1);
          ctx.save();
          ctx.strokeStyle = i < state.step ? pal.teal : pal.border;
          ctx.lineWidth = i < state.step ? 2.6 : 1.4;
          ctx.beginPath();
          ctx.moveTo(cx + nodeSize * 0.5, ladderY);
          ctx.lineTo(nx - nodeSize * 0.5, ladderY);
          ctx.stroke();
          ctx.restore();
        }
      }

      for (let i = 0; i < STEPS.length; i++) {
        const cx = state.nodeHits[i].x;
        const isSel = i === state.step;
        const isDone = i < state.step;
        U.drawRect(ctx, cx - nodeSize * 0.5, ladderY - nodeSize * 0.5, nodeSize, nodeSize, {
          fill: isSel ? pal.cardinal : isDone ? pal.teal : pal.surface,
          stroke: isSel ? pal.cardinal : isDone ? pal.teal : pal.border,
          lineWidth: 1.5,
          r: 2
        });
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = isSel || isDone ? '#FFFFFF' : pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(STEPS[i].num, cx, ladderY + 0.5);
      }

      // Snug diagnostic card sized to keep Issue and Fix lines cleanly inside borders
      const cardY = ladderY + nodeSize * 0.5 + 14;
      const chartMinH = 122;
      const cardH = U.clamp(h - cardY - chartMinH - 28, 148, 174);

      U.drawRect(ctx, padX, cardY, availW, cardH, {
        fill: pal.surface,
        stroke: pal.border,
        lineWidth: 1.1,
        r: 4
      });

      ctx.font = U.FONT_TITLE;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const headText = cur.num + ' · ' + cur.title;
      const headW = ctx.measureText(headText).width;
      ctx.fillText(fitText(ctx, headText, availW - 32), padX + 16, cardY + 12);

      ctx.font = U.FONT_MONO;
      const toolW = ctx.measureText(cur.tool).width + 20;
      const sameRowTool = headW + toolW + 40 < availW;

      let textY = cardY + 42;
      if (sameRowTool) {
        U.drawLabelPill(ctx, cur.tool, padX + availW - 14, cardY + 21, pal, {
          align: 'right',
          font: U.FONT_MONO,
          border: pal.border,
          color: pal.textMuted,
          bg: pal.surface2,
          clampTo: { x: padX + 8, y: cardY + 4, w: availW - 16, h: 36 }
        });
      } else {
        ctx.font = U.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        ctx.fillText('Tool: ' + cur.tool, padX + 16, cardY + 36);
        textY = cardY + 56;
      }
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.cardinal;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Issue:', padX + 16, textY);

      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      const symLines = wrapLines(ctx, cur.symptom, availW - 96);
      for (let i = 0; i < Math.min(2, symLines.length); i++) {
        ctx.fillText(symLines[i], padX + 84, textY + i * 20);
      }

      textY += Math.max(24, Math.min(2, symLines.length) * 20 + 6);
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.teal;
      ctx.fillText('Fix:', padX + 16, textY);

      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.text;
      const fixLines = wrapLines(ctx, cur.fix, availW - 96);
      for (let i = 0; i < Math.min(2, fixLines.length); i++) {
        ctx.fillText(fixLines[i], padX + 84, textY + i * 20);
      }

      // 6-step Chip Busy % progression bar chart (fills lower canvas with clear visual story)
      const chartTop = cardY + cardH + 16;
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Cumulative Useful Chip Speed (Step 01 to 06)', padX, chartTop);

      ctx.font = U.FONT_MONO_BOLD;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'right';
      ctx.fillText(cur.mfuPct + '% Busy', padX + availW, chartTop);

      const plotY = chartTop + 26;
      const plotH = Math.max(66, h - plotY - 28);
      const maxPct = 80;
      const barGap = Math.max(12, Math.min(26, availW * 0.032));
      const barW = (availW - barGap * (STEPS.length - 1)) / STEPS.length;

      // Baseline + 55% sustained target dashed line
      const baseLineY = plotY + plotH;
      const tgtY = baseLineY - (55 / maxPct) * plotH;
      U.drawDivider(ctx, padX, baseLineY, padX + availW, baseLineY, pal);
      U.drawDashed(ctx, padX, tgtY, padX + availW, tgtY, U.withAlpha(pal.amber, 0.42), [5, 4], 1.2);

      state.barHits = [];
      for (let i = 0; i < STEPS.length; i++) {
        const st = STEPS[i];
        const bx = padX + i * (barW + barGap);
        const bh = Math.max(6, (st.mfuPct / maxPct) * plotH);
        const by = baseLineY - bh;
        const isSel = i === state.step;
        const isPast = i < state.step;
        state.barHits.push({ x: bx, y: plotY, w: barW, h: plotH + 22, idx: i });

        U.drawRect(ctx, bx, by, barW, bh, {
          fill: isSel ? pal.cardinal : isPast ? pal.teal : pal.surface2,
          stroke: isSel ? pal.cardinal : isPast ? pal.teal : pal.border,
          lineWidth: isSel ? 1.5 : 1,
          r: 2
        });

        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = isSel ? pal.cardinal : isPast ? pal.teal : pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(st.mfuPct + '%', bx + barW * 0.5, by - 4);

        ctx.font = U.FONT_MONO;
        ctx.fillStyle = isSel ? pal.text : pal.textMuted;
        ctx.textBaseline = 'top';
        ctx.fillText(st.num, bx + barW * 0.5, baseLineY + 6);
      }
    }

    dom.canvas.addEventListener('click', function (ev) {
      const pt = getPointer(dom.canvas, ev);
      for (let i = 0; i < state.nodeHits.length; i++) {
        const nd = state.nodeHits[i];
        if (Math.hypot(pt.x - nd.x, pt.y - nd.y) <= nd.r) {
          setStep(nd.idx, true);
          return;
        }
      }
      for (let i = 0; i < state.barHits.length; i++) {
        const b = state.barHits[i];
        if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
          setStep(b.idx, true);
          return;
        }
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
   * LAB 34: 'workload-advisor-lab' (Slide 44: Choosing CPU, GPU, TPU, or Quantum)
   * 4-way architecture suitability comparator (CPU, GPU, TPU, Quantum)
   * ========================================================================= */
  U.registerLab('workload-advisor-lab', function (mountEl, api) {
    const FALLBACK_FOUR_WAY = {
      web_logic: {
        presetId: 'web_logic',
        title: 'Web Apps, OS & Branchy Logic',
        winner: 'cpu',
        winnerLabel: 'CPU',
        reason: 'Deep caches, smart branch prediction, and fast single-thread clocks dominate irregular logic.',
        scores: [
          { id: 'cpu', label: 'CPU', score: 96, note: 'Best single-thread latency & branching' },
          { id: 'gpu', label: 'GPU', score: 26, note: 'Branch divergence stalls SIMT lanes' },
          { id: 'tpu', label: 'TPU', score: 12, note: 'Rigid systolic grid lacks branch logic' },
          { id: 'quantum', label: 'Quantum', score: 5, note: 'No advantage on classical control logic' }
        ]
      },
      physics_pde: {
        presetId: 'physics_pde',
        title: '3D Physics, CFD & FEM Solvers',
        winner: 'gpu',
        winnerLabel: 'GPU',
        reason: 'Native 64-bit math, multi-TB/s memory bandwidth, and flexible kernels excel on sparse meshes.',
        scores: [
          { id: 'cpu', label: 'CPU', score: 56, note: 'Good 64-bit math, limited memory bandwidth' },
          { id: 'gpu', label: 'GPU', score: 96, note: 'Native FP64 + multi-TB/s HBM + sparse' },
          { id: 'tpu', label: 'TPU', score: 24, note: 'No native FP64 and sparse gathers stall MXU' },
          { id: 'quantum', label: 'Quantum', score: 16, note: 'Research-stage with data loading limits on PDEs' }
        ]
      },
      llm_train: {
        presetId: 'llm_train',
        title: 'Large AI Model Pre-Training',
        winner: 'tpu',
        winnerLabel: 'TPU / GPU Pod',
        reason: 'Systolic TPU pods and NVLink GPU clusters both saturate giant regular BF16/FP8 matrix math.',
        scores: [
          { id: 'cpu', label: 'CPU', score: 14, note: 'Far too few matrix ops per watt' },
          { id: 'gpu', label: 'GPU', score: 92, note: 'Peak FP8/BF16 Tensor Cores + NVLink' },
          { id: 'tpu', label: 'TPU', score: 95, note: 'High utilization systolic pods + 3D grid' },
          { id: 'quantum', label: 'Quantum', score: 8, note: 'Data-loading wall blocks big datasets' }
        ]
      },
      dense_infer: {
        presetId: 'dense_infer',
        title: 'High-Throughput Batch AI Inference',
        winner: 'tpu',
        winnerLabel: 'TPU / GPU',
        reason: 'Steady dense matrix batches keep systolic arrays and Tensor Cores running near peak efficiency.',
        scores: [
          { id: 'cpu', label: 'CPU', score: 34, note: 'Viable for tiny edge models only' },
          { id: 'gpu', label: 'GPU', score: 90, note: 'Fast HBM3e + flexible dynamic batching' },
          { id: 'tpu', label: 'TPU', score: 95, note: 'Strong cost/token at steady high batch' },
          { id: 'quantum', label: 'Quantum', score: 6, note: 'Not suited for neural weight streaming' }
        ]
      },
      molecule_sim: {
        presetId: 'molecule_sim',
        title: 'Exact Quantum Chemistry & Materials',
        winner: 'quantum',
        winnerLabel: 'Quantum',
        reason: 'Qubits represent entangled electron states natively, avoiding exponential classical memory growth.',
        scores: [
          { id: 'cpu', label: 'CPU', score: 20, note: 'Hits RAM wall near ~30 orbitals' },
          { id: 'gpu', label: 'GPU', score: 44, note: 'Great for approximations, hits 2^n wall' },
          { id: 'tpu', label: 'TPU', score: 22, note: 'Dense BF16 cannot bypass 2^n state growth' },
          { id: 'quantum', label: 'Quantum', score: 95, note: 'Native Hamiltonian simulation in O(n^3)' }
        ]
      }
    };

    const ARCH_ORDER = ['cpu', 'gpu', 'tpu', 'quantum'];
    const ARCH_LABELS = { cpu: 'CPU', gpu: 'GPU', tpu: 'TPU', quantum: 'Quantum' };

    function getFourWayResult(presetId) {
      const fb = FALLBACK_FOUR_WAY[presetId] || FALLBACK_FOUR_WAY.web_logic;
      let raw = null;
      if (M && typeof M.recommendFourWayArchitecture === 'function') {
        try {
          raw = M.recommendFourWayArchitecture(presetId);
        } catch (err) {
          raw = null;
        }
      }
      if (!raw) return fb;

      // Normalize scores array cleanly regardless of return shape
      const scoreMap = {};
      if (Array.isArray(raw.scores)) {
        raw.scores.forEach(function (entry) {
          if (entry && entry.id) {
            scoreMap[String(entry.id).toLowerCase()] = {
              id: String(entry.id).toLowerCase(),
              label: entry.label || ARCH_LABELS[String(entry.id).toLowerCase()] || entry.id,
              score: Number.isFinite(entry.score) ? U.clamp(Math.round(entry.score), 0, 100) : 0,
              note: entry.note || ''
            };
          }
        });
      } else if (raw.scores && typeof raw.scores === 'object') {
        ARCH_ORDER.forEach(function (id) {
          const val = raw.scores[id];
          if (Number.isFinite(val)) {
            scoreMap[id] = { id: id, label: ARCH_LABELS[id], score: U.clamp(Math.round(val), 0, 100), note: '' };
          }
        });
      }

      const scores = ARCH_ORDER.map(function (id, idx) {
        return scoreMap[id] || fb.scores[idx];
      });

      let best = scores[0];
      for (let i = 1; i < scores.length; i++) {
        if (scores[i].score > best.score) best = scores[i];
      }

      return {
        presetId: raw.presetId || fb.presetId,
        title: raw.title || fb.title,
        winner: (raw.winner && ARCH_LABELS[String(raw.winner).toLowerCase()]) ? String(raw.winner).toLowerCase() : best.id,
        winnerLabel: raw.winnerLabel || best.label,
        reason: raw.reason || raw.summary || fb.reason,
        scores: scores
      };
    }

    function archColor(id, pal) {
      if (id === 'cpu') return pal.slate || pal.textMuted;
      if (id === 'gpu') return pal.cardinal;
      if (id === 'tpu') return pal.teal;
      return pal.violet || pal.blue;
    }

    function archSoft(id, pal) {
      if (id === 'cpu') return pal.slateSoft || U.withAlpha(pal.slate || pal.textMuted, 0.14);
      if (id === 'gpu') return pal.cardinalSoft;
      if (id === 'tpu') return pal.tealSoft;
      return pal.violetSoft || pal.blueSoft;
    }

    const state = { presetId: 'web_logic' };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'best', label: 'Best Fit', value: '--' },
        { id: 'score', label: 'Top Score', value: '--' },
        { id: 'runner', label: 'Runner-Up', value: '--' }
      ],
      caption: 'Pick a real workload to compare how well a CPU, GPU, TPU, and Quantum processor fit.'
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'web_logic', label: 'Web & Logic' },
        { id: 'physics_pde', label: '3D Physics' },
        { id: 'llm_train', label: 'AI Training' },
        { id: 'dense_infer', label: 'Batch AI' },
        { id: 'molecule_sim', label: 'Molecules' }
      ],
      state.presetId,
      function (id) {
        state.presetId = id;
        draw();
      }
    );

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 355, { breakpoint: 460, minH: 385 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const res = getFourWayResult(state.presetId);
      const ranked = res.scores.slice().sort(function (a, b) { return b.score - a.score; });
      const topEntry = ranked[0];
      const secondEntry = ranked[1];
      const topColor = archColor(res.winner, pal);

      dom.readouts.best.val.textContent = res.winnerLabel;
      dom.readouts.score.val.textContent = topEntry.score + ' / 100';
      dom.readouts.runner.val.textContent = secondEntry.label + ' (' + secondEntry.score + ')';

      const padX = 14;
      const availW = Math.max(180, w - padX * 2);

      // Top header + winner pill (auto-wraps cleanly on narrow screens)
      const badgeLabel = 'Best: ' + res.winnerLabel;
      ctx.font = U.FONT_SANS_BOLD;
      const titleW = ctx.measureText(res.title).width;
      ctx.font = U.FONT_MONO_BOLD;
      const badgeW = ctx.measureText(badgeLabel).width + 22;
      const sameRow = titleW + badgeW + 24 <= availW;

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const maxTitleW = sameRow ? Math.max(80, availW - badgeW - 16) : availW;
      ctx.fillText(fitText(ctx, res.title, maxTitleW), padX, sameRow ? 12 : 10);

      let headerBottom = 46;
      if (sameRow) {
        U.drawLabelPill(ctx, badgeLabel, w - padX, 21, pal, {
          align: 'right',
          font: U.FONT_MONO_BOLD,
          border: topColor,
          color: topColor,
          bg: pal.surface,
          clampTo: { x: padX, y: 4, w: availW, h: 36 }
        });
      } else {
        U.drawLabelPill(ctx, badgeLabel, padX, 42, pal, {
          align: 'left',
          font: U.FONT_MONO_BOLD,
          border: topColor,
          color: topColor,
          bg: pal.surface,
          clampTo: { x: padX, y: 26, w: availW, h: 34 }
        });
        headerBottom = 64;
      }

      // Measure plain-English reason box at bottom first so bars never collide with it
      const compact = w < 470;
      const reasonPadX = 14;
      const kickerLabel = 'Why:';
      ctx.font = U.FONT_SANS_BOLD;
      const kickerW = ctx.measureText(kickerLabel).width + 10;
      const textStartX = compact ? padX + reasonPadX : padX + reasonPadX + kickerW;
      const reasonTextMaxW = Math.max(120, padX + availW - reasonPadX - textStartX);

      ctx.font = U.FONT_SANS;
      const wrappedReason = wrapLines(ctx, res.reason, reasonTextMaxW);
      const maxLines = compact ? 3 : 2;
      const shownLines = wrappedReason.slice(0, maxLines);
      const lineStep = 20;
      const reasonBoxH = compact
        ? 30 + shownLines.length * lineStep + 8
        : Math.max(46, shownLines.length * lineStep + 22);
      const reasonBoxY = h - reasonBoxH - 10;

      // 4 crisp horizontal suitability score bars (CPU, GPU, TPU, Quantum)
      const barsTop = headerBottom + 4;
      const barsBottom = reasonBoxY - 12;
      const barsH = Math.max(144, barsBottom - barsTop);
      const rowH = barsH / res.scores.length;
      const barH = U.clamp(rowH * 0.56, 20, 28);

      const labelColW = 92;
      const scoreColW = compact ? 48 : 96;
      const barX = padX + labelColW;
      const barW = Math.max(80, availW - labelColW - scoreColW);

      for (let i = 0; i < res.scores.length; i++) {
        const item = res.scores[i];
        const col = archColor(item.id, pal);
        const soft = archSoft(item.id, pal);
        const isWinner = item.id === res.winner || item.score === topEntry.score;
        const isCloseTie = !isWinner && (topEntry.score - item.score) <= 4 && item.score >= 85;
        const rowY = barsTop + i * rowH;
        const midY = rowY + rowH * 0.5;

        // Subtle highlight band for the top match
        if (isWinner) {
          U.drawRect(ctx, padX, rowY + 3, availW, rowH - 6, {
            fill: soft,
            stroke: U.withAlpha(col, 0.35),
            lineWidth: 1,
            r: 2
          });
        }

        // Architecture label on left
        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = isWinner || isCloseTie ? col : pal.text;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.label, barX - 12, midY + 0.5);

        // Score bar track
        const by = midY - barH * 0.5;
        U.drawRect(ctx, barX, by, barW, barH, {
          fill: pal.surface2,
          stroke: isWinner ? col : pal.border,
          lineWidth: isWinner ? 1.6 : 1,
          r: 1
        });

        // Subtle 25 / 50 / 75 scale hairlines inside track
        ctx.save();
        ctx.strokeStyle = U.withAlpha(pal.border, 0.7);
        ctx.lineWidth = 1;
        for (let t = 1; t <= 3; t++) {
          const tx = Math.round(barX + (barW * t) / 4) + 0.5;
          ctx.beginPath();
          ctx.moveTo(tx, by + 1);
          ctx.lineTo(tx, by + barH - 1);
          ctx.stroke();
        }
        ctx.restore();

        // Filled suitability bar
        const fillW = Math.max(3, (U.clamp(item.score, 0, 100) / 100) * barW);
        U.drawRect(ctx, barX, by, fillW, barH, {
          fill: col,
          r: 1
        });

        // Score readout on right
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = isWinner || isCloseTie ? col : pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(item.score), barX + barW + 10, midY + 0.5);

        if (!compact && (isWinner || isCloseTie)) {
          const tagText = isWinner ? 'TOP' : 'CLOSE';
          ctx.font = U.FONT_SANS_BOLD;
          ctx.fillStyle = col;
          ctx.textAlign = 'right';
          ctx.fillText(tagText, padX + availW - 8, midY + 0.5);
        }
      }

      // Plain-English takeaway card at bottom (uniform hairline border)
      U.drawRect(ctx, padX, reasonBoxY, availW, reasonBoxH, {
        fill: pal.surface,
        stroke: pal.border,
        lineWidth: 1.2,
        r: 2
      });

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = topColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(kickerLabel, padX + reasonPadX, reasonBoxY + 10);

      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.text;
      const reasonStartY = compact ? reasonBoxY + 30 : reasonBoxY + 10;
      for (let l = 0; l < shownLines.length; l++) {
        ctx.fillText(shownLines[l], textStartX, reasonStartY + l * lineStep);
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
