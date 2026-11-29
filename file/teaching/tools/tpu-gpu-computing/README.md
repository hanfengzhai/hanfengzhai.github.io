# CPU, GPU, TPU & Quantum Computing

Interactive plain-English visual guide and hardware simulation studio covering CPUs, GPUs, TPUs, memory rooflines, number formats, supercomputer scaling, compilers, and quantum computing across 46 single-concept slides and 43 live interactive labs.

- **Deployment URL:** `/file/teaching/tools/tpu-gpu-computing/`
- **Architecture:** Zero-build static HTML5, CSS3, ES6, and KaTeX (`file://` and HTTPS compatible)
- **Theme System:** Default Light Archival Paper (`#F6F4EE`) and toggleable Dark Matte Studio (`#141413`), enforcing a strict ≥ 15px typography floor across all visible text.

## Directory Structure

```text
tpu-gpu-slides/
├── index.html                   # App shell, top/bottom chrome, drawers, modals, defer script graph
├── favicon.svg                  # 64×64 architectural systolic array emblem
├── README.md                    # Deck documentation
├── css/
│   ├── tokens.css               # Dual-theme matte tokens, 6-accent semantic cascade, base reset
│   ├── layout.css               # Slide archetypes (hero, bento, index, split, compare, flow, lab-wide, refs, closing) + print
│   └── components.css           # Swiss-editorial chrome, interactive lab controls, tables, drawers, modals
└── js/
    ├── engine/
    │   └── deck-engine.js       # Schema-driven slide router, math renderer, lab lifecycle, theme & print manager
    ├── data/
    │   └── deck-data.js         # Declarative 46-slide schema, plain-English symbol glossary, verified references
    └── labs/
        ├── hw-models.js         # Analytical CPU, GPU, TPU, roofline, collective, and quantum models
        ├── lab-utils.js         # Shared HiDPI canvas, slider, pill, and readout builders
        ├── cpu-quantum-labs.js  # CPU power wall, pipeline, caches, Amdahl's Law, and 5 interactive quantum labs
        ├── exec-labs.js         # Hero, silicon die budget, GPU warps, occupancy, systolic MXU, and GPU vs. TPU labs
        ├── mem-num-labs.js      # Memory ladder, coalescing, SRAM banks, roofline, tiling, FlashAttention, formats, and physics labs
        └── scale-synth-labs.js  # Chip networks, collectives, sharding, compilers, fusion, playbook, and 4-chip advisor labs
```

## Deck Structure (46 Slides, 43 Single-Focus Labs across 8 Sections)

| Section | Accent (Light / Dark) | Scope |
|---|---|---|
| Overview (Slides 1–4) | Cardinal (`#8C1515` / `#D14D41`) | Title stage, chip silicon budget, power wall (P ∝ C·V²·f), and 6-part visual roadmap |
| Part I · CPUs (Slides 5–8) | Slate (`#3D5160` / `#8FA3B0`) | Instruction pipelines (IPC ≤ 1), L1/L2/L3 caches, Amdahl's speedup limit, and math-to-memory balance |
| Part II · GPUs & TPUs (Slides 9–16) | Cardinal (`#8C1515` / `#D14D41`) | 32-thread warps and branches, latency hiding, SM occupancy, TPU systolic grids, tile padding, and workload fit |
| Part III · Memory & Speed Limits (Slides 17–23) | Teal (`#175E54` / `#52A391`) | Memory speed ladder, 128 B coalescing, 32-bank SRAM jams, Williams roofline, block tiling, and FlashAttention |
| Part IV · Numbers & Physics (Slides 24–28) | Amber (`#9A5A12` / `#D49B38`) | IEEE-754 bit fields, BF16/FP8 range vs. precision, sparse physics grids (SpMV), FP64 solvers, and FP32 accumulation |
| Part V · Supercomputers & Compilers (Slides 29–37) | Blue (`#23538A` / `#6B96C2`) | NVSwitch vs. 3D torus meshes, AllReduce/AllToAll, Ring vs. Tree cost, ZeRO sharding, 1F1B pipelines, Triton/XLA, and fusion |
| Part VI · Quantum Computing (Slides 38–42) | Violet (`#5B3B8C` / `#9B7AD6`) | Qubits and superposition, Hadamard wave interference, Bell entanglement (2ⁿ states), decoherence noise, and Grover speedups |
| Synthesis & References (Slides 43–46) | Cardinal (`#8C1515` / `#D14D41`) | Six-step optimization ladder, CPU/GPU/TPU/Quantum workload advisor, foundational papers (`refs`), and textbooks/notes (`closing`) |

## Controls & Navigation

| Key / Input | Action |
|---|---|
| `→`, `Space`, `PageDown` | Next slide |
| `←`, `PageUp` | Previous slide |
| `Home` / `End` | Jump to first / last slide |
| `S` | Open or close the per-slide and full notation glossary drawer |
| `G` or `O` | Open the 46-slide contact-sheet overview grid |
| `A` | Toggle autoplay mode (paused automatically on manual simulator interaction) |
| `T` | Switch between Light Paper and Dark Studio themes |
| `F` | Toggle fullscreen mode |
| `?` or `H` | Show keyboard shortcuts modal |
| `Esc` | Close active drawer or modal |

URL hash routing supports `#1` through `#46`, `#/0` through `#/45`, and `#<slide-id>`. Printing (`Ctrl+P` / `Cmd+P`) automatically renders all slides in archival paper styling.
