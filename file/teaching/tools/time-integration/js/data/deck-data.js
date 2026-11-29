/* ==========================================================================
   Time-Integration Methods & Stability: Complete Minimal-Text Deck Data
   20 Slides · 17 Interactive Numerical Labs · 32 Curated Notation Symbols
   Strict <= 40 visible prose words per standard slide, KaTeX-safe \lt / \gt.
   ========================================================================== */

(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const R = String.raw;

  const meta = {
    title: 'Time-Integration Methods & Stability',
    brandCode: 'TIME-INT',
    institution: 'Educational Tools · Numerical Methods',
    badgeText: '20 Slides · 17 Labs',
    author: 'Hanfeng Zhai',
    department: 'Department of Mechanical Engineering, Stanford University',
    themeStorageKey: 'timeint_theme',
    siteHomeUrl: 'https://hanfengzhai.com/',
    siteHomeLabel: 'Home',
    heroSubtitle: 'Visual guide to ODE and PDE time stepping, stability regions, stiffness, and structure preservation.',
    heroCtaLabel: 'Explore Slides →',
    heroSecondaryCta: { label: 'Method Atlas', targetId: 'method-atlas' },
    heroHint: 'Move pointer across the complex z-plane to probe |R(z)| and live ODE trajectories.',
    heroLinks: [
      { label: 'ME 300C Notes PDF', url: 'https://hanfengzhai.com/file/teaching/notes/ME300C_NumMeth.pdf' },
      { label: 'Notes Page', url: 'https://hanfengzhai.com/note' }
    ],
    overviewTitle: 'Time-Integration Methods & Stability (20 Slides)',
    atlasCta: {
      label: 'ME 300C Notes (PDF)',
      url: 'https://hanfengzhai.com/file/teaching/notes/ME300C_NumMeth.pdf'
    },
    closingKicker: 'Educational Tools · Numerical Methods',
    closingHeading: 'Thank you.',
    closingSub: 'Explore all 17 numerical labs, open the notation glossary with <kbd>S</kbd>, or switch to archival paper mode with <kbd>T</kbd>.',
    helpTip: 'Tip: Drag points directly in the complex stability plane or tune Δt, θ, CFL, and stiffness sliders. Manual interaction pauses autoplay.'
  };

  const parts = {
    intro: {
      label: 'Overview',
      shortLabel: 'Intro'
    },
    'part-1': {
      label: 'Part I · Stability & Explicit RK',
      shortLabel: 'Part I · Stability & RK'
    },
    'part-2': {
      label: 'Part II · Multistep & Stiff Solvers',
      shortLabel: 'Part II · Multistep & Stiff'
    },
    'part-3': {
      label: 'Part III · Structure & Multiphysics',
      shortLabel: 'Part III · Structure & Split'
    },
    'part-4': {
      label: 'Part IV · PDEs & Parallel-in-Time',
      shortLabel: 'Part IV · PDEs & Parareal'
    },
    synthesis: {
      label: 'Benchmarks & Synthesis',
      shortLabel: 'Synthesis'
    }
  };

  const slides = [
    /* ----------------------------------------------------------------------
       01 · Hero Title & Live Stability Gallery
       ---------------------------------------------------------------------- */
    {
      id: 'hero',
      partId: 'intro',
      layout: 'hero',
      labId: 'hero-stability-phase',
      title: 'Time-Integration Methods & Stability',
      plainTitle: 'Time-Integration Methods & Stability',
      subtitle: 'Visual guide to ODE and PDE time stepping, stability regions, stiffness, and structure preservation.',
      overviewHint: 'Title & Live Stability Gallery',
      badges: ['20 Slides · 17 Labs'],
      symbols: [
        {
          sym: R`$\Delta t$`,
          short: 'Time step',
          desc: R`Discrete temporal increment $\Delta t = t_{n+1} - t_n$ advancing the numerical state.`
        },
        {
          sym: R`$z = \lambda\Delta t$`,
          short: 'Stability variable',
          desc: R`Dimensionless product of test eigenvalue $\lambda \in \mathbb{C}$ and step size $\Delta t$.`
        },
        {
          sym: R`$R(z)$`,
          short: 'Stability function',
          desc: R`Complex amplification factor mapping $y_n$ to $y_{n+1}$ on the Dahlquist test ODE.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       02 · Module Roadmap (8 Clickable Modules)
       ---------------------------------------------------------------------- */
    {
      id: 'roadmap',
      partId: 'intro',
      layout: 'index',
      labId: null,
      title: 'Module Roadmap',
      plainTitle: 'Module Roadmap',
      lead: 'Eight visual modules from Dahlquist stability to symplectic flows, PDEs, and Parareal.',
      overviewHint: '8 Clickable Modules',
      badges: ['4 Parts', '8 Modules'],
      outlineItems: [
        {
          partId: 'part-1',
          partTag: 'Part I',
          title: 'Dahlquist Plane & Theta-Methods',
          summary: R`Test equation $R(z)$, A-stability, and the $\theta \in [0,1]$ family.`,
          targetId: 'dahlquist-stability'
        },
        {
          partId: 'part-1',
          partTag: 'Part I',
          title: 'Explicit & Adaptive Runge-Kutta',
          summary: R`Butcher tableaus, RK1-4 limits, SSP-RK3, FSAL pairs, and PI control.`,
          targetId: 'explicit-rk'
        },
        {
          partId: 'part-2',
          partTag: 'Part II',
          title: 'Multistep Roots & BDF Barriers',
          summary: R`Zero-stability, boundary locus, Dahlquist barriers, and $A(\alpha)$ wedges.`,
          targetId: 'lmm-root'
        },
        {
          partId: 'part-2',
          partTag: 'Part II',
          title: 'Stiffness, L-Stability & IRK',
          summary: R`$R(\infty)=0$ damping, Gauss-Legendre, Radau IIA, and SDIRK LU reuse.`,
          targetId: 'stiffness-al'
        },
        {
          partId: 'part-3',
          partTag: 'Part III',
          title: 'Symplectic & Structural Dynamics',
          summary: R`Shadow Hamiltonians, Verlet, Newmark-$\beta$, and HHT-$\alpha$ spectral damping.`,
          targetId: 'symplectic'
        },
        {
          partId: 'part-3',
          partTag: 'Part III',
          title: 'Operator Splitting & IMEX',
          summary: R`Lie-Trotter, Strang $\mathcal{O}(\Delta t^2)$, and implicit-explicit partitioning.`,
          targetId: 'splitting-imex'
        },
        {
          partId: 'part-4',
          partTag: 'Part IV',
          title: 'MOL Spectra, CFL & Parareal',
          summary: R`Semi-discrete eigenvalues, Von Neumann $G(\xi)$, dispersion, and time parallelism.`,
          targetId: 'mol-spectrum'
        },
        {
          partId: 'synthesis',
          partTag: 'Synthesis',
          title: 'Pareto Benchmark & Method Atlas',
          summary: R`Work-precision fronts, 16 integrator families, and classic references.`,
          targetId: 'benchmark-selector'
        }
      ],
      symbols: []
    },

    /* ----------------------------------------------------------------------
       03 · From Continuous IVP to Discrete Map (Bento)
       ---------------------------------------------------------------------- */
    {
      id: 'ivp-convergence',
      partId: 'intro',
      layout: 'bento',
      labId: 'ivp-discretization-lab',
      title: 'From Continuous IVP to Discrete Map',
      plainTitle: 'From Continuous IVP to Discrete Map',
      lead: 'Consistency plus stability guarantees discrete convergence.',
      overviewHint: 'LTE, GTE & Equivalence Theorem',
      badges: ['Equivalence', 'Order p'],
      contentHtml: R`
        <article class="bento-card">
          <span class="bento-card-kicker">01 · Discrete Map</span>
          <h3 class="bento-card-title">IVP Propagator</h3>
          <div class="eq-math">$$\dot{y} = f(t,y) \;\Longrightarrow\; y_{n+1} = \Phi_{\Delta t}(y_n)$$</div>
          <p class="bento-card-body">Advances state across $\Delta t$.</p>
        </article>
        <article class="bento-card">
          <span class="bento-card-kicker">02 · Order p</span>
          <h3 class="bento-card-title">LTE &amp; GTE</h3>
          <div class="eq-math">$$\tau_{n+1} = \mathcal{O}(\Delta t^p), \quad e_n = \mathcal{O}(\Delta t^p)$$</div>
          <p class="bento-card-body">Halving $\Delta t$ cuts error by $2^p$.</p>
        </article>
        <article class="bento-card bento-card-wide">
          <span class="bento-card-kicker">03 · Equivalence Theorem</span>
          <h3 class="bento-card-title">Lax-Richtmyer &amp; Dahlquist</h3>
          <div class="eq-math">$$\text{Consistency} \;+\; \text{Zero-Stability} \;\Longleftrightarrow\; \text{Convergence} \quad \bigl(\|e_n\| \to 0\bigr)$$</div>
          <p class="bento-card-body">Lipschitz stability transfers local defect to global error.</p>
        </article>
        <details class="math-drawer bento-card-wide">
          <summary>Discrete Gronwall Bound</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\tau_{n+1} = \frac{y(t_{n+1}) - \Phi_{\Delta t}(y(t_n))}{\Delta t}, \qquad \|e_n\| \le \frac{e^{L(t_n - t_0)} - 1}{L}\max_{1 \le k \le n}\|\tau_k\| = \mathcal{O}(\Delta t^p)$$</div>
            <p>For one-step methods with Lipschitz constant $L$, bounded amplification maps local residual $\tau_k$ directly to global error $e_n$. For linear multistep ODEs (Dahlquist) and linear PDEs (Lax-Richtmyer), consistency plus stability is necessary and sufficient for convergence.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\Phi_{\Delta t}$`,
          short: 'Discrete propagator',
          desc: R`One-step numerical flow map advancing $y_n$ across interval $\Delta t$.`
        },
        {
          sym: R`$\tau_{n+1}$`,
          short: 'Local truncation error',
          desc: R`Per-unit-time defect $[y(t_{n+1}) - \Phi_{\Delta t}(y(t_n))]/\Delta t$; one-step local error is $\Delta t\,\tau_{n+1} = \mathcal{O}(\Delta t^{p+1})$.`
        },
        {
          sym: R`$e_n$`,
          short: 'Global error',
          desc: R`Accumulated trajectory error $y(t_n) - y_n$ at $t_n = t_0 + n\Delta t$.`
        },
        {
          sym: R`$L$`,
          short: 'Lipschitz constant',
          desc: R`Continuity bound $\|f(t,u)-f(t,v)\| \le L\|u-v\|$ governing error amplification.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       04 · Dahlquist Test Equation & Stability Regions (Part I)
       ---------------------------------------------------------------------- */
    {
      id: 'dahlquist-stability',
      partId: 'part-1',
      layout: 'split',
      labId: 'dahlquist-stability-lab',
      title: 'Dahlquist Test Equation & Stability Regions',
      plainTitle: 'Dahlquist Test Equation & Stability Regions',
      lead: 'Scalar eigenvalues map step size onto one complex stability plane.',
      overviewHint: 'Test ODE, R(z) & A-Stability',
      badges: ['Test ODE', 'A-Stability'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">Dahlquist Test Problem</span>
          <div class="eq-math">$$\dot{y} = \lambda y, \quad \lambda \in \mathbb{C}, \qquad z = \lambda\Delta t$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">Stability Function &amp; Region</span>
          <div class="eq-math">$$y_{n+1} = R(z)\,y_n, \qquad \mathcal{S} = \{z \in \mathbb{C} \mid |R(z)| \le 1\}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag is-accent">Scalar Test</span>
          <span class="prop-tag">Complex Plane</span>
          <span class="prop-tag is-teal">A-Stable</span>
        </div>
        <ul class="point-list">
          <li><strong>Scaling:</strong> Coordinate $z = \lambda\Delta t$ sets discrete amplification.</li>
          <li><strong>Boundedness:</strong> Absolute stability requires $|R(z)| \le 1$.</li>
          <li><strong>A-Stability:</strong> Holds when $\mathbb{C}^- \subseteq \mathcal{S}$.</li>
        </ul>
        <details class="math-drawer">
          <summary>Diagonalization &amp; Order</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\dot{\mathbf{y}} = A\mathbf{y} \xrightarrow{A = V\Lambda V^{-1}} \dot{w}_j = \lambda_j w_j, \qquad R(z) = e^z + \mathcal{O}(z^{p+1}) \;\;(z \to 0)$$</div>
            <p>Exact decay occurs iff $\operatorname{Re}(\lambda) \lt 0$. A-stability requires $\{z \in \mathbb{C} : \operatorname{Re}(z) \le 0\} \subseteq \mathcal{S}$, guaranteeing boundedness for every decaying linear mode at any $\Delta t \gt 0$.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\lambda$`,
          short: 'Eigenvalue',
          desc: R`Complex eigenvalue of linearized Jacobian $\partial f/\partial y$; $\operatorname{Re}(\lambda) \lt 0$ decays.`
        },
        {
          sym: R`$z = \lambda\Delta t$`,
          short: 'Scaled mode',
          desc: R`Complex stability-plane coordinate combining physical rate $\lambda$ and step size $\Delta t$.`
        },
        {
          sym: R`$R(z)$`,
          short: 'Amplification factor',
          desc: R`Polynomial (explicit RK) or rational (implicit RK) approximation to $e^z$.`
        },
        {
          sym: R`$\mathbb{C}^-$`,
          short: 'Left half-plane',
          desc: R`Decaying physical half-plane $\{z \in \mathbb{C} : \operatorname{Re}(z) \le 0\}$ defining A-stability.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       05 · The Theta-Method: Explicit, Trapezoidal & Implicit (Part I)
       ---------------------------------------------------------------------- */
    {
      id: 'theta-method',
      partId: 'part-1',
      layout: 'split',
      labId: 'euler-theta-lab',
      title: R`The $\theta$-Method: Explicit, Trapezoidal &amp; Implicit`,
      plainTitle: 'The Theta-Method: Explicit, Trapezoidal & Implicit',
      lead: 'One weight sweeps Forward Euler, Crank-Nicolson, and Backward Euler.',
      overviewHint: 'FE, Crank-Nicolson & BE Family',
      badges: ['A-Stable θ ≥ 1/2', 'L-Stable θ = 1'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">Theta Scheme</span>
          <div class="eq-math">$$\begin{aligned} y_{n+1} &= y_n + \Delta t\bigl[(1-\theta)f_n + \theta f_{n+1}\bigr] \\ \theta &\in [0, 1] \end{aligned}$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">Stability Function &amp; Stiff Limit</span>
          <div class="eq-math">$$R(z) = \frac{1 + (1-\theta)z}{1 - \theta z}, \qquad R(\infty) = -\frac{1-\theta}{\theta}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag">θ ∈ [0, 1]</span>
          <span class="prop-tag is-accent">A-Stable θ ≥ ½</span>
          <span class="prop-tag is-teal">L-Stable θ = 1</span>
        </div>
        <ul class="point-list">
          <li><strong>FE ($\theta=0$):</strong> Explicit, order 1, real interval $[-2, 0]$.</li>
          <li><strong>CN ($\theta=\tfrac{1}{2}$):</strong> Order 2, exact $\mathbb{C}^-$, $|R(\infty)| = 1$.</li>
          <li><strong>BE ($\theta=1$):</strong> Order 1, L-stable, $R(\infty) = 0$.</li>
        </ul>
        <details class="math-drawer">
          <summary>A-Stability Proof</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$|R(x+iy)|^2 \le 1 \;\Longleftrightarrow\; 2x + (1 - 2\theta)(x^2 + y^2) \le 0, \qquad R(z) - e^z = \left(\theta - \tfrac{1}{2}\right)z^2 + \mathcal{O}(z^3)$$</div>
            <p>For $\theta \ge 1/2$, $1 - 2\theta \le 0$ so every $x \le 0$ satisfies the inequality (A-stable). For $0 \le \theta \lt 1/2$, $\mathcal{S}$ is a disk of radius $1/(1-2\theta)$ centered at $(-1/(1-2\theta), 0)$ with real limit $-2/(1-2\theta)$.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\theta$`,
          short: 'Implicitness weight',
          desc: R`Convex weight in $[0,1]$ interpolating Forward Euler ($0$), Crank-Nicolson ($1/2$), and Backward Euler ($1$).`
        },
        {
          sym: R`$R(\infty)$`,
          short: 'Stiff damping limit',
          desc: R`Value $\lim_{|z|\to\infty} R(z) = -(1-\theta)/\theta$; equals $-1$ at CN and $0$ at BE.`
        },
        {
          sym: R`$\mathrm{FE}, \mathrm{CN}, \mathrm{BE}$`,
          short: 'Canonical members',
          desc: R`Forward Euler (explicit), Crank-Nicolson (trapezoidal), and Backward Euler (L-stable).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       06 · Explicit Runge-Kutta & Butcher Tableaus (Part I)
       ---------------------------------------------------------------------- */
    {
      id: 'explicit-rk',
      partId: 'part-1',
      layout: 'split',
      labId: 'rk-family-lab',
      title: 'Explicit Runge-Kutta & Butcher Tableaus',
      plainTitle: 'Explicit Runge-Kutta & Butcher Tableaus',
      lead: 'Multi-stage slopes raise order within Butcher stage barriers.',
      overviewHint: 'RK1-4, SSP-RK3 & Order Barriers',
      badges: ['ERK Orders 1-4', 'SSP-RK3'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">s-Stage Explicit RK</span>
          <div class="eq-math">$$\begin{aligned} k_i &= f\!\left(t_n + c_i\Delta t,\; y_n + \Delta t\sum_{j=1}^{i-1} a_{ij}k_j\right) \\ y_{n+1} &= y_n + \Delta t\sum_{i=1}^{s} b_i k_i \end{aligned}$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">Stability Polynomial (p = s ≤ 4)</span>
          <div class="eq-math">$$\begin{aligned} R_s(z) &= \sum_{k=0}^{s} \frac{z^k}{k!} \\ \text{RK4: } x_{\min} &\approx -2.7853,\quad y_{\max} = 2\sqrt{2} \approx 2.8284 \end{aligned}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag is-accent">Order 1–4</span>
          <span class="prop-tag is-teal">SSP-RK3</span>
          <span class="prop-tag">Bounded S</span>
        </div>
        <ul class="point-list">
          <li><strong>RK4 Axes:</strong> $[-2.785, 0]$ real and $\pm 2.828i$ imaginary.</li>
          <li><strong>Barrier:</strong> Order $p \ge 5$ requires $s \gt p$ stages.</li>
          <li><strong>SSP-RK3:</strong> Convex Euler stages preserve TVD positivity.</li>
        </ul>
        <details class="math-drawer">
          <summary>Barriers &amp; SSP-RK3</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$s_{\min}(p): (1,2,3,4,5,6,7,8) \mapsto (1,2,3,4,6,7,9,11)$$</div>
            <div class="eq-math">$$u^{(1)} = u^n + \Delta t L(u^n),\; u^{(2)} = \tfrac{3}{4}u^n + \tfrac{1}{4}\bigl(u^{(1)} + \Delta t L(u^{(1)})\bigr),\; u^{n+1} = \tfrac{1}{3}u^n + \tfrac{2}{3}\bigl(u^{(2)} + \Delta t L(u^{(2)})\bigr)$$</div>
            <p>No polynomial $R(z)$ of degree $\ge 1$ is bounded on $\mathbb{C}^-$, so no explicit RK method is A-stable. Along $i\mathbb{R}$, RK1 and RK2 have $y_{\max}=0$, RK3 has $y_{\max}=\sqrt{3}\approx 1.7321$, and RK4 has $y_{\max}=2\sqrt{2}\approx 2.8284$.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$A, b, c$`,
          short: 'Butcher tableau',
          desc: R`Stage matrix $A$ (strictly lower-triangular for ERK), quadrature weights $b$, and abscissae $c_i = \sum_j a_{ij}$.`
        },
        {
          sym: R`$s, p$`,
          short: 'Stages & order',
          desc: R`Number of RHS evaluations per step $s$ and classical accuracy order $p$ ($s \ge p+1$ for $p \ge 5$).`
        },
        {
          sym: R`$\mathrm{SSP\text{-}RK3}$`,
          short: 'Strong stability preserving',
          desc: R`Shu-Osher 3-stage 3rd-order convex combination of Forward Euler steps with SSP coefficient $\mathcal{C}=1$.`
        },
        {
          sym: R`$x_{\min}, y_{\max}$`,
          short: 'Axis stability intercepts',
          desc: R`Negative real and imaginary intercepts of $\mathcal{S}$: RK3 $(-2.5127, 1.7321)$, RK4 $(-2.7853, 2.8284)$.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       07 · Embedded RK Pairs & Adaptive Step Control (Part I)
       ---------------------------------------------------------------------- */
    {
      id: 'adaptive-rk',
      partId: 'part-1',
      layout: 'split',
      labId: 'adaptive-rk-lab',
      title: 'Embedded RK Pairs & Adaptive Step Control',
      plainTitle: 'Embedded RK Pairs & Adaptive Step Control',
      lead: R`Shared stages estimate local error to adapt $\Delta t$.`,
      overviewHint: 'BS23, RKF45, DOPRI5 & PI Control',
      badges: ['FSAL Pairs', 'PI Control'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">Embedded Error Estimate</span>
          <div class="eq-math">$$\begin{aligned} y_{n+1} - \hat{y}_{n+1} &= \Delta t\sum_{i=1}^{s}(b_i - \hat{b}_i)k_i \\ \mathrm{err}_{n+1} &= \sqrt{\frac{1}{d}\sum_{j=1}^d\left(\frac{y_{n+1,j} - \hat{y}_{n+1,j}}{\mathrm{atol} + \mathrm{rtol}\max(|y_{n,j}|,|y_{n+1,j}|)}\right)^2} \end{aligned}$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">Gustafsson PI Controller</span>
          <div class="eq-math">$$\begin{aligned} \Delta t_{n+1} &= \eta\,\Delta t_n\,\mathrm{err}_{n+1}^{-\alpha}\,\mathrm{err}_{n}^{+\beta} \\ \text{I-control: } \beta &= 0,\quad \alpha = \tfrac{1}{q+1} \end{aligned}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag is-accent">DOPRI5(4)</span>
          <span class="prop-tag is-teal">FSAL</span>
          <span class="prop-tag">PI Control</span>
        </div>
        <ul class="point-list">
          <li><strong>Embedded:</strong> Shared $k_i$ yield dual-order error estimates.</li>
          <li><strong>FSAL:</strong> Reuses last stage as next first.</li>
          <li><strong>PI Gain:</strong> Damps step chatter near stability boundaries.</li>
        </ul>
        <details class="math-drawer">
          <summary>Pair Economy</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\text{DOPRI5(4): } s = 7 \text{ (6 FSAL)},\;\; \alpha = \frac{0.7}{5} = 0.14,\;\; \beta = \frac{0.4}{5} = 0.08,\;\; \eta = 0.9$$</div>
            <p>Bogacki-Shampine 3(2) uses 4 stages (3 effective via FSAL, MATLAB ode23); RKF45 uses 6 non-FSAL stages; Dormand-Prince 5(4) uses 7 stages (6 effective via FSAL, MATLAB ode45 / SciPy RK45) with local extrapolation advancing the 5th-order solution.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$b_i, \hat{b}_i$`,
          short: 'Dual RK weights',
          desc: R`Higher-order ($p$) and embedded lower-order ($\hat{p}$) weight rows sharing identical stages $k_i$.`
        },
        {
          sym: R`$\mathrm{err}_{n+1}$`,
          short: 'Scaled error norm',
          desc: R`Dimensionless RMS error ratio; step is accepted iff $\mathrm{err}_{n+1} \le 1$.`
        },
        {
          sym: R`$\alpha, \beta, \eta$`,
          short: 'PI gains & safety',
          desc: R`Controller exponents ($\alpha \gt \beta \ge 0$) and safety factor $\eta \approx 0.9$ preventing repeated rejections.`
        },
        {
          sym: R`$\mathrm{FSAL}$`,
          short: 'First Same As Last',
          desc: R`Tableau property $a_{sj} = b_j, c_s = 1$ saving one RHS evaluation per accepted step.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       08 · Linear Multistep Methods & Root Condition (Part II)
       ---------------------------------------------------------------------- */
    {
      id: 'lmm-root',
      partId: 'part-2',
      layout: 'split',
      labId: 'lmm-rootlocus-lab',
      title: 'Linear Multistep Methods & Root Condition',
      plainTitle: 'Linear Multistep Methods & Root Condition',
      lead: 'Multistep schemes reuse past states; roots govern zero-stability.',
      overviewHint: 'AB, AM, Leapfrog & 1st Barrier',
      badges: ['Root Condition', '1st Barrier'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">k-Step LMM &amp; Boundary Locus</span>
          <div class="eq-math">$$\begin{aligned} \sum_{j=0}^{k} \alpha_j y_{n+j} &= \Delta t\sum_{j=0}^{k} \beta_j f_{n+j} \\ z(\theta) &= \frac{\rho(e^{i\theta})}{\sigma(e^{i\theta})} \end{aligned}$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">Dahlquist First Barrier</span>
          <div class="eq-math">$$p \le \begin{cases} k + 2 & k \text{ even} \\ k + 1 & k \text{ odd} \\ k & \text{explicit } (\beta_k = 0) \end{cases}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag is-accent">1 RHS/Step</span>
          <span class="prop-tag">Zero-Stable</span>
          <span class="prop-tag">Adams</span>
        </div>
        <ul class="point-list">
          <li><strong>Roots:</strong> $\rho(\zeta)=0$ needs $|\zeta_i| \le 1$, simple on $|\zeta|=1$.</li>
          <li><strong>Leapfrog:</strong> Parasitic $\zeta=-1$ blows up for $\operatorname{Re}(z) \lt 0$.</li>
          <li><strong>Adams:</strong> AB-$k$ reaches order $k$; AM-$k$ reaches $k+1$.</li>
        </ul>
        <details class="math-drawer">
          <summary>Leapfrog Parasitic Root</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\rho(1) = 0,\quad \rho'(1) = \sigma(1); \qquad \zeta^2 - 2z\zeta - 1 = 0 \;\Longrightarrow\; \zeta_- = z - \sqrt{1+z^2} \approx -1 + z$$</div>
            <p>For Leapfrog ($y_{n+2}-y_n=2\Delta t f_{n+1}$), any $\operatorname{Re}(z) \lt 0$ pushes $|\zeta_-| \gt 1$, exciting $(-1)^n$ alternating blow-up. Its stability region is strictly the imaginary interval $[-i, i]$.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\rho(\zeta), \sigma(\zeta)$`,
          short: 'Characteristic polynomials',
          desc: R`Generating polynomials $\rho(\zeta)=\sum\alpha_j\zeta^j$ and $\sigma(\zeta)=\sum\beta_j\zeta^j$ of a $k$-step LMM.`
        },
        {
          sym: R`$\zeta_i$`,
          short: 'Amplification roots',
          desc: R`Roots of $\pi(\zeta; z) = \rho(\zeta) - z\sigma(\zeta) = 0$; $z=0$ governs zero-stability.`
        },
        {
          sym: R`$z(\theta)$`,
          short: 'Boundary locus',
          desc: R`Parametric curve $\rho(e^{i\theta})/\sigma(e^{i\theta})$ enclosing candidate stability regions.`
        },
        {
          sym: R`$\mathrm{AB}, \mathrm{AM}$`,
          short: 'Adams families',
          desc: R`Explicit Adams-Bashforth and implicit Adams-Moulton schemes with $\rho(\zeta)=\zeta^k-\zeta^{k-1}$.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       09 · BDF Methods & Dahlquist Second Barrier (Part II)
       ---------------------------------------------------------------------- */
    {
      id: 'bdf-methods',
      partId: 'part-2',
      layout: 'split',
      labId: 'bdf-stiff-lab',
      title: 'BDF Methods & Dahlquist Second Barrier',
      plainTitle: 'BDF Methods & Dahlquist Second Barrier',
      lead: 'Backward differentiation trades wedge angle for order; BDF7 diverges.',
      overviewHint: 'BDF1-6, A(α) Wedges & 2nd Barrier',
      badges: ['BDF1-6', '2nd Barrier'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">BDF-k &amp; Boundary Locus</span>
          <div class="eq-math">$$\begin{aligned} \sum_{j=0}^{k} \alpha_j y_{n+j} &= \Delta t\,\beta_k f_{n+k} \\ z(\theta) &= \sum_{m=1}^{k}\frac{1}{m}\bigl(1 - e^{-i\theta}\bigr)^m \end{aligned}$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">A(α) Wedge &amp; 2nd Barrier</span>
          <div class="eq-math">$$\begin{aligned} \mathcal{W}_\alpha &= \{z \in \mathbb{C} \mid |\arg(-z)| \lt \alpha\} \subseteq \mathcal{S} \\ \text{A-stable LMM} &\implies p \le 2 \end{aligned}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag is-accent">BDF1–6</span>
          <span class="prop-tag">A(α)-Stable</span>
          <span class="prop-tag is-teal">L(α) Damping</span>
        </div>
        <ul class="point-list">
          <li><strong>2nd Barrier:</strong> No A-stable LMM exceeds order $p = 2$.</li>
          <li><strong>Wedges:</strong> BDF1–6 $\alpha$: $90^\circ, 90^\circ, 86.0^\circ, 73.4^\circ, 51.8^\circ, 17.8^\circ$.</li>
          <li><strong>BDF7+:</strong> Unstable root $|\zeta| \gt 1$ for $k \ge 7$.</li>
        </ul>
        <details class="math-drawer">
          <summary>BDF2–3 &amp; Stiff Damping</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\text{BDF2: } \tfrac{3}{2}y_{n+2} - 2y_{n+1} + \tfrac{1}{2}y_n = \Delta t f_{n+2}$$</div>
            <div class="eq-math">$$\text{BDF3: } \tfrac{11}{6}y_{n+3} - 3y_{n+2} + \tfrac{3}{2}y_{n+1} - \tfrac{1}{3}y_n = \Delta t f_{n+3}$$</div>
            <p>Because $\sigma(\zeta) = \beta_k \zeta^k$, all $k$ roots of $\rho(\zeta) - z\beta_k\zeta^k = 0$ collapse to $\zeta = 0$ as $|z|\to\infty$, making BDF1-6 strongly stiffly damping ($L(\alpha)$-stable). Among A-stable order-2 LMMs, Trapezoidal minimizes the error constant ($-1/12$ vs. BDF2 $-2/9$).</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\mathrm{BDF}\text{-}k$`,
          short: 'Backward differentiation',
          desc: R`Implicit $k$-step stiff formula fitting a degree-$k$ backward polynomial to $y_{n+k}$.`
        },
        {
          sym: R`$\alpha$`,
          short: 'Wedge half-angle',
          desc: R`Maximum half-angle of left-plane cone $\mathcal{W}_\alpha \subseteq \mathcal{S}$ ($90^\circ$ for BDF1-2, $17.8^\circ$ for BDF6).`
        },
        {
          sym: R`$\beta_k$`,
          short: 'Implicit RHS weight',
          desc: R`Single nonzero $\sigma$ coefficient ($1, 2/3, 6/11, 12/25, 60/137, 60/147$ for BDF1-6).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       10 · Stiffness: A-Stability vs. L-Stability (Part II, Compare)
       ---------------------------------------------------------------------- */
    {
      id: 'stiffness-al',
      partId: 'part-2',
      layout: 'compare',
      labId: 'stiffness-lab',
      title: 'Stiffness: A-Stability vs. L-Stability',
      plainTitle: 'Stiffness: A-Stability vs. L-Stability',
      lead: R`Stiff modes require L-stability ($R(\infty)=0$) to extinguish fast transients.`,
      overviewHint: 'R(∞)=0 Damping & Stiff Benchmarks',
      badges: ['A vs. L-Stable', 'Stiff Benchmarks'],
      contentHtml: R`
        <div class="eq-card is-accent">
          <span class="eq-card-label">A-Stability vs. L-Stability</span>
          <div class="eq-math">$$\text{A-stable: } |R(z)| \le 1 \;(\operatorname{Re} z \le 0), \qquad \text{L-stable: A-stable and } \lim_{\operatorname{Re} z \to -\infty} R(z) = 0$$</div>
        </div>
        <div class="compare-cols">
          <div class="compare-card is-primary">
            <span class="card-kicker">A-Stable · $|R(\infty)| = 1$</span>
            <h4>Trapezoidal / Crank-Nicolson</h4>
            <p>Bounds stiff modes with $(-1)^n$ ringing.</p>
          </div>
          <div class="compare-card is-secondary">
            <span class="card-kicker">L-Stable · $R(\infty) = 0$</span>
            <h4>BE, BDF2 &amp; Radau IIA</h4>
            <p>Annihilates stiff transients with zero ringing.</p>
          </div>
        </div>
        <details class="math-drawer">
          <summary>Stiff Benchmarks</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\text{Curtiss-Hirschfelder: } \dot{y} = -k(y - \cos t), \qquad \text{Van der Pol: } \dot{y}_1 = y_2,\;\; \varepsilon\dot{y}_2 = (1 - y_1^2)y_2 - y_1$$</div>
            <div class="eq-math">$$\text{Robertson: } \dot{y}_1 = -0.04y_1 + 10^4y_2y_3,\;\; \dot{y}_2 = 0.04y_1 - 10^4y_2y_3 - 3{\times}10^7y_2^2,\;\; \dot{y}_3 = 3{\times}10^7y_2^2$$</div>
            <p>In stiff problems, the stiffness ratio $\kappa_s = \max_i|\operatorname{Re}(\lambda_i)| / \min_i|\operatorname{Re}(\lambda_i)| \gg 1$ forces explicit methods to obey $\Delta t_{\mathrm{stab}} \ll \Delta t_{\mathrm{acc}}$, and A-stable schemes with $|R(\infty)|=1$ ring across initial layers.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\kappa_s$`,
          short: 'Stiffness ratio',
          desc: R`Ratio of fastest to slowest decaying Jacobian eigenvalues ($\kappa_s \gg 1$ signals stiffness).`
        },
        {
          sym: R`$R(\infty)$`,
          short: 'Infinite-stiffness gain',
          desc: R`Asymptotic amplification as $\operatorname{Re}(z)\to -\infty$; $R(\infty)=0$ defines L-stability.`
        },
        {
          sym: R`$\varepsilon$`,
          short: 'Relaxation timescale',
          desc: R`Small singular perturbation parameter in stiff Van der Pol dynamics ($\varepsilon \ll 1$).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       11 · Implicit Runge-Kutta: Gauss, Radau & SDIRK (Part II)
       ---------------------------------------------------------------------- */
    {
      id: 'irk-sdirk',
      partId: 'part-2',
      layout: 'split',
      labId: 'irk-sdirk-lab',
      title: 'Implicit Runge-Kutta: Gauss, Radau & SDIRK',
      plainTitle: 'Implicit Runge-Kutta: Gauss, Radau & SDIRK',
      lead: 'Implicit RK breaks multistep barriers with Padé stability.',
      overviewHint: 'Gauss 2s, Radau 2s-1 & SDIRK',
      badges: ['Gauss 2s', 'Radau 2s-1'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">s-Stage IRK &amp; Rational R(z)</span>
          <div class="eq-math">$$\begin{aligned} Y_i &= y_n + \Delta t\sum_{j=1}^{s} a_{ij} f(Y_j) \\ R(z) &= 1 + z\,b^\top(I - zA)^{-1}\mathbf{1} \end{aligned}$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">Alexander L-Stable SDIRK2</span>
          <div class="eq-math">$$\begin{aligned} R(z) &= \frac{1 + (1 - 2\gamma)z}{(1 - \gamma z)^2} \\ \gamma &= 1 - \frac{\sqrt{2}}{2} \approx 0.2929 \end{aligned}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag is-accent">B-Stable</span>
          <span class="prop-tag is-teal">L-Stable</span>
          <span class="prop-tag">1 LU/Step</span>
        </div>
        <ul class="point-list">
          <li><strong>Gauss:</strong> Order $2s$, B-stable, symplectic, $|R(\infty)| = 1$.</li>
          <li><strong>Radau IIA:</strong> Order $2s-1$, B-stable, L-stable ($R(\infty)=0$).</li>
          <li><strong>SDIRK:</strong> Equal $a_{ii}=\gamma$ reuses one $(I-\gamma\Delta t J)$ LU.</li>
        </ul>
        <details class="math-drawer">
          <summary>Padé &amp; Order Reduction</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\text{Gauss: } R_{s,s}(z)\; (p=2s,\, q=s); \qquad \text{Radau IIA: } R_{s-1,s}(z)\; (p=2s-1,\, q=s)$$</div>
            <p>Full IRK couples all $s$ stages into an $sd \times sd$ Newton solve; SDIRK solves $s$ sequential $d \times d$ systems sharing one LU factorization. Under severe stiffness (Prothero-Robinson), observed order drops toward stage order $q$ ($q=s$ for collocation, $q=1$ for SDIRK, $q=2$ for ESDIRK).</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$Y_i$`,
          short: 'Implicit stage state',
          desc: R`Internal stage approximation solving coupled or triangular nonlinear equations per step.`
        },
        {
          sym: R`$\gamma$`,
          short: 'SDIRK diagonal',
          desc: R`Constant diagonal entry $a_{ii}=\gamma \gt 0$ enabling single-matrix LU reuse across all stages.`
        },
        {
          sym: R`$R_{k,m}(z)$`,
          short: 'Padé approximant',
          desc: R`Degree $(k,m)$ rational approximation to $e^z$; $k \lt m$ guarantees $R(\infty)=0$.`
        },
        {
          sym: R`$q$`,
          short: 'Stage order',
          desc: R`Accuracy order of internal stages $Y_i$; governs accuracy under severe stiffness.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       12 · Symplectic & Geometric Integrators (Part III)
       ---------------------------------------------------------------------- */
    {
      id: 'symplectic',
      partId: 'part-3',
      layout: 'split',
      labId: 'symplectic-lab',
      title: 'Symplectic & Geometric Integrators',
      plainTitle: 'Symplectic & Geometric Integrators',
      lead: 'Geometric maps preserve symplectic area and shadow Hamiltonians.',
      overviewHint: 'Hamiltonian Flow, Verlet & Shadow H',
      badges: ['Symplectic', 'Shadow H'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">Hamiltonian Flow &amp; 2-Form</span>
          <div class="eq-math">$$\dot{q} = \frac{\partial H}{\partial p}, \quad \dot{p} = -\frac{\partial H}{\partial q}, \qquad \Psi_{\Delta t}^*(\mathrm{d}q \wedge \mathrm{d}p) = \mathrm{d}q \wedge \mathrm{d}p$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">Störmer-Verlet (Order 2)</span>
          <div class="eq-math">$$\begin{aligned} p_{n+1/2} &= p_n - \tfrac{\Delta t}{2}\nabla V(q_n) \\ q_{n+1} &= q_n + \Delta t\,M^{-1}p_{n+1/2} \\ p_{n+1} &= p_{n+1/2} - \tfrac{\Delta t}{2}\nabla V(q_{n+1}) \end{aligned}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag is-accent">Area-Preserving</span>
          <span class="prop-tag">Time-Reversible</span>
          <span class="prop-tag is-amber">Shadow H</span>
        </div>
        <ul class="point-list">
          <li><strong>Verlet:</strong> Order 2, reversible, stable for $\omega\Delta t \lt 2$.</li>
          <li><strong>Shadow $H$:</strong> Energy oscillates near $\tilde{H} = H + \mathcal{O}(\Delta t^2)$.</li>
          <li><strong>RK4 Drift:</strong> Non-symplectic RK4 exhibits secular energy drift.</li>
        </ul>
        <details class="math-drawer">
          <summary>Backward Error Analysis</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\left(\frac{\partial \Psi_{\Delta t}}{\partial z}\right)^\top J \left(\frac{\partial \Psi_{\Delta t}}{\partial z}\right) = J, \qquad |H(q_n, p_n) - H(q_0, p_0)| = \mathcal{O}(\Delta t^p) \;\;\text{for } t \le \mathcal{O}(e^{c/\Delta t})$$</div>
            <p>A symplectic integrator samples the exact flow of a nearby modified Hamiltonian $\tilde{H}$ up to exponentially small terms, eliminating secular energy drift. Symplectic Euler is order 1; Störmer-Verlet is order 2; Gauss-Legendre IRK methods are symplectic for arbitrary non-separable Hamiltonians.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$H(q, p)$`,
          short: 'Hamiltonian energy',
          desc: R`Total mechanical energy $T(p) + V(q)$ conserved exactly along continuous trajectories.`
        },
        {
          sym: R`$\mathrm{d}q \wedge \mathrm{d}p$`,
          short: 'Symplectic 2-form',
          desc: R`Oriented phase-space area preserved identically by canonical Hamiltonian flows.`
        },
        {
          sym: R`$\tilde{H}$`,
          short: 'Shadow Hamiltonian',
          desc: R`Modified energy $H + \Delta t^p H_p + \dots$ conserved over exponentially long times.`
        },
        {
          sym: R`$J$`,
          short: 'Symplectic matrix',
          desc: R`Skew-symmetric block matrix $\begin{bmatrix}0 & I \\ -I & 0\end{bmatrix}$ defining canonical structure.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       13 · Second-Order Dynamics: Newmark & HHT-alpha (Part III)
       ---------------------------------------------------------------------- */
    {
      id: 'newmark-hht',
      partId: 'part-3',
      layout: 'split',
      labId: 'newmark-hht-lab',
      title: R`Second-Order Dynamics: Newmark &amp; HHT-$\alpha$`,
      plainTitle: 'Second-Order Dynamics: Newmark & HHT-alpha',
      lead: 'Structural integrators balance unconditional stability, period accuracy, and damping.',
      overviewHint: 'Newmark-β, HHT-α & Spectral Radius',
      badges: ['Newmark-β', 'HHT-α'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">Elastodynamics &amp; Newmark</span>
          <div class="eq-math">$$\begin{aligned} M\ddot{u} + C\dot{u} + Ku &= F(t) \\ u_{n+1} &= u_n + \Delta t\,\dot{u}_n + \Delta t^2\bigl[(\tfrac{1}{2}-\beta)\ddot{u}_n + \beta\ddot{u}_{n+1}\bigr] \\ \dot{u}_{n+1} &= \dot{u}_n + \Delta t\bigl[(1-\gamma)\ddot{u}_n + \gamma\ddot{u}_{n+1}\bigr] \end{aligned}$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">Stability &amp; HHT-α Damping</span>
          <div class="eq-math">$$\begin{aligned} 2\beta &\ge \gamma \ge \tfrac{1}{2}, \qquad \rho_\infty = \frac{1+\alpha}{1-\alpha} \\ \text{HHT-}\alpha:\; \gamma &= \tfrac{1-2\alpha}{2},\quad \beta = \tfrac{(1-\alpha)^2}{4} \end{aligned}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag is-accent">Order 2</span>
          <span class="prop-tag">Unconditional</span>
          <span class="prop-tag is-amber">Selective Damping</span>
        </div>
        <ul class="point-list">
          <li><strong>Newmark:</strong> Unconditional for $2\beta \ge \gamma \ge \tfrac{1}{2}$; order 2 at $\gamma=\tfrac{1}{2}$.</li>
          <li><strong>HHT-$\alpha$:</strong> Order 2 with $\rho_\infty \in [0.5, 1]$ for $\alpha \in [-\tfrac{1}{3}, 0]$.</li>
          <li><strong>Period Error:</strong> Average acceleration elongates $\Delta T/T \approx (\omega\Delta t)^2/12$.</li>
        </ul>
        <details class="math-drawer">
          <summary>HHT Equation &amp; Limits</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$M\ddot{u}_{n+1} + (1+\alpha)C\dot{u}_{n+1} - \alpha C\dot{u}_n + (1+\alpha)Ku_{n+1} - \alpha Ku_n = F(t_{n+1+\alpha})$$</div>
            <div class="eq-math">$$\text{Undamped conditional Newmark } (\gamma \ge \tfrac{1}{2},\; \beta \lt \tfrac{\gamma}{2}): \quad \omega\Delta t \le \frac{1}{\sqrt{\gamma/2 - \beta}}$$</div>
            <p>Central difference ($\gamma=1/2, \beta=0$) gives $\omega\Delta t \le 2$ with period shortening $-(\omega\Delta t)^2/24$; linear acceleration ($\gamma=1/2, \beta=1/6$) gives $\omega\Delta t \le 2\sqrt{3}\approx 3.464$; average acceleration ($\gamma=1/2, \beta=1/4$) is unconditionally stable with $\rho_\infty=1$.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$M, C, K$`,
          short: 'Structural matrices',
          desc: R`Mass, viscous damping, and stiffness matrices of semi-discrete elastodynamics.`
        },
        {
          sym: R`$\beta, \gamma$`,
          short: 'Newmark parameters',
          desc: R`Displacement and velocity integration weights setting stability, order, and damping.`
        },
        {
          sym: R`$\alpha$`,
          short: 'HHT damping weight',
          desc: R`Stiffness-averaging weight $\alpha \in [-1/3, 0]$ controlling high-frequency dissipation.`
        },
        {
          sym: R`$\rho_\infty, \Delta T/T$`,
          short: 'Spectral radius & period error',
          desc: R`Asymptotic amplification at $\omega\Delta t\to\infty$ and relative numerical period elongation.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       14 · Operator Splitting & IMEX Schemes (Part III)
       ---------------------------------------------------------------------- */
    {
      id: 'splitting-imex',
      partId: 'part-3',
      layout: 'split',
      labId: 'splitting-imex-lab',
      title: 'Operator Splitting & IMEX Schemes',
      plainTitle: 'Operator Splitting & IMEX Schemes',
      lead: 'Decouple fast and slow physics with splitting or IMEX.',
      overviewHint: 'Lie-Trotter, Strang & IMEX-SBDF',
      badges: ['Strang O(Δt²)', 'IMEX-SBDF'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">Lie-Trotter &amp; Strang Splitting</span>
          <div class="eq-math">$$\begin{aligned} \Psi_{\Delta t}^{\mathrm{LT}} &= \varphi_{\Delta t}^{\mathcal{B}} \circ \varphi_{\Delta t}^{\mathcal{A}} \\ \Psi_{\Delta t}^{\mathrm{Strang}} &= \varphi_{\Delta t/2}^{\mathcal{A}} \circ \varphi_{\Delta t}^{\mathcal{B}} \circ \varphi_{\Delta t/2}^{\mathcal{A}} \end{aligned}$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">IMEX Partition &amp; SBDF2</span>
          <div class="eq-math">$$\begin{aligned} \dot{u} &= F_{\mathrm{ex}}(u) + F_{\mathrm{im}}(u) \\ \tfrac{3u^{n+1} - 4u^n + u^{n-1}}{2\Delta t} &= 2F_{\mathrm{ex}}(u^n) - F_{\mathrm{ex}}(u^{n-1}) + F_{\mathrm{im}}(u^{n+1}) \end{aligned}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag is-accent">Strang O(Δt²)</span>
          <span class="prop-tag">IMEX-SBDF2</span>
          <span class="prop-tag is-amber">Multiphysics</span>
        </div>
        <ul class="point-list">
          <li><strong>Lie-Trotter:</strong> Order 1 with commutator error $\tfrac{1}{2}\Delta t^2[\mathcal{B},\mathcal{A}]$.</li>
          <li><strong>Strang:</strong> Symmetric half-steps cancel $[\mathcal{A},\mathcal{B}]$, giving order 2.</li>
          <li><strong>IMEX:</strong> Diffusion implicit, nonlinear advection explicit.</li>
        </ul>
        <details class="math-drawer">
          <summary>BCH Proof &amp; IMEX-ARK</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$e^{\Delta t B}e^{\Delta t A} = \exp\!\left(\Delta t(A+B) + \tfrac{\Delta t^2}{2}[B,A] + \mathcal{O}(\Delta t^3)\right)$$</div>
            <div class="eq-math">$$e^{\frac{\Delta t}{2}A}e^{\Delta t B}e^{\frac{\Delta t}{2}A} = \exp\!\left(\Delta t(A+B) + \mathcal{O}(\Delta t^3)\right)$$</div>
            <p>Consecutive Strang half-steps merge into full interior steps ($\varphi_{\Delta t/2}^{\mathcal{A}}\circ\varphi_{\Delta t/2}^{\mathcal{A}} = \varphi_{\Delta t}^{\mathcal{A}}$), matching Lie-Trotter cost. IMEX-ARK pairs explicit $(\hat{A},\hat{b},c)$ and SDIRK $(A,b,c)$ tableaus to reach orders 2-5.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\varphi_{\Delta t}^{\mathcal{A}}, \varphi_{\Delta t}^{\mathcal{B}}$`,
          short: 'Sub-operator flows',
          desc: R`Exact or specialized propagators advancing individual physical terms $\mathcal{A}$ and $\mathcal{B}$.`
        },
        {
          sym: R`$[\mathcal{A}, \mathcal{B}]$`,
          short: 'Operator commutator',
          desc: R`Non-commutativity $\mathcal{A}\mathcal{B} - \mathcal{B}\mathcal{A}$ controlling splitting error; vanishes when operators commute.`
        },
        {
          sym: R`$F_{\mathrm{ex}}, F_{\mathrm{im}}$`,
          short: 'IMEX RHS split',
          desc: R`Non-stiff explicit component (advection) and stiff implicit component (diffusion/reaction).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       15 · Method of Lines: Spectrum in the Stability Plane (Part IV)
       ---------------------------------------------------------------------- */
    {
      id: 'mol-spectrum',
      partId: 'part-4',
      layout: 'split',
      labId: 'mol-spectrum-lab',
      title: 'Method of Lines: Spectrum in the Stability Plane',
      plainTitle: 'Method of Lines: Spectrum in the Stability Plane',
      lead: R`PDE stability reduces to fitting $\Delta t\,\lambda(A_h)$ inside $\mathcal{S}$.`,
      overviewHint: 'Spatial Eigenvalues in |R(z)| ≤ 1',
      badges: ['Semi-Discrete', 'Spectrum Fit'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">MOL System &amp; Inclusion</span>
          <div class="eq-math">$$\begin{aligned} \dot{\mathbf{u}} &= A_h\mathbf{u} + \mathbf{g}(t) \\ \Delta t\,\lambda_j(A_h) &\in \mathcal{S} = \{z \in \mathbb{C} \mid |R(z)| \le 1\} \;\;\forall j \end{aligned}$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">Periodic 1D Spatial Spectra</span>
          <div class="eq-math">$$\begin{aligned} \lambda_k^{\mathrm{diff}} &= -\frac{4\alpha}{\Delta x^2}\sin^2\!\left(\frac{k\Delta x}{2}\right) \\ \lambda_k^{\mathrm{cent}} &= -i\frac{a}{\Delta x}\sin(k\Delta x) \\ \lambda_k^{\mathrm{upw}} &= -\frac{a}{\Delta x}\bigl(1 - e^{-ik\Delta x}\bigr) \end{aligned}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag is-accent">Semi-Discrete</span>
          <span class="prop-tag is-blue">Δt·λ ∈ S</span>
          <span class="prop-tag">Non-Normal</span>
        </div>
        <ul class="point-list">
          <li><strong>Diffusion:</strong> $\mathbb{R}_{\le 0}$ spectrum scales stiffly as $\mathcal{O}(\Delta x^{-2})$.</li>
          <li><strong>Central:</strong> Pure $i\mathbb{R}$ fails FE/RK2; RK3/RK4 stabilize it.</li>
          <li><strong>Upwind:</strong> Circular spectrum fits FE disk for $\nu \le 1$.</li>
        </ul>
        <details class="math-drawer">
          <summary>Step Bounds &amp; Pseudospectra</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\text{FE Diffusion: } \frac{\alpha\Delta t}{\Delta x^2} \le \frac{1}{2}; \qquad \text{RK4 Central Adv.: } \frac{|a|\Delta t}{\Delta x} \le 2\sqrt{2} \approx 2.8284$$</div>
            <p>For non-normal spatial operators (such as advection-diffusion with Dirichlet inflow/outflow BCs), eigenvalues alone can underestimate transient amplification; $\varepsilon$-pseudospectra $\Lambda_\varepsilon(A_h)$ govern finite-time stability.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$A_h$`,
          short: 'Semi-discrete operator',
          desc: R`Spatial finite-difference or FEM matrix generated by discretizing space with continuous time.`
        },
        {
          sym: R`$\lambda_j(A_h)$`,
          short: 'Discrete spectrum',
          desc: R`Eigenvalues of $A_h$ whose scaled positions $\Delta t\,\lambda_j$ must fit inside $\mathcal{S}$.`
        },
        {
          sym: R`$\Delta x$`,
          short: 'Grid spacing',
          desc: R`Spatial mesh width setting spectral radius scaling ($\Delta x^{-1}$ hyperbolic, $\Delta x^{-2}$ parabolic).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       16 · Von Neumann Analysis, CFL & Dispersion (Part IV)
       ---------------------------------------------------------------------- */
    {
      id: 'von-neumann',
      partId: 'part-4',
      layout: 'split',
      labId: 'von-neumann-cfl-lab',
      title: 'Von Neumann Analysis, CFL & Dispersion',
      plainTitle: 'Von Neumann Analysis, CFL & Dispersion',
      lead: R`Fourier gain $G(k\Delta x)$ measures CFL bounds, dissipation, and dispersion.`,
      overviewHint: 'G(ξ), CFL, Dissipation & Dispersion',
      badges: ['CFL Bound', 'Dispersion'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">Fourier Mode Stability</span>
          <div class="eq-math">$$u_j^n = G(\xi)^n e^{ij\xi}, \quad \xi = k\Delta x \in [-\pi, \pi], \qquad |G(\xi)| \le 1$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">Canonical Factors</span>
          <div class="eq-math">$$\begin{aligned} G_{\mathrm{Upw}}(\xi) &= 1 - \nu(1 - e^{-i\xi}) \\ G_{\mathrm{LW}}(\xi) &= 1 - i\nu\sin\xi - \nu^2(1 - \cos\xi) \\ G_{\mathrm{FTCS}}(\xi) &= 1 - 4r\sin^2(\xi/2) \\ G_{\mathrm{CN}}(\xi) &= \frac{1 - 2r\sin^2(\xi/2)}{1 + 2r\sin^2(\xi/2)} \end{aligned}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag is-accent">CFL |ν| ≤ 1</span>
          <span class="prop-tag is-blue">FTCS r ≤ ½</span>
          <span class="prop-tag">Wave Errors</span>
        </div>
        <ul class="point-list">
          <li><strong>Hyperbolic:</strong> Upwind, Lax-Friedrichs, and Lax-Wendroff need $|\nu| \le 1$.</li>
          <li><strong>Parabolic:</strong> FTCS needs $r \le \tfrac{1}{2}$; CN is unconditional.</li>
          <li><strong>Errors:</strong> $|G| \lt 1$ dissipates; phase lag disperses waves.</li>
        </ul>
        <details class="math-drawer">
          <summary>Lax-Friedrichs &amp; Phase Speed</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$G_{\mathrm{LF}}(\xi) = \cos\xi - i\nu\sin\xi, \qquad |G_{\mathrm{LW}}(\xi)|^2 = 1 - 4\nu^2(1-\nu^2)\sin^4(\xi/2), \qquad \frac{c_{\mathrm{num}}}{a} = -\frac{\arg G(\xi)}{\nu\xi}$$</div>
            <p>The CFL condition is necessary for stability, requiring the numerical domain of dependence to contain the physical one; FTCS advection fails for every $\nu \gt 0$. Upwind and Lax-Friedrichs are dissipative (smearing fronts); Lax-Wendroff is dispersive (trailing ripples).</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\xi = k\Delta x$`,
          short: 'Grid wavenumber',
          desc: R`Dimensionless spatial Fourier frequency ranging from $0$ (long waves) to $\pi$ (Nyquist grid mode).`
        },
        {
          sym: R`$G(\xi)$`,
          short: 'Amplification factor',
          desc: R`Complex per-step Fourier multiplier; $|G|$ measures amplitude damping and $\arg G$ measures phase speed.`
        },
        {
          sym: R`$\nu = a\Delta t/\Delta x$`,
          short: 'Courant number',
          desc: R`Advective CFL ratio of physical wave travel per step to grid cell width.`
        },
        {
          sym: R`$r = \alpha\Delta t/\Delta x^2$`,
          short: 'Diffusion number',
          desc: R`Parabolic stability number ($r \le 1/2$ for explicit 1D FTCS diffusion).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       17 · Parallel-in-Time: Parareal Integrators (Part IV)
       ---------------------------------------------------------------------- */
    {
      id: 'parareal',
      partId: 'part-4',
      layout: 'split',
      labId: 'parareal-lab',
      title: 'Parallel-in-Time: Parareal Integrators',
      plainTitle: 'Parallel-in-Time: Parareal Integrators',
      lead: R`Coarse-fine predictor-corrector parallelizes time stepping across $N_t$ slices.`,
      overviewHint: 'Parareal G/F Iteration & Speedup',
      badges: ['Parallel-in-Time', 'Iterative PinT'],
      contentHtml: R`
        <div class="eq-card">
          <span class="eq-card-label">Parareal Iteration</span>
          <div class="eq-math">$$\begin{aligned} U_{n+1}^{k+1} &= \mathcal{G}(U_n^{k+1}) + \mathcal{F}(U_n^k) - \mathcal{G}(U_n^k) \\ U_n^0 &= \mathcal{G}^n(U_0) \end{aligned}$$</div>
        </div>
        <div class="eq-card is-accent">
          <span class="eq-card-label">Parallel Speedup Bound</span>
          <div class="eq-math">$$S(N_t, K) = \frac{N_t}{K + (K+1)N_t\,(C_{\mathcal{G}}/C_{\mathcal{F}})} \lt \frac{N_t}{K}$$</div>
        </div>
        <div class="tag-strip">
          <span class="prop-tag">Serial G</span>
          <span class="prop-tag is-accent">Parallel F</span>
          <span class="prop-tag is-blue">K ≤ Nt</span>
        </div>
        <ul class="point-list">
          <li><strong>Concurrency:</strong> Serial coarse $\mathcal{G}$; concurrent fine $\mathcal{F}$ slices.</li>
          <li><strong>Exactness:</strong> Locks exact fine state for $n \le k$.</li>
          <li><strong>Regime:</strong> Fast on diffusion; phase-sensitive on waves.</li>
        </ul>
        <details class="math-drawer">
          <summary>Finite Termination Proof</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$U_n^k = U_n^{\mathrm{fine}} \quad \forall\, n \le k \;\Longrightarrow\; \text{exact convergence in } K \le N_t \text{ iterations}$$</div>
            <p>Viewing Parareal as multiple shooting with an approximate coarse Jacobian $\mathcal{G}$ explains superlinear convergence on dissipative parabolic PDEs (typically $K = 2\text{-}5$) and phase-beat slowdown on purely oscillatory hyperbolic systems (Gander &amp; Vandewalle 2007).</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\mathcal{G}, \mathcal{F}$`,
          short: 'Coarse & fine propagators',
          desc: R`Fast serial coarse solver $\mathcal{G}$ (step $\Delta T$) and accurate parallel fine solver $\mathcal{F}$ (step $\delta t$).`
        },
        {
          sym: R`$N_t, K$`,
          short: 'Slices & iterations',
          desc: R`Number of parallel time subintervals $N_t$ and Parareal correction sweeps $K$.`
        },
        {
          sym: R`$C_{\mathcal{G}}/C_{\mathcal{F}}$`,
          short: 'Cost ratio',
          desc: R`Wall-time ratio of one coarse slice solve to one fine slice solve (must satisfy $C_{\mathcal{G}}/C_{\mathcal{F}} \ll 1/N_t$).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       18 · Interactive Integrator Benchmark & Pareto Front (Lab-Wide)
       ---------------------------------------------------------------------- */
    {
      id: 'benchmark-selector',
      partId: 'synthesis',
      layout: 'lab-wide',
      labId: 'method-selector-lab',
      title: 'Integrator Benchmark & Work-Precision Pareto Front',
      plainTitle: 'Integrator Benchmark & Pareto Front',
      lead: 'Compare global error against computational work across five physical regimes.',
      overviewHint: 'Work-Precision Pareto Workbench',
      badges: ['Pareto Front', '5 Benchmarks'],
      contentHtml: R`
        <div class="eq-card is-accent">
          <span class="eq-card-label">Asymptotic Work-Precision Law</span>
          <div class="eq-math">$$\|e(T)\| \sim C\,W^{-p} \;\Longleftrightarrow\; \log\|e(T)\| \approx \log C - p\log W$$</div>
        </div>
      `,
      symbols: [
        {
          sym: R`$W$`,
          short: 'Computational work',
          desc: R`Total RHS evaluations (explicit) or weighted Jacobian/linear solve cost (implicit) to reach $T$.`
        },
        {
          sym: R`$\|e(T)\|$`,
          short: 'Endpoint global error',
          desc: R`Global trajectory error measured against exact or tight-tolerance reference solution at $t=T$.`
        },
        {
          sym: R`$p$`,
          short: 'Effective slope',
          desc: R`Negative log-log work-precision slope; drops under stiffness or order reduction.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       19 · Method Atlas & Selection Guide (Atlas)
       ---------------------------------------------------------------------- */
    {
      id: 'method-atlas',
      partId: 'synthesis',
      layout: 'atlas',
      labId: null,
      itemNoun: 'Families',
      title: 'Method Atlas & Selection Guide',
      plainTitle: 'Method Atlas & Selection Guide',
      lead: 'Sixteen time-integration families organized by stability, stiffness, geometry, and PDEs.',
      overviewHint: '16 Families Across 4 Parts',
      badges: ['16 Families', 'Selection Guide'],
      symbols: [
        {
          sym: R`$\text{A / L / B-Stable}$`,
          short: 'Stability hierarchy',
          desc: R`Linear left-plane (A), infinite damping (L), and nonlinear contractive (B) stability classes.`
        },
        {
          sym: R`$\text{ERK / IRK / LMM}$`,
          short: 'Integrator classes',
          desc: R`Explicit Runge-Kutta, Implicit Runge-Kutta, and Linear Multistep method families.`
        },
        {
          sym: R`$\text{PinT / IMEX}$`,
          short: 'Advanced paradigms',
          desc: R`Parallel-in-time (Parareal) and partitioned implicit-explicit time integration.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       20 · References & Further Reading (Closing)
       ---------------------------------------------------------------------- */
    {
      id: 'references',
      partId: 'synthesis',
      layout: 'closing',
      labId: null,
      title: 'References & Further Reading',
      plainTitle: 'References & Further Reading',
      lead: 'Foundational numerical analysis monographs, Parareal papers, and Stanford ME 300C notes.',
      overviewHint: '8 Verified Classic Texts & Notes',
      badges: ['8 References', 'ME 300C Notes'],
      symbols: [
        {
          sym: R`$\text{HNW I \& II}$`,
          short: 'Hairer-Nørsett-Wanner',
          desc: R`Standard reference monographs for nonstiff, stiff, and DAE Runge-Kutta and multistep theory.`
        },
        {
          sym: R`$\text{HLW}$`,
          short: 'Hairer-Lubich-Wanner',
          desc: R`Standard monograph on symplectic and geometric numerical integration.`
        },
        {
          sym: R`$\text{ME 300C}$`,
          short: 'Companion course notes',
          desc: R`Hanfeng Zhai's public Stanford Numerical Methods for Engineering notes PDF.`
        }
      ]
    }
  ];

  const atlasGroups = [
    {
      partId: 'part-1',
      kicker: 'Part I',
      title: 'Stability & Explicit RK',
      items: [
        {
          code: 'FE',
          title: 'Forward Euler (θ = 0)',
          metaTag: 'p = 1 · |1 + z| ≤ 1 · Explicit baseline',
          targetId: 'theta-method'
        },
        {
          code: 'CN',
          title: 'Trapezoidal / Crank-Nicolson (θ = ½)',
          metaTag: 'p = 2 · A-stable · |R(∞)| = 1',
          targetId: 'theta-method'
        },
        {
          code: 'RK4',
          title: 'Classical RK4 & SSP-RK3',
          metaTag: 'p = 4 / 3 · Explicit · |Im(z)| ≤ 2.828',
          targetId: 'explicit-rk'
        },
        {
          code: 'DOPRI',
          title: 'Embedded BS23, RKF45 & DOPRI5(4)',
          metaTag: 'p = 3(2)–5(4) · FSAL + PI adaptive',
          targetId: 'adaptive-rk'
        }
      ]
    },
    {
      partId: 'part-2',
      kicker: 'Part II',
      title: 'Multistep & Stiff Solvers',
      items: [
        {
          code: 'AB/AM',
          title: 'Adams-Bashforth & Adams-Moulton',
          metaTag: 'p = k / k+1 · Zero-stable · 1 RHS/step',
          targetId: 'lmm-root'
        },
        {
          code: 'BDF',
          title: 'Backward Differentiation (BDF1–6)',
          metaTag: 'p = 1–6 · A(α) & L(α)-stable · Stiff PDEs',
          targetId: 'bdf-methods'
        },
        {
          code: 'IRK',
          title: 'Gauss-Legendre & Radau IIA',
          metaTag: 'p = 2s / 2s−1 · B-stable · Radau L-stable',
          targetId: 'irk-sdirk'
        },
        {
          code: 'SDIRK',
          title: 'SDIRK & ESDIRK (Alexander, TR-BDF2)',
          metaTag: 'p = 2–5 · L-stable · 1 LU reuse/step',
          targetId: 'irk-sdirk'
        }
      ]
    },
    {
      partId: 'part-3',
      kicker: 'Part III',
      title: 'Structure & Multiphysics',
      items: [
        {
          code: 'Verlet',
          title: 'Symplectic Euler & Störmer-Verlet',
          metaTag: 'p = 1–2 · Symplectic · ωΔt < 2',
          targetId: 'symplectic'
        },
        {
          code: 'Nmk',
          title: 'Newmark-β (Central & Avg. Accel.)',
          metaTag: 'p = 2 (γ = ½) · 2β ≥ γ ≥ ½ uncond.',
          targetId: 'newmark-hht'
        },
        {
          code: 'HHT-α',
          title: 'HHT-α & Generalized-α',
          metaTag: 'p = 2 · Uncond. · ρ∞ = (1+α)/(1−α)',
          targetId: 'newmark-hht'
        },
        {
          code: 'IMEX',
          title: 'Lie-Trotter, Strang & IMEX-SBDF',
          metaTag: 'p = 1–2+ · Stiff implicit, adv. explicit',
          targetId: 'splitting-imex'
        }
      ]
    },
    {
      partId: 'part-4',
      kicker: 'Part IV',
      title: 'PDEs & Parallel-in-Time',
      items: [
        {
          code: 'MOL',
          title: 'Method of Lines Spectral Pairing',
          metaTag: 'Semi-discrete · Δt·λ(Ah) ∈ S',
          targetId: 'mol-spectrum'
        },
        {
          code: 'Upw',
          title: '1st-Order Upwind & Lax-Friedrichs',
          metaTag: 'p = 1 · CFL |ν| ≤ 1 · Monotone',
          targetId: 'von-neumann'
        },
        {
          code: 'LW',
          title: 'Lax-Wendroff & FTCS/CN Diffusion',
          metaTag: 'p = 2 / 1 · |ν| ≤ 1 · FTCS r ≤ ½',
          targetId: 'von-neumann'
        },
        {
          code: 'PinT',
          title: 'Parareal Parallel-in-Time',
          metaTag: 'Matches fine F · Speedup S < Nt / K',
          targetId: 'parareal'
        }
      ]
    }
  ];

  const allSymbols = [
    {
      sym: R`$\Delta t, t_n, y_n$`,
      desc: R`Time step size, discrete grid time $t_n = t_0 + n\Delta t$, and numerical state approximation.`,
      part: 'Part I · Stability & RK'
    },
    {
      sym: R`$\tau_{n+1}, e_n$`,
      desc: R`Local truncation error $\mathcal{O}(\Delta t^p)$ and global trajectory error $y(t_n) - y_n$.`,
      part: 'Part I · Stability & RK'
    },
    {
      sym: R`$\lambda, z = \lambda\Delta t$`,
      desc: R`Linearized Jacobian eigenvalue $\lambda \in \mathbb{C}$ and dimensionless stability coordinate $z$.`,
      part: 'Part I · Stability & RK'
    },
    {
      sym: R`$R(z), \mathcal{S}$`,
      desc: R`Stability amplification function $y_{n+1}=R(z)y_n$ and absolute stability region $\{z : |R(z)| \le 1\}$.`,
      part: 'Part I · Stability & RK'
    },
    {
      sym: R`$\theta \in [0,1]$`,
      desc: R`Implicitness weight in $\theta$-method: $0$ Forward Euler, $1/2$ Crank-Nicolson, $1$ Backward Euler.`,
      part: 'Part I · Stability & RK'
    },
    {
      sym: R`$A, b, c, s$`,
      desc: R`Runge-Kutta Butcher tableau coefficients $(A, b, c)$ and stage count $s$.`,
      part: 'Part I · Stability & RK'
    },
    {
      sym: R`$\mathrm{err}_{n+1}, \mathrm{atol}, \mathrm{rtol}$`,
      desc: R`Scaled embedded local error norm and user absolute/relative error tolerances.`,
      part: 'Part I · Stability & RK'
    },
    {
      sym: R`$\mathrm{FSAL}$`,
      desc: R`First Same As Last property reusing the final RK stage as the next step's first stage.`,
      part: 'Part I · Stability & RK'
    },
    {
      sym: R`$\rho(\zeta), \sigma(\zeta)$`,
      desc: R`First and second characteristic polynomials of a $k$-step linear multistep method.`,
      part: 'Part II · Multistep & Stiff'
    },
    {
      sym: R`$\zeta_i$`,
      desc: R`Characteristic roots of $\rho(\zeta)-z\sigma(\zeta)=0$; zero-stability demands $|\zeta_i(0)| \le 1$ (simple on unit circle).`,
      part: 'Part II · Multistep & Stiff'
    },
    {
      sym: R`$z(\theta) = \rho(e^{i\theta})/\sigma(e^{i\theta})$`,
      desc: R`Boundary locus tracing the image of the unit circle on the complex stability plane.`,
      part: 'Part II · Multistep & Stiff'
    },
    {
      sym: R`$\alpha$`,
      desc: R`$A(\alpha)$-stability wedge half-angle containing $\{z : |\arg(-z)| \lt \alpha\}$ ($90^\circ$ down to $17.8^\circ$ for BDF1-6).`,
      part: 'Part II · Multistep & Stiff'
    },
    {
      sym: R`$\kappa_s$`,
      desc: R`Stiffness ratio $\max_i|\operatorname{Re}(\lambda_i)| / \min_i|\operatorname{Re}(\lambda_i)| \gg 1$ across decaying modes.`,
      part: 'Part II · Multistep & Stiff'
    },
    {
      sym: R`$R(\infty)$`,
      desc: R`Infinite-stiffness amplification $\lim_{\operatorname{Re}(z)\to -\infty} R(z)$; equals $0$ for L-stable schemes.`,
      part: 'Part II · Multistep & Stiff'
    },
    {
      sym: R`$\gamma$`,
      desc: R`Constant diagonal Butcher entry $a_{ii}=\gamma$ allowing single-matrix LU reuse in SDIRK.`,
      part: 'Part II · Multistep & Stiff'
    },
    {
      sym: R`$q$`,
      desc: R`Internal stage order of an implicit RK method governing stiff order reduction.`,
      part: 'Part II · Multistep & Stiff'
    },
    {
      sym: R`$H(q,p), \tilde{H}$`,
      desc: R`Canonical Hamiltonian energy and modified shadow Hamiltonian preserved by symplectic maps.`,
      part: 'Part III · Structure & Split'
    },
    {
      sym: R`$\mathrm{d}q \wedge \mathrm{d}p, J$`,
      desc: R`Canonical symplectic 2-form and skew-symmetric structure matrix $J$.`,
      part: 'Part III · Structure & Split'
    },
    {
      sym: R`$M, C, K$`,
      desc: R`Structural mass, viscous damping, and stiffness matrices in $M\ddot{u}+C\dot{u}+Ku=F$.`,
      part: 'Part III · Structure & Split'
    },
    {
      sym: R`$\beta, \gamma$`,
      desc: R`Newmark acceleration and velocity parameters (unconditionally stable for $2\beta \ge \gamma \ge 1/2$).`,
      part: 'Part III · Structure & Split'
    },
    {
      sym: R`$\alpha_{\mathrm{HHT}}, \rho_\infty$`,
      desc: R`HHT-$\alpha$ weight ($[-1/3, 0]$) and high-frequency spectral radius $\rho_\infty = (1+\alpha)/(1-\alpha)$.`,
      part: 'Part III · Structure & Split'
    },
    {
      sym: R`$\Delta T / T$`,
      desc: R`Relative numerical period elongation of a discrete harmonic oscillator mode.`,
      part: 'Part III · Structure & Split'
    },
    {
      sym: R`$\varphi_{\Delta t}^{\mathcal{A}}, [\mathcal{A},\mathcal{B}]$`,
      desc: R`Sub-operator flow propagator and Lie commutator governing splitting accuracy.`,
      part: 'Part III · Structure & Split'
    },
    {
      sym: R`$F_{\mathrm{ex}}, F_{\mathrm{im}}$`,
      desc: R`Explicit non-stiff and implicit stiff RHS partitions in IMEX integrators.`,
      part: 'Part III · Structure & Split'
    },
    {
      sym: R`$A_h, \lambda(A_h)$`,
      desc: R`Semi-discrete Method of Lines spatial matrix and its discrete eigenvalue spectrum.`,
      part: 'Part IV · PDEs & Parareal'
    },
    {
      sym: R`$\xi = k\Delta x$`,
      desc: R`Dimensionless spatial Fourier wavenumber on a uniform grid ($\xi \in [-\pi, \pi]$).`,
      part: 'Part IV · PDEs & Parareal'
    },
    {
      sym: R`$G(\xi)$`,
      desc: R`Von Neumann Fourier amplification factor; $|G(\xi)| \le 1$ guarantees non-growing modes.`,
      part: 'Part IV · PDEs & Parareal'
    },
    {
      sym: R`$\nu = a\Delta t/\Delta x$`,
      desc: R`Advective Courant (CFL) number controlling explicit hyperbolic stability.`,
      part: 'Part IV · PDEs & Parareal'
    },
    {
      sym: R`$r = \alpha\Delta t/\Delta x^2$`,
      desc: R`Parabolic diffusion number ($r \le 1/2$ for explicit 1D FTCS diffusion).`,
      part: 'Part IV · PDEs & Parareal'
    },
    {
      sym: R`$\mathcal{G}, \mathcal{F}$`,
      desc: R`Coarse serial and fine parallel propagators inside the Parareal iteration.`,
      part: 'Part IV · PDEs & Parareal'
    },
    {
      sym: R`$N_t, K$`,
      desc: R`Parallel time slices (processors) and Parareal iterations (speedup bounded by $N_t/K$).`,
      part: 'Part IV · PDEs & Parareal'
    },
    {
      sym: R`$W, \|e(T)\|$`,
      desc: R`Computational work (RHS evaluations or linear solves) and endpoint error on Pareto plots.`,
      part: 'Part IV · PDEs & Parareal'
    }
  ];

  const references = [
    {
      kind: 'ODE Monograph I & II',
      title: 'Solving Ordinary Differential Equations I (Nonstiff) & II (Stiff and DAE)',
      citation: 'E. Hairer, S. P. Nørsett & G. Wanner (Vol. I, 2nd rev. ed., Springer, 1993); E. Hairer & G. Wanner (Vol. II, 2nd rev. ed., Springer, 1996).',
      url: null
    },
    {
      kind: 'Geometric Integration',
      title: 'Geometric Numerical Integration: Structure-Preserving Algorithms for ODEs',
      citation: 'E. Hairer, C. Lubich & G. Wanner, 2nd ed., Springer Series in Computational Mathematics, Vol. 31 (2006).',
      url: null
    },
    {
      kind: 'Finite Differences & PDEs',
      title: 'Finite Difference Methods for Ordinary and Partial Differential Equations',
      citation: 'R. J. LeVeque, Steady-State and Time-Dependent Problems, SIAM (2007).',
      url: null
    },
    {
      kind: 'Runge-Kutta Theory',
      title: 'Numerical Methods for Ordinary Differential Equations',
      citation: 'J. C. Butcher, 3rd ed., John Wiley & Sons (2016).',
      url: null
    },
    {
      kind: 'Structural Dynamics',
      title: 'The Finite Element Method: Linear Static and Dynamic FEA (Chapter 9)',
      citation: 'T. J. R. Hughes, Prentice-Hall (1987) / Dover Publications (2000), Ch. 9: Parabolic and Hyperbolic Problems.',
      url: null
    },
    {
      kind: 'Stiff ODEs & DAEs',
      title: 'Computer Methods for Ordinary Differential Equations and Differential-Algebraic Equations',
      citation: 'U. M. Ascher & L. R. Petzold, SIAM (1998).',
      url: null
    },
    {
      kind: 'Parallel-in-Time',
      title: 'Parareal Algorithm & Convergence Analysis',
      citation: 'J.-L. Lions, Y. Maday & G. Turinici, C. R. Acad. Sci. Paris 332(7):661-668 (2001); M. J. Gander & S. Vandewalle, SIAM J. Sci. Comput. 29(2):556-578 (2007).',
      url: null
    },
    {
      kind: 'Companion Course Notes',
      title: 'Numerical Methods for Engineering (Stanford ME 300C)',
      citation: 'Hanfeng Zhai, Stanford University public lecture notes PDF.',
      url: 'https://hanfengzhai.com/file/teaching/notes/ME300C_NumMeth.pdf',
      linkLabel: 'ME 300C PDF'
    }
  ];

  EduDeck.DECK_DATA = {
    meta,
    parts,
    slides,
    atlasGroups,
    allSymbols,
    references
  };
})();
