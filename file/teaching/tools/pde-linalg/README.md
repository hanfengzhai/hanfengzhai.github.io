# FDM, FVM & FEM in Linear Algebra (Interactive Slides)

Interactive educational slide studio linking PDE discretizations (FDM, FVM, FEM) to sparse matrix storage, direct factorizations (LU, Cholesky, QR), graph reorderings (RCM, AMD, Nested Dissection), Krylov solvers, preconditioning, multigrid, and PETSc (`KSP` + `PC`).

Built with zero-build vanilla HTML, CSS, JavaScript, HTML5 Canvas numerical solvers, and KaTeX.

## Structure

- `index.html`: Slide viewport, top/bottom chrome, symbol glossary drawer, overview grid, and keyboard shortcuts modal.
- `css/tokens.css`, `css/layout.css`, `css/components.css`: Swiss-editorial dual theme (dark charcoal studio and light archival paper) with strict >= 15px typography.
- `js/engine/deck-engine.js`: Navigation, hash routing (`#1`..`#16`), KaTeX rendering, theme toggle, progressive drawers, and lab lifecycle.
- `js/data/deck-data.js`: 16 minimal-text slides, symbol glossary, decision matrix, and references.
- `js/labs/lab-core.js`: Live numerical linear algebra library (sparse COO/CSR/CSC, 1D/2D FDM/FVM/FEM assemblers, LU/Cholesky/QR tracers, RCM/AMD/ND reorderings, Hessenberg-QR eigenvalues, CG/MINRES/GMRES/BiCGSTAB, ILU(k), 2-grid multigrid).
- `js/labs/discretization-labs.js` and `js/labs/solver-labs.js`: 14 interactive numerical labs.

## Controls

- `←` / `→` / `Space`: Previous / next slide
- `S`: Symbol glossary drawer
- `G` or `O`: 16-slide overview grid
- `T`: Toggle Dark Studio / Light Paper theme
- `A`: Toggle autoplay
- `F`: Toggle fullscreen
- `?`: Keyboard shortcuts
