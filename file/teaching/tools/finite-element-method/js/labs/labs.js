(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const K = EduDeck.LabKit;

  /* ========================================================================
     Shared Numerical & Drawing Helpers (All fonts strictly K.FONTS >= 15px)
     ======================================================================== */

  const GAUSS = {
    1: {
      pts: [0],
      wts: [2]
    },
    2: {
      pts: [-1 / Math.sqrt(3), 1 / Math.sqrt(3)],
      wts: [1, 1]
    },
    3: {
      pts: [-Math.sqrt(3 / 5), 0, Math.sqrt(3 / 5)],
      wts: [5 / 9, 8 / 9, 5 / 9]
    },
    4: {
      pts: [-0.8611363115940526, -0.3399810435848563, 0.3399810435848563, 0.8611363115940526],
      wts: [0.3478548451374538, 0.6521451548625461, 0.6521451548625461, 0.3478548451374538]
    }
  };

  function compositeGauss(fn, a, b, panels) {
    const n = Math.max(1, panels || 12);
    const rule = GAUSS[4];
    const h = (b - a) / n;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const x0 = a + i * h;
      const mid = x0 + 0.5 * h;
      const half = 0.5 * h;
      for (let q = 0; q < 4; q++) {
        sum += rule.wts[q] * fn(mid + half * rule.pts[q]);
      }
      /* scaled after loop */
    }
    return sum * (0.5 * h);
  }

  function solveDense(A, b) {
    const n = b.length;
    const M = new Array(n);
    const rhs = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      M[i] = new Float64Array(n);
      for (let j = 0; j < n; j++) {
        M[i][j] = A[i][j];
      }
      rhs[i] = b[i];
    }

    for (let k = 0; k < n; k++) {
      let piv = k;
      let maxV = Math.abs(M[k][k]);
      for (let i = k + 1; i < n; i++) {
        const av = Math.abs(M[i][k]);
        if (av > maxV) {
          maxV = av;
          piv = i;
        }
      }
      if (maxV < 1e-14) continue;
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

    const x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let s = rhs[i];
      for (let j = i + 1; j < n; j++) {
        s -= M[i][j] * x[j];
      }
      x[i] = Math.abs(M[i][i]) > 1e-14 ? s / M[i][i] : 0;
    }
    return x;
  }

  function solveTridiag(sub, diag, sup, rhs) {
    const n = rhs.length;
    if (n === 0) return new Float64Array(0);
    const c = new Float64Array(n);
    const d = new Float64Array(n);
    const x = new Float64Array(n);

    const b0 = Math.abs(diag[0]) > 1e-14 ? diag[0] : 1e-14;
    c[0] = n > 1 ? sup[0] / b0 : 0;
    d[0] = rhs[0] / b0;

    for (let i = 1; i < n; i++) {
      const denom = diag[i] - sub[i] * c[i - 1];
      const safeD = Math.abs(denom) > 1e-14 ? denom : 1e-14;
      c[i] = i < n - 1 ? sup[i] / safeD : 0;
      d[i] = (rhs[i] - sub[i] * d[i - 1]) / safeD;
    }

    x[n - 1] = d[n - 1];
    for (let i = n - 2; i >= 0; i--) {
      x[i] = d[i] - c[i] * x[i + 1];
    }
    return x;
  }

  function legendreP(k, x) {
    if (k === 0) return 1;
    if (k === 1) return x;
    let p0 = 1;
    let p1 = x;
    for (let n = 2; n <= k; n++) {
      const pn = ((2 * n - 1) * x * p1 - (n - 1) * p0) / n;
      p0 = p1;
      p1 = pn;
    }
    return p1;
  }

  function integratedLegendre(k, x) {
    return (legendreP(k, x) - legendreP(k - 2, x)) / (2 * k - 1);
  }

  function pointerCanvasPos(canvas, ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top
    };
  }

  function drawFitted(ctx, text, x, y, maxW) {
    if (typeof K.drawFittedText === 'function') {
      K.drawFittedText(ctx, text, x, y, maxW);
    } else if (maxW && maxW > 0) {
      ctx.fillText(text, x, y, maxW);
    } else {
      ctx.fillText(text, x, y);
    }
  }

  function countLegendRows(ctx, items, maxW) {
    if (!maxW || !items.length) return 1;
    ctx.save();
    ctx.font = K.FONTS.sans;
    let cx = 0;
    let rows = 1;
    for (let i = 0; i < items.length; i++) {
      const drawnW = 23 + ctx.measureText(items[i].label).width;
      if (cx > 0 && cx + drawnW > maxW) {
        cx = 0;
        rows += 1;
      }
      cx += drawnW + 16;
    }
    ctx.restore();
    return rows;
  }

  function drawLegendRow(ctx, items, x, y, pal, maxW) {
    ctx.save();
    ctx.font = K.FONTS.sans;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const limitX = maxW ? x + maxW : Infinity;
    let cx = x;
    let cy = y;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const textW = ctx.measureText(it.label).width;
      const drawnW = 23 + textW;
      if (cx > x && cx + drawnW > limitX) {
        cx = x;
        cy += 20;
      }
      ctx.save();
      ctx.strokeStyle = it.color;
      ctx.lineWidth = it.lw || 2.4;
      if (it.dash) ctx.setLineDash(it.dash);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 18, cy);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = pal.text;
      const availTextW = Number.isFinite(limitX) ? Math.max(24, limitX - (cx + 23)) : 0;
      if (availTextW > 0 && textW > availTextW) {
        drawFitted(ctx, it.label, cx + 23, cy, availTextW);
      } else {
        ctx.fillText(it.label, cx + 23, cy);
      }
      cx += drawnW + 16;
    }
    ctx.restore();
  }

  function drawTag(ctx, text, x, y, pal, color, align) {
    ctx.save();
    ctx.font = K.FONTS.mono;
    const tw = ctx.measureText(text).width;
    const padX = 6;
    const boxH = 22;
    const al = align || 'center';
    let bx = x - tw * 0.5 - padX;
    if (al === 'left') bx = x - padX;
    else if (al === 'right') bx = x - tw - padX;
    const by = y - boxH * 0.5;
    ctx.fillStyle = K.withAlpha(pal.canvasBg || pal.bg, 0.90);
    ctx.fillRect(bx, by, tw + padX * 2, boxH);
    ctx.strokeStyle = K.withAlpha(color || pal.borderStrong, 0.55);
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, tw + padX * 2 - 1, boxH - 1);
    ctx.fillStyle = color || pal.inkStrong;
    ctx.textAlign = al;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  /* ========================================================================
     01 · Hero Canvas: Subtle Animated Unstructured Mesh & Nodal Basis Pulse
     ======================================================================== */

  EduDeck.registerLab('hero-fem', function (mountEl, api) {
    mountEl.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-canvas';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    mountEl.appendChild(canvas);

    let pal = api.getPalette();
    let timeSec = 0;

    /* Build deterministic annular curved unstructured triangular mesh */
    const nRings = 5;
    const nAng = 22;
    const nodes = [];
    const tris = [];

    for (let r = 0; r <= nRings; r++) {
      const frac = r / nRings;
      const baseR = 0.24 + 0.72 * Math.pow(frac, 1.06);
      const count = r === 0 ? nAng : nAng;
      for (let a = 0; a < count; a++) {
        const theta = (a / count) * Math.PI * 2 + (r % 2 === 1 ? Math.PI / count : 0);
        const mod = 1 + 0.14 * Math.cos(2 * theta - 0.5) * frac + 0.06 * Math.sin(3 * theta) * frac;
        const rad = baseR * mod;
        const jitterR = r > 0 && r < nRings ? 0.018 * Math.sin(a * 3.7 + r * 2.1) : 0;
        const x = (rad + jitterR) * Math.cos(theta) * 1.48;
        const y = (rad + jitterR) * Math.sin(theta) * 0.94;
        nodes.push({ x: x, y: y, r: r, a: a, theta: theta });
      }
    }

    for (let r = 0; r < nRings; r++) {
      const row0 = r * nAng;
      const row1 = (r + 1) * nAng;
      for (let a = 0; a < nAng; a++) {
        const an = (a + 1) % nAng;
        const i00 = row0 + a;
        const i01 = row0 + an;
        const i10 = row1 + a;
        const i11 = row1 + an;
        if (r % 2 === 0) {
          tris.push([i00, i10, i01]);
          tris.push([i01, i10, i11]);
        } else {
          tris.push([i00, i10, i11]);
          tris.push([i00, i11, i01]);
        }
      }
    }

    const pulseNodes = [
      2 * nAng + 3,
      3 * nAng + 10,
      2 * nAng + 15,
      4 * nAng + 6
    ];

    function draw() {
      const fit = K.fitCanvas(canvas, 420);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;

      /* Clear with pal.bg so Hero blends seamlessly into Archival Paper / Dark Studio */
      ctx.save();
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.56;
      const cy = h * 0.52;
      const scale = Math.min(w * 0.44, h * 0.56);

      const screenPts = nodes.map(function (nd, idx) {
        const breathe = 0.008 * Math.sin(timeSec * 0.7 + idx * 0.27);
        return {
          x: cx + (nd.x + breathe) * scale,
          y: cy + (nd.y - breathe * 0.6) * scale
        };
      });

      /* Compute traveling smooth basis activation at each node */
      const waveX = Math.cos(timeSec * 0.35) * 0.85;
      const waveY = Math.sin(timeSec * 0.27) * 0.52;
      const nodeVal = nodes.map(function (nd, idx) {
        const d2 = (nd.x - waveX) * (nd.x - waveX) + (nd.y - waveY) * (nd.y - waveY);
        let v = Math.exp(-d2 * 2.4);
        for (let k = 0; k < pulseNodes.length; k++) {
          if (idx === pulseNodes[k]) {
            const p = 0.5 + 0.5 * Math.sin(timeSec * 0.9 + k * 1.6);
            v = Math.max(v, 0.55 * p);
          }
        }
        return v;
      });

      const isLight = pal.theme === 'light';
      const fillMax = isLight ? 0.13 : 0.17;
      const edgeBase = isLight ? 0.11 : 0.14;

      for (let t = 0; t < tris.length; t++) {
        const tri = tris[t];
        const p0 = screenPts[tri[0]];
        const p1 = screenPts[tri[1]];
        const p2 = screenPts[tri[2]];
        const avg = (nodeVal[tri[0]] + nodeVal[tri[1]] + nodeVal[tri[2]]) / 3;

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.closePath();

        if (avg > 0.05) {
          const tint = (t % 3 === 0) ? pal.cardinal : pal.teal;
          ctx.fillStyle = K.withAlpha(tint, avg * fillMax);
          ctx.fill();
        }
        ctx.strokeStyle = K.withAlpha(pal.ink, edgeBase + avg * 0.12);
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      /* Gentle nodal dots */
      for (let i = 0; i < screenPts.length; i++) {
        const sp = screenPts[i];
        const v = nodeVal[i];
        if (v > 0.25) {
          ctx.fillStyle = K.withAlpha(pal.cardinal, 0.25 + v * 0.38);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 2.2 + v * 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = K.withAlpha(pal.ink, isLight ? 0.18 : 0.22);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    draw();
    api.registerAnimationLoop(function (dt) {
      timeSec += dt;
      draw();
    });

    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     02 · Lab: Curved Shapes & Stress (Plate with Circular Hole)
     ======================================================================== */

  EduDeck.registerLab('fem-problem', function (mountEl, api) {
    let pal = api.getPalette();
    let resN = 10;
    let viewMode = 'error';
    const holeR = 0.42;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Plate with circular hole comparing staircase grid and body-fitted FEM mesh'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Display field',
      value: viewMode,
      options: [
        { value: 'error', label: 'Boundary Error' },
        { value: 'stress', label: 'Kirsch Stress σ' }
      ],
      onChange: function (v) { viewMode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Resolution N',
      min: 6,
      max: 24,
      step: 2,
      value: resN,
      format: function (v) { return v + ' × ' + v; },
      onInput: function (v) { resN = v; draw(); }
    });

    function kirschHoop(x, y) {
      const r2 = Math.max(holeR * holeR, x * x + y * y);
      const r4 = r2 * r2;
      const R2 = holeR * holeR;
      const R4 = R2 * R2;
      const cos2t = (x * x - y * y) / r2;
      return 0.5 * (1 + R2 / r2) - 0.5 * (1 + 3 * R4 / r4) * cos2t;
    }

    function buildFittedMesh(nAng, nRad) {
      const pts = [];
      const tris = [];
      for (let ir = 0; ir <= nRad; ir++) {
        const s = ir / nRad;
        const sGraded = Math.pow(s, 1.35);
        for (let ia = 0; ia <= nAng; ia++) {
          const theta = (ia / nAng) * (Math.PI * 0.5);
          const ct = Math.cos(theta);
          const st = Math.sin(theta);
          const rOuter = 1 / Math.max(ct, st);
          const r = holeR + sGraded * (rOuter - holeR);
          pts.push({ x: r * ct, y: r * st });
        }
      }
      const stride = nAng + 1;
      for (let ir = 0; ir < nRad; ir++) {
        for (let ia = 0; ia < nAng; ia++) {
          const a = ir * stride + ia;
          const b = (ir + 1) * stride + ia;
          const c = (ir + 1) * stride + ia + 1;
          const d = ir * stride + ia + 1;
          tris.push([a, b, c]);
          tris.push([a, c, d]);
        }
      }
      return { pts: pts, tris: tris };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 310);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const trueArea = 1 - 0.25 * Math.PI * holeR * holeR;
      const isStacked = w < 480;
      const gap = 22;
      const stackGap = 58;
      const padX = 20;
      const padTop = 36;
      const padBot = 28;

      const boxSide = isStacked
        ? Math.max(72, Math.min(w - padX * 2, (h - padTop - padBot - stackGap) * 0.5))
        : Math.min((w - padX * 2 - gap) * 0.5, h - padTop - padBot);

      const leftBox = isStacked
        ? { x: (w - boxSide) * 0.5, y: padTop, s: boxSide }
        : { x: (w - (2 * boxSide + gap)) * 0.5, y: padTop + (h - padTop - padBot - boxSide) * 0.5, s: boxSide };
      const rightBox = isStacked
        ? { x: (w - boxSide) * 0.5, y: leftBox.y + boxSide + stackGap, s: boxSide }
        : { x: leftBox.x + boxSide + gap, y: leftBox.y, s: boxSide };

      /* --- Left Panel: Cartesian Staircase Grid --- */
      const cell = leftBox.s / resN;
      let activeCells = 0;
      const hGrid = 1 / resN;

      for (let i = 0; i < resN; i++) {
        for (let j = 0; j < resN; j++) {
          const xc = (i + 0.5) * hGrid;
          const yc = (j + 0.5) * hGrid;
          const r = Math.hypot(xc, yc);
          const insidePlate = r >= holeR;
          const px = leftBox.x + i * cell;
          const py = leftBox.y + leftBox.s - (j + 1) * cell;

          /* Check if cell straddles curved boundary */
          const rMin = Math.hypot(i * hGrid, j * hGrid);
          const rMax = Math.hypot((i + 1) * hGrid, (j + 1) * hGrid);
          const isCut = rMin < holeR && rMax > holeR;

          if (insidePlate) {
            activeCells += 1;
            if (viewMode === 'stress') {
              const sVal = kirschHoop(xc, yc);
              const t = K.clamp((sVal + 0.5) / 3.5, 0, 1);
              ctx.fillStyle = K.magnitudeColor(t, pal, 0.78);
            } else {
              ctx.fillStyle = isCut ? K.withAlpha(pal.cardinal, 0.32) : K.withAlpha(pal.blue, 0.14);
            }
            ctx.fillRect(px, py, cell, cell);
          } else if (isCut && viewMode === 'error') {
            ctx.fillStyle = K.withAlpha(pal.cardinal, 0.24);
            ctx.fillRect(px, py, cell, cell);
          }

          ctx.strokeStyle = K.withAlpha(pal.ink, insidePlate ? 0.26 : 0.08);
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, cell, cell);
        }
      }

      /* Draw true circular cutout arc over staircase grid */
      ctx.save();
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(leftBox.x, leftBox.y + leftBox.s, holeR * leftBox.s, -Math.PI * 0.5, 0);
      ctx.stroke();
      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(leftBox.x + 0.5, leftBox.y + 0.5, leftBox.s - 1, leftBox.s - 1);
      ctx.restore();

      const cartArea = activeCells * hGrid * hGrid;
      const cartAreaErr = Math.abs(cartArea - trueArea) / trueArea;

      /* --- Right Panel: Body-Fitted FEM Triangular Mesh --- */
      const nAng = resN;
      const nRad = Math.max(3, Math.round(resN * 0.6));
      const mesh = buildFittedMesh(nAng, nRad);
      let femArea = 0;

      for (let t = 0; t < mesh.tris.length; t++) {
        const tri = mesh.tris[t];
        const a = mesh.pts[tri[0]];
        const b = mesh.pts[tri[1]];
        const c = mesh.pts[tri[2]];
        const area = 0.5 * Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y));
        femArea += area;

        const cx = (a.x + b.x + c.x) / 3;
        const cy = (a.y + b.y + c.y) / 3;
        const ax = rightBox.x + a.x * rightBox.s;
        const ay = rightBox.y + rightBox.s - a.y * rightBox.s;
        const bx = rightBox.x + b.x * rightBox.s;
        const by = rightBox.y + rightBox.s - b.y * rightBox.s;
        const cxp = rightBox.x + c.x * rightBox.s;
        const cyp = rightBox.y + rightBox.s - c.y * rightBox.s;

        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.lineTo(cxp, cyp);
        ctx.closePath();

        if (viewMode === 'stress') {
          const sVal = kirschHoop(cx, cy);
          const u = K.clamp((sVal + 0.5) / 3.5, 0, 1);
          ctx.fillStyle = K.magnitudeColor(u, pal, 0.82);
        } else {
          ctx.fillStyle = K.withAlpha(pal.teal, 0.16);
        }
        ctx.fill();
        ctx.strokeStyle = K.withAlpha(pal.ink, 0.34);
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      /* Highlight true circular arc and stress peak at (0, R) */
      ctx.save();
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(rightBox.x, rightBox.y + rightBox.s, holeR * rightBox.s, -Math.PI * 0.5, 0);
      ctx.stroke();

      const peakX = rightBox.x;
      const peakY = rightBox.y + rightBox.s - holeR * rightBox.s;
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(peakX, peakY, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const femAreaErr = Math.abs(femArea - trueArea) / trueArea;

      /* Panel Titles (>= 15px, collision-guarded) */
      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const maxLblW = isStacked ? Math.max(80, w - 20) : Math.max(80, boxSide + 14);
      drawFitted(ctx, 'Cartesian Stair-Step Grid', leftBox.x + leftBox.s * 0.5, leftBox.y - 8, maxLblW);
      drawFitted(ctx, 'Body-Fitted FEM Triangles', rightBox.x + rightBox.s * 0.5, rightBox.y - 8, maxLblW);

      ctx.font = K.FONTS.mono;
      ctx.fillStyle = pal.cardinal;
      ctx.textBaseline = 'top';
      drawFitted(ctx, 'Area Err: ' + (cartAreaErr * 100).toFixed(2) + '%', leftBox.x + leftBox.s * 0.5, leftBox.y + leftBox.s + 6, maxLblW);
      ctx.fillStyle = pal.teal;
      drawFitted(ctx, 'Area Err: ' + (femAreaErr * 100).toFixed(2) + '%', rightBox.x + rightBox.s * 0.5, rightBox.y + rightBox.s + 6, maxLblW);
      ctx.restore();

      ui.setReadout([
        { key: 'True Area', val: K.fmt(trueArea, 4) },
        { key: 'Grid Err', val: (cartAreaErr * 100).toFixed(2) + '%' },
        { key: 'FEM Err', val: (femAreaErr * 100).toFixed(2) + '%' },
        { key: 'Peak σ/σ₀', val: '3.00' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     04 · Lab: Strong vs. Weak Form (Weighted Residual Integral)
     ======================================================================== */

  EduDeck.registerLab('fem-weak-form', function (mountEl, api) {
    let pal = api.getPalette();
    let modeK = 1;
    let ampC = 0.75;
    let mode2A = 0.25;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 320,
      ariaLabel: 'Weighted residual integral of strong PDE residual against test function v(x)'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Test function',
      value: '1',
      options: [
        { value: '1', label: 'v = sin(πx)' },
        { value: '2', label: 'v = sin(2πx)' },
        { value: '3', label: 'v = sin(3πx)' }
      ],
      onChange: function (v) { modeK = Number(v); draw(); }
    });

    const slC = K.addSlider(ui.toolbar, {
      label: 'Amp c',
      min: 0.5,
      max: 1.5,
      step: 0.05,
      value: ampC,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { ampC = v; draw(); }
    });

    const slA = K.addSlider(ui.toolbar, {
      label: 'Mode-2 α',
      min: -0.35,
      max: 0.35,
      step: 0.05,
      value: mode2A,
      format: function (v) { return (v >= 0 ? '+' : '') + K.fmt(v, 2); },
      onInput: function (v) { mode2A = v; draw(); }
    });

    K.addButton(ui.toolbar, 'Exact u', function () {
      ampC = 1.0;
      mode2A = 0.0;
      slC.setValue(ampC, true);
      slA.setValue(mode2A, true);
      draw();
    }, { primary: true });

    function uExact(x) { return Math.sin(Math.PI * x); }
    function uTrial(x) { return ampC * Math.sin(Math.PI * x) + mode2A * Math.sin(2 * Math.PI * x); }
    function vTest(x) { return Math.sin(modeK * Math.PI * x); }
    function residual(x) {
      const pi2 = Math.PI * Math.PI;
      return pi2 * (ampC - 1) * Math.sin(Math.PI * x) + 4 * pi2 * mode2A * Math.sin(2 * Math.PI * x);
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 320);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const padL = 62;
      const padR = 18;
      const legendItems = [
        { label: 'u exact', color: pal.teal },
        { label: 'u trial', color: pal.cardinal },
        { label: 'v(x)', color: pal.blue, dash: [5, 4] }
      ];
      const legendMaxW = Math.max(80, w - padL - padR);
      const legendRows = countLegendRows(ctx, legendItems, legendMaxW);
      const legendY = 32;
      const topPad = legendRows > 1 ? legendY + (legendRows - 1) * 20 + 16 : 50;
      const botPad = 48;
      const gap = 42;
      const usableH = h - topPad - botPad - gap;
      const topH = Math.max(76, Math.round(usableH * 0.50));
      const botH = Math.max(76, usableH - topH);
      const rectTop = { x: padL, y: topPad, w: w - padL - padR, h: topH };
      const rectBot = { x: padL, y: rectTop.y + rectTop.h + gap, w: w - padL - padR, h: botH };

      /* Title & legend strip strictly above rectTop for zero curve collision */
      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawFitted(
        ctx,
        w < 420 ? 'Trial u & Test v(x)' : 'Trial Solution & Test Function v(x)',
        rectTop.x,
        5,
        legendMaxW
      );
      ctx.restore();
      drawLegendRow(ctx, legendItems, rectTop.x, legendY, pal, legendMaxW);

      /* Top plot: u(x), u_try(x), and test function v(x) */
      const axTop = K.drawAxesFrame(ctx, rectTop, pal, {
        xMin: 0,
        xMax: 1,
        xTicks: [],
        yMin: -1.45,
        yMax: 1.85,
        yTicks: [-1, 0, 1]
      });

      const nSamp = 140;
      /* Zero baseline & clipped curves */
      ctx.save();
      ctx.beginPath();
      ctx.rect(rectTop.x, rectTop.y, rectTop.w, rectTop.h);
      ctx.clip();

      ctx.strokeStyle = pal.border;
      ctx.beginPath();
      ctx.moveTo(rectTop.x, axTop.toY(0));
      ctx.lineTo(rectTop.x + rectTop.w, axTop.toY(0));
      ctx.stroke();

      /* Test function v(x) */
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        const px = axTop.toX(x);
        const py = axTop.toY(vTest(x));
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      /* Exact u(x) */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        const px = axTop.toX(x);
        const py = axTop.toY(uExact(x));
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Trial u_try(x) */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        const px = axTop.toX(x);
        const py = axTop.toY(uTrial(x));
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      /* Bottom plot: Weighted integrand R(x) * v(x) */
      let maxRV = 1.0;
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        const av = Math.abs(residual(x) * vTest(x));
        if (av > maxRV) maxRV = av;
      }
      const yLim = Math.max(4, Math.ceil(maxRV / 4) * 4);

      const axBot = K.drawAxesFrame(ctx, rectBot, pal, {
        xMin: 0,
        xMax: 1,
        yMin: -yLim,
        yMax: yLim,
        yTicks: [-yLim, 0, yLim],
        xLabel: 'Position x',
        title: 'Weighted Residual R(x)·v(x)'
      });

      const yZero = axBot.toY(0);
      ctx.save();
      ctx.beginPath();
      ctx.rect(rectBot.x, rectBot.y, rectBot.w, rectBot.h);
      ctx.clip();

      /* Shade positive vs negative signed area lobes */
      for (let i = 0; i < nSamp; i++) {
        const x0 = i / nSamp;
        const x1 = (i + 1) / nSamp;
        const y0 = residual(x0) * vTest(x0);
        const y1 = residual(x1) * vTest(x1);
        const avg = 0.5 * (y0 + y1);
        ctx.fillStyle = avg >= 0 ? K.withAlpha(pal.teal, 0.28) : K.withAlpha(pal.cardinal, 0.28);
        ctx.beginPath();
        ctx.moveTo(axBot.toX(x0), yZero);
        ctx.lineTo(axBot.toX(x0), axBot.toY(y0));
        ctx.lineTo(axBot.toX(x1), axBot.toY(y1));
        ctx.lineTo(axBot.toX(x1), yZero);
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = pal.borderStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rectBot.x, yZero);
      ctx.lineTo(rectBot.x + rectBot.w, yZero);
      ctx.stroke();

      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        const px = axBot.toX(x);
        const py = axBot.toY(residual(x) * vTest(x));
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      const weightedInt = compositeGauss(function (x) { return residual(x) * vTest(x); }, 0, 1, 20);
      const resL2 = Math.sqrt(compositeGauss(function (x) { const r = residual(x); return r * r; }, 0, 1, 20));
      const isWeakZero = Math.abs(weightedInt) < 1e-3;
      const isStrongZero = resL2 < 1e-3;

      let statusChip;
      if (isStrongZero) {
        statusChip = { status: 'ok', val: 'Strong & Weak = 0' };
      } else if (isWeakZero) {
        statusChip = { status: 'warn', val: 'Zero for v' + modeK + ' only' };
      } else {
        statusChip = { status: 'err', val: 'Residual ≠ 0' };
      }

      ui.setReadout([
        { key: '∫ R·v dx', val: K.fmt(weightedInt, 3) },
        { key: '‖R‖₂', val: K.fmt(resL2, 3) },
        statusChip
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     05 · Lab: Integration by Parts (Kinked Corner & Dirac Spike vs. Finite H¹)
     ======================================================================== */

  EduDeck.registerLab('fem-ibp', function (mountEl, api) {
    let pal = api.getPalette();
    let eps = 0.06;
    let xk = 0.50;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 340,
      ariaLabel: 'Smoothly sharpened corner function comparing diverging u double prime with finite slope energy'
    });

    K.addSlider(ui.toolbar, {
      label: 'Corner Width ε',
      min: 0.01,
      max: 0.16,
      step: 0.01,
      value: eps,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { eps = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Kink xₖ',
      min: 0.25,
      max: 0.75,
      step: 0.05,
      value: xk,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { xk = v; draw(); }
    });

    function evalKink(x) {
      const mL = 1 / xk;
      const mR = -1 / (1 - xk);
      const avgM = 0.5 * (mL + mR);
      const halfJump = 0.5 * (mR - mL);

      function logCosh(z) {
        const az = Math.abs(z);
        return az + Math.log(1 + Math.exp(-2 * az)) - Math.LN2;
      }

      const raw0 = avgM * 0 + halfJump * eps * logCosh((0 - xk) / eps);
      const raw1 = avgM * 1 + halfJump * eps * logCosh((1 - xk) / eps);
      const tilt = raw1 - raw0;

      const z = (x - xk) / eps;
      const raw = avgM * x + halfJump * eps * logCosh(z);
      const u = raw - raw0 - tilt * x;
      const th = Math.tanh(z);
      const du = avgM + halfJump * th - tilt;
      const sech = 1 / Math.cosh(Math.min(20, Math.abs(z)));
      const d2u = (halfJump / eps) * sech * sech;
      return { u: u, du: du, d2u: d2u };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 340);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const padL = 62;
      const padR = 16;
      const topPad = 30;
      const botPad = 28;
      const gap = 42;
      const usableH = h - topPad - botPad - 2 * gap;
      const rowH = Math.max(54, Math.floor(usableH / 3));

      const r1 = { x: padL, y: topPad, w: w - padL - padR, h: rowH };
      const r2 = { x: padL, y: r1.y + rowH + gap, w: w - padL - padR, h: rowH };
      const r3 = { x: padL, y: r2.y + rowH + gap, w: w - padL - padR, h: rowH };

      const nSamp = 220;

      /* Row 1: u_eps(x) */
      const ax1 = K.drawAxesFrame(ctx, r1, pal, {
        xMin: 0,
        xMax: 1,
        xTicks: [],
        yMin: -0.05,
        yMax: 1.15,
        yTicks: [0, 1],
        title: w < 420 ? 'Piecewise-Linear u(x)' : 'Piecewise-Linear Shape u(x)'
      });
      ctx.save();
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        const px = ax1.toX(x);
        const py = ax1.toY(evalKink(x).u);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      /* Row 2: u'(x) (finite jump!) */
      const slopeBound = Math.ceil(Math.max(1 / xk, 1 / (1 - xk)) + 0.5);
      const ax2 = K.drawAxesFrame(ctx, r2, pal, {
        xMin: 0,
        xMax: 1,
        xTicks: [],
        yMin: -slopeBound,
        yMax: slopeBound,
        yTicks: [-slopeBound, 0, slopeBound],
        title: w < 420 ? "Slope u'(x): Finite Jump" : "First Slope u'(x): Finite Jump in L²"
      });
      ctx.save();
      ctx.fillStyle = K.withAlpha(pal.teal, 0.18);
      ctx.beginPath();
      ctx.moveTo(ax2.toX(0), ax2.toY(0));
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        ctx.lineTo(ax2.toX(x), ax2.toY(evalKink(x).du));
      }
      ctx.lineTo(ax2.toX(1), ax2.toY(0));
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        const px = ax2.toX(x);
        const py = ax2.toY(evalKink(x).du);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      /* Row 3: -u''(x) (Dirac spike blowing up as 1/eps!) */
      const peakD2 = Math.abs(evalKink(xk).d2u);
      const d2Cap = 120;
      const ax3 = K.drawAxesFrame(ctx, r3, pal, {
        xMin: 0,
        xMax: 1,
        yMin: -5,
        yMax: d2Cap,
        yTicks: [0, 60, 120],
        title: w < 420 ? "Curvature −u''(x) → ∞" : "Curvature −u''(x): Blows Up as ε → 0"
      });
      ctx.save();
      ctx.beginPath();
      ctx.rect(r3.x, r3.y, r3.w, r3.h);
      ctx.clip();

      ctx.fillStyle = K.withAlpha(pal.cardinal, 0.22);
      ctx.beginPath();
      ctx.moveTo(ax3.toX(0), ax3.toY(0));
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        const val = Math.min(d2Cap * 1.1, -evalKink(x).d2u);
        ctx.lineTo(ax3.toX(x), ax3.toY(val));
      }
      ctx.lineTo(ax3.toX(1), ax3.toY(0));
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        const val = Math.min(d2Cap * 1.1, -evalKink(x).d2u);
        const px = ax3.toX(x);
        const py = ax3.toY(val);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      if (peakD2 > d2Cap) {
        const peakX = ax3.toX(xk);
        const placeLeft = xk > 0.55;
        const tagX = placeLeft
          ? Math.max(r3.x + 12, peakX - 16)
          : Math.min(r3.x + r3.w - 12, peakX + 16);
        drawTag(ctx, 'Peak ' + Math.round(peakD2) + ' ↑', tagX, r3.y + 18, pal, pal.cardinal, placeLeft ? 'right' : 'left');
      }

      /* Compute exact weak integral vs strong integral with test v(x) = sin(pi x) */
      const weakVal = compositeGauss(function (x) {
        return evalKink(x).du * Math.PI * Math.cos(Math.PI * x);
      }, 0, 1, 48);
      const strongVal = compositeGauss(function (x) {
        return -evalKink(x).d2u * Math.sin(Math.PI * x);
      }, 0, 1, 48);
      const h1Norm = Math.sqrt(compositeGauss(function (x) {
        const du = evalKink(x).du;
        return du * du;
      }, 0, 1, 40));

      ui.setReadout([
        { key: "max |u''|", val: K.fmt(peakD2, 1) },
        { key: "∫ u'v' dx", val: K.fmt(weakVal, 3) },
        { key: "−∫ u''v dx", val: K.fmt(strongVal, 3) },
        { key: "‖u'‖₂ (H¹)", val: K.fmt(h1Norm, 3) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     06 · Lab: Piecewise Hat Functions (Interactive Draggable Nodes)
     ======================================================================== */

  EduDeck.registerLab('fem-hats', function (mountEl, api) {
    let pal = api.getPalette();
    let nElem = 5;
    let uVals = [];
    let showWeighted = true;
    let activeIdx = 2;
    let dragging = false;
    let topAxCache = null;

    function applyPreset(name) {
      uVals = new Array(nElem + 1);
      for (let i = 0; i <= nElem; i++) {
        const x = i / nElem;
        if (name === 'single') {
          uVals[i] = i === Math.floor(nElem / 2) ? 1.0 : 0.0;
        } else if (name === 'parabola') {
          uVals[i] = 4 * x * (1 - x);
        } else if (name === 'ramp') {
          uVals[i] = -0.3 + 1.4 * x;
        } else {
          uVals[i] = 0.85 * Math.sin(Math.PI * x) + 0.35 * Math.sin(2 * Math.PI * x);
        }
      }
      activeIdx = Math.min(activeIdx, nElem);
    }

    applyPreset('wave');

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Interactive 1D piecewise linear hat basis functions with draggable nodal weights'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Nodal preset',
      value: 'wave',
      options: [
        { value: 'wave', label: 'Wave' },
        { value: 'parabola', label: 'Arc' },
        { value: 'single', label: 'Single Hat' }
      ],
      onChange: function (v) { applyPreset(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Elements N',
      min: 3,
      max: 8,
      step: 1,
      value: nElem,
      format: function (v) { return String(v); },
      onInput: function (v) {
        nElem = v;
        applyPreset('wave');
        draw();
      }
    });

    K.addToggle(ui.toolbar, 'Weighted uᵢφᵢ', showWeighted, function (flag) {
      showWeighted = flag;
      draw();
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 330);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const padL = 56;
      const padR = 18;
      const topPad = 32;
      const botPad = 30;
      const gap = 44;
      const usableH = h - topPad - botPad - gap;
      const topH = Math.max(108, Math.round(usableH * 0.58));
      const botH = Math.max(72, usableH - topH);
      const rTop = { x: padL, y: topPad, w: w - padL - padR, h: topH };
      const rBot = { x: padL, y: rTop.y + topH + gap, w: w - padL - padR, h: botH };

      const colors = [pal.blue, pal.teal, pal.cardinal, pal.amber];

      const axTop = K.drawAxesFrame(ctx, rTop, pal, {
        xMin: 0,
        xMax: 1,
        xTicks: [],
        yMin: -0.6,
        yMax: 1.4,
        yTicks: [-0.5, 0, 0.5, 1.0],
        title: w < 440 ? 'Drag Node: uₕ(x) = ∑ uᵢφᵢ(x)' : 'Drag Any Node: uₕ(x) = ∑ uᵢ φᵢ(x)'
      });
      topAxCache = axTop;

      /* Zero line */
      ctx.save();
      ctx.strokeStyle = pal.border;
      ctx.beginPath();
      ctx.moveTo(rTop.x, axTop.toY(0));
      ctx.lineTo(rTop.x + rTop.w, axTop.toY(0));
      ctx.stroke();

      /* Weighted hats u_i * phi_i(x) */
      if (showWeighted) {
        for (let i = 0; i <= nElem; i++) {
          const col = colors[i % colors.length];
          const xL = Math.max(0, (i - 1) / nElem);
          const xC = i / nElem;
          const xR = Math.min(1, (i + 1) / nElem);
          const y0 = axTop.toY(0);
          const yPeak = axTop.toY(uVals[i]);

          ctx.fillStyle = K.withAlpha(col, i === activeIdx ? 0.25 : 0.12);
          ctx.strokeStyle = K.withAlpha(col, i === activeIdx ? 0.85 : 0.45);
          ctx.lineWidth = i === activeIdx ? 1.8 : 1.2;
          ctx.beginPath();
          ctx.moveTo(axTop.toX(xL), y0);
          if (i === 0) {
            ctx.lineTo(axTop.toX(xC), yPeak);
            ctx.lineTo(axTop.toX(xR), y0);
          } else if (i === nElem) {
            ctx.lineTo(axTop.toX(xC), yPeak);
            ctx.lineTo(axTop.toX(xC), y0);
          } else {
            ctx.lineTo(axTop.toX(xC), yPeak);
            ctx.lineTo(axTop.toX(xR), y0);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      /* Combined piecewise linear u_h(x) */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i <= nElem; i++) {
        const px = axTop.toX(i / nElem);
        const py = axTop.toY(uVals[i]);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Draggable nodal handles */
      for (let i = 0; i <= nElem; i++) {
        const px = axTop.toX(i / nElem);
        const py = axTop.toY(uVals[i]);
        const isAct = i === activeIdx;
        if (isAct) {
          ctx.fillStyle = K.withAlpha(pal.cardinal, 0.22);
          ctx.beginPath();
          ctx.arc(px, py, 12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = isAct ? pal.cardinal : pal.surface;
        ctx.strokeStyle = isAct ? pal.cardinal : pal.inkStrong;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(px, py, isAct ? 6.2 : 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      /* Bottom Panel: Unit Hat Basis phi_i(x) & Partition of Unity */
      const axBot = K.drawAxesFrame(ctx, rBot, pal, {
        xMin: 0,
        xMax: 1,
        yMin: 0,
        yMax: 1.15,
        yTicks: [0, 1],
        title: w < 440 ? 'Unit Hats φᵢ(x) & ∑φᵢ = 1' : 'Unit Basis φᵢ(x) & Partition of Unity ∑φᵢ = 1'
      });

      ctx.save();
      /* Partition of unity dashed line at y = 1 */
      ctx.strokeStyle = K.withAlpha(pal.textMuted, 0.65);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(rBot.x, axBot.toY(1));
      ctx.lineTo(rBot.x + rBot.w, axBot.toY(1));
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i <= nElem; i++) {
        const col = i === activeIdx ? pal.cardinal : colors[i % colors.length];
        const xL = Math.max(0, (i - 1) / nElem);
        const xC = i / nElem;
        const xR = Math.min(1, (i + 1) / nElem);
        ctx.beginPath();
        ctx.moveTo(axBot.toX(xL), axBot.toY(0));
        ctx.lineTo(axBot.toX(xC), axBot.toY(1));
        ctx.lineTo(axBot.toX(xR), axBot.toY(0));
        if (i === activeIdx) {
          ctx.fillStyle = K.withAlpha(pal.cardinal, 0.20);
          ctx.fill();
        }
        ctx.strokeStyle = K.withAlpha(col, i === activeIdx ? 1.0 : 0.55);
        ctx.lineWidth = i === activeIdx ? 2.6 : 1.5;
        ctx.stroke();
      }
      ctx.restore();

      const suppL = Math.max(0, (activeIdx - 1) / nElem);
      const suppR = Math.min(1, (activeIdx + 1) / nElem);
      ui.setReadout([
        { key: 'Active Node', val: 'i = ' + activeIdx },
        { key: 'Weight uᵢ', val: K.fmt(uVals[activeIdx], 2) },
        { key: 'Support φᵢ', val: '[' + K.fmt(suppL, 2) + ', ' + K.fmt(suppR, 2) + ']' },
        { key: '∑ φᵢ(x)', val: '1.00' }
      ]);
    }

    ui.canvas.style.cursor = 'ns-resize';
    ui.canvas.style.touchAction = 'none';

    function updateFromPointer(ev, pickNearest) {
      if (!topAxCache) return;
      const pos = pointerCanvasPos(ui.canvas, ev);
      if (pickNearest) {
        let best = activeIdx;
        let bestD = Infinity;
        for (let i = 0; i <= nElem; i++) {
          const px = topAxCache.toX(i / nElem);
          const py = topAxCache.toY(uVals[i]);
          const d = Math.hypot(pos.x - px, pos.y - py);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
        if (bestD < 36) {
          activeIdx = best;
        } else {
          /* Pick closest column in x */
          const xNorm = K.clamp((pos.x - topAxCache.rect.x) / topAxCache.rect.w, 0, 1);
          activeIdx = Math.round(xNorm * nElem);
        }
      }
      const yFrac = 1 - (pos.y - topAxCache.rect.y) / topAxCache.rect.h;
      const newVal = K.clamp(-0.6 + yFrac * 2.0, -0.55, 1.35);
      uVals[activeIdx] = Math.round(newVal * 20) / 20;
      draw();
    }

    ui.canvas.addEventListener('pointerdown', function (ev) {
      if (!topAxCache) return;
      const pos = pointerCanvasPos(ui.canvas, ev);
      if (pos.y <= topAxCache.rect.y + topAxCache.rect.h + 18) {
        ev.preventDefault();
        dragging = true;
        try { ui.canvas.setPointerCapture(ev.pointerId); } catch (_) { /* ignore */ }
        updateFromPointer(ev, true);
      }
    });

    ui.canvas.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      ev.preventDefault();
      updateFromPointer(ev, false);
    });

    ui.canvas.addEventListener('pointerup', function () { dragging = false; });
    ui.canvas.addEventListener('pointercancel', function () { dragging = false; });

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     07 · Lab: Galerkin Projection (1D FEM Solver & Orthogonality)
     ======================================================================== */

  EduDeck.registerLab('fem-galerkin', function (mountEl, api) {
    let pal = api.getPalette();
    let nElem = 4;
    let loadType = 'osc';
    let testJ = 2;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 320,
      ariaLabel: '1D Galerkin finite element solver demonstrating energy orthogonality'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Source load',
      value: loadType,
      options: [
        { value: 'osc', label: 'Oscillatory' },
        { value: 'quad', label: 'Quadratic' },
        { value: 'cubic', label: 'Cubic' }
      ],
      onChange: function (v) { loadType = v; draw(); }
    });

    const slN = K.addSlider(ui.toolbar, {
      label: 'Elements N',
      min: 2,
      max: 10,
      step: 1,
      value: nElem,
      format: function (v) { return String(v); },
      onInput: function (v) {
        nElem = v;
        if (testJ >= nElem) testJ = nElem - 1;
        slJ.input.max = String(Math.max(1, nElem - 1));
        slJ.setValue(testJ, true);
        draw();
      }
    });

    const slJ = K.addSlider(ui.toolbar, {
      label: 'Test Hat j',
      min: 1,
      max: nElem - 1,
      step: 1,
      value: testJ,
      format: function (v) { return 'φ' + v; },
      onInput: function (v) { testJ = v; draw(); }
    });
    void slN;

    function exactProblem(x) {
      if (loadType === 'quad') {
        return { u: 4 * x * (1 - x), du: 4 - 8 * x, f: 8 };
      }
      if (loadType === 'cubic') {
        return {
          u: 6 * x * x * (1 - x),
          du: 12 * x - 18 * x * x,
          f: 36 * x - 12
        };
      }
      const pi = Math.PI;
      return {
        u: Math.sin(pi * x) + 0.45 * Math.sin(2 * pi * x),
        du: pi * Math.cos(pi * x) + 0.9 * pi * Math.cos(2 * pi * x),
        f: pi * pi * Math.sin(pi * x) + 1.8 * pi * pi * Math.sin(2 * pi * x)
      };
    }

    function solve1DFem(ne) {
      const m = ne - 1;
      const h = 1 / ne;
      const sub = new Float64Array(m);
      const diag = new Float64Array(m);
      const sup = new Float64Array(m);
      const rhs = new Float64Array(m);

      for (let i = 0; i < m; i++) {
        diag[i] = 2 / h;
        if (i > 0) sub[i] = -1 / h;
        if (i < m - 1) sup[i] = -1 / h;
        const xL = i * h;
        const xC = (i + 1) * h;
        const xR = (i + 2) * h;
        const leftInt = compositeGauss(function (x) {
          return exactProblem(x).f * ((x - xL) / h);
        }, xL, xC, 4);
        const rightInt = compositeGauss(function (x) {
          return exactProblem(x).f * ((xR - x) / h);
        }, xC, xR, 4);
        rhs[i] = leftInt + rightInt;
      }

      const uInt = solveTridiag(sub, diag, sup, rhs);
      const uNodes = new Float64Array(ne + 1);
      for (let i = 0; i < m; i++) uNodes[i + 1] = uInt[i];
      return uNodes;
    }

    function evalFem(uNodes, x) {
      const ne = uNodes.length - 1;
      const h = 1 / ne;
      const e = Math.min(ne - 1, Math.max(0, Math.floor(x / h)));
      const t = (x - e * h) / h;
      return {
        u: (1 - t) * uNodes[e] + t * uNodes[e + 1],
        du: (uNodes[e + 1] - uNodes[e]) / h
      };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 320);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const uNodes = solve1DFem(nElem);
      const stepH = 1 / nElem;

      /* Compute energy norms & orthogonality a(u - u_h, phi_j) */
      const normU2 = compositeGauss(function (x) {
        const du = exactProblem(x).du;
        return du * du;
      }, 0, 1, nElem * 4);
      const normUh2 = compositeGauss(function (x) {
        const duh = evalFem(uNodes, x).du;
        return duh * duh;
      }, 0, 1, nElem * 4);
      const normE2 = compositeGauss(function (x) {
        const de = exactProblem(x).du - evalFem(uNodes, x).du;
        return de * de;
      }, 0, 1, nElem * 4);

      const xL = (testJ - 1) * stepH;
      const xC = testJ * stepH;
      const xR = (testJ + 1) * stepH;
      const orthoVal =
        compositeGauss(function (x) {
          return (exactProblem(x).du - evalFem(uNodes, x).du) * (1 / stepH);
        }, xL, xC, 4) +
        compositeGauss(function (x) {
          return (exactProblem(x).du - evalFem(uNodes, x).du) * (-1 / stepH);
        }, xC, xR, 4);

      const narrow = w < 520;
      const plotW = narrow ? w - 76 : Math.round((w - 86) * 0.65);
      const galLegendItems = [
        { label: 'u(x)', color: pal.teal },
        { label: 'uₕ(x)', color: pal.cardinal },
        { label: 'φ' + testJ, color: pal.amber }
      ];
      const galLegendRows = countLegendRows(ctx, galLegendItems, Math.max(80, plotW));
      const galLegendY = 32;
      const plotTop = galLegendRows > 1 ? galLegendY + (galLegendRows - 1) * 20 + 16 : 52;
      const plotRect = { x: 58, y: plotTop, w: plotW, h: Math.max(80, h - plotTop - 48) };
      const geomRect = { x: plotRect.x + plotRect.w + 20, y: plotTop, w: w - (plotRect.x + plotRect.w + 32), h: plotRect.h };

      /* Title & legend strip above plotRect for zero curve overlap */
      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawFitted(
        ctx,
        w < 420 ? 'Exact u(x) vs. FEM uₕ(x)' : 'Exact u(x) vs. Galerkin FEM uₕ(x)',
        plotRect.x,
        5,
        Math.max(80, plotRect.w + 4)
      );
      ctx.restore();
      drawLegendRow(ctx, galLegendItems, plotRect.x, galLegendY, pal, Math.max(80, plotRect.w));

      /* Plot exact u vs FEM u_h */
      const ax = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: -0.3,
        yMax: 1.5,
        yTicks: [0, 0.5, 1.0, 1.5],
        xLabel: 'Domain x'
      });

      const nSamp = 160;
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();
      /* Highlight support of test hat phi_j */
      ctx.fillStyle = K.withAlpha(pal.amber, 0.14);
      ctx.beginPath();
      ctx.moveTo(ax.toX(xL), ax.toY(0));
      ctx.lineTo(ax.toX(xC), ax.toY(0.45));
      ctx.lineTo(ax.toX(xR), ax.toY(0));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = K.withAlpha(pal.amber, 0.72);
      ctx.lineWidth = 1.5;
      ctx.stroke();

      /* Exact curve */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        const px = ax.toX(x);
        const py = ax.toY(exactProblem(x).u);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* FEM piecewise linear curve */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= nElem; i++) {
        const px = ax.toX(i * stepH);
        const py = ax.toY(uNodes[i]);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      for (let i = 0; i <= nElem; i++) {
        ctx.fillStyle = pal.surface;
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ax.toX(i * stepH), ax.toY(uNodes[i]), 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      /* Right side: Geometric Orthogonality Triangle in Energy Space */
      if (!narrow && geomRect.w > 120) {
        ctx.save();
        ctx.fillStyle = pal.surface;
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.fillRect(geomRect.x, geomRect.y, geomRect.w, geomRect.h);
        ctx.strokeRect(geomRect.x + 0.5, geomRect.y + 0.5, geomRect.w - 1, geomRect.h - 1);

        ctx.font = K.FONTS.title;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        drawFitted(ctx, 'Energy Orthogonality', geomRect.x + geomRect.w * 0.5, geomRect.y - 10, geomRect.w + 8);

        const normU = Math.sqrt(Math.max(1e-12, normU2));
        const cosT = K.clamp(Math.sqrt(normUh2) / normU, 0.35, 0.985);
        const sinT = Math.sqrt(Math.max(0.02, 1 - cosT * cosT));

        ctx.font = K.FONTS.sansBold;
        const orthoLbl = 'e ⊥ Vₕ';
        const orthoW = ctx.measureText(orthoLbl).width;
        const ox = geomRect.x + 18;
        const oy = geomRect.y + geomRect.h - 46;
        const maxHoriz = Math.max(48, geomRect.w - 28 - orthoW - 8);
        const vecLen = Math.min(maxHoriz, geomRect.h - 90);
        const hx = ox + vecLen * cosT;
        const hy = oy;
        const ux = hx;
        const uy = oy - vecLen * Math.max(0.28, sinT);

        /* Subspace line V_h */
        ctx.strokeStyle = pal.borderStrong;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(geomRect.x + 12, oy);
        ctx.lineTo(geomRect.x + geomRect.w - 12, oy);
        ctx.stroke();

        /* Right angle square */
        const sq = 11;
        ctx.strokeStyle = pal.amber;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(hx - sq, oy - sq, sq, sq);

        /* Vectors u_h, e = u - u_h, u */
        K.drawArrow(ctx, ox, oy, hx, hy, pal.cardinal, 2.5, 9);
        K.drawArrow(ctx, hx, hy, ux, uy, pal.amber, 2.2, 9);
        K.drawArrow(ctx, ox, oy, ux, uy, pal.teal, 2.5, 9);

        ctx.font = K.FONTS.sansBold;
        ctx.fillStyle = pal.cardinal;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        drawFitted(ctx, 'uₕ ∈ Vₕ', (ox + hx) * 0.5, oy + 10, Math.max(44, geomRect.w - 20));

        ctx.fillStyle = pal.teal;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText('u', (ox + ux) * 0.5 - 6, (oy + uy) * 0.5);

        ctx.fillStyle = pal.amber;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(orthoLbl, hx + 6, (oy + uy) * 0.5);
        ctx.restore();
      }

      const pythGap = Math.abs(normU2 - (normUh2 + normE2));
      ui.setReadout([
        { key: 'a(e, φ' + testJ + ')', val: K.fmtSci(Math.abs(orthoVal), 1) },
        { key: '‖u−uₕ‖ₑ', val: K.fmt(Math.sqrt(normE2), 3) },
        { key: 'Pythagoras Gap', val: K.fmtSci(pythGap, 1) },
        { key: 'Free DOFs', val: String(nElem - 1) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     08 · Lab: Reference Element Map (Master [-1, 1] -> Physical [x_a, x_b])
     ======================================================================== */

  EduDeck.registerLab('fem-ref-map', function (mountEl, api) {
    let pal = api.getPalette();
    let xa = 1.2;
    let he = 2.0;
    let xi = 0.30;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Mapping from master reference interval to stretched physical element'
    });

    K.addSlider(ui.toolbar, {
      label: 'Left x₁',
      min: 0.2,
      max: 2.4,
      step: 0.1,
      value: xa,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { xa = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Length hₑ',
      min: 0.5,
      max: 3.2,
      step: 0.1,
      value: he,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { he = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Probe ξ',
      min: -1.0,
      max: 1.0,
      step: 0.05,
      value: xi,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { xi = v; draw(); }
    });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 310);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const xb = xa + he;
      const J = he * 0.5;
      const N1 = 0.5 * (1 - xi);
      const N2 = 0.5 * (1 + xi);
      const xPhys = N1 * xa + N2 * xb;

      const stacked = w < 520;
      const leftW = stacked ? w - 76 : Math.round((w - 130) * 0.42);
      const rightW = stacked ? w - 76 : w - 130 - leftW;
      const stackGap = 76;
      const panelH = stacked ? Math.max(66, Math.floor((h - 32 - 46 - stackGap) / 2)) : h - 108;

      const rRef = { x: 56, y: stacked ? 32 : 42, w: leftW, h: panelH };
      const rPhy = stacked
        ? { x: 56, y: rRef.y + panelH + stackGap, w: rightW, h: panelH }
        : { x: rRef.x + leftW + 58, y: 42, w: rightW, h: panelH };

      /* Reference Element Panel [-1, 1] */
      const axR = K.drawAxesFrame(ctx, rRef, pal, {
        xMin: -1.15,
        xMax: 1.15,
        yMin: -0.1,
        yMax: 1.25,
        xTicks: [-1, 0, 1],
        yTicks: [0, 0.5, 1],
        xLabel: 'Reference ξ',
        title: 'Parent Element [−1, 1]'
      });

      ctx.save();
      /* Hat lines N1, N2 */
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(axR.toX(-1), axR.toY(1));
      ctx.lineTo(axR.toX(1), axR.toY(0));
      ctx.stroke();

      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(axR.toX(-1), axR.toY(0));
      ctx.lineTo(axR.toX(1), axR.toY(1));
      ctx.stroke();

      /* Clear curve labels N₁, N₂ in open upper space above y = 1 */
      ctx.font = K.FONTS.sansBold;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pal.blue;
      ctx.fillText('N₁', axR.toX(-0.76), axR.toY(1.13));
      ctx.fillStyle = pal.teal;
      ctx.fillText('N₂', axR.toX(0.76), axR.toY(1.13));

      /* Probe vertical line & dots */
      const rpx = axR.toX(xi);
      ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.65);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(rpx, axR.toY(0));
      ctx.lineTo(rpx, axR.toY(Math.max(N1, N2)));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(rpx, axR.toY(0), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.blue;
      ctx.beginPath();
      ctx.arc(rpx, axR.toY(N1), 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(rpx, axR.toY(N2), 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      /* Physical Element Panel [0, 6] (shared y-axis ticks omitted side-by-side to keep center arrow unobstructed) */
      const axP = K.drawAxesFrame(ctx, rPhy, pal, {
        xMin: 0,
        xMax: 6,
        yMin: -0.1,
        yMax: 1.25,
        xTicks: [0, 1, 2, 3, 4, 5, 6],
        yTicks: stacked ? [0, 0.5, 1] : [],
        xLabel: 'Physical x',
        title: 'Physical Element [x₁, x₂]'
      });

      ctx.save();
      /* Active element band */
      ctx.fillStyle = K.withAlpha(pal.amber, 0.10);
      ctx.fillRect(axP.toX(xa), rPhy.y, axP.toX(xb) - axP.toX(xa), rPhy.h);

      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(axP.toX(xa), axP.toY(1));
      ctx.lineTo(axP.toX(xb), axP.toY(0));
      ctx.stroke();

      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(axP.toX(xa), axP.toY(0));
      ctx.lineTo(axP.toX(xb), axP.toY(1));
      ctx.stroke();

      /* Mapped probe */
      const ppx = axP.toX(xPhys);
      ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.65);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(ppx, axP.toY(0));
      ctx.lineTo(ppx, axP.toY(Math.max(N1, N2)));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.arc(ppx, axP.toY(0), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.blue;
      ctx.beginPath();
      ctx.arc(ppx, axP.toY(N1), 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.teal;
      ctx.beginPath();
      ctx.arc(ppx, axP.toY(N2), 4.6, 0, Math.PI * 2);
      ctx.fill();

      /* Center mapping arrow when side-by-side */
      if (!stacked) {
        const ax1 = rRef.x + rRef.w + 8;
        const ax2 = rPhy.x - 10;
        const ay = rRef.y + rRef.h * 0.5;
        K.drawArrow(ctx, ax1, ay, ax2, ay, pal.cardinal, 2.2, 9);
        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = pal.cardinal;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('x(ξ)', (ax1 + ax2) * 0.5, ay - 6);
      }
      ctx.restore();

      ui.setReadout([
        { key: 'ξ → x(ξ)', val: K.fmt(xi, 2) + ' → ' + K.fmt(xPhys, 2) },
        { key: 'J = hₑ/2', val: K.fmt(J, 2) },
        { key: 'N₁, N₂', val: K.fmt(N1, 2) + ', ' + K.fmt(N2, 2) },
        { key: 'dN₂/dx', val: '+' + K.fmt(1 / he, 2) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     09 · Lab: Gauss Quadrature (1-, 2-, 3-Point Exactness on Polynomials)
     ======================================================================== */

  EduDeck.registerLab('fem-gauss', function (mountEl, api) {
    let pal = api.getPalette();
    let nq = 2;
    let degP = 3;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 310,
      ariaLabel: 'Gauss-Legendre quadrature comparing exact integral against 1, 2, or 3 sample points'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Gauss points',
      value: '2',
      options: [
        { value: '1', label: '1 Point' },
        { value: '2', label: '2 Points' },
        { value: '3', label: '3 Points' }
      ],
      onChange: function (v) { nq = Number(v); draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Poly Degree p',
      min: 1,
      max: 6,
      step: 1,
      value: degP,
      format: function (v) { return 'p = ' + v; },
      onInput: function (v) { degP = v; draw(); }
    });

    function polyFn(xi) {
      return Math.pow(0.75 + 0.45 * xi, degP);
    }

    function exactIntegral() {
      return (Math.pow(1.20, degP + 1) - Math.pow(0.30, degP + 1)) / (0.45 * (degP + 1));
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 310);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const rule = GAUSS[nq];
      const yMax = Math.max(1.5, Math.ceil(Math.pow(1.20, degP) * 1.18 * 2) / 2);
      const supMap = ['¹', '²', '³', '⁴', '⁵', '⁶'];
      const degSup = supMap[degP - 1] || String(degP);
      const gaussLegend = [
        { label: 'Exact g(ξ)', color: pal.teal },
        { label: 'Gauss w·g(ξ)', color: pal.cardinal }
      ];
      const legendMaxW = Math.max(80, w - 80);
      const legendRows = countLegendRows(ctx, gaussLegend, legendMaxW);
      const legendY = 32;
      const plotTop = legendRows > 1 ? legendY + (legendRows - 1) * 20 + 16 : 52;
      const rect = { x: 60, y: plotTop, w: w - 80, h: Math.max(80, h - plotTop - 52) };

      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawFitted(
        ctx,
        'g(ξ) = (0.75 + 0.45ξ)' + degSup + ' · ' + nq + '-Point Gauss Rule',
        rect.x,
        5,
        legendMaxW
      );
      ctx.restore();
      drawLegendRow(ctx, gaussLegend, rect.x, legendY, pal, legendMaxW);

      const ax = K.drawAxesFrame(ctx, rect, pal, {
        xMin: -1.1,
        xMax: 1.1,
        yMin: 0,
        yMax: yMax,
        xTicks: [-1, -0.5, 0, 0.5, 1],
        xLabel: 'Reference Coordinate ξ ∈ [−1, 1]'
      });

      /* Shade exact area under g(xi) on [-1, 1] */
      const nSamp = 140;
      ctx.save();
      ctx.fillStyle = K.withAlpha(pal.teal, 0.14);
      ctx.beginPath();
      ctx.moveTo(ax.toX(-1), ax.toY(0));
      for (let i = 0; i <= nSamp; i++) {
        const xi = -1 + (2 * i) / nSamp;
        ctx.lineTo(ax.toX(xi), ax.toY(polyFn(xi)));
      }
      ctx.lineTo(ax.toX(1), ax.toY(0));
      ctx.closePath();
      ctx.fill();

      /* Gauss weighted bars (adjacent intervals of widths w_q summing to 2) */
      let cursor = -1;
      let quadSum = 0;
      for (let q = 0; q < nq; q++) {
        const xq = rule.pts[q];
        const wq = rule.wts[q];
        const gq = polyFn(xq);
        quadSum += wq * gq;

        const barL = ax.toX(cursor);
        const barR = ax.toX(cursor + wq);
        const barTop = ax.toY(gq);
        const barBot = ax.toY(0);
        ctx.fillStyle = K.withAlpha(pal.cardinal, 0.17);
        ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.65);
        ctx.lineWidth = 1.6;
        ctx.fillRect(barL, barTop, barR - barL, barBot - barTop);
        ctx.strokeRect(barL + 0.5, barTop + 0.5, barR - barL - 1, barBot - barTop - 1);
        cursor += wq;
      }

      /* Exact polynomial curve */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= nSamp; i++) {
        const xi = -1 + (2 * i) / nSamp;
        const px = ax.toX(xi);
        const py = ax.toY(polyFn(xi));
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Gauss sample points & stems */
      for (let q = 0; q < nq; q++) {
        const xq = rule.pts[q];
        const gq = polyFn(xq);
        const px = ax.toX(xq);
        const py = ax.toY(gq);

        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, ax.toY(0));
        ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = pal.cardinal;
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const exactVal = exactIntegral();
      const absErr = Math.abs(quadSum - exactVal);
      const maxExactDeg = 2 * nq - 1;
      const isExact = degP <= maxExactDeg;

      ui.setReadout([
        { key: 'Exact ∫g', val: K.fmt(exactVal, 5) },
        { key: 'Gauss Q', val: K.fmt(quadSum, 5) },
        { key: '|Error|', val: absErr < 1e-13 ? '0.0e+0' : K.fmtSci(absErr, 2) },
        { status: isExact ? 'ok' : 'warn', val: isExact ? 'Exact (p ≤ ' + maxExactDeg + ')' : 'Inexact (p > ' + maxExactDeg + ')' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     10 · Lab: Element Stiffness Matrix (P1 2×2 vs. P2 3×3 Live Heatmap)
     ======================================================================== */

  EduDeck.registerLab('fem-ke', function (mountEl, api) {
    let pal = api.getPalette();
    let order = 'p1';
    let ke = 2.0;
    let he = 1.0;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Element stiffness matrix heatmap for linear P1 and quadratic P2 1D elements'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Element order',
      value: order,
      options: [
        { value: 'p1', label: 'P1 Linear (2×2)' },
        { value: 'p2', label: 'P2 Quadratic (3×3)' }
      ],
      onChange: function (v) { order = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'kₑ',
      min: 0.5,
      max: 4.0,
      step: 0.5,
      value: ke,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { ke = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Length hₑ',
      min: 0.5,
      max: 2.5,
      step: 0.25,
      value: he,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { he = v; draw(); }
    });

    function shapeValsAndDeriv(xi, isP2) {
      if (!isP2) {
        return {
          N: [0.5 * (1 - xi), 0.5 * (1 + xi)],
          dN: [-0.5, 0.5]
        };
      }
      return {
        N: [0.5 * xi * (xi - 1), 1 - xi * xi, 0.5 * xi * (xi + 1)],
        dN: [xi - 0.5, -2 * xi, xi + 0.5]
      };
    }

    function assembleElementMatrix(isP2) {
      const n = isP2 ? 3 : 2;
      const Ke = [];
      for (let i = 0; i < n; i++) Ke.push(new Array(n).fill(0));
      const rule = GAUSS[3];
      const J = he * 0.5;
      for (let q = 0; q < 3; q++) {
        const dN = shapeValsAndDeriv(rule.pts[q], isP2).dN;
        for (let a = 0; a < n; a++) {
          for (let b = 0; b < n; b++) {
            Ke[a][b] += rule.wts[q] * ke * (dN[a] / J) * (dN[b] / J) * J;
          }
        }
      }
      return Ke;
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 330);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const isP2 = order === 'p2';
      const Ke = assembleElementMatrix(isP2);
      const stacked = w < 520;
      const cols = [pal.blue, pal.cardinal, pal.teal];
      const shapeLegend = isP2
        ? [{ label: 'N₁', color: cols[0] }, { label: 'N₂', color: cols[1] }, { label: 'N₃', color: cols[2] }]
        : [{ label: 'N₁', color: cols[0] }, { label: 'N₂', color: cols[1] }];

      const leftTop = stacked ? 50 : 54;
      const leftH = stacked ? Math.max(64, Math.round((h - leftTop - 42) * 0.34)) : h - leftTop - 48;

      const leftRect = stacked
        ? { x: 56, y: leftTop, w: w - 74, h: leftH }
        : { x: 54, y: leftTop, w: Math.round((w - 86) * 0.48), h: leftH };
      const rightRect = stacked
        ? { x: 16, y: leftRect.y + leftRect.h + 32, w: w - 32, h: Math.max(120, h - (leftRect.y + leftRect.h + 36)) }
        : { x: leftRect.x + leftRect.w + 20, y: 20, w: w - (leftRect.x + leftRect.w + 32), h: h - 36 };

      /* Left title + compact shape legend above axes for zero curve overlap */
      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawFitted(
        ctx,
        stacked
          ? (isP2 ? 'Quadratic P2 Shapes (ξ)' : 'Linear P1 Shapes (ξ)')
          : (isP2 ? 'Quadratic P2 Shape Functions' : 'Linear P1 Shape Functions'),
        leftRect.x,
        6,
        Math.max(80, leftRect.w + 6)
      );
      ctx.restore();
      drawLegendRow(ctx, shapeLegend, leftRect.x, 32, pal, Math.max(80, leftRect.w));

      /* Left: Element shape functions */
      const ax = K.drawAxesFrame(ctx, leftRect, pal, {
        xMin: -1,
        xMax: 1,
        yMin: -0.25,
        yMax: 1.15,
        xTicks: [-1, 0, 1],
        yTicks: stacked ? [0, 1] : [0, 0.5, 1],
        xLabel: stacked ? undefined : 'Reference ξ'
      });

      const nShapes = isP2 ? 3 : 2;
      const nSamp = 90;
      ctx.save();
      for (let a = 0; a < nShapes; a++) {
        ctx.strokeStyle = cols[a];
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= nSamp; i++) {
          const xi = -1 + (2 * i) / nSamp;
          const val = shapeValsAndDeriv(xi, isP2).N[a];
          const px = ax.toX(xi);
          const py = ax.toY(val);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();

      /* Right: Matrix Heatmap */
      const labels = isP2 ? ['N₁', 'N₂', 'N₃'] : ['N₁', 'N₂'];
      K.drawMatrixHeatmap(ctx, rightRect, Ke, pal, {
        title: 'Local Matrix Kᵉ',
        rowLabels: labels,
        colLabels: labels,
        digits: (isP2 && rightRect.w < 245) ? 1 : (w < 440 ? 1 : 2),
        mode: 'diverging',
        showNumbers: true
      });

      const rowSum = Ke[0].reduce(function (acc, v) { return acc + v; }, 0);
      ui.setReadout([
        { key: 'Scale kₑ/hₑ', val: K.fmt(ke / he, 2) },
        { key: 'Row Sum', val: K.fmt(rowSum, 2) },
        { key: 'Smallest λ', val: '0.00' },
        { key: 'Rank', val: (isP2 ? 2 : 1) + ' / ' + (isP2 ? 3 : 2) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     11 · Lab: Local-to-Global Assembly (Scatter-Add Stepper)
     ======================================================================== */

  EduDeck.registerLab('fem-assembly', function (mountEl, api) {
    let pal = api.getPalette();
    let nElem = 4;
    let step = 2;
    const stiffBank = [2, 3, 1, 4, 2];

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Step-by-step assembly scattering local 2x2 element matrices into global stiffness K'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Mesh size',
      value: '4',
      options: [
        { value: '4', label: '4 Elem (5×5)' },
        { value: '5', label: '5 Elem (6×6)' }
      ],
      onChange: function (v) {
        nElem = Number(v);
        step = Math.min(step, nElem);
        slStep.input.max = String(nElem);
        slStep.setValue(step, true);
        draw();
      }
    });

    const slStep = K.addSlider(ui.toolbar, {
      label: 'Assembled',
      min: 0,
      max: nElem,
      step: 1,
      value: step,
      format: function (v) { return v + ' / ' + nElem; },
      onInput: function (v) { step = v; draw(); }
    });

    K.addButton(ui.toolbar, 'Next +1', function () {
      step = step >= nElem ? 0 : step + 1;
      slStep.setValue(step, true);
      draw();
    }, { primary: true });

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 330);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const nNodes = nElem + 1;
      const Kglob = [];
      for (let i = 0; i < nNodes; i++) Kglob.push(new Array(nNodes).fill(0));

      for (let e = 0; e < step; e++) {
        const s = stiffBank[e];
        Kglob[e][e] += s;
        Kglob[e][e + 1] -= s;
        Kglob[e + 1][e] -= s;
        Kglob[e + 1][e + 1] += s;
      }

      /* Top strip: 1D Mesh bar showing assembled vs active elements */
      const barY = 44;
      const barX0 = 36;
      const barX1 = w - 36;
      const segW = (barX1 - barX0) / nElem;

      ctx.save();
      for (let e = 0; e < nElem; e++) {
        const x0 = barX0 + e * segW;
        const x1 = x0 + segW;
        const isActive = e === step - 1;
        const isDone = e < step;
        ctx.strokeStyle = isActive ? pal.cardinal : (isDone ? pal.teal : pal.borderStrong);
        ctx.lineWidth = isActive ? 5.5 : (isDone ? 3.5 : 2);
        ctx.beginPath();
        ctx.moveTo(x0, barY);
        ctx.lineTo(x1, barY);
        ctx.stroke();

        ctx.font = K.FONTS.mono;
        ctx.fillStyle = isActive ? pal.cardinal : (isDone ? pal.teal : pal.textMuted);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        const elemLbl = segW < 92 ? ('e' + (e + 1) + '(' + stiffBank[e] + ')') : ('e' + (e + 1) + ' (s=' + stiffBank[e] + ')');
        drawFitted(ctx, elemLbl, (x0 + x1) * 0.5, barY - 10, Math.max(32, segW - 6));
      }

      for (let i = 0; i < nNodes; i++) {
        const nx = barX0 + i * segW;
        const inActive = step > 0 && (i === step - 1 || i === step);
        ctx.fillStyle = inActive ? pal.cardinal : pal.surface;
        ctx.strokeStyle = inActive ? pal.cardinal : pal.inkStrong;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(nx, barY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = K.FONTS.mono;
        ctx.fillStyle = pal.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(String(i + 1), nx, barY + 10);
      }
      ctx.restore();

      /* Bottom area: Local K^e on left + Global K on right */
      const botY = 86;
      const botH = Math.max(150, h - botY - 12);
      const localW = Math.min(176, Math.round(w * 0.33));
      const localRect = { x: 14, y: botY + 14, w: localW, h: botH - 22 };
      const globRect = { x: localRect.x + localW + 42, y: botY, w: w - (localRect.x + localW + 54), h: botH };

      const activeE = step > 0 ? step - 1 : 0;
      const sAct = stiffBank[activeE];
      const KeAct = [[sAct, -sAct], [-sAct, sAct]];
      const locLbl = [String(activeE + 1), String(activeE + 2)];

      const locHM = K.drawMatrixHeatmap(ctx, localRect, KeAct, pal, {
        title: step > 0 ? 'Active Kᵉ (e=' + step + ')' : 'Next Kᵉ (e=1)',
        rowLabels: locLbl,
        colLabels: locLbl,
        digits: 0,
        maxAbs: 8,
        showNumbers: true
      });

      const globLbl = [];
      for (let i = 0; i < nNodes; i++) globLbl.push(String(i + 1));

      const globHM = K.drawMatrixHeatmap(ctx, globRect, Kglob, pal, {
        title: 'Global Assembled K',
        rowLabels: globLbl,
        colLabels: globLbl,
        digits: 0,
        maxAbs: 8,
        zeroBlank: true,
        showNumbers: true
      });

      /* Highlight active 2x2 scatter footprint inside global K + overlap cell */
      if (step > 0 && globHM && locHM) {
        const topLeft = globHM.cellRect(activeE, activeE);
        ctx.save();
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.6;
        ctx.strokeRect(topLeft.x + 1, topLeft.y + 1, globHM.cellW * 2 - 2, globHM.cellH * 2 - 2);

        if (step >= 2) {
          /* Shared overlap diagonal entry (activeE, activeE) */
          ctx.strokeStyle = pal.amber;
          ctx.lineWidth = 2.4;
          ctx.strokeRect(topLeft.x + 3, topLeft.y + 3, globHM.cellW - 6, globHM.cellH - 6);
        }

        const arrX1 = locHM.box.x + locHM.box.w + 6;
        const arrY1 = locHM.box.y + locHM.box.h * 0.5;
        const arrX2 = globHM.box.x - 24;
        const arrY2 = topLeft.y + globHM.cellH;
        if (arrX2 - arrX1 >= 10) {
          K.drawArrow(ctx, arrX1, arrY1, arrX2, arrY2, pal.cardinal, 2.2, 9);
        }
        ctx.restore();
      }

      let nnz = 0;
      for (let r = 0; r < nNodes; r++) {
        for (let c = 0; c < nNodes; c++) {
          if (Math.abs(Kglob[r][c]) > 1e-12) nnz += 1;
        }
      }
      const overlapText = step >= 2
        ? 'K(' + step + ',' + step + ')=' + stiffBank[step - 2] + '+' + stiffBank[step - 1] + '=' + Kglob[step - 1][step - 1]
        : (step === 1 ? 'First block' : 'Empty');

      ui.setReadout([
        { key: 'Active Elem', val: step > 0 ? 'e = ' + step : 'None' },
        { key: 'Map LM(e)', val: step > 0 ? '[' + step + ', ' + (step + 1) + ']' : '[1, 2]' },
        { key: 'Overlap', val: overlapText },
        { key: 'Nonzeros', val: nnz + ' / ' + (nNodes * nNodes) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     12 · Lab: Essential & Natural BCs (Dirichlet Lifting vs. Neumann Flux)
     ======================================================================== */

  EduDeck.registerLab('fem-bcs', function (mountEl, api) {
    let pal = api.getPalette();
    let rightBc = 'neumann';
    let g0 = 0.20;
    let rightVal = 0.60;
    const f0 = 2.0;
    const nElem = 8;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 315,
      ariaLabel: '1D bar comparing essential Dirichlet lifting against natural Neumann flux boundary conditions'
    });

    let slRight = null;

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Right boundary type',
      value: rightBc,
      options: [
        { value: 'neumann', label: 'Natural (Neumann q̄)' },
        { value: 'dirichlet', label: 'Essential (Dirichlet g₁)' }
      ],
      onChange: function (v) {
        rightBc = v;
        if (slRight) {
          const headSpan = slRight.el.querySelector('.lab-control-head span');
          if (headSpan) headSpan.textContent = rightBc === 'neumann' ? 'Right q̄' : 'Right g₁';
        }
        draw();
      }
    });

    K.addSlider(ui.toolbar, {
      label: 'Left g₀',
      min: -0.4,
      max: 1.0,
      step: 0.1,
      value: g0,
      format: function (v) { return K.fmt(v, 1); },
      onInput: function (v) { g0 = v; draw(); }
    });

    slRight = K.addSlider(ui.toolbar, {
      label: 'Right q̄',
      min: -1.2,
      max: 1.4,
      step: 0.1,
      value: rightVal,
      format: function (v) { return (v >= 0 ? '+' : '') + K.fmt(v, 1); },
      onInput: function (v) { rightVal = v; draw(); }
    });

    function solveBar() {
      const n = nElem + 1;
      const h = 1 / nElem;
      const Kraw = [];
      for (let i = 0; i < n; i++) Kraw.push(new Array(n).fill(0));
      const fraw = new Float64Array(n);

      for (let e = 0; e < nElem; e++) {
        const s = 1 / h;
        Kraw[e][e] += s;
        Kraw[e][e + 1] -= s;
        Kraw[e + 1][e] -= s;
        Kraw[e + 1][e + 1] += s;
        fraw[e] += 0.5 * f0 * h;
        fraw[e + 1] += 0.5 * f0 * h;
      }

      /* Copy to apply BCs cleanly */
      const Kmod = Kraw.map(function (row) { return row.slice(); });
      const fmod = new Float64Array(fraw);

      if (rightBc === 'neumann') {
        fmod[n - 1] += rightVal;
      }

      /* Apply left Dirichlet u_0 = g0 by symmetric row-column lifting */
      for (let i = 1; i < n; i++) {
        fmod[i] -= Kmod[i][0] * g0;
        Kmod[i][0] = 0;
        Kmod[0][i] = 0;
      }
      Kmod[0][0] = 1;
      fmod[0] = g0;

      /* Optional right Dirichlet u_N = rightVal */
      if (rightBc === 'dirichlet') {
        const last = n - 1;
        for (let i = 0; i < last; i++) {
          fmod[i] -= Kmod[i][last] * rightVal;
          Kmod[i][last] = 0;
          Kmod[last][i] = 0;
        }
        Kmod[last][last] = 1;
        fmod[last] = rightVal;
      }

      const u = solveDense(Kmod, fmod);

      /* Post-process exact support reaction at node 0: R0 = (Kraw u - fraw)_0 */
      let ku0 = 0;
      let kuN = 0;
      for (let j = 0; j < n; j++) {
        ku0 += Kraw[0][j] * u[j];
        kuN += Kraw[n - 1][j] * u[j];
      }
      const R0 = ku0 - fraw[0];
      const RN = kuN - fraw[n - 1];
      return { u: u, R0: R0, RN: RN, Kmod: Kmod };
    }

    function exactU(x) {
      if (rightBc === 'neumann') {
        return g0 + (rightVal + f0) * x - 0.5 * f0 * x * x;
      }
      return g0 + (rightVal - g0 + 0.5 * f0) * x - 0.5 * f0 * x * x;
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 315);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const sol = solveBar();
      const narrow = w < 520;
      const plotW = narrow ? w - 76 : Math.round((w - 90) * 0.64);
      const bcLegend = [
        { label: 'u exact', color: pal.teal },
        { label: 'uₕ FEM', color: pal.cardinal, dash: [5, 3] }
      ];
      const plotTop = 52;
      const plotRect = { x: 58, y: plotTop, w: plotW, h: Math.max(80, h - plotTop - 48) };
      const sideRect = { x: plotRect.x + plotRect.w + 22, y: 20, w: w - (plotRect.x + plotRect.w + 34), h: h - 34 };

      let yMin = -0.5;
      let yMax = 2.0;
      for (let i = 0; i <= nElem; i++) {
        if (sol.u[i] - 0.3 < yMin) yMin = Math.floor((sol.u[i] - 0.3) * 2) / 2;
        if (sol.u[i] + 0.3 > yMax) yMax = Math.ceil((sol.u[i] + 0.3) * 2) / 2;
      }

      /* Title & legend strip strictly above plotRect */
      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawFitted(
        ctx,
        w < 440
          ? ('uₕ(x): ' + (rightBc === 'neumann' ? 'Natural Flux (x=1)' : 'Pinned Ends'))
          : ('1D Solution uₕ(x) · ' + (rightBc === 'neumann' ? 'Natural Flux at x = 1' : 'Pinned Ends')),
        plotRect.x,
        5,
        Math.max(80, plotRect.w + 6)
      );
      ctx.restore();
      drawLegendRow(ctx, bcLegend, plotRect.x, 32, pal, Math.max(80, plotRect.w));

      const ax = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: yMin,
        yMax: yMax,
        xLabel: 'Bar Position x'
      });

      /* Exact curve */
      const nSamp = 120;
      ctx.save();
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        const px = ax.toX(x);
        const py = ax.toY(exactU(x));
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* FEM nodal solution */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      for (let i = 0; i <= nElem; i++) {
        const px = ax.toX(i / nElem);
        const py = ax.toY(sol.u[i]);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i <= nElem; i++) {
        const px = ax.toX(i / nElem);
        const py = ax.toY(sol.u[i]);
        ctx.fillStyle = (i === 0 || (rightBc === 'dirichlet' && i === nElem)) ? pal.cardinal : pal.surface;
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      /* Left pin triangle icon at (0, g0) */
      const lx = ax.toX(0);
      const ly = ax.toY(g0);
      ctx.fillStyle = pal.cardinal;
      ctx.beginPath();
      ctx.moveTo(lx, ly + 5);
      ctx.lineTo(lx - 7, ly + 17);
      ctx.lineTo(lx + 7, ly + 17);
      ctx.closePath();
      ctx.fill();

      /* Right boundary indicator: flux arrow (Neumann) or pin (Dirichlet) */
      const rx = ax.toX(1);
      const ry = ax.toY(sol.u[nElem]);
      if (rightBc === 'neumann') {
        const dirY = -K.clamp(rightVal * 26, -34, 34);
        if (Math.abs(dirY) > 4) {
          K.drawArrow(ctx, rx, ry, rx, K.clamp(ry + dirY, plotRect.y + 10, plotRect.y + plotRect.h - 10), pal.amber, 2.8, 10);
        }
      } else {
        ctx.fillStyle = pal.cardinal;
        ctx.beginPath();
        ctx.moveTo(rx, ry + 5);
        ctx.lineTo(rx - 7, ry + 17);
        ctx.lineTo(rx + 7, ry + 17);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      /* Right side schematic: Matrix row modification visual with dedicated badge clearance */
      if (!narrow && sideRect.w > 120) {
        const hmRect = { x: sideRect.x, y: sideRect.y, w: sideRect.w, h: Math.max(80, sideRect.h - 32) };
        const hm = K.drawMatrixHeatmap(ctx, hmRect, sol.Kmod, pal, {
          title: 'Modified K̃ Pattern',
          mode: 'diverging',
          zeroBlank: true,
          showNumbers: false,
          highlightRow: 0
        });
        const badgeText = rightBc === 'neumann' ? 'fₙ += q̄' : 'Row N pinned';
        const badgeY = hm ? Math.min(sideRect.y + sideRect.h - 12, hm.box.y + hm.box.h + 17) : (sideRect.y + sideRect.h - 14);
        drawTag(ctx, badgeText, sideRect.x + sideRect.w * 0.5, badgeY, pal, rightBc === 'neumann' ? pal.amber : pal.cardinal, 'center');
      }

      const fluxBalance = sol.R0 + sol.RN + f0;
      ui.setReadout([
        { key: 'u(0) = g₀', val: K.fmt(sol.u[0], 2) },
        { key: 'u(1)', val: K.fmt(sol.u[nElem], 2) },
        { key: 'Reaction R₀', val: K.fmt(sol.R0, 2) },
        { key: 'Balance ∑F', val: K.fmt(fluxBalance, 3) }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     13 · Lab: 2D Linear Triangles (Barycentric Tents & Constant Gradient)
     ======================================================================== */

  EduDeck.registerLab('fem-2d-tri', function (mountEl, api) {
    let pal = api.getPalette();
    let activeBasis = 0;
    let showSubAreas = true;

    const verts = [
      { x: 0.16, y: 0.20 },
      { x: 0.86, y: 0.24 },
      { x: 0.44, y: 0.86 }
    ];
    const probe = { x: 0.48, y: 0.44 };
    let dragTarget = null;
    let map2D = null;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 325,
      ariaLabel: '2D linear P1 triangle showing draggable vertex, barycentric sub-areas, constant gradient, and 3D tent'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Active basis function',
      value: '0',
      options: [
        { value: '0', label: 'Basis N₁' },
        { value: '1', label: 'Basis N₂' },
        { value: '2', label: 'Basis N₃' }
      ],
      onChange: function (v) { activeBasis = Number(v); draw(); }
    });

    K.addToggle(ui.toolbar, 'Sub-Areas Aₐ', showSubAreas, function (flag) {
      showSubAreas = flag;
      draw();
    });

    K.addButton(ui.toolbar, 'Reset', function () {
      verts[0] = { x: 0.16, y: 0.20 };
      verts[1] = { x: 0.86, y: 0.24 };
      verts[2] = { x: 0.44, y: 0.86 };
      probe.x = 0.48;
      probe.y = 0.44;
      draw();
    });

    function triSignedArea(a, b, c) {
      return 0.5 * ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y));
    }

    function computeBary(p) {
      const A = triSignedArea(verts[0], verts[1], verts[2]);
      const safeA = Math.abs(A) > 1e-6 ? A : 1e-6;
      const A0 = triSignedArea(p, verts[1], verts[2]);
      const A1 = triSignedArea(verts[0], p, verts[2]);
      const A2 = triSignedArea(verts[0], verts[1], p);
      return { A: safeA, N: [A0 / safeA, A1 / safeA, A2 / safeA] };
    }

    function computeGrads(A) {
      const twoA = 2 * A;
      return [
        { gx: (verts[1].y - verts[2].y) / twoA, gy: (verts[2].x - verts[1].x) / twoA },
        { gx: (verts[2].y - verts[0].y) / twoA, gy: (verts[0].x - verts[2].x) / twoA },
        { gx: (verts[0].y - verts[1].y) / twoA, gy: (verts[1].x - verts[0].x) / twoA }
      ];
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 325);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const bary = computeBary(probe);
      const grads = computeGrads(bary.A);
      const gAct = grads[activeBasis];

      const narrow = w < 520;
      const leftRect = narrow
        ? { x: 20, y: 34, w: w - 40, h: h - 54 }
        : { x: 20, y: 34, w: Math.round((w - 56) * 0.58), h: h - 54 };
      const rightRect = { x: leftRect.x + leftRect.w + 16, y: 34, w: w - (leftRect.x + leftRect.w + 32), h: h - 54 };

      const side = Math.min(leftRect.w - 16, leftRect.h - 16);
      const ox = leftRect.x + (leftRect.w - side) * 0.5;
      const oy = leftRect.y + (leftRect.h - side) * 0.5;
      const toSX = function (vx) { return ox + vx * side; };
      const toSY = function (vy) { return oy + (1 - vy) * side; };
      map2D = { ox: ox, oy: oy, side: side, toSX: toSX, toSY: toSY };

      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      drawFitted(ctx, 'Drag Any Vertex or Probe P', leftRect.x + leftRect.w * 0.5, leftRect.y - 8, leftRect.w + 8);

      /* Shade triangle by contour bands of active basis N_a */
      const p0 = { x: toSX(verts[0].x), y: toSY(verts[0].y) };
      const p1 = { x: toSX(verts[1].x), y: toSY(verts[1].y) };
      const p2 = { x: toSX(verts[2].x), y: toSY(verts[2].y) };
      const sp = [p0, p1, p2];

      const opp1 = (activeBasis + 1) % 3;
      const opp2 = (activeBasis + 2) % 3;
      const gradFill = ctx.createLinearGradient(
        (sp[opp1].x + sp[opp2].x) * 0.5,
        (sp[opp1].y + sp[opp2].y) * 0.5,
        sp[activeBasis].x,
        sp[activeBasis].y
      );
      gradFill.addColorStop(0, K.withAlpha(pal.blue, 0.06));
      gradFill.addColorStop(1, K.withAlpha(pal.cardinal, 0.34));

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();
      ctx.fillStyle = gradFill;
      ctx.fill();

      /* Iso-contour lines of N_a = 0.25, 0.5, 0.75 */
      ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.38);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      [0.25, 0.50, 0.75].forEach(function (lv) {
        const aX = K.lerp(sp[opp1].x, sp[activeBasis].x, lv);
        const aY = K.lerp(sp[opp1].y, sp[activeBasis].y, lv);
        const bX = K.lerp(sp[opp2].x, sp[activeBasis].x, lv);
        const bY = K.lerp(sp[opp2].y, sp[activeBasis].y, lv);
        ctx.beginPath();
        ctx.moveTo(aX, aY);
        ctx.lineTo(bX, bY);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      /* Optional sub-triangles highlighting opposite area A_a */
      const pp = { x: toSX(probe.x), y: toSY(probe.y) };
      if (showSubAreas) {
        ctx.fillStyle = K.withAlpha(pal.teal, 0.22);
        ctx.beginPath();
        ctx.moveTo(pp.x, pp.y);
        ctx.lineTo(sp[opp1].x, sp[opp1].y);
        ctx.lineTo(sp[opp2].x, sp[opp2].y);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = K.withAlpha(pal.teal, 0.75);
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(pp.x, pp.y);
          ctx.lineTo(sp[i].x, sp[i].y);
          ctx.stroke();
        }
      }

      /* Outer triangle frame */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();
      ctx.stroke();

      /* Constant gradient vector arrow from centroid */
      const cx = (verts[0].x + verts[1].x + verts[2].x) / 3;
      const cy = (verts[0].y + verts[1].y + verts[2].y) / 3;
      const gNorm = Math.hypot(gAct.gx, gAct.gy);
      const arrowLen = K.clamp(gNorm * 24, 24, 68);
      if (gNorm > 1e-6) {
        const scx = toSX(cx);
        const scy = toSY(cy);
        const ex = scx + (gAct.gx / gNorm) * arrowLen;
        const ey = scy - (gAct.gy / gNorm) * arrowLen;
        K.drawArrow(ctx, scx, scy, ex, ey, pal.amber, 2.8, 10);
      }

      /* Draggable vertices */
      for (let i = 0; i < 3; i++) {
        const isAct = i === activeBasis;
        ctx.fillStyle = isAct ? pal.cardinal : pal.surface;
        ctx.strokeStyle = isAct ? pal.cardinal : pal.inkStrong;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(sp[i].x, sp[i].y, isAct ? 7 : 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = isAct ? pal.cardinal : pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const dx = sp[i].x - toSX(cx);
        const dy = sp[i].y - toSY(cy);
        const dn = Math.max(1, Math.hypot(dx, dy));
        const lblX = K.clamp(sp[i].x + (dx / dn) * 18, leftRect.x + 10, leftRect.x + leftRect.w - 10);
        const lblY = K.clamp(sp[i].y + (dy / dn) * 18, leftRect.y + 12, leftRect.y + leftRect.h - 10);
        ctx.fillText(String(i + 1), lblX, lblY);
      }

      /* Probe handle P */
      ctx.fillStyle = pal.teal;
      ctx.strokeStyle = pal.canvasBg;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      /* Right side: Isometric 3D Tent Plot of N_a(x, y) */
      if (!narrow && rightRect.w > 130) {
        ctx.fillStyle = pal.surface;
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.fillRect(rightRect.x, rightRect.y, rightRect.w, rightRect.h);
        ctx.strokeRect(rightRect.x + 0.5, rightRect.y + 0.5, rightRect.w - 1, rightRect.h - 1);

        ctx.font = K.FONTS.title;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        drawFitted(ctx, '3D Tent N' + (activeBasis + 1) + '(x, y)', rightRect.x + rightRect.w * 0.5, rightRect.y - 8, rightRect.w + 8);

        const isoScale = Math.min(rightRect.w * 0.72, rightRect.h * 0.55);
        const isoOx = rightRect.x + rightRect.w * 0.5;
        const isoOy = rightRect.y + rightRect.h * 0.76;
        const proj = function (x, y, z) {
          const u = x - 0.5;
          const v = y - 0.5;
          return {
            x: isoOx + (u * 0.92 - v * 0.45) * isoScale,
            y: isoOy - (u * 0.25 + v * 0.42) * isoScale - z * (rightRect.h * 0.42)
          };
        };

        const bPts = verts.map(function (vt) { return proj(vt.x, vt.y, 0); });
        const tPts = verts.map(function (vt, idx) { return proj(vt.x, vt.y, idx === activeBasis ? 1 : 0); });

        /* Base triangle */
        ctx.strokeStyle = pal.borderStrong;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(bPts[0].x, bPts[0].y);
        ctx.lineTo(bPts[1].x, bPts[1].y);
        ctx.lineTo(bPts[2].x, bPts[2].y);
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);

        /* Vertical height pole at active vertex */
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(bPts[activeBasis].x, bPts[activeBasis].y);
        ctx.lineTo(tPts[activeBasis].x, tPts[activeBasis].y);
        ctx.stroke();

        /* Tilted linear tent plane */
        ctx.fillStyle = K.withAlpha(pal.cardinal, 0.24);
        ctx.strokeStyle = pal.cardinal;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(tPts[0].x, tPts[0].y);
        ctx.lineTo(tPts[1].x, tPts[1].y);
        ctx.lineTo(tPts[2].x, tPts[2].y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        /* Probe vertical lift */
        const nP = K.clamp(bary.N[activeBasis], 0, 1);
        const pb = proj(probe.x, probe.y, 0);
        const pt = proj(probe.x, probe.y, nP);
        ctx.strokeStyle = pal.teal;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pb.x, pb.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
        ctx.fillStyle = pal.teal;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ui.setReadout([
        { key: 'Area A', val: K.fmt(Math.abs(bary.A), 3) },
        { key: 'N₁, N₂, N₃', val: K.fmt(bary.N[0], 2) + ', ' + K.fmt(bary.N[1], 2) + ', ' + K.fmt(bary.N[2], 2) },
        { key: '‖∇N' + (activeBasis + 1) + '‖', val: K.fmt(gNorm, 2) },
        { key: '∑ Nₐ', val: K.fmt(bary.N[0] + bary.N[1] + bary.N[2], 2) }
      ]);
    }

    ui.canvas.style.cursor = 'grab';
    ui.canvas.style.touchAction = 'none';

    ui.canvas.addEventListener('pointerdown', function (ev) {
      if (!map2D) return;
      const pos = pointerCanvasPos(ui.canvas, ev);
      const dp = Math.hypot(pos.x - map2D.toSX(probe.x), pos.y - map2D.toSY(probe.y));
      if (dp < 20) {
        dragTarget = { type: 'probe' };
      } else {
        for (let i = 0; i < 3; i++) {
          const dv = Math.hypot(pos.x - map2D.toSX(verts[i].x), pos.y - map2D.toSY(verts[i].y));
          if (dv < 24) {
            dragTarget = { type: 'vert', idx: i };
            break;
          }
        }
      }
      if (dragTarget) {
        ev.preventDefault();
        try { ui.canvas.setPointerCapture(ev.pointerId); } catch (_) { /* ignore */ }
        ui.canvas.style.cursor = 'grabbing';
      }
    });

    ui.canvas.addEventListener('pointermove', function (ev) {
      if (!dragTarget || !map2D) return;
      ev.preventDefault();
      const pos = pointerCanvasPos(ui.canvas, ev);
      const vx = K.clamp((pos.x - map2D.ox) / map2D.side, 0.06, 0.94);
      const vy = K.clamp(1 - (pos.y - map2D.oy) / map2D.side, 0.06, 0.94);
      if (dragTarget.type === 'probe') {
        const cand = computeBary({ x: vx, y: vy });
        if (cand.N[0] >= 0.02 && cand.N[1] >= 0.02 && cand.N[2] >= 0.02) {
          probe.x = vx;
          probe.y = vy;
          draw();
        }
      } else {
        const idx = dragTarget.idx;
        const old = { x: verts[idx].x, y: verts[idx].y };
        verts[idx] = { x: vx, y: vy };
        if (triSignedArea(verts[0], verts[1], verts[2]) < 0.05) {
          verts[idx] = old;
        } else {
          /* Keep probe inside moved triangle */
          const b = computeBary(probe);
          if (b.N[0] < 0.03 || b.N[1] < 0.03 || b.N[2] < 0.03) {
            probe.x = (verts[0].x + verts[1].x + verts[2].x) / 3;
            probe.y = (verts[0].y + verts[1].y + verts[2].y) / 3;
          }
          draw();
        }
      }
    });

    function endDrag() {
      dragTarget = null;
      ui.canvas.style.cursor = 'grab';
    }
    ui.canvas.addEventListener('pointerup', endDrag);
    ui.canvas.addEventListener('pointercancel', endDrag);

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     14 · Lab: Quadratic & Curved Maps (8-Node Isoparametric Q8 & det J)
     ======================================================================== */

  EduDeck.registerLab('fem-curved', function (mountEl, api) {
    let pal = api.getPalette();
    let curvature = 0.65;
    let midShift = 0.0;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 320,
      ariaLabel: '8-node quadratic isoparametric mapping onto curved element with Jacobian determinant check'
    });

    const slCurv = K.addSlider(ui.toolbar, {
      label: 'Arc Curvature',
      min: 0.0,
      max: 1.0,
      step: 0.05,
      value: curvature,
      format: function (v) { return K.fmt(v, 2); },
      onInput: function (v) { curvature = v; draw(); }
    });

    const slShift = K.addSlider(ui.toolbar, {
      label: 'Mid-Node Shift',
      min: -0.35,
      max: 0.35,
      step: 0.05,
      value: midShift,
      format: function (v) { return (v >= 0 ? '+' : '') + K.fmt(v, 2); },
      onInput: function (v) { midShift = v; draw(); }
    });

    K.addButton(ui.toolbar, 'Reset', function () {
      curvature = 0.65;
      midShift = 0.0;
      slCurv.setValue(curvature, true);
      slShift.setValue(midShift, true);
      draw();
    });

    function evalQ8(xi, eta) {
      const cXi = [-1, 1, 1, -1];
      const cEt = [-1, -1, 1, 1];
      const N = new Float64Array(8);
      const dXi = new Float64Array(8);
      const dEt = new Float64Array(8);

      for (let a = 0; a < 4; a++) {
        const s = cXi[a];
        const t = cEt[a];
        N[a] = 0.25 * (1 + s * xi) * (1 + t * eta) * (s * xi + t * eta - 1);
        dXi[a] = 0.25 * s * (1 + t * eta) * (2 * s * xi + t * eta);
        dEt[a] = 0.25 * t * (1 + s * xi) * (s * xi + 2 * t * eta);
      }

      /* Bottom mid (4): (0, -1), Top mid (6): (0, +1) */
      N[4] = 0.5 * (1 - xi * xi) * (1 - eta);
      dXi[4] = -xi * (1 - eta);
      dEt[4] = -0.5 * (1 - xi * xi);

      N[6] = 0.5 * (1 - xi * xi) * (1 + eta);
      dXi[6] = -xi * (1 + eta);
      dEt[6] = 0.5 * (1 - xi * xi);

      /* Right mid (5): (+1, 0), Left mid (7): (-1, 0) */
      N[5] = 0.5 * (1 + xi) * (1 - eta * eta);
      dXi[5] = 0.5 * (1 - eta * eta);
      dEt[5] = -eta * (1 + xi);

      N[7] = 0.5 * (1 - xi) * (1 - eta * eta);
      dXi[7] = -0.5 * (1 - eta * eta);
      dEt[7] = -eta * (1 - xi);

      return { N: N, dXi: dXi, dEt: dEt };
    }

    function buildPhysicalNodes() {
      const halfAngle = 0.08 + 0.64 * curvature;
      const rIn = 0.78;
      const rOut = 1.56;
      const rMid = 0.5 * (rIn + rOut);

      function arcPt(r, fracAngle) {
        const theta = Math.PI * 0.5 + (0.5 - fracAngle) * 2 * halfAngle;
        return { x: r * Math.cos(theta), y: r * Math.sin(theta) };
      }

      const nodes = [
        arcPt(rIn, 0.0),
        arcPt(rIn, 1.0),
        arcPt(rOut, 1.0),
        arcPt(rOut, 0.0),
        arcPt(rIn, 0.5),
        arcPt(rMid, 1.0),
        arcPt(rOut, 0.5 + midShift),
        arcPt(rMid, 0.0)
      ];
      return nodes;
    }

    function mapPoint(nodes, xi, eta) {
      const q = evalQ8(xi, eta);
      let x = 0;
      let y = 0;
      let j11 = 0;
      let j12 = 0;
      let j21 = 0;
      let j22 = 0;
      for (let a = 0; a < 8; a++) {
        x += q.N[a] * nodes[a].x;
        y += q.N[a] * nodes[a].y;
        j11 += q.dXi[a] * nodes[a].x;
        j12 += q.dXi[a] * nodes[a].y;
        j21 += q.dEt[a] * nodes[a].x;
        j22 += q.dEt[a] * nodes[a].y;
      }
      const detJ = j11 * j22 - j12 * j21;
      return { x: x, y: y, detJ: detJ };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 320);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const physNodes = buildPhysicalNodes();
      const stacked = w < 520;
      const refSide = stacked ? Math.min(w - 80, Math.round(h * 0.34)) : Math.min(Math.round((w - 90) * 0.34), h - 90);
      const refX = stacked ? (w - refSide) * 0.5 : 26;
      const refY = stacked ? 34 : (h - refSide) * 0.5 + 8;

      /* Reference Square [-1, 1]^2 */
      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      drawFitted(ctx, 'Parent Q8 [−1, 1]²', refX + refSide * 0.5, refY - 8, Math.max(80, refSide + 24));

      ctx.fillStyle = pal.surface;
      ctx.fillRect(refX, refY, refSide, refSide);
      const nSub = 6;
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      for (let i = 1; i < nSub; i++) {
        const d = (i / nSub) * refSide;
        ctx.beginPath();
        ctx.moveTo(refX + d, refY);
        ctx.lineTo(refX + d, refY + refSide);
        ctx.moveTo(refX, refY + d);
        ctx.lineTo(refX + refSide, refY + d);
        ctx.stroke();
      }
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2;
      ctx.strokeRect(refX, refY, refSide, refSide);

      const refCoords = [
        [-1, -1], [1, -1], [1, 1], [-1, 1],
        [0, -1], [1, 0], [0, 1], [-1, 0]
      ];
      for (let a = 0; a < 8; a++) {
        const rx = refX + (refCoords[a][0] + 1) * 0.5 * refSide;
        const ry = refY + (1 - refCoords[a][1]) * 0.5 * refSide;
        ctx.fillStyle = a === 6 ? pal.cardinal : pal.teal;
        ctx.beginPath();
        ctx.arc(rx, ry, a === 6 ? 5.2 : 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      /* Physical Mapped Q8 Element */
      const phyBox = stacked
        ? { x: 24, y: refY + refSide + 42, w: w - 48, h: h - (refY + refSide + 54) }
        : { x: refX + refSide + 54, y: 34, w: w - (refX + refSide + 72), h: h - 50 };

      if (!stacked) {
        const ay = refY + refSide * 0.5;
        const ax1 = refX + refSide + 10;
        const ax2 = phyBox.x - 10;
        K.drawArrow(ctx, ax1, ay, ax2, ay, pal.cardinal, 2.2, 9);
        ctx.font = K.FONTS.monoBold;
        ctx.fillStyle = pal.cardinal;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        drawFitted(ctx, 'x(ξ,η)', (ax1 + ax2) * 0.5, ay - 6, Math.max(32, ax2 - ax1 + 12));
      }

      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      drawFitted(ctx, 'Curved Physical Map x(ξ, η)', phyBox.x + phyBox.w * 0.5, phyBox.y - 8, Math.max(80, phyBox.w + 8));

      const gridN = 12;
      const ptsGrid = [];
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let minDet = Infinity;
      let maxDet = -Infinity;

      for (let j = 0; j <= gridN; j++) {
        const row = [];
        const eta = -1 + (2 * j) / gridN;
        for (let i = 0; i <= gridN; i++) {
          const xi = -1 + (2 * i) / gridN;
          const m = mapPoint(physNodes, xi, eta);
          row.push(m);
          if (m.x < minX) minX = m.x;
          if (m.x > maxX) maxX = m.x;
          if (m.y < minY) minY = m.y;
          if (m.y > maxY) maxY = m.y;
          if (m.detJ < minDet) minDet = m.detJ;
          if (m.detJ > maxDet) maxDet = m.detJ;
        }
        ptsGrid.push(row);
      }

      const spanX = Math.max(0.5, maxX - minX);
      const spanY = Math.max(0.5, maxY - minY);
      const sc = Math.min((phyBox.w - 36) / spanX, (phyBox.h - 36) / spanY);
      const mx = phyBox.x + phyBox.w * 0.5 - (minX + maxX) * 0.5 * sc;
      const my = phyBox.y + phyBox.h * 0.5 + (minY + maxY) * 0.5 * sc;
      const toPX = function (x) { return mx + x * sc; };
      const toPY = function (y) { return my - y * sc; };

      for (let j = 0; j < gridN; j++) {
        for (let i = 0; i < gridN; i++) {
          const p00 = ptsGrid[j][i];
          const p10 = ptsGrid[j][i + 1];
          const p11 = ptsGrid[j + 1][i + 1];
          const p01 = ptsGrid[j + 1][i];
          const detAvg = 0.25 * (p00.detJ + p10.detJ + p11.detJ + p01.detJ);

          ctx.beginPath();
          ctx.moveTo(toPX(p00.x), toPY(p00.y));
          ctx.lineTo(toPX(p10.x), toPY(p10.y));
          ctx.lineTo(toPX(p11.x), toPY(p11.y));
          ctx.lineTo(toPX(p01.x), toPY(p01.y));
          ctx.closePath();

          if (detAvg <= 0) {
            ctx.fillStyle = K.withAlpha(pal.cardinal, 0.55);
          } else {
            const normJ = K.clamp(detAvg / Math.max(0.1, maxDet), 0, 1);
            ctx.fillStyle = K.mixRgb(pal.amber, pal.teal, normJ, 0.34);
          }
          ctx.fill();
          ctx.strokeStyle = K.withAlpha(pal.ink, 0.24);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      /* Outer curved boundary outline */
      ctx.strokeStyle = minDet <= 0 ? pal.cardinal : pal.inkStrong;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= gridN; i++) {
        const pt = ptsGrid[0][i];
        if (i === 0) ctx.moveTo(toPX(pt.x), toPY(pt.y)); else ctx.lineTo(toPX(pt.x), toPY(pt.y));
      }
      for (let j = 1; j <= gridN; j++) {
        const pt = ptsGrid[j][gridN];
        ctx.lineTo(toPX(pt.x), toPY(pt.y));
      }
      for (let i = gridN - 1; i >= 0; i--) {
        const pt = ptsGrid[gridN][i];
        ctx.lineTo(toPX(pt.x), toPY(pt.y));
      }
      for (let j = gridN - 1; j >= 0; j--) {
        const pt = ptsGrid[j][0];
        ctx.lineTo(toPX(pt.x), toPY(pt.y));
      }
      ctx.closePath();
      ctx.stroke();

      /* Physical Q8 nodes */
      for (let a = 0; a < 8; a++) {
        const px = toPX(physNodes[a].x);
        const py = toPY(physNodes[a].y);
        ctx.fillStyle = a === 6 ? pal.cardinal : pal.surface;
        ctx.strokeStyle = a === 6 ? pal.cardinal : pal.inkStrong;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, a === 6 ? 6.2 : 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      const valid = minDet > 0;
      ui.setReadout([
        { key: 'min det(J)', val: K.fmt(minDet, 3) },
        { key: 'max det(J)', val: K.fmt(maxDet, 3) },
        { key: 'Ratio', val: valid ? K.fmt(maxDet / Math.max(1e-6, minDet), 2) : 'Invalid' },
        { status: valid ? 'ok' : 'err', val: valid ? 'Valid Map (det J > 0)' : 'Element Inverted!' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     15 · Lab: 2D Heat & Elasticity (Genuine Live 2D P1 Triangular FEM Solver)
     ======================================================================== */

  EduDeck.registerLab('fem-2d-solve', function (mountEl, api) {
    let pal = api.getPalette();
    let mode = 'heat';
    let loadScale = 1.0;
    let density = 2;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Live 2D P1 triangular finite element solver for L-shaped heat conduction and cantilever beam elasticity'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Physics mode',
      value: mode,
      options: [
        { value: 'heat', label: '2D Heat (L-Shape)' },
        { value: 'beam', label: '2D Beam (Elasticity)' }
      ],
      onChange: function (v) { mode = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Load',
      min: 0.4,
      max: 2.0,
      step: 0.2,
      value: loadScale,
      format: function (v) { return K.fmt(v, 1) + '×'; },
      onInput: function (v) { loadScale = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Mesh refinement',
      value: '2',
      options: [
        { value: '1', label: 'Coarse' },
        { value: '2', label: 'Medium' },
        { value: '3', label: 'Fine' }
      ],
      onChange: function (v) { density = Number(v); draw(); }
    });

    function solveHeatLShape() {
      const m = density === 1 ? 6 : (density === 2 ? 8 : 10);
      const half = m / 2;
      const idxMap = [];
      const nodes = [];
      const isDir = [];

      for (let j = 0; j <= m; j++) {
        idxMap[j] = new Array(m + 1).fill(-1);
        for (let i = 0; i <= m; i++) {
          if (i > half && j > half) continue;
          const id = nodes.length;
          idxMap[j][i] = id;
          nodes.push({ x: i / m, y: j / m });
          const onOuter = i === 0 || j === 0 || i === m || j === m;
          const onNotch = (i === half && j >= half) || (j === half && i >= half);
          isDir.push(onOuter || onNotch);
        }
      }

      const tris = [];
      for (let j = 0; j < m; j++) {
        for (let i = 0; i < m; i++) {
          if (i >= half && j >= half) continue;
          const n00 = idxMap[j][i];
          const n10 = idxMap[j][i + 1];
          const n11 = idxMap[j + 1][i + 1];
          const n01 = idxMap[j + 1][i];
          if ((i + j) % 2 === 0) {
            tris.push([n00, n10, n11]);
            tris.push([n00, n11, n01]);
          } else {
            tris.push([n00, n10, n01]);
            tris.push([n10, n11, n01]);
          }
        }
      }

      const nDof = nodes.length;
      const Kmat = [];
      for (let i = 0; i < nDof; i++) Kmat.push(new Float64Array(nDof));
      const Fvec = new Float64Array(nDof);
      const sourceF = 24.0 * loadScale;

      for (let t = 0; t < tris.length; t++) {
        const tri = tris[t];
        const p0 = nodes[tri[0]];
        const p1 = nodes[tri[1]];
        const p2 = nodes[tri[2]];
        const twoA = (p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y);
        const A = 0.5 * Math.abs(twoA);
        const bx = [(p1.y - p2.y) / twoA, (p2.y - p0.y) / twoA, (p0.y - p1.y) / twoA];
        const by = [(p2.x - p1.x) / twoA, (p0.x - p2.x) / twoA, (p1.x - p0.x) / twoA];

        for (let a = 0; a < 3; a++) {
          Fvec[tri[a]] += (A / 3) * sourceF;
          for (let b = 0; b < 3; b++) {
            Kmat[tri[a]][tri[b]] += A * (bx[a] * bx[b] + by[a] * by[b]);
          }
        }
      }

      for (let i = 0; i < nDof; i++) {
        if (!isDir[i]) continue;
        for (let j = 0; j < nDof; j++) {
          Kmat[i][j] = 0;
          Kmat[j][i] = 0;
        }
        Kmat[i][i] = 1;
        Fvec[i] = 0;
      }

      const T = solveDense(Kmat, Fvec);
      let maxT = 0;
      for (let i = 0; i < nDof; i++) if (T[i] > maxT) maxT = T[i];
      return { nodes: nodes, tris: tris, T: T, maxT: maxT, totalHeat: sourceF * 0.75 };
    }

    function solveElasticBeam() {
      const nx = density === 1 ? 6 : (density === 2 ? 8 : 10);
      const ny = density === 1 ? 3 : 4;
      const L = 2.0;
      const H = 0.52;
      const E = 1000.0;
      const nu = 0.30;
      const fac = E / (1 - nu * nu);
      const C00 = fac;
      const C01 = fac * nu;
      const C11 = fac;
      const C22 = fac * 0.5 * (1 - nu);

      const nodes = [];
      for (let j = 0; j <= ny; j++) {
        for (let i = 0; i <= nx; i++) {
          nodes.push({ x: (i / nx) * L, y: (j / ny) * H });
        }
      }
      const nNodes = nodes.length;
      const nDof = 2 * nNodes;
      const stride = nx + 1;

      const tris = [];
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const n00 = j * stride + i;
          const n10 = n00 + 1;
          const n01 = (j + 1) * stride + i;
          const n11 = n01 + 1;
          if ((i + j) % 2 === 0) {
            tris.push([n00, n10, n11]);
            tris.push([n00, n11, n01]);
          } else {
            tris.push([n00, n10, n01]);
            tris.push([n10, n11, n01]);
          }
        }
      }

      const Kmat = [];
      for (let i = 0; i < nDof; i++) Kmat.push(new Float64Array(nDof));
      const Fvec = new Float64Array(nDof);
      const elemData = [];

      for (let t = 0; t < tris.length; t++) {
        const tri = tris[t];
        const p0 = nodes[tri[0]];
        const p1 = nodes[tri[1]];
        const p2 = nodes[tri[2]];
        const twoA = (p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y);
        const A = 0.5 * Math.abs(twoA);
        const b = [(p1.y - p2.y) / twoA, (p2.y - p0.y) / twoA, (p0.y - p1.y) / twoA];
        const c = [(p2.x - p1.x) / twoA, (p0.x - p2.x) / twoA, (p1.x - p0.x) / twoA];
        const dofs = [2 * tri[0], 2 * tri[0] + 1, 2 * tri[1], 2 * tri[1] + 1, 2 * tri[2], 2 * tri[2] + 1];

        /* Build 3x6 B matrix rows */
        const B0 = [b[0], 0, b[1], 0, b[2], 0];
        const B1 = [0, c[0], 0, c[1], 0, c[2]];
        const B2 = [c[0], b[0], c[1], b[1], c[2], b[2]];
        elemData.push({ dofs: dofs, B0: B0, B1: B1, B2: B2 });

        for (let r = 0; r < 6; r++) {
          const cb0 = C00 * B0[r] + C01 * B1[r];
          const cb1 = C01 * B0[r] + C11 * B1[r];
          const cb2 = C22 * B2[r];
          for (let col = 0; col < 6; col++) {
            Kmat[dofs[r]][dofs[col]] += A * (B0[col] * cb0 + B1[col] * cb1 + B2[col] * cb2);
          }
        }
      }

      /* Tip shear load distributed consistently along right edge x = L */
      const totalP = -1.15 * loadScale;
      for (let j = 0; j <= ny; j++) {
        const nid = j * stride + nx;
        const wt = (j === 0 || j === ny) ? 0.5 / ny : 1.0 / ny;
        Fvec[2 * nid + 1] += totalP * wt;
      }

      /* Clamped left wall x = 0: ux = uy = 0 */
      for (let j = 0; j <= ny; j++) {
        const nid = j * stride;
        const d0 = 2 * nid;
        const d1 = 2 * nid + 1;
        [d0, d1].forEach(function (d) {
          for (let k = 0; k < nDof; k++) {
            Kmat[d][k] = 0;
            Kmat[k][d] = 0;
          }
          Kmat[d][d] = 1;
          Fvec[d] = 0;
        });
      }

      const U = solveDense(Kmat, Fvec);

      /* Compute per-element von Mises stress */
      const vm = new Float64Array(tris.length);
      let maxVM = 1e-6;
      for (let t = 0; t < tris.length; t++) {
        const ed = elemData[t];
        let exx = 0;
        let eyy = 0;
        let gxy = 0;
        for (let k = 0; k < 6; k++) {
          const uk = U[ed.dofs[k]];
          exx += ed.B0[k] * uk;
          eyy += ed.B1[k] * uk;
          gxy += ed.B2[k] * uk;
        }
        const sxx = C00 * exx + C01 * eyy;
        const syy = C01 * exx + C11 * eyy;
        const sxy = C22 * gxy;
        const v = Math.sqrt(Math.max(0, sxx * sxx - sxx * syy + syy * syy + 3 * sxy * sxy));
        vm[t] = v;
        if (v > maxVM) maxVM = v;
      }

      const tipId = Math.floor(ny / 2) * stride + nx;
      return { nodes: nodes, tris: tris, U: U, vm: vm, maxVM: maxVM, tipDy: U[2 * tipId + 1], L: L, H: H };
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 330);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      if (mode === 'heat') {
        const sol = solveHeatLShape();
        const side = Math.min(w - 72, h - 72);
        const ox = (w - side) * 0.5;
        const oy = 38 + (h - 54 - side) * 0.5;
        const toX = function (x) { return ox + x * side; };
        const toY = function (y) { return oy + (1 - y) * side; };

        ctx.save();
        ctx.font = K.FONTS.title;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        const heatTitle = w < 440 ? '2D P1 Heat Field (L-Shape)' : '2D P1 Poisson Heat Field on L-Shaped Domain';
        drawFitted(ctx, heatTitle, w * 0.5, oy - 10, w - 16);

        for (let t = 0; t < sol.tris.length; t++) {
          const tri = sol.tris[t];
          const p0 = sol.nodes[tri[0]];
          const p1 = sol.nodes[tri[1]];
          const p2 = sol.nodes[tri[2]];
          const avgT = (sol.T[tri[0]] + sol.T[tri[1]] + sol.T[tri[2]]) / 3;
          const u = K.clamp(avgT / Math.max(1e-6, sol.maxT), 0, 1);

          ctx.beginPath();
          ctx.moveTo(toX(p0.x), toY(p0.y));
          ctx.lineTo(toX(p1.x), toY(p1.y));
          ctx.lineTo(toX(p2.x), toY(p2.y));
          ctx.closePath();
          ctx.fillStyle = K.magnitudeColor(u, pal, 0.88);
          ctx.fill();
          ctx.strokeStyle = K.withAlpha(pal.ink, 0.25);
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        /* Re-entrant corner highlight with non-overlapping tag inside empty notch */
        const cornerX = toX(0.5);
        const cornerY = toY(0.5);
        ctx.fillStyle = pal.cardinal;
        ctx.beginPath();
        ctx.arc(cornerX, cornerY, 5.5, 0, Math.PI * 2);
        ctx.fill();
        const cornerTagX = Math.min(w - 118, cornerX + 14);
        drawTag(ctx, '270° Corner', cornerTagX, cornerY - 18, pal, pal.cardinal, 'left');
        ctx.restore();

        ui.setReadout([
          { key: 'Triangles', val: String(sol.tris.length) },
          { key: 'Nodes (DOFs)', val: String(sol.nodes.length) },
          { key: 'max T', val: K.fmt(sol.maxT, 3) },
          { key: 'Total Heat', val: K.fmt(sol.totalHeat, 1) }
        ]);
      } else {
        const sol = solveElasticBeam();
        const padX = 44;
        const scale = Math.min((w - padX * 2) / (sol.L + 0.35), (h - 92) / (sol.H + 0.65));
        const ox = (w - sol.L * scale) * 0.5;
        const oy = 54 + sol.H * scale;
        const amp = 1.0;

        const toX = function (x) { return ox + x * scale; };
        const toY = function (y) { return oy - y * scale; };

        ctx.save();
        ctx.font = K.FONTS.title;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        const beamTitle = w < 440 ? '2D Cantilever: Mesh & von Mises σ' : '2D Plane-Stress Cantilever: Deformed Mesh & von Mises σ';
        drawFitted(ctx, beamTitle, w * 0.5, 28, w - 16);

        /* Undeformed ghost outline */
        ctx.strokeStyle = pal.borderStrong;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(toX(0), toY(sol.H), sol.L * scale, sol.H * scale);
        ctx.setLineDash([]);

        /* Clamped wall hatch on left */
        ctx.strokeStyle = pal.inkStrong;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(toX(0), toY(sol.H) - 10);
        ctx.lineTo(toX(0), toY(0) + 10);
        ctx.stroke();

        /* Deformed triangles colored by von Mises stress */
        for (let t = 0; t < sol.tris.length; t++) {
          const tri = sol.tris[t];
          const u = K.clamp(sol.vm[t] / sol.maxVM, 0, 1);
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            const nid = tri[k];
            const px = toX(sol.nodes[nid].x + amp * sol.U[2 * nid]);
            const py = toY(sol.nodes[nid].y + amp * sol.U[2 * nid + 1]);
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = K.magnitudeColor(u, pal, 0.88);
          ctx.fill();
          ctx.strokeStyle = K.withAlpha(pal.ink, 0.28);
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        /* Downward tip load arrow */
        const tipX = toX(sol.L);
        const tipY = toY(sol.H * 0.5 + amp * sol.tipDy);
        K.drawArrow(ctx, tipX + 16, tipY - 26, tipX + 16, tipY + 20, pal.cardinal, 2.8, 10);
        ctx.restore();

        ui.setReadout([
          { key: 'Triangles', val: String(sol.tris.length) },
          { key: 'DOFs (2N)', val: String(sol.nodes.length * 2) },
          { key: 'Tip δy', val: K.fmt(sol.tipDy, 3) },
          { key: 'max σvM', val: K.fmt(sol.maxVM, 1) }
        ]);
      }
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     16 · Lab: Energy Norm & Céa's Lemma (FEM vs. Nodal Interpolant vs. Perturbed)
     ======================================================================== */

  EduDeck.registerLab('fem-cea', function (mountEl, api) {
    let pal = api.getPalette();
    let nElem = 4;
    let beta = 5;
    let perturb = 0.14;

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 320,
      ariaLabel: 'Best approximation comparison showing Galerkin FEM beating both nodal interpolant and perturbed curves in energy norm'
    });

    K.addSlider(ui.toolbar, {
      label: 'Elements N',
      min: 3,
      max: 8,
      step: 1,
      value: nElem,
      format: function (v) { return String(v); },
      onInput: function (v) { nElem = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'k(x) Contrast β',
      min: 0,
      max: 8,
      step: 1,
      value: beta,
      format: function (v) { return '1+' + v + 'x²'; },
      onInput: function (v) { beta = v; draw(); }
    });

    K.addSlider(ui.toolbar, {
      label: 'Perturb vₕ',
      min: -0.26,
      max: 0.26,
      step: 0.02,
      value: perturb,
      format: function (v) { return (v >= 0 ? '+' : '') + K.fmt(v, 2); },
      onInput: function (v) { perturb = v; draw(); }
    });

    function kFn(x) { return 1 + beta * x * x; }
    function dkFn(x) { return 2 * beta * x; }
    function uEx(x) { return Math.sin(Math.PI * x) + 0.35 * Math.sin(2 * Math.PI * x); }
    function duEx(x) { return Math.PI * Math.cos(Math.PI * x) + 0.7 * Math.PI * Math.cos(2 * Math.PI * x); }
    function d2uEx(x) { return -Math.PI * Math.PI * Math.sin(Math.PI * x) - 1.4 * Math.PI * Math.PI * Math.sin(2 * Math.PI * x); }
    function fEx(x) { return -(dkFn(x) * duEx(x) + kFn(x) * d2uEx(x)); }

    function solveVariableK() {
      const m = nElem - 1;
      const h = 1 / nElem;
      const sub = new Float64Array(m);
      const diag = new Float64Array(m);
      const sup = new Float64Array(m);
      const rhs = new Float64Array(m);

      /* Element stiffness integrals int k(x)/h^2 dx */
      const kElem = new Float64Array(nElem);
      for (let e = 0; e < nElem; e++) {
        kElem[e] = compositeGauss(kFn, e * h, (e + 1) * h, 4) / (h * h);
      }

      for (let i = 0; i < m; i++) {
        diag[i] = kElem[i] + kElem[i + 1];
        if (i > 0) sub[i] = -kElem[i];
        if (i < m - 1) sup[i] = -kElem[i + 1];
        const xL = i * h;
        const xC = (i + 1) * h;
        const xR = (i + 2) * h;
        rhs[i] =
          compositeGauss(function (x) { return fEx(x) * ((x - xL) / h); }, xL, xC, 4) +
          compositeGauss(function (x) { return fEx(x) * ((xR - x) / h); }, xC, xR, 4);
      }

      const uInt = solveTridiag(sub, diag, sup, rhs);
      const uFem = new Float64Array(nElem + 1);
      const uInterp = new Float64Array(nElem + 1);
      const uPert = new Float64Array(nElem + 1);
      const midIdx = Math.max(1, Math.floor(nElem / 2));

      for (let i = 0; i <= nElem; i++) {
        uInterp[i] = uEx(i * h);
        if (i > 0 && i < nElem) uFem[i] = uInt[i - 1];
        uPert[i] = uFem[i] + (i === midIdx ? perturb : 0);
      }
      return { uFem: uFem, uInterp: uInterp, uPert: uPert };
    }

    function energyErr(nodesArr) {
      const h = 1 / nElem;
      let sum = 0;
      for (let e = 0; e < nElem; e++) {
        const slope = (nodesArr[e + 1] - nodesArr[e]) / h;
        sum += compositeGauss(function (x) {
          const d = duEx(x) - slope;
          return kFn(x) * d * d;
        }, e * h, (e + 1) * h, 4);
      }
      return Math.sqrt(Math.max(0, sum));
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 320);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const res = solveVariableK();
      const errFem = energyErr(res.uFem);
      const errInterp = energyErr(res.uInterp);
      const errPert = energyErr(res.uPert);

      const narrow = w < 520;
      const plotW = narrow ? w - 74 : Math.round((w - 94) * 0.63);
      const ceaLegend = [
        { label: 'u', color: pal.inkStrong },
        { label: 'uₕ', color: pal.cardinal },
        { label: 'Iₕu', color: pal.teal, dash: [6, 4] },
        { label: 'vₕ', color: pal.amber, dash: [3, 3] }
      ];
      const ceaLegRows = countLegendRows(ctx, ceaLegend, Math.max(80, plotW));
      const ceaLegY = 32;
      const plotTop = ceaLegRows > 1 ? ceaLegY + (ceaLegRows - 1) * 20 + 16 : 52;
      const plotRect = { x: 56, y: plotTop, w: plotW, h: Math.max(80, h - plotTop - 48) };
      const barRect = { x: plotRect.x + plotRect.w + 26, y: plotTop, w: w - (plotRect.x + plotRect.w + 40), h: plotRect.h };

      /* Title & legend strip strictly above plotRect for zero curve overlap */
      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawFitted(
        ctx,
        w < 420 ? 'Exact u, FEM uₕ, Iₕu & vₕ' : 'u(x), FEM uₕ, Interpolant Iₕu & Perturbed vₕ',
        plotRect.x,
        5,
        Math.max(80, plotRect.w + 6)
      );
      ctx.restore();
      drawLegendRow(ctx, ceaLegend, plotRect.x, ceaLegY, pal, Math.max(80, plotRect.w));

      const ax = K.drawAxesFrame(ctx, plotRect, pal, {
        xMin: 0,
        xMax: 1,
        yMin: -0.25,
        yMax: 1.5,
        yTicks: [0, 0.5, 1.0, 1.5],
        xLabel: 'Domain x'
      });

      const nSamp = 140;
      const stepH = 1 / nElem;
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.w, plotRect.h);
      ctx.clip();
      /* Exact u */
      ctx.strokeStyle = pal.inkStrong;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= nSamp; i++) {
        const x = i / nSamp;
        if (i === 0) ctx.moveTo(ax.toX(x), ax.toY(uEx(x)));
        else ctx.lineTo(ax.toX(x), ax.toY(uEx(x)));
      }
      ctx.stroke();

      /* Perturbed v_h */
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      for (let i = 0; i <= nElem; i++) {
        const px = ax.toX(i * stepH);
        const py = ax.toY(res.uPert[i]);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* Interpolant I_h u */
      ctx.strokeStyle = pal.teal;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let i = 0; i <= nElem; i++) {
        const px = ax.toX(i * stepH);
        const py = ax.toY(res.uInterp[i]);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      /* Galerkin FEM u_h */
      ctx.strokeStyle = pal.cardinal;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i <= nElem; i++) {
        const px = ax.toX(i * stepH);
        const py = ax.toY(res.uFem[i]);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      /* Right side: Energy Error Bar Comparison */
      if (!narrow && barRect.w > 110) {
        ctx.save();
        ctx.fillStyle = pal.surface;
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.fillRect(barRect.x, barRect.y, barRect.w, barRect.h);
        ctx.strokeRect(barRect.x + 0.5, barRect.y + 0.5, barRect.w - 1, barRect.h - 1);

        ctx.font = K.FONTS.title;
        ctx.fillStyle = pal.inkStrong;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        drawFitted(ctx, 'Energy Error ‖·‖ₑ', barRect.x + barRect.w * 0.5, barRect.y - 10, barRect.w + 8);

        const bars = [
          { label: 'uₕ', val: errFem, color: pal.cardinal },
          { label: 'Iₕu', val: errInterp, color: pal.teal },
          { label: 'vₕ', val: errPert, color: pal.amber }
        ];
        const maxVal = Math.max(errFem, errInterp, errPert, 1e-4) * 1.18;
        const innerB = barRect.y + barRect.h - 32;
        const innerH = Math.max(36, barRect.h - 66);
        const colW = barRect.w / 3;

        /* Horizontal benchmark line at FEM minimum */
        const femY = innerB - (errFem / maxVal) * innerH;
        ctx.strokeStyle = K.withAlpha(pal.cardinal, 0.55);
        ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(barRect.x + 6, femY);
        ctx.lineTo(barRect.x + barRect.w - 6, femY);
        ctx.stroke();
        ctx.setLineDash([]);

        bars.forEach(function (b, idx) {
          const bh = Math.max(4, (b.val / maxVal) * innerH);
          const bx = barRect.x + idx * colW + colW * 0.22;
          const bw = colW * 0.56;
          const by = innerB - bh;
          ctx.fillStyle = K.withAlpha(b.color, 0.78);
          ctx.fillRect(bx, by, bw, bh);

          ctx.font = K.FONTS.mono;
          ctx.fillStyle = pal.inkStrong;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          drawFitted(ctx, K.fmt(b.val, 2), bx + bw * 0.5, by - 4, Math.max(24, colW - 4));

          ctx.font = K.FONTS.sansBold;
          ctx.fillStyle = b.color;
          ctx.textBaseline = 'top';
          drawFitted(ctx, b.label, bx + bw * 0.5, innerB + 6, Math.max(24, colW - 4));
        });
        ctx.restore();
      }

      const ratio = errFem / Math.max(1e-12, errInterp);
      ui.setReadout([
        { key: '‖u−uₕ‖ₑ', val: K.fmt(errFem, 4) },
        { key: '‖u−Iₕu‖ₑ', val: K.fmt(errInterp, 4) },
        { key: '‖u−vₕ‖ₑ', val: K.fmt(errPert, 4) },
        { status: 'ok', val: 'uₕ / Iₕu = ' + K.fmt(ratio, 3) + ' ≤ 1' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });

  /* ========================================================================
     17 · Lab: Mesh Refinement (h-FEM P1/P2 vs. p-FEM Log-Log Convergence)
     ======================================================================== */

  EduDeck.registerLab('fem-hp', function (mountEl, api) {
    let pal = api.getPalette();
    let caseType = 'smooth';
    let normType = 'h1';
    const cache = {};

    const ui = K.createLabShell(mountEl, {
      toolbar: true,
      readout: true,
      stageMinHeight: 330,
      ariaLabel: 'Log-log error convergence comparing h-refinement P1 and P2 against p-refinement on smooth and corner-singular fields'
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Regularity case',
      value: caseType,
      options: [
        { value: 'smooth', label: 'Smooth (C∞)' },
        { value: 'singular', label: 'Corner (s = 2/3)' }
      ],
      onChange: function (v) { caseType = v; draw(); }
    });

    K.addSegControl(ui.toolbar, {
      ariaLabel: 'Error norm',
      value: normType,
      options: [
        { value: 'h1', label: 'H¹ Energy Error' },
        { value: 'l2', label: 'L² Error' }
      ],
      onChange: function (v) { normType = v; draw(); }
    });

    function evalExact(x, kind) {
      if (kind === 'smooth') {
        const pi = Math.PI;
        return {
          u: Math.sin(pi * x) + 0.5 * Math.sin(2 * pi * x),
          du: pi * Math.cos(pi * x) + pi * Math.cos(2 * pi * x)
        };
      }
      const alpha = 7 / 6;
      const xs = Math.max(1e-12, x);
      return {
        u: Math.pow(xs, alpha) - x,
        du: alpha * Math.pow(xs, alpha - 1) - 1
      };
    }

    /* Exact Galerkin projection onto 1D P1 and P2 spaces using u'(x) directly via weak form a(u_h, v_h) = a(u, v_h) */
    function runHP1(ne, kind) {
      const m = ne - 1;
      const h = 1 / ne;
      const sub = new Float64Array(m);
      const diag = new Float64Array(m);
      const sup = new Float64Array(m);
      const rhs = new Float64Array(m);

      for (let i = 0; i < m; i++) {
        diag[i] = 2 / h;
        if (i > 0) sub[i] = -1 / h;
        if (i < m - 1) sup[i] = -1 / h;
        const xL = i * h;
        const xC = (i + 1) * h;
        const xR = (i + 2) * h;
        /* int u' phi_i' dx = (u(xC)-u(xL))/h - (u(xR)-u(xC))/h (exact by FTC!) */
        rhs[i] = (evalExact(xC, kind).u - evalExact(xL, kind).u) / h - (evalExact(xR, kind).u - evalExact(xC, kind).u) / h;
      }
      const uInt = solveTridiag(sub, diag, sup, rhs);
      const uNodes = new Float64Array(ne + 1);
      for (let i = 0; i < m; i++) uNodes[i + 1] = uInt[i];

      let eH1 = 0;
      let eL2 = 0;
      for (let e = 0; e < ne; e++) {
        const x0 = e * h;
        const x1 = (e + 1) * h;
        const slope = (uNodes[e + 1] - uNodes[e]) / h;
        const subP = e === 0 && kind === 'singular' ? 12 : 3;
        eH1 += compositeGauss(function (x) {
          const d = evalExact(x, kind).du - slope;
          return d * d;
        }, x0, x1, subP);
        eL2 += compositeGauss(function (x) {
          const t = (x - x0) / h;
          const uh = (1 - t) * uNodes[e] + t * uNodes[e + 1];
          const d = evalExact(x, kind).u - uh;
          return d * d;
        }, x0, x1, subP);
      }
      return { dofs: m, h1: Math.sqrt(Math.max(1e-26, eH1)), l2: Math.sqrt(Math.max(1e-26, eL2)) };
    }

    function runHP2(ne, kind) {
      /* Hierarchic P2: linear nodal values u(x_i) + quadratic bubble b_e * 4 t(1-t) on each element!
         Since bubble derivative 4(1-2t)/h is L2-orthogonal to constant 1 on [0,1],
         the linear part and bubble coefficients decouple completely in 1D constant-k! */
      const h = 1 / ne;
      const uVert = new Float64Array(ne + 1);
      for (let i = 0; i <= ne; i++) uVert[i] = evalExact(i * h, kind).u;
      const bub = new Float64Array(ne);

      let eH1 = 0;
      let eL2 = 0;
      for (let e = 0; e < ne; e++) {
        const x0 = e * h;
        const x1 = (e + 1) * h;
        const subP = e === 0 && kind === 'singular' ? 14 : 4;
        /* Bubble basis psi(t) = 4 t(1-t), dpsi/dx = 4(1-2t)/h; int (dpsi/dx)^2 dx = 16/(3h) */
        const rhsB = compositeGauss(function (x) {
          const t = (x - x0) / h;
          return evalExact(x, kind).du * (4 * (1 - 2 * t) / h);
        }, x0, x1, subP);
        const b = rhsB / (16 / (3 * h));
        bub[e] = b;

        const linSlope = (uVert[e + 1] - uVert[e]) / h;
        eH1 += compositeGauss(function (x) {
          const t = (x - x0) / h;
          const duh = linSlope + b * (4 * (1 - 2 * t) / h);
          const d = evalExact(x, kind).du - duh;
          return d * d;
        }, x0, x1, subP);
        eL2 += compositeGauss(function (x) {
          const t = (x - x0) / h;
          const uh = (1 - t) * uVert[e] + t * uVert[e + 1] + b * 4 * t * (1 - t);
          const d = evalExact(x, kind).u - uh;
          return d * d;
        }, x0, x1, subP);
      }
      return { dofs: 2 * ne - 1, h1: Math.sqrt(Math.max(1e-26, eH1)), l2: Math.sqrt(Math.max(1e-26, eL2)) };
    }

    function runPFem(kind) {
      const maxP = 12;
      const coeffs = new Float64Array(maxP + 1);
      const panels = kind === 'singular' ? 48 : 20;

      for (let k = 2; k <= maxP; k++) {
        const intVal = compositeGauss(function (xi) {
          const x = 0.5 * (xi + 1);
          return evalExact(x, kind).du * legendreP(k - 1, xi);
        }, -1, 1, panels);
        coeffs[k] = ((2 * k - 1) / 4) * intVal;
      }

      const out = [];
      for (let p = 2; p <= maxP; p++) {
        const eH1 = compositeGauss(function (xi) {
          const x = 0.5 * (xi + 1);
          let duh = 0;
          for (let k = 2; k <= p; k++) duh += 2 * coeffs[k] * legendreP(k - 1, xi);
          const d = evalExact(x, kind).du - duh;
          return 0.5 * d * d;
        }, -1, 1, panels);
        const eL2 = compositeGauss(function (xi) {
          const x = 0.5 * (xi + 1);
          let uh = 0;
          for (let k = 2; k <= p; k++) uh += coeffs[k] * integratedLegendre(k, xi);
          const d = evalExact(x, kind).u - uh;
          return 0.5 * d * d;
        }, -1, 1, panels);
        out.push({ dofs: p - 1, p: p, h1: Math.sqrt(Math.max(1e-26, eH1)), l2: Math.sqrt(Math.max(1e-26, eL2)) });
      }
      return out;
    }

    function getData(kind) {
      if (cache[kind]) return cache[kind];
      const p1 = [4, 8, 16, 32, 64].map(function (ne) { return runHP1(ne, kind); });
      const p2 = [2, 4, 8, 16, 32].map(function (ne) { return runHP2(ne, kind); });
      const pf = runPFem(kind);
      cache[kind] = { p1: p1, p2: p2, pf: pf };
      return cache[kind];
    }

    function measureSlope(arr, key) {
      const a = arr[arr.length - 2];
      const b = arr[arr.length - 1];
      return -Math.log(b[key] / a[key]) / Math.log(b.dofs / a.dofs);
    }

    function draw() {
      const fit = K.fitCanvas(ui.canvas, 330);
      const ctx = fit.ctx;
      const w = fit.w;
      const h = fit.h;
      if (!ctx || w < 40 || h < 40) return;
      K.clearCanvas(ctx, w, h, pal);

      const data = getData(caseType);
      const key = normType;

      const xMinLog = Math.log10(1.5);
      const xMaxLog = Math.log10(80);
      const yMinExp = caseType === 'smooth' ? -10 : -5;
      const yMaxExp = 1;

      const legendItems = [
        { label: 'h-FEM (P1)', color: pal.blue },
        { label: 'h-FEM (P2)', color: pal.teal },
        { label: 'p-FEM (deg p)', color: pal.cardinal }
      ];
      const padLeft = 84;
      const legendMaxW = Math.max(80, w - padLeft - 8);
      const legendRows = countLegendRows(ctx, legendItems, legendMaxW);
      const legendY = legendRows > 1 ? 33 : 34;
      const plotTop = legendRows > 1 ? legendY + (legendRows - 1) * 20 + 17 : 54;
      const rect = { x: padLeft, y: plotTop, w: Math.max(80, w - padLeft - 18), h: Math.max(80, h - plotTop - 54) };

      /* Title & top legend strip above axes for zero curve collision */
      ctx.save();
      ctx.font = K.FONTS.title;
      ctx.fillStyle = pal.inkStrong;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const hpTitle = w < 440
        ? (caseType === 'smooth' ? 'Smooth' : 'Corner (s=2/3)') + ' · ' + (normType === 'h1' ? 'H¹ Error' : 'L² Error')
        : (caseType === 'smooth' ? 'Smooth Solution' : 'Corner Singularity (s = 2/3)') + ' · ' + (normType === 'h1' ? 'H¹ Energy Error' : 'L² Error');
      drawFitted(ctx, hpTitle, rect.x, 6, Math.max(80, w - rect.x - 8));
      ctx.restore();

      drawLegendRow(ctx, legendItems, rect.x, legendY, pal, legendMaxW);

      const yTicks = [];
      for (let e = yMaxExp; e >= yMinExp; e -= 2) yTicks.push(e);

      const ax = K.drawAxesFrame(ctx, rect, pal, {
        xMin: xMinLog,
        xMax: xMaxLog,
        yMin: yMinExp,
        yMax: yMaxExp,
        xTicks: [Math.log10(2), Math.log10(5), Math.log10(10), Math.log10(20), Math.log10(50)],
        yTicks: yTicks,
        xFormat: function (v) { return String(Math.round(Math.pow(10, v))); },
        yFormat: function (v) { return '1e' + Math.round(v); },
        xLabel: w < 420 ? 'DOFs (log scale)' : 'Degrees of Freedom (log scale)',
        yLabel: 'Error (log scale)',
        yLabelOffset: 62
      });

      function plotSeries(arr, color, markerShape) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(rect.x, rect.y, rect.w, rect.h);
        ctx.clip();

        ctx.strokeStyle = color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < arr.length; i++) {
          const val = Math.max(1e-13, arr[i][key]);
          const px = ax.toX(Math.log10(arr[i].dofs));
          const py = ax.toY(Math.log10(val));
          if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
        }
        ctx.stroke();

        ctx.fillStyle = color;
        for (let i = 0; i < arr.length; i++) {
          const val = Math.max(1e-13, arr[i][key]);
          const px = ax.toX(Math.log10(arr[i].dofs));
          const py = ax.toY(Math.log10(val));
          ctx.beginPath();
          if (markerShape === 'sq') {
            ctx.fillRect(px - 3.6, py - 3.6, 7.2, 7.2);
          } else {
            ctx.arc(px, py, 4.0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      plotSeries(data.p1, pal.blue, 'circ');
      plotSeries(data.p2, pal.teal, 'sq');
      plotSeries(data.pf, pal.cardinal, 'circ');

      const s1 = measureSlope(data.p1, key);
      const s2 = measureSlope(data.p2, key);
      const sp = measureSlope(data.pf, key);
      const pBest = data.pf[data.pf.length - 1][key];

      ui.setReadout([
        { key: 'h-P1 Rate', val: 'O(N^−' + K.fmt(s1, 2) + ')' },
        { key: 'h-P2 Rate', val: 'O(N^−' + K.fmt(s2, 2) + ')' },
        { key: 'p-FEM (p=12)', val: K.fmtSci(pBest, 1) },
        { status: caseType === 'smooth' ? 'ok' : 'warn', val: caseType === 'smooth' ? 'Exponential p-FEM' : 'Singularity Cap (' + K.fmt(sp, 2) + ')' }
      ]);
    }

    draw();
    return {
      onThemeChange: function (nextPal) { pal = nextPal; draw(); },
      onResize: function () { draw(); }
    };
  });
})();
