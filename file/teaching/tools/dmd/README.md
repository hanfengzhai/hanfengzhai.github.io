# Dynamic Mode Decomposition · Interactive Slides

A zero-build, standalone interactive slide deck and numerical studio covering Dynamic Mode Decomposition (DMD), Koopman spectral theory, delay embeddings, control, noise debiasing, and physics-informed manifold constraints.

## Opening the Deck

Open `index.html` directly in any modern browser over `file://` or HTTPS. All interactive linear algebra runs client-side with zero build step.

## Structure (18 Slides)

| Part | Slides | Core Topics |
|---|---|---|
| Intro | 01–03 | Live spectral wavefield hero, snapshot-to-forecast pipeline, 8-module overview |
| Part I · Core DMD | 04–09 | POD vs. FFT vs. DMD, snapshot SVD & Gavish-Donoho rank, Exact DMD, discrete μ vs. continuous ω spectrum, Vandermonde amplitudes, 2D vortex wake harmonics |
| Part II · Koopman & Delay | 10–12 | Koopman operator theory, Extended DMD (EDMD) observable lifting, time-delay Hankel DMD & HAVOK |
| Part III · Control, Noise & Physics | 13–16 | Actuated DMDc, fbDMD & TLS-DMD noise debiasing, spDMD (ℓ<sub>1</sub>) & mrDMD, manifold-constrained piDMD |
| Synthesis | 17–18 | 7-step DMD workflow & variant guide, 10 primary references |

## Key Files

- `index.html`: App shell, top/bottom chrome, symbol glossary drawer, 18-slide overview grid, keyboard help modal.
- `favicon.svg`: Swiss geometric complex unit-circle emblem (|μ| = 1).
- `css/tokens.css`, `css/layout.css`, `css/components.css`: Swiss-Editorial monograph design system with Dark Studio and Light Paper themes (15 px minimum font floor).
- `js/engine/deck-engine.js`: Slide navigation, URL hash routing (`#1`–`#18`, `#id`), KaTeX rendering, lab lifecycle, autoplay, and workflow sync (`window.DMD`).
- `js/data/deck-data.js`: All 18 slide definitions, per-slide and full symbol glossary (33 symbols), and 10 verified citations.
- `js/labs/dmd-linalg.js`, `js/labs/core-labs.js`, `js/labs/advanced-labs.js`: Shared linear algebra routines and live interactive numerical labs.

## Controls

- `←` / `→`, `Space`, `PageUp` / `PageDown`: Navigate slides (swipe left/right on touch screens).
- `Home` / `End`: Jump to first or last slide.
- `G` or `O`: Open the 18-slide overview grid.
- `S`: Toggle the notation and symbol glossary drawer.
- `T`: Switch between Dark Studio and Light Paper themes (saved under `dmd_theme`).
- `A`: Toggle autoplay (pauses automatically during lab interaction).
- `F`: Toggle fullscreen.
- `?` or `H`: Show keyboard shortcuts.
- `Esc`: Close open drawers or modals.
