(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});

  /* =========================================================================
   * Shared Canvas & DOM LabKit (Domain-Agnostic)
   * STRICT MINIMUM FONT FLOOR: Every ctx.font size is >= 15px.
   * ========================================================================= */

  const FONTS = {
    sans: '500 15px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    sansBold: '600 15px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    title: '600 16px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    mono: '500 15px "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
    monoBold: '600 15px "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace'
  };

  /* -------------------------------------------------------------------------
   * Math, Formatting & Color Utilities
   * ------------------------------------------------------------------------- */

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

  function niceTicks(minVal, maxVal, targetCount) {
    const count = Math.max(2, Math.floor(targetCount || 5));
    const span = maxVal - minVal;
    if (!isFinite(span) || span <= 0) return [minVal];
    const roughStep = span / (count - 1);
    const pow10 = Math.pow(10, Math.floor(Math.log10(roughStep)));
    const frac = roughStep / pow10;
    let niceFrac = 1;
    if (frac <= 1.2) niceFrac = 1;
    else if (frac <= 2.4) niceFrac = 2;
    else if (frac <= 3.5) niceFrac = 2.5;
    else if (frac <= 6.5) niceFrac = 5;
    else niceFrac = 10;
    const step = niceFrac * pow10;
    const start = Math.ceil((minVal - step * 1e-6) / step) * step;
    const ticks = [];
    const maxIter = 64;
    for (let i = 0; i < maxIter; i++) {
      const val = start + i * step;
      if (val > maxVal + step * 1e-6) break;
      ticks.push(Math.abs(val) < step * 1e-9 ? 0 : val);
    }
    return ticks.length ? ticks : [minVal, maxVal];
  }

  function formatTickDefault(v) {
    if (!isFinite(v)) return '';
    const av = Math.abs(v);
    if (av < 1e-10) return '0';
    if (av >= 1e4 || av < 1e-3) return v.toExponential(0);
    const rounded = Math.round(v * 1e6) / 1e6;
    if (Math.abs(rounded - Math.round(rounded)) < 1e-6) return String(Math.round(rounded));
    if (Math.abs(rounded * 10 - Math.round(rounded * 10)) < 1e-5) return rounded.toFixed(1);
    return rounded.toFixed(2);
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
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + clamp(alpha, 0, 1).toFixed(3) + ')';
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

  function divergingFill(vNorm, pal, alphaScale) {
    const v = clamp(vNorm, -1, 1);
    const mag = Math.abs(v);
    const a = typeof alphaScale === 'number' ? alphaScale : 0.88;
    const cMid = parseColorRgb(pal.surface);
    const cNeg = parseColorRgb(pal.blue);
    const cPos = parseColorRgb(pal.cardinal);
    const rgb = v < 0 ? mixRgb(cMid, cNeg, mag) : mixRgb(cMid, cPos, mag);
    const alpha = clamp((0.06 + 0.90 * Math.pow(mag, 0.82)) * a, 0.04, 0.96);
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + alpha.toFixed(3) + ')';
  }

  /* -------------------------------------------------------------------------
   * Canvas Sizing & Drawing Primitives
   * ------------------------------------------------------------------------- */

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
    if (h > (canvas.clientHeight || 0) || (typeof window !== 'undefined' && window.innerWidth <= 640)) {
      canvas.style.height = h + 'px';
      if (parent && parent.classList && parent.classList.contains('lab-stage')) {
        parent.style.minHeight = h + 'px';
      }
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
    ctx.font = o.font || FONTS.sansBold;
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

  function drawPlotFrame(ctx, box, pal, title, xLabel, yLabel, opts) {
    const o = opts || {};
    ctx.save();
    if (o.bg) {
      ctx.fillStyle = o.bg;
      ctx.fillRect(box.x, box.y, box.w, box.h);
    }
    if (o.border) {
      ctx.strokeStyle = o.borderColor || pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x + 0.5, box.y + 0.5, Math.max(0, box.w - 1), Math.max(0, box.h - 1));
    }
    if (title) {
      ctx.font = o.titleFont || FONTS.sansBold;
      ctx.fillStyle = o.titleColor || pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(title, box.x + 8, box.y + 6);
    }
    if (o.titleRight) {
      ctx.font = FONTS.mono;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(o.titleRight, box.x + box.w - 8, box.y + 6);
    }
    if (xLabel) {
      ctx.font = FONTS.sans;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(xLabel, box.x + box.w - 8, box.y + box.h - 4);
    }
    if (yLabel) {
      ctx.font = FONTS.sans;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(yLabel, box.x + 8, box.y + (title ? 26 : 6));
    }
    ctx.restore();
  }

  function drawAxesGrid(ctx, box, xRange, yRange, pal, opts) {
    const o = opts || {};
    const xMin = xRange[0];
    const xMax = xRange[1];
    const yMin = yRange[0];
    const yMax = yRange[1];
    const xSpan = xMax - xMin || 1;
    const ySpan = yMax - yMin || 1;

    function toX(v) {
      return box.x + ((v - xMin) / xSpan) * box.w;
    }
    function toY(v) {
      return box.y + box.h - ((v - yMin) / ySpan) * box.h;
    }
    function fromX(px) {
      return xMin + ((px - box.x) / (box.w || 1)) * xSpan;
    }
    function fromY(py) {
      return yMin + ((box.y + box.h - py) / (box.h || 1)) * ySpan;
    }

    const xTicks = Array.isArray(o.xTicks)
      ? o.xTicks
      : niceTicks(xMin, xMax, typeof o.xTicks === 'number' ? o.xTicks : Math.max(3, Math.min(7, Math.floor(box.w / 82))));
    const yTicks = Array.isArray(o.yTicks)
      ? o.yTicks
      : niceTicks(yMin, yMax, typeof o.yTicks === 'number' ? o.yTicks : Math.max(3, Math.min(6, Math.floor(box.h / 46))));

    const xFmt = typeof o.xFormat === 'function' ? o.xFormat : formatTickDefault;
    const yFmt = typeof o.yFormat === 'function' ? o.yFormat : formatTickDefault;
    const showGrid = o.showGrid !== false;
    const showZeroAxes = o.showZeroAxes !== false;
    const showBox = o.showBox !== false;
    const showXTicks = o.showXTicks !== false;
    const showYTicks = o.showYTicks !== false;

    ctx.save();

    if (o.bg) {
      ctx.fillStyle = o.bg;
      ctx.fillRect(box.x, box.y, box.w, box.h);
    }

    if (showGrid) {
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      xTicks.forEach(function (v) {
        if (v < xMin - xSpan * 1e-6 || v > xMax + xSpan * 1e-6) return;
        const px = Math.round(toX(v)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(px, box.y);
        ctx.lineTo(px, box.y + box.h);
        ctx.stroke();
      });
      yTicks.forEach(function (v) {
        if (v < yMin - ySpan * 1e-6 || v > yMax + ySpan * 1e-6) return;
        const py = Math.round(toY(v)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(box.x, py);
        ctx.lineTo(box.x + box.w, py);
        ctx.stroke();
      });
    }

    if (showZeroAxes) {
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.25;
      if (0 >= xMin && 0 <= xMax) {
        const px0 = Math.round(toX(0)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(px0, box.y);
        ctx.lineTo(px0, box.y + box.h);
        ctx.stroke();
      }
      if (0 >= yMin && 0 <= yMax) {
        const py0 = Math.round(toY(0)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(box.x, py0);
        ctx.lineTo(box.x + box.w, py0);
        ctx.stroke();
      }
    }

    if (showBox) {
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(
        Math.round(box.x) + 0.5,
        Math.round(box.y) + 0.5,
        Math.max(0, Math.round(box.w)),
        Math.max(0, Math.round(box.h))
      );
    }

    ctx.font = FONTS.mono;
    ctx.fillStyle = pal.textMuted;

    if (showXTicks) {
      let lastRight = -Infinity;
      const sortedX = xTicks.slice().sort(function (a, b) { return a - b; });
      const tickY = box.y + box.h;
      ctx.textBaseline = 'top';
      sortedX.forEach(function (v) {
        if (v < xMin - xSpan * 1e-6 || v > xMax + xSpan * 1e-6) return;
        const px = toX(v);
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(Math.round(px) + 0.5, tickY);
        ctx.lineTo(Math.round(px) + 0.5, tickY + 4);
        ctx.stroke();

        const label = String(xFmt(v));
        const tw = ctx.measureText(label).width;
        let lx = px;
        let align = 'center';
        if (px - tw * 0.5 < box.x - 4) {
          align = 'left';
          lx = Math.max(box.x - 2, px - 2);
        } else if (px + tw * 0.5 > box.x + box.w + 4) {
          align = 'right';
          lx = Math.min(box.x + box.w + 2, px + 2);
        }
        const leftEdge = align === 'left' ? lx : (align === 'right' ? lx - tw : lx - tw * 0.5);
        const rightEdge = leftEdge + tw;
        if (leftEdge >= lastRight + 8) {
          ctx.textAlign = align;
          ctx.fillText(label, lx, tickY + 6);
          lastRight = rightEdge;
        }
      });
    }

    if (showYTicks) {
      let lastY = Infinity;
      const sortedY = yTicks.slice().sort(function (a, b) { return a - b; });
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      sortedY.forEach(function (v) {
        if (v < yMin - ySpan * 1e-6 || v > yMax + ySpan * 1e-6) return;
        const py = toY(v);
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(box.x - 4, Math.round(py) + 0.5);
        ctx.lineTo(box.x, Math.round(py) + 0.5);
        ctx.stroke();

        if (lastY - py >= 18) {
          ctx.fillText(String(yFmt(v)), box.x - 7, py);
          lastY = py;
        }
      });
    }

    if (o.xLabel) {
      ctx.font = FONTS.sans;
      ctx.fillStyle = pal.textMuted;
      ctx.textBaseline = 'top';
      if (o.xLabelAlign === 'right') {
        ctx.textAlign = 'right';
        ctx.fillText(o.xLabel, box.x + box.w, box.y + box.h + (showXTicks ? 24 : 6));
      } else {
        ctx.textAlign = 'center';
        ctx.fillText(o.xLabel, box.x + box.w * 0.5, box.y + box.h + (showXTicks ? 24 : 6));
      }
    }

    if (o.yLabel) {
      ctx.font = FONTS.sans;
      ctx.fillStyle = pal.textMuted;
      if (o.yLabelRotate) {
        ctx.save();
        ctx.translate(Math.max(10, box.x - 48), box.y + box.h * 0.5);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(o.yLabel, 0, 0);
        ctx.restore();
      } else {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(o.yLabel, box.x, Math.max(16, box.y - 6));
      }
    }

    ctx.restore();

    return {
      toX: toX,
      toY: toY,
      fromX: fromX,
      fromY: fromY,
      xTicks: xTicks,
      yTicks: yTicks
    };
  }

  function drawLegendRow(ctx, items, x, y, maxW, pal, opts) {
    if (!Array.isArray(items) || items.length === 0) return { height: 0, rows: 0 };
    const o = opts || {};
    const font = o.font || FONTS.sans;
    const itemGap = typeof o.itemGap === 'number' ? o.itemGap : 16;
    const rowH = typeof o.rowH === 'number' ? o.rowH : 22;
    const align = o.align || 'left';
    const availW = Math.max(80, maxW || 400);

    ctx.save();
    ctx.font = font;

    const measured = items.map(function (it) {
      const marker = it.marker || 'line';
      const swatchW = (marker === 'dot' || marker === 'square' || marker === 'swatch') ? 11 : 18;
      const textW = ctx.measureText(String(it.label || '')).width;
      return {
        item: it,
        marker: marker,
        swatchW: swatchW,
        width: swatchW + 6 + textW
      };
    });

    const rows = [];
    let curRow = [];
    let curW = 0;

    measured.forEach(function (m) {
      const needed = curRow.length ? curW + itemGap + m.width : m.width;
      if (curRow.length && needed > availW) {
        rows.push({ entries: curRow, totalW: curW });
        curRow = [m];
        curW = m.width;
      } else {
        curRow.push(m);
        curW = needed;
      }
    });
    if (curRow.length) {
      rows.push({ entries: curRow, totalW: curW });
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    rows.forEach(function (row, rIdx) {
      let cx = x;
      if (align === 'right') {
        cx = x + Math.max(0, availW - row.totalW);
      } else if (align === 'center') {
        cx = x + Math.max(0, (availW - row.totalW) * 0.5);
      }
      const cy = y + rIdx * rowH + rowH * 0.5;

      row.entries.forEach(function (entry) {
        const it = entry.item;
        const isActive = it.active !== false;
        const col = it.color || pal.cardinal;

        ctx.save();
        ctx.globalAlpha = isActive ? 1 : 0.38;

        if (entry.marker === 'dot') {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(cx + 5, cy, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (entry.marker === 'square' || entry.marker === 'swatch') {
          ctx.fillStyle = it.fillColor || withAlpha(col, 0.28);
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.fillRect(cx + 1, cy - 4.5, 9, 9);
          ctx.strokeRect(cx + 1, cy - 4.5, 9, 9);
        } else {
          ctx.strokeStyle = col;
          ctx.lineWidth = it.lineWidth || 2.4;
          if (Array.isArray(it.dash) && it.dash.length) {
            ctx.setLineDash(it.dash);
          }
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + entry.swatchW, cy);
          ctx.stroke();
        }

        ctx.setLineDash([]);
        ctx.font = font;
        ctx.fillStyle = pal.text;
        ctx.fillText(String(it.label || ''), cx + entry.swatchW + 6, cy + 0.5);
        ctx.restore();

        cx += entry.width + itemGap;
      });
    });

    ctx.restore();
    return { height: rows.length * rowH, rows: rows.length };
  }

  /* -------------------------------------------------------------------------
   * DOM Builders for Interactive Labs
   * ------------------------------------------------------------------------- */

  function formatMathHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>')
      .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
      .replace(/_([A-Za-z0-9\u03B1-\u03C9\u0391-\u03A9]+)/g, '<sub>$1</sub>')
      .replace(/\^([A-Za-z0-9+\-]+)/g, '<sup>$1</sup>');
  }

  function resolveColorToken(color) {
    if (!color) return '';
    if (color === 'cardinal' || color === 'teal' || color === 'amber' || color === 'blue') {
      return 'var(--' + color + ')';
    }
    return color;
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

    parent.appendChild(group);
    return { group: group, buttons: buttons, setActive: setActive };
  }

  function createToggleRow(parent, items, onChange, opts) {
    const o = opts || {};
    const minActive = typeof o.minActive === 'number' ? o.minActive : 0;
    const row = document.createElement('div');
    row.className = 'lab-toggle-row';
    row.setAttribute('role', 'group');
    if (o.ariaLabel) row.setAttribute('aria-label', o.ariaLabel);

    const activeState = {};
    const buttons = {};

    function syncButton(id) {
      const btn = buttons[id];
      const on = Boolean(activeState[id]);
      if (!btn) return;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    function countActive() {
      return Object.keys(activeState).reduce(function (acc, k) {
        return acc + (activeState[k] ? 1 : 0);
      }, 0);
    }

    function setActive(id, enabled) {
      if (!(id in activeState)) return;
      activeState[id] = Boolean(enabled);
      syncButton(id);
    }

    function setAll(map) {
      Object.keys(map || {}).forEach(function (k) {
        if (k in activeState) {
          activeState[k] = Boolean(map[k]);
          syncButton(k);
        }
      });
    }

    function getState() {
      const copy = {};
      Object.keys(activeState).forEach(function (k) {
        copy[k] = activeState[k];
      });
      return copy;
    }

    items.forEach(function (item) {
      const on = item.active !== false;
      activeState[item.id] = on;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lab-toggle-pill' + (on ? ' is-active' : '');
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');

      const swatch = document.createElement('span');
      swatch.className = 'lab-toggle-swatch';
      const resolvedColor = resolveColorToken(item.color);
      if (resolvedColor) {
        swatch.style.setProperty('--toggle-color', resolvedColor);
      }

      const labelSpan = document.createElement('span');
      labelSpan.innerHTML = formatMathHtml(item.label);

      btn.appendChild(swatch);
      btn.appendChild(labelSpan);

      btn.addEventListener('click', function () {
        const next = !activeState[item.id];
        if (!next && countActive() <= minActive) return;
        activeState[item.id] = next;
        syncButton(item.id);
        if (typeof onChange === 'function') {
          onChange(getState(), item.id, next);
        }
      });

      row.appendChild(btn);
      buttons[item.id] = btn;
    });

    parent.appendChild(row);
    return {
      row: row,
      buttons: buttons,
      getState: getState,
      setActive: setActive,
      setAll: setAll
    };
  }

  EduDeck.LabKit = {
    FONTS: FONTS,
    clamp: clamp,
    lerp: lerp,
    fmt: fmt,
    fmtSci: fmtSci,
    niceTicks: niceTicks,
    parseColorRgb: parseColorRgb,
    withAlpha: withAlpha,
    mixRgb: mixRgb,
    thermalFill: thermalFill,
    divergingFill: divergingFill,
    fitCanvas: fitCanvas,
    drawArrow: drawArrow,
    drawDashed: drawDashed,
    drawRoundRect: drawRoundRect,
    drawLabelPill: drawLabelPill,
    drawDivider: drawDivider,
    drawPlotFrame: drawPlotFrame,
    drawAxesGrid: drawAxesGrid,
    drawLegendRow: drawLegendRow,
    formatMathHtml: formatMathHtml,
    createLabDom: createLabDom,
    createPillGroup: createPillGroup,
    createToggleRow: createToggleRow
  };
})();
