(function () {
  'use strict';

  const DECK = (window.SLIDE_DECK = window.SLIDE_DECK || {});
  if (typeof DECK.registerLab !== 'function') {
    DECK.labs = DECK.labs || {};
    DECK.registerLab = function (id, fn) {
      DECK.labs[id] = fn;
    };
  }

  /* ==========================================================================
   * Shared HiDPI Canvas, Palette, Typography (>= 15px floor), and DOM Helpers
   * ========================================================================== */

  const FONT_SANS = '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_MONO = '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';

  const DEFAULT_DARK = {
    theme: 'dark',
    bg: '#141413',
    surface: '#1A1A18',
    surface2: '#232320',
    grid: 'rgba(236, 232, 224, 0.07)',
    axis: 'rgba(236, 232, 224, 0.45)',
    text: '#ECE8DF',
    textMuted: '#9E988C',
    cardinal: '#D14D41',
    cardinalSoft: 'rgba(209, 77, 65, 0.18)',
    teal: '#52A391',
    tealSoft: 'rgba(82, 163, 145, 0.18)',
    amber: '#D49B38',
    amberSoft: 'rgba(212, 155, 56, 0.18)',
    blue: '#6B96C2',
    blueSoft: 'rgba(107, 150, 194, 0.18)',
    border: 'rgba(236, 232, 224, 0.18)',
    white: '#F5F2EB'
  };

  const DEFAULT_LIGHT = {
    theme: 'light',
    bg: '#F6F4EE',
    surface: '#FFFFFF',
    surface2: '#ECE8DF',
    grid: 'rgba(26, 25, 23, 0.07)',
    axis: 'rgba(26, 25, 23, 0.45)',
    text: '#1A1917',
    textMuted: '#5C5850',
    cardinal: '#8C1515',
    cardinalSoft: 'rgba(140, 21, 21, 0.12)',
    teal: '#175E54',
    tealSoft: 'rgba(23, 94, 84, 0.12)',
    amber: '#9A5A12',
    amberSoft: 'rgba(154, 90, 18, 0.12)',
    blue: '#23538A',
    blueSoft: 'rgba(35, 83, 138, 0.12)',
    border: 'rgba(26, 25, 23, 0.18)',
    white: '#FFFFFF'
  };

  function getPal(api) {
    const raw = (api && typeof api.getPalette === 'function') ? (api.getPalette() || {}) : {};
    const base = raw.theme === 'light' ? DEFAULT_LIGHT : DEFAULT_DARK;
    return Object.assign({}, base, raw);
  }

  function pauseAuto(api) {
    if (api && typeof api.pauseAutoplay === 'function') {
      api.pauseAutoplay();
    }
  }

  function isSlideActive(api) {
    if (api && typeof api.isActive === 'function') {
      return Boolean(api.isActive());
    }
    return true;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function setFont(ctx, px, mono, weight) {
    const size = Math.max(15, Math.round(px || 15));
    const w = weight || 500;
    ctx.font = w + ' ' + size + 'px ' + (mono ? FONT_MONO : FONT_SANS);
  }

  function drawFittedText(ctx, text, x, y, maxW) {
    if (DECK.labUtils && typeof DECK.labUtils.drawFittedText === 'function') {
      return DECK.labUtils.drawFittedText(ctx, text, x, y, maxW);
    }
    const str = String(text == null ? '' : text);
    if (!ctx || !str) return '';
    if (!maxW || maxW <= 0 || ctx.measureText(str).width <= maxW) {
      ctx.fillText(str, x, y);
      return str;
    }
    const ell = '…';
    const ellW = ctx.measureText(ell).width;
    if (maxW <= ellW) return '';
    let lo = 0;
    let hi = str.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(str.slice(0, mid) + ell).width <= maxW) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    const out = lo > 0 ? str.slice(0, lo).replace(/\s+$/, '') + ell : ell;
    ctx.fillText(out, x, y);
    return out;
  }

  function withAlpha(color, alpha) {
    const a = clamp(alpha, 0, 1);
    if (!color || typeof color !== 'string') return 'rgba(128,128,128,' + a.toFixed(3) + ')';
    if (color.charAt(0) === '#') {
      let hex = color.slice(1);
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      const n = parseInt(hex, 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return 'rgba(' + r + ',' + g + ',' + b + ',' + a.toFixed(3) + ')';
    }
    const m = color.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/);
    if (m) {
      return 'rgba(' + m[1] + ',' + m[2] + ',' + m[3] + ',' + a.toFixed(3) + ')';
    }
    return color;
  }

  function fitCanvas(canvas) {
    const parent = canvas.parentElement;
    const rect = canvas.getBoundingClientRect();
    let w = Math.floor(rect.width);
    let h = Math.floor(rect.height);
    if ((w < 10 || h < 10) && parent) {
      const pr = parent.getBoundingClientRect();
      w = Math.floor(pr.width);
      h = Math.floor(pr.height);
    }
    if (w < 10 || h < 10) {
      return { ctx: null, w: 0, h: 0, dpr: 1, ready: false };
    }
    const isPhone = typeof window !== 'undefined' && window.innerWidth <= 640;
    if (isPhone || h > (canvas.clientHeight || 0) + 2) {
      canvas.style.height = h + 'px';
      canvas.dataset.syncedH = '1';
      if (parent && parent.classList && parent.classList.contains('lab-stage')) {
        parent.style.minHeight = h + 'px';
      }
      const cRect = canvas.getBoundingClientRect();
      if (cRect.width >= 10 && cRect.height >= 10) {
        w = Math.floor(cRect.width);
        h = Math.floor(cRect.height);
      }
    } else if (canvas.dataset.syncedH === '1') {
      canvas.style.height = '';
      delete canvas.dataset.syncedH;
    }
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return { ctx: null, w: 0, h: 0, dpr: dpr, ready: false };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h, dpr: dpr, ready: true };
  }

  function fillStageBg(ctx, w, h, pal) {
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);
  }

  function drawPlotFrame(ctx, r, pal, fillSurface) {
    if (fillSurface !== false) {
      ctx.fillStyle = pal.surface;
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) return;
    const hl = Math.min(headLen || 9, len * 0.48);
    const ang = Math.atan2(dy, dx);
    const ux = dx / len;
    const uy = dy / len;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 1.8;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - ux * hl * 0.72, y2 - uy * hl * 0.72);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.38), y2 - hl * Math.sin(ang - 0.38));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.38), y2 - hl * Math.sin(ang + 0.38));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDislocSymbol(ctx, x, y, sign, color, sz, dashed) {
    const s = sz || 7;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'square';
    if (dashed) ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.lineTo(x + s, y);
    if (sign >= 0) {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - s * 1.15);
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + s * 1.15);
    }
    ctx.stroke();
    ctx.restore();
  }

  function getPointerPos(canvas, ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top
    };
  }

  function createBag() {
    const list = [];
    const loops = [];
    const observers = [];
    return {
      on: function (el, type, fn, opts) {
        if (!el) return;
        el.addEventListener(type, fn, opts);
        list.push({ el: el, type: type, fn: fn, opts: opts });
      },
      loop: function (api, fn) {
        if (api && typeof api.registerAnimationLoop === 'function') {
          const unreg = api.registerAnimationLoop(fn);
          if (typeof unreg === 'function') loops.push(unreg);
        }
      },
      observe: function (el, fn) {
        if (typeof ResizeObserver === 'function' && el) {
          let rafId = 0;
          const ro = new ResizeObserver(function () {
            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(function () {
              rafId = 0;
              fn();
            });
          });
          ro.observe(el);
          observers.push({
            disconnect: function () {
              if (rafId) cancelAnimationFrame(rafId);
              ro.disconnect();
            }
          });
        }
      },
      clear: function () {
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          item.el.removeEventListener(item.type, item.fn, item.opts);
        }
        list.length = 0;
        for (let j = 0; j < loops.length; j++) {
          loops[j]();
        }
        loops.length = 0;
        for (let k = 0; k < observers.length; k++) {
          observers[k].disconnect();
        }
        observers.length = 0;
      }
    };
  }

  function formatMathHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/_{([^}]+)}/g, '<sub>$1</sub>')
      .replace(/\^{([^}]+)}/g, '<sup>$1</sup>')
      .replace(/_([A-Za-z0-9α-ωΑ-Ω∞]+)/g, '<sub>$1</sub>')
      .replace(/\^([A-Za-z0-9+\-−∞]+)/g, '<sup>$1</sup>');
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) {
      if (cls && (cls.indexOf('lab-pill') !== -1 || cls.indexOf('lab-badge-status') !== -1)) {
        node.innerHTML = formatMathHtml(text);
      } else {
        node.textContent = text;
      }
    }
    return node;
  }

  function setMathText(node, text) {
    if (node) node.innerHTML = formatMathHtml(text);
  }

  function createReadoutChip(keyText, valText, mathVal) {
    const chip = el('div', 'lab-readout-chip');
    const k = el('span', 'lab-readout-key');
    k.innerHTML = formatMathHtml(keyText);
    const v = el('span', 'lab-readout-val');
    if (mathVal) v.innerHTML = formatMathHtml(valText);
    else v.textContent = valText;
    chip.appendChild(k);
    chip.appendChild(v);
    return { chip: chip, keyEl: k, valEl: v };
  }

  function createSliderControl(labelText, opts, onInput) {
    const wrap = el('div', 'lab-control');
    const head = el('div', 'lab-control-head');
    const lbl = el('span');
    lbl.innerHTML = formatMathHtml(labelText);
    const val = el('span', 'lab-readout-val');
    const initStr = opts.format ? opts.format(opts.value) : String(opts.value);
    if (opts.mathVal) val.innerHTML = formatMathHtml(initStr);
    else val.textContent = initStr;
    head.appendChild(lbl);
    head.appendChild(val);

    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'lab-slider';
    input.min = String(opts.min);
    input.max = String(opts.max);
    input.step = String(opts.step);
    input.value = String(opts.value);
    input.setAttribute('aria-label', labelText);

    wrap.appendChild(head);
    wrap.appendChild(input);

    const handler = function () {
      const num = parseFloat(input.value);
      const outStr = opts.format ? opts.format(num) : String(num);
      if (opts.mathVal) val.innerHTML = formatMathHtml(outStr);
      else val.textContent = outStr;
      if (onInput) onInput(num);
    };

    return {
      wrap: wrap,
      input: input,
      valEl: val,
      handler: handler,
      setValue: function (num) {
        input.value = String(num);
        const outStr = opts.format ? opts.format(num) : String(num);
        if (opts.mathVal) val.innerHTML = formatMathHtml(outStr);
        else val.textContent = outStr;
      }
    };
  }

  function setStatusBadge(badgeEl, text, level) {
    badgeEl.innerHTML = formatMathHtml(text);
    badgeEl.classList.remove('is-safe', 'is-warn', 'is-danger', 'is-info');
    if (level === 'safe') badgeEl.classList.add('is-safe');
    else if (level === 'warn') badgeEl.classList.add('is-warn');
    else if (level === 'danger') badgeEl.classList.add('is-danger');
    else if (level === 'info') badgeEl.classList.add('is-info');
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function divergingRgb(val, isLight) {
    const t = clamp(val, -1, 1);
    if (isLight) {
      // Paper RdBu_r: blue (#23538A) -> paper white (#F8F6F1) -> cardinal (#9E1F1F)
      if (t >= 0) {
        return [
          Math.round(lerp(248, 158, t)),
          Math.round(lerp(246, 31, t)),
          Math.round(lerp(241, 31, t))
        ];
      }
      const u = -t;
      return [
        Math.round(lerp(248, 35, u)),
        Math.round(lerp(246, 83, u)),
        Math.round(lerp(241, 138, u))
      ];
    }
    // Dark studio RdBu_r: steel blue (#4E8AC8) -> neutral slate (#1B1B19) -> warm cardinal (#DF5848)
    if (t >= 0) {
      const s = Math.pow(t, 0.85);
      return [
        Math.round(lerp(27, 223, s)),
        Math.round(lerp(27, 88, s)),
        Math.round(lerp(25, 72, s))
      ];
    }
    const u = Math.pow(-t, 0.85);
    return [
      Math.round(lerp(27, 78, u)),
      Math.round(lerp(27, 138, u)),
      Math.round(lerp(25, 200, u))
    ];
  }

  function sequentialRgb(val, isLight) {
    const t = clamp(val, 0, 1);
    if (isLight) {
      // Paper -> teal -> deep amber/cardinal
      if (t < 0.55) {
        const u = t / 0.55;
        return [
          Math.round(lerp(248, 28, u)),
          Math.round(lerp(246, 110, u)),
          Math.round(lerp(241, 98, u))
        ];
      }
      const u = (t - 0.55) / 0.45;
      return [
        Math.round(lerp(28, 148, u)),
        Math.round(lerp(110, 32, u)),
        Math.round(lerp(98, 28, u))
      ];
    }
    // Dark studio -> teal -> amber -> warm off-white
    if (t < 0.5) {
      const u = t / 0.5;
      return [
        Math.round(lerp(24, 58, u)),
        Math.round(lerp(24, 152, u)),
        Math.round(lerp(22, 134, u))
      ];
    }
    const u = (t - 0.5) / 0.5;
    return [
      Math.round(lerp(58, 232, u)),
      Math.round(lerp(152, 174, u)),
      Math.round(lerp(134, 72, u))
    ];
  }

  function formatSci(val) {
    if (!isFinite(val) || val === 0) return '0.00';
    const abs = Math.abs(val);
    if (abs >= 0.01 && abs < 1000) return val.toFixed(abs < 1 ? 3 : 1);
    const exp = Math.floor(Math.log10(abs));
    const mant = val / Math.pow(10, exp);
    return mant.toFixed(2) + '×10^' + exp;
  }

  const SUP_CHARS = {
    '-': '⁻', '+': '⁺', '0': '⁰', '1': '¹', '2': '²',
    '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹'
  };

  function pow10Label(exp) {
    const s = String(exp);
    let out = '10';
    for (let k = 0; k < s.length; k++) {
      out += SUP_CHARS[s[k]] || s[k];
    }
    return out;
  }

  function drawLabelBox(ctx, text, x, y, pal, opts) {
    const o = opts || {};
    const px = Math.max(15, o.px || 15);
    const padX = o.padX !== undefined ? o.padX : 7;
    const padY = o.padY !== undefined ? o.padY : 4;
    const align = o.align || 'left';
    ctx.save();
    setFont(ctx, px, Boolean(o.mono), o.weight || 500);
    const tw = ctx.measureText(text).width;
    const bh = px + padY * 2;
    let bx = x;
    if (align === 'center') bx = x - (tw + padX * 2) * 0.5;
    else if (align === 'right') bx = x - (tw + padX * 2);
    const by = y - bh * 0.5;

    ctx.fillStyle = o.bg || withAlpha(pal.surface, 0.92);
    ctx.fillRect(bx, by, tw + padX * 2, bh);
    if (o.border !== false) {
      ctx.strokeStyle = o.border || pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, tw + padX * 2 - 1, bh - 1);
    }
    ctx.fillStyle = o.color || pal.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + padX, y + 0.5);
    ctx.restore();
  }

  /* ==========================================================================
   * LAB 1: ddd-mesh-lab (Nodal Discretization, Kirchhoff Conservation & Remeshing)
   * ========================================================================== */

  DECK.registerLab('ddd-mesh-lab', function (mountEl, api, opts) {
    const o = opts || (api && api.opts) || {};
    const bag = createBag();

    // Copper constants
    const bMag = 0.256e-9; // m (0.256 nm)
    const T_eff_MPa_um = 148; // effective line tension T/b in MPa*um for 2 um scale

    const initMode = (o.initialMode === 'triple' || o.initialMode === 'loop') ? o.initialMode : 'loop';
    const lockMode = Boolean(o.lockMode);
    const initLmax = (typeof o.initialLmax === 'number' && isFinite(o.initialLmax)) ? clamp(o.initialLmax, 0.12, 0.55) : 0.26;
    const initTau = (typeof o.initialTau === 'number' && isFinite(o.initialTau)) ? clamp(o.initialTau, 10, 120) : 55;
    const initForces = o.showForces !== undefined ? Boolean(o.showForces) : true;

    const state = {
      mode: initMode, // 'loop' | 'triple'
      lMax: initLmax, // um
      tau: initTau,   // MPa
      showForces: initForces,
      nodes: [],
      segs: [],
      selectedNodeId: -1,
      nextNodeId: 1,
      flashRings: [] // { x, y, t, kind }
    };

    // DOM shell
    const shell = el('div', 'lab-shell');
    const toolbar = el('div', 'lab-toolbar');
    const pillGroup = el('div', 'lab-pill-group');
    const btnLoop = el('button', 'lab-pill' + (state.mode === 'loop' ? ' is-active' : ''), 'Curved Loop');
    const btnTriple = el('button', 'lab-pill' + (state.mode === 'triple' ? ' is-active' : ''), 'Triple Node');
    const btnForces = el('button', 'lab-pill' + (state.showForces ? ' is-active' : ''), 'Force Vectors F_i');
    btnLoop.type = 'button';
    btnTriple.type = 'button';
    btnForces.type = 'button';
    if (!lockMode) {
      pillGroup.appendChild(btnLoop);
      pillGroup.appendChild(btnTriple);
    }
    pillGroup.appendChild(btnForces);

    const badge = el('span', 'lab-badge-status', 'Kirchhoff |Σb_e| = 0.000');
    toolbar.appendChild(pillGroup);
    toolbar.appendChild(badge);

    const stage = el('div', 'lab-stage');
    const canvas = el('canvas', 'lab-canvas');
    canvas.style.cursor = 'pointer';
    stage.appendChild(canvas);

    const readouts = el('div', 'lab-readout-row');
    const rNodes = createReadoutChip('Nodes N_{nodes}', '0');
    const rSegs = createReadoutChip('Segments N_{seg}', '0');
    const rDeg = createReadoutChip('Selected Node', 'Click node');
    const rSumB = createReadoutChip('|Σb_e| / b', '0.000');
    const rForce = createReadoutChip('|F_i^{PK}|', '0.00 nN');
    readouts.appendChild(rNodes.chip);
    readouts.appendChild(rSegs.chip);
    readouts.appendChild(rDeg.chip);
    readouts.appendChild(rSumB.chip);
    readouts.appendChild(rForce.chip);

    const controls = el('div', 'lab-controls-grid');
    const slLmax = createSliderControl('Max segment l_{max}', {
      min: 0.12, max: 0.55, step: 0.01, value: state.lMax,
      format: function (v) { return v.toFixed(2) + ' μm'; }
    }, function (v) {
      pauseAuto(api);
      state.lMax = v;
      remeshNetwork(true);
      updateReadouts();
      draw();
    });

    const slTau = createSliderControl('Applied shear τ', {
      min: 10, max: 120, step: 1, value: state.tau,
      format: function (v) { return Math.round(v) + ' MPa'; }
    }, function (v) {
      pauseAuto(api);
      state.tau = v;
    });

    controls.appendChild(slLmax.wrap);
    controls.appendChild(slTau.wrap);

    shell.appendChild(toolbar);
    shell.appendChild(stage);
    shell.appendChild(readouts);
    shell.appendChild(controls);
    mountEl.innerHTML = '';
    mountEl.appendChild(shell);

    function addNode(x, y, pinned, isJunction) {
      const n = {
        id: state.nextNodeId++,
        x: x,
        y: y,
        pinned: Boolean(pinned),
        isJunction: Boolean(isJunction),
        fxTot: 0,
        fyTot: 0,
        fxPK: 0,
        fyPK: 0
      };
      state.nodes.push(n);
      return n;
    }

    function getNode(id) {
      for (let i = 0; i < state.nodes.length; i++) {
        if (state.nodes[i].id === id) return state.nodes[i];
      }
      return null;
    }

    function buildInitialNetwork() {
      state.nodes = [];
      state.segs = [];
      state.nextNodeId = 1;
      state.flashRings = [];

      if (state.mode === 'loop') {
        // Frank-Read segment pinned at (-0.95, -0.15) and (+0.95, -0.15)
        const nPts = 6;
        const ids = [];
        for (let i = 0; i <= nPts; i++) {
          const u = i / nPts;
          const x = lerp(-0.95, 0.95, u);
          const y = -0.18 + 0.28 * Math.sin(Math.PI * u);
          const n = addNode(x, y, i === 0 || i === nPts, false);
          ids.push(n.id);
        }
        for (let i = 0; i < nPts; i++) {
          state.segs.push({ n0: ids[i], n1: ids[i + 1], bx: 1, by: 0, arm: 0 });
        }
        state.selectedNodeId = ids[Math.floor(nPts / 2)];
      } else {
        // Y-shaped triple junction: b1 + b2 + b3 = 0
        // Outward from center O:
        // Arm 0 (top): b0 = (1, 0)
        // Arm 1 (bottom-left): b1 = (-0.5, +sqrt(3)/2)
        // Arm 2 (bottom-right): b2 = (-0.5, -sqrt(3)/2)
        const center = addNode(0, 0, false, true);
        const s3 = Math.sqrt(3) * 0.5;
        const arms = [
          { ang: Math.PI * 0.5, bx: 1.0, by: 0.0, arm: 0 },
          { ang: Math.PI * (7 / 6), bx: -0.5, by: s3, arm: 1 },
          { ang: Math.PI * (11 / 6), bx: -0.5, by: -s3, arm: 2 }
        ];
        const R = 1.05;
        for (let a = 0; a < arms.length; a++) {
          const ar = arms[a];
          const ex = R * Math.cos(ar.ang);
          const ey = R * Math.sin(ar.ang);
          let prevId = center.id;
          const sub = 3;
          for (let k = 1; k <= sub; k++) {
            const frac = k / sub;
            const n = addNode(ex * frac, ey * frac, k === sub, false);
            state.segs.push({ n0: prevId, n1: n.id, bx: ar.bx, by: ar.by, arm: ar.arm });
            prevId = n.id;
          }
        }
        state.selectedNodeId = center.id;
      }

      // Pre-relax and remesh cleanly
      for (let it = 0; it < 60; it++) {
        computeForces();
        stepRelax(0.015);
      }
      remeshNetwork(false);
      for (let it = 0; it < 40; it++) {
        computeForces();
        stepRelax(0.015);
      }
      computeForces();
      updateReadouts();
    }

    function computeForces() {
      for (let i = 0; i < state.nodes.length; i++) {
        const n = state.nodes[i];
        n.fxTot = 0;
        n.fyTot = 0;
        n.fxPK = 0;
        n.fyPK = 0;
      }

      for (let s = 0; s < state.segs.length; s++) {
        const seg = state.segs[s];
        const a = getNode(seg.n0);
        const b = getNode(seg.n1);
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.max(1e-4, Math.hypot(dx, dy));
        const tx = dx / len;
        const ty = dy / len;
        // Normal pointing left of tangent
        const nx = -ty;
        const ny = tx;

        // Resolved shear drive projected on Burgers vector:
        // Loop mode: b=(1,0), drive = tau; Triple mode: each arm sees resolved projection
        let drive = state.tau;
        if (state.mode === 'triple') {
          const proj = seg.bx * 0.85 + seg.by * 0.52;
          drive = state.tau * (proj >= 0 ? Math.max(0.35, proj) : Math.min(-0.35, proj));
        }

        // Nodal variational PK force: int N_i(s) f_PK ds = 0.5 * len * drive * b * n_hat
        // Stored in MPa*um units for relaxation, converted to pN (x bMag * 1e12) for readout
        const fPK_MPa_um = 0.5 * len * drive;
        const pkx = fPK_MPa_um * nx;
        const pky = fPK_MPa_um * ny;

        a.fxPK += pkx;
        a.fyPK += pky;
        b.fxPK += pkx;
        b.fyPK += pky;

        // Line tension force pulls endpoints together along tangent
        const ltx = T_eff_MPa_um * tx;
        const lty = T_eff_MPa_um * ty;

        a.fxTot += pkx + ltx;
        a.fyTot += pky + lty;
        b.fxTot += pkx - ltx;
        b.fyTot += pky - lty;
      }
    }

    function stepRelax(alpha) {
      for (let i = 0; i < state.nodes.length; i++) {
        const n = state.nodes[i];
        if (n.pinned) continue;
        const mob = n.isJunction ? 0.0014 : 0.0022;
        const dx = clamp(n.fxTot * mob * alpha * 60, -0.025, 0.025);
        const dy = clamp(n.fyTot * mob * alpha * 60, -0.025, 0.025);
        n.x = clamp(n.x + dx, -1.25, 1.25);
        n.y = clamp(n.y + dy, -1.05, 1.05);
      }
    }

    function getIncidentSegs(nodeId) {
      const inc = [];
      for (let i = 0; i < state.segs.length; i++) {
        const seg = state.segs[i];
        if (seg.n0 === nodeId || seg.n1 === nodeId) {
          inc.push({ seg: seg, idx: i, out: seg.n0 === nodeId });
        }
      }
      return inc;
    }

    function remeshNetwork(emitFlash) {
      let changed = false;
      const lMax = state.lMax;
      const lMin = 0.35 * lMax;

      // 1. Split segments with l_e > l_max
      let guard = 0;
      while (guard < 40) {
        guard++;
        let splitIdx = -1;
        let maxL = lMax;
        for (let i = 0; i < state.segs.length; i++) {
          const seg = state.segs[i];
          const a = getNode(seg.n0);
          const b = getNode(seg.n1);
          if (!a || !b) continue;
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          if (len > maxL) {
            maxL = len;
            splitIdx = i;
          }
        }
        if (splitIdx < 0 || state.nodes.length >= 64) break;
        const seg = state.segs[splitIdx];
        const a = getNode(seg.n0);
        const b = getNode(seg.n1);
        const mx = 0.5 * (a.x + b.x);
        const my = 0.5 * (a.y + b.y);
        const mid = addNode(mx, my, false, false);
        const seg1 = { n0: seg.n0, n1: mid.id, bx: seg.bx, by: seg.by, arm: seg.arm };
        const seg2 = { n0: mid.id, n1: seg.n1, bx: seg.bx, by: seg.by, arm: seg.arm };
        state.segs.splice(splitIdx, 1, seg1, seg2);
        if (emitFlash) {
          state.flashRings.push({ x: mx, y: my, t: 0, kind: 'split' });
        }
        changed = true;
      }

      // 2. Coarsen interior degree-2 nodes where an adjacent segment < 0.35 * l_max
      guard = 0;
      while (guard < 30) {
        guard++;
        let mergeNodeIdx = -1;
        let mergeInfo = null;
        for (let i = 0; i < state.nodes.length; i++) {
          const n = state.nodes[i];
          if (n.pinned || n.isJunction) continue;
          const inc = getIncidentSegs(n.id);
          if (inc.length !== 2) continue;
          const sA = inc[0].seg;
          const sB = inc[1].seg;
          if (sA.arm !== sB.arm) continue;
          const otherA = getNode(sA.n0 === n.id ? sA.n1 : sA.n0);
          const otherB = getNode(sB.n0 === n.id ? sB.n1 : sB.n0);
          if (!otherA || !otherB) continue;
          const lA = Math.hypot(n.x - otherA.x, n.y - otherA.y);
          const lB = Math.hypot(n.x - otherB.x, n.y - otherB.y);
          const lCombined = Math.hypot(otherB.x - otherA.x, otherB.y - otherA.y);
          if ((lA < lMin || lB < lMin) && lCombined < 0.90 * lMax) {
            mergeNodeIdx = i;
            mergeInfo = { n: n, inc: inc };
            break;
          }
        }
        if (mergeNodeIdx < 0) break;

        const n = mergeInfo.n;
        const inc = mergeInfo.inc;
        // Preserve Burgers orientation from incoming segment to outgoing segment
        let sIn = null;
        let sOut = null;
        if (inc[0].seg.n1 === n.id && inc[1].seg.n0 === n.id) {
          sIn = inc[0].seg;
          sOut = inc[1].seg;
        } else if (inc[1].seg.n1 === n.id && inc[0].seg.n0 === n.id) {
          sIn = inc[1].seg;
          sOut = inc[0].seg;
        } else {
          break;
        }
        const merged = { n0: sIn.n0, n1: sOut.n1, bx: sIn.bx, by: sIn.by, arm: sIn.arm };
        const hiIdx = Math.max(inc[0].idx, inc[1].idx);
        const loIdx = Math.min(inc[0].idx, inc[1].idx);
        state.segs.splice(hiIdx, 1);
        state.segs.splice(loIdx, 1, merged);
        if (emitFlash) {
          state.flashRings.push({ x: n.x, y: n.y, t: 0, kind: 'coarsen' });
        }
        if (state.selectedNodeId === n.id) {
          state.selectedNodeId = merged.n0;
        }
        state.nodes.splice(mergeNodeIdx, 1);
        changed = true;
      }

      return changed;
    }

    function inspectNode(nodeId) {
      const n = getNode(nodeId);
      if (!n) return null;
      const inc = getIncidentSegs(n.id);
      let sbx = 0;
      let sby = 0;
      for (let i = 0; i < inc.length; i++) {
        // Convention: outward Burgers sum (positive if n0 === nodeId, negative if n1 === nodeId)
        const sgn = inc[i].out ? 1 : -1;
        sbx += sgn * inc[i].seg.bx;
        sby += sgn * inc[i].seg.by;
      }
      const sumMag = Math.hypot(sbx, sby);
      // Convert MPa*um to pN: 1 MPa * 1 um * 0.256 nm = 0.256e-9 N = 256 pN?
      // Wait: 1 MPa = 1e6 N/m^2; 1 um = 1e-6 m; b = 0.256e-9 m -> (1e6)(1e-6)(0.256e-9) = 0.256 nN = 256 pN!
      // Wait: check 60 MPa * 0.256e-9 m * 0.25e-6 m = 3.84e-9 N = 3.84 nN! Yes! 1 MPa*um*b = 0.256 nN.
      const fPK_nN = Math.hypot(n.fxPK, n.fyPK) * (bMag * 1e9); // in nN
      return {
        node: n,
        deg: inc.length,
        sumMag: sumMag,
        fPK_nN: fPK_nN
      };
    }

    function updateReadouts() {
      rNodes.valEl.textContent = String(state.nodes.length);
      rSegs.valEl.textContent = String(state.segs.length);
      const info = inspectNode(state.selectedNodeId);
      if (info) {
        const tag = info.node.pinned ? 'Pin' : (info.node.isJunction ? 'Triple' : 'Node');
        rDeg.valEl.textContent = tag + ' #' + info.node.id + ' (deg ' + info.deg + ')';
        if (info.node.pinned) {
          rSumB.valEl.textContent = 'Boundary pin';
          setStatusBadge(badge, 'Boundary Pin · Fixed Endpoint', 'info');
        } else {
          rSumB.valEl.textContent = info.sumMag.toFixed(3);
          setStatusBadge(badge, 'Kirchhoff |Σb_e| = ' + info.sumMag.toFixed(3) + ' (Conserved)', 'safe');
        }
        rForce.valEl.textContent = info.fPK_nN.toFixed(2) + ' nN';
      } else {
        rDeg.valEl.textContent = 'Click node';
        rSumB.valEl.textContent = '0.000';
        rForce.valEl.textContent = '0.00 nN';
      }
    }

    function getWorldTransform(w, h) {
      const padL = 22;
      const padR = 22;
      const padT = 38;
      const padB = 34;
      const pw = Math.max(80, w - padL - padR);
      const ph = Math.max(80, h - padT - padB);
      // World spans x in [-1.35, 1.35], y in [-1.05, 1.05]
      const scale = Math.min(pw / 2.75, ph / 2.15);
      const cx = padL + pw * 0.5;
      const cy = padT + ph * (state.mode === 'loop' ? 0.56 : 0.50);
      return {
        scale: scale,
        cx: cx,
        cy: cy,
        toScreen: function (wx, wy) {
          return { x: cx + wx * scale, y: cy - wy * scale };
        },
        plotRect: { x: padL, y: padT, w: pw, h: ph }
      };
    }

    function draw() {
      const fit = fitCanvas(canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      fillStageBg(ctx, w, h, pal);
      const tr = getWorldTransform(w, h);
      const pr = tr.plotRect;
      drawPlotFrame(ctx, pr, pal, true);

      // Subtle coordinate grid every 0.25 um
      ctx.save();
      ctx.beginPath();
      ctx.rect(pr.x + 1, pr.y + 1, pr.w - 2, pr.h - 2);
      ctx.clip();

      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let gx = -1.25; gx <= 1.251; gx += 0.25) {
        const sx = tr.toScreen(gx, 0).x;
        ctx.beginPath();
        ctx.moveTo(sx, pr.y);
        ctx.lineTo(sx, pr.y + pr.h);
        ctx.stroke();
      }
      for (let gy = -1.0; gy <= 1.01; gy += 0.25) {
        const sy = tr.toScreen(0, gy).y;
        ctx.beginPath();
        ctx.moveTo(pr.x, sy);
        ctx.lineTo(pr.x + pr.w, sy);
        ctx.stroke();
      }

      // Draw reference unbowed chord(s)
      ctx.save();
      ctx.strokeStyle = withAlpha(pal.textMuted, 0.32);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      if (state.mode === 'loop') {
        const pL = tr.toScreen(-0.95, -0.18);
        const pR = tr.toScreen(0.95, -0.18);
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
      } else {
        const pO = tr.toScreen(0, 0);
        const angs = [Math.PI * 0.5, Math.PI * (7 / 6), Math.PI * (11 / 6)];
        for (let k = 0; k < 3; k++) {
          const pE = tr.toScreen(1.05 * Math.cos(angs[k]), 1.05 * Math.sin(angs[k]));
          ctx.beginPath();
          ctx.moveTo(pO.x, pO.y);
          ctx.lineTo(pE.x, pE.y);
          ctx.stroke();
        }
      }
      ctx.restore();

      const armColors = [pal.cardinal, pal.teal, pal.blue];

      // Draw dislocation segments
      for (let s = 0; s < state.segs.length; s++) {
        const seg = state.segs[s];
        const a = getNode(seg.n0);
        const b = getNode(seg.n1);
        if (!a || !b) continue;
        const pa = tr.toScreen(a.x, a.y);
        const pb = tr.toScreen(b.x, b.y);
        const isInc = (seg.n0 === state.selectedNodeId || seg.n1 === state.selectedNodeId);
        const col = armColors[seg.arm % 3];

        ctx.strokeStyle = col;
        ctx.lineWidth = isInc ? 4.0 : 2.6;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();

        // Midpoint tangent direction chevron
        const mx = 0.5 * (pa.x + pb.x);
        const my = 0.5 * (pa.y + pb.y);
        const segPx = Math.hypot(pb.x - pa.x, pb.y - pa.y);
        if (segPx > 26) {
          const ux = (pb.x - pa.x) / segPx;
          const uy = (pb.y - pa.y) / segPx;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(mx - ux * 4 - uy * 3.5, my - uy * 4 + ux * 3.5);
          ctx.lineTo(mx + ux * 3, my + uy * 3);
          ctx.lineTo(mx - ux * 4 + uy * 3.5, my - uy * 4 - ux * 3.5);
          ctx.stroke();
        }
      }

      // Draw remesh flash rings
      for (let f = 0; f < state.flashRings.length; f++) {
        const fr = state.flashRings[f];
        const p = tr.toScreen(fr.x, fr.y);
        const alpha = clamp(1 - fr.t / 0.55, 0, 1);
        const rad = 6 + fr.t * 36;
        ctx.strokeStyle = withAlpha(fr.kind === 'split' ? pal.teal : pal.amber, alpha);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw nodal variational PK force vectors
      if (state.showForces) {
        const forceScale = 2.6; // px per (MPa*um)
        for (let i = 0; i < state.nodes.length; i++) {
          const n = state.nodes[i];
          const p = tr.toScreen(n.x, n.y);
          const fMag = Math.hypot(n.fxPK, n.fyPK);
          if (fMag < 0.2) continue;
          const arrowLen = clamp(fMag * forceScale, 14, 54);
          const ux = n.fxPK / fMag;
          const uy = -n.fyPK / fMag; // screen y inverted
          drawArrow(ctx, p.x, p.y, p.x + ux * arrowLen, p.y + uy * arrowLen, pal.amber, 1.9, 8);
        }
      }

      // Draw nodes
      for (let i = 0; i < state.nodes.length; i++) {
        const n = state.nodes[i];
        const p = tr.toScreen(n.x, n.y);
        const isSel = n.id === state.selectedNodeId;

        if (isSel) {
          ctx.strokeStyle = pal.text;
          ctx.lineWidth = 1.6;
          ctx.strokeRect(p.x - 10, p.y - 10, 20, 20);
        }

        if (n.pinned) {
          // Square pinned anchor
          ctx.fillStyle = pal.surface;
          ctx.strokeStyle = pal.text;
          ctx.lineWidth = 2;
          ctx.fillRect(p.x - 5.5, p.y - 5.5, 11, 11);
          ctx.strokeRect(p.x - 5.5, p.y - 5.5, 11, 11);
        } else if (n.isJunction) {
          // Diamond triple junction node
          ctx.fillStyle = pal.amber;
          ctx.strokeStyle = pal.bg;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - 7.5);
          ctx.lineTo(p.x + 7.5, p.y);
          ctx.lineTo(p.x, p.y + 7.5);
          ctx.lineTo(p.x - 7.5, p.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = isSel ? pal.amber : pal.text;
          ctx.strokeStyle = pal.bg;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, isSel ? 5.5 : 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Burgers vector labels in Triple Node mode
      if (state.mode === 'triple') {
        setFont(ctx, 15, true, 500);
        ctx.textBaseline = 'middle';
        const pTop = tr.toScreen(0.18, 0.88);
        ctx.fillStyle = armColors[0];
        ctx.textAlign = 'left';
        ctx.fillText('b₁ = [1, 0]', clamp(pTop.x, pr.x + 12, pr.x + pr.w - 115), clamp(pTop.y, pr.y + 18, pr.y + pr.h - 48));

        const lblBL = pr.w < 330 ? 'b₂' : 'b₂ = [-½, +√3/2]';
        const lblBR = pr.w < 330 ? 'b₃' : 'b₃ = [-½, -√3/2]';
        const wBL = ctx.measureText(lblBL).width;
        const midX = pr.x + pr.w * 0.5;
        const pBL = tr.toScreen(-1.15, -0.82);
        const pBR = tr.toScreen(1.15, -0.82);
        const byBot = clamp(pBL.y, pr.y + pr.h * 0.72, pr.y + pr.h - 18);
        const xBL = Math.max(pr.x + 12, Math.min(pBL.x, midX - wBL - 12));
        const xBR = Math.min(pr.x + pr.w - 12, Math.max(pBR.x, midX + wBL + 12));

        ctx.fillStyle = armColors[1];
        ctx.textAlign = 'left';
        ctx.fillText(lblBL, xBL, byBot);

        ctx.fillStyle = armColors[2];
        ctx.textAlign = 'right';
        ctx.fillText(lblBR, xBR, byBot);
      } else {
        setFont(ctx, 15, true, 500);
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const pBot = tr.toScreen(0, -0.26);
        ctx.fillText('Pinned Frank-Read span L = 1.90 μm', pBot.x, Math.min(pBot.y + 6, pr.y + pr.h - 22));
      }

      ctx.restore(); // end clip

      // Header labels above frame
      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        state.mode === 'loop' ? 'Frank-Read Bow-Out Mesh' : 'Y-Junction (b₁ + b₂ + b₃ = 0)',
        pr.x, pr.y - 8
      );

      if (pr.w >= 410) {
        setFont(ctx, 15, true, 500);
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.fillText('Click node to inspect', pr.x + pr.w, pr.y - 8);
      }

      // Scale bar (0.5 um) and l_max indicator below frame
      const barPx = 0.5 * tr.scale;
      const bx = pr.x;
      const by = pr.y + pr.h + 18;
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + barPx, by);
      ctx.moveTo(bx, by - 4);
      ctx.lineTo(bx, by + 4);
      ctx.moveTo(bx + barPx, by - 4);
      ctx.lineTo(bx + barPx, by + 4);
      ctx.stroke();

      setFont(ctx, 15, true, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('0.50 μm', bx + barPx + 8, by);

      // Right-aligned mean segment length
      let meanL = 0;
      for (let i = 0; i < state.segs.length; i++) {
        const a = getNode(state.segs[i].n0);
        const b = getNode(state.segs[i].n1);
        if (a && b) meanL += Math.hypot(b.x - a.x, b.y - a.y);
      }
      meanL = state.segs.length ? meanL / state.segs.length : 0;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      const lenStr = pr.w >= 450
        ? ('mean ℓ = ' + meanL.toFixed(2) + ' | max ℓ = ' + state.lMax.toFixed(2) + ' μm')
        : ('ℓ̄ = ' + meanL.toFixed(2) + ' / ' + state.lMax.toFixed(2) + ' μm');
      const maxLenW = Math.max(80, pr.x + pr.w - (bx + barPx + 74));
      drawFittedText(ctx, lenStr, pr.x + pr.w, by, maxLenW);
    }

    function setMode(m) {
      pauseAuto(api);
      state.mode = m;
      btnLoop.classList.toggle('is-active', m === 'loop');
      btnTriple.classList.toggle('is-active', m === 'triple');
      buildInitialNetwork();
      draw();
    }

    bag.on(btnLoop, 'click', function () { setMode('loop'); });
    bag.on(btnTriple, 'click', function () { setMode('triple'); });
    bag.on(btnForces, 'click', function () {
      pauseAuto(api);
      state.showForces = !state.showForces;
      btnForces.classList.toggle('is-active', state.showForces);
      draw();
    });
    bag.on(slLmax.input, 'input', slLmax.handler);
    bag.on(slTau.input, 'input', slTau.handler);

    bag.on(canvas, 'click', function (ev) {
      pauseAuto(api);
      const fit = fitCanvas(canvas);
      if (!fit.ready) return;
      const pt = getPointerPos(canvas, ev);
      const tr = getWorldTransform(fit.w, fit.h);
      let bestId = -1;
      let bestDist = 26;
      for (let i = 0; i < state.nodes.length; i++) {
        const n = state.nodes[i];
        const sp = tr.toScreen(n.x, n.y);
        const d = Math.hypot(pt.x - sp.x, pt.y - sp.y);
        if (d < bestDist) {
          bestDist = d;
          bestId = n.id;
        }
      }
      if (bestId >= 0) {
        state.selectedNodeId = bestId;
        updateReadouts();
        draw();
      }
    });

    bag.loop(api, function (dt) {
      if (!isSlideActive(api)) return;
      // Smooth continuous relaxation + remeshing
      for (let k = 0; k < 2; k++) {
        computeForces();
        stepRelax(Math.min(dt, 0.03));
      }
      const changed = remeshNetwork(true);
      if (changed) computeForces();

      for (let i = state.flashRings.length - 1; i >= 0; i--) {
        state.flashRings[i].t += dt;
        if (state.flashRings[i].t > 0.55) state.flashRings.splice(i, 1);
      }
      updateReadouts();
      draw();
    });

    bag.observe(stage, draw);
    buildInitialNetwork();
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      destroy: function () {
        bag.clear();
        mountEl.innerHTML = '';
      }
    };
  });

  /* ==========================================================================
   * LAB 2: fmm-stress-lab (Direct vs. FMM Quadtree vs. FFT Scaling)
   * ========================================================================== */

  DECK.registerLab('fmm-stress-lab', function (mountEl, api, opts) {
    const o = opts || (api && api.opts) || {};
    const bag = createBag();

    const viewMode = (o.initialView === 'quadtree' || o.initialView === 'scaling' || o.initialView === 'both')
      ? o.initialView
      : 'both';
    const initTheta = (typeof o.initialTheta === 'number' && isFinite(o.initialTheta)) ? clamp(o.initialTheta, 0.25, 0.90) : 0.50;
    const initOrderP = (typeof o.initialOrderP === 'number' && isFinite(o.initialOrderP)) ? clamp(Math.round(o.initialOrderP), 2, 8) : 4;
    const initLogN = (typeof o.initialLogN === 'number' && isFinite(o.initialLogN)) ? clamp(o.initialLogN, 2.0, 6.0) : 4.5;

    const state = {
      view: viewMode, // 'quadtree' | 'scaling' | 'both'
      theta: initTheta,
      orderP: initOrderP,
      logN: initLogN, // N = 10^4.5 ~ 31,623
      segments: [],
      root: null,
      leaves: [],
      targetLeaf: null,
      nearCells: [],
      farCells: []
    };

    // Build deterministic 64-segment clustered dislocation microstructure in [0, 1]^2
    function initSegmentsAndTree() {
      const rand = mulberry32(20261129);
      const segs = [];
      for (let i = 0; i < 64; i++) {
        let x, y;
        if (i < 24) {
          // Dense slip band 1
          const t = rand();
          x = clamp(0.14 + 0.52 * t + (rand() - 0.5) * 0.08, 0.04, 0.96);
          y = clamp(0.22 + 0.36 * t + (rand() - 0.5) * 0.08, 0.04, 0.96);
        } else if (i < 44) {
          // Dense slip band 2 (cross-band)
          const t = rand();
          x = clamp(0.38 + 0.48 * t + (rand() - 0.5) * 0.09, 0.04, 0.96);
          y = clamp(0.84 - 0.42 * t + (rand() - 0.5) * 0.09, 0.04, 0.96);
        } else {
          // Background network
          x = 0.06 + 0.88 * rand();
          y = 0.06 + 0.88 * rand();
        }
        const ang = (i < 24 ? 0.6 : (i < 44 ? -0.7 : rand() * Math.PI)) + (rand() - 0.5) * 0.35;
        const halfL = 0.018 + 0.010 * rand();
        segs.push({
          id: i,
          x: x,
          y: y,
          x0: x - halfL * Math.cos(ang),
          y0: y - halfL * Math.sin(ang),
          x1: x + halfL * Math.cos(ang),
          y1: y + halfL * Math.sin(ang)
        });
      }
      state.segments = segs;
      state.leaves = [];

      function buildNode(x, y, s, list, depth) {
        const node = {
          x: x, y: y, s: s,
          cx: x + s * 0.5, cy: y + s * 0.5,
          segs: list,
          children: null,
          isLeaf: true,
          depth: depth
        };
        if (list.length > 2 && depth < 5) {
          node.isLeaf = false;
          const hs = s * 0.5;
          const buckets = [[], [], [], []];
          for (let i = 0; i < list.length; i++) {
            const sg = list[i];
            const qi = (sg.x >= x + hs ? 1 : 0) + (sg.y >= y + hs ? 2 : 0);
            buckets[qi].push(sg);
          }
          node.children = [
            buildNode(x, y, hs, buckets[0], depth + 1),
            buildNode(x + hs, y, hs, buckets[1], depth + 1),
            buildNode(x, y + hs, hs, buckets[2], depth + 1),
            buildNode(x + hs, y + hs, hs, buckets[3], depth + 1)
          ];
        } else if (list.length > 0) {
          state.leaves.push(node);
        }
        return node;
      }

      state.root = buildNode(0, 0, 1, segs, 0);
      // Select a leaf near (0.34, 0.36) in cluster 1
      selectNearestLeaf(0.34, 0.36);
    }

    function selectNearestLeaf(wx, wy) {
      let best = state.leaves[0] || null;
      let bestD = Infinity;
      for (let i = 0; i < state.leaves.length; i++) {
        const lf = state.leaves[i];
        const d = Math.hypot(lf.cx - wx, lf.cy - wy);
        if (d < bestD) {
          bestD = d;
          best = lf;
        }
      }
      state.targetLeaf = best;
      classifyTree();
    }

    function classifyTree() {
      state.nearCells = [];
      state.farCells = [];
      const T = state.targetLeaf;
      if (!T || !state.root) return;

      function walk(node) {
        if (!node || node.segs.length === 0) return;
        if (node === T) return;
        const r = Math.hypot(node.cx - T.cx, node.cy - T.cy);
        const ratio = r > 1e-6 ? (node.s / r) : Infinity;

        if (!node.isLeaf) {
          // Check if node contains T
          const containsT = (T.cx >= node.x && T.cx <= node.x + node.s && T.cy >= node.y && T.cy <= node.y + node.s);
          if (!containsT && ratio < state.theta) {
            state.farCells.push(node);
            return;
          }
          for (let c = 0; c < node.children.length; c++) {
            walk(node.children[c]);
          }
        } else {
          if (ratio < state.theta) {
            state.farCells.push(node);
          } else {
            state.nearCells.push(node);
          }
        }
      }
      walk(state.root);
    }

    function computeScalingMetrics() {
      const N = Math.pow(10, state.logN);
      // Relative operation counts calibrated to segment stress evaluations:
      // Direct: N^2
      // FMM: c_FMM(theta, p) * N, where c_FMM scales with p^2 and (0.5/theta)^1.5
      const cFMM = 14 * (state.orderP * state.orderP) * Math.pow(0.5 / state.theta, 1.5);
      const opsDirect = N * N;
      const opsFMM = cFMM * N;
      const speedup = opsDirect / Math.max(1, opsFMM);
      const relErr = Math.pow(state.theta, state.orderP);
      return { N: N, opsDirect: opsDirect, opsFMM: opsFMM, speedup: speedup, relErr: relErr, cFMM: cFMM };
    }

    // DOM shell
    const shell = el('div', 'lab-shell');
    const toolbar = el('div', 'lab-toolbar');
    const hintTag = el('span', 'lab-readout-key');
    if (state.view === 'quadtree') {
      hintTag.innerHTML = formatMathHtml('MAC: s / r < θ_{MAC}  ·  Click any cell to inspect near vs. far');
    } else if (state.view === 'scaling') {
      hintTag.innerHTML = formatMathHtml('Direct O(N^2) vs. FMM O(N) vs. FFT O(M log M) · Error ~ θ_{MAC}^p');
    } else {
      hintTag.innerHTML = formatMathHtml('MAC: s / r < θ_{MAC}  ·  Click quadtree to select target');
    }
    const badge = el('span', 'lab-badge-status', 'Balanced FMM');
    toolbar.appendChild(hintTag);
    toolbar.appendChild(badge);

    const stage = el('div', 'lab-stage');
    const canvas = el('canvas', 'lab-canvas');
    canvas.style.cursor = state.view === 'scaling' ? 'default' : 'crosshair';
    stage.appendChild(canvas);

    const readouts = el('div', 'lab-readout-row');
    const rCells = createReadoutChip('Near / Far Cells', '0 / 0');
    const rSpeed = createReadoutChip('Speedup (Dir/FMM)', '1×');
    const rErr = createReadoutChip('Est. Error ~ θ^p', '0');
    const rSegN = createReadoutChip('Eval Size N', '3.2×10^4', true);
    const rCross = createReadoutChip('Crossover N^*', '224', true);

    if (state.view === 'quadtree') {
      readouts.appendChild(rCells.chip);
      readouts.appendChild(rErr.chip);
    } else if (state.view === 'scaling') {
      readouts.appendChild(rSegN.chip);
      readouts.appendChild(rSpeed.chip);
      readouts.appendChild(rCross.chip);
      readouts.appendChild(rErr.chip);
    } else {
      readouts.appendChild(rCells.chip);
      readouts.appendChild(rSpeed.chip);
      readouts.appendChild(rErr.chip);
      readouts.appendChild(rSegN.chip);
    }

    const controls = el('div', 'lab-controls-grid');
    const slTheta = createSliderControl('MAC threshold θ_{MAC}', {
      min: 0.25, max: 0.90, step: 0.05, value: state.theta,
      format: function (v) { return v.toFixed(2); }
    }, function (v) {
      pauseAuto(api);
      state.theta = v;
      classifyTree();
      updateReadouts();
      draw();
    });

    const slOrder = createSliderControl('Multipole order p', {
      min: 2, max: 8, step: 1, value: state.orderP,
      format: function (v) { return String(Math.round(v)); }
    }, function (v) {
      pauseAuto(api);
      state.orderP = Math.round(v);
      updateReadouts();
      draw();
    });

    const slLogN = createSliderControl('Segments log_{10} N', {
      min: 2.0, max: 6.0, step: 0.1, value: state.logN,
      mathVal: true,
      format: function (v) { return '10^{' + v.toFixed(1) + '}'; }
    }, function (v) {
      pauseAuto(api);
      state.logN = v;
      updateReadouts();
      draw();
    });

    if (state.view === 'quadtree') {
      controls.appendChild(slTheta.wrap);
      controls.appendChild(slOrder.wrap);
    } else if (state.view === 'scaling') {
      controls.appendChild(slLogN.wrap);
      controls.appendChild(slTheta.wrap);
      controls.appendChild(slOrder.wrap);
    } else {
      controls.appendChild(slTheta.wrap);
      controls.appendChild(slOrder.wrap);
      controls.appendChild(slLogN.wrap);
    }

    shell.appendChild(toolbar);
    shell.appendChild(stage);
    shell.appendChild(readouts);
    shell.appendChild(controls);
    mountEl.innerHTML = '';
    mountEl.appendChild(shell);

    function updateReadouts() {
      const m = computeScalingMetrics();
      let nearSegs = 0;
      for (let i = 0; i < state.nearCells.length; i++) nearSegs += state.nearCells[i].segs.length;
      rCells.valEl.textContent = state.nearCells.length + ' near (' + nearSegs + ' seg) · ' + state.farCells.length + ' far';
      rSpeed.valEl.textContent = m.speedup >= 1000 ? (m.speedup / 1000).toFixed(1) + 'k×' : m.speedup.toFixed(1) + '×';
      setMathText(rErr.valEl, formatSci(m.relErr));
      setMathText(rSegN.valEl, formatSci(m.N));
      setMathText(rCross.valEl, formatSci(m.cFMM));

      if (m.relErr < 1e-3) {
        setStatusBadge(badge, 'High Accuracy · ε < 10^-3', 'safe');
      } else if (m.relErr < 0.08) {
        setStatusBadge(badge, 'Balanced FMM · ε ≈ ' + m.relErr.toExponential(1), 'info');
      } else {
        setStatusBadge(badge, 'Coarse MAC · Raise p or lower θ', 'warn');
      }
    }

    function getLayout(w, h) {
      const padT = 36;
      const padB = state.view === 'quadtree' ? 40 : 46;
      const padL = state.view === 'scaling' ? 62 : 16;
      const padR = 18;
      const availH = Math.max(120, h - padT - padB);

      if (state.view === 'quadtree') {
        const availW = Math.max(200, w - padL - padR);
        const sideW = 224;
        const gap = 22;
        if (availW >= availH + sideW + gap) {
          const qSide = Math.min(availH, availW - sideW - gap);
          const totalW = qSide + gap + sideW;
          const startX = padL + Math.floor((availW - totalW) * 0.5);
          const qY = padT + Math.floor((availH - qSide) * 0.5);
          return {
            qRect: { x: startX, y: qY, w: qSide, h: qSide },
            infoRect: { x: startX + qSide + gap, y: qY, w: sideW, h: qSide },
            cRect: null
          };
        }
        const qSide = Math.min(availW, availH);
        return {
          qRect: {
            x: padL + Math.floor((availW - qSide) * 0.5),
            y: padT + Math.floor((availH - qSide) * 0.5),
            w: qSide,
            h: qSide
          },
          infoRect: null,
          cRect: null
        };
      }

      if (state.view === 'scaling') {
        return {
          qRect: null,
          infoRect: null,
          cRect: {
            x: padL,
            y: padT,
            w: Math.max(180, w - padL - padR),
            h: availH
          }
        };
      }

      // Default 'both' split layout
      if (w < 460) {
        const pL = 10;
        const pR = 16;
        const pT = 32;
        const pB = 46;
        const avH = Math.max(120, h - pT - pB);
        const qSide = Math.max(88, Math.min(Math.floor(w * 0.34), Math.floor(avH * 0.58)));
        const qRect = { x: pL, y: pT, w: qSide, h: qSide };
        const cX = pL + qSide + 48;
        const cRect = {
          x: cX,
          y: pT,
          w: Math.max(110, w - cX - pR),
          h: avH
        };
        return { qRect: qRect, infoRect: null, cRect: cRect };
      }

      const gap = 36;
      const availW = Math.max(200, w - padL - padR - gap);
      const leftW = Math.floor(availW * 0.50);
      const rightW = availW - leftW;
      const qSide = Math.min(leftW, availH);
      const qRect = {
        x: padL + Math.floor((leftW - qSide) * 0.5),
        y: padT + Math.floor((availH - qSide) * 0.5),
        w: qSide,
        h: qSide
      };
      const cRect = {
        x: padL + leftW + gap + 36,
        y: padT,
        w: Math.max(120, rightW - 36),
        h: availH
      };
      return { qRect: qRect, infoRect: null, cRect: cRect };
    }

    function drawTreeGrid(ctx, node, qr, pal) {
      if (!node) return;
      const x = qr.x + node.x * qr.w;
      const y = qr.y + node.y * qr.h;
      const s = node.s * qr.w;
      ctx.strokeStyle = withAlpha(pal.border, 0.55);
      ctx.lineWidth = 0.8;
      ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
      if (node.children) {
        for (let i = 0; i < node.children.length; i++) {
          drawTreeGrid(ctx, node.children[i], qr, pal);
        }
      }
    }

    function drawQuadtreePanel(ctx, qr, infoRect, pal) {
      drawPlotFrame(ctx, qr, pal, true);
      drawTreeGrid(ctx, state.root, qr, pal);

      let nearSegs = 0;
      let farSegs = 0;

      // Far-field multipole cells (teal)
      for (let i = 0; i < state.farCells.length; i++) {
        const c = state.farCells[i];
        farSegs += c.segs.length;
        const rx = qr.x + c.x * qr.w;
        const ry = qr.y + c.y * qr.h;
        const rs = c.s * qr.w;
        ctx.fillStyle = pal.tealSoft;
        ctx.fillRect(rx + 1, ry + 1, rs - 2, rs - 2);
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(rx + 1, ry + 1, rs - 2, rs - 2);

        // Multipole center marker
        const mcx = qr.x + c.cx * qr.w;
        const mcy = qr.y + c.cy * qr.h;
        ctx.fillStyle = pal.teal;
        ctx.beginPath();
        ctx.moveTo(mcx, mcy - 3.5);
        ctx.lineTo(mcx + 3.5, mcy);
        ctx.lineTo(mcx, mcy + 3.5);
        ctx.lineTo(mcx - 3.5, mcy);
        ctx.closePath();
        ctx.fill();
      }

      // Near-field direct interaction cells (cardinal)
      const T = state.targetLeaf;
      const tcx = T ? qr.x + T.cx * qr.w : 0;
      const tcy = T ? qr.y + T.cy * qr.h : 0;

      for (let i = 0; i < state.nearCells.length; i++) {
        const c = state.nearCells[i];
        nearSegs += c.segs.length;
        const rx = qr.x + c.x * qr.w;
        const ry = qr.y + c.y * qr.h;
        const rs = c.s * qr.w;
        ctx.fillStyle = pal.cardinalSoft;
        ctx.fillRect(rx + 1, ry + 1, rs - 2, rs - 2);
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(rx + 1, ry + 1, rs - 2, rs - 2);

        // Direct interaction lines to target leaf
        if (T) {
          ctx.strokeStyle = withAlpha(pal.cardinal, 0.55);
          ctx.lineWidth = 1.1;
          for (let k = 0; k < c.segs.length; k++) {
            const sg = c.segs[k];
            ctx.beginPath();
            ctx.moveTo(tcx, tcy);
            ctx.lineTo(qr.x + sg.x * qr.w, qr.y + sg.y * qr.h);
            ctx.stroke();
          }
        }
      }

      // Draw all 64 dislocation segments
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 2.0;
      for (let i = 0; i < state.segments.length; i++) {
        const sg = state.segments[i];
        ctx.beginPath();
        ctx.moveTo(qr.x + sg.x0 * qr.w, qr.y + sg.y0 * qr.h);
        ctx.lineTo(qr.x + sg.x1 * qr.w, qr.y + sg.y1 * qr.h);
        ctx.stroke();
      }

      // Target leaf highlight (amber crisp outline)
      if (T) {
        const rx = qr.x + T.x * qr.w;
        const ry = qr.y + T.y * qr.h;
        const rs = T.s * qr.w;
        ctx.fillStyle = pal.amberSoft;
        ctx.fillRect(rx + 1, ry + 1, rs - 2, rs - 2);
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 2.4;
        ctx.strokeRect(rx + 1, ry + 1, rs - 2, rs - 2);
      }

      // Quadtree panel title
      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const qTitle = qr.w < 190 ? 'Quadtree (64)' : 'Adaptive Quadtree (64 segs)';
      drawFittedText(ctx, qTitle, qr.x, qr.y - 8, Math.max(80, qr.w + (infoRect ? 40 : 12)));

      if (infoRect) {
        // Dedicated Swiss-editorial MAC breakdown card on the right (full-width quadtree mode)
        drawPlotFrame(ctx, infoRect, pal, true);
        setFont(ctx, 15, false, 500);
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('MAC Partition', infoRect.x, infoRect.y - 8);

        ctx.save();
        ctx.beginPath();
        ctx.rect(infoRect.x + 1, infoRect.y + 1, infoRect.w - 2, infoRect.h - 2);
        ctx.clip();

        const ix = infoRect.x + 14;
        const iw = infoRect.w - 28;
        let iy = infoRect.y + 18;

        const entries = [
          {
            col: pal.amber,
            title: 'Target Leaf',
            detail: T ? ('s = ' + T.s.toFixed(3) + ' · ' + T.segs.length + ' seg') : 'Click cell'
          },
          {
            col: pal.cardinal,
            title: 'Near (Direct)',
            detail: state.nearCells.length + ' cells · ' + nearSegs + ' seg'
          },
          {
            col: pal.teal,
            title: 'Far (FMM M2L)',
            detail: state.farCells.length + ' cells · ' + farSegs + ' seg'
          }
        ];

        const rowH = Math.min(54, Math.floor((infoRect.h - 24) / (infoRect.h >= 245 ? 4.4 : 3.2)));
        ctx.textBaseline = 'middle';
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i];
          ctx.fillStyle = e.col;
          ctx.fillRect(ix, iy - 5, 10, 10);
          setFont(ctx, 15, false, 500);
          ctx.fillStyle = pal.text;
          ctx.fillText(e.title, ix + 18, iy);
          setFont(ctx, 15, true, 400);
          ctx.fillStyle = pal.textMuted;
          ctx.fillText(e.detail, ix + 18, iy + 20);
          iy += Math.max(44, rowH);
        }

        // Geometric MAC condition box when height permits
        if (infoRect.y + infoRect.h - iy >= 64) {
          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ix, iy - 6);
          ctx.lineTo(ix + iw, iy - 6);
          ctx.stroke();

          // Mini schematic: target dot -> distance r -> box of side s
          const gy = iy + 18;
          const bx0 = ix + 10;
          const bx1 = ix + iw - 36;
          ctx.fillStyle = pal.amber;
          ctx.fillRect(bx0 - 4, gy - 4, 8, 8);
          ctx.strokeStyle = pal.teal;
          ctx.fillStyle = pal.tealSoft;
          ctx.lineWidth = 1.4;
          ctx.fillRect(bx1, gy - 12, 24, 24);
          ctx.strokeRect(bx1, gy - 12, 24, 24);
          ctx.strokeStyle = pal.axis;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(bx0 + 6, gy);
          ctx.lineTo(bx1 - 4, gy);
          ctx.stroke();
          ctx.setLineDash([]);

          setFont(ctx, 15, true, 500);
          ctx.fillStyle = pal.text;
          ctx.textAlign = 'center';
          ctx.fillText('r', 0.5 * (bx0 + 6 + bx1 - 4), gy - 11);
          ctx.fillStyle = pal.teal;
          ctx.fillText('s', bx1 + 12, gy);

          const relErr = Math.pow(state.theta, state.orderP);
          ctx.textAlign = 'left';
          ctx.fillStyle = pal.text;
          ctx.fillText('s / r < ' + state.theta.toFixed(2), ix, iy + 46);
          if (infoRect.y + infoRect.h - (iy + 46) >= 34) {
            ctx.fillStyle = pal.textMuted;
            ctx.fillText('θᵖ ≈ ' + relErr.toExponential(1), ix, iy + 68);
          }
        }
        ctx.restore();
      } else {
        // Legend below quadtree: vertical stack on narrow phone split, horizontal row on wide
        setFont(ctx, 15, false, 500);
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        const legItems = [
          { col: pal.amber, label: 'Target' },
          { col: pal.cardinal, label: 'Near' },
          { col: pal.teal, label: 'Far (FMM)' }
        ];
        if (qr.w < 195) {
          const lx = qr.x + 2;
          for (let i = 0; i < legItems.length; i++) {
            const it = legItems[i];
            const ly = qr.y + qr.h + 18 + i * 22;
            ctx.fillStyle = it.col;
            ctx.fillRect(lx, ly - 5, 10, 10);
            ctx.fillStyle = pal.text;
            drawFittedText(ctx, it.label, lx + 14, ly, Math.max(60, qr.w - 14));
          }
        } else {
          const ly = qr.y + qr.h + 22;
          let legTotalW = 0;
          for (let i = 0; i < legItems.length; i++) {
            legTotalW += 14 + ctx.measureText(legItems[i].label).width + (i < legItems.length - 1 ? 12 : 0);
          }
          let lx = qr.x + Math.max(0, Math.floor((qr.w - legTotalW) * 0.5));
          for (let i = 0; i < legItems.length; i++) {
            const it = legItems[i];
            ctx.fillStyle = it.col;
            ctx.fillRect(lx, ly - 5, 10, 10);
            ctx.fillStyle = pal.text;
            ctx.fillText(it.label, lx + 14, ly);
            lx += 14 + ctx.measureText(it.label).width + 12;
          }
        }
      }
    }

    function drawScalingPanel(ctx, cr, pal, showErrorInset, canvasW) {
      drawPlotFrame(ctx, cr, pal, true);

      const logNMin = 2;
      const logNMax = 6;
      const logYMin = 3;
      const logYMax = 12.5;

      function mapX(lgN) {
        return cr.x + ((lgN - logNMin) / (logNMax - logNMin)) * cr.w;
      }
      function mapY(lgOps) {
        return cr.y + cr.h - ((lgOps - logYMin) / (logYMax - logYMin)) * cr.h;
      }

      setFont(ctx, 15, true, 500);
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      const xStep = cr.w < 200 ? 2 : 1;
      for (let ln = 2; ln <= 6; ln++) {
        const gx = mapX(ln);
        ctx.beginPath();
        ctx.moveTo(gx, cr.y);
        ctx.lineTo(gx, cr.y + cr.h);
        ctx.stroke();

        if ((ln - 2) % xStep === 0) {
          ctx.fillStyle = pal.textMuted;
          if (cr.w < 210 && ln === 6) ctx.textAlign = 'right';
          else if (cr.w < 170 && ln === 2) ctx.textAlign = 'left';
          else ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(pow10Label(ln), gx, cr.y + cr.h + 6);
        }
      }

      const yTicks = [4, 6, 8, 10, 12];
      for (let i = 0; i < yTicks.length; i++) {
        const lyv = yTicks[i];
        const gy = mapY(lyv);
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(cr.x, gy);
        ctx.lineTo(cr.x + cr.w, gy);
        ctx.stroke();

        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(pow10Label(lyv), cr.x - 6, gy);
      }

      const m = computeScalingMetrics();
      const cFMM = m.cFMM;

      // Clip curves to chart box
      ctx.save();
      ctx.beginPath();
      ctx.rect(cr.x + 1, cr.y + 1, cr.w - 2, cr.h - 2);
      ctx.clip();

      function plotCurve(evalLogOps, color, dashed) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        if (dashed) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        const steps = 60;
        for (let k = 0; k <= steps; k++) {
          const ln = lerp(logNMin, logNMax, k / steps);
          const lv = evalLogOps(ln);
          const px = mapX(ln);
          const py = mapY(lv);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Direct O(N^2)
      plotCurve(function (ln) { return 2 * ln; }, pal.cardinal, false);
      // FMM O(N)
      plotCurve(function (ln) { return Math.log10(cFMM) + ln; }, pal.teal, false);
      // FFT O(M log M), M ~ max(64^3, 18 * N)
      plotCurve(function (ln) {
        const N = Math.pow(10, ln);
        const M = Math.max(262144, 18 * N);
        return Math.log10(3.5 * M * Math.log2(M));
      }, pal.amber, true);

      // Crossover marker where N^2 = c_FMM * N => N* = c_FMM
      const logCross = Math.log10(cFMM);
      if (showErrorInset && logCross >= logNMin + 0.15 && logCross <= logNMax - 0.15) {
        const cxStar = mapX(logCross);
        const cyStar = mapY(2 * logCross);
        ctx.save();
        ctx.strokeStyle = withAlpha(pal.teal, 0.55);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(cxStar, cyStar);
        ctx.lineTo(cxStar, cr.y + cr.h);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = pal.surface;
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cxStar, cyStar, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Live vertical cursor at slider logN
      const curX = mapX(state.logN);
      ctx.strokeStyle = withAlpha(pal.text, 0.55);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(curX, cr.y);
      ctx.lineTo(curX, cr.y + cr.h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Intersection dots
      const yDir = mapY(2 * state.logN);
      const yFmm = mapY(Math.log10(cFMM) + state.logN);
      const Ncur = Math.pow(10, state.logN);
      const Mcur = Math.max(262144, 18 * Ncur);
      const yFft = mapY(Math.log10(3.5 * Mcur * Math.log2(Mcur)));

      const dots = [
        { y: yDir, col: pal.cardinal },
        { y: yFmm, col: pal.teal },
        { y: yFft, col: pal.amber }
      ];
      for (let i = 0; i < dots.length; i++) {
        ctx.fillStyle = dots[i].col;
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(curX, dots[i].y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Clean legend in top-left of chart box (auto-fitted inside cr.w)
      const narrowChart = cr.w < 200;
      const legX = cr.x + (narrowChart ? 6 : 10);
      const legY = cr.y + (narrowChart ? 6 : 10);
      const rows = [
        { label: 'Direct O(N²)', col: pal.cardinal, dash: false },
        { label: 'FMM O(N)', col: pal.teal, dash: false },
        { label: narrowChart ? 'FFT M log M' : 'FFT O(M log M)', col: pal.amber, dash: true }
      ];
      setFont(ctx, 15, false, 500);
      let maxRowW = 0;
      for (let r = 0; r < rows.length; r++) {
        const rw = ctx.measureText(rows[r].label).width;
        if (rw > maxRowW) maxRowW = rw;
      }
      const swLen = narrowChart ? 14 : 18;
      const txtOff = 8 + swLen + 6;
      const boxW = Math.min(cr.w - (narrowChart ? 12 : 20), Math.max(118, Math.ceil(txtOff + maxRowW + 8)));
      const boxH = 68;
      ctx.fillStyle = withAlpha(pal.surface, 0.94);
      ctx.fillRect(legX, legY, boxW, boxH);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(legX + 0.5, legY + 0.5, boxW - 1, boxH - 1);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let r = 0; r < rows.length; r++) {
        const ry = legY + 14 + r * 20;
        ctx.save();
        ctx.strokeStyle = rows[r].col;
        ctx.lineWidth = 2.4;
        if (rows[r].dash) ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(legX + 8, ry);
        ctx.lineTo(legX + 8 + swLen, ry);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = pal.text;
        drawFittedText(ctx, rows[r].label, legX + txtOff, ry, Math.max(40, boxW - txtOff - 6));
      }

      // Accuracy error inset ~ theta^p in bottom-right (dedicated scaling view)
      if (showErrorInset && cr.w >= 400 && cr.h >= 205) {
        const iw = clamp(Math.floor(cr.w * 0.36), 196, 256);
        const ih = clamp(Math.floor(cr.h * 0.44), 118, 146);
        const ix = cr.x + cr.w - iw - 10;
        const iy = cr.y + cr.h - ih - 10;

        ctx.fillStyle = withAlpha(pal.surface, 0.96);
        ctx.fillRect(ix, iy, iw, ih);
        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1;
        ctx.strokeRect(ix + 0.5, iy + 0.5, iw - 1, ih - 1);

        setFont(ctx, 15, false, 500);
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('Error log₁₀(θᵖ) vs p', ix + 10, iy + 14);

        const ip = { x: ix + 44, y: iy + 28, w: iw - 56, h: ih - 52 };
        drawPlotFrame(ctx, ip, pal, false);

        const pMin = 2;
        const pMax = 8;
        const eMin = -6;
        const eMax = 0;
        const mapPX = function (p) { return ip.x + ((p - pMin) / (pMax - pMin)) * ip.w; };
        const mapEY = function (le) { return ip.y + ip.h - ((clamp(le, eMin, eMax) - eMin) / (eMax - eMin)) * ip.h; };

        // Y-ticks: 0, -3, -6
        setFont(ctx, 15, true, 400);
        const eTicks = [0, -3, -6];
        for (let k = 0; k < eTicks.length; k++) {
          const gy = mapEY(eTicks[k]);
          ctx.strokeStyle = pal.grid;
          ctx.beginPath();
          ctx.moveTo(ip.x, gy);
          ctx.lineTo(ip.x + ip.w, gy);
          ctx.stroke();
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(eTicks[k]), ip.x - 5, gy);
        }

        // X-ticks: 2, 5, 8
        const pTicks = [2, 5, 8];
        for (let k = 0; k < pTicks.length; k++) {
          const gx = mapPX(pTicks[k]);
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(String(pTicks[k]), gx, ip.y + ip.h + 4);
        }

        // Dashed 10^-3 accuracy target line
        ctx.save();
        ctx.strokeStyle = withAlpha(pal.teal, 0.72);
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        const yTarget = mapEY(-3);
        ctx.beginPath();
        ctx.moveTo(ip.x + 1, yTarget);
        ctx.lineTo(ip.x + ip.w - 1, yTarget);
        ctx.stroke();
        ctx.restore();

        // Error curve p * log10(theta)
        const logTh = Math.log10(state.theta);
        ctx.save();
        ctx.beginPath();
        ctx.rect(ip.x + 1, ip.y + 1, ip.w - 2, ip.h - 2);
        ctx.clip();
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(mapPX(pMin), mapEY(pMin * logTh));
        ctx.lineTo(mapPX(pMax), mapEY(pMax * logTh));
        ctx.stroke();
        ctx.restore();

        // Active order-p dot
        const curLe = state.orderP * logTh;
        const dotX = mapPX(state.orderP);
        const dotY = mapEY(curLe);
        ctx.fillStyle = pal.amber;
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(dotX, dotY, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (showErrorInset) {
        drawLabelBox(ctx, 'ε ~ θᵖ = ' + m.relErr.toExponential(1), cr.x + cr.w - 10, cr.y + cr.h - 18, pal, { align: 'right', color: pal.blue, px: 15, mono: true });
      }

      ctx.restore(); // end chart clip

      // Panel titles & axis label
      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const sTitle = cr.w < 200
        ? 'Scaling (Ops)'
        : (showErrorInset ? 'Complexity & Accuracy Scaling (Ops)' : 'Complexity Scaling (Ops)');
      const maxTitleW = Math.max(80, (canvasW || (cr.x + cr.w + 8)) - cr.x - 8);
      drawFittedText(ctx, sTitle, cr.x, cr.y - 8, maxTitleW);

      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const xCenter = cr.x + cr.w * 0.5;
      const maxXLabelW = canvasW ? Math.min(cr.w + 20, 2 * (canvasW - 8 - xCenter)) : cr.w + 16;
      drawFittedText(ctx, 'Segment Count N', xCenter, cr.y + cr.h + 24, Math.max(80, maxXLabelW));
    }

    function draw() {
      const fit = fitCanvas(canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      fillStageBg(ctx, w, h, pal);
      const lay = getLayout(w, h);

      if (lay.qRect) {
        drawQuadtreePanel(ctx, lay.qRect, lay.infoRect, pal);
      }
      if (lay.cRect) {
        drawScalingPanel(ctx, lay.cRect, pal, state.view === 'scaling', w);
      }
    }

    bag.on(slTheta.input, 'input', slTheta.handler);
    bag.on(slOrder.input, 'input', slOrder.handler);
    bag.on(slLogN.input, 'input', slLogN.handler);

    bag.on(canvas, 'click', function (ev) {
      if (state.view === 'scaling') return;
      pauseAuto(api);
      const fit = fitCanvas(canvas);
      if (!fit.ready) return;
      const lay = getLayout(fit.w, fit.h);
      const qr = lay.qRect;
      if (!qr) return;
      const pt = getPointerPos(canvas, ev);
      if (pt.x >= qr.x && pt.x <= qr.x + qr.w && pt.y >= qr.y && pt.y <= qr.y + qr.h) {
        const wx = (pt.x - qr.x) / qr.w;
        const wy = (pt.y - qr.y) / qr.h;
        selectNearestLeaf(wx, wy);
        updateReadouts();
        draw();
      }
    });

    bag.observe(stage, draw);
    initSegmentsAndTree();
    updateReadouts();
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      destroy: function () {
        bag.clear();
        mountEl.innerHTML = '';
      }
    };
  });

  /* ==========================================================================
   * LAB 3: ddd-sim-lab (Live 2D Multi-Dislocation DDD Simulator)
   * ========================================================================== */

  DECK.registerLab('ddd-sim-lab', function (mountEl, api, opts) {
    const o = opts || (api && api.opts) || {};
    const bag = createBag();

    // Physical Cu 2D DDD parameters (length in um, stress in MPa, time in ns)
    const L = 2.0;                 // Periodic box width (um)
    const D_edge = 2.963;          // mu*b / (2*pi*(1-nu)) in MPa*um
    const coreA = 0.048;           // Non-singular core radius a (um)
    const b_um = 0.000256;         // Burgers magnitude in um (0.256 nm)
    const mobScale = 0.0052;       // um / (ns * MPa) = b / B
    const rCapture = 0.055;        // Annihilation capture radius (um)
    const tauObs = 48;             // Pinning obstacle passing stress (MPa)
    const tauNuc = 52;             // Frank-Read source nucleation stress (MPa)
    const tNucHold = 0.45;         // Nucleation hold time (ns)
    const dtCritNs = 0.18;         // Critical explicit stability step Δt_c (ns)
    const drMaxUm = 0.028;         // Heun substep displacement cap (28 nm)
    const nPlanes = 6;

    const initIntegrator = (o.initialIntegrator === 'euler' || o.initialIntegrator === 'heun')
      ? o.initialIntegrator
      : 'heun';
    const focusMode = (o.focusMode === 'integrator' || o.focusMode === 'topology')
      ? o.focusMode
      : 'both';
    const initTau = (typeof o.initialTau === 'number' && isFinite(o.initialTau))
      ? clamp(o.initialTau, 0, 120)
      : 65;
    const initDt = (typeof o.initialDt === 'number' && isFinite(o.initialDt))
      ? clamp(o.initialDt, 0.10, 2.00)
      : 0.50;

    const state = {
      integrator: initIntegrator, // 'heun' | 'euler'
      focusMode: focusMode,       // 'integrator' | 'topology' | 'both'
      tauExt: initTau,            // MPa
      dtSim: initDt,              // normalized Δt / Δt_c in [0.10, 2.00]
      running: true,
      simTime: 0,
      gammaP: 0,
      nucCount: 0,
      annCount: 0,
      lastSubsteps: 1,
      lastMaxJumpNm: 0,
      unstableCount: 0,
      nextId: 1,
      dislocs: [],
      obstacles: [],
      sources: [],
      flashes: [],
      history: [] // { t, gammaP, nd, maxJumpNm, hadNuc, hadAnn }
    };

    function planeY(pIdx) {
      return ((pIdx + 0.5) / nPlanes) * L;
    }

    function wrapCoord(v) {
      let r = v % L;
      if (r < 0) r += L;
      return r;
    }

    function minImg(d) {
      let r = d;
      if (r > L * 0.5) r -= L;
      else if (r < -L * 0.5) r += L;
      return r;
    }

    function resetSim() {
      const rand = mulberry32(314159);
      state.simTime = 0;
      state.gammaP = 0;
      state.nucCount = 0;
      state.annCount = 0;
      state.lastSubsteps = 1;
      state.lastMaxJumpNm = 0;
      state.unstableCount = 0;
      state.flashes = [];
      state.history = [{ t: 0, gammaP: 0, nd: 28, maxJumpNm: 0, hadNuc: 0, hadAnn: 0 }];

      // 6 obstacles (one per slip plane)
      state.obstacles = [];
      const obsX = [0.62, 1.38, 0.48, 1.54, 0.85, 1.18];
      for (let p = 0; p < nPlanes; p++) {
        state.obstacles.push({ x: obsX[p], y: planeY(p), plane: p });
      }

      // 3 Frank-Read dipole sources on planes 1, 3, 4
      state.sources = [
        { x: 0.42, y: planeY(1), plane: 1, timer: 0 },
        { x: 0.96, y: planeY(3), plane: 3, timer: 0 },
        { x: 1.52, y: planeY(4), plane: 4, timer: 0 }
      ];

      // 28 interacting dislocations (14 +, 14 -) across 6 slip planes
      state.dislocs = [];
      state.nextId = 1;
      for (let i = 0; i < 28; i++) {
        const plane = i % nPlanes;
        const sign = (i % 2 === 0) ? 1 : -1;
        // Spread with deterministic separation away from exact obstacle positions
        let x = wrapCoord(0.14 + (i * 0.317 + rand() * 0.14));
        if (Math.abs(minImg(x - obsX[plane])) < 0.09) {
          x = wrapCoord(x + 0.14);
        }
        state.dislocs.push({
          id: state.nextId++,
          x: x,
          prevX: x,
          y: planeY(plane),
          plane: plane,
          sign: sign,
          vx: 0,
          prevVx: 0,
          oscillating: false
        });
      }
      updateReadouts();
    }

    // Non-singular edge stress sigma_xy^ns(dx, dy; a) in MPa
    function edgeStressNS(dx, dy) {
      const r2 = dx * dx + dy * dy + coreA * coreA;
      return D_edge * (dx * (dx * dx - dy * dy + coreA * coreA)) / (r2 * r2);
    }

    function evalStressAt(x, y, skipIdx) {
      let tau = state.tauExt;
      const arr = state.dislocs;
      for (let j = 0; j < arr.length; j++) {
        if (j === skipIdx) continue;
        const dj = arr[j];
        const dx = minImg(x - dj.x);
        const dy = minImg(y - dj.y);
        tau += dj.sign * edgeStressNS(dx, dy);
      }
      return tau;
    }

    function computeVelocities(xs) {
      const arr = state.dislocs;
      const n = arr.length;
      const vs = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const di = arr[i];
        let tau = state.tauExt;
        const xi = xs[i];
        const yi = di.y;
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          const dj = arr[j];
          const dx = minImg(xi - xs[j]);
          const dy = minImg(yi - dj.y);
          tau += dj.sign * edgeStressNS(dx, dy);
        }
        // Check obstacle pinning on same plane
        const obs = state.obstacles[di.plane];
        if (obs && Math.abs(minImg(xi - obs.x)) < 0.048 && Math.abs(tau) < tauObs) {
          vs[i] = 0;
        } else {
          vs[i] = mobScale * di.sign * tau;
        }
      }
      return vs;
    }

    function advanceStep(dtRel) {
      const arr = state.dislocs;
      const n = arr.length;
      if (n === 0) return;

      const dtStep = dtRel * dtCritNs; // physical time increment in ns
      const x0 = new Float64Array(n);
      for (let i = 0; i < n; i++) x0[i] = arr[i].x;

      let dGamma = 0;
      let instab = 0;
      let maxSubJumpUm = 0;

      if (state.integrator === 'heun') {
        // Adaptive Heun subcycling
        const vInit = computeVelocities(x0);
        let maxV = 0;
        for (let i = 0; i < n; i++) {
          const av = Math.abs(vInit[i]);
          if (av > maxV) maxV = av;
        }
        // Choose substeps so max displacement per substep <= drMaxUm (28 nm)
        const nSub = clamp(Math.ceil((maxV * dtStep) / drMaxUm), 1, 24);
        const h = dtStep / nSub;
        state.lastSubsteps = nSub;

        const xc = new Float64Array(x0);
        const xPred = new Float64Array(n);
        let vLast = vInit;

        for (let sub = 0; sub < nSub; sub++) {
          const v1 = (sub === 0) ? vInit : computeVelocities(xc);
          for (let i = 0; i < n; i++) {
            xPred[i] = wrapCoord(xc[i] + v1[i] * h);
          }
          const v2 = computeVelocities(xPred);
          for (let i = 0; i < n; i++) {
            const dx = 0.5 * (v1[i] + v2[i]) * h;
            const adx = Math.abs(dx);
            if (adx > maxSubJumpUm) maxSubJumpUm = adx;
            xc[i] = wrapCoord(xc[i] + dx);
            dGamma += (b_um / (L * L)) * arr[i].sign * dx;
          }
          vLast = v2;
        }

        for (let i = 0; i < n; i++) {
          arr[i].prevVx = arr[i].vx;
          arr[i].vx = vLast[i];
          arr[i].prevX = x0[i];
          arr[i].x = xc[i];
          arr[i].oscillating = false;
        }
      } else {
        // Explicit Forward Euler (no subcycling) -> stiff overshoot at large dt!
        state.lastSubsteps = 1;
        const v1 = computeVelocities(x0);
        for (let i = 0; i < n; i++) {
          const rawDx = v1[i] * dtStep;
          const dx = clamp(rawDx, -0.42 * L, 0.42 * L);
          const aRaw = Math.abs(rawDx);
          if (aRaw > maxSubJumpUm) maxSubJumpUm = aRaw;
          const flipped = (arr[i].vx * v1[i] < -0.02) && (aRaw > 0.040);
          const hugeJump = aRaw > 0.078;
          arr[i].oscillating = flipped || hugeJump;
          if (arr[i].oscillating) instab++;
          arr[i].prevVx = arr[i].vx;
          arr[i].vx = v1[i];
          arr[i].prevX = x0[i];
          arr[i].x = wrapCoord(x0[i] + dx);
          dGamma += (b_um / (L * L)) * arr[i].sign * dx;
        }
      }

      state.unstableCount = instab;
      state.lastMaxJumpNm = maxSubJumpUm * 1000;
      state.simTime += dtStep;
      state.gammaP += dGamma;

      // 1. Check opposite-sign annihilation
      let stepAnn = 0;
      const removed = new Set();
      for (let i = 0; i < arr.length; i++) {
        if (removed.has(i)) continue;
        for (let j = i + 1; j < arr.length; j++) {
          if (removed.has(j)) continue;
          if (arr[i].sign === arr[j].sign) continue;
          if (arr[i].plane !== arr[j].plane) continue;
          const dx = minImg(arr[i].x - arr[j].x);
          if (Math.abs(dx) < rCapture) {
            removed.add(i);
            removed.add(j);
            const mx = wrapCoord(arr[j].x + 0.5 * dx);
            state.flashes.push({ x: mx, y: arr[i].y, t: 0, kind: 'ann' });
            state.annCount++;
            stepAnn++;
            break;
          }
        }
      }
      if (removed.size > 0) {
        const nextArr = [];
        for (let i = 0; i < arr.length; i++) {
          if (!removed.has(i)) nextArr.push(arr[i]);
        }
        state.dislocs = nextArr;
      }

      // 2. Check Frank-Read dipole nucleation from sources
      let stepNuc = 0;
      for (let s = 0; s < state.sources.length; s++) {
        const src = state.sources[s];
        const tauLoc = evalStressAt(src.x, src.y, -1);
        if (Math.abs(tauLoc) >= tauNuc && state.dislocs.length <= 54) {
          src.timer += dtStep;
          if (src.timer >= tNucHold) {
            // Ensure source zone is clear
            let blocked = false;
            for (let k = 0; k < state.dislocs.length; k++) {
              const dk = state.dislocs[k];
              if (dk.plane === src.plane && Math.abs(minImg(dk.x - src.x)) < 0.085) {
                blocked = true;
                break;
              }
            }
            if (!blocked) {
              const dir = tauLoc >= 0 ? 1 : -1;
              const halfSep = 0.058;
              const xp = wrapCoord(src.x + dir * halfSep);
              const xm = wrapCoord(src.x - dir * halfSep);
              state.dislocs.push({
                id: state.nextId++,
                x: xp,
                prevX: xp,
                y: src.y,
                plane: src.plane,
                sign: 1,
                vx: 0, prevVx: 0, oscillating: false
              });
              state.dislocs.push({
                id: state.nextId++,
                x: xm,
                prevX: xm,
                y: src.y,
                plane: src.plane,
                sign: -1,
                vx: 0, prevVx: 0, oscillating: false
              });
              state.flashes.push({ x: src.x, y: src.y, t: 0, kind: 'nuc' });
              state.nucCount++;
              stepNuc++;
              src.timer = 0;
            }
          }
        } else {
          src.timer = Math.max(0, src.timer - dtStep * 0.5);
        }
      }

      // Record time series
      state.history.push({
        t: state.simTime,
        gammaP: state.gammaP,
        nd: state.dislocs.length,
        maxJumpNm: state.lastMaxJumpNm,
        hadNuc: stepNuc,
        hadAnn: stepAnn
      });
      if (state.history.length > 260) {
        state.history.shift();
      }
    }

    // DOM shell
    const shell = el('div', 'lab-shell');
    const toolbar = el('div', 'lab-toolbar');
    const pillGroup = el('div', 'lab-pill-group');
    const btnHeun = el('button', 'lab-pill' + (state.integrator === 'heun' ? ' is-active' : ''), 'Adaptive Heun');
    const btnEuler = el('button', 'lab-pill' + (state.integrator === 'euler' ? ' is-active' : ''), 'Forward Euler');
    const btnPlay = el('button', 'lab-pill is-active', 'Pause');
    const btnReset = el('button', 'lab-pill', 'Reset');
    btnHeun.type = 'button';
    btnEuler.type = 'button';
    btnPlay.type = 'button';
    btnReset.type = 'button';
    if (state.focusMode === 'integrator') {
      pillGroup.appendChild(btnEuler);
      pillGroup.appendChild(btnHeun);
    } else {
      pillGroup.appendChild(btnHeun);
      pillGroup.appendChild(btnEuler);
    }
    pillGroup.appendChild(btnPlay);
    pillGroup.appendChild(btnReset);

    const badge = el('span', 'lab-badge-status', 'Stable · Heun');
    toolbar.appendChild(pillGroup);
    toolbar.appendChild(badge);

    const stage = el('div', 'lab-stage');
    const canvas = el('canvas', 'lab-canvas');
    canvas.style.cursor = 'default';
    stage.appendChild(canvas);

    const readouts = el('div', 'lab-readout-row');
    const rNd = createReadoutChip('Active N_d', '28');
    const rGamma = createReadoutChip('Plastic γ_p', '0.000%');
    const rEvents = createReadoutChip('Nuc / Ann', '0 / 0');
    const rNuc = createReadoutChip('Nucleations', '0');
    const rAnn = createReadoutChip('Annihilations', '0');
    const rSub = createReadoutChip('Substeps', '1');
    const rJump = createReadoutChip('Max |Δx_{sub}|', '0 nm');
    const rOsc = createReadoutChip('Overshoot Nodes', '0');

    if (state.focusMode === 'integrator') {
      readouts.appendChild(rSub.chip);
      readouts.appendChild(rJump.chip);
      readouts.appendChild(rOsc.chip);
      readouts.appendChild(rGamma.chip);
    } else if (state.focusMode === 'topology') {
      readouts.appendChild(rNd.chip);
      readouts.appendChild(rNuc.chip);
      readouts.appendChild(rAnn.chip);
      readouts.appendChild(rGamma.chip);
    } else {
      readouts.appendChild(rNd.chip);
      readouts.appendChild(rGamma.chip);
      readouts.appendChild(rEvents.chip);
      readouts.appendChild(rSub.chip);
    }

    const controls = el('div', 'lab-controls-grid');
    const slTau = createSliderControl('Applied stress τ', {
      min: 0, max: 120, step: 2, value: state.tauExt,
      format: function (v) { return Math.round(v) + ' MPa'; }
    }, function (v) {
      pauseAuto(api);
      state.tauExt = v;
    });

    const slDt = createSliderControl('Timestep Δt / Δt_c', {
      min: 0.10, max: 2.00, step: 0.05, value: state.dtSim,
      format: function (v) { return v.toFixed(2) + '×'; }
    }, function (v) {
      pauseAuto(api);
      state.dtSim = v;
      updateReadouts();
    });

    if (state.focusMode === 'integrator') {
      controls.appendChild(slDt.wrap);
      controls.appendChild(slTau.wrap);
    } else {
      controls.appendChild(slTau.wrap);
      controls.appendChild(slDt.wrap);
    }

    shell.appendChild(toolbar);
    shell.appendChild(stage);
    shell.appendChild(readouts);
    shell.appendChild(controls);
    mountEl.innerHTML = '';
    mountEl.appendChild(shell);

    function updateReadouts() {
      rNd.valEl.textContent = String(state.dislocs.length);
      rGamma.valEl.textContent = (state.gammaP * 100).toFixed(3) + '%';
      rEvents.valEl.textContent = state.nucCount + ' / ' + state.annCount;
      rNuc.valEl.textContent = '+' + state.nucCount + ' pairs';
      rAnn.valEl.textContent = '-' + state.annCount + ' pairs';
      rSub.valEl.textContent = String(state.lastSubsteps);
      rJump.valEl.textContent = Math.round(state.lastMaxJumpNm) + ' nm';
      rOsc.valEl.textContent = String(state.unstableCount);

      if (state.integrator === 'euler' && (state.unstableCount > 0 || state.dtSim >= 1.0)) {
        setStatusBadge(badge, 'Stiff Instability · Euler Overshoot', 'danger');
      } else if (state.integrator === 'heun') {
        if (state.focusMode === 'topology') {
          setStatusBadge(badge, 'Active Topology · ' + state.nucCount + ' nuc / ' + state.annCount + ' ann', 'safe');
        } else {
          setStatusBadge(badge, 'Stable · Heun (' + state.lastSubsteps + ' sub)', 'safe');
        }
      } else {
        setStatusBadge(badge, 'Explicit Euler · Δt = ' + state.dtSim.toFixed(2) + ' Δt_c', 'warn');
      }
    }

    function draw() {
      const fit = fitCanvas(canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      fillStageBg(ctx, w, h, pal);

      const compact = w < 460;
      const padL = compact ? 10 : 16;
      const padR = compact ? 10 : 16;
      const padT = compact ? 32 : 34;
      const padB = 34;
      const availH = Math.max(140, h - padT - padB);

      let box, rightX, rightW;
      if (compact) {
        const boxSide = Math.max(92, Math.min(Math.floor(w * 0.39), availH - 54));
        box = { x: padL, y: padT + 4, w: boxSide, h: boxSide };
        rightX = padL + boxSide + 64;
        rightW = Math.max(92, w - rightX - padR);
      } else {
        const gap = 24;
        const availW = Math.max(240, w - padL - padR - gap);
        const leftW = Math.floor(availW * 0.54);
        const boxSide = Math.min(leftW, availH);
        box = {
          x: padL + Math.floor((leftW - boxSide) * 0.5),
          y: padT + Math.floor((availH - boxSide) * 0.5),
          w: boxSide,
          h: boxSide
        };
        rightX = padL + leftW + gap + 56;
        rightW = Math.max(110, w - rightX - padR);
      }

      const chartGap = 34;
      const chH = Math.max(54, Math.floor((availH - chartGap) * 0.5));
      const cTop = { x: rightX, y: padT, w: rightW, h: chH };
      const cBot = { x: rightX, y: padT + chH + chartGap, w: rightW, h: availH - chH - chartGap };

      /* --- Left: 2D Periodic Slip-Plane Box --- */
      drawPlotFrame(ctx, box, pal, true);

      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x + 1, box.y + 1, box.w - 2, box.h - 2);
      ctx.clip();

      // Slip planes
      ctx.strokeStyle = withAlpha(pal.axis, 0.35);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      for (let p = 0; p < nPlanes; p++) {
        const sy = box.y + (planeY(p) / L) * box.h;
        ctx.beginPath();
        ctx.moveTo(box.x + 1, sy);
        ctx.lineTo(box.x + box.w - 1, sy);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Obstacles (small solid amber squares)
      for (let i = 0; i < state.obstacles.length; i++) {
        const ob = state.obstacles[i];
        const ox = box.x + (ob.x / L) * box.w;
        const oy = box.y + (ob.y / L) * box.h;
        ctx.fillStyle = pal.amber;
        ctx.fillRect(ox - 4, oy - 4, 8, 8);
      }

      // Frank-Read sources (hollow teal brackets)
      for (let i = 0; i < state.sources.length; i++) {
        const sr = state.sources[i];
        const sx = box.x + (sr.x / L) * box.w;
        const sy = box.y + (sr.y / L) * box.h;
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = state.focusMode === 'topology' ? 2.2 : 1.8;
        ctx.strokeRect(sx - 6, sy - 6, 12, 12);
      }

      // Annihilation / Nucleation flash rings
      const topoEmphasis = state.focusMode === 'topology';
      for (let f = 0; f < state.flashes.length; f++) {
        const fl = state.flashes[f];
        const fx = box.x + (fl.x / L) * box.w;
        const fy = box.y + (fl.y / L) * box.h;
        const alpha = clamp(1 - fl.t / 0.55, 0, 1);
        const rad = 5 + fl.t * (topoEmphasis ? 38 : 30);
        const fCol = fl.kind === 'nuc' ? pal.teal : pal.cardinal;
        ctx.strokeStyle = withAlpha(fCol, alpha);
        ctx.lineWidth = topoEmphasis ? 2.4 : 2.0;
        ctx.beginPath();
        ctx.arc(fx, fy, rad, 0, Math.PI * 2);
        ctx.stroke();

        if (topoEmphasis) {
          // Inner secondary ring + crisp burst marker (+ for nucleation, x for annihilation)
          ctx.strokeStyle = withAlpha(fCol, alpha * 0.55);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(fx, fy, rad * 0.55, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = withAlpha(fCol, alpha);
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          if (fl.kind === 'nuc') {
            ctx.moveTo(fx - 5, fy);
            ctx.lineTo(fx + 5, fy);
            ctx.moveTo(fx, fy - 5);
            ctx.lineTo(fx, fy + 5);
          } else {
            ctx.moveTo(fx - 4.5, fy - 4.5);
            ctx.lineTo(fx + 4.5, fy + 4.5);
            ctx.moveTo(fx + 4.5, fy - 4.5);
            ctx.lineTo(fx - 4.5, fy + 4.5);
          }
          ctx.stroke();
        }
      }

      // Dislocations (⊥ cardinal, ⊤ blue)
      for (let i = 0; i < state.dislocs.length; i++) {
        const d = state.dislocs[i];
        const dx = box.x + (d.x / L) * box.w;
        const dy = box.y + (d.y / L) * box.h;
        if (d.oscillating) {
          const stepDx = minImg(d.x - d.prevX);
          if (Math.abs(stepDx) < 0.45 * L) {
            const pxPrev = box.x + (wrapCoord(d.x - stepDx) / L) * box.w;
            if (Math.abs(dx - pxPrev) < box.w * 0.45) {
              ctx.strokeStyle = withAlpha(pal.cardinal, 0.72);
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(pxPrev, dy);
              ctx.lineTo(dx, dy);
              ctx.stroke();
            }
          }
          ctx.fillStyle = pal.cardinalSoft;
          ctx.beginPath();
          ctx.arc(dx, dy, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        drawDislocSymbol(ctx, dx, dy, d.sign, d.sign > 0 ? pal.cardinal : pal.blue, 6.5, false);
      }

      ctx.restore(); // end box clip

      // Left title & legend
      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const boxTitle = compact ? '2D Glide Box (2 μm)' : 'Periodic 2D Glide Box (L = 2 μm)';
      drawFittedText(ctx, boxTitle, box.x, box.y - 8, Math.max(90, box.w + (compact ? 12 : 40)));

      setFont(ctx, 15, false, 500);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const simLeg = [
        { col: pal.cardinal, txt: '⊥ +b' },
        { col: pal.blue, txt: '⊤ -b' },
        { col: pal.amber, txt: '■ Pin' },
        { col: pal.teal, txt: '□ Src' }
      ];
      if (box.w < 190) {
        const colW = Math.floor(box.w * 0.5);
        for (let i = 0; i < simLeg.length; i++) {
          const row = i >> 1;
          const col = i & 1;
          ctx.fillStyle = simLeg[i].col;
          drawFittedText(ctx, simLeg[i].txt, box.x + col * colW, box.y + box.h + 18 + row * 22, colW - 4);
        }
      } else {
        const legY = box.y + box.h + 18;
        const legGap = box.w < 215 ? 8 : 14;
        let slx = box.x;
        for (let i = 0; i < simLeg.length; i++) {
          ctx.fillStyle = simLeg[i].col;
          ctx.fillText(simLeg[i].txt, slx, legY);
          slx += ctx.measureText(simLeg[i].txt).width + legGap;
        }
      }

      const hist = state.history;

      function drawGammaChart(rect) {
        drawPlotFrame(ctx, rect, pal, true);
        setFont(ctx, 15, false, 500);
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        const gTitle = compact ? 'Shear γp(t)' : 'Plastic Shear γp(t)';
        drawFittedText(ctx, gTitle, rect.x, rect.y - 7, Math.max(60, w - rect.x - 8));

        if (hist.length > 1) {
          let maxG = 0.0005;
          let minG = 0;
          for (let i = 0; i < hist.length; i++) {
            if (hist[i].gammaP > maxG) maxG = hist[i].gammaP;
            if (hist[i].gammaP < minG) minG = hist[i].gammaP;
          }
          const spanG = Math.max(1e-5, maxG - minG);

          ctx.strokeStyle = pal.teal;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i < hist.length; i++) {
            const px = rect.x + (i / Math.max(1, hist.length - 1)) * rect.w;
            const py = rect.y + rect.h - 6 - ((hist[i].gammaP - minG) / spanG) * (rect.h - 14);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          setFont(ctx, 15, true, 500);
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'top';
          ctx.fillText((maxG * 100).toFixed(2) + '%', rect.x - 6, rect.y);
          ctx.textBaseline = 'bottom';
          ctx.fillText((minG * 100).toFixed(2) + '%', rect.x - 6, rect.y + rect.h);
        }
      }

      if (state.focusMode === 'integrator') {
        /* --- Integrator Focus Top: Max Substep Jump |Δx| vs Cap Δr_max --- */
        drawPlotFrame(ctx, cTop, pal, true);
        setFont(ctx, 15, false, 500);
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        const jTitle = compact ? 'Max |Δx| [nm]' : 'Max Substep |Δx| [nm]';
        drawFittedText(ctx, jTitle, cTop.x, cTop.y - 7, Math.max(60, w - cTop.x - 8));

        const capNm = drMaxUm * 1000;
        let maxNm = 120;
        for (let i = 0; i < hist.length; i++) {
          if (hist[i].maxJumpNm * 1.12 > maxNm) maxNm = hist[i].maxJumpNm * 1.12;
        }
        maxNm = Math.ceil(maxNm / 40) * 40;

        // Stability cap dashed horizontal line Δr_max = 28 nm
        const yCap = cTop.y + cTop.h - clamp(capNm / maxNm, 0, 1) * (cTop.h - 10) - 4;
        ctx.save();
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(cTop.x + 1, yCap);
        ctx.lineTo(cTop.x + cTop.w - 1, yCap);
        ctx.stroke();
        ctx.restore();

        if (hist.length > 1) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(cTop.x + 1, cTop.y + 1, cTop.w - 2, cTop.h - 2);
          ctx.clip();
          for (let i = 1; i < hist.length; i++) {
            const x1 = cTop.x + ((i - 1) / Math.max(1, hist.length - 1)) * cTop.w;
            const y1 = cTop.y + cTop.h - 4 - clamp(hist[i - 1].maxJumpNm / maxNm, 0, 1) * (cTop.h - 10);
            const x2 = cTop.x + (i / Math.max(1, hist.length - 1)) * cTop.w;
            const y2 = cTop.y + cTop.h - 4 - clamp(hist[i].maxJumpNm / maxNm, 0, 1) * (cTop.h - 10);
            ctx.strokeStyle = hist[i].maxJumpNm > capNm * 1.35 ? pal.cardinal : pal.teal;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
          ctx.restore();
        }

        if (cTop.w >= 135) {
          setFont(ctx, 15, true, 500);
          ctx.fillStyle = pal.teal;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
          ctx.fillText('Δrmax 28', cTop.x + cTop.w - 6, Math.max(cTop.y + 18, yCap - 3));
        }

        setFont(ctx, 15, true, 500);
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(String(Math.round(maxNm)), cTop.x - 6, cTop.y);
        ctx.textBaseline = 'bottom';
        ctx.fillText('0', cTop.x - 6, cTop.y + cTop.h);

        /* --- Integrator Focus Bottom: Plastic Shear γp(t) --- */
        drawGammaChart(cBot);
        setFont(ctx, 15, true, 500);
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('t = ' + state.simTime.toFixed(1) + ' ns', cBot.x + cBot.w * 0.5, cBot.y + cBot.h + 6);
      } else {
        /* --- Standard / Topology Focus Top: Plastic Shear γp(t) --- */
        drawGammaChart(cTop);

        /* --- Standard / Topology Focus Bottom: Dislocation Count Nd(t) --- */
        drawPlotFrame(ctx, cBot, pal, true);
        setFont(ctx, 15, false, 500);
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        const ndTitle = compact ? 'Count Nd(t)' : 'Dislocation Count Nd(t)';
        drawFittedText(ctx, ndTitle, cBot.x, cBot.y - 7, Math.max(60, w - cBot.x - 8));

        const ndMin = 0;
        const ndMax = 60;
        // Dashed initial count N_0 = 28
        const y28 = cBot.y + cBot.h - ((28 - ndMin) / (ndMax - ndMin)) * cBot.h;
        ctx.strokeStyle = withAlpha(pal.axis, 0.45);
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cBot.x + 1, y28);
        ctx.lineTo(cBot.x + cBot.w - 1, y28);
        ctx.stroke();
        ctx.setLineDash([]);

        if (hist.length > 1) {
          // Topology event markers along bottom edge (teal = nucleation, cardinal = annihilation)
          if (topoEmphasis) {
            for (let i = 0; i < hist.length; i++) {
              const px = cBot.x + (i / Math.max(1, hist.length - 1)) * cBot.w;
              if (hist[i].hadNuc > 0) {
                ctx.strokeStyle = pal.teal;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(px, cBot.y + cBot.h - 1);
                ctx.lineTo(px, cBot.y + cBot.h - 11);
                ctx.stroke();
              }
              if (hist[i].hadAnn > 0) {
                ctx.strokeStyle = pal.cardinal;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.moveTo(px, cBot.y + 1);
                ctx.lineTo(px, cBot.y + 11);
                ctx.stroke();
              }
            }
          }

          ctx.strokeStyle = pal.amber;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i < hist.length; i++) {
            const px = cBot.x + (i / Math.max(1, hist.length - 1)) * cBot.w;
            const py = cBot.y + cBot.h - clamp((hist[i].nd - ndMin) / (ndMax - ndMin), 0, 1) * cBot.h;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }

        setFont(ctx, 15, true, 500);
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText('60', cBot.x - 6, cBot.y);
        ctx.textBaseline = 'bottom';
        ctx.fillText('0', cBot.x - 6, cBot.y + cBot.h);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('t = ' + state.simTime.toFixed(1) + ' ns', cBot.x + cBot.w * 0.5, cBot.y + cBot.h + 6);
      }
    }

    function setIntegrator(mode) {
      pauseAuto(api);
      state.integrator = mode;
      btnHeun.classList.toggle('is-active', mode === 'heun');
      btnEuler.classList.toggle('is-active', mode === 'euler');
      updateReadouts();
      draw();
    }

    bag.on(btnHeun, 'click', function () { setIntegrator('heun'); });
    bag.on(btnEuler, 'click', function () { setIntegrator('euler'); });
    bag.on(btnPlay, 'click', function () {
      pauseAuto(api);
      state.running = !state.running;
      btnPlay.textContent = state.running ? 'Pause' : 'Play';
      btnPlay.classList.toggle('is-active', state.running);
    });
    bag.on(btnReset, 'click', function () {
      pauseAuto(api);
      resetSim();
      draw();
    });
    bag.on(slTau.input, 'input', slTau.handler);
    bag.on(slDt.input, 'input', slDt.handler);

    let accum = 0;
    bag.loop(api, function (dt) {
      if (!isSlideActive(api)) return;
      for (let i = state.flashes.length - 1; i >= 0; i--) {
        state.flashes[i].t += dt;
        if (state.flashes[i].t > 0.55) state.flashes.splice(i, 1);
      }
      if (state.running) {
        accum += dt;
        // Pace physical steps smoothly at ~18 steps/sec
        const stepInterval = 0.055;
        if (accum >= stepInterval) {
          accum = Math.min(accum - stepInterval, stepInterval);
          advanceStep(state.dtSim);
          updateReadouts();
        }
      }
      draw();
    });

    bag.observe(stage, draw);
    resetSim();
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      destroy: function () {
        bag.clear();
        mountEl.innerHTML = '';
      }
    };
  });

  /* ==========================================================================
   * LAB 4: image-stress-lab (Free Surfaces, Coatings & Image Forces)
   * ========================================================================== */

  DECK.registerLab('image-stress-lab', function (mountEl, api, opts) {
    const o = opts || (api && api.opts) || {};
    const bag = createBag();

    const mu1 = 48; // GPa (Cu)
    const nu = 0.34;
    const b_nm = 0.256;

    const BOUNDARIES = {
      free: { label: 'Free Surface (μ_2=0)', muRatio: 0.0 },
      stiff: { label: 'Stiff Coating (μ_2=2.5μ_1)', muRatio: 2.5 },
      compliant: { label: 'Compliant (μ_2=0.3μ_1)', muRatio: 0.3 }
    };

    const initBC = (o.initialBoundary && BOUNDARIES[o.initialBoundary]) ? o.initialBoundary : 'free';
    const lockBoundary = Boolean(o.lockBoundary);
    const initType = (o.initialType === 'edge' || o.initialType === 'screw') ? o.initialType : 'screw';
    const initD = (typeof o.initialD === 'number' && isFinite(o.initialD)) ? clamp(o.initialD, 3, 40) : 14.0;
    const initImg = o.initialImageOn !== undefined ? Boolean(o.initialImageOn) : true;

    const state = {
      bc: initBC,      // 'free' | 'stiff' | 'compliant'
      type: initType,  // 'screw' | 'edge'
      imageOn: initImg,
      dOverB: initD,   // [3, 40]
      dragging: false
    };

    // Offscreen canvas for fast heatmap rendering
    const offCanvas = document.createElement('canvas');
    const nx = 96;
    const ny = 84;
    offCanvas.width = nx;
    offCanvas.height = ny;
    const offCtx = offCanvas.getContext('2d');
    const imgData = offCtx.createImageData(nx, ny);

    // DOM shell
    const shell = el('div', 'lab-shell');
    const toolbar = el('div', 'lab-toolbar');

    const pillBC = el('div', 'lab-pill-group');
    const btnFree = el('button', 'lab-pill' + (state.bc === 'free' ? ' is-active' : ''), 'Free Surface (μ_2=0)');
    const btnStiff = el('button', 'lab-pill' + (state.bc === 'stiff' ? ' is-active' : ''), 'Stiff (2.5μ_1)');
    const btnComp = el('button', 'lab-pill' + (state.bc === 'compliant' ? ' is-active' : ''), 'Compliant (0.3μ_1)');
    btnFree.type = btnStiff.type = btnComp.type = 'button';
    pillBC.appendChild(btnFree);
    pillBC.appendChild(btnStiff);
    pillBC.appendChild(btnComp);

    const pillRight = el('div', 'lab-pill-group');
    const btnScrew = el('button', 'lab-pill' + (state.type === 'screw' ? ' is-active' : ''), 'Screw');
    const btnEdge = el('button', 'lab-pill' + (state.type === 'edge' ? ' is-active' : ''), 'Edge');
    const btnImg = el('button', 'lab-pill' + (state.imageOn ? ' is-active' : ''), state.imageOn ? 'Image: ON' : 'Image: OFF');
    btnScrew.type = btnEdge.type = btnImg.type = 'button';
    pillRight.appendChild(btnScrew);
    pillRight.appendChild(btnEdge);
    pillRight.appendChild(btnImg);

    const badge = el('span', 'lab-badge-status', 'BC Satisfied · t(0,y) = 0');
    if (!lockBoundary) {
      toolbar.appendChild(pillBC);
    }
    toolbar.appendChild(pillRight);
    toolbar.appendChild(badge);

    const stage = el('div', 'lab-stage');
    const canvas = el('canvas', 'lab-canvas');
    canvas.style.cursor = 'ew-resize';
    stage.appendChild(canvas);

    const readouts = el('div', 'lab-readout-row');
    const rK = createReadoutChip('Reflection K', '-1.000');
    const rDist = createReadoutChip('Distance d', '14.0 b');
    const rForce = createReadoutChip('Image Force f_{img}', '0.00 N/m');
    const rTrac = createReadoutChip('Max |t(0,y)|', '0.0 MPa');
    readouts.appendChild(rK.chip);
    readouts.appendChild(rDist.chip);
    readouts.appendChild(rForce.chip);
    readouts.appendChild(rTrac.chip);

    const controls = el('div', 'lab-controls-grid');
    const slDist = createSliderControl('Distance from interface d / b (or drag dislocation)', {
      min: 3, max: 40, step: 0.5, value: state.dOverB,
      format: function (v) { return v.toFixed(1) + ' b (' + (v * b_nm).toFixed(2) + ' nm)'; }
    }, function (v) {
      pauseAuto(api);
      state.dOverB = v;
      updateReadouts();
      draw();
    });
    controls.appendChild(slDist.wrap);

    shell.appendChild(toolbar);
    shell.appendChild(stage);
    shell.appendChild(readouts);
    shell.appendChild(controls);
    mountEl.innerHTML = '';
    mountEl.appendChild(shell);

    function getK() {
      const r = BOUNDARIES[state.bc].muRatio;
      return (r - 1) / (r + 1);
    }

    // Exact shear stress (in dimensionless units of D_scale = mu1 / (2*pi) for screw, mu1 / (2*pi*(1-nu)) for edge)
    // Coordinates x, y, d are in units of b!
    function evalShearField(x, y, d, K, type, imageOn) {
      const core2 = 2.2; // core regularization in b^2
      const dxp = x - d;
      const rp2 = dxp * dxp + y * y + core2;

      if (type === 'screw') {
        // sigma_xz / (mu1 / 2pi) = -y / rp^2 - K * y / rm^2
        let s = -y / rp2;
        if (imageOn) {
          const dxm = x + d;
          const rm2 = dxm * dxm + y * y + core2;
          s += -K * (y / rm2);
        }
        return s;
      }
      // Edge dislocation b = (b, 0), exact Head (1953) field for sigma_xy / D:
      // Real: dxp*(dxp^2 - y^2) / rp^4
      let s = (dxp * (dxp * dxp - y * y)) / (rp2 * rp2);
      if (imageOn) {
        const X = x + d;
        const rm2 = X * X + y * y + core2;
        const rm4 = rm2 * rm2;
        const rm6 = rm4 * rm2;
        const imgS = -(X * (X * X - y * y)) / rm4;
        const headCorr = 2 * d * ((X * X - y * y) / rm4 - (2 * x * X * (X * X - 3 * y * y)) / rm6);
        // Scale image + Head biharmonic correction by (-K)
        // K = -1 (free surface): -K = +1 -> exact zero traction at x = 0!
        // K = 0 (homogeneous): -K = 0 -> infinite medium!
        s += (-K) * (imgS + headCorr);
      }
      return s;
    }

    // Boundary shear traction component at x = 0 in MPa
    function evalInterfaceTractionMPa(y, d, K, type, imageOn) {
      const D_GPa = (type === 'screw') ? (mu1 / (2 * Math.PI)) : (mu1 / (2 * Math.PI * (1 - nu)));
      const sDim = evalShearField(0, y, d, K, type, imageOn);
      // Note: at x = 0, core regularization in real and image cancels identically!
      return sDim * D_GPa * 1000; // GPa -> MPa
    }

    function computeImageForceNm() {
      const K = getK();
      const d_m = state.dOverB * b_nm * 1e-9;
      const b_m = b_nm * 1e-9;
      const mu1_Pa = mu1 * 1e9;
      if (state.type === 'screw') {
        return K * (mu1_Pa * b_m * b_m) / (4 * Math.PI * d_m);
      }
      return K * (mu1_Pa * b_m * b_m) / (4 * Math.PI * (1 - nu) * d_m);
    }

    function updateReadouts() {
      const K = getK();
      const fNm = computeImageForceNm();
      rK.valEl.textContent = (K >= 0 ? '+' : '') + K.toFixed(3);
      rDist.valEl.textContent = state.dOverB.toFixed(1) + ' b';
      const sense = K < 0 ? 'Attractive' : 'Repulsive';
      rForce.valEl.textContent = (fNm >= 0 ? '+' : '') + fNm.toFixed(3) + ' N/m (' + sense + ')';

      // Evaluate max |t(0, y)| along interface y in [-35, 35] b
      let maxT = 0;
      for (let k = -40; k <= 40; k++) {
        const y = k * 0.9;
        const tv = Math.abs(evalInterfaceTractionMPa(y, state.dOverB, K, state.type, state.imageOn));
        if (tv > maxT) maxT = tv;
      }
      rTrac.valEl.textContent = maxT < 0.05 ? '0.0 MPa' : maxT.toFixed(1) + ' MPa';

      if (!state.imageOn) {
        setStatusBadge(badge, 'Traction Violated (Image OFF)', 'danger');
      } else if (state.bc === 'free') {
        setStatusBadge(badge, 'Free Surface · t(0,y) ≡ 0', 'safe');
      } else if (state.bc === 'stiff') {
        setStatusBadge(badge, 'Stiff Coating · Repulsive f_{img} > 0', 'warn');
      } else {
        setStatusBadge(badge, 'Compliant Coating · Attractive f_{img} < 0', 'info');
      }
    }

    function getGeom(w, h) {
      const padL = 16;
      const padR = 16;
      const padT = 36;
      const padB = 34;
      const plot = { x: padL, y: padT, w: Math.max(200, w - padL - padR), h: Math.max(120, h - padT - padB) };
      // World x in [-44, 48] b; y in [-34, 34] b; interface at x = 0 (~47.8% across or 42%)
      const xMin = -44;
      const xMax = 48;
      const yMax = 34;
      const ifaceX = plot.x + ((0 - xMin) / (xMax - xMin)) * plot.w;
      return {
        plot: plot,
        xMin: xMin,
        xMax: xMax,
        yMax: yMax,
        ifaceX: ifaceX,
        toX: function (wx) { return plot.x + ((wx - xMin) / (xMax - xMin)) * plot.w; },
        toY: function (wy) { return plot.y + plot.h * 0.5 - (wy / yMax) * (plot.h * 0.5); },
        fromX: function (px) { return xMin + ((px - plot.x) / plot.w) * (xMax - xMin); }
      };
    }

    function draw() {
      const fit = fitCanvas(canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);
      const isLight = pal.theme === 'light';
      const K = getK();

      fillStageBg(ctx, w, h, pal);
      const g = getGeom(w, h);
      const pr = g.plot;

      drawPlotFrame(ctx, pr, pal, true);

      // 1. Render 2D shear stress heatmap in right half-space x > 0
      const data = imgData.data;
      const vmax = state.type === 'screw' ? 0.14 : 0.16;
      for (let j = 0; j < ny; j++) {
        const wy = g.yMax * (1 - 2 * (j + 0.5) / ny);
        for (let i = 0; i < nx; i++) {
          const wx = (i + 0.5) / nx * g.xMax;
          const s = evalShearField(wx, wy, state.dOverB, K, state.type, state.imageOn);
          const norm = Math.tanh(s / vmax);
          const rgb = divergingRgb(norm, isLight);
          const idx = (j * nx + i) * 4;
          data[idx] = rgb[0];
          data[idx + 1] = rgb[1];
          data[idx + 2] = rgb[2];
          data[idx + 3] = 255;
        }
      }
      offCtx.putImageData(imgData, 0, 0);

      ctx.save();
      ctx.beginPath();
      ctx.rect(pr.x + 1, pr.y + 1, pr.w - 2, pr.h - 2);
      ctx.clip();

      // Left region (x < 0): vacuum or coating hatch
      const leftW = g.ifaceX - pr.x;
      ctx.fillStyle = state.bc === 'free' ? pal.bg : pal.surface2;
      ctx.fillRect(pr.x, pr.y, leftW, pr.h);

      if (state.bc === 'stiff') {
        ctx.strokeStyle = withAlpha(pal.amber, 0.25);
        ctx.lineWidth = 1;
        for (let d = -pr.h; d < leftW + pr.h; d += 12) {
          ctx.beginPath();
          ctx.moveTo(pr.x + d, pr.y);
          ctx.lineTo(pr.x + d - pr.h, pr.y + pr.h);
          ctx.stroke();
        }
      } else if (state.bc === 'compliant') {
        ctx.fillStyle = withAlpha(pal.blue, 0.22);
        for (let yy = pr.y + 8; yy < pr.y + pr.h; yy += 14) {
          for (let xx = pr.x + 8; xx < g.ifaceX - 4; xx += 14) {
            ctx.fillRect(xx, yy, 2, 2);
          }
        }
      }

      // Draw heatmap on right crystal (x > 0)
      ctx.drawImage(offCanvas, g.ifaceX, pr.y + 1, pr.x + pr.w - g.ifaceX - 1, pr.h - 2);

      // Horizontal glide plane dashed line y = 0
      const y0 = g.toY(0);
      ctx.strokeStyle = withAlpha(pal.text, 0.35);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pr.x, y0);
      ctx.lineTo(pr.x + pr.w, y0);
      ctx.stroke();
      ctx.setLineDash([]);

      // Interface line x = 0
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(g.ifaceX, pr.y);
      ctx.lineTo(g.ifaceX, pr.y + pr.h);
      ctx.stroke();

      // Live boundary shear traction profile t(x=0, y) plotted along x = 0!
      const tracScalePx = Math.min(90, leftW * 0.42) / 600; // px per MPa
      const tracCol = (!state.imageOn) ? pal.cardinal : (state.bc === 'free' ? pal.teal : pal.amber);
      ctx.save();
      ctx.strokeStyle = tracCol;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      const samples = 80;
      for (let k = 0; k <= samples; k++) {
        const wy = lerp(g.yMax, -g.yMax, k / samples);
        const tv = evalInterfaceTractionMPa(wy, state.dOverB, K, state.type, state.imageOn);
        const px = g.ifaceX + clamp(tv * tracScalePx, -leftW * 0.45, (pr.x + pr.w - g.ifaceX) * 0.35);
        const py = g.toY(wy);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Virtual image dislocation at x = -d (when Image ON)
      if (state.imageOn) {
        const imgX = g.toX(-state.dOverB);
        const imgCol = K < 0 ? pal.blue : pal.cardinal;
        if (state.type === 'screw') {
          ctx.save();
          ctx.strokeStyle = imgCol;
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 2]);
          ctx.beginPath();
          ctx.arc(imgX, y0, 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = imgCol;
          if (K < 0) {
            ctx.beginPath();
            ctx.moveTo(imgX - 4, y0 - 4);
            ctx.lineTo(imgX + 4, y0 + 4);
            ctx.moveTo(imgX + 4, y0 - 4);
            ctx.lineTo(imgX - 4, y0 + 4);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(imgX, y0, 3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else {
          drawDislocSymbol(ctx, imgX, y0, K < 0 ? -1 : 1, imgCol, 8, true);
        }
        const minImgX = pr.x + 74;
        const maxImgX = g.ifaceX - 74;
        const imgLblX = minImgX <= maxImgX ? clamp(imgX, minImgX, maxImgX) : 0.5 * (pr.x + g.ifaceX);
        drawLabelBox(ctx, 'Image (-d, Kb)', imgLblX, y0 + 26, pal, { align: 'center', color: imgCol, px: 15, mono: true });
      }

      // Real dislocation at x = +d
      const realX = g.toX(state.dOverB);
      // Distance bracket between x=0 and x=+d (stay cleanly below top corner badges)
      const brY = Math.max(pr.y + 58, y0 - 34);
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(g.ifaceX + 2, brY);
      ctx.lineTo(realX - 2, brY);
      ctx.moveTo(realX, brY - 4);
      ctx.lineTo(realX, brY + 4);
      ctx.stroke();
      const dLblMin = g.ifaceX + 48;
      const dLblMax = pr.x + pr.w - 48;
      const dLblX = dLblMin <= dLblMax ? clamp(0.5 * (g.ifaceX + realX), dLblMin, dLblMax) : 0.5 * (g.ifaceX + realX);
      drawLabelBox(ctx, 'd = ' + state.dOverB.toFixed(1) + 'b', dLblX, Math.max(pr.y + 44, brY - 14), pal, { align: 'center', px: 15, mono: true });

      // Image force arrow acting on real dislocation
      if (state.imageOn) {
        const fDir = K < 0 ? -1 : 1;
        const fLen = clamp(Math.abs(K) * (320 / Math.max(5, state.dOverB)), 22, 66);
        drawArrow(ctx, realX, y0, realX + fDir * fLen, y0, pal.amber, 2.8, 10);
      }

      // Real dislocation core marker
      if (state.type === 'screw') {
        ctx.fillStyle = pal.surface;
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(realX, y0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pal.cardinal;
        ctx.beginPath();
        ctx.arc(realX, y0, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = withAlpha(pal.surface, 0.85);
        ctx.fillRect(realX - 11, y0 - 12, 22, 18);
        drawDislocSymbol(ctx, realX, y0, 1, pal.text, 8.5, false);
      }

      // Region corner badges (inside clip, crisp non-overlapping across all widths)
      const tightTop = pr.w < 395;
      const leftLabel = state.bc === 'free'
        ? (tightTop ? 'Vacuum (μ₂=0)' : 'Vacuum (μ₂ = 0)')
        : (state.bc === 'stiff'
          ? (tightTop ? 'Coating 2.5μ₁' : 'Coating (μ₂ = 2.5μ₁)')
          : (tightTop ? 'Coating 0.3μ₁' : 'Coating (μ₂ = 0.3μ₁)'));
      const rightLabel = tightTop
        ? ('Crystal ' + (state.type === 'screw' ? 'σxz' : 'σxy'))
        : ('Crystal (μ₁) · ' + (state.type === 'screw' ? 'σxz' : 'σxy'));
      drawLabelBox(ctx, leftLabel, pr.x + 10, pr.y + 18, pal, { align: 'left', px: 15 });
      drawLabelBox(ctx, rightLabel, pr.x + pr.w - 10, pr.y + 18, pal, { align: 'right', px: 15 });

      // Traction curve label near bottom of interface
      const tracLbl = (!state.imageOn) ? 't(0,y) residual ≠ 0' : (state.bc === 'free' ? 't(0,y) = 0' : 'Interface t(0,y)');
      drawLabelBox(ctx, tracLbl, g.ifaceX, pr.y + pr.h - 18, pal, { align: 'center', color: tracCol, px: 15, mono: true });

      ctx.restore(); // end clip

      // Top & bottom axis captions
      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const headTitle = (lockBoundary && state.bc === 'free')
        ? 'Free Surface & Image Stress Field'
        : 'Bi-Material Interface & Image Stress Field';
      ctx.fillText(headTitle, pr.x, pr.y - 8);

      if (pr.w >= 470) {
        setFont(ctx, 15, true, 500);
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.fillText(pr.w >= 590 ? 'Drag dislocation horizontally' : 'Drag horizontally', pr.x + pr.w, pr.y - 8);
      }

      setFont(ctx, 15, true, 500);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(state.bc === 'free' ? 'x = 0 (Free Surface)' : 'x = 0 (Interface)', g.ifaceX, pr.y + pr.h + 8);
    }

    function setBC(bc) {
      pauseAuto(api);
      state.bc = bc;
      btnFree.classList.toggle('is-active', bc === 'free');
      btnStiff.classList.toggle('is-active', bc === 'stiff');
      btnComp.classList.toggle('is-active', bc === 'compliant');
      updateReadouts();
      draw();
    }

    function setType(tp) {
      pauseAuto(api);
      state.type = tp;
      btnScrew.classList.toggle('is-active', tp === 'screw');
      btnEdge.classList.toggle('is-active', tp === 'edge');
      updateReadouts();
      draw();
    }

    bag.on(btnFree, 'click', function () { setBC('free'); });
    bag.on(btnStiff, 'click', function () { setBC('stiff'); });
    bag.on(btnComp, 'click', function () { setBC('compliant'); });
    bag.on(btnScrew, 'click', function () { setType('screw'); });
    bag.on(btnEdge, 'click', function () { setType('edge'); });
    bag.on(btnImg, 'click', function () {
      pauseAuto(api);
      state.imageOn = !state.imageOn;
      btnImg.textContent = state.imageOn ? 'Image: ON' : 'Image: OFF';
      btnImg.classList.toggle('is-active', state.imageOn);
      updateReadouts();
      draw();
    });
    bag.on(slDist.input, 'input', slDist.handler);

    // Direct pointer drag of the real dislocation horizontally
    function updateFromPointer(ev) {
      const fit = fitCanvas(canvas);
      if (!fit.ready) return;
      const g = getGeom(fit.w, fit.h);
      const pt = getPointerPos(canvas, ev);
      const wx = g.fromX(pt.x);
      state.dOverB = clamp(Math.round(wx * 2) * 0.5, 3, 40);
      slDist.setValue(state.dOverB);
      updateReadouts();
      draw();
    }

    bag.on(canvas, 'pointerdown', function (ev) {
      pauseAuto(api);
      state.dragging = true;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      updateFromPointer(ev);
    });
    bag.on(canvas, 'pointermove', function (ev) {
      if (!state.dragging) return;
      updateFromPointer(ev);
    });
    function endDrag(ev) {
      if (!state.dragging) return;
      state.dragging = false;
      try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
    }
    bag.on(canvas, 'pointerup', endDrag);
    bag.on(canvas, 'pointercancel', endDrag);

    bag.observe(stage, draw);
    updateReadouts();
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      destroy: function () {
        bag.clear();
        mountEl.innerHTML = '';
      }
    };
  });

  /* ==========================================================================
   * LAB 5: hardening-lab (Taylor Scaling, Kocks-Mecking & Link-Length Statistics)
   * ========================================================================== */

  DECK.registerLab('hardening-lab', function (mountEl, api, opts) {
    const o = opts || (api && api.opts) || {};
    const bag = createBag();

    // Cu physical constants
    const mu_GPa = 48.0;
    const b_nm = 0.256;
    const mu_b_MPa_m = mu_GPa * 1e3 * (b_nm * 1e-9); // 1.2288e-5 MPa*m
    const tau0 = 12.0; // MPa

    const initMode = (o.initialMode === 'taylor' || o.initialMode === 'km' || o.initialMode === 'links')
      ? o.initialMode
      : 'km';
    const lockMode = Boolean(o.lockMode);

    const state = {
      mode: initMode, // 'taylor' | 'km' | 'links'
      k1_e8: 3.6,     // 10^8 m^-1
      k2: 12.0,       // dimensionless
      alpha: 0.30,    // Taylor factor
      logRho0: 11.5,  // log10(m^-2)
      stressRatio: 0.85, // tau / tau_f
      lBar: 140          // nm
    };

    // DOM shell
    const shell = el('div', 'lab-shell');
    const toolbar = el('div', 'lab-toolbar');
    const pillGroup = el('div', 'lab-pill-group');
    const btnTaylor = el('button', 'lab-pill' + (state.mode === 'taylor' ? ' is-active' : ''), 'Taylor τ(√ρ)');
    const btnKM = el('button', 'lab-pill' + (state.mode === 'km' ? ' is-active' : ''), 'Kocks-Mecking Θ(τ)');
    const btnLinks = el('button', 'lab-pill' + (state.mode === 'links' ? ' is-active' : ''), 'Link-Length P(ℓ)');
    btnTaylor.type = btnKM.type = btnLinks.type = 'button';
    pillGroup.appendChild(btnTaylor);
    pillGroup.appendChild(btnKM);
    pillGroup.appendChild(btnLinks);

    const modeTitleTag = el('span', 'lab-readout-key');
    if (state.mode === 'taylor') {
      modeTitleTag.innerHTML = formatMathHtml('Taylor Forest Hardening · τ_f(ρ) = τ_0 + αμb√ρ');
    } else if (state.mode === 'km') {
      modeTitleTag.innerHTML = formatMathHtml('Kocks-Mecking Evolution · dρ/dγ = k_1√ρ - k_2ρ');
    } else {
      modeTitleTag.innerHTML = formatMathHtml('Link-Length Statistics · Active (2-exp) vs. Inactive (1-exp)');
    }

    const badge = el('span', 'lab-badge-status', 'Voce Saturation Law');
    if (lockMode) {
      toolbar.appendChild(modeTitleTag);
    } else {
      toolbar.appendChild(pillGroup);
    }
    toolbar.appendChild(badge);

    const stage = el('div', 'lab-stage');
    const canvas = el('canvas', 'lab-canvas');
    canvas.style.cursor = 'default';
    stage.appendChild(canvas);

    const readouts = el('div', 'lab-readout-row');
    const r1 = createReadoutChip('τ_{sat}', '0 MPa');
    const r2 = createReadoutChip('ρ_{sat}', '0 m^-2', true);
    const r3 = createReadoutChip('Θ_0', '0 MPa');
    const r4 = createReadoutChip('τ(γ=0.20)', '0 MPa');
    readouts.appendChild(r1.chip);
    readouts.appendChild(r2.chip);
    readouts.appendChild(r3.chip);
    readouts.appendChild(r4.chip);

    // Unified control grid (sliders shown/ordered dynamically per mode)
    const controls = el('div', 'lab-controls-grid');
    const slK1 = createSliderControl('Storage k_1', {
      min: 1.0, max: 8.0, step: 0.1, value: state.k1_e8,
      format: function (v) { return v.toFixed(1) + '×10⁸ m⁻¹'; }
    }, function (v) {
      pauseAuto(api);
      state.k1_e8 = v;
      updateReadouts();
      draw();
    });
    const slK2 = createSliderControl('Recovery k_2', {
      min: 4, max: 30, step: 0.5, value: state.k2,
      format: function (v) { return v.toFixed(1); }
    }, function (v) {
      pauseAuto(api);
      state.k2 = v;
      updateReadouts();
      draw();
    });
    const slAlpha = createSliderControl('Taylor α', {
      min: 0.15, max: 0.50, step: 0.01, value: state.alpha,
      format: function (v) { return v.toFixed(2); }
    }, function (v) {
      pauseAuto(api);
      state.alpha = v;
      updateReadouts();
      draw();
    });
    const slRho0 = createSliderControl('Initial log_{10} ρ_0', {
      min: 10.0, max: 13.0, step: 0.1, value: state.logRho0,
      mathVal: true,
      format: function (v) { return '10^{' + v.toFixed(1) + '}'; }
    }, function (v) {
      pauseAuto(api);
      state.logRho0 = v;
      updateReadouts();
      draw();
    });
    const slStressR = createSliderControl('Resolved stress τ / τ_f', {
      min: 0.20, max: 1.50, step: 0.02, value: state.stressRatio,
      format: function (v) { return v.toFixed(2); }
    }, function (v) {
      pauseAuto(api);
      state.stressRatio = v;
      updateReadouts();
      draw();
    });
    const slLbar = createSliderControl('Mean link length ℓ̄', {
      min: 40, max: 300, step: 5, value: state.lBar,
      format: function (v) { return Math.round(v) + ' nm'; }
    }, function (v) {
      pauseAuto(api);
      state.lBar = v;
      updateReadouts();
      draw();
    });

    controls.appendChild(slK1.wrap);
    controls.appendChild(slK2.wrap);
    controls.appendChild(slAlpha.wrap);
    controls.appendChild(slRho0.wrap);
    controls.appendChild(slStressR.wrap);
    controls.appendChild(slLbar.wrap);

    function syncControlsForMode() {
      const m = state.mode;
      if (m === 'taylor') {
        slAlpha.wrap.style.display = '';
        slAlpha.wrap.style.order = '1';
        slRho0.wrap.style.display = '';
        slRho0.wrap.style.order = '2';
        slK1.wrap.style.display = '';
        slK1.wrap.style.order = '3';
        slK2.wrap.style.display = 'none';
        slStressR.wrap.style.display = 'none';
        slLbar.wrap.style.display = 'none';
      } else if (m === 'km') {
        slK1.wrap.style.display = '';
        slK1.wrap.style.order = '1';
        slK2.wrap.style.display = '';
        slK2.wrap.style.order = '2';
        slAlpha.wrap.style.display = '';
        slAlpha.wrap.style.order = '3';
        slRho0.wrap.style.display = lockMode ? 'none' : '';
        slRho0.wrap.style.order = '4';
        slStressR.wrap.style.display = 'none';
        slLbar.wrap.style.display = 'none';
      } else {
        slK1.wrap.style.display = 'none';
        slK2.wrap.style.display = 'none';
        slAlpha.wrap.style.display = 'none';
        slRho0.wrap.style.display = 'none';
        slStressR.wrap.style.display = '';
        slStressR.wrap.style.order = '1';
        slLbar.wrap.style.display = '';
        slLbar.wrap.style.order = '2';
      }
    }

    shell.appendChild(toolbar);
    shell.appendChild(stage);
    shell.appendChild(readouts);
    shell.appendChild(controls);
    mountEl.innerHTML = '';
    mountEl.appendChild(shell);

    // RK4 integration of Kocks-Mecking ODE
    function integrateKM() {
      const k1 = state.k1_e8 * 1e8;
      const k2 = state.k2;
      const rho0 = Math.pow(10, state.logRho0);
      const gammaMax = 0.35;
      const steps = 240;
      const dg = gammaMax / steps;

      function drho(r) {
        return k1 * Math.sqrt(Math.max(1e6, r)) - k2 * r;
      }

      const pts = [];
      let rho = rho0;
      for (let i = 0; i <= steps; i++) {
        const g = i * dg;
        const sq = Math.sqrt(Math.max(1e6, rho));
        const tau = tau0 + state.alpha * mu_b_MPa_m * sq;
        const dr = drho(rho);
        const theta = (0.5 * state.alpha * mu_b_MPa_m / sq) * dr;
        pts.push({ g: g, rho: rho, sqRho: sq, tau: tau, theta: theta });

        if (i < steps) {
          const r1 = drho(rho);
          const r2 = drho(rho + 0.5 * dg * r1);
          const r3 = drho(rho + 0.5 * dg * r2);
          const r4 = drho(rho + dg * r3);
          rho = Math.max(1e6, rho + (dg / 6) * (r1 + 2 * r2 + 2 * r3 + r4));
        }
      }

      const rhoSat = Math.pow(k1 / k2, 2);
      const tauSat = tau0 + state.alpha * mu_b_MPa_m * (k1 / k2);
      const theta0 = 0.5 * state.alpha * mu_b_MPa_m * k1;
      return { pts: pts, rhoSat: rhoSat, tauSat: tauSat, theta0: theta0 };
    }

    // Link-length double exponential parameters preserving exact mean lBar
    function getLinkParams() {
      const r = state.stressRatio;
      const lBar = state.lBar;
      const lam0 = 1 / lBar;
      const w = clamp(0.42 + 0.24 * Math.tanh(r), 0.42, 0.72);
      const beta = 1 + 3.4 * Math.pow(r, 1.3); // lambda_1 / lambda_2
      const lam2 = (1 - w + w / beta) / lBar;
      const lam1 = beta * lam2;
      return { lBar: lBar, lam0: lam0, lam1: lam1, lam2: lam2, w: w, beta: beta };
    }

    function updateReadouts() {
      if (state.mode === 'taylor') {
        const km = integrateKM();
        const idx15 = Math.round((0.15 / 0.35) * (km.pts.length - 1));
        const pt15 = km.pts[idx15];
        const slopeUm = state.alpha * mu_b_MPa_m * 1e6; // MPa * um
        setMathText(r1.keyEl, 'Initial τ_f(ρ_0)');
        r1.valEl.textContent = km.pts[0].tau.toFixed(1) + ' MPa';
        setMathText(r2.keyEl, 'Stage II Θ_{II}');
        r2.valEl.textContent = km.theta0.toFixed(0) + ' MPa';
        setMathText(r3.keyEl, 'Slope αμb');
        r3.valEl.textContent = slopeUm.toFixed(2) + ' MPa·μm';
        setMathText(r4.keyEl, 'Op. τ(γ=0.15)');
        r4.valEl.textContent = pt15.tau.toFixed(1) + ' MPa';
        setStatusBadge(badge, 'Taylor Scaling · Cu μ=48 GPa', 'safe');
      } else if (state.mode === 'km') {
        const km = integrateKM();
        const idx20 = Math.round((0.20 / 0.35) * (km.pts.length - 1));
        const tau20 = km.pts[idx20].tau;
        setMathText(r1.keyEl, 'Saturation τ_{sat}');
        r1.valEl.textContent = km.tauSat.toFixed(1) + ' MPa';
        setMathText(r2.keyEl, 'Saturation ρ_{sat}');
        setMathText(r2.valEl, formatSci(km.rhoSat) + ' m^-2');
        setMathText(r3.keyEl, 'Stage II Θ_0');
        r3.valEl.textContent = km.theta0.toFixed(0) + ' MPa';
        setMathText(r4.keyEl, 'Flow τ(γ=0.20)');
        r4.valEl.textContent = tau20.toFixed(1) + ' MPa';
        setStatusBadge(badge, 'Voce Saturation · Θ(τ_{sat}) = 0', 'safe');
      } else {
        const lp = getLinkParams();
        setMathText(r1.keyEl, 'Mean ℓ̄');
        r1.valEl.textContent = Math.round(lp.lBar) + ' nm';
        setMathText(r2.keyEl, 'Short 1/λ_1');
        r2.valEl.textContent = (1 / lp.lam1).toFixed(0) + ' nm';
        setMathText(r3.keyEl, 'Long 1/λ_2');
        r3.valEl.textContent = (1 / lp.lam2).toFixed(0) + ' nm';
        setMathText(r4.keyEl, 'Contrast λ_1/λ_2');
        r4.valEl.textContent = lp.beta.toFixed(2) + '×';
        if (state.stressRatio >= 0.85) {
          setStatusBadge(badge, 'Active Slip · Double-Exp Tail', 'danger');
        } else if (state.stressRatio >= 0.45) {
          setStatusBadge(badge, 'Transitional · Bimodal Links', 'warn');
        } else {
          setStatusBadge(badge, 'Near-Inactive · Single-Exp Limit', 'info');
        }
      }
    }

    function drawTaylor(ctx, w, h, pal) {
      const compact = w < 460;
      const padL = compact ? 46 : 58;
      const padR = compact ? 14 : 18;
      const padT = 36;
      const padB = 44;
      const gap = compact ? 48 : 64;
      const panelW = Math.max(96, Math.floor((w - padL - padR - gap) * 0.5));
      const panelH = Math.max(110, h - padT - padB);
      const rL = { x: padL, y: padT, w: panelW, h: panelH };
      const rR = { x: padL + panelW + gap, y: padT, w: w - (padL + panelW + gap) - padR, h: panelH };

      const km = integrateKM();
      const idxOp = Math.round((0.15 / 0.35) * (km.pts.length - 1));
      const pt0 = km.pts[0];
      const ptOp = km.pts[idxOp];
      const ptEnd = km.pts[km.pts.length - 1];

      const maxTau = Math.max(140, Math.ceil((Math.max(km.tauSat, pt0.tau, ptEnd.tau) * 1.18) / 25) * 25);
      // sqrt(rho) in um^-1 (= 10^6 m^-1)
      const maxSqRaw = Math.max(Math.sqrt(km.rhoSat), pt0.sqRho, ptEnd.sqRho) * 1e-6;
      const sqMax = Math.max(12, Math.ceil((maxSqRaw * 1.15) / 5) * 5);

      /* --- Left Panel: τ(γ) with Initial ρ_0 and Stage II Slope --- */
      drawPlotFrame(ctx, rL, pal, true);
      function mapGX(g) { return rL.x + (g / 0.35) * rL.w; }
      function mapTY(t) { return rL.y + rL.h - (clamp(t, 0, maxTau) / maxTau) * rL.h; }

      setFont(ctx, 15, true, 500);
      const gTicks = compact ? [0, 0.15, 0.3] : [0, 0.1, 0.2, 0.3];
      for (let i = 0; i < gTicks.length; i++) {
        const px = mapGX(gTicks[i]);
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(px, rL.y);
        ctx.lineTo(px, rL.y + rL.h);
        ctx.stroke();
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(gTicks[i].toFixed(compact && gTicks[i] === 0.15 ? 2 : 1), px, rL.y + rL.h + 6);
      }

      for (let i = 0; i <= 4; i++) {
        const tv = (i / 4) * maxTau;
        const py = mapTY(tv);
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(rL.x, py);
        ctx.lineTo(rL.x + rL.w, py);
        ctx.stroke();
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.round(tv)), rL.x - 6, py);
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(rL.x + 1, rL.y + 1, rL.w - 2, rL.h - 2);
      ctx.clip();

      // Dashed Stage II athermal tangent line: tau(0) + theta0 * gamma
      ctx.save();
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      const gEndTan = Math.min(0.35, (maxTau - pt0.tau) / Math.max(1, km.theta0));
      ctx.moveTo(mapGX(0), mapTY(pt0.tau));
      ctx.lineTo(mapGX(gEndTan), mapTY(pt0.tau + km.theta0 * gEndTan));
      ctx.stroke();
      ctx.restore();

      // Solid τ(γ) flow curve
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i < km.pts.length; i++) {
        const px = mapGX(km.pts[i].g);
        const py = mapTY(km.pts[i].tau);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Vertical dashed drop from operating point γ = 0.15
      const opGX = mapGX(ptOp.g);
      const opTY = mapTY(ptOp.tau);
      ctx.save();
      ctx.strokeStyle = withAlpha(pal.amber, 0.55);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(opGX, opTY);
      ctx.lineTo(opGX, rL.y + rL.h);
      ctx.stroke();
      ctx.restore();

      // Initial point (blue) & operating point (amber)
      ctx.fillStyle = pal.blue;
      ctx.beginPath();
      ctx.arc(mapGX(0) + 2, mapTY(pt0.tau), 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.amber;
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(opGX, opTY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const stLabelY = mapTY(ptEnd.tau) < rL.y + rL.h * 0.55 ? (rL.y + rL.h - 18) : (rL.y + 18);
      drawLabelBox(ctx, compact ? ('Θ = ' + km.theta0.toFixed(0)) : ('Stage II Θ = ' + km.theta0.toFixed(0) + ' MPa'), rL.x + rL.w - 8, stLabelY, pal, { align: 'right', color: pal.amber, px: 15, mono: true });
      ctx.restore();

      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      drawFittedText(ctx, compact ? 'Stress τ(γ) [MPa]' : 'Flow Stress τ(γ) [MPa]', rL.x, rL.y - 8, Math.max(80, rL.w + 8));
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFittedText(ctx, compact ? 'Strain γ' : 'Shear Strain γ', rL.x + rL.w * 0.5, rL.y + rL.h + 24, rL.w + 12);

      /* --- Right Panel: Straight Taylor Scaling τ_f vs. √ρ --- */
      drawPlotFrame(ctx, rR, pal, true);
      function mapSqX(sqUm) { return rR.x + (clamp(sqUm, 0, sqMax) / sqMax) * rR.w; }
      function mapRY(t) { return rR.y + rR.h - (clamp(t, 0, maxTau) / maxTau) * rR.h; }

      setFont(ctx, 15, true, 500);
      const nSqTicks = compact ? 2 : 4;
      for (let i = 0; i <= nSqTicks; i++) {
        const sv = (i / nSqTicks) * sqMax;
        const px = mapSqX(sv);
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(px, rR.y);
        ctx.lineTo(px, rR.y + rR.h);
        ctx.stroke();
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = (compact && i === nSqTicks) ? 'right' : 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(sv.toFixed(0), px, rR.y + rR.h + 6);
      }
      for (let i = 0; i <= 4; i++) {
        const tv = (i / 4) * maxTau;
        const py = mapRY(tv);
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(rR.x, py);
        ctx.lineTo(rR.x + rR.w, py);
        ctx.stroke();
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.round(tv)), rR.x - 6, py);
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(rR.x + 1, rR.y + 1, rR.w - 2, rR.h - 2);
      ctx.clip();

      // Dashed friction stress τ_0
      const yT0 = mapRY(tau0);
      ctx.save();
      ctx.strokeStyle = withAlpha(pal.textMuted, 0.50);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(rR.x + 1, yT0);
      ctx.lineTo(rR.x + rR.w - 1, yT0);
      ctx.stroke();
      ctx.restore();

      // Full straight Taylor line: τ_f(√ρ) = τ_0 + α μ b √ρ
      const tauAtSqMax = tau0 + state.alpha * mu_b_MPa_m * (sqMax * 1e6);
      ctx.save();
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(mapSqX(0), mapRY(tau0));
      ctx.lineTo(mapSqX(sqMax), mapRY(tauAtSqMax));
      ctx.stroke();
      ctx.restore();

      // Evolved trajectory segment from √ρ_0 to √ρ(0.35)
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(mapSqX(pt0.sqRho * 1e-6), mapRY(pt0.tau));
      ctx.lineTo(mapSqX(ptEnd.sqRho * 1e-6), mapRY(ptEnd.tau));
      ctx.stroke();

      // Crosshairs to live operating point at γ = 0.15
      const opSX = mapSqX(ptOp.sqRho * 1e-6);
      const opSY = mapRY(ptOp.tau);
      ctx.save();
      ctx.strokeStyle = withAlpha(pal.amber, 0.55);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(opSX, opSY);
      ctx.lineTo(opSX, rR.y + rR.h);
      ctx.moveTo(rR.x, opSY);
      ctx.lineTo(opSX, opSY);
      ctx.stroke();
      ctx.restore();

      // Dots: initial √ρ_0 (blue) & live operating point (amber)
      ctx.fillStyle = pal.blue;
      ctx.beginPath();
      ctx.arc(mapSqX(pt0.sqRho * 1e-6), mapRY(pt0.tau), 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.amber;
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(opSX, opSY, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawLabelBox(ctx, 'slope = αμb', rR.x + 10, rR.y + 18, pal, { align: 'left', color: pal.teal, px: 15, mono: true });
      drawLabelBox(ctx, 'τ₀ = 12', rR.x + rR.w - 8, clamp(yT0 - 14, rR.y + 42, rR.y + rR.h - 16), pal, { align: 'right', color: pal.textMuted, px: 15, mono: true });
      ctx.restore();

      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      drawFittedText(ctx, compact ? 'Taylor τf vs √ρ' : 'Taylor Law τf vs. √ρ [MPa]', rR.x, rR.y - 8, Math.max(80, w - rR.x - 8));
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFittedText(ctx, '√ρ [μm⁻¹]', rR.x + rR.w * 0.5, rR.y + rR.h + 24, rR.w + 16);
    }

    function drawKM(ctx, w, h, pal) {
      const compact = w < 460;
      const padL = compact ? 46 : 58;
      const padR = compact ? 14 : 18;
      const padT = 36;
      const padB = 42;
      const gap = compact ? 48 : 64;
      const panelW = Math.max(96, Math.floor((w - padL - padR - gap) * 0.5));
      const panelH = Math.max(110, h - padT - padB);
      const rL = { x: padL, y: padT, w: panelW, h: panelH };
      const rR = { x: padL + panelW + gap, y: padT, w: w - (padL + panelW + gap) - padR, h: panelH };

      const km = integrateKM();
      const maxTau = Math.max(140, Math.ceil((Math.max(km.tauSat, km.pts[0].tau) * 1.15) / 25) * 25);
      const maxTheta = Math.max(400, Math.ceil((Math.max(km.theta0, Math.abs(km.pts[0].theta)) * 1.15) / 100) * 100);
      const maxRhoRaw = Math.max(km.rhoSat, km.pts[0].rho, km.pts[km.pts.length - 1].rho) * 1.18;
      const rhoExp = Math.floor(Math.log10(Math.max(1e10, maxRhoRaw)));
      const rhoScale = Math.pow(10, rhoExp);
      const maxRhoNice = Math.ceil((maxRhoRaw / rhoScale) * 2) * 0.5;
      const maxRho = maxRhoNice * rhoScale;

      const stackedLeft = panelH >= 200;

      if (stackedLeft) {
        const vGap = 36;
        const subH = Math.floor((panelH - vGap) * 0.5);
        const rLTop = { x: rL.x, y: rL.y, w: rL.w, h: subH };
        const rLBot = { x: rL.x, y: rL.y + subH + vGap, w: rL.w, h: panelH - subH - vGap };

        const mapGX = function (g) { return rL.x + (g / 0.35) * rL.w; };
        const mapTY = function (t) { return rLTop.y + rLTop.h - (clamp(t, 0, maxTau) / maxTau) * rLTop.h; };
        const mapRY = function (r) { return rLBot.y + rLBot.h - (clamp(r, 0, maxRho) / maxRho) * rLBot.h; };

        /* --- Left Top: τ(γ) saturating to τ_sat --- */
        drawPlotFrame(ctx, rLTop, pal, true);
        setFont(ctx, 15, true, 500);
        const gTicks = compact ? [0, 0.15, 0.3] : [0, 0.1, 0.2, 0.3];
        for (let i = 0; i < gTicks.length; i++) {
          const px = mapGX(gTicks[i]);
          ctx.strokeStyle = pal.grid;
          ctx.beginPath();
          ctx.moveTo(px, rLTop.y);
          ctx.lineTo(px, rLTop.y + rLTop.h);
          ctx.stroke();
        }
        for (let i = 0; i <= 2; i++) {
          const tv = (i / 2) * maxTau;
          const py = mapTY(tv);
          ctx.strokeStyle = pal.grid;
          ctx.beginPath();
          ctx.moveTo(rLTop.x, py);
          ctx.lineTo(rLTop.x + rLTop.w, py);
          ctx.stroke();
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(Math.round(tv)), rLTop.x - 6, py);
        }

        const ySatT = mapTY(km.tauSat);
        ctx.save();
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(rLTop.x + 1, ySatT);
        ctx.lineTo(rLTop.x + rLTop.w - 1, ySatT);
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i < km.pts.length; i++) {
          const px = mapGX(km.pts[i].g);
          const py = mapTY(km.pts[i].tau);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        const satTLblY = ySatT > rLTop.y + rLTop.h * 0.60 ? (rLTop.y + 15) : (rLTop.y + rLTop.h - 15);
        drawLabelBox(ctx, (compact ? 'τs=' : 'τsat = ') + km.tauSat.toFixed(0), rLTop.x + rLTop.w - 6, satTLblY, pal, { align: 'right', color: pal.teal, px: 15, mono: true, padY: 2 });

        setFont(ctx, 15, false, 500);
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        drawFittedText(ctx, compact ? 'Stress τ(γ) [MPa]' : 'Flow Stress τ(γ) [MPa]', rLTop.x, rLTop.y - 7, Math.max(80, rLTop.w + 8));

        /* --- Left Bottom: ρ(γ) saturating to ρ_sat --- */
        drawPlotFrame(ctx, rLBot, pal, true);
        setFont(ctx, 15, true, 500);
        for (let i = 0; i < gTicks.length; i++) {
          const px = mapGX(gTicks[i]);
          ctx.strokeStyle = pal.grid;
          ctx.beginPath();
          ctx.moveTo(px, rLBot.y);
          ctx.lineTo(px, rLBot.y + rLBot.h);
          ctx.stroke();
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(gTicks[i].toFixed(compact && gTicks[i] === 0.15 ? 2 : 1), px, rLBot.y + rLBot.h + 6);
        }
        for (let i = 0; i <= 2; i++) {
          const rv = (i / 2) * maxRhoNice;
          const py = mapRY(rv * rhoScale);
          ctx.strokeStyle = pal.grid;
          ctx.beginPath();
          ctx.moveTo(rLBot.x, py);
          ctx.lineTo(rLBot.x + rLBot.w, py);
          ctx.stroke();
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(rv.toFixed(1), rLBot.x - 6, py);
        }

        const ySatR = mapRY(km.rhoSat);
        ctx.save();
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(rLBot.x + 1, ySatR);
        ctx.lineTo(rLBot.x + rLBot.w - 1, ySatR);
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i < km.pts.length; i++) {
          const px = mapGX(km.pts[i].g);
          const py = mapRY(km.pts[i].rho);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        const satRLblY = ySatR > rLBot.y + rLBot.h * 0.60 ? (rLBot.y + 15) : (rLBot.y + rLBot.h - 15);
        drawLabelBox(ctx, (compact ? 'ρs=' : 'ρsat = ') + (km.rhoSat / rhoScale).toFixed(1), rLBot.x + rLBot.w - 6, satRLblY, pal, { align: 'right', color: pal.teal, px: 15, mono: true, padY: 2 });

        setFont(ctx, 15, false, 500);
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        const rhoTitle = compact
          ? ('ρ(γ) [' + pow10Label(rhoExp) + ' m⁻²]')
          : ('Density ρ(γ) [' + pow10Label(rhoExp) + ' m⁻²]');
        drawFittedText(ctx, rhoTitle, rLBot.x, rLBot.y - 7, Math.max(80, rLBot.w + 8));
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        drawFittedText(ctx, compact ? 'Strain γ' : 'Shear Strain γ', rLBot.x + rLBot.w * 0.5, rLBot.y + rLBot.h + 24, rLBot.w + 12);
      } else {
        /* --- Compact Fallback Left Panel: τ(γ) --- */
        drawPlotFrame(ctx, rL, pal, true);
        const mapGX = function (g) { return rL.x + (g / 0.35) * rL.w; };
        const mapTY = function (t) { return rL.y + rL.h - (t / maxTau) * rL.h; };

        setFont(ctx, 15, true, 500);
        const gTicks = compact ? [0, 0.15, 0.3] : [0, 0.1, 0.2, 0.3];
        for (let i = 0; i < gTicks.length; i++) {
          const px = mapGX(gTicks[i]);
          ctx.strokeStyle = pal.grid;
          ctx.beginPath();
          ctx.moveTo(px, rL.y);
          ctx.lineTo(px, rL.y + rL.h);
          ctx.stroke();
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(gTicks[i].toFixed(compact && gTicks[i] === 0.15 ? 2 : 1), px, rL.y + rL.h + 6);
        }
        for (let i = 0; i <= 4; i++) {
          const tv = (i / 4) * maxTau;
          const py = mapTY(tv);
          ctx.strokeStyle = pal.grid;
          ctx.beginPath();
          ctx.moveTo(rL.x, py);
          ctx.lineTo(rL.x + rL.w, py);
          ctx.stroke();
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(Math.round(tv)), rL.x - 6, py);
        }

        const ySat = mapTY(km.tauSat);
        ctx.save();
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(rL.x + 1, ySat);
        ctx.lineTo(rL.x + rL.w - 1, ySat);
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i < km.pts.length; i++) {
          const px = mapGX(km.pts[i].g);
          const py = mapTY(km.pts[i].tau);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        drawLabelBox(ctx, (compact ? 'τs=' : 'τsat = ') + km.tauSat.toFixed(0) + (compact ? '' : ' MPa'), rL.x + rL.w - 6, clamp(ySat - 16, rL.y + 18, rL.y + rL.h - 24), pal, { align: 'right', color: pal.teal, px: 15, mono: true });

        setFont(ctx, 15, false, 500);
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        drawFittedText(ctx, compact ? 'Stress τ(γ) [MPa]' : 'Taylor Flow Stress τ(γ) [MPa]', rL.x, rL.y - 8, Math.max(80, rL.w + 8));
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        drawFittedText(ctx, compact ? 'Strain γ' : 'Shear Strain γ', rL.x + rL.w * 0.5, rL.y + rL.h + 24, rL.w + 12);
      }

      /* --- Right Panel: Linear Kocks-Mecking Plot Θ(τ) --- */
      drawPlotFrame(ctx, rR, pal, true);
      function mapTX(t) { return rR.x + (t / maxTau) * rR.w; }
      function mapThY(th) { return rR.y + rR.h - (clamp(th, 0, maxTheta) / maxTheta) * rR.h; }

      setFont(ctx, 15, true, 500);
      const nTauTicks = compact ? 2 : 4;
      for (let i = 0; i <= nTauTicks; i++) {
        const tv = (i / nTauTicks) * maxTau;
        const px = mapTX(tv);
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(px, rR.y);
        ctx.lineTo(px, rR.y + rR.h);
        ctx.stroke();
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = (compact && i === nTauTicks) ? 'right' : 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(String(Math.round(tv)), px, rR.y + rR.h + 6);
      }
      for (let i = 0; i <= 4; i++) {
        const thv = (i / 4) * maxTheta;
        const py = mapThY(thv);
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(rR.x, py);
        ctx.lineTo(rR.x + rR.w, py);
        ctx.stroke();
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.round(thv)), rR.x - 6, py);
      }

      // Dashed analytical straight line from (tau0, theta0) to (tauSat, 0)
      ctx.save();
      ctx.strokeStyle = withAlpha(pal.textMuted, 0.55);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(mapTX(tau0), mapThY(km.theta0));
      ctx.lineTo(mapTX(km.tauSat), mapThY(0));
      ctx.stroke();
      ctx.restore();

      // Solid RK4 trajectory Θ(τ) (only positive hardening branch clipped to box)
      ctx.save();
      ctx.beginPath();
      ctx.rect(rR.x + 1, rR.y + 1, rR.w - 2, rR.h - 2);
      ctx.clip();
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i < km.pts.length; i++) {
        const px = mapTX(km.pts[i].tau);
        const py = mapThY(km.pts[i].theta);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Intercept dots at Θ_0 and τ_sat
      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(mapTX(tau0), mapThY(km.theta0), 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(mapTX(km.tauSat), mapThY(0), 5, 0, Math.PI * 2);
      ctx.fill();

      drawLabelBox(ctx, 'Θ₀', clamp(mapTX(tau0) + 8, rR.x + 4, rR.x + rR.w - 38), clamp(mapThY(km.theta0), rR.y + 16, rR.y + rR.h - 42), pal, { align: 'left', color: pal.amber, px: 15, mono: true });
      const satX = mapTX(km.tauSat);
      const satOnLeft = satX < rR.x + rR.w * 0.55;
      drawLabelBox(
        ctx,
        compact ? 'τsat' : 'Θ = 0 at τsat',
        satOnLeft
          ? clamp(satX + 8, rR.x + 6, rR.x + rR.w - (compact ? 56 : 122))
          : clamp(satX - 8, rR.x + (compact ? 56 : 122), rR.x + rR.w - 6),
        rR.y + rR.h - 18,
        pal,
        { align: satOnLeft ? 'left' : 'right', color: pal.cardinal, px: 15, mono: true }
      );

      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const kmTitle = compact
        ? 'KM Θ = dτ/dγ'
        : (rR.w < 275 ? 'Kocks-Mecking Θ = dτ/dγ [MPa]' : 'Kocks-Mecking Rate Θ = dτ/dγ [MPa]');
      drawFittedText(ctx, kmTitle, rR.x, rR.y - 8, Math.max(80, w - rR.x - 8));
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const kmXLabel = compact ? 'Stress τ [MPa]' : 'Flow Stress τ [MPa]';
      const kmXCenter = rR.x + rR.w * 0.5;
      drawFittedText(ctx, kmXLabel, kmXCenter, rR.y + rR.h + 24, Math.max(70, Math.min(rR.w + 16, 2 * (w - 8 - kmXCenter))));
    }

    function drawLinks(ctx, w, h, pal) {
      const compact = w < 460;
      const padL = compact ? 40 : 56;
      const padR = compact ? 12 : 16;
      const padT = 36;
      const padB = compact ? 48 : 42;
      const gap = compact ? 18 : 30;
      const availW = Math.max(220, w - padL - padR - gap);
      const panelH = Math.max(110, h - padT - padB);
      const rL = { x: padL, y: padT, w: Math.floor(availW * 0.54), h: panelH };
      const rR = { x: rL.x + rL.w + gap, y: padT, w: availW - rL.w, h: panelH };

      const lp = getLinkParams();

      /* --- Left Panel: Semi-log ln P(ℓ) vs ℓ/ℓ̄ --- */
      drawPlotFrame(ctx, rL, pal, true);

      const uMax = 5.5; // ℓ / ℓ̄
      const lnMin = -5.5;
      const lnMax = 0.8;

      function mapX(u) { return rL.x + (u / uMax) * rL.w; }
      function mapY(lnVal) { return rL.y + rL.h - ((lnVal - lnMin) / (lnMax - lnMin)) * rL.h; }

      setFont(ctx, 15, true, 500);
      const tickStep = rL.w < 340 ? 2 : 1;
      for (let u = 0; u <= 5; u++) {
        const px = mapX(u);
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(px, rL.y);
        ctx.lineTo(px, rL.y + rL.h);
        ctx.stroke();
        if (u % tickStep === 0) {
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(String(Math.round(u * lp.lBar)), px, rL.y + rL.h + 6);
        }
      }

      const yTicks = [0, -2, -4];
      for (let i = 0; i < yTicks.length; i++) {
        const yv = yTicks[i];
        const py = mapY(yv);
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(rL.x, py);
        ctx.lineTo(rL.x + rL.w, py);
        ctx.stroke();
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(yv), rL.x - 6, py);
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(rL.x + 1, rL.y + 1, rL.w - 2, rL.h - 2);
      ctx.clip();

      // Normalized dimensionless PDF: p(u) = lBar * P(u * lBar)
      // Inactive single exponential: ln p(u) = -u
      ctx.save();
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(mapX(0), mapY(0));
      ctx.lineTo(mapX(uMax), mapY(-uMax));
      ctx.stroke();
      ctx.restore();

      // Active double exponential components (faint dotted slopes)
      const a1 = lp.lam1 * lp.lBar;
      const a2 = lp.lam2 * lp.lBar;
      ctx.save();
      ctx.strokeStyle = withAlpha(pal.amber, 0.55);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(mapX(0), mapY(Math.log(lp.w * a1)));
      ctx.lineTo(mapX(2.4), mapY(Math.log(lp.w * a1) - a1 * 2.4));
      ctx.stroke();

      ctx.strokeStyle = withAlpha(pal.teal, 0.65);
      ctx.beginPath();
      ctx.moveTo(mapX(0), mapY(Math.log((1 - lp.w) * a2)));
      ctx.lineTo(mapX(uMax), mapY(Math.log((1 - lp.w) * a2) - a2 * uMax));
      ctx.stroke();
      ctx.restore();

      // Solid Active double exponential curve
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      const Np = 100;
      for (let i = 0; i <= Np; i++) {
        const u = (i / Np) * uMax;
        const pVal = lp.w * a1 * Math.exp(-a1 * u) + (1 - lp.w) * a2 * Math.exp(-a2 * u);
        const px = mapX(u);
        const py = mapY(Math.log(Math.max(1e-6, pVal)));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Clean legend top-right
      const lw = Math.min(rL.w - 12, 166);
      const lh = 50;
      const lx = rL.x + rL.w - lw - 6;
      const ly = rL.y + 8;
      ctx.fillStyle = withAlpha(pal.surface, 0.92);
      ctx.fillRect(lx, ly, lw, lh);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(lx + 0.5, ly + 0.5, lw - 1, lh - 1);

      setFont(ctx, 15, false, 500);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(lx + 8, ly + 15);
      ctx.lineTo(lx + 24, ly + 15);
      ctx.stroke();
      ctx.fillStyle = pal.text;
      drawFittedText(ctx, compact ? 'Active 2-exp' : 'Active (2-exp)', lx + 30, ly + 15, Math.max(40, lw - 34));

      ctx.save();
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(lx + 8, ly + 35);
      ctx.lineTo(lx + 24, ly + 35);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = pal.text;
      drawFittedText(ctx, compact ? 'Inact. 1-exp' : 'Inactive (1-exp)', lx + 30, ly + 35, Math.max(40, lw - 34));

      ctx.restore(); // end clip

      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      drawFittedText(ctx, compact ? 'Link PDF ln P(ℓ)' : 'Semi-Log Link PDF ln[ℓ̄·P(ℓ)]', rL.x, rL.y - 8, Math.max(80, rL.w + 8));
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFittedText(ctx, compact ? 'Length ℓ [nm]' : 'Link Length ℓ [nm]', rL.x + rL.w * 0.5, rL.y + rL.h + 24, rL.w + 12);

      /* --- Right Panel: Live Network Link Sample Schematic --- */
      drawPlotFrame(ctx, rR, pal, true);
      ctx.save();
      ctx.beginPath();
      ctx.rect(rR.x + 1, rR.y + 1, rR.w - 2, rR.h - 2);
      ctx.clip();

      // Deterministic network nodes that reorganize smoothly with stressRatio
      const rand = mulberry32(88421);
      const nCols = 5;
      const nRows = 4;
      const pts = [];
      const pull = clamp((state.stressRatio - 0.2) / 1.3, 0, 1);

      for (let rr = 0; rr < nRows; rr++) {
        for (let cc = 0; cc < nCols; cc++) {
          let fx = (cc + 0.5) / nCols + (rand() - 0.5) * 0.14;
          let fy = (rr + 0.5) / nRows + (rand() - 0.5) * 0.14;
          // At higher stress, cluster pairs of junction pins to form short junction links & long active links!
          const isShortCluster = ((rr + cc) % 2 === 0);
          if (isShortCluster && cc < nCols - 1) {
            fx += pull * 0.085;
          } else if (!isShortCluster && cc > 0) {
            fx -= pull * 0.085;
          }
          pts.push({
            x: rR.x + 14 + clamp(fx, 0.05, 0.95) * (rR.w - 28),
            y: rR.y + 14 + clamp(fy, 0.06, 0.94) * (rR.h - 28)
          });
        }
      }

      // Edges with bow-out for long active links
      const edges = [];
      for (let rr = 0; rr < nRows; rr++) {
        for (let cc = 0; cc < nCols; cc++) {
          const idx = rr * nCols + cc;
          if (cc + 1 < nCols) edges.push([idx, idx + 1, true]);
          if (rr + 1 < nRows) edges.push([idx, idx + nCols, (rr + cc) % 2 === 0]);
        }
      }

      // Compute median length to classify short vs long
      const lens = edges.map(function (e) {
        return Math.hypot(pts[e[1]].x - pts[e[0]].x, pts[e[1]].y - pts[e[0]].y);
      });
      const meanPx = lens.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, lens.length);

      for (let i = 0; i < edges.length; i++) {
        const a = pts[edges[i][0]];
        const b = pts[edges[i][1]];
        const active = edges[i][2];
        const len = lens[i];
        const isShort = len < meanPx * 0.78;
        const isLong = len > meanPx * 1.18;

        let col = pal.blue;
        let lw = 1.6;
        if (active) {
          col = isShort ? pal.amber : (isLong ? pal.cardinal : pal.teal);
          lw = isLong ? 2.6 : 2.1;
        }
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        if (active && isLong) {
          const mx = 0.5 * (a.x + b.x);
          const my = 0.5 * (a.y + b.y);
          const nx = -(b.y - a.y) / Math.max(1, len);
          const ny = (b.x - a.x) / Math.max(1, len);
          const bow = pull * 16;
          ctx.quadraticCurveTo(mx + nx * bow, my + ny * bow, b.x, b.y);
        } else {
          ctx.lineTo(b.x, b.y);
        }
        ctx.stroke();
      }

      // Junction nodes
      for (let i = 0; i < pts.length; i++) {
        ctx.fillStyle = pal.text;
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      drawFittedText(ctx, compact ? 'Network Links' : 'Network Links by Activity', rR.x, rR.y - 8, Math.max(70, w - rR.x - 8));

      // Compact legend below right panel (wraps cleanly onto 2 rows when narrow)
      const bly = rR.y + rR.h + (compact ? 14 : 22);
      setFont(ctx, 15, false, 500);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const linkLeg = [
        { col: pal.amber, txt: 'Short' },
        { col: pal.cardinal, txt: 'Long' },
        { col: pal.blue, txt: compact ? 'Inact.' : 'Inactive' }
      ];
      const lGap = rR.w < 215 ? 7 : 12;
      let blx = rR.x;
      let curLy = bly;
      const rightLim = w - 8;
      for (let i = 0; i < linkLeg.length; i++) {
        const item = linkLeg[i];
        const itemW = 16 + ctx.measureText(item.txt).width;
        if (i > 0 && blx + itemW > rightLim) {
          blx = rR.x;
          curLy += 19;
        }
        ctx.strokeStyle = item.col;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(blx, curLy);
        ctx.lineTo(blx + 12, curLy);
        ctx.stroke();
        ctx.fillStyle = pal.text;
        drawFittedText(ctx, item.txt, blx + 16, curLy, Math.max(30, rightLim - (blx + 16)));
        blx += itemW + lGap;
      }
    }

    function draw() {
      const fit = fitCanvas(canvas);
      if (!fit.ready) return;
      const pal = getPal(api);
      fillStageBg(fit.ctx, fit.w, fit.h, pal);
      if (state.mode === 'taylor') drawTaylor(fit.ctx, fit.w, fit.h, pal);
      else if (state.mode === 'km') drawKM(fit.ctx, fit.w, fit.h, pal);
      else drawLinks(fit.ctx, fit.w, fit.h, pal);
    }

    function setMode(m) {
      pauseAuto(api);
      state.mode = m;
      btnTaylor.classList.toggle('is-active', m === 'taylor');
      btnKM.classList.toggle('is-active', m === 'km');
      btnLinks.classList.toggle('is-active', m === 'links');
      syncControlsForMode();
      updateReadouts();
      draw();
    }

    bag.on(btnTaylor, 'click', function () { setMode('taylor'); });
    bag.on(btnKM, 'click', function () { setMode('km'); });
    bag.on(btnLinks, 'click', function () { setMode('links'); });
    bag.on(slK1.input, 'input', slK1.handler);
    bag.on(slK2.input, 'input', slK2.handler);
    bag.on(slAlpha.input, 'input', slAlpha.handler);
    bag.on(slRho0.input, 'input', slRho0.handler);
    bag.on(slStressR.input, 'input', slStressR.handler);
    bag.on(slLbar.input, 'input', slLbar.handler);

    bag.observe(stage, draw);
    syncControlsForMode();
    updateReadouts();
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      destroy: function () {
        bag.clear();
        mountEl.innerHTML = '';
      }
    };
  });

  /* ==========================================================================
   * LAB 6: nye-tensor-lab (Discrete-to-Continuum Nye Tensor & GND/SSD)
   * ========================================================================== */

  DECK.registerLab('nye-tensor-lab', function (mountEl, api, opts) {
    const o = opts || (api && api.opts) || {};
    const bag = createBag();

    const L_um = 5.0; // 5 um domain -> 1 dislocation = 1/(25 um^2) = 0.04e12 m^-2
    const gridN = 64;

    const initField = (o.initialField === 'rho' || o.initialField === 'nye') ? o.initialField : 'nye';
    const lockField = Boolean(o.lockField);
    const initFssd = (typeof o.initialFssd === 'number' && isFinite(o.initialFssd)) ? clamp(o.initialFssd, 0, 0.85) : 0.50;
    const initSigma = (typeof o.initialSigma === 'number' && isFinite(o.initialSigma)) ? clamp(o.initialSigma, 0.04, 0.25) : 0.11;

    const state = {
      fieldMode: initField, // 'nye' | 'rho'
      injectSign: 1,        // +1 or -1
      sigmaFrac: initSigma, // sigma_c / L in [0.04, 0.25]
      fSSD: initFssd,       // SSD dipole fraction [0, 0.85]
      gndList: [],
      ssdPairs: [],         // fixed deterministic pool of 36 dipole pairs
      userAdded: [],
      // Computed continuum grids
      alphaGrid: new Float32Array(gridN * gridN),
      rhoGrid: new Float32Array(gridN * gridN),
      metrics: { rhoTot: 0, rhoGND: 0, rhoSSD: 0, ratio: 1 }
    };

    // Offscreen canvas for continuum field
    const offCanvas = document.createElement('canvas');
    offCanvas.width = gridN;
    offCanvas.height = gridN;
    const offCtx = offCanvas.getContext('2d');
    const imgData = offCtx.createImageData(gridN, gridN);

    function initMicrostructure() {
      const rand = mulberry32(424242);
      // 12 net GND positive edge dislocations arranged as a crystal bending wall
      state.gndList = [];
      for (let i = 0; i < 12; i++) {
        const y = 0.10 + (i / 11) * 0.80;
        const x = 0.36 + 0.03 * Math.sin(i * 1.1) + (i % 2 === 0 ? -0.025 : 0.025);
        state.gndList.push({ x: x, y: y, sign: 1, kind: 'gnd' });
      }
      // Pool of 36 SSD dipole pairs distributed across domain
      state.ssdPairs = [];
      for (let k = 0; k < 36; k++) {
        const cx = 0.10 + 0.80 * rand();
        const cy = 0.10 + 0.80 * rand();
        const ang = rand() * Math.PI * 2;
        const sep = 0.024 + 0.018 * rand();
        state.ssdPairs.push([
          { x: clamp(cx + sep * Math.cos(ang), 0.04, 0.96), y: clamp(cy + sep * Math.sin(ang), 0.04, 0.96), sign: 1, kind: 'ssd' },
          { x: clamp(cx - sep * Math.cos(ang), 0.04, 0.96), y: clamp(cy - sep * Math.sin(ang), 0.04, 0.96), sign: -1, kind: 'ssd' }
        ]);
      }
      state.userAdded = [];
    }

    function getActiveDislocs() {
      const list = state.gndList.slice();
      const nGND = list.length;
      // f_SSD = (2 * nPairs) / (nGND + 2 * nPairs) => nPairs = round(0.5 * nGND * f / (1 - f))
      const nPairs = clamp(Math.round(0.5 * nGND * state.fSSD / Math.max(0.05, 1 - state.fSSD)), 0, state.ssdPairs.length);
      for (let i = 0; i < nPairs; i++) {
        list.push(state.ssdPairs[i][0], state.ssdPairs[i][1]);
      }
      for (let j = 0; j < state.userAdded.length; j++) {
        list.push(state.userAdded[j]);
      }
      return list;
    }

    function computeCoarseFields() {
      const list = getActiveDislocs();
      const sig = state.sigmaFrac;
      const inv2s2 = 1 / (2 * sig * sig);
      const normG = 1 / (2 * Math.PI * sig * sig); // integrates to 1 over unit square

      const aG = state.alphaGrid;
      const rG = state.rhoGrid;
      aG.fill(0);
      rG.fill(0);

      for (let s = 0; s < list.length; s++) {
        const d = list[s];
        const sgn = d.sign;
        for (let gy = 0; gy < gridN; gy++) {
          const y = (gy + 0.5) / gridN;
          const dy = y - d.y;
          const dy2 = dy * dy;
          if (dy2 > 16 * sig * sig) continue;
          const rowOff = gy * gridN;
          for (let gx = 0; gx < gridN; gx++) {
            const x = (gx + 0.5) / gridN;
            const dx = x - d.x;
            const r2 = dx * dx + dy2;
            if (r2 > 16 * sig * sig) continue;
            const w = normG * Math.exp(-r2 * inv2s2);
            aG[rowOff + gx] += sgn * w;
            rG[rowOff + gx] += w;
          }
        }
      }

      // Integrate continuum fields over domain area L^2 to compute effective densities in 10^12 m^-2
      const cellArea = 1 / (gridN * gridN);
      let intAbsAlpha = 0;
      let intRho = 0;
      for (let k = 0; k < gridN * gridN; k++) {
        intAbsAlpha += Math.abs(aG[k]) * cellArea;
        intRho += rG[k] * cellArea;
      }
      // Convert dimensionless count per unit square to 10^12 m^-2 (divide by L_um^2)
      const scaleDens = 1 / (L_um * L_um);
      const rhoTot = Math.max(intRho, list.length * 0.92) * scaleDens;
      const rhoGND = Math.min(rhoTot, intAbsAlpha * scaleDens);
      const rhoSSD = Math.max(0, rhoTot - rhoGND);
      const ratio = rhoTot > 1e-9 ? (rhoGND / rhoTot) : 0;

      state.metrics = { rhoTot: rhoTot, rhoGND: rhoGND, rhoSSD: rhoSSD, ratio: ratio, count: list.length };
      return list;
    }

    // DOM shell
    const shell = el('div', 'lab-shell');
    const toolbar = el('div', 'lab-toolbar');

    const pillView = el('div', 'lab-pill-group');
    const btnNye = el('button', 'lab-pill' + (state.fieldMode === 'nye' ? ' is-active' : ''), 'Nye α_{xz} (GND)');
    const btnRho = el('button', 'lab-pill' + (state.fieldMode === 'rho' ? ' is-active' : ''), 'Scalar ρ_{tot} (GND+SSD)');
    btnNye.type = btnRho.type = 'button';
    pillView.appendChild(btnNye);
    pillView.appendChild(btnRho);

    const pillInj = el('div', 'lab-pill-group');
    const btnAddPos = el('button', 'lab-pill is-active', 'Click: +⊥');
    const btnAddNeg = el('button', 'lab-pill', 'Click: -⊤');
    const btnClear = el('button', 'lab-pill', 'Clear Added');
    btnAddPos.type = btnAddNeg.type = btnClear.type = 'button';
    pillInj.appendChild(btnAddPos);
    pillInj.appendChild(btnAddNeg);
    pillInj.appendChild(btnClear);

    const badge = el('span', 'lab-badge-status', 'Dipole Cancellation Active');
    if (!lockField) {
      toolbar.appendChild(pillView);
    }
    toolbar.appendChild(pillInj);
    toolbar.appendChild(badge);

    const stage = el('div', 'lab-stage');
    const canvas = el('canvas', 'lab-canvas');
    canvas.style.cursor = 'crosshair';
    stage.appendChild(canvas);

    const readouts = el('div', 'lab-readout-row');
    const rTot = createReadoutChip('ρ_{tot}', '0.00×10^12 m^-2', true);
    const rGND = createReadoutChip('ρ_{GND}', '0.00×10^12 m^-2', true);
    const rSSD = createReadoutChip('ρ_{SSD}', '0.00×10^12 m^-2', true);
    const rRat = createReadoutChip('ρ_{GND} / ρ_{tot}', '0%');
    readouts.appendChild(rTot.chip);
    readouts.appendChild(rGND.chip);
    readouts.appendChild(rSSD.chip);
    readouts.appendChild(rRat.chip);

    const controls = el('div', 'lab-controls-grid');
    const slSig = createSliderControl('Coarse-graining width σ_c / L', {
      min: 0.04, max: 0.25, step: 0.01, value: state.sigmaFrac,
      format: function (v) { return v.toFixed(2) + ' L'; }
    }, function (v) {
      pauseAuto(api);
      state.sigmaFrac = v;
      recomputeAndDraw();
    });

    const slFssd = createSliderControl('SSD dipole fraction f_{SSD}', {
      min: 0.00, max: 0.85, step: 0.05, value: state.fSSD,
      format: function (v) { return Math.round(v * 100) + '%'; }
    }, function (v) {
      pauseAuto(api);
      state.fSSD = v;
      recomputeAndDraw();
    });

    controls.appendChild(slSig.wrap);
    if (!lockField) {
      controls.appendChild(slFssd.wrap);
    }

    shell.appendChild(toolbar);
    shell.appendChild(stage);
    shell.appendChild(readouts);
    shell.appendChild(controls);
    mountEl.innerHTML = '';
    mountEl.appendChild(shell);

    function updateReadouts() {
      const m = state.metrics;
      setMathText(rTot.valEl, m.rhoTot.toFixed(2) + '×10^{12} m^{-2}');
      setMathText(rGND.valEl, m.rhoGND.toFixed(2) + '×10^{12} m^{-2}');
      setMathText(rSSD.valEl, m.rhoSSD.toFixed(2) + '×10^{12} m^{-2}');
      rRat.valEl.textContent = Math.round(m.ratio * 100) + '%';

      const cancelPct = Math.round((1 - m.ratio) * 100);
      if (state.fieldMode === 'nye') {
        if (lockField) {
          setStatusBadge(badge, 'Kröner-Nye α_{xz} · Net Bending Wall', 'safe');
        } else {
          setStatusBadge(badge, 'Nye α_{xz} · ' + cancelPct + '% SSD Cancelled', 'safe');
        }
      } else {
        setStatusBadge(badge, 'Scalar ρ_{tot} · Retains All Dipoles', 'warn');
      }
    }

    function getLayout(w, h) {
      const padL = 16;
      const padR = 72; // room for colorbar & labels
      const padT = 36;
      const padB = 34;
      const gap = 26;
      const availW = Math.max(220, w - padL - padR - gap);
      const availH = Math.max(120, h - padT - padB);
      const side = Math.min(Math.floor(availW * 0.48), availH);
      const totalPairW = side * 2 + gap;
      const startX = padL + Math.max(0, Math.floor((availW - totalPairW) * 0.5));
      const y0 = padT + Math.floor((availH - side) * 0.5);
      return {
        left: { x: startX, y: y0, w: side, h: side },
        right: { x: startX + side + gap, y: y0, w: side, h: side },
        cb: { x: startX + side * 2 + gap + 10, y: y0, w: 12, h: side }
      };
    }

    let cachedList = [];

    function recomputeAndDraw() {
      cachedList = computeCoarseFields();
      updateReadouts();
      draw();
    }

    function draw() {
      const fit = fitCanvas(canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);
      const isLight = pal.theme === 'light';

      fillStageBg(ctx, w, h, pal);
      const lay = getLayout(w, h);
      const rL = lay.left;
      const rR = lay.right;
      const cb = lay.cb;

      /* --- Left Panel: Discrete Dislocations --- */
      drawPlotFrame(ctx, rL, pal, true);

      // Subtle background grid
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let k = 1; k < 4; k++) {
        const gx = rL.x + (k / 4) * rL.w;
        const gy = rL.y + (k / 4) * rL.h;
        ctx.beginPath();
        ctx.moveTo(gx, rL.y);
        ctx.lineTo(gx, rL.y + rL.h);
        ctx.moveTo(rL.x, gy);
        ctx.lineTo(rL.x + rL.w, gy);
        ctx.stroke();
      }

      // Dashed Gaussian coarse-graining kernel circle σ_c centered on a representative GND
      const kernPx = state.sigmaFrac * rL.w;
      const kcx = rL.x + 0.36 * rL.w;
      const kcy = rL.y + 0.50 * rL.h;
      ctx.save();
      ctx.beginPath();
      ctx.rect(rL.x + 1, rL.y + 1, rL.w - 2, rL.h - 2);
      ctx.clip();

      ctx.strokeStyle = withAlpha(pal.amber, 0.75);
      ctx.fillStyle = withAlpha(pal.amber, 0.08);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(kcx, kcy, kernPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw all discrete dislocations
      for (let i = 0; i < cachedList.length; i++) {
        const d = cachedList[i];
        const px = rL.x + d.x * rL.w;
        const py = rL.y + d.y * rL.h;
        const col = d.sign > 0 ? pal.cardinal : pal.blue;
        drawDislocSymbol(ctx, px, py, d.sign, col, 6.0, false);
      }

      ctx.restore();

      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(rL.w >= 195 ? ('Discrete (' + cachedList.length + ') · Click') : ('Discrete (' + cachedList.length + ')'), rL.x, rL.y - 8);

      setFont(ctx, 15, true, 500);
      ctx.fillStyle = pal.amber;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const sigTxt = rL.w >= 200 ? ('○ Kernel σc = ' + state.sigmaFrac.toFixed(2) + 'L') : ('○ σc = ' + state.sigmaFrac.toFixed(2) + 'L');
      drawFittedText(ctx, sigTxt, rL.x, rL.y + rL.h + 8, rL.w + 8);

      /* --- Right Panel: Coarse-Grained Field --- */
      const isNye = state.fieldMode === 'nye';
      const src = isNye ? state.alphaGrid : state.rhoGrid;
      // Compute robust scale vmax (keep stable across f_SSD when viewing Nye so cancellation is dramatic!)
      let vmax = 1e-6;
      if (isNye) {
        // Use peak magnitude of Nye field (or floor based on pure GND scale)
        let peakA = 0;
        for (let k = 0; k < src.length; k++) {
          const av = Math.abs(src[k]);
          if (av > peakA) peakA = av;
        }
        vmax = Math.max(peakA, 8.0 / (2 * Math.PI * state.sigmaFrac * state.sigmaFrac) * 0.15);
      } else {
        // Use common scale tied to max density so boosting f_SSD visibly brightens rho_tot!
        let peakR = 0;
        for (let k = 0; k < src.length; k++) {
          if (src[k] > peakR) peakR = src[k];
        }
        vmax = Math.max(peakR, 12.0);
      }

      const data = imgData.data;
      for (let k = 0; k < gridN * gridN; k++) {
        const rgb = isNye
          ? divergingRgb(src[k] / vmax, isLight)
          : sequentialRgb(src[k] / vmax, isLight);
        const idx = k * 4;
        data[idx] = rgb[0];
        data[idx + 1] = rgb[1];
        data[idx + 2] = rgb[2];
        data[idx + 3] = 255;
      }
      offCtx.putImageData(imgData, 0, 0);

      drawPlotFrame(ctx, rR, pal, true);
      ctx.drawImage(offCanvas, rR.x + 1, rR.y + 1, rR.w - 2, rR.h - 2);

      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(isNye ? 'Nye αxz (GND)' : 'Density ρtot (All)', rR.x, rR.y - 8);

      setFont(ctx, 15, true, 500);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const botRightTxt = rR.w >= 205
        ? (isNye ? 'Dipoles (+b/-b) cancel' : 'Dipoles (+b/-b) add')
        : (isNye ? 'Dipoles cancel' : 'Dipoles add');
      drawFittedText(ctx, botRightTxt, rR.x, rR.y + rR.h + 8, rR.w + 8);

      // Vertical colorbar
      const cbSteps = 48;
      for (let s = 0; s < cbSteps; s++) {
        const u = 1 - s / (cbSteps - 1);
        const rgb = isNye ? divergingRgb(u * 2 - 1, isLight) : sequentialRgb(u, isLight);
        ctx.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
        const sy = cb.y + (s / cbSteps) * cb.h;
        const sh = Math.ceil(cb.h / cbSteps) + 1;
        ctx.fillRect(cb.x, sy, cb.w, sh);
      }
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(cb.x + 0.5, cb.y + 0.5, cb.w - 1, cb.h - 1);

      setFont(ctx, 15, true, 500);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(isNye ? '+max' : 'max', cb.x + cb.w + 5, cb.y);
      ctx.textBaseline = 'middle';
      if (isNye) ctx.fillText('0', cb.x + cb.w + 5, cb.y + cb.h * 0.5);
      ctx.textBaseline = 'bottom';
      ctx.fillText(isNye ? '-max' : '0', cb.x + cb.w + 5, cb.y + cb.h);
    }

    function setFieldMode(m) {
      pauseAuto(api);
      state.fieldMode = m;
      btnNye.classList.toggle('is-active', m === 'nye');
      btnRho.classList.toggle('is-active', m === 'rho');
      updateReadouts();
      draw();
    }

    function setInjectSign(s) {
      pauseAuto(api);
      state.injectSign = s;
      btnAddPos.classList.toggle('is-active', s > 0);
      btnAddNeg.classList.toggle('is-active', s < 0);
    }

    bag.on(btnNye, 'click', function () { setFieldMode('nye'); });
    bag.on(btnRho, 'click', function () { setFieldMode('rho'); });
    bag.on(btnAddPos, 'click', function () { setInjectSign(1); });
    bag.on(btnAddNeg, 'click', function () { setInjectSign(-1); });
    bag.on(btnClear, 'click', function () {
      pauseAuto(api);
      state.userAdded = [];
      recomputeAndDraw();
    });
    bag.on(slSig.input, 'input', slSig.handler);
    bag.on(slFssd.input, 'input', slFssd.handler);

    bag.on(canvas, 'click', function (ev) {
      pauseAuto(api);
      const fit = fitCanvas(canvas);
      if (!fit.ready) return;
      const lay = getLayout(fit.w, fit.h);
      const rL = lay.left;
      const pt = getPointerPos(canvas, ev);
      if (pt.x >= rL.x && pt.x <= rL.x + rL.w && pt.y >= rL.y && pt.y <= rL.y + rL.h) {
        const wx = clamp((pt.x - rL.x) / rL.w, 0.03, 0.97);
        const wy = clamp((pt.y - rL.y) / rL.h, 0.03, 0.97);
        const sgn = ev.shiftKey ? -state.injectSign : state.injectSign;
        state.userAdded.push({ x: wx, y: wy, sign: sgn, kind: 'user' });
        if (state.userAdded.length > 30) state.userAdded.shift();
        recomputeAndDraw();
      }
    });

    bag.observe(stage, draw);
    initMicrostructure();
    recomputeAndDraw();

    return {
      onResize: draw,
      onThemeChange: draw,
      destroy: function () {
        bag.clear();
        mountEl.innerHTML = '';
      }
    };
  });

  /* ==========================================================================
   * LAB 7: workflow-pipeline-lab (End-to-End Multiscale DDD Pipeline)
   * ========================================================================== */

  DECK.registerLab('workflow-pipeline-lab', function (mountEl, api, opts) {
    const o = opts || (api && api.opts) || {};
    const bag = createBag();

    const STAGES = [
      {
        idx: 0,
        num: '01',
        title: 'DFT / MD',
        phoneTitle: 'DFT/MD',
        sub: 'γsf, Cij, M(τ,T)',
        phoneSub: 'γsf, Cij, M',
        colorKey: 'blue',
        inputs: 'Lattice constants, EAM / DFT potential',
        operator: 'GSF curve, NEB Peierls barrier, MD drag',
        exports: 'Cij, γsf, core width a, M(τ,T)',
        gate: 'Match experimental Cij & γsf (< 5%)'
      },
      {
        idx: 1,
        num: '02',
        title: 'Network Init',
        phoneTitle: 'Init Net',
        sub: 'FR sources, ρ₀',
        phoneSub: 'FR src, ρ₀',
        colorKey: 'teal',
        inputs: 'Slip systems, target ρ₀, domain size L',
        operator: 'Seed Frank-Read links, relax equilibrium',
        exports: 'Nodal graph (Xi, be) with Σbe = 0',
        gate: 'Zero Kirchhoff residual at every node'
      },
      {
        idx: 2,
        num: '03',
        title: 'Stress & PK',
        phoneTitle: 'Stress/PK',
        sub: 'Cai + FMM / FFT',
        phoneSub: 'Cai+FMM',
        colorKey: 'cardinal',
        inputs: 'Segment geometry, σext, image BCs',
        operator: 'Non-singular Cai kernel + FMM / FFT',
        exports: 'Variational nodal forces Fi (PK + core)',
        gate: 'MAC error θᵖ < 10⁻³, surface t = 0'
      },
      {
        idx: 3,
        num: '04',
        title: 'Time & Topology',
        phoneTitle: 'Time/Topo',
        sub: 'Heun, junctions',
        phoneSub: 'Heun, junc',
        colorKey: 'amber',
        inputs: 'Nodal forces Fi, mobility law M(τ,T)',
        operator: 'Subcycled Heun, split/coarsen, cross-slip',
        exports: 'Updated network Xi(t+Δt), plastic Δγp',
        gate: 'Adaptive step tol, valid connectivity'
      },
      {
        idx: 4,
        num: '05',
        title: 'Observables',
        phoneTitle: 'Observ.',
        sub: 'τ(γ), ρ, P(ℓ), α',
        phoneSub: 'τ, ρ, P(ℓ)',
        colorKey: 'teal',
        inputs: 'Evolved trajectories, segment lengths ℓ',
        operator: 'Taylor/KM fits, link PDF, Nye coarse-grain',
        exports: 'τ(γ), ρ(γ), P(ℓ) params, αij(x)',
        gate: 'Consistent plastic work & GND/SSD split'
      },
      {
        idx: 5,
        num: '06',
        title: 'CPFEM / FEM',
        phoneTitle: 'CPFEM',
        sub: 'Hardening, states',
        phoneSub: 'Hardening',
        colorKey: 'cardinal',
        inputs: 'Calibrated hardening laws & αij closure',
        operator: 'Crystal plasticity constitutive update',
        exports: 'Macro stress, texture, yield surface',
        gate: 'Match macro stress-strain across paths'
      }
    ];

    const initStage = (typeof o.initialStage === 'number' && isFinite(o.initialStage))
      ? ((Math.round(o.initialStage) % STAGES.length) + STAGES.length) % STAGES.length
      : 0;
    const initAuto = o.autoCycle !== undefined ? Boolean(o.autoCycle) : true;

    const state = {
      activeIdx: initStage,
      hoverIdx: -1,
      autoCycle: initAuto,
      cycleTimer: 0,
      pulsePhase: 0,
      nodeRects: []
    };

    // DOM shell
    const shell = el('div', 'lab-shell');
    const toolbar = el('div', 'lab-toolbar');
    const pillGroup = el('div', 'lab-pill-group');
    const btnPrev = el('button', 'lab-pill', '← Prev Stage');
    const btnNext = el('button', 'lab-pill', 'Next Stage →');
    const btnAuto = el('button', 'lab-pill' + (state.autoCycle ? ' is-active' : ''), state.autoCycle ? 'Auto-Cycle: ON' : 'Auto-Cycle: OFF');
    btnPrev.type = btnNext.type = btnAuto.type = 'button';
    pillGroup.appendChild(btnPrev);
    pillGroup.appendChild(btnNext);
    pillGroup.appendChild(btnAuto);

    const badge = el('span', 'lab-badge-status', 'Stage 01 / 06 · DFT / MD');
    toolbar.appendChild(pillGroup);
    toolbar.appendChild(badge);

    const stage = el('div', 'lab-stage');
    const canvas = el('canvas', 'lab-canvas');
    canvas.style.cursor = 'pointer';
    stage.appendChild(canvas);

    shell.appendChild(toolbar);
    shell.appendChild(stage);
    mountEl.innerHTML = '';
    mountEl.appendChild(shell);

    function syncSlideDomSteps(idx) {
      const slideRoot = mountEl.closest ? mountEl.closest('.slide') : null;
      if (!slideRoot) return;
      const items = slideRoot.querySelectorAll('[data-workflow-step]');
      for (let i = 0; i < items.length; i++) {
        const sIdx = parseInt(items[i].dataset.workflowStep, 10);
        items[i].classList.toggle('is-step-active', sIdx === idx);
      }
    }

    function selectStage(idx, fromExternalEvent) {
      const next = ((idx % STAGES.length) + STAGES.length) % STAGES.length;
      state.activeIdx = next;
      state.cycleTimer = 0;
      const st = STAGES[next];
      const lvl = st.colorKey === 'cardinal' ? 'danger' : (st.colorKey === 'teal' ? 'safe' : (st.colorKey === 'amber' ? 'warn' : 'info'));
      setStatusBadge(badge, 'Stage ' + st.num + ' / 06 · ' + st.title, lvl);
      syncSlideDomSteps(next);

      if (!fromExternalEvent) {
        try {
          window.dispatchEvent(new CustomEvent('slidedeck:workflow-step', {
            detail: { step: next, source: 'workflow-pipeline-lab' }
          }));
        } catch (e) {}
      }
      draw();
    }

    // Draw orthogonal polyline with directional arrowhead and animated data pulses
    function drawPipe(ctx, pts, col, active, phaseOffset, pal) {
      ctx.save();
      ctx.strokeStyle = active ? col : withAlpha(pal.axis, 0.55);
      ctx.lineWidth = active ? 2.4 : 1.5;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      // Arrowhead at end
      const pA = pts[pts.length - 2];
      const pB = pts[pts.length - 1];
      drawArrow(ctx, pA.x, pA.y, pB.x, pB.y, active ? col : withAlpha(pal.axis, 0.72), active ? 2.4 : 1.5, 8);

      // Animated data-packet pulse along polyline
      let totalLen = 0;
      const segLens = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        segLens.push(d);
        totalLen += d;
      }
      if (totalLen > 1) {
        const u = (state.pulsePhase + phaseOffset) % 1;
        let dist = u * totalLen;
        let px = pts[0].x;
        let py = pts[0].y;
        for (let i = 0; i < segLens.length; i++) {
          if (dist <= segLens[i] || i === segLens.length - 1) {
            const t = segLens[i] > 0 ? clamp(dist / segLens[i], 0, 1) : 0;
            px = lerp(pts[i].x, pts[i + 1].x, t);
            py = lerp(pts[i].y, pts[i + 1].y, t);
            break;
          }
          dist -= segLens[i];
        }
        ctx.fillStyle = active ? col : pal.teal;
        ctx.fillRect(px - 4, py - 4, 8, 8);
      }
      ctx.restore();
    }

    function draw() {
      const fit = fitCanvas(canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      fillStageBg(ctx, w, h, pal);

      // Reserve bottom strip for stage telemetry (always visible, even in layout-flow!)
      const compact = w < 460;
      const padX = compact ? 8 : 14;
      const padT = compact ? 8 : 14;
      const padB = compact ? 8 : 12;
      const teleH = compact ? 114 : (h >= 330 ? 96 : 84);
      const teleGap = compact ? 10 : 14;
      const flowH = Math.max(140, h - padT - padB - teleH - teleGap);

      // 2 rows x 3 cols grid of stage boxes
      const colGap = compact ? 12 : clamp(Math.floor(w * 0.045), 22, 42);
      const rowGap = compact ? 32 : clamp(Math.floor(flowH * 0.24), 40, 56);
      const boxW = Math.floor((w - padX * 2 - colGap * 2) / 3);
      const boxH = Math.min(compact ? 64 : 76, Math.floor((flowH - rowGap) * 0.5));
      const topY = padT + Math.max(0, Math.floor((flowH - (boxH * 2 + rowGap)) * 0.5));

      state.nodeRects = [];
      for (let i = 0; i < 6; i++) {
        const row = i < 3 ? 0 : 1;
        const col = i % 3;
        const bx = padX + col * (boxW + colGap);
        const by = topY + row * (boxH + rowGap);
        state.nodeRects.push({ x: bx, y: by, w: boxW, h: boxH });
      }

      // Draw directional inter-stage connectors first (behind boxes)
      const rects = state.nodeRects;
      const activeCol = pal[STAGES[state.activeIdx].colorKey] || pal.teal;

      // 0 -> 1
      drawPipe(ctx, [
        { x: rects[0].x + rects[0].w, y: rects[0].y + rects[0].h * 0.5 },
        { x: rects[1].x, y: rects[1].y + rects[1].h * 0.5 }
      ], activeCol, state.activeIdx === 0, 0.0, pal);

      // 1 -> 2
      drawPipe(ctx, [
        { x: rects[1].x + rects[1].w, y: rects[1].y + rects[1].h * 0.5 },
        { x: rects[2].x, y: rects[2].y + rects[2].h * 0.5 }
      ], activeCol, state.activeIdx === 1, 0.2, pal);

      // 2 -> 3 (clean mid-channel orthogonal Z connector between rows)
      const midY = topY + boxH + rowGap * 0.5;
      drawPipe(ctx, [
        { x: rects[2].x + rects[2].w * 0.5, y: rects[2].y + rects[2].h },
        { x: rects[2].x + rects[2].w * 0.5, y: midY },
        { x: rects[3].x + rects[3].w * 0.5, y: midY },
        { x: rects[3].x + rects[3].w * 0.5, y: rects[3].y }
      ], activeCol, state.activeIdx === 2, 0.4, pal);

      // 3 -> 4
      drawPipe(ctx, [
        { x: rects[3].x + rects[3].w, y: rects[3].y + rects[3].h * 0.5 },
        { x: rects[4].x, y: rects[4].y + rects[4].h * 0.5 }
      ], activeCol, state.activeIdx === 3, 0.6, pal);

      // 4 -> 5
      drawPipe(ctx, [
        { x: rects[4].x + rects[4].w, y: rects[4].y + rects[4].h * 0.5 },
        { x: rects[5].x, y: rects[5].y + rects[5].h * 0.5 }
      ], activeCol, state.activeIdx === 4, 0.8, pal);

      // Subtle dashed inner time-loop indicator between Stage 04 (Time & Topology) and Stage 03 (Stress & PK)
      ctx.save();
      ctx.strokeStyle = withAlpha(pal.amber, 0.52);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      const loopX1 = rects[3].x + rects[3].w * 0.72;
      const loopX2 = rects[2].x + rects[2].w * 0.28;
      const loopY = midY + 9;
      ctx.beginPath();
      ctx.moveTo(loopX1, rects[3].y);
      ctx.lineTo(loopX1, loopY);
      ctx.lineTo(loopX2, loopY);
      ctx.lineTo(loopX2, rects[2].y + rects[2].h);
      ctx.stroke();
      ctx.setLineDash([]);
      setFont(ctx, 15, true, 500);
      ctx.fillStyle = pal.amber;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawLabelBox(ctx, compact ? 't → t+Δt' : 't → t+Δt loop', 0.5 * (loopX1 + loopX2), midY, pal, { align: 'center', color: pal.amber, px: 15, mono: true, padY: 2 });
      ctx.restore();

      // Draw all 6 uniform-bordered Swiss-editorial stage boxes (no left vertical stripes!)
      const usePhoneStageLabels = boxW < 155;
      for (let i = 0; i < 6; i++) {
        const st = STAGES[i];
        const r = rects[i];
        const isAct = i === state.activeIdx;
        const isHov = i === state.hoverIdx;
        const accent = pal[st.colorKey] || pal.teal;
        const soft = pal[st.colorKey + 'Soft'] || pal.tealSoft;

        ctx.fillStyle = isAct ? soft : (isHov ? pal.surface2 : pal.surface);
        ctx.fillRect(r.x, r.y, r.w, r.h);

        ctx.strokeStyle = isAct ? accent : (isHov ? pal.text : pal.border);
        ctx.lineWidth = isAct ? 2.2 : 1.1;
        ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);

        // Top row inside box: Stage number + Title (strictly fitted inside box width)
        ctx.save();
        const padIn = compact ? 6 : 10;
        const topPad = compact ? 8 : 10;
        const botPad = compact ? 7 : 9;

        setFont(ctx, 15, true, 500);
        ctx.fillStyle = accent;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(st.num, r.x + padIn, r.y + topPad);
        const numW = ctx.measureText(st.num).width;
        const titleOff = Math.max(compact ? 23 : 26, Math.ceil(numW) + (compact ? 5 : 6));

        setFont(ctx, 15, false, 500);
        ctx.fillStyle = pal.text;
        const titleTxt = usePhoneStageLabels && st.phoneTitle ? st.phoneTitle : st.title;
        drawFittedText(ctx, titleTxt, r.x + padIn + titleOff, r.y + topPad, Math.max(24, r.w - padIn * 2 - titleOff));

        // Second row: crisp physical signature
        setFont(ctx, 15, false, 400);
        ctx.fillStyle = pal.textMuted;
        ctx.textBaseline = 'bottom';
        const subTxt = usePhoneStageLabels && st.phoneSub ? st.phoneSub : st.sub;
        drawFittedText(ctx, subTxt, r.x + padIn, r.y + r.h - botPad, Math.max(30, r.w - padIn * 2));
        ctx.restore();
      }

      /* --- Bottom Telemetry Strip (1x4 stacked on phone, 2x2 grid on desktop) --- */
      const st = STAGES[state.activeIdx];
      const accent = pal[st.colorKey] || pal.teal;
      const teleRect = { x: padX, y: h - padB - teleH, w: w - padX * 2, h: teleH };

      ctx.fillStyle = pal.surface;
      ctx.fillRect(teleRect.x, teleRect.y, teleRect.w, teleRect.h);
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(teleRect.x + 0.5, teleRect.y + 0.5, teleRect.w - 1, teleRect.h - 1);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      if (compact) {
        const rowH = teleRect.h / 4;
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        for (let rIdx = 1; rIdx < 4; rIdx++) {
          const ry = Math.round(teleRect.y + rIdx * rowH) + 0.5;
          ctx.beginPath();
          ctx.moveTo(teleRect.x + 4, ry);
          ctx.lineTo(teleRect.x + teleRect.w - 4, ry);
          ctx.stroke();
        }
        const rowsTele = [
          { k: 'IN', v: st.inputs, col: accent },
          { k: 'OP', v: st.operator, col: accent },
          { k: 'OUT', v: st.exports, col: pal.teal },
          { k: 'GATE', v: st.gate, col: pal.amber }
        ];
        for (let rIdx = 0; rIdx < rowsTele.length; rIdx++) {
          const ce = rowsTele[rIdx];
          const cy = teleRect.y + (rIdx + 0.5) * rowH;
          const cx = teleRect.x + 8;
          setFont(ctx, 15, true, 500);
          ctx.fillStyle = ce.col;
          const kLabel = ce.k + ': ';
          ctx.fillText(kLabel, cx, cy);
          const kw = ctx.measureText(kLabel).width;

          setFont(ctx, 15, false, 500);
          ctx.fillStyle = pal.text;
          const maxW = Math.max(40, teleRect.x + teleRect.w - 8 - (cx + kw));
          drawFittedText(ctx, ce.v, cx + kw, cy, maxW);
        }
      } else {
        // Center hairlines dividing 2x2 cells
        const midTX = teleRect.x + Math.floor(teleRect.w * 0.5);
        const midTY = teleRect.y + Math.floor(teleRect.h * 0.5);
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(midTX, teleRect.y + 4);
        ctx.lineTo(midTX, teleRect.y + teleRect.h - 4);
        ctx.moveTo(teleRect.x + 4, midTY);
        ctx.lineTo(teleRect.x + teleRect.w - 4, midTY);
        ctx.stroke();

        const cells = [
          { k: 'INPUTS', v: st.inputs, x: teleRect.x + 12, rightLim: midTX - 8, y: teleRect.y + teleRect.h * 0.25, col: accent },
          { k: 'OPERATOR', v: st.operator, x: midTX + 12, rightLim: teleRect.x + teleRect.w - 8, y: teleRect.y + teleRect.h * 0.25, col: accent },
          { k: 'EXPORTS', v: st.exports, x: teleRect.x + 12, rightLim: midTX - 8, y: teleRect.y + teleRect.h * 0.75, col: pal.teal },
          { k: 'GATE', v: st.gate, x: midTX + 12, rightLim: teleRect.x + teleRect.w - 8, y: teleRect.y + teleRect.h * 0.75, col: pal.amber }
        ];

        for (let c = 0; c < cells.length; c++) {
          const ce = cells[c];
          setFont(ctx, 15, true, 500);
          ctx.fillStyle = ce.col;
          const kLabel = ce.k + ': ';
          ctx.fillText(kLabel, ce.x, ce.y);
          const kw = ctx.measureText(kLabel).width;

          setFont(ctx, 15, false, 500);
          ctx.fillStyle = pal.text;
          const maxW = Math.max(30, ce.rightLim - (ce.x + kw));
          drawFittedText(ctx, ce.v, ce.x + kw, ce.y, maxW);
        }
      }
    }

    function hitStage(pt) {
      for (let i = 0; i < state.nodeRects.length; i++) {
        const r = state.nodeRects[i];
        if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
          return i;
        }
      }
      return -1;
    }

    bag.on(btnPrev, 'click', function () {
      pauseAuto(api);
      state.autoCycle = false;
      btnAuto.textContent = 'Auto-Cycle: OFF';
      btnAuto.classList.remove('is-active');
      selectStage(state.activeIdx - 1, false);
    });

    bag.on(btnNext, 'click', function () {
      pauseAuto(api);
      state.autoCycle = false;
      btnAuto.textContent = 'Auto-Cycle: OFF';
      btnAuto.classList.remove('is-active');
      selectStage(state.activeIdx + 1, false);
    });

    bag.on(btnAuto, 'click', function () {
      pauseAuto(api);
      state.autoCycle = !state.autoCycle;
      btnAuto.textContent = state.autoCycle ? 'Auto-Cycle: ON' : 'Auto-Cycle: OFF';
      btnAuto.classList.toggle('is-active', state.autoCycle);
      state.cycleTimer = 0;
    });

    bag.on(canvas, 'pointermove', function (ev) {
      const idx = hitStage(getPointerPos(canvas, ev));
      if (idx !== state.hoverIdx) {
        state.hoverIdx = idx;
        canvas.style.cursor = idx >= 0 ? 'pointer' : 'default';
        draw();
      }
    });

    bag.on(canvas, 'pointerleave', function () {
      if (state.hoverIdx !== -1) {
        state.hoverIdx = -1;
        draw();
      }
    });

    bag.on(canvas, 'click', function (ev) {
      const idx = hitStage(getPointerPos(canvas, ev));
      if (idx >= 0) {
        pauseAuto(api);
        state.autoCycle = false;
        btnAuto.textContent = 'Auto-Cycle: OFF';
        btnAuto.classList.remove('is-active');
        selectStage(idx, false);
      }
    });

    // Bidirectional sync with slide DOM [data-workflow-step] clicks
    bag.on(window, 'slidedeck:workflow-step', function (ev) {
      const det = ev && ev.detail;
      if (!det || det.source === 'workflow-pipeline-lab') return;
      if (typeof det.step === 'number' && !isNaN(det.step)) {
        state.autoCycle = false;
        btnAuto.textContent = 'Auto-Cycle: OFF';
        btnAuto.classList.remove('is-active');
        selectStage(det.step, true);
      }
    });

    bag.loop(api, function (dt) {
      if (!isSlideActive(api)) return;
      state.pulsePhase = (state.pulsePhase + dt * 0.45) % 1;
      if (state.autoCycle) {
        state.cycleTimer += dt;
        if (state.cycleTimer >= 3.6) {
          state.cycleTimer = 0;
          selectStage(state.activeIdx + 1, false);
          return;
        }
      }
      draw();
    });

    bag.observe(stage, draw);
    selectStage(state.activeIdx, true);

    return {
      onResize: draw,
      onThemeChange: draw,
      destroy: function () {
        bag.clear();
        mountEl.innerHTML = '';
      }
    };
  });
})();
