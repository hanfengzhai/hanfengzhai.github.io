# Time-Integration Methods & Stability

Interactive 20-slide educational presentation and 17-lab numerical studio covering ODE and PDE time-integration theory, linear and nonlinear stability, stiffness, geometric structure preservation, Method of Lines spectra, Von Neumann dispersion analysis, and Parareal parallel-in-time integration.

- **Author:** Hanfeng Zhai (Department of Mechanical Engineering, Stanford University)
- **Companion Course Notes:** [Numerical Methods for Engineering (Stanford ME 300C PDF)](https://hanfengzhai.com/file/teaching/notes/ME300C_NumMeth.pdf) | [Notes Page](https://hanfengzhai.com/note)
- **Architecture:** Zero-build static HTML/CSS/JS with classic `defer` scripts (works identically over `file://` and HTTPS) and KaTeX 0.16.11 equation rendering.

## Features

- **Minimal-text Swiss-editorial design:** Crisp equations, compact property chips, collapsed derivation drawers (`<details class="math-drawer">`), and dominant interactive canvas labs.
- **17 live numerical labs:** Direct complex z-plane dragging (`z = λΔt`), live θ-method morphing, Butcher tableau overlays, Gustafsson PI adaptive step control, LMM unit-circle root tracking, BDF1–7 `A(α)` wedge explorer, stiff benchmarks (Curtiss-Hirschfelder, Van der Pol, Robertson), IRK order reduction, Hamiltonian energy drift, Newmark-β / HHT-α spectral damping, Strang / IMEX splitting, MOL eigenvalue clouds, Von Neumann wave dispersion, Parareal slice convergence, and a live Work-Precision Pareto workbench.
- **Dual themes & navigation:** Dark Studio and archival Light Paper mode (`T`), searchable 32-symbol notation drawer (`S`), 20-slide overview grid (`G` / `O`), timed autoplay (`A`), fullscreen (`F`), keyboard help (`?`), and print support that automatically expands collapsed derivations.

## Slide & Lab Map (20 Slides, 17 Labs)

| # | Slide ID | Part | Layout | Lab ID | Core Topic & Formula |
|---:|---|---|---|---|---|
| 01 | `hero` | Intro | `hero` | `hero-stability-phase` | Live z-plane stability regions (&#124;R(z)&#124; ≤ 1) & phase portraits |
| 02 | `roadmap` | Intro | `index` | None | 8 clickable visual modules across 4 thematic parts |
| 03 | `ivp-convergence` | Intro | `bento` | `ivp-discretization-lab` | Discrete flow y<sub>n+1</sub> = Φ<sub>Δt</sub>(y<sub>n</sub>), LTE/GTE O(Δt<sup>p</sup>), equivalence theorem |
| 04 | `dahlquist-stability` | Part I | `split` | `dahlquist-stability-lab` | Dahlquist test ODE y′ = λy, z = λΔt, &#124;R(z)&#124; ≤ 1, A-stability |
| 05 | `theta-method` | Part I | `split` | `euler-theta-lab` | θ-method R(z) = (1 + (1 − θ)z) / (1 − θz), FE, CN, BE (θ ∈ [0, 1]) |
| 06 | `explicit-rk` | Part I | `split` | `rk-family-lab` | Explicit RK1–4, Butcher stage barriers, Shu-Osher SSP-RK3 |
| 07 | `adaptive-rk` | Part I | `split` | `adaptive-rk-lab` | Embedded BS23 / RKF45 / DOPRI5(4), FSAL reuse, Gustafsson PI control |
| 08 | `lmm-root` | Part II | `split` | `lmm-rootlocus-lab` | Linear multistep root condition, boundary locus ρ(e<sup>iθ</sup>)/σ(e<sup>iθ</sup>), 1st barrier |
| 09 | `bdf-methods` | Part II | `split` | `bdf-stiff-lab` | BDF1–6 A(α) wedges (90° to 17.8°), Dahlquist 2nd barrier (p ≤ 2), BDF7 instability |
| 10 | `stiffness-al` | Part II | `compare` | `stiffness-lab` | A-stability (&#124;R(∞)&#124; = 1) vs. L-stability (R(∞) = 0) on stiff benchmarks |
| 11 | `irk-sdirk` | Part II | `split` | `irk-sdirk-lab` | Gauss-Legendre (2s), Radau IIA (2s − 1), Alexander SDIRK2 (γ = 1 − √2/2) |
| 12 | `symplectic` | Part III | `split` | `symplectic-lab` | Symplectic 2-form dq ∧ dp, Störmer-Verlet (ωΔt &lt; 2), shadow Hamiltonian |
| 13 | `newmark-hht` | Part III | `split` | `newmark-hht-lab` | Newmark-β (2β ≥ γ ≥ ½), HHT-α (α ∈ [−⅓, 0]), spectral radius ρ<sub>∞</sub> |
| 14 | `splitting-imex` | Part III | `split` | `splitting-imex-lab` | Lie-Trotter, Strang O(Δt²) BCH cancellation, IMEX-SBDF2 |
| 15 | `mol-spectrum` | Part IV | `split` | `mol-spectrum-lab` | Method of Lines Δt·λ(A<sub>h</sub>) ∈ S, diffusion O(Δx<sup>−2</sup>), advection spectra |
| 16 | `von-neumann` | Part IV | `split` | `von-neumann-cfl-lab` | Von Neumann &#124;G(ξ)&#124; ≤ 1, CFL &#124;ν&#124; ≤ 1, FTCS r ≤ ½, dissipation & dispersion |
| 17 | `parareal` | Part IV | `split` | `parareal-lab` | Parareal G / F predictor-corrector, finite termination (n ≤ k), speedup S &lt; N<sub>t</sub>/K |
| 18 | `benchmark-selector` | Synthesis | `lab-wide` | `method-selector-lab` | Work-precision Pareto front ‖e(T)‖ ~ C·W<sup>−p</sup> across 4 regimes |
| 19 | `method-atlas` | Synthesis | `atlas` | None | Filterable 16-family integrator atlas linked directly to each lab |
| 20 | `references` | Synthesis | `closing` | None | 8 foundational numerical analysis monographs, papers, and ME 300C notes |

## Directory Structure

```text
time-integration-slides/
├── index.html                    # Main standalone presentation shell
├── favicon.svg                   # Complex stability region icon
├── blueprint.json                # Full slide, equation, and lab specification
├── css/
│   ├── tokens.css                # Dark Studio & Light Paper design tokens (15px floor)
│   ├── layout.css                # 9 layout archetypes (hero, index, bento, flow, split, compare, lab-wide, atlas, closing)
│   └── components.css            # Swiss-editorial cards, tag strips, math drawers, chrome, and lab UI
└── js/
    ├── engine/
    │   └── deck-engine.js        # Slide router, KaTeX renderer, symbol drawer, overview grid, keyboard/touch controls
    ├── data/
    │   └── deck-data.js          # Complete 20-slide data, 16-family atlas, 32-symbol glossary, and 8 references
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
- `G` or `O`: Open 20-slide overview grid
- `T`: Toggle Dark Studio and Light Paper themes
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
