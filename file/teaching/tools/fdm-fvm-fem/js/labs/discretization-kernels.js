/**
 * Pure double-precision JavaScript PDE discretization numerical kernels
 * for comparing Finite Difference (FDM), Finite Volume (FVM), and
 * Finite Element (FEM) methods on 1D model boundary-value problems and
 * 2D curved-domain geometry conformity.
 *
 * UMD module: attaches to window.DiscretizationKernels in browsers and
 * exports via module.exports in Node.js environments.
 */
(function (root) {
  'use strict';

  /* ========================================================================
   * 1. Quadrature Constants & Private Banded Algebraic Helper
   * ======================================================================== */

  // Exact 4-point Gauss-Legendre rule on [-1, 1]
  const _G4_T = Math.sqrt(6 / 5);
  const _G4_A = Math.sqrt((3 + 2 * _G4_T) / 7);
  const _G4_B = Math.sqrt((3 - 2 * _G4_T) / 7);
  const _G4_WA = (18 - Math.sqrt(30)) / 36;
  const _G4_WB = (18 + Math.sqrt(30)) / 36;
  const _GAUSS4_XI = [-_G4_A, -_G4_B, _G4_B, _G4_A];
  const _GAUSS4_W = [_G4_WA, _G4_WB, _G4_WB, _G4_WA];

  /**
   * Allocate a compact banded system with half-bandwidth `bw`.
   * Row width is `3 * bw + 1` to accommodate partial-pivoting fill-in
   * up to column `i + 2 * bw` without overflow.
   */
  function _createBand(m, bw) {
    const W = 3 * bw + 1;
    return {
      m: m,
      bw: bw,
      W: W,
      data: new Float64Array(m * W)
    };
  }

  function _addBand(mat, i, j, val) {
    if (i < 0 || i >= mat.m || j < 0 || j >= mat.m) return;
    const off = j - i + mat.bw;
    if (off < 0 || off >= mat.W) return;
    mat.data[i * mat.W + off] += val;
  }

  /**
   * Private exact banded algebraic elimination with partial pivoting.
   * Non-destructive: works on copies of `mat.data` and `rhs`.
   */
  function _solveBand(mat, rhs) {
    const m = mat.m;
    const bw = mat.bw;
    const W = mat.W;
    const x = new Float64Array(m);
    if (m === 0) {
      return { ok: true, x: x, singularRow: -1 };
    }

    const B = new Float64Array(mat.data);
    const b = new Float64Array(rhs);

    for (let i = 0; i < m; i++) {
      const rMax = Math.min(m - 1, i + bw);
      let pivRow = i;
      let maxAbs = Math.abs(B[i * W + bw]);

      for (let r = i + 1; r <= rMax; r++) {
        const v = Math.abs(B[r * W + (i - r + bw)]);
        if (v > maxAbs) {
          maxAbs = v;
          pivRow = r;
        }
      }

      if (maxAbs === 0 || !Number.isFinite(maxAbs)) {
        return { ok: false, x: x, singularRow: i };
      }

      const jMax = Math.min(m - 1, i + 2 * bw);

      if (pivRow !== i) {
        for (let j = i; j <= jMax; j++) {
          const idxI = i * W + (j - i + bw);
          const idxP = pivRow * W + (j - pivRow + bw);
          const tmp = B[idxI];
          B[idxI] = B[idxP];
          B[idxP] = tmp;
        }
        const tmpB = b[i];
        b[i] = b[pivRow];
        b[pivRow] = tmpB;
      }

      const diag = B[i * W + bw];
      for (let r = i + 1; r <= rMax; r++) {
        const subIdx = r * W + (i - r + bw);
        const factor = B[subIdx] / diag;
        if (factor === 0) continue;
        B[subIdx] = 0;
        for (let j = i + 1; j <= jMax; j++) {
          B[r * W + (j - r + bw)] -= factor * B[i * W + (j - i + bw)];
        }
        b[r] -= factor * b[i];
      }
    }

    for (let i = m - 1; i >= 0; i--) {
      let s = b[i];
      const jMax = Math.min(m - 1, i + 2 * bw);
      for (let j = i + 1; j <= jMax; j++) {
        s -= B[i * W + (j - i + bw)] * x[j];
      }
      const diag = B[i * W + bw];
      if (diag === 0 || !Number.isFinite(diag)) {
        return { ok: false, x: x, singularRow: i };
      }
      x[i] = s / diag;
    }

    return { ok: true, x: x, singularRow: -1 };
  }

  /**
   * Composite 4-point Gauss-Legendre integration of `fn(x)` on `[a, b]`
   * using `nSub` uniform sub-intervals.
   */
  function _integrateG4(fn, a, b, nSub) {
    const panels = nSub > 1 ? nSub : 1;
    const panelH = (b - a) / panels;
    const halfH = 0.5 * panelH;
    let total = 0;
    for (let p = 0; p < panels; p++) {
      const mid = a + (p + 0.5) * panelH;
      let acc = 0;
      for (let q = 0; q < 4; q++) {
        acc += _GAUSS4_W[q] * fn(mid + halfH * _GAUSS4_XI[q]);
      }
      total += halfH * acc;
    }
    return total;
  }

  /* ========================================================================
   * 2. Exact Analytic Model Problems on x in [0, 1]
   * ======================================================================== */

  function _normalizeCase(caseName) {
    const c = String(caseName || 'smooth').toLowerCase().trim();
    if (c === 'smooth' || c === 'layer' || c === 'jump') return c;
    throw new Error('Unknown model case "' + caseName + '". Expected "smooth", "layer", or "jump".');
  }

  function _getCaseConfig(caseName, params) {
    const c = _normalizeCase(caseName);
    const p = params || {};
    if (c === 'smooth') {
      return {
        caseName: 'smooth',
        u0: 0,
        u1: 0,
        pe: 0,
        k1: 1,
        k2: 1,
        xJump: 0.5,
        hasJump: false,
        integralF: 2 * Math.PI
      };
    }
    if (c === 'layer') {
      const pe = p.pe !== undefined ? Number(p.pe)
        : (p.Pe !== undefined ? Number(p.Pe) : 20);
      return {
        caseName: 'layer',
        u0: 0,
        u1: 1,
        pe: Number.isFinite(pe) ? pe : 20,
        k1: 1,
        k2: 1,
        xJump: 0.5,
        hasJump: false,
        integralF: 0
      };
    }
    // case 'jump'
    const k1 = p.k1 !== undefined ? Number(p.k1) : 1;
    const rawR = p.r !== undefined ? p.r
      : (p.k2 !== undefined ? p.k2
        : (p.kRatio !== undefined ? p.kRatio
          : (p.ratio !== undefined ? p.ratio : 10)));
    const k2 = Number(rawR);
    const xJump = p.xJump !== undefined ? Number(p.xJump) : 0.5;
    if (!(k1 > 0 && k2 > 0)) {
      throw new Error('Diffusivities k1 and k2 must be strictly positive.');
    }
    if (!(xJump > 0 && xJump < 1)) {
      throw new Error('Jump location xJump must lie strictly in (0, 1).');
    }
    return {
      caseName: 'jump',
      u0: 0,
      u1: 1,
      pe: 0,
      k1: k1,
      k2: k2,
      xJump: xJump,
      hasJump: true,
      integralF: 0
    };
  }

  /**
   * Overflow-safe exact evaluation of -u'' + Pe * u' = 0, u(0) = 0, u(1) = 1.
   */
  function _evalLayerState(x, pe) {
    const p = pe;
    if (Math.abs(p) < 1e-6) {
      const p2 = p * p;
      const p3 = p2 * p;
      const x1 = x - 1;
      const u = x + 0.5 * p * x * x1 + (p2 / 12) * x * x1 * (2 * x - 1)
        + (p3 / 24) * x * x1 * x * x1;
      const du = 1 + 0.5 * p * (2 * x - 1) + (p2 / 12) * (6 * x * x - 6 * x + 1)
        + (p3 / 12) * x * x1 * (2 * x - 1);
      const flux = -(1 - 0.5 * p + p2 / 12);
      return { u: u, du: du, flux: flux, k: 1, f: 0 };
    }
    if (p > 500) {
      const u = x <= 0 ? 0 : Math.exp(-p * (1 - x));
      const du = p * Math.exp(-p * (1 - x));
      const flux = -p * Math.exp(-p);
      return { u: u, du: du, flux: flux, k: 1, f: 0 };
    }
    const denom = Math.expm1(p);
    const u = Math.expm1(p * x) / denom;
    const du = p * Math.exp(p * x) / denom;
    const flux = -p / denom;
    return { u: u, du: du, flux: flux, k: 1, f: 0 };
  }

  /**
   * Exact analytic scalar solution of -u'' + Pe * u' = 0, u(0) = 0, u(1) = 1:
   *   u(x) = (exp(Pe * x) - 1) / (exp(Pe) - 1), with limit u(x) = x at Pe = 0.
   */
  function exactAdvDiff(x, pe) {
    const p = pe !== undefined ? Number(pe) : 20;
    return _evalLayerState(x, p).u;
  }

  /**
   * Evaluate exact solution state `{ u, du, flux, k, f }` for any model case
   * ('smooth', 'layer', 'jump') at coordinate `x` in [0, 1].
   * Flux convention: q(x) = Pe * u(x) - k(x) * u'(x), so dq/dx = f(x).
   */
  function evalExact(caseName, x, params) {
    const cfg = _getCaseConfig(caseName, params);
    if (cfg.caseName === 'smooth') {
      const pi = Math.PI;
      const s = Math.sin(pi * x);
      const c = Math.cos(pi * x);
      return {
        u: s,
        du: pi * c,
        flux: -pi * c,
        k: 1,
        f: pi * pi * s
      };
    }
    if (cfg.caseName === 'layer') {
      return _evalLayerState(x, cfg.pe);
    }
    // Case C: 'jump'
    const k1 = cfg.k1;
    const k2 = cfg.k2;
    const xJ = cfg.xJump;
    const flux = -(k1 * k2) / (k2 * xJ + k1 * (1 - xJ));
    const uJump = (-flux / k1) * xJ;
    if (x < xJ) {
      const du = -flux / k1;
      return { u: du * x, du: du, flux: flux, k: k1, f: 0 };
    }
    if (x > xJ) {
      const du = -flux / k2;
      return { u: uJump + du * (x - xJ), du: du, flux: flux, k: k2, f: 0 };
    }
    // Exactly at x === xJump: u and flux are continuous; report harmonic mean k
    const kHarm = (2 * k1 * k2) / (k1 + k2);
    return { u: uJump, du: -flux / kHarm, flux: flux, k: kHarm, f: 0 };
  }

  /**
   * Exact harmonic average diffusivity over interval [a, b]:
   *   k_eff = ((1 / (b - a)) * int_a^b (1 / k(x)) dx)^{-1}.
   * For a jump at the midpoint of [a, b], this equals 2 * k1 * k2 / (k1 + k2).
   */
  function _harmonicIntervalK(cfg, a, b) {
    if (!cfg.hasJump) return 1;
    const xJ = cfg.xJump;
    if (b <= xJ) return cfg.k1;
    if (a >= xJ) return cfg.k2;
    const len = b - a;
    if (len <= 0) return (2 * cfg.k1 * cfg.k2) / (cfg.k1 + cfg.k2);
    const alpha = (xJ - a) / len;
    const beta = (b - xJ) / len;
    return 1 / (alpha / cfg.k1 + beta / cfg.k2);
  }

  function _pointwiseK(cfg, x) {
    if (!cfg.hasJump) return 1;
    if (x < cfg.xJump - 1e-14) return cfg.k1;
    if (x > cfg.xJump + 1e-14) return cfg.k2;
    return 0.5 * (cfg.k1 + cfg.k2);
  }

  function _evalF(cfg, x) {
    if (cfg.caseName === 'smooth') {
      return Math.PI * Math.PI * Math.sin(Math.PI * x);
    }
    return 0;
  }

  /* ========================================================================
   * 3. Finite Difference Method (FDM) Solver
   * ======================================================================== */

  /**
   * Solve the 1D boundary-value problem via uniform-grid FDM on x_i = i * h.
   * Options:
   *   - scheme: 'central' (default) | 'upwind'
   *   - form: 'naive' (default, non-conservative nodal k_i u'') | 'divergence'
   *   - pe / r / k1 / k2 / xJump: problem parameters
   */
  function solveFDM(caseName, N, opts) {
    const nInt = Math.floor(Number(N));
    if (!(nInt >= 2)) {
      throw new Error('solveFDM requires integer N >= 2.');
    }
    const o = opts || {};
    const cfg = _getCaseConfig(caseName, o);
    const scheme = (o.scheme === 'upwind') ? 'upwind' : 'central';
    const divergenceForm = (o.form === 'divergence' || o.divergenceForm === true);

    const h = 1 / nInt;
    const invH = nInt;
    const invH2 = nInt * nInt;
    const xs = new Array(nInt + 1);
    for (let i = 0; i <= nInt; i++) {
      xs[i] = i * h;
    }

    const m = nInt - 1;
    const mat = _createBand(m, 1);
    const rhs = new Float64Array(m);

    const iMid = Math.max(1, Math.min(nInt - 1, Math.floor(nInt / 2)));
    let stencilWeights = { west: 0, center: 0, east: 0, h: h };

    for (let i = 1; i <= nInt - 1; i++) {
      const xi = xs[i];
      let aW = 0;
      let aP = 0;
      let aE = 0;

      // Diffusive operator
      if (cfg.hasJump && divergenceForm) {
        const kW = _harmonicIntervalK(cfg, xs[i - 1], xi);
        const kE = _harmonicIntervalK(cfg, xi, xs[i + 1]);
        aW += -kW * invH2;
        aP += (kW + kE) * invH2;
        aE += -kE * invH2;
      } else {
        const ki = _pointwiseK(cfg, xi);
        aW += -ki * invH2;
        aP += 2 * ki * invH2;
        aE += -ki * invH2;
      }

      // Advective operator (+Pe * u')
      if (cfg.pe !== 0) {
        if (scheme === 'upwind') {
          if (cfg.pe >= 0) {
            aW += -cfg.pe * invH;
            aP += cfg.pe * invH;
          } else {
            aP += -cfg.pe * invH;
            aE += cfg.pe * invH;
          }
        } else {
          aW += -0.5 * cfg.pe * invH;
          aE += 0.5 * cfg.pe * invH;
        }
      }

      if (i === iMid) {
        stencilWeights = { west: aW, center: aP, east: aE, h: h };
      }

      const row = i - 1;
      let bVal = _evalF(cfg, xi);

      if (i === 1) {
        bVal -= aW * cfg.u0;
      } else {
        _addBand(mat, row, row - 1, aW);
      }

      _addBand(mat, row, row, aP);

      if (i === nInt - 1) {
        bVal -= aE * cfg.u1;
      } else {
        _addBand(mat, row, row + 1, aE);
      }

      rhs[row] = bVal;
    }

    const solved = _solveBand(mat, rhs);
    const u = new Array(nInt + 1);
    u[0] = cfg.u0;
    for (let i = 1; i <= nInt - 1; i++) {
      u[i] = solved.x[i - 1];
    }
    u[nInt] = cfg.u1;

    const exact = new Array(nInt + 1);
    let maxError = 0;
    let l2Sum = 0;
    for (let i = 0; i <= nInt; i++) {
      const ex = evalExact(cfg.caseName, xs[i], cfg).u;
      exact[i] = ex;
      const err = Math.abs(u[i] - ex);
      if (err > maxError) maxError = err;
      const wt = (i === 0 || i === nInt) ? 0.5 : 1.0;
      l2Sum += wt * err * err;
    }
    const l2Error = Math.sqrt(h * l2Sum);

    // Boundary fluxes evaluated on the first and last grid intervals
    const kLeft = _harmonicIntervalK(cfg, xs[0], xs[1]);
    const kRight = _harmonicIntervalK(cfg, xs[nInt - 1], xs[nInt]);
    let convLeft = 0;
    let convRight = 0;
    if (cfg.pe !== 0) {
      if (scheme === 'upwind') {
        convLeft = cfg.pe >= 0 ? cfg.pe * u[0] : cfg.pe * u[1];
        convRight = cfg.pe >= 0 ? cfg.pe * u[nInt - 1] : cfg.pe * u[nInt];
      } else {
        convLeft = 0.5 * cfg.pe * (u[0] + u[1]);
        convRight = 0.5 * cfg.pe * (u[nInt - 1] + u[nInt]);
      }
    }
    const fluxLeft = convLeft - kLeft * (u[1] - u[0]) * invH;
    const fluxRight = convRight - kRight * (u[nInt] - u[nInt - 1]) * invH;
    const conservationError = Math.abs((fluxRight - fluxLeft) - cfg.integralF);
    const maxCellPe = Math.abs(cfg.pe) * h;

    return {
      xs: xs,
      u: u,
      exact: exact,
      l2Error: l2Error,
      maxError: maxError,
      fluxLeft: fluxLeft,
      fluxRight: fluxRight,
      conservationError: conservationError,
      maxCellPe: maxCellPe,
      stencilWeights: stencilWeights,
      ok: solved.ok
    };
  }

  /* ========================================================================
   * 4. Finite Volume Method (FVM) Solver
   * ======================================================================== */

  /**
   * Solve the 1D boundary-value problem via cell-centered FVM on control
   * volumes I_i = [i*h, (i+1)*h], cell centers x_i = (i + 0.5)*h.
   * Face diffusivities use exact harmonic averaging across cell centers
   * (reducing to 2*k_i*k_{i+1}/(k_i + k_{i+1}) across face-aligned jumps).
   * Guarantees discrete local and global flux conservation to machine precision.
   */
  function solveFVM(caseName, N, opts) {
    const nCells = Math.floor(Number(N));
    if (!(nCells >= 1)) {
      throw new Error('solveFVM requires integer N >= 1.');
    }
    const o = opts || {};
    const cfg = _getCaseConfig(caseName, o);
    const scheme = (o.scheme === 'upwind') ? 'upwind' : 'central';

    const h = 1 / nCells;
    const invH = nCells;

    const faces = new Array(nCells + 1);
    for (let j = 0; j <= nCells; j++) {
      faces[j] = j * h;
    }

    const centers = new Array(nCells);
    for (let i = 0; i < nCells; i++) {
      centers[i] = (i + 0.5) * h;
    }

    // Harmonic-mean face diffusivities across each inter-center or half-cell span
    const kFace = new Float64Array(nCells + 1);
    kFace[0] = _harmonicIntervalK(cfg, 0, centers[0]);
    for (let j = 1; j < nCells; j++) {
      kFace[j] = _harmonicIntervalK(cfg, centers[j - 1], centers[j]);
    }
    kFace[nCells] = _harmonicIntervalK(cfg, centers[nCells - 1], 1);

    // Cell-integrated source S_i = int_{I_i} f(x) dx via composite 4-point Gauss
    const nSubSrc = cfg.caseName === 'smooth' ? Math.max(1, Math.ceil(h / 0.0625)) : 1;
    const cellSource = new Float64Array(nCells);
    for (let i = 0; i < nCells; i++) {
      if (cfg.caseName === 'smooth') {
        cellSource[i] = _integrateG4(
          function (x) { return _evalF(cfg, x); },
          faces[i],
          faces[i + 1],
          nSubSrc
        );
      } else {
        cellSource[i] = 0;
      }
    }

    // Assemble flux balance: F_{i+1} - F_i = S_i for i = 0 .. nCells - 1
    // Every face flux F_j is written as linear combination of adjacent unknowns + boundary const
    const mat = _createBand(nCells, 1);
    const rhs = new Float64Array(nCells);
    for (let i = 0; i < nCells; i++) {
      rhs[i] = cellSource[i];
    }

    // Left boundary face j = 0: contributes (-F_0) to cell 0
    // F_0 = conv0 - (2 * kFace[0] / h) * (U_0 - u0)
    const d0 = 2 * kFace[0] * invH;
    let c0_U0 = -d0;
    let c0_const = d0 * cfg.u0;
    if (cfg.pe !== 0) {
      if (scheme === 'upwind' && cfg.pe < 0) {
        // Outflow at x = 0: upwind selects interior cell U_0
        c0_U0 += cfg.pe;
      } else {
        // Inflow or central: exact boundary value u0
        c0_const += cfg.pe * cfg.u0;
      }
    }
    // Cell 0 gets -F_0 = -c0_U0 * U_0 - c0_const
    _addBand(mat, 0, 0, -c0_U0);
    rhs[0] += c0_const;

    // Interior faces j = 1 .. nCells - 1 between cell (j - 1) and cell j
    for (let j = 1; j < nCells; j++) {
      const dj = kFace[j] * invH;
      // Diffusive: -(k_j / h) * (U_j - U_{j-1}) = +dj * U_{j-1} - dj * U_j
      let cL = dj;
      let cR = -dj;
      if (cfg.pe !== 0) {
        if (scheme === 'upwind') {
          if (cfg.pe >= 0) {
            cL += cfg.pe;
          } else {
            cR += cfg.pe;
          }
        } else {
          cL += 0.5 * cfg.pe;
          cR += 0.5 * cfg.pe;
        }
      }
      // Cell (j - 1) receives +F_j
      _addBand(mat, j - 1, j - 1, cL);
      _addBand(mat, j - 1, j, cR);
      // Cell j receives -F_j
      _addBand(mat, j, j - 1, -cL);
      _addBand(mat, j, j, -cR);
    }

    // Right boundary face j = nCells: contributes (+F_N) to cell (nCells - 1)
    // F_N = convN - (2 * kFace[N] / h) * (u1 - U_{N-1})
    const dN = 2 * kFace[nCells] * invH;
    let cN_UN = dN;
    let cN_const = -dN * cfg.u1;
    if (cfg.pe !== 0) {
      if (scheme === 'upwind' && cfg.pe >= 0) {
        // Outflow at x = 1: upwind selects interior cell U_{N-1}
        cN_UN += cfg.pe;
      } else {
        // Inflow or central: exact boundary value u1
        cN_const += cfg.pe * cfg.u1;
      }
    }
    // Cell (nCells - 1) gets +F_N = cN_UN * U_{N-1} + cN_const
    _addBand(mat, nCells - 1, nCells - 1, cN_UN);
    rhs[nCells - 1] -= cN_const;

    const solved = _solveBand(mat, rhs);
    const u = new Array(nCells);
    for (let i = 0; i < nCells; i++) {
      u[i] = solved.x[i];
    }

    // Reconstruct exact discrete face fluxes from the same flux formulas
    const faceFluxes = new Array(nCells + 1);
    faceFluxes[0] = c0_U0 * u[0] + c0_const;
    for (let j = 1; j < nCells; j++) {
      const dj = kFace[j] * invH;
      let conv = 0;
      if (cfg.pe !== 0) {
        if (scheme === 'upwind') {
          conv = cfg.pe >= 0 ? cfg.pe * u[j - 1] : cfg.pe * u[j];
        } else {
          conv = 0.5 * cfg.pe * (u[j - 1] + u[j]);
        }
      }
      faceFluxes[j] = conv - dj * (u[j] - u[j - 1]);
    }
    faceFluxes[nCells] = cN_UN * u[nCells - 1] + cN_const;

    // Exact per-cell conservation balance residuals: (F_{i+1/2} - F_{i-1/2}) - int_{I_i} f dx
    const cellResiduals = new Array(nCells);
    for (let i = 0; i < nCells; i++) {
      cellResiduals[i] = (faceFluxes[i + 1] - faceFluxes[i]) - cellSource[i];
    }

    // Global conservation error: |(F_N - F_0) - int_0^1 f dx|
    const conservationError = Math.abs((faceFluxes[nCells] - faceFluxes[0]) - cfg.integralF);

    // Exact cell-center errors
    const exact = new Array(nCells);
    let maxError = 0;
    let l2Sum = 0;
    for (let i = 0; i < nCells; i++) {
      const ex = evalExact(cfg.caseName, centers[i], cfg).u;
      exact[i] = ex;
      const err = Math.abs(u[i] - ex);
      if (err > maxError) maxError = err;
      l2Sum += err * err;
    }
    const l2Error = Math.sqrt(h * l2Sum);

    return {
      centers: centers,
      faces: faces,
      u: u,
      exact: exact,
      faceFluxes: faceFluxes,
      cellResiduals: cellResiduals,
      l2Error: l2Error,
      maxError: maxError,
      conservationError: conservationError,
      maxCellPe: Math.abs(cfg.pe) * h,
      ok: solved.ok
    };
  }

  /* ========================================================================
   * 5. Finite Element Method (FEM) Solver (P1 and P2) & Hat Basis Helper
   * ======================================================================== */

  /**
   * Evaluate the i-th P1 linear hat basis function phi_i(x) on a uniform
   * partition of [0, 1] into N elements (nodes x_k = k / N, k = 0 .. N).
   */
  function evalHatBasis(i, N, x) {
    if (i < 0 || i > N || !(N >= 1)) return 0;
    if (x < -1e-15 || x > 1 + 1e-15) return 0;
    const d = Math.abs(x * N - i);
    if (d >= 1 - 1e-15) return 0;
    return 1 - d;
  }

  function _evalShape(order, xi, vals, dvals) {
    if (order === 1) {
      vals[0] = 0.5 * (1 - xi);
      vals[1] = 0.5 * (1 + xi);
      dvals[0] = -0.5;
      dvals[1] = 0.5;
    } else {
      vals[0] = 0.5 * xi * (xi - 1);
      vals[1] = 1 - xi * xi;
      vals[2] = 0.5 * xi * (xi + 1);
      dvals[0] = xi - 0.5;
      dvals[1] = -2 * xi;
      dvals[2] = xi + 0.5;
    }
  }

  /**
   * Build exact quadrature sub-intervals for element [xL, xR], splitting cleanly
   * at xJump when a diffusivity discontinuity crosses the element interior.
   */
  function _elementSubIntervals(cfg, xL, xR, nSubBase) {
    const subs = [];
    const spans = [];
    if (cfg.hasJump && cfg.xJump > xL + 1e-13 && cfg.xJump < xR - 1e-13) {
      spans.push([xL, cfg.xJump]);
      spans.push([cfg.xJump, xR]);
    } else {
      spans.push([xL, xR]);
    }
    const panels = nSubBase > 1 ? nSubBase : 1;
    for (let s = 0; s < spans.length; s++) {
      const a = spans[s][0];
      const b = spans[s][1];
      const step = (b - a) / panels;
      for (let p = 0; p < panels; p++) {
        subs.push([a + p * step, a + (p + 1) * step]);
      }
    }
    return subs;
  }

  /**
   * Solve the 1D boundary-value problem via standard Galerkin FEM on N uniform
   * elements with Lagrange polynomial order 1 (P1) or 2 (P2).
   * Options:
   *   - order: 1 (default, P1 hat functions) | 2 (P2 quadratic elements)
   *   - pe / r / k1 / k2 / xJump: problem parameters
   */
  function solveFEM(caseName, N, opts) {
    const nElem = Math.floor(Number(N));
    if (!(nElem >= 1)) {
      throw new Error('solveFEM requires integer N >= 1.');
    }
    const o = opts || {};
    const cfg = _getCaseConfig(caseName, o);
    const order = (o.order === 2) ? 2 : 1;
    const nLoc = order + 1;
    const nNodes = order * nElem + 1;
    const h = 1 / nElem;
    const invHalfH = 2 / h;

    const nodes = new Array(nNodes);
    for (let k = 0; k < nNodes; k++) {
      nodes[k] = k / (order * nElem);
    }

    // Adaptive composite 4-point Gauss panel count so load integrals,
    // L2/H1 errors, and Galerkin orthogonality stay accurate even for coarse N or high Pe.
    const nSubAssembly = cfg.caseName === 'smooth'
      ? Math.max(1, Math.ceil(h / 0.0625))
      : 1;
    const nSubError = Math.min(
      64,
      Math.max(
        nSubAssembly,
        cfg.pe !== 0 ? Math.ceil((Math.abs(cfg.pe) * h) / 0.3) : 1
      )
    );

    const m = nNodes - 2; // interior DOFs: global indices 1 .. nNodes - 2
    const mat = _createBand(m, order);
    const rhs = new Float64Array(m);

    // Save boundary rows 0 and (nNodes - 1) of the unreduced weak form
    // to compute exact consistent variational boundary fluxes.
    const row0K = new Float64Array(nLoc); // couples to global cols 0 .. nLoc - 1
    let row0B = 0;
    const rowLastK = new Float64Array(nLoc); // couples to global cols (nNodes - nLoc) .. (nNodes - 1)
    let rowLastB = 0;

    const phi = new Float64Array(nLoc);
    const dphi = new Float64Array(nLoc);
    const Ke = new Float64Array(nLoc * nLoc);
    const fe = new Float64Array(nLoc);

    for (let e = 0; e < nElem; e++) {
      const xL = e * h;
      const xR = (e + 1) * h;
      const gStart = order * e;

      Ke.fill(0);
      fe.fill(0);

      const subs = _elementSubIntervals(cfg, xL, xR, nSubAssembly);
      for (let s = 0; s < subs.length; s++) {
        const a = subs[s][0];
        const b = subs[s][1];
        const mid = 0.5 * (a + b);
        const halfLen = 0.5 * (b - a);

        for (let q = 0; q < 4; q++) {
          const xq = mid + halfLen * _GAUSS4_XI[q];
          const wq = halfLen * _GAUSS4_W[q];
          const xi = (xq - xL) * invHalfH - 1;
          _evalShape(order, xi, phi, dphi);

          const kq = _pointwiseK(cfg, xq);
          const fq = _evalF(cfg, xq);

          for (let aLoc = 0; aLoc < nLoc; aLoc++) {
            const dNa = dphi[aLoc] * invHalfH;
            fe[aLoc] += wq * fq * phi[aLoc];
            for (let bLoc = 0; bLoc < nLoc; bLoc++) {
              const dNb = dphi[bLoc] * invHalfH;
              Ke[aLoc * nLoc + bLoc] += wq * (kq * dNb * dNa + cfg.pe * dNb * phi[aLoc]);
            }
          }
        }
      }

      // Scatter element contributions to interior banded system and boundary rows
      for (let aLoc = 0; aLoc < nLoc; aLoc++) {
        const gRow = gStart + aLoc;
        if (gRow === 0) {
          row0B += fe[aLoc];
          for (let bLoc = 0; bLoc < nLoc; bLoc++) {
            row0K[bLoc] += Ke[aLoc * nLoc + bLoc];
          }
        } else if (gRow === nNodes - 1) {
          rowLastB += fe[aLoc];
          for (let bLoc = 0; bLoc < nLoc; bLoc++) {
            rowLastK[bLoc] += Ke[aLoc * nLoc + bLoc];
          }
        } else {
          const iRow = gRow - 1;
          rhs[iRow] += fe[aLoc];
          for (let bLoc = 0; bLoc < nLoc; bLoc++) {
            const gCol = gStart + bLoc;
            const val = Ke[aLoc * nLoc + bLoc];
            if (gCol === 0) {
              rhs[iRow] -= val * cfg.u0;
            } else if (gCol === nNodes - 1) {
              rhs[iRow] -= val * cfg.u1;
            } else {
              _addBand(mat, iRow, gCol - 1, val);
            }
          }
        }
      }
    }

    const solved = _solveBand(mat, rhs);
    const u = new Array(nNodes);
    u[0] = cfg.u0;
    for (let k = 1; k < nNodes - 1; k++) {
      u[k] = solved.x[k - 1];
    }
    u[nNodes - 1] = cfg.u1;

    function _evalUAndDu(xRaw) {
      const x = xRaw < 0 ? 0 : (xRaw > 1 ? 1 : xRaw);
      let e = Math.floor(x * nElem);
      if (e >= nElem) e = nElem - 1;
      if (e < 0) e = 0;
      const xL = e * h;
      const xi = (x - xL) * invHalfH - 1;
      const gStart = order * e;
      if (order === 1) {
        const u0e = u[gStart];
        const u1e = u[gStart + 1];
        return {
          val: 0.5 * (1 - xi) * u0e + 0.5 * (1 + xi) * u1e,
          du: (u1e - u0e) / h
        };
      }
      const u0e = u[gStart];
      const u1e = u[gStart + 1];
      const u2e = u[gStart + 2];
      return {
        val: 0.5 * xi * (xi - 1) * u0e + (1 - xi * xi) * u1e + 0.5 * xi * (xi + 1) * u2e,
        du: invHalfH * ((xi - 0.5) * u0e + (-2 * xi) * u1e + (xi + 0.5) * u2e)
      };
    }

    function evalU(x) {
      return _evalUAndDu(x).val;
    }

    // Exact L2 error, H1 seminorm error, continuous maxError, and Galerkin orthogonality
    let l2ErrSq = 0;
    let h1ErrSq = 0;
    let maxError = 0;
    const orthoResid = new Float64Array(nNodes); // a(u - u_h, N_a) for interior a = 1 .. nNodes - 2

    const phiE = new Float64Array(nLoc);
    const dphiE = new Float64Array(nLoc);

    for (let e = 0; e < nElem; e++) {
      const xL = e * h;
      const xR = (e + 1) * h;
      const gStart = order * e;

      // Sample continuous maxError across nodes and interior points of element e
      const nSamples = 8;
      for (let s = 0; s <= nSamples; s++) {
        const xs = xL + (s / nSamples) * h;
        const err = Math.abs(_evalUAndDu(xs).val - evalExact(cfg.caseName, xs, cfg).u);
        if (err > maxError) maxError = err;
      }

      const subs = _elementSubIntervals(cfg, xL, xR, nSubError);
      for (let s = 0; s < subs.length; s++) {
        const a = subs[s][0];
        const b = subs[s][1];
        const mid = 0.5 * (a + b);
        const halfLen = 0.5 * (b - a);

        for (let q = 0; q < 4; q++) {
          const xq = mid + halfLen * _GAUSS4_XI[q];
          const wq = halfLen * _GAUSS4_W[q];
          const xi = (xq - xL) * invHalfH - 1;
          _evalShape(order, xi, phiE, dphiE);

          let uh = 0;
          let duh = 0;
          for (let k = 0; k < nLoc; k++) {
            const uk = u[gStart + k];
            uh += phiE[k] * uk;
            duh += dphiE[k] * invHalfH * uk;
          }

          const ex = evalExact(cfg.caseName, xq, cfg);
          const eu = ex.u - uh;
          const edu = ex.du - duh;
          const absEu = Math.abs(eu);
          if (absEu > maxError) maxError = absEu;

          l2ErrSq += wq * eu * eu;
          h1ErrSq += wq * edu * edu;

          for (let aLoc = 0; aLoc < nLoc; aLoc++) {
            const gIdx = gStart + aLoc;
            if (gIdx > 0 && gIdx < nNodes - 1) {
              const dNa = dphiE[aLoc] * invHalfH;
              orthoResid[gIdx] += wq * (ex.k * edu * dNa + cfg.pe * edu * phiE[aLoc]);
            }
          }
        }
      }
    }

    const l2Error = Math.sqrt(l2ErrSq);
    const h1Error = Math.sqrt(h1ErrSq);

    let galerkinOrtho = 0;
    for (let k = 1; k < nNodes - 1; k++) {
      const aVal = Math.abs(orthoResid[k]);
      if (aVal > galerkinOrtho) galerkinOrtho = aVal;
    }

    // Consistent variational boundary fluxes:
    // R_0 = (K u - b)_0 = -k(0) u'(0)  => q_var(0) = Pe * u0 + R_0
    // R_{n-1} = (K u - b)_{n-1} = +k(1) u'(1) => q_var(1) = Pe * u1 - R_{n-1}
    let r0 = -row0B;
    for (let bLoc = 0; bLoc < nLoc; bLoc++) {
      r0 += row0K[bLoc] * u[bLoc];
    }
    let rLast = -rowLastB;
    for (let bLoc = 0; bLoc < nLoc; bLoc++) {
      rLast += rowLastK[bLoc] * u[nNodes - nLoc + bLoc];
    }
    const fluxLeft = cfg.pe * cfg.u0 + r0;
    const fluxRight = cfg.pe * cfg.u1 - rLast;
    const conservationError = Math.abs((fluxRight - fluxLeft) - cfg.integralF);

    // Pointwise gradient jump across interior element boundaries (diagnostic)
    let pointwiseFluxJumpMax = 0;
    for (let e = 0; e < nElem - 1; e++) {
      const xFace = (e + 1) * h;
      const leftState = _evalUAndDu(xFace - 1e-9 * h);
      const rightState = _evalUAndDu(xFace + 1e-9 * h);
      const kL = _pointwiseK(cfg, xFace - 1e-9 * h);
      const kR = _pointwiseK(cfg, xFace + 1e-9 * h);
      const jump = Math.abs((-kR * rightState.du) - (-kL * leftState.du));
      if (jump > pointwiseFluxJumpMax) pointwiseFluxJumpMax = jump;
    }

    const exact = new Array(nNodes);
    for (let k = 0; k < nNodes; k++) {
      exact[k] = evalExact(cfg.caseName, nodes[k], cfg).u;
    }

    return {
      nodes: nodes,
      u: u,
      exact: exact,
      evalU: evalU,
      l2Error: l2Error,
      h1Error: h1Error,
      maxError: maxError,
      fluxLeft: fluxLeft,
      fluxRight: fluxRight,
      conservationError: conservationError,
      galerkinOrtho: galerkinOrtho,
      pointwiseFluxJumpMax: pointwiseFluxJumpMax,
      order: order,
      maxCellPe: Math.abs(cfg.pe) * h,
      ok: solved.ok
    };
  }

  /* ========================================================================
   * 6. Convergence Study Helper
   * ======================================================================== */

  function _fitLogLogSlope(hs, errs) {
    const xs = [];
    const ys = [];
    for (let i = 0; i < hs.length; i++) {
      if (hs[i] > 0 && errs[i] > 1e-13 && Number.isFinite(errs[i])) {
        xs.push(Math.log(hs[i]));
        ys.push(Math.log(errs[i]));
      }
    }
    const n = xs.length;
    if (n < 2) {
      return { p: null, asymptoticP: null, exact: errs.every(function (v) { return v <= 1e-12; }) };
    }
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < n; i++) {
      sx += xs[i];
      sy += ys[i];
    }
    const mx = sx / n;
    const my = sy / n;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      const dx = xs[i] - mx;
      num += dx * (ys[i] - my);
      den += dx * dx;
    }
    const p = den > 0 ? num / den : null;
    const dxLast = xs[n - 1] - xs[n - 2];
    const asymptoticP = Math.abs(dxLast) > 0 ? (ys[n - 1] - ys[n - 2]) / dxLast : p;
    return { p: p, asymptoticP: asymptoticP, exact: false };
  }

  /**
   * Run FDM, FVM, FEM (P1), and FEM (P2) across a mesh refinement sequence
   * (default Ns = [8, 16, 32, 64]) and compute measured log-log convergence
   * slopes `p` for every method.
   */
  function runConvergenceStudy(caseName, Ns, params) {
    const cName = _normalizeCase(caseName);
    const gridList = (Array.isArray(Ns) && Ns.length > 0) ? Ns.slice() : [8, 16, 32, 64];
    const baseParams = params ? Object.assign({}, params) : {};
    const hs = gridList.map(function (n) { return 1 / n; });

    const fdmL2 = [];
    const fdmMax = [];
    const fvmL2 = [];
    const fvmMax = [];
    const femP1L2 = [];
    const femP1Max = [];
    const femP1H1 = [];
    const femP2L2 = [];
    const femP2Max = [];
    const femP2H1 = [];

    for (let i = 0; i < gridList.length; i++) {
      const N = gridList[i];
      const rFDM = solveFDM(cName, N, baseParams);
      const rFVM = solveFVM(cName, N, baseParams);
      const rP1 = solveFEM(cName, N, Object.assign({}, baseParams, { order: 1 }));
      const rP2 = solveFEM(cName, N, Object.assign({}, baseParams, { order: 2 }));

      fdmL2.push(rFDM.l2Error);
      fdmMax.push(rFDM.maxError);
      fvmL2.push(rFVM.l2Error);
      fvmMax.push(rFVM.maxError);
      femP1L2.push(rP1.l2Error);
      femP1Max.push(rP1.maxError);
      femP1H1.push(rP1.h1Error);
      femP2L2.push(rP2.l2Error);
      femP2Max.push(rP2.maxError);
      femP2H1.push(rP2.h1Error);
    }

    const fitFDM = _fitLogLogSlope(hs, fdmL2);
    const fitFVM = _fitLogLogSlope(hs, fvmL2);
    const fitP1 = _fitLogLogSlope(hs, femP1L2);
    const fitP1H1 = _fitLogLogSlope(hs, femP1H1);
    const fitP2 = _fitLogLogSlope(hs, femP2L2);
    const fitP2H1 = _fitLogLogSlope(hs, femP2H1);

    return {
      caseName: cName,
      Ns: gridList,
      hs: hs,
      errors: {
        fdm: fdmL2,
        fvm: fvmL2,
        femP1: femP1L2,
        femP2: femP2L2
      },
      maxErrors: {
        fdm: fdmMax,
        fvm: fvmMax,
        femP1: femP1Max,
        femP2: femP2Max
      },
      h1Errors: {
        femP1: femP1H1,
        femP2: femP2H1
      },
      slopes: {
        fdm: fitFDM.p,
        fvm: fitFVM.p,
        femP1: fitP1.p,
        femP2: fitP2.p
      },
      h1Slopes: {
        femP1: fitP1H1.p,
        femP2: fitP2H1.p
      },
      methods: {
        fdm: {
          hs: hs,
          errors: fdmL2,
          maxErrors: fdmMax,
          p: fitFDM.p,
          asymptoticP: fitFDM.asymptoticP,
          exact: fitFDM.exact
        },
        fvm: {
          hs: hs,
          errors: fvmL2,
          maxErrors: fvmMax,
          p: fitFVM.p,
          asymptoticP: fitFVM.asymptoticP,
          exact: fitFVM.exact
        },
        femP1: {
          hs: hs,
          errors: femP1L2,
          maxErrors: femP1Max,
          h1Errors: femP1H1,
          p: fitP1.p,
          h1P: fitP1H1.p,
          asymptoticP: fitP1.asymptoticP,
          exact: fitP1.exact
        },
        femP2: {
          hs: hs,
          errors: femP2L2,
          maxErrors: femP2Max,
          h1Errors: femP2H1,
          p: fitP2.p,
          h1P: fitP2H1.p,
          asymptoticP: fitP2.asymptoticP,
          exact: fitP2.exact
        }
      }
    };
  }

  /* ========================================================================
   * 7. 2D Curved-Domain Geometry Conformity Comparison
   *    Domain: [-1, 1]^2 minus circular cutout of radius R = 0.48
   * ======================================================================== */

  function _ptDist(a, b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }

  function _polyAreaAndCentroid(verts) {
    const n = verts.length;
    if (n < 3) return { area: 0, cx: 0, cy: 0 };
    let crossSum = 0;
    let cxAcc = 0;
    let cyAcc = 0;
    for (let i = 0; i < n; i++) {
      const p = verts[i];
      const q = verts[(i + 1) % n];
      const cr = p[0] * q[1] - q[0] * p[1];
      crossSum += cr;
      cxAcc += (p[0] + q[0]) * cr;
      cyAcc += (p[1] + q[1]) * cr;
    }
    const area = 0.5 * crossSum;
    if (Math.abs(area) <= 1e-15) {
      return { area: 0, cx: 0, cy: 0 };
    }
    const inv = 1 / (6 * area);
    return { area: area, cx: cxAcc * inv, cy: cyAcc * inv };
  }

  /**
   * Clip an axis-aligned Cartesian cell [x0, x1] x [y0, y1] against the
   * exterior of the disk { x^2 + y^2 < R^2 }. Handles 0, 1, or 2 circle
   * crossings per edge and split-corner topologies cleanly.
   */
  function _clipCellOutsideCircle(x0, y0, x1, y1, R) {
    const R2 = R * R;
    const corners = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1]
    ];

    // Quick reject: convex square completely inside disk
    let allInside = true;
    for (let k = 0; k < 4; k++) {
      const c = corners[k];
      if (c[0] * c[0] + c[1] * c[1] > R2 + 1e-13) {
        allInside = false;
        break;
      }
    }
    if (allInside) return [];

    // Walk the 4 CCW edges and collect kept sub-segments outside the circle
    const segs = [];
    let anyCut = false;

    for (let e = 0; e < 4; e++) {
      const A = corners[e];
      const B = corners[(e + 1) % 4];
      const dx = B[0] - A[0];
      const dy = B[1] - A[1];
      const aCoef = dx * dx + dy * dy;
      const bCoef = A[0] * dx + A[1] * dy;
      const cCoef = A[0] * A[0] + A[1] * A[1] - R2;
      const disc = bCoef * bCoef - aCoef * cCoef;

      const ts = [0];
      if (disc > 1e-15) {
        const sDisc = Math.sqrt(disc);
        const t1 = (-bCoef - sDisc) / aCoef;
        const t2 = (-bCoef + sDisc) / aCoef;
        if (t1 > 1e-11 && t1 < 1 - 1e-11) ts.push(t1);
        if (t2 > 1e-11 && t2 < 1 - 1e-11 && (ts.length === 1 || t2 - ts[ts.length - 1] > 1e-11)) {
          ts.push(t2);
        }
      }
      ts.push(1);

      for (let m = 0; m < ts.length - 1; m++) {
        const ta = ts[m];
        const tb = ts[m + 1];
        const tm = 0.5 * (ta + tb);
        const mx = A[0] + tm * dx;
        const my = A[1] + tm * dy;
        if (mx * mx + my * my >= R2 - 1e-13) {
          segs.push({
            a: [A[0] + ta * dx, A[1] + ta * dy],
            b: [A[0] + tb * dx, A[1] + tb * dy],
            edgeIdx: e
          });
        } else {
          anyCut = true;
        }
      }
    }

    if (segs.length === 0) return [];

    if (!anyCut) {
      const geom = _polyAreaAndCentroid(corners);
      return [{
        verts: corners,
        cx: geom.cx,
        cy: geom.cy,
        area: geom.area,
        isCut: false,
        cutEdges: []
      }];
    }

    // Group contiguous kept boundary segments into open chains
    const chains = [];
    for (let s = 0; s < segs.length; s++) {
      const seg = segs[s];
      if (chains.length === 0) {
        chains.push({
          verts: [seg.a, seg.b],
          startEdge: seg.edgeIdx,
          endEdge: seg.edgeIdx
        });
      } else {
        const cur = chains[chains.length - 1];
        const lastPt = cur.verts[cur.verts.length - 1];
        if (_ptDist(lastPt, seg.a) < 1e-9) {
          cur.verts.push(seg.b);
          cur.endEdge = seg.edgeIdx;
        } else {
          chains.push({
            verts: [seg.a, seg.b],
            startEdge: seg.edgeIdx,
            endEdge: seg.edgeIdx
          });
        }
      }
    }

    // Merge wrap-around chain if last chain ends where first chain starts
    if (chains.length > 1) {
      const first = chains[0];
      const last = chains[chains.length - 1];
      const lastEnd = last.verts[last.verts.length - 1];
      if (_ptDist(lastEnd, first.verts[0]) < 1e-9) {
        const mergedVerts = last.verts.slice(0, last.verts.length - 1).concat(first.verts);
        chains[0] = {
          verts: mergedVerts,
          startEdge: last.startEdge,
          endEdge: first.endEdge
        };
        chains.pop();
      }
    }

    // Close each chain along the circle chord(s)
    const polys = [];
    for (let c = 0; c < chains.length; c++) {
      const ch = chains[c];
      const rawVerts = ch.verts.slice();
      const vStart = rawVerts[0];
      const vEnd = rawVerts[rawVerts.length - 1];
      let cutEdges;

      if (chains.length === 1 && ch.startEdge === ch.endEdge) {
        // Circle arc bulges across a single edge: insert exact circle arc midpoint
        const mx = 0.5 * (vEnd[0] + vStart[0]);
        const my = 0.5 * (vEnd[1] + vStart[1]);
        const mr = Math.hypot(mx, my);
        if (mr > 1e-12) {
          const arcMid = [R * (mx / mr), R * (my / mr)];
          rawVerts.push(arcMid);
          cutEdges = [[vEnd, arcMid], [arcMid, vStart]];
        } else {
          cutEdges = [[vEnd, vStart]];
        }
      } else {
        cutEdges = [[vEnd, vStart]];
      }

      // Deduplicate consecutive vertices within tolerance
      const verts = [];
      for (let k = 0; k < rawVerts.length; k++) {
        const p = rawVerts[k];
        if (verts.length === 0 || _ptDist(verts[verts.length - 1], p) > 1e-10) {
          verts.push(p);
        }
      }
      if (verts.length > 1 && _ptDist(verts[0], verts[verts.length - 1]) <= 1e-10) {
        verts.pop();
      }

      if (verts.length >= 3) {
        const geom = _polyAreaAndCentroid(verts);
        if (geom.area > 1e-11) {
          polys.push({
            verts: verts,
            cx: geom.cx,
            cy: geom.cy,
            area: geom.area,
            isCut: true,
            cutEdges: cutEdges
          });
        }
      }
    }

    return polys;
  }

  /**
   * Build exact FDM staircase, FVM cut-cell polygons, and FEM conforming
   * triangulation representations of [-1, 1]^2 minus a circular hole of
   * radius R = 0.48 at grid resolution `res` (typical range 8 .. 28).
   */
  function buildCurvedDomainComparison(res, opts) {
    const nRes = Math.max(4, Math.round(Number(res) || 16));
    const o = opts || {};
    const R = (o.R !== undefined && Number(o.R) > 0 && Number(o.R) < 0.95)
      ? Number(o.R)
      : 0.48;
    const R2 = R * R;
    const h = 2 / nRes;

    const exactArea = 4 - Math.PI * R2;
    const exactPerim = 8 + 2 * Math.PI * R;

    /* --- 1. FDM Cartesian Staircase --- */
    const active = new Array(nRes);
    for (let j = 0; j < nRes; j++) {
      active[j] = new Uint8Array(nRes);
      const cy = -1 + (j + 0.5) * h;
      for (let i = 0; i < nRes; i++) {
        const cx = -1 + (i + 0.5) * h;
        active[j][i] = (cx * cx + cy * cy >= R2) ? 1 : 0;
      }
    }

    const fdmCells = [];
    const fdmBoundarySegments = [];
    let fdmActiveCount = 0;
    let fdmPerim = 0;

    for (let j = 0; j < nRes; j++) {
      const y0 = -1 + j * h;
      const y1 = y0 + h;
      const cy = 0.5 * (y0 + y1);
      for (let i = 0; i < nRes; i++) {
        if (!active[j][i]) continue;
        fdmActiveCount++;
        const x0 = -1 + i * h;
        const x1 = x0 + h;
        const cx = 0.5 * (x0 + x1);

        let touchesCutout = false;
        // Left edge
        if (i === 0) {
          fdmPerim += h;
        } else if (!active[j][i - 1]) {
          fdmPerim += h;
          touchesCutout = true;
          fdmBoundarySegments.push([[x0, y0], [x0, y1]]);
        }
        // Right edge
        if (i === nRes - 1) {
          fdmPerim += h;
        } else if (!active[j][i + 1]) {
          fdmPerim += h;
          touchesCutout = true;
          fdmBoundarySegments.push([[x1, y0], [x1, y1]]);
        }
        // Bottom edge
        if (j === 0) {
          fdmPerim += h;
        } else if (!active[j - 1][i]) {
          fdmPerim += h;
          touchesCutout = true;
          fdmBoundarySegments.push([[x0, y0], [x1, y0]]);
        }
        // Top edge
        if (j === nRes - 1) {
          fdmPerim += h;
        } else if (!active[j + 1][i]) {
          fdmPerim += h;
          touchesCutout = true;
          fdmBoundarySegments.push([[x0, y1], [x1, y1]]);
        }

        fdmCells.push({
          i: i,
          j: j,
          x0: x0,
          y0: y0,
          x1: x1,
          y1: y1,
          cx: cx,
          cy: cy,
          isBoundary: touchesCutout
        });
      }
    }

    const fdmArea = fdmActiveCount * h * h;
    const fdmAreaErr = Math.abs(fdmArea - exactArea);
    const fdmPerimErr = Math.abs(fdmPerim - exactPerim);

    /* --- 2. FVM Cut-Cell Polygons --- */
    const fvmPolys = [];
    const fvmCutSegments = [];
    let fvmArea = 0;
    let fvmInnerPerim = 0;

    for (let j = 0; j < nRes; j++) {
      const y0 = -1 + j * h;
      const y1 = y0 + h;
      for (let i = 0; i < nRes; i++) {
        const x0 = -1 + i * h;
        const x1 = x0 + h;
        const clipped = _clipCellOutsideCircle(x0, y0, x1, y1, R);
        for (let k = 0; k < clipped.length; k++) {
          const poly = clipped[k];
          fvmPolys.push(poly);
          fvmArea += poly.area;
          for (let e = 0; e < poly.cutEdges.length; e++) {
            const seg = poly.cutEdges[e];
            fvmCutSegments.push(seg);
            fvmInnerPerim += _ptDist(seg[0], seg[1]);
          }
        }
      }
    }

    const fvmPerim = 8 + fvmInnerPerim;
    const fvmAreaErr = Math.abs(fvmArea - exactArea);
    const fvmPerimErr = Math.abs(fvmPerim - exactPerim);

    /* --- 3. FEM Conforming Radial-to-Square Triangulation --- */
    const nSide = nRes;
    const nTheta = 4 * nSide;
    const nRad = Math.max(2, Math.round(0.35 * nRes));
    const femNodes = new Array((nRad + 1) * nTheta);

    const outerPts = new Array(nTheta);
    const innerPts = new Array(nTheta);
    for (let k = 0; k < nTheta; k++) {
      const side = Math.floor(k / nSide);
      const t = -1 + (2 * (k % nSide)) / nSide;
      let ox;
      let oy;
      if (side === 0) {
        ox = 1;
        oy = t;
      } else if (side === 1) {
        ox = -t;
        oy = 1;
      } else if (side === 2) {
        ox = -1;
        oy = -t;
      } else {
        ox = t;
        oy = -1;
      }
      outerPts[k] = [ox, oy];
      const theta = Math.atan2(oy, ox);
      innerPts[k] = [R * Math.cos(theta), R * Math.sin(theta)];
    }

    for (let r = 0; r <= nRad; r++) {
      const frac = r / nRad;
      for (let k = 0; k < nTheta; k++) {
        const ip = innerPts[k];
        const op = outerPts[k];
        femNodes[r * nTheta + k] = [
          (1 - frac) * ip[0] + frac * op[0],
          (1 - frac) * ip[1] + frac * op[1]
        ];
      }
    }

    const femTris = [];
    let femArea = 0;
    for (let r = 0; r < nRad; r++) {
      for (let k = 0; k < nTheta; k++) {
        const kNext = (k + 1) % nTheta;
        const a = r * nTheta + k;
        const b = (r + 1) * nTheta + k;
        const c = (r + 1) * nTheta + kNext;
        const d = r * nTheta + kNext;

        const pa = femNodes[a];
        const pb = femNodes[b];
        const pc = femNodes[c];
        const pd = femNodes[d];

        // Choose shorter diagonal for better triangle aspect ratios
        if (_ptDist(pa, pc) <= _ptDist(pb, pd)) {
          femTris.push([a, b, c]);
          femTris.push([a, c, d]);
          femArea += 0.5 * ((pb[0] - pa[0]) * (pc[1] - pa[1]) - (pc[0] - pa[0]) * (pb[1] - pa[1]));
          femArea += 0.5 * ((pc[0] - pa[0]) * (pd[1] - pa[1]) - (pd[0] - pa[0]) * (pc[1] - pa[1]));
        } else {
          femTris.push([a, b, d]);
          femTris.push([b, c, d]);
          femArea += 0.5 * ((pb[0] - pa[0]) * (pd[1] - pa[1]) - (pd[0] - pa[0]) * (pb[1] - pa[1]));
          femArea += 0.5 * ((pc[0] - pb[0]) * (pd[1] - pb[1]) - (pd[0] - pb[0]) * (pc[1] - pb[1]));
        }
      }
    }

    const femInnerBoundary = [];
    const femOuterBoundary = [];
    let femInnerPerim = 0;
    let femOuterPerim = 0;
    for (let k = 0; k < nTheta; k++) {
      const kNext = (k + 1) % nTheta;
      const inA = femNodes[k];
      const inB = femNodes[kNext];
      femInnerBoundary.push([inA, inB]);
      femInnerPerim += _ptDist(inA, inB);

      const outA = femNodes[nRad * nTheta + k];
      const outB = femNodes[nRad * nTheta + kNext];
      femOuterBoundary.push([outA, outB]);
      femOuterPerim += _ptDist(outA, outB);
    }

    const femPerim = femOuterPerim + femInnerPerim;
    const femAreaErr = Math.abs(femArea - exactArea);
    const femPerimErr = Math.abs(femPerim - exactPerim);

    return {
      res: nRes,
      R: R,
      h: h,
      exactArea: exactArea,
      exactPerim: exactPerim,
      fdm: {
        cells: fdmCells,
        boundarySegments: fdmBoundarySegments,
        area: fdmArea,
        perim: fdmPerim,
        areaErr: fdmAreaErr,
        perimErr: fdmPerimErr,
        relAreaErr: fdmAreaErr / exactArea,
        relPerimErr: fdmPerimErr / exactPerim
      },
      fvm: {
        polys: fvmPolys,
        cutSegments: fvmCutSegments,
        area: fvmArea,
        perim: fvmPerim,
        areaErr: fvmAreaErr,
        perimErr: fvmPerimErr,
        relAreaErr: fvmAreaErr / exactArea,
        relPerimErr: fvmPerimErr / exactPerim
      },
      fem: {
        nodes: femNodes,
        tris: femTris,
        innerBoundary: femInnerBoundary,
        outerBoundary: femOuterBoundary,
        area: femArea,
        perim: femPerim,
        areaErr: femAreaErr,
        perimErr: femPerimErr,
        relAreaErr: femAreaErr / exactArea,
        relPerimErr: femPerimErr / exactPerim
      }
    };
  }

  /* ========================================================================
   * 8. Public Module Export (Browser + CommonJS)
   * ======================================================================== */

  const DK = {
    exactAdvDiff: exactAdvDiff,
    evalExact: evalExact,
    solveFDM: solveFDM,
    solveFVM: solveFVM,
    solveFEM: solveFEM,
    evalHatBasis: evalHatBasis,
    runConvergenceStudy: runConvergenceStudy,
    buildCurvedDomainComparison: buildCurvedDomainComparison
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DK;
  }
  if (typeof window !== 'undefined') {
    window.DiscretizationKernels = DK;
  } else if (root && typeof root === 'object') {
    root.DiscretizationKernels = DK;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
