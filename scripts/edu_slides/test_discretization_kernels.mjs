#!/usr/bin/env node
/**
 * test_discretization_kernels.mjs
 * Automated numerical accuracy & mathematical identity verification suite
 * for file/teaching/tools/fdm-fvm-fem/js/labs/discretization-kernels.js.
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
  'file/teaching/tools/fdm-fvm-fem/js/labs/discretization-kernels.js'
);
const DK = require(kernelsPath);

const results = [];

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function runTest(name, fn) {
  try {
    const detail = fn() || '';
    results.push({ name, ok: true, detail });
    console.log(`[PASS] ${name}${detail ? ' :: ' + detail : ''}`);
  } catch (err) {
    results.push({ name, ok: false, detail: err.message });
    console.error(`[FAIL] ${name} :: ${err.message}`);
  }
}

// 1. Exact advection-diffusion boundary layer & Pe -> 0 / large Pe safety
runTest('1. exactAdvDiff & evalExact(layer) identities', () => {
  for (const pe of [0, 1e-8, 5, 20, 40, 600]) {
    const u0 = DK.exactAdvDiff(0, pe);
    const u1 = DK.exactAdvDiff(1, pe);
    assert(Math.abs(u0) < 1e-14, `u(0) != 0 for Pe=${pe}: ${u0}`);
    assert(Math.abs(u1 - 1) < 1e-14, `u(1) != 1 for Pe=${pe}: ${u1}`);
    const mid = DK.evalExact('layer', 0.5, { pe });
    assert(Number.isFinite(mid.u) && Number.isFinite(mid.du) && Number.isFinite(mid.flux),
      `Non-finite exact state for Pe=${pe}`);
    if (pe <= 40) {
      const fluxCheck = pe * mid.u - mid.du;
      assert(Math.abs(fluxCheck - mid.flux) < 1e-12,
        `Flux identity failed for Pe=${pe}: ${fluxCheck} vs ${mid.flux}`);
    }
  }
  const linearLim = DK.exactAdvDiff(0.37, 0);
  assert(Math.abs(linearLim - 0.37) < 1e-15, `Pe=0 limit mismatch: ${linearLim}`);
  return 'Pe in {0, 1e-8, 5, 20, 40, 600} verified';
});

// 2. Exact smooth & jump interface conditions
runTest('2. evalExact(smooth, jump) interface continuity', () => {
  const sm = DK.evalExact('smooth', 0.5);
  assert(Math.abs(sm.u - 1) < 1e-15 && Math.abs(sm.du) < 1e-15, 'smooth midpoint failed');
  const kRatio = 20;
  const left = DK.evalExact('jump', 0.5 - 1e-9, { kRatio });
  const right = DK.evalExact('jump', 0.5 + 1e-9, { kRatio });
  const expectedU = kRatio / (1 + kRatio);
  const expectedFlux = -(2 * kRatio) / (1 + kRatio);
  assert(Math.abs(left.u - expectedU) < 1e-7 && Math.abs(right.u - expectedU) < 1e-7,
    `Jump u(0.5) mismatch: L=${left.u}, R=${right.u}, exp=${expectedU}`);
  assert(Math.abs(left.flux - expectedFlux) < 1e-12 && Math.abs(right.flux - expectedFlux) < 1e-12,
    `Flux continuity broken across jump: L=${left.flux}, R=${right.flux}`);
  return `u(0.5)=${expectedU.toFixed(4)}, flux=${expectedFlux.toFixed(4)}`;
});

// 3. FDM central vs upwind stability at high cell Peclet
runTest('3. solveFDM central oscillations (Pe_h > 2) vs upwind monotonicity', () => {
  const cRes = DK.solveFDM('layer', 10, { pe: 40, scheme: 'central' });
  const uRes = DK.solveFDM('layer', 10, { pe: 40, scheme: 'upwind' });
  assert(cRes.ok && uRes.ok, 'FDM solver failed');
  assert(Math.abs(cRes.maxCellPe - 4.0) < 1e-12, `Unexpected cell Pe_h: ${cRes.maxCellPe}`);
  const minCentral = Math.min(...cRes.u);
  assert(minCentral < -1e-4, `Expected central FDM undershoot for Pe_h=4, got min=${minCentral}`);
  for (let i = 0; i < uRes.u.length - 1; i++) {
    assert(uRes.u[i] >= -1e-14 && uRes.u[i] <= 1 + 1e-14, `Upwind out of [0,1]: ${uRes.u[i]}`);
    assert(uRes.u[i + 1] >= uRes.u[i] - 1e-14, `Upwind non-monotone at i=${i}`);
  }
  return `central min=${minCentral.toExponential(2)}, upwind strictly monotone`;
});

// 4. FVM exact cell balance and global telescoping conservation
runTest('4. solveFVM exact cell-by-cell & global conservation', () => {
  for (const [cName, opts] of [
    ['smooth', {}],
    ['layer', { pe: 24 }],
    ['jump', { kRatio: 25 }]
  ]) {
    const r = DK.solveFVM(cName, 16, opts);
    assert(r.ok, `FVM failed on ${cName}`);
    const maxCellRes = Math.max(...r.cellResiduals.map((v) => Math.abs(v)));
    assert(maxCellRes < 1e-12, `FVM cell balance failed on ${cName}: ${maxCellRes}`);
    assert(r.conservationError < 1e-12, `FVM global conservation failed on ${cName}: ${r.conservationError}`);
  }
  return 'max |cellResidual| < 1e-12 & global conservation < 1e-12 across all 3 cases';
});

// 5. FEM P1/P2 hat basis, partition of unity, Galerkin orthogonality & P2 > P1 accuracy
runTest('5. solveFEM & evalHatBasis partition of unity + Galerkin orthogonality', () => {
  const N = 8;
  for (const x of [0, 0.13, 0.5, 0.77, 1.0]) {
    let sum = 0;
    for (let j = 0; j <= N; j++) sum += DK.evalHatBasis(j, N, x);
    assert(Math.abs(sum - 1) < 1e-14, `Partition of unity failed at x=${x}: sum=${sum}`);
  }
  const p1 = DK.solveFEM('smooth', 8, { order: 1 });
  const p2 = DK.solveFEM('smooth', 8, { order: 2 });
  assert(p1.ok && p2.ok, 'FEM solve failed');
  assert(p1.galerkinOrtho < 1e-11 && p2.galerkinOrtho < 1e-11,
    `Galerkin orthogonality too large: P1=${p1.galerkinOrtho}, P2=${p2.galerkinOrtho}`);
  assert(p2.l2Error < 0.05 * p1.l2Error,
    `Expected P2 much more accurate than P1: P2=${p2.l2Error}, P1=${p1.l2Error}`);
  return `P1 L2=${p1.l2Error.toExponential(2)}, P2 L2=${p2.l2Error.toExponential(2)}, ortho<1e-11`;
});

// 6. Discontinuous material jump: naive FDM fails while FVM harmonic & FEM P1 match exact
runTest('6. Two-material jump k2/k1=20: naive FDM error vs exact FVM/FEM', () => {
  const N = 10;
  const kRatio = 20;
  const fdmNaive = DK.solveFDM('jump', N, { kRatio, form: 'naive' });
  const fdmDiv = DK.solveFDM('jump', N, { kRatio, form: 'divergence' });
  const fvm = DK.solveFVM('jump', N, { kRatio });
  const fem = DK.solveFEM('jump', N, { kRatio, order: 1 });
  assert(fdmNaive.l2Error > 0.1, `Expected large naive FDM error, got ${fdmNaive.l2Error}`);
  assert(fdmDiv.l2Error < 1e-12, `Divergence FDM should be exact on jump: ${fdmDiv.l2Error}`);
  assert(fvm.l2Error < 1e-12, `Harmonic FVM should be exact on aligned jump: ${fvm.l2Error}`);
  assert(fem.l2Error < 1e-12, `Aligned FEM P1 should be exact on jump: ${fem.l2Error}`);
  return `naive FDM=${fdmNaive.l2Error.toExponential(2)}, FVM=${fvm.l2Error.toExponential(2)}, FEM=${fem.l2Error.toExponential(2)}`;
});

// 7. Smooth convergence study asymptotic slopes
runTest('7. runConvergenceStudy(smooth) asymptotic order p', () => {
  const study = DK.runConvergenceStudy('smooth', [8, 16, 32, 64]);
  const s = study.slopes;
  const sh1 = study.h1Slopes;
  assert(s.fdm > 1.95 && s.fdm < 2.1, `FDM slope out of range: ${s.fdm}`);
  assert(s.fvm > 1.95 && s.fvm < 2.1, `FVM slope out of range: ${s.fvm}`);
  assert(s.femP1 > 1.95 && s.femP1 < 2.1, `FEM P1 L2 slope out of range: ${s.femP1}`);
  assert(s.femP2 > 2.95 && s.femP2 < 3.15, `FEM P2 L2 slope out of range: ${s.femP2}`);
  assert(sh1.femP1 > 0.95 && sh1.femP1 < 1.1, `FEM P1 H1 slope out of range: ${sh1.femP1}`);
  assert(sh1.femP2 > 1.95 && sh1.femP2 < 2.1, `FEM P2 H1 slope out of range: ${sh1.femP2}`);
  return `p(FDM=${s.fdm.toFixed(2)}, FVM=${s.fvm.toFixed(2)}, P1=${s.femP1.toFixed(2)}, P2=${s.femP2.toFixed(2)})`;
});

// 8. Non-aligned material jump convergence study (odd N)
runTest('8. runConvergenceStudy(jump, odd N) order reduction without NaN', () => {
  const study = DK.runConvergenceStudy('jump', [7, 15, 31, 63], { kRatio: 20 });
  for (const m of ['fdm', 'fvm', 'femP1', 'femP2']) {
    for (const e of study.errors[m]) {
      assert(Number.isFinite(e) && e >= 0, `Invalid error for ${m}: ${e}`);
    }
    if (study.methods[m].exact) {
      assert(study.errors[m].every((e) => e <= 1e-12), `Marked exact but error > 1e-12 for ${m}`);
    } else {
      assert(Number.isFinite(study.slopes[m]), `Non-finite jump slope for ${m}: ${study.slopes[m]}`);
    }
  }
  assert(study.methods.fvm.exact, 'Exact harmonic FVM should remain exact even on odd-N jump grids');
  assert(study.slopes.fdm < 0.5, `Expected naive FDM to fail to converge across jump: ${study.slopes.fdm}`);
  assert(study.slopes.femP1 <= 1.25 && study.slopes.femP2 <= 1.6,
    `Expected non-aligned kink order drop: P1=${study.slopes.femP1}, P2=${study.slopes.femP2}`);
  return `non-aligned p(FDM=${study.slopes.fdm.toFixed(2)}, FVM=exact, P1=${study.slopes.femP1.toFixed(2)}, P2=${study.slopes.femP2.toFixed(2)})`;
});

// 9. 2D curved cutout domain geometry conformity (FDM staircase vs FVM cut-cells vs FEM triangles)
runTest('9. buildCurvedDomainComparison 2D plate-with-hole geometry & O(h) vs O(h^2)', () => {
  const g12 = DK.buildCurvedDomainComparison(12);
  const g24 = DK.buildCurvedDomainComparison(24);
  const expArea = 4 - Math.PI * 0.48 * 0.48;
  assert(Math.abs(g24.exactArea - expArea) < 1e-14, 'Exact plate-with-hole area mismatch');
  assert(g24.fdm.cells.length > 0 && g24.fvm.polys.length > 0 && g24.fem.tris.length > 0,
    'Empty geometry primitives');
  // Every FEM inner boundary node must lie strictly on r = R
  for (const seg of g24.fem.innerBoundary) {
    const r0 = Math.hypot(seg[0][0], seg[0][1]);
    assert(Math.abs(r0 - g24.R) < 1e-13, `FEM inner node off circle: r=${r0}`);
  }
  // Fitted FVM and FEM area error must be much smaller than Cartesian staircase & scale ~O(h^2)
  assert(g24.fvm.relAreaErr < g24.fdm.relAreaErr,
    `Expected FVM area err < FDM: FVM=${g24.fvm.relAreaErr}, FDM=${g24.fdm.relAreaErr}`);
  assert(g24.fem.relAreaErr < g24.fdm.relAreaErr,
    `Expected FEM area err < FDM: FEM=${g24.fem.relAreaErr}, FDM=${g24.fdm.relAreaErr}`);
  const fvmRatio = g12.fvm.relAreaErr / g24.fvm.relAreaErr;
  const femRatio = g12.fem.relAreaErr / g24.fem.relAreaErr;
  assert(fvmRatio > 3.2 && femRatio > 3.5,
    `Expected ~4x O(h^2) area error drop on 2x refinement: FVM=${fvmRatio.toFixed(2)}, FEM=${femRatio.toFixed(2)}`);
  return `res=24 relAreaErr(FDM=${(g24.fdm.relAreaErr * 100).toFixed(2)}%, FVM=${(g24.fvm.relAreaErr * 100).toFixed(3)}%, FEM=${(g24.fem.relAreaErr * 100).toFixed(3)}%)`;
});

const passed = results.filter((r) => r.ok).length;
console.log(`\nSummary: ${passed}/${results.length} discretization kernel tests passed.`);
process.exit(passed === results.length ? 0 : 1);
