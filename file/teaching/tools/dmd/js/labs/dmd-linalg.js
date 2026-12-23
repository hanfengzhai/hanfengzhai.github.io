/* ============================================================================
 * DMD Interactive Slide Deck: Numerical Linear Algebra, DMD Solvers & UI Library
 * Zero-dependency browser-compatible IIFE attached to window.DMD (DMD.LA, DMD.UI).
 * Works over file:// and HTTPS without ES modules or bundlers.
 * STRICT CANVAS TYPOGRAPHY FLOOR: Every ctx.font size is >= 15px.
 * ============================================================================ */
(function () {
  'use strict';

  const DMD = (window.DMD = window.DMD || {});

  /* ==========================================================================
   * PART 1: SHARED TYPOGRAPHY, COLOR, PRNG, CANVAS & DOM HELPERS (DMD.UI)
   * ========================================================================== */

  const FONT_SANS = '500 15px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_SANS_BOLD = '600 15px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_TITLE = '600 16px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_MONO = '500 15px "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';
  const FONT_MONO_BOLD = '600 15px "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function fmt(v, digits) {
    const d = typeof digits === 'number' ? digits : 2;
    if (!isFinite(v)) return 'Inf';
    const clean = Math.abs(v) < Math.pow(10, -(d + 2)) ? 0 : v;
    return clean.toFixed(d);
  }

  function fmtSci(v) {
    if (!isFinite(v)) return 'Inf';
    const av = Math.abs(v);
    if (av === 0) return '0.00';
    if (av >= 1e-2 && av < 1e3) return v.toFixed(av < 1 ? 3 : 2);
    return v.toExponential(2);
  }

  function formatMathHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/_([A-Za-z0-9α-ωΑ-Ω]+)/g, '<sub>$1</sub>')
      .replace(/\^([A-Za-z0-9+\-]+)/g, '<sup>$1</sup>');
  }

  function seededRng(seed) {
    let a = (seed === undefined ? 1337 : seed) >>> 0;
    let spare = null;

    function rand() {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    function randn() {
      if (spare !== null) {
        const val = spare;
        spare = null;
        return val;
      }
      let u = 0;
      while (u <= 1e-15) u = rand();
      const v = rand();
      const mag = Math.sqrt(-2.0 * Math.log(u));
      const theta = 2.0 * Math.PI * v;
      spare = mag * Math.sin(theta);
      return mag * Math.cos(theta);
    }

    function uniform(lo, hi) {
      return lo + (hi - lo) * rand();
    }

    return {
      next: rand,
      rand: rand,
      randn: randn,
      uniform: uniform
    };
  }

  function parseColorRgb(color) {
    if (!color || typeof color !== 'string') return [209, 77, 65];
    if (color.charAt(0) === '#') {
      let hex = color.slice(1);
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      const num = parseInt(hex, 16);
      return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    }
    const m = color.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/);
    if (m) {
      return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])];
    }
    return [128, 128, 128];
  }

  function withAlpha(color, alpha) {
    const rgb = parseColorRgb(color);
    return 'rgba(' + Math.round(rgb[0]) + ',' + Math.round(rgb[1]) + ',' + Math.round(rgb[2]) + ',' + clamp(alpha, 0, 1).toFixed(3) + ')';
  }

  function mixRgb(c1, c2, t) {
    const k = clamp(t, 0, 1);
    return [
      Math.round(lerp(c1[0], c2[0], k)),
      Math.round(lerp(c1[1], c2[1], k)),
      Math.round(lerp(c1[2], c2[2], k))
    ];
  }

  function thermalFill(tNorm, pal, alphaScale) {
    const t = clamp(tNorm, 0, 1);
    const a = typeof alphaScale === 'number' ? alphaScale : 0.85;
    const c0 = parseColorRgb(pal.surface);
    const c1 = parseColorRgb(pal.teal);
    const c2 = parseColorRgb(pal.amber);
    const c3 = parseColorRgb(pal.cardinal);
    let rgb;
    if (t < 0.36) {
      rgb = mixRgb(c0, c1, t / 0.36);
    } else if (t < 0.72) {
      rgb = mixRgb(c1, c2, (t - 0.36) / 0.36);
    } else {
      rgb = mixRgb(c2, c3, (t - 0.72) / 0.28);
    }
    const alpha = clamp((0.08 + 0.92 * Math.pow(t, 0.78)) * a, 0.04, 0.96);
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha.toFixed(3) + ')';
  }

  // Exact Moreland / Matplotlib coolwarm diverging colormap (tNorm in [0, 1])
  const COOLWARM_STOPS = [
    [59, 76, 192],
    [98, 130, 234],
    [141, 176, 254],
    [184, 208, 249],
    [221, 221, 221],
    [245, 196, 173],
    [244, 154, 123],
    [222, 96, 77],
    [180, 4, 38]
  ];

  // Exact ColorBrewer / Matplotlib RdBu_r signed diverging colormap (valNorm in [-1, 1])
  const RDBU_R_STOPS = [
    [5, 48, 97],
    [33, 102, 172],
    [67, 147, 195],
    [146, 197, 222],
    [209, 229, 240],
    [247, 247, 247],
    [253, 219, 199],
    [244, 165, 130],
    [214, 96, 77],
    [178, 24, 43],
    [103, 0, 31]
  ];

  function sampleStops(stops, t) {
    const u = clamp(t, 0, 1) * (stops.length - 1);
    const i0 = Math.floor(u);
    const i1 = Math.min(stops.length - 1, i0 + 1);
    return mixRgb(stops[i0], stops[i1], u - i0);
  }

  function coolwarmRgb(tNorm) {
    return sampleStops(COOLWARM_STOPS, tNorm);
  }

  function coolwarm(tNorm, alpha) {
    const rgb = coolwarmRgb(tNorm);
    const a = typeof alpha === 'number' ? clamp(alpha, 0, 1) : 1;
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a.toFixed(3) + ')';
  }

  function rdbuRgb(valNorm) {
    return sampleStops(RDBU_R_STOPS, 0.5 * (clamp(valNorm, -1, 1) + 1));
  }

  function rdbu(valNorm, alpha) {
    const rgb = rdbuRgb(valNorm);
    const a = typeof alpha === 'number' ? clamp(alpha, 0, 1) : 1;
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a.toFixed(3) + ')';
  }

  function fitCanvas(canvas, fallbackMinH, responsiveOpts) {
    if (!canvas) return null;
    const parent = canvas.parentElement || canvas;
    let rect = parent.getBoundingClientRect();
    const rawW = Math.floor(rect.width);
    if (rawW >= 24) {
      if (responsiveOpts && responsiveOpts.breakpoint && responsiveOpts.minH) {
        if (rawW < responsiveOpts.breakpoint) {
          const targetH = Math.round(responsiveOpts.minH) + 'px';
          if (parent.style.minHeight !== targetH) {
            parent.style.minHeight = targetH;
            parent.dataset.responsiveMinH = '1';
            rect = parent.getBoundingClientRect();
          }
        } else if (parent.dataset.responsiveMinH === '1') {
          parent.style.minHeight = '';
          delete parent.dataset.responsiveMinH;
          rect = parent.getBoundingClientRect();
        }
      }
      if (rect.height < 90 && fallbackMinH) {
        parent.style.minHeight = fallbackMinH + 'px';
        rect = parent.getBoundingClientRect();
      }
    }
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    if (w < 24 || h < 24) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const tw = Math.round(w * dpr);
    const th = Math.round(h * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h, dpr: dpr };
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth, headLen) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1.5) return;
    const lw = lineWidth || 2.1;
    const hl = Math.min(headLen || 10, len * 0.48);
    const ux = dx / len;
    const uy = dy / len;
    const bx = x2 - ux * hl;
    const by = y2 - uy * hl;
    const px = -uy * (hl * 0.42);
    const py = ux * (hl * 0.42);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(bx + px, by + py);
    ctx.lineTo(bx - px, by - py);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDashed(ctx, x1, y1, x2, y2, color, dash, lw) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1.4;
    ctx.setLineDash(dash || [5, 5]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r || 2, 2, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawLabelPill(ctx, text, x, y, pal, opts) {
    const o = opts || {};
    ctx.save();
    ctx.font = o.font || FONT_SANS_BOLD;
    const metrics = ctx.measureText(text);
    const padX = o.padX || 8;
    const boxH = o.boxH || 24;
    const boxW = metrics.width + padX * 2;
    const align = o.align || 'center';
    let rx = x - boxW * 0.5;
    if (align === 'left') rx = x;
    if (align === 'right') rx = x - boxW;
    let ry = y - boxH * 0.5;

    if (o.clampTo) {
      const pad = typeof o.clampPad === 'number' ? o.clampPad : 4;
      const minX = o.clampTo.x + pad;
      const maxX = Math.max(minX, o.clampTo.x + o.clampTo.w - boxW - pad);
      const minY = o.clampTo.y + pad;
      const maxY = Math.max(minY, o.clampTo.y + o.clampTo.h - boxH - pad);
      rx = clamp(rx, minX, maxX);
      ry = clamp(ry, minY, maxY);
    }

    drawRoundRect(ctx, rx, ry, boxW, boxH, 2);
    ctx.fillStyle = o.bg || pal.surface;
    ctx.fill();
    ctx.strokeStyle = o.border || pal.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = o.color || pal.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, rx + boxW * 0.5, ry + boxH * 0.5 + 0.5);
    ctx.restore();
  }

  function drawDivider(ctx, x1, y1, x2, y2, pal) {
    ctx.save();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawPlotFrame(ctx, box, pal, title, xLabel, yLabel) {
    ctx.save();
    if (title) {
      ctx.font = FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(title, box.x + 8, box.y + 6);
    }
    if (xLabel) {
      ctx.font = FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(xLabel, box.x + box.w - 8, box.y + box.h - 4);
    }
    if (yLabel) {
      ctx.font = FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(yLabel, box.x + 8, box.y + (title ? 26 : 6));
    }
    ctx.restore();
  }

  function computeTicks(lo, hi, count) {
    const n = Math.max(2, count || 5);
    const span = hi - lo;
    if (!isFinite(span) || Math.abs(span) < 1e-15) return [lo];
    const ticks = [];
    for (let i = 0; i < n; i++) {
      ticks.push(lo + (span * i) / (n - 1));
    }
    return ticks;
  }

  function defaultTickFmt(v) {
    if (!isFinite(v)) return '';
    const av = Math.abs(v);
    if (av < 1e-12) return '0';
    if (Math.abs(v - Math.round(v)) < 1e-6 && av < 1e4) return String(Math.round(v));
    if (av >= 1e3 || av < 1e-2) return v.toExponential(1);
    return av < 1 ? v.toFixed(2) : v.toFixed(1);
  }

  function drawGridAxes(ctx, box, pal, xRange, yRange, opts) {
    const o = opts || {};
    const pad = o.pad || { left: 0, right: 0, top: 0, bottom: 0 };
    const px = box.x + (pad.left || 0);
    const py = box.y + (pad.top || 0);
    const pw = Math.max(10, box.w - (pad.left || 0) - (pad.right || 0));
    const ph = Math.max(10, box.h - (pad.top || 0) - (pad.bottom || 0));
    const plotBox = { x: px, y: py, w: pw, h: ph };

    const xMin = xRange[0];
    const xMax = xRange[1];
    const yMin = yRange[0];
    const yMax = yRange[1];
    const dx = Math.abs(xMax - xMin) > 1e-15 ? (xMax - xMin) : 1;
    const dy = Math.abs(yMax - yMin) > 1e-15 ? (yMax - yMin) : 1;

    function toX(v) { return px + ((v - xMin) / dx) * pw; }
    function toY(v) { return py + ph - ((v - yMin) / dy) * ph; }
    function fromX(sx) { return xMin + ((sx - px) / pw) * dx; }
    function fromY(sy) { return yMin + ((py + ph - sy) / ph) * dy; }

    const xTicks = Array.isArray(o.xTicks) ? o.xTicks : computeTicks(xMin, xMax, o.xTickCount || 5);
    const yTicks = Array.isArray(o.yTicks) ? o.yTicks : computeTicks(yMin, yMax, o.yTickCount || 4);
    const xFmt = typeof o.xFmt === 'function' ? o.xFmt : defaultTickFmt;
    const yFmt = typeof o.yFmt === 'function' ? o.yFmt : defaultTickFmt;

    ctx.save();
    if (o.bg) {
      ctx.fillStyle = o.bg;
      ctx.fillRect(px, py, pw, ph);
    }

    // Subtle gridlines
    ctx.strokeStyle = o.gridColor || pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i < xTicks.length; i++) {
      const gx = toX(xTicks[i]);
      if (gx < px - 0.5 || gx > px + pw + 0.5) continue;
      ctx.beginPath();
      ctx.moveTo(gx, py);
      ctx.lineTo(gx, py + ph);
      ctx.stroke();
    }
    for (let j = 0; j < yTicks.length; j++) {
      const gy = toY(yTicks[j]);
      if (gy < py - 0.5 || gy > py + ph + 0.5) continue;
      ctx.beginPath();
      ctx.moveTo(px, gy);
      ctx.lineTo(px + pw, gy);
      ctx.stroke();
    }

    // Zero axes if inside range
    if (o.zeroLines !== false) {
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.15;
      if (xMin < 0 && xMax > 0) {
        const zx = toX(0);
        ctx.beginPath();
        ctx.moveTo(zx, py);
        ctx.lineTo(zx, py + ph);
        ctx.stroke();
      }
      if (yMin < 0 && yMax > 0) {
        const zy = toY(0);
        ctx.beginPath();
        ctx.moveTo(px, zy);
        ctx.lineTo(px + pw, zy);
        ctx.stroke();
      }
    }

    // 4-sided frame
    if (o.border !== false) {
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, pw, ph);
    }

    // Ticks and tick labels (strict >= 15px floor)
    if (o.showTickLabels !== false) {
      ctx.font = FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;

      if (o.showXTicks !== false) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        let lastLabelRight = -Infinity;
        for (let i = 0; i < xTicks.length; i++) {
          const gx = toX(xTicks[i]);
          if (gx < px - 1 || gx > px + pw + 1) continue;
          ctx.beginPath();
          ctx.moveTo(gx, py + ph);
          ctx.lineTo(gx, py + ph + 4);
          ctx.stroke();
          const txt = xFmt(xTicks[i]);
          const tw = ctx.measureText(txt).width;
          const lx = clamp(gx, px + tw * 0.5, px + pw - tw * 0.5);
          if (lx - tw * 0.5 >= lastLabelRight + 6) {
            ctx.fillText(txt, lx, py + ph + 6);
            lastLabelRight = lx + tw * 0.5;
          }
        }
      }

      if (o.showYTicks !== false) {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        let lastLabelY = Infinity;
        for (let j = 0; j < yTicks.length; j++) {
          const gy = toY(yTicks[j]);
          if (gy < py - 1 || gy > py + ph + 1) continue;
          ctx.beginPath();
          ctx.moveTo(px - 4, gy);
          ctx.lineTo(px, gy);
          ctx.stroke();
          if (Math.abs(gy - lastLabelY) >= 18) {
            ctx.fillText(yFmt(yTicks[j]), px - 7, gy);
            lastLabelY = gy;
          }
        }
      }
    }

    if (o.title) {
      ctx.font = FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(o.title, px, py - 6);
    }
    if (o.xLabel) {
      ctx.font = FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(o.xLabel, px + pw, box.y + box.h - 2);
    }
    if (o.yLabel) {
      ctx.font = FONT_SANS;
      const yTw = ctx.measureText(o.yLabel).width;
      ctx.fillStyle = withAlpha(o.bg || pal.surface, 0.88);
      ctx.fillRect(px + 4, py + 3, yTw + 6, 17);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(o.yLabel, px + 7, py + 4);
    }

    ctx.restore();
    return { toX: toX, toY: toY, fromX: fromX, fromY: fromY, plotBox: plotBox };
  }

  function drawUnitCircle(ctx, cx, cy, R, pal, opts) {
    const o = opts || {};
    const axisScale = o.axisScale || 1.24;
    const halfSpan = R * axisScale;

    ctx.save();

    // Subtle stability region fill inside |mu| < 1
    if (o.shadeStable !== false) {
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(pal.teal, pal.theme === 'light' ? 0.055 : 0.075);
      ctx.fill();
    }

    // Concentric reference rings
    const rings = Array.isArray(o.rings) ? o.rings : [0.5];
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i < rings.length; i++) {
      const rr = R * rings[i];
      if (rr <= 2) continue;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Real and Imaginary axes
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - halfSpan, cy);
    ctx.lineTo(cx + halfSpan, cy);
    ctx.moveTo(cx, cy - halfSpan);
    ctx.lineTo(cx, cy + halfSpan);
    ctx.stroke();

    // Unit circle |mu| = 1
    ctx.save();
    ctx.strokeStyle = o.circleColor || pal.text;
    ctx.lineWidth = o.lineWidth || 1.7;
    if (o.dashed) ctx.setLineDash(Array.isArray(o.dashed) ? o.dashed : [5, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Unit tick marks at +/-1, +/-i
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.3;
    const tk = 4;
    ctx.beginPath();
    ctx.moveTo(cx + R, cy - tk); ctx.lineTo(cx + R, cy + tk);
    ctx.moveTo(cx - R, cy - tk); ctx.lineTo(cx - R, cy + tk);
    ctx.moveTo(cx - tk, cy - R); ctx.lineTo(cx + tk, cy - R);
    ctx.moveTo(cx - tk, cy + R); ctx.lineTo(cx + tk, cy + R);
    ctx.stroke();

    // Optional unit tick numbers and axis labels (strict >= 15px floor, placed cleanly outside |mu| = 1)
    if (o.showLabels !== false && R >= 46) {
      ctx.font = FONT_MONO;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('1', cx + R + 6, cy + 5);
      ctx.textAlign = 'right';
      ctx.fillText('-1', cx - R - 6, cy + 5);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('i', cx - 7, cy - R - 4);
      ctx.textBaseline = 'top';
      ctx.fillText('-i', cx - 7, cy + R + 4);
    }

    if (o.showAxisNames !== false) {
      ctx.font = FONT_SANS;
      ctx.fillStyle = pal.textMuted;
      const reTxt = o.reLabel || 'Re(μ)';
      const imTxt = o.imLabel || 'Im(μ)';
      const reW = ctx.measureText(reTxt).width;
      const maxRx = typeof o.maxRightX === 'number' ? o.maxRightX : Infinity;
      if (cx + R + 6 + reW <= maxRx) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(reTxt, cx + R + 6, cy - 5);
      } else {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(reTxt, Math.min(maxRx - 4, cx + halfSpan), cy - 5);
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(imTxt, cx + 7, cy - R - 4);
    }

    ctx.restore();

    return {
      toX: function (re) { return cx + re * R; },
      toY: function (im) { return cy - im * R; },
      fromX: function (px) { return (px - cx) / R; },
      fromY: function (py) { return (cy - py) / R; }
    };
  }

  let _heatmapCanvas = null;

  function drawHeatmap(ctx, box, grid2D, nx, ny, vMin, vMax, colorFn, opts) {
    if (!grid2D || nx <= 0 || ny <= 0 || box.w <= 0 || box.h <= 0) return;
    const o = opts || {};
    const flipY = !!o.flipY;
    const alpha = typeof o.alpha === 'number' ? clamp(o.alpha, 0, 1) : 1;
    const span = Math.abs(vMax - vMin) > 1e-15 ? (vMax - vMin) : 1;
    const is2D = Array.isArray(grid2D) && (Array.isArray(grid2D[0]) || ArrayBuffer.isView(grid2D[0]));

    const useCoolwarm = !colorFn || colorFn === coolwarm || colorFn === coolwarmRgb;
    const useRdbu = colorFn === rdbu || colorFn === rdbuRgb;

    if (useCoolwarm || useRdbu || o.useImageData) {
      if (!_heatmapCanvas) {
        _heatmapCanvas = document.createElement('canvas');
      }
      if (_heatmapCanvas.width !== nx || _heatmapCanvas.height !== ny) {
        _heatmapCanvas.width = nx;
        _heatmapCanvas.height = ny;
      }
      const offCtx = _heatmapCanvas.getContext('2d');
      const img = offCtx.createImageData(nx, ny);
      const data = img.data;
      const aByte = Math.round(alpha * 255);

      for (let iy = 0; iy < ny; iy++) {
        const srcY = flipY ? (ny - 1 - iy) : iy;
        const row = is2D ? grid2D[srcY] : null;
        for (let ix = 0; ix < nx; ix++) {
          const val = is2D ? row[ix] : grid2D[srcY * nx + ix];
          const t = clamp((val - vMin) / span, 0, 1);
          let rgb;
          if (useRdbu) {
            rgb = rdbuRgb(2 * t - 1);
          } else if (useCoolwarm) {
            rgb = coolwarmRgb(t);
          } else {
            const cOut = colorFn(t);
            rgb = Array.isArray(cOut) ? cOut : parseColorRgb(cOut);
          }
          const idx = (iy * nx + ix) * 4;
          data[idx] = rgb[0];
          data[idx + 1] = rgb[1];
          data[idx + 2] = rgb[2];
          data[idx + 3] = rgb.length >= 4 ? Math.round(rgb[3] * aByte) : aByte;
        }
      }
      offCtx.putImageData(img, 0, 0);

      ctx.save();
      ctx.imageSmoothingEnabled = o.smooth !== false;
      ctx.drawImage(_heatmapCanvas, box.x, box.y, box.w, box.h);
      ctx.restore();
      return;
    }

    // Generic CSS string colorFn fallback
    const cw = box.w / nx;
    const ch = box.h / ny;
    ctx.save();
    for (let iy = 0; iy < ny; iy++) {
      const srcY = flipY ? (ny - 1 - iy) : iy;
      const row = is2D ? grid2D[srcY] : null;
      const y0 = box.y + iy * ch;
      for (let ix = 0; ix < nx; ix++) {
        const val = is2D ? row[ix] : grid2D[srcY * nx + ix];
        const t = clamp((val - vMin) / span, 0, 1);
        ctx.fillStyle = colorFn(t, alpha);
        ctx.fillRect(box.x + ix * cw, y0, cw + 0.6, ch + 0.6);
      }
    }
    ctx.restore();
  }

  function createLabDom(mountEl, opts) {
    const o = opts || {};
    mountEl.innerHTML = '';

    const shell = document.createElement('div');
    shell.className = 'lab-shell';

    let toolbar = null;
    if (o.hasToolbar) {
      toolbar = document.createElement('div');
      toolbar.className = 'lab-toolbar';
      shell.appendChild(toolbar);
    }

    const touchAction = o.touchAction || 'pan-y';
    const stage = document.createElement('div');
    stage.className = 'lab-stage';
    stage.style.position = 'relative';
    stage.style.touchAction = touchAction;
    if (o.cursor) stage.style.cursor = o.cursor;

    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = touchAction;
    canvas.style.cursor = o.cursor || 'default';
    stage.appendChild(canvas);
    shell.appendChild(stage);

    let readoutRow = null;
    const readouts = {};
    if (o.readouts && o.readouts.length) {
      readoutRow = document.createElement('div');
      readoutRow.className = 'lab-readout-row';
      o.readouts.forEach(function (item) {
        const chip = document.createElement('div');
        chip.className = 'lab-readout-chip';
        const keyEl = document.createElement('span');
        keyEl.className = 'lab-readout-key';
        keyEl.innerHTML = formatMathHtml(item.label);
        const valEl = document.createElement('span');
        valEl.className = 'lab-readout-val';
        valEl.textContent = item.value || '--';
        chip.appendChild(keyEl);
        chip.appendChild(valEl);
        readoutRow.appendChild(chip);
        readouts[item.id] = { chip: chip, key: keyEl, val: valEl };
      });
      shell.appendChild(readoutRow);
    }

    let controlsGrid = null;
    const sliders = {};
    if (o.sliders && o.sliders.length) {
      controlsGrid = document.createElement('div');
      controlsGrid.className = 'lab-controls-grid';
      o.sliders.forEach(function (s) {
        const wrap = document.createElement('div');
        wrap.className = 'lab-control';

        const head = document.createElement('div');
        head.className = 'lab-control-head';
        const labelEl = document.createElement('span');
        labelEl.innerHTML = formatMathHtml(s.label);
        const valEl = document.createElement('output');
        valEl.className = 'mono';
        valEl.textContent = s.format ? s.format(s.value) : String(s.value);
        head.appendChild(labelEl);
        head.appendChild(valEl);

        const input = document.createElement('input');
        input.type = 'range';
        input.className = 'lab-slider';
        input.min = String(s.min);
        input.max = String(s.max);
        input.step = String(s.step);
        input.value = String(s.value);
        input.setAttribute('aria-label', s.label);

        wrap.appendChild(head);
        wrap.appendChild(input);
        controlsGrid.appendChild(wrap);
        sliders[s.id] = { wrap: wrap, labelEl: labelEl, valEl: valEl, input: input, spec: s };
      });
      shell.appendChild(controlsGrid);
    }

    let captionEl = null;
    if (o.caption) {
      captionEl = document.createElement('div');
      captionEl.className = 'lab-caption';
      captionEl.innerHTML = formatMathHtml(o.caption);
      shell.appendChild(captionEl);
    }

    mountEl.appendChild(shell);

    return {
      shell: shell,
      toolbar: toolbar,
      stage: stage,
      canvas: canvas,
      readoutRow: readoutRow,
      readouts: readouts,
      controlsGrid: controlsGrid,
      sliders: sliders,
      captionEl: captionEl
    };
  }

  function createPillGroup(parent, items, activeId, onChange) {
    const group = document.createElement('div');
    group.className = 'lab-pill-group';
    const buttons = {};

    function setActive(id) {
      Object.keys(buttons).forEach(function (k) {
        buttons[k].classList.toggle('is-active', k === id);
      });
    }

    items.forEach(function (item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lab-pill' + (item.id === activeId ? ' is-active' : '');
      btn.innerHTML = formatMathHtml(item.label);
      btn.addEventListener('click', function () {
        if (!item.actionOnly) setActive(item.id);
        if (typeof onChange === 'function') onChange(item.id);
      });
      group.appendChild(btn);
      buttons[item.id] = btn;
    });

    if (parent) parent.appendChild(group);
    return { group: group, buttons: buttons, setActive: setActive };
  }

  function createToggleButton(parent, label, active, onClick) {
    let isActive = !!active;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lab-pill' + (isActive ? ' is-active' : '');
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    btn.innerHTML = formatMathHtml(label);

    function setActive(nextVal, silent) {
      isActive = !!nextVal;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      if (!silent && typeof onClick === 'function') {
        onClick(isActive);
      }
    }

    btn.addEventListener('click', function () {
      setActive(!isActive, false);
    });

    if (parent) parent.appendChild(btn);
    return {
      button: btn,
      getActive: function () { return isActive; },
      setActive: setActive,
      setLabel: function (nextLabel) { btn.innerHTML = formatMathHtml(nextLabel); }
    };
  }

  /* ==========================================================================
   * PART 2: GENERIC NUMERICAL LINEAR ALGEBRA & DMD SOLVERS (DMD.LA)
   * ========================================================================== */

  // --- 2.1 Complex Arithmetic ---

  function c(re, im) {
    return { re: re || 0, im: im || 0 };
  }

  function cAdd(a, b) {
    return { re: a.re + b.re, im: a.im + b.im };
  }

  function cSub(a, b) {
    return { re: a.re - b.re, im: a.im - b.im };
  }

  function cMul(a, b) {
    return {
      re: a.re * b.re - a.im * b.im,
      im: a.re * b.im + a.im * b.re
    };
  }

  function cDiv(a, b) {
    const ar = a.re;
    const ai = a.im;
    const br = b.re;
    const bi = b.im;
    if (Math.abs(br) >= Math.abs(bi)) {
      if (br === 0 && bi === 0) return { re: 0, im: 0 };
      const r = bi / br;
      const denom = br + bi * r;
      return { re: (ar + ai * r) / denom, im: (ai - ar * r) / denom };
    }
    const r = br / bi;
    const denom = bi + br * r;
    return { re: (ar * r + ai) / denom, im: (ai * r - ar) / denom };
  }

  function cConj(a) {
    return { re: a.re, im: -a.im };
  }

  function cAbs(a) {
    return Math.hypot(a.re, a.im);
  }

  function cArg(a) {
    return Math.atan2(a.im, a.re);
  }

  function cExp(a) {
    const e = Math.exp(a.re);
    return { re: e * Math.cos(a.im), im: e * Math.sin(a.im) };
  }

  function cLog(a) {
    const r = Math.hypot(a.re, a.im);
    return {
      re: r > 0 ? Math.log(r) : -Infinity,
      im: Math.atan2(a.im, a.re)
    };
  }

  function cSqrt(a) {
    const r = Math.hypot(a.re, a.im);
    if (r === 0) return { re: 0, im: 0 };
    if (a.re >= 0) {
      const u = Math.sqrt(0.5 * (r + a.re));
      return { re: u, im: u > 0 ? a.im / (2 * u) : 0 };
    }
    const v = Math.sqrt(0.5 * (r - a.re)) * (a.im < 0 ? -1 : 1);
    return { re: v !== 0 ? a.im / (2 * v) : 0, im: v };
  }

  function cPow(a, p) {
    if (typeof p === 'number') {
      if (a.re === 0 && a.im === 0) {
        return p === 0 ? { re: 1, im: 0 } : { re: 0, im: 0 };
      }
      const r = Math.hypot(a.re, a.im);
      const th = Math.atan2(a.im, a.re);
      const rp = Math.pow(r, p);
      return { re: rp * Math.cos(p * th), im: rp * Math.sin(p * th) };
    }
    if (a.re === 0 && a.im === 0) return { re: 0, im: 0 };
    return cExp(cMul(p, cLog(a)));
  }

  function cMatVec(Ar, Ai, xr, xi) {
    const m = Ar.length;
    const n = m > 0 ? Ar[0].length : 0;
    const yr = new Array(m);
    const yi = new Array(m);
    for (let i = 0; i < m; i++) {
      let sr = 0;
      let si = 0;
      const arRow = Ar[i];
      const aiRow = Ai ? Ai[i] : null;
      for (let j = 0; j < n; j++) {
        const ar = arRow[j];
        const ai = aiRow ? aiRow[j] : 0;
        const xrj = xr[j];
        const xij = xi ? xi[j] : 0;
        sr += ar * xrj - ai * xij;
        si += ar * xij + ai * xrj;
      }
      yr[i] = sr;
      yi[i] = si;
    }
    return { re: yr, im: yi };
  }

  // --- 2.2 Real Matrix & Vector Primitives ---

  function zeros(m, n) {
    const M = new Array(m);
    for (let i = 0; i < m; i++) {
      const row = new Array(n);
      for (let j = 0; j < n; j++) row[j] = 0;
      M[i] = row;
    }
    return M;
  }

  function eye(n) {
    const M = zeros(n, n);
    for (let i = 0; i < n; i++) M[i][i] = 1;
    return M;
  }

  function clone(A) {
    const m = A.length;
    const M = new Array(m);
    for (let i = 0; i < m; i++) M[i] = A[i].slice();
    return M;
  }

  function transpose(A) {
    const m = A.length;
    const n = m > 0 ? A[0].length : 0;
    const T = zeros(n, m);
    for (let i = 0; i < m; i++) {
      const row = A[i];
      for (let j = 0; j < n; j++) T[j][i] = row[j];
    }
    return T;
  }

  function matMul(A, B) {
    const m = A.length;
    const k = m > 0 ? A[0].length : 0;
    const n = B.length > 0 ? B[0].length : 0;
    const C = zeros(m, n);
    for (let i = 0; i < m; i++) {
      const aRow = A[i];
      const cRow = C[i];
      for (let p = 0; p < k; p++) {
        const aip = aRow[p];
        if (aip === 0) continue;
        const bRow = B[p];
        for (let j = 0; j < n; j++) {
          cRow[j] += aip * bRow[j];
        }
      }
    }
    return C;
  }

  function matVec(A, x) {
    const m = A.length;
    const n = m > 0 ? A[0].length : 0;
    const y = new Array(m);
    for (let i = 0; i < m; i++) {
      let s = 0;
      const row = A[i];
      for (let j = 0; j < n; j++) s += row[j] * x[j];
      y[i] = s;
    }
    return y;
  }

  function vecDot(a, b) {
    let s = 0;
    const n = a.length;
    for (let i = 0; i < n; i++) s += a[i] * b[i];
    return s;
  }

  function vecNorm(a) {
    let scale = 0;
    let ssq = 1;
    const n = a.length;
    for (let i = 0; i < n; i++) {
      const av = Math.abs(a[i]);
      if (av === 0) continue;
      if (scale < av) {
        const r = scale / av;
        ssq = 1 + ssq * r * r;
        scale = av;
      } else {
        const r = av / scale;
        ssq += r * r;
      }
    }
    return scale * Math.sqrt(ssq);
  }

  function froNorm(A) {
    let scale = 0;
    let ssq = 1;
    const m = A.length;
    for (let i = 0; i < m; i++) {
      const row = A[i];
      const n = row.length;
      for (let j = 0; j < n; j++) {
        const av = Math.abs(row[j]);
        if (av === 0) continue;
        if (scale < av) {
          const r = scale / av;
          ssq = 1 + ssq * r * r;
          scale = av;
        } else {
          const r = av / scale;
          ssq += r * r;
        }
      }
    }
    return scale * Math.sqrt(ssq);
  }

  function addMat(A, B, sA, sB) {
    const aScale = typeof sA === 'number' ? sA : 1;
    const bScale = typeof sB === 'number' ? sB : 1;
    const m = A.length;
    const n = m > 0 ? A[0].length : 0;
    const C = new Array(m);
    for (let i = 0; i < m; i++) {
      const row = new Array(n);
      const aRow = A[i];
      const bRow = B[i];
      for (let j = 0; j < n; j++) {
        row[j] = aScale * aRow[j] + bScale * bRow[j];
      }
      C[i] = row;
    }
    return C;
  }

  function scaleMat(A, s) {
    const m = A.length;
    const n = m > 0 ? A[0].length : 0;
    const C = new Array(m);
    for (let i = 0; i < m; i++) {
      const row = new Array(n);
      const aRow = A[i];
      for (let j = 0; j < n; j++) row[j] = aRow[j] * s;
      C[i] = row;
    }
    return C;
  }

  function subMat(A, r0, r1, c0, c1) {
    const rows = Math.max(0, r1 - r0);
    const cols = Math.max(0, c1 - c0);
    const C = new Array(rows);
    for (let i = 0; i < rows; i++) {
      const src = A[r0 + i];
      const row = new Array(cols);
      for (let j = 0; j < cols; j++) row[j] = src[c0 + j];
      C[i] = row;
    }
    return C;
  }

  function hstack(A, B) {
    const m = A.length;
    const nA = m > 0 ? A[0].length : 0;
    const nB = B.length > 0 ? B[0].length : 0;
    const C = new Array(m);
    for (let i = 0; i < m; i++) {
      const row = new Array(nA + nB);
      for (let j = 0; j < nA; j++) row[j] = A[i][j];
      for (let j = 0; j < nB; j++) row[nA + j] = B[i][j];
      C[i] = row;
    }
    return C;
  }

  function vstack(A, B) {
    const mA = A.length;
    const mB = B.length;
    const C = new Array(mA + mB);
    for (let i = 0; i < mA; i++) C[i] = A[i].slice();
    for (let i = 0; i < mB; i++) C[mA + i] = B[i].slice();
    return C;
  }

  function getCol(A, colIdx) {
    const m = A.length;
    const v = new Array(m);
    for (let i = 0; i < m; i++) v[i] = A[i][colIdx];
    return v;
  }

  function solveLinear(A, b) {
    const n = b.length;
    if (n === 0) return [];
    const M = new Array(n);
    const rhs = new Array(n);
    for (let i = 0; i < n; i++) {
      M[i] = A[i].slice();
      rhs[i] = b[i];
    }

    for (let k = 0; k < n; k++) {
      let piv = k;
      let maxVal = Math.abs(M[k][k]);
      for (let i = k + 1; i < n; i++) {
        const av = Math.abs(M[i][k]);
        if (av > maxVal) {
          maxVal = av;
          piv = i;
        }
      }
      if (maxVal < 1e-14) return null;
      if (piv !== k) {
        const tmpRow = M[k];
        M[k] = M[piv];
        M[piv] = tmpRow;
        const tmpB = rhs[k];
        rhs[k] = rhs[piv];
        rhs[piv] = tmpB;
      }
      const diag = M[k][k];
      for (let i = k + 1; i < n; i++) {
        const factor = M[i][k] / diag;
        if (factor === 0) continue;
        M[i][k] = 0;
        for (let j = k + 1; j < n; j++) {
          M[i][j] -= factor * M[k][j];
        }
        rhs[i] -= factor * rhs[k];
      }
    }

    const x = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let s = rhs[i];
      for (let j = i + 1; j < n; j++) {
        s -= M[i][j] * x[j];
      }
      x[i] = s / M[i][i];
    }
    return x;
  }

  function solveComplexLinear(Ar, Ai, br, bi) {
    const n = br.length;
    if (n === 0) return { re: [], im: [] };
    const Mr = new Array(n);
    const Mi = new Array(n);
    const rr = new Array(n);
    const ri = new Array(n);
    for (let i = 0; i < n; i++) {
      Mr[i] = Ar[i].slice();
      Mi[i] = Ai ? Ai[i].slice() : new Array(n).fill(0);
      rr[i] = br[i];
      ri[i] = bi ? bi[i] : 0;
    }

    for (let k = 0; k < n; k++) {
      let piv = k;
      let maxMag = Math.hypot(Mr[k][k], Mi[k][k]);
      for (let i = k + 1; i < n; i++) {
        const mag = Math.hypot(Mr[i][k], Mi[i][k]);
        if (mag > maxMag) {
          maxMag = mag;
          piv = i;
        }
      }
      if (maxMag < 1e-14) return null;
      if (piv !== k) {
        let tmp = Mr[k]; Mr[k] = Mr[piv]; Mr[piv] = tmp;
        tmp = Mi[k]; Mi[k] = Mi[piv]; Mi[piv] = tmp;
        let tb = rr[k]; rr[k] = rr[piv]; rr[piv] = tb;
        tb = ri[k]; ri[k] = ri[piv]; ri[piv] = tb;
      }
      const pVal = { re: Mr[k][k], im: Mi[k][k] };
      for (let i = k + 1; i < n; i++) {
        if (Mr[i][k] === 0 && Mi[i][k] === 0) continue;
        const fac = cDiv({ re: Mr[i][k], im: Mi[i][k] }, pVal);
        Mr[i][k] = 0;
        Mi[i][k] = 0;
        for (let j = k + 1; j < n; j++) {
          const mkjR = Mr[k][j];
          const mkjI = Mi[k][j];
          Mr[i][j] -= fac.re * mkjR - fac.im * mkjI;
          Mi[i][j] -= fac.re * mkjI + fac.im * mkjR;
        }
        const rkR = rr[k];
        const rkI = ri[k];
        rr[i] -= fac.re * rkR - fac.im * rkI;
        ri[i] -= fac.re * rkI + fac.im * rkR;
      }
    }

    const xr = new Array(n);
    const xi = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let sr = rr[i];
      let si = ri[i];
      for (let j = i + 1; j < n; j++) {
        sr -= Mr[i][j] * xr[j] - Mi[i][j] * xi[j];
        si -= Mr[i][j] * xi[j] + Mi[i][j] * xr[j];
      }
      const sol = cDiv({ re: sr, im: si }, { re: Mr[i][i], im: Mi[i][i] });
      xr[i] = sol.re;
      xi[i] = sol.im;
    }
    return { re: xr, im: xi };
  }

  // --- 2.3 Cyclic Jacobi Symmetric Eigensolver ---

  function symEig(S) {
    const n = S.length;
    if (n === 0) return { values: [], vectors: [] };
    if (n === 1) return { values: [S[0][0]], vectors: [[1]] };

    const A = zeros(n, n);
    for (let i = 0; i < n; i++) {
      A[i][i] = S[i][i];
      for (let j = i + 1; j < n; j++) {
        const avg = 0.5 * (S[i][j] + S[j][i]);
        A[i][j] = avg;
        A[j][i] = avg;
      }
    }
    const V = eye(n);
    const normF = froNorm(A);
    if (normF === 0) {
      return { values: new Array(n).fill(0), vectors: V };
    }

    const eps = 1e-15 * normF;
    const maxSweeps = 100;

    for (let sweep = 0; sweep < maxSweeps; sweep++) {
      let maxOff = 0;
      for (let p = 0; p < n - 1; p++) {
        for (let q = p + 1; q < n; q++) {
          const av = Math.abs(A[p][q]);
          if (av > maxOff) maxOff = av;
        }
      }
      if (maxOff <= eps) break;

      for (let p = 0; p < n - 1; p++) {
        for (let q = p + 1; q < n; q++) {
          const apq = A[p][q];
          if (Math.abs(apq) <= 1e-16 * normF) continue;
          const app = A[p][p];
          const aqq = A[q][q];
          const tau = (aqq - app) / (2 * apq);
          const t = tau >= 0
            ? 1 / (tau + Math.hypot(1, tau))
            : -1 / (-tau + Math.hypot(1, tau));
          const cs = 1 / Math.hypot(1, t);
          const sn = t * cs;

          A[p][p] = app - t * apq;
          A[q][q] = aqq + t * apq;
          A[p][q] = 0;
          A[q][p] = 0;

          for (let r = 0; r < n; r++) {
            if (r === p || r === q) continue;
            const arp = A[r][p];
            const arq = A[r][q];
            const nrp = cs * arp - sn * arq;
            const nrq = sn * arp + cs * arq;
            A[r][p] = nrp;
            A[p][r] = nrp;
            A[r][q] = nrq;
            A[q][r] = nrq;
          }

          for (let r = 0; r < n; r++) {
            const vrp = V[r][p];
            const vrq = V[r][q];
            V[r][p] = cs * vrp - sn * vrq;
            V[r][q] = sn * vrp + cs * vrq;
          }
        }
      }
    }

    const idx = new Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    idx.sort(function (i, j) { return A[j][j] - A[i][i]; });

    const values = new Array(n);
    const vectors = zeros(n, n);
    for (let j = 0; j < n; j++) {
      const k = idx[j];
      values[j] = A[k][k];
      for (let i = 0; i < n; i++) vectors[i][j] = V[i][k];
    }
    return { values: values, vectors: vectors };
  }

  // --- 2.4 Thin SVD via One-Sided Hestenes-Jacobi + Two-Pass MGS ---

  function orthonormalizeColumn(U, colIdx, m) {
    // Two-pass Modified Gram-Schmidt against columns 0 .. colIdx - 1
    for (let pass = 0; pass < 2; pass++) {
      for (let prev = 0; prev < colIdx; prev++) {
        let dot = 0;
        for (let i = 0; i < m; i++) dot += U[i][prev] * U[i][colIdx];
        for (let i = 0; i < m; i++) U[i][colIdx] -= dot * U[i][prev];
      }
    }
    let ssq = 0;
    for (let i = 0; i < m; i++) ssq += U[i][colIdx] * U[i][colIdx];
    const nrm = Math.sqrt(ssq);
    if (nrm > 1e-14) {
      for (let i = 0; i < m; i++) U[i][colIdx] /= nrm;
      return true;
    }
    return false;
  }

  function svdTall(A) {
    const m = A.length;
    const n = m > 0 ? A[0].length : 0;
    if (m === 0 || n === 0) {
      return { U: zeros(m, 0), S: [], V: zeros(n, 0) };
    }

    const B = clone(A);
    const V = eye(n);
    const maxSweeps = 60;

    for (let sweep = 0; sweep < maxSweeps; sweep++) {
      let rotated = false;
      for (let p = 0; p < n - 1; p++) {
        for (let q = p + 1; q < n; q++) {
          let alpha = 0;
          let beta = 0;
          let gamma = 0;
          for (let i = 0; i < m; i++) {
            const bip = B[i][p];
            const biq = B[i][q];
            alpha += bip * bip;
            beta += biq * biq;
            gamma += bip * biq;
          }
          if (alpha === 0 || beta === 0) continue;
          if (Math.abs(gamma) <= 1e-15 * Math.sqrt(alpha * beta)) continue;

          rotated = true;
          const zeta = (beta - alpha) / (2 * gamma);
          const t = zeta >= 0
            ? 1 / (zeta + Math.hypot(1, zeta))
            : -1 / (-zeta + Math.hypot(1, zeta));
          const cs = 1 / Math.hypot(1, t);
          const sn = t * cs;

          for (let i = 0; i < m; i++) {
            const bip = B[i][p];
            const biq = B[i][q];
            B[i][p] = cs * bip - sn * biq;
            B[i][q] = sn * bip + cs * biq;
          }
          for (let i = 0; i < n; i++) {
            const vip = V[i][p];
            const viq = V[i][q];
            V[i][p] = cs * vip - sn * viq;
            V[i][q] = sn * vip + cs * viq;
          }
        }
      }
      if (!rotated) break;
    }

    const rawSigma = new Array(n);
    for (let j = 0; j < n; j++) {
      let ssq = 0;
      for (let i = 0; i < m; i++) ssq += B[i][j] * B[i][j];
      rawSigma[j] = Math.sqrt(ssq);
    }

    const idx = new Array(n);
    for (let j = 0; j < n; j++) idx[j] = j;
    idx.sort(function (a, b) { return rawSigma[b] - rawSigma[a]; });

    const S = new Array(n);
    const Vsorted = zeros(n, n);
    const U = zeros(m, n);
    for (let j = 0; j < n; j++) {
      const src = idx[j];
      S[j] = rawSigma[src];
      for (let i = 0; i < n; i++) Vsorted[i][j] = V[i][src];
    }

    const sigTol = 1e-15 * (S[0] || 1);
    for (let j = 0; j < n; j++) {
      const src = idx[j];
      if (S[j] > sigTol) {
        const invS = 1 / S[j];
        for (let i = 0; i < m; i++) U[i][j] = B[i][src] * invS;
        if (orthonormalizeColumn(U, j, m)) continue;
      }
      // Complete null-space column with best orthogonal standard basis vector
      let bestC = 0;
      let bestProj = Infinity;
      for (let cand = 0; cand < m; cand++) {
        let projSq = 0;
        for (let prev = 0; prev < j; prev++) {
          projSq += U[cand][prev] * U[cand][prev];
        }
        if (projSq < bestProj) {
          bestProj = projSq;
          bestC = cand;
        }
      }
      for (let i = 0; i < m; i++) U[i][j] = i === bestC ? 1 : 0;
      orthonormalizeColumn(U, j, m);
    }

    return { U: U, S: S, V: Vsorted };
  }

  function svd(A) {
    const m = A.length;
    const n = m > 0 ? A[0].length : 0;
    if (m === 0 || n === 0) {
      return { U: zeros(m, 0), S: [], V: zeros(n, 0) };
    }
    if (m >= n) {
      return svdTall(A);
    }
    const res = svdTall(transpose(A));
    return { U: res.V, S: res.S, V: res.U };
  }

  // --- 2.5 Pseudoinverse & Linear Least Squares (Real & Complex) ---

  function pinv(A, tol) {
    const m = A.length;
    const n = m > 0 ? A[0].length : 0;
    if (m === 0 || n === 0) return zeros(n, m);
    const dec = svd(A);
    const U = dec.U;
    const S = dec.S;
    const V = dec.V;
    const k = S.length;
    const eps = typeof tol === 'number'
      ? tol
      : 1e-12 * Math.max(m, n) * (S[0] || 1);

    const VSinv = zeros(n, k);
    for (let j = 0; j < k; j++) {
      if (S[j] <= eps) continue;
      const invS = 1 / S[j];
      for (let i = 0; i < n; i++) VSinv[i][j] = V[i][j] * invS;
    }
    return matMul(VSinv, transpose(U));
  }

  function leastSquares(A, b, reg) {
    const m = A.length;
    const n = m > 0 ? A[0].length : 0;
    if (m === 0 || n === 0) return new Array(n).fill(0);
    const rPen = typeof reg === 'number' && reg > 0 ? reg : 0;
    const dec = svd(A);
    const U = dec.U;
    const S = dec.S;
    const V = dec.V;
    const k = S.length;
    const tol = 1e-12 * Math.max(m, n) * (S[0] || 1);

    const coeffs = new Array(k);
    for (let j = 0; j < k; j++) {
      let utb = 0;
      for (let i = 0; i < m; i++) utb += U[i][j] * b[i];
      if (rPen > 0) {
        coeffs[j] = (S[j] / (S[j] * S[j] + rPen)) * utb;
      } else {
        coeffs[j] = S[j] > tol ? utb / S[j] : 0;
      }
    }

    const x = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < k; j++) s += V[i][j] * coeffs[j];
      x[i] = s;
    }
    return x;
  }

  function leastSquaresComplex(Ar, Ai, br, bi, reg) {
    const m = Ar.length;
    const n = m > 0 ? Ar[0].length : 0;
    if (m === 0 || n === 0) {
      return { re: new Array(n).fill(0), im: new Array(n).fill(0) };
    }
    const M = zeros(2 * m, 2 * n);
    const y = new Array(2 * m);
    for (let i = 0; i < m; i++) {
      const arRow = Ar[i];
      const aiRow = Ai ? Ai[i] : null;
      for (let j = 0; j < n; j++) {
        const ar = arRow[j];
        const ai = aiRow ? aiRow[j] : 0;
        M[i][j] = ar;
        M[i][n + j] = -ai;
        M[m + i][j] = ai;
        M[m + i][n + j] = ar;
      }
      y[i] = br[i];
      y[m + i] = bi ? bi[i] : 0;
    }
    const sol = leastSquares(M, y, reg);
    return {
      re: sol.slice(0, n),
      im: sol.slice(n, 2 * n)
    };
  }

  // --- 2.6 Non-Symmetric Real Eigensolver (Hessenberg + Francis Double-Shift QR + dtrevc) ---

  function schur2x2(a, b, cVal, d) {
    if (cVal === 0) {
      return { cs: 1, sn: 0, isReal: true };
    }
    if (b === 0) {
      return { cs: 0, sn: 1, isReal: true };
    }
    const p = 0.5 * (a - d);
    const disc = p * p + b * cVal;
    if (disc >= 0) {
      const sq = Math.sqrt(disc);
      const z = p + (p >= 0 ? sq : -sq);
      const n1 = Math.hypot(z, cVal);
      const n2 = Math.hypot(b, z - 2 * p);
      if (n1 >= n2 && n1 > 0) {
        return { cs: z / n1, sn: cVal / n1, isReal: true };
      }
      if (n2 > 0) {
        return { cs: b / n2, sn: (z - 2 * p) / n2, isReal: true };
      }
      return { cs: 1, sn: 0, isReal: true };
    }
    if (a === d) {
      return { cs: 1, sn: 0, isReal: false };
    }
    const theta = 0.5 * Math.atan2(-2 * p, b + cVal);
    return { cs: Math.cos(theta), sn: Math.sin(theta), isReal: false };
  }

  function hessenbergReduce(A) {
    const n = A.length;
    const H = clone(A);
    const Q = eye(n);

    for (let k = 0; k < n - 2; k++) {
      const m = n - 1 - k;
      let ssq = 0;
      for (let i = 0; i < m; i++) {
        const val = H[k + 1 + i][k];
        ssq += val * val;
      }
      const sigma = Math.sqrt(ssq);
      if (sigma === 0) continue;

      const x0 = H[k + 1][k];
      const alpha = x0 >= 0 ? -sigma : sigma;
      const v = new Array(m);
      v[0] = x0 - alpha;
      for (let i = 1; i < m; i++) v[i] = H[k + 1 + i][k];

      let vSq = 0;
      for (let i = 0; i < m; i++) vSq += v[i] * v[i];
      if (vSq === 0) continue;
      const beta = 2 / vSq;

      // Left multiply: H[k+1..n-1, k..n-1] <- (I - beta v v^T) H[...]
      for (let j = k; j < n; j++) {
        let dot = 0;
        for (let i = 0; i < m; i++) dot += v[i] * H[k + 1 + i][j];
        const sc = beta * dot;
        for (let i = 0; i < m; i++) H[k + 1 + i][j] -= sc * v[i];
      }
      H[k + 1][k] = alpha;
      for (let i = k + 2; i < n; i++) H[i][k] = 0;

      // Right multiply: H[0..n-1, k+1..n-1] <- H[...] (I - beta v v^T)
      for (let i = 0; i < n; i++) {
        let dot = 0;
        const hRow = H[i];
        for (let j = 0; j < m; j++) dot += hRow[k + 1 + j] * v[j];
        const sc = beta * dot;
        for (let j = 0; j < m; j++) hRow[k + 1 + j] -= sc * v[j];
      }

      // Accumulate Q: Q[0..n-1, k+1..n-1] <- Q[...] (I - beta v v^T)
      for (let i = 0; i < n; i++) {
        let dot = 0;
        const qRow = Q[i];
        for (let j = 0; j < m; j++) dot += qRow[k + 1 + j] * v[j];
        const sc = beta * dot;
        for (let j = 0; j < m; j++) qRow[k + 1 + j] -= sc * v[j];
      }
    }

    return { H: H, Q: Q };
  }

  function realSchur(A) {
    const n = A.length;
    if (n === 0) return { T: [], Q: [] };
    if (n === 1) return { T: [[A[0][0]]], Q: [[1]] };

    const hess = hessenbergReduce(A);
    const H = hess.H;
    const Q = hess.Q;
    const normH = froNorm(H);
    if (normH === 0) return { T: H, Q: Q };

    const maxIter = Math.max(200, 60 * n);
    let iter = 0;
    let ihi = n - 1;
    let its = 0;

    while (ihi > 0 && iter < maxIter) {
      // Find active unreduced Hessenberg block [ilo .. ihi]
      let ilo = ihi;
      while (ilo > 0) {
        let sDiag = Math.abs(H[ilo - 1][ilo - 1]) + Math.abs(H[ilo][ilo]);
        if (sDiag < 1e-12 * normH) sDiag = normH;
        if (Math.abs(H[ilo][ilo - 1]) <= 1e-14 * sDiag) {
          H[ilo][ilo - 1] = 0;
          break;
        }
        ilo--;
      }

      const m = ihi - ilo + 1;
      if (m === 1) {
        ihi = ilo - 1;
        its = 0;
        continue;
      }

      if (m === 2) {
        const rot = schur2x2(H[ilo][ilo], H[ilo][ihi], H[ihi][ilo], H[ihi][ihi]);
        const cs = rot.cs;
        const sn = rot.sn;
        if (sn !== 0 || cs !== 1) {
          // Left multiply rows ilo, ihi by G^T for cols ilo .. n-1
          for (let j = ilo; j < n; j++) {
            const t1 = cs * H[ilo][j] + sn * H[ihi][j];
            const t2 = -sn * H[ilo][j] + cs * H[ihi][j];
            H[ilo][j] = t1;
            H[ihi][j] = t2;
          }
          // Right multiply cols ilo, ihi by G for rows 0 .. ihi
          for (let i = 0; i <= ihi; i++) {
            const t1 = cs * H[i][ilo] + sn * H[i][ihi];
            const t2 = -sn * H[i][ilo] + cs * H[i][ihi];
            H[i][ilo] = t1;
            H[i][ihi] = t2;
          }
          // Accumulate Q <- Q G
          for (let i = 0; i < n; i++) {
            const t1 = cs * Q[i][ilo] + sn * Q[i][ihi];
            const t2 = -sn * Q[i][ilo] + cs * Q[i][ihi];
            Q[i][ilo] = t1;
            Q[i][ihi] = t2;
          }
        }
        if (rot.isReal) H[ihi][ilo] = 0;
        ihi = ilo - 1;
        its = 0;
        continue;
      }

      // Francis implicit double-shift QR step on H[ilo..ihi, ilo..ihi]
      its++;
      iter++;

      let s;
      let t;
      if (its % 10 === 0) {
        // Wilkinson exceptional shift to break cyclic / permutation symmetries
        let w = Math.abs(H[ihi][ihi - 1]) + Math.abs(H[ihi - 1][ihi - 2]);
        if (w < 1e-14 * normH) w = normH;
        s = 1.5 * w + (its % 20 === 0 ? 0.13 * H[ihi][ihi] : 0);
        t = w * w;
      } else {
        const h11 = H[ihi - 1][ihi - 1];
        const h12 = H[ihi - 1][ihi];
        const h21 = H[ihi][ihi - 1];
        const h22 = H[ihi][ihi];
        s = h11 + h22;
        t = h11 * h22 - h12 * h21;
      }

      const h00 = H[ilo][ilo];
      const h01 = H[ilo][ilo + 1];
      const h10 = H[ilo + 1][ilo];
      const h11 = H[ilo + 1][ilo + 1];
      const h21 = H[ilo + 2][ilo + 1];

      let x = h00 * (h00 - s) + h01 * h10 + t;
      let y = h10 * (h00 + h11 - s);
      let z = h10 * h21;

      for (let k = ilo; k <= ihi - 1; k++) {
        const isThree = k < ihi - 1;
        if (k > ilo) {
          x = H[k][k - 1];
          y = H[k + 1][k - 1];
          z = isThree ? H[k + 2][k - 1] : 0;
        }

        if (isThree) {
          const scale = Math.abs(x) + Math.abs(y) + Math.abs(z);
          if (scale === 0) continue;
          const xs = x / scale;
          const ys = y / scale;
          const zs = z / scale;
          const nrm = Math.sqrt(xs * xs + ys * ys + zs * zs);
          const alpha = xs >= 0 ? -nrm : nrm;
          const v0 = xs - alpha;
          const v1 = ys;
          const v2 = zs;
          const vSq = v0 * v0 + v1 * v1 + v2 * v2;
          if (vSq === 0) continue;
          const beta = 2 / vSq;

          const jStart = k === ilo ? ilo : k - 1;
          for (let j = jStart; j < n; j++) {
            const dot = v0 * H[k][j] + v1 * H[k + 1][j] + v2 * H[k + 2][j];
            const sc = beta * dot;
            H[k][j] -= sc * v0;
            H[k + 1][j] -= sc * v1;
            H[k + 2][j] -= sc * v2;
          }
          if (k > ilo) {
            H[k + 1][k - 1] = 0;
            H[k + 2][k - 1] = 0;
          }

          const iEnd = Math.min(ihi, k + 3);
          for (let i = 0; i <= iEnd; i++) {
            const hRow = H[i];
            const dot = hRow[k] * v0 + hRow[k + 1] * v1 + hRow[k + 2] * v2;
            const sc = beta * dot;
            hRow[k] -= sc * v0;
            hRow[k + 1] -= sc * v1;
            hRow[k + 2] -= sc * v2;
          }

          for (let i = 0; i < n; i++) {
            const qRow = Q[i];
            const dot = qRow[k] * v0 + qRow[k + 1] * v1 + qRow[k + 2] * v2;
            const sc = beta * dot;
            qRow[k] -= sc * v0;
            qRow[k + 1] -= sc * v1;
            qRow[k + 2] -= sc * v2;
          }
        } else {
          // Final 2x2 bulge elimination at rows/cols [ihi-1, ihi]
          const scale = Math.abs(x) + Math.abs(y);
          if (scale === 0) continue;
          const xs = x / scale;
          const ys = y / scale;
          const nrm = Math.hypot(xs, ys);
          const alpha = xs >= 0 ? -nrm : nrm;
          const v0 = xs - alpha;
          const v1 = ys;
          const vSq = v0 * v0 + v1 * v1;
          if (vSq === 0) continue;
          const beta = 2 / vSq;

          for (let j = k - 1; j < n; j++) {
            const dot = v0 * H[k][j] + v1 * H[k + 1][j];
            const sc = beta * dot;
            H[k][j] -= sc * v0;
            H[k + 1][j] -= sc * v1;
          }
          H[k + 1][k - 1] = 0;

          for (let i = 0; i <= ihi; i++) {
            const hRow = H[i];
            const dot = hRow[k] * v0 + hRow[k + 1] * v1;
            const sc = beta * dot;
            hRow[k] -= sc * v0;
            hRow[k + 1] -= sc * v1;
          }

          for (let i = 0; i < n; i++) {
            const qRow = Q[i];
            const dot = qRow[k] * v0 + qRow[k + 1] * v1;
            const sc = beta * dot;
            qRow[k] -= sc * v0;
            qRow[k + 1] -= sc * v1;
          }
        }
      }
    }

    return { T: H, Q: Q };
  }

  function eigReal(A) {
    const n = A.length;
    if (n === 0) {
      return { values: [], vectorsRe: [], vectorsIm: [], T: [], Q: [] };
    }
    if (n === 1) {
      return {
        values: [{ re: A[0][0], im: 0 }],
        vectorsRe: [[1]],
        vectorsIm: [[0]],
        T: [[A[0][0]]],
        Q: [[1]]
      };
    }

    const schur = realSchur(A);
    const T = schur.T;
    const Q = schur.Q;
    const normT = froNorm(T);
    const epsSmall = 1e-14 * (normT || 1);
    const subTol = 1e-13 * (normT || 1);

    // Parse quasi-upper-triangular block structure of T
    const blocks = [];
    let idx = 0;
    while (idx < n) {
      if (idx < n - 1 && Math.abs(T[idx + 1][idx]) > subTol) {
        const a = T[idx][idx];
        const b = T[idx][idx + 1];
        const cVal = T[idx + 1][idx];
        const d = T[idx + 1][idx + 1];
        const re = 0.5 * (a + d);
        const disc = 0.25 * (a - d) * (a - d) + b * cVal;
        if (disc < 0) {
          blocks.push({
            start: idx,
            size: 2,
            lam: { re: re, im: Math.sqrt(-disc) }
          });
          idx += 2;
          continue;
        }
      }
      blocks.push({
        start: idx,
        size: 1,
        lam: { re: T[idx][idx], im: 0 }
      });
      idx += 1;
    }

    // Compute exact complex eigenvectors via quasi-triangular back-substitution (dtrevc)
    const rawEntries = [];

    for (let bi = 0; bi < blocks.length; bi++) {
      const blk = blocks[bi];
      const p = blk.start;

      if (blk.size === 1) {
        const lam = blk.lam.re;
        const y = new Array(n).fill(0);
        y[p] = 1;

        for (let prev = bi - 1; prev >= 0; prev--) {
          const pBlk = blocks[prev];
          const r = pBlk.start;

          if (pBlk.size === 1) {
            let rhs = 0;
            for (let j = r + 1; j <= p; j++) rhs -= T[r][j] * y[j];
            const diag = T[r][r] - lam;
            if (Math.abs(diag) < epsSmall) {
              if (Math.abs(rhs) < epsSmall) {
                y[r] = 0;
              } else {
                y[r] = rhs / (diag >= 0 ? epsSmall : -epsSmall);
              }
            } else {
              y[r] = rhs / diag;
            }
            if (Math.abs(y[r]) > 1e50) {
              for (let j = r; j <= p; j++) y[j] *= 1e-50;
            }
          } else {
            let rhs0 = 0;
            let rhs1 = 0;
            for (let j = r + 2; j <= p; j++) {
              rhs0 -= T[r][j] * y[j];
              rhs1 -= T[r + 1][j] * y[j];
            }
            const d00 = T[r][r] - lam;
            const d01 = T[r][r + 1];
            const d10 = T[r + 1][r];
            const d11 = T[r + 1][r + 1] - lam;
            let det = d00 * d11 - d01 * d10;
            if (Math.abs(det) < epsSmall * epsSmall) {
              det = det >= 0 ? epsSmall * epsSmall : -epsSmall * epsSmall;
            }
            y[r] = (d11 * rhs0 - d01 * rhs1) / det;
            y[r + 1] = (-d10 * rhs0 + d00 * rhs1) / det;
            if (Math.max(Math.abs(y[r]), Math.abs(y[r + 1])) > 1e50) {
              for (let j = r; j <= p; j++) y[j] *= 1e-50;
            }
          }
        }

        // Back-transform v = Q * y and normalize
        const vr = new Array(n);
        const vi = new Array(n).fill(0);
        let nrmSq = 0;
        for (let i = 0; i < n; i++) {
          let sVal = 0;
          const qRow = Q[i];
          for (let j = 0; j <= p; j++) sVal += qRow[j] * y[j];
          vr[i] = sVal;
          nrmSq += sVal * sVal;
        }
        const nrm = Math.sqrt(nrmSq) || 1;
        for (let i = 0; i < n; i++) vr[i] /= nrm;

        rawEntries.push({
          size: 1,
          mag: Math.abs(lam),
          lam: { re: lam, im: 0 },
          vr: vr,
          vi: vi
        });
      } else {
        // 2x2 complex-conjugate block at rows [p, p+1]
        const re = blk.lam.re;
        const im = blk.lam.im;
        const a = T[p][p];
        const b = T[p][p + 1];
        const cVal = T[p + 1][p];
        const d = T[p + 1][p + 1];

        const yr = new Array(n).fill(0);
        const yi = new Array(n).fill(0);

        if (Math.abs(b) >= Math.abs(cVal)) {
          yr[p] = b;
          yi[p] = 0;
          yr[p + 1] = -(a - re);
          yi[p + 1] = im;
        } else {
          yr[p] = -(d - re);
          yi[p] = im;
          yr[p + 1] = cVal;
          yi[p + 1] = 0;
        }

        for (let prev = bi - 1; prev >= 0; prev--) {
          const pBlk = blocks[prev];
          const r = pBlk.start;

          if (pBlk.size === 1) {
            let rhsR = 0;
            let rhsI = 0;
            for (let j = r + 1; j <= p + 1; j++) {
              rhsR -= T[r][j] * yr[j];
              rhsI -= T[r][j] * yi[j];
            }
            const sol = cDiv({ re: rhsR, im: rhsI }, { re: T[r][r] - re, im: -im });
            yr[r] = sol.re;
            yi[r] = sol.im;
            if (Math.hypot(yr[r], yi[r]) > 1e50) {
              for (let j = r; j <= p + 1; j++) {
                yr[j] *= 1e-50;
                yi[j] *= 1e-50;
              }
            }
          } else {
            let rhs0R = 0, rhs0I = 0;
            let rhs1R = 0, rhs1I = 0;
            for (let j = r + 2; j <= p + 1; j++) {
              rhs0R -= T[r][j] * yr[j];
              rhs0I -= T[r][j] * yi[j];
              rhs1R -= T[r + 1][j] * yr[j];
              rhs1I -= T[r + 1][j] * yi[j];
            }
            const rhs0 = { re: rhs0R, im: rhs0I };
            const rhs1 = { re: rhs1R, im: rhs1I };
            const a00 = { re: T[r][r] - re, im: -im };
            const a01 = { re: T[r][r + 1], im: 0 };
            const a10 = { re: T[r + 1][r], im: 0 };
            const a11 = { re: T[r + 1][r + 1] - re, im: -im };
            let det = cSub(cMul(a00, a11), cMul(a01, a10));

            if (cAbs(det) < epsSmall * epsSmall) {
              if (cAbs(rhs0) + cAbs(rhs1) < epsSmall) {
                yr[r] = 0; yi[r] = 0;
                yr[r + 1] = 0; yi[r + 1] = 0;
              } else {
                det = { re: epsSmall * epsSmall, im: 0 };
                const y0 = cDiv(cSub(cMul(a11, rhs0), cMul(a01, rhs1)), det);
                const y1 = cDiv(cSub(cMul(a00, rhs1), cMul(a10, rhs0)), det);
                yr[r] = y0.re; yi[r] = y0.im;
                yr[r + 1] = y1.re; yi[r + 1] = y1.im;
              }
            } else {
              const y0 = cDiv(cSub(cMul(a11, rhs0), cMul(a01, rhs1)), det);
              const y1 = cDiv(cSub(cMul(a00, rhs1), cMul(a10, rhs0)), det);
              yr[r] = y0.re; yi[r] = y0.im;
              yr[r + 1] = y1.re; yi[r + 1] = y1.im;
            }

            const mx = Math.max(Math.hypot(yr[r], yi[r]), Math.hypot(yr[r + 1], yi[r + 1]));
            if (mx > 1e50) {
              for (let j = r; j <= p + 1; j++) {
                yr[j] *= 1e-50;
                yi[j] *= 1e-50;
              }
            }
          }
        }

        const vr = new Array(n);
        const vi = new Array(n);
        let nrmSq = 0;
        for (let i = 0; i < n; i++) {
          let sr = 0;
          let si = 0;
          const qRow = Q[i];
          for (let j = 0; j <= p + 1; j++) {
            sr += qRow[j] * yr[j];
            si += qRow[j] * yi[j];
          }
          vr[i] = sr;
          vi[i] = si;
          nrmSq += sr * sr + si * si;
        }
        const nrm = Math.sqrt(nrmSq) || 1;
        for (let i = 0; i < n; i++) {
          vr[i] /= nrm;
          vi[i] /= nrm;
        }

        rawEntries.push({
          size: 2,
          mag: Math.hypot(re, im),
          lam: { re: re, im: im },
          vr: vr,
          vi: vi
        });
      }
    }

    // Sort eigenpairs by descending |lambda|, keeping conjugate pairs adjacent (+im then -im)
    rawEntries.sort(function (a, b) {
      if (Math.abs(b.mag - a.mag) > 1e-12) return b.mag - a.mag;
      return b.lam.re - a.lam.re;
    });

    const values = [];
    const vectorsRe = zeros(n, n);
    const vectorsIm = zeros(n, n);
    let col = 0;
    for (let k = 0; k < rawEntries.length; k++) {
      const e = rawEntries[k];
      if (e.size === 1) {
        values.push(e.lam);
        for (let i = 0; i < n; i++) {
          vectorsRe[i][col] = e.vr[i];
          vectorsIm[i][col] = 0;
        }
        col += 1;
      } else {
        values.push({ re: e.lam.re, im: e.lam.im });
        values.push({ re: e.lam.re, im: -e.lam.im });
        for (let i = 0; i < n; i++) {
          vectorsRe[i][col] = e.vr[i];
          vectorsIm[i][col] = e.vi[i];
          vectorsRe[i][col + 1] = e.vr[i];
          vectorsIm[i][col + 1] = -e.vi[i];
        }
        col += 2;
      }
    }

    return {
      values: values,
      vectorsRe: vectorsRe,
      vectorsIm: vectorsIm,
      T: T,
      Q: Q
    };
  }

  // --- 2.7 Gavish & Donoho (2014) Optimal Hard SVD Threshold ---

  function gavishDonohoThreshold(S, m, n) {
    if (!S || S.length === 0) {
      return { tau: 0, omega: 0, beta: 1, median: 0, rank: 0 };
    }
    const dimM = typeof m === 'number' && m > 0 ? m : S.length;
    const dimN = typeof n === 'number' && n > 0 ? n : S.length;
    const beta = Math.min(dimM, dimN) / Math.max(dimM, dimN);
    const omega = 0.56 * beta * beta * beta - 0.95 * beta * beta + 1.82 * beta + 1.43;

    const sorted = S.slice().sort(function (a, b) { return a - b; });
    const mid = Math.floor(sorted.length / 2);
    const med = sorted.length % 2 === 1
      ? sorted[mid]
      : 0.5 * (sorted[mid - 1] + sorted[mid]);
    const tau = omega * med;

    let rank = 0;
    for (let i = 0; i < S.length; i++) {
      if (S[i] > tau) rank++;
    }
    if (rank === 0 && S[0] > 0) rank = 1;

    return { tau: tau, omega: omega, beta: beta, median: med, rank: rank };
  }

  // --- 2.8 Shared DMD Vandermonde Gram Matrix P & Correlation Vector q ---

  function buildVandermonde(mu, numSteps) {
    const r = mu.length;
    const Vr = zeros(r, numSteps);
    const Vi = zeros(r, numSteps);
    for (let k = 0; k < r; k++) {
      let curR = 1;
      let curI = 0;
      const mr = mu[k].re;
      const mi = mu[k].im;
      for (let j = 0; j < numSteps; j++) {
        Vr[k][j] = curR;
        Vi[k][j] = curI;
        const nextR = curR * mr - curI * mi;
        const nextI = curR * mi + curI * mr;
        if (Math.hypot(nextR, nextI) < 1e120) {
          curR = nextR;
          curI = nextI;
        }
      }
    }
    return { re: Vr, im: Vi };
  }

  function dmdGram(PhiRe, PhiIm, mu, Xfull) {
    const n = PhiRe.length;
    const r = mu.length;
    const M = Xfull.length > 0 ? Xfull[0].length : 0;

    // G_Phi = Phi^* Phi (r x r Hermitian)
    const GpR = zeros(r, r);
    const GpI = zeros(r, r);
    for (let i = 0; i < r; i++) {
      for (let j = i; j < r; j++) {
        let sr = 0;
        let si = 0;
        for (let row = 0; row < n; row++) {
          const air = PhiRe[row][i];
          const aii = PhiIm ? PhiIm[row][i] : 0;
          const bjr = PhiRe[row][j];
          const bji = PhiIm ? PhiIm[row][j] : 0;
          // conj(a) * b = (air - i aii)(bjr + i bji)
          sr += air * bjr + aii * bji;
          si += air * bji - aii * bjr;
        }
        GpR[i][j] = sr;
        GpI[i][j] = si;
        GpR[j][i] = sr;
        GpI[j][i] = -si;
      }
    }

    // Vandermonde V (r x M) and G_V = V V^* (r x r Hermitian)
    const Vand = buildVandermonde(mu, M);
    const Vr = Vand.re;
    const Vi = Vand.im;
    const GvR = zeros(r, r);
    const GvI = zeros(r, r);
    for (let i = 0; i < r; i++) {
      for (let j = i; j < r; j++) {
        let sr = 0;
        let si = 0;
        for (let t = 0; t < M; t++) {
          const vir = Vr[i][t];
          const vii = Vi[i][t];
          const vjr = Vr[j][t];
          const vji = Vi[j][t];
          // v_i * conj(v_j)
          sr += vir * vjr + vii * vji;
          si += vii * vjr - vir * vji;
        }
        GvR[i][j] = sr;
        GvI[i][j] = si;
        GvR[j][i] = sr;
        GvI[j][i] = -si;
      }
    }

    // P = (Phi^* Phi) .* conj(V V^*) (r x r Hermitian PSD)
    const PR = zeros(r, r);
    const PI = zeros(r, r);
    for (let i = 0; i < r; i++) {
      for (let j = 0; j < r; j++) {
        // Gp * conj(Gv) = (GpR + i GpI)(GvR - i GvI)
        PR[i][j] = GpR[i][j] * GvR[i][j] + GpI[i][j] * GvI[i][j];
        PI[i][j] = GpI[i][j] * GvR[i][j] - GpR[i][j] * GvI[i][j];
      }
    }

    // q_k = sum_{t=0}^{M-1} (Phi^* X)_{k, t} * conj(V_{k, t})
    const qR = new Array(r).fill(0);
    const qI = new Array(r).fill(0);
    for (let k = 0; k < r; k++) {
      let sr = 0;
      let si = 0;
      for (let t = 0; t < M; t++) {
        let pxR = 0;
        let pxI = 0;
        for (let row = 0; row < n; row++) {
          const xrt = Xfull[row][t];
          pxR += PhiRe[row][k] * xrt;
          pxI -= (PhiIm ? PhiIm[row][k] : 0) * xrt;
        }
        const vkr = Vr[k][t];
        const vki = Vi[k][t];
        // (pxR + i pxI) * (vkr - i vki)
        sr += pxR * vkr + pxI * vki;
        si += pxI * vkr - pxR * vki;
      }
      qR[k] = sr;
      qI[k] = si;
    }

    return { PR: PR, PI: PI, qR: qR, qI: qI, VandR: Vr, VandI: Vi };
  }

  function makeDmdReconstructor(PhiRe, PhiIm, mu, dtDefault, bInitRe, bInitIm, bOptRe, bOptIm) {
    const n = PhiRe.length;
    const r = mu.length;
    return function reconstruct(tIndexOrTime, dtArg, useOpt, activeMask) {
      const bR = useOpt ? bOptRe : bInitRe;
      const bI = useOpt ? bOptIm : bInitIm;
      const power = typeof dtArg === 'number' && dtArg > 0
        ? (tIndexOrTime / dtArg)
        : tIndexOrTime;

      const coeffR = new Array(r);
      const coeffI = new Array(r);
      for (let k = 0; k < r; k++) {
        if (activeMask && !activeMask[k]) {
          coeffR[k] = 0;
          coeffI[k] = 0;
          continue;
        }
        const ev = cPow(mu[k], power);
        coeffR[k] = bR[k] * ev.re - bI[k] * ev.im;
        coeffI[k] = bR[k] * ev.im + bI[k] * ev.re;
      }

      const xHat = new Array(n);
      for (let i = 0; i < n; i++) {
        let s = 0;
        const pr = PhiRe[i];
        const pi = PhiIm[i];
        for (let k = 0; k < r; k++) {
          s += pr[k] * coeffR[k] - pi[k] * coeffI[k];
        }
        xHat[i] = s;
      }
      return xHat;
    };
  }

  function computeOptimalAmplitudes(PhiRe, PhiIm, mu, Xfull, reg) {
    const r = mu.length;
    if (r === 0) return { re: [], im: [] };
    const gram = dmdGram(PhiRe, PhiIm, mu, Xfull);
    const PR = clone(gram.PR);
    const PI = clone(gram.PI);
    const rPen = typeof reg === 'number' && reg > 0 ? reg : 0;
    if (rPen > 0) {
      for (let i = 0; i < r; i++) PR[i][i] += rPen;
    }
    const sol = solveComplexLinear(PR, PI, gram.qR, gram.qI);
    if (sol) return sol;
    // Fallback to SVD-based complex least squares if P is nearly singular
    let tr = 0;
    for (let i = 0; i < r; i++) tr += Math.abs(gram.PR[i][i]);
    const ridge = Math.max(rPen, 1e-12 * (tr / r || 1));
    return leastSquaresComplex(gram.PR, gram.PI, gram.qR, gram.qI, ridge);
  }

  // --- 2.9 Exact & Projected DMD (Tu et al. 2014) ---

  function exactDMD(X, Xp, r, opts) {
    const o = opts || {};
    const dt = typeof o.dt === 'number' && o.dt > 0 ? o.dt : 1.0;
    const tol = typeof o.tol === 'number' ? o.tol : 1e-12;
    const reg = typeof o.reg === 'number' && o.reg > 0 ? o.reg : 0;

    const n = X.length;
    const m = n > 0 ? X[0].length : 0;
    const dec = svd(X);
    const U = dec.U;
    const S = dec.S;
    const V = dec.V;

    let rPos = 0;
    const sTol = tol * (S[0] || 1);
    for (let i = 0; i < S.length; i++) {
      if (S[i] > sTol) rPos++;
    }
    if (rPos === 0) {
      return {
        U: U, S: S, V: V, r: 0, Atilde: [], mu: [], omega: [],
        PhiRe: zeros(n, 0), PhiIm: zeros(n, 0),
        PhiProjRe: zeros(n, 0), PhiProjIm: zeros(n, 0),
        bInitRe: [], bInitIm: [], bOptRe: [], bOptIm: [],
        reconstruct: function () { return new Array(n).fill(0); }
      };
    }

    const rEff = Math.max(1, Math.min(r > 0 ? Math.floor(r) : rPos, rPos));
    const Ur = subMat(U, 0, n, 0, rEff);
    const Sr = S.slice(0, rEff);
    const Vr = subMat(V, 0, m, 0, rEff);

    // XpVrSinv = Xp * Vr * Sigma_r^{-1} (n x rEff)
    const XpVr = matMul(Xp, Vr);
    const XpVrSinv = zeros(n, rEff);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < rEff; j++) {
        XpVrSinv[i][j] = XpVr[i][j] / Sr[j];
      }
    }

    // Reduced operator Atilde = U_r^T * Xp * V_r * Sigma_r^{-1}
    const Atilde = matMul(transpose(Ur), XpVrSinv);
    const eig = eigReal(Atilde);
    const mu = eig.values;
    const WRe = eig.vectorsRe;
    const WIm = eig.vectorsIm;

    // Exact DMD modes Phi = Xp * V_r * Sigma_r^{-1} * W
    const PhiRe = matMul(XpVrSinv, WRe);
    const PhiIm = matMul(XpVrSinv, WIm);

    // Projected DMD modes Phi_proj = U_r * W
    const PhiProjRe = matMul(Ur, WRe);
    const PhiProjIm = matMul(Ur, WIm);

    // Continuous eigenvalues omega = ln(mu) / dt
    const omega = new Array(rEff);
    for (let k = 0; k < rEff; k++) {
      if (cAbs(mu[k]) > 1e-15) {
        const lg = cLog(mu[k]);
        omega[k] = { re: lg.re / dt, im: lg.im / dt };
      } else {
        omega[k] = { re: -1e6, im: 0 };
      }
    }

    // Initial-condition amplitudes b_init = Phi^+ x_0
    const x0 = getCol(X, 0);
    const bInit = leastSquaresComplex(PhiRe, PhiIm, x0, null, reg);

    // Optimal Vandermonde amplitudes b_opt minimizing ||Xfull - Phi diag(b) V_mu||_F^2
    const Xfull = o.Xfull || X;
    const bOpt = computeOptimalAmplitudes(PhiRe, PhiIm, mu, Xfull, reg);

    const reconstruct = makeDmdReconstructor(
      PhiRe, PhiIm, mu, dt, bInit.re, bInit.im, bOpt.re, bOpt.im
    );

    return {
      U: U,
      S: S,
      V: V,
      r: rEff,
      Atilde: Atilde,
      mu: mu,
      omega: omega,
      PhiRe: PhiRe,
      PhiIm: PhiIm,
      PhiProjRe: PhiProjRe,
      PhiProjIm: PhiProjIm,
      bInitRe: bInit.re,
      bInitIm: bInit.im,
      bOptRe: bOpt.re,
      bOptIm: bOpt.im,
      reconstruct: reconstruct
    };
  }

  // --- 2.10 Forward-Backward DMD (Dawson et al. 2016) ---

  function fbDMD(X, Xp, r, opts) {
    const o = opts || {};
    const dt = typeof o.dt === 'number' && o.dt > 0 ? o.dt : 1.0;
    const tol = typeof o.tol === 'number' ? o.tol : 1e-12;
    const reg = typeof o.reg === 'number' && o.reg > 0 ? o.reg : 0;

    const n = X.length;
    const m = n > 0 ? X[0].length : 0;
    const dec = svd(X);
    const U = dec.U;
    const S = dec.S;
    const V = dec.V;

    let rPos = 0;
    const sTol = tol * (S[0] || 1);
    for (let i = 0; i < S.length; i++) {
      if (S[i] > sTol) rPos++;
    }
    if (rPos === 0) return exactDMD(X, Xp, r, opts);

    const rEff = Math.max(1, Math.min(r > 0 ? Math.floor(r) : rPos, rPos));
    const Ur = subMat(U, 0, n, 0, rEff);
    const Sr = S.slice(0, rEff);
    const Vr = subMat(V, 0, m, 0, rEff);
    const UrT = transpose(Ur);

    // Projected coordinates in shared POD basis U_r
    const Z0 = matMul(UrT, X);
    const Z1 = matMul(UrT, Xp);

    // Forward operator Af = Z1 * Z0^+ = U_r^T * Xp * V_r * Sigma_r^{-1}
    const XpVr = matMul(Xp, Vr);
    const XpVrSinv = zeros(n, rEff);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < rEff; j++) XpVrSinv[i][j] = XpVr[i][j] / Sr[j];
    }
    const Af = matMul(UrT, XpVrSinv);

    // Backward operator Ab = Z0 * Z1^+
    const Ab = matMul(Z0, pinv(Z1, tol));
    const AbInv = pinv(Ab, tol);

    // Debiased squared operator M = Af * Ab^{-1}
    const M = matMul(Af, AbInv);
    const eigM = eigReal(M);
    const eigF = eigReal(Af);
    const WRe = eigM.vectorsRe;
    const WIm = eigM.vectorsIm;

    // Exact square root picking principal branch aligned with forward Rayleigh quotient
    const muFb = new Array(rEff);
    for (let k = 0; k < rEff; k++) {
      // Handle degenerate negative-real pair (pure +/- i*omega eigenvalues where A^2 = -omega^2 I)
      if (k < rEff - 1 &&
          Math.abs(eigM.values[k].im) < 1e-10 && eigM.values[k].re < 0 &&
          Math.abs(eigM.values[k + 1].im) < 1e-10 && eigM.values[k + 1].re < 0 &&
          Math.abs(eigM.values[k].re - eigM.values[k + 1].re) <= 1e-5 * Math.abs(eigM.values[k].re)) {
        const mag = Math.sqrt(-0.5 * (eigM.values[k].re + eigM.values[k + 1].re));
        muFb[k] = { re: 0, im: mag };
        muFb[k + 1] = { re: 0, im: -mag };
        k += 1;
        continue;
      }
      let root = cSqrt(eigM.values[k]);
      const wr = getCol(WRe, k);
      const wi = getCol(WIm, k);
      const Afw = cMatVec(Af, null, wr, wi);
      // w^* (Af w)
      let rayR = 0;
      let rayI = 0;
      for (let i = 0; i < rEff; i++) {
        rayR += wr[i] * Afw.re[i] + wi[i] * Afw.im[i];
        rayI += wr[i] * Afw.im[i] - wi[i] * Afw.re[i];
      }
      if (root.re * rayR + root.im * rayI < 0) {
        root = { re: -root.re, im: -root.im };
      }
      muFb[k] = root;
    }

    // Reconstruct real reduced operator Atilde = Re(W diag(muFb) W^{-1})
    let Afb = zeros(rEff, rEff);
    const WinvR = zeros(rEff, rEff);
    const WinvI = zeros(rEff, rEff);
    let invOk = true;
    for (let j = 0; j < rEff; j++) {
      const ej = new Array(rEff).fill(0);
      ej[j] = 1;
      const colSol = solveComplexLinear(WRe, WIm, ej, null);
      if (!colSol) {
        invOk = false;
        break;
      }
      for (let i = 0; i < rEff; i++) {
        WinvR[i][j] = colSol.re[i];
        WinvI[i][j] = colSol.im[i];
      }
    }
    if (invOk) {
      for (let i = 0; i < rEff; i++) {
        for (let j = 0; j < rEff; j++) {
          let sr = 0;
          for (let k = 0; k < rEff; k++) {
            const wkMuR = WRe[i][k] * muFb[k].re - WIm[i][k] * muFb[k].im;
            const wkMuI = WRe[i][k] * muFb[k].im + WIm[i][k] * muFb[k].re;
            sr += wkMuR * WinvR[k][j] - wkMuI * WinvI[k][j];
          }
          Afb[i][j] = sr;
        }
      }
    } else {
      Afb = Af;
    }

    const PhiRe = matMul(XpVrSinv, WRe);
    const PhiIm = matMul(XpVrSinv, WIm);
    const PhiProjRe = matMul(Ur, WRe);
    const PhiProjIm = matMul(Ur, WIm);

    const omega = new Array(rEff);
    for (let k = 0; k < rEff; k++) {
      if (cAbs(muFb[k]) > 1e-15) {
        const lg = cLog(muFb[k]);
        omega[k] = { re: lg.re / dt, im: lg.im / dt };
      } else {
        omega[k] = { re: -1e6, im: 0 };
      }
    }

    const x0 = getCol(X, 0);
    const bInit = leastSquaresComplex(PhiRe, PhiIm, x0, null, reg);
    const bOpt = computeOptimalAmplitudes(PhiRe, PhiIm, muFb, o.Xfull || X, reg);
    const reconstruct = makeDmdReconstructor(
      PhiRe, PhiIm, muFb, dt, bInit.re, bInit.im, bOpt.re, bOpt.im
    );

    return {
      U: U,
      S: S,
      V: V,
      r: rEff,
      Af: Af,
      Ab: Ab,
      Atilde: Afb,
      mu: muFb,
      muForward: eigF.values,
      omega: omega,
      PhiRe: PhiRe,
      PhiIm: PhiIm,
      PhiProjRe: PhiProjRe,
      PhiProjIm: PhiProjIm,
      bInitRe: bInit.re,
      bInitIm: bInit.im,
      bOptRe: bOpt.re,
      bOptIm: bOpt.im,
      reconstruct: reconstruct
    };
  }

  // --- 2.11 Total Least Squares DMD (Hemati et al. 2017) ---

  function tlsDMD(X, Xp, r, opts) {
    const o = opts || {};
    const m = X.length > 0 ? X[0].length : 0;
    const Z = vstack(X, Xp);
    const decZ = svd(Z);
    const Sz = decZ.S;
    const Vz = decZ.V;
    const rEff = Math.max(1, Math.min(r > 0 ? Math.floor(r) : Sz.length, Sz.length));
    const Vq = subMat(Vz, 0, m, 0, rEff);
    const VqT = transpose(Vq);

    // Project both X and Xp onto denoised temporal basis Q = V_q V_q^T
    const Xtilde = matMul(matMul(X, Vq), VqT);
    const Xptilde = matMul(matMul(Xp, Vq), VqT);

    const nextOpts = {
      dt: o.dt,
      tol: o.tol,
      reg: o.reg,
      Xfull: o.Xfull || X
    };
    const res = exactDMD(Xtilde, Xptilde, rEff, nextOpts);
    res.Vq = Vq;
    res.Sz = Sz;
    res.Xtilde = Xtilde;
    res.Xptilde = Xptilde;
    return res;
  }

  // --- 2.12 DMD with Control (Proctor et al. 2016) ---

  function dmdc(X, Xp, U, r, p) {
    const n = X.length;
    const m = n > 0 ? X[0].length : 0;
    const Umat = (U && U.length > 0 && typeof U[0] === 'number') ? [U] : U;
    const q = Umat ? Umat.length : 0;

    const Omega = q > 0 ? vstack(X, Umat) : clone(X);
    const decOm = svd(Omega);
    const Uom = decOm.U;
    const Som = decOm.S;
    const Vom = decOm.V;

    const omTol = 1e-12 * (Som[0] || 1);
    let pPos = 0;
    for (let i = 0; i < Som.length; i++) {
      if (Som[i] > omTol) pPos++;
    }
    const pEff = Math.max(1, Math.min(p > 0 ? Math.floor(p) : pPos, Math.max(1, pPos)));

    const U1 = subMat(Uom, 0, n, 0, pEff);
    const U2 = q > 0 ? subMat(Uom, n, n + q, 0, pEff) : zeros(0, pEff);
    const SomP = Som.slice(0, pEff);
    const VomP = subMat(Vom, 0, m, 0, pEff);

    const decXp = svd(Xp);
    const Uhat = decXp.U;
    const Shat = decXp.S;
    const xpTol = 1e-12 * (Shat[0] || 1);
    let rPos = 0;
    for (let i = 0; i < Shat.length; i++) {
      if (Shat[i] > xpTol) rPos++;
    }
    const rEff = Math.max(1, Math.min(r > 0 ? Math.floor(r) : rPos, Math.max(1, rPos)));
    const UhatR = subMat(Uhat, 0, n, 0, rEff);
    const UhatRT = transpose(UhatR);

    // Xp * Vom_p * Som_p^{-1} (n x pEff)
    const XpVom = matMul(Xp, VomP);
    const XpVomSinv = zeros(n, pEff);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < pEff; j++) {
        XpVomSinv[i][j] = SomP[j] > omTol ? XpVom[i][j] / SomP[j] : 0;
      }
    }

    const U1T = transpose(U1);
    const U2T = q > 0 ? transpose(U2) : zeros(pEff, 0);

    // Reduced operators in UhatR basis
    const Atilde = matMul(matMul(UhatRT, XpVomSinv), matMul(U1T, UhatR));
    const Btilde = q > 0 ? matMul(matMul(UhatRT, XpVomSinv), U2T) : zeros(rEff, 0);

    // Full-space operators A (n x n) and B (n x q)
    const A = rEff >= n
      ? matMul(XpVomSinv, U1T)
      : matMul(matMul(UhatR, Atilde), UhatRT);
    const B = q > 0
      ? (rEff >= n ? matMul(XpVomSinv, U2T) : matMul(UhatR, Btilde))
      : zeros(n, 0);

    const eig = eigReal(Atilde);
    const mu = eig.values;
    const U1TUhat = matMul(U1T, UhatR);
    const PhiRe = matMul(XpVomSinv, matMul(U1TUhat, eig.vectorsRe));
    const PhiIm = matMul(XpVomSinv, matMul(U1TUhat, eig.vectorsIm));

    const AX = matMul(A, X);
    const Xpred = q > 0 ? addMat(AX, matMul(B, Umat), 1, 1) : AX;
    const residualNorm = froNorm(addMat(Xp, Xpred, 1, -1));
    const relError = residualNorm / (froNorm(Xp) || 1);

    function simulate(x0, Uctrl) {
      const uArr = (Uctrl && Uctrl.length > 0 && typeof Uctrl[0] === 'number') ? [Uctrl] : Uctrl;
      const steps = uArr && uArr.length > 0 ? uArr[0].length : 0;
      const traj = [x0.slice()];
      let cur = x0.slice();
      for (let k = 0; k < steps; k++) {
        const next = matVec(A, cur);
        if (q > 0 && uArr && uArr.length === q) {
          const uk = getCol(uArr, k);
          const buk = matVec(B, uk);
          for (let i = 0; i < n; i++) next[i] += buk[i];
        }
        traj.push(next);
        cur = next;
      }
      return traj;
    }

    return {
      A: A,
      B: B,
      Atilde: Atilde,
      Btilde: Btilde,
      Uhat: UhatR,
      mu: mu,
      PhiRe: PhiRe,
      PhiIm: PhiIm,
      residualNorm: residualNorm,
      relError: relError,
      r: rEff,
      p: pEff,
      simulate: simulate
    };
  }

  // --- 2.13 Extended DMD (Williams, Kevrekidis, Rowley 2015) ---

  function edmd(X, Xp, liftFn, reg) {
    const n = X.length;
    const m = n > 0 ? X[0].length : 0;
    const rPen = typeof reg === 'number' && reg > 0 ? reg : 0;

    const firstLift = m > 0 ? liftFn(getCol(X, 0)) : [];
    const L = firstLift.length;
    const Psi = zeros(L, m);
    const Psip = zeros(L, m);

    for (let k = 0; k < m; k++) {
      const z0 = k === 0 ? firstLift : liftFn(getCol(X, k));
      const z1 = liftFn(getCol(Xp, k));
      for (let i = 0; i < L; i++) {
        Psi[i][k] = z0[i];
        Psip[i][k] = z1[i];
      }
    }

    // Solve K = Psip * Psi^+_reg via thin SVD of Psi
    const dec = svd(Psi);
    const U = dec.U;
    const S = dec.S;
    const V = dec.V;
    const rK = S.length;
    const tol = 1e-12 * Math.max(L, m) * (S[0] || 1);

    const d = new Array(rK);
    for (let j = 0; j < rK; j++) {
      if (rPen > 0) {
        d[j] = S[j] / (S[j] * S[j] + rPen);
      } else {
        d[j] = S[j] > tol ? 1 / S[j] : 0;
      }
    }

    // PsiPinv = V * diag(d) * U^T (m x L)
    const Vd = zeros(m, rK);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < rK; j++) Vd[i][j] = V[i][j] * d[j];
    }
    const PsiPinv = matMul(Vd, transpose(U));
    const K = matMul(Psip, PsiPinv);
    const C = matMul(X, PsiPinv);

    const eig = eigReal(K);
    const relError = froNorm(addMat(Psip, matMul(K, Psi), 1, -1)) / (froNorm(Psip) || 1);

    function predict(x0, steps) {
      const nSteps = Math.max(0, Math.floor(steps || 0));
      let z = liftFn(x0).slice();
      const states = [x0.slice()];
      const lifted = [z.slice()];
      for (let k = 0; k < nSteps; k++) {
        z = matVec(K, z);
        lifted.push(z.slice());
        states.push(matVec(C, z));
      }
      return { states: states, lifted: lifted };
    }

    return {
      K: K,
      C: C,
      Psi: Psi,
      Psip: Psip,
      mu: eig.values,
      eigvecs: { re: eig.vectorsRe, im: eig.vectorsIm },
      liftFn: liftFn,
      relError: relError,
      predict: predict
    };
  }

  // --- 2.14 Delay-Embedded Hankel Matrix & Hankel DMD ---

  function buildHankel(series, d) {
    const delays = Math.max(1, Math.floor(d || 1));
    if (!series || series.length === 0) return [];
    const isMulti = Array.isArray(series[0]) || ArrayBuffer.isView(series[0]);

    if (!isMulti) {
      const T = series.length;
      const ncols = T - delays + 1;
      if (ncols < 1) return [];
      const H = zeros(delays, ncols);
      for (let i = 0; i < delays; i++) {
        for (let j = 0; j < ncols; j++) {
          H[i][j] = series[i + j];
        }
      }
      return H;
    }

    const nCh = series.length;
    const T = series[0].length;
    const ncols = T - delays + 1;
    if (ncols < 1) return [];
    const H = zeros(nCh * delays, ncols);
    for (let i = 0; i < delays; i++) {
      for (let ch = 0; ch < nCh; ch++) {
        const row = H[i * nCh + ch];
        const src = series[ch];
        for (let j = 0; j < ncols; j++) {
          row[j] = src[i + j];
        }
      }
    }
    return H;
  }

  function hankelDMD(series, d, r, opts) {
    const H = buildHankel(series, d);
    const rows = H.length;
    const ncols = rows > 0 ? H[0].length : 0;
    if (rows === 0 || ncols < 2) {
      return {
        H: H, H0: [], H1: [], d: d,
        U: [], S: [], V: [], r: 0, Atilde: [], mu: [], omega: [],
        PhiRe: [], PhiIm: [], PhiProjRe: [], PhiProjIm: [],
        bInitRe: [], bInitIm: [], bOptRe: [], bOptIm: [],
        reconstruct: function () { return []; }
      };
    }
    const H0 = subMat(H, 0, rows, 0, ncols - 1);
    const H1 = subMat(H, 0, rows, 1, ncols);
    const res = exactDMD(H0, H1, r, opts);
    res.H = H;
    res.H0 = H0;
    res.H1 = H1;
    res.d = d;
    return res;
  }

  // --- 2.15 Sparsity-Promoting DMD via ADMM + Polishing (Jovanovic et al. 2014) ---

  function spDMD(PhiRe, PhiIm, mu, Xfull, gamma) {
    const n = PhiRe.length;
    const r = mu.length;
    const M = Xfull.length > 0 ? Xfull[0].length : 0;
    const xNorm = froNorm(Xfull) || 1;
    const gam = Math.max(0, typeof gamma === 'number' ? gamma : 0);

    if (r === 0) {
      return {
        bRe: [], bIm: [], bDenseRe: [], bDenseIm: [],
        activeMask: [], nnz: 0, relError: 1, absError: xNorm,
        gamma: gam, gammaMax: 0, PRe: [], PIm: [], qRe: [], qIm: []
      };
    }

    const gram = dmdGram(PhiRe, PhiIm, mu, Xfull);
    const PR = gram.PR;
    const PI = gram.PI;
    const qR = gram.qR;
    const qI = gram.qI;

    // Critical gamma where all modes vanish: 2 * max_k |q_k|
    let gammaMax = 0;
    for (let k = 0; k < r; k++) {
      const qm = 2 * Math.hypot(qR[k], qI[k]);
      if (qm > gammaMax) gammaMax = qm;
    }

    // Dense optimal amplitudes (gamma = 0)
    let trP = 0;
    for (let i = 0; i < r; i++) trP += Math.abs(PR[i][i]);
    const tinyReg = 1e-12 * (trP / r || 1);
    let bDense = solveComplexLinear(PR, PI, qR, qI);
    if (!bDense) {
      bDense = leastSquaresComplex(PR, PI, qR, qI, tinyReg);
    }

    const activeMask = new Array(r).fill(false);
    let bR = new Array(r).fill(0);
    let bI = new Array(r).fill(0);

    if (gam <= 1e-14) {
      for (let k = 0; k < r; k++) {
        activeMask[k] = true;
        bR[k] = bDense.re[k];
        bI[k] = bDense.im[k];
      }
    } else if (gam < gammaMax * (1 + 1e-9)) {
      // Exact Complex ADMM: min b^* P b - 2 Re(q^* b) + gam * ||z||_1 s.t. b = z
      const rho = Math.max(trP / r, 1e-6);
      const PrhoR = clone(PR);
      for (let i = 0; i < r; i++) PrhoR[i][i] += rho;

      // Pre-invert (P + rho I) once so each ADMM step is a single r x r mat-vec
      const invR = zeros(r, r);
      const invI = zeros(r, r);
      for (let j = 0; j < r; j++) {
        const ej = new Array(r).fill(0);
        ej[j] = 1;
        const colSol = solveComplexLinear(PrhoR, PI, ej, null);
        if (colSol) {
          for (let i = 0; i < r; i++) {
            invR[i][j] = colSol.re[i];
            invI[i][j] = colSol.im[i];
          }
        }
      }

      let curBR = bDense.re.slice();
      let curBI = bDense.im.slice();
      let curZR = bDense.re.slice();
      let curZI = bDense.im.slice();
      const curUR = new Array(r).fill(0);
      const curUI = new Array(r).fill(0);
      const rhsR = new Array(r);
      const rhsI = new Array(r);
      const kappa = gam / (2 * rho);
      let bDenseSq = 0;
      for (let k = 0; k < r; k++) {
        bDenseSq += bDense.re[k] * bDense.re[k] + bDense.im[k] * bDense.im[k];
      }
      const admmTol = 1e-7 * Math.max(1e-12, Math.sqrt(bDenseSq));
      const maxIter = 400;

      for (let it = 0; it < maxIter; it++) {
        // b-update: (P + rho I) b = q + rho (z - u)
        for (let k = 0; k < r; k++) {
          rhsR[k] = qR[k] + rho * (curZR[k] - curUR[k]);
          rhsI[k] = qI[k] + rho * (curZI[k] - curUI[k]);
        }
        const nextB = cMatVec(invR, invI, rhsR, rhsI);
        curBR = nextB.re;
        curBI = nextB.im;

        // z-update: complex soft-thresholding
        let primalSq = 0;
        let dualSq = 0;
        for (let k = 0; k < r; k++) {
          const vr = curBR[k] + curUR[k];
          const vi = curBI[k] + curUI[k];
          const mag = Math.hypot(vr, vi);
          const oldZR = curZR[k];
          const oldZI = curZI[k];
          if (mag > kappa) {
            const sc = (mag - kappa) / mag;
            curZR[k] = vr * sc;
            curZI[k] = vi * sc;
          } else {
            curZR[k] = 0;
            curZI[k] = 0;
          }
          const dr = curBR[k] - curZR[k];
          const di = curBI[k] - curZI[k];
          curUR[k] += dr;
          curUI[k] += di;
          primalSq += dr * dr + di * di;
          const dzr = curZR[k] - oldZR;
          const dzi = curZI[k] - oldZI;
          dualSq += dzr * dzr + dzi * dzi;
        }
        if (Math.sqrt(primalSq) < admmTol && Math.sqrt(dualSq) < admmTol) break;
      }

      let maxZ = 0;
      for (let k = 0; k < r; k++) {
        const zm = Math.hypot(curZR[k], curZI[k]);
        if (zm > maxZ) maxZ = zm;
      }
      const suppTol = 1e-6 * (maxZ || 1);
      for (let k = 0; k < r; k++) {
        if (Math.hypot(curZR[k], curZI[k]) > suppTol) {
          activeMask[k] = true;
        }
      }

      // Preserve exact complex-conjugate pairs in the active support
      for (let k = 0; k < r - 1; k++) {
        if (Math.abs(mu[k].im) > 1e-10 &&
            Math.abs(mu[k].re - mu[k + 1].re) < 1e-9 &&
            Math.abs(mu[k].im + mu[k + 1].im) < 1e-9) {
          if (activeMask[k] || activeMask[k + 1]) {
            activeMask[k] = true;
            activeMask[k + 1] = true;
          }
        }
      }

      // Polishing step: solve unpenalized P_{S,S} b_S = q_S on selected support S
      const supp = [];
      for (let k = 0; k < r; k++) {
        if (activeMask[k]) supp.push(k);
      }
      const sLen = supp.length;
      if (sLen > 0) {
        const PsR = zeros(sLen, sLen);
        const PsI = zeros(sLen, sLen);
        const qsR = new Array(sLen);
        const qsI = new Array(sLen);
        for (let i = 0; i < sLen; i++) {
          const si = supp[i];
          qsR[i] = qR[si];
          qsI[i] = qI[si];
          for (let j = 0; j < sLen; j++) {
            const sj = supp[j];
            PsR[i][j] = PR[si][sj];
            PsI[i][j] = PI[si][sj];
          }
        }
        let bPol = solveComplexLinear(PsR, PsI, qsR, qsI);
        if (!bPol) {
          bPol = leastSquaresComplex(PsR, PsI, qsR, qsI, tinyReg);
        }
        for (let i = 0; i < sLen; i++) {
          bR[supp[i]] = bPol.re[i];
          bI[supp[i]] = bPol.im[i];
        }
      }
    }

    // Compute exact reconstruction Frobenius error on Xfull
    let nnz = 0;
    for (let k = 0; k < r; k++) {
      if (activeMask[k]) nnz++;
    }

    const VandR = gram.VandR;
    const VandI = gram.VandI;
    let errSq = 0;
    for (let t = 0; t < M; t++) {
      const cR = new Array(r);
      const cI = new Array(r);
      for (let k = 0; k < r; k++) {
        if (!activeMask[k]) {
          cR[k] = 0;
          cI[k] = 0;
        } else {
          cR[k] = bR[k] * VandR[k][t] - bI[k] * VandI[k][t];
          cI[k] = bR[k] * VandI[k][t] + bI[k] * VandR[k][t];
        }
      }
      for (let row = 0; row < n; row++) {
        let recon = 0;
        const pr = PhiRe[row];
        const pi = PhiIm ? PhiIm[row] : null;
        for (let k = 0; k < r; k++) {
          recon += pr[k] * cR[k] - (pi ? pi[k] * cI[k] : 0);
        }
        const diff = Xfull[row][t] - recon;
        errSq += diff * diff;
      }
    }

    const absError = Math.sqrt(errSq);
    return {
      bRe: bR,
      bIm: bI,
      bDenseRe: bDense.re,
      bDenseIm: bDense.im,
      activeMask: activeMask,
      nnz: nnz,
      relError: absError / xNorm,
      absError: absError,
      gamma: gam,
      gammaMax: gammaMax,
      PRe: PR,
      PIm: PI,
      qRe: qR,
      qIm: qI
    };
  }

  // --- 2.16 Physics-Informed DMD (Baddoo et al. 2023) ---

  function piDMD(X, Xp, manifold, r) {
    const mode = String(manifold || 'unconstrained').toLowerCase();
    const n = X.length;
    const m = n > 0 ? X[0].length : 0;

    // Special manifold: exact DFT diagonalization for shift-equivariant circulant operators
    if (mode === 'circulant') {
      const invSqrtN = 1 / Math.sqrt(n);
      // Forward spatial DFT: Xhat = F X, Xphat = F Xp
      const XhR = zeros(n, m);
      const XhI = zeros(n, m);
      const YhR = zeros(n, m);
      const YhI = zeros(n, m);

      for (let k = 0; k < n; k++) {
        const baseAngle = (-2 * Math.PI * k) / n;
        for (let row = 0; row < n; row++) {
          const ang = baseAngle * row;
          const cs = Math.cos(ang) * invSqrtN;
          const sn = Math.sin(ang) * invSqrtN;
          const xRow = X[row];
          const yRow = Xp[row];
          for (let j = 0; j < m; j++) {
            XhR[k][j] += cs * xRow[j];
            XhI[k][j] += sn * xRow[j];
            YhR[k][j] += cs * yRow[j];
            YhI[k][j] += sn * yRow[j];
          }
        }
      }

      // Independent scalar complex least squares per Fourier wavenumber k
      const aHat = new Array(n);
      const energies = new Array(n);
      for (let k = 0; k < n; k++) {
        let numR = 0;
        let numI = 0;
        let den = 0;
        for (let j = 0; j < m; j++) {
          const xr = XhR[k][j];
          const xi = XhI[k][j];
          const yr = YhR[k][j];
          const yi = YhI[k][j];
          // Yhat * conj(Xhat)
          numR += yr * xr + yi * xi;
          numI += yi * xr - yr * xi;
          den += xr * xr + xi * xi;
        }
        energies[k] = den;
        aHat[k] = den > 1e-24
          ? { re: numR / den, im: numI / den }
          : { re: 0, im: 0 };
      }

      // Optional conjugate-symmetric spectral rank truncation if r < n
      if (typeof r === 'number' && r > 0 && r < n) {
        const groups = [];
        const visited = new Array(n).fill(false);
        for (let k = 0; k < n; k++) {
          if (visited[k]) continue;
          const conjK = (n - k) % n;
          if (conjK === k) {
            visited[k] = true;
            groups.push({ ks: [k], energy: energies[k] });
          } else {
            visited[k] = true;
            visited[conjK] = true;
            groups.push({ ks: [k, conjK], energy: energies[k] + energies[conjK] });
          }
        }
        groups.sort(function (g1, g2) { return g2.energy - g1.energy; });
        const keep = new Array(n).fill(false);
        let keptCount = 0;
        for (let g = 0; g < groups.length; g++) {
          const sz = groups[g].ks.length;
          if (keptCount + sz <= r || keptCount === 0) {
            for (let t = 0; t < sz; t++) keep[groups[g].ks[t]] = true;
            keptCount += sz;
          }
        }
        for (let k = 0; k < n; k++) {
          if (!keep[k]) aHat[k] = { re: 0, im: 0 };
        }
      }

      // Inverse DFT to recover exact real first column c of circulant A
      const firstCol = new Array(n);
      for (let p = 0; p < n; p++) {
        let sr = 0;
        for (let k = 0; k < n; k++) {
          const ang = (2 * Math.PI * k * p) / n;
          sr += aHat[k].re * Math.cos(ang) - aHat[k].im * Math.sin(ang);
        }
        firstCol[p] = sr / n;
      }

      const A = zeros(n, n);
      for (let row = 0; row < n; row++) {
        for (let col = 0; col < n; col++) {
          A[row][col] = firstCol[(row - col + n) % n];
        }
      }

      // Exact Fourier eigenvectors F^*
      const PhiRe = zeros(n, n);
      const PhiIm = zeros(n, n);
      for (let row = 0; row < n; row++) {
        for (let k = 0; k < n; k++) {
          const ang = (2 * Math.PI * k * row) / n;
          PhiRe[row][k] = Math.cos(ang) * invSqrtN;
          PhiIm[row][k] = Math.sin(ang) * invSqrtN;
        }
      }

      const residualNorm = froNorm(addMat(Xp, matMul(A, X), 1, -1));
      const relError = residualNorm / (froNorm(Xp) || 1);

      function predictCirc(x0, steps) {
        const nSteps = Math.max(0, Math.floor(steps || 0));
        const traj = [x0.slice()];
        let cur = x0.slice();
        for (let s = 0; s < nSteps; s++) {
          cur = matVec(A, cur);
          traj.push(cur);
        }
        return traj;
      }

      return {
        manifold: 'circulant',
        A: A,
        Ar: A,
        Ur: eye(n),
        firstCol: firstCol,
        mu: aHat,
        PhiRe: PhiRe,
        PhiIm: PhiIm,
        residualNorm: residualNorm,
        relError: relError,
        predict: predictCirc
      };
    }

    // POD-projected manifolds: unconstrained, orthogonal, symmetric, skew
    const dec = svd(X);
    const U = dec.U;
    const S = dec.S;
    const tol = 1e-12 * (S[0] || 1);
    let rPos = 0;
    for (let i = 0; i < S.length; i++) {
      if (S[i] > tol) rPos++;
    }
    const rEff = Math.max(1, Math.min(r > 0 ? Math.floor(r) : rPos, Math.max(1, rPos)));
    const Ur = subMat(U, 0, n, 0, rEff);
    const UrT = transpose(Ur);

    const Xr = matMul(UrT, X);
    const Yr = matMul(UrT, Xp);
    let Ar;

    if (mode === 'orthogonal' || mode === 'unitary') {
      // Exact Orthogonal Procrustes: SVD(Y_r X_r^T) = U_p S_p V_p^T => A_r = U_p V_p^T
      const YXt = matMul(Yr, transpose(Xr));
      const proc = svd(YXt);
      Ar = matMul(proc.U, transpose(proc.V));
    } else if (mode === 'symmetric' || mode === 'self-adjoint') {
      // Exact Symmetric Sylvester solve: A_r (X_r X_r^T) + (X_r X_r^T) A_r = Y_r X_r^T + X_r Y_r^T
      const C = matMul(Xr, transpose(Xr));
      const eigC = symEig(C);
      const Q = eigC.vectors;
      const d = eigC.values;
      const YXt = matMul(Yr, transpose(Xr));
      const rhs = addMat(YXt, transpose(YXt), 1, 1);
      const M = matMul(matMul(transpose(Q), rhs), Q);
      const Ahat = zeros(rEff, rEff);
      const dTol = 1e-14 * (Math.abs(d[0]) || 1);
      for (let i = 0; i < rEff; i++) {
        for (let j = 0; j < rEff; j++) {
          const denom = d[i] + d[j];
          Ahat[i][j] = Math.abs(denom) > dTol ? M[i][j] / denom : 0;
        }
      }
      const ArRaw = matMul(matMul(Q, Ahat), transpose(Q));
      Ar = addMat(ArRaw, transpose(ArRaw), 0.5, 0.5);
    } else if (mode === 'skew' || mode === 'skew-symmetric' || mode === 'antisymmetric') {
      // Exact Skew-Symmetric Sylvester solve: A_r (X_r X_r^T) + (X_r X_r^T) A_r = Y_r X_r^T - X_r Y_r^T
      const C = matMul(Xr, transpose(Xr));
      const eigC = symEig(C);
      const Q = eigC.vectors;
      const d = eigC.values;
      const YXt = matMul(Yr, transpose(Xr));
      const rhs = addMat(YXt, transpose(YXt), 1, -1);
      const M = matMul(matMul(transpose(Q), rhs), Q);
      const Ahat = zeros(rEff, rEff);
      const dTol = 1e-14 * (Math.abs(d[0]) || 1);
      for (let i = 0; i < rEff; i++) {
        for (let j = 0; j < rEff; j++) {
          if (i === j) {
            Ahat[i][j] = 0;
          } else {
            const denom = d[i] + d[j];
            Ahat[i][j] = Math.abs(denom) > dTol ? M[i][j] / denom : 0;
          }
        }
      }
      const ArRaw = matMul(matMul(Q, Ahat), transpose(Q));
      Ar = addMat(ArRaw, transpose(ArRaw), 0.5, -0.5);
    } else {
      // Unconstrained OLS in POD basis: A_r = Y_r X_r^+
      Ar = matMul(Yr, pinv(Xr, 1e-12));
    }

    const A = matMul(matMul(Ur, Ar), UrT);
    const eig = eigReal(Ar);
    const PhiRe = matMul(Ur, eig.vectorsRe);
    const PhiIm = matMul(Ur, eig.vectorsIm);
    const residualNorm = froNorm(addMat(Xp, matMul(A, X), 1, -1));
    const relError = residualNorm / (froNorm(Xp) || 1);

    function predict(x0, steps) {
      const nSteps = Math.max(0, Math.floor(steps || 0));
      const traj = [x0.slice()];
      let cur = x0.slice();
      for (let s = 0; s < nSteps; s++) {
        cur = matVec(A, cur);
        traj.push(cur);
      }
      return traj;
    }

    return {
      manifold: mode,
      A: A,
      Ar: Ar,
      Ur: Ur,
      mu: eig.values,
      PhiRe: PhiRe,
      PhiIm: PhiIm,
      residualNorm: residualNorm,
      relError: relError,
      predict: predict
    };
  }

  /* ==========================================================================
   * PART 3: EXPORT PUBLIC API ON window.DMD (DMD.UI & DMD.LA)
   * ========================================================================== */

  DMD.UI = {
    FONT_SANS: FONT_SANS,
    FONT_SANS_BOLD: FONT_SANS_BOLD,
    FONT_TITLE: FONT_TITLE,
    FONT_MONO: FONT_MONO,
    FONT_MONO_BOLD: FONT_MONO_BOLD,

    clamp: clamp,
    lerp: lerp,
    fmt: fmt,
    fmtSci: fmtSci,
    formatMathHtml: formatMathHtml,
    seededRng: seededRng,

    parseColorRgb: parseColorRgb,
    withAlpha: withAlpha,
    mixRgb: mixRgb,
    thermalFill: thermalFill,
    coolwarmRgb: coolwarmRgb,
    coolwarm: coolwarm,
    rdbuRgb: rdbuRgb,
    rdbu: rdbu,

    fitCanvas: fitCanvas,
    createLabDom: createLabDom,
    createPillGroup: createPillGroup,
    createToggleButton: createToggleButton,

    drawArrow: drawArrow,
    drawDashed: drawDashed,
    drawRoundRect: drawRoundRect,
    drawLabelPill: drawLabelPill,
    drawDivider: drawDivider,
    drawPlotFrame: drawPlotFrame,
    drawGridAxes: drawGridAxes,
    drawUnitCircle: drawUnitCircle,
    drawHeatmap: drawHeatmap
  };

  DMD.LA = {
    c: c,
    cAdd: cAdd,
    cSub: cSub,
    cMul: cMul,
    cDiv: cDiv,
    cConj: cConj,
    cAbs: cAbs,
    cArg: cArg,
    cExp: cExp,
    cLog: cLog,
    cSqrt: cSqrt,
    cPow: cPow,
    cMatVec: cMatVec,

    zeros: zeros,
    eye: eye,
    clone: clone,
    transpose: transpose,
    matMul: matMul,
    matVec: matVec,
    vecDot: vecDot,
    vecNorm: vecNorm,
    froNorm: froNorm,
    addMat: addMat,
    scaleMat: scaleMat,
    subMat: subMat,
    hstack: hstack,
    vstack: vstack,
    solveLinear: solveLinear,
    solveComplexLinear: solveComplexLinear,
    leastSquares: leastSquares,
    leastSquaresComplex: leastSquaresComplex,
    pinv: pinv,

    symEig: symEig,
    svd: svd,
    eigReal: eigReal,
    gavishDonohoThreshold: gavishDonohoThreshold,
    dmdGram: dmdGram,

    exactDMD: exactDMD,
    fbDMD: fbDMD,
    tlsDMD: tlsDMD,
    dmdc: dmdc,
    edmd: edmd,
    buildHankel: buildHankel,
    hankelDMD: hankelDMD,
    spDMD: spDMD,
    piDMD: piDMD
  };
})();
