/* ============================================================================
 * DMD Interactive Slide Deck: Part I Labs (Overview & Core Spectral Mechanics)
 * Registers 8 interactive HTML5 Canvas numerical labs via DMD.registerLab:
 *   1. hero-dmd-field           (Slide 01: Full-bleed live spectral wavefield)
 *   2. dmd-pipeline-lab         (Slide 02: 4-stage interactive architecture)
 *   3. pod-fft-dmd-lab          (Slide 04: Mixed 2-mode POD vs FFT vs Exact DMD)
 *   4. svd-truncation-lab       (Slide 05: SVD rank & Gavish-Donoho threshold)
 *   5. exact-dmd-stepper        (Slide 06: 4-step Exact vs Projected DMD)
 *   6. eigen-unit-circle        (Slide 07: Draggable z-plane to s-plane map)
 *   7. vandermonde-forecast-lab (Slide 08: b_0 vs Vandermonde b_opt forecast)
 *   8. vortex-wake-lab          (Slide 09: 2D cylinder-wake harmonic DMD)
 *
 * Uses ONLY verified DMD.UI and DMD.LA APIs from dmd-linalg.js.
 * STRICT CANVAS TYPOGRAPHY FLOOR: Every ctx.font size is >= 15px.
 * ============================================================================ */
