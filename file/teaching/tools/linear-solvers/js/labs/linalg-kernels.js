/**
 * linalg-kernels.js
 * Pure JavaScript double-precision Numerical Linear Algebra kernel library
 * for the Linear Solvers interactive educational slide deck.
 *
 * UMD-compatible: attaches to `window.LinAlgKernels` in browsers and exports
 * via `module.exports` in CommonJS / Node.js environments.
 *
 * All algorithms are mathematically authentic in IEEE-754 double precision:
 *   - No synthetic convergence curves or fake residuals
 *   - Every iterative solver verifies the true relative residual before setting
 *     `converged = true` and returns structured diagnostics
 *   - Singular, breakdown, non-SPD, and indefinite cases are handled cleanly
 *     without NaN or Infinity propagation
 */
(function (factory) {
  'use strict';
  var K = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = K;
  }
  if (typeof window !== 'undefined') {
    window.LinAlgKernels = K;
  } else if (typeof globalThis !== 'undefined') {
    globalThis.LinAlgKernels = K;
  }
})(function () {
  'use strict';

  var EPS = 2.220446049250313e-16;

  // =========================================================================
  // Internal Utilities & Deterministic PRNG
  // =========================================================================

  function createRng(seed) {
    var s = (seed >>> 0) || 0x12345678;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function zeros(n) {
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = 0;
    return out;
  }

  function zeroMatrix(m, n) {
    var M = new Array(m);
    for (var i = 0; i < m; i++) {
      var row = new Array(n);
      for (var j = 0; j < n; j++) row[j] = 0;
      M[i] = row;
    }
    return M;
  }

  function eye(n) {
    var I = zeroMatrix(n, n);
    for (var i = 0; i < n; i++) I[i][i] = 1;
    return I;
  }

  function vecCopy(x) {
    var n = x.length;
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = x[i];
    return out;
  }

  function vecSub(x, y) {
    var n = x.length;
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = x[i] - y[i];
    return out;
  }

  function vecAdd(x, y) {
    var n = x.length;
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = x[i] + y[i];
    return out;
  }

  function vecScale(a, x) {
    var n = x.length;
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = a * x[i];
    return out;
  }

  function matSub(A, B) {
    var m = A.length;
    var n = m > 0 ? A[0].length : 0;
    var C = new Array(m);
    for (var i = 0; i < m; i++) {
      var row = new Array(n);
      for (var j = 0; j < n; j++) row[j] = A[i][j] - B[i][j];
      C[i] = row;
    }
    return C;
  }

  function relTrueError(x, xTrue, xTrueNorm) {
    var diffNorm = norm2(vecSub(x, xTrue));
    return xTrueNorm > 0 ? diffNorm / xTrueNorm : diffNorm;
  }

  function isCSR(obj) {
    return !!(
      obj &&
      typeof obj === 'object' &&
      !Array.isArray(obj) &&
      Array.isArray(obj.val) &&
      Array.isArray(obj.colIdx) &&
      Array.isArray(obj.rowPtr)
    );
  }

  function ensureCSR(matOrCsr) {
    if (isCSR(matOrCsr)) return matOrCsr;
    if (matOrCsr && isCSR(matOrCsr.csr)) return matOrCsr.csr;
    if (Array.isArray(matOrCsr)) return denseToCSR(matOrCsr, 0);
    throw new Error('Expected CSR matrix object or dense 2D matrix');
  }

  function asMatVec(matvecOrCsr) {
    if (typeof matvecOrCsr === 'function') return matvecOrCsr;
    if (isCSR(matvecOrCsr)) {
      return function (v) { return csrMatVec(matvecOrCsr, v); };
    }
    if (matvecOrCsr && isCSR(matvecOrCsr.csr)) {
      return function (v) { return csrMatVec(matvecOrCsr.csr, v); };
    }
    if (Array.isArray(matvecOrCsr)) {
      return function (v) { return matVec(matvecOrCsr, v); };
    }
    throw new Error('Expected matvec function, CSR matrix, or dense 2D matrix');
  }

  function asPrecond(precond) {
    if (!precond) {
      return function (v) { return vecCopy(v); };
    }
    if (typeof precond === 'function') return precond;
    if (typeof precond.apply === 'function') {
      return function (v) { return precond.apply(v); };
    }
    throw new Error('Preconditioner must be null, a function, or an object with .apply(v)');
  }

  function unwrapAdjList(adjOrGraph) {
    if (Array.isArray(adjOrGraph)) return adjOrGraph;
    if (adjOrGraph && Array.isArray(adjOrGraph.adjList)) return adjOrGraph.adjList;
    throw new Error('Expected adjacency list array or graph object with .adjList');
  }

  function buildDeterministicOrthogonal(n, seed) {
    var rng = createRng(seed);
    var Q = eye(n);
    for (var k = 0; k < n; k++) {
      var v = new Array(n);
      for (var i = 0; i < n; i++) {
        // Box-Muller-like bounded centered values
        v[i] = (rng() + rng() + rng() - 1.5);
      }
      var vNorm = norm2(v);
      if (vNorm < 1e-12) continue;
      for (var j = 0; j < n; j++) v[j] /= vNorm;
      // Right-multiply Q <- Q * (I - 2 v v^T)
      for (var r = 0; r < n; r++) {
        var d = 0;
        var row = Q[r];
        for (var c = 0; c < n; c++) d += row[c] * v[c];
        var twoD = 2 * d;
        for (var c2 = 0; c2 < n; c2++) row[c2] -= twoD * v[c2];
      }
    }
    return Q;
  }

  // =========================================================================
  // 1. Vector & Dense Matrix Basics
  // =========================================================================

  function dot(x, y) {
    var s = 0;
    var n = x.length;
    for (var i = 0; i < n; i++) s += x[i] * y[i];
    return s;
  }

  function norm2(x) {
    var n = x.length;
    var scale = 0;
    for (var i = 0; i < n; i++) {
      var ax = Math.abs(x[i]);
      if (ax > scale) scale = ax;
    }
    if (scale === 0) return 0;
    if (!Number.isFinite(scale)) return scale;
    var ssq = 0;
    for (var j = 0; j < n; j++) {
      var r = x[j] / scale;
      ssq += r * r;
    }
    return scale * Math.sqrt(ssq);
  }

  function normInf(x) {
    var m = 0;
    var n = x.length;
    for (var i = 0; i < n; i++) {
      var ax = Math.abs(x[i]);
      if (ax > m) m = ax;
    }
    return m;
  }

  function axpy(a, x, y) {
    var n = x.length;
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = a * x[i] + y[i];
    return out;
  }

  function cloneMatrix(A) {
    var m = A.length;
    var out = new Array(m);
    for (var i = 0; i < m; i++) {
      var row = A[i];
      var n = row.length;
      var copy = new Array(n);
      for (var j = 0; j < n; j++) copy[j] = row[j];
      out[i] = copy;
    }
    return out;
  }

  function matVec(A, x) {
    var m = A.length;
    var out = new Array(m);
    for (var i = 0; i < m; i++) {
      var row = A[i];
      var n = row.length;
      var s = 0;
      for (var j = 0; j < n; j++) s += row[j] * x[j];
      out[i] = s;
    }
    return out;
  }

  function matMul(A, B) {
    var m = A.length;
    if (m === 0) return [];
    var p = A[0].length;
    var n = B.length > 0 ? B[0].length : 0;
    var C = zeroMatrix(m, n);
    for (var i = 0; i < m; i++) {
      var Ai = A[i];
      var Ci = C[i];
      for (var k = 0; k < p; k++) {
        var aik = Ai[k];
        if (aik === 0) continue;
        var Bk = B[k];
        for (var j = 0; j < n; j++) {
          Ci[j] += aik * Bk[j];
        }
      }
    }
    return C;
  }

  function transpose(A) {
    var m = A.length;
    if (m === 0) return [];
    var n = A[0].length;
    var AT = zeroMatrix(n, m);
    for (var i = 0; i < m; i++) {
      var Ai = A[i];
      for (var j = 0; j < n; j++) AT[j][i] = Ai[j];
    }
    return AT;
  }

  function frobeniusNorm(A) {
    var m = A.length;
    var scale = 0;
    for (var i = 0; i < m; i++) {
      var row = A[i];
      for (var j = 0; j < row.length; j++) {
        var av = Math.abs(row[j]);
        if (av > scale) scale = av;
      }
    }
    if (scale === 0) return 0;
    if (!Number.isFinite(scale)) return scale;
    var ssq = 0;
    for (var r = 0; r < m; r++) {
      var rr = A[r];
      for (var c = 0; c < rr.length; c++) {
        var q = rr[c] / scale;
        ssq += q * q;
      }
    }
    return scale * Math.sqrt(ssq);
  }

  function residualNorm(A, x, b) {
    var mv = asMatVec(A);
    var Ax = mv(x);
    var r = vecSub(b, Ax);
    var abs = norm2(r);
    var bNorm = norm2(b);
    var rel = bNorm > 0 ? abs / bNorm : abs;
    return { abs: abs, rel: rel, absolute: abs, relative: rel, r: r };
  }

  // =========================================================================
  // 2. Direct Factorizations (Part I)
  // =========================================================================

  function luFactorDenseFast(A, pivot, tol) {
    var n = A.length;
    var U = cloneMatrix(A);
    var L = eye(n);
    var P = new Array(n);
    for (var idx = 0; idx < n; idx++) P[idx] = idx;
    var breakdown = false;
    var breakdownStep = -1;

    for (var k = 0; k < n - 1; k++) {
      var pivotRow = k;
      if (pivot) {
        var maxAbs = Math.abs(U[k][k]);
        for (var r = k + 1; r < n; r++) {
          var v = Math.abs(U[r][k]);
          if (v > maxAbs) {
            maxAbs = v;
            pivotRow = r;
          }
        }
      }
      if (pivotRow !== k) {
        var tmpRow = U[k];
        U[k] = U[pivotRow];
        U[pivotRow] = tmpRow;
        var tmpP = P[k];
        P[k] = P[pivotRow];
        P[pivotRow] = tmpP;
        for (var jSwap = 0; jSwap < k; jSwap++) {
          var tmpL = L[k][jSwap];
          L[k][jSwap] = L[pivotRow][jSwap];
          L[pivotRow][jSwap] = tmpL;
        }
      }
      var pivotVal = U[k][k];
      if (!Number.isFinite(pivotVal) || Math.abs(pivotVal) < tol) {
        breakdown = true;
        breakdownStep = k;
        break;
      }
      for (var i = k + 1; i < n; i++) {
        var mult = U[i][k] / pivotVal;
        L[i][k] = mult;
        U[i][k] = 0;
        var Ui = U[i];
        var Uk = U[k];
        for (var j = k + 1; j < n; j++) {
          Ui[j] -= mult * Uk[j];
        }
      }
    }
    if (!breakdown && n > 0 && (!Number.isFinite(U[n - 1][n - 1]) || Math.abs(U[n - 1][n - 1]) < tol)) {
      breakdown = true;
      breakdownStep = n - 1;
    }
    return { L: L, U: U, P: P, breakdown: breakdown, breakdownStep: breakdownStep };
  }

  function luFactorSteps(A, opts) {
    var options = opts || {};
    var pivot = options.pivot !== undefined ? !!options.pivot : true;
    var tol = options.tol !== undefined ? options.tol : 1e-14;

    var n = A.length;
    var U = cloneMatrix(A);
    var L = eye(n);
    var P = new Array(n);
    for (var p0 = 0; p0 < n; p0++) P[p0] = p0;

    var maxA = 0;
    for (var r0 = 0; r0 < n; r0++) {
      for (var c0 = 0; c0 < n; c0++) {
        var av = Math.abs(A[r0][c0]);
        if (av > maxA) maxA = av;
      }
    }
    var maxU = maxA;
    var steps = [];
    var breakdown = false;
    var breakdownStep = -1;

    for (var k = 0; k < n - 1; k++) {
      var pivotRow = k;
      if (pivot) {
        var best = Math.abs(U[k][k]);
        for (var r = k + 1; r < n; r++) {
          var cand = Math.abs(U[r][k]);
          if (cand > best) {
            best = cand;
            pivotRow = r;
          }
        }
      }
      var swapped = pivotRow !== k;
      if (swapped) {
        var tmpU = U[k];
        U[k] = U[pivotRow];
        U[pivotRow] = tmpU;

        var tmpP = P[k];
        P[k] = P[pivotRow];
        P[pivotRow] = tmpP;

        for (var jS = 0; jS < k; jS++) {
          var tmpL = L[k][jS];
          L[k][jS] = L[pivotRow][jS];
          L[pivotRow][jS] = tmpL;
        }
      }

      var pivotVal = U[k][k];
      var multipliers = zeros(n);

      if (!Number.isFinite(pivotVal) || Math.abs(pivotVal) < tol) {
        breakdown = true;
        breakdownStep = k;
        steps.push({
          k: k,
          pivotRow: pivotRow,
          pivotVal: pivotVal,
          swapped: swapped,
          L: cloneMatrix(L),
          U: cloneMatrix(U),
          P: P.slice(),
          activeRow: k,
          multipliers: multipliers,
          growthFactor: maxA > 0 ? maxU / maxA : 1,
          breakdown: true
        });
        break;
      }

      for (var i = k + 1; i < n; i++) {
        var mult = U[i][k] / pivotVal;
        L[i][k] = mult;
        multipliers[i] = mult;
        U[i][k] = 0;
        var Ui = U[i];
        var Uk = U[k];
        for (var j = k + 1; j < n; j++) {
          var val = Ui[j] - mult * Uk[j];
          Ui[j] = val;
          var absVal = Math.abs(val);
          if (absVal > maxU) maxU = absVal;
        }
      }

      steps.push({
        k: k,
        pivotRow: pivotRow,
        pivotVal: pivotVal,
        swapped: swapped,
        L: cloneMatrix(L),
        U: cloneMatrix(U),
        P: P.slice(),
        activeRow: k,
        multipliers: multipliers,
        growthFactor: maxA > 0 ? maxU / maxA : 1,
        breakdown: false
      });
    }

    if (!breakdown && n > 0 && (!Number.isFinite(U[n - 1][n - 1]) || Math.abs(U[n - 1][n - 1]) < tol)) {
      breakdown = true;
      breakdownStep = n - 1;
    }

    // Backward error ||PA - LU||_F / ||A||_F
    var PA = new Array(n);
    for (var pr = 0; pr < n; pr++) PA[pr] = A[P[pr]].slice();
    var LU = matMul(L, U);
    var normA = frobeniusNorm(A);
    var diffNorm = frobeniusNorm(matSub(PA, LU));
    var backwardError = normA > 0 ? diffNorm / normA : diffNorm;
    var growthFactor = maxA > 0 ? maxU / maxA : 1;

    return {
      steps: steps,
      L: L,
      U: U,
      P: P,
      breakdown: breakdown,
      breakdownStep: breakdownStep,
      growthFactor: growthFactor,
      backwardError: backwardError
    };
  }

  function luSolve(L, U, P, b) {
    var n = L.length;
    var pb = new Array(n);
    for (var i = 0; i < n; i++) {
      pb[i] = P ? b[P[i]] : b[i];
    }

    // Forward substitution: L y = P b
    var y = new Array(n);
    for (var r = 0; r < n; r++) {
      var s = pb[r];
      var Lr = L[r];
      for (var c = 0; c < r; c++) s -= Lr[c] * y[c];
      var ldiag = Lr[r];
      if (!Number.isFinite(ldiag) || Math.abs(ldiag) <= 1e-300) return null;
      y[r] = s / ldiag;
    }

    // Back substitution: U x = y
    var x = new Array(n);
    for (var i2 = n - 1; i2 >= 0; i2--) {
      var s2 = y[i2];
      var Ui = U[i2];
      for (var j2 = i2 + 1; j2 < n; j2++) s2 -= Ui[j2] * x[j2];
      var udiag = Ui[i2];
      if (!Number.isFinite(udiag) || Math.abs(udiag) <= 1e-300) return null;
      x[i2] = s2 / udiag;
    }
    return x;
  }

  function choleskyFactor(A) {
    var n = A.length;
    var L = zeroMatrix(n, n);
    var normA = frobeniusNorm(A);
    var symErr = frobeniusNorm(matSub(A, transpose(A)));
    if (normA > 0 && symErr / normA > 1e-8) {
      return {
        L: L,
        spd: false,
        failIndex: 0,
        minPivot: null,
        failPivotVal: null,
        residualError: null,
        reason: 'not_symmetric'
      };
    }

    var diagMax = 0;
    for (var d = 0; d < n; d++) {
      var ad = Math.abs(A[d][d]);
      if (ad > diagMax) diagMax = ad;
    }
    var pivTol = 1e-14 * Math.max(diagMax, 1e-16);

    var spd = true;
    var failIndex = -1;
    var minPivot = Infinity;
    var failPivotVal = null;

    for (var j = 0; j < n; j++) {
      var sum = A[j][j];
      var Lj = L[j];
      for (var k = 0; k < j; k++) sum -= Lj[k] * Lj[k];
      if (sum < minPivot) minPivot = sum;

      if (!Number.isFinite(sum) || sum <= pivTol) {
        spd = false;
        failIndex = j;
        failPivotVal = sum;
        break;
      }

      var ljj = Math.sqrt(sum);
      Lj[j] = ljj;

      for (var i = j + 1; i < n; i++) {
        var s = A[i][j];
        var Li = L[i];
        for (var k2 = 0; k2 < j; k2++) s -= Li[k2] * Lj[k2];
        Li[j] = s / ljj;
      }
    }

    var residualError = null;
    if (spd) {
      var LLT = matMul(L, transpose(L));
      var err = frobeniusNorm(matSub(A, LLT));
      residualError = normA > 0 ? err / normA : err;
    }
    if (n === 0) minPivot = 0;

    return {
      L: L,
      spd: spd,
      failIndex: failIndex,
      minPivot: minPivot,
      failPivotVal: failPivotVal,
      residualError: residualError
    };
  }

  function choleskySolve(L, b) {
    var n = L.length;
    var y = new Array(n);
    for (var i = 0; i < n; i++) {
      var s = b[i];
      var Li = L[i];
      for (var j = 0; j < i; j++) s -= Li[j] * y[j];
      if (Math.abs(Li[i]) <= 1e-300) return null;
      y[i] = s / Li[i];
    }
    var x = new Array(n);
    for (var i2 = n - 1; i2 >= 0; i2--) {
      var s2 = y[i2];
      for (var j2 = i2 + 1; j2 < n; j2++) s2 -= L[j2][i2] * x[j2];
      if (Math.abs(L[i2][i2]) <= 1e-300) return null;
      x[i2] = s2 / L[i2][i2];
    }
    return x;
  }

  function ldltFactor(A) {
    var n = A.length;
    var L = eye(n);
    var D = zeros(n);
    var normA = frobeniusNorm(A);
    var tol = 1e-14 * Math.max(normA, 1e-16);

    var breakdown = false;
    var breakdownIndex = -1;

    for (var j = 0; j < n; j++) {
      var sum = A[j][j];
      var Lj = L[j];
      for (var k = 0; k < j; k++) sum -= Lj[k] * Lj[k] * D[k];
      D[j] = sum;

      var v = new Array(n);
      var maxOff = 0;
      for (var i = j + 1; i < n; i++) {
        var s = A[i][j];
        var Li = L[i];
        for (var k2 = 0; k2 < j; k2++) s -= Li[k2] * Lj[k2] * D[k2];
        v[i] = s;
        var absS = Math.abs(s);
        if (absS > maxOff) maxOff = absS;
      }

      if (!Number.isFinite(D[j]) || Math.abs(D[j]) < tol) {
        if (maxOff < tol) {
          // Consistent rank-deficient symmetric pivot (no off-diagonal coupling)
          D[j] = 0;
          for (var iZero = j + 1; iZero < n; iZero++) L[iZero][j] = 0;
        } else {
          // Zero pivot with nonzero off-diagonal (e.g. saddle-point block)
          D[j] = 0;
          breakdown = true;
          breakdownIndex = j;
          break;
        }
      } else {
        for (var i2 = j + 1; i2 < n; i2++) {
          L[i2][j] = v[i2] / D[j];
        }
      }
    }

    var pos = 0, zero = 0, neg = 0;
    var countLimit = breakdown ? breakdownIndex + 1 : n;
    for (var dIdx = 0; dIdx < countLimit; dIdx++) {
      if (D[dIdx] > tol) pos++;
      else if (D[dIdx] < -tol) neg++;
      else zero++;
    }

    var residualError = null;
    if (!breakdown) {
      // Reconstruct L * diag(D) * L^T
      var LD = zeroMatrix(n, n);
      for (var r = 0; r < n; r++) {
        for (var c = 0; c <= r; c++) LD[r][c] = L[r][c] * D[c];
      }
      var LDLT = matMul(LD, transpose(L));
      var err = frobeniusNorm(matSub(A, LDLT));
      residualError = normA > 0 ? err / normA : err;
    }

    return {
      L: L,
      D: D,
      inertia: { pos: pos, zero: zero, neg: neg },
      breakdown: breakdown,
      breakdownIndex: breakdownIndex,
      residualError: residualError
    };
  }

  function householderVector(x) {
    var len = x.length;
    var xScale = normInf(x);
    var v = zeros(len);
    if (len === 0) return { v: v, beta: 0 };
    if (xScale === 0) {
      v[0] = 1;
      return { v: v, beta: 0 };
    }

    var xs = new Array(len);
    for (var i = 0; i < len; i++) xs[i] = x[i] / xScale;

    var sigma = 0;
    for (var i2 = 1; i2 < len; i2++) sigma += xs[i2] * xs[i2];
    for (var i3 = 1; i3 < len; i3++) v[i3] = xs[i3];
    v[0] = 1;

    if (sigma === 0 && xs[0] >= 0) {
      return { v: v, beta: 0 };
    }
    if (sigma === 0 && xs[0] < 0) {
      return { v: v, beta: 2 };
    }

    var mu = Math.sqrt(xs[0] * xs[0] + sigma);
    var v0;
    if (xs[0] <= 0) {
      v0 = xs[0] - mu;
    } else {
      v0 = -sigma / (xs[0] + mu);
    }
    var beta = (2 * v0 * v0) / (sigma + v0 * v0);
    v[0] = 1;
    for (var i4 = 1; i4 < len; i4++) v[i4] = xs[i4] / v0;
    return { v: v, beta: beta };
  }

  function qrHouseholder(A) {
    var m = A.length;
    var n = m > 0 ? A[0].length : 0;
    var R = cloneMatrix(A);
    var Q = eye(m);
    var steps = [];
    var numSteps = m === n ? Math.max(0, n - 1) : Math.min(m, n);

    for (var k = 0; k < numSteps; k++) {
      var len = m - k;
      var x = new Array(len);
      for (var i = 0; i < len; i++) x[i] = R[k + i][k];

      var hh = householderVector(x);
      var v = hh.v;
      var beta = hh.beta;

      // Apply H_k from left to R[k..m-1][k..n-1]
      if (beta !== 0) {
        for (var j = k; j < n; j++) {
          var s = 0;
          for (var r = 0; r < len; r++) s += v[r] * R[k + r][j];
          var bs = beta * s;
          for (var r2 = 0; r2 < len; r2++) R[k + r2][j] -= bs * v[r2];
        }
        // Apply H_k from right to Q[0..m-1][k..m-1]
        for (var qr = 0; qr < m; qr++) {
          var Qrow = Q[qr];
          var sq = 0;
          for (var c = 0; c < len; c++) sq += Qrow[k + c] * v[c];
          var bsq = beta * sq;
          for (var c2 = 0; c2 < len; c2++) Qrow[k + c2] -= bsq * v[c2];
        }
      }
      // Clean exact subdiagonal zeros in column k
      for (var z = k + 1; z < m; z++) R[z][k] = 0;

      // Build explicit full-length v and Hk = I - beta v v^T for inspection
      var vFull = zeros(m);
      for (var vi = 0; vi < len; vi++) vFull[k + vi] = v[vi];
      var Hk = eye(m);
      if (beta !== 0) {
        for (var hr = 0; hr < len; hr++) {
          for (var hc = 0; hc < len; hc++) {
            Hk[k + hr][k + hc] -= beta * v[hr] * v[hc];
          }
        }
      }

      steps.push({
        k: k,
        v: vFull,
        beta: beta,
        Hk: Hk,
        Rk: cloneMatrix(R),
        Qk: cloneMatrix(Q)
      });
    }

    var QtQ = matMul(transpose(Q), Q);
    var orthoError = frobeniusNorm(matSub(QtQ, eye(m)));
    var normA = frobeniusNorm(A);
    var factDiff = frobeniusNorm(matSub(A, matMul(Q, R)));
    var factError = normA > 0 ? factDiff / normA : factDiff;

    return {
      Q: Q,
      R: R,
      steps: steps,
      orthoError: orthoError,
      factError: factError
    };
  }

  function qrGivens(A) {
    var m = A.length;
    var n = m > 0 ? A[0].length : 0;
    var R = cloneMatrix(A);
    var Q = eye(m);
    var rotations = [];
    var colLimit = Math.min(m - 1, n);

    for (var col = 0; col < colLimit; col++) {
      for (var row = m - 1; row > col; row--) {
        var i = row - 1;
        var j = row;
        var a = R[i][col];
        var b = R[j][col];
        if (Math.abs(b) <= 1e-300) {
          R[j][col] = 0;
          continue;
        }
        var r = Math.hypot(a, b);
        var c = a / r;
        var s = b / r;
        var angle = Math.atan2(s, c);

        // Apply Givens rotation from left to rows (i, j) of R
        var Ri = R[i];
        var Rj = R[j];
        for (var k = col; k < n; k++) {
          var ri = Ri[k];
          var rj = Rj[k];
          Ri[k] = c * ri + s * rj;
          Rj[k] = -s * ri + c * rj;
        }
        R[j][col] = 0;

        // Apply transpose Givens rotation from right to cols (i, j) of Q
        for (var qr = 0; qr < m; qr++) {
          var Qr = Q[qr];
          var qi = Qr[i];
          var qj = Qr[j];
          Qr[i] = c * qi + s * qj;
          Qr[j] = -s * qi + c * qj;
        }

        rotations.push({ i: i, j: j, col: col, c: c, s: s, angle: angle });
      }
    }

    var QtQ = matMul(transpose(Q), Q);
    var orthoError = frobeniusNorm(matSub(QtQ, eye(m)));
    var normA = frobeniusNorm(A);
    var factDiff = frobeniusNorm(matSub(A, matMul(Q, R)));
    var factError = normA > 0 ? factDiff / normA : factDiff;

    return {
      Q: Q,
      R: R,
      rotations: rotations,
      orthoError: orthoError,
      factError: factError
    };
  }

  function qrGramSchmidt(A, modified) {
    var m = A.length;
    var n = m > 0 ? A[0].length : 0;
    var useModified = !!modified;
    var Q = zeroMatrix(m, n);
    var R = zeroMatrix(n, n);

    for (var j = 0; j < n; j++) {
      var aj = new Array(m);
      for (var r = 0; r < m; r++) aj[r] = A[r][j];
      var v = aj.slice();

      if (!useModified) {
        // Classical Gram-Schmidt: inner products against original column A[:, j]
        for (var i = 0; i < j; i++) {
          var rij = 0;
          for (var r2 = 0; r2 < m; r2++) rij += Q[r2][i] * aj[r2];
          R[i][j] = rij;
        }
        for (var i2 = 0; i2 < j; i2++) {
          var rij2 = R[i2][j];
          for (var r3 = 0; r3 < m; r3++) v[r3] -= rij2 * Q[r3][i2];
        }
      } else {
        // Modified Gram-Schmidt: inner products against sequentially orthogonalized v
        for (var i3 = 0; i3 < j; i3++) {
          var rij3 = 0;
          for (var r4 = 0; r4 < m; r4++) rij3 += Q[r4][i3] * v[r4];
          R[i3][j] = rij3;
          for (var r5 = 0; r5 < m; r5++) v[r5] -= rij3 * Q[r5][i3];
        }
      }

      var rjj = norm2(v);
      R[j][j] = rjj;
      if (rjj > 1e-300) {
        for (var r6 = 0; r6 < m; r6++) Q[r6][j] = v[r6] / rjj;
      } else {
        for (var r7 = 0; r7 < m; r7++) Q[r7][j] = 0;
      }
    }

    var QtQ = matMul(transpose(Q), Q);
    var orthoError = frobeniusNorm(matSub(QtQ, eye(n)));
    var normA = frobeniusNorm(A);
    var factDiff = frobeniusNorm(matSub(A, matMul(Q, R)));
    var factError = normA > 0 ? factDiff / normA : factDiff;

    return {
      Q: Q,
      R: R,
      orthoError: orthoError,
      factError: factError
    };
  }

  function svd2x2(A) {
    var a = A[0][0], b = A[0][1];
    var c = A[1][0], d = A[1][1];

    var E = 0.5 * (a + d);
    var F = 0.5 * (a - d);
    var G = 0.5 * (c + b);
    var H = 0.5 * (c - b);

    var Q = Math.hypot(E, H);
    var R = Math.hypot(F, G);
    var det = a * d - b * c;

    var s1 = Q + R;
    // Use |det| / s1 to preserve accuracy when s2 << s1 without squaring kappa
    var s2 = s1 > 0 ? Math.min(Math.abs(det) / s1, s1) : 0;

    var a1 = Math.atan2(G, F);
    var a2 = Math.atan2(H, E);
    var phi = 0.5 * (a1 + a2);
    var psi = 0.5 * (a1 - a2);

    var cPhi = Math.cos(phi), sPhi = Math.sin(phi);
    var cPsi = Math.cos(psi), sPsi = Math.sin(psi);

    var sign2 = det < 0 ? -1 : 1;
    var U = [
      [cPhi, -sign2 * sPhi],
      [sPhi, sign2 * cPhi]
    ];
    var V = [
      [cPsi, -sPsi],
      [sPsi, cPsi]
    ];

    var kappa = s1 > 0 ? s1 / Math.max(s2, 1e-15) : Infinity;

    return {
      U: U,
      S: [s1, s2],
      V: V,
      kappa: kappa,
      det: det
    };
  }

  function buildIllConditionedMatrix(n, logKappa, seed) {
    var s0 = seed !== undefined ? seed : 20260417;
    var U = buildDeterministicOrthogonal(n, s0);
    var V = buildDeterministicOrthogonal(n, s0 + 7919);

    var sigma = new Array(n);
    if (n === 1) {
      sigma[0] = 1;
    } else {
      for (var i = 0; i < n; i++) {
        sigma[i] = Math.pow(10, -logKappa * (i / (n - 1)));
      }
    }

    // Form A = U * diag(sigma) * V^T
    var US = zeroMatrix(n, n);
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) US[r][c] = U[r][c] * sigma[c];
    }
    return matMul(US, transpose(V));
  }

  // =========================================================================
  // 3. Sparse Matrix Formats, Graph Elimination & Reorderings (Part II)
  // =========================================================================

  function denseToCOO(A, tol) {
    var t = tol !== undefined ? tol : 0;
    var n = A.length;
    var m = n > 0 ? A[0].length : 0;
    var val = [];
    var rowIdx = [];
    var colIdx = [];
    for (var i = 0; i < n; i++) {
      var row = A[i];
      for (var j = 0; j < m; j++) {
        if (Math.abs(row[j]) > t) {
          val.push(row[j]);
          rowIdx.push(i);
          colIdx.push(j);
        }
      }
    }
    return { n: n, m: m, val: val, rowIdx: rowIdx, colIdx: colIdx, nnz: val.length };
  }

  function denseToCSR(A, tol) {
    var t = tol !== undefined ? tol : 0;
    var n = A.length;
    var m = n > 0 ? A[0].length : 0;
    var val = [];
    var colIdx = [];
    var rowPtr = new Array(n + 1);
    rowPtr[0] = 0;
    for (var i = 0; i < n; i++) {
      var row = A[i];
      for (var j = 0; j < m; j++) {
        if (Math.abs(row[j]) > t) {
          val.push(row[j]);
          colIdx.push(j);
        }
      }
      rowPtr[i + 1] = val.length;
    }
    return { n: n, m: m, val: val, colIdx: colIdx, rowPtr: rowPtr, nnz: val.length };
  }

  function denseToCSC(A, tol) {
    var t = tol !== undefined ? tol : 0;
    var n = A.length;
    var m = n > 0 ? A[0].length : 0;
    var val = [];
    var rowIdx = [];
    var colPtr = new Array(m + 1);
    colPtr[0] = 0;
    for (var j = 0; j < m; j++) {
      for (var i = 0; i < n; i++) {
        if (Math.abs(A[i][j]) > t) {
          val.push(A[i][j]);
          rowIdx.push(i);
        }
      }
      colPtr[j + 1] = val.length;
    }
    return { n: n, m: m, val: val, rowIdx: rowIdx, colPtr: colPtr, nnz: val.length };
  }

  function denseToBSR(A, blockSize, tol) {
    var bs = Math.max(1, Math.floor(blockSize || 2));
    var t = tol !== undefined ? tol : 0;
    var n = A.length;
    var m = n > 0 ? A[0].length : 0;
    var nBlocks = Math.ceil(n / bs);
    var mBlocks = Math.ceil(m / bs);
    var blockRowPtr = new Array(nBlocks + 1);
    blockRowPtr[0] = 0;
    var blockColIdx = [];
    var blocks = [];

    for (var bi = 0; bi < nBlocks; bi++) {
      for (var bj = 0; bj < mBlocks; bj++) {
        var hasNz = false;
        var blk = zeroMatrix(bs, bs);
        for (var r = 0; r < bs; r++) {
          var row = bi * bs + r;
          if (row >= n) continue;
          for (var c = 0; c < bs; c++) {
            var col = bj * bs + c;
            if (col >= m) continue;
            var v = A[row][col];
            blk[r][c] = v;
            if (Math.abs(v) > t) hasNz = true;
          }
        }
        if (hasNz) {
          blockColIdx.push(bj);
          blocks.push(blk);
        }
      }
      blockRowPtr[bi + 1] = blockColIdx.length;
    }

    var nnzBlocks = blockColIdx.length;
    var storedScalars = nnzBlocks * bs * bs;

    return {
      n: n,
      m: m,
      blockSize: bs,
      nBlocks: nBlocks,
      mBlocks: mBlocks,
      blockRowPtr: blockRowPtr,
      blockColIdx: blockColIdx,
      blocks: blocks,
      nnzBlocks: nnzBlocks,
      storedScalars: storedScalars
    };
  }

  function csrMatVec(csr, x) {
    var n = csr.n;
    var val = csr.val;
    var colIdx = csr.colIdx;
    var rowPtr = csr.rowPtr;
    var y = new Array(n);
    for (var i = 0; i < n; i++) {
      var s = 0;
      var pEnd = rowPtr[i + 1];
      for (var p = rowPtr[i]; p < pEnd; p++) {
        s += val[p] * x[colIdx[p]];
      }
      y[i] = s;
    }
    return y;
  }

  function csrToDense(csr) {
    var n = csr.n;
    var m = csr.m !== undefined ? csr.m : n;
    var A = zeroMatrix(n, m);
    for (var i = 0; i < n; i++) {
      for (var p = csr.rowPtr[i]; p < csr.rowPtr[i + 1]; p++) {
        A[i][csr.colIdx[p]] += csr.val[p];
      }
    }
    return A;
  }

  function graphToCSR(adjOrGraph, diagVal, offVal) {
    var adjList = unwrapAdjList(adjOrGraph);
    var N = adjList.length;
    var off = offVal !== undefined ? offVal : -1;

    var val = [];
    var colIdx = [];
    var rowPtr = new Array(N + 1);
    rowPtr[0] = 0;

    for (var i = 0; i < N; i++) {
      var nbrs = adjList[i];
      var cols = [];
      var seen = new Set();
      seen.add(i);
      cols.push(i);
      for (var k = 0; k < nbrs.length; k++) {
        var nb = nbrs[k];
        if (!seen.has(nb)) {
          seen.add(nb);
          cols.push(nb);
        }
      }
      cols.sort(function (a, b) { return a - b; });

      var diag;
      if (diagVal === undefined || diagVal === null) {
        diag = (cols.length - 1) * Math.abs(off) + 1;
      } else if (typeof diagVal === 'function') {
        diag = diagVal(i, cols.length - 1);
      } else if (Array.isArray(diagVal)) {
        diag = diagVal[i];
      } else {
        diag = diagVal;
      }

      for (var c = 0; c < cols.length; c++) {
        var col = cols[c];
        colIdx.push(col);
        val.push(col === i ? diag : off);
      }
      rowPtr[i + 1] = val.length;
    }

    return { n: N, m: N, val: val, colIdx: colIdx, rowPtr: rowPtr, nnz: val.length };
  }

  function buildGrid2DGraph(nx, ny, stencil) {
    var is9 = stencil === 9 || stencil === '9' || stencil === '9pt' || stencil === '9-point';
    var N = nx * ny;
    var adjList = new Array(N);
    var coords = new Array(N);

    var offsets = is9
      ? [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]
      : [[0, -1], [-1, 0], [1, 0], [0, 1]];

    for (var iy = 0; iy < ny; iy++) {
      for (var ix = 0; ix < nx; ix++) {
        var id = iy * nx + ix;
        coords[id] = { x: ix, y: iy };
        var nbrs = [];
        for (var o = 0; o < offsets.length; o++) {
          var jx = ix + offsets[o][0];
          var jy = iy + offsets[o][1];
          if (jx >= 0 && jx < nx && jy >= 0 && jy < ny) {
            nbrs.push(jy * nx + jx);
          }
        }
        nbrs.sort(function (a, b) { return a - b; });
        adjList[id] = nbrs;
      }
    }

    var diagVal = is9 ? 8 : 4;
    var csr = graphToCSR(adjList, diagVal, -1);

    return {
      n: N,
      nx: nx,
      ny: ny,
      stencil: is9 ? 9 : 5,
      adjList: adjList,
      coords: coords,
      csr: csr
    };
  }

  function buildArrowGraph(n, opts) {
    var options = opts || {};
    var hub = 0;
    if (options.hub === 'last') hub = Math.max(0, n - 1);
    else if (typeof options.hub === 'number') hub = Math.max(0, Math.min(n - 1, Math.floor(options.hub)));

    var adjList = new Array(n);
    var coords = new Array(n);
    var leafCount = Math.max(1, n - 1);
    var leafIdx = 0;

    for (var i = 0; i < n; i++) {
      if (i === hub) {
        var nbrs = [];
        for (var j = 0; j < n; j++) {
          if (j !== hub) nbrs.push(j);
        }
        adjList[i] = nbrs;
        coords[i] = { x: 0, y: 0 };
      } else {
        adjList[i] = [hub];
        var ang = (2 * Math.PI * leafIdx) / leafCount;
        coords[i] = { x: Math.cos(ang), y: Math.sin(ang) };
        leafIdx++;
      }
    }

    var csr = graphToCSR(adjList, function (u, deg) { return deg + 1; }, -1);

    return {
      n: n,
      hub: hub,
      adjList: adjList,
      coords: coords,
      csr: csr
    };
  }

  function orderNatural(n) {
    var perm = new Array(n);
    for (var i = 0; i < n; i++) perm[i] = i;
    return perm;
  }

  function permuteAdjList(adjOrGraph, perm) {
    var adjList = unwrapAdjList(adjOrGraph);
    var N = adjList.length;
    var invPerm = new Array(N);
    for (var k = 0; k < N; k++) invPerm[perm[k]] = k;

    var newAdj = new Array(N);
    for (var i = 0; i < N; i++) {
      var orig = perm[i];
      var oldNbrs = adjList[orig];
      var mapped = new Array(oldNbrs.length);
      for (var j = 0; j < oldNbrs.length; j++) {
        mapped[j] = invPerm[oldNbrs[j]];
      }
      mapped.sort(function (a, b) { return a - b; });
      newAdj[i] = mapped;
    }
    return newAdj;
  }

  function symbolicElimination(adjOrGraph, perm) {
    var adjList = unwrapAdjList(adjOrGraph);
    var N = adjList.length;
    var p = perm ? perm.slice() : orderNatural(N);

    var invPerm = new Array(N);
    for (var k = 0; k < N; k++) invPerm[p[k]] = k;

    var adjSets = new Array(N);
    var firstCol = new Array(N);
    for (var i = 0; i < N; i++) {
      adjSets[i] = new Set();
      firstCol[i] = i;
    }

    var origEdges = [];
    var origEdgesOriginal = [];
    var bandwidth = 0;

    for (var u = 0; u < N; u++) {
      var nbrs = adjList[u];
      for (var m = 0; m < nbrs.length; m++) {
        var v = nbrs[m];
        if (v <= u) continue; // Each undirected edge once
        var iu = invPerm[u];
        var iv = invPerm[v];
        var a = iu < iv ? iu : iv;
        var b = iu < iv ? iv : iu;
        if (!adjSets[a].has(b)) {
          adjSets[a].add(b);
          adjSets[b].add(a);
          origEdges.push([a, b]);
          origEdgesOriginal.push([u, v]);
          if (b - a > bandwidth) bandwidth = b - a;
          if (a < firstCol[b]) firstCol[b] = a;
        }
      }
    }

    var profile = 0;
    for (var r = 0; r < N; r++) {
      profile += (r - firstCol[r] + 1);
    }

    var fillEdges = [];
    var fillEdgesOriginal = [];
    var steps = [];
    var flops = 0;

    for (var step = 0; step < N; step++) {
      var active = [];
      adjSets[step].forEach(function (w) {
        if (w > step) active.push(w);
      });
      active.sort(function (x, y) { return x - y; });

      var d = active.length;
      flops += d * d;

      var addedEdges = [];
      var addedEdgesOriginal = [];

      for (var aIdx = 0; aIdx < d; aIdx++) {
        var na = active[aIdx];
        for (var bIdx = aIdx + 1; bIdx < d; bIdx++) {
          var nb = active[bIdx];
          if (!adjSets[na].has(nb)) {
            adjSets[na].add(nb);
            adjSets[nb].add(na);
            addedEdges.push([na, nb]);
            addedEdgesOriginal.push([p[na], p[nb]]);
            fillEdges.push([na, nb]);
            fillEdgesOriginal.push([p[na], p[nb]]);
          }
        }
      }

      // Remove eliminated vertex `step` from remaining graph
      for (var cIdx = 0; cIdx < d; cIdx++) {
        adjSets[active[cIdx]].delete(step);
      }
      adjSets[step].clear();

      var activeOrig = new Array(d);
      for (var oIdx = 0; oIdx < d; oIdx++) activeOrig[oIdx] = p[active[oIdx]];

      steps.push({
        k: step,
        node: p[step],
        degree: d,
        neighbors: active,
        neighborsOriginal: activeOrig,
        addedEdges: addedEdges,
        addedEdgesOriginal: addedEdgesOriginal
      });
    }

    var nnzA = N + 2 * origEdges.length;
    var nnzL = N + origEdges.length + fillEdges.length;

    return {
      perm: p,
      steps: steps,
      origEdges: origEdges,
      fillEdges: fillEdges,
      origEdgesOriginal: origEdgesOriginal,
      fillEdgesOriginal: fillEdgesOriginal,
      nnzA: nnzA,
      nnzL: nnzL,
      bandwidth: bandwidth,
      profile: profile,
      flops: flops
    };
  }

  function bfsLevels(adjList, start) {
    var N = adjList.length;
    var visited = new Uint8Array(N);
    visited[start] = 1;
    var levels = [[start]];
    var curr = [start];

    while (curr.length > 0) {
      var next = [];
      for (var i = 0; i < curr.length; i++) {
        var u = curr[i];
        var nbrs = adjList[u];
        for (var j = 0; j < nbrs.length; j++) {
          var v = nbrs[j];
          if (!visited[v]) {
            visited[v] = 1;
            next.push(v);
          }
        }
      }
      if (next.length > 0) levels.push(next);
      curr = next;
    }
    return levels;
  }

  function orderRCM(adjOrGraph) {
    var adjList = unwrapAdjList(adjOrGraph);
    var N = adjList.length;
    var visited = new Uint8Array(N);
    var perm = [];

    for (var startScan = 0; startScan < N; startScan++) {
      if (visited[startScan]) continue;

      // Pick minimum-degree unvisited node to seed pseudo-peripheral search
      var seed = startScan;
      var minDeg = adjList[seed].length;
      for (var u = startScan + 1; u < N; u++) {
        if (!visited[u] && adjList[u].length < minDeg) {
          minDeg = adjList[u].length;
          seed = u;
        }
      }

      // George-Liu pseudo-peripheral node finder via repeated BFS
      var levels = bfsLevels(adjList, seed);
      var ecc = levels.length - 1;
      for (var guard = 0; guard < 20; guard++) {
        var lastLevel = levels[levels.length - 1];
        var cand = lastLevel[0];
        var candDeg = adjList[cand].length;
        for (var li = 1; li < lastLevel.length; li++) {
          var node = lastLevel[li];
          var d = adjList[node].length;
          if (d < candDeg || (d === candDeg && node < cand)) {
            candDeg = d;
            cand = node;
          }
        }
        var nextLevels = bfsLevels(adjList, cand);
        var nextEcc = nextLevels.length - 1;
        if (nextEcc > ecc) {
          seed = cand;
          levels = nextLevels;
          ecc = nextEcc;
        } else {
          break;
        }
      }

      // Cuthill-McKee BFS from pseudo-peripheral root, neighbors sorted by degree
      var queue = [seed];
      visited[seed] = 1;
      var qHead = 0;
      var compOrder = [];

      while (qHead < queue.length) {
        var curr = queue[qHead++];
        compOrder.push(curr);
        var nbrs = adjList[curr];
        var unvis = [];
        for (var ni = 0; ni < nbrs.length; ni++) {
          var nb = nbrs[ni];
          if (!visited[nb]) unvis.push(nb);
        }
        unvis.sort(function (a, b) {
          var da = adjList[a].length;
          var db = adjList[b].length;
          return da !== db ? da - db : a - b;
        });
        for (var ui = 0; ui < unvis.length; ui++) {
          var w = unvis[ui];
          if (!visited[w]) {
            visited[w] = 1;
            queue.push(w);
          }
        }
      }

      // Reverse Cuthill-McKee
      compOrder.reverse();
      for (var ci = 0; ci < compOrder.length; ci++) perm.push(compOrder[ci]);
    }

    return perm;
  }

  function orderMinDegree(adjOrGraph) {
    var adjList = unwrapAdjList(adjOrGraph);
    var N = adjList.length;
    var adj = new Array(N);
    for (var i = 0; i < N; i++) {
      var s = new Set();
      var nbrs = adjList[i];
      for (var j = 0; j < nbrs.length; j++) {
        if (nbrs[j] !== i) s.add(nbrs[j]);
      }
      adj[i] = s;
    }

    var eliminated = new Uint8Array(N);
    var perm = new Array(N);

    for (var step = 0; step < N; step++) {
      var bestNode = -1;
      var bestDeg = Infinity;
      for (var u = 0; u < N; u++) {
        if (eliminated[u]) continue;
        var deg = adj[u].size;
        if (deg < bestDeg) {
          bestDeg = deg;
          bestNode = u;
        }
      }

      perm[step] = bestNode;
      eliminated[bestNode] = 1;

      var active = Array.from(adj[bestNode]);
      var d = active.length;
      for (var a = 0; a < d; a++) {
        adj[active[a]].delete(bestNode);
      }
      for (var p = 0; p < d; p++) {
        var np = active[p];
        var setP = adj[np];
        for (var q = p + 1; q < d; q++) {
          var nq = active[q];
          if (!setP.has(nq)) {
            setP.add(nq);
            adj[nq].add(np);
          }
        }
      }
      adj[bestNode].clear();
    }

    return perm;
  }

  function orderNestedDissection2D(nx, ny) {
    function recurse(x0, x1, y0, y1) {
      var w = x1 - x0;
      var h = y1 - y0;
      if (w <= 0 || h <= 0) return [];
      if (w <= 2 && h <= 2) {
        var base = [];
        for (var iy = y0; iy < y1; iy++) {
          for (var ix = x0; ix < x1; ix++) {
            base.push(iy * nx + ix);
          }
        }
        return base;
      }
      if (w >= h) {
        var xm = x0 + Math.floor(w / 2);
        var left = recurse(x0, xm, y0, y1);
        var right = recurse(xm + 1, x1, y0, y1);
        var sepV = [];
        for (var y = y0; y < y1; y++) sepV.push(y * nx + xm);
        return left.concat(right, sepV);
      } else {
        var ym = y0 + Math.floor(h / 2);
        var bottom = recurse(x0, x1, y0, ym);
        var top = recurse(x0, x1, ym + 1, y1);
        var sepH = [];
        for (var x = x0; x < x1; x++) sepH.push(ym * nx + x);
        return bottom.concat(top, sepH);
      }
    }
    return recurse(0, nx, 0, ny);
  }

  // =========================================================================
  // 4. Structured Matrix Benchmarks & Stationary / Krylov Solvers (Parts III & IV)
  // =========================================================================

  function buildTridiagSPD(n, opts) {
    var options = opts || {};
    var scale = 1;
    if (options.scale !== undefined) scale = options.scale;
    else if (options.scaled) scale = (n + 1) * (n + 1);

    var val = [];
    var colIdx = [];
    var rowPtr = new Array(n + 1);
    rowPtr[0] = 0;

    for (var i = 0; i < n; i++) {
      if (i > 0) {
        colIdx.push(i - 1);
        val.push(-scale);
      }
      colIdx.push(i);
      val.push(2 * scale);
      if (i < n - 1) {
        colIdx.push(i + 1);
        val.push(-scale);
      }
      rowPtr[i + 1] = val.length;
    }

    var csr = { n: n, m: n, val: val, colIdx: colIdx, rowPtr: rowPtr, nnz: val.length };
    var xTrue = new Array(n);
    for (var k = 0; k < n; k++) {
      var xi = (k + 1) / (n + 1);
      // Non-eigenmode profile spanning all discrete sine frequencies so Krylov
      // solvers exercise the full spectrum rather than a 2-mode invariant subspace.
      xTrue[k] =
        xi * (1 - xi) * Math.exp(1.2 * xi) +
        0.25 * Math.sin(3 * Math.PI * xi) +
        0.08 * Math.cos(11.3 * xi);
    }
    var b = csrMatVec(csr, xTrue);

    return {
      n: n,
      m: n,
      val: val,
      colIdx: colIdx,
      rowPtr: rowPtr,
      nnz: val.length,
      scale: scale,
      csr: csr,
      b: b,
      xTrue: xTrue
    };
  }

  function buildPoisson1D(n, opts) {
    return buildTridiagSPD(n, opts);
  }

  function buildNonsymBanded2D(nx, ny, skew, opts) {
    var options = opts || {};
    var cols = Math.max(1, Math.floor(nx));
    var rows = Math.max(1, Math.floor(ny));
    var gamma = skew !== undefined && skew !== null ? Number(skew) : 0;
    if (!Number.isFinite(gamma)) gamma = 0;
    var scheme = options.scheme === 'skew' ? 'skew' : 'shifted';
    var pattern = options.pattern === 'uniform' ? 'uniform' : 'rotational';
    var wx = options.dir && options.dir[0] !== undefined ? options.dir[0] : 1.0;
    var wy = options.dir && options.dir[1] !== undefined ? options.dir[1] : 0.75;

    var N = cols * rows;
    var val = [];
    var colIdx = [];
    var rowPtr = new Array(N + 1);
    rowPtr[0] = 0;

    for (var iy = 0; iy < rows; iy++) {
      var sxFactor = (pattern === 'rotational' && rows > 1)
        ? (1 - (2 * iy) / (rows - 1))
        : 1.0;
      var gx = gamma * wx * sxFactor;

      for (var ix = 0; ix < cols; ix++) {
        var syFactor = (pattern === 'rotational' && cols > 1)
          ? ((2 * ix) / (cols - 1) - 1)
          : 1.0;
        var gy = gamma * wy * syFactor;

        var id = iy * cols + ix;
        var diag = 4;
        var west = -1;
        var east = -1;
        var south = -1;
        var north = -1;

        if (scheme === 'shifted') {
          // Diagonally dominant M-matrix perturbation whose antisymmetric part
          // is (gamma / 2) * S_skew (reduces identically to SPD L_sym at gamma = 0).
          if (gx >= 0) {
            diag += gx;
            west -= gx;
          } else {
            diag -= gx;
            east += gx;
          }
          if (gy >= 0) {
            diag += gy;
            south -= gy;
          } else {
            diag -= gy;
            north += gy;
          }
        } else {
          // Pure skew-symmetric perturbation A = L_sym + gamma * S_skew:
          // symmetric part is identically L_sym (SPD) and antisymmetric part
          // is identically gamma * S_skew, spreading eigenvalues cleanly into C.
          east += gx;
          west -= gx;
          north += gy;
          south -= gy;
        }

        // Insert in strictly ascending column order: south, west, center, east, north
        if (iy > 0 && south !== 0) {
          colIdx.push(id - cols);
          val.push(south);
        }
        if (ix > 0 && west !== 0) {
          colIdx.push(id - 1);
          val.push(west);
        }
        colIdx.push(id);
        val.push(diag);
        if (ix < cols - 1 && east !== 0) {
          colIdx.push(id + 1);
          val.push(east);
        }
        if (iy < rows - 1 && north !== 0) {
          colIdx.push(id + cols);
          val.push(north);
        }
        rowPtr[id + 1] = val.length;
      }
    }

    var csr = { n: N, m: N, val: val, colIdx: colIdx, rowPtr: rowPtr, nnz: val.length };
    var xTrue = new Array(N);
    for (var jy = 0; jy < rows; jy++) {
      var uy = (jy + 1) / (rows + 1);
      var dy = uy - 0.67;
      for (var jx = 0; jx < cols; jx++) {
        var ux = (jx + 1) / (cols + 1);
        var dx = ux - 0.33;
        // Full-spectrum non-eigenmode profile spanning all modes of L_sym
        xTrue[jy * cols + jx] =
          ux * (1 - ux) * uy * (1 - uy) * Math.exp(1.3 * ux - 0.8 * uy) +
          0.2 * Math.exp(-18 * (dx * dx + dy * dy)) +
          0.08 * Math.cos(7.3 * ux + 5.1 * uy);
      }
    }
    var b = csrMatVec(csr, xTrue);

    return {
      n: N,
      m: N,
      nx: cols,
      ny: rows,
      skew: gamma,
      scheme: scheme,
      pattern: pattern,
      val: val,
      colIdx: colIdx,
      rowPtr: rowPtr,
      nnz: val.length,
      csr: csr,
      A: N <= 200 ? csrToDense(csr) : null,
      b: b,
      xTrue: xTrue
    };
  }

  function buildConvDiff2D(nx, ny, peclet, opts) {
    var options = opts || {};
    var pe = peclet !== undefined ? peclet : 0;
    var scheme = options.scheme === 'central' ? 'central' : 'upwind';
    var bx = (options.beta && options.beta[0] !== undefined ? options.beta[0] : 1.0) * pe;
    var by = (options.beta && options.beta[1] !== undefined ? options.beta[1] : 0.5) * pe;

    var hx = 1 / (nx + 1);
    var hy = 1 / (ny + 1);
    var N = nx * ny;

    // Multiply -u_xx - u_yy + bx u_x + by u_y = f by hx^2 so Pe = 0 yields exact
    // 5-point unit stencil [ -1, -1, 4, -1, -1 ] when nx == ny.
    var rx = 1;
    var ry = (hx * hx) / (hy * hy);
    var cx = bx * hx;
    var cy = by * hx * (hx / hy);

    var val = [];
    var colIdx = [];
    var rowPtr = new Array(N + 1);
    rowPtr[0] = 0;

    for (var iy = 0; iy < ny; iy++) {
      for (var ix = 0; ix < nx; ix++) {
        var id = iy * nx + ix;
        var diag = 2 * rx + 2 * ry;
        var west = -rx;
        var east = -rx;
        var south = -ry;
        var north = -ry;

        if (scheme === 'upwind') {
          if (cx >= 0) {
            diag += cx;
            west -= cx;
          } else {
            diag -= cx;
            east += cx;
          }
          if (cy >= 0) {
            diag += cy;
            south -= cy;
          } else {
            diag -= cy;
            north += cy;
          }
        } else {
          // Central differences for convection
          east += 0.5 * cx;
          west -= 0.5 * cx;
          north += 0.5 * cy;
          south -= 0.5 * cy;
        }

        // Insert in strictly ascending column order: south, west, center, east, north
        if (iy > 0 && south !== 0) {
          colIdx.push(id - nx);
          val.push(south);
        }
        if (ix > 0 && west !== 0) {
          colIdx.push(id - 1);
          val.push(west);
        }
        colIdx.push(id);
        val.push(diag);
        if (ix < nx - 1 && east !== 0) {
          colIdx.push(id + 1);
          val.push(east);
        }
        if (iy < ny - 1 && north !== 0) {
          colIdx.push(id + nx);
          val.push(north);
        }
        rowPtr[id + 1] = val.length;
      }
    }

    var csr = { n: N, m: N, val: val, colIdx: colIdx, rowPtr: rowPtr, nnz: val.length };
    var xTrue = new Array(N);
    for (var jy = 0; jy < ny; jy++) {
      var yCoord = (jy + 1) * hy;
      var dy = yCoord - 0.67;
      for (var jx = 0; jx < nx; jx++) {
        var xCoord = (jx + 1) * hx;
        var dx = xCoord - 0.33;
        // Rich non-eigenmode 2D profile exciting all Laplacian frequencies at Pe = 0
        xTrue[jy * nx + jx] =
          xCoord * (1 - xCoord) * yCoord * (1 - yCoord) * Math.exp(1.3 * xCoord - 0.8 * yCoord) +
          0.2 * Math.exp(-18 * (dx * dx + dy * dy)) +
          0.08 * Math.cos(7.3 * xCoord + 5.1 * yCoord);
      }
    }
    var b = csrMatVec(csr, xTrue);

    return {
      n: N,
      m: N,
      nx: nx,
      ny: ny,
      peclet: pe,
      scheme: scheme,
      hx: hx,
      hy: hy,
      val: val,
      colIdx: colIdx,
      rowPtr: rowPtr,
      nnz: val.length,
      csr: csr,
      b: b,
      xTrue: xTrue
    };
  }

  function buildSymIndefiniteBlock(nA, nB, shift) {
    var na = Math.max(1, Math.floor(nA));
    var nb = Math.max(1, Math.min(na, Math.floor(nB)));
    var N = na + nb;

    var sigma = 0;
    var wantEigs;
    if (shift && typeof shift === 'object') {
      sigma = shift.shift !== undefined ? Number(shift.shift) : 0;
      wantEigs = shift.eigenvalues;
    } else if (shift !== undefined && shift !== null) {
      sigma = Number(shift);
    }
    if (!Number.isFinite(sigma) || sigma < 0) sigma = 0;

    var A = zeroMatrix(N, N);
    // SPD leading block K (tridiagonal with diagonal 2.5, off-diagonal -1)
    for (var i = 0; i < na; i++) {
      A[i][i] = 2.5;
      if (i > 0) A[i][i - 1] = -1;
      if (i < na - 1) A[i][i + 1] = -1;
    }

    // Full-row-rank coupling block B (nB x nA) in strict row-echelon form
    for (var p = 0; p < nb; p++) {
      var col0 = Math.floor((p * na) / nb);
      A[na + p][col0] = 1.0;
      A[col0][na + p] = 1.0;
      if (col0 + 1 < na) {
        A[na + p][col0 + 1] = -0.8;
        A[col0 + 1][na + p] = -0.8;
      }
      if (sigma !== 0) {
        A[na + p][na + p] = -sigma;
      }
    }

    var csr = denseToCSR(A, 0);
    var xTrue = new Array(N);
    for (var k = 0; k < N; k++) {
      xTrue[k] = Math.sin(0.7 * (k + 1)) + 0.4 * Math.cos(0.35 * k);
    }
    var b = csrMatVec(csr, xTrue);
    var computeEigs = wantEigs === true || (wantEigs !== false && N <= 64);
    var eigenvalues = computeEigs ? computeEigenvaluesSmall(A) : null;

    return {
      n: N,
      m: N,
      nA: na,
      nB: nb,
      shift: sigma,
      inertia: { pos: na, zero: 0, neg: nb },
      val: csr.val,
      colIdx: csr.colIdx,
      rowPtr: csr.rowPtr,
      nnz: csr.nnz,
      csr: csr,
      A: N <= 200 ? A : null,
      b: b,
      xTrue: xTrue,
      eigenvalues: eigenvalues
    };
  }

  function buildSaddlePoint(nVel, nPres) {
    var blk = buildSymIndefiniteBlock(nVel, nPres, { shift: 0, eigenvalues: false });
    return {
      n: blk.n,
      m: blk.m,
      nVel: blk.nA,
      nPres: blk.nB,
      nA: blk.nA,
      nB: blk.nB,
      shift: 0,
      inertia: blk.inertia,
      val: blk.val,
      colIdx: blk.colIdx,
      rowPtr: blk.rowPtr,
      nnz: blk.nnz,
      csr: blk.csr,
      A: blk.A,
      b: blk.b,
      xTrue: blk.xTrue
    };
  }

  function buildDiagonalSpectrum(eigs, opts) {
    var options = opts || {};
    var n = eigs.length;
    var useDiagonal = !!options.diagonal || n > 128;
    var seed = options.seed !== undefined ? options.seed : 20260501;

    var A = null;
    var csr;
    if (useDiagonal) {
      var val = new Array(n);
      var colIdx = new Array(n);
      var rowPtr = new Array(n + 1);
      rowPtr[0] = 0;
      for (var i = 0; i < n; i++) {
        val[i] = eigs[i];
        colIdx[i] = i;
        rowPtr[i + 1] = i + 1;
      }
      csr = { n: n, m: n, val: val, colIdx: colIdx, rowPtr: rowPtr, nnz: n };
      if (n <= 128) A = csrToDense(csr);
    } else {
      var Q = buildDeterministicOrthogonal(n, seed);
      var QL = zeroMatrix(n, n);
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) QL[r][c] = Q[r][c] * eigs[c];
      }
      A = matMul(QL, transpose(Q));
      // Enforce exact machine symmetry
      for (var sr = 0; sr < n; sr++) {
        for (var sc = sr + 1; sc < n; sc++) {
          var avg = 0.5 * (A[sr][sc] + A[sc][sr]);
          A[sr][sc] = avg;
          A[sc][sr] = avg;
        }
      }
      csr = denseToCSR(A, 1e-15);
    }

    var xTrue = new Array(n);
    for (var k = 0; k < n; k++) {
      xTrue[k] = 1 / (1 + 0.15 * k) + 0.3 * Math.cos(1.1 * (k + 1));
    }
    var b = csrMatVec(csr, xTrue);

    return {
      n: n,
      m: n,
      eigs: eigs.slice(),
      val: csr.val,
      colIdx: csr.colIdx,
      rowPtr: csr.rowPtr,
      nnz: csr.nnz,
      csr: csr,
      A: A,
      b: b,
      xTrue: xTrue
    };
  }

  function tridiagSPDOmegaOpt(n) {
    return 2 / (1 + Math.sin(Math.PI / (n + 1)));
  }

  function tridiagSPDSpectralRadius(n, method, omega) {
    var m = (method || 'jacobi').toLowerCase();
    var mu = Math.cos(Math.PI / (n + 1));
    var s = Math.sin(Math.PI / (n + 1));
    var omegaOpt = 2 / (1 + s);
    var rhoJacobi = mu;
    var rhoGS = mu * mu;
    var rhoSOROpt = omegaOpt - 1;

    var w = omega !== undefined ? omega : (m === 'sor' ? omegaOpt : 1.0);
    var rho;

    if (m === 'jacobi') {
      // Exact spectral radius for (optionally damped) Jacobi:
      // eigenvalues are 1 - w + w * cos(k pi / (n+1)) for k = 1..n
      var lamMax = Math.abs(1 - w + w * mu);
      var lamMin = Math.abs(1 - w - w * mu);
      rho = Math.max(lamMax, lamMin);
    } else if (m === 'gs' || m === 'gauss-seidel') {
      rho = rhoGS;
    } else if (m === 'sor') {
      // Young's exact quadratic relation:
      // lambda^2 + (2*(w - 1) - w^2 * mu^2)*lambda + (w - 1)^2 = 0
      // At w = omegaOpt, the discriminant vanishes analytically; guard against
      // O(eps_mach) positive roundoff turning into an O(sqrt(eps_mach)) error.
      if (Math.abs(w - omegaOpt) <= 1e-14 * omegaOpt) {
        rho = Math.abs(w - 1);
      } else {
        var bCoef = 2 * (w - 1) - w * w * mu * mu;
        var cCoef = (w - 1) * (w - 1);
        var disc = bCoef * bCoef - 4 * cCoef;
        if (disc <= 0) {
          rho = Math.abs(w - 1);
        } else {
          var sd = Math.sqrt(disc);
          var r1 = 0.5 * (-bCoef + sd);
          var r2 = 0.5 * (-bCoef - sd);
          rho = Math.max(Math.abs(r1), Math.abs(r2));
        }
      }
    } else {
      throw new Error('Unknown stationary method: ' + method);
    }

    return {
      rho: rho,
      omegaOpt: omegaOpt,
      rhoJacobi: rhoJacobi,
      rhoGS: rhoGS,
      rhoSOROpt: rhoSOROpt,
      method: m,
      n: n,
      omega: w
    };
  }

  function poisson1DOmegaOpt(n) {
    return tridiagSPDOmegaOpt(n);
  }

  function poisson1DSpectralRadius(n, method, omega) {
    return tridiagSPDSpectralRadius(n, method, omega);
  }

  function extractDiagonalCSR(csr) {
    var n = csr.n;
    var diag = zeros(n);
    for (var i = 0; i < n; i++) {
      for (var p = csr.rowPtr[i]; p < csr.rowPtr[i + 1]; p++) {
        if (csr.colIdx[p] === i) {
          diag[i] = csr.val[p];
          break;
        }
      }
    }
    return diag;
  }

  function estimateSpectralRadius(residuals) {
    var len = residuals.length;
    if (len < 3) return null;
    var kEnd = len - 1;
    while (kEnd >= 2 && !(residuals[kEnd] > 0 && Number.isFinite(residuals[kEnd]))) kEnd--;
    if (kEnd < 2) return null;
    var span = Math.min(10, Math.max(1, Math.floor(kEnd / 2)));
    var kStart = kEnd - span;
    if (!(residuals[kStart] > 0)) return null;
    return Math.pow(residuals[kEnd] / residuals[kStart], 1 / span);
  }

  function solveStationary(csrOrA, b, opts) {
    var options = opts || {};
    var csr = ensureCSR(csrOrA);
    var n = csr.n;
    var method = (options.method || 'jacobi').toLowerCase();
    var omega = options.omega !== undefined ? options.omega : 1.0;
    var maxIter = options.maxIter !== undefined ? options.maxIter : 500;
    var tol = options.tol !== undefined ? options.tol : 1e-8;
    var x = options.x0 ? vecCopy(options.x0) : zeros(n);
    var xTrue = options.xTrue || null;
    var xTrueNorm = xTrue ? norm2(xTrue) : 0;

    var diag = extractDiagonalCSR(csr);
    var r0 = vecSub(b, csrMatVec(csr, x));
    var r0Norm = norm2(r0);
    var bNorm = norm2(b);
    var denom = bNorm > 0 ? bNorm : (r0Norm > 0 ? r0Norm : 1);
    var initRel = r0Norm / denom;

    var residuals = [initRel];
    var trueErrors = xTrue ? [relTrueError(x, xTrue, xTrueNorm)] : [];
    var snapshots = [{ iter: 0, x: x.slice(), relRes: initRel }];

    for (var dIdx = 0; dIdx < n; dIdx++) {
      if (!Number.isFinite(diag[dIdx]) || Math.abs(diag[dIdx]) < 1e-15) {
        return {
          x: x,
          residuals: residuals,
          trueErrors: trueErrors,
          snapshots: snapshots,
          converged: false,
          iterations: 0,
          spectralRadiusEst: null,
          finalRelResidual: initRel,
          reason: 'zero_diagonal',
          zeroDiagIndex: dIdx
        };
      }
    }

    if (initRel <= tol) {
      return {
        x: x,
        residuals: residuals,
        trueErrors: trueErrors,
        snapshots: snapshots,
        converged: true,
        iterations: 0,
        spectralRadiusEst: 0,
        finalRelResidual: initRel,
        reason: 'converged'
      };
    }

    var snapStride = options.snapshotEvery !== undefined
      ? options.snapshotEvery
      : Math.max(1, Math.floor(maxIter / 25));

    var val = csr.val;
    var colIdx = csr.colIdx;
    var rowPtr = csr.rowPtr;

    var converged = false;
    var iterations = 0;
    var reason = 'max_iter';
    var divergeBound = 1e12 * Math.max(initRel, 1);

    for (var iter = 1; iter <= maxIter; iter++) {
      var xNext;
      if (method === 'jacobi') {
        xNext = new Array(n);
        for (var i = 0; i < n; i++) {
          var s = b[i];
          var pEnd = rowPtr[i + 1];
          for (var p = rowPtr[i]; p < pEnd; p++) {
            var j = colIdx[p];
            if (j !== i) s -= val[p] * x[j];
          }
          var xJac = s / diag[i];
          xNext[i] = omega === 1.0 ? xJac : (1 - omega) * x[i] + omega * xJac;
        }
      } else if (method === 'gs' || method === 'gauss-seidel') {
        xNext = x.slice();
        for (var i2 = 0; i2 < n; i2++) {
          var s2 = b[i2];
          var pEnd2 = rowPtr[i2 + 1];
          for (var p2 = rowPtr[i2]; p2 < pEnd2; p2++) {
            var j2 = colIdx[p2];
            if (j2 !== i2) s2 -= val[p2] * xNext[j2];
          }
          xNext[i2] = s2 / diag[i2];
        }
      } else if (method === 'sor') {
        xNext = x.slice();
        for (var i3 = 0; i3 < n; i3++) {
          var s3 = b[i3];
          var pEnd3 = rowPtr[i3 + 1];
          for (var p3 = rowPtr[i3]; p3 < pEnd3; p3++) {
            var j3 = colIdx[p3];
            if (j3 !== i3) s3 -= val[p3] * xNext[j3];
          }
          xNext[i3] = (1 - omega) * xNext[i3] + (omega / diag[i3]) * s3;
        }
      } else {
        throw new Error('Unknown stationary method: ' + method);
      }

      var r = vecSub(b, csrMatVec(csr, xNext));
      var relRes = norm2(r) / denom;
      if (!Number.isFinite(relRes) || relRes > divergeBound) {
        reason = 'diverged';
        break;
      }

      x = xNext;
      iterations = iter;
      residuals.push(relRes);
      if (xTrue) trueErrors.push(relTrueError(x, xTrue, xTrueNorm));

      if (iter <= 5 || (snapStride > 0 && iter % snapStride === 0) || relRes <= tol) {
        snapshots.push({ iter: iter, x: x.slice(), relRes: relRes });
      }

      if (relRes <= tol) {
        converged = true;
        reason = 'converged';
        break;
      }
    }

    var finalRes = norm2(vecSub(b, csrMatVec(csr, x))) / denom;
    converged = Number.isFinite(finalRes) && finalRes <= tol;
    if (converged) reason = 'converged';

    return {
      x: x,
      residuals: residuals,
      trueErrors: trueErrors,
      snapshots: snapshots,
      converged: converged,
      iterations: iterations,
      spectralRadiusEst: estimateSpectralRadius(residuals),
      finalRelResidual: finalRes,
      reason: reason
    };
  }

  function solveSteepestDescent(matvecOrCsr, b, opts) {
    var options = opts || {};
    var matvec = asMatVec(matvecOrCsr);
    var n = b.length;
    var maxIter = options.maxIter !== undefined ? options.maxIter : Math.min(n * 10, 500);
    var tol = options.tol !== undefined ? options.tol : 1e-8;
    var recordIterates = !!options.recordIterates;
    var x = options.x0 ? vecCopy(options.x0) : zeros(n);
    var xTrue = options.xTrue || null;
    var xTrueNorm = xTrue ? norm2(xTrue) : 0;

    var r = vecSub(b, matvec(x));
    var r0Norm = norm2(r);
    var bNorm = norm2(b);
    var denom = bNorm > 0 ? bNorm : (r0Norm > 0 ? r0Norm : 1);
    var initRel = r0Norm / denom;

    var residuals = [initRel];
    var trueErrors = xTrue ? [relTrueError(x, xTrue, xTrueNorm)] : [];
    var iterates = recordIterates ? [x.slice()] : [];

    if (initRel <= tol) {
      return {
        x: x,
        residuals: residuals,
        trueErrors: trueErrors,
        iterates: iterates,
        converged: true,
        iterations: 0,
        finalRelResidual: initRel,
        reason: 'converged'
      };
    }

    var converged = false;
    var iterations = 0;
    var reason = 'max_iter';
    var divergeBound = 1e12 * Math.max(initRel, 1);

    for (var iter = 1; iter <= maxIter; iter++) {
      var Ar = matvec(r);
      var rTr = dot(r, r);
      var rTAr = dot(r, Ar);
      if (!Number.isFinite(rTAr) || rTAr <= 1e-30 * rTr) {
        reason = rTAr < 0 ? 'indefinite_breakdown' : 'zero_curvature_breakdown';
        break;
      }
      var alpha = rTr / rTAr;
      var xNew = axpy(alpha, r, x);
      var rNew = vecSub(b, matvec(xNew));
      var relRes = norm2(rNew) / denom;
      if (!Number.isFinite(relRes) || relRes > divergeBound) {
        reason = 'diverged';
        break;
      }
      x = xNew;
      r = rNew;
      iterations = iter;
      residuals.push(relRes);
      if (xTrue) trueErrors.push(relTrueError(x, xTrue, xTrueNorm));
      if (recordIterates) iterates.push(x.slice());

      if (relRes <= tol) {
        converged = true;
        reason = 'converged';
        break;
      }
    }

    var finalRes = norm2(vecSub(b, matvec(x))) / denom;
    converged = Number.isFinite(finalRes) && finalRes <= tol;
    if (converged) reason = 'converged';

    return {
      x: x,
      residuals: residuals,
      trueErrors: trueErrors,
      iterates: iterates,
      converged: converged,
      iterations: iterations,
      finalRelResidual: finalRes,
      reason: reason
    };
  }

  function solveCG(matvecOrCsr, b, opts) {
    var options = opts || {};
    var matvec = asMatVec(matvecOrCsr);
    var applyPC = asPrecond(options.precond);
    var n = b.length;
    var maxIter = options.maxIter !== undefined ? options.maxIter : Math.min(n * 2, 500);
    var tol = options.tol !== undefined ? options.tol : 1e-8;
    var recordIterates = !!options.recordIterates;
    var x = options.x0 ? vecCopy(options.x0) : zeros(n);
    var xTrue = options.xTrue || null;
    var xTrueNorm = xTrue ? norm2(xTrue) : 0;

    var r = vecSub(b, matvec(x));
    var r0Norm = norm2(r);
    var bNorm = norm2(b);
    var denom = bNorm > 0 ? bNorm : (r0Norm > 0 ? r0Norm : 1);
    var initRel = r0Norm / denom;

    var residuals = [initRel];
    var trueErrors = xTrue ? [relTrueError(x, xTrue, xTrueNorm)] : [];
    var iterates = recordIterates ? [x.slice()] : [];
    var aOrthoMax = 0;

    if (initRel <= tol) {
      return {
        x: x,
        residuals: residuals,
        trueErrors: trueErrors,
        iterates: iterates,
        aOrthoMax: 0,
        converged: true,
        iterations: 0,
        matvecs: 0,
        basisVectors: 4,
        finalRelResidual: initRel,
        reason: 'converged'
      };
    }

    var z = applyPC(r);
    var rz = dot(r, z);
    if (!Number.isFinite(rz) || rz <= 0) {
      return {
        x: x,
        residuals: residuals,
        trueErrors: trueErrors,
        iterates: iterates,
        aOrthoMax: 0,
        converged: false,
        iterations: 0,
        matvecs: 0,
        basisVectors: 4,
        finalRelResidual: initRel,
        reason: 'precond_not_spd'
      };
    }

    var p = z.slice();
    var storedDirs = [];
    var trackOrtho = n <= 256;
    var converged = false;
    var iterations = 0;
    var matvecs = 0;
    var reason = 'max_iter';
    var divergeBound = 1e12 * Math.max(initRel, 1);

    for (var iter = 1; iter <= maxIter; iter++) {
      var Ap = matvec(p);
      matvecs++;
      var pAp = dot(p, Ap);
      var pTp = dot(p, p);

      if (!Number.isFinite(pAp) || pAp <= 1e-30 * pTp) {
        reason = pAp < 0 ? 'indefinite_breakdown' : 'zero_curvature_breakdown';
        break;
      }

      // Track A-orthogonality error max_{j < k} |p_j^T A p_k| / sqrt((p_j^T A p_j)(p_k^T A p_k))
      if (trackOrtho && storedDirs.length < 100) {
        for (var d = 0; d < storedDirs.length; d++) {
          var prev = storedDirs[d];
          var denomOrtho = Math.sqrt(prev.pAp * pAp);
          if (denomOrtho > 0) {
            var errOrtho = Math.abs(dot(prev.p, Ap)) / denomOrtho;
            if (errOrtho > aOrthoMax) aOrthoMax = errOrtho;
          }
        }
        storedDirs.push({ p: p.slice(), pAp: pAp });
      }

      var alpha = rz / pAp;
      var xCand = axpy(alpha, p, x);
      var rCand = axpy(-alpha, Ap, r);
      var relRes = norm2(rCand) / denom;

      if (!Number.isFinite(relRes) || relRes > divergeBound) {
        reason = 'diverged';
        break;
      }

      x = xCand;
      r = rCand;
      iterations = iter;
      residuals.push(relRes);
      if (xTrue) trueErrors.push(relTrueError(x, xTrue, xTrueNorm));
      if (recordIterates) iterates.push(x.slice());

      if (relRes <= tol) {
        // Verify exact true residual before declaring convergence
        var rTrue = vecSub(b, matvec(x));
        var trueRel = norm2(rTrue) / denom;
        residuals[residuals.length - 1] = trueRel;
        if (trueRel <= tol) {
          converged = true;
          reason = 'converged';
          break;
        }
        // Drift detected: refresh residual and continue
        r = rTrue;
      }

      var zNew = applyPC(r);
      var rzNew = dot(r, zNew);
      if (!Number.isFinite(rzNew) || rzNew <= 0) {
        reason = 'precond_not_spd';
        break;
      }
      var beta = rzNew / rz;
      for (var i = 0; i < n; i++) p[i] = zNew[i] + beta * p[i];
      rz = rzNew;
    }

    var finalRes = norm2(vecSub(b, matvec(x))) / denom;
    converged = Number.isFinite(finalRes) && finalRes <= tol;
    if (converged) reason = 'converged';

    return {
      x: x,
      residuals: residuals,
      trueErrors: trueErrors,
      iterates: iterates,
      aOrthoMax: aOrthoMax,
      converged: converged,
      iterations: iterations,
      matvecs: matvecs,
      basisVectors: 4,
      finalRelResidual: finalRes,
      reason: reason
    };
  }

  function solveGMRES(matvecOrCsr, b, opts) {
    var options = opts || {};
    var matvec = asMatVec(matvecOrCsr);
    var hasPC = !!options.precond;
    var applyPC = asPrecond(options.precond);
    var side = options.side === 'left' ? 'left' : 'right';
    var n = b.length;
    var maxIter = options.maxIter !== undefined ? options.maxIter : Math.min(n * 2, 500);
    var restart = options.restart !== undefined ? options.restart : Math.min(n, 30);
    restart = Math.max(1, Math.min(restart, n));
    var tol = options.tol !== undefined ? options.tol : 1e-8;
    var x = options.x0 ? vecCopy(options.x0) : zeros(n);
    var xTrue = options.xTrue || null;
    var xTrueNorm = xTrue ? norm2(xTrue) : 0;

    var r0 = vecSub(b, matvec(x));
    var r0Norm = norm2(r0);
    var bNorm = norm2(b);
    var denom = bNorm > 0 ? bNorm : (r0Norm > 0 ? r0Norm : 1);
    var initRel = r0Norm / denom;

    var leftPC = hasPC && side === 'left';
    var rightPC = hasPC && side === 'right';
    var bPreNorm = leftPC ? norm2(applyPC(b)) : bNorm;
    var r0PreNorm = leftPC ? norm2(applyPC(r0)) : r0Norm;
    var denomPre = bPreNorm > 0 ? bPreNorm : (r0PreNorm > 0 ? r0PreNorm : 1);

    var residuals = [initRel];
    var precondResiduals = [r0PreNorm / denomPre];
    var trueErrors = xTrue ? [relTrueError(x, xTrue, xTrueNorm)] : [];

    if (initRel <= tol) {
      return {
        x: x,
        residuals: residuals,
        precondResiduals: precondResiduals,
        trueErrors: trueErrors,
        converged: true,
        iterations: 0,
        restarts: 0,
        matvecs: 0,
        basisVectors: 0,
        finalRelResidual: initRel,
        reason: 'converged'
      };
    }

    var totalIter = 0;
    var restarts = 0;
    var matvecs = 0;
    var converged = false;
    var reason = 'max_iter';

    while (totalIter < maxIter) {
      var rTrue = vecSub(b, matvec(x));
      var rWork = leftPC ? applyPC(rTrue) : rTrue;
      var beta = norm2(rWork);

      if (!Number.isFinite(beta)) {
        reason = 'diverged';
        break;
      }
      if (beta <= 1e-300) {
        var checkZero = norm2(rTrue) / denom;
        if (checkZero <= tol) {
          converged = true;
          reason = 'converged';
        } else {
          reason = 'precond_breakdown';
        }
        break;
      }

      var m = Math.min(restart, maxIter - totalIter);
      var V = [vecScale(1 / beta, rWork)];
      var Z = []; // Stores M^{-1} V[j] for right preconditioning
      var H = []; // Column-major upper Hessenberg after Givens
      var cs = new Array(m);
      var sn = new Array(m);
      var g = zeros(m + 1);
      g[0] = beta;

      var extractSolution = function (k) {
        var y = zeros(k);
        for (var i = k - 1; i >= 0; i--) {
          var s = g[i];
          for (var l = i + 1; l < k; l++) s -= H[l][i] * y[l];
          var hdiag = H[i][i];
          if (!Number.isFinite(hdiag) || Math.abs(hdiag) <= 1e-300) return null;
          y[i] = s / hdiag;
        }
        var xOut = x.slice();
        var basis = rightPC ? Z : V;
        for (var c = 0; c < k; c++) {
          var yc = y[c];
          var bc = basis[c];
          for (var r = 0; r < n; r++) xOut[r] += yc * bc[r];
        }
        return xOut;
      };

      var cycleBroken = false;

      for (var j = 0; j < m; j++) {
        var w;
        if (rightPC) {
          var zj = applyPC(V[j]);
          Z.push(zj);
          w = matvec(zj);
        } else if (leftPC) {
          w = applyPC(matvec(V[j]));
        } else {
          w = matvec(V[j]);
        }
        matvecs++;

        // Modified Gram-Schmidt with DGKS re-orthogonalization
        var hcol = zeros(j + 2);
        var wNormBefore = norm2(w);
        for (var i = 0; i <= j; i++) {
          var hij = dot(V[i], w);
          hcol[i] = hij;
          var Vi = V[i];
          for (var idx = 0; idx < n; idx++) w[idx] -= hij * Vi[idx];
        }
        var wNormAfter = norm2(w);
        if (wNormAfter < 0.7071067811865476 * wNormBefore) {
          for (var iRe = 0; iRe <= j; iRe++) {
            var dh = dot(V[iRe], w);
            hcol[iRe] += dh;
            var ViRe = V[iRe];
            for (var idx2 = 0; idx2 < n; idx2++) w[idx2] -= dh * ViRe[idx2];
          }
          wNormAfter = norm2(w);
        }
        hcol[j + 1] = wNormAfter;

        var happyBreakdown = !Number.isFinite(wNormAfter) || wNormAfter <= 1e-14 * wNormBefore || wNormAfter <= 1e-300;
        if (!happyBreakdown) {
          V.push(vecScale(1 / wNormAfter, w));
        } else {
          hcol[j + 1] = 0;
        }

        // Apply previous Givens rotations to hcol
        for (var ig = 0; ig < j; ig++) {
          var tmp = cs[ig] * hcol[ig] + sn[ig] * hcol[ig + 1];
          hcol[ig + 1] = -sn[ig] * hcol[ig] + cs[ig] * hcol[ig + 1];
          hcol[ig] = tmp;
        }

        // Compute new Givens rotation to zero hcol[j + 1]
        var aG = hcol[j];
        var bG = hcol[j + 1];
        var rG = Math.hypot(aG, bG);
        if (rG === 0) {
          cs[j] = 1;
          sn[j] = 0;
        } else {
          cs[j] = aG / rG;
          sn[j] = bG / rG;
        }
        hcol[j] = cs[j] * aG + sn[j] * bG;
        hcol[j + 1] = 0;

        // Rotate RHS vector g
        g[j + 1] = -sn[j] * g[j];
        g[j] = cs[j] * g[j];

        H.push(hcol);
        totalIter++;

        var arnoldiRes = Math.abs(g[j + 1]);
        precondResiduals.push(arnoldiRes / denomPre);

        if (!leftPC) {
          // Right PC or unpreconditioned: Arnoldi residual equals true residual
          var estTrueRel = arnoldiRes / denom;
          residuals.push(estTrueRel);
          var xStep = null;
          if (xTrue) {
            xStep = extractSolution(j + 1);
            trueErrors.push(xStep ? relTrueError(xStep, xTrue, xTrueNorm) : trueErrors[trueErrors.length - 1]);
          }
          if (estTrueRel <= tol || happyBreakdown) {
            var xCand = xStep || extractSolution(j + 1);
            if (!xCand) {
              reason = 'hessenberg_singular';
              cycleBroken = true;
              break;
            }
            var rCheck = vecSub(b, matvec(xCand));
            var trueCheck = norm2(rCheck) / denom;
            residuals[residuals.length - 1] = trueCheck;
            if (xTrue) trueErrors[trueErrors.length - 1] = relTrueError(xCand, xTrue, xTrueNorm);
            if (trueCheck <= tol) {
              x = xCand;
              converged = true;
              reason = 'converged';
              cycleBroken = true;
              break;
            }
            if (happyBreakdown) {
              x = xCand;
              reason = 'happy_breakdown_stalled';
              cycleBroken = true;
              break;
            }
          }
        } else {
          // Left PC: compute true residual explicitly to avoid false convergence
          var xLeft = extractSolution(j + 1);
          if (!xLeft) {
            residuals.push(residuals[residuals.length - 1]);
            if (xTrue) trueErrors.push(trueErrors[trueErrors.length - 1]);
            reason = 'hessenberg_singular';
            cycleBroken = true;
            break;
          }
          var rLeft = vecSub(b, matvec(xLeft));
          var relLeft = norm2(rLeft) / denom;
          residuals.push(relLeft);
          if (xTrue) trueErrors.push(relTrueError(xLeft, xTrue, xTrueNorm));
          if (relLeft <= tol) {
            x = xLeft;
            converged = true;
            reason = 'converged';
            cycleBroken = true;
            break;
          }
          if (happyBreakdown) {
            x = xLeft;
            reason = 'happy_breakdown_stalled';
            cycleBroken = true;
            break;
          }
        }
      }

      if (converged || cycleBroken) break;

      var xEnd = extractSolution(H.length);
      if (!xEnd) {
        reason = 'hessenberg_singular';
        break;
      }
      x = xEnd;
      var rCycle = vecSub(b, matvec(x));
      var relCycle = norm2(rCycle) / denom;
      residuals[residuals.length - 1] = relCycle;
      if (xTrue) trueErrors[trueErrors.length - 1] = relTrueError(x, xTrue, xTrueNorm);
      if (relCycle <= tol) {
        converged = true;
        reason = 'converged';
        break;
      }
      if (totalIter < maxIter) {
        restarts++;
        matvecs++;
      }
    }

    var finalRes = norm2(vecSub(b, matvec(x))) / denom;
    converged = Number.isFinite(finalRes) && finalRes <= tol;
    if (converged) reason = 'converged';

    return {
      x: x,
      residuals: residuals,
      precondResiduals: precondResiduals,
      trueErrors: trueErrors,
      converged: converged,
      iterations: totalIter,
      restarts: restarts,
      matvecs: matvecs,
      basisVectors: Math.min(totalIter, restart),
      finalRelResidual: finalRes,
      reason: reason
    };
  }

  function solveMINRES(matvecOrCsr, b, opts) {
    var options = opts || {};
    var matvec = asMatVec(matvecOrCsr);
    var hasPC = !!options.precond;
    var applyPC = asPrecond(options.precond);
    var n = b.length;
    var maxIter = options.maxIter !== undefined ? options.maxIter : Math.min(n * 3, 500);
    var tol = options.tol !== undefined ? options.tol : 1e-8;
    var x = options.x0 ? vecCopy(options.x0) : zeros(n);
    var xTrue = options.xTrue || null;
    var xTrueNorm = xTrue ? norm2(xTrue) : 0;

    var r0 = vecSub(b, matvec(x));
    var r0Norm = norm2(r0);
    var bNorm = norm2(b);
    var denom = bNorm > 0 ? bNorm : (r0Norm > 0 ? r0Norm : 1);
    var initRel = r0Norm / denom;

    var residuals = [initRel];
    var trueErrors = xTrue ? [relTrueError(x, xTrue, xTrueNorm)] : [];

    if (initRel <= tol) {
      return {
        x: x,
        residuals: residuals,
        trueErrors: trueErrors,
        converged: true,
        iterations: 0,
        matvecs: 0,
        basisVectors: 5,
        finalRelResidual: initRel,
        reason: 'converged'
      };
    }

    var y0 = applyPC(r0);
    var ry0 = dot(r0, y0);
    if (!Number.isFinite(ry0) || ry0 <= 0) {
      return {
        x: x,
        residuals: residuals,
        trueErrors: trueErrors,
        converged: false,
        iterations: 0,
        matvecs: 0,
        basisVectors: 5,
        finalRelResidual: initRel,
        reason: 'precond_not_spd'
      };
    }

    var beta1 = Math.sqrt(ry0);
    var qPrev = zeros(n);
    var qCurr = vecScale(1 / beta1, r0);
    var vCurr = vecScale(1 / beta1, y0);
    var oldBeta = 0;

    // Incremental Givens QR state for tridiagonal Lanczos matrix
    var cPrev2 = 1, sPrev2 = 0;
    var cPrev1 = 1, sPrev1 = 0;
    var phiBar = beta1;
    var wPrev2 = zeros(n);
    var wPrev1 = zeros(n);

    var converged = false;
    var iterations = 0;
    var matvecs = 0;
    var reason = 'max_iter';
    var divergeBound = 1e12 * Math.max(initRel, 1);
    var anormEst = 0;

    for (var iter = 1; iter <= maxIter; iter++) {
      var Av = matvec(vCurr);
      matvecs++;
      var alpha = dot(vCurr, Av);

      // rNext = A v_k - alpha_k q_k - beta_k q_{k-1}
      var rNext = new Array(n);
      for (var i = 0; i < n; i++) {
        rNext[i] = Av[i] - alpha * qCurr[i] - oldBeta * qPrev[i];
      }

      var yNext = applyPC(rNext);
      var ryNext = dot(rNext, yNext);
      var rNextSq = dot(rNext, rNext);
      if (!Number.isFinite(ryNext) || ryNext < -1e-12 * Math.max(rNextSq, 1e-30)) {
        reason = 'precond_not_spd';
        break;
      }
      var betaNext = ryNext > 0 ? Math.sqrt(ryNext) : 0;
      var stepNorm = Math.hypot(alpha, betaNext);
      if (stepNorm > anormEst) anormEst = stepNorm;

      // Apply previous two Givens rotations to column k = [0, oldBeta, alpha, betaNext]^T
      var epsK = sPrev2 * oldBeta;
      var delta1 = cPrev2 * oldBeta;

      var delta2 = cPrev1 * delta1 + sPrev1 * alpha;
      var gamma1 = -sPrev1 * delta1 + cPrev1 * alpha;

      // Compute new Givens rotation to eliminate betaNext against gamma1
      var gamma2 = Math.hypot(gamma1, betaNext);
      var cK, sK;
      if (gamma2 <= 1e-15 * Math.max(anormEst, 1e-30)) {
        reason = 'singular_system';
        break;
      }
      cK = gamma1 / gamma2;
      sK = betaNext / gamma2;

      var phiK = cK * phiBar;
      var phiBarNew = -sK * phiBar;

      // Update search direction w_k = (v_k - delta2 * w_{k-1} - epsK * w_{k-2}) / gamma2
      var wK = new Array(n);
      var invGamma2 = 1 / gamma2;
      for (var j = 0; j < n; j++) {
        wK[j] = (vCurr[j] - delta2 * wPrev1[j] - epsK * wPrev2[j]) * invGamma2;
        x[j] += phiK * wK[j];
      }

      iterations = iter;

      var betaTol = 1e-14 * Math.max(anormEst, 1e-30);
      var relRes;
      if (hasPC || Math.abs(phiBarNew) / denom <= tol * 10 || betaNext <= betaTol) {
        relRes = norm2(vecSub(b, matvec(x))) / denom;
      } else {
        relRes = Math.abs(phiBarNew) / denom;
      }

      if (!Number.isFinite(relRes) || relRes > divergeBound) {
        reason = 'diverged';
        break;
      }

      residuals.push(relRes);
      if (xTrue) trueErrors.push(relTrueError(x, xTrue, xTrueNorm));

      if (relRes <= tol) {
        var trueRel = norm2(vecSub(b, matvec(x))) / denom;
        residuals[residuals.length - 1] = trueRel;
        if (trueRel <= tol) {
          converged = true;
          reason = 'converged';
          break;
        }
      }

      if (betaNext <= betaTol) {
        var checkExact = norm2(vecSub(b, matvec(x))) / denom;
        residuals[residuals.length - 1] = checkExact;
        if (checkExact <= tol) {
          converged = true;
          reason = 'converged';
        } else {
          reason = 'lanczos_breakdown';
        }
        break;
      }

      // Shift state for next step
      qPrev = qCurr;
      qCurr = vecScale(1 / betaNext, rNext);
      vCurr = vecScale(1 / betaNext, yNext);
      oldBeta = betaNext;

      wPrev2 = wPrev1;
      wPrev1 = wK;
      cPrev2 = cPrev1;
      sPrev2 = sPrev1;
      cPrev1 = cK;
      sPrev1 = sK;
      phiBar = phiBarNew;
    }

    var finalRes = norm2(vecSub(b, matvec(x))) / denom;
    converged = Number.isFinite(finalRes) && finalRes <= tol;
    if (converged) reason = 'converged';

    return {
      x: x,
      residuals: residuals,
      trueErrors: trueErrors,
      converged: converged,
      iterations: iterations,
      matvecs: matvecs,
      basisVectors: 5,
      finalRelResidual: finalRes,
      reason: reason
    };
  }

  function solveBiCGSTAB(matvecOrCsr, b, opts) {
    var options = opts || {};
    var matvec = asMatVec(matvecOrCsr);
    var applyPC = asPrecond(options.precond);
    var n = b.length;
    var maxIter = options.maxIter !== undefined ? options.maxIter : Math.min(n * 3, 500);
    var tol = options.tol !== undefined ? options.tol : 1e-8;
    var x = options.x0 ? vecCopy(options.x0) : zeros(n);
    var xTrue = options.xTrue || null;
    var xTrueNorm = xTrue ? norm2(xTrue) : 0;

    var r = vecSub(b, matvec(x));
    var r0Norm = norm2(r);
    var bNorm = norm2(b);
    var denom = bNorm > 0 ? bNorm : (r0Norm > 0 ? r0Norm : 1);
    var initRel = r0Norm / denom;

    var residuals = [initRel];
    var trueErrors = xTrue ? [relTrueError(x, xTrue, xTrueNorm)] : [];

    if (initRel <= tol) {
      return {
        x: x,
        residuals: residuals,
        trueErrors: trueErrors,
        converged: true,
        iterations: 0,
        matvecs: 0,
        basisVectors: 6,
        finalRelResidual: initRel,
        reason: 'converged'
      };
    }

    var rHat = r.slice();
    var rho = 1;
    var alpha = 1;
    var omega = 1;
    var v = zeros(n);
    var p = zeros(n);

    var converged = false;
    var iterations = 0;
    var matvecs = 0;
    var reason = 'max_iter';
    var divergeBound = 1e12 * Math.max(initRel, 1);

    for (var iter = 1; iter <= maxIter; iter++) {
      var rhoNew = dot(rHat, r);
      var rNorm = norm2(r);
      if (!Number.isFinite(rhoNew) || Math.abs(rhoNew) <= 1e-30 * r0Norm * rNorm) {
        reason = 'bicgstab_rho_breakdown';
        break;
      }

      if (iter === 1) {
        p = r.slice();
      } else {
        if (Math.abs(rho) <= 1e-300 || Math.abs(omega) <= 1e-300) {
          reason = 'bicgstab_omega_breakdown';
          break;
        }
        var beta = (rhoNew / rho) * (alpha / omega);
        for (var i = 0; i < n; i++) {
          p[i] = r[i] + beta * (p[i] - omega * v[i]);
        }
      }

      var y = applyPC(p);
      v = matvec(y);
      matvecs++;
      var rHatV = dot(rHat, v);
      var vNorm = norm2(v);
      if (!Number.isFinite(rHatV) || Math.abs(rHatV) <= 1e-30 * r0Norm * vNorm) {
        reason = 'bicgstab_alpha_breakdown';
        break;
      }

      alpha = rhoNew / rHatV;
      var s = axpy(-alpha, v, r);
      var sNorm = norm2(s);

      // Check early half-step convergence
      if (sNorm / denom <= tol) {
        var xHalf = axpy(alpha, y, x);
        var relHalf = norm2(vecSub(b, matvec(xHalf))) / denom;
        if (relHalf <= tol) {
          x = xHalf;
          iterations = iter;
          residuals.push(relHalf);
          if (xTrue) trueErrors.push(relTrueError(x, xTrue, xTrueNorm));
          converged = true;
          reason = 'converged';
          break;
        }
      }

      var z = applyPC(s);
      var t = matvec(z);
      matvecs++;
      var tTt = dot(t, t);
      var tTs = dot(t, s);
      if (!Number.isFinite(tTt) || tTt <= 1e-300) {
        omega = 0;
      } else {
        omega = tTs / tTt;
      }

      var xNew = new Array(n);
      var rNew = new Array(n);
      for (var j = 0; j < n; j++) {
        xNew[j] = x[j] + alpha * y[j] + omega * z[j];
        rNew[j] = s[j] - omega * t[j];
      }

      var relRes = norm2(rNew) / denom;
      if (!Number.isFinite(relRes) || relRes > divergeBound) {
        reason = 'diverged';
        break;
      }

      x = xNew;
      r = rNew;
      iterations = iter;
      residuals.push(relRes);
      if (xTrue) trueErrors.push(relTrueError(x, xTrue, xTrueNorm));

      if (relRes <= tol) {
        var rTrue = vecSub(b, matvec(x));
        var trueRel = norm2(rTrue) / denom;
        residuals[residuals.length - 1] = trueRel;
        if (trueRel <= tol) {
          converged = true;
          reason = 'converged';
          break;
        }
        r = rTrue;
      }

      if (Math.abs(omega) <= 1e-300 || (tTt > 0 && Math.abs(tTs) <= 1e-30 * Math.sqrt(tTt) * sNorm)) {
        reason = 'bicgstab_omega_breakdown';
        break;
      }
      rho = rhoNew;
    }

    var finalRes = norm2(vecSub(b, matvec(x))) / denom;
    converged = Number.isFinite(finalRes) && finalRes <= tol;
    if (converged) reason = 'converged';

    return {
      x: x,
      residuals: residuals,
      trueErrors: trueErrors,
      converged: converged,
      iterations: iterations,
      matvecs: matvecs,
      basisVectors: 6,
      finalRelResidual: finalRes,
      reason: reason
    };
  }

  // =========================================================================
  // 5. Preconditioners & Eigenvalues (Part IV & Synthesis)
  // =========================================================================

  function buildJacobiPC(csrOrA) {
    var csr = ensureCSR(csrOrA);
    var n = csr.n;
    var diag = extractDiagonalCSR(csr);
    var invDiag = new Array(n);
    var hasZeroDiag = false;
    for (var i = 0; i < n; i++) {
      if (Math.abs(diag[i]) > 1e-15) {
        invDiag[i] = 1 / diag[i];
      } else {
        invDiag[i] = 1.0;
        hasZeroDiag = true;
      }
    }
    return {
      n: n,
      invDiag: invDiag,
      hasZeroDiag: hasZeroDiag,
      apply: function (v) {
        var out = new Array(n);
        for (var k = 0; k < n; k++) out[k] = invDiag[k] * v[k];
        return out;
      }
    };
  }

  function buildSSORPC(csrOrA, omega) {
    var csr = ensureCSR(csrOrA);
    var n = csr.n;
    var w = omega !== undefined ? omega : 1.0;
    var diag = extractDiagonalCSR(csr);
    var hasZeroDiag = false;
    for (var d = 0; d < n; d++) {
      if (Math.abs(diag[d]) <= 1e-15) {
        diag[d] = 1.0;
        hasZeroDiag = true;
      }
    }

    var val = csr.val;
    var colIdx = csr.colIdx;
    var rowPtr = csr.rowPtr;
    // M_SSOR^{-1} = w*(2 - w) * (D + w U)^{-1} * D * (D + w L)^{-1}
    // Symmetric positive definite whenever A is SPD and 0 < w < 2.
    var scaleFactor = (w > 0 && w < 2) ? w * (2 - w) : 1.0;

    return {
      n: n,
      omega: w,
      hasZeroDiag: hasZeroDiag,
      apply: function (v) {
        // Forward solve: (D + w L) y = v
        var y = new Array(n);
        for (var i = 0; i < n; i++) {
          var s = v[i];
          var pEnd = rowPtr[i + 1];
          for (var p = rowPtr[i]; p < pEnd; p++) {
            var j = colIdx[p];
            if (j < i) s -= w * val[p] * y[j];
          }
          y[i] = s / diag[i];
        }

        // Middle diagonal scaling: rhs = scaleFactor * D * y
        var rhs = new Array(n);
        for (var k = 0; k < n; k++) rhs[k] = scaleFactor * diag[k] * y[k];

        // Backward solve: (D + w U) z = rhs
        var z = new Array(n);
        for (var i2 = n - 1; i2 >= 0; i2--) {
          var s2 = rhs[i2];
          var pEnd2 = rowPtr[i2 + 1];
          for (var p2 = rowPtr[i2]; p2 < pEnd2; p2++) {
            var j2 = colIdx[p2];
            if (j2 > i2) s2 -= w * val[p2] * z[j2];
          }
          z[i2] = s2 / diag[i2];
        }
        return z;
      }
    };
  }

  // Minimal binary min-heap for exact ordered IKJ ILU(k) column processing
  function createMinHeap() {
    var data = [];
    return {
      push: function (val) {
        data.push(val);
        var idx = data.length - 1;
        while (idx > 0) {
          var parent = (idx - 1) >> 1;
          if (data[parent] <= data[idx]) break;
          var tmp = data[parent];
          data[parent] = data[idx];
          data[idx] = tmp;
          idx = parent;
        }
      },
      pop: function () {
        var top = data[0];
        var last = data.pop();
        if (data.length > 0) {
          data[0] = last;
          var idx = 0;
          var len = data.length;
          while (true) {
            var left = 2 * idx + 1;
            var right = left + 1;
            var smallest = idx;
            if (left < len && data[left] < data[smallest]) smallest = left;
            if (right < len && data[right] < data[smallest]) smallest = right;
            if (smallest === idx) break;
            var tmp = data[idx];
            data[idx] = data[smallest];
            data[smallest] = tmp;
            idx = smallest;
          }
        }
        return top;
      },
      size: function () { return data.length; }
    };
  }

  function buildILUk(csrOrA, level) {
    var csr = ensureCSR(csrOrA);
    var n = csr.n;
    var pMax = (level === 'exact' || level === Infinity)
      ? Infinity
      : Math.max(0, Math.floor(level !== undefined ? level : 0));

    var INF = 1e9;
    var valW = new Float64Array(n);
    var levW = new Int32Array(n);
    var inHeap = new Uint8Array(n);
    for (var init = 0; init < n; init++) levW[init] = INF;

    var L_val = [], L_col = [], L_rowPtr = new Array(n + 1);
    var U_val = [], U_col = [], U_lev = [], U_rowPtr = new Array(n + 1);
    var U_diag = new Float64Array(n);
    L_rowPtr[0] = 0;
    U_rowPtr[0] = 0;

    var levels = [];
    var breakdown = false;
    var breakdownRow = -1;

    // Saad Algorithm 10.5: Exact level-of-fill IKJ ILU(p)
    for (var i = 0; i < n; i++) {
      var touched = [];
      var heap = createMinHeap();

      // Load original row i of A with fill level 0
      var pStart = csr.rowPtr[i];
      var pEnd = csr.rowPtr[i + 1];
      var hasDiag = false;
      for (var p = pStart; p < pEnd; p++) {
        var col = csr.colIdx[p];
        if (col === i) hasDiag = true;
        if (levW[col] === INF) {
          touched.push(col);
        }
        valW[col] += csr.val[p];
        levW[col] = 0;
        if (col < i && !inHeap[col]) {
          inHeap[col] = 1;
          heap.push(col);
        }
      }
      if (!hasDiag) {
        touched.push(i);
        valW[i] = 0;
        levW[i] = 0;
      }

      // Process active columns k < i in strictly ascending order
      while (heap.size() > 0) {
        var k = heap.pop();
        if (levW[k] > pMax) continue;

        var ukk = U_diag[k];
        if (!Number.isFinite(ukk) || Math.abs(ukk) <= 1e-15) {
          breakdown = true;
          if (breakdownRow === -1) breakdownRow = i;
          valW[k] = 0;
          continue;
        }

        var mult = valW[k] / ukk;
        valW[k] = mult;
        var levIK = levW[k];

        // Update row i using upper part of row k (j > k)
        var uStart = U_rowPtr[k];
        var uEnd = U_rowPtr[k + 1];
        for (var up = uStart; up < uEnd; up++) {
          var j = U_col[up];
          if (j <= k) continue;
          var newLev = levIK + U_lev[up] + 1;

          if (levW[j] === INF) {
            // Only allocate temporary slot if level could become <= pMax or if exact
            // Note: keeping all reachable entries during row i matches Saad Alg 10.5
            // exactly before end-of-row dropping.
            touched.push(j);
            valW[j] = -mult * U_val[up];
            levW[j] = newLev;
          } else {
            valW[j] -= mult * U_val[up];
            if (newLev < levW[j]) levW[j] = newLev;
          }

          if (j < i && levW[j] <= pMax && !inHeap[j]) {
            inHeap[j] = 1;
            heap.push(j);
          }
        }
      }

      // Drop entries with levW[j] > pMax (always keeping diagonal j == i)
      touched.sort(function (a, b) { return a - b; });
      for (var tIdx = 0; tIdx < touched.length; tIdx++) {
        var c = touched[tIdx];
        var lv = levW[c];
        var vv = valW[c];

        if (lv <= pMax || c === i) {
          if (c < i) {
            L_col.push(c);
            L_val.push(vv);
            levels.push({ i: i, j: c, level: lv });
          } else if (c === i) {
            U_diag[i] = vv;
            if (!Number.isFinite(vv) || Math.abs(vv) <= 1e-15) {
              breakdown = true;
              if (breakdownRow === -1) breakdownRow = i;
            }
            U_col.push(i);
            U_val.push(vv);
            U_lev.push(0);
            levels.push({ i: i, j: i, level: 0 });
          } else {
            U_col.push(c);
            U_val.push(vv);
            U_lev.push(lv);
            levels.push({ i: i, j: c, level: lv });
          }
        }

        // Clean scratch arrays in O(nnz(row i))
        valW[c] = 0;
        levW[c] = INF;
        inHeap[c] = 0;
      }

      // Append unit diagonal to L
      L_col.push(i);
      L_val.push(1.0);
      L_rowPtr[i + 1] = L_val.length;
      U_rowPtr[i + 1] = U_val.length;
    }

    var L = { n: n, m: n, val: L_val, colIdx: L_col, rowPtr: L_rowPtr, nnz: L_val.length };
    var U = { n: n, m: n, val: U_val, colIdx: U_col, rowPtr: U_rowPtr, nnz: U_val.length };
    var nnzFactor = (L.nnz - n) + U.nnz;

    function apply(v) {
      // Forward solve: L y = v (unit lower triangular)
      var y = new Array(n);
      for (var i = 0; i < n; i++) {
        var s = v[i];
        var pEnd = L_rowPtr[i + 1];
        for (var p = L_rowPtr[i]; p < pEnd; p++) {
          var col = L_col[p];
          if (col < i) s -= L_val[p] * y[col];
        }
        y[i] = s;
      }
      // Backward solve: U z = y
      var z = new Array(n);
      for (var i2 = n - 1; i2 >= 0; i2--) {
        var s2 = y[i2];
        var diag = 1.0;
        var pEnd2 = U_rowPtr[i2 + 1];
        for (var p2 = U_rowPtr[i2]; p2 < pEnd2; p2++) {
          var col2 = U_col[p2];
          if (col2 === i2) diag = U_val[p2];
          else if (col2 > i2) s2 -= U_val[p2] * z[col2];
        }
        z[i2] = Math.abs(diag) > 1e-15 ? s2 / diag : 0;
      }
      return z;
    }

    return {
      n: n,
      level: level === 'exact' ? 'exact' : pMax,
      L: L,
      U: U,
      levels: levels,
      nnzOrig: csr.nnz,
      nnzFactor: nnzFactor,
      breakdown: breakdown,
      breakdownRow: breakdownRow,
      apply: apply
    };
  }

  function buildTwoLevelMG(nOrDims, opts) {
    var options = opts || {};
    var dim = 1;
    var nx, ny;

    if (Array.isArray(nOrDims)) {
      dim = 2;
      nx = nOrDims[0];
      ny = nOrDims[1];
    } else if (nOrDims && typeof nOrDims === 'object') {
      dim = 2;
      nx = nOrDims.nx;
      ny = nOrDims.ny !== undefined ? nOrDims.ny : nOrDims.nx;
    } else if (options.dim === 2 || options.ny !== undefined) {
      dim = 2;
      nx = nOrDims;
      ny = options.ny !== undefined ? options.ny : nOrDims;
    } else {
      dim = 1;
      nx = nOrDims;
      ny = 1;
    }

    var smoother = (options.smoother || 'jacobi').toLowerCase();
    var omega = options.omega !== undefined ? options.omega : (dim === 1 ? 2 / 3 : 4 / 5);
    var nu1 = options.nu1 !== undefined ? options.nu1 : 2;
    var nu2 = options.nu2 !== undefined ? options.nu2 : 2;

    var N = dim === 1 ? nx : nx * ny;
    var A = dim === 1 ? buildPoisson1D(nx).csr : buildGrid2DGraph(nx, ny, 5).csr;
    var diagA = extractDiagonalCSR(A);

    function smoothStep(x, b, direction) {
      var val = A.val;
      var colIdx = A.colIdx;
      var rowPtr = A.rowPtr;

      if (smoother === 'jacobi') {
        var xNew = new Array(N);
        for (var i = 0; i < N; i++) {
          var s = b[i];
          var pEnd = rowPtr[i + 1];
          for (var p = rowPtr[i]; p < pEnd; p++) {
            var j = colIdx[p];
            if (j !== i) s -= val[p] * x[j];
          }
          xNew[i] = (1 - omega) * x[i] + omega * (s / diagA[i]);
        }
        return xNew;
      }

      // Gauss-Seidel: forward sweep for pre-smoothing, backward sweep for post-smoothing
      var xGS = x.slice();
      if (direction >= 0) {
        for (var i2 = 0; i2 < N; i2++) {
          var s2 = b[i2];
          var pEnd2 = rowPtr[i2 + 1];
          for (var p2 = rowPtr[i2]; p2 < pEnd2; p2++) {
            var j2 = colIdx[p2];
            if (j2 !== i2) s2 -= val[p2] * xGS[j2];
          }
          xGS[i2] = s2 / diagA[i2];
        }
      } else {
        for (var i3 = N - 1; i3 >= 0; i3--) {
          var s3 = b[i3];
          var pEnd3 = rowPtr[i3 + 1];
          for (var p3 = rowPtr[i3]; p3 < pEnd3; p3++) {
            var j3 = colIdx[p3];
            if (j3 !== i3) s3 -= val[p3] * xGS[j3];
          }
          xGS[i3] = s3 / diagA[i3];
        }
      }
      return xGS;
    }

    var nc, ncx, ncy;
    var restrict, prolong, solveCoarse, Ac;

    if (dim === 1) {
      nc = Math.max(1, Math.floor(nx / 2));
      ncx = nc;
      ncy = 1;

      // Full-weighting restriction R = 0.5 * P^T
      restrict = function (rFine) {
        var rC = zeros(nc);
        for (var j = 0; j < nc; j++) {
          var f = Math.min(2 * j + 1, nx - 1);
          var sum = 0.5 * rFine[f];
          if (f - 1 >= 0) sum += 0.25 * rFine[f - 1];
          if (f + 1 < nx) sum += 0.25 * rFine[f + 1];
          rC[j] = sum;
        }
        return rC;
      };

      // Linear prolongation P
      prolong = function (eCoarse) {
        var eF = zeros(nx);
        for (var j = 0; j < nc; j++) {
          var f = Math.min(2 * j + 1, nx - 1);
          var v = eCoarse[j];
          eF[f] += v;
          if (f - 1 >= 0) eF[f - 1] += 0.5 * v;
          if (f + 1 < nx) eF[f + 1] += 0.5 * v;
        }
        return eF;
      };

      // Exact Galerkin tridiagonal coarse operator Ac = R * A * P
      // For odd nx = 2*nc + 1, this is identically 0.25 * tridiag(-1, 2, -1).
      var subA = zeros(nc);
      var diagC = zeros(nc);
      var supA = zeros(nc);
      for (var jc = 0; jc < nc; jc++) {
        var ej = zeros(nc);
        ej[jc] = 1;
        var colAc = restrict(csrMatVec(A, prolong(ej)));
        diagC[jc] = colAc[jc];
        if (jc > 0) supA[jc - 1] = colAc[jc - 1];
        if (jc + 1 < nc) subA[jc + 1] = colAc[jc + 1];
      }

      // Pre-factor tridiagonal Ac via Thomas algorithm (O(nc))
      var lSub = zeros(nc);
      var uDiag = zeros(nc);
      uDiag[0] = diagC[0];
      for (var t = 1; t < nc; t++) {
        lSub[t] = subA[t] / uDiag[t - 1];
        uDiag[t] = diagC[t] - lSub[t] * supA[t - 1];
      }

      Ac = { n: nc, sub: subA, diag: diagC, sup: supA };

      solveCoarse = function (rhs) {
        var y = new Array(nc);
        y[0] = rhs[0];
        for (var i = 1; i < nc; i++) y[i] = rhs[i] - lSub[i] * y[i - 1];
        var xC = new Array(nc);
        xC[nc - 1] = y[nc - 1] / uDiag[nc - 1];
        for (var i2 = nc - 2; i2 >= 0; i2--) {
          xC[i2] = (y[i2] - supA[i2] * xC[i2 + 1]) / uDiag[i2];
        }
        return xC;
      };
    } else {
      ncx = Math.max(1, Math.floor(nx / 2));
      ncy = Math.max(1, Math.floor(ny / 2));
      nc = ncx * ncy;

      // 2D full-weighting restriction R = 0.25 * P^T
      restrict = function (rFine) {
        var rC = zeros(nc);
        for (var cy = 0; cy < ncy; cy++) {
          var fy = 2 * cy + 1;
          for (var cx = 0; cx < ncx; cx++) {
            var fx = 2 * cx + 1;
            var sum = 0;
            for (var dy = -1; dy <= 1; dy++) {
              var yy = fy + dy;
              if (yy < 0 || yy >= ny) continue;
              var wy = dy === 0 ? 0.5 : 0.25;
              var rowOff = yy * nx;
              for (var dx = -1; dx <= 1; dx++) {
                var xx = fx + dx;
                if (xx < 0 || xx >= nx) continue;
                var wx = dx === 0 ? 0.5 : 0.25;
                sum += wx * wy * rFine[rowOff + xx];
              }
            }
            rC[cy * ncx + cx] = sum;
          }
        }
        return rC;
      };

      // 2D bilinear prolongation P
      prolong = function (eCoarse) {
        var eF = zeros(N);
        for (var cy = 0; cy < ncy; cy++) {
          var fy = 2 * cy + 1;
          for (var cx = 0; cx < ncx; cx++) {
            var fx = 2 * cx + 1;
            var v = eCoarse[cy * ncx + cx];
            if (v === 0) continue;
            for (var dy = -1; dy <= 1; dy++) {
              var yy = fy + dy;
              if (yy < 0 || yy >= ny) continue;
              var wy = dy === 0 ? 1.0 : 0.5;
              var rowOff = yy * nx;
              for (var dx = -1; dx <= 1; dx++) {
                var xx = fx + dx;
                if (xx < 0 || xx >= nx) continue;
                var wx = dx === 0 ? 1.0 : 0.5;
                eF[rowOff + xx] += wx * wy * v;
              }
            }
          }
        }
        return eF;
      };

      // Exact Galerkin coarse operator Ac = R * A * P (strictly SPD!)
      var AcDense = zeroMatrix(nc, nc);
      for (var col = 0; col < nc; col++) {
        var ec = zeros(nc);
        ec[col] = 1;
        var colVals = restrict(csrMatVec(A, prolong(ec)));
        for (var row = 0; row < nc; row++) AcDense[row][col] = colVals[row];
      }
      // Enforce exact machine symmetry before Cholesky
      for (var sr = 0; sr < nc; sr++) {
        for (var sc = sr + 1; sc < nc; sc++) {
          var avg = 0.5 * (AcDense[sr][sc] + AcDense[sc][sr]);
          AcDense[sr][sc] = avg;
          AcDense[sc][sr] = avg;
        }
      }
      Ac = denseToCSR(AcDense, 1e-15);
      var cholAc = choleskyFactor(AcDense);
      if (cholAc.spd) {
        solveCoarse = function (rhs) { return choleskySolve(cholAc.L, rhs); };
      } else {
        var luAc = luFactorDenseFast(AcDense, true, 1e-14);
        solveCoarse = function (rhs) { return luSolve(luAc.L, luAc.U, luAc.P, rhs) || zeros(nc); };
      }
    }

    function applyVcycle(xInit, b) {
      var x = xInit ? vecCopy(xInit) : zeros(N);
      // 1. Pre-smoothing
      for (var s1 = 0; s1 < nu1; s1++) x = smoothStep(x, b, +1);
      // 2. Residual & Restriction
      var rFine = vecSub(b, csrMatVec(A, x));
      var rCoarse = restrict(rFine);
      // 3. Exact coarse-grid solve
      var eCoarse = solveCoarse(rCoarse);
      // 4. Prolongation & Correction
      var eFine = prolong(eCoarse);
      for (var i = 0; i < N; i++) x[i] += eFine[i];
      // 5. Post-smoothing (reverse direction for symmetric GS V-cycle)
      for (var s2 = 0; s2 < nu2; s2++) x = smoothStep(x, b, -1);
      return x;
    }

    function smoothOnly(xInit, b, steps) {
      var x = xInit ? vecCopy(xInit) : zeros(N);
      var num = steps !== undefined ? steps : 1;
      for (var s = 0; s < num; s++) x = smoothStep(x, b, +1);
      return x;
    }

    function solve(b, maxCycles, tol, solveOpts) {
      var sOpts = solveOpts || {};
      var maxC = maxCycles !== undefined ? maxCycles : 50;
      var eps = tol !== undefined ? tol : 1e-10;
      var x = sOpts.x0 ? vecCopy(sOpts.x0) : zeros(N);
      var xTrue = sOpts.xTrue || null;
      var xTrueNorm = xTrue ? norm2(xTrue) : 0;

      var r0 = vecSub(b, csrMatVec(A, x));
      var r0Norm = norm2(r0);
      var bNorm = norm2(b);
      var denom = bNorm > 0 ? bNorm : (r0Norm > 0 ? r0Norm : 1);
      var initRel = r0Norm / denom;

      var residuals = [initRel];
      var trueErrors = xTrue ? [relTrueError(x, xTrue, xTrueNorm)] : [];

      if (initRel <= eps) {
        return {
          x: x,
          residuals: residuals,
          trueErrors: trueErrors,
          converged: true,
          iterations: 0,
          cycles: 0,
          rateEst: 0,
          finalRelResidual: initRel,
          reason: 'converged'
        };
      }

      var converged = false;
      var cycles = 0;
      var reason = 'max_iter';

      for (var cyc = 1; cyc <= maxC; cyc++) {
        x = applyVcycle(x, b);
        var relRes = norm2(vecSub(b, csrMatVec(A, x))) / denom;
        if (!Number.isFinite(relRes)) {
          reason = 'diverged';
          break;
        }
        cycles = cyc;
        residuals.push(relRes);
        if (xTrue) trueErrors.push(relTrueError(x, xTrue, xTrueNorm));
        if (relRes <= eps) {
          converged = true;
          reason = 'converged';
          break;
        }
      }

      var finalRes = norm2(vecSub(b, csrMatVec(A, x))) / denom;
      converged = Number.isFinite(finalRes) && finalRes <= eps;
      if (converged) reason = 'converged';

      return {
        x: x,
        residuals: residuals,
        trueErrors: trueErrors,
        converged: converged,
        iterations: cycles,
        cycles: cycles,
        rateEst: estimateSpectralRadius(residuals),
        finalRelResidual: finalRes,
        reason: reason
      };
    }

    function dst1D(vec) {
      var len = vec.length;
      var scale = Math.sqrt(2 / (len + 1));
      var out = new Array(len);
      for (var k = 1; k <= len; k++) {
        var s = 0;
        var freq = (k * Math.PI) / (len + 1);
        for (var i = 0; i < len; i++) {
          s += vec[i] * Math.sin(freq * (i + 1));
        }
        out[k - 1] = scale * s;
      }
      return out;
    }

    function residualModes(err) {
      if (dim === 1) {
        var signed = dst1D(err);
        var amplitudes = new Array(nx);
        var freqs = new Array(nx);
        var half = Math.floor(nx / 2);
        var lowSq = 0;
        var highSq = 0;
        for (var k = 0; k < nx; k++) {
          freqs[k] = k + 1;
          var c = signed[k];
          amplitudes[k] = Math.abs(c);
          if (k < half) lowSq += c * c;
          else highSq += c * c;
        }
        return {
          freqs: freqs,
          amplitudes: amplitudes,
          signed: signed,
          lowFreqNorm: Math.sqrt(lowSq),
          highFreqNorm: Math.sqrt(highSq),
          totalNorm: Math.sqrt(lowSq + highSq)
        };
      }

      // 2D separable DST-I
      var tmp = zeroMatrix(ny, nx);
      for (var iy = 0; iy < ny; iy++) {
        var rowIn = new Array(nx);
        for (var ix = 0; ix < nx; ix++) rowIn[ix] = err[iy * nx + ix];
        tmp[iy] = dst1D(rowIn);
      }
      var coeff2D = zeroMatrix(ny, nx);
      var amp2D = zeroMatrix(ny, nx);
      var amplitudesFlat = new Array(N);
      var halfX = Math.floor(nx / 2);
      var halfY = Math.floor(ny / 2);
      var lowSq2 = 0;
      var highSq2 = 0;

      for (var kx = 0; kx < nx; kx++) {
        var colIn = new Array(ny);
        for (var r = 0; r < ny; r++) colIn[r] = tmp[r][kx];
        var colOut = dst1D(colIn);
        for (var ky = 0; ky < ny; ky++) {
          var val2 = colOut[ky];
          coeff2D[ky][kx] = val2;
          amp2D[ky][kx] = Math.abs(val2);
          amplitudesFlat[ky * nx + kx] = Math.abs(val2);
          if (kx < halfX && ky < halfY) lowSq2 += val2 * val2;
          else highSq2 += val2 * val2;
        }
      }

      return {
        amplitudes: amplitudesFlat,
        amplitudes2D: amp2D,
        signed2D: coeff2D,
        lowFreqNorm: Math.sqrt(lowSq2),
        highFreqNorm: Math.sqrt(highSq2),
        totalNorm: Math.sqrt(lowSq2 + highSq2)
      };
    }

    return {
      dim: dim,
      n: N,
      nx: nx,
      ny: ny,
      nc: nc,
      A: A,
      Ac: Ac,
      smoother: smoother,
      omega: omega,
      nu1: nu1,
      nu2: nu2,
      apply: function (b) { return applyVcycle(zeros(N), b); },
      applyVcycle: applyVcycle,
      solve: solve,
      smoothOnly: smoothOnly,
      residualModes: residualModes
    };
  }

  function buildAdditiveSchwarzPC(csrOrA, numSubdomains, overlap) {
    var csr = ensureCSR(csrOrA);
    var n = csr.n;
    var P = Math.max(1, Math.min(Math.floor(numSubdomains || 2), n));
    var ov = Math.max(0, Math.floor(overlap || 0));

    // Build undirected adjacency graph from sparsity pattern of A
    var adj = new Array(n);
    for (var i = 0; i < n; i++) adj[i] = new Set();
    for (var r = 0; r < n; r++) {
      for (var p = csr.rowPtr[r]; p < csr.rowPtr[r + 1]; p++) {
        var c = csr.colIdx[p];
        if (c !== r) {
          adj[r].add(c);
          adj[c].add(r);
        }
      }
    }

    var subdomains = [];
    var localSolvers = [];

    for (var s = 0; s < P; s++) {
      var start = Math.floor((s * n) / P);
      var end = Math.floor(((s + 1) * n) / P);
      var core = [];
      var set = new Set();
      for (var k = start; k < end; k++) {
        core.push(k);
        set.add(k);
      }

      // Expand by `ov` graph-distance overlap layers
      var frontier = core.slice();
      for (var layer = 0; layer < ov; layer++) {
        var nextFrontier = [];
        for (var fi = 0; fi < frontier.length; fi++) {
          adj[frontier[fi]].forEach(function (nb) {
            if (!set.has(nb)) {
              set.add(nb);
              nextFrontier.push(nb);
            }
          });
        }
        frontier = nextFrontier;
        if (frontier.length === 0) break;
      }

      var indices = Array.from(set).sort(function (a, b) { return a - b; });
      var np = indices.length;
      var globalToLocal = new Map();
      for (var li = 0; li < np; li++) globalToLocal.set(indices[li], li);

      // Extract local submatrix A_p = R_p A R_p^T
      var Ap = zeroMatrix(np, np);
      for (var a = 0; a < np; a++) {
        var gRow = indices[a];
        for (var rp = csr.rowPtr[gRow]; rp < csr.rowPtr[gRow + 1]; rp++) {
          var gCol = csr.colIdx[rp];
          var bLocal = globalToLocal.get(gCol);
          if (bLocal !== undefined) {
            Ap[a][bLocal] += csr.val[rp];
          }
        }
      }

      var fac = luFactorDenseFast(Ap, true, 1e-14);
      localSolvers.push({ indices: indices, np: np, fac: fac });
      subdomains.push({
        id: s,
        core: core,
        indices: indices,
        size: np,
        overlapCount: np - core.length,
        breakdown: fac.breakdown
      });
    }

    function apply(v) {
      var out = zeros(n);
      for (var s = 0; s < localSolvers.length; s++) {
        var sub = localSolvers[s];
        if (sub.fac.breakdown) continue;
        var vp = new Array(sub.np);
        for (var a = 0; a < sub.np; a++) vp[a] = v[sub.indices[a]];
        var up = luSolve(sub.fac.L, sub.fac.U, sub.fac.P, vp);
        if (!up) continue;
        for (var a2 = 0; a2 < sub.np; a2++) out[sub.indices[a2]] += up[a2];
      }
      return out;
    }

    return {
      n: n,
      numSubdomains: P,
      overlap: ov,
      subdomains: subdomains,
      apply: apply
    };
  }

  function materializePreconditionedMatrix(csrOrA, precond, side) {
    var mv = asMatVec(csrOrA);
    var applyPC = asPrecond(precond);
    var n = Array.isArray(csrOrA) ? csrOrA.length : (csrOrA.n || csrOrA.csr.n);
    var useRight = side === 'right';
    var M = zeroMatrix(n, n);

    for (var j = 0; j < n; j++) {
      var ej = zeros(n);
      ej[j] = 1;
      var col = useRight ? mv(applyPC(ej)) : applyPC(mv(ej));
      for (var i = 0; i < n; i++) M[i][j] = col[i];
    }
    return M;
  }

  function jacobiSymmetricEigenvalues(A) {
    var n = A.length;
    var S = cloneMatrix(A);
    // Symmetrize exactly
    for (var i = 0; i < n; i++) {
      for (var j = i + 1; j < n; j++) {
        var avg = 0.5 * (S[i][j] + S[j][i]);
        S[i][j] = avg;
        S[j][i] = avg;
      }
    }
    var scale = frobeniusNorm(S);
    var tol = 1e-14 * Math.max(scale, 1e-16);

    for (var sweep = 0; sweep < 100; sweep++) {
      var maxOff = 0;
      for (var p0 = 0; p0 < n - 1; p0++) {
        for (var q0 = p0 + 1; q0 < n; q0++) {
          var v0 = Math.abs(S[p0][q0]);
          if (v0 > maxOff) maxOff = v0;
        }
      }
      if (maxOff <= tol) break;

      for (var p = 0; p < n - 1; p++) {
        for (var q = p + 1; q < n; q++) {
          var apq = S[p][q];
          if (Math.abs(apq) <= tol * 0.1) continue;
          var app = S[p][p];
          var aqq = S[q][q];
          var tau = (aqq - app) / (2 * apq);
          var t = tau >= 0
            ? 1 / (tau + Math.sqrt(1 + tau * tau))
            : -1 / (-tau + Math.sqrt(1 + tau * tau));
          var c = 1 / Math.sqrt(1 + t * t);
          var s = t * c;

          S[p][p] = app - t * apq;
          S[q][q] = aqq + t * apq;
          S[p][q] = 0;
          S[q][p] = 0;

          for (var r = 0; r < n; r++) {
            if (r === p || r === q) continue;
            var arp = S[r][p];
            var arq = S[r][q];
            var nrp = c * arp - s * arq;
            var nrq = s * arp + c * arq;
            S[r][p] = nrp;
            S[p][r] = nrp;
            S[r][q] = nrq;
            S[q][r] = nrq;
          }
        }
      }
    }

    var eigs = new Array(n);
    for (var k = 0; k < n; k++) eigs[k] = { re: S[k][k], im: 0 };
    return eigs;
  }

  function reduceToHessenberg(A) {
    var n = A.length;
    var H = cloneMatrix(A);
    for (var k = 0; k < n - 2; k++) {
      var len = n - k - 1;
      var x = new Array(len);
      for (var i = 0; i < len; i++) x[i] = H[k + 1 + i][k];
      var hh = householderVector(x);
      var v = hh.v;
      var beta = hh.beta;
      if (beta === 0) continue;

      // Left multiply: H[k+1..n-1][k..n-1]
      for (var j = k; j < n; j++) {
        var s = 0;
        for (var r = 0; r < len; r++) s += v[r] * H[k + 1 + r][j];
        var bs = beta * s;
        for (var r2 = 0; r2 < len; r2++) H[k + 1 + r2][j] -= bs * v[r2];
      }
      for (var z = k + 2; z < n; z++) H[z][k] = 0;

      // Right multiply: H[0..n-1][k+1..n-1]
      for (var rr = 0; rr < n; rr++) {
        var Hrow = H[rr];
        var sr = 0;
        for (var c = 0; c < len; c++) sr += Hrow[k + 1 + c] * v[c];
        var bsr = beta * sr;
        for (var c2 = 0; c2 < len; c2++) Hrow[k + 1 + c2] -= bsr * v[c2];
      }
    }
    return H;
  }

  function francisQREigenvalues(A) {
    var n = A.length;
    var H = reduceToHessenberg(A);

    var norm = 0;
    for (var i0 = 0; i0 < n; i0++) {
      for (var j0 = Math.max(i0 - 1, 0); j0 < n; j0++) {
        norm += Math.abs(H[i0][j0]);
      }
    }
    var eigs = [];
    if (norm === 0) {
      for (var z0 = 0; z0 < n; z0++) eigs.push({ re: 0, im: 0 });
      return eigs;
    }

    var nn = n - 1;
    var iter = 0;
    var totalIter = 0;
    var maxTotalIter = 80 * n;
    var exshift = 0;
    var p = 0, q = 0, r = 0, s = 0, w = 0, x = 0, y = 0, z = 0;

    while (nn >= 0 && totalIter < maxTotalIter) {
      // Find single small subdiagonal element for deflation
      var l = nn;
      while (l > 0) {
        s = Math.abs(H[l - 1][l - 1]) + Math.abs(H[l][l]);
        if (s === 0) s = norm;
        if (Math.abs(H[l][l - 1]) <= Math.max(EPS * s, 1e-300)) {
          H[l][l - 1] = 0;
          break;
        }
        l--;
      }

      if (l === nn) {
        // One real eigenvalue isolated
        eigs.push({ re: H[nn][nn] + exshift, im: 0 });
        nn--;
        iter = 0;
      } else if (l === nn - 1) {
        // 2x2 block isolated
        var a = H[nn - 1][nn - 1];
        var b = H[nn - 1][nn];
        var c = H[nn][nn - 1];
        var d = H[nn][nn];
        p = 0.5 * (d - a);
        q = p * p + b * c;
        z = Math.sqrt(Math.abs(q));
        if (q >= 0) {
          eigs.push({ re: a + p + z + exshift, im: 0 });
          eigs.push({ re: a + p - z + exshift, im: 0 });
        } else {
          eigs.push({ re: a + p + exshift, im: z });
          eigs.push({ re: a + p + exshift, im: -z });
        }
        nn -= 2;
        iter = 0;
      } else {
        // Francis double-shift QR step
        x = H[nn][nn];
        y = H[nn - 1][nn - 1];
        w = H[nn][nn - 1] * H[nn - 1][nn];
        iter++;
        totalIter++;

        if (iter === 10) {
          exshift += x;
          for (var ii = 0; ii <= nn; ii++) H[ii][ii] -= x;
          s = Math.abs(H[nn][nn - 1]) + Math.abs(H[nn - 1][nn - 2]);
          x = 0.75 * s;
          y = 0.75 * s;
          w = -0.4375 * s * s;
        } else if (iter > 10 && iter % 10 === 0) {
          s = Math.abs(H[nn][nn - 1]) + Math.abs(H[nn - 1][nn - 2]);
          x = 0.75 * s;
          y = 0.75 * s;
          w = -0.4375 * s * s;
        }

        // Look for two consecutive small subdiagonal elements
        var m = nn - 2;
        while (m >= l) {
          z = H[m][m];
          r = x - z;
          s = y - z;
          if (Math.abs(H[m + 1][m]) <= 1e-300) {
            m++;
            break;
          }
          p = (r * s - w) / H[m + 1][m] + H[m][m + 1];
          q = H[m + 1][m + 1] - z - r - s;
          r = H[m + 2][m + 1];
          s = Math.abs(p) + Math.abs(q) + Math.abs(r);
          if (s > 0) {
            p /= s;
            q /= s;
            r /= s;
          }
          if (m === l) break;
          var lhs = Math.abs(H[m][m - 1]) * (Math.abs(q) + Math.abs(r));
          var rhs = EPS * Math.abs(p) * (Math.abs(H[m - 1][m - 1]) + Math.abs(z) + Math.abs(H[m + 1][m + 1]));
          if (lhs <= rhs) break;
          m--;
        }

        for (var iz = m + 2; iz <= nn; iz++) {
          H[iz][iz - 2] = 0;
          if (iz > m + 2) H[iz][iz - 3] = 0;
        }

        // Double QR bulge chase on active block [l..nn]
        for (var k = m; k <= nn - 1; k++) {
          var notlast = k !== nn - 1;
          if (k !== m) {
            p = H[k][k - 1];
            q = H[k + 1][k - 1];
            r = notlast ? H[k + 2][k - 1] : 0;
            x = Math.abs(p) + Math.abs(q) + Math.abs(r);
            if (x === 0) continue;
            p /= x;
            q /= x;
            r /= x;
          }
          s = Math.sqrt(p * p + q * q + r * r);
          if (p < 0) s = -s;
          if (s !== 0) {
            if (k !== m) {
              H[k][k - 1] = -s * x;
              H[k + 1][k - 1] = 0;
              if (notlast) H[k + 2][k - 1] = 0;
            } else if (l !== m) {
              H[k][k - 1] = -H[k][k - 1];
            }
            p += s;
            x = p / s;
            y = q / s;
            z = r / s;
            q /= p;
            r /= p;

            // Row modification (left reflector)
            for (var jc = k; jc <= nn; jc++) {
              p = H[k][jc] + q * H[k + 1][jc];
              if (notlast) {
                p += r * H[k + 2][jc];
                H[k + 2][jc] -= p * z;
              }
              H[k][jc] -= p * x;
              H[k + 1][jc] -= p * y;
            }

            // Column modification (right reflector)
            var iMax = Math.min(nn, k + 3);
            for (var ir = l; ir <= iMax; ir++) {
              p = x * H[ir][k] + y * H[ir][k + 1];
              if (notlast) {
                p += z * H[ir][k + 2];
                H[ir][k + 2] -= p * r;
              }
              H[ir][k] -= p;
              H[ir][k + 1] -= p * q;
            }
          }
        }
      }
    }

    // Fallback: if maxTotalIter was hit, flush any remaining diagonal entries
    while (nn >= 0) {
      eigs.push({ re: H[nn][nn] + exshift, im: 0 });
      nn--;
    }

    return eigs;
  }

  function computeEigenvaluesSmall(AOrCsr) {
    var A = Array.isArray(AOrCsr) ? AOrCsr : csrToDense(ensureCSR(AOrCsr));
    var n = A.length;
    if (n === 0) return [];
    if (n === 1) return [{ re: A[0][0], im: 0 }];

    var eigs;
    if (n === 2) {
      var tr = A[0][0] + A[1][1];
      var det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
      var disc = tr * tr - 4 * det;
      if (disc >= 0) {
        var sd = Math.sqrt(disc);
        eigs = [
          { re: 0.5 * (tr + sd), im: 0 },
          { re: 0.5 * (tr - sd), im: 0 }
        ];
      } else {
        var si = 0.5 * Math.sqrt(-disc);
        eigs = [
          { re: 0.5 * tr, im: si },
          { re: 0.5 * tr, im: -si }
        ];
      }
    } else {
      var normA = frobeniusNorm(A);
      var symErr = frobeniusNorm(matSub(A, transpose(A)));
      if (normA === 0) {
        eigs = [];
        for (var z = 0; z < n; z++) eigs.push({ re: 0, im: 0 });
      } else if (symErr <= 1e-12 * normA) {
        eigs = jacobiSymmetricEigenvalues(A);
      } else {
        eigs = francisQREigenvalues(A);
      }
    }

    // Clean tiny numerical imaginary noise and sort deterministically
    for (var i = 0; i < eigs.length; i++) {
      if (Math.abs(eigs[i].im) < 1e-13 * Math.max(Math.abs(eigs[i].re), 1)) {
        eigs[i].im = 0;
      }
    }
    eigs.sort(function (u, v) {
      if (Math.abs(v.re - u.re) > 1e-12) return v.re - u.re;
      return v.im - u.im;
    });
    return eigs;
  }

  function powerAndEigen2D(AOrCsr, opts) {
    var options = opts || {};
    var A = Array.isArray(AOrCsr) ? AOrCsr : csrToDense(ensureCSR(AOrCsr));
    var n = A.length;
    var eigenvalues = computeEigenvaluesSmall(A);
    var spectralRadius = 0;
    for (var i = 0; i < eigenvalues.length; i++) {
      var mod = Math.hypot(eigenvalues[i].re, eigenvalues[i].im);
      if (mod > spectralRadius) spectralRadius = mod;
    }

    // Run power iteration to track dominant Rayleigh quotient trajectory
    var maxIter = options.maxIter !== undefined ? options.maxIter : 60;
    var tol = options.tol !== undefined ? options.tol : 1e-10;
    var v = options.x0 ? vecCopy(options.x0) : new Array(n);
    if (!options.x0) {
      for (var k = 0; k < n; k++) v[k] = 1 + 0.37 * Math.sin(k + 1);
    }
    var vn = norm2(v);
    if (vn > 0) v = vecScale(1 / vn, v);

    var history = [];
    var prevRq = null;
    for (var iter = 1; iter <= maxIter; iter++) {
      var Av = matVec(A, v);
      var rq = dot(v, Av);
      var avNorm = norm2(Av);
      history.push({ iter: iter, rayleigh: rq, norm: avNorm });
      if (avNorm <= 1e-300) break;
      v = vecScale(1 / avNorm, Av);
      if (prevRq !== null && Math.abs(rq - prevRq) <= tol * Math.max(Math.abs(rq), 1)) {
        // Also check residual ||Av - rq*v||
        var resCheck = norm2(axpy(-rq, v, matVec(A, v)));
        if (resCheck <= tol * Math.max(Math.abs(rq), 1)) break;
      }
      prevRq = rq;
    }

    var dominantRayleigh = history.length > 0 ? history[history.length - 1].rayleigh : 0;

    return {
      eigenvalues: eigenvalues,
      spectralRadius: spectralRadius,
      dominantRayleigh: dominantRayleigh,
      dominantVec: v,
      powerHistory: history
    };
  }

  // =========================================================================
  // Export Public API
  // =========================================================================

  return {
    // 1. Vector & Dense Matrix Basics
    dot: dot,
    norm2: norm2,
    normInf: normInf,
    axpy: axpy,
    cloneMatrix: cloneMatrix,
    matVec: matVec,
    matMul: matMul,
    transpose: transpose,
    frobeniusNorm: frobeniusNorm,
    residualNorm: residualNorm,

    // 2. Direct Factorizations (Part I)
    luFactorSteps: luFactorSteps,
    luSolve: luSolve,
    choleskyFactor: choleskyFactor,
    choleskySolve: choleskySolve,
    ldltFactor: ldltFactor,
    qrHouseholder: qrHouseholder,
    qrGivens: qrGivens,
    qrGramSchmidt: qrGramSchmidt,
    svd2x2: svd2x2,
    buildIllConditionedMatrix: buildIllConditionedMatrix,

    // 3. Sparse Formats, Graph Elimination & Reorderings (Part II)
    denseToCOO: denseToCOO,
    denseToCSR: denseToCSR,
    denseToCSC: denseToCSC,
    denseToBSR: denseToBSR,
    csrMatVec: csrMatVec,
    csrToDense: csrToDense,
    buildGrid2DGraph: buildGrid2DGraph,
    buildArrowGraph: buildArrowGraph,
    symbolicElimination: symbolicElimination,
    orderNatural: orderNatural,
    orderRCM: orderRCM,
    orderMinDegree: orderMinDegree,
    orderNestedDissection2D: orderNestedDissection2D,
    permuteAdjList: permuteAdjList,
    graphToCSR: graphToCSR,

    // 4. Structured Matrix Benchmarks & Stationary / Krylov Solvers (Parts III & IV)
    buildTridiagSPD: buildTridiagSPD,
    buildNonsymBanded2D: buildNonsymBanded2D,
    buildSymIndefiniteBlock: buildSymIndefiniteBlock,
    tridiagSPDOmegaOpt: tridiagSPDOmegaOpt,
    tridiagSPDSpectralRadius: tridiagSPDSpectralRadius,
    buildPoisson1D: buildPoisson1D,
    buildConvDiff2D: buildConvDiff2D,
    buildSaddlePoint: buildSaddlePoint,
    buildDiagonalSpectrum: buildDiagonalSpectrum,
    poisson1DOmegaOpt: poisson1DOmegaOpt,
    poisson1DSpectralRadius: poisson1DSpectralRadius,
    solveStationary: solveStationary,
    solveSteepestDescent: solveSteepestDescent,
    solveCG: solveCG,
    solveGMRES: solveGMRES,
    solveMINRES: solveMINRES,
    solveBiCGSTAB: solveBiCGSTAB,

    // 5. Preconditioners & Eigenvalues (Part IV & Synthesis)
    buildJacobiPC: buildJacobiPC,
    buildSSORPC: buildSSORPC,
    buildILUk: buildILUk,
    buildTwoLevelMG: buildTwoLevelMG,
    buildAdditiveSchwarzPC: buildAdditiveSchwarzPC,
    materializePreconditionedMatrix: materializePreconditionedMatrix,
    computeEigenvaluesSmall: computeEigenvaluesSmall,
    powerAndEigen2D: powerAndEigen2D
  };
});
