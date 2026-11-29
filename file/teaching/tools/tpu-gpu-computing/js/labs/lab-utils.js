(function (root, factory) {
  'use strict';
  const U = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = U;
  }
  if (typeof window !== 'undefined') {
    const TPUGPU = (window.TPUGPU = window.TPUGPU || {});
    TPUGPU.utils = U;
    if (typeof TPUGPU.registerLab !== 'function') {
      TPUGPU.labs = TPUGPU.labs || {};
      TPUGPU.registerLab = function (id, fn) {
        TPUGPU.labs[id] = fn;
      };
    }
  } else if (root && typeof root === 'object') {
    root.TPUGPUUtils = U;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this), function () {
  'use strict';

  /* =========================================================================
   * Shared Canvas Typography Constants
   * STRICT MINIMUM FONT FLOOR: Every canvas font size is >= 15px.
   * ========================================================================= */

  const FONT_SANS = '500 15px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_SANS_BOLD = '600 15px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_TITLE = '600 16px "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_MONO = '500 15px "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';
  const FONT_MONO_BOLD = '600 15px "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';

  /* =========================================================================
   * Lab Registration Wrapper
   * ========================================================================= */

  function registerLab(id, fn) {
    if (typeof window === 'undefined') return;
    const TPUGPU = (window.TPUGPU = window.TPUGPU || {});
    if (typeof TPUGPU.registerLab === 'function') {
      TPUGPU.registerLab(id, fn);
    } else {
      TPUGPU.labs = TPUGPU.labs || {};
      TPUGPU.labs[id] = fn;
    }
  }

  /* =========================================================================
   * Numeric & Formatting Helpers
   * ========================================================================= */

  function clamp(v, lo, hi) {
    if (!Number.isFinite(v)) return lo;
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

  /* =========================================================================
   * Dual-Theme Color Parsing & Interpolation Helpers
   * ========================================================================= */

  function parseColorRgb(color) {
    if (Array.isArray(color) && color.length >= 3) {
      return [Number(color[0]) || 0, Number(color[1]) || 0, Number(color[2]) || 0];
    }
    if (!color || typeof color !== 'string') return [209, 77, 65];
    if (color.charAt(0) === '#') {
      let hex = color.slice(1);
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      const num = parseInt(hex, 16);
      if (Number.isNaN(num)) return [128, 128, 128];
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
    const a = Array.isArray(c1) ? c1 : parseColorRgb(c1);
    const b = Array.isArray(c2) ? c2 : parseColorRgb(c2);
    const k = clamp(t, 0, 1);
    return [
      Math.round(lerp(a[0], b[0], k)),
      Math.round(lerp(a[1], b[1], k)),
      Math.round(lerp(a[2], b[2], k))
    ];
  }

  function mixColors(c1, c2, t, alpha) {
    const rgb = mixRgb(c1, c2, t);
    if (typeof alpha === 'number') {
      return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + clamp(alpha, 0, 1).toFixed(3) + ')';
    }
    return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
  }

  function thermalFill(tNorm, pal, alphaScale) {
    const p = pal || {};
    const t = clamp(tNorm, 0, 1);
    const a = typeof alphaScale === 'number' ? alphaScale : 0.85;
    const c0 = parseColorRgb(p.surface || '#1A1A18');
    const c1 = parseColorRgb(p.teal || '#52A391');
    const c2 = parseColorRgb(p.amber || '#D49B38');
    const c3 = parseColorRgb(p.cardinal || '#D14D41');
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

  /* =========================================================================
   * HiDPI Canvas Sizing & Primitive Drawing Helpers
   * ========================================================================= */

  function resizeCanvas(canvas, fallbackMinH, responsiveOpts) {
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
    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2.5);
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

  function clearCanvas(ctx, w, h, bgColor) {
    if (!ctx) return;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    if (bgColor) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  function drawGrid(ctx, box, opts) {
    if (!ctx || !box) return;
    const o = opts || {};
    const pal = o.pal || {};
    const cols = typeof o.cols === 'number' ? o.cols : 4;
    const rows = typeof o.rows === 'number' ? o.rows : 4;
    const gridColor = o.color || pal.grid || 'rgba(236, 232, 224, 0.08)';
    const axisColor = o.axisColor || pal.axis || 'rgba(236, 232, 224, 0.42)';
    const lw = o.lineWidth || 1;

    ctx.save();
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = lw;
    if (o.dash) ctx.setLineDash(o.dash);

    if (Array.isArray(o.xFracs)) {
      for (let i = 0; i < o.xFracs.length; i++) {
        const x = box.x + clamp(o.xFracs[i], 0, 1) * box.w;
        ctx.beginPath();
        ctx.moveTo(x, box.y);
        ctx.lineTo(x, box.y + box.h);
        ctx.stroke();
      }
    } else if (cols > 0) {
      for (let i = 1; i < cols; i++) {
        const x = box.x + (box.w * i) / cols;
        ctx.beginPath();
        ctx.moveTo(x, box.y);
        ctx.lineTo(x, box.y + box.h);
        ctx.stroke();
      }
    }

    if (Array.isArray(o.yFracs)) {
      for (let j = 0; j < o.yFracs.length; j++) {
        const y = box.y + clamp(o.yFracs[j], 0, 1) * box.h;
        ctx.beginPath();
        ctx.moveTo(box.x, y);
        ctx.lineTo(box.x + box.w, y);
        ctx.stroke();
      }
    } else if (rows > 0) {
      for (let j = 1; j < rows; j++) {
        const y = box.y + (box.h * j) / rows;
        ctx.beginPath();
        ctx.moveTo(box.x, y);
        ctx.lineTo(box.x + box.w, y);
        ctx.stroke();
      }
    }

    if (o.showAxes !== false) {
      ctx.setLineDash([]);
      ctx.strokeStyle = axisColor;
      ctx.lineWidth = o.axisWidth || 1.25;
      if (o.boxed) {
        ctx.strokeRect(box.x, box.y, box.w, box.h);
      } else {
        ctx.beginPath();
        ctx.moveTo(box.x, box.y);
        ctx.lineTo(box.x, box.y + box.h);
        ctx.lineTo(box.x + box.w, box.y + box.h);
        ctx.stroke();
      }
    }
    ctx.restore();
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
    const rad = Math.max(0, Math.min(r || 2, Math.abs(w) * 0.5, Math.abs(h) * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawRect(ctx, x, y, w, h, opts) {
    if (!ctx) return;
    const o = opts || {};
    const rad = typeof o.r === 'number' ? o.r : 2;
    ctx.save();
    drawRoundRect(ctx, x, y, w, h, rad);
    if (o.fill) {
      ctx.fillStyle = o.fill;
      ctx.fill();
    }
    if (o.stroke) {
      ctx.strokeStyle = o.stroke;
      ctx.lineWidth = o.lineWidth || 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawDivider(ctx, x1, y1, x2, y2, pal) {
    ctx.save();
    ctx.strokeStyle = (pal && pal.border) || 'rgba(236, 232, 224, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawLabelPill(ctx, text, x, y, pal, opts) {
    const o = opts || {};
    const p = pal || {};
    ctx.save();
    ctx.font = o.font || FONT_SANS_BOLD;
    const labelStr = String(text);
    const metrics = ctx.measureText(labelStr);
    const padX = typeof o.padX === 'number' ? o.padX : 8;
    const boxH = typeof o.boxH === 'number' ? o.boxH : 26;
    const boxW = metrics.width + padX * 2;
    const align = o.align || 'center';
    let rx = x - boxW * 0.5;
    if (align === 'left') rx = x;
    if (align === 'right') rx = x - boxW;
    let ry = y - boxH * 0.5;

    // Resolve edge-clamping bounds: explicit clampTo, or automatic logical canvas bounds
    let clampBox = o.clampTo || null;
    if (!clampBox && o.clamp !== false && ctx.canvas) {
      const tr = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
      const dpr = (tr && tr.a > 0) ? tr.a : 1;
      const untranslated = !tr || (Math.abs(tr.e) < 0.5 && Math.abs(tr.f) < 0.5);
      if (untranslated && ctx.canvas.width > 0 && ctx.canvas.height > 0) {
        clampBox = {
          x: 0,
          y: 0,
          w: ctx.canvas.width / dpr,
          h: ctx.canvas.height / dpr
        };
      }
    }

    if (clampBox) {
      const pad = typeof o.clampPad === 'number' ? o.clampPad : 4;
      const minX = clampBox.x + pad;
      const maxX = Math.max(minX, clampBox.x + clampBox.w - boxW - pad);
      const minY = clampBox.y + pad;
      const maxY = Math.max(minY, clampBox.y + clampBox.h - boxH - pad);
      rx = clamp(rx, minX, maxX);
      ry = clamp(ry, minY, maxY);
    }

    drawRoundRect(ctx, rx, ry, boxW, boxH, typeof o.r === 'number' ? o.r : 2);
    ctx.fillStyle = o.bg || p.surface || '#1A1A18';
    ctx.fill();
    ctx.strokeStyle = o.border || p.border || 'rgba(236, 232, 224, 0.16)';
    ctx.lineWidth = o.lineWidth || 1;
    ctx.stroke();

    ctx.fillStyle = o.color || p.text || '#ECE8DF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelStr, rx + boxW * 0.5, ry + boxH * 0.5 + 0.5);
    ctx.restore();

    return { x: rx, y: ry, w: boxW, h: boxH };
  }

  function drawPlotFrame(ctx, box, pal, title, xLabel, yLabel, opts) {
    const o = opts || {};
    const p = pal || {};
    ctx.save();
    if (o.drawBorder) {
      ctx.strokeStyle = o.borderColor || p.border || 'rgba(236, 232, 224, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x, box.y, box.w, box.h);
    }
    if (title) {
      ctx.font = o.titleFont || FONT_SANS_BOLD;
      ctx.fillStyle = o.titleColor || p.text || '#ECE8DF';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(title, box.x + 8, box.y + 6);
    }
    if (xLabel) {
      ctx.font = o.axisFont || FONT_SANS;
      ctx.fillStyle = o.axisColor || p.textMuted || '#9E988C';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(xLabel, box.x + box.w - 8, box.y + box.h - 4);
    }
    if (yLabel) {
      ctx.font = o.axisFont || FONT_SANS;
      ctx.fillStyle = o.axisColor || p.textMuted || '#9E988C';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(yLabel, box.x + 8, box.y + (title ? 26 : 6));
    }
    ctx.restore();
  }

  /* =========================================================================
   * Math Formatting & Lab DOM Builders (Exact .lab-* Class Contract)
   * ========================================================================= */

  function formatMathHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/_([A-Za-z0-9\u03b1-\u03c9\u0391-\u03a9]+)/g, '<sub>$1</sub>')
      .replace(/\^([A-Za-z0-9+\-]+)/g, '<sup>$1</sup>');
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
        onChange(item.id);
      });
      group.appendChild(btn);
      buttons[item.id] = btn;
    });

    parent.appendChild(group);
    return { group: group, buttons: buttons, setActive: setActive };
  }

  return {
    FONT_SANS: FONT_SANS,
    FONT_SANS_BOLD: FONT_SANS_BOLD,
    FONT_TITLE: FONT_TITLE,
    FONT_MONO: FONT_MONO,
    FONT_MONO_BOLD: FONT_MONO_BOLD,
    clamp: clamp,
    lerp: lerp,
    fmt: fmt,
    fmtSci: fmtSci,
    parseColorRgb: parseColorRgb,
    withAlpha: withAlpha,
    mixRgb: mixRgb,
    mixColors: mixColors,
    thermalFill: thermalFill,
    resizeCanvas: resizeCanvas,
    fitCanvas: resizeCanvas,
    clearCanvas: clearCanvas,
    drawGrid: drawGrid,
    drawArrow: drawArrow,
    drawDashed: drawDashed,
    drawRoundRect: drawRoundRect,
    drawRect: drawRect,
    drawDivider: drawDivider,
    drawLabelPill: drawLabelPill,
    drawPlotFrame: drawPlotFrame,
    formatMathHtml: formatMathHtml,
    createLabDom: createLabDom,
    createPillGroup: createPillGroup,
    registerLab: registerLab
  };
});
