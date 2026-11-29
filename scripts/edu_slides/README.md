# Multi-Agent Interactive Slide Production System

Reusable static web slide framework for airy, equation-first, live-canvas technical decks. Every deck runs directly from static HTML, CSS, and classic deferred JavaScript (`file://` and HTTPS) with zero build step and zero hard-coded subject strings in the shared engine.

## 1. Five-Agent Architecture

Each slide deck moves through five specialist roles defined in [AGENTS.md](AGENTS.md):

| Stage | Specialist Role | Primary Input | Primary Output |
|---|---|---|---|
| 1 | Curriculum & Blueprint Architect | Topic brief, `templates/deck_template.json` | `scripts/edu_slides/blueprints/<slug>.json` |
| 2 | Shared Engine Builder | `templates/deck_template.json`, visual spec | `file/teaching/tools/_engine/` + `<slug>/index.html` |
| 3 | Numerical Kernel & Lab Engineer | `labSpecs[]` in blueprint, engine lab API | `<slug>/js/kernels.js`, `js/labs-*.js`, Node tests |
| 4 | Minimal-Text Slide Author | Approved blueprint JSON, `_engine` classes | `file/teaching/tools/<slug>/js/deck-data.js` |
| 5 | Math / Visual QA Critic | Built deck, blueprint, audit suite | Verified pass report and dark/light screenshots |

## 2. Directory Layout

```text
file/teaching/tools/
  _engine/
    css/
      tokens.css              # Dual theme palette, >= 15px scale, part accents
      layout.css              # Viewport grid, hero/bento/split/lab-wide/closing
      components.css          # Equation spotlight, CLI pills, drawers, airy lab chrome
    js/
      deck-engine.js          # Config-driven renderer, KaTeX hook, lab lifecycle
  <slug>/
    index.html                # Thin shell loading _engine + deck scripts
    favicon.svg               # Deck mark matching mineral accent palette
    js/
      deck-data.js            # Compiled window.EduDeck.DECK_DATA (String.raw)
      kernels.js              # Pure numerical routines (shared with Node tests)
      labs-*.js               # Interactive Canvas/SVG lab registrations

scripts/edu_slides/
  README.md                   # System overview and remote audit workflow
  AGENTS.md                   # Full 5-role operational spec and QA gates
  templates/
    deck_template.json        # Domain-agnostic blueprint JSON schema
  blueprints/
    linear-solvers.json       # Pure numerical linear algebra & PETSc solvers deck
    fdm-fvm-fem.json          # Pure PDE discretization methods deck (FDM vs. FVM vs. FEM)
  audit_deck.py               # Scope, density budget, KaTeX safety, schema, CSS audit
  test_kernels.mjs            # Node runner for exact numerical identity checks
```

## 3. Strict Two-Deck Separation & Low-Density Discipline

- **Strict two-deck separation (mutually exclusive `forbiddenConcepts[]`):**
  - **Linear Solvers (`linear-solvers`)** covers only numerical linear algebra (`Ax = b`), sparse graph fill-in, Krylov subspaces, and PETSc preconditioning. Its `forbiddenConcepts[]` blocks all PDE discretization, mesh, stencil, flux, control-volume, weak-form, Galerkin, and physics terms.
  - **Discretization Methods (`fdm-fvm-fem`)** covers only continuum-to-discrete PDE representations (FDM, FVM, FEM), geometry conformity, material jumps, and convergence rates. Its `forbiddenConcepts[]` blocks all linear solver tutorial, PETSc, Krylov, factorization, sparse format, reordering, and preconditioning terms.
- **Strictly one focus per slide:** every content slide teaches exactly one algorithm, formulation, or property (declared in its per-slide `focus` field) paired with one dedicated interactive lab.
- **Low-density `split` slide budget:**
  - Strictly **1** `.eq-card` (one spotlight equation, stacked cleanly across 1 to 2 lines).
  - At most **2** short cue bullets (`≤ 8` visible prose words each).
  - Hard ceiling of **≤ 22** visible prose words per `split` slide (target `12` to `18` words, excluding KaTeX math, collapsed `<details class="math-drawer">` blocks, and `.flag-strip` pills).
  - At most **1 to 2** compact flag pills on one single line (when relevant to the deck).
  - At most **1** optional collapsed `<details class="math-drawer">` only where genuinely useful.
- **Airy interactive labs:** maximum **1** toolbar row (`2` to `3` simple controls), maximum **3** readout chips on **1** clean bottom line, and generous canvas whitespace.
- **Zero dense catalog walls:** skip multi-card outline walls and 20-row atlas tables; use the built-in `Grid (G)` overlay for non-linear navigation.
- **Typography floor:** every visible text element, badge, canvas axis label, and mobile control stays at `≥ 15px` (`0.9375rem`).
- **Aesthetic discipline:** Swiss-editorial dark charcoal studio (`#141413`) paired with archival vellum paper (`#F6F4EE`), flat matte mineral accents (`cardinal`, `teal`, `amber`, `blue`), sharp `0px` to `2px` hairline rules, and zero left vertical accent stripes on cards.
- **Zero hard-coding:** all titles, slide counts, part labels, accent mappings, hero links, and references flow dynamically from `deck-data.js`.

## 4. Creating a New Deck

1. Copy `scripts/edu_slides/templates/deck_template.json` to `scripts/edu_slides/blueprints/<slug>.json`, define top-level `forbiddenConcepts[]` and per-slide `focus`, and author airy single-focus slides (`1` equation card, `≤ 2` bullets, `≤ 22` visible prose words) and clean lab specs (`2` to `3` controls, `≤ 3` readouts).
2. Implement pure numerical kernels in `file/teaching/tools/<slug>/js/kernels.js` and interactive labs calling `window.EduDeck.registerLab(labId, factory)`.
3. Author `file/teaching/tools/<slug>/js/deck-data.js` and `file/teaching/tools/<slug>/index.html` linking `../_engine/` assets.
4. Run all four verification gates remotely on `mc3` and inspect rendered dark/light screenshots before publishing.

## 5. Remote Verification Commands (`mc3`)

All code execution, Node math tests, Python audits, and headless browser renders run on `mc3` via SSH (never locally on the M1 Mac):

```bash
# 1. Exact numerical kernel identity tests (Node)
ssh mc3 'cd <repo_root> && node scripts/edu_slides/test_kernels.mjs --slug <slug>'

# 2. Static blueprint, forbiddenConcepts, low-density budget (<= 22 words), KaTeX safety, and CSS floor audit
ssh mc3 'cd <repo_root> && python3 scripts/edu_slides/audit_deck.py --slug <slug> --max-split-words 22'

# 3. Full static site link and asset integrity verification
ssh mc3 'cd <repo_root> && python3 scripts/verify-site.py'

# 4. Headless browser dark/light render & computed-style audit (1440x900 and 390x844)
ssh mc3 'cd <repo_root> && python3 scripts/edu_slides/audit_deck.py --slug <slug> --browser --out /tmp/slide_qa_<slug>'
```

Pull contact sheets with `scp` when visual inspection is required and verify every slide in both themes before merging.
