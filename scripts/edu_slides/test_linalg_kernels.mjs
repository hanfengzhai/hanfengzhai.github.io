#!/usr/bin/env node
/**
 * test_linalg_kernels.mjs
 * Automated numerical accuracy & mathematical identity verification suite
 * for file/teaching/tools/linear-solvers/js/labs/linalg-kernels.js.
 *
 * Every test verifies real analytical/numerical identities (backward error,
 * orthogonality, inertia, fill-in, spectral radius, A-orthogonality,
 * monotonicity, mesh-independent convergence, complex eigenvalues) with
 * explicit double-precision tolerances.
 */

import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const require = createRequire(import.meta.url);
const kernelsPath = path.join(
  repoRoot,
  'file/teaching/tools/linear-solvers/js/labs/linalg-kernels.js'
);
const K = require(kernelsPath);

// ---------------------------------------------------------------------------
// Independent Verification Helpers
// ---------------------------------------------------------------------------

function eye(n) {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );
}

function matSub(A, B) {
  return A.map((row, i) => row.map((v, j) => v - B[i][j]));
}

function vecSub(x, y) {
  return x.map((v, i) => v - y[i]);
}

function permuteRows(A, P) {
  return P.map((rowIdx) => A[rowIdx].slice());
}

function diagMat(d) {
  const n = d.length;
  const D = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) D[i][i] = d[i];
  return D;
}

function isValidPermutation(perm, n) {
  if (!Array.isArray(perm) || perm.length !== n) return false;
  const seen = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const v = perm[i];
    if (!Number.isInteger(v) || v < 0 || v >= n || seen[v]) return false;
    seen[v] = 1;
  }
  return true;
}

function maxLowerAboveDiag(L) {
  let mx = 0;
  for (let i = 0; i < L.length; i++) {
    for (let j = i + 1; j < L[i].length; j++) {
      mx = Math.max(mx, Math.abs(L[i][j]));
    }
  }
  return mx;
}

function maxUpperBelowDiag(U) {
  let mx = 0;
  for (let i = 0; i < U.length; i++) {
    for (let j = 0; j < Math.min(i, U[i].length); j++) {
      mx = Math.max(mx, Math.abs(U[i][j]));
    }
  }
  return mx;
}

function denseFromCOO(coo) {
  const A = Array.from({ length: coo.n }, () => new Array(coo.m).fill(0));
  for (let k = 0; k < coo.nnz; k++) {
    A[coo.rowIdx[k]][coo.colIdx[k]] += coo.val[k];
  }
  return A;
}

function denseFromCSC(csc) {
  const A = Array.from({ length: csc.n }, () => new Array(csc.m).fill(0));
  for (let j = 0; j < csc.m; j++) {
    for (let p = csc.colPtr[j]; p < csc.colPtr[j + 1]; p++) {
      A[csc.rowIdx[p]][j] += csc.val[p];
    }
  }
  return A;
}

function denseFromBSR(bsr) {
  const A = Array.from({ length: bsr.n }, () => new Array(bsr.m).fill(0));
  const bs = bsr.blockSize;
  for (let bi = 0; bi < bsr.nBlocks; bi++) {
    for (let p = bsr.blockRowPtr[bi]; p < bsr.blockRowPtr[bi + 1]; p++) {
      const bj = bsr.blockColIdx[p];
      const blk = bsr.blocks[p];
      for (let r = 0; r < bs; r++) {
        const row = bi * bs + r;
        if (row >= bsr.n) continue;
        for (let c = 0; c < bs; c++) {
          const col = bj * bs + c;
          if (col >= bsr.m) continue;
          A[row][col] += blk[r][c];
        }
      }
    }
  }
  return A;
}

function matchComplexSetsMaxDist(computed, exact) {
  if (computed.length !== exact.length) {
    return Infinity;
  }
  const used = new Array(exact.length).fill(false);
  let maxDist = 0;
  for (const c of computed) {
    let bestD = Infinity;
    let bestIdx = -1;
    for (let j = 0; j < exact.length; j++) {
      if (used[j]) continue;
      const d = Math.hypot(c.re - exact[j].re, c.im - exact[j].im);
      if (d < bestD) {
        bestD = d;
        bestIdx = j;
      }
    }
    used[bestIdx] = true;
    if (bestD > maxDist) maxDist = bestD;
  }
  return maxDist;
}

// ---------------------------------------------------------------------------
// Minimal Assertion & Reporting Harness
// ---------------------------------------------------------------------------

const results = [];

function assert(cond, message) {
  if (!cond) {
    throw new Error(message);
  }
}

function runTest(name, fn) {
  try {
    const metric = fn();
    results.push({ name, passed: true, detail: metric || 'ok' });
    console.log(`  [PASS] ${name}${metric ? ' :: ' + metric : ''}`);
  } catch (err) {
    results.push({ name, passed: false, detail: err.message });
    console.log(`  [FAIL] ${name} :: ${err.message}`);
  }
}

console.log('='.repeat(78));
console.log('LINEAR SOLVERS NUMERICAL KERNEL VERIFICATION SUITE');
console.log(`Target: ${path.relative(repoRoot, kernelsPath)}`);
console.log('='.repeat(78));

// ---------------------------------------------------------------------------
// 1. Dense Basics
// ---------------------------------------------------------------------------

runTest('1. Dense basics (dot, norm2, matMul, residualNorm)', () => {
  const d = K.dot([1, -2, 3, 4], [5, 6, -7, 8]);
  assert(Math.abs(d - 4) < 1e-14, `dot expected 4, got ${d}`);

  const n2 = K.norm2([3, 4]);
  assert(Math.abs(n2 - 5) < 1e-14, `norm2([3,4]) expected 5, got ${n2}`);

  // Overflow-resistant scaling check
  const nBig = K.norm2([3e200, 4e200]);
  const relBig = Math.abs(nBig - 5e200) / 5e200;
  assert(Number.isFinite(nBig) && relBig < 1e-14, `overflow-safe norm2 rel err=${relBig}`);

  const A = [
    [1, 2, -1],
    [0, 3, 4]
  ];
  const B = [
    [2, 1],
    [-1, 0],
    [3, 5]
  ];
  const C = K.matMul(A, B);
  const CExact = [
    [-3, -4],
    [9, 20]
  ];
  const mmErr = K.frobeniusNorm(matSub(C, CExact));
  assert(mmErr < 1e-14, `matMul err=${mmErr}`);

  const A3 = [
    [4, -1, 2],
    [1, 5, -2],
    [-2, 1, 6]
  ];
  const xTrue = [1.5, -2.0, 0.75];
  const b = K.matVec(A3, xTrue);
  const rnExact = K.residualNorm(A3, xTrue, b);
  assert(rnExact.rel < 1e-15 && rnExact.abs < 1e-14, `exact residual=${rnExact.rel}`);

  const xPert = [1.5 + 1e-4, -2.0, 0.75];
  const rnPert = K.residualNorm(A3, xPert, b);
  assert(rnPert.abs > 1e-5 && rnPert.rel > 1e-6, `perturbed residual=${rnPert.rel}`);

  return `dot=4, norm2_scale_err=${relBig.toExponential(1)}, matMul_err=${mmErr.toExponential(1)}, res_exact=${rnExact.rel.toExponential(1)}`;
});

// ---------------------------------------------------------------------------
// 2. LU Factorization & Pivoting
// ---------------------------------------------------------------------------

