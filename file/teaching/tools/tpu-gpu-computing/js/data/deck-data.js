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
      siteHomeUrl: 'https://hanfengzhai.com/',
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
        title: 'CPU, GPU, TPU &amp; Quantum',
        plainTitle: 'CPU, GPU, TPU & Quantum',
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
        title: 'The clock heat wall',
        plainTitle: 'The clock heat wall',
        overviewHint: 'The Clock & Power Wall',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Chip Power</div>
            <div>$$P \propto C V^2 f$$</div>
            <p>Dynamic power $P$ scales with switching capacitance $C$, squared voltage $V^2$, and clock frequency $f$.</p>
          </div>
          <p class="slide-takeaway">Single-core clocks reached a thermal ceiling as AI and physics workloads grew, shifting chip design toward parallelism.</p>
          <ul class="point-list">
            <li><strong>Heat wall:</strong> raising clock speed $f$ and voltage $V$ causes heat dissipation to surge, forcing architects to reallocate silicon area.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P$`, short: 'Dynamic power', desc: R`Heat and electrical power burned per second as transistors switch on and off.` },
          { sym: R`$f$`, short: 'Clock frequency', desc: R`How many billion ticks (GHz) per second a processor core runs.` },
          { sym: R`$V, C$`, short: 'Voltage & capacitance', desc: R`Operating voltage $V$ and circuit switching capacitance $C$, where power rises as $V^2$.` }
        ]
      },

      // 03. The hardware answer: specialize chip area
      {
        id: 'die-budget',
        partId: 'intro',
        layout: 'split',
        labId: 'die-budget-lab',
        title: 'Specializing chip area',
        plainTitle: 'Specializing chip area',
        overviewHint: 'CPU vs. GPU vs. TPU Silicon',
        contentHtml: R`
          <p class="slide-takeaway">With single-core clocks capped by heat, chip designers divide silicon differently for fast control flow versus parallel math.</p>
          <ul class="point-list">
            <li><strong>CPUs:</strong> large caches and control circuits finish one complex task with low latency.</li>
            <li><strong>GPUs &amp; TPUs:</strong> thousands of math units process dense arrays together at high throughput.</li>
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
        title: 'CPU instruction pipeline',
        plainTitle: 'CPU instruction pipeline',
        overviewHint: '5-Stage CPU Pipeline',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Single-Issue Pipeline Rate</div>
            <div>$$\text{IPC} \le 1$$</div>
            <p>A classic scalar pipeline retires at most one instruction per clock cycle ($\text{IPC} \le 1$).</p>
          </div>
          <p class="slide-takeaway">CPUs overlap fetch, decode, and execute like an assembly line to keep single-thread latency low.</p>
          <ul class="point-list">
            <li><strong>Hazards:</strong> mispredicted branches flush in-flight stages and leave idle bubbles.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{IPC}$`, short: 'Instructions per cycle', desc: R`Average number of instructions a single-issue pipeline retires on each clock tick.` },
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
        overviewHint: 'L1 / L2 / L3 Cache Hierarchy',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Average Access Time</div>
            <div>$$T_{\text{avg}} = t_{\text{hit}} + m \cdot t_{\text{miss}}$$</div>
            <p>Average wait $T_{\text{avg}}$ sums cache hit time $t_{\text{hit}}$ and miss rate $m$ times miss penalty $t_{\text{miss}}$.</p>
          </div>
          <p class="slide-takeaway">Keeping pipelines fed requires tiny nearby caches so cores avoid slow main RAM fetches.</p>
          <ul class="point-list">
            <li><strong>Locality:</strong> reusing nearby addresses keeps cache miss rate $m$ small.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$T_{\text{avg}}$`, short: 'Average memory time', desc: R`Expected wait cycles per read combining fast cache hits and slow RAM misses.` },
          { sym: R`$m$`, short: 'Cache miss rate', desc: R`Fraction of memory lookups absent from fast cache that must fetch slower memory.` },
          { sym: R`$t_{\text{hit}}, t_{\text{miss}}$`, short: 'Hit time & miss penalty', desc: R`Latency of a fast cache hit ($t_{\text{hit}}$) and extra cycles spent fetching slower memory on a miss ($t_{\text{miss}}$).` }
        ]
      },

      // 07. Amdahl's limit on speedups
      {
        id: 'amdahl-law',
        partId: 'part-cpu',
        layout: 'split',
        labId: 'amdahl-law-lab',
        title: 'Amdahl’s speedup limit',
        plainTitle: 'Amdahl’s speedup limit',
        overviewHint: 'Serial Fraction Bottleneck',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Amdahl's Law</div>
            <div>$$S(P) = \frac{1}{(1 - f) + f / P}$$</div>
            <p>Speedup $S(P)$ across $P$ cores depends on the parallel work fraction $f$ and the serial share $1 - f$.</p>
          </div>
          <p class="slide-takeaway">Even after optimizing one core, any serial step caps multi-core speedup regardless of core count.</p>
          <ul class="point-list">
            <li><strong>Serial bottleneck:</strong> a $10\%$ sequential share ($1 - f = 0.1$) limits speedup to $10\times$.</li>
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
        title: 'Parallel chip shift',
        plainTitle: 'Parallel chip shift',
        overviewHint: 'Math Speed vs. Memory Speed',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Math-to-Memory Balance</div>
            <div>$$I^* = \frac{P_{\text{peak}}}{B_{\text{mem}}}$$</div>
            <p>Balance point $I^*$ divides peak math speed $P_{\text{peak}}$ (TFLOP/s) by memory bandwidth $B_{\text{mem}}$ (TB/s).</p>
          </div>
          <p class="slide-takeaway">For highly parallel workloads ($f \approx 1$), specialized chips expanded math speed far faster than memory bandwidth.</p>
          <ul class="point-list">
            <li><strong>Data reuse:</strong> saturating modern GPUs and TPUs requires many operations per byte fetched.</li>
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
        title: 'GPU thread teams',
        plainTitle: 'GPU thread teams',
        overviewHint: '32-Thread Warps & Branches',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Active Thread Share</div>
            <div>$$\eta_{\text{warp}} = \frac{1}{N_p}\sum_{p=1}^{N_p} \frac{|M_p|}{32}$$</div>
            <p>Warp efficiency $\eta_{\text{warp}}$ averages the active thread count $|M_p|$ (out of $32$) across $N_p$ serialized branch paths indexed by $p$.</p>
          </div>
          <p class="slide-takeaway">GPUs deliver parallel throughput by running 32 threads (a warp) in lockstep, so branch splits serialize execution.</p>
          <ul class="point-list">
            <li><strong>Branch wait:</strong> when threads diverge, the warp executes each path in turn while masking inactive lanes.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\eta_{\text{warp}}$`, short: 'Warp efficiency', desc: R`Average share of 32 GPU threads doing useful work during branch splits.` },
          { sym: R`$M_p, |M_p|$`, short: 'Active thread mask', desc: R`Set $M_p$ and count $|M_p|$ of enabled threads within a 32-thread warp on branch path $p$.` },
          { sym: R`$N_p, p$`, short: 'Branch paths & index', desc: R`Total count $N_p$ of distinct serialized branch paths, indexed by $p = 1, \dots, N_p$.` }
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
        overviewHint: 'Instant Warp Switching',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Little's Law</div>
            <div>$$W_{\text{req}} = L_{\text{mem}} \cdot R_{\text{issue}}$$</div>
            <p>Required active warps $W_{\text{req}}$ equal memory wait latency $L_{\text{mem}}$ (cycles) times scheduler issue rate $R_{\text{issue}}$ (warps per cycle).</p>
          </div>
          <p class="slide-takeaway">To keep math units busy during slow memory reads, GPUs hold many warps ready and switch instantaneously.</p>
          <ul class="point-list">
            <li><strong>Latency hiding:</strong> swapping to ready warps masks hundreds of off-chip memory cycles.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$W_{\text{req}}$`, short: 'Warps needed', desc: R`Ready thread teams (warps) per GPU core needed to keep math units busy.` },
          { sym: R`$L_{\text{mem}}$`, short: 'Memory latency', desc: R`Round-trip clock cycles a warp waits for data from main memory.` },
          { sym: R`$R_{\text{issue}}$`, short: 'Warp issue rate', desc: R`Warps issued per clock cycle by a GPU core scheduler.` }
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
        overviewHint: 'Register & Scratchpad Caps',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Blocks per Core (SM)</div>
            <div>$$B_{\text{SM}} = \min\!\left(\left\lfloor\frac{R}{r T_b}\right\rfloor,\, \left\lfloor\frac{S}{s_b}\right\rfloor,\, B_{\max}\right)$$</div>
            <p>Active blocks $B_{\text{SM}}$ are capped by total registers $R$ ($r$ per thread, $T_b$ threads per block), shared memory $S$ ($s_b$ per block), and slot cap $B_{\max}$.</p>
          </div>
          <p class="slide-takeaway">Holding enough warps to hide latency depends on fitting thread blocks within each core's fixed register and scratchpad budgets.</p>
          <ul class="point-list">
            <li><strong>Tightest limit:</strong> exceeding one budget drops an entire block from the core.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$B_{\text{SM}}, B_{\max}$`, short: 'Active & max blocks', desc: R`Thread blocks fitting on one GPU core (SM) up to its hardware block slot ceiling $B_{\max}$.` },
          { sym: R`$R, r, T_b$`, short: 'Register & block size', desc: R`Total fast registers per core ($R$), registers per thread ($r$), and threads per block ($T_b$).` },
          { sym: R`$S, s_b$`, short: 'Scratchpad budget', desc: R`Fast on-chip shared memory per core ($S$) and bytes needed per block ($s_b$).` }
        ]
      },

      // 12. Packing 64 thread-team slots
      {
        id: 'sm-warp-grid',
        partId: 'part-1',
        layout: 'split',
        labId: 'occupancy-grid-lab',
        title: 'Filling GPU slots',
        plainTitle: 'Filling GPU slots',
        overviewHint: '64-Slot GPU Core Grid',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Core Occupancy</div>
            <div>$$\text{Occ} = \frac{B_{\text{SM}} \lceil T_b / 32 \rceil}{W_{\max}}$$</div>
            <p>Occupancy $\text{Occ}$ divides active warps ($B_{\text{SM}}$ blocks times $\lceil T_b / 32 \rceil$ warps each) by hardware warp slots $W_{\max}$.</p>
          </div>
          <p class="slide-takeaway">Balanced block sizes fill enough warp slots to hide latency without exhausting registers per thread.</p>
          <ul class="point-list">
            <li><strong>Practical target:</strong> strong data reuse at moderate occupancy often outperforms $100\%$ occupancy with register spills.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{Occ}$`, short: 'Occupancy', desc: R`Fraction of a GPU core's warp slots actively occupied by thread teams.` },
          { sym: R`$B_{\text{SM}}, T_b$`, short: 'Blocks & block threads', desc: R`Resident blocks per core ($B_{\text{SM}}$) and threads bundled in each block ($T_b$).` },
          { sym: R`$W_{\max}$`, short: 'Max warp slots', desc: R`Hardware ceiling of resident warps per GPU core (typically $64$).` }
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
        overviewHint: 'Weight-Stationary Grid Wave',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Matrix Multiply</div>
            <div>$$C_{ij} = \sum_{k=1}^{K} A_{ik} B_{kj}$$</div>
            <p>Output entry $C_{ij}$ accumulates products of flowing input $A_{ik}$ and stationary weight $B_{kj}$ over inner index $k = 1, \dots, K$.</p>
          </div>
          <p class="slide-takeaway">While GPUs schedule dynamic warps, a TPU systolic array eliminates scheduling overhead by streaming data directly across a 2D grid.</p>
          <ul class="point-list">
            <li><strong>Direct handoff:</strong> neighbor cells pass inputs and partial sums on every clock tick without touching shared memory.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{MXU}$`, short: 'Matrix Multiply Unit', desc: R`TPU 2D systolic grid of simple multiply-add cells wired straight to neighbors.` },
          { sym: R`$A, B, C$`, short: 'Matrices', desc: R`Flowing input matrix $A$, stationary weight matrix $B$, and accumulated output matrix $C$.` },
          { sym: R`$i, j, k, K$`, short: 'Indices & inner width', desc: R`Output row $i$, column $j$, summation index $k$, and shared inner dimension $K$.` }
        ]
      },

      // 14. Data reuse & pipeline fill time
      {
        id: 'systolic-reuse',
        partId: 'part-1',
        layout: 'split',
        labId: 'systolic-reuse-lab',
        title: 'Data reuse & fill time',
        plainTitle: 'Data reuse & fill time',
        overviewHint: 'Grid Reuse & Startup Cycles',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Reuse &amp; Fill Cycles</div>
            <div>$$I_{\text{MXU}} = \frac{N}{b}, \qquad T = 2N + M - 1$$</div>
            <p>An $N \times N$ grid yields steady-state reuse $I_{\text{MXU}} = N/b$ (at $b$ bytes per element) and finishes $M$ input rows in $T$ cycles.</p>
          </div>
          <p class="slide-takeaway">Larger systolic grids reuse each loaded value more times after paying a brief diagonal fill and drain wave.</p>
          <ul class="point-list">
            <li><strong>Large batches:</strong> streaming many rows ($M \gg N$) amortizes the $2N - 1$ fill and drain overhead.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$I_{\text{MXU}}$`, short: 'Grid reuse', desc: R`Steady-state math operations performed per byte crossing an $N \times N$ systolic grid.` },
          { sym: R`$N, M, b$`, short: 'Grid, batch & bytes', desc: R`Systolic array width $N$ ($128$ or $256$), input batch rows $M$, and bytes $b$ per number.` },
          { sym: R`$T$`, short: 'Total ticks', desc: R`Clock cycles needed to fill the array, stream $M$ input rows, and drain outputs.` }
        ]
      },

      // 15. Small GPU tiles vs. large TPU grids
      {
        id: 'tc-vs-mxu-tiles',
        partId: 'part-1',
        layout: 'compare',
        labId: 'tile-padding-lab',
        title: 'GPU tiles vs. TPU grids',
        plainTitle: 'GPU tiles vs. TPU grids',
        overviewHint: 'Tile Size & Padding Waste',
        contentHtml: R`
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">GPU Tensor Core</div>
              <h3>16×16 Small Tiles</h3>
              <p>Compact tiles fit irregular matrix shapes with very little wasted zero padding.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">TPU Systolic Grid (MXU)</div>
              <h3>128×128 Large Grid</h3>
              <p>Large grids maximize data reuse on dense matrices aligned to multiples of 128.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\text{MMA}$`, short: 'Matrix Multiply-Accumulate', desc: R`Compact matrix-tile instruction executed inside GPU Tensor Cores.` },
          { sym: R`$N$`, short: 'Grid alignment', desc: R`TPU array edge length ($128$ or $256$), where unaligned dimensions must be padded with zeros.` }
        ]
      },

      // 16. Regular vs. irregular workloads
      {
        id: 'gpu-tpu-irregular',
        partId: 'part-1',
        layout: 'split',
        labId: 'irregularity-lab',
        title: 'Regular vs. irregular',
        plainTitle: 'Regular vs. irregular',
        overviewHint: 'Dynamic GPU vs. Static TPU',
        contentHtml: R`
          <p class="slide-takeaway">Tile size pairs with scheduling style to determine how each accelerator handles uneven work.</p>
          <ul class="point-list">
            <li><strong>GPUs:</strong> hardware warp schedulers adapt dynamically to branches and sparse workloads.</li>
            <li><strong>TPUs:</strong> compilers pre-plan static schedules that excel on smooth, predictable dense pipelines.</li>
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
        overviewHint: 'Registers to Main Memory',
        contentHtml: R`
          <p class="slide-takeaway">Even well-scheduled GPU cores and TPU grids stall when memory feeds them slowly, making data placement critical.</p>
          <ul class="point-list">
            <li><strong>On-chip memory (SRAM):</strong> small workspace running at tens of TB/s right beside compute units.</li>
            <li><strong>Main memory (HBM):</strong> holds tens of gigabytes off die at much lower bandwidth.</li>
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
        title: 'Clean memory blocks',
        plainTitle: 'Clean memory blocks',
        overviewHint: 'Coalesced Memory Fetches',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Fetch Efficiency</div>
            <div>$$\eta_{\text{coal}} = \frac{1}{N_{\text{trans}}}$$</div>
            <p>Coalescing efficiency $\eta_{\text{coal}}$ is the reciprocal of $N_{\text{trans}}$, the number of 128-byte blocks fetched for one warp load.</p>
          </div>
          <p class="slide-takeaway">Neighboring threads reading adjacent addresses combine into one clean 128-byte HBM transaction.</p>
          <ul class="point-list">
            <li><strong>Contiguous reads:</strong> strided or scattered addresses multiply memory trips and waste bandwidth.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\eta_{\text{coal}}$`, short: 'Coalescing efficiency', desc: R`Share of fetched 128-byte memory blocks actually used by a thread team.` },
          { sym: R`$N_{\text{trans}}$`, short: 'Memory trips', desc: R`Count of separate 128-byte blocks fetched to satisfy one warp load.` }
        ]
      },

      // 19. Avoiding fast-memory traffic jams
      {
        id: 'smem-banks',
        partId: 'part-2',
        layout: 'split',
        labId: 'smem-banks-lab',
        title: 'Fast-memory bank jams',
        plainTitle: 'Fast-memory bank jams',
        overviewHint: '32-Lane Bank Conflicts',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Memory Lane Index</div>
            <div>$$b_t = (\text{offset} + t \cdot s) \bmod 32$$</div>
            <p>Thread $t$ requests bank $b_t \in \{0, \dots, 31\}$ determined by base address $\text{offset}$ and stride $s$.</p>
          </div>
          <p class="slide-takeaway">Once data reaches on-chip SRAM, 32 parallel memory banks serve all warp lanes simultaneously unless addresses collide.</p>
          <ul class="point-list">
            <li><strong>Padding fix:</strong> shifting each row by $+1$ word breaks colliding even strides.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$b_t$`, short: 'Memory bank lane', desc: R`Which of the 32 fast-memory banks ($0$ to $31$) thread $t$ requests.` },
          { sym: R`$t, \text{offset}$`, short: 'Thread & base word', desc: R`Warp lane index $t \in \{0, \dots, 31\}$ and starting word index $\text{offset}$ in shared memory.` },
          { sym: R`$s$`, short: 'Step stride', desc: R`Spacing between neighboring thread addresses, where even strides jam the same memory bank.` }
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
        overviewHint: 'Memory vs. Math Ceiling',
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Roofline Ceiling</div>
            <div>$$P(I) = \min\!\left(P_{\text{peak}},\, I \cdot B_{\text{HBM}}\right)$$</div>
            <p>Attainable rate $P(I)$ is bounded by peak math $P_{\text{peak}}$ and arithmetic intensity $I$ times HBM bandwidth $B_{\text{HBM}}$.</p>
          </div>
          <p class="slide-takeaway">The roofline unites memory bandwidth and peak compute into one visual ceiling for every kernel.</p>
          <ul class="point-list">
            <li><strong>Two regimes:</strong> $I \lt I^*$ is memory-bound, whereas $I \ge I^*$ reaches the compute ceiling.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P(I), P_{\text{peak}}$`, short: 'Attainable & peak rate', desc: R`Achievable rate $P(I)$ at intensity $I$ and hardware compute ceiling $P_{\text{peak}}$ (TFLOP/s).` },
          { sym: R`$I, B_{\text{HBM}}$`, short: 'Intensity & HBM speed', desc: R`Arithmetic intensity $I$ (FLOP/byte) and off-chip main memory bandwidth $B_{\text{HBM}}$ (TB/s).` },
          { sym: R`$I^*$`, short: 'Ridge corner', desc: R`Balance threshold $P_{\text{peak}} / B_{\text{HBM}}$ separating memory-bound and compute-bound regimes.` }
        ]
      },

      // 21. Where real tasks sit on the roofline
      {
        id: 'roofline-kernels',
        partId: 'part-2',
        layout: 'split',
        labId: 'roofline-kernels-lab',
        title: 'Tasks on the roofline',
        plainTitle: 'Tasks on the roofline',
        overviewHint: 'Batch Size & GEMM Reuse',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Matrix-Multiply Reuse</div>
            <div>$$I_{\text{GEMM}} = \frac{2MNK}{b(MK + KN + MN)}$$</div>
            <p>Matrix intensity $I_{\text{GEMM}}$ divides $2MNK$ operations by total bytes moved ($b$ bytes per element) for an $(M \times K)(K \times N)$ product.</p>
          </div>
          <p class="slide-takeaway">Increasing batch size $M$ reuses each loaded weight more often, moving dense layers past the roofline ridge.</p>
          <ul class="point-list">
            <li><strong>Batching effect:</strong> small-batch decode stays memory-bound while large-batch training becomes compute-bound.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$I_{\text{GEMM}}$`, short: 'Matrix reuse ratio', desc: R`Operations per byte for multiplying an $M \times K$ matrix by a $K \times N$ matrix.` },
          { sym: R`$M, N, K$`, short: 'Matrix sizes', desc: R`Batch rows $M$, output columns $N$, and shared inner dimension $K$.` },
          { sym: R`$b$`, short: 'Bytes per number', desc: R`Storage size per element in bytes ($2$ for BF16/FP16, $4$ for FP32, $8$ for FP64).` }
        ]
      },

      // 22. Reuse via small on-chip tiles
      {
        id: 'sram-tiling',
        partId: 'part-2',
        layout: 'split',
        labId: 'sram-tiling-lab',
        title: 'On-chip tiling',
        plainTitle: 'On-chip tiling',
        overviewHint: 'On-Chip Block Tiling',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Tiled Reuse</div>
            <div>$$I_{\text{tile}} \approx \frac{T}{b}$$</div>
            <p>Holding square $T \times T$ blocks ($b$ bytes per element) in on-chip SRAM raises arithmetic intensity to $I_{\text{tile}} \approx T / b$.</p>
          </div>
          <p class="slide-takeaway">To achieve high intensity on real hardware, kernels load compact blocks into fast SRAM and reuse them repeatedly.</p>
          <ul class="point-list">
            <li><strong>Memory savings:</strong> caching $T \times T$ tiles within capacity $M_{\text{SRAM}}$ cuts HBM traffic by a factor of $T$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$I_{\text{tile}}$`, short: 'Tiled reuse', desc: R`Math-to-memory ratio $T/b$ gained by keeping $T \times T$ tiles in fast SRAM.` },
          { sym: R`$T, b$`, short: 'Tile width & bytes', desc: R`Side length $T$ of a square SRAM tile and element storage size $b$ in bytes.` },
          { sym: R`$M_{\text{SRAM}}$`, short: 'On-chip capacity', desc: R`Size of fast SRAM workspace limiting how large a tile can fit.` }
        ]
      },

      // 23. Fast attention on-chip (FlashAttention)
      {
        id: 'flash-attention',
        partId: 'part-2',
        layout: 'split',
        labId: 'flash-hbm-lab',
        title: 'On-chip FlashAttention',
        plainTitle: 'On-chip FlashAttention',
        overviewHint: 'IO-Aware FlashAttention',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">FlashAttention Memory Traffic</div>
            <div>$$\text{HBM}_{\text{flash}} = \Theta\!\left(\frac{N^2 d^2}{M_{\text{SRAM}}}\right)$$</div>
            <p>Tiled attention traffic $\text{HBM}_{\text{flash}}$ scales with sequence length $N$ and head dimension $d$, divided by SRAM size $M_{\text{SRAM}}$.</p>
          </div>
          <p class="slide-takeaway">Applying on-chip tiling to Transformer attention avoids materializing giant $N \times N$ score tables in HBM.</p>
          <ul class="point-list">
            <li><strong>Online softmax:</strong> tracking running maximum $m$ and normalizer $\ell$ keeps all intermediate scores in SRAM.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{HBM}_{\text{flash}}$`, short: 'Attention memory IO', desc: R`Reduced main-memory traffic achieved by keeping $N \times N$ attention scores in SRAM.` },
          { sym: R`$N, d, M_{\text{SRAM}}$`, short: 'Sequence, head & SRAM', desc: R`Sequence length $N$, attention head dimension $d$, and on-chip SRAM capacity $M_{\text{SRAM}}$.` },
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
        title: 'Storing decimals',
        plainTitle: 'Storing decimals',
        overviewHint: 'Sign, Scale & Detail Bits',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Floating-Point Value</div>
            <div>$$x = (-1)^s \cdot 2^{e - \text{bias}} \cdot \left(1 + m \cdot 2^{-M}\right)$$</div>
            <p>A normal number $x$ combines sign bit $s$, shifted exponent $e - \text{bias}$, and $M$-bit mantissa integer $m$.</p>
          </div>
          <p class="slide-takeaway">Beyond tiling data in SRAM, shrinking each number's bit width directly multiplies both memory bandwidth and math rate.</p>
          <ul class="point-list">
            <li><strong>Compact math:</strong> fewer bits move more values per byte and pack more arithmetic units onto the die.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$x, \text{bias}$`, short: 'Value & exponent offset', desc: R`Represented floating-point value $x$ and fixed exponent offset $\text{bias}$ ($127$ in FP32 and BF16).` },
          { sym: R`$s, e, m$`, short: 'Number bit fields', desc: R`Sign bit $s$ ($\pm$), unsigned scale exponent $e$, and fractional detail bits $m$.` },
          { sym: R`$M$`, short: 'Detail bit width', desc: R`Number of mantissa bits controlling decimal accuracy ($52$ in FP64 down to $3$ in FP8).` }
        ]
      },

      // 25. Trading decimal bits for speed
      {
        id: 'fp-range',
        partId: 'part-3',
        layout: 'split',
        labId: 'fp-range-lab',
        title: 'Fewer bits, more speed',
        plainTitle: 'Fewer bits, more speed',
        overviewHint: 'FP64 to FP8 Range & Error',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Rounding Step</div>
            <div>$$\epsilon_{\text{mach}} = 2^{-M}$$</div>
            <p>Machine epsilon $\epsilon_{\text{mach}}$ equals $2^{-M}$, the relative gap next to $1.0$ set by mantissa width $M$.</p>
          </div>
          <p class="slide-takeaway">Reducing bits forces a choice between wide exponent range and fine mantissa precision.</p>
          <ul class="point-list">
            <li><strong>Range first:</strong> BF16 keeps FP32 exponent range so tiny gradients survive, while FP8 splits E4M3 and E5M2.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\epsilon_{\text{mach}}, M$`, short: 'Rounding step & bits', desc: R`Relative gap $\epsilon_{\text{mach}} = 2^{-M}$ between $1.0$ and the next representable number for $M$ mantissa bits.` },
          { sym: R`$\text{BF16}$`, short: 'Brain Float 16', desc: R`16-bit AI format keeping FP32's wide exponent range so tiny gradients avoid underflow.` },
          { sym: R`$\text{FP8}$`, short: '8-bit decimals', desc: R`Ultra-compact formats: E4M3 for weights and activations, and E5M2 for wider gradients.` }
        ]
      },

      // 26. Why physics grids wait on memory
      {
        id: 'scicomp-intensity',
        partId: 'part-3',
        layout: 'split',
        labId: 'scicomp-intensity-lab',
        title: 'Memory-bound grids',
        plainTitle: 'Memory-bound grids',
        overviewHint: 'Sparse Physics & Stencils',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Sparse Multiply Intensity</div>
            <div>$$I_{\text{SpMV}} \approx \frac{2\,\text{FLOPs}}{12\,\text{B}} \approx 0.17\,\text{FLOP/B}$$</div>
            <p>Sparse intensity $I_{\text{SpMV}}$ pairs $2$ FLOPs per nonzero with $12$ bytes loaded ($8$-byte FP64 value plus $4$-byte index).</p>
          </div>
          <p class="slide-takeaway">While dense AI layers benefit from lower precision, sparse physics meshes do minimal math per byte fetched.</p>
          <ul class="point-list">
            <li><strong>Bandwidth bound:</strong> sparse lookups and 3D stencils ($I_{\text{stencil}}$) sit far below peak chip math speeds.</li>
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
        title: '64-bit science math',
        plainTitle: '64-bit science math',
        overviewHint: 'FP64 Physics vs. 16-Bit AI',
        contentHtml: R`
          <p class="slide-takeaway">Beyond low arithmetic intensity, stiff scientific solvers demand 64-bit precision that AI-focused hardware omits.</p>
          <ul class="point-list">
            <li><strong>Exact solvers:</strong> datacenter GPUs provide native 64-bit units for stiff PDE and FEM simulations.</li>
            <li><strong>AI surrogates:</strong> TPUs accelerate batched FFTs and 16-bit neural operator models.</li>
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
        title: 'Mixed-precision sums',
        plainTitle: 'Mixed-precision sums',
        overviewHint: 'Mixed-Precision Accumulation',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Mixed-Precision Step</div>
            <div>$$c_{\text{FP32}} \leftarrow c_{\text{FP32}} + a_{\text{BF16}} b_{\text{BF16}}$$</div>
            <p>Compact BF16 inputs $a_{\text{BF16}}$ and $b_{\text{BF16}}$ multiply fast and accumulate into a 32-bit running sum $c_{\text{FP32}}$.</p>
          </div>
          <p class="slide-takeaway">Mixed precision bridges speed and stability by pairing compact multiplications with high-precision accumulation.</p>
          <ul class="point-list">
            <li><strong>Safe totals:</strong> 32-bit accumulators prevent small dot-product terms from rounding away over long reductions.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$c_{\text{FP32}}$`, short: '32-bit running sum', desc: R`High-accuracy FP32 accumulator preventing rounding drift across long matrix dot products.` },
          { sym: R`$a_{\text{BF16}}, b_{\text{BF16}}$`, short: '16-bit operands', desc: R`Compact BF16 input entries multiplied together before accumulation in FP32.` },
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
        title: 'Linking chips at scale',
        plainTitle: 'Linking chips at scale',
        lead: 'Once a model outgrows one chip, interconnect topology governs how clusters exchange data.',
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
        overviewHint: 'Hops & Bisection Growth',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">3D Torus Scaling</div>
            <div>$$D_{3\text{D}} = \frac{3}{2}P^{1/3}, \qquad B_{\text{bis}} \propto P^{2/3}$$</div>
            <p>Across $P$ chips on a cubic 3D torus, worst-case hops $D_{3\text{D}}$ scale as $P^{1/3}$ and cross-cut bandwidth $B_{\text{bis}}$ scales as $P^{2/3}$.</p>
          </div>
          <p class="slide-takeaway">Direct 3D tori scale affordably without central switches, while switch trees keep hop counts constant.</p>
          <ul class="point-list">
            <li><strong>Design tradeoff:</strong> direct grids minimize switch hardware, and switch trees maintain uniform latency across all pairs.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P$`, short: 'Cluster chip count', desc: R`Total number of interconnected accelerator chips in the cluster.` },
          { sym: R`$D_{3\text{D}}$`, short: 'Max hop count', desc: R`Longest shortest-path distance ($\frac{3}{2}P^{1/3}$) across a cubic 3D torus of $P$ chips.` },
          { sym: R`$B_{\text{bis}}$`, short: 'Cross-cut bandwidth', desc: R`Total wire speed crossing the middle when cutting a cluster in half.` }
        ]
      },

      // 31. Sharing updates across chips
      {
        id: 'collective-ops',
        partId: 'part-4',
        layout: 'split',
        labId: 'collective-flow-lab',
        title: 'Sharing chip updates',
        plainTitle: 'Sharing chip updates',
        overviewHint: 'AllReduce & AllToAll Flows',
        contentHtml: R`
          <p class="slide-takeaway">Distributed training runs structured group communication patterns called collectives across these chip networks.</p>
          <ul class="point-list">
            <li><strong>AllReduce:</strong> sums gradients across every chip and returns the shared result to all.</li>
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
        title: 'Ring vs. tree links',
        plainTitle: 'Ring vs. tree links',
        overviewHint: 'Latency vs. Bandwidth Cost',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Ring Travel Time</div>
            <div>$$\begin{aligned} T_{\text{ring}} &= 2(P - 1)\alpha \\ &\quad + 2\frac{P - 1}{P}\frac{M}{B} \end{aligned}$$</div>
            <p>Ring AllReduce time $T_{\text{ring}}$ across $P$ chips sums startup latency ($2(P-1)\alpha$) and bandwidth transfer for payload $M$ over link rate $B$.</p>
          </div>
          <p class="slide-takeaway">Tree collectives finish small messages rapidly, while ring collectives saturate link bandwidth on large payloads.</p>
          <ul class="point-list">
            <li><strong>Crossover:</strong> binary trees cut startup hops from $2(P-1)$ to $2\log_2 P$ for small messages.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$T_{\text{ring}}, P$`, short: 'Ring time & chips', desc: R`Total ring AllReduce duration $T_{\text{ring}}$ across $P$ participating chips.` },
          { sym: R`$\alpha$`, short: 'Startup delay', desc: R`Fixed microseconds spent initiating each network hop regardless of message size.` },
          { sym: R`$B, M$`, short: 'Wire speed & payload', desc: R`Link bandwidth $B$ (GB/s) and message volume $M$ (bytes) synchronized across $P$ chips.` }
        ]
      },

      // 33. Splitting model memory across chips
      {
        id: 'zero-sharding',
        partId: 'part-4',
        layout: 'split',
        labId: 'zero-mem-lab',
        title: 'Sharding model memory',
        plainTitle: 'Sharding model memory',
        overviewHint: 'ZeRO / FSDP Sharding',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Sharded Memory</div>
            <div>$$M_{\text{chip}} \approx \frac{16\Psi}{N_d}\,\text{bytes}$$</div>
            <p>Per-chip state memory $M_{\text{chip}}$ divides mixed-precision training states ($16$ bytes per parameter $\Psi$) across $N_d$ sharded chips.</p>
          </div>
          <p class="slide-takeaway">Using ReduceScatter and AllGather collectives, sharding weights and optimizer states fits frontier models inside chip HBM.</p>
          <ul class="point-list">
            <li><strong>Divide and fit:</strong> partitioning optimizer states, gradients, and weights across $N_d$ chips prevents out-of-memory failures.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\Psi$`, short: 'Model parameters', desc: R`Total learned weights in a model (mixed-precision AdamW uses about $16$ bytes per weight).` },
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
        title: 'Pipeline training (1F1B)',
        plainTitle: 'Pipeline training (1F1B)',
        overviewHint: '1F1B Pipeline Bubbles',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Idle Bubble Share</div>
            <div>$$f_{\text{bubble}} = \frac{p - 1}{m + p - 1}$$</div>
            <p>Idle fraction $f_{\text{bubble}}$ shrinks as the number of microbatches $m$ grows large relative to pipeline stages $p$.</p>
          </div>
          <p class="slide-takeaway">Splitting deep layers across pipeline stages sends microbatches through an assembly line to trim idle gaps.</p>
          <ul class="point-list">
            <li><strong>1F1B schedule:</strong> alternating one forward and one backward microbatch caps in-flight activation memory.</li>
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
        title: 'Splitting one layer',
        plainTitle: 'Splitting one layer',
        overviewHint: 'Tensor Parallelism Links',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Sync Overhead</div>
            <div>$$\frac{T_{\text{comm}}}{T_{\text{comp}}} \propto \frac{d_{\text{tp}}}{B_{\text{link}}}$$</div>
            <p>The ratio of communication time $T_{\text{comm}}$ to compute time $T_{\text{comp}}$ grows with tensor split width $d_{\text{tp}}$ and shrinks with link bandwidth $B_{\text{link}}$.</p>
          </div>
          <p class="slide-takeaway">When a single layer is too wide for one chip, slicing its matrix multiplies demands ultra-fast local links.</p>
          <ul class="point-list">
            <li><strong>Stay local:</strong> keep tensor parallelism inside fast intra-node NVLink or ICI domains.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$T_{\text{comm}}, T_{\text{comp}}$`, short: 'Sync & compute time', desc: R`Per-layer AllReduce communication duration $T_{\text{comm}}$ and matrix compute duration $T_{\text{comp}}$.` },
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
        lead: 'To orchestrate sharding, tiling, and scheduling automatically, compilers lower Python math into chip instructions.',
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
        title: 'Fusing memory steps',
        plainTitle: 'Fusing memory steps',
        overviewHint: 'Eager vs. Fused Speedup',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Fused Memory Savings</div>
            <div>$$\text{HBM}_{\text{fused}} = \frac{1}{L}\,\text{HBM}_{\text{eager}}$$</div>
            <p>Merging $L$ chained elementwise operations reduces main-memory traffic from $\text{HBM}_{\text{eager}}$ to $\text{HBM}_{\text{fused}}$.</p>
          </div>
          <p class="slide-takeaway">A key compiler optimization is kernel fusion, which keeps intermediate values in registers and skips extra HBM trips.</p>
          <ul class="point-list">
            <li><strong>Single pass:</strong> combining $L$ sequential operations reads and writes main memory once.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$L$`, short: 'Merged steps', desc: R`Number of simple math steps combined into one fast fused chip kernel.` },
          { sym: R`$\text{HBM}_{\text{fused}}, \text{HBM}_{\text{eager}}$`, short: 'Fused & eager traffic', desc: R`Main-memory bytes transferred by one fused kernel versus $L$ separate eager kernels.` }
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
        title: 'Why quantum helps',
        plainTitle: 'Why quantum helps',
        overviewHint: 'Quantum vs. Classical Scaling',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Grover Search Scaling</div>
            <div>$$\mathcal{O}(\sqrt{N}) \;\text{ vs. }\; \mathcal{O}(N)$$</div>
            <p>Searching $N$ unsorted items takes $\mathcal{O}(\sqrt{N})$ quantum queries compared to $\mathcal{O}(N)$ classical checks.</p>
          </div>
          <p class="slide-takeaway">Even vast classical clusters hit an exponential wall in quantum chemistry and structured search, motivating quantum co-processors.</p>
          <ul class="point-list">
            <li><strong>Hybrid future:</strong> quantum co-processors target chemistry and factoring while GPUs and TPUs lead dense AI.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$N, \mathcal{O}(\sqrt{N})$`, short: 'Search space & scaling', desc: R`Number of unsorted items $N$ and Grover's quadratic query speedup versus classical $\mathcal{O}(N)$.` },
          { sym: R`$\text{NISQ}$`, short: 'Near-term quantum era', desc: R`Noisy Intermediate-Scale Quantum hardware with tens to hundreds of noisy qubits.` }
        ]
      },

      // 39. Bits vs. qubits & superposition
      {
        id: 'quantum-qubit',
        partId: 'part-quantum',
        layout: 'split',
        labId: 'quantum-qubit-lab',
        title: 'Qubits & superposition',
        plainTitle: 'Qubits & superposition',
        overviewHint: 'Bloch Sphere & Qubit Blend',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Qubit State</div>
            <div>$$\begin{aligned} |\psi\rangle &= \alpha|0\rangle + \beta|1\rangle \\ |\alpha|^2 &+ |\beta|^2 = 1 \end{aligned}$$</div>
            <p>State $|\psi\rangle$ blends basis states $|0\rangle$ and $|1\rangle$ with complex amplitudes $\alpha$ and $\beta$ whose squared magnitudes sum to $1$.</p>
          </div>
          <p class="slide-takeaway">Where a classical bit stores $0$ or $1$, a qubit holds a coherent wave superposition until observed.</p>
          <ul class="point-list">
            <li><strong>Measurement:</strong> reading the qubit collapses $|\psi\rangle$ to $0$ with chance $|\alpha|^2$ or $1$ with chance $|\beta|^2$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$|\psi\rangle, |0\rangle, |1\rangle$`, short: 'Qubit & basis states', desc: R`Quantum superposition state $|\psi\rangle$ built from computational basis states $|0\rangle$ and $|1\rangle$.` },
          { sym: R`$\alpha, \beta$`, short: 'Wave amplitudes', desc: R`Complex weights whose squared magnitudes $|\alpha|^2$ and $|\beta|^2$ give outcome probabilities.` }
        ]
      },

      // 40. Quantum gates & wave interference
      {
        id: 'quantum-gates',
        partId: 'part-quantum',
        layout: 'split',
        labId: 'quantum-gate-lab',
        title: 'Gates & interference',
        plainTitle: 'Gates & interference',
        overviewHint: 'Hadamard & Wave Cancellation',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Hadamard Gate</div>
            <div>$$H|0\rangle = \frac{|0\rangle + |1\rangle}{\sqrt{2}}$$</div>
            <p>The Hadamard gate $H$ maps $|0\rangle$ into an equal superposition of $|0\rangle$ and $|1\rangle$ with amplitude $1/\sqrt{2}$ each.</p>
          </div>
          <p class="slide-takeaway">Reversible quantum gates $U$ rotate amplitudes so target answers reinforce and incorrect paths cancel out.</p>
          <ul class="point-list">
            <li><strong>Interference:</strong> signed amplitudes subtract along wrong paths while amplifying correct outcomes.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$H$`, short: 'Hadamard gate', desc: R`Core single-qubit gate that places $|0\rangle$ into an equal 50/50 superposition.` },
          { sym: R`$U$`, short: 'Quantum gate', desc: R`Reversible unitary rotation acting on qubit amplitudes to choreograph wave interference.` }
        ]
      },

      // 41. Entanglement & 2^n states
      {
        id: 'quantum-entangle',
        partId: 'part-quantum',
        layout: 'split',
        labId: 'quantum-entangle-lab',
        title: R`Entanglement &amp; $2^n$`,
        plainTitle: 'Entanglement & 2^n',
        overviewHint: 'Bell Pairs & Exponential Space',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Bell State</div>
            <div>$$|\Phi^+\rangle = \frac{|00\rangle + |11\rangle}{\sqrt{2}}$$</div>
            <p>Bell pair $|\Phi^+\rangle$ links two qubits equally across joint states $|00\rangle$ and $|11\rangle$, illustrating how $n$ qubits span $2^n$ states.</p>
          </div>
          <p class="slide-takeaway">Multi-qubit gates entangle qubits into shared states whose classical memory cost doubles with every added qubit.</p>
          <ul class="point-list">
            <li><strong>Correlated outcomes:</strong> measuring one qubit of $|\Phi^+\rangle$ immediately fixes its entangled partner.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$|\Phi^+\rangle, |00\rangle, |11\rangle$`, short: 'Entangled Bell pair', desc: R`Two linked qubits in $|\Phi^+\rangle$ that always measure identically as $|00\rangle$ or $|11\rangle$.` },
          { sym: R`$n, 2^n$`, short: 'Qubits & state space', desc: R`Number of qubits $n$ spanning $2^n$ joint wave amplitudes.` }
        ]
      },

      // 42. Quantum noise & error correction
      {
        id: 'quantum-noise',
        partId: 'part-quantum',
        layout: 'split',
        labId: 'quantum-noise-lab',
        title: 'Noise & error codes',
        plainTitle: 'Noise & error codes',
        lead: 'Fragile qubits lose coherence quickly, so logical qubits bundle many physical qubits for protection.',
        overviewHint: 'Decoherence & Error Codes',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Circuit Fidelity</div>
            <div>$$F \approx e^{-t / T_2}(1 - \epsilon_g)^D$$</div>
            <p>Fidelity $F$ decays with runtime $t$ over coherence time $T_2$ and per-gate error $\epsilon_g$ compounded across depth $D$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Error codes:</strong> surface codes trade many physical qubits per logical qubit to push errors below threshold.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$F$`, short: 'Circuit fidelity', desc: R`Probability that a noisy quantum circuit finishes with the correct state.` },
          { sym: R`$t, T_2$`, short: 'Runtime & coherence', desc: R`Total circuit execution time $t$ and qubit phase coherence lifetime $T_2$.` },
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
        lead: 'Bringing every hardware principle together, click any step to inspect the bottleneck metric and practical fix.',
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
          { sym: R`$I / I^*$`, short: 'Roofline ratio', desc: R`Quick diagnostic comparing your code's arithmetic intensity $I$ against the chip balance point $I^*$.` },
          { sym: R`$\text{MFU}$`, short: 'Useful chip speed', desc: R`Model FLOPs Utilization: real sustained speed divided by advertised chip peak.` }
        ]
      },

      // 44. Choosing CPU, GPU, TPU, or Quantum
      {
        id: 'workload-advisor',
        partId: 'synthesis',
        layout: 'split',
        labId: 'workload-advisor-lab',
        title: 'Choosing the right chip',
        plainTitle: 'Choosing the right chip',
        overviewHint: '4-Chip Workload Advisor',
        contentHtml: R`
          <p class="slide-takeaway">Matching the right architecture to each workload prevents fighting hardware bottlenecks from the outset.</p>
          <ul class="point-list">
            <li><strong>CPU &amp; GPU:</strong> CPUs lead branch-heavy logic, while GPUs lead sparse FP64 physics and flexible AI.</li>
            <li><strong>TPU &amp; Quantum:</strong> TPUs scale dense regular AI, while quantum co-processors target molecular simulation.</li>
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
      { sym: R`$P, D_{3\text{D}}, B_{\text{bis}}$`, desc: R`Cluster size $P$, 3D torus hop distance $\frac{3}{2}P^{1/3}$, and cross-cut bandwidth $P^{2/3}$.`, part: 'Part V · Supercomputers & Compilers' },
      { sym: R`$\text{NVLink / ICI / OCS}$`, desc: R`High-speed GPU/TPU chip interconnects and mirror-based TPU Optical Circuit Switches.`, part: 'Part V · Supercomputers & Compilers' },
      { sym: R`$\alpha, B, M$`, desc: R`Network startup delay $\alpha$, wire speed $B$, and payload bytes $M$ in communication models.`, part: 'Part V · Supercomputers & Compilers' },
      { sym: R`$\Psi, N_d, d_{\text{tp}}$`, desc: R`Model weight count $\Psi$, data-parallel shard count $N_d$, and per-layer split width $d_{\text{tp}}$.`, part: 'Part V · Supercomputers & Compilers' },
      { sym: R`$f_{\text{bubble}}, p, m$`, desc: R`Pipeline idle share $(p - 1) / (m + p - 1)$ across $p$ stages and $m$ microbatches.`, part: 'Part V · Supercomputers & Compilers' },
      { sym: R`$L, \text{HBM}_{\text{fused}}$`, desc: R`Merged chain of $L$ steps reducing main-memory traffic by $1 / L$.`, part: 'Part V · Supercomputers & Compilers' },

      // Part VI · Quantum Computing
      { sym: R`$|\psi\rangle, \alpha, \beta$`, desc: R`Qubit superposition state $\alpha|0\rangle + \beta|1\rangle$ with measurement chances $|\alpha|^2$ and $|\beta|^2$.`, part: 'Part VI · Quantum Computing' },
      { sym: R`$H, U$`, desc: R`Hadamard ($H$) and reversible quantum gates ($U$) rotating qubit waves to steer interference.`, part: 'Part VI · Quantum Computing' },
      { sym: R`$|\Phi^+\rangle, 2^n$`, desc: R`Entangled two-qubit Bell pair and $2^n$ linked states spanned by $n$ qubits.`, part: 'Part VI · Quantum Computing' },
      { sym: R`$F, t, T_2, \epsilon_g, D$`, desc: R`Circuit fidelity $e^{-t/T_2}(1 - \epsilon_g)^D$ set by runtime $t$, coherence time $T_2$, gate error $\epsilon_g$, and depth $D$.`, part: 'Part VI · Quantum Computing' },
      { sym: R`$\mathcal{O}(\sqrt{N}), \text{NISQ}$`, desc: R`Grover search scaling versus classical $\mathcal{O}(N)$, and Noisy Intermediate-Scale Quantum chips.`, part: 'Part VI · Quantum Computing' },

      // Synthesis & References
      { sym: R`$\text{MFU}$`, desc: R`Model FLOPs Utilization: real sustained speed divided by a cluster's advertised peak.`, part: 'Synthesis & References' }
    ],

    references: PAPER_REFS.concat(GUIDE_REFS)
  };
})();
