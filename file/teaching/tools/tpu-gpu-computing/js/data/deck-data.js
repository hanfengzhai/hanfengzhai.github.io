(function () {
  'use strict';

  const R = String.raw;
  const TPUGPU = (window.TPUGPU = window.TPUGPU || {});

  TPUGPU.DECK_DATA = {
    meta: {
      title: 'TPU & GPU Computing',
      eyebrow: 'Educational Tools · Accelerator Architecture',
      badge: '18 Slides · 16 Live Labs',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      ctaLabel: 'Start Exploring →',
      canvasHint: 'Move pointer across the stage to steer systolic wavefronts and warp execution lanes.',
      themeStorageKey: 'tpugpu_theme',
      siteHomeUrl: 'https://hanfengzhai.com/',
      notesUrl: 'https://hanfengzhai.com/note',
      closingKicker: 'Educational Tools · TPU & GPU Computing',
      closingHeading: 'Architecture meets math.',
      closingSub: 'Press S for the symbol glossary, G for the 18-slide grid, or T to switch to archival paper mode.',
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
      // 01. Hero
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-systolic-warp',
        title: 'TPU & GPU Computing',
        plainTitle: 'TPU & GPU Computing',
        subtitle: 'An interactive visual guide to SIMT warps, systolic arrays, roofline bounds, precision, and distributed scaling.',
        overviewHint: 'Title & Live Systolic-Warp Stage',
        symbols: []
      },

      // 02. Hardware at a glance
      {
        id: 'landscape',
        partId: 'intro',
        layout: 'bento',
        labId: 'accelerator-map',
        title: 'Hardware at a glance',
        plainTitle: 'Hardware at a glance',
        lead: 'CPUs optimize single-thread latency; GPUs and TPUs devote silicon to dense throughput.',
        overviewHint: 'CPU vs. GPU vs. TPU Silicon',
        contentHtml: R`
          <article class="bento-card">
            <div class="bento-card-kicker">01 · Control</div>
            <h3 class="bento-card-title">Latency CPU</h3>
            <p class="bento-card-body">Deep out-of-order cores, branch predictors, and large caches minimize single-thread latency.</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">02 · SIMT + MMA</div>
            <h3 class="bento-card-title">Throughput GPU</h3>
            <p class="bento-card-body">Streaming Multiprocessors pair warp scheduling with Tensor Cores for programmable matrix throughput.</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">03 · Systolic + XLA</div>
            <h3 class="bento-card-title">Systolic TPU</h3>
            <p class="bento-card-body">Large MXU arrays, vector VPUs, and XLA static scheduling cut control overhead.</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">04 · Bandwidth</div>
            <h3 class="bento-card-title">The Memory Wall</h3>
            <p class="bento-card-body">Peak FLOP/s outpaces HBM bandwidth growth, making on-chip data reuse decisive.</p>
          </article>
        `,
        symbols: [
          { sym: R`$\text{SM}$`, short: 'Streaming Multiprocessor', desc: R`Core GPU compute block executing 32-thread SIMT warps and Tensor Core MMA instructions.` },
          { sym: R`$\text{MXU}$`, short: 'Matrix Multiply Unit', desc: R`TPU 2D systolic array ($128\times 128$ or $256\times 256$) performing dense multiply-accumulate waves.` },
          { sym: R`$\text{HBM}$`, short: 'High-Bandwidth Memory', desc: R`3D-stacked off-chip DRAM supplying multi-TB/s bandwidth to GPU and TPU packages.` }
        ]
      },

      // 03. Deck outline
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Deck outline',
        plainTitle: 'Deck outline',
        lead: 'Eight interactive modules from single-chip execution to multi-pod scaling.',
        overviewHint: '8 Interactive Modules',
        outlineItems: [
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'GPU SIMT & Occupancy',
            summary: '32-thread warps, branch divergence, and SM register/SRAM resource caps.',
            targetId: 'gpu-simt'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'TPU Systolic MXU',
            summary: 'Weight-stationary dataflow, systolic wavefronts, and GPU vs. TPU tradeoffs.',
            targetId: 'tpu-systolic'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Memory & Coalescing',
            summary: '128 B cache-line coalescing, SRAM bank conflicts, and bandwidth hierarchy.',
            targetId: 'memory-hierarchy'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Roofline & FlashAttention',
            summary: 'Arithmetic intensity, ridge points, SRAM tiling, and online softmax.',
            targetId: 'roofline'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Low-Precision Formats',
            summary: 'IEEE FP64/FP32/FP16, TF32, BF16, FP8, and mixed-precision accumulation.',
            targetId: 'precision-formats'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Scientific Kernels',
            summary: 'Sparse CSR SpMV, 3D stencils, FFTs, and FP64 solver ceilings.',
            targetId: 'scicomp-kernels'
          },
          {
            partId: 'part-4',
            partTag: 'Part IV',
            title: 'Fabrics, Collectives & 3D Parallelism',
            summary: 'NVSwitch vs. 3D torus, alpha-beta AllReduce, 1F1B pipelines, and XLA.',
            targetId: 'interconnect-topologies'
          },
          {
            partId: 'synthesis',
            partTag: 'Synthesis',
            title: 'Optimization Playbook',
            summary: 'Six-step diagnostic workflow from roofline profiling to hardware selection.',
            targetId: 'playbook'
          }
        ],
        symbols: []
      },

      // 04. GPU SIMT & warp execution
      {
        id: 'gpu-simt',
        partId: 'part-1',
        layout: 'split',
        labId: 'simt-warp-lab',
        title: 'GPU SIMT & warp execution',
        plainTitle: 'GPU SIMT & warp execution',
        lead: 'Thirty-two threads march in lockstep across an SM; branches serialize masked paths.',
        lectureBadges: ['Part I · SIMT Execution'],
        overviewHint: '32-Thread Warps & Divergence',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Warp Active Efficiency</div>
            <div>$$\eta_{\text{warp}} = \frac{1}{N_{\text{paths}}}\sum_{p=1}^{N_{\text{paths}}} \frac{|M_p|}{32}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Little's Law (Latency Hiding)</div>
            <div>$$W_{\text{req}} = L_{\text{mem}} \cdot R_{\text{issue}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Branch divergence:</strong> split warps serialize taken and untaken paths with masked lanes.</li>
            <li><strong>Zero-cost switching:</strong> SMs swap resident warps each cycle to hide memory latency.</li>
          </ul>
          <details class="math-drawer">
            <summary>SIMT Warp Switching vs. CPU Branch Prediction</summary>
            <div class="math-drawer-body">
              <p>CPUs spend silicon on speculative branch predictors and deep caches for one thread. GPUs keep live register state for dozens of warps per SM so schedulers immediately issue ready warps while stalled warps wait on HBM (400 to 600 cycles).</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$M_p$`, short: 'Active lane mask', desc: R`Subset of the 32 warp lanes active along divergent control-flow path $p$.` },
          { sym: R`$\eta_{\text{warp}}$`, short: 'Warp efficiency', desc: R`Average fraction of 32 lanes doing useful work across $N_{\text{paths}}$ serialized branch paths.` },
          { sym: R`$W_{\text{req}}$`, short: 'Required warps', desc: R`Resident warps per SM required by Little's Law to hide memory latency $L_{\text{mem}}$ at issue rate $R_{\text{issue}}$.` },
          { sym: R`$L_{\text{mem}}$`, short: 'Memory latency', desc: R`Round-trip stall cycles for off-chip HBM loads waiting to return data to registers.` }
        ]
      },

      // 05. SM occupancy & resource limits
      {
        id: 'gpu-occupancy',
        partId: 'part-1',
        layout: 'split',
        labId: 'occupancy-lab',
        title: 'SM occupancy & resource limits',
        plainTitle: 'SM occupancy & resource limits',
        lead: 'Registers, shared memory, and block limits cap active warps per Streaming Multiprocessor.',
        lectureBadges: ['Part I · Resource Allocation'],
        overviewHint: 'SM Occupancy & Resource Cliffs',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Resident Blocks per SM</div>
            <div>$$B_{\text{SM}} = \min\!\left(B_{\max},\, \left\lfloor\frac{R_{\text{SM}}}{r \cdot T_b}\right\rfloor,\, \left\lfloor\frac{S_{\text{SM}}}{s_b}\right\rfloor,\, \left\lfloor\frac{T_{\max}}{T_b}\right\rfloor\right)$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Theoretical Occupancy</div>
            <div>$$\text{Occupancy} = \frac{B_{\text{SM}} \lceil T_b / 32 \rceil}{W_{\max}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Resource cliffs:</strong> crossing register or SRAM thresholds drops whole blocks per SM.</li>
            <li><strong>Reuse over occupancy:</strong> moderate occupancy with high register tiling often outperforms 100% occupancy.</li>
          </ul>
          <details class="math-drawer">
            <summary>Reference SM Budgets (A100 &amp; H100)</summary>
            <div class="math-drawer-body">
              <p>An H100 SM provides $R_{\text{SM}} = 65{,}536$ 32-bit registers, up to $S_{\text{SM}} = 228\,\text{KB}$ configurable shared memory, $B_{\max} = 32$ blocks, and $W_{\max} = 64$ warps ($T_{\max} = 2{,}048$ threads).</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$B_{\text{SM}}, B_{\max}$`, short: 'Active & max blocks', desc: R`Concurrent thread blocks scheduled on one SM ($B_{\text{SM}}$) and hardware block slot cap ($B_{\max}$).` },
          { sym: R`$R_{\text{SM}}, r$`, short: 'Register file & per-thread', desc: R`Total 32-bit registers per SM ($R_{\text{SM}}$) and registers allocated per thread ($r$).` },
          { sym: R`$S_{\text{SM}}, s_b$`, short: 'SMEM budget & per-block', desc: R`On-chip shared memory capacity per SM ($S_{\text{SM}}$) and bytes allocated per thread block ($s_b$).` },
          { sym: R`$T_b, W_{\max}$`, short: 'Block size & warp cap', desc: R`Threads per block ($T_b$) and maximum resident warps per SM ($W_{\max} = T_{\max}/32$).` }
        ]
      },

      // 06. TPU systolic array (MXU)
      {
        id: 'tpu-systolic',
        partId: 'part-1',
        layout: 'split',
        labId: 'systolic-mxu-lab',
        title: 'TPU systolic array (MXU)',
        plainTitle: 'TPU systolic array (MXU)',
        lead: 'Weights stay stationary in PEs while activations and partial sums stream rhythmically.',
        lectureBadges: ['Part I · Systolic Dataflow'],
        overviewHint: 'Weight-Stationary MXU Wavefront',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Systolic Matrix Multiply</div>
            <div>$$C_{ij} = \sum_{k=1}^{K} A_{ik} B_{kj}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">MXU Reuse Intensity ($N \times N$ Array)</div>
            <div>$$I_{\text{MXU}} = \frac{2N^2\,\text{FLOPs}}{2N b\,\text{bytes}} = \frac{N}{b}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Neighbor-only wires:</strong> PEs pass inputs east and sums south without register-file reads.</li>
            <li><strong>Amortized loads:</strong> $128\times 128$ (TPU v4/v5p) and $256\times 256$ (Trillium) arrays maximize reuse.</li>
          </ul>
          <details class="math-drawer">
            <summary>Pipeline Fill &amp; Drain Cycles</summary>
            <div class="math-drawer-body">
              <div>$$T_{\text{cycles}} = 2N + M - 1$$</div>
              <p>Streaming an $M \times N$ activation batch through an $N \times N$ weight-stationary MXU requires $N - 1$ fill cycles, $M$ steady cycles, and $N$ drain cycles. Large batch dimension $M \gg N$ approaches peak utilization.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$N$`, short: 'MXU array dimension', desc: R`Edge length of an $N \times N$ systolic array ($128$ on TPU v4/v5e/v5p; $256$ on Trillium).` },
          { sym: R`$I_{\text{MXU}}$`, short: 'Systolic intensity', desc: R`Arithmetic reuse $N/b$ achieved across an $N \times N$ array at $b$ bytes per operand.` },
          { sym: R`$T_{\text{cycles}}$`, short: 'Wavefront latency', desc: R`Total fill, steady compute, and drain cycles $2N + M - 1$ for batch size $M$.` },
          { sym: R`$b$`, short: 'Bytes per element', desc: R`Operand storage width in bytes (e.g., $b = 2$ for BF16/FP16, $b = 1$ for FP8).` }
        ]
      },

      // 07. GPU Tensor Cores vs. TPU MXU
      {
        id: 'gpu-vs-tpu',
        partId: 'part-1',
        layout: 'compare',
        labId: 'arch-compare-lab',
        title: 'GPU Tensor Cores vs. TPU MXU',
        plainTitle: 'GPU Tensor Cores vs. TPU MXU',
        lead: 'Hardware-scheduled SIMT warps trade off against compiler-scheduled systolic pipelines.',
        lectureBadges: ['Part I · Architecture Tradeoff'],
        overviewHint: 'GPU SM vs. TPU TensorCore',
        contentHtml: R`
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">NVIDIA GPU · SIMT + MMA</div>
              <h3>Dynamic Warp Scheduler</h3>
              <p>Many small $16\times 8$ Tensor Core tiles across $100+$ SMs adapt cleanly to irregular, dynamic, and FP64 workloads.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">Google TPU · Systolic + VLIW</div>
              <h3>Static XLA Pipeline</h3>
              <p>Large $128\times 128$ or $256\times 256$ MXUs paired with VPUs maximize dense GEMM efficiency per watt under static shapes.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\text{MMA}$`, short: 'Matrix Multiply-Accumulate', desc: R`Warp-level GPU Tensor Core instruction executing small dense matrix tiles (e.g., $16\times 8\times 16$).` },
          { sym: R`$\text{VPU}$`, short: 'Vector Processing Unit', desc: R`TPU wide SIMD vector engine executing activations, normalizations, and reductions alongside MXUs.` },
          { sym: R`$\text{VLIW}$`, short: 'Very Long Instruction Word', desc: R`Static compiler-scheduled instruction bundle driving TPU MXU, VPU, and DMA engines in parallel.` }
        ]
      },

      // 08. Memory hierarchy & coalescing
      {
        id: 'memory-hierarchy',
        partId: 'part-2',
        layout: 'split',
        labId: 'memory-coalesce-lab',
        title: 'Memory hierarchy & coalescing',
        plainTitle: 'Memory hierarchy & coalescing',
        lead: 'Contiguous warp loads merge into 128 B lines; strided SRAM hits stall banks.',
        lectureBadges: ['Part II · Bandwidth & Banks'],
        overviewHint: 'Coalescing & SRAM Bank Conflicts',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Coalescing Efficiency (FP32 Warp)</div>
            <div>$$\eta_{\text{coal}} = \frac{32 \cdot 4\,\text{B}}{N_{\text{trans}} \cdot 128\,\text{B}} = \frac{1}{N_{\text{trans}}}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Shared Memory Bank Index</div>
            <div>$$b_t = \left\lfloor\frac{\text{addr}_t}{4}\right\rfloor \bmod 32$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Unit-stride HBM:</strong> contiguous threads share one 128 B line; strided loads waste bandwidth.</li>
            <li><strong>32-way SRAM banks:</strong> padding columns by $+1$ breaks power-of-two strides that serialize banks.</li>
          </ul>
          <details class="math-drawer">
            <summary>On-Chip to Off-Chip Bandwidth Ladder</summary>
            <div class="math-drawer-body">
              <p>Bandwidth drops sharply across levels: Register File ($\sim 20\text{--}80\,\text{TB/s}$), SMEM / TPU VMEM ($\sim 15\text{--}33\,\text{TB/s}$), L2 Cache ($\sim 6\text{--}12\,\text{TB/s}$), and HBM3/HBM3e ($\sim 3\text{--}8\,\text{TB/s}$).</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\eta_{\text{coal}}$`, short: 'Coalescing efficiency', desc: R`Useful bytes requested by a warp divided by total bytes fetched across $N_{\text{trans}}$ 128 B cache lines.` },
          { sym: R`$N_{\text{trans}}$`, short: 'Memory transactions', desc: R`Count of distinct 128 B cache-line transactions emitted to serve one 32-thread warp load.` },
          { sym: R`$b_t$`, short: 'SRAM bank index', desc: R`Hardware bank index ($\bmod 32$) mapped from 4-byte word address $\text{addr}_t$ in GPU shared memory.` },
          { sym: R`$\text{SMEM / VMEM}$`, short: 'On-chip scratchpad', desc: R`Software-managed low-latency SRAM on GPUs (SMEM) and TPUs (VMEM) enabling tiled reuse.` }
        ]
      },

      // 09. The roofline model
      {
        id: 'roofline',
        partId: 'part-2',
        layout: 'split',
        labId: 'roofline-lab',
        title: 'The roofline model',
        plainTitle: 'The roofline model',
        lead: 'Arithmetic intensity separates HBM bandwidth ceilings from peak matrix-unit compute.',
        lectureBadges: ['Part II · Performance Bounds'],
        overviewHint: 'Roofline & Ridge Point',
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Williams Roofline &amp; Ridge Point</div>
            <div>$$P(I) = \min\!\left(P_{\text{peak}},\, I \cdot B_{\text{HBM}}\right), \qquad I^* = \frac{P_{\text{peak}}}{B_{\text{HBM}}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Memory-bound ($I \lt I^*$):</strong> speed tracks HBM bandwidth; fuse ops and raise SRAM reuse.</li>
            <li><strong>Compute-bound ($I \ge I^*$):</strong> workload saturates Tensor Cores or MXUs; lower precision lifts $P_{\text{peak}}$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Dense GEMM Arithmetic Intensity</summary>
            <div class="math-drawer-body">
              <div>$$I_{\text{GEMM}} = \frac{2MNK}{b(MK + KN + MN)}$$</div>
              <p>For square $N \times N$ matrices in BF16 ($b = 2$), $I_{\text{GEMM}} = N/3$. Reaching an H100 BF16 ridge point ($I^* \approx 295\,\text{FLOP/B}$) requires $N \gtrsim 900$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$I$`, short: 'Arithmetic intensity', desc: R`Operational intensity measured as floating-point operations per byte moved from HBM (FLOP/B).` },
          { sym: R`$I^*$`, short: 'Ridge point', desc: R`Machine balance ratio $P_{\text{peak}}/B_{\text{HBM}}$ where bandwidth-bound and compute-bound ceilings meet.` },
          { sym: R`$P_{\text{peak}}$`, short: 'Peak compute', desc: R`Maximum hardware throughput (TFLOP/s) for a given numeric format and execution unit.` },
          { sym: R`$B_{\text{HBM}}$`, short: 'HBM bandwidth', desc: R`Sustained off-chip memory bandwidth (TB/s) setting the sloped roofline ceiling.` }
        ]
      },

      // 10. Tiling, fusion & FlashAttention
      {
        id: 'tiling-flash',
        partId: 'part-2',
        layout: 'split',
        labId: 'tiling-sram-lab',
        title: 'Tiling, fusion & FlashAttention',
        plainTitle: 'Tiling, fusion & FlashAttention',
        lead: 'SRAM tiling and online softmax eliminate quadratic HBM attention-matrix round-trips.',
        lectureBadges: ['Part II · IO-Aware Kernels'],
        overviewHint: 'SRAM Tiling & FlashAttention',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">HBM Traffic: Standard vs. FlashAttention</div>
            <div>$$Q_{\text{std}} = \Theta(Nd + N^2), \qquad Q_{\text{flash}} = \Theta\!\left(\frac{N^2 d^2}{M_{\text{SRAM}}}\right)$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Tiled GEMM Reuse Intensity</div>
            <div>$$I_{\text{tile}} \approx \frac{2T^3}{2bT^2} = \frac{T}{b}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>On-chip tiling:</strong> caching $T \times T$ blocks in SRAM cuts HBM reads by $T$.</li>
            <li><strong>Fused attention:</strong> streaming $Q, K, V$ tiles avoids storing the $N \times N$ score matrix.</li>
          </ul>
          <details class="math-drawer">
            <summary>Online Softmax Rescaling</summary>
            <div class="math-drawer-body">
              <div>$$m^{\text{new}} = \max(m, \tilde{m}), \qquad \ell^{\text{new}} = e^{m - m^{\text{new}}}\ell + e^{\tilde{m} - m^{\text{new}}}\tilde{\ell}$$</div>
              <p>Each key/value tile updates running maximum $m$, normalizer $\ell$, and output accumulator in one exact SRAM pass.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$M_{\text{SRAM}}$`, short: 'On-chip SRAM size', desc: R`Fast scratchpad memory capacity bounding tile sizes in FlashAttention and tiled GEMM.` },
          { sym: R`$T$`, short: 'Tile dimension', desc: R`Square sub-matrix block width staged into SRAM to multiply arithmetic intensity by $T$.` },
          { sym: R`$Q_{\text{flash}}$`, short: 'FlashAttention IO', desc: R`Total HBM reads and writes $\Theta(N^2 d^2 / M_{\text{SRAM}})$ for sequence length $N$ and head dimension $d$.` },
          { sym: R`$m, \ell$`, short: 'Online softmax stats', desc: R`Running row-wise maximum $m$ and exponential sum $\ell$ enabling exact single-pass tiled softmax.` }
        ]
      },

      // 11. Low-precision arithmetic & tensor formats
      {
        id: 'precision-formats',
        partId: 'part-3',
        layout: 'split',
        labId: 'precision-bit-lab',
        title: 'Low-precision arithmetic & tensor formats',
        plainTitle: 'Low-precision arithmetic & tensor formats',
        lead: 'Shorter mantissas multiply throughput while exponent width guards dynamic range.',
        lectureBadges: ['Part III · IEEE & ML Numerics'],
        overviewHint: 'FP64 to FP8 Bit Layouts',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">IEEE-754 Normalized Value</div>
            <div>$$x = (-1)^s \cdot 2^{e - \text{bias}} \cdot \left(1 + m \cdot 2^{-M}\right)$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Machine Epsilon</div>
            <div>$$\epsilon_{\text{mach}} = 2^{-M}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>BF16 vs. FP16:</strong> BF16 keeps FP32's 8-bit exponent, avoiding loss scaling during training.</li>
            <li><strong>Mixed precision:</strong> Tensor Cores and MXUs multiply in BF16/FP8 while accumulating in FP32.</li>
          </ul>
          <details class="math-drawer">
            <summary>Bit Layouts (Sign · Exponent · Mantissa)</summary>
            <div class="math-drawer-body">
              <p>FP64 (1·11·52), FP32 (1·8·23), TF32 (1·8·10), BF16 (1·8·7), FP16 (1·5·10), FP8 E4M3 (1·4·3 for activations/weights), and FP8 E5M2 (1·5·2 for gradients).</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$s, e, m$`, short: 'Sign, exponent, mantissa', desc: R`Bit fields encoding sign $(-1)^s$, biased power of two $e$, and fractional significand $m$.` },
          { sym: R`$M$`, short: 'Mantissa bit width', desc: R`Number of explicit fractional bits (52 in FP64, 23 in FP32, 10 in FP16/TF32, 7 in BF16, 3 in E4M3).` },
          { sym: R`$\epsilon_{\text{mach}}$`, short: 'Machine epsilon', desc: R`Relative spacing $2^{-M}$ between $1.0$ and the next representable floating-point value.` },
          { sym: R`$\text{BF16 / FP8}$`, short: 'ML tensor formats', desc: R`16-bit Brain Float (E8M7) and 8-bit tensor formats (E4M3, E5M2) accelerating matrix engines.` }
        ]
      },

      // 12. Scientific computing: PDEs, FFT & SpMV
      {
        id: 'scicomp-kernels',
        partId: 'part-3',
        layout: 'split',
        labId: 'scicomp-spmv-lab',
        title: 'Scientific computing: PDEs, FFT & SpMV',
        plainTitle: 'Scientific computing: PDEs, FFT & SpMV',
        lead: 'Sparse PDEs and FP64 solvers hit the HBM wall well below dense-GEMM peaks.',
        lectureBadges: ['Part III · HPC & PDE Kernels'],
        overviewHint: 'SpMV, Stencils & FP64 Ceilings',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">FP64 CSR SpMV Intensity</div>
            <div>$$I_{\text{SpMV}} \approx \frac{2\,\text{FLOPs}}{(8 + 4)\,\text{B}} \approx 0.17\,\text{FLOP/B}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">3D 7-Point Stencil Intensity (FP64)</div>
            <div>$$I_{\text{stencil}} \approx 0.25\text{--}0.8\,\text{FLOP/B}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>GPU advantage:</strong> native FP64 units and flexible threads handle irregular CSR meshes cleanly.</li>
            <li><strong>TPU niche:</strong> batched dense solves, structured FFTs, and neural PDE surrogates fit MXUs.</li>
          </ul>
          <details class="math-drawer">
            <summary>Why Sparse PDE Solvers Stay HBM-Bound</summary>
            <div class="math-drawer-body">
              <p>Each double-precision CSR nonzero streams an 8 B value and 4 B column index (plus indirect vector lookups) for just 2 FLOPs, pinning throughput to $0.17 \cdot B_{\text{HBM}}$ regardless of peak dense TFLOP/s.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$I_{\text{SpMV}}$`, short: 'SpMV intensity', desc: R`Arithmetic intensity ($\approx 0.17\,\text{FLOP/B}$ in FP64) of Compressed Sparse Row matrix-vector products.` },
          { sym: R`$\text{CSR}$`, short: 'Compressed Sparse Row', desc: R`Sparse matrix format storing nonzero values, column indices, and row pointers for irregular PDE meshes.` },
          { sym: R`$I_{\text{stencil}}$`, short: '3D stencil intensity', desc: R`Low-reuse memory intensity ($\approx 0.25\text{--}0.8\,\text{FLOP/B}$) of finite-difference 7-point sweeps.` },
          { sym: R`$\text{FP64}$`, short: 'Double precision', desc: R`64-bit IEEE arithmetic required by stiff Krylov, direct, and high-accuracy physical PDE solvers.` }
        ]
      },

      // 13. Scale-up & scale-out fabrics
      {
        id: 'interconnect-topologies',
        partId: 'part-4',
        layout: 'split',
        labId: 'topology-lab',
        title: 'Scale-up & scale-out fabrics',
        plainTitle: 'Scale-up & scale-out fabrics',
        lead: 'NVSwitch fat-trees give uniform hops; TPU 3D tori scale direct chip links cheaply.',
        lectureBadges: ['Part IV · Interconnect Fabrics'],
        overviewHint: 'NVSwitch Fat-Tree vs. 3D Torus',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">3D Torus Scaling ($P$ Chips)</div>
            <div>$$D_{3\text{D}} = \frac{3}{2}P^{1/3}, \qquad B_{\text{bis}} \propto P^{2/3}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Non-Blocking Fat-Tree / NVSwitch</div>
            <div>$$D_{\text{tree}} = \mathcal{O}(1), \qquad B_{\text{bis}} = \frac{P}{2}\, B_{\text{link}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>GPU fabric:</strong> NVLink + NVSwitch build flat intra-node domains; InfiniBand/RoCE switches scale out.</li>
            <li><strong>TPU ICI + OCS:</strong> direct 2D/3D torus links plus optical circuit switches route around faults.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P$`, short: 'Accelerator count', desc: R`Number of interconnected GPU or TPU chips participating in a collective domain or pod.` },
          { sym: R`$D_{3\text{D}}$`, short: '3D torus diameter', desc: R`Maximum shortest-path hop count $\frac{3}{2}P^{1/3}$ across a cubic 3D torus of $P$ chips.` },
          { sym: R`$B_{\text{bis}}$`, short: 'Bisection bandwidth', desc: R`Minimum total link bandwidth crossing any equal halving of the network topology.` },
          { sym: R`$\text{ICI / OCS}$`, short: 'TPU interconnect & optics', desc: R`Direct Inter-Chip Interconnect links and Optical Circuit Switches reconfiguring TPU v4/v5p 3D tori.` }
        ]
      },

      // 14. Collective communication
      {
        id: 'collectives',
        partId: 'part-4',
        layout: 'split',
        labId: 'collectives-lab',
        title: 'Collective communication',
        plainTitle: 'Collective communication',
        lead: 'Alpha-beta cost models govern Ring, Tree, and Torus AllReduce across message sizes.',
        lectureBadges: ['Part IV · Collectives'],
        overviewHint: 'Alpha-Beta Ring vs. Tree AllReduce',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Ring AllReduce Cost</div>
            <div>$$T_{\text{ring}} = 2(P - 1)\alpha + 2\frac{P - 1}{P}\frac{M}{B}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Tree AllReduce Cost</div>
            <div>$$T_{\text{tree}} = 2\alpha\log_2 P + 2\frac{P - 1}{P}\frac{M}{B}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Small messages:</strong> latency $\alpha$ dominates, favoring $\mathcal{O}(\log P)$ tree schedules.</li>
            <li><strong>Large gradients:</strong> Ring and multi-axis Torus ReduceScatter + AllGather saturate link bandwidth $B$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\alpha$`, short: 'Startup latency', desc: R`Fixed per-hop message initiation overhead ($\mu\text{s}$) in the Hockney alpha-beta communication model.` },
          { sym: R`$B$`, short: 'Link bandwidth', desc: R`Per-chip bidirectional network transfer rate (GB/s) setting inverse bandwidth slope $\beta = 1/B$.` },
          { sym: R`$M$`, short: 'Message size', desc: R`Payload size in bytes reduced or gathered across $P$ participating accelerators.` },
          { sym: R`$T_{\text{ring}}, T_{\text{tree}}$`, short: 'Collective times', desc: R`Analytical alpha-beta completion times for Ring and Tree AllReduce algorithms.` }
        ]
      },

      // 15. Data, tensor & pipeline parallelism
      {
        id: 'parallelism-3d',
        partId: 'part-4',
        layout: 'split',
        labId: 'parallelism-3d-lab',
        title: 'Data, tensor & pipeline parallelism',
        plainTitle: 'Data, tensor & pipeline parallelism',
        lead: 'Sharding weights, splitting GEMMs, and scheduling 1F1B microbatches scale past single-chip HBM.',
        lectureBadges: ['Part IV · 3D Parallelism'],
        overviewHint: 'DP / ZeRO, TP & 1F1B Pipeline',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Pipeline Bubble Fraction</div>
            <div>$$f_{\text{bubble}} = \frac{p - 1}{m + p - 1}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Mixed-Precision Adam State (ZeRO / FSDP)</div>
            <div>$$M_{\text{state}} \approx 16\Psi\,\text{bytes} \;\xrightarrow{\text{shard } N_d}\; \frac{16\Psi}{N_d}\,\text{bytes/chip}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Tensor Parallel (TP):</strong> splits layer GEMMs inside fast NVLink or ICI domains.</li>
            <li><strong>1F1B + FSDP:</strong> pipelines $m$ microbatches while sharding $16\Psi$ state across $N_d$ replicas.</li>
          </ul>
          <details class="math-drawer">
            <summary>16Ψ Mixed-Precision Adam Memory Breakdown</summary>
            <div class="math-drawer-body">
              <p>For $\Psi$ parameters: BF16 weights ($2\Psi$), BF16 gradients ($2\Psi$), FP32 master weights ($4\Psi$), and FP32 Adam moments $m, v$ ($8\Psi$), totaling $16\Psi$ bytes before ZeRO/FSDP sharding.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$f_{\text{bubble}}$`, short: 'Pipeline bubble', desc: R`Fraction of idle pipeline stage cycles $(p-1)/(m+p-1)$ during fill and drain phases.` },
          { sym: R`$p, m$`, short: 'Stages & microbatches', desc: R`Pipeline stage count $p$ and microbatches per step $m$ under 1F1B scheduling.` },
          { sym: R`$\Psi$`, short: 'Parameter count', desc: R`Total trainable model parameters requiring $\approx 16\Psi$ bytes in mixed-precision Adam training.` },
          { sym: R`$N_d$`, short: 'Data-parallel replicas', desc: R`Number of data-parallel shards dividing model, gradient, and optimizer state under ZeRO/FSDP.` }
        ]
      },

      // 16. Software stack: CUDA, Triton, JAX & XLA
      {
        id: 'compilers-stack',
        partId: 'part-4',
        layout: 'flow',
        labId: 'compiler-stack-lab',
        title: 'Software stack: CUDA, Triton, JAX & XLA',
        plainTitle: 'Software stack: CUDA, Triton, JAX & XLA',
        lead: 'Compilers fuse elementwise chains to erase kernel launches and intermediate HBM writes.',
        lectureBadges: ['Part IV · Compiler Stack'],
        overviewHint: 'CUDA, Triton & XLA Fusion',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Lowering Pipeline</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">PyTorch / JAX $\to$ HLO / Triton IR $\to$ Tiling &amp; Fusion $\to$ PTX/SASS or TPU VLIW</span>
            </div>
          </div>
          <div class="mini-stat-grid">
            <div class="mini-stat part-part-1">
              <strong class="mini-stat-val">CUDA / PTX</strong>
              <span class="mini-stat-label">Explicit SIMT threads, warp intrinsics, and manual SRAM tiling.</span>
            </div>
            <div class="mini-stat part-part-2">
              <strong class="mini-stat-val">Triton IR</strong>
              <span class="mini-stat-label">Block-level tiles with automated coalescing and SRAM scheduling.</span>
            </div>
            <div class="mini-stat part-part-4">
              <strong class="mini-stat-val">JAX + XLA</strong>
              <span class="mini-stat-label">Whole-graph HLO fusion, static buffers, and SPMD sharding.</span>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$\text{HLO}$`, short: 'High-Level Optimizer IR', desc: R`XLA graph representation enabling algebraic simplification, operator fusion, and buffer layout assignment.` },
          { sym: R`$\text{PTX / SASS}$`, short: 'GPU virtual & native ISA', desc: R`NVIDIA Parallel Thread Execution virtual ISA compiled down to hardware-specific SASS machine instructions.` },
          { sym: R`$\text{SPMD}$`, short: 'Single Program Multiple Data', desc: R`Compiler-driven sharding model (GSPMD/Shardy) partitioning one logical graph across accelerator meshes.` }
        ]
      },

      // 17. Optimization & hardware playbook
      {
        id: 'playbook',
        partId: 'synthesis',
        layout: 'split',
        labId: 'design-playbook-lab',
        title: 'Optimization & hardware playbook',
        plainTitle: 'Optimization & hardware playbook',
        lead: 'Click any step to trace bottlenecks from roofline measurement to distributed overlap.',
        lectureBadges: ['Synthesis · 6-Step Playbook'],
        overviewHint: 'Interactive 6-Step Playbook',
        contentHtml: R`
          <ol class="workflow-list">
            <li class="is-step-active" data-workflow-step="0" tabindex="0"><strong>Measure roofline:</strong> profile $I$ vs. $I^*$ to separate HBM and compute limits.</li>
            <li data-workflow-step="1" tabindex="0"><strong>Select precision:</strong> keep FP64 for stiff PDEs; use BF16/FP8 for dense ML.</li>
            <li data-workflow-step="2" tabindex="0"><strong>Coalesce &amp; pad:</strong> align 128 B HBM bursts and break SRAM bank conflicts.</li>
            <li data-workflow-step="3" tabindex="0"><strong>Tile &amp; fuse:</strong> cache blocks in SRAM and fuse elementwise chains via Triton/XLA.</li>
            <li data-workflow-step="4" tabindex="0"><strong>Overlap collectives:</strong> hide AllReduce and ReduceScatter latency behind backward GEMMs.</li>
            <li data-workflow-step="5" tabindex="0"><strong>Match fabric:</strong> pick GPU NVLink for irregular/FP64 work, TPU tori for dense pods.</li>
          </ol>
        `,
        symbols: [
          { sym: R`$I / I^*$`, short: 'Roofline ratio', desc: R`Ratio of kernel arithmetic intensity to hardware ridge point diagnosing memory vs. compute bounds.` },
          { sym: R`$\text{Overlap}$`, short: 'Compute-comm overlap', desc: R`Scheduling asynchronous collectives concurrently with matrix multiplications to hide network latency.` },
          { sym: R`$\text{MFU}$`, short: 'Model FLOPs Utilization', desc: R`Achieved useful model FLOP/s divided by hardware peak $P_{\text{peak}}$ across an entire cluster.` }
        ]
      },

      // 18. References & further reading
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References & further reading',
        plainTitle: 'References',
        lead: 'Foundational papers, architecture manuals, and open scaling guides.',
        overviewHint: 'Papers & Architecture Guides',
        symbols: []
      }
    ],

    allSymbols: [
      // Part I · Execution Models
      { sym: R`$\text{SM}$`, desc: R`Streaming Multiprocessor executing concurrent 32-thread SIMT warps and Tensor Core MMA instructions.`, part: 'Part I · Execution Models' },
      { sym: R`$\eta_{\text{warp}}, M_p$`, desc: R`Warp active efficiency averaged over $N_{\text{paths}}$ divergent control paths with active lane masks $M_p$.`, part: 'Part I · Execution Models' },
      { sym: R`$W_{\text{req}}, L_{\text{mem}}$`, desc: R`Little's Law resident warps $W_{\text{req}} = L_{\text{mem}} \cdot R_{\text{issue}}$ required to hide off-chip memory latency.`, part: 'Part I · Execution Models' },
      { sym: R`$B_{\text{SM}}, W_{\max}$`, desc: R`Active thread blocks scheduled per SM ($B_{\text{SM}}$) and hardware warp capacity ($W_{\max} = 64$ on A100/H100).`, part: 'Part I · Execution Models' },
      { sym: R`$R_{\text{SM}}, S_{\text{SM}}$`, desc: R`Per-SM 32-bit register file budget ($R_{\text{SM}}$) and configurable on-chip shared memory capacity ($S_{\text{SM}}$).`, part: 'Part I · Execution Models' },
      { sym: R`$\text{MXU}, N$`, desc: R`TPU systolic Matrix Multiply Unit of dimension $N \times N$ ($128 \times 128$ on v4/v5p; $256 \times 256$ on Trillium).`, part: 'Part I · Execution Models' },
      { sym: R`$I_{\text{MXU}}, T_{\text{cycles}}$`, desc: R`Systolic reuse intensity $N/b$ and fill/compute/drain cycle count $2N + M - 1$ for batch dimension $M$.`, part: 'Part I · Execution Models' },
      { sym: R`$\text{VPU}, \text{VLIW}$`, desc: R`TPU Vector Processing Unit and statically compiler-scheduled Very Long Instruction Word execution.`, part: 'Part I · Execution Models' },

      // Part II · Memory & Roofline
      { sym: R`$\eta_{\text{coal}}, N_{\text{trans}}$`, desc: R`Warp coalescing efficiency $1/N_{\text{trans}}$ across 128 B cache-line memory transactions.`, part: 'Part II · Memory & Roofline' },
      { sym: R`$b_t$`, desc: R`32-way shared-memory bank index $\lfloor \text{addr}_t / 4 \rfloor \bmod 32$ governing SRAM bank conflicts.`, part: 'Part II · Memory & Roofline' },
      { sym: R`$\text{HBM}, B_{\text{HBM}}$`, desc: R`3D-stacked High-Bandwidth Memory and sustained off-chip bandwidth (TB/s).`, part: 'Part II · Memory & Roofline' },
      { sym: R`$I, I^*$`, desc: R`Kernel arithmetic intensity (FLOP/B) and hardware ridge point $I^* = P_{\text{peak}} / B_{\text{HBM}}$.`, part: 'Part II · Memory & Roofline' },
      { sym: R`$P_{\text{peak}}, P(I)$`, desc: R`Peak hardware compute rate and Williams roofline performance bound $\min(P_{\text{peak}}, I \cdot B_{\text{HBM}})$.`, part: 'Part II · Memory & Roofline' },
      { sym: R`$M_{\text{SRAM}}, T$`, desc: R`On-chip SRAM/VMEM scratchpad size and square tile width $T$ giving reuse intensity $T/b$.`, part: 'Part II · Memory & Roofline' },
      { sym: R`$Q_{\text{flash}}, m, \ell$`, desc: R`FlashAttention HBM IO $\Theta(N^2 d^2 / M_{\text{SRAM}})$ achieved via running online-softmax statistics $m, \ell$.`, part: 'Part II · Memory & Roofline' },

      // Part III · Numerics & SciComp
      { sym: R`$s, e, m$`, desc: R`IEEE-754 floating-point sign bit, biased exponent field, and fractional mantissa field.`, part: 'Part III · Numerics & SciComp' },
      { sym: R`$M, \epsilon_{\text{mach}}$`, desc: R`Mantissa bit width $M$ and machine epsilon $\epsilon_{\text{mach}} = 2^{-M}$ controlling relative rounding error.`, part: 'Part III · Numerics & SciComp' },
      { sym: R`$\text{TF32}, \text{BF16}$`, desc: R`ML formats preserving FP32's 8-bit exponent with 10-bit (TF32) or 7-bit (BF16) mantissa precision.`, part: 'Part III · Numerics & SciComp' },
      { sym: R`$\text{FP8 (E4M3 / E5M2)}$`, desc: R`8-bit tensor formats pairing higher precision (E4M3) for activations with wider range (E5M2) for gradients.`, part: 'Part III · Numerics & SciComp' },
      { sym: R`$I_{\text{SpMV}}, \text{CSR}$`, desc: R`Compressed Sparse Row matrix-vector intensity ($\approx 0.17\,\text{FLOP/B}$ in FP64), strictly HBM-bound.`, part: 'Part III · Numerics & SciComp' },
      { sym: R`$I_{\text{stencil}}$`, desc: R`Structured 3D 7-point PDE stencil intensity ($\approx 0.25\text{--}0.8\,\text{FLOP/B}$ in FP64).`, part: 'Part III · Numerics & SciComp' },

      // Part IV · Scaling & Compilers
      { sym: R`$P, D_{3\text{D}}, B_{\text{bis}}$`, desc: R`Chip count $P$, 3D torus hop diameter $\frac{3}{2}P^{1/3}$, and bisection bandwidth scaling $P^{2/3}$.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$\text{NVLink / ICI}$`, desc: R`High-bandwidth direct chip-to-chip scale-up fabrics on NVIDIA GPUs and Google TPUs.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$\text{OCS}$`, desc: R`Optical Circuit Switches dynamically reconfiguring TPU 3D torus slices around node failures.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$\alpha, B, M$`, desc: R`Per-hop startup latency $\alpha$, link bandwidth $B$, and payload bytes $M$ in alpha-beta communication models.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$T_{\text{ring}}, T_{\text{tree}}$`, desc: R`Ring ($2(P-1)\alpha$) vs. Tree ($2\alpha\log_2 P$) AllReduce times sharing bandwidth term $2\frac{P-1}{P}\frac{M}{B}$.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$f_{\text{bubble}}, p, m$`, desc: R`Pipeline bubble fraction $(p-1)/(m+p-1)$ across $p$ stages and $m$ 1F1B microbatches.`, part: 'Part IV · Scaling & Compilers' },
      { sym: R`$\Psi, N_d$`, desc: R`Model parameter count ($\approx 16\Psi$ bytes Adam state) sharded across $N_d$ ZeRO/FSDP data replicas.`, part: 'Part IV · Scaling & Compilers' },

      // Synthesis & Playbook
      { sym: R`$\text{HLO / PTX / SPMD}$`, desc: R`XLA High-Level Optimizer IR, NVIDIA PTX virtual ISA, and Single-Program Multiple-Data mesh sharding.`, part: 'Synthesis & Playbook' },
      { sym: R`$\text{MFU}$`, desc: R`Model FLOPs Utilization: achieved useful model throughput divided by cluster peak $P_{\text{peak}}$.`, part: 'Synthesis & Playbook' }
    ],

    references: [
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
      },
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
    ]
  };
})();