runTest('2a. LU with partial pivoting (||PA - LU||/||A||, ||Ax - b||/||b||)', () => {
  const A = [
    [2, 1, -1, 3, 0],
    [-3, -1, 2, -1, 4],
    [-2, 1, 2, 0, -2],
    [1, 4, -3, 5, 1],
    [3, -2, 1, -2, 6]
  ];
  const xTrue = [1, -2, 3, -0.5, 2.25];
  const b = K.matVec(A, xTrue);

  const fac = K.luFactorSteps(A, { pivot: true });
  assert(!fac.breakdown, 'LU with pivoting unexpectedly broke down');
  assert(maxLowerAboveDiag(fac.L) === 0, 'L is not lower triangular');
  assert(maxUpperBelowDiag(fac.U) === 0, 'U is not upper triangular');

  let maxL = 0;
  for (let i = 0; i < A.length; i++) {
    assert(Math.abs(fac.L[i][i] - 1) < 1e-15, `L[${i}][${i}] != 1`);
    for (let j = 0; j < i; j++) maxL = Math.max(maxL, Math.abs(fac.L[i][j]));
  }
  assert(maxL <= 1 + 1e-14, `partial pivoting |L_ij| bound violated: max=${maxL}`);

  const PA = permuteRows(A, fac.P);
  const LU = K.matMul(fac.L, fac.U);
  const factErr = K.frobeniusNorm(matSub(PA, LU)) / K.frobeniusNorm(A);
  assert(factErr < 1e-12, `||PA-LU||/||A|| = ${factErr} >= 1e-12`);
  assert(fac.backwardError < 1e-12, `reported backwardError = ${fac.backwardError}`);

  const x = K.luSolve(fac.L, fac.U, fac.P, b);
  const res = K.residualNorm(A, x, b);
  const xErr = K.norm2(vecSub(x, xTrue)) / K.norm2(xTrue);
  assert(res.rel < 1e-12, `||Ax-b||/||b|| = ${res.rel} >= 1e-12`);
  assert(xErr < 1e-12, `relative solution error = ${xErr}`);

  return `||PA-LU||/||A||=${factErr.toExponential(2)}, ||Ax-b||/||b||=${res.rel.toExponential(2)}, max|L_ij|=${maxL.toFixed(3)}`;
});

runTest('2b. LU pivoting growth factor comparison on tiny pivot (eps = 1e-6)', () => {
  const eps = 1e-6;
  const A = [
    [eps, 1.0, 2.0],
    [1.0, 1.0, 1.0],
    [2.0, 1.0, -1.0]
  ];
  const xTrue = [1.0, 2.0, -1.0];
  const b = K.matVec(A, xTrue);

  const noPiv = K.luFactorSteps(A, { pivot: false });
  const withPiv = K.luFactorSteps(A, { pivot: true });

  assert(!noPiv.breakdown && !withPiv.breakdown, 'unexpected breakdown on eps=1e-6');
  assert(noPiv.growthFactor > 1e4, `no-pivot growthFactor expected > 1e4, got ${noPiv.growthFactor}`);
  assert(withPiv.growthFactor < 10, `pivot growthFactor expected O(1) < 10, got ${withPiv.growthFactor}`);

  const PA = permuteRows(A, withPiv.P);
  const pivErr = K.frobeniusNorm(matSub(PA, K.matMul(withPiv.L, withPiv.U))) / K.frobeniusNorm(A);
  const xPiv = K.luSolve(withPiv.L, withPiv.U, withPiv.P, b);
  const resPiv = K.residualNorm(A, xPiv, b).rel;
  assert(pivErr < 1e-12 && resPiv < 1e-12, `pivoted accuracy failed: fact=${pivErr}, res=${resPiv}`);

  // Exact zero pivot breakdown check
  const zeroPiv = K.luFactorSteps([[0, 1], [1, 1]], { pivot: false });
  assert(zeroPiv.breakdown === true && zeroPiv.breakdownStep === 0, 'zero-pivot breakdown not detected');

  return `growth(no-piv)=${noPiv.growthFactor.toExponential(2)} vs growth(piv)=${withPiv.growthFactor.toFixed(2)}, res=${resPiv.toExponential(2)}`;
});

// ---------------------------------------------------------------------------
// 3. Cholesky & LDL^T
// ---------------------------------------------------------------------------

runTest('3. Cholesky (SPD exact + non-SPD failIndex) & LDL^T inertia', () => {
  // 5x5 SPD matrix A = B^T B + 2 I
  const B = [
    [2, -1, 0, 1, 0],
    [0, 3, -1, 0, 1],
    [1, 0, 2, -1, 1],
    [-1, 1, 0, 3, -1],
    [0, -1, 1, 1, 2]
  ];
  const BtB = K.matMul(K.transpose(B), B);
  const ASpd = BtB.map((row, i) => row.map((v, j) => v + (i === j ? 2 : 0)));
  const xTrue = [1, -0.5, 2, -1.5, 0.25];
  const b = K.matVec(ASpd, xTrue);

  const chol = K.choleskyFactor(ASpd);
  assert(chol.spd === true && chol.failIndex === -1, 'SPD matrix failed Cholesky');
  assert(maxLowerAboveDiag(chol.L) === 0, 'Cholesky L not lower triangular');

  const cholErr = K.frobeniusNorm(matSub(ASpd, K.matMul(chol.L, K.transpose(chol.L)))) / K.frobeniusNorm(ASpd);
  assert(cholErr < 1e-12, `||A - LL^T||/||A|| = ${cholErr}`);

  const xChol = K.choleskySolve(chol.L, b);
  const resChol = K.residualNorm(ASpd, xChol, b).rel;
  assert(resChol < 1e-12, `Cholesky solve rel residual = ${resChol}`);

  // Non-SPD matrix: leading 2x2 is SPD (pivots 4 and 1), pivot at index 2 is 0.5 - 1 = -0.5
  const AIndef = [
    [4, 2, 0, 0],
    [2, 2, 1, 0],
    [0, 1, 0.5, 0],
    [0, 0, 0, -3]
  ];
  const cholBad = K.choleskyFactor(AIndef);
  assert(cholBad.spd === false, 'Indefinite matrix falsely reported spd=true');
  assert(cholBad.failIndex === 2, `Expected failIndex=2, got ${cholBad.failIndex}`);
  assert(cholBad.failPivotVal < 0, `Expected negative failPivotVal, got ${cholBad.failPivotVal}`);

  // LDL^T on AIndef: exact pivots D = [4, 1, -0.5, -3] -> inertia (2, 0, 2)
  const ldlt = K.ldltFactor(AIndef);
  assert(!ldlt.breakdown, 'LDL^T broke down unexpectedly on nonsingular indefinite matrix');
  assert(
    ldlt.inertia.pos === 2 && ldlt.inertia.zero === 0 && ldlt.inertia.neg === 2,
    `Expected inertia (2,0,2), got (${ldlt.inertia.pos},${ldlt.inertia.zero},${ldlt.inertia.neg})`
  );
  const recon = K.matMul(K.matMul(ldlt.L, diagMat(ldlt.D)), K.transpose(ldlt.L));
  const ldltErr = K.frobeniusNorm(matSub(AIndef, recon)) / K.frobeniusNorm(AIndef);
  assert(ldltErr < 1e-12, `||A - LDL^T||/||A|| = ${ldltErr}`);

  // Rank-deficient decoupled zero pivot -> inertia (1, 1, 1)
  const ASemi = [
    [3, 0, 0],
    [0, 0, 0],
    [0, 0, -2]
  ];
  const ldltZ = K.ldltFactor(ASemi);
  assert(
    !ldltZ.breakdown && ldltZ.inertia.pos === 1 && ldltZ.inertia.zero === 1 && ldltZ.inertia.neg === 1,
    `Expected inertia (1,1,1), got (${ldltZ.inertia.pos},${ldltZ.inertia.zero},${ldltZ.inertia.neg})`
  );

  return `||A-LL^T||/||A||=${cholErr.toExponential(2)}, solve_res=${resChol.toExponential(2)}, failIdx=${cholBad.failIndex}, ||A-LDL^T||/||A||=${ldltErr.toExponential(2)}`;
});

