(function () {
  'use strict';

  const R = String.raw;
  const TPUGPU = (window.TPUGPU = window.TPUGPU || {});

  const PAPER_REFS = [
    {
      kind: 'TPU Architecture',
      title: 'In-Datacenter Performance Analysis of a Tensor Processing Unit',
      citation: 'N. P. Jouppi et al., ISCA 2017.',
      url: 'https://arxiv.org/abs/1704.04760',
      linkLabel: 'arXiv'
    },
    {
      kind: 'Performance Modeling',
      title: 'Roofline: An Insightful Visual Performance Model for Multicore Architectures',
      citation: 'S. Williams, A. Waterman, and D. Patterson, Communications of the ACM, 52(4), 2009.',
      url: 'https://doi.org/10.1145/1498765.1498785',
      linkLabel: 'DOI'
    },
    {
      kind: 'IO-Aware Kernels',
      title: 'FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness',
      citation: 'T. Dao, D. Y. Fu, S. Ermon, A. Rudra, and C. Ré, NeurIPS 2022.',
      url: 'https://arxiv.org/abs/2205.14135',
      linkLabel: 'arXiv'
    },
    {
      kind: 'Quantum Computing',
      title: 'Quantum Computing in the NISQ era and beyond',
      citation: 'J. Preskill, Quantum 2, 79, 2018.',
      url: 'https://arxiv.org/abs/1801.00862',
      linkLabel: 'arXiv'
    }
  ];

  const GUIDE_REFS = [
    {
      kind: 'GPU Textbook',
      title: 'Programming Massively Parallel Processors (4th ed.)',
      citation: 'W. W. Hwu, D. B. Kirk, and I. El Hajj, Morgan Kaufmann, 2022.',
      url: null
    },
    {
      kind: 'Scaling Handbook',
      title: 'How to Scale Your Model: A Systems View of LLMs on TPUs',
      citation: 'J. Austin et al., Google DeepMind JAX Scaling Book.',
      url: 'https://jax-ml.github.io/scaling-book/',
      linkLabel: 'Open Book'
    },
    {
      kind: 'Quantum Textbook',
      title: 'Quantum Computation and Quantum Information (10th Anniversary ed.)',
      citation: 'M. A. Nielsen and I. L. Chuang, Cambridge University Press, 2010.',
      url: null
    },
    {
      kind: 'Course Notes',
      title: 'Principles of Large-Scale Machine Learning (Course Notes)',
      citation: 'Hanfeng Zhai, Stanford University.',
      url: 'https://hanfengzhai.com/file/teaching/notes/LargeScaleML_note.pdf',
      linkLabel: 'PDF'
    }
  ];

  TPUGPU.DECK_DATA = {
    meta: {
      title: 'CPU, GPU, TPU & Quantum Computing',
      eyebrow: 'Educational Tools · Computing Hardware',
      badge: '46 Slides · 43 Live Labs',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      ctaLabel: 'Start Exploring →',
      canvasHint: 'Move pointer across the stage to steer systolic wavefronts and warp execution lanes.',
      themeStorageKey: 'tpugpu_theme_v2',
      siteHomeUrl: 'https://hanfengzhai.com/note',
      notesUrl: 'https://hanfengzhai.com/note',
      closingKicker: 'Educational Tools · Modern Computing',
      closingHeading: 'Hardware meets math.',
      closingSub: 'Press <kbd>S</kbd> for the symbol glossary, <kbd>G</kbd> for the 46-slide grid, or toggle dark studio mode with <kbd>T</kbd>.',
      heroLinks: [
        { label: 'All Notes & Tools', url: 'https://hanfengzhai.com/note' },
        { label: 'Large-Scale ML Notes (PDF)', url: 'https://hanfengzhai.com/file/teaching/notes/LargeScaleML_note.pdf' }
      ]
    },

    parts: {
      intro: { label: 'The Problem', shortLabel: 'Problem' },
      'part-cpu': { label: 'Part I · Solving Latency (CPUs)', shortLabel: 'I · CPUs' },
      'part-1': { label: 'Part II · Solving Parallel Math (GPUs & TPUs)', shortLabel: 'II · GPU & TPU' },
      'part-2': { label: 'Part III · Breaking the Memory Wall', shortLabel: 'III · Memory' },
      'part-3': { label: 'Part IV · Trading Precision for Speed', shortLabel: 'IV · Numbers' },
      'part-4': { label: 'Part V · Scaling Beyond One Chip', shortLabel: 'V · Scaling' },
      'part-quantum': { label: 'Part VI · Solving Exponential Spaces (Quantum)', shortLabel: 'VI · Quantum' },
      synthesis: { label: 'Matching Problems to Chips', shortLabel: 'Synthesis' }
    },

    slides: [
      // ======================================================================
      // The Problem (intro): 4 slides
      // ======================================================================

      // 01. Hero
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-systolic-warp',
        title: 'CPU, GPU, TPU &amp; Quantum Computing',
        plainTitle: 'CPU, GPU, TPU & Quantum Computing',
        subtitle: 'Matching real compute problems to CPUs, GPUs, TPUs, supercomputers, and quantum hardware.',
        overviewHint: 'Title & Live Stage',
        symbols: []
      },

      // 02. The problem: faster clocks hit a heat wall
      {
        id: 'cpu-wall',
        partId: 'intro',
        layout: 'split',
        labId: 'cpu-power-wall-lab',
        title: 'The problem: faster clocks hit a heat wall',
        plainTitle: 'The problem: the clock heat wall',
        lead: 'Single-core clocks hit a power limit while AI and physics workloads exploded, forcing specialized parallel chips.',
        overviewHint: 'The Clock & Power Wall',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Chip Power</div>
            <div>$$P \propto C V^2 f$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Heat wall:</strong> pushing clock speed $f$ and voltage $V$ spikes heat fast.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P$`, short: 'Dynamic power', desc: R`Heat and electrical power burned per second as transistors switch on and off.` },
          { sym: R`$f$`, short: 'Clock frequency', desc: R`How many billion ticks (GHz) per second a processor core runs.` },
          { sym: R`$V, C$`, short: 'Voltage & capacitance', desc: R`Operating voltage $V$ and circuit switching capacitance $C$; power rises as $V^2$.` }
        ]
      },

      // 03. The hardware answer: specialize chip area
      {
        id: 'die-budget',
        partId: 'intro',
        layout: 'split',
        labId: 'die-budget-lab',
        title: 'The hardware answer: specialize chip area',
        plainTitle: 'Specializing chip area',
        lead: 'CPUs spend silicon on fast control for sequential tasks; GPUs and TPUs pack math units for parallel workloads.',
        overviewHint: 'CPU vs. GPU vs. TPU Silicon',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>CPUs:</strong> big caches and control circuits finish one task fast.</li>
            <li><strong>GPUs &amp; TPUs:</strong> thousands of math units crunch huge arrays together.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{CPU}$`, short: 'Central Processing Unit', desc: R`General-purpose processor built with large caches and smart branch logic to finish individual tasks quickly.` },
          { sym: R`$\text{GPU}$`, short: 'Graphics Processing Unit', desc: R`Massively parallel chip running thousands of lightweight threads at once for graphics, physics, and AI.` },
          { sym: R`$\text{TPU}$`, short: 'Tensor Processing Unit', desc: R`Custom AI chip centered on large matrix-multiply grids (systolic arrays) for dense linear algebra.` }
        ]
      },

      // 04. Six bottlenecks we solve
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Six bottlenecks we solve',
        plainTitle: 'Six bottlenecks we solve',
        lead: 'Each part tackles one barrier: latency, parallel math, memory bandwidth, precision, multi-chip scale, and exponential spaces.',
        overviewHint: '6-Part Problem Roadmap',
        outlineItems: [
          {
            partId: 'part-cpu',
            partTag: 'Part I',
            title: 'Solving Latency (CPUs)',
            summary: 'Pipelines, fast caches, Amdahl’s limit, and speed gaps.',
            targetId: 'cpu-pipeline'
          },
          {
            partId: 'part-1',
            partTag: 'Part II',
            title: 'Solving Parallel Math (GPUs & TPUs)',
            summary: 'Thread teams, core limits, and systolic array math.',
            targetId: 'simt-divergence'
          },
          {
            partId: 'part-2',
            partTag: 'Part III',
            title: 'Breaking the Memory Wall',
            summary: 'Memory ladders, clean reads, rooflines, and FlashAttention.',
            targetId: 'memory-ladder'
          },
          {
            partId: 'part-3',
            partTag: 'Part IV',
            title: 'Trading Precision for Speed',
            summary: 'Decimal bit formats, sparse grids, and mixed precision.',
            targetId: 'fp-bits'
          },
          {
            partId: 'part-4',
            partTag: 'Part V',
            title: 'Scaling Beyond One Chip',
            summary: 'Chip networks, sharing updates, sharding, and fusion.',
            targetId: 'fabric-gpu-tpu'
          },
          {
            partId: 'part-quantum',
            partTag: 'Part VI',
            title: 'Solving Exponential Spaces (Quantum)',
            summary: 'Exponential problems, qubits, interference, entanglement, and noise.',
            targetId: 'quantum-advantage'
          }
        ],
        symbols: []
      },

      // ======================================================================
      // Part I · CPUs (part-cpu): 4 slides
      // ======================================================================

      // 05. Inside a CPU instruction pipeline
      {
        id: 'cpu-pipeline',
        partId: 'part-cpu',
        layout: 'split',
        labId: 'cpu-pipeline-lab',
        title: 'Inside a CPU instruction pipeline',
        plainTitle: 'Inside a CPU instruction pipeline',
        lead: 'CPUs overlap fetch, decode, and execute like a factory assembly line.',
        overviewHint: '5-Stage CPU Pipeline',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Pipeline Rate</div>
            <div>$$\text{IPC} \le 1$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Hazards:</strong> wrong branch guesses flush stages and pause the line.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{IPC}$`, short: 'Instructions per cycle', desc: R`Average number of instructions a pipeline finishes on each clock tick.` },
          { sym: R`$\text{Hazard}$`, short: 'Pipeline stall', desc: R`A data dependency or branch misprediction that inserts idle bubbles into a CPU pipeline.` }
        ]
      },

      // 06. Fast CPU caches
      {
        id: 'cpu-cache',
        partId: 'part-cpu',
        layout: 'split',
        labId: 'cpu-cache-lab',
        title: 'Fast CPU caches',
        plainTitle: 'Fast CPU caches',
        lead: 'Tiny nearby caches keep frequent data close so cores avoid slow RAM.',
        overviewHint: 'L1 / L2 / L3 Cache Hierarchy',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Average Access Time</div>
            <div>$$T_{\text{avg}} = t_{\text{hit}} + m \cdot t_{\text{miss}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Locality:</strong> reusing nearby addresses keeps cache miss rate $m$ tiny.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$T_{\text{avg}}$`, short: 'Average memory time', desc: R`Expected wait cycles per read combining fast cache hits and slow RAM misses.` },
          { sym: R`$m$`, short: 'Cache miss rate', desc: R`Fraction of memory lookups absent from fast cache that must fetch slower memory.` },
          { sym: R`$t_{\text{hit}}, t_{\text{miss}}$`, short: 'Hit & miss times', desc: R`Latency of a fast cache hit versus the penalty of fetching from slower memory.` }
        ]
      },

      // 07. Amdahl's limit on speedups
      {
        id: 'amdahl-law',
        partId: 'part-cpu',
        layout: 'split',
        labId: 'amdahl-law-lab',
        title: 'Amdahl’s limit on speedups',
        plainTitle: 'Amdahl’s limit on speedups',
        lead: 'Any unparallelizable step caps total speedup, even with thousands of cores.',
        overviewHint: 'Serial Fraction Bottleneck',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Amdahl's Law</div>
            <div>$$S(P) = \frac{1}{(1 - f) + f / P}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Serial bottleneck:</strong> even $10\%$ sequential work caps speedup at $10\times$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$S(P)$`, short: 'Parallel speedup', desc: R`How many times faster a program runs on $P$ processors compared to one.` },
          { sym: R`$f$`, short: 'Parallel fraction', desc: R`Share of program runtime ($0$ to $1$) that can be split evenly across cores.` },
          { sym: R`$P$`, short: 'Processor count', desc: R`Number of parallel cores or chips working together on one task.` }
        ]
      },

      // 08. From CPUs to parallel chips
      {
        id: 'hw-peak-bw',
        partId: 'part-cpu',
        layout: 'split',
        labId: 'hw-peak-bw-lab',
        title: 'From CPUs to parallel chips',
        plainTitle: 'From CPUs to parallel chips',
        lead: 'Math speed grew far faster than memory speed across modern chips.',
        overviewHint: 'Math Speed vs. Memory Speed',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Math-to-Memory Balance</div>
            <div>$$I^* = \frac{P_{\text{peak}}}{B_{\text{mem}}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Data reuse:</strong> modern chips need many math ops per byte fetched.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P_{\text{peak}}$`, short: 'Peak math speed', desc: R`Top floating-point operations per second (TFLOP/s) a chip can compute.` },
          { sym: R`$B_{\text{mem}}$`, short: 'Memory bandwidth', desc: R`Maximum data rate (TB/s) moving bytes between main memory and compute units.` },
          { sym: R`$I^*$`, short: 'Balance point', desc: R`Operations per byte ($P_{\text{peak}}/B_{\text{mem}}$) needed to keep math units fed.` }
        ]
      },

      // ======================================================================
      // Part II · GPUs & TPUs (part-1): 8 slides
      // ======================================================================

      // 09. GPU thread teams & branches
      {
        id: 'simt-divergence',
        partId: 'part-1',
        layout: 'split',
        labId: 'simt-divergence-lab',
        title: 'GPU thread teams & branches',
        plainTitle: 'GPU thread teams & branches',
        lead: 'Thirty-two GPU threads (a warp) move in lockstep; if-else splits slow them.',
        overviewHint: '32-Thread Warps & Branches',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Active Thread Share</div>
            <div>$$\eta_{\text{warp}} = \frac{1}{N_p}\sum_{p=1}^{N_p} \frac{|M_p|}{32}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Branch wait:</strong> split teams take turns running each branch path.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\eta_{\text{warp}}$`, short: 'Warp efficiency', desc: R`Average share of 32 GPU threads doing useful work during branch splits.` },
          { sym: R`$M_p$`, short: 'Active threads', desc: R`Threads within a 32-thread team enabled along branch path $p$.` },
          { sym: R`$N_p$`, short: 'Branch paths', desc: R`Count of different if-else paths a thread team must run one after another.` }
        ]
      },

      // 10. Hiding memory waits
      {
        id: 'warp-latency',
        partId: 'part-1',
        layout: 'split',
        labId: 'warp-scheduler-lab',
        title: 'Hiding memory waits',
        plainTitle: 'Hiding memory waits',
        lead: 'GPUs keep many thread teams ready and swap instantly when one waits.',
        overviewHint: 'Instant Warp Switching',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Little's Law</div>
            <div>$$W_{\text{req}} = L_{\text{mem}} \cdot R_{\text{issue}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Instant swap:</strong> switching teams hides hundreds of slow memory cycles.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$W_{\text{req}}$`, short: 'Teams needed', desc: R`Ready thread teams (warps) per GPU core needed to keep math units busy.` },
          { sym: R`$L_{\text{mem}}$`, short: 'Memory wait', desc: R`Round-trip clock cycles a thread team waits for data from main memory.` },
          { sym: R`$R_{\text{issue}}$`, short: 'Issue rate', desc: R`Instructions launched per clock cycle by a GPU core scheduler.` }
        ]
      },

      // 11. GPU core workspace limits
      {
        id: 'sm-occupancy',
        partId: 'part-1',
        layout: 'split',
        labId: 'occupancy-ceilings-lab',
        title: 'GPU core workspace limits',
        plainTitle: 'GPU core workspace limits',
        lead: 'Fast scratch space and registers limit how many thread groups fit per core.',
        overviewHint: 'Register & Scratchpad Caps',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Groups per Core (SM)</div>
            <div>$$B_{\text{SM}} = \min\!\left(\left\lfloor\frac{R}{r T_b}\right\rfloor,\, \left\lfloor\frac{S}{s_b}\right\rfloor,\, B_{\max}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Tightest limit:</strong> using too much workspace drops an entire group.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$B_{\text{SM}}, B_{\max}$`, short: 'Active & max groups', desc: R`Thread blocks fitting on one GPU core (SM) up to its hardware slot cap.` },
          { sym: R`$R, r$`, short: 'Register budget', desc: R`Total fast registers on a GPU core ($R$) and registers used per thread ($r$).` },
          { sym: R`$S, s_b$`, short: 'Scratchpad budget', desc: R`Fast on-chip shared memory per core ($S$) and bytes needed per group ($s_b$).` }
        ]
      },

      // 12. Packing 64 thread-team slots
      {
        id: 'sm-warp-grid',
        partId: 'part-1',
        layout: 'split',
        labId: 'occupancy-grid-lab',
        title: 'Packing 64 thread-team slots',
        plainTitle: 'Packing 64 thread-team slots',
        lead: 'Balanced group sizes fill core slots without running out of fast registers.',
        overviewHint: '64-Slot GPU Core Grid',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Core Occupancy</div>
            <div>$$\text{Occ} = \frac{B_{\text{SM}} \lceil T_b / 32 \rceil}{W_{\max}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Sweet spot:</strong> steady reuse with half-full slots often beats 100% full.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{Occ}$`, short: 'Occupancy', desc: R`Fraction of a GPU core's warp slots actively occupied by thread teams.` },
          { sym: R`$T_b$`, short: 'Threads per group', desc: R`Number of threads bundled together in one scheduled block.` },
          { sym: R`$W_{\max}$`, short: 'Max warp slots', desc: R`Hardware ceiling of resident thread teams per GPU core (typically $64$).` }
        ]
      },

      // 13. TPU assembly-line math
      {
        id: 'tpu-systolic',
        partId: 'part-1',
        layout: 'split',
        labId: 'systolic-wave-lab',
        title: 'TPU assembly-line math',
        plainTitle: 'TPU assembly-line math',
        lead: 'In a TPU systolic array, weights stay put while numbers pass neighbor-to-neighbor.',
        overviewHint: 'Weight-Stationary Grid Wave',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Matrix Multiply</div>
            <div>$$C_{ij} = \sum_{k=1}^{K} A_{ik} B_{kj}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Direct handoff:</strong> cells pass sums directly without touching shared memory.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{MXU}$`, short: 'Matrix Multiply Unit', desc: R`TPU 2D systolic grid of simple multiply-add cells wired straight to neighbors.` },
          { sym: R`$A, B, C$`, short: 'Matrix inputs & output', desc: R`Flowing inputs $A$, stationary weights $B$, and accumulated outputs $C$.` }
        ]
      },

      // 14. Data reuse & pipeline fill time
      {
        id: 'systolic-reuse',
        partId: 'part-1',
        layout: 'split',
        labId: 'systolic-reuse-lab',
        title: 'Data reuse & pipeline fill time',
        plainTitle: 'Data reuse & pipeline fill time',
        lead: 'Bigger grids reuse each number more, after a brief startup wave.',
        overviewHint: 'Grid Reuse & Startup Cycles',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Reuse &amp; Fill Cycles</div>
            <div>$$I_{\text{MXU}} = \frac{N}{b}, \qquad T = 2N + M - 1$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Large batches:</strong> feeding many rows ($M \gg N$) hides startup delay.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$I_{\text{MXU}}$`, short: 'Grid reuse', desc: R`Math operations performed per byte flowing through an $N \times N$ systolic grid.` },
          { sym: R`$N, b$`, short: 'Grid width & bytes', desc: R`Systolic grid size ($128$ or $256$) and byte size $b$ per number.` },
          { sym: R`$T$`, short: 'Total ticks', desc: R`Clock cycles needed to fill, run $M$ input rows, and drain the grid.` }
        ]
      },

      // 15. Small GPU tiles vs. large TPU grids
      {
        id: 'tc-vs-mxu-tiles',
        partId: 'part-1',
        layout: 'compare',
        labId: 'tile-padding-lab',
        title: 'Small GPU tiles vs. large TPU grids',
        plainTitle: 'Small GPU tiles vs. large TPU grids',
        lead: 'Smaller GPU matrix tiles waste less empty padding on odd shapes.',
        overviewHint: 'Tile Size & Padding Waste',
        contentHtml: R`
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">GPU Tensor Core</div>
              <h3>16×16 Small Tiles</h3>
              <p>Compact tiles fit irregular matrix sizes with very little wasted padding.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">TPU Systolic Grid (MXU)</div>
              <h3>128×128 Big Grid</h3>
              <p>Giant grids shine on dense matrices aligned to multiples of 128.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\text{MMA}$`, short: 'Matrix Multiply-Accumulate', desc: R`Compact matrix-tile instruction executed inside GPU Tensor Cores.` },
          { sym: R`$N$`, short: 'Grid alignment', desc: R`TPU array edge length ($128$ or $256$); unaligned sizes get padded with zeros.` }
        ]
      },

      // 16. Regular vs. irregular workloads
      {
        id: 'gpu-tpu-irregular',
        partId: 'part-1',
        layout: 'split',
        labId: 'irregularity-lab',
        title: 'Regular vs. irregular workloads',
        plainTitle: 'Regular vs. irregular workloads',
        lead: 'GPUs adapt on the fly; TPUs plan dense schedules ahead of time.',
        overviewHint: 'Dynamic GPU vs. Static TPU',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>GPUs:</strong> hardware schedulers handle messy branches and sparse data smoothly.</li>
            <li><strong>TPUs:</strong> compilers pre-plan smooth, predictable dense matrix pipelines.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{VPU}$`, short: 'Vector Processing Unit', desc: R`TPU vector engine running activations and sums alongside matrix grids.` },
          { sym: R`$\text{VLIW}$`, short: 'Pre-planned instructions', desc: R`Very Long Instruction Word bundles scheduled statically by the TPU compiler.` }
        ]
      },

      // ======================================================================
      // Part III · Memory & Speed Limits (part-2): 7 slides
      // ======================================================================

      // 17. The memory speed ladder
      {
        id: 'memory-ladder',
        partId: 'part-2',
        layout: 'split',
        labId: 'mem-ladder-lab',
        title: 'The memory speed ladder',
        plainTitle: 'The memory speed ladder',
        lead: 'Tiny memory next to compute is 100× faster than main chip memory.',
        overviewHint: 'Registers to Main Memory',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>On-chip memory (SRAM):</strong> small workspace running at tens of TB/s.</li>
            <li><strong>Main memory (HBM):</strong> holds tens of GBs at much slower speed.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{SRAM}$`, short: 'Fast on-chip memory', desc: R`Tiny, ultra-fast scratchpad sitting right beside compute units (SMEM on GPUs, VMEM on TPUs).` },
          { sym: R`$\text{HBM}$`, short: 'High-Bandwidth Memory', desc: R`Stacked main memory chips holding full models and datasets off the compute die.` }
        ]
      },

      // 18. Reading memory in clean blocks
      {
        id: 'global-coalescing',
        partId: 'part-2',
        layout: 'split',
        labId: 'hbm-coalesce-lab',
        title: 'Reading memory in clean blocks',
        plainTitle: 'Reading memory in clean blocks',
        lead: 'Neighboring threads reading adjacent data share one clean 128-byte fetch.',
        overviewHint: 'Coalesced Memory Fetches',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Fetch Efficiency</div>
            <div>$$\eta_{\text{coal}} = \frac{1}{N_{\text{trans}}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Stay contiguous:</strong> scattered reads trigger extra fetches and waste bandwidth.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\eta_{\text{coal}}$`, short: 'Coalescing efficiency', desc: R`Share of fetched 128-byte memory blocks actually used by a thread team.` },
          { sym: R`$N_{\text{trans}}$`, short: 'Memory trips', desc: R`Count of separate 128-byte blocks fetched to satisfy one team load.` }
        ]
      },

      // 19. Avoiding fast-memory traffic jams
      {
        id: 'smem-banks',
        partId: 'part-2',
        layout: 'split',
        labId: 'smem-banks-lab',
        title: 'Avoiding fast-memory traffic jams',
        plainTitle: 'Avoiding fast-memory traffic jams',
        lead: 'Fast on-chip memory splits into 32 lanes (banks) that serve threads simultaneously.',
        overviewHint: '32-Lane Bank Conflicts',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Memory Lane Index</div>
            <div>$$b_t = (\text{offset} + t \cdot s) \bmod 32$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Simple fix:</strong> padding rows by $+1$ breaks colliding even strides.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$b_t$`, short: 'Memory bank lane', desc: R`Which of the 32 fast-memory banks ($0$ to $31$) thread $t$ requests.` },
          { sym: R`$s$`, short: 'Step stride', desc: R`Spacing between neighboring thread addresses; even steps jam the same lane.` }
        ]
      },

      // 20. The roofline speed limit
      {
        id: 'roofline-model',
        partId: 'part-2',
        layout: 'split',
        labId: 'roofline-hw-lab',
        title: 'The roofline speed limit',
        plainTitle: 'The roofline speed limit',
        lead: 'Every program hits either the memory speed slope or the math ceiling.',
        overviewHint: 'Memory vs. Math Ceiling',
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Roofline Ceiling</div>
            <div>$$P(I) = \min\!\left(P_{\text{peak}},\, I \cdot B_{\text{HBM}}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Two zones:</strong> $I \lt I^*$ waits on memory; $I \ge I^*$ maxes out math.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P(I)$`, short: 'Speed limit', desc: R`Top achievable math rate (TFLOP/s) at reuse level $I$ under the roofline model.` },
          { sym: R`$I$`, short: 'Math per byte', desc: R`Arithmetic intensity: floating-point operations done per byte read from main memory.` },
          { sym: R`$I^*$`, short: 'Ridge corner', desc: R`Threshold where a program shifts from memory-bound to math-bound.` }
        ]
      },

      // 21. Where real tasks sit on the roofline
      {
        id: 'roofline-kernels',
        partId: 'part-2',
        layout: 'split',
        labId: 'roofline-kernels-lab',
        title: 'Where real tasks sit on the roofline',
        plainTitle: 'Where real tasks sit on the roofline',
        lead: 'Larger batches do more math per loaded weight, pushing past the ridge.',
        overviewHint: 'Batch Size & GEMM Reuse',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Matrix-Multiply Reuse</div>
            <div>$$I_{\text{GEMM}} = \frac{2MNK}{b(MK + KN + MN)}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Batching helps:</strong> larger batch $M$ reuses every fetched weight.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$I_{\text{GEMM}}$`, short: 'Matrix reuse ratio', desc: R`Operations per byte for multiplying an $M \times K$ matrix by a $K \times N$ matrix.` },
          { sym: R`$M, N, K$`, short: 'Matrix sizes', desc: R`Batch rows $M$, output columns $N$, and shared inner dimension $K$.` }
        ]
      },

      // 22. Reuse via small on-chip tiles
      {
        id: 'sram-tiling',
        partId: 'part-2',
        layout: 'split',
        labId: 'sram-tiling-lab',
        title: 'Reuse via small on-chip tiles',
        plainTitle: 'Reuse via small on-chip tiles',
        lead: 'Loading a small square block into fast memory lets compute reuse it repeatedly.',
        overviewHint: 'On-Chip Block Tiling',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Tiled Reuse</div>
            <div>$$I_{\text{tile}} \approx \frac{T}{b}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Big win:</strong> caching $T \times T$ blocks cuts main-memory trips $T\times$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$I_{\text{tile}}$`, short: 'Tiled reuse', desc: R`Math-to-memory ratio $T/b$ gained by keeping $T \times T$ tiles in fast SRAM.` },
          { sym: R`$T$`, short: 'Tile width', desc: R`Side length of a square sub-block held inside fast on-chip memory.` },
          { sym: R`$M_{\text{SRAM}}$`, short: 'On-chip capacity', desc: R`Size of fast SRAM workspace limiting how large a tile can fit.` }
        ]
      },

      // 23. Fast attention on-chip (FlashAttention)
      {
        id: 'flash-attention',
        partId: 'part-2',
        layout: 'split',
        labId: 'flash-hbm-lab',
        title: 'Fast attention on-chip (FlashAttention)',
        plainTitle: 'Fast attention on-chip (FlashAttention)',
        lead: 'Computing attention in small tiles avoids saving giant intermediate score tables.',
        overviewHint: 'IO-Aware FlashAttention',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">FlashAttention Memory Traffic</div>
            <div>$$\text{HBM}_{\text{flash}} = \Theta\!\left(\frac{N^2 d^2}{M_{\text{SRAM}}}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Running totals:</strong> updating max $m$ and sum $\ell$ keeps scores on chip.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{HBM}_{\text{flash}}$`, short: 'Attention memory IO', desc: R`Reduced main-memory traffic achieved by keeping $N \times N$ attention scores in SRAM.` },
          { sym: R`$m, \ell$`, short: 'Running softmax stats', desc: R`Row maximum $m$ and running denominator $\ell$ enabling exact one-pass tiling.` }
        ]
      },

      // ======================================================================
      // Part IV · Numbers & Physics (part-3): 5 slides
      // ======================================================================

      // 24. How computers store decimals
      {
        id: 'fp-bits',
        partId: 'part-3',
        layout: 'split',
        labId: 'fp-bits-lab',
        title: 'How computers store decimals',
        plainTitle: 'How computers store decimals',
        lead: 'Every floating-point number splits bits into sign, scale (exponent), and detail (mantissa).',
        overviewHint: 'Sign, Scale & Detail Bits',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Floating-Point Value</div>
            <div>$$x = (-1)^s \cdot 2^{e - \text{bias}} \cdot \left(1 + m \cdot 2^{-M}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Compact math:</strong> fewer bits mean faster math and smaller memory footprints.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$s, e, m$`, short: 'Number bit fields', desc: R`Sign bit $s$ ($\pm$), scale exponent $e$, and fractional detail bits $m$.` },
          { sym: R`$M$`, short: 'Detail bit width', desc: R`Number of mantissa bits controlling decimal accuracy ($52$ in FP64 down to $3$ in FP8).` }
        ]
      },

      // 25. Trading decimal bits for speed
      {
        id: 'fp-range',
        partId: 'part-3',
        layout: 'split',
        labId: 'fp-range-lab',
        title: 'Trading decimal bits for speed',
        plainTitle: 'Trading decimal bits for speed',
        lead: 'AI formats like BF16 keep wide scale range so tiny updates survive.',
        overviewHint: 'FP64 to FP8 Range & Error',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Rounding Step</div>
            <div>$$\epsilon_{\text{mach}} = 2^{-M}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Range first:</strong> BF16 preserves FP32 range; FP8 splits E4M3 and E5M2.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\epsilon_{\text{mach}}$`, short: 'Smallest step', desc: R`Relative gap $2^{-M}$ between $1.0$ and the next storable decimal number.` },
          { sym: R`$\text{BF16}$`, short: 'Brain Float 16', desc: R`16-bit AI format keeping FP32's wide exponent range so tiny gradients avoid zero.` },
          { sym: R`$\text{FP8}$`, short: '8-bit decimals', desc: R`Ultra-compact formats: E4M3 for weights/activations and E5M2 for wider gradients.` }
        ]
      },

      // 26. Why physics grids wait on memory
      {
        id: 'scicomp-intensity',
        partId: 'part-3',
        layout: 'split',
        labId: 'scicomp-intensity-lab',
        title: 'Why physics grids wait on memory',
        plainTitle: 'Why physics grids wait on memory',
        lead: 'Sparse meshes and 3D grid updates do little math per byte loaded.',
        overviewHint: 'Sparse Physics & Stencils',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Sparse Multiply Intensity</div>
            <div>$$I_{\text{SpMV}} \approx \frac{2\,\text{FLOPs}}{12\,\text{B}} \approx 0.17\,\text{FLOP/B}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Bandwidth bound:</strong> sparse lookups stall far below peak chip math speeds.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$I_{\text{SpMV}}$`, short: 'Sparse multiply ratio', desc: R`Very low math-per-byte ($\approx 0.17$ in FP64) when multiplying sparse physics matrices.` },
          { sym: R`$\text{CSR}$`, short: 'Compressed Sparse Row', desc: R`Compact table storing only nonzero entries and column indices of a mesh matrix.` },
          { sym: R`$I_{\text{stencil}}$`, short: '3D grid ratio', desc: R`Low memory reuse ($\approx 0.25\text{--}0.8\,\text{FLOP/B}$) in 3D finite-difference updates.` }
        ]
      },

      // 27. 64-bit accuracy for science
      {
        id: 'scicomp-fp64',
        partId: 'part-3',
        layout: 'split',
        labId: 'scicomp-fp64-lab',
        title: '64-bit accuracy for science',
        plainTitle: '64-bit accuracy for science',
        lead: 'Physics simulations often need 64-bit precision; AI surrogates thrive on 16-bit.',
        overviewHint: 'FP64 Physics vs. 16-Bit AI',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>Exact solvers:</strong> GPUs offer native 64-bit math for stiff physics.</li>
            <li><strong>AI surrogates:</strong> TPUs accelerate batched FFTs and 16-bit neural models.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{FP64}$`, short: '64-bit precision', desc: R`Double-precision decimal math (~16 significant digits) needed by stiff PDE solvers.` },
          { sym: R`$\text{FFT}$`, short: 'Fast Fourier Transform', desc: R`Wave-frequency transform widely used in periodic physics and neural operators.` }
        ]
      },

      // 28. Fast multiply, accurate sum
      {
        id: 'mixed-precision',
        partId: 'part-3',
        layout: 'split',
        labId: 'mixed-prec-lab',
        title: 'Fast multiply, accurate sum',
        plainTitle: 'Fast multiply, accurate sum',
        lead: 'Accelerators multiply compact 16-bit or 8-bit inputs, then add into accurate 32-bit sums.',
        overviewHint: 'Mixed-Precision Accumulation',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Mixed-Precision Step</div>
            <div>$$c_{\text{FP32}} \leftarrow c_{\text{FP32}} + a_{\text{BF16}} b_{\text{BF16}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Safe totals:</strong> 32-bit running sums keep tiny updates from vanishing.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$c_{\text{FP32}}$`, short: '32-bit running sum', desc: R`High-accuracy accumulator preventing rounding drift across long matrix dot products.` },
          { sym: R`$\text{TF32}$`, short: 'TensorFloat-32', desc: R`19-bit GPU format speeding up FP32 math while keeping FP32 accumulation.` }
        ]
      },

      // ======================================================================
      // Part V · Supercomputers & Compilers (part-4): 9 slides
      // ======================================================================

      // 29. Connecting chips into supercomputers
      {
        id: 'fabric-gpu-tpu',
        partId: 'part-4',
        layout: 'compare',
        labId: 'topology-graph-lab',
        title: 'Connecting chips into supercomputers',
        plainTitle: 'Connecting chips into supercomputers',
        lead: 'Click any chip to see how GPU switches and TPU meshes route messages.',
        overviewHint: 'GPU Switch vs. TPU 3D Mesh',
        contentHtml: R`
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">GPU NVSwitch Hub</div>
              <h3>Central Fast Switch</h3>
              <p>Every GPU reaches any other GPU in one uniform hop.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">TPU 3D Torus Mesh</div>
              <h3>Direct Neighbor Grid</h3>
              <p>Chips link directly to 3D neighbors, scaling cheaply without central switches.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\text{NVLink / ICI}$`, short: 'Chip-to-chip wires', desc: R`Ultra-fast private cables linking neighboring GPUs (NVLink) or TPUs (ICI).` },
          { sym: R`$\text{OCS}$`, short: 'Optical switches', desc: R`Mirror-based light switches that rewire TPU 3D meshes around faulty nodes.` }
        ]
      },

      // 30. How chip networks scale
      {
        id: 'fabric-scaling',
        partId: 'part-4',
        layout: 'split',
        labId: 'topology-scale-lab',
        title: 'How chip networks scale',
        plainTitle: 'How chip networks scale',
        lead: 'Direct 3D meshes grow cheaply; central switch trees keep hop counts flat.',
        overviewHint: 'Hops & Bisection Growth',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">3D Mesh Scaling</div>
            <div>$$D_{3\text{D}} = \frac{3}{2}P^{1/3}, \qquad B_{\text{bis}} \propto P^{2/3}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Design choice:</strong> meshes save switch hardware; trees keep constant travel hops.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$D_{3\text{D}}$`, short: 'Max hop count', desc: R`Longest shortest-path distance ($\frac{3}{2}P^{1/3}$) across a 3D cube mesh of $P$ chips.` },
          { sym: R`$B_{\text{bis}}$`, short: 'Cross-cut bandwidth', desc: R`Total wire speed crossing the middle when cutting a cluster in half.` }
        ]
      },

      // 31. Sharing updates across chips
      {
        id: 'collective-ops',
        partId: 'part-4',
        layout: 'split',
        labId: 'collective-flow-lab',
        title: 'Sharing updates across chips',
        plainTitle: 'Sharing updates across chips',
        lead: 'A handful of group messaging patterns synchronize weights and route data.',
        overviewHint: 'AllReduce & AllToAll Flows',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>AllReduce:</strong> averages updates across every chip and shares the result.</li>
            <li><strong>AllToAll:</strong> shuffles token slices between specialized model experts.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{AllReduce}$`, short: 'Global average sync', desc: R`Combines numbers from every chip and delivers the shared sum to all.` },
          { sym: R`$\text{AllToAll}$`, short: 'Full shuffle', desc: R`Every chip sends a custom data slice to every other chip (used in MoE models).` }
        ]
      },

      // 32. Ring vs. tree communication
      {
        id: 'collective-alpha-beta',
        partId: 'part-4',
        layout: 'split',
        labId: 'collective-alpha-beta-lab',
        title: 'Ring vs. tree communication',
        plainTitle: 'Ring vs. tree communication',
        lead: 'Trees deliver tiny messages fast; rings fill wires on giant payloads.',
        overviewHint: 'Latency vs. Bandwidth Cost',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Ring Travel Time</div>
            <div>$$\begin{aligned} T_{\text{ring}} &= 2(P - 1)\alpha \\ &\quad + 2\frac{P - 1}{P}\frac{M}{B} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Crossover:</strong> trees shrink startup delay to $2\alpha\log_2 P$ for small updates.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\alpha$`, short: 'Startup delay', desc: R`Fixed microseconds spent initiating each network hop regardless of message size.` },
          { sym: R`$B, M$`, short: 'Wire speed & payload', desc: R`Link bandwidth $B$ (GB/s) and message volume $M$ (bytes) sent across $P$ chips.` }
        ]
      },

      // 33. Splitting model memory across chips
      {
        id: 'zero-sharding',
        partId: 'part-4',
        layout: 'split',
        labId: 'zero-mem-lab',
        title: 'Splitting model memory across chips',
        plainTitle: 'Splitting model memory across chips',
        lead: 'Sharding weights and optimizer states lets huge models fit across many chips.',
        overviewHint: 'ZeRO / FSDP Sharding',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Sharded Memory</div>
            <div>$$M_{\text{chip}} \approx \frac{16\Psi}{N_d}\,\text{bytes}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Divide and fit:</strong> splitting states across $N_d$ chips prevents out-of-memory crashes.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\Psi$`, short: 'Model parameters', desc: R`Total learned weights in a model (training takes about $16$ bytes per weight).` },
          { sym: R`$N_d$`, short: 'Data-parallel chips', desc: R`Number of chips sharing pieces of the model under ZeRO or FSDP.` },
          { sym: R`$M_{\text{chip}}$`, short: 'Memory per chip', desc: R`HBM bytes needed on each chip after sharding weights and optimizer states.` }
        ]
      },

      // 34. Assembly-line training (1F1B)
      {
        id: 'pipeline-bubbles',
        partId: 'part-4',
        layout: 'split',
        labId: 'pipeline-gantt-lab',
        title: 'Assembly-line training (1F1B)',
        plainTitle: 'Assembly-line training (1F1B)',
        lead: 'Passing many small microbatches through layer stages trims idle startup gaps.',
        overviewHint: '1F1B Pipeline Bubbles',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Idle Bubble Share</div>
            <div>$$f_{\text{bubble}} = \frac{p - 1}{m + p - 1}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>1F1B schedule:</strong> alternates forward and backward work to save activation memory.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$f_{\text{bubble}}$`, short: 'Idle bubble fraction', desc: R`Share of step time spent waiting while pipeline stages fill up or drain.` },
          { sym: R`$p, m$`, short: 'Stages & microbatches', desc: R`Number of chip stages $p$ and small sub-batches $m$ fed per training step.` }
        ]
      },

      // 35. Splitting one layer across chips
      {
        id: 'tensor-parallel',
        partId: 'part-4',
        layout: 'split',
        labId: 'tp-comm-lab',
        title: 'Splitting one layer across chips',
        plainTitle: 'Splitting one layer across chips',
        lead: 'Slicing a single matrix multiply across chips demands ultra-fast local links.',
        overviewHint: 'Tensor Parallelism Links',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Sync Overhead</div>
            <div>$$\frac{T_{\text{comm}}}{T_{\text{comp}}} \propto \frac{d_{\text{tp}}}{B_{\text{link}}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Stay local:</strong> keep layer splits inside fast NVLink or ICI groups.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$d_{\text{tp}}$`, short: 'Layer split width', desc: R`Number of chips collaborating on every single layer matrix multiply.` },
          { sym: R`$B_{\text{link}}$`, short: 'Local link speed', desc: R`Chip-to-chip wire speed governing whether per-layer sync stays cheap.` }
        ]
      },

      // 36. How code reaches the chip
      {
        id: 'compiler-stack',
        partId: 'part-4',
        layout: 'lab-wide',
        labId: 'compiler-layers-lab',
        title: 'How code reaches the chip',
        plainTitle: 'How code reaches the chip',
        lead: 'Compilers translate friendly Python math into fast, tiled chip instructions.',
        overviewHint: 'Python to Chip Instructions',
        contentHtml: '',
        symbols: [
          { sym: R`$\text{HLO}$`, short: 'XLA Graph IR', desc: R`Intermediate math blueprint that XLA optimizes and fuses before compiling for TPUs.` },
          { sym: R`$\text{PTX / SASS}$`, short: 'GPU machine code', desc: R`Low-level NVIDIA assembly instructions emitted by CUDA and Triton compilers.` }
        ]
      },

      // 37. Merging steps to skip memory trips
      {
        id: 'kernel-fusion',
        partId: 'part-4',
        layout: 'split',
        labId: 'kernel-fusion-lab',
        title: 'Merging steps to skip memory trips',
        plainTitle: 'Merging steps to skip memory trips',
        lead: 'Fusing back-to-back steps keeps results on chip and skips extra memory trips.',
        overviewHint: 'Eager vs. Fused Speedup',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Fused Memory Savings</div>
            <div>$$\text{HBM}_{\text{fused}} = \frac{1}{L}\,\text{HBM}_{\text{eager}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>One trip:</strong> merging $L$ steps reads and writes main memory once.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$L$`, short: 'Merged steps', desc: R`Number of simple math steps combined into one fast fused chip kernel.` },
          { sym: R`$\text{HBM}_{\text{fused}}$`, short: 'Fused traffic', desc: R`Main-memory traffic after keeping intermediate values inside fast registers.` }
        ]
      },

      // ======================================================================
      // Part VI · Solving Exponential Spaces (part-quantum): 5 slides
      // ======================================================================

      // 38. The problem quantum solves: exponential spaces
      {
        id: 'quantum-advantage',
        partId: 'part-quantum',
        layout: 'split',
        labId: 'quantum-speedup-lab',
        title: 'The problem quantum solves',
        plainTitle: 'The problem quantum solves',
        lead: 'Classical chips choke on exponential chemistry and search spaces; quantum co-processors target those bottlenecks.',
        overviewHint: 'Quantum vs. Classical Scaling',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Grover Search Scaling</div>
            <div>$$\mathcal{O}(\sqrt{N}) \;\text{ vs. }\; \mathcal{O}(N)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Hybrid future:</strong> quantum co-processors tackle chemistry and factoring; GPUs handle AI.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathcal{O}(\sqrt{N})$`, short: 'Quadratic speedup', desc: R`Grover search query count versus classical $\mathcal{O}(N)$ brute-force scanning.` },
          { sym: R`$\text{NISQ}$`, short: 'Near-term quantum era', desc: R`Noisy Intermediate-Scale Quantum hardware with tens to hundreds of noisy qubits.` }
        ]
      },

      // 39. Bits vs. qubits & superposition
      {
        id: 'quantum-qubit',
        partId: 'part-quantum',
        layout: 'split',
        labId: 'quantum-qubit-lab',
        title: 'Bits vs. qubits & superposition',
        plainTitle: 'Bits vs. qubits & superposition',
        lead: 'A classical bit is 0 or 1; a qubit holds a wave blend until measured.',
        overviewHint: 'Bloch Sphere & Qubit Blend',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Qubit State</div>
            <div>$$\begin{aligned} |\psi\rangle &= \alpha|0\rangle + \beta|1\rangle \\ |\alpha|^2 &+ |\beta|^2 = 1 \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Measurement:</strong> observing collapses the qubit to $0$ or $1$ probabilistically.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$|\psi\rangle$`, short: 'Qubit wave state', desc: R`Quantum state combining $|0\rangle$ and $|1\rangle$ simultaneously before measurement.` },
          { sym: R`$\alpha, \beta$`, short: 'Wave amplitudes', desc: R`Complex weights whose squared magnitudes $|\alpha|^2$ and $|\beta|^2$ give outcome probabilities.` }
        ]
      },

      // 40. Quantum gates & wave interference
      {
        id: 'quantum-gates',
        partId: 'part-quantum',
        layout: 'split',
        labId: 'quantum-gate-lab',
        title: 'Quantum gates & wave interference',
        plainTitle: 'Quantum gates & wave interference',
        lead: 'Quantum gates rotate qubit waves so right answers amplify and wrong ones cancel.',
        overviewHint: 'Hadamard & Wave Cancellation',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Hadamard Gate</div>
            <div>$$H|0\rangle = \frac{|0\rangle + |1\rangle}{\sqrt{2}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Interference:</strong> signed amplitudes cancel wrong paths while boosting target outcomes.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$H$`, short: 'Hadamard gate', desc: R`Core quantum gate that puts $|0\rangle$ into an equal 50/50 superposition.` },
          { sym: R`$U$`, short: 'Quantum gate', desc: R`Reversible rotation acting on qubit amplitudes to choreograph wave interference.` }
        ]
      },

      // 41. Entanglement & 2^n states
      {
        id: 'quantum-entangle',
        partId: 'part-quantum',
        layout: 'split',
        labId: 'quantum-entangle-lab',
        title: R`Entanglement &amp; $2^n$ states`,
        plainTitle: 'Entanglement & 2^n states',
        lead: R`Entangled qubits link their fates, spanning $2^n$ joint states with $n$ qubits.`,
        overviewHint: 'Bell Pairs & Exponential Space',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Bell State</div>
            <div>$$|\Phi^+\rangle = \frac{|00\rangle + |11\rangle}{\sqrt{2}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Shared state:</strong> measuring one qubit instantly fixes its entangled partner.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$|\Phi^+\rangle$`, short: 'Entangled Bell pair', desc: R`Two linked qubits that always measure identically ($00$ or $11$), never apart.` },
          { sym: R`$2^n$`, short: 'Joint state space', desc: R`Number of linked wave amplitudes described by $n$ entangled qubits.` }
        ]
      },

      // 42. Quantum noise & error correction
      {
        id: 'quantum-noise',
        partId: 'part-quantum',
        layout: 'split',
        labId: 'quantum-noise-lab',
        title: 'Quantum noise & error correction',
        plainTitle: 'Quantum noise & error correction',
        lead: 'Fragile qubits lose coherence fast; logical qubits bundle many physical ones.',
        overviewHint: 'Decoherence & Error Codes',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Circuit Fidelity</div>
            <div>$$F \approx e^{-t / T_2}(1 - \epsilon_g)^D$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Error codes:</strong> surface codes trade many physical qubits for reliable math.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$F$`, short: 'Circuit fidelity', desc: R`Probability that a noisy quantum circuit finishes with the correct state.` },
          { sym: R`$T_2$`, short: 'Coherence time', desc: R`How long a qubit preserves its delicate phase before environmental noise erases it.` },
          { sym: R`$\epsilon_g, D$`, short: 'Gate error & depth', desc: R`Error probability per gate ($\epsilon_g$) compounded across $D$ sequential circuit layers.` }
        ]
      },

      // ======================================================================
      // Synthesis & References (synthesis): 4 slides
      // ======================================================================

      // 43. Six steps to faster code
      {
        id: 'perf-playbook',
        partId: 'synthesis',
        layout: 'split',
        labId: 'playbook-ladder-lab',
        title: 'Six steps to faster code',
        plainTitle: 'Six steps to faster code',
        lead: 'Click any step to see the bottleneck metric and practical fix.',
        overviewHint: 'Interactive 6-Step Playbook',
        contentHtml: R`
          <ol class="point-list is-numbered">
            <li class="is-step-active" data-workflow-step="0" tabindex="0"><strong>Check the roofline</strong> ($I$ vs. $I^*$)</li>
            <li data-workflow-step="1" tabindex="0"><strong>Pick the right precision</strong></li>
            <li data-workflow-step="2" tabindex="0"><strong>Read memory cleanly</strong></li>
            <li data-workflow-step="3" tabindex="0"><strong>Tile &amp; fuse steps</strong></li>
            <li data-workflow-step="4" tabindex="0"><strong>Overlap network &amp; math</strong></li>
            <li data-workflow-step="5" tabindex="0"><strong>Match chip to task</strong></li>
          </ol>
        `,
        symbols: [
          { sym: R`$I / I^*$`, short: 'Roofline ratio', desc: R`Quick diagnostic comparing your code's math-per-byte against the chip's balance point.` },
          { sym: R`$\text{MFU}$`, short: 'Useful chip speed', desc: R`Model FLOPs Utilization: real sustained speed divided by advertised chip peak.` }
        ]
      },

      // 44. Choosing CPU, GPU, TPU, or Quantum
      {
        id: 'workload-advisor',
        partId: 'synthesis',
        layout: 'split',
        labId: 'workload-advisor-lab',
        title: 'Choosing CPU, GPU, TPU, or Quantum',
        plainTitle: 'Choosing CPU, GPU, TPU, or Quantum',
        lead: 'Match each problem to the chip whose strengths fit its bottleneck.',
        overviewHint: '4-Chip Workload Advisor',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>CPU &amp; GPU:</strong> CPUs lead logic; GPUs lead sparse physics and AI.</li>
            <li><strong>TPU &amp; Quantum:</strong> TPUs scale dense AI; quantum targets chemistry.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{MFU}$`, short: 'Cluster efficiency', desc: R`Share of peak hardware math actually turning into useful scientific or AI results.` },
          { sym: R`$\text{QPU}$`, short: 'Quantum Processing Unit', desc: R`Specialized quantum chip operating on superposed and entangled qubits.` }
        ]
      },

      // 45. Foundational papers
      {
        id: 'references-papers',
        partId: 'synthesis',
        layout: 'refs',
        labId: null,
        title: 'Foundational papers',
        plainTitle: 'Foundational papers',
        lead: 'Key papers on TPUs, rooflines, fast attention, and near-term quantum computing.',
        overviewHint: '4 Foundational Papers',
        refStartNum: 1,
        references: PAPER_REFS,
        symbols: []
      },

      // 46. Books, guides & notes
      {
        id: 'references-guides',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'Books, guides & notes',
        plainTitle: 'Books, guides & notes',
        lead: 'Accessible textbooks, open scaling handbooks, and course notes.',
        overviewHint: 'Books, Notes & Signoff',
        refStartNum: 5,
        references: GUIDE_REFS,
        symbols: []
      }
    ],

    allSymbols: [
      // Part I · CPUs
      { sym: R`$P, V, f$`, desc: R`Chip dynamic power ($P \propto C V^2 f$), supply voltage $V$, and clock frequency $f$.`, part: 'Part I · CPUs' },
      { sym: R`$\text{IPC}$`, desc: R`Instructions completed per clock cycle in a CPU instruction pipeline.`, part: 'Part I · CPUs' },
      { sym: R`$T_{\text{avg}}, m$`, desc: R`Average CPU memory wait time $t_{\text{hit}} + m \cdot t_{\text{miss}}$ governed by cache miss rate $m$.`, part: 'Part I · CPUs' },
      { sym: R`$S(P), f$`, desc: R`Amdahl's Law parallel speedup $1 / [(1 - f) + f / P]$ for parallel work share $f$ on $P$ cores.`, part: 'Part I · CPUs' },
      { sym: R`$P_{\text{peak}}, B_{\text{mem}}$`, desc: R`Peak hardware math throughput (TFLOP/s) and main memory bandwidth (TB/s).`, part: 'Part I · CPUs' },
      { sym: R`$I^*$`, desc: R`Hardware balance point $P_{\text{peak}} / B_{\text{mem}}$ (math ops needed per byte fetched).`, part: 'Part I · CPUs' },

      // Part II · GPUs & TPUs
      { sym: R`$\text{SM}$`, desc: R`Streaming Multiprocessor: core GPU compute unit running 32-thread warps and Tensor Cores.`, part: 'Part II · GPUs & TPUs' },
      { sym: R`$\eta_{\text{warp}}, M_p$`, desc: R`Average share of 32 GPU threads active across $N_p$ divergent if-else branch paths.`, part: 'Part II · GPUs & TPUs' },
      { sym: R`$W_{\text{req}}, L_{\text{mem}}$`, desc: R`Thread teams needed per GPU core ($L_{\text{mem}} \cdot R_{\text{issue}}$) to hide memory waits.`, part: 'Part II · GPUs & TPUs' },
      { sym: R`$B_{\text{SM}}, W_{\max}$`, desc: R`Active thread blocks per GPU core and hardware warp slot cap ($64$ on modern GPUs).`, part: 'Part II · GPUs & TPUs' },
      { sym: R`$R, S, r, s_b$`, desc: R`GPU core register ($R$) and scratchpad ($S$) budgets split by per-thread $r$ and block $s_b$.`, part: 'Part II · GPUs & TPUs' },
      { sym: R`$\text{MXU}, N$`, desc: R`TPU Matrix Multiply Unit: $N \times N$ systolic assembly-line grid ($128$ or $256$ wide).`, part: 'Part II · GPUs & TPUs' },
      { sym: R`$I_{\text{MXU}}, T$`, desc: R`Systolic data reuse $N/b$ and fill/compute/drain ticks $2N + M - 1$ for $M$ input rows.`, part: 'Part II · GPUs & TPUs' },

      // Part III · Memory & Speed Limits
      { sym: R`$\text{SRAM / HBM}$`, desc: R`Tiny fast on-chip workspace (SRAM) versus large, slower stacked main memory (HBM).`, part: 'Part III · Memory & Speed Limits' },
      { sym: R`$\eta_{\text{coal}}, N_{\text{trans}}$`, desc: R`Memory fetch efficiency $1 / N_{\text{trans}}$ across 128-byte cache-line blocks.`, part: 'Part III · Memory & Speed Limits' },
      { sym: R`$b_t, s$`, desc: R`32-lane fast-memory bank index $(\text{offset} + t \cdot s) \bmod 32$ determining bank traffic jams.`, part: 'Part III · Memory & Speed Limits' },
      { sym: R`$P(I), I$`, desc: R`Roofline speed ceiling $\min(P_{\text{peak}}, I \cdot B_{\text{HBM}})$ at math-per-byte ratio $I$.`, part: 'Part III · Memory & Speed Limits' },
      { sym: R`$I_{\text{tile}}, T$`, desc: R`Reuse ratio $T / b$ gained by caching square $T \times T$ data blocks in fast SRAM.`, part: 'Part III · Memory & Speed Limits' },
      { sym: R`$\text{HBM}_{\text{flash}}, m, \ell$`, desc: R`FlashAttention memory traffic $\Theta(N^2 d^2 / M_{\text{SRAM}})$ using running softmax totals $m, \ell$.`, part: 'Part III · Memory & Speed Limits' },

      // Part IV · Numbers & Physics
      { sym: R`$s, e, m, M$`, desc: R`Floating-point sign $s$, scale exponent $e$, detail bits $m$, and mantissa bit width $M$.`, part: 'Part IV · Numbers & Physics' },
      { sym: R`$\epsilon_{\text{mach}}$`, desc: R`Smallest relative rounding step $2^{-M}$ distinguishable next to $1.0$.`, part: 'Part IV · Numbers & Physics' },
      { sym: R`$\text{BF16 / FP8}$`, desc: R`Compact AI decimal formats trading extra precision bits for faster matrix throughput.`, part: 'Part IV · Numbers & Physics' },
      { sym: R`$I_{\text{SpMV}}, \text{CSR}$`, desc: R`Low reuse ($\approx 0.17\,\text{FLOP/B}$ in FP64) of Compressed Sparse Row physics matrix multiplies.`, part: 'Part IV · Numbers & Physics' },
      { sym: R`$\text{FP64}, c_{\text{FP32}}$`, desc: R`64-bit precision for stiff scientific solvers and 32-bit running accumulators for AI math.`, part: 'Part IV · Numbers & Physics' },

      // Part V · Supercomputers & Compilers
      { sym: R`$P, D_{3\text{D}}, B_{\text{bis}}$`, desc: R`Cluster size $P$, 3D mesh hop distance $\frac{3}{2}P^{1/3}$, and cross-cut bandwidth $P^{2/3}$.`, part: 'Part V · Supercomputers & Compilers' },
      { sym: R`$\text{NVLink / ICI / OCS}$`, desc: R`High-speed GPU/TPU chip interconnects and mirror-based TPU Optical Circuit Switches.`, part: 'Part V · Supercomputers & Compilers' },
      { sym: R`$\alpha, B, M$`, desc: R`Network startup delay $\alpha$, wire speed $B$, and payload bytes $M$ in communication models.`, part: 'Part V · Supercomputers & Compilers' },
      { sym: R`$\Psi, N_d, d_{\text{tp}}$`, desc: R`Model weight count $\Psi$, data-parallel shard count $N_d$, and per-layer split width $d_{\text{tp}}$.`, part: 'Part V · Supercomputers & Compilers' },
      { sym: R`$f_{\text{bubble}}, p, m$`, desc: R`Pipeline idle share $(p - 1) / (m + p - 1)$ across $p$ stages and $m$ microbatches.`, part: 'Part V · Supercomputers & Compilers' },
      { sym: R`$L, \text{HBM}_{\text{fused}}$`, desc: R`Merged chain of $L$ steps reducing main-memory traffic by $1 / L$.`, part: 'Part V · Supercomputers & Compilers' },

      // Part VI · Quantum Computing
      { sym: R`$|\psi\rangle, \alpha, \beta$`, desc: R`Qubit superposition state $\alpha|0\rangle + \beta|1\rangle$ with measurement chances $|\alpha|^2$ and $|\beta|^2$.`, part: 'Part VI · Quantum Computing' },
      { sym: R`$H, U$`, desc: R`Hadamard ($H$) and reversible quantum gates ($U$) rotating qubit waves to steer interference.`, part: 'Part VI · Quantum Computing' },
      { sym: R`$|\Phi^+\rangle, 2^n$`, desc: R`Entangled two-qubit Bell pair and $2^n$ linked states spanned by $n$ qubits.`, part: 'Part VI · Quantum Computing' },
      { sym: R`$F, T_2, \epsilon_g, D$`, desc: R`Circuit fidelity $e^{-t/T_2}(1 - \epsilon_g)^D$ set by coherence time $T_2$, gate error $\epsilon_g$, and depth $D$.`, part: 'Part VI · Quantum Computing' },
      { sym: R`$\mathcal{O}(\sqrt{N}), \text{NISQ}$`, desc: R`Grover search scaling versus classical $\mathcal{O}(N)$, and Noisy Intermediate-Scale Quantum chips.`, part: 'Part VI · Quantum Computing' },

      // Synthesis & References
      { sym: R`$\text{MFU}$`, desc: R`Model FLOPs Utilization: real sustained speed divided by a cluster's advertised peak.`, part: 'Synthesis & References' }
    ],

    references: PAPER_REFS.concat(GUIDE_REFS)
  };
})();
