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

  function drawLegendRow(ctx, items, xRight, y, pal) {
    ctx.save();
    ctx.font = U.FONT_SANS;
    ctx.textBaseline = 'middle';
    const gap = 16;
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
        U.drawRect(ctx, cx, y - 6, sw, 12, { fill: it.color, stroke: it.stroke || null, r: 1 });
      }
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.fillText(it.label, cx + sw + 6, y + 0.5);
      cx += widths[i].w + gap;
    }
    ctx.restore();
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
        { id: 'hops', label: 'Hops', value: '--' },
        { id: 'diam', label: 'Diameter', value: '--' },
        { id: 'deg', label: 'Links / Chip', value: '--' }
      ],
      caption: 'Click any chip to move Src / Dst and trace the exact shortest-path route.'
    });

    const state = {
      topoId: 'torus2d',
      srcNode: 0,
      dstNode: 10,
      moveDstNext: true,
      screenNodes: []
    };

    const TOPO_LABELS = {
      ring: 'Ring (16 chips)',
      torus2d: '2D Torus (4x4)',
      torus3d: '3D Torus (4x2x2)',
      fattree: 'Fat-Tree (16 chips)'
    };

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'ring', label: 'Ring' },
        { id: 'torus2d', label: '2D Torus' },
        { id: 'torus3d', label: '3D Torus' },
        { id: 'fattree', label: 'Fat-Tree' }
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
      const fit = U.resizeCanvas(dom.canvas, 300);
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

      const pad = { top: 48, bottom: 24, left: 32, right: 32 };
      const plotW = Math.max(80, w - pad.left - pad.right);
      const plotH = Math.max(80, h - pad.top - pad.bottom);

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(TOPO_LABELS[state.topoId] || state.topoId, 14, 12);

      drawLegendRow(
        ctx,
        [
          { label: 'Src', color: pal.teal },
          { label: 'Dst', color: pal.cardinal },
          { label: 'Route', color: pal.cardinal }
        ],
        w - 14,
        21,
        pal
      );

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
            fill: onPath ? pal.cardinalSoft : pal.surface2,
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
                ? pal.cardinalSoft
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
      { id: 'torus2d', label: '2D Torus' },
      { id: 'torus3d', label: '3D Torus' },
      { id: 'fattree', label: 'Fat-Tree' }
    ];

    const state = { stepIdx: 2 };

    const dom = U.createLabDom(mountEl, {
      readouts: [
        { id: 'diam3d', label: '3D Torus Diam', value: '--' },
        { id: 'diamFt', label: 'Fat-Tree Diam', value: '--' },
        { id: 'bis3d', label: '3D Bisection', value: '--' }
      ],
      sliders: [
        {
          id: 'chips',
          label: 'Chip count P',
          min: 0,
          max: 3,
          step: 1,
          value: state.stepIdx,
          format: function (v) { return 'P = ' + CHIP_STEPS[Math.round(v)]; }
        }
      ],
      caption: '3D tori curb hop growth while sustaining high bisection without full switch fabrics.'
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
      const fit = U.resizeCanvas(dom.canvas, 300);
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

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('P = ' + P + ' chips', 14, 12);

      drawLegendRow(
        ctx,
        [
          { label: 'Diameter', color: pal.cardinal },
          { label: 'Bisection %', color: pal.teal }
        ],
        w - 14,
        21,
        pal
      );

      const leftLabelW = 92;
      const rightValW = 78;
      const plot = {
        x: leftLabelW,
        y: 48,
        w: Math.max(90, w - leftLabelW - rightValW),
        h: Math.max(120, h - 68)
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
      dom.sliders.chips.valEl.textContent = 'P = ' + CHIP_STEPS[state.stepIdx];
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
        dataMoved: '2(P-1)/P · M',
        pattern: 'RS + AG',
        useCase: 'DP / TP Sync'
      },
      reducescatter: {
        label: 'ReduceScatter',
        dataMoved: '(P-1)/P · M',
        pattern: 'Sum & Shard',
        useCase: 'ZeRO-2 / FSDP'
      },
      allgather: {
        label: 'AllGather',
        dataMoved: '(P-1)/P · M',
        pattern: 'Broadcast',
        useCase: 'ZeRO-3 Weights'
      },
      alltoall: {
        label: 'All-to-All',
        dataMoved: '(P-1)/P · M',
        pattern: 'Transpose',
        useCase: 'MoE / 3D FFT'
      }
    };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'data', label: 'Data Moved', value: '--' },
        { id: 'pattern', label: 'Pattern', value: '--' },
        { id: 'usecase', label: 'Use Case', value: '--' }
      ],
      caption: 'Watch how 8 chips route shards along ring links or cross-chords per collective.'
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
      const fit = U.resizeCanvas(dom.canvas, 300);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      U.clearCanvas(ctx, w, h);

      const N = 8;
      const cx = w * 0.5;
      const cy = h * 0.52;
      const R = Math.max(66, Math.min(w, h) * 0.34);

      const pts = [];
      for (let i = 0; i < N; i++) {
        const ang = (2 * Math.PI * i) / N - Math.PI * 0.5;
        pts.push({
          x: cx + R * Math.cos(ang),
          y: cy + R * Math.sin(ang),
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
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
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

        // Ring edges + moving packets along circumference
        for (let i = 0; i < N; i++) {
          const next = (i + 1) % N;
          const a = pts[i];
          const b = pts[next];
          const tEdge = (subP * 2) % 1;

          // Subtle directional arc stroke
          ctx.save();
          ctx.strokeStyle = U.withAlpha(pktColor, 0.48);
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(cx, cy, R, a.ang + 0.14, a.ang + (2 * Math.PI) / N - 0.14);
          ctx.stroke();
          ctx.restore();

          const pktAng = a.ang + ((2 * Math.PI) / N) * tEdge;
          const px = cx + R * Math.cos(pktAng);
          const py = cy + R * Math.sin(pktAng);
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

      // Center stage label pill
      const centerMsg = state.opId === 'allreduce'
        ? (isSecondHalf ? 'Phase 2: AllGather' : 'Phase 1: ReduceScatter')
        : state.opId === 'reducescatter'
          ? 'Reduce -> 1/P Shard'
          : state.opId === 'allgather'
            ? 'Gather -> Full Tensor'
            : 'Full Cross-Exchange';

      const pillAccent = state.opId === 'reducescatter' || (state.opId === 'allreduce' && !isSecondHalf)
        ? pal.amber
        : state.opId === 'alltoall' ? pal.blue : pal.teal;

      U.drawLabelPill(ctx, centerMsg, cx, cy, pal, {
        font: U.FONT_SANS_BOLD,
        border: pillAccent,
        color: pal.text,
        bg: pal.surface,
        padX: 12,
        boxH: 28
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
        { id: 'ringMs', label: 'Ring ms', value: '--' },
        { id: 'treeMs', label: 'Tree ms', value: '--' },
        { id: 'winner', label: 'Winner', value: '--' }
      ],
      sliders: [
        {
          id: 'chips',
          label: 'Chips P',
          min: 0,
          max: 6,
          step: 1,
          value: state.pIdx,
          format: function (v) { return String(P_STEPS[Math.round(v)]); }
        },
        {
          id: 'msg',
          label: 'Msg M (MB)',
          min: -4,
          max: 8,
          step: 0.5,
          value: state.msgExp,
          format: function (v) { return fmtBytesMB(Math.pow(2, v)); }
        }
      ],
      caption: 'Latency dominates small messages (Tree wins); bandwidth dominates large payloads (Ring / 3D Torus win).'
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 300);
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
      dom.readouts.winner.val.textContent = curTree.totalTimeMs < curRing.totalTimeMs ? 'Tree (lat)' : 'Ring (BW)';

      const plot = {
        x: 74,
        y: 44,
        w: Math.max(100, w - 100),
        h: Math.max(110, h - 92)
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

      // Title & legend
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('AllReduce (P=' + P + ')', 14, 12);

      drawLegendRow(
        ctx,
        [
          { label: 'Ring', color: pal.cardinal },
          { label: 'Tree', color: pal.teal },
          { label: '3D Torus', color: pal.blue }
        ],
        w - 14,
        21,
        pal
      );

      // Crossover line + pill
      if (curRing.crossoverMB && curRing.crossoverMB >= 0.0625 && curRing.crossoverMB <= 256) {
        const cxCross = xOf(curRing.crossoverMB);
        U.drawDashed(ctx, cxCross, plot.y, cxCross, plot.y + plot.h, U.withAlpha(pal.textMuted, 0.55), [4, 4], 1.3);
        U.drawLabelPill(ctx, 'M* = ' + fmtBytesMB(curRing.crossoverMB), cxCross, plot.y + 16, pal, {
          font: U.FONT_MONO,
          border: pal.border,
          color: pal.text,
          clampTo: plot
        });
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

      // Axis ticks
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      xTickVals.forEach(function (v) {
        ctx.fillText(fmtBytesMB(v).replace(' ', ''), xOf(v), plot.y + plot.h + 8);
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
      ctx.fillText('Message Size M', plot.x + plot.w, h - 4);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('ms', 14, plot.y);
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
        { id: 'mem', label: 'Mem / Chip', value: '--' },
        { id: 'opt', label: 'Opt Sharding', value: '--' },
        { id: 'status', label: 'HBM Status', value: '--' }
      ],
      sliders: [
        {
          id: 'params',
          label: 'Params B',
          min: 7,
          max: 175,
          step: 7,
          value: state.paramsB,
          format: function (v) { return Math.round(v) + 'B'; }
        }
      ],
      caption: 'DP=8, TP=2, PP=2 (32 chips): ZeRO shards optimizer, gradients, and weights across DP.'
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: '0', label: 'ZeRO-0' },
        { id: '1', label: 'ZeRO-1' },
        { id: '2', label: 'ZeRO-2' },
        { id: '3', label: 'ZeRO-3' }
      ],
      '0',
      function (id) {
        state.zeroStage = parseInt(id, 10);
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
      dom.readouts.opt.val.textContent = state.zeroStage >= 1 ? '1 / 8 (DP)' : 'Replicated';
      dom.readouts.status.val.textContent = res.oom ? 'OOM' : 'Fits 80 GB';

      const segs = [
        { key: 'Weights', gb: res.weightsGB, color: pal.teal },
        { key: 'Grads', gb: res.gradientsGB, color: pal.blue },
        { key: 'Optimizer', gb: res.optimizerGB, color: pal.amber },
        { key: 'Activations', gb: res.activationsGB, color: pal.cardinal }
      ];

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Per-Chip HBM Footprint (' + state.paramsB + 'B · ZeRO-' + state.zeroStage + ')', 14, 12);

      const maxGB = Math.max(120, Math.ceil((res.totalMemoryGB * 1.12) / 40) * 40);
      const padL = 22;
      const padR = 24;
      const barW = Math.max(120, w - padL - padR);
      const barH = 54;
      const barY = Math.max(82, h * 0.42 - barH * 0.5);

      function xOf(gb) {
        return padL + U.clamp(gb / maxGB, 0, 1) * barW;
      }

      // Subtle track background
      U.drawRect(ctx, padL, barY, barW, barH, {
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
      U.drawLabelPill(ctx, '80 GB HBM Limit', capX, barY - 24, pal, {
        font: U.FONT_SANS_BOLD,
        border: pal.cardinal,
        color: pal.cardinal,
        bg: pal.surface,
        clampTo: { x: 8, y: 38, w: w - 16, h: h - 46 }
      });

      // Status pill at end of bar
      const statusText = res.oom
        ? 'OOM (+' + U.fmt(res.totalMemoryGB - hbmGB, 1) + ' GB)'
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
        ctx.fillText(s.key, lx + 18, legY);
        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = pal.text;
        ctx.fillText(U.fmt(s.gb, 1) + ' GB', lx, legY + 20);
      }
    }

    dom.sliders.params.input.addEventListener('input', function () {
      state.paramsB = Math.round(parseFloat(dom.sliders.params.input.value));
      dom.sliders.params.valEl.textContent = state.paramsB + 'B';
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
        { id: 'bubble', label: '1F1B Bubble', value: '--' },
        { id: 'eff', label: 'Pipe Eff', value: '--' },
        { id: 'makespan', label: 'Makespan', value: '--' }
      ],
      sliders: [
        {
          id: 'stages',
          label: 'Stages p',
          min: 2,
          max: 6,
          step: 1,
          value: state.stages,
          format: function (v) { return String(Math.round(v)); }
        },
        {
          id: 'microbatches',
          label: 'Microbatches m',
          min: 4,
          max: 24,
          step: 2,
          value: state.microbatches,
          format: function (v) { return String(Math.round(v)); }
        }
      ],
      caption: 'Increasing microbatches m amortizes fill and drain bubbles: f = (p - 1) / (m + p - 1).'
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 300);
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

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const titleStr = state.microbatches > sched.microbatches
        ? '1F1B (' + visPP + 'p, ' + sched.microbatches + '/' + state.microbatches + 'm)'
        : '1F1B (' + visPP + 'p, ' + state.microbatches + 'm)';
      ctx.fillText(titleStr, 14, 12);

      drawLegendRow(
        ctx,
        [
          { label: 'Fwd', color: pal.teal },
          { label: 'Bwd', color: pal.amber },
          { label: 'Bubble', color: U.withAlpha(pal.axis, 0.45), hatched: true }
        ],
        w - 14,
        21,
        pal
      );

      const plot = {
        x: 54,
        y: 48,
        w: Math.max(120, w - 74),
        h: Math.max(120, h - 88)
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
      ctx.fillText(visSpan + ' t (tF=1, tB=2)', plot.x + plot.w, plot.y + plot.h + 12);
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
        { id: 'comp', label: 'Compute ms', value: '--' },
        { id: 'nv', label: 'NVLink Comm', value: '--' },
        { id: 'slow', label: 'Slow Link Comm', value: '--' }
      ],
      sliders: [
        {
          id: 'tp',
          label: 'TP degree',
          min: 0,
          max: 3,
          step: 1,
          value: state.tpIdx,
          format: function (v) { return 'TP = ' + TP_VALS[Math.round(v)]; }
        }
      ],
      caption: 'Tensor Parallelism needs high-speed NVLink / ICI; slow inter-node links expose massive AllReduce stalls.'
    });

    function draw() {
      const fit = U.resizeCanvas(dom.canvas, 290);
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

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Layer Step (TP=' + tp + ')', 14, 12);

      drawLegendRow(
        ctx,
        [
          { label: 'Compute', color: pal.teal },
          { label: 'NVLink', color: pal.blue },
          { label: 'Slow Link', color: pal.cardinal }
        ],
        w - 14,
        21,
        pal
      );

      const leftW = 132;
      const rightW = 86;
      const plot = {
        x: leftW,
        y: 52,
        w: Math.max(100, w - leftW - rightW),
        h: Math.max(120, h - 88)
      };

      const maxMs = Math.max(2.0, computeMs + slowCommMs * 1.08);
      function xOf(ms) {
        return plot.x + U.clamp(ms / maxMs, 0, 1) * plot.w;
      }

      U.drawGrid(ctx, plot, { pal: pal, cols: 4, rows: 0, showAxes: true });

      const tracks = [
        {
          label: 'GEMM Compute',
          sub: 'Ideal (zero comm)',
          comp: computeMs,
          comm: 0,
          commColor: pal.teal,
          total: computeMs
        },
        {
          label: 'NVLink / ICI',
          sub: '900 GB/s fabric',
          comp: computeMs,
          comm: nvCommMs,
          commColor: pal.blue,
          total: computeMs + nvCommMs
        },
        {
          label: 'Ethernet / IB',
          sub: '50 GB/s cross-node',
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

      // X ticks
      ctx.font = U.FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      for (let k = 0; k <= 4; k++) {
        const v = (maxMs * k) / 4;
        ctx.textAlign = k === 0 ? 'left' : k === 4 ? 'right' : 'center';
        ctx.fillText(U.fmt(v, 1) + ' ms', plot.x + (plot.w * k) / 4, plot.y + plot.h + 8);
      }
    }

    dom.sliders.tp.input.addEventListener('input', function () {
      state.tpIdx = Math.round(parseFloat(dom.sliders.tp.input.value));
      dom.sliders.tp.valEl.textContent = 'TP = ' + TP_VALS[state.tpIdx];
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
        short: 'Frontend',
        title: 'Python / JAX / PyTorch',
        gpuTarget: 'PyTorch / Triton',
        tpuTarget: 'JAX / jax.jit',
        transform: 'y = gelu(x @ W + b)',
        detail: 'Traces tensor shapes, dtypes, and functional op graphs without running eager kernels.'
      },
      {
        id: 'ir',
        num: '02',
        short: 'Graph IR',
        title: 'HLO / Triton IR',
        gpuTarget: 'Inductor / TTIR',
        tpuTarget: 'StableHLO / HLO',
        transform: '%0 = dot(%x, %W) -> %1 = add(%0, %b) -> %2 = gelu(%1)',
        detail: 'Lowers high-level math into static SSA dataflow graphs for algebraic optimization.'
      },
      {
        id: 'fusion',
        num: '03',
        short: 'Tile & Fuse',
        title: 'Tile & Fuse Pass',
        gpuTarget: 'SRAM Tile + Fuse',
        tpuTarget: 'VMEM + MXU Fuse',
        transform: 'fused_kernel = fuse(dot, add, gelu) [in-SRAM epilogue]',
        detail: 'Keeps intermediate activations in on-chip SRAM/registers, cutting HBM traffic by Lx.'
      },
      {
        id: 'codegen',
        num: '04',
        short: 'Codegen',
        title: 'PTX/SASS or TPU VLIW',
        gpuTarget: 'PTX -> SASS',
        tpuTarget: 'TPU VLIW Bundle',
        transform: 'GPU: wgmma.mma_async  |  TPU: MXU + VPU VLIW slot',
        detail: 'Emits native tensor instructions, register schedules, and async DMA prefetching.'
      }
    ];

    const state = { activeIdx: 2, stageBoxes: [] };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: 'pointer',
      readouts: [
        { id: 'stage', label: 'Active Stage', value: '--' },
        { id: 'gpu', label: 'GPU Target', value: '--' },
        { id: 'tpu', label: 'TPU Target', value: '--' }
      ],
      caption: 'Select any compilation layer to inspect how high-level Python lowers to accelerator ISA.'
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
      const fit = U.resizeCanvas(dom.canvas, 290);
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

      const padX = 16;
      const topY = 26;
      const arrowGap = 24;
      const availW = Math.max(200, w - padX * 2);
      const boxW = (availW - arrowGap * 3) / 4;
      const boxH = 74;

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
        ctx.fillText(st.num, bx + 10, topY + 10);

        ctx.font = U.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const shortFit = ctx.measureText(st.short).width <= boxW - 20 ? st.short : st.short.slice(0, 7);
        ctx.fillText(shortFit, bx + 10, topY + 34);

        if (i < STAGES.length - 1) {
          const ax1 = bx + boxW + 4;
          const ax2 = bx + boxW + arrowGap - 4;
          const ay = topY + boxH * 0.5;
          U.drawArrow(ctx, ax1, ay, ax2, ay, i < state.activeIdx ? pal.teal : pal.axis, 2, 8);
        }
      }

      // Unified transformation inspector card below pipeline
      const cardY = topY + boxH + 26;
      const cardH = Math.max(120, h - cardY - 16);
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
      ctx.fillText(active.num + ' · ' + active.title, padX + 16, cardY + 14);

      // Monospace IR / lowering box
      const codeY = cardY + 44;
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
        { id: 'eager', label: 'Eager μs', value: '--' },
        { id: 'fused', label: 'Fused μs', value: '--' },
        { id: 'speedup', label: 'Speedup', value: '--' }
      ],
      sliders: [
        {
          id: 'ops',
          label: 'Chained ops L',
          min: 2,
          max: 10,
          step: 1,
          value: state.opChainLen,
          format: function (v) { return Math.round(v) + ' ops'; }
        }
      ],
      caption: 'Fusion collapses L kernel launches and 2L HBM passes into 1 launch and 2 HBM passes.'
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'eager', label: 'Eager' },
        { id: 'fused', label: 'Fused' }
      ],
      state.mode,
      function (id) {
        state.mode = id;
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

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Timeline (L=' + state.opChainLen + ')', 14, 12);

      drawLegendRow(
        ctx,
        [
          { label: 'Launch', color: pal.amber },
          { label: 'HBM', color: pal.cardinal },
          { label: 'Compute', color: pal.teal }
        ],
        w - 14,
        21,
        pal
      );

      const plot = {
        x: 86,
        y: 56,
        w: Math.max(120, w - 106),
        h: Math.max(120, h - 98)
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
        'Eager',
        res.eager.hbmTransfers + ' HBM',
        res.eager.stages,
        res.eager.totalUs,
        yEager,
        barH,
        state.mode === 'eager'
      );

      drawTrack(
        'Fused',
        res.fusedResult.hbmTransfers + ' HBM',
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
        title: 'Measure Roofline',
        metric: 'I vs. I*',
        target: 'Locate Ceiling',
        tool: 'Nsight Compute / XProf',
        symptom: 'Kernel stalls without knowing whether HBM bandwidth or matrix FLOP/s is limiting.',
        fix: 'Compute arithmetic intensity I and compare against chip ridge point I* = P_peak / B_HBM.',
        mfuPct: 18
      },
      {
        num: '02',
        title: 'Select Precision',
        metric: 'Dtype / Range',
        target: 'BF16 / FP8 (ML)',
        tool: 'TensorCore / MXU Stats',
        symptom: 'Running dense ML GEMMs in FP32 leaves 4x to 16x matrix throughput unused.',
        fix: 'Keep native FP64 for stiff PDEs; cast dense neural weights and activations to BF16 or FP8.',
        mfuPct: 32
      },
      {
        num: '03',
        title: 'Coalesce & Pad',
        metric: '128 B / Banks',
        target: '100% / 1-Way',
        tool: 'Memory Workload Chart',
        symptom: 'Strided global loads waste cache lines and 32-way shared-memory conflicts serialize warps.',
        fix: 'Use unit-stride contiguous access and pad shared-memory tiles (+1 word) to break bank conflicts.',
        mfuPct: 43
      },
      {
        num: '04',
        title: 'Tile & Fuse',
        metric: 'HBM Passes',
        target: '1 Fused Pass',
        tool: 'Triton / XLA HLO Dump',
        symptom: 'Unfused elementwise chains and materialized attention scores thrash off-chip HBM.',
        fix: 'Cache working tiles in SRAM (FlashAttention) and fuse op chains into a single kernel.',
        mfuPct: 53
      },
      {
        num: '05',
        title: 'Overlap Collectives',
        metric: 'Exposed Comm',
        target: '< 10% Step Time',
        tool: 'NCCL / XLA Timeline',
        symptom: 'Blocking AllReduce calls and deep pipeline bubbles leave accelerators idle.',
        fix: 'Overlap async ReduceScatter behind backward GEMMs and increase 1F1B microbatch count.',
        mfuPct: 60
      },
      {
        num: '06',
        title: 'Match Fabric',
        metric: 'Cluster MFU',
        target: '> 55% Sustained',
        tool: 'Topology + Advisor Map',
        symptom: 'Mismatched hardware stalls FP64/irregular jobs on TPUs or starves pods on slow NICs.',
        fix: 'Deploy FP64 and dynamic sparse workloads on NVLink GPUs; scale dense BF16 pods on 3D tori.',
        mfuPct: 65
      }
    ];

    const state = { step: 0, nodeHits: [] };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: 'pointer',
      readouts: [
        { id: 'step', label: 'Active Step', value: '--' },
        { id: 'metric', label: 'Key Metric', value: '--' },
        { id: 'target', label: 'Target', value: '--' }
      ],
      caption: 'Click any playbook step on the slide or above to trace bottlenecks and cumulative MFU.'
    });

    const pills = U.createPillGroup(
      dom.toolbar,
      STEPS.map(function (s, idx) { return { id: String(idx), label: s.num }; }),
      '0',
      function (id) {
        setStep(parseInt(id, 10), true);
      }
    );

    function setStep(idx, syncSlideList) {
      const clamped = U.clamp(Math.round(idx), 0, STEPS.length - 1);
      state.step = clamped;
      pills.setActive(String(clamped));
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
      const fit = U.resizeCanvas(dom.canvas, 295);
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

      const padX = 18;
      const availW = Math.max(200, w - padX * 2);

      // Step ladder row (01 .. 06)
      const ladderY = 30;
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

      // Diagnostic card (clean uniform hairline border)
      const cardY = 60;
      const gaugeBlockH = 54;
      const cardH = Math.max(120, h - cardY - gaugeBlockH - 16);

      U.drawRect(ctx, padX, cardY, availW, cardH, {
        fill: pal.surface,
        stroke: pal.border,
        lineWidth: 1.2,
        r: 2
      });

      ctx.font = U.FONT_TITLE;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const headText = cur.num + ' · ' + cur.title;
      const headW = ctx.measureText(headText).width;
      ctx.fillText(headText, padX + 16, cardY + 12);

      ctx.font = U.FONT_MONO;
      const toolW = ctx.measureText(cur.tool).width + 20;
      const sameRowTool = headW + toolW + 40 < availW;

      let textY = cardY + 46;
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
        textY = cardY + 60;
      }
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.cardinal;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Symptom:', padX + 16, textY);

      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      const symLines = wrapLines(ctx, cur.symptom, availW - 108);
      for (let i = 0; i < Math.min(2, symLines.length); i++) {
        ctx.fillText(symLines[i], padX + 98, textY + i * 20);
      }

      textY += Math.max(28, symLines.length * 20 + 10);
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.teal;
      ctx.fillText('Fix:', padX + 16, textY);

      ctx.font = U.FONT_SANS;
      ctx.fillStyle = pal.text;
      const fixLines = wrapLines(ctx, cur.fix, availW - 108);
      for (let i = 0; i < Math.min(2, fixLines.length); i++) {
        ctx.fillText(fixLines[i], padX + 98, textY + i * 20);
      }

      // Cumulative MFU Lift Gauge at bottom
      const gY = cardY + cardH + 16;
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Typical Cluster MFU After Step ' + cur.num, padX, gY);

      ctx.font = U.FONT_MONO_BOLD;
      ctx.fillStyle = pal.teal;
      ctx.textAlign = 'right';
      ctx.fillText(cur.mfuPct + '% MFU', padX + availW, gY);

      const barY = gY + 22;
      const barH = 14;
      U.drawRect(ctx, padX, barY, availW, barH, {
        fill: pal.surface2,
        stroke: pal.border,
        lineWidth: 1,
        r: 1
      });
      U.drawRect(ctx, padX, barY, (cur.mfuPct / 100) * availW, barH, {
        fill: pal.teal,
        r: 1
      });
      // 55% sustained target notch
      const tgtX = padX + 0.55 * availW;
      U.drawDashed(ctx, tgtX, barY - 3, tgtX, barY + barH + 3, pal.amber, [3, 2], 1.6);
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
   * LAB 34: 'workload-advisor-lab' (Slide 35)
   * Clean 5-axis bottleneck bar chart + GPU vs TPU architecture match bars
   * ========================================================================= */
  U.registerLab('workload-advisor-lab', function (mountEl, api) {
    const state = { workloadId: 'fp64_pde' };

    const dom = U.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'limit', label: 'Primary Limit', value: '--' },
        { id: 'gpu', label: 'GPU Score', value: '--' },
        { id: 'tpu', label: 'TPU Score', value: '--' }
      ],
      caption: 'Select a workload to inspect its 5 hardware bottlenecks and GPU vs. TPU architectural fit.'
    });

    U.createPillGroup(
      dom.toolbar,
      [
        { id: 'fp64_pde', label: 'FP64 PDE' },
        { id: 'llm_pretrain', label: 'LLM Pretrain' },
        { id: 'llm_decode', label: 'LLM Decode' },
        { id: 'moe_sparse', label: 'MoE Sparse' },
        { id: 'ml_surrogate', label: 'ML Surrogate' }
      ],
      state.workloadId,
      function (id) {
        state.workloadId = id;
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

      const res = M.adviseWorkload({ workloadId: state.workloadId });

      // Find primary bottleneck axis
      let topAxis = res.axes[0];
      let topVal = -1;
      for (let i = 0; i < res.axes.length; i++) {
        const ax = res.axes[i];
        const v = res.bottlenecks[ax.key] || 0;
        if (v > topVal) {
          topVal = v;
          topAxis = ax;
        }
      }

      dom.readouts.limit.val.textContent = topAxis.label;
      dom.readouts.gpu.val.textContent = res.gpuScore + ' / 100';
      dom.readouts.tpu.val.textContent = res.tpuScore + ' / 100';

      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(res.label, 14, 12);

      const compact = w < 520;
      const leftZoneW = compact ? w - 28 : Math.round(w * 0.62);
      const rightX = compact ? 14 : leftZoneW + 18;
      const rightW = compact ? w - 28 : Math.max(120, w - rightX - 16);

      // Left zone: 5-axis bottleneck bar chart
      const labelColW = 148;
      const scoreColW = 46;
      const barAreaX = 14 + labelColW;
      const barAreaW = Math.max(60, leftZoneW - labelColW - scoreColW);
      const topY = 48;
      const listH = compact ? Math.max(125, h * 0.56 - 20) : Math.max(150, h - 72);
      const rowH = listH / res.axes.length;
      const barH = U.clamp(rowH * 0.46, 14, 22);

      for (let i = 0; i < res.axes.length; i++) {
        const ax = res.axes[i];
        const val = res.bottlenecks[ax.key] || 0;
        const isTop = ax.key === topAxis.key;
        const midY = topY + (i + 0.5) * rowH;

        ctx.font = isTop ? U.FONT_SANS_BOLD : U.FONT_SANS;
        ctx.fillStyle = isTop ? pal.text : pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(ax.label, barAreaX - 10, midY + 0.5);

        U.drawRect(ctx, barAreaX, midY - barH * 0.5, barAreaW, barH, {
          fill: pal.surface2,
          stroke: pal.border,
          lineWidth: 1,
          r: 1
        });
        const fillW = (val / 100) * barAreaW;
        U.drawRect(ctx, barAreaX, midY - barH * 0.5, fillW, barH, {
          fill: isTop ? pal.cardinal : pal.blue,
          r: 1
        });

        ctx.font = U.FONT_MONO_BOLD;
        ctx.fillStyle = isTop ? pal.cardinal : pal.text;
        ctx.textAlign = 'left';
        ctx.fillText(String(val), barAreaX + barAreaW + 8, midY + 0.5);
      }

      if (!compact) {
        U.drawDivider(ctx, leftZoneW + 4, 44, leftZoneW + 4, h - 18, pal);
      }

      // Right zone (or lower band on narrow viewports): GPU vs TPU Match Bars
      const matchTopY = compact ? topY + listH + 14 : 48;
      ctx.font = U.FONT_SANS_BOLD;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Architecture Match', rightX, matchTopY);

      if (compact) {
        const bw = (rightW - 16) * 0.5;
        const by = matchTopY + 24;
        [
          { lbl: 'GPU', score: res.gpuScore, color: pal.teal, x: rightX },
          { lbl: 'TPU', score: res.tpuScore, color: pal.amber, x: rightX + bw + 16 }
        ].forEach(function (item) {
          ctx.font = U.FONT_SANS_BOLD;
          ctx.fillStyle = pal.text;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(item.lbl + ' ' + item.score, item.x, by);
          U.drawRect(ctx, item.x, by + 22, bw, 14, { fill: pal.surface2, stroke: pal.border, r: 1 });
          U.drawRect(ctx, item.x, by + 22, (item.score / 100) * bw, 14, { fill: item.color, r: 1 });
        });
      } else {
        const chartTop = matchTopY + 42;
        const chartH = Math.max(88, h - chartTop - 68);
        const colGap = 24;
        const colW = Math.min(64, (rightW - colGap - 16) * 0.5);
        const startX = rightX + Math.max(4, (rightW - (colW * 2 + colGap)) * 0.5);

        [
          { lbl: 'GPU', score: res.gpuScore, color: pal.teal, x: startX },
          { lbl: 'TPU', score: res.tpuScore, color: pal.amber, x: startX + colW + colGap }
        ].forEach(function (item) {
          U.drawRect(ctx, item.x, chartTop, colW, chartH, {
            fill: pal.surface2,
            stroke: pal.border,
            lineWidth: 1,
            r: 1
          });
          const fh = (item.score / 100) * chartH;
          U.drawRect(ctx, item.x, chartTop + chartH - fh, colW, fh, {
            fill: item.color,
            r: 1
          });

          ctx.font = U.FONT_MONO_BOLD;
          ctx.fillStyle = pal.text;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(String(item.score), item.x + colW * 0.5, chartTop + chartH - fh - 4);

          ctx.font = U.FONT_SANS_BOLD;
          ctx.fillStyle = pal.text;
          ctx.textBaseline = 'top';
          ctx.fillText(item.lbl, item.x + colW * 0.5, chartTop + chartH + 8);
        });

        const SHORT_HW = {
          fp64_pde: 'H100 / A100',
          llm_pretrain: 'TPU v5p / H100',
          llm_decode: 'B200 / H100',
          moe_sparse: 'B200 NVL72',
          ml_surrogate: 'H100 / TPU v5p'
        };
        const badgeText = SHORT_HW[state.workloadId] || res.recommended;
        U.drawLabelPill(ctx, badgeText, rightX + rightW * 0.5, h - 20, pal, {
          font: U.FONT_MONO,
          border: res.gpuScore >= res.tpuScore ? pal.teal : pal.amber,
          color: pal.text,
          bg: pal.surface,
          clampTo: { x: rightX - 4, y: h - 38, w: rightW + 8, h: 34 }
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
})();
