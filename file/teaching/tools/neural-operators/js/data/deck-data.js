(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const R = String.raw;

  EduDeck.DECK_DATA = {
    meta: {
      storageKey: 'edudeck_neural_operators_theme_v1',
      defaultTheme: 'light',
      brandCode: 'NEURAL-OP',
      kicker: 'Educational Tools · Function-Space Learning',
      tag: 'Scientific Machine Learning Studio',
      title: 'Neural Operators',
      subtitle: 'Learning continuous solution maps across entire families of partial differential equations.',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      heroAriaLabel: 'Animated neural operator schematic transforming an input function through Fourier modes into a smooth PDE solution',
      heroCtaLabel: 'Start Exploring →',
      notesHref: 'https://hanfengzhai.com/note',
      homeHref: 'https://hanfengzhai.com/',
      homeLabel: 'Home',
      homeLabelShort: 'Home',
      overviewKicker: 'Deck Navigator',
      overviewTitle: 'Neural Operators Map (18 Slides)',
      helpFoot: 'Tip: Adjust PDE inputs, Fourier mode cutoffs, sensor counts, and physics weights directly in each lab. Manual interaction pauses autoplay automatically.',
      signoffKicker: 'Neural Operators Studio',
      signoffHeading: 'Function spaces unlocked.',
      signoffSub: 'Press <kbd>S</kbd> for the symbol glossary, <kbd>G</kbd> for the 18-slide overview grid, or <kbd>T</kbd> for Dark Studio mode.'
    },

    parts: {
      intro: {
        label: 'The Problem',
        shortLabel: 'The Problem',
        legendLabel: 'The Problem'
      },
      'part-1': {
        label: 'Part I · Operators',
        shortLabel: 'Part I · Operators',
        legendLabel: 'Part I: Operators'
      },
      'part-2': {
        label: 'Part II · DeepONet & FNO',
        shortLabel: 'Part II · DeepONet & FNO',
        legendLabel: 'Part II: DeepONet & FNO'
      },
      'part-3': {
        label: 'Part III · Modern Variants',
        shortLabel: 'Part III · Variants',
        legendLabel: 'Part III: Variants'
      },
      synthesis: {
        label: 'References',
        shortLabel: 'References',
        legendLabel: 'References'
      }
    },

    slides: [
      /* 01 · Hero */
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-no',
        title: 'Neural Operators',
        plainTitle: 'Neural Operators',
        subtitle: 'Learning continuous solution maps across entire families of partial differential equations.',
        overviewHint: 'Title & Spectral Mapping Preview',
        symbols: []
      },

      /* 02 · The Problem: Learning PDE Families */
      {
        id: 'pde-families',
        partId: 'intro',
        layout: 'split',
        labId: 'no-problem',
        title: 'Learning PDE families',
        plainTitle: 'Learning PDE families',
        overviewHint: 'Fast Surrogate vs. Repeated Re-Solve',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\mathcal{G}^{\dagger} : a(x) \longmapsto u(x), \qquad \mathcal{L}_a(u) = f$$</div>
          </div>
          <ul class="point-list">
            <li><strong>The bottleneck:</strong> classical solvers re-assemble and solve the PDE from scratch for every new field $a(x)$.</li>
            <li><strong>The goal:</strong> learn one shared solution operator $\mathcal{G}_\theta$ that maps any new input $a(x)$ to $u(x)$ in milliseconds.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Darcy flow: } &-\frac{d}{dx}\!\left(a(x)\frac{du}{dx}\right) = f(x) \\[4pt] \text{Burgers PDE: } &\partial_t u + u\,\partial_x u = \nu\,\partial_{xx} u, \quad u(\cdot, 0) = a \end{aligned}$$</div>
              <p>Design sweeps, inverse problems, and uncertainty quantification require thousands of queries $M$. Once trained, a neural operator amortizes upfront training cost across every new solve.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$a(x)$`,
            short: 'Input function',
            desc: R`Varying PDE coefficient field, forcing term, or initial condition defined on domain $D$.`
          },
          {
            sym: R`$u(x)$`,
            short: 'PDE solution',
            desc: R`Corresponding continuous physical solution field produced by solving the PDE.`
          },
          {
            sym: R`$\mathcal{G}^{\dagger}$`,
            short: 'True solution operator',
            desc: R`Exact infinite-dimensional map sending each input function $a \in \mathcal{A}$ to its PDE solution $u \in \mathcal{U}$.`
          }
        ]
      },

      /* 03 · Roadmap */
      {
        id: 'roadmap',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Neural operator roadmap',
        plainTitle: 'Neural operator roadmap',
        overviewHint: 'Four-Part Deck Structure',
        outlineItems: [
          {
            partId: 'part-1',
            code: '01',
            partTag: 'Part I · Slides 04–07',
            title: 'Operator Foundations',
            summary: 'Move from fixed grids to function spaces, training setups, zero-shot super-resolution, and integral kernels.',
            targetId: 'vec-vs-fn'
          },
          {
            partId: 'part-2',
            code: '02',
            partTag: 'Part II · Slides 08–12',
            title: 'DeepONet &amp; FNO',
            summary: 'Explore branch-trunk basis expansions, universal approximation, fast FFT layers, mode cutoffs, and deep FNO stacks.',
            targetId: 'deeponet'
          },
          {
            partId: 'part-3',
            code: '03',
            partTag: 'Part III · Slides 13–17',
            title: 'Modern Variants',
            summary: 'Handle curved meshes with Geo-FNO and GNO, add PDE residuals via PINO, use wavelets, and prevent aliasing.',
            targetId: 'gno-geofno'
          },
          {
            partId: 'synthesis',
            code: '04',
            partTag: 'Slide 18',
            title: 'Canonical References',
            summary: 'Direct links to the foundational papers behind DeepONet, FNO, PINO, CNO, and operator approximation theory.',
            targetId: 'references'
          }
        ],
        symbols: []
      },

      /* 04 · Part I: Vectors vs. Functions */
      {
        id: 'vec-vs-fn',
        partId: 'part-1',
        layout: 'split',
        labId: 'no-vec-vs-fn',
        title: 'Vectors vs. functions',
        plainTitle: 'Vectors vs. functions',
        overviewHint: 'Fixed-Grid Networks vs. Function Maps',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} f_\theta : \mathbb{R}^{N} \to \mathbb{R}^{N}, \quad \text{vs.} \\[5pt] \mathcal{G}_\theta : \mathcal{A}(D) \to \mathcal{U}(D) \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Fixed-grid networks:</strong> standard MLPs and CNNs tie weights to pixel indices, so refining $N$ shrinks their physical stencil.</li>
            <li><strong>Neural operators:</strong> parameters live in continuous function space, keeping physical receptive support constant across grids.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{CNN stencil width: } &L_{\mathrm{CNN}}(N) = \frac{k - 1}{N} \xrightarrow{N \to \infty} 0 \\[4pt] \text{Operator integral: } &(\mathcal{K}v)(x) = \int_{D} \kappa(x, y)\,v(y)\,dy \end{aligned}$$</div>
              <p>A discrete convolution with $k$ pixels covers a shrinking physical distance as mesh spacing $h = 1/N$ decreases. Scaling by the quadrature measure $dy \approx h$ preserves the continuous physical limit.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{A}, \mathcal{U}$`,
            short: 'Banach function spaces',
            desc: R`Infinite-dimensional input and output spaces of functions defined over physical domain $D$.`
          },
          {
            sym: R`$N$`,
            short: 'Grid resolution',
            desc: R`Number of discrete sample points used to represent a continuous function on a mesh.`
          },
          {
            sym: R`$\mathcal{G}_\theta$`,
            short: 'Neural operator',
            desc: R`Parameterized map between function spaces with learnable parameters $\theta$.`
          }
        ]
      },

      /* 05 · Part I: Operator Learning Setup */
      {
        id: 'op-setup',
        partId: 'part-1',
        layout: 'split',
        labId: 'no-setup',
        title: 'Operator learning setup',
        plainTitle: 'Operator learning setup',
        overviewHint: 'Paired Function Dataset & Relative L2 Loss',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\min_{\theta} \; \frac{1}{M}\sum_{j=1}^{M} \frac{\left\|\mathcal{G}_\theta(a^{(j)}) - u^{(j)}\right\|_{L^2(D)}}{\left\|u^{(j)}\right\|_{L^2(D)}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Paired dataset:</strong> generate $M$ function pairs $(a^{(j)}, u^{(j)})$ by running a PDE solver on sampled inputs $a^{(j)} \sim \mu$.</li>
            <li><strong>Relative $L^2$ loss:</strong> normalizing each error by $\|u^{(j)}\|_{L^2}$ weights small and large solutions equally during training.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\|v\|_{L^2(D)} = \left(\int_D |v(x)|^2\,dx\right)^{1/2} \approx \left(\sum_{i=1}^{N} w_i\,|v(x_i)|^2\right)^{1/2}$$</div>
              <p>Quadrature weights $w_i$ approximate the continuous $L^2$ norm consistently across uniform or irregular discretizations. Low-frequency modes typically converge earlier than sharp high-frequency modes.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$M$`,
            short: 'Dataset size',
            desc: R`Number of input-output function pairs $(a^{(j)}, u^{(j)})$ used to fit the operator.`
          },
          {
            sym: R`$\mu$`,
            short: 'Input measure',
            desc: R`Probability distribution over input functions $a \in \mathcal{A}$ sampled to build the dataset.`
          },
          {
            sym: R`$\|\cdot\|_{L^2}$`,
            short: 'Function L2 norm',
            desc: R`Root-mean-square integral norm over domain $D$ measuring field mismatch.`
          }
        ]
      },

      /* 06 · Part I: Resolution Invariance */
      {
        id: 'res-inv',
        partId: 'part-1',
        layout: 'split',
        labId: 'no-res-inv',
        title: 'Resolution invariance',
        plainTitle: 'Resolution invariance',
        overviewHint: 'Zero-Shot Super-Resolution Across Grids',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\lim_{N \to \infty} \left\|\mathcal{G}_\theta^{(N)}(a_N) - \mathcal{G}_\theta(a)\right\|_{L^2(D)} = 0$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Discretization convergence:</strong> a consistent operator converges to a single continuous map as grid size $N$ increases.</li>
            <li><strong>Zero-shot super-resolution:</strong> train once on coarse $N = 16$ meshes and evaluate directly on $N = 128$ grids with steady error.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathcal{G}_\theta \text{ parameters } \theta \text{ have dimension independent of } N$$</div>
              <p>Because learned weights parameterize continuous kernels, Fourier modes, or trunk networks, the exact same parameter tensor evaluates cleanly on any mesh resolution at inference time.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{G}_\theta^{(N)}$`,
            short: 'Discrete evaluation',
            desc: R`Numerical realization of neural operator $\mathcal{G}_\theta$ evaluated on a mesh with $N$ points.`
          },
          {
            sym: R`$N_{\mathrm{train}}, N_{\mathrm{test}}$`,
            short: 'Train & test grid sizes',
            desc: R`Coarse training resolution and finer inference resolution used to test zero-shot super-resolution.`
          }
        ]
      },

      /* 07 · Part I: Kernel Integral Layers */
      {
        id: 'kernel-layers',
        partId: 'part-1',
        layout: 'split',
        labId: 'no-kernel',
        title: 'Kernel integral layers',
        plainTitle: 'Kernel integral layers',
        overviewHint: 'Global Nonlocal Green-Function Integration',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$v_{\ell+1}(x) = \sigma\!\left(W v_\ell(x) + \int_{D} \kappa_\phi(x, y)\,v_\ell(y)\,dy\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Green's function analogy:</strong> linear PDE solutions take the integral form $u(x) = \int_D G(x, y)\,f(y)\,dy$ over the full domain.</li>
            <li><strong>Global coupling:</strong> each output point $x$ aggregates weighted signals from every location $y \in D$ in one layer.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$G(x, y) = \min(x, y)\,\bigl(1 - \max(x, y)\bigr) \quad \text{for } -u'' = v, \; u(0)=u(1)=0$$</div>
              <p>Stacking multiple nonlinear integral layers generalizes linear Green's functions to nonlinear PDE operators. Direct summation over $N$ nodes costs $\mathcal{O}(N^2)$, motivating structured bases in Part II.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\kappa_\phi(x, y)$`,
            short: 'Integral kernel',
            desc: R`Learnable continuous kernel measuring influence from source point $y$ to target point $x$.`
          },
          {
            sym: R`$W$`,
            short: 'Local linear skip',
            desc: R`Pointwise channel transformation acting locally at each spatial coordinate $x$.`
          },
          {
            sym: R`$\sigma$`,
            short: 'Nonlinear activation',
            desc: R`Pointwise activation function such as GELU or ReLU applied after summing local and integral paths.`
          }
        ]
      },

      /* 08 · Part II: DeepONet Branch & Trunk */
      {
        id: 'deeponet',
        partId: 'part-2',
        layout: 'split',
        labId: 'no-deeponet',
        title: 'DeepONet branch &amp; trunk',
        plainTitle: 'DeepONet branch & trunk',
        overviewHint: 'Sensor Branch Weights Times Continuous Trunk Basis',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\mathcal{G}_\theta(a)(y) = \sum_{k=1}^{p} \underbrace{b_k\bigl(a(x_1), \dots, a(x_m)\bigr)}_{\text{Branch net}} \,\underbrace{t_k(y)}_{\text{Trunk net}} + b_0$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Branch network:</strong> reads $a(x)$ at $m$ fixed sensor locations and predicts $p$ latent basis coefficients $b_k$.</li>
            <li><strong>Trunk network:</strong> takes any continuous query coordinate $y \in D$ and evaluates learned basis shapes $t_k(y)$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{b}(a) \in \mathbb{R}^{p}, \qquad \mathbf{t}(y) \in \mathbb{R}^{p}, \qquad u(y) = \langle \mathbf{b}(a), \mathbf{t}(y) \rangle + b_0$$</div>
              <p>Separating input encoding from coordinate evaluation allows querying $u(y)$ on arbitrary unstructured points, irregular domains, or sparse experimental sensor locations.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$b_k(a)$`,
            short: 'Branch output',
            desc: R`Coefficient $k$ computed by the branch network from sensor readings $a(x_1), \dots, a(x_m)$.`
          },
          {
            sym: R`$t_k(y)$`,
            short: 'Trunk basis',
            desc: R`Continuous basis function $k$ evaluated by the trunk network at query point $y$.`
          },
          {
            sym: R`$m$`,
            short: 'Sensor count',
            desc: R`Number of fixed sensor locations $\{x_1, \dots, x_m\}$ sampling input function $a$.`
          },
          {
            sym: R`$p$`,
            short: 'Latent basis width',
            desc: R`Number of inner-product terms combining branch coefficients and trunk basis functions.`
          }
        ]
      },

      /* 09 · Part II: Universal Approximation */
      {
        id: 'chen-chen',
        partId: 'part-2',
        layout: 'split',
        labId: 'no-chen',
        title: 'Universal approximation',
        plainTitle: 'Universal approximation',
        overviewHint: 'Chen-Chen Theorem & Basis Width Error Decay',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\sup_{a \in K} \sup_{y \in D} \left|\mathcal{G}^{\dagger}(a)(y) - \sum_{k=1}^{p} b_k(a)\,t_k(y)\right| \lt \varepsilon$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Chen &amp; Chen (1995):</strong> a finite branch-trunk inner product can approximate any continuous nonlinear operator on a compact set $K$.</li>
            <li><strong>Basis width $p$:</strong> enlarging latent width $p$ shrinks worst-case operator error across the entire input family.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$b_k(a) = \sum_{i=1}^{n} c_{ki}\,\sigma\!\left(\sum_{j=1}^{m} \xi_{kij} a(x_j) + \theta_{ki}\right), \quad t_k(y) = \sigma(\mathbf{w}_k \cdot y + \zeta_k)$$</div>
              <p>Smooth operators exhibit rapid spectral error decay with small $p$, while operators producing steep fronts require larger latent dimension $p$ to capture high-rank output subspaces.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$K \subset \mathcal{A}$`,
            short: 'Compact input family',
            desc: R`Bounded, regular set of input functions over which uniform operator error is controlled.`
          },
          {
            sym: R`$\varepsilon$`,
            short: 'Error tolerance',
            desc: R`Arbitrary positive accuracy threshold achieved for sufficiently large sensor count $m$ and width $p$.`
          }
        ]
      },

      /* 10 · Part II: Fourier Layer via FFT */
      {
        id: 'fourier-fft',
        partId: 'part-2',
        layout: 'split',
        labId: 'no-fft',
        title: 'Fourier layer via FFT',
        plainTitle: 'Fourier layer via FFT',
        overviewHint: 'Convolution Theorem & Fast Spectral Multiplication',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$(\mathcal{K}v)(x) = \mathcal{F}^{-1}\!\Bigl(R_\phi \cdot \mathcal{F}(v)\Bigr)(x)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Convolution theorem:</strong> a translation-invariant integral kernel $\kappa(x - y)$ becomes pointwise multiplication in frequency space.</li>
            <li><strong>Fast complexity:</strong> the Fast Fourier Transform lowers each global kernel layer from $\mathcal{O}(N^2)$ to $\mathcal{O}(N \log N)$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \mathcal{F}(v)_k &= \sum_{n=0}^{N-1} v(x_n)\,e^{-i 2\pi k n / N} \\[4pt] \bigl(R_\phi \cdot \mathcal{F}(v)\bigr)_{k, i} &= \sum_{j=1}^{d_v} R_{k, i, j}\,\mathcal{F}(v)_{k, j} \end{aligned}$$</div>
              <p>For each kept wave number $k$, $R_k \in \mathbb{C}^{d_v \times d_v}$ is a learned complex matrix mixing channels globally across the domain.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{F}, \mathcal{F}^{-1}$`,
            short: 'Fourier transform pair',
            desc: R`Forward and inverse Discrete Fourier Transforms computed in $\mathcal{O}(N \log N)$ via FFT.`
          },
          {
            sym: R`$R_\phi$`,
            short: 'Spectral weight tensor',
            desc: R`Learnable complex channel-mixing weights indexed directly by wave number $k$.`
          },
          {
            sym: R`$k$`,
            short: 'Fourier wave number',
            desc: R`Integer spatial frequency index measuring oscillation cycles across the domain.`
          }
        ]
      },

      /* 11 · Part II: Spectral Mode Truncation */
      {
        id: 'mode-trunc',
        partId: 'part-2',
        layout: 'split',
        labId: 'no-modes',
        title: 'Spectral mode truncation',
        plainTitle: 'Spectral mode truncation',
        overviewHint: 'Low-Frequency Cutoff k_max & Parameter Count',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} R_k = 0 \quad \text{for } |k| \gt k_{\max} \\[5pt] |\theta_{\mathrm{spec}}| = 2\,k_{\max}\,d_v^2 \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Fixed parameter budget:</strong> keeping only modes $|k| \le k_{\max}$ makes parameter count completely independent of grid size $N$.</li>
            <li><strong>Smoothness tradeoff:</strong> small $k_{\max}$ captures smooth elliptic fields tightly, while sharp shocks need higher modes to limit ringing.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$E_{\mathrm{kept}}(k_{\max}) = \frac{\sum_{|k| \le k_{\max}} |\hat{u}_k|^2}{\sum_{k} |\hat{u}_k|^2}$$</div>
              <p>By Parseval's identity, truncated spectral energy equals squared $L^2$ error. Stacking nonlinear activations and local skips recovers high frequencies above $k_{\max}$ across layers.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$k_{\max}$`,
            short: 'Mode cutoff',
            desc: R`Highest retained Fourier frequency index per spatial axis inside a spectral convolution layer.`
          },
          {
            sym: R`$d_v$`,
            short: 'Channel width',
            desc: R`Number of latent feature channels carried through the hidden layers of an FNO.`
          }
        ]
      },

      /* 12 · Part II: FNO Architecture Stack */
      {
        id: 'fno-stack',
        partId: 'part-2',
        layout: 'split',
        labId: 'no-fno-stack',
        title: 'FNO architecture stack',
        plainTitle: 'FNO architecture stack',
        overviewHint: 'Lift P, L Spectral + Skip Layers, Project Q',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} u = Q \circ \mathcal{L}_L \circ \cdots \circ \mathcal{L}_1 \circ P(a, x) \\[5pt] \mathcal{L}_\ell(v) = \sigma\!\bigl(W_\ell v + \mathcal{K}_\ell v\bigr) \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Three stages:</strong> lifting $P$ expands $(a, x)$ to $d_v$ channels, $L$ blocks mix features, and projection $Q$ recovers $u(x)$.</li>
            <li><strong>Local skip $W_\ell$:</strong> adding a pointwise linear branch preserves non-periodic boundaries and fine high-frequency detail.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} v_0(x) &= P\bigl(a(x), x\bigr) \in \mathbb{R}^{d_v} \\[4pt] v_{\ell}(x) &= \mathrm{GELU}\!\left(W_\ell v_{\ell-1}(x) + \mathcal{F}^{-1}\bigl(R_\ell \cdot \mathcal{F}(v_{\ell-1})\bigr)(x)\right) \end{aligned}$$</div>
              <p>Standard 1D and 2D FNOs typically use $L = 4$ Fourier layers. The FFT branch captures long-range global physics while $W_\ell$ handles sharp local variations and boundary conditions.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$P, Q$`,
            short: 'Lift & projection maps',
            desc: R`Pointwise neural layers mapping input fields into $d_v$ latent channels and back to output $u(x)$.`
          },
          {
            sym: R`$L$`,
            short: 'Operator depth',
            desc: R`Number of stacked Fourier integral layers composing the full operator network.`
          },
          {
            sym: R`$W_\ell$`,
            short: 'Layer skip matrix',
            desc: R`Pointwise $d_v \times d_v$ channel transform running in parallel with the Fourier kernel at layer $\ell$.`
          }
        ]
      },

      /* 13 · Part III: Graph & Geometry FNO */
      {
        id: 'gno-geofno',
        partId: 'part-3',
        layout: 'split',
        labId: 'no-gno',
        title: 'Graph &amp; geometry FNO',
        plainTitle: 'Graph & geometry FNO',
        overviewHint: 'Geo-FNO Latent Deformation & Graph Message Passing',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \phi : D_{\mathrm{phys}} \to [0, 1]^d \quad (\text{Geo-FNO}) \\[5pt] \sum_{y \in B_r(x)} \kappa_\phi(x, y)\,v(y)\,w_y \quad (\text{GNO}) \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Geo-FNO deformation:</strong> learns a smooth coordinate map $\phi$ from curved airfoil meshes onto a uniform latent box for FFT.</li>
            <li><strong>Graph Neural Operator:</strong> integrates directly on unstructured point clouds by summing learned messages inside radius $B_r(x)$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$(\mathcal{K}_{\mathrm{GNO}} v)(x_i) = \frac{1}{|N(x_i)|}\sum_{x_j \in B_r(x_i)} \kappa_\phi\bigl(x_i, x_j, a(x_i), a(x_j)\bigr)\,v(x_j)$$</div>
              <p>GNO handles arbitrary point clouds and complex CAD boundaries directly, while Geo-FNO and GINO combine local graph encoding with fast global spectral layers on the latent grid.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\phi$`,
            short: 'Coordinate diffeomorphism',
            desc: R`Learned invertible deformation mapping irregular physical geometry onto a regular latent grid.`
          },
          {
            sym: R`$B_r(x)$`,
            short: 'Neighborhood ball',
            desc: R`Set of mesh nodes within physical cutoff radius $r$ around query node $x$ in GNO.`
          }
        ]
      },

      /* 14 · Part III: Physics-Informed PINO */
      {
        id: 'pino',
        partId: 'part-3',
        layout: 'split',
        labId: 'no-pino',
        title: 'Physics-informed PINO',
        plainTitle: 'Physics-informed PINO',
        overviewHint: 'Combining Data Loss & Governing PDE Residual',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\mathcal{L}(\theta) = \mathcal{L}_{\mathrm{data}}(\theta) + \lambda_{\mathrm{PDE}}\,\left\|\mathcal{N}\bigl(a, \mathcal{G}_\theta(a)\bigr)\right\|_{L^2(D)}^2$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Physics penalty:</strong> PINO evaluates exact PDE residuals on operator predictions using spectral or finite-difference derivatives.</li>
            <li><strong>Stronger generalization:</strong> enforcing $\mathcal{N}(a, u) = 0$ cuts error on scarce training sets and out-of-distribution inputs.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathcal{L}_{\mathrm{PDE}}(\theta) = \mathbb{E}_{a \sim \mu}\!\left[\left\|\mathcal{N}\bigl(a, \mathcal{G}_\theta(a)\bigr)\right\|_{L^2}^2 + \gamma\left\|\mathcal{B}\bigl(\mathcal{G}_\theta(a)\bigr)\right\|_{\partial D}^2\right]$$</div>
              <p>PINO can pre-train across a family of inputs and also fine-tune at test time on a single unseen instance $a_{\mathrm{test}}$ using only the governing PDE residual.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{N}(a, u)$`,
            short: 'PDE residual operator',
            desc: R`Governing differential equation residual vanishing when $u$ is an exact PDE solution for input $a$.`
          },
          {
            sym: R`$\lambda_{\mathrm{PDE}}$`,
            short: 'Physics loss weight',
            desc: R`Scalar balancing empirical data matching against governing PDE residual enforcement.`
          }
        ]
      },

      /* 15 · Part III: Wavelet & Laplace Ops */
      {
        id: 'wavelet-laplace',
        partId: 'part-3',
        layout: 'split',
        labId: 'no-wavelet',
        title: 'Wavelet &amp; Laplace ops',
        plainTitle: 'Wavelet & Laplace ops',
        overviewHint: 'Localized Multi-Scale Bases vs. Global Sines',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$(\mathcal{K}_{\mathrm{WNO}} v)(x) = \mathcal{W}^{-1}\!\Bigl(R_\phi \cdot \mathcal{W}(v)\Bigr)(x)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Wavelet localization:</strong> compactly supported wavelets isolate sharp shocks and spikes in both space and scale without global ringing.</li>
            <li><strong>Laplace poles:</strong> Laplace Neural Operators use damped exponential modes $e^{s_k t}$ to capture non-periodic transients cleanly.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\psi_{j, n}(x) = 2^{j/2}\,\psi(2^j x - n), \qquad \mathcal{L}\{v\}(s) = \int_0^\infty e^{-s t}\,v(t)\,dt$$</div>
              <p>Global Fourier modes spread discontinuity error across the entire domain (Gibbs phenomenon). Multi-resolution wavelets place extra coefficients directly at sharp jumps.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{W}, \mathcal{W}^{-1}$`,
            short: 'Wavelet transform pair',
            desc: R`Forward and inverse discrete wavelet transforms decomposing fields across location and scale.`
          },
          {
            sym: R`$\psi_{j, n}(x)$`,
            short: 'Wavelet basis atom',
            desc: R`Localized basis function dilated to scale level $j$ and shifted to spatial index $n$.`
          }
        ]
      },

      /* 16 · Part III: Aliasing & Super-Res */
      {
        id: 'aliasing',
        partId: 'part-3',
        layout: 'split',
        labId: 'no-aliasing',
        title: 'Aliasing &amp; super-res',
        plainTitle: 'Aliasing & super-res',
        overviewHint: 'Nonlinear Harmonics & CNO Bandlimited Filtering',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\sigma_{\mathrm{CNO}}(v) = \mathcal{D}_{s} \circ \mathcal{P}_{k \lt N/2} \circ \sigma \circ \mathcal{U}_{s}(v)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Nonlinear aliasing:</strong> applying $\sigma(v)$ on a discrete grid creates harmonics above $N/2$ that fold back onto low frequencies.</li>
            <li><strong>CNO anti-aliasing:</strong> upsampling by $s$, applying $\sigma$, and low-pass filtering preserves exact continuous operator equivalence.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$k_{\mathrm{alias}} = \bigl|N - m k_0\bigr| \quad \text{when } m k_0 \gt \frac{N}{2}$$</div>
              <p>Representation Equivalent Neural Operators (ReNO / CNO) treat every activation inside bandlimited function spaces so outputs stay consistent across coarse and fine resolutions.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{U}_s, \mathcal{D}_s$`,
            short: 'Up & down sampling',
            desc: R`Bandlimited sinc upsampling and anti-aliased downsampling operators with oversampling factor $s$.`
          },
          {
            sym: R`$k_{\mathrm{Nyq}}$`,
            short: 'Nyquist frequency',
            desc: R`Highest frequency $N/2$ uniquely representable on a uniform grid of $N$ points.`
          }
        ]
      },

      /* 17 · Part III: Choosing an Operator */
      {
        id: 'choose-op',
        partId: 'part-3',
        layout: 'split',
        labId: 'no-guide',
        title: 'Choosing an operator',
        plainTitle: 'Choosing an operator',
        overviewHint: 'Architecture Tradeoff Explorer Across Five Operators',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\text{Geometry} \;+\; \text{Data Budget} \;+\; \text{Smoothness} \;\longrightarrow\; \mathcal{G}_\theta$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Uniform smooth PDEs:</strong> FNO leads in speed and scaling, while PINO strengthens out-of-distribution accuracy when data is scarce.</li>
            <li><strong>Irregular meshes &amp; shocks:</strong> Geo-FNO, GNO, and DeepONet handle complex domains, while CNO and WNO resolve sharp fronts cleanly.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <p>Modern production surrogates often hybridize these blocks: GINO pairs a local GNO encoder/decoder for complex 3D CAD geometry with a global FNO backbone in latent space, trained with physics residuals.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathrm{FNO}, \mathrm{CNO}$`,
            short: 'Grid-based operators',
            desc: R`Fourier and Convolutional Neural Operators optimized for structured grids and super-resolution.`
          },
          {
            sym: R`$\mathrm{DeepONet}, \mathrm{GNO}$`,
            short: 'Mesh-free operators',
            desc: R`Branch-trunk and graph message-passing operators suited to scattered sensors and irregular domains.`
          }
        ]
      },

      /* 18 · Synthesis: References */
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References',
        plainTitle: 'References',
        lead: 'Foundational papers on neural operators, DeepONet, FNO, PINO, CNO, and universal operator approximation.',
        overviewHint: 'Six Canonical Papers',
        symbols: []
      }
    ],

    atlasGroups: [],

    allSymbols: [
      {
        sym: R`$a(x), u(x)$`,
        short: 'Input & solution fields',
        desc: R`Continuous input coefficient or initial state $a \in \mathcal{A}$ and PDE solution $u \in \mathcal{U}$.`,
        part: 'The Problem'
      },
      {
        sym: R`$\mathcal{G}^{\dagger}, \mathcal{G}_\theta$`,
        short: 'True & neural operators',
        desc: R`Exact PDE solution operator $\mathcal{G}^{\dagger}$ and its parameterized neural approximation $\mathcal{G}_\theta$.`,
        part: 'Part I · Operators'
      },
      {
        sym: R`$\mathcal{A}, \mathcal{U}$`,
        short: 'Function spaces',
        desc: R`Infinite-dimensional Banach spaces of input and output functions over domain $D$.`,
        part: 'Part I · Operators'
      },
      {
        sym: R`$\kappa_\phi(x, y)$`,
        short: 'Integral kernel',
        desc: R`Learnable continuous Green-like kernel coupling source point $y$ to target point $x$.`,
        part: 'Part I · Operators'
      },
      {
        sym: R`$b_k(a), t_k(y)$`,
        short: 'Branch & trunk outputs',
        desc: R`DeepONet sensor coefficients $b_k$ and continuous coordinate basis functions $t_k(y)$ summed over $k=1,\dots,p$.`,
        part: 'Part II · DeepONet & FNO'
      },
      {
        sym: R`$\mathcal{F}, \mathcal{F}^{-1}$`,
        short: 'FFT transform pair',
        desc: R`Forward and inverse Discrete Fourier Transforms enabling $\mathcal{O}(N \log N)$ global convolutions.`,
        part: 'Part II · DeepONet & FNO'
      },
      {
        sym: R`$R_\phi, k_{\max}$`,
        short: 'Spectral weights & cutoff',
        desc: R`Learnable complex Fourier multipliers retained for wave numbers $|k| \le k_{\max}$.`,
        part: 'Part II · DeepONet & FNO'
      },
      {
        sym: R`$P, W_\ell, Q$`,
        short: 'Lift, skip & project',
        desc: R`Pointwise channel lifting $P$, layer skip transform $W_\ell$, and output projection $Q$ in FNO.`,
        part: 'Part II · DeepONet & FNO'
      },
      {
        sym: R`$\phi, B_r(x)$`,
        short: 'Warp & graph ball',
        desc: R`Geo-FNO domain deformation $\phi$ and GNO local neighborhood ball $B_r(x)$ on irregular meshes.`,
        part: 'Part III · Variants'
      },
      {
        sym: R`$\mathcal{N}(a, u), \lambda_{\mathrm{PDE}}$`,
        short: 'PDE residual & weight',
        desc: R`Governing differential residual and balancing weight used in Physics-Informed Neural Operators.`,
        part: 'Part III · Variants'
      },
      {
        sym: R`$\mathcal{W}, \psi_{j,n}$`,
        short: 'Wavelet transform & atom',
        desc: R`Localized multi-scale wavelet transform capturing shocks and spatially sharp features.`,
        part: 'Part III · Variants'
      },
      {
        sym: R`$\mathcal{U}_s, \mathcal{D}_s, k_{\mathrm{Nyq}}$`,
        short: 'Anti-aliasing operators',
        desc: R`Bandlimited up/down-sampling preventing nonlinear harmonics above $N/2$ from folding back.`,
        part: 'Part III · Variants'
      }
    ],

    references: [
      {
        kind: 'Foundations',
        title: 'Neural Operator: Learning Maps Between Function Spaces With Applications to PDEs',
        citation: 'N. Kovachki, Z. Li, B. Liu, K. Azizzadenesheli, K. Bhattacharya, A. Stuart & A. Anandkumar, JMLR 24(89), 1–97 (2023).',
        url: 'https://arxiv.org/abs/2108.08481',
        linkLabel: 'arXiv'
      },
      {
        kind: 'FNO',
        title: 'Fourier Neural Operator for Parametric Partial Differential Equations',
        citation: 'Z. Li, N. Kovachki, K. Azizzadenesheli, B. Liu, K. Bhattacharya, A. Stuart & A. Anandkumar, ICLR (2021).',
        url: 'https://arxiv.org/abs/2010.08895',
        linkLabel: 'arXiv'
      },
      {
        kind: 'DeepONet',
        title: 'Learning nonlinear operators via DeepONet based on the universal approximation theorem of operators',
        citation: 'L. Lu, P. Jin, G. Pang, Z. Zhang & G. E. Karniadakis, Nature Machine Intelligence 3, 218–229 (2021).',
        url: 'https://doi.org/10.1038/s42256-021-00302-5',
        linkLabel: 'DOI'
      },
      {
        kind: 'PINO',
        title: 'Physics-Informed Neural Operator for Learning Partial Differential Equations',
        citation: 'Z. Li, H. Zheng, N. Kovachki, D. Jin, H. Chen, B. Liu, K. Azizzadenesheli & A. Anandkumar, ACM/IMS J. Data Sci. 1(3) (2024).',
        url: 'https://arxiv.org/abs/2111.03794',
        linkLabel: 'arXiv'
      },
      {
        kind: 'CNO',
        title: 'Convolutional Neural Operators for robust and accurate learning of PDEs',
        citation: 'B. Raonić, R. Molinaro, T. De Ryck, T. Rohner, F. Bartolucci, R. Alaifari, S. Mishra & E. de Bézenac, NeurIPS (2023).',
        url: 'https://arxiv.org/abs/2302.01178',
        linkLabel: 'arXiv'
      },
      {
        kind: 'Approximation Theory',
        title: 'Universal approximation to nonlinear operators by neural networks with arbitrary activation functions and its application to dynamical systems',
        citation: 'T. Chen & H. Chen, IEEE Transactions on Neural Networks 6(4), 911–917 (1995).',
        url: 'https://doi.org/10.1109/72.392253',
        linkLabel: 'DOI'
      }
    ]
  };
})();
