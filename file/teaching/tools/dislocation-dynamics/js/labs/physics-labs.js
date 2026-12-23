/* ==========================================================================
 * Dislocation Dynamics Interactive Slide Studio
 * Physics Labs 1-10 (hero-dislocation-network, slip-wave-lab, through cross-slip-lab)
 * Swiss-Editorial Drafting Aesthetic · Dual Theme (Dark Studio / Light Paper)
 * Strict >= 15px Canvas Font Floor
 * ========================================================================== */

(function () {
  'use strict';

  const SLIDE_DECK = (window.SLIDE_DECK = window.SLIDE_DECK || {});
  SLIDE_DECK.labs = SLIDE_DECK.labs || {};
  if (typeof SLIDE_DECK.registerLab !== 'function') {
    SLIDE_DECK.registerLab = function (id, fn) {
      SLIDE_DECK.labs[id] = fn;
    };
  }

  /* ========================================================================
   * Shared Math, Palette, HiDPI Canvas, Drafting, and DOM Utilities
   * ======================================================================== */

  const FONT_SANS = '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_MONO = '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getPal(api) {
    const raw = (api && typeof api.getPalette === 'function' ? api.getPalette() : null) || {};
    const isLight = raw.theme === 'light';
    if (isLight) {
      return {
        theme: 'light',
        bg: raw.bg || raw.canvasBg || '#F6F4EE',
        surface: raw.surface || '#FFFFFF',
        surface2: raw.surface2 || '#ECE8DF',
        grid: raw.grid || 'rgba(26, 25, 23, 0.06)',
        axis: raw.axis || 'rgba(26, 25, 23, 0.45)',
        text: raw.text || raw.ink || '#1A1917',
        textMuted: raw.textMuted || raw.inkMuted || '#5C5850',
        border: raw.border || 'rgba(26, 25, 23, 0.18)',
        cardinal: raw.cardinal || '#8C1515',
        cardinalSoft: raw.cardinalSoft || 'rgba(140, 21, 21, 0.12)',
        teal: raw.teal || '#175E54',
        tealSoft: raw.tealSoft || 'rgba(23, 94, 84, 0.12)',
        amber: raw.amber || '#9A5A12',
        amberSoft: raw.amberSoft || 'rgba(154, 90, 18, 0.12)',
        blue: raw.blue || '#23538A',
        blueSoft: raw.blueSoft || 'rgba(35, 83, 138, 0.12)',
        white: raw.white || '#FFFFFF'
      };
    }
    return {
      theme: 'dark',
      bg: raw.bg || raw.canvasBg || '#141413',
      surface: raw.surface || '#1A1A18',
      surface2: raw.surface2 || '#232320',
      grid: raw.grid || 'rgba(236, 232, 224, 0.05)',
      axis: raw.axis || 'rgba(236, 232, 224, 0.44)',
      text: raw.text || raw.ink || '#ECE8DF',
      textMuted: raw.textMuted || raw.inkMuted || '#9E988C',
      border: raw.border || 'rgba(236, 232, 224, 0.18)',
      cardinal: raw.cardinal || '#D14D41',
      cardinalSoft: raw.cardinalSoft || 'rgba(209, 77, 65, 0.16)',
      teal: raw.teal || '#52A391',
      tealSoft: raw.tealSoft || 'rgba(82, 163, 145, 0.16)',
      amber: raw.amber || '#D49B38',
      amberSoft: raw.amberSoft || 'rgba(212, 155, 56, 0.16)',
      blue: raw.blue || '#6B96C2',
      blueSoft: raw.blueSoft || 'rgba(107, 150, 194, 0.16)',
      white: raw.white || '#F5F2EB'
    };
  }

  function setFont(ctx, px, mono, weight) {
    const size = Math.max(15, Math.round(px || 15));
    const w = weight || 400;
    ctx.font = w + ' ' + size + 'px ' + (mono ? FONT_MONO : FONT_SANS);
  }

  function drawFittedText(ctx, text, x, y, maxW) {
    if (SLIDE_DECK.labUtils && typeof SLIDE_DECK.labUtils.drawFittedText === 'function') {
      return SLIDE_DECK.labUtils.drawFittedText(ctx, text, x, y, maxW);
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
    if (!canvas) return { ctx: null, w: 0, h: 0, dpr: 1, ready: false };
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
    const dpr = Math.max(1, Math.min(2.5, window.devicePixelRatio || 1));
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

  function drawGrid(ctx, w, h, pal, step) {
    const sp = step || 36;
    ctx.save();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let x = sp; x < w; x += sp) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }
    for (let y = sp; y < h; y += sp) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) return;
    const hl = Math.min(headLen || 10, len * 0.45);
    const ang = Math.atan2(dy, dx);
    const ux = dx / len;
    const uy = dy / len;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw || 2;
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

  function drawDislocationSymbol(ctx, x, y, sign, color, scale) {
    const s = scale || 10;
    const sgn = sign >= 0 ? 1 : -1;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.lineTo(x + s, y);
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - sgn * s * 1.15);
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

  function pauseAuto(api) {
    if (api && typeof api.pauseAutoplay === 'function') {
      api.pauseAutoplay();
    }
  }

  function createBag() {
    const listeners = [];
    const loops = [];
    const observers = [];
    return {
      on: function (el, type, fn, opts) {
        if (!el) return;
        el.addEventListener(type, fn, opts);
        listeners.push({ el: el, type: type, fn: fn, opts: opts });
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
        for (let i = 0; i < listeners.length; i++) {
          const it = listeners[i];
          it.el.removeEventListener(it.type, it.fn, it.opts);
        }
        listeners.length = 0;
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

  function parseMathTokens(str) {
    const s = String(str);
    const out = [];
    let i = 0;
    let buf = '';
    function flush() {
      if (buf) {
        out.push({ kind: 'text', t: buf });
        buf = '';
      }
    }
    while (i < s.length) {
      const ch = s.charAt(i);
      if ((ch === '_' || ch === '^') && i + 1 < s.length) {
        const kind = ch === '_' ? 'sub' : 'sup';
        if (s.charAt(i + 1) === '{') {
          const close = s.indexOf('}', i + 2);
          if (close > i + 2) {
            flush();
            out.push({ kind: kind, t: s.slice(i + 2, close) });
            i = close + 1;
            continue;
          }
        } else {
          const rest = s.slice(i + 1);
          const m = rest.match(/^[A-Za-z0-9α-ωΑ-Ω∞±+\-−]+/);
          if (m) {
            flush();
            out.push({ kind: kind, t: m[0] });
            i += 1 + m[0].length;
            continue;
          }
        }
      }
      buf += ch;
      i++;
    }
    flush();
    return out;
  }

  function drawMathRun(ctx, str, x, y, opts) {
    const o = opts || {};
    const tokens = parseMathTokens(str);
    const hasScript = tokens.some(function (tk) { return tk.kind !== 'text'; });
    const basePx = Math.max(hasScript ? 16 : 15, Math.round(o.px || 15));
    const scriptPx = 15; // Strict >= 15px Canvas font floor
    const mono = Boolean(o.mono);
    const weight = o.weight || 400;
    const align = o.align || 'left';
    const baseline = o.baseline || 'middle';
    const color = o.color || ctx.fillStyle;

    ctx.save();
    const widths = [];
    let totalW = 0;
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      setFont(ctx, tk.kind === 'text' ? basePx : scriptPx, mono, weight);
      const tw = ctx.measureText(tk.t).width;
      widths.push(tw);
      totalW += tw;
    }

    let cx = x;
    if (align === 'center') cx = x - totalW * 0.5;
    else if (align === 'right') cx = x - totalW;

    let midY = y;
    if (baseline === 'top') midY = y + basePx * 0.54;
    else if (baseline === 'bottom') midY = y - basePx * 0.52;

    if (o.bg) {
      const padX = o.padX !== undefined ? o.padX : 6;
      const padY = o.padY !== undefined ? o.padY : 3;
      const boxH = basePx + padY * 2 + (hasScript ? 3 : 0);
      ctx.fillStyle = o.bg;
      ctx.fillRect(cx - padX, midY - boxH * 0.5, totalW + padX * 2, boxH);
      if (o.border) {
        ctx.strokeStyle = o.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - padX + 0.5, midY - boxH * 0.5 + 0.5, totalW + padX * 2 - 1, boxH - 1);
      }
    }

    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      setFont(ctx, tk.kind === 'text' ? basePx : scriptPx, mono, weight);
      const dy = tk.kind === 'sub' ? 4.2 : (tk.kind === 'sup' ? -4.8 : 0);
      ctx.fillText(tk.t, cx, midY + dy);
      cx += widths[i];
    }
    ctx.restore();
    return totalW;
  }

  function divergingRGB(valNorm, isLight) {
    const t = clamp(valNorm, -1, 1);
    const s = Math.abs(t);
    const e = Math.pow(s, 0.78);
    if (isLight) {
      const zR = 246, zG = 244, zB = 238;
      if (t >= 0) {
        return [
          Math.round(lerp(zR, 152, e)),
          Math.round(lerp(zG, 24, e)),
          Math.round(lerp(zB, 24, e))
        ];
      }
      return [
        Math.round(lerp(zR, 28, e)),
        Math.round(lerp(zG, 78, e)),
        Math.round(lerp(zB, 138, e))
      ];
    }
    const zR = 26, zG = 26, zB = 24;
    if (t >= 0) {
      return [
        Math.round(lerp(zR, 214, e)),
        Math.round(lerp(zG, 76, e)),
        Math.round(lerp(zB, 64, e))
      ];
    }
    return [
      Math.round(lerp(zR, 82, e)),
      Math.round(lerp(zG, 146, e)),
      Math.round(lerp(zB, 204, e))
    ];
  }

  function sequentialRGB(valNorm, isLight) {
    const e = Math.pow(clamp(valNorm, 0, 1), 0.75);
    if (isLight) {
      return [
        Math.round(lerp(246, 152, e)),
        Math.round(lerp(244, 28, e)),
        Math.round(lerp(238, 26, e))
      ];
    }
    return [
      Math.round(lerp(24, 218, e)),
      Math.round(lerp(24, 154, e)),
      Math.round(lerp(22, 62, e))
    ];
  }

  function project3D(x, y, z, yaw, pitch, cx, cy, scale) {
    const cyaw = Math.cos(yaw);
    const syaw = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    const x1 = x * cyaw - z * syaw;
    const z1 = x * syaw + z * cyaw;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    const persp = 1 / (1 + z2 * 0.14);
    return {
      x: cx + x1 * scale * persp,
      y: cy - y2 * scale * persp,
      z: z2,
      scale: persp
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

  function el(tag, cls, htmlMath) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (htmlMath !== undefined && htmlMath !== null) {
      node.innerHTML = formatMathHtml(htmlMath);
    }
    return node;
  }

  function createReadoutChip(keyText, valText) {
    const chip = el('div', 'lab-readout-chip');
    const k = el('span', 'lab-readout-key', keyText);
    const v = el('span', 'lab-readout-val');
    v.textContent = valText;
    chip.appendChild(k);
    chip.appendChild(v);
    return {
      chip: chip,
      valEl: v,
      set: function (txt) {
        v.textContent = txt;
      }
    };
  }

  function createSliderControl(labelText, opts, onInput, api) {
    const wrap = el('div', 'lab-control');
    const head = el('div', 'lab-control-head');
    const lbl = el('span', '', labelText);
    const val = el('span', 'lab-readout-val');
    val.textContent = opts.format ? opts.format(opts.value) : String(opts.value);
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

    function handler() {
      pauseAuto(api);
      const num = parseFloat(input.value);
      val.textContent = opts.format ? opts.format(num) : String(num);
      if (onInput) onInput(num);
    }

    return {
      wrap: wrap,
      input: input,
      valEl: val,
      handler: handler,
      setValue: function (num) {
        input.value = String(num);
        val.textContent = opts.format ? opts.format(num) : String(num);
      }
    };
  }

  function createPillGroup(items, activeId, onSelect, api, bag) {
    const group = el('div', 'lab-pill-group');
    const buttons = {};
    items.forEach(function (it) {
      const btn = el('button', 'lab-pill' + (it.id === activeId ? ' is-active' : ''), it.label);
      btn.type = 'button';
      buttons[it.id] = btn;
      bag.on(btn, 'click', function () {
        pauseAuto(api);
        setActive(it.id);
        if (onSelect) onSelect(it.id);
      });
      group.appendChild(btn);
    });

    function setActive(id) {
      Object.keys(buttons).forEach(function (k) {
        buttons[k].classList.toggle('is-active', k === id);
      });
    }

    return {
      el: group,
      buttons: buttons,
      setActive: setActive,
      setLabel: function (id, txt) {
        if (buttons[id]) buttons[id].innerHTML = formatMathHtml(txt);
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

  function makeShell(mountEl) {
    const shell = el('div', 'lab-shell');
    const toolbar = el('div', 'lab-toolbar');
    const stage = el('div', 'lab-stage');
    stage.style.touchAction = 'pan-y';
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    canvas.style.touchAction = 'pan-y';
    stage.appendChild(canvas);
    const readouts = el('div', 'lab-readout-row');
    const controls = el('div', 'lab-controls-grid');

    shell.appendChild(toolbar);
    shell.appendChild(stage);
    shell.appendChild(readouts);
    shell.appendChild(controls);

    mountEl.innerHTML = '';
    mountEl.appendChild(shell);

    return {
      shell: shell,
      toolbar: toolbar,
      stage: stage,
      canvas: canvas,
      readouts: readouts,
      controls: controls
    };
  }

  function fmtSci(val) {
    if (!isFinite(val)) return '0';
    const av = Math.abs(val);
    if (av === 0) return '0.00';
    if (av >= 0.01 && av < 1000) return val.toFixed(av >= 100 ? 1 : 2);
    const exp = Math.floor(Math.log10(av));
    const mant = val / Math.pow(10, exp);
    return mant.toFixed(1) + '×10' + toSupInt(exp);
  }

  function toSupInt(n) {
    const map = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
    return String(n).split('').map(function (c) { return map[c] || c; }).join('');
  }

  /* ========================================================================
   * LAB 1: hero-dislocation-network (Slide 1 Hero Background Canvas)
   * ======================================================================== */

  SLIDE_DECK.registerLab('hero-dislocation-network', function (mountEl, api) {
    const bag = createBag();
    mountEl.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.cursor = 'default';
    mountEl.appendChild(canvas);

    // Normalized pointer state + spring-damper physics for stress vector & tilt
    let targetPtrX = 0.25;
    let targetPtrY = -0.15;
    let curX = 0.25, velX = 0;
    let curY = -0.15, velY = 0;
    let elapsed = 0;
    let active = true;

    bag.on(window, 'pointermove', function (ev) {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      targetPtrX = clamp((ev.clientX / vw) * 2 - 1, -1, 1);
      targetPtrY = clamp((ev.clientY / vh) * 2 - 1, -1, 1);
    }, { passive: true });

    bag.on(window, 'pointerleave', function () {
      targetPtrX = 0.2;
      targetPtrY = -0.12;
    }, { passive: true });

    // FCC crystal cube vertices [-1, 1]^3
    const cubeVerts = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1,  1], [1, -1,  1], [1, 1,  1], [-1, 1,  1]
    ];
    const cubeEdges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7]
    ];

    // Two subtle {111} octahedral planes inside the cube
    const slipPlanes = [
      [[1, 1, -1], [1, -1, 1], [-1, 1, 1]],
      [[-1, -1, 1], [-1, 1, -1], [1, -1, -1]]
    ];

    // Triple-node junctions (base positions + slip directions)
    const junctions = [
      { base: [0.22, 0.16, 0.12], dir: [0.707, -0.707, 0], shift: 0 },
      { base: [-0.26, -0.20, -0.14], dir: [0, 0.707, -0.707], shift: 0 }
    ];

    // Pinned dislocation segments anchored to cube faces & triple-node junctions
    const arcs = [
      // Arms meeting at Junction 0
      { p0: 'j0', p1: [0.88, 0.62, -0.50], bowDir: [-0.45, 0.75, 0.48], rssCoupling: [0.42, 0.28], colorKey: 'cardinal', phase: 0.2 },
      { p0: 'j0', p1: [0.68, -0.76, 0.56], bowDir: [0.62, 0.35, -0.68], rssCoupling: [-0.36, 0.34], colorKey: 'teal', phase: 1.4 },
      { p0: 'j0', p1: [-0.62, 0.78, 0.52], bowDir: [0.35, 0.55, 0.75], rssCoupling: [0.26, -0.40], colorKey: 'amber', phase: 2.3 },
      // Junction link between J0 and J1
      { p0: 'j0', p1: 'j1', bowDir: [0.55, -0.42, 0.72], rssCoupling: [0.18, 0.16], colorKey: 'cardinal', isJunction: true, phase: 0.8 },
      // Arms meeting at Junction 1
      { p0: 'j1', p1: [-0.88, -0.58, 0.54], bowDir: [-0.52, 0.70, 0.48], rssCoupling: [-0.40, -0.25], colorKey: 'blue', phase: 3.1 },
      { p0: 'j1', p1: [-0.64, 0.52, -0.82], bowDir: [0.68, 0.48, 0.55], rssCoupling: [0.32, -0.35], colorKey: 'teal', phase: 4.0 },
      { p0: 'j1', p1: [0.58, -0.82, -0.46], bowDir: [0.42, -0.62, -0.65], rssCoupling: [-0.28, 0.38], colorKey: 'amber', phase: 5.1 },
      // Two gliding arcs on exterior {111} traces
      { p0: [-0.85, 0.22, 0.62], p1: [0.35, -0.86, 0.72], bowDir: [0.58, 0.58, 0.58], rssCoupling: [0.44, -0.30], colorKey: 'cardinal', phase: 1.9 },
      { p0: [-0.48, -0.82, -0.56], p1: [0.84, 0.34, -0.64], bowDir: [-0.58, 0.58, -0.58], rssCoupling: [-0.34, 0.42], colorKey: 'teal', phase: 3.7 }
    ];

    function resolveNode(ref) {
      if (ref === 'j0') {
        const j = junctions[0];
        return [
          j.base[0] + j.dir[0] * j.shift,
          j.base[1] + j.dir[1] * j.shift,
          j.base[2] + j.dir[2] * j.shift
        ];
      }
      if (ref === 'j1') {
        const j = junctions[1];
        return [
          j.base[0] + j.dir[0] * j.shift,
          j.base[1] + j.dir[1] * j.shift,
          j.base[2] + j.dir[2] * j.shift
        ];
      }
      return ref;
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
      drawGrid(ctx, w, h, pal, 44);

      const cx = w > 760 ? w * 0.70 : w * 0.58;
      const cy = h * 0.50;
      const scale = Math.min(w * (w > 760 ? 0.24 : 0.34), h * 0.34);

      const yaw = 0.58 + curX * 0.26 + Math.sin(elapsed * 0.24) * 0.06;
      const pitch = 0.34 + curY * 0.18 + Math.cos(elapsed * 0.19) * 0.04;

      // Update triple-node junction glide shifts along intersection lines
      junctions[0].shift = 0.14 * (curX * 0.7 - curY * 0.4) + 0.03 * Math.sin(elapsed * 0.85);
      junctions[1].shift = 0.14 * (-curX * 0.5 + curY * 0.6) + 0.03 * Math.cos(elapsed * 0.72);

      // Project cube vertices
      const projV = cubeVerts.map(function (v) {
        return project3D(v[0], v[1], v[2], yaw, pitch, cx, cy, scale);
      });

      // Draw subtle {111} octahedral slip plane polygons
      ctx.save();
      slipPlanes.forEach(function (tri, idx) {
        const pts = tri.map(function (v) {
          return project3D(v[0], v[1], v[2], yaw, pitch, cx, cy, scale);
        });
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.closePath();
        ctx.fillStyle = withAlpha(idx === 0 ? pal.cardinal : pal.teal, isLight ? 0.04 : 0.05);
        ctx.fill();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = withAlpha(pal.text, isLight ? 0.12 : 0.11);
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      ctx.restore();

      // Draw cube edges (depth-shaded)
      cubeEdges.forEach(function (e) {
        const a = projV[e[0]];
        const b = projV[e[1]];
        const depth = (a.z + b.z) * 0.5;
        const alpha = depth > 0 ? (isLight ? 0.24 : 0.22) : (isLight ? 0.12 : 0.11);
        ctx.save();
        ctx.strokeStyle = withAlpha(pal.text, alpha);
        ctx.lineWidth = depth > 0 ? 1.3 : 1.0;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      });

      // Draw curved bowing dislocation segments
      arcs.forEach(function (arc) {
        const a3 = resolveNode(arc.p0);
        const b3 = resolveNode(arc.p1);
        const rss = arc.rssCoupling[0] * curX + arc.rssCoupling[1] * curY;
        const ambient = 0.08 * Math.sin(elapsed * 0.9 + arc.phase);
        const bow = (arc.isJunction ? 0.07 : 0.28) + rss * (arc.isJunction ? 0.06 : 0.42) + ambient;
        const col = pal[arc.colorKey] || pal.cardinal;

        const samples = 24;
        ctx.save();
        ctx.strokeStyle = withAlpha(col, arc.isJunction ? (isLight ? 0.88 : 0.92) : (isLight ? 0.68 : 0.74));
        ctx.lineWidth = arc.isJunction ? 3.0 : 2.0;
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const s = i / samples;
          const arch = Math.sin(Math.PI * s) * bow;
          const px = lerp(a3[0], b3[0], s) + arc.bowDir[0] * arch;
          const py = lerp(a3[1], b3[1], s) + arc.bowDir[1] * arch;
          const pz = lerp(a3[2], b3[2], s) + arc.bowDir[2] * arch;
          const pr = project3D(px, py, pz, yaw, pitch, cx, cy, scale);
          if (i === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        }
        ctx.stroke();

        // Subtle square pinning nodes on cube boundary
        [a3, b3].forEach(function (pt, idx) {
          const ref = idx === 0 ? arc.p0 : arc.p1;
          if (ref === 'j0' || ref === 'j1') return;
          const pr = project3D(pt[0], pt[1], pt[2], yaw, pitch, cx, cy, scale);
          ctx.fillStyle = withAlpha(pal.text, isLight ? 0.45 : 0.42);
          ctx.fillRect(pr.x - 2.5, pr.y - 2.5, 5, 5);
        });
        ctx.restore();
      });

      // Highlight the two triple-node junctions
      ['j0', 'j1'].forEach(function (id) {
        const pt = resolveNode(id);
        const pr = project3D(pt[0], pt[1], pt[2], yaw, pitch, cx, cy, scale);
        ctx.save();
        ctx.fillStyle = pal.bg;
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2;
        ctx.fillRect(pr.x - 4.5, pr.y - 4.5, 9, 9);
        ctx.strokeRect(pr.x - 4.5, pr.y - 4.5, 9, 9);
        ctx.restore();
      });

      // Subtle crystallographic orientation triad in lower right
      if (w > 520 && h > 300) {
        const ox = w - 76;
        const oy = h - 68;
        const tLen = 28;
        const axes = [
          { v: [1, 0, 0], lbl: '[100]', col: pal.cardinal },
          { v: [0, 1, 0], lbl: '[010]', col: pal.teal },
          { v: [0, 0, 1], lbl: '[001]', col: pal.blue }
        ];
        axes.forEach(function (ax) {
          const p0 = project3D(0, 0, 0, yaw, pitch, ox, oy, tLen);
          const p1 = project3D(ax.v[0], ax.v[1], ax.v[2], yaw, pitch, ox, oy, tLen);
          drawArrow(ctx, p0.x, p0.y, p1.x, p1.y, withAlpha(ax.col, 0.72), 1.5, 6);
        });
        setFont(ctx, 15, true, 400);
        ctx.fillStyle = withAlpha(pal.textMuted, 0.75);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText('FCC {111} ⟨110⟩', w - 20, h - 14);
      }
    }

    bag.loop(api, function (dt) {
      if (!active) return;
      elapsed += dt;
      // Critically damped spring-damper for smooth pointer response
      const k = 28;
      const damp = 9.5;
      velX += (k * (targetPtrX - curX) - damp * velX) * dt;
      velY += (k * (targetPtrY - curY) - damp * velY) * dt;
      curX += velX * dt;
      curY += velY * dt;
      draw();
    });

    bag.observe(mountEl, draw);
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onActivate: function () { active = true; draw(); },
      onDeactivate: function () { active = false; },
      destroy: function () { bag.clear(); }
    };
  });

  /* ========================================================================
   * LAB 1B: slip-wave-lab (Slide 2: Why Metals Yield Early - Rigid vs. Glide)
   * ======================================================================== */

  SLIDE_DECK.registerLab('slip-wave-lab', function (mountEl, api, opts) {
    const cfg = opts || (api && api.opts) || {};
    const bag = createBag();
    const ui = makeShell(mountEl);

    const NCOLS = 10;
    let mode = (cfg.initialMode && ['compare', 'rigid', 'glide'].indexOf(cfg.initialMode) !== -1)
      ? cfg.initialMode
      : 'compare';
    let tauNorm = cfg.initialTau != null ? clamp(Number(cfg.initialTau), 0.001, 1.2) : 0.10;
    let running = true;
    let active = true;

    let animTime = 0;
    let glidePhase = 0.18;
    let rigidPhase = 0.0;

    const modePills = createPillGroup([
      { id: 'compare', label: 'Compare Both' },
      { id: 'rigid', label: 'Rigid Block Shear' },
      { id: 'glide', label: 'Dislocation Glide' }
    ], mode, function (id) {
      mode = id;
      updateReadouts();
      draw();
    }, api, bag);

    const actionWrap = el('div', 'lab-pill-group');
    const playBtn = el('button', 'lab-pill is-active', 'Pause');
    playBtn.type = 'button';
    const resetBtn = el('button', 'lab-pill', 'Reset');
    resetBtn.type = 'button';
    actionWrap.appendChild(playBtn);
    actionWrap.appendChild(resetBtn);

    const statusBadge = el('span', 'lab-badge-status is-safe', 'Dislocation Glides · Rigid Block Locked');

    if (!cfg.lockMode) {
      ui.toolbar.appendChild(modePills.el);
    }
    ui.toolbar.appendChild(actionWrap);
    ui.toolbar.appendChild(statusBadge);

    const rMode = createReadoutChip('Mode', 'Compare');
    const rBonds = createReadoutChip('Active Bonds', 'All 10 vs. 1');
    const rReq = createReadoutChip('Required τ/μ', '0.16 vs. 10⁻⁴');
    const rStep = createReadoutChip('Surface Step', '0.0 / 0.0 b');
    ui.readouts.appendChild(rMode.chip);
    ui.readouts.appendChild(rBonds.chip);
    ui.readouts.appendChild(rReq.chip);
    ui.readouts.appendChild(rStep.chip);

    const slTau = createSliderControl('Applied Shear τ / τ_{th}', {
      min: 0.001, max: 1.200, step: 0.001, value: tauNorm,
      format: function (v) { return v < 0.05 ? v.toFixed(3) : v.toFixed(2); }
    }, function (v) {
      tauNorm = v;
      if (tauNorm < 1.0) rigidPhase = 0;
      updateReadouts();
      draw();
    }, api);
    bag.on(slTau.input, 'input', slTau.handler);
    ui.controls.appendChild(slTau.wrap);

    bag.on(playBtn, 'click', function () {
      pauseAuto(api);
      running = !running;
      playBtn.textContent = running ? 'Pause' : 'Play';
      playBtn.classList.toggle('is-active', running);
    });
    bag.on(resetBtn, 'click', function () {
      pauseAuto(api);
      animTime = 0;
      glidePhase = 0.0;
      rigidPhase = 0.0;
      updateReadouts();
      draw();
    });

    function pnStep(xi, wCore) {
      const w = wCore || 0.85;
      return 0.5 + 0.5 * Math.tanh(xi / w);
    }

    function getGlideState() {
      const xStart = -2.6;
      const xEnd = NCOLS + 2.4;
      let xCore;
      if (glidePhase < 0.78) {
        xCore = lerp(xStart, xEnd, glidePhase / 0.78);
      } else {
        xCore = xEnd;
      }
      const stepB = pnStep(xCore - (NCOLS - 1), 0.85);
      const inCrystal = xCore >= -0.6 && xCore <= NCOLS - 0.4;
      return { xCore: xCore, stepB: stepB, inCrystal: inCrystal };
    }

    function getRigidState() {
      if (tauNorm < 1.0) {
        const uEq = Math.asin(clamp(tauNorm, 0, 0.999)) / (2 * Math.PI);
        const tremor = running ? 0.012 * tauNorm * Math.sin(animTime * 5.2) : 0;
        const u = clamp(uEq + tremor, 0, 0.25);
        return { u: u, stepB: 0, strain: clamp(tauNorm, 0.14, 1.0), flash: 0, snapped: false };
      }
      if (rigidPhase < 0.36) {
        const t = rigidPhase / 0.36;
        return { u: lerp(0, 0.34, t), stepB: 0, strain: lerp(0.45, 1.0, t), flash: 0, snapped: false };
      }
      if (rigidPhase < 0.50) {
        const t = (rigidPhase - 0.36) / 0.14;
        const sm = t * t * (3 - 2 * t);
        return { u: lerp(0.34, 1.0, sm), stepB: sm, strain: 1.0 - 0.7 * sm, flash: Math.sin(Math.PI * t), snapped: sm > 0.65 };
      }
      return { u: 1.0, stepB: 1.0, strain: 0.0, flash: 0, snapped: true };
    }

    function updateReadouts() {
      const gs = getGlideState();
      const rs = getRigidState();
      if (mode === 'rigid') {
        rMode.set('Rigid Shear');
        rBonds.set('All ' + NCOLS + ' / ' + NCOLS);
        rReq.set('1/2π ≈ 0.16');
        rStep.set(rs.snapped ? '1.00 b (Snap)' : rs.u.toFixed(2) + ' b (Elas)');
        if (tauNorm >= 1.0) {
          setStatusBadge(statusBadge, 'Simultaneous Snap · τ ≥ τ_{th}', 'danger');
        } else {
          setStatusBadge(statusBadge, 'Rigid Block Locked · Needs τ ≥ τ_{th}', 'warn');
        }
      } else if (mode === 'glide') {
        rMode.set('Edge Glide');
        rBonds.set('1 / ' + NCOLS + ' col');
        rReq.set('~ 10⁻⁴');
        rStep.set(gs.stepB.toFixed(2) + ' b');
        setStatusBadge(statusBadge, 'Sequential Flip · Yields at τ ~ 10⁻⁴ μ', 'safe');
      } else {
        rMode.set('Compare');
        rBonds.set('All ' + NCOLS + ' vs. 1');
        rReq.set('0.16 vs. 10⁻⁴');
        rStep.set('R ' + rs.stepB.toFixed(1) + ' / G ' + gs.stepB.toFixed(1) + ' b');
        if (tauNorm >= 1.0) {
          setStatusBadge(statusBadge, 'Above Frenkel Limit · Both Yield', 'danger');
        } else {
          setStatusBadge(statusBadge, 'Dislocation Glides · Rigid Block Locked', 'safe');
        }
      }
    }

    function drawCrystalPanel(ctx, box, kind, pal, isCompare) {
      const gs = getGlideState();
      const rs = getRigidState();
      const isRigid = kind === 'rigid';

      // Panel header (strict >= 15px, left title + right status tag)
      const headY = box.y + 17;
      setFont(ctx, 15, false, 500);
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(isRigid ? 'Rigid Block Shear' : 'Edge Dislocation Glide', box.x + 14, headY);

      if (isRigid) {
        drawMathRun(ctx, tauNorm >= 1.0 ? 'All Bonds Snap' : 'Locked (τ < τ_{th})', box.x + box.w - 14, headY, {
          px: 15, align: 'right', color: tauNorm >= 1.0 ? pal.cardinal : pal.amber
        });
      } else {
        drawMathRun(ctx, '1 Col · Step +1b', box.x + box.w - 14, headY, {
          px: 15, align: 'right', color: pal.teal
        });
      }

      // Lattice area coordinates
      const cyTop = box.y + 32;
      const cyBot = box.y + box.h - 10;
      const availH = Math.max(72, cyBot - cyTop);
      const useSix = !isCompare && availH >= 195;
      const rowOffsets = useSix ? [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5] : [-1.5, -0.5, 0.5, 1.5];
      const nHalf = rowOffsets.length / 2;
      const dy = clamp((availH - 16) / (rowOffsets.length - 0.65), 18, 36);
      const dx = clamp((box.w - 114) / (NCOLS + 0.2), 22, 52);
      const x0 = Math.floor(box.x + (box.w - NCOLS * dx) * 0.5 - dx * 0.25);
      const ySlip = cyTop + availH * 0.54;

      // Subtle original right-edge reference line to highlight emergent +1b surface step
      const xRightRef = x0 + (NCOLS - 1) * dx;
      const yTopRow = ySlip - rowOffsets[rowOffsets.length - 1] * dy;
      const yBotRow = ySlip - rowOffsets[0] * dy;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = withAlpha(pal.axis, 0.45);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(xRightRef, yTopRow - 8);
      ctx.lineTo(xRightRef, yBotRow + 8);
      ctx.stroke();

      // Slip plane dashed line
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = withAlpha(pal.axis, 0.72);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x0 - 16, ySlip);
      ctx.lineTo(x0 + NCOLS * dx + 14, ySlip);
      ctx.stroke();
      ctx.setLineDash([]);

      // Rigid snap flash band across full slip plane
      if (isRigid && rs.flash > 0.02) {
        ctx.fillStyle = withAlpha(pal.cardinal, 0.24 * rs.flash);
        ctx.fillRect(x0 - 8, ySlip - dy * 0.55, NCOLS * dx + 16, dy * 1.1);
      }

      // Glide core localized active column band
      if (!isRigid && gs.inCrystal) {
        const corePx = x0 + gs.xCore * dx;
        ctx.fillStyle = withAlpha(pal.cardinal, 0.13);
        ctx.fillRect(corePx - dx * 0.52, ySlip - dy * 0.55, dx * 1.04, dy * 1.1);
      }

      // Build atom grid positions
      const atoms = [];
      for (let r = 0; r < rowOffsets.length; r++) {
        const yOff = rowOffsets[r];
        const isUpper = yOff > 0;
        const rowArr = [];
        for (let c = 0; c < NCOLS; c++) {
          let xLattice = c;
          let coreWeight = 0;
          if (isUpper) {
            if (isRigid) {
              xLattice = c + rs.u;
            } else {
              const wRow = 0.85 + 0.32 * (yOff - 0.5);
              xLattice = c + pnStep(gs.xCore - c, wRow);
              const distC = Math.abs(gs.xCore - c);
              coreWeight = Math.exp(-(distC * distC) / 0.85);
            }
          }
          rowArr.push({
            x: x0 + xLattice * dx,
            y: ySlip - yOff * dy,
            xLat: xLattice,
            coreWeight: coreWeight
          });
        }
        atoms.push(rowArr);
      }

      // Draw horizontal crystal bonds within every row
      ctx.strokeStyle = withAlpha(pal.text, 0.22);
      ctx.lineWidth = 1.25;
      for (let r = 0; r < rowOffsets.length; r++) {
        for (let c = 0; c < NCOLS - 1; c++) {
          ctx.beginPath();
          ctx.moveTo(atoms[r][c].x, atoms[r][c].y);
          ctx.lineTo(atoms[r][c + 1].x, atoms[r][c + 1].y);
          ctx.stroke();
        }
      }

      // Draw intra-half vertical bonds (not crossing slip plane)
      for (let r = 0; r < rowOffsets.length - 1; r++) {
        if (r === nHalf - 1) continue;
        const upperHalf = r >= nHalf;
        for (let c = 0; c < NCOLS; c++) {
          const a = atoms[r][c];
          const b = atoms[r + 1][c];
          const hiCore = !isRigid && upperHalf && Math.max(a.coreWeight, b.coreWeight) > 0.45;
          ctx.strokeStyle = hiCore ? withAlpha(pal.amber, 0.85) : withAlpha(pal.text, 0.24);
          ctx.lineWidth = hiCore ? 2.4 : 1.25;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      // Draw active slip-plane bonds crossing between row (nHalf - 1) and row (nHalf)
      const lowerRow = atoms[nHalf - 1];
      const upperRow = atoms[nHalf];

      if (isRigid) {
        const strain = rs.strain;
        for (let c = 0; c < NCOLS; c++) {
          const a = upperRow[c];
          // Breaking bond to column c (visible while u < 0.65)
          if (rs.u < 0.65) {
            const bOld = lowerRow[c];
            const fadeOld = rs.u > 0.38 ? clamp((0.65 - rs.u) / 0.27, 0, 1) : 1.0;
            ctx.save();
            if (strain > 0.08) {
              ctx.strokeStyle = withAlpha(pal.cardinal, (0.35 + 0.65 * strain) * fadeOld);
              ctx.lineWidth = 1.6 + 1.9 * strain;
              if (rs.u > 0.30) ctx.setLineDash([4, 3]);
            } else {
              ctx.strokeStyle = withAlpha(pal.text, 0.28 * fadeOld);
              ctx.lineWidth = 1.3;
            }
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(bOld.x, bOld.y);
            ctx.stroke();
            ctx.restore();
          }
          // Forming bond to column c + 1 (visible once u > 0.35)
          if (rs.u > 0.35 && c + 1 < NCOLS) {
            const bNew = lowerRow[c + 1];
            const fadeNew = rs.u < 0.62 ? clamp((rs.u - 0.35) / 0.27, 0, 1) : 1.0;
            ctx.save();
            if (rs.u < 0.85) {
              ctx.strokeStyle = withAlpha(pal.cardinal, 0.85 * fadeNew);
              ctx.lineWidth = 2.4;
              if (rs.u < 0.68) ctx.setLineDash([4, 3]);
            } else {
              ctx.strokeStyle = withAlpha(pal.text, 0.28);
              ctx.lineWidth = 1.3;
            }
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(bNew.x, bNew.y);
            ctx.stroke();
            ctx.restore();
          }
        }
      } else {
        for (let c = 0; c < NCOLS; c++) {
          const a = upperRow[c];
          for (let k = 0; k < NCOLS; k++) {
            const d = Math.abs(a.xLat - k);
            if (d >= 0.62) continue;
            const b = lowerRow[k];
            const s = clamp(d / 0.50, 0, 1);
            const fade = d > 0.50 ? clamp((0.62 - d) / 0.12, 0, 1) : 1.0;
            ctx.save();
            if (s >= 0.16) {
              ctx.strokeStyle = withAlpha(pal.cardinal, (0.42 + 0.58 * s) * fade);
              ctx.lineWidth = 1.6 + 2.0 * Math.sin(s * Math.PI * 0.85);
              if (d > 0.38) ctx.setLineDash([4, 3]);
            } else {
              ctx.strokeStyle = withAlpha(pal.text, 0.28);
              ctx.lineWidth = 1.3;
            }
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Draw atoms
      const atomR = clamp(dx * 0.125, 3.6, 5.4);
      for (let r = 0; r < rowOffsets.length; r++) {
        const isUpper = rowOffsets[r] > 0;
        for (let c = 0; c < NCOLS; c++) {
          const p = atoms[r][c];
          if (!isRigid && isUpper && p.coreWeight > 0.45) {
            ctx.fillStyle = pal.amber;
          } else if (isRigid && isUpper && rs.strain > 0.45) {
            ctx.fillStyle = withAlpha(pal.cardinal, 0.85);
          } else {
            ctx.fillStyle = withAlpha(pal.text, isUpper ? 0.82 : 0.62);
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, (!isRigid && isUpper && p.coreWeight > 0.55) ? atomR * 1.15 : atomR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Gliding edge dislocation core symbol on slip plane
      if (!isRigid && gs.inCrystal) {
        drawDislocationSymbol(ctx, x0 + gs.xCore * dx, ySlip, 1, pal.cardinal, 8);
      }

      // Applied shear couple arrows on upper and lower faces (proportional to applied stress)
      const arrowLen = clamp(24 + 34 * Math.min(1.0, Math.sqrt(tauNorm)), 24, 58);
      const shearCol = isRigid && tauNorm < 1.0 ? pal.amber : pal.teal;
      const ayTop = Math.max(box.y + 32, yTopRow - 10);
      drawArrow(ctx, x0 + 4, ayTop, x0 + 4 + arrowLen, ayTop, shearCol, 2.2, 8);
      const ayBot = Math.min(box.y + box.h - 4, yBotRow + 10);
      drawArrow(ctx, xRightRef - 4, ayBot, xRightRef - 4 - arrowLen, ayBot, withAlpha(shearCol, 0.72), 2.0, 7);

      // Emergent +1b surface step highlight on right edge
      const stepVal = isRigid ? rs.stepB : gs.stepB;
      if (stepVal > 0.35) {
        const xNewRight = xRightRef + stepVal * dx;
        const stepAlpha = clamp((stepVal - 0.35) / 0.45, 0, 1);
        ctx.save();
        ctx.fillStyle = withAlpha(pal.teal, 0.16 * stepAlpha);
        ctx.fillRect(xRightRef, yTopRow - 4, xNewRight - xRightRef, (ySlip - yTopRow) + 4);
        ctx.strokeStyle = withAlpha(pal.teal, 0.85 * stepAlpha);
        ctx.lineWidth = 1.6;
        ctx.strokeRect(xRightRef + 0.5, yTopRow - 3.5, Math.max(1, xNewRight - xRightRef - 1), (ySlip - yTopRow) + 3);
        ctx.restore();

        drawMathRun(ctx, '+1b', Math.min(box.x + box.w - 44, xNewRight + 8), (yTopRow + ySlip) * 0.5, {
          px: 15, mono: true, align: 'left', color: pal.teal, bg: pal.bg, padX: 3, padY: 1
        });
      }
      ctx.restore();
    }

    function drawBarrierStrip(ctx, box, pal) {
      const gs = getGlideState();
      const rs = getRigidState();
      const isRigid = mode === 'rigid';

      const px0 = box.x + 60;
      const py0 = box.y + 24;
      const pw = Math.max(120, box.w - 82);
      const ph = Math.max(44, box.h - 50);

      function mx(u) { return px0 + clamp(u, 0, 1) * pw; }
      function my(v) { return py0 + ph * 0.5 - (clamp(v, -1.25, 1.25) / 1.25) * (ph * 0.46); }

      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(px0 + 0.5, py0 + 0.5, pw - 1, ph - 1);

      // Zero axis
      ctx.strokeStyle = withAlpha(pal.axis, 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px0, my(0));
      ctx.lineTo(px0 + pw, my(0));
      ctx.stroke();

      // Frenkel sinusoidal barrier sin(2pi u/b)
      ctx.save();
      if (!isRigid) ctx.setLineDash([5, 4]);
      ctx.strokeStyle = isRigid ? pal.cardinal : withAlpha(pal.cardinal, 0.55);
      ctx.lineWidth = isRigid ? 2.4 : 1.7;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const u = i / 120;
        const gx = mx(u);
        const gy = my(Math.sin(2 * Math.PI * u));
        if (i === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
      ctx.restore();

      // Applied stress horizontal reference line
      const yApp = my(clamp(tauNorm, 0, 1.22));
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px0, yApp);
      ctx.lineTo(px0 + pw, yApp);
      ctx.stroke();
      ctx.setLineDash([]);

      if (isRigid) {
        const dotX = mx(rs.u);
        const dotY = my(Math.sin(2 * Math.PI * rs.u));
        ctx.fillStyle = pal.cardinal;
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(dotX, dotY, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Peierls glide threshold near zero (~10^-3 tau_th)
        const yPeierls = my(0.03);
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(px0, yPeierls);
        ctx.lineTo(px0 + pw, yPeierls);
        ctx.stroke();

        const prog = clamp((gs.xCore + 1.0) / (NCOLS + 2.0), 0, 1);
        ctx.fillStyle = pal.teal;
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(mx(prog), yPeierls, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      const stripTitle = pw < 340
        ? (isRigid ? 'Frenkel τ(u) / τ_{th} = sin(2πu/b)' : 'Frenkel τ_{th} vs. Glide τ_y')
        : (isRigid ? 'Frenkel Barrier τ(u) / τ_{th} = sin(2πu/b)' : 'Frenkel τ_{th} (dashed) vs. Glide (τ_y ~ 10⁻⁴ μ)');
      drawMathRun(ctx, stripTitle, px0 + pw * 0.5, py0 - 12, {
        px: 15, align: 'center', color: pal.text
      });

      setFont(ctx, 15, true, 400);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('+1', px0 - 6, my(1));
      ctx.fillText('0', px0 - 6, my(0));
      ctx.fillText('-1', px0 - 6, my(-1));

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('0', px0, py0 + ph + 4);
      ctx.fillText('Slip u / b', px0 + pw * 0.5, py0 + ph + 4);
      ctx.fillText('1', px0 + pw, py0 + ph + 4);
    }

    function draw() {
      const fit = fitCanvas(ui.canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      fillStageBg(ctx, w, h, pal);
      drawGrid(ctx, w, h, pal, 36);

      if (mode === 'compare') {
        const midY = Math.floor(h * 0.50);
        drawCrystalPanel(ctx, { x: 0, y: 0, w: w, h: midY }, 'rigid', pal, true);

        ctx.save();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(12, midY + 0.5);
        ctx.lineTo(w - 12, midY + 0.5);
        ctx.stroke();
        ctx.restore();

        drawCrystalPanel(ctx, { x: 0, y: midY, w: w, h: h - midY }, 'glide', pal, true);
      } else {
        const showStrip = h >= 270;
        const crystalH = showStrip ? Math.floor(h * 0.64) : h;
        drawCrystalPanel(ctx, { x: 0, y: 0, w: w, h: crystalH }, mode, pal, false);
        if (showStrip) {
          drawBarrierStrip(ctx, { x: 0, y: crystalH, w: w, h: h - crystalH }, pal);
        }
      }
    }

    bag.loop(api, function (dt) {
      if (!active || !running) return;
      animTime += dt;
      const logDrive = clamp((Math.log10(Math.max(1e-3, tauNorm)) + 3.0) / 3.08, 0, 1);
      const glideRate = 0.16 + 0.24 * logDrive;
      glidePhase = (glidePhase + dt * glideRate) % 1.0;

      if (tauNorm >= 1.0) {
        const rigidRate = 0.26 + 0.65 * clamp(tauNorm - 1.0, 0, 0.2);
        rigidPhase = (rigidPhase + dt * rigidRate) % 1.0;
      } else {
        rigidPhase = 0;
      }
      updateReadouts();
      draw();
    });

    updateReadouts();
    bag.observe(ui.stage, draw);
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onActivate: function () { active = true; draw(); },
      onDeactivate: function () { active = false; },
      destroy: function () { bag.clear(); }
    };
  });

  /* ========================================================================
   * LAB 2: burgers-circuit-lab (Slide 3: Lattice + FS/RH Burgers Circuit)
   * ======================================================================== */

  SLIDE_DECK.registerLab('burgers-circuit-lab', function (mountEl, api, opts) {
    const cfg = opts || (api && api.opts) || {};
    const bag = createBag();
    const ui = makeShell(mountEl);

    const NU = 0.34; // Cu Poisson ratio
    const validModes = ['edge', 'mixed', 'screw', 'fcc'];
    let mode = (cfg.initialMode && validModes.indexOf(cfg.initialMode) !== -1) ? cfg.initialMode : 'edge';
    let thetaDeg = mode === 'screw' ? 0 : (mode === 'mixed' ? 60 : 90);
    if (cfg.initialTheta != null) {
      thetaDeg = clamp(Number(cfg.initialTheta), 0, 90);
    }
    const focusEnergy = Boolean(cfg.focusEnergy);

    // Interactive rotation for FCC Thompson tetrahedron
    let fccYaw = 0.62;
    let fccPitch = 0.42;
    let selectedFace = 0;
    let dragging = false;
    let lastPt = null;

    const pillItems = [
      { id: 'edge', label: 'Edge 90°' },
      { id: 'mixed', label: 'Mixed 60°' },
      { id: 'screw', label: 'Screw 0°' }
    ];
    if (!cfg.hideFcc) {
      pillItems.push({ id: 'fcc', label: 'FCC {111}' });
    }

    const pills = createPillGroup(pillItems, mode, function (id) {
      mode = id;
      if (id === 'edge') {
        thetaDeg = 90;
        slTheta.setValue(90);
      } else if (id === 'mixed') {
        thetaDeg = 60;
        slTheta.setValue(60);
      } else if (id === 'screw') {
        thetaDeg = 0;
        slTheta.setValue(0);
      }
      updateReadouts();
      draw();
    }, api, bag);

    const badge = el('span', 'lab-badge-status is-info', 'FS/RH Circuit · Edge');
    if (cfg.lockMode) {
      pills.el.style.display = 'none';
    }
    ui.toolbar.appendChild(pills.el);
    ui.toolbar.appendChild(badge);

    const rTheta = createReadoutChip('Character θ', '90°');
    const rEdge = createReadoutChip('Edge sin θ', '1.00');
    const rScrew = createReadoutChip('Screw cos θ', '0.00');
    const rEnergy = createReadoutChip('E(θ) / E_{screw}', '1.52');
    ui.readouts.appendChild(rTheta.chip);
    ui.readouts.appendChild(rEdge.chip);
    ui.readouts.appendChild(rScrew.chip);
    ui.readouts.appendChild(rEnergy.chip);

    const slTheta = createSliderControl('Character Angle θ', {
      min: 0, max: 90, step: 1, value: thetaDeg,
      format: function (v) { return Math.round(v) + '°'; }
    }, function (v) {
      thetaDeg = v;
      if (mode === 'fcc') {
        mode = 'mixed';
      }
      if (v >= 89) pills.setActive('edge');
      else if (v <= 1) pills.setActive('screw');
      else pills.setActive('mixed');
      updateReadouts();
      draw();
    }, api);
    bag.on(slTheta.input, 'input', slTheta.handler);
    ui.controls.appendChild(slTheta.wrap);
    if (cfg.lockMode) {
      ui.controls.style.display = 'none';
    }

    // Thompson tetrahedron data: 4 vertices A, B, C, D
    const tVerts = [
      { id: 'A', p: [ 0.72,  0.72,  0.72], idx: '½[111]' },
      { id: 'B', p: [ 0.72, -0.72, -0.72], idx: '½[1-1-1]' },
      { id: 'C', p: [-0.72,  0.72, -0.72], idx: '½[-11-1]' },
      { id: 'D', p: [-0.72, -0.72,  0.72], idx: '½[-1-11]' }
    ];
    const tFaces = [
      { sym: 'δ', plane: '(111)', verts: [1, 2, 3], opp: 0, burgers: ['½[011̄]', '½[101̄]', '½[11̄0]'] },
      { sym: 'γ', plane: '(11̄1)', verts: [0, 1, 3], opp: 2, burgers: ['½[011]', '½[110]', '½[101̄]'] },
      { sym: 'β', plane: '(1̄11)', verts: [0, 2, 3], opp: 1, burgers: ['½[101]', '½[110]', '½[011̄]'] },
      { sym: 'α', plane: '(111̄)', verts: [0, 1, 2], opp: 3, burgers: ['½[11̄0]', '½[101]', '½[011]'] }
    ];
    const tEdges = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];

    // Drag to rotate Thompson tetrahedron in FCC mode; click cycles active {111} face
    let movedDist = 0;
    bag.on(ui.canvas, 'pointerdown', function (ev) {
      if (mode !== 'fcc') return;
      pauseAuto(api);
      dragging = true;
      movedDist = 0;
      lastPt = getPointerPos(ui.canvas, ev);
      try { ui.canvas.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    bag.on(ui.canvas, 'pointermove', function (ev) {
      if (!dragging || mode !== 'fcc') return;
      const pt = getPointerPos(ui.canvas, ev);
      const dx = pt.x - lastPt.x;
      const dy = pt.y - lastPt.y;
      movedDist += Math.hypot(dx, dy);
      fccYaw += dx * 0.01;
      fccPitch = clamp(fccPitch + dy * 0.01, -1.1, 1.1);
      lastPt = pt;
      draw();
    });
    function endDrag(ev) {
      if (!dragging) return;
      dragging = false;
      try { ui.canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
      if (mode === 'fcc' && movedDist < 6) {
        selectedFace = (selectedFace + 1) % 4;
        updateReadouts();
        draw();
      }
    }
    bag.on(ui.canvas, 'pointerup', endDrag);
    bag.on(ui.canvas, 'pointercancel', endDrag);

    function updateReadouts() {
      const k1 = rTheta.chip.querySelector('.lab-readout-key');
      const k2 = rEdge.chip.querySelector('.lab-readout-key');
      const k3 = rScrew.chip.querySelector('.lab-readout-key');
      const k4 = rEnergy.chip.querySelector('.lab-readout-key');

      if (mode === 'fcc') {
        const f = tFaces[selectedFace];
        k1.innerHTML = formatMathHtml('Active Plane');
        k2.innerHTML = formatMathHtml('Burgers Family');
        k3.innerHTML = formatMathHtml('Shockley Split');
        k4.innerHTML = formatMathHtml('Slip Systems');
        rTheta.set(f.sym + ' ' + f.plane);
        rEdge.set('3 × ½⟨110⟩');
        rScrew.set('⅙⟨112⟩');
        rEnergy.set('4 × 3 = 12');
        setStatusBadge(badge, 'Thompson Tetrahedron · ' + f.plane + ' (Drag / Click)', 'safe');
        return;
      }

      k1.innerHTML = formatMathHtml('Character θ');
      k2.innerHTML = formatMathHtml('Edge sin θ');
      k3.innerHTML = formatMathHtml('Screw cos θ');
      k4.innerHTML = formatMathHtml('E(θ) / E_{screw}');

      const rad = thetaDeg * Math.PI / 180;
      const sinT = Math.sin(rad);
      const cosT = Math.cos(rad);
      const eRatio = (1 - NU * cosT * cosT) / (1 - NU);

      rTheta.set(Math.round(thetaDeg) + '°');
      rEdge.set(sinT.toFixed(2));
      rScrew.set(cosT.toFixed(2));
      rEnergy.set(eRatio.toFixed(2));

      if (thetaDeg >= 89) {
        setStatusBadge(badge, 'Pure Edge · b ⊥ ξ · Extra Half-Plane', 'danger');
      } else if (thetaDeg <= 1) {
        setStatusBadge(badge, 'Pure Screw · b ∥ ξ · Helical Ramp', 'safe');
      } else {
        setStatusBadge(badge, 'Mixed Dislocation · θ = ' + Math.round(thetaDeg) + '°', 'warn');
      }
    }

    // Exact Volterra displacement field with branch cut along +y (extra half-plane)
    function volterraDisp(x, y, fe, fs) {
      const r2 = Math.max(0.08, x * x + y * y);
      const alpha = Math.atan2(x, -y); // branch cut at x = 0, y > 0
      const ux = (fe / (2 * Math.PI)) * (alpha + (x * y) / (2 * (1 - NU) * r2));
      const uy = -(fe / (2 * Math.PI)) * (
        ((1 - 2 * NU) / (4 * (1 - NU))) * Math.log(r2) +
        (x * x - y * y) / (4 * (1 - NU) * r2)
      );
      const uz = (fs / (2 * Math.PI)) * alpha;
      return { ux: ux, uy: uy, uz: uz };
    }

    function drawFCC(ctx, w, h, pal) {
      const narrow = w < 540;
      const cx = narrow ? w * 0.5 : w * 0.31;
      const cy = narrow ? h * 0.42 : h * 0.50;
      const scale = Math.min(narrow ? w * 0.34 : w * 0.21, h * 0.34);

      const proj = tVerts.map(function (v) {
        return project3D(v.p[0], v.p[1], v.p[2], fccYaw, fccPitch, cx, cy, scale);
      });

      // Draw faces back-to-front
      const faceOrder = tFaces.map(function (f, idx) {
        const zAvg = (proj[f.verts[0]].z + proj[f.verts[1]].z + proj[f.verts[2]].z) / 3;
        return { idx: idx, f: f, z: zAvg };
      }).sort(function (a, b) { return a.z - b.z; });

      faceOrder.forEach(function (item) {
        const f = item.f;
        const isSel = item.idx === selectedFace;
        const p0 = proj[f.verts[0]];
        const p1 = proj[f.verts[1]];
        const p2 = proj[f.verts[2]];
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.closePath();
        ctx.fillStyle = isSel ? withAlpha(pal.cardinal, 0.24) : withAlpha(pal.teal, 0.06);
        ctx.fill();
        ctx.restore();
      });

      // Draw 6 tetrahedron edges (the 12 perfect ±½<110> Burgers vectors)
      const selFace = tFaces[selectedFace];
      tEdges.forEach(function (e) {
        const inSel = selFace.verts.indexOf(e[0]) !== -1 && selFace.verts.indexOf(e[1]) !== -1;
        const pa = proj[e[0]];
        const pb = proj[e[1]];
        ctx.save();
        ctx.strokeStyle = inSel ? pal.cardinal : withAlpha(pal.text, 0.36);
        ctx.lineWidth = inSel ? 2.6 : 1.4;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
        if (inSel) {
          // Arrowhead showing perfect Burgers vector direction along selected face
          const mx = lerp(pa.x, pb.x, 0.68);
          const my = lerp(pa.y, pb.y, 0.68);
          drawArrow(ctx, pa.x, pa.y, mx, my, pal.cardinal, 2.4, 9);
        }
        ctx.restore();
      });

      // Draw Shockley partial centroid on active face
      const c3 = [
        (tVerts[selFace.verts[0]].p[0] + tVerts[selFace.verts[1]].p[0] + tVerts[selFace.verts[2]].p[0]) / 3,
        (tVerts[selFace.verts[0]].p[1] + tVerts[selFace.verts[1]].p[1] + tVerts[selFace.verts[2]].p[1]) / 3,
        (tVerts[selFace.verts[0]].p[2] + tVerts[selFace.verts[1]].p[2] + tVerts[selFace.verts[2]].p[2]) / 3
      ];
      const pc = project3D(c3[0], c3[1], c3[2], fccYaw, fccPitch, cx, cy, scale);
      const pv0 = proj[selFace.verts[0]];
      const pv1 = proj[selFace.verts[1]];
      drawArrow(ctx, pv0.x, pv0.y, pc.x, pc.y, pal.teal, 2.0, 8);
      drawArrow(ctx, pc.x, pc.y, pv1.x, pv1.y, pal.blue, 2.0, 8);

      ctx.fillStyle = pal.amber;
      ctx.beginPath();
      ctx.arc(pc.x, pc.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      drawMathRun(ctx, selFace.sym, pc.x + 12, pc.y - 10, {
        px: 15, mono: true, color: pal.amber, bg: pal.bg, padX: 4, padY: 2
      });

      // Vertex labels A, B, C, D
      tVerts.forEach(function (v, i) {
        const pr = proj[i];
        ctx.fillStyle = pal.text;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 4, 0, Math.PI * 2);
        ctx.fill();
        const dx = pr.x - cx;
        const dy = pr.y - cy;
        const d = Math.hypot(dx, dy) || 1;
        drawMathRun(ctx, v.id, pr.x + (dx / d) * 18, pr.y + (dy / d) * 18, {
          px: 16, mono: true, align: 'center', color: pal.text, bg: pal.bg, padX: 4, padY: 2
        });
      });

      // Right-hand structured crystallographic info table (zero overlap & fitted)
      if (!narrow) {
        const lx = Math.max(cx + scale + 34, Math.min(w - 235, w * 0.57));
        const maxInfoW = Math.max(120, w - lx - 12);
        const stepY = clamp(Math.floor((h - 56) / 10.5), 20, 24);
        let ly = Math.max(18, Math.floor((h - stepY * 10.2) * 0.5));
        setFont(ctx, 15, true, 500);
        ctx.fillStyle = pal.cardinal;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        drawFittedText(ctx, 'Active Plane ' + selFace.sym + ': ' + selFace.plane, lx, ly, maxInfoW);
        ly += Math.round(stepY * 1.25);

        setFont(ctx, 15, false, 400);
        ctx.fillStyle = pal.textMuted;
        drawFittedText(ctx, '3 Perfect Burgers Vectors:', lx, ly, maxInfoW);
        ly += stepY;

        setFont(ctx, 15, true, 400);
        ctx.fillStyle = pal.text;
        selFace.burgers.forEach(function (bv) {
          drawFittedText(ctx, '•  ' + bv, lx + 4, ly, maxInfoW - 4);
          ly += stepY;
        });

        ly += Math.round(stepY * 0.4);
        setFont(ctx, 15, false, 400);
        ctx.fillStyle = pal.teal;
        const vA = tVerts[selFace.verts[0]].id;
        const vB = tVerts[selFace.verts[1]].id;
        drawFittedText(ctx, 'Shockley Partial Reaction:', lx, ly, maxInfoW);
        ly += stepY;
        setFont(ctx, 15, true, 400);
        ctx.fillStyle = pal.text;
        drawFittedText(ctx, vA + vB + ' → ' + vA + selFace.sym + ' + ' + selFace.sym + vB, lx, ly, maxInfoW);
        ly += Math.round(stepY * 1.2);

        ctx.fillStyle = pal.textMuted;
        setFont(ctx, 15, false, 400);
        drawFittedText(ctx, '4 {111} × 3 ⟨110⟩ = 12 systems', lx, ly, maxInfoW);
        ly += stepY;
        drawFittedText(ctx, 'Click canvas to cycle plane', lx, ly, maxInfoW);
      } else {
        setFont(ctx, 15, true, 400);
        ctx.fillStyle = pal.cardinal;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        drawFittedText(ctx, 'Plane ' + selFace.sym + ' ' + selFace.plane + ' · ' + selFace.burgers.join(', '), w * 0.5, h - 14, w - 16);
      }
    }

    function drawLattice(ctx, w, h, pal) {
      const rad = thetaDeg * Math.PI / 180;
      const fe = Math.sin(rad);
      const fs = Math.cos(rad);
      const tilt = fs; // 0 for pure edge (crisp 2D), 1 for pure screw (3D oblique)
      const splitEnergy = focusEnergy && w >= 480;

      const latticeW = splitEnergy ? Math.floor(w * 0.67) : w;
      const cx = splitEnergy ? latticeW * 0.50 : w * 0.50;
      const cy = h * 0.52;
      const cell = splitEnergy
        ? Math.min(latticeW / 9.8, h / 9.2)
        : Math.min(w / 12.2, h / 9.2);

      // Smooth oblique 3D projection: at tilt=0 -> pure 2D (x, y); at tilt=1 -> oblique 3D showing z ramp
      function mapPt(x, y, z) {
        const ox = (x + z * 0.58 * tilt) * cell;
        const oy = (-y * (1 - 0.16 * tilt) - z * 0.42 * tilt) * cell;
        return { x: cx + ox, y: cy + oy };
      }

      // Draw slip plane trace y = 0
      const spSpan = splitEnergy ? 4.15 : 4.6;
      const spL = mapPt(-spSpan, 0, 0);
      const spR = mapPt(spSpan, 0, 0);
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = withAlpha(pal.axis, 0.72);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(spL.x, spL.y);
      ctx.lineTo(spR.x, spR.y);
      ctx.stroke();
      ctx.restore();

      // Determine how many z-layers to draw (1 for pure edge, 2 for mixed/screw)
      const zLayers = tilt > 0.08 ? [-1.0, 0.0] : [0.0];

      // Build deformed lattice points for each z layer
      const cols = [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5];
      const rows = [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5];

      zLayers.forEach(function (z0, li) {
        const isBack = zLayers.length > 1 && li === 0;
        const layerAlpha = isBack ? 0.34 : 0.92;
        const pts = [];

        for (let r = 0; r < rows.length; r++) {
          const rowArr = [];
          for (let c = 0; c < cols.length; c++) {
            const x0 = cols[c];
            const y0 = rows[r];
            const u = volterraDisp(x0, y0, fe, fs);
            rowArr.push(mapPt(x0 + u.ux, y0 + u.uy, z0 + u.uz));
          }
          pts.push(rowArr);
        }

        // Draw horizontal & vertical crystal bonds
        ctx.save();
        ctx.strokeStyle = withAlpha(pal.text, isBack ? 0.15 : 0.24);
        ctx.lineWidth = isBack ? 1.0 : 1.3;
        for (let r = 0; r < rows.length; r++) {
          for (let c = 0; c < cols.length - 1; c++) {
            // Skip horizontal bond across the extra half-plane cut when edge component is present
            if (rows[r] > 0 && c === 3 && fe > 0.35) continue;
            ctx.beginPath();
            ctx.moveTo(pts[r][c].x, pts[r][c].y);
            ctx.lineTo(pts[r][c + 1].x, pts[r][c + 1].y);
            ctx.stroke();
          }
        }
        for (let c = 0; c < cols.length; c++) {
          for (let r = 0; r < rows.length - 1; r++) {
            ctx.beginPath();
            ctx.moveTo(pts[r][c].x, pts[r][c].y);
            ctx.lineTo(pts[r + 1][c].x, pts[r + 1][c].y);
            ctx.stroke();
          }
        }

        // Draw atoms
        for (let r = 0; r < rows.length; r++) {
          for (let c = 0; c < cols.length; c++) {
            const p = pts[r][c];
            ctx.fillStyle = withAlpha(pal.text, isBack ? 0.26 : 0.72);
            ctx.beginPath();
            ctx.arc(p.x, p.y, isBack ? 3.0 : 3.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Extra half-plane atoms along x = 0, y > 0 (when edge character > 0.35)
        if (fe > 0.35) {
          const eAlpha = clamp((fe - 0.35) / 0.45, 0, 1) * layerAlpha;
          const ehPts = [];
          for (let r = 4; r < rows.length; r++) {
            const y0 = rows[r];
            // Average displacement of immediate left/right neighbors to seat the extra half-plane smoothly
            const uL = volterraDisp(-0.5, y0, fe, fs);
            const uR = volterraDisp(0.5, y0, fe, fs);
            const uy = (uL.uy + uR.uy) * 0.5;
            const uz = (uL.uz + uR.uz) * 0.5;
            ehPts.push({ p: mapPt(0, y0 + uy, z0 + uz), r: r });
          }

          ctx.strokeStyle = withAlpha(pal.amber, eAlpha * 0.85);
          ctx.lineWidth = isBack ? 1.5 : 2.3;
          ctx.beginPath();
          for (let k = 0; k < ehPts.length; k++) {
            if (k === 0) ctx.moveTo(ehPts[k].p.x, ehPts[k].p.y);
            else ctx.lineTo(ehPts[k].p.x, ehPts[k].p.y);
          }
          ctx.stroke();

          // Connect extra half-plane horizontally to neighboring columns
          ctx.strokeStyle = withAlpha(pal.amber, eAlpha * 0.36);
          ctx.lineWidth = 1.2;
          for (let k = 0; k < ehPts.length; k++) {
            const rr = ehPts[k].r;
            ctx.beginPath();
            ctx.moveTo(pts[rr][3].x, pts[rr][3].y);
            ctx.lineTo(ehPts[k].p.x, ehPts[k].p.y);
            ctx.lineTo(pts[rr][4].x, pts[rr][4].y);
            ctx.stroke();
          }

          for (let k = 0; k < ehPts.length; k++) {
            ctx.fillStyle = withAlpha(pal.amber, eAlpha);
            ctx.beginPath();
            ctx.arc(ehPts[k].p.x, ehPts[k].p.y, isBack ? 3.4 : 4.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      });

      // Draw exact continuous Volterra Burgers circuit (CCW / RH around ξ = +z)
      // Reference square loop of side 5b: Start (-2.5, -2.5) -> (+2.5, -2.5) -> (+2.5, +2.5) -> (-2.5, +2.5) -> Finish
      const refLoop = [];
      const stepsPerSide = 20;
      const half = 2.5;
      for (let i = 0; i < stepsPerSide; i++) refLoop.push([-half + (2 * half * i) / stepsPerSide, -half]);
      for (let i = 0; i < stepsPerSide; i++) refLoop.push([half, -half + (2 * half * i) / stepsPerSide]);
      for (let i = 0; i < stepsPerSide; i++) refLoop.push([half - (2 * half * i) / stepsPerSide, half]);
      for (let i = 0; i <= stepsPerSide; i++) refLoop.push([-half, half - (2 * half * i) / stepsPerSide]);

      // Unwrap polar angle continuously from start so circuit winds by exactly +2π
      let prevAng = Math.atan2(refLoop[0][0], -refLoop[0][1]);
      let accumAng = prevAng;
      const circuitPts = [];
      for (let i = 0; i < refLoop.length; i++) {
        const x0 = refLoop[i][0];
        const y0 = refLoop[i][1];
        const curAng = Math.atan2(x0, -y0);
        let dAng = curAng - prevAng;
        while (dAng > Math.PI) dAng -= 2 * Math.PI;
        while (dAng < -Math.PI) dAng += 2 * Math.PI;
        accumAng += dAng;
        prevAng = curAng;

        const r2 = Math.max(0.08, x0 * x0 + y0 * y0);
        const ux = (fe / (2 * Math.PI)) * (accumAng + (x0 * y0) / (2 * (1 - NU) * r2));
        const uy = -(fe / (2 * Math.PI)) * (
          ((1 - 2 * NU) / (4 * (1 - NU))) * Math.log(r2) +
          (x0 * x0 - y0 * y0) / (4 * (1 - NU) * r2)
        );
        const uz = (fs / (2 * Math.PI)) * accumAng;
        circuitPts.push(mapPt(x0 + ux, y0 + uy, uz));
      }

      // Render Burgers circuit path in teal
      ctx.save();
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < circuitPts.length; i++) {
        if (i === 0) ctx.moveTo(circuitPts[i].x, circuitPts[i].y);
        else ctx.lineTo(circuitPts[i].x, circuitPts[i].y);
      }
      ctx.stroke();

      // Directional arrowheads on each of the 4 circuit legs
      [10, 30, 50, 70].forEach(function (idx) {
        const a = circuitPts[idx - 1];
        const b = circuitPts[idx + 1];
        drawArrow(ctx, a.x, a.y, b.x, b.y, pal.teal, 2.6, 9);
      });
      ctx.restore();

      const pStart = circuitPts[0];
      const pFinish = circuitPts[circuitPts.length - 1];

      // Start (S) and Finish (F) square markers
      ctx.save();
      ctx.fillStyle = pal.teal;
      ctx.fillRect(pStart.x - 4.5, pStart.y - 4.5, 9, 9);
      ctx.fillStyle = pal.cardinal;
      ctx.fillRect(pFinish.x - 4.5, pFinish.y - 4.5, 9, 9);
      ctx.restore();

      // Closure failure vector b from S to F in cardinal red
      drawArrow(ctx, pStart.x, pStart.y, pFinish.x, pFinish.y, pal.cardinal, 3.2, 11);

      // Orthogonal projections b_e and b_s in mixed mode
      if (fe > 0.12 && fs > 0.12) {
        const pMid = mapPt(
          refLoop[0][0] + (fe / (2 * Math.PI)) * (accumAng + (refLoop[0][0] * refLoop[0][1]) / (2 * (1 - NU) * (refLoop[0][0] * refLoop[0][0] + refLoop[0][1] * refLoop[0][1]))),
          refLoop[0][1] - (fe / (2 * Math.PI)) * (((1 - 2 * NU) / (4 * (1 - NU))) * Math.log(refLoop[0][0] * refLoop[0][0] + refLoop[0][1] * refLoop[0][1]) + (refLoop[0][0] * refLoop[0][0] - refLoop[0][1] * refLoop[0][1]) / (4 * (1 - NU) * (refLoop[0][0] * refLoop[0][0] + refLoop[0][1] * refLoop[0][1]))),
          (fs / (2 * Math.PI)) * (accumAng - 2 * Math.PI)
        );
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(pStart.x, pStart.y);
        ctx.lineTo(pMid.x, pMid.y);
        ctx.lineTo(pFinish.x, pFinish.y);
        ctx.stroke();
        ctx.restore();
      }

      // Dislocation core marker + line tangent ξ
      const pCore = mapPt(0, 0, 0);
      if (fe >= 0.5) {
        drawDislocationSymbol(ctx, pCore.x, pCore.y, 1, pal.cardinal, 10);
      } else {
        // Screw core ⊙ plus line tangent arrow along +z
        const pLineEnd = mapPt(0, 0, 1.35);
        drawArrow(ctx, pCore.x, pCore.y, pLineEnd.x, pLineEnd.y, pal.blue, 2.4, 9);
        ctx.save();
        ctx.fillStyle = pal.bg;
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(pCore.x, pCore.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pal.blue;
        ctx.beginPath();
        ctx.arc(pCore.x, pCore.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Non-overlapping annotations (all >= 15px)
      drawMathRun(ctx, 'S', Math.max(18, pStart.x - 16), pStart.y - 16, {
        px: 15, mono: true, align: 'center', color: pal.teal, bg: pal.bg, padX: 4, padY: 2
      });
      drawMathRun(ctx, 'F', Math.min(latticeW - 18, pFinish.x + 16), pFinish.y - 16, {
        px: 15, mono: true, align: 'center', color: pal.cardinal, bg: pal.bg, padX: 4, padY: 2
      });
      const bMidX = (pStart.x + pFinish.x) * 0.5;
      const bMidY = Math.max(pStart.y, pFinish.y) + 24;
      drawMathRun(ctx, 'b (closure)', bMidX, Math.min(h - 16, bMidY), {
        px: 15, mono: true, align: 'center', color: pal.cardinal, bg: pal.bg, padX: 5, padY: 2
      });

      if (fe > 0.4) {
        const pTop = mapPt(0, 3.85, 0);
        drawMathRun(ctx, 'Extra half-plane', pTop.x, Math.max(20, pTop.y - 12), {
          px: 15, align: 'center', color: pal.amber, bg: pal.bg, padX: 6, padY: 2
        });
      }
      if (fs > 0.35) {
        const pXi = mapPt(0, 0, 1.55);
        drawMathRun(ctx, 'ξ (line sense)', Math.min(latticeW - 115, pXi.x + 10), pXi.y - 8, {
          px: 15, align: 'left', color: pal.blue, bg: pal.bg, padX: 5, padY: 2
        });
      }

      // Slip plane label on right edge of lattice zone
      drawMathRun(ctx, 'Slip plane', Math.min(latticeW - 10, spR.x + 6), spR.y - 14, {
        px: 15, align: 'right', color: pal.textMuted, bg: pal.bg, padX: 4, padY: 2
      });

      // Self-energy E(theta) / E_screw panel when opts.focusEnergy is enabled
      if (focusEnergy) {
        const eRatio = (1 - NU * fs * fs) / (1 - NU);
        const eMaxVal = 1 / (1 - NU); // ~1.515 for Cu
        if (splitEnergy) {
          const ex = latticeW + 12;
          const ew = Math.max(124, w - ex - 14);
          const ey = 36;
          const eh = Math.max(146, h - 66);

          ctx.save();
          ctx.fillStyle = pal.bg;
          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 1.2;
          ctx.fillRect(ex, ey, ew, eh);
          ctx.strokeRect(ex + 0.5, ey + 0.5, ew - 1, eh - 1);

          // Upper mini plot: E(theta) / E_screw vs theta in [0, 90]
          const gx0 = ex + 14;
          const gy0 = ey + 14;
          const gw = ew - 28;
          const gh = Math.max(42, Math.floor(eh * 0.37));
          const yLo = 0.94;
          const yHi = 1.60;

          function emx(deg) { return gx0 + (deg / 90) * gw; }
          function emy(val) { return gy0 + gh - ((clamp(val, yLo, yHi) - yLo) / (yHi - yLo)) * gh; }

          // Reference horizontal lines for Screw (1.0) and Edge (1/(1-nu))
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = withAlpha(pal.teal, 0.55);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(gx0, emy(1.0));
          ctx.lineTo(gx0 + gw, emy(1.0));
          ctx.stroke();

          ctx.strokeStyle = withAlpha(pal.cardinal, 0.55);
          ctx.beginPath();
          ctx.moveTo(gx0, emy(eMaxVal));
          ctx.lineTo(gx0 + gw, emy(eMaxVal));
          ctx.stroke();
          ctx.setLineDash([]);

          // Exact E(theta)/E_screw curve
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (let i = 0; i <= 60; i++) {
            const d = (i / 60) * 90;
            const c = Math.cos(d * Math.PI / 180);
            const ev = (1 - NU * c * c) / (1 - NU);
            const px = emx(d);
            const py = emy(ev);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();

          // Live character angle vertical line & dot
          const curX = emx(thetaDeg);
          const curY = emy(eRatio);
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = withAlpha(pal.text, 0.5);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(curX, gy0);
          ctx.lineTo(curX, gy0 + gh);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = pal.cardinal;
          ctx.strokeStyle = pal.bg;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(curX, curY, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Bottom horizontal energy ratio meter bar
          const barX = ex + 14;
          const barW = ew - 28;
          const barH = 14;
          const barY = ey + eh - 22;
          const frac = clamp((eRatio - 1.0) / (eMaxVal - 1.0), 0, 1);

          ctx.fillStyle = withAlpha(pal.surface2, 0.9);
          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 1;
          ctx.fillRect(barX, barY, barW, barH);
          ctx.fillStyle = frac > 0.65 ? pal.cardinal : (frac < 0.2 ? pal.teal : pal.amber);
          ctx.fillRect(barX, barY, Math.max(4, barW * (0.28 + 0.72 * frac)), barH);
          ctx.strokeRect(barX + 0.5, barY + 0.5, barW - 1, barH - 1);
          ctx.restore();

          drawMathRun(ctx, 'E(θ) / E_{screw}', ex + ew * 0.5, ey - 14, {
            px: 15, align: 'center', color: pal.text
          });

          setFont(ctx, 15, true, 400);
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText('0°', gx0, gy0 + gh + 4);
          ctx.textAlign = 'right';
          ctx.fillText('90°', gx0 + gw, gy0 + gh + 4);

          drawMathRun(ctx, eRatio.toFixed(2) + '× E_s', ex + ew * 0.5, barY - 14, {
            px: 15, mono: true, align: 'center', color: pal.cardinal
          });
        } else {
          // Compact narrow-viewport top-right energy meter
          const bw = 136;
          const bh = 52;
          const bx = w - bw - 10;
          const by = 10;
          const frac = clamp((eRatio - 1.0) / (eMaxVal - 1.0), 0, 1);
          ctx.save();
          ctx.fillStyle = pal.bg;
          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 1.1;
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
          ctx.fillStyle = withAlpha(pal.surface2, 0.9);
          ctx.fillRect(bx + 10, by + 32, bw - 20, 10);
          ctx.fillStyle = pal.cardinal;
          ctx.fillRect(bx + 10, by + 32, Math.max(4, (bw - 20) * (0.28 + 0.72 * frac)), 10);
          ctx.restore();
          drawMathRun(ctx, 'E/E_s = ' + eRatio.toFixed(2), bx + bw * 0.5, by + 16, {
            px: 15, mono: true, align: 'center', color: pal.cardinal
          });
        }
      }
    }

    function draw() {
      const fit = fitCanvas(ui.canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const pal = getPal(api);
      fillStageBg(ctx, fit.w, fit.h, pal);
      drawGrid(ctx, fit.w, fit.h, pal, 36);
      if (mode === 'fcc') {
        ui.canvas.style.cursor = dragging ? 'grabbing' : 'grab';
        drawFCC(ctx, fit.w, fit.h, pal);
      } else {
        ui.canvas.style.cursor = 'default';
        drawLattice(ctx, fit.w, fit.h, pal);
      }
    }

    updateReadouts();
    bag.observe(ui.stage, draw);
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      destroy: function () { bag.clear(); }
    };
  });

  /* ========================================================================
   * LAB 3: stress-field-lab (Slide 4: Non-Singular Cai Stress Field + Probe)
   * ======================================================================== */

  SLIDE_DECK.registerLab('stress-field-lab', function (mountEl, api, opts) {
    const cfg = opts || (api && api.opts) || {};
    const bag = createBag();
    const ui = makeShell(mountEl);

    const NU = 0.34;
    let disType = (cfg.initialType === 'screw' || cfg.initialType === 'edge') ? cfg.initialType : 'edge';
    let compIdx = 0;      // 0..3
    let coreA = cfg.initialA != null ? clamp(Number(cfg.initialA), 0.05, 3.0) : 1.0; // a / b
    const showProfile = cfg.showProfile !== false;
    const DOMAIN = 8.0;   // [-8b, 8b]

    // Probe position in normalized coordinates (x/b, y/b)
    let probeX = 2.0;
    let probeY = 1.4;
    let mapRect = { x: 0, y: 0, w: 1, h: 1 };
    let draggingProbe = false;

    // Offscreen heatmap buffer for 60 FPS rendering
    const BUF_N = 144;
    const offCanvas = document.createElement('canvas');
    offCanvas.width = BUF_N;
    offCanvas.height = BUF_N;
    const offCtx = offCanvas.getContext('2d');
    const imgData = offCtx.createImageData(BUF_N, BUF_N);
    let cacheKey = '';

    const edgeLabels = ['σ_{xy}', 'σ_{xx}', 'σ_{yy}', 'Pressure p'];
    const screwLabels = ['σ_{yz}', 'σ_{xz}', '|τ|', 'Pressure p'];
    const initLabels = disType === 'edge' ? edgeLabels : screwLabels;

    const typePills = createPillGroup([
      { id: 'edge', label: 'Edge' },
      { id: 'screw', label: 'Screw' }
    ], disType, function (id) {
      disType = id;
      const lbls = disType === 'edge' ? edgeLabels : screwLabels;
      for (let i = 0; i < 4; i++) compPills.setLabel('c' + i, lbls[i]);
      cacheKey = '';
      updateReadouts();
      draw();
    }, api, bag);

    const compPills = createPillGroup([
      { id: 'c0', label: initLabels[0] },
      { id: 'c1', label: initLabels[1] },
      { id: 'c2', label: initLabels[2] },
      { id: 'c3', label: initLabels[3] }
    ], 'c0', function (id) {
      compIdx = parseInt(id.slice(1), 10) || 0;
      cacheKey = '';
      updateReadouts();
      draw();
    }, api, bag);

    if (cfg.lockType) {
      typePills.el.style.display = 'none';
    }
    ui.toolbar.appendChild(typePills.el);
    ui.toolbar.appendChild(compPills.el);

    const rCoord = createReadoutChip('Probe (x, y)', '(2.0, 1.4) b');
    const rRad = createReadoutChip('Radius r / b', '2.44');
    const rNS = createReadoutChip('σ^{ns} / (μ/2π)', '0.00');
    const rSing = createReadoutChip('σ^{sing} / (μ/2π)', '0.00');
    ui.readouts.appendChild(rCoord.chip);
    ui.readouts.appendChild(rRad.chip);
    ui.readouts.appendChild(rNS.chip);
    ui.readouts.appendChild(rSing.chip);

    const slCore = createSliderControl('Core Width a / b', {
      min: 0.05, max: 3.0, step: 0.05, value: coreA,
      format: function (v) { return v.toFixed(2) + ' b'; }
    }, function (v) {
      coreA = v;
      cacheKey = '';
      updateReadouts();
      draw();
    }, api);
    bag.on(slCore.input, 'input', slCore.handler);
    ui.controls.appendChild(slCore.wrap);

    // Exact Cai et al. (2006) non-singular & Volterra singular stress components normalized by μ / (2π)
    function evalStress(x, y, aVal) {
      const a2 = aVal * aVal;
      const r2 = x * x + y * y;
      const ra2 = r2 + a2;
      const ra4 = ra2 * ra2;
      if (ra4 < 1e-12) return 0;

      if (disType === 'edge') {
        const pref = 1 / (1 - NU);
        if (compIdx === 0) {
          // sigma_xy
          return pref * (x * (x * x - y * y + a2)) / ra4;
        }
        if (compIdx === 1) {
          // sigma_xx (Cai et al. 2006 exact equilibrium: + 3 a^2)
          return -pref * (y * (3 * x * x + y * y + 3 * a2)) / ra4;
        }
        if (compIdx === 2) {
          // sigma_yy
          return pref * (y * (x * x - y * y - a2)) / ra4;
        }
        // Hydrostatic pressure p = -(1+nu)/3 * (sigma_xx + sigma_yy)
        const sxx = -pref * (y * (3 * x * x + y * y + 3 * a2)) / ra4;
        const syy = pref * (y * (x * x - y * y - a2)) / ra4;
        return -((1 + NU) / 3) * (sxx + syy);
      }

      // Screw dislocation
      if (compIdx === 0) {
        // sigma_yz
        return (x * (ra2 + a2)) / ra4;
      }
      if (compIdx === 1) {
        // sigma_xz
        return -(y * (ra2 + a2)) / ra4;
      }
      if (compIdx === 2) {
        // |tau|
        return (Math.sqrt(r2) * (ra2 + a2)) / ra4;
      }
      // Screw hydrostatic pressure is identically zero
      return 0;
    }

    function getCutAxis() {
      // Principal radial cut where the component is non-zero
      if (disType === 'edge') return compIdx === 0 ? 'x' : 'y';
      return (compIdx === 0 || compIdx === 2) ? 'x' : 'y';
    }

    function updateReadouts() {
      const r = Math.hypot(probeX, probeY);
      const vNS = evalStress(probeX, probeY, coreA);
      const vSing = r > 0.04 ? evalStress(probeX, probeY, 0) : (vNS >= 0 ? Infinity : -Infinity);
      rCoord.set('(' + probeX.toFixed(1) + ', ' + probeY.toFixed(1) + ') b');
      rRad.set(r.toFixed(2));
      rNS.set(vNS.toFixed(3));
      rSing.set(isFinite(vSing) ? vSing.toFixed(3) : '∞');
    }

    function rebuildHeatmap(isLight) {
      const key = disType + '|' + compIdx + '|' + coreA.toFixed(3) + '|' + (isLight ? 'L' : 'D');
      if (key === cacheKey) return;
      cacheKey = key;

      const data = imgData.data;
      const vmax = (disType === 'edge' && compIdx === 1) ? 1.5 : 1.0;
      const isUnsigned = disType === 'screw' && compIdx === 2;
      const contours = [-0.6, -0.3, -0.15, 0.15, 0.3, 0.6];

      for (let py = 0; py < BUF_N; py++) {
        const y = DOMAIN * (1 - 2 * (py + 0.5) / BUF_N);
        for (let px = 0; px < BUF_N; px++) {
          const x = DOMAIN * (2 * (px + 0.5) / BUF_N - 1);
          const v = evalStress(x, y, coreA);
          const norm = v / vmax;
          const rgb = isUnsigned ? sequentialRGB(norm, isLight) : divergingRGB(norm, isLight);

          // Crisp analytical isoline shading
          let onIso = false;
          if (!(disType === 'screw' && compIdx === 3)) {
            const dx = (2 * DOMAIN) / BUF_N;
            const vx = evalStress(x + dx, y, coreA);
            const vy = evalStress(x, y - dx, coreA);
            for (let c = 0; c < contours.length; c++) {
              const lvl = contours[c] * vmax;
              if ((v - lvl) * (vx - lvl) <= 0 || (v - lvl) * (vy - lvl) <= 0) {
                onIso = true;
                break;
              }
            }
          }

          const idx = (py * BUF_N + px) * 4;
          if (onIso) {
            data[idx] = isLight ? Math.round(rgb[0] * 0.72) : Math.min(255, Math.round(rgb[0] * 0.72 + 56));
            data[idx + 1] = isLight ? Math.round(rgb[1] * 0.72) : Math.min(255, Math.round(rgb[1] * 0.72 + 54));
            data[idx + 2] = isLight ? Math.round(rgb[2] * 0.72) : Math.min(255, Math.round(rgb[2] * 0.72 + 50));
          } else {
            data[idx] = rgb[0];
            data[idx + 1] = rgb[1];
            data[idx + 2] = rgb[2];
          }
          data[idx + 3] = 255;
        }
      }
      offCtx.putImageData(imgData, 0, 0);
    }

    function updateProbeFromPointer(ev) {
      const pt = getPointerPos(ui.canvas, ev);
      if (pt.x < mapRect.x || pt.x > mapRect.x + mapRect.w || pt.y < mapRect.y || pt.y > mapRect.y + mapRect.h) {
        return false;
      }
      probeX = clamp(((pt.x - mapRect.x) / mapRect.w) * 2 * DOMAIN - DOMAIN, -DOMAIN, DOMAIN);
      probeY = clamp((1 - (pt.y - mapRect.y) / mapRect.h) * 2 * DOMAIN - DOMAIN, -DOMAIN, DOMAIN);
      updateReadouts();
      draw();
      return true;
    }

    ui.canvas.style.cursor = 'crosshair';
    bag.on(ui.canvas, 'pointerdown', function (ev) {
      if (updateProbeFromPointer(ev)) {
        pauseAuto(api);
        draggingProbe = true;
        try { ui.canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      }
    });
    bag.on(ui.canvas, 'pointermove', function (ev) {
      if (draggingProbe || ev.pointerType === 'mouse') {
        updateProbeFromPointer(ev);
      }
    });
    function endProbe(ev) {
      if (!draggingProbe) return;
      draggingProbe = false;
      try { ui.canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
    }
    bag.on(ui.canvas, 'pointerup', endProbe);
    bag.on(ui.canvas, 'pointercancel', endProbe);

    function draw() {
      const fit = fitCanvas(ui.canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);
      const isLight = pal.theme === 'light';

      fillStageBg(ctx, w, h, pal);
      rebuildHeatmap(isLight);

      const narrow = w < 540;
      const padT = narrow && showProfile ? 26 : 32;
      const padB = narrow && showProfile ? 28 : 42;
      const padL = narrow && showProfile ? 46 : 48;
      let leftW, side, mx, my;

      if (showProfile) {
        leftW = narrow ? w : Math.floor(w * 0.56);
        if (narrow) {
          side = Math.max(76, Math.min(leftW - padL - 18, Math.floor(h * 0.33)));
          mx = Math.floor(padL + (leftW - padL - 18 - side) * 0.5);
          my = padT;
        } else {
          side = Math.max(96, Math.min(leftW - padL - 18, h - padT - padB));
          mx = Math.floor(padL + (leftW - padL - 18 - side) * 0.5);
          my = Math.floor(padT + (h - padT - padB - side) * 0.5);
        }
      } else {
        // Full-stage centered 2D field visualization with vertical colorbar on right
        const cbGap = 22;
        const cbW = 18;
        const cbRightLabels = 68;
        const rightReserve = cbGap + cbW + cbRightLabels;
        side = Math.max(108, Math.min(w - padL - rightReserve - 10, h - padT - padB));
        const totalVisW = side + rightReserve;
        mx = Math.floor(Math.max(padL, (w - totalVisW) * 0.5 + 14));
        my = Math.floor(padT + (h - padT - padB - side) * 0.5);
      }
      mapRect = { x: mx, y: my, w: side, h: side };

      // 2D Heatmap
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(offCanvas, mx, my, side, side);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(mx + 0.5, my + 0.5, side - 1, side - 1);

      // Slip plane & core radius circle
      const mcx = mx + side * 0.5;
      const mcy = my + side * 0.5;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = withAlpha(pal.text, 0.45);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(mx, mcy);
      ctx.lineTo(mx + side, mcy);
      ctx.stroke();

      const aPix = (coreA / DOMAIN) * (side * 0.5);
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(mcx, mcy, Math.max(2, aPix), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Dislocation core icon
      if (disType === 'edge') {
        drawDislocationSymbol(ctx, mcx, mcy, 1, pal.text, 7);
      } else {
        ctx.fillStyle = pal.bg;
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(mcx, mcy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Interactive probe crosshair
      const prx = mx + ((probeX + DOMAIN) / (2 * DOMAIN)) * side;
      const pry = my + (1 - (probeY + DOMAIN) / (2 * DOMAIN)) * side;
      ctx.strokeStyle = pal.text;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(prx - 9, pry);
      ctx.lineTo(prx + 9, pry);
      ctx.moveTo(prx, pry - 9);
      ctx.lineTo(prx, pry + 9);
      ctx.stroke();
      ctx.fillStyle = pal.amber;
      ctx.fillRect(prx - 3, pry - 3, 6, 6);
      ctx.restore();

      if (disType === 'screw' && compIdx === 3) {
        drawMathRun(ctx, 'p ≡ 0 (pure anti-plane shear)', mcx, my + side - 24, {
          px: 15, align: 'center', color: pal.textMuted, bg: pal.bg, padX: 6, padY: 2
        });
      }

      // Axis ticks & titles for 2D map (strict >= 15px)
      const compName = (disType === 'edge' ? edgeLabels : screwLabels)[compIdx];
      drawMathRun(ctx, compName + ' (x/b, y/b)', mx + side * 0.5, my - (narrow && showProfile ? 13 : 15), {
        px: 15, align: 'center', color: pal.text
      });

      setFont(ctx, 15, true, 400);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const topTickOff = narrow && showProfile ? 4 : 6;
      ctx.fillText('-8', mx, my + side + topTickOff);
      ctx.fillText('0', mcx, my + side + topTickOff);
      ctx.fillText('+8', mx + side, my + side + topTickOff);

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('+8', mx - 6, my + 8);
      ctx.fillText('0', mx - 6, mcy);
      ctx.fillText('-8', mx - 6, my + side - 8);

      if (!showProfile) {
        // Vertical colorbar right of full-stage 2D heatmap
        const cbX = mx + side + 22;
        const cbW = 18;
        const vmax = (disType === 'edge' && compIdx === 1) ? 1.5 : 1.0;
        const isUnsigned = disType === 'screw' && compIdx === 2;

        ctx.save();
        for (let row = 0; row < side; row++) {
          const frac = 1 - row / Math.max(1, side - 1);
          const norm = isUnsigned ? frac : (frac * 2 - 1);
          const rgb = isUnsigned ? sequentialRGB(norm, isLight) : divergingRGB(norm, isLight);
          ctx.fillStyle = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
          ctx.fillRect(cbX, my + row, cbW, 1.5);
        }
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(cbX + 0.5, my + 0.5, cbW - 1, side - 1);
        ctx.restore();

        setFont(ctx, 15, true, 400);
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        if (isUnsigned) {
          ctx.fillText(vmax.toFixed(1), cbX + cbW + 8, my + 8);
          ctx.fillText((vmax * 0.5).toFixed(1), cbX + cbW + 8, mcy);
          ctx.fillText('0.0', cbX + cbW + 8, my + side - 8);
        } else {
          ctx.fillText('+' + vmax.toFixed(1), cbX + cbW + 8, my + 8);
          ctx.fillText('0.0', cbX + cbW + 8, mcy);
          ctx.fillText('-' + vmax.toFixed(1), cbX + cbW + 8, my + side - 8);
        }
        drawMathRun(ctx, '(μ/2π)', cbX, my + side + 15, {
          px: 15, align: 'left', color: pal.textMuted
        });
        return;
      }

      // Right Panel: 1D Radial Profile Plot (Singular 1/r vs Non-Singular Cai)
      const px0 = narrow ? 50 : leftW + 46;
      const py0 = narrow ? my + side + 48 : padT;
      const pw = Math.max(120, w - px0 - 18);
      const ph = narrow ? Math.max(60, h - py0 - 28) : Math.max(96, h - py0 - padB);

      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px0 + 0.5, py0 + 0.5, pw - 1, ph - 1);

      const cutAxis = getCutAxis();
      const yMax = 2.0; // plotted range |sigma / (mu/2pi)| in [0, 2.0]
      const rMax = DOMAIN;

      // Subtle horizontal gridlines
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let g = 1; g <= 3; g++) {
        const gy = py0 + ph - (g / 4) * ph;
        ctx.beginPath();
        ctx.moveTo(px0, gy);
        ctx.lineTo(px0 + pw, gy);
        ctx.stroke();
      }

      // Vertical marker at r = a
      const xaPix = px0 + (coreA / rMax) * pw;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(xaPix, py0);
      ctx.lineTo(xaPix, py0 + ph);
      ctx.stroke();
      ctx.setLineDash([]);

      // Singular 1/r curve (dashed blue)
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      let started = false;
      for (let i = 1; i <= 160; i++) {
        const r = (i / 160) * rMax;
        const val = Math.abs(cutAxis === 'x' ? evalStress(r, 0, 0) : evalStress(0, r, 0));
        if (val > yMax * 1.05) continue;
        const gx = px0 + (r / rMax) * pw;
        const gy = py0 + ph - (clamp(val, 0, yMax) / yMax) * ph;
        if (!started) { ctx.moveTo(gx, gy); started = true; }
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Non-singular Cai curve (solid cardinal)
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const r = (i / 160) * rMax;
        const val = Math.abs(cutAxis === 'x' ? evalStress(r, 0, coreA) : evalStress(0, r, coreA));
        const gx = px0 + (r / rMax) * pw;
        const gy = py0 + ph - (clamp(val, 0, yMax) / yMax) * ph;
        if (i === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();

      // Current probe radius dot on non-singular cut
      const probeR = Math.min(rMax, Math.hypot(probeX, probeY));
      const probeValCut = Math.abs(cutAxis === 'x' ? evalStress(probeR, 0, coreA) : evalStress(0, probeR, coreA));
      const dotX = px0 + (probeR / rMax) * pw;
      const dotY = py0 + ph - (clamp(probeValCut, 0, yMax) / yMax) * ph;
      ctx.fillStyle = pal.amber;
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Profile chart title & ticks
      drawMathRun(ctx, '|' + compName + '| along ' + cutAxis + '-axis', px0 + pw * 0.5, py0 - (narrow ? 13 : 15), {
        px: 15, align: 'center', color: pal.text
      });

      setFont(ctx, 15, true, 400);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const botTickY = py0 + ph + (narrow ? 5 : 6);
      ctx.fillText('0', px0, botTickY);
      ctx.fillText('r / b', px0 + pw * 0.5, botTickY);
      ctx.fillText('8', px0 + pw, botTickY);

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('2.0', px0 - 6, py0 + 8);
      ctx.fillText('1.0', px0 - 6, py0 + ph * 0.5);
      ctx.fillText('0', px0 - 6, py0 + ph - 4);

      // Clean legend inside upper-right corner of profile chart
      const legX = px0 + pw - 10;
      let legY = py0 + 18;
      drawMathRun(ctx, '─ Cai (a)', legX, legY, {
        px: 15, align: 'right', color: pal.cardinal, bg: pal.bg, padX: 4, padY: 1
      });
      legY += 22;
      drawMathRun(ctx, '-- 1/r', legX, legY, {
        px: 15, align: 'right', color: pal.blue, bg: pal.bg, padX: 4, padY: 1
      });
      if (xaPix > px0 + 16 && xaPix < px0 + pw - 74) {
        drawMathRun(ctx, 'r=a', xaPix + 6, py0 + ph - 18, {
          px: 15, mono: true, align: 'left', color: pal.amber, bg: pal.bg, padX: 3, padY: 1
        });
      }
    }

    updateReadouts();
    bag.observe(ui.stage, draw);
    draw();

    return {
      onResize: draw,
      onThemeChange: function () { cacheKey = ''; draw(); },
      destroy: function () { bag.clear(); }
    };
  });

  /* ========================================================================
   * LAB 4: peierls-partial-lab (Slide 5: Shockley Partials & Peierls-Nabarro)
   * ======================================================================== */

  SLIDE_DECK.registerLab('peierls-partial-lab', function (mountEl, api, opts) {
    const cfg = opts || (api && api.opts) || {};
    const bag = createBag();
    const ui = makeShell(mountEl);

    const MATERIALS = {
      ag: { name: 'Ag', gamma: 16,  mu: 30, b: 0.289, nu: 0.37 },
      cu: { name: 'Cu', gamma: 45,  mu: 48, b: 0.256, nu: 0.34 },
      ni: { name: 'Ni', gamma: 125, mu: 76, b: 0.249, nu: 0.31 },
      al: { name: 'Al', gamma: 145, mu: 26, b: 0.286, nu: 0.35 }
    };

    let mode = cfg.initialMode === 'pn' ? 'pn' : 'shockley'; // 'shockley' (partials) | 'pn'
    let matKey = (cfg.initialMaterial && MATERIALS[cfg.initialMaterial]) ? cfg.initialMaterial : 'cu';
    let gammaSF = MATERIALS[matKey].gamma; // mJ/m^2
    let betaDeg = 90;      // character angle deg
    let dOverB = 0.82;     // d/b for Peierls-Nabarro
    let pnNu = 0.34;       // Poisson ratio for PN

    const modePills = createPillGroup([
      { id: 'shockley', label: 'Shockley Partials' },
      { id: 'pn', label: 'Peierls-Nabarro Core' }
    ], mode, function (id) {
      mode = id;
      syncModeUI();
      updateReadouts();
      draw();
    }, api, bag);

    const presetPills = createPillGroup([
      { id: 'ag', label: 'Ag 16' },
      { id: 'cu', label: 'Cu 45' },
      { id: 'ni', label: 'Ni 125' },
      { id: 'al', label: 'Al 145' }
    ], matKey, function (id) {
      matKey = id;
      gammaSF = MATERIALS[id].gamma;
      slGamma.setValue(gammaSF);
      updateReadouts();
      draw();
    }, api, bag);

    const pnBadge = el('span', 'lab-badge-status is-safe', 'Wide Core · Low τ_P');

    if (cfg.lockMode) {
      modePills.el.style.display = 'none';
    }
    ui.toolbar.appendChild(modePills.el);
    ui.toolbar.appendChild(presetPills.el);
    ui.toolbar.appendChild(pnBadge);

    const r1 = createReadoutChip('Width d_{eq}', '3.29 nm');
    const r2 = createReadoutChip('d_{eq} / b', '12.8 b');
    const r3 = createReadoutChip('γ_{sf}', '45 mJ/m²');
    const r4 = createReadoutChip('Character β', '90°');
    ui.readouts.appendChild(r1.chip);
    ui.readouts.appendChild(r2.chip);
    ui.readouts.appendChild(r3.chip);
    ui.readouts.appendChild(r4.chip);

    const slGamma = createSliderControl('Stacking Fault γ_{sf}', {
      min: 10, max: 200, step: 1, value: gammaSF,
      format: function (v) { return Math.round(v) + ' mJ/m²'; }
    }, function (v) {
      gammaSF = v;
      updateReadouts();
      draw();
    }, api);

    const slBeta = createSliderControl('Character Angle β', {
      min: 0, max: 90, step: 1, value: 90,
      format: function (v) { return Math.round(v) + '°'; }
    }, function (v) {
      betaDeg = v;
      updateReadouts();
      draw();
    }, api);

    const slDB = createSliderControl('Plane Spacing d / b', {
      min: 0.50, max: 1.50, step: 0.02, value: 0.82,
      format: function (v) { return v.toFixed(2); }
    }, function (v) {
      dOverB = v;
      updateReadouts();
      draw();
    }, api);

    const slNu = createSliderControl('Poisson Ratio ν', {
      min: 0.15, max: 0.45, step: 0.01, value: 0.34,
      format: function (v) { return v.toFixed(2); }
    }, function (v) {
      pnNu = v;
      updateReadouts();
      draw();
    }, api);

    bag.on(slGamma.input, 'input', slGamma.handler);
    bag.on(slBeta.input, 'input', slBeta.handler);
    bag.on(slDB.input, 'input', slDB.handler);
    bag.on(slNu.input, 'input', slNu.handler);

    ui.controls.appendChild(slGamma.wrap);
    ui.controls.appendChild(slBeta.wrap);
    ui.controls.appendChild(slDB.wrap);
    ui.controls.appendChild(slNu.wrap);

    function syncModeUI() {
      const isSh = mode === 'shockley';
      presetPills.el.style.display = isSh ? '' : 'none';
      pnBadge.style.display = isSh ? 'none' : '';
      slGamma.wrap.style.display = isSh ? '' : 'none';
      slBeta.wrap.style.display = isSh ? '' : 'none';
      slDB.wrap.style.display = isSh ? 'none' : '';
      slNu.wrap.style.display = isSh ? 'none' : '';

      const k1 = r1.chip.querySelector('.lab-readout-key');
      const k2 = r2.chip.querySelector('.lab-readout-key');
      const k3 = r3.chip.querySelector('.lab-readout-key');
      const k4 = r4.chip.querySelector('.lab-readout-key');
      if (isSh) {
        k1.innerHTML = formatMathHtml('Width d_{eq}');
        k2.innerHTML = formatMathHtml('d_{eq} / b');
        k3.innerHTML = formatMathHtml('γ_{sf}');
        k4.innerHTML = formatMathHtml('Material');
      } else {
        k1.innerHTML = formatMathHtml('Half-Width w / b');
        k2.innerHTML = formatMathHtml('Core 2w / b');
        k3.innerHTML = formatMathHtml('τ_P / μ');
        k4.innerHTML = formatMathHtml('Core Regime');
      }
    }

    function computeShockley() {
      const mat = MATERIALS[matKey];
      const muPa = mat.mu * 1e9;
      const bM = mat.b * 1e-9;
      const bp2 = (bM * bM) / 3;
      const nu = mat.nu;
      const betaRad = betaDeg * Math.PI / 180;
      const A = (muPa * bp2 / (8 * Math.PI)) * ((2 - nu) / (1 - nu)) * (1 - (2 * nu * Math.cos(2 * betaRad)) / (2 - nu));
      const gJm2 = gammaSF * 1e-3;
      const deqM = A / gJm2;
      return {
        mat: mat,
        A: A,
        gJm2: gJm2,
        deqNm: deqM * 1e9,
        deqB: deqM / bM
      };
    }

    function computePN() {
      const wOverB = dOverB / (2 * (1 - pnNu));
      const tauP = (2 / (1 - pnNu)) * Math.exp(-2 * Math.PI * wOverB);
      let regime = 'BCC / Intermediate';
      let lvl = 'warn';
      if (wOverB >= 0.72) {
        regime = 'Wide Core (FCC)';
        lvl = 'safe';
      } else if (wOverB <= 0.45) {
        regime = 'Narrow Core (Covalent)';
        lvl = 'danger';
      }
      return { wOverB: wOverB, tauP: tauP, regime: regime, lvl: lvl };
    }

    function updateReadouts() {
      if (mode === 'shockley') {
        const s = computeShockley();
        r1.set(s.deqNm.toFixed(2) + ' nm');
        r2.set(s.deqB.toFixed(1) + ' b');
        r3.set(Math.round(gammaSF) + ' mJ/m²');
        r4.set(s.mat.name + ' (μ=' + s.mat.mu + ' GPa)');
      } else {
        const p = computePN();
        r1.set(p.wOverB.toFixed(3));
        r2.set((2 * p.wOverB).toFixed(3));
        r3.set(fmtSci(p.tauP));
        r4.set(p.regime);
        setStatusBadge(pnBadge, p.regime + ' · τ_P/μ = ' + fmtSci(p.tauP), p.lvl);
      }
    }

    function drawShockley(ctx, w, h, pal) {
      const s = computeShockley();
      const narrow = w < 540;
      const leftW = narrow ? w : Math.floor(w * 0.52);
      const topH = narrow ? Math.floor(h * 0.50) : h;

      // Left Panel: Dissociated Shockley partials & hatched stacking-fault ribbon
      const padL = 24;
      const padR = 20;
      const lx = padL;
      const lw = leftW - padL - padR;
      const midX = lx + lw * 0.5;
      const ribTop = 44;
      const ribBot = topH - (narrow ? 34 : 76);
      const maxRibW = Math.max(40, lw * 0.68);
      const ribW = clamp((s.deqNm / 10.0) * maxRibW, 14, maxRibW);
      const x1 = midX - ribW * 0.5;
      const x2 = midX + ribW * 0.5;

      // Title
      drawMathRun(ctx, 'Dissociated (111) Ribbon', midX, 20, {
        px: 15, align: 'center', color: pal.text
      });

      // Stacking fault ribbon fill & diagonal hatch
      ctx.save();
      ctx.fillStyle = withAlpha(pal.amber, 0.14);
      ctx.fillRect(x1, ribTop, ribW, ribBot - ribTop);
      ctx.beginPath();
      ctx.rect(x1, ribTop, ribW, ribBot - ribTop);
      ctx.clip();
      ctx.strokeStyle = withAlpha(pal.amber, 0.48);
      ctx.lineWidth = 1.2;
      const step = 11;
      for (let d = -(ribBot - ribTop); d < ribW + (ribBot - ribTop); d += step) {
        ctx.beginPath();
        ctx.moveTo(x1 + d, ribTop);
        ctx.lineTo(x1 + d - (ribBot - ribTop), ribBot);
        ctx.stroke();
      }
      ctx.restore();

      // Left and right partial dislocation lines
      ctx.save();
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x1, ribTop);
      ctx.lineTo(x1, ribBot);
      ctx.stroke();

      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x2, ribTop);
      ctx.lineTo(x2, ribBot);
      ctx.stroke();

      // Burgers vectors b1 and b2 on each partial
      const midY = (ribTop + ribBot) * 0.5;
      const bAng = betaDeg * Math.PI / 180;
      const a1 = bAng - Math.PI / 6;
      const a2 = bAng + Math.PI / 6;
      const vLen = Math.min(44, lw * 0.18);
      drawArrow(ctx, x1, midY, x1 - Math.sin(a1) * vLen, midY - Math.cos(a1) * vLen, pal.teal, 2.2, 8);
      drawArrow(ctx, x2, midY, x2 + Math.sin(a2) * vLen, midY - Math.cos(a2) * vLen, pal.blue, 2.2, 8);

      // Repulsion & fault tension force indicators
      drawArrow(ctx, x1 - 4, ribTop + 26, x1 - 30, ribTop + 26, pal.blue, 1.8, 7);
      drawArrow(ctx, x2 + 4, ribTop + 26, x2 + 30, ribTop + 26, pal.blue, 1.8, 7);
      if (ribW > 38) {
        drawArrow(ctx, x1 + 4, ribBot - 24, x1 + Math.min(26, ribW * 0.36), ribBot - 24, pal.amber, 1.8, 7);
        drawArrow(ctx, x2 - 4, ribBot - 24, x2 - Math.min(26, ribW * 0.36), ribBot - 24, pal.amber, 1.8, 7);
      }

      // Dimension bracket for d_eq
      const dimY = ribBot + 16;
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x1, dimY - 5);
      ctx.lineTo(x1, dimY + 5);
      ctx.moveTo(x2, dimY - 5);
      ctx.lineTo(x2, dimY + 5);
      ctx.moveTo(x1, dimY);
      ctx.lineTo(x2, dimY);
      ctx.stroke();
      ctx.restore();

      drawMathRun(ctx, 'b_1', Math.max(lx + 18, x1 - 24), midY + 18, {
        px: 15, mono: true, align: 'center', color: pal.teal, bg: pal.bg, padX: 3, padY: 1
      });
      drawMathRun(ctx, 'b_2', Math.min(lx + lw - 18, x2 + 24), midY + 18, {
        px: 15, mono: true, align: 'center', color: pal.blue, bg: pal.bg, padX: 3, padY: 1
      });
      drawMathRun(ctx, 'd_{eq} = ' + s.deqNm.toFixed(2) + ' nm', midX, Math.min(topH - 14, dimY + 22), {
        px: 15, mono: true, align: 'center', color: pal.cardinal, bg: pal.bg, padX: 5, padY: 1
      });
      if (ribW > 56) {
        drawMathRun(ctx, 'ISF', midX, midY, {
          px: 15, mono: true, align: 'center', color: pal.amber, bg: pal.bg, padX: 5, padY: 2
        });
      }

      // Right Panel: Energy Balance E_rep(d) + gamma_sf * d
      const px0 = narrow ? 54 : leftW + 46;
      const py0 = narrow ? topH + 30 : 38;
      const pw = Math.max(120, w - px0 - 20);
      const ph = Math.max(92, h - py0 - 44);

      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px0 + 0.5, py0 + 0.5, pw - 1, ph - 1);

      const dMin = 0.25;
      const dMax = 14.0;
      // Exact energy balance in units of A: E_tot(d) = E_rep(d) + E_sf(d)
      const eMax = 4.6;

      function mapX(dNm) { return px0 + ((dNm - dMin) / (dMax - dMin)) * pw; }
      function mapY(eNorm) { return py0 + ph - (clamp(eNorm, 0, eMax) / eMax) * ph; }

      // Grid
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let g = 1; g <= 3; g++) {
        const gy = py0 + (g / 4) * ph;
        ctx.beginPath();
        ctx.moveTo(px0, gy);
        ctx.lineTo(px0 + pw, gy);
        ctx.stroke();
      }

      // Repulsive term: A * (baseOff - ln(d/d_eq))
      const baseOff = 0.65;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      let st = false;
      for (let i = 0; i <= 140; i++) {
        const d = lerp(dMin, dMax, i / 140);
        const val = baseOff - Math.log(d / s.deqNm);
        if (val < -0.05 || val > eMax + 0.1) continue;
        const gx = mapX(d);
        const gy = mapY(val);
        if (!st) { ctx.moveTo(gx, gy); st = true; }
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();

      // Stacking fault energy line: gamma_sf * d / A = d / d_eq
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      st = false;
      for (let i = 0; i <= 140; i++) {
        const d = lerp(dMin, dMax, i / 140);
        const val = d / s.deqNm;
        if (val > eMax + 0.05) break;
        const gx = mapX(d);
        const gy = mapY(val);
        if (!st) { ctx.moveTo(gx, gy); st = true; }
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Exact sum E_tot(d) = E_rep(d) + E_sf(d) with minimum at d = d_eq (height baseOff + 1)
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      st = false;
      for (let i = 0; i <= 160; i++) {
        const d = lerp(dMin, dMax, i / 160);
        const val = baseOff + (d / s.deqNm) - Math.log(d / s.deqNm);
        if (val > eMax + 0.1) continue;
        const gx = mapX(d);
        const gy = mapY(val);
        if (!st) { ctx.moveTo(gx, gy); st = true; }
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();

      // Vertical drop & marker at exact equilibrium minimum d_eq
      if (s.deqNm >= dMin && s.deqNm <= dMax) {
        const ex = mapX(s.deqNm);
        const ey = mapY(baseOff + 1.0);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex, py0 + ph);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = pal.cardinal;
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      drawMathRun(ctx, 'Energy Balance E(d)', px0 + pw * 0.5, py0 - 15, {
        px: 15, align: 'center', color: pal.text
      });

      setFont(ctx, 15, true, 400);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('0', px0, py0 + ph + 6);
      ctx.fillText('Separation d (nm)', px0 + pw * 0.5, py0 + ph + 6);
      ctx.fillText('14', px0 + pw, py0 + ph + 6);

      // Crisp opaque-backed legend box in bottom-right (empty quadrant below E_tot and gamma_sf d)
      const legW = 96;
      const legH = 72;
      const legBoxX = px0 + pw - legW - 6;
      const legBoxY = py0 + ph - legH - 8;
      ctx.save();
      ctx.fillStyle = pal.bg;
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.fillRect(legBoxX, legBoxY, legW, legH);
      ctx.strokeRect(legBoxX + 0.5, legBoxY + 0.5, legW - 1, legH - 1);
      ctx.restore();
      const legX = legBoxX + legW - 8;
      drawMathRun(ctx, '─ E_{tot}', legX, legBoxY + 15, { px: 15, align: 'right', color: pal.cardinal });
      drawMathRun(ctx, '-- γ_{sf} d', legX, legBoxY + 37, { px: 15, align: 'right', color: pal.amber });
      drawMathRun(ctx, '-- E_{rep}', legX, legBoxY + 59, { px: 15, align: 'right', color: pal.blue });
    }

    function drawPN(ctx, w, h, pal) {
      const p = computePN();
      const narrow = w < 540;
      const leftW = narrow ? w : Math.floor(w * 0.55);

      const xMax = 4.0;
      const padL = 50;
      const padR = 18;
      const lpW = Math.max(120, leftW - padL - padR);
      const totalH = narrow ? Math.floor(h * 0.54) : h;
      const subGap = 32;
      const subH = Math.max(54, Math.floor((totalH - 36 - 40 - subGap) * 0.5));
      const yTop1 = 34;
      const yTop2 = yTop1 + subH + subGap;

      // Helper to map x/b in [-4, 4]
      function mx(xb) { return padL + ((xb + xMax) / (2 * xMax)) * lpW; }

      // Shaded core width [-w, +w] across both left plots
      const wxL = mx(-p.wOverB);
      const wxR = mx(p.wOverB);

      // Top Left: Disregistry phi(x) / b
      ctx.save();
      ctx.fillStyle = withAlpha(pal.amber, 0.13);
      ctx.fillRect(wxL, yTop1, wxR - wxL, subH);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(padL + 0.5, yTop1 + 0.5, lpW - 1, subH - 1);

      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const xb = lerp(-xMax, xMax, i / 140);
        const phi = Math.atan(xb / p.wOverB) / Math.PI + 0.5;
        const gx = mx(xb);
        const gy = yTop1 + subH - phi * subH;
        if (i === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
      ctx.restore();

      drawMathRun(ctx, 'Disregistry φ(x) / b', padL + lpW * 0.5, yTop1 - 14, {
        px: 15, align: 'center', color: pal.text
      });
      setFont(ctx, 15, true, 400);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('1', padL - 6, yTop1 + 6);
      ctx.fillText('0', padL - 6, yTop1 + subH - 4);

      // Bottom Left: Burgers density rho_b(x)
      const rhoMax = Math.max(0.85, 1 / (Math.PI * 0.32));
      ctx.save();
      ctx.fillStyle = withAlpha(pal.amber, 0.13);
      ctx.fillRect(wxL, yTop2, wxR - wxL, subH);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(padL + 0.5, yTop2 + 0.5, lpW - 1, subH - 1);

      ctx.beginPath();
      ctx.moveTo(mx(-xMax), yTop2 + subH);
      for (let i = 0; i <= 140; i++) {
        const xb = lerp(-xMax, xMax, i / 140);
        const rho = (1 / Math.PI) * (p.wOverB / (xb * xb + p.wOverB * p.wOverB));
        const gx = mx(xb);
        const gy = yTop2 + subH - (clamp(rho, 0, rhoMax) / rhoMax) * subH;
        ctx.lineTo(gx, gy);
      }
      ctx.lineTo(mx(xMax), yTop2 + subH);
      ctx.closePath();
      ctx.fillStyle = withAlpha(pal.teal, 0.22);
      ctx.fill();

      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const xb = lerp(-xMax, xMax, i / 140);
        const rho = (1 / Math.PI) * (p.wOverB / (xb * xb + p.wOverB * p.wOverB));
        const gx = mx(xb);
        const gy = yTop2 + subH - (clamp(rho, 0, rhoMax) / rhoMax) * subH;
        if (i === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
      ctx.restore();

      drawMathRun(ctx, 'Burgers Density b·ρ_b(x)  (FWHM = 2w)', padL + lpW * 0.5, yTop2 - 14, {
        px: 15, align: 'center', color: pal.text
      });

      setFont(ctx, 15, true, 400);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('-4', padL, yTop2 + subH + 6);
      ctx.fillText('x / b', padL + lpW * 0.5, yTop2 + subH + 6);
      ctx.fillText('+4', padL + lpW, yTop2 + subH + 6);

      // Right Panel: Log-scale Peierls stress tau_P / mu vs w / b
      const rx0 = narrow ? 58 : leftW + 48;
      const ry0 = narrow ? totalH + 26 : 34;
      const rw = Math.max(120, w - rx0 - 20);
      const rh = Math.max(92, h - ry0 - 42);

      const wLo = 0.25, wHi = 1.45;
      const logLo = -4.0, logHi = 0.0; // 10^-4 to 10^0

      function mapRX(wb) { return rx0 + ((wb - wLo) / (wHi - wLo)) * rw; }
      function mapRY(logV) { return ry0 + rh - ((clamp(logV, logLo, logHi) - logLo) / (logHi - logLo)) * rh; }

      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(rx0 + 0.5, ry0 + 0.5, rw - 1, rh - 1);

      // Decade gridlines
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let dec = -3; dec <= -1; dec++) {
        const gy = mapRY(dec);
        ctx.beginPath();
        ctx.moveTo(rx0, gy);
        ctx.lineTo(rx0 + rw, gy);
        ctx.stroke();
      }

      // Exponential Peierls-Nabarro curve
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const wb = lerp(wLo, wHi, i / 120);
        const tp = (2 / (1 - pnNu)) * Math.exp(-2 * Math.PI * wb);
        const lv = Math.log10(Math.max(1e-8, tp));
        const gx = mapRX(wb);
        const gy = mapRY(lv);
        if (i === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();

      // Reference regime callouts (Si at bottom clear of high curve; BCC/FCC at top clear of low curve)
      const refs = [
        { wb: 0.38, lbl: 'Si', col: pal.amber, bottom: true },
        { wb: 0.62, lbl: 'BCC', col: pal.blue, bottom: false },
        { wb: 1.05, lbl: 'FCC', col: pal.teal, bottom: false }
      ];
      refs.forEach(function (rf) {
        const gx = mapRX(rf.wb);
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = withAlpha(rf.col, 0.65);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(gx, ry0);
        ctx.lineTo(gx, ry0 + rh);
        ctx.stroke();
        ctx.setLineDash([]);
        drawMathRun(ctx, rf.lbl, gx, rf.bottom ? (ry0 + rh - 18) : (ry0 + 18), {
          px: 15, mono: true, align: 'center', color: rf.col, bg: pal.bg, padX: 3, padY: 1
        });
      });

      // Live operating point
      const curX = mapRX(clamp(p.wOverB, wLo, wHi));
      const curY = mapRY(Math.log10(Math.max(1e-8, p.tauP)));
      ctx.fillStyle = pal.cardinal;
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(curX, curY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawMathRun(ctx, 'Peierls Stress log_{10}(τ_P / μ)', rx0 + rw * 0.5, ry0 - 14, {
        px: 15, align: 'center', color: pal.text
      });

      setFont(ctx, 15, true, 400);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('10⁰', rx0 - 6, mapRY(0));
      ctx.fillText('10⁻²', rx0 - 6, mapRY(-2));
      ctx.fillText('10⁻⁴', rx0 - 6, mapRY(-4));

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('0.3', mapRX(0.3), ry0 + rh + 6);
      ctx.fillText('w / b', rx0 + rw * 0.5, ry0 + rh + 6);
      ctx.fillText('1.4', mapRX(1.4), ry0 + rh + 6);
    }

    function draw() {
      const fit = fitCanvas(ui.canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const pal = getPal(api);
      fillStageBg(ctx, fit.w, fit.h, pal);
      drawGrid(ctx, fit.w, fit.h, pal, 36);
      if (mode === 'shockley') drawShockley(ctx, fit.w, fit.h, pal);
      else drawPN(ctx, fit.w, fit.h, pal);
    }

    syncModeUI();
    updateReadouts();
    bag.observe(ui.stage, draw);
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      destroy: function () { bag.clear(); }
    };
  });

  /* ========================================================================
   * LAB 5: peach-koehler-lab (Slide 6: PK Force + Curvature & Edge Dipole)
   * ======================================================================== */

  SLIDE_DECK.registerLab('peach-koehler-lab', function (mountEl, api, opts) {
    const cfg = opts || (api && api.opts) || {};
    const bag = createBag();
    const ui = makeShell(mountEl);

    // Cu physical constants
    const MU = 48e9;       // Pa
    const B = 0.256e-9;    // m
    const NU = 0.34;
    const T_LINE = 0.5 * MU * B * B; // ~1.573e-9 N
    const L_SEG = 120e-9;  // 120 nm reference bowed segment

    let mode = (cfg.initialMode === 'pair' || cfg.initialMode === 'single') ? cfg.initialMode : 'single';
    let tauXY = 90;        // MPa
    let sigXX = -60;       // MPa
    let kappaL = 0.80;     // dimensionless kappa * L
    if (cfg.focusCurvature === false) {
      kappaL = 0.0;
    } else if (cfg.focusCurvature === true) {
      kappaL = 1.40;
      tauXY = 80;
      sigXX = 0;
    }

    // Pair interaction state (normalized coordinates in [-4.5, 4.5])
    let pairSign = -1;     // -1 opposite (⊥ / ⊤), +1 same (⊥ / ⊥)
    let d2x = 2.1;
    let d2y = 2.1;
    let draggingD2 = false;
    let pairBox = { x: 0, y: 0, w: 1, h: 1, lim: 4.5 };

    const modePills = createPillGroup([
      { id: 'single', label: 'Single Line (PK + Curvature)' },
      { id: 'pair', label: 'Pair Interaction (Dipole)' }
    ], mode, function (id) {
      mode = id;
      syncModeUI();
      updateReadouts();
      draw();
    }, api, bag);

    const signPills = createPillGroup([
      { id: 'opp', label: 'Opposite (⊥ / ⊤)' },
      { id: 'same', label: 'Same (⊥ / ⊥)' }
    ], 'opp', function (id) {
      pairSign = id === 'opp' ? -1 : 1;
      updateReadouts();
      draw();
    }, api, bag);

    const statusBadge = el('span', 'lab-badge-status is-info', 'f = (σ·b)×ξ − Tκn');

    if (cfg.lockMode) {
      modePills.el.style.display = 'none';
    }
    ui.toolbar.appendChild(modePills.el);
    ui.toolbar.appendChild(signPills.el);
    ui.toolbar.appendChild(statusBadge);

    const r1 = createReadoutChip('Glide f_g', '23.0 mN/m');
    const r2 = createReadoutChip('Climb f_c', '15.4 mN/m');
    const r3 = createReadoutChip('Tension f_{LT}', '-10.5 mN/m');
    const r4 = createReadoutChip('Net |f_{net}|', '19.8 mN/m');
    ui.readouts.appendChild(r1.chip);
    ui.readouts.appendChild(r2.chip);
    ui.readouts.appendChild(r3.chip);
    ui.readouts.appendChild(r4.chip);

    const slTau = createSliderControl('Shear τ_{xy}', {
      min: -200, max: 200, step: 5, value: tauXY,
      format: function (v) { return (v >= 0 ? '+' : '') + Math.round(v) + ' MPa'; }
    }, function (v) { tauXY = v; updateReadouts(); draw(); }, api);

    const slSig = createSliderControl('Normal σ_{xx}', {
      min: -200, max: 200, step: 5, value: sigXX,
      format: function (v) { return (v >= 0 ? '+' : '') + Math.round(v) + ' MPa'; }
    }, function (v) { sigXX = v; updateReadouts(); draw(); }, api);

    const slKap = createSliderControl('Curvature κL', {
      min: -2.0, max: 2.0, step: 0.05, value: kappaL,
      format: function (v) { return (v >= 0 ? '+' : '') + v.toFixed(2); }
    }, function (v) { kappaL = v; updateReadouts(); draw(); }, api);

    bag.on(slTau.input, 'input', slTau.handler);
    bag.on(slSig.input, 'input', slSig.handler);
    bag.on(slKap.input, 'input', slKap.handler);

    ui.controls.appendChild(slTau.wrap);
    ui.controls.appendChild(slSig.wrap);
    ui.controls.appendChild(slKap.wrap);

    function syncModeUI() {
      const isSingle = mode === 'single';
      signPills.el.style.display = isSingle ? 'none' : '';
      statusBadge.style.display = isSingle ? '' : 'none';
      ui.controls.style.display = isSingle ? '' : 'none';
      ui.canvas.style.cursor = isSingle ? 'default' : 'grab';

      const k1 = r1.chip.querySelector('.lab-readout-key');
      const k2 = r2.chip.querySelector('.lab-readout-key');
      const k3 = r3.chip.querySelector('.lab-readout-key');
      const k4 = r4.chip.querySelector('.lab-readout-key');
      if (isSingle) {
        k1.innerHTML = formatMathHtml('Glide f_g');
        k2.innerHTML = formatMathHtml('Climb f_c');
        k3.innerHTML = formatMathHtml('Line Tension f_{LT}');
        k4.innerHTML = formatMathHtml('Total |f_{net}|');
      } else {
        k1.innerHTML = formatMathHtml('Angle θ');
        k2.innerHTML = formatMathHtml('Glide f_x*');
        k3.innerHTML = formatMathHtml('Climb f_y*');
        k4.innerHTML = formatMathHtml('State');
      }
    }

    function evalPairForce(x, y, sgn) {
      // Non-singular cutoff a = 0.45 to keep dragging right over origin smooth (Cai 2006 exact)
      const a2 = 0.45 * 0.45;
      const r2 = x * x + y * y;
      const ra2 = r2 + a2;
      const ra4 = ra2 * ra2;
      const sxy = (x * (x * x - y * y + a2)) / ra4;
      const sxx = -(y * (3 * x * x + y * y + 3 * a2)) / ra4;
      return {
        fx: sgn * sxy,
        fy: -sgn * sxx
      };
    }

    function updateReadouts() {
      if (mode === 'single') {
        // Forces in mN/m
        const fg = (tauXY * 1e6 * B) * 1e3;
        const fc = (-sigXX * 1e6 * B) * 1e3;
        const flt = -(T_LINE * (kappaL / L_SEG)) * 1e3;
        const fnetX = fg + flt;
        const fnetY = fc;
        const fnet = Math.hypot(fnetX, fnetY);
        r1.set((fg >= 0 ? '+' : '') + fg.toFixed(1) + ' mN/m');
        r2.set((fc >= 0 ? '+' : '') + fc.toFixed(1) + ' mN/m');
        r3.set((flt >= 0 ? '+' : '') + flt.toFixed(1) + ' mN/m');
        r4.set(fnet.toFixed(1) + ' mN/m');
        if (Math.abs(fnetX) < 1.2) {
          setStatusBadge(statusBadge, 'Glide Balanced · τb ≈ Tκ', 'safe');
        } else if (Math.abs(fc) > Math.abs(fnetX)) {
          setStatusBadge(statusBadge, 'Climb-Dominated Force', 'warn');
        } else {
          setStatusBadge(statusBadge, 'Glide-Driven Motion', 'danger');
        }
      } else {
        const ang = Math.atan2(d2y, d2x) * 180 / Math.PI;
        const pf = evalPairForce(d2x, d2y, pairSign);
        r1.set(ang.toFixed(1) + '°');
        r2.set((pf.fx >= 0 ? '+' : '') + pf.fx.toFixed(3));
        r3.set((pf.fy >= 0 ? '+' : '') + pf.fy.toFixed(3));
        const absAng = Math.abs(ang);
        const near45 = Math.abs(absAng - 45) < 6 || Math.abs(absAng - 135) < 6;
        const near90 = Math.abs(absAng - 90) < 6;
        if (pairSign < 0 && near45) r4.set('45° Stable Dipole');
        else if (pairSign > 0 && near90) r4.set('90° Tilt Wall');
        else if (d2x * pf.fx < 0) r4.set('Glide Attracting');
        else r4.set('Glide Repelling');
      }
    }

    function pointerToPair(pt) {
      const lim = pairBox.lim;
      const nx = ((pt.x - pairBox.x) / pairBox.w) * 2 * lim - lim;
      const ny = (1 - (pt.y - pairBox.y) / pairBox.h) * 2 * lim - lim;
      return {
        x: clamp(nx, -lim * 0.94, lim * 0.94),
        y: clamp(ny, -lim * 0.94, lim * 0.94)
      };
    }

    bag.on(ui.canvas, 'pointerdown', function (ev) {
      if (mode !== 'pair') return;
      pauseAuto(api);
      const pt = getPointerPos(ui.canvas, ev);
      if (pt.x >= pairBox.x && pt.x <= pairBox.x + pairBox.w && pt.y >= pairBox.y && pt.y <= pairBox.y + pairBox.h) {
        draggingD2 = true;
        ui.canvas.style.cursor = 'grabbing';
        const p = pointerToPair(pt);
        d2x = p.x;
        d2y = p.y;
        try { ui.canvas.setPointerCapture(ev.pointerId); } catch (e) {}
        updateReadouts();
        draw();
      }
    });
    bag.on(ui.canvas, 'pointermove', function (ev) {
      if (!draggingD2 || mode !== 'pair') return;
      const p = pointerToPair(getPointerPos(ui.canvas, ev));
      d2x = p.x;
      d2y = p.y;
      updateReadouts();
      draw();
    });
    function endD2(ev) {
      if (!draggingD2) return;
      draggingD2 = false;
      ui.canvas.style.cursor = mode === 'pair' ? 'grab' : 'default';
      try { ui.canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
    }
    bag.on(ui.canvas, 'pointerup', endD2);
    bag.on(ui.canvas, 'pointercancel', endD2);

    function drawSingle(ctx, w, h, pal) {
      const narrow = w < 540;
      const leftW = narrow ? w : Math.floor(w * 0.60);
      const zoneH = h;
      const cx = leftW * 0.5;
      const cy = zoneH * 0.54;
      const maxVecR = Math.min(leftW * 0.36, zoneH * 0.36);

      // Forces in mN/m
      const fg = (tauXY * 1e6 * B) * 1e3;
      const fc = (-sigXX * 1e6 * B) * 1e3;
      const flt = -(T_LINE * (kappaL / L_SEG)) * 1e3;
      const fnetX = fg + flt;
      const fnetY = fc;

      const scale = maxVecR / 55; // 55 mN/m fills maxVecR

      // Slip plane & climb normal guides
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(20, cy);
      ctx.lineTo(leftW - 20, cy);
      ctx.stroke();

      ctx.strokeStyle = withAlpha(pal.axis, 0.55);
      ctx.beginPath();
      ctx.moveTo(cx, 34);
      ctx.lineTo(cx, zoneH - 20);
      ctx.stroke();
      ctx.setLineDash([]);

      // Dashed parallelogram for net force composition
      const netTipX = cx + clamp(fnetX * scale, -maxVecR * 1.15, maxVecR * 1.15);
      const netTipY = cy - clamp(fnetY * scale, -maxVecR * 1.15, maxVecR * 1.15);
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = withAlpha(pal.cardinal, 0.45);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(netTipX, cy);
      ctx.lineTo(netTipX, netTipY);
      ctx.lineTo(cx, netTipY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Vector arrows: Glide (teal), Climb (amber), Line tension (blue, slightly offset vertically so never hides glide), Net (cardinal)
      const fgTipX = cx + fg * scale;
      const fcTipY = cy - fc * scale;
      const fltTipX = cx + flt * scale;

      if (Math.abs(fg) > 0.5) {
        drawArrow(ctx, cx, cy, fgTipX, cy, pal.teal, 2.8, 10);
      }
      if (Math.abs(fc) > 0.5) {
        drawArrow(ctx, cx, cy, cx, fcTipY, pal.amber, 2.8, 10);
      }
      if (Math.abs(flt) > 0.5) {
        drawArrow(ctx, cx, cy + 7, fltTipX, cy + 7, pal.blue, 2.4, 9);
      }
      if (Math.hypot(fnetX, fnetY) > 0.8) {
        drawArrow(ctx, cx, cy, netTipX, netTipY, pal.cardinal, 3.4, 12);
      }

      // Edge dislocation symbol at origin
      drawDislocationSymbol(ctx, cx, cy, 1, pal.text, 10);
      ctx.restore();

      // Clean non-overlapping labels (quadrant-separated + bounding-box collision guard)
      drawMathRun(ctx, 'Peach-Koehler Force Decomposition', cx, 18, {
        px: 15, align: 'center', color: pal.text
      });

      const placedBoxes = [];
      function estMathSize(str) {
        const toks = parseMathTokens(str);
        const hasSc = toks.some(function (tk) { return tk.kind !== 'text'; });
        const bPx = hasSc ? 16 : 15;
        let tw = 0;
        for (let i = 0; i < toks.length; i++) {
          setFont(ctx, toks[i].kind === 'text' ? bPx : 15, true, 400);
          tw += ctx.measureText(toks[i].t).width;
        }
        return { w: tw + 8, h: bPx + 8 };
      }
      function placeForceLabel(str, prefX, prefY, align, color) {
        const sz = estMathSize(str);
        const halfH = sz.h * 0.5;
        const minY = 38 + halfH;
        const maxY = zoneH - 10 - halfH;
        let lx = align === 'center' ? prefX - sz.w * 0.5 : (align === 'right' ? prefX - sz.w : prefX);
        lx = clamp(lx, 8, Math.max(8, leftW - 8 - sz.w));
        const cxOut = align === 'center' ? lx + sz.w * 0.5 : (align === 'right' ? lx + sz.w : lx);

        const offsets = [0, -26, 26, -48, 48, -70, 70];
        let chosenY = clamp(prefY, minY, maxY);
        for (let k = 0; k < offsets.length; k++) {
          const candY = clamp(prefY + offsets[k], minY, maxY);
          const r = { x0: lx - 4, x1: lx + sz.w + 4, y0: candY - halfH - 3, y1: candY + halfH + 3 };
          let hit = false;
          for (let j = 0; j < placedBoxes.length; j++) {
            const b = placedBoxes[j];
            if (r.x0 < b.x1 && r.x1 > b.x0 && r.y0 < b.y1 && r.y1 > b.y0) {
              hit = true;
              break;
            }
          }
          if (!hit) {
            chosenY = candY;
            placedBoxes.push(r);
            break;
          }
          if (k === offsets.length - 1) {
            placedBoxes.push(r);
          }
        }
        drawMathRun(ctx, str, cxOut, chosenY, {
          px: 15, mono: true, align: align, color: color, bg: pal.bg, padX: 4, padY: 1
        });
      }

      if (Math.abs(fc) > 3) {
        const fcOnLeft = fnetX >= 0;
        placeForceLabel('f_c', cx + (fcOnLeft ? -14 : 14), fcTipY, fcOnLeft ? 'right' : 'left', pal.amber);
      }
      if (Math.hypot(fnetX, fnetY) > 4) {
        const offX = fnetX >= 0 ? 12 : -12;
        let offY = fnetY >= 0 ? -16 : 16;
        if (Math.abs(fnetY) < 6) {
          offY = -22;
        }
        placeForceLabel('f_{net}', netTipX + offX, netTipY + offY, fnetX >= 0 ? 'left' : 'right', pal.cardinal);
      }
      if (Math.abs(fg) > 3) {
        const fgY = cy + (fc >= 0 ? 20 : -20);
        placeForceLabel('f_g', fgTipX + (fg > 0 ? 10 : -10), fgY, fg > 0 ? 'left' : 'right', pal.teal);
      }
      if (Math.abs(flt) > 2) {
        const sameSideAsFg = fg * flt > 0;
        const fltY = sameSideAsFg ? (cy + (fc >= 0 ? -20 : 20)) : (cy + 22);
        placeForceLabel('f_{LT}', fltTipX + (flt > 0 ? 10 : -10), fltY, flt > 0 ? 'left' : 'right', pal.blue);
      }

      // Right Panel: Bowed segment schematic + applied stress block
      if (!narrow) {
        const rx = leftW + 14;
        const rw = w - rx - 18;
        const rcx = rx + rw * 0.5;

        // Top box: Bowed line on slip plane
        const box1Y = 34;
        const box1H = Math.floor((h - 68) * 0.50);
        ctx.save();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1.1;
        ctx.strokeRect(rx + 0.5, box1Y + 0.5, rw - 1, box1H - 1);

        const pinY1 = box1Y + 26;
        const pinY2 = box1Y + box1H - 22;
        const midLineX = rcx;
        const bowPx = clamp(kappaL * (rw * 0.16), -rw * 0.34, rw * 0.34);

        // Straight reference chord
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = withAlpha(pal.axis, 0.5);
        ctx.beginPath();
        ctx.moveTo(midLineX, pinY1);
        ctx.lineTo(midLineX, pinY2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Bowed dislocation line
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(midLineX, pinY1);
        ctx.quadraticCurveTo(midLineX + bowPx * 2, (pinY1 + pinY2) * 0.5, midLineX, pinY2);
        ctx.stroke();

        // Pinning nodes
        ctx.fillStyle = pal.text;
        ctx.fillRect(midLineX - 3.5, pinY1 - 3.5, 7, 7);
        ctx.fillRect(midLineX - 3.5, pinY2 - 3.5, 7, 7);

        // Restoring arrow
        if (Math.abs(bowPx) > 4) {
          const apexX = midLineX + bowPx;
          const apexY = (pinY1 + pinY2) * 0.5;
          drawArrow(ctx, apexX, apexY, apexX - Math.sign(bowPx) * Math.min(34, Math.abs(bowPx) + 12), apexY, pal.blue, 2.2, 8);
        }
        ctx.restore();

        drawMathRun(ctx, rw < 210 ? ('Bowing (κL = ' + kappaL.toFixed(2) + ')') : ('Slip-Plane Bowing (κL = ' + kappaL.toFixed(2) + ')'), rcx, box1Y - 14, {
          px: 15, align: 'center', color: pal.text
        });

        // Bottom box: Stress state element
        const box2Y = box1Y + box1H + 30;
        const box2H = Math.max(82, h - box2Y - 14);
        const sq = Math.min(rw * 0.42, box2H * 0.54);
        const sqX = rcx - sq * 0.5;
        const sqY = box2Y + (box2H - sq) * 0.5;

        ctx.save();
        ctx.fillStyle = withAlpha(pal.surface2, 0.7);
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 1.5;
        ctx.fillRect(sqX, sqY, sq, sq);
        ctx.strokeRect(sqX, sqY, sq, sq);

        // Shear tau_xy arrows on top/bottom
        if (Math.abs(tauXY) > 2) {
          const sgn = tauXY > 0 ? 1 : -1;
          const len = clamp(Math.abs(tauXY) / 200, 0.25, 1) * sq * 0.75;
          drawArrow(ctx, rcx - sgn * len * 0.5, sqY - 9, rcx + sgn * len * 0.5, sqY - 9, pal.teal, 2.2, 7);
          drawArrow(ctx, rcx + sgn * len * 0.5, sqY + sq + 9, rcx - sgn * len * 0.5, sqY + sq + 9, pal.teal, 2.2, 7);
        }

        // Normal sigma_xx arrows on left/right
        if (Math.abs(sigXX) > 2) {
          const len = clamp(Math.abs(sigXX) / 200, 0.3, 1) * 26;
          if (sigXX > 0) {
            drawArrow(ctx, sqX + sq + 4, box2Y + box2H * 0.5, sqX + sq + 4 + len, box2Y + box2H * 0.5, pal.amber, 2.2, 7);
            drawArrow(ctx, sqX - 4, box2Y + box2H * 0.5, sqX - 4 - len, box2Y + box2H * 0.5, pal.amber, 2.2, 7);
          } else {
            drawArrow(ctx, sqX + sq + 4 + len, box2Y + box2H * 0.5, sqX + sq + 4, box2Y + box2H * 0.5, pal.amber, 2.2, 7);
            drawArrow(ctx, sqX - 4 - len, box2Y + box2H * 0.5, sqX - 4, box2Y + box2H * 0.5, pal.amber, 2.2, 7);
          }
        }
        ctx.restore();

        drawMathRun(ctx, 'Applied Stress Element', rcx, box2Y - 12, {
          px: 15, align: 'center', color: pal.text
        });
      }
    }

    function drawPair(ctx, w, h, pal) {
      const padT = 32;
      const padB = 34;
      const padL = 42;
      const padR = 24;
      const side = Math.max(120, Math.min(w - padL - padR, h - padT - padB));
      const bx = Math.floor((w - side) * 0.5);
      const by = Math.floor(padT + (h - padT - padB - side) * 0.5);
      const lim = 4.5;
      pairBox = { x: bx, y: by, w: side, h: side, lim: lim };

      const cx = bx + side * 0.5;
      const cy = by + side * 0.5;

      function mapX(v) { return cx + (v / lim) * (side * 0.5); }
      function mapY(v) { return cy - (v / lim) * (side * 0.5); }

      // Tint the 8 angular octants by sign of glide interaction force f_x = sgn * x(x^2-y^2)/r^4
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, by, side, side);
      ctx.clip();

      const R = side * 0.8;
      for (let oct = 0; oct < 8; oct++) {
        const a0 = oct * (Math.PI / 4);
        const a1 = (oct + 1) * (Math.PI / 4);
        const am = (a0 + a1) * 0.5;
        const tx = Math.cos(am);
        const ty = Math.sin(am);
        const fxSign = pairSign * tx * (tx * tx - ty * ty);
        const attractsX = (tx * fxSign) < 0; // pulls horizontally toward x = 0

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R, -a1, -a0);
        ctx.closePath();
        ctx.fillStyle = attractsX ? withAlpha(pal.teal, 0.11) : withAlpha(pal.cardinal, 0.09);
        ctx.fill();
      }

      // Dashed zero-glide-force lines: y = ±x and x = 0
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = withAlpha(pal.text, 0.36);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + side, by + side);
      ctx.moveTo(bx, by + side);
      ctx.lineTo(bx + side, by);
      ctx.moveTo(cx, by);
      ctx.lineTo(cx, by + side);
      ctx.moveTo(bx, cy);
      ctx.lineTo(bx + side, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Highlight stable equilibrium loci
      if (pairSign < 0) {
        // Opposite sign: ±45° stable dipole lines
        [[2.4, 2.4], [-2.4, 2.4], [2.4, -2.4], [-2.4, -2.4]].forEach(function (pt) {
          const ex = mapX(pt[0]);
          const ey = mapY(pt[1]);
          ctx.strokeStyle = pal.teal;
          ctx.lineWidth = 1.8;
          ctx.strokeRect(ex - 5, ey - 5, 10, 10);
        });
      } else {
        // Same sign: vertical tilt wall x = 0
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx, by + 16);
        ctx.lineTo(cx, by + side - 16);
        ctx.stroke();
      }

      // Fixed Dislocation 1 at origin
      drawDislocationSymbol(ctx, cx, cy, 1, pal.text, 10);

      // Draggable Dislocation 2
      const p2x = mapX(d2x);
      const p2y = mapY(d2y);
      const pf = evalPairForce(d2x, d2y, pairSign);

      // Draw connecting line
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = withAlpha(pal.textMuted, 0.55);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Force vectors on Dislocation 2 (smoothly compressed log-like length so visible everywhere)
      const fMag = Math.hypot(pf.fx, pf.fy);
      const visualGain = fMag > 1e-6 ? Math.min(72, 22 * Math.log1p(fMag * 18)) / fMag : 0;
      const vx = pf.fx * visualGain;
      const vy = -pf.fy * visualGain;

      if (Math.abs(vx) > 3) drawArrow(ctx, p2x, p2y, p2x + vx, p2y, pal.teal, 2.2, 8);
      if (Math.abs(vy) > 3) drawArrow(ctx, p2x, p2y, p2x, p2y + vy, pal.amber, 2.2, 8);
      if (Math.hypot(vx, vy) > 4) drawArrow(ctx, p2x, p2y, p2x + vx, p2y + vy, pal.cardinal, 3.0, 10);

      // Drag handle ring + dislocation 2 symbol
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(p2x, p2y, 17, 0, Math.PI * 2);
      ctx.stroke();
      drawDislocationSymbol(ctx, p2x, p2y, pairSign, pal.cardinal, 9);

      ctx.restore();

      // Outer box border
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx + 0.5, by + 0.5, side - 1, side - 1);

      // Clear title & legend outside/at corners
      const eqText = w < 440
        ? (pairSign < 0 ? 'Drag ⊤ · Teal = Attract · □ = 45°' : 'Drag ⊥ · Vertical = 90° Tilt Wall')
        : (pairSign < 0 ? 'Drag ⊤ · Teal = Glide Attract · □ = ±45° Dipole' : 'Drag ⊥ · Vertical Line = 90° Stable Tilt Wall');
      drawMathRun(ctx, eqText, w * 0.5, 16, {
        px: 15, align: 'center', color: pal.text
      });

      if (Math.hypot(vx, vy) > 10) {
        drawMathRun(ctx, 'f_{12}', clamp(p2x + vx + (vx >= 0 ? 16 : -16), bx + 26, bx + side - 26), clamp(p2y + vy + (vy >= 0 ? 16 : -16), by + 22, by + side - 18), {
          px: 15, mono: true, align: 'center', color: pal.cardinal, bg: pal.bg, padX: 4, padY: 1
        });
      }
    }

    function draw() {
      const fit = fitCanvas(ui.canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const pal = getPal(api);
      fillStageBg(ctx, fit.w, fit.h, pal);
      drawGrid(ctx, fit.w, fit.h, pal, 36);
      if (mode === 'single') drawSingle(ctx, fit.w, fit.h, pal);
      else drawPair(ctx, fit.w, fit.h, pal);
    }

    syncModeUI();
    updateReadouts();
    bag.observe(ui.stage, draw);
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      destroy: function () { bag.clear(); }
    };
  });

  /* ========================================================================
   * LAB 6: mobility-law-lab (Slide 7: FCC Drag vs BCC Kink-Pair Mobility)
   * ======================================================================== */

  SLIDE_DECK.registerLab('mobility-law-lab', function (mountEl, api, opts) {
    const cfg = opts || (api && api.opts) || {};
    const bag = createBag();
    const ui = makeShell(mountEl);

    const KB_EV = 8.617333e-5; // eV / K
    const B_CU = 0.256e-9;
    const B_FE = 0.248e-9;
    const CS_CU = 2300;        // m/s
    const CS_FE = 3200;        // m/s
    const DG0_FE = 0.80;       // eV
    const TAUP_FE = 380;       // MPa

    let mode = (cfg.initialMode && ['fcc', 'bcc', 'compare'].indexOf(cfg.initialMode) !== -1) ? cfg.initialMode : 'compare';
    let tempK = 300;
    let stressMPa = 120;
    let loopPhase = 0.15;
    let active = true;

    const pills = createPillGroup([
      { id: 'fcc', label: 'FCC Cu (Drag)' },
      { id: 'bcc', label: 'BCC Fe (Kink-Pair)' },
      { id: 'compare', label: 'Compare' }
    ], mode, function (id) {
      mode = id;
      updateReadouts();
      draw();
    }, api, bag);

    const badge = el('span', 'lab-badge-status is-warn', 'BCC Screw Rate-Limiting');
    if (cfg.lockMode) {
      pills.el.style.display = 'none';
    }
    ui.toolbar.appendChild(pills.el);
    ui.toolbar.appendChild(badge);

    const rFcc = createReadoutChip('v_{FCC} (Cu)', '0 m/s');
    const rBccS = createReadoutChip('v_{screw} (Fe)', '0 m/s');
    const rRatio = createReadoutChip('Anisotropy v_e / v_s', '1.0');
    const rDG = createReadoutChip('Barrier ΔG(τ)', '0.40 eV');
    ui.readouts.appendChild(rFcc.chip);
    ui.readouts.appendChild(rBccS.chip);
    ui.readouts.appendChild(rRatio.chip);
    ui.readouts.appendChild(rDG.chip);

    const slTemp = createSliderControl('Temperature T', {
      min: 77, max: 900, step: 5, value: 300,
      format: function (v) { return Math.round(v) + ' K'; }
    }, function (v) {
      tempK = v;
      updateReadouts();
      draw();
    }, api);

    const slTau = createSliderControl('Resolved Shear τ', {
      min: 5, max: 350, step: 5, value: 120,
      format: function (v) { return Math.round(v) + ' MPa'; }
    }, function (v) {
      stressMPa = v;
      updateReadouts();
      draw();
    }, api);

    bag.on(slTemp.input, 'input', slTemp.handler);
    bag.on(slTau.input, 'input', slTau.handler);
    ui.controls.appendChild(slTemp.wrap);
    ui.controls.appendChild(slTau.wrap);

    function vFCC(tauMPa, T) {
      const Bdrag = 2.0e-5 * (0.15 + 0.85 * (T / 300));
      const vLin = (tauMPa * 1e6 * B_CU) / Bdrag;
      return vLin / Math.sqrt(1 + Math.pow(vLin / CS_CU, 2));
    }

    function vBCCEdge(tauMPa, T) {
      const Bdrag = 3.2e-5 * (0.18 + 0.82 * (T / 300));
      const vLin = (tauMPa * 1e6 * B_FE) / Bdrag;
      return vLin / Math.sqrt(1 + Math.pow(vLin / CS_FE, 2));
    }

    function deltaGFe(tauMPa) {
      const ratio = clamp(tauMPa / TAUP_FE, 0, 1);
      return DG0_FE * Math.pow(1 - Math.pow(ratio, 0.75), 1.25);
    }

    function vBCCScrew(tauMPa, T) {
      const dG = deltaGFe(tauMPa);
      const v0 = 3500;
      const vKP = v0 * Math.exp(-dG / (KB_EV * T));
      const vDrag = vBCCEdge(tauMPa, T);
      return 1 / (1 / Math.max(1e-18, vKP) + 1 / Math.max(1e-6, vDrag));
    }

    function updateReadouts() {
      const vf = vFCC(stressMPa, tempK);
      const vs = vBCCScrew(stressMPa, tempK);
      const ve = vBCCEdge(stressMPa, tempK);
      const dG = deltaGFe(stressMPa);
      const ratio = mode === 'fcc' ? 1.0 : ve / Math.max(1e-12, vs);

      const k1 = rFcc.chip.querySelector('.lab-readout-key');
      const k2 = rBccS.chip.querySelector('.lab-readout-key');
      const k3 = rRatio.chip.querySelector('.lab-readout-key');
      const k4 = rDG.chip.querySelector('.lab-readout-key');

      if (mode === 'fcc') {
        const Bdrag = 2.0e-5 * (0.15 + 0.85 * (tempK / 300));
        k1.innerHTML = formatMathHtml('v_{FCC} (Cu)');
        k2.innerHTML = formatMathHtml('Drag B(T)');
        k3.innerHTML = formatMathHtml('Mach v / c_s');
        k4.innerHTML = formatMathHtml('Anisotropy v_e / v_s');
        rFcc.set(fmtSci(vf) + ' m/s');
        rBccS.set((Bdrag * 1e6).toFixed(1) + ' μPa·s');
        rRatio.set((vf / CS_CU).toFixed(2));
        rDG.set('1.00 (Iso)');
        setStatusBadge(badge, 'Overdamped Phonon Drag · B(T) ∝ T', 'safe');
        return;
      }

      k1.innerHTML = formatMathHtml('v_{FCC} (Cu)');
      k2.innerHTML = formatMathHtml('v_{screw} (Fe)');
      k3.innerHTML = formatMathHtml('Anisotropy v_e / v_s');
      k4.innerHTML = formatMathHtml('Barrier ΔG(τ)');
      rFcc.set(fmtSci(vf) + ' m/s');
      rBccS.set(fmtSci(vs) + ' m/s');
      rRatio.set(ratio > 1e6 ? '>10⁶' : fmtSci(ratio));
      rDG.set(dG.toFixed(2) + ' eV');

      if (ratio > 100) {
        setStatusBadge(badge, 'Strong Screw Anisotropy · Low-T BCC', 'danger');
      } else if (ratio > 5) {
        setStatusBadge(badge, 'Thermal Kink-Pair Activation', 'warn');
      } else {
        setStatusBadge(badge, 'Athermal / Drag-Limited Regime', 'safe');
      }
    }

    function draw() {
      const fit = fitCanvas(ui.canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      fillStageBg(ctx, w, h, pal);
      drawGrid(ctx, w, h, pal, 36);

      const narrow = w < 540;
      const leftW = narrow ? w : Math.floor(w * 0.58);
      const px0 = 58;
      const py0 = 34;
      const pw = Math.max(120, leftW - px0 - 16);
      const ph = Math.max(92, (narrow ? Math.floor(h * 0.54) : h) - py0 - 44);

      const tauMax = 350;
      const logMin = -4;
      const logMax = 4;

      function mapX(t) { return px0 + (t / tauMax) * pw; }
      function mapY(lv) { return py0 + ph - ((clamp(lv, logMin, logMax) - logMin) / (logMax - logMin)) * ph; }

      // Left Panel: Log-Velocity vs Shear Stress
      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px0 + 0.5, py0 + 0.5, pw - 1, ph - 1);

      // Decade horizontal lines
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      for (let d = -3; d <= 3; d += 2) {
        const gy = mapY(d);
        ctx.beginPath();
        ctx.moveTo(px0, gy);
        ctx.lineTo(px0 + pw, gy);
        ctx.stroke();
      }

      // Shear wave speed c_s asymptote
      const yCs = mapY(Math.log10(CS_CU));
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = withAlpha(pal.textMuted, 0.55);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px0, yCs);
      ctx.lineTo(px0 + pw, yCs);
      ctx.stroke();
      ctx.setLineDash([]);

      function plotCurve(fn, col, lw, dashed) {
        ctx.save();
        if (dashed) ctx.setLineDash([5, 4]);
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        let st = false;
        for (let i = 1; i <= 140; i++) {
          const tau = (i / 140) * tauMax;
          const v = fn(tau, tempK);
          const lv = Math.log10(Math.max(1e-12, v));
          if (lv < logMin - 0.15) continue;
          const gx = mapX(tau);
          const gy = mapY(lv);
          if (!st) { ctx.moveTo(gx, gy); st = true; }
          else ctx.lineTo(gx, gy);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (mode === 'fcc' || mode === 'compare') {
        plotCurve(vFCC, pal.teal, 2.6, false);
      }
      if (mode === 'bcc' || mode === 'compare') {
        plotCurve(vBCCEdge, pal.amber, 1.8, true);
        plotCurve(vBCCScrew, pal.cardinal, 2.8, false);
      }

      // Operating stress vertical marker & points
      const ox = mapX(stressMPa);
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = withAlpha(pal.text, 0.5);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ox, py0);
      ctx.lineTo(ox, py0 + ph);
      ctx.stroke();
      ctx.setLineDash([]);

      if (mode === 'fcc' || mode === 'compare') {
        const oy = mapY(Math.log10(Math.max(1e-12, vFCC(stressMPa, tempK))));
        ctx.fillStyle = pal.teal;
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (mode === 'bcc' || mode === 'compare') {
        const lvs = Math.log10(Math.max(1e-12, vBCCScrew(stressMPa, tempK)));
        const oy = mapY(lvs);
        ctx.fillStyle = pal.cardinal;
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Axis labels
      const mobTitle = pw < 310
        ? ('log_{10} v (m/s) · T = ' + Math.round(tempK) + ' K')
        : ('Mobility log_{10} v (m/s) · T = ' + Math.round(tempK) + ' K');
      drawMathRun(ctx, mobTitle, px0 + pw * 0.5, py0 - 15, {
        px: 15, align: 'center', color: pal.text
      });
      setFont(ctx, 15, true, 400);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('10⁴', px0 - 6, mapY(4));
      ctx.fillText('10⁰', px0 - 6, mapY(0));
      ctx.fillText('10⁻⁴', px0 - 6, mapY(-4));

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('0', px0, py0 + ph + 6);
      ctx.fillText('τ (MPa)', px0 + pw * 0.5, py0 + ph + 6);
      ctx.fillText('350', px0 + pw, py0 + ph + 6);

      // Legend in bottom-right of velocity chart (clear of rising curves)
      const legX = px0 + pw - 8;
      let legY = py0 + ph - 14;
      if (mode === 'bcc' || mode === 'compare') {
        drawMathRun(ctx, '─ Fe screw', legX, legY, { px: 15, align: 'right', color: pal.cardinal, bg: pal.bg, padX: 4, padY: 1 });
        legY -= 22;
        drawMathRun(ctx, '-- Fe edge', legX, legY, { px: 15, align: 'right', color: pal.amber, bg: pal.bg, padX: 4, padY: 1 });
        legY -= 22;
      }
      if (mode === 'fcc' || mode === 'compare') {
        drawMathRun(ctx, '─ Cu drag', legX, legY, { px: 15, align: 'right', color: pal.teal, bg: pal.bg, padX: 4, padY: 1 });
      }

      // Right Panel: Animated Expanding Dislocation Loop
      const rx0 = narrow ? 20 : leftW + 18;
      const ry0 = narrow ? py0 + ph + 44 : 34;
      const rw = Math.max(120, w - rx0 - 18);
      const rh = Math.max(100, h - ry0 - 44);
      const rcx = rx0 + rw * 0.5;
      const rcy = ry0 + rh * 0.54;

      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(rx0 + 0.5, ry0 + 0.5, rw - 1, rh - 1);

      // Burgers vector arrow indicator at top-left of loop box
      drawArrow(ctx, rx0 + 14, ry0 + 20, rx0 + 46, ry0 + 20, pal.text, 2.0, 7);
      drawMathRun(ctx, 'b', rx0 + 54, ry0 + 20, { px: 15, mono: true, align: 'left', color: pal.text });

      const maxRX = rw * 0.40;
      const maxRY = rh * 0.33;
      const pFrac = loopPhase; // 0.12 .. 1.0
      const alphaFade = pFrac > 0.88 ? clamp((1 - pFrac) / 0.12, 0.15, 1) : 1;

      function drawStadiumLoop(aRx, aRy, strokeCol, dashed, showScrewHighlight) {
        ctx.save();
        if (dashed) ctx.setLineDash([5, 4]);
        ctx.strokeStyle = withAlpha(strokeCol, alphaFade);
        ctx.lineWidth = dashed ? 2.0 : 2.8;
        const straightHalf = Math.max(0, aRx - aRy);
        ctx.beginPath();
        if (straightHalf > 2) {
          ctx.moveTo(rcx - straightHalf, rcy - aRy);
          ctx.lineTo(rcx + straightHalf, rcy - aRy);
          ctx.arc(rcx + straightHalf, rcy, aRy, -Math.PI / 2, Math.PI / 2);
          ctx.lineTo(rcx - straightHalf, rcy + aRy);
          ctx.arc(rcx - straightHalf, rcy, aRy, Math.PI / 2, -Math.PI / 2);
        } else {
          ctx.ellipse(rcx, rcy, Math.max(4, aRx), Math.max(4, aRy), 0, 0, Math.PI * 2);
        }
        ctx.closePath();
        ctx.stroke();

        // Highlight long straight screw segments on BCC loop
        if (showScrewHighlight && straightHalf > 8) {
          ctx.setLineDash([]);
          ctx.strokeStyle = withAlpha(pal.cardinal, alphaFade);
          ctx.lineWidth = 3.6;
          ctx.beginPath();
          ctx.moveTo(rcx - straightHalf, rcy - aRy);
          ctx.lineTo(rcx + straightHalf, rcy - aRy);
          ctx.moveTo(rcx - straightHalf, rcy + aRy);
          ctx.lineTo(rcx + straightHalf, rcy + aRy);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (mode === 'fcc' || mode === 'compare') {
        const rBase = Math.min(maxRX, maxRY) * pFrac;
        drawStadiumLoop(rBase, rBase * 0.94, pal.teal, mode === 'compare', false);
      }
      if (mode === 'bcc' || mode === 'compare') {
        const vs = vBCCScrew(stressMPa, tempK);
        const ve = vBCCEdge(stressMPa, tempK);
        const logRatio = Math.log10(Math.max(1, ve / Math.max(1e-7, vs)));
        const aspect = clamp(1 + 0.95 * logRatio, 1.0, 5.2);
        const rx = maxRX * pFrac;
        const ry = clamp(rx / aspect, 6, maxRY * pFrac);
        drawStadiumLoop(rx, ry, pal.cardinal, false, aspect > 1.6);
      }
      ctx.restore();

      drawMathRun(ctx, 'Expanding Loop Shape', rcx, ry0 - 15, {
        px: 15, align: 'center', color: pal.text
      });
      setFont(ctx, 15, false, 400);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Screw (∥ b) · Edge (⊥ b)', rcx, ry0 + rh + 6);
    }

    bag.loop(api, function (dt) {
      if (!active) return;
      const vf = vFCC(stressMPa, tempK);
      const ve = vBCCEdge(stressMPa, tempK);
      const refV = mode === 'fcc' ? vf : ve;
      const speed = 0.14 + 0.22 * clamp(Math.log10(1 + refV) / 3.5, 0.1, 1.2);
      loopPhase += dt * speed;
      if (loopPhase > 1.0) loopPhase = 0.14;
      draw();
    });

    updateReadouts();
    bag.observe(ui.stage, draw);
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onActivate: function () { active = true; draw(); },
      onDeactivate: function () { active = false; },
      destroy: function () { bag.clear(); }
    };
  });

  /* ========================================================================
   * LAB 7: frank-read-lab (Slide 8: Real Discretized Frank-Read & Orowan)
   * ======================================================================== */

  SLIDE_DECK.registerLab('frank-read-lab', function (mountEl, api, opts) {
    const cfg = opts || (api && api.opts) || {};
    const bag = createBag();
    const ui = makeShell(mountEl);

    const MU = 48e9;
    const B = 0.256e-9;

    let mode = (cfg.initialMode === 'orowan' || cfg.initialMode === 'fr') ? cfg.initialMode : 'fr';
    let tauRatio = 1.35;      // tau / tau_c
    let pinSpacingUm = 0.80;  // L in microns
    let running = true;
    let active = true;

    // Frank-Read solver state (dimensionless units: pins at (-0.5, 0) and (+0.5, 0))
    const PIN_A = { x: -0.5, y: 0.0 };
    const PIN_B = { x:  0.5, y: 0.0 };
    let activeLine = [];
    let emittedLoops = [];
    let pinchFlashes = [];
    let loopCount = 0;
    let sweptAreaTotal = 0;

    // Orowan solver state (precipitates at (-0.5, 0) and (+0.5, 0), radius 0.14)
    const OBS_R = 0.14;
    const OBS_X = [-0.5, 0.5];
    let orowanLine = [];
    let orowanRings = [0, 0]; // number of shear rings around each precipitate
    let orowanPassCount = 0;
    let orowanPinchCooldown = 0;

    const modePills = createPillGroup([
      { id: 'fr', label: 'Frank-Read Source' },
      { id: 'orowan', label: 'Orowan Bypass' }
    ], mode, function (id) {
      mode = id;
      resetSim();
      updateReadouts();
      draw();
    }, api, bag);

    const actionWrap = el('div', 'lab-pill-group');
    const playBtn = el('button', 'lab-pill is-active', 'Pause');
    playBtn.type = 'button';
    const resetBtn = el('button', 'lab-pill', 'Reset');
    resetBtn.type = 'button';
    actionWrap.appendChild(playBtn);
    actionWrap.appendChild(resetBtn);

    const statusBadge = el('span', 'lab-badge-status is-danger', 'Supercritical · Multiplying');

    if (cfg.lockMode) {
      modePills.el.style.display = 'none';
    }
    ui.toolbar.appendChild(modePills.el);
    ui.toolbar.appendChild(actionWrap);
    ui.toolbar.appendChild(statusBadge);

    const rTc = createReadoutChip(mode === 'orowan' ? 'Orowan τ_{Or}' : 'Critical τ_c', '15.4 MPa');
    const rTau = createReadoutChip('Applied τ', '20.7 MPa');
    const rLoops = createReadoutChip(mode === 'orowan' ? 'Bypass Passes' : 'Emitted Loops', '0');
    const rGamma = createReadoutChip('Plastic Shear γ_p', '0.00%');
    ui.readouts.appendChild(rTc.chip);
    ui.readouts.appendChild(rTau.chip);
    ui.readouts.appendChild(rLoops.chip);
    ui.readouts.appendChild(rGamma.chip);

    const slStress = createSliderControl(mode === 'orowan' ? 'Stress Ratio τ / τ_{Or}' : 'Stress Ratio τ / τ_c', {
      min: 0.20, max: 2.20, step: 0.05, value: 1.35,
      format: function (v) { return v.toFixed(2); }
    }, function (v) {
      tauRatio = v;
      updateReadouts();
    }, api);

    const slLen = createSliderControl(mode === 'orowan' ? 'Obstacle Spacing L' : 'Pin Spacing L', {
      min: 0.30, max: 1.50, step: 0.05, value: 0.80,
      format: function (v) { return v.toFixed(2) + ' μm'; }
    }, function (v) {
      pinSpacingUm = v;
      updateReadouts();
    }, api);

    bag.on(slStress.input, 'input', slStress.handler);
    bag.on(slLen.input, 'input', slLen.handler);
    ui.controls.appendChild(slStress.wrap);
    ui.controls.appendChild(slLen.wrap);

    bag.on(playBtn, 'click', function () {
      pauseAuto(api);
      running = !running;
      playBtn.textContent = running ? 'Pause' : 'Play';
      playBtn.classList.toggle('is-active', running);
    });
    bag.on(resetBtn, 'click', function () {
      pauseAuto(api);
      resetSim();
      updateReadouts();
      draw();
    });

    function resampleOpen(pts, dsTarget, minN, maxN) {
      const n = pts.length;
      if (n < 2) return pts.slice();
      const cum = [0];
      for (let i = 1; i < n; i++) {
        cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      }
      const total = cum[n - 1];
      if (total < 1e-6) return pts.slice();
      const targetN = clamp(Math.round(total / dsTarget) + 1, minN || 24, maxN || 92);
      const out = [{ x: pts[0].x, y: pts[0].y }];
      let seg = 0;
      for (let k = 1; k < targetN - 1; k++) {
        const s = (k / (targetN - 1)) * total;
        while (seg < n - 2 && cum[seg + 1] < s) seg++;
        const denom = Math.max(1e-9, cum[seg + 1] - cum[seg]);
        const t = clamp((s - cum[seg]) / denom, 0, 1);
        out.push({
          x: lerp(pts[seg].x, pts[seg + 1].x, t),
          y: lerp(pts[seg].y, pts[seg + 1].y, t)
        });
      }
      out.push({ x: pts[n - 1].x, y: pts[n - 1].y });
      return out;
    }

    function resampleClosed(pts, targetN) {
      const n = pts.length;
      if (n < 3) return pts.slice();
      const cum = [0];
      for (let i = 1; i <= n; i++) {
        const a = pts[i - 1];
        const b = pts[i % n];
        cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
      }
      const total = cum[n];
      if (total < 1e-6) return pts.slice();
      const out = [];
      let seg = 0;
      for (let k = 0; k < targetN; k++) {
        const s = (k / targetN) * total;
        while (seg < n - 1 && cum[seg + 1] < s) seg++;
        const a = pts[seg];
        const b = pts[(seg + 1) % n];
        const denom = Math.max(1e-9, cum[seg + 1] - cum[seg]);
        const t = clamp((s - cum[seg]) / denom, 0, 1);
        out.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
      }
      return out;
    }

    function polyLength(pts) {
      let s = 0;
      for (let i = 1; i < pts.length; i++) {
        s += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      }
      return s;
    }

    function initFrankRead() {
      activeLine = [];
      const nInit = 32;
      for (let i = 0; i < nInit; i++) {
        const u = i / (nInit - 1);
        activeLine.push({
          x: lerp(PIN_A.x, PIN_B.x, u),
          y: 0.04 * Math.sin(Math.PI * u)
        });
      }
      emittedLoops = [];
      pinchFlashes = [];
      loopCount = 0;
      sweptAreaTotal = 0;
    }

    function initOrowanLine() {
      orowanLine = [];
      const n = 72;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        orowanLine.push({ x: lerp(-1.55, 1.55, u), y: -0.78 });
      }
      orowanPinchCooldown = 0;
    }

    function resetSim() {
      initFrankRead();
      initOrowanLine();
      orowanRings = [0, 0];
      orowanPassCount = 0;
    }

    function stepOpenCurve(pts, dtSub, drive, pinEnds) {
      const n = pts.length;
      const next = pts.map(function (p) { return { x: p.x, y: p.y }; });
      const M = 0.30;
      for (let i = 1; i < n - 1; i++) {
        const dx1 = pts[i].x - pts[i - 1].x;
        const dy1 = pts[i].y - pts[i - 1].y;
        const dx2 = pts[i + 1].x - pts[i].x;
        const dy2 = pts[i + 1].y - pts[i].y;
        const s1 = Math.max(1e-5, Math.hypot(dx1, dy1));
        const s2 = Math.max(1e-5, Math.hypot(dx2, dy2));
        const t1x = dx1 / s1, t1y = dy1 / s1;
        const t2x = dx2 / s2, t2y = dy2 / s2;

        let tmx = t1x + t2x;
        let tmy = t1y + t2y;
        const tmL = Math.hypot(tmx, tmy);
        if (tmL > 1e-5) { tmx /= tmL; tmy /= tmL; }
        else { tmx = t1x; tmy = t1y; }

        // Outward normal (+y initially for left-to-right line)
        const nx = -tmy;
        const ny = tmx;
        const cross = t1x * t2y - t1y * t2x;
        const dot = clamp(t1x * t2x + t1y * t2y, -1, 1);
        const dTheta = Math.atan2(cross, dot);
        const kappa = clamp((-2 * dTheta) / (s1 + s2), -11, 11);
        const vn = M * (drive - kappa);

        next[i].x += nx * vn * dtSub;
        next[i].y += ny * vn * dtSub;
      }
      if (!pinEnds) {
        // Free horizontal-slope ends for Orowan gliding line
        next[0].y = next[1].y;
        next[n - 1].y = next[n - 2].y;
      }
      return next;
    }

    function stepClosedLoop(pts, dtSub, drive) {
      const n = pts.length;
      const next = pts.map(function (p) { return { x: p.x, y: p.y }; });
      const M = 0.28;
      for (let i = 0; i < n; i++) {
        const pm = pts[(i - 1 + n) % n];
        const pc = pts[i];
        const pp = pts[(i + 1) % n];
        const dx1 = pc.x - pm.x, dy1 = pc.y - pm.y;
        const dx2 = pp.x - pc.x, dy2 = pp.y - pc.y;
        const s1 = Math.max(1e-5, Math.hypot(dx1, dy1));
        const s2 = Math.max(1e-5, Math.hypot(dx2, dy2));
        const t1x = dx1 / s1, t1y = dy1 / s1;
        const t2x = dx2 / s2, t2y = dy2 / s2;

        let tmx = t1x + t2x, tmy = t1y + t2y;
        const tmL = Math.hypot(tmx, tmy);
        if (tmL > 1e-5) { tmx /= tmL; tmy /= tmL; }
        else { tmx = t1x; tmy = t1y; }

        const nx = -tmy;
        const ny = tmx;
        const cross = t1x * t2y - t1y * t2x;
        const dot = clamp(t1x * t2x + t1y * t2y, -1, 1);
        const dTheta = Math.atan2(cross, dot);
        const kappa = clamp((-2 * dTheta) / (s1 + s2), -10, 10);
        const vn = M * (drive - kappa);
        next[i].x += nx * vn * dtSub;
        next[i].y += ny * vn * dtSub;
      }
      return resampleClosed(next, 60);
    }

    function stepFrankRead(dt) {
      const substeps = 6;
      const dtSub = Math.min(0.0024, dt / substeps);
      const drive = 2.0 * tauRatio;

      for (let s = 0; s < substeps; s++) {
        activeLine = stepOpenCurve(activeLine, dtSub, drive, true);
        activeLine = resampleOpen(activeLine, 0.055, 24, 94);

        // Real topological pinch-off check when backward arms wrap below y = 0
        const len = polyLength(activeLine);
        if (len > 2.15 && activeLine.length >= 26) {
          const n = activeLine.length;
          const leftEnd = Math.floor(n * 0.45);
          const rightStart = Math.ceil(n * 0.55);
          let bestI = -1, bestJ = -1, bestD = 1e9;
          for (let i = 3; i < leftEnd; i++) {
            const pi = activeLine[i];
            if (pi.y > -0.02) continue;
            for (let j = Math.max(rightStart, i + 12); j < n - 3; j++) {
              const pj = activeLine[j];
              if (pj.y > -0.02) continue;
              const d = Math.hypot(pi.x - pj.x, pi.y - pj.y);
              if (d < bestD) {
                bestD = d;
                bestI = i;
                bestJ = j;
              }
            }
          }
          if (bestI >= 0 && bestD < 0.115) {
            const outerLoop = resampleClosed(activeLine.slice(bestI, bestJ + 1), 60);
            emittedLoops.push({ pts: outerLoop, age: 0 });
            if (emittedLoops.length > 5) emittedLoops.shift();

            const fx = 0.5 * (activeLine[bestI].x + activeLine[bestJ].x);
            const fy = 0.5 * (activeLine[bestI].y + activeLine[bestJ].y);
            pinchFlashes.push({ x: fx, y: fy, life: 1.0 });

            const inner = activeLine.slice(0, bestI + 1).concat(activeLine.slice(bestJ));
            activeLine = resampleOpen(inner, 0.055, 24, 60);
            loopCount++;
            sweptAreaTotal += 2.2;
          }
        }

        // Advance emitted closed loops
        for (let k = emittedLoops.length - 1; k >= 0; k--) {
          const lp = emittedLoops[k];
          lp.pts = stepClosedLoop(lp.pts, dtSub, drive);
          lp.age += dtSub;
          let maxR = 0;
          for (let m = 0; m < lp.pts.length; m++) {
            const r = Math.hypot(lp.pts[m].x, lp.pts[m].y);
            if (r > maxR) maxR = r;
          }
          if (maxR > 2.85 || maxR < 0.12) {
            emittedLoops.splice(k, 1);
          }
        }
      }

      for (let f = pinchFlashes.length - 1; f >= 0; f--) {
        pinchFlashes[f].life -= dt * 1.6;
        if (pinchFlashes[f].life <= 0) pinchFlashes.splice(f, 1);
      }
      if (tauRatio > 1.0) sweptAreaTotal += dt * 0.45 * (tauRatio - 0.8);
    }

    function stepOrowan(dt) {
      const substeps = 6;
      const dtSub = Math.min(0.0022, dt / substeps);
      // Effective spacing between obstacle surfaces is L_eff = 1 - 2*OBS_R = 0.72 -> critical curvature = 2/0.72 = 2.78
      const drive = (2.0 / (1.0 - 2 * OBS_R)) * tauRatio;
      orowanPinchCooldown = Math.max(0, orowanPinchCooldown - dt);

      for (let s = 0; s < substeps; s++) {
        orowanLine = stepOpenCurve(orowanLine, dtSub, drive, false);
        // Project any node penetrating an impenetrable precipitate onto its boundary
        for (let i = 0; i < orowanLine.length; i++) {
          const p = orowanLine[i];
          for (let o = 0; o < OBS_X.length; o++) {
            const dx = p.x - OBS_X[o];
            const dy = p.y;
            const d = Math.hypot(dx, dy);
            if (d < OBS_R) {
              const ux = d > 1e-6 ? dx / d : 0;
              const uy = d > 1e-6 ? dy / d : -1;
              p.x = OBS_X[o] + ux * OBS_R;
              p.y = uy * OBS_R;
            }
          }
        }
        orowanLine = resampleOpen(orowanLine, 0.048, 56, 110);

        // Detect Orowan bypass pinch-off behind precipitates when supercritical
        if (orowanPinchCooldown <= 0 && tauRatio > 1.0) {
          let midYMax = -10;
          for (let i = 0; i < orowanLine.length; i++) {
            if (Math.abs(orowanLine[i].x) < 0.25 && orowanLine[i].y > midYMax) {
              midYMax = orowanLine[i].y;
            }
          }
          if (midYMax > 0.54) {
            // Pinch off Orowan loops around both precipitates & release straightened upper line
            orowanRings[0] = Math.min(4, orowanRings[0] + 1);
            orowanRings[1] = Math.min(4, orowanRings[1] + 1);
            orowanPassCount++;
            sweptAreaTotal += 2.6;
            pinchFlashes.push({ x: OBS_X[0], y: OBS_R + 0.05, life: 1.0 });
            pinchFlashes.push({ x: OBS_X[1], y: OBS_R + 0.05, life: 1.0 });

            const detached = [];
            for (let k = 0; k < 72; k++) {
              const x = lerp(-1.55, 1.55, k / 71);
              const bow = 0.24 + 0.22 * Math.cos(Math.PI * x);
              detached.push({ x: x, y: OBS_R + 0.14 + Math.max(0, bow) });
            }
            orowanLine = detached;
            orowanPinchCooldown = 1.6;
          }
        }
      }

      // Reset incoming line once passed cleanly out the top
      let minY = 10;
      for (let i = 0; i < orowanLine.length; i++) {
        if (orowanLine[i].y < minY) minY = orowanLine[i].y;
      }
      if (minY > 0.92) {
        initOrowanLine();
      }

      for (let f = pinchFlashes.length - 1; f >= 0; f--) {
        pinchFlashes[f].life -= dt * 1.6;
        if (pinchFlashes[f].life <= 0) pinchFlashes.splice(f, 1);
      }
    }

    function updateReadouts() {
      const L_m = pinSpacingUm * 1e-6;
      const effL = mode === 'orowan' ? L_m * (1 - 2 * OBS_R) : L_m;
      const tcMPa = (MU * B / effL) * 1e-6; // tau_c ~ mu b / L or mu b / (L - D)
      const tAppMPa = tcMPa * tauRatio;
      const kTc = rTc.chip.querySelector('.lab-readout-key');
      const kLoops = rLoops.chip.querySelector('.lab-readout-key');
      if (kTc) kTc.innerHTML = formatMathHtml(mode === 'orowan' ? 'Orowan τ_{Or}' : 'Critical τ_c');
      if (kLoops) kLoops.innerHTML = formatMathHtml(mode === 'orowan' ? 'Bypass Passes' : 'Emitted Loops');
      rTc.set(tcMPa.toFixed(1) + ' MPa');
      rTau.set(tAppMPa.toFixed(1) + ' MPa');
      rLoops.set(String(mode === 'fr' ? loopCount : orowanPassCount));
      const gammaPct = (sweptAreaTotal * B / Math.max(0.2e-6, L_m)) * 100 * 120;
      rGamma.set(gammaPct.toFixed(2) + '%');

      if (mode === 'fr') {
        if (tauRatio < 1.0) {
          setStatusBadge(statusBadge, 'Subcritical · Stable Arc (R > L/2)', 'safe');
        } else {
          setStatusBadge(statusBadge, 'Supercritical · Multiplying (τ > τ_c)', 'danger');
        }
      } else {
        if (tauRatio < 1.0) {
          setStatusBadge(statusBadge, 'Pinned at Precipitates (τ < τ_{Or})', 'warn');
        } else {
          setStatusBadge(statusBadge, 'Orowan Bypass · Depositing Shear Loops', 'danger');
        }
      }
    }

    function draw() {
      const fit = fitCanvas(ui.canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = getPal(api);

      fillStageBg(ctx, w, h, pal);
      drawGrid(ctx, w, h, pal, 36);

      const cx = w * 0.5;
      const cy = mode === 'fr' ? h * 0.54 : h * 0.50;
      const scale = Math.min(w * 0.28, h * 0.34);

      function mx(x) { return cx + x * scale; }
      function my(y) { return cy - y * scale; }

      if (mode === 'fr') {
        // Reference critical semicircle (R = L/2 = 0.5)
        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = withAlpha(pal.axis, 0.55);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, cy, 0.5 * scale, Math.PI, 0, false);
        ctx.stroke();

        // Pin spacing chord
        ctx.strokeStyle = withAlpha(pal.textMuted, 0.35);
        ctx.beginPath();
        ctx.moveTo(mx(PIN_A.x), my(PIN_A.y));
        ctx.lineTo(mx(PIN_B.x), my(PIN_B.y));
        ctx.stroke();
        ctx.setLineDash([]);

        // Expanding emitted loops
        emittedLoops.forEach(function (lp) {
          const pts = lp.pts;
          if (pts.length < 3) return;
          ctx.strokeStyle = withAlpha(pal.teal, 0.78);
          ctx.fillStyle = withAlpha(pal.teal, 0.05);
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i < pts.length; i++) {
            if (i === 0) ctx.moveTo(mx(pts[i].x), my(pts[i].y));
            else ctx.lineTo(mx(pts[i].x), my(pts[i].y));
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });

        // Active bowing Frank-Read segment
        if (activeLine.length >= 2) {
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          for (let i = 0; i < activeLine.length; i++) {
            if (i === 0) ctx.moveTo(mx(activeLine[i].x), my(activeLine[i].y));
            else ctx.lineTo(mx(activeLine[i].x), my(activeLine[i].y));
          }
          ctx.stroke();
        }

        // Pinch-off annihilation flashes
        pinchFlashes.forEach(function (fl) {
          ctx.strokeStyle = withAlpha(pal.amber, fl.life);
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(mx(fl.x), my(fl.y), (1.2 - fl.life) * 26 + 6, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Pinning obstacles A & B
        [PIN_A, PIN_B].forEach(function (pin) {
          const px = mx(pin.x);
          const py = my(pin.y);
          ctx.fillStyle = pal.bg;
          ctx.strokeStyle = pal.text;
          ctx.lineWidth = 2.2;
          ctx.fillRect(px - 6, py - 6, 12, 12);
          ctx.strokeRect(px - 6, py - 6, 12, 12);
        });
        ctx.restore();

        // Annotations
        drawMathRun(ctx, 'L = ' + pinSpacingUm.toFixed(2) + ' μm', cx, cy + 20, {
          px: 15, mono: true, align: 'center', color: pal.textMuted, bg: pal.bg, padX: 5, padY: 1
        });
        drawMathRun(ctx, 'Critical R = L/2', cx, cy - 0.5 * scale - 16, {
          px: 15, align: 'center', color: pal.textMuted, bg: pal.bg, padX: 4, padY: 1
        });
        drawArrow(ctx, 28, h - 32, 28, h - 76, pal.amber, 2.2, 8);
        drawMathRun(ctx, 'τb', 42, h - 54, {
          px: 15, mono: true, align: 'left', color: pal.amber, bg: pal.bg, padX: 3, padY: 1
        });
      } else {
        // Orowan Bypass Visualization
        ctx.save();
        // Impenetrable precipitates + deposited Orowan shear loops
        OBS_X.forEach(function (ox, idx) {
          const px = mx(ox);
          const py = my(0);
          const pr = OBS_R * scale;

          // Deposited Orowan rings
          for (let r = 1; r <= orowanRings[idx]; r++) {
            ctx.strokeStyle = withAlpha(pal.teal, 0.85 - r * 0.14);
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(px, py, pr + r * 6, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Precipitate particle
          ctx.fillStyle = withAlpha(pal.amber, 0.25);
          ctx.strokeStyle = pal.amber;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });

        // Gliding dislocation polyline
        if (orowanLine.length >= 2) {
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          for (let i = 0; i < orowanLine.length; i++) {
            if (i === 0) ctx.moveTo(mx(orowanLine[i].x), my(orowanLine[i].y));
            else ctx.lineTo(mx(orowanLine[i].x), my(orowanLine[i].y));
          }
          ctx.stroke();
        }

        pinchFlashes.forEach(function (fl) {
          ctx.strokeStyle = withAlpha(pal.teal, fl.life);
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(mx(fl.x), my(fl.y), (1.2 - fl.life) * 24 + 5, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.restore();

        const compactOro = scale < 128;
        drawMathRun(ctx, compactOro ? 'Particle' : 'Precipitate', mx(OBS_X[0]), my(-OBS_R) + 24, {
          px: 15, align: 'center', color: pal.amber, bg: pal.bg, padX: 4, padY: 1
        });
        drawMathRun(ctx, (compactOro ? 'Loops: ' : 'Orowan Loops: ') + orowanRings[0], mx(OBS_X[1]), my(-OBS_R) + 24, {
          px: 15, align: 'center', color: pal.teal, bg: pal.bg, padX: 4, padY: 1
        });
        drawArrow(ctx, 28, h - 32, 28, h - 76, pal.amber, 2.2, 8);
        drawMathRun(ctx, 'Glide', 40, h - 54, {
          px: 15, align: 'left', color: pal.amber, bg: pal.bg, padX: 3, padY: 1
        });
      }
    }

    bag.loop(api, function (dt) {
      if (!active || !running) return;
      if (mode === 'fr') stepFrankRead(dt);
      else stepOrowan(dt);
      updateReadouts();
      draw();
    });

    resetSim();
    updateReadouts();
    bag.observe(ui.stage, draw);
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onActivate: function () { active = true; draw(); },
      onDeactivate: function () { active = false; },
      destroy: function () { bag.clear(); }
    };
  });

  /* ========================================================================
   * LAB 8: junction-lab (Slide 9: FCC Junction Zipping + Edge Dipole Pass)
   * ======================================================================== */

  SLIDE_DECK.registerLab('junction-lab', function (mountEl, api, opts) {
    const cfg = opts || (api && api.opts) || {};
    const bag = createBag();
    const ui = makeShell(mountEl);

    const MU = 48e9;
    const B = 0.256e-9;
    const NU = 0.34;

    const REACTIONS = {
      lomer: {
        name: 'Lomer-Cottrell',
        eq: '½[011̄] + ½[101] → ½[110]',
        frank: 0.50,
        cosPsiC: 0.44,
        alpha: 1.00,
        kind: 'Sessile Lock (001)'
      },
      glissile: {
        name: 'Glissile',
        eq: '½[101̄] + ½[01̄1] → ½[11̄0]',
        frank: 0.50,
        cosPsiC: 0.50,
        alpha: 0.72,
        kind: 'Mobile on Cross Plane'
      },
      hirth: {
        name: 'Hirth',
        eq: '½[101̄] + ½[1̄01̄] → [001̄]',
        frank: 1.00,
        cosPsiC: 0.78,
        alpha: 0.36,
        kind: 'Weak Sessile Lock'
      },
      collinear: {
        name: 'Collinear',
        eq: '½[11̄0] + ½[1̄10] → 0',
        frank: 0.00,
        cosPsiC: 0.12,
        alpha: 1.35,
        kind: 'Annihilation · Strongest'
      }
    };

    let mode = (cfg.initialMode === 'dipole' || cfg.initialMode === 'junction') ? cfg.initialMode : 'junction';
    let reactKey = (cfg.initialReaction && REACTIONS[cfg.initialReaction]) ? cfg.initialReaction : 'lomer';
    let phiDeg = 42;
    let tauUnzip = 0.35;

    // Edge dipole pass state
    let dipHnm = 30;       // nm
    let dipTauMPa = 20;    // MPa
    let dipRunning = true;
    let active = true;
    let dipU = -4.2;       // dimensionless relative x1 - x2 in units of h
    let dipOutcome = 'Approaching';

    const modePills = createPillGroup([
      { id: 'junction', label: 'FCC Junction Zipping' },
      { id: 'dipole', label: 'Edge Dipole Pass' }
    ], mode, function (id) {
      mode = id;
      syncModeUI();
      if (mode === 'dipole') resetDipole();
      updateReadouts();
      draw();
    }, api, bag);

    const reactPills = createPillGroup([
      { id: 'lomer', label: 'Lomer-Cottrell' },
      { id: 'glissile', label: 'Glissile' },
      { id: 'hirth', label: 'Hirth' },
      { id: 'collinear', label: 'Collinear' }
    ], reactKey, function (id) {
      reactKey = id;
      updateReadouts();
      draw();
    }, api, bag);

    const dipActions = el('div', 'lab-pill-group');
    const dipPlayBtn = el('button', 'lab-pill is-active', 'Pause');
    dipPlayBtn.type = 'button';
    const dipResetBtn = el('button', 'lab-pill', 'Reset');
    dipResetBtn.type = 'button';
    dipActions.appendChild(dipPlayBtn);
    dipActions.appendChild(dipResetBtn);

    if (cfg.lockMode) {
      modePills.el.style.display = 'none';
    }
    ui.toolbar.appendChild(modePills.el);
    ui.toolbar.appendChild(reactPills.el);
    ui.toolbar.appendChild(dipActions);

    const r1 = createReadoutChip('Frank b_3²/(b_1²+b_2²)', '0.50');
    const r2 = createReadoutChip('Junction L_j / L', '0.42');
    const r3 = createReadoutChip('Strength α_j', '1.00');
    const r4 = createReadoutChip('Status', 'Zipped Lock');
    ui.readouts.appendChild(r1.chip);
    ui.readouts.appendChild(r2.chip);
    ui.readouts.appendChild(r3.chip);
    ui.readouts.appendChild(r4.chip);

    const slPhi = createSliderControl('Intersection Angle φ', {
      min: 15, max: 75, step: 1, value: 42,
      format: function (v) { return Math.round(v) + '°'; }
    }, function (v) { phiDeg = v; updateReadouts(); draw(); }, api);

    const slTauJ = createSliderControl('Stress τ / τ_{unzip}', {
      min: 0.0, max: 1.40, step: 0.05, value: 0.35,
      format: function (v) { return v.toFixed(2); }
    }, function (v) { tauUnzip = v; updateReadouts(); draw(); }, api);

    const slH = createSliderControl('Dipole Height h', {
      min: 10, max: 120, step: 2, value: 30,
      format: function (v) { return Math.round(v) + ' nm'; }
    }, function (v) { dipHnm = v; resetDipole(); updateReadouts(); draw(); }, api);

    const slDipTau = createSliderControl('Applied Shear τ', {
      min: 5, max: 160, step: 1, value: 20,
      format: function (v) { return Math.round(v) + ' MPa'; }
    }, function (v) { dipTauMPa = v; updateReadouts(); draw(); }, api);

    bag.on(slPhi.input, 'input', slPhi.handler);
    bag.on(slTauJ.input, 'input', slTauJ.handler);
    bag.on(slH.input, 'input', slH.handler);
    bag.on(slDipTau.input, 'input', slDipTau.handler);

    ui.controls.appendChild(slPhi.wrap);
    ui.controls.appendChild(slTauJ.wrap);
    ui.controls.appendChild(slH.wrap);
    ui.controls.appendChild(slDipTau.wrap);

    bag.on(dipPlayBtn, 'click', function () {
      pauseAuto(api);
      dipRunning = !dipRunning;
      dipPlayBtn.textContent = dipRunning ? 'Pause' : 'Play';
      dipPlayBtn.classList.toggle('is-active', dipRunning);
    });
    bag.on(dipResetBtn, 'click', function () {
      pauseAuto(api);
      resetDipole();
      updateReadouts();
      draw();
    });

    function syncModeUI() {
      const isJ = mode === 'junction';
      reactPills.el.style.display = isJ ? '' : 'none';
      dipActions.style.display = isJ ? 'none' : '';
      slPhi.wrap.style.display = isJ ? '' : 'none';
      slTauJ.wrap.style.display = isJ ? '' : 'none';
      slH.wrap.style.display = isJ ? 'none' : '';
      slDipTau.wrap.style.display = isJ ? 'none' : '';

      const k1 = r1.chip.querySelector('.lab-readout-key');
      const k2 = r2.chip.querySelector('.lab-readout-key');
      const k3 = r3.chip.querySelector('.lab-readout-key');
      const k4 = r4.chip.querySelector('.lab-readout-key');
      if (isJ) {
        k1.innerHTML = formatMathHtml('Frank b_3²/(b_1²+b_2²)');
        k2.innerHTML = formatMathHtml('Junction L_j / L');
        k3.innerHTML = formatMathHtml('Strength α_j');
        k4.innerHTML = formatMathHtml('Mechanism');
      } else {
        k1.innerHTML = formatMathHtml('Passing τ_{pass}');
        k2.innerHTML = formatMathHtml('Applied τ');
        k3.innerHTML = formatMathHtml('Ratio τ / τ_{pass}');
        k4.innerHTML = formatMathHtml('Outcome');
      }
    }

    function computeJunction() {
      const rx = REACTIONS[reactKey];
      const phi = phiDeg * Math.PI / 180;
      const lj0 = clamp((Math.cos(phi) - rx.cosPsiC) / Math.max(0.25, Math.sin(phi)), 0, 0.78);
      const stressFactor = tauUnzip >= 1.0 ? 0 : Math.sqrt(Math.max(0, 1 - tauUnzip * tauUnzip));
      const lj = lj0 * stressFactor;
      return { rx: rx, lj0: lj0, lj: lj, unzipped: lj < 0.015 };
    }

    function computeTauPassMPa() {
      const hM = dipHnm * 1e-9;
      return (MU * B / (8 * Math.PI * (1 - NU) * hM)) * 1e-6;
    }

    function dipStressRatio(u) {
      // Exact opposite-sign edge interaction stress normalized by tau_pass:
      // sigma_xy^(2->1) / tau_pass = -4 * u * (u^2 - 1) / (u^2 + 1)^2
      const d = u * u + 1;
      return (-4 * u * (u * u - 1)) / (d * d);
    }

    function resetDipole() {
      dipU = -4.2;
      dipOutcome = 'Approaching';
    }

    function updateReadouts() {
      if (mode === 'junction') {
        const j = computeJunction();
        r1.set(j.rx.frank.toFixed(2));
        r2.set(j.lj.toFixed(2));
        r3.set(j.rx.alpha.toFixed(2));
        r4.set(j.unzipped ? 'Unzipped · Glide Free' : j.rx.kind);
      } else {
        const tp = computeTauPassMPa();
        const rat = dipTauMPa / tp;
        r1.set(tp.toFixed(1) + ' MPa');
        r2.set(Math.round(dipTauMPa) + ' MPa');
        r3.set(rat.toFixed(2));
        r4.set(dipOutcome);
      }
    }

    function drawJunction(ctx, w, h, pal) {
      const j = computeJunction();
      const rx = j.rx;
      const compactHdr = w < 440;
      const cx = w * 0.48;
      const cy = compactHdr ? h * 0.57 : h * 0.52;
      const scale = Math.min(w * (compactHdr ? 0.32 : 0.34), h * (compactHdr ? 0.38 : 0.42));
      const yaw = 0.44;
      const pitch = 0.46;

      function P(x, y, z) {
        return project3D(x, y, z, yaw, pitch, cx, cy, scale);
      }

      // Draw two intersecting {111} planes along x-axis (y=0,z=0 intersection)
      const plane1 = [[-1.15, -0.82, 0], [1.15, -0.82, 0], [1.15, 0.82, 0], [-1.15, 0.82, 0]];
      const plane2 = [[-1.15, 0, -0.82], [1.15, 0, -0.82], [1.15, 0, 0.82], [-1.15, 0, 0.82]];

      [
        { poly: plane1, col: pal.teal, lbl: '(111)' },
        { poly: plane2, col: pal.blue, lbl: '(11̄1̄)' }
      ].forEach(function (pl) {
        const pts = pl.poly.map(function (v) { return P(v[0], v[1], v[2]); });
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        ctx.fillStyle = withAlpha(pl.col, 0.08);
        ctx.fill();
        ctx.strokeStyle = withAlpha(pl.col, 0.36);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      });

      // Intersection line [1-10]
      const iL = P(-1.2, 0, 0);
      const iR = P(1.2, 0, 0);
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = withAlpha(pal.textMuted, 0.6);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(iL.x, iL.y);
      ctx.lineTo(iR.x, iR.y);
      ctx.stroke();
      ctx.restore();

      // Pin endpoints of the two intersecting dislocations on their respective slip planes
      const phi = phiDeg * Math.PI / 180;
      const armR = 0.86;
      const dxArm = armR * Math.cos(phi);
      const dPerp = armR * Math.sin(phi);

      const p1A = [-dxArm, -dPerp, 0];
      const p1B = [ dxArm,  dPerp, 0];
      const p2A = [-dxArm, 0,  dPerp];
      const p2B = [ dxArm, 0, -dPerp];

      const halfLj = j.lj * 0.65;
      const bowAmt = clamp(tauUnzip, 0, 1.35) * 0.24;

      function drawBowed3D(a3, b3, bowVec, col, lw) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        for (let k = 0; k <= 24; k++) {
          const s = k / 24;
          const arch = Math.sin(Math.PI * s) * bowAmt;
          const pr = P(
            lerp(a3[0], b3[0], s) + bowVec[0] * arch,
            lerp(a3[1], b3[1], s) + bowVec[1] * arch,
            lerp(a3[2], b3[2], s) + bowVec[2] * arch
          );
          if (k === 0) ctx.moveTo(pr.x, pr.y);
          else ctx.lineTo(pr.x, pr.y);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (!j.unzipped) {
        const nL = [-halfLj, 0, 0];
        const nR = [ halfLj, 0, 0];

        // 4 outer arms meeting at triple nodes nL and nR
        drawBowed3D(p1A, nL, [0, 0.85, 0], pal.teal, 2.8);
        drawBowed3D(nR, p1B, [0, -0.85, 0], pal.teal, 2.8);
        drawBowed3D(p2A, nL, [0, 0, -0.65], pal.blue, 2.8);
        drawBowed3D(nR, p2B, [0, 0, 0.65], pal.blue, 2.8);

        // Zipped central junction segment (or dashed annihilation gap for collinear)
        const pnL = P(nL[0], nL[1], nL[2]);
        const pnR = P(nR[0], nR[1], nR[2]);
        ctx.save();
        if (reactKey === 'collinear') {
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = pal.amber;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(pnL.x, pnL.y);
          ctx.lineTo(pnR.x, pnR.y);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(pnL.x, pnL.y);
          ctx.lineTo(pnR.x, pnR.y);
          ctx.stroke();
        }
        // Triple nodes
        [pnL, pnR].forEach(function (pn) {
          ctx.fillStyle = pal.bg;
          ctx.strokeStyle = pal.cardinal;
          ctx.lineWidth = 2.0;
          ctx.fillRect(pn.x - 4.5, pn.y - 4.5, 9, 9);
          ctx.strokeRect(pn.x - 4.5, pn.y - 4.5, 9, 9);
        });
        ctx.restore();

        const pMid = P(0, 0, 0);
        drawMathRun(ctx, reactKey === 'collinear' ? 'Annihilated (b_3 = 0)' : 'Junction b_3', pMid.x, pMid.y - 22, {
          px: 15, align: 'center', color: reactKey === 'collinear' ? pal.amber : pal.cardinal, bg: pal.bg, padX: 5, padY: 1
        });
      } else {
        // Unzipped: two separate bowed lines crossing without locking
        const sep = 0.22 * clamp(tauUnzip - 0.8, 0.15, 0.7);
        drawBowed3D(p1A, p1B, [0, 1.0, 0], pal.teal, 2.8);
        drawBowed3D([p2A[0], p2A[1], p2A[2] + sep], [p2B[0], p2B[1], p2B[2] + sep], [0, 0, 0.6], pal.blue, 2.8);
        const pMid = P(0, 0, 0);
        drawMathRun(ctx, 'Unzipped · Glide Continues', pMid.x, pMid.y - 22, {
          px: 15, align: 'center', color: pal.teal, bg: pal.bg, padX: 5, padY: 1
        });
      }

      // Outer pins
      [p1A, p1B, p2A, p2B].forEach(function (pt) {
        const pr = P(pt[0], pt[1], pt[2]);
        ctx.fillStyle = pal.text;
        ctx.fillRect(pr.x - 3.5, pr.y - 3.5, 7, 7);
      });

      // Top title showing exact Burgers reaction (fitted strictly inside [8, w - 8])
      if (compactHdr) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        setFont(ctx, 15, false, 600);
        ctx.fillStyle = pal.text;
        drawFittedText(ctx, rx.name, w * 0.5, 14, w - 16);
        setFont(ctx, 15, true, 400);
        ctx.fillStyle = pal.textMuted;
        drawFittedText(ctx, rx.eq, w * 0.5, 34, w - 16);
        ctx.restore();
      } else {
        const fullHdr = rx.name + ':  ' + rx.eq;
        ctx.save();
        setFont(ctx, 15, true, 400);
        const tw = ctx.measureText(fullHdr).width;
        ctx.restore();
        if (tw + 12 <= w - 16) {
          drawMathRun(ctx, fullHdr, w * 0.5, 18, {
            px: 15, mono: true, align: 'center', color: pal.text, bg: pal.bg, padX: 6, padY: 2
          });
        } else {
          ctx.save();
          setFont(ctx, 15, true, 400);
          ctx.fillStyle = pal.text;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          drawFittedText(ctx, fullHdr, w * 0.5, 18, w - 16);
          ctx.restore();
        }
      }

      // Arm labels placed on opposite outer arms (zero overlap at all angles phi)
      const lb1 = P(p1A[0], p1A[1], p1A[2]);
      const lb2 = P(p2B[0], p2B[1], p2B[2]);
      drawMathRun(ctx, 'b_1', clamp(lb1.x - 16, 36, w - 12), clamp(lb1.y, 44, h - 18), { px: 15, mono: true, align: 'right', color: pal.teal, bg: pal.bg, padX: 3, padY: 1 });
      drawMathRun(ctx, 'b_2', clamp(lb2.x + 16, 12, w - 36), clamp(lb2.y, 44, h - 18), { px: 15, mono: true, align: 'left', color: pal.blue, bg: pal.bg, padX: 3, padY: 1 });
    }

    function drawDipole(ctx, w, h, pal) {
      const tp = computeTauPassMPa();
      const tauNorm = dipTauMPa / tp;

      // Top Panel (52%): Two parallel slip planes with gliding ⊥ and ⊤
      const topH = Math.floor(h * 0.50);
      const padL = 56;
      const padR = 24;
      const plotW = Math.max(140, w - padL - padR);
      const midX = padL + plotW * 0.5;
      const sepPx = clamp(24 + (dipHnm / 120) * 58, 28, topH * 0.44);
      const yPlane1 = Math.floor(topH * 0.5 - sepPx * 0.5) + 8;
      const yPlane2 = Math.floor(topH * 0.5 + sepPx * 0.5) + 8;

      const uLim = 4.6;
      function mapX(uHalf) { return midX + (uHalf / (uLim * 0.5)) * (plotW * 0.45); }

      ctx.save();
      // Slip planes
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(padL, yPlane1);
      ctx.lineTo(padL + plotW, yPlane1);
      ctx.moveTo(padL, yPlane2);
      ctx.lineTo(padL + plotW, yPlane2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Positions of dislocation 1 (+u/2 on upper plane) and dislocation 2 (-u/2 on lower plane)
      const x1 = mapX(dipU * 0.5);
      const x2 = mapX(-dipU * 0.5);

      // Highlight 45° dipole capture link when locked
      if (dipOutcome.indexOf('Captured') !== -1) {
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(x1, yPlane1);
        ctx.lineTo(x2, yPlane2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Applied shear arrows
      drawArrow(ctx, x1, yPlane1 - 20, x1 + 26, yPlane1 - 20, pal.teal, 2.0, 7);
      drawArrow(ctx, x2, yPlane2 + 20, x2 - 26, yPlane2 + 20, pal.blue, 2.0, 7);

      // Dislocation symbols
      drawDislocationSymbol(ctx, x1, yPlane1, 1, pal.cardinal, 10);
      drawDislocationSymbol(ctx, x2, yPlane2, -1, pal.blue, 10);

      // Height bracket h on right side
      const hbx = padL + plotW - 10;
      ctx.strokeStyle = pal.textMuted;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(hbx - 4, yPlane1);
      ctx.lineTo(hbx + 4, yPlane1);
      ctx.moveTo(hbx - 4, yPlane2);
      ctx.lineTo(hbx + 4, yPlane2);
      ctx.moveTo(hbx, yPlane1);
      ctx.lineTo(hbx, yPlane2);
      ctx.stroke();
      ctx.restore();

      drawMathRun(ctx, 'h = ' + Math.round(dipHnm) + ' nm', hbx - 10, (yPlane1 + yPlane2) * 0.5, {
        px: 15, mono: true, align: 'right', color: pal.textMuted, bg: pal.bg, padX: 4, padY: 1
      });
      const dipTitle = w < 440
        ? 'Edge Dipole (τ_{pass} = ' + tp.toFixed(1) + ' MPa)'
        : 'Edge Dipole Glide Channel  (τ_{pass} = ' + tp.toFixed(1) + ' MPa)';
      drawMathRun(ctx, dipTitle, w * 0.5, 16, {
        px: 15, align: 'center', color: pal.text
      });

      // Bottom Panel (48%): Exact interaction stress sigma_xy(Δx/h) / tau_pass
      const gy0 = topH + 26;
      const gh = Math.max(76, h - gy0 - 38);
      const yLim = 1.6;

      function mapGX(u) { return padL + ((u + uLim) / (2 * uLim)) * plotW; }
      function mapGY(val) { return gy0 + gh * 0.5 - (clamp(val, -yLim, yLim) / yLim) * (gh * 0.48); }

      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(padL + 0.5, gy0 + 0.5, plotW - 1, gh - 1);

      // Zero stress line
      ctx.strokeStyle = withAlpha(pal.axis, 0.5);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(padL, mapGY(0));
      ctx.lineTo(padL + plotW, mapGY(0));
      ctx.stroke();

      // Applied threshold line at -tau / tau_pass
      const yThr = mapGY(-tauNorm);
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(padL, yThr);
      ctx.lineTo(padL + plotW, yThr);
      ctx.stroke();
      ctx.setLineDash([]);

      // Exact interaction curve
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const u = lerp(-uLim, uLim, i / 160);
        const s = dipStressRatio(u);
        const gx = mapGX(u);
        const gy = mapGY(s);
        if (i === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();

      // Live tracking dot at current u = Δx / h
      const curS = dipStressRatio(dipU);
      const cxDot = mapGX(clamp(dipU, -uLim, uLim));
      const cyDot = mapGY(curS);
      ctx.fillStyle = pal.teal;
      ctx.strokeStyle = pal.bg;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cxDot, cyDot, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const intTitle = w < 440
        ? 'Stress σ_{xy}(Δx/h) / τ_{pass}'
        : 'Interaction Stress σ_{xy}(Δx/h) / τ_{pass}';
      drawMathRun(ctx, intTitle, midX, gy0 - 13, {
        px: 15, align: 'center', color: pal.text
      });

      setFont(ctx, 15, true, 400);
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('+1', padL - 6, mapGY(1));
      ctx.fillText('0', padL - 6, mapGY(0));
      ctx.fillText('-1', padL - 6, mapGY(-1));

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('-4', mapGX(-4), gy0 + gh + 5);
      ctx.fillText('Δx / h', midX, gy0 + gh + 5);
      ctx.fillText('+4', mapGX(4), gy0 + gh + 5);

      drawMathRun(ctx, '-τ / τ_{pass}', padL + plotW - 6, clamp(yThr - 12, gy0 + 14, gy0 + gh - 12), {
        px: 15, mono: true, align: 'right', color: pal.amber, bg: pal.bg, padX: 4, padY: 1
      });
    }

    function draw() {
      const fit = fitCanvas(ui.canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const pal = getPal(api);
      fillStageBg(ctx, fit.w, fit.h, pal);
      drawGrid(ctx, fit.w, fit.h, pal, 36);
      if (mode === 'junction') drawJunction(ctx, fit.w, fit.h, pal);
      else drawDipole(ctx, fit.w, fit.h, pal);
    }

    bag.loop(api, function (dt) {
      if (!active || mode !== 'dipole' || !dipRunning) return;
      const tp = computeTauPassMPa();
      const tauNorm = dipTauMPa / tp;
      const substeps = 4;
      const dtS = dt / substeps;
      for (let k = 0; k < substeps; k++) {
        const netStress = tauNorm + dipStressRatio(dipU);
        dipU += netStress * 1.45 * dtS;
      }
      if (tauNorm < 1.0 && Math.abs(tauNorm + dipStressRatio(dipU)) < 0.03 && dipU < -0.35 && dipU > -1.35) {
        dipOutcome = 'Captured (45° Dipole)';
      } else if (dipU > 2.6) {
        dipOutcome = 'Passed Through';
        if (dipU > 4.4) resetDipole();
      } else {
        dipOutcome = tauNorm >= 1.0 ? 'Breaking Barrier' : 'Approaching';
      }
      updateReadouts();
      draw();
    });

    syncModeUI();
    updateReadouts();
    bag.observe(ui.stage, draw);
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onActivate: function () { active = true; draw(); },
      onDeactivate: function () { active = false; },
      destroy: function () { bag.clear(); }
    };
  });

  /* ========================================================================
   * LAB 9: cross-slip-lab (Slide 10: FCC Screw Cross-Slip & Edge Climb)
   * ======================================================================== */

  SLIDE_DECK.registerLab('cross-slip-lab', function (mountEl, api, opts) {
    const cfg = opts || (api && api.opts) || {};
    const bag = createBag();
    const ui = makeShell(mountEl);

    const KB_EV = 8.617333e-5; // eV / K
    const OMEGA_CU = 1.18e-29; // m^3 atomic volume
    const EV_TO_J = 1.6021766e-19;
    const Q_SD = 1.87;         // eV self-diffusion activation energy in Cu
    const D0_CU = 2.0e-5;      // m^2/s

    let mode = (cfg.initialMode === 'climb' || cfg.initialMode === 'crossslip') ? cfg.initialMode : 'crossslip';
    let active = true;

    // Cross-slip controls
    let tauEscaig = 35;     // MPa (-100..100)
    let tauCSRatio = 1.20;  // tau_cs / tau_p (0..2)
    let csTempK = 380;      // K (200..700)
    let csPhase = 0;        // animation phase [0, 1)

    // Climb controls
    let climbTempK = 680;   // K (300..900)
    let climbSigN = -80;    // MPa (-150..150)
    let vacSuper = 2.2;     // c_v / c_v^eq (0.2..5.0)
    let climbJogRow = 0;    // discrete vertical shift (-2..+2 lattice planes)
    let climbAccum = 0;
    let climbPulse = 0;
    let climbPulseDir = 1;

    // Seeded vacancy particles around the edge core
    const vacancies = [];
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + 0.3;
      const rad = 1.4 + ((i * 7) % 11) * 0.28;
      vacancies.push({
        x: Math.cos(ang) * rad,
        y: Math.sin(ang) * rad,
        seed: i * 1.73
      });
    }

    const modePills = createPillGroup([
      { id: 'crossslip', label: 'Screw Cross-Slip (FCC)' },
      { id: 'climb', label: 'Edge Climb (Vacancies)' }
    ], mode, function (id) {
      mode = id;
      syncModeUI();
      updateReadouts();
      draw();
    }, api, bag);

    const statusBadge = el('span', 'lab-badge-status is-safe', 'Double Cross-Slip Active');
    if (cfg.lockMode) {
      modePills.el.style.display = 'none';
    }
    ui.toolbar.appendChild(modePills.el);
    ui.toolbar.appendChild(statusBadge);

    const r1 = createReadoutChip('Ribbon d / b', '4.5 b');
    const r2 = createReadoutChip('Barrier ΔH_{cs}', '0.38 eV');
    const r3 = createReadoutChip('Rate Γ_{cs}', '10⁵ s⁻¹');
    const r4 = createReadoutChip('Regime', 'Active');
    ui.readouts.appendChild(r1.chip);
    ui.readouts.appendChild(r2.chip);
    ui.readouts.appendChild(r3.chip);
    ui.readouts.appendChild(r4.chip);

    // Cross-slip sliders
    const slEsc = createSliderControl('Escaig Stress τ_E', {
      min: -100, max: 100, step: 5, value: 35,
      format: function (v) { return (v >= 0 ? '+' : '') + Math.round(v) + ' MPa'; }
    }, function (v) { tauEscaig = v; updateReadouts(); }, api);

    const slCSRat = createSliderControl('Cross-Slip τ_{cs}/τ_p', {
      min: 0.0, max: 2.0, step: 0.05, value: 1.20,
      format: function (v) { return v.toFixed(2); }
    }, function (v) { tauCSRatio = v; updateReadouts(); }, api);

    const slCSTemp = createSliderControl('Temperature T', {
      min: 200, max: 700, step: 10, value: 380,
      format: function (v) { return Math.round(v) + ' K'; }
    }, function (v) { csTempK = v; updateReadouts(); }, api);

    // Climb sliders
    const slClTemp = createSliderControl('Temperature T', {
      min: 300, max: 900, step: 10, value: 680,
      format: function (v) { return Math.round(v) + ' K'; }
    }, function (v) { climbTempK = v; updateReadouts(); }, api);

    const slClSig = createSliderControl('Climb Stress σ_n', {
      min: -150, max: 150, step: 5, value: -80,
      format: function (v) { return (v >= 0 ? '+' : '') + Math.round(v) + ' MPa'; }
    }, function (v) { climbSigN = v; updateReadouts(); }, api);

    const slVac = createSliderControl('Vacancy c_v / c_v^{eq}', {
      min: 0.2, max: 5.0, step: 0.1, value: 2.2,
      format: function (v) { return v.toFixed(1) + '×'; }
    }, function (v) { vacSuper = v; updateReadouts(); }, api);

    [slEsc, slCSRat, slCSTemp, slClTemp, slClSig, slVac].forEach(function (sl) {
      bag.on(sl.input, 'input', sl.handler);
      ui.controls.appendChild(sl.wrap);
    });

    function syncModeUI() {
      const isCS = mode === 'crossslip';
      slEsc.wrap.style.display = isCS ? '' : 'none';
      slCSRat.wrap.style.display = isCS ? '' : 'none';
      slCSTemp.wrap.style.display = isCS ? '' : 'none';
      slClTemp.wrap.style.display = isCS ? 'none' : '';
      slClSig.wrap.style.display = isCS ? 'none' : '';
      slVac.wrap.style.display = isCS ? 'none' : '';

      const k1 = r1.chip.querySelector('.lab-readout-key');
      const k2 = r2.chip.querySelector('.lab-readout-key');
      const k3 = r3.chip.querySelector('.lab-readout-key');
      const k4 = r4.chip.querySelector('.lab-readout-key');
      if (isCS) {
        k1.innerHTML = formatMathHtml('Partial Width d / b');
        k2.innerHTML = formatMathHtml('Barrier ΔH_{cs}');
        k3.innerHTML = formatMathHtml('Rate Γ_{cs}');
        k4.innerHTML = formatMathHtml('Cross-Slip');
      } else {
        k1.innerHTML = formatMathHtml('Driving Δμ');
        k2.innerHTML = formatMathHtml('Diffusivity D_v');
        k3.innerHTML = formatMathHtml('Osmotic / Mech');
        k4.innerHTML = formatMathHtml('Climb Direction');
      }
    }

    function computeCrossSlip() {
      const d0 = 5.4; // equilibrium screw partial separation in Cu (in b)
      const dRatio = clamp(1 / (1 + tauEscaig / 180), 0.30, 2.25);
      const dB = d0 * dRatio;
      const dH = 0.72 * Math.pow(dRatio, 1.2) / (1 + 0.55 * tauCSRatio);
      const rate = 1e11 * Math.exp(-dH / (KB_EV * csTempK));
      const logRate = Math.log10(Math.max(1e-12, rate));
      return { dB: dB, dRatio: dRatio, dH: dH, rate: rate, logRate: logRate };
    }

    function computeClimb() {
      // Mechanical work f_c * Omega / b = -sigma_n * Omega (compression -> positive climb upward)
      const muOsmEv = KB_EV * climbTempK * Math.log(Math.max(0.05, vacSuper));
      const muMechEv = (-climbSigN * 1e6 * OMEGA_CU) / EV_TO_J;
      const dMuEv = muOsmEv + muMechEv;
      const Dv = D0_CU * Math.exp(-Q_SD / (KB_EV * climbTempK));
      return {
        muOsmMeV: muOsmEv * 1e3,
        muMechMeV: muMechEv * 1e3,
        dMuMeV: dMuEv * 1e3,
        Dv: Dv,
        logDv: Math.log10(Math.max(1e-35, Dv))
      };
    }

    function updateReadouts() {
      if (mode === 'crossslip') {
        const cs = computeCrossSlip();
        r1.set(cs.dB.toFixed(1) + ' b');
        r2.set(cs.dH.toFixed(2) + ' eV');
        r3.set(fmtSci(cs.rate) + ' s⁻¹');
        if (cs.logRate > 2.5) {
          r4.set('Double Cross-Slip');
          setStatusBadge(statusBadge, 'Rapid Constriction · Double Cross-Slip', 'safe');
        } else if (cs.logRate > 0.0) {
          r4.set('Slow Thermal');
          setStatusBadge(statusBadge, 'Thermally Activated Cross-Slip', 'warn');
        } else {
          r4.set('Blocked');
          setStatusBadge(statusBadge, 'Wide Ribbon · Blocked at Barrier', 'danger');
        }
      } else {
        const cl = computeClimb();
        r1.set((cl.dMuMeV >= 0 ? '+' : '') + cl.dMuMeV.toFixed(1) + ' meV');
        r2.set(fmtSci(cl.Dv) + ' m²/s');
        r3.set(cl.muOsmMeV.toFixed(0) + ' / ' + cl.muMechMeV.toFixed(0) + ' meV');
        if (cl.logDv < -21) {
          r4.set('Thermally Frozen');
          setStatusBadge(statusBadge, 'Low T · Vacancy Diffusion Frozen', 'info');
        } else if (Math.abs(cl.dMuMeV) < 2.0) {
          r4.set('Equilibrium');
          setStatusBadge(statusBadge, 'Chemical Equilibrium (Δμ ≈ 0)', 'warn');
        } else if (cl.dMuMeV > 0) {
          r4.set('Positive ↑ (Absorb)');
          setStatusBadge(statusBadge, 'Positive Climb ↑ · Absorbing Vacancies', 'safe');
        } else {
          r4.set('Negative ↓ (Emit)');
          setStatusBadge(statusBadge, 'Negative Climb ↓ · Emitting Vacancies', 'danger');
        }
      }
    }

    function drawCrossSlip(ctx, w, h, pal) {
      const cs = computeCrossSlip();
      const cx = w < 460 ? w * 0.49 : w * 0.44;
      const cy = h * 0.56;
      const scale = Math.min(w * 0.27, h * 0.34);
      const yaw = 0.52;
      const pitch = 0.42;

      function P(x, y, z) {
        return project3D(x, y, z, yaw, pitch, cx, cy, scale);
      }

      // Stepped 3-plane geometry:
      // Primary (111): y = -0.45, x in [-1.3, 0.25], z in [-0.75, 0.75]
      // Cross-slip (11-1): rising from x = -0.15, y = -0.45 to x = 0.20, y = +0.42
      // Parallel (111)': y = +0.42, x in [0.20, 1.35], z in [-0.75, 0.75]
      const pPrim = [[-1.35, -0.45, -0.75], [0.35, -0.45, -0.75], [0.35, -0.45, 0.75], [-1.35, -0.45, 0.75]];
      const pCS   = [[-0.18, -0.45, -0.75], [0.18,  0.42, -0.75], [0.18,  0.42, 0.75], [-0.18, -0.45, 0.75]];
      const pPar  = [[ 0.18,  0.42, -0.75], [1.35,  0.42, -0.75], [1.35,  0.42, 0.75], [ 0.18,  0.42, 0.75]];

      [
        { poly: pPrim, col: pal.teal, a: 0.08 },
        { poly: pCS,   col: pal.amber, a: 0.12 },
        { poly: pPar,  col: pal.teal, a: 0.08 }
      ].forEach(function (pl) {
        const pts = pl.poly.map(function (v) { return P(v[0], v[1], v[2]); });
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        ctx.fillStyle = withAlpha(pl.col, pl.a);
        ctx.fill();
        ctx.strokeStyle = withAlpha(pl.col, 0.45);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      });

      // Sessile barrier block sitting on primary plane at x = 0.08
      const obsPts = [
        P(0.02, -0.45, -0.32), P(0.24, -0.45, -0.32),
        P(0.24, -0.45,  0.32), P(0.02, -0.45,  0.32)
      ];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(obsPts[0].x, obsPts[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(obsPts[i].x, obsPts[i].y);
      ctx.closePath();
      ctx.fillStyle = withAlpha(pal.cardinal, 0.35);
      ctx.fill();
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();

      // Compute screw dislocation trajectory and local constriction along z in [-0.70, 0.70]
      const canCross = cs.logRate > 0.0;
      const baseHalfW = clamp(cs.dRatio * 0.11, 0.04, 0.22);

      // Phase decomposition:
      // [0, 0.30): glide on primary toward x = -0.18
      // [0.30, 0.48): constrict ribbon at intersection line
      // [0.48, 0.74): glide up cross-slip plane (11-1)
      // [0.74, 1.00): re-dissociate & glide on parallel (111)'
      let centerX, centerY, planeType, pinch;
      if (!canCross) {
        centerX = -0.36 + 0.04 * Math.sin(csPhase * Math.PI * 4);
        centerY = -0.45;
        planeType = 'primary';
        pinch = 0.18 * (0.5 + 0.5 * Math.sin(csPhase * Math.PI * 2));
      } else if (csPhase < 0.28) {
        const u = csPhase / 0.28;
        centerX = lerp(-1.12, -0.18, u);
        centerY = -0.45;
        planeType = 'primary';
        pinch = 0;
      } else if (csPhase < 0.46) {
        const u = (csPhase - 0.28) / 0.18;
        centerX = -0.18;
        centerY = -0.45;
        planeType = 'primary';
        pinch = Math.sin(Math.PI * u);
      } else if (csPhase < 0.74) {
        const u = (csPhase - 0.46) / 0.28;
        centerX = lerp(-0.18, 0.18, u);
        centerY = lerp(-0.45, 0.42, u);
        planeType = 'cs';
        pinch = 0.35 * (1 - Math.sin(Math.PI * u));
      } else {
        const u = (csPhase - 0.74) / 0.26;
        centerX = lerp(0.18, 1.15, u);
        centerY = 0.42;
        planeType = 'primary';
        pinch = 0.25 * Math.max(0, 1 - u * 3);
      }

      // Draw the two dissociated Shockley partials + stacking fault fill
      const segN = 28;
      const pLead = [];
      const pTrail = [];
      for (let i = 0; i <= segN; i++) {
        const z = lerp(-0.68, 0.68, i / segN);
        const bell = Math.exp(-z * z * 8.0);
        const hw = baseHalfW * Math.max(0.06, 1 - pinch * 0.94 * bell);
        if (planeType === 'primary') {
          pLead.push(P(centerX + hw, centerY, z));
          pTrail.push(P(centerX - hw, centerY, z));
        } else {
          // Ribbon lies in the inclined cross-slip plane tangent vector (0.36, 0.87, 0) normalized
          const tx = 0.38, ty = 0.92;
          pLead.push(P(centerX + hw * tx, centerY + hw * ty, z));
          pTrail.push(P(centerX - hw * tx, centerY - hw * ty, z));
        }
      }

      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= segN; i++) {
        if (i === 0) ctx.moveTo(pLead[i].x, pLead[i].y);
        else ctx.lineTo(pLead[i].x, pLead[i].y);
      }
      for (let i = segN; i >= 0; i--) {
        ctx.lineTo(pTrail[i].x, pTrail[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = withAlpha(pal.amber, 0.24);
      ctx.fill();

      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= segN; i++) {
        if (i === 0) ctx.moveTo(pLead[i].x, pLead[i].y);
        else ctx.lineTo(pLead[i].x, pLead[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= segN; i++) {
        if (i === 0) ctx.moveTo(pTrail[i].x, pTrail[i].y);
        else ctx.lineTo(pTrail[i].x, pTrail[i].y);
      }
      ctx.stroke();
      ctx.restore();

      // Plane & barrier annotations (non-overlapping)
      const lbP = P(-0.92, -0.45, 0.78);
      const lbCS = P(-0.02, 0.05, -0.82);
      const lbPar = P(0.85, 0.42, -0.78);
      const lbObs = P(0.14, -0.45, 0.48);

      drawMathRun(ctx, 'Primary (111)', clamp(lbP.x, 64, w - 64), Math.min(h - 18, lbP.y + 16), {
        px: 15, align: 'center', color: pal.teal, bg: pal.bg, padX: 4, padY: 1
      });
      drawMathRun(ctx, 'Cross (11̄1)', clamp(lbCS.x - 18, 102, w - 10), Math.max(18, lbCS.y - 26), {
        px: 15, align: 'right', color: pal.amber, bg: pal.bg, padX: 4, padY: 1
      });
      drawMathRun(ctx, 'Parallel (111)\'', clamp(lbPar.x, 64, w - 64), Math.max(20, lbPar.y - 14), {
        px: 15, align: 'center', color: pal.teal, bg: pal.bg, padX: 4, padY: 1
      });
      drawMathRun(ctx, 'Barrier', clamp(lbObs.x + 14, 10, w - 68), lbObs.y + 12, {
        px: 15, align: 'left', color: pal.cardinal, bg: pal.bg, padX: 4, padY: 1
      });

      // Right-hand corner inset: Activation barrier ΔH_cs
      if (w >= 460) {
        const bw = Math.min(168, w * 0.25);
        const bh = 96;
        const bx = w - bw - 16;
        const by = h - bh - 18;
        ctx.save();
        ctx.fillStyle = pal.bg;
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1.1;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

        const peakFrac = clamp(cs.dH / 1.4, 0.12, 0.92);
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const u = i / 60;
          const bump = peakFrac * Math.pow(Math.sin(Math.PI * u), 2);
          const gx = bx + 12 + u * (bw - 24);
          const gy = by + bh - 14 - bump * (bh - 38);
          if (i === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.stroke();
        ctx.restore();

        drawMathRun(ctx, 'ΔH_{cs} = ' + cs.dH.toFixed(2) + ' eV', bx + bw * 0.5, by + 16, {
          px: 15, mono: true, align: 'center', color: pal.cardinal
        });
      }
    }

    function drawClimb(ctx, w, h, pal) {
      const cl = computeClimb();
      const narrow = w < 540;
      const leftW = narrow ? w : Math.floor(w * 0.58);
      const cx = leftW * 0.5;
      const cy = (narrow ? h * 0.54 : h) * 0.52;
      const cell = Math.min(leftW / 10.5, (narrow ? h * 0.54 : h) / 8.5);

      // Atomic lattice with climbing extra half-plane terminating at row = climbJogRow
      const cols = [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5];
      const rows = [-3, -2, -1, 0, 1, 2, 3];

      ctx.save();
      // Slip plane level at current jog
      const jogY = cy - climbJogRow * cell;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = withAlpha(pal.axis, 0.55);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(20, jogY);
      ctx.lineTo(leftW - 20, jogY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Regular lattice atoms
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < cols.length; c++) {
          const yGrid = rows[r];
          const xGrid = cols[c];
          // Mild outward wedge deflection above the jog to seat the extra half-plane
          const spread = yGrid > climbJogRow ? (xGrid > 0 ? 0.24 : -0.24) * Math.exp(-Math.abs(xGrid) * 0.35) : 0;
          const ax = cx + (xGrid + spread) * cell;
          const ay = cy - yGrid * cell;
          ctx.fillStyle = withAlpha(pal.text, 0.55);
          ctx.beginPath();
          ctx.arc(ax, ay, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Extra half-plane atoms (from top row down to climbJogRow + 0.5)
      const ehRows = [];
      for (let y = 3; y >= climbJogRow + 1; y--) ehRows.push(y);
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 2.4;
      if (ehRows.length > 1) {
        ctx.beginPath();
        for (let k = 0; k < ehRows.length; k++) {
          const ay = cy - ehRows[k] * cell;
          if (k === 0) ctx.moveTo(cx, ay);
          else ctx.lineTo(cx, ay);
        }
        ctx.stroke();
      }
      ehRows.forEach(function (yr, idx) {
        const isTip = idx === ehRows.length - 1;
        const ay = cy - yr * cell;
        ctx.fillStyle = isTip ? pal.cardinal : pal.amber;
        ctx.beginPath();
        ctx.arc(cx, ay, isTip ? 5.6 : 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Climb event pulse ring at jog tip
      if (climbPulse > 0.02) {
        const tipY = cy - (climbJogRow + 0.5) * cell;
        ctx.strokeStyle = withAlpha(climbPulseDir > 0 ? pal.teal : pal.cardinal, climbPulse);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, tipY, (1.1 - climbPulse) * 26 + 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Animated vacancies (hollow teal/blue squares)
      vacancies.forEach(function (v) {
        const vx = cx + v.x * cell;
        const vy = cy - v.y * cell;
        ctx.fillStyle = pal.bg;
        ctx.strokeStyle = cl.dMuMeV >= 0 ? pal.teal : pal.cardinal;
        ctx.lineWidth = 1.8;
        ctx.fillRect(vx - 4, vy - 4, 8, 8);
        ctx.strokeRect(vx - 4, vy - 4, 8, 8);
      });

      // Climb direction arrow
      if (cl.logDv >= -21 && Math.abs(cl.dMuMeV) >= 2.0) {
        const dir = cl.dMuMeV > 0 ? -1 : 1; // canvas -y is upward
        drawArrow(ctx, 32, cy, 32, cy + dir * 44, cl.dMuMeV > 0 ? pal.teal : pal.cardinal, 2.6, 9);
      }
      ctx.restore();

      drawMathRun(ctx, w < 440 ? 'Edge Climb (□ = Vacancy)' : 'Vacancy-Assisted Edge Climb (□ = Vacancy)', cx, 18, {
        px: 15, align: 'center', color: pal.text
      });

      // Right Panel: Arrhenius D_v(T) plot + Δμ energy breakdown bar
      if (!narrow) {
        const rx0 = leftW + 46;
        const rw = Math.max(120, w - rx0 - 18);
        const topBoxY = 34;
        const topBoxH = Math.max(66, Math.floor((h - 108) * 0.50));

        // Arrhenius: log10(D_v) in [-32, -12] vs 1000/T in [1.0, 3.4]
        const invMin = 1.0, invMax = 3.4;
        const dMin = -32, dMax = -12;
        function ax(invT) { return rx0 + ((invT - invMin) / (invMax - invMin)) * rw; }
        function ay(logD) { return topBoxY + topBoxH - ((clamp(logD, dMin, dMax) - dMin) / (dMax - dMin)) * topBoxH; }

        ctx.save();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(rx0 + 0.5, topBoxY + 0.5, rw - 1, topBoxH - 1);

        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const T = lerp(300, 900, i / 80);
          const logD = Math.log10(D0_CU * Math.exp(-Q_SD / (KB_EV * T)));
          const gx = ax(1000 / T);
          const gy = ay(logD);
          if (i === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.stroke();

        // Live operating marker
        const curX = ax(1000 / climbTempK);
        const curY = ay(cl.logDv);
        ctx.fillStyle = pal.cardinal;
        ctx.strokeStyle = pal.bg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(curX, curY, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        drawMathRun(ctx, 'Arrhenius log_{10} D_v(T)', rx0 + rw * 0.5, topBoxY - 14, {
          px: 15, align: 'center', color: pal.text
        });
        setFont(ctx, 15, true, 400);
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText('-12', rx0 - 5, ay(-12));
        ctx.fillText('-22', rx0 - 5, ay(-22));
        ctx.fillText('-32', rx0 - 5, ay(-32));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('1000/T (K⁻¹)', rx0 + rw * 0.5, topBoxY + topBoxH + 4);

        // Bottom right: Chemical potential breakdown bars (Osmotic vs Mechanical vs Net)
        const barTop = topBoxY + topBoxH + 46;
        const bars = [
          { lbl: 'Osmotic', val: cl.muOsmMeV, col: pal.teal },
          { lbl: 'Mech f_c', val: cl.muMechMeV, col: pal.amber },
          { lbl: 'Net Δμ', val: cl.dMuMeV, col: pal.cardinal }
        ];
        const barMax = 120; // meV scale
        const lblColW = 78;
        const barAreaX = rx0 + lblColW;
        const barAreaW = Math.max(48, rw - lblColW);
        const zeroX = barAreaX + barAreaW * 0.5;
        const halfSpan = barAreaW * 0.46;

        drawMathRun(ctx, 'Driving Potential Δμ (meV)', rx0 + rw * 0.5, barTop - 12, {
          px: 15, align: 'center', color: pal.text
        });

        ctx.save();
        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(zeroX, barTop + 2);
        ctx.lineTo(zeroX, barTop + 70);
        ctx.stroke();

        bars.forEach(function (b, idx) {
          const by = barTop + 6 + idx * 22;
          const bw = clamp(b.val / barMax, -1, 1) * halfSpan;
          ctx.fillStyle = b.col;
          if (bw >= 0) ctx.fillRect(zeroX, by, Math.max(2, bw), 12);
          else ctx.fillRect(zeroX + bw, by, Math.max(2, -bw), 12);

          drawMathRun(ctx, b.lbl, rx0, by + 6, {
            px: 15, align: 'left', color: pal.textMuted
          });
        });
        ctx.restore();
      }
    }

    function draw() {
      const fit = fitCanvas(ui.canvas);
      if (!fit.ready) return;
      const ctx = fit.ctx;
      const pal = getPal(api);
      fillStageBg(ctx, fit.w, fit.h, pal);
      drawGrid(ctx, fit.w, fit.h, pal, 36);
      if (mode === 'crossslip') drawCrossSlip(ctx, fit.w, fit.h, pal);
      else drawClimb(ctx, fit.w, fit.h, pal);
    }

    bag.loop(api, function (dt) {
      if (!active) return;
      if (mode === 'crossslip') {
        const cs = computeCrossSlip();
        const speed = cs.logRate > 0 ? clamp(0.14 + 0.045 * cs.logRate, 0.14, 0.42) : 0.12;
        csPhase = (csPhase + dt * speed) % 1.0;
        draw();
      } else {
        const cl = computeClimb();
        // Map log10(D_v) from [-24, -14] to smooth visible vacancy hopping speed
        const diffMobility = clamp((cl.logDv + 23.5) / 9.0, 0, 1);
        const dirSign = cl.dMuMeV >= 0 ? 1 : -1; // +1 vacancies flow IN to jog; -1 flow OUT
        const driftMag = clamp(Math.abs(cl.dMuMeV) / 45, 0, 1.5) * diffMobility;

        for (let i = 0; i < vacancies.length; i++) {
          const v = vacancies[i];
          const dx = -v.x;
          const dy = (climbJogRow + 0.5) - v.y;
          const dist = Math.hypot(dx, dy) + 1e-4;
          // Brownian jitter + chemical-potential radial drift
          const jitter = 0.45 * diffMobility;
          v.x += (Math.sin(v.seed + performance.now() * 0.0023) * jitter + (dx / dist) * dirSign * driftMag * 1.2) * dt;
          v.y += (Math.cos(v.seed * 1.3 + performance.now() * 0.0019) * jitter + (dy / dist) * dirSign * driftMag * 1.2) * dt;

          // Respawn absorbed vacancies at outer boundary (or emitted ones at jog)
          if (dirSign > 0 && dist < 0.35) {
            const ang = (v.seed * 3.1 + performance.now() * 0.001) % (Math.PI * 2);
            v.x = Math.cos(ang) * 3.6;
            v.y = Math.sin(ang) * 3.2;
          } else if (Math.hypot(v.x, v.y) > 4.2) {
            const ang = (v.seed * 2.7 + performance.now() * 0.001) % (Math.PI * 2);
            const rSpawn = dirSign < 0 ? 0.45 : 3.5;
            v.x = Math.cos(ang) * rSpawn;
            v.y = (dirSign < 0 ? climbJogRow + 0.5 : 0) + Math.sin(ang) * rSpawn;
          }
        }

        // Accumulate net discrete half-plane climb
        climbAccum += dirSign * driftMag * 0.65 * dt;
        if (climbAccum >= 1.0) {
          climbAccum = 0;
          climbJogRow = climbJogRow >= 2 ? -2 : climbJogRow + 1;
          climbPulse = 1.0;
          climbPulseDir = 1;
        } else if (climbAccum <= -1.0) {
          climbAccum = 0;
          climbJogRow = climbJogRow <= -2 ? 2 : climbJogRow - 1;
          climbPulse = 1.0;
          climbPulseDir = -1;
        }
        climbPulse = Math.max(0, climbPulse - dt * 1.8);
        draw();
      }
    });

    syncModeUI();
    updateReadouts();
    bag.observe(ui.stage, draw);
    draw();

    return {
      onResize: draw,
      onThemeChange: draw,
      onActivate: function () { active = true; draw(); },
      onDeactivate: function () { active = false; },
      destroy: function () { bag.clear(); }
    };
  });

})();