// ---------------------------------------------------------------------------
// 4. QR Factorizations (Householder, Givens, CGS, MGS)
// ---------------------------------------------------------------------------

runTest('4. QR (Householder, Givens, CGS, MGS) on ill-conditioned 8x8 (kappa = 1e7)', () => {
  const A = K.buildIllConditionedMatrix(8, 7);
  const normA = K.frobeniusNorm(A);
  const I8 = eye(8);

  const hh = K.qrHouseholder(A);
  const giv = K.qrGivens(A);
  const cgs = K.qrGramSchmidt(A, false);
  const mgs = K.qrGramSchmidt(A, true);

  const checkFact = (res, label) => {
    const fErr = K.frobeniusNorm(matSub(A, K.matMul(res.Q, res.R))) / normA;
    const oErr = K.frobeniusNorm(matSub(K.matMul(K.transpose(res.Q), res.Q), I8));
    assert(fErr < 1e-12, `${label} ||A-QR||/||A|| = ${fErr} >= 1e-12`);
    assert(maxUpperBelowDiag(res.R) < 1e-12, `${label} R not upper triangular`);
    return { fErr, oErr };
  };

  const hhM = checkFact(hh, 'Householder');
  const givM = checkFact(giv, 'Givens');
  const cgsM = checkFact(cgs, 'CGS');
  const mgsM = checkFact(mgs, 'MGS');

  assert(hhM.oErr < 1e-12, `Householder ||Q^TQ-I|| = ${hhM.oErr} >= 1e-12`);
  assert(givM.oErr < 1e-12, `Givens ||Q^TQ-I|| = ${givM.oErr} >= 1e-12`);
  assert(
    mgsM.oErr < cgsM.oErr,
    `Expected MGS ortho (${mgsM.oErr}) < CGS ortho (${cgsM.oErr})`
  );

  // Rectangular tall matrix check (10x5)
  const ARect = Array.from({ length: 10 }, (_, i) =>
    Array.from({ length: 5 }, (_, j) => Math.sin((i + 1) * (j + 1) * 0.7) + (i === j ? 2 : 0))
  );
  const hhR = K.qrHouseholder(ARect);
  const givR = K.qrGivens(ARect);
  const rectErrHH = K.frobeniusNorm(matSub(ARect, K.matMul(hhR.Q, hhR.R))) / K.frobeniusNorm(ARect);
  const rectErrG = K.frobeniusNorm(matSub(ARect, K.matMul(givR.Q, givR.R))) / K.frobeniusNorm(ARect);
  assert(rectErrHH < 1e-12 && rectErrG < 1e-12, `rectangular QR failed: hh=${rectErrHH}, giv=${rectErrG}`);

  return `ortho: HH=${hhM.oErr.toExponential(1)}, Giv=${givM.oErr.toExponential(1)}, MGS=${mgsM.oErr.toExponential(1)} < CGS=${cgsM.oErr.toExponential(1)}`;
});

// ---------------------------------------------------------------------------
// 5. SVD 2x2
// ---------------------------------------------------------------------------

runTest('5. svd2x2 exact reconstruction, orthogonality & condition number', () => {
  const cases = [
    { name: 'general', A: [[3, 1], [-1, 2]] },
    { name: 'neg-det', A: [[1, 3], [4, 2]] },
    { name: 'ill-cond', A: [[1, 1], [1, 1 + 1e-7]] },
    { name: 'rank-1', A: [[3, 6], [2, 4]] }
  ];
  const I2 = eye(2);
  let maxRecon = 0;

  for (const tc of cases) {
    const svd = K.svd2x2(tc.A);
    assert(svd.S[0] >= svd.S[1] && svd.S[1] >= 0, `${tc.name}: S not sorted non-negative: ${svd.S}`);
    const uErr = K.frobeniusNorm(matSub(K.matMul(K.transpose(svd.U), svd.U), I2));
    const vErr = K.frobeniusNorm(matSub(K.matMul(K.transpose(svd.V), svd.V), I2));
    assert(uErr < 1e-12 && vErr < 1e-12, `${tc.name}: U/V ortho err u=${uErr}, v=${vErr}`);

    const recon = K.matMul(K.matMul(svd.U, diagMat(svd.S)), K.transpose(svd.V));
    const rErr = K.frobeniusNorm(matSub(tc.A, recon));
    maxRecon = Math.max(maxRecon, rErr);
    assert(rErr < 1e-12, `${tc.name}: ||A - U S V^T||_F = ${rErr}`);

    const expectedKappa = svd.S[0] / Math.max(svd.S[1], 1e-15);
    const kRel = Math.abs(svd.kappa - expectedKappa) / expectedKappa;
    assert(kRel < 1e-12, `${tc.name}: kappa mismatch ${svd.kappa} vs ${expectedKappa}`);
  }

  // Exact check on ill-conditioned [[1,1],[1,1+1e-7]]: det = 1e-7, s1 ~ 2, s2 ~ 5e-8, kappa ~ 4e7
  const ill = K.svd2x2([[1, 1], [1, 1 + 1e-7]]);
  assert(Math.abs(ill.kappa - 4e7) / 4e7 < 1e-5, `ill-cond kappa expected ~4e7, got ${ill.kappa}`);

  return `max||A-USV^T||_F=${maxRecon.toExponential(2)}, ill_kappa=${ill.kappa.toExponential(3)}`;
});

// ---------------------------------------------------------------------------
// 6. Sparse Formats & SpMV
// ---------------------------------------------------------------------------

runTest('6. Sparse formats (COO, CSR, CSC, BSR) & csrMatVec vs dense matVec', () => {
  const A = [
    [4, -1, 0, 0, 2, 0],
    [-1, 5, 0, 0, 0, 1],
    [0, 0, 6, -2, 0, 0],
    [0, 0, -2, 7, -1, 0],
    [2, 0, 0, -1, 8, -3],
    [0, 1, 0, 0, -3, 9]
  ];
  const x = [1.2, -0.7, 2.3, -1.5, 0.4, 3.1];

  const coo = K.denseToCOO(A, 0);
  const csr = K.denseToCSR(A, 0);
  const csc = K.denseToCSC(A, 0);
  const bsr = K.denseToBSR(A, 2, 0);

  assert(coo.nnz === csr.nnz && csr.nnz === csc.nnz, `nnz mismatch: ${coo.nnz}/${csr.nnz}/${csc.nnz}`);

  const eCOO = K.frobeniusNorm(matSub(A, denseFromCOO(coo)));
  const eCSR = K.frobeniusNorm(matSub(A, K.csrToDense(csr)));
  const eCSC = K.frobeniusNorm(matSub(A, denseFromCSC(csc)));
  const eBSR = K.frobeniusNorm(matSub(A, denseFromBSR(bsr)));
  assert(
    eCOO < 1e-14 && eCSR < 1e-14 && eCSC < 1e-14 && eBSR < 1e-14,
    `format reconstruction err COO=${eCOO}, CSR=${eCSR}, CSC=${eCSC}, BSR=${eBSR}`
  );

  const yDense = K.matVec(A, x);
  const yCSR = K.csrMatVec(csr, x);
  const mvErr = K.norm2(vecSub(yCSR, yDense));
  assert(mvErr < 1e-13, `||csrMatVec - matVec||_2 = ${mvErr}`);

  return `nnz=${csr.nnz}, bsrBlocks=${bsr.nnzBlocks}, ||y_csr - y_dense||=${mvErr.toExponential(1)}`;
});

