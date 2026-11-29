# Time-Integration Methods & Stability

Interactive 36-slide educational presentation and 17-lab numerical studio covering ODE and PDE time-integration theory, linear and nonlinear stability, stiffness, geometric structure preservation, Method of Lines spectra, Von Neumann dispersion analysis, and Parareal parallel-in-time integration.

- **Author:** Hanfeng Zhai (Department of Mechanical Engineering, Stanford University)
- **Companion Course Notes:** [Numerical Methods for Engineering (Stanford ME 300C PDF)](https://hanfengzhai.com/file/teaching/notes/ME300C_NumMeth.pdf) | [Notes Page](https://hanfengzhai.com/note)
- **Architecture:** Zero-build static HTML/CSS/JS with classic `defer` scripts (works identically over `file://` and HTTPS) and KaTeX 0.16.11 equation rendering.

## Features

- **Serene single-concept slide flow:** Each topic unfolds across 2–3 spacious slides, pairing one focal hero equation (`.eq-hero`), a compact key-symbol strip (`.eq-key-strip`), a single-sentence takeaway (`.slide-takeaway`), an optional collapsed derivation drawer (`<details class="math-drawer">`), and a dedicated interactive view (`labConfig`).
- **17 live numerical labs across 36 slides:** Direct complex z-plane dragging (`z = λΔt`), live θ-method morphing, Butcher tableau stage and order views, Gustafsson PI adaptive step control, LMM unit-circle root tracking, BDF1–7 A(α) wedge explorer, stiff benchmarks (Curtiss-Hirschfelder, Van der Pol, Robertson), Gauss / Radau / SDIRK comparisons, Hamiltonian phase and shadow energy drift, Newmark-β / HHT-α spectral damping, Strang / IMEX splitting, MOL eigenvalue overlays, Von Neumann wave dispersion, Parareal pipeline and speedup, and a live Work-Precision Pareto workbench.
- **Dual themes & navigation:** Light Paper and Dark Studio modes (`T`), searchable 32-symbol notation drawer (`S`), 36-slide overview grid (`G` / `O`), timed autoplay (`A`), fullscreen (`F`), keyboard help (`?`), and print support that automatically expands collapsed derivations.

## Slide & Lab Map (36 Slides, 17 Labs)

| # | Slide ID | Part | Layout | Lab ID (`view`) | Core Topic & Formula |
|---:|---|---|---|---|---|
| 01 | `hero` | Intro | `hero` | `hero-stability-phase` | Live z-plane stability regions (&#124;R(z)&#124; ≤ 1) & phase portraits |
| 02 | `roadmap` | Intro | `index` | None | 6 clickable progressive stages across 4 parts + synthesis |
| 03 | `ivp-map` | Intro | `split` | `ivp-discretization-lab` (`trajectory`) | Initial value problem y′ = f(t, y) & discrete map y<sub>n+1</sub> = Φ<sub>Δt</sub>(y<sub>n</sub>) |
| 04 | `lte-global-error` | Part I | `split` | `ivp-discretization-lab` (`error`) | Local defect τ<sub>n</sub> = O(Δt<sup>p+1</sup>) → global error ‖e<sub>N</sub>‖ = O(Δt<sup>p</sup>) |
| 05 | `dahlquist-test` | Part I | `split` | `dahlquist-stability-lab` (`iterates`) | Dahlquist test ODE y′ = λy → y<sub>n+1</sub> = R(z)y<sub>n</sub>, z = λΔt |
| 06 | `stability-regions` | Part I | `split` | `dahlquist-stability-lab` (`plane`) | Stability region S = {z ∈ ℂ : &#124;R(z)&#124; ≤ 1} & A-stability |
| 07 | `forward-backward-euler` | Part I | `split` | `euler-theta-lab` (`fe-be`) | Forward Euler R<sub>FE</sub>(z) = 1 + z vs. Backward Euler R<sub>BE</sub>(z) = (1 − z)<sup>−1</sup> |
| 08 | `theta-crank-nicolson` | Part I | `split` | `euler-theta-lab` (`theta`) | θ-method R<sub>θ</sub>(z) = (1 + (1 − θ)z) / (1 − θz) & Crank-Nicolson (θ = ½) |
| 09 | `rk-stages` | Part I | `split` | `rk-family-lab` (`stages`) | Explicit Runge-Kutta s-stage slopes k<sub>i</sub> & quadrature update |
| 10 | `rk-order-convergence` | Part I | `split` | `rk-family-lab` (`convergence`) | Stability polynomial R<sub>p</sub>(z) = Σ z<sup>j</sup>/j!, Butcher barriers & SSP-RK3 |
| 11 | `embedded-rk-error` | Part I | `split` | `adaptive-rk-lab` (`error-est`) | Embedded error estimate ê<sub>n+1</sub> = Δt Σ(b<sub>i</sub> − b̂<sub>i</sub>)k<sub>i</sub> & FSAL pairs |
| 12 | `adaptive-step-control` | Part I | `split` | `adaptive-rk-lab` (`stepsize`) | Step-size update Δt<sub>new</sub> = 0.9 Δt (tol / ‖ê‖)<sup>1/(p+1)</sup> & PI control |
| 13 | `linear-multistep` | Part II | `split` | `lmm-rootlocus-lab` (`locus`) | Linear multistep recurrence & boundary locus ρ(e<sup>iθ</sup>)/σ(e<sup>iθ</sup>) |
| 14 | `root-condition` | Part II | `split` | `lmm-rootlocus-lab` (`roots`) | Zero-stability root condition (&#124;ζ<sub>i</sub>&#124; ≤ 1), 1st barrier & Leapfrog |
| 15 | `bdf-methods` | Part II | `split` | `bdf-stiff-lab` (`regions`) | Backward differentiation formulas BDF1–6 & exterior stability regions |
| 16 | `dahlquist-second-barrier` | Part II | `split` | `bdf-stiff-lab` (`wedge`) | Dahlquist 2nd barrier (A-stable LMM → p ≤ 2) & BDF A(α) wedges |
| 17 | `stiffness-ratio` | Part II | `split` | `stiffness-lab` (`explicit-blowup`) | Stiffness ratio κ<sub>s</sub> = max &#124;Re λ<sub>i</sub>&#124; / min &#124;Re λ<sub>i</sub>&#124; ≫ 1 & benchmarks |
| 18 | `a-vs-l-stability` | Part II | `split` | `stiffness-lab` (`a-vs-l`) | A-stability (&#124;R(∞)&#124; = 1) vs. L-stability (R(∞) = 0) transient damping |
| 19 | `implicit-rk-collocation` | Part II | `split` | `irk-sdirk-lab` (`spectrum`) | Coupled implicit RK stages & rational Padé stability R(z) |
| 20 | `gauss-vs-radau` | Part II | `split` | `irk-sdirk-lab` (`gauss-radau`) | Gauss-Legendre (p = 2s, symplectic) vs. Radau IIA (p = 2s − 1, L-stable) |
| 21 | `sdirk-stage-cost` | Part II | `split` | `irk-sdirk-lab` (`sdirk-cost`) | SDIRK (I − γΔt J)Δk<sub>i</sub> = −r<sub>i</sub> single-matrix LU reuse |
| 22 | `hamiltonian-symplectic` | Part III | `split` | `symplectic-lab` (`phase`) | Hamiltonian flow, canonical 2-form dq ∧ dp & det DΦ<sub>Δt</sub> = 1 |
| 23 | `verlet-energy-conservation` | Part III | `split` | `symplectic-lab` (`energy`) | Störmer-Verlet kick-drift-kick & bounded shadow Hamiltonian error |
| 24 | `newmark-beta` | Part III | `split` | `newmark-hht-lab` (`newmark`) | Newmark-β elastodynamics M ü + C u̇ + K u = F(t), 2β ≥ γ ≥ ½ |
| 25 | `hht-alpha-damping` | Part III | `split` | `newmark-hht-lab` (`hht`) | HHT-α selective high-frequency damping ρ<sub>∞</sub> = (1 + α)/(1 − α) |
| 26 | `operator-splitting` | Part III | `split` | `splitting-imex-lab` (`splitting`) | Lie-Trotter vs. Strang symmetric splitting O(Δt²) BCH cancellation |
| 27 | `imex-schemes` | Part III | `split` | `splitting-imex-lab` (`imex`) | IMEX partition y′ = f<sub>E</sub>(y) + f<sub>I</sub>(y) (explicit transport, implicit diffusion) |
| 28 | `mol-spatial-spectrum` | Part IV | `split` | `mol-spectrum-lab` (`spectrum`) | Method of Lines semi-discrete ODE u̇ = A<sub>h</sub> u & spatial eigenvalues |
| 29 | `mol-stability-overlay` | Part IV | `split` | `mol-spectrum-lab` (`overlay`) | Spectral inclusion Δt·λ<sub>k</sub>(A<sub>h</sub>) ∈ S (Δt ∝ Δx vs. Δt ∝ Δx²) |
| 30 | `von-neumann-amplification` | Part IV | `split` | `von-neumann-cfl-lab` (`polar`) | Von Neumann Fourier amplification u<sub>j</sub><sup>n</sup> = G(ξ)<sup>n</sup>e<sup>ijξ</sup>, &#124;G(ξ)&#124; ≤ 1 |
| 31 | `cfl-dispersion-wave` | Part IV | `split` | `von-neumann-cfl-lab` (`wave`) | Courant bound ν = cΔt/Δx ≤ 1, dissipation & phase speed c<sub>num</sub>/c |
| 32 | `parareal-algorithm` | Part IV | `split` | `parareal-lab` (`pipeline`) | Parareal coarse G / fine F parallel-in-time predictor-corrector |
| 33 | `parareal-speedup` | Part IV | `split` | `parareal-lab` (`speedup`) | Parareal finite termination (K ≤ P) & speedup bound S(P, K) ≤ P / (K + P/r<sub>cf</sub>) |
| 34 | `benchmark-selector` | Synthesis | `lab-wide` | `method-selector-lab` | Work-precision Pareto front ‖e(T)‖ ~ C·W<sup>−p</sup> across 4 regimes |
| 35 | `method-atlas` | Synthesis | `atlas` | None | Filterable 16-family integrator atlas linked directly to each slide |
| 36 | `references` | Synthesis | `closing` | None | 8 foundational numerical analysis monographs, papers, and ME 300C notes |

## Directory Structure

```text
time-integration-slides/
├── index.html                    # Main standalone presentation shell
├── favicon.svg                   # Complex stability region icon
├── blueprint.json                # Core specification reference
├── css/
│   ├── tokens.css                # Light Paper & Dark Studio design tokens (15px floor)
│   ├── layout.css                # Layout archetypes (hero, index, bento, flow, split, compare, lab-wide, atlas, closing)
│   └── components.css            # Swiss-editorial hero equations, key strips, takeaways, math drawers, and lab UI
└── js/
    ├── engine/
    │   └── deck-engine.js        # Slide router, labConfig dispatch, KaTeX renderer, symbol drawer, overview grid
    ├── data/
    │   └── deck-data.js          # Complete 36-slide data, 16-family atlas, 32-symbol glossary, and 8 references
    └── labs/
        ├── lab-kit.js            # Shared HiDPI canvas, plot helpers, controls, and readout widgets
        ├── timeint-kernels.js    # Numerical ODE/PDE integrators, root finders, stability polynomials, and benchmarks
        ├── stability-ode-labs.js # Labs 01–10 (Hero, IVP, Dahlquist, Theta, ERK, Adaptive RK, LMM, BDF, Stiffness, IRK)
        └── physics-pde-labs.js   # Labs 11–17 (Symplectic, Newmark/HHT, Splitting/IMEX, MOL, Von Neumann, Parareal, Pareto)
```

## Quick Start

Open `index.html` directly in any modern browser (Chrome, Firefox, Safari, Edge), or deploy the folder to any static web server. No Node toolchain or build step is required.

### Keyboard Shortcuts

- `→` / `Space` / `PageDown`: Next slide
- `←` / `PageUp`: Previous slide
- `Home` / `End`: First / last slide
- `S`: Open searchable symbol glossary drawer
- `G` or `O`: Open 36-slide overview grid
- `T`: Toggle Light Paper and Dark Studio themes
- `A`: Toggle timed autoplay (pauses automatically on lab interaction)
- `F`: Toggle fullscreen
- `?` or `H`: Show keyboard shortcut guide
- `Esc`: Close active drawer or modal

## Key References

1. E. Hairer, S. P. Nørsett & G. Wanner, *Solving Ordinary Differential Equations I (Nonstiff)*, 2nd rev. ed., Springer (1993); E. Hairer & G. Wanner, *Vol. II (Stiff and DAE)*, 2nd rev. ed., Springer (1996).
2. E. Hairer, C. Lubich & G. Wanner, *Geometric Numerical Integration*, 2nd ed., Springer (2006).
3. R. J. LeVeque, *Finite Difference Methods for Ordinary and Partial Differential Equations*, SIAM (2007).
4. J. C. Butcher, *Numerical Methods for Ordinary Differential Equations*, 3rd ed., Wiley (2016).
5. T. J. R. Hughes, *The Finite Element Method: Linear Static and Dynamic FEA*, Ch. 9, Dover (2000).
6. U. M. Ascher & L. R. Petzold, *Computer Methods for Ordinary Differential Equations and Differential-Algebraic Equations*, SIAM (1998).
7. J.-L. Lions, Y. Maday & G. Turinici (2001); M. J. Gander & S. Vandewalle, *SIAM J. Sci. Comput.* 29(2):556–578 (2007).
8. Hanfeng Zhai, [Numerical Methods for Engineering (Stanford ME 300C PDF)](https://hanfengzhai.com/file/teaching/notes/ME300C_NumMeth.pdf).
