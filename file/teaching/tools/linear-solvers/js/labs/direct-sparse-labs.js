/* ==========================================================================
   direct-sparse-labs.js
   Interactive HTML5 Canvas Labs for Linear Solvers:
     Overview, Part I (Direct Factorizations & Conditioning),
     and Part II (Sparse Matrices, Fill-In & Reordering).

   Registers 9 labs via window.EduDeck.registerLab(labId, factoryFn):
     1. hero-sparse-krylov
     2. complexity-scaling
     3. lu-pivoting-lab
     4. cholesky-spd-lab
     5. qr-orthog-lab
     6. conditioning-svd-lab
     7. sparse-formats-lab
     8. fill-in-graph-lab
     9. reordering-lab

   Dependencies: window.EduDeck.LabKit, window.LinAlgKernels.
   Strict >= 15px canvas typography floor (LabKit.FONTS.*).
   ========================================================================== */
(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const LK = EduDeck.LabKit;
  const F = LK.FONTS;

  function K() {
    return window.LinAlgKernels;
  }

  function palOf(api) {
    if (api && typeof api.getPalette === 'function') return api.getPalette();
    return EduDeck.getThemePalette ? EduDeck.getThemePalette() : {};
  }

  function lumContrast(fillColor) {
    const rgb = LK.parseColorRgb(fillColor);
    const lin = [rgb.r, rgb.g, rgb.b].map(function (c) {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    const lum = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    const contrastDark = (lum + 0.05) / (0.0046 + 0.05);
    const contrastLight = (0.893 + 0.05) / (lum + 0.05);
    return contrastDark >= contrastLight ? '#0F0E0D' : '#F5F2EB';
  }

  function fmtNum(v, digits) {
    if (!Number.isFinite(v)) return 'N/A';
    const d = digits === undefined ? 2 : digits;
    const clean = Math.abs(v) < 1e-13 ? 0 : v;
    return clean.toFixed(d);
  }

  function fmtSciSafe(v, digits) {
    if (!Number.isFinite(v)) return 'N/A';
    if (Math.abs(v) < 1e-300) return '0';
    const d = digits === undefined ? 1 : digits;
    return v.toExponential(d);
  }

  function fmtCompactCell(v) {
    if (!Number.isFinite(v)) return 'NaN';
    const av = Math.abs(v);
    if (av < 1e-12) return '0';
    if (av >= 1e4 || av < 1e-2) {
      let exp = Math.floor(Math.log10(av));
      let mant = v / Math.pow(10, exp);
      const rounded1 = Math.round(mant * 10) / 10;
      if (Math.abs(rounded1) >= 10) {
        exp += 1;
        mant /= 10;
      }
      const mStr = Math.abs(Math.round(mant) - mant) < 0.05 ? String(Math.round(mant)) : mant.toFixed(1);
      return mStr + 'e' + exp;
    }
    if (av >= 100) return String(Math.round(v));
    if (Math.abs(v - Math.round(v)) < 1e-6) return String(Math.round(v));
    return v.toFixed(1);
  }

  function fmtSuper10(exp) {
    const supMap = {
      '-': '\u207b',
      '.': '\u00b7',
      '0': '\u2070',
      '1': '\u00b9',
      '2': '\u00b2',
      '3': '\u00b3',
      '4': '\u2074',
      '5': '\u2075',
      '6': '\u2076',
      '7': '\u2077',
      '8': '\u2078',
      '9': '\u2079'
    };
    const isInt = Math.abs(exp - Math.round(exp)) < 1e-6;
    const s = isInt ? String(Math.round(exp)) : Number(exp).toFixed(1);
    let out = '10';
    for (let i = 0; i < s.length; i++) {
      out += supMap[s[i]] || s[i];
    }
    return out;
  }

  function fmtBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return 'N/A';
    if (bytes < 1024) return Math.round(bytes) + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    if (bytes < 1024 * 1024 * 1024 * 1024) return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
    return (bytes / (1024 * 1024 * 1024 * 1024)).toFixed(1) + ' TB';
  }

  function fmtBytesTick(exp10) {
    const b = Math.pow(10, exp10);
    if (b < 1e3) return Math.round(b) + 'B';
    if (b < 1e6) return Math.round(b / 1e3) + 'KB';
    if (b < 1e9) return Math.round(b / 1e6) + 'MB';
    if (b < 1e12) return Math.round(b / 1e9) + 'GB';
    return Math.round(b / 1e12) + 'TB';
  }

  function clampLabelPos(x, y, textW, textH, box, pad) {
    const p = pad || 6;
    const cx = LK.clamp(x, box.x + p + textW * 0.5, box.x + box.w - p - textW * 0.5);
    const cy = LK.clamp(y, box.y + p + textH * 0.5, box.y + box.h - p - textH * 0.5);
    return { x: cx, y: cy };
  }

  function drawFitted(ctx, text, x, y, maxW) {
    if (LK && typeof LK.drawFittedText === 'function') {
      return LK.drawFittedText(ctx, text, x, y, maxW);
    }
    const s = String(text || '');
    if (maxW > 0 && ctx.measureText(s).width > maxW) {
      ctx.fillText(s, x, y, maxW);
    } else {
      ctx.fillText(s, x, y);
    }
  }

  function fitStageCanvas(shell, desktopMinH, stackedMinH, stackThreshold) {
    const threshold = stackThreshold || 440;
    const stage = shell && shell.stage;
    const currW = (stage && stage.clientWidth) || (shell && shell.canvas && shell.canvas.clientWidth) || 320;
    const isStacked = currW < threshold;
    const targetMinH = isStacked ? (stackedMinH || 480) : (desktopMinH || 280);
    if (stage && stage.style && stage.style.minHeight !== targetMinH + 'px') {
      stage.style.minHeight = targetMinH + 'px';
    }
    const fit = LK.fitCanvas(shell.canvas, targetMinH);
    return {
      ctx: fit.ctx,
      w: fit.w,
      h: fit.h,
      isStacked: fit.w < threshold
    };
  }

  /* ========================================================================
     LAB 1: hero-sparse-krylov
     Full-bleed ambient interactive sparse 2D lattice matrix spy constellation +
     live Krylov residual decay wave traces behind the hero scrim.
     ======================================================================== */
  EduDeck.registerLab('hero-sparse-krylov', function (mountEl, api) {
    mountEl.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.cursor = 'default';
    mountEl.appendChild(canvas);

    /* Real 2D 7x7 lattice sparse matrix + exact symbolic elimination */
    const ker = K();
    const gridN = 7;
    const grid = ker.buildGrid2DGraph(gridN, gridN, 5);
    const N = grid.n;
    const natPerm = ker.orderNatural(N);
    const elim = ker.symbolicElimination(grid, natPerm);

    /* Real Krylov convergence traces on a 9x9 symmetric banded 2D lattice matrix */
    const sys = ker.buildNonsymBanded2D(9, 9, 0);
    const pcSsor = ker.buildSSORPC(sys.csr, 1.35);
    const sdRes = ker.solveSteepestDescent(sys.csr, sys.b, { maxIter: 44, tol: 1e-12 }).residuals;
    const cgRes = ker.solveCG(sys.csr, sys.b, { maxIter: 44, tol: 1e-12 }).residuals;
    const pcgRes = ker.solveCG(sys.csr, sys.b, { maxIter: 44, tol: 1e-12, precond: pcSsor }).residuals;

    /* Index neighbors per node for radiating elimination links */
    const elimSteps = elim.steps;
    const state = {
      w: 0,
      h: 0,
      ctx: null,
      pointerActive: false,
      ptrX: 0.68,
      ptrY: 0.48,
      smoothX: 0.68,
      smoothY: 0.48,
      time: 0,
      visible: true
    };

    function resize() {
      const fitted = LK.fitCanvas(canvas, 360);
      state.ctx = fitted.ctx;
      state.w = fitted.w;
      state.h = fitted.h;
    }

    const slideEl = mountEl.closest('.slide') || mountEl;
    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      state.ptrX = LK.clamp((e.clientX - rect.left) / rect.width, 0, 1);
      state.ptrY = LK.clamp((e.clientY - rect.top) / rect.height, 0, 1);
      state.pointerActive = true;
    }
    function onPointerLeave() {
      state.pointerActive = false;
    }
    slideEl.addEventListener('pointermove', onPointerMove, { passive: true });
    slideEl.addEventListener('pointerleave', onPointerLeave, { passive: true });

    function draw(pal) {
      const p = pal || palOf(api);
      const ctx = state.ctx;
      const w = state.w;
      const h = state.h;
      if (!ctx || w < 10 || h < 10) return;

      const isLight = p.theme === 'light';
      ctx.save();
      ctx.fillStyle = p.bg || '#141413';
      ctx.fillRect(0, 0, w, h);

      /* Subtle architectural drafting grid */
      const gridStep = Math.max(36, Math.round(Math.min(w, h) / 14));
      ctx.strokeStyle = p.grid || 'rgba(236, 232, 224, 0.05)';
      ctx.lineWidth = 1;
      for (let gx = gridStep; gx < w; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx + 0.5, 0);
        ctx.lineTo(gx + 0.5, h);
        ctx.stroke();
      }
      for (let gy = gridStep; gy < h; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy + 0.5);
        ctx.lineTo(w, gy + 0.5);
        ctx.stroke();
      }

      /* Matrix spy constellation box on right two-thirds */
      const side = Math.min(w * 0.52, h * 0.78);
      const bx = Math.round(w * 0.42 + (w * 0.54 - side) * 0.5);
      const by = Math.round((h - side) * 0.47);
      const cell = side / N;

      /* Determine active focal index from pointer or gentle ambient orbit */
      const px = state.smoothX * w;
      const py = state.smoothY * h;
      let focusIdx;
      if (state.pointerActive && px >= bx - 40 && px <= bx + side + 40 && py >= by - 40 && py <= by + side + 40) {
        const ci = Math.floor((px - bx) / cell);
        const ri = Math.floor((py - by) / cell);
        focusIdx = LK.clamp(Math.round(0.5 * (ci + ri)), 0, N - 1);
      } else {
        const wave = 0.5 + 0.42 * Math.sin(state.time * 0.42);
        focusIdx = LK.clamp(Math.floor(wave * (N - 1)), 0, N - 1);
      }

      /* Subtle architectural plate frame */
      ctx.fillStyle = LK.withAlpha(p.surface || '#1C1C1A', isLight ? 0.55 : 0.42);
      ctx.fillRect(bx, by, side, side);
      ctx.strokeStyle = LK.withAlpha(p.borderStrong || p.axis, isLight ? 0.55 : 0.45);
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, side - 1, side - 1);

      /* Subtle block-row separators matching 7x7 lattice block rows */
      ctx.strokeStyle = LK.withAlpha(p.border || p.axis, isLight ? 0.35 : 0.25);
      ctx.setLineDash([3, 4]);
      for (let blk = gridN; blk < N; blk += gridN) {
        const pos = blk * cell;
        ctx.beginPath();
        ctx.moveTo(bx + pos, by);
        ctx.lineTo(bx + pos, by + side);
        ctx.moveTo(bx, by + pos);
        ctx.lineTo(bx + side, by + pos);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      /* Illuminated row & column band for focusIdx */
      const bandAlpha = isLight ? 0.14 : 0.16;
      ctx.fillStyle = LK.withAlpha(p.amber || '#D49B38', bandAlpha);
      ctx.fillRect(bx, by + focusIdx * cell, side, cell);
      ctx.fillRect(bx + focusIdx * cell, by, cell, side);

      /* Draw accumulated banded fill-in constellation softly */
      const dotR = Math.max(1.8, cell * 0.42);
      const fillDot = Math.max(1.5, cell * 0.34);
      const fillEdges = elim.fillEdges;
      for (let i = 0; i < fillEdges.length; i++) {
        const a = fillEdges[i][0];
        const b = fillEdges[i][1];
        const dist = Math.min(Math.abs(a - focusIdx), Math.abs(b - focusIdx));
        const glow = Math.exp(-dist * 0.22);
        const alpha = (isLight ? 0.14 : 0.16) + glow * (isLight ? 0.48 : 0.55);
        ctx.fillStyle = LK.withAlpha(p.cardinal || '#D14D41', alpha);
        ctx.fillRect(bx + (b + 0.5) * cell - fillDot, by + (a + 0.5) * cell - fillDot, fillDot * 2, fillDot * 2);
        ctx.fillRect(bx + (a + 0.5) * cell - fillDot, by + (b + 0.5) * cell - fillDot, fillDot * 2, fillDot * 2);
      }

      /* Draw original sparse banded spy constellation (diagonal + off-diagonal bands) */
      for (let d = 0; d < N; d++) {
        const near = Math.abs(d - focusIdx) <= 2;
        ctx.fillStyle = LK.withAlpha(p.teal || '#52A391', near ? 0.92 : (isLight ? 0.58 : 0.62));
        ctx.fillRect(bx + (d + 0.5) * cell - dotR, by + (d + 0.5) * cell - dotR, dotR * 2, dotR * 2);
      }
      const origEdges = elim.origEdges;
      for (let i = 0; i < origEdges.length; i++) {
        const a = origEdges[i][0];
        const b = origEdges[i][1];
        const onRow = a === focusIdx || b === focusIdx;
        ctx.fillStyle = onRow
          ? (p.amber || '#D49B38')
          : LK.withAlpha(p.blue || '#6B96C2', isLight ? 0.58 : 0.64);
        const rSz = onRow ? dotR * 1.15 : dotR * 0.92;
        ctx.fillRect(bx + (b + 0.5) * cell - rSz, by + (a + 0.5) * cell - rSz, rSz * 2, rSz * 2);
        ctx.fillRect(bx + (a + 0.5) * cell - rSz, by + (b + 0.5) * cell - rSz, rSz * 2, rSz * 2);
      }

      /* Radiating elimination fill-in links from focusIdx */
      const stepInfo = elimSteps[focusIdx];
      if (stepInfo) {
        const pCx = bx + (focusIdx + 0.5) * cell;
        const pCy = by + (focusIdx + 0.5) * cell;

        /* Active pivot ring */
        ctx.strokeStyle = p.amber || '#D49B38';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + focusIdx * cell, by + focusIdx * cell, cell, cell);

        /* Radiate crisp arcs to active neighbors and newly formed fill-in clique entries */
        const added = stepInfo.addedEdges || [];
        const nbrs = stepInfo.neighbors || [];
        ctx.strokeStyle = LK.withAlpha(p.amber || '#D49B38', isLight ? 0.65 : 0.72);
        ctx.lineWidth = 1.25;
        for (let ni = 0; ni < nbrs.length; ni++) {
          const nb = nbrs[ni];
          const tx = bx + (nb + 0.5) * cell;
          const ty = by + (focusIdx + 0.5) * cell;
          ctx.beginPath();
          ctx.moveTo(pCx, pCy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
        ctx.strokeStyle = LK.withAlpha(p.cardinal || '#D14D41', isLight ? 0.68 : 0.78);
        ctx.lineWidth = 1.3;
        for (let ai = 0; ai < Math.min(added.length, 24); ai++) {
          const e = added[ai];
          const fx = bx + (e[1] + 0.5) * cell;
          const fy = by + (e[0] + 0.5) * cell;
          ctx.beginPath();
          ctx.moveTo(pCx, pCy);
          ctx.quadraticCurveTo(fx, pCy, fx, fy);
          ctx.stroke();
          ctx.fillStyle = p.cardinal || '#D14D41';
          ctx.beginPath();
          ctx.arc(fx, fy, Math.max(2.2, cell * 0.34), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      /* Subtle animated Krylov residual decay wave traces overlaid across right two-thirds */
      const waveRect = {
        x: w * 0.34,
        y: h * 0.56,
        w: w * 0.62,
        h: h * 0.36
      };
      const traces = [
        { vals: sdRes, color: p.cardinal || '#D14D41', phase: 0.0, lw: 1.9, alpha: isLight ? 0.58 : 0.66 },
        { vals: cgRes, color: p.teal || '#52A391', phase: 0.35, lw: 2.1, alpha: isLight ? 0.68 : 0.76 },
        { vals: pcgRes, color: p.amber || '#D49B38', phase: 0.7, lw: 2.0, alpha: isLight ? 0.66 : 0.74 }
      ];
      const maxSteps = 44;
      const perturb = (state.smoothY - 0.5) * 0.65;

      traces.forEach(function (tr) {
        const vals = tr.vals;
        if (!vals || vals.length < 2) return;
        ctx.save();
        ctx.strokeStyle = LK.withAlpha(tr.color, tr.alpha);
        ctx.lineWidth = tr.lw;
        ctx.beginPath();
        let lastX = waveRect.x;
        let lastY = waveRect.y;
        const pts = [];
        for (let i = 0; i < vals.length; i++) {
          const fracX = i / maxSteps;
          const logR = Math.log10(Math.max(vals[i], 1e-12));
          /* Map logR in [-12, 0] smoothly into waveRect with subtle gentle breathing */
          const shimmer = 0.09 * Math.sin(state.time * 1.3 + i * 0.28 + tr.phase * 6.28);
          const normY = LK.clamp((0 - (logR + perturb * (1 - fracX) + shimmer)) / 12, 0, 1);
          const vx = waveRect.x + fracX * waveRect.w;
          const vy = waveRect.y + normY * waveRect.h;
          pts.push({ x: vx, y: vy });
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
          lastX = vx;
          lastY = vy;
        }
        ctx.stroke();

        /* Traveling pulse marker along the real Krylov trajectory */
        const prog = ((state.time * 0.16 + tr.phase) % 1);
        const fIdx = prog * (pts.length - 1);
        const i0 = Math.floor(fIdx);
        const i1 = Math.min(pts.length - 1, i0 + 1);
        const u = fIdx - i0;
        const hx = LK.lerp(pts[i0].x, pts[i1].x, u);
        const hy = LK.lerp(pts[i0].y, pts[i1].y, u);

        ctx.fillStyle = LK.withAlpha(tr.color, 0.24);
        ctx.beginPath();
        ctx.arc(hx, hy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = tr.color;
        ctx.beginPath();
        ctx.arc(hx, hy, 3.2, 0, Math.PI * 2);
        ctx.fill();

        /* Terminal anchor dot */
        ctx.fillStyle = LK.withAlpha(tr.color, 0.55);
        ctx.beginPath();
        ctx.arc(lastX, lastY, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();
    }

    resize();
    draw(palOf(api));

    const stopLoop = api.registerAnimationLoop(function (dt) {
      if (!state.visible) return;
      state.time += dt;
      const targetX = state.pointerActive ? state.ptrX : (0.64 + 0.14 * Math.cos(state.time * 0.35));
      const targetY = state.pointerActive ? state.ptrY : (0.48 + 0.16 * Math.sin(state.time * 0.27));
      const rate = Math.min(1, dt * 6.5);
      state.smoothX += (targetX - state.smoothX) * rate;
      state.smoothY += (targetY - state.smoothY) * rate;
      draw(palOf(api));
    });

    return {
      onResize: function () {
        resize();
        draw(palOf(api));
      },
      onThemeChange: function (pal) {
        draw(pal);
      },
      onSlideEnter: function () {
        state.visible = true;
        resize();
        draw(palOf(api));
      },
      onSlideLeave: function () {
        state.visible = false;
      },
      destroy: function () {
        if (typeof stopLoop === 'function') stopLoop();
        slideEl.removeEventListener('pointermove', onPointerMove);
        slideEl.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  });

  /* ========================================================================
     LAB 2: complexity-scaling
     Interactive log-log asymptotic FLOP & RAM scaling comparison:
     Dense LU, 2D Sparse Direct, 3D Sparse Direct, Unpreconditioned CG, GAMG.
     ======================================================================== */
  EduDeck.registerLab('complexity-scaling', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 280,
      ariaLabel: 'Solver complexity log-log scaling chart'
    });

    const state = {
      dim: 2,
      metric: 'flops',
      logN: 4.0,
      plotInfo: null,
      dragging: false
    };

    const dimCtrl = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Sparsity Graph',
      value: 2,
      options: [
        { value: 2, label: '2D Graph' },
        { value: 3, label: '3D Graph' }
      ],
      onChange: function (v) {
        state.dim = v;
        render();
      }
    });

    const metricCtrl = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Scaling Metric',
      value: 'flops',
      options: [
        { value: 'flops', label: 'FLOPs' },
        { value: 'ram', label: 'Memory' }
      ],
      onChange: function (v) {
        state.metric = v;
        render();
      }
    });

    const nSlider = LK.addSlider(shell.toolbar, {
      label: 'log\u2081\u2080(n)',
      min: 2.0,
      max: 6.0,
      step: 0.1,
      value: 4.0,
      width: 155,
      format: function (v) {
        return v.toFixed(1);
      },
      onInput: function (v) {
        state.logN = v;
        render();
      }
    });

    /* Textbook asymptotic cost models (double precision 8B + int32 4B) */
    function evalCosts(n, dim) {
      const nnzRow = dim === 2 ? 5 : 7;
      const denseFlops = (2 / 3) * Math.pow(n, 3);
      const denseRam = 8 * n * n;

      const sp2dFlops = 10 * Math.pow(n, 1.5);
      const sp2dRam = 12 * 3.8 * n * Math.max(1, Math.log2(n));

      const sp3dFlops = 12 * n * n;
      const sp3dRam = 12 * 4.5 * Math.pow(n, 4 / 3);

      /* Unpreconditioned CG: O(n^(1/d)) iterations * O(nnz) flops/iter */
      const cgIters = 2.4 * Math.pow(n, 1 / dim);
      const cgFlops = cgIters * (2 * nnzRow + 10) * n;
      const cgRam = (12 * nnzRow + 32) * n;

      /* Multigrid / GAMG: ~12 V-cycles independent of dimension n */
      const mgFlops = 480 * n;
      const mgRam = (16 * nnzRow + 48) * n;

      return {
        dense: { flops: denseFlops, ram: denseRam },
        sp2d: { flops: sp2dFlops, ram: sp2dRam },
        sp3d: { flops: sp3dFlops, ram: sp3dRam },
        cg: { flops: cgFlops, ram: cgRam },
        mg: { flops: mgFlops, ram: mgRam }
      };
    }

    const xs = [];
    for (let lv = 2.0; lv <= 6.0001; lv += 0.1) {
      xs.push(Number(lv.toFixed(2)));
    }

    function updateReadout() {
      const n = Math.pow(10, state.logN);
      const c = evalCosts(n, state.dim);
      const spCur = state.dim === 2 ? c.sp2d : c.sp3d;
      const fmtVal = function (obj) {
        return state.metric === 'ram' ? fmtBytes(obj.ram) : fmtSciSafe(obj.flops, 1);
      };
      shell.setReadout([
        { key: 'Dense LU', val: fmtVal(c.dense) },
        { key: state.dim + 'D Sparse ND', val: fmtVal(spCur) },
        { key: 'Multigrid O(n)', val: fmtVal(c.mg) }
      ]);
    }

    function draw(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 280);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 40 || h < 40) return;

      LK.clearCanvas(ctx, w, h, p);

      const isRam = state.metric === 'ram';
      const field = isRam ? 'ram' : 'flops';

      const seriesDense = [];
      const seriesSp3d = [];
      const seriesSp2d = [];
      const seriesCg = [];
      const seriesMg = [];

      for (let i = 0; i < xs.length; i++) {
        const n = Math.pow(10, xs[i]);
        const c = evalCosts(n, state.dim);
        seriesDense.push(c.dense[field]);
        seriesSp3d.push(c.sp3d[field]);
        seriesSp2d.push(c.sp2d[field]);
        seriesCg.push(c.cg[field]);
        seriesMg.push(c.mg[field]);
      }

      const activeIdx = LK.clamp(Math.round((state.logN - 2.0) / 0.1), 0, xs.length - 1);
      const cgExpStr = state.dim === 2 ? 'n\u00b9\u00b7\u2075' : 'n\u00b9\u00b7\u00b3\u00b3';

      const series = [
        {
          label: 'Dense LU (n\u00b3)',
          xs: xs,
          values: seriesDense,
          color: p.cardinal || '#D14D41',
          lw: 2.4,
          activeIndex: activeIdx
        },
        {
          label: '3D Sparse (n\u00b2)',
          xs: xs,
          values: seriesSp3d,
          color: p.amber || '#D49B38',
          lw: state.dim === 3 ? 2.6 : 1.6,
          dash: state.dim === 3 ? null : [6, 4],
          activeIndex: activeIdx
        },
        {
          label: '2D Sparse (n\u00b9\u00b7\u2075)',
          xs: xs,
          values: seriesSp2d,
          color: p.blue || '#6B96C2',
          lw: state.dim === 2 ? 2.6 : 1.6,
          dash: state.dim === 2 ? null : [6, 4],
          activeIndex: activeIdx
        },
        {
          label: 'CG (' + cgExpStr + ')',
          xs: xs,
          values: seriesCg,
          color: p.inkStrong || p.text || '#F5F2EB',
          lw: 2.1,
          dash: [3, 3],
          activeIndex: activeIdx
        },
        {
          label: 'Multigrid (n)',
          xs: xs,
          values: seriesMg,
          color: p.teal || '#52A391',
          lw: 2.6,
          activeIndex: activeIdx
        }
      ];

      if (isRam) {
        series[0].label = 'Dense LU (n\u00b2)';
        series[1].label = '3D Sparse (n\u2074\u2044\u00b3)';
        series[2].label = '2D Sparse (n log n)';
        series[3].label = 'CG (O(n))';
        series[4].label = 'Multigrid (O(n))';
      }

      const plot = LK.drawLogPlot(ctx, { x: 12, y: 10, w: w - 24, h: h - 20 }, series, p, {
        title: isRam
          ? ('Memory Scaling (' + state.dim + 'D Graph)')
          : ('Asymptotic Work Scaling (' + state.dim + 'D Graph)'),
        xMin: 2,
        xMax: 6,
        xInt: true,
        xLabel: 'Unknowns n',
        yLabel: isRam ? 'Storage' : 'FLOPs',
        yMinExp: isRam ? 3 : 4,
        yMaxExp: isRam ? 13 : 18,
        legendPos: 'top',
        xFormat: function (v) { return fmtSuper10(v); },
        yTickFormat: isRam ? fmtBytesTick : function (e) { return fmtSuper10(e); },
        tol: isRam ? 64e9 : 1e12,
        tolLabel: isRam ? '64 GB RAM' : '1 TFLOP',
        tolLabelAlign: 'left',
        tolLabelPos: isRam ? 'below' : 'above'
      });

      state.plotInfo = plot;

      /* Vertical hairline cursor at current log10(n) */
      if (plot && plot.plotRect) {
        const pr = plot.plotRect;
        const cx = plot.toX(state.logN);
        ctx.save();
        ctx.strokeStyle = LK.withAlpha(p.inkStrong || p.text, 0.55);
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(cx, pr.y);
        ctx.lineTo(cx, pr.y + pr.h);
        ctx.stroke();
        ctx.setLineDash([]);

        /* Crisp n tag at top of hairline */
        const nTag = 'n=' + fmtSuper10(state.logN);
        ctx.font = F.mono;
        const tagW = ctx.measureText(nTag).width + 12;
        const tagX = LK.clamp(cx - tagW * 0.5, pr.x + 4, pr.x + pr.w - tagW - 4);
        const tagY = pr.y + 6;
        ctx.fillStyle = LK.withAlpha(p.canvasBg || p.bg, 0.92);
        ctx.strokeStyle = p.borderStrong || p.axis;
        ctx.lineWidth = 1;
        ctx.fillRect(tagX, tagY, tagW, 22);
        ctx.strokeRect(tagX + 0.5, tagY + 0.5, tagW - 1, 21);
        ctx.fillStyle = p.inkStrong || p.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(nTag, tagX + tagW * 0.5, tagY + 11);
        ctx.restore();
      }
    }

    function scrubFromPointer(e) {
      if (!state.plotInfo || !state.plotInfo.plotRect) return;
      const rect = shell.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const pr = state.plotInfo.plotRect;
      const frac = LK.clamp((px - pr.x) / Math.max(1, pr.w), 0, 1);
      const nextLog = Math.round((2.0 + frac * 4.0) * 10) / 10;
      if (Math.abs(nextLog - state.logN) > 1e-6) {
        state.logN = nextLog;
        nSlider.setValue(nextLog, true);
        render();
      }
    }

    shell.canvas.addEventListener('pointerdown', function (e) {
      state.dragging = true;
      shell.canvas.setPointerCapture && shell.canvas.setPointerCapture(e.pointerId);
      scrubFromPointer(e);
    });
    shell.canvas.addEventListener('pointermove', function (e) {
      if (state.dragging) scrubFromPointer(e);
    });
    shell.canvas.addEventListener('pointerup', function () { state.dragging = false; });
    shell.canvas.addEventListener('pointercancel', function () { state.dragging = false; });

    function render(pal) {
      updateReadout();
      draw(pal);
    }

    render(palOf(api));

    return {
      onResize: function () { draw(palOf(api)); },
      onThemeChange: function (pal) { draw(pal); },
      onSlideEnter: function () { render(palOf(api)); },
      _controls: { dimCtrl: dimCtrl, metricCtrl: metricCtrl, nSlider: nSlider }
    };
  });

  /* ========================================================================
     LAB 3: lu-pivoting-lab
     Real step-by-step Gaussian elimination lab via LinAlgKernels.luFactorSteps.
     Dual side-by-side L and U heatmaps with pivot, multiplier & swap highlights.
     ======================================================================== */
  EduDeck.registerLab('lu-pivoting-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 280,
      ariaLabel: 'Step-by-step LU Gaussian elimination heatmaps'
    });

    const state = {
      preset: 'small-pivot-6',
      pivot: true,
      stepK: 1,
      result: null,
      baseA: null
    };

    const presetSel = LK.addSelect(shell.toolbar, {
      label: 'Matrix',
      value: 'small-pivot-6',
      options: [
        { value: 'small-pivot-6', label: 'Tiny \u03b5=1e-6' },
        { value: 'small-pivot-10', label: 'Tiny \u03b5=1e-10' },
        { value: 'wilkinson', label: 'Wilkinson 5\u00d75' },
        { value: 'well-cond', label: 'Diag Dom.' }
      ],
      onChange: function (val) {
        state.preset = val;
        state.stepK = val === 'wilkinson' ? 4 : 1;
        stepSlider.setValue(state.stepK, true);
        recomputeAndRender();
      }
    });

    const pivotSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Pivoting Mode',
      value: 'partial',
      options: [
        { value: 'partial', label: 'PA = LU' },
        { value: 'none', label: 'No Pivot' }
      ],
      onChange: function (val) {
        state.pivot = val === 'partial';
        recomputeAndRender();
      }
    });

    const stepSlider = LK.addSlider(shell.toolbar, {
      label: 'Step k',
      min: 0,
      max: 4,
      step: 1,
      value: 1,
      width: 145,
      format: function (v) { return Math.round(v) + '/4'; },
      onInput: function (v) {
        state.stepK = Math.round(v);
        render();
      }
    });

    function buildMatrix() {
      if (state.preset === 'small-pivot-6' || state.preset === 'small-pivot-10') {
        const eps = state.preset === 'small-pivot-10' ? 1e-10 : 1e-6;
        return [
          [eps, 1.0, 2.0, -1.0, 0.5],
          [1.0, 1.0, 1.0, 2.0, -1.0],
          [2.0, -1.0, 3.0, 1.0, 1.5],
          [-1.0, 2.0, 1.0, 4.0, -0.5],
          [0.5, -1.0, 1.5, -0.5, 3.0]
        ];
      }
      if (state.preset === 'wilkinson') {
        return [
          [1, 0, 0, 0, 1],
          [-1, 1, 0, 0, 1],
          [-1, -1, 1, 0, 1],
          [-1, -1, -1, 1, 1],
          [-1, -1, -1, -1, 1]
        ];
      }
      return [
        [4.2, -1.1, 0.4, -0.2, 0.1],
        [-1.0, 4.5, -1.2, 0.3, -0.1],
        [0.5, -1.0, 4.8, -1.1, 0.4],
        [-0.2, 0.4, -1.1, 4.4, -1.0],
        [0.1, -0.2, 0.3, -0.9, 4.1]
      ];
    }

    function recompute() {
      state.baseA = buildMatrix();
      state.result = K().luFactorSteps(state.baseA, { pivot: state.pivot, tol: 1e-14 });
    }

    function getSnapshot() {
      const res = state.result;
      const n = state.baseA.length;
      if (state.stepK === 0 || !res.steps.length) {
        const I = [];
        const P0 = [];
        for (let i = 0; i < n; i++) {
          const row = new Array(n).fill(0);
          row[i] = 1;
          I.push(row);
          P0.push(i);
        }
        return {
          L: I,
          U: state.baseA,
          P: P0,
          activeCol: -1,
          pivotRow: 0,
          pivotVal: state.baseA[0][0],
          swapped: false,
          growthFactor: 1,
          breakdown: false
        };
      }
      const idx = Math.min(state.stepK - 1, res.steps.length - 1);
      const st = res.steps[idx];
      return {
        L: st.L,
        U: st.U,
        P: st.P,
        activeCol: st.k,
        pivotRow: st.pivotRow,
        pivotVal: st.pivotVal,
        swapped: st.swapped,
        growthFactor: st.growthFactor,
        breakdown: st.breakdown
      };
    }

    function drawFactorGrid(ctx, rect, M, pal, opts) {
      const n = M.length;
      const titleH = 26;
      const rowPad = opts.rowPad !== undefined ? opts.rowPad : (opts.rowLabels ? 52 : 8);
      const availW = Math.max(40, rect.w - rowPad - 8);
      const availH = Math.max(40, rect.h - titleH - 26);
      const cell = Math.min(availW / n, availH / n);
      const gridW = cell * n;
      const gridH = cell * n;
      const bx = Math.round(rect.x + rowPad + (availW - gridW) * 0.5);
      const by = Math.round(rect.y + titleH + (availH - gridH) * 0.5);

      ctx.save();
      /* Title */
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong || pal.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFitted(ctx, opts.title, bx + gridW * 0.5, rect.y + 4, rect.w - 8);

      /* Robust log-compressed magnitude scale so large growth still displays color detail */
      let maxAbs = 0;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const av = Math.abs(M[r][c]);
          if (Number.isFinite(av) && av > maxAbs) maxAbs = av;
        }
      }
      const logMax = Math.log10(1 + Math.max(maxAbs, 1));

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const v = M[r][c];
          const av = Math.abs(v);
          const cx = bx + c * cell;
          const cy = by + r * cell;
          const isBlank = opts.isL ? (c > r) : (av < 1e-12 && c <= opts.activeCol && r > c);

          let fill;
          if (isBlank || av < 1e-12) {
            fill = pal.surface || '#1C1C1A';
          } else if (opts.isL) {
            if (r === c) {
              fill = LK.mixRgb(pal.surface || '#1C1C1A', pal.teal || '#52A391', 0.25);
            } else {
              const t = LK.clamp(Math.log10(1 + av) / Math.max(logMax, 0.5), 0.12, 1);
              const baseCol = av > 10 ? (pal.cardinal || '#D14D41') : (pal.teal || '#52A391');
              fill = LK.mixRgb(pal.surface || '#1C1C1A', baseCol, 0.15 + 0.78 * t);
            }
          } else {
            const t = LK.clamp(Math.log10(1 + av) / Math.max(logMax, 0.5), 0.08, 1);
            const target = v >= 0 ? (pal.blue || '#6B96C2') : (pal.cardinal || '#D14D41');
            fill = LK.mixRgb(pal.surface || '#1C1C1A', target, 0.12 + 0.72 * t);
          }

          /* Active pivot cell tint in U */
          if (!opts.isL && opts.activeCol >= 0 && r === opts.activeCol && c === opts.activeCol) {
            fill = LK.mixRgb(fill, pal.amber || '#D49B38', 0.42);
          }

          ctx.fillStyle = fill;
          ctx.fillRect(cx, cy, cell, cell);

          /* Eliminated column subtle cardinal wash in U */
          if (!opts.isL && opts.activeCol >= 0 && c === opts.activeCol && r > opts.activeCol) {
            ctx.fillStyle = LK.withAlpha(pal.cardinal || '#D14D41', 0.14);
            ctx.fillRect(cx, cy, cell, cell);
          }

          /* Numeric text (strictly 15px mono, guarded against cell overflow) */
          if (!isBlank && cell >= 30) {
            const txt = fmtCompactCell(v);
            ctx.font = F.mono;
            if (ctx.measureText(txt).width <= cell - 4) {
              ctx.fillStyle = av < 1e-12 ? (pal.textMuted || '#9E988C') : lumContrast(fill);
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(txt, cx + cell * 0.5, cy + cell * 0.5);
            }
          }
        }
      }

      /* Interior grid lines */
      ctx.strokeStyle = pal.border || 'rgba(236, 232, 224, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i < n; i++) {
        const px = Math.round(bx + i * cell) + 0.5;
        const py = Math.round(by + i * cell) + 0.5;
        ctx.beginPath();
        ctx.moveTo(px, by);
        ctx.lineTo(px, by + gridH);
        ctx.moveTo(bx, py);
        ctx.lineTo(bx + gridW, py);
        ctx.stroke();
      }

      /* Active elimination highlight boxes */
      if (opts.activeCol >= 0 && opts.activeCol < n) {
        const k = opts.activeCol;
        if (opts.isL) {
          /* Multipliers stored in column k below diagonal */
          if (k + 1 < n) {
            ctx.strokeStyle = pal.cardinal || '#D14D41';
            ctx.lineWidth = 2.2;
            ctx.strokeRect(bx + k * cell + 1, by + (k + 1) * cell + 1, cell - 2, (n - k - 1) * cell - 2);
          }
        } else {
          /* Active pivot cell */
          ctx.strokeStyle = pal.amber || '#D49B38';
          ctx.lineWidth = 2.6;
          ctx.strokeRect(bx + k * cell + 1, by + k * cell + 1, cell - 2, cell - 2);
          /* Eliminated column below pivot */
          if (k + 1 < n) {
            ctx.strokeStyle = pal.cardinal || '#D14D41';
            ctx.lineWidth = 2.0;
            ctx.strokeRect(bx + k * cell + 1, by + (k + 1) * cell + 1, cell - 2, (n - k - 1) * cell - 2);
          }
        }
      }

      /* Outer 4-sided border */
      ctx.strokeStyle = pal.borderStrong || pal.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, gridW - 1, gridH - 1);

      /* Row permutation labels on left of U */
      if (opts.rowLabels) {
        ctx.font = F.mono;
        let maxRowLblW = 0;
        for (let r = 0; r < n; r++) {
          const tw = ctx.measureText('r' + opts.rowLabels[r]).width;
          if (tw > maxRowLblW) maxRowLblW = tw;
        }
        const labelRightX = bx - 8;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        for (let r = 0; r < n; r++) {
          const isSwapRow = opts.swapped && (r === opts.activeCol || r === opts.pivotRow);
          ctx.fillStyle = isSwapRow ? (pal.amber || '#D49B38') : (pal.textMuted || '#9E988C');
          ctx.fillText('r' + opts.rowLabels[r], labelRightX, by + (r + 0.5) * cell);
        }
        /* Swap bracket placed 14px left of the r0..r4 text column so it never crosses r1 */
        if (opts.swapped && opts.activeCol >= 0 && opts.pivotRow !== opts.activeCol) {
          const y1 = by + (opts.activeCol + 0.5) * cell;
          const y2 = by + (opts.pivotRow + 0.5) * cell;
          const labelLeftX = labelRightX - maxRowLblW;
          const sx = Math.round(labelLeftX - 14);
          const legEnd = Math.round(labelLeftX - 7);
          ctx.strokeStyle = pal.amber || '#D49B38';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(legEnd, y1);
          ctx.lineTo(sx, y1);
          ctx.lineTo(sx, y2);
          ctx.lineTo(legEnd, y2);
          ctx.stroke();
        }
      }

      /* Footer legend / swap caption */
      if (opts.caption) {
        ctx.font = F.mono;
        ctx.fillStyle = opts.captionColor || (pal.textMuted || '#9E988C');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        drawFitted(ctx, opts.caption, bx + gridW * 0.5, by + gridH + 6, rect.w - 8);
      }

      ctx.restore();
    }

    function updateReadout() {
      const res = state.result;
      const snap = getSnapshot();
      const rho = state.stepK === 4 ? res.growthFactor : snap.growthFactor;
      let statusChip;
      if (res.breakdown && (state.stepK === 0 ? false : (snap.breakdown || state.stepK > res.breakdownStep))) {
        statusChip = { status: 'danger', val: 'Breakdown' };
      } else if (res.growthFactor >= 100 && !state.pivot) {
        statusChip = { status: 'warn', val: 'Large Growth' };
      } else if (rho >= 100) {
        statusChip = { status: 'warn', val: 'Large Growth' };
      } else {
        statusChip = { status: 'safe', val: 'OK' };
      }

      shell.setReadout([
        { key: 'Growth \u03c1', val: rho >= 1e3 ? fmtSciSafe(rho, 1) : fmtNum(rho, 2) },
        { key: '||PA\u2212LU||/||A||', val: fmtSciSafe(res.backwardError, 1) },
        statusChip
      ]);
    }

    function draw(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 290);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 40 || h < 40) return;

      LK.clearCanvas(ctx, w, h, p);

      const snap = getSnapshot();
      ctx.save();
      ctx.font = F.mono;
      const rLblW = Math.max(20, Math.ceil(ctx.measureText('r4').width));
      ctx.restore();
      const rowPadU = rLblW + 30;
      const extraRowSpace = rowPadU - 8;
      const gap = w < 540 ? 14 : 24;
      const padX = w < 540 ? 8 : 14;
      const baseW = Math.max(120, (w - padX * 2 - gap - extraRowSpace) * 0.5);
      const leftRect = { x: padX, y: 10, w: baseW, h: h - 20 };
      const rightRect = { x: padX + baseW + gap, y: 10, w: baseW + extraRowSpace, h: h - 20 };

      const lCap = snap.activeCol >= 0
        ? ('Multipliers col ' + snap.activeCol)
        : 'Initial L = I';
      const uCap = snap.swapped
        ? ('Swap r' + snap.activeCol + ' \u2194 r' + snap.pivotRow)
        : (snap.activeCol >= 0 ? ('Pivot u(' + snap.activeCol + ',' + snap.activeCol + ')') : 'Initial U = A');

      drawFactorGrid(ctx, leftRect, snap.L, p, {
        title: 'Lower Factor L',
        isL: true,
        activeCol: snap.activeCol,
        caption: lCap
      });

      drawFactorGrid(ctx, rightRect, snap.U, p, {
        title: state.pivot ? 'Upper U (PA = LU)' : 'Upper U (A = LU)',
        isL: false,
        activeCol: snap.activeCol,
        pivotRow: snap.pivotRow,
        swapped: snap.swapped,
        rowLabels: snap.P,
        rowPad: rowPadU,
        caption: uCap,
        captionColor: snap.swapped ? (p.amber || '#D49B38') : (p.textMuted || '#9E988C')
      });
    }

    function render(pal) {
      updateReadout();
      draw(pal);
    }

    function recomputeAndRender() {
      recompute();
      render(palOf(api));
    }

    recompute();
    render(palOf(api));

    return {
      onResize: function () { draw(palOf(api)); },
      onThemeChange: function (pal) { draw(pal); },
      onSlideEnter: function () { render(palOf(api)); },
      _controls: { presetSel: presetSel, pivotSeg: pivotSeg, stepSlider: stepSlider }
    };
  });

  /* ========================================================================
     LAB 4: cholesky-spd-lab
     Real Cholesky A = LL^T vs LDL^T & 2D quadratic energy bowl/saddle lab
     powered by choleskyFactor, ldltFactor, computeEigenvaluesSmall.
     ======================================================================== */
  EduDeck.registerLab('cholesky-spd-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 280,
      ariaLabel: 'Cholesky SPD energy surface and factor breakdown lab'
    });

    const A0 = [
      [2.0, 0.9, 0.25, 0.0],
      [0.9, 1.2, 0.35, 0.15],
      [0.25, 0.35, 1.8, 0.85],
      [0.0, 0.15, 0.85, 1.1]
    ];

    const state = {
      sigma: 0.60,
      view: 'energy',
      A: null,
      chol: null,
      ldlt: null,
      eigs: null
    };

    const sigmaSlider = LK.addSlider(shell.toolbar, {
      label: 'Shift \u03c3',
      min: -1.5,
      max: 2.5,
      step: 0.05,
      value: 0.60,
      width: 170,
      format: function (v) { return (v >= 0 ? '+' : '') + v.toFixed(2); },
      onInput: function (v) {
        state.sigma = v;
        recompute();
        render();
      }
    });

    const viewSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Visualization View',
      value: 'energy',
      options: [
        { value: 'energy', label: 'Energy \u03c6(x)' },
        { value: 'ldlt', label: 'Factor L / D' }
      ],
      onChange: function (v) {
        state.view = v;
        render();
      }
    });

    function buildShiftedA(sigma) {
      const A = [];
      for (let i = 0; i < 4; i++) {
        const row = A0[i].slice();
        row[i] += sigma;
        A.push(row);
      }
      return A;
    }

    function recompute() {
      const ker = K();
      state.A = buildShiftedA(state.sigma);
      state.chol = ker.choleskyFactor(state.A);
      state.ldlt = ker.ldltFactor(state.A);
      state.eigs = ker.computeEigenvaluesSmall(state.A);
    }

    function computeInertia() {
      let pos = 0, zero = 0, neg = 0;
      const tol = 1e-7;
      for (let i = 0; i < state.eigs.length; i++) {
        const v = state.eigs[i].re;
        if (v > tol) pos++;
        else if (v < -tol) neg++;
        else zero++;
      }
      return { pos: pos, zero: zero, neg: neg };
    }

    function drawEnergySurface(ctx, rect, pal) {
      const titleH = 26;
      const footH = 24;
      const side = Math.max(60, Math.min(rect.w - 16, rect.h - titleH - footH - 8));
      const bx = Math.round(rect.x + (rect.w - side) * 0.5);
      const by = Math.round(rect.y + titleH + (rect.h - titleH - footH - side) * 0.5);

      const lamMax = state.eigs[0].re;
      const lamMin = state.eigs[state.eigs.length - 1].re;
      const isSpd = state.chol.spd;

      /* Principal eigen-slice aligned at fixed angle alpha = 28 deg */
      const alpha = 0.49;
      const ca = Math.cos(alpha);
      const sa = Math.sin(alpha);
      const a11 = lamMax * ca * ca + lamMin * sa * sa;
      const a12 = (lamMax - lamMin) * ca * sa;
      const a22 = lamMax * sa * sa + lamMin * ca * ca;
      const b1 = 0.55;
      const b2 = -0.35;

      function phi(x, y) {
        return 0.5 * (a11 * x * x + 2 * a12 * x * y + a22 * y * y) - (b1 * x + b2 * y);
      }

      /* Sample phi on a 44x44 grid for crisp shading + marching-squares contours */
      const gn = 44;
      const lim = 2.0;
      const vals = new Float64Array((gn + 1) * (gn + 1));
      let vmin = Infinity;
      let vmax = -Infinity;
      for (let j = 0; j <= gn; j++) {
        const y = lim - (2 * lim * j) / gn;
        for (let i = 0; i <= gn; i++) {
          const x = -lim + (2 * lim * i) / gn;
          const v = phi(x, y);
          vals[j * (gn + 1) + i] = v;
          if (v < vmin) vmin = v;
          if (v > vmax) vmax = v;
        }
      }

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong || pal.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFitted(ctx, '\u03c6(x) = \u00bdx\u1d40Ax \u2212 b\u1d40x', rect.x + rect.w * 0.5, rect.y + 4, rect.w - 12);

      /* Background surface tint per cell */
      const cellW = side / gn;
      const span = Math.max(vmax - vmin, 1e-6);
      const baseBg = pal.surface || '#1C1C1A';
      const posTint = pal.teal || '#52A391';
      const negTint = pal.cardinal || '#D14D41';
      const blueTint = pal.blue || '#6B96C2';

      for (let j = 0; j < gn; j++) {
        for (let i = 0; i < gn; i++) {
          const v = 0.25 * (
            vals[j * (gn + 1) + i] +
            vals[j * (gn + 1) + i + 1] +
            vals[(j + 1) * (gn + 1) + i] +
            vals[(j + 1) * (gn + 1) + i + 1]
          );
          if (isSpd) {
            const t = LK.clamp((v - vmin) / span, 0, 1);
            ctx.fillStyle = LK.mixRgb(LK.mixRgb(baseBg, posTint, 0.30), LK.mixRgb(baseBg, blueTint, 0.10), Math.pow(t, 0.65));
          } else {
            const u = LK.clamp(v / Math.max(Math.abs(vmin), Math.abs(vmax), 1), -1, 1);
            ctx.fillStyle = u >= 0
              ? LK.mixRgb(baseBg, blueTint, 0.34 * Math.sqrt(u))
              : LK.mixRgb(baseBg, negTint, 0.38 * Math.sqrt(-u));
          }
          ctx.fillRect(bx + i * cellW, by + j * cellW, cellW + 0.6, cellW + 0.6);
        }
      }

      /* Marching-squares iso-contour levels */
      const numLevels = 11;
      const levels = [];
      for (let li = 1; li <= numLevels; li++) {
        const frac = li / (numLevels + 1);
        levels.push(vmin + span * (isSpd ? Math.pow(frac, 1.45) : frac));
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(bx, by, side, side);
      ctx.clip();

      ctx.lineWidth = 1.25;
      for (let li = 0; li < levels.length; li++) {
        const lev = levels[li];
        ctx.strokeStyle = isSpd
          ? LK.withAlpha(pal.teal || '#52A391', 0.72)
          : (lev < 0 ? LK.withAlpha(pal.cardinal || '#D14D41', 0.78) : LK.withAlpha(pal.blue || '#6B96C2', 0.72));
        ctx.beginPath();
        for (let j = 0; j < gn; j++) {
          for (let i = 0; i < gn; i++) {
            const v00 = vals[j * (gn + 1) + i] - lev;
            const v10 = vals[j * (gn + 1) + i + 1] - lev;
            const v11 = vals[(j + 1) * (gn + 1) + i + 1] - lev;
            const v01 = vals[(j + 1) * (gn + 1) + i] - lev;
            const pts = [];
            const x0 = bx + i * cellW;
            const y0 = by + j * cellW;
            if ((v00 < 0) !== (v10 < 0)) pts.push([x0 + (v00 / (v00 - v10)) * cellW, y0]);
            if ((v10 < 0) !== (v11 < 0)) pts.push([x0 + cellW, y0 + (v10 / (v10 - v11)) * cellW]);
            if ((v01 < 0) !== (v11 < 0)) pts.push([x0 + (v01 / (v01 - v11)) * cellW, y0 + cellW]);
            if ((v00 < 0) !== (v01 < 0)) pts.push([x0, y0 + (v00 / (v00 - v01)) * cellW]);
            if (pts.length >= 2) {
              ctx.moveTo(pts[0][0], pts[0][1]);
              ctx.lineTo(pts[1][0], pts[1][1]);
              if (pts.length === 4) {
                ctx.moveTo(pts[2][0], pts[2][1]);
                ctx.lineTo(pts[3][0], pts[3][1]);
              }
            }
          }
        }
        ctx.stroke();
      }

      /* Stationary point & principal eigenvector axes */
      const det2 = a11 * a22 - a12 * a12;
      let sx = 0, sy = 0;
      let hasStationary = Math.abs(det2) > 1e-4;
      if (hasStationary) {
        sx = (a22 * b1 - a12 * b2) / det2;
        sy = (-a12 * b1 + a11 * b2) / det2;
        if (Math.hypot(sx, sy) > lim * 0.92) hasStationary = false;
      }
      const cx = bx + ((hasStationary ? sx : 0) + lim) / (2 * lim) * side;
      const cy = by + (lim - (hasStationary ? sy : 0)) / (2 * lim) * side;
      const axisLen = side * 0.34;

      /* Axis 1 (lamMax) */
      LK.drawArrow(ctx, cx - ca * axisLen, cy + sa * axisLen, cx + ca * axisLen, cy - sa * axisLen,
        lamMax >= 0 ? (pal.teal || '#52A391') : (pal.cardinal || '#D14D41'), 2.0, 8);
      /* Axis 2 (lamMin) */
      LK.drawArrow(ctx, cx + sa * axisLen, cy + ca * axisLen, cx - sa * axisLen, cy - ca * axisLen,
        lamMin > 0 ? (pal.blue || '#6B96C2') : (pal.cardinal || '#D14D41'), 2.0, 8);

      if (hasStationary) {
        ctx.fillStyle = isSpd ? (pal.amber || '#D49B38') : (pal.cardinal || '#D14D41');
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.canvasBg || pal.bg;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();

      /* Crisp 4-sided border */
      ctx.strokeStyle = pal.borderStrong || pal.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, side - 1, side - 1);

      /* Footer label */
      ctx.font = F.mono;
      ctx.fillStyle = isSpd ? (pal.teal || '#52A391') : (pal.cardinal || '#D14D41');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const shapeTxt = isSpd
        ? (rect.w < 230 ? 'Convex Bowl (\u03bb > 0)' : 'Convex Bowl (\u03bb_min > 0)')
        : (lamMax < 0 ? (rect.w < 230 ? 'Concave Cap' : 'Concave Cap (Neg. Def.)') : 'Hyperbolic Saddle');
      drawFitted(ctx, shapeTxt, rect.x + rect.w * 0.5, by + side + 6, rect.w - 12);
      ctx.restore();
    }

    function drawCholeskyMatrix(ctx, rect, M, pal, opts) {
      const n = M.length;
      const titleH = 26;
      const footH = 24;
      const side = Math.max(60, Math.min(rect.w - 16, rect.h - titleH - footH - 8));
      const bx = Math.round(rect.x + (rect.w - side) * 0.5);
      const by = Math.round(rect.y + titleH + (rect.h - titleH - footH - side) * 0.5);
      const cell = side / n;

      let maxAbs = 1;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c <= r; c++) {
          const av = Math.abs(M[r][c]);
          if (Number.isFinite(av) && av > maxAbs) maxAbs = av;
        }
      }

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong || pal.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFitted(ctx, opts.title, rect.x + rect.w * 0.5, rect.y + 4, rect.w - 12);

      const isLight = pal.theme === 'light';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const cx = bx + c * cell;
          const cy = by + r * cell;
          const isUpper = c > r;
          const isBreak = opts.failIndex >= 0 && r === opts.failIndex && c === opts.failIndex;
          const isUnreached = opts.failIndex >= 0 && (c > opts.failIndex || (c === opts.failIndex && r > opts.failIndex));
          const v = M[r][c];

          let fill = pal.surface || '#1C1C1A';
          let mixAlpha = 0;
          if (isBreak) {
            fill = pal.cardinal || '#D14D41';
            mixAlpha = 1;
          } else if (!isUpper && !isUnreached) {
            const t = LK.clamp(Math.abs(v) / maxAbs, 0.08, 1);
            const col = v >= 0 ? (pal.teal || '#52A391') : (pal.blue || '#6B96C2');
            mixAlpha = isLight ? (0.08 + 0.44 * t) : (0.14 + 0.70 * t);
            fill = LK.mixRgb(pal.surface || '#1C1C1A', col, mixAlpha);
          }

          ctx.fillStyle = fill;
          ctx.fillRect(cx, cy, cell, cell);

          if (isBreak) {
            ctx.font = F.monoBold;
            ctx.fillStyle = lumContrast(fill);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const bTxt = cell >= 48 ? 'FAIL' : 'X';
            ctx.fillText(bTxt, cx + cell * 0.5, cy + cell * 0.5);
          } else if (!isUpper && !isUnreached && cell >= 34) {
            const txt = fmtNum(v, cell >= 50 ? 2 : 1);
            ctx.font = F.mono;
            if (ctx.measureText(txt).width <= cell - 4) {
              ctx.fillStyle = (isLight && mixAlpha < 0.65)
                ? (pal.inkStrong || '#0F0E0D')
                : lumContrast(fill);
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(txt, cx + cell * 0.5, cy + cell * 0.5);
            }
          }
        }
      }

      /* Interior grid & outer frame */
      ctx.strokeStyle = pal.border || 'rgba(236, 232, 224, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i < n; i++) {
        const px = Math.round(bx + i * cell) + 0.5;
        const py = Math.round(by + i * cell) + 0.5;
        ctx.beginPath();
        ctx.moveTo(px, by);
        ctx.lineTo(px, by + side);
        ctx.moveTo(bx, py);
        ctx.lineTo(bx + side, py);
        ctx.stroke();
      }
      ctx.strokeStyle = pal.borderStrong || pal.axis;
      ctx.strokeRect(bx + 0.5, by + 0.5, side - 1, side - 1);

      if (opts.failIndex >= 0) {
        ctx.strokeStyle = pal.cardinal || '#D14D41';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(bx + opts.failIndex * cell + 1, by + opts.failIndex * cell + 1, cell - 2, cell - 2);
      }

      ctx.font = F.mono;
      ctx.fillStyle = opts.failIndex >= 0 ? (pal.cardinal || '#D14D41') : (pal.textMuted || '#9E988C');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFitted(ctx, opts.caption, rect.x + rect.w * 0.5, by + side + 6, rect.w - 12);
      ctx.restore();
    }

    function drawDiagAndSpectrum(ctx, rect, pal) {
      const D = state.ldlt.D;
      const eigs = state.eigs;
      const inertia = computeInertia();

      const padL = 44;
      const padR = 16;
      const padT = 34;
      const padB = 52;
      const plotX = rect.x + padL;
      const plotY = rect.y + padT;
      const plotW = Math.max(60, rect.w - padL - padR);
      const plotH = Math.max(80, rect.h - padT - padB);

      let maxMag = 2.0;
      for (let i = 0; i < D.length; i++) {
        if (Number.isFinite(D[i])) maxMag = Math.max(maxMag, Math.abs(D[i]));
      }
      for (let j = 0; j < eigs.length; j++) {
        maxMag = Math.max(maxMag, Math.abs(eigs[j].re));
      }
      maxMag = Math.ceil(maxMag * 1.15);
      const minV = -maxMag;
      const maxV = maxMag;
      const toX = function (v) { return plotX + ((v - minV) / (maxV - minV)) * plotW; };
      const zeroX = toX(0);

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong || pal.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFitted(ctx, 'Diagonal D & Spectrum \u03bb', rect.x + rect.w * 0.5, rect.y + 4, rect.w - 12);

      /* Panel background */
      ctx.fillStyle = pal.surface || '#1C1C1A';
      ctx.fillRect(plotX, plotY, plotW, plotH);

      /* Zero vertical line */
      ctx.strokeStyle = pal.borderStrong || pal.axis;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(zeroX, plotY);
      ctx.lineTo(zeroX, plotY + plotH);
      ctx.stroke();

      /* 4 horizontal rows for D_k bars + offset eigenvalue diamonds (zero overlap with bar labels) */
      const rowH = plotH / 4;
      const barH = Math.min(16, rowH * 0.34);
      for (let i = 0; i < 4; i++) {
        const cy = plotY + (i + 0.5) * rowH;
        const barY = cy - Math.min(7, rowH * 0.14);
        const eigY = cy + Math.min(12, rowH * 0.24);
        const dv = Number.isFinite(D[i]) ? D[i] : 0;
        const xVal = toX(LK.clamp(dv, minV, maxV));
        const col = dv > 1e-9 ? (pal.teal || '#52A391') : (pal.cardinal || '#D14D41');

        /* Row label */
        ctx.font = F.mono;
        ctx.fillStyle = pal.textMuted || '#9E988C';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText('d' + i, plotX - 8, barY);

        /* Bar on upper sub-track */
        ctx.fillStyle = LK.withAlpha(col, 0.82);
        ctx.fillRect(Math.min(zeroX, xVal), barY - barH * 0.5, Math.max(2, Math.abs(xVal - zeroX)), barH);

        /* Eigenvalue diamond marker on dedicated lower sub-track */
        const eigVal = eigs[3 - i].re;
        const ex = toX(LK.clamp(eigVal, minV, maxV));
        ctx.strokeStyle = LK.withAlpha(pal.border || 'rgba(236, 232, 224, 0.16)', 0.5);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plotX + 6, eigY);
        ctx.lineTo(plotX + plotW - 6, eigY);
        ctx.stroke();

        ctx.fillStyle = pal.amber || '#D49B38';
        ctx.beginPath();
        ctx.moveTo(ex, eigY - 5);
        ctx.lineTo(ex + 5, eigY);
        ctx.lineTo(ex, eigY + 5);
        ctx.lineTo(ex - 5, eigY);
        ctx.closePath();
        ctx.fill();

        /* Value readout aligned with bar on upper sub-track (clear of lower diamond track) */
        const vTxt = fmtNum(dv, 2);
        const tw = ctx.measureText(vTxt).width;
        ctx.fillStyle = pal.inkStrong || pal.text;
        ctx.textBaseline = 'middle';
        if (dv >= 0) {
          const rightSpace = (plotX + plotW) - xVal - 8;
          if (rightSpace >= tw) {
            ctx.textAlign = 'left';
            drawFitted(ctx, vTxt, xVal + 6, barY, rightSpace);
          } else {
            ctx.textAlign = 'right';
            drawFitted(ctx, vTxt, zeroX - 6, barY, Math.max(24, zeroX - plotX - 8));
          }
        } else {
          const leftSpace = xVal - plotX - 8;
          if (leftSpace >= tw) {
            ctx.textAlign = 'right';
            drawFitted(ctx, vTxt, xVal - 6, barY, leftSpace);
          } else {
            ctx.textAlign = 'left';
            drawFitted(ctx, vTxt, zeroX + 6, barY, Math.max(24, plotX + plotW - zeroX - 8));
          }
        }
      }

      /* Outer border */
      ctx.strokeStyle = pal.borderStrong || pal.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(plotX + 0.5, plotY + 0.5, plotW - 1, plotH - 1);

      /* Compact axis ticks on row 1, inertia & diamond legend on row 2 (zero overlap) */
      ctx.font = F.mono;
      ctx.fillStyle = pal.textMuted || '#9E988C';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('0', zeroX, plotY + plotH + 5);
      ctx.textAlign = 'left';
      ctx.fillText(fmtNum(minV, 0), plotX, plotY + plotH + 5);
      ctx.textAlign = 'right';
      ctx.fillText('+' + fmtNum(maxV, 0), plotX + plotW, plotY + plotH + 5);

      ctx.textAlign = 'center';
      ctx.fillStyle = inertia.neg > 0 ? (pal.cardinal || '#D14D41') : (pal.teal || '#52A391');
      drawFitted(ctx, 'Inertia (' + inertia.pos + ',' + inertia.zero + ',' + inertia.neg + ')  \u25c6 \u03bb', rect.x + rect.w * 0.5, plotY + plotH + 26, rect.w - 12);
      ctx.restore();
    }

    function updateReadout() {
      const lamMin = state.eigs[state.eigs.length - 1].re;
      const statusChip = state.chol.spd
        ? { status: 'safe', val: 'SPD \u00b7 OK' }
        : { status: 'danger', val: 'Indef \u00b7 Break k=' + state.chol.failIndex };
      const errKey = state.chol.spd ? '||A\u2212LL\u1d40||/||A||' : '||A\u2212LDL\u1d40||/||A||';
      const errVal = state.chol.spd
        ? fmtSciSafe(state.chol.residualError, 1)
        : (state.ldlt.breakdown ? 'Zero Pivot' : fmtSciSafe(state.ldlt.residualError, 1));

      shell.setReadout([
        { key: '\u03bb_min(A)', val: fmtNum(lamMin, 3) },
        statusChip,
        { key: errKey, val: errVal }
      ]);
    }

    function draw(pal) {
      const p = pal || palOf(api);
      const fitted = fitStageCanvas(shell, 280, 480, 440);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 40 || h < 40) return;

      LK.clearCanvas(ctx, w, h, p);

      const pad = 8;
      let leftRect;
      let rightRect;
      if (fitted.isStacked) {
        const gapV = 10;
        const topH = Math.round((h - 12 - gapV) * 0.50);
        const botH = h - 12 - gapV - topH;
        leftRect = { x: pad, y: 6, w: w - pad * 2, h: topH };
        rightRect = { x: pad, y: 6 + topH + gapV, w: w - pad * 2, h: botH };
      } else {
        const gap = 12;
        const leftW = Math.round((w - pad * 2 - gap) * 0.50);
        const rightW = w - pad * 2 - gap - leftW;
        leftRect = { x: pad, y: 6, w: leftW, h: h - 12 };
        rightRect = { x: pad + leftW + gap, y: 6, w: rightW, h: h - 12 };
      }

      if (state.view === 'energy') {
        drawEnergySurface(ctx, leftRect, p);
        const failIdx = state.chol.spd ? -1 : state.chol.failIndex;
        const cap = state.chol.spd
          ? ('Min pivot: ' + fmtNum(state.chol.minPivot, 2))
          : ('Radicand \u2264 0 at k = ' + failIdx);
        drawCholeskyMatrix(ctx, rightRect, state.chol.L, p, {
          title: 'Cholesky Factor L',
          failIndex: failIdx,
          caption: cap
        });
      } else {
        drawCholeskyMatrix(ctx, leftRect, state.ldlt.L, p, {
          title: 'Unit Lower L (LDL\u1d40)',
          failIndex: state.ldlt.breakdown ? state.ldlt.breakdownIndex : -1,
          caption: state.ldlt.breakdown ? ('0-pivot at k = ' + state.ldlt.breakdownIndex) : 'Root-free factor'
        });
        drawDiagAndSpectrum(ctx, rightRect, p);
      }
    }

    function render(pal) {
      updateReadout();
      draw(pal);
    }

    recompute();
    render(palOf(api));

    return {
      onResize: function () { draw(palOf(api)); },
      onThemeChange: function (pal) { draw(pal); },
      onSlideEnter: function () { render(palOf(api)); },
      _controls: { sigmaSlider: sigmaSlider, viewSeg: viewSeg }
    };
  });

  /* ========================================================================
     LAB 5: qr-orthog-lab
     Real QR Orthogonalization lab:
       - Geometry (2D): Householder reflection, Givens rotation, Gram-Schmidt
       - Stability vs kappa(A): real ||Q^T Q - I||_F across kappa = 10^1..10^10
     ======================================================================== */
  EduDeck.registerLab('qr-orthog-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 280,
      ariaLabel: 'QR orthogonalization geometry and numerical stability lab'
    });

    const state = {
      view: 'geometry',
      method: 'hh',
      thetaDeg: 52,
      logKappa: 7.0,
      sweepCache: null,
      plotInfo: null,
      dragging: false
    };

    const viewSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'View Mode',
      value: 'geometry',
      options: [
        { value: 'geometry', label: 'Geometry' },
        { value: 'stability', label: 'Stability' }
      ],
      onChange: function (v) {
        state.view = v;
        syncSliderVisibility();
        render();
      }
    });

    const methodSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'QR Algorithm',
      value: 'hh',
      options: [
        { value: 'hh', label: 'HH', title: 'Householder' },
        { value: 'givens', label: 'Givens', title: 'Givens Rotation' },
        { value: 'cgs', label: 'CGS', title: 'Classical Gram-Schmidt' },
        { value: 'mgs', label: 'MGS', title: 'Modified Gram-Schmidt' }
      ],
      onChange: function (v) {
        state.method = v;
        render();
      }
    });

    const angleSlider = LK.addSlider(shell.toolbar, {
      label: 'Angle \u03b8',
      min: 8,
      max: 172,
      step: 2,
      value: 52,
      width: 145,
      format: function (v) { return Math.round(v) + '\u00b0'; },
      onInput: function (v) {
        state.thetaDeg = v;
        render();
      }
    });

    const kappaSlider = LK.addSlider(shell.toolbar, {
      label: 'log\u2081\u2080(\u03ba)',
      min: 1,
      max: 10,
      step: 0.5,
      value: 7.0,
      width: 145,
      format: function (v) { return v.toFixed(1); },
      onInput: function (v) {
        state.logKappa = v;
        render();
      }
    });

    function syncSliderVisibility() {
      angleSlider.el.style.display = state.view === 'geometry' ? '' : 'none';
      kappaSlider.el.style.display = state.view === 'stability' ? '' : 'none';
    }
    syncSliderVisibility();

    /* Real QR stability benchmark across log10(kappa) = 1..10 on 8x8 matrices */
    function ensureSweep() {
      if (state.sweepCache) return state.sweepCache;
      const ker = K();
      const logKs = [];
      const hhErr = [], givErr = [], mgsErr = [], cgsErr = [];
      const hhFact = [], givFact = [], mgsFact = [], cgsFact = [];

      for (let lk = 1.0; lk <= 10.001; lk += 0.5) {
        const lv = Number(lk.toFixed(1));
        logKs.push(lv);
        const A = ker.buildIllConditionedMatrix(8, lv, 20260417);
        const rHH = ker.qrHouseholder(A);
        const rGiv = ker.qrGivens(A);
        const rMGS = ker.qrGramSchmidt(A, true);
        const rCGS = ker.qrGramSchmidt(A, false);

        hhErr.push(Math.max(rHH.orthoError, 1e-16));
        givErr.push(Math.max(rGiv.orthoError, 1e-16));
        mgsErr.push(Math.max(rMGS.orthoError, 1e-16));
        cgsErr.push(Math.max(rCGS.orthoError, 1e-16));

        hhFact.push(rHH.factError);
        givFact.push(rGiv.factError);
        mgsFact.push(rMGS.factError);
        cgsFact.push(rCGS.factError);
      }

      state.sweepCache = {
        logKs: logKs,
        hh: { ortho: hhErr, fact: hhFact },
        givens: { ortho: givErr, fact: givFact },
        mgs: { ortho: mgsErr, fact: mgsFact },
        cgs: { ortho: cgsErr, fact: cgsFact }
      };
      return state.sweepCache;
    }

    function buildGeom2x2() {
      const th = (state.thetaDeg * Math.PI) / 180;
      if (state.method === 'hh' || state.method === 'givens') {
        const len = 1.22;
        const x1 = len * Math.cos(th);
        const x2 = len * Math.sin(th);
        /* Second column orthogonal-ish so matrix is well-formed */
        const a2x = -0.75 * Math.sin(th) + 0.35;
        const a2y = 0.75 * Math.cos(th) + 0.2;
        return [[x1, a2x], [x2, a2y]];
      }
      /* For CGS / MGS: a1 fixed at 14 deg, a2 separated by angle thetaDeg */
      const baseAng = 0.24;
      const a1 = [1.22 * Math.cos(baseAng), 1.22 * Math.sin(baseAng)];
      const a2 = [1.18 * Math.cos(baseAng + th), 1.18 * Math.sin(baseAng + th)];
      return [[a1[0], a2[0]], [a1[1], a2[1]]];
    }

    function runGeomQR(A) {
      const ker = K();
      if (state.method === 'hh') return ker.qrHouseholder(A);
      if (state.method === 'givens') return ker.qrGivens(A);
      return ker.qrGramSchmidt(A, state.method === 'mgs');
    }

    function drawGeometry(ctx, w, h, pal) {
      const A = buildGeom2x2();
      const qr = runGeomQR(A);

      const pad = 12;
      const titleH = 26;
      const box = { x: pad, y: pad + titleH, w: w - pad * 2, h: h - pad * 2 - titleH };
      const cx = box.x + box.w * 0.5;
      const cy = box.y + box.h * 0.52;
      const scale = Math.min(box.w * 0.35, box.h * 0.365);

      const toX = function (vx) { return cx + vx * scale; };
      const toY = function (vy) { return cy - vy * scale; };

      ctx.save();
      /* Title */
      const methodTitles = {
        hh: 'Householder Reflection: Hx = \u00b1||x||e\u2081',
        givens: 'Givens Plane Rotation: G(\u03c6)x = ||x||e\u2081',
        cgs: 'Classical Gram-Schmidt Projection',
        mgs: 'Modified Gram-Schmidt Projection'
      };
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong || pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawFitted(ctx, methodTitles[state.method], pad, 8, w - pad * 2);

      /* Coordinate frame background */
      ctx.fillStyle = pal.surface || '#1C1C1A';
      ctx.fillRect(box.x, box.y, box.w, box.h);

      /* Axes & unit circle */
      ctx.strokeStyle = pal.grid || 'rgba(236, 232, 224, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, scale, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = LK.withAlpha(pal.axis || '#9E988C', 0.55);
      ctx.beginPath();
      ctx.moveTo(box.x, cy);
      ctx.lineTo(box.x + box.w, cy);
      ctx.moveTo(cx, box.y);
      ctx.lineTo(cx, box.y + box.h);
      ctx.stroke();

      const placedBoxes = [];
      function boxesOverlap(a, b) {
        return !(a.x + a.w + 4 <= b.x || b.x + b.w + 4 <= a.x || a.y + a.h + 3 <= b.y || b.y + b.h + 3 <= a.y);
      }
      function placeVecLabel(vx, vy, txt, color, extraOff) {
        const px = toX(vx);
        const py = toY(vy);
        const len = Math.hypot(vx, vy) || 1;
        const ux = vx / len;
        const uy = -vy / len;
        const off = extraOff || 18;
        ctx.font = F.monoBold;
        const tw = ctx.measureText(txt).width;
        const bw = tw + 8;
        const bh = 18;

        const candidates = [
          [px + ux * off, py + uy * off],
          [px + ux * (off + 14) - uy * 14, py + uy * (off + 14) + ux * 14],
          [px + ux * (off + 14) + uy * 14, py + uy * (off + 14) - ux * 14],
          [px - uy * (off + 6), py + ux * (off + 6)],
          [px + uy * (off + 6), py - ux * (off + 6)],
          [px + ux * (off + 26), py + uy * (off + 26)],
          [px - ux * 18 - uy * 16, py - uy * 18 + ux * 16]
        ];

        let chosen = clampLabelPos(candidates[0][0], candidates[0][1], bw, bh, box, 10);
        for (let ci = 0; ci < candidates.length; ci++) {
          const cand = clampLabelPos(candidates[ci][0], candidates[ci][1], bw, bh, box, 10);
          const rect = { x: cand.x - bw * 0.5, y: cand.y - bh * 0.5, w: bw, h: bh };
          let hit = false;
          for (let pi = 0; pi < placedBoxes.length; pi++) {
            if (boxesOverlap(rect, placedBoxes[pi])) { hit = true; break; }
          }
          if (!hit) { chosen = cand; break; }
        }

        const finalRect = { x: chosen.x - bw * 0.5, y: chosen.y - bh * 0.5, w: bw, h: bh };
        placedBoxes.push(finalRect);
        ctx.fillStyle = LK.withAlpha(pal.surface || pal.canvasBg || pal.bg, 0.88);
        ctx.fillRect(finalRect.x, finalRect.y, finalRect.w, finalRect.h);
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, chosen.x, chosen.y);
      }

      if (state.method === 'hh') {
        const xVec = [A[0][0], A[1][0]];
        const hxVec = [qr.R[0][0], qr.R[1][0]];
        const step0 = qr.steps[0];
        const vRaw = step0 ? step0.v : [1, 0];
        const vNorm = Math.hypot(vRaw[0], vRaw[1]) || 1;
        const vn = [vRaw[0] / vNorm, vRaw[1] / vNorm];
        /* Mirror hyperplane v^perp = [-vn[1], vn[0]] */
        const mir = [-vn[1], vn[0]];
        const mReach = 1.68;

        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();

        /* Mirror line v^perp */
        ctx.strokeStyle = pal.amber || '#D49B38';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(-mir[0] * mReach), toY(-mir[1] * mReach));
        ctx.lineTo(toX(mir[0] * mReach), toY(mir[1] * mReach));
        ctx.stroke();
        ctx.setLineDash([]);

        /* Dashed reflection chord x -> Hx */
        ctx.strokeStyle = LK.withAlpha(pal.textMuted || '#9E988C', 0.72);
        ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(xVec[0]), toY(xVec[1]));
        ctx.lineTo(toX(hxVec[0]), toY(hxVec[1]));
        ctx.stroke();
        ctx.setLineDash([]);

        /* Right-angle tick where chord hits mirror midpoint */
        const midX = 0.5 * (xVec[0] + hxVec[0]);
        const midY = 0.5 * (xVec[1] + hxVec[1]);
        const sz = 0.11;
        ctx.strokeStyle = pal.amber || '#D49B38';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(toX(midX + mir[0] * sz), toY(midY + mir[1] * sz));
        ctx.lineTo(toX(midX + (mir[0] + vn[0]) * sz), toY(midY + (mir[1] + vn[1]) * sz));
        ctx.lineTo(toX(midX + vn[0] * sz), toY(midY + vn[1] * sz));
        ctx.stroke();

        /* Normal vector v (scaled to 0.72) */
        LK.drawArrow(ctx, cx, cy, toX(vn[0] * 0.72), toY(vn[1] * 0.72), LK.withAlpha(pal.amber || '#D49B38', 0.85), 1.8, 8);
        /* Input vector x */
        LK.drawArrow(ctx, cx, cy, toX(xVec[0]), toY(xVec[1]), pal.blue || '#6B96C2', 2.6, 10);
        /* Reflected vector Hx */
        LK.drawArrow(ctx, cx, cy, toX(hxVec[0]), toY(hxVec[1]), pal.teal || '#52A391', 2.8, 10);

        placeVecLabel(xVec[0], xVec[1], 'x', pal.blue || '#6B96C2', 16);
        placeVecLabel(hxVec[0], hxVec[1] - 0.18, 'Hx', pal.teal || '#52A391', 16);
        placeVecLabel(mir[0] * 1.18 - vn[0] * 0.22, mir[1] * 1.18 - vn[1] * 0.22, 'v\u22a5', pal.amber || '#D49B38', 10);
        ctx.restore();
      } else if (state.method === 'givens') {
        const xVec = [A[0][0], A[1][0]];
        const gxVec = [qr.R[0][0], qr.R[1][0]];
        const rLen = Math.hypot(xVec[0], xVec[1]);
        const startAng = Math.atan2(xVec[1], xVec[0]);

        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();

        /* Circular trajectory of radius ||x|| */
        ctx.strokeStyle = LK.withAlpha(pal.amber || '#D49B38', 0.42);
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, rLen * scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        /* Active rotation sweep arc */
        ctx.strokeStyle = pal.amber || '#D49B38';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cx, cy, rLen * scale * 0.52, -startAng, 0, startAng < 0);
        ctx.stroke();

        LK.drawArrow(ctx, cx, cy, toX(xVec[0]), toY(xVec[1]), pal.blue || '#6B96C2', 2.6, 10);
        LK.drawArrow(ctx, cx, cy, toX(gxVec[0]), toY(gxVec[1]), pal.teal || '#52A391', 2.8, 10);

        placeVecLabel(xVec[0], xVec[1], 'x', pal.blue || '#6B96C2', 16);
        placeVecLabel(gxVec[0], -0.22, 'G(\u03c6)x', pal.teal || '#52A391', 18);
        const midA = startAng * 0.5;
        placeVecLabel(Math.cos(midA) * rLen * 0.72, Math.sin(midA) * rLen * 0.72,
          '\u03c6=' + Math.round((startAng * 180) / Math.PI) + '\u00b0', pal.amber || '#D49B38', 10);
        ctx.restore();
      } else {
        /* CGS / MGS */
        const a1 = [A[0][0], A[1][0]];
        const a2 = [A[0][1], A[1][1]];
        const q1 = [qr.Q[0][0], qr.Q[1][0]];
        const q2 = [qr.Q[0][1], qr.Q[1][1]];
        const r12 = qr.R[0][1];
        const proj = [r12 * q1[0], r12 * q1[1]];

        ctx.save();
        ctx.beginPath();
        ctx.rect(box.x, box.y, box.w, box.h);
        ctx.clip();

        /* Projection drop line from a2 to proj */
        ctx.strokeStyle = pal.amber || '#D49B38';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(a2[0]), toY(a2[1]));
        ctx.lineTo(toX(proj[0]), toY(proj[1]));
        ctx.stroke();
        ctx.setLineDash([]);

        /* Input columns a1, a2 */
        LK.drawArrow(ctx, cx, cy, toX(a1[0]), toY(a1[1]), LK.withAlpha(pal.blue || '#6B96C2', 0.65), 2.0, 9);
        LK.drawArrow(ctx, cx, cy, toX(a2[0]), toY(a2[1]), LK.withAlpha(pal.amber || '#D49B38', 0.80), 2.2, 9);

        /* Orthonormal basis q1, q2 */
        LK.drawArrow(ctx, cx, cy, toX(q1[0]), toY(q1[1]), pal.teal || '#52A391', 2.8, 10);
        LK.drawArrow(ctx, cx, cy, toX(q2[0]), toY(q2[1]), pal.cardinal || '#D14D41', 2.8, 10);

        /* Right-angle mark between q1 and q2 at origin */
        const s0 = 0.14;
        ctx.strokeStyle = pal.textMuted || '#9E988C';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(toX(q1[0] * s0), toY(q1[1] * s0));
        ctx.lineTo(toX((q1[0] + q2[0]) * s0), toY((q1[1] + q2[1]) * s0));
        ctx.lineTo(toX(q2[0] * s0), toY(q2[1] * s0));
        ctx.stroke();

        placeVecLabel(a1[0], a1[1], 'a\u2081', pal.blue || '#6B96C2', 16);
        placeVecLabel(a2[0], a2[1], 'a\u2082', pal.amber || '#D49B38', 16);
        placeVecLabel(q1[0], q1[1] - 0.16, 'q\u2081', pal.teal || '#52A391', 16);
        placeVecLabel(q2[0], q2[1], 'q\u2082', pal.cardinal || '#D14D41', 16);
        ctx.restore();
      }

      /* Outer frame */
      ctx.strokeStyle = pal.borderStrong || pal.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);
      ctx.restore();
    }

    function drawStability(ctx, w, h, pal) {
      const sw = ensureSweep();
      const idx = LK.clamp(Math.round((state.logKappa - 1.0) / 0.5), 0, sw.logKs.length - 1);

      const series = [
        {
          label: 'CGS (\u03b5\u03ba\u00b2)',
          xs: sw.logKs,
          values: sw.cgs.ortho,
          color: pal.cardinal || '#D14D41',
          lw: state.method === 'cgs' ? 3.2 : 2.1,
          activeIndex: idx
        },
        {
          label: 'MGS (\u03b5\u03ba)',
          xs: sw.logKs,
          values: sw.mgs.ortho,
          color: pal.amber || '#D49B38',
          lw: state.method === 'mgs' ? 3.2 : 2.1,
          activeIndex: idx
        },
        {
          label: 'Householder',
          xs: sw.logKs,
          values: sw.hh.ortho,
          color: pal.teal || '#52A391',
          lw: state.method === 'hh' ? 3.2 : 2.1,
          activeIndex: idx
        },
        {
          label: 'Givens',
          xs: sw.logKs,
          values: sw.givens.ortho,
          color: pal.blue || '#6B96C2',
          lw: state.method === 'givens' ? 3.2 : 1.9,
          dash: [5, 4],
          activeIndex: idx
        }
      ];

      const plot = LK.drawLogPlot(ctx, { x: 12, y: 10, w: w - 24, h: h - 20 }, series, pal, {
        title: 'Orthogonality Loss ||Q\u1d40Q \u2212 I||_F (8\u00d78)',
        xMin: 1,
        xMax: 10,
        xInt: true,
        xLabel: 'Condition Number \u03ba(A)',
        yLabel: '||Q\u1d40Q \u2212 I||',
        yMinExp: -18,
        yMaxExp: 1,
        legendPos: 'top',
        xFormat: function (v) { return fmtSuper10(v); },
        yTickFormat: function (e) { return fmtSuper10(e); },
        tol: 2.22e-16,
        tolLabel: '\u03b5_mach',
        tolLabelAlign: 'right',
        tolLabelPos: 'below'
      });

      state.plotInfo = plot;

      if (plot && plot.plotRect) {
        const pr = plot.plotRect;
        const cx = plot.toX(state.logKappa);
        ctx.save();
        ctx.strokeStyle = LK.withAlpha(pal.inkStrong || pal.text, 0.52);
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(cx, pr.y);
        ctx.lineTo(cx, pr.y + pr.h);
        ctx.stroke();
        ctx.setLineDash([]);

        const kTag = '\u03ba=' + fmtSuper10(state.logKappa);
        ctx.font = F.mono;
        const tagW = ctx.measureText(kTag).width + 12;
        const rawTagX = cx > pr.x + pr.w * 0.52 ? (cx - tagW - 8) : (cx + 8);
        const tagX = LK.clamp(rawTagX, pr.x + 4, pr.x + pr.w - tagW - 4);
        const tagY = pr.y + 6;
        ctx.fillStyle = LK.withAlpha(pal.canvasBg || pal.bg, 0.92);
        ctx.strokeStyle = pal.borderStrong || pal.axis;
        ctx.lineWidth = 1;
        ctx.fillRect(tagX, tagY, tagW, 22);
        ctx.strokeRect(tagX + 0.5, tagY + 0.5, tagW - 1, 21);
        ctx.fillStyle = pal.inkStrong || pal.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(kTag, tagX + tagW * 0.5, tagY + 11);
        ctx.restore();
      }
    }

    function updateReadout() {
      if (state.view === 'stability') {
        const sw = ensureSweep();
        const idx = LK.clamp(Math.round((state.logKappa - 1.0) / 0.5), 0, sw.logKs.length - 1);
        shell.setReadout([
          { key: 'HH ||Q\u1d40Q\u2212I||', val: fmtSciSafe(sw.hh.ortho[idx], 1) },
          { key: 'MGS', val: fmtSciSafe(sw.mgs.ortho[idx], 1) },
          { key: 'CGS', val: fmtSciSafe(sw.cgs.ortho[idx], 1) }
        ]);
      } else {
        const A = buildGeom2x2();
        const qr = runGeomQR(A);
        const names = { hh: 'Householder', givens: 'Givens', cgs: 'CGS', mgs: 'MGS' };
        shell.setReadout([
          { key: 'Method', val: names[state.method] },
          { key: '||Q\u1d40Q\u2212I||', val: fmtSciSafe(qr.orthoError, 1) },
          { key: '||A\u2212QR||/||A||', val: fmtSciSafe(qr.factError, 1) }
        ]);
      }
    }

    function draw(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 280);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 40 || h < 40) return;

      LK.clearCanvas(ctx, w, h, p);
      if (state.view === 'geometry') {
        state.plotInfo = null;
        drawGeometry(ctx, w, h, p);
      } else {
        drawStability(ctx, w, h, p);
      }
    }

    function scrubKappa(e) {
      if (state.view !== 'stability' || !state.plotInfo || !state.plotInfo.plotRect) return;
      const rect = shell.canvas.getBoundingClientRect();
      const pr = state.plotInfo.plotRect;
      const frac = LK.clamp((e.clientX - rect.left - pr.x) / Math.max(1, pr.w), 0, 1);
      const nextK = Math.round((1 + frac * 9) * 2) / 2;
      if (Math.abs(nextK - state.logKappa) > 1e-6) {
        state.logKappa = nextK;
        kappaSlider.setValue(nextK, true);
        render();
      }
    }

    shell.canvas.addEventListener('pointerdown', function (e) {
      if (state.view !== 'stability') return;
      state.dragging = true;
      shell.canvas.setPointerCapture && shell.canvas.setPointerCapture(e.pointerId);
      scrubKappa(e);
    });
    shell.canvas.addEventListener('pointermove', function (e) {
      if (state.dragging) scrubKappa(e);
    });
    shell.canvas.addEventListener('pointerup', function () { state.dragging = false; });
    shell.canvas.addEventListener('pointercancel', function () { state.dragging = false; });

    function render(pal) {
      updateReadout();
      draw(pal);
    }

    render(palOf(api));

    return {
      onResize: function () { draw(palOf(api)); },
      onThemeChange: function (pal) { draw(pal); },
      onSlideEnter: function () { render(palOf(api)); },
      _controls: { viewSeg: viewSeg, methodSeg: methodSeg, angleSlider: angleSlider, kappaSlider: kappaSlider }
    };
  });

  /* ========================================================================
     LAB 6: conditioning-svd-lab
     Real 2x2 SVD & perturbation amplification lab via LinAlgKernels.svd2x2.
     Side-by-side Input Space (unit circle, v1/v2, amplified dx) ->
     Output Space (mapped ellipse, sigma1 u1, sigma2 u2, perturbation db).
     ======================================================================== */
  EduDeck.registerLab('conditioning-svd-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 300,
      ariaLabel: '2x2 SVD singular value and perturbation amplification lab'
    });

    const state = {
      logKappa: 1.20,
      thetaDeg: 32,
      phiDeg: 122,
      mode: 'exact',
      logLambda: -1.0,
      rightBox: null,
      dragging: false
    };

    const modeSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Solve Mode',
      value: 'exact',
      options: [
        { value: 'exact', label: 'Exact' },
        { value: 'tikhonov', label: 'Tikhonov' }
      ],
      onChange: function (v) {
        state.mode = v;
        syncThirdSlider();
        render();
      }
    });

    const kappaSlider = LK.addSlider(shell.toolbar, {
      label: 'log\u2081\u2080(\u03ba)',
      min: 0.0,
      max: 3.0,
      step: 0.1,
      value: 1.20,
      width: 145,
      format: function (v) { return fmtSuper10(v); },
      onInput: function (v) {
        state.logKappa = v;
        render();
      }
    });

    const phiSlider = LK.addSlider(shell.toolbar, {
      label: 'Noise \u03c6',
      min: 0,
      max: 360,
      step: 3,
      value: 122,
      width: 145,
      format: function (v) { return Math.round(v) + '\u00b0'; },
      onInput: function (v) {
        state.phiDeg = v;
        render();
      }
    });

    const lamSlider = LK.addSlider(shell.toolbar, {
      label: '\u03bb',
      min: -3.0,
      max: 0.0,
      step: 0.1,
      value: -1.0,
      width: 145,
      format: function (v) { return fmtSciSafe(Math.pow(10, v), 1); },
      onInput: function (v) {
        state.logLambda = v;
        render();
      }
    });

    function syncThirdSlider() {
      phiSlider.el.style.display = state.mode === 'exact' ? '' : 'none';
      lamSlider.el.style.display = state.mode === 'tikhonov' ? '' : 'none';
    }
    syncThirdSlider();

    function computeSystem() {
      const ker = K();
      const th = (state.thetaDeg * Math.PI) / 180;
      const psi = 0.62 * th + 0.32;
      const s1 = 1.0;
      const s2 = Math.pow(10, -state.logKappa);

      const U0 = [
        [Math.cos(th), -Math.sin(th)],
        [Math.sin(th), Math.cos(th)]
      ];
      const V0 = [
        [Math.cos(psi), -Math.sin(psi)],
        [Math.sin(psi), Math.cos(psi)]
      ];
      const US = [
        [U0[0][0] * s1, U0[0][1] * s2],
        [U0[1][0] * s1, U0[1][1] * s2]
      ];
      const A = ker.matMul(US, ker.transpose(V0));
      const svd = ker.svd2x2(A);

      const u1 = [svd.U[0][0], svd.U[1][0]];
      const u2 = [svd.U[0][1], svd.U[1][1]];
      const v1 = [svd.V[0][0], svd.V[1][0]];
      const v2 = [svd.V[0][1], svd.V[1][1]];
      const sig1 = svd.S[0];
      const sig2 = svd.S[1];

      /* Reference unit solution near v1 so b aligns strongly with u1 */
      const c0 = Math.cos(0.32);
      const s0 = Math.sin(0.32);
      const xTrue = [c0 * v1[0] + s0 * v2[0], c0 * v1[1] + s0 * v2[1]];
      const b = ker.matVec(A, xTrue);
      const bNorm = ker.norm2(b);
      const xNorm = ker.norm2(xTrue);

      /* 8% relative perturbation db along angle phi */
      const relDb = 0.08;
      const dbMag = relDb * bNorm;
      const phi = (state.phiDeg * Math.PI) / 180;
      const db = [dbMag * Math.cos(phi), dbMag * Math.sin(phi)];

      const u1db = ker.dot(u1, db);
      const u2db = ker.dot(u2, db);
      const lam = state.mode === 'tikhonov' ? Math.pow(10, state.logLambda) : 0;

      const inv1 = state.mode === 'tikhonov'
        ? (sig1 / (sig1 * sig1 + lam * lam))
        : (1 / Math.max(sig1, 1e-15));
      const inv2 = state.mode === 'tikhonov'
        ? (sig2 / (sig2 * sig2 + lam * lam))
        : (1 / Math.max(sig2, 1e-15));

      const dx = [
        inv1 * u1db * v1[0] + inv2 * u2db * v2[0],
        inv1 * u1db * v1[1] + inv2 * u2db * v2[1]
      ];
      const dxNorm = ker.norm2(dx);
      const relDx = xNorm > 0 ? dxNorm / xNorm : dxNorm;
      const amp = relDb > 0 ? relDx / relDb : 0;
      const filter2 = state.mode === 'tikhonov'
        ? (sig2 * sig2) / (sig2 * sig2 + lam * lam)
        : 1.0;

      return {
        A: A,
        svd: svd,
        u1: u1,
        u2: u2,
        v1: v1,
        v2: v2,
        sig1: sig1,
        sig2: sig2,
        xTrue: xTrue,
        b: b,
        db: db,
        dbMag: dbMag,
        dx: dx,
        dxNorm: dxNorm,
        inv1: inv1,
        inv2: inv2,
        amp: amp,
        lam: lam,
        filter2: filter2
      };
    }

    function updateReadout(sys) {
      const thirdChip = state.mode === 'tikhonov'
        ? { key: 'Filter f\u2082(\u03bb)', val: fmtNum(sys.filter2, 3) }
        : { key: '\u03c3\u2082 / \u03c3\u2081', val: sys.sig2 < 0.01 ? fmtSciSafe(sys.sig2, 1) : fmtNum(sys.sig2, 3) };
      shell.setReadout([
        { key: '\u03ba\u2082(A)', val: sys.svd.kappa >= 100 ? fmtSciSafe(sys.svd.kappa, 1) : fmtNum(sys.svd.kappa, 1) },
        { key: 'Amp', val: (sys.amp >= 100 ? fmtSciSafe(sys.amp, 1) : fmtNum(sys.amp, 2)) + '\u00d7' },
        thirdChip
      ]);
    }

    function draw(pal) {
      const p = pal || palOf(api);
      const fitted = LK.fitCanvas(shell.canvas, 300);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 40 || h < 40) return;

      LK.clearCanvas(ctx, w, h, p);
      const sys = computeSystem();
      updateReadout(sys);

      const pad = 10;
      const midGap = w < 560 ? 32 : 44;
      const titleH = 26;
      const panelW = Math.floor((w - pad * 2 - midGap) * 0.5);
      const panelH = h - pad * 2 - titleH;

      const leftBox = { x: pad, y: pad + titleH, w: panelW, h: panelH };
      const rightBox = { x: pad + panelW + midGap, y: pad + titleH, w: panelW, h: panelH };
      state.rightBox = rightBox;

      /* Titles */
      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = p.inkStrong || p.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFitted(ctx, 'Input Space x', leftBox.x + leftBox.w * 0.5, pad, leftBox.w);
      drawFitted(ctx, 'Output Space b = Ax', rightBox.x + rightBox.w * 0.5, pad, rightBox.w);

      /* Center A -> operator badge */
      const midX = leftBox.x + leftBox.w + midGap * 0.5;
      const midY = leftBox.y + leftBox.h * 0.5;
      ctx.font = F.monoBold;
      ctx.fillStyle = p.amber || '#D49B38';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('A', midX, midY - 6);
      LK.drawArrow(ctx, leftBox.x + leftBox.w + 5, midY, rightBox.x - 5, midY, p.amber || '#D49B38', 2.0, 8);

      function setupPlane(box) {
        const cx = box.x + box.w * 0.5;
        const cy = box.y + box.h * 0.5;
        const sc = Math.min(box.w, box.h) * 0.34;
        ctx.fillStyle = p.surface || '#1C1C1A';
        ctx.fillRect(box.x, box.y, box.w, box.h);
        ctx.strokeStyle = LK.withAlpha(p.axis || '#9E988C', 0.35);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(box.x, cy);
        ctx.lineTo(box.x + box.w, cy);
        ctx.moveTo(cx, box.y);
        ctx.lineTo(cx, box.y + box.h);
        ctx.stroke();
        return {
          cx: cx,
          cy: cy,
          sc: sc,
          toX: function (vx) { return cx + vx * sc; },
          toY: function (vy) { return cy - vy * sc; }
        };
      }

      /* LEFT PANEL: Input Space (unit circle, v1, v2, x, preimage ellipse, dx) */
      const L = setupPlane(leftBox);
      ctx.save();
      ctx.beginPath();
      ctx.rect(leftBox.x, leftBox.y, leftBox.w, leftBox.h);
      ctx.clip();

      /* Unit circle */
      ctx.strokeStyle = LK.withAlpha(p.textMuted || '#9E988C', 0.65);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(L.cx, L.cy, L.sc, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      /* Preimage ellipse of perturbation ball around xTrue */
      const rxPre = sys.inv1 * sys.dbMag;
      const ryPre = sys.inv2 * sys.dbMag;
      ctx.strokeStyle = LK.withAlpha(p.cardinal || '#D14D41', 0.62);
      ctx.fillStyle = LK.withAlpha(p.cardinal || '#D14D41', 0.11);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (2 * Math.PI * i) / 72;
        const px = sys.xTrue[0] + rxPre * Math.cos(a) * sys.v1[0] + ryPre * Math.sin(a) * sys.v2[0];
        const py = sys.xTrue[1] + rxPre * Math.cos(a) * sys.v1[1] + ryPre * Math.sin(a) * sys.v2[1];
        if (i === 0) ctx.moveTo(L.toX(px), L.toY(py));
        else ctx.lineTo(L.toX(px), L.toY(py));
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Right singular vectors v1, v2 */
      LK.drawArrow(ctx, L.cx, L.cy, L.toX(sys.v1[0]), L.toY(sys.v1[1]), p.teal || '#52A391', 2.2, 9);
      LK.drawArrow(ctx, L.cx, L.cy, L.toX(sys.v2[0]), L.toY(sys.v2[1]), p.cardinal || '#D14D41', 2.2, 9);

      /* True solution x and perturbation response dx */
      const xTipX = L.toX(sys.xTrue[0]);
      const xTipY = L.toY(sys.xTrue[1]);
      LK.drawArrow(ctx, L.cx, L.cy, xTipX, xTipY, p.blue || '#6B96C2', 2.4, 9);

      /* Clamp visual arrow tip cleanly inside frame if ||dx|| overflows */
      const dxEndX = L.toX(sys.xTrue[0] + sys.dx[0]);
      const dxEndY = L.toY(sys.xTrue[1] + sys.dx[1]);
      const dxClipped = dxEndX < leftBox.x + 8 || dxEndX > leftBox.x + leftBox.w - 8 ||
        dxEndY < leftBox.y + 8 || dxEndY > leftBox.y + leftBox.h - 8;
      LK.drawArrow(ctx, xTipX, xTipY, dxEndX, dxEndY, p.amber || '#D49B38', 2.8, 10);

      /* Clean non-overlapping labels inside Left panel */
      ctx.font = F.monoBold;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const pV1 = clampLabelPos(L.toX(sys.v1[0] * 1.20), L.toY(sys.v1[1] * 1.20), 26, 18, leftBox, 8);
      ctx.fillStyle = LK.withAlpha(p.surface || p.canvasBg || p.bg, 0.88);
      ctx.fillRect(pV1.x - 13, pV1.y - 9, 26, 18);
      ctx.fillStyle = p.teal || '#52A391';
      ctx.fillText('v\u2081', pV1.x, pV1.y);

      const pV2 = clampLabelPos(L.toX(sys.v2[0] * 1.20), L.toY(sys.v2[1] * 1.20), 26, 18, leftBox, 8);
      ctx.fillStyle = LK.withAlpha(p.surface || p.canvasBg || p.bg, 0.88);
      ctx.fillRect(pV2.x - 13, pV2.y - 9, 26, 18);
      ctx.fillStyle = p.cardinal || '#D14D41';
      ctx.fillText('v\u2082', pV2.x, pV2.y);

      const dxTag = dxClipped
        ? ('||\u03b4x||=' + (sys.dxNorm >= 100 ? fmtSciSafe(sys.dxNorm, 1) : fmtNum(sys.dxNorm, 1)) + ' \u2197')
        : ('\u03b4x (' + fmtNum(sys.dxNorm, 2) + ')');
      ctx.font = F.mono;
      const tagW = Math.min(ctx.measureText(dxTag).width + 10, leftBox.w - 12);
      ctx.fillStyle = LK.withAlpha(p.canvasBg || p.bg, 0.90);
      ctx.fillRect(leftBox.x + 6, leftBox.y + leftBox.h - 26, tagW, 20);
      ctx.fillStyle = p.amber || '#D49B38';
      ctx.textAlign = 'left';
      drawFitted(ctx, dxTag, leftBox.x + 11, leftBox.y + leftBox.h - 16, tagW - 8);
      ctx.restore();

      ctx.strokeStyle = p.borderStrong || p.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(leftBox.x + 0.5, leftBox.y + 0.5, leftBox.w - 1, leftBox.h - 1);

      /* RIGHT PANEL: Output Space (mapped ellipse, sig1*u1, sig2*u2, b, db ball) */
      const R = setupPlane(rightBox);
      ctx.save();
      ctx.beginPath();
      ctx.rect(rightBox.x, rightBox.y, rightBox.w, rightBox.h);
      ctx.clip();

      /* Mapped ellipse A(unit circle) */
      ctx.strokeStyle = LK.withAlpha(p.teal || '#52A391', 0.78);
      ctx.fillStyle = LK.withAlpha(p.teal || '#52A391', 0.08);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (2 * Math.PI * i) / 72;
        const ex = sys.sig1 * Math.cos(a) * sys.u1[0] + sys.sig2 * Math.sin(a) * sys.u2[0];
        const ey = sys.sig1 * Math.cos(a) * sys.u1[1] + sys.sig2 * Math.sin(a) * sys.u2[1];
        if (i === 0) ctx.moveTo(R.toX(ex), R.toY(ey));
        else ctx.lineTo(R.toX(ex), R.toY(ey));
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Semi-axes sigma1 u1 and sigma2 u2 */
      LK.drawArrow(ctx, R.cx, R.cy, R.toX(sys.sig1 * sys.u1[0]), R.toY(sys.sig1 * sys.u1[1]), p.teal || '#52A391', 2.2, 9);
      const visSig2 = Math.max(sys.sig2, 0.14);
      LK.drawArrow(ctx, R.cx, R.cy, R.toX(visSig2 * sys.u2[0]), R.toY(visSig2 * sys.u2[1]), p.cardinal || '#D14D41', 2.0, 8);

      /* Vector b and circular perturbation ball ||db|| */
      const bTipX = R.toX(sys.b[0]);
      const bTipY = R.toY(sys.b[1]);
      LK.drawArrow(ctx, R.cx, R.cy, bTipX, bTipY, p.blue || '#6B96C2', 2.4, 9);

      const dbRadPx = Math.max(6, sys.dbMag * R.sc);
      ctx.strokeStyle = LK.withAlpha(p.amber || '#D49B38', 0.75);
      ctx.fillStyle = LK.withAlpha(p.amber || '#D49B38', 0.16);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(bTipX, bTipY, dbRadPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      /* Perturbation arrow db (scaled slightly for visual clarity if tiny) */
      const dbEndX = bTipX + (sys.db[0] / Math.max(sys.dbMag, 1e-12)) * Math.max(dbRadPx, 14);
      const dbEndY = bTipY - (sys.db[1] / Math.max(sys.dbMag, 1e-12)) * Math.max(dbRadPx, 14);
      LK.drawArrow(ctx, bTipX, bTipY, dbEndX, dbEndY, p.amber || '#D49B38', 2.6, 8);

      ctx.font = F.monoBold;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const pU1 = clampLabelPos(R.toX(sys.u1[0] * 1.20), R.toY(sys.u1[1] * 1.20), 46, 18, rightBox, 8);
      ctx.fillStyle = LK.withAlpha(p.surface || p.canvasBg || p.bg, 0.88);
      ctx.fillRect(pU1.x - 23, pU1.y - 9, 46, 18);
      ctx.fillStyle = p.teal || '#52A391';
      ctx.fillText('\u03c3\u2081u\u2081', pU1.x, pU1.y);

      const u2Dist = Math.max(visSig2 + 0.30, 0.56);
      const pU2 = clampLabelPos(R.toX(sys.u2[0] * u2Dist), R.toY(sys.u2[1] * u2Dist), 46, 18, rightBox, 8);
      ctx.fillStyle = LK.withAlpha(p.surface || p.canvasBg || p.bg, 0.88);
      ctx.fillRect(pU2.x - 23, pU2.y - 9, 46, 18);
      ctx.fillStyle = p.cardinal || '#D14D41';
      ctx.fillText('\u03c3\u2082u\u2082', pU2.x, pU2.y);

      const dragTxt = 'drag \u03b4b (8%)';
      ctx.font = F.mono;
      const dragW = Math.min(ctx.measureText(dragTxt).width + 10, rightBox.w - 12);
      ctx.fillStyle = LK.withAlpha(p.canvasBg || p.bg, 0.90);
      ctx.fillRect(rightBox.x + 6, rightBox.y + rightBox.h - 26, dragW, 20);
      ctx.fillStyle = p.amber || '#D49B38';
      ctx.textAlign = 'left';
      drawFitted(ctx, dragTxt, rightBox.x + 11, rightBox.y + rightBox.h - 16, dragW - 8);
      ctx.restore();

      ctx.strokeStyle = p.borderStrong || p.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(rightBox.x + 0.5, rightBox.y + 0.5, rightBox.w - 1, rightBox.h - 1);
      ctx.restore();
    }

    function updatePhiFromPointer(e) {
      const rb = state.rightBox;
      if (!rb) return;
      const rect = shell.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (px < rb.x - 10) return;
      const sys = computeSystem();
      const cx = rb.x + rb.w * 0.5;
      const cy = rb.y + rb.h * 0.5;
      const sc = Math.min(rb.w, rb.h) * 0.34;
      const bx = cx + sys.b[0] * sc;
      const by = cy - sys.b[1] * sc;
      let deg = (Math.atan2(-(py - by), px - bx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      state.phiDeg = Math.round(deg / 3) * 3;
      phiSlider.setValue(state.phiDeg, true);
      render();
    }

    shell.canvas.addEventListener('pointerdown', function (e) {
      if (!state.rightBox) return;
      const rect = shell.canvas.getBoundingClientRect();
      if (e.clientX - rect.left >= state.rightBox.x) {
        state.dragging = true;
        shell.canvas.setPointerCapture && shell.canvas.setPointerCapture(e.pointerId);
        updatePhiFromPointer(e);
      }
    });
    shell.canvas.addEventListener('pointermove', function (e) {
      if (state.dragging) updatePhiFromPointer(e);
    });
    shell.canvas.addEventListener('pointerup', function () { state.dragging = false; });
    shell.canvas.addEventListener('pointercancel', function () { state.dragging = false; });

    function render(pal) {
      draw(pal);
    }

    render(palOf(api));

    return {
      onResize: function () { draw(palOf(api)); },
      onThemeChange: function (pal) { draw(pal); },
      onSlideEnter: function () { render(palOf(api)); },
      _controls: { modeSeg: modeSeg, lamSlider: lamSlider, kappaSlider: kappaSlider, phiSlider: phiSlider }
    };
  });

  /* ========================================================================
     LAB 7: sparse-formats-lab
     Interactive Sparse Storage Format Inspector powered by
     denseToCOO, denseToCSR, denseToCSC, denseToBSR.
     Clicking/hovering any nonzero cell in the spy matrix highlights its
     exact indices in the parallel flat arrays on the right.
     ======================================================================== */
  EduDeck.registerLab('sparse-formats-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 325,
      ariaLabel: 'Sparse matrix storage formats inspector'
    });

    const state = {
      format: 'csr',
      matrixKey: 'banded',
      dense: null,
      csr: null,
      csc: null,
      coo: null,
      bsr: null,
      selected: { r: 0, c: 1 },
      hovered: null,
      spyBox: null
    };

    const fmtSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Storage Format',
      value: 'csr',
      options: [
        { value: 'csr', label: 'CSR', title: 'Compressed Sparse Row (seqaij)' },
        { value: 'csc', label: 'CSC', title: 'Compressed Sparse Column' },
        { value: 'coo', label: 'COO', title: 'Coordinate Triplets' },
        { value: 'bsr', label: 'BSR 2\u00d72', title: 'Block Sparse Row (seqbaij)' }
      ],
      onChange: function (v) {
        state.format = v;
        render();
      }
    });

    const matSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Matrix Pattern',
      value: 'banded',
      options: [
        { value: 'banded', label: 'Banded' },
        { value: 'block2', label: 'Block 2\u00d72' },
        { value: 'arrow', label: 'Arrow' }
      ],
      onChange: function (v) {
        state.matrixKey = v;
        rebuild();
        render();
      }
    });

    function buildSparseMatrix(key) {
      const ker = K();
      if (key === 'banded') {
        return ker.csrToDense(ker.buildGrid2DGraph(3, 2, 5).csr);
      }
      if (key === 'arrow') {
        return ker.csrToDense(ker.buildArrowGraph(6, { hub: 0 }).csr);
      }
      /* 6x6 Block 2x2: 3x3 block matrix with 5 dense integer 2x2 blocks (20 nnz) */
      return [
        [4, -1, -2, 1, 0, 0],
        [-1, 4, 1, -2, 0, 0],
        [-2, 1, 4, -1, 0, 0],
        [1, -2, -1, 4, 0, 0],
        [0, 0, 0, 0, 4, -1],
        [0, 0, 0, 0, -1, 4]
      ];
    }

    function rebuild() {
      const ker = K();
      state.dense = buildSparseMatrix(state.matrixKey);
      state.csr = ker.denseToCSR(state.dense, 0);
      state.csc = ker.denseToCSC(state.dense, 0);
      state.coo = ker.denseToCOO(state.dense, 0);
      state.bsr = ker.denseToBSR(state.dense, 2, 0);

      /* Default to an informative off-diagonal nonzero */
      let pick = { r: 0, c: 0 };
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          if (r !== c && Math.abs(state.dense[r][c]) > 0) {
            pick = { r: r, c: c };
            break;
          }
        }
        if (pick.r !== pick.c) break;
      }
      state.selected = pick;
      state.hovered = null;
    }

    function getActiveCell() {
      return state.hovered || state.selected;
    }

    function findEntryInfo(cell) {
      if (!cell) return { idx: -1, sliceStart: -1, sliceEnd: -1, ptrIdx: -1, blockIdx: -1 };
      const r = cell.r;
      const c = cell.c;
      if (state.format === 'csr') {
        const s = state.csr.rowPtr[r];
        const e = state.csr.rowPtr[r + 1];
        let idx = -1;
        for (let p = s; p < e; p++) {
          if (state.csr.colIdx[p] === c) { idx = p; break; }
        }
        return { idx: idx, sliceStart: s, sliceEnd: e, ptrIdx: r };
      }
      if (state.format === 'csc') {
        const s = state.csc.colPtr[c];
        const e = state.csc.colPtr[c + 1];
        let idx = -1;
        for (let p = s; p < e; p++) {
          if (state.csc.rowIdx[p] === r) { idx = p; break; }
        }
        return { idx: idx, sliceStart: s, sliceEnd: e, ptrIdx: c };
      }
      if (state.format === 'coo') {
        let idx = -1;
        for (let p = 0; p < state.coo.nnz; p++) {
          if (state.coo.rowIdx[p] === r && state.coo.colIdx[p] === c) { idx = p; break; }
        }
        return { idx: idx, sliceStart: idx, sliceEnd: idx >= 0 ? idx + 1 : -1, ptrIdx: -1 };
      }
      /* BSR 2x2 */
      const br = Math.floor(r / 2);
      const bc = Math.floor(c / 2);
      const s = state.bsr.blockRowPtr[br];
      const e = state.bsr.blockRowPtr[br + 1];
      let bIdx = -1;
      for (let p = s; p < e; p++) {
        if (state.bsr.blockColIdx[p] === bc) { bIdx = p; break; }
      }
      return { idx: bIdx, sliceStart: s, sliceEnd: e, ptrIdx: br, br: br, bc: bc, localR: r % 2, localC: c % 2 };
    }

    function drawArrayStrip(ctx, x, y, maxW, label, arr, pal, opts) {
      const o = opts || {};
      ctx.save();
      ctx.font = F.monoBold;
      ctx.fillStyle = o.labelColor || (pal.inkStrong || pal.text);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawFitted(ctx, label, x, y, maxW);

      const boxY0 = y + 20;
      const cellW = o.cellW || 34;
      const cellH = o.cellH || 24;
      const colsPerRow = Math.max(1, Math.floor(maxW / cellW));
      const rowsUsed = Math.ceil(arr.length / colsPerRow);

      for (let i = 0; i < arr.length; i++) {
        const rr = Math.floor(i / colsPerRow);
        const cc = i % colsPerRow;
        const bx = x + cc * cellW;
        const by = boxY0 + rr * (cellH + 2);
        if (o.maxBottom && by + cellH > o.maxBottom) continue;

        const isExact = (typeof o.exactIdx === 'number' && i === o.exactIdx) ||
          (Array.isArray(o.exactPair) && (i === o.exactPair[0] || i === o.exactPair[1]));
        const inSlice = typeof o.sliceStart === 'number' && i >= o.sliceStart && i < o.sliceEnd;

        let bg = pal.surface || '#1C1C1A';
        let stroke = pal.border || 'rgba(236, 232, 224, 0.14)';
        if (isExact) {
          bg = o.exactColor || (pal.amber || '#D49B38');
          stroke = bg;
        } else if (inSlice) {
          bg = LK.withAlpha(o.sliceColor || (pal.teal || '#52A391'), 0.24);
          stroke = o.sliceColor || (pal.teal || '#52A391');
        }

        ctx.fillStyle = bg;
        ctx.fillRect(bx, by, cellW - 2, cellH);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = isExact ? 1.6 : 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, cellW - 3, cellH - 1);

        const valStr = typeof o.formatItem === 'function' ? o.formatItem(arr[i]) : String(arr[i]);
        ctx.font = F.mono;
        ctx.fillStyle = isExact ? lumContrast(bg) : (pal.inkStrong || pal.text);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawFitted(ctx, valStr, bx + (cellW - 2) * 0.5, by + cellH * 0.5, cellW - 4);
      }

      ctx.restore();
      return boxY0 + rowsUsed * (cellH + 2) + 8;
    }

    function updateReadout() {
      const n = 6;
      const nnz = state.csr.nnz;
      const denseBytes = n * n * 8;
      let spBytes;
      let petscType;
      if (state.format === 'csr') {
        spBytes = nnz * 12 + (n + 1) * 4;
        petscType = 'seqaij';
      } else if (state.format === 'csc') {
        spBytes = nnz * 12 + (n + 1) * 4;
        petscType = 'CSC (transp.)';
      } else if (state.format === 'coo') {
        spBytes = nnz * 16;
        petscType = 'COO assembly';
      } else {
        spBytes = state.bsr.storedScalars * 8 + state.bsr.nnzBlocks * 4 + (state.bsr.nBlocks + 1) * 4;
        petscType = 'seqbaij (bs=2)';
      }

      const density = 100 * (nnz / (n * n));
      const nnzVal = state.format === 'bsr'
        ? (state.bsr.nnzBlocks + ' blks (' + state.bsr.storedScalars + ' val)')
        : (nnz + ' (' + density.toFixed(0) + '% dense)');

      shell.setReadout([
        { key: 'nnz', val: nnzVal },
        { key: 'Bytes (Sp / Den)', val: spBytes + ' B / ' + denseBytes + ' B' },
        { key: 'PETSc', val: petscType }
      ]);
    }

    function draw(pal) {
      const p = pal || palOf(api);
      const fitted = fitStageCanvas(shell, 345, 580, 480);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 40 || h < 40) return;

      LK.clearCanvas(ctx, w, h, p);

      const pad = 10;
      const gap = 12;
      const n = 6;
      const isStacked = fitted.isStacked;
      const innerW = Math.max(120, w - pad * 2);

      let leftW;
      let arrX;
      let arrY;
      let arrW;
      let titleH;
      let idxPad;
      let footH;
      let side;
      let bx;
      let by;

      if (isStacked) {
        titleH = 24;
        idxPad = 22;
        footH = 22;
        const needArrH = state.format === 'coo' ? 274 : (state.format === 'bsr' ? 274 : 250);
        side = Math.max(108, Math.min(180, innerW - idxPad - 12, h - pad * 2 - titleH - idxPad - footH - 16 - needArrH));
        bx = Math.round((w - side) * 0.5 + idxPad * 0.25);
        by = Math.round(pad + titleH + idxPad);
        leftW = innerW;
        arrX = pad;
        arrW = innerW;
        arrY = by + side + footH + 14;
      } else {
        leftW = Math.max(165, Math.min(Math.round(w * 0.38), h - 30));
        arrX = pad + leftW + gap;
        arrW = Math.max(160, w - arrX - pad);
        arrY = pad;
        titleH = 26;
        idxPad = 24;
        footH = 24;
        side = Math.max(120, Math.min(leftW - idxPad - 8, h - titleH - idxPad - footH - 8));
        bx = Math.round(pad + idxPad + (leftW - idxPad - side) * 0.5);
        by = Math.round(pad + titleH + idxPad + (h - pad * 2 - titleH - idxPad - footH - side) * 0.5);
      }

      const cell = side / n;
      state.spyBox = { x: bx, y: by, w: side, h: side, cell: cell, n: n };

      const active = getActiveCell();
      const info = findEntryInfo(active);

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = p.inkStrong || p.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const spyTitle = ctx.measureText('Matrix A (hover/click)').width <= leftW - 6 ? 'Matrix A (hover/click)' : 'Matrix A';
      drawFitted(ctx, spyTitle, isStacked ? w * 0.5 : (bx + side * 0.5), pad, leftW - 6);

      ctx.fillStyle = p.surface || '#1C1C1A';
      ctx.fillRect(bx, by, side, side);

      /* Highlight active row / col / block band */
      if (active) {
        if (state.format === 'csr') {
          ctx.fillStyle = LK.withAlpha(p.teal || '#52A391', 0.14);
          ctx.fillRect(bx, by + active.r * cell, side, cell);
        } else if (state.format === 'csc') {
          ctx.fillStyle = LK.withAlpha(p.teal || '#52A391', 0.14);
          ctx.fillRect(bx + active.c * cell, by, cell, side);
        } else if (state.format === 'bsr') {
          const br = Math.floor(active.r / 2);
          const bc = Math.floor(active.c / 2);
          ctx.fillStyle = LK.withAlpha(p.teal || '#52A391', 0.16);
          ctx.fillRect(bx + bc * 2 * cell, by + br * 2 * cell, cell * 2, cell * 2);
        }
      }

      /* Draw cells */
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const v = state.dense[r][c];
          const isNz = Math.abs(v) > 0;
          const isAct = active && active.r === r && active.c === c;
          const cx = bx + c * cell;
          const cy = by + r * cell;

          if (isNz) {
            const bg = isAct
              ? (p.amber || '#D49B38')
              : (r === c ? (p.teal || '#52A391') : (p.blue || '#6B96C2'));
            ctx.fillStyle = isAct ? bg : LK.withAlpha(bg, 0.80);
            ctx.fillRect(cx + 2, cy + 2, cell - 4, cell - 4);
            if (cell >= 28) {
              const vTxt = fmtCompactCell(v);
              ctx.font = F.mono;
              if (ctx.measureText(vTxt).width <= cell - 4) {
                ctx.fillStyle = lumContrast(bg);
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(vTxt, cx + cell * 0.5, cy + cell * 0.5);
              }
            }
          }
        }
      }

      /* Grid lines */
      ctx.strokeStyle = p.border || 'rgba(236, 232, 224, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i < n; i++) {
        const px = Math.round(bx + i * cell) + 0.5;
        const py = Math.round(by + i * cell) + 0.5;
        ctx.beginPath();
        ctx.moveTo(px, by);
        ctx.lineTo(px, by + side);
        ctx.moveTo(bx, py);
        ctx.lineTo(bx + side, py);
        ctx.stroke();
      }

      /* Dashed 2x2 block guides in BSR mode */
      if (state.format === 'bsr') {
        ctx.save();
        ctx.strokeStyle = p.inkStrong || p.text;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        for (let b = 2; b < n; b += 2) {
          ctx.beginPath();
          ctx.moveTo(bx + b * cell, by);
          ctx.lineTo(bx + b * cell, by + side);
          ctx.moveTo(bx, by + b * cell);
          ctx.lineTo(bx + side, by + b * cell);
          ctx.stroke();
        }
        ctx.restore();
      }

      /* Active cell highlight ring */
      if (active) {
        ctx.strokeStyle = p.amber || '#D49B38';
        ctx.lineWidth = 2.4;
        ctx.strokeRect(bx + active.c * cell + 1, by + active.r * cell + 1, cell - 2, cell - 2);
      }

      /* Outer border + row/col indices */
      ctx.strokeStyle = p.borderStrong || p.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, side - 1, side - 1);

      ctx.font = F.mono;
      ctx.fillStyle = p.textMuted || '#9E988C';
      for (let i = 0; i < n; i++) {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i), bx - 7, by + (i + 0.5) * cell);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(String(i), bx + (i + 0.5) * cell, by - 5);
      }

      /* Active coordinate readout under spy */
      if (active) {
        ctx.font = F.mono;
        ctx.fillStyle = p.amber || '#D49B38';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        drawFitted(
          ctx,
          'A[' + active.r + ',' + active.c + '] = ' + fmtCompactCell(state.dense[active.r][active.c]),
          isStacked ? w * 0.5 : (bx + side * 0.5),
          by + side + 6,
          leftW - 6
        );
      }

      if (isStacked) {
        ctx.strokeStyle = p.border || 'rgba(236, 232, 224, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad, arrY - 7.5);
        ctx.lineTo(w - pad, arrY - 7.5);
        ctx.stroke();
      }

      /* Right / Bottom Panel: Parallel Flat Arrays */
      let curY = arrY;
      ctx.font = F.title;
      ctx.fillStyle = p.inkStrong || p.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const fmtTitle = {
        csr: 'CSR Arrays (Row-Major)',
        csc: 'CSC Arrays (Col-Major)',
        coo: 'COO Triplet Arrays',
        bsr: 'BSR 2\u00d72 Block Arrays'
      }[state.format];
      drawFitted(ctx, fmtTitle, arrX, curY, arrW);
      curY += isStacked ? 26 : 28;

      const arrCellW = Math.min(34, Math.max(26, Math.floor(arrW / 10)));
      const arrCellH = 23;
      const maxBottom = h - 6;

      if (state.format === 'csr') {
        const ptrLbl = info.ptrIdx >= 0
          ? ('row_ptr[' + info.ptrIdx + '..' + (info.ptrIdx + 1) + '] = [' + info.sliceStart + ', ' + info.sliceEnd + ')')
          : 'row_ptr[]';
        curY = drawArrayStrip(ctx, arrX, curY, arrW, ptrLbl, state.csr.rowPtr, p, {
          cellW: arrCellW,
          cellH: arrCellH,
          maxBottom: maxBottom,
          exactPair: info.ptrIdx >= 0 ? [info.ptrIdx, info.ptrIdx + 1] : null,
          exactColor: p.teal || '#52A391'
        });
        curY = drawArrayStrip(ctx, arrX, curY, arrW, 'col_idx[] (p=' + (info.idx >= 0 ? info.idx : '-') + ')', state.csr.colIdx, p, {
          cellW: arrCellW,
          cellH: arrCellH,
          maxBottom: maxBottom,
          sliceStart: info.sliceStart,
          sliceEnd: info.sliceEnd,
          exactIdx: info.idx,
          exactColor: p.amber || '#D49B38',
          sliceColor: p.teal || '#52A391'
        });
        drawArrayStrip(ctx, arrX, curY, arrW, 'val[]', state.csr.val, p, {
          cellW: arrCellW,
          cellH: arrCellH,
          maxBottom: maxBottom,
          sliceStart: info.sliceStart,
          sliceEnd: info.sliceEnd,
          exactIdx: info.idx,
          exactColor: p.amber || '#D49B38',
          sliceColor: p.teal || '#52A391',
          formatItem: fmtCompactCell
        });
      } else if (state.format === 'csc') {
        const ptrLbl = info.ptrIdx >= 0
          ? ('col_ptr[' + info.ptrIdx + '..' + (info.ptrIdx + 1) + '] = [' + info.sliceStart + ', ' + info.sliceEnd + ')')
          : 'col_ptr[]';
        curY = drawArrayStrip(ctx, arrX, curY, arrW, ptrLbl, state.csc.colPtr, p, {
          cellW: arrCellW,
          cellH: arrCellH,
          maxBottom: maxBottom,
          exactPair: info.ptrIdx >= 0 ? [info.ptrIdx, info.ptrIdx + 1] : null,
          exactColor: p.teal || '#52A391'
        });
        curY = drawArrayStrip(ctx, arrX, curY, arrW, 'row_idx[] (p=' + (info.idx >= 0 ? info.idx : '-') + ')', state.csc.rowIdx, p, {
          cellW: arrCellW,
          cellH: arrCellH,
          maxBottom: maxBottom,
          sliceStart: info.sliceStart,
          sliceEnd: info.sliceEnd,
          exactIdx: info.idx,
          exactColor: p.amber || '#D49B38',
          sliceColor: p.teal || '#52A391'
        });
        drawArrayStrip(ctx, arrX, curY, arrW, 'val[]', state.csc.val, p, {
          cellW: arrCellW,
          cellH: arrCellH,
          maxBottom: maxBottom,
          sliceStart: info.sliceStart,
          sliceEnd: info.sliceEnd,
          exactIdx: info.idx,
          exactColor: p.amber || '#D49B38',
          sliceColor: p.teal || '#52A391',
          formatItem: fmtCompactCell
        });
      } else if (state.format === 'coo') {
        curY = drawArrayStrip(ctx, arrX, curY, arrW, 'row_idx[] (p=' + (info.idx >= 0 ? info.idx : '-') + ')', state.coo.rowIdx, p, {
          cellW: arrCellW,
          cellH: arrCellH,
          maxBottom: maxBottom,
          exactIdx: info.idx,
          exactColor: p.amber || '#D49B38'
        });
        curY = drawArrayStrip(ctx, arrX, curY, arrW, 'col_idx[]', state.coo.colIdx, p, {
          cellW: arrCellW,
          cellH: arrCellH,
          maxBottom: maxBottom,
          exactIdx: info.idx,
          exactColor: p.amber || '#D49B38'
        });
        drawArrayStrip(ctx, arrX, curY, arrW, 'val[]', state.coo.val, p, {
          cellW: arrCellW,
          cellH: arrCellH,
          maxBottom: maxBottom,
          exactIdx: info.idx,
          exactColor: p.amber || '#D49B38',
          formatItem: fmtCompactCell
        });
      } else {
        /* BSR 2x2 */
        const blkCellW = Math.min(36, Math.max(28, Math.floor(arrW / Math.max(1, state.bsr.blockColIdx.length))));
        curY = drawArrayStrip(ctx, arrX, curY, arrW, 'blk_row_ptr[]', state.bsr.blockRowPtr, p, {
          cellW: blkCellW,
          cellH: arrCellH,
          maxBottom: maxBottom,
          exactPair: info.ptrIdx >= 0 ? [info.ptrIdx, info.ptrIdx + 1] : null,
          exactColor: p.teal || '#52A391'
        });
        curY = drawArrayStrip(ctx, arrX, curY, arrW, 'blk_col_idx[]', state.bsr.blockColIdx, p, {
          cellW: blkCellW,
          cellH: arrCellH,
          maxBottom: maxBottom,
          sliceStart: info.sliceStart,
          sliceEnd: info.sliceEnd,
          exactIdx: info.idx,
          exactColor: p.amber || '#D49B38',
          sliceColor: p.teal || '#52A391'
        });

        /* Draw 2x2 dense block cards */
        ctx.font = F.monoBold;
        ctx.fillStyle = p.inkStrong || p.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        drawFitted(ctx, 'blocks[] (2\u00d72 dense)', arrX, curY, arrW);
        curY += 22;

        const cardW = arrW < 360 ? 62 : 68;
        const cardH = 48;
        const cardGap = arrW < 360 ? 6 : 8;
        const perRow = Math.max(2, Math.floor((arrW + cardGap) / (cardW + cardGap)));
        for (let bi = 0; bi < state.bsr.blocks.length; bi++) {
          const brRow = Math.floor(bi / perRow);
          const brCol = bi % perRow;
          const cx = arrX + brCol * (cardW + cardGap);
          const cy = curY + brRow * (cardH + cardGap);
          if (cy + cardH > h - 6) break;

          const isSelBlk = bi === info.idx;
          ctx.fillStyle = isSelBlk ? LK.withAlpha(p.teal || '#52A391', 0.16) : (p.surface || '#1C1C1A');
          ctx.fillRect(cx, cy, cardW, cardH);

          const blk = state.bsr.blocks[bi];
          const cw = cardW * 0.5;
          const ch = cardH * 0.5;
          for (let lr = 0; lr < 2; lr++) {
            for (let lc = 0; lc < 2; lc++) {
              const isSelCell = isSelBlk && lr === info.localR && lc === info.localC;
              if (isSelCell) {
                ctx.fillStyle = p.amber || '#D49B38';
                ctx.fillRect(cx + lc * cw + 1, cy + lr * ch + 1, cw - 2, ch - 2);
              }
              ctx.font = F.mono;
              ctx.fillStyle = isSelCell
                ? lumContrast(p.amber || '#D49B38')
                : (Math.abs(blk[lr][lc]) > 0 ? (p.inkStrong || p.text) : (p.textMuted || '#9E988C'));
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(fmtCompactCell(blk[lr][lc]), cx + (lc + 0.5) * cw, cy + (lr + 0.5) * ch);
            }
          }
          ctx.strokeStyle = isSelBlk ? (p.amber || '#D49B38') : (p.borderStrong || p.axis);
          ctx.lineWidth = isSelBlk ? 1.8 : 1;
          ctx.strokeRect(cx + 0.5, cy + 0.5, cardW - 1, cardH - 1);
        }
      }

      ctx.restore();
    }

    function hitSpyCell(e) {
      const sb = state.spyBox;
      if (!sb) return null;
      const rect = shell.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      if (px < sb.x || px >= sb.x + sb.w || py < sb.y || py >= sb.y + sb.h) return null;
      const c = Math.floor((px - sb.x) / sb.cell);
      const r = Math.floor((py - sb.y) / sb.cell);
      if (r < 0 || r >= sb.n || c < 0 || c >= sb.n) return null;
      if (Math.abs(state.dense[r][c]) > 0) return { r: r, c: c };
      return null;
    }

    shell.canvas.addEventListener('pointermove', function (e) {
      const hit = hitSpyCell(e);
      shell.canvas.style.cursor = hit ? 'pointer' : 'default';
      const prev = state.hovered;
      const changed = (hit && (!prev || prev.r !== hit.r || prev.c !== hit.c)) || (!hit && prev);
      if (changed) {
        state.hovered = hit;
        draw(palOf(api));
      }
    });
    shell.canvas.addEventListener('pointerleave', function () {
      if (state.hovered) {
        state.hovered = null;
        draw(palOf(api));
      }
    });
    shell.canvas.addEventListener('click', function (e) {
      const hit = hitSpyCell(e);
      if (hit) {
        state.selected = hit;
        draw(palOf(api));
      }
    });

    function render(pal) {
      updateReadout();
      draw(pal);
    }

    rebuild();
    render(palOf(api));

    return {
      onResize: function () { draw(palOf(api)); },
      onThemeChange: function (pal) { draw(pal); },
      onSlideEnter: function () { render(palOf(api)); },
      _controls: { fmtSeg: fmtSeg, matSeg: matSeg }
    };
  });

  /* ========================================================================
     LAB 8: fill-in-graph-lab
     Interactive Symbolic Elimination & Fill-In Graph Simulator powered by
     buildGrid2DGraph, buildArrowGraph, symbolicElimination.
     ======================================================================== */
  EduDeck.registerLab('fill-in-graph-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 280,
      ariaLabel: 'Symbolic Gaussian elimination graph and fill-in spy plot'
    });

    const state = {
      graphKey: 'arrow-first',
      graph: null,
      elim: null,
      stepK: 1,
      playing: false,
      accumSec: 0
    };

    const graphSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Graph Model',
      value: 'arrow-first',
      options: [
        { value: 'arrow-first', label: 'Hub First' },
        { value: 'arrow-last', label: 'Hub Last' },
        { value: 'lattice4', label: '4\u00d74 Lattice' }
      ],
      onChange: function (v) {
        state.graphKey = v;
        state.playing = false;
        playBtn.setLabel('Play');
        playBtn.setActive(false);
        rebuild();
        render();
      }
    });

    const stepSlider = LK.addSlider(shell.toolbar, {
      label: 'Step k',
      min: 0,
      max: 10,
      step: 1,
      value: 1,
      width: 145,
      format: function (v) { return Math.round(v) + '/' + (state.graph ? state.graph.n : 10); },
      onInput: function (v) {
        state.stepK = Math.round(v);
        render();
      }
    });

    const playBtn = LK.addButton(shell.toolbar, 'Play', function () {
      if (state.playing) {
        state.playing = false;
        playBtn.setLabel('Play');
        playBtn.setActive(false);
      } else {
        if (state.stepK >= state.graph.n) {
          state.stepK = 0;
          stepSlider.setValue(0, true);
        }
        state.playing = true;
        state.accumSec = 0;
        playBtn.setLabel('Pause');
        playBtn.setActive(true);
      }
    });

    function rebuild() {
      const ker = K();
      if (state.graphKey === 'arrow-first') {
        state.graph = ker.buildArrowGraph(10, { hub: 0 });
      } else if (state.graphKey === 'arrow-last') {
        state.graph = ker.buildArrowGraph(10, { hub: 'last' });
      } else {
        state.graph = ker.buildGrid2DGraph(4, 4, 5);
      }
      state.elim = ker.symbolicElimination(state.graph, ker.orderNatural(state.graph.n));
      state.stepK = state.graphKey === 'arrow-first' ? 1 : 2;
      stepSlider.input.max = String(state.graph.n);
      stepSlider.setValue(state.stepK, true);
    }

    function collectFillUpTo(k) {
      const earlier = [];
      const current = [];
      const steps = state.elim.steps;
      const lim = Math.min(k, steps.length);
      for (let s = 0; s < lim; s++) {
        const added = steps[s].addedEdges;
        for (let i = 0; i < added.length; i++) {
          if (s === lim - 1) current.push(added[i]);
          else earlier.push(added[i]);
        }
      }
      return { earlier: earlier, current: current, total: earlier.length + current.length };
    }

    function updateReadout() {
      const fillInfo = collectFillUpTo(state.stepK);
      const origNnz = state.elim.nnzA;
      const fillNnz = 2 * fillInfo.total;
      const ratio = origNnz > 0 ? (origNnz + fillNnz) / origNnz : 1;

      shell.setReadout([
        { key: 'nnz(A)', val: String(origNnz) },
        { key: 'nnz(L+U)', val: (origNnz + fillNnz) + ' (+' + fillNnz + ')' },
        { key: 'Fill Ratio', val: ratio.toFixed(2) + '\u00d7' }
      ]);
    }

    function drawGraphPanel(ctx, rect, pal, fillInfo) {
      const N = state.graph.n;
      const coords = state.graph.coords;
      const titleH = 26;
      const footH = 24;
      const pad = 22;

      /* Normalize coordinates cleanly into drawing frame */
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (let i = 0; i < N; i++) {
        if (coords[i].x < minX) minX = coords[i].x;
        if (coords[i].x > maxX) maxX = coords[i].x;
        if (coords[i].y < minY) minY = coords[i].y;
        if (coords[i].y > maxY) maxY = coords[i].y;
      }
      const spanX = Math.max(maxX - minX, 1e-6);
      const spanY = Math.max(maxY - minY, 1e-6);
      const boxW = Math.max(60, rect.w - 8);
      const boxH = Math.max(60, rect.h - titleH - footH - 8);
      const bx = Math.round(rect.x + 4);
      const by = Math.round(rect.y + titleH);

      const innerSide = Math.min(boxW - pad * 2, boxH - pad * 2);
      const ox = bx + (boxW - innerSide) * 0.5;
      const oy = by + (boxH - innerSide) * 0.5;

      const pos = new Array(N);
      for (let i = 0; i < N; i++) {
        pos[i] = {
          x: ox + ((coords[i].x - minX) / spanX) * innerSide,
          y: oy + ((coords[i].y - minY) / spanY) * innerSide
        };
      }

      ctx.save();
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong || pal.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawFitted(ctx, 'Elimination Graph G\u207d\u1d4f\u207e', bx + boxW * 0.5, rect.y + 4, boxW - 4);

      ctx.fillStyle = pal.surface || '#1C1C1A';
      ctx.fillRect(bx, by, boxW, boxH);

      /* Original edges */
      const origEdges = state.elim.origEdges;
      for (let i = 0; i < origEdges.length; i++) {
        const a = origEdges[i][0];
        const b = origEdges[i][1];
        const elimEdge = a < state.stepK || b < state.stepK;
        ctx.strokeStyle = elimEdge
          ? LK.withAlpha(pal.textMuted || '#9E988C', 0.20)
          : (pal.blue || '#6B96C2');
        ctx.lineWidth = elimEdge ? 1.0 : 1.7;
        ctx.beginPath();
        ctx.moveTo(pos[a].x, pos[a].y);
        ctx.lineTo(pos[b].x, pos[b].y);
        ctx.stroke();
      }

      /* Earlier fill-in edges */
      for (let i = 0; i < fillInfo.earlier.length; i++) {
        const a = fillInfo.earlier[i][0];
        const b = fillInfo.earlier[i][1];
        const elimEdge = a < state.stepK || b < state.stepK;
        ctx.strokeStyle = LK.withAlpha(pal.cardinal || '#D14D41', elimEdge ? 0.22 : 0.62);
        ctx.lineWidth = elimEdge ? 1.1 : 1.7;
        ctx.beginPath();
        ctx.moveTo(pos[a].x, pos[a].y);
        ctx.lineTo(pos[b].x, pos[b].y);
        ctx.stroke();
      }

      /* Newly created clique fill-in edges at step k */
      if (fillInfo.current.length > 0) {
        ctx.strokeStyle = pal.cardinal || '#D14D41';
        ctx.lineWidth = 2.4;
        for (let i = 0; i < fillInfo.current.length; i++) {
          const a = fillInfo.current[i][0];
          const b = fillInfo.current[i][1];
          ctx.beginPath();
          ctx.moveTo(pos[a].x, pos[a].y);
          ctx.lineTo(pos[b].x, pos[b].y);
          ctx.stroke();
        }
      }

      /* Nodes */
      const nodeR = LK.clamp(Math.floor(innerSide / (N > 12 ? 12.5 : 11)), 12, 15);
      const pivotNode = state.stepK > 0 ? state.stepK - 1 : 0;

      for (let i = 0; i < N; i++) {
        const isElim = i < state.stepK;
        const isPivot = i === pivotNode;
        const pt = pos[i];

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, nodeR, 0, Math.PI * 2);
        if (isPivot) {
          ctx.fillStyle = pal.amber || '#D49B38';
          ctx.fill();
          ctx.strokeStyle = pal.inkStrong || pal.text;
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (isElim) {
          ctx.fillStyle = pal.surface2 || pal.surface;
          ctx.fill();
          ctx.strokeStyle = LK.withAlpha(pal.textMuted || '#9E988C', 0.45);
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else {
          ctx.fillStyle = pal.teal || '#52A391';
          ctx.fill();
          ctx.strokeStyle = pal.canvasBg || pal.bg;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        ctx.font = F.mono;
        ctx.fillStyle = isPivot
          ? lumContrast(pal.amber || '#D49B38')
          : (isElim ? LK.withAlpha(pal.textMuted || '#9E988C', 0.65) : lumContrast(pal.teal || '#52A391'));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i), pt.x, pt.y + 0.5);
      }

      ctx.strokeStyle = pal.borderStrong || pal.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

      /* Compact footer status */
      ctx.font = F.mono;
      ctx.fillStyle = fillInfo.current.length > 0 ? (pal.cardinal || '#D14D41') : (pal.textMuted || '#9E988C');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const footTxt = state.stepK === 0
        ? 'Next pivot: v0'
        : ('Elim v' + (state.stepK - 1) + ': +' + fillInfo.current.length + ' clique edges');
      drawFitted(ctx, footTxt, bx + boxW * 0.5, by + boxH + 6, boxW - 4);
      ctx.restore();
    }

    function draw(pal) {
      const p = pal || palOf(api);
      const fitted = fitStageCanvas(shell, 280, 540, 480);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 40 || h < 40) return;

      LK.clearCanvas(ctx, w, h, p);

      const N = state.graph.n;
      const fillInfo = collectFillUpTo(state.stepK);
      const pad = 8;
      let leftRect;
      let rightRect;
      if (fitted.isStacked) {
        const gapV = 10;
        const topH = Math.round((h - 12 - gapV) * 0.50);
        const botH = h - 12 - gapV - topH;
        leftRect = { x: pad, y: 6, w: w - pad * 2, h: topH };
        rightRect = { x: pad, y: 6 + topH + gapV, w: w - pad * 2, h: botH };
      } else {
        const gap = 12;
        const halfW = Math.floor((w - pad * 2 - gap) * 0.5);
        leftRect = { x: pad, y: 6, w: halfW, h: h - 12 };
        rightRect = { x: pad + halfW + gap, y: 6, w: w - pad * 2 - gap - halfW, h: h - 12 };
      }

      drawGraphPanel(ctx, leftRect, p, fillInfo);

      /* Build L + U spy entries up to step k */
      const entries = [];
      for (let i = 0; i < N; i++) entries.push([i, i, 'diag']);
      const orig = state.elim.origEdges;
      for (let i = 0; i < orig.length; i++) {
        entries.push([orig[i][0], orig[i][1], 'orig']);
        entries.push([orig[i][1], orig[i][0], 'orig']);
      }
      for (let i = 0; i < fillInfo.earlier.length; i++) {
        const e = fillInfo.earlier[i];
        entries.push([e[0], e[1], 'fill']);
        entries.push([e[1], e[0], 'fill']);
      }
      for (let i = 0; i < fillInfo.current.length; i++) {
        const e = fillInfo.current[i];
        entries.push([e[0], e[1], 'fill']);
        entries.push([e[1], e[0], 'fill']);
      }

      LK.drawSparsitySpy(ctx, rightRect, N, entries, p, {
        title: 'Spy of L + U (k = ' + state.stepK + ')',
        showGrid: true,
        showDiagonal: true,
        showLegend: true,
        pivot: state.stepK > 0 ? state.stepK - 1 : 0
      });
    }

    function render(pal) {
      updateReadout();
      draw(pal);
    }

    rebuild();
    render(palOf(api));

    const stopLoop = api.registerAnimationLoop(function (dt) {
      if (!state.playing) return;
      state.accumSec += dt;
      if (state.accumSec >= 0.55) {
        state.accumSec = 0;
        if (state.stepK < state.graph.n) {
          state.stepK += 1;
          stepSlider.setValue(state.stepK, true);
          render(palOf(api));
        } else {
          state.playing = false;
          playBtn.setLabel('Play');
          playBtn.setActive(false);
        }
      }
    });

    return {
      onResize: function () { draw(palOf(api)); },
      onThemeChange: function (pal) { draw(pal); },
      onSlideEnter: function () { render(palOf(api)); },
      onSlideLeave: function () {
        state.playing = false;
        playBtn.setLabel('Play');
        playBtn.setActive(false);
      },
      destroy: function () {
        if (typeof stopLoop === 'function') stopLoop();
      },
      _controls: { graphSeg: graphSeg, stepSlider: stepSlider }
    };
  });

  /* ========================================================================
     LAB 9: reordering-lab
     Real Fill-Reducing Ordering Benchmark Lab powered by
     buildGrid2DGraph, orderNatural, orderRCM, orderMinDegree,
     orderNestedDissection2D, symbolicElimination.
     ======================================================================== */
  EduDeck.registerLab('reordering-lab', function (mountEl, api) {
    const shell = LK.createLabShell(mountEl, {
      stageMinHeight: 280,
      ariaLabel: 'Fill-reducing sparse matrix reordering benchmark lab'
    });

    const ORDER_META = [
      { id: 'natural', label: 'Natural', short: 'Natural', flag: 'natural' },
      { id: 'rcm', label: 'RCM', short: 'RCM', flag: 'rcm' },
      { id: 'amd', label: 'Min-Degree (AMD)', short: 'AMD', flag: 'qmd' },
      { id: 'nd', label: 'Nested Dissection', short: 'Nested Dis.', flag: 'nd' }
    ];

    const state = {
      ordering: 'nd',
      gridSize: 7,
      view: 'spy',
      cache: {}
    };

    const ordSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Ordering Strategy',
      value: 'nd',
      options: [
        { value: 'natural', label: 'Natural' },
        { value: 'rcm', label: 'RCM' },
        { value: 'amd', label: 'AMD', title: 'Minimum Degree (AMD)' },
        { value: 'nd', label: 'ND', title: 'Nested Dissection' }
      ],
      onChange: function (v) {
        state.ordering = v;
        render();
      }
    });

    const sizeSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Graph Size',
      value: 7,
      options: [
        { value: 7, label: '7\u00d77' },
        { value: 9, label: '9\u00d79' }
      ],
      onChange: function (v) {
        state.gridSize = Number(v);
        render();
      }
    });

    const viewSeg = LK.addSegControl(shell.toolbar, {
      ariaLabel: 'Display Mode',
      value: 'spy',
      options: [
        { value: 'spy', label: 'Spy + L' },
        { value: 'bars', label: 'Bars' }
      ],
      onChange: function (v) {
        state.view = v;
        render();
      }
    });

    function getBench(g) {
      if (state.cache[g]) return state.cache[g];
      const ker = K();
      const grid = ker.buildGrid2DGraph(g, g, 5);
      const N = grid.n;
      const perms = {
        natural: ker.orderNatural(N),
        rcm: ker.orderRCM(grid),
        amd: ker.orderMinDegree(grid),
        nd: ker.orderNestedDissection2D(g, g)
      };
      const results = {};
      ORDER_META.forEach(function (m) {
        results[m.id] = ker.symbolicElimination(grid, perms[m.id]);
      });
      state.cache[g] = { grid: grid, N: N, results: results };
      return state.cache[g];
    }

    function updateReadout() {
      const bench = getBench(state.gridSize);
      const cur = bench.results[state.ordering];
      const nat = bench.results.natural;
      const meta = ORDER_META.find(function (m) { return m.id === state.ordering; }) || ORDER_META[0];
      const ratio = nat.nnzL > 0 ? cur.nnzL / nat.nnzL : 1;

      shell.setReadout([
        { key: 'Bandwidth \u03b2', val: String(cur.bandwidth) },
        { key: 'nnz(L)', val: LK.fmtInt(cur.nnzL) },
        { key: 'Fill vs Natural', val: ratio.toFixed(2) + '\u00d7 (' + meta.flag + ')' }
      ]);
    }

    function drawSpyView(ctx, w, h, pal, bench, isStacked) {
      const N = bench.N;
      const cur = bench.results[state.ordering];
      const meta = ORDER_META.find(function (m) { return m.id === state.ordering; }) || ORDER_META[0];

      const pad = 8;
      let leftRect;
      let rightRect;
      if (isStacked) {
        const gapV = 10;
        const topH = Math.round((h - 12 - gapV) * 0.50);
        const botH = h - 12 - gapV - topH;
        leftRect = { x: pad, y: 6, w: w - pad * 2, h: topH };
        rightRect = { x: pad, y: 6 + topH + gapV, w: w - pad * 2, h: botH };
      } else {
        const gap = 14;
        const halfW = Math.floor((w - pad * 2 - gap) * 0.5);
        leftRect = { x: pad, y: 6, w: halfW, h: h - 12 };
        rightRect = { x: pad + halfW + gap, y: 6, w: w - pad * 2 - gap - halfW, h: h - 12 };
      }

      /* Left / Top: Permuted PAP^T */
      const papEntries = [];
      for (let i = 0; i < N; i++) papEntries.push([i, i, 'diag']);
      for (let i = 0; i < cur.origEdges.length; i++) {
        const e = cur.origEdges[i];
        papEntries.push([e[0], e[1], 'orig']);
        papEntries.push([e[1], e[0], 'orig']);
      }
      const papTitle = leftRect.w < 265 ? ('PAP\u1d40 (' + meta.short + ')') : ('Permuted PAP\u1d40 (' + meta.short + ')');
      LK.drawSparsitySpy(ctx, leftRect, N, papEntries, pal, {
        title: papTitle,
        showDiagonal: true,
        caption: 'Bandwidth \u03b2 = ' + cur.bandwidth
      });

      /* Right / Bottom: Symbolic Cholesky factor L (lower triangle: orig in teal, fill in cardinal) */
      const lEntries = [];
      for (let i = 0; i < N; i++) lEntries.push([i, i, 'diag']);
      for (let i = 0; i < cur.origEdges.length; i++) {
        const e = cur.origEdges[i];
        /* symbolicElimination stores [a, b] with a < b; lower triangle is row = b, col = a */
        lEntries.push([e[1], e[0], 'orig']);
      }
      for (let i = 0; i < cur.fillEdges.length; i++) {
        const e = cur.fillEdges[i];
        lEntries.push([e[1], e[0], 'fill']);
      }

      const lCaption = rightRect.w < 245
        ? ('nnz(L)=' + cur.nnzL + ' (+' + cur.fillEdges.length + ')')
        : ('nnz(L) = ' + cur.nnzL + ' (+' + cur.fillEdges.length + ' fill)');

      LK.drawSparsitySpy(ctx, rightRect, N, lEntries, pal, {
        title: 'Cholesky Factor L',
        showDiagonal: true,
        origColor: pal.teal || '#52A391',
        diagColor: pal.teal || '#52A391',
        fillColor: pal.cardinal || '#D14D41',
        caption: lCaption
      });
    }

    function drawCompareBars(ctx, w, h, pal, bench) {
      const pad = 12;
      const topH = 38;
      const footH = 14;
      const isNarrow = w < 420;
      const metrics = [
        { key: 'nnzL', title: 'nnz(L)', shortTitle: 'nnz(L)', color: pal.teal || '#52A391' },
        { key: 'bandwidth', title: 'Bandwidth \u03b2', shortTitle: 'Band \u03b2', color: pal.blue || '#6B96C2' },
        { key: 'flops', title: 'Cholesky FLOPs', shortTitle: 'FLOPs', color: pal.amber || '#D49B38' }
      ];

      ctx.save();
      ctx.font = F.sansBold;
      let maxLblW = 0;
      ORDER_META.forEach(function (m) {
        const lbl = isNarrow && m.id === 'nd' ? 'ND' : m.short;
        const tw = ctx.measureText(lbl).width;
        if (tw > maxLblW) maxLblW = tw;
      });
      const labelColW = Math.ceil(maxLblW) + (isNarrow ? 12 : 18);
      const colGap = w < 560 ? 10 : 20;
      const availW = Math.max(150, w - pad * 2 - labelColW - colGap * 2);
      const colW = availW / 3;

      const bodyY = pad + topH;
      const bodyH = Math.max(120, h - bodyY - footH);
      const rowH = bodyH / ORDER_META.length;
      const barH = Math.min(24, Math.max(16, rowH * 0.44));

      /* Column headers */
      ctx.font = F.title;
      ctx.fillStyle = pal.inkStrong || pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawFitted(ctx, 'Ordering', pad, pad + 4, labelColW - 4);

      for (let c = 0; c < metrics.length; c++) {
        const cx = pad + labelColW + c * (colW + colGap);
        ctx.font = F.title;
        ctx.fillStyle = pal.inkStrong || pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const hdr = ctx.measureText(metrics[c].title).width <= colW ? metrics[c].title : metrics[c].shortTitle;
        drawFitted(ctx, hdr, cx, pad + 4, colW);
      }

      /* Compute per-metric maxima */
      const maxVals = metrics.map(function (met) {
        let mv = 1;
        ORDER_META.forEach(function (m) {
          const val = bench.results[m.id][met.key];
          if (val > mv) mv = val;
        });
        return mv;
      });

      /* Draw 4 ordering rows */
      for (let r = 0; r < ORDER_META.length; r++) {
        const m = ORDER_META[r];
        const rowLbl = isNarrow && m.id === 'nd' ? 'ND' : m.short;
        const isActive = m.id === state.ordering;
        const ry = bodyY + r * rowH;
        const cy = ry + rowH * 0.5;

        if (isActive) {
          ctx.fillStyle = LK.withAlpha(pal.amber || '#D49B38', 0.11);
          ctx.fillRect(pad - 4, ry + 3, w - pad * 2 + 8, rowH - 6);
          ctx.strokeStyle = LK.withAlpha(pal.amber || '#D49B38', 0.55);
          ctx.lineWidth = 1;
          ctx.strokeRect(pad - 3.5, ry + 3.5, w - pad * 2 + 7, rowH - 7);
        }

        /* Ordering name */
        ctx.font = isActive ? F.sansBold : F.sans;
        ctx.fillStyle = isActive ? (pal.inkStrong || pal.text) : (pal.textMuted || '#9E988C');
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawFitted(ctx, rowLbl, pad + 4, cy, labelColW - 8);

        /* Metric bars */
        for (let c = 0; c < metrics.length; c++) {
          const met = metrics[c];
          const cx = pad + labelColW + c * (colW + colGap);
          const val = bench.results[m.id][met.key];
          const frac = LK.clamp(val / maxVals[c], 0.04, 1);

          /* Track */
          ctx.fillStyle = pal.surface2 || pal.surface;
          ctx.fillRect(cx, cy - barH * 0.5, colW, barH);

          /* Filled bar */
          const barW = Math.max(4, frac * colW);
          const barColor = isActive ? (pal.cardinal || '#D14D41') : met.color;
          ctx.fillStyle = isActive ? barColor : LK.withAlpha(barColor, 0.78);
          ctx.fillRect(cx, cy - barH * 0.5, barW, barH);

          /* Value label placed cleanly inside wide bars or right of narrow bars */
          const valTxt = val >= 10000 ? fmtSciSafe(val, 1) : LK.fmtInt(val);
          ctx.font = F.mono;
          const tw = ctx.measureText(valTxt).width;
          if (barW >= tw + 12) {
            ctx.fillStyle = lumContrast(barColor);
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            drawFitted(ctx, valTxt, cx + barW - 6, cy, barW - 8);
          } else if (colW - barW >= tw + 8) {
            ctx.fillStyle = pal.inkStrong || pal.text;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            drawFitted(ctx, valTxt, cx + barW + 6, cy, colW - barW - 6);
          } else {
            const pillW = Math.min(tw + 8, colW - 4);
            ctx.fillStyle = LK.withAlpha(pal.canvasBg || pal.bg, 0.86);
            ctx.fillRect(cx + colW - pillW - 2, cy - 9, pillW, 18);
            ctx.fillStyle = pal.inkStrong || pal.text;
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            drawFitted(ctx, valTxt, cx + colW - 6, cy, pillW - 6);
          }
        }
      }
      ctx.restore();
    }

    function draw(pal) {
      const p = pal || palOf(api);
      const fitted = fitStageCanvas(shell, 280, state.view === 'spy' ? 540 : 300, 500);
      const ctx = fitted.ctx;
      const w = fitted.w;
      const h = fitted.h;
      if (!ctx || w < 40 || h < 40) return;

      LK.clearCanvas(ctx, w, h, p);
      const bench = getBench(state.gridSize);
      if (state.view === 'spy') {
        drawSpyView(ctx, w, h, p, bench, fitted.isStacked);
      } else {
        drawCompareBars(ctx, w, h, p, bench);
      }
    }

    function render(pal) {
      updateReadout();
      draw(pal);
    }

    render(palOf(api));

    return {
      onResize: function () { draw(palOf(api)); },
      onThemeChange: function (pal) { draw(pal); },
      onSlideEnter: function () { render(palOf(api)); },
      _controls: { ordSeg: ordSeg, sizeSeg: sizeSeg, viewSeg: viewSeg }
    };
  });
})();
