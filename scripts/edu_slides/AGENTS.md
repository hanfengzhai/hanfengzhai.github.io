# Operational Specification: Five-Agent Interactive Slide System

This document defines the exact contracts, conceptual separation boundaries, low-density visual standards, mathematical safety rules, and verification gates governing all five specialist agents in the reusable interactive slide pipeline. Every rule here is domain-agnostic and applies identically to any `<slug>` deck.

---

## 1. Global Hard Constraints

1. **Strict Two-Deck Separation & Single-Focus Discipline (Rule #1 across all 5 agents):**
   - **One deck = one conceptual domain:** keep every deck strictly inside a single conceptual boundary. In particular, **Linear Solvers (`linear-solvers`)** and **Discretization Methods (`fdm-fvm-fem`)** are completely separate decks with mutually exclusive `forbiddenConcepts[]` lists:
     - `linear-solvers` teaches pure numerical linear algebra (`Ax = b`) and PETSc runtime solvers, forbidding all PDE discretization, mesh, stencil, flux, weak-form, Galerkin, control-volume, and physics terminology.
     - `fdm-fvm-fem` teaches continuum-to-discrete PDE discretization (FDM, FVM, FEM), forbidding all linear solver library, factorization, Krylov, sparse storage, reordering, and preconditioning terminology.
   - **One slide = strictly one focus:** every content slide teaches exactly one algorithm, formulation, property, or method, declared explicitly in its per-slide `focus` field. Never bundle multiple distinct methods onto one `split` slide.
   - **Declarative `forbiddenConcepts[]` audit:** every deck blueprint (`scripts/edu_slides/blueprints/<slug>.json`) MUST declare a top-level `forbiddenConcepts` array listing out-of-scope terms for that deck. `audit_deck.py` scans the blueprint, `deck-data.js`, `index.html`, and lab UIs automatically against `forbiddenConcepts[]`.
2. **Low-Density Airy Slide Budget (Hard Ceiling):**
   - Every `split` slide carries **strictly 1** `.eq-card`, **at most 2** cue bullets (`≤ 8` visible prose words each), **at most 22** visible prose words total (target `12` to `18` words), **at most 1 to 2** compact CLI flag pills on one single line (when relevant to the deck), and **at most 1** optional collapsed `<details class="math-drawer">` only where genuinely useful.
   - Every interactive lab uses **at most 2 to 3** simple controls on **one** clean toolbar row and **at most 3** numeric readout chips on **one** clean bottom line, preserving generous canvas whitespace.
   - Avoid dense navigation walls and multi-row catalog slides (such as 8-card outline walls or 20-row atlas tables); readers navigate decks through the built-in `Grid (G)` overview overlay.
3. **No local execution on M1 Mac:** run all Node, Python, Playwright/Chromium, and site verification scripts remotely on `mc3` via SSH. Local M1 operations are restricted to file reading, editing, `scp`/`rsync`, and lightweight `git`.
4. **Zero hard-coding in shared infrastructure:** `file/teaching/tools/_engine/`, `scripts/edu_slides/templates/deck_template.json`, and `scripts/edu_slides/audit_deck.py` contain zero hard-coded subject names, course codes, slide totals, part labels, external URLs, or lab identifiers. Every deck-specific string enters through `blueprints/<slug>.json` and `file/teaching/tools/<slug>/js/deck-data.js`.
5. **Writing hygiene across all files:** zero em dashes (use colons, commas, or parentheses), zero contrast constructions ("not X, but Y", "rather than", "instead of"), zero banned academic filler terms, and zero marketing hype.
6. **Markdown math convention:** all `.md` documentation uses Unicode math symbols (`α, β, γ, δ, ε, κ, λ, μ, π, ρ, σ, ω, Σ, Δ, Λ, Ω, ≤, ≥, ≈, ≠, ×, →, ², ³, ⊤, ⁻¹`) and HTML `<sub>`/`<sup>` tags, with zero inline or display dollar-sign LaTeX blocks.
7. **Strict typography floor:** computed font size is `≥ 15px` (`0.9375rem`) on every visible text element across desktop and mobile viewports.

---

## 2. Specialist Role Contracts

### Role 1: Curriculum & Blueprint Architect

- **Inputs:** topic brief, authoritative reference texts, and `scripts/edu_slides/templates/deck_template.json`.
- **Outputs:** `scripts/edu_slides/blueprints/<slug>.json` (complete, schema-valid blueprint).
- **Mandatory duties:**
  - Enforce Rule #1 up front: define the deck's exact conceptual boundary via top-level `forbiddenConcepts[]`, assign every slide an explicit single-concept `focus` string, and keep distinct domains in separate decks.
  - Partition the curriculum into cohesive parts with explicit `accent` tokens (`cardinal`, `teal`, `amber`, `blue`).
  - Verify every equation, asymptotic complexity bound, stability condition, convergence rate, and CLI flag against primary literature and official manuals.
  - Enforce the low-density budget on every `split` slide: strictly 1 `.eq-card`, at most 2 crisp cue bullets (`≤ 8` words each), total visible prose `≤ 22` words (target `12` to `18`), at most 1 to 2 flag pills on a single line, and optional `mathDrawer` only when secondary math adds real value.
  - Specify one dedicated interactive lab per content slide in `labSpecs[]` with at most 2 to 3 single-row controls, at most 3 single-row readouts, generous canvas margins, and testable mathematical invariants strictly free of `forbiddenConcepts[]` terms.
  - Keep all reference URLs verified; use `null` for print textbooks when no verified canonical web URL is required.

### Role 2: Shared Engine Builder

- **Inputs:** `scripts/edu_slides/templates/deck_template.json` and Section 5 visual specification.
- **Outputs:**
  - `file/teaching/tools/_engine/css/tokens.css`
  - `file/teaching/tools/_engine/css/layout.css`
  - `file/teaching/tools/_engine/css/components.css`
  - `file/teaching/tools/_engine/js/deck-engine.js`
  - Thin per-deck HTML shell `file/teaching/tools/<slug>/index.html` and `favicon.svg`.
- **Mandatory duties:**
  - Drive all chrome elements (brand badge, topbar, progress slider max, slide counter `01 / N`, overview grid legend, hero links, and closing signoff) exclusively from `window.EduDeck.DECK_DATA`, preserving generous vertical breathing room and zero horizontal overflow.
  - Apply part accents dynamically from `parts[partId].accent` via CSS custom properties (`--part-accent`, `--part-soft`, `--part-border`), supporting any number of parts.
  - Expose `window.EduDeck.registerLab(labId, factoryFn)`, `getThemePalette()`, `goToSlide(target)`, `renderMath(el)`, and `registerAnimationLoop(fn)` cleanly.
  - Support classic `<script defer>` loading so decks open cleanly over both `file://` and HTTPS with zero bundler.
  - Provide keyboard navigation (`←`/`→`, `Space`, `Home`/`End`, `S` symbols drawer, `G`/`O` overview grid, `T` theme toggle, `A` autoplay, `F` fullscreen, `?`/`H` help, `Esc` close) and touch-safe mobile breakpoints.

### Role 3: Numerical Kernel & Lab Engineer

- **Inputs:** `labSpecs[]` in `scripts/edu_slides/blueprints/<slug>.json` and the engine lab API.
- **Outputs:**
  - Pure numerical library `file/teaching/tools/<slug>/js/kernels.js` (dual browser-global and CommonJS/ESM Node export).
  - Interactive lab modules `file/teaching/tools/<slug>/js/labs-*.js`.
  - Deterministic mathematical verification suite `scripts/edu_slides/test_kernels.mjs` (or per-deck test module invoked by it).
- **Mandatory duties:**
  - Build one dedicated interactive lab per content slide matched strictly to that slide's `focus`, using domain-pure problem generators and keeping zero `forbiddenConcepts[]` terms in controls, legends, titles, or readouts.
  - Keep lab chrome airy: at most 2 to 3 simple controls on one clean toolbar row, at most 3 compact readouts on one clean bottom row, and generous whitespace around plotted curves and diagrams.
  - Compute every plot, decomposition, discretization profile, error rate, spectrum, and metric from real numerical routines in `kernels.js`. Zero faked, hand-drawn, or hard-coded output curves.
  - Support live HiDPI `<canvas>` scaling (`window.devicePixelRatio`), `ResizeObserver` redraws, and immediate dark/light re-theming via `api.getPalette()`.
  - Keep canvas font sizes `≥ 15px` (CSS pixels) for axis titles, tick labels, annotations, and legends, with zero label overlap.
  - Pause animation loops automatically when a slide is inactive or the browser tab is hidden (`document.hidden`).
  - Handle singular, indefinite, high-Péclet, or extreme slider states gracefully (clear diagnostic status, zero `NaN` canvas draws, zero uncaught exceptions).

### Role 4: Minimal-Text Slide Author

- **Inputs:** validated `scripts/edu_slides/blueprints/<slug>.json` and `_engine` CSS component catalog.
- **Outputs:** `file/teaching/tools/<slug>/js/deck-data.js` and deck metadata in `file/teaching/tools/<slug>/index.html`.
- **Mandatory duties:**
  - Preserve each slide's single-focus boundary and verify zero `forbiddenConcepts[]` leakage across visible prose, equations, drawers, and symbol definitions.
  - Compile the blueprint into a clean IIFE assigning `window.EduDeck.DECK_DATA`, using `const R = String.raw;` for every HTML or KaTeX template literal.
  - Preserve the low-density structure strictly: 1 `.eq-card` per `split` slide, at most 2 cue bullets (`≤ 8` words each), `≤ 22` visible prose words, at most 1 to 2 flag pills on one line, and optional `<details class="math-drawer">` only when present in the blueprint.
  - Keep `lab-wide` synthesis slides free of redundant top flag pills or banner equations above the workbench.
  - Verify every KaTeX string against the HTML safety rules in Section 4.
  - Synchronize per-slide `symbols[]` chips with `allSymbols[]` so the slide footnote bar and global glossary stay consistent.

### Role 5: Math / Visual QA Critic

- **Inputs:** complete `file/teaching/tools/<slug>/`, `blueprints/<slug>.json`, and verification scripts.
- **Outputs:** structured pass/fail QA audit report and dark/light rendered screenshot verification.
- **Mandatory duties:**
  - Execute all four verification gates in Section 6 on `mc3`.
  - Audit Single-Focus, Two-Deck Separation, and Low-Density compliance: confirm every slide carries a valid `focus`, zero `forbiddenConcepts[]` terms appear in the blueprint, `deck-data.js`, or lab UIs, every `split` slide has strictly 1 `.eq-card`, at most 2 bullets (`≤ 8` words), and `≤ 22` visible prose words, and every lab stays within 1 toolbar row (2 to 3 controls) and 3 readouts.
  - Audit mathematical consistency between visible slide equations, `math-drawer` formulas, `kernels.js` implementations, and live numeric readouts.
  - Open rendered desktop (`1440×900`) and mobile (`390×844`) captures in both dark studio and light paper themes to verify airy spacing, zero clipping, zero horizontal KaTeX scrollbars, zero text overlap, zero broken KaTeX, and legible `≥ 15px` typography.
  - Reject any deck with unresolved gate failures, concept-mixing violations, density budget violations, or visual defects.

---

## 3. Low-Density Minimal-Text Budget Table

Visible prose word count excludes: (a) all KaTeX math expressions, (b) collapsed `<details class="math-drawer">` content, (c) monospace CLI flag pills inside `.flag-strip`, and (d) interactive lab numeric readouts.

| Layout Type | Target Visible Prose Words | Hard Ceiling | Structural & Lab Cap |
|---|---:|---:|---|
| `hero` | 10 to 20 | 28 | Title + 1-line subtitle + compact links + ambient canvas |
| `bento` | 18 to 30 | 36 | 1-line lead + 4 ultra-short 1-line cards (≤ 6 prose words each) + 1 clean lab (2 to 3 controls, ≤ 3 readouts) |
| `split` (standard content) | 12 to 18 | 22 | 1 focus + **1** `.eq-card` + **≤ 2** cue bullets (**≤ 8** words each) + ≤ 2 single-line flag pills + optional `math-drawer` + 1 airy lab (**1** toolbar row of 2 to 3 controls, **≤ 3** readout chips) |
| `lab-wide` | 8 to 16 | 20 | 1-line lead (zero redundant top flag pills or banner equations) + full-width lab (1 toolbar row, ≤ 3 readout chips) |
| `closing` | 8 to 16 | 22 | 1-line lead + structured reference cards + short signoff |

Hard authoring rules for standard (`split`) slides:
- Strictly 1 conceptual focus and strictly 1 `.eq-card` per slide.
- At most 2 cue bullets per slide; each bullet follows `<strong>Short cue:</strong> concise fact.` at `≤ 8` visible prose words total (including the lead).
- Total visible prose words (including the `.eq-label` title and both cue bullets) target `12` to `18` words and never exceed `22`.
- Zero multi-sentence paragraphs outside collapsed drawers.
- Stack wide display equations cleanly across two short lines via `aligned` so `.eq-card` blocks stay centered with zero horizontal scrollbars.
- Place auxiliary derivations or secondary formulas inside `<details class="math-drawer">` only when genuinely useful.
- Skip dense catalog walls (`outline` grids, 20-row `atlas` tables); rely on the built-in `Grid (G)` navigator.

---

## 4. KaTeX Safety Rules

1. **Always use `String.raw` in JavaScript:** declare `const R = String.raw;` at the top of `deck-data.js` and prefix every template string containing LaTeX with `R`. Plain JS strings silently corrupt `\f` (`\frac`), `\t` (`\top`, `\text`), `\b` (`\begin`, `\beta`), `\r` (`\rho`, `\right`), and `\n` (`\nabla`, `\neq`).
2. **Never place raw `<` or `>` inside KaTeX math embedded in HTML:** HTML parsers treat `<` inside math as an opening tag and truncate the formula. Always write `\lt`, `\gt`, `\le`, `\ge`, `\langle`, and `\rangle`.
3. **Escape HTML entities cleanly outside math:** write `&amp;` in HTML text labels and titles while leaving raw `&` column alignment markers inside `aligned` and `bmatrix` display math blocks.
4. **Prevent horizontal KaTeX overflow:** split wide display equations across two lines with `\begin{aligned} ... \\[4pt] ... \end{aligned}` so equations fit comfortably inside `split` columns at both desktop and mobile widths.
5. **Strict QA rendering:** the live runtime uses `throwOnError: false` for resilience, while `audit_deck.py` and headless browser QA assert zero `.katex-error` nodes and zero unrendered math delimiters across every slide (including expanded `math-drawer` elements and the `allSymbols` glossary).
6. **No unexpanded placeholders or malformed braces:** verify balanced `{` / `}` groups, valid `\left` / `\right` pairs, and clean `\mathrm{...}` / `\texttt{...}` operators.

---

## 5. Visual Aesthetics Specification

### 5.1 Dual-Theme Palette (Swiss-Editorial Monograph)

| Token | Dark Studio (`data-theme="dark"`) | Archival Vellum (`data-theme="light"`) | Role |
|---|---|---|---|
| `--bg` | `#141413` | `#F6F4EE` | Primary stage background |
| `--surface` | `#1C1C1A` | `#FFFFFF` | Card and panel background |
| `--surface-2` | `#242421` | `#EAE6DC` | Control tracks and secondary inset |
| `--canvas-bg` | `#111110` | `#FCFBF8` | Numerical lab plot canvas |
| `--ink` | `#E6E2D8` | `#1A1917` | Primary body ink |
| `--ink-strong` | `#F5F2EB` | `#0F0E0D` | Headings and emphasized math |
| `--ink-muted` | `#9E988C` | `#5C5850` | Labels, metadata, axes |
| `--cardinal` | `#D14D41` | `#8C1515` | Primary accent / Part I |
| `--teal` | `#52A391` | `#175E54` | Secondary accent / Part II |
| `--amber` | `#D49B38` | `#9A5A12` | Tertiary accent / Part III |
| `--blue` | `#6B96C2` | `#23538A` | Synthesis accent / Part IV |

### 5.2 Structural Geometry and Typography

- **Fonts:** `IBM Plex Sans` (UI, headings, cue bullets) and `IBM Plex Mono` (CLI flag pills, numeric readouts with `font-variant-numeric: tabular-nums`).
- **Minimum font size:** `15px` (`0.9375rem`) hard floor across all elements, including pills, badges, footnote symbol strips, drawer labels, and `<canvas>` annotations.
- **Borders and cards:** uniform `1px solid var(--border)` hairline framing with `0px` to `2px` radii. Accent emphasis uses subtle uniform border color (`--part-border`) or a quiet header kicker.
- **Explicit visual bans:**
  - Zero colored vertical accent bars on the left edge of cards, equation boxes, or callouts.
  - Zero gradient background washes, glowing neon dropshadows, or glassmorphism blur overlays.
  - Zero stacked double equation walls or multi-row control clutter inside interactive labs.
  - Zero bold-heavy walls of text; reserve `font-weight: 600` strictly for short cue leads and headings.

---

## 6. Mandatory Verification Gates

Every deck must pass all four gates sequentially on `mc3` before release. Skipping any gate or claiming success from syntax checks alone is prohibited.

| Gate | Script / Command (on `mc3`) | Pass Criteria |
|---|---|---|
| Gate 1 · Math Identity Tests | `node scripts/edu_slides/test_kernels.mjs --slug <slug>` | 100% pass across all numerical kernels: exact algebraic residuals, conservation identities, convergence rates, orthogonality bounds, and pitfall diagnostics. |
| Gate 2 · Static, Scope & Density Audit | `python3 scripts/edu_slides/audit_deck.py --slug <slug> --max-split-words 22` | Valid JSON/JS structure; blueprint declares `forbiddenConcepts[]` and per-slide `focus`; zero occurrences of any `forbiddenConcepts[]` term across blueprint, `deck-data.js`, and labs; every `split` slide has strictly 1 `.eq-card`, `≤ 2` cue bullets (`≤ 8` words each), and `≤ 22` visible prose words; zero raw `<`/`>` inside KaTeX; zero banned writing strings; all `labId` and `targetId` links resolve; CSS/JS min font `≥ 15px`. |
| Gate 3 · Site Integrity | `python3 scripts/verify-site.py` | Zero broken internal links, zero missing static assets, valid HTML shell wiring. |
| Gate 4 · Browser Visual & Interactive QA | `python3 scripts/edu_slides/audit_deck.py --slug <slug> --browser --out /tmp/slide_qa_<slug>` | Zero console/page errors; zero `.katex-error` elements; zero horizontal overflow or KaTeX scrollbars at `1440×900` and `390×844`; computed `fontSize ≥ 15px` on all visible text; every lab renders airy non-blank visuals with 1 toolbar row and ≤ 3 readouts and updates live on interaction; dark and light screenshot review completed. |

---

## 7. Multi-Agent Handoff Protocol

1. **Blueprint freeze:** Role 1 delivers `blueprints/<slug>.json` with explicit `forbiddenConcepts[]`, per-slide `focus`, single-equation `split` slides (`≤ 22` words), and low-density lab specs; Roles 2, 3, and 4 consume it as the single source of truth.
2. **Parallel build:** Role 2 maintains `_engine/` and `<slug>/index.html`, Role 3 builds `kernels.js` + `labs-*.js` + Node tests, and Role 4 compiles `deck-data.js` concurrently.
3. **Critic loop:** Role 5 runs Gates 1 through 4 on `mc3`. Any failure routes directly back to the responsible role (math mismatch to Role 3, prose/KaTeX/scope issue to Role 4, layout/CSS issue to Role 2, conceptual mixing or density violation to Role 1) until all four gates pass cleanly.
