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
      signoffHeading: 'From grids to function spaces.',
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{G}^{\dagger}$</span> true solution operator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a(x)$</span> input field on $D$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u(x)$</span> PDE solution</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{L}_a, f$</span> PDE operator &amp; forcing</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>The bottleneck:</strong> classical solvers re-assemble and solve $\mathcal{L}_a(u) = f$ from scratch for every new input field $a(x)$.</li>
            <li><strong>The operator goal:</strong> train one shared surrogate $\mathcal{G}_\theta$ that maps any new $a(x)$ to $u(x)$ in milliseconds, motivating the four-part roadmap next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Darcy flow: } &-\frac{d}{dx}\!\left(a(x)\frac{du}{dx}\right) = f(x), \quad u(0) = u(1) = 0 \\[4pt] \text{Burgers PDE: } &\partial_t u + u\,\partial_x u = \nu\,\partial_{xx} u, \quad u(\cdot, 0) = a \end{aligned}$$</div>
              <p>For time-dependent equations such as Burgers with kinematic viscosity $\nu$, the operator maps the initial state $a$ to the solution $u(\cdot, T)$ at final time $T$. Design sweeps, inverse problems, and uncertainty quantification require $M$ repeated solves, so a trained operator $\mathcal{G}_\theta$ amortizes its upfront training cost across queries.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{G}^{\dagger}$`,
            short: 'True solution operator',
            desc: R`Exact infinite-dimensional map sending each input function $a \in \mathcal{A}$ to its PDE solution $u \in \mathcal{U}$.`
          },
          {
            sym: R`$\mathcal{G}_\theta$`,
            short: 'Neural operator surrogate',
            desc: R`Learned approximation to $\mathcal{G}^{\dagger}$ parameterized by finite network weights $\theta$.`
          },
          {
            sym: R`$a(x)$`,
            short: 'Input function',
            desc: R`Varying PDE coefficient field, forcing profile, or initial condition defined at coordinate $x \in D$.`
          },
          {
            sym: R`$u(x)$`,
            short: 'PDE solution',
            desc: R`Corresponding continuous physical solution field satisfying the governing PDE on domain $D$.`
          },
          {
            sym: R`$\mathcal{L}_a, f$`,
            short: 'PDE operator & source',
            desc: R`Differential operator $\mathcal{L}_a$ parameterized by $a$ and right-hand-side forcing function $f(x)$.`
          },
          {
            sym: R`$\nu, t, T, M$`,
            short: 'Viscosity, time & queries',
            desc: R`Kinematic viscosity $\nu$, time coordinate $t$, evaluation horizon $T$, and total PDE query count $M$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$f_\theta$</span> fixed-grid network</span>
              <span class="eq-key-item"><span class="eq-key-sym">$N$</span> grid point count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{G}_\theta$</span> neural operator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{A}(D), \mathcal{U}(D)$</span> function spaces on $D$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Fixed-grid networks:</strong> standard MLPs and CNNs tie weights to pixel indices, so refining resolution $N$ shrinks their physical stencil.</li>
            <li><strong>Neural operators:</strong> parameters act on continuous functions over domain $D$, preserving physical support across meshes before training on paired fields.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{CNN stencil width: } &L_{\mathrm{CNN}}(N) = \frac{k - 1}{N} \xrightarrow{N \to \infty} 0 \\[4pt] \text{Operator integral: } &(\mathcal{K}v)(x) = \int_{D} \kappa(x, y)\,v(y)\,dy \end{aligned}$$</div>
              <p>A discrete convolution with $k$ taps spans physical distance $L_{\mathrm{CNN}}(N) = (k-1)h$, which collapses as grid spacing $h = 1/N$ decreases. Weighting a continuous kernel $\kappa(x, y)$ by quadrature measure $dy \approx h$ preserves the integral operator $\mathcal{K}$ acting on $v$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$f_\theta$`,
            short: 'Fixed-grid network',
            desc: R`Standard finite-dimensional neural network mapping vectors in $\mathbb{R}^N$ to $\mathbb{R}^N$ with weights $\theta$.`
          },
          {
            sym: R`$\mathcal{G}_\theta$`,
            short: 'Neural operator',
            desc: R`Parameterized map between function spaces with learnable weights $\theta$ independent of mesh size.`
          },
          {
            sym: R`$\mathcal{A}(D), \mathcal{U}(D)$`,
            short: 'Banach function spaces',
            desc: R`Infinite-dimensional input and output spaces of functions defined over physical domain $D$.`
          },
          {
            sym: R`$N, h$`,
            short: 'Resolution & spacing',
            desc: R`Number of discrete sample points $N$ and uniform mesh spacing $h = 1/N$ on a unit domain.`
          },
          {
            sym: R`$k, L_{\mathrm{CNN}}$`,
            short: 'Stencil taps & width',
            desc: R`Discrete convolution tap count $k$ and its physical receptive span $L_{\mathrm{CNN}}(N) = (k-1)/N$.`
          },
          {
            sym: R`$\mathcal{K}, \kappa(x,y), v$`,
            short: 'Integral operator & kernel',
            desc: R`Continuous integral operator $\mathcal{K}$ integrating kernel $\kappa(x, y)$ against function $v(y)$ over $y \in D$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\theta$</span> operator weights</span>
              <span class="eq-key-item"><span class="eq-key-sym">$M$</span> training pair count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$(a^{(j)}, u^{(j)})$</span> sample pair $j$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\|\cdot\|_{L^2(D)}$</span> function norm on $D$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Paired dataset:</strong> generate $M$ function pairs $(a^{(j)}, u^{(j)})$ by solving the PDE on inputs sampled from measure $a^{(j)} \sim \mu$.</li>
            <li><strong>Relative $L^2$ loss:</strong> normalizing by $\|u^{(j)}\|_{L^2(D)}$ balances small and large fields consistently across meshes, enabling zero-shot grid transfer next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\|v\|_{L^2(D)} = \left(\int_D |v(x)|^2\,dx\right)^{1/2} \approx \left(\sum_{i=1}^{N} w_i\,|v(x_i)|^2\right)^{1/2}$$</div>
              <p>Quadrature weights $w_i$ at sample nodes $x_i$ ($i = 1, \dots, N$) approximate the continuous $L^2(D)$ norm of any field $v$ consistently across uniform or irregular meshes. Low-frequency modes typically converge earlier than sharp high-frequency modes.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\theta$`,
            short: 'Learnable parameters',
            desc: R`Trainable weights of the neural operator $\mathcal{G}_\theta$ optimized to minimize empirical error.`
          },
          {
            sym: R`$M, j$`,
            short: 'Dataset size & index',
            desc: R`Total number $M$ of training function pairs indexed by $j = 1, \dots, M$.`
          },
          {
            sym: R`$(a^{(j)}, u^{(j)})$`,
            short: 'Function pair $j$',
            desc: R`Sampled input field $a^{(j)} \sim \mu$ and its corresponding exact PDE solution $u^{(j)} = \mathcal{G}^{\dagger}(a^{(j)})$.`
          },
          {
            sym: R`$\mu$`,
            short: 'Input measure',
            desc: R`Probability distribution over input functions $a \in \mathcal{A}$ sampled to build the dataset.`
          },
          {
            sym: R`$\|\cdot\|_{L^2(D)}$`,
            short: 'Function L2 norm',
            desc: R`Root-mean-square integral norm over domain $D$ measuring continuous field mismatch.`
          },
          {
            sym: R`$x_i, w_i, N$`,
            short: 'Quadrature nodes & weights',
            desc: R`Discrete mesh coordinates $x_i$ and integration weights $w_i$ ($i = 1, \dots, N$) approximating the $L^2$ integral of $v$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$N$</span> evaluation grid size</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a_N$</span> $N$-point sampled input</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{G}_\theta^{(N)}$</span> discrete operator pass</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{G}_\theta(a)$</span> continuous limit</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Discretization convergence:</strong> as grid size $N$ increases, discrete evaluations $\mathcal{G}_\theta^{(N)}(a_N)$ converge to one continuous operator $\mathcal{G}_\theta(a)$.</li>
            <li><strong>Zero-shot super-resolution:</strong> train once on coarse $N_{\mathrm{train}} = 16$ meshes and infer on $N_{\mathrm{test}} = 128$ grids, made possible by the integral layers next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\dim(\theta) \text{ is independent of mesh size } N$$</div>
              <p>Because learned weights $\theta$ parameterize continuous integral kernels, Fourier modes, or trunk networks, the exact same parameter tensor evaluates cleanly on any resolution $N_{\mathrm{test}}$ at inference time.</p>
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
            sym: R`$a_N, a$`,
            short: 'Discrete & continuous input',
            desc: R`Input function $a$ and its discrete sample vector $a_N$ on an $N$-point grid over domain $D$.`
          },
          {
            sym: R`$\theta$`,
            short: 'Mesh-free parameters',
            desc: R`Fixed-dimensional weight tensor whose size does not depend on discretization $N$.`
          },
          {
            sym: R`$N_{\mathrm{train}}, N_{\mathrm{test}}$`,
            short: 'Train & test grid sizes',
            desc: R`Coarse training resolution and finer inference resolution used to evaluate zero-shot super-resolution.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$v_\ell, v_{\ell+1}$</span> layer $\ell$ &amp; $\ell{+}1$ fields</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\sigma$</span> pointwise activation</span>
              <span class="eq-key-item"><span class="eq-key-sym">$W$</span> local linear map</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\kappa_\phi(x,y)$</span> learned kernel</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Green's function analogy:</strong> linear PDE solutions integrate globally as $u(x) = \int_D G(x, y)\,f(y)\,dy$, so neural layers learn $\kappa_\phi(x, y)$ over $y \in D$.</li>
            <li><strong>Global coupling &amp; cost:</strong> every point $x$ aggregates the full domain in one layer, while direct $\mathcal{O}(N^2)$ quadrature motivates the fast bases in Part II.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$G(x, y) = \min(x, y)\,\bigl(1 - \max(x, y)\bigr) \quad \text{for } -u'' = f, \; u(0)=u(1)=0$$</div>
              <p>Here $G(x, y)$ is the exact Dirichlet Green's function for the 1D Poisson problem on $D = [0, 1]$. Stacking multiple nonlinear integral layers generalizes linear Green's functions to nonlinear PDE operators, while avoiding $\mathcal{O}(N^2)$ summation requires structured factorizations or spectral transforms in Part II.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$v_\ell, v_{\ell+1}$`,
            short: 'Latent layer fields',
            desc: R`Continuous hidden feature functions entering and leaving integral layer index $\ell$.`
          },
          {
            sym: R`$\kappa_\phi(x, y)$`,
            short: 'Integral kernel',
            desc: R`Learnable continuous kernel parameterized by $\phi$ coupling source point $y \in D$ to target point $x \in D$.`
          },
          {
            sym: R`$W$`,
            short: 'Local linear skip',
            desc: R`Pointwise channel transformation matrix acting locally at each spatial coordinate $x$.`
          },
          {
            sym: R`$\sigma$`,
            short: 'Nonlinear activation',
            desc: R`Pointwise activation function such as GELU or ReLU applied after summing local and integral paths.`
          },
          {
            sym: R`$G(x, y), f(y)$`,
            short: 'Green function & forcing',
            desc: R`Analytical linear PDE Green's function $G(x, y)$ integrating forcing field $f(y)$ over domain $D$.`
          },
          {
            sym: R`$N, \mathcal{O}(N^2)$`,
            short: 'Grid size & direct cost',
            desc: R`Number of mesh points $N$ and quadratic complexity $\mathcal{O}(N^2)$ of evaluating a dense integral directly.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$b_k$</span> branch coefficient $k$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$x_1,\dots,x_m$</span> $m$ input sensors</span>
              <span class="eq-key-item"><span class="eq-key-sym">$t_k(y)$</span> trunk basis at $y$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$p, b_0$</span> latent width &amp; bias</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Branch &amp; trunk split:</strong> the branch encodes $m$ sensor values of $a$ into $p$ weights $b_k$, while the trunk evaluates basis shapes $t_k(y)$ at any query $y \in D$.</li>
            <li><strong>Mesh-free queries:</strong> decoupling input encoding from coordinate evaluation supports unstructured points and underlies the universal theorem next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{b}(a) \in \mathbb{R}^{p}, \qquad \mathbf{t}(y) \in \mathbb{R}^{p}, \qquad u(y) = \langle \mathbf{b}(a), \mathbf{t}(y) \rangle + b_0$$</div>
              <p>Here $\langle \cdot, \cdot \rangle$ denotes the Euclidean inner product in $\mathbb{R}^p$ between the branch vector $\mathbf{b}(a)$ and trunk vector $\mathbf{t}(y)$. Separating input encoding from coordinate evaluation allows querying $u(y)$ on arbitrary unstructured points, irregular domains, or sparse experimental sensor locations.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{G}_\theta(a)(y)$`,
            short: 'Predicted output at $y$',
            desc: R`DeepONet approximation to the solution $u(y)$ evaluated at continuous query coordinate $y \in D$.`
          },
          {
            sym: R`$b_k, \mathbf{b}(a)$`,
            short: 'Branch output',
            desc: R`Coefficient $k$ (and vector $\mathbf{b} \in \mathbb{R}^p$) computed by the branch network from sensor values $a(x_1), \dots, a(x_m)$.`
          },
          {
            sym: R`$t_k(y), \mathbf{t}(y)$`,
            short: 'Trunk basis',
            desc: R`Continuous basis function $k$ (and vector $\mathbf{t} \in \mathbb{R}^p$) evaluated by the trunk network at coordinate $y$.`
          },
          {
            sym: R`$x_1, \dots, x_m, m$`,
            short: 'Sensor locations & count',
            desc: R`Set of $m$ fixed spatial coordinates sampling the input function $a$ for the branch network.`
          },
          {
            sym: R`$p, k, b_0$`,
            short: 'Width, mode index & bias',
            desc: R`Latent inner-product width $p$, summation index $k = 1, \dots, p$, and learnable scalar bias $b_0$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$K \subset \mathcal{A}$</span> compact input family</span>
              <span class="eq-key-item"><span class="eq-key-sym">$y \in D$</span> query coordinate</span>
              <span class="eq-key-item"><span class="eq-key-sym">$p$</span> latent basis width</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\varepsilon$</span> target error tolerance</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Chen &amp; Chen (1995):</strong> a finite branch-trunk inner product approximates any continuous nonlinear operator $\mathcal{G}^{\dagger}$ uniformly on compact $K \times D$.</li>
            <li><strong>Basis width $p$:</strong> enlarging $p$ drives worst-case error below $\varepsilon$, while dense grid evaluations motivate fast FFT kernels next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$b_k(a) = \sum_{i=1}^{n} c_{ki}\,\sigma\!\left(\sum_{j=1}^{m} \xi_{kij} a(x_j) + \theta_{ki}\right), \quad t_k(y) = \sigma(\mathbf{w}_k \cdot y + \zeta_k)$$</div>
              <p>With $n$ branch neurons, $m$ sensors $x_j$, non-polynomial activation $\sigma$, branch parameters $(c_{ki}, \xi_{kij}, \theta_{ki})$, and trunk parameters $(\mathbf{w}_k, \zeta_k)$, smooth operators decay rapidly at small $p$, while steep fronts require larger latent width $p$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$K \subset \mathcal{A}$`,
            short: 'Compact input family',
            desc: R`Bounded, regular set of input functions over which worst-case operator error is controlled.`
          },
          {
            sym: R`$\sup, y \in D$`,
            short: 'Supremum & domain',
            desc: R`Worst-case error taken over all input functions $a \in K$ and query points $y$ in compact domain $D$.`
          },
          {
            sym: R`$\mathcal{G}^{\dagger}, b_k, t_k$`,
            short: 'Operator, branch & trunk',
            desc: R`Continuous target operator $\mathcal{G}^{\dagger}$ approximated by $p$ branch coefficients $b_k(a)$ and trunk modes $t_k(y)$.`
          },
          {
            sym: R`$\varepsilon, p$`,
            short: 'Tolerance & basis width',
            desc: R`Arbitrary positive accuracy threshold $\varepsilon$ achieved for sufficiently large latent width $p$.`
          },
          {
            sym: R`$n, m, \sigma$`,
            short: 'Neurons, sensors & activation',
            desc: R`Branch hidden neuron count $n$, sensor count $m$ at locations $x_j$, and non-polynomial activation $\sigma$.`
          },
          {
            sym: R`$c_{ki}, \xi_{kij}, \theta_{ki}, \mathbf{w}_k, \zeta_k$`,
            short: 'Branch & trunk parameters',
            desc: R`Real network weights and biases defining the single-hidden-layer branch and trunk expansions.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{K}$</span> spectral kernel layer</span>
              <span class="eq-key-item"><span class="eq-key-sym">$v(x)$</span> hidden feature field</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{F}, \mathcal{F}^{-1}$</span> FFT &amp; inverse FFT</span>
              <span class="eq-key-item"><span class="eq-key-sym">$R_\phi$</span> spectral weight tensor</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Convolution theorem:</strong> a translation-invariant kernel $\kappa(x - y)$ reduces to pointwise multiplication by $R_\phi$ in Fourier space.</li>
            <li><strong>Fast global mixing:</strong> the FFT lowers each global layer from $\mathcal{O}(N^2)$ to $\mathcal{O}(N \log N)$, with mode truncation next keeping $R_\phi$ grid-independent.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \mathcal{F}(v)_k &= \sum_{n=0}^{N-1} v(x_n)\,e^{-i 2\pi k n / N} \\[4pt] \bigl(R_\phi \cdot \mathcal{F}(v)\bigr)_{k, c} &= \sum_{j=1}^{d_v} R_{k, c, j}\,\mathcal{F}(v)_{k, j} \end{aligned}$$</div>
              <p>Here $n = 0, \dots, N-1$ indexes uniform grid nodes $x_n$ and $i = \sqrt{-1}$. For each retained wave number $k$, $R_k \in \mathbb{C}^{d_v \times d_v}$ mixes input channel $j$ into output channel $c$ globally across the domain.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{K}, v(x)$`,
            short: 'Spectral layer & field',
            desc: R`Fourier integral operator $\mathcal{K}$ acting on a $d_v$-channel hidden function $v(x)$.`
          },
          {
            sym: R`$\mathcal{F}, \mathcal{F}^{-1}$`,
            short: 'Fourier transform pair',
            desc: R`Forward and inverse Discrete Fourier Transforms computed in $\mathcal{O}(N \log N)$ via FFT.`
          },
          {
            sym: R`$R_\phi, R_{k,c,j}$`,
            short: 'Spectral weight tensor',
            desc: R`Learnable complex channel-mixing weights indexed by wave number $k$ and channel indices $c, j \in \{1, \dots, d_v\}$.`
          },
          {
            sym: R`$k, n, x_n, N$`,
            short: 'Wave number & grid nodes',
            desc: R`Integer spatial frequency index $k$, grid index $n$, uniform sample coordinates $x_n$, and grid size $N$.`
          },
          {
            sym: R`$d_v, \kappa(x-y)$`,
            short: 'Channel width & kernel',
            desc: R`Hidden channel dimension $d_v$ and translation-invariant spatial kernel $\kappa(x - y)$ whose spectrum is $R_\phi$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$R_k$</span> mode-$k$ weight matrix</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k_{\max}$</span> retained mode cutoff</span>
              <span class="eq-key-item"><span class="eq-key-sym">$d_v$</span> hidden channel width</span>
              <span class="eq-key-item"><span class="eq-key-sym">$|\theta_{\mathrm{spec}}|$</span> real parameter count</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Fixed parameter budget:</strong> zeroing modes $|k| \gt k_{\max}$ fixes the spectral weights at $2 k_{\max} d_v^2$ real scalars, completely independent of grid size $N$.</li>
            <li><strong>Smoothness tradeoff:</strong> small $k_{\max}$ fits smooth elliptic solutions compactly, while sharp fronts need higher modes plus the local skip path stacked next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$E_{\mathrm{kept}}(k_{\max}) = \frac{\sum_{|k| \le k_{\max}} |\hat{u}_k|^2}{\sum_{k} |\hat{u}_k|^2}$$</div>
              <p>For real-valued fields, conjugate symmetry ($R_{-k} = \overline{R_k}$) means storing $k_{\max}$ complex $d_v \times d_v$ mode matrices requires $2 k_{\max} d_v^2$ real parameters. By Parseval's identity, the discarded fraction $1 - E_{\mathrm{kept}}(k_{\max})$ equals the relative squared $L^2$ truncation error of Fourier coefficients $\hat{u}_k$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$R_k, k$`,
            short: 'Mode matrix & index',
            desc: R`Complex $d_v \times d_v$ spectral multiplier $R_k$ at integer spatial frequency index $k$.`
          },
          {
            sym: R`$k_{\max}$`,
            short: 'Mode cutoff',
            desc: R`Highest retained Fourier frequency index per spatial axis inside a spectral convolution layer.`
          },
          {
            sym: R`$d_v$`,
            short: 'Channel width',
            desc: R`Number of latent feature channels carried through the hidden layers of an FNO.`
          },
          {
            sym: R`$|\theta_{\mathrm{spec}}|$`,
            short: 'Spectral parameter count',
            desc: R`Total real scalar count $2 k_{\max} d_v^2$ for $k_{\max}$ complex $d_v \times d_v$ rFFT mode matrices.`
          },
          {
            sym: R`$E_{\mathrm{kept}}, \hat{u}_k$`,
            short: 'Retained energy & modes',
            desc: R`Fraction $E_{\mathrm{kept}}(k_{\max})$ of total squared spectral energy captured by Fourier coefficients $\hat{u}_k$ with $|k| \le k_{\max}$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$P, Q$</span> lift &amp; projection maps</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{L}_1,\dots,\mathcal{L}_L$</span> $L$ Fourier blocks</span>
              <span class="eq-key-item"><span class="eq-key-sym">$W_\ell$</span> pointwise skip map</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{K}_\ell, \sigma$</span> FFT kernel &amp; activation</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Three stages:</strong> lifting $P$ maps $(a(x), x)$ into $d_v$ channels, $L$ blocks $\mathcal{L}_\ell$ mix features globally, and projection $Q$ recovers $u(x)$.</li>
            <li><strong>Local skip $W_\ell$:</strong> pairing pointwise $W_\ell$ with $\mathcal{K}_\ell$ restores non-periodic boundaries and fine detail, while curved meshes motivate Part III next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} v_0(x) &= P\bigl(a(x), x\bigr) \in \mathbb{R}^{d_v} \\[4pt] v_{\ell}(x) &= \mathrm{GELU}\!\left(W_\ell v_{\ell-1}(x) + \mathcal{F}^{-1}\bigl(R_\ell \cdot \mathcal{F}(v_{\ell-1})\bigr)(x)\right) \end{aligned}$$</div>
              <p>Standard 1D and 2D FNOs commonly stack $L = 4$ blocks with activation $\sigma = \mathrm{GELU}$ and spectral weights $R_\ell$. The FFT branch captures long-range global physics while $W_\ell$ preserves sharp local variations and boundary conditions across latent states $v_0, \dots, v_L$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$P, Q$`,
            short: 'Lift & projection maps',
            desc: R`Pointwise neural layers lifting $(a(x), x)$ into $d_v$ latent channels and projecting $v_L$ back to $u(x)$.`
          },
          {
            sym: R`$\mathcal{L}_\ell, L$`,
            short: 'Fourier block & depth',
            desc: R`Layer $\ell$ operator block ($\ell = 1, \dots, L$) stacked $L$ times to compose the full FNO.`
          },
          {
            sym: R`$W_\ell, \mathcal{K}_\ell$`,
            short: 'Skip & spectral paths',
            desc: R`Pointwise $d_v \times d_v$ linear skip matrix $W_\ell$ paired with truncated FFT kernel $\mathcal{K}_\ell$ using weights $R_\ell$.`
          },
          {
            sym: R`$v, v_0, v_\ell$`,
            short: 'Hidden feature fields',
            desc: R`Intermediate $d_v$-channel functions propagating from lifted state $v_0$ through layers $\ell = 1, \dots, L$.`
          },
          {
            sym: R`$\sigma, \mathrm{GELU}$`,
            short: 'Pointwise activation',
            desc: R`Smooth nonlinear activation applied pointwise after summing local skip and spectral outputs.`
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
            <div class="eq-math">$$\begin{gathered} \phi : D_{\mathrm{phys}} \to [0, 1]^d \quad (\text{Geo-FNO}) \\[5pt] \sum_{y \in B_r(x)} \kappa_\theta(x, y)\,v(y)\,w_y \quad (\text{GNO}) \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\phi$</span> learned coordinate warp</span>
              <span class="eq-key-item"><span class="eq-key-sym">$D_{\mathrm{phys}}, [0,1]^d$</span> physical &amp; latent boxes</span>
              <span class="eq-key-item"><span class="eq-key-sym">$B_r(x)$</span> radius-$r$ neighbor ball</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\kappa_\theta, w_y$</span> edge kernel &amp; weight</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Geo-FNO deformation:</strong> standard FFTs require regular grids, so Geo-FNO learns a smooth map $\phi$ from curved domains $D_{\mathrm{phys}}$ onto $[0, 1]^d$.</li>
            <li><strong>Graph Neural Operator:</strong> GNO integrates directly on point clouds inside radius $B_r(x)$, while scarce training data motivates physics penalties next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$(\mathcal{K}_{\mathrm{GNO}} v)(x_i) = \frac{1}{|N(x_i)|}\sum_{x_j \in B_r(x_i)} \kappa_\theta\bigl(x_i, x_j, a(x_i), a(x_j)\bigr)\,v(x_j)$$</div>
              <p>Here $N(x_i) = \{x_j \in B_r(x_i)\}$ is the neighbor set around node $x_i$ with uniform quadrature weight $w_y = 1/|N(x_i)|$. GNO handles arbitrary point clouds and complex CAD boundaries directly, while Geo-FNO and GINO combine local graph encoding with fast spectral layers on the $d$-dimensional latent box.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\phi$`,
            short: 'Coordinate diffeomorphism',
            desc: R`Learned invertible deformation mapping irregular physical geometry $D_{\mathrm{phys}}$ onto the uniform latent box $[0, 1]^d$.`
          },
          {
            sym: R`$D_{\mathrm{phys}}, d$`,
            short: 'Physical domain & dim',
            desc: R`Curved or irregular spatial domain $D_{\mathrm{phys}}$ in $d$ spatial dimensions.`
          },
          {
            sym: R`$B_r(x), r, N(x_i)$`,
            short: 'Neighborhood ball & set',
            desc: R`Set $N(x_i)$ of mesh nodes $x_j$ within physical cutoff radius $r$ around query node $x_i$ in GNO.`
          },
          {
            sym: R`$\kappa_\theta, v, w_y$`,
            short: 'Edge kernel, field & weight',
            desc: R`Learnable message kernel $\kappa_\theta$ weighted by local quadrature measure $w_y$ (or $1/|N(x_i)|$) acting on node feature $v(y)$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{L}_{\mathrm{data}}$</span> supervised data loss</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\lambda_{\mathrm{PDE}}$</span> physics penalty weight</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{N}(a, u)$</span> PDE residual operator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{G}_\theta(a)$</span> operator prediction</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Physics penalty:</strong> PINO evaluates governing residuals $\mathcal{N}(a, \mathcal{G}_\theta(a))$ directly using spectral or finite-difference derivatives.</li>
            <li><strong>Stronger generalization:</strong> enforcing $\mathcal{N}(a, u) = 0$ cuts error on scarce datasets and OOD inputs, while localized shocks motivate wavelets next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathcal{L}_{\mathrm{PDE}}(\theta) = \mathbb{E}_{a \sim \mu}\!\left[\left\|\mathcal{N}\bigl(a, \mathcal{G}_\theta(a)\bigr)\right\|_{L^2(D)}^2 + \gamma\left\|\mathcal{B}\bigl(\mathcal{G}_\theta(a)\bigr)\right\|_{L^2(\partial D)}^2\right]$$</div>
              <p>Averaging over input distribution $\mu$ with boundary operator $\mathcal{B}$ weighted by $\gamma$ on boundary $\partial D$ lets PINO pre-train across an entire family and also fine-tune at test time on a single unseen input $a_{\mathrm{test}}$ using only the governing PDE residual.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{L}(\theta), \mathcal{L}_{\mathrm{data}}$`,
            short: 'Total & data objectives',
            desc: R`Combined PINO training loss $\mathcal{L}(\theta)$ summing supervised data mismatch $\mathcal{L}_{\mathrm{data}}(\theta)$ and physics residual.`
          },
          {
            sym: R`$\mathcal{N}(a, u)$`,
            short: 'PDE residual operator',
            desc: R`Governing differential equation residual vanishing when $u = \mathcal{G}_\theta(a)$ is an exact solution for input $a$.`
          },
          {
            sym: R`$\lambda_{\mathrm{PDE}}$`,
            short: 'Physics loss weight',
            desc: R`Non-negative scalar balancing empirical data matching against governing PDE residual enforcement.`
          },
          {
            sym: R`$\mathcal{B}, \gamma, \partial D$`,
            short: 'Boundary residual & weight',
            desc: R`Boundary condition operator $\mathcal{B}$ enforced on domain boundary $\partial D$ with scalar weight $\gamma$.`
          },
          {
            sym: R`$\mathbb{E}_{a \sim \mu}, a_{\mathrm{test}}$`,
            short: 'Expectation & test input',
            desc: R`Expectation over input measure $\mu$ during training and a single unseen instance $a_{\mathrm{test}}$ for test-time tuning.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{K}_{\mathrm{WNO}}$</span> wavelet integral layer</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{W}, \mathcal{W}^{-1}$</span> wavelet transform pair</span>
              <span class="eq-key-item"><span class="eq-key-sym">$R_\phi$</span> wavelet-space weights</span>
              <span class="eq-key-item"><span class="eq-key-sym">$v(x)$</span> hidden feature field</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Wavelet localization:</strong> compactly supported atoms isolate shocks and spikes in both space and scale without global Gibbs ringing.</li>
            <li><strong>Laplace poles:</strong> Laplace Neural Operators use damped modes $e^{s_k t}$ for non-periodic transients, before Slide 16 tackles nonlinear aliasing.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\psi_{j, n}(x) = 2^{j/2}\,\psi(2^j x - n), \qquad \mathcal{L}\{v\}(s) = \int_0^\infty e^{-s t}\,v(t)\,dt$$</div>
              <p>Global Fourier modes spread discontinuity error across the full domain (Gibbs phenomenon). Multi-resolution wavelets generated from mother wavelet $\psi$ at scale $j$ and shift $n$ concentrate capacity at sharp jumps, while the Laplace transform at complex frequencies $s$ (with damped poles $s_k$) captures decaying time transients $v(t)$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{K}_{\mathrm{WNO}}, R_\phi$`,
            short: 'Wavelet layer & weights',
            desc: R`Wavelet Neural Operator integral kernel multiplying wavelet coefficients by learnable weights $R_\phi$.`
          },
          {
            sym: R`$\mathcal{W}, \mathcal{W}^{-1}$`,
            short: 'Wavelet transform pair',
            desc: R`Forward and inverse discrete wavelet transforms decomposing field $v(x)$ across location and scale.`
          },
          {
            sym: R`$\psi_{j, n}(x), \psi, j, n$`,
            short: 'Wavelet atom, scale & shift',
            desc: R`Localized basis atom dilated from mother wavelet $\psi$ to scale level $j$ and shifted by integer $n$.`
          },
          {
            sym: R`$\mathcal{L}\{v\}(s), s, s_k, t$`,
            short: 'Laplace transform & poles',
            desc: R`Unilateral Laplace transform over time $t \ge 0$ at complex frequency $s$, with learned damped poles $s_k$ ($\operatorname{Re}(s_k) \lt 0$).`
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
            <div class="eq-math">$$\sigma_{\mathrm{CNO}}(v) = \mathcal{D}_{s} \circ \mathcal{P}_{|k| \lt N/2} \circ \sigma \circ \mathcal{U}_{s}(v)$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{U}_s, \mathcal{D}_s$</span> $s\times$ up/down-sampling</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\sigma$</span> pointwise activation</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{P}_{|k| \lt N/2}$</span> Nyquist low-pass filter</span>
              <span class="eq-key-item"><span class="eq-key-sym">$N/2$</span> Nyquist cutoff $k_{\mathrm{Nyq}}$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Nonlinear aliasing:</strong> applying $\sigma(v)$ directly on an $N$-point grid creates harmonics above $k_{\mathrm{Nyq}} = N/2$ that fold back onto low modes.</li>
            <li><strong>CNO anti-aliasing:</strong> upsampling by $s$, activating, and filtering restores exact continuous equivalence, preparing our full architecture comparison next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$k_{\mathrm{alias}} = \bigl|N - m k_0\bigr| \quad \text{for } \frac{N}{2} \lt m k_0 \lt \frac{3N}{2}$$</div>
              <p>When nonlinearity $\sigma$ generates the $m$-th harmonic of base wave number $k_0$ above $k_{\mathrm{Nyq}} = N/2$, discrete sampling folds that energy to $k_{\mathrm{alias}}$. Convolutional Neural Operators (CNO / ReNO) execute every activation $\sigma_{\mathrm{CNO}}$ inside bandlimited spaces so outputs stay consistent across coarse and fine meshes.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\sigma_{\mathrm{CNO}}, \sigma, v$`,
            short: 'Anti-aliased activation',
            desc: R`Representation-equivalent activation $\sigma_{\mathrm{CNO}}$ wrapping pointwise nonlinearity $\sigma$ on bandlimited field $v$.`
          },
          {
            sym: R`$\mathcal{U}_s, \mathcal{D}_s, s$`,
            short: 'Up/down-sampling & factor',
            desc: R`Bandlimited sinc upsampling $\mathcal{U}_s$ and downsampling $\mathcal{D}_s$ with oversampling factor $s$ (typically $s = 2$).`
          },
          {
            sym: R`$\mathcal{P}_{|k| \lt N/2}$`,
            short: 'Bandlimiting projection',
            desc: R`Ideal low-pass spectral filter zeroing all wave numbers $|k| \ge N/2$ before downsampling.`
          },
          {
            sym: R`$k_{\mathrm{Nyq}}, N$`,
            short: 'Nyquist frequency & grid',
            desc: R`Highest frequency $k_{\mathrm{Nyq}} = N/2$ uniquely represented on a uniform $N$-point grid.`
          },
          {
            sym: R`$k_{\mathrm{alias}}, m, k_0$`,
            short: 'Aliased mode & harmonic',
            desc: R`Folded frequency $k_{\mathrm{alias}}$ produced when the $m$-th nonlinear harmonic of base mode $k_0$ exceeds $N/2$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{G}_\theta$</span> selected neural operator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{FNO}, \mathrm{PINO}$</span> spectral &amp; physics-guided</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{DeepONet}, \mathrm{GNO}$</span> mesh-free &amp; graph</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{CNO}, \mathrm{WNO}$</span> alias-free &amp; localized</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Uniform smooth PDEs:</strong> FNO leads in speed and scaling, while PINO strengthens out-of-distribution accuracy when paired data is scarce.</li>
            <li><strong>Irregular meshes &amp; shocks:</strong> Geo-FNO, GNO, and DeepONet handle complex domains, while CNO and WNO resolve sharp fronts cleanly.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <p>Modern production surrogates frequently combine these building blocks: the Geometry-Informed Neural Operator (GINO) pairs a local GNO encoder and decoder for complex 3D CAD meshes with a global FNO backbone in latent space, trained with governing PDE residuals.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{G}_\theta$`,
            short: 'Selected operator',
            desc: R`Neural operator architecture chosen to match domain geometry, dataset budget, and field regularity.`
          },
          {
            sym: R`$\mathrm{FNO}, \mathrm{CNO}, \mathrm{WNO}$`,
            short: 'Grid-based operators',
            desc: R`Fourier, anti-aliased Convolutional, and Wavelet Neural Operators built for structured meshes.`
          },
          {
            sym: R`$\mathrm{DeepONet}, \mathrm{GNO}, \mathrm{Geo\text{-}FNO}$`,
            short: 'Mesh-flexible operators',
            desc: R`Branch-trunk, graph message-passing, and coordinate-warped spectral operators for irregular domains.`
          },
          {
            sym: R`$\mathrm{PINO}, \mathrm{GINO}$`,
            short: 'Physics & hybrid operators',
            desc: R`Physics-Informed (PINO) and Geometry-Informed (GINO) hybrid operators combining PDE losses with graph-spectral backbones.`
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
        sym: R`$\mathcal{L}_a, f$`,
        short: 'PDE operator & source',
        desc: R`Governing differential operator $\mathcal{L}_a$ parameterized by $a$ and forcing field $f(x)$.`,
        part: 'The Problem'
      },
      {
        sym: R`$\mathcal{G}^{\dagger}, \mathcal{G}_\theta$`,
        short: 'True & neural operators',
        desc: R`Exact PDE solution operator $\mathcal{G}^{\dagger}$ and its parameterized neural approximation $\mathcal{G}_\theta$.`,
        part: 'Part I · Operators'
      },
      {
        sym: R`$\mathcal{A}, \mathcal{U}, M, N$`,
        short: 'Spaces, pairs & grid size',
        desc: R`Input and output Banach spaces over domain $D$, dataset size $M$, and grid resolution $N$.`,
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
