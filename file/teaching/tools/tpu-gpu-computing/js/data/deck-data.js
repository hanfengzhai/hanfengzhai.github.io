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
      kind: 'TPU Supercomputer',
      title: 'TPU v4: An Optically Reconfigurable Supercomputer for Machine Learning',
      citation: 'N. P. Jouppi et al., ISCA 2023.',
      url: 'https://arxiv.org/abs/2304.01433',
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
      kind: 'Scaling Guide',
      title: 'How to Scale Your Model: A Systems View of LLMs on TPUs',
      citation: 'J. Austin et al., Google DeepMind JAX Scaling Book.',
      url: 'https://jax-ml.github.io/scaling-book/',
      linkLabel: 'Open Book'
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
      title: 'TPU & GPU Computing',
      eyebrow: 'Educational Tools · Accelerator Architecture',
      badge: '37 Slides · 34 Live Labs',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      ctaLabel: 'Start Exploring →',
      canvasHint: 'Move pointer across the stage to steer systolic wavefronts and warp execution lanes.',
      themeStorageKey: 'tpugpu_theme',
      siteHomeUrl: 'https://hanfengzhai.com/',
      notesUrl: 'https://hanfengzhai.com/note',
      closingKicker: 'Educational Tools · TPU & GPU Computing',
      closingHeading: 'Architecture meets math.',
      closingSub: 'Press S for the symbol glossary, G for the 37-slide grid, or T to switch between Light Paper and Dark Studio.',
      heroLinks: [
        { label: 'All Notes & Tools', url: 'https://hanfengzhai.com/note' },
        { label: 'Large-Scale ML Notes (PDF)', url: 'https://hanfengzhai.com/file/teaching/notes/LargeScaleML_note.pdf' }
      ]
    },

    parts: {
      intro: { label: 'Overview', shortLabel: 'Overview' },
      'part-1': { label: 'Part I · Execution Models', shortLabel: 'I · Execution' },
      'part-2': { label: 'Part II · Memory & Roofline', shortLabel: 'II · Memory' },
      'part-3': { label: 'Part III · Numerics & SciComp', shortLabel: 'III · Numerics' },
      'part-4': { label: 'Part IV · Scaling & Compilers', shortLabel: 'IV · Scaling' },
      synthesis: { label: 'Synthesis & Playbook', shortLabel: 'Synthesis' }
    },

    slides: [
      // ======================================================================
      // Overview (intro): 4 slides
      // ======================================================================

      // 01. Hero
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-systolic-warp',
        title: 'TPU & GPU Computing',
        plainTitle: 'TPU & GPU Computing',
        subtitle: 'Visual guide to warps, systolic arrays, rooflines, precision, and scaling.',
        overviewHint: 'Title & Live Stage',
        symbols: []
      },

      // 02. Silicon die allocation
      {
        id: 'die-budget',
        partId: 'intro',
        layout: 'split',
        labId: 'die-budget-lab',
        title: 'Silicon die allocation',
        plainTitle: 'Silicon die allocation',
        lead: 'CPUs spend area on control; accelerators spend area on math.',
        overviewHint: 'CPU vs. GPU vs. TPU Area',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>CPUs:</strong> large caches and control logic optimize single-thread latency.</li>
            <li><strong>GPUs &amp; TPUs:</strong> dense ALU arrays maximize parallel matrix throughput.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{SM}$`, short: 'Streaming Multiprocessor', desc: R`Core GPU compute block executing 32-thread SIMT warps and Tensor Core MMA instructions.` },
          { sym: R`$\text{MXU}$`, short: 'Matrix Multiply Unit', desc: R`TPU 2D systolic array ($128\times 128$ or $256\times 256$) executing dense matrix products.` }
        ]
      },

      // 03. The compute-memory gap
      {
        id: 'compute-vs-bw',
        partId: 'intro',
        layout: 'split',
        labId: 'hw-peak-bw-lab',
        title: 'The compute–memory gap',
        plainTitle: 'The compute–memory gap',
        lead: 'Matrix FLOP/s scales much faster than HBM bandwidth.',
        overviewHint: 'Compute vs. HBM Growth',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Machine Balance</div>
            <div>$$I^* = \frac{P_{\text{peak}}}{B_{\text{HBM}}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Rising ridge:</strong> modern chips require hundreds of FLOPs per loaded byte.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P_{\text{peak}}$`, short: 'Peak compute', desc: R`Maximum hardware arithmetic rate (TFLOP/s) for a given numeric format.` },
          { sym: R`$B_{\text{HBM}}$`, short: 'HBM bandwidth', desc: R`Sustained off-chip memory bandwidth (TB/s) feeding compute units.` },
          { sym: R`$I^*$`, short: 'Ridge point', desc: R`Hardware balance ratio $P_{\text{peak}}/B_{\text{HBM}}$ in FLOP/byte.` }
        ]
      },

      // 04. Five parts
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Five parts',
        plainTitle: 'Five parts',
        lead: 'Click any part to jump straight into its interactive labs.',
        overviewHint: '5-Part Deck Map',
        outlineItems: [
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Execution Models',
            summary: 'SIMT warps, occupancy limits, and TPU systolic arrays.',
            targetId: 'simt-divergence'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Memory & Roofline',
            summary: 'Coalescing, SRAM banks, rooflines, tiling, and FlashAttention.',
            targetId: 'mem-ladder'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Numerics & SciComp',
            summary: 'FP64 to FP8 formats, SpMV ceilings, mixed precision.',
            targetId: 'fp-bits'
          },
          {
            partId: 'part-4',
            partTag: 'Part IV',
            title: 'Scaling & Compilers',
            summary: 'Interconnects, collectives, 3D parallelism, Triton, and XLA fusion.',
            targetId: 'fabric-gpu-tpu'
          },
          {
            partId: 'synthesis',
            partTag: 'Synthesis',
            title: 'Playbook & References',
            summary: 'Six-step optimization ladder, hardware advisor, and references.',
            targetId: 'playbook-steps'
          }
        ],
        symbols: []
      },

      // ======================================================================
      // Part I · Execution Models (part-1): 8 slides
      // ======================================================================

      // 05. SIMT warps & divergence
      {
        id: 'simt-divergence',
        partId: 'part-1',
        layout: 'split',
        labId: 'simt-divergence-lab',
        title: 'SIMT warps & divergence',
        plainTitle: 'SIMT warps & divergence',
        lead: 'Thirty-two threads share one instruction; branches serialize masked paths.',
        overviewHint: '32-Thread Warp Divergence',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Warp Efficiency</div>
            <div>$$\eta_{\text{warp}} = \frac{1}{N_p}\sum_{p=1}^{N_p} \frac{|M_p|}{32}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Branch cost:</strong> divergent lanes sit idle while paths execute sequentially.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\eta_{\text{warp}}$`, short: 'Warp efficiency', desc: R`Average fraction of 32 warp lanes active across divergent control paths.` },
          { sym: R`$M_p$`, short: 'Active lane mask', desc: R`Subset of 32 threads enabled during serialized branch path $p$.` },
          { sym: R`$N_p$`, short: 'Divergent paths', desc: R`Count of distinct control-flow paths serialized within one warp.` }
        ]
      },

      // 06. Latency hiding via warps
      {
        id: 'warp-hiding',
        partId: 'part-1',
        layout: 'split',
        labId: 'warp-scheduler-lab',
        title: 'Latency hiding via warps',
        plainTitle: 'Latency hiding via warps',
        lead: 'Zero-overhead warp switching hides hundreds of memory-stall cycles.',
        overviewHint: 'Warp Switching & Latency',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Little's Law</div>
            <div>$$W_{\text{req}} = L_{\text{mem}} \cdot R_{\text{issue}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Stall masking:</strong> schedulers swap ready warps whenever one stalls on HBM.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$W_{\text{req}}$`, short: 'Required warps', desc: R`Active warps per SM needed to keep issue pipelines busy during stalls.` },
          { sym: R`$L_{\text{mem}}$`, short: 'Memory latency', desc: R`Round-trip stall cycles for off-chip HBM loads.` },
          { sym: R`$R_{\text{issue}}$`, short: 'Issue rate', desc: R`Warp instructions issued per cycle on each SM scheduler.` }
        ]
      },

      // 07. SM resource ceilings
      {
        id: 'occupancy-limits',
        partId: 'part-1',
        layout: 'split',
        labId: 'occupancy-ceilings-lab',
        title: 'SM resource ceilings',
        plainTitle: 'SM resource ceilings',
        lead: 'Registers, shared memory, and thread caps limit active blocks.',
        overviewHint: 'Register & SRAM Caps',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Active Blocks</div>
            <div>$$B_{\text{SM}} = \min\!\left(B_{\max},\, \left\lfloor\frac{R}{r T_b}\right\rfloor,\, \left\lfloor\frac{S}{s_b}\right\rfloor,\, \left\lfloor\frac{T_{\max}}{T_b}\right\rfloor\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Tightest cap:</strong> exceeding one SM budget drops an entire thread block.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$B_{\text{SM}}, B_{\max}$`, short: 'Active & max blocks', desc: R`Resident blocks per SM ($B_{\text{SM}}$) bounded by hardware slot limit $B_{\max}$.` },
          { sym: R`$R, r$`, short: 'Register limits', desc: R`Total 32-bit registers per SM ($R$) and registers per thread ($r$).` },
          { sym: R`$S, s_b$`, short: 'SRAM limits', desc: R`On-chip shared memory per SM ($S$) and bytes allocated per block ($s_b$).` }
        ]
      },

      // 08. Packing 64 SM warp slots
      {
        id: 'occupancy-slots',
        partId: 'part-1',
        layout: 'split',
        labId: 'occupancy-grid-lab',
        title: 'Packing 64 SM warp slots',
        plainTitle: 'Packing 64 SM warp slots',
        lead: 'Balanced blocks fill warp slots without spilling registers.',
        overviewHint: '64-Slot SM Warp Packing',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">SM Occupancy</div>
            <div>$$\text{Occ} = \frac{B_{\text{SM}} \lceil T_b / 32 \rceil}{W_{\max}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Sweet spot:</strong> moderate occupancy with strong register reuse often beats 100%.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{Occ}$`, short: 'Occupancy', desc: R`Ratio of active resident warps to hardware warp capacity $W_{\max}$ per SM.` },
          { sym: R`$T_b$`, short: 'Block size', desc: R`Number of threads launched per thread block.` },
          { sym: R`$W_{\max}$`, short: 'Max warps per SM', desc: R`Hardware warp capacity per SM ($64$ on A100/H100).` }
        ]
      },

      // 09. TPU systolic wavefront
      {
        id: 'systolic-wave',
        partId: 'part-1',
        layout: 'split',
        labId: 'systolic-wave-lab',
        title: 'TPU systolic wavefront',
        plainTitle: 'TPU systolic wavefront',
        lead: 'Weights stay fixed while inputs stream east and sums flow south.',
        overviewHint: 'Weight-Stationary MXU Wave',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Matrix Product</div>
            <div>$$C_{ij} = \sum_{k=1}^{K} A_{ik} B_{kj}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Local wiring:</strong> PEs pass values to neighbors without register-file reads.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{MXU}$`, short: 'Matrix Multiply Unit', desc: R`Weight-stationary 2D grid of multiply-accumulate processing elements.` },
          { sym: R`$A, B, C$`, short: 'GEMM operands', desc: R`Streaming activations $A$, stationary weights $B$, and flowing sums $C$.` }
        ]
      },

      // 10. Systolic reuse & fill cost
      {
        id: 'systolic-reuse',
        partId: 'part-1',
        layout: 'split',
        labId: 'systolic-reuse-lab',
        title: 'Systolic reuse & fill cost',
        plainTitle: 'Systolic reuse & fill cost',
        lead: 'Large arrays scale reuse as N/b; pipelines fill in 2N cycles.',
        overviewHint: 'MXU Reuse & Pipeline Cycles',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Reuse &amp; Latency</div>
            <div>$$I_{\text{MXU}} = \frac{N}{b}, \qquad T = 2N + M - 1$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Batch amortization:</strong> large $M \gg N$ hides systolic fill and drain cycles.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$I_{\text{MXU}}$`, short: 'Systolic reuse', desc: R`Arithmetic intensity $N/b$ across an $N\times N$ MXU at $b$ bytes per operand.` },
          { sym: R`$N, b$`, short: 'Array width & bytes', desc: R`MXU edge size ($128$ or $256$) and element storage width $b$.` },
          { sym: R`$T$`, short: 'Wavefront cycles', desc: R`Total fill, steady compute, and drain cycles $2N + M - 1$.` }
        ]
      },

      // 11. Tensor Cores vs. TPU MXU
      {
        id: 'tc-vs-mxu-tiles',
        partId: 'part-1',
        layout: 'compare',
        labId: 'tile-padding-lab',
        title: 'Tensor Cores vs. TPU MXU',
        plainTitle: 'Tensor Cores vs. TPU MXU',
        lead: 'Fine GPU tiles waste less padding than large 128×128 MXUs.',
        overviewHint: 'Tile Granularity & Padding',
        contentHtml: R`
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">GPU Tensor Core</div>
              <h3>16×8 MMA Tiles</h3>
              <p>Small tiles fit irregular matrix shapes with minimal padding waste.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">TPU MXU</div>
              <h3>128×128 Systolic Array</h3>
              <p>Large tiles maximize dense efficiency when shapes align to 128.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\text{MMA}$`, short: 'Warp MMA tile', desc: R`GPU Tensor Core instruction executing compact matrix tiles (e.g., $16\times 8\times 16$).` },
          { sym: R`$N$`, short: 'MXU tile size', desc: R`Systolic array alignment dimension ($128$ on v4/v5p; $256$ on Trillium).` }
        ]
      },

      // 12. Dense vs. irregular workloads
      {
        id: 'irregularity-perf',
        partId: 'part-1',
        layout: 'split',
        labId: 'irregularity-lab',
        title: 'Dense vs. irregular workloads',
        plainTitle: 'Dense vs. irregular workloads',
        lead: 'Hardware warp schedulers handle dynamic sparsity better than static VLIW.',
        overviewHint: 'Dynamic SIMT vs. Static VLIW',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>Dynamic SIMT:</strong> GPUs handle runtime branches and unstructured sparsity cleanly.</li>
            <li><strong>Static VLIW:</strong> XLA schedules TPU pipelines statically for dense graphs.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{VPU}$`, short: 'Vector Processing Unit', desc: R`TPU SIMD vector engine handling activations, reductions, and elementwise math.` },
          { sym: R`$\text{VLIW}$`, short: 'Static VLIW bundle', desc: R`Compiler-scheduled instruction bundle coordinating TPU MXU, VPU, and DMA.` }
        ]
      },

      // ======================================================================
      // Part II · Memory & Roofline (part-2): 7 slides
      // ======================================================================

      // 13. Memory bandwidth ladder
      {
        id: 'mem-ladder',
        partId: 'part-2',
        layout: 'split',
        labId: 'mem-ladder-lab',
        title: 'Memory bandwidth ladder',
        plainTitle: 'Memory bandwidth ladder',
        lead: 'Bandwidth drops 100× from registers to HBM while capacity grows.',
        overviewHint: 'Registers to HBM Hierarchy',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>On-chip SRAM:</strong> registers and SMEM/VMEM deliver tens of TB/s.</li>
            <li><strong>Off-chip HBM:</strong> holds tens of GBs at 10× lower bandwidth.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{SMEM / VMEM}$`, short: 'On-chip scratchpad', desc: R`Fast software-managed SRAM on GPUs (SMEM) and TPUs (VMEM).` },
          { sym: R`$\text{HBM}$`, short: 'High-Bandwidth Memory', desc: R`3D-stacked off-chip DRAM supplying multi-TB/s package bandwidth.` }
        ]
      },

      // 14. Global HBM coalescing
      {
        id: 'hbm-coalescing',
        partId: 'part-2',
        layout: 'split',
        labId: 'hbm-coalesce-lab',
        title: 'Global HBM coalescing',
        plainTitle: 'Global HBM coalescing',
        lead: 'Contiguous warp reads merge into a single 128 B transaction.',
        overviewHint: '128 B Warp Coalescing',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Coalescing Efficiency</div>
            <div>$$\eta_{\text{coal}} = \frac{128\,\text{B}}{N_{\text{trans}} \cdot 128\,\text{B}} = \frac{1}{N_{\text{trans}}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Unit stride:</strong> adjacent lanes share one line; strides multiply transactions.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\eta_{\text{coal}}$`, short: 'Coalescing ratio', desc: R`Fraction of fetched 128 B cache-line bytes actually used by the warp.` },
          { sym: R`$N_{\text{trans}}$`, short: 'Transactions', desc: R`Number of 128 B HBM lines issued for one 32-thread warp load.` }
        ]
      },

      // 15. Shared-memory bank conflicts
      {
        id: 'smem-banks',
        partId: 'part-2',
        layout: 'split',
        labId: 'smem-banks-lab',
        title: 'Shared-memory bank conflicts',
        plainTitle: 'Shared-memory bank conflicts',
        lead: 'Power-of-two strides collide on the same 32-bank SRAM lane.',
        overviewHint: '32-Way SRAM Bank Conflicts',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Bank Mapping</div>
            <div>$$b_t = (\text{offset} + t \cdot s) \bmod 32$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Padding fix:</strong> adding $+1$ column breaks 32-way bank serialization.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$b_t$`, short: 'SRAM bank index', desc: R`Bank lane ($\bmod 32$) accessed by thread $t$ in GPU shared memory.` },
          { sym: R`$s$`, short: 'Access stride', desc: R`Word stride between adjacent threads; even strides cause bank collisions.` }
        ]
      },

      // 16. The roofline ceiling
      {
        id: 'roofline-basics',
        partId: 'part-2',
        layout: 'split',
        labId: 'roofline-hw-lab',
        title: 'The roofline ceiling',
        plainTitle: 'The roofline ceiling',
        lead: R`Ridge point $I^*$ separates bandwidth-limited from compute-limited regimes.`,
        overviewHint: 'Williams Roofline Bound',
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Roofline Bound</div>
            <div>$$P(I) = \min\!\left(P_{\text{peak}},\, I \cdot B_{\text{HBM}}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Regimes:</strong> $I \lt I^*$ is memory-bound; $I \ge I^*$ is compute-bound.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P(I)$`, short: 'Attainable FLOP/s', desc: R`Williams roofline performance ceiling at operational intensity $I$.` },
          { sym: R`$I$`, short: 'Arithmetic intensity', desc: R`Floating-point operations performed per byte moved from HBM.` },
          { sym: R`$I^*$`, short: 'Ridge point', desc: R`Intensity threshold $P_{\text{peak}}/B_{\text{HBM}}$ where memory and compute roofs meet.` }
        ]
      },

      // 17. Where kernels land
      {
        id: 'roofline-kernels',
        partId: 'part-2',
        layout: 'split',
        labId: 'roofline-kernels-lab',
        title: 'Where kernels land',
        plainTitle: 'Where kernels land',
        lead: R`Raising batch size slides GEMM and attention past ridge point $I^*$.`,
        overviewHint: 'Kernel Arithmetic Intensity',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">GEMM Intensity</div>
            <div>$$I_{\text{GEMM}} = \frac{2MNK}{b(MK + KN + MN)}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Weight reuse:</strong> larger batch $M$ amortizes each loaded weight.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$I_{\text{GEMM}}$`, short: 'GEMM intensity', desc: R`Operational intensity of $M\times K$ by $K\times N$ dense matrix multiplication.` },
          { sym: R`$M, N, K$`, short: 'GEMM dimensions', desc: R`Batch rows $M$, output columns $N$, and inner reduction length $K$.` }
        ]
      },

      // 18. SRAM tiling & reuse
      {
        id: 'sram-tiling',
        partId: 'part-2',
        layout: 'split',
        labId: 'sram-tiling-lab',
        title: 'SRAM tiling & reuse',
        plainTitle: 'SRAM tiling & reuse',
        lead: R`Blocking tiles in on-chip SRAM turns $\mathcal{O}(1)$ reads into $\mathcal{O}(T)$ reuse.`,
        overviewHint: 'Tiled GEMM Reuse',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Tiled Intensity</div>
            <div>$$I_{\text{tile}} \approx \frac{T}{b}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Block reuse:</strong> caching $T \times T$ SRAM tiles cuts HBM traffic $T\times$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$I_{\text{tile}}$`, short: 'Tiled intensity', desc: R`Effective intensity $T/b$ achieved by blocking $T\times T$ sub-matrices in SRAM.` },
          { sym: R`$T$`, short: 'Tile width', desc: R`Square SRAM block dimension trading on-chip capacity for HBM reuse.` },
          { sym: R`$M_{\text{SRAM}}$`, short: 'SRAM capacity', desc: R`Available per-SM or per-core fast scratchpad budget.` }
        ]
      },

      // 19. FlashAttention HBM savings
      {
        id: 'flash-attention',
        partId: 'part-2',
        layout: 'split',
        labId: 'flash-hbm-lab',
        title: 'FlashAttention HBM savings',
        plainTitle: 'FlashAttention HBM savings',
        lead: R`Online softmax keeps $N \times N$ scores inside SRAM, cutting quadratic traffic.`,
        overviewHint: 'IO-Aware Online Softmax',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">FlashAttention IO</div>
            <div>$$\text{HBM}_{\text{flash}} = \Theta\!\left(\frac{N^2 d^2}{M_{\text{SRAM}}}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Exact streaming:</strong> running max $m$ and sum $\ell$ keep scores on chip.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{HBM}_{\text{flash}}$`, short: 'FlashAttention IO', desc: R`Off-chip memory traffic $\Theta(N^2 d^2 / M_{\text{SRAM}})$ for sequence length $N$ and head size $d$.` },
          { sym: R`$m, \ell$`, short: 'Softmax statistics', desc: R`Running row-wise maximum $m$ and exponential sum $\ell$ for exact tiled rescaling.` }
        ]
      },

      // ======================================================================
      // Part III · Numerics & SciComp (part-3): 5 slides
      // ======================================================================

      // 20. Floating-point bit fields
      {
        id: 'fp-bits',
        partId: 'part-3',
        layout: 'split',
        labId: 'fp-bits-lab',
        title: 'Floating-point bit fields',
        plainTitle: 'Floating-point bit fields',
        lead: 'Exponent bits set range; mantissa bits set machine precision.',
        overviewHint: 'Sign, Exponent & Mantissa',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">IEEE-754 Value</div>
            <div>$$x = (-1)^s \cdot 2^{e - \text{bias}} \cdot \left(1 + m \cdot 2^{-M}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Bit budget:</strong> narrower formats trim mantissa bits for higher throughput.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$s, e, m$`, short: 'Bit fields', desc: R`Sign bit $s$, biased exponent $e$, and fractional mantissa $m$.` },
          { sym: R`$M$`, short: 'Mantissa width', desc: R`Explicit significand bits ($52$ FP64, $23$ FP32, $10$ FP16/TF32, $7$ BF16, $3$ E4M3).` }
        ]
      },

      // 21. Dynamic range & underflow
      {
        id: 'fp-range-error',
        partId: 'part-3',
        layout: 'split',
        labId: 'fp-range-lab',
        title: 'Dynamic range & underflow',
        plainTitle: 'Dynamic range & underflow',
        lead: 'BF16 keeps FP32 exponent width so small gradients stay nonzero.',
        overviewHint: 'BF16 vs. FP16 vs. FP8 Range',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Machine Epsilon</div>
            <div>$$\epsilon_{\text{mach}} = 2^{-M}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Exponent priority:</strong> BF16 avoids FP16 loss scaling; FP8 splits E4M3/E5M2 roles.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\epsilon_{\text{mach}}$`, short: 'Machine epsilon', desc: R`Relative spacing $2^{-M}$ between $1.0$ and the next representable float.` },
          { sym: R`$\text{BF16}$`, short: 'Brain Float 16', desc: R`16-bit format (1·8·7) preserving FP32 dynamic range during training.` },
          { sym: R`$\text{FP8}$`, short: '8-bit float', desc: R`E4M3 (higher precision for activations) and E5M2 (wider range for gradients).` }
        ]
      },

      // 22. Why PDEs hit the HBM wall
      {
        id: 'scicomp-intensity',
        partId: 'part-3',
        layout: 'split',
        labId: 'scicomp-intensity-lab',
        title: 'Why PDEs hit the HBM wall',
        plainTitle: 'Why PDEs hit the HBM wall',
        lead: 'Sparse stencils and CSR SpMV carry sub-unit arithmetic intensity.',
        overviewHint: 'SpMV & Stencil Intensity',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">FP64 CSR SpMV</div>
            <div>$$I_{\text{SpMV}} \approx \frac{2\,\text{FLOPs}}{12\,\text{B}} \approx 0.17\,\text{FLOP/B}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>HBM ceiling:</strong> sparse indices and 3D stencils stall far below peak FLOP/s.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$I_{\text{SpMV}}$`, short: 'SpMV intensity', desc: R`Low arithmetic intensity ($\approx 0.17\,\text{FLOP/B}$ in FP64) of sparse matrix-vector products.` },
          { sym: R`$\text{CSR}$`, short: 'Compressed Sparse Row', desc: R`Index-value storage format for irregular PDE stiffness matrices.` },
          { sym: R`$I_{\text{stencil}}$`, short: '3D stencil intensity', desc: R`Memory-bound 7-point PDE sweep intensity ($\approx 0.25\text{--}0.8\,\text{FLOP/B}$).` }
        ]
      },

      // 23. FP64 PDEs vs. BF16 surrogates
      {
        id: 'scicomp-fp64',
        partId: 'part-3',
        layout: 'split',
        labId: 'scicomp-fp64-lab',
        title: 'FP64 PDEs vs. BF16 surrogates',
        plainTitle: 'FP64 PDEs vs. BF16 surrogates',
        lead: 'GPUs offer native FP64; TPUs match or lead on BF16 surrogates.',
        overviewHint: 'Native FP64 vs. ML Surrogates',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>Stiff PDEs:</strong> GPUs provide native FP64 for Krylov and FEM.</li>
            <li><strong>Surrogates:</strong> TPUs accelerate batched FFTs and neural PDE operators.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{FP64}$`, short: 'Double precision', desc: R`64-bit IEEE arithmetic required by stiff scientific linear solvers.` },
          { sym: R`$\text{FFT}$`, short: 'Fast Fourier Transform', desc: R`Spectral transform powering periodic PDEs and neural operator layers.` }
        ]
      },

      // 24. Mixed-precision accumulation
      {
        id: 'mixed-precision',
        partId: 'part-3',
        layout: 'split',
        labId: 'mixed-prec-lab',
        title: 'Mixed-precision accumulation',
        plainTitle: 'Mixed-precision accumulation',
        lead: 'Multiply in BF16 or FP8, accumulate sums in FP32.',
        overviewHint: 'Low-Bit Multiply, FP32 Sum',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Fused Accumulate</div>
            <div>$$c_{\text{FP32}} \leftarrow c_{\text{FP32}} + a_{\text{BF16}} b_{\text{BF16}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Drift guard:</strong> FP32 accumulators preserve small updates over long sums.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$c_{\text{FP32}}$`, short: 'FP32 accumulator', desc: R`32-bit running sum preventing catastrophic cancellation inside Tensor Cores and MXUs.` },
          { sym: R`$\text{TF32}$`, short: 'TensorFloat-32', desc: R`19-bit Tensor Core format (1·8·10) accelerating FP32 GEMMs with FP32 accumulation.` }
        ]
      },

      // ======================================================================
      // Part IV · Scaling & Compilers (part-4): 9 slides
      // ======================================================================

      // 25. NVSwitch vs. TPU 3D torus
      {
        id: 'fabric-gpu-tpu',
        partId: 'part-4',
        layout: 'compare',
        labId: 'topology-graph-lab',
        title: 'NVSwitch vs. TPU 3D torus',
        plainTitle: 'NVSwitch vs. TPU 3D torus',
        lead: 'Click any chip to trace shortest paths across each interconnect.',
        overviewHint: 'NVSwitch vs. 3D Torus Graph',
        contentHtml: R`
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">NVIDIA NVSwitch</div>
              <h3>Flat All-to-All Switch</h3>
              <p>Uniform single-hop NVLink bandwidth across every GPU inside a domain.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">Google TPU ICI + OCS</div>
              <h3>Direct 3D Torus</h3>
              <p>Direct ICI links and optical switches scale pods cheaply.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\text{NVLink / ICI}$`, short: 'Chip interconnects', desc: R`High-bandwidth scale-up links on NVIDIA GPUs (NVLink) and Google TPUs (ICI).` },
          { sym: R`$\text{OCS}$`, short: 'Optical switches', desc: R`Optical Circuit Switches dynamically reconfiguring TPU 3D torus slices.` }
        ]
      },

      // 26. Diameter & bisection scaling
      {
        id: 'fabric-scaling',
        partId: 'part-4',
        layout: 'split',
        labId: 'topology-scale-lab',
        title: 'Diameter & bisection scaling',
        plainTitle: 'Diameter & bisection scaling',
        lead: R`Direct tori scale cheaply as $P^{2/3}$ while fat-trees hold constant hops.`,
        overviewHint: 'Torus vs. Fat-Tree Scaling',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">3D Torus Scaling</div>
            <div>$$D_{3\text{D}} = \frac{3}{2}P^{1/3}, \qquad B_{\text{bis}} \propto P^{2/3}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Cost tradeoff:</strong> tori skip switch fabrics while fat-trees keep $\mathcal{O}(1)$ hops.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P$`, short: 'Chip count', desc: R`Total accelerators connected in a collective fabric or pod.` },
          { sym: R`$D_{3\text{D}}$`, short: 'Torus diameter', desc: R`Worst-case shortest hop count $\frac{3}{2}P^{1/3}$ on a cubic 3D torus.` },
          { sym: R`$B_{\text{bis}}$`, short: 'Bisection bandwidth', desc: R`Aggregate link bandwidth crossing any equal partition of the network.` }
        ]
      },

      // 27. Collective communication patterns
      {
        id: 'collective-ops',
        partId: 'part-4',
        layout: 'split',
        labId: 'collective-flow-lab',
        title: 'Collective communication patterns',
        plainTitle: 'Collective communication patterns',
        lead: 'Four primitives move gradients, shards, and tokens across pods.',
        overviewHint: 'AllReduce, Gather & AllToAll',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>AllReduce:</strong> combines ReduceScatter and AllGather to sync gradients.</li>
            <li><strong>AllToAll:</strong> routes tokens across experts in Mixture-of-Experts layers.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{AllReduce}$`, short: 'Reduce + broadcast', desc: R`Sums tensors across all $P$ chips and returns identical results everywhere.` },
          { sym: R`$\text{AllToAll}$`, short: 'Personalized transpose', desc: R`Exchanges distinct token or shard slices between every pair of chips.` }
        ]
      },

      // 28. Alpha-beta collective latency
      {
        id: 'collective-cost',
        partId: 'part-4',
        layout: 'split',
        labId: 'collective-alpha-beta-lab',
        title: 'Alpha–beta collective latency',
        plainTitle: 'Alpha–beta collective latency',
        lead: 'Trees win small messages; rings and tori saturate large bandwidth.',
        overviewHint: 'Ring vs. Tree Cost Curves',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Ring AllReduce</div>
            <div>$$T_{\text{ring}} = 2(P - 1)\alpha + 2\frac{P - 1}{P}\frac{M}{B}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Crossover:</strong> trees cut latency to $2\alpha\log_2 P$ on small tensors.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\alpha$`, short: 'Startup latency', desc: R`Fixed per-hop launch overhead ($\mu\text{s}$) in the Hockney alpha-beta model.` },
          { sym: R`$B$`, short: 'Link bandwidth', desc: R`Bidirectional transfer rate per chip (GB/s) setting $\beta = 1/B$.` },
          { sym: R`$M$`, short: 'Message size', desc: R`Payload size in bytes communicated across $P$ chips.` }
        ]
      },

      // 29. Sharding memory with ZeRO
      {
        id: 'zero-memory',
        partId: 'part-4',
        layout: 'split',
        labId: 'zero-mem-lab',
        title: 'Sharding memory with ZeRO',
        plainTitle: 'Sharding memory with ZeRO',
        lead: 'Splitting weights, gradients, and Adam states removes single-chip OOM.',
        overviewHint: 'ZeRO / FSDP Memory Sharding',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Sharded Adam State</div>
            <div>$$M_{\text{chip}} \approx \frac{16\Psi}{N_d}\,\text{bytes}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Three stages:</strong> shard optimizer states, gradients, and weights across $N_d$ replicas.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\Psi$`, short: 'Parameter count', desc: R`Trainable model parameters requiring $\approx 16\Psi$ bytes in mixed-precision Adam.` },
          { sym: R`$N_d$`, short: 'Data replicas', desc: R`Data-parallel sharding factor dividing memory state under ZeRO/FSDP.` },
          { sym: R`$M_{\text{chip}}$`, short: 'Memory per chip', desc: R`Per-accelerator HBM footprint after ZeRO-3 / FSDP sharding.` }
        ]
      },

      // 30. 1F1B pipeline bubbles
      {
        id: 'pipeline-1f1b',
        partId: 'part-4',
        layout: 'split',
        labId: 'pipeline-gantt-lab',
        title: '1F1B pipeline bubbles',
        plainTitle: '1F1B pipeline bubbles',
        lead: 'More microbatches shrink startup and drain idle bubbles.',
        overviewHint: '1F1B Pipeline Schedule',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Bubble Fraction</div>
            <div>$$f_{\text{bubble}} = \frac{p - 1}{m + p - 1}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>1F1B schedule:</strong> interleaves forward and backward passes to cap activation memory.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$f_{\text{bubble}}$`, short: 'Pipeline bubble', desc: R`Fraction of idle pipeline stage time during fill and drain phases.` },
          { sym: R`$p$`, short: 'Pipeline stages', desc: R`Number of sequential layer partitions placed across devices.` },
          { sym: R`$m$`, short: 'Microbatches', desc: R`Sub-batches streamed per optimizer step to amortize fill/drain stalls.` }
        ]
      },

      // 31. Tensor parallelism inside nodes
      {
        id: 'tensor-parallel',
        partId: 'part-4',
        layout: 'split',
        labId: 'tp-comm-lab',
        title: 'Tensor parallelism inside nodes',
        plainTitle: 'Tensor parallelism inside nodes',
        lead: 'Split GEMMs stay efficient only over fast NVLink or ICI links.',
        overviewHint: 'Intra-Node TP Communication',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Comm-to-Compute</div>
            <div>$$\frac{T_{\text{comm}}}{T_{\text{comp}}} \propto \frac{d_{\text{tp}}}{B_{\text{link}}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Locality rule:</strong> keep TP within high-bandwidth NVLink or ICI domains.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$d_{\text{tp}}$`, short: 'TP degree', desc: R`Number of chips splitting each layer GEMM width via AllReduce.` },
          { sym: R`$B_{\text{link}}$`, short: 'Fabric bandwidth', desc: R`Per-chip interconnect bandwidth governing per-layer TP sync overhead.` }
        ]
      },

      // 32. CUDA, Triton & XLA stack
      {
        id: 'compiler-pipeline',
        partId: 'part-4',
        layout: 'flow',
        labId: 'compiler-layers-lab',
        title: 'CUDA, Triton & XLA stack',
        plainTitle: 'CUDA, Triton & XLA stack',
        lead: 'Compilers lower Python graphs into tiled hardware instructions.',
        overviewHint: 'Lowering from Python to ISA',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Lowering</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">PyTorch / JAX $\to$ Triton / HLO $\to$ PTX / VLIW</span>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$\text{HLO}$`, short: 'XLA graph IR', desc: R`High-Level Optimizer IR driving whole-graph fusion and static buffer layout.` },
          { sym: R`$\text{PTX / SASS}$`, short: 'GPU ISAs', desc: R`NVIDIA virtual PTX lowered to architecture-specific SASS machine instructions.` },
          { sym: R`$\text{SPMD}$`, short: 'Mesh sharding', desc: R`Single-Program Multiple-Data compiler partitioning across accelerator pods.` }
        ]
      },

      // 33. Why operator fusion wins
      {
        id: 'kernel-fusion',
        partId: 'part-4',
        layout: 'split',
        labId: 'kernel-fusion-lab',
        title: 'Why operator fusion wins',
        plainTitle: 'Why operator fusion wins',
        lead: 'Fusing chained ops eliminates launch gaps and extra HBM round-trips.',
        overviewHint: 'Eager vs. Fused HBM Traffic',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Fused HBM Traffic</div>
            <div>$$\text{HBM}_{\text{fused}} = \frac{1}{L}\,\text{HBM}_{\text{eager}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Single pass:</strong> $L$ fused ops read and write HBM once.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$L$`, short: 'Fused chain length', desc: R`Number of consecutive memory-bound elementwise ops merged into one kernel.` },
          { sym: R`$\text{HBM}_{\text{fused}}$`, short: 'Fused traffic', desc: R`Off-chip memory volume reduced by keeping intermediate values in registers.` }
        ]
      },

      // ======================================================================
      // Synthesis & References (synthesis): 4 slides
      // ======================================================================

      // 34. Six-step optimization ladder
      {
        id: 'playbook-steps',
        partId: 'synthesis',
        layout: 'split',
        labId: 'playbook-ladder-lab',
        title: 'Six-step optimization ladder',
        plainTitle: 'Six-step optimization ladder',
        lead: 'Click any step to see the target metric and concrete fix.',
        overviewHint: 'Interactive 6-Step Playbook',
        contentHtml: R`
          <ol class="workflow-list">
            <li class="is-step-active" data-workflow-step="0" tabindex="0"><strong>Measure roofline</strong> ($I$ vs. $I^*$)</li>
            <li data-workflow-step="1" tabindex="0"><strong>Select numeric precision</strong></li>
            <li data-workflow-step="2" tabindex="0"><strong>Coalesce HBM &amp; SRAM banks</strong></li>
            <li data-workflow-step="3" tabindex="0"><strong>Tile &amp; fuse kernels</strong></li>
            <li data-workflow-step="4" tabindex="0"><strong>Overlap collectives with compute</strong></li>
            <li data-workflow-step="5" tabindex="0"><strong>Match fabric &amp; hardware</strong></li>
          </ol>
        `,
        symbols: [
          { sym: R`$I / I^*$`, short: 'Roofline ratio', desc: R`Diagnostic ratio comparing kernel arithmetic intensity against hardware balance $I^*$.` },
          { sym: R`$\text{MFU}$`, short: 'Model FLOPs Utilization', desc: R`Achieved useful model FLOP/s divided by peak hardware throughput.` }
        ]
      },

      // 35. Matching workloads to silicon
      {
        id: 'workload-advisor',
        partId: 'synthesis',
        layout: 'split',
        labId: 'workload-advisor-lab',
        title: 'Matching workloads to silicon',
        plainTitle: 'Matching workloads to silicon',
        lead: 'Compare bottleneck profiles across scientific PDEs and ML workloads.',
        overviewHint: 'GPU vs. TPU Workload Fit',
        contentHtml: R`
          <ul class="point-list">
            <li><strong>Choose GPUs:</strong> irregular sparsity, custom CUDA kernels, or native FP64 PDEs.</li>
            <li><strong>Choose TPUs:</strong> large static dense models and pod-scale training.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{MFU}$`, short: 'Model FLOPs Utilization', desc: R`End-to-end cluster compute efficiency relative to hardware peak.` },
          { sym: R`$\text{SM}$`, short: 'GPU compute core', desc: R`Flexible SIMT multiprocessor excelling on irregular and FP64 workloads.` },
          { sym: R`$\text{MXU}$`, short: 'TPU matrix array', desc: R`High-density systolic engine excelling on large static dense GEMMs.` }
        ]
      },

      // 36. Foundational papers
      {
        id: 'references-papers',
        partId: 'synthesis',
        layout: 'refs',
        labId: null,
        title: 'Foundational papers',
        plainTitle: 'Foundational papers',
        lead: 'Core architecture, roofline, and IO-aware algorithm papers.',
        overviewHint: '4 Foundational Papers',
        references: PAPER_REFS,
        symbols: []
      },

      // 37. Books, guides & notes
      {
        id: 'references-guides',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'Books, guides & notes',
        plainTitle: 'Books, guides & notes',
        lead: 'Textbooks, open scaling guides, and course notes.',
        overviewHint: 'Guides, Notes & Signoff',
        references: GUIDE_REFS,
        symbols: []
      }
    ],

    allSymbols: [
      // Part I · Execution Models
      { sym: R`$\text{SM}$`, desc: R`Streaming Multiprocessor executing concurrent 32-thread SIMT warps and Tensor Core MMA instructions.`, part: 'Part I · Execution Models' },
      { sym: R`$\eta_{\text{warp}}, M_p$`, desc: R`Warp active efficiency averaged over $N_p$ divergent control paths with active lane masks $M_p$.`, part: 'Part I · Execution Models' },
      { sym: R`$W_{\text{req}}, L_{\text{mem}}$`, desc: R`Little's Law resident warps $W_{\text{req}} = L_{\text{mem}} \cdot R_{\text{issue}}$ required to hide off-chip memory latency.`, part: 'Part I · Execution Models' },
      { sym: R`$B_{\text{SM}}, W_{\max}$`, desc: R`Active thread blocks per SM ($B_{\text{SM}}$) and hardware warp capacity ($W_{\max} = 64$ on A100/H100).`, part: 'Part I · Execution Models' },
      { sym: R`$R, S, r, s_b$`, desc: R`Per-SM register ($R$) and SRAM ($S$) budgets divided by per-thread registers $r$ and block SRAM $s_b$.`, part: 'Part I · Execution Models' },
      { sym: R`$\text{MXU}, N$`, desc: R`TPU systolic Matrix Multiply Unit of dimension $N \times N$ ($128 \times 128$ on v4/v5p; $256 \times 256$ on Trillium).`, part: 'Part I · Execution Models' },
      { sym: R`$I_{\text{MXU}}, T$`, desc: R`Systolic reuse intensity $N/b$ and fill/compute/drain cycle count $2N + M - 1$ for batch dimension $M$.`, part: 'Part I · Execution Models' },
      { sym: R`$\text{VPU}, \text{VLIW}$`, desc: R`TPU Vector Processing Unit and statically compiler-scheduled Very Long Instruction Word execution.`, part: 'Part I · Execution Models' },

      // Part II · Memory & Roofline
      { sym: R`$\eta_{\text{coal}}, N_{\text{trans}}$`, desc: R`Warp coalescing efficiency $1/N_{\text{trans}}$ across 128 B cache-line memory transactions.`, part: 'Part II · Memory & Roofline' },
      { sym: R`$b_t, s$`, desc: R`32-way shared-memory bank index $(\text{offset} + t \cdot s) \bmod 32$ governing SRAM bank conflicts.`, part: 'Part II · Memory & Roofline' },
      { sym: R`$\text{HBM}, B_{\text{HBM}}$`, desc: R`3D-stacked High-Bandwidth Memory and sustained off-chip bandwidth (TB/s).`, part: 'Part II · Memory & Roofline' },
      { sym: R`$I, I^*$`, desc: R`Kernel arithmetic intensity (FLOP/B) and hardware ridge point $I^* = P_{\text{peak}} / B_{\text{HBM}}$.`, part: 'Part II · Memory & Roofline' },
      { sym: R`$P_{\text{peak}}, P(I)$`, desc: R`Peak hardware compute rate and Williams roofline performance bound $\min(P_{\text{peak}}, I \cdot B_{\text{HBM}})$.`, part: 'Part II · Memory & Roofline' },
      { sym: R`$M_{\text{SRAM}}, T$`, desc: R`On-chip SRAM/VMEM scratchpad size and square tile width $T$ giving reuse intensity $T/b$.`, part: 'Part II · Memory & Roofline' },
      { sym: R`$\text{HBM}_{\text{flash}}, m, \ell$`, desc: R`FlashAttention HBM IO $\Theta(N^2 d^2 / M_{\text{SRAM}})$ via running online-softmax statistics $m, \ell$.`, part: 'Part II · Memory & Roofline' },

      // Part III · Numerics & SciComp
      { sym: R`$s, e, m$`, desc: R`IEEE-754 floating-point sign bit, biased exponent field, and fractional mantissa field.`, part: 'Part III · Numerics & SciComp' },
      { sym: R`$M, \epsilon_{\text{mach}}$`, desc: R`Mantissa bit width $M$ and machine epsilon $\epsilon_{\text{mach}} = 2^{-M}$ controlling relative rounding error.`, part: 'Part III · Numerics & SciComp' },
      { sym: R`$\text{TF32}, \text{BF16}$`, desc: R`ML formats preserving FP32's 8-bit exponent with 10-bit (TF32) or 7-bit (BF16) mantissa precision.`, part: 'Part III · Numerics & SciComp' },
      { sym: R`$\text{FP8 (E4M3 / E5M2)}$`, desc: R`8-bit tensor formats pairing higher precision (E4M3) for activations with wider range (E5M2) for gradients.`, part: 'Part III · Numerics & SciComp' },
      { sym: R`$I_{\text{SpMV}}, \text{CSR}$`, desc: R`Compressed Sparse Row matrix-vector intensity ($\approx 0.17\,\text{FLOP/B}$ in FP64), strictly HBM-bound.`, part: 'Part III · Numerics & SciComp' },
      { sym: R`$I_{\text{stencil}}, c_{\text{FP32}}$`, desc: R`Structured 3D 7-point PDE stencil intensity ($\approx 0.25\text{--}0.8\,\text{FLOP/B}$) and FP32 mixed-precision accumulator.`, part: 'Part III · Numerics & SciComp' },

      // Part IV · Scaling & Compilers
      { sym: R`$P, D_{3\text{D}}, B_{\text{bis}}$`, desc: R`Chip count $P$, 3D torus hop diameter $\frac{3}{2}P^{1/3}$, and bisection bandwidth scaling $P^{2/3}$.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$\text{NVLink / ICI / OCS}$`, desc: R`High-bandwidth GPU/TPU scale-up interconnects and TPU Optical Circuit Switches.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$\alpha, B, M$`, desc: R`Per-hop startup latency $\alpha$, link bandwidth $B$, and payload bytes $M$ in alpha-beta cost models.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$T_{\text{ring}}, T_{\text{tree}}$`, desc: R`Ring ($2(P-1)\alpha$) vs. Tree ($2\alpha\log_2 P$) AllReduce times sharing bandwidth term $2\frac{P-1}{P}\frac{M}{B}$.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$f_{\text{bubble}}, p, m$`, desc: R`Pipeline bubble fraction $(p-1)/(m+p-1)$ across $p$ stages and $m$ 1F1B microbatches.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$\Psi, N_d, d_{\text{tp}}$`, desc: R`Parameter count ($\approx 16\Psi$ bytes Adam state), data-parallel sharding $N_d$, and tensor-parallel degree $d_{\text{tp}}$.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$L, \text{HBM}_{\text{fused}}$`, desc: R`Fused elementwise chain length $L$ cutting HBM round-trips by $1/L$.`, part: 'Part IV · Scaling & Compilers' },

      // Synthesis & Playbook
      { sym: R`$\text{HLO / PTX / SPMD}$`, desc: R`XLA High-Level Optimizer IR, NVIDIA PTX virtual ISA, and Single-Program Multiple-Data sharding.`, part: 'Synthesis & Playbook' },
      { sym: R`$\text{MFU}$`, desc: R`Model FLOPs Utilization: achieved useful model throughput divided by cluster peak $P_{\text{peak}}$.`, part: 'Synthesis & Playbook' }
    ],

    references: PAPER_REFS.concat(GUIDE_REFS)
  };
})();
