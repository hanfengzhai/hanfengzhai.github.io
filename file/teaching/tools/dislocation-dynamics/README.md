# Dislocation Dynamics: Interactive Lab Studio

Zero-build interactive slide studio and computational physics laboratory for **Dislocation Dynamics**, built in vanilla ES6+, CSS3, KaTeX, and HTML5 Canvas.

## Architecture

- **Zero build step**: Open `index.html` directly over `file://` or host as static files on HTTPS. Scripts load in classic `defer` order with no bundler required.
- **Swiss-editorial design system**: Matte dual theme supporting **Dark Studio** (`#141413`) and **Light Paper** (`#F6F4EE`), pure square architectural framing, mineral part accents (cardinal, teal, amber, blue), and a strict 15px minimum font floor across all HTML and Canvas text.
- **Domain-generic slide engine**: `js/engine/deck-engine.js` drives all slide layouts, chrome, overview map, symbol glossary, KaTeX rendering, theme switching, and lab lifecycles declaratively from `SLIDE_DECK.DECK_DATA`.
- **Shared Canvas laboratory utilities**: `js/labs/lab-utils.js` provides DPR-aware canvas scaling, theme-adaptive diverging and heat colormaps, crystallographic dislocation symbols (`⊥` / `⊤`), vector arrows, axes, and reusable lab control shells.

## Directory Layout

```text
deck/
├── index.html               # App shell, top/bottom chrome, glossary drawer, modals
├── favicon.svg              # Square-framed edge dislocation (⊥) & Burgers circuit emblem
├── README.md                # Studio documentation
├── css/
│   ├── tokens.css           # Dark Studio & Light Paper palette tokens, 15px type floor
│   ├── layout.css           # Slide archetypes (hero, index, split, bento, compare, flow, closing) & print styles
│   └── components.css       # Chrome, lab plates, controls, tabs, math drawers, modals
└── js/
    ├── engine/
    │   └── deck-engine.js   # Domain-generic presentation engine (window.SLIDE_DECK)
    ├── data/
    │   └── deck-data.js     # Declarative slide definitions, parts, symbols, references
    └── labs/
        ├── lab-utils.js     # Shared HTML5 Canvas & DOM lab helpers (SLIDE_DECK.labUtils)
        ├── physics-labs.js  # Fundamental dislocation mechanics interactive labs
        └── ddd-labs.js      # Discrete Dislocation Dynamics & collective plasticity labs
```

## Controls & Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `→`, `Space`, `PageDown` | Next slide |
| `←`, `PageUp` | Previous slide |
| `Home` / `End` | First / last slide |
| `S` | Toggle Notation & Symbols drawer (current slide or full deck) |
| `G` or `O` | Open slide overview contact sheet |
| `T` | Switch Dark Studio / Light Paper theme |
| `A` | Toggle autoplay mode (pauses on manual lab interaction) |
| `F` | Toggle fullscreen |
| `?` or `H` | Open keyboard shortcuts guide |
| `Esc` | Close active drawer or modal |

## Themes & Printing

Press `T` (or click **Paper / Studio** in the top bar) to toggle themes; all mounted HTML5 Canvas laboratories re-render immediately via `onThemeChange(palette)`. Browser printing (`Cmd+P` / `Ctrl+P`) automatically switches to archival light paper mode, expands all `details.math-drawer` derivations, and paginates one slide per sheet.
