(function () {
  'use strict';

  const SLIDE_DECK = (window.SLIDE_DECK = window.SLIDE_DECK || {});

  const FONT_SANS = "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif";
  const FONT_MONO = "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function parseColorRGB(color) {
    if (!color) return [128, 128, 128];
    const s = String(color).trim();
    if (s[0] === '#') {
      let hex = s.slice(1);
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      if (hex.length >= 6) {
        const n = parseInt(hex.slice(0, 6), 16);
        if (!isNaN(n)) {
          return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
        }
      }
    }
    const m = s.match(/rgba?\s*\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (m) {
      return [
        clamp(Math.round(parseFloat(m[1])), 0, 255),
        clamp(Math.round(parseFloat(m[2])), 0, 255),
        clamp(Math.round(parseFloat(m[3])), 0, 255)
      ];
    }
    return [128, 128, 128];
  }

  function toHexByte(n) {
    const h = clamp(Math.round(n), 0, 255).toString(16);
    return h.length < 2 ? '0' + h : h;
  }

  function rgbToHex(r, g, b) {
    return '#' + toHexByte(r) + toHexByte(g) + toHexByte(b);
  }

  function withAlpha(color, alpha) {
    const rgb = parseColorRGB(color);
    const a = clamp(Number(alpha), 0, 1);
    return 'rgba(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ', ' + a.toFixed(3) + ')';
  }

  function mixRGB(c1, c2, t) {
    const u = clamp(t, 0, 1);
    const a = parseColorRGB(c1);
    const b = parseColorRGB(c2);
    return [
      Math.round(lerp(a[0], b[0], u)),
      Math.round(lerp(a[1], b[1], u)),
      Math.round(lerp(a[2], b[2], u))
    ];
  }

  function mixHex(c1, c2, t) {
    const rgb = mixRGB(c1, c2, t);
    return rgbToHex(rgb[0], rgb[1], rgb[2]);
  }

  function colormapDivergingRGB(normVal, pal) {
    const v = clamp(normVal, -1, 1);
    const neutral = (pal && pal.surface) || '#1A1A18';
    const neg = (pal && pal.blue) || '#6B96C2';
    const pos = (pal && pal.cardinal) || '#D14D41';
    return v < 0 ? mixRGB(neutral, neg, -v) : mixRGB(neutral, pos, v);
  }

  function colormapDiverging(normVal, pal) {
    const rgb = colormapDivergingRGB(normVal, pal);
    return rgbToHex(rgb[0], rgb[1], rgb[2]);
  }

  function colormapHeatRGB(t, pal) {
    const u = clamp(t, 0, 1);
    const c0 = (pal && pal.surface) || '#1A1A18';
    const c1 = (pal && pal.teal) || '#52A391';
    const c2 = (pal && pal.amber) || '#D49B38';
    const c3 = (pal && pal.cardinal) || '#D14D41';
    if (u < 0.35) return mixRGB(c0, c1, u / 0.35);
    if (u < 0.70) return mixRGB(c1, c2, (u - 0.35) / 0.35);
    return mixRGB(c2, c3, (u - 0.70) / 0.30);
  }

  function colormapHeat(t, pal) {
    const rgb = colormapHeatRGB(t, pal);
    return rgbToHex(rgb[0], rgb[1], rgb[2]);
  }

  function setFont(ctx, px, mono, weight) {
    const size = Math.max(15, Math.round(px || 15));
    const family = mono ? FONT_MONO : FONT_SANS;
    const prefix = weight ? String(weight) + ' ' : '';
    const fontStr = prefix + size + 'px ' + family;
    if (ctx) ctx.font = fontStr;
    return fontStr;
  }

  function drawFittedText(ctx, text, x, y, maxW) {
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

  function fitCanvas(canvas, fallbackMinH) {
    if (!canvas) return { ctx: null, w: 0, h: 0, dpr: 1, ready: false };
    const parent = canvas.parentElement;
    let rect = canvas.getBoundingClientRect();
    if ((!rect.width || !rect.height) && parent) {
      rect = parent.getBoundingClientRect();
    }
    let w = Math.round(rect.width);
    const minH = fallbackMinH || 240;
    let h = Math.round(rect.height || minH);
    const ctx = canvas.getContext('2d');
    if (w < 2 || h < 2 || !ctx) {
      return { ctx: ctx, w: 0, h: 0, dpr: 1, ready: false };
    }
    const isPhone = typeof window !== 'undefined' && window.innerWidth <= 640;
    if (isPhone || h > (canvas.clientHeight || 0) + 2) {
      canvas.style.height = h + 'px';
      canvas.dataset.syncedH = '1';
      if (parent && parent.classList && parent.classList.contains('lab-stage')) {
        parent.style.minHeight = h + 'px';
      }
      const cRect = canvas.getBoundingClientRect();
      if (cRect.width >= 2 && cRect.height >= 2) {
        w = Math.round(cRect.width);
        h = Math.round(cRect.height);
      }
    } else if (canvas.dataset.syncedH === '1') {
      canvas.style.height = '';
      delete canvas.dataset.syncedH;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h, dpr: dpr, ready: true };
  }

  function fillStageBg(ctx, w, h, pal) {
    if (!ctx) return;
    ctx.fillStyle = (pal && (pal.canvasBg || pal.bg)) || '#111110';
    ctx.fillRect(0, 0, w, h);
  }

  function drawGrid(ctx, x, y, w, h, nx, ny, pal) {
    if (!ctx || w <= 0 || h <= 0) return;
    const cols = Math.max(1, Math.round(nx || 4));
    const rows = Math.max(1, Math.round(ny || 4));
    ctx.save();
    ctx.strokeStyle = (pal && pal.grid) || 'rgba(236, 232, 224, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < cols; i++) {
      const gx = Math.round(x + (w * i) / cols) + 0.5;
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
    }
    for (let j = 1; j < rows; j++) {
      const gy = Math.round(y + (h * j) / rows) + 0.5;
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawAxes(ctx, rect, labels, pal) {
    if (!ctx || !rect) return;
    const x = rect.x;
    const y = rect.y;
    const w = rect.w;
    const h = rect.h;
    const lbl = labels || {};

    ctx.save();
    ctx.strokeStyle = (pal && pal.border) || 'rgba(236, 232, 224, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w), Math.round(h));

    ctx.strokeStyle = (pal && pal.axis) || 'rgba(236, 232, 224, 0.48)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, y);
    ctx.lineTo(Math.round(x) + 0.5, y + h);
    ctx.lineTo(x + w, Math.round(y + h) + 0.5);
    ctx.stroke();

    if (Array.isArray(lbl.xTicks) && lbl.xTicks.length) {
      setFont(ctx, 15, true, 400);
      ctx.fillStyle = (pal && pal.textMuted) || '#9E988C';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      lbl.xTicks.forEach(function (tk) {
        const tx = x + clamp(tk.pos, 0, 1) * w;
        ctx.beginPath();
        ctx.moveTo(Math.round(tx) + 0.5, y + h);
        ctx.lineTo(Math.round(tx) + 0.5, y + h + 5);
        ctx.stroke();
        ctx.fillText(String(tk.text), tx, y + h + 7);
      });
    }

    if (Array.isArray(lbl.yTicks) && lbl.yTicks.length) {
      setFont(ctx, 15, true, 400);
      ctx.fillStyle = (pal && pal.textMuted) || '#9E988C';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      lbl.yTicks.forEach(function (tk) {
        const ty = y + (1 - clamp(tk.pos, 0, 1)) * h;
        ctx.beginPath();
        ctx.moveTo(x - 5, Math.round(ty) + 0.5);
        ctx.lineTo(x, Math.round(ty) + 0.5);
        ctx.stroke();
        ctx.fillText(String(tk.text), x - 8, ty);
      });
    }

    if (lbl.x) {
      setFont(ctx, 15, false, 500);
      ctx.fillStyle = (pal && pal.text) || '#ECE8DF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const xOffset = (lbl.xTicks && lbl.xTicks.length) ? 24 : 8;
      ctx.fillText(String(lbl.x), x + w * 0.5, y + h + xOffset);
    }

    if (lbl.y) {
      ctx.save();
      setFont(ctx, 15, false, 500);
      ctx.fillStyle = (pal && pal.text) || '#ECE8DF';
      const yOffset = (lbl.yTicks && lbl.yTicks.length) ? 52 : 22;
      ctx.translate(Math.max(4, x - yOffset), y + h * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(String(lbl.y), 0, 0);
      ctx.restore();
    }

    if (lbl.title) {
      setFont(ctx, 15, true, 600);
      ctx.fillStyle = (pal && (pal.textStrong || pal.text)) || '#F5F2EB';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(lbl.title), x, y - 6);
    }

    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, lw, headLen) {
    if (!ctx) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-4) return;

    const lineW = lw || 2;
    const hLen = Math.min(headLen || 9, dist * 0.65);
    const hWidth = hLen * 0.52;
    const ux = dx / dist;
    const uy = dy / dist;
    const shaftEndX = x2 - ux * (hLen * 0.72);
    const shaftEndY = y2 - uy * (hLen * 0.72);

    ctx.save();
    ctx.strokeStyle = color || '#ECE8DF';
    ctx.fillStyle = color || '#ECE8DF';
    ctx.lineWidth = lineW;
    ctx.lineCap = 'butt';

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(shaftEndX, shaftEndY);
    ctx.stroke();

    const baseX = x2 - ux * hLen;
    const baseY = y2 - uy * hLen;
    const px = -uy * hWidth;
    const py = ux * hWidth;

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(baseX + px, baseY + py);
    ctx.lineTo(baseX - px, baseY - py);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDislocationSymbol(ctx, x, y, sign, size, color) {
    if (!ctx) return;
    const s = size || 12;
    const dir = sign < 0 ? 1 : -1;
    const halfBar = s * 0.62;
    const stemLen = s * 0.92;
    const strokeW = Math.max(2, Math.round(s * 0.19 * 10) / 10);

    ctx.save();
    ctx.strokeStyle = color || '#D14D41';
    ctx.lineWidth = strokeW;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(x - halfBar, y);
    ctx.lineTo(x + halfBar, y);
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + dir * stemLen);
    ctx.stroke();
    ctx.restore();
  }

  function getPointerPos(canvas, ev) {
    if (!canvas || !ev) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    let clientX = ev.clientX;
    let clientY = ev.clientY;
    if (clientX == null && ev.touches && ev.touches.length) {
      clientX = ev.touches[0].clientX;
      clientY = ev.touches[0].clientY;
    } else if (clientX == null && ev.changedTouches && ev.changedTouches.length) {
      clientX = ev.changedTouches[0].clientX;
      clientY = ev.changedTouches[0].clientY;
    }
    return {
      x: (clientX || 0) - rect.left,
      y: (clientY || 0) - rect.top
    };
  }

  function createBag() {
    const cleanups = [];
    return {
      on: function (target, type, handler, opts) {
        if (!target || !type || typeof handler !== 'function') return;
        target.addEventListener(type, handler, opts);
        cleanups.push(function () {
          target.removeEventListener(type, handler, opts);
        });
      },
      loop: function (arg1, arg2) {
        if (typeof arg1 === 'function') {
          cleanups.push(arg1);
          return arg1;
        }
        if (arg1 && typeof arg1.registerAnimationLoop === 'function' && typeof arg2 === 'function') {
          const unreg = arg1.registerAnimationLoop(arg2);
          if (typeof unreg === 'function') cleanups.push(unreg);
          return unreg;
        }
        return null;
      },
      observe: function (target, callback) {
        if (!target) return null;
        if (typeof target.disconnect === 'function') {
          cleanups.push(function () { target.disconnect(); });
          return target;
        }
        if (typeof ResizeObserver === 'function' && typeof callback === 'function') {
          const ro = new ResizeObserver(callback);
          ro.observe(target);
          cleanups.push(function () { ro.disconnect(); });
          return ro;
        }
        return null;
      },
      add: function (fn) {
        if (typeof fn === 'function') cleanups.push(fn);
      },
      dispose: function () {
        for (let i = cleanups.length - 1; i >= 0; i--) {
          try {
            cleanups[i]();
          } catch (e) {}
        }
        cleanups.length = 0;
      }
    };
  }

  function normalizePillGroups(pillsOpt) {
    if (!pillsOpt) return [];
    if (Array.isArray(pillsOpt)) {
      if (pillsOpt.length === 0) return [];
      const first = pillsOpt[0];
      if (first && Array.isArray(first.items)) {
        return pillsOpt.map(function (g, i) {
          return {
            name: g.group || g.name || ('group-' + i),
            ariaLabel: g.ariaLabel || g.label || 'Mode selector',
            items: g.items || []
          };
        });
      }
      return [{
        name: (first && first.group) || 'default',
        ariaLabel: 'Mode selector',
        items: pillsOpt
      }];
    }
    if (typeof pillsOpt === 'object') {
      return Object.keys(pillsOpt).map(function (key) {
        return {
          name: key,
          ariaLabel: key,
          items: Array.isArray(pillsOpt[key]) ? pillsOpt[key] : []
        };
      });
    }
    return [];
  }

  function formatSliderValue(spec, numVal) {
    if (spec && typeof spec.fmt === 'function') {
      return String(spec.fmt(numVal));
    }
    const unit = (spec && spec.unit) ? spec.unit : '';
    return String(numVal) + unit;
  }

  function createLabShell(mountEl, opts) {
    const cfg = opts || {};
    mountEl.innerHTML = '';

    const shell = document.createElement('div');
    shell.className = 'lab-shell';

    const pillGroups = normalizePillGroups(cfg.pills);
    const buttonSpecs = Array.isArray(cfg.buttons) ? cfg.buttons : [];
    const hasToolbar = Boolean(cfg.toolbar || pillGroups.length || buttonSpecs.length || cfg.status);

    let toolbar = null;
    let statusEl = null;
    const pillGroupMap = new Map();
    const buttonMap = {};

    function ensureToolbar() {
      if (toolbar) return toolbar;
      toolbar = document.createElement('div');
      toolbar.className = 'lab-toolbar';
      if (shell.firstChild) {
        shell.insertBefore(toolbar, shell.firstChild);
      } else {
        shell.appendChild(toolbar);
      }
      return toolbar;
    }

    function applyStatus(text, tone) {
      const tb = ensureToolbar();
      if (!statusEl) {
        statusEl = document.createElement('span');
        statusEl.className = 'lab-badge-status';
        tb.appendChild(statusEl);
      }
      statusEl.textContent = text == null ? '' : String(text);
      statusEl.classList.remove('is-safe', 'is-warn', 'is-danger', 'is-info');
      if (tone === 'safe' || tone === 'warn' || tone === 'danger' || tone === 'info') {
        statusEl.classList.add('is-' + tone);
      }
    }

    if (hasToolbar) {
      const tb = ensureToolbar();

      pillGroups.forEach(function (grp) {
        const groupEl = document.createElement('div');
        groupEl.className = 'lab-pill-group';
        groupEl.setAttribute('role', 'group');
        groupEl.setAttribute('aria-label', grp.ariaLabel);
        groupEl.dataset.pillGroup = grp.name;

        const btnList = [];
        const hasExplicitActive = grp.items.some(function (it) { return Boolean(it.active); });

        grp.items.forEach(function (item, idx) {
          const val = item.value != null ? String(item.value) : String(item.id != null ? item.id : idx);
          const isActive = hasExplicitActive ? Boolean(item.active) : idx === 0;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'lab-pill' + (isActive ? ' is-active' : '');
          btn.dataset.pillValue = val;
          btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
          btn.innerHTML = item.label != null ? String(item.label) : val;
          groupEl.appendChild(btn);
          btnList.push(btn);
        });

        pillGroupMap.set(grp.name, { el: groupEl, buttons: btnList, listeners: [] });

        groupEl.addEventListener('click', function (ev) {
          const btn = ev.target.closest('.lab-pill');
          if (!btn || !groupEl.contains(btn)) return;
          const val = btn.dataset.pillValue;
          setActivePill(grp.name, val);
          const entry = pillGroupMap.get(grp.name);
          if (entry) {
            entry.listeners.forEach(function (fn) {
              fn(val, btn);
            });
          }
        });

        tb.appendChild(groupEl);
      });

      if (buttonSpecs.length) {
        const btnWrap = document.createElement('div');
        btnWrap.className = 'lab-btn-group';
        buttonSpecs.forEach(function (spec, idx) {
          const id = spec.id || ('btn-' + idx);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'lab-btn' + (spec.accent ? ' is-accent' : '') + (spec.active ? ' is-active' : '');
          btn.dataset.labBtn = id;
          if (spec.title) btn.title = spec.title;
          btn.innerHTML = spec.label != null ? String(spec.label) : id;
          if (typeof spec.onClick === 'function') {
            btn.addEventListener('click', function (ev) {
              spec.onClick(ev, btn);
            });
          }
          btnWrap.appendChild(btn);
          buttonMap[id] = btn;
        });
        tb.appendChild(btnWrap);
      }

      if (cfg.status) {
        if (typeof cfg.status === 'string') {
          applyStatus(cfg.status);
        } else {
          applyStatus(cfg.status.text, cfg.status.tone);
        }
      }
    }

    const stage = document.createElement('div');
    stage.className = 'lab-stage';
    if (cfg.stageMinHeight || cfg.minHeight) {
      const mh = cfg.stageMinHeight || cfg.minHeight;
      stage.style.minHeight = typeof mh === 'number' ? mh + 'px' : String(mh);
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    canvas.setAttribute('aria-label', cfg.ariaLabel || 'Interactive simulation canvas');
    stage.appendChild(canvas);
    shell.appendChild(stage);

    let readoutsEl = null;
    const readoutMap = {};
    if (Array.isArray(cfg.readouts) && cfg.readouts.length) {
      readoutsEl = document.createElement('div');
      readoutsEl.className = 'lab-readout-row';
      cfg.readouts.forEach(function (spec, idx) {
        const id = spec.id || ('readout-' + idx);
        const chip = document.createElement('div');
        chip.className = 'lab-readout-chip';
        chip.dataset.readoutId = id;

        const keyEl = document.createElement('span');
        keyEl.className = 'lab-readout-key';
        keyEl.innerHTML = spec.key != null ? String(spec.key) : String(spec.label || id);

        const valEl = document.createElement('span');
        valEl.className = 'lab-readout-val';
        const initVal = spec.val != null ? spec.val : (spec.value != null ? spec.value : '--');
        valEl.textContent = String(initVal);

        chip.appendChild(keyEl);
        chip.appendChild(valEl);
        readoutsEl.appendChild(chip);
        readoutMap[id] = valEl;
      });
      shell.appendChild(readoutsEl);
    }

    let controlsEl = null;
    const sliderSpecs = Array.isArray(cfg.sliders)
      ? cfg.sliders
      : (Array.isArray(cfg.controls) ? cfg.controls : []);
    const sliderMap = {};

    if (sliderSpecs.length) {
      controlsEl = document.createElement('div');
      controlsEl.className = 'lab-controls-grid';
      sliderSpecs.forEach(function (spec, idx) {
        const id = spec.id || ('slider-' + idx);
        const ctrl = document.createElement('label');
        ctrl.className = 'lab-control';
        ctrl.dataset.sliderId = id;

        const head = document.createElement('div');
        head.className = 'lab-control-head';

        const lblSpan = document.createElement('span');
        lblSpan.innerHTML = spec.label != null ? String(spec.label) : id;

        const outEl = document.createElement('output');
        outEl.className = 'mono';

        const input = document.createElement('input');
        input.type = 'range';
        input.className = 'lab-slider';
        if (spec.min != null) input.min = String(spec.min);
        if (spec.max != null) input.max = String(spec.max);
        if (spec.step != null) input.step = String(spec.step);
        const initNum = spec.value != null ? Number(spec.value) : Number(spec.min || 0);
        input.value = String(initNum);
        outEl.textContent = formatSliderValue(spec, initNum);

        input.addEventListener('input', function () {
          outEl.textContent = formatSliderValue(spec, parseFloat(input.value));
        });

        head.appendChild(lblSpan);
        head.appendChild(outEl);
        ctrl.appendChild(head);
        ctrl.appendChild(input);
        controlsEl.appendChild(ctrl);

        sliderMap[id] = {
          input: input,
          output: outEl,
          spec: spec,
          controlEl: ctrl,
          setValue: function (v) {
            const num = Number(v);
            input.value = String(num);
            outEl.textContent = formatSliderValue(spec, num);
          }
        };
      });
      shell.appendChild(controlsEl);
    }

    mountEl.appendChild(shell);

    function resolvePillGroup(groupName) {
      if (pillGroupMap.has(groupName)) return pillGroupMap.get(groupName);
      if (pillGroupMap.size === 1) {
        return pillGroupMap.values().next().value;
      }
      return null;
    }

    function setActivePill(groupName, value) {
      let gName = groupName;
      let val = value;
      if (arguments.length === 1) {
        val = groupName;
        gName = 'default';
      }
      const entry = resolvePillGroup(gName);
      if (!entry) return;
      const target = String(val);
      entry.buttons.forEach(function (btn) {
        const active = btn.dataset.pillValue === target;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    function onPill(groupName, fn) {
      let gName = groupName;
      let handler = fn;
      if (typeof groupName === 'function') {
        handler = groupName;
        gName = 'default';
      }
      if (typeof handler !== 'function') return function () {};
      const entry = resolvePillGroup(gName);
      if (!entry) return function () {};
      entry.listeners.push(handler);
      return function unsubscribe() {
        const idx = entry.listeners.indexOf(handler);
        if (idx >= 0) entry.listeners.splice(idx, 1);
      };
    }

    function onSlider(id, fn) {
      const item = sliderMap[id];
      if (!item || typeof fn !== 'function') return function () {};
      const listener = function () {
        const val = parseFloat(item.input.value);
        item.output.textContent = formatSliderValue(item.spec, val);
        fn(val, item.input);
      };
      item.input.addEventListener('input', listener);
      return function unsubscribe() {
        item.input.removeEventListener('input', listener);
      };
    }

    function setSlider(id, value) {
      const item = sliderMap[id];
      if (item) item.setValue(value);
    }

    function setReadout(id, text, isHtml) {
      const el = readoutMap[id];
      if (!el) return;
      if (isHtml) el.innerHTML = text == null ? '' : String(text);
      else el.textContent = text == null ? '' : String(text);
    }

    function onButton(id, fn) {
      const btn = buttonMap[id];
      if (!btn || typeof fn !== 'function') return function () {};
      btn.addEventListener('click', fn);
      return function unsubscribe() {
        btn.removeEventListener('click', fn);
      };
    }

    return {
      shell: shell,
      get toolbar() { return toolbar; },
      stage: stage,
      canvas: canvas,
      readouts: readoutsEl,
      controls: controlsEl,
      sliders: sliderMap,
      buttons: buttonMap,
      setReadout: setReadout,
      setStatus: applyStatus,
      onSlider: onSlider,
      setSlider: setSlider,
      onPill: onPill,
      setActivePill: setActivePill,
      onButton: onButton
    };
  }

  SLIDE_DECK.labUtils = {
    FONT_SANS: FONT_SANS,
    FONT_MONO: FONT_MONO,
    setFont: setFont,
    drawFittedText: drawFittedText,
    clamp: clamp,
    lerp: lerp,
    withAlpha: withAlpha,
    mixHex: mixHex,
    colormapDiverging: colormapDiverging,
    colormapDivergingRGB: colormapDivergingRGB,
    colormapHeat: colormapHeat,
    colormapHeatRGB: colormapHeatRGB,
    fitCanvas: fitCanvas,
    fillStageBg: fillStageBg,
    drawGrid: drawGrid,
    drawAxes: drawAxes,
    drawArrow: drawArrow,
    drawDislocationSymbol: drawDislocationSymbol,
    getPointerPos: getPointerPos,
    createBag: createBag,
    createLabShell: createLabShell
  };
})();
