/* ==========================================================================
 * Time-Integration Methods & Stability: Stability & ODE Labs (Labs 01-09)
 *
 * Registered Labs:
 *   1. hero-stability-phase   (Slide 01 · Full-bleed Hero)
 *   2. ivp-discretization-lab (Slide 03 · Bento: LTE vs GTE)
 *   3. dahlquist-stability-lab(Slide 04 · Split: Interactive Complex z-Plane)
 *   4. euler-theta-lab        (Slide 05 · Split: Theta-Method Morph & Ringing)
 *   5. rk-family-lab          (Slide 06 · Split: RK Stage Geometry & Order)
 *   6. adaptive-rk-lab        (Slide 07 · Split: DOPRI5(4) FSAL & PI Control)
 *   7. lmm-rootlocus-lab      (Slide 08 · Split: LMM Locus & Root Circle)
 *   8. bdf-stiff-lab          (Slide 09 · Split: BDF1-6 Wedges & Stiff ODE)
 *   9. stiffness-lab          (Slide 10 · Compare: A-Stable vs L-Stable)
 *
 * All numerical data comes directly from window.TimeIntKernels (double precision).
 * Strict >= 15px canvas font floor via EduDeck.LabKit.FONTS everywhere.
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
  const MAX_CACHE_ENTRIES = 64;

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
    const alphaStable = typeof o.alphaStable === 'number' ? o.alphaStable : (pal.theme === 'dark' ? 0.24 : 0.19);
    const alphaCore = typeof o.alphaCore === 'number' ? o.alphaCore : (pal.theme === 'dark' ? 0.14 : 0.11);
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
    const gap = o.gap || 26;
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

    const vGap = 20;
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
      ctx.fillStyle = LK.withAlpha(pal.teal, isDark ? 0.045 : 0.045);
      ctx.fillRect(0, 0, LK.clamp(xZero, 0, w), h);

      /* 3. Complex grid hairlines across full viewport */
      const reMinVis = Math.floor(geom.fromX(0));
      const reMaxVis = Math.ceil(geom.fromX(w));
      const imMinVis = Math.floor(geom.fromY(h));
      const imMaxVis = Math.ceil(geom.fromY(0));

      ctx.save();
      ctx.strokeStyle = LK.withAlpha(pal.text, isDark ? 0.055 : 0.065);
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
      ctx.strokeStyle = LK.withAlpha(pal.axis, isDark ? 0.62 : 0.55);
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
      LK.drawDashed(ctx, xZeroR, 28, xZeroR, h - 28, LK.withAlpha(pal.teal, isDark ? 0.42 : 0.36), [6, 6], 1.6);
      ctx.restore();

      /* 4. Cached real nested stability regions: RK4 -> RK3 -> RK2 -> FE */
      const layers = [
        { id: 'rk4', color: pal.teal, alpha: isDark ? 0.16 : 0.14, lw: 2.3, label: 'RK4', lx: -2.05, ly: 2.88 },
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
        strokeContour(ctx, contour, toX, toY, LK.withAlpha(ly.color, isDark ? 0.90 : 0.86), ly.lw);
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
          ctx.fillStyle = LK.withAlpha(ly.color, isDark ? 0.94 : 0.92);
          ctx.fillText(ly.label, tx, ty);
        }
      }
      if (xZero < w - 90) {
        ctx.textAlign = 'left';
        ctx.fillStyle = LK.withAlpha(pal.teal, 0.85);
        ctx.fillText('CN / BE', xZero + 10, Math.max(40, toY(3.05)));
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
      const spiralOriginX = px;
      const spiralOriginY = py;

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
        const sx = spiralOriginX + rx * ribbonRadius;
        const sy = spiralOriginY - ry * ribbonRadius;
        if (!prevDrawn) {
          ctx.moveTo(sx, sy);
          prevDrawn = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.strokeStyle = LK.withAlpha(probeCol, isDark ? 0.55 : 0.48);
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
        const psx = spiralOriginX + prx * ribbonRadius;
        const psy = spiralOriginY - pry * ribbonRadius;
        ctx.beginPath();
        ctx.arc(psx, psy, 4.5, 0, Math.PI * 2);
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
        const rw = Math.min(310, Math.max(210, Math.floor(w * 0.25)));
        const rh = 112;
        const rx = w - rw - 28;
        const ry = h - rh - 24;

        ctx.save();
        LK.drawRoundRect(ctx, rx, ry, rw, rh, 2);
        ctx.fillStyle = LK.withAlpha(pal.surface, isDark ? 0.86 : 0.90);
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = F.mono;
        ctx.fillStyle = probeCol;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('z = ' + formatComplex(state.zRe, state.zIm, 2), rx + 10, ry + 7);

        ctx.textAlign = 'right';
        ctx.fillStyle = pal.text;
        ctx.fillText('|R| = ' + LK.fmt(Rrk4.abs, 2), rx + rw - 10, ry + 7);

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
          /* Exact e^{zn} reference */
          ctx.beginPath();
          for (let s = 0; s <= 96; s++) {
            const tn = (s / 96) * stepsW;
            const val = Math.exp(state.zRe * tn) * Math.cos(state.zIm * tn);
            const wx = waveBox.x + (tn / stepsW) * waveBox.w;
            const wy = midY - (LK.clamp(val, -yLim * 2, yLim * 2) / yLim) * (waveBox.h * 0.44);
            if (s === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.strokeStyle = LK.withAlpha(pal.textMuted, 0.5);
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          /* Discrete RK4 iterates Re(R(z)^n) */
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
        /* Gentle autonomous sweep crossing the RK4 stability boundary */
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
   * LAB 2: ivp-discretization-lab (Slide 03 · Bento: LTE vs GTE)
   * ========================================================================= */

  EduDeck.registerLab('ivp-discretization-lab', function (mountEl, api) {
    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'dt', label: 'Δt', value: '0.30' },
        { id: 'lte', label: 'max |LTE|', value: '--' },
        { id: 'gte', label: 'max |GTE|', value: '--' },
        { id: 'order', label: 'Order p', value: '--' }
      ],
      sliders: [
        {
          id: 'dt',
          label: 'Step size Δt',
          min: 0.05,
          max: 0.60,
          step: 0.05,
          value: 0.30,
          format: function (v) { return LK.fmt(v, 2); }
        }
      ]
    });

    const state = {
      method: 'fe',
      dt: 0.30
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

    /* Cache empirical convergence slopes via TimeIntKernels.convergenceStudy */
    const convStudy = TK.convergenceStudy(
      ['fe', 'rk2', 'rk4'],
      fIVP,
      exactIVP,
      Y0,
      0.0,
      T_END,
      [0.4, 0.2, 0.1, 0.05]
    );

    LK.createPillGroup(dom.toolbar, [
      { id: 'fe', label: 'FE (p=1)' },
      { id: 'rk2', label: 'RK2 (p=2)' },
      { id: 'rk4', label: 'RK4 (p=4)' }
    ], state.method, function (id) {
      state.method = id;
      draw();
    });

    dom.sliders.dt.input.addEventListener('input', function () {
      state.dt = parseFloat(dom.sliders.dt.input.value);
      dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 2);
      draw();
    });

    function draw() {
      const fit = LK.fitCanvas(dom.canvas, 340, { breakpoint: 420, minH: 400 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, w, h);

      /* Run real ODE integrator + exact one-step local errors */
      const sol = TK.integrateODE(state.method, fIVP, Y0, 0.0, T_END, state.dt);
      const ts = sol.t;
      const ys = sol.y;
      const nPts = ts.length;

      const gteArr = new Array(nPts);
      const lteArr = new Array(nPts);
      const oneStepPts = [];
      let maxGte = 0;
      let maxLte = 0;

      gteArr[0] = 0;
      lteArr[0] = 0;
      for (let i = 1; i < nPts; i++) {
        const tPrev = ts[i - 1];
        const tCur = ts[i];
        const hStep = tCur - tPrev;
        const yExPrev = exactIVP(tPrev);
        const yExCur = exactIVP(tCur);
        const gte = Math.abs(yExCur - ys[i]);
        gteArr[i] = gte;
        if (gte > maxGte) maxGte = gte;

        const single = TK.stepExplicitRK(state.method, fIVP, tPrev, yExPrev, hStep);
        const localDiff = Math.abs(yExCur - single.yNext);
        lteArr[i] = localDiff;
        if (localDiff > maxLte) maxLte = localDiff;
        oneStepPts.push({ tPrev: tPrev, tCur: tCur, yStart: yExPrev, yPred: single.yNext, yEx: yExCur });
      }

      const methodCol = state.method === 'fe' ? pal.cardinal : (state.method === 'rk2' ? pal.amber : pal.teal);
      const slopeVal = convStudy.byMethod[state.method] ? convStudy.byMethod[state.method].order : NaN;

      dom.readouts.dt.val.textContent = LK.fmt(state.dt, 2);
      dom.readouts.lte.val.textContent = LK.fmtSci(maxLte);
      dom.readouts.gte.val.textContent = LK.fmtSci(maxGte);
      setStatusChip(dom.readouts.order, Number.isFinite(slopeVal) ? 'p ≈ ' + LK.fmt(slopeVal, 2) : '--',
        state.method === 'rk4' ? 'safe' : (state.method === 'rk2' ? 'warn' : 'danger'));

      /* Dual top / bottom layout with explicit margins and dynamic legend clearance */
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
          { label: state.method.toUpperCase() + ' yₙ', color: methodCol, marker: 'dot' },
          { label: 'LTE', color: pal.amber, lineWidth: 2.0, dash: [4, 3] }
        ]
      }, pal);

      const yMinTop = -1.35;
      const yMaxTop = 1.85;
      const axTop = LK.drawAxesGrid(ctx, topBox, [0, T_END], [yMinTop, yMaxTop], pal, {
        xTicks: 5,
        yTicks: 4,
        showXTicks: true
      });

      clipPlot(ctx, topBox, function () {
        /* Smooth exact curve */
        ctx.beginPath();
        const N_EX = 200;
        for (let i = 0; i <= N_EX; i++) {
          const t = (T_END * i) / N_EX;
          const px = axTop.toX(t);
          const py = axTop.toY(exactIVP(t));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        /* One-step LTE segments and error arrows from exact curve */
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

        /* Numerical solution polyline + discrete nodes */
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
          const px = axTop.toX(ts[i]);
          const py = axTop.toY(ys[i]);
          ctx.beginPath();
          ctx.arc(px, py, 3.8, 0, Math.PI * 2);
          ctx.fillStyle = methodCol;
          ctx.fill();
          ctx.strokeStyle = pal.surface;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      });

      /* Divider */
      LK.drawDivider(ctx, 12, topH + Math.floor(midGap * 0.45), w - 12, topH + Math.floor(midGap * 0.45), pal);

      /* Bottom panel: Global Error |e_n| vs t (with dashed local error) */
      const errCeil = Math.max(maxGte, maxLte, 1e-8) * 1.18;
      const botBox = drawPanelHeaderAndLegend(ctx, { x: 0, y: botY, w: w, h: botH }, {
        padL: padL,
        padR: padR,
        padB: 44,
        title: 'Global Error |eₙ| = |y(tₙ) - yₙ|',
        rightText: 'Dashed: |LTE|'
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
        /* Shaded global error fill */
        ctx.beginPath();
        ctx.moveTo(axBot.toX(ts[0]), axBot.toY(0));
        for (let i = 0; i < nPts; i++) {
          ctx.lineTo(axBot.toX(ts[i]), axBot.toY(gteArr[i]));
        }
        ctx.lineTo(axBot.toX(ts[nPts - 1]), axBot.toY(0));
        ctx.closePath();
        ctx.fillStyle = LK.withAlpha(methodCol, 0.16);
        ctx.fill();

        /* Global error curve */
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

        /* One-step local error dashed curve */
        ctx.beginPath();
        for (let i = 0; i < nPts; i++) {
          const px = axBot.toX(ts[i]);
          const py = axBot.toY(lteArr[i]);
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
   * LAB 3: dahlquist-stability-lab (Slide 04 · Split: Complex z-Plane Probe)
   * ========================================================================= */

  EduDeck.registerLab('dahlquist-stability-lab', function (mountEl, api) {
    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: 'crosshair',
      touchAction: 'none',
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
          value: -1.20,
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
      method: 'rk4',
      zRe: -1.20,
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
        padL: 60,
        padR: 20,
        padT: 54,
        padB: 44,
        leftRatio: 0.53
      });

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

      /* LEFT PANEL: Complex z-plane */
      const leftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'z-Plane (Drag Probe)',
        rightText: state.method.toUpperCase(),
        legend: [
          { label: '|R| ≤ 1', color: pal.teal, marker: 'swatch' },
          { label: '|R| = 1', color: pal.teal, dash: [6, 4], lineWidth: 2.0 },
          { label: '|z| = 1', color: pal.textMuted, dash: [3, 4], lineWidth: 1.4 }
        ]
      }, pal);
      state.zBox = leftBox;

      const axZ = LK.drawAxesGrid(ctx, leftBox, [BOUNDS.xMin, BOUNDS.xMax], [BOUNDS.yMin, BOUNDS.yMax], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Re(z)   [y: Im(z)]'
      });

      const gridEntry = getCachedStabilityGrid(state.method, BOUNDS, 124, 124);
      const bmp = getStabilityBitmap(gridEntry, pal, pal.teal);
      const contour1 = getCachedContour(gridEntry, 1.0);
      const contourHalf = getCachedContour(gridEntry, 0.5);

      clipPlot(ctx, leftBox, function () {
        ctx.drawImage(bmp, leftBox.x, leftBox.y, leftBox.w, leftBox.h);

        /* Subtle unit circle |z| = 1 reference */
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

        /* Contours |R(z)| = 0.5 (subtle) and |R(z)| = 1 (crisp dashed) */
        strokeContour(ctx, contourHalf, axZ.toX, axZ.toY, LK.withAlpha(pal.teal, 0.42), 1.2, [3, 4]);
        strokeContour(ctx, contour1, axZ.toX, axZ.toY, pal.teal, 2.2, [7, 4]);

        /* Draggable crosshair dot */
        drawCrosshairProbe(
          ctx,
          axZ.toX(state.zRe),
          axZ.toY(state.zIm),
          leftBox,
          probeCol,
          pal,
          '|R|=' + (Number.isFinite(R.abs) ? LK.fmt(R.abs, 2) : 'Inf')
        );
      });

      /* RIGHT PANEL: Discrete iterates y_n = R(z)^n vs exact e^{zn} */
      const N_STEPS = 25;
      const reVals = new Array(N_STEPS + 1);
      const envVals = new Array(N_STEPS + 1);
      let maxPlotAmp = 1.2;
      let overflow = false;

      for (let n = 0; n <= N_STEPS; n++) {
        const pn = TK.cPow([R.re, R.im], n);
        const amp = Math.hypot(pn[0], pn[1]);
        reVals[n] = pn[0];
        envVals[n] = amp;
        if (!Number.isFinite(amp) || amp > 8.0) {
          overflow = true;
        } else if (amp > maxPlotAmp) {
          maxPlotAmp = amp;
        }
      }
      const yLim = overflow ? 4.5 : Math.min(8.5, Math.max(1.35, maxPlotAmp * 1.15));

      const rightBox = drawPanelHeaderAndLegend(ctx, layout.rightPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'Iterates yₙ = R(z)ⁿ',
        rightText: 'n = 0..25',
        legend: [
          { label: 'Re(yₙ)', color: probeCol, marker: 'dot' },
          { label: '±|yₙ|', color: probeCol, dash: [4, 4], lineWidth: 1.5 },
          { label: 'Exact', color: pal.blue, dash: [6, 3], lineWidth: 1.8 }
        ]
      }, pal);

      const axIter = LK.drawAxesGrid(ctx, rightBox, [0, N_STEPS], [-yLim, yLim], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Step n'
      });

      clipPlot(ctx, rightBox, function () {
        /* Exact continuous e^{Re(z) n} cos(Im(z) n) */
        ctx.beginPath();
        const N_FINE = 140;
        for (let i = 0; i <= N_FINE; i++) {
          const tn = (N_STEPS * i) / N_FINE;
          const v = Math.exp(state.zRe * tn) * Math.cos(state.zIm * tn);
          const px = axIter.toX(tn);
          const py = axIter.toY(LK.clamp(v, -yLim * 2, yLim * 2));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 1.8;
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
        ctx.lineWidth = 2.2;
        ctx.stroke();

        for (let n = 0; n <= N_STEPS; n++) {
          if (!Number.isFinite(reVals[n]) || Math.abs(reVals[n]) > yLim * 1.2) continue;
          ctx.beginPath();
          ctx.arc(axIter.toX(n), axIter.toY(reVals[n]), 3.4, 0, Math.PI * 2);
          ctx.fillStyle = probeCol;
          ctx.fill();
        }

        if (overflow) {
          LK.drawLabelPill(ctx, 'AMPLITUDE BLOW-UP', rightBox.x + rightBox.w - 10, rightBox.y + 18, pal, {
            align: 'right',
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
   * LAB 4: euler-theta-lab (Slide 05 · Split: Theta-Method Morph & Ringing)
   * ========================================================================= */

  EduDeck.registerLab('euler-theta-lab', function (mountEl, api) {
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
      const leftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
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

        /* Show active real-axis probe z = lambda * dt */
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
          /* Pin indicator at left edge pointing toward stiff negative real value */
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

      /* RIGHT PANEL: Discrete Stiff Response y_n = R(lambda*dt)^n */
      const N_STEPS = 14;
      const yVals = new Array(N_STEPS + 1);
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

      const behavTag = !isStable ? 'Unstable' : (Rval < -0.15 ? 'Ringing' : 'Monotone');
      const rightBox = drawPanelHeaderAndLegend(ctx, layout.rightPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'Discrete yₙ = Rⁿ',
        rightText: behavTag,
        legend: [
          { label: 'Exact eⁿλΔt', color: pal.blue, dash: [6, 3], lineWidth: 1.9 },
          { label: 'yₙ = Rⁿ', color: trajCol, marker: 'dot' }
        ]
      }, pal);

      const axR = LK.drawAxesGrid(ctx, rightBox, [0, N_STEPS], [yMinR, yMaxR], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Step n'
      });

      clipPlot(ctx, rightBox, function () {
        /* Exact exponential decay */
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

        /* Discrete iterates */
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
   * LAB 5: rk-family-lab (Slide 06 · Split: Stage Geometry & Order Slopes)
   * ========================================================================= */

  EduDeck.registerLab('rk-family-lab', function (mountEl, api) {
    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'meta', label: 'Stages s / p', value: '--' },
        { id: 'err', label: 'Metric', value: '--' },
        { id: 'xmin', label: 'x_{min}', value: '--' },
        { id: 'ymax', label: 'y_{max}', value: '--' }
      ],
      sliders: [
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
      fe: { label: 'FE (RK1)', short: 'RK1', s: 1, p: 1, xMin: -2.000, yMax: 0.000 },
      rk2: { label: 'Heun (RK2)', short: 'RK2', s: 2, p: 2, xMin: -2.000, yMax: 0.000 },
      ssprk3: { label: 'SSP-RK3', short: 'RK3', s: 3, p: 3, xMin: -2.513, yMax: 1.732 },
      rk4: { label: 'RK4', short: 'RK4', s: 4, p: 4, xMin: -2.785, yMax: 2.828 }
    };

    /* Exact forced nonlinear-like smooth test ODE: y' + 0.8 y = 1.4 cos(1.3 t) */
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

    /* Cached real convergence study for Order Slopes mode */
    const CONV_DTS = [0.5, 0.25, 0.125, 0.0625, 0.03125];
    const convData = TK.convergenceStudy(['fe', 'rk2', 'ssprk3', 'rk4'], fRK, exactRK, Y0_RK, 0.0, 2.0, CONV_DTS);

    const state = {
      mode: 'geometry',
      method: 'rk4',
      dt: 0.85
    };

    LK.createPillGroup(dom.toolbar, [
      { id: 'geometry', label: 'Stage Geometry' },
      { id: 'regions', label: 'Order Slopes & Regions' }
    ], state.mode, function (id) {
      state.mode = id;
      dom.sliders.dt.input.disabled = (id !== 'geometry');
      draw();
    });

    LK.createPillGroup(dom.toolbar, [
      { id: 'fe', label: 'FE (RK1)' },
      { id: 'rk2', label: 'Heun (RK2)' },
      { id: 'ssprk3', label: 'SSP-RK3' },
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

    function methodColor(id, pal) {
      if (id === 'fe') return pal.cardinal;
      if (id === 'rk2') return pal.amber;
      if (id === 'ssprk3') return pal.blue;
      return pal.teal;
    }

    function drawStageGeometry(ctx, w, h, pal) {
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

      /* Build exact stage anchor coordinates matching TimeIntKernels.stepExplicitRK */
      const stageColors = [pal.cardinal, pal.amber, pal.blue, pal.teal];
      const stageNodes = [];
      if (state.method === 'fe') {
        stageNodes.push({ name: 'k₁', t: tN, y: yN, k: ks[0], col: stageColors[0] });
      } else if (state.method === 'rk2') {
        stageNodes.push({ name: 'k₁', t: tN, y: yN, k: ks[0], col: stageColors[0] });
        stageNodes.push({ name: 'k₂', t: tN + dt, y: yN + dt * ks[0], k: ks[1], col: stageColors[1] });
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

      const xMin = 0.0;
      const xMax = 1.65;
      const yMin = -0.35;
      const yMax = 1.85;

      const legItems = [{ label: 'Exact', color: pal.text, lineWidth: 2.2 }];
      stageNodes.forEach(function (sn) {
        legItems.push({ label: sn.name, color: sn.col, lineWidth: 2.4 });
      });
      legItems.push({ label: 'yₙ₊₁', color: methodColor(state.method, pal), marker: 'dot' });

      const box = drawPanelHeaderAndLegend(ctx, { x: 0, y: 0, w: w, h: h }, {
        padL: 60,
        padR: 20,
        padB: 44,
        title: meta.label + ' Stage Slopes',
        rightText: 'y\' = -0.8y + 1.4cos(1.3t)',
        legend: legItems,
        itemGap: 14
      }, pal);

      const ax = LK.drawAxesGrid(ctx, box, [xMin, xMax], [yMin, yMax], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Time t   [y: State y(t)]'
      });

      clipPlot(ctx, box, function () {
        /* Subtle ODE direction field slope arrows */
        const nCol = 14;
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
            const halfLen = 7.5;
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

        /* Highlight step interval [t_n, t_n + dt] */
        const xStart = ax.toX(tN);
        const xEnd = ax.toX(tNext);
        ctx.fillStyle = LK.withAlpha(pal.teal, pal.theme === 'dark' ? 0.06 : 0.05);
        ctx.fillRect(xStart, box.y, xEnd - xStart, box.h);
        LK.drawDashed(ctx, xStart, box.y, xStart, box.y + box.h, LK.withAlpha(pal.border, 0.9), [4, 4], 1.1);
        LK.drawDashed(ctx, xEnd, box.y, xEnd, box.y + box.h, LK.withAlpha(pal.border, 0.9), [4, 4], 1.1);

        /* Exact solution curve */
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

        /* Predictor chords from (t_n, y_n) to each stage point + tangent slope arrows */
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

        /* Final combined RK step chord */
        const mCol = methodColor(state.method, pal);
        const xNum = ax.toX(tNext);
        const yNum = ax.toY(yNumNext);
        const yEx = ax.toY(yExNext);

        LK.drawArrow(ctx, x0, y0, xNum, yNum, mCol, 2.6, 10);

        /* Start node (t_n, y_n) */
        ctx.beginPath();
        ctx.arc(x0, y0, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = pal.text;
        ctx.fill();

        /* Exact endpoint ring */
        ctx.beginPath();
        ctx.arc(xNum, yEx, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = pal.surface;
        ctx.fill();
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        /* Numerical endpoint dot */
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
    }

    function drawOrderAndRegions(ctx, w, h, pal) {
      const layout = computeSideBySideBoxes(w, h, {
        breakpoint: 560,
        padL: 64,
        padR: 20,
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

      /* LEFT PANEL: Nested RK1-RK4 Stability Regions */
      const REG_BOUNDS = { xMin: -3.5, xMax: 1.1, yMin: -3.3, yMax: 3.3 };
      const orderIds = ['rk4', 'ssprk3', 'rk2', 'fe'];

      const leftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'RK1-RK4 Regions',
        rightText: meta.short,
        legend: [
          { label: 'RK1', color: pal.cardinal, active: state.method === 'fe', lineWidth: 2.2 },
          { label: 'RK2', color: pal.amber, active: state.method === 'rk2', lineWidth: 2.2 },
          { label: 'RK3', color: pal.blue, active: state.method === 'ssprk3', lineWidth: 2.2 },
          { label: 'RK4', color: pal.teal, active: state.method === 'rk4', lineWidth: 2.2 }
        ],
        itemGap: 10
      }, pal);

      const axZ = LK.drawAxesGrid(ctx, leftBox, [REG_BOUNDS.xMin, REG_BOUNDS.xMax], [REG_BOUNDS.yMin, REG_BOUNDS.yMax], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Re(z)   [y: Im(z)]'
      });

      clipPlot(ctx, leftBox, function () {
        for (let i = 0; i < orderIds.length; i++) {
          const id = orderIds[i];
          const isAct = id === state.method;
          const col = methodColor(id, pal);
          const ge = getCachedStabilityGrid(id, REG_BOUNDS, 120, 120);
          if (isAct) {
            const bmp = getStabilityBitmap(ge, pal, col, { alphaStable: pal.theme === 'dark' ? 0.28 : 0.22 });
            ctx.drawImage(bmp, leftBox.x, leftBox.y, leftBox.w, leftBox.h);
          } else {
            const bmp = getStabilityBitmap(ge, pal, col, { alphaStable: 0.05, alphaCore: 0.0 });
            ctx.drawImage(bmp, leftBox.x, leftBox.y, leftBox.w, leftBox.h);
          }
          const c1 = getCachedContour(ge, 1.0);
          strokeContour(ctx, c1, axZ.toX, axZ.toY, isAct ? col : LK.withAlpha(col, 0.58), isAct ? 2.6 : 1.5);
        }

        /* Mark active real & imaginary intercepts */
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

      /* RIGHT PANEL: Real Log-Log Convergence Slopes */
      const xLogMin = Math.log10(0.025);
      const xLogMax = Math.log10(0.65);
      const yLogMin = -8.5;
      const yLogMax = -0.2;

      const slopeItems = ['fe', 'rk2', 'ssprk3', 'rk4'].map(function (id) {
        const res = convData.byMethod[id];
        return {
          label: RK_META[id].short + ':' + LK.fmt(res.order, 1),
          color: methodColor(id, pal),
          active: id === state.method,
          lineWidth: id === state.method ? 2.6 : 1.7
        };
      });

      const rightBox = drawPanelHeaderAndLegend(ctx, layout.rightPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'log₁₀|e(T)| vs log₁₀(Δt)',
        rightText: 'T=2',
        legend: slopeItems,
        itemGap: 10
      }, pal);

      const axC = LK.drawAxesGrid(ctx, rightBox, [xLogMin, xLogMax], [yLogMin, yLogMax], pal, {
        xTicks: [-1.5, -1.0, -0.5],
        yTicks: [-8, -6, -4, -2],
        xLabel: 'log₁₀(Δt)',
        xFormat: function (v) { return LK.fmt(v, 1); },
        yFormat: function (v) { return String(Math.round(v)); }
      });

      clipPlot(ctx, rightBox, function () {
        ['fe', 'rk2', 'ssprk3', 'rk4'].forEach(function (id) {
          const res = convData.byMethod[id];
          const isAct = id === state.method;
          const col = methodColor(id, pal);
          ctx.save();
          ctx.strokeStyle = isAct ? col : LK.withAlpha(col, 0.55);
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
    }

    function draw() {
      const fit = LK.fitCanvas(dom.canvas, 340, { breakpoint: 560, minH: 520 });
      if (!fit) return;
      const ctx = fit.ctx;
      const pal = api.getPalette();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, fit.w, fit.h);

      if (state.mode === 'geometry') {
        drawStageGeometry(ctx, fit.w, fit.h, pal);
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
   * LAB 6: adaptive-rk-lab (Slide 07 · Split: DOPRI5(4) FSAL & PI Control)
   * ========================================================================= */

  EduDeck.registerLab('adaptive-rk-lab', function (mountEl, api) {
    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'acc', label: 'Accepted', value: '--' },
        { id: 'rej', label: 'Rejected', value: '--' },
        { id: 'evals', label: 'RHS Evals', value: '--' },
        { id: 'range', label: 'min / max Δt', value: '--' }
      ],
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

      dom.readouts.acc.val.textContent = String(sol.accepted);
      setStatusChip(dom.readouts.rej, String(sol.rejected), sol.rejected > 10 ? 'danger' : (sol.rejected > 0 ? 'warn' : 'safe'));
      dom.readouts.evals.val.textContent = String(sol.evals);
      dom.readouts.range.val.textContent = LK.fmtSci(minDt) + ' / ' + LK.fmtSci(maxDt);

      /* Top + Bottom aligned panels */
      const padL = 70;
      const padR = 20;
      const midGap = 14;
      const topH = Math.floor((h - midGap) * 0.54);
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

        /* Accepted trajectory polyline */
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

        /* Rejected step attempts (cardinal X markers) */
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

        /* Accepted nodes (teal dots) */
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

      /* BOTTOM PANEL: Dynamic step size log10(dt) vs t */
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
        rightText: state.controller === 'pi' ? 'PI-Control' : 'I-Control'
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
        /* Stepwise accepted dt segments */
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

        /* Subtle fill under step curve */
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

        /* Rejected attempted step sizes (cardinal X markers) */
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
   * LAB 7: lmm-rootlocus-lab (Slide 08 · Split: LMM Boundary Locus & Roots)
   * ========================================================================= */

  EduDeck.registerLab('lmm-rootlocus-lab', function (mountEl, api) {
    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: 'crosshair',
      touchAction: 'none',
      readouts: [
        { id: 'method', label: 'Method', value: 'Leapfrog' },
        { id: 'order', label: 'Order p', value: '2' },
        { id: 'maxr', label: 'max |ζ_j|', value: '--' },
        { id: 'cond', label: 'Root Cond.', value: '--' }
      ],
      sliders: [
        {
          id: 'zRe',
          label: 'Re(z)',
          min: -3.0,
          max: 1.0,
          step: 0.05,
          value: -0.15,
          format: function (v) { return LK.fmt(v, 2); }
        },
        {
          id: 'zIm',
          label: 'Im(z)',
          min: -2.0,
          max: 2.0,
          step: 0.05,
          value: 0.50,
          format: function (v) { return LK.fmt(v, 2); }
        }
      ]
    });

    const LMM_CONFIG = {
      ab1: { label: 'AB1', bounds: { xMin: -2.5, xMax: 0.8, yMin: -1.65, yMax: 1.65 }, defZ: [-0.8, 0.5] },
      ab2: { label: 'AB2', bounds: { xMin: -1.5, xMax: 0.6, yMin: -1.2, yMax: 1.2 }, defZ: [-0.55, 0.45] },
      ab3: { label: 'AB3', bounds: { xMin: -1.1, xMax: 0.5, yMin: -1.0, yMax: 1.0 }, defZ: [-0.35, 0.45] },
      ab4: { label: 'AB4', bounds: { xMin: -0.8, xMax: 0.4, yMin: -0.8, yMax: 0.8 }, defZ: [-0.20, 0.35] },
      am2: { label: 'AM2', bounds: { xMin: -3.2, xMax: 1.2, yMin: -2.2, yMax: 2.2 }, defZ: [-1.0, 0.8] },
      am3: { label: 'AM3', bounds: { xMin: -6.8, xMax: 1.2, yMin: -3.8, yMax: 3.8 }, defZ: [-2.5, 1.5] },
      am4: { label: 'AM4', bounds: { xMin: -3.6, xMax: 1.2, yMin: -2.4, yMax: 2.4 }, defZ: [-1.5, 1.0] },
      leapfrog: { label: 'Leapfrog', bounds: { xMin: -1.3, xMax: 1.3, yMin: -1.45, yMax: 1.45 }, defZ: [-0.15, 0.50] }
    };

    const LOCUS_CACHE = {};
    function getCachedLocus(id) {
      if (!LOCUS_CACHE[id]) {
        const coeff = TK.lmmCoefficients(id);
        LOCUS_CACHE[id] = { coeff: coeff, locus: TK.lmmBoundaryLocus(coeff.alpha, coeff.beta, 420) };
      }
      return LOCUS_CACHE[id];
    }

    const state = {
      method: 'leapfrog',
      zRe: -0.15,
      zIm: 0.50,
      zBox: null
    };

    function syncSlidersToBounds() {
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

    LK.createPillGroup(dom.toolbar, [
      { id: 'ab1', label: 'AB1' },
      { id: 'ab2', label: 'AB2' },
      { id: 'ab3', label: 'AB3' },
      { id: 'ab4', label: 'AB4' },
      { id: 'am2', label: 'AM2' },
      { id: 'am3', label: 'AM3' },
      { id: 'am4', label: 'AM4' },
      { id: 'leapfrog', label: 'Leapfrog' }
    ], state.method, function (id) {
      state.method = id;
      const defZ = LMM_CONFIG[id].defZ;
      state.zRe = defZ[0];
      state.zIm = defZ[1];
      syncSlidersToBounds();
      draw();
    });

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

    syncSlidersToBounds();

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
      state.zBox = layout.leftBox;

      const cfg = LMM_CONFIG[state.method];
      const b = cfg.bounds;
      const cached = getCachedLocus(state.method);
      const coeff = cached.coeff;
      const locus = cached.locus;

      const rootRes = TK.lmmRoots(coeff.alpha, coeff.beta, state.zRe, state.zIm);
      const roots = rootRes.roots;
      const isStable = rootRes.stable;
      const ez = TK.cExp([state.zRe, state.zIm]);

      /* Identify principal root (closest to e^z) vs parasitic roots */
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
        isStable ? 'STABLE' : (parasiticUnstable ? 'PARASITIC > 1' : 'UNSTABLE'),
        isStable ? 'safe' : 'danger'
      );

      /* LEFT PANEL: Boundary Locus z(theta) + Shaded Stability Region */
      const leftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'Locus z(θ) (Drag)',
        rightText: formatComplex(state.zRe, state.zIm, 2),
        legend: [
          { label: 'Stable S', color: pal.teal, marker: 'swatch' },
          { label: 'ρ(eⁱᶿ)/σ(eⁱᶿ)', color: pal.blue, lineWidth: 2.2 }
        ]
      }, pal);
      state.zBox = leftBox;

      const axZ = LK.drawAxesGrid(ctx, leftBox, [b.xMin, b.xMax], [b.yMin, b.yMax], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Re(z)   [y: Im(z)]'
      });

      clipPlot(ctx, leftBox, function () {
        if (state.method === 'leapfrog') {
          /* Leapfrog stability region is strictly the imaginary segment [-i, +i] */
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
          const ge = getCachedStabilityGrid(state.method, b, 108, 108);
          const bmp = getStabilityBitmap(ge, pal, pal.teal);
          ctx.drawImage(bmp, leftBox.x, leftBox.y, leftBox.w, leftBox.h);

          /* Exact parametric boundary locus curve */
          const jumpLim = Math.max(b.xMax - b.xMin, b.yMax - b.yMin) * 0.6;
          ctx.save();
          ctx.strokeStyle = pal.blue;
          ctx.lineWidth = 2.2;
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
        drawCrosshairProbe(ctx, axZ.toX(state.zRe), axZ.toY(state.zIm), leftBox, probeCol, pal);
      });

      /* RIGHT PANEL: Characteristic Roots in the zeta-plane (1:1 aspect unit circle) */
      const rBox = drawPanelHeaderAndLegend(ctx, layout.rightPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: 'Roots ζⱼ(z)',
        rightText: '|ζ| ≤ 1',
        legend: [
          { label: 'ζ₁', color: pal.teal, marker: 'dot' },
          { label: 'Parasitic', color: parasiticUnstable ? pal.cardinal : pal.amber, marker: 'dot' },
          { label: 'eᶻ', color: pal.blue, marker: 'square' }
        ],
        itemGap: 10
      }, pal);

      /* Enforce square aspect for the unit circle */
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

        /* Unit disk fill & circle */
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fillStyle = LK.withAlpha(pal.teal, pal.theme === 'dark' ? 0.12 : 0.09);
        ctx.fill();
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        /* Exact reference e^z square marker */
        if (Number.isFinite(ez[0]) && Number.isFinite(ez[1]) && Math.hypot(ez[0], ez[1]) <= maxRootR * 1.1) {
          const ex = axR.toX(ez[0]);
          const ey = axR.toY(ez[1]);
          ctx.strokeStyle = pal.blue;
          ctx.lineWidth = 2.0;
          ctx.strokeRect(ex - 5, ey - 5, 10, 10);
        }

        /* Draw all k characteristic roots */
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
            ctx.arc(rx, ry, 6.2, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
            ctx.strokeStyle = pal.surface;
            ctx.lineWidth = 2;
            ctx.stroke();
          } else {
            /* Diamond for parasitic roots */
            const d = 6.5;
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
          LK.drawLabelPill(ctx, 'Parasitic |ζ| > 1', sqBox.x + sqBox.w - 8, sqBox.y + 18, pal, {
            align: 'right',
            font: F.mono,
            color: pal.cardinal,
            border: pal.cardinal,
            bg: LK.withAlpha(pal.surface, 0.94),
            clampTo: sqBox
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
   * LAB 8: bdf-stiff-lab (Slide 09 · Split: BDF1-6 Wedges & Stiff Response)
   * ========================================================================= */

  EduDeck.registerLab('bdf-stiff-lab', function (mountEl, api) {
    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'order', label: 'Order k', value: '4' },
        { id: 'angle', label: 'A(α) Angle', value: '73.4°' },
        { id: 'astab', label: 'A-Stable?', value: 'No' },
        { id: 'zstab', label: 'Zero-Stable?', value: 'Yes' }
      ],
      sliders: [
        {
          id: 'phi',
          label: 'Mode Angle φ (0°=C-H)',
          min: 0,
          max: 86,
          step: 2,
          value: 0,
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
      ]
    });

    const state = {
      selected: 'bdf4',
      phiDeg: 0,
      dt: 0.18
    };

    const BDF_LOCUS_CACHE = {};
    function getBdfLocus(k) {
      if (!BDF_LOCUS_CACHE[k]) {
        const c = TK.lmmCoefficients('bdf', k);
        BDF_LOCUS_CACHE[k] = { coeff: c, locus: TK.lmmBoundaryLocus(c.alpha, c.beta, 420) };
      }
      return BDF_LOCUS_CACHE[k];
    }

    LK.createPillGroup(dom.toolbar, [
      { id: 'bdf1', label: 'BDF1' },
      { id: 'bdf2', label: 'BDF2' },
      { id: 'bdf3', label: 'BDF3' },
      { id: 'bdf4', label: 'BDF4' },
      { id: 'bdf5', label: 'BDF5' },
      { id: 'bdf6', label: 'BDF6' },
      { id: 'all', label: 'Compare All' }
    ], state.selected, function (id) {
      state.selected = id;
      draw();
    });

    dom.sliders.phi.input.addEventListener('input', function () {
      state.phiDeg = parseFloat(dom.sliders.phi.input.value);
      dom.sliders.phi.valEl.textContent = state.phiDeg === 0 ? '0° (Real)' : state.phiDeg + '°';
      draw();
    });

    dom.sliders.dt.input.addEventListener('input', function () {
      state.dt = parseFloat(dom.sliders.dt.input.value);
      dom.sliders.dt.valEl.textContent = LK.fmt(state.dt, 2);
      draw();
    });

    function bdfColor(k, pal) {
      if (k === 1) return pal.teal;
      if (k === 2) return pal.blue;
      if (k === 3) return LK.withAlpha(pal.teal, 0.85);
      if (k === 4) return pal.amber;
      if (k === 5) return pal.cardinal;
      return pal.text;
    }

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

      const isAll = state.selected === 'all';
      const activeK = isAll ? 4 : parseInt(state.selected.replace('bdf', ''), 10);
      const wedgeDeg = TK.bdfWedgeAngle(activeK);

      if (isAll) {
        dom.readouts.order.val.textContent = 'k = 1..6';
        dom.readouts.angle.val.textContent = '90° → 17.8°';
        setStatusChip(dom.readouts.astab, 'k ≤ 2 Only', 'warn');
        setStatusChip(dom.readouts.zstab, 'k ≤ 6 (BDF7 No)', 'safe');
      } else {
        dom.readouts.order.val.textContent = 'k = ' + activeK;
        dom.readouts.angle.val.textContent = LK.fmt(wedgeDeg, activeK <= 2 ? 0 : 1) + '°';
        setStatusChip(dom.readouts.astab, activeK <= 2 ? 'YES' : 'NO (A(α))', activeK <= 2 ? 'safe' : 'warn');
        setStatusChip(dom.readouts.zstab, 'YES (k ≤ 6)', 'safe');
      }

      /* LEFT PANEL: BDF exterior stability domain + A(alpha) wedge cone */
      const bBounds = (isAll || activeK >= 5)
        ? { xMin: -8.0, xMax: 30.0, yMin: -19.0, yMax: 19.0 }
        : (activeK === 4
          ? { xMin: -5.5, xMax: 13.0, yMin: -9.5, yMax: 9.5 }
          : { xMin: -5.0, xMax: 8.5, yMin: -6.8, yMax: 6.8 });

      const legLeft = isAll
        ? [
            { label: 'BDF1', color: pal.teal, lineWidth: 2.0 },
            { label: 'BDF2', color: pal.blue, lineWidth: 2.0 },
            { label: 'BDF4', color: pal.amber, lineWidth: 2.0 },
            { label: 'BDF6', color: pal.cardinal, lineWidth: 2.2 }
          ]
        : [
            { label: 'Stable Ext.', color: pal.teal, marker: 'swatch' },
            { label: 'A(α) Wedge', color: pal.amber, dash: [6, 4], lineWidth: 2.0 }
          ];

      const leftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: isAll ? 'BDF1-6 Loops' : ('BDF' + activeK + ' & A(α)'),
        rightText: isAll ? 'Ext. Stable' : ('α=' + LK.fmt(wedgeDeg, 1) + '°'),
        legend: legLeft,
        itemGap: 10
      }, pal);

      const axZ = LK.drawAxesGrid(ctx, leftBox, [bBounds.xMin, bBounds.xMax], [bBounds.yMin, bBounds.yMax], pal, {
        xTicks: 5,
        yTicks: 5,
        xLabel: 'Re(z)   [y: Im(z)]'
      });

      clipPlot(ctx, leftBox, function () {
        if (!isAll) {
          const ge = getCachedStabilityGrid('bdf' + activeK, bBounds, 112, 112);
          const bmp = getStabilityBitmap(ge, pal, pal.teal, {
            alphaStable: pal.theme === 'dark' ? 0.18 : 0.14,
            alphaCore: 0.04,
            unstableColor: pal.cardinal,
            alphaUnstable: pal.theme === 'dark' ? 0.15 : 0.12
          });
          ctx.drawImage(bmp, leftBox.x, leftBox.y, leftBox.w, leftBox.h);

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
          ctx.fillStyle = LK.withAlpha(pal.amber, pal.theme === 'dark' ? 0.13 : 0.11);
          ctx.fill();

          LK.drawDashed(ctx, x0, y0, xTop, yTop, pal.amber, [6, 4], 2.0);
          LK.drawDashed(ctx, x0, y0, xBot, yBot, pal.amber, [6, 4], 2.0);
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
          /* Compare All: overlay BDF1-BDF6 boundary locus loops */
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
            ctx.fillStyle = LK.withAlpha(cols[k - 1], 0.07);
            ctx.fill();
            ctx.strokeStyle = cols[k - 1];
            ctx.lineWidth = k === 6 || k === 2 || k === 1 ? 2.2 : 1.7;
            ctx.stroke();
          }
        }

        /* Plot active test mode eigenvalue z = lambda * dt on left plane */
        if (state.phiDeg > 0) {
          const phiRad = (state.phiDeg * Math.PI) / 180;
          const rZ = 14.0 * state.dt;
          const zRe = -rZ * Math.cos(phiRad);
          const zIm = rZ * Math.sin(phiRad);
          const coeffAct = getBdfLocus(activeK).coeff;
          const isModeStable = isAll ? true : TK.lmmRoots(coeffAct.alpha, coeffAct.beta, zRe, zIm).stable;
          const dotCol = isModeStable ? pal.teal : pal.cardinal;
          ctx.fillStyle = dotCol;
          ctx.beginPath();
          ctx.arc(axZ.toX(zRe), axZ.toY(zIm), 5.0, 0, Math.PI * 2);
          ctx.arc(axZ.toX(zRe), axZ.toY(-zIm), 5.0, 0, Math.PI * 2);
          ctx.fill();
        }
      });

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
        /* Exact curve */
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

        /* BDF trajectories */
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
   * LAB 9: stiffness-lab (Slide 10 · Compare: A-Stability vs L-Stability)
   * ========================================================================= */

  EduDeck.registerLab('stiffness-lab', function (mountEl, api) {
    const dom = LK.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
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
          value: 50,
          format: function (v) { return String(Math.round(v)); }
        },
        {
          id: 'dt',
          label: 'Step size Δt',
          min: 0.05,
          max: 0.50,
          step: 0.025,
          value: 0.15,
          format: function (v) { return LK.fmt(v, 3); }
        }
      ]
    });

    const state = {
      problem: 'ch',
      lam: 50,
      dt: 0.15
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

      const rCN = TK.stabilityFunction('cn', zOp, 0).abs;
      const rBE = TK.stabilityFunction('be', zOp, 0).abs;
      const rRad = TK.stabilityFunction('radau2', zOp, 0).abs;

      /* Run head-to-head real ODE solves */
      const tEnd = isCH ? 2.5 : 12.0;
      const prob = isCH ? TK.problems.curtissHirschfelder(state.lam) : TK.problems.vanDerPol(mu);
      const solveOpts = { jac: prob.jac, maxAbsLimit: 1e3 };

      const solRK4 = TK.integrateODE('rk4', prob.f, prob.y0, 0.0, tEnd, state.dt, solveOpts);
      const solCN = TK.integrateODE('cn', prob.f, prob.y0, 0.0, tEnd, state.dt, solveOpts);
      const solBE = TK.integrateODE('be', prob.f, prob.y0, 0.0, tEnd, state.dt, solveOpts);
      const solRad = TK.integrateODE('radau2', prob.f, prob.y0, 0.0, tEnd, state.dt, solveOpts);
      const solBDF2 = TK.integrateODE('bdf2', prob.f, prob.y0, 0.0, tEnd, state.dt, solveOpts);

      const rk4Blow = solRK4.diverged || solRK4.maxAbs > 8.0;

      dom.readouts.z.key.innerHTML = LK.formatMathHtml(isCH ? 'z = -λΔt' : 'z_{eff}');
      dom.readouts.z.val.textContent = LK.fmt(zOp, 1);
      setStatusChip(dom.readouts.rcn, LK.fmt(rCN, 3), rCN > 0.7 ? 'warn' : 'info');
      setStatusChip(dom.readouts.rbe, LK.fmt(rBE, 3), 'safe');
      setStatusChip(dom.readouts.rrad, LK.fmt(rRad, 3), 'safe');
      setStatusChip(dom.readouts.rk4s, rk4Blow ? 'BLOW-UP' : 'STABLE', rk4Blow ? 'danger' : 'safe');

      /* LEFT PANEL: Multi-Method Stiff Trajectories */
      const leftBox = drawPanelHeaderAndLegend(ctx, layout.leftPanel, {
        padL: 58,
        padR: 18,
        padB: 44,
        title: isCH ? ('Curtiss-Hirschfelder (λ=' + Math.round(state.lam) + ')') : ('Van der Pol (μ=' + LK.fmt(mu, 1) + ')'),
        rightText: 'Δt=' + LK.fmt(state.dt, 3),
        legend: [
          { label: 'Exact', color: pal.text, dash: [5, 3], lineWidth: 1.8 },
          { label: 'RK4', color: pal.cardinal, lineWidth: 2.0 },
          { label: 'CN', color: pal.amber, lineWidth: 2.2 },
          { label: 'BE', color: pal.blue, lineWidth: 2.0 },
          { label: 'Radau', color: pal.teal, lineWidth: 2.3 },
          { label: 'BDF2', color: pal.teal, dash: [4, 3], lineWidth: 1.8 }
        ],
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
        /* Reference / exact curve */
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
              ctx.arc(axL.toX(sol.t[i]), axL.toY(ys[i]), 3.0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        plotMethod(solRK4, pal.cardinal, 2.0, false);
        plotMethod(solCN, pal.amber, 2.2, isCH);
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
        xTicks: [-50, -40, -30, -20, -10, 0],
        yTicks: [0, 0.5, 1.0],
        xLabel: 'Real z = λΔt   [y: |R(z)|]'
      });

      clipPlot(ctx, rightBox, function () {
        /* Stability ceiling |R| = 1.0 */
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

        drawAxisCurve(axisRK4, pal.cardinal, 1.9);
        drawAxisCurve(axisCN, pal.amber, 2.3);
        drawAxisCurve(axisBE, pal.blue, 2.1);
        drawAxisCurve(axisBDF2, LK.withAlpha(pal.teal, 0.72), 1.8, [4, 3]);
        drawAxisCurve(axisRad, pal.teal, 2.4);

        /* Current operating z vertical guide & live dots */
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
