/* ==========================================================================
 * Time-Integration Methods & Stability: Stability & ODE Labs (Labs 01-09)
 *
 * Supports multi-slide focused views via `api.config.view` (with `'all'` fallback):
 *   1. hero-stability-phase   (default)
 *   2. ivp-discretization-lab ('trajectory' | 'error' | 'all')
 *   3. dahlquist-stability-lab('iterates' | 'plane' | 'all')
 *   4. euler-theta-lab        ('fe-be' | 'theta' | 'all')
 *   5. rk-family-lab          ('stages' | 'convergence' | 'all')
 *   6. adaptive-rk-lab        ('error-est' | 'stepsize' | 'all')
 *   7. lmm-rootlocus-lab      ('locus' | 'roots' | 'all')
 *   8. bdf-stiff-lab          ('regions' | 'wedge' | 'all')
 *   9. stiffness-lab          ('explicit-blowup' | 'a-vs-l' | 'all')
 *
 * All numerical data comes directly from window.TimeIntKernels (double precision).
 * Strict >= 15px canvas font floor via EduDeck.LabKit.FONTS everywhere.
 * Scoped DOM per mountEl (zero global document.getElementById calls).
 * ========================================================================== */

(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const LK = EduDeck.LabKit;
  const TK = window.TimeIntKernels;

  if (!LK || !TK || typeof EduDeck.registerLab !== 'function') {
    return;
  }

  const F = LK.FONTS;

  /* =========================================================================
   * Shared Caches, Marching Squares Contour Extractor & Canvas Plot Utilities
   * ========================================================================= */

  const STABILITY_GRID_CACHE = new Map();
  const BITMAP_CACHE = new Map();
  const MAX_CACHE_ENTRIES = 80;

  /* Exact BDF7 (zero-unstable, max |zeta(0)| ~ 1.031) & textbook zero-unstable 2-step LMM */
  const BDF7_COEFF = {
    alpha: [
      -60 / 1089,
      490 / 1089,
      -1764 / 1089,
      3675 / 1089,
      -4900 / 1089,
      4410 / 1089,
      -2940 / 1089,
      1.0
    ],
    beta: [0, 0, 0, 0, 0, 0, 0, 420 / 1089],
    order: 7,
    k: 7,
    name: 'BDF7 (Zero-Unstable)'
  };

  const UNSTABLE_2STEP_COEFF = {
    alpha: [-1.5, 0.5, 1.0],
    beta: [0.25, 2.25, 0.0],
    order: 2,
    k: 2,
    name: 'Unstable 2-Step (ζ=-1.5)'
  };

  function getLabView(api) {
    return (api && api.config && api.config.view) || 'all';
  }

  function setBoundedCache(map, key, val) {
    if (map.size >= MAX_CACHE_ENTRIES) {
      const oldest = map.keys().next().value;
      map.delete(oldest);
    }
    map.set(key, val);
  }

  function makeGridKey(methodId, bounds, nx, ny, paramKey) {
    return [
      methodId,
      paramKey || '',
      bounds.xMin.toFixed(3),
      bounds.xMax.toFixed(3),
      bounds.yMin.toFixed(3),
      bounds.yMax.toFixed(3),
      nx,
      ny
    ].join('|');
  }

  function getCachedStabilityGrid(methodId, bounds, nx, ny, opts, paramKey) {
    const key = makeGridKey(methodId, bounds, nx, ny, paramKey);
    let entry = STABILITY_GRID_CACHE.get(key);
    if (!entry) {
      const grid = TK.stabilityGrid(methodId, bounds, nx, ny, opts);
      entry = { key: key, grid: grid, contours: {} };
      setBoundedCache(STABILITY_GRID_CACHE, key, entry);
    }
    return entry;
  }

  /* 16-case Marching Squares segment extractor on a 2D stability grid */
  const MS_TABLE = [
    [],
    [[3, 0]],
    [[0, 1]],
    [[3, 1]],
    [[1, 2]],
    [[3, 2], [0, 1]],
    [[0, 2]],
    [[3, 2]],
    [[3, 2]],
    [[0, 2]],
    [[3, 0], [1, 2]],
    [[1, 2]],
    [[3, 1]],
    [[0, 1]],
    [[3, 0]],
    []
  ];

  function safeGridVal(v) {
    if (!Number.isFinite(v)) return 1e3;
    return v > 1e3 ? 1e3 : v;
  }

  function getCachedContour(gridEntry, level) {
    const lk = level.toFixed(3);
    if (gridEntry.contours[lk]) return gridEntry.contours[lk];

    const g = gridEntry.grid;
    const nx = g.nx;
    const ny = g.ny;
    const xs = g.xs;
    const ys = g.ys;
    const vals = g.values;
    const segs = [];

    function interpEdge(edge, x0, x1, y0, y1, v00, v10, v11, v01) {
      let denom, t;
      if (edge === 0) {
        denom = v10 - v00;
        t = Math.abs(denom) > 1e-12 ? LK.clamp((level - v00) / denom, 0, 1) : 0.5;
        return [x0 + t * (x1 - x0), y0];
      }
      if (edge === 1) {
        denom = v11 - v10;
        t = Math.abs(denom) > 1e-12 ? LK.clamp((level - v10) / denom, 0, 1) : 0.5;
        return [x1, y0 + t * (y1 - y0)];
      }
      if (edge === 2) {
        denom = v11 - v01;
        t = Math.abs(denom) > 1e-12 ? LK.clamp((level - v01) / denom, 0, 1) : 0.5;
        return [x0 + t * (x1 - x0), y1];
      }
      denom = v01 - v00;
      t = Math.abs(denom) > 1e-12 ? LK.clamp((level - v00) / denom, 0, 1) : 0.5;
      return [x0, y0 + t * (y1 - y0)];
    }

    for (let j = 0; j < ny - 1; j++) {
      const y0 = ys[j];
      const y1 = ys[j + 1];
      const r0 = j * nx;
      const r1 = (j + 1) * nx;
      for (let i = 0; i < nx - 1; i++) {
        const v00 = safeGridVal(vals[r0 + i]);
        const v10 = safeGridVal(vals[r0 + i + 1]);
        const v11 = safeGridVal(vals[r1 + i + 1]);
        const v01 = safeGridVal(vals[r1 + i]);

        let code = 0;
        if (v00 <= level) code |= 1;
        if (v10 <= level) code |= 2;
        if (v11 <= level) code |= 4;
        if (v01 <= level) code |= 8;
        if (code === 0 || code === 15) continue;

        const pairs = MS_TABLE[code];
        const x0 = xs[i];
        const x1 = xs[i + 1];
        for (let p = 0; p < pairs.length; p++) {
          const eA = interpEdge(pairs[p][0], x0, x1, y0, y1, v00, v10, v11, v01);
          const eB = interpEdge(pairs[p][1], x0, x1, y0, y1, v00, v10, v11, v01);
          segs.push(eA[0], eA[1], eB[0], eB[1]);
        }
      }
    }

    const out = new Float32Array(segs);
    gridEntry.contours[lk] = out;
    return out;
  }

  /* Render and cache offscreen stability-region bitmap for instant 60fps draws */
  function getStabilityBitmap(gridEntry, pal, stableColor, opts) {
    const o = opts || {};
    const alphaStable = typeof o.alphaStable === 'number' ? o.alphaStable : (pal.theme === 'dark' ? 0.24 : 0.18);
    const alphaCore = typeof o.alphaCore === 'number' ? o.alphaCore : (pal.theme === 'dark' ? 0.14 : 0.10);
    const unstableColor = o.unstableColor || '';
    const alphaUnstable = typeof o.alphaUnstable === 'number' ? o.alphaUnstable : 0;

    const bKey = [
      gridEntry.key,
      pal.theme,
      stableColor,
      alphaStable.toFixed(2),
      alphaCore.toFixed(2),
      unstableColor,
      alphaUnstable.toFixed(2)
    ].join('|');

    let off = BITMAP_CACHE.get(bKey);
    if (off) return off;

    const g = gridEntry.grid;
    const nx = g.nx;
    const ny = g.ny;
    off = document.createElement('canvas');
    off.width = nx;
    off.height = ny;
    const octx = off.getContext('2d');
    const img = octx.createImageData(nx, ny);
    const data = img.data;
    const rgbS = LK.parseColorRgb(stableColor);
    const rgbU = unstableColor ? LK.parseColorRgb(unstableColor) : [0, 0, 0];

    for (let py = 0; py < ny; py++) {
      const gy = ny - 1 - py;
      const gRow = gy * nx;
      const pRow = py * nx;
      for (let px = 0; px < nx; px++) {
        const val = g.values[gRow + px];
        const idx = (pRow + px) * 4;
        if (Number.isFinite(val) && val <= 1.0 + 1e-6) {
          const coreBoost = val <= 0.5 ? alphaCore : alphaCore * LK.clamp((1.0 - val) / 0.5, 0, 1) * 0.55;
          const a = Math.round(LK.clamp(alphaStable + coreBoost, 0, 0.92) * 255);
          data[idx] = rgbS[0];
          data[idx + 1] = rgbS[1];
          data[idx + 2] = rgbS[2];
          data[idx + 3] = a;
        } else if (alphaUnstable > 0) {
          data[idx] = rgbU[0];
          data[idx + 1] = rgbU[1];
          data[idx + 2] = rgbU[2];
          data[idx + 3] = Math.round(LK.clamp(alphaUnstable, 0, 0.8) * 255);
        } else {
          data[idx + 3] = 0;
        }
      }
    }

    octx.putImageData(img, 0, 0);
    setBoundedCache(BITMAP_CACHE, bKey, off);
    return off;
  }

  function strokeContour(ctx, segs, toX, toY, color, lw, dash) {
    if (!segs || segs.length === 0) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 2;
    ctx.lineCap = 'round';
    if (dash && dash.length) ctx.setLineDash(dash);
    ctx.beginPath();
    for (let i = 0; i < segs.length; i += 4) {
      ctx.moveTo(toX(segs[i]), toY(segs[i + 1]));
      ctx.lineTo(toX(segs[i + 2]), toY(segs[i + 3]));
    }
    ctx.stroke();
    ctx.restore();
  }

  function clipPlot(ctx, box, drawFn) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    drawFn();
    ctx.restore();
  }

  function drawPanelHeader(ctx, x, y, w, title, rightText, pal, titleColor) {
    ctx.save();
    ctx.font = F.sansBold;
    ctx.fillStyle = titleColor || pal.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const titleW = ctx.measureText(title).width;
    ctx.fillText(title, x, y);
    if (rightText) {
      ctx.font = F.mono;
      const rightW = ctx.measureText(rightText).width;
      if (titleW + rightW + 14 <= w) {
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(rightText, x + w, y);
      }
    }
    ctx.restore();
  }

  /* Draw panel header + legend strip across full panel width, returning safe plot box */
  function drawPanelHeaderAndLegend(ctx, panel, opts, pal) {
    const padL = opts.padL || 62;
    const padR = opts.padR || 20;
    const padB = opts.padB || 44;
    const headerX = panel.x + 12;
    const headerW = Math.max(80, panel.w - 24);
    const titleY = panel.y + 4;

    drawPanelHeader(ctx, headerX, titleY, headerW, opts.title || '', opts.rightText || '', pal, opts.titleColor);

    let plotTop = panel.y + 32;
    if (opts.legend && opts.legend.length) {
      const legY = panel.y + 25;
      const legInfo = LK.drawLegendRow(ctx, opts.legend, headerX, legY, headerW, pal, {
        itemGap: opts.itemGap || 12,
        rowH: opts.rowH || 21
      });
      plotTop = legY + legInfo.height + 8;
    }

    return {
      x: panel.x + padL,
      y: plotTop,
      w: Math.max(76, panel.w - padL - padR),
      h: Math.max(64, panel.y + panel.h - plotTop - padB)
    };
  }

  /* Fit a proportional centered sub-box inside a plot box for isotropic complex planes */
  function fitAspectBox(box, xSpan, ySpan) {
    const targetAspect = xSpan / (ySpan || 1);
    const curAspect = box.w / (box.h || 1);
    let w = box.w;
    let h = box.h;
    if (curAspect > targetAspect) {
      w = Math.max(80, Math.floor(box.h * targetAspect));
    } else {
      h = Math.max(80, Math.floor(box.w / targetAspect));
    }
    return {
      x: box.x + Math.floor((box.w - w) * 0.5),
      y: box.y + Math.floor((box.h - h) * 0.5),
      w: w,
      h: h
    };
  }

  function formatComplex(re, im, digits) {
    const d = typeof digits === 'number' ? digits : 2;
    const sIm = im < 0 ? ' - ' : ' + ';
    return LK.fmt(re, d) + sIm + LK.fmt(Math.abs(im), d) + 'i';
  }

  function wrapPi(angle) {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  function bindCanvasDrag(canvas, getBox, getBounds, onMoveValue) {
    let dragging = false;

    function updateFromEvent(ev) {
      const box = getBox();
      const bounds = getBounds();
      if (!box || !bounds || box.w < 10 || box.h < 10) return false;
      const rect = canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      if (!dragging) {
        const margin = 18;
        if (px < box.x - margin || px > box.x + box.w + margin ||
            py < box.y - margin || py > box.y + box.h + margin) {
          return false;
        }
      }
      const u = LK.clamp((px - box.x) / box.w, 0, 1);
      const v = LK.clamp((box.y + box.h - py) / box.h, 0, 1);
      const re = bounds.xMin + u * (bounds.xMax - bounds.xMin);
      const im = bounds.yMin + v * (bounds.yMax - bounds.yMin);
      onMoveValue(re, im);
      return true;
    }

    canvas.addEventListener('pointerdown', function (ev) {
      if (updateFromEvent(ev)) {
        dragging = true;
        try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
        ev.preventDefault();
      }
    });

    canvas.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      updateFromEvent(ev);
      ev.preventDefault();
    });

    function endDrag(ev) {
      if (!dragging) return;
      dragging = false;
      try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
  }

  function drawCrosshairProbe(ctx, px, py, box, color, pal, labelText) {
    ctx.save();
    LK.drawDashed(ctx, box.x, py, box.x + box.w, py, LK.withAlpha(color, 0.36), [4, 4], 1.1);
    LK.drawDashed(ctx, px, box.y, px, box.y + box.h, LK.withAlpha(color, 0.36), [4, 4], 1.1);

    ctx.beginPath();
    ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.fillStyle = LK.withAlpha(color, 0.22);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = pal.surface;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (labelText) {
      const above = py - box.y > 40;
      const ly = above ? py - 24 : py + 24;
      LK.drawLabelPill(ctx, labelText, px, ly, pal, {
        font: F.mono,
        color: color,
        border: LK.withAlpha(color, 0.65),
        bg: LK.withAlpha(pal.surface, 0.94),
        clampTo: box,
        clampPad: 6
      });
    }
    ctx.restore();
  }

  function setStatusChip(chipObj, text, tone) {
    if (!chipObj || !chipObj.val) return;
    chipObj.val.textContent = text;
    if (tone === 'safe') chipObj.val.style.color = 'var(--teal)';
    else if (tone === 'warn') chipObj.val.style.color = 'var(--amber)';
    else if (tone === 'danger') chipObj.val.style.color = 'var(--cardinal)';
    else if (tone === 'info') chipObj.val.style.color = 'var(--blue)';
    else chipObj.val.style.color = '';
  }

  function computeSideBySideBoxes(w, h, opts) {
    const o = opts || {};
    const stacked = w < (o.breakpoint || 560);
    const padL = o.padL || 62;
    const padR = o.padR || 20;
    const padT = o.padT || 54;
    const padB = o.padB || 44;
    const gap = o.gap || 24;
    const ratio = o.leftRatio || 0.52;

    if (!stacked) {
      const availW = w - gap;
      const leftPanelW = Math.floor(availW * ratio);
      const rightPanelW = availW - leftPanelW;
      return {
        stacked: false,
        leftPanel: { x: 0, y: 0, w: leftPanelW, h: h },
        rightPanel: { x: leftPanelW + gap, y: 0, w: rightPanelW, h: h },
        leftBox: {
          x: padL,
          y: padT,
          w: Math.max(80, leftPanelW - padL - padR),
          h: Math.max(80, h - padT - padB)
        },
        rightBox: {
          x: leftPanelW + gap + padL,
          y: padT,
          w: Math.max(80, rightPanelW - padL - padR),
          h: Math.max(80, h - padT - padB)
        }
      };
    }

    const vGap = 18;
    const topPanelH = Math.floor((h - vGap) * 0.52);
    const botPanelH = h - vGap - topPanelH;
    return {
      stacked: true,
      leftPanel: { x: 0, y: 0, w: w, h: topPanelH },
      rightPanel: { x: 0, y: topPanelH + vGap, w: w, h: botPanelH },
      leftBox: {
        x: padL,
        y: padT,
        w: Math.max(80, w - padL - padR),
        h: Math.max(70, topPanelH - padT - padB)
      },
      rightBox: {
        x: padL,
        y: topPanelH + vGap + padT,
        w: Math.max(80, w - padL - padR),
        h: Math.max(70, botPanelH - padT - padB)
      }
    };
  }

  /* =========================================================================
   * LAB 1: hero-stability-phase (Slide 01 · Full-Bleed Hero)
   * ========================================================================= */

  EduDeck.registerLab('hero-stability-phase', function (mountEl, api) {
    mountEl.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.cursor = 'crosshair';
    mountEl.appendChild(canvas);

    const HERO_BOUNDS = { xMin: -4.6, xMax: 1.8, yMin: -3.4, yMax: 3.4 };
    const HERO_GRID_N = 136;

    const state = {
      active: true,
      pointerControlled: false,
      lastPointerMs: 0,
      targetRe: -1.35,
      targetIm: 1.45,
      zRe: -1.35,
      zIm: 1.45,
      phase: 0,
      geom: null
    };

    function getHeroMapping(w, h) {
      const spanX = HERO_BOUNDS.xMax - HERO_BOUNDS.xMin;
      const spanY = HERO_BOUNDS.yMax - HERO_BOUNDS.yMin;
      const isWide = w >= 820;
      const scale = Math.min((w * (isWide ? 0.56 : 0.86)) / spanX, (h * 0.82) / spanY);
      const centerRe = -1.35;
      const cx = isWide ? w * 0.67 : w * 0.52;
      const cy = h * 0.49;

      function toX(re) { return cx + (re - centerRe) * scale; }
      function toY(im) { return cy - im * scale; }
      function fromX(px) { return centerRe + (px - cx) / scale; }
      function fromY(py) { return (cy - py) / scale; }

      return {
        scale: scale,
        toX: toX,
        toY: toY,
        fromX: fromX,
        fromY: fromY,
        gridBox: {
          x: toX(HERO_BOUNDS.xMin),
          y: toY(HERO_BOUNDS.yMax),
          w: spanX * scale,
          h: spanY * scale
        }
      };
    }

    const slideEl = mountEl.closest('.slide') || mountEl;
    function onPointerMove(ev) {
      if (!state.active || !state.geom) return;
      const rect = canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const re = LK.clamp(state.geom.fromX(px), HERO_BOUNDS.xMin + 0.15, HERO_BOUNDS.xMax - 0.15);
      const im = LK.clamp(state.geom.fromY(py), HERO_BOUNDS.yMin + 0.25, HERO_BOUNDS.yMax - 0.25);
      state.targetRe = re;
      state.targetIm = im;
      state.pointerControlled = true;
      state.lastPointerMs = performance.now();
    }

    slideEl.addEventListener('pointermove', onPointerMove, { passive: true });

    function draw() {
      const fit = LK.fitCanvas(canvas, 320);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isDark = pal.theme === 'dark';

      const geom = getHeroMapping(w, h);
      state.geom = geom;
      const toX = geom.toX;
      const toY = geom.toY;
      const gBox = geom.gridBox;

      /* 1. Background fill */
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      /* 2. CN / BE Left Half-Plane Re(z) <= 0 subtle wash */
      const xZero = toX(0);
      ctx.fillStyle = LK.withAlpha(pal.teal, isDark ? 0.045 : 0.05);
      ctx.fillRect(0, 0, LK.clamp(xZero, 0, w), h);

      /* 3. Complex grid hairlines across full viewport */
      const reMinVis = Math.floor(geom.fromX(0));
      const reMaxVis = Math.ceil(geom.fromX(w));
      const imMinVis = Math.floor(geom.fromY(h));
      const imMaxVis = Math.ceil(geom.fromY(0));

      ctx.save();
      ctx.strokeStyle = LK.withAlpha(pal.text, isDark ? 0.055 : 0.075);
      ctx.lineWidth = 1;
      for (let gx = reMinVis; gx <= reMaxVis; gx++) {
        const px = Math.round(toX(gx)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, h);
        ctx.stroke();
      }
      for (let gy = imMinVis; gy <= imMaxVis; gy++) {
        const py = Math.round(toY(gy)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(w, py);
        ctx.stroke();
      }

      /* Principal real & imaginary axes */
      ctx.strokeStyle = LK.withAlpha(pal.axis, isDark ? 0.62 : 0.58);
      ctx.lineWidth = 1.4;
      const yZero = Math.round(toY(0)) + 0.5;
      const xZeroR = Math.round(xZero) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, yZero);
      ctx.lineTo(w, yZero);
      ctx.moveTo(xZeroR, 0);
      ctx.lineTo(xZeroR, h);
      ctx.stroke();

      /* Highlight CN / BE stability boundary along Re(z) = 0 */
      LK.drawDashed(ctx, xZeroR, 28, xZeroR, h - 28, LK.withAlpha(pal.teal, isDark ? 0.42 : 0.40), [6, 6], 1.6);
      ctx.restore();

      /* 4. Cached real nested stability regions: RK4 -> RK3 -> RK2 -> FE */
      const layers = [
        { id: 'rk4', color: pal.teal, alpha: isDark ? 0.16 : 0.13, lw: 2.3, label: 'RK4', lx: -2.05, ly: 2.88 },
        { id: 'rk3', color: pal.blue, alpha: isDark ? 0.14 : 0.12, lw: 1.9, label: 'RK3', lx: -2.15, ly: 1.85 },
        { id: 'rk2', color: pal.amber, alpha: isDark ? 0.14 : 0.12, lw: 1.8, label: 'RK2', lx: -1.75, ly: 1.18 },
        { id: 'fe', color: pal.cardinal, alpha: isDark ? 0.15 : 0.13, lw: 2.0, label: 'FE', lx: -1.0, ly: 0.72 }
      ];

      for (let k = 0; k < layers.length; k++) {
        const ly = layers[k];
        const entry = getCachedStabilityGrid(ly.id, HERO_BOUNDS, HERO_GRID_N, HERO_GRID_N);
        const bmp = getStabilityBitmap(entry, pal, ly.color, {
          alphaStable: ly.alpha,
          alphaCore: isDark ? 0.05 : 0.04
        });
        ctx.drawImage(bmp, gBox.x, gBox.y, gBox.w, gBox.h);
        const contour = getCachedContour(entry, 1.0);
        strokeContour(ctx, contour, toX, toY, LK.withAlpha(ly.color, isDark ? 0.90 : 0.88), ly.lw);
      }

      /* 5. Clean method boundary tags on the right half */
      ctx.save();
      ctx.font = F.mono;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let k = 0; k < layers.length; k++) {
        const ly = layers[k];
        const tx = toX(ly.lx);
        const ty = toY(ly.ly);
        if (tx > w * 0.42 && tx < w - 36 && ty > 28 && ty < h - 36) {
          ctx.fillStyle = LK.withAlpha(ly.color, isDark ? 0.94 : 0.94);
          ctx.fillText(ly.label, tx, ty);
        }
      }
      if (xZero < w - 90) {
        ctx.textAlign = 'left';
        ctx.fillStyle = LK.withAlpha(pal.teal, 0.88);
        ctx.fillText('CN / BE', xZero + 10, Math.max(54, toY(2.85)));
      }
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.fillText('Re(z)', w - 22, yZero - 14);
      ctx.textAlign = 'left';
      ctx.fillText('Im(z)', xZero + 10, 26);
      ctx.restore();

      /* 6. Real ODE amplification at live probe z = lambda * dt */
      const Rrk4 = TK.stabilityFunction('rk4', state.zRe, state.zIm);
      const isStable = Rrk4.abs <= 1.0 + 1e-9;
      const probeCol = isStable ? pal.teal : pal.cardinal;
      const px = toX(state.zRe);
      const py = toY(state.zIm);

      /* Animated discrete ODE spiral ribbon anchored around probe z */
      const nSteps = 34;
      const ribbonRadius = Math.min(geom.scale * 0.95, 92);

      ctx.save();
      ctx.beginPath();
      let prevDrawn = false;
      const stepPhase = state.phase * 0.65;
      for (let n = 0; n <= nSteps; n++) {
        const powR = TK.cPow([Rrk4.re, Rrk4.im], n);
        const mag = Math.hypot(powR[0], powR[1]);
        if (!Number.isFinite(mag) || mag > 3.6) break;
        const rot = stepPhase + n * 0.08;
        const cRot = Math.cos(rot);
        const sRot = Math.sin(rot);
        const rx = powR[0] * cRot - powR[1] * sRot;
        const ry = powR[0] * sRot + powR[1] * cRot;
        const sx = px + rx * ribbonRadius;
        const sy = py - ry * ribbonRadius;
        if (!prevDrawn) {
          ctx.moveTo(sx, sy);
          prevDrawn = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.strokeStyle = LK.withAlpha(probeCol, isDark ? 0.55 : 0.52);
      ctx.lineWidth = 2.0;
      ctx.stroke();

      /* Animated glowing pulse dot traversing the discrete spiral */
      const pulseN = (state.phase * 4.5) % 18;
      const pulsePow = TK.cPow([Rrk4.re, Rrk4.im], pulseN);
      const pulseMag = Math.hypot(pulsePow[0], pulsePow[1]);
      if (Number.isFinite(pulseMag) && pulseMag <= 3.6) {
        const rotP = stepPhase + pulseN * 0.08;
        const prx = pulsePow[0] * Math.cos(rotP) - pulsePow[1] * Math.sin(rotP);
        const pry = pulsePow[0] * Math.sin(rotP) + pulsePow[1] * Math.cos(rotP);
        ctx.beginPath();
        ctx.arc(px + prx * ribbonRadius, py - pry * ribbonRadius, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = probeCol;
        ctx.fill();
      }
      ctx.restore();

      /* Probe handle crosshair */
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 12, 0, Math.PI * 2);
      ctx.fillStyle = LK.withAlpha(probeCol, 0.18);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = probeCol;
      ctx.fill();
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      /* 7. Compact bottom-right live trajectory waveform inset (clear of hero text) */
      if (w >= 640 && h >= 360) {
        const rw = Math.min(336, Math.max(268, Math.floor(w * 0.27)));
        const rh = 112;
        const rx = w - rw - 28;
        const ry = h - rh - 24;

        ctx.save();
        LK.drawRoundRect(ctx, rx, ry, rw, rh, 2);
        ctx.fillStyle = LK.withAlpha(pal.surface, isDark ? 0.88 : 0.94);
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = F.mono;
        const sImC = state.zIm < 0 ? '-' : '+';
        const zStr = 'z=' + LK.fmt(state.zRe, 2) + sImC + LK.fmt(Math.abs(state.zIm), 2) + 'i';
        const rStr = '|R|=' + LK.fmt(Rrk4.abs, 2);
        ctx.fillStyle = probeCol;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(zStr, rx + 10, ry + 7);

        ctx.textAlign = 'right';
        ctx.fillStyle = pal.text;
        ctx.fillText(rStr, rx + rw - 10, ry + 7);

        const waveBox = { x: rx + 10, y: ry + 32, w: rw - 20, h: rh - 42 };
        const midY = waveBox.y + waveBox.h * 0.5;
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(waveBox.x, midY);
        ctx.lineTo(waveBox.x + waveBox.w, midY);
        ctx.stroke();

        clipPlot(ctx, waveBox, function () {
          const stepsW = 24;
          const yLim = isStable ? 1.25 : 2.6;
          ctx.beginPath();
          for (let s = 0; s <= 96; s++) {
            const tn = (s / 96) * stepsW;
            const val = Math.exp(state.zRe * tn) * Math.cos(state.zIm * tn);
            const wx = waveBox.x + (tn / stepsW) * waveBox.w;
            const wy = midY - (LK.clamp(val, -yLim * 2, yLim * 2) / yLim) * (waveBox.h * 0.44);
            if (s === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.strokeStyle = LK.withAlpha(pal.textMuted, 0.52);
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.beginPath();
          for (let n = 0; n <= stepsW; n++) {
            const pn = TK.cPow([Rrk4.re, Rrk4.im], n);
            const wx = waveBox.x + (n / stepsW) * waveBox.w;
            const wy = midY - (LK.clamp(pn[0], -yLim * 3, yLim * 3) / yLim) * (waveBox.h * 0.44);
            if (n === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.strokeStyle = probeCol;
          ctx.lineWidth = 2.1;
          ctx.stroke();

          for (let n = 0; n <= stepsW; n += 2) {
            const pn = TK.cPow([Rrk4.re, Rrk4.im], n);
            if (!Number.isFinite(pn[0]) || Math.abs(pn[0]) > yLim * 1.4) continue;
            const wx = waveBox.x + (n / stepsW) * waveBox.w;
            const wy = midY - (pn[0] / yLim) * (waveBox.h * 0.44);
            ctx.beginPath();
            ctx.arc(wx, wy, 2.8, 0, Math.PI * 2);
            ctx.fillStyle = probeCol;
            ctx.fill();
          }
        });
        ctx.restore();
      }
    }

    api.registerAnimationLoop(function (dt, timeSec) {
      if (!state.active) return;
      state.phase += dt;
      if (!state.pointerControlled || performance.now() - state.lastPointerMs > 6500) {
        state.targetRe = -1.45 + 1.55 * Math.cos(timeSec * 0.34);
        state.targetIm = 1.85 * Math.sin(timeSec * 0.52);
      }
      const alpha = 1 - Math.exp(-dt * 6.0);
      state.zRe = LK.lerp(state.zRe, state.targetRe, alpha);
      state.zIm = LK.lerp(state.zIm, state.targetIm, alpha);
      draw();
    });

    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { state.active = true; draw(); },
      onSlideLeave: function () { state.active = false; }
    };
  });

  /* =========================================================================
   * LAB 2: ivp-discretization-lab
   *   view = 'trajectory' | 'error' | 'all'
   * ========================================================================= */

  EduDeck.registerLab('ivp-discretization-lab', function (mountEl, api) {
    const view = getLabView(api);
    const isTrajOnly = view === 'trajectory';
    const isErrOnly = view === 'error';

    const readoutsSpec = isTrajOnly
      ? [
          { id: 'dt', label: 'Δt', value: '0.35' },
          { id: 'steps', label: 'Steps N', value: '--' },
          { id: 'gte', label: '|e(T)|', value: '--' },
          { id: 'order', label: 'Order p', value: '--' }
        ]
      : [
          { id: 'dt', label: 'Δt', value: '0.30' },
          { id: 'lte', label: 'max |τ_n|', value: '--' },
          { id: 'gte', label: 'max |e_n|', value: '--' },
          { id: 'order', label: 'Order p', value: '--' }
        ];

    const defaultDt = isTrajOnly ? 0.35 : 0.30;
    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: readoutsSpec,
      sliders: [
        {
          id: 'dt',
          label: 'Step size Δt',
          min: 0.05,
          max: 0.60,
          step: 0.05,
          value: defaultDt,
          format: function (v) { return LK.fmt(v, 2); }
        }
      ]
    });

    const state = {
      method: 'fe',
      dt: defaultDt
    };

    /* Exact IVP: y'(t) = -y + sin(2t) + 2*cos(2t), y(0) = 1 => y(t) = e^{-t} + sin(2t) */
    function fIVP(t, y) {
      return -y + Math.sin(2 * t) + 2 * Math.cos(2 * t);
    }
    function exactIVP(t) {
      return Math.exp(-t) + Math.sin(2 * t);
    }
    const T_END = 4.0;
    const Y0 = 1.0;

    const CONV_DTS = [0.5, 0.25, 0.125, 0.0625, 0.03125];
    const convStudy = TK.convergenceStudy(
      ['fe', 'midpoint', 'rk4'],
      fIVP,
      exactIVP,
      Y0,
      0.0,
      T_END,
      CONV_DTS
    );

    const METHOD_LABELS = {
      fe: 'FE (p=1)',
      midpoint: 'Midpoint (p=2)',
      rk4: 'RK4 (p=4)'
    };

    LK.createPillGroup(dom.toolbar, [
      { id: 'fe', label: 'FE' },
      { id: 'midpoint', label: 'Midpoint' },
      { id: 'rk4', label: 'RK4' }
    ], state.method, function (id) {
      state.method = id;
      draw();
    });

    dom.sliders.dt.input.addEventListener('input', function () {
      state.dt = parseFloat(dom.sliders.dt.input.value);
      dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 2);
      draw();
    });

    function methodColOf(id, pal) {
      if (id === 'fe') return pal.cardinal;
      if (id === 'midpoint') return pal.amber;
      return pal.teal;
    }

    function draw() {
      const fit = LK.fitCanvas(dom.canvas, isErrOnly ? 345 : (isTrajOnly ? 355 : 385), {
        breakpoint: isErrOnly ? 560 : 420,
        minH: isErrOnly ? 500 : 400
      });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, w, h);

      /* Real ODE solve + exact one-step local truncation errors tau_n = y(t_n) - Phi_dt(y(t_{n-1})) */
      const sol = TK.integrateODE(state.method, fIVP, Y0, 0.0, T_END, state.dt);
      const ts = sol.t;
      const ys = sol.y;
      const nPts = ts.length;

      const gteArr = new Array(nPts);
      const tauArr = new Array(nPts);
      const oneStepPts = [];
      let maxGte = 0;
      let maxTau = 0;

      gteArr[0] = 0;
      tauArr[0] = 0;
      for (let i = 1; i < nPts; i++) {
        const tPrev = ts[i - 1];
        const tCur = ts[i];
        const hStep = Math.max(1e-12, tCur - tPrev);
        const yExPrev = exactIVP(tPrev);
        const yExCur = exactIVP(tCur);
        const gte = Math.abs(yExCur - ys[i]);
        gteArr[i] = gte;
        if (gte > maxGte) maxGte = gte;

        const single = TK.stepExplicitRK(state.method, fIVP, tPrev, yExPrev, hStep);
        const localErr = Math.abs(yExCur - single.yNext);
        tauArr[i] = localErr;
        if (localErr > maxTau) maxTau = localErr;
        oneStepPts.push({
          tPrev: tPrev,
          tCur: tCur,
          h: hStep,
          yNode: ys[i - 1],
          yNodeNext: ys[i],
          yStart: yExPrev,
          yPred: single.yNext,
          yEx: yExCur
        });
      }

      const methodCol = methodColOf(state.method, pal);
      const slopeVal = convStudy.byMethod[state.method] ? convStudy.byMethod[state.method].order : NaN;
      const endErr = gteArr[nPts - 1] || 0;

      dom.readouts.dt.val.textContent = LK.fmt(state.dt, 2);
      if (isTrajOnly) {
        dom.readouts.steps.val.textContent = String(sol.steps);
        dom.readouts.gte.val.textContent = LK.fmtSci(endErr);
      } else {
        dom.readouts.lte.val.textContent = LK.fmtSci(maxTau);
        dom.readouts.gte.val.textContent = LK.fmtSci(maxGte);
      }
      setStatusChip(
        dom.readouts.order,
        Number.isFinite(slopeVal) ? 'p ≈ ' + LK.fmt(slopeVal, 2) : '--',
        state.method === 'rk4' ? 'safe' : (state.method === 'midpoint' ? 'warn' : 'danger')
      );

      /* -------------------------------------------------------------------
       * VIEW 1: 'trajectory' : Full-height continuous y(t) vs discrete steps
       * ------------------------------------------------------------------- */
      if (isTrajOnly) {
        const box = drawPanelHeaderAndLegend(ctx, { x: 0, y: 0, w: w, h: h }, {
          padL: 62,
          padR: 20,
          padB: 44,
          title: 'y(t) = e⁻ᵗ + sin(2t) vs Discrete Flow',
          rightText: METHOD_LABELS[state.method],
          legend: [
            { label: 'Exact y(t)', color: pal.blue, lineWidth: 2.5 },
            { label: 'Discrete yₙ', color: methodCol, marker: 'dot' },
            { label: 'Step Tangent', color: pal.amber, lineWidth: 2.0, dash: [5, 3] }
          ],
          itemGap: 14
        }, pal);

        const ax = LK.drawAxesGrid(ctx, box, [0, T_END], [-1.35, 1.85], pal, {
          xTicks: 5,
          yTicks: 5,
          xLabel: 'Time t   [y: State y(t)]'
        });

        clipPlot(ctx, box, function () {
          /* Continuous exact curve */
          ctx.beginPath();
          for (let i = 0; i <= 220; i++) {
            const t = (T_END * i) / 220;
            const px = ax.toX(t);
            const py = ax.toY(exactIVP(t));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = pal.blue;
          ctx.lineWidth = 2.6;
          ctx.stroke();

          /* Individual step tangents at each discrete node */
          for (let i = 0; i < oneStepPts.length; i++) {
            const seg = oneStepPts[i];
            const x1 = ax.toX(seg.tPrev);
            const y1 = ax.toY(seg.yNode);
            const kStart = fIVP(seg.tPrev, seg.yNode);
            const tanDt = Math.min(seg.h * 0.88, 0.38);
            const tx2 = ax.toX(seg.tPrev + tanDt);
            const ty2 = ax.toY(seg.yNode + tanDt * kStart);
            if (state.method === 'fe') {
              LK.drawArrow(ctx, x1, y1, ax.toX(seg.tCur), ax.toY(seg.yNodeNext), LK.withAlpha(pal.amber, 0.85), 1.8, 7);
            } else if (state.method === 'midpoint') {
              const tMid = seg.tPrev + 0.5 * seg.h;
              const yMid = seg.yNode + 0.5 * seg.h * kStart;
              const kMid = fIVP(tMid, yMid);
              LK.drawDashed(ctx, x1, y1, ax.toX(tMid), ax.toY(yMid), LK.withAlpha(pal.amber, 0.55), [3, 3], 1.2);
              const halfDt = Math.min(seg.h * 0.35, 0.16);
              LK.drawArrow(ctx, ax.toX(tMid - halfDt), ax.toY(yMid - halfDt * kMid),
                ax.toX(tMid + halfDt), ax.toY(yMid + halfDt * kMid), pal.amber, 1.8, 6);
            } else {
              LK.drawDashed(ctx, x1, y1, tx2, ty2, LK.withAlpha(pal.amber, 0.50), [3, 3], 1.3);
            }
          }

          /* Discrete step polyline */
          ctx.beginPath();
          for (let i = 0; i < nPts; i++) {
            const px = ax.toX(ts[i]);
            const py = ax.toY(ys[i]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = methodCol;
          ctx.lineWidth = 2.3;
          ctx.stroke();

          /* Discrete nodes */
          for (let i = 0; i < nPts; i++) {
            const px = ax.toX(ts[i]);
            const py = ax.toY(ys[i]);
            ctx.beginPath();
            ctx.arc(px, py, 4.4, 0, Math.PI * 2);
            ctx.fillStyle = methodCol;
            ctx.fill();
            ctx.strokeStyle = pal.surface;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }

          /* Global endpoint error marker at T */
          const xEnd = ax.toX(ts[nPts - 1]);
          const yNumEnd = ax.toY(ys[nPts - 1]);
          const yExEnd = ax.toY(exactIVP(ts[nPts - 1]));
          if (Math.abs(yNumEnd - yExEnd) >= 6) {
            LK.drawDashed(ctx, xEnd, yNumEnd, xEnd, yExEnd, pal.cardinal, [3, 3], 1.8);
          }
          LK.drawLabelPill(ctx, '|e(T)| = ' + LK.fmtSci(endErr), xEnd - 8, Math.min(yNumEnd, yExEnd) - 22, pal, {
            align: 'right',
            font: F.mono,
            color: methodCol,
            border: methodCol,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: box,
            clampPad: 6
          });
        });
        return;
      }

      /* -------------------------------------------------------------------
       * VIEW 2: 'error' : Log-log Convergence Slopes + Stepwise LTE vs GTE
       * ------------------------------------------------------------------- */
      if (isErrOnly) {
        const layout = computeSideBySideBoxes(w, h, {
          breakpoint: 560,
          padL: 64,
          padR: 18,
          padT: 54,
          padB: 44,
          leftRatio: 0.50
        });

        /* LEFT: Log-log error vs dt with reference slopes O(dt^p) */
        const leftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
          padL: 58,
          padR: 18,
          padB: 44,
          title: 'log₁₀|e(T)| vs log₁₀(Δt)',
          rightText: 'O(Δtᵖ)',
          legend: [
            { label: 'FE p≈1', color: pal.cardinal, active: state.method === 'fe', lineWidth: 2.2 },
            { label: 'Mid p≈2', color: pal.amber, active: state.method === 'midpoint', lineWidth: 2.2 },
            { label: 'RK4 p≈4', color: pal.teal, active: state.method === 'rk4', lineWidth: 2.2 }
          ],
          itemGap: 10
        }, pal);

        const xLogMin = Math.log10(0.024);
        const xLogMax = Math.log10(0.75);
        const yLogMin = -8.5;
        const yLogMax = 0.2;

        const axL = LK.drawAxesGrid(ctx, leftBox, [xLogMin, xLogMax], [yLogMin, yLogMax], pal, {
          xTicks: [-1.5, -1.0, -0.5],
          yTicks: [-8, -6, -4, -2, 0],
          xLabel: 'log₁₀(Δt)',
          xFormat: function (v) { return LK.fmt(v, 1); },
          yFormat: function (v) { return String(Math.round(v)); }
        });

        clipPlot(ctx, leftBox, function () {
          /* Subtle dashed reference slope guides for p = 1, 2, 4 */
          const refSlopes = [
            { p: 1, y0: -0.65, col: pal.cardinal },
            { p: 2, y0: -1.65, col: pal.amber },
            { p: 4, y0: -3.25, col: pal.teal }
          ];
          refSlopes.forEach(function (rs) {
            const xA = Math.log10(0.04);
            const xB = Math.log10(0.35);
            const yB = rs.y0;
            const yA = yB + rs.p * (xA - xB);
            LK.drawDashed(ctx, axL.toX(xA), axL.toY(yA), axL.toX(xB), axL.toY(yB), LK.withAlpha(rs.col, 0.30), [4, 4], 1.2);
          });

          ['fe', 'midpoint', 'rk4'].forEach(function (id) {
            const res = convStudy.byMethod[id];
            const isAct = id === state.method;
            const col = methodColOf(id, pal);
            ctx.save();
            ctx.strokeStyle = isAct ? col : LK.withAlpha(col, 0.50);
            ctx.lineWidth = isAct ? 2.8 : 1.7;
            ctx.beginPath();
            let started = false;
            for (let i = 0; i < res.dts.length; i++) {
              const err = res.errors[i];
              if (!Number.isFinite(err) || err <= 1e-14) continue;
              const px = axL.toX(Math.log10(res.dts[i]));
              const py = axL.toY(Math.log10(err));
              if (!started) { ctx.moveTo(px, py); started = true; }
              else ctx.lineTo(px, py);
            }
            ctx.stroke();

            ctx.fillStyle = isAct ? col : LK.withAlpha(col, 0.65);
            for (let i = 0; i < res.dts.length; i++) {
              const err = res.errors[i];
              if (!Number.isFinite(err) || err <= 1e-14) continue;
              ctx.beginPath();
              ctx.arc(axL.toX(Math.log10(res.dts[i])), axL.toY(Math.log10(err)), isAct ? 4.2 : 3.0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          });

          /* Active operating point (state.dt, endErr) */
          if (endErr > 1e-14) {
            const pxCur = axL.toX(Math.log10(state.dt));
            const pyCur = axL.toY(LK.clamp(Math.log10(endErr), yLogMin + 0.1, yLogMax - 0.1));
            ctx.beginPath();
            ctx.arc(pxCur, pyCur, 8.5, 0, Math.PI * 2);
            ctx.fillStyle = LK.withAlpha(methodCol, 0.22);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(pxCur, pyCur, 4.8, 0, Math.PI * 2);
            ctx.fillStyle = methodCol;
            ctx.fill();
            ctx.strokeStyle = pal.surface;
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        });

        /* RIGHT: Step-by-step Local Truncation Error tau_n vs Global Error |e_n| */
        const errCeil = Math.max(maxGte, maxTau, 1e-8) * 1.18;
        const rightBox = drawPanelHeaderAndLegend(ctx, layout.rightPanel, {
          padL: 76,
          padR: 18,
          padB: 44,
          title: 'LTE |τₙ| vs GTE |eₙ|',
          rightText: 'Δt=' + LK.fmt(state.dt, 2),
          legend: [
            { label: 'Global |eₙ|', color: methodCol, lineWidth: 2.3 },
            { label: 'Local |τₙ|', color: pal.blue, dash: [5, 3], lineWidth: 1.9 }
          ],
          itemGap: 12
        }, pal);

        const axR = LK.drawAxesGrid(ctx, rightBox, [0, T_END], [0, errCeil], pal, {
          xTicks: 5,
          yTicks: 5,
          xLabel: 'Time t',
          yFormat: function (v) {
            if (v === 0) return '0';
            if (errCeil < 0.02) return v.toExponential(1);
            return LK.fmt(v, errCeil < 0.2 ? 3 : 2);
          }
        });

        clipPlot(ctx, rightBox, function () {
          ctx.beginPath();
          ctx.moveTo(axR.toX(ts[0]), axR.toY(0));
          for (let i = 0; i < nPts; i++) {
            ctx.lineTo(axR.toX(ts[i]), axR.toY(gteArr[i]));
          }
          ctx.lineTo(axR.toX(ts[nPts - 1]), axR.toY(0));
          ctx.closePath();
          ctx.fillStyle = LK.withAlpha(methodCol, 0.15);
          ctx.fill();

          ctx.beginPath();
          for (let i = 0; i < nPts; i++) {
            const px = axR.toX(ts[i]);
            const py = axR.toY(gteArr[i]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = methodCol;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          ctx.beginPath();
          for (let i = 0; i < nPts; i++) {
            const px = axR.toX(ts[i]);
            const py = axR.toY(tauArr[i]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = pal.blue;
          ctx.lineWidth = 1.9;
          ctx.setLineDash([5, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        });
        return;
      }

      /* -------------------------------------------------------------------
       * VIEW 3: 'all' : Stacked Trajectory + LTE/GTE Error Overview
       * ------------------------------------------------------------------- */
      const padL = 70;
      const padR = 20;
      const midGap = 14;
      const topH = Math.floor((h - midGap) * 0.56);
      const botY = topH + midGap;
      const botH = h - botY;

      const topBox = drawPanelHeaderAndLegend(ctx, { x: 0, y: 0, w: w, h: topH }, {
        padL: padL,
        padR: padR,
        padB: 28,
        title: 'y(t) = e⁻ᵗ + sin(2t)',
        rightText: 'One-Step LTE',
        legend: [
          { label: 'Exact', color: pal.blue, lineWidth: 2.2 },
          { label: METHOD_LABELS[state.method], color: methodCol, marker: 'dot' },
          { label: 'LTE', color: pal.amber, lineWidth: 2.0, dash: [4, 3] }
        ]
      }, pal);

      const axTop = LK.drawAxesGrid(ctx, topBox, [0, T_END], [-1.35, 1.85], pal, {
        xTicks: 5,
        yTicks: 4,
        showXTicks: true
      });

      clipPlot(ctx, topBox, function () {
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const t = (T_END * i) / 200;
          const px = axTop.toX(t);
          const py = axTop.toY(exactIVP(t));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        for (let i = 0; i < oneStepPts.length; i++) {
          const seg = oneStepPts[i];
          const x1 = axTop.toX(seg.tPrev);
          const y1 = axTop.toY(seg.yStart);
          const x2 = axTop.toX(seg.tCur);
          const yPred = axTop.toY(seg.yPred);
          const yEx = axTop.toY(seg.yEx);
          if (Math.abs(yPred - yEx) >= 3.5) {
            LK.drawDashed(ctx, x1, y1, x2, yPred, LK.withAlpha(pal.amber, 0.55), [3, 3], 1.2);
            LK.drawArrow(ctx, x2, yPred, x2, yEx, pal.amber, 1.8, 7);
          }
        }

        ctx.beginPath();
        for (let i = 0; i < nPts; i++) {
          const px = axTop.toX(ts[i]);
          const py = axTop.toY(ys[i]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = methodCol;
        ctx.lineWidth = 2.1;
        ctx.stroke();

        for (let i = 0; i < nPts; i++) {
          ctx.beginPath();
          ctx.arc(axTop.toX(ts[i]), axTop.toY(ys[i]), 3.8, 0, Math.PI * 2);
          ctx.fillStyle = methodCol;
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      });

      LK.drawDivider(ctx, 12, topH + Math.floor(midGap * 0.45), w - 12, topH + Math.floor(midGap * 0.45), pal);

      const errCeil = Math.max(maxGte, maxTau, 1e-8) * 1.18;
      const botBox = drawPanelHeaderAndLegend(ctx, { x: 0, y: botY, w: w, h: botH }, {
        padL: padL,
        padR: padR,
        padB: 44,
        title: 'Global Error |eₙ| = |y(tₙ) - yₙ|',
        rightText: 'Dashed: |τₙ|'
      }, pal);

      const axBot = LK.drawAxesGrid(ctx, botBox, [0, T_END], [0, errCeil], pal, {
        xTicks: 5,
        yTicks: 4,
        xLabel: 'Time t',
        yFormat: function (v) {
          if (v === 0) return '0';
          if (errCeil < 0.02) return v.toExponential(1);
          return LK.fmt(v, errCeil < 0.2 ? 3 : 2);
        }
      });

      clipPlot(ctx, botBox, function () {
        ctx.beginPath();
        ctx.moveTo(axBot.toX(ts[0]), axBot.toY(0));
        for (let i = 0; i < nPts; i++) {
          ctx.lineTo(axBot.toX(ts[i]), axBot.toY(gteArr[i]));
        }
        ctx.lineTo(axBot.toX(ts[nPts - 1]), axBot.toY(0));
        ctx.closePath();
        ctx.fillStyle = LK.withAlpha(methodCol, 0.16);
        ctx.fill();

        ctx.beginPath();
        for (let i = 0; i < nPts; i++) {
          const px = axBot.toX(ts[i]);
          const py = axBot.toY(gteArr[i]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = methodCol;
        ctx.lineWidth = 2.3;
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i < nPts; i++) {
          const px = axBot.toX(ts[i]);
          const py = axBot.toY(tauArr[i]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 1.7;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }

    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 3: dahlquist-stability-lab
   *   view = 'iterates' | 'plane' | 'all'
   * ========================================================================= */

  EduDeck.registerLab('dahlquist-stability-lab', function (mountEl, api) {
    const view = getLabView(api);
    const isIterOnly = view === 'iterates';
    const isPlaneOnly = view === 'plane';
    const allowDrag = !isIterOnly;

    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: allowDrag ? 'crosshair' : 'default',
      touchAction: allowDrag ? 'none' : 'pan-y',
      readouts: [
        { id: 'z', label: 'z = λΔt', value: '--' },
        { id: 'amp', label: '|R(z)|', value: '--' },
        { id: 'phase', label: 'Phase err', value: '--' },
        { id: 'status', label: 'Status', value: '--' }
      ],
      sliders: [
        {
          id: 'zRe',
          label: 'Re(z)',
          min: -4.2,
          max: 1.8,
          step: 0.05,
          value: isIterOnly ? -0.75 : -1.20,
          format: function (v) { return LK.fmt(v, 2); }
        },
        {
          id: 'zIm',
          label: 'Im(z)',
          min: -3.0,
          max: 3.0,
          step: 0.05,
          value: 1.20,
          format: function (v) { return LK.fmt(v, 2); }
        }
      ]
    });

    const BOUNDS = { xMin: -4.4, xMax: 2.0, yMin: -3.2, yMax: 3.2 };
    const state = {
      method: isIterOnly ? 'fe' : 'rk4',
      zRe: isIterOnly ? -0.75 : -1.20,
      zIm: 1.20,
      zBox: null
    };

    LK.createPillGroup(dom.toolbar, [
      { id: 'fe', label: 'FE' },
      { id: 'rk2', label: 'RK2' },
      { id: 'rk4', label: 'RK4' },
      { id: 'cn', label: 'CN' },
      { id: 'be', label: 'BE' }
    ], state.method, function (id) {
      state.method = id;
      draw();
    });

    function syncSliders() {
      dom.sliders.zRe.input.value = String(Math.round(state.zRe * 20) / 20);
      dom.sliders.zIm.input.value = String(Math.round(state.zIm * 20) / 20);
      dom.sliders.zRe.valEl.textContent = LK.fmt(state.zRe, 2);
      dom.sliders.zIm.valEl.textContent = LK.fmt(state.zIm, 2);
    }

    dom.sliders.zRe.input.addEventListener('input', function () {
      state.zRe = parseFloat(dom.sliders.zRe.input.value);
      dom.sliders.zRe.valEl.textContent = LK.fmt(state.zRe, 2);
      draw();
    });

    dom.sliders.zIm.input.addEventListener('input', function () {
      state.zIm = parseFloat(dom.sliders.zIm.input.value);
      dom.sliders.zIm.valEl.textContent = LK.fmt(state.zIm, 2);
      draw();
    });

    if (allowDrag) {
      bindCanvasDrag(
        dom.canvas,
        function () { return state.zBox; },
        function () { return BOUNDS; },
        function (re, im) {
          state.zRe = LK.clamp(re, -4.2, 1.8);
          state.zIm = LK.clamp(im, -3.0, 3.0);
          syncSliders();
          draw();
        }
      );
    }

    function drawComplexPlanePanel(ctx, panel, pal, R, probeCol, isotropic) {
      const rawBox = drawPanelHeaderAndLegend(ctx, panel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: isotropic ? 'Complex z-Plane (Drag Probe)' : 'z-Plane (Drag)',
        rightText: state.method.toUpperCase(),
        legend: [
          { label: '|R| ≤ 1', color: pal.teal, marker: 'swatch' },
          { label: '|R| = 1', color: pal.teal, dash: [6, 4], lineWidth: 2.0 },
          { label: '|z| = 1', color: pal.textMuted, dash: [3, 4], lineWidth: 1.4 }
        ]
      }, pal);

      const box = isotropic
        ? fitAspectBox(rawBox, BOUNDS.xMax - BOUNDS.xMin, BOUNDS.yMax - BOUNDS.yMin)
        : rawBox;
      state.zBox = box;

      const axZ = LK.drawAxesGrid(ctx, box, [BOUNDS.xMin, BOUNDS.xMax], [BOUNDS.yMin, BOUNDS.yMax], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Re(z)   [y: Im(z)]'
      });

      const gridEntry = getCachedStabilityGrid(state.method, BOUNDS, 128, 128);
      const bmp = getStabilityBitmap(gridEntry, pal, pal.teal);
      const contour1 = getCachedContour(gridEntry, 1.0);
      const contourHalf = getCachedContour(gridEntry, 0.5);

      clipPlot(ctx, box, function () {
        ctx.drawImage(bmp, box.x, box.y, box.w, box.h);

        const cx0 = axZ.toX(0);
        const cy0 = axZ.toY(0);
        const radX = Math.abs(axZ.toX(1) - cx0);
        const radY = Math.abs(cy0 - axZ.toY(1));
        ctx.save();
        ctx.strokeStyle = LK.withAlpha(pal.textMuted, 0.42);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.ellipse(cx0, cy0, radX, radY, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        strokeContour(ctx, contourHalf, axZ.toX, axZ.toY, LK.withAlpha(pal.teal, 0.42), 1.2, [3, 4]);
        strokeContour(ctx, contour1, axZ.toX, axZ.toY, pal.teal, 2.3, [7, 4]);

        drawCrosshairProbe(
          ctx,
          axZ.toX(state.zRe),
          axZ.toY(state.zIm),
          box,
          probeCol,
          pal,
          '|R|=' + (Number.isFinite(R.abs) ? LK.fmt(R.abs, 2) : 'Inf')
        );
      });
    }

    function drawIteratesPanel(ctx, panel, pal, R, probeCol, showImag) {
      const N_STEPS = 25;
      const reVals = new Array(N_STEPS + 1);
      const imVals = new Array(N_STEPS + 1);
      const envVals = new Array(N_STEPS + 1);
      let maxPlotAmp = 1.2;
      let overflow = false;

      for (let n = 0; n <= N_STEPS; n++) {
        const pn = TK.cPow([R.re, R.im], n);
        const amp = Math.hypot(pn[0], pn[1]);
        reVals[n] = pn[0];
        imVals[n] = pn[1];
        envVals[n] = amp;
        if (!Number.isFinite(amp) || amp > 8.0) {
          overflow = true;
        } else if (amp > maxPlotAmp) {
          maxPlotAmp = amp;
        }
      }
      const yLim = overflow ? 4.5 : Math.min(8.5, Math.max(1.35, maxPlotAmp * 1.15));

      const leg = [
        { label: 'Re(yₙ)', color: probeCol, marker: 'dot' },
        { label: '±|R|ⁿ', color: probeCol, dash: [4, 4], lineWidth: 1.5 },
        { label: 'Exact', color: pal.blue, dash: [6, 3], lineWidth: 1.8 }
      ];
      if (showImag && Math.abs(state.zIm) > 0.02) {
        leg.splice(1, 0, { label: 'Im(yₙ)', color: pal.amber, dash: [3, 3], lineWidth: 1.7 });
      }

      const box = drawPanelHeaderAndLegend(ctx, panel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: showImag ? 'Dahlquist Iterates yₙ = R(z)ⁿ' : 'Iterates yₙ = R(z)ⁿ',
        rightText: state.method.toUpperCase() + ' · n=0..25',
        legend: leg
      }, pal);

      const axIter = LK.drawAxesGrid(ctx, box, [0, N_STEPS], [-yLim, yLim], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Step n'
      });

      clipPlot(ctx, box, function () {
        /* Exact continuous e^{Re(z) n} cos(Im(z) n) */
        ctx.beginPath();
        const N_FINE = 150;
        for (let i = 0; i <= N_FINE; i++) {
          const tn = (N_STEPS * i) / N_FINE;
          const v = Math.exp(state.zRe * tn) * Math.cos(state.zIm * tn);
          const px = axIter.toX(tn);
          const py = axIter.toY(LK.clamp(v, -yLim * 2, yLim * 2));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 1.9;
        ctx.setLineDash([6, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        /* Envelope +/- |R(z)|^n */
        ctx.beginPath();
        for (let n = 0; n <= N_STEPS; n++) {
          const px = axIter.toX(n);
          const py = axIter.toY(LK.clamp(envVals[n], -yLim * 2, yLim * 2));
          if (n === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        for (let n = N_STEPS; n >= 0; n--) {
          ctx.lineTo(axIter.toX(n), axIter.toY(LK.clamp(-envVals[n], -yLim * 2, yLim * 2)));
        }
        ctx.closePath();
        ctx.fillStyle = LK.withAlpha(probeCol, 0.11);
        ctx.fill();

        for (let sign = -1; sign <= 1; sign += 2) {
          ctx.beginPath();
          for (let n = 0; n <= N_STEPS; n++) {
            const px = axIter.toX(n);
            const py = axIter.toY(LK.clamp(sign * envVals[n], -yLim * 2, yLim * 2));
            if (n === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = LK.withAlpha(probeCol, 0.55);
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        /* Optional Im(y_n) oscillation trace in iterates-focused view */
        if (showImag && Math.abs(state.zIm) > 0.02) {
          ctx.beginPath();
          for (let n = 0; n <= N_STEPS; n++) {
            const vi = Number.isFinite(imVals[n]) ? LK.clamp(imVals[n], -yLim * 2, yLim * 2) : (imVals[n] > 0 ? yLim * 2 : -yLim * 2);
            const px = axIter.toX(n);
            const py = axIter.toY(vi);
            if (n === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = pal.amber;
          ctx.lineWidth = 1.7;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        /* Discrete Re(y_n) curve + markers */
        ctx.beginPath();
        for (let n = 0; n <= N_STEPS; n++) {
          const v = Number.isFinite(reVals[n]) ? LK.clamp(reVals[n], -yLim * 2, yLim * 2) : (reVals[n] > 0 ? yLim * 2 : -yLim * 2);
          const px = axIter.toX(n);
          const py = axIter.toY(v);
          if (n === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = probeCol;
        ctx.lineWidth = 2.3;
        ctx.stroke();

        for (let n = 0; n <= N_STEPS; n++) {
          if (!Number.isFinite(reVals[n]) || Math.abs(reVals[n]) > yLim * 1.2) continue;
          ctx.beginPath();
          ctx.arc(axIter.toX(n), axIter.toY(reVals[n]), 3.8, 0, Math.PI * 2);
          ctx.fillStyle = probeCol;
          ctx.fill();
        }

        if (overflow) {
          LK.drawLabelPill(ctx, 'AMPLITUDE BLOW-UP', box.x + box.w - 10, box.y + 18, pal, {
            align: 'right',
            color: pal.cardinal,
            border: pal.cardinal,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: box
          });
        }
      });
    }

    function draw() {
      const isSingle = isIterOnly || isPlaneOnly;
      const fit = LK.fitCanvas(dom.canvas, 340, {
        breakpoint: isSingle ? 400 : 560,
        minH: isSingle ? 360 : 520
      });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, w, h);

      const R = TK.stabilityFunction(state.method, state.zRe, state.zIm);
      const isStable = Number.isFinite(R.abs) && R.abs <= 1.0 + 1e-9;
      const probeCol = isStable ? pal.teal : pal.cardinal;
      const phaseErr = Number.isFinite(R.arg) ? wrapPi(R.arg - state.zIm) : NaN;

      dom.readouts.z.val.textContent = formatComplex(state.zRe, state.zIm, 2);
      dom.readouts.amp.val.textContent = Number.isFinite(R.abs) ? LK.fmt(R.abs, 3) : 'Inf';
      dom.readouts.phase.val.textContent = Number.isFinite(phaseErr)
        ? (phaseErr >= 0 ? '+' : '') + LK.fmt(phaseErr, 3) + ' rad'
        : '--';
      setStatusChip(dom.readouts.status, isStable ? 'STABLE' : 'UNSTABLE', isStable ? 'safe' : 'danger');

      if (isIterOnly) {
        drawIteratesPanel(ctx, { x: 0, y: 0, w: w, h: h }, pal, R, probeCol, true);
      } else if (isPlaneOnly) {
        drawComplexPlanePanel(ctx, { x: 0, y: 0, w: w, h: h }, pal, R, probeCol, true);
      } else {
        const layout = computeSideBySideBoxes(w, h, {
          breakpoint: 560,
          padL: 58,
          padR: 18,
          padT: 54,
          padB: 44,
          leftRatio: 0.53
        });
        drawComplexPlanePanel(ctx, layout.leftPanel, pal, R, probeCol, false);
        drawIteratesPanel(ctx, layout.rightPanel, pal, R, probeCol, false);
      }
    }

    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 4: euler-theta-lab
   *   view = 'fe-be' | 'theta' | 'all'
   * ========================================================================= */

  EduDeck.registerLab('euler-theta-lab', function (mountEl, api) {
    const view = getLabView(api);
    const isFeBe = view === 'fe-be';

    if (isFeBe) {
      /* Focused FE (theta=0) vs BE (theta=1) comparison view */
      const dom = LK.createLabDom(mountEl, {
        hasToolbar: true,
        readouts: [
          { id: 'z', label: 'λΔt', value: '-2.4' },
          { id: 'rfe', label: 'R_{FE}(z)', value: '--' },
          { id: 'rbe', label: 'R_{BE}(z)', value: '--' },
          { id: 'fest', label: 'FE', value: '--' },
          { id: 'best', label: 'BE', value: 'L-Stable' }
        ],
        sliders: [
          {
            id: 'zReal',
            label: 'Real mode λΔt',
            min: -6.0,
            max: -0.2,
            step: 0.2,
            value: -2.4,
            format: function (v) { return LK.fmt(v, 1); }
          }
        ]
      });

      const BOUNDS_FB = { xMin: -3.2, xMax: 2.8, yMin: -2.6, yMax: 2.6 };
      const state = {
        mode: 'both',
        zReal: -2.4
      };

      LK.createPillGroup(dom.toolbar, [
        { id: 'both', label: 'FE vs BE' },
        { id: 'fe', label: 'FE (θ=0)' },
        { id: 'be', label: 'BE (θ=1)' }
      ], state.mode, function (id) {
        state.mode = id;
        draw();
      });

      dom.sliders.zReal.input.addEventListener('input', function () {
        state.zReal = parseFloat(dom.sliders.zReal.input.value);
        dom.sliders.zReal.valEl.textContent = LK.fmt(state.zReal, 1);
        draw();
      });

      function draw() {
        const fit = LK.fitCanvas(dom.canvas, 340, { breakpoint: 560, minH: 520 });
        if (!fit) return;
        const ctx = fit.ctx;
        const w = fit.w;
        const h = fit.h;
        const pal = api.getPalette();

        ctx.fillStyle = pal.surface;
        ctx.fillRect(0, 0, w, h);

        const layout = computeSideBySideBoxes(w, h, {
          breakpoint: 560,
          padL: 58,
          padR: 18,
          padT: 54,
          padB: 44,
          leftRatio: 0.52
        });

        const rFE = TK.stabilityFunction('fe', state.zReal, 0).re;
        const rBE = TK.stabilityFunction('be', state.zReal, 0).re;
        const feStable = Math.abs(rFE) <= 1.0 + 1e-9;

        dom.readouts.z.val.textContent = LK.fmt(state.zReal, 1);
        dom.readouts.rfe.val.textContent = LK.fmt(rFE, 2);
        dom.readouts.rbe.val.textContent = LK.fmt(rBE, 3);
        setStatusChip(dom.readouts.fest, feStable ? 'STABLE' : 'BLOW-UP', feStable ? 'safe' : 'danger');
        setStatusChip(dom.readouts.best, 'L-STABLE', 'safe');

        /* LEFT: FE unit disk at (-1,0) vs BE exterior of unit disk at (+1,0) */
        const legL = [];
        if (state.mode !== 'be') legL.push({ label: 'FE |1+z|≤1', color: pal.cardinal, marker: 'swatch' });
        if (state.mode !== 'fe') legL.push({ label: 'BE |1-z|≥1', color: pal.teal, marker: 'swatch' });

        const rawLeftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
          padL: 58,
          padR: 18,
          padB: 44,
          title: 'FE Disk vs BE Exterior',
          rightText: 'λΔt=' + LK.fmt(state.zReal, 1),
          legend: legL,
          itemGap: 10
        }, pal);
        const leftBox = fitAspectBox(rawLeftBox, BOUNDS_FB.xMax - BOUNDS_FB.xMin, BOUNDS_FB.yMax - BOUNDS_FB.yMin);

        const axZ = LK.drawAxesGrid(ctx, leftBox, [BOUNDS_FB.xMin, BOUNDS_FB.xMax], [BOUNDS_FB.yMin, BOUNDS_FB.yMax], pal, {
          xTicks: 5,
          yTicks: 5,
          xLabel: 'Re(z)   [y: Im(z)]'
        });

        clipPlot(ctx, leftBox, function () {
          if (state.mode !== 'fe') {
            const gBE = getCachedStabilityGrid('be', BOUNDS_FB, 120, 120);
            const bmpBE = getStabilityBitmap(gBE, pal, pal.teal, {
              alphaStable: pal.theme === 'dark' ? 0.17 : 0.14,
              alphaCore: 0.04
            });
            ctx.drawImage(bmpBE, leftBox.x, leftBox.y, leftBox.w, leftBox.h);
            strokeContour(ctx, getCachedContour(gBE, 1.0), axZ.toX, axZ.toY, pal.teal, 2.3);
          }
          if (state.mode !== 'be') {
            const gFE = getCachedStabilityGrid('fe', BOUNDS_FB, 120, 120);
            const bmpFE = getStabilityBitmap(gFE, pal, pal.cardinal, {
              alphaStable: pal.theme === 'dark' ? 0.24 : 0.18,
              alphaCore: 0.06
            });
            ctx.drawImage(bmpFE, leftBox.x, leftBox.y, leftBox.w, leftBox.h);
            strokeContour(ctx, getCachedContour(gFE, 1.0), axZ.toX, axZ.toY, pal.cardinal, 2.3);
          }

          /* Probe pin on negative real axis */
          const py0 = axZ.toY(0);
          const pCol = feStable ? pal.teal : pal.cardinal;
          if (state.zReal >= BOUNDS_FB.xMin) {
            const px = axZ.toX(state.zReal);
            ctx.beginPath();
            ctx.arc(px, py0, 6.2, 0, Math.PI * 2);
            ctx.fillStyle = pCol;
            ctx.fill();
            ctx.strokeStyle = pal.surface;
            ctx.lineWidth = 2;
            ctx.stroke();
          } else {
            LK.drawArrow(ctx, leftBox.x + 26, py0, leftBox.x + 4, py0, pCol, 2.2, 8);
            LK.drawLabelPill(ctx, 'λΔt=' + LK.fmt(state.zReal, 1), leftBox.x + 12, py0 - 22, pal, {
              align: 'left',
              font: F.mono,
              color: pCol,
              border: pCol,
              bg: LK.withAlpha(pal.surface, 0.94),
              clampTo: leftBox
            });
          }
        });

        /* RIGHT: Step response y_n = R(lambda*dt)^n for FE vs BE vs Exact */
        const N_STEPS = 12;
        const feVals = [];
        const beVals = [];
        let feOverflow = false;
        let maxAbs = 1.1;
        for (let n = 0; n <= N_STEPS; n++) {
          const vf = Math.pow(rFE, n);
          const vb = Math.pow(rBE, n);
          feVals.push(vf);
          beVals.push(vb);
          if (state.mode !== 'be') {
            if (!Number.isFinite(vf) || Math.abs(vf) > 4.5) feOverflow = true;
            else if (Math.abs(vf) > maxAbs) maxAbs = Math.abs(vf);
          }
        }
        const yMinR = (state.mode === 'be') ? -0.25 : (feOverflow ? -2.8 : (rFE < -0.05 ? -Math.max(1.1, maxAbs * 1.15) : -0.3));
        const yMaxR = (state.mode === 'be') ? 1.25 : (feOverflow ? 2.8 : Math.max(1.25, maxAbs * 1.15));

        const legR = [{ label: 'Exact', color: pal.blue, dash: [6, 3], lineWidth: 1.9 }];
        if (state.mode !== 'be') legR.push({ label: 'FE', color: pal.cardinal, marker: 'dot' });
        if (state.mode !== 'fe') legR.push({ label: 'BE', color: pal.teal, marker: 'dot' });

        const rightBox = drawPanelHeaderAndLegend(ctx, layout.rightPanel, {
          padL: 58,
          padR: 18,
          padB: 44,
          title: 'Step Response yₙ',
          rightText: 'n = 0..12',
          legend: legR,
          itemGap: 12
        }, pal);

        const axR = LK.drawAxesGrid(ctx, rightBox, [0, N_STEPS], [yMinR, yMaxR], pal, {
          xTicks: 5,
          yTicks: 5,
          xLabel: 'Step n'
        });

        clipPlot(ctx, rightBox, function () {
          ctx.beginPath();
          for (let i = 0; i <= 120; i++) {
            const tn = (N_STEPS * i) / 120;
            const px = axR.toX(tn);
            const py = axR.toY(Math.exp(state.zReal * tn));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = pal.blue;
          ctx.lineWidth = 1.9;
          ctx.setLineDash([6, 3]);
          ctx.stroke();
          ctx.setLineDash([]);

          function plotSeries(arr, col) {
            ctx.beginPath();
            for (let n = 0; n <= N_STEPS; n++) {
              const v = Number.isFinite(arr[n]) ? LK.clamp(arr[n], yMinR * 2.5, yMaxR * 2.5) : (arr[n] > 0 ? yMaxR * 2.5 : yMinR * 2.5);
              const px = axR.toX(n);
              const py = axR.toY(v);
              if (n === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.3;
            ctx.stroke();
            for (let n = 0; n <= N_STEPS; n++) {
              if (!Number.isFinite(arr[n]) || arr[n] < yMinR * 1.1 || arr[n] > yMaxR * 1.1) continue;
              ctx.beginPath();
              ctx.arc(axR.toX(n), axR.toY(arr[n]), 3.8, 0, Math.PI * 2);
              ctx.fillStyle = col;
              ctx.fill();
              ctx.strokeStyle = pal.surface;
              ctx.lineWidth = 1.1;
              ctx.stroke();
            }
          }

          if (state.mode !== 'be') plotSeries(feVals, pal.cardinal);
          if (state.mode !== 'fe') plotSeries(beVals, pal.teal);

          if (feOverflow && state.mode !== 'be') {
            LK.drawLabelPill(ctx, 'FE Diverges (λΔt < -2)', rightBox.x + rightBox.w - 8, rightBox.y + 18, pal, {
              align: 'right',
              font: F.mono,
              color: pal.cardinal,
              border: pal.cardinal,
              bg: LK.withAlpha(pal.surface, 0.94),
              clampTo: rightBox
            });
          }
        });
      }

      draw();
      return {
        onThemeChange: function () { draw(); },
        onResize: function () { draw(); },
        onSlideEnter: function () { draw(); },
        onSlideLeave: function () {}
      };
    }

    /* Continuous theta in [0, 1] morphing & CN ringing vs BE damping ('theta' or 'all') */
    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'theta', label: 'θ', value: '0.50' },
        { id: 'rz', label: 'R(λΔt)', value: '--' },
        { id: 'rinf', label: 'R(-∞)', value: '--' },
        { id: 'cls', label: 'Class', value: '--' }
      ],
      sliders: [
        {
          id: 'theta',
          label: 'Weight θ',
          min: 0.0,
          max: 1.0,
          step: 0.05,
          value: 0.50,
          format: function (v) { return LK.fmt(v, 2); }
        },
        {
          id: 'zReal',
          label: 'Stiffness λΔt',
          min: -12.0,
          max: -0.2,
          step: 0.2,
          value: -6.0,
          format: function (v) { return LK.fmt(v, 1); }
        }
      ]
    });

    const BOUNDS = { xMin: -5.0, xMax: 3.0, yMin: -3.6, yMax: 3.6 };
    const state = {
      theta: 0.50,
      zReal: -6.0
    };

    const presetPills = LK.createPillGroup(dom.toolbar, [
      { id: 'fe', label: 'θ=0 (FE)' },
      { id: 'cn', label: 'θ=0.5 (CN)' },
      { id: 'be', label: 'θ=1 (BE)' }
    ], 'cn', function (id) {
      state.theta = id === 'fe' ? 0.0 : (id === 'cn' ? 0.5 : 1.0);
      dom.sliders.theta.input.value = String(state.theta);
      dom.sliders.theta.valEl.textContent = LK.fmt(state.theta, 2);
      draw();
    });

    function syncPresetHighlight() {
      if (Math.abs(state.theta) < 1e-6) presetPills.setActive('fe');
      else if (Math.abs(state.theta - 0.5) < 1e-6) presetPills.setActive('cn');
      else if (Math.abs(state.theta - 1.0) < 1e-6) presetPills.setActive('be');
      else presetPills.setActive('');
    }

    dom.sliders.theta.input.addEventListener('input', function () {
      state.theta = parseFloat(dom.sliders.theta.input.value);
      dom.sliders.theta.valEl.textContent = LK.fmt(state.theta, 2);
      syncPresetHighlight();
      draw();
    });

    dom.sliders.zReal.input.addEventListener('input', function () {
      state.zReal = parseFloat(dom.sliders.zReal.input.value);
      dom.sliders.zReal.valEl.textContent = LK.fmt(state.zReal, 1);
      draw();
    });

    function draw() {
      const fit = LK.fitCanvas(dom.canvas, 340, { breakpoint: 560, minH: 520 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, w, h);

      const layout = computeSideBySideBoxes(w, h, {
        breakpoint: 560,
        padL: 58,
        padR: 20,
        padT: 54,
        padB: 44,
        leftRatio: 0.52
      });

      const th = state.theta;
      const Rprobe = TK.stabilityFunction('theta', state.zReal, 0, { theta: th });
      const Rval = Rprobe.re;
      const isStable = Math.abs(Rval) <= 1.0 + 1e-9;
      const rInfText = th <= 1e-9 ? '-Inf' : LK.fmt(-(1 - th) / th, 2);

      let classText = 'Cond. Stable';
      let classTone = 'warn';
      if (th <= 1e-9) {
        classText = 'Explicit (FE)';
        classTone = 'danger';
      } else if (th >= 1.0 - 1e-9) {
        classText = 'L-Stable (BE)';
        classTone = 'safe';
      } else if (th >= 0.5 - 1e-9) {
        classText = Math.abs(th - 0.5) < 1e-6 ? 'A-Stable (CN)' : 'A-Stable';
        classTone = Math.abs(th - 0.5) < 1e-6 ? 'info' : 'safe';
      }

      dom.readouts.theta.val.textContent = LK.fmt(th, 2);
      dom.readouts.rz.val.textContent = Number.isFinite(Rval) ? LK.fmt(Rval, 3) : 'Inf';
      dom.readouts.rinf.val.textContent = rInfText;
      setStatusChip(dom.readouts.cls, classText, classTone);

      /* LEFT PANEL: Morphing Stability Region in C */
      const regionCol = th >= 0.5 - 1e-9 ? pal.teal : pal.amber;
      const rawLeftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'Stability Region S(θ)',
        rightText: 'θ=' + LK.fmt(th, 2),
        legend: [
          { label: '|Rθ| ≤ 1', color: regionCol, marker: 'swatch' },
          { label: 'λΔt=' + LK.fmt(state.zReal, 1), color: isStable ? pal.teal : pal.cardinal, marker: 'dot' }
        ]
      }, pal);
      const leftBox = fitAspectBox(rawLeftBox, BOUNDS.xMax - BOUNDS.xMin, BOUNDS.yMax - BOUNDS.yMin);

      const axZ = LK.drawAxesGrid(ctx, leftBox, [BOUNDS.xMin, BOUNDS.xMax], [BOUNDS.yMin, BOUNDS.yMax], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Re(z)   [y: Im(z)]'
      });

      const gridEntry = getCachedStabilityGrid('theta', BOUNDS, 124, 124, { theta: th }, 'th=' + th.toFixed(2));
      const bmp = getStabilityBitmap(gridEntry, pal, regionCol);
      const contour1 = getCachedContour(gridEntry, 1.0);

      clipPlot(ctx, leftBox, function () {
        ctx.drawImage(bmp, leftBox.x, leftBox.y, leftBox.w, leftBox.h);
        strokeContour(ctx, contour1, axZ.toX, axZ.toY, regionCol, 2.3);

        const py0 = axZ.toY(0);
        const probeCol = isStable ? pal.teal : pal.cardinal;
        if (state.zReal >= BOUNDS.xMin) {
          const px = axZ.toX(state.zReal);
          ctx.beginPath();
          ctx.arc(px, py0, 6.5, 0, Math.PI * 2);
          ctx.fillStyle = probeCol;
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          const pinX = leftBox.x + 28;
          LK.drawArrow(ctx, pinX, py0, leftBox.x + 5, py0, probeCol, 2.2, 8);
          LK.drawLabelPill(ctx, 'λΔt=' + LK.fmt(state.zReal, 1), leftBox.x + 12, py0 - 22, pal, {
            align: 'left',
            font: F.mono,
            color: probeCol,
            border: probeCol,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: leftBox
          });
        }
      });

      /* RIGHT PANEL: Discrete Stiff Response y_n = R(lambda*dt)^n + BE reference */
      const N_STEPS = 14;
      const yVals = new Array(N_STEPS + 1);
      const rBE = TK.stabilityFunction('be', state.zReal, 0).re;
      let overflow = false;
      let maxAbsY = 1.1;
      for (let n = 0; n <= N_STEPS; n++) {
        const v = Math.pow(Rval, n);
        yVals[n] = v;
        if (!Number.isFinite(v) || Math.abs(v) > 6.0) {
          overflow = true;
        } else if (Math.abs(v) > maxAbsY) {
          maxAbsY = Math.abs(v);
        }
      }

      const yMinR = overflow ? -3.0 : (Rval < -0.05 ? -Math.max(1.15, maxAbsY * 1.15) : -0.35);
      const yMaxR = overflow ? 3.0 : Math.max(1.25, maxAbsY * 1.15);
      const trajCol = !isStable ? pal.cardinal : (Rval < -0.15 ? pal.amber : pal.teal);
      const showBeRef = view === 'theta' && th < 0.99;

      const behavTag = !isStable ? 'Unstable' : (Rval < -0.15 ? 'Ringing' : 'Monotone');
      const legR = [
        { label: 'Exact', color: pal.blue, dash: [6, 3], lineWidth: 1.9 },
        { label: 'θ-Method', color: trajCol, marker: 'dot' }
      ];
      if (showBeRef) legR.push({ label: 'BE ref', color: pal.teal, dash: [3, 3], lineWidth: 1.6 });

      const rightBox = drawPanelHeaderAndLegend(ctx, layout.rightPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'Discrete yₙ = Rⁿ',
        rightText: behavTag,
        legend: legR,
        itemGap: 10
      }, pal);

      const axR = LK.drawAxesGrid(ctx, rightBox, [0, N_STEPS], [yMinR, yMaxR], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Step n'
      });

      clipPlot(ctx, rightBox, function () {
        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const tn = (N_STEPS * i) / 140;
          const v = Math.exp(state.zReal * tn);
          const px = axR.toX(tn);
          const py = axR.toY(v);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([6, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        if (showBeRef) {
          ctx.beginPath();
          for (let n = 0; n <= N_STEPS; n++) {
            const px = axR.toX(n);
            const py = axR.toY(Math.pow(rBE, n));
            if (n === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = LK.withAlpha(pal.teal, 0.72);
          ctx.lineWidth = 1.7;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.beginPath();
        for (let n = 0; n <= N_STEPS; n++) {
          const v = Number.isFinite(yVals[n]) ? LK.clamp(yVals[n], yMinR * 2.5, yMaxR * 2.5) : (yVals[n] > 0 ? yMaxR * 2.5 : yMinR * 2.5);
          const px = axR.toX(n);
          const py = axR.toY(v);
          if (n === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = trajCol;
        ctx.lineWidth = 2.3;
        ctx.stroke();

        for (let n = 0; n <= N_STEPS; n++) {
          if (!Number.isFinite(yVals[n]) || yVals[n] < yMinR * 1.15 || yVals[n] > yMaxR * 1.15) continue;
          ctx.beginPath();
          ctx.arc(axR.toX(n), axR.toY(yVals[n]), 4.0, 0, Math.PI * 2);
          ctx.fillStyle = trajCol;
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        if (overflow) {
          LK.drawLabelPill(ctx, 'FE BLOW-UP (|R| > 1)', rightBox.x + rightBox.w - 10, rightBox.y + 18, pal, {
            align: 'right',
            color: pal.cardinal,
            border: pal.cardinal,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: rightBox
          });
        } else if (Rval < -0.35) {
          LK.drawLabelPill(ctx, '(-1)ⁿ Ringing', rightBox.x + rightBox.w - 10, rightBox.y + 18, pal, {
            align: 'right',
            color: pal.amber,
            border: pal.amber,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: rightBox
          });
        }
      });
    }

    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 5: rk-family-lab
   *   view = 'stages' | 'convergence' | 'all'
   * ========================================================================= */

  EduDeck.registerLab('rk-family-lab', function (mountEl, api) {
    const view = getLabView(api);
    const isStagesOnly = view === 'stages';
    const isConvOnly = view === 'convergence';

    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'meta', label: 'Stages s / p', value: '--' },
        { id: 'err', label: isConvOnly ? 'Fitted slope p' : 'One-step |e|', value: '--' },
        { id: 'xmin', label: 'x_{min}', value: '--' },
        { id: 'ymax', label: 'y_{max}', value: '--' }
      ],
      sliders: isConvOnly ? [] : [
        {
          id: 'dt',
          label: 'Step size Δt',
          min: 0.20,
          max: 1.20,
          step: 0.05,
          value: 0.85,
          format: function (v) { return LK.fmt(v, 2); }
        }
      ]
    });

    const RK_META = {
      fe: {
        label: 'FE (RK1)', short: 'RK1', s: 1, p: 1, xMin: -2.000, yMax: 0.000,
        c: ['0'], A: [['']], b: ['1']
      },
      rk2: {
        label: 'Heun (RK2)', short: 'RK2', s: 2, p: 2, xMin: -2.000, yMax: 0.000,
        c: ['0', '1'], A: [['', ''], ['1', '']], b: ['1/2', '1/2']
      },
      rk3: {
        label: 'Kutta RK3', short: 'RK3', s: 3, p: 3, xMin: -2.513, yMax: 1.732,
        c: ['0', '1/2', '1'], A: [['', '', ''], ['1/2', '', ''], ['-1', '2', '']], b: ['1/6', '2/3', '1/6']
      },
      ssprk3: {
        label: 'SSP-RK3', short: 'SSP3', s: 3, p: 3, xMin: -2.513, yMax: 1.732,
        c: ['0', '1', '1/2'], A: [['', '', ''], ['1', '', ''], ['1/4', '1/4', '']], b: ['1/6', '1/6', '2/3']
      },
      rk4: {
        label: 'Classical RK4', short: 'RK4', s: 4, p: 4, xMin: -2.785, yMax: 2.828,
        c: ['0', '1/2', '1/2', '1'],
        A: [['', '', '', ''], ['1/2', '', '', ''], ['0', '1/2', '', ''], ['0', '0', '1', '']],
        b: ['1/6', '1/3', '1/3', '1/6']
      }
    };

    /* Exact forced smooth test ODE: y' + 0.8 y = 1.4 cos(1.3 t) */
    const A_ODE = 0.8;
    const B_ODE = 1.4;
    const W_ODE = 1.3;
    const DEN_ODE = A_ODE * A_ODE + W_ODE * W_ODE;
    const Y0_RK = 0.20;
    const C_HOM = Y0_RK - (A_ODE * B_ODE) / DEN_ODE;

    function fRK(t, y) {
      return -A_ODE * y + B_ODE * Math.cos(W_ODE * t);
    }
    function exactRK(t) {
      return C_HOM * Math.exp(-A_ODE * t) + (B_ODE / DEN_ODE) * (A_ODE * Math.cos(W_ODE * t) + W_ODE * Math.sin(W_ODE * t));
    }

    const CONV_DTS = [0.5, 0.25, 0.125, 0.0625, 0.03125];
    const convData = TK.convergenceStudy(['fe', 'rk2', 'rk3', 'ssprk3', 'rk4'], fRK, exactRK, Y0_RK, 0.0, 2.0, CONV_DTS);

    const state = {
      mode: isConvOnly ? 'regions' : 'geometry',
      method: 'rk4',
      dt: 0.85
    };

    if (!isStagesOnly && !isConvOnly) {
      LK.createPillGroup(dom.toolbar, [
        { id: 'geometry', label: 'Stage Geometry' },
        { id: 'regions', label: 'Order Slopes & Regions' }
      ], state.mode, function (id) {
        state.mode = id;
        if (dom.sliders.dt) dom.sliders.dt.input.disabled = (id !== 'geometry');
        draw();
      });
    }

    LK.createPillGroup(dom.toolbar, [
      { id: 'fe', label: 'RK1' },
      { id: 'rk2', label: 'RK2' },
      { id: 'rk3', label: 'RK3' },
      { id: 'ssprk3', label: 'SSP-RK3' },
      { id: 'rk4', label: 'RK4' }
    ], state.method, function (id) {
      state.method = id;
      draw();
    });

    if (dom.sliders.dt) {
      dom.sliders.dt.input.addEventListener('input', function () {
        state.dt = parseFloat(dom.sliders.dt.input.value);
        dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 2);
        draw();
      });
    }

    function methodColor(id, pal) {
      if (id === 'fe') return pal.cardinal;
      if (id === 'rk2') return pal.amber;
      if (id === 'rk3' || id === 'ssprk3') return pal.blue;
      return pal.teal;
    }

    function drawButcherPanel(ctx, panel, meta, stageColors, pal) {
      drawPanelHeader(ctx, panel.x + 10, panel.y + 4, Math.max(80, panel.w - 20), 'Butcher Tableau', meta.short, pal);

      const s = meta.s;
      const topY = panel.y + 40;
      const rowH = Math.min(34, Math.max(24, Math.floor((panel.h - 110) / (s + 1.4))));
      const cols = s + 1;
      const cellW = Math.min(54, Math.max(36, Math.floor((panel.w - 24) / cols)));
      const tabW = cellW * cols;
      const startX = panel.x + Math.max(10, Math.floor((panel.w - tabW) * 0.5));
      const divX = startX + cellW;
      const divY = topY + s * rowH + 4;

      ctx.save();
      ctx.font = F.mono;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      /* Draw c_i and A_{ij} rows */
      for (let i = 0; i < s; i++) {
        const cy = topY + i * rowH + rowH * 0.5;
        ctx.fillStyle = stageColors[i % stageColors.length];
        ctx.fillText(meta.c[i], startX + cellW * 0.5, cy);
        ctx.fillStyle = pal.text;
        for (let j = 0; j < s; j++) {
          const val = meta.A[i][j];
          if (val) {
            ctx.fillText(val, divX + j * cellW + cellW * 0.5, cy);
          } else if (j < i) {
            ctx.fillStyle = pal.textMuted;
            ctx.fillText('0', divX + j * cellW + cellW * 0.5, cy);
            ctx.fillStyle = pal.text;
          }
        }
      }

      /* Butcher tableau hairline rules */
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(divX, topY - 4);
      ctx.lineTo(divX, divY + rowH + 4);
      ctx.moveTo(startX, divY);
      ctx.lineTo(startX + tabW, divY);
      ctx.stroke();

      /* b_i weights row */
      const by = divY + rowH * 0.5 + 4;
      ctx.fillStyle = pal.textMuted;
      ctx.fillText('b', startX + cellW * 0.5, by);
      ctx.fillStyle = methodColor(state.method, pal);
      for (let j = 0; j < s; j++) {
        ctx.fillText(meta.b[j], divX + j * cellW + cellW * 0.5, by);
      }

      /* Compact stability intercept summary below tableau */
      const infoY = by + rowH * 0.6 + 10;
      if (infoY + 40 <= panel.y + panel.h) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = F.mono;
        ctx.fillStyle = pal.textMuted;
        ctx.fillText('s=' + meta.s + ', p=' + meta.p, startX, infoY);
        ctx.fillText('Re ≥ ' + LK.fmt(meta.xMin, 2), startX, infoY + 20);
        if (infoY + 56 <= panel.y + panel.h) {
          ctx.fillText('|Im| ≤ ' + LK.fmt(meta.yMax, 2), startX, infoY + 40);
        }
      }
      ctx.restore();
    }

    function drawStageGeometry(ctx, w, h, pal, withButcher) {
      const tN = 0.20;
      const yN = exactRK(tN);
      const dt = state.dt;
      const tNext = tN + dt;
      const yExNext = exactRK(tNext);
      const step = TK.stepExplicitRK(state.method, fRK, tN, yN, dt);
      const ks = step.stages;
      const yNumNext = step.yNext;
      const stepErr = Math.abs(yExNext - yNumNext);

      const meta = RK_META[state.method];
      dom.readouts.meta.val.textContent = 's=' + meta.s + ', p=' + meta.p;
      dom.readouts.err.key.innerHTML = LK.formatMathHtml('One-step |e|');
      dom.readouts.err.val.textContent = LK.fmtSci(stepErr);
      dom.readouts.xmin.val.textContent = LK.fmt(meta.xMin, 3);
      dom.readouts.ymax.val.textContent = LK.fmt(meta.yMax, 3);

      const stageColors = [pal.cardinal, pal.amber, pal.blue, pal.teal];
      const stageNodes = [];
      if (state.method === 'fe') {
        stageNodes.push({ name: 'k₁', t: tN, y: yN, k: ks[0], col: stageColors[0] });
      } else if (state.method === 'rk2') {
        stageNodes.push({ name: 'k₁', t: tN, y: yN, k: ks[0], col: stageColors[0] });
        stageNodes.push({ name: 'k₂', t: tN + dt, y: yN + dt * ks[0], k: ks[1], col: stageColors[1] });
      } else if (state.method === 'rk3') {
        stageNodes.push({ name: 'k₁', t: tN, y: yN, k: ks[0], col: stageColors[0] });
        stageNodes.push({ name: 'k₂', t: tN + 0.5 * dt, y: yN + 0.5 * dt * ks[0], k: ks[1], col: stageColors[1] });
        stageNodes.push({ name: 'k₃', t: tN + dt, y: yN + dt * (-ks[0] + 2.0 * ks[1]), k: ks[2], col: stageColors[2] });
      } else if (state.method === 'ssprk3') {
        stageNodes.push({ name: 'k₁', t: tN, y: yN, k: ks[0], col: stageColors[0] });
        stageNodes.push({ name: 'k₂', t: tN + dt, y: yN + dt * ks[0], k: ks[1], col: stageColors[1] });
        stageNodes.push({ name: 'k₃', t: tN + 0.5 * dt, y: yN + 0.25 * dt * (ks[0] + ks[1]), k: ks[2], col: stageColors[2] });
      } else {
        stageNodes.push({ name: 'k₁', t: tN, y: yN, k: ks[0], col: stageColors[0] });
        stageNodes.push({ name: 'k₂', t: tN + 0.5 * dt, y: yN + 0.5 * dt * ks[0], k: ks[1], col: stageColors[1] });
        stageNodes.push({ name: 'k₃', t: tN + 0.5 * dt, y: yN + 0.5 * dt * ks[1], k: ks[2], col: stageColors[2] });
        stageNodes.push({ name: 'k₄', t: tN + dt, y: yN + dt * ks[2], k: ks[3], col: stageColors[3] });
      }

      const showSideTableau = withButcher && w >= 620;
      const plotPanel = showSideTableau
        ? { x: 0, y: 0, w: Math.floor(w * 0.60), h: h }
        : { x: 0, y: 0, w: w, h: h };

      const legItems = [{ label: 'Exact', color: pal.text, lineWidth: 2.2 }];
      stageNodes.forEach(function (sn) {
        legItems.push({ label: sn.name, color: sn.col, lineWidth: 2.4 });
      });
      legItems.push({ label: 'yₙ₊₁', color: methodColor(state.method, pal), marker: 'dot' });

      const box = drawPanelHeaderAndLegend(ctx, plotPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: meta.label + ' Stage Slopes',
        rightText: 'Δt=' + LK.fmt(dt, 2),
        legend: legItems,
        itemGap: 12
      }, pal);

      const xMin = 0.0;
      const xMax = 1.65;
      const yMin = -0.35;
      const yMax = 1.85;

      const ax = LK.drawAxesGrid(ctx, box, [xMin, xMax], [yMin, yMax], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Time t   [y: State y(t)]'
      });

      clipPlot(ctx, box, function () {
        const nCol = 13;
        const nRow = 9;
        const dxGrid = (xMax - xMin) / (nCol + 1);
        const dyGrid = (yMax - yMin) / (nRow + 1);
        const pxPerT = box.w / (xMax - xMin);
        const pxPerY = box.h / (yMax - yMin);

        ctx.save();
        ctx.strokeStyle = LK.withAlpha(pal.textMuted, 0.24);
        ctx.lineWidth = 1.1;
        for (let ix = 1; ix <= nCol; ix++) {
          const tg = xMin + ix * dxGrid;
          for (let iy = 1; iy <= nRow; iy++) {
            const yg = yMin + iy * dyGrid;
            const sl = fRK(tg, yg);
            const vx = pxPerT;
            const vy = -sl * pxPerY;
            const norm = Math.hypot(vx, vy) || 1;
            const halfLen = 7.2;
            const ux = (vx / norm) * halfLen;
            const uy = (vy / norm) * halfLen;
            const cx = ax.toX(tg);
            const cy = ax.toY(yg);
            ctx.beginPath();
            ctx.moveTo(cx - ux, cy - uy);
            ctx.lineTo(cx + ux, cy + uy);
            ctx.stroke();
          }
        }
        ctx.restore();

        const xStart = ax.toX(tN);
        const xEnd = ax.toX(tNext);
        ctx.fillStyle = LK.withAlpha(pal.teal, pal.theme === 'dark' ? 0.06 : 0.05);
        ctx.fillRect(xStart, box.y, xEnd - xStart, box.h);
        LK.drawDashed(ctx, xStart, box.y, xStart, box.y + box.h, LK.withAlpha(pal.border, 0.9), [4, 4], 1.1);
        LK.drawDashed(ctx, xEnd, box.y, xEnd, box.y + box.h, LK.withAlpha(pal.border, 0.9), [4, 4], 1.1);

        ctx.beginPath();
        for (let i = 0; i <= 140; i++) {
          const t = xMin + ((xMax - xMin) * i) / 140;
          const px = ax.toX(t);
          const py = ax.toY(exactRK(t));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 2.3;
        ctx.stroke();

        const x0 = ax.toX(tN);
        const y0 = ax.toY(yN);
        const vecDt = Math.min(0.24, dt * 0.42);

        stageNodes.forEach(function (sn) {
          const sx = ax.toX(sn.t);
          const sy = ax.toY(sn.y);
          if (Math.hypot(sx - x0, sy - y0) > 4) {
            LK.drawDashed(ctx, x0, y0, sx, sy, LK.withAlpha(sn.col, 0.55), [4, 4], 1.3);
          }
          const ex = ax.toX(sn.t + vecDt);
          const ey = ax.toY(sn.y + vecDt * sn.k);
          LK.drawArrow(ctx, sx, sy, ex, ey, sn.col, 2.5, 9);

          ctx.beginPath();
          ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = sn.col;
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        });

        const mCol = methodColor(state.method, pal);
        const xNum = ax.toX(tNext);
        const yNum = ax.toY(yNumNext);
        const yEx = ax.toY(yExNext);

        LK.drawArrow(ctx, x0, y0, xNum, yNum, mCol, 2.6, 10);

        ctx.beginPath();
        ctx.arc(x0, y0, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = pal.text;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(xNum, yEx, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = pal.surface;
        ctx.fill();
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(xNum, yNum, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = mCol;
        ctx.fill();

        if (Math.abs(yNum - yEx) >= 6) {
          LK.drawDashed(ctx, xNum, yNum, xNum, yEx, pal.cardinal, [3, 3], 1.6);
        }

        LK.drawLabelPill(ctx, 'yₙ₊₁  |e|=' + LK.fmtSci(stepErr), xNum, yNum - 22, pal, {
          font: F.mono,
          color: mCol,
          border: mCol,
          bg: LK.withAlpha(pal.surface, 0.94),
          clampTo: box,
          clampPad: 8
        });
      });

      if (showSideTableau) {
        const divX = plotPanel.w + 8;
        LK.drawDivider(ctx, divX, 12, divX, h - 12, pal);
        drawButcherPanel(ctx, { x: divX + 8, y: 0, w: w - divX - 10, h: h }, meta, stageColors, pal);
      }
    }

    function drawOrderAndRegions(ctx, w, h, pal) {
      const layout = computeSideBySideBoxes(w, h, {
        breakpoint: 560,
        padL: 60,
        padR: 18,
        padT: 54,
        padB: 44,
        leftRatio: 0.50
      });

      const meta = RK_META[state.method];
      const entryConv = convData.byMethod[state.method];
      dom.readouts.meta.val.textContent = 's=' + meta.s + ', p=' + meta.p;
      dom.readouts.err.key.innerHTML = LK.formatMathHtml('Fitted slope p');
      dom.readouts.err.val.textContent = entryConv && Number.isFinite(entryConv.order) ? LK.fmt(entryConv.order, 2) : '--';
      dom.readouts.xmin.val.textContent = LK.fmt(meta.xMin, 3);
      dom.readouts.ymax.val.textContent = LK.fmt(meta.yMax, 3);

      /* LEFT PANEL: Real Log-Log Convergence Slopes (p=1,2,3,4) */
      const xLogMin = Math.log10(0.025);
      const xLogMax = Math.log10(0.65);
      const yLogMin = -8.5;
      const yLogMax = -0.2;
      const compIds = ['fe', 'rk2', state.method === 'ssprk3' ? 'ssprk3' : 'rk3', 'rk4'];

      const slopeItems = compIds.map(function (id) {
        const res = convData.byMethod[id];
        return {
          label: RK_META[id].short + ':' + LK.fmt(res.order, 1),
          color: methodColor(id, pal),
          active: id === state.method,
          lineWidth: id === state.method ? 2.6 : 1.7
        };
      });

      const leftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'log₁₀|e(T)| vs log₁₀(Δt)',
        rightText: 'T=2',
        legend: slopeItems,
        itemGap: 10
      }, pal);

      const axC = LK.drawAxesGrid(ctx, leftBox, [xLogMin, xLogMax], [yLogMin, yLogMax], pal, {
        xTicks: [-1.5, -1.0, -0.5],
        yTicks: [-8, -6, -4, -2],
        xLabel: 'log₁₀(Δt)',
        xFormat: function (v) { return LK.fmt(v, 1); },
        yFormat: function (v) { return String(Math.round(v)); }
      });

      clipPlot(ctx, leftBox, function () {
        compIds.forEach(function (id) {
          const res = convData.byMethod[id];
          const isAct = id === state.method;
          const col = methodColor(id, pal);
          ctx.save();
          ctx.strokeStyle = isAct ? col : LK.withAlpha(col, 0.52);
          ctx.lineWidth = isAct ? 2.8 : 1.7;
          ctx.beginPath();
          let started = false;
          for (let i = 0; i < res.dts.length; i++) {
            const err = res.errors[i];
            if (!Number.isFinite(err) || err <= 1e-15) continue;
            const px = axC.toX(Math.log10(res.dts[i]));
            const py = axC.toY(Math.log10(err));
            if (!started) { ctx.moveTo(px, py); started = true; }
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          ctx.fillStyle = isAct ? col : LK.withAlpha(col, 0.72);
          for (let i = 0; i < res.dts.length; i++) {
            const err = res.errors[i];
            if (!Number.isFinite(err) || err <= 1e-15) continue;
            ctx.beginPath();
            ctx.arc(axC.toX(Math.log10(res.dts[i])), axC.toY(Math.log10(err)), isAct ? 4.4 : 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        });
      });

      /* RIGHT PANEL: Nested RK1-RK4 Stability Region Footprint */
      const REG_BOUNDS = { xMin: -3.6, xMax: 1.2, yMin: -3.4, yMax: 3.4 };
      const orderIds = ['rk4', 'rk3', 'rk2', 'fe'];
      const activeRegId = state.method === 'ssprk3' ? 'rk3' : state.method;

      const rawRightBox = drawPanelHeaderAndLegend(ctx, layout.rightPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'RK1-RK4 Regions',
        rightText: meta.short,
        legend: [
          { label: 'RK1', color: pal.cardinal, active: activeRegId === 'fe', lineWidth: 2.2 },
          { label: 'RK2', color: pal.amber, active: activeRegId === 'rk2', lineWidth: 2.2 },
          { label: 'RK3', color: pal.blue, active: activeRegId === 'rk3', lineWidth: 2.2 },
          { label: 'RK4', color: pal.teal, active: activeRegId === 'rk4', lineWidth: 2.2 }
        ],
        itemGap: 10
      }, pal);
      const rightBox = fitAspectBox(rawRightBox, REG_BOUNDS.xMax - REG_BOUNDS.xMin, REG_BOUNDS.yMax - REG_BOUNDS.yMin);

      const axZ = LK.drawAxesGrid(ctx, rightBox, [REG_BOUNDS.xMin, REG_BOUNDS.xMax], [REG_BOUNDS.yMin, REG_BOUNDS.yMax], pal, {
        xTicks: [-3, -2, -1, 0, 1],
        yTicks: [-3, -1.5, 0, 1.5, 3],
        xLabel: 'Re(z)   [y: Im(z)]'
      });

      clipPlot(ctx, rightBox, function () {
        for (let i = 0; i < orderIds.length; i++) {
          const id = orderIds[i];
          const isAct = id === activeRegId;
          const col = methodColor(id, pal);
          const ge = getCachedStabilityGrid(id, REG_BOUNDS, 120, 120);
          const bmp = getStabilityBitmap(ge, pal, col, {
            alphaStable: isAct ? (pal.theme === 'dark' ? 0.28 : 0.22) : 0.05,
            alphaCore: isAct ? 0.08 : 0.0
          });
          ctx.drawImage(bmp, rightBox.x, rightBox.y, rightBox.w, rightBox.h);
          const c1 = getCachedContour(ge, 1.0);
          strokeContour(ctx, c1, axZ.toX, axZ.toY, isAct ? col : LK.withAlpha(col, 0.58), isAct ? 2.6 : 1.5);
        }

        const actCol = methodColor(state.method, pal);
        ctx.fillStyle = actCol;
        ctx.beginPath();
        ctx.arc(axZ.toX(meta.xMin), axZ.toY(0), 4.8, 0, Math.PI * 2);
        ctx.fill();
        if (meta.yMax > 0.1) {
          ctx.beginPath();
          ctx.arc(axZ.toX(0), axZ.toY(meta.yMax), 4.8, 0, Math.PI * 2);
          ctx.arc(axZ.toX(0), axZ.toY(-meta.yMax), 4.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    function draw() {
      const fit = LK.fitCanvas(dom.canvas, 340, { breakpoint: 560, minH: 520 });
      if (!fit) return;
      const ctx = fit.ctx;
      const pal = api.getPalette();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, fit.w, fit.h);

      if (state.mode === 'geometry') {
        drawStageGeometry(ctx, fit.w, fit.h, pal, isStagesOnly);
      } else {
        drawOrderAndRegions(ctx, fit.w, fit.h, pal);
      }
    }

    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 6: adaptive-rk-lab
   *   view = 'error-est' | 'stepsize' | 'all'
   * ========================================================================= */

  EduDeck.registerLab('adaptive-rk-lab', function (mountEl, api) {
    const view = getLabView(api);
    const isErrEst = view === 'error-est';
    const isStepSize = view === 'stepsize';

    const readoutsSpec = isStepSize
      ? [
          { id: 'evals', label: 'DOPRI5 Evals', value: '--' },
          { id: 'rk4e', label: 'Fixed RK4', value: '--' },
          { id: 'acc', label: 'Acc / Rej', value: '--' },
          { id: 'range', label: 'min / max Δt', value: '--' }
        ]
      : [
          { id: 'acc', label: 'Accepted', value: '--' },
          { id: 'rej', label: 'Rejected', value: '--' },
          { id: 'evals', label: 'RHS Evals', value: '--' },
          { id: 'range', label: isErrEst ? 'Max err_n' : 'min / max Δt', value: '--' }
        ];

    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: readoutsSpec,
      sliders: [
        {
          id: 'logTol',
          label: 'log_{10}(tol)',
          min: -6,
          max: -2,
          step: 0.5,
          value: -4,
          format: function (v) { return LK.fmt(v, 1); }
        }
      ]
    });

    const state = {
      controller: 'pi',
      problem: 'pulse',
      logTol: -4
    };

    LK.createPillGroup(dom.toolbar, [
      { id: 'standard', label: 'Standard (I)' },
      { id: 'pi', label: 'PI Controller' }
    ], state.controller, function (id) {
      state.controller = id;
      draw();
    });

    LK.createPillGroup(dom.toolbar, [
      { id: 'pulse', label: 'Sharp Pulse' },
      { id: 'orbit', label: 'Eccentric Orbit' }
    ], state.problem, function (id) {
      state.problem = id;
      draw();
    });

    dom.sliders.logTol.input.addEventListener('input', function () {
      state.logTol = parseFloat(dom.sliders.logTol.input.value);
      dom.sliders.logTol.valEl.textContent = LK.fmt(state.logTol, 1);
      draw();
    });

    /* Sharp Pulse ODE with exact closed-form double-peak solution */
    function pulseExact(t) {
      const a = t - 1.8;
      const b = t - 4.3;
      return Math.exp(-18 * a * a) - 0.72 * Math.exp(-26 * b * b);
    }
    function pulseRHS(t, y) {
      const a = t - 1.8;
      const b = t - 4.3;
      const g1 = Math.exp(-18 * a * a);
      const g2 = Math.exp(-26 * b * b);
      const yEx = g1 - 0.72 * g2;
      const dyEx = -36 * a * g1 + 37.44 * b * g2;
      return dyEx - 2.2 * (y - yEx);
    }

    const keplerSys = TK.problems.kepler(0.72);

    function draw() {
      const fit = LK.fitCanvas(dom.canvas, 350, { breakpoint: 420, minH: 430 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, w, h);

      const tol = Math.pow(10, state.logTol);
      const isPulse = state.problem === 'pulse';
      const tEnd = isPulse ? 6.0 : keplerSys.period;

      const sol = isPulse
        ? TK.integrateAdaptiveRK45(pulseRHS, pulseExact(0), 0.0, tEnd, {
            rtol: tol,
            atol: tol * 1e-2,
            dt0: 0.45,
            dtMax: 0.9,
            controller: state.controller
          })
        : TK.integrateAdaptiveRK45(keplerSys.f, keplerSys.y0, 0.0, tEnd, {
            rtol: tol,
            atol: tol * 1e-2,
            dt0: 0.25,
            dtMax: 1.0,
            controller: state.controller
          });

      const dts = sol.dts;
      let minDt = Infinity;
      let maxDt = 0;
      for (let i = 0; i < dts.length; i++) {
        if (dts[i] < minDt) minDt = dts[i];
        if (dts[i] > maxDt) maxDt = dts[i];
      }
      if (!Number.isFinite(minDt)) { minDt = 0; maxDt = 0; }

      let maxScaledErr = 0;
      for (let i = 0; i < sol.history.length; i++) {
        const ev = sol.history[i].err;
        if (Number.isFinite(ev) && ev > maxScaledErr) maxScaledErr = ev;
      }

      /* Equivalent uniform fixed-step RK4 cost resolving the sharpest feature */
      const fixedDt = Math.max(minDt * 1.1, 1e-3);
      const fixedRK4Steps = Math.ceil(tEnd / fixedDt);
      const fixedRK4Evals = fixedRK4Steps * 4;

      if (isStepSize) {
        setStatusChip(dom.readouts.evals, String(sol.evals), 'safe');
        setStatusChip(dom.readouts.rk4e, String(fixedRK4Evals) + ' (' + LK.fmt(fixedRK4Evals / Math.max(1, sol.evals), 1) + '×)', 'warn');
        dom.readouts.acc.val.textContent = sol.accepted + ' / ' + sol.rejected;
        dom.readouts.range.val.textContent = LK.fmtSci(minDt) + ' / ' + LK.fmtSci(maxDt);
      } else {
        dom.readouts.acc.val.textContent = String(sol.accepted);
        setStatusChip(dom.readouts.rej, String(sol.rejected), sol.rejected > 10 ? 'danger' : (sol.rejected > 0 ? 'warn' : 'safe'));
        dom.readouts.evals.val.textContent = String(sol.evals);
        dom.readouts.range.val.textContent = isErrEst
          ? LK.fmtSci(maxScaledErr)
          : (LK.fmtSci(minDt) + ' / ' + LK.fmtSci(maxDt));
      }

      /* Top + Bottom aligned panels */
      const padL = 70;
      const padR = 20;
      const midGap = 14;
      const topH = Math.floor((h - midGap) * (isErrEst ? 0.46 : 0.54));
      const botY = topH + midGap;
      const botH = h - botY;

      /* TOP PANEL: Trajectory + accepted / rejected nodes */
      const topTitle = isPulse ? 'Sharp Pulse y(t)' : 'Kepler Radius r(t) (e=0.72)';
      const topBox = drawPanelHeaderAndLegend(ctx, { x: 0, y: 0, w: w, h: topH }, {
        padL: padL,
        padR: padR,
        padB: 26,
        title: topTitle,
        rightText: 'DOPRI5(4) FSAL',
        legend: [
          { label: 'Accepted', color: pal.teal, marker: 'dot' },
          { label: 'Rejected (×)', color: pal.cardinal, marker: 'dot' },
          { label: isPulse ? 'Exact y(t)' : 'r(t) = ‖q‖', color: pal.blue, lineWidth: 2.0 }
        ],
        itemGap: 14
      }, pal);

      const yMinTop = isPulse ? -0.95 : 0.10;
      const yMaxTop = isPulse ? 1.25 : 1.90;
      const axTop = LK.drawAxesGrid(ctx, topBox, [0, tEnd], [yMinTop, yMaxTop], pal, {
        xTicks: 5,
        yTicks: 4,
        showXTicks: true
      });

      function extractScalar(yItem) {
        if (isPulse) return yItem;
        return Math.hypot(yItem[0], yItem[1]);
      }

      clipPlot(ctx, topBox, function () {
        if (isPulse) {
          ctx.beginPath();
          for (let i = 0; i <= 220; i++) {
            const t = (tEnd * i) / 220;
            const px = axTop.toX(t);
            const py = axTop.toY(pulseExact(t));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = pal.blue;
          ctx.lineWidth = 2.0;
          ctx.stroke();
        }

        ctx.beginPath();
        for (let i = 0; i < sol.t.length; i++) {
          const px = axTop.toX(sol.t[i]);
          const py = axTop.toY(extractScalar(sol.y[i]));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = isPulse ? pal.teal : pal.blue;
        ctx.lineWidth = isPulse ? 1.8 : 2.1;
        ctx.stroke();

        ctx.save();
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.0;
        for (let i = 0; i < sol.history.length; i++) {
          const hItem = sol.history[i];
          if (hItem.accepted) continue;
          const rx = axTop.toX(hItem.t);
          const ry = axTop.toY(LK.clamp(extractScalar(hItem.y), yMinTop, yMaxTop));
          const r = 4.5;
          ctx.beginPath();
          ctx.moveTo(rx - r, ry - r);
          ctx.lineTo(rx + r, ry + r);
          ctx.moveTo(rx + r, ry - r);
          ctx.lineTo(rx - r, ry + r);
          ctx.stroke();
        }
        ctx.restore();

        for (let i = 0; i < sol.t.length; i++) {
          const px = axTop.toX(sol.t[i]);
          const py = axTop.toY(extractScalar(sol.y[i]));
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = pal.teal;
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }
      });

      LK.drawDivider(ctx, 12, topH + Math.floor(midGap * 0.45), w - 12, topH + Math.floor(midGap * 0.45), pal);

      /* BOTTOM PANEL: Embedded Error Norm ('error-est') OR Adaptive Step Size ('stepsize' / 'all') */
      if (isErrEst) {
        const yLogMin = -3;
        const yLogMax = Math.max(1, Math.min(3, Math.ceil(Math.log10(Math.max(maxScaledErr, 2.0)))));
        const yTicksErr = yLogMax === 1
          ? [-3, -2, -1, 0, 1]
          : (yLogMax === 2 ? [-3, -2, -1, 0, 2] : [-3, -1, 0, 1, 3]);

        const botBox = drawPanelHeaderAndLegend(ctx, { x: 0, y: botY, w: w, h: botH }, {
          padL: padL,
          padR: padR,
          padB: 44,
          title: 'Embedded Error errₙ = ‖y₅ - ŷ₄‖ / tol',
          rightText: 'Accept ≤ 1',
          legend: [
            { label: 'Accept (≤1)', color: pal.teal, marker: 'dot' },
            { label: 'Reject (>1)', color: pal.cardinal, marker: 'dot' },
            { label: 'Threshold = 1', color: pal.amber, dash: [6, 4], lineWidth: 2.0 }
          ],
          itemGap: 12
        }, pal);

        const axBot = LK.drawAxesGrid(ctx, botBox, [0, tEnd], [yLogMin, yLogMax], pal, {
          xTicks: 5,
          yTicks: yTicksErr,
          xLabel: 'Time t',
          yFormat: function (v) {
            const p = Math.pow(10, v);
            if (p >= 1) return LK.fmt(p, 0);
            if (p >= 0.01) return LK.fmt(p, p < 0.1 ? 2 : 1);
            return p.toExponential(0);
          }
        });

        clipPlot(ctx, botBox, function () {
          /* Reject zone tint above err = 1 (log10 = 0) */
          const yThresh = axBot.toY(0);
          ctx.fillStyle = LK.withAlpha(pal.cardinal, pal.theme === 'dark' ? 0.09 : 0.07);
          ctx.fillRect(botBox.x, botBox.y, botBox.w, Math.max(0, yThresh - botBox.y));
          LK.drawDashed(ctx, botBox.x, yThresh, botBox.x + botBox.w, yThresh, pal.amber, [6, 4], 2.0);

          /* Plot every attempted step's embedded error estimate */
          for (let i = 0; i < sol.history.length; i++) {
            const hItem = sol.history[i];
            const errSafe = Number.isFinite(hItem.err) ? Math.max(hItem.err, 1e-4) : 1e3;
            const lv = LK.clamp(Math.log10(errSafe), yLogMin + 0.05, yLogMax - 0.05);
            const px = axBot.toX(hItem.t);
            const py = axBot.toY(lv);
            const col = hItem.accepted ? pal.teal : pal.cardinal;

            ctx.strokeStyle = LK.withAlpha(col, 0.55);
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(px, botBox.y + botBox.h);
            ctx.lineTo(px, py);
            ctx.stroke();

            if (hItem.accepted) {
              ctx.beginPath();
              ctx.arc(px, py, 3.6, 0, Math.PI * 2);
              ctx.fillStyle = col;
              ctx.fill();
            } else {
              const r = 4.4;
              ctx.strokeStyle = col;
              ctx.lineWidth = 2.1;
              ctx.beginPath();
              ctx.moveTo(px - r, py - r);
              ctx.lineTo(px + r, py + r);
              ctx.moveTo(px + r, py - r);
              ctx.lineTo(px - r, py + r);
              ctx.stroke();
            }
          }
        });
        return;
      }

      /* BOTTOM PANEL: Dynamic step size log10(dt) vs t (+ fixed RK4 reference in 'stepsize') */
      let logMin = Infinity;
      let logMax = -Infinity;
      for (let i = 0; i < sol.history.length; i++) {
        const dtVal = sol.history[i].dt;
        if (dtVal > 1e-12) {
          const lv = Math.log10(dtVal);
          if (lv < logMin) logMin = lv;
          if (lv > logMax) logMax = lv;
        }
      }
      if (!Number.isFinite(logMin)) { logMin = -3; logMax = 0; }
      const yLogMin = Math.floor(logMin * 2) / 2 - 0.35;
      const yLogMax = Math.ceil(logMax * 2) / 2 + 0.35;

      const botBox = drawPanelHeaderAndLegend(ctx, { x: 0, y: botY, w: w, h: botH }, {
        padL: padL,
        padR: padR,
        padB: 44,
        title: 'Adaptive Step Size Δt(t) (Log)',
        rightText: state.controller === 'pi' ? 'PI-Control' : 'I-Control',
        legend: isStepSize ? [
          { label: 'Adaptive Δt(t)', color: pal.teal, lineWidth: 2.2 },
          { label: 'Fixed RK4 Δt', color: pal.amber, dash: [6, 4], lineWidth: 1.9 }
        ] : null,
        itemGap: 14
      }, pal);

      const axBot = LK.drawAxesGrid(ctx, botBox, [0, tEnd], [yLogMin, yLogMax], pal, {
        xTicks: 5,
        yTicks: 4,
        xLabel: 'Time t',
        yFormat: function (v) {
          const p = Math.pow(10, v);
          if (p >= 0.1) return LK.fmt(p, 2);
          return p.toExponential(0);
        }
      });

      clipPlot(ctx, botBox, function () {
        if (isStepSize && fixedDt > 1e-12) {
          const yFix = axBot.toY(Math.log10(fixedDt));
          LK.drawDashed(ctx, botBox.x, yFix, botBox.x + botBox.w, yFix, pal.amber, [6, 4], 1.9);
        }

        ctx.beginPath();
        let started = false;
        for (let i = 0; i < sol.dts.length; i++) {
          const x1 = axBot.toX(sol.t[i]);
          const x2 = axBot.toX(sol.t[i + 1]);
          const yv = axBot.toY(Math.log10(Math.max(sol.dts[i], 1e-12)));
          if (!started) {
            ctx.moveTo(x1, yv);
            started = true;
          } else {
            ctx.lineTo(x1, yv);
          }
          ctx.lineTo(x2, yv);
        }
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        if (sol.dts.length > 0) {
          ctx.beginPath();
          ctx.moveTo(axBot.toX(sol.t[0]), botBox.y + botBox.h);
          for (let i = 0; i < sol.dts.length; i++) {
            const x1 = axBot.toX(sol.t[i]);
            const x2 = axBot.toX(sol.t[i + 1]);
            const yv = axBot.toY(Math.log10(Math.max(sol.dts[i], 1e-12)));
            ctx.lineTo(x1, yv);
            ctx.lineTo(x2, yv);
          }
          ctx.lineTo(axBot.toX(sol.t[sol.dts.length]), botBox.y + botBox.h);
          ctx.closePath();
          ctx.fillStyle = LK.withAlpha(pal.teal, 0.12);
          ctx.fill();
        }

        ctx.save();
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.0;
        for (let i = 0; i < sol.history.length; i++) {
          const hItem = sol.history[i];
          if (hItem.accepted || hItem.dt <= 1e-12) continue;
          const rx = axBot.toX(hItem.tStart + 0.5 * hItem.dt);
          const ry = axBot.toY(Math.log10(hItem.dt));
          const r = 4.2;
          ctx.beginPath();
          ctx.moveTo(rx - r, ry - r);
          ctx.lineTo(rx + r, ry + r);
          ctx.moveTo(rx + r, ry - r);
          ctx.lineTo(rx - r, ry + r);
          ctx.stroke();
        }
        ctx.restore();
      });
    }

    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 7: lmm-rootlocus-lab
   *   view = 'locus' | 'roots' | 'all'
   * ========================================================================= */

  EduDeck.registerLab('lmm-rootlocus-lab', function (mountEl, api) {
    const view = getLabView(api);
    const isLocusOnly = view === 'locus';
    const isRootsOnly = view === 'roots';

    const LMM_CONFIG = {
      ab1: { label: 'AB1', bounds: { xMin: -2.5, xMax: 0.8, yMin: -1.65, yMax: 1.65 }, defZ: [-0.8, 0.5] },
      ab2: { label: 'AB2', bounds: { xMin: -1.5, xMax: 0.6, yMin: -1.2, yMax: 1.2 }, defZ: [-0.55, 0.45] },
      ab3: { label: 'AB3', bounds: { xMin: -1.1, xMax: 0.5, yMin: -1.0, yMax: 1.0 }, defZ: [-0.35, 0.45] },
      ab4: { label: 'AB4', bounds: { xMin: -0.8, xMax: 0.4, yMin: -0.8, yMax: 0.8 }, defZ: [-0.20, 0.35] },
      am1: { label: 'AM1', bounds: { xMin: -3.2, xMax: 2.6, yMin: -2.6, yMax: 2.6 }, defZ: [-1.0, 0.6] },
      am2: { label: 'AM2', bounds: { xMin: -3.2, xMax: 1.2, yMin: -2.2, yMax: 2.2 }, defZ: [-1.0, 0.8] },
      am3: { label: 'AM3', bounds: { xMin: -6.8, xMax: 1.2, yMin: -3.8, yMax: 3.8 }, defZ: [-2.5, 1.5] },
      am4: { label: 'AM4', bounds: { xMin: -3.6, xMax: 1.2, yMin: -2.4, yMax: 2.4 }, defZ: [-1.5, 1.0] },
      leapfrog: { label: 'Leapfrog', bounds: { xMin: -1.3, xMax: 1.3, yMin: -1.45, yMax: 1.45 }, defZ: [-0.15, 0.50] },
      bdf4: { label: 'BDF4', bounds: { xMin: -5.5, xMax: 13.0, yMin: -9.5, yMax: 9.5 }, defZ: [0.0, 0.0] },
      bdf6: { label: 'BDF6', bounds: { xMin: -8.0, xMax: 30.0, yMin: -19.0, yMax: 19.0 }, defZ: [0.0, 0.0] },
      bdf7: { label: 'BDF7', bounds: { xMin: -10.0, xMax: 50.0, yMin: -30.0, yMax: 30.0 }, defZ: [0.0, 0.0] },
      unst2: { label: 'Unstable (ζ=-1.5)', bounds: { xMin: -2.0, xMax: 2.0, yMin: -2.0, yMax: 2.0 }, defZ: [0.0, 0.0] }
    };

    const LOCUS_CACHE = {};
    function getLmmData(id) {
      if (!LOCUS_CACHE[id]) {
        const coeff = id === 'bdf7'
          ? BDF7_COEFF
          : (id === 'unst2' ? UNSTABLE_2STEP_COEFF : TK.lmmCoefficients(id));
        LOCUS_CACHE[id] = { coeff: coeff, locus: TK.lmmBoundaryLocus(coeff.alpha, coeff.beta, 420) };
      }
      return LOCUS_CACHE[id];
    }

    const slidersSpec = isRootsOnly
      ? [
          {
            id: 'zRe',
            label: 'Perturbation Re(z) (0 = zero-stability)',
            min: -0.5,
            max: 0.2,
            step: 0.02,
            value: 0.0,
            format: function (v) { return LK.fmt(v, 2); }
          }
        ]
      : [
          {
            id: 'zRe',
            label: 'Re(z)',
            min: -3.0,
            max: 1.0,
            step: 0.05,
            value: isLocusOnly ? -0.55 : -0.15,
            format: function (v) { return LK.fmt(v, 2); }
          },
          {
            id: 'zIm',
            label: 'Im(z)',
            min: -2.0,
            max: 2.0,
            step: 0.05,
            value: isLocusOnly ? 0.45 : 0.50,
            format: function (v) { return LK.fmt(v, 2); }
          }
        ];

    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: isRootsOnly ? 'default' : 'crosshair',
      touchAction: isRootsOnly ? 'pan-y' : 'none',
      readouts: [
        { id: 'method', label: 'Method', value: '--' },
        { id: 'order', label: 'Order p', value: '--' },
        { id: 'maxr', label: 'max |ζ_j|', value: '--' },
        { id: 'cond', label: isRootsOnly ? 'Zero-Stable?' : 'Root Cond.', value: '--' }
      ],
      sliders: slidersSpec
    });

    const state = {
      method: isRootsOnly ? 'leapfrog' : (isLocusOnly ? 'ab2' : 'leapfrog'),
      zRe: isRootsOnly ? 0.0 : (isLocusOnly ? -0.55 : -0.15),
      zIm: isRootsOnly ? 0.0 : (isLocusOnly ? 0.45 : 0.50),
      zBox: null
    };

    function syncSlidersToBounds() {
      if (isRootsOnly) {
        dom.sliders.zRe.input.value = String(Math.round(state.zRe * 50) / 50);
        dom.sliders.zRe.valEl.textContent = LK.fmt(state.zRe, 2);
        return;
      }
      const b = LMM_CONFIG[state.method].bounds;
      dom.sliders.zRe.input.min = String(b.xMin);
      dom.sliders.zRe.input.max = String(b.xMax);
      dom.sliders.zIm.input.min = String(b.yMin);
      dom.sliders.zIm.input.max = String(b.yMax);
      state.zRe = LK.clamp(state.zRe, b.xMin, b.xMax);
      state.zIm = LK.clamp(state.zIm, b.yMin, b.yMax);
      dom.sliders.zRe.input.value = String(Math.round(state.zRe * 20) / 20);
      dom.sliders.zIm.input.value = String(Math.round(state.zIm * 20) / 20);
      dom.sliders.zRe.valEl.textContent = LK.fmt(state.zRe, 2);
      dom.sliders.zIm.valEl.textContent = LK.fmt(state.zIm, 2);
    }

    const pillsSpec = isRootsOnly
      ? [
          { id: 'ab2', label: 'AB2' },
          { id: 'ab3', label: 'AB3' },
          { id: 'am3', label: 'AM3' },
          { id: 'leapfrog', label: 'Leapfrog' },
          { id: 'bdf6', label: 'BDF6' },
          { id: 'bdf7', label: 'BDF7 (Unst.)' },
          { id: 'unst2', label: 'ζ=-1.5 (Unst.)' }
        ]
      : (isLocusOnly
        ? [
            { id: 'ab1', label: 'AB1' },
            { id: 'ab2', label: 'AB2' },
            { id: 'ab3', label: 'AB3' },
            { id: 'ab4', label: 'AB4' },
            { id: 'am1', label: 'AM1' },
            { id: 'am2', label: 'AM2' },
            { id: 'am3', label: 'AM3' },
            { id: 'am4', label: 'AM4' },
            { id: 'leapfrog', label: 'Leapfrog' }
          ]
        : [
            { id: 'ab1', label: 'AB1' },
            { id: 'ab2', label: 'AB2' },
            { id: 'ab3', label: 'AB3' },
            { id: 'ab4', label: 'AB4' },
            { id: 'am2', label: 'AM2' },
            { id: 'am3', label: 'AM3' },
            { id: 'am4', label: 'AM4' },
            { id: 'leapfrog', label: 'Leapfrog' }
          ]);

    LK.createPillGroup(dom.toolbar, pillsSpec, state.method, function (id) {
      state.method = id;
      if (isRootsOnly) {
        state.zRe = 0.0;
        state.zIm = 0.0;
      } else {
        const defZ = LMM_CONFIG[id].defZ;
        state.zRe = defZ[0];
        state.zIm = defZ[1];
      }
      syncSlidersToBounds();
      draw();
    });

    dom.sliders.zRe.input.addEventListener('input', function () {
      state.zRe = parseFloat(dom.sliders.zRe.input.value);
      dom.sliders.zRe.valEl.textContent = LK.fmt(state.zRe, 2);
      draw();
    });

    if (dom.sliders.zIm) {
      dom.sliders.zIm.input.addEventListener('input', function () {
        state.zIm = parseFloat(dom.sliders.zIm.input.value);
        dom.sliders.zIm.valEl.textContent = LK.fmt(state.zIm, 2);
        draw();
      });
    }

    if (!isRootsOnly) {
      bindCanvasDrag(
        dom.canvas,
        function () { return state.zBox; },
        function () { return LMM_CONFIG[state.method].bounds; },
        function (re, im) {
          const b = LMM_CONFIG[state.method].bounds;
          state.zRe = LK.clamp(re, b.xMin, b.xMax);
          state.zIm = LK.clamp(im, b.yMin, b.yMax);
          syncSlidersToBounds();
          draw();
        }
      );
    }

    syncSlidersToBounds();

    function drawLocusPanel(ctx, panel, pal, cfg, locus, isStable, isotropic) {
      const b = cfg.bounds;
      const rawBox = drawPanelHeaderAndLegend(ctx, panel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'Boundary Locus z(θ) (Drag)',
        rightText: formatComplex(state.zRe, state.zIm, 2),
        legend: [
          { label: 'Stable S', color: pal.teal, marker: 'swatch' },
          { label: 'ρ(eⁱᶿ)/σ(eⁱᶿ)', color: pal.blue, lineWidth: 2.2 }
        ]
      }, pal);

      const box = isotropic ? fitAspectBox(rawBox, b.xMax - b.xMin, b.yMax - b.yMin) : rawBox;
      state.zBox = box;

      const axZ = LK.drawAxesGrid(ctx, box, [b.xMin, b.xMax], [b.yMin, b.yMax], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Re(z)   [y: Im(z)]'
      });

      clipPlot(ctx, box, function () {
        if (state.method === 'leapfrog') {
          ctx.save();
          ctx.strokeStyle = pal.teal;
          ctx.lineWidth = 5.0;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(axZ.toX(0), axZ.toY(-1));
          ctx.lineTo(axZ.toX(0), axZ.toY(1));
          ctx.stroke();

          ctx.fillStyle = pal.teal;
          ctx.beginPath();
          ctx.arc(axZ.toX(0), axZ.toY(1), 4.5, 0, Math.PI * 2);
          ctx.arc(axZ.toX(0), axZ.toY(-1), 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          const ge = getCachedStabilityGrid(state.method, b, 112, 112);
          const bmp = getStabilityBitmap(ge, pal, pal.teal);
          ctx.drawImage(bmp, box.x, box.y, box.w, box.h);

          const jumpLim = Math.max(b.xMax - b.xMin, b.yMax - b.yMin) * 0.6;
          ctx.save();
          ctx.strokeStyle = pal.blue;
          ctx.lineWidth = 2.3;
          ctx.beginPath();
          let hasPrev = false;
          let prevRe = 0;
          let prevIm = 0;
          for (let i = 0; i < locus.re.length; i++) {
            const lr = locus.re[i];
            const li = locus.im[i];
            if (!Number.isFinite(lr) || !Number.isFinite(li) || Math.abs(lr) > 40 || Math.abs(li) > 40) {
              hasPrev = false;
              continue;
            }
            if (hasPrev && Math.hypot(lr - prevRe, li - prevIm) > jumpLim) {
              hasPrev = false;
            }
            const px = axZ.toX(lr);
            const py = axZ.toY(li);
            if (!hasPrev) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
            prevRe = lr;
            prevIm = li;
            hasPrev = true;
          }
          ctx.stroke();
          ctx.restore();
        }

        const probeCol = isStable ? pal.teal : pal.cardinal;
        drawCrosshairProbe(ctx, axZ.toX(state.zRe), axZ.toY(state.zIm), box, probeCol, pal);
      });
    }

    function drawRootsPanel(ctx, panel, pal, rootRes, principalIdx, parasiticUnstable, ez) {
      const roots = rootRes.roots;
      const isZeroEq = Math.abs(state.zRe) < 1e-9 && Math.abs(state.zIm) < 1e-9;
      const rBox = drawPanelHeaderAndLegend(ctx, panel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: isZeroEq ? 'Roots of ρ(ζ) = 0' : 'Roots ζⱼ(z)',
        rightText: isZeroEq ? 'Zero-Stability |ζ|≤1' : ('z=' + formatComplex(state.zRe, state.zIm, 2)),
        legend: [
          { label: 'Principal ζ₁', color: pal.teal, marker: 'dot' },
          { label: 'Spurious', color: parasiticUnstable ? pal.cardinal : pal.amber, marker: 'dot' },
          { label: 'eᶻ', color: pal.blue, marker: 'square' }
        ],
        itemGap: 10
      }, pal);

      const maxRootR = Math.max(1.45, Math.min(2.6, (Number.isFinite(rootRes.maxAbs) ? rootRes.maxAbs : 1.5) * 1.18));
      const side = Math.min(rBox.w, rBox.h);
      const sqBox = {
        x: rBox.x + Math.floor((rBox.w - side) * 0.5),
        y: rBox.y + Math.floor((rBox.h - side) * 0.5),
        w: side,
        h: side
      };

      const axR = LK.drawAxesGrid(ctx, sqBox, [-maxRootR, maxRootR], [-maxRootR, maxRootR], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Re(ζ)   [y: Im(ζ)]'
      });

      clipPlot(ctx, sqBox, function () {
        const cx = axR.toX(0);
        const cy = axR.toY(0);
        const rad = Math.abs(axR.toX(1) - cx);

        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fillStyle = LK.withAlpha(pal.teal, pal.theme === 'dark' ? 0.12 : 0.09);
        ctx.fill();
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.1;
        ctx.stroke();

        if (Number.isFinite(ez[0]) && Number.isFinite(ez[1]) && Math.hypot(ez[0], ez[1]) <= maxRootR * 1.1) {
          const ex = axR.toX(ez[0]);
          const ey = axR.toY(ez[1]);
          ctx.strokeStyle = pal.blue;
          ctx.lineWidth = 2.0;
          ctx.strokeRect(ex - 5.5, ey - 5.5, 11, 11);
        }

        for (let i = 0; i < roots.length; i++) {
          const rt = roots[i];
          const isPrin = i === principalIdx;
          const outOfDisk = rt.abs > 1.0 + 1e-6;
          const col = isPrin ? (outOfDisk ? pal.cardinal : pal.teal) : (outOfDisk ? pal.cardinal : pal.amber);
          const rx = axR.toX(LK.clamp(rt.re, -maxRootR * 0.96, maxRootR * 0.96));
          const ry = axR.toY(LK.clamp(rt.im, -maxRootR * 0.96, maxRootR * 0.96));

          LK.drawDashed(ctx, cx, cy, rx, ry, LK.withAlpha(col, 0.45), [3, 3], 1.2);

          if (isPrin) {
            ctx.beginPath();
            ctx.arc(rx, ry, 6.5, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = pal.surface;
            ctx.lineWidth = 2;
            ctx.stroke();
          } else {
            const d = 6.8;
            ctx.beginPath();
            ctx.moveTo(rx, ry - d);
            ctx.lineTo(rx + d, ry);
            ctx.lineTo(rx, ry + d);
            ctx.lineTo(rx - d, ry);
            ctx.closePath();
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = pal.surface;
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        }

        if (parasiticUnstable) {
          LK.drawLabelPill(ctx, 'Root |ζ| = ' + LK.fmt(rootRes.maxAbs, 3) + ' > 1', sqBox.x + sqBox.w - 8, sqBox.y + 18, pal, {
            align: 'right',
            font: F.mono,
            color: pal.cardinal,
            border: pal.cardinal,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: sqBox
          });
        } else if (isZeroEq && state.method === 'leapfrog') {
          LK.drawLabelPill(ctx, 'ζ₂ = -1 (Simple, On Circle)', sqBox.x + 8, sqBox.y + 18, pal, {
            align: 'left',
            font: F.mono,
            color: pal.amber,
            border: pal.amber,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: sqBox
          });
        }
      });
    }

    function draw() {
      const isSingle = isLocusOnly || isRootsOnly;
      const fit = LK.fitCanvas(dom.canvas, 340, {
        breakpoint: isSingle ? 400 : 560,
        minH: isSingle ? 360 : 520
      });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, w, h);

      const cfg = LMM_CONFIG[state.method];
      const cached = getLmmData(state.method);
      const coeff = cached.coeff;
      const locus = cached.locus;

      const rootRes = TK.lmmRoots(coeff.alpha, coeff.beta, state.zRe, state.zIm);
      const roots = rootRes.roots;
      const isStable = rootRes.stable;
      const ez = TK.cExp([state.zRe, state.zIm]);

      let principalIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < roots.length; i++) {
        const d = Math.hypot(roots[i].re - ez[0], roots[i].im - ez[1]);
        if (d < bestDist) {
          bestDist = d;
          principalIdx = i;
        }
      }

      let parasiticUnstable = false;
      for (let i = 0; i < roots.length; i++) {
        if (i !== principalIdx && roots[i].abs > 1.0 + 1e-6) {
          parasiticUnstable = true;
        }
      }

      dom.readouts.method.val.textContent = cfg.label + ' (k=' + coeff.k + ')';
      dom.readouts.order.val.textContent = 'p = ' + coeff.order;
      dom.readouts.maxr.val.textContent = Number.isFinite(rootRes.maxAbs) ? LK.fmt(rootRes.maxAbs, 3) : 'Inf';
      setStatusChip(
        dom.readouts.cond,
        isStable ? (isRootsOnly ? 'YES (ZERO-STABLE)' : 'STABLE') : (parasiticUnstable ? 'NO (|ζ| > 1)' : 'UNSTABLE'),
        isStable ? 'safe' : 'danger'
      );

      if (isLocusOnly) {
        drawLocusPanel(ctx, { x: 0, y: 0, w: w, h: h }, pal, cfg, locus, isStable, true);
      } else if (isRootsOnly) {
        drawRootsPanel(ctx, { x: 0, y: 0, w: w, h: h }, pal, rootRes, principalIdx, parasiticUnstable, ez);
      } else {
        const layout = computeSideBySideBoxes(w, h, {
          breakpoint: 560,
          padL: 58,
          padR: 18,
          padT: 54,
          padB: 44,
          leftRatio: 0.52
        });
        drawLocusPanel(ctx, layout.leftPanel, pal, cfg, locus, isStable, false);
        drawRootsPanel(ctx, layout.rightPanel, pal, rootRes, principalIdx, parasiticUnstable, ez);
      }
    }

    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 8: bdf-stiff-lab
   *   view = 'regions' | 'wedge' | 'all'
   * ========================================================================= */

  EduDeck.registerLab('bdf-stiff-lab', function (mountEl, api) {
    const view = getLabView(api);
    const isRegionsOnly = view === 'regions';
    const isWedgeOnly = view === 'wedge';

    const readoutsSpec = isWedgeOnly
      ? [
          { id: 'order', label: 'Order k', value: '4' },
          { id: 'angle', label: 'Exact A(α)', value: '73.35°' },
          { id: 'astab', label: 'Ray Angle φ', value: '68°' },
          { id: 'zstab', label: 'Inside Wedge?', value: 'YES' }
        ]
      : [
          { id: 'order', label: 'Order k', value: '1..6' },
          { id: 'angle', label: 'A(α) Angle', value: '--' },
          { id: 'astab', label: 'A-Stable?', value: '--' },
          { id: 'zstab', label: 'Zero-Stable?', value: '--' }
        ];

    const slidersSpec = isRegionsOnly
      ? []
      : [
          {
            id: 'phi',
            label: isWedgeOnly ? 'Eigenvalue Ray φ' : 'Mode Angle φ (0°=C-H)',
            min: 0,
            max: 86,
            step: 2,
            value: isWedgeOnly ? 68 : 0,
            format: function (v) { return v === 0 ? '0° (Real)' : v + '°'; }
          },
          {
            id: 'dt',
            label: 'Step size Δt',
            min: 0.08,
            max: 0.30,
            step: 0.02,
            value: 0.18,
            format: function (v) { return LK.fmt(v, 2); }
          }
        ];

    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: readoutsSpec,
      sliders: slidersSpec
    });

    const state = {
      selected: isRegionsOnly ? 'all' : 'bdf4',
      phiDeg: isWedgeOnly ? 68 : 0,
      dt: 0.18
    };

    const BDF_LOCUS_CACHE = {};
    function getBdfLocus(k) {
      if (!BDF_LOCUS_CACHE[k]) {
        const c = k === 7 ? BDF7_COEFF : TK.lmmCoefficients('bdf', k);
        BDF_LOCUS_CACHE[k] = { coeff: c, locus: TK.lmmBoundaryLocus(c.alpha, c.beta, 420) };
      }
      return BDF_LOCUS_CACHE[k];
    }

    const bdf7RootZero = TK.lmmRoots(BDF7_COEFF.alpha, BDF7_COEFF.beta, 0, 0);

    const pillsSpec = isRegionsOnly
      ? [
          { id: 'all', label: 'BDF1-6 All' },
          { id: 'bdf1', label: 'BDF1' },
          { id: 'bdf2', label: 'BDF2' },
          { id: 'bdf3', label: 'BDF3' },
          { id: 'bdf4', label: 'BDF4' },
          { id: 'bdf5', label: 'BDF5' },
          { id: 'bdf6', label: 'BDF6' },
          { id: 'bdf7', label: 'BDF7 (Unst.)' }
        ]
      : (isWedgeOnly
        ? [
            { id: 'bdf1', label: 'BDF1' },
            { id: 'bdf2', label: 'BDF2' },
            { id: 'bdf3', label: 'BDF3' },
            { id: 'bdf4', label: 'BDF4' },
            { id: 'bdf5', label: 'BDF5' },
            { id: 'bdf6', label: 'BDF6' }
          ]
        : [
            { id: 'bdf1', label: 'BDF1' },
            { id: 'bdf2', label: 'BDF2' },
            { id: 'bdf3', label: 'BDF3' },
            { id: 'bdf4', label: 'BDF4' },
            { id: 'bdf5', label: 'BDF5' },
            { id: 'bdf6', label: 'BDF6' },
            { id: 'all', label: 'Compare All' }
          ]);

    LK.createPillGroup(dom.toolbar, pillsSpec, state.selected, function (id) {
      state.selected = id;
      draw();
    });

    if (dom.sliders.phi) {
      dom.sliders.phi.input.addEventListener('input', function () {
        state.phiDeg = parseFloat(dom.sliders.phi.input.value);
        dom.sliders.phi.valEl.textContent = state.phiDeg === 0 ? '0° (Real)' : state.phiDeg + '°';
        draw();
      });
    }

    if (dom.sliders.dt) {
      dom.sliders.dt.input.addEventListener('input', function () {
        state.dt = parseFloat(dom.sliders.dt.input.value);
        dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 2);
        draw();
      });
    }

    function bdfColor(k, pal) {
      if (k === 1) return pal.teal;
      if (k === 2) return pal.blue;
      if (k === 3) return LK.withAlpha(pal.teal, 0.85);
      if (k === 4) return pal.amber;
      if (k === 5) return pal.cardinal;
      return pal.text;
    }

    function drawBdfComplexPanel(ctx, panel, pal, isAll, isBdf7, activeK, wedgeDeg, isotropic, showRay) {
      const bBounds = isBdf7
        ? { xMin: -10.0, xMax: 48.0, yMin: -29.0, yMax: 29.0 }
        : ((isAll || activeK >= 5)
          ? { xMin: -8.0, xMax: 30.0, yMin: -19.0, yMax: 19.0 }
          : (activeK === 4
            ? { xMin: -5.5, xMax: 13.0, yMin: -9.5, yMax: 9.5 }
            : { xMin: -5.0, xMax: 8.5, yMin: -6.8, yMax: 6.8 }));

      const legLeft = isAll
        ? [
            { label: 'BDF1', color: pal.teal, lineWidth: 2.0 },
            { label: 'BDF2', color: pal.blue, lineWidth: 2.0 },
            { label: 'BDF4', color: pal.amber, lineWidth: 2.0 },
            { label: 'BDF6', color: pal.cardinal, lineWidth: 2.2 }
          ]
        : (isBdf7
          ? [{ label: 'BDF7 Locus (Unstable)', color: pal.cardinal, lineWidth: 2.3 }]
          : [
              { label: 'Stable Ext.', color: pal.teal, marker: 'swatch' },
              { label: 'A(α) Wedge', color: pal.amber, dash: [6, 4], lineWidth: 2.0 }
            ]);

      const rawBox = drawPanelHeaderAndLegend(ctx, panel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: isAll ? 'BDF1-6 Exterior Regions' : (isBdf7 ? 'BDF7 (Zero-Unstable)' : ('BDF' + activeK + ' & A(α) Wedge')),
        rightText: isAll ? 'Exterior = Stable' : (isBdf7 ? 'max|ζ(0)|>1' : ('α=' + LK.fmt(wedgeDeg, activeK <= 2 ? 0 : 2) + '°')),
        legend: legLeft,
        itemGap: 10
      }, pal);

      const box = isotropic ? fitAspectBox(rawBox, bBounds.xMax - bBounds.xMin, bBounds.yMax - bBounds.yMin) : rawBox;

      const axZ = LK.drawAxesGrid(ctx, box, [bBounds.xMin, bBounds.xMax], [bBounds.yMin, bBounds.yMax], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Re(z)   [y: Im(z)]'
      });

      clipPlot(ctx, box, function () {
        if (isBdf7) {
          /* BDF7 is zero-unstable: shade entire canvas subtly red and stroke locus */
          ctx.fillStyle = LK.withAlpha(pal.cardinal, pal.theme === 'dark' ? 0.12 : 0.09);
          ctx.fillRect(box.x, box.y, box.w, box.h);
          const loc7 = getBdfLocus(7).locus;
          ctx.beginPath();
          for (let i = 0; i < loc7.re.length; i++) {
            const px = axZ.toX(loc7.re[i]);
            const py = axZ.toY(loc7.im[i]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          LK.drawLabelPill(ctx, 'Unstable: max|ζ(0)| = ' + LK.fmt(bdf7RootZero.maxAbs, 3), box.x + box.w - 10, box.y + 20, pal, {
            align: 'right',
            font: F.mono,
            color: pal.cardinal,
            border: pal.cardinal,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: box
          });
        } else if (!isAll) {
          const ge = getCachedStabilityGrid('bdf' + activeK, bBounds, 112, 112);
          const bmp = getStabilityBitmap(ge, pal, pal.teal, {
            alphaStable: pal.theme === 'dark' ? 0.18 : 0.14,
            alphaCore: 0.04,
            unstableColor: pal.cardinal,
            alphaUnstable: pal.theme === 'dark' ? 0.15 : 0.12
          });
          ctx.drawImage(bmp, box.x, box.y, box.w, box.h);

          /* Exact convex A(alpha) wedge cone from origin into Re(z) <= 0 */
          const alphaRad = (wedgeDeg * Math.PI) / 180;
          const R_WEDGE = 200;
          const rx = -R_WEDGE * Math.cos(alphaRad);
          const ry = R_WEDGE * Math.sin(alphaRad);
          const x0 = axZ.toX(0);
          const y0 = axZ.toY(0);
          const xTop = axZ.toX(rx);
          const yTop = axZ.toY(ry);
          const xFar = axZ.toX(-R_WEDGE);
          const xBot = axZ.toX(rx);
          const yBot = axZ.toY(-ry);

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(xTop, yTop);
          ctx.lineTo(xFar, yTop);
          ctx.lineTo(xFar, yBot);
          ctx.lineTo(xBot, yBot);
          ctx.closePath();
          ctx.fillStyle = LK.withAlpha(pal.amber, pal.theme === 'dark' ? 0.14 : 0.12);
          ctx.fill();

          LK.drawDashed(ctx, x0, y0, xTop, yTop, pal.amber, [6, 4], 2.0);
          LK.drawDashed(ctx, x0, y0, xBot, yBot, pal.amber, [6, 4], 2.0);

          /* Subtle angle arc at origin indicating wedge half-angle alpha */
          const arcR = Math.min(34, Math.max(18, (x0 - box.x) * 0.45));
          ctx.strokeStyle = pal.amber;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(x0, y0, arcR, Math.PI - alphaRad, Math.PI + alphaRad);
          ctx.stroke();
          ctx.restore();

          /* Stroke closed boundary locus */
          const loc = getBdfLocus(activeK).locus;
          ctx.beginPath();
          for (let i = 0; i < loc.re.length; i++) {
            const px = axZ.toX(loc.re[i]);
            const py = axZ.toY(loc.im[i]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else {
          /* Compare All: shade Re(z) <= 0 lightly for BDF1-2 A-stability & overlay BDF1-6 loops */
          const xZero = axZ.toX(0);
          ctx.fillStyle = LK.withAlpha(pal.teal, pal.theme === 'dark' ? 0.10 : 0.08);
          ctx.fillRect(box.x, box.y, Math.max(0, xZero - box.x), box.h);

          const cols = [pal.teal, pal.blue, LK.withAlpha(pal.teal, 0.72), pal.amber, LK.withAlpha(pal.cardinal, 0.78), pal.cardinal];
          for (let k = 6; k >= 1; k--) {
            const loc = getBdfLocus(k).locus;
            ctx.beginPath();
            for (let i = 0; i < loc.re.length; i++) {
              const px = axZ.toX(loc.re[i]);
              const py = axZ.toY(loc.im[i]);
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fillStyle = LK.withAlpha(cols[k - 1], 0.08);
            ctx.fill();
            ctx.strokeStyle = cols[k - 1];
            ctx.lineWidth = k === 6 || k === 2 || k === 1 ? 2.3 : 1.7;
            ctx.stroke();
          }

          LK.drawLabelPill(ctx, 'BDF1–2: ℂ⁻ · k≤6 Zero-Stab.', box.x + box.w - 8, box.y + 18, pal, {
            align: 'right',
            font: F.mono,
            color: pal.teal,
            border: pal.border,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: box
          });
        }

        /* Active test mode eigenvalue ray & conjugate dots on left plane */
        if (showRay && !isBdf7) {
          const phiRad = (state.phiDeg * Math.PI) / 180;
          const rZ = 14.0 * state.dt;
          const zRe = -rZ * Math.cos(phiRad);
          const zIm = rZ * Math.sin(phiRad);
          const coeffAct = getBdfLocus(activeK).coeff;
          const isModeStable = isAll ? true : TK.lmmRoots(coeffAct.alpha, coeffAct.beta, zRe, zIm).stable;
          const dotCol = isModeStable ? pal.teal : pal.cardinal;
          const x0 = axZ.toX(0);
          const y0 = axZ.toY(0);

          LK.drawDashed(ctx, x0, y0, axZ.toX(zRe), axZ.toY(zIm), LK.withAlpha(dotCol, 0.75), [3, 3], 1.6);
          if (state.phiDeg > 0) {
            LK.drawDashed(ctx, x0, y0, axZ.toX(zRe), axZ.toY(-zIm), LK.withAlpha(dotCol, 0.75), [3, 3], 1.6);
          }

          ctx.fillStyle = dotCol;
          ctx.beginPath();
          ctx.arc(axZ.toX(zRe), axZ.toY(zIm), 5.5, 0, Math.PI * 2);
          if (state.phiDeg > 0) {
            ctx.arc(axZ.toX(zRe), axZ.toY(-zIm), 5.5, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      });
    }

    function draw() {
      const fit = LK.fitCanvas(dom.canvas, 340, {
        breakpoint: isRegionsOnly ? 400 : 560,
        minH: isRegionsOnly ? 360 : 520
      });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, w, h);

      const isAll = state.selected === 'all';
      const isBdf7 = state.selected === 'bdf7';
      const activeK = isAll ? 4 : (isBdf7 ? 7 : parseInt(state.selected.replace('bdf', ''), 10));
      const wedgeDeg = isBdf7 ? 0 : TK.bdfWedgeAngle(activeK);

      if (isWedgeOnly) {
        const insideWedge = state.phiDeg <= wedgeDeg + 1e-6;
        dom.readouts.order.val.textContent = 'BDF' + activeK;
        dom.readouts.angle.val.textContent = LK.fmt(wedgeDeg, activeK <= 2 ? 0 : 2) + '°';
        dom.readouts.astab.val.textContent = state.phiDeg + '°';
        setStatusChip(dom.readouts.zstab, insideWedge ? 'YES (φ ≤ α)' : 'NO (φ > α)', insideWedge ? 'safe' : 'danger');
      } else if (isAll) {
        dom.readouts.order.val.textContent = 'k = 1..6';
        dom.readouts.angle.val.textContent = '90° → 17.8°';
        setStatusChip(dom.readouts.astab, 'k ≤ 2 Only', 'warn');
        setStatusChip(dom.readouts.zstab, 'k ≤ 6 (BDF7 No)', 'safe');
      } else if (isBdf7) {
        dom.readouts.order.val.textContent = 'k = 7';
        dom.readouts.angle.val.textContent = 'None';
        setStatusChip(dom.readouts.astab, 'NO', 'danger');
        setStatusChip(dom.readouts.zstab, 'NO (|ζ|=' + LK.fmt(bdf7RootZero.maxAbs, 3) + ')', 'danger');
      } else {
        dom.readouts.order.val.textContent = 'k = ' + activeK;
        dom.readouts.angle.val.textContent = LK.fmt(wedgeDeg, activeK <= 2 ? 0 : 2) + '°';
        setStatusChip(dom.readouts.astab, activeK <= 2 ? 'YES' : 'NO (A(α))', activeK <= 2 ? 'safe' : 'warn');
        setStatusChip(dom.readouts.zstab, 'YES (k ≤ 6)', 'safe');
      }

      if (isRegionsOnly) {
        drawBdfComplexPanel(ctx, { x: 0, y: 0, w: w, h: h }, pal, isAll, isBdf7, activeK, wedgeDeg, true, false);
        return;
      }

      const layout = computeSideBySideBoxes(w, h, {
        breakpoint: 560,
        padL: 58,
        padR: 18,
        padT: 54,
        padB: 44,
        leftRatio: 0.52
      });

      drawBdfComplexPanel(ctx, layout.leftPanel, pal, isAll, false, activeK, wedgeDeg, false, true);

      /* RIGHT PANEL: Real Stiff Response via TimeIntKernels.integrateODE */
      const isCH = state.phiDeg === 0;
      const tEnd = isCH ? 2.6 : 3.2;
      const runMethods = isAll ? ['bdf1', 'bdf2', 'bdf4', 'bdf6'] : ['bdf' + activeK];

      let prob, exactScalar;
      if (isCH) {
        prob = TK.problems.curtissHirschfelder(35.0);
        exactScalar = function (t) { return prob.exact(t); };
      } else {
        const phiRad = (state.phiDeg * Math.PI) / 180;
        const lr = -14.0 * Math.cos(phiRad);
        const li = 14.0 * Math.sin(phiRad);
        prob = TK.problems.dahlquist(lr, li);
        exactScalar = function (t) { return prob.exact(t)[0]; };
      }

      const runs = runMethods.map(function (mid) {
        const kNum = parseInt(mid.replace('bdf', ''), 10);
        const sol = TK.integrateODE(mid, prob.f, prob.y0, 0.0, tEnd, state.dt, { jac: prob.jac, maxAbsLimit: 1e4 });
        const vals = sol.y.map(function (yi) { return Array.isArray(yi) ? yi[0] : yi; });
        return { id: mid, k: kNum, t: sol.t, v: vals, diverged: sol.diverged, col: bdfColor(kNum, pal) };
      });

      const yMinR = isCH ? -1.25 : -1.55;
      const yMaxR = isCH ? 2.25 : 1.55;
      const anyDiv = runs.some(function (r) {
        if (r.diverged) return true;
        for (let i = 0; i < r.v.length; i++) {
          if (Math.abs(r.v[i]) > 2.8) return true;
        }
        return false;
      });

      const legRight = [{ label: 'Exact', color: pal.text, dash: [6, 3], lineWidth: 1.8 }];
      runs.forEach(function (r) {
        legRight.push({ label: 'BDF' + r.k, color: r.col, lineWidth: 2.3 });
      });

      const rightBox = drawPanelHeaderAndLegend(ctx, layout.rightPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: isCH ? 'Curtiss-Hirschfelder' : ('Damped Osc. φ=' + state.phiDeg + '°'),
        rightText: 'Δt=' + LK.fmt(state.dt, 2),
        legend: legRight,
        itemGap: 10
      }, pal);

      const axR = LK.drawAxesGrid(ctx, rightBox, [0, tEnd], [yMinR, yMaxR], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Time t   [y: y(t)]'
      });

      clipPlot(ctx, rightBox, function () {
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) {
          const t = (tEnd * i) / 200;
          const px = axR.toX(t);
          const py = axR.toY(exactScalar(t));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 1.9;
        ctx.setLineDash([6, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        runs.forEach(function (r) {
          ctx.beginPath();
          for (let i = 0; i < r.t.length; i++) {
            const px = axR.toX(r.t[i]);
            const py = axR.toY(LK.clamp(r.v[i], yMinR * 2.2, yMaxR * 2.2));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = r.col;
          ctx.lineWidth = isAll ? 2.1 : 2.5;
          ctx.stroke();

          if (!isAll) {
            for (let i = 0; i < r.t.length; i++) {
              if (r.v[i] < yMinR * 1.1 || r.v[i] > yMaxR * 1.1) continue;
              ctx.beginPath();
              ctx.arc(axR.toX(r.t[i]), axR.toY(r.v[i]), 3.5, 0, Math.PI * 2);
              ctx.fillStyle = r.col;
              ctx.fill();
            }
          }
        });

        if (anyDiv) {
          LK.drawLabelPill(ctx, 'Outside A(α) Wedge!', rightBox.x + rightBox.w - 8, rightBox.y + 18, pal, {
            align: 'right',
            font: F.mono,
            color: pal.cardinal,
            border: pal.cardinal,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: rightBox
          });
        }
      });
    }

    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });

  /* =========================================================================
   * LAB 9: stiffness-lab
   *   view = 'explicit-blowup' | 'a-vs-l' | 'all'
   * ========================================================================= */

  EduDeck.registerLab('stiffness-lab', function (mountEl, api) {
    const view = getLabView(api);
    const isBlowup = view === 'explicit-blowup';
    const isAvsL = view === 'a-vs-l';

    /* ---------------------------------------------------------------------
     * VIEW 1: 'explicit-blowup' : Two-timescale stiffDecay2D(kappa) blow-up
     * --------------------------------------------------------------------- */
    if (isBlowup) {
      const dom = LK.createLabDom(mountEl, {
        hasToolbar: false,
        readouts: [
          { id: 'kap', label: 'Stiffness κ', value: '60' },
          { id: 'zfast', label: '|λ_{fast}|Δt', value: '--' },
          { id: 'dtlim', label: 'RK4 Max Δt', value: '--' },
          { id: 'rk4s', label: 'RK4 Status', value: '--' }
        ],
        sliders: [
          {
            id: 'kappa',
            label: 'Stiffness ratio κ = |λ_{fast}/λ_{slow}|',
            min: 10,
            max: 250,
            step: 10,
            value: 60,
            format: function (v) { return String(Math.round(v)); }
          },
          {
            id: 'dt',
            label: 'Step size Δt',
            min: 0.01,
            max: 0.25,
            step: 0.01,
            value: 0.06,
            format: function (v) { return LK.fmt(v, 2); }
          }
        ]
      });

      const state = {
        kappa: 60,
        dt: 0.06
      };

      dom.sliders.kappa.input.addEventListener('input', function () {
        state.kappa = parseFloat(dom.sliders.kappa.input.value);
        dom.sliders.kappa.valEl.textContent = String(Math.round(state.kappa));
        draw();
      });

      dom.sliders.dt.input.addEventListener('input', function () {
        state.dt = parseFloat(dom.sliders.dt.input.value);
        dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 2);
        draw();
      });

      function draw() {
        const fit = LK.fitCanvas(dom.canvas, 330, { breakpoint: 580, minH: 500 });
        if (!fit) return;
        const ctx = fit.ctx;
        const w = fit.w;
        const h = fit.h;
        const pal = api.getPalette();

        ctx.fillStyle = pal.surface;
        ctx.fillRect(0, 0, w, h);

        const layout = computeSideBySideBoxes(w, h, {
          breakpoint: 580,
          padL: 58,
          padR: 18,
          padT: 54,
          padB: 44,
          leftRatio: 0.60
        });

        const kap = state.kappa;
        const dt = state.dt;
        const dtMaxRK4 = 2.7853 / kap;
        const zFast = kap * dt;
        const prob = TK.problems.stiffDecay2D(kap);
        const tEnd = 2.2;
        const solveOpts = { jac: prob.jac, maxAbsLimit: 1e3 };

        const solRK4 = TK.integrateODE('rk4', prob.f, prob.y0, 0.0, tEnd, dt, solveOpts);
        const solBE = TK.integrateODE('be', prob.f, prob.y0, 0.0, tEnd, dt, solveOpts);
        const rk4Blow = solRK4.diverged || solRK4.maxAbs > 5.0 || zFast > 2.7853;

        dom.readouts.kap.val.textContent = String(Math.round(kap));
        dom.readouts.zfast.val.textContent = LK.fmt(zFast, 2);
        dom.readouts.dtlim.val.textContent = LK.fmt(dtMaxRK4, 4);
        setStatusChip(dom.readouts.rk4s, rk4Blow ? 'BLOW-UP' : 'STABLE', rk4Blow ? 'danger' : 'safe');

        /* LEFT: Two-timescale decay y_1(t) = e^{-t} + e^{-kappa*t} */
        const leftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
          padL: 58,
          padR: 18,
          padB: 44,
          title: 'Two-Timescale Stiff (κ=' + Math.round(kap) + ')',
          rightText: 'Δt=' + LK.fmt(dt, 2),
          legend: [
            { label: 'Exact', color: pal.text, dash: [5, 3], lineWidth: 1.9 },
            { label: 'Slow e⁻ᵗ', color: pal.blue, dash: [3, 3], lineWidth: 1.6 },
            { label: 'RK4', color: pal.cardinal, lineWidth: 2.2 },
            { label: 'BE', color: pal.teal, lineWidth: 2.3 }
          ],
          itemGap: 10
        }, pal);

        const yMinL = -0.6;
        const yMaxL = 2.35;
        const axL = LK.drawAxesGrid(ctx, leftBox, [0, tEnd], [yMinL, yMaxL], pal, {
          xTicks: 5,
          yTicks: 5,
          xLabel: 'Time t   [y: y₁(t)]'
        });

        clipPlot(ctx, leftBox, function () {
          /* Fast initial boundary layer [0, 4/kappa] */
          const tLayer = Math.min(tEnd, 4.0 / kap);
          ctx.fillStyle = LK.withAlpha(pal.amber, pal.theme === 'dark' ? 0.14 : 0.12);
          ctx.fillRect(leftBox.x, leftBox.y, Math.max(4, axL.toX(tLayer) - leftBox.x), leftBox.h);

          /* Slow manifold e^{-t} */
          ctx.beginPath();
          for (let i = 0; i <= 160; i++) {
            const t = (tEnd * i) / 160;
            const px = axL.toX(t);
            const py = axL.toY(Math.exp(-t));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = LK.withAlpha(pal.blue, 0.72);
          ctx.lineWidth = 1.6;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);

          /* Exact solution e^{-t} + e^{-kappa*t} */
          ctx.beginPath();
          for (let i = 0; i <= 260; i++) {
            const t = (tEnd * i) / 260;
            const px = axL.toX(t);
            const py = axL.toY(prob.exact(t)[0]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = pal.text;
          ctx.lineWidth = 2.0;
          ctx.setLineDash([5, 3]);
          ctx.stroke();
          ctx.setLineDash([]);

          /* Implicit BE */
          ctx.beginPath();
          for (let i = 0; i < solBE.t.length; i++) {
            const px = axL.toX(solBE.t[i]);
            const py = axL.toY(LK.clamp(solBE.y[i][0], yMinL * 2, yMaxL * 2));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = pal.teal;
          ctx.lineWidth = 2.3;
          ctx.stroke();

          /* Explicit RK4 */
          ctx.beginPath();
          for (let i = 0; i < solRK4.t.length; i++) {
            const v = solRK4.y[i][0];
            const vc = Number.isFinite(v) ? LK.clamp(v, yMinL * 4, yMaxL * 4) : (v > 0 ? yMaxL * 4 : yMinL * 4);
            const px = axL.toX(solRK4.t[i]);
            const py = axL.toY(vc);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 2.2;
          ctx.stroke();

          if (rk4Blow) {
            LK.drawLabelPill(ctx, 'RK4 Blow-Up (κΔt > 2.79)', leftBox.x + leftBox.w - 8, leftBox.y + 18, pal, {
              align: 'right',
              font: F.mono,
              color: pal.cardinal,
              border: pal.cardinal,
              bg: LK.withAlpha(pal.surface, 0.94),
              clampTo: leftBox
            });
          } else {
            LK.drawLabelPill(ctx, 'Fast layer: t < ' + LK.fmt(tLayer, 2), leftBox.x + leftBox.w - 8, leftBox.y + 18, pal, {
              align: 'right',
              font: F.mono,
              color: pal.teal,
              border: pal.teal,
              bg: LK.withAlpha(pal.surface, 0.94),
              clampTo: leftBox
            });
          }
        });

        /* RIGHT: Explicit RK4 stability ceiling dt_max = 2.785 / kappa vs kappa */
        const rightBox = drawPanelHeaderAndLegend(ctx, layout.rightPanel, {
          padL: 58,
          padR: 18,
          padB: 44,
          title: 'RK4 Cap: Δt ≤ 2.785/κ',
          rightText: 'Explicit Limit',
          legend: [
            { label: 'Stable', color: pal.teal, marker: 'swatch' },
            { label: 'Blow-up', color: pal.cardinal, marker: 'swatch' }
          ],
          itemGap: 10
        }, pal);

        const axR = LK.drawAxesGrid(ctx, rightBox, [10, 250], [0, 0.28], pal, {
          xTicks: [10, 90, 170, 250],
          yTicks: [0, 0.07, 0.14, 0.21, 0.28],
          xLabel: 'Stiffness Ratio κ',
          yFormat: function (v) { return LK.fmt(v, 2); }
        });

        clipPlot(ctx, rightBox, function () {
          /* Shaded unstable zone above curve & stable zone below curve */
          ctx.beginPath();
          ctx.moveTo(axR.toX(10), rightBox.y);
          for (let i = 0; i <= 120; i++) {
            const kv = 10 + (240 * i) / 120;
            ctx.lineTo(axR.toX(kv), axR.toY(Math.min(0.28, 2.7853 / kv)));
          }
          ctx.lineTo(axR.toX(250), rightBox.y);
          ctx.closePath();
          ctx.fillStyle = LK.withAlpha(pal.cardinal, pal.theme === 'dark' ? 0.14 : 0.11);
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(axR.toX(10), rightBox.y + rightBox.h);
          for (let i = 0; i <= 120; i++) {
            const kv = 10 + (240 * i) / 120;
            ctx.lineTo(axR.toX(kv), axR.toY(Math.min(0.28, 2.7853 / kv)));
          }
          ctx.lineTo(axR.toX(250), rightBox.y + rightBox.h);
          ctx.closePath();
          ctx.fillStyle = LK.withAlpha(pal.teal, pal.theme === 'dark' ? 0.14 : 0.11);
          ctx.fill();

          /* Ceiling curve */
          ctx.beginPath();
          for (let i = 0; i <= 120; i++) {
            const kv = 10 + (240 * i) / 120;
            const px = axR.toX(kv);
            const py = axR.toY(Math.min(0.28, 2.7853 / kv));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = pal.amber;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          /* Operating point (kappa, dt) */
          const opCol = rk4Blow ? pal.cardinal : pal.teal;
          const pxOp = axR.toX(kap);
          const pyOp = axR.toY(LK.clamp(dt, 0, 0.275));
          LK.drawDashed(ctx, pxOp, rightBox.y, pxOp, rightBox.y + rightBox.h, LK.withAlpha(opCol, 0.45), [4, 4], 1.2);
          LK.drawDashed(ctx, rightBox.x, pyOp, rightBox.x + rightBox.w, pyOp, LK.withAlpha(opCol, 0.45), [4, 4], 1.2);
          ctx.beginPath();
          ctx.arc(pxOp, pyOp, 6.2, 0, Math.PI * 2);
          ctx.fillStyle = opCol;
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 2;
          ctx.stroke();
        });
      }

      draw();
      return {
        onThemeChange: function () { draw(); },
        onResize: function () { draw(); },
        onSlideEnter: function () { draw(); },
        onSlideLeave: function () {}
      };
    }

    /* ---------------------------------------------------------------------
     * VIEW 2 & 3: 'a-vs-l' (CN vs BE/BDF2/Radau) and 'all' (includes RK4)
     * --------------------------------------------------------------------- */
    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: isAvsL
        ? [
            { id: 'z', label: 'z = -λΔt', value: '--' },
            { id: 'rcn', label: 'R_{CN}(z)', value: '--' },
            { id: 'rbe', label: 'R_{BE}(z)', value: '--' },
            { id: 'rrad', label: 'R_{Radau}(z)', value: '--' },
            { id: 'rk4s', label: 'CN Mode', value: '--' }
          ]
        : [
            { id: 'z', label: 'z = -λΔt', value: '--' },
            { id: 'rcn', label: '|R_{CN}(z)|', value: '--' },
            { id: 'rbe', label: '|R_{BE}(z)|', value: '--' },
            { id: 'rrad', label: '|R_{Radau}(z)|', value: '--' },
            { id: 'rk4s', label: 'RK4 Status', value: '--' }
          ],
      sliders: [
        {
          id: 'lam',
          label: 'Stiffness λ',
          min: 5,
          max: 200,
          step: 5,
          value: isAvsL ? 60 : 50,
          format: function (v) { return String(Math.round(v)); }
        },
        {
          id: 'dt',
          label: 'Step size Δt',
          min: 0.05,
          max: 0.50,
          step: 0.025,
          value: isAvsL ? 0.20 : 0.15,
          format: function (v) { return LK.fmt(v, 3); }
        }
      ]
    });

    const state = {
      problem: 'ch',
      lam: isAvsL ? 60 : 50,
      dt: isAvsL ? 0.20 : 0.15
    };

    const VDP_REF_CACHE = {};
    function getVdpRef(mu) {
      const key = mu.toFixed(2);
      if (!VDP_REF_CACHE[key]) {
        const p = TK.problems.vanDerPol(mu);
        VDP_REF_CACHE[key] = TK.integrateODE('radau2', p.f, p.y0, 0.0, 12.0, 0.02, { jac: p.jac });
      }
      return VDP_REF_CACHE[key];
    }

    function mappedMu() {
      return 1.0 + ((state.lam - 5) / 195) * 14.0;
    }

    function updateStiffSliderText() {
      if (state.problem === 'ch') {
        dom.sliders.lam.labelEl.innerHTML = LK.formatMathHtml('Stiffness λ');
        dom.sliders.lam.valEl.textContent = String(Math.round(state.lam));
      } else {
        dom.sliders.lam.labelEl.innerHTML = LK.formatMathHtml('Van der Pol μ');
        dom.sliders.lam.valEl.textContent = LK.fmt(mappedMu(), 1);
      }
    }

    LK.createPillGroup(dom.toolbar, [
      { id: 'ch', label: 'Curtiss-Hirschfelder' },
      { id: 'vdp', label: 'Van der Pol μ' }
    ], state.problem, function (id) {
      state.problem = id;
      updateStiffSliderText();
      draw();
    });

    dom.sliders.lam.input.addEventListener('input', function () {
      state.lam = parseFloat(dom.sliders.lam.input.value);
      updateStiffSliderText();
      draw();
    });

    dom.sliders.dt.input.addEventListener('input', function () {
      state.dt = parseFloat(dom.sliders.dt.input.value);
      dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 3);
      draw();
    });

    /* Precompute real |R(z)| along negative real axis z in [-50, 0] */
    const Z_AXIS_PTS = 200;
    const bdf2Coeff = TK.lmmCoefficients('bdf', 2);
    const axisZ = new Float64Array(Z_AXIS_PTS + 1);
    const axisRK4 = new Float64Array(Z_AXIS_PTS + 1);
    const axisCN = new Float64Array(Z_AXIS_PTS + 1);
    const axisBE = new Float64Array(Z_AXIS_PTS + 1);
    const axisRad = new Float64Array(Z_AXIS_PTS + 1);
    const axisBDF2 = new Float64Array(Z_AXIS_PTS + 1);

    for (let i = 0; i <= Z_AXIS_PTS; i++) {
      const z = -50.0 + (50.0 * i) / Z_AXIS_PTS;
      axisZ[i] = z;
      axisRK4[i] = TK.stabilityFunction('rk4', z, 0).abs;
      axisCN[i] = TK.stabilityFunction('cn', z, 0).abs;
      axisBE[i] = TK.stabilityFunction('be', z, 0).abs;
      axisRad[i] = TK.stabilityFunction('radau2', z, 0).abs;
      axisBDF2[i] = TK.lmmRoots(bdf2Coeff.alpha, bdf2Coeff.beta, z, 0).maxAbs;
    }

    function draw() {
      const fit = LK.fitCanvas(dom.canvas, 320, { breakpoint: 580, minH: 520 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, w, h);

      const layout = computeSideBySideBoxes(w, h, {
        breakpoint: 580,
        padL: 58,
        padR: 20,
        padT: 54,
        padB: 44,
        leftRatio: 0.57
      });

      const isCH = state.problem === 'ch';
      const mu = mappedMu();
      const effLam = isCH ? state.lam : (mu * 3.0);
      const zOp = -effLam * state.dt;

      const rCNobj = TK.stabilityFunction('cn', zOp, 0);
      const rBEobj = TK.stabilityFunction('be', zOp, 0);
      const rRadObj = TK.stabilityFunction('radau2', zOp, 0);
      const rCN = rCNobj.abs;
      const rBE = rBEobj.abs;
      const rRad = rRadObj.abs;

      const tEnd = isCH ? 2.5 : 12.0;
      const prob = isCH ? TK.problems.curtissHirschfelder(state.lam) : TK.problems.vanDerPol(mu);
      const solveOpts = { jac: prob.jac, maxAbsLimit: 1e3 };

      const solRK4 = isAvsL ? null : TK.integrateODE('rk4', prob.f, prob.y0, 0.0, tEnd, state.dt, solveOpts);
      const solCN = TK.integrateODE('cn', prob.f, prob.y0, 0.0, tEnd, state.dt, solveOpts);
      const solBE = TK.integrateODE('be', prob.f, prob.y0, 0.0, tEnd, state.dt, solveOpts);
      const solRad = TK.integrateODE('radau2', prob.f, prob.y0, 0.0, tEnd, state.dt, solveOpts);
      const solBDF2 = TK.integrateODE('bdf2', prob.f, prob.y0, 0.0, tEnd, state.dt, solveOpts);

      const rk4Blow = solRK4 ? (solRK4.diverged || solRK4.maxAbs > 8.0) : false;

      dom.readouts.z.key.innerHTML = LK.formatMathHtml(isCH ? 'z = -λΔt' : 'z_{eff}');
      dom.readouts.z.val.textContent = LK.fmt(zOp, 1);
      if (isAvsL) {
        setStatusChip(dom.readouts.rcn, LK.fmt(rCNobj.re, 3), rCNobj.re < -0.5 ? 'warn' : 'info');
        setStatusChip(dom.readouts.rbe, LK.fmt(rBEobj.re, 3), 'safe');
        setStatusChip(dom.readouts.rrad, LK.fmt(rRadObj.re, 3), 'safe');
        setStatusChip(dom.readouts.rk4s, rCNobj.re < -0.5 ? '(-1)ⁿ Ringing' : 'Damped', rCNobj.re < -0.5 ? 'warn' : 'safe');
      } else {
        setStatusChip(dom.readouts.rcn, LK.fmt(rCN, 3), rCN > 0.7 ? 'warn' : 'info');
        setStatusChip(dom.readouts.rbe, LK.fmt(rBE, 3), 'safe');
        setStatusChip(dom.readouts.rrad, LK.fmt(rRad, 3), 'safe');
        setStatusChip(dom.readouts.rk4s, rk4Blow ? 'BLOW-UP' : 'STABLE', rk4Blow ? 'danger' : 'safe');
      }

      /* LEFT PANEL: Multi-Method Stiff Trajectories */
      const leftLeg = [{ label: 'Exact', color: pal.text, dash: [5, 3], lineWidth: 1.8 }];
      if (!isAvsL) leftLeg.push({ label: 'RK4', color: pal.cardinal, lineWidth: 2.0 });
      leftLeg.push(
        { label: 'CN (A)', color: pal.amber, lineWidth: 2.3 },
        { label: 'BE (L)', color: pal.blue, lineWidth: 2.0 },
        { label: 'Radau (L)', color: pal.teal, lineWidth: 2.3 },
        { label: 'BDF2', color: pal.teal, dash: [4, 3], lineWidth: 1.8 }
      );

      const leftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: isCH ? ('Curtiss-Hirschfelder (λ=' + Math.round(state.lam) + ')') : ('Van der Pol (μ=' + LK.fmt(mu, 1) + ')'),
        rightText: 'Δt=' + LK.fmt(state.dt, 3),
        legend: leftLeg,
        itemGap: 10
      }, pal);

      const yMinL = isCH ? -1.45 : -2.65;
      const yMaxL = isCH ? 2.45 : 2.65;
      const axL = LK.drawAxesGrid(ctx, leftBox, [0, tEnd], [yMinL, yMaxL], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Time t   [y: ' + (isCH ? 'y(t)]' : 'y₁(t)]')
      });

      function extractSeries(sol) {
        return sol.y.map(function (yi) { return Array.isArray(yi) ? yi[0] : yi; });
      }

      clipPlot(ctx, leftBox, function () {
        ctx.beginPath();
        if (isCH) {
          for (let i = 0; i <= 240; i++) {
            const t = (tEnd * i) / 240;
            const px = axL.toX(t);
            const py = axL.toY(prob.exact(t));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
        } else {
          const ref = getVdpRef(mu);
          for (let i = 0; i < ref.t.length; i++) {
            const px = axL.toX(ref.t[i]);
            const py = axL.toY(ref.y[i][0]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
        }
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 1.9;
        ctx.setLineDash([5, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        function plotMethod(sol, color, lw, drawDots, dash) {
          const ys = extractSeries(sol);
          ctx.save();
          if (dash) ctx.setLineDash(dash);
          ctx.beginPath();
          for (let i = 0; i < sol.t.length; i++) {
            const val = Number.isFinite(ys[i]) ? LK.clamp(ys[i], yMinL * 3, yMaxL * 3) : (ys[i] > 0 ? yMaxL * 3 : yMinL * 3);
            const px = axL.toX(sol.t[i]);
            const py = axL.toY(val);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          ctx.stroke();
          ctx.restore();

          if (drawDots && sol.t.length <= 60) {
            ctx.fillStyle = color;
            for (let i = 0; i < sol.t.length; i++) {
              if (!Number.isFinite(ys[i]) || ys[i] < yMinL * 1.05 || ys[i] > yMaxL * 1.05) continue;
              ctx.beginPath();
              ctx.arc(axL.toX(sol.t[i]), axL.toY(ys[i]), 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        if (solRK4) plotMethod(solRK4, pal.cardinal, 2.0, false);
        plotMethod(solCN, pal.amber, 2.3, isCH);
        plotMethod(solBE, pal.blue, 2.0, false);
        plotMethod(solBDF2, LK.withAlpha(pal.teal, 0.78), 1.8, false, [4, 3]);
        plotMethod(solRad, pal.teal, 2.4, false);

        if (rk4Blow) {
          LK.drawLabelPill(ctx, 'RK4 Diverged', leftBox.x + leftBox.w - 8, leftBox.y + 18, pal, {
            align: 'right',
            font: F.mono,
            color: pal.cardinal,
            border: pal.cardinal,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: leftBox
          });
        } else if (isAvsL && isCH && rCNobj.re < -0.55) {
          LK.drawLabelPill(ctx, 'CN (-1)ⁿ Ringing', leftBox.x + leftBox.w - 8, leftBox.y + 18, pal, {
            align: 'right',
            font: F.mono,
            color: pal.amber,
            border: pal.amber,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: leftBox
          });
        }
      });

      /* RIGHT PANEL: |R(z)| along negative real axis z in [-50, 0] */
      const rightBox = drawPanelHeaderAndLegend(ctx, layout.rightPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: '|R(z)| on (-∞, 0]',
        rightText: 'R(-∞)=0 vs 1',
        legend: [
          { label: 'CN→1', color: pal.amber, lineWidth: 2.2 },
          { label: 'BE→0', color: pal.blue, lineWidth: 2.0 },
          { label: 'Radau→0', color: pal.teal, lineWidth: 2.3 },
          { label: 'BDF2', color: pal.teal, dash: [4, 3], lineWidth: 1.7 }
        ],
        itemGap: 10
      }, pal);

      const axR = LK.drawAxesGrid(ctx, rightBox, [-50, 0], [0, 1.35], pal, {
        xTicks: [-50, -30, -15, 0],
        yTicks: [0, 0.5, 1.0],
        xLabel: 'Real z = λΔt   [y: |R(z)|]'
      });

      clipPlot(ctx, rightBox, function () {
        const yOne = axR.toY(1.0);
        LK.drawDashed(ctx, rightBox.x, yOne, rightBox.x + rightBox.w, yOne,
          LK.withAlpha(pal.textMuted, 0.65), [5, 4], 1.3);

        function drawAxisCurve(arr, color, lw, dash) {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = lw;
          if (dash) ctx.setLineDash(dash);
          ctx.beginPath();
          let started = false;
          for (let i = 0; i <= Z_AXIS_PTS; i++) {
            const v = arr[i];
            if (!Number.isFinite(v) || v > 4.0) {
              started = false;
              continue;
            }
            const px = axR.toX(axisZ[i]);
            const py = axR.toY(v);
            if (!started) { ctx.moveTo(px, py); started = true; }
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        }

        if (!isAvsL) drawAxisCurve(axisRK4, pal.cardinal, 1.9);
        drawAxisCurve(axisCN, pal.amber, 2.3);
        drawAxisCurve(axisBE, pal.blue, 2.1);
        drawAxisCurve(axisBDF2, LK.withAlpha(pal.teal, 0.72), 1.8, [4, 3]);
        drawAxisCurve(axisRad, pal.teal, 2.4);

        const zClamped = LK.clamp(zOp, -50, 0);
        const xz = axR.toX(zClamped);
        LK.drawDashed(ctx, xz, rightBox.y, xz, rightBox.y + rightBox.h,
          LK.withAlpha(pal.text, 0.45), [4, 4], 1.3);

        const markers = [
          { val: rCN, col: pal.amber },
          { val: rBE, col: pal.blue },
          { val: rRad, col: pal.teal }
        ];
        markers.forEach(function (m) {
          if (!Number.isFinite(m.val) || m.val > 1.35) return;
          ctx.beginPath();
          ctx.arc(xz, axR.toY(m.val), 4.5, 0, Math.PI * 2);
          ctx.fillStyle = m.col;
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        });
      });
    }

    updateStiffSliderText();
    draw();

    return {
      onThemeChange: function () { draw(); },
      onResize: function () { draw(); },
      onSlideEnter: function () { draw(); },
      onSlideLeave: function () {}
    };
  });
})();
