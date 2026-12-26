(function () {
  'use strict';

  const ME346A = (window.ME346A = window.ME346A || {});
  const registerLab = function (id, fn) {
    if (typeof ME346A.registerLab === 'function') {
      ME346A.registerLab(id, fn);
    } else {
      ME346A.labs = ME346A.labs || {};
      ME346A.labs[id] = fn;
    }
  };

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
    const clean = Math.abs(v) < Math.pow(10, -(d + 1)) ? 0 : v;
    return clean.toFixed(d);
  }

  function fitCanvas(canvas, fallbackMinH) {
    if (!canvas) return null;
    const parent = canvas.parentElement || canvas;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(Math.floor(rect.width), 120);
    const h = Math.max(Math.floor(rect.height), fallbackMinH || 240);
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2.5);
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function drawBgGrid(ctx, w, h, pal, step) {
    const s = step || 32;
    ctx.fillStyle = pal.surface;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = s; x < w; x += s) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = s; y < h; y += s) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  }

  function drawPlotFrame(ctx, box, pal, xLabel, yLabel) {
    ctx.save();
    ctx.strokeStyle = pal.axis;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
    ctx.fillStyle = pal.textMuted;
    ctx.font = FONT_SANS;
    if (xLabel) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(xLabel, box.x + box.w * 0.5, box.y + box.h + 24);
    }
    if (yLabel) {
      ctx.translate(box.x - 42, box.y + box.h * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(yLabel, 0, 0);
    }
    ctx.restore();
  }

  function buildLabShell(mountEl, opts) {
    mountEl.innerHTML = '';
    const shell = document.createElement('div');
    shell.className = 'lab-shell';

    let pillGroup = null;
    if (opts.pills && opts.pills.length) {
      const toolbar = document.createElement('div');
      toolbar.className = 'lab-toolbar';
      pillGroup = document.createElement('div');
      pillGroup.className = 'lab-pill-group';
      toolbar.appendChild(pillGroup);
      if (opts.hint) {
        const hint = document.createElement('span');
        hint.className = 'lab-toolbar-hint';
        hint.textContent = opts.hint;
        toolbar.appendChild(hint);
      }
      shell.appendChild(toolbar);
    }

    const stage = document.createElement('div');
    stage.className = 'lab-stage';
    if (opts.minHeight) {
      stage.style.minHeight = opts.minHeight + 'px';
    }
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    stage.appendChild(canvas);
    shell.appendChild(stage);

    let controlsGrid = null;
    if (opts.sliders && opts.sliders.length) {
      controlsGrid = document.createElement('div');
      controlsGrid.className = 'lab-controls-grid';
      shell.appendChild(controlsGrid);
    }

    let readoutGrid = null;
    if (opts.readouts && opts.readouts.length) {
      readoutGrid = document.createElement('div');
      readoutGrid.className = 'lab-readout-grid';
      shell.appendChild(readoutGrid);
    }

    mountEl.appendChild(shell);
    return {
      shell: shell,
      stage: stage,
      canvas: canvas,
      pillGroup: pillGroup,
      controlsGrid: controlsGrid,
      readoutGrid: readoutGrid
    };
  }

  function addSlider(grid, labelHtml, min, max, step, val, fmtFn, onChange) {
    const wrap = document.createElement('label');
    wrap.className = 'lab-control';
    const head = document.createElement('div');
    head.className = 'lab-control-head';
    const lbl = document.createElement('span');
    lbl.innerHTML = labelHtml;
    const out = document.createElement('output');
    out.className = 'mono';
    out.textContent = fmtFn(val);
    head.appendChild(lbl);
    head.appendChild(out);
    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'lab-slider';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(val);
    input.addEventListener('input', function () {
      const v = parseFloat(input.value);
      out.textContent = fmtFn(v);
      onChange(v);
    });
    wrap.appendChild(head);
    wrap.appendChild(input);
    grid.appendChild(wrap);
    return { input: input, out: out };
  }

  function addReadoutChips(grid, keys) {
    const map = {};
    keys.forEach(function (item) {
      const chip = document.createElement('div');
      chip.className = 'lab-readout-chip';
      const k = document.createElement('span');
      k.className = 'lab-readout-key';
      k.innerHTML = item.label;
      const v = document.createElement('span');
      v.className = 'lab-readout-val mono';
      v.textContent = item.init || '—';
      chip.appendChild(k);
      chip.appendChild(v);
      grid.appendChild(chip);
      map[item.id] = v;
    });
    return map;
  }

  function drawLegendRow(ctx, items, xRight, yTop, pal) {
    ctx.save();
    ctx.font = FONT_SANS;
    ctx.textBaseline = 'middle';
    let x = xRight;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      const tw = ctx.measureText(it.label).width;
      x -= tw;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.fillText(it.label, x, yTop);
      x -= 20;
      ctx.strokeStyle = it.color;
      ctx.lineWidth = 3;
      if (it.dashed) ctx.setLineDash([5, 4]);
      else ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(x + 14, yTop);
      ctx.stroke();
      x -= 16;
    }
    ctx.restore();
  }

  /* =========================================================================
   * 1. Hero Canvas: Live Thermal Particle Box + Boltzmann Speeds
   * ========================================================================= */
  registerLab('hero-ensemble', function (mountEl, api) {
    mountEl.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    mountEl.appendChild(canvas);

    const N = 48;
    const particles = [];
    for (let i = 0; i < N; i++) {
      const angle = (i * 2.39996) % (Math.PI * 2);
      const speed = 28 + 56 * ((i * 37) % 19) / 19;
      particles.push({
        x: 0.12 + 0.76 * (((i * 29) % 47) / 47),
        y: 0.12 + 0.76 * (((i * 41) % 43) / 43),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed
      });
    }

    function render(dt) {
      const fit = fitCanvas(canvas, 320);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const boxX = Math.max(w * 0.44, 240);
      const boxY = Math.max(h * 0.14, 40);
      const boxW = Math.max(w - boxX - 36, 160);
      const boxH = Math.max(h - boxY - 48, 160);

      // Subtle thermal box frame
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      // Update and draw particles inside thermal chamber
      const stepDt = clamp(dt || 0.016, 0.004, 0.04);
      for (let i = 0; i < N; i++) {
        const p = particles[i];
        p.x += (p.vx * stepDt) / boxW;
        p.y += (p.vy * stepDt) / boxH;
        if (p.x < 0.03) { p.x = 0.03; p.vx = Math.abs(p.vx); }
        if (p.x > 0.97) { p.x = 0.97; p.vx = -Math.abs(p.vx); }
        if (p.y < 0.03) { p.y = 0.03; p.vy = Math.abs(p.vy); }
        if (p.y > 0.97) { p.y = 0.97; p.vy = -Math.abs(p.vy); }

        const sp = Math.hypot(p.vx, p.vy);
        const fast = sp > 62;
        const px = boxX + p.x * boxW;
        const py = boxY + p.y * boxH;
        ctx.fillStyle = fast ? pal.cardinal : pal.teal;
        ctx.globalAlpha = fast ? 0.72 : 0.6;
        ctx.beginPath();
        ctx.arc(px, py, fast ? 4.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = pal.textMuted;
      ctx.font = FONT_MONO;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('N, V, T  ·  Z = Σ exp(-βEᵢ)', boxX + boxW, boxY - 8);
    }

    const stopLoop = api.registerAnimationLoop(render);
    return function cleanup() {
      if (stopLoop) stopLoop();
    };
  });

  /* =========================================================================
   * 2. Course at a Glance Mini-Lab: Microstates -> Macroscopic Curve
   * ========================================================================= */
  registerLab('ensemble-mini', function (mountEl, api) {
    mountEl.innerHTML = '';
    const stage = document.createElement('div');
    stage.className = 'lab-stage';
    stage.style.minHeight = '210px';
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    stage.appendChild(canvas);
    mountEl.appendChild(stage);

    let phase = 0;
    function render(dt) {
      phase += clamp(dt || 0.016, 0.004, 0.04);
      const fit = fitCanvas(canvas, 210);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      drawBgGrid(ctx, w, h, pal, 28);

      const cols = 6;
      const rows = 4;
      const cell = Math.min((w * 0.42) / cols, (h - 56) / rows);
      const gx0 = 24;
      const gy0 = (h - rows * cell) * 0.5 + 8;

      ctx.fillStyle = pal.text;
      ctx.font = FONT_SANS_BOLD;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Microstates (spins)', gx0, gy0 - 8);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const up = Math.sin(phase * 1.4 + idx * 0.9) > -0.25;
          const cx = gx0 + c * cell + cell * 0.5;
          const cy = gy0 + r * cell + cell * 0.5;
          ctx.fillStyle = up ? pal.cardinalSoft : pal.blueSoft;
          ctx.strokeStyle = up ? pal.cardinal : pal.blue;
          ctx.lineWidth = 1.4;
          ctx.fillRect(gx0 + c * cell + 2, gy0 + r * cell + 2, cell - 4, cell - 4);
          ctx.strokeRect(gx0 + c * cell + 2, gy0 + r * cell + 2, cell - 4, cell - 4);
          ctx.fillStyle = up ? pal.cardinal : pal.blue;
          ctx.font = FONT_MONO_BOLD;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(up ? '↑' : '↓', cx, cy);
        }
      }

      // Right side: smooth Boltzmann curve
      const px0 = w * 0.54;
      const pw = w - px0 - 24;
      const py0 = 36;
      const ph = h - 68;
      ctx.fillStyle = pal.text;
      ctx.font = FONT_SANS_BOLD;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Macroscopic averages', px0, py0 - 8);

      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(px0, py0, pw, ph);

      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const val = Math.exp(-3.2 * u);
        const sx = px0 + u * pw;
        const sy = py0 + ph - val * (ph - 14) - 6;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      ctx.fillStyle = pal.textMuted;
      ctx.font = FONT_MONO;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('p(E) ∝ exp(-βE)', px0 + pw - 8, py0 + 8);
    }

    const stopLoop = api.registerAnimationLoop(render);
    return function cleanup() {
      if (stopLoop) stopLoop();
    };
  });

  /* =========================================================================
   * 3. Three-Step Workflow Pipeline
   * ========================================================================= */
  registerLab('three-step-pipeline', function (mountEl, api) {
    mountEl.innerHTML = '';
    const stage = document.createElement('div');
    stage.className = 'lab-stage';
    stage.style.minHeight = '195px';
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    stage.appendChild(canvas);
    mountEl.appendChild(stage);

    function render() {
      const fit = fitCanvas(canvas, 195);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      drawBgGrid(ctx, w, h, pal, 32);

      const cards = [
        { k: 'STEP 1', t: 'Pick Ensemble', sub: '(N,V,E) or (N,V,T)', col: pal.cardinal },
        { k: 'STEP 2', t: 'Build Ω or Z', sub: 'Count & weight states', col: pal.amber },
        { k: 'STEP 3', t: 'Differentiate ln Z', sub: 'A, ⟨E⟩, S, C_V', col: pal.teal }
      ];
      const gap = 28;
      const boxW = Math.min(240, (w - 48 - gap * 2) / 3);
      const boxH = 98;
      const totalW = boxW * 3 + gap * 2;
      const x0 = (w - totalW) * 0.5;
      const y0 = (h - boxH) * 0.5;

      cards.forEach(function (c, i) {
        const bx = x0 + i * (boxW + gap);
        ctx.fillStyle = pal.surface2;
        ctx.strokeStyle = c.col;
        ctx.lineWidth = 2;
        ctx.fillRect(bx, y0, boxW, boxH);
        ctx.strokeRect(bx, y0, boxW, boxH);

        ctx.fillStyle = c.col;
        ctx.font = FONT_MONO_BOLD;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(c.k, bx + boxW * 0.5, y0 + 14);

        ctx.fillStyle = pal.text;
        ctx.font = FONT_TITLE;
        ctx.fillText(c.t, bx + boxW * 0.5, y0 + 38);

        ctx.fillStyle = pal.textMuted;
        ctx.font = FONT_SANS;
        ctx.fillText(c.sub, bx + boxW * 0.5, y0 + 66);

        if (i < 2) {
          const ax1 = bx + boxW + 4;
          const ax2 = bx + boxW + gap - 4;
          const ay = y0 + boxH * 0.5;
          ctx.strokeStyle = pal.axis;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ax1, ay);
          ctx.lineTo(ax2, ay);
          ctx.lineTo(ax2 - 7, ay - 5);
          ctx.moveTo(ax2, ay);
          ctx.lineTo(ax2 - 7, ay + 5);
          ctx.stroke();
        }
      });
    }

    const stopLoop = api.registerAnimationLoop(render);
    return function cleanup() {
      if (stopLoop) stopLoop();
    };
  });

  /* =========================================================================
   * 4. Microcanonical Multiplicity & Thermal Equilibrium
   * ========================================================================= */
  registerLab('boltzmann-entropy', function (mountEl, api) {
    const ui = buildLabShell(mountEl, {
      minHeight: 270,
      sliders: [
        { id: 'e1' }
      ],
      readouts: [
        { id: 's1', label: 'S₁ / k<sub>B</sub>' },
        { id: 's2', label: 'S₂ / k<sub>B</sub>' },
        { id: 'stot', label: 'S<sub>tot</sub> / k<sub>B</sub>' }
      ]
    });

    const N1 = 18;
    const N2 = 18;
    const Qtot = 24;
    let q1 = 12;

    function logComb(n, k) {
      if (k <= 0 || k >= n) return 0;
      let res = 0;
      for (let i = 1; i <= k; i++) {
        res += Math.log(n - k + i) - Math.log(i);
      }
      return res;
    }

    function entropyPair(q) {
      const s1 = logComb(q + N1 - 1, q);
      const s2 = logComb((Qtot - q) + N2 - 1, Qtot - q);
      return { s1: s1, s2: s2, stot: s1 + s2 };
    }

    const chips = addReadoutChips(ui.readoutGrid, [
      { id: 's1', label: 'S₁ / k<sub>B</sub>' },
      { id: 's2', label: 'S₂ / k<sub>B</sub>' },
      { id: 'stot', label: 'S<sub>tot</sub> / k<sub>B</sub>' }
    ]);

    function updateReadout() {
      const e = entropyPair(q1);
      chips.s1.textContent = fmt(e.s1, 2);
      chips.s2.textContent = fmt(e.s2, 2);
      chips.stot.textContent = fmt(e.stot, 2);
    }

    addSlider(ui.controlsGrid, 'Energy share E₁ / E', 0, Qtot, 1, q1, function (v) {
      return fmt(v / Qtot, 2);
    }, function (v) {
      q1 = Math.round(v);
      updateReadout();
    });
    updateReadout();

    function render() {
      const fit = fitCanvas(ui.canvas, 270);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      drawBgGrid(ctx, w, h, pal, 32);

      const box = { x: 64, y: 42, w: w - 90, h: h - 92 };
      drawPlotFrame(ctx, box, pal, 'Subsystem 1 energy fraction E₁ / E', 'ln Ω');

      let maxS = 1;
      const pts = [];
      for (let q = 0; q <= Qtot; q++) {
        const e = entropyPair(q);
        pts.push(e);
        if (e.stot > maxS) maxS = e.stot;
      }

      function mapX(q) { return box.x + (q / Qtot) * box.w; }
      function mapY(s) { return box.y + box.h - (s / (maxS * 1.12)) * box.h; }

      // Grid ticks
      ctx.fillStyle = pal.textMuted;
      ctx.font = FONT_MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      [0, 0.5, 1].forEach(function (f) {
        const tx = box.x + f * box.w;
        ctx.fillText(fmt(f, 1), tx, box.y + box.h + 5);
      });

      // S1, S2, Stot curves
      function drawCurve(key, color, dashed) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = dashed ? 1.8 : 2.6;
        if (dashed) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        pts.forEach(function (p, i) {
          const sx = mapX(i);
          const sy = mapY(p[key]);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.stroke();
        ctx.restore();
      }
      drawCurve('s1', pal.blue, true);
      drawCurve('s2', pal.teal, true);
      drawCurve('stot', pal.cardinal, false);

      // Selected marker
      const sel = pts[q1];
      const mx = mapX(q1);
      const my = mapY(sel.stot);
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(mx, box.y + box.h);
      ctx.lineTo(mx, my);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
      ctx.fill();

      drawLegendRow(ctx, [
        { label: 'S₁', color: pal.blue, dashed: true },
        { label: 'S₂', color: pal.teal, dashed: true },
        { label: 'S_tot (peaks at T₁=T₂)', color: pal.cardinal, dashed: false }
      ], box.x + box.w, 20, pal);
    }

    const stopLoop = api.registerAnimationLoop(render);
    return function cleanup() {
      if (stopLoop) stopLoop();
    };
  });

  /* =========================================================================
   * 5. Canonical Ensemble: Boltzmann Weights p_i(T)
   * ========================================================================= */
  registerLab('boltzmann-weights', function (mountEl, api) {
    const ui = buildLabShell(mountEl, {
      minHeight: 270,
      sliders: [{ id: 'temp' }],
      readouts: [
        { id: 'zval', label: 'Z' },
        { id: 'eavg', label: '⟨E⟩ / ε₀' },
        { id: 'p0', label: 'p₀ (ground)' }
      ]
    });

    const levels = [0, 1, 2, 3, 4, 5];
    let kBT = 1.2;

    const chips = addReadoutChips(ui.readoutGrid, [
      { id: 'zval', label: 'Z' },
      { id: 'eavg', label: '⟨E⟩ / ε₀' },
      { id: 'p0', label: 'p₀ (ground)' }
    ]);

    function compute() {
      const beta = 1 / kBT;
      const wts = levels.map(function (E) { return Math.exp(-beta * E); });
      const Z = wts.reduce(function (a, b) { return a + b; }, 0);
      const probs = wts.map(function (w) { return w / Z; });
      const eAvg = levels.reduce(function (acc, E, i) { return acc + E * probs[i]; }, 0);
      return { Z: Z, probs: probs, eAvg: eAvg };
    }

    function updateReadout() {
      const res = compute();
      chips.zval.textContent = fmt(res.Z, 2);
      chips.eavg.textContent = fmt(res.eAvg, 2);
      chips.p0.textContent = fmt(res.probs[0], 2);
    }

    addSlider(ui.controlsGrid, 'Temperature k<sub>B</sub>T / ε₀', 0.25, 4.0, 0.05, kBT, function (v) {
      return fmt(v, 2);
    }, function (v) {
      kBT = v;
      updateReadout();
    });
    updateReadout();

    function render() {
      const fit = fitCanvas(ui.canvas, 270);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      drawBgGrid(ctx, w, h, pal, 32);

      const res = compute();
      const box = { x: 64, y: 42, w: w - 90, h: h - 92 };
      drawPlotFrame(ctx, box, pal, 'Energy level Eᵢ / ε₀', 'Probability pᵢ');

      const barW = (box.w / levels.length) * 0.56;
      const stepX = box.w / levels.length;

      levels.forEach(function (E, i) {
        const p = res.probs[i];
        const bx = box.x + (i + 0.5) * stepX - barW * 0.5;
        const bh = p * (box.h - 14);
        const by = box.y + box.h - bh;

        ctx.fillStyle = i === 0 ? pal.cardinalSoft : pal.tealSoft;
        ctx.strokeStyle = i === 0 ? pal.cardinal : pal.teal;
        ctx.lineWidth = 1.8;
        ctx.fillRect(bx, by, barW, bh);
        ctx.strokeRect(bx, by, barW, bh);

        ctx.fillStyle = pal.text;
        ctx.font = FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(fmt(p, 2), bx + barW * 0.5, by - 4);

        ctx.fillStyle = pal.textMuted;
        ctx.textBaseline = 'top';
        ctx.fillText(String(E), bx + barW * 0.5, box.y + box.h + 5);
      });

      // Mean energy dashed vertical line
      const ex = box.x + (res.eAvg + 0.5) * stepX;
      ctx.save();
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(ex, box.y + 8);
      ctx.lineTo(ex, box.y + box.h);
      ctx.stroke();
      ctx.restore();

      drawLegendRow(ctx, [
        { label: 'pᵢ = e^{-βEᵢ}/Z', color: pal.teal, dashed: false },
        { label: '⟨E⟩', color: pal.amber, dashed: true }
      ], box.x + box.w, 20, pal);
    }

    const stopLoop = api.registerAnimationLoop(render);
    return function cleanup() {
      if (stopLoop) stopLoop();
    };
  });

  /* =========================================================================
   * 6. Particle Counting: 2x2 Distinguishability & Occupancy Regimes
   * ========================================================================= */
  registerLab('particle-counting', function (mountEl, api) {
    const regimes = [
      { id: 'dist', label: 'Distinguishable', formula: 'Ω = n^N = 4³ = 64', note: 'Labeled particles, multiple occupancy allowed (e.g., fixed spins).' },
      { id: 'bose', label: 'Bosons (Indist.)', formula: 'Ω = C(n+N-1, N) = 20', note: 'Identical particles, multiple occupancy allowed (e.g., photons).' },
      { id: 'fermi', label: 'Fermions (Pauli)', formula: 'Ω = C(n, N) = 4', note: 'Identical particles, at most 1 per state (Pauli exclusion).' }
    ];
    let mode = 'dist';

    const ui = buildLabShell(mountEl, {
      minHeight: 255,
      pills: regimes,
      hint: 'N = 3 particles across n = 4 states',
      readouts: [
        { id: 'count', label: 'Microstates Ω' },
        { id: 'rule', label: 'Occupancy Rule' }
      ]
    });

    const chips = addReadoutChips(ui.readoutGrid, [
      { id: 'count', label: 'Microstates Ω' },
      { id: 'rule', label: 'Occupancy Rule' }
    ]);

    function setMode(id) {
      mode = id;
      const cur = regimes.find(function (r) { return r.id === id; });
      chips.count.textContent = cur.formula;
      chips.rule.textContent = id === 'fermi' ? '0 or 1 per state' : 'Multiple allowed';
      Array.prototype.forEach.call(ui.pillGroup.children, function (btn) {
        btn.classList.toggle('is-active', btn.dataset.id === id);
      });
    }

    regimes.forEach(function (r) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lab-pill';
      btn.dataset.id = r.id;
      btn.textContent = r.label;
      btn.addEventListener('click', function () { setMode(r.id); });
      ui.pillGroup.appendChild(btn);
    });
    setMode('dist');

    function render() {
      const fit = fitCanvas(ui.canvas, 255);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      drawBgGrid(ctx, w, h, pal, 32);

      const states = [0, 1, 2, 3];
      const boxW = Math.min(115, (w - 96) / 4);
      const gap = 18;
      const totalW = boxW * 4 + gap * 3;
      const x0 = (w - totalW) * 0.5;
      const y0 = 56;
      const boxH = h - 102;

      const occupancies = mode === 'dist'
        ? [['A', 'B'], ['C'], [], []]
        : mode === 'bose'
          ? [['•', '•'], ['•'], [], []]
          : [['•'], ['•'], ['•'], []];

      states.forEach(function (s, idx) {
        const bx = x0 + idx * (boxW + gap);
        ctx.fillStyle = pal.surface2;
        ctx.strokeStyle = pal.axis;
        ctx.lineWidth = 1.6;
        ctx.fillRect(bx, y0, boxW, boxH);
        ctx.strokeRect(bx, y0, boxW, boxH);

        ctx.fillStyle = pal.textMuted;
        ctx.font = FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText('State ' + (idx + 1), bx + boxW * 0.5, y0 + boxH + 8);

        const occ = occupancies[idx];
        occ.forEach(function (tok, k) {
          const cx = bx + boxW * 0.5;
          const cy = y0 + boxH - 28 - k * 34;
          const col = mode === 'dist' ? pal.cardinal : (mode === 'bose' ? pal.amber : pal.teal);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(cx, cy, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = pal.white;
          ctx.font = FONT_MONO_BOLD;
          ctx.textBaseline = 'middle';
          ctx.fillText(tok, cx, cy);
        });
      });

      const cur = regimes.find(function (r) { return r.id === mode; });
      ctx.fillStyle = pal.text;
      ctx.font = FONT_SANS_BOLD;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(cur.note, w * 0.5, 18);
    }

    const stopLoop = api.registerAnimationLoop(render);
    return function cleanup() {
      if (stopLoop) stopLoop();
    };
  });

  /* =========================================================================
   * 7. 1D Ising Model & Transfer Matrix Eigenvalues
   * ========================================================================= */
  registerLab('transfer-matrix', function (mountEl, api) {
    const ui = buildLabShell(mountEl, {
      minHeight: 265,
      sliders: [{ id: 'bj' }],
      readouts: [
        { id: 'lp', label: 'λ₊ = 2cosh(βJ)' },
        { id: 'lm', label: 'λ₋ = 2sinh(βJ)' },
        { id: 'ratio', label: 'λ₋ / λ₊ (corr.)' }
      ]
    });

    let bJ = 0.8;
    const chips = addReadoutChips(ui.readoutGrid, [
      { id: 'lp', label: 'λ₊ = 2cosh(βJ)' },
      { id: 'lm', label: 'λ₋ = 2sinh(βJ)' },
      { id: 'ratio', label: 'λ₋ / λ₊' }
    ]);

    function updateReadout() {
      const lp = 2 * Math.cosh(bJ);
      const lm = 2 * Math.sinh(bJ);
      chips.lp.textContent = fmt(lp, 2);
      chips.lm.textContent = fmt(lm, 2);
      chips.ratio.textContent = fmt(lm / lp, 3);
    }

    addSlider(ui.controlsGrid, 'Coupling βJ', 0.1, 2.2, 0.05, bJ, function (v) {
      return fmt(v, 2);
    }, function (v) {
      bJ = v;
      updateReadout();
    });
    updateReadout();

    function render() {
      const fit = fitCanvas(ui.canvas, 265);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      drawBgGrid(ctx, w, h, pal, 32);

      const box = { x: 64, y: 42, w: w - 90, h: h - 92 };
      drawPlotFrame(ctx, box, pal, 'Dimensionless coupling βJ', 'Transfer matrix eigenvalues');

      const maxB = 2.2;
      const maxLam = 2 * Math.cosh(maxB) * 1.08;

      function mapX(b) { return box.x + (b / maxB) * box.w; }
      function mapY(lam) { return box.y + box.h - (lam / maxLam) * box.h; }

      [0.5, 1.0, 1.5, 2.0].forEach(function (b) {
        ctx.fillStyle = pal.textMuted;
        ctx.font = FONT_MONO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(fmt(b, 1), mapX(b), box.y + box.h + 5);
      });

      function drawEig(fn, color) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const b = (i / 60) * maxB;
          const sx = mapX(b);
          const sy = mapY(fn(b));
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      drawEig(function (b) { return 2 * Math.cosh(b); }, pal.cardinal);
      drawEig(function (b) { return 2 * Math.sinh(b); }, pal.blue);

      const mx = mapX(bJ);
      const yp = mapY(2 * Math.cosh(bJ));
      const ym = mapY(2 * Math.sinh(bJ));
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(mx, yp, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.blue;
      ctx.beginPath();
      ctx.arc(mx, ym, 5, 0, Math.PI * 2);
      ctx.fill();

      drawLegendRow(ctx, [
        { label: 'λ₊ = 2cosh(βJ)', color: pal.cardinal, dashed: false },
        { label: 'λ₋ = 2sinh(βJ)', color: pal.blue, dashed: false }
      ], box.x + box.w, 20, pal);
    }

    const stopLoop = api.registerAnimationLoop(render);
    return function cleanup() {
      if (stopLoop) stopLoop();
    };
  });

  /* =========================================================================
   * 8. 2D Ising Lattice + Metropolis Monte Carlo
   * ========================================================================= */
  registerLab('ising-2d-mc', function (mountEl, api) {
    const ui = buildLabShell(mountEl, {
      minHeight: 270,
      sliders: [{ id: 'temp' }],
      readouts: [
        { id: 'tcrit', label: 'T / T<sub>c</sub>' },
        { id: 'mag', label: '|M|' },
        { id: 'phase', label: 'Regime' }
      ]
    });

    const L = 24;
    const spins = new Int8Array(L * L);
    for (let i = 0; i < L * L; i++) spins[i] = 1;
    let tempRatio = 0.85;
    const Tc = 2.269185;

    const chips = addReadoutChips(ui.readoutGrid, [
      { id: 'tcrit', label: 'T / T<sub>c</sub>' },
      { id: 'mag', label: '|M|' },
      { id: 'phase', label: 'Regime' }
    ]);

    addSlider(ui.controlsGrid, 'Temperature T / T<sub>c</sub>', 0.4, 1.8, 0.05, tempRatio, function (v) {
      return fmt(v, 2);
    }, function (v) {
      tempRatio = v;
    });

    function stepMC(sweeps) {
      const beta = 1 / (tempRatio * Tc);
      for (let s = 0; s < sweeps * L * L; s++) {
        const x = Math.floor(Math.random() * L);
        const y = Math.floor(Math.random() * L);
        const idx = y * L + x;
        const nSum =
          spins[y * L + ((x + 1) % L)] +
          spins[y * L + ((x + L - 1) % L)] +
          spins[((y + 1) % L) * L + x] +
          spins[((y + L - 1) % L) * L + x];
        const dE = 2 * spins[idx] * nSum;
        if (dE <= 0 || Math.random() < Math.exp(-beta * dE)) {
          spins[idx] = -spins[idx];
        }
      }
    }

    function render() {
      stepMC(1);
      const fit = fitCanvas(ui.canvas, 270);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      drawBgGrid(ctx, w, h, pal, 32);

      const gridPx = Math.min(w - 48, h - 56);
      const cell = gridPx / L;
      const x0 = (w - gridPx) * 0.5;
      const y0 = 36;

      let mSum = 0;
      for (let y = 0; y < L; y++) {
        for (let x = 0; x < L; x++) {
          const sp = spins[y * L + x];
          mSum += sp;
          ctx.fillStyle = sp > 0 ? pal.cardinal : pal.blue;
          ctx.fillRect(x0 + x * cell, y0 + y * cell, cell - 0.5, cell - 0.5);
        }
      }
      ctx.strokeStyle = pal.axis;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x0, y0, gridPx, gridPx);

      const absM = Math.abs(mSum) / (L * L);
      chips.tcrit.textContent = fmt(tempRatio, 2);
      chips.mag.textContent = fmt(absM, 2);
      chips.phase.textContent = tempRatio < 1 ? 'Ordered (T < Tc)' : 'Disordered (T > Tc)';

      ctx.fillStyle = pal.text;
      ctx.font = FONT_SANS_BOLD;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('24 × 24 Metropolis Spin Lattice', w * 0.5, y0 - 8);
    }

    const stopLoop = api.registerAnimationLoop(render);
    return function cleanup() {
      if (stopLoop) stopLoop();
    };
  });

  /* =========================================================================
   * 9. Density of States: Electrons vs. Phonons vs. Photons
   * ========================================================================= */
  registerLab('kspace-dos', function (mountEl, api) {
    const modes = [
      { id: 'electron', label: 'Free Electrons', disp: 'E = ℏ²k² / (2m)', dos: 'g(E) ∝ √E' },
      { id: 'phonon', label: 'Acoustic Phonons', disp: 'E = ℏ cₛ k', dos: 'g(E) ∝ E²' },
      { id: 'photon', label: 'Cavity Photons', disp: 'E = ℏ c k', dos: 'g(E) ∝ E² (μ = 0)' }
    ];
    let curMode = 'electron';

    const ui = buildLabShell(mountEl, {
      minHeight: 260,
      pills: modes,
      readouts: [
        { id: 'disp', label: 'Dispersion E(k)' },
        { id: 'dos', label: '3D DOS g(E)' }
      ]
    });

    const chips = addReadoutChips(ui.readoutGrid, [
      { id: 'disp', label: 'Dispersion E(k)' },
      { id: 'dos', label: '3D DOS g(E)' }
    ]);

    function setMode(id) {
      curMode = id;
      const m = modes.find(function (x) { return x.id === id; });
      chips.disp.textContent = m.disp;
      chips.dos.textContent = m.dos;
      Array.prototype.forEach.call(ui.pillGroup.children, function (btn) {
        btn.classList.toggle('is-active', btn.dataset.id === id);
      });
    }

    modes.forEach(function (m) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lab-pill';
      btn.dataset.id = m.id;
      btn.textContent = m.label;
      btn.addEventListener('click', function () { setMode(m.id); });
      ui.pillGroup.appendChild(btn);
    });
    setMode('electron');

    function render() {
      const fit = fitCanvas(ui.canvas, 260);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      drawBgGrid(ctx, w, h, pal, 32);

      const gap = 46;
      const pw = (w - 92 - gap) * 0.5;
      const ph = h - 92;
      const b1 = { x: 56, y: 42, w: pw, h: ph };
      const b2 = { x: 56 + pw + gap, y: 42, w: pw, h: ph };

      drawPlotFrame(ctx, b1, pal, 'Wavevector k', 'Energy E(k)');
      drawPlotFrame(ctx, b2, pal, 'Energy E', 'g(E)');

      // Left plot: E(k)
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const u = i / 50;
        const val = curMode === 'electron' ? u * u : u;
        const sx = b1.x + u * b1.w;
        const sy = b1.y + b1.h - val * (b1.h - 14) - 4;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Right plot: g(E)
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const u = i / 50;
        const val = curMode === 'electron' ? Math.sqrt(u) : u * u;
        const sx = b2.x + u * b2.w;
        const sy = b2.y + b2.h - val * (b2.h - 14) - 4;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      ctx.fillStyle = pal.text;
      ctx.font = FONT_SANS_BOLD;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Dispersion', b1.x + b1.w * 0.5, b1.y - 8);
      ctx.fillText('Density of States', b2.x + b2.w * 0.5, b2.y - 8);
    }

    const stopLoop = api.registerAnimationLoop(render);
    return function cleanup() {
      if (stopLoop) stopLoop();
    };
  });

  /* =========================================================================
   * 10. Quantum Occupations: Fermi-Dirac vs Bose-Einstein vs Maxwell-Boltzmann
   * ========================================================================= */
  registerLab('quantum-occupations', function (mountEl, api) {
    const ui = buildLabShell(mountEl, {
      minHeight: 270,
      sliders: [{ id: 'temp' }],
      readouts: [
        { id: 'fdmu', label: 'n<sub>FD</sub>(μ)' },
        { id: 'mbmu', label: 'n<sub>MB</sub>(μ)' }
      ]
    });

    let kBT = 0.25;
    const mu = 1.5;

    const chips = addReadoutChips(ui.readoutGrid, [
      { id: 'fdmu', label: 'n_FD(ε = μ)' },
      { id: 'mbmu', label: 'High-T limit' }
    ]);

    function updateReadout() {
      chips.fdmu.textContent = '0.50';
      chips.mbmu.textContent = kBT > 0.7 ? 'Classical tail' : 'Quantum degenerate';
    }

    addSlider(ui.controlsGrid, 'Thermal energy k<sub>B</sub>T', 0.08, 1.2, 0.02, kBT, function (v) {
      return fmt(v, 2);
    }, function (v) {
      kBT = v;
      updateReadout();
    });
    updateReadout();

    function render() {
      const fit = fitCanvas(ui.canvas, 270);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      drawBgGrid(ctx, w, h, pal, 32);

      const box = { x: 64, y: 42, w: w - 90, h: h - 92 };
      drawPlotFrame(ctx, box, pal, 'Single-particle energy ε (μ = 1.5)', 'Occupation n̄(ε)');

      const maxE = 3.5;
      const maxN = 2.2;
      function mapX(E) { return box.x + (E / maxE) * box.w; }
      function mapY(n) { return box.y + box.h - clamp(n / maxN, 0, 1) * box.h; }

      // Chemical potential vertical guide
      const mux = mapX(mu);
      ctx.save();
      ctx.strokeStyle = pal.axis;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(mux, box.y);
      ctx.lineTo(mux, box.y + box.h);
      ctx.stroke();
      ctx.restore();

      function plotFn(fn, color, dashed, eStart) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = dashed ? 1.8 : 2.5;
        if (dashed) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        let started = false;
        for (let i = 0; i <= 100; i++) {
          const E = eStart + (i / 100) * (maxE - eStart);
          const n = fn(E);
          if (!isFinite(n) || n > maxN) continue;
          const sx = mapX(E);
          const sy = mapY(n);
          if (!started) { ctx.moveTo(sx, sy); started = true; }
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
      }

      plotFn(function (E) { return 1 / (Math.exp((E - mu) / kBT) + 1); }, pal.cardinal, false, 0);
      plotFn(function (E) { return 1 / (Math.exp((E - mu) / kBT) - 1); }, pal.teal, false, mu + 0.05);
      plotFn(function (E) { return Math.exp(-(E - mu) / kBT); }, pal.amber, true, 0);

      drawLegendRow(ctx, [
        { label: 'Fermi–Dirac', color: pal.cardinal, dashed: false },
        { label: 'Bose–Einstein', color: pal.teal, dashed: false },
        { label: 'Maxwell–Boltzmann', color: pal.amber, dashed: true }
      ], box.x + box.w, 20, pal);
    }

    const stopLoop = api.registerAnimationLoop(render);
    return function cleanup() {
      if (stopLoop) stopLoop();
    };
  });
})();