// ---------------------------------------------------------------------------
// 7. Graphs, Symbolic Elimination & Reorderings
// ---------------------------------------------------------------------------

runTest('7. Arrow & 9x9 Grid fill-in and reorderings (Natural, RCM, MinDegree, ND)', () => {
  // Arrow graph: hub-first fills completely; hub-last has zero fill
  const arrowFirst = K.buildArrowGraph(12, { hub: 0 });
  const arrowLast = K.buildArrowGraph(12, { hub: 'last' });
  const symFirst = K.symbolicElimination(arrowFirst, K.orderNatural(12));
  const symLast = K.symbolicElimination(arrowLast, K.orderNatural(12));
  assert(symFirst.fillEdges.length === 55, `Arrow hub-first expected 55 fill edges, got ${symFirst.fillEdges.length}`);
  assert(symLast.fillEdges.length === 0, `Arrow hub-last expected 0 fill edges, got ${symLast.fillEdges.length}`);

  // MinDegree on hub-first arrow must eliminate leaves first -> 0 fill
  const permArrowMD = K.orderMinDegree(arrowFirst);
  assert(isValidPermutation(permArrowMD, 12), 'Arrow MinDegree not a valid permutation');
  const symArrowMD = K.symbolicElimination(arrowFirst, permArrowMD);
  assert(symArrowMD.fillEdges.length === 0, `Arrow MinDegree expected 0 fill, got ${symArrowMD.fillEdges.length}`);

  // 9x9 5-point grid (N = 81)
  const grid = K.buildGrid2DGraph(9, 9, 5);
  const N = 81;
  const pNat = K.orderNatural(N);
  const pRCM = K.orderRCM(grid);
  const pMD = K.orderMinDegree(grid);
  const pND = K.orderNestedDissection2D(9, 9);

  assert(isValidPermutation(pNat, N), 'Natural permutation invalid');
  assert(isValidPermutation(pRCM, N), 'RCM permutation invalid');
  assert(isValidPermutation(pMD, N), 'MinDegree permutation invalid');
  assert(isValidPermutation(pND, N), 'NestedDissection2D permutation invalid');

  const sNat = K.symbolicElimination(grid, pNat);
  const sRCM = K.symbolicElimination(grid, pRCM);
  const sMD = K.symbolicElimination(grid, pMD);
  const sND = K.symbolicElimination(grid, pND);

  // On a 9x9 5-point grid, verify RCM bandwidth & profile vs Natural, plus bandwidth reduction on a scrambled 9x9 grid
  // and on a 9x9 9-point grid where Natural bandwidth is 10
  const grid9pt = K.buildGrid2DGraph(9, 9, 9);
  const sNat9pt = K.symbolicElimination(grid9pt, pNat);
  // Scrambled 9x9 5-point graph to verify RCM dramatically shrinks bandwidth
  const scrambledPerm = Array.from({ length: N }, (_, i) => (i * 29 + 7) % N);
  const sScram = K.symbolicElimination(grid, scrambledPerm);
  assert(
    sRCM.bandwidth <= sNat.bandwidth && sRCM.profile < sNat.profile,
    `9x9 5pt RCM bw=${sRCM.bandwidth} (nat=${sNat.bandwidth}), profile=${sRCM.profile} (nat=${sNat.profile})`
  );
  assert(
    sRCM.bandwidth < sScram.bandwidth,
    `9x9 RCM bw=${sRCM.bandwidth} not < scrambled bw=${sScram.bandwidth}`
  );
  // Also check 12x6 rectangular grid where Natural bandwidth is 12 and RCM is <= 7
  const rectGrid = K.buildGrid2DGraph(12, 6, 5);
  const sRectNat = K.symbolicElimination(rectGrid, K.orderNatural(72));
  const sRectRCM = K.symbolicElimination(rectGrid, K.orderRCM(rectGrid));
  assert(
    sRectRCM.bandwidth < sRectNat.bandwidth,
    `12x6 RCM bw=${sRectRCM.bandwidth} not < Natural bw=${sRectNat.bandwidth}`
  );

  // MinDegree & Nested Dissection strictly beat Natural nnzL on 9x9 grid
  assert(sMD.nnzL < sNat.nnzL, `9x9 MinDegree nnzL=${sMD.nnzL} not < Natural nnzL=${sNat.nnzL}`);
  assert(sND.nnzL < sNat.nnzL, `9x9 ND nnzL=${sND.nnzL} not < Natural nnzL=${sNat.nnzL}`);

  return `arrowFill=${symFirst.fillEdges.length}->${symLast.fillEdges.length}; 9x9 nnzL: Nat=${sNat.nnzL}, RCM=${sRCM.nnzL}(bw=${sRCM.bandwidth},prof=${sRCM.profile}<${sNat.profile}), MD=${sMD.nnzL}, ND=${sND.nnzL}; 12x6 bw: Nat=${sRectNat.bandwidth}->RCM=${sRectRCM.bandwidth} (9ptNatBw=${sNat9pt.bandwidth})`;
});

// ---------------------------------------------------------------------------
// 8. 1D Poisson & Stationary Smoothers
// ---------------------------------------------------------------------------

runTest('8. Stationary smoothers (Jacobi, GS, SOR) & Fourier high-freq damping', () => {
  const n = 25;
  const prob = K.buildPoisson1D(n);
  const rJac = K.poisson1DSpectralRadius(n, 'jacobi');
  const rGS = K.poisson1DSpectralRadius(n, 'gs');
  const rSOR = K.poisson1DSpectralRadius(n, 'sor');

  assert(Math.abs(rGS.rho - rJac.rho * rJac.rho) < 1e-14, 'rho_GS != rho_Jac^2');
  assert(Math.abs(rSOR.rho - (rSOR.omegaOpt - 1)) < 1e-14, 'rho_SOR != omega_opt - 1');
  assert(rSOR.rho < rGS.rho && rGS.rho < rJac.rho && rJac.rho < 1, 'spectral radius ordering failed');

  const solJac = K.solveStationary(prob.csr, prob.b, { method: 'jacobi', maxIter: 4000, tol: 1e-8 });
  const solGS = K.solveStationary(prob.csr, prob.b, { method: 'gs', maxIter: 4000, tol: 1e-8 });
  const solSOR = K.solveStationary(prob.csr, prob.b, {
    method: 'sor',
    omega: rSOR.omegaOpt,
    maxIter: 4000,
    tol: 1e-8
  });

  assert(solJac.converged && solGS.converged && solSOR.converged, 'stationary solver failed to converge');
  assert(
    solSOR.iterations < solGS.iterations && solGS.iterations < solJac.iterations,
    `Expected SOR(${solSOR.iterations}) < GS(${solGS.iterations}) < Jacobi(${solJac.iterations})`
  );

  // High-frequency mode damps much faster than mode 1 under damped Jacobi (omega = 2/3)
  const zerosB = new Array(n).fill(0);
  const mode1 = Array.from({ length: n }, (_, i) => Math.sin((1 * Math.PI * (i + 1)) / (n + 1)));
  const modeHi = Array.from({ length: n }, (_, i) => Math.sin((19 * Math.PI * (i + 1)) / (n + 1)));
  const s1 = K.solveStationary(prob.csr, zerosB, { method: 'jacobi', omega: 2 / 3, x0: mode1, maxIter: 5, tol: 0 });
  const sHi = K.solveStationary(prob.csr, zerosB, { method: 'jacobi', omega: 2 / 3, x0: modeHi, maxIter: 5, tol: 0 });
  const damp1 = K.norm2(s1.x) / K.norm2(mode1);
  const dampHi = K.norm2(sHi.x) / K.norm2(modeHi);
  const exactDampHi = Math.pow(Math.abs(1 - (2 / 3) * (1 - Math.cos((19 * Math.PI) / (n + 1)))), 5);
  assert(dampHi < damp1, `High-freq damping (${dampHi}) not faster than mode 1 (${damp1})`);
  assert(Math.abs(dampHi - exactDampHi) < 1e-12, `Fourier damping mismatch: ${dampHi} vs ${exactDampHi}`);

  return `iters: SOR=${solSOR.iterations} < GS=${solGS.iterations} < Jac=${solJac.iterations}; 5-step damp(k=19)=${dampHi.toExponential(2)} < damp(k=1)=${damp1.toFixed(3)}`;
});

