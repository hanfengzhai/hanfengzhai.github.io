/**
 * TimeIntKernels: Verified Double-Precision Numerical Time-Integration Library
 *
 * Dual-environment UMD module:
 *   - Browser: attaches to `window.TimeIntKernels` (and `globalThis.TimeIntKernels`)
 *   - Node.js: exports via `module.exports`
 *
 * Modules:
 *   1. Complex arithmetic, stability functions R(z), stability grids, and LMM root/locus analysis
 *   2. General vector ODE integrators (explicit RK, implicit RK/SDIRK/theta, LMMs, adaptive DOPRI5, convergence)
 *   3. Canonical stiff/oscillatory/Hamiltonian test systems and geometric/symplectic integrators
 *   4. Second-order structural dynamics (Newmark-beta, HHT-alpha, Generalized-alpha, 2-DOF solver)
 *   5. Operator splitting, IMEX, Method of Lines eigenvalues, Von Neumann analysis, 1D PDEs, and Parareal
 */
(function (root, factory) {
  'use strict';
  var K = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = K;
  }
  if (typeof root !== 'undefined' && root) {
    root.TimeIntKernels = K;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  // =========================================================================
  // Internal Vector & Linear Algebra Helpers
  // =========================================================================

  function vecCopy(v) {
    var n = v.length;
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = v[i];
    return out;
  }

  function vecNormInf(v) {
    var m = 0;
    for (var i = 0; i < v.length; i++) {
      var a = Math.abs(v[i]);
      if (!Number.isFinite(a)) return Infinity;
      if (a > m) m = a;
    }
    return m;
  }

  function vecNorm2(v) {
    var s = 0;
    for (var i = 0; i < v.length; i++) {
      if (!Number.isFinite(v[i])) return Infinity;
      s += v[i] * v[i];
    }
    return Math.sqrt(s);
  }

  function vecDiffNorm2(a, b) {
    var s = 0;
    for (var i = 0; i < a.length; i++) {
      var d = a[i] - b[i];
      if (!Number.isFinite(d)) return Infinity;
      s += d * d;
    }
    return Math.sqrt(s);
  }

  function vecDiffNormInf(a, b) {
    var m = 0;
    for (var i = 0; i < a.length; i++) {
      var d = Math.abs(a[i] - b[i]);
      if (!Number.isFinite(d)) return Infinity;
      if (d > m) m = d;
    }
    return m;
  }

  function toVec(y) {
    if (typeof y === 'number') return [y];
    var n = y.length;
    var out = new Array(n);
    for (var i = 0; i < n; i++) out[i] = Number(y[i]);
    return out;
  }

  function wrapRHS(f, isScalar) {
    return function (t, v) {
      var res = isScalar ? f(t, v[0]) : f(t, v);
      if (typeof res === 'number') return [res];
      var n = res.length;
      var out = new Array(n);
      for (var i = 0; i < n; i++) out[i] = Number(res[i]);
      return out;
    };
  }

  function wrapJac(jac, isScalar, n) {
    if (!jac) return null;
    return function (t, v) {
      var J = isScalar ? jac(t, v[0]) : jac(t, v);
      if (typeof J === 'number') return [[J]];
      var out = new Array(n);
      for (var i = 0; i < n; i++) {
        out[i] = new Array(n);
        for (var j = 0; j < n; j++) out[i][j] = Number(J[i][j]);
      }
      return out;
    };
  }

  /**
   * Dense real linear solve A * x = b via Gaussian elimination with partial pivoting.
   * Inputs A (n x n nested array) and b (length n) are not mutated.
   */
  function solveLinearSystem(A, b) {
    var n = b.length;
    var M = new Array(n);
    var rhs = new Array(n);
    var i, j, k;
    for (i = 0; i < n; i++) {
      M[i] = new Array(n);
      for (j = 0; j < n; j++) {
        M[i][j] = A[i][j];
        if (!Number.isFinite(M[i][j])) return { x: null, singular: true };
      }
      rhs[i] = b[i];
      if (!Number.isFinite(rhs[i])) return { x: null, singular: true };
    }

    for (k = 0; k < n; k++) {
      var pivRow = k;
      var pivVal = Math.abs(M[k][k]);
      for (i = k + 1; i < n; i++) {
        var v = Math.abs(M[i][k]);
        if (v > pivVal) {
          pivVal = v;
          pivRow = i;
        }
      }
      if (pivVal < 1e-15) {
        return { x: null, singular: true };
      }
      if (pivRow !== k) {
        var tmpRow = M[k]; M[k] = M[pivRow]; M[pivRow] = tmpRow;
        var tmpRhs = rhs[k]; rhs[k] = rhs[pivRow]; rhs[pivRow] = tmpRhs;
      }
      var diag = M[k][k];
      for (i = k + 1; i < n; i++) {
        var factor = M[i][k] / diag;
        M[i][k] = 0;
        for (j = k + 1; j < n; j++) {
          M[i][j] -= factor * M[k][j];
        }
        rhs[i] -= factor * rhs[k];
      }
    }

    var x = new Array(n);
    for (i = n - 1; i >= 0; i--) {
      var sum = rhs[i];
      for (j = i + 1; j < n; j++) {
        sum -= M[i][j] * x[j];
      }
      x[i] = sum / M[i][i];
      if (!Number.isFinite(x[i])) return { x: null, singular: true };
    }
    return { x: x, singular: false };
  }

  /**
   * Dense real matrix determinant via Gaussian elimination with partial pivoting.
   */
  function matrixDet(A) {
    var n = A.length;
    if (n === 1) return A[0][0];
    if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];
    var M = new Array(n);
    var i, j, k;
    for (i = 0; i < n; i++) {
      M[i] = new Array(n);
      for (j = 0; j < n; j++) M[i][j] = A[i][j];
    }
    var det = 1;
    for (k = 0; k < n; k++) {
      var pivRow = k;
      var pivVal = Math.abs(M[k][k]);
      for (i = k + 1; i < n; i++) {
        var v = Math.abs(M[i][k]);
        if (v > pivVal) { pivVal = v; pivRow = i; }
      }
      if (pivVal === 0 || !Number.isFinite(pivVal)) return 0;
      if (pivRow !== k) {
        var tmp = M[k]; M[k] = M[pivRow]; M[pivRow] = tmp;
        det = -det;
      }
      det *= M[k][k];
      for (i = k + 1; i < n; i++) {
        var fac = M[i][k] / M[k][k];
        for (j = k + 1; j < n; j++) M[i][j] -= fac * M[k][j];
      }
    }
    return det;
  }

  function matMul(A, B) {
    var m = A.length;
    var p = B.length;
    var n = B[0].length;
    var C = new Array(m);
    for (var i = 0; i < m; i++) {
      C[i] = new Array(n);
      for (var j = 0; j < n; j++) {
        var s = 0;
        for (var k = 0; k < p; k++) s += A[i][k] * B[k][j];
        C[i][j] = s;
      }
    }
    return C;
  }

  /**
   * Tridiagonal Thomas algorithm: a[i]*x[i-1] + b[i]*x[i] + c[i]*x[i+1] = d[i].
   */
  function solveTridiagonal(a, b, c, d) {
    var n = d.length;
    if (n === 0) return { x: [], singular: false };
    if (n === 1) {
      if (Math.abs(b[0]) < 1e-15) return { x: null, singular: true };
      return { x: [d[0] / b[0]], singular: false };
    }
    var cp = new Array(n);
    var dp = new Array(n);
    var denom = b[0];
    if (Math.abs(denom) < 1e-15) return { x: null, singular: true };
    cp[0] = c[0] / denom;
    dp[0] = d[0] / denom;
    for (var i = 1; i < n; i++) {
      denom = b[i] - a[i] * cp[i - 1];
      if (Math.abs(denom) < 1e-15 || !Number.isFinite(denom)) {
        return { x: null, singular: true };
      }
      cp[i] = i < n - 1 ? c[i] / denom : 0;
      dp[i] = (d[i] - a[i] * dp[i - 1]) / denom;
    }
    var x = new Array(n);
    x[n - 1] = dp[n - 1];
    for (var j = n - 2; j >= 0; j--) {
      x[j] = dp[j] - cp[j] * x[j + 1];
    }
    return { x: x, singular: false };
  }

  /**
   * Exact periodic (cyclic) tridiagonal solver via sign-aware Sherman-Morrison
   * with dense partial-pivoting fallback if an intermediate pivot is near zero.
   * Row i: a[i]*x[(i-1+n)%n] + b[i]*x[i] + c[i]*x[(i+1)%n] = d[i].
   */
  function solvePeriodicTridiagonal(a, b, c, d) {
    var n = d.length;
    if (n === 0) return { x: [], singular: false };
    if (n === 1) {
      var denom1 = a[0] + b[0] + c[0];
      if (Math.abs(denom1) < 1e-15) return { x: null, singular: true };
      return { x: [d[0] / denom1], singular: false };
    }
    if (n === 2) {
      return solveLinearSystem(
        [[b[0], a[0] + c[0]], [a[1] + c[1], b[1]]],
        [d[0], d[1]]
      );
    }

    var gamma;
    if (Math.abs(b[0]) < 1e-14) {
      gamma = 1.0;
    } else if (a[0] * c[n - 1] * b[0] < 0) {
      // Skew-symmetric off-diagonal sign (e.g., Crank-Nicolson advection)
      gamma = 0.5 * b[0];
    } else {
      // Same-sign off-diagonal (e.g., implicit diffusion)
      gamma = -b[0];
    }

    var bb = vecCopy(b);
    bb[0] = b[0] - gamma;
    bb[n - 1] = b[n - 1] - (c[n - 1] * a[0]) / gamma;

    var aa = vecCopy(a);
    aa[0] = 0;
    var cc = vecCopy(c);
    cc[n - 1] = 0;

    var u = new Array(n);
    for (var i = 0; i < n; i++) u[i] = 0;
    u[0] = gamma;
    u[n - 1] = c[n - 1];

    var sy = solveTridiagonal(aa, bb, cc, d);
    var sz = solveTridiagonal(aa, bb, cc, u);

    if (!sy.singular && !sz.singular) {
      var y = sy.x;
      var z = sz.x;
      var vDotY = y[0] + (a[0] / gamma) * y[n - 1];
      var vDotZ = z[0] + (a[0] / gamma) * z[n - 1];
      var denom = 1.0 + vDotZ;
      if (Math.abs(denom) > 1e-13 && Number.isFinite(denom)) {
        var factor = vDotY / denom;
        var x = new Array(n);
        for (var k = 0; k < n; k++) x[k] = y[k] - factor * z[k];
        return { x: x, singular: false };
      }
    }

    // Fallback to dense partial-pivoting solve for arbitrary nonsingular cyclic matrix
    var M = new Array(n);
    for (var r = 0; r < n; r++) {
      M[r] = new Array(n);
      for (var col = 0; col < n; col++) M[r][col] = 0;
      M[r][(r - 1 + n) % n] += a[r];
      M[r][r] += b[r];
      M[r][(r + 1) % n] += c[r];
    }
    return solveLinearSystem(M, d);
  }

  // =========================================================================
  // MODULE 1: Complex Arithmetic & Stability Functions R(z) & LMM Analysis
  // =========================================================================

  function cAdd(a, b) {
    return [a[0] + b[0], a[1] + b[1]];
  }

  function cSub(a, b) {
    return [a[0] - b[0], a[1] - b[1]];
  }

  function cMul(a, b) {
    return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  }

  function cDiv(a, b) {
    var ar = a[0], ai = a[1], br = b[0], bi = b[1];
    if (br === 0 && bi === 0) return [NaN, NaN];
    if (Math.abs(br) >= Math.abs(bi)) {
      var r = bi / br;
      var den = br + bi * r;
      return [(ar + ai * r) / den, (ai - ar * r) / den];
    } else {
      var r2 = br / bi;
      var den2 = bi + br * r2;
      return [(ar * r2 + ai) / den2, (ai * r2 - ar) / den2];
    }
  }

  function cAbs(a) {
    return Math.hypot(a[0], a[1]);
  }

  function cArg(a) {
    return Math.atan2(a[1], a[0]);
  }

  function cSqrt(a) {
    var x = a[0], y = a[1];
    var r = Math.hypot(x, y);
    if (r === 0) return [0, 0];
    if (x >= 0) {
      var u = Math.sqrt(0.5 * (r + x));
      return [u, y / (2 * u)];
    } else {
      var v = Math.sqrt(0.5 * (r - x));
      if (y < 0) v = -v;
      return [y / (2 * v), v];
    }
  }

  function cExp(a) {
    var er = Math.exp(a[0]);
    return [er * Math.cos(a[1]), er * Math.sin(a[1])];
  }

  function cPow(a, n) {
    if (Array.isArray(n)) {
      var r0 = cAbs(a);
      if (r0 === 0) return n[0] > 0 && n[1] === 0 ? [0, 0] : [NaN, NaN];
      var logA = [Math.log(r0), cArg(a)];
      return cExp(cMul(n, logA));
    }
    if (n === 0) return [1, 0];
    if (Number.isInteger(n) && Math.abs(n) <= 64) {
      var neg = n < 0;
      var exp = neg ? -n : n;
      var res = [1, 0];
      var base = [a[0], a[1]];
      while (exp > 0) {
        if (exp & 1) res = cMul(res, base);
        exp >>= 1;
        if (exp > 0) base = cMul(base, base);
      }
      return neg ? cDiv([1, 0], res) : res;
    }
    var r = cAbs(a);
    if (r === 0) return n > 0 ? [0, 0] : [NaN, NaN];
    var theta = cArg(a);
    var rn = Math.pow(r, n);
    return [rn * Math.cos(n * theta), rn * Math.sin(n * theta)];
  }

  /**
   * Exact complex linear system solve A * x = b with partial pivoting by modulus.
   * A is n x n array of [re, im], b is length-n array of [re, im].
   */
  function solveComplexLinear(A, b) {
    var n = b.length;
    var M = new Array(n);
    var rhs = new Array(n);
    var i, j, k;
    for (i = 0; i < n; i++) {
      M[i] = new Array(n);
      for (j = 0; j < n; j++) M[i][j] = [A[i][j][0], A[i][j][1]];
      rhs[i] = [b[i][0], b[i][1]];
    }
    for (k = 0; k < n; k++) {
      var pivRow = k;
      var pivAbs = cAbs(M[k][k]);
      for (i = k + 1; i < n; i++) {
        var av = cAbs(M[i][k]);
        if (av > pivAbs) { pivAbs = av; pivRow = i; }
      }
      if (pivAbs < 1e-15 || !Number.isFinite(pivAbs)) {
        return { x: null, singular: true };
      }
      if (pivRow !== k) {
        var tr = M[k]; M[k] = M[pivRow]; M[pivRow] = tr;
        var tb = rhs[k]; rhs[k] = rhs[pivRow]; rhs[pivRow] = tb;
      }
      var diag = M[k][k];
      for (i = k + 1; i < n; i++) {
        var fac = cDiv(M[i][k], diag);
        M[i][k] = [0, 0];
        for (j = k + 1; j < n; j++) {
          M[i][j] = cSub(M[i][j], cMul(fac, M[k][j]));
        }
        rhs[i] = cSub(rhs[i], cMul(fac, rhs[k]));
      }
    }
    var x = new Array(n);
    for (i = n - 1; i >= 0; i--) {
      var s = rhs[i];
      for (j = i + 1; j < n; j++) {
        s = cSub(s, cMul(M[i][j], x[j]));
      }
      x[i] = cDiv(s, M[i][i]);
      if (!Number.isFinite(x[i][0]) || !Number.isFinite(x[i][1])) {
        return { x: null, singular: true };
      }
    }
    return { x: x, singular: false };
  }

  // Exact SDIRK2 & SDIRK3 (Alexander 1977) constants and Butcher tableaux
  var SDIRK2_GAMMA = 1.0 - Math.SQRT1_2; // 1 - sqrt(2)/2 ≈ 0.2928932188134525
  var SDIRK3_GAMMA = (function () {
    // Exact root of g^3 - 3*g^2 + 1.5*g - 1/6 = 0 in (1/6, 1/2), Newton-polished to 53 bits
    var g = 1.0 + Math.SQRT2 * Math.cos((Math.acos(2.0 * Math.SQRT2 / 3.0) + 4.0 * Math.PI) / 3.0);
    for (var it = 0; it < 6; it++) {
      var p = g * g * g - 3.0 * g * g + 1.5 * g - 1.0 / 6.0;
      var dp = 3.0 * g * g - 6.0 * g + 1.5;
      g -= p / dp;
    }
    return g; // 0.4358665215084590
  })();

  var SDIRK3_TABLEAU = (function () {
    var g = SDIRK3_GAMMA;
    var tau2 = 0.5 * (1.0 + g);
    var b1 = -(6.0 * g * g - 16.0 * g + 1.0) / 4.0;
    var b2 = (6.0 * g * g - 20.0 * g + 5.0) / 4.0;
    return {
      gamma: g,
      A: [
        [g, 0, 0],
        [tau2 - g, g, 0],
        [b1, b2, g]
      ],
      b: [b1, b2, g],
      c: [g, tau2, 1.0]
    };
  })();

  /**
   * Exact stability function R(z) = 1 + z * b^T (I - z A)^{-1} 1 from a Butcher tableau (A, b).
   */
  function rkStabilityFromTableau(A, b, re, im) {
    var s = b.length;
    var z = [re, im];
    var M = new Array(s);
    var ones = new Array(s);
    for (var i = 0; i < s; i++) {
      M[i] = new Array(s);
      ones[i] = [1, 0];
      for (var j = 0; j < s; j++) {
        var zAij = [re * A[i][j], im * A[i][j]];
        M[i][j] = i === j ? [1 - zAij[0], -zAij[1]] : [-zAij[0], -zAij[1]];
      }
    }
    var sol = solveComplexLinear(M, ones);
    if (sol.singular) {
      return { re: NaN, im: NaN, abs: Infinity, arg: NaN };
    }
    var dot = [0, 0];
    for (var k = 0; k < s; k++) {
      dot[0] += b[k] * sol.x[k][0];
      dot[1] += b[k] * sol.x[k][1];
    }
    var R = cAdd([1, 0], cMul(z, dot));
    return { re: R[0], im: R[1], abs: cAbs(R), arg: cArg(R) };
  }

  /**
   * Evaluate exact complex stability function R(z) at z = re + i*im.
   */
  function stabilityFunction(methodId, re, im, opts) {
    var id = String(methodId).toLowerCase();
    var z = [re, im];
    var R, z2, z3, z4, num, den;

    if (id === 'fe' || id === 'rk1' || id === 'euler') {
      R = [1 + re, im];
    } else if (id === 'rk2' || id === 'midpoint' || id === 'heun') {
      z2 = cMul(z, z);
      R = [1 + re + 0.5 * z2[0], im + 0.5 * z2[1]];
    } else if (id === 'rk3' || id === 'ssprk3') {
      z2 = cMul(z, z);
      z3 = cMul(z2, z);
      R = [
        1 + re + 0.5 * z2[0] + z3[0] / 6.0,
        im + 0.5 * z2[1] + z3[1] / 6.0
      ];
    } else if (id === 'rk4') {
      z2 = cMul(z, z);
      z3 = cMul(z2, z);
      z4 = cMul(z2, z2);
      R = [
        1 + re + 0.5 * z2[0] + z3[0] / 6.0 + z4[0] / 24.0,
        im + 0.5 * z2[1] + z3[1] / 6.0 + z4[1] / 24.0
      ];
    } else if (id === 'be' || id === 'bdf1') {
      R = cDiv([1, 0], [1 - re, -im]);
    } else if (id === 'cn' || id === 'trapezoidal' || id === 'implicit-midpoint') {
      R = cDiv([1 + 0.5 * re, 0.5 * im], [1 - 0.5 * re, -0.5 * im]);
    } else if (id === 'theta') {
      var theta = (opts && typeof opts.theta === 'number') ? opts.theta : 0.5;
      num = [1 + (1 - theta) * re, (1 - theta) * im];
      den = [1 - theta * re, -theta * im];
      R = cDiv(num, den);
    } else if (id === 'gauss2') {
      z2 = cMul(z, z);
      num = [1 + 0.5 * re + z2[0] / 12.0, 0.5 * im + z2[1] / 12.0];
      den = [1 - 0.5 * re + z2[0] / 12.0, -0.5 * im + z2[1] / 12.0];
      R = cDiv(num, den);
    } else if (id === 'radau2') {
      z2 = cMul(z, z);
      num = [1 + re / 3.0, im / 3.0];
      den = [1 - (2.0 * re) / 3.0 + z2[0] / 6.0, -(2.0 * im) / 3.0 + z2[1] / 6.0];
      R = cDiv(num, den);
    } else if (id === 'sdirk2') {
      var g2 = (opts && typeof opts.gamma === 'number') ? opts.gamma : SDIRK2_GAMMA;
      num = [1 + (1 - 2 * g2) * re, (1 - 2 * g2) * im];
      var f1 = [1 - g2 * re, -g2 * im];
      den = cMul(f1, f1);
      R = cDiv(num, den);
    } else if (id === 'sdirk3') {
      return rkStabilityFromTableau(SDIRK3_TABLEAU.A, SDIRK3_TABLEAU.b, re, im);
    } else {
      throw new Error('Unknown stabilityFunction methodId: ' + methodId);
    }

    if (!Number.isFinite(R[0]) || !Number.isFinite(R[1])) {
      return { re: NaN, im: NaN, abs: Infinity, arg: NaN };
    }
    return { re: R[0], im: R[1], abs: cAbs(R), arg: cArg(R) };
  }

  /**
   * Exact Linear Multistep Method coefficients:
   *   sum_{j=0}^k alpha[j] * y_{n+j} = dt * sum_{j=0}^k beta[j] * f_{n+j},  alpha[k] = 1.
   */
  function lmmCoefficients(family, order) {
    var fam = String(family).toLowerCase();
    var ord = order;

    // Allow shorthand like lmmCoefficients('bdf3') or lmmCoefficients('ab2')
    if (ord === undefined || ord === null) {
      var m = fam.match(/^(ab|am|bdf)(\d)$/);
      if (m) {
        fam = m[1];
        ord = parseInt(m[2], 10);
      }
    }

    if (fam === 'leapfrog' || fam === 'lf') {
      return {
        alpha: [-1, 0, 1],
        beta: [0, 2, 0],
        order: 2,
        k: 2,
        name: 'Leapfrog'
      };
    }

    if (fam === 'ab') {
      if (ord === 1) return { alpha: [-1, 1], beta: [1, 0], order: 1, k: 1, name: 'AB1 (Forward Euler)' };
      if (ord === 2) return { alpha: [0, -1, 1], beta: [-0.5, 1.5, 0], order: 2, k: 2, name: 'AB2' };
      if (ord === 3) return { alpha: [0, 0, -1, 1], beta: [5 / 12, -16 / 12, 23 / 12, 0], order: 3, k: 3, name: 'AB3' };
      if (ord === 4) return { alpha: [0, 0, 0, -1, 1], beta: [-9 / 24, 37 / 24, -59 / 24, 55 / 24, 0], order: 4, k: 4, name: 'AB4' };
    }

    if (fam === 'am') {
      if (ord === 1) return { alpha: [-1, 1], beta: [0, 1], order: 1, k: 1, name: 'AM1 (Backward Euler)' };
      if (ord === 2) return { alpha: [-1, 1], beta: [0.5, 0.5], order: 2, k: 1, name: 'AM2 (Trapezoidal)' };
      if (ord === 3) return { alpha: [0, -1, 1], beta: [-1 / 12, 8 / 12, 5 / 12], order: 3, k: 2, name: 'AM3' };
      if (ord === 4) return { alpha: [0, 0, -1, 1], beta: [1 / 24, -5 / 24, 19 / 24, 9 / 24], order: 4, k: 3, name: 'AM4' };
    }

    if (fam === 'bdf') {
      if (ord === 1) return { alpha: [-1, 1], beta: [0, 1], order: 1, k: 1, name: 'BDF1 (Backward Euler)' };
      if (ord === 2) return { alpha: [1 / 3, -4 / 3, 1], beta: [0, 0, 2 / 3], order: 2, k: 2, name: 'BDF2' };
      if (ord === 3) return { alpha: [-2 / 11, 9 / 11, -18 / 11, 1], beta: [0, 0, 0, 6 / 11], order: 3, k: 3, name: 'BDF3' };
      if (ord === 4) return { alpha: [3 / 25, -16 / 25, 36 / 25, -48 / 25, 1], beta: [0, 0, 0, 0, 12 / 25], order: 4, k: 4, name: 'BDF4' };
      if (ord === 5) return { alpha: [-12 / 137, 75 / 137, -200 / 137, 300 / 137, -300 / 137, 1], beta: [0, 0, 0, 0, 0, 60 / 137], order: 5, k: 5, name: 'BDF5' };
      if (ord === 6) return { alpha: [10 / 147, -72 / 147, 225 / 147, -400 / 147, 450 / 147, -360 / 147, 1], beta: [0, 0, 0, 0, 0, 0, 60 / 147], order: 6, k: 6, name: 'BDF6' };
    }

    throw new Error('Unknown LMM family/order: ' + family + ', ' + order);
  }

  function evalRealPolyComplex(coeffs, zeta) {
    // Horner evaluation of sum_{j=0}^k coeffs[j] * zeta^j
    var k = coeffs.length - 1;
    var r = [coeffs[k], 0];
    for (var j = k - 1; j >= 0; j--) {
      r = cMul(r, zeta);
      r[0] += coeffs[j];
    }
    return r;
  }

  function evalComplexPoly(coeffs, zeta) {
    // Horner evaluation of sum_{j=0}^d coeffs[j] * zeta^j (coeffs are [re, im])
    var d = coeffs.length - 1;
    var r = [coeffs[d][0], coeffs[d][1]];
    for (var j = d - 1; j >= 0; j--) {
      r = cAdd(cMul(r, zeta), coeffs[j]);
    }
    return r;
  }

  /**
   * Exact LMM boundary locus z(theta) = rho(e^{i*theta}) / sigma(e^{i*theta}), theta in [0, 2*pi].
   */
  function lmmBoundaryLocus(alpha, beta, nPts) {
    var N = nPts || 360;
    var thetaArr = new Array(N + 1);
    var reArr = new Array(N + 1);
    var imArr = new Array(N + 1);
    var points = new Array(N + 1);

    for (var i = 0; i <= N; i++) {
      var th = (2 * Math.PI * i) / N;
      var zeta = [Math.cos(th), Math.sin(th)];
      var rho = evalRealPolyComplex(alpha, zeta);
      var sigma = evalRealPolyComplex(beta, zeta);
      var sigAbs = cAbs(sigma);
      var z;
      if (sigAbs < 1e-14) {
        z = [NaN, NaN];
      } else {
        z = cDiv(rho, sigma);
      }
      thetaArr[i] = th;
      reArr[i] = z[0];
      imArr[i] = z[1];
      points[i] = { theta: th, re: z[0], im: z[1] };
    }
    return { theta: thetaArr, re: reArr, im: imArr, points: points };
  }

  /**
   * Find all k roots of characteristic polynomial pi(zeta; z) = rho(zeta) - z*sigma(zeta) = 0
   * via exact zero-root deflation + closed-form (d<=2) / Durand-Kerner iteration (d>=3).
   * Tests exact root condition: all |zeta_j| <= 1 and unimodular roots are simple.
   */
  function lmmRoots(alpha, beta, zRe, zIm) {
    var k = alpha.length - 1;
    var z = [zRe, zIm];
    var c = new Array(k + 1);
    var j;
    for (j = 0; j <= k; j++) {
      c[j] = [alpha[j] - z[0] * beta[j], -z[1] * beta[j]];
    }

    var lead = c[k];
    if (cAbs(lead) < 1e-15) {
      return {
        roots: [],
        maxAbs: Infinity,
        stable: false,
        converged: true,
        hasInfinityRoot: true
      };
    }

    // Normalize to monic polynomial p(zeta) = zeta^k + ... + p_0
    var p = new Array(k + 1);
    for (j = 0; j < k; j++) p[j] = cDiv(c[j], lead);
    p[k] = [1, 0];

    // Deflate exact zero roots so multiple roots at zeta = 0 never slow Durand-Kerner
    var rawRoots = [];
    while (p.length > 1 && cAbs(p[0]) < 1e-15) {
      rawRoots.push([0, 0]);
      p.shift();
    }

    var d = p.length - 1;
    var converged = true;

    if (d === 1) {
      rawRoots.push([-p[0][0], -p[0][1]]);
    } else if (d === 2) {
      var b1 = p[1];
      var b0 = p[0];
      var disc = cSub(cMul(b1, b1), [4 * b0[0], 4 * b0[1]]);
      var sq = cSqrt(disc);
      rawRoots.push([0.5 * (-b1[0] + sq[0]), 0.5 * (-b1[1] + sq[1])]);
      rawRoots.push([0.5 * (-b1[0] - sq[0]), 0.5 * (-b1[1] - sq[1])]);
    } else if (d >= 3) {
      // Cauchy root bound for initial circle radius
      var maxCoeff = 0;
      for (j = 0; j < d; j++) {
        var cjAbs = cAbs(p[j]);
        if (cjAbs > maxCoeff) maxCoeff = cjAbs;
      }
      var R0 = 1.0 + maxCoeff;
      var roots = new Array(d);
      for (j = 0; j < d; j++) {
        var ang = (2 * Math.PI * j) / d + 0.123456789;
        roots[j] = [R0 * Math.cos(ang), R0 * Math.sin(ang)];
      }

      var maxIter = 500;
      var tol = 1e-13;
      converged = false;
      for (var iter = 0; iter < maxIter; iter++) {
        var maxStep = 0;
        for (var m = 0; m < d; m++) {
          var pVal = evalComplexPoly(p, roots[m]);
          var prod = [1, 0];
          for (var l = 0; l < d; l++) {
            if (l === m) continue;
            var diff = cSub(roots[m], roots[l]);
            if (cAbs(diff) < 1e-15) {
              diff = [1e-12 * Math.cos(m + 1), 1e-12 * Math.sin(l + 1)];
            }
            prod = cMul(prod, diff);
          }
          var delta = cDiv(pVal, prod);
          if (Number.isFinite(delta[0]) && Number.isFinite(delta[1])) {
            roots[m] = cSub(roots[m], delta);
            var step = cAbs(delta);
            if (step > maxStep) maxStep = step;
          }
        }
        if (maxStep < tol) {
          converged = true;
          break;
        }
      }
      for (j = 0; j < d; j++) rawRoots.push(roots[j]);
    }

    var maxAbs = 0;
    var formatted = new Array(rawRoots.length);
    for (j = 0; j < rawRoots.length; j++) {
      var rj = rawRoots[j];
      var ab = cAbs(rj);
      if (ab > maxAbs) maxAbs = ab;
      formatted[j] = { re: rj[0], im: rj[1], abs: ab, arg: cArg(rj) };
    }

    // Exact root condition: all |zeta_j| <= 1 and unimodular roots are simple
    var stable = maxAbs <= 1.0 + 1e-9;
    if (stable) {
      for (var a = 0; a < rawRoots.length && stable; a++) {
        if (formatted[a].abs >= 1.0 - 1e-6) {
          for (var b = a + 1; b < rawRoots.length; b++) {
            if (cAbs(cSub(rawRoots[a], rawRoots[b])) < 1e-5) {
              stable = false;
              break;
            }
          }
        }
      }
    }

    return {
      roots: formatted,
      maxAbs: maxAbs,
      stable: stable,
      converged: converged,
      hasInfinityRoot: false
    };
  }

  /**
   * Evaluate |R(z)| (for one-step methods) or max_j |zeta_j(z)| (for LMMs) on a 2D complex grid.
   */
  function stabilityGrid(methodId, bounds, nx, ny, opts) {
    var b = bounds || {};
    var xMin, xMax, yMin, yMax;
    if (Array.isArray(b)) {
      xMin = b[0]; xMax = b[1]; yMin = b[2]; yMax = b[3];
    } else {
      xMin = typeof b.xMin === 'number' ? b.xMin : -5;
      xMax = typeof b.xMax === 'number' ? b.xMax : 2;
      yMin = typeof b.yMin === 'number' ? b.yMin : -4;
      yMax = typeof b.yMax === 'number' ? b.yMax : 4;
    }
    var Nx = nx || 120;
    var Ny = ny || 120;
    var xs = new Float64Array(Nx);
    var ys = new Float64Array(Ny);
    var values = new Float32Array(Nx * Ny);
    var i, j;

    for (i = 0; i < Nx; i++) {
      xs[i] = Nx > 1 ? xMin + ((xMax - xMin) * i) / (Nx - 1) : 0.5 * (xMin + xMax);
    }
    for (j = 0; j < Ny; j++) {
      ys[j] = Ny > 1 ? yMin + ((yMax - yMin) * j) / (Ny - 1) : 0.5 * (yMin + yMax);
    }

    var id = String(methodId).toLowerCase();
    var isLmm = /^(ab[1-4]|am[1-4]|bdf[2-6]|leapfrog|lf)$/.test(id);
    var lmm = isLmm ? lmmCoefficients(id) : null;

    for (j = 0; j < Ny; j++) {
      var yVal = ys[j];
      var rowOff = j * Nx;
      for (i = 0; i < Nx; i++) {
        var xVal = xs[i];
        var amp;
        if (isLmm) {
          amp = lmmRoots(lmm.alpha, lmm.beta, xVal, yVal).maxAbs;
        } else {
          amp = stabilityFunction(id, xVal, yVal, opts).abs;
        }
        values[rowOff + i] = Number.isFinite(amp) ? amp : Infinity;
      }
    }

    return {
      values: values,
      nx: Nx,
      ny: Ny,
      bounds: { xMin: xMin, xMax: xMax, yMin: yMin, yMax: yMax },
      xs: xs,
      ys: ys
    };
  }

  var BDF_WEDGE_ANGLES = {
    1: 90,
    2: 90,
    3: 86.03,
    4: 73.35,
    5: 51.84,
    6: 17.84
  };

  function bdfWedgeAngle(k) {
    if (!Object.prototype.hasOwnProperty.call(BDF_WEDGE_ANGLES, k)) {
      throw new Error('bdfWedgeAngle supports k = 1..6; received: ' + k);
    }
    return BDF_WEDGE_ANGLES[k];
  }

  /**
   * Numerically verify BDFk A(alpha)-stability wedge angle directly from lmmBoundaryLocus
   * with coarse scan + golden-section refinement.
   */
  function verifyBdfAngle(k) {
    var coeff = lmmCoefficients('bdf', k);
    var refDeg = bdfWedgeAngle(k);
    var nScan = 7200;
    var locus = lmmBoundaryLocus(coeff.alpha, coeff.beta, nScan);

    var minAngleRad = Math.PI * 0.5;
    var bestIdx = -1;
    for (var i = 1; i < nScan; i++) {
      var rx = locus.re[i];
      var iy = locus.im[i];
      if (Number.isFinite(rx) && Number.isFinite(iy) && rx < -1e-12) {
        var ang = Math.atan2(Math.abs(iy), -rx);
        if (ang < minAngleRad) {
          minAngleRad = ang;
          bestIdx = i;
        }
      }
    }

    if (bestIdx < 0) {
      return {
        k: k,
        referenceDeg: refDeg,
        computedDeg: 90.0,
        diffDeg: Math.abs(90.0 - refDeg),
        criticalTheta: null,
        criticalZ: null
      };
    }

    // Golden-section refinement around bestIdx
    var dTheta = (2 * Math.PI) / nScan;
    var a = locus.theta[bestIdx] - dTheta;
    var b = locus.theta[bestIdx] + dTheta;
    var phi = 0.5 * (Math.sqrt(5) - 1);

    function angleAtTheta(th) {
      var zeta = [Math.cos(th), Math.sin(th)];
      var z = cDiv(evalRealPolyComplex(coeff.alpha, zeta), evalRealPolyComplex(coeff.beta, zeta));
      if (z[0] >= -1e-14) return Math.PI * 0.5;
      return Math.atan2(Math.abs(z[1]), -z[0]);
    }

    var x1 = b - phi * (b - a);
    var x2 = a + phi * (b - a);
    var f1 = angleAtTheta(x1);
    var f2 = angleAtTheta(x2);

    for (var it = 0; it < 45; it++) {
      if (f1 < f2) {
        b = x2; x2 = x1; f2 = f1;
        x1 = b - phi * (b - a);
        f1 = angleAtTheta(x1);
      } else {
        a = x1; x1 = x2; f1 = f2;
        x2 = a + phi * (b - a);
        f2 = angleAtTheta(x2);
      }
    }

    var thStar = 0.5 * (a + b);
    var zetaStar = [Math.cos(thStar), Math.sin(thStar)];
    var zStar = cDiv(evalRealPolyComplex(coeff.alpha, zetaStar), evalRealPolyComplex(coeff.beta, zetaStar));
    var computedDeg = (angleAtTheta(thStar) * 180.0) / Math.PI;

    return {
      k: k,
      referenceDeg: refDeg,
      computedDeg: computedDeg,
      diffDeg: Math.abs(computedDeg - refDeg),
      criticalTheta: thStar,
      criticalZ: { re: zStar[0], im: zStar[1] }
    };
  }

  // =========================================================================
  // MODULE 2: General Vector ODE Integrators
  // =========================================================================

  /**
   * Single explicit Runge-Kutta step.
   * Supports: 'fe', 'rk2', 'midpoint', 'rk3', 'ssprk3', 'rk4'.
   */
  function stepExplicitRK(methodId, f, t, y, dt) {
    var id = String(methodId).toLowerCase();
    var isScalar = typeof y === 'number';
    var yv = toVec(y);
    var n = yv.length;
    var fVec = wrapRHS(f, isScalar);
    var yNext = new Array(n);
    var tmp = new Array(n);
    var k1, k2, k3, k4, i, stages, evals;

    if (id === 'fe' || id === 'euler') {
      k1 = fVec(t, yv);
      for (i = 0; i < n; i++) yNext[i] = yv[i] + dt * k1[i];
      stages = [k1];
      evals = 1;
    } else if (id === 'rk2' || id === 'heun') {
      k1 = fVec(t, yv);
      for (i = 0; i < n; i++) tmp[i] = yv[i] + dt * k1[i];
      k2 = fVec(t + dt, tmp);
      for (i = 0; i < n; i++) yNext[i] = yv[i] + 0.5 * dt * (k1[i] + k2[i]);
      stages = [k1, k2];
      evals = 2;
    } else if (id === 'midpoint') {
      k1 = fVec(t, yv);
      for (i = 0; i < n; i++) tmp[i] = yv[i] + 0.5 * dt * k1[i];
      k2 = fVec(t + 0.5 * dt, tmp);
      for (i = 0; i < n; i++) yNext[i] = yv[i] + dt * k2[i];
      stages = [k1, k2];
      evals = 2;
    } else if (id === 'rk3') {
      k1 = fVec(t, yv);
      for (i = 0; i < n; i++) tmp[i] = yv[i] + 0.5 * dt * k1[i];
      k2 = fVec(t + 0.5 * dt, tmp);
      for (i = 0; i < n; i++) tmp[i] = yv[i] + dt * (-k1[i] + 2.0 * k2[i]);
      k3 = fVec(t + dt, tmp);
      for (i = 0; i < n; i++) yNext[i] = yv[i] + (dt / 6.0) * (k1[i] + 4.0 * k2[i] + k3[i]);
      stages = [k1, k2, k3];
      evals = 3;
    } else if (id === 'ssprk3') {
      k1 = fVec(t, yv);
      for (i = 0; i < n; i++) tmp[i] = yv[i] + dt * k1[i];
      k2 = fVec(t + dt, tmp);
      for (i = 0; i < n; i++) tmp[i] = yv[i] + 0.25 * dt * (k1[i] + k2[i]);
      k3 = fVec(t + 0.5 * dt, tmp);
      for (i = 0; i < n; i++) yNext[i] = yv[i] + (dt / 6.0) * (k1[i] + k2[i] + 4.0 * k3[i]);
      stages = [k1, k2, k3];
      evals = 3;
    } else if (id === 'rk4') {
      k1 = fVec(t, yv);
      for (i = 0; i < n; i++) tmp[i] = yv[i] + 0.5 * dt * k1[i];
      k2 = fVec(t + 0.5 * dt, tmp);
      for (i = 0; i < n; i++) tmp[i] = yv[i] + 0.5 * dt * k2[i];
      k3 = fVec(t + 0.5 * dt, tmp);
      for (i = 0; i < n; i++) tmp[i] = yv[i] + dt * k3[i];
      k4 = fVec(t + dt, tmp);
      for (i = 0; i < n; i++) {
        yNext[i] = yv[i] + (dt / 6.0) * (k1[i] + 2.0 * k2[i] + 2.0 * k3[i] + k4[i]);
      }
      stages = [k1, k2, k3, k4];
      evals = 4;
    } else {
      throw new Error('Unknown explicit RK methodId: ' + methodId);
    }

    return {
      yNext: isScalar ? yNext[0] : yNext,
      stages: isScalar ? stages.map(function (s) { return s[0]; }) : stages,
      evals: evals
    };
  }

  function finiteDiffJacobian(fVec, t, y, fBase, evalCounter) {
    var n = y.length;
    var J = new Array(n);
    for (var i = 0; i < n; i++) J[i] = new Array(n);
    var yp = vecCopy(y);
    for (var j = 0; j < n; j++) {
      var eps = 1e-7 * Math.max(1.0, Math.abs(y[j]));
      yp[j] = y[j] + eps;
      var fp = fVec(t, yp);
      evalCounter.evals += 1;
      yp[j] = y[j];
      for (var r = 0; r < n; r++) {
        J[r][j] = (fp[r] - fBase[r]) / eps;
      }
    }
    return J;
  }

  /**
   * Solve scalar-implicit stage equation:
   *   Y - rhs - coef * f(tEval, Y) = 0
   * via damped Newton-Raphson.
   */
  function solveImplicitStage(fVec, jacVec, tEval, rhs, coef, yGuess, tol, maxIter, counter) {
    var n = rhs.length;
    var Y = vecCopy(yGuess);
    var fY = fVec(tEval, Y);
    counter.evals += 1;
    var G = new Array(n);
    var i, j;

    for (var iter = 0; iter < maxIter; iter++) {
      for (i = 0; i < n; i++) G[i] = Y[i] - rhs[i] - coef * fY[i];
      var resNorm = vecNormInf(G);
      var scale = 1.0 + vecNormInf(Y);
      if (!Number.isFinite(resNorm)) {
        return { y: Y, f: fY, converged: false, iters: iter };
      }
      if (resNorm <= tol * scale) {
        return { y: Y, f: fY, converged: true, iters: iter };
      }

      var Jf = jacVec ? jacVec(tEval, Y) : finiteDiffJacobian(fVec, tEval, Y, fY, counter);
      var JG = new Array(n);
      var negG = new Array(n);
      for (i = 0; i < n; i++) {
        JG[i] = new Array(n);
        negG[i] = -G[i];
        for (j = 0; j < n; j++) {
          JG[i][j] = (i === j ? 1.0 : 0.0) - coef * Jf[i][j];
        }
      }

      var lin = solveLinearSystem(JG, negG);
      counter.newtonIters += 1;
      if (lin.singular) {
        return { y: Y, f: fY, converged: false, iters: iter + 1 };
      }

      var delta = lin.x;
      var alpha = 1.0;
      var Ycand = new Array(n);
      var fCand = null;
      var candNorm = Infinity;
      for (var ls = 0; ls < 5; ls++) {
        for (i = 0; i < n; i++) Ycand[i] = Y[i] + alpha * delta[i];
        fCand = fVec(tEval, Ycand);
        counter.evals += 1;
        candNorm = 0;
        for (i = 0; i < n; i++) {
          var gi = Math.abs(Ycand[i] - rhs[i] - coef * fCand[i]);
          if (!Number.isFinite(gi)) { candNorm = Infinity; break; }
          if (gi > candNorm) candNorm = gi;
        }
        if (candNorm <= resNorm * 10.0 || candNorm <= tol * (1.0 + vecNormInf(Ycand))) break;
        alpha *= 0.5;
      }

      Y = Ycand;
      fY = fCand;
      if (vecNormInf(delta) * alpha <= tol * (1.0 + vecNormInf(Y)) && candNorm <= 10.0 * tol * (1.0 + vecNormInf(Y))) {
        return { y: Y, f: fY, converged: true, iters: iter + 1 };
      }
    }
    return { y: Y, f: fY, converged: false, iters: maxIter };
  }

  /**
   * Coupled 2-stage fully implicit Runge-Kutta step (Gauss-Legendre 2 or Radau IIA 2)
   * solving the 2n x 2n Newton system for [Y1, Y2].
   */
  function stepImplicitRK2Stage(tableau, fVec, jacVec, t, y, h, tol, maxIter, counter) {
    var n = y.length;
    var A = tableau.A;
    var c = tableau.c;
    var t1 = t + c[0] * h;
    var t2 = t + c[1] * h;
    var Y1 = vecCopy(y);
    var Y2 = vecCopy(y);
    var f1 = fVec(t1, Y1);
    var f2 = fVec(t2, Y2);
    counter.evals += 2;
    var N2 = 2 * n;
    var conv = false;
    var i, j;

    for (var iter = 0; iter < maxIter; iter++) {
      var G = new Array(N2);
      for (i = 0; i < n; i++) {
        G[i] = Y1[i] - y[i] - h * (A[0][0] * f1[i] + A[0][1] * f2[i]);
        G[n + i] = Y2[i] - y[i] - h * (A[1][0] * f1[i] + A[1][1] * f2[i]);
      }
      var resNorm = vecNormInf(G);
      var scale = 1.0 + Math.max(vecNormInf(Y1), vecNormInf(Y2));
      if (!Number.isFinite(resNorm)) {
        return { yNext: y, converged: false };
      }
      if (resNorm <= tol * scale) {
        conv = true;
        break;
      }

      var J1 = jacVec ? jacVec(t1, Y1) : finiteDiffJacobian(fVec, t1, Y1, f1, counter);
      var J2 = jacVec ? jacVec(t2, Y2) : finiteDiffJacobian(fVec, t2, Y2, f2, counter);

      var JG = new Array(N2);
      var negG = new Array(N2);
      for (i = 0; i < N2; i++) {
        JG[i] = new Array(N2);
        negG[i] = -G[i];
      }
      for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
          var eye = i === j ? 1.0 : 0.0;
          JG[i][j] = eye - h * A[0][0] * J1[i][j];
          JG[i][n + j] = -h * A[0][1] * J2[i][j];
          JG[n + i][j] = -h * A[1][0] * J1[i][j];
          JG[n + i][n + j] = eye - h * A[1][1] * J2[i][j];
        }
      }

      var lin = solveLinearSystem(JG, negG);
      counter.newtonIters += 1;
      if (lin.singular) {
        return { yNext: y, converged: false };
      }
      var d = lin.x;
      var alpha = 1.0;
      var Y1c = new Array(n);
      var Y2c = new Array(n);
      var f1c = null;
      var f2c = null;
      var candNorm = Infinity;
      for (var ls = 0; ls < 5; ls++) {
        for (i = 0; i < n; i++) {
          Y1c[i] = Y1[i] + alpha * d[i];
          Y2c[i] = Y2[i] + alpha * d[n + i];
        }
        f1c = fVec(t1, Y1c);
        f2c = fVec(t2, Y2c);
        counter.evals += 2;
        candNorm = 0;
        for (i = 0; i < n; i++) {
          var g1 = Math.abs(Y1c[i] - y[i] - h * (A[0][0] * f1c[i] + A[0][1] * f2c[i]));
          var g2 = Math.abs(Y2c[i] - y[i] - h * (A[1][0] * f1c[i] + A[1][1] * f2c[i]));
          if (!Number.isFinite(g1) || !Number.isFinite(g2)) { candNorm = Infinity; break; }
          if (g1 > candNorm) candNorm = g1;
          if (g2 > candNorm) candNorm = g2;
        }
        if (candNorm <= resNorm * 10.0 || candNorm <= tol * scale) break;
        alpha *= 0.5;
      }
      Y1 = Y1c; Y2 = Y2c; f1 = f1c; f2 = f2c;
      scale = 1.0 + Math.max(vecNormInf(Y1), vecNormInf(Y2));
      if (vecNormInf(d) * alpha <= tol * scale && candNorm <= 10.0 * tol * scale) {
        conv = true;
        break;
      }
    }

    var yNext = new Array(n);
    if (tableau.stifflyAccurate) {
      for (i = 0; i < n; i++) yNext[i] = Y2[i];
    } else if (tableau.isGauss2) {
      // Exact identity y_{n+1} = y_n + sqrt(3)*(Y2 - Y1) avoids cancellation at extreme stiffness
      var sq3 = Math.sqrt(3);
      for (i = 0; i < n; i++) yNext[i] = y[i] + sq3 * (Y2[i] - Y1[i]);
    } else {
      for (i = 0; i < n; i++) yNext[i] = y[i] + h * (tableau.b[0] * f1[i] + tableau.b[1] * f2[i]);
    }
    return { yNext: yNext, converged: conv };
  }

  var GAUSS2_TABLEAU = (function () {
    var s = Math.sqrt(3) / 6.0;
    return {
      A: [[0.25, 0.25 - s], [0.25 + s, 0.25]],
      b: [0.5, 0.5],
      c: [0.5 - s, 0.5 + s],
      stifflyAccurate: false,
      isGauss2: true
    };
  })();

  var RADAU2_TABLEAU = {
    A: [[5 / 12, -1 / 12], [3 / 4, 1 / 4]],
    b: [3 / 4, 1 / 4],
    c: [1 / 3, 1.0],
    stifflyAccurate: true,
    isGauss2: false
  };

  var SDIRK2_TABLEAU = {
    A: [[SDIRK2_GAMMA, 0], [1 - SDIRK2_GAMMA, SDIRK2_GAMMA]],
    b: [1 - SDIRK2_GAMMA, SDIRK2_GAMMA],
    c: [SDIRK2_GAMMA, 1.0],
    stifflyAccurate: true
  };

  function stepSDIRK(tableau, fVec, jacVec, t, y, h, tol, maxIter, counter) {
    var n = y.length;
    var s = tableau.b.length;
    var ks = new Array(s);
    var Ys = y;
    var allConv = true;
    for (var stage = 0; stage < s; stage++) {
      var rhs = vecCopy(y);
      for (var prev = 0; prev < stage; prev++) {
        var aij = tableau.A[stage][prev];
        if (aij !== 0) {
          for (var i = 0; i < n; i++) rhs[i] += h * aij * ks[prev][i];
        }
      }
      var res = solveImplicitStage(
        fVec, jacVec, t + tableau.c[stage] * h, rhs, h * tableau.A[stage][stage],
        Ys, tol, maxIter, counter
      );
      if (!res.converged) allConv = false;
      Ys = res.y;
      ks[stage] = res.f;
    }
    if (tableau.stifflyAccurate) {
      return { yNext: vecCopy(Ys), converged: allConv };
    }
    var yNext = vecCopy(y);
    for (var st = 0; st < s; st++) {
      for (var k = 0; k < n; k++) yNext[k] += h * tableau.b[st] * ks[st][k];
    }
    return { yNext: yNext, converged: allConv };
  }

  /**
   * General vector ODE integrator.
   * Supports: 'fe', 'rk2', 'midpoint', 'rk3', 'ssprk3', 'rk4',
   *           'be', 'cn', 'theta', 'gauss2', 'radau2', 'sdirk2', 'sdirk3',
   *           'ab2', 'ab3', 'ab4', 'am2', 'am3', 'am4',
   *           'bdf1', 'bdf2', 'bdf3', 'bdf4', 'leapfrog'.
   */
  function integrateODE(methodId, f, y0, t0, tEnd, dt, opts) {
    var id = String(methodId).toLowerCase();
    var o = opts || {};
    var isScalar = typeof y0 === 'number';
    var yInit = toVec(y0);
    var n = yInit.length;
    var fVec = wrapRHS(f, isScalar);
    var jacVec = wrapJac(o.jac, isScalar, n);
    var newtonTol = typeof o.newtonTol === 'number' ? o.newtonTol : 1e-11;
    var newtonMaxIter = typeof o.newtonMaxIter === 'number' ? o.newtonMaxIter : 25;
    var maxAbsLimit = typeof o.maxAbsLimit === 'number' ? o.maxAbsLimit : 1e8;
    var thetaVal = typeof o.theta === 'number' ? o.theta : 0.5;

    var ts = [t0];
    var ys = [isScalar ? yInit[0] : vecCopy(yInit)];
    var counter = { evals: 0, newtonIters: 0 };
    var maxAbs = vecNormInf(yInit);
    var diverged = !Number.isFinite(maxAbs) || maxAbs > maxAbsLimit;
    var newtonConverged = true;

    if (diverged || !(dt > 0) || tEnd <= t0) {
      return {
        t: ts,
        y: ys,
        evals: 0,
        steps: 0,
        newtonIters: 0,
        rejected: 0,
        diverged: diverged,
        converged: !diverged,
        maxAbs: maxAbs
      };
    }

    var rawSteps = (tEnd - t0) / dt;
    var nearInt = Math.round(rawSteps);
    var exactSteps = Math.abs(rawSteps - nearInt) < 1e-9;
    var nFull = exactSteps ? Math.max(1, nearInt) : Math.floor(rawSteps);
    var hRem = exactSteps ? 0 : (tEnd - (t0 + nFull * dt));
    if (hRem < 1e-12 * dt) hRem = 0;

    var explicitRKs = { fe: 1, euler: 1, rk2: 1, heun: 1, midpoint: 1, rk3: 1, ssprk3: 1, rk4: 1 };
    var isLmm = /^(ab[1-4]|am[1-4]|bdf[1-6]|leapfrog|lf)$/.test(id);
    var lmm = isLmm ? lmmCoefficients(id) : null;
    var lmmExplicit = isLmm && Math.abs(lmm.beta[lmm.k]) < 1e-15;

    var yCurr = vecCopy(yInit);
    var tCurr = t0;
    var stepsDone = 0;

    // Buffers for LMM history
    var yHist = isLmm ? [vecCopy(yInit)] : null;
    var fHist = isLmm ? [fVec(t0, yInit)] : null;
    if (isLmm) counter.evals += 1;

    function oneStepSingle(stepMethod, tIn, yIn, h) {
      var i;
      if (explicitRKs[stepMethod]) {
        var r = stepExplicitRK(stepMethod, fVec, tIn, yIn, h);
        counter.evals += r.evals;
        return { yNext: r.yNext, converged: true };
      }
      if (stepMethod === 'be' || stepMethod === 'bdf1') {
        var beRes = solveImplicitStage(fVec, jacVec, tIn + h, yIn, h, yIn, newtonTol, newtonMaxIter, counter);
        return { yNext: beRes.y, converged: beRes.converged };
      }
      if (stepMethod === 'cn' || stepMethod === 'theta' || stepMethod === 'am2') {
        var th = stepMethod === 'theta' ? thetaVal : 0.5;
        var f0 = fVec(tIn, yIn);
        counter.evals += 1;
        if (th === 0) {
          var yFE = new Array(n);
          for (i = 0; i < n; i++) yFE[i] = yIn[i] + h * f0[i];
          return { yNext: yFE, converged: true };
        }
        var rhs = new Array(n);
        for (i = 0; i < n; i++) rhs[i] = yIn[i] + (1 - th) * h * f0[i];
        var cnRes = solveImplicitStage(fVec, jacVec, tIn + h, rhs, th * h, yIn, newtonTol, newtonMaxIter, counter);
        return { yNext: cnRes.y, converged: cnRes.converged };
      }
      if (stepMethod === 'gauss2') {
        return stepImplicitRK2Stage(GAUSS2_TABLEAU, fVec, jacVec, tIn, yIn, h, newtonTol, newtonMaxIter, counter);
      }
      if (stepMethod === 'radau2') {
        return stepImplicitRK2Stage(RADAU2_TABLEAU, fVec, jacVec, tIn, yIn, h, newtonTol, newtonMaxIter, counter);
      }
      if (stepMethod === 'sdirk2') {
        return stepSDIRK(SDIRK2_TABLEAU, fVec, jacVec, tIn, yIn, h, newtonTol, newtonMaxIter, counter);
      }
      if (stepMethod === 'sdirk3') {
        return stepSDIRK({ A: SDIRK3_TABLEAU.A, b: SDIRK3_TABLEAU.b, c: SDIRK3_TABLEAU.c, stifflyAccurate: true }, fVec, jacVec, tIn, yIn, h, newtonTol, newtonMaxIter, counter);
      }
      throw new Error('Unknown integrateODE methodId: ' + stepMethod);
    }

    var totalSteps = nFull + (hRem > 0 ? 1 : 0);

    for (var s = 0; s < totalSteps; s++) {
      var isLastExact = exactSteps && s === totalSteps - 1;
      var h = (s < nFull) ? (isLastExact ? (tEnd - tCurr) : dt) : hRem;
      var tNext = (s === totalSteps - 1) ? tEnd : (tCurr + h);
      var stepRes;

      if (!isLmm || (s === nFull && hRem > 0)) {
        var effMethod = !isLmm ? id : (lmmExplicit ? 'rk4' : 'radau2');
        stepRes = oneStepSingle(effMethod, tCurr, yCurr, h);
      } else if (yHist.length < lmm.k) {
        // Multistep startup: RK4 for explicit LMMs; A/L-stable implicit RK for implicit LMMs
        if (lmmExplicit) {
          stepRes = oneStepSingle('rk4', tCurr, yCurr, h);
        } else {
          // 3rd-order L-stable Radau2 (or 2 substeps for order 4) avoids blow-up on stiff problems
          if (lmm.order >= 4) {
            var half1 = oneStepSingle('gauss2', tCurr, yCurr, 0.5 * h);
            var half2 = oneStepSingle('gauss2', tCurr + 0.5 * h, half1.yNext, 0.5 * h);
            stepRes = { yNext: half2.yNext, converged: half1.converged && half2.converged };
          } else {
            stepRes = oneStepSingle('radau2', tCurr, yCurr, h);
          }
        }
      } else {
        // Full LMM step: y_{n+k} + sum_{j=0}^{k-1} alpha_j y_{n+j} = h * sum_{j=0}^k beta_j f_{n+j}
        var k = lmm.k;
        var base = yHist.length - k;
        var rhsLmm = new Array(n);
        var j, i;
        for (i = 0; i < n; i++) rhsLmm[i] = 0;
        for (j = 0; j < k; j++) {
          var aj = lmm.alpha[j];
          var bj = lmm.beta[j];
          if (aj !== 0) {
            for (i = 0; i < n; i++) rhsLmm[i] -= aj * yHist[base + j][i];
          }
          if (bj !== 0) {
            for (i = 0; i < n; i++) rhsLmm[i] += h * bj * fHist[base + j][i];
          }
        }
        if (lmmExplicit) {
          stepRes = { yNext: rhsLmm, converged: true };
        } else {
          var bk = lmm.beta[k];
          var impRes = solveImplicitStage(fVec, jacVec, tNext, rhsLmm, h * bk, yCurr, newtonTol, newtonMaxIter, counter);
          stepRes = { yNext: impRes.y, fNext: impRes.f, converged: impRes.converged };
        }
      }

      if (!stepRes.converged) newtonConverged = false;
      var yNext = stepRes.yNext;
      var stepMax = vecNormInf(yNext);
      if (stepMax > maxAbs) maxAbs = stepMax;

      if (!Number.isFinite(stepMax)) {
        diverged = true;
        maxAbs = Infinity;
        break;
      }

      tCurr = tNext;
      yCurr = yNext;
      stepsDone += 1;
      ts.push(tCurr);
      ys.push(isScalar ? yCurr[0] : vecCopy(yCurr));

      if (stepMax > maxAbsLimit) {
        diverged = true;
        break;
      }

      if (isLmm && s < totalSteps - 1) {
        yHist.push(vecCopy(yCurr));
        if (stepRes.fNext) {
          fHist.push(stepRes.fNext);
        } else {
          fHist.push(fVec(tCurr, yCurr));
          counter.evals += 1;
        }
        if (yHist.length > lmm.k) {
          yHist.shift();
          fHist.shift();
        }
      }
    }

    return {
      t: ts,
      y: ys,
      evals: counter.evals,
      steps: stepsDone,
      newtonIters: counter.newtonIters,
      rejected: 0,
      diverged: diverged,
      converged: !diverged && newtonConverged,
      maxAbs: maxAbs
    };
  }

  /**
   * Authentic Dormand-Prince 5(4) (DOPRI5) adaptive embedded Runge-Kutta solver with FSAL.
   * Records EVERY accepted and rejected step in `history`.
   */
  function integrateAdaptiveRK45(f, y0, t0, tEnd, opts) {
    var o = opts || {};
    var isScalar = typeof y0 === 'number';
    var yCurr = toVec(y0);
    var n = yCurr.length;
    var fVec = wrapRHS(f, isScalar);

    var rtol = typeof o.rtol === 'number' ? o.rtol : 1e-6;
    var atol = typeof o.atol === 'number' ? o.atol : 1e-9;
    var safety = typeof o.safety === 'number' ? o.safety : 0.9;
    var facMin = typeof o.facMin === 'number' ? o.facMin : 0.2;
    var facMax = typeof o.facMax === 'number' ? o.facMax : 5.0;
    var dtMin = typeof o.dtMin === 'number' ? o.dtMin : 1e-12;
    var dtMax = typeof o.dtMax === 'number' ? o.dtMax : Math.max(tEnd - t0, 1e-6);
    var maxSteps = typeof o.maxSteps === 'number' ? o.maxSteps : 20000;
    var maxAbsLimit = typeof o.maxAbsLimit === 'number' ? o.maxAbsLimit : 1e8;
    var usePI = o.controller === 'pi';

    // Exact Dormand-Prince 5(4) Butcher tableau
    var c2 = 1 / 5, c3 = 3 / 10, c4 = 4 / 5, c5 = 8 / 9;
    var a21 = 1 / 5;
    var a31 = 3 / 40, a32 = 9 / 40;
    var a41 = 44 / 45, a42 = -56 / 15, a43 = 32 / 9;
    var a51 = 19372 / 6561, a52 = -25360 / 2187, a53 = 64448 / 6561, a54 = -212 / 729;
    var a61 = 9017 / 3168, a62 = -355 / 33, a63 = 46732 / 5247, a64 = 49 / 176, a65 = -5103 / 18656;
    var b1 = 35 / 384, b3 = 500 / 1113, b4 = 125 / 192, b5 = -2187 / 6784, b6 = 11 / 84;
    // Exact error weights e_i = b_i - bHat_i
    var e1 = 71 / 57600, e3 = -71 / 16695, e4 = 71 / 1920,
        e5 = -17253 / 339200, e6 = 22 / 525, e7 = -1 / 40;

    var ts = [t0];
    var ys = [isScalar ? yCurr[0] : vecCopy(yCurr)];
    var dts = [];
    var errs = [];
    var history = [];

    var t = t0;
    var k1 = fVec(t, yCurr);
    var evals = 1;
    var maxAbs = vecNormInf(yCurr);
    var diverged = !Number.isFinite(maxAbs) || maxAbs > maxAbsLimit;

    if (diverged || tEnd <= t0) {
      return {
        t: ts, y: ys, dts: dts, errs: errs, history: history,
        steps: 0, accepted: 0, rejected: 0, evals: evals,
        diverged: diverged, maxAbs: maxAbs
      };
    }

    var h = typeof o.dt0 === 'number' && o.dt0 > 0
      ? Math.min(o.dt0, tEnd - t0, dtMax)
      : Math.min(0.1, (tEnd - t0) / 10.0, dtMax);

    var acceptedCount = 0;
    var rejectedCount = 0;
    var prevErr = 1.0;
    var prevRejected = false;
    var tmp = new Array(n);
    var i;

    for (var attempt = 0; attempt < maxSteps && t < tEnd - 1e-14 * Math.max(1, Math.abs(tEnd)); attempt++) {
      var lastStep = false;
      if (t + h >= tEnd) {
        h = tEnd - t;
        lastStep = true;
      }

      for (i = 0; i < n; i++) tmp[i] = yCurr[i] + h * a21 * k1[i];
      var k2 = fVec(t + c2 * h, tmp);

      for (i = 0; i < n; i++) tmp[i] = yCurr[i] + h * (a31 * k1[i] + a32 * k2[i]);
      var k3 = fVec(t + c3 * h, tmp);

      for (i = 0; i < n; i++) tmp[i] = yCurr[i] + h * (a41 * k1[i] + a42 * k2[i] + a43 * k3[i]);
      var k4 = fVec(t + c4 * h, tmp);

      for (i = 0; i < n; i++) {
        tmp[i] = yCurr[i] + h * (a51 * k1[i] + a52 * k2[i] + a53 * k3[i] + a54 * k4[i]);
      }
      var k5 = fVec(t + c5 * h, tmp);

      for (i = 0; i < n; i++) {
        tmp[i] = yCurr[i] + h * (a61 * k1[i] + a62 * k2[i] + a63 * k3[i] + a64 * k4[i] + a65 * k5[i]);
      }
      var k6 = fVec(t + h, tmp);

      var yNext = new Array(n);
      for (i = 0; i < n; i++) {
        yNext[i] = yCurr[i] + h * (b1 * k1[i] + b3 * k3[i] + b4 * k4[i] + b5 * k5[i] + b6 * k6[i]);
      }
      var k7 = fVec(t + h, yNext);
      evals += 6;

      // Scaled RMS error norm
      var errSum = 0;
      var finiteOk = true;
      for (i = 0; i < n; i++) {
        if (!Number.isFinite(yNext[i]) || !Number.isFinite(k7[i])) {
          finiteOk = false;
          break;
        }
        var errI = h * (e1 * k1[i] + e3 * k3[i] + e4 * k4[i] + e5 * k5[i] + e6 * k6[i] + e7 * k7[i]);
        var sc = atol + rtol * Math.max(Math.abs(yCurr[i]), Math.abs(yNext[i]));
        var ratio = errI / sc;
        errSum += ratio * ratio;
      }
      var err = finiteOk ? Math.sqrt(errSum / n) : Infinity;
      var accepted = finiteOk && err <= 1.0;

      history.push({
        t: lastStep ? tEnd : t + h,
        tStart: t,
        y: isScalar ? yNext[0] : vecCopy(yNext),
        dt: h,
        err: err,
        accepted: accepted
      });

      if (accepted) {
        t = lastStep ? tEnd : t + h;
        yCurr = yNext;
        k1 = k7; // FSAL reuse
        acceptedCount += 1;

        var stepMax = vecNormInf(yCurr);
        if (stepMax > maxAbs) maxAbs = stepMax;

        ts.push(t);
        ys.push(isScalar ? yCurr[0] : vecCopy(yCurr));
        dts.push(h);
        errs.push(err);

        if (stepMax > maxAbsLimit) {
          diverged = true;
          break;
        }

        // Step size update
        var fac;
        if (err < 1e-16) {
          fac = facMax;
        } else if (usePI) {
          fac = safety * Math.pow(err, -0.14) * Math.pow(Math.max(prevErr, 1e-4), 0.08);
        } else {
          fac = safety * Math.pow(err, -0.2);
        }
        if (prevRejected && fac > 1.0) fac = 1.0;
        fac = Math.max(facMin, Math.min(facMax, fac));
        h = Math.max(dtMin, Math.min(dtMax, h * fac));
        prevErr = Math.max(err, 1e-4);
        prevRejected = false;
      } else {
        rejectedCount += 1;
        prevRejected = true;
        var shrink = Number.isFinite(err) && err > 0
          ? Math.max(facMin, Math.min(0.9, safety * Math.pow(err, -0.2)))
          : facMin;
        h = h * shrink;
        if (h < dtMin) {
          diverged = true;
          break;
        }
      }
    }

    return {
      t: ts,
      y: ys,
      dts: dts,
      errs: errs,
      history: history,
      steps: acceptedCount,
      accepted: acceptedCount,
      rejected: rejectedCount,
      evals: evals,
      diverged: diverged,
      reachedEnd: !diverged && t >= tEnd - 1e-12 * Math.max(1, Math.abs(tEnd)),
      maxAbs: maxAbs
    };
  }

  /**
   * Real empirical convergence study across methods and step sizes dts.
   * Fits log-log slope p = d(log error)/d(log dt) over non-diverged, above-floor points.
   */
  function convergenceStudy(methodIds, f, exactFn, y0, t0, tEnd, dts, opts) {
    var exactEnd = toVec(exactFn(tEnd));
    var results = [];
    var byMethod = {};

    for (var m = 0; m < methodIds.length; m++) {
      var id = methodIds[m];
      var errors = [];
      var maxErrors = [];
      var evalsArr = [];
      var divergedArr = [];
      var logX = [];
      var logY = [];

      for (var d = 0; d < dts.length; d++) {
        var dt = dts[d];
        var res = integrateODE(id, f, y0, t0, tEnd, dt, opts);
        evalsArr.push(res.evals);
        divergedArr.push(res.diverged);
        if (res.diverged || res.y.length === 0) {
          errors.push(NaN);
          maxErrors.push(NaN);
        } else {
          var yEnd = toVec(res.y[res.y.length - 1]);
          var e2 = vecDiffNorm2(yEnd, exactEnd);
          var einf = vecDiffNormInf(yEnd, exactEnd);
          errors.push(e2);
          maxErrors.push(einf);
          if (Number.isFinite(e2) && e2 > 1e-13 && e2 < 1e3) {
            logX.push(Math.log(dt));
            logY.push(Math.log(e2));
          }
        }
      }

      var slope = NaN;
      var intercept = NaN;
      var r2 = NaN;
      if (logX.length >= 2) {
        var k, mx = 0, my = 0;
        for (k = 0; k < logX.length; k++) { mx += logX[k]; my += logY[k]; }
        mx /= logX.length;
        my /= logX.length;
        var sxx = 0, sxy = 0, syy = 0;
        for (k = 0; k < logX.length; k++) {
          var dx = logX[k] - mx;
          var dy = logY[k] - my;
          sxx += dx * dx;
          sxy += dx * dy;
          syy += dy * dy;
        }
        if (sxx > 0) {
          slope = sxy / sxx;
          intercept = my - slope * mx;
          r2 = syy > 0 ? (sxy * sxy) / (sxx * syy) : 1.0;
        }
      }

      var entry = {
        methodId: id,
        dts: vecCopy(dts),
        errors: errors,
        maxErrors: maxErrors,
        evals: evalsArr,
        diverged: divergedArr,
        order: slope,
        slope: slope,
        intercept: intercept,
        r2: r2
      };
      results.push(entry);
      byMethod[id] = entry;
    }

    return {
      dts: vecCopy(dts),
      results: results,
      byMethod: byMethod
    };
  }

  // =========================================================================
  // MODULE 3: Canonical Test Systems & Geometric / Hamiltonian Integrators
  // =========================================================================

  var problems = {
    dahlquist: function (lambdaRe, lambdaIm) {
      var lr = typeof lambdaRe === 'number' ? lambdaRe : -1.0;
      var li = typeof lambdaIm === 'number' ? lambdaIm : 0.0;
      return {
        name: 'Dahlquist Test Equation',
        lambdaRe: lr,
        lambdaIm: li,
        y0: [1.0, 0.0],
        t0: 0.0,
        f: function (t, y) {
          return [lr * y[0] - li * y[1], li * y[0] + lr * y[1]];
        },
        jac: function () {
          return [[lr, -li], [li, lr]];
        },
        exact: function (t, y0Opt) {
          var u0 = y0Opt ? y0Opt[0] : 1.0;
          var v0 = y0Opt ? y0Opt[1] : 0.0;
          var er = Math.exp(lr * t);
          var c = Math.cos(li * t);
          var s = Math.sin(li * t);
          return [er * (c * u0 - s * v0), er * (s * u0 + c * v0)];
        }
      };
    },

    curtissHirschfelder: function (lambda) {
      var lam = typeof lambda === 'number' ? lambda : 50.0;
      var defaultY0 = 2.0;
      return {
        name: 'Curtiss-Hirschfelder Stiff Equation',
        lambda: lam,
        y0: defaultY0,
        t0: 0.0,
        f: function (t, y) {
          var isArr = Array.isArray(y);
          var v = isArr ? y[0] : y;
          var dv = -lam * (v - Math.cos(t)) - Math.sin(t);
          return isArr ? [dv] : dv;
        },
        jac: function (t, y) {
          return Array.isArray(y) ? [[-lam]] : -lam;
        },
        exact: function (t, y0Val) {
          var yStart = typeof y0Val === 'number' ? y0Val : (Array.isArray(y0Val) ? y0Val[0] : defaultY0);
          return Math.cos(t) + (yStart - 1.0) * Math.exp(-lam * t);
        }
      };
    },

    stiffDecay2D: function (lambdaFast) {
      var lf = typeof lambdaFast === 'number' ? Math.abs(lambdaFast) : 1000.0;
      var aDiag = -0.5 * (1.0 + lf);
      var aOff = -0.5 * (lf - 1.0);
      var defaultY0 = [2.0, 0.0]; // Equal excitation of slow (-1) and fast (-lf) modes
      return {
        name: '2D Stiff Decay System',
        lambdaSlow: -1.0,
        lambdaFast: -lf,
        stiffnessRatio: lf,
        eigenvalues: [-1.0, -lf],
        y0: vecCopy(defaultY0),
        t0: 0.0,
        f: function (t, y) {
          return [
            aDiag * y[0] + aOff * y[1],
            aOff * y[0] + aDiag * y[1]
          ];
        },
        jac: function () {
          return [[aDiag, aOff], [aOff, aDiag]];
        },
        exact: function (t, y0Opt) {
          var u0 = y0Opt ? y0Opt[0] : defaultY0[0];
          var v0 = y0Opt ? y0Opt[1] : defaultY0[1];
          var cSlow = 0.5 * (u0 - v0);
          var cFast = 0.5 * (u0 + v0);
          var eSlow = Math.exp(-t);
          var eFast = Math.exp(-lf * t);
          return [
            cSlow * eSlow + cFast * eFast,
            -cSlow * eSlow + cFast * eFast
          ];
        }
      };
    },

    vanDerPol: function (mu) {
      var m = typeof mu === 'number' ? mu : 10.0;
      return {
        name: 'Van der Pol Oscillator',
        mu: m,
        y0: [2.0, 0.0],
        t0: 0.0,
        f: function (t, y) {
          return [y[1], m * (1.0 - y[0] * y[0]) * y[1] - y[0]];
        },
        jac: function (t, y) {
          return [
            [0.0, 1.0],
            [-2.0 * m * y[0] * y[1] - 1.0, m * (1.0 - y[0] * y[0])]
          ];
        }
      };
    },

    kepler: function (ecc) {
      var e = typeof ecc === 'number' ? ecc : 0.6;
      var q0 = [1.0 - e, 0.0];
      var p0 = [0.0, Math.sqrt((1.0 + e) / (1.0 - e))];
      return {
        name: '2D Kepler Problem',
        ecc: e,
        dim: 2,
        q0: vecCopy(q0),
        p0: vecCopy(p0),
        y0: [q0[0], q0[1], p0[0], p0[1]],
        t0: 0.0,
        period: 2.0 * Math.PI,
        exactEnergy: -0.5,
        exactAngularMomentum: Math.sqrt(Math.max(0, 1.0 - e * e)),
        gradQ: function (q) {
          var r2 = q[0] * q[0] + q[1] * q[1];
          var r3 = r2 * Math.sqrt(r2);
          return [q[0] / r3, q[1] / r3];
        },
        gradP: function (p) {
          return [p[0], p[1]];
        },
        hessQ: function (q) {
          var r2 = q[0] * q[0] + q[1] * q[1];
          var r = Math.sqrt(r2);
          var r3 = r2 * r;
          var r5 = r3 * r2;
          return [
            [1.0 / r3 - (3.0 * q[0] * q[0]) / r5, -(3.0 * q[0] * q[1]) / r5],
            [-(3.0 * q[0] * q[1]) / r5, 1.0 / r3 - (3.0 * q[1] * q[1]) / r5]
          ];
        },
        hessP: function () {
          return [[1, 0], [0, 1]];
        },
        H: function (q, p) {
          var r = Math.hypot(q[0], q[1]);
          return 0.5 * (p[0] * p[0] + p[1] * p[1]) - 1.0 / r;
        },
        angularMomentum: function (q, p) {
          return q[0] * p[1] - q[1] * p[0];
        },
        f: function (t, y) {
          var r2 = y[0] * y[0] + y[1] * y[1];
          var r3 = r2 * Math.sqrt(r2);
          return [y[2], y[3], -y[0] / r3, -y[1] / r3];
        },
        jac: function (t, y) {
          var q0v = y[0], q1v = y[1];
          var r2 = q0v * q0v + q1v * q1v;
          var r3 = r2 * Math.sqrt(r2);
          var r5 = r3 * r2;
          return [
            [0, 0, 1, 0],
            [0, 0, 0, 1],
            [-1 / r3 + (3 * q0v * q0v) / r5, (3 * q0v * q1v) / r5, 0, 0],
            [(3 * q0v * q1v) / r5, -1 / r3 + (3 * q1v * q1v) / r5, 0, 0]
          ];
        }
      };
    },

    pendulum: function () {
      return {
        name: 'Nonlinear Pendulum',
        dim: 1,
        q0: [2.0],
        p0: [0.0],
        y0: [2.0, 0.0],
        t0: 0.0,
        gradQ: function (q) {
          var v = Array.isArray(q) ? q[0] : q;
          return [Math.sin(v)];
        },
        gradP: function (p) {
          var v = Array.isArray(p) ? p[0] : p;
          return [v];
        },
        hessQ: function (q) {
          var v = Array.isArray(q) ? q[0] : q;
          return [[Math.cos(v)]];
        },
        hessP: function () {
          return [[1.0]];
        },
        H: function (q, p) {
          var qv = Array.isArray(q) ? q[0] : q;
          var pv = Array.isArray(p) ? p[0] : p;
          return 0.5 * pv * pv - Math.cos(qv);
        },
        f: function (t, y) {
          return [y[1], -Math.sin(y[0])];
        },
        jac: function (t, y) {
          return [[0, 1], [-Math.cos(y[0]), 0]];
        }
      };
    }
  };

  function getHamHessQ(sys, q) {
    if (sys.hessQ) return sys.hessQ(q);
    var d = q.length;
    var g0 = toVec(sys.gradQ(q));
    var Hq = new Array(d);
    for (var i = 0; i < d; i++) Hq[i] = new Array(d);
    var qp = vecCopy(q);
    for (var j = 0; j < d; j++) {
      var eps = 1e-7 * Math.max(1.0, Math.abs(q[j]));
      qp[j] = q[j] + eps;
      var gp = toVec(sys.gradQ(qp));
      qp[j] = q[j];
      for (var r = 0; r < d; r++) Hq[r][j] = (gp[r] - g0[r]) / eps;
    }
    return Hq;
  }

  function getHamHessP(sys, p) {
    if (sys.hessP) return sys.hessP(p);
    var d = p.length;
    var g0 = toVec(sys.gradP(p));
    var Hp = new Array(d);
    for (var i = 0; i < d; i++) Hp[i] = new Array(d);
    var pp = vecCopy(p);
    for (var j = 0; j < d; j++) {
      var eps = 1e-7 * Math.max(1.0, Math.abs(p[j]));
      pp[j] = p[j] + eps;
      var gp = toVec(sys.gradP(pp));
      pp[j] = p[j];
      for (var r = 0; r < d; r++) Hp[r][j] = (gp[r] - g0[r]) / eps;
    }
    return Hp;
  }

  function buildFullHamJac(sys, z, d) {
    var q = z.slice(0, d);
    var p = z.slice(d, 2 * d);
    var Hq = getHamHessQ(sys, q);
    var Hp = getHamHessP(sys, p);
    var n = 2 * d;
    var J = new Array(n);
    for (var i = 0; i < n; i++) {
      J[i] = new Array(n);
      for (var j = 0; j < n; j++) J[i][j] = 0;
    }
    for (var r = 0; r < d; r++) {
      for (var c = 0; c < d; c++) {
        J[r][d + c] = Hp[r][c];
        J[d + r][c] = -Hq[r][c];
      }
    }
    return J;
  }

  function blockMatrix2x2(A, B, C, D) {
    var d = A.length;
    var n = 2 * d;
    var M = new Array(n);
    for (var i = 0; i < d; i++) {
      M[i] = new Array(n);
      M[d + i] = new Array(n);
      for (var j = 0; j < d; j++) {
        M[i][j] = A[i][j];
        M[i][d + j] = B[i][j];
        M[d + i][j] = C[i][j];
        M[d + i][d + j] = D[i][j];
      }
    }
    return M;
  }

  function eyeMat(d) {
    var I = new Array(d);
    for (var i = 0; i < d; i++) {
      I[i] = new Array(d);
      for (var j = 0; j < d; j++) I[i][j] = i === j ? 1.0 : 0.0;
    }
    return I;
  }

  function zeroMat(d) {
    var Z = new Array(d);
    for (var i = 0; i < d; i++) {
      Z[i] = new Array(d);
      for (var j = 0; j < d; j++) Z[i][j] = 0.0;
    }
    return Z;
  }

  function scaleMat(A, s) {
    var m = A.length, n = A[0].length;
    var B = new Array(m);
    for (var i = 0; i < m; i++) {
      B[i] = new Array(n);
      for (var j = 0; j < n; j++) B[i][j] = A[i][j] * s;
    }
    return B;
  }

  function addMat(A, B) {
    var m = A.length, n = A[0].length;
    var C = new Array(m);
    for (var i = 0; i < m; i++) {
      C[i] = new Array(n);
      for (var j = 0; j < n; j++) C[i][j] = A[i][j] + B[i][j];
    }
    return C;
  }

  /**
   * Geometric / Hamiltonian ODE integrator for separable (or general) Hamiltonian systems.
   * Supports: 'fe', 'be', 'rk4', 'symplectic-euler', 'stormer-verlet', 'implicit-midpoint'.
   * Computes exact variational phase-space volume ratio det(D Phi_h^n) at every step.
   */
  function integrateHamiltonian(methodId, sys, q0, p0, tEnd, dt) {
    var id = String(methodId).toLowerCase();
    var isScalar = typeof q0 === 'number';
    var q = toVec(q0);
    var p = toVec(p0);
    var d = q.length;
    var n = 2 * d;
    var maxAbsLimit = 1e8;

    function gradQ(qv) { return toVec(sys.gradQ(qv)); }
    function gradP(pv) { return toVec(sys.gradP(pv)); }
    function evalH(qv, pv) { return sys.H(qv, pv); }
    function fFull(t, z) {
      var qv = z.slice(0, d);
      var pv = z.slice(d, n);
      var dq = gradP(pv);
      var gq = gradQ(qv);
      var out = new Array(n);
      for (var i = 0; i < d; i++) {
        out[i] = dq[i];
        out[d + i] = -gq[i];
      }
      return out;
    }
    function jFull(t, z) {
      return sys.jac ? sys.jac(t, z) : buildFullHamJac(sys, z, d);
    }

    var H0 = evalH(q, p);
    var ts = [0.0];
    var qs = [isScalar ? q[0] : vecCopy(q)];
    var ps = [isScalar ? p[0] : vecCopy(p)];
    var Hs = [H0];
    var dHs = [0.0];
    var phaseAreaRatio = [1.0];
    var detAcc = 1.0;

    var counter = { evals: 0, newtonIters: 0 };
    var maxAbs = Math.max(vecNormInf(q), vecNormInf(p));
    var diverged = !Number.isFinite(maxAbs) || !Number.isFinite(H0) || maxAbs > maxAbsLimit;

    if (diverged || !(dt > 0) || tEnd <= 0) {
      return {
        t: ts, q: qs, p: ps, H: Hs, dH: dHs,
        phaseAreaRatio: phaseAreaRatio,
        diverged: diverged, maxAbs: maxAbs, steps: 0, evals: 0
      };
    }

    var rawSteps = tEnd / dt;
    var nearInt = Math.round(rawSteps);
    var exactSteps = Math.abs(rawSteps - nearInt) < 1e-9;
    var nSteps = exactSteps ? Math.max(1, nearInt) : Math.ceil(rawSteps - 1e-12);

    var Id = eyeMat(d);
    var Zd = zeroMat(d);
    var In = eyeMat(n);
    var t = 0.0;
    var stepsDone = 0;
    var allConverged = true;
    var i;

    for (var s = 0; s < nSteps; s++) {
      var h = (s === nSteps - 1) ? (tEnd - t) : dt;
      var qNext = new Array(d);
      var pNext = new Array(d);
      var stepDet = 1.0;

      if (id === 'fe') {
        var gp0 = gradP(p);
        var gq0 = gradQ(q);
        counter.evals += 1;
        for (i = 0; i < d; i++) {
          qNext[i] = q[i] + h * gp0[i];
          pNext[i] = p[i] - h * gq0[i];
        }
        var Jfe = blockMatrix2x2(Id, scaleMat(getHamHessP(sys, p), h), scaleMat(getHamHessQ(sys, q), -h), Id);
        stepDet = matrixDet(Jfe);
      } else if (id === 'be') {
        var z0 = q.concat(p);
        var beRes = solveImplicitStage(fFull, jFull, t + h, z0, h, z0, 1e-11, 25, counter);
        if (!beRes.converged) allConverged = false;
        qNext = beRes.y.slice(0, d);
        pNext = beRes.y.slice(d, n);
        var JbeInv = addMat(In, scaleMat(jFull(t + h, beRes.y), -h));
        var dInv = matrixDet(JbeInv);
        stepDet = Math.abs(dInv) > 1e-15 ? 1.0 / dInv : Infinity;
      } else if (id === 'symplectic-euler') {
        var gqSE = gradQ(q);
        for (i = 0; i < d; i++) pNext[i] = p[i] - h * gqSE[i];
        var gpSE = gradP(pNext);
        for (i = 0; i < d; i++) qNext[i] = q[i] + h * gpSE[i];
        counter.evals += 1;
        var Jkick = blockMatrix2x2(Id, Zd, scaleMat(getHamHessQ(sys, q), -h), Id);
        var Jdrift = blockMatrix2x2(Id, scaleMat(getHamHessP(sys, pNext), h), Zd, Id);
        stepDet = matrixDet(matMul(Jdrift, Jkick));
      } else if (id === 'stormer-verlet' || id === 'verlet') {
        var gq1 = gradQ(q);
        var pHalf = new Array(d);
        for (i = 0; i < d; i++) pHalf[i] = p[i] - 0.5 * h * gq1[i];
        var gpH = gradP(pHalf);
        for (i = 0; i < d; i++) qNext[i] = q[i] + h * gpH[i];
        var gq2 = gradQ(qNext);
        for (i = 0; i < d; i++) pNext[i] = pHalf[i] - 0.5 * h * gq2[i];
        counter.evals += 2;
        var Jk1 = blockMatrix2x2(Id, Zd, scaleMat(getHamHessQ(sys, q), -0.5 * h), Id);
        var Jdr = blockMatrix2x2(Id, scaleMat(getHamHessP(sys, pHalf), h), Zd, Id);
        var Jk2 = blockMatrix2x2(Id, Zd, scaleMat(getHamHessQ(sys, qNext), -0.5 * h), Id);
        stepDet = matrixDet(matMul(Jk2, matMul(Jdr, Jk1)));
      } else if (id === 'implicit-midpoint') {
        // Solve zMid - z0 - (h/2)*f(zMid) = 0, then zNext = 2*zMid - z0
        var zStart = q.concat(p);
        var midRes = solveImplicitStage(fFull, jFull, t + 0.5 * h, zStart, 0.5 * h, zStart, 1e-12, 25, counter);
        if (!midRes.converged) allConverged = false;
        var zMid = midRes.y;
        for (i = 0; i < d; i++) {
          qNext[i] = 2.0 * zMid[i] - q[i];
          pNext[i] = 2.0 * zMid[d + i] - p[i];
        }
        var Jm = jFull(t + 0.5 * h, zMid);
        var dNum = matrixDet(addMat(In, scaleMat(Jm, 0.5 * h)));
        var dDen = matrixDet(addMat(In, scaleMat(Jm, -0.5 * h)));
        stepDet = Math.abs(dDen) > 1e-15 ? dNum / dDen : Infinity;
      } else if (id === 'rk4') {
        var zInit = q.concat(p);
        var k1 = fFull(t, zInit);
        var z2 = new Array(n);
        for (i = 0; i < n; i++) z2[i] = zInit[i] + 0.5 * h * k1[i];
        var k2 = fFull(t + 0.5 * h, z2);
        var z3 = new Array(n);
        for (i = 0; i < n; i++) z3[i] = zInit[i] + 0.5 * h * k2[i];
        var k3 = fFull(t + 0.5 * h, z3);
        var z4 = new Array(n);
        for (i = 0; i < n; i++) z4[i] = zInit[i] + h * k3[i];
        var k4 = fFull(t + h, z4);
        counter.evals += 4;
        for (i = 0; i < d; i++) {
          qNext[i] = q[i] + (h / 6.0) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
          pNext[i] = p[i] + (h / 6.0) * (k1[d + i] + 2 * k2[d + i] + 2 * k3[d + i] + k4[d + i]);
        }
        // Variational RK4 step Jacobian
        var J1 = jFull(t, zInit);
        var K1 = J1;
        var Y2 = addMat(In, scaleMat(K1, 0.5 * h));
        var K2 = matMul(jFull(t + 0.5 * h, z2), Y2);
        var Y3 = addMat(In, scaleMat(K2, 0.5 * h));
        var K3 = matMul(jFull(t + 0.5 * h, z3), Y3);
        var Y4 = addMat(In, scaleMat(K3, h));
        var K4 = matMul(jFull(t + h, z4), Y4);
        var Jstep = addMat(In, scaleMat(addMat(addMat(K1, scaleMat(K2, 2)), addMat(scaleMat(K3, 2), K4)), h / 6.0));
        stepDet = matrixDet(Jstep);
      } else {
        throw new Error('Unknown integrateHamiltonian methodId: ' + methodId);
      }

      var curMax = Math.max(vecNormInf(qNext), vecNormInf(pNext));
      var Hn = evalH(qNext, pNext);
      if (curMax > maxAbs) maxAbs = curMax;
      if (!Number.isFinite(curMax) || !Number.isFinite(Hn)) {
        diverged = true;
        maxAbs = Infinity;
        break;
      }

      t = (s === nSteps - 1) ? tEnd : (t + h);
      q = qNext;
      p = pNext;
      detAcc = Number.isFinite(stepDet) ? detAcc * stepDet : Infinity;
      stepsDone += 1;

      ts.push(t);
      qs.push(isScalar ? q[0] : vecCopy(q));
      ps.push(isScalar ? p[0] : vecCopy(p));
      Hs.push(Hn);
      dHs.push(Hn - H0);
      phaseAreaRatio.push(detAcc);

      if (curMax > maxAbsLimit) {
        diverged = true;
        break;
      }
    }

    return {
      t: ts,
      q: qs,
      p: ps,
      H: Hs,
      dH: dHs,
      phaseAreaRatio: phaseAreaRatio,
      diverged: diverged,
      converged: !diverged && allConverged,
      maxAbs: maxAbs,
      steps: stepsDone,
      evals: counter.evals
    };
  }

  // =========================================================================
  // MODULE 4: Second-Order Structural Dynamics (Newmark-beta, HHT-alpha, Gen-alpha)
  // =========================================================================

  /**
   * Solve real cubic lambda^3 + a2*lambda^2 + a1*lambda + a0 = 0 via exact trigonometric/Cardano formula.
   * Returns array of 3 complex [re, im] roots.
   */
  function solveRealCubic(a2, a1, a0) {
    var shift = a2 / 3.0;
    var p = a1 - (a2 * a2) / 3.0;
    var q = (2.0 * a2 * a2 * a2) / 27.0 - (a2 * a1) / 3.0 + a0;
    var halfQ = 0.5 * q;
    var thirdP = p / 3.0;
    var D = halfQ * halfQ + thirdP * thirdP * thirdP;
    var scaleD = Math.max(1e-30, halfQ * halfQ + Math.abs(thirdP * thirdP * thirdP));
    var roots;

    if (D > 1e-14 * scaleD) {
      var sqrtD = Math.sqrt(D);
      var u = Math.cbrt(-halfQ + sqrtD);
      var v = Math.cbrt(-halfQ - sqrtD);
      var t1 = u + v;
      var reC = -0.5 * t1;
      var imC = 0.5 * Math.sqrt(3) * (u - v);
      roots = [
        [t1 - shift, 0],
        [reC - shift, imC],
        [reC - shift, -imC]
      ];
    } else if (D < -1e-14 * scaleD) {
      var r = Math.sqrt(-thirdP);
      var arg = -halfQ / (r * r * r);
      arg = Math.max(-1.0, Math.min(1.0, arg));
      var phi = Math.acos(arg);
      roots = [
        [2 * r * Math.cos(phi / 3.0) - shift, 0],
        [2 * r * Math.cos((phi + 2 * Math.PI) / 3.0) - shift, 0],
        [2 * r * Math.cos((phi + 4 * Math.PI) / 3.0) - shift, 0]
      ];
    } else {
      if (Math.abs(p) < 1e-14 && Math.abs(q) < 1e-14) {
        roots = [[-shift, 0], [-shift, 0], [-shift, 0]];
      } else {
        var u0 = Math.cbrt(-halfQ);
        roots = [
          [2 * u0 - shift, 0],
          [-u0 - shift, 0],
          [-u0 - shift, 0]
        ];
      }
    }
    return roots;
  }

  function eigenvalues3x3(A) {
    var I1 = A[0][0] + A[1][1] + A[2][2];
    var I2 = (A[0][0] * A[1][1] - A[0][1] * A[1][0])
           + (A[0][0] * A[2][2] - A[0][2] * A[2][0])
           + (A[1][1] * A[2][2] - A[1][2] * A[2][1]);
    var I3 = matrixDet(A);
    return solveRealCubic(-I1, I2, -I3);
  }

  function spectralDiagnosticsFromPair(lam1, lam2, omegaDt, xi) {
    var isComplex = Math.abs(lam1[1]) > 1e-12;
    if (!isComplex) {
      if (omegaDt === 0) {
        return { algorithmicDamping: xi, periodError: 0, omegaBarDt: 0 };
      }
      return { algorithmicDamping: NaN, periodError: NaN, omegaBarDt: NaN };
    }
    var mag = cAbs(lam1);
    var omegaBarD = Math.atan2(Math.abs(lam1[1]), lam1[0]);
    if (omegaBarD < 1e-14 || mag <= 0) {
      return { algorithmicDamping: NaN, periodError: NaN, omegaBarDt: NaN };
    }
    var sigma = -Math.log(mag);
    var omegaBar = Math.hypot(omegaBarD, sigma);
    var barXi = sigma / omegaBar;
    var exactOmegaD = omegaDt * Math.sqrt(Math.max(0, 1.0 - xi * xi));
    var periodError = exactOmegaD > 0 ? (exactOmegaD / omegaBarD - 1.0) : 0;
    return {
      algorithmicDamping: barXi,
      periodError: periodError,
      omegaBarDt: omegaBar
    };
  }

  /**
   * Exact Newmark-beta (2x2) or HHT-alpha / Generalized-alpha (3x3) amplification matrix
   * for ddot{u} + 2*xi*omega*dot{u} + omega^2*u = 0 at Omega = omega*dt.
   */
  function newmarkAmplificationMatrix(omegaDt, xi, beta, gamma, opts) {
    var O = omegaDt;
    var O2 = O * O;
    var damp = typeof xi === 'number' ? xi : 0.0;
    var o = opts || {};

    // Check if HHT-alpha or Generalized-alpha 3x3 form is requested
    var useAlpha = typeof o.alpha === 'number' || typeof o.alphaM === 'number' || typeof o.alphaF === 'number';
    if (useAlpha) {
      // Chung-Hulbert form: (1-am)a_{n+1} + am*a_n + (1-af)*(2*xi*O*v_{n+1} + O^2*d_{n+1}) + af*(2*xi*O*v_n + O^2*d_n) = 0
      // HHT-alpha corresponds to am = 0, af = -alpha (so 1-af = 1+alpha, af = -alpha)
      var am = typeof o.alphaM === 'number' ? o.alphaM : 0.0;
      var af = typeof o.alphaF === 'number' ? o.alphaF : (typeof o.alpha === 'number' ? -o.alpha : 0.0);
      var c1 = 1.0 - af;
      var c2 = 2.0 * damp * O;
      var D3 = (1.0 - am) + c1 * (c2 * gamma + O2 * beta);

      var a20 = -O2 / D3;
      var a21 = -(c2 + c1 * O2) / D3;
      var a22 = -(am + c1 * (c2 * (1.0 - gamma) + O2 * (0.5 - beta))) / D3;

      var A3 = [
        [1.0 + beta * a20, 1.0 + beta * a21, (0.5 - beta) + beta * a22],
        [gamma * a20, 1.0 + gamma * a21, (1.0 - gamma) + gamma * a22],
        [a20, a21, a22]
      ];

      var eigs3 = eigenvalues3x3(A3);
      var rho3 = 0;
      var formatted3 = [];
      for (var k = 0; k < 3; k++) {
        var ab = cAbs(eigs3[k]);
        if (ab > rho3) rho3 = ab;
        formatted3.push({ re: eigs3[k][0], im: eigs3[k][1], abs: ab, arg: cArg(eigs3[k]) });
      }

      // Identify principal complex conjugate pair (if present) for damping & period error
      var pair = null;
      for (var p = 0; p < 3; p++) {
        if (Math.abs(eigs3[p][1]) > 1e-12) {
          pair = [eigs3[p], [eigs3[p][0], -eigs3[p][1]]];
          break;
        }
      }
      var diag3 = pair
        ? spectralDiagnosticsFromPair(pair[0], pair[1], O, damp)
        : (O === 0 ? { algorithmicDamping: damp, periodError: 0, omegaBarDt: 0 }
                   : { algorithmicDamping: NaN, periodError: NaN, omegaBarDt: NaN });

      return {
        A: A3,
        dim: 3,
        eigenvalues: formatted3,
        spectralRadius: rho3,
        rho: rho3,
        algorithmicDamping: diag3.algorithmicDamping,
        barXi: diag3.algorithmicDamping,
        periodError: diag3.periodError,
        omegaBarDt: diag3.omegaBarDt,
        stable: rho3 <= 1.0 + 1e-12
      };
    }

    // Standard 2x2 Newmark-beta amplification matrix on [d_n, dt*v_n]^T
    var D = 1.0 + 2.0 * damp * O * gamma + O2 * beta;
    var c2d = 2.0 * damp * O;

    // Column 1: d_n = 1, v_n = 0 => a_n = -O^2
    var d1t = 1.0 - (0.5 - beta) * O2;
    var v1t = -(1.0 - gamma) * O2;
    var a1n = -(O2 * d1t + c2d * v1t) / D;
    var A00 = d1t + beta * a1n;
    var A10 = v1t + gamma * a1n;

    // Column 2: d_n = 0, v_n = 1 => a_n = -2*xi*O
    var d2t = 1.0 - c2d * (0.5 - beta);
    var v2t = 1.0 - c2d * (1.0 - gamma);
    var a2n = -(O2 * d2t + c2d * v2t) / D;
    var A01 = d2t + beta * a2n;
    var A11 = v2t + gamma * a2n;

    var A2 = [[A00, A01], [A10, A11]];
    var tr = A00 + A11;
    var det = A00 * A11 - A01 * A10;
    var disc = 0.25 * tr * tr - det;

    var l1, l2;
    if (disc >= 0) {
      var sq = Math.sqrt(disc);
      l1 = [0.5 * tr + sq, 0];
      l2 = [0.5 * tr - sq, 0];
    } else {
      var sqi = Math.sqrt(-disc);
      l1 = [0.5 * tr, sqi];
      l2 = [0.5 * tr, -sqi];
    }

    var ab1 = cAbs(l1), ab2 = cAbs(l2);
    var rho = Math.max(ab1, ab2);
    var diag = spectralDiagnosticsFromPair(l1, l2, O, damp);

    return {
      A: A2,
      dim: 2,
      eigenvalues: [
        { re: l1[0], im: l1[1], abs: ab1, arg: cArg(l1) },
        { re: l2[0], im: l2[1], abs: ab2, arg: cArg(l2) }
      ],
      spectralRadius: rho,
      rho: rho,
      algorithmicDamping: diag.algorithmicDamping,
      barXi: diag.algorithmicDamping,
      periodError: diag.periodError,
      omegaBarDt: diag.omegaBarDt,
      stable: rho <= 1.0 + 1e-12
    };
  }

  /**
   * HHT-alpha method parameters (alpha in [-1/3, 0]) and exact 3x3 amplification analysis.
   */
  function hhtAlphaParams(alpha) {
    var a = typeof alpha === 'number' ? alpha : -0.1;
    var gamma = 0.5 * (1.0 - 2.0 * a);
    var beta = 0.25 * (1.0 - a) * (1.0 - a);
    var rhoInf = (1.0 + a) / (1.0 - a);
    var spuriousInf = Math.abs(a / (1.0 + a));

    function amplification(omegaDt, xi) {
      return newmarkAmplificationMatrix(omegaDt, xi || 0, beta, gamma, { alpha: a });
    }

    function spectralRadiusCurve(omegaDts, xi) {
      var out = new Array(omegaDts.length);
      for (var i = 0; i < omegaDts.length; i++) {
        var r = amplification(omegaDts[i], xi || 0);
        out[i] = {
          omegaDt: omegaDts[i],
          rho: r.rho,
          algorithmicDamping: r.algorithmicDamping,
          periodError: r.periodError
        };
      }
      return out;
    }

    return {
      alpha: a,
      beta: beta,
      gamma: gamma,
      rhoInf: rhoInf,
      spuriousInf: spuriousInf,
      unconditionallyStable: a >= -1.0 / 3.0 - 1e-12 && a <= 1e-12,
      amplification: amplification,
      spectralRadiusCurve: spectralRadiusCurve
    };
  }

  /**
   * Chung-Hulbert Generalized-alpha parameters parameterized by high-frequency spectral radius rhoInf in [0, 1].
   */
  function generalizedAlphaParams(rhoInf) {
    var r = typeof rhoInf === 'number' ? Math.max(0, Math.min(1, rhoInf)) : 0.8;
    var alphaM = (2.0 * r - 1.0) / (r + 1.0);
    var alphaF = r / (r + 1.0);
    var gamma = 0.5 - alphaM + alphaF;
    var beta = 0.25 * (1.0 - alphaM + alphaF) * (1.0 - alphaM + alphaF);
    return {
      rhoInf: r,
      alphaM: alphaM,
      alphaF: alphaF,
      beta: beta,
      gamma: gamma,
      amplification: function (omegaDt, xi) {
        return newmarkAmplificationMatrix(omegaDt, xi || 0, beta, gamma, { alphaM: alphaM, alphaF: alphaF });
      }
    };
  }

  /**
   * Real 2-DOF structural dynamics integrator: M*ddot{u} + C*dot{u} + K*u = F(t)
   * Compares Central Difference, Average Acceleration, Linear Acceleration, and HHT-alpha.
   */
  function integrateNewmark2DOF(params, tEnd, dt) {
    var p = params || {};
    var m1 = typeof p.m1 === 'number' ? p.m1 : 1.0;
    var m2 = typeof p.m2 === 'number' ? p.m2 : 1.0;
    var M = p.M || [[m1, 0], [0, m2]];

    var K;
    if (p.K) {
      K = p.K;
    } else if (typeof p.omega1 === 'number' && typeof p.omega2 === 'number') {
      // Coupled 2-DOF symmetric K with exact modal frequencies omega1, omega2 (rotated 45 deg)
      var l1 = p.omega1 * p.omega1;
      var l2 = p.omega2 * p.omega2;
      var avg = 0.5 * (l1 + l2);
      var diff = 0.5 * (l1 - l2);
      K = [
        [m1 * avg, Math.sqrt(m1 * m2) * diff],
        [Math.sqrt(m1 * m2) * diff, m2 * avg]
      ];
    } else {
      var k1 = typeof p.k1 === 'number' ? p.k1 : 4.0;
      var k2 = typeof p.k2 === 'number' ? p.k2 : 1200.0;
      K = [[k1 + k2, -k2], [-k2, k2]];
    }

    var C;
    if (p.C) {
      C = p.C;
    } else if (typeof p.c1 === 'number' || typeof p.c2 === 'number') {
      var c1 = p.c1 || 0.0;
      var c2 = p.c2 || 0.0;
      C = [[c1 + c2, -c2], [-c2, c2]];
    } else {
      C = [[0, 0], [0, 0]];
    }

    var forceFn = typeof p.F === 'function' ? p.F : function () { return [0, 0]; };
    var u0 = p.u0 ? vecCopy(p.u0) : [1.0, 0.85]; // Excites both low and stiff high modes
    var v0 = p.v0 ? vecCopy(p.v0) : [0.0, 0.0];
    var hhtAlpha = typeof p.alpha === 'number' ? p.alpha : -0.2;
    var hht = hhtAlphaParams(hhtAlpha);
    var maxAbsLimit = typeof p.maxAbsLimit === 'number' ? p.maxAbsLimit : 1e8;

    // Exact generalized eigenvalues of K*phi = omega^2 * M*phi
    // Solve M^{-1} K eigenvalues for 2x2 M, K
    var Minv00 = M[1][1] / (M[0][0] * M[1][1] - M[0][1] * M[1][0]);
    var Minv01 = -M[0][1] / (M[0][0] * M[1][1] - M[0][1] * M[1][0]);
    var Minv10 = -M[1][0] / (M[0][0] * M[1][1] - M[0][1] * M[1][0]);
    var Minv11 = M[0][0] / (M[0][0] * M[1][1] - M[0][1] * M[1][0]);
    var MK = [
      [Minv00 * K[0][0] + Minv01 * K[1][0], Minv00 * K[0][1] + Minv01 * K[1][1]],
      [Minv10 * K[0][0] + Minv11 * K[1][0], Minv10 * K[0][1] + Minv11 * K[1][1]]
    ];
    var trMK = MK[0][0] + MK[1][1];
    var detMK = MK[0][0] * MK[1][1] - MK[0][1] * MK[1][0];
    var discMK = Math.sqrt(Math.max(0, 0.25 * trMK * trMK - detMK));
    var omega1 = Math.sqrt(Math.max(0, 0.5 * trMK - discMK));
    var omega2 = Math.sqrt(Math.max(0, 0.5 * trMK + discMK));

    function mv2(mat, vec) {
      return [mat[0][0] * vec[0] + mat[0][1] * vec[1], mat[1][0] * vec[0] + mat[1][1] * vec[1]];
    }

    function energy2(u, v) {
      var Mv = mv2(M, v);
      var Ku = mv2(K, u);
      return 0.5 * (v[0] * Mv[0] + v[1] * Mv[1]) + 0.5 * (u[0] * Ku[0] + u[1] * Ku[1]);
    }

    function runOneScheme(cfg) {
      var beta = cfg.beta;
      var gamma = cfg.gamma;
      var alpha = typeof cfg.alpha === 'number' ? cfg.alpha : 0.0;
      var onePlusA = 1.0 + alpha;

      var nSteps = (dt > 0 && tEnd > 0)
        ? (Math.abs(tEnd / dt - Math.round(tEnd / dt)) < 1e-9 ? Math.max(1, Math.round(tEnd / dt)) : Math.ceil(tEnd / dt - 1e-12))
        : 0;

      // Initial acceleration: M*a0 = F(0) - C*v0 - K*u0
      var F0 = forceFn(0.0);
      var Cv0 = mv2(C, v0);
      var Ku0 = mv2(K, u0);
      var a0Sol = solveLinearSystem(M, [F0[0] - Cv0[0] - Ku0[0], F0[1] - Cv0[1] - Ku0[1]]);
      var u = vecCopy(u0);
      var v = vecCopy(v0);
      var a = a0Sol.singular ? [0, 0] : a0Sol.x;

      var ts = [0.0];
      var us = [vecCopy(u)];
      var vs = [vecCopy(v)];
      var as = [vecCopy(a)];
      var energies = [energy2(u, v)];
      var maxAbs = Math.max(vecNormInf(u), vecNormInf(v));
      var diverged = false;
      var t = 0.0;

      for (var s = 0; s < nSteps; s++) {
        var h = (s === nSteps - 1) ? (tEnd - t) : dt;
        var tNext = (s === nSteps - 1) ? tEnd : (t + h);

        var uPred = [
          u[0] + h * v[0] + h * h * (0.5 - beta) * a[0],
          u[1] + h * v[1] + h * h * (0.5 - beta) * a[1]
        ];
        var vPred = [
          v[0] + h * (1.0 - gamma) * a[0],
          v[1] + h * (1.0 - gamma) * a[1]
        ];

        var Meff = [
          [
            M[0][0] + onePlusA * gamma * h * C[0][0] + onePlusA * beta * h * h * K[0][0],
            M[0][1] + onePlusA * gamma * h * C[0][1] + onePlusA * beta * h * h * K[0][1]
          ],
          [
            M[1][0] + onePlusA * gamma * h * C[1][0] + onePlusA * beta * h * h * K[1][0],
            M[1][1] + onePlusA * gamma * h * C[1][1] + onePlusA * beta * h * h * K[1][1]
          ]
        ];

        var Fn = forceFn(t);
        var Fnp1 = forceFn(tNext);
        var vMix = [onePlusA * vPred[0] - alpha * v[0], onePlusA * vPred[1] - alpha * v[1]];
        var uMix = [onePlusA * uPred[0] - alpha * u[0], onePlusA * uPred[1] - alpha * u[1]];
        var CvMix = mv2(C, vMix);
        var KuMix = mv2(K, uMix);
        var rhs = [
          onePlusA * Fnp1[0] - alpha * Fn[0] - CvMix[0] - KuMix[0],
          onePlusA * Fnp1[1] - alpha * Fn[1] - CvMix[1] - KuMix[1]
        ];

        var sol = solveLinearSystem(Meff, rhs);
        if (sol.singular) {
          diverged = true;
          maxAbs = Infinity;
          break;
        }
        var aNext = sol.x;
        var uNext = [uPred[0] + beta * h * h * aNext[0], uPred[1] + beta * h * h * aNext[1]];
        var vNext = [vPred[0] + gamma * h * aNext[0], vPred[1] + gamma * h * aNext[1]];

        var stepMax = Math.max(vecNormInf(uNext), vecNormInf(vNext));
        if (stepMax > maxAbs) maxAbs = stepMax;
        if (!Number.isFinite(stepMax)) {
          diverged = true;
          maxAbs = Infinity;
          break;
        }

        t = tNext;
        u = uNext;
        v = vNext;
        a = aNext;
        ts.push(t);
        us.push(vecCopy(u));
        vs.push(vecCopy(v));
        as.push(vecCopy(a));
        energies.push(energy2(u, v));

        if (stepMax > maxAbsLimit) {
          diverged = true;
          break;
        }
      }

      return {
        name: cfg.name,
        beta: beta,
        gamma: gamma,
        alpha: alpha,
        t: ts,
        u: us,
        v: vs,
        a: as,
        energy: energies,
        diverged: diverged,
        maxAbs: maxAbs,
        steps: ts.length - 1
      };
    }

    var catalog = {
      'central-diff': { name: 'Central Difference (Explicit)', beta: 0.0, gamma: 0.5, alpha: 0.0 },
      'avg-accel': { name: 'Average Acceleration (Trapezoidal)', beta: 0.25, gamma: 0.5, alpha: 0.0 },
      'lin-accel': { name: 'Linear Acceleration', beta: 1.0 / 6.0, gamma: 0.5, alpha: 0.0 },
      'hht-alpha': { name: 'HHT-alpha', beta: hht.beta, gamma: hht.gamma, alpha: hht.alpha }
    };

    if (p.scheme && typeof p.scheme === 'string' && catalog[p.scheme]) {
      var single = runOneScheme(catalog[p.scheme]);
      single.omega1 = omega1;
      single.omega2 = omega2;
      single.omega1Dt = omega1 * dt;
      single.omega2Dt = omega2 * dt;
      return single;
    }

    var schemeList = Array.isArray(p.schemes) ? p.schemes : ['central-diff', 'avg-accel', 'lin-accel', 'hht-alpha'];
    var results = {};
    for (var idx = 0; idx < schemeList.length; idx++) {
      var key = schemeList[idx];
      if (typeof key === 'string' && catalog[key]) {
        results[key] = runOneScheme(catalog[key]);
      } else if (key && typeof key === 'object') {
        results[key.id || ('custom_' + idx)] = runOneScheme(key);
      }
    }

    return {
      M: M,
      C: C,
      K: K,
      omega1: omega1,
      omega2: omega2,
      omega1Dt: omega1 * dt,
      omega2Dt: omega2 * dt,
      dt: dt,
      tEnd: tEnd,
      schemes: results
    };
  }

  // =========================================================================
  // MODULE 5: Operator Splitting, IMEX, MOL, Von Neumann PDE & Parareal
  // =========================================================================

  /**
   * 1D periodic Advection-Diffusion-Reaction solver:
   *   u_t + c * u_x = nu * u_xx + r * u * (1 - u)  on x in [0, L).
   * Supports: 'explicit', 'lie', 'strang', 'imex', 'imex-cn'.
   * Computes high-accuracy semi-discrete reference solution uRef and splitting errors.
   */
  function advectionDiffusionReaction1D(scheme, opts) {
    var o = opts || {};
    var id = String(scheme || 'strang').toLowerCase();
    var N = o.N || 64;
    var L = typeof o.L === 'number' ? o.L : 1.0;
    var dx = L / N;
    var c = typeof o.c === 'number' ? o.c : 0.8;
    var nu = typeof o.nu === 'number' ? o.nu : 0.01;
    var r = typeof o.r === 'number' ? o.r : 2.0;
    var tEnd = typeof o.tEnd === 'number' ? o.tEnd : 0.5;
    var dt = typeof o.dt === 'number' ? o.dt : 0.01;
    var advType = o.advection === 'central' ? 'central' : 'upwind';
    var computeRef = o.computeRef !== false;
    var maxAbsLimit = typeof o.maxAbsLimit === 'number' ? o.maxAbsLimit : 1e8;

    var x = new Array(N);
    var uInit = new Array(N);
    var i;
    for (i = 0; i < N; i++) {
      x[i] = i * dx;
      if (o.u0 && o.u0.length === N) {
        uInit[i] = o.u0[i];
      } else {
        // C^infinity periodic pulse in (0, 1)
        var s = Math.sin(Math.PI * (x[i] / L - 0.35));
        uInit[i] = 0.05 + 0.75 * Math.exp(-36.0 * s * s);
      }
    }

    function applyAdv(u) {
      var out = new Array(N);
      for (var k = 0; k < N; k++) {
        var km = (k - 1 + N) % N;
        var kp = (k + 1) % N;
        if (advType === 'central') {
          out[k] = -c * (u[kp] - u[km]) / (2.0 * dx);
        } else if (c >= 0) {
          out[k] = -c * (u[k] - u[km]) / dx;
        } else {
          out[k] = -c * (u[kp] - u[k]) / dx;
        }
      }
      return out;
    }

    function applyDiff(u) {
      var out = new Array(N);
      var coef = nu / (dx * dx);
      for (var k = 0; k < N; k++) {
        var km = (k - 1 + N) % N;
        var kp = (k + 1) % N;
        out[k] = coef * (u[kp] - 2.0 * u[k] + u[km]);
      }
      return out;
    }

    function applyReact(u) {
      var out = new Array(N);
      for (var k = 0; k < N; k++) out[k] = r * u[k] * (1.0 - u[k]);
      return out;
    }

    function stepAdvRK4(u, tau) {
      if (c === 0 || tau === 0) return vecCopy(u);
      var cflSub = Math.abs(c) * tau / dx;
      var nSub = Math.max(1, Math.ceil(cflSub / 1.0));
      var h = tau / nSub;
      var curr = vecCopy(u);
      var tmp = new Array(N);
      for (var sub = 0; sub < nSub; sub++) {
        var k1 = applyAdv(curr);
        for (var j = 0; j < N; j++) tmp[j] = curr[j] + 0.5 * h * k1[j];
        var k2 = applyAdv(tmp);
        for (j = 0; j < N; j++) tmp[j] = curr[j] + 0.5 * h * k2[j];
        var k3 = applyAdv(tmp);
        for (j = 0; j < N; j++) tmp[j] = curr[j] + h * k3[j];
        var k4 = applyAdv(tmp);
        var nxt = new Array(N);
        for (j = 0; j < N; j++) {
          nxt[j] = curr[j] + (h / 6.0) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
        }
        curr = nxt;
      }
      return curr;
    }

    function stepDiffCN(u, tau) {
      if (nu === 0 || tau === 0) return vecCopy(u);
      var lam = 0.5 * nu * tau / (dx * dx);
      var a = new Array(N), b = new Array(N), cc = new Array(N), rhs = new Array(N);
      for (var k = 0; k < N; k++) {
        var km = (k - 1 + N) % N;
        var kp = (k + 1) % N;
        a[k] = -lam;
        b[k] = 1.0 + 2.0 * lam;
        cc[k] = -lam;
        rhs[k] = u[k] + lam * (u[kp] - 2.0 * u[k] + u[km]);
      }
      var sol = solvePeriodicTridiagonal(a, b, cc, rhs);
      return sol.singular ? null : sol.x;
    }

    function stepDiffBE(rhsVec, tau) {
      if (nu === 0 || tau === 0) return vecCopy(rhsVec);
      var lam = nu * tau / (dx * dx);
      var a = new Array(N), b = new Array(N), cc = new Array(N);
      for (var k = 0; k < N; k++) {
        a[k] = -lam;
        b[k] = 1.0 + 2.0 * lam;
        cc[k] = -lam;
      }
      var sol = solvePeriodicTridiagonal(a, b, cc, rhsVec);
      return sol.singular ? null : sol.x;
    }

    function stepReactExact(u, tau) {
      if (r === 0 || tau === 0) return vecCopy(u);
      var er = Math.exp(r * tau);
      var out = new Array(N);
      for (var k = 0; k < N; k++) {
        var uk = u[k];
        var den = 1.0 + uk * (er - 1.0);
        if (Math.abs(den) > 1e-10 && Number.isFinite(den)) {
          out[k] = (uk * er) / den;
        } else {
          // Safe local RK4 fallback if u is outside [0, 1] near blow-up pole
          var k1 = r * uk * (1 - uk);
          var u2 = uk + 0.5 * tau * k1;
          var k2 = r * u2 * (1 - u2);
          var u3 = uk + 0.5 * tau * k2;
          var k3 = r * u3 * (1 - u3);
          var u4 = uk + tau * k3;
          var k4 = r * u4 * (1 - u4);
          out[k] = uk + (tau / 6.0) * (k1 + 2 * k2 + 2 * k3 + k4);
        }
      }
      return out;
    }

    function runScheme(schemeName, dtUse, recordSnaps) {
      var rawSteps = tEnd / dtUse;
      var nearInt = Math.round(rawSteps);
      var nSteps = Math.abs(rawSteps - nearInt) < 1e-9 ? Math.max(1, nearInt) : Math.ceil(rawSteps - 1e-12);
      var u = vecCopy(uInit);
      var t = 0.0;
      var snaps = recordSnaps ? [{ t: 0.0, u: vecCopy(u) }] : null;
      var snapStride = Math.max(1, Math.floor(nSteps / 40));
      var maxAbs = vecNormInf(u);
      var diverged = false;

      for (var s = 0; s < nSteps; s++) {
        var h = (s === nSteps - 1) ? (tEnd - t) : dtUse;
        var uNext;

        if (schemeName === 'explicit') {
          var fa = applyAdv(u);
          var fd = applyDiff(u);
          var fr = applyReact(u);
          uNext = new Array(N);
          for (var j = 0; j < N; j++) uNext[j] = u[j] + h * (fa[j] + fd[j] + fr[j]);
        } else if (schemeName === 'lie') {
          var u1 = stepAdvRK4(u, h);
          var u2 = stepDiffCN(u1, h);
          uNext = u2 ? stepReactExact(u2, h) : null;
        } else if (schemeName === 'strang') {
          var s1 = stepReactExact(u, 0.5 * h);
          var s2 = stepAdvRK4(s1, 0.5 * h);
          var s3 = stepDiffCN(s2, h);
          var s4 = s3 ? stepAdvRK4(s3, 0.5 * h) : null;
          uNext = s4 ? stepReactExact(s4, 0.5 * h) : null;
        } else if (schemeName === 'imex') {
          // Explicit advection + reaction, implicit Backward-Euler diffusion via periodic Thomas
          var faI = applyAdv(u);
          var frI = applyReact(u);
          var rhsI = new Array(N);
          for (var j2 = 0; j2 < N; j2++) rhsI[j2] = u[j2] + h * (faI[j2] + frI[j2]);
          uNext = stepDiffBE(rhsI, h);
        } else if (schemeName === 'imex-cn' || schemeName === 'imex2') {
          // 2nd-order IMEX Midpoint-CN: half-step explicit predictor + CN implicit diffusion
          var fa0 = applyAdv(u);
          var fr0 = applyReact(u);
          var rhsHalf = new Array(N);
          for (var j3 = 0; j3 < N; j3++) rhsHalf[j3] = u[j3] + 0.5 * h * (fa0[j3] + fr0[j3]);
          var uHalf = stepDiffBE(rhsHalf, 0.5 * h);
          if (!uHalf) {
            uNext = null;
          } else {
            var faH = applyAdv(uHalf);
            var frH = applyReact(uHalf);
            var lam = 0.5 * nu * h / (dx * dx);
            var aC = new Array(N), bC = new Array(N), cC = new Array(N), dC = new Array(N);
            for (var k = 0; k < N; k++) {
              var km = (k - 1 + N) % N;
              var kp = (k + 1) % N;
              aC[k] = -lam;
              bC[k] = 1.0 + 2.0 * lam;
              cC[k] = -lam;
              dC[k] = u[k] + lam * (u[kp] - 2 * u[k] + u[km]) + h * (faH[k] + frH[k]);
            }
            var solC = solvePeriodicTridiagonal(aC, bC, cC, dC);
            uNext = solC.singular ? null : solC.x;
          }
        } else {
          throw new Error('Unknown advectionDiffusionReaction1D scheme: ' + schemeName);
        }

        if (!uNext) {
          diverged = true;
          maxAbs = Infinity;
          break;
        }
        var curMax = vecNormInf(uNext);
        if (curMax > maxAbs) maxAbs = curMax;
        if (!Number.isFinite(curMax)) {
          diverged = true;
          maxAbs = Infinity;
          break;
        }
        u = uNext;
        t = (s === nSteps - 1) ? tEnd : (t + h);
        if (recordSnaps && ((s + 1) % snapStride === 0 || s === nSteps - 1)) {
          snaps.push({ t: t, u: vecCopy(u) });
        }
        if (curMax > maxAbsLimit) {
          diverged = true;
          break;
        }
      }
      return { u: u, t: t, snapshots: snaps, diverged: diverged, maxAbs: maxAbs, steps: nSteps };
    }

    var res = runScheme(id, dt, true);
    var uRef = null;
    var l2Error = NaN;
    var linfError = NaN;

    if (computeRef) {
      // High-order semi-discrete reference via fine Strang splitting (dtRef <= dt / 16, capped at 4000 steps)
      var dtRef = Math.max(tEnd / 4000.0, Math.min(dt / 16.0, 0.0025));
      var refRes = runScheme('strang', dtRef, false);
      uRef = refRes.u;
      if (!res.diverged && !refRes.diverged) {
        l2Error = vecDiffNorm2(res.u, uRef) * Math.sqrt(dx);
        linfError = vecDiffNormInf(res.u, uRef);
      }
    }

    return {
      scheme: id,
      x: x,
      dx: dx,
      t: res.t,
      u: res.u,
      u0: uInit,
      snapshots: res.snapshots,
      uRef: uRef,
      l2Error: l2Error,
      linfError: linfError,
      splittingError: l2Error,
      cfl: Math.abs(c) * dt / dx,
      diffNum: nu * dt / (dx * dx),
      diverged: res.diverged,
      maxAbs: res.maxAbs,
      steps: res.steps
    };
  }

  /**
   * Exact Method-of-Lines discrete Fourier eigenvalues lambda_k(A_h) on periodic N-point grid.
   * Supports: 'upwind-adv', 'central-adv', 'central-diff', 'adv-diff', 'biharmonic'.
   */
  function molEigenvalues(spatialOp, N, dx, c, nu) {
    var op = String(spatialOp).toLowerCase();
    var cVal = typeof c === 'number' ? c : 1.0;
    var nuVal = typeof nu === 'number' ? nu : 0.01;
    var eigenvalues = new Array(N);
    var reArr = new Array(N);
    var imArr = new Array(N);
    var thetaArr = new Array(N);
    var maxAbs = 0;
    var minRe = Infinity;
    var maxIm = 0;

    for (var k = 0; k < N; k++) {
      var th = (2 * Math.PI * k) / N;
      var sHalf = Math.sin(0.5 * th);
      var sHalf2 = sHalf * sHalf;
      var re, im;

      if (op === 'upwind-adv') {
        re = -(Math.abs(cVal) / dx) * (1.0 - Math.cos(th));
        im = -(cVal / dx) * Math.sin(th);
      } else if (op === 'central-adv') {
        re = 0.0;
        im = -(cVal / dx) * Math.sin(th);
      } else if (op === 'central-diff') {
        re = -(4.0 * nuVal / (dx * dx)) * sHalf2;
        im = 0.0;
      } else if (op === 'adv-diff') {
        re = -(4.0 * nuVal / (dx * dx)) * sHalf2;
        im = -(cVal / dx) * Math.sin(th);
      } else if (op === 'biharmonic') {
        re = -(16.0 * nuVal / (dx * dx * dx * dx)) * sHalf2 * sHalf2;
        im = 0.0;
      } else {
        throw new Error('Unknown molEigenvalues spatialOp: ' + spatialOp);
      }

      var ab = Math.hypot(re, im);
      if (ab > maxAbs) maxAbs = ab;
      if (re < minRe) minRe = re;
      if (Math.abs(im) > maxIm) maxIm = Math.abs(im);

      reArr[k] = re;
      imArr[k] = im;
      thetaArr[k] = th;
      eigenvalues[k] = { k: k, theta: th, re: re, im: im, abs: ab };
    }

    return {
      spatialOp: op,
      N: N,
      dx: dx,
      eigenvalues: eigenvalues,
      re: reArr,
      im: imArr,
      theta: thetaArr,
      maxAbs: maxAbs,
      spectralRadius: maxAbs,
      minRe: minRe,
      maxIm: maxIm
    };
  }

  /**
   * Exact Von Neumann amplification factor G(theta), |G(theta)|, and relative phase speed c_num / c.
   * Supports: 'upwind', 'lax-friedrichs', 'lax-wendroff', 'crank-nicolson-adv', 'ftcs-adv',
   *           'ftcs-diff', 'btcs-diff', 'cn-diff'.
   */
  function vonNeumannAnalysis(schemeId, theta, cfl, r) {
    var id = String(schemeId).toLowerCase();
    var nu = typeof cfl === 'number' ? cfl : 0.5;
    var rVal = typeof r === 'number' ? r : 0.25;
    var sHalf = Math.sin(0.5 * theta);
    var sHalf2 = sHalf * sHalf;
    var G;
    var isAdvection = true;

    if (id === 'upwind') {
      G = [1.0 - Math.abs(nu) * (1.0 - Math.cos(theta)), -nu * Math.sin(theta)];
    } else if (id === 'lax-friedrichs') {
      G = [Math.cos(theta), -nu * Math.sin(theta)];
    } else if (id === 'lax-wendroff') {
      G = [1.0 - nu * nu * (1.0 - Math.cos(theta)), -nu * Math.sin(theta)];
    } else if (id === 'crank-nicolson-adv') {
      var halfNuSin = 0.5 * nu * Math.sin(theta);
      G = cDiv([1.0, -halfNuSin], [1.0, halfNuSin]);
    } else if (id === 'ftcs-adv') {
      G = [1.0, -nu * Math.sin(theta)];
    } else if (id === 'ftcs-diff') {
      isAdvection = false;
      G = [1.0 - 4.0 * rVal * sHalf2, 0.0];
    } else if (id === 'btcs-diff') {
      isAdvection = false;
      G = [1.0 / (1.0 + 4.0 * rVal * sHalf2), 0.0];
    } else if (id === 'cn-diff') {
      isAdvection = false;
      G = [(1.0 - 2.0 * rVal * sHalf2) / (1.0 + 2.0 * rVal * sHalf2), 0.0];
    } else {
      throw new Error('Unknown vonNeumannAnalysis schemeId: ' + schemeId);
    }

    var abs = cAbs(G);
    var arg = Math.atan2(G[1], G[0]);
    // Keep continuous negative branch at theta = pi when G is negative real for positive CFL
    if (isAdvection && Math.abs(G[1]) < 1e-15 && G[0] < 0 && theta * nu > 0) {
      arg = -Math.PI;
    }

    var phaseSpeedRatio = null;
    if (isAdvection) {
      var denom = nu * theta;
      phaseSpeedRatio = Math.abs(denom) < 1e-12 ? 1.0 : (-arg / denom);
    }

    return {
      re: G[0],
      im: G[1],
      abs: abs,
      arg: arg,
      phaseSpeedRatio: phaseSpeedRatio,
      stable: abs <= 1.0 + 1e-12
    };
  }

  /**
   * 1D periodic finite-difference PDE stepper on N grid points.
   * Uses exact periodic tridiagonal Sherman-Morrison solve for implicit CN/BTCS schemes.
   */
  function stepPDE1D(schemeId, u0, cfl, r, nSteps) {
    var id = String(schemeId).toLowerCase();
    var N = u0.length;
    var nu = typeof cfl === 'number' ? cfl : 0.5;
    var rVal = typeof r === 'number' ? r : 0.25;
    var steps = typeof nSteps === 'number' ? nSteps : 1;
    var maxAbsLimit = 1e8;

    var u = vecCopy(u0);
    var history = [vecCopy(u)];
    var histStride = steps > 400 ? Math.ceil(steps / 400) : 1;
    var l2Norms = [vecNorm2(u) / Math.sqrt(N)];
    var maxAbs = vecNormInf(u);
    var diverged = !Number.isFinite(maxAbs) || maxAbs > maxAbsLimit;
    var completed = 0;

    // Pre-build constant periodic tridiagonal bands for implicit schemes
    var aBand = null, bBand = null, cBand = null;
    var i;
    if (id === 'crank-nicolson-adv' || id === 'btcs-diff' || id === 'cn-diff') {
      aBand = new Array(N);
      bBand = new Array(N);
      cBand = new Array(N);
      for (i = 0; i < N; i++) {
        if (id === 'crank-nicolson-adv') {
          aBand[i] = -0.25 * nu;
          bBand[i] = 1.0;
          cBand[i] = 0.25 * nu;
        } else if (id === 'btcs-diff') {
          aBand[i] = -rVal;
          bBand[i] = 1.0 + 2.0 * rVal;
          cBand[i] = -rVal;
        } else {
          aBand[i] = -0.5 * rVal;
          bBand[i] = 1.0 + rVal;
          cBand[i] = -0.5 * rVal;
        }
      }
    }

    for (var s = 0; s < steps && !diverged; s++) {
      var uNext;
      if (id === 'upwind') {
        uNext = new Array(N);
        for (i = 0; i < N; i++) {
          var im1 = (i - 1 + N) % N;
          var ip1 = (i + 1) % N;
          uNext[i] = nu >= 0
            ? u[i] - nu * (u[i] - u[im1])
            : u[i] - nu * (u[ip1] - u[i]);
        }
      } else if (id === 'lax-friedrichs') {
        uNext = new Array(N);
        for (i = 0; i < N; i++) {
          var imLF = (i - 1 + N) % N;
          var ipLF = (i + 1) % N;
          uNext[i] = 0.5 * (u[ipLF] + u[imLF]) - 0.5 * nu * (u[ipLF] - u[imLF]);
        }
      } else if (id === 'lax-wendroff') {
        uNext = new Array(N);
        var nu2 = 0.5 * nu * nu;
        for (i = 0; i < N; i++) {
          var imLW = (i - 1 + N) % N;
          var ipLW = (i + 1) % N;
          uNext[i] = u[i] - 0.5 * nu * (u[ipLW] - u[imLW]) + nu2 * (u[ipLW] - 2.0 * u[i] + u[imLW]);
        }
      } else if (id === 'ftcs-adv') {
        uNext = new Array(N);
        for (i = 0; i < N; i++) {
          var imFA = (i - 1 + N) % N;
          var ipFA = (i + 1) % N;
          uNext[i] = u[i] - 0.5 * nu * (u[ipFA] - u[imFA]);
        }
      } else if (id === 'ftcs-diff') {
        uNext = new Array(N);
        for (i = 0; i < N; i++) {
          var imFD = (i - 1 + N) % N;
          var ipFD = (i + 1) % N;
          uNext[i] = u[i] + rVal * (u[ipFD] - 2.0 * u[i] + u[imFD]);
        }
      } else if (id === 'crank-nicolson-adv') {
        var rhsCA = new Array(N);
        for (i = 0; i < N; i++) {
          var imCA = (i - 1 + N) % N;
          var ipCA = (i + 1) % N;
          rhsCA[i] = u[i] - 0.25 * nu * (u[ipCA] - u[imCA]);
        }
        var solCA = solvePeriodicTridiagonal(aBand, bBand, cBand, rhsCA);
        uNext = solCA.singular ? null : solCA.x;
      } else if (id === 'btcs-diff') {
        var solB = solvePeriodicTridiagonal(aBand, bBand, cBand, u);
        uNext = solB.singular ? null : solB.x;
      } else if (id === 'cn-diff') {
        var rhsCD = new Array(N);
        for (i = 0; i < N; i++) {
          var imCD = (i - 1 + N) % N;
          var ipCD = (i + 1) % N;
          rhsCD[i] = u[i] + 0.5 * rVal * (u[ipCD] - 2.0 * u[i] + u[imCD]);
        }
        var solCD = solvePeriodicTridiagonal(aBand, bBand, cBand, rhsCD);
        uNext = solCD.singular ? null : solCD.x;
      } else {
        throw new Error('Unknown stepPDE1D schemeId: ' + schemeId);
      }

      if (!uNext) {
        diverged = true;
        maxAbs = Infinity;
        break;
      }

      var curMax = vecNormInf(uNext);
      if (curMax > maxAbs) maxAbs = curMax;
      if (!Number.isFinite(curMax)) {
        diverged = true;
        maxAbs = Infinity;
        break;
      }

      u = uNext;
      completed += 1;
      l2Norms.push(vecNorm2(u) / Math.sqrt(N));
      if (completed % histStride === 0 || completed === steps) {
        history.push(vecCopy(u));
      }
      if (curMax > maxAbsLimit) {
        diverged = true;
        break;
      }
    }

    return {
      schemeId: id,
      u: u,
      history: history,
      l2Norms: l2Norms,
      steps: completed,
      diverged: diverged,
      maxAbs: maxAbs
    };
  }

  /**
   * Authentic Lions-Maday-Turinici Parareal algorithm:
   *   U_{n+1}^{k+1} = G(U_n^{k+1}) + F(U_n^k) - G(U_n^k)
   * across P time slices for k = 0 .. kMax.
   */
  function runParareal(opts) {
    var o = opts || {};
    var P = Math.max(1, Math.floor(typeof o.P === 'number' ? o.P : 8));
    var kMax = Math.max(1, Math.floor(typeof o.kMax === 'number' ? o.kMax : (typeof o.K === 'number' ? o.K : P)));
    var t0 = typeof o.t0 === 'number' ? o.t0 : 0.0;
    var tEnd = typeof o.tEnd === 'number' ? o.tEnd : 10.0;
    var dT = (tEnd - t0) / P;

    var omega = typeof o.omega === 'number' ? o.omega : 2.0;
    var zeta = typeof o.zeta === 'number' ? o.zeta : 0.15;
    var nonlin = typeof o.nonlinearity === 'number' ? o.nonlinearity : 0.25;

    var f = typeof o.f === 'function' ? o.f : function (t, y) {
      return [y[1], -omega * omega * (y[0] + nonlin * y[0] * y[0] * y[0]) - 2.0 * zeta * omega * y[1]];
    };
    var jac = typeof o.jac === 'function' ? o.jac : (typeof o.f === 'function' ? null : function (t, y) {
      return [
        [0, 1],
        [-omega * omega * (1.0 + 3.0 * nonlin * y[0] * y[0]), -2.0 * zeta * omega]
      ];
    });

    var rawY0 = o.y0 !== undefined ? o.y0 : [1.0, 0.0];
    var isScalar = typeof rawY0 === 'number';
    var y0Vec = toVec(rawY0);
    var dim = y0Vec.length;

    var coarseMethod = o.coarseMethod || 'be';
    var fineMethod = o.fineMethod || 'rk4';
    var coarseSubsteps = Math.max(1, Math.floor(typeof o.coarseSubsteps === 'number' ? o.coarseSubsteps : 1));
    var fineSubsteps = Math.max(1, Math.floor(typeof o.fineSubsteps === 'number' ? o.fineSubsteps : 40));
    var dtG = dT / coarseSubsteps;
    var dtF = dT / fineSubsteps;

    var solverOpts = { jac: jac, maxAbsLimit: o.maxAbsLimit || 1e8 };

    function evalPropagator(method, dtSub, tStart, tStop, yStart) {
      var inp = isScalar ? yStart[0] : yStart;
      var res = integrateODE(method, f, inp, tStart, tStop, dtSub, solverOpts);
      var yEnd = res.y.length > 0 ? toVec(res.y[res.y.length - 1]) : vecCopy(yStart);
      return {
        t: res.t,
        y: res.y,
        yEnd: yEnd,
        diverged: res.diverged,
        evals: res.evals
      };
    }

    var sliceTimes = new Array(P + 1);
    var n;
    for (n = 0; n <= P; n++) sliceTimes[n] = t0 + n * dT;

    // 1. Exact serial fine reference solve
    var fineRefT = [t0];
    var fineRefY = [isScalar ? y0Vec[0] : vecCopy(y0Vec)];
    var fineRefNodes = [vecCopy(y0Vec)];
    var fineCur = vecCopy(y0Vec);
    var diverged = false;

    for (n = 0; n < P; n++) {
      var seg = evalPropagator(fineMethod, dtF, sliceTimes[n], sliceTimes[n + 1], fineCur);
      if (seg.diverged) diverged = true;
      for (var m = 1; m < seg.t.length; m++) {
        fineRefT.push(seg.t[m]);
        fineRefY.push(seg.y[m]);
      }
      fineCur = seg.yEnd;
      fineRefNodes.push(vecCopy(fineCur));
    }

    // 2. Iteration k = 0: sequential coarse initialization
    var U = new Array(P + 1);
    var Gprev = new Array(P);
    U[0] = vecCopy(y0Vec);
    for (n = 0; n < P; n++) {
      var g0 = evalPropagator(coarseMethod, dtG, sliceTimes[n], sliceTimes[n + 1], U[n]);
      if (g0.diverged) diverged = true;
      Gprev[n] = vecCopy(g0.yEnd);
      U[n + 1] = vecCopy(g0.yEnd);
    }

    function maxNodeError(nodes) {
      var err = 0;
      for (var idx = 0; idx <= P; idx++) {
        var e = vecDiffNorm2(nodes[idx], fineRefNodes[idx]);
        if (e > err) err = e;
      }
      return err;
    }

    function formatNodes(nodes) {
      var out = new Array(nodes.length);
      for (var idx = 0; idx < nodes.length; idx++) {
        out[idx] = isScalar ? nodes[idx][0] : vecCopy(nodes[idx]);
      }
      return out;
    }

    var nodesByIter = [formatNodes(U)];
    var fineSlicesByIter = [];
    var errByIter = [maxNodeError(U)];

    // 3. Parareal iterations k = 0 .. kMax - 1 producing iteration k + 1
    for (var k = 0; k < kMax; k++) {
      // Parallel fine solves on all P slices from U_n^k
      var Fcurr = new Array(P);
      var slicesTraj = new Array(P);
      for (n = 0; n < P; n++) {
        var fSeg = evalPropagator(fineMethod, dtF, sliceTimes[n], sliceTimes[n + 1], U[n]);
        if (fSeg.diverged) diverged = true;
        Fcurr[n] = vecCopy(fSeg.yEnd);
        slicesTraj[n] = { slice: n, t: fSeg.t, y: fSeg.y };
      }
      fineSlicesByIter.push(slicesTraj);

      // Sequential coarse predictor-corrector sweep
      var Unext = new Array(P + 1);
      var Gnext = new Array(P);
      Unext[0] = vecCopy(y0Vec);

      for (n = 0; n < P; n++) {
        var gNew = evalPropagator(coarseMethod, dtG, sliceTimes[n], sliceTimes[n + 1], Unext[n]);
        if (gNew.diverged) diverged = true;
        Gnext[n] = vecCopy(gNew.yEnd);
        var corr = new Array(dim);
        for (var j = 0; j < dim; j++) {
          corr[j] = Gnext[n][j] + Fcurr[n][j] - Gprev[n][j];
        }
        Unext[n + 1] = corr;
      }

      U = Unext;
      Gprev = Gnext;
      nodesByIter.push(formatNodes(U));
      errByIter.push(maxNodeError(U));
    }

    // 4. Theoretical parallel speedup S(k) = P / (k + P * c_G / c_F)
    var stageCostMap = { fe: 1, be: 2, cn: 2, rk2: 2, midpoint: 2, rk3: 3, ssprk3: 3, rk4: 4, sdirk2: 4, radau2: 6, gauss2: 6 };
    var cGPerStep = stageCostMap[String(coarseMethod).toLowerCase()] || 1;
    var cFPerStep = stageCostMap[String(fineMethod).toLowerCase()] || 4;
    var costRatio = typeof o.costRatio === 'number'
      ? o.costRatio
      : (coarseSubsteps * cGPerStep) / (fineSubsteps * cFPerStep);

    var speedupByIter = new Array(kMax + 1);
    for (var it = 0; it <= kMax; it++) {
      speedupByIter[it] = P / (it + P * costRatio);
    }

    return {
      P: P,
      kMax: kMax,
      t0: t0,
      tEnd: tEnd,
      dT: dT,
      sliceTimes: sliceTimes,
      fineRef: {
        t: fineRefT,
        y: fineRefY,
        nodes: formatNodes(fineRefNodes)
      },
      nodesByIter: nodesByIter,
      fineSlicesByIter: fineSlicesByIter,
      errByIter: errByIter,
      speedupByIter: speedupByIter,
      costRatio: costRatio,
      diverged: diverged
    };
  }

  // =========================================================================
  // Public API Export
  // =========================================================================

  return {
    // Module 1: Complex Arithmetic, Stability Functions & LMM Analysis
    cAdd: cAdd,
    cSub: cSub,
    cMul: cMul,
    cDiv: cDiv,
    cAbs: cAbs,
    cArg: cArg,
    cSqrt: cSqrt,
    cPow: cPow,
    cExp: cExp,
    rkStabilityFromTableau: rkStabilityFromTableau,
    stabilityFunction: stabilityFunction,
    stabilityGrid: stabilityGrid,
    lmmCoefficients: lmmCoefficients,
    lmmBoundaryLocus: lmmBoundaryLocus,
    lmmRoots: lmmRoots,
    bdfWedgeAngle: bdfWedgeAngle,
    verifyBdfAngle: verifyBdfAngle,

    // Module 2: General Vector ODE Integrators
    stepExplicitRK: stepExplicitRK,
    integrateODE: integrateODE,
    integrateAdaptiveRK45: integrateAdaptiveRK45,
    convergenceStudy: convergenceStudy,

    // Module 3: Canonical Test Systems & Geometric / Hamiltonian Integrators
    problems: problems,
    integrateHamiltonian: integrateHamiltonian,

    // Module 4: Second-Order Structural Dynamics
    newmarkAmplificationMatrix: newmarkAmplificationMatrix,
    hhtAlphaParams: hhtAlphaParams,
    generalizedAlphaParams: generalizedAlphaParams,
    integrateNewmark2DOF: integrateNewmark2DOF,

    // Module 5: Operator Splitting, IMEX, MOL, Von Neumann PDE & Parareal
    advectionDiffusionReaction1D: advectionDiffusionReaction1D,
    molEigenvalues: molEigenvalues,
    vonNeumannAnalysis: vonNeumannAnalysis,
    stepPDE1D: stepPDE1D,
    runParareal: runParareal,

    // Linear-algebra utilities exposed for diagnostics/testing
    solveLinearSystem: solveLinearSystem,
    solveTridiagonal: solveTridiagonal,
    solvePeriodicTridiagonal: solvePeriodicTridiagonal,

    // Exact method constants
    constants: {
      SDIRK2_GAMMA: SDIRK2_GAMMA,
      SDIRK3_GAMMA: SDIRK3_GAMMA,
      SDIRK3_TABLEAU: SDIRK3_TABLEAU,
      GAUSS2_TABLEAU: GAUSS2_TABLEAU,
      RADAU2_TABLEAU: RADAU2_TABLEAU
    }
  };
});
