/* ==========================================================================
   Time-Integration Methods & Stability: Serene 36-Slide Minimal-Text Deck
   36 Slides · 17 Interactive Numerical Labs · 32 Curated Notation Symbols
   One focal equation, key-symbol strip, and one-sentence takeaway per slide.
   ========================================================================== */

(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const R = String.raw;

  const meta = {
    title: 'Time-Integration Methods & Stability',
    brandCode: 'TIME-INT',
    institution: 'Educational Tools · Numerical Methods',
    badgeText: '36 Slides · 17 Labs',
    heroKicker: 'EDUCATIONAL TOOLS · NUMERICAL METHODS · 36 SLIDES · 17 LABS',
    author: 'Hanfeng Zhai',
    department: 'Department of Mechanical Engineering, Stanford University',
    themeStorageKey: 'timeint_theme',
    notesUrl: 'https://hanfengzhai.com/note',
    siteHomeUrl: 'https://hanfengzhai.com/',
    siteHomeLabel: 'Home',
    heroSubtitle: 'Marching y′ = f(t, y) forward in time without blowing up, stalling on stiffness, or drifting off.',
    heroCtaLabel: 'Explore Slides →',
    heroSecondaryCta: { label: 'Method Atlas', targetId: 'method-atlas' },
    heroHint: 'Move pointer across the complex z-plane to probe |R(z)| and live ODE trajectories.',
    heroLinks: [
      { label: 'ME 300C Notes PDF', url: 'https://hanfengzhai.com/file/teaching/notes/ME300C_NumMeth.pdf' },
      { label: 'Notes Page', url: 'https://hanfengzhai.com/note' }
    ],
    overviewTitle: 'Time-Integration Methods & Stability (36 Slides)',
    atlasCta: {
      label: 'ME 300C Notes (PDF)',
      url: 'https://hanfengzhai.com/file/teaching/notes/ME300C_NumMeth.pdf'
    },
    closingKicker: 'Educational Tools · Numerical Methods',
    closingHeading: 'Thank you.',
    closingSub: 'Explore all 17 numerical labs, open the notation glossary with <kbd>S</kbd>, or press <kbd>T</kbd> to switch Light Paper and Dark Studio themes.',
    helpTip: 'Tip: Drag points directly in the complex stability plane or tune Δt, θ, CFL, and stiffness sliders. Manual interaction pauses autoplay.'
  };

  const parts = {
    intro: {
      label: 'The Problem',
      shortLabel: 'Problem'
    },
    'part-1': {
      label: 'Part I · Accuracy, Stability & Explicit RK',
      shortLabel: 'Part I · Stability & RK'
    },
    'part-2': {
      label: 'Part II · Solving Stiff Systems',
      shortLabel: 'Part II · Stiff Solvers'
    },
    'part-3': {
      label: 'Part III · Preserving Energy & Multiphysics',
      shortLabel: 'Part III · Structure & Split'
    },
    'part-4': {
      label: 'Part IV · Marching PDEs & Parallel-in-Time',
      shortLabel: 'Part IV · PDEs & Parareal'
    },
    synthesis: {
      label: 'Benchmarks & Selection',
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
      labConfig: {},
      title: 'Time-Integration Methods & Stability',
      plainTitle: 'Time-Integration Methods & Stability',
      subtitle: 'Marching y′ = f(t, y) forward in time without blowing up, stalling on stiffness, or drifting off.',
      overviewHint: 'Title & Live Stability Gallery',
      lectureBadges: ['36 Slides · 17 Labs'],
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
       02 · The Problem: Marching y' = f(t, y) in Time
       ---------------------------------------------------------------------- */
    {
      id: 'ivp-map',
      partId: 'intro',
      layout: 'split',
      labId: 'ivp-discretization-lab',
      labConfig: { view: 'trajectory' },
      title: R`The Problem: Marching $\dot{y} = f(t, y)$`,
      plainTitle: 'The problem: marching y\' = f(t, y)',
      overviewHint: 'Target IVP & Discrete Flow Map',
      lectureBadges: ['The Problem', 'Discrete Flow'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Target Initial Value Problem</div>
          <div class="eq-math">$$\begin{aligned} \dot{y} &= f(t, y), \quad y(t_0) = y_0 \\ y_{n+1} &= \Phi_{\Delta t}(y_n) \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$f(t, y)$</span> vector field</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\Delta t$</span> time step</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\Phi_{\Delta t}$</span> discrete map</span>
          </div>
        </div>
        <p class="slide-takeaway">Our task is to turn smooth motion $\dot{y} = f(t,y)$ into discrete jumps $\Phi_{\Delta t}$ without blowing up, stalling, or drifting.</p>
      `,
      symbols: [
        {
          sym: R`$\Phi_{\Delta t}$`,
          short: 'Discrete propagator',
          desc: R`One-step numerical flow map advancing $y_n$ across interval $\Delta t$.`
        },
        {
          sym: R`$f(t, y)$`,
          short: 'Vector field',
          desc: R`Right-hand-side rate governing continuous state evolution $\dot{y} = f(t, y)$.`
        },
        {
          sym: R`$\Delta t$`,
          short: 'Time step',
          desc: R`Temporal step size $t_{n+1} - t_n$ separating consecutive discrete states.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       03 · Solving the Time-Stepping Challenges (6 Clickable Sections)
       ---------------------------------------------------------------------- */
    {
      id: 'roadmap',
      partId: 'intro',
      layout: 'index',
      labId: null,
      labConfig: null,
      title: 'How We Solve It: Six Stages',
      plainTitle: 'How we solve it: six stages',
      lead: 'Each stage tackles one failure mode: truncation error, explicit instability, stiffness, energy drift, and PDE CFL limits.',
      overviewHint: '6 Problem-Solving Stages',
      lectureBadges: ['4 Parts', '36 Slides'],
      outlineItems: [
        {
          partId: 'part-1',
          partTag: 'Stage 1',
          title: 'Accuracy & Stability Limits',
          summary: R`Local truncation error, Dahlquist plane $R(z)$, and explicit vs. implicit Euler.`,
          targetId: 'lte-global-error'
        },
        {
          partId: 'part-1',
          partTag: 'Stage 2',
          title: 'Higher Order & Adaptive RK',
          summary: R`Multi-stage Runge-Kutta tableaus, embedded error pairs, and PI step control.`,
          targetId: 'rk-stages'
        },
        {
          partId: 'part-2',
          partTag: 'Stage 3',
          title: 'Solving Stiff Systems',
          summary: R`Why explicit blows up, L-stability, BDF wedges, Gauss, Radau, and SDIRK.`,
          targetId: 'stiffness-ratio'
        },
        {
          partId: 'part-3',
          partTag: 'Stage 4',
          title: 'Preserving Energy & Splitting',
          summary: R`Verlet shadow energy, Newmark-$\beta$, HHT-$\alpha$, Strang splitting, and IMEX.`,
          targetId: 'hamiltonian-symplectic'
        },
        {
          partId: 'part-4',
          partTag: 'Stage 5',
          title: 'Marching PDEs & Parareal',
          summary: R`Method of Lines spectra, Von Neumann $G(\xi)$, CFL dispersion, and Parareal.`,
          targetId: 'mol-spatial-spectrum'
        },
        {
          partId: 'synthesis',
          partTag: 'Stage 6',
          title: 'Benchmarks & Method Atlas',
          summary: R`Pareto work-precision fronts across 5 problems and 16 integrator families.`,
          targetId: 'benchmark-selector'
        }
      ],
      symbols: []
    },

    /* ----------------------------------------------------------------------
       04 · Local Truncation vs. Global Error
       ---------------------------------------------------------------------- */
    {
      id: 'lte-global-error',
      partId: 'part-1',
      layout: 'split',
      labId: 'ivp-discretization-lab',
      labConfig: { view: 'error' },
      title: 'Local Truncation vs. Global Error',
      plainTitle: 'Local Truncation vs. Global Error',
      overviewHint: 'Order p Convergence & Equivalence',
      lectureBadges: ['Order p', 'Equivalence'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Error Accumulation Law</div>
          <div class="eq-math">$$\begin{aligned} \tau_n &= \mathcal{O}(\Delta t^{p+1}) \\ \|e_N\| &= \|y(t_N) - y_N\| = \mathcal{O}(\Delta t^p) \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\tau_n$</span> one-step defect</span>
            <span class="eq-key-item"><span class="eq-key-sym">$e_N$</span> global error</span>
            <span class="eq-key-item"><span class="eq-key-sym">$p$</span> convergence order</span>
          </div>
        </div>
        <p class="slide-takeaway">Adding $N \propto 1/\Delta t$ small step errors lowers global accuracy by one power of $\Delta t$.</p>
        <details class="math-drawer">
          <summary>Discrete Gronwall Bound</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\|e_N\| \le \frac{e^{L(t_N - t_0)} - 1}{L}\max_{1 \le n \le N}\frac{\|\tau_n\|}{\Delta t} = \mathcal{O}(\Delta t^p)$$</div>
            <p>With Lipschitz constant $L$, consistency plus zero-stability is necessary and sufficient for convergence (Dahlquist and Lax-Richtmyer equivalence).</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\tau_n$`,
          short: 'Local truncation error',
          desc: R`One-step defect $y(t_n) - \Phi_{\Delta t}(y(t_{n-1})) = \mathcal{O}(\Delta t^{p+1})$ on the exact solution.`
        },
        {
          sym: R`$e_N$`,
          short: 'Global error',
          desc: R`Accumulated trajectory error $y(t_N) - y_N$ after $N$ discrete steps.`
        },
        {
          sym: R`$L$`,
          short: 'Lipschitz constant',
          desc: R`Continuity bound $\|f(t,u)-f(t,v)\| \le L\|u-v\|$ controlling error growth.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       05 · The Dahlquist Test Equation
       ---------------------------------------------------------------------- */
    {
      id: 'dahlquist-test',
      partId: 'part-1',
      layout: 'split',
      labId: 'dahlquist-stability-lab',
      labConfig: { view: 'iterates' },
      title: 'The Dahlquist Test Equation',
      plainTitle: 'The Dahlquist Test Equation',
      overviewHint: 'Linear Amplification Factor R(z)',
      lectureBadges: ['Test ODE'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Scalar Amplification</div>
          <div class="eq-math">$$\begin{aligned} \dot{y} &= \lambda y, \qquad z = \lambda\Delta t \\ y_{n+1} &= R(z)\,y_n \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\lambda \in \mathbb{C}$</span> eigenvalue</span>
            <span class="eq-key-item"><span class="eq-key-sym">$z$</span> scaled step</span>
            <span class="eq-key-item"><span class="eq-key-sym">$R(z)$</span> gain factor</span>
          </div>
        </div>
        <p class="slide-takeaway">Every linear system splits into simple modes, each multiplied by one gain $R(z)$ per step.</p>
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
          desc: R`Dimensionless stability-plane coordinate combining physical rate $\lambda$ and step size $\Delta t$.`
        },
        {
          sym: R`$R(z)$`,
          short: 'Amplification factor',
          desc: R`Polynomial (explicit RK) or rational (implicit RK) approximation to $e^z$.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       06 · Absolute Stability Regions
       ---------------------------------------------------------------------- */
    {
      id: 'stability-regions',
      partId: 'part-1',
      layout: 'split',
      labId: 'dahlquist-stability-lab',
      labConfig: { view: 'plane' },
      title: 'Absolute Stability Regions',
      plainTitle: 'Absolute Stability Regions',
      overviewHint: 'Complex z-Plane & A-Stability',
      lectureBadges: ['z-Plane', 'A-Stability'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Stability Domain</div>
          <div class="eq-math">$$\begin{aligned} \mathcal{S} &= \{z \in \mathbb{C} : |R(z)| \le 1\} \\ \text{A-stable:} &\quad \mathbb{C}^- \subseteq \mathcal{S} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{S}$</span> stable set</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathbb{C}^-$</span> left half-plane</span>
          </div>
        </div>
        <p class="slide-takeaway">The solution stays calm whenever every scaled rate $z = \lambda\Delta t$ lands inside $\mathcal{S}$.</p>
        <details class="math-drawer">
          <summary>Order Matching</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$R(z) = e^z + \mathcal{O}(z^{p+1}) \;\;(z \to 0), \qquad \mathbb{C}^- = \{z \in \mathbb{C} : \operatorname{Re}(z) \le 0\}$$</div>
            <p>Exact solutions decay iff $\operatorname{Re}(\lambda) \lt 0$. A-stability guarantees non-growing iterates for every decaying mode at any $\Delta t \gt 0$.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\mathcal{S}$`,
          short: 'Stability region',
          desc: R`Subset of the complex plane $\{z \in \mathbb{C} : |R(z)| \le 1\}$ keeping $|y_n|$ bounded.`
        },
        {
          sym: R`$\mathbb{C}^-$`,
          short: 'Left half-plane',
          desc: R`Decaying physical half-plane $\{z \in \mathbb{C} : \operatorname{Re}(z) \le 0\}$ defining A-stability.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       07 · Forward Euler & Backward Euler
       ---------------------------------------------------------------------- */
    {
      id: 'forward-backward-euler',
      partId: 'part-1',
      layout: 'split',
      labId: 'euler-theta-lab',
      labConfig: { view: 'fe-be' },
      title: 'Forward Euler & Backward Euler',
      plainTitle: 'Forward Euler & Backward Euler',
      overviewHint: 'Explicit Disk vs. Implicit Exterior',
      lectureBadges: ['Order 1', 'Explicit / Implicit'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Amplification Functions</div>
          <div class="eq-math">$$R_{\mathrm{FE}}(z) = 1 + z, \qquad R_{\mathrm{BE}}(z) = \frac{1}{1 - z}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{FE}$</span> disk $|1 + z| \le 1$</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{BE}$</span> A- and L-stable</span>
          </div>
        </div>
        <p class="slide-takeaway">Forward Euler needs small steps ($z$ inside a disk); Backward Euler stays calm for any decaying mode.</p>
      `,
      symbols: [
        {
          sym: R`$\mathrm{FE}$`,
          short: 'Forward Euler',
          desc: R`Explicit order-1 update $y_{n+1} = y_n + \Delta t f_n$ stable on the disk $|1+z| \le 1$.`
        },
        {
          sym: R`$\mathrm{BE}$`,
          short: 'Backward Euler',
          desc: R`Implicit order-1 update $y_{n+1} = y_n + \Delta t f_{n+1}$ stable outside $|1-z| \lt 1$.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       08 · The Theta-Method & Crank-Nicolson
       ---------------------------------------------------------------------- */
    {
      id: 'theta-crank-nicolson',
      partId: 'part-1',
      layout: 'split',
      labId: 'euler-theta-lab',
      labConfig: { view: 'theta' },
      title: R`The $\theta$-Method &amp; Crank-Nicolson`,
      plainTitle: 'The Theta-Method & Crank-Nicolson',
      overviewHint: 'Blending Weight & Order 2',
      lectureBadges: ['θ ∈ [0, 1]', 'Order 2'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">One-Parameter Family</div>
          <div class="eq-math">$$R_\theta(z) = \frac{1 + (1 - \theta)z}{1 - \theta z}, \qquad \theta \in [0, 1]$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\theta = \tfrac{1}{2}$</span> Crank-Nicolson</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\theta \ge \tfrac{1}{2}$</span> A-stable</span>
            <span class="eq-key-item"><span class="eq-key-sym">$R(\infty)$</span> stiff limit</span>
          </div>
        </div>
        <p class="slide-takeaway">Averaging start and end slopes ($\theta = \tfrac{1}{2}$) reaches second-order accuracy across all of $\mathbb{C}^-$.</p>
        <details class="math-drawer">
          <summary>Stability Threshold Proof</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$y_{n+1} = y_n + \Delta t\bigl[(1 - \theta)f_n + \theta f_{n+1}\bigr], \qquad |R_\theta(x+iy)|^2 \le 1 \iff 2x + (1 - 2\theta)(x^2 + y^2) \le 0$$</div>
            <p>For $\theta \ge 1/2$, $1 - 2\theta \le 0$ so every $x \le 0$ satisfies the bound. For $0 \le \theta \lt 1/2$, $\mathcal{S}$ is a disk of radius $1/(1-2\theta)$.</p>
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
          desc: R`Asymptotic value $-(1-\theta)/\theta$; equals $-1$ for Crank-Nicolson and $0$ for Backward Euler.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       09 · Explicit Runge-Kutta Stages
       ---------------------------------------------------------------------- */
    {
      id: 'rk-stages',
      partId: 'part-1',
      layout: 'split',
      labId: 'rk-family-lab',
      labConfig: { view: 'stages' },
      title: 'Explicit Runge-Kutta Stages',
      plainTitle: 'Explicit Runge-Kutta Stages',
      overviewHint: 'Multi-Stage Slope Quadrature',
      lectureBadges: ['ERK', 'Multi-Stage'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">s-Stage Update</div>
          <div class="eq-math">$$\begin{aligned} k_i &= f\!\left(t_n + c_i\Delta t,\; y_n + \Delta t\sum_{j=1}^{i-1} a_{ij}k_j\right) \\ y_{n+1} &= y_n + \Delta t\sum_{i=1}^{s} b_i k_i \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$k_i$</span> stage slope</span>
            <span class="eq-key-item"><span class="eq-key-sym">$a_{ij}, b_i, c_i$</span> Butcher weights</span>
          </div>
        </div>
        <p class="slide-takeaway">Runge-Kutta samples slopes inside each step to follow curves cleanly without storing past states.</p>
      `,
      symbols: [
        {
          sym: R`$A, b, c$`,
          short: 'Butcher tableau',
          desc: R`Strictly lower-triangular stage matrix $A$, quadrature weights $b$, and abscissae $c_i = \sum_j a_{ij}$.`
        },
        {
          sym: R`$k_i$`,
          short: 'Stage slope',
          desc: R`Explicit intermediate derivative evaluation at node $t_n + c_i\Delta t$.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       10 · Butcher Tableaus & Order
       ---------------------------------------------------------------------- */
    {
      id: 'rk-order-convergence',
      partId: 'part-1',
      layout: 'split',
      labId: 'rk-family-lab',
      labConfig: { view: 'convergence' },
      title: 'Butcher Tableaus & Order',
      plainTitle: 'Butcher Tableaus & Order',
      overviewHint: 'RK1-4 Limits, Barriers & SSP-RK3',
      lectureBadges: ['RK1-4', 'SSP-RK3'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Stability Polynomial (s = p ≤ 4)</div>
          <div class="eq-math">$$R_p(z) = \sum_{j=0}^{p} \frac{z^j}{j!}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\text{RK4}$</span> $[-2.785,\; \pm 2.828i]$</span>
            <span class="eq-key-item"><span class="eq-key-sym">$p \ge 5$</span> needs $s \gt p$</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{SSP\text{-}RK3}$</span> convex TVD</span>
          </div>
        </div>
        <p class="slide-takeaway">Higher-order explicit methods widen the stable zone, though orders above four need extra slopes.</p>
        <details class="math-drawer">
          <summary>Butcher Barriers &amp; SSP-RK3</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$s_{\min}(p): (1,2,3,4,5,6,7,8) \mapsto (1,2,3,4,6,7,9,11)$$</div>
            <div class="eq-math">$$u^{(1)} = u^n + \Delta t L(u^n),\; u^{(2)} = \tfrac{3}{4}u^n + \tfrac{1}{4}\bigl(u^{(1)} + \Delta t L(u^{(1)})\bigr),\; u^{n+1} = \tfrac{1}{3}u^n + \tfrac{2}{3}\bigl(u^{(2)} + \Delta t L(u^{(2)})\bigr)$$</div>
            <p>No non-constant polynomial is bounded on $\mathbb{C}^-$, so no explicit RK scheme is A-stable.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$s, p$`,
          short: 'Stages & order',
          desc: R`RHS evaluations per step $s$ and accuracy order $p$ ($s \ge p+1$ for $p \ge 5$).`
        },
        {
          sym: R`$\mathrm{SSP\text{-}RK3}$`,
          short: 'Strong stability preserving',
          desc: R`Shu-Osher 3-stage convex combination of Forward Euler steps preserving TVD norms.`
        },
        {
          sym: R`$x_{\min}, y_{\max}$`,
          short: 'Axis intercepts',
          desc: R`Real and imaginary stability bounds: RK3 $(-2.513, 1.732)$, RK4 $(-2.785, 2.828)$.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       11 · Embedded RK Error Estimation
       ---------------------------------------------------------------------- */
    {
      id: 'embedded-rk-error',
      partId: 'part-1',
      layout: 'split',
      labId: 'adaptive-rk-lab',
      labConfig: { view: 'error-est' },
      title: 'Embedded RK Error Estimation',
      plainTitle: 'Embedded RK Error Estimation',
      overviewHint: 'Shared Stages & FSAL Pairs',
      lectureBadges: ['BS23', 'DOPRI5(4)'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Dual-Order Defect</div>
          <div class="eq-math">$$\hat{e}_{n+1} = y_{n+1} - \hat{y}_{n+1} = \Delta t\sum_{i=1}^{s}(b_i - \hat{b}_i)\,k_i$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$b_i, \hat{b}_i$</span> paired weights</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\hat{e}_{n+1}$</span> local estimate</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{FSAL}$</span> stage reuse</span>
          </div>
        </div>
        <p class="slide-takeaway">Combining the same slopes with two weight sets estimates step error almost for free.</p>
      `,
      symbols: [
        {
          sym: R`$b_i, \hat{b}_i$`,
          short: 'Dual RK weights',
          desc: R`Higher-order ($p$) and embedded lower-order ($\hat{p}$) weights sharing stages $k_i$.`
        },
        {
          sym: R`$\hat{e}_{n+1}$`,
          short: 'Error estimate',
          desc: R`Difference between order-$p$ and embedded order-$\hat{p}$ candidate states.`
        },
        {
          sym: R`$\mathrm{FSAL}$`,
          short: 'First Same As Last',
          desc: R`Tableau property $a_{sj} = b_j, c_s = 1$ reusing the final stage as the next first stage.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       12 · Adaptive Step-Size Control
       ---------------------------------------------------------------------- */
    {
      id: 'adaptive-step-control',
      partId: 'part-1',
      layout: 'split',
      labId: 'adaptive-rk-lab',
      labConfig: { view: 'stepsize' },
      title: 'Adaptive Step-Size Control',
      plainTitle: 'Adaptive Step-Size Control',
      overviewHint: 'Tolerance Scaling & PI Control',
      lectureBadges: ['Adaptive Δt', 'PI Control'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Step-Size Update</div>
          <div class="eq-math">$$\Delta t_{\mathrm{new}} = 0.9\,\Delta t\left(\frac{\mathrm{tol}}{\|\hat{e}_{n+1}\|}\right)^{\!\frac{1}{p+1}}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{tol}$</span> mixed tolerance</span>
            <span class="eq-key-item"><span class="eq-key-sym">$0.9$</span> safety factor</span>
          </div>
        </div>
        <p class="slide-takeaway">The solver shrinks $\Delta t$ through sharp bends and stretches it across smooth parts automatically.</p>
        <details class="math-drawer">
          <summary>Gustafsson PI Controller</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\Delta t_{n+1} = \eta\,\Delta t_n\,\mathrm{err}_{n+1}^{-\alpha}\,\mathrm{err}_n^{+\beta}, \qquad \mathrm{err}_{n+1} = \sqrt{\frac{1}{d}\sum_{j=1}^d\left(\frac{\hat{e}_{n+1,j}}{\mathrm{atol} + \mathrm{rtol}\max(|y_{n,j}|,|y_{n+1,j}|)}\right)^2}$$</div>
            <p>DOPRI5(4) uses 7 stages (6 via FSAL) with PI gains $\alpha = 0.7/5$, $\beta = 0.4/5$, damping step chatter near explicit stability boundaries.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\mathrm{err}_{n+1}$`,
          short: 'Scaled error norm',
          desc: R`Dimensionless RMS ratio against $\mathrm{atol} + \mathrm{rtol}\max(|y_n|, |y_{n+1}|)$; accepted iff $\le 1$.`
        },
        {
          sym: R`$\alpha, \beta, \eta$`,
          short: 'PI gains & safety',
          desc: R`Controller exponents ($\alpha \gt \beta \ge 0$) and safety factor $\eta \approx 0.9$.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       13 · The Stiffness Problem: Why Explicit Blows Up
       ---------------------------------------------------------------------- */
    {
      id: 'stiffness-ratio',
      partId: 'part-2',
      layout: 'split',
      labId: 'stiffness-lab',
      labConfig: { view: 'explicit-blowup' },
      title: 'The Stiffness Problem: Why Explicit Blows Up',
      plainTitle: 'The stiffness problem',
      overviewHint: 'Timescale Separation & Stability Bottleneck',
      lectureBadges: ['The Problem', 'Stiffness Ratio'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">Spectral Stiffness Ratio</div>
          <div class="eq-math">$$\begin{aligned} \kappa_s &= \frac{\max_i |\operatorname{Re}\,\lambda_i|}{\min_i |\operatorname{Re}\,\lambda_i|} \gg 1 \\ \Delta t_{\mathrm{stab}} &\ll \Delta t_{\mathrm{acc}} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\kappa_s$</span> timescale ratio</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\Delta t_{\mathrm{stab}}$</span> stability ceiling</span>
          </div>
        </div>
        <p class="slide-takeaway">One super-fast decaying mode forces explicit solvers to crawl even when the curve looks smooth, demanding implicit tools.</p>
        <details class="math-drawer">
          <summary>Classic Stiff Benchmarks</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\text{Curtiss-Hirschfelder: } \dot{y} = -k(y - \cos t), \qquad \text{Van der Pol: } \dot{y}_1 = y_2,\;\; \varepsilon\dot{y}_2 = (1 - y_1^2)y_2 - y_1$$</div>
            <div class="eq-math">$$\text{Robertson: } \dot{y}_1 = -0.04y_1 + 10^4y_2y_3,\;\; \dot{y}_2 = 0.04y_1 - 10^4y_2y_3 - 3{\times}10^7y_2^2,\;\; \dot{y}_3 = 3{\times}10^7y_2^2$$</div>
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
          sym: R`$\varepsilon$`,
          short: 'Relaxation timescale',
          desc: R`Small singular perturbation parameter in stiff Van der Pol dynamics ($\varepsilon \ll 1$).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       14 · What Stiff Solvers Need: A-Stability vs. L-Stability
       ---------------------------------------------------------------------- */
    {
      id: 'a-vs-l-stability',
      partId: 'part-2',
      layout: 'split',
      labId: 'stiffness-lab',
      labConfig: { view: 'a-vs-l' },
      title: 'What Stiff Solvers Need: A- vs. L-Stability',
      plainTitle: 'A-Stability vs. L-Stability',
      overviewHint: 'Asymptotic Damping R(∞) = 0',
      lectureBadges: ['L-Stability', 'R(∞) = 0'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Infinite-Stiffness Limit</div>
          <div class="eq-math">$$\text{L-stable: A-stable and } \lim_{\operatorname{Re}\,z \to -\infty} R(z) = 0$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{CN}$</span> $|R(\infty)| = 1$ rings</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{BE, BDF2}$</span> $R(\infty) = 0$ damps</span>
          </div>
        </div>
        <p class="slide-takeaway">L-stable methods kill fast transients cleanly ($R(\infty) = 0$), avoiding Crank-Nicolson ringing.</p>
      `,
      symbols: [
        {
          sym: R`$R(\infty)$`,
          short: 'Infinite-stiffness gain',
          desc: R`Asymptotic amplification as $\operatorname{Re}(z)\to -\infty$; $R(\infty)=0$ defines L-stability.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       15 · Linear Multistep Methods
       ---------------------------------------------------------------------- */
    {
      id: 'linear-multistep',
      partId: 'part-2',
      layout: 'split',
      labId: 'lmm-rootlocus-lab',
      labConfig: { view: 'locus' },
      title: 'Linear Multistep Methods',
      plainTitle: 'Linear Multistep Methods',
      overviewHint: 'Adams Family & Boundary Locus',
      lectureBadges: ['AB / AM', '1 RHS/Step'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">k-Step Recurrence</div>
          <div class="eq-math">$$\begin{aligned} \sum_{j=0}^{k} \alpha_j y_{n+j} &= \Delta t\sum_{j=0}^{k} \beta_j f_{n+j} \\ z(\theta) &= \frac{\rho(e^{i\theta})}{\sigma(e^{i\theta})} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\rho, \sigma$</span> characteristic polynomials</span>
            <span class="eq-key-item"><span class="eq-key-sym">$z(\theta)$</span> boundary locus</span>
          </div>
        </div>
        <p class="slide-takeaway">Multistep methods look back at earlier points to hit high accuracy with one new slope per step.</p>
      `,
      symbols: [
        {
          sym: R`$\rho(\zeta), \sigma(\zeta)$`,
          short: 'Characteristic polynomials',
          desc: R`Generating polynomials $\rho(\zeta)=\sum\alpha_j\zeta^j$ and $\sigma(\zeta)=\sum\beta_j\zeta^j$ of a $k$-step LMM.`
        },
        {
          sym: R`$z(\theta)$`,
          short: 'Boundary locus',
          desc: R`Parametric curve $\rho(e^{i\theta})/\sigma(e^{i\theta})$ tracing the stability boundary.`
        },
        {
          sym: R`$\mathrm{AB}, \mathrm{AM}$`,
          short: 'Adams families',
          desc: R`Explicit Adams-Bashforth (order $k$) and implicit Adams-Moulton (order $k+1$) schemes.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       16 · Zero-Stability & Root Condition
       ---------------------------------------------------------------------- */
    {
      id: 'root-condition',
      partId: 'part-2',
      layout: 'split',
      labId: 'lmm-rootlocus-lab',
      labConfig: { view: 'roots' },
      title: 'Zero-Stability & Root Condition',
      plainTitle: 'Zero-Stability & Root Condition',
      overviewHint: 'Unit Circle & 1st Barrier',
      lectureBadges: ['Root Condition', '1st Barrier'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Dahlquist Root Criterion</div>
          <div class="eq-math">$$\rho(\zeta) = 0 \;\Longrightarrow\; |\zeta_i| \le 1, \qquad |\zeta_i| = 1 \text{ simple}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\zeta_1 = 1$</span> principal root</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\zeta_j$</span> parasitic modes</span>
          </div>
        </div>
        <p class="slide-takeaway">Extra roots outside the unit circle amplify tiny rounding noise exponentially and cap method order.</p>
        <details class="math-drawer">
          <summary>First Barrier &amp; Leapfrog</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$p \le \begin{cases} k + 2 & k \text{ even} \\ k + 1 & k \text{ odd} \\ k & \text{explicit } (\beta_k = 0) \end{cases}, \qquad \text{Leapfrog: } \zeta_- = z - \sqrt{1+z^2} \approx -1 + z$$</div>
            <p>For Leapfrog, any $\operatorname{Re}(z) \lt 0$ pushes $|\zeta_-| \gt 1$, triggering $(-1)^n$ alternating blow-up; its stability region is strictly $[-i, i]$.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\zeta_i$`,
          short: 'Amplification roots',
          desc: R`Roots of $\rho(\zeta) - z\sigma(\zeta) = 0$; $z=0$ governs zero-stability.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       17 · Backward Differentiation Formulas
       ---------------------------------------------------------------------- */
    {
      id: 'bdf-methods',
      partId: 'part-2',
      layout: 'split',
      labId: 'bdf-stiff-lab',
      labConfig: { view: 'regions' },
      title: 'Backward Differentiation Formulas',
      plainTitle: 'Backward Differentiation Formulas',
      overviewHint: 'BDF1-6 Implicit Stiff Family',
      lectureBadges: ['BDF1-6', 'Stiff LMM'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">BDF-k Recurrence</div>
          <div class="eq-math">$$\begin{aligned} \sum_{j=0}^{k} \alpha_j y_{n+j} &= \Delta t\,\beta_k f_{n+k} \\ z(\theta) &= \sum_{m=1}^{k}\frac{(1 - e^{-i\theta})^m}{m} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\beta_k$</span> single implicit weight</span>
            <span class="eq-key-item"><span class="eq-key-sym">$k \le 6$</span> zero-stable range</span>
          </div>
        </div>
        <p class="slide-takeaway">Using only the future slope $f_{n+k}$ opens huge stable zones built for tough stiff problems.</p>
        <details class="math-drawer">
          <summary>BDF2 &amp; BDF3 Formulas</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\text{BDF2: } \tfrac{3}{2}y_{n+2} - 2y_{n+1} + \tfrac{1}{2}y_n = \Delta t f_{n+2}, \qquad \text{BDF3: } \tfrac{11}{6}y_{n+3} - 3y_{n+2} + \tfrac{3}{2}y_{n+1} - \tfrac{1}{3}y_n = \Delta t f_{n+3}$$</div>
            <p>Because $\sigma(\zeta) = \beta_k\zeta^k$, all $k$ characteristic roots collapse to $\zeta = 0$ as $|z| \to \infty$, giving strong stiff damping.</p>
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
          sym: R`$\beta_k$`,
          short: 'Implicit RHS weight',
          desc: R`Single nonzero $\sigma$ coefficient ($1, 2/3, 6/11, 12/25, 60/137, 60/147$ for BDF1-6).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       18 · Dahlquist's Second Barrier
       ---------------------------------------------------------------------- */
    {
      id: 'dahlquist-second-barrier',
      partId: 'part-2',
      layout: 'split',
      labId: 'bdf-stiff-lab',
      labConfig: { view: 'wedge' },
      title: 'Dahlquist\u2019s Second Barrier',
      plainTitle: 'Dahlquist\'s Second Barrier',
      overviewHint: 'A-Stable Order Limit & A(α) Wedges',
      lectureBadges: ['2nd Barrier', 'A(α) Wedge'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">Order Ceiling &amp; Wedge</div>
          <div class="eq-math">$$\begin{aligned} \text{A-stable LMM} &\;\Longrightarrow\; p \le 2 \\ \mathcal{W}_\alpha &= \{z \in \mathbb{C} : |\arg(-z)| \lt \alpha\} \subseteq \mathcal{S} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\text{BDF1-2}$</span> $\alpha = 90^\circ$</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{BDF3-6}$</span> $86^\circ \to 17.8^\circ$</span>
          </div>
        </div>
        <p class="slide-takeaway">No multistep method above order two covers all of $\mathbb{C}^-$, so BDF3–6 keep shrinking stable wedges.</p>
      `,
      symbols: [
        {
          sym: R`$\alpha$`,
          short: 'Wedge half-angle',
          desc: R`Maximum left-plane cone half-angle $\mathcal{W}_\alpha \subseteq \mathcal{S}$ ($90^\circ$ down to $17.8^\circ$ for BDF1-6).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       19 · Implicit Runge-Kutta & Collocation
       ---------------------------------------------------------------------- */
    {
      id: 'implicit-rk-collocation',
      partId: 'part-2',
      layout: 'split',
      labId: 'irk-sdirk-lab',
      labConfig: { view: 'spectrum' },
      title: 'Implicit Runge-Kutta & Collocation',
      plainTitle: 'Implicit Runge-Kutta & Collocation',
      overviewHint: 'Coupled Stages & Rational R(z)',
      lectureBadges: ['IRK', 'Padé R(z)'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">Coupled Implicit Stages</div>
          <div class="eq-math">$$\begin{aligned} k_i &= f\!\left(t_n + c_i\Delta t,\; y_n + \Delta t\sum_{j=1}^{s} a_{ij}k_j\right) \\ R(z) &= 1 + z\,b^\top(I - zA)^{-1}\mathbf{1} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$A$</span> full stage matrix</span>
            <span class="eq-key-item"><span class="eq-key-sym">$R(z)$</span> rational Padé function</span>
          </div>
        </div>
        <p class="slide-takeaway">Solving all $s$ stages together yields rational gains $R(z)$ that break past the order-two barrier.</p>
      `,
      symbols: [
        {
          sym: R`$R_{k,m}(z)$`,
          short: 'Padé approximant',
          desc: R`Degree $(k,m)$ rational approximation to $e^z$; $k \lt m$ guarantees $R(\infty)=0$.`
        },
        {
          sym: R`$Y_i$`,
          short: 'Implicit stage state',
          desc: R`Internal stage value solving coupled nonlinear equations within each step.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       20 · Gauss-Legendre vs. Radau IIA
       ---------------------------------------------------------------------- */
    {
      id: 'gauss-vs-radau',
      partId: 'part-2',
      layout: 'split',
      labId: 'irk-sdirk-lab',
      labConfig: { view: 'gauss-radau' },
      title: 'Gauss-Legendre vs. Radau IIA',
      plainTitle: 'Gauss-Legendre vs. Radau IIA',
      overviewHint: 'Optimal Order 2s vs. L-Stable 2s-1',
      lectureBadges: ['B-Stable', 'Collocation'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">Collocation Padé Families</div>
          <div class="eq-math">$$\begin{aligned} \text{Gauss-Legendre:} &\quad R_{s,s}(z),\;\; p = 2s,\;\; |R(\infty)| = 1 \\ \text{Radau IIA:} &\quad R_{s-1,s}(z),\;\; p = 2s-1,\;\; R(\infty) = 0 \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Gauss}$</span> symplectic, A-stable</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Radau IIA}$</span> stiffly accurate, L-stable</span>
          </div>
        </div>
        <p class="slide-takeaway">Gauss-Legendre gives peak accuracy and preserves energy; Radau IIA adds L-stability for stiff systems.</p>
        <details class="math-drawer">
          <summary>Stiff Order Reduction</summary>
          <div class="math-drawer-body">
            <p>Both Gauss-Legendre and Radau IIA achieve stage order $q = s$ and nonlinear B-stability, limiting order reduction on stiff Prothero-Robinson systems compared with SDIRK ($q = 1$).</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$q$`,
          short: 'Stage order',
          desc: R`Accuracy order of internal stages $Y_i$; governs observed convergence under severe stiffness.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       21 · SDIRK & Stage-Coupled Cost
       ---------------------------------------------------------------------- */
    {
      id: 'sdirk-stage-cost',
      partId: 'part-2',
      layout: 'split',
      labId: 'irk-sdirk-lab',
      labConfig: { view: 'sdirk-cost' },
      title: 'SDIRK & Stage-Coupled Cost',
      plainTitle: 'SDIRK & Stage-Coupled Cost',
      overviewHint: 'Single-Matrix LU Reuse',
      lectureBadges: ['SDIRK', '1 LU/Step'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Sequential Stage Newton</div>
          <div class="eq-math">$$(I - \gamma\,\Delta t\,J)\,\Delta k_i = -r_i, \qquad a_{ii} = \gamma \;\;(\forall i)$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\gamma$</span> constant diagonal</span>
            <span class="eq-key-item"><span class="eq-key-sym">$J$</span> system Jacobian</span>
          </div>
        </div>
        <p class="slide-takeaway">Using one shared diagonal $\gamma$ lets every stage reuse a single $d \times d$ matrix factorization.</p>
        <details class="math-drawer">
          <summary>Alexander SDIRK2 Formula</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$R(z) = \frac{1 + (1 - 2\gamma)z}{(1 - \gamma z)^2}, \qquad \gamma = 1 - \frac{\sqrt{2}}{2} \approx 0.2929$$</div>
            <p>Full IRK couples all stages into one $sd \times sd$ system; SDIRK decouples them into $s$ sequential $d \times d$ solves sharing a single LU factor.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\gamma$`,
          short: 'SDIRK diagonal',
          desc: R`Constant diagonal entry $a_{ii}=\gamma \gt 0$ enabling single-matrix LU reuse across all stages.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       22 · Hamiltonian Flow & Phase Volume
       ---------------------------------------------------------------------- */
    {
      id: 'hamiltonian-symplectic',
      partId: 'part-3',
      layout: 'split',
      labId: 'symplectic-lab',
      labConfig: { view: 'phase' },
      title: 'Hamiltonian Flow & Phase Volume',
      plainTitle: 'Hamiltonian Flow & Phase Volume',
      overviewHint: 'Canonical Flow & Symplectic 2-Form',
      lectureBadges: ['Hamiltonian', 'Symplectic'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Canonical Preservation</div>
          <div class="eq-math">$$\begin{aligned} \dot{q} &= \frac{\partial H}{\partial p}, \qquad \dot{p} = -\frac{\partial H}{\partial q} \\ \det D\Phi_{\Delta t} &= 1 \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$H(q, p)$</span> Hamiltonian</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{d}q \wedge \mathrm{d}p$</span> phase area</span>
          </div>
        </div>
        <p class="slide-takeaway">Symplectic steppers preserve phase-space area exactly, so long orbits stay closed without spiraling.</p>
        <details class="math-drawer">
          <summary>Symplectic Jacobian Identity</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$(D\Phi_{\Delta t})^\top J\,(D\Phi_{\Delta t}) = J, \qquad \Phi_{\Delta t}^*(\mathrm{d}q \wedge \mathrm{d}p) = \mathrm{d}q \wedge \mathrm{d}p$$</div>
            <p>Canonical structure $J = \begin{bmatrix}0 & I \\ -I & 0\end{bmatrix}$ implies volume preservation ($\det D\Phi_{\Delta t} = 1$) in every phase plane.</p>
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
          sym: R`$J$`,
          short: 'Symplectic matrix',
          desc: R`Skew-symmetric block matrix $\begin{bmatrix}0 & I \\ -I & 0\end{bmatrix}$ defining canonical structure.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       23 · Störmer-Verlet & Shadow Energy
       ---------------------------------------------------------------------- */
    {
      id: 'verlet-energy-conservation',
      partId: 'part-3',
      layout: 'split',
      labId: 'symplectic-lab',
      labConfig: { view: 'energy' },
      title: 'Störmer-Verlet & Shadow Energy',
      plainTitle: 'Störmer-Verlet & Shadow Energy',
      overviewHint: 'Kick-Drift-Kick & Bounded ΔH',
      lectureBadges: ['Verlet', 'Shadow H'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">Velocity Verlet (Order 2)</div>
          <div class="eq-math">$$\begin{aligned} p_{n+1/2} &= p_n - \tfrac{\Delta t}{2}\nabla V(q_n) \\ q_{n+1} &= q_n + \Delta t\,M^{-1}p_{n+1/2} \\ p_{n+1} &= p_{n+1/2} - \tfrac{\Delta t}{2}\nabla V(q_{n+1}) \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\tilde{H}$</span> shadow energy</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\omega\Delta t \lt 2$</span> stability bound</span>
          </div>
        </div>
        <p class="slide-takeaway">Reversible Verlet follows a close shadow energy, keeping energy error tiny with zero long-term drift.</p>
        <details class="math-drawer">
          <summary>Backward Error Bound</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$|H(q_n, p_n) - H(q_0, p_0)| = \mathcal{O}(\Delta t^2) \quad \text{for } t \le \mathcal{O}(e^{c/\Delta t})$$</div>
            <p>Verlet samples the exact flow of a modified Hamiltonian $\tilde{H} = H + \mathcal{O}(\Delta t^2)$; non-symplectic RK4 drifts monotonically.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\tilde{H}$`,
          short: 'Shadow Hamiltonian',
          desc: R`Modified energy $H + \Delta t^p H_p + \dots$ conserved over exponentially long horizons.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       24 · Newmark-beta Structural Dynamics
       ---------------------------------------------------------------------- */
    {
      id: 'newmark-beta',
      partId: 'part-3',
      layout: 'split',
      labId: 'newmark-hht-lab',
      labConfig: { view: 'newmark' },
      title: R`Newmark-$\beta$ Structural Dynamics`,
      plainTitle: 'Newmark-beta Structural Dynamics',
      overviewHint: 'Second-Order Updates & Stability',
      lectureBadges: ['Elastodynamics', 'Newmark'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">Direct Second-Order Update</div>
          <div class="eq-math">$$\begin{aligned} M\ddot{u} + C\dot{u} + Ku &= F(t) \\ u_{n+1} &= u_n + \Delta t\,\dot{u}_n + \Delta t^2\bigl[(\tfrac{1}{2}-\beta)\ddot{u}_n + \beta\ddot{u}_{n+1}\bigr] \\ \dot{u}_{n+1} &= \dot{u}_n + \Delta t\bigl[(1-\gamma)\ddot{u}_n + \gamma\ddot{u}_{n+1}\bigr] \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$2\beta \ge \gamma \ge \tfrac{1}{2}$</span> unconditional</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\gamma = \tfrac{1}{2}$</span> order 2</span>
          </div>
        </div>
        <p class="slide-takeaway">Average acceleration ($\beta=\tfrac{1}{4}, \gamma=\tfrac{1}{2}$) steps vibrating structures at order two with no step-size limit.</p>
        <details class="math-drawer">
          <summary>Conditional Newmark Limits</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\gamma \ge \tfrac{1}{2},\; \beta \lt \tfrac{\gamma}{2} \;\Longrightarrow\; \omega\Delta t \le \frac{1}{\sqrt{\gamma/2 - \beta}}$$</div>
            <p>Central difference ($\beta = 0, \gamma = 1/2$) gives $\omega\Delta t \le 2$; linear acceleration ($\beta = 1/6$) gives $\omega\Delta t \le 2\sqrt{3}$.</p>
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
          desc: R`Displacement and velocity weights setting stability, order, and numerical damping.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       25 · HHT-alpha Selective Damping
       ---------------------------------------------------------------------- */
    {
      id: 'hht-alpha-damping',
      partId: 'part-3',
      layout: 'split',
      labId: 'newmark-hht-lab',
      labConfig: { view: 'hht' },
      title: R`HHT-$\alpha$ Selective Damping`,
      plainTitle: 'HHT-alpha Selective Damping',
      overviewHint: 'High-Frequency Spectral Radius',
      lectureBadges: ['HHT-α', 'Order 2'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">Second-Order Spectral Control</div>
          <div class="eq-math">$$\begin{aligned} \gamma &= \frac{1 - 2\alpha}{2}, \qquad \beta = \frac{(1 - \alpha)^2}{4} \\ \rho_\infty &= \frac{1 + \alpha}{1 - \alpha}, \qquad \alpha \in [-\tfrac{1}{3}, 0] \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\alpha$</span> damping weight</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\rho_\infty$</span> high-mode gain</span>
          </div>
        </div>
        <p class="slide-takeaway">HHT-$\alpha$ quietly damps noisy high-frequency mesh jitter while keeping true structural motion accurate.</p>
        <details class="math-drawer">
          <summary>HHT Momentum Balance</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$M\ddot{u}_{n+1} + (1+\alpha)C\dot{u}_{n+1} - \alpha C\dot{u}_n + (1+\alpha)Ku_{n+1} - \alpha Ku_n = F(t_{n+1+\alpha})$$</div>
            <p>Lowering $\alpha$ from $0$ to $-1/3$ dials the asymptotic spectral radius $\rho_\infty$ from $1.0$ down to $0.5$ with minimal low-frequency period elongation.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\alpha_{\mathrm{HHT}}$`,
          short: 'HHT damping weight',
          desc: R`Stiffness-averaging weight $\alpha \in [-1/3, 0]$ controlling high-frequency dissipation.`
        },
        {
          sym: R`$\rho_\infty, \Delta T/T$`,
          short: 'Spectral radius & period error',
          desc: R`Asymptotic amplification as $\omega\Delta t \to \infty$ and relative period elongation.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       26 · Operator Splitting: Lie vs. Strang
       ---------------------------------------------------------------------- */
    {
      id: 'operator-splitting',
      partId: 'part-3',
      layout: 'split',
      labId: 'splitting-imex-lab',
      labConfig: { view: 'splitting' },
      title: 'Operator Splitting: Lie vs. Strang',
      plainTitle: 'Operator Splitting: Lie vs. Strang',
      overviewHint: 'Symmetric Half-Step Splitting',
      lectureBadges: ['Lie-Trotter', 'Strang'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Symmetric Strang Composition</div>
          <div class="eq-math">$$e^{\Delta t(A+B)} = e^{\frac{\Delta t}{2}A}\,e^{\Delta t B}\,e^{\frac{\Delta t}{2}A} + \mathcal{O}(\Delta t^3)$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Lie}$</span> order 1, $[B, A]$ error</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Strang}$</span> order 2, symmetric</span>
          </div>
        </div>
        <p class="slide-takeaway">A symmetric half-full-half split (Strang) reaches order two at the same work as simple splitting.</p>
        <details class="math-drawer">
          <summary>BCH Expansion</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$e^{\Delta t B}e^{\Delta t A} = \exp\!\left(\Delta t(A+B) + \tfrac{\Delta t^2}{2}[B,A] + \mathcal{O}(\Delta t^3)\right)$$</div>
            <p>Consecutive Strang half-steps merge into full interior steps ($e^{\frac{\Delta t}{2}A}e^{\frac{\Delta t}{2}A} = e^{\Delta t A}$), matching Lie-Trotter sub-step cost.</p>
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
          sym: R`$[A, B]$`,
          short: 'Operator commutator',
          desc: R`Non-commutativity $AB - BA$ setting the leading splitting defect.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       27 · IMEX Schemes for Multiphysics
       ---------------------------------------------------------------------- */
    {
      id: 'imex-schemes',
      partId: 'part-3',
      layout: 'split',
      labId: 'splitting-imex-lab',
      labConfig: { view: 'imex' },
      title: 'IMEX Schemes for Multiphysics',
      plainTitle: 'IMEX Schemes for Multiphysics',
      overviewHint: 'Explicit Transport, Implicit Diffusion',
      lectureBadges: ['IMEX', 'SBDF2'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Additive Partition</div>
          <div class="eq-math">$$\dot{y} = f_E(y) + f_I(y)$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$f_E(y)$</span> explicit transport</span>
            <span class="eq-key-item"><span class="eq-key-sym">$f_I(y)$</span> implicit diffusion</span>
          </div>
        </div>
        <p class="slide-takeaway">IMEX steps flow explicitly and stiff diffusion implicitly, pairing speed with large time steps.</p>
        <details class="math-drawer">
          <summary>Second-Order IMEX-SBDF2</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\frac{3u^{n+1} - 4u^n + u^{n-1}}{2\Delta t} = 2f_E(u^n) - f_E(u^{n-1}) + f_I(u^{n+1})$$</div>
            <p>Additive Runge-Kutta (IMEX-ARK) pairs explicit $(\hat{A},\hat{b},c)$ and SDIRK $(A,b,c)$ tableaus to reach orders 2–5 in one step.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$f_E, f_I$`,
          short: 'IMEX RHS split',
          desc: R`Non-stiff explicit component (advection) and stiff implicit component (diffusion or reaction).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       28 · Method of Lines: Spatial Spectrum
       ---------------------------------------------------------------------- */
    {
      id: 'mol-spatial-spectrum',
      partId: 'part-4',
      layout: 'split',
      labId: 'mol-spectrum-lab',
      labConfig: { view: 'spectrum' },
      title: 'Method of Lines: Spatial Spectrum',
      plainTitle: 'Method of Lines: Spatial Spectrum',
      overviewHint: 'Semi-Discrete ODE Eigenvalues',
      lectureBadges: ['MOL', 'Semi-Discrete'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">Semi-Discrete System</div>
          <div class="eq-math">$$\begin{aligned} \dot{\mathbf{u}} &= A_h\mathbf{u}, \qquad z_k = \Delta t\,\lambda_k(A_h) \\ \lambda_k^{\mathrm{diff}} &= -\frac{4\alpha}{\Delta x^2}\sin^2\!\left(\frac{k\Delta x}{2}\right) \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$A_h$</span> spatial operator</span>
            <span class="eq-key-item"><span class="eq-key-sym">$z_k$</span> scaled eigenvalue</span>
          </div>
        </div>
        <p class="slide-takeaway">Discretizing space first turns a PDE into an ODE system whose eigenvalues control time-step limits.</p>
        <details class="math-drawer">
          <summary>Advection Eigenvalues</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\lambda_k^{\mathrm{cent}} = -i\frac{a}{\Delta x}\sin(k\Delta x), \qquad \lambda_k^{\mathrm{upw}} = -\frac{a}{\Delta x}\bigl(1 - e^{-ik\Delta x}\bigr)$$</div>
            <p>Centered differences place eigenvalues strictly on the imaginary axis; upwinding shifts them onto a left-half-plane circle.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$A_h$`,
          short: 'Semi-discrete operator',
          desc: R`Spatial finite-difference or FEM matrix generated with continuous time.`
        },
        {
          sym: R`$\lambda_k(A_h)$`,
          short: 'Discrete spectrum',
          desc: R`Eigenvalues of $A_h$ whose scaled positions $\Delta t\,\lambda_k$ determine time-step stability.`
        },
        {
          sym: R`$\Delta x$`,
          short: 'Grid spacing',
          desc: R`Spatial mesh width setting spectral radius scaling ($\Delta x^{-1}$ hyperbolic, $\Delta x^{-2}$ parabolic).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       29 · Matching Spectra to Stability Regions
       ---------------------------------------------------------------------- */
    {
      id: 'mol-stability-overlay',
      partId: 'part-4',
      layout: 'split',
      labId: 'mol-spectrum-lab',
      labConfig: { view: 'overlay' },
      title: 'Matching Spectra to Stability Regions',
      plainTitle: 'Matching Spectra to Stability Regions',
      overviewHint: 'Spectral Inclusion & Mesh Scaling',
      lectureBadges: ['Δt·λ ∈ S', 'Scaling'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">Spectral Inclusion</div>
          <div class="eq-math">$$\Delta t\,\lambda_k(A_h) \in \mathcal{S} \;\;\forall k \;\Longrightarrow\; \begin{cases} \Delta t \propto \Delta x & \text{(advection)} \\ \Delta t \propto \Delta x^2 & \text{(diffusion)} \end{cases}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Central}$</span> $i\mathbb{R}$ needs RK3/RK4</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Diffusion}$</span> stiff $\Delta x^{-2}$ scaling</span>
          </div>
        </div>
        <p class="slide-takeaway">Every scaled grid eigenvalue must fit inside $\mathcal{S}$, tying mesh spacing directly to $\Delta t$.</p>
        <details class="math-drawer">
          <summary>Explicit Limits &amp; Pseudospectra</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\text{FE Diffusion: } \frac{\alpha\Delta t}{\Delta x^2} \le \frac{1}{2}, \qquad \text{RK4 Central Adv.: } \frac{|a|\Delta t}{\Delta x} \le 2\sqrt{2}$$</div>
            <p>For non-normal spatial operators with inflow/outflow boundaries, $\varepsilon$-pseudospectra $\Lambda_\varepsilon(A_h)$ govern transient amplification.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\Lambda_\varepsilon(A_h)$`,
          short: 'Pseudospectrum',
          desc: R`Region of large resolvent norm controlling finite-time growth for non-normal operators.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       30 · Von Neumann Stability Analysis
       ---------------------------------------------------------------------- */
    {
      id: 'von-neumann-amplification',
      partId: 'part-4',
      layout: 'split',
      labId: 'von-neumann-cfl-lab',
      labConfig: { view: 'polar' },
      title: 'Von Neumann Stability Analysis',
      plainTitle: 'Von Neumann Stability Analysis',
      overviewHint: 'Fourier Amplification Factor G(ξ)',
      lectureBadges: ['Fourier Mode', '|G(ξ)| ≤ 1'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Fourier Growth Factor</div>
          <div class="eq-math">$$\begin{aligned} u_j^n &= G(\xi)^n e^{ij\xi}, \qquad \xi = k\Delta x \\ |G(\xi)| &\le 1 \quad \forall\,\xi \in [-\pi, \pi] \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\xi$</span> grid wavenumber</span>
            <span class="eq-key-item"><span class="eq-key-sym">$G(\xi)$</span> mode multiplier</span>
          </div>
        </div>
        <p class="slide-takeaway">A linear grid scheme stays stable if every single wave frequency keeps $|G(\xi)| \le 1$.</p>
        <details class="math-drawer">
          <summary>Canonical G(ξ) Factors</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$\begin{aligned} G_{\mathrm{Upw}}(\xi) &= 1 - \nu(1 - e^{-i\xi}), & G_{\mathrm{LW}}(\xi) &= 1 - i\nu\sin\xi - \nu^2(1 - \cos\xi) \\ G_{\mathrm{FTCS}}(\xi) &= 1 - 4r\sin^2(\xi/2), & G_{\mathrm{CN}}(\xi) &= \frac{1 - 2r\sin^2(\xi/2)}{1 + 2r\sin^2(\xi/2)} \end{aligned}$$</div>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\xi = k\Delta x$`,
          short: 'Grid wavenumber',
          desc: R`Dimensionless spatial Fourier frequency ranging from $0$ (long waves) to $\pi$ (Nyquist mode).`
        },
        {
          sym: R`$G(\xi)$`,
          short: 'Amplification factor',
          desc: R`Complex per-step Fourier multiplier measuring amplitude damping $|G|$ and phase shift $\arg G$.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       31 · CFL Condition, Dissipation & Dispersion
       ---------------------------------------------------------------------- */
    {
      id: 'cfl-dispersion-wave',
      partId: 'part-4',
      layout: 'split',
      labId: 'von-neumann-cfl-lab',
      labConfig: { view: 'wave' },
      title: 'CFL Condition, Dissipation & Dispersion',
      plainTitle: 'CFL Condition, Dissipation & Dispersion',
      overviewHint: 'Courant Bound & Phase Speed',
      lectureBadges: ['CFL', 'Wave Errors'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Courant Number &amp; Phase Ratio</div>
          <div class="eq-math">$$\nu = \frac{c\,\Delta t}{\Delta x} \le 1, \qquad \frac{c_{\mathrm{num}}}{c} = -\frac{\arg G(\xi)}{\nu\,\xi}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$|G| \lt 1$</span> amplitude dissipation</span>
            <span class="eq-key-item"><span class="eq-key-sym">$c_{\mathrm{num}}/c$</span> phase dispersion</span>
          </div>
        </div>
        <p class="slide-takeaway">Keep $|\nu| \le 1$ so waves cross at most one cell per step, watching for wave damping or speed lag.</p>
        <details class="math-drawer">
          <summary>Upwind vs. Lax-Wendroff</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$|G_{\mathrm{LW}}(\xi)|^2 = 1 - 4\nu^2(1-\nu^2)\sin^4(\xi/2), \qquad r = \frac{\alpha\Delta t}{\Delta x^2} \le \frac{1}{2} \;\;(\text{FTCS})$$</div>
            <p>The CFL condition is necessary for explicit stability; FTCS advection fails for every $\nu \gt 0$. Upwind smears fronts; Lax-Wendroff generates dispersive ripples.</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$\nu = c\Delta t/\Delta x$`,
          short: 'Courant number',
          desc: R`Advective CFL ratio of physical wave travel per step to spatial grid width.`
        },
        {
          sym: R`$r = \alpha\Delta t/\Delta x^2$`,
          short: 'Diffusion number',
          desc: R`Parabolic stability parameter ($r \le 1/2$ for explicit 1D FTCS diffusion).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       32 · Parareal: Parallel-in-Time Idea
       ---------------------------------------------------------------------- */
    {
      id: 'parareal-algorithm',
      partId: 'part-4',
      layout: 'split',
      labId: 'parareal-lab',
      labConfig: { view: 'pipeline' },
      title: 'Parareal: Parallel-in-Time Idea',
      plainTitle: 'Parareal: Parallel-in-Time Idea',
      overviewHint: 'Coarse-Fine Predictor-Corrector',
      lectureBadges: ['PinT', 'Iterative'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Parareal Update</div>
          <div class="eq-math">$$U_n^{k+1} = \mathcal{G}\bigl(U_{n-1}^{k+1}\bigr) + \mathcal{F}\bigl(U_{n-1}^k\bigr) - \mathcal{G}\bigl(U_{n-1}^k\bigr)$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{G}$</span> serial coarse solver</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{F}$</span> parallel fine solver</span>
          </div>
        </div>
        <p class="slide-takeaway">A fast rough solver sweeps forward while accurate fine solvers run in parallel across time chunks.</p>
      `,
      symbols: [
        {
          sym: R`$\mathcal{G}, \mathcal{F}$`,
          short: 'Coarse & fine propagators',
          desc: R`Fast serial coarse solver $\mathcal{G}$ and accurate parallel fine solver $\mathcal{F}$ on each time slice.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       33 · Parareal Convergence & Speedup
       ---------------------------------------------------------------------- */
    {
      id: 'parareal-speedup',
      partId: 'part-4',
      layout: 'split',
      labId: 'parareal-lab',
      labConfig: { view: 'speedup' },
      title: 'Parareal Convergence & Speedup',
      plainTitle: 'Parareal Convergence & Speedup',
      overviewHint: 'Finite Termination & Efficiency',
      lectureBadges: ['Speedup', 'K ≤ P'],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-card-label">Parallel Speedup Bound</div>
          <div class="eq-math">$$S(P, K) \le \frac{P}{K + P / r_{\mathrm{cf}}} \lt \frac{P}{K}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$P$</span> time slices</span>
            <span class="eq-key-item"><span class="eq-key-sym">$K$</span> correction sweeps</span>
            <span class="eq-key-item"><span class="eq-key-sym">$r_{\mathrm{cf}}$</span> fine/coarse ratio</span>
          </div>
        </div>
        <p class="slide-takeaway">Diffusion finishes in just a few sweeps for strong speedup; sharp waves take more corrections.</p>
        <details class="math-drawer">
          <summary>Finite Termination</summary>
          <div class="math-drawer-body">
            <div class="eq-math">$$U_n^k = U_n^{\mathrm{fine}} \quad \forall\, n \le k \;\Longrightarrow\; \text{exact fine match in } K \le P \text{ sweeps}$$</div>
            <p>Multiple-shooting analysis (Gander &amp; Vandewalle 2007) explains rapid superlinear convergence on parabolic PDEs ($K \approx 2\text{-}5$).</p>
          </div>
        </details>
      `,
      symbols: [
        {
          sym: R`$P, K$`,
          short: 'Slices & sweeps',
          desc: R`Number of parallel time slices $P$ and Parareal correction iterations $K$.`
        },
        {
          sym: R`$r_{\mathrm{cf}}$`,
          short: 'Fine/coarse cost ratio',
          desc: R`Ratio of fine slice cost to coarse slice cost (must satisfy $r_{\mathrm{cf}} \gg P$).`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       34 · Integrator Benchmark & Pareto Front (Lab-Wide)
       ---------------------------------------------------------------------- */
    {
      id: 'benchmark-selector',
      partId: 'synthesis',
      layout: 'lab-wide',
      labId: 'method-selector-lab',
      labConfig: {},
      title: 'Integrator Benchmark & Pareto Front',
      plainTitle: 'Integrator Benchmark & Pareto Front',
      overviewHint: 'Work-Precision Pareto Workbench',
      lectureBadges: ['Pareto Front', '5 Benchmarks'],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-card-label">Asymptotic Work-Precision Law</div>
          <div class="eq-math">$$\|e(T)\| \sim C\,W^{-p} \;\Longleftrightarrow\; \log\|e(T)\| \approx \log C - p\log W$$</div>
        </div>
      `,
      symbols: [
        {
          sym: R`$W$`,
          short: 'Computational work',
          desc: R`Total RHS evaluations (explicit) or weighted linear-solve cost (implicit) to reach $T$.`
        },
        {
          sym: R`$\|e(T)\|$`,
          short: 'Endpoint global error',
          desc: R`Global trajectory error measured against exact or tight-tolerance reference at $t = T$.`
        }
      ]
    },

    /* ----------------------------------------------------------------------
       35 · Method Atlas & Selection Guide (Atlas)
       ---------------------------------------------------------------------- */
    {
      id: 'method-atlas',
      partId: 'synthesis',
      layout: 'atlas',
      labId: null,
      labConfig: null,
      itemNoun: 'Families',
      title: 'Method Atlas & Selection Guide',
      plainTitle: 'Method Atlas & Selection Guide',
      lead: 'Sixteen time-stepping families grouped by stability, stiffness, energy preservation, and PDEs.',
      overviewHint: '16 Families Across 4 Parts',
      lectureBadges: ['16 Families', 'Selection Guide'],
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
       36 · References & Further Reading (Closing)
       ---------------------------------------------------------------------- */
    {
      id: 'references',
      partId: 'synthesis',
      layout: 'closing',
      labId: null,
      labConfig: null,
      title: 'References & Further Reading',
      plainTitle: 'References & Further Reading',
      lead: 'Classic numerical analysis books, Parareal papers, and Stanford ME 300C notes.',
      overviewHint: '8 Verified Classic Texts & Notes',
      lectureBadges: ['8 References', 'ME 300C Notes'],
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
          targetId: 'forward-backward-euler'
        },
        {
          code: 'CN',
          title: 'Trapezoidal / Crank-Nicolson (θ = ½)',
          metaTag: 'p = 2 · A-stable · |R(∞)| = 1',
          targetId: 'theta-crank-nicolson'
        },
        {
          code: 'RK4',
          title: 'Classical RK4 & SSP-RK3',
          metaTag: 'p = 4 / 3 · Explicit · |Im(z)| ≤ 2.828',
          targetId: 'rk-order-convergence'
        },
        {
          code: 'DOPRI',
          title: 'Embedded BS23, RKF45 & DOPRI5(4)',
          metaTag: 'p = 3(2)–5(4) · FSAL + PI adaptive',
          targetId: 'adaptive-step-control'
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
          targetId: 'linear-multistep'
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
          targetId: 'gauss-vs-radau'
        },
        {
          code: 'SDIRK',
          title: 'SDIRK & ESDIRK (Alexander, TR-BDF2)',
          metaTag: 'p = 2–5 · L-stable · 1 LU reuse/step',
          targetId: 'sdirk-stage-cost'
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
          targetId: 'verlet-energy-conservation'
        },
        {
          code: 'Nmk',
          title: 'Newmark-β (Central & Avg. Accel.)',
          metaTag: 'p = 2 (γ = ½) · 2β ≥ γ ≥ ½ uncond.',
          targetId: 'newmark-beta'
        },
        {
          code: 'HHT-α',
          title: 'HHT-α & Generalized-α',
          metaTag: 'p = 2 · Uncond. · ρ∞ = (1+α)/(1−α)',
          targetId: 'hht-alpha-damping'
        },
        {
          code: 'IMEX',
          title: 'Lie-Trotter, Strang & IMEX-SBDF',
          metaTag: 'p = 1–2+ · Stiff implicit, adv. explicit',
          targetId: 'imex-schemes'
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
          targetId: 'mol-stability-overlay'
        },
        {
          code: 'Upw',
          title: '1st-Order Upwind & Lax-Friedrichs',
          metaTag: 'p = 1 · CFL |ν| ≤ 1 · Monotone',
          targetId: 'von-neumann-amplification'
        },
        {
          code: 'LW',
          title: 'Lax-Wendroff & FTCS/CN Diffusion',
          metaTag: 'p = 2 / 1 · |ν| ≤ 1 · FTCS r ≤ ½',
          targetId: 'cfl-dispersion-wave'
        },
        {
          code: 'PinT',
          title: 'Parareal Parallel-in-Time',
          metaTag: 'Matches fine F · Speedup S < P / K',
          targetId: 'parareal-algorithm'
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
      sym: R`$\tau_n, e_N$`,
      desc: R`One-step local truncation error $\mathcal{O}(\Delta t^{p+1})$ and global trajectory error $y(t_N) - y_N$.`,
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
      sym: R`$\hat{e}_{n+1}, \mathrm{atol}, \mathrm{rtol}$`,
      desc: R`Embedded local error estimate and user absolute/relative error tolerances.`,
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
      sym: R`$\varphi_{\Delta t}^{\mathcal{A}}, [A, B]$`,
      desc: R`Sub-operator flow propagator and Lie commutator governing splitting accuracy.`,
      part: 'Part III · Structure & Split'
    },
    {
      sym: R`$f_E, f_I$`,
      desc: R`Explicit non-stiff and implicit stiff RHS partitions in IMEX integrators.`,
      part: 'Part III · Structure & Split'
    },
    {
      sym: R`$A_h, \lambda_k(A_h)$`,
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
      sym: R`$\nu = c\Delta t/\Delta x$`,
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
      sym: R`$P, K, r_{\mathrm{cf}}$`,
      desc: R`Parallel time slices $P$, Parareal sweeps $K$, and fine/coarse slice cost ratio $r_{\mathrm{cf}}$.`,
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