// ---------------------------------------------------------------------------
// 9. Conjugate Gradient vs Steepest Descent
// ---------------------------------------------------------------------------

runTest('9. CG vs Steepest Descent (2x2 exact, A-orthogonality, n=25 SPD, indefinite fail)', () => {
  // 2x2 SPD with condition number 20
  const A2 = [
    [10.5, 9.5],
    [9.5, 10.5]
  ];
  const xTrue2 = [2.0, -1.0];
  const b2 = K.matVec(A2, xTrue2);

  const cg2 = K.solveCG(A2, b2, { tol: 1e-12, maxIter: 10, recordIterates: true });
  const sd2 = K.solveSteepestDescent(A2, b2, { tol: 1e-12, maxIter: 500, recordIterates: true });
  assert(cg2.converged && cg2.iterations <= 2, `2x2 CG expected <=2 iters, got ${cg2.iterations} (conv=${cg2.converged})`);
  assert(cg2.aOrthoMax < 1e-11, `2x2 CG aOrthoMax = ${cg2.aOrthoMax}`);
  assert(sd2.converged && cg2.iterations < sd2.iterations, `CG (${cg2.iterations}) should beat SD (${sd2.iterations})`);

  // Well-conditioned n=10 SPD for full A-orthogonality check
  const diag10 = K.buildDiagonalSpectrum([1, 1.5, 2.2, 3.1, 4.0, 5.2, 6.5, 7.8, 9.0, 10.0]);
  const cg10 = K.solveCG(diag10.csr, diag10.b, { tol: 1e-11, maxIter: 20 });
  assert(cg10.converged && cg10.aOrthoMax < 1e-11, `n=10 SPD CG aOrthoMax=${cg10.aOrthoMax}`);

  // n=25 1D Poisson SPD
  const p25 = K.buildPoisson1D(25);
  const cg25 = K.solveCG(p25.csr, p25.b, { tol: 1e-10, maxIter: 50, xTrue: p25.xTrue });
  const sd25 = K.solveSteepestDescent(p25.csr, p25.b, { tol: 1e-10, maxIter: 1500 });
  const cg25Res = K.residualNorm(p25.csr, cg25.x, p25.b).rel;
  assert(cg25.converged && cg25Res < 1e-9, `n=25 CG failed: conv=${cg25.converged}, res=${cg25Res}`);
  assert(cg25.aOrthoMax < 1e-11, `n=25 CG aOrthoMax = ${cg25.aOrthoMax}`);
  assert(cg25.iterations < sd25.iterations, `n=25 CG (${cg25.iterations}) did not beat SD (${sd25.iterations})`);

  // Indefinite saddle-point system must NOT falsely converge under CG
  const sp = K.buildSaddlePoint(12, 4);
  const cgIndef = K.solveCG(sp.csr, sp.b, { tol: 1e-8, maxIter: 60 });
  assert(cgIndef.converged === false, `CG falsely converged on indefinite saddle point (${cgIndef.reason})`);

  return `2x2 CG=${cg2.iterations} vs SD=${sd2.iterations}; n=25 CG=${cg25.iterations} (res=${cg25Res.toExponential(1)}, A-ortho=${cg25.aOrthoMax.toExponential(1)}); indef=${cgIndef.reason}`;
});

// ---------------------------------------------------------------------------
// 10. GMRES, MINRES, BiCGSTAB on Conv-Diff & Saddle-Point
// ---------------------------------------------------------------------------

runTest('10. GMRES, MINRES, BiCGSTAB on ConvDiff2D(6,6,20) & SaddlePoint(12,4)', () => {
  const cd = K.buildConvDiff2D(6, 6, 20);
  const gmresCD = K.solveGMRES(cd.csr, cd.b, { restart: 36, maxIter: 36, tol: 1e-10 });
  assert(gmresCD.converged, `Full GMRES failed on ConvDiff: ${gmresCD.reason}`);
  const gmresCDTrue = K.residualNorm(cd.csr, gmresCD.x, cd.b).rel;
  assert(gmresCDTrue < 1e-8, `GMRES ConvDiff true res=${gmresCDTrue}`);

  // Full GMRES residuals must be monotonically non-increasing
  let maxIncrease = 0;
  for (let k = 1; k < gmresCD.residuals.length; k++) {
    const inc = gmresCD.residuals[k] - gmresCD.residuals[k - 1];
    if (inc > maxIncrease) maxIncrease = inc;
  }
  assert(maxIncrease <= 1e-12, `Full GMRES residual increased by ${maxIncrease}`);

  const bicgCD = K.solveBiCGSTAB(cd.csr, cd.b, { maxIter: 150, tol: 1e-10 });
  assert(bicgCD.converged, `BiCGSTAB failed on ConvDiff: ${bicgCD.reason}`);
  const bicgCDTrue = K.residualNorm(cd.csr, bicgCD.x, cd.b).rel;
  assert(bicgCDTrue < 1e-8, `BiCGSTAB ConvDiff true res=${bicgCDTrue}`);

  // Symmetric indefinite saddle-point
  const sp = K.buildSaddlePoint(12, 4);
  const minresSP = K.solveMINRES(sp.csr, sp.b, { maxIter: 60, tol: 1e-10 });
  assert(minresSP.converged, `MINRES failed on SaddlePoint: ${minresSP.reason}`);
  const minresSPTrue = K.residualNorm(sp.csr, minresSP.x, sp.b).rel;
  assert(minresSPTrue < 1e-8, `MINRES SaddlePoint true res=${minresSPTrue}`);

  const gmresSP = K.solveGMRES(sp.csr, sp.b, { restart: 16, maxIter: 16, tol: 1e-10 });
  assert(gmresSP.converged, `GMRES failed on SaddlePoint: ${gmresSP.reason}`);
  const gmresSPTrue = K.residualNorm(sp.csr, gmresSP.x, sp.b).rel;
  assert(gmresSPTrue < 1e-8, `GMRES SaddlePoint true res=${gmresSPTrue}`);
  for (let k = 1; k < gmresSP.residuals.length; k++) {
    assert(
      gmresSP.residuals[k] <= gmresSP.residuals[k - 1] + 1e-12,
      `SaddlePoint full GMRES residual increased at k=${k}`
    );
  }

  return `ConvDiff: GMRES=${gmresCD.iterations}it(${gmresCDTrue.toExponential(1)}), BiCG=${bicgCD.iterations}it(${bicgCDTrue.toExponential(1)}); Saddle: MINRES=${minresSP.iterations}it(${minresSPTrue.toExponential(1)}), GMRES=${gmresSP.iterations}it(${gmresSPTrue.toExponential(1)})`;
});

// ---------------------------------------------------------------------------
// 11. Preconditioners: Jacobi, SSOR, ILU(k), Two-Level MG, Additive Schwarz
// ---------------------------------------------------------------------------

