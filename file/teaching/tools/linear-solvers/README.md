# Linear Solvers Interactive Slide Studio

Zero-build interactive slide deck and numerical linear algebra laboratory covering linear systems Ax = b, direct factorizations, sparse storage and fill-in reordering, Krylov subspace methods, and PETSc preconditioning.

## Structure (20 Slides, 19 Interactive Labs)

- **Overview (Slides 1 to 2):** Live Krylov energy-trajectory canvas and asymptotic flops and memory scaling explorer (2D and 3D sparsity graphs up to n = 10<sup>7</sup>).
- **Part I · Direct & Conditioning (Slides 3 to 6):** Step-by-step PA = LU partial pivoting and Wilkinson growth factor ρ<sub>n</sub>, SPD quadratic energy bowl with LL<sup>⊤</sup> and LDL<sup>⊤</sup> breakdown, Householder/Givens/MGS/CGS QR orthogonality loss, and SVD sensitivity κ<sub>2</sub>(A) with Tikhonov regularization λ.
- **Part II · Sparse & Fill-In (Slides 7 to 9):** Interactive COO/CSR/CSC/BSR buffer and SpMV intensity inspector (seqaij, baij), elimination graph clique fill-in tracker, and lattice-graph symmetric reordering comparator (Natural, RCM, AMD, Nested Dissection, MUMPS).
- **Part III · Iterative & Krylov (Slides 10 to 14):** Stationary matrix splittings (Jacobi, damped Jacobi ω = 2/3, Gauss-Seidel, SOR) on tridiagonal SPD matrices, Conjugate Gradient on SPD contours and clustered spectra, GMRES Arnoldi orthogonalization and restart m tradeoff, MINRES for symmetric indefinite block matrices, and BiCGSTAB short-recurrence nonsymmetric Krylov.
- **Part IV · Preconditioning (Slides 15 to 18):** Left and right preconditioning with eigenvalue clustering Λ(M<sup>−1</sup>A) ≈ {1}, level-of-fill ILU(k) and ICC(k) sparsity tradeoff, two-level multigrid V-cycle (GAMG) coarse correction, and overlapping Additive Schwarz (ASM) block preconditioning.
- **Synthesis & PETSc (Slides 19 to 20):** Live PETSc Mat + KSP + PC CLI composer with compatibility diagnostics and numerical linear algebra references.

## File Layout

- `index.html`: Zero-build HTML5 shell loading the shared `../_engine/` CSS/JS system, KaTeX 0.16.11, and deck modules in `defer` order.
- `favicon.svg`: Sparse banded matrix Swiss-editorial vector emblem.
- `js/data/deck-data.js`: Airy 20-slide metadata, single-focus KaTeX equation cards, PETSc CLI flags, collapsible derivation drawers, and symbol glossary.
- `js/labs/linalg-kernels.js`: Pure JavaScript dense and sparse numerical linear algebra kernels (LU, Cholesky, LDL<sup>⊤</sup>, QR, SVD, CSR, RCM/AMD/ND reordering, splittings, CG, GMRES, MINRES, BiCGSTAB, ILU(k), two-level V-cycle, ASM).
- `js/labs/direct-sparse-labs.js`: Interactive canvases for Slides 1 to 9 (9 labs).
- `js/labs/iterative-petsc-labs.js`: Interactive canvases for Slides 10 to 19 (10 labs).

## Controls

- `←` / `→` or `Space`: Previous / next slide
- `S`: Open notation and symbol glossary drawer
- `G` or `O`: Open 20-slide overview grid
- `T`: Toggle Dark Studio and Light Paper themes
- `A`: Toggle autoplay (pauses automatically on lab interaction)
- `?`: Show keyboard shortcuts