(function () {
  'use strict';

  const DMD = (window.DMD = window.DMD || {});
  const UI = DMD.UI;
  const LA = DMD.LA;

  if (!UI || !LA || typeof DMD.registerLab !== 'function') {
    return;
  }

  /* ==========================================================================
   * SHARED PRIVATE HELPERS
   * ========================================================================== */

  function colOf(A, j) {
    const m = A.length;
    const out = new Array(m);
    for (let i = 0; i < m; i++) out[i] = A[i][j];
    return out;
  }

  function sech(x) {
    const ax = Math.abs(x);
    if (ax > 30) return 0;
    return 1 / Math.cosh(x);
  }

  function smoothstep(edge0, edge1, x) {
    const t = UI.clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function bindSlider(sliders, id, onChange) {
    const s = sliders[id];
    if (!s) return;
    s.input.addEventListener('input', function () {
      const val = parseFloat(s.input.value);
      s.valEl.textContent = s.spec.format ? s.spec.format(val) : String(val);
      onChange(val);
    });
  }

  function setSliderVal(sliders, id, val) {
    const s = sliders[id];
    if (!s) return;
    const clamped = UI.clamp(val, parseFloat(s.spec.min), parseFloat(s.spec.max));
    s.input.value = String(clamped);
    s.valEl.textContent = s.spec.format ? s.spec.format(clamped) : String(clamped);
    return clamped;
  }

  function setReadout(readouts, id, text) {
    if (readouts[id] && readouts[id].val) {
      readouts[id].val.textContent = text;
    }
  }

  function drawPanelCard(ctx, box, pal, fillColor) {
    ctx.save();
    UI.drawRoundRect(ctx, box.x, box.y, box.w, box.h, 2);
    ctx.fillStyle = fillColor || pal.surface;
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function titleEndX(ctx, plotLeftX, title) {
    if (!title) return plotLeftX;
    ctx.save();
    ctx.font = UI.FONT_SANS_BOLD;
    const w = ctx.measureText(title).width;
    ctx.restore();
    return plotLeftX + w + 14;
  }

  function drawInlineLegend(ctx, items, rightX, centerY, pal, minLeftX) {
    ctx.save();
    ctx.font = UI.FONT_SANS;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const swatchW = 14;
    const textGap = 5;
    const itemGap = 14;
    let totalW = 0;
    const widths = items.map(function (it) {
      const tw = ctx.measureText(it.label).width;
      const w = swatchW + textGap + tw;
      totalW += w;
      return tw;
    });
    totalW += Math.max(0, items.length - 1) * itemGap;

    let x = rightX - totalW;
    if (typeof minLeftX === 'number' && x < minLeftX) {
      ctx.restore();
      return;
    }

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      ctx.strokeStyle = it.color;
      ctx.fillStyle = it.color;
      ctx.lineWidth = it.lw || 2.2;
      if (it.kind === 'dot') {
        ctx.beginPath();
        ctx.arc(x + swatchW * 0.5, centerY, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (it.kind === 'box') {
        ctx.fillRect(x + 2, centerY - 5, swatchW - 4, 10);
      } else {
        ctx.save();
        if (it.dash) ctx.setLineDash(it.dash);
        ctx.beginPath();
        ctx.moveTo(x, centerY);
        ctx.lineTo(x + swatchW, centerY);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = pal.textMuted;
      ctx.fillText(it.label, x + swatchW + textGap, centerY);
      x += swatchW + textGap + widths[i] + itemGap;
    }
    ctx.restore();
  }

  function isConjPair(mu, k) {
    if (k + 1 >= mu.length) return false;
    return (
      Math.abs(mu[k].im) > 1e-6 &&
      Math.abs(mu[k].re - mu[k + 1].re) < 1e-3 &&
      Math.abs(mu[k].im + mu[k + 1].im) < 1e-3
    );
  }

  function groupEigenPairs(dmdRes) {
    const mu = dmdRes.mu || [];
    const omega = dmdRes.omega || [];
    const groups = [];
    let k = 0;
    while (k < mu.length) {
      if (isConjPair(mu, k)) {
        const posIdx = mu[k].im >= 0 ? k : k + 1;
        const negIdx = posIdx === k ? k + 1 : k;
        const bInitAmp = 2 * Math.hypot(dmdRes.bInitRe[posIdx] || 0, dmdRes.bInitIm[posIdx] || 0);
        const bOptAmp = 2 * Math.hypot(dmdRes.bOptRe[posIdx] || 0, dmdRes.bOptIm[posIdx] || 0);
        groups.push({
          indices: [posIdx, negIdx],
          primary: posIdx,
          isPair: true,
          mu: mu[posIdx],
          omega: omega[posIdx] || { re: 0, im: 0 },
          freq: Math.abs((omega[posIdx] || { im: 0 }).im) / (2 * Math.PI),
          sigma: (omega[posIdx] || { re: 0 }).re,
          mag: LA.cAbs(mu[posIdx]),
          ampInit: bInitAmp,
          ampOpt: bOptAmp
        });
        k += 2;
      } else {
        groups.push({
          indices: [k],
          primary: k,
          isPair: false,
          mu: mu[k],
          omega: omega[k] || { re: 0, im: 0 },
          freq: Math.abs((omega[k] || { im: 0 }).im) / (2 * Math.PI),
          sigma: (omega[k] || { re: 0 }).re,
          mag: LA.cAbs(mu[k]),
          ampInit: Math.abs(dmdRes.bInitRe[k] || 0),
          ampOpt: Math.abs(dmdRes.bOptRe[k] || 0)
        });
        k += 1;
      }
    }
    return groups;
  }

  function alignRealMode(reVec, imVec, refVec) {
    const n = reVec.length;
    let A = 0;
    let B = 0;
    for (let i = 0; i < n; i++) {
      const r = reVec[i];
      const im = imVec ? imVec[i] : 0;
      A += r * r - im * im;
      B += 2 * r * im;
    }
    const alpha = 0.5 * Math.atan2(B, A);
    const cs = Math.cos(alpha);
    const sn = Math.sin(alpha);
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      out[i] = reVec[i] * cs + (imVec ? imVec[i] * sn : 0);
    }
    const nrm = LA.vecNorm(out) || 1;
    for (let i = 0; i < n; i++) out[i] /= nrm;
    if (refVec) {
      let dot = 0;
      for (let i = 0; i < n; i++) dot += out[i] * refVec[i];
      if (dot < 0) {
        for (let i = 0; i < n; i++) out[i] = -out[i];
      }
    }
    return { vec: out, alpha: alpha };
  }

  function computeSingleSidedDFT(sig, dt) {
    const N = sig.length;
    const half = Math.floor(N / 2);
    const freqs = new Array(half + 1);
    const mags = new Array(half + 1);
    const df = 1 / (N * dt);
    for (let k = 0; k <= half; k++) {
      let re = 0;
      let im = 0;
      const base = (-2 * Math.PI * k) / N;
      for (let n = 0; n < N; n++) {
        const ang = base * n;
        re += sig[n] * Math.cos(ang);
        im += sig[n] * Math.sin(ang);
      }
      freqs[k] = k * df;
      const scale = k === 0 || (N % 2 === 0 && k === half) ? 1 / N : 2 / N;
      mags[k] = Math.hypot(re, im) * scale;
    }
    return { freqs: freqs, mags: mags };
  }

  function cyclicPhaseRgb(phaseRad) {
    // Smooth periodic mineral phase wheel in [-pi, pi]
    let u = (phaseRad + Math.PI) / (2 * Math.PI);
    u = u - Math.floor(u);
    const stops = [
      [33, 102, 172],   // deep blue (-pi)
      [82, 163, 145],   // mineral teal (-pi/2)
      [238, 234, 224],  // archival paper (0)
      [212, 155, 56],   // warm amber (+pi/2)
      [180, 44, 54],    // cardinal red (+3pi/4)
      [33, 102, 172]    // wrap to deep blue (+pi)
    ];
    const s = u * (stops.length - 1);
    const i0 = Math.floor(s);
    const i1 = Math.min(stops.length - 1, i0 + 1);
    return UI.mixRgb(stops[i0], stops[i1], s - i0);
  }

  function cellContrastInk(valNorm) {
    return Math.abs(valNorm) > 0.56 ? '#F5F2EB' : '#141413';
  }

  /* ==========================================================================
   * LAB 1: hero-dmd-field (Slide 01: Full-Bleed Animated Spectral Wavefield)
   * ========================================================================== */

  DMD.registerLab('hero-dmd-field', function (mountEl, api) {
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

    let simTime = 0;
    const pointer = {
      nx: 0.72,
      ny: 0.48,
      energy: 0,
      targetEnergy: 0,
      rippleT: 0
    };

    const listenTarget = mountEl.closest('.slide') || mountEl;
    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      pointer.nx = UI.clamp((e.clientX - rect.left) / rect.width, 0, 1);
      pointer.ny = UI.clamp((e.clientY - rect.top) / rect.height, 0, 1);
      pointer.targetEnergy = 1;
      pointer.rippleT = 0;
    }
    function onPointerLeave() {
      pointer.targetEnergy = 0;
    }
    listenTarget.addEventListener('pointermove', onPointerMove, { passive: true });
    listenTarget.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const heatNx = 48;
    const heatNy = 28;
    const heatBuf = new Float32Array(heatNx * heatNy);

    // Three coherent spectral modes defining both wavefield and eigenvalue halo
    const modes = [
      { freq: 0.24, r: 0.96, theta0: 0.44, colorKey: 'blue', label: 'μ1' },
      { freq: 0.41, r: 0.89, theta0: 1.06, colorKey: 'teal', label: 'μ2' },
      { freq: 0.67, r: 0.99, theta0: 1.78, colorKey: 'cardinal', label: 'μ3' }
    ];

    function evalField(u, v, t) {
      // u, v in [0, 1]
      const x = (u - 0.5) * 10.0;
      const y = (v - 0.5) * 6.0;
      const w1 = 2 * Math.PI * modes[0].freq;
      const w2 = 2 * Math.PI * modes[1].freq;
      const w3 = 2 * Math.PI * modes[2].freq;

      const m1 = 0.55 * sech(0.42 * y + 0.55 * Math.sin(0.32 * x - 0.5 * w1 * t)) *
        Math.cos(0.95 * x + 0.42 * y - w1 * t);
      const m2 = 0.48 * sech(0.68 * y) * Math.tanh(0.68 * y) *
        Math.cos(1.55 * x - w2 * t + 0.4);
      const m3 = 0.28 * Math.exp(-0.08 * (x * x + 1.4 * y * y)) *
        Math.sin(1.9 * x - 0.85 * y - w3 * t);

      let wave = m1 + m2 + m3;

      if (pointer.energy > 0.004) {
        const dx = (u - pointer.nx) * 10.0;
        const dy = (v - pointer.ny) * 6.0;
        const dist = Math.hypot(dx, dy);
        const env = Math.exp(-0.42 * dist * dist);
        wave += pointer.energy * 0.85 * env * Math.cos(3.4 * dist - 5.2 * simTime);
      }
      return wave;
    }

    function render() {
      const fit = UI.fitCanvas(canvas);
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const isLight = pal.theme === 'light';

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      // 1. Subtle coolwarm wavefield wash
      for (let iy = 0; iy < heatNy; iy++) {
        const v = (iy + 0.5) / heatNy;
        for (let ix = 0; ix < heatNx; ix++) {
          const u = (ix + 0.5) / heatNx;
          heatBuf[iy * heatNx + ix] = evalField(u, v, simTime);
        }
      }
      UI.drawHeatmap(
        ctx,
        { x: 0, y: 0, w: w, h: h },
        heatBuf,
        heatNx,
        heatNy,
        -1.35,
        1.35,
        UI.coolwarm,
        { alpha: isLight ? 0.22 : 0.27, smooth: true }
      );

      // 2. Nodal contour lattice & displaced mineral streamlines
      const cols = w > 900 ? 34 : 22;
      const rows = h > 600 ? 18 : 13;
      const dispScale = Math.min(w, h) * 0.028;

      ctx.save();
      ctx.lineWidth = 1;
      for (let r = 1; r < rows; r++) {
        const v0 = r / rows;
        ctx.beginPath();
        let energyRow = 0;
        for (let c = 0; c <= cols; c++) {
          const u0 = c / cols;
          const val = evalField(u0, v0, simTime);
          energyRow += Math.abs(val);
          const px = u0 * w;
          const py = v0 * h + val * dispScale;
          if (c === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        const avg = energyRow / (cols + 1);
        const col = r % 3 === 0 ? pal.cardinal : r % 3 === 1 ? pal.teal : pal.blue;
        ctx.strokeStyle = UI.withAlpha(col, isLight ? 0.14 + 0.14 * avg : 0.15 + 0.16 * avg);
        ctx.stroke();
      }

      // Vertical drafting lattice lines
      for (let c = 1; c < cols; c += 2) {
        const u0 = c / cols;
        ctx.beginPath();
        for (let r = 0; r <= rows; r++) {
          const v0 = r / rows;
          const val = evalField(u0, v0, simTime);
          const px = u0 * w + val * dispScale * 0.45;
          const py = v0 * h;
          if (r === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = UI.withAlpha(pal.axis, isLight ? 0.14 : 0.11);
        ctx.stroke();
      }

      // Pointer wavepacket reticle when active
      if (pointer.energy > 0.03) {
        const px = pointer.nx * w;
        const py = pointer.ny * h;
        const rad = (14 + 28 * ((simTime * 0.9) % 1)) * pointer.energy;
        ctx.strokeStyle = UI.withAlpha(pal.cardinal, 0.32 * pointer.energy);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Delicate right-side complex unit-circle eigenvalue halo
      const compact = w < 760;
      const haloR = compact
        ? Math.min(w * 0.22, h * 0.16, 94)
        : Math.min(w * 0.145, h * 0.25, 146);
      const haloCx = compact ? w * 0.76 : w * 0.785;
      const haloCy = compact ? h * 0.79 : h * 0.50;

      if (haloR >= 44) {
        ctx.save();
        const span = haloR * 1.26;

        // Subtle filled disk
        ctx.beginPath();
        ctx.arc(haloCx, haloCy, haloR, 0, Math.PI * 2);
        ctx.fillStyle = UI.withAlpha(pal.surface, isLight ? 0.56 : 0.46);
        ctx.fill();

        // Concentric rings
        ctx.strokeStyle = UI.withAlpha(pal.axis, isLight ? 0.22 : 0.20);
        ctx.lineWidth = 1;
        [0.5, 0.75].forEach(function (frac) {
          ctx.beginPath();
          ctx.arc(haloCx, haloCy, haloR * frac, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Axes
        ctx.strokeStyle = UI.withAlpha(pal.axis, isLight ? 0.36 : 0.34);
        ctx.beginPath();
        ctx.moveTo(haloCx - span, haloCy);
        ctx.lineTo(haloCx + span, haloCy);
        ctx.moveTo(haloCx, haloCy - span);
        ctx.lineTo(haloCx, haloCy + span);
        ctx.stroke();

        // Main unit circle |mu| = 1
        ctx.strokeStyle = UI.withAlpha(pal.text, isLight ? 0.46 : 0.48);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(haloCx, haloCy, haloR, 0, Math.PI * 2);
        ctx.stroke();

        // Real mean pole at mu = 1
        ctx.fillStyle = pal.amber;
        ctx.beginPath();
        ctx.arc(haloCx + haloR, haloCy, 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Pulsing conjugate eigenvalue pairs
        for (let i = 0; i < modes.length; i++) {
          const m = modes[i];
          const col = pal[m.colorKey];
          const pulse = 0.035 * Math.sin(simTime * (1.2 + i * 0.55) + i * 1.7);
          const perturb = 0.045 * pointer.energy * Math.sin(simTime * 4.0 + i * 2.1);
          const rad = (m.r + pulse + perturb) * haloR;
          const ang = m.theta0 + 0.09 * Math.sin(simTime * 0.75 * (i + 1));

          const xPos = haloCx + rad * Math.cos(ang);
          const yPos = haloCy - rad * Math.sin(ang);
          const yNeg = haloCy + rad * Math.sin(ang);

          // Radial spokes
          ctx.strokeStyle = UI.withAlpha(col, 0.36);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(haloCx, haloCy);
          ctx.lineTo(xPos, yPos);
          ctx.moveTo(haloCx, haloCy);
          ctx.lineTo(xPos, yNeg);
          ctx.stroke();

          // Outer delicate pulse ring
          const ringR = 7 + 4.5 * (0.5 + 0.5 * Math.sin(simTime * 2.4 + i * 2.0));
          ctx.strokeStyle = UI.withAlpha(col, 0.38);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(xPos, yPos, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(xPos, yNeg, ringR, 0, Math.PI * 2);
          ctx.stroke();

          // Pole dots
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(xPos, yPos, 4.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(xPos, yNeg, 4.4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Clean >= 15px unit circle labels
        if (!compact) {
          ctx.font = UI.FONT_MONO;
          ctx.fillStyle = UI.withAlpha(pal.textMuted, 0.85);
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
          ctx.fillText('Re(μ)', haloCx + span, haloCy - 6);
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText('Im(μ)', haloCx + 7, haloCy - span);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText('|μ| = 1', haloCx, haloCy + span + 6);
        }
        ctx.restore();
      }
    }

    api.registerAnimationLoop(function (dt) {
      simTime += dt;
      pointer.rippleT += dt;
      if (pointer.targetEnergy > 0 && pointer.rippleT > 0.35) {
        pointer.targetEnergy = 0;
      }
      const rate = pointer.targetEnergy > pointer.energy ? 9.0 : 1.8;
      pointer.energy += (pointer.targetEnergy - pointer.energy) * Math.min(1, dt * rate);
      render();
    });

    render();
    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 2: dmd-pipeline-lab (Slide 02: Interactive 4-Stage DMD Architecture)
   * ========================================================================== */

  DMD.registerLab('dmd-pipeline-lab', function (mountEl, api) {
    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      cursor: 'pointer'
    });

    const stages = [
      {
        id: 'snapshots',
        idx: 0,
        pill: '1. Snapshots X, X\'',
        shortTitle: '1. Snapshots',
        subtitle: 'X, X\'',
        dims: 'n×(m-1)',
        eq: 'X\' ≈ A X',
        note: 'Collect time-shifted state columns separated by Δt.'
      },
      {
        id: 'svd',
        idx: 1,
        pill: '2. Truncated SVD',
        shortTitle: '2. SVD Basis',
        subtitle: 'U_r Σ_r V_r*',
        dims: 'n×r, r×r',
        eq: 'X ≈ U_r Σ_r V_r*',
        note: 'Compress state space onto r dominant POD modes.'
      },
      {
        id: 'eig',
        idx: 2,
        pill: '3. Reduced Ã & Eig',
        shortTitle: '3. Reduced Ã',
        subtitle: 'Ã W = W Λ',
        dims: 'r×r',
        eq: 'Ã = U_r* X\' V_r Σ_r⁻¹',
        note: 'Solve a compact r×r eigenproblem for poles μ_j.'
      },
      {
        id: 'forecast',
        idx: 3,
        pill: '4. Modes Φ & Forecast',
        shortTitle: '4. Forecast',
        subtitle: 'Φ, x(t)',
        dims: 'n×r',
        eq: 'x(t) = Σ φ_j exp(ω_j t) b_j',
        note: 'Lift eigenvectors to full state and evolve in time.'
      }
    ];

    // Real DMD computation for live miniature stage previews
    const nx = 18;
    const mTrain = 24;
    const mTotal = 36;
    const dtStep = 0.16;
    const rankR = 4;

    const Xall = LA.zeros(nx, mTotal);
    const rng = UI.seededRng(21);
    for (let i = 0; i < nx; i++) {
      const x = -1 + (2 * i) / (nx - 1);
      const env1 = Math.exp(-1.7 * (x + 0.25) * (x + 0.25));
      const env2 = Math.exp(-2.1 * (x - 0.30) * (x - 0.30));
      for (let k = 0; k < mTotal; k++) {
        const t = k * dtStep;
        const val =
          1.15 * env1 * Math.cos(2.6 * x - 1.9 * t) * Math.exp(-0.04 * t) +
          0.72 * env2 * Math.sin(4.1 * x - 4.1 * t) * Math.exp(-0.08 * t) +
          (k < mTrain ? 0.025 * rng.randn() : 0);
        Xall[i][k] = val;
      }
    }
    const XfullTrain = LA.subMat(Xall, 0, nx, 0, mTrain);
    const X0 = LA.subMat(Xall, 0, nx, 0, mTrain - 1);
    const X1 = LA.subMat(Xall, 0, nx, 1, mTrain);
    const dmdRes = LA.exactDMD(X0, X1, rankR, { dt: dtStep, Xfull: XfullTrain });

    // Precompute sensor trace (true vs DMD forecast) for Stage 4 preview
    const sensorIdx = Math.floor(nx * 0.42);
    const trueTrace = new Array(mTotal);
    const predTrace = new Array(mTotal);
    for (let k = 0; k < mTotal; k++) {
      trueTrace[k] = Xall[sensorIdx][k];
      const rec = dmdRes.reconstruct(k, null, true);
      predTrace[k] = rec[sensorIdx];
    }

    let activeStage = 0;
    let animPhase = 0;
    let stageRects = [];

    const pillGroup = UI.createPillGroup(
      dom.toolbar,
      stages.map(function (s) { return { id: s.id, label: s.pill }; }),
      stages[0].id,
      function (id) {
        const found = stages.findIndex(function (s) { return s.id === id; });
        if (found >= 0) {
          activeStage = found;
          render();
        }
      }
    );

    function hitStage(px, py) {
      for (let i = 0; i < stageRects.length; i++) {
        const r = stageRects[i];
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
          return i;
        }
      }
      return -1;
    }

    dom.canvas.addEventListener('click', function (e) {
      const rect = dom.canvas.getBoundingClientRect();
      const idx = hitStage(e.clientX - rect.left, e.clientY - rect.top);
      if (idx >= 0 && idx !== activeStage) {
        activeStage = idx;
        pillGroup.setActive(stages[idx].id);
        render();
      }
    });

    dom.canvas.addEventListener('pointermove', function (e) {
      const rect = dom.canvas.getBoundingClientRect();
      const idx = hitStage(e.clientX - rect.left, e.clientY - rect.top);
      dom.canvas.style.cursor = idx >= 0 ? 'pointer' : 'default';
    }, { passive: true });

    function drawStagePreview(ctx, box, pal) {
      const st = stages[activeStage];
      drawPanelCard(ctx, box, pal, pal.surface);

      const narrow = box.w < 560;
      const infoW = narrow ? box.w : Math.min(285, Math.max(210, box.w * 0.34));
      const pad = 12;

      // Left summary column (on wide view) or compact header (on narrow view)
      ctx.save();
      ctx.font = UI.FONT_TITLE;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(st.shortTitle, box.x + pad, box.y + 10);

      ctx.font = UI.FONT_MONO;
      ctx.fillStyle = pal.cardinal;
      ctx.fillText(st.eq, box.x + pad, box.y + 34);

      if (!narrow) {
        ctx.font = UI.FONT_SANS;
        ctx.fillStyle = pal.textMuted;
        // Wrap short note cleanly inside infoW - 2*pad
        const maxW = infoW - pad * 2;
        const words = st.note.split(' ');
        let line = '';
        let ly = box.y + 62;
        for (let i = 0; i < words.length; i++) {
          const test = line ? line + ' ' + words[i] : words[i];
          if (ctx.measureText(test).width > maxW && line) {
            ctx.fillText(line, box.x + pad, ly);
            line = words[i];
            ly += 20;
          } else {
            line = test;
          }
        }
        if (line && ly + 16 < box.y + box.h - 24) {
          ctx.fillText(line, box.x + pad, ly);
        }

        // Dimension metadata line at bottom-left
        ctx.font = UI.FONT_MONO;
        ctx.fillStyle = pal.text;
        ctx.textBaseline = 'bottom';
        ctx.fillText('n=' + nx + '  m=' + mTrain + '  r=' + rankR, box.x + pad, box.y + box.h - 10);

        UI.drawDivider(ctx, box.x + infoW, box.y + 10, box.x + infoW, box.y + box.h - 10, pal);
      }
      ctx.restore();

      const plotBox = narrow
        ? { x: box.x + 10, y: box.y + 58, w: box.w - 20, h: Math.max(60, box.h - 68) }
        : { x: box.x + infoW + 14, y: box.y + 10, w: box.w - infoW - 24, h: box.h - 20 };

      if (plotBox.w < 60 || plotBox.h < 45) return;

      if (activeStage === 0) {
        // Stage 1 preview: Live spatiotemporal snapshots X, X' with animated shifted pair
        const s1Title = 'Shifted Pair x(k) → x(k+1)';
        const ax = UI.drawGridAxes(ctx, plotBox, pal, [0, nx - 1], [-1.8, 1.8], {
          pad: { left: 48, right: 14, top: 24, bottom: 26 },
          title: s1Title,
          xTickCount: 4,
          yTickCount: 3,
          xFmt: function (v) { return String(Math.round(v)); },
          yFmt: function (v) { return UI.fmt(v, 1); }
        });
        const kActive = Math.floor(animPhase * 3.2) % (mTrain - 1);

        ctx.save();
        // Faint background snapshot bundle
        for (let k = 0; k < mTrain; k += 3) {
          ctx.strokeStyle = UI.withAlpha(pal.axis, 0.24);
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let i = 0; i < nx; i++) {
            const sx = ax.toX(i);
            const sy = ax.toY(Xall[i][k]);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
        // Highlighted x(k) (blue) and x(k+1) (cardinal)
        [
          { k: kActive, color: pal.blue, lw: 2.2 },
          { k: kActive + 1, color: pal.cardinal, lw: 2.4 }
        ].forEach(function (item) {
          ctx.strokeStyle = item.color;
          ctx.lineWidth = item.lw;
          ctx.beginPath();
          for (let i = 0; i < nx; i++) {
            const sx = ax.toX(i);
            const sy = ax.toY(Xall[i][item.k]);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        });
        ctx.restore();

        drawInlineLegend(
          ctx,
          [
            { label: 'x(k)', color: pal.blue },
            { label: 'x(k+1)', color: pal.cardinal }
          ],
          ax.plotBox.x + ax.plotBox.w,
          ax.plotBox.y - 12,
          pal,
          titleEndX(ctx, ax.plotBox.x, s1Title)
        );
      } else if (activeStage === 1) {
        // Stage 2 preview: Singular value bar chart highlighting rank r = 4
        const nShow = Math.min(10, dmdRes.S.length);
        const sMax = Math.max(1e-6, dmdRes.S[0]);
        const ax = UI.drawGridAxes(ctx, plotBox, pal, [0.4, nShow + 0.6], [0, sMax * 1.12], {
          pad: { left: 50, right: 14, top: 24, bottom: 26 },
          title: 'Singular Spectrum σ_j (Kept r = ' + rankR + ')',
          xTicks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].slice(0, nShow),
          yTickCount: 3,
          xFmt: function (v) { return String(Math.round(v)); },
          yFmt: function (v) { return UI.fmt(v, 1); }
        });

        let keptE = 0;
        let totE = 0;
        for (let j = 0; j < dmdRes.S.length; j++) {
          totE += dmdRes.S[j] * dmdRes.S[j];
          if (j < rankR) keptE += dmdRes.S[j] * dmdRes.S[j];
        }
        const pct = (100 * keptE) / (totE || 1);

        const barW = Math.max(8, (ax.plotBox.w / nShow) * 0.58);
        ctx.save();
        for (let j = 0; j < nShow; j++) {
          const cx = ax.toX(j + 1);
          const yTop = ax.toY(dmdRes.S[j]);
          const yBot = ax.toY(0);
          ctx.fillStyle = j < rankR ? pal.cardinal : UI.withAlpha(pal.textMuted, 0.36);
          ctx.fillRect(cx - barW * 0.5, yTop, barW, Math.max(1.5, yBot - yTop));
        }
        const cutX = ax.toX(rankR + 0.5);
        UI.drawDashed(ctx, cutX, ax.plotBox.y, cutX, ax.plotBox.y + ax.plotBox.h, pal.amber, [4, 4], 1.5);
        ctx.font = UI.FONT_MONO;
        ctx.fillStyle = pal.amber;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('E_r = ' + UI.fmt(pct, 1) + '%', cutX + 6, ax.plotBox.y + 6);
        ctx.restore();
      } else if (activeStage === 2) {
        // Stage 3 preview: Complex eigenvalues mu_j on unit circle + reduced A_tilde size
        const R = Math.min(plotBox.h * 0.34, plotBox.w * 0.22, 58);
        const cx = plotBox.x + Math.min(plotBox.w * 0.32, R * 1.38 + 18);
        const cy = plotBox.y + plotBox.h * 0.54;
        const listX = Math.max(cx + R + 60, cx + R * 1.48 + 14);
        const uc = UI.drawUnitCircle(ctx, cx, cy, R, pal, {
          showLabels: R >= 46,
          showAxisNames: R >= 40,
          maxRightX: listX - 8
        });

        ctx.save();
        for (let k = 0; k < dmdRes.mu.length; k++) {
          const m = dmdRes.mu[k];
          const px = uc.toX(m.re);
          const py = uc.toY(m.im);
          const col = k < 2 ? pal.cardinal : pal.teal;
          ctx.strokeStyle = UI.withAlpha(col, 0.45);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(px, py);
          ctx.stroke();

          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(px, py, 4.6, 0, Math.PI * 2);
          ctx.fill();
        }

        // Right-side compact spectrum table if width allows
        if (listX + 125 < plotBox.x + plotBox.w) {
          const pairs = groupEigenPairs(dmdRes);
          ctx.font = UI.FONT_SANS_BOLD;
          ctx.fillStyle = pal.text;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText('Eig(Ã) Poles', listX, plotBox.y + 8);

          ctx.font = UI.FONT_MONO;
          for (let p = 0; p < Math.min(3, pairs.length); p++) {
            const g = pairs[p];
            const py = plotBox.y + 34 + p * 26;
            ctx.fillStyle = p === 0 ? pal.cardinal : pal.teal;
            ctx.fillRect(listX, py + 4, 8, 8);
            ctx.fillStyle = pal.text;
            ctx.fillText(
              '|μ|=' + UI.fmt(g.mag, 3) + '  f=' + UI.fmt(g.freq, 2),
              listX + 14,
              py
            );
          }
        }
        ctx.restore();
      } else {
        // Stage 4 preview: Modal forecast vs true signal with sweeping horizon marker
        const s4Title = 'Modal Forecast x(t)';
        const ax = UI.drawGridAxes(ctx, plotBox, pal, [0, mTotal - 1], [-1.7, 1.7], {
          pad: { left: 48, right: 14, top: 24, bottom: 26 },
          title: s4Title,
          xTicks: [0, 12, 23, 35],
          yTickCount: 3,
          xFmt: function (v) { return String(Math.round(v)); },
          yFmt: function (v) { return UI.fmt(v, 1); }
        });

        // Forecast region tint
        const splitX = ax.toX(mTrain - 1);
        ctx.save();
        ctx.fillStyle = UI.withAlpha(pal.teal, pal.theme === 'light' ? 0.06 : 0.09);
        ctx.fillRect(splitX, ax.plotBox.y, ax.plotBox.x + ax.plotBox.w - splitX, ax.plotBox.h);
        UI.drawDashed(ctx, splitX, ax.plotBox.y, splitX, ax.plotBox.y + ax.plotBox.h, pal.amber, [4, 4], 1.4);

        // True trace
        ctx.strokeStyle = UI.withAlpha(pal.textMuted, 0.72);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let k = 0; k < mTotal; k++) {
          const sx = ax.toX(k);
          const sy = ax.toY(trueTrace[k]);
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // DMD forecast trace
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.1;
        ctx.setLineDash([6, 3]);
        ctx.beginPath();
        for (let k = 0; k < mTotal; k++) {
          const sx = ax.toX(k);
          const sy = ax.toY(predTrace[k]);
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated time cursor
        const kCur = (animPhase * 4.5) % (mTotal - 1);
        const k0 = Math.floor(kCur);
        const frac = kCur - k0;
        const yCur = UI.lerp(predTrace[k0], predTrace[Math.min(mTotal - 1, k0 + 1)], frac);
        ctx.fillStyle = pal.cardinal;
        ctx.beginPath();
        ctx.arc(ax.toX(kCur), ax.toY(yCur), 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        drawInlineLegend(
          ctx,
          [
            { label: 'True', color: pal.textMuted },
            { label: 'DMD', color: pal.cardinal, dash: [5, 3] }
          ],
          ax.plotBox.x + ax.plotBox.w,
          ax.plotBox.y - 12,
          pal,
          titleEndX(ctx, ax.plotBox.x, s4Title)
        );
      }
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 250, { breakpoint: 620, minH: 370 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.clearRect(0, 0, w, h);

      const pad = 8;
      const isCompact = w < 620;
      const topH = isCompact ? Math.min(136, h * 0.42) : Math.min(92, Math.max(74, h * 0.34));
      stageRects = [];

      if (isCompact) {
        const gapX = 10;
        const gapY = 8;
        const bw = (w - pad * 2 - gapX) * 0.5;
        const bh = (topH - gapY) * 0.5;
        for (let i = 0; i < 4; i++) {
          const col = i % 2;
          const row = Math.floor(i / 2);
          stageRects.push({
            x: pad + col * (bw + gapX),
            y: pad + row * (bh + gapY),
            w: bw,
            h: bh
          });
        }
      } else {
        const arrowGap = Math.max(22, Math.min(34, w * 0.032));
        const bw = (w - pad * 2 - arrowGap * 3) / 4;
        for (let i = 0; i < 4; i++) {
          stageRects.push({
            x: pad + i * (bw + arrowGap),
            y: pad,
            w: bw,
            h: topH
          });
        }
      }

      // Draw connecting animated data-flow arrows on desktop single-row pipeline
      if (!isCompact) {
        for (let i = 0; i < 3; i++) {
          const a = stageRects[i];
          const b = stageRects[i + 1];
          const x1 = a.x + a.w + 3;
          const x2 = b.x - 3;
          const cy = a.y + a.h * 0.5;
          const isLit = i === activeStage || i + 1 === activeStage;
          UI.drawArrow(ctx, x1, cy, x2, cy, isLit ? pal.cardinal : pal.axis, isLit ? 2.0 : 1.4, 8);

          // Gliding data packet dot
          const u = (animPhase * 0.85 + i * 0.33) % 1;
          const dotX = UI.lerp(x1 + 2, x2 - 9, u);
          ctx.fillStyle = isLit ? pal.cardinal : pal.teal;
          ctx.beginPath();
          ctx.arc(dotX, cy, isLit ? 3.2 : 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw the 4 clean Swiss-Editorial architecture blocks (zero left accent bars)
      for (let i = 0; i < 4; i++) {
        const r = stageRects[i];
        const st = stages[i];
        const isAct = i === activeStage;

        ctx.save();
        UI.drawRoundRect(ctx, r.x, r.y, r.w, r.h, 2);
        ctx.fillStyle = isAct ? pal.cardinalSoft : pal.surface;
        ctx.fill();
        ctx.strokeStyle = isAct ? pal.cardinal : pal.border;
        ctx.lineWidth = isAct ? 1.8 : 1;
        ctx.stroke();

        // Top-left stage title
        ctx.font = isAct ? UI.FONT_SANS_BOLD : UI.FONT_SANS;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(st.shortTitle, r.x + 10, r.y + 8);

        // Matrix dimension glyph
        ctx.font = UI.FONT_MONO;
        ctx.fillStyle = isAct ? pal.cardinal : pal.textMuted;
        ctx.textBaseline = 'bottom';
        ctx.fillText(st.dims, r.x + 10, r.y + r.h - 8);

        // Compact symbol tag on right if space permits
        const dimW = ctx.measureText(st.dims).width;
        const subW = ctx.measureText(st.subtitle).width;
        if (!isCompact && r.w > dimW + subW + 30) {
          ctx.fillStyle = pal.textMuted;
          ctx.textAlign = 'right';
          ctx.fillText(st.subtitle, r.x + r.w - 10, r.y + r.h - 8);
        }
        ctx.restore();
      }

      // Bottom real-time miniature preview panel
      const previewBox = {
        x: pad,
        y: pad + topH + 10,
        w: w - pad * 2,
        h: Math.max(96, h - (pad + topH + 10) - pad)
      };
      drawStagePreview(ctx, previewBox, pal);
    }

    api.registerAnimationLoop(function (dt) {
      animPhase += dt;
      render();
    });

    render();
    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 3: pod-fft-dmd-lab (Slide 04: Classic Kutz Mixed 2-Mode Benchmark)
   * ========================================================================== */

  DMD.registerLab('pod-fft-dmd-lab', function (mountEl, api, opts) {
    opts = opts || {};
    const allViews = [
      { id: 'field', label: 'Original Field' },
      { id: 'pod', label: 'POD (SVD)' },
      { id: 'fft', label: 'FFT' },
      { id: 'dmd', label: 'Exact DMD' }
    ];
    const allowedViews = Array.isArray(opts.views) && opts.views.length > 0
      ? allViews.filter(function (v) { return opts.views.indexOf(v.id) !== -1; })
      : allViews;
    const initView = opts.defaultView && allowedViews.some(function (v) { return v.id === opts.defaultView; })
      ? opts.defaultView
      : allowedViews[0].id;

    const state = {
      view: initView,
      sigma2: -0.12,
      freqRatio: 2.30
    };

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'podMix', label: 'POD mix', value: '--' },
        { id: 'dmdF1', label: 'DMD f_1', value: '--' },
        { id: 'dmdF2', label: 'DMD f_2', value: '--' },
        { id: 'dmdS2', label: 'DMD σ_2', value: '--' }
      ],
      sliders: [
        {
          id: 'sigma2',
          label: 'Decay σ_2',
          min: -0.25,
          max: 0.10,
          step: 0.01,
          value: state.sigma2,
          format: function (v) { return (v >= 0 ? '+' : '') + UI.fmt(v, 2); }
        },
        {
          id: 'freqRatio',
          label: 'Freq ratio f_2/f_1',
          min: 1.2,
          max: 3.5,
          step: 0.05,
          value: state.freqRatio,
          format: function (v) { return UI.fmt(v, 2) + '×'; }
        }
      ]
    });

    UI.createPillGroup(
      dom.toolbar,
      allowedViews,
      state.view,
      function (id) {
        state.view = id;
        render();
      }
    );

    const nx = 36;
    const nt = 44;
    const dt = (4 * Math.PI) / (nt - 1);
    const f1True = 0.35;
    const w1True = 2 * Math.PI * f1True;
    const xGrid = new Array(nx);
    const g1True = new Array(nx);
    const g2True = new Array(nx);
    for (let i = 0; i < nx; i++) {
      const x = -10 + (20 * i) / (nx - 1);
      xGrid[i] = x;
      g1True[i] = sech(x + 3);
      g2True[i] = 2 * sech(x) * Math.tanh(x);
    }
    const g1Norm = LA.vecNorm(g1True) || 1;
    const g2Norm = LA.vecNorm(g2True) || 1;
    const g1Unit = g1True.map(function (v) { return v / g1Norm; });
    const g2Unit = g2True.map(function (v) { return v / g2Norm; });

    let cache = null;

    function recompute() {
      const f2True = state.freqRatio * f1True;
      const w2True = 2 * Math.PI * f2True;
      const s2 = state.sigma2;

      const X = LA.zeros(nx, nt);
      let maxAbs = 0;
      for (let k = 0; k < nt; k++) {
        const t = k * dt;
        const c1 = Math.cos(w1True * t);
        const c2 = Math.exp(s2 * t) * Math.cos(w2True * t);
        for (let i = 0; i < nx; i++) {
          const val = g1True[i] * c1 + g2True[i] * c2;
          X[i][k] = val;
          const av = Math.abs(val);
          if (av > maxAbs) maxAbs = av;
        }
      }

      // 1. Real POD via DMD.LA.svd
      const svdRes = LA.svd(X);
      const u1 = colOf(svdRes.U, 0);
      const u2 = colOf(svdRes.U, 1);
      const v1 = colOf(svdRes.V, 0);
      const v2 = colOf(svdRes.V, 1);

      // Sign-align POD modes consistently
      if (LA.vecDot(u1, g1Unit) < 0) {
        for (let i = 0; i < nx; i++) u1[i] = -u1[i];
        for (let k = 0; k < nt; k++) v1[k] = -v1[k];
      }
      if (LA.vecDot(u2, g2Unit) < 0) {
        for (let i = 0; i < nx; i++) u2[i] = -u2[i];
        for (let k = 0; k < nt; k++) v2[k] = -v2[k];
      }

      const dftV1 = computeSingleSidedDFT(v1, dt);
      const dftV2 = computeSingleSidedDFT(v2, dt);

      // Quantify frequency mixing inside leading POD temporal mode v1
      const df = 1 / (nt * dt);
      let e1 = 0;
      let e2 = 0;
      for (let b = 0; b < dftV1.freqs.length; b++) {
        const f = dftV1.freqs[b];
        const p = dftV1.mags[b] * dftV1.mags[b];
        if (Math.abs(f - f1True) <= 1.8 * df) e1 += p;
        if (Math.abs(f - f2True) <= 2.2 * df) e2 += p;
      }
      const podMixPct = (100 * Math.min(e1, e2)) / Math.max(1e-12, e1 + e2);

      // 2. Real FFT (space-frequency magnitude & spatial mean spectrum)
      const nBins = dftV1.freqs.length;
      const fftGrid = LA.zeros(nx, nBins);
      const fftMean = new Array(nBins).fill(0);
      let fftMax = 1e-6;
      for (let i = 0; i < nx; i++) {
        const dftRow = computeSingleSidedDFT(X[i], dt);
        for (let b = 0; b < nBins; b++) {
          const mag = dftRow.mags[b];
          fftGrid[i][b] = mag;
          fftMean[b] += mag * mag;
          if (mag > fftMax) fftMax = mag;
        }
      }
      for (let b = 0; b < nBins; b++) {
        fftMean[b] = Math.sqrt(fftMean[b] / nx);
      }

      // 3. Real Exact DMD (2-step delay lift for real standing cosines so rank = 4)
      const H = LA.buildHankel(X, 2);
      const ncols = H[0].length;
      const H0 = LA.subMat(H, 0, 2 * nx, 0, ncols - 1);
      const H1 = LA.subMat(H, 0, 2 * nx, 1, ncols);
      const dmdRes = LA.exactDMD(H0, H1, 4, { dt: dt, Xfull: H });

      const pairs = groupEigenPairs(dmdRes);
      pairs.sort(function (a, b) { return a.freq - b.freq; });

      // Extract normalized spatial modes and exact temporal evolutions for Mode 1 & Mode 2
      const dmdModes = [];
      for (let p = 0; p < Math.min(2, pairs.length); p++) {
        const grp = pairs[p];
        const idx = grp.primary;
        const pRe = new Array(nx);
        const pIm = new Array(nx);
        for (let i = 0; i < nx; i++) {
          pRe[i] = dmdRes.PhiRe[i][idx];
          pIm[i] = dmdRes.PhiIm[i][idx];
        }
        const ref = p === 0 ? g1Unit : g2Unit;
        const aligned = alignRealMode(pRe, pIm, ref);

        // Exact modal contribution projected onto aligned spatial mode
        const bR = dmdRes.bOptRe[idx];
        const bI = dmdRes.bOptIm[idx];
        const coeffRe = new Array(nx);
        const coeffIm = new Array(nx);
        for (let i = 0; i < nx; i++) {
          coeffRe[i] = pRe[i] * bR - pIm[i] * bI;
          coeffIm[i] = pRe[i] * bI + pIm[i] * bR;
        }
        const mult = grp.isPair ? 2 : 1;
        const temporal = new Array(nt);
        for (let k = 0; k < nt; k++) {
          const ev = LA.cPow(grp.mu, k);
          let proj = 0;
          for (let i = 0; i < nx; i++) {
            const val = mult * (coeffRe[i] * ev.re - coeffIm[i] * ev.im);
            proj += aligned.vec[i] * val;
          }
          temporal[k] = proj;
        }
        dmdModes.push({
          spatial: aligned.vec,
          temporal: temporal,
          freq: grp.freq,
          sigma: grp.sigma,
          mag: grp.mag
        });
      }

      const dmdF1 = dmdModes[0] ? dmdModes[0].freq : 0;
      const dmdF2 = dmdModes[1] ? dmdModes[1].freq : 0;
      const dmdS2 = dmdModes[1] ? dmdModes[1].sigma : 0;

      setReadout(dom.readouts, 'podMix', UI.fmt(podMixPct, 1) + '%');
      setReadout(dom.readouts, 'dmdF1', UI.fmt(dmdF1, 2) + ' Hz');
      setReadout(dom.readouts, 'dmdF2', UI.fmt(dmdF2, 2) + ' Hz');
      setReadout(dom.readouts, 'dmdS2', (dmdS2 >= 0 ? '+' : '') + UI.fmt(dmdS2, 2));

      cache = {
        X: X,
        maxAbs: Math.max(0.5, maxAbs),
        f2True: f2True,
        u1: u1,
        u2: u2,
        v1: v1,
        v2: v2,
        dftV1: dftV1,
        dftV2: dftV2,
        fftGrid: fftGrid,
        fftMean: fftMean,
        fftMax: fftMax,
        freqs: dftV1.freqs,
        dmdModes: dmdModes
      };
    }

    function drawSpatialOverlay(ctx, box, pal, title, m1, m2, ref1, ref2, lbl1, lbl2) {
      drawPanelCard(ctx, box, pal);
      let yMax = 0.45;
      for (let i = 0; i < nx; i++) {
        yMax = Math.max(yMax, Math.abs(m1[i]), Math.abs(m2[i]), Math.abs(ref1[i]), Math.abs(ref2[i]));
      }
      yMax *= 1.18;
      const ax = UI.drawGridAxes(ctx, box, pal, [-10, 10], [-yMax, yMax], {
        pad: { left: 52, right: 14, top: 28, bottom: 28 },
        title: title,
        xTicks: [-10, -5, 0, 5, 10],
        yTickCount: 3,
        yFmt: function (v) { return UI.fmt(v, 2); }
      });

      ctx.save();
      // Ground truth dashed guides
      [
        { arr: ref1, color: UI.withAlpha(pal.blue, 0.55) },
        { arr: ref2, color: UI.withAlpha(pal.cardinal, 0.55) }
      ].forEach(function (g) {
        ctx.strokeStyle = g.color;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        for (let i = 0; i < nx; i++) {
          const sx = ax.toX(xGrid[i]);
          const sy = ax.toY(g.arr[i]);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Extracted modes solid
      [
        { arr: m1, color: pal.blue },
        { arr: m2, color: pal.cardinal }
      ].forEach(function (g) {
        ctx.strokeStyle = g.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i < nx; i++) {
          const sx = ax.toX(xGrid[i]);
          const sy = ax.toY(g.arr[i]);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      });
      ctx.restore();

      drawInlineLegend(
        ctx,
        [
          { label: lbl1, color: pal.blue },
          { label: lbl2, color: pal.cardinal },
          { label: 'True', color: pal.textMuted, dash: [4, 3] }
        ],
        ax.plotBox.x + ax.plotBox.w,
        ax.plotBox.y - 13,
        pal,
        titleEndX(ctx, ax.plotBox.x, title)
      );
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 250, { breakpoint: 620, minH: 430 });
      if (!fit || !cache) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.clearRect(0, 0, w, h);

      const pad = 6;
      const gap = 10;
      const stacked = w < 620;
      const leftBox = stacked
        ? { x: pad, y: pad, w: w - pad * 2, h: (h - pad * 2 - gap) * 0.5 }
        : { x: pad, y: pad, w: (w - pad * 2 - gap) * 0.5, h: h - pad * 2 };
      const rightBox = stacked
        ? { x: pad, y: pad + leftBox.h + gap, w: w - pad * 2, h: (h - pad * 2 - gap) * 0.5 }
        : { x: pad + leftBox.w + gap, y: pad, w: (w - pad * 2 - gap) * 0.5, h: h - pad * 2 };

      if (state.view === 'field') {
        // Left: 2D Space-Time Heatmap f(x, t)
        drawPanelCard(ctx, leftBox, pal);
        const axL = UI.drawGridAxes(ctx, leftBox, pal, [0, (nt - 1) * dt], [-10, 10], {
          pad: { left: 50, right: 14, top: 28, bottom: 28 },
          title: 'Mixed Field f(x, t)',
          xTickCount: 4,
          yTicks: [-10, 0, 10],
          xFmt: function (v) { return UI.fmt(v, 1); },
          yFmt: function (v) { return String(Math.round(v)); },
          zeroLines: false
        });
        UI.drawHeatmap(
          ctx,
          axL.plotBox,
          cache.X,
          nt,
          nx,
          -cache.maxAbs,
          cache.maxAbs,
          UI.rdbu,
          { flipY: true, smooth: true }
        );
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(axL.plotBox.x, axL.plotBox.y, axL.plotBox.w, axL.plotBox.h);

        // Right: True two-component temporal signals
        drawPanelCard(ctx, rightBox, pal);
        const tMax = (nt - 1) * dt;
        const envMax = Math.max(1.3, Math.exp(Math.max(0, state.sigma2) * tMax) * 1.15);
        const rTitleF = 'True Signals';
        const axR = UI.drawGridAxes(ctx, rightBox, pal, [0, tMax], [-envMax, envMax], {
          pad: { left: 52, right: 14, top: 28, bottom: 28 },
          title: rTitleF,
          xTickCount: 4,
          yTickCount: 3,
          xFmt: function (v) { return UI.fmt(v, 1); },
          yFmt: function (v) { return UI.fmt(v, 1); }
        });

        ctx.save();
        // Component 1: cos(w1 t)
        ctx.strokeStyle = pal.blue;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let k = 0; k < nt; k++) {
          const t = k * dt;
          const sx = axR.toX(t);
          const sy = axR.toY(Math.cos(w1True * t));
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Component 2: exp(s2 t) cos(w2 t)
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let k = 0; k < nt; k++) {
          const t = k * dt;
          const sx = axR.toX(t);
          const sy = axR.toY(Math.exp(state.sigma2 * t) * Math.cos(2 * Math.PI * cache.f2True * t));
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();

        drawInlineLegend(
          ctx,
          [
            { label: 'f₁', color: pal.blue },
            { label: 'f₂ (σ₂)', color: pal.cardinal }
          ],
          axR.plotBox.x + axR.plotBox.w,
          axR.plotBox.y - 13,
          pal,
          titleEndX(ctx, axR.plotBox.x, rTitleF)
        );
      } else if (state.view === 'pod') {
        // Left: POD spatial modes u1, u2 vs true g1, g2 (shows spatial mixing!)
        drawSpatialOverlay(
          ctx,
          leftBox,
          pal,
          'POD Modes u₁, u₂',
          cache.u1,
          cache.u2,
          g1Unit,
          g2Unit,
          'u₁',
          'u₂'
        );

        // Right: DFT spectra of v1(t) and v2(t) proving POD mixes both frequencies
        drawPanelCard(ctx, rightBox, pal);
        const fMax = cache.freqs[cache.freqs.length - 1];
        let specMax = 0.05;
        for (let b = 0; b < cache.freqs.length; b++) {
          specMax = Math.max(specMax, cache.dftV1.mags[b], cache.dftV2.mags[b]);
        }
        const rTitleP = 'POD Spectra';
        const axR = UI.drawGridAxes(ctx, rightBox, pal, [0, fMax], [0, specMax * 1.18], {
          pad: { left: 52, right: 14, top: 28, bottom: 28 },
          title: rTitleP,
          xTickCount: 4,
          yTickCount: 3,
          xFmt: function (v) { return UI.fmt(v, 1); },
          yFmt: function (v) { return UI.fmt(v, 2); }
        });

        ctx.save();
        // True frequency reference markers
        UI.drawDashed(ctx, axR.toX(f1True), axR.plotBox.y, axR.toX(f1True), axR.plotBox.y + axR.plotBox.h, UI.withAlpha(pal.blue, 0.5), [3, 4], 1.2);
        UI.drawDashed(ctx, axR.toX(cache.f2True), axR.plotBox.y, axR.toX(cache.f2True), axR.plotBox.y + axR.plotBox.h, UI.withAlpha(pal.cardinal, 0.5), [3, 4], 1.2);

        [
          { dft: cache.dftV1, color: pal.blue },
          { dft: cache.dftV2, color: pal.cardinal }
        ].forEach(function (s) {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let b = 0; b < s.dft.freqs.length; b++) {
            const sx = axR.toX(s.dft.freqs[b]);
            const sy = axR.toY(s.dft.mags[b]);
            if (b === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        });
        ctx.restore();

        drawInlineLegend(
          ctx,
          [
            { label: 'v₁(f)', color: pal.blue },
            { label: 'v₂(f)', color: pal.cardinal }
          ],
          axR.plotBox.x + axR.plotBox.w,
          axR.plotBox.y - 13,
          pal,
          titleEndX(ctx, axR.plotBox.x, rTitleP)
        );
      } else if (state.view === 'fft') {
        // Left: 2D Space-Frequency heatmap |F(x, f)|
        drawPanelCard(ctx, leftBox, pal);
        const fMax = cache.freqs[cache.freqs.length - 1];
        const axL = UI.drawGridAxes(ctx, leftBox, pal, [0, fMax], [-10, 10], {
          pad: { left: 50, right: 14, top: 28, bottom: 28 },
          title: 'Space-Frequency |F(x, f)|',
          xTickCount: 4,
          yTicks: [-10, 0, 10],
          xFmt: function (v) { return UI.fmt(v, 1); },
          yFmt: function (v) { return String(Math.round(v)); },
          zeroLines: false
        });
        UI.drawHeatmap(
          ctx,
          axL.plotBox,
          cache.fftGrid,
          cache.freqs.length,
          nx,
          0,
          cache.fftMax,
          UI.coolwarm,
          { flipY: true, smooth: true }
        );
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(axL.plotBox.x, axL.plotBox.y, axL.plotBox.w, axL.plotBox.h);

        // Right: Spatially averaged FFT spectrum (assumes sigma = 0)
        drawPanelCard(ctx, rightBox, pal);
        let mMax = 0.05;
        for (let b = 0; b < cache.fftMean.length; b++) {
          if (cache.fftMean[b] > mMax) mMax = cache.fftMean[b];
        }
        const axR = UI.drawGridAxes(ctx, rightBox, pal, [0, fMax], [0, mMax * 1.18], {
          pad: { left: 52, right: 14, top: 28, bottom: 28 },
          title: 'FFT Spectrum (Fixed σ = 0)',
          xTickCount: 4,
          yTickCount: 3,
          xFmt: function (v) { return UI.fmt(v, 1); },
          yFmt: function (v) { return UI.fmt(v, 2); }
        });

        ctx.save();
        // Filled spectrum curve
        ctx.fillStyle = UI.withAlpha(pal.amber, pal.theme === 'light' ? 0.16 : 0.22);
        ctx.beginPath();
        ctx.moveTo(axR.toX(cache.freqs[0]), axR.toY(0));
        for (let b = 0; b < cache.freqs.length; b++) {
          ctx.lineTo(axR.toX(cache.freqs[b]), axR.toY(cache.fftMean[b]));
        }
        ctx.lineTo(axR.toX(cache.freqs[cache.freqs.length - 1]), axR.toY(0));
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let b = 0; b < cache.freqs.length; b++) {
          const sx = axR.toX(cache.freqs[b]);
          const sy = axR.toY(cache.fftMean[b]);
          if (b === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Mark true f1 and broadened f2
        UI.drawDashed(ctx, axR.toX(f1True), axR.plotBox.y, axR.toX(f1True), axR.plotBox.y + axR.plotBox.h, pal.blue, [3, 4], 1.3);
        UI.drawDashed(ctx, axR.toX(cache.f2True), axR.plotBox.y, axR.toX(cache.f2True), axR.plotBox.y + axR.plotBox.h, pal.cardinal, [3, 4], 1.3);

        UI.drawLabelPill(ctx, 'σ₂ invisible to FFT', axR.plotBox.x + axR.plotBox.w - 6, axR.plotBox.y + 18, pal, {
          align: 'right',
          clampTo: axR.plotBox,
          clampPad: 6,
          color: pal.textMuted,
          bg: UI.withAlpha(pal.surface, 0.92),
          font: UI.FONT_MONO
        });
        ctx.restore();
      } else {
        // Exact DMD view: Left = separated spatial modes Re(phi_1), Re(phi_2) vs true g1, g2
        const m0 = cache.dmdModes[0] || { spatial: g1Unit, temporal: new Array(nt).fill(0), freq: f1True, sigma: 0 };
        const m1 = cache.dmdModes[1] || { spatial: g2Unit, temporal: new Array(nt).fill(0), freq: cache.f2True, sigma: state.sigma2 };

        drawSpatialOverlay(
          ctx,
          leftBox,
          pal,
          'DMD Modes φ₁, φ₂',
          m0.spatial,
          m1.spatial,
          g1Unit,
          g2Unit,
          'φ₁',
          'φ₂'
        );

        // Right: Pure decoupled temporal evolutions Re(b_j exp(w_j t))
        drawPanelCard(ctx, rightBox, pal);
        let tAbsMax = 0.5;
        for (let k = 0; k < nt; k++) {
          tAbsMax = Math.max(tAbsMax, Math.abs(m0.temporal[k]), Math.abs(m1.temporal[k]));
        }
        tAbsMax *= 1.15;
        const rTitleD = 'DMD Dynamics';
        const axR = UI.drawGridAxes(ctx, rightBox, pal, [0, (nt - 1) * dt], [-tAbsMax, tAbsMax], {
          pad: { left: 52, right: 14, top: 28, bottom: 28 },
          title: rTitleD,
          xTickCount: 4,
          yTickCount: 3,
          xFmt: function (v) { return UI.fmt(v, 1); },
          yFmt: function (v) { return UI.fmt(v, 1); }
        });

        ctx.save();
        [
          { arr: m0.temporal, color: pal.blue },
          { arr: m1.temporal, color: pal.cardinal }
        ].forEach(function (tr) {
          ctx.strokeStyle = tr.color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let k = 0; k < nt; k++) {
            const sx = axR.toX(k * dt);
            const sy = axR.toY(tr.arr[k]);
            if (k === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        });
        ctx.restore();

        drawInlineLegend(
          ctx,
          [
            { label: 'f₁=' + UI.fmt(m0.freq, 2), color: pal.blue },
            { label: 'f₂=' + UI.fmt(m1.freq, 2), color: pal.cardinal }
          ],
          axR.plotBox.x + axR.plotBox.w,
          axR.plotBox.y - 13,
          pal,
          titleEndX(ctx, axR.plotBox.x, rTitleD)
        );
      }
    }

    bindSlider(dom.sliders, 'sigma2', function (v) {
      state.sigma2 = v;
      recompute();
      render();
    });
    bindSlider(dom.sliders, 'freqRatio', function (v) {
      state.freqRatio = v;
      recompute();
      render();
    });

    recompute();
    render();
    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 3B: snapshot-pairs-lab (Slide 06: Shifted Snapshot Pairs X -> X' & A)
   * ========================================================================== */

  DMD.registerLab('snapshot-pairs-lab', function (mountEl, api) {
    const nx = 24;
    const mTotal = 28;
    const dt = 0.14;

    const state = {
      frame: 6,
      noise: 0.04,
      playing: false
    };

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'pair', label: 'Pair', value: 'x_6 → x_7' },
        { id: 'cols', label: 'Columns', value: (mTotal - 1) + ' pairs' },
        { id: 'stepErr', label: 'Step Err', value: '--' },
        { id: 'globErr', label: '||X\'-AX||', value: '--' }
      ],
      sliders: [
        {
          id: 'frame',
          label: 'Snapshot index k',
          min: 1,
          max: mTotal - 1,
          step: 1,
          value: state.frame,
          format: function (v) { return 'k = ' + Math.round(v); }
        },
        {
          id: 'noise',
          label: 'Noise σ_n',
          min: 0.00,
          max: 0.25,
          step: 0.01,
          value: state.noise,
          format: function (v) { return UI.fmt(v, 2); }
        }
      ]
    });

    UI.createToggleButton(dom.toolbar, 'Auto-Step k', false, function (on) {
      state.playing = on;
    });

    const xCoords = new Array(nx);
    const Xclean = LA.zeros(nx, mTotal);
    for (let i = 0; i < nx; i++) {
      const x = -1 + (2 * i) / (nx - 1);
      xCoords[i] = x;
      const e1 = Math.exp(-1.9 * (x + 0.28) * (x + 0.28));
      const e2 = Math.exp(-2.2 * (x - 0.30) * (x - 0.30));
      for (let k = 0; k < mTotal; k++) {
        const t = k * dt;
        Xclean[i][k] =
          1.25 * e1 * Math.cos(3.0 * x - 2.4 * t) * Math.exp(-0.03 * t) +
          0.75 * e2 * Math.sin(4.4 * x - 4.8 * t) * Math.exp(-0.07 * t);
      }
    }

    const rng = UI.seededRng(601);
    const Znoise = LA.zeros(nx, mTotal);
    for (let i = 0; i < nx; i++) {
      for (let k = 0; k < mTotal; k++) Znoise[i][k] = rng.randn();
    }

    let cache = null;
    let accumT = 0;

    function recompute() {
      const Xall = LA.addMat(Xclean, Znoise, 1, state.noise);
      const X0 = LA.subMat(Xall, 0, nx, 0, mTotal - 1);
      const X1 = LA.subMat(Xall, 0, nx, 1, mTotal);
      // Rank-4 least-squares propagator A = X' V_r Sigma_r^{-1} U_r^T
      const res = LA.exactDMD(X0, X1, 4, { dt: dt, Xfull: Xall });
      const r = res.r;
      const Ur = LA.subMat(res.U, 0, nx, 0, r);
      const Vr = LA.subMat(res.V, 0, mTotal - 1, 0, r);
      const XpVr = LA.matMul(X1, Vr);
      const XpVrSinv = LA.zeros(nx, r);
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < r; j++) {
          XpVrSinv[i][j] = XpVr[i][j] / (res.S[j] || 1);
        }
      }
      const A = LA.matMul(XpVrSinv, LA.transpose(Ur));
      const AX = LA.matMul(A, X0);
      const diff = LA.addMat(X1, AX, 1, -1);
      const globErr = LA.froNorm(diff) / (LA.froNorm(X1) || 1);

      let maxAbs = 0.5;
      for (let i = 0; i < nx; i++) {
        for (let k = 0; k < mTotal; k++) {
          const av = Math.abs(Xall[i][k]);
          if (av > maxAbs) maxAbs = av;
        }
      }

      cache = { Xall: Xall, A: A, globErr: globErr, maxAbs: maxAbs };
      updateFrameReadouts();
    }

    function updateFrameReadouts() {
      if (!cache) return;
      const kIdx = state.frame - 1;
      const xk = colOf(cache.Xall, kIdx);
      const xNext = colOf(cache.Xall, kIdx + 1);
      const xPred = LA.matVec(cache.A, xk);
      let num = 0;
      let den = 0;
      for (let i = 0; i < nx; i++) {
        const d = xNext[i] - xPred[i];
        num += d * d;
        den += xNext[i] * xNext[i];
      }
      const stepErr = Math.sqrt(num) / (Math.sqrt(den) || 1);
      setReadout(dom.readouts, 'pair', 'x(' + state.frame + ') → x(' + (state.frame + 1) + ')');
      setReadout(dom.readouts, 'stepErr', UI.fmt(100 * stepErr, 1) + '%');
      setReadout(dom.readouts, 'globErr', UI.fmt(100 * cache.globErr, 1) + '%');
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 330, { breakpoint: 460, minH: 380 });
      if (!fit || !cache) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.clearRect(0, 0, w, h);
      const pad = 6;
      const gap = 10;
      const topH = Math.floor((h - pad * 2 - gap) * 0.48);
      const botH = h - pad * 2 - gap - topH;
      const topBox = { x: pad, y: pad, w: w - pad * 2, h: topH };
      const botBox = { x: pad, y: pad + topH + gap, w: w - pad * 2, h: botH };

      // Top panel: Snapshot Matrix [x_1 ... x_m] with highlighted column pair (k, k+1)
      drawPanelCard(ctx, topBox, pal);
      const hmTitle = 'Snapshot Matrix [x₁ ... x_m]';
      const axTop = UI.drawGridAxes(ctx, topBox, pal, [1, mTotal], [-1, 1], {
        pad: { left: 52, right: 14, top: 28, bottom: 26 },
        title: hmTitle,
        xTicks: [1, 7, 14, 21, mTotal],
        yTicks: [-1, 0, 1],
        xFmt: function (v) { return String(Math.round(v)); },
        yFmt: function (v) { return UI.fmt(v, 0); },
        zeroLines: false
      });
      UI.drawHeatmap(ctx, axTop.plotBox, cache.Xall, mTotal, nx, -cache.maxAbs, cache.maxAbs, UI.rdbu, {
        flipY: true,
        smooth: false
      });
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(axTop.plotBox.x, axTop.plotBox.y, axTop.plotBox.w, axTop.plotBox.h);

      // Highlight column k (in X) and column k+1 (in X')
      const colW = axTop.plotBox.w / mTotal;
      const xColK = axTop.plotBox.x + (state.frame - 1) * colW;
      const xColKp = axTop.plotBox.x + state.frame * colW;
      ctx.save();
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(xColK, axTop.plotBox.y, colW, axTop.plotBox.h);
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(xColKp, axTop.plotBox.y, colW, axTop.plotBox.h);
      ctx.restore();

      drawInlineLegend(
        ctx,
        [
          { label: 'x(k) ∈ X', color: pal.blue, kind: 'box' },
          { label: 'x(k+1) ∈ X\'', color: pal.cardinal, kind: 'box' }
        ],
        axTop.plotBox.x + axTop.plotBox.w,
        axTop.plotBox.y - 13,
        pal,
        titleEndX(ctx, axTop.plotBox.x, hmTitle)
      );

      // Bottom panel: Column x_k, actual next column x_{k+1}, and linear prediction A x_k
      drawPanelCard(ctx, botBox, pal);
      const kIdx = state.frame - 1;
      const xk = colOf(cache.Xall, kIdx);
      const xNext = colOf(cache.Xall, kIdx + 1);
      const xPred = LA.matVec(cache.A, xk);

      let yLim = 1.45;
      for (let i = 0; i < nx; i++) {
        yLim = Math.max(yLim, Math.abs(xk[i]), Math.abs(xNext[i]), Math.abs(xPred[i]));
      }
      yLim = Math.min(3.2, yLim * 1.15);

      const stTitle = 'Step Fit: A x(' + state.frame + ') ≈ x(' + (state.frame + 1) + ')';
      const axBot = UI.drawGridAxes(ctx, botBox, pal, [-1, 1], [-yLim, yLim], {
        pad: { left: 52, right: 14, top: 28, bottom: 26 },
        title: stTitle,
        xTicks: [-1, -0.5, 0, 0.5, 1],
        yTickCount: 3,
        yFmt: function (v) { return UI.fmt(v, 1); }
      });

      ctx.save();
      [
        { arr: xk, color: UI.withAlpha(pal.blue, 0.72), lw: 1.9, dash: [4, 4] },
        { arr: xNext, color: pal.text, lw: 2.3, dash: [] },
        { arr: xPred, color: pal.cardinal, lw: 2.4, dash: [6, 3] }
      ].forEach(function (tr) {
        ctx.strokeStyle = tr.color;
        ctx.lineWidth = tr.lw;
        ctx.setLineDash(tr.dash);
        ctx.beginPath();
        for (let i = 0; i < nx; i++) {
          const sx = axBot.toX(xCoords[i]);
          const sy = axBot.toY(tr.arr[i]);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);
      ctx.restore();

      drawInlineLegend(
        ctx,
        [
          { label: 'x(k)', color: pal.blue, dash: [4, 3] },
          { label: 'x(k+1)', color: pal.text },
          { label: 'A x(k)', color: pal.cardinal, dash: [5, 3] }
        ],
        axBot.plotBox.x + axBot.plotBox.w,
        axBot.plotBox.y - 13,
        pal,
        titleEndX(ctx, axBot.plotBox.x, stTitle)
      );
    }

    bindSlider(dom.sliders, 'frame', function (v) {
      state.frame = Math.round(v);
      updateFrameReadouts();
      render();
    });
    bindSlider(dom.sliders, 'noise', function (v) {
      state.noise = v;
      recompute();
      render();
    });

    api.registerAnimationLoop(function (dtFrame) {
      if (!state.playing) return;
      accumT += dtFrame;
      if (accumT >= 0.42) {
        accumT = 0;
        const nextK = state.frame >= mTotal - 1 ? 1 : state.frame + 1;
        state.frame = setSliderVal(dom.sliders, 'frame', nextK);
        updateFrameReadouts();
        render();
      }
    });

    recompute();
    render();
    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 4: svd-truncation-lab (Slide 07: SVD Rank & Gavish-Donoho Threshold)
   * ========================================================================== */

  DMD.registerLab('svd-truncation-lab', function (mountEl, api) {
    const state = {
      rank: 3,
      noise: 0.12
    };

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'rank', label: 'r', value: '3' },
        { id: 'gdRank', label: 'r_GD', value: '3' },
        { id: 'energy', label: 'Energy', value: '--' },
        { id: 'relErr', label: 'Rel Err', value: '--' }
      ],
      sliders: [
        {
          id: 'rank',
          label: 'Truncation rank r',
          min: 1,
          max: 12,
          step: 1,
          value: state.rank,
          format: function (v) { return String(Math.round(v)); }
        },
        {
          id: 'noise',
          label: 'Noise σ_n',
          min: 0.0,
          max: 0.40,
          step: 0.01,
          value: state.noise,
          format: function (v) { return UI.fmt(v, 2); }
        }
      ]
    });

    const nx = 32;
    const m = 40;
    const dt = 0.15;
    const snapIdx = 12;

    // Build exact rank-3 clean spatiotemporal snapshot matrix + deterministic noise matrix
    const xCoords = new Array(nx);
    const Xclean = LA.zeros(nx, m);
    for (let i = 0; i < nx; i++) {
      const x = -1 + (2 * i) / (nx - 1);
      xCoords[i] = x;
      const phi1 = Math.exp(-2.3 * (x + 0.35) * (x + 0.35));
      const phi2 = Math.sin(Math.PI * x) * Math.exp(-0.75 * x * x);
      const phi3 = Math.cos(2.2 * Math.PI * x) * Math.exp(-1.5 * (x - 0.30) * (x - 0.30));
      for (let k = 0; k < m; k++) {
        const t = k * dt;
        Xclean[i][k] =
          1.45 * phi1 * Math.cos(1.6 * t) +
          0.95 * phi2 * Math.sin(2.9 * t + 0.4) * Math.exp(-0.06 * t) +
          0.62 * phi3 * Math.cos(4.6 * t - 0.5);
      }
    }
    const cleanFrob = LA.froNorm(Xclean) || 1;

    const rng = UI.seededRng(42);
    const Znoise = LA.zeros(nx, m);
    for (let i = 0; i < nx; i++) {
      for (let k = 0; k < m; k++) {
        Znoise[i][k] = rng.randn();
      }
    }

    let svdCache = null;
    let reconSnap = new Array(nx);
    let gdRankCur = 3;

    function recomputeSvd() {
      const Xnoisy = LA.addMat(Xclean, Znoise, 1, state.noise);
      const dec = LA.svd(Xnoisy);
      const gd = LA.gavishDonohoThreshold(dec.S, nx, m);

      // Cleanly report true rank 3 when sigma_n = 0 (median singular value = 0)
      let rGd = gd.rank;
      if (state.noise < 1e-6) {
        rGd = 0;
        const eps = 1e-8 * (dec.S[0] || 1);
        for (let j = 0; j < dec.S.length; j++) {
          if (dec.S[j] > eps) rGd++;
        }
      }
      gdRankCur = UI.clamp(rGd, 1, 12);

      let totalEnergy = 0;
      for (let j = 0; j < dec.S.length; j++) {
        totalEnergy += dec.S[j] * dec.S[j];
      }

      svdCache = {
        Xnoisy: Xnoisy,
        U: dec.U,
        S: dec.S,
        V: dec.V,
        tau: state.noise < 1e-6 ? 0 : gd.tau,
        rGd: gdRankCur,
        totalEnergy: totalEnergy || 1
      };
      recomputeRank();
    }

    function recomputeRank() {
      if (!svdCache) return;
      const r = Math.min(state.rank, svdCache.S.length);
      const U = svdCache.U;
      const S = svdCache.S;
      const V = svdCache.V;

      let keptE = 0;
      for (let j = 0; j < r; j++) keptE += S[j] * S[j];
      const energyPct = (100 * keptE) / svdCache.totalEnergy;

      // Reconstruct X_r and compute exact denoising error ||X_r - X_clean||_F / ||X_clean||_F
      let errSq = 0;
      for (let i = 0; i < nx; i++) {
        const uRow = U[i];
        for (let k = 0; k < m; k++) {
          const vRow = V[k];
          let val = 0;
          for (let j = 0; j < r; j++) {
            val += uRow[j] * S[j] * vRow[j];
          }
          if (k === snapIdx) reconSnap[i] = val;
          const diff = val - Xclean[i][k];
          errSq += diff * diff;
        }
      }
      const relErrPct = (100 * Math.sqrt(errSq)) / cleanFrob;

      setReadout(dom.readouts, 'rank', String(r));
      setReadout(dom.readouts, 'gdRank', String(svdCache.rGd));
      setReadout(dom.readouts, 'energy', UI.fmt(energyPct, 1) + '%');
      setReadout(dom.readouts, 'relErr', UI.fmt(relErrPct, 1) + '%');
    }

    // Toolbar action button: snap rank slider directly to Gavish-Donoho rank
    UI.createPillGroup(
      dom.toolbar,
      [
        { id: 'use-gd', label: 'Use GD Rank', actionOnly: true },
        { id: 'reset', label: 'Reset', actionOnly: true }
      ],
      '',
      function (id) {
        if (id === 'use-gd') {
          state.rank = setSliderVal(dom.sliders, 'rank', gdRankCur);
          recomputeRank();
          render();
        } else if (id === 'reset') {
          state.rank = setSliderVal(dom.sliders, 'rank', 3);
          state.noise = setSliderVal(dom.sliders, 'noise', 0.12);
          recomputeSvd();
          render();
        }
      }
    );

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 330, { breakpoint: 460, minH: 380 });
      if (!fit || !svdCache) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.clearRect(0, 0, w, h);

      const pad = 6;
      const gap = 10;
      const topH = Math.floor((h - pad * 2 - gap) * 0.50);
      const botH = h - pad * 2 - gap - topH;
      const topBox = { x: pad, y: pad, w: w - pad * 2, h: topH };
      const botBox = { x: pad, y: pad + topH + gap, w: w - pad * 2, h: botH };

      // Top panel: Log-scale singular value spectrum + Gavish-Donoho threshold tau*
      drawPanelCard(ctx, topBox, pal);
      const nBars = Math.min(16, svdCache.S.length);
      const logMin = -2.0;
      const s0Log = Math.log10(Math.max(1e-2, svdCache.S[0]));
      const logMax = Math.max(1.4, Math.ceil(s0Log * 2) / 2 + 0.25);

      const svTitle = 'Singular Values log₁₀(σ_j)';
      const axTop = UI.drawGridAxes(ctx, topBox, pal, [0.4, nBars + 0.6], [logMin, logMax], {
        pad: { left: 56, right: 14, top: 28, bottom: 28 },
        title: svTitle,
        xTicks: [1, 3, 6, 9, 12, 16],
        yTicks: [-2, -1, 0, 1],
        xFmt: function (v) { return String(Math.round(v)); },
        yFmt: function (v) {
          const p = Math.round(v);
          return p === 0 ? '1' : p === 1 ? '10' : '1e' + p;
        },
        zeroLines: false
      });

      const barW = Math.max(6, (axTop.plotBox.w / nBars) * 0.62);
      ctx.save();
      for (let j = 0; j < nBars; j++) {
        const val = Math.max(Math.pow(10, logMin), svdCache.S[j]);
        const lv = UI.clamp(Math.log10(val), logMin, logMax);
        const cx = axTop.toX(j + 1);
        const yTop = axTop.toY(lv);
        const yBot = axTop.toY(logMin);
        ctx.fillStyle = j < state.rank ? pal.cardinal : UI.withAlpha(pal.textMuted, 0.34);
        ctx.fillRect(cx - barW * 0.5, yTop, barW, Math.max(2, yBot - yTop));
      }

      // Rank cutoff vertical guide
      const cutX = axTop.toX(state.rank + 0.5);
      UI.drawDashed(ctx, cutX, axTop.plotBox.y, cutX, axTop.plotBox.y + axTop.plotBox.h, pal.blue, [4, 4], 1.4);

      // Gavish-Donoho threshold horizontal line tau*
      if (svdCache.tau > Math.pow(10, logMin)) {
        const tauLog = UI.clamp(Math.log10(svdCache.tau), logMin, logMax);
        const ty = axTop.toY(tauLog);
        UI.drawDashed(ctx, axTop.plotBox.x, ty, axTop.plotBox.x + axTop.plotBox.w, ty, pal.teal, [6, 4], 1.8);
        const pillY = ty > axTop.plotBox.y + 30 ? ty - 16 : ty + 16;
        UI.drawLabelPill(
          ctx,
          'τ* = ' + UI.fmt(svdCache.tau, 2) + ' (r_GD=' + svdCache.rGd + ')',
          axTop.plotBox.x + axTop.plotBox.w - 6,
          pillY,
          pal,
          {
            align: 'right',
            clampTo: axTop.plotBox,
            clampPad: 5,
            color: pal.teal,
            border: UI.withAlpha(pal.teal, 0.5),
            bg: UI.withAlpha(pal.surface, 0.94),
            font: UI.FONT_MONO
          }
        );
      }
      ctx.restore();

      drawInlineLegend(
        ctx,
        [
          { label: 'Kept', color: pal.cardinal, kind: 'box' },
          { label: 'Drop', color: UI.withAlpha(pal.textMuted, 0.45), kind: 'box' }
        ],
        axTop.plotBox.x + axTop.plotBox.w,
        axTop.plotBox.y - 13,
        pal,
        titleEndX(ctx, axTop.plotBox.x, svTitle)
      );

      // Bottom panel: Clean vs Noisy vs Rank-r SVD Snapshot
      drawPanelCard(ctx, botBox, pal);
      let yLim = 1.65;
      for (let i = 0; i < nx; i++) {
        yLim = Math.max(
          yLim,
          Math.abs(Xclean[i][snapIdx]),
          Math.abs(svdCache.Xnoisy[i][snapIdx]),
          Math.abs(reconSnap[i])
        );
      }
      yLim = Math.min(3.2, yLim * 1.15);

      const snTitle = 'Snapshot Denoising (t = ' + snapIdx + ')';
      const axBot = UI.drawGridAxes(ctx, botBox, pal, [-1, 1], [-yLim, yLim], {
        pad: { left: 56, right: 14, top: 28, bottom: 28 },
        title: snTitle,
        xTicks: [-1, -0.5, 0, 0.5, 1],
        yTickCount: 3,
        yFmt: function (v) { return UI.fmt(v, 1); }
      });

      ctx.save();
      // Noisy observation dots
      ctx.fillStyle = UI.withAlpha(pal.textMuted, 0.72);
      for (let i = 0; i < nx; i++) {
        ctx.beginPath();
        ctx.arc(axBot.toX(xCoords[i]), axBot.toY(svdCache.Xnoisy[i][snapIdx]), 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Clean ground truth dashed
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 1.9;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i < nx; i++) {
        const sx = axBot.toX(xCoords[i]);
        const sy = axBot.toY(Xclean[i][snapIdx]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Rank-r SVD reconstruction solid
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < nx; i++) {
        const sx = axBot.toX(xCoords[i]);
        const sy = axBot.toY(reconSnap[i]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();

      drawInlineLegend(
        ctx,
        [
          { label: 'Noisy', color: pal.textMuted, kind: 'dot' },
          { label: 'Clean', color: pal.teal, dash: [4, 3] },
          { label: 'r=' + state.rank, color: pal.cardinal }
        ],
        axBot.plotBox.x + axBot.plotBox.w,
        axBot.plotBox.y - 13,
        pal,
        titleEndX(ctx, axBot.plotBox.x, snTitle)
      );
    }

    bindSlider(dom.sliders, 'rank', function (v) {
      state.rank = Math.round(v);
      recomputeRank();
      render();
    });
    bindSlider(dom.sliders, 'noise', function (v) {
      state.noise = v;
      recomputeSvd();
      render();
    });

    recomputeSvd();
    render();
    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 5: exact-dmd-stepper (Slide 06: 4-Step Exact vs Projected DMD)
   * ========================================================================== */

  DMD.registerLab('exact-dmd-stepper', function (mountEl, api, opts) {
    opts = opts || {};
    const state = {
      step: opts.defaultStep || 'svd',
      modeType: opts.defaultModeType || 'exact',
      rank: typeof opts.defaultRank === 'number' ? opts.defaultRank : 4
    };

    const showStepBar = !opts.hideStepBar;
    const showModeType = !opts.hideModeType;

    const readoutSpecs = showModeType
      ? [
          { id: 'rank', label: 'Rank r', value: String(state.rank) },
          { id: 'maxMu', label: 'max|μ|', value: '--' },
          { id: 'resid', label: '||Aφ-μφ||', value: '--' },
          { id: 'mType', label: 'Mode Type', value: 'Exact' }
        ]
      : [
          { id: 'rank', label: 'Rank r', value: String(state.rank) },
          { id: 'size', label: 'Reduced Ã', value: state.rank + '×' + state.rank },
          { id: 'maxMu', label: 'max|μ|', value: '--' }
        ];

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: showStepBar || showModeType,
      readouts: readoutSpecs,
      sliders: [
        {
          id: 'rank',
          label: 'SVD rank r',
          min: 2,
          max: 8,
          step: 1,
          value: state.rank,
          format: function (v) { return String(Math.round(v)); }
        }
      ]
    });

    if (showStepBar) {
      UI.createPillGroup(
        dom.toolbar,
        [
          { id: 'svd', label: '1. SVD' },
          { id: 'atilde', label: '2. Reduced Ã' },
          { id: 'eig', label: '3. Eig(Ã)' },
          { id: 'modes', label: '4. Modes Φ' }
        ],
        state.step,
        function (id) {
          state.step = id;
          render();
        }
      );
    }

    if (showModeType) {
      UI.createPillGroup(
        dom.toolbar,
        [
          { id: 'exact', label: 'Exact' },
          { id: 'projected', label: 'Projected' }
        ],
        state.modeType,
        function (id) {
          state.modeType = id;
          updateReadouts();
          render();
        }
      );
    }

    // 2-oscillator + drifting decay spatiotemporal system (nx = 24, m = 32)
    const nx = 24;
    const m = 32;
    const dt = 0.12;
    const xGrid = new Array(nx);
    const Xfull = LA.zeros(nx, m);
    for (let i = 0; i < nx; i++) {
      const x = -1 + (2 * i) / (nx - 1);
      xGrid[i] = x;
      const g1 = Math.exp(-1.9 * (x + 0.30) * (x + 0.30));
      const g2 = Math.exp(-2.2 * (x - 0.35) * (x - 0.35));
      for (let k = 0; k < m; k++) {
        const t = k * dt;
        const osc1 = 1.25 * g1 * Math.cos(3.2 * x - 2 * Math.PI * 0.65 * t) * Math.exp(-0.04 * t);
        const osc2 = 0.78 * g2 * Math.sin(4.4 * x - 2 * Math.PI * 1.45 * t) * Math.exp(-0.14 * t);
        const drift = 0.58 * Math.exp(-4.5 * Math.pow(x - (-0.45 + 0.24 * t), 2)) * Math.exp(-0.55 * t);
        Xfull[i][k] = osc1 + osc2 + drift;
      }
    }
    const X0 = LA.subMat(Xfull, 0, nx, 0, m - 1);
    const X1 = LA.subMat(Xfull, 0, nx, 1, m);

    let dmdData = null;

    function computeEigenResidual(A, phiRe, phiIm, muVal) {
      const n = phiRe.length;
      let nrmSq = 0;
      for (let i = 0; i < n; i++) nrmSq += phiRe[i] * phiRe[i] + phiIm[i] * phiIm[i];
      const nrm = Math.sqrt(nrmSq) || 1;
      const AphiR = LA.matVec(A, phiRe);
      const AphiI = LA.matVec(A, phiIm);
      let errSq = 0;
      for (let i = 0; i < n; i++) {
        const mR = muVal.re * phiRe[i] - muVal.im * phiIm[i];
        const mI = muVal.re * phiIm[i] + muVal.im * phiRe[i];
        const dR = (AphiR[i] - mR) / nrm;
        const dI = (AphiI[i] - mI) / nrm;
        errSq += dR * dR + dI * dI;
      }
      return Math.sqrt(errSq);
    }

    function recompute() {
      const res = LA.exactDMD(X0, X1, state.rank, { dt: dt, Xfull: Xfull });
      const r = res.r;

      // Build exact rank-r linear operator A_r = X' V_r Sigma_r^{-1} U_r^T
      const Ur = LA.subMat(res.U, 0, nx, 0, r);
      const Vr = LA.subMat(res.V, 0, m - 1, 0, r);
      const XpVr = LA.matMul(X1, Vr);
      const XpVrSinv = LA.zeros(nx, r);
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < r; j++) {
          XpVrSinv[i][j] = XpVr[i][j] / (res.S[j] || 1);
        }
      }
      const Ar = LA.matMul(XpVrSinv, LA.transpose(Ur));

      // Pick dominant oscillatory mode (or leading mode if all real)
      let domIdx = 0;
      let bestScore = -1;
      for (let k = 0; k < r; k++) {
        const amp = Math.hypot(res.bOptRe[k], res.bOptIm[k]);
        const oscBonus = Math.abs(res.mu[k].im) > 1e-4 ? 1.5 : 0.6;
        const score = amp * oscBonus;
        if (score > bestScore && res.mu[k].im >= -1e-6) {
          bestScore = score;
          domIdx = k;
        }
      }

      const exRe = colOf(res.PhiRe, domIdx);
      const exIm = colOf(res.PhiIm, domIdx);
      const prRe = colOf(res.PhiProjRe, domIdx);
      const prIm = colOf(res.PhiProjIm, domIdx);

      const resExact = computeEigenResidual(Ar, exRe, exIm, res.mu[domIdx]);
      const resProj = computeEigenResidual(Ar, prRe, prIm, res.mu[domIdx]);

      // Align Exact mode phase and match Projected mode to the exact same complex phase
      const exAligned = alignRealMode(exRe, exIm, null);
      const alpha = exAligned.alpha;

      // Compute complex inner product <phi_proj, phi_exact> to align projected phase
      let ipR = 0;
      let ipI = 0;
      for (let i = 0; i < nx; i++) {
        ipR += prRe[i] * exRe[i] + prIm[i] * exIm[i];
        ipI += prRe[i] * exIm[i] - prIm[i] * exRe[i];
      }
      const ipAng = Math.atan2(ipI, ipR);
      const cP = Math.cos(alpha - ipAng);
      const sP = Math.sin(alpha - ipAng);
      const prReal = new Array(nx);
      for (let i = 0; i < nx; i++) {
        prReal[i] = prRe[i] * cP + prIm[i] * sP;
      }
      const prNrm = LA.vecNorm(prReal) || 1;
      for (let i = 0; i < nx; i++) prReal[i] /= prNrm;
      if (LA.vecDot(prReal, exAligned.vec) < 0) {
        for (let i = 0; i < nx; i++) prReal[i] = -prReal[i];
      }

      let maxMu = 0;
      for (let k = 0; k < r; k++) {
        const mag = LA.cAbs(res.mu[k]);
        if (mag > maxMu) maxMu = mag;
      }

      // Also compute average residual across all modes for robustness
      let maxResExact = resExact;
      let maxResProj = resProj;
      for (let k = 0; k < r; k++) {
        const rE = computeEigenResidual(Ar, colOf(res.PhiRe, k), colOf(res.PhiIm, k), res.mu[k]);
        const rP = computeEigenResidual(Ar, colOf(res.PhiProjRe, k), colOf(res.PhiProjIm, k), res.mu[k]);
        if (rE > maxResExact) maxResExact = rE;
        if (rP > maxResProj) maxResProj = rP;
      }

      dmdData = {
        res: res,
        r: r,
        domIdx: domIdx,
        maxMu: maxMu,
        resExact: resExact,
        resProj: resProj,
        maxResExact: maxResExact,
        maxResProj: maxResProj,
        exactShape: exAligned.vec,
        projShape: prReal
      };
      updateReadouts();
    }

    function updateReadouts() {
      if (!dmdData) return;
      const isExact = state.modeType === 'exact';
      const resid = isExact ? dmdData.resExact : dmdData.resProj;
      setReadout(dom.readouts, 'rank', String(dmdData.r));
      setReadout(dom.readouts, 'size', dmdData.r + '×' + dmdData.r);
      setReadout(dom.readouts, 'maxMu', UI.fmt(dmdData.maxMu, 3));
      setReadout(dom.readouts, 'resid', resid < 1e-10 ? '0.00e+0' : UI.fmtSci(resid));
      setReadout(dom.readouts, 'mType', isExact ? 'Exact' : 'Projected');
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 330, { breakpoint: 460, minH: 360 });
      if (!fit || !dmdData) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const res = dmdData.res;
      const r = dmdData.r;

      ctx.clearRect(0, 0, w, h);
      const pad = 6;
      const gap = 10;

      if (state.step === 'svd') {
        // Step 1: Top = leading U_r spatial modes; Bottom = singular values Sigma_r
        const topH = Math.floor((h - pad * 2 - gap) * 0.54);
        const botH = h - pad * 2 - gap - topH;
        const topBox = { x: pad, y: pad, w: w - pad * 2, h: topH };
        const botBox = { x: pad, y: pad + topH + gap, w: w - pad * 2, h: botH };

        drawPanelCard(ctx, topBox, pal);
        const uTitle = 'POD Spatial Basis U_r (Leading 3)';
        const axU = UI.drawGridAxes(ctx, topBox, pal, [-1, 1], [-0.55, 0.55], {
          pad: { left: 52, right: 14, top: 28, bottom: 26 },
          title: uTitle,
          xTicks: [-1, 0, 1],
          yTickCount: 3,
          yFmt: function (v) { return UI.fmt(v, 2); }
        });

        const modeCols = [pal.cardinal, pal.teal, pal.blue];
        const nShowModes = Math.min(3, r);
        ctx.save();
        for (let mIdx = 0; mIdx < nShowModes; mIdx++) {
          ctx.strokeStyle = modeCols[mIdx];
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i < nx; i++) {
            const sx = axU.toX(xGrid[i]);
            const sy = axU.toY(res.U[i][mIdx]);
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
        ctx.restore();

        drawInlineLegend(
          ctx,
          modeCols.slice(0, nShowModes).map(function (c, i) { return { label: 'u' + (i + 1), color: c }; }),
          axU.plotBox.x + axU.plotBox.w,
          axU.plotBox.y - 13,
          pal,
          titleEndX(ctx, axU.plotBox.x, uTitle)
        );

        // Singular values
        drawPanelCard(ctx, botBox, pal);
        const nShowS = Math.min(10, res.S.length);
        const sMax = Math.max(1e-6, res.S[0]);
        const axS = UI.drawGridAxes(ctx, botBox, pal, [0.4, nShowS + 0.6], [0, sMax * 1.15], {
          pad: { left: 52, right: 14, top: 28, bottom: 26 },
          title: 'Singular Values Σ_r (Kept r = ' + r + ')',
          xTicks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].slice(0, nShowS),
          yTickCount: 3,
          xFmt: function (v) { return String(Math.round(v)); },
          yFmt: function (v) { return UI.fmt(v, 1); }
        });
        const bw = Math.max(8, (axS.plotBox.w / nShowS) * 0.58);
        ctx.save();
        for (let j = 0; j < nShowS; j++) {
          const cx = axS.toX(j + 1);
          const yt = axS.toY(res.S[j]);
          const yb = axS.toY(0);
          ctx.fillStyle = j < r ? pal.cardinal : UI.withAlpha(pal.textMuted, 0.34);
          ctx.fillRect(cx - bw * 0.5, yt, bw, Math.max(1.5, yb - yt));
        }
        ctx.restore();
      } else if (state.step === 'atilde') {
        // Step 2: Color-coded r x r matrix heatmap of reduced operator A_tilde
        const card = { x: pad, y: pad, w: w - pad * 2, h: h - pad * 2 };
        drawPanelCard(ctx, card, pal);

        ctx.save();
        ctx.font = UI.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('Reduced Operator Ã = U_r* X\' V_r Σ_r⁻¹  (' + r + '×' + r + ')', card.x + 14, card.y + 12);

        const At = res.Atilde;
        let maxAbs = 0.05;
        for (let i = 0; i < r; i++) {
          for (let j = 0; j < r; j++) {
            const av = Math.abs(At[i][j]);
            if (av > maxAbs) maxAbs = av;
          }
        }

        const matTop = card.y + 42;
        const matPad = 18;
        const availW = card.w - matPad * 2 - 26;
        const availH = card.h - (matTop - card.y) - 54;
        const side = Math.max(80, Math.min(availW, availH));
        const mx = card.x + (card.w - side) * 0.5;
        const my = matTop + (availH - side) * 0.5;
        const cell = side / r;

        const showNums = r <= 6 && cell >= 44;

        for (let i = 0; i < r; i++) {
          for (let j = 0; j < r; j++) {
            const val = At[i][j];
            const vn = UI.clamp(val / maxAbs, -1, 1);
            const cx = mx + j * cell;
            const cy = my + i * cell;
            ctx.fillStyle = UI.rdbu(vn, 0.92);
            ctx.fillRect(cx, cy, cell, cell);
            ctx.strokeStyle = pal.border;
            ctx.lineWidth = 1;
            ctx.strokeRect(cx, cy, cell, cell);

            if (showNums) {
              ctx.font = UI.FONT_MONO;
              ctx.fillStyle = cellContrastInk(vn);
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(UI.fmt(val, 2), cx + cell * 0.5, cy + cell * 0.5);
            }
          }
        }

        // Row & column index ticks
        ctx.font = UI.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        for (let k = 0; k < r; k++) {
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(k + 1), mx - 8, my + (k + 0.5) * cell);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(String(k + 1), mx + (k + 0.5) * cell, my + side + 6);
        }

        // Compact colorbar scale label at bottom-right
        ctx.font = UI.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText('scale ±' + UI.fmt(maxAbs, 2), card.x + card.w - 14, card.y + card.h - 10);
        ctx.restore();
      } else if (state.step === 'eig') {
        // Step 3: Reduced eigenvalues mu_j on the unit circle
        const card = { x: pad, y: pad, w: w - pad * 2, h: h - pad * 2 };
        drawPanelCard(ctx, card, pal);

        ctx.save();
        ctx.font = UI.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('Reduced Spectrum Ã W = W Λ  (μ_1 .. μ_' + r + ')', card.x + 14, card.y + 12);
        ctx.restore();

        const hasTable = card.w >= 470;
        const ucAreaW = hasTable ? card.w * 0.58 : card.w;
        const R = Math.max(36, Math.min(ucAreaW * 0.5 - 58, (card.h - 56) * 0.35, 108));
        const cx = card.x + ucAreaW * 0.5;
        const cy = card.y + 34 + (card.h - 42) * 0.5;

        const uc = UI.drawUnitCircle(ctx, cx, cy, R, pal, {
          axisScale: 1.24,
          rings: [0.5, 0.75],
          maxRightX: card.x + ucAreaW - (hasTable ? 14 : 8)
        });

        ctx.save();
        for (let k = 0; k < r; k++) {
          const mVal = res.mu[k];
          const px = uc.toX(mVal.re);
          const py = uc.toY(mVal.im);
          const isDom = k === dmdData.domIdx || (isConjPair(res.mu, dmdData.domIdx) && k === dmdData.domIdx + 1);
          const col = isDom ? pal.cardinal : Math.abs(mVal.im) > 1e-4 ? pal.teal : pal.amber;

          ctx.strokeStyle = UI.withAlpha(col, 0.45);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(px, py);
          ctx.stroke();

          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(px, py, isDom ? 5.6 : 4.4, 0, Math.PI * 2);
          ctx.fill();
        }

        if (hasTable) {
          const tx = card.x + ucAreaW + 8;
          UI.drawDivider(ctx, tx - 10, card.y + 42, tx - 10, card.y + card.h - 14, pal);
          const groups = groupEigenPairs(res);
          ctx.font = UI.FONT_SANS_BOLD;
          ctx.fillStyle = pal.text;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText('Eigenpairs', tx, card.y + 44);

          ctx.font = UI.FONT_MONO;
          const maxRows = Math.min(groups.length, Math.floor((card.h - 90) / 30));
          for (let gIdx = 0; gIdx < maxRows; gIdx++) {
            const g = groups[gIdx];
            const gy = card.y + 74 + gIdx * 30;
            const col = g.primary === dmdData.domIdx ? pal.cardinal : g.isPair ? pal.teal : pal.amber;
            ctx.fillStyle = col;
            ctx.fillRect(tx, gy + 4, 8, 8);
            ctx.fillStyle = pal.text;
            ctx.fillText(
              '|μ|=' + UI.fmt(g.mag, 3) + ' f=' + UI.fmt(g.freq, 2),
              tx + 14,
              gy
            );
          }
        }
        ctx.restore();
      } else {
        // Step 4: Exact vs Projected spatial mode shape + eigenvector residual ||A phi - mu phi||
        const topH = Math.floor((h - pad * 2 - gap) * 0.62);
        const botH = h - pad * 2 - gap - topH;
        const topBox = { x: pad, y: pad, w: w - pad * 2, h: topH };
        const botBox = { x: pad, y: pad + topH + gap, w: w - pad * 2, h: botH };

        drawPanelCard(ctx, topBox, pal);
        let yLim = 0.45;
        for (let i = 0; i < nx; i++) {
          yLim = Math.max(yLim, Math.abs(dmdData.exactShape[i]), Math.abs(dmdData.projShape[i]));
        }
        yLim *= 1.18;

        const mTitle = 'Dominant Mode Re(φ)';
        const axM = UI.drawGridAxes(ctx, topBox, pal, [-1, 1], [-yLim, yLim], {
          pad: { left: 54, right: 14, top: 28, bottom: 26 },
          title: mTitle,
          xTicks: [-1, -0.5, 0, 0.5, 1],
          yTickCount: 3,
          yFmt: function (v) { return UI.fmt(v, 2); }
        });

        const isExact = state.modeType === 'exact';
        ctx.save();
        // Projected mode
        ctx.strokeStyle = isExact ? UI.withAlpha(pal.blue, 0.72) : pal.blue;
        ctx.lineWidth = isExact ? 2.0 : 2.8;
        ctx.setLineDash(isExact ? [5, 4] : []);
        ctx.beginPath();
        for (let i = 0; i < nx; i++) {
          const sx = axM.toX(xGrid[i]);
          const sy = axM.toY(dmdData.projShape[i]);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Exact mode
        ctx.strokeStyle = isExact ? pal.cardinal : UI.withAlpha(pal.cardinal, 0.72);
        ctx.lineWidth = isExact ? 2.8 : 2.0;
        ctx.setLineDash(isExact ? [] : [5, 4]);
        ctx.beginPath();
        for (let i = 0; i < nx; i++) {
          const sx = axM.toX(xGrid[i]);
          const sy = axM.toY(dmdData.exactShape[i]);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        drawInlineLegend(
          ctx,
          [
            { label: 'Exact', color: pal.cardinal, dash: isExact ? null : [4, 3] },
            { label: 'Proj', color: pal.blue, dash: isExact ? [4, 3] : null }
          ],
          axM.plotBox.x + axM.plotBox.w,
          axM.plotBox.y - 13,
          pal,
          titleEndX(ctx, axM.plotBox.x, mTitle)
        );

        // Bottom panel: Horizontal residual comparison bars ||A phi - mu phi||
        drawPanelCard(ctx, botBox, pal);
        ctx.save();
        ctx.font = UI.FONT_SANS_BOLD;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('Eigenpair Residual ||Aφ - μφ||₂', botBox.x + 14, botBox.y + 10);

        const maxBarVal = Math.max(1e-3, dmdData.resProj * 1.25, dmdData.resExact * 1.25);
        const rows = [
          { label: 'Exact Φ', val: dmdData.resExact, color: pal.cardinal, active: isExact },
          { label: 'Proj U_rW', val: dmdData.resProj, color: pal.blue, active: !isExact }
        ];
        const lblW = 94;
        const valW = 86;
        const barLeft = botBox.x + 14 + lblW;
        const barMaxW = Math.max(40, botBox.w - 28 - lblW - valW);
        const startY = botBox.y + 38;
        const rowH = Math.max(24, (botBox.h - 46) / 2);

        for (let i = 0; i < rows.length; i++) {
          const rw = rows[i];
          const cy = startY + i * rowH + rowH * 0.44;
          ctx.font = rw.active ? UI.FONT_SANS_BOLD : UI.FONT_SANS;
          ctx.fillStyle = rw.active ? pal.text : pal.textMuted;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(rw.label, botBox.x + 14, cy);

          // Track
          ctx.fillStyle = pal.surface2;
          ctx.fillRect(barLeft, cy - 7, barMaxW, 14);

          // Bar
          const bw = Math.max(rw.val > 1e-12 ? 3 : 2, (rw.val / maxBarVal) * barMaxW);
          ctx.fillStyle = rw.active ? rw.color : UI.withAlpha(rw.color, 0.55);
          ctx.fillRect(barLeft, cy - 7, bw, 14);

          // Value text
          ctx.font = UI.FONT_MONO;
          ctx.fillStyle = rw.active ? pal.text : pal.textMuted;
          ctx.textAlign = 'right';
          ctx.fillText(rw.val < 1e-11 ? '0.0e+0' : UI.fmtSci(rw.val), botBox.x + botBox.w - 14, cy);
        }
        ctx.restore();
      }
    }

    bindSlider(dom.sliders, 'rank', function (v) {
      state.rank = Math.round(v);
      recompute();
      render();
    });

    recompute();
    render();
    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 6: eigen-unit-circle (Slide 07: Interactive z-Plane to s-Plane Map)
   * ========================================================================== */

  DMD.registerLab('eigen-unit-circle', function (mountEl, api, opts) {
    opts = opts || {};
    const discreteOnly = opts.viewMode === 'discrete';
    const presets = {
      decay: { re: 0.74, im: 0.52 },
      neutral: { re: 0.7071, im: 0.7071 },
      growth: { re: 0.86, im: 0.62 },
      nyquist: { re: -0.92, im: 0.24 }
    };

    const initPreset = opts.defaultPreset && presets[opts.defaultPreset] ? opts.defaultPreset : 'decay';
    const state = {
      mu: { re: presets[initPreset].re, im: presets[initPreset].im },
      dt: 0.15,
      preset: initPreset,
      dragging: false
    };

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      touchAction: 'none',
      cursor: 'grab',
      readouts: discreteOnly
        ? [
            { id: 'mag', label: '|μ|', value: '--' },
            { id: 'angle', label: 'arg(μ)', value: '--' },
            { id: 'regime', label: 'Regime', value: '--' }
          ]
        : [
            { id: 'mag', label: '|μ|', value: '--' },
            { id: 'sigma', label: 'σ = Re(ω)', value: '--' },
            { id: 'freq', label: 'f (Hz)', value: '--' },
            { id: 'regime', label: 'Regime', value: '--' }
          ],
      sliders: discreteOnly
        ? []
        : [
            {
              id: 'dt',
              label: 'Sampling step Δt',
              min: 0.05,
              max: 0.50,
              step: 0.01,
              value: state.dt,
              format: function (v) { return UI.fmt(v, 2) + ' s'; }
            }
          ]
    });

    const pillSpecs = discreteOnly
      ? [
          { id: 'decay', label: 'Decay' },
          { id: 'neutral', label: 'Neutral' },
          { id: 'growth', label: 'Growth' }
        ]
      : [
          { id: 'decay', label: 'Decay' },
          { id: 'neutral', label: 'Neutral' },
          { id: 'growth', label: 'Growth' },
          { id: 'nyquist', label: 'High Freq (Nyquist)' }
        ];

    const pillGroup = UI.createPillGroup(
      dom.toolbar,
      pillSpecs,
      state.preset,
      function (id) {
        const p = presets[id];
        if (!p) return;
        state.preset = id;
        state.mu = { re: p.re, im: p.im };
        updateMetrics();
        render();
      }
    );

    let zPlaneGeom = null;

    function computeSpectral() {
      const mag = Math.max(0.06, Math.hypot(state.mu.re, state.mu.im));
      const theta = Math.atan2(state.mu.im, state.mu.re);
      const sigma = Math.log(mag) / state.dt;
      const omegaIm = theta / state.dt;
      const freq = Math.abs(omegaIm) / (2 * Math.PI);
      const fNyq = 1 / (2 * state.dt);
      const wNyq = Math.PI / state.dt;

      let regime = 'Decay';
      if (Math.abs(mag - 1) < 0.016) regime = 'Neutral';
      else if (mag > 1) regime = 'Growth';

      return {
        mag: mag,
        theta: theta,
        sigma: sigma,
        omegaIm: omegaIm,
        freq: freq,
        fNyq: fNyq,
        wNyq: wNyq,
        regime: regime
      };
    }

    function updateMetrics() {
      const sp = computeSpectral();
      setReadout(dom.readouts, 'mag', UI.fmt(sp.mag, 3));
      setReadout(dom.readouts, 'angle', UI.fmt((sp.theta * 180) / Math.PI, 0) + '°');
      setReadout(dom.readouts, 'sigma', (sp.sigma >= 0 ? '+' : '') + UI.fmt(sp.sigma, 2));
      setReadout(dom.readouts, 'freq', UI.fmt(sp.freq, 2));
      setReadout(dom.readouts, 'regime', sp.regime);
    }

    function updateFromPointer(e) {
      if (!zPlaneGeom) return;
      const rect = dom.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      let re = zPlaneGeom.uc.fromX(px);
      let im = zPlaneGeom.uc.fromY(py);
      const r = Math.hypot(re, im);
      if (r < 0.08) {
        const sc = 0.08 / (r || 1);
        re *= sc;
        im *= sc;
      } else if (r > 1.38) {
        const sc = 1.38 / r;
        re *= sc;
        im *= sc;
      }
      state.mu = { re: re, im: im };
      state.preset = '';
      pillGroup.setActive('');
      updateMetrics();
      render();
    }

    dom.canvas.addEventListener('pointerdown', function (e) {
      if (!zPlaneGeom) return;
      const rect = dom.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const b = zPlaneGeom.box;
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        state.dragging = true;
        dom.canvas.style.cursor = 'grabbing';
        if (dom.canvas.setPointerCapture) {
          try { dom.canvas.setPointerCapture(e.pointerId); } catch (err) {}
        }
        updateFromPointer(e);
      }
    });

    dom.canvas.addEventListener('pointermove', function (e) {
      if (!state.dragging) return;
      updateFromPointer(e);
    });

    function endDrag(e) {
      if (!state.dragging) return;
      state.dragging = false;
      dom.canvas.style.cursor = 'grab';
      if (dom.canvas.releasePointerCapture) {
        try { dom.canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    dom.canvas.addEventListener('pointerup', endDrag);
    dom.canvas.addEventListener('pointercancel', endDrag);

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 340, { breakpoint: 540, minH: 540 });
      if (!fit) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();
      const sp = computeSpectral();
      const poleColor =
        sp.regime === 'Growth' ? pal.cardinal : sp.regime === 'Neutral' ? pal.amber : pal.teal;

      ctx.clearRect(0, 0, w, h);

      const pad = 6;
      const gap = 10;
      const stacked = w < 540;

      let zBox, sBox, tBox;
      if (discreteOnly) {
        if (stacked) {
          const innerH = h - pad * 2 - gap;
          const h1 = Math.floor(innerH * 0.56);
          zBox = { x: pad, y: pad, w: w - pad * 2, h: h1 };
          sBox = null;
          tBox = { x: pad, y: pad + h1 + gap, w: w - pad * 2, h: innerH - h1 };
        } else {
          const lw = Math.floor((w - pad * 2 - gap) * 0.50);
          zBox = { x: pad, y: pad, w: lw, h: h - pad * 2 };
          sBox = null;
          tBox = { x: pad + lw + gap, y: pad, w: w - pad * 2 - gap - lw, h: h - pad * 2 };
        }
      } else if (stacked) {
        const innerH = h - pad * 2 - gap * 2;
        const h1 = Math.floor(innerH * 0.40);
        const h2 = Math.floor(innerH * 0.30);
        const h3 = innerH - h1 - h2;
        zBox = { x: pad, y: pad, w: w - pad * 2, h: h1 };
        sBox = { x: pad, y: pad + h1 + gap, w: w - pad * 2, h: h2 };
        tBox = { x: pad, y: pad + h1 + h2 + gap * 2, w: w - pad * 2, h: h3 };
      } else {
        const lw = Math.floor((w - pad * 2 - gap) * 0.48);
        const rw = w - pad * 2 - gap - lw;
        const rh1 = Math.floor((h - pad * 2 - gap) * 0.50);
        const rh2 = h - pad * 2 - gap - rh1;
        zBox = { x: pad, y: pad, w: lw, h: h - pad * 2 };
        sBox = { x: pad + lw + gap, y: pad, w: rw, h: rh1 };
        tBox = { x: pad + lw + gap, y: pad + rh1 + gap, w: rw, h: rh2 };
      }

      // 1. Left panel: Discrete z-plane with draggable handle mu_1 and conjugate mu_1*
      drawPanelCard(ctx, zBox, pal);
      ctx.save();
      ctx.font = UI.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Discrete z-Plane (Drag μ₁)', zBox.x + 12, zBox.y + 10);
      ctx.restore();

      const R = Math.max(36, Math.min(zBox.w * 0.5 - 56, (zBox.h - 56) * 0.33, 106));
      const cx = zBox.x + zBox.w * 0.5;
      const cy = zBox.y + 30 + (zBox.h - 40) * 0.5;
      const uc = UI.drawUnitCircle(ctx, cx, cy, R, pal, {
        axisScale: 1.30,
        rings: [0.5],
        maxRightX: zBox.x + zBox.w - 8
      });
      zPlaneGeom = { box: zBox, uc: uc };

      const mx = uc.toX(state.mu.re);
      const my = uc.toY(state.mu.im);
      const cyConj = uc.toY(-state.mu.im);
      const putLeft = mx > zBox.x + zBox.w - 46 || (mx <= cx && mx > zBox.x + 46);

      ctx.save();
      // Dashed circle at current radius |mu|
      ctx.strokeStyle = UI.withAlpha(poleColor, 0.45);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, sp.mag * R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const closeConj = Math.abs(state.mu.im) > 0.04 && Math.abs(my - cyConj) < 24;

      // Conjugate twin if imaginary part is visible
      if (Math.abs(state.mu.im) > 0.04) {
        ctx.strokeStyle = UI.withAlpha(poleColor, 0.38);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(mx, cyConj);
        ctx.stroke();

        ctx.fillStyle = UI.withAlpha(poleColor, 0.58);
        ctx.beginPath();
        ctx.arc(mx, cyConj, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = UI.FONT_MONO;
        ctx.fillStyle = pal.textMuted;
        ctx.textAlign = putLeft ? 'right' : 'left';
        const conjBelow = cyConj >= my;
        ctx.textBaseline = closeConj ? (conjBelow ? 'top' : 'bottom') : 'middle';
        const conjY = closeConj
          ? (conjBelow ? cyConj + 8 : cyConj - 8)
          : UI.clamp(cyConj, zBox.y + 36, zBox.y + zBox.h - 14);
        ctx.fillText('μ₁*', mx + (putLeft ? -10 : 10), conjY);
      }

      // Main spoke & draggable handle mu_1
      ctx.strokeStyle = poleColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(mx, my);
      ctx.stroke();

      ctx.fillStyle = pal.surface;
      ctx.strokeStyle = poleColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(mx, my, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = poleColor;
      ctx.beginPath();
      ctx.arc(mx, my, 4.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = UI.FONT_MONO_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = putLeft ? 'right' : 'left';
      const mainBelow = closeConj ? (my > cyConj) : (my < zBox.y + 48);
      ctx.textBaseline = mainBelow ? 'top' : 'bottom';
      ctx.fillText('μ₁', mx + (putLeft ? -11 : 11), mainBelow ? my + 8 : my - 8);
      ctx.restore();

      // 2. Right Top panel: Continuous s-plane (sigma vs Im(omega) = 2 pi f)
      if (sBox) {
        drawPanelCard(ctx, sBox, pal);
        const sigLim = Math.max(3.5, Math.min(24, Math.ceil(Math.abs(sp.sigma) * 1.35 + 1.5)));
        const wLim = Math.max(sp.wNyq * 1.18, 4);
        const axS = UI.drawGridAxes(ctx, sBox, pal, [-sigLim, sigLim], [-wLim, wLim], {
          pad: { left: 60, right: 14, top: 28, bottom: 26 },
          title: 'Continuous s-Plane (ω = ln(μ)/Δt)',
          xTickCount: 5,
          yTicks: [-sp.wNyq, 0, sp.wNyq],
          xFmt: function (v) { return UI.fmt(v, 0); },
          yFmt: function (v) {
            if (Math.abs(v) < 1e-6) return '0';
            return v > 0 ? '+π/Δt' : '-π/Δt';
          }
        });

        ctx.save();
        // Subtle stable / unstable half-plane shading
        const xZero = axS.toX(0);
        ctx.fillStyle = UI.withAlpha(pal.teal, pal.theme === 'light' ? 0.055 : 0.075);
        ctx.fillRect(axS.plotBox.x, axS.plotBox.y, xZero - axS.plotBox.x, axS.plotBox.h);
        ctx.fillStyle = UI.withAlpha(pal.cardinal, pal.theme === 'light' ? 0.045 : 0.065);
        ctx.fillRect(xZero, axS.plotBox.y, axS.plotBox.x + axS.plotBox.w - xZero, axS.plotBox.h);

        // Stability boundary sigma = 0
        ctx.strokeStyle = pal.text;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(xZero, axS.plotBox.y);
        ctx.lineTo(xZero, axS.plotBox.y + axS.plotBox.h);
        ctx.stroke();

        // Nyquist band lines +/- pi / dt
        const yNyqPos = axS.toY(sp.wNyq);
        const yNyqNeg = axS.toY(-sp.wNyq);
        UI.drawDashed(ctx, axS.plotBox.x, yNyqPos, axS.plotBox.x + axS.plotBox.w, yNyqPos, pal.amber, [5, 4], 1.3);
        UI.drawDashed(ctx, axS.plotBox.x, yNyqNeg, axS.plotBox.x + axS.plotBox.w, yNyqNeg, pal.amber, [5, 4], 1.3);

        // Plot continuous eigenvalues omega_1 and conjugate omega_1*
        const sx = axS.toX(UI.clamp(sp.sigma, -sigLim, sigLim));
        const sy1 = axS.toY(UI.clamp(sp.omegaIm, -wLim, wLim));
        const sy2 = axS.toY(UI.clamp(-sp.omegaIm, -wLim, wLim));

        ctx.fillStyle = poleColor;
        ctx.beginPath();
        ctx.arc(sx, sy1, 5.2, 0, Math.PI * 2);
        ctx.fill();
        if (Math.abs(state.mu.im) > 0.04) {
          ctx.fillStyle = UI.withAlpha(poleColor, 0.58);
          ctx.beginPath();
          ctx.arc(sx, sy2, 4.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. Right Bottom panel: Live temporal response Re(exp(omega t)) + envelope
      drawPanelCard(ctx, tBox, pal);
      const tMax = Math.max(2.0, Math.min(6.0, 18 * state.dt));
      const maxEnv = Math.min(4.0, Math.max(1.25, Math.exp(Math.max(0, sp.sigma) * tMax)));
      const yLimT = Math.max(1.3, maxEnv * 1.12);

      const axT = UI.drawGridAxes(ctx, tBox, pal, [0, tMax], [-yLimT, yLimT], {
        pad: { left: 54, right: 14, top: 28, bottom: 26 },
        title: 'Temporal Response Re(exp(ωt))',
        xTickCount: 4,
        yTickCount: 3,
        xFmt: function (v) { return UI.fmt(v, 1) + 's'; },
        yFmt: function (v) { return UI.fmt(v, 1); }
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(axT.plotBox.x, axT.plotBox.y, axT.plotBox.w, axT.plotBox.h);
      ctx.clip();

      // Exponential envelope +/- exp(sigma t)
      const nPts = 140;
      ctx.strokeStyle = UI.withAlpha(pal.textMuted, 0.55);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      [1, -1].forEach(function (sgn) {
        ctx.beginPath();
        for (let i = 0; i <= nPts; i++) {
          const t = (tMax * i) / nPts;
          const val = sgn * Math.min(yLimT * 2, Math.exp(sp.sigma * t));
          const px = axT.toX(t);
          const py = axT.toY(val);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Continuous oscillatory curve
      ctx.strokeStyle = poleColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= nPts; i++) {
        const t = (tMax * i) / nPts;
        const val = Math.min(yLimT * 2, Math.exp(sp.sigma * t)) * Math.cos(sp.omegaIm * t);
        const px = axT.toX(t);
        const py = axT.toY(val);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Discrete samples Re(mu^k) at t_k = k dt
      const nSteps = Math.floor(tMax / state.dt);
      ctx.fillStyle = pal.text;
      for (let k = 0; k <= nSteps; k++) {
        const t = k * state.dt;
        const val = Math.exp(sp.sigma * t) * Math.cos(sp.omegaIm * t);
        if (Math.abs(val) > yLimT * 1.4) continue;
        ctx.beginPath();
        ctx.arc(axT.toX(t), axT.toY(val), 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    bindSlider(dom.sliders, 'dt', function (v) {
      state.dt = v;
      updateMetrics();
      render();
    });

    updateMetrics();
    render();
    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 7: vandermonde-forecast-lab (Slide 08: b_0 vs Vandermonde b_opt)
   * ========================================================================== */

  DMD.registerLab('vandermonde-forecast-lab', function (mountEl, api, opts) {
    opts = opts || {};
    const isSuper = opts.viewMode === 'superposition';
    const state = {
      method: opts.defaultMethod || 'opt',
      noise1: typeof opts.defaultNoise1 === 'number' ? opts.defaultNoise1 : 0.18,
      horizon: 64,
      active: [true, true, true]
    };

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'trainErr', label: 'Train Err', value: '--' },
        { id: 'foreErr', label: 'Forecast Err', value: '--' },
        { id: 'activeModes', label: 'Active Modes', value: '3 / 3' },
        { id: 'method', label: 'Method', value: state.method === 'opt' ? 'b_opt' : 'b_0' }
      ],
      sliders: isSuper
        ? [
            {
              id: 'horizon',
              label: 'Forecast horizon t',
              min: 10,
              max: 64,
              step: 1,
              value: state.horizon,
              format: function (v) { return String(Math.round(v)); }
            }
          ]
        : [
            {
              id: 'noise1',
              label: 'Frame-1 noise σ_1',
              min: 0.0,
              max: 0.45,
              step: 0.01,
              value: state.noise1,
              format: function (v) { return UI.fmt(v, 2); }
            },
            {
              id: 'horizon',
              label: 'Horizon t',
              min: 10,
              max: 64,
              step: 1,
              value: state.horizon,
              format: function (v) { return String(Math.round(v)); }
            }
          ]
    });

    if (!isSuper) {
      UI.createPillGroup(
        dom.toolbar,
        [
          { id: 'init', label: 'b_0 = Φ^+ x_1' },
          { id: 'opt', label: 'b_opt (Vandermonde)' }
        ],
        state.method,
        function (id) {
          state.method = id;
          recomputeForecast();
          render();
        }
      );
    }

    const modeGroup = document.createElement('div');
    modeGroup.className = 'lab-pill-group';
    dom.toolbar.appendChild(modeGroup);
    ['M1', 'M2', 'M3'].forEach(function (lbl, idx) {
      UI.createToggleButton(modeGroup, lbl, true, function (on) {
        state.active[idx] = on;
        recomputeForecast();
        render();
      });
    });

    // 3-component spatiotemporal system: mTrain = 36, mTotal = 64
    const nx = 12;
    const mTrain = 36;
    const mTotal = 64;
    const dt = 0.14;

    const Xclean = LA.zeros(nx, mTotal);
    for (let i = 0; i < nx; i++) {
      const x = -1 + (2 * i) / (nx - 1);
      const e1 = Math.exp(-0.75 * (x + 0.30) * (x + 0.30));
      const e2 = Math.exp(-0.90 * (x - 0.08) * (x - 0.08));
      const e3 = Math.exp(-1.05 * (x - 0.38) * (x - 0.38));
      for (let k = 0; k < mTotal; k++) {
        const t = k * dt;
        const m1 = 1.15 * e1 * Math.cos(2.1 * x - 2 * Math.PI * 0.28 * t) * Math.exp(-0.008 * t);
        const m2 = 0.85 * e2 * Math.sin(3.3 * x - 2 * Math.PI * 0.72 * t) * Math.exp(-0.020 * t);
        const m3 = 0.68 * e3 * Math.cos(4.7 * x - 2 * Math.PI * 1.35 * t) * Math.exp(-0.055 * t);
        Xclean[i][k] = m1 + m2 + m3;
      }
    }

    // Deterministic sensor noise: tiny ambient noise + strong Frame-1 spike vector
    const rng = UI.seededRng(108);
    const ambientNoise = LA.zeros(nx, mTrain);
    const frame1Noise = new Array(nx);
    for (let i = 0; i < nx; i++) {
      frame1Noise[i] = rng.randn();
      for (let k = 0; k < mTrain; k++) {
        ambientNoise[i][k] = 0.008 * rng.randn();
      }
    }

    // Linear probe combining spatial sensors so all 3 modes are clearly visible in trace
    const probeW = new Array(nx);
    for (let i = 0; i < nx; i++) {
      const u = i / (nx - 1);
      probeW[i] = (0.55 * Math.cos(Math.PI * u) + 0.45 * Math.sin(2 * Math.PI * u) + 0.35) / Math.sqrt(nx * 0.35);
    }

    const trueSig = new Array(mTotal);
    for (let k = 0; k < mTotal; k++) {
      let s = 0;
      for (let i = 0; i < nx; i++) s += probeW[i] * Xclean[i][k];
      trueSig[k] = s;
    }

    let dmdCache = null;
    let predSig = new Array(mTotal);
    let noisyFrame1Val = 0;

    function recomputeDmd() {
      const Xobs = LA.zeros(nx, mTrain);
      for (let i = 0; i < nx; i++) {
        for (let k = 0; k < mTrain; k++) {
          Xobs[i][k] = Xclean[i][k] + ambientNoise[i][k] + (k === 0 ? state.noise1 * frame1Noise[i] : 0);
        }
      }
      noisyFrame1Val = 0;
      for (let i = 0; i < nx; i++) noisyFrame1Val += probeW[i] * Xobs[i][0];

      // Fit Exact DMD on clean/ambient transitions so operator poles remain faithful,
      // then solve b_0 = Phi^+ x_0(noisy) vs b_opt via Vandermonde over all mTrain noisy frames!
      const Xtr0 = LA.subMat(Xobs, 0, nx, 0, mTrain - 1);
      const Xtr1 = LA.subMat(Xobs, 0, nx, 1, mTrain);
      const res = LA.exactDMD(Xtr0, Xtr1, 6, { dt: dt, Xfull: Xobs });

      const groups = groupEigenPairs(res);
      groups.sort(function (a, b) { return a.freq - b.freq; });

      // Keep top 3 physical mode groups (M1, M2, M3)
      const modeGroups = groups.slice(0, 3);
      dmdCache = {
        res: res,
        modeGroups: modeGroups
      };
      recomputeForecast();
    }

    function recomputeForecast() {
      if (!dmdCache) return;
      const res = dmdCache.res;
      const mask = new Array(res.r).fill(false);
      let activeCount = 0;
      for (let g = 0; g < dmdCache.modeGroups.length; g++) {
        if (!state.active[g]) continue;
        activeCount++;
        const idxs = dmdCache.modeGroups[g].indices;
        for (let t = 0; t < idxs.length; t++) mask[idxs[t]] = true;
      }

      const useOpt = state.method === 'opt';
      let trainErrSq = 0;
      let trainRefSq = 0;
      let foreErrSq = 0;
      let foreRefSq = 0;

      for (let k = 0; k < mTotal; k++) {
        const xHat = res.reconstruct(k, null, useOpt, mask);
        let probeVal = 0;
        for (let i = 0; i < nx; i++) {
          probeVal += probeW[i] * xHat[i];
          const diff = xHat[i] - Xclean[i][k];
          if (k < mTrain && k < state.horizon) {
            trainErrSq += diff * diff;
            trainRefSq += Xclean[i][k] * Xclean[i][k];
          } else if (k >= mTrain && k < state.horizon) {
            foreErrSq += diff * diff;
            foreRefSq += Xclean[i][k] * Xclean[i][k];
          }
        }
        predSig[k] = probeVal;
      }

      const trainPct = trainRefSq > 0 ? (100 * Math.sqrt(trainErrSq / trainRefSq)) : 0;
      const hasFore = state.horizon > mTrain && foreRefSq > 0;
      const forePct = hasFore ? (100 * Math.sqrt(foreErrSq / foreRefSq)) : null;

      setReadout(dom.readouts, 'trainErr', UI.fmt(trainPct, 1) + '%');
      setReadout(dom.readouts, 'foreErr', hasFore ? UI.fmt(forePct, 1) + '%' : '--');
      setReadout(dom.readouts, 'activeModes', activeCount + ' / ' + dmdCache.modeGroups.length);
      setReadout(dom.readouts, 'method', useOpt ? 'b_opt' : 'b_0');
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 330, { breakpoint: 460, minH: 380 });
      if (!fit || !dmdCache) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.clearRect(0, 0, w, h);

      const pad = 6;
      const gap = 10;
      const topH = Math.floor((h - pad * 2 - gap) * 0.58);
      const botH = h - pad * 2 - gap - topH;
      const topBox = { x: pad, y: pad, w: w - pad * 2, h: topH };
      const botBox = { x: pad, y: pad + topH + gap, w: w - pad * 2, h: botH };

      // Top panel: True signal vs DMD forecast + shaded error + Train|Forecast split
      drawPanelCard(ctx, topBox, pal);
      const H = state.horizon;
      let yAbs = 1.4;
      for (let k = 0; k < H; k++) {
        yAbs = Math.max(yAbs, Math.abs(trueSig[k]), Math.min(5.0, Math.abs(predSig[k])));
      }
      yAbs = Math.min(4.2, yAbs * 1.18);

      const rollTitle = 'Rollout (Train | Forecast)';
      const axTop = UI.drawGridAxes(ctx, topBox, pal, [0, mTotal - 1], [-yAbs, yAbs], {
        pad: { left: 52, right: 14, top: 28, bottom: 26 },
        title: rollTitle,
        xTicks: [0, 18, 35, 50, 63],
        yTickCount: 3,
        xFmt: function (v) { return String(Math.round(v)); },
        yFmt: function (v) { return UI.fmt(v, 1); }
      });

      const splitX = axTop.toX(mTrain - 1);
      const activeCol = state.method === 'opt' ? pal.teal : pal.cardinal;

      ctx.save();
      ctx.beginPath();
      ctx.rect(axTop.plotBox.x, axTop.plotBox.y, axTop.plotBox.w, axTop.plotBox.h);
      ctx.clip();

      // Forecast zone subtle tint
      ctx.fillStyle = UI.withAlpha(pal.blue, pal.theme === 'light' ? 0.05 : 0.08);
      ctx.fillRect(splitX, axTop.plotBox.y, axTop.plotBox.x + axTop.plotBox.w - splitX, axTop.plotBox.h);
      UI.drawDashed(ctx, splitX, axTop.plotBox.y, splitX, axTop.plotBox.y + axTop.plotBox.h, pal.amber, [5, 4], 1.5);

      // Shaded discrepancy polygon between true and forecast up to horizon H
      ctx.fillStyle = UI.withAlpha(activeCol, pal.theme === 'light' ? 0.16 : 0.22);
      ctx.beginPath();
      for (let k = 0; k < H; k++) {
        const sx = axTop.toX(k);
        const sy = axTop.toY(trueSig[k]);
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      for (let k = H - 1; k >= 0; k--) {
        ctx.lineTo(axTop.toX(k), axTop.toY(UI.clamp(predSig[k], -yAbs * 1.5, yAbs * 1.5)));
      }
      ctx.closePath();
      ctx.fill();

      // True curve (full horizon context)
      ctx.strokeStyle = UI.withAlpha(pal.textMuted, 0.78);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let k = 0; k < mTotal; k++) {
        const sx = axTop.toX(k);
        const sy = axTop.toY(trueSig[k]);
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // DMD forecast up to horizon H
      ctx.strokeStyle = activeCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let k = 0; k < H; k++) {
        const sx = axTop.toX(k);
        const sy = axTop.toY(UI.clamp(predSig[k], -yAbs * 1.5, yAbs * 1.5));
        if (k === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Mark noisy Frame-1 sample at k = 0
      if (state.noise1 > 0.005) {
        ctx.fillStyle = pal.amber;
        ctx.beginPath();
        ctx.arc(axTop.toX(0) + 3, axTop.toY(UI.clamp(noisyFrame1Val, -yAbs, yAbs)), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      drawInlineLegend(
        ctx,
        [
          { label: 'True', color: pal.textMuted },
          { label: state.method === 'opt' ? 'b_opt' : 'b₀', color: activeCol }
        ],
        axTop.plotBox.x + axTop.plotBox.w,
        axTop.plotBox.y - 13,
        pal,
        titleEndX(ctx, axTop.plotBox.x, rollTitle)
      );

      // Bottom panel: Grouped bar chart comparing |b_0| vs |b_opt| across M1, M2, M3
      drawPanelCard(ctx, botBox, pal);
      const groups = dmdCache.modeGroups;
      let maxAmp = 0.5;
      for (let g = 0; g < groups.length; g++) {
        maxAmp = Math.max(maxAmp, groups[g].ampInit, groups[g].ampOpt);
      }
      maxAmp *= 1.18;

      const ampTitle = 'Mode Amplitudes |b|';
      const axBot = UI.drawGridAxes(ctx, botBox, pal, [0.4, 3.6], [0, maxAmp], {
        pad: { left: 52, right: 14, top: 28, bottom: 26 },
        title: ampTitle,
        xTicks: [1, 2, 3],
        yTickCount: 3,
        xFmt: function (v) { return 'M' + Math.round(v); },
        yFmt: function (v) { return UI.fmt(v, 1); },
        zeroLines: false
      });

      const barW = Math.max(12, Math.min(34, axBot.plotBox.w / 10));
      const yZero = axBot.toY(0);

      ctx.save();
      for (let g = 0; g < groups.length; g++) {
        const grp = groups[g];
        const cx = axBot.toX(g + 1);
        const on = state.active[g];
        const alphaOff = on ? 1.0 : 0.25;

        const hInit = Math.max(2, yZero - axBot.toY(grp.ampInit));
        const hOpt = Math.max(2, yZero - axBot.toY(grp.ampOpt));

        // Left bar: |b_0|
        ctx.fillStyle = UI.withAlpha(pal.cardinal, (state.method === 'init' ? 0.94 : 0.45) * alphaOff);
        ctx.fillRect(cx - barW - 2, yZero - hInit, barW, hInit);

        // Right bar: |b_opt|
        ctx.fillStyle = UI.withAlpha(pal.teal, (state.method === 'opt' ? 0.94 : 0.45) * alphaOff);
        ctx.fillRect(cx + 2, yZero - hOpt, barW, hOpt);
      }
      ctx.restore();

      drawInlineLegend(
        ctx,
        [
          { label: '|b₀|', color: pal.cardinal, kind: 'box' },
          { label: '|b_opt|', color: pal.teal, kind: 'box' }
        ],
        axBot.plotBox.x + axBot.plotBox.w,
        axBot.plotBox.y - 13,
        pal,
        titleEndX(ctx, axBot.plotBox.x, ampTitle)
      );
    }

    bindSlider(dom.sliders, 'noise1', function (v) {
      state.noise1 = v;
      recomputeDmd();
      render();
    });
    bindSlider(dom.sliders, 'horizon', function (v) {
      state.horizon = Math.round(v);
      recomputeForecast();
      render();
    });

    recomputeDmd();
    render();
    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });

  /* ==========================================================================
   * LAB 8: vortex-wake-lab (Slide 09: 2D Cylinder Wake Harmonic DMD)
   * ========================================================================== */

  DMD.registerLab('vortex-wake-lab', function (mountEl, api, opts) {
    opts = opts || {};
    const allViews = [
      { id: 'live', label: 'Live Flow' },
      { id: 'mean', label: 'Mean φ_0' },
      { id: 'h1', label: 'Primary (f_St)' },
      { id: 'h2', label: 'Harmonic (2f_St)' },
      { id: 'phase', label: 'Phase arg(φ_1)' }
    ];
    const allowedViews = Array.isArray(opts.viewSubset) && opts.viewSubset.length > 0
      ? opts.viewSubset
          .map(function (id) { return allViews.find(function (v) { return v.id === id; }); })
          .filter(Boolean)
      : allViews;
    const initView = opts.defaultView && allowedViews.some(function (v) { return v.id === opts.defaultView; })
      ? opts.defaultView
      : allowedViews[0].id;

    const state = {
      view: initView,
      st: 0.20,
      incMean: true,
      incH1: true,
      incH2: true
    };

    const dom = UI.createLabDom(mountEl, {
      hasToolbar: true,
      readouts: [
        { id: 'st', label: 'St', value: '0.20' },
        { id: 'f1', label: 'f_1 (Hz)', value: '--' },
        { id: 'mu1', label: '|μ_1|', value: '--' },
        { id: 'reconErr', label: 'Recon Err', value: '--' }
      ],
      sliders: [
        {
          id: 'st',
          label: 'Strouhal St',
          min: 0.14,
          max: 0.28,
          step: 0.01,
          value: state.st,
          format: function (v) { return UI.fmt(v, 2); }
        }
      ]
    });

    UI.createPillGroup(
      dom.toolbar,
      allowedViews,
      state.view,
      function (id) {
        state.view = id;
        render();
      }
    );

    const toggleGroup = document.createElement('div');
    toggleGroup.className = 'lab-pill-group';
    dom.toolbar.appendChild(toggleGroup);
    UI.createToggleButton(toggleGroup, 'Mean', true, function (on) {
      state.incMean = on;
      updateReconErr();
      render();
    });
    UI.createToggleButton(toggleGroup, 'f_St', true, function (on) {
      state.incH1 = on;
      updateReconErr();
      render();
    });
    UI.createToggleButton(toggleGroup, '2f_St', true, function (on) {
      state.incH2 = on;
      updateReconErr();
      render();
    });

    // 2D Cylinder Wake Grid (nx = 28, ny = 14 => n = 392, m = 28)
    const nx = 28;
    const ny = 14;
    const nPts = nx * ny;
    const mSnap = 28;
    const dtSnap = 0.45;
    const xMin = -1.5;
    const xMax = 8.5;
    const yMin = -2.4;
    const yMax = 2.4;
    const cylX = 0.0;
    const cylY = 0.0;
    const cylR = 0.52;

    const xArr = new Array(nx);
    const yArr = new Array(ny);
    for (let ix = 0; ix < nx; ix++) xArr[ix] = xMin + ((xMax - xMin) * ix) / (nx - 1);
    for (let iy = 0; iy < ny; iy++) yArr[iy] = yMin + ((yMax - yMin) * iy) / (ny - 1);

    // Precompute cylinder mask & geometry envelopes
    const insideCyl = new Uint8Array(nPts);
    const meanBase = new Float64Array(nPts);
    const wakeEnv = new Float64Array(nPts);
    const topGauss = new Float64Array(nPts);
    const botGauss = new Float64Array(nPts);
    const h2Shape = new Float64Array(nPts);

    for (let iy = 0; iy < ny; iy++) {
      const y = yArr[iy];
      for (let ix = 0; ix < nx; ix++) {
        const x = xArr[ix];
        const p = iy * nx + ix;
        const r = Math.hypot(x - cylX, y - cylY);
        if (r < cylR * 1.03) {
          insideCyl[p] = 1;
          continue;
        }
        const xPos = Math.max(0, x);
        const wy = 0.56 + 0.095 * xPos;
        const env = smoothstep(0.05, 1.35, x) * Math.exp(-0.055 * Math.max(0, x - 1.35));
        wakeEnv[p] = env;

        // Steady counter-rotating recirculation shear layers trailing behind cylinder
        meanBase[p] =
          -1.60 * (y / 0.46) * Math.exp(-Math.pow(y / 0.56, 2)) *
          Math.exp(-0.30 * Math.max(0, x - 0.15)) * smoothstep(-0.35, 0.42, x);

        // Staggered upper & lower Karman vortex rows
        topGauss[p] = 1.40 * env * Math.exp(-Math.pow((y - 0.34) / (0.50 + 0.035 * xPos), 2));
        botGauss[p] = 1.40 * env * Math.exp(-Math.pow((y + 0.34) / (0.50 + 0.035 * xPos), 2));

        // Antisymmetric 2nd harmonic shear-layer pairing
        h2Shape[p] = 0.72 * env * (y / wy) * Math.exp(-Math.pow(y / (0.85 * wy), 2));
      }
    }

    const dmdCacheBySt = {};
    let curWake = null;
    let simTime = 0;
    const liveBuf = new Float32Array(nPts);

    function buildWakeForSt(stVal) {
      const key = UI.fmt(stVal, 2);
      if (dmdCacheBySt[key]) return dmdCacheBySt[key];

      const fSt = stVal;
      const w1 = 2 * Math.PI * fSt;
      const w2 = 2 * w1;
      const uc = 0.82;
      const k1 = w1 / uc;
      const k2 = w2 / uc;

      const Xfull = LA.zeros(nPts, mSnap);
      for (let tIdx = 0; tIdx < mSnap; tIdx++) {
        const t = tIdx * dtSnap;
        for (let iy = 0; iy < ny; iy++) {
          const y = yArr[iy];
          for (let ix = 0; ix < nx; ix++) {
            const p = iy * nx + ix;
            if (insideCyl[p]) {
              Xfull[p][tIdx] = 0;
              continue;
            }
            const x = xArr[ix];
            const karman =
              topGauss[p] * Math.cos(k1 * x - 0.10 * y * y - w1 * t) -
              botGauss[p] * Math.cos(k1 * x - 0.10 * y * y - w1 * t - Math.PI * 0.88);
            const harm2 = h2Shape[p] * Math.sin(k2 * x - 0.18 * y * y - w2 * t + 0.35);
            Xfull[p][tIdx] = meanBase[p] + karman + harm2;
          }
        }
      }

      const X0 = LA.subMat(Xfull, 0, nPts, 0, mSnap - 1);
      const X1 = LA.subMat(Xfull, 0, nPts, 1, mSnap);
      const res = LA.exactDMD(X0, X1, 5, { dt: dtSnap, Xfull: Xfull });

      // Classify mean (f ~ 0), primary (f ~ fSt), and 2nd harmonic (f ~ 2 fSt)
      const groups = groupEigenPairs(res);
      groups.sort(function (a, b) { return a.freq - b.freq; });

      const meanGrp = groups[0] || null;
      const h1Grp = groups[1] || groups[0];
      const h2Grp = groups[2] || null;

      function extractModalField(grp) {
        const re = new Float32Array(nPts);
        const im = new Float32Array(nPts);
        const phase = new Float32Array(nPts);
        let energy = 0;
        let maxAbs = 1e-4;
        if (!grp) return { re: re, im: im, phase: phase, energy: 0, maxAbs: 1 };

        const idx = grp.primary;
        const mult = grp.isPair ? 2 : 1;
        const bR = res.bOptRe[idx];
        const bI = res.bOptIm[idx];

        for (let p = 0; p < nPts; p++) {
          if (insideCyl[p]) continue;
          const pr = res.PhiRe[p][idx];
          const pi = res.PhiIm[p][idx];
          const cR = mult * (pr * bR - pi * bI);
          const cI = mult * (pr * bI + pi * bR);
          re[p] = cR;
          im[p] = cI;
          const mag = Math.hypot(cR, cI);
          energy += mag * mag;
          if (mag > maxAbs) maxAbs = mag;
        }
        const phaseGate = 0.04 * maxAbs;
        for (let p = 0; p < nPts; p++) {
          if (insideCyl[p]) continue;
          const mag = Math.hypot(re[p], im[p]);
          phase[p] = mag > phaseGate ? Math.atan2(im[p], re[p]) : 0;
        }
        return {
          re: re,
          im: im,
          phase: phase,
          energy: Math.sqrt(energy),
          maxAbs: maxAbs
        };
      }

      const meanField = extractModalField(meanGrp);
      const h1Field = extractModalField(h1Grp);
      const h2Field = extractModalField(h2Grp);
      const xFrob = LA.froNorm(Xfull) || 1;

      const built = {
        st: stVal,
        Xfull: Xfull,
        xFrob: xFrob,
        res: res,
        meanGrp: meanGrp,
        h1Grp: h1Grp,
        h2Grp: h2Grp,
        meanField: meanField,
        h1Field: h1Field,
        h2Field: h2Field
      };
      dmdCacheBySt[key] = built;
      return built;
    }

    function updateReconErr() {
      if (!curWake) return;
      const res = curWake.res;
      const mask = new Array(res.r).fill(false);
      function markGrp(grp, on) {
        if (!grp || !on) return;
        for (let i = 0; i < grp.indices.length; i++) mask[grp.indices[i]] = true;
      }
      markGrp(curWake.meanGrp, state.incMean);
      markGrp(curWake.h1Grp, state.incH1);
      markGrp(curWake.h2Grp, state.incH2);

      let errSq = 0;
      for (let k = 0; k < mSnap; k++) {
        const rec = res.reconstruct(k, null, true, mask);
        for (let p = 0; p < nPts; p++) {
          const d = curWake.Xfull[p][k] - rec[p];
          errSq += d * d;
        }
      }
      const errPct = (100 * Math.sqrt(errSq)) / curWake.xFrob;

      setReadout(dom.readouts, 'st', UI.fmt(state.st, 2));
      setReadout(dom.readouts, 'f1', curWake.h1Grp ? UI.fmt(curWake.h1Grp.freq, 2) : '--');
      setReadout(dom.readouts, 'mu1', curWake.h1Grp ? UI.fmt(curWake.h1Grp.mag, 3) : '--');
      setReadout(dom.readouts, 'reconErr', UI.fmt(errPct, 1) + '%');
    }

    function selectSt(stVal) {
      state.st = stVal;
      curWake = buildWakeForSt(stVal);
      updateReconErr();
    }

    function render() {
      const fit = UI.fitCanvas(dom.canvas, 330, { breakpoint: 460, minH: 380 });
      if (!fit || !curWake) return;
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      const pal = api.getPalette();

      ctx.clearRect(0, 0, w, h);

      const pad = 6;
      const gap = 10;
      const botH = Math.max(108, Math.min(138, Math.floor((h - pad * 2 - gap) * 0.36)));
      const topH = Math.max(120, h - pad * 2 - gap - botH);
      const topBox = { x: pad, y: pad, w: w - pad * 2, h: topH };
      const botBox = { x: pad, y: pad + topH + gap, w: w - pad * 2, h: botH };

      // 1. Top main 2D wake heatmap
      drawPanelCard(ctx, topBox, pal);

      let titleTxt = 'Live Reconstructed Wake ω(x, y, t)';
      let vLim = 2.0;
      let usePhase = false;

      if (state.view === 'live') {
        const w1 = curWake.h1Grp ? curWake.h1Grp.omega.im : 2 * Math.PI * state.st;
        const w2 = curWake.h2Grp ? curWake.h2Grp.omega.im : 4 * Math.PI * state.st;
        const c1 = Math.cos(w1 * simTime);
        const s1 = Math.sin(w1 * simTime);
        const c2 = Math.cos(w2 * simTime);
        const s2 = Math.sin(w2 * simTime);

        const mRe = curWake.meanField.re;
        const h1R = curWake.h1Field.re;
        const h1I = curWake.h1Field.im;
        const h2R = curWake.h2Field.re;
        const h2I = curWake.h2Field.im;

        for (let p = 0; p < nPts; p++) {
          if (insideCyl[p]) {
            liveBuf[p] = 0;
            continue;
          }
          let val = 0;
          if (state.incMean) val += mRe[p];
          if (state.incH1) val += h1R[p] * c1 - h1I[p] * s1;
          if (state.incH2) val += h2R[p] * c2 - h2I[p] * s2;
          liveBuf[p] = val;
        }
        vLim = 2.1;
      } else if (state.view === 'mean') {
        titleTxt = 'Mean Recirculation Mode φ₀ (μ₀ = 1)';
        for (let p = 0; p < nPts; p++) liveBuf[p] = curWake.meanField.re[p];
        vLim = Math.max(0.5, curWake.meanField.maxAbs);
      } else if (state.view === 'h1') {
        titleTxt = 'Primary Karman Mode Re(φ₁) at f_St';
        for (let p = 0; p < nPts; p++) liveBuf[p] = curWake.h1Field.re[p];
        vLim = Math.max(0.5, curWake.h1Field.maxAbs);
      } else if (state.view === 'h2') {
        titleTxt = 'Second Harmonic Re(φ₂) at 2f_St';
        for (let p = 0; p < nPts; p++) liveBuf[p] = curWake.h2Field.re[p];
        vLim = Math.max(0.4, curWake.h2Field.maxAbs);
      } else {
        titleTxt = 'Traveling Spatial Phase arg(φ₁) ∈ [-π, π]';
        for (let p = 0; p < nPts; p++) liveBuf[p] = curWake.h1Field.phase[p];
        vLim = Math.PI;
        usePhase = true;
      }

      const heatBox = {
        x: topBox.x + 12,
        y: topBox.y + 30,
        w: topBox.w - 24,
        h: topBox.h - 42
      };

      ctx.save();
      ctx.font = UI.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(titleTxt, topBox.x + 12, topBox.y + 8);
      ctx.restore();

      if (usePhase) {
        UI.drawHeatmap(
          ctx,
          heatBox,
          liveBuf,
          nx,
          ny,
          -Math.PI,
          Math.PI,
          function (tNorm) {
            return cyclicPhaseRgb((tNorm * 2 - 1) * Math.PI);
          },
          { flipY: true, smooth: true, useImageData: true }
        );
      } else {
        UI.drawHeatmap(
          ctx,
          heatBox,
          liveBuf,
          nx,
          ny,
          -vLim,
          vLim,
          UI.rdbu,
          { flipY: true, smooth: true }
        );
      }

      // Draw inflow arrows + crisp cylinder silhouette + wake frame
      const mapX = function (x) { return heatBox.x + ((x - xMin) / (xMax - xMin)) * heatBox.w; };
      const mapY = function (y) { return heatBox.y + heatBox.h - ((y - yMin) / (yMax - yMin)) * heatBox.h; };
      const cxPx = mapX(cylX);
      const cyPx = mapY(cylY);
      const rxPx = (cylR / (xMax - xMin)) * heatBox.w;
      const ryPx = (cylR / (yMax - yMin)) * heatBox.h;

      ctx.save();
      // Subtle freestream inflow arrows on left edge
      const arrCol = pal.theme === 'light' ? 'rgba(20, 20, 19, 0.55)' : 'rgba(245, 242, 235, 0.62)';
      [-1.4, 0, 1.4].forEach(function (yIn) {
        const yPx = mapY(yIn);
        UI.drawArrow(ctx, heatBox.x + 6, yPx, heatBox.x + 26, yPx, arrCol, 1.4, 6);
      });

      // Cylinder obstacle
      ctx.beginPath();
      ctx.ellipse(cxPx, cyPx, Math.max(6, rxPx), Math.max(6, ryPx), 0, 0, Math.PI * 2);
      ctx.fillStyle = pal.theme === 'light' ? '#2A2926' : '#141413';
      ctx.fill();
      ctx.strokeStyle = pal.theme === 'light' ? '#FFFFFF' : '#ECE8DF';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Frame border
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(heatBox.x, heatBox.y, heatBox.w, heatBox.h);
      ctx.restore();

      // 2. Bottom compact strip: Left = Complex DMD Unit Circle; Right = Modal Energy Bars
      drawPanelCard(ctx, botBox, pal);
      const splitX = botBox.x + Math.min(180, Math.max(130, botBox.w * 0.38));

      // Unit circle in left part of bottom strip (positioned cleanly below "Spectrum μ" title)
      const ucTop = botBox.y + 26;
      const ucAvailH = Math.max(44, botBox.h - 32);
      const ucR = Math.min((splitX - botBox.x) * 0.34, ucAvailH * 0.38, 35);
      const ucCx = botBox.x + (splitX - botBox.x) * 0.5;
      const ucCy = ucTop + ucAvailH * 0.5;
      const uc = UI.drawUnitCircle(ctx, ucCx, ucCy, ucR, pal, {
        axisScale: 1.22,
        rings: [],
        showLabels: false,
        showAxisNames: false
      });

      ctx.save();
      const poleList = [
        { grp: curWake.meanGrp, color: pal.amber, on: state.incMean },
        { grp: curWake.h1Grp, color: pal.cardinal, on: state.incH1 },
        { grp: curWake.h2Grp, color: pal.teal, on: state.incH2 }
      ];
      for (let i = 0; i < poleList.length; i++) {
        const item = poleList[i];
        if (!item.grp) continue;
        const idxs = item.grp.indices;
        for (let t = 0; t < idxs.length; t++) {
          const mVal = curWake.res.mu[idxs[t]];
          const px = uc.toX(mVal.re);
          const py = uc.toY(mVal.im);
          ctx.fillStyle = item.on ? item.color : UI.withAlpha(item.color, 0.25);
          ctx.beginPath();
          ctx.arc(px, py, item.on ? 4.3 : 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.font = UI.FONT_SANS_BOLD;
      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Spectrum μ', botBox.x + 8, botBox.y + 6);
      ctx.restore();

      UI.drawDivider(ctx, splitX, botBox.y + 8, splitX, botBox.y + botBox.h - 8, pal);

      // Modal energy bars in right part of bottom strip
      const rightX = splitX + 12;
      const rightW = botBox.x + botBox.w - rightX - 12;
      ctx.save();
      ctx.font = UI.FONT_SANS_BOLD;
      ctx.fillStyle = pal.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Modal Energy', rightX, botBox.y + 7);

      const bars = [
        { label: 'φ₀', energy: curWake.meanField.energy, color: pal.amber, on: state.incMean },
        { label: 'f₁', energy: curWake.h1Field.energy, color: pal.cardinal, on: state.incH1 },
        { label: '2f₁', energy: curWake.h2Field.energy, color: pal.teal, on: state.incH2 }
      ];
      const maxE = Math.max(0.1, bars[0].energy, bars[1].energy, bars[2].energy);
      const totE = bars[0].energy + bars[1].energy + bars[2].energy || 1;
      const rowStartY = botBox.y + 32;
      const rowStep = (botBox.h - 38) / 3;
      const lblW = 48;
      const pctW = 48;
      const trackX = rightX + lblW;
      const trackW = Math.max(30, rightW - lblW - pctW);

      for (let i = 0; i < bars.length; i++) {
        const b = bars[i];
        const cy = rowStartY + i * rowStep + rowStep * 0.45;
        ctx.font = UI.FONT_MONO;
        ctx.fillStyle = b.on ? pal.text : pal.textMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.label, rightX, cy);

        ctx.fillStyle = pal.surface2;
        ctx.fillRect(trackX, cy - 5, trackW, 10);

        const fillW = Math.max(2, (b.energy / maxE) * trackW);
        ctx.fillStyle = b.on ? b.color : UI.withAlpha(b.color, 0.25);
        ctx.fillRect(trackX, cy - 5, fillW, 10);

        ctx.textAlign = 'right';
        ctx.fillStyle = pal.textMuted;
        ctx.fillText(Math.round((100 * b.energy) / totE) + '%', rightX + rightW, cy);
      }
      ctx.restore();
    }

    bindSlider(dom.sliders, 'st', function (v) {
      selectSt(v);
      render();
    });

    api.registerAnimationLoop(function (dt) {
      if (state.view === 'live') {
        simTime += dt * 2.2;
        render();
      }
    });

    selectSt(state.st);
    render();
    return {
      onThemeChange: function () { render(); },
      onResize: function () { render(); }
    };
  });
})();