runTest('11a. Jacobi, SSOR & ILU(0, 1, 2, exact) acceleration', () => {
  // Jacobi & SSOR with CG on 2D SPD Poisson (8x8)
  const spd2d = K.buildConvDiff2D(8, 8, 0);
  const jacPC = K.buildJacobiPC(spd2d.csr);
  const ssorPC = K.buildSSORPC(spd2d.csr, 1.25);

  const cgNone = K.solveCG(spd2d.csr, spd2d.b, { tol: 1e-9, maxIter: 200 });
  const cgJac = K.solveCG(spd2d.csr, spd2d.b, { tol: 1e-9, maxIter: 200, precond: jacPC });
  const cgSSOR = K.solveCG(spd2d.csr, spd2d.b, { tol: 1e-9, maxIter: 200, precond: ssorPC });
  assert(cgNone.converged && cgJac.converged && cgSSOR.converged, 'SPD PCG failed');
  assert(cgSSOR.iterations < cgNone.iterations, `SSOR(${cgSSOR.iterations}) did not beat unprec(${cgNone.iterations})`);

  // ILU(0, 1, 2, exact) on nonsymmetric 2D Conv-Diff (8x8, Pe=20)
  const cd8 = K.buildConvDiff2D(8, 8, 20);
  const ilu0 = K.buildILUk(cd8.csr, 0);
  const ilu1 = K.buildILUk(cd8.csr, 1);
  const ilu2 = K.buildILUk(cd8.csr, 2);
  const iluEx = K.buildILUk(cd8.csr, 'exact');

  assert(!ilu0.breakdown && !ilu1.breakdown && !ilu2.breakdown && !iluEx.breakdown, 'ILU breakdown');
  assert(
    ilu0.nnzFactor <= ilu1.nnzFactor &&
      ilu1.nnzFactor <= ilu2.nnzFactor &&
      ilu2.nnzFactor <= iluEx.nnzFactor,
    `ILU nnzFactor not monotone: ${ilu0.nnzFactor}, ${ilu1.nnzFactor}, ${ilu2.nnzFactor}, ${iluEx.nnzFactor}`
  );

  const gNone = K.solveGMRES(cd8.csr, cd8.b, { restart: 64, maxIter: 64, tol: 1e-9 });
  const g0 = K.solveGMRES(cd8.csr, cd8.b, { restart: 64, maxIter: 64, tol: 1e-9, precond: ilu0 });
  const g1 = K.solveGMRES(cd8.csr, cd8.b, { restart: 64, maxIter: 64, tol: 1e-9, precond: ilu1 });
  const g2 = K.solveGMRES(cd8.csr, cd8.b, { restart: 64, maxIter: 64, tol: 1e-9, precond: ilu2 });
  const gEx = K.solveGMRES(cd8.csr, cd8.b, { restart: 64, maxIter: 64, tol: 1e-9, precond: iluEx });

  assert(gNone.converged && g0.converged && g1.converged && g2.converged && gEx.converged, 'ILU GMRES failed');
  assert(gEx.iterations <= 2, `ILU(exact) expected <=2 iters, got ${gEx.iterations}`);
  assert(
    g1.iterations <= g0.iterations && g0.iterations <= gNone.iterations,
    `ILU ordering failed: ILU1=${g1.iterations}, ILU0=${g0.iterations}, none=${gNone.iterations}`
  );

  return `SSOR-CG=${cgSSOR.iterations}<${cgNone.iterations}; GMRES: none=${gNone.iterations}, ILU0=${g0.iterations}, ILU1=${g1.iterations}, ILU2=${g2.iterations}, exact=${gEx.iterations}`;
});

runTest('11b. Two-level Multigrid (1D mesh-independence N=15,31,63 & 2D V-cycle)', () => {
  const sizes = [15, 31, 63];
  const cycCounts = [];
  for (const N of sizes) {
    const p = K.buildPoisson1D(N);
    const mg = K.buildTwoLevelMG(N, { smoother: 'jacobi', nu1: 2, nu2: 2 });
    const sol = mg.solve(p.b, 30, 1e-9);
    const trueRes = K.residualNorm(p.csr, sol.x, p.b).rel;
    assert(sol.converged, `1D MG N=${N} failed to converge (res=${trueRes})`);
    assert(sol.cycles <= 15, `1D MG N=${N} took ${sol.cycles} cycles > 15`);
    assert(trueRes < 1e-8, `1D MG N=${N} true residual ${trueRes}`);
    cycCounts.push(`N=${N}:${sol.cycles}cyc`);
  }

  // 2D Two-level MG (15x15 = 225 DOFs)
  const mg2 = K.buildTwoLevelMG([15, 15], { smoother: 'gs', nu1: 2, nu2: 2 });
  const xTrue2 = Array.from({ length: mg2.n }, (_, i) => Math.sin(0.2 * (i + 1)) + 0.3 * Math.cos(0.13 * i));
  const b2 = K.csrMatVec(mg2.A, xTrue2);
  const sol2 = mg2.solve(b2, 30, 1e-9);
  const res2 = K.residualNorm(mg2.A, sol2.x, b2).rel;
  assert(sol2.converged && sol2.cycles <= 15 && res2 < 1e-8, `2D MG failed: cyc=${sol2.cycles}, res=${res2}`);

  return `1D [${cycCounts.join(', ')}], 2D(15x15)=${sol2.cycles}cyc (res=${res2.toExponential(1)})`;
});

runTest('11c. Additive Schwarz (ASM) overlap delta=2 beats delta=0 on 2D Poisson', () => {
  const prob = K.buildConvDiff2D(10, 10, 0);
  const asm0 = K.buildAdditiveSchwarzPC(prob.csr, 4, 0);
  const asm2 = K.buildAdditiveSchwarzPC(prob.csr, 4, 2);

  const cgNone = K.solveCG(prob.csr, prob.b, { maxIter: 100, tol: 1e-9 });
  const cg0 = K.solveCG(prob.csr, prob.b, { maxIter: 100, tol: 1e-9, precond: asm0 });
  const cg2 = K.solveCG(prob.csr, prob.b, { maxIter: 100, tol: 1e-9, precond: asm2 });

  const g0 = K.solveGMRES(prob.csr, prob.b, { restart: 100, maxIter: 100, tol: 1e-9, precond: asm0 });
  const g2 = K.solveGMRES(prob.csr, prob.b, { restart: 100, maxIter: 100, tol: 1e-9, precond: asm2 });

  const r0 = K.residualNorm(prob.csr, g0.x, prob.b).rel;
  const r2 = K.residualNorm(prob.csr, g2.x, prob.b).rel;
  const rc2 = K.residualNorm(prob.csr, cg2.x, prob.b).rel;
  assert(
    cgNone.converged && cg0.converged && cg2.converged && g0.converged && g2.converged,
    'ASM solver failed to converge'
  );
  assert(r0 < 1e-8 && r2 < 1e-8 && rc2 < 1e-8, `ASM residual too large: r0=${r0}, r2=${r2}, rc2=${rc2}`);
  assert(
    cg2.iterations < cg0.iterations && cg0.iterations < cgNone.iterations,
    `ASM CG ordering failed: delta=2 (${cg2.iterations}), delta=0 (${cg0.iterations}), noPC (${cgNone.iterations})`
  );
  assert(
    g2.iterations < g0.iterations,
    `ASM GMRES overlap=2 (${g2.iterations}) did not beat overlap=0 (${g0.iterations})`
  );

  return `2D 10x10 ASM(P=4) CG: delta=2 (${cg2.iterations}) < delta=0 (${cg0.iterations}) < noPC (${cgNone.iterations}); GMRES: ${g2.iterations} < ${g0.iterations}`;
});

