(function () {
  'use strict';

  const DECK = (window.PDELA = window.PDELA || {});
  DECK.labs = DECK.labs || {};

  /* =========================================================================
   * Shared Typography, Color, Canvas & DOM Helpers
   * Strict minimum font floor: every visible canvas label is >= 15px.
   * ========================================================================= */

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
    if (!isFinite(v)) return 'Inf';
    const clean = Math.abs(v) < Math.pow(10, -(d + 2)) ? 0 : v;
    return clean.toFixed(d);
  }

  function fmtSci(v) {
    if (!isFinite(v)) return 'Inf';
    const av = Math.abs(v);
    if (av === 0) return '0';
    if (av >= 1e-2 && av < 1e4) return v.toFixed(av < 1 ? 3 : av < 10 ? 2 : 1);
    return v.toExponential(1);
  }

  function parseColorRgb(color) {
    if (!color || typeof color !== 'string') return [209, 77, 65];
    if (color.charAt(0) === '#') {
      let hex = color.slice(1);
      if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      const num = parseInt(hex, 16);
      return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    }
    const m = color.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/);
    if (m) return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])];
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

  function signedColor(val, maxAbs, pal) {
    const t = maxAbs > 1e-14 ? clamp(val / maxAbs, -1, 1) : 0;
    const base = parseColorRgb(pal.surface2);
    const pos = parseColorRgb(pal.cardinal);
    const neg = parseColorRgb(pal.blue);
    const rgb = t >= 0 ? mixRgb(base, pos, Math.pow(t, 0.72)) : mixRgb(base, neg, Math.pow(-t, 0.72));
    return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
  }

  function fitCanvas(canvas, fallbackMinH) {
    if (!canvas) return null;
    const parent = canvas.parentElement || canvas;
    let rect = parent.getBoundingClientRect();
    if (rect.height < 90 && fallbackMinH) {
      parent.style.minHeight = fallbackMinH + 'px';
      rect = parent.getBoundingClientRect();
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

  function createLabShell(mountEl, opts) {
    const o = opts || {};
    mountEl.innerHTML = '';
    const shell = document.createElement('div');
    shell.className = 'lab-shell';

    let toolbar = null;
    if (o.hasToolbar !== false) {
      toolbar = document.createElement('div');
      toolbar.className = 'lab-toolbar';
      shell.appendChild(toolbar);
    }

    const stage = document.createElement('div');
    stage.className = 'lab-stage';
    if (o.minHeight) stage.style.minHeight = o.minHeight + 'px';

    const canvas = document.createElement('canvas');
    canvas.className = 'lab-canvas';
    if (o.cursor) canvas.style.cursor = o.cursor;
    stage.appendChild(canvas);
    shell.appendChild(stage);

    let controls = null;
    if (o.hasControls !== false) {
      controls = document.createElement('div');
      controls.className = 'lab-controls-grid';
      shell.appendChild(controls);
    }

    let readouts = null;
    if (o.hasReadouts !== false) {
      readouts = document.createElement('div');
      readouts.className = 'lab-readout-row';
      shell.appendChild(readouts);
    }

    mountEl.appendChild(shell);
    return { shell: shell, toolbar: toolbar, stage: stage, canvas: canvas, controls: controls, readouts: readouts };
  }

  function createPillGroup(parent, items, initialVal, onChange) {
    const grp = document.createElement('div');
    grp.className = 'lab-pill-group';
    const buttons = [];
    items.forEach(function (item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lab-pill' + (item.value === initialVal ? ' is-active' : '');
      btn.innerHTML = item.label;
      btn.dataset.value = item.value;
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        onChange(item.value);
      });
      buttons.push(btn);
      grp.appendChild(btn);
    });
    if (parent) parent.appendChild(grp);
    return {
      el: grp,
      setValue: function (val) {
        buttons.forEach(function (b) { b.classList.toggle('is-active', b.dataset.value === String(val)); });
      }
    };
  }

  function createActionBtn(parent, label, onClick, variant) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lab-action-btn' + (variant ? ' is-' + variant : '');
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    if (parent) parent.appendChild(btn);
    return btn;
  }

  function createSlider(parent, opts) {
    const wrap = document.createElement('label');
    wrap.className = 'lab-control';

    const head = document.createElement('div');
    head.className = 'lab-control-head';
    const title = document.createElement('span');
    title.innerHTML = opts.label;
    const out = document.createElement('output');
    const formatter = opts.format || function (v) { return String(v); };
    out.textContent = formatter(opts.value);
    head.appendChild(title);
    head.appendChild(out);

    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'lab-slider';
    input.min = String(opts.min);
    input.max = String(opts.max);
    input.step = String(opts.step || 1);
    input.value = String(opts.value);
    input.addEventListener('input', function () {
      const val = parseFloat(input.value);
      out.textContent = formatter(val);
      if (opts.onChange) opts.onChange(val);
    });

    wrap.appendChild(head);
    wrap.appendChild(input);
    if (parent) parent.appendChild(wrap);
    return {
      wrap: wrap,
      input: input,
      output: out,
      setValue: function (v) {
        input.value = String(v);
        out.textContent = formatter(v);
      },
      setRange: function (minV, maxV, stepV) {
        input.min = String(minV);
        input.max = String(maxV);
        if (stepV !== undefined) input.step = String(stepV);
      }
    };
  }

  function setReadouts(container, chips) {
    if (!container) return;
    container.innerHTML = chips.map(function (c) {
      if (c.badge) {
        return '<span class="lab-badge-status is-' + (c.tone || 'info') + '">' + c.badge + '</span>';
      }
      return '<span class="lab-readout-chip"><span class="lab-readout-key">' + c.key + '</span><span class="lab-readout-val">' + c.val + '</span></span>';
    }).join('');
  }

  /* =========================================================================
   * Core Vector & Matrix Primitives
   * ========================================================================= */

  function zeros(n, m) {
    const cols = typeof m === 'number' ? m : n;
    const A = new Array(n);
    for (let i = 0; i < n; i++) A[i] = new Array(cols).fill(0);
    return A;
  }

  function eye(n) {
    const I = zeros(n, n);
    for (let i = 0; i < n; i++) I[i][i] = 1;
    return I;
  }

  function cloneMat(A) {
    return A.map(function (row) { return row.slice(); });
  }

  function transpose(A) {
    const m = A.length;
    const n = A[0].length;
    const T = zeros(n, m);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) T[j][i] = A[i][j];
    }
    return T;
  }

  function matVec(A, x) {
    const m = A.length;
    const n = x.length;
    const y = new Array(m).fill(0);
    for (let i = 0; i < m; i++) {
      let s = 0;
      const row = A[i];
      for (let j = 0; j < n; j++) s += row[j] * x[j];
      y[i] = s;
    }
    return y;
  }

  function matMul(A, B) {
    const m = A.length;
    const k = B.length;
    const n = B[0].length;
    const C = zeros(m, n);
    for (let i = 0; i < m; i++) {
      const ai = A[i];
      const ci = C[i];
      for (let p = 0; p < k; p++) {
        const aip = ai[p];
        if (aip === 0) continue;
        const bp = B[p];
        for (let j = 0; j < n; j++) ci[j] += aip * bp[j];
      }
    }
    return C;
  }

  function dot(a, b) {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += a[i] * b[i];
    return s;
  }

  function norm2(a) {
    return Math.sqrt(dot(a, a));
  }

  function frobeniusNorm(A) {
    let s = 0;
    for (let i = 0; i < A.length; i++) {
      for (let j = 0; j < A[i].length; j++) s += A[i][j] * A[i][j];
    }
    return Math.sqrt(s);
  }

  function solveDenseLU(A, b) {
    const n = b.length;
    const M = cloneMat(A);
    const rhs = b.slice();
    for (let k = 0; k < n; k++) {
      let piv = k;
      let maxV = Math.abs(M[k][k]);
      for (let i = k + 1; i < n; i++) {
        const av = Math.abs(M[i][k]);
        if (av > maxV) { maxV = av; piv = i; }
      }
      if (maxV < 1e-14) return null;
      if (piv !== k) {
        const tmp = M[k]; M[k] = M[piv]; M[piv] = tmp;
        const tb = rhs[k]; rhs[k] = rhs[piv]; rhs[piv] = tb;
      }
      const diag = M[k][k];
      for (let i = k + 1; i < n; i++) {
        const f = M[i][k] / diag;
        if (f === 0) continue;
        M[i][k] = 0;
        for (let j = k + 1; j < n; j++) M[i][j] -= f * M[k][j];
        rhs[i] -= f * rhs[k];
      }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let s = rhs[i];
      for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
      x[i] = s / M[i][i];
    }
    return x;
  }

  function invertDense(A) {
    const n = A.length;
    const inv = zeros(n, n);
    for (let j = 0; j < n; j++) {
      const e = new Array(n).fill(0);
      e[j] = 1;
      const col = solveDenseLU(A, e);
      if (!col) return null;
      for (let i = 0; i < n; i++) inv[i][j] = col[i];
    }
    return inv;
  }

  function conditionNumber1(A) {
    const n = A.length;
    let normA = 0;
    for (let j = 0; j < n; j++) {
      let cs = 0;
      for (let i = 0; i < n; i++) cs += Math.abs(A[i][j]);
      if (cs > normA) normA = cs;
    }
    const inv = invertDense(A);
    if (!inv) return Infinity;
    let normInv = 0;
    for (let j = 0; j < n; j++) {
      let cs = 0;
      for (let i = 0; i < n; i++) cs += Math.abs(inv[i][j]);
      if (cs > normInv) normInv = cs;
    }
    return normA * normInv;
  }

  function isCholeskySPD(A) {
    const n = A.length;
    const L = zeros(n, n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= i; j++) {
        if (Math.abs(A[i][j] - A[j][i]) > 1e-9 * (1 + Math.abs(A[i][j]))) return false;
        let sum = A[i][j];
        for (let k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
        if (i === j) {
          if (sum <= 1e-12) return false;
          L[i][i] = Math.sqrt(sum);
        } else {
          L[i][j] = sum / L[j][j];
        }
      }
    }
    return true;
  }

  function matrixStats(A, tol) {
    const eps = tol || 1e-12;
    const n = A.length;
    let nnz = 0;
    let bw = 0;
    let symNum = 0;
    let normF = 0;
    let diagDom = true;
    for (let i = 0; i < n; i++) {
      let offSum = 0;
      for (let j = 0; j < n; j++) {
        const v = A[i][j];
        normF += v * v;
        const d = v - A[j][i];
        symNum += d * d;
        if (Math.abs(v) > eps) {
          nnz++;
          const dist = Math.abs(i - j);
          if (dist > bw) bw = dist;
          if (i !== j) offSum += Math.abs(v);
        }
      }
      if (Math.abs(A[i][i]) + 1e-11 < offSum) diagDom = false;
    }
    const symRel = normF > 0 ? Math.sqrt(symNum / normF) : 0;
    const isSym = symRel < 1e-9;
    const isSPD = isSym ? isCholeskySPD(A) : false;
    return {
      n: n,
      nnz: nnz,
      density: nnz / (n * n),
      bandwidth: bw,
      symRel: symRel,
      isSymmetric: isSym,
      isSPD: isSPD,
      isDiagDom: diagDom,
      cond1: n <= 40 ? conditionNumber1(A) : NaN
    };
  }

  /* =========================================================================
   * Sparse Storage Formats: COO, CSR (PETSc AIJ), CSC
   * ========================================================================= */

  function denseToSparseFormats(A, tol) {
    const eps = tol || 1e-12;
    const n = A.length;
    const coo = { rows: [], cols: [], vals: [] };
    const csr = { rowPtr: [0], colIdx: [], vals: [] };
    const csc = { colPtr: [0], rowIdx: [], vals: [] };

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = A[i][j];
        if (Math.abs(v) > eps) {
          coo.rows.push(i);
          coo.cols.push(j);
          coo.vals.push(v);
          csr.colIdx.push(j);
          csr.vals.push(v);
        }
      }
      csr.rowPtr.push(csr.colIdx.length);
    }

    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const v = A[i][j];
        if (Math.abs(v) > eps) {
          csc.rowIdx.push(i);
          csc.vals.push(v);
        }
      }
      csc.colPtr.push(csc.rowIdx.length);
    }

    return { n: n, nnz: coo.vals.length, coo: coo, csr: csr, csc: csc };
  }

  /* =========================================================================
   * PDE Discretization Builders (1D & 2D: FDM, FVM, FEM, Stokes Saddle)
   * ========================================================================= */

  function build1DPeriodicAdvection(method, N, cfl, diffNum, opts) {
    const o = opts || {};
    const implicit = Boolean(o.implicit);
    const lumped = Boolean(o.lumped);
    const supg = Boolean(o.supg);
    const nu = cfl;
    const r = diffNum || 0;
    const A = zeros(N, N);
    const B = zeros(N, N);

    if (method === 'fdm' || method === 'fvm') {
      // Uniform periodic mesh: upwind advection + central diffusion
      for (let i = 0; i < N; i++) {
        const im = (i - 1 + N) % N;
        const ip = (i + 1) % N;
        if (!implicit) {
          A[i][i] = 1;
          B[i][i] = 1 - Math.abs(nu) - 2 * r;
          if (nu >= 0) {
            B[i][im] += nu + r;
            B[i][ip] += r;
          } else {
            B[i][ip] += -nu + r;
            B[i][im] += r;
          }
        } else {
          B[i][i] = 1;
          A[i][i] = 1 + Math.abs(nu) + 2 * r;
          if (nu >= 0) {
            A[i][im] -= nu + r;
            A[i][ip] -= r;
          } else {
            A[i][ip] -= -nu + r;
            A[i][im] -= r;
          }
        }
      }
      return { A: A, B: B, M: eye(N), C: null };
    }

    // FEM P1 Galerkin (periodic, uniform h = 1/N)
    const M = zeros(N, N);
    const C = zeros(N, N);
    const K = zeros(N, N);
    for (let i = 0; i < N; i++) {
      const im = (i - 1 + N) % N;
      const ip = (i + 1) % N;
      if (lumped) {
        M[i][i] = 1;
      } else {
        M[i][im] = 1 / 6;
        M[i][i] = 4 / 6;
        M[i][ip] = 1 / 6;
      }
      C[i][im] = -0.5;
      C[i][ip] = 0.5;
      K[i][im] = -1;
      K[i][i] = 2;
      K[i][ip] = -1;
    }

    // SUPG adds tau * c^2 * K = 0.5 * |nu| * K in dimensionless step units
    const rEff = r + (supg ? 0.5 * Math.abs(nu) : 0);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        if (implicit) {
          A[i][j] = M[i][j] + nu * C[i][j] + rEff * K[i][j];
          B[i][j] = M[i][j];
        } else {
          A[i][j] = M[i][j];
          B[i][j] = M[i][j] - nu * C[i][j] - rEff * K[i][j];
        }
      }
    }
    return { A: A, B: B, M: M, C: C, K: K };
  }

  function build2DGridMatrix(kind, m, peX, peY) {
    const N = m * m;
    const A = zeros(N, N);
    const h = 1 / (m + 1);
    const idx = function (ix, iy) { return iy * m + ix; };

    if (kind === 'fdm' || kind === 'fvm') {
      const bx = peX || 0;
      const by = peY || 0;
      for (let iy = 0; iy < m; iy++) {
        for (let ix = 0; ix < m; ix++) {
          const p = idx(ix, iy);
          // Diffusion: -Laplacian * h^2 => 4 on diag, -1 neighbors
          // Upwind convection: (bx * h) * (u_i - u_{i-1}) for bx > 0
          const cx = Math.abs(bx) * h;
          const cy = Math.abs(by) * h;
          A[p][p] = 4 + cx + cy;
          if (ix > 0) A[p][idx(ix - 1, iy)] = -1 - (bx > 0 ? cx : 0);
          if (ix < m - 1) A[p][idx(ix + 1, iy)] = -1 - (bx < 0 ? cx : 0);
          if (iy > 0) A[p][idx(ix, iy - 1)] = -1 - (by > 0 ? cy : 0);
          if (iy < m - 1) A[p][idx(ix, iy + 1)] = -1 - (by < 0 ? cy : 0);
        }
      }
      return A;
    }

    if (kind === 'fem-q1') {
      // Exact Q1 bilinear element matrices on square [0, h]^2:
      // Local ordering: 0:(0,0), 1:(1,0), 2:(1,1), 3:(0,1)
      const Ke = [
        [ 2 / 3, -1 / 6, -1 / 3, -1 / 6],
        [-1 / 6,  2 / 3, -1 / 6, -1 / 3],
        [-1 / 3, -1 / 6,  2 / 3, -1 / 6],
        [-1 / 6, -1 / 3, -1 / 6,  2 / 3]
      ];
      // Convection int N_i * dN_j/dx dOmega (multiplied by h)
      const Cxe = [
        [-1 / 6,  1 / 6,  1 / 12, -1 / 12],
        [-1 / 6,  1 / 6,  1 / 12, -1 / 12],
        [-1 / 12, 1 / 12, 1 / 6,  -1 / 6],
        [-1 / 12, 1 / 12, 1 / 6,  -1 / 6]
      ];
      const Cye = [
        [-1 / 6, -1 / 12, 1 / 12, 1 / 6],
        [-1 / 12, -1 / 6, 1 / 6,  1 / 12],
        [-1 / 12, -1 / 6, 1 / 6,  1 / 12],
        [-1 / 6, -1 / 12, 1 / 12, 1 / 6]
      ];
      const bx = (peX || 0) * h;
      const by = (peY || 0) * h;
      const nEl = m + 1;
      for (let ey = 0; ey < nEl; ey++) {
        for (let ex = 0; ex < nEl; ex++) {
          const nodes = [
            [ex, ey], [ex + 1, ey], [ex + 1, ey + 1], [ex, ey + 1]
          ];
          const gIds = nodes.map(function (pt) {
            const gx = pt[0] - 1;
            const gy = pt[1] - 1;
            return (gx >= 0 && gx < m && gy >= 0 && gy < m) ? idx(gx, gy) : -1;
          });
          for (let a = 0; a < 4; a++) {
            if (gIds[a] < 0) continue;
            for (let b = 0; b < 4; b++) {
              if (gIds[b] < 0) continue;
              A[gIds[a]][gIds[b]] += Ke[a][b] + bx * Cxe[a][b] + by * Cye[a][b];
            }
          }
        }
      }
      // Scale to comparable O(4) diagonal scale
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) A[i][j] *= 1.5;
      }
      return A;
    }

    // Symmetric indefinite Stokes saddle-point matrix [[K, B^T], [B, 0]]
    const nv = m * m;
    const np = Math.max(2, Math.floor(nv / 3));
    const tot = nv + np;
    const S = zeros(tot, tot);
    const K = build2DGridMatrix('fdm', m, 0, 0);
    for (let i = 0; i < nv; i++) {
      for (let j = 0; j < nv; j++) S[i][j] = K[i][j];
    }
    for (let p = 0; p < np; p++) {
      const base = Math.min(nv - 3, p * 3);
      S[nv + p][base] = 1.0;
      S[base][nv + p] = 1.0;
      S[nv + p][base + 1] = -1.0;
      S[base + 1][nv + p] = -1.0;
      if (base + 2 < nv) {
        S[nv + p][base + 2] = 0.5;
        S[base + 2][nv + p] = 0.5;
      }
    }
    return S;
  }

  /* =========================================================================
   * Instrumented Direct Factorizations: LU, Cholesky, Householder/Givens QR
   * ========================================================================= */

  function luTrace(A, usePivoting) {
    const n = A.length;
    const eps = 1e-12;
    const U = cloneMat(A);
    const L = eye(n);
    const perm = [];
    for (let i = 0; i < n; i++) perm.push(i);

    const origMask = zeros(n, n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) origMask[i][j] = Math.abs(A[i][j]) > eps ? 1 : 0;
    }

    const steps = [];
    let flops = 0;
    const fillMask = zeros(n, n);

    steps.push({
      k: -1,
      L: cloneMat(L),
      U: cloneMat(U),
      perm: perm.slice(),
      fillMask: cloneMat(fillMask),
      pivRow: -1,
      swapped: false,
      flops: 0,
      newFills: 0,
      failed: false
    });

    for (let k = 0; k < n; k++) {
      let piv = k;
      if (usePivoting) {
        let maxV = Math.abs(U[k][k]);
        for (let i = k + 1; i < n; i++) {
          if (Math.abs(U[i][k]) > maxV) { maxV = Math.abs(U[i][k]); piv = i; }
        }
      }
      let swapped = false;
      if (piv !== k) {
        swapped = true;
        const tu = U[k]; U[k] = U[piv]; U[piv] = tu;
        const tp = perm[k]; perm[k] = perm[piv]; perm[piv] = tp;
        const tm = origMask[k]; origMask[k] = origMask[piv]; origMask[piv] = tm;
        const tf = fillMask[k]; fillMask[k] = fillMask[piv]; fillMask[piv] = tf;
        for (let j = 0; j < k; j++) {
          const tl = L[k][j]; L[k][j] = L[piv][j]; L[piv][j] = tl;
        }
      }
      if (Math.abs(U[k][k]) < 1e-12) {
        steps.push({
          k: k, L: cloneMat(L), U: cloneMat(U), perm: perm.slice(),
          fillMask: cloneMat(fillMask), pivRow: piv, swapped: swapped,
          flops: flops, newFills: 0, failed: true
        });
        break;
      }
      let newFills = 0;
      for (let i = k + 1; i < n; i++) {
        const mult = U[i][k] / U[k][k];
        if (Math.abs(mult) > eps) {
          L[i][k] = mult;
          if (!origMask[i][k] && !fillMask[i][k]) { fillMask[i][k] = 1; newFills++; }
          flops++;
          U[i][k] = 0;
          for (let j = k + 1; j < n; j++) {
            const before = Math.abs(U[i][j]) > eps;
            U[i][j] -= mult * U[k][j];
            flops += 2;
            if (!before && Math.abs(U[i][j]) > eps && !origMask[i][j] && !fillMask[i][j]) {
              fillMask[i][j] = 1;
              newFills++;
            }
          }
        } else {
          U[i][k] = 0;
        }
      }
      steps.push({
        k: k,
        L: cloneMat(L),
        U: cloneMat(U),
        perm: perm.slice(),
        fillMask: cloneMat(fillMask),
        pivRow: piv,
        swapped: swapped,
        flops: flops,
        newFills: newFills,
        failed: false
      });
    }
    return steps;
  }

  function choleskyTrace(A) {
    const n = A.length;
    const eps = 1e-12;
    const L = zeros(n, n);
    const origMask = zeros(n, n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) origMask[i][j] = Math.abs(A[i][j]) > eps ? 1 : 0;
    }
    const fillMask = zeros(n, n);
    const steps = [];
    let flops = 0;

    steps.push({ k: -1, L: cloneMat(L), fillMask: cloneMat(fillMask), flops: 0, failed: false, reason: '' });

    for (let k = 0; k < n; k++) {
      let s = A[k][k];
      for (let p = 0; p < k; p++) { s -= L[k][p] * L[k][p]; flops += 2; }
      if (s <= 1e-12) {
        steps.push({
          k: k, L: cloneMat(L), fillMask: cloneMat(fillMask), flops: flops,
          failed: true, reason: 'Non-positive pivot d_' + (k + 1) + ' = ' + fmt(s, 3)
        });
        return steps;
      }
      L[k][k] = Math.sqrt(s);
      flops++;
      for (let i = k + 1; i < n; i++) {
        let off = A[i][k];
        for (let p = 0; p < k; p++) { off -= L[i][p] * L[k][p]; flops += 2; }
        L[i][k] = off / L[k][k];
        flops++;
        if (Math.abs(L[i][k]) > eps && !origMask[i][k]) fillMask[i][k] = 1;
      }
      steps.push({ k: k, L: cloneMat(L), fillMask: cloneMat(fillMask), flops: flops, failed: false, reason: '' });
    }
    return steps;
  }

  function qrHouseholderTrace(A) {
    const m = A.length;
    const n = A[0].length;
    const R = cloneMat(A);
    const Q = eye(m);
    const steps = [{ k: -1, Q: cloneMat(Q), R: cloneMat(R), activeCol: -1, orthoErr: 0 }];

    for (let k = 0; k < Math.min(m - 1, n); k++) {
      let normX = 0;
      for (let i = k; i < m; i++) normX += R[i][k] * R[i][k];
      normX = Math.sqrt(normX);
      if (normX < 1e-14) continue;
      const sign = R[k][k] >= 0 ? 1 : -1;
      const v = new Array(m).fill(0);
      v[k] = R[k][k] + sign * normX;
      for (let i = k + 1; i < m; i++) v[i] = R[i][k];
      const vNorm2 = dot(v, v);
      if (vNorm2 < 1e-24) continue;
      const beta = 2 / vNorm2;

      // Apply H = I - beta v v^T to R from left
      for (let j = k; j < n; j++) {
        let dotCol = 0;
        for (let i = k; i < m; i++) dotCol += v[i] * R[i][j];
        for (let i = k; i < m; i++) R[i][j] -= beta * v[i] * dotCol;
      }
      for (let i = k + 1; i < m; i++) R[i][k] = 0;

      // Accumulate Q <- Q H
      for (let i = 0; i < m; i++) {
        let dotRow = 0;
        for (let j = k; j < m; j++) dotRow += Q[i][j] * v[j];
        for (let j = k; j < m; j++) Q[i][j] -= beta * dotRow * v[j];
      }

      const QtQ = matMul(transpose(Q), Q);
      for (let i = 0; i < m; i++) QtQ[i][i] -= 1;
      steps.push({ k: k, Q: cloneMat(Q), R: cloneMat(R), activeCol: k, orthoErr: frobeniusNorm(QtQ) });
    }
    return steps;
  }

  function qrGivensTrace(A) {
    const m = A.length;
    const n = A[0].length;
    const R = cloneMat(A);
    const Q = eye(m);
    const steps = [{ k: -1, Q: cloneMat(Q), R: cloneMat(R), pair: null, orthoErr: 0 }];

    let stepIdx = 0;
    for (let j = 0; j < n; j++) {
      for (let i = m - 1; i > j; i--) {
        const a = R[i - 1][j];
        const b = R[i][j];
        if (Math.abs(b) < 1e-13) continue;
        const r = Math.hypot(a, b);
        const c = a / r;
        const s = -b / r;
        for (let col = j; col < n; col++) {
          const t1 = c * R[i - 1][col] - s * R[i][col];
          const t2 = s * R[i - 1][col] + c * R[i][col];
          R[i - 1][col] = t1;
          R[i][col] = t2;
        }
        R[i][j] = 0;
        for (let row = 0; row < m; row++) {
          const t1 = c * Q[row][i - 1] - s * Q[row][i];
          const t2 = s * Q[row][i - 1] + c * Q[row][i];
          Q[row][i - 1] = t1;
          Q[row][i] = t2;
        }
        const QtQ = matMul(transpose(Q), Q);
        for (let d = 0; d < m; d++) QtQ[d][d] -= 1;
        steps.push({ k: stepIdx++, Q: cloneMat(Q), R: cloneMat(R), pair: [i - 1, i, j], orthoErr: frobeniusNorm(QtQ) });
      }
    }
    return steps;
  }

  function orthogonalityLossBenchmark(n, logKappa) {
    // Construct well-defined deterministic matrix with condition number 10^logKappa
    // Using orthogonal DCT-like U and V, singular values 10^(-logKappa * i/(n-1))
    const U = zeros(n, n);
    const V = zeros(n, n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const scale = j === 0 ? Math.sqrt(1 / n) : Math.sqrt(2 / n);
        U[i][j] = scale * Math.cos(Math.PI * (i + 0.5) * j / n);
        V[i][j] = scale * Math.cos(Math.PI * (i + 0.5) * ((j + 2) % n) / n);
      }
    }
    const A = zeros(n, n);
    for (let p = 0; p < n; p++) {
      const s = Math.pow(10, -logKappa * (p / Math.max(1, n - 1)));
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) A[i][j] += U[i][p] * s * V[j][p];
      }
    }

    function errQtQ(Q) {
      const M = matMul(transpose(Q), Q);
      for (let i = 0; i < n; i++) M[i][i] -= 1;
      return Math.max(1e-16, frobeniusNorm(M));
    }

    // Classical Gram-Schmidt (CGS)
    const Qcgs = zeros(n, n);
    for (let j = 0; j < n; j++) {
      const v = new Array(n);
      for (let i = 0; i < n; i++) v[i] = A[i][j];
      const w = v.slice();
      for (let k = 0; k < j; k++) {
        let rkj = 0;
        for (let i = 0; i < n; i++) rkj += Qcgs[i][k] * v[i];
        for (let i = 0; i < n; i++) w[i] -= rkj * Qcgs[i][k];
      }
      const nw = norm2(w) || 1;
      for (let i = 0; i < n; i++) Qcgs[i][j] = w[i] / nw;
    }

    // Modified Gram-Schmidt (MGS)
    const Qmgs = zeros(n, n);
    for (let j = 0; j < n; j++) {
      const w = new Array(n);
      for (let i = 0; i < n; i++) w[i] = A[i][j];
      for (let k = 0; k < j; k++) {
        let rkj = 0;
        for (let i = 0; i < n; i++) rkj += Qmgs[i][k] * w[i];
        for (let i = 0; i < n; i++) w[i] -= rkj * Qmgs[i][k];
      }
      const nw = norm2(w) || 1;
      for (let i = 0; i < n; i++) Qmgs[i][j] = w[i] / nw;
    }

    // Householder QR
    const hSteps = qrHouseholderTrace(A);
    const Qhh = hSteps[hSteps.length - 1].Q;

    return {
      cgs: errQtQ(Qcgs),
      mgs: errQtQ(Qmgs),
      hh: errQtQ(Qhh)
    };
  }

  /* =========================================================================
   * Graph Reorderings (Natural, RCM, Min-Degree/AMD, Nested Dissection) & Fill
   * ========================================================================= */

  function adjacencyFromMatrix(A) {
    const n = A.length;
    const adj = new Array(n);
    for (let i = 0; i < n; i++) {
      const s = new Set();
      for (let j = 0; j < n; j++) {
        if (i !== j && (Math.abs(A[i][j]) > 1e-12 || Math.abs(A[j][i]) > 1e-12)) s.add(j);
      }
      adj[i] = Array.from(s);
    }
    return adj;
  }

  function rcmOrdering(A) {
    const n = A.length;
    const adj = adjacencyFromMatrix(A);
    const visited = new Array(n).fill(false);
    const order = [];

    function bfsLevels(start) {
      const dist = new Array(n).fill(-1);
      const q = [start];
      dist[start] = 0;
      let maxD = 0;
      let farthest = start;
      for (let head = 0; head < q.length; head++) {
        const u = q[head];
        const nbrs = adj[u];
        for (let k = 0; k < nbrs.length; k++) {
          const v = nbrs[k];
          if (dist[v] === -1) {
            dist[v] = dist[u] + 1;
            q.push(v);
            if (dist[v] > maxD || (dist[v] === maxD && adj[v].length < adj[farthest].length)) {
              maxD = dist[v];
              farthest = v;
            }
          }
        }
      }
      return { farthest: farthest, depth: maxD };
    }

    for (let startSeed = 0; startSeed < n; startSeed++) {
      if (visited[startSeed]) continue;
      // Pseudo-peripheral node search
      let cur = startSeed;
      for (let it = 0; it < 4; it++) {
        const res = bfsLevels(cur);
        if (res.farthest === cur) break;
        cur = res.farthest;
      }
      const comp = [];
      const q = [cur];
      visited[cur] = true;
      for (let head = 0; head < q.length; head++) {
        const u = q[head];
        comp.push(u);
        const nbrs = adj[u].filter(function (v) { return !visited[v]; });
        nbrs.sort(function (a, b) { return adj[a].length - adj[b].length; });
        for (let k = 0; k < nbrs.length; k++) {
          if (!visited[nbrs[k]]) {
            visited[nbrs[k]] = true;
            q.push(nbrs[k]);
          }
        }
      }
      comp.reverse();
      for (let k = 0; k < comp.length; k++) order.push(comp[k]);
    }
    return order;
  }

  function minDegreeOrdering(A) {
    const n = A.length;
    const adj = adjacencyFromMatrix(A).map(function (arr) { return new Set(arr); });
    const alive = new Array(n).fill(true);
    const order = [];

    for (let step = 0; step < n; step++) {
      let best = -1;
      let bestDeg = Infinity;
      for (let i = 0; i < n; i++) {
        if (!alive[i]) continue;
        const d = adj[i].size;
        if (d < bestDeg) { bestDeg = d; best = i; }
      }
      alive[best] = false;
      order.push(best);
      const nbrs = Array.from(adj[best]);
      for (let a = 0; a < nbrs.length; a++) {
        const u = nbrs[a];
        adj[u].delete(best);
        for (let b = a + 1; b < nbrs.length; b++) {
          const v = nbrs[b];
          adj[u].add(v);
          adj[v].add(u);
        }
      }
      adj[best].clear();
    }
    return order;
  }

  function nestedDissectionOrdering(m) {
    const order = [];
    const levels = new Array(m * m).fill(0);
    function recurse(x0, x1, y0, y1, depth) {
      const w = x1 - x0;
      const h = y1 - y0;
      if (w <= 0 || h <= 0) return;
      if (w <= 2 && h <= 2) {
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const id = y * m + x;
            levels[id] = depth;
            order.push(id);
          }
        }
        return;
      }
      if (w >= h) {
        const xm = Math.floor((x0 + x1) / 2);
        recurse(x0, xm, y0, y1, depth + 1);
        recurse(xm + 1, x1, y0, y1, depth + 1);
        for (let y = y0; y < y1; y++) {
          const id = y * m + xm;
          levels[id] = depth;
          order.push(id);
        }
      } else {
        const ym = Math.floor((y0 + y1) / 2);
        recurse(x0, x1, y0, ym, depth + 1);
        recurse(x0, x1, ym + 1, y1, depth + 1);
        for (let x = x0; x < x1; x++) {
          const id = ym * m + x;
          levels[id] = depth;
          order.push(id);
        }
      }
    }
    recurse(0, m, 0, m, 0);
    return { perm: order, levels: levels };
  }

  function permuteSymmetric(A, perm) {
    const n = perm.length;
    const P = zeros(n, n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        P[i][j] = A[perm[i]][perm[j]];
      }
    }
    return P;
  }

  function symbolicFactorFill(A) {
    const n = A.length;
    const orig = zeros(n, n);
    const pat = zeros(n, n);
    let nnzA = 0;
    let bw = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (Math.abs(A[i][j]) > 1e-12 || i === j) {
          orig[i][j] = 1;
          pat[i][j] = 1;
          if (Math.abs(A[i][j]) > 1e-12) {
            nnzA++;
            if (Math.abs(i - j) > bw) bw = Math.abs(i - j);
          }
        }
      }
    }
    let flops = 0;
    for (let k = 0; k < n; k++) {
      const rowCols = [];
      for (let j = k + 1; j < n; j++) if (pat[k][j]) rowCols.push(j);
      for (let i = k + 1; i < n; i++) {
        if (!pat[i][k]) continue;
        flops += 1 + 2 * rowCols.length;
        for (let c = 0; c < rowCols.length; c++) {
          pat[i][rowCols[c]] = 1;
        }
      }
    }
    let nnzLU = 0;
    let fillCount = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (pat[i][j]) {
          nnzLU++;
          if (!orig[i][j]) fillCount++;
        }
      }
    }
    return { orig: orig, pat: pat, nnzA: nnzA, nnzLU: nnzLU, fillCount: fillCount, bandwidth: bw, flops: flops };
  }

  /* =========================================================================
   * Real Eigenvalue Solver (Hessenberg Reduction + Shifted QR)
   * ========================================================================= */

  function computeEigenvaluesQR(A, maxIter) {
    const n = A.length;
    const H = cloneMat(A);

    // Householder reduction to upper Hessenberg
    for (let k = 0; k < n - 2; k++) {
      let normX = 0;
      for (let i = k + 1; i < n; i++) normX += H[i][k] * H[i][k];
      normX = Math.sqrt(normX);
      if (normX < 1e-14) continue;
      const sign = H[k + 1][k] >= 0 ? 1 : -1;
      const v = new Array(n).fill(0);
      v[k + 1] = H[k + 1][k] + sign * normX;
      for (let i = k + 2; i < n; i++) v[i] = H[i][k];
      const beta = 2 / dot(v, v);

      for (let j = k; j < n; j++) {
        let s = 0;
        for (let i = k + 1; i < n; i++) s += v[i] * H[i][j];
        for (let i = k + 1; i < n; i++) H[i][j] -= beta * v[i] * s;
      }
      for (let i = 0; i < n; i++) {
        let s = 0;
        for (let j = k + 1; j < n; j++) s += H[i][j] * v[j];
        for (let j = k + 1; j < n; j++) H[i][j] -= beta * s * v[j];
      }
    }

    // Practical shifted QR with Givens on Hessenberg blocks
    const eigs = [];
    let m = n;
    let iter = 0;
    const limit = maxIter || 600;

    while (m > 0 && iter < limit) {
      if (m === 1) {
        eigs.push({ re: H[0][0], im: 0 });
        break;
      }
      // Check deflation at bottom
      const tol = 1e-10 * (Math.abs(H[m - 2][m - 2]) + Math.abs(H[m - 1][m - 1]) + 1e-12);
      if (Math.abs(H[m - 1][m - 2]) <= tol) {
        eigs.push({ re: H[m - 1][m - 1], im: 0 });
        m--;
        continue;
      }
      // Check 2x2 complex block deflation
      if (m === 2 || Math.abs(H[m - 2][m - 3]) <= 1e-10 * (Math.abs(H[m - 3][m - 3]) + Math.abs(H[m - 2][m - 2]) + 1e-12)) {
        const a = H[m - 2][m - 2];
        const b = H[m - 2][m - 1];
        const c = H[m - 1][m - 2];
        const d = H[m - 1][m - 1];
        const tr = a + d;
        const det = a * d - b * c;
        const disc = tr * tr - 4 * det;
        if (disc < 0) {
          const im = Math.sqrt(-disc) / 2;
          eigs.push({ re: tr / 2, im: im });
          eigs.push({ re: tr / 2, im: -im });
          m -= 2;
          continue;
        }
        if (m === 2) {
          const sd = Math.sqrt(disc) / 2;
          eigs.push({ re: tr / 2 + sd, im: 0 });
          eigs.push({ re: tr / 2 - sd, im: 0 });
          break;
        }
      }

      // Wilkinson shift (or small exceptional shift every 25 steps)
      let mu = H[m - 1][m - 1];
      if (iter % 25 === 24) {
        mu = H[m - 1][m - 1] + 0.75 * Math.abs(H[m - 1][m - 2]);
      } else {
        const a = H[m - 2][m - 2];
        const b = H[m - 2][m - 1];
        const c = H[m - 1][m - 2];
        const d = H[m - 1][m - 1];
        const tr = a + d;
        const disc = tr * tr - 4 * (a * d - b * c);
        if (disc >= 0) {
          const l1 = 0.5 * (tr + Math.sqrt(disc));
          const l2 = 0.5 * (tr - Math.sqrt(disc));
          mu = Math.abs(l1 - d) < Math.abs(l2 - d) ? l1 : l2;
        }
      }

      // Shifted QR step on H[0..m-1][0..m-1] via Givens
      for (let i = 0; i < m; i++) H[i][i] -= mu;
      const cs = new Array(m - 1);
      const sn = new Array(m - 1);
      for (let k = 0; k < m - 1; k++) {
        const x = H[k][k];
        const y = H[k + 1][k];
        const r = Math.hypot(x, y) || 1;
        const c = x / r;
        const s = -y / r;
        cs[k] = c;
        sn[k] = s;
        for (let j = k; j < m; j++) {
          const t1 = c * H[k][j] - s * H[k + 1][j];
          const t2 = s * H[k][j] + c * H[k + 1][j];
          H[k][j] = t1;
          H[k + 1][j] = t2;
        }
      }
      for (let k = 0; k < m - 1; k++) {
        const c = cs[k];
        const s = sn[k];
        const rowLim = Math.min(m, k + 3);
        for (let i = 0; i < rowLim; i++) {
          const t1 = c * H[i][k] - s * H[i][k + 1];
          const t2 = s * H[i][k] + c * H[i][k + 1];
          H[i][k] = t1;
          H[i][k + 1] = t2;
        }
      }
      for (let i = 0; i < m; i++) H[i][i] += mu;
      iter++;
    }

    // Collect any remaining diagonal entries if maxIter hit
    while (eigs.length < n && m > 0) {
      eigs.push({ re: H[m - 1][m - 1], im: 0 });
      m--;
    }
    return eigs;
  }

  /* =========================================================================
   * Preconditioners (None, Jacobi, SSOR, ILU(0), ILU(1), 2-Grid MG, Direct)
   * ========================================================================= */

  function solveLowerUnit(L, b) {
    const n = b.length;
    const y = b.slice();
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++) y[i] -= L[i][j] * y[j];
    }
    return y;
  }

  function solveLowerGeneral(L, b) {
    const n = b.length;
    const y = b.slice();
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++) y[i] -= L[i][j] * y[j];
      y[i] /= (Math.abs(L[i][i]) > 1e-14 ? L[i][i] : 1);
    }
    return y;
  }

  function solveUpperGeneral(U, b) {
    const n = b.length;
    const x = b.slice();
    for (let i = n - 1; i >= 0; i--) {
      for (let j = i + 1; j < n; j++) x[i] -= U[i][j] * x[j];
      x[i] /= (Math.abs(U[i][i]) > 1e-14 ? U[i][i] : 1);
    }
    return x;
  }

  function buildILU(A, level) {
    const n = A.length;
    const eps = 1e-12;
    const lev = zeros(n, n);
    const M = cloneMat(A);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        lev[i][j] = (Math.abs(A[i][j]) > eps || i === j) ? 0 : 99;
      }
    }
    for (let i = 1; i < n; i++) {
      for (let k = 0; k < i; k++) {
        if (lev[i][k] > level) continue;
        const piv = Math.abs(M[k][k]) > 1e-12 ? M[k][k] : (M[k][k] >= 0 ? 1e-12 : -1e-12);
        M[i][k] = M[i][k] / piv;
        for (let j = k + 1; j < n; j++) {
          const newLev = lev[i][k] + lev[k][j] + 1;
          if (newLev <= level || lev[i][j] <= level) {
            M[i][j] -= M[i][k] * M[k][j];
            if (newLev < lev[i][j]) lev[i][j] = newLev;
          }
        }
      }
    }
    const L = eye(n);
    const U = zeros(n, n);
    let nnz = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (lev[i][j] <= level) {
          if (i > j) L[i][j] = M[i][j];
          else U[i][j] = M[i][j];
          if (Math.abs(M[i][j]) > eps) nnz++;
        }
      }
    }
    return {
      nnz: nnz,
      apply: function (r) { return solveUpperGeneral(U, solveLowerUnit(L, r)); }
    };
  }

  function buildTwoGridMG(A) {
    const n = A.length;
    const nc = Math.max(2, Math.floor(n / 2));
    // Geometric/algebraic full-weighting prolongation P (n x nc)
    const P = zeros(n, nc);
    for (let j = 0; j < nc; j++) {
      const center = Math.min(n - 1, Math.round((j + 0.5) * (n / nc) - 0.5));
      P[center][j] = 1.0;
      if (center > 0) P[center - 1][j] = 0.5;
      if (center < n - 1) P[center + 1][j] = 0.5;
    }
    // Normalize rows of P
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < nc; j++) s += P[i][j];
      if (s > 0) for (let j = 0; j < nc; j++) P[i][j] /= s;
    }
    const R = transpose(P);
    const Ac = matMul(matMul(R, A), P);
    const diagInv = A.map(function (row, i) { return Math.abs(row[i]) > 1e-12 ? 1 / row[i] : 1; });

    function smooth(u, rhs, steps) {
      let cur = u.slice();
      const omega = 0.67;
      for (let s = 0; s < steps; s++) {
        const Au = matVec(A, cur);
        const next = new Array(n);
        for (let i = 0; i < n; i++) next[i] = cur[i] + omega * diagInv[i] * (rhs[i] - Au[i]);
        cur = next;
      }
      return cur;
    }

    return {
      apply: function (rhs) {
        let u = smooth(new Array(n).fill(0), rhs, 2);
        const Au = matVec(A, u);
        const res = rhs.map(function (v, i) { return v - Au[i]; });
        const rc = matVec(R, res);
        const ec = solveDenseLU(Ac, rc) || new Array(nc).fill(0);
        const ef = matVec(P, ec);
        for (let i = 0; i < n; i++) u[i] += ef[i];
        return smooth(u, rhs, 2);
      }
    };
  }

  function buildPreconditioner(A, pcType) {
    const n = A.length;
    if (pcType === 'none') {
      return { ok: true, apply: function (r) { return r.slice(); } };
    }
    if (pcType === 'jacobi') {
      const invD = A.map(function (row, i) { return Math.abs(row[i]) > 1e-12 ? 1 / row[i] : 1; });
      return {
        ok: true,
        apply: function (r) { return r.map(function (v, i) { return v * invD[i]; }); }
      };
    }
    if (pcType === 'sor') {
      // Symmetric Gauss-Seidel (SSOR, omega=1)
      const omega = 1.1;
      return {
        ok: true,
        apply: function (r) {
          const y = new Array(n).fill(0);
          for (let i = 0; i < n; i++) {
            let s = r[i];
            for (let j = 0; j < i; j++) s -= A[i][j] * y[j];
            const d = Math.abs(A[i][i]) > 1e-12 ? A[i][i] : 1;
            y[i] = omega * s / d;
          }
          const x = y.slice();
          for (let i = n - 1; i >= 0; i--) {
            let s = r[i];
            for (let j = 0; j < i; j++) s -= A[i][j] * y[j];
            for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
            const d = Math.abs(A[i][i]) > 1e-12 ? A[i][i] : 1;
            x[i] = omega * s / d;
          }
          return x;
        }
      };
    }
    if (pcType === 'ilu' || pcType === 'ilu0') {
      const ilu = buildILU(A, 0);
      return { ok: true, nnz: ilu.nnz, apply: ilu.apply };
    }
    if (pcType === 'ilu1') {
      const ilu = buildILU(A, 1);
      return { ok: true, nnz: ilu.nnz, apply: ilu.apply };
    }
    if (pcType === 'gamg') {
      const mg = buildTwoGridMG(A);
      return { ok: true, apply: mg.apply };
    }
    if (pcType === 'lu') {
      const test = solveDenseLU(A, new Array(n).fill(1));
      if (!test) return { ok: false, reason: 'Zero pivot in LU factorization' };
      return {
        ok: true,
        apply: function (r) { return solveDenseLU(A, r) || r.slice(); }
      };
    }
    if (pcType === 'cholesky') {
      const tr = choleskyTrace(A);
      const last = tr[tr.length - 1];
      const stats = matrixStats(A);
      if (!stats.isSymmetric || last.failed) {
        return {
          ok: false,
          reason: !stats.isSymmetric ? 'MAT_FACTOR_CHOLESKY: A is non-symmetric' : 'MAT_FACTOR_CHOLESKY: ' + last.reason
        };
      }
      const L = last.L;
      const LT = transpose(L);
      return {
        ok: true,
        apply: function (r) { return solveUpperGeneral(LT, solveLowerGeneral(L, r)); }
      };
    }
    if (pcType === 'qr') {
      const tr = qrHouseholderTrace(A);
      const last = tr[tr.length - 1];
      const QT = transpose(last.Q);
      const R = last.R;
      return {
        ok: true,
        apply: function (r) { return solveUpperGeneral(R, matVec(QT, r)); }
      };
    }
    return { ok: true, apply: function (r) { return r.slice(); } };
  }

  /* =========================================================================
   * Real Iterative Solvers: CG, GMRES(m), BiCGSTAB, MINRES, Preonly
   * ========================================================================= */

  function solveKSP(A, b, kspType, pcType, opts) {
    const o = opts || {};
    const maxIter = o.maxIter || 60;
    const tol = o.tol || 1e-8;
    const restart = o.restart || 20;
    const n = b.length;
    const pc = buildPreconditioner(A, pcType || 'none');
    if (!pc.ok) {
      return { converged: false, reason: pc.reason, iters: 0, history: [1], x: new Array(n).fill(0) };
    }

    const normB = norm2(b) || 1;
    const x = new Array(n).fill(0);

    if (kspType === 'preonly') {
      const sol = pc.apply(b);
      const r = b.map(function (v, i) { return v - matVec(A, sol)[i]; });
      const rel = norm2(r) / normB;
      return {
        converged: rel < 1e-6,
        reason: rel < 1e-6 ? 'KSP_CONVERGED_ITS (Direct)' : 'PC_NOT_EXACT (Use iterative KSP)',
        iters: 1,
        history: [1, Math.max(1e-16, rel)],
        x: sol
      };
    }

    const stats = matrixStats(A);

    if (kspType === 'cg') {
      if (!stats.isSymmetric && !o.allowBrokenCG) {
        // Still run a few steps to show real divergence/stagnation if requested, or flag!
      }
      let r = b.slice();
      let z = pc.apply(r);
      let p = z.slice();
      let rz = dot(r, z);
      const hist = [1];
      let reason = 'KSP_DIVERGED_ITS';
      for (let k = 0; k < maxIter; k++) {
        const Ap = matVec(A, p);
        const pAp = dot(p, Ap);
        if (pAp <= 1e-15 || !isFinite(pAp)) {
          reason = !stats.isSymmetric ? 'KSP_DIVERGED_NONSYMMETRIC' : 'KSP_DIVERGED_INDEFINITE_MAT';
          hist.push(Math.min(1e3, hist[hist.length - 1] * 2.5));
          return { converged: false, reason: reason, iters: k + 1, history: hist, x: x };
        }
        const alpha = rz / pAp;
        for (let i = 0; i < n; i++) {
          x[i] += alpha * p[i];
          r[i] -= alpha * Ap[i];
        }
        const rel = norm2(r) / normB;
        hist.push(Math.max(1e-16, Math.min(1e4, rel)));
        if (rel < tol) {
          return { converged: true, reason: 'KSP_CONVERGED_RTOL', iters: k + 1, history: hist, x: x };
        }
        if (rel > 1e3 || !isFinite(rel)) {
          return {
            converged: false,
            reason: !stats.isSymmetric ? 'KSP_DIVERGED_NONSYMMETRIC' : 'KSP_DIVERGED_INDEFINITE_MAT',
            iters: k + 1, history: hist, x: x
          };
        }
        z = pc.apply(r);
        const rzNew = dot(r, z);
        if (rzNew <= 1e-24 && rel > tol) {
          return { converged: false, reason: 'KSP_DIVERGED_INDEFINITE_PC', iters: k + 1, history: hist, x: x };
        }
        const beta = rzNew / rz;
        for (let i = 0; i < n; i++) p[i] = z[i] + beta * p[i];
        rz = rzNew;
      }
      return {
        converged: false,
        reason: !stats.isSymmetric ? 'KSP_DIVERGED_NONSYMMETRIC' : reason,
        iters: maxIter, history: hist, x: x
      };
    }

    if (kspType === 'gmres') {
      // Right-preconditioned GMRES(restart) so residual norm is the true ||b - A x||
      const hist = [1];
      let totalIters = 0;
      let r = b.slice();
      while (totalIters < maxIter) {
        const beta = norm2(r);
        if (beta / normB < tol) {
          return { converged: true, reason: 'KSP_CONVERGED_RTOL', iters: totalIters, history: hist, x: x };
        }
        const m = Math.min(restart, maxIter - totalIters, n);
        const V = [r.map(function (v) { return v / beta; })];
        const Z = [];
        const H = zeros(m + 1, m);
        const cs = new Array(m).fill(0);
        const sn = new Array(m).fill(0);
        const g = new Array(m + 1).fill(0);
        g[0] = beta;

        let jEnd = 0;
        for (let j = 0; j < m; j++) {
          const zj = pc.apply(V[j]);
          Z.push(zj);
          const w = matVec(A, zj);
          for (let i = 0; i <= j; i++) {
            const hij = dot(w, V[i]);
            H[i][j] = hij;
            for (let q = 0; q < n; q++) w[q] -= hij * V[i][q];
          }
          const hNext = norm2(w);
          H[j + 1][j] = hNext;
          if (hNext > 1e-14) {
            V.push(w.map(function (v) { return v / hNext; }));
          } else {
            V.push(new Array(n).fill(0));
          }
          // Apply previous Givens rotations
          for (let i = 0; i < j; i++) {
            const temp = cs[i] * H[i][j] + sn[i] * H[i + 1][j];
            H[i + 1][j] = -sn[i] * H[i][j] + cs[i] * H[i + 1][j];
            H[i][j] = temp;
          }
          const denom = Math.hypot(H[j][j], H[j + 1][j]) || 1;
          cs[j] = H[j][j] / denom;
          sn[j] = H[j + 1][j] / denom;
          H[j][j] = denom;
          H[j + 1][j] = 0;
          g[j + 1] = -sn[j] * g[j];
          g[j] = cs[j] * g[j];

          totalIters++;
          jEnd = j + 1;
          const rel = Math.abs(g[j + 1]) / normB;
          hist.push(Math.max(1e-16, rel));
          if (rel < tol || hNext < 1e-14) break;
        }

        // Back-solve H[0..jEnd-1, 0..jEnd-1] y = g[0..jEnd-1]
        const y = new Array(jEnd).fill(0);
        for (let i = jEnd - 1; i >= 0; i--) {
          let s = g[i];
          for (let j = i + 1; j < jEnd; j++) s -= H[i][j] * y[j];
          y[i] = Math.abs(H[i][i]) > 1e-15 ? s / H[i][i] : 0;
        }
        for (let j = 0; j < jEnd; j++) {
          for (let i = 0; i < n; i++) x[i] += y[j] * Z[j][i];
        }
        const Ax = matVec(A, x);
        r = b.map(function (v, i) { return v - Ax[i]; });
        if (norm2(r) / normB < tol) {
          return { converged: true, reason: 'KSP_CONVERGED_RTOL', iters: totalIters, history: hist, x: x };
        }
      }
      return { converged: false, reason: 'KSP_DIVERGED_ITS', iters: totalIters, history: hist, x: x };
    }

    if (kspType === 'bicgstab') {
      // Right-preconditioned BiCGSTAB
      let r = b.slice();
      const rHat = r.slice();
      let rho = 1, alpha = 1, omega = 1;
      let v = new Array(n).fill(0);
      let p = new Array(n).fill(0);
      const hist = [1];

      for (let k = 0; k < maxIter; k++) {
        const rhoNew = dot(rHat, r);
        if (Math.abs(rhoNew) < 1e-24) {
          return { converged: false, reason: 'KSP_DIVERGED_BREAKDOWN', iters: k + 1, history: hist, x: x };
        }
        const beta = (rhoNew / rho) * (alpha / omega);
        for (let i = 0; i < n; i++) p[i] = r[i] + beta * (p[i] - omega * v[i]);
        const y = pc.apply(p);
        v = matVec(A, y);
        const rHv = dot(rHat, v);
        if (Math.abs(rHv) < 1e-24) {
          return { converged: false, reason: 'KSP_DIVERGED_BREAKDOWN', iters: k + 1, history: hist, x: x };
        }
        alpha = rhoNew / rHv;
        const s = r.map(function (val, i) { return val - alpha * v[i]; });
        const relS = norm2(s) / normB;
        if (relS < tol) {
          for (let i = 0; i < n; i++) x[i] += alpha * y[i];
          hist.push(Math.max(1e-16, relS));
          return { converged: true, reason: 'KSP_CONVERGED_RTOL', iters: k + 1, history: hist, x: x };
        }
        const z = pc.apply(s);
        const t = matVec(A, z);
        const tt = dot(t, t);
        omega = tt > 1e-24 ? dot(t, s) / tt : 0;
        for (let i = 0; i < n; i++) {
          x[i] += alpha * y[i] + omega * z[i];
          r[i] = s[i] - omega * t[i];
        }
        const rel = norm2(r) / normB;
        hist.push(Math.max(1e-16, Math.min(1e4, rel)));
        if (rel < tol) {
          return { converged: true, reason: 'KSP_CONVERGED_RTOL', iters: k + 1, history: hist, x: x };
        }
        if (Math.abs(omega) < 1e-20 || !isFinite(rel) || rel > 1e3) {
          return { converged: false, reason: 'KSP_DIVERGED_BREAKDOWN', iters: k + 1, history: hist, x: x };
        }
        rho = rhoNew;
      }
      return { converged: false, reason: 'KSP_DIVERGED_ITS', iters: maxIter, history: hist, x: x };
    }

    if (kspType === 'minres') {
      if (!stats.isSymmetric) {
        return { converged: false, reason: 'KSP_DIVERGED_NONSYMMETRIC (MINRES needs A = A^T)', iters: 0, history: [1], x: x };
      }
      // On symmetric matrices, full-orthogonalization MINRES matches GMRES(n) residual minimization
      return solveKSP(A, b, 'gmres', pcType, { maxIter: maxIter, tol: tol, restart: n });
    }

    // Jacobi stationary iteration fallback
    const invD = A.map(function (row, i) { return Math.abs(row[i]) > 1e-12 ? 1 / row[i] : 1; });
    const hist = [1];
    for (let k = 0; k < maxIter; k++) {
      const Ax = matVec(A, x);
      for (let i = 0; i < n; i++) x[i] += 0.8 * invD[i] * (b[i] - Ax[i]);
      const r = b.map(function (v, i) { return v - matVec(A, x)[i]; });
      const rel = norm2(r) / normB;
      hist.push(Math.max(1e-16, Math.min(1e4, rel)));
      if (rel < tol) return { converged: true, reason: 'CONVERGED', iters: k + 1, history: hist, x: x };
    }
    return { converged: false, reason: 'MAX_ITS', iters: maxIter, history: hist, x: x };
  }

  DECK.core = {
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
    signedColor: signedColor,
    fitCanvas: fitCanvas,
    drawArrow: drawArrow,
    createLabShell: createLabShell,
    createPillGroup: createPillGroup,
    createActionBtn: createActionBtn,
    createSlider: createSlider,
    setReadouts: setReadouts,
    zeros: zeros,
    eye: eye,
    cloneMat: cloneMat,
    transpose: transpose,
    matVec: matVec,
    matMul: matMul,
    dot: dot,
    norm2: norm2,
    frobeniusNorm: frobeniusNorm,
    solveDenseLU: solveDenseLU,
    invertDense: invertDense,
    conditionNumber1: conditionNumber1,
    matrixStats: matrixStats,
    denseToSparseFormats: denseToSparseFormats,
    build1DPeriodicAdvection: build1DPeriodicAdvection,
    build2DGridMatrix: build2DGridMatrix,
    luTrace: luTrace,
    choleskyTrace: choleskyTrace,
    qrHouseholderTrace: qrHouseholderTrace,
    qrGivensTrace: qrGivensTrace,
    orthogonalityLossBenchmark: orthogonalityLossBenchmark,
    rcmOrdering: rcmOrdering,
    minDegreeOrdering: minDegreeOrdering,
    nestedDissectionOrdering: nestedDissectionOrdering,
    permuteSymmetric: permuteSymmetric,
    symbolicFactorFill: symbolicFactorFill,
    computeEigenvaluesQR: computeEigenvaluesQR,
    buildPreconditioner: buildPreconditioner,
    solveKSP: solveKSP
  };
})();
