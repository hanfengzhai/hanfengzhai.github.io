# TPU & GPU Computing

Interactive engineering monograph and hardware simulation studio covering GPU and TPU execution architectures, memory hierarchies, roofline ceilings, mixed-precision numerics, and multi-chip collective scaling.

- **Deployment URL:** `/file/teaching/tools/tpu-gpu-computing/`
- **Architecture:** Zero-build static HTML5, CSS3, ES6, and KaTeX (`file://` and HTTPS compatible)
- **Theme System:** Dark Matte Charcoal Studio (`#141413`) and Light Archival Paper (`#F6F4EE`), enforcing a strict ≥ 15px typography floor across all visible text.

## Directory Structure

```text
tpu-gpu-slides/
├── index.html                    # App shell, top/bottom chrome, drawers, modals, defer script graph
├── favicon.svg                   # 64×64 architectural systolic array emblem
├── README.md                     # Deck documentation
├── css/
│   ├── tokens.css                # Dual-theme matte tokens, 6-part mineral accent cascade, base reset
│   ├── layout.css                # Slide archetypes (hero, bento, index, split, compare, flow, lab-wide, closing) + print
│   └── components.css            # Swiss-editorial chrome, interactive lab controls, tables, drawers, modals
└── js/
    ├── engine/
    │   └── deck-engine.js        # Schema-driven slide router, math renderer, lab lifecycle, theme & print manager
    ├── data/
    │   └── deck-data.js          # Declarative 18-slide monograph schema, symbol glossary, references
    └── labs/
        ├── hw-models.js          # Analytical hardware specs, roofline, memory, precision, and collective models
        ├── lab-utils.js          # Shared HiDPI canvas, slider, pill, and readout builders
        ├── arch-memory-labs.js   # Execution model, systolic array, SIMT warp, HBM/SRAM, and roofline labs
        └── numerics-scale-labs.js # Precision format, quantization, compiler fusion, and collective scaling labs
```

## Deck Structure (18 Slides across 6 Parts)

| Part | Accent | Scope |
|---|---|---|
| Intro | Cardinal (`#D14D41` / `#8C1515`) | Title stage, motivation, and 18-slide visual roadmap |
| Part I: Architecture & Execution | Cardinal (`#D14D41` / `#8C1515`) | GPU SIMT streaming multiprocessors, Tensor Cores, TPU MXU systolic arrays, and dataflow comparison |
| Part II: Memory & Roofline | Teal (`#52A391` / `#175E54`) | HBM bandwidth, SRAM/VMEM tiling, arithmetic intensity I = FLOPs / Bytes, and operational roofline limits |
| Part III: Numerics & Compilers | Amber (`#D49B38` / `#9A5A12`) | FP32, TF32, BF16, FP16, FP8 bit layouts, dynamic range, accumulation error, and kernel fusion |
| Part IV: Interconnects & Scale | Blue (`#6B96C2` / `#23538A`) | NVLink, ICI torus topology, Ring and Tree AllReduce, sharding, and strong/weak scaling efficiency |
| Synthesis | Cardinal (`#D14D41` / `#8C1515`) | Hardware selection synthesis, workload diagnostics, and primary literature references |

## Controls & Navigation

| Key / Input | Action |
|---|---|
| `→`, `Space`, `PageDown` | Next slide |
| `←`, `PageUp` | Previous slide |
| `Home` / `End` | Jump to first / last slide |
| `S` | Open or close the per-slide and full notation glossary drawer |
| `G` or `O` | Open the 18-slide contact-sheet overview grid |
| `A` | Toggle autoplay mode (paused automatically on manual simulator interaction) |
| `T` | Switch between Dark Studio and Light Paper themes |
| `F` | Toggle fullscreen mode |
| `?` or `H` | Show keyboard shortcuts modal |
| `Esc` | Close active drawer or modal |

URL hash routing supports `#1` through `#18`, `#/0` through `#/17`, and `#<slide-id>`. Printing (`Ctrl+P` / `Cmd+P`) automatically renders all slides in archival paper styling with expanded derivation drawers.
