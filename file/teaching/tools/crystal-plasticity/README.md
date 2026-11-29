# Crystal Plasticity Models: Interactive Slide Studio

Interactive 21-slide HTML deck and numerical lab studio covering crystal plasticity models, built with KaTeX 0.16.11 and zero-build vanilla HTML, CSS, and JavaScript.

## Topics Covered

- **Part I: Kinematics & Slip**: Multiplicative deformation gradient (F = F<sup>e</sup> F<sup>p</sup>), plastic velocity gradient, crystallographic slip systems (FCC, BCC, HCP), and Schmid resolution.
- **Part II: Constitutive Models**: Rate-independent vs viscoplastic power-law flow, Voce and Kocks-Mecking hardening, dislocation-density models, backstress and kinematic hardening, and non-Schmid or twinning extensions.
- **Part III: Scale & Solvers**: Strain-gradient and GND size effects, Taylor/Sachs/self-consistent homogenization, CPFEM vs FFT spectral solvers, and implicit return-mapping integration.
- **Synthesis**: Model selection guidance, interactive diagnostics, and reference bibliography.

## Structure

- `index.html`: Slide viewport, top and bottom chrome bars, symbol glossary drawer, 21-slide overview grid, and keyboard shortcuts modal.
- `favicon.svg`: Square crystallographic slip-plane and Burgers arrow emblem.
- `css/tokens.css`, `css/layout.css`, `css/components.css`: Swiss-editorial design tokens (dark matte charcoal and light archival vellum themes), strict ≥ 15px typography floor, responsive breakpoints, and print styles.
- `js/engine/deck-engine.js`: Slide navigation, URL hash routing (`#1`..`#21` and `#/0`..`#/20`), KaTeX auto-rendering, symbol glossary filtering, light-paper default with theme persistence (`cpdeck_theme_v2`), and lab lifecycle under `window.CPDECK`.
- `js/data/deck-data.js`: All 21 slides, deck metadata, symbol glossary, and bibliography.
- `js/labs/lab-utils.js`, `js/labs/core-cp-labs.js`, `js/labs/advanced-cp-labs.js`: Shared canvas helpers and 19 interactive HTML5 Canvas numerical labs.

## View Locally

Open `index.html` directly in any modern browser, or serve the directory over a static HTTP server. No bundler or build step is required.

## Controls

- `←` / `→` / `Space` / `PageUp` / `PageDown`: Previous and next slide
- `Home` / `End`: Jump to first or last slide
- `S`: Open symbol glossary drawer
- `G` or `O`: Open 21-slide overview grid
- `T`: Switch dark studio and light archival paper themes
- `A`: Toggle autoplay
- `F`: Toggle fullscreen
- `?` or `H`: Show keyboard shortcuts
- `Esc`: Close open drawers and modals