// ---------------------------------------------------------------------------
// 12. Eigenvalues (Analytical 1D Poisson & Nonsymmetric Complex Conjugates)
// ---------------------------------------------------------------------------

runTest('12. computeEigenvaluesSmall (analytical 1D Poisson & complex nonsymmetric)', () => {
  // 1D Poisson analytical eigenvalues: 2 - 2 cos(k pi / (n + 1))
  const n = 12;
  const p = K.buildPoisson1D(n);
  const eigs = K.computeEigenvaluesSmall(p.csr);
  assert(eigs.length === n, `Expected ${n} eigenvalues, got ${eigs.length}`);

  const exact = Array.from({ length: n }, (_, idx) => {
    const k = idx + 1;
    return 2 - 2 * Math.cos((k * Math.PI) / (n + 1));
  }).sort((a, b) => b - a);

  let maxErrSym = 0;
  let maxImSym = 0;
  for (let i = 0; i < n; i++) {
    maxErrSym = Math.max(maxErrSym, Math.abs(eigs[i].re - exact[i]));
    maxImSym = Math.max(maxImSym, Math.abs(eigs[i].im));
  }
  assert(maxErrSym < 1e-10, `1D Poisson eigenvalue max error = ${maxErrSym} >= 1e-10`);
  assert(maxImSym < 1e-12, `1D Poisson spurious imaginary part = ${maxImSym}`);

  // Dense nonsymmetric similarity transform Q * B * Q^T with exact complex conjugate eigenvalues
  // Blocks: [[2, -3], [3, 2]] -> 2 +- 3i; [[-1, -4], [4, -1]] -> -1 +- 4i
  const B = [
    [2, -3, 0, 0],
    [3, 2, 0, 0],
    [0, 0, -1, -4],
    [0, 0, 4, -1]
  ];
  // Build an explicit orthogonal matrix Q via Householder reflector H = I - 2 u u^T / ||u||^2
  const u = [1, 2, -1, 3];
  const u2 = K.dot(u, u);
  const Q = eye(4).map((row, i) => row.map((v, j) => v - (2 * u[i] * u[j]) / u2));
  const AComplex = K.matMul(K.matMul(Q, B), K.transpose(Q));

  const eigsC = K.computeEigenvaluesSmall(AComplex);
  const exactC = [
    { re: 2, im: 3 },
    { re: 2, im: -3 },
    { re: -1, im: 4 },
    { re: -1, im: -4 }
  ];
  const maxErrC = matchComplexSetsMaxDist(eigsC, exactC);
  assert(maxErrC < 1e-9, `Complex eigenvalue max distance = ${maxErrC} >= 1e-9`);

  // Verify powerAndEigen2D dominant Rayleigh quotient matches spectral radius on SPD
  const pow = K.powerAndEigen2D(K.buildPoisson1D(8).csr, { maxIter: 200, tol: 1e-12 });
  const powExact = 2 - 2 * Math.cos((8 * Math.PI) / 9);
  const powErr = Math.abs(pow.dominantRayleigh - powExact);
  assert(powErr < 1e-8, `powerAndEigen2D dominantRayleigh err=${powErr}`);

  return `Poisson1D(12) maxErr=${maxErrSym.toExponential(2)}, Complex4x4 maxDist=${maxErrC.toExponential(2)}, PowerErr=${powErr.toExponential(2)}`;
});

// ---------------------------------------------------------------------------
// 13. Pure Linear-Algebra Builders & Krylov Resource Metrics
// ---------------------------------------------------------------------------

