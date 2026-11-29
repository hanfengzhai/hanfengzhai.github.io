# FDM vs. FVM vs. FEM Interactive Slide Studio

Zero-build interactive slide deck and discretization laboratory comparing the Finite Difference Method (FDM), Finite Volume Method (FVM), and Finite Element Method (FEM) on continuum conservation laws.

## Structure (10 Slides, 9 Interactive Labs)

- **Overview (Slides 1 to 2):** Live three-view discretization canvas overlaying FDM nodes, FVM control volumes, and FEM piecewise hat functions, followed by the 1D conservation law in strong, integral, and weak forms with Péclet number Pe = aL / k.
- **Part I · Methods (Slides 3 to 5):** Pointwise FDM central and upwind Taylor stencils with cell Péclet limit Pe<sub>h</sub> ≤ 2, conservative FVM cell averages ū<sub>i</sub> and telescoping face fluxes F<sub>i+1/2</sub>, and FEM Galerkin weak form with local P1 and P2 shape functions N<sub>j</sub>(x).
- **Part II · Properties (Slides 6 to 8):** 2D curved-boundary conformity comparing Cartesian staircase error O(h) against fitted polygons and triangles O(h²), discontinuous two-material diffusivity jumps k<sub>1</sub> ≠ k<sub>2</sub> with harmonic interface conductance k<sup>harm</sup> = 2k<sub>1</sub>k<sub>2</sub> / (k<sub>1</sub> + k<sub>2</sub>), and measured log-log L² convergence slopes p vs. spacing h.
- **Comparison (Slides 9 to 10):** Live side-by-side arena comparing FDM, FVM, and FEM across Smooth, Sharp Layer, and Material Jump cases, followed by standard discretization textbooks and course notes.

## File Layout

- `index.html`: Zero-build HTML5 shell loading the shared `../_engine/` CSS/JS system, KaTeX 0.16.11, and deck modules in `defer` order.
- `favicon.svg`: Swiss-editorial vector emblem depicting discrete stencil nodes, a control volume cell, and triangular finite elements.
- `js/data/deck-data.js`: Airy 10-slide metadata, single-focus KaTeX equation cards, collapsible derivation drawers, and symbol glossary.
- `js/labs/discretization-kernels.js`: Pure JavaScript 1D/2D discretization kernels for exact BVP profiles, FDM central/upwind stencils, FVM conservative face fluxes, FEM P1/P2 Galerkin assembly, curved-boundary area error, material interface jumps, and L² convergence slopes.
- `js/labs/discretization-labs.js`: Interactive HTML5 Canvas labs for Slides 1 to 9 (9 labs).

## Controls

- `←` / `→` or `Space`: Previous / next slide
- `S`: Open notation and symbol glossary drawer
- `G` or `O`: Open 10-slide overview grid
- `T`: Toggle Dark Studio and Light Paper themes
- `A`: Toggle autoplay (pauses automatically on lab interaction)
- `?`: Show keyboard shortcuts
