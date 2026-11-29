(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});

  /* Strictly >= 15px font floor across every Canvas typography preset */
  const FONTS = {
    sans: '500 15px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    sansBold: '600 15px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    title: '600 16px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    mono: '500 15px "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    monoBold: '600 15px "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace'
  };

  /* ------------------------------------------------------------------------
     Math & Formatting Helpers
     ------------------------------------------------------------------------ */

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function fmt(v, digits) {
    if (!Number.isFinite(v)) return '—';
    const d = digits === undefined ? 2 : digits;
    const clean = Math.abs(v) < 1e-12 ? 0 : v;
    return clean.toFixed(d);
  }

  function fmtSci(v, digits) {
    if (!Number.isFinite(v)) return '—';
    if (Math.abs(v) < 1e-300) return '0';
    const d = digits === undefined ? 1 : digits;
    return v.toExponential(d);
  }

  function fmtInt(v) {
    if (!Number.isFinite(v)) return '—';
    return Math.round(v).toLocaleString('en-US');
  }

  /* ------------------------------------------------------------------------
     Color Helpers
     ------------------------------------------------------------------------ */

  function parseColorRgb(color) {
    if (!color) return { r: 128, g: 128, b: 128 };
    if (typeof color === 'object' && typeof color.r === 'number') {
      return { r: color.r, g: color.g, b: color.b };
    }
    const s = String(color).trim();
    if (s.charAt(0) === '#') {
      const hex = s.slice(1);
      if (hex.length === 3) {
        return {
          r: parseInt(hex[0] + hex[0], 16),
          g: parseInt(hex[1] + hex[1], 16),
          b: parseInt(hex[2] + hex[2], 16)
        };
      }
      if (hex.length >= 6) {
        return {
          r: parseInt(hex.slice(0, 2), 16),
          g: parseInt(hex.slice(2, 4), 16),
          b: parseInt(hex.slice(4, 6), 16)
        };
      }
    }
    const m = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (m) {
      return {
        r: Math.round(Number(m[1])),
        g: Math.round(Number(m[2])),
        b: Math.round(Number(m[3]))
      };
    }
    return { r: 128, g: 128, b: 128 };
  }

  function withAlpha(color, alpha) {
    const rgb = parseColorRgb(color);
    return 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + clamp(alpha, 0, 1).toFixed(3) + ')';
  }

  function mixRgb(c1, c2, t, alpha) {
    const a = parseColorRgb(c1);
    const b = parseColorRgb(c2);
    const u = clamp(t, 0, 1);
    const r = Math.round(lerp(a.r, b.r, u));
    const g = Math.round(lerp(a.g, b.g, u));
    const bl = Math.round(lerp(a.b, b.b, u));
    if (alpha !== undefined && alpha < 1) {
      return 'rgba(' + r + ', ' + g + ', ' + bl + ', ' + clamp(alpha, 0, 1).toFixed(3) + ')';
    }
    return 'rgb(' + r + ', ' + g + ', ' + bl + ')';
  }

  function relativeLuminance(rgb) {
    const lin = [rgb.r, rgb.g, rgb.b].map(function (c) {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  }

  function magnitudeColor(t, pal, alpha) {
    const p = pal || (EduDeck.getThemePalette ? EduDeck.getThemePalette() : {});
    const u = clamp(t, 0, 1);
    const c0 = p.surface2 || '#242421';
    const c1 = p.blue || '#6B96C2';
    const c2 = p.amber || '#D49B38';
    const c3 = p.cardinal || '#D14D41';
    let out;
    if (u < 0.35) {
      out = mixRgb(c0, c1, u / 0.35, alpha);
    } else if (u < 0.72) {
      out = mixRgb(c1, c2, (u - 0.35) / 0.37, alpha);
    } else {
      out = mixRgb(c2, c3, (u - 0.72) / 0.28, alpha);
    }
    return out;
  }

  function divergingColor(v, maxAbs, pal, alpha) {
    const p = pal || (EduDeck.getThemePalette ? EduDeck.getThemePalette() : {});
    const denom = Math.max(Math.abs(maxAbs || 1), 1e-12);
    const u = clamp(v / denom, -1, 1);
    const neutral = p.surface || p.canvasBg || '#1C1C1A';
    if (u < 0) {
      return mixRgb(neutral, p.blue || '#6B96C2', -u, alpha);
    }
    return mixRgb(neutral, p.cardinal || '#D14D41', u, alpha);
  }

  /* ------------------------------------------------------------------------
     Canvas Sizing & Core Primitives
     ------------------------------------------------------------------------ */

  function fitCanvas(canvas, fallbackMinH, responsiveOpts) {
    if (!canvas) return { ctx: null, w: 0, h: 0, dpr: 1 };
    const parent = canvas.parentElement;
    const opts = responsiveOpts || {};
    const isNarrow = typeof window !== 'undefined' && window.innerWidth <= 640;
    const minH = isNarrow
      ? (opts.mobileMinH || Math.min(fallbackMinH || 240, 260))
      : (opts.minH || fallbackMinH || 260);

    let w = (parent && parent.clientWidth) || canvas.clientWidth || 320;
    let h = (parent && parent.clientHeight) || canvas.clientHeight || 0;

    if (opts.aspect && w > 0) {
      const targetH = Math.round(w / opts.aspect);
      h = Math.max(minH, opts.maxH ? Math.min(opts.maxH, targetH) : targetH);
      if (parent && parent.classList.contains('lab-stage') && isNarrow) {
        parent.style.minHeight = h + 'px';
      }
    } else {
      h = Math.max(minH, h);
      if (opts.maxH) h = Math.min(opts.maxH, h);
    }

    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));

    /* Keep CSS box height aligned with backing logical height so phone canvases never squash */
    if (parent && parent.classList && parent.classList.contains('lab-stage') && (isNarrow || h > (parent.clientHeight || 0))) {
      parent.style.minHeight = h + 'px';
    }
    if (isNarrow || h > (canvas.clientHeight || 0)) {
      canvas.style.height = h + 'px';
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return { ctx: ctx, w: w, h: h, dpr: dpr };
  }

  function clearCanvas(ctx, w, h, pal) {
    if (!ctx) return;
    const p = pal || (EduDeck.getThemePalette ? EduDeck.getThemePalette() : {});
    ctx.save();
    ctx.fillStyle = p.canvasBg || p.bg || '#111110';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-3) return;

    const stroke = color || '#E6E2D8';
    const width = lw || 1.8;
    const head = Math.min(headLen || 9, dist * 0.45);
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.strokeStyle = stroke;
    ctx.fillStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';

    const bx = x2 - Math.cos(angle) * (head * 0.72);
    const by = y2 - Math.sin(angle) * (head * 0.72);

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(angle - 0.42), y2 - head * Math.sin(angle - 0.42));
    ctx.lineTo(x2 - head * Math.cos(angle + 0.42), y2 - head * Math.sin(angle + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     Axes Frame Helper (Strictly >= 15px labels, collision-free ticks)
     ------------------------------------------------------------------------ */

  function pickNiceStep(range, maxTicks, integersOnly) {
    if (range <= 0) return 1;
    const raw = range / Math.max(1, maxTicks);
    const pow10 = Math.pow(10, Math.floor(Math.log10(raw)));
    const mults = [1, 2, 2.5, 5, 10];
    for (let i = 0; i < mults.length; i++) {
      let step = mults[i] * pow10;
      if (integersOnly) step = Math.max(1, Math.round(step));
      if (range / step <= maxTicks + 0.5) return step;
    }
    return integersOnly ? Math.max(1, Math.ceil(raw)) : 10 * pow10;
  }

  function generateTicks(minV, maxV, maxTicks, integersOnly) {
    const step = pickNiceStep(maxV - minV, maxTicks, integersOnly);
    const start = Math.ceil((minV - 1e-9) / step) * step;
    const ticks = [];
    for (let v = start; v <= maxV + step * 1e-6; v += step) {
      const clean = Math.abs(v) < 1e-12 ? 0 : Number(v.toPrecision(10));
      ticks.push(clean);
      if (ticks.length > 60) break;
    }
    return ticks;
  }

  function drawFittedText(ctx, text, x, y, maxW) {
    const s = String(text == null ? '' : text);
    if (!s) return;
    if (!(maxW > 12)) {
      ctx.fillText(s, x, y);
      return;
    }
    const tw = ctx.measureText(s).width;
    if (tw <= maxW) {
      ctx.fillText(s, x, y);
      return;
    }
    if (tw <= maxW * 1.24) {
      ctx.fillText(s, x, y, maxW);
      return;
    }
    let lo = 1;
    let hi = s.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(s.slice(0, mid).trimEnd() + '…').width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    const out = s.slice(0, Math.max(1, lo)).trimEnd() + '…';
    ctx.fillText(out, x, y, maxW);
  }

  function drawAxesFrame(ctx, rect, pal, opts) {
    const o = opts || {};
    const p = pal || (EduDeck.getThemePalette ? EduDeck.getThemePalette() : {});
    const xMin = o.xMin !== undefined ? o.xMin : 0;
    const xMax = o.xMax !== undefined ? o.xMax : 1;
    const yMin = o.yMin !== undefined ? o.yMin : 0;
    const yMax = o.yMax !== undefined ? o.yMax : 1;
    const dprGuess = (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1);
    const canvasW = (ctx.canvas && ctx.canvas.width) ? Math.round(ctx.canvas.width / dprGuess) : 0;
    const canvasH = (ctx.canvas && ctx.canvas.height) ? Math.round(ctx.canvas.height / dprGuess) : 0;
    const bottomNeed = o.xLabel ? 42 : 23;
    if (canvasH > 100 && rect.y + rect.h + bottomNeed > canvasH - 2) {
      const nextH = Math.max(48, canvasH - 2 - bottomNeed - rect.y);
      if (nextH < rect.h) rect.h = nextH;
    }
    if (canvasW > 120 && rect.x + rect.w > canvasW - 8) {
      rect.w = Math.max(60, canvasW - 8 - rect.x);
    }

    const xSpan = Math.max(1e-12, xMax - xMin);
    const ySpan = Math.max(1e-12, yMax - yMin);

    const toX = function (vx) { return rect.x + ((vx - xMin) / xSpan) * rect.w; };
    const toY = function (vy) { return rect.y + rect.h - ((vy - yMin) / ySpan) * rect.h; };

    const xFmt = o.xFormat || function (v) { return Number.isInteger(v) ? String(v) : fmt(v, 1); };
    const yFmt = o.yFormat || function (v) { return Number.isInteger(v) ? String(v) : fmt(v, 1); };

    ctx.save();
    ctx.font = FONTS.mono;

    const maxXTicks = Math.max(2, Math.floor(rect.w / 72));
    const maxYTicks = Math.max(2, Math.floor(rect.h / 34));
    const xTicks = Array.isArray(o.xTicks) ? o.xTicks : generateTicks(xMin, xMax, maxXTicks, o.xInt);
    const yTicks = Array.isArray(o.yTicks) ? o.yTicks : generateTicks(yMin, yMax, maxYTicks, o.yInt);

    /* Subtle interior grid */
    ctx.strokeStyle = p.grid || 'rgba(236, 232, 224, 0.028)';
    ctx.lineWidth = 1;
    if (o.gridX !== false) {
      xTicks.forEach(function (tv) {
        const px = Math.round(toX(tv)) + 0.5;
        if (px > rect.x + 1 && px < rect.x + rect.w - 1) {
          ctx.beginPath();
          ctx.moveTo(px, rect.y);
          ctx.lineTo(px, rect.y + rect.h);
          ctx.stroke();
        }
      });
    }
    if (o.gridY !== false) {
      yTicks.forEach(function (tv) {
        const py = Math.round(toY(tv)) + 0.5;
        if (py > rect.y + 1 && py < rect.y + rect.h - 1) {
          ctx.beginPath();
          ctx.moveTo(rect.x, py);
          ctx.lineTo(rect.x + rect.w, py);
          ctx.stroke();
        }
      });
    }

    /* 4-sided architectural box frame */
    ctx.strokeStyle = p.borderStrong || p.axis || 'rgba(236, 232, 224, 0.32)';
    ctx.lineWidth = 1;
    if (o.boxed === false) {
      ctx.beginPath();
      ctx.moveTo(rect.x + 0.5, rect.y);
      ctx.lineTo(rect.x + 0.5, rect.y + rect.h + 0.5);
      ctx.lineTo(rect.x + rect.w, rect.y + rect.h + 0.5);
      ctx.stroke();
    } else {
      ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
    }

    /* X-axis ticks & collision-guarded labels */
    ctx.fillStyle = p.textMuted || '#9E988C';
    ctx.font = FONTS.mono;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let lastRightX = -Infinity;
    xTicks.forEach(function (tv) {
      const px = toX(tv);
      if (px < rect.x - 1 || px > rect.x + rect.w + 1) return;
      ctx.strokeStyle = p.axis || 'rgba(236, 232, 224, 0.42)';
      ctx.beginPath();
      ctx.moveTo(px, rect.y + rect.h);
      ctx.lineTo(px, rect.y + rect.h + 5);
      ctx.stroke();

      const lbl = xFmt(tv);
      const halfW = ctx.measureText(lbl).width * 0.5;
      if (px - halfW >= lastRightX + 10 && px - halfW >= 2 && (canvasW <= 0 || px + halfW <= canvasW - 2)) {
        ctx.fillText(lbl, px, rect.y + rect.h + 5);
        lastRightX = px + halfW;
      }
    });

    /* Y-axis ticks & collision-guarded labels */
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    let lastDrawnY = Infinity;
    const sortedY = yTicks.slice().sort(function (a, b) { return a - b; });
    sortedY.forEach(function (tv) {
      const py = toY(tv);
      if (py < rect.y - 1 || py > rect.y + rect.h + 1) return;
      ctx.strokeStyle = p.axis || 'rgba(236, 232, 224, 0.42)';
      ctx.beginPath();
      ctx.moveTo(rect.x - 5, py);
      ctx.lineTo(rect.x, py);
      ctx.stroke();

      if (Math.abs(lastDrawnY - py) >= 20) {
        ctx.fillText(yFmt(tv), rect.x - 9, py);
        lastDrawnY = py;
      }
    });

    /* Optional axis labels & title (strictly >= 15px) */
    if (o.xLabel) {
      ctx.font = FONTS.sans;
      ctx.fillStyle = p.text || '#ECE8DF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const xMaxW = canvasW > 0 ? Math.max(80, Math.min(rect.w + 40, canvasW - 16)) : rect.w + 40;
      const xCenter = canvasW > 0 ? clamp(rect.x + rect.w * 0.5, xMaxW * 0.5 + 8, canvasW - xMaxW * 0.5 - 8) : (rect.x + rect.w * 0.5);
      drawFittedText(ctx, o.xLabel, xCenter, rect.y + rect.h + 24, xMaxW);
    }

    if (o.yLabel) {
      ctx.save();
      ctx.font = FONTS.sans;
      ctx.fillStyle = p.text || '#ECE8DF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const yLblX = Math.max(18, rect.x - (o.yLabelOffset || 52));
      ctx.translate(yLblX, rect.y + rect.h * 0.5);
      ctx.rotate(-Math.PI / 2);
      drawFittedText(ctx, o.yLabel, 0, 0, Math.max(60, rect.h));
      ctx.restore();
    }

    if (o.title) {
      ctx.font = FONTS.title;
      ctx.fillStyle = p.inkStrong || p.text || '#F5F2EB';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const isRightSub = canvasW > 0 && rect.x >= canvasW * 0.32;
      const titleX = (canvasW > 0 && canvasW < 460 && !isRightSub) ? Math.min(rect.x, 12) : rect.x;
      const panelRight = Math.min(canvasW > 0 ? canvasW - 8 : rect.x + rect.w, rect.x + rect.w + 8);
      const titleMaxW = Math.max(60, panelRight - titleX);
      drawFittedText(ctx, o.title, titleX, rect.y - 8, titleMaxW);
    }

    ctx.restore();
    return { toX: toX, toY: toY, rect: rect };
  }

  /* ------------------------------------------------------------------------
     Semi-Log Convergence Plot (Auto-scaled log10 y-axis, zero-overlap legend)
     ------------------------------------------------------------------------ */

  function drawLogPlot(ctx, rect, seriesList, pal, opts) {
    const o = opts || {};
    const p = pal || (EduDeck.getThemePalette ? EduDeck.getThemePalette() : {});
    const list = Array.isArray(seriesList) ? seriesList.filter(Boolean) : [];
    const defaultColors = [p.cardinal || '#D14D41', p.teal || '#52A391', p.amber || '#D49B38', p.blue || '#6B96C2'];

    /* Determine data bounds */
    let dataXMin = Infinity;
    let dataXMax = -Infinity;
    let dataLogMin = Infinity;
    let dataLogMax = -Infinity;

    list.forEach(function (s) {
      const vals = s.values || [];
      const xs = s.xs;
      for (let i = 0; i < vals.length; i++) {
        const xv = xs ? xs[i] : i;
        const yv = vals[i];
        if (Number.isFinite(xv)) {
          if (xv < dataXMin) dataXMin = xv;
          if (xv > dataXMax) dataXMax = xv;
        }
        if (Number.isFinite(yv) && yv > 0) {
          const lv = Math.log10(Math.max(yv, 1e-16));
          if (lv < dataLogMin) dataLogMin = lv;
          if (lv > dataLogMax) dataLogMax = lv;
        }
      }
    });

    if (Number.isFinite(o.tol) && o.tol > 0) {
      const tolLog = Math.log10(Math.max(o.tol, 1e-16));
      if (tolLog < dataLogMin) dataLogMin = tolLog;
      if (tolLog > dataLogMax) dataLogMax = tolLog;
    }

    const xMin = o.xMin !== undefined ? o.xMin : (Number.isFinite(dataXMin) ? dataXMin : 0);
    let xMax = o.xMax !== undefined ? o.xMax : (Number.isFinite(dataXMax) ? dataXMax : 10);
    if (xMax <= xMin) xMax = xMin + 1;

    let yMaxExp = o.yMaxExp !== undefined ? o.yMaxExp : (Number.isFinite(dataLogMax) ? Math.ceil(dataLogMax + 0.15) : 0);
    let yMinExp = o.yMinExp !== undefined ? o.yMinExp : (Number.isFinite(dataLogMin) ? Math.floor(dataLogMin - 0.15) : -8);
    if (yMaxExp - yMinExp < 2) yMinExp = yMaxExp - 2;
    yMinExp = Math.max(-20, yMinExp);

    const yTickFmt = o.yTickFormat || function (exp) {
      return '1e' + Math.round(exp);
    };

    /* Measure widest y-tick at 15px mono font */
    ctx.save();
    ctx.font = FONTS.mono;
    const widestYLabel = Math.max(
      ctx.measureText(yTickFmt(yMinExp)).width,
      ctx.measureText(yTickFmt(yMaxExp)).width
    );

    const labeledSeries = list.map(function (s, idx) {
      return {
        label: s.label || '',
        color: s.color || defaultColors[idx % defaultColors.length],
        dash: s.dash || null,
        lw: s.lw || 2.2
      };
    }).filter(function (item) { return Boolean(item.label); });

    const yLabelW = o.yLabel ? 24 : 0;
    const padL = Math.max(66, Math.ceil(widestYLabel) + 18 + yLabelW);
    const padR = 16;
    const padB = o.xLabel ? 54 : 32;

    /* Decide legend placement to guarantee zero curve overlap */
    const legendPref = o.legendPos || 'auto';
    let useTopStrip = legendPref === 'top' || (legendPref === 'auto' && (labeledSeries.length > 3 || rect.w < 430));

    let topLegendRows = 0;
    const topLegendLayout = [];
    if (labeledSeries.length > 0 && useTopStrip) {
      ctx.font = FONTS.sans;
      const availW = Math.max(120, rect.w - padL - padR);
      let rowX = 0;
      let rowIdx = 0;
      labeledSeries.forEach(function (item) {
        const w = 22 + ctx.measureText(item.label).width + 18;
        if (rowX > 0 && rowX + w > availW) {
          rowIdx += 1;
          rowX = 0;
        }
        topLegendLayout.push({ item: item, x: rowX, row: rowIdx });
        rowX += w;
      });
      topLegendRows = rowIdx + 1;
    }

    const titleH = o.title ? 26 : 0;
    const stripH = topLegendRows > 0 ? topLegendRows * 22 + 8 : 0;
    const padT = Math.max(14, titleH + stripH + (o.title || stripH ? 8 : 0));

    const plotRect = {
      x: rect.x + padL,
      y: rect.y + padT,
      w: Math.max(40, rect.w - padL - padR),
      h: Math.max(40, rect.h - padT - padB)
    };

    /* Compute clean decade ticks with >= 26px spacing */
    const spanDec = yMaxExp - yMinExp;
    const maxDecTicks = Math.max(2, Math.floor(plotRect.h / 26));
    const stepCandidates = [1, 2, 3, 4, 5, 6, 8];
    let decStep = 1;
    for (let i = 0; i < stepCandidates.length; i++) {
      if (Math.floor(spanDec / stepCandidates[i]) + 1 <= maxDecTicks) {
        decStep = stepCandidates[i];
        break;
      }
      decStep = stepCandidates[i];
    }
    const yTicks = [];
    for (let e = yMaxExp; e >= yMinExp; e -= decStep) {
      yTicks.push(e);
    }
    if (yTicks[yTicks.length - 1] !== yMinExp && ((yTicks[yTicks.length - 1] - yMinExp) / spanDec) * plotRect.h >= 24) {
      yTicks.push(yMinExp);
    }

    /* Draw title above everything if provided */
    if (o.title) {
      ctx.font = FONTS.title;
      ctx.fillStyle = p.inkStrong || p.text || '#F5F2EB';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const dprG = (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1);
      const cwG = (ctx.canvas && ctx.canvas.width) ? Math.round(ctx.canvas.width / dprG) : (rect.x + rect.w);
      const isRightLog = cwG > 0 && plotRect.x >= cwG * 0.32;
      const txL = (cwG < 460 && !isRightLog) ? Math.min(plotRect.x, 12) : plotRect.x;
      const rightLog = Math.min(cwG - 8, rect.x + rect.w + 6);
      drawFittedText(ctx, o.title, txL, rect.y + 4, Math.max(60, rightLog - txL));
    }

    /* Draw axes frame in log10 y-coordinates */
    const axes = drawAxesFrame(ctx, plotRect, p, {
      xMin: xMin,
      xMax: xMax,
      yMin: yMinExp,
      yMax: yMaxExp,
      yTicks: yTicks,
      xInt: o.xInt !== false,
      xLabel: o.xLabel,
      yLabel: o.yLabel,
      yLabelOffset: Math.ceil(widestYLabel) + 20,
      yFormat: yTickFmt,
      xFormat: o.xFormat
    });

    const toX = axes.toX;
    const toYLog = axes.toY;
    const toY = function (val) {
      return toYLog(Math.log10(Math.max(val, 1e-20)));
    };

    /* Check if auto inline legend collides with curves; fall back safely */
    let inlinePos = null;
    if (labeledSeries.length > 0 && !useTopStrip) {
      ctx.font = FONTS.sans;
      let maxLblW = 0;
      labeledSeries.forEach(function (item) {
        const w = ctx.measureText(item.label).width;
        if (w > maxLblW) maxLblW = w;
      });
      const maxInlineW = Math.max(56, plotRect.w - 8);
      const boxW = Math.min(maxLblW + 42, maxInlineW);
      const insetPad = Math.min(10, Math.max(4, Math.floor((plotRect.w - boxW) * 0.5)));
      const boxH = labeledSeries.length * 22 + 12;

      const countHits = function (bx, by) {
        let hits = 0;
        for (let sIdx = 0; sIdx < list.length; sIdx++) {
          const vals = list[sIdx].values || [];
          const xs = list[sIdx].xs;
          for (let i = 0; i < vals.length; i++) {
            const yv = vals[i];
            if (!Number.isFinite(yv) || yv <= 0) continue;
            const px = toX(xs ? xs[i] : i);
            const py = toY(yv);
            if (px >= bx - 6 && px <= bx + boxW + 6 && py >= by - 6 && py <= by + boxH + 6) {
              hits += 1;
            }
          }
        }
        return hits;
      };

      const tr = { x: plotRect.x + plotRect.w - boxW - insetPad, y: plotRect.y + 10, w: boxW, h: boxH };
      const bl = { x: plotRect.x + insetPad, y: plotRect.y + plotRect.h - boxH - 10, w: boxW, h: boxH };
      const tl = { x: plotRect.x + insetPad, y: plotRect.y + 10, w: boxW, h: boxH };
      const br = { x: plotRect.x + plotRect.w - boxW - insetPad, y: plotRect.y + plotRect.h - boxH - 10, w: boxW, h: boxH };

      if (legendPref === 'top-right') {
        inlinePos = tr;
      } else if (legendPref === 'bottom-left') {
        inlinePos = bl;
      } else if (legendPref === 'top-left') {
        inlinePos = tl;
      } else if (legendPref === 'bottom-right') {
        inlinePos = br;
      } else {
        const candidates = [tr, bl, tl, br];
        let best = tr;
        let bestHits = Infinity;
        for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
          const h = countHits(candidates[cIdx].x, candidates[cIdx].y);
          if (h < bestHits) {
            bestHits = h;
            best = candidates[cIdx];
            if (h === 0) break;
          }
        }
        inlinePos = best;
      }
    }

    /* Clipped curves & tolerance reference line */
    ctx.save();
    ctx.beginPath();
    ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
    ctx.clip();

    let tolY = null;
    if (Number.isFinite(o.tol) && o.tol > 0) {
      const ty = toY(o.tol);
      if (ty >= plotRect.y && ty <= plotRect.y + plotRect.h) {
        tolY = ty;
        ctx.save();
        ctx.strokeStyle = withAlpha(p.textMuted || '#9E988C', 0.72);
        ctx.lineWidth = 1.25;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(plotRect.x, ty);
        ctx.lineTo(plotRect.x + plotRect.w, ty);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    list.forEach(function (s, idx) {
      const vals = s.values || [];
      const xs = s.xs;
      if (!vals.length) return;
      const color = s.color || defaultColors[idx % defaultColors.length];
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = s.lw || 2.2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (s.dash) ctx.setLineDash(s.dash);

      ctx.beginPath();
      let started = false;
      for (let i = 0; i < vals.length; i++) {
        const yv = vals[i];
        if (!Number.isFinite(yv) || yv <= 0) {
          started = false;
          continue;
        }
        const px = toX(xs ? xs[i] : i);
        const py = toY(yv);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (s.marker || o.showMarkers) {
        const stride = Math.max(1, Math.ceil(vals.length / 26));
        ctx.fillStyle = color;
        for (let i = 0; i < vals.length; i += stride) {
          const yv = vals[i];
          if (!Number.isFinite(yv) || yv <= 0) continue;
          ctx.beginPath();
          ctx.arc(toX(xs ? xs[i] : i), toY(yv), 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (typeof s.activeIndex === 'number' && s.activeIndex >= 0 && s.activeIndex < vals.length) {
        const yv = vals[s.activeIndex];
        if (Number.isFinite(yv) && yv > 0) {
          const ax = toX(xs ? xs[s.activeIndex] : s.activeIndex);
          const ay = toY(yv);
          ctx.fillStyle = p.canvasBg || p.bg || '#111110';
          ctx.beginPath();
          ctx.arc(ax, ay, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(ax, ay, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    });

    if (tolY !== null && o.tolLabel) {
      ctx.save();
      ctx.font = FONTS.mono;
      const textW = ctx.measureText(o.tolLabel).width;
      const textH = 16;
      const padX = 4;
      const padY = 2;
      let tx;
      let align;
      if (o.tolLabelAlign === 'center') {
        align = 'center';
        tx = plotRect.x + plotRect.w * 0.52;
      } else {
        const lblOnLeft = o.tolLabelAlign === 'left'
          ? true
          : (o.tolLabelAlign === 'right'
            ? false
            : Boolean(
              inlinePos &&
              inlinePos.x > plotRect.x + plotRect.w * 0.45 &&
              tolY >= inlinePos.y - 18 &&
              tolY <= inlinePos.y + inlinePos.h + 18
            ));
        align = lblOnLeft ? 'left' : 'right';
        tx = lblOnLeft ? plotRect.x + 8 : plotRect.x + plotRect.w - 8;
      }
      const placeAbove = o.tolLabelPos === 'above'
        ? true
        : (o.tolLabelPos === 'below' ? false : (tolY > plotRect.y + 24));
      const tyText = placeAbove ? tolY - 5 : tolY + 5;
      const haloX = align === 'center'
        ? tx - textW * 0.5 - padX
        : (align === 'left' ? tx - padX : tx - textW - padX);
      const haloY = placeAbove ? (tyText - textH - padY + 1) : (tyText - padY);
      ctx.fillStyle = withAlpha(p.canvasBg || p.bg || '#111110', 0.85);
      ctx.fillRect(haloX, haloY, textW + padX * 2, textH + padY * 2);

      ctx.fillStyle = p.textMuted || '#9E988C';
      ctx.textAlign = align;
      ctx.textBaseline = placeAbove ? 'bottom' : 'top';
      ctx.fillText(o.tolLabel, tx, tyText);
      ctx.restore();
    }

    ctx.restore();

    /* Draw legend (top strip or framed inset box) */
    if (labeledSeries.length > 0 && useTopStrip) {
      const startY = rect.y + (o.title ? 30 : 4);
      ctx.font = FONTS.sans;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      topLegendLayout.forEach(function (entry) {
        const lx = plotRect.x + entry.x;
        const ly = startY + entry.row * 22 + 10;
        ctx.save();
        ctx.strokeStyle = entry.item.color;
        ctx.lineWidth = entry.item.lw;
        if (entry.item.dash) ctx.setLineDash(entry.item.dash);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 16, ly);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = p.text || '#ECE8DF';
        drawFittedText(ctx, entry.item.label, lx + 22, ly, Math.max(50, plotRect.x + plotRect.w - (lx + 22)));
      });
    } else if (inlinePos) {
      ctx.save();
      ctx.fillStyle = withAlpha(p.canvasBg || p.bg || '#111110', 0.92);
      ctx.strokeStyle = p.border || 'rgba(236, 232, 224, 0.16)';
      ctx.lineWidth = 1;
      ctx.fillRect(inlinePos.x, inlinePos.y, inlinePos.w, inlinePos.h);
      ctx.strokeRect(inlinePos.x + 0.5, inlinePos.y + 0.5, inlinePos.w - 1, inlinePos.h - 1);

      ctx.font = FONTS.sans;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      labeledSeries.forEach(function (item, idx) {
        const ly = inlinePos.y + 17 + idx * 22;
        ctx.save();
        ctx.strokeStyle = item.color;
        ctx.lineWidth = item.lw;
        if (item.dash) ctx.setLineDash(item.dash);
        ctx.beginPath();
        const lineLen = inlinePos.w < 110 ? 12 : 18;
        ctx.moveTo(inlinePos.x + 8, ly);
        ctx.lineTo(inlinePos.x + 8 + lineLen, ly);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = p.text || '#ECE8DF';
        const lblX = inlinePos.x + 14 + lineLen;
        drawFittedText(ctx, item.label, lblX, ly, Math.max(28, inlinePos.x + inlinePos.w - lblX - 6));
      });
      ctx.restore();
    }

    ctx.restore();
    return {
      plotRect: plotRect,
      toX: toX,
      toY: toY,
      xMin: xMin,
      xMax: xMax,
      yMinExp: yMinExp,
      yMaxExp: yMaxExp
    };
  }

  /* ------------------------------------------------------------------------
     Sparse Matrix Sparsity Pattern (Spy Plot: orig vs fill-in vs pivot)
     ------------------------------------------------------------------------ */

  function drawSparsitySpy(ctx, rect, n, entries, pal, opts) {
    const o = opts || {};
    const p = pal || (EduDeck.getThemePalette ? EduDeck.getThemePalette() : {});
    const dim = Math.max(1, n || 1);
    const topSpace = o.title ? 28 : 4;
    const botSpace = (o.caption || o.showLegend) ? 26 : 4;
    const availW = Math.max(24, rect.w - 8);
    const availH = Math.max(24, rect.h - topSpace - botSpace);
    const side = Math.min(availW, availH);
    const bx = Math.round(rect.x + (rect.w - side) * 0.5);
    const by = Math.round(rect.y + topSpace + (availH - side) * 0.5);
    const cell = side / dim;

    ctx.save();

    if (o.title) {
      ctx.font = FONTS.title;
      ctx.fillStyle = p.inkStrong || p.text || '#F5F2EB';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(o.title, bx + side * 0.5, rect.y + 4);
    }

    /* Plate background */
    ctx.fillStyle = p.surface || '#1C1C1A';
    ctx.fillRect(bx, by, side, side);

    /* Optional active pivot row & column band */
    if (typeof o.pivot === 'number' && o.pivot >= 0 && o.pivot < dim) {
      ctx.fillStyle = p.amberSoft || 'rgba(212, 155, 56, 0.16)';
      ctx.fillRect(bx, by + o.pivot * cell, side, cell);
      ctx.fillRect(bx + o.pivot * cell, by, cell, side);
    }

    /* Optional faint cell grid when cells are wide enough */
    if (o.showGrid && cell >= 8) {
      ctx.strokeStyle = p.grid || 'rgba(236, 232, 224, 0.028)';
      ctx.lineWidth = 1;
      for (let i = 1; i < dim; i++) {
        const px = Math.round(bx + i * cell) + 0.5;
        const py = Math.round(by + i * cell) + 0.5;
        ctx.beginPath();
        ctx.moveTo(px, by);
        ctx.lineTo(px, by + side);
        ctx.moveTo(bx, py);
        ctx.lineTo(bx + side, py);
        ctx.stroke();
      }
    }

    /* Optional diagonal reference */
    if (o.showDiagonal) {
      ctx.strokeStyle = p.border || 'rgba(236, 232, 224, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + side, by + side);
      ctx.stroke();
    }

    /* Optional domain/block partition guide lines */
    if (Array.isArray(o.blockSplits) && o.blockSplits.length) {
      ctx.save();
      ctx.strokeStyle = p.borderStrong || 'rgba(236, 232, 224, 0.30)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      o.blockSplits.forEach(function (idx) {
        if (idx <= 0 || idx >= dim) return;
        const pos = idx * cell;
        ctx.beginPath();
        ctx.moveTo(bx + pos, by);
        ctx.lineTo(bx + pos, by + side);
        ctx.moveTo(bx, by + pos);
        ctx.lineTo(bx + side, by + pos);
        ctx.stroke();
      });
      ctx.restore();
    }

    /* Bucket entries by type for deterministic z-order */
    const buckets = { drop: [], orig: [], diag: [], fill: [], pivot: [] };
    const list = Array.isArray(entries) ? entries : [];
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      let r, c, type;
      if (Array.isArray(e)) {
        r = e[0];
        c = e[1];
        type = e[2] || 'orig';
      } else if (e) {
        r = e.r;
        c = e.c;
        type = e.type || 'orig';
      } else {
        continue;
      }
      if (r < 0 || r >= dim || c < 0 || c >= dim) continue;
      if (!buckets[type]) buckets.orig.push([r, c]);
      else buckets[type].push([r, c]);
    }

    const colorMap = {
      drop: withAlpha(p.textMuted || '#9E988C', 0.32),
      orig: o.origColor || p.blue || '#6B96C2',
      diag: o.diagColor || p.teal || '#52A391',
      fill: o.fillColor || p.cardinal || '#D14D41',
      pivot: o.pivotColor || p.amber || '#D49B38'
    };

    const dotSize = Math.max(1.6, cell * (cell >= 6 ? 0.76 : 0.90));
    const offset = (cell - dotSize) * 0.5;
    ['drop', 'orig', 'diag', 'fill', 'pivot'].forEach(function (type) {
      const pts = buckets[type];
      if (!pts.length) return;
      ctx.fillStyle = colorMap[type];
      for (let i = 0; i < pts.length; i++) {
        const rx = bx + pts[i][1] * cell + offset;
        const ry = by + pts[i][0] * cell + offset;
        ctx.fillRect(rx, ry, dotSize, dotSize);
      }
    });

    if (typeof o.pivot === 'number' && o.pivot >= 0 && o.pivot < dim) {
      ctx.strokeStyle = colorMap.pivot;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + o.pivot * cell + 0.5, by + o.pivot * cell + 0.5, Math.max(2, cell - 1), Math.max(2, cell - 1));
    }

    /* Crisp 4-sided outer frame */
    ctx.strokeStyle = p.borderStrong || p.axis || 'rgba(236, 232, 224, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, side - 1, side - 1);

    /* Optional caption or compact inline legend (>= 15px mono) */
    const footY = by + side + 14;
    if (o.caption) {
      ctx.font = FONTS.mono;
      ctx.fillStyle = p.textMuted || '#9E988C';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.caption, bx + side * 0.5, footY);
    } else if (o.showLegend) {
      ctx.font = FONTS.mono;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const items = [
        { label: 'orig', color: colorMap.orig },
        { label: 'fill', color: colorMap.fill }
      ];
      if (buckets.pivot.length || typeof o.pivot === 'number') {
        items.push({ label: 'pivot', color: colorMap.pivot });
      }
      const totalW = items.reduce(function (acc, it) {
        return acc + 14 + ctx.measureText(it.label).width + 14;
      }, -14);
      let cx = bx + Math.max(0, (side - totalW) * 0.5);
      items.forEach(function (it) {
        ctx.fillStyle = it.color;
        ctx.fillRect(cx, footY - 4, 8, 8);
        ctx.fillStyle = p.textMuted || '#9E988C';
        ctx.fillText(it.label, cx + 13, footY);
        cx += 14 + ctx.measureText(it.label).width + 14;
      });
    }

    ctx.restore();
    return {
      box: { x: bx, y: by, w: side, h: side },
      cellSize: cell,
      cellCenter: function (r, c) {
        return { x: bx + (c + 0.5) * cell, y: by + (r + 0.5) * cell };
      }
    };
  }

  /* ------------------------------------------------------------------------
     Dense Matrix Heatmap Helper (>= 15px numeric cell labels when cell fits)
     ------------------------------------------------------------------------ */

  function drawMatrixHeatmap(ctx, rect, M, pal, opts) {
    const o = opts || {};
    const p = pal || (EduDeck.getThemePalette ? EduDeck.getThemePalette() : {});
    if (!M || !M.length) return null;

    const is2D = Array.isArray(M[0]) || ArrayBuffer.isView(M[0]);
    const rows = is2D ? M.length : (o.rows || Math.round(Math.sqrt(M.length)));
    const cols = is2D ? M[0].length : (o.cols || Math.ceil(M.length / Math.max(1, rows)));
    const getVal = function (r, c) {
      return is2D ? Number(M[r][c]) : Number(M[r * cols + c]);
    };

    let maxAbs = o.maxAbs;
    if (!Number.isFinite(maxAbs) || maxAbs <= 0) {
      maxAbs = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const av = Math.abs(getVal(r, c));
          if (Number.isFinite(av) && av > maxAbs) maxAbs = av;
        }
      }
      if (maxAbs < 1e-12) maxAbs = 1;
    }

    ctx.save();
    ctx.font = FONTS.mono;

    let rowLblPad = 0;
    if (Array.isArray(o.rowLabels) && o.rowLabels.length) {
      o.rowLabels.forEach(function (lbl) {
        const w = ctx.measureText(String(lbl)).width;
        if (w > rowLblPad) rowLblPad = w;
      });
      rowLblPad += 12;
    }
    const titlePad = o.title ? 28 : 4;
    const colLblPad = Array.isArray(o.colLabels) && o.colLabels.length ? 24 : 0;

    const availW = Math.max(24, rect.w - rowLblPad - 8);
    const availH = Math.max(24, rect.h - titlePad - colLblPad - 8);

    let cellW = availW / Math.max(1, cols);
    let cellH = availH / Math.max(1, rows);
    if (o.square !== false) {
      const s = Math.min(cellW, cellH);
      cellW = s;
      cellH = s;
    }

    const gridW = cellW * cols;
    const gridH = cellH * rows;
    const bx = Math.round(rect.x + rowLblPad + (availW - gridW) * 0.5);
    const by = Math.round(rect.y + titlePad + colLblPad + (availH - gridH) * 0.5);

    if (o.title) {
      ctx.font = FONTS.title;
      ctx.fillStyle = p.inkStrong || p.text || '#F5F2EB';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(o.title, bx + gridW * 0.5, rect.y + 4);
    }

    const digits = o.digits !== undefined ? o.digits : 1;
    const canFitText = cellW >= 36 && cellH >= 24;
    const showNumbers = o.showNumbers === true || (o.showNumbers !== false && canFitText);
    const mode = o.mode || 'diverging';

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = getVal(r, c);
        const cx = bx + c * cellW;
        const cy = by + r * cellH;
        const fill = (o.zeroBlank && Math.abs(v) < 1e-12)
          ? (p.surface || '#1C1C1A')
          : (mode === 'magnitude'
            ? magnitudeColor(Math.abs(v) / maxAbs, p)
            : divergingColor(v, maxAbs, p));

        ctx.fillStyle = fill;
        ctx.fillRect(cx, cy, cellW, cellH);

        if (showNumbers && !(o.zeroBlank && Math.abs(v) < 1e-12)) {
          const lum = relativeLuminance(parseColorRgb(fill));
          ctx.font = FONTS.mono;
          ctx.fillStyle = lum > 0.36 ? '#141413' : '#F5F2EB';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const text = Math.abs(v - Math.round(v)) < 1e-6 && digits === 0 ? String(Math.round(v)) : fmt(v, digits);
          ctx.fillText(text, cx + cellW * 0.5, cy + cellH * 0.5);
        }
      }
    }

    /* Subtle interior cell grid */
    if (cellW >= 10 && cellH >= 10) {
      ctx.strokeStyle = p.border || 'rgba(236, 232, 224, 0.14)';
      ctx.lineWidth = 1;
      for (let c = 1; c < cols; c++) {
        const px = Math.round(bx + c * cellW) + 0.5;
        ctx.beginPath();
        ctx.moveTo(px, by);
        ctx.lineTo(px, by + gridH);
        ctx.stroke();
      }
      for (let r = 1; r < rows; r++) {
        const py = Math.round(by + r * cellH) + 0.5;
        ctx.beginPath();
        ctx.moveTo(bx, py);
        ctx.lineTo(bx + gridW, py);
        ctx.stroke();
      }
    }

    /* Optional row / col / cell highlight */
    if (typeof o.highlightRow === 'number' && o.highlightRow >= 0 && o.highlightRow < rows) {
      ctx.strokeStyle = p.amber || '#D49B38';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 1, by + o.highlightRow * cellH + 1, gridW - 2, cellH - 2);
    }
    if (typeof o.highlightCol === 'number' && o.highlightCol >= 0 && o.highlightCol < cols) {
      ctx.strokeStyle = p.amber || '#D49B38';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + o.highlightCol * cellW + 1, by + 1, cellW - 2, gridH - 2);
    }
    if (o.highlightCell && typeof o.highlightCell.r === 'number' && typeof o.highlightCell.c === 'number') {
      ctx.strokeStyle = p.amber || '#D49B38';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(
        bx + o.highlightCell.c * cellW + 1,
        by + o.highlightCell.r * cellH + 1,
        cellW - 2,
        cellH - 2
      );
    }

    /* Outer border */
    ctx.strokeStyle = p.borderStrong || p.axis || 'rgba(236, 232, 224, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, gridW - 1, gridH - 1);

    /* Optional row/col labels (15px mono) */
    ctx.font = FONTS.mono;
    ctx.fillStyle = p.textMuted || '#9E988C';
    if (Array.isArray(o.rowLabels)) {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let r = 0; r < Math.min(rows, o.rowLabels.length); r++) {
        ctx.fillText(String(o.rowLabels[r]), bx - 8, by + (r + 0.5) * cellH);
      }
    }
    if (Array.isArray(o.colLabels)) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (let c = 0; c < Math.min(cols, o.colLabels.length); c++) {
        ctx.fillText(String(o.colLabels[c]), bx + (c + 0.5) * cellW, by - 6);
      }
    }

    ctx.restore();
    return {
      box: { x: bx, y: by, w: gridW, h: gridH },
      cellW: cellW,
      cellH: cellH,
      cellRect: function (r, c) {
        return { x: bx + c * cellW, y: by + r * cellH, w: cellW, h: cellH };
      }
    };
  }

  /* ------------------------------------------------------------------------
     DOM Builders (Strictly >= 15px Architectural Lab Controls)
     ------------------------------------------------------------------------ */

  function escapeText(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createLabShell(mountEl, opts) {
    const o = opts || {};
    mountEl.innerHTML = '';

    const shell = document.createElement('div');
    shell.className = 'lab-shell';

    let toolbar = null;
    if (o.toolbar !== false) {
      toolbar = document.createElement('div');
      toolbar.className = 'lab-toolbar';
      shell.appendChild(toolbar);
    }

    const stage = document.createElement('div');
    stage.className = 'lab-stage';
    if (o.stageMinHeight) {
      stage.style.minHeight = o.stageMinHeight + 'px';
    }

    let canvas = null;
    if (o.canvas !== false) {
      canvas = document.createElement('canvas');
      canvas.className = 'lab-canvas';
      if (o.ariaLabel) canvas.setAttribute('aria-label', o.ariaLabel);
      stage.appendChild(canvas);
    }
    shell.appendChild(stage);

    let controlsGrid = null;
    if (o.controlsGrid) {
      controlsGrid = document.createElement('div');
      controlsGrid.className = 'lab-controls-grid';
      shell.appendChild(controlsGrid);
    }

    let readoutRow = null;
    if (o.readout !== false) {
      readoutRow = document.createElement('div');
      readoutRow.className = 'lab-readout-row';
      shell.appendChild(readoutRow);
    }

    mountEl.appendChild(shell);

    function setReadout(chips) {
      if (!readoutRow) return;
      if (!Array.isArray(chips) || chips.length === 0) {
        readoutRow.innerHTML = '';
        return;
      }
      readoutRow.innerHTML = chips.map(function (chip) {
        if (!chip) return '';
        if (chip.status) {
          const text = chip.rawHtml != null ? chip.rawHtml : escapeText(chip.val != null ? chip.val : (chip.label || ''));
          return '<span class="lab-badge-status is-' + escapeText(chip.status) + '">' + text + '</span>';
        }
        const keyText = chip.keyHtml != null
          ? chip.keyHtml
          : escapeText(chip.key != null ? chip.key : (chip.label || ''));
        const valText = chip.valHtml != null
          ? chip.valHtml
          : (chip.html != null ? chip.html : escapeText(chip.val != null ? chip.val : (chip.value != null ? chip.value : '')));
        return (
          '<span class="lab-readout-chip">' +
            (keyText ? '<span class="lab-readout-key">' + keyText + '</span>' : '') +
            '<span class="lab-readout-val">' + valText + '</span>' +
          '</span>'
        );
      }).join('');
    }

    return {
      shell: shell,
      toolbar: toolbar,
      stage: stage,
      canvas: canvas,
      controlsGrid: controlsGrid,
      readoutRow: readoutRow,
      setReadout: setReadout
    };
  }

  function addSegControl(toolbar, opts) {
    const o = opts || {};
    const options = (o.options || []).map(function (item) {
      if (typeof item === 'string') return { value: item, label: item };
      return item;
    });
    const isPills = o.style === 'pills';
    const wrap = document.createElement('div');
    wrap.className = isPills ? 'lab-pill-group' : 'lab-seg';
    wrap.setAttribute('role', 'group');
    if (o.ariaLabel) wrap.setAttribute('aria-label', o.ariaLabel);

    let current = o.value !== undefined ? o.value : (options[0] ? options[0].value : '');
    const buttons = [];

    options.forEach(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = (isPills ? 'lab-pill' : 'lab-seg-btn') + (opt.value === current ? ' is-active' : '');
      btn.textContent = opt.label != null ? opt.label : String(opt.value);
      btn.dataset.value = String(opt.value);
      btn.setAttribute('aria-pressed', opt.value === current ? 'true' : 'false');
      if (opt.title) btn.title = opt.title;
      btn.addEventListener('click', function () {
        if (current === opt.value && !o.allowReselect) return;
        setValue(opt.value, false);
      });
      wrap.appendChild(btn);
      buttons.push({ btn: btn, value: opt.value });
    });

    if (toolbar) toolbar.appendChild(wrap);

    function setValue(val, silent) {
      current = val;
      buttons.forEach(function (entry) {
        const active = entry.value === current;
        entry.btn.classList.toggle('is-active', active);
        entry.btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (!silent && typeof o.onChange === 'function') {
        o.onChange(current);
      }
    }

    return {
      el: wrap,
      getValue: function () { return current; },
      setValue: setValue
    };
  }

  function addSlider(container, opts) {
    const o = opts || {};
    const isInline = o.inline !== undefined
      ? Boolean(o.inline)
      : Boolean(container && container.classList && container.classList.contains('lab-toolbar'));

    const wrap = document.createElement('div');
    wrap.className = 'lab-control' + (isInline ? ' is-inline' : '');
    if (o.width) {
      wrap.style.flexBasis = typeof o.width === 'number' ? o.width + 'px' : o.width;
    }

    const head = document.createElement('div');
    head.className = 'lab-control-head';

    const labelEl = document.createElement('span');
    labelEl.textContent = o.label || '';

    const output = document.createElement('output');
    head.appendChild(labelEl);
    head.appendChild(output);

    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'lab-slider';
    input.min = String(o.min !== undefined ? o.min : 0);
    input.max = String(o.max !== undefined ? o.max : 100);
    input.step = String(o.step !== undefined ? o.step : 1);
    const initVal = o.value !== undefined ? o.value : Number(input.min);
    input.value = String(initVal);
    if (o.ariaLabel || o.label) input.setAttribute('aria-label', o.ariaLabel || o.label);
    if (o.disabled) input.disabled = true;

    const formatVal = function (v) {
      return typeof o.format === 'function' ? o.format(v) : String(v);
    };
    output.textContent = formatVal(Number(input.value));

    input.addEventListener('input', function () {
      const v = Number(input.value);
      output.textContent = formatVal(v);
      if (typeof o.onInput === 'function') o.onInput(v);
      else if (typeof o.onChange === 'function') o.onChange(v);
    });

    if (typeof o.onInput === 'function' && typeof o.onChange === 'function') {
      input.addEventListener('change', function () {
        o.onChange(Number(input.value));
      });
    }

    wrap.appendChild(head);
    wrap.appendChild(input);
    if (container) container.appendChild(wrap);

    function setValue(val, silent) {
      input.value = String(val);
      const v = Number(input.value);
      output.textContent = formatVal(v);
      if (!silent) {
        if (typeof o.onInput === 'function') o.onInput(v);
        else if (typeof o.onChange === 'function') o.onChange(v);
      }
    }

    return {
      el: wrap,
      input: input,
      output: output,
      getValue: function () { return Number(input.value); },
      setValue: setValue,
      setDisabled: function (flag) { input.disabled = Boolean(flag); }
    };
  }

  function addButton(toolbar, label, onClick, opts) {
    const o = opts || {};
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lab-btn' + (o.primary ? ' is-primary' : '') + (o.active ? ' is-active' : '');
    btn.textContent = label || '';
    if (o.title) btn.title = o.title;
    if (o.ariaLabel) btn.setAttribute('aria-label', o.ariaLabel);
    if (o.disabled) btn.disabled = true;
    if (typeof onClick === 'function') {
      btn.addEventListener('click', onClick);
    }

    btn.setLabel = function (nextLabel) {
      btn.textContent = nextLabel;
    };
    btn.setActive = function (flag) {
      btn.classList.toggle('is-active', Boolean(flag));
    };

    if (toolbar) toolbar.appendChild(btn);
    return btn;
  }

  function addSelect(toolbar, opts) {
    const o = opts || {};
    const options = (o.options || []).map(function (item) {
      if (typeof item === 'string') return { value: item, label: item };
      return item;
    });

    const group = document.createElement('div');
    group.className = 'lab-select-group';

    if (o.label) {
      const lbl = document.createElement('span');
      lbl.className = 'lab-select-label';
      lbl.textContent = o.label;
      group.appendChild(lbl);
    }

    const wrap = document.createElement('div');
    wrap.className = 'lab-select-wrap';

    const select = document.createElement('select');
    select.className = 'lab-select';
    if (o.ariaLabel || o.label) select.setAttribute('aria-label', o.ariaLabel || o.label);
    if (o.title) select.title = o.title;

    options.forEach(function (opt) {
      const el = document.createElement('option');
      el.value = String(opt.value);
      el.textContent = opt.label != null ? opt.label : String(opt.value);
      select.appendChild(el);
    });

    if (o.value !== undefined) {
      select.value = String(o.value);
    }

    select.addEventListener('change', function () {
      if (typeof o.onChange === 'function') {
        o.onChange(select.value);
      }
    });

    wrap.appendChild(select);
    group.appendChild(wrap);
    if (toolbar) toolbar.appendChild(group);

    return {
      el: group,
      select: select,
      getValue: function () { return select.value; },
      setValue: function (val, silent) {
        select.value = String(val);
        if (!silent && typeof o.onChange === 'function') {
          o.onChange(select.value);
        }
      }
    };
  }

  function addToggle(toolbar, label, initial, onChange) {
    let active = Boolean(initial);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lab-btn lab-toggle' + (active ? ' is-active' : '');
    btn.textContent = label || '';
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');

    function setValue(flag, silent) {
      active = Boolean(flag);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      if (!silent && typeof onChange === 'function') {
        onChange(active);
      }
    }

    btn.addEventListener('click', function () {
      setValue(!active, false);
    });

    if (toolbar) toolbar.appendChild(btn);

    return {
      el: btn,
      getValue: function () { return active; },
      setValue: setValue
    };
  }

  EduDeck.LabKit = {
    FONTS: FONTS,
    clamp: clamp,
    lerp: lerp,
    fmt: fmt,
    fmtSci: fmtSci,
    fmtInt: fmtInt,
    parseColorRgb: parseColorRgb,
    withAlpha: withAlpha,
    mixRgb: mixRgb,
    magnitudeColor: magnitudeColor,
    divergingColor: divergingColor,
    fitCanvas: fitCanvas,
    clearCanvas: clearCanvas,
    drawArrow: drawArrow,
    drawFittedText: drawFittedText,
    drawAxesFrame: drawAxesFrame,
    drawLogPlot: drawLogPlot,
    drawSparsitySpy: drawSparsitySpy,
    drawMatrixHeatmap: drawMatrixHeatmap,
    createLabShell: createLabShell,
    addSegControl: addSegControl,
    addSlider: addSlider,
    addButton: addButton,
    addSelect: addSelect,
    addToggle: addToggle
  };
})();
