/* ==========================================================================
   discretization-labs.js
   Interactive HTML5 Canvas Labs for FDM vs. FVM vs. FEM:
     Overview, Part I (Methods), Part II (Properties), and Comparison Arena.

   Registers all 9 labs via window.EduDeck.registerLab(labId, factoryFn):
     1. hero-three-views
     2. model-bvp-lab
     3. fdm-taylor-lab
     4. fvm-flux-lab
     5. fem-basis-lab
     6. geometry-mesh-lab
     7. discontinuity-lab
     8. convergence-rate-lab
     9. discretization-arena-lab

   Dependencies: window.EduDeck.LabKit, window.DiscretizationKernels.
   Strict >= 15px canvas typography floor (LabKit.FONTS.*).
   ========================================================================== */
(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const LK = EduDeck.LabKit;
  const F = LK.FONTS;

  function DK() {
    return window.DiscretizationKernels;
  }

  function palOf(api) {
    if (api && typeof api.getPalette === 'function') return api.getPalette();
    return EduDeck.getThemePalette ? EduDeck.getThemePalette() : {};
  }

  function drawFitted(ctx, text, x, y, maxW) {
    if (LK && typeof LK.drawFittedText === 'function') {
      return LK.drawFittedText(ctx, text, x, y, maxW);
    }
    const s = String(text || '');
    if (maxW > 0 && ctx.measureText(s).width > maxW) {
      ctx.fillText(s, x, y, maxW);
    } else {
      ctx.fillText(s, x, y);
    }
  }

  function prefersReducedMotion() {
    return typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function fmtFixed(v, digits) {
    if (!Number.isFinite(v)) return 'N/A';
    const d = digits === undefined ? 2 : digits;
    const eps = 0.5 * Math.pow(10, -d);
    const clean = Math.abs(v) < eps ? 0 : v;
    return clean.toFixed(d);
  }

  function fmtRes(v) {
    if (!Number.isFinite(v)) return 'N/A';
    const av = Math.abs(v);
    if (av < 1e-13) return '0.00e+0';
    return av.toExponential(2);
  }

  function fmtErr(v) {
    if (!Number.isFinite(v)) return 'N/A';
    const av = Math.abs(v);
    if (av < 1e-13) return '0.00e+0';
    if (av >= 1e-2 && av < 100) return av.toFixed(4);
    return av.toExponential(2);
  }

  function fmtFlux(v) {
    if (!Number.isFinite(v)) return 'N/A';
    const av = Math.abs(v);
    if (av < 1e-13) return '0.000';
    if (av >= 1e-2 && av < 1e3) return v.toFixed(3);
    return v.toExponential(2);
  }

  function fmtSuper10(exp) {
    const supMap = {
      '-': '\u207b',
      '0': '\u2070',
      '1': '\u00b9',
      '2': '\u00b2',
      '3': '\u00b3',
      '4': '\u2074',
      '5': '\u2075',
      '6': '\u2076',
      '7': '\u2077',
      '8': '\u2078',
      '9': '\u2079'
    };
    const s = String(Math.round(exp));
    let out = '10';
    for (let i = 0; i < s.length; i++) {
      out += supMap[s[i]] || s[i];
    }
    return out;
  }

  function fmtSlopeInfo(methodInfo) {
    if (!methodInfo) return 'N/A';
    if (methodInfo.exact || methodInfo.p === null || !Number.isFinite(methodInfo.p)) {
      return methodInfo.exact ? 'exact' : 'N/A';
    }
    return fmtFixed(methodInfo.p, 2);
  }

  function sampleExactCurve(caseName, params, nPts) {
    const ker = DK();
    const count = nPts || 200;
    const pts = new Array(count + 1);
    for (let i = 0; i <= count; i++) {
      const x = i / count;
      pts[i] = { x: x, y: ker.evalExact(caseName, x, params).u };
    }
    return pts;
  }

  function drawTopLegend(ctx, x, y, availW, items, pal) {
    if (!items || !items.length) return 0;
    ctx.save();
    ctx.font = F.sans;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const rowH = 24;
    const gapX = 16;
    const swatchW = 18;
    const layouts = [];
    let rowX = 0;
    let rowIdx = 0;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const w = swatchW + 7 + ctx.measureText(it.label).width;
      if (rowX > 0 && rowX + w > availW) {
        rowIdx += 1;
        rowX = 0;
      }
      layouts.push({ item: it, x: rowX, row: rowIdx });
      rowX += w + gapX;
    }

    for (let i = 0; i < layouts.length; i++) {
      const entry = layouts[i];
      const it = entry.item;
      const lx = x + entry.x;
      const ly = y + entry.row * rowH + 11;

      ctx.save();
      if (it.kind === 'bar' || it.kind === 'swatch') {
        if (it.bg) {
          ctx.fillStyle = it.bg;
          ctx.fillRect(lx + 2, ly - 6, 13, 12);
        }
        ctx.fillStyle = it.fill || LK.withAlpha(it.color, 0.30);
        ctx.strokeStyle = it.stroke || it.color;
        ctx.lineWidth = it.strokeWidth !== undefined ? it.strokeWidth : 1.6;
        ctx.fillRect(lx + 2, ly - 6, 13, 12);
        ctx.strokeRect(lx + 2, ly - 6, 13, 12);
      } else if (it.kind === 'dot') {
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.arc(lx + 9, ly, 4.5, 0, Math.PI * 2);
        ctx.fill();
        if (it.ring) {
          ctx.strokeStyle = it.ring;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(lx + 9, ly, 6.8, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = it.color;
        ctx.lineWidth = it.lw || 2.2;
        if (it.dash) ctx.setLineDash(it.dash);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + swatchW, ly);
        ctx.stroke();
        ctx.setLineDash([]);
        if (it.marker) {
          drawMarker(ctx, lx + swatchW * 0.5, ly, it.marker, it.color, 4);
        }
      }
      ctx.restore();

      ctx.fillStyle = pal.text || '#ECE8DF';
      ctx.fillText(it.label, lx + swatchW + 7, ly);
    }

    ctx.restore();
    return (rowIdx + 1) * rowH;
  }

  function measureLegendHeight(ctx, availW, items) {
    if (!items || !items.length) return 0;
    ctx.save();
    ctx.font = F.sans;
    let rowX = 0;
    let rows = 1;
    const gapX = 16;
    const swatchW = 18;
    for (let i = 0; i < items.length; i++) {
      const w = swatchW + 7 + ctx.measureText(items[i].label).width;
      if (rowX > 0 && rowX + w > availW) {
        rows += 1;
        rowX = 0;
      }
      rowX += w + gapX;
    }
    ctx.restore();
    return rows * 24;
  }

  function drawMarker(ctx, x, y, shape, color, r) {
    const rad = r || 4.2;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    if (shape === 'square') {
      ctx.rect(x - rad * 0.85, y - rad * 0.85, rad * 1.7, rad * 1.7);
    } else if (shape === 'diamond') {
      ctx.moveTo(x, y - rad * 1.15);
      ctx.lineTo(x + rad * 1.15, y);
      ctx.lineTo(x, y + rad * 1.15);
      ctx.lineTo(x - rad * 1.15, y);
      ctx.closePath();
    } else if (shape === 'triangle') {
      ctx.moveTo(x, y - rad * 1.15);
      ctx.lineTo(x + rad * 1.05, y + rad * 0.85);
      ctx.lineTo(x - rad * 1.05, y + rad * 0.85);
      ctx.closePath();
    } else {
      ctx.arc(x, y, rad, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  function drawPillTag(ctx, text, x, y, color, pal, align, maxW) {
    ctx.save();
    ctx.font = F.mono;
    const padX = 8;
    const h = 24;
    const rawW = ctx.measureText(text).width;
    const textMaxW = (maxW && maxW > padX * 2 + 12) ? (maxW - padX * 2) : 0;
    const tw = textMaxW > 0 ? Math.min(rawW, textMaxW) : rawW;
    const bw = tw + padX * 2;
    let bx = x;
    if (align === 'center') bx = x - bw * 0.5;
    else if (align === 'right') bx = x - bw;
    const by = y - h * 0.5;

    ctx.fillStyle = LK.withAlpha(pal.canvasBg || pal.bg || '#111110', 0.90);
    ctx.strokeStyle = LK.withAlpha(color, 0.55);
    ctx.lineWidth = 1.2;
    ctx.fillRect(bx, by, bw, h);
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, h - 1);

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawFitted(ctx, text, bx + bw * 0.5, y, textMaxW);
    ctx.restore();
  }

  function drawPolyline(ctx, xs, ys, toX, toY, color, lw, dash) {
    if (!xs || !xs.length) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2.2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    for (let i = 0; i < xs.length; i++) {
      const px = toX(xs[i]);
      const py = toY(ys[i]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawExactCurve(ctx, pts, toX, toY, pal, opts) {
    const o = opts || {};
    ctx.save();
    ctx.strokeStyle = o.color || LK.withAlpha(pal.inkStrong || pal.text || '#F5F2EB', o.alpha !== undefined ? o.alpha : 0.78);
    ctx.lineWidth = o.lw || 2.0;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (o.dash !== false) {
      ctx.setLineDash(o.dash || [6, 4]);
    }
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const px = toX(pts[i].x);
      const py = toY(pts[i].y);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function computeYAxisPadding(ctx, yLabels, hasYTitle) {
    ctx.save();
    ctx.font = F.mono;
    let maxW = 28;
    for (let i = 0; i < yLabels.length; i++) {
      const w = ctx.measureText(String(yLabels[i])).width;
      if (w > maxW) maxW = w;
    }
    ctx.restore();
    const yLabelOffset = Math.ceil(maxW) + 18;
    const padL = hasYTitle ? yLabelOffset + 22 : Math.ceil(maxW) + 18;
    return { padL: Math.max(58, padL), yLabelOffset: yLabelOffset };
  }

  function checkMonotone(vals, caseName) {
    if (!vals || vals.length < 2) return true;
    const tol = 1e-6;
    if (caseName === 'smooth') {
      let minV = Infinity;
      let maxV = -Infinity;
      let turns = 0;
      let prevDir = 0;
      for (let i = 0; i < vals.length; i++) {
        if (vals[i] < minV) minV = vals[i];
        if (vals[i] > maxV) maxV = vals[i];
        if (i > 0) {
          const diff = vals[i] - vals[i - 1];
          const dir = diff > tol ? 1 : (diff < -tol ? -1 : 0);
          if (dir !== 0 && prevDir !== 0 && dir !== prevDir) turns += 1;
          if (dir !== 0) prevDir = dir;
        }
      }
      return minV >= -1e-4 && maxV <= 1.05 && turns <= 1;
    }
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] < -tol || vals[i] > 1 + tol) return false;
      if (i > 0 && vals[i] < vals[i - 1] - tol) return false;
    }
    return true;
  }

  /* ========================================================================
     LAB 1: hero-three-views
     Ambient continuum profile overlaid simultaneously with FDM discrete grid
     nodes & stems (amber), FVM translucent cell-average bars (teal), and FEM
     piecewise linear hat segments (cardinal). Pointer X adjusts N in [4..16].
     ======================================================================== */
  EduDeck.registerLab('hero-three-views', function (mountEl, api) {
    mountEl.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.cursor = 'default';
    mountEl.appendChild(canvas);

    const ker = DK();
    const exactPts = sampleExactCurve('smooth', {}, 180);

    /* Precompute real FDM, FVM, FEM solutions for N = 4..16 */
    const cache = {};
    for (let n = 4; n <= 16; n++) {
      cache[n] = {
        fdm: ker.solveFDM('smooth', n),
        fvm: ker.solveFVM('smooth', n),
        fem: ker.solveFEM('smooth', n, { order: 1 })
      };
    }

    const reduced = prefersReducedMotion();
    const state = {
      w: 0,
      h: 0,
      ctx: null,
      pointerActive: false,
      ptrX: 0.42,
      smoothX: 0.42,
      time: 0,
      visible: true
    };

    function resize() {
      const fitted = LK.fitCanvas(canvas, 360);
      state.ctx = fitted.ctx;
      state.w = fitted.w;
      state.h = fitted.h;
    }

    const slideEl = mountEl.closest('.slide') || mountEl;
    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0) return;
      state.ptrX = LK.clamp((e.clientX - rect.left) / rect.width, 0, 1);
      state.pointerActive = true;
      if (reduced) {
        state.smoothX = state.ptrX;
        draw(palOf(api));
      }
    }
    function onPointerLeave() {
      state.pointerActive = false;
    }
    slideEl.addEventListener('pointermove', onPointerMove, { passive: true });
    slideEl.addEventListener('pointerleave', onPointerLeave, { passive: true });

    function draw(pal) {
      const p = pal || palOf(api);
      const ctx = state.ctx;
      const w = state.w;
      const h = state.h;
      if (!ctx || w < 10 || h < 10) return;

      const isLight = p.theme === 'light';
      ctx.save();
      ctx.fillStyle = p.bg || '#141413';
      ctx.fillRect(0, 0, w, h);

      /* Subtle Swiss architectural drafting grid */
      const gridStep = Math.max(38, Math.round(Math.min(w, h) / 13));
      ctx.strokeStyle = p.grid || 'rgba(236, 232, 224, 0.05)';
      ctx.lineWidth = 1;
      for (let gx = gridStep; gx < w; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx + 0.5, 0);
        ctx.lineTo(gx + 0.5, h);
        ctx.stroke();
      }
      for (let gy = gridStep; gy < h; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy + 0.5);
        ctx.lineTo(w, gy + 0.5);
        ctx.stroke();
      }

      /* Position stage on right two-thirds on desktop so left hero typography breathes */
      const isCompact = w < 760;
      const box = {
        x: isCompact ? w * 0.08 : w * 0.36,
        y: h * 0.17,
        w: isCompact ? w * 0.84 : w * 0.58,
        h: h * 0.62
      };

      const rawN = LK.lerp(4, 16, LK.clamp(state.smoothX, 0, 1));
      const N = Math.round(LK.clamp(rawN, 4, 16));
      const entry = cache[N];
      const fdm = entry.fdm;
      const fvm = entry.fvm;
      const fem = entry.fem;

      const breathe = reduced ? 0 : 0.018 * Math.sin(state.time * 1.15);
      const yScale = 1 + breathe;
      const toX = function (vx) { return box.x + vx * box.w; };
      const toY = function (vy) { return box.y + box.h - (vy * yScale / 1.16) * box.h; };
      const baseY = toY(0);

      /* Subtle stage frame and baseline */
      ctx.strokeStyle = LK.withAlpha(p.borderStrong || p.axis, isLight ? 0.55 : 0.42);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(box.x, baseY + 0.5);
      ctx.lineTo(box.x + box.w, baseY + 0.5);
      ctx.stroke();

      /* Subtle FEM triangular hat basis echoes along baseline */
      const hatH = box.h * 0.16;
      ctx.save();
      ctx.strokeStyle = LK.withAlpha(p.cardinal || '#D14D41', isLight ? 0.16 : 0.20);
      ctx.lineWidth = 1.1;
      for (let j = 1; j < N; j++) {
        ctx.beginPath();
        ctx.moveTo(toX((j - 1) / N), baseY);
        ctx.lineTo(toX(j / N), baseY - hatH);
        ctx.lineTo(toX((j + 1) / N), baseY);
        ctx.stroke();
      }
      ctx.restore();

      /* 1. FVM translucent control-volume cell-average bars (teal) */
      const pulsePhase = reduced ? -1 : ((state.time * 0.22) % 1);
      for (let i = 0; i < N; i++) {
        const x0 = toX(fvm.faces[i]);
        const x1 = toX(fvm.faces[i + 1]);
        const topY = toY(fvm.u[i]);
        const dist = pulsePhase < 0 ? 1 : Math.abs(fvm.centers[i] - pulsePhase);
        const glow = pulsePhase < 0 ? 0 : Math.exp(-dist * dist * 28);
        const fillAlpha = (isLight ? 0.13 : 0.16) + glow * (isLight ? 0.12 : 0.14);

        ctx.fillStyle = LK.withAlpha(p.teal || '#52A391', fillAlpha);
        ctx.fillRect(x0 + 1, topY, Math.max(1, x1 - x0 - 2), baseY - topY);

        ctx.strokeStyle = LK.withAlpha(p.teal || '#52A391', isLight ? 0.58 : 0.68);
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x0 + 1, topY, Math.max(1, x1 - x0 - 2), baseY - topY);

        /* Emphasize top cell-average cap */
        ctx.strokeStyle = p.teal || '#52A391';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x0 + 1, topY);
        ctx.lineTo(x1 - 1, topY);
        ctx.stroke();
      }

      /* 2. FEM continuous piecewise linear segments (cardinal) */
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(toX(fem.nodes[0]), baseY);
      for (let k = 0; k < fem.nodes.length; k++) {
        ctx.lineTo(toX(fem.nodes[k]), toY(fem.u[k]));
      }
      ctx.lineTo(toX(fem.nodes[fem.nodes.length - 1]), baseY);
      ctx.closePath();
      ctx.fillStyle = LK.withAlpha(p.cardinal || '#D14D41', isLight ? 0.07 : 0.10);
      ctx.fill();

      ctx.strokeStyle = LK.withAlpha(p.cardinal || '#D14D41', isLight ? 0.85 : 0.90);
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let k = 0; k < fem.nodes.length; k++) {
        const fx = toX(fem.nodes[k]);
        const fy = toY(fem.u[k]);
        if (k === 0) ctx.moveTo(fx, fy);
        else ctx.lineTo(fx, fy);
      }
      ctx.stroke();
      ctx.restore();

      /* 3. Smooth continuum profile u(x) */
      ctx.save();
      ctx.strokeStyle = LK.withAlpha(p.inkStrong || p.text || '#F5F2EB', isLight ? 0.78 : 0.82);
      ctx.lineWidth = 1.9;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      for (let i = 0; i < exactPts.length; i++) {
        const ex = toX(exactPts[i].x);
        const ey = toY(exactPts[i].y);
        if (i === 0) ctx.moveTo(ex, ey);
        else ctx.lineTo(ex, ey);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      /* 4. FDM discrete grid nodes & vertical stems (amber) */
      for (let i = 0; i < fdm.xs.length; i++) {
        const nx = toX(fdm.xs[i]);
        const ny = toY(fdm.u[i]);
        const dist = pulsePhase < 0 ? 1 : Math.abs(fdm.xs[i] - pulsePhase);
        const glow = pulsePhase < 0 ? 0 : Math.exp(-dist * dist * 30);

        ctx.strokeStyle = LK.withAlpha(p.amber || '#D49B38', isLight ? 0.45 : 0.52);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(nx, baseY);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        if (glow > 0.12) {
          ctx.fillStyle = LK.withAlpha(p.amber || '#D49B38', 0.28 * glow);
          ctx.beginPath();
          ctx.arc(nx, ny, 10, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = p.bg || '#141413';
        ctx.beginPath();
        ctx.arc(nx, ny, 5.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = p.amber || '#D49B38';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(nx, ny, 5.2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = p.amber || '#D49B38';
        ctx.beginPath();
        ctx.arc(nx, ny, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Clean Swiss-editorial bottom-right key & live N readout (>= 15px) */
      const legendItems = [
        { label: 'FDM nodes', color: p.amber || '#D49B38', kind: 'dot' },
        { label: 'FVM cells', color: p.teal || '#52A391', kind: 'bar' },
        { label: 'FEM hats', color: p.cardinal || '#D14D41', lw: 2.6 },
        { label: 'N = ' + N, color: p.inkStrong || p.text || '#F5F2EB', dash: [6, 4], lw: 1.8 }
      ];
      const keyH = measureLegendHeight(ctx, box.w, legendItems);
      const keyTop = Math.min(h - keyH - 12, baseY + 20);
      drawTopLegend(ctx, box.x, keyTop, box.w, legendItems, p);

      ctx.restore();
    }

    resize();
    draw(palOf(api));

    const stopLoop = reduced
      ? null
      : api.registerAnimationLoop(function (dt) {
        if (!state.visible) return;
        state.time += dt;
        const targetX = state.pointerActive
          ? state.ptrX
          : (0.48 + 0.36 * Math.sin(state.time * 0.42));
        const rate = Math.min(1, dt * 6.0);
        state.smoothX += (targetX - state.smoothX) * rate;
        draw(palOf(api));
      });

    return {
      onResize: function () {
        resize();
        draw(palOf(api));
      },
      onThemeChange: function (pal) {
        draw(pal);
      },
      onSlideEnter: function () {
        state.visible = true;
        resize();
        draw(palOf(api));
      },
      onSlideLeave: function () {
        state.visible = false;
      },
      destroy: function () {
        if (typeof stopLoop === 'function') stopLoop();
        slideEl.removeEventListener('pointermove', onPointerMove);
        slideEl.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  });

  /* ========================================================================
     LAB 2: model-bvp-lab
     1D Conservation Law & Peclet Layer Explorer:
     Strong (pointwise tangent & stencil), Integral (CV flux balance),
     and Weak (compact-support test function v(x)).
     ======================================================================== */
  EduDeck.registerLab('model-bvp-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 290,
      ariaLabel: '1D conservation law strong, integral, and weak form explorer'
    });

    const state = {
      form: 'Strong',
      pe: 12
    };

    LK.addSegControl(shell.toolbar, {
      style: 'pills',
      ariaLabel: 'Form',
      value: state.form,
      options: ['Strong', 'Integral', 'Weak'],
      onChange: function (v) {
        state.form = v;
        render();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'P\u00e9clet Pe',
      min: 0,
      max: 40,
      step: 2,
      value: state.pe,
      width: 170,
      onInput: function (v) {
        state.pe = v;
        render();
      }
    });

    function render(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 290);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 20 || h < 20) return;

      LK.clearCanvas(ctx, w, h, p);

      const ker = DK();
      const params = { pe: state.pe };
      const exactPts = sampleExactCurve('layer', params, 200);
      const endState = ker.evalExact('layer', 1, params);
      const isLight = p.theme === 'light';

      const legendItems = [{ label: 'Exact u(x)', color: p.blue || '#6B96C2', lw: 2.6 }];
      if (state.form === 'Strong') {
        legendItems.push({ label: 'Tangent slope', color: p.cardinal || '#D14D41', lw: 2.4 });
        legendItems.push({ label: 'Stencil x\u2080', color: p.amber || '#D49B38', kind: 'dot' });
      } else if (state.form === 'Integral') {
        legendItems.push({ label: 'Control vol. V', color: p.teal || '#52A391', kind: 'bar' });
        legendItems.push({ label: 'Face flux q', color: p.cardinal || '#D14D41', lw: 2.4 });
      } else {
        legendItems.push({ label: 'Test v(x)', color: p.cardinal || '#D14D41', kind: 'bar' });
        legendItems.push({ label: 'Weighted u\u00b7v', color: p.amber || '#D49B38', kind: 'bar' });
      }

      const yPad = computeYAxisPadding(ctx, ['0.00', '0.50', '1.00'], true);
      const padL = yPad.padL;
      const padR = 20;
      const legendH = measureLegendHeight(ctx, Math.max(120, w - padL - padR), legendItems);
      const padT = 10 + legendH + 8;
      const padB = 50;

      drawTopLegend(ctx, padL, 10, Math.max(120, w - padL - padR), legendItems, p);

      const plotRect = {
        x: padL,
        y: padT,
        w: Math.max(60, w - padL - padR),
        h: Math.max(60, h - padT - padB)
      };

      const xPad = 0.025;
      const axes = LK.drawAxesFrame(ctx, plotRect, p, {
        xMin: -xPad,
        xMax: 1 + xPad,
        yMin: -0.04,
        yMax: 1.12,
        xTicks: [0, 0.25, 0.5, 0.75, 1],
        yTicks: [0, 0.25, 0.5, 0.75, 1],
        xFormat: function (v) { return fmtFixed(v, 2); },
        yFormat: function (v) { return fmtFixed(v, 2); },
        xLabel: 'Position x',
        yLabel: 'Field u(x)',
        yLabelOffset: yPad.yLabelOffset
      });
      const toX = axes.toX;
      const toY = axes.toY;

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      if (state.form === 'Integral') {
        const xL = 0.38;
        const xR = 0.62;
        const pxL = toX(xL);
        const pxR = toX(xR);
        const baseY = toY(0);

        /* Shade control volume region under u(x) */
        ctx.fillStyle = LK.withAlpha(p.teal || '#52A391', isLight ? 0.16 : 0.20);
        ctx.beginPath();
        ctx.moveTo(pxL, baseY);
        for (let s = 0; s <= 40; s++) {
          const xs = LK.lerp(xL, xR, s / 40);
          ctx.lineTo(toX(xs), toY(ker.evalExact('layer', xs, params).u));
        }
        ctx.lineTo(pxR, baseY);
        ctx.closePath();
        ctx.fill();

        /* Vertical control volume faces */
        ctx.strokeStyle = p.teal || '#52A391';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(pxL, plotRect.y + 8);
        ctx.lineTo(pxL, baseY);
        ctx.moveTo(pxR, plotRect.y + 8);
        ctx.lineTo(pxR, baseY);
        ctx.stroke();
        ctx.setLineDash([]);

        /* Baseline bracket for V */
        ctx.strokeStyle = p.teal || '#52A391';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(pxL, baseY - 2);
        ctx.lineTo(pxR, baseY - 2);
        ctx.stroke();
      } else if (state.form === 'Weak') {
        const aSup = 0.24;
        const bSup = 0.84;
        const evalV = function (x) {
          if (x <= aSup || x >= bSup) return 0;
          const s = Math.sin(Math.PI * (x - aSup) / (bSup - aSup));
          return 0.62 * s * s;
        };
        const baseY = toY(0);

        /* Shaded test function v(x) */
        ctx.fillStyle = LK.withAlpha(p.cardinal || '#D14D41', isLight ? 0.13 : 0.17);
        ctx.beginPath();
        ctx.moveTo(toX(aSup), baseY);
        for (let s = 0; s <= 80; s++) {
          const xs = LK.lerp(aSup, bSup, s / 80);
          ctx.lineTo(toX(xs), toY(evalV(xs)));
        }
        ctx.lineTo(toX(bSup), baseY);
        ctx.closePath();
        ctx.fill();

        /* Shaded weighted product u(x)*v(x) */
        ctx.fillStyle = LK.withAlpha(p.amber || '#D49B38', isLight ? 0.22 : 0.26);
        ctx.beginPath();
        ctx.moveTo(toX(aSup), baseY);
        for (let s = 0; s <= 80; s++) {
          const xs = LK.lerp(aSup, bSup, s / 80);
          const uv = ker.evalExact('layer', xs, params).u * evalV(xs);
          ctx.lineTo(toX(xs), toY(uv));
        }
        ctx.lineTo(toX(bSup), baseY);
        ctx.closePath();
        ctx.fill();

        /* Crisp test function stroke */
        ctx.strokeStyle = p.cardinal || '#D14D41';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let s = 0; s <= 80; s++) {
          const xs = LK.lerp(aSup, bSup, s / 80);
          const vx = toX(xs);
          const vy = toY(evalV(xs));
          if (s === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.stroke();
      }

      /* Main continuum solution u(x) */
      drawExactCurve(ctx, exactPts, toX, toY, p, {
        color: p.blue || '#6B96C2',
        lw: 2.8,
        dash: false
      });

      /* Boundary condition anchors */
      const bcs = [[0, 0], [1, 1]];
      for (let i = 0; i < bcs.length; i++) {
        ctx.fillStyle = p.canvasBg || '#111110';
        ctx.beginPath();
        ctx.arc(toX(bcs[i][0]), toY(bcs[i][1]), 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.blue || '#6B96C2';
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }

      /* Form-specific overlays drawn cleanly on top */
      if (state.form === 'Strong') {
        const x0 = 0.65;
        const st0 = ker.evalExact('layer', x0, params);
        const hTick = 0.08;
        const px0 = toX(x0);
        const py0 = toY(st0.u);

        /* Vertical dashed drop to x0 */
        ctx.strokeStyle = LK.withAlpha(p.amber || '#D49B38', 0.65);
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px0, py0);
        ctx.lineTo(px0, toY(0));
        ctx.stroke();
        ctx.setLineDash([]);

        /* Stencil neighbor ticks at x0 - h, x0, x0 + h */
        const stencilXs = [x0 - hTick, x0, x0 + hTick];
        for (let i = 0; i < stencilXs.length; i++) {
          const sx = stencilXs[i];
          const sy = ker.evalExact('layer', sx, params).u;
          const isCtr = i === 1;
          ctx.strokeStyle = p.amber || '#D49B38';
          ctx.lineWidth = isCtr ? 2.2 : 1.6;
          ctx.beginPath();
          ctx.moveTo(toX(sx), toY(0));
          ctx.lineTo(toX(sx), toY(0) - (isCtr ? 10 : 7));
          ctx.stroke();

          ctx.fillStyle = isCtr ? (p.amber || '#D49B38') : LK.withAlpha(p.amber || '#D49B38', 0.85);
          ctx.beginPath();
          ctx.arc(toX(sx), toY(sy), isCtr ? 5.5 : 3.6, 0, Math.PI * 2);
          ctx.fill();
        }

        /* Exact tangent line at x0 */
        const span = 0.14;
        const tx1 = x0 - span;
        const ty1 = st0.u - st0.du * span;
        const tx2 = x0 + span;
        const ty2 = st0.u + st0.du * span;
        ctx.strokeStyle = p.cardinal || '#D14D41';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(toX(tx1), toY(ty1));
        ctx.lineTo(toX(tx2), toY(ty2));
        ctx.stroke();

        drawPillTag(ctx, "-k u'' + a u' = 0 (x\u2080=0.65)", plotRect.x + 12, plotRect.y + 22, p.amber || '#D49B38', p, 'left', plotRect.w - 24);
      } else if (state.form === 'Integral') {
        const xL = 0.38;
        const xR = 0.62;
        const pxL = toX(xL);
        const pxR = toX(xR);
        const arrowY = Math.max(plotRect.y + 66, toY(0.68));
        const arrowLen = Math.max(22, Math.min(40, (pxR - pxL) * 0.40));

        /* Exact flux q = a*u - k*u' is negative (diffusive flux dominates right-to-left) */
        LK.drawArrow(ctx, pxL + arrowLen * 0.45, arrowY, pxL - arrowLen * 0.55, arrowY, p.cardinal || '#D14D41', 2.6, 10);
        LK.drawArrow(ctx, pxR + arrowLen * 0.45, arrowY, pxR - arrowLen * 0.55, arrowY, p.cardinal || '#D14D41', 2.6, 10);

        /* Crisp non-overlapping face labels positioned cleanly above u(x) and below pill */
        ctx.font = F.mono;
        ctx.fillStyle = p.cardinal || '#D14D41';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText('q(x_L)', Math.max(plotRect.x + 56, pxL - 8), arrowY - 10);

        ctx.textAlign = 'center';
        ctx.fillText('q(x_R)', pxR, arrowY - 10);

        ctx.fillStyle = p.teal || '#52A391';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('V', (pxL + pxR) * 0.5, toY(0) - 8);

        drawPillTag(ctx, 'q(x_R) = q(x_L)', plotRect.x + 12, plotRect.y + 22, p.teal || '#52A391', p, 'left', plotRect.w - 24);
      } else {
        /* Weak form labels placed cleanly above bump peak */
        const peakX = toX(0.54);
        const peakY = toY(0.62);
        const uAtPeak = ker.evalExact('layer', 0.54, params).u;
        const lblX = Math.abs(uAtPeak - 0.62) < 0.14 ? toX(0.36) : peakX;
        const lblY = Math.abs(uAtPeak - 0.62) < 0.14 ? toY(0.44) - 10 : peakY - 10;

        ctx.font = F.mono;
        ctx.fillStyle = p.cardinal || '#D14D41';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('v(x)', lblX, Math.max(plotRect.y + 42, lblY));

        drawPillTag(ctx, "\u222b (k u' v' + a u' v) dx = 0", plotRect.x + 12, plotRect.y + 22, p.cardinal || '#D14D41', p, 'left', plotRect.w - 24);
      }

      ctx.restore();

      shell.setReadout([
        { key: 'P\u00e9clet Pe', val: String(state.pe) },
        { key: "Slope u'(1)", val: fmtFixed(endState.du, 2) },
        { key: 'Constant flux q', val: fmtFlux(endState.flux) }
      ]);
    }

    render();

    return {
      onResize: function () { render(palOf(api)); },
      onThemeChange: function (pal) { render(pal); },
      onSlideEnter: function () { render(palOf(api)); }
    };
  });

  /* ========================================================================
     LAB 3: fdm-taylor-lab
     FDM Stencil & Truncation Error Lab:
     Central O(h^2) oscillations when Pe_h > 2 vs. monotone Upwind O(h).
     ======================================================================== */
  EduDeck.registerLab('fdm-taylor-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 290,
      ariaLabel: 'Finite Difference central vs upwind stencil comparison'
    });

    const state = {
      scheme: 'central',
      N: 10,
      pe: 28
    };

    LK.addSegControl(shell.toolbar, {
      style: 'pills',
      ariaLabel: 'Stencil',
      value: state.scheme,
      options: [
        { value: 'central', label: 'Central O(h\u00b2)' },
        { value: 'upwind', label: 'Upwind O(h)' }
      ],
      onChange: function (v) {
        state.scheme = v;
        render();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Nodes N',
      min: 6,
      max: 40,
      step: 2,
      value: state.N,
      width: 140,
      onInput: function (v) {
        state.N = v;
        render();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Pe',
      min: 0,
      max: 40,
      step: 2,
      value: state.pe,
      width: 135,
      onInput: function (v) {
        state.pe = v;
        render();
      }
    });

    function render(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 290);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 20 || h < 20) return;

      LK.clearCanvas(ctx, w, h, p);

      const ker = DK();
      const res = ker.solveFDM('layer', state.N, { pe: state.pe, scheme: state.scheme });
      const exactPts = sampleExactCurve('layer', { pe: state.pe }, 200);
      const peH = Math.abs(state.pe) / state.N;

      /* Identify nodes exhibiting non-monotone wiggles or overshoot/undershoot */
      const oscFlags = new Array(res.u.length).fill(false);
      let anyOsc = false;
      for (let i = 1; i < res.u.length - 1; i++) {
        const ui = res.u[i];
        const outBounds = ui < -1e-6 || ui > 1 + 1e-6;
        const slopeFlip = state.pe >= 0 && (ui < res.u[i - 1] - 1e-6 || ui > res.u[i + 1] + 1e-6);
        if (outBounds || slopeFlip) {
          oscFlags[i] = true;
          anyOsc = true;
        }
      }
      const isOsc = anyOsc || (state.scheme === 'central' && peH > 2 + 1e-9);

      /* Auto-range Y so negative undershoots are always clearly visible */
      let minU = 0;
      let maxU = 1;
      for (let i = 0; i < res.u.length; i++) {
        if (res.u[i] < minU) minU = res.u[i];
        if (res.u[i] > maxU) maxU = res.u[i];
      }
      const spanU = Math.max(1, maxU - minU);
      const yMin = minU < -1e-4 ? Math.max(-1.6, Math.floor((minU - 0.1 * spanU) * 10) / 10) : -0.05;
      const yMax = Math.min(2.2, Math.max(1.10, Math.ceil((maxU + 0.1 * spanU) * 10) / 10));

      const lineColor = state.scheme === 'central' ? (p.amber || '#D49B38') : (p.teal || '#52A391');
      const legendItems = [
        { label: 'Exact u(x)', color: p.inkStrong || p.text || '#F5F2EB', dash: [6, 4], lw: 2.0 },
        {
          label: state.scheme === 'central' ? 'Central FDM' : 'Upwind FDM',
          color: lineColor,
          lw: 2.4,
          marker: 'circle'
        }
      ];
      if (isOsc) {
        legendItems.push({ label: 'Oscillating node', color: p.cardinal || '#D14D41', kind: 'dot', ring: p.cardinal || '#D14D41' });
      }

      const yPad = computeYAxisPadding(ctx, [fmtFixed(yMin, 1), fmtFixed(yMax, 1), '-0.5'], true);
      const padL = yPad.padL;
      const padR = 20;
      const legendH = measureLegendHeight(ctx, Math.max(120, w - padL - padR), legendItems);
      const padT = 10 + legendH + 8;
      const padB = 50;

      drawTopLegend(ctx, padL, 10, Math.max(120, w - padL - padR), legendItems, p);

      const plotRect = {
        x: padL,
        y: padT,
        w: Math.max(60, w - padL - padR),
        h: Math.max(60, h - padT - padB)
      };

      const xPad = 0.025;
      const axes = LK.drawAxesFrame(ctx, plotRect, p, {
        xMin: -xPad,
        xMax: 1 + xPad,
        yMin: yMin,
        yMax: yMax,
        xTicks: [0, 0.25, 0.5, 0.75, 1],
        xFormat: function (v) { return fmtFixed(v, 2); },
        yFormat: function (v) { return fmtFixed(v, 1); },
        xLabel: 'Position x',
        yLabel: 'Solution u',
        yLabelOffset: yPad.yLabelOffset
      });
      const toX = axes.toX;
      const toY = axes.toY;

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Subtle u = 0 and u = 1 physical bounds */
      ctx.strokeStyle = LK.withAlpha(p.borderStrong || p.axis, 0.65);
      ctx.lineWidth = 1.1;
      ctx.setLineDash([3, 4]);
      const py0 = toY(0);
      const py1 = toY(1);
      ctx.beginPath();
      ctx.moveTo(plotRect.x, py0);
      ctx.lineTo(plotRect.x + plotRect.w, py0);
      ctx.moveTo(plotRect.x, py1);
      ctx.lineTo(plotRect.x + plotRect.w, py1);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Shade negative undershoot zone subtly when oscillations dip below 0 */
      if (yMin < -0.06 && isOsc) {
        ctx.fillStyle = LK.withAlpha(p.cardinal || '#D14D41', p.theme === 'light' ? 0.06 : 0.09);
        ctx.fillRect(plotRect.x, py0, plotRect.w, plotRect.y + plotRect.h - py0);
      }

      /* Exact reference curve */
      drawExactCurve(ctx, exactPts, toX, toY, p, { lw: 2.0 });

      /* FDM connecting segments */
      drawPolyline(ctx, res.xs, res.u, toX, toY, lineColor, 2.3);

      /* Nodal dots */
      const dotR = state.N > 24 ? 3.2 : 4.4;
      for (let i = 0; i < res.xs.length; i++) {
        const nx = toX(res.xs[i]);
        const ny = toY(res.u[i]);
        if (oscFlags[i]) {
          ctx.fillStyle = LK.withAlpha(p.cardinal || '#D14D41', 0.24);
          ctx.beginPath();
          ctx.arc(nx, ny, dotR + 4.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = p.cardinal || '#D14D41';
          ctx.beginPath();
          ctx.arc(nx, ny, dotR + 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = p.canvasBg || '#111110';
          ctx.beginPath();
          ctx.arc(nx, ny, dotR, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = lineColor;
          ctx.lineWidth = 2.0;
          ctx.stroke();
        }
      }

      /* Compact Pe_h regime tag in upper-left open area */
      if (isOsc) {
        drawPillTag(ctx, 'Pe\u2095 = ' + fmtFixed(peH, 2) + ' > 2', plotRect.x + 12, plotRect.y + 22, p.cardinal || '#D14D41', p, 'left', plotRect.w - 24);
      } else {
        const tagText = state.scheme === 'upwind'
          ? 'Upwind \u00b7 Pe\u2095 = ' + fmtFixed(peH, 2)
          : 'Pe\u2095 = ' + fmtFixed(peH, 2) + ' \u2264 2';
        drawPillTag(ctx, tagText, plotRect.x + 12, plotRect.y + 22, p.teal || '#52A391', p, 'left', plotRect.w - 24);
      }

      ctx.restore();

      shell.setReadout([
        { key: 'Cell Pe\u2095', val: fmtFixed(peH, 2) },
        { key: 'Max nodal error', val: fmtErr(res.maxError) },
        isOsc
          ? { status: 'danger', val: 'Oscillatory (Pe\u2095 > 2)' }
          : { status: 'safe', val: 'Monotone' }
      ]);
    }

    render();

    return {
      onResize: function () { render(palOf(api)); },
      onThemeChange: function (pal) { render(pal); },
      onSlideEnter: function () { render(palOf(api)); }
    };
  });

  /* ========================================================================
     LAB 4: fvm-flux-lab
     FVM Cell-by-Cell Flux Cancellation Lab:
     Piecewise-constant cell averages u_bar_i with explicit face flux arrows
     F_{i-1/2} and F_{i+1/2} demonstrating exact telescoping cancellation.
     ======================================================================== */
  EduDeck.registerLab('fvm-flux-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 290,
      ariaLabel: 'Finite Volume cell averages and shared face flux balance'
    });

    const state = {
      N: 8,
      cellIdx: 4
    };

    const cellCtrl = LK.addSlider(shell.toolbar, {
      label: 'Select cell i',
      min: 1,
      max: state.N,
      step: 1,
      value: state.cellIdx,
      width: 165,
      onInput: function (v) {
        state.cellIdx = LK.clamp(Math.round(v), 1, state.N);
        render();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Cells N',
      min: 4,
      max: 16,
      step: 2,
      value: state.N,
      width: 150,
      onInput: function (v) {
        state.N = Math.round(v);
        cellCtrl.input.max = String(state.N);
        if (state.cellIdx > state.N) {
          state.cellIdx = state.N;
          cellCtrl.setValue(state.cellIdx, true);
        }
        render();
      }
    });

    function render(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 290);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 20 || h < 20) return;

      LK.clearCanvas(ctx, w, h, p);

      const ker = DK();
      const res = ker.solveFVM('smooth', state.N);
      const exactPts = sampleExactCurve('smooth', {}, 200);
      const idx = LK.clamp(state.cellIdx - 1, 0, state.N - 1);
      const isLight = p.theme === 'light';

      const legendItems = [
        { label: 'Exact u(x)', color: p.inkStrong || p.text || '#F5F2EB', dash: [6, 4], lw: 2.0 },
        { label: 'Cell avg \u016b\u1d62', color: p.teal || '#52A391', kind: 'bar' },
        { label: 'Cell ' + (idx + 1), color: p.amber || '#D49B38', kind: 'bar' },
        { label: 'Face flux F', color: p.cardinal || '#D14D41', lw: 2.5 }
      ];

      const yPad = computeYAxisPadding(ctx, ['0.00', '0.50', '1.00'], true);
      const padL = yPad.padL;
      const padR = 20;
      const legendH = measureLegendHeight(ctx, Math.max(120, w - padL - padR), legendItems);
      const padT = 10 + legendH + 8;
      const padB = 50;

      drawTopLegend(ctx, padL, 10, Math.max(120, w - padL - padR), legendItems, p);

      const plotRect = {
        x: padL,
        y: padT,
        w: Math.max(60, w - padL - padR),
        h: Math.max(60, h - padT - padB)
      };

      const xPad = 0.025;
      const axes = LK.drawAxesFrame(ctx, plotRect, p, {
        xMin: -xPad,
        xMax: 1 + xPad,
        yMin: -0.04,
        yMax: 1.32,
        xTicks: [0, 0.25, 0.5, 0.75, 1],
        yTicks: [0, 0.25, 0.5, 0.75, 1],
        xFormat: function (v) { return fmtFixed(v, 2); },
        yFormat: function (v) { return fmtFixed(v, 2); },
        xLabel: 'Position x',
        yLabel: 'Cell avg \u016b',
        yLabelOffset: yPad.yLabelOffset
      });
      const toX = axes.toX;
      const toY = axes.toY;
      const baseY = toY(0);

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Draw all N piecewise-constant control-volume cell-average bars */
      for (let i = 0; i < state.N; i++) {
        const x0 = toX(res.faces[i]);
        const x1 = toX(res.faces[i + 1]);
        const topY = toY(res.u[i]);
        const isSel = i === idx;
        const isNbr = Math.abs(i - idx) === 1;

        if (isSel) {
          ctx.fillStyle = LK.withAlpha(p.amber || '#D49B38', isLight ? 0.25 : 0.30);
        } else if (isNbr) {
          ctx.fillStyle = LK.withAlpha(p.teal || '#52A391', isLight ? 0.20 : 0.24);
        } else {
          ctx.fillStyle = LK.withAlpha(p.teal || '#52A391', isLight ? 0.11 : 0.14);
        }
        ctx.fillRect(x0, topY, x1 - x0, baseY - topY);

        ctx.strokeStyle = isSel
          ? (p.amber || '#D49B38')
          : LK.withAlpha(p.teal || '#52A391', isNbr ? 0.80 : 0.55);
        ctx.lineWidth = isSel ? 2.2 : 1.3;
        ctx.strokeRect(x0 + 0.5, topY + 0.5, Math.max(1, x1 - x0 - 1), Math.max(1, baseY - topY - 1));
      }

      /* Exact dashed curve overlaid */
      drawExactCurve(ctx, exactPts, toX, toY, p, { lw: 2.0 });

      /* Highlight the two shared faces of selected cell i */
      const fxL = toX(res.faces[idx]);
      const fxR = toX(res.faces[idx + 1]);
      const fL = res.faceFluxes[idx];
      const fR = res.faceFluxes[idx + 1];

      ctx.strokeStyle = p.cardinal || '#D14D41';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(fxL, plotRect.y + 8);
      ctx.lineTo(fxL, baseY);
      ctx.moveTo(fxR, plotRect.y + 8);
      ctx.lineTo(fxR, baseY);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Draw explicit flux arrows on left and right faces of selected cell i */
      const maxFlux = Math.max(Math.PI, Math.abs(fL), Math.abs(fR));
      const drawFaceFluxArrow = function (facePx, fluxVal, yArrow, isInterior) {
        const mag = Math.abs(fluxVal);
        const dir = fluxVal >= 0 ? 1 : -1;
        const len = mag < 0.04 ? 0 : LK.lerp(20, 46, LK.clamp(mag / maxFlux, 0, 1));
        if (len === 0) {
          ctx.fillStyle = p.cardinal || '#D14D41';
          ctx.beginPath();
          ctx.arc(facePx, yArrow, 4.2, 0, Math.PI * 2);
          ctx.fill();
          return;
        }
        /* Primary flux arrow crossing the face in physical direction */
        LK.drawArrow(
          ctx,
          facePx - dir * len * 0.45,
          yArrow,
          facePx + dir * len * 0.55,
          yArrow,
          p.cardinal || '#D14D41',
          2.6,
          10
        );
        /* Paired small opposing cancellation marker on interior faces */
        if (isInterior) {
          LK.drawArrow(
            ctx,
            facePx + dir * len * 0.36,
            yArrow + 14,
            facePx - dir * len * 0.36,
            yArrow + 14,
            LK.withAlpha(p.teal || '#52A391', 0.85),
            1.8,
            7
          );
        }
      };

      /* Collision-free numeric flux labels for F_{i-1/2} and F_{i+1/2} */
      const lblL = 'F\u2097=' + fmtFixed(fL, 2);
      const lblR = 'F\u1d63=' + fmtFixed(fR, 2);
      ctx.font = F.mono;
      const wL = ctx.measureText(lblL).width + 16;
      const wR = ctx.measureText(lblR).width + 16;

      let tagLX = fxL - 8;
      let alignL = 'right';
      if (tagLX - wL < plotRect.x + 6) {
        tagLX = plotRect.x + 6;
        alignL = 'left';
      }

      let tagRX = fxR + 8;
      let alignR = 'left';
      if (tagRX + wR > plotRect.x + plotRect.w - 6) {
        tagRX = plotRect.x + plotRect.w - 6;
        alignR = 'right';
      }

      /* Compute horizontal intervals to avoid collision when near edges */
      const leftStart = alignL === 'right' ? tagLX - wL : tagLX;
      const leftEnd = leftStart + wL;
      const rightStart = alignR === 'right' ? tagRX - wR : tagRX;
      const rightEnd = rightStart + wR;
      const overlap = !(leftEnd + 8 < rightStart || rightEnd + 8 < leftStart);

      const minArrowY = overlap ? plotRect.y + 74 : plotRect.y + 48;
      const arrowY = LK.clamp(Math.min(toY(res.u[idx]) - 22, toY(0.88)), minArrowY, baseY - 26);
      drawFaceFluxArrow(fxL, fL, arrowY, idx > 0);
      drawFaceFluxArrow(fxR, fR, arrowY, idx + 1 < state.N);

      const tagYBase = plotRect.y + 20;
      drawPillTag(ctx, lblL, tagLX, tagYBase, p.cardinal || '#D14D41', p, alignL);
      drawPillTag(ctx, lblR, tagRX, overlap ? tagYBase + 28 : tagYBase, p.cardinal || '#D14D41', p, alignR);

      /* Cell index marker inside bar only if both tall and wide enough */
      const cellCenterPx = toX(res.centers[idx]);
      const cellW = fxR - fxL;
      if (baseY - toY(res.u[idx]) > 34) {
        ctx.font = F.monoBold;
        const fullLbl = 'i=' + (idx + 1);
        const shortLbl = String(idx + 1);
        const barLbl = ctx.measureText(fullLbl).width + 6 <= cellW
          ? fullLbl
          : (ctx.measureText(shortLbl).width + 6 <= cellW ? shortLbl : '');
        if (barLbl) {
          ctx.fillStyle = p.inkStrong || p.text || '#F5F2EB';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(barLbl, cellCenterPx, baseY - 7);
        }
      }

      ctx.restore();

      shell.setReadout([
        { key: 'Cell balance', val: fmtRes(res.cellResiduals[idx]) },
        { key: 'Global residual', val: fmtRes(res.conservationError) },
        { key: 'Cell avg \u016b\u1d62', val: fmtFixed(res.u[idx], 4) }
      ]);
    }

    render();

    return {
      onResize: function () { render(palOf(api)); },
      onThemeChange: function (pal) { render(pal); },
      onSlideEnter: function () { render(palOf(api)); }
    };
  });

  /* ========================================================================
     LAB 5: fem-basis-lab
     FEM Hat Basis & Galerkin Projection Lab:
     2-band stacked canvas showing assembled u_h(x) vs. exact u(x) on top and
     compact-support piecewise P1/P2 local shape functions N_j(x) below.
     ======================================================================== */
  EduDeck.registerLab('fem-basis-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 340,
      ariaLabel: 'Finite Element Galerkin solution and local basis functions'
    });

    const state = {
      order: 1,
      N: 5
    };

    LK.addSegControl(shell.toolbar, {
      style: 'pills',
      ariaLabel: 'Basis',
      value: state.order,
      options: [
        { value: 1, label: 'P1 Linear' },
        { value: 2, label: 'P2 Quadratic' }
      ],
      onChange: function (v) {
        state.order = Number(v);
        render();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Elements N',
      min: 2,
      max: 12,
      step: 1,
      value: state.N,
      width: 160,
      onInput: function (v) {
        state.N = Math.round(v);
        render();
      }
    });

    function evalGlobalShape(order, j, N, x) {
      if (order === 1) {
        return DK().evalHatBasis(j, N, x);
      }
      /* Global P2 Lagrange basis function j in 0..2*N on N uniform elements */
      const h = 1 / N;
      if (j % 2 === 1) {
        const e = (j - 1) / 2;
        const xL = e * h;
        const xR = (e + 1) * h;
        if (x < xL - 1e-12 || x > xR + 1e-12) return 0;
        const xi = 2 * (x - xL) / h - 1;
        return 1 - xi * xi;
      }
      const m = j / 2;
      let val = 0;
      if (m > 0) {
        const xL = (m - 1) * h;
        const xR = m * h;
        if (x >= xL - 1e-12 && x <= xR + 1e-12) {
          const xi = 2 * (x - xL) / h - 1;
          val = 0.5 * xi * (xi + 1);
        }
      }
      if (m < N) {
        const xL = m * h;
        const xR = (m + 1) * h;
        if (x >= xL - 1e-12 && x <= xR + 1e-12) {
          const xi = 2 * (x - xL) / h - 1;
          val = 0.5 * xi * (xi - 1);
        }
      }
      return val;
    }

    function render(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 340);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 20 || h < 20) return;

      LK.clearCanvas(ctx, w, h, p);

      const ker = DK();
      const res = ker.solveFEM('smooth', state.N, { order: state.order });
      const exactPts = sampleExactCurve('smooth', {}, 220);
      const isLight = p.theme === 'light';

      const legendItems = [
        { label: 'Exact u(x)', color: p.inkStrong || p.text || '#F5F2EB', dash: [6, 4], lw: 2.0 },
        { label: state.order === 1 ? 'FEM P1 u\u2095(x)' : 'FEM P2 u\u2095(x)', color: p.cardinal || '#D14D41', lw: 2.5 },
        { label: 'Active basis N_j', color: p.amber || '#D49B38', lw: 2.4 }
      ];

      const yPad = computeYAxisPadding(ctx, ['0.00', '0.50', '1.00'], true);
      const padL = yPad.padL;
      const padR = 20;
      const legendH = measureLegendHeight(ctx, Math.max(120, w - padL - padR), legendItems);
      const padT = 8 + legendH + 6;
      const padB = 48;
      const bandGap = 36;
      const availH = Math.max(130, h - padT - padB - bandGap);
      const topH = Math.round(availH * 0.58);
      const botH = Math.max(64, availH - topH);

      drawTopLegend(ctx, padL, 8, Math.max(120, w - padL - padR), legendItems, p);

      const topRect = { x: padL, y: padT, w: Math.max(60, w - padL - padR), h: topH };
      const botRect = { x: padL, y: padT + topH + bandGap, w: topRect.w, h: botH };
      const xPad = 0.025;

      /* --- TOP BAND: Assembled solution u_h(x) vs exact u(x) --- */
      const topAxes = LK.drawAxesFrame(ctx, topRect, p, {
        xMin: -xPad,
        xMax: 1 + xPad,
        yMin: -0.06,
        yMax: 1.12,
        xTicks: [0, 0.25, 0.5, 0.75, 1],
        yTicks: [0, 0.5, 1],
        xFormat: function () { return ''; },
        yFormat: function (v) { return fmtFixed(v, 1); },
        yLabel: 'u(x)',
        yLabelOffset: yPad.yLabelOffset
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(topRect.x, topRect.y, topRect.w, topRect.h);
      ctx.clip();

      /* Faint element boundary guides */
      ctx.strokeStyle = LK.withAlpha(p.borderStrong || p.axis, 0.35);
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      for (let e = 1; e < state.N; e++) {
        const ex = topAxes.toX(e / state.N);
        ctx.beginPath();
        ctx.moveTo(ex, topRect.y);
        ctx.lineTo(ex, topRect.y + topRect.h);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      /* Exact curve */
      drawExactCurve(ctx, exactPts, topAxes.toX, topAxes.toY, p, { lw: 2.0 });

      /* Assembled continuous FEM curve u_h(x) using res.evalU */
      const nSample = 220;
      const uhXs = new Array(nSample + 1);
      const uhYs = new Array(nSample + 1);
      for (let s = 0; s <= nSample; s++) {
        const xv = s / nSample;
        uhXs[s] = xv;
        uhYs[s] = res.evalU(xv);
      }
      drawPolyline(ctx, uhXs, uhYs, topAxes.toX, topAxes.toY, p.cardinal || '#D14D41', 2.6);

      /* Element node markers */
      for (let k = 0; k < res.nodes.length; k++) {
        const nx = topAxes.toX(res.nodes[k]);
        const ny = topAxes.toY(res.u[k]);
        const isMid = state.order === 2 && (k % 2 === 1);
        ctx.fillStyle = isMid ? (p.teal || '#52A391') : (p.cardinal || '#D14D41');
        ctx.beginPath();
        ctx.arc(nx, ny, isMid ? 3.5 : 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.canvasBg || '#111110';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      ctx.restore();

      /* --- BOTTOM BAND: Local shape functions N_j(x) --- */
      const botYMin = state.order === 2 ? -0.22 : -0.06;
      const botYMax = 1.14;
      const botAxes = LK.drawAxesFrame(ctx, botRect, p, {
        xMin: -xPad,
        xMax: 1 + xPad,
        yMin: botYMin,
        yMax: botYMax,
        xTicks: [0, 0.25, 0.5, 0.75, 1],
        yTicks: [0, 1],
        xFormat: function (v) { return fmtFixed(v, 2); },
        yFormat: function (v) { return fmtFixed(v, 0); },
        xLabel: 'Position x',
        yLabel: 'N_j(x)',
        yLabelOffset: yPad.yLabelOffset
      });

      /* Compact sub-label in vertical gap between bands */
      ctx.save();
      ctx.font = F.mono;
      ctx.fillStyle = p.textMuted || '#9E988C';
      ctx.textBaseline = 'bottom';
      const isNarrow = w < 420 || botRect.w < 310;
      const leftLbl = isNarrow ? 'Local N_j(x)' : 'Local basis N_j(x)';
      const rightLbl = isNarrow ? '\u03a3N_j = 1' : '\u03a3 N_j(x) = 1';
      const subGap = 12;
      const rightAlloc = Math.min(ctx.measureText(rightLbl).width, Math.max(40, botRect.w * 0.44));
      const leftMaxW = Math.max(40, botRect.w - rightAlloc - subGap);
      const leftActualW = Math.min(ctx.measureText(leftLbl).width, leftMaxW);
      const rightMaxW = Math.max(40, botRect.w - leftActualW - subGap);
      ctx.textAlign = 'left';
      drawFitted(ctx, leftLbl, botRect.x, botRect.y - 7, leftMaxW);
      ctx.textAlign = 'right';
      drawFitted(ctx, rightLbl, botRect.x + botRect.w, botRect.y - 7, rightMaxW);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(botRect.x, botRect.y, botRect.w, botRect.h);
      ctx.clip();

      /* Partition of unity reference line y = 1 and zero line y = 0 */
      ctx.strokeStyle = LK.withAlpha(p.borderStrong || p.axis, 0.60);
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 4]);
      const unityY = botAxes.toY(1);
      const zeroY = botAxes.toY(0);
      ctx.beginPath();
      ctx.moveTo(botRect.x, unityY);
      ctx.lineTo(botRect.x + botRect.w, unityY);
      if (state.order === 2) {
        ctx.moveTo(botRect.x, zeroY);
        ctx.lineTo(botRect.x + botRect.w, zeroY);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const nDofs = state.order * state.N + 1;
      const highlightIdx = state.order === 1
        ? LK.clamp(Math.floor(state.N / 2), 1, nDofs - 2)
        : LK.clamp(2 * Math.floor(state.N / 2), 1, nDofs - 2);

      /* Draw non-highlighted shape functions cleanly */
      const nBasisPts = 240;
      for (let j = 0; j < nDofs; j++) {
        if (j === highlightIdx) continue;
        const isBubble = state.order === 2 && (j % 2 === 1);
        const col = isBubble
          ? LK.withAlpha(p.teal || '#52A391', isLight ? 0.48 : 0.45)
          : LK.withAlpha(p.blue || '#6B96C2', isLight ? 0.50 : 0.48);

        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        let started = false;
        for (let s = 0; s <= nBasisPts; s++) {
          const xv = s / nBasisPts;
          const val = evalGlobalShape(state.order, j, state.N, xv);
          const px = botAxes.toX(xv);
          const py = botAxes.toY(val);
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }

      /* Draw highlighted interior basis function with shaded compact support */
      const elemCenter = state.order === 1 ? highlightIdx : (highlightIdx / 2);
      const suppL = Math.max(0, (elemCenter - 1) / state.N);
      const suppR = Math.min(1, (elemCenter + 1) / state.N);

      ctx.fillStyle = LK.withAlpha(p.amber || '#D49B38', isLight ? 0.18 : 0.22);
      ctx.beginPath();
      ctx.moveTo(botAxes.toX(suppL), zeroY);
      for (let s = 0; s <= 100; s++) {
        const xv = LK.lerp(suppL, suppR, s / 100);
        ctx.lineTo(botAxes.toX(xv), botAxes.toY(evalGlobalShape(state.order, highlightIdx, state.N, xv)));
      }
      ctx.lineTo(botAxes.toX(suppR), zeroY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = p.amber || '#D49B38';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let s = 0; s <= 100; s++) {
        const xv = LK.lerp(suppL, suppR, s / 100);
        const px = botAxes.toX(xv);
        const py = botAxes.toY(evalGlobalShape(state.order, highlightIdx, state.N, xv));
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Kronecker delta peak marker at N_{j*}(x_{j*}) = 1 */
      const pkX = botAxes.toX(res.nodes[highlightIdx]);
      ctx.fillStyle = p.amber || '#D49B38';
      ctx.beginPath();
      ctx.arc(pkX, unityY, 4.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      shell.setReadout([
        { key: 'DOFs', val: String(res.nodes.length) },
        { key: 'L\u00b2 error', val: fmtErr(res.l2Error) },
        { key: 'H\u00b9 error', val: fmtErr(res.h1Error) }
      ]);
    }

    render();

    return {
      onResize: function () { render(palOf(api)); },
      onThemeChange: function (pal) { render(pal); },
      onSlideEnter: function () { render(palOf(api)); }
    };
  });

  /* ========================================================================
     LAB 6: geometry-mesh-lab
     2D Curved-Boundary Conformity Lab:
     Square plate [-1, 1]^2 with circular cutout R = 0.48 comparing
     FDM Cartesian staircase O(h), FVM Cut-Cell Polygons O(h^2), and
     FEM Conforming Triangles O(h^2) at strict 1:1 aspect ratio.
     ======================================================================== */
  EduDeck.registerLab('geometry-mesh-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 300,
      ariaLabel: '2D plate with circular hole mesh conformity comparison'
    });

    const state = {
      meshType: 'fdm',
      res: 12
    };

    LK.addSegControl(shell.toolbar, {
      style: 'pills',
      ariaLabel: 'Mesh',
      value: state.meshType,
      options: [
        { value: 'fdm', label: 'FDM Cartesian' },
        { value: 'fvm', label: 'FVM Polygons' },
        { value: 'fem', label: 'FEM Triangles' }
      ],
      onChange: function (v) {
        state.meshType = v;
        render();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Resolution',
      min: 6,
      max: 24,
      step: 2,
      value: state.res,
      width: 155,
      onInput: function (v) {
        state.res = Math.round(v);
        render();
      }
    });

    function render(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 300);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 20 || h < 20) return;

      LK.clearCanvas(ctx, w, h, p);

      const data = DK().buildCurvedDomainComparison(state.res);
      const isLight = p.theme === 'light';

      const boundaryLabel = state.meshType === 'fdm'
        ? 'Staircase \u2202\u03a9\u2095'
        : (state.meshType === 'fvm' ? 'Cut edges \u2202\u03a9\u2095' : 'Conforming \u2202\u03a9\u2095');
      const cellColor = state.meshType === 'fdm'
        ? (p.amber || '#D49B38')
        : (state.meshType === 'fvm' ? (p.teal || '#52A391') : (p.blue || '#6B96C2'));

      const activeFillAlpha = state.meshType === 'fdm'
        ? (isLight ? 0.17 : 0.19)
        : (isLight ? 0.16 : 0.18);
      const boundaryFillAlpha = state.meshType === 'fdm'
        ? (isLight ? 0.24 : 0.26)
        : (state.meshType === 'fvm' ? (isLight ? 0.23 : 0.25) : (isLight ? 0.22 : 0.25));
      const edgeStrokeAlpha = state.meshType === 'fdm'
        ? (isLight ? 0.48 : 0.44)
        : (state.meshType === 'fvm' ? (isLight ? 0.48 : 0.45) : (isLight ? 0.48 : 0.46));

      const activeFill = LK.withAlpha(cellColor, activeFillAlpha);
      const boundaryFill = LK.withAlpha(cellColor, boundaryFillAlpha);
      const edgeStroke = LK.withAlpha(cellColor, edgeStrokeAlpha);

      const legendItems = [
        { label: 'True circle r=R', color: p.inkStrong || p.text || '#F5F2EB', dash: [6, 4], lw: 2.0 },
        { label: boundaryLabel, color: p.cardinal || '#D14D41', lw: 2.8 },
        {
          label: 'Active domain \u03a9\u2095',
          color: cellColor,
          kind: 'swatch',
          bg: p.surface || '#1C1C1A',
          fill: activeFill,
          stroke: edgeStroke,
          strokeWidth: 1.2
        }
      ];

      const legendH = measureLegendHeight(ctx, Math.max(120, w - 24), legendItems);
      drawTopLegend(ctx, 14, 8, Math.max(120, w - 28), legendItems, p);

      const topMargin = 8 + legendH + 10;
      const botMargin = 16;
      const side = Math.max(80, Math.min(w - 32, h - topMargin - botMargin));
      const bx = Math.round((w - side) * 0.5);
      const by = Math.round(topMargin + (h - topMargin - botMargin - side) * 0.5);

      const toX = function (vx) { return bx + ((vx + 1) * 0.5) * side; };
      const toY = function (vy) { return by + ((1 - vy) * 0.5) * side; };
      const rPx = data.R * 0.5 * side;

      /* Outer square background plate */
      ctx.fillStyle = p.surface || '#1C1C1A';
      ctx.fillRect(bx, by, side, side);

      /* Cutout interior shaded subtly as void in both Dark Studio and Light Paper */
      ctx.fillStyle = isLight ? (p.surface2 || '#EAE6DC') : (p.canvasBg || p.bg || '#111110');
      ctx.beginPath();
      ctx.arc(toX(0), toY(0), rPx, 0, Math.PI * 2);
      ctx.fill();

      let relAreaErr = 0;
      let count = 0;

      if (state.meshType === 'fdm') {
        const fdm = data.fdm;
        relAreaErr = fdm.relAreaErr;
        count = fdm.cells.length;

        for (let i = 0; i < fdm.cells.length; i++) {
          const c = fdm.cells[i];
          const x0 = toX(c.x0);
          const x1 = toX(c.x1);
          const yTop = toY(c.y1);
          const yBot = toY(c.y0);

          ctx.fillStyle = c.isBoundary ? boundaryFill : activeFill;
          ctx.fillRect(x0, yTop, x1 - x0, yBot - yTop);

          ctx.strokeStyle = edgeStroke;
          ctx.lineWidth = 1.0;
          ctx.strokeRect(x0 + 0.5, yTop + 0.5, Math.max(1, x1 - x0 - 1), Math.max(1, yBot - yTop - 1));
        }

        /* Bold jagged staircase segments */
        ctx.strokeStyle = p.cardinal || '#D14D41';
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'square';
        ctx.beginPath();
        for (let i = 0; i < fdm.boundarySegments.length; i++) {
          const seg = fdm.boundarySegments[i];
          ctx.moveTo(toX(seg[0][0]), toY(seg[0][1]));
          ctx.lineTo(toX(seg[1][0]), toY(seg[1][1]));
        }
        ctx.stroke();
      } else if (state.meshType === 'fvm') {
        const fvm = data.fvm;
        relAreaErr = fvm.relAreaErr;
        count = fvm.polys.length;

        for (let i = 0; i < fvm.polys.length; i++) {
          const poly = fvm.polys[i];
          const verts = poly.verts;
          if (!verts || verts.length < 3) continue;

          ctx.beginPath();
          for (let k = 0; k < verts.length; k++) {
            const px = toX(verts[k][0]);
            const py = toY(verts[k][1]);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();

          ctx.fillStyle = poly.isCut ? boundaryFill : activeFill;
          ctx.fill();

          ctx.strokeStyle = edgeStroke;
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }

        /* Bold fitted polygonal cut edges */
        ctx.strokeStyle = p.cardinal || '#D14D41';
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < fvm.cutSegments.length; i++) {
          const seg = fvm.cutSegments[i];
          ctx.moveTo(toX(seg[0][0]), toY(seg[0][1]));
          ctx.lineTo(toX(seg[1][0]), toY(seg[1][1]));
        }
        ctx.stroke();
      } else {
        const fem = data.fem;
        relAreaErr = fem.relAreaErr;
        count = fem.tris.length;
        const innerRingMax = 4 * state.res;

        for (let i = 0; i < fem.tris.length; i++) {
          const t = fem.tris[i];
          const pa = fem.nodes[t[0]];
          const pb = fem.nodes[t[1]];
          const pc = fem.nodes[t[2]];
          const touchesHole = t[0] < innerRingMax || t[1] < innerRingMax || t[2] < innerRingMax;

          ctx.beginPath();
          ctx.moveTo(toX(pa[0]), toY(pa[1]));
          ctx.lineTo(toX(pb[0]), toY(pb[1]));
          ctx.lineTo(toX(pc[0]), toY(pc[1]));
          ctx.closePath();

          ctx.fillStyle = touchesHole ? boundaryFill : activeFill;
          ctx.fill();

          ctx.strokeStyle = edgeStroke;
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }

        /* Bold conforming circular inner boundary */
        ctx.strokeStyle = p.cardinal || '#D14D41';
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < fem.innerBoundary.length; i++) {
          const seg = fem.innerBoundary[i];
          ctx.moveTo(toX(seg[0][0]), toY(seg[0][1]));
          ctx.lineTo(toX(seg[1][0]), toY(seg[1][1]));
        }
        ctx.stroke();
      }

      /* Outer square frame */
      ctx.strokeStyle = p.borderStrong || p.axis || 'rgba(236, 232, 224, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 0.5, by + 0.5, side - 1, side - 1);

      /* True exact circle reference ring r = R always on top */
      ctx.save();
      ctx.strokeStyle = p.inkStrong || p.text || '#F5F2EB';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(toX(0), toY(0), rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Subtle cutout center label only when radius comfortably clears text */
      ctx.font = F.mono;
      const rLbl = 'R = ' + data.R.toFixed(2);
      if (rPx >= ctx.measureText(rLbl).width * 0.5 + 12) {
        ctx.fillStyle = p.textMuted || '#9E988C';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(rLbl, toX(0), toY(0));
      }
      ctx.restore();

      shell.setReadout([
        { key: 'Area error E_\u03a9', val: (relAreaErr * 100).toFixed(2) + '%' },
        { key: 'Cells / elems', val: String(count) },
        { key: 'Boundary order', val: state.meshType === 'fdm' ? 'O(h)' : 'O(h\u00b2)' }
      ]);
    }

    render();

    return {
      onResize: function () { render(palOf(api)); },
      onThemeChange: function (pal) { render(pal); },
      onSlideEnter: function () { render(palOf(api)); }
    };
  });

  /* ========================================================================
     LAB 7: discontinuity-lab
     Two-Material Jump k1 != k2 Interface Lab:
     Shaded two-material domain showing Naive FDM drifting off the kink vs.
     exact FVM Harmonic flux and aligned FEM P1.
     ======================================================================== */
  EduDeck.registerLab('discontinuity-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 290,
      ariaLabel: 'Two-material diffusivity jump comparing FDM, FVM, and FEM'
    });

    const state = {
      kRatio: 20,
      N: 10
    };

    LK.addSlider(shell.toolbar, {
      label: 'Jump k\u2082/k\u2081',
      min: 1,
      max: 50,
      step: 1,
      value: state.kRatio,
      width: 170,
      onInput: function (v) {
        state.kRatio = Math.round(v);
        render();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Resolution N',
      min: 6,
      max: 30,
      step: 2,
      value: state.N,
      width: 155,
      onInput: function (v) {
        state.N = Math.round(v);
        render();
      }
    });

    function render(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 290);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 20 || h < 20) return;

      LK.clearCanvas(ctx, w, h, p);

      const ker = DK();
      const kRatio = state.kRatio;
      const fdm = ker.solveFDM('jump', state.N, { kRatio: kRatio, form: 'naive' });
      const fvm = ker.solveFVM('jump', state.N, { kRatio: kRatio });
      const fem = ker.solveFEM('jump', state.N, { kRatio: kRatio, order: 1 });
      const uJump = ker.evalExact('jump', 0.5, { kRatio: kRatio }).u;
      const exactPts = [{ x: 0, y: 0 }, { x: 0.5, y: uJump }, { x: 1, y: 1 }];
      const isLight = p.theme === 'light';

      const legendItems = [
        { label: 'Exact kink', color: p.inkStrong || p.text || '#F5F2EB', dash: [6, 4], lw: 2.0 },
        { label: 'Naive FDM', color: p.amber || '#D49B38', lw: 2.4, marker: 'square' },
        { label: 'FVM Harm', color: p.teal || '#52A391', kind: 'dot' },
        { label: 'FEM P1', color: p.cardinal || '#D14D41', lw: 2.4 }
      ];

      const yPad = computeYAxisPadding(ctx, ['0.00', '0.50', '1.00'], true);
      const padL = yPad.padL;
      const padR = 20;
      const legendH = measureLegendHeight(ctx, Math.max(120, w - padL - padR), legendItems);
      const padT = 10 + legendH + 8;
      const padB = 50;

      drawTopLegend(ctx, padL, 10, Math.max(120, w - padL - padR), legendItems, p);

      const plotRect = {
        x: padL,
        y: padT,
        w: Math.max(60, w - padL - padR),
        h: Math.max(60, h - padT - padB)
      };

      const xPad = 0.025;
      const axes = LK.drawAxesFrame(ctx, plotRect, p, {
        xMin: -xPad,
        xMax: 1 + xPad,
        yMin: -0.04,
        yMax: 1.12,
        xTicks: [0, 0.25, 0.5, 0.75, 1],
        yTicks: [0, 0.25, 0.5, 0.75, 1],
        xFormat: function (v) { return fmtFixed(v, 2); },
        yFormat: function (v) { return fmtFixed(v, 2); },
        xLabel: 'Position x',
        yLabel: 'Solution u',
        yLabelOffset: yPad.yLabelOffset
      });
      const toX = axes.toX;
      const toY = axes.toY;
      const midPx = toX(0.5);

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Subtle two-material domain shading */
      ctx.fillStyle = LK.withAlpha(p.blue || '#6B96C2', isLight ? 0.05 : 0.06);
      ctx.fillRect(plotRect.x, plotRect.y, midPx - plotRect.x, plotRect.h);
      ctx.fillStyle = LK.withAlpha(p.amber || '#D49B38', isLight ? 0.06 : 0.07);
      ctx.fillRect(midPx, plotRect.y, plotRect.x + plotRect.w - midPx, plotRect.h);

      /* Vertical dashed material interface at x = 0.5 */
      ctx.strokeStyle = LK.withAlpha(p.inkStrong || p.text || '#F5F2EB', 0.45);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(midPx, plotRect.y);
      ctx.lineTo(midPx, plotRect.y + plotRect.h);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Material region labels placed cleanly away from curves */
      ctx.font = F.mono;
      ctx.fillStyle = p.textMuted || '#9E988C';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('k\u2081 = 1', plotRect.x + 10, plotRect.y + 10);

      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('k\u2082 = ' + kRatio, plotRect.x + plotRect.w - 10, plotRect.y + plotRect.h - 10);

      /* FEM P1 exact aligned solution (cardinal) */
      drawPolyline(ctx, fem.nodes, fem.u, toX, toY, p.cardinal || '#D14D41', 2.6);

      /* Exact kink dashed overlay */
      drawExactCurve(ctx, exactPts, toX, toY, p, { lw: 2.0, dash: [7, 5] });

      /* Naive FDM drifting off the kink (amber) */
      drawPolyline(ctx, fdm.xs, fdm.u, toX, toY, p.amber || '#D49B38', 2.4);
      const fdmStep = state.N > 18 ? 2 : 1;
      for (let i = 0; i < fdm.xs.length; i += fdmStep) {
        drawMarker(ctx, toX(fdm.xs[i]), toY(fdm.u[i]), 'square', p.amber || '#D49B38', 3.6);
      }

      /* FVM Harmonic cell centers (teal dots with short horizontal cell bar) */
      const fvmStep = state.N > 20 ? 2 : 1;
      for (let i = 0; i < fvm.centers.length; i += fvmStep) {
        const cx = toX(fvm.centers[i]);
        const cy = toY(fvm.u[i]);
        const halfW = Math.max(3, (toX(fvm.faces[i + 1]) - toX(fvm.faces[i])) * 0.34);
        ctx.strokeStyle = LK.withAlpha(p.teal || '#52A391', 0.85);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cx - halfW, cy);
        ctx.lineTo(cx + halfW, cy);
        ctx.stroke();

        ctx.fillStyle = p.teal || '#52A391';
        ctx.beginPath();
        ctx.arc(cx, cy, 4.0, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Kink point highlight at x = 0.5 */
      ctx.fillStyle = p.canvasBg || '#111110';
      ctx.beginPath();
      ctx.arc(midPx, toY(uJump), 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.cardinal || '#D14D41';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.restore();

      shell.setReadout([
        { key: 'Naive FDM err', val: fmtErr(fdm.l2Error) },
        { key: 'FVM Harm err', val: fmtErr(fvm.l2Error) },
        { key: 'FEM P1 err', val: fmtErr(fem.l2Error) }
      ]);
    }

    render();

    return {
      onResize: function () { render(palOf(api)); },
      onThemeChange: function (pal) { render(pal); },
      onSlideEnter: function () { render(palOf(api)); }
    };
  });

  /* ========================================================================
     LAB 8: convergence-rate-lab
     Live Log-Log L2 Convergence Slope Lab:
     Smooth BVP (N = 8, 16, 32, 64) vs. non-aligned Material Jump
     (N = 7, 15, 31, 63, kRatio = 20) with dashed O(h), O(h^2), O(h^3) guides.
     ======================================================================== */
  EduDeck.registerLab('convergence-rate-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 300,
      ariaLabel: 'Log-log L2 discretization error vs mesh spacing h'
    });

    const state = {
      caseKey: 'smooth',
      methodsMode: 'all'
    };

    const ker = DK();
    const studies = {
      smooth: ker.runConvergenceStudy('smooth', [8, 16, 32, 64]),
      jump: ker.runConvergenceStudy('jump', [7, 15, 31, 63], { kRatio: 20 })
    };

    LK.addSegControl(shell.toolbar, {
      style: 'pills',
      ariaLabel: 'Case',
      value: state.caseKey,
      options: [
        { value: 'smooth', label: 'Smooth' },
        { value: 'jump', label: 'Material Jump' }
      ],
      onChange: function (v) {
        state.caseKey = v;
        render();
      }
    });

    LK.addSegControl(shell.toolbar, {
      style: 'pills',
      ariaLabel: 'Methods',
      value: state.methodsMode,
      options: [
        { value: 'all', label: 'All Four' },
        { value: 'fem', label: 'FEM P1 vs. P2' }
      ],
      onChange: function (v) {
        state.methodsMode = v;
        render();
      }
    });

    function render(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 300);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 20 || h < 20) return;

      LK.clearCanvas(ctx, w, h, p);

      const study = studies[state.caseKey];
      const hs = study.hs;
      const Ns = study.Ns;

      const allSeries = [
        {
          id: 'fdm',
          label: 'FDM',
          values: study.errors.fdm,
          exact: study.methods.fdm.exact,
          color: p.amber || '#D49B38',
          shape: 'square',
          lw: 2.3,
          dash: null
        },
        {
          id: 'fvm',
          label: 'FVM',
          values: study.errors.fvm,
          exact: study.methods.fvm.exact,
          color: p.teal || '#52A391',
          shape: 'diamond',
          lw: 2.3,
          dash: [6, 4]
        },
        {
          id: 'femP1',
          label: 'FEM P1',
          values: study.errors.femP1,
          exact: study.methods.femP1.exact,
          color: p.blue || '#6B96C2',
          shape: 'circle',
          lw: 2.3,
          dash: null
        },
        {
          id: 'femP2',
          label: 'FEM P2',
          values: study.errors.femP2,
          exact: study.methods.femP2.exact,
          color: p.cardinal || '#D14D41',
          shape: 'triangle',
          lw: 2.6,
          dash: null
        }
      ];

      const activeSeries = state.methodsMode === 'fem'
        ? allSeries.filter(function (s) { return s.id === 'femP1' || s.id === 'femP2'; })
        : allSeries;

      const legendItems = activeSeries.map(function (s) {
        return { label: s.label, color: s.color, lw: s.lw, dash: s.dash, marker: s.shape };
      });

      /* Compute log10 y bounds from non-zero series (ignoring machine-zero exact floor) */
      let logMin = Infinity;
      let logMax = -Infinity;
      let hasMachineZero = false;
      for (let sIdx = 0; sIdx < activeSeries.length; sIdx++) {
        const vals = activeSeries[sIdx].values;
        for (let i = 0; i < vals.length; i++) {
          const ev = vals[i];
          if (ev <= 1e-12) {
            hasMachineZero = true;
            continue;
          }
          const lv = Math.log10(Math.max(ev, 1e-15));
          if (lv < logMin) logMin = lv;
          if (lv > logMax) logMax = lv;
        }
      }
      if (!Number.isFinite(logMin) || !Number.isFinite(logMax)) {
        logMin = -6;
        logMax = 0;
      }

      const yMinExp = Math.max(-15, Math.floor(logMin - (hasMachineZero ? 1.45 : 0.45)));
      const yMaxExp = Math.ceil(logMax + 0.45);
      const ySpanDec = Math.max(2, yMaxExp - yMinExp);

      const yPad = computeYAxisPadding(ctx, [fmtSuper10(yMinExp), fmtSuper10(yMaxExp)], true);
      const padL = yPad.padL;
      const padR = 22;
      const legendH = measureLegendHeight(ctx, Math.max(120, w - padL - padR), legendItems);
      const padT = 10 + legendH + 8;
      const padB = 50;

      drawTopLegend(ctx, padL, 10, Math.max(120, w - padL - padR), legendItems, p);

      const plotRect = {
        x: padL,
        y: padT,
        w: Math.max(60, w - padL - padR),
        h: Math.max(60, h - padT - padB)
      };

      const logHs = hs.map(function (hv) { return Math.log10(hv); });
      const xLogMin = Math.min.apply(null, logHs) - 0.14;
      const xLogMax = Math.max.apply(null, logHs) + 0.16;

      /* Build clean Y decade ticks spaced >= 28px apart */
      const maxYTicks = Math.max(2, Math.floor(plotRect.h / 28));
      const decStep = ySpanDec <= maxYTicks ? 1 : Math.ceil(ySpanDec / maxYTicks);
      const yTicks = [];
      for (let e = yMaxExp; e >= yMinExp; e -= decStep) {
        yTicks.push(e);
      }

      /* Map log10(h) tick back to clean fraction label 1/N */
      const hTickLabelMap = {};
      for (let i = 0; i < Ns.length; i++) {
        hTickLabelMap[logHs[i].toFixed(4)] = '1/' + Ns[i];
      }

      const axes = LK.drawAxesFrame(ctx, plotRect, p, {
        xMin: xLogMin,
        xMax: xLogMax,
        yMin: yMinExp,
        yMax: yMaxExp,
        xTicks: logHs.slice().reverse(),
        yTicks: yTicks,
        xFormat: function (lv) {
          return hTickLabelMap[lv.toFixed(4)] || fmtFixed(Math.pow(10, lv), 2);
        },
        yFormat: fmtSuper10,
        xLabel: 'Mesh spacing h (log)',
        yLabel: 'L\u00b2 error (log)',
        yLabelOffset: yPad.yLabelOffset
      });
      const toX = axes.toX;
      const toYLog = axes.toY;

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      /* Dashed reference slope guides O(h), O(h^2), O(h^3) with collision-free badges */
      const lhMax = Math.max.apply(null, logHs);
      const lhMin = Math.min.apply(null, logHs);
      const drawSlopeGuide = function (orderP, anchorLogH, anchorLogE, label, opts) {
        const o = opts || {};
        const placement = o.placement === 'below' ? 'below' : 'above';
        const labelFrac = o.labelFrac !== undefined ? o.labelFrac : (placement === 'below' ? 0.72 : 0.62);

        let lh0 = lhMin;
        let lh1 = lhMax;
        if (o.minLogE !== undefined && orderP > 0) {
          const lhFloor = anchorLogH + (o.minLogE - anchorLogE) / orderP;
          if (lhFloor > lh0) lh0 = Math.min(lh1 - 0.15, lhFloor);
        }
        if (o.maxLogE !== undefined && orderP > 0) {
          const lhCeil = anchorLogH + (o.maxLogE - anchorLogE) / orderP;
          if (lhCeil < lh1) lh1 = Math.max(lh0 + 0.15, lhCeil);
        }

        const le0 = anchorLogE + orderP * (lh0 - anchorLogH);
        const le1 = anchorLogE + orderP * (lh1 - anchorLogH);

        ctx.save();
        ctx.strokeStyle = LK.withAlpha(p.textMuted || '#9E988C', 0.72);
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(lh0), toYLog(le0));
        ctx.lineTo(toX(lh1), toYLog(le1));
        ctx.stroke();
        ctx.setLineDash([]);

        const lhLbl = LK.lerp(lh0, lh1, labelFrac);
        const leLbl = anchorLogE + orderP * (lhLbl - anchorLogH);
        const pxLbl = toX(lhLbl);
        const pyLbl = toYLog(leLbl);

        ctx.font = F.mono;
        const bw = ctx.measureText(label).width + 16;
        const minTopY = plotRect.y + 18;
        const maxBottomY = hasMachineZero
          ? (plotRect.y + plotRect.h - 74)
          : (plotRect.y + plotRect.h - 18);

        let lx;
        let ly;
        let align;
        if (placement === 'below') {
          lx = Math.min(pxLbl + 10, plotRect.x + plotRect.w - bw - 8);
          const lhAtLeft = xLogMin + ((lx - plotRect.x) / plotRect.w) * (xLogMax - xLogMin);
          const pyLineAtLeft = toYLog(anchorLogE + orderP * (lhAtLeft - anchorLogH));
          ly = LK.clamp(Math.max(pyLbl + 18, pyLineAtLeft + 18), minTopY, maxBottomY);
          align = 'left';
        } else {
          lx = Math.max(pxLbl - 10, plotRect.x + bw + 8);
          const lhAtRight = xLogMin + ((lx - plotRect.x) / plotRect.w) * (xLogMax - xLogMin);
          const pyLineAtRight = toYLog(anchorLogE + orderP * (lhAtRight - anchorLogH));
          ly = LK.clamp(Math.min(pyLbl - 16, pyLineAtRight - 18), minTopY, maxBottomY);
          align = 'right';
        }
        drawPillTag(ctx, label, lx, ly, p.textMuted || '#9E988C', p, align);
        ctx.restore();
      };

      if (state.caseKey === 'smooth') {
        const topP2 = Math.log10(Math.max(study.errors.femP1[0], study.errors.fdm[0], 1e-15));
        const topP3 = Math.log10(Math.max(study.errors.femP2[0], 1e-15));
        drawSlopeGuide(2, lhMax, topP2 + 0.36, 'O(h\u00b2)', {
          placement: 'above',
          labelFrac: 0.65,
          maxLogE: yMaxExp - 0.12
        });
        drawSlopeGuide(3, lhMax, topP3 - 0.36, 'O(h\u00b3)', {
          placement: 'below',
          labelFrac: 0.72,
          minLogE: yMinExp + 0.22
        });
      } else {
        const topP1 = Math.log10(Math.max(study.errors.femP1[0], 1e-15));
        const refP2Start = Math.log10(Math.max(study.errors.femP2[0], 1e-15));
        drawSlopeGuide(1, lhMax, topP1 + 0.22, 'O(h)', {
          placement: 'above',
          labelFrac: 0.34,
          maxLogE: yMaxExp - 0.14
        });
        drawSlopeGuide(2, lhMax, refP2Start - 0.28, 'O(h\u00b2)', {
          placement: 'below',
          labelFrac: 0.62,
          minLogE: yMinExp + (hasMachineZero ? 0.95 : 0.25)
        });
      }

      /* Draw each active method curve & markers */
      for (let sIdx = 0; sIdx < activeSeries.length; sIdx++) {
        const s = activeSeries[sIdx];
        const isExact = s.exact || s.values.every(function (v) { return v <= 1e-12; });

        if (isExact) {
          /* Pin machine-zero exact series cleanly above bottom axis */
          const pinY = plotRect.y + plotRect.h - 14;
          ctx.save();
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 2.0;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(toX(lhMin), pinY);
          ctx.lineTo(toX(lhMax), pinY);
          ctx.stroke();
          ctx.setLineDash([]);
          for (let i = 0; i < logHs.length; i++) {
            drawMarker(ctx, toX(logHs[i]), pinY, s.shape, s.color, 4.5);
          }
          drawPillTag(ctx, s.label + ': exact (\u2264 1e-14)', plotRect.x + plotRect.w * 0.5, pinY - 22, s.color, p, 'center');
          ctx.restore();
          continue;
        }

        ctx.save();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.lw;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        if (s.dash) ctx.setLineDash(s.dash);

        ctx.beginPath();
        for (let i = 0; i < logHs.length; i++) {
          const px = toX(logHs[i]);
          const py = toYLog(Math.log10(Math.max(s.values[i], 1e-15)));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        for (let i = 0; i < logHs.length; i++) {
          const px = toX(logHs[i]);
          const py = toYLog(Math.log10(Math.max(s.values[i], 1e-15)));
          drawMarker(ctx, px, py, s.shape, s.color, 4.8);
        }
        ctx.restore();
      }

      ctx.restore();

      shell.setReadout([
        { key: 'FDM / FVM p', val: fmtSlopeInfo(study.methods.fdm) + ' / ' + fmtSlopeInfo(study.methods.fvm) },
        { key: 'FEM P1 p', val: fmtSlopeInfo(study.methods.femP1) },
        { key: 'FEM P2 p', val: fmtSlopeInfo(study.methods.femP2) }
      ]);
    }

    render();

    return {
      onResize: function () { render(palOf(api)); },
      onThemeChange: function (pal) { render(pal); },
      onSlideEnter: function () { render(palOf(api)); }
    };
  });

  /* ========================================================================
     LAB 9: discretization-arena-lab
     Wide Side-by-Side FDM, FVM, and FEM Arena:
     Left ~60%: overlaid Exact + FDM + FVM + FEM P1 curves on crisp axes.
     Right ~36%: airy 3-row canvas comparison panel (Method, L2 Error,
     Flux Residual, Monotone status). Automatically stacks on narrow screens.
     ======================================================================== */
  EduDeck.registerLab('discretization-arena-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 330,
      ariaLabel: 'Side-by-side comparison arena of FDM, FVM, and FEM'
    });

    const state = {
      caseKey: 'layer',
      N: 10
    };

    LK.addSegControl(shell.toolbar, {
      style: 'pills',
      ariaLabel: 'Case',
      value: state.caseKey,
      options: [
        { value: 'smooth', label: 'Smooth' },
        { value: 'layer', label: 'Sharp Layer' },
        { value: 'jump', label: 'Material Jump' }
      ],
      onChange: function (v) {
        state.caseKey = v;
        render();
      }
    });

    LK.addSlider(shell.toolbar, {
      label: 'Resolution N',
      min: 6,
      max: 32,
      step: 2,
      value: state.N,
      width: 170,
      onInput: function (v) {
        state.N = Math.round(v);
        render();
      }
    });

    function render(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 330);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 20 || h < 20) return;

      LK.clearCanvas(ctx, w, h, p);

      const ker = DK();
      const N = state.N;
      let fdm;
      let fvm;
      let fem;
      let exactParams = {};

      if (state.caseKey === 'smooth') {
        fdm = ker.solveFDM('smooth', N);
        fvm = ker.solveFVM('smooth', N);
        fem = ker.solveFEM('smooth', N, { order: 1 });
      } else if (state.caseKey === 'layer') {
        exactParams = { pe: 24 };
        fdm = ker.solveFDM('layer', N, { pe: 24, scheme: 'central' });
        fvm = ker.solveFVM('layer', N, { pe: 24, scheme: 'upwind' });
        fem = ker.solveFEM('layer', N, { pe: 24, order: 1 });
      } else {
        exactParams = { kRatio: 20 };
        fdm = ker.solveFDM('jump', N, { kRatio: 20, form: 'naive' });
        fvm = ker.solveFVM('jump', N, { kRatio: 20 });
        fem = ker.solveFEM('jump', N, { kRatio: 20, order: 1 });
      }

      const exactPts = sampleExactCurve(state.caseKey, exactParams, 200);
      const isLight = p.theme === 'light';

      const rows = [
        {
          name: 'FDM',
          color: p.amber || '#D49B38',
          l2: fdm.l2Error,
          res: fdm.conservationError,
          mono: checkMonotone(fdm.u, state.caseKey)
        },
        {
          name: 'FVM',
          color: p.teal || '#52A391',
          l2: fvm.l2Error,
          res: fvm.conservationError,
          mono: checkMonotone(fvm.u, state.caseKey)
        },
        {
          name: 'FEM P1',
          color: p.cardinal || '#D14D41',
          l2: fem.l2Error,
          res: fem.conservationError,
          mono: checkMonotone(fem.u, state.caseKey)
        }
      ];

      const minTableW = 356;
      const sideBySide = w >= 820 && (w * 0.38) >= minTableW;
      const gutter = 22;

      let leftZone;
      let rightZone;
      if (sideBySide) {
        const rightW = Math.max(minTableW, Math.round(w * 0.38));
        const leftW = Math.max(200, w - rightW - gutter - 16);
        leftZone = { x: 8, y: 8, w: leftW, h: h - 16 };
        rightZone = { x: leftZone.x + leftZone.w + gutter, y: 12, w: rightW - 8, h: h - 24 };
      } else {
        const tableH = Math.min(144, Math.floor(h * 0.43));
        leftZone = { x: 8, y: 8, w: w - 16, h: Math.max(120, h - tableH - 22) };
        rightZone = { x: 12, y: leftZone.y + leftZone.h + 10, w: w - 24, h: tableH };
      }

      /* --- LEFT ZONE: Overlaid Curves --- */
      const legendItems = [
        { label: 'Exact', color: p.inkStrong || p.text || '#F5F2EB', dash: [6, 4], lw: 2.0 },
        { label: 'FDM', color: p.amber || '#D49B38', lw: 2.3, marker: 'square' },
        { label: state.caseKey === 'layer' ? 'FVM (Upw)' : 'FVM', color: p.teal || '#52A391', kind: 'dot' },
        { label: 'FEM P1', color: p.cardinal || '#D14D41', lw: 2.4 }
      ];

      let minU = 0;
      let maxU = 1;
      const allArrs = [fdm.u, fvm.u, fem.u];
      for (let a = 0; a < allArrs.length; a++) {
        for (let i = 0; i < allArrs[a].length; i++) {
          if (allArrs[a][i] < minU) minU = allArrs[a][i];
          if (allArrs[a][i] > maxU) maxU = allArrs[a][i];
        }
      }
      const spanU = Math.max(1, maxU - minU);
      const yMin = minU < -1e-4 ? Math.max(-1.2, Math.floor((minU - 0.10 * spanU) * 10) / 10) : -0.05;
      const yMax = Math.min(1.6, Math.max(1.10, Math.ceil((maxU + 0.08 * spanU) * 10) / 10));

      const yPad = computeYAxisPadding(ctx, [fmtFixed(yMin, 1), fmtFixed(yMax, 1), '0.5'], true);
      const padL = yPad.padL;
      const padR = 14;
      const legendH = measureLegendHeight(ctx, Math.max(120, leftZone.w - padL - padR), legendItems);
      const padT = legendH + 8;
      const padB = 46;

      drawTopLegend(ctx, leftZone.x + padL, leftZone.y, Math.max(120, leftZone.w - padL - padR), legendItems, p);

      const plotRect = {
        x: leftZone.x + padL,
        y: leftZone.y + padT,
        w: Math.max(60, leftZone.w - padL - padR),
        h: Math.max(60, leftZone.h - padT - padB)
      };

      const xPad = 0.025;
      const axes = LK.drawAxesFrame(ctx, plotRect, p, {
        xMin: -xPad,
        xMax: 1 + xPad,
        yMin: yMin,
        yMax: yMax,
        xTicks: [0, 0.25, 0.5, 0.75, 1],
        xFormat: function (v) { return fmtFixed(v, 2); },
        yFormat: function (v) { return fmtFixed(v, 1); },
        xLabel: 'Position x',
        yLabel: 'Solution u',
        yLabelOffset: yPad.yLabelOffset
      });
      const toX = axes.toX;
      const toY = axes.toY;

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();

      if (state.caseKey === 'jump') {
        const midX = toX(0.5);
        ctx.fillStyle = LK.withAlpha(p.blue || '#6B96C2', isLight ? 0.05 : 0.06);
        ctx.fillRect(plotRect.x, plotRect.y, midX - plotRect.x, plotRect.h);
        ctx.fillStyle = LK.withAlpha(p.amber || '#D49B38', isLight ? 0.06 : 0.07);
        ctx.fillRect(midX, plotRect.y, plotRect.x + plotRect.w - midX, plotRect.h);
        ctx.strokeStyle = LK.withAlpha(p.inkStrong || p.text || '#F5F2EB', 0.42);
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(midX, plotRect.y);
        ctx.lineTo(midX, plotRect.y + plotRect.h);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      /* Exact dashed curve */
      drawExactCurve(ctx, exactPts, toX, toY, p, { lw: 2.0 });

      /* FEM P1 piecewise linear */
      drawPolyline(ctx, fem.nodes, fem.u, toX, toY, p.cardinal || '#D14D41', 2.4);

      /* FDM nodal polyline + squares */
      drawPolyline(ctx, fdm.xs, fdm.u, toX, toY, p.amber || '#D49B38', 2.2);
      const stride = N > 18 ? 2 : 1;
      for (let i = 0; i < fdm.xs.length; i += stride) {
        drawMarker(ctx, toX(fdm.xs[i]), toY(fdm.u[i]), 'square', p.amber || '#D49B38', 3.4);
      }

      /* FVM cell-center dots + mini cell caps */
      for (let i = 0; i < fvm.centers.length; i += stride) {
        const cx = toX(fvm.centers[i]);
        const cy = toY(fvm.u[i]);
        const halfW = Math.max(2.5, (toX(fvm.faces[i + 1]) - toX(fvm.faces[i])) * 0.32);
        ctx.strokeStyle = LK.withAlpha(p.teal || '#52A391', 0.80);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - halfW, cy);
        ctx.lineTo(cx + halfW, cy);
        ctx.stroke();
        drawMarker(ctx, cx, cy, 'circle', p.teal || '#52A391', 3.8);
      }

      ctx.restore();

      /* --- RIGHT ZONE: Airy 3-Row Live Comparison Table --- */
      ctx.save();
      const tx = rightZone.x;
      const tw = rightZone.w;
      const panelH = sideBySide ? Math.min(238, rightZone.h) : rightZone.h;
      const ty = sideBySide
        ? Math.round(rightZone.y + (rightZone.h - panelH) * 0.45)
        : rightZone.y;

      /* Clean uniform architectural frame (no heavy decoration) */
      ctx.fillStyle = p.surface || '#1C1C1A';
      ctx.strokeStyle = p.borderStrong || p.axis || 'rgba(236, 232, 224, 0.25)';
      ctx.lineWidth = 1;
      ctx.fillRect(tx, ty, tw, panelH);
      ctx.strokeRect(tx + 0.5, ty + 0.5, tw - 1, panelH - 1);

      /* Column anchors measured safely for 15px mono values across all widths */
      const compactTbl = tw < 340;
      const colMethod = tx + (compactTbl ? 10 : 14);
      const colMono = tx + tw - (compactTbl ? 10 : 14);
      const colFlux = compactTbl ? (tx + Math.round(tw * 0.80)) : (colMono - 56);
      const colErr = compactTbl ? (tx + Math.round(tw * 0.54)) : (colFlux - 92);
      const wMethodMax = Math.max(44, colErr - colMethod - 74);
      const wErrMax = Math.max(52, colErr - (colMethod + 64));
      const wFluxMax = Math.max(54, colFlux - colErr - 8);
      const wMonoMax = Math.max(32, colMono - colFlux - 6);

      const headerH = 38;
      const rowH = Math.floor((panelH - headerH - 6) / 3);

      /* Header row */
      ctx.font = F.sansBold;
      ctx.fillStyle = p.textMuted || '#9E988C';
      ctx.textBaseline = 'middle';
      const headY = ty + headerH * 0.5 + 1;

      ctx.textAlign = 'left';
      drawFitted(ctx, 'Method', colMethod, headY, wMethodMax + 17);
      ctx.textAlign = 'right';
      drawFitted(ctx, 'L\u00b2 Err', colErr, headY, wErrMax);
      drawFitted(ctx, 'Flux Res', colFlux, headY, wFluxMax);
      drawFitted(ctx, 'Mono', colMono, headY, wMonoMax);

      ctx.strokeStyle = p.borderStrong || p.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx + 10, ty + headerH + 0.5);
      ctx.lineTo(tx + tw - 10, ty + headerH + 0.5);
      ctx.stroke();

      /* 3 Data Rows */
      let bestRow = rows[0];
      for (let i = 1; i < rows.length; i++) {
        if (rows[i].l2 < bestRow.l2) bestRow = rows[i];
      }

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const ryTop = ty + headerH + i * rowH;
        const ryMid = ryTop + rowH * 0.5 + 1;

        if (i > 0) {
          ctx.strokeStyle = p.border || 'rgba(236, 232, 224, 0.14)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(tx + 10, ryTop + 0.5);
          ctx.lineTo(tx + tw - 10, ryTop + 0.5);
          ctx.stroke();
        }

        /* Method swatch square + label */
        ctx.fillStyle = r.color;
        ctx.fillRect(colMethod, ryMid - 5, 10, 10);

        ctx.font = F.sansBold;
        ctx.fillStyle = p.inkStrong || p.text || '#F5F2EB';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawFitted(ctx, r.name, colMethod + 16, ryMid, wMethodMax);

        /* L2 Error */
        ctx.font = F.mono;
        ctx.fillStyle = (r === bestRow) ? (p.teal || '#52A391') : (p.text || '#ECE8DF');
        ctx.textAlign = 'right';
        drawFitted(ctx, fmtErr(r.l2), colErr, ryMid, wErrMax);

        /* Conservation Flux Residual */
        const isConserved = Math.abs(r.res) < 1e-13;
        ctx.fillStyle = isConserved ? (p.teal || '#52A391') : (p.amber || '#D49B38');
        drawFitted(ctx, fmtRes(r.res), colFlux, ryMid, wFluxMax);

        /* Monotone status */
        ctx.font = F.monoBold;
        ctx.fillStyle = r.mono ? (p.teal || '#52A391') : (p.cardinal || '#D14D41');
        drawFitted(ctx, r.mono ? 'Yes' : 'No', colMono, ryMid, wMonoMax);
      }

      ctx.restore();

      shell.setReadout([
        { key: 'Best L\u00b2 error', val: bestRow.name + ' (' + fmtErr(bestRow.l2) + ')' },
        { key: 'FVM residual', val: fmtRes(fvm.conservationError) },
        { key: 'Spacing h', val: fmtFixed(1 / N, 3) }
      ]);
    }

    render();

    return {
      onResize: function () { render(palOf(api)); },
      onThemeChange: function (pal) { render(pal); },
      onSlideEnter: function () { render(palOf(api)); }
    };
  });
})();