runTest('13. Pure LA builders (TridiagSPD, NonsymBanded2D, SymIndefiniteBlock) & Krylov metrics', () => {
  // 13a. buildTridiagSPD(19) + tridiagSPDOmegaOpt(19) + tridiagSPDSpectralRadius(19, 'sor', opt)
  const nTri = 19;
  const tri = K.buildTridiagSPD(nTri);
  assert(tri.n === nTri && tri.m === nTri, `Expected 19x19 tridiagonal SPD, got ${tri.n}x${tri.m}`);
  const ATri = K.csrToDense(tri.csr);
  const triSymErr = K.frobeniusNorm(matSub(ATri, K.transpose(ATri)));
  assert(triSymErr < 1e-14, `TridiagSPD symmetry err=${triSymErr}`);
  const triResExact = K.residualNorm(tri.csr, tri.xTrue, tri.b).rel;
  assert(triResExact < 1e-14, `TridiagSPD exact residual=${triResExact}`);

  const opt = K.tridiagSPDOmegaOpt(nTri);
  const optExact = 2 / (1 + Math.sin(Math.PI / (nTri + 1)));
  assert(Math.abs(opt - optExact) < 1e-14 && opt > 1 && opt < 2, `tridiagSPDOmegaOpt mismatch: ${opt} vs ${optExact}`);

  const srSOR = K.tridiagSPDSpectralRadius(nTri, 'sor', opt);
  assert(Math.abs(srSOR.rho - (opt - 1)) < 1e-14, `rho_SOR(${srSOR.rho}) != opt - 1 (${opt - 1})`);
  assert(
    srSOR.rho < srSOR.rhoGS && srSOR.rhoGS < srSOR.rhoJacobi && srSOR.rhoJacobi < 1,
    `TridiagSPD spectral radius ordering failed: SOR=${srSOR.rho}, GS=${srSOR.rhoGS}, Jac=${srSOR.rhoJacobi}`
  );
  const solTriSOR = K.solveStationary(tri.csr, tri.b, { method: 'sor', omega: opt, maxIter: 2000, tol: 1e-9 });
  const solTriGS = K.solveStationary(tri.csr, tri.b, { method: 'gs', maxIter: 2000, tol: 1e-9 });
  assert(solTriSOR.converged && solTriGS.converged, 'TridiagSPD stationary solvers failed');
  assert(
    solTriSOR.iterations < solTriGS.iterations,
    `TridiagSPD SOR(${solTriSOR.iterations}) did not beat GS(${solTriGS.iterations})`
  );

  // 13b. buildNonsymBanded2D(6, 6, 1.25, { scheme: 'skew' })
  const nsSkew = K.buildNonsymBanded2D(6, 6, 1.25, { scheme: 'skew' });
  assert(nsSkew.n === 36, `Expected 36 DOFs, got ${nsSkew.n}`);
  const ASkew = nsSkew.A || K.csrToDense(nsSkew.csr);
  const skewNonsym = K.frobeniusNorm(matSub(ASkew, K.transpose(ASkew)));
  assert(skewNonsym > 1.0, `Expected ||A - A^T||_F > 1 on skew nonsym matrix, got ${skewNonsym}`);

  const skewEigs = K.computeEigenvaluesSmall(ASkew);
  assert(skewEigs.length === 36, `Expected 36 eigenvalues, got ${skewEigs.length}`);
  const maxImSkew = skewEigs.reduce((mx, e) => Math.max(mx, Math.abs(e.im)), 0);
  assert(maxImSkew > 0.1, `Expected complex eigenvalues with max|Im(lam)| > 0.1, got ${maxImSkew}`);

  const restartM = 18;
  const gSkew = K.solveGMRES(nsSkew.csr, nsSkew.b, { restart: restartM, maxIter: 200, tol: 1e-10 });
  assert(gSkew.converged, `GMRES failed on skew NonsymBanded2D: ${gSkew.reason}`);
  const gSkewRes = K.residualNorm(nsSkew.csr, gSkew.x, nsSkew.b).rel;
  assert(gSkewRes < 1e-8, `GMRES skew true residual=${gSkewRes}`);
  assert(
    gSkew.basisVectors <= restartM && gSkew.basisVectors > 0,
    `GMRES basisVectors=${gSkew.basisVectors} outside (0, ${restartM}]`
  );
  assert(
    gSkew.matvecs >= gSkew.iterations,
    `GMRES matvecs=${gSkew.matvecs} < iterations=${gSkew.iterations}`
  );

  const bSkew = K.solveBiCGSTAB(nsSkew.csr, nsSkew.b, { maxIter: 200, tol: 1e-10 });
  assert(bSkew.converged, `BiCGSTAB failed on skew NonsymBanded2D: ${bSkew.reason}`);
  const bSkewRes = K.residualNorm(nsSkew.csr, bSkew.x, nsSkew.b).rel;
  assert(bSkewRes < 1e-8, `BiCGSTAB skew true residual=${bSkewRes}`);
  assert(bSkew.basisVectors === 6, `Expected BiCGSTAB basisVectors === 6, got ${bSkew.basisVectors}`);
  assert(
    bSkew.matvecs <= 2 * bSkew.iterations && bSkew.matvecs >= bSkew.iterations,
    `BiCGSTAB matvecs=${bSkew.matvecs} inconsistent with iterations=${bSkew.iterations}`
  );

  // 13c. buildNonsymBanded2D(6, 6, 1.2, { scheme: 'shifted' }) with ILU(0/1/2)
  const nsShift = K.buildNonsymBanded2D(6, 6, 1.2, { scheme: 'shifted' });
  const ilu0 = K.buildILUk(nsShift.csr, 0);
  const ilu1 = K.buildILUk(nsShift.csr, 1);
  const ilu2 = K.buildILUk(nsShift.csr, 2);
  assert(!ilu0.breakdown && !ilu1.breakdown && !ilu2.breakdown, 'ILU(0/1/2) breakdown on shifted NonsymBanded2D');
  assert(
    ilu0.nnzFactor <= ilu1.nnzFactor && ilu1.nnzFactor <= ilu2.nnzFactor,
    `ILU nnzFactor not monotone: ${ilu0.nnzFactor}, ${ilu1.nnzFactor}, ${ilu2.nnzFactor}`
  );

  const gsNone = K.solveGMRES(nsShift.csr, nsShift.b, { restart: 36, maxIter: 36, tol: 1e-10 });
  const gs0 = K.solveGMRES(nsShift.csr, nsShift.b, { restart: 36, maxIter: 36, tol: 1e-10, precond: ilu0 });
  const gs1 = K.solveGMRES(nsShift.csr, nsShift.b, { restart: 36, maxIter: 36, tol: 1e-10, precond: ilu1 });
  const gs2 = K.solveGMRES(nsShift.csr, nsShift.b, { restart: 36, maxIter: 36, tol: 1e-10, precond: ilu2 });
  assert(gsNone.converged && gs0.converged && gs1.converged && gs2.converged, 'Shifted NonsymBanded2D ILU-GMRES failed');
  assert(
    K.residualNorm(nsShift.csr, gs0.x, nsShift.b).rel < 1e-8 &&
      K.residualNorm(nsShift.csr, gs1.x, nsShift.b).rel < 1e-8 &&
      K.residualNorm(nsShift.csr, gs2.x, nsShift.b).rel < 1e-8,
    'ILU-GMRES true residual exceeded 1e-8'
  );
  assert(
    gs2.iterations <= gs1.iterations && gs1.iterations <= gs0.iterations && gs0.iterations < gsNone.iterations,
    `ILU(0/1/2) acceleration ordering failed: none=${gsNone.iterations}, ILU0=${gs0.iterations}, ILU1=${gs1.iterations}, ILU2=${gs2.iterations}`
  );

  // 13d. buildSymIndefiniteBlock(24, 12, 0.5)
  const symIndef = K.buildSymIndefiniteBlock(24, 12, 0.5);
  assert(symIndef.n === 36 && symIndef.nA === 24 && symIndef.nB === 12, 'SymIndefiniteBlock dimensions mismatch');
  const AInd = symIndef.A || K.csrToDense(symIndef.csr);
  const indSymErr = K.frobeniusNorm(matSub(AInd, K.transpose(AInd)));
  assert(indSymErr < 1e-14, `SymIndefiniteBlock ||A - A^T||_F = ${indSymErr} >= 1e-14`);
  assert(
    symIndef.inertia.pos === 24 && symIndef.inertia.zero === 0 && symIndef.inertia.neg === 12,
    `Expected inertia (24,0,12), got (${symIndef.inertia.pos},${symIndef.inertia.zero},${symIndef.inertia.neg})`
  );

  const indEigs = symIndef.eigenvalues || K.computeEigenvaluesSmall(AInd);
  assert(indEigs.length === 36, `Expected 36 eigenvalues for SymIndefiniteBlock, got ${indEigs.length}`);
  let posCount = 0;
  let negCount = 0;
  let maxImInd = 0;
  for (const e of indEigs) {
    maxImInd = Math.max(maxImInd, Math.abs(e.im));
    if (e.re > 1e-10) posCount++;
    else if (e.re < -1e-10) negCount++;
  }
  assert(maxImInd < 1e-11, `SymIndefiniteBlock eigenvalues not real: max|Im|=${maxImInd}`);
  assert(posCount === 24 && negCount === 12, `Computed eigenvalue inertia (${posCount}, ${negCount}) != (24, 12)`);

  const minresInd = K.solveMINRES(symIndef.csr, symIndef.b, { maxIter: 200, tol: 1e-9 });
  assert(minresInd.converged, `MINRES failed on SymIndefiniteBlock(24,12,0.5): ${minresInd.reason}`);
  const minresIndRes = K.residualNorm(symIndef.csr, minresInd.x, symIndef.b).rel;
  assert(minresIndRes < 1e-8, `MINRES true residual=${minresIndRes}`);
  assert(minresInd.basisVectors === 5, `Expected MINRES basisVectors === 5, got ${minresInd.basisVectors}`);
  assert(minresInd.matvecs >= minresInd.iterations, `MINRES matvecs=${minresInd.matvecs} < iters=${minresInd.iterations}`);

  const cgInd = K.solveCG(symIndef.csr, symIndef.b, { maxIter: 100, tol: 1e-8 });
  assert(cgInd.converged === false, `CG falsely converged on SymIndefiniteBlock(24,12,0.5) (${cgInd.reason})`);
  assert(cgInd.basisVectors === 4, `Expected CG basisVectors === 4, got ${cgInd.basisVectors}`);

  return `Tri19 SOR=${solTriSOR.iterations}<GS=${solTriGS.iterations} (opt=${opt.toFixed(3)}, rho=${srSOR.rho.toFixed(3)}); Skew ||A-A^T||=${skewNonsym.toFixed(2)}, max|Im|=${maxImSkew.toFixed(2)}, GMRES=${gSkew.iterations}it(basis=${gSkew.basisVectors},mv=${gSkew.matvecs}), BiCG=${bSkew.iterations}it(basis=${bSkew.basisVectors},mv=${bSkew.matvecs}); Shifted ILU=${gsNone.iterations}->${gs0.iterations}->${gs1.iterations}->${gs2.iterations}; SymIndef(24,12) MINRES=${minresInd.iterations}it(basis=${minresInd.basisVectors}), CG=${cgInd.reason}`;
});

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------

const passed = results.filter((r) => r.passed).length;
const failed = results.length - passed;
console.log('-'.repeat(78));
console.log(`SUMMARY: ${passed}/${results.length} passed, ${failed} failed`);
console.log('='.repeat(78));

process.exit(failed > 0 ? 1 : 0);
