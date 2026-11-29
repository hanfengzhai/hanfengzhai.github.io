# TPU & GPU Computing

Interactive engineering monograph and hardware simulation studio covering GPU and TPU execution architectures, memory hierarchies, roofline ceilings, mixed-precision numerics, and multi-chip collective scaling across 37 single-concept slides and 34 live interactive labs.

- **Deployment URL:** `/file/teaching/tools/tpu-gpu-computing/`
- **Architecture:** Zero-build static HTML5, CSS3, ES6, and KaTeX (`file://` and HTTPS compatible)
- **Theme System:** Dark Matte Charcoal Studio (`#141413`) and Light Archival Paper (`#F6F4EE`), enforcing a strict ≥ 15px typography floor across all visible text.

## Directory Structure

```text
tpu-gpu-slides/
├── index.html                   # App shell, top/bottom chrome, drawers, modals, defer script graph
├── favicon.svg                  # 64×64 architectural systolic array emblem
├── README.md                    # Deck documentation
├── css/
│   ├── tokens.css               # Dual-theme matte tokens, 6-part mineral accent cascade, base reset
│   ├── layout.css               # Slide archetypes (hero, bento, index, split, compare, flow, lab-wide, refs, closing) + print
│   └── components.css           # Swiss-editorial chrome, interactive lab controls, tables, drawers, modals
└── js/
    ├── engine/
    │   └── deck-engine.js       # Schema-driven slide router, math renderer, lab lifecycle, theme & print manager
    ├── data/
    │   └── deck-data.js         # Declarative 37-slide monograph schema, symbol glossary, references
    └── labs/
        ├── hw-models.js         # Analytical hardware specs, roofline, memory, precision, and collective models
        ├── lab-utils.js         # Shared HiDPI canvas, slider, pill, and readout builders
        ├── exec-labs.js         # Hero, silicon budget, SIMT warps, occupancy, systolic MXU, and GPU vs. TPU labs
        ├── mem-num-labs.js      # Coalescing, bank conflicts, roofline, tiling, FlashAttention, precision, and SciComp labs
        └── scale-synth-labs.js  # Interconnects, collectives, sharding, XLA/CUDA compilers, workload selector, and synthesis labs
```

## Deck Structure (37 Slides, 34 Single-Focus Labs across 6 Parts)

| Part | Accent | Scope |
|---|---|---|
| Overview | Cardinal (`#D14D41` / `#8C1515`) | Title stage, silicon die budget, peak FLOP/s vs. HBM wall, and 5-module visual roadmap |
| Part I: Execution Models | Cardinal (`#D14D41` / `#8C1515`) | GPU SIMT warps, branch divergence, SM occupancy ceilings, TPU systolic MXU dataflow, and Tensor Core vs. MXU comparison |
| Part II: Memory & Roofline | Teal (`#52A391` / `#175E54`) | HBM coalescing, 32-bank SRAM conflicts, arithmetic intensity I = FLOPs / Bytes, roofline ceilings, GEMM tiling, and FlashAttention |
| Part III: Numerics & SciComp | Amber (`#D49B38` / `#9A5A12`) | FP64, FP32, TF32, BF16, FP16, and FP8 bit formats, accumulation precision, iterative refinement, and SpMV/stencil scientific workloads |
| Part IV: Scaling & Compilers | Blue (`#6B96C2` / `#23538A`) | NVLink and ICI torus topologies, Ring and Tree AllReduce, data/tensor/pipeline sharding, and CUDA/Triton vs. XLA/Pallas fusion |
| Synthesis & References | Cardinal (`#D14D41` / `#8C1515`) | Workload selector playbook, key architecture papers (`refs`), and primary textbooks and technical guides (`closing`) |

## Controls & Navigation

| Key / Input | Action |
|---|---|
| `→`, `Space`, `PageDown` | Next slide |
| `←`, `PageUp` | Previous slide |
| `Home` / `End` | Jump to first / last slide |
| `S` | Open or close the per-slide and full notation glossary drawer |
| `G` or `O` | Open the 37-slide contact-sheet overview grid |
| `A` | Toggle autoplay mode (paused automatically on manual simulator interaction) |
| `T` | Switch between Dark Studio and Light Paper themes |
| `F` | Toggle fullscreen mode |
| `?` or `H` | Show keyboard shortcuts modal |
| `Esc` | Close active drawer or modal |

URL hash routing supports `#1` through `#37`, `#/0` through `#/36`, and `#<slide-id>`. Printing (`Ctrl+P` / `Cmd+P`) automatically renders all slides in archival paper styling with expanded derivation drawers.
