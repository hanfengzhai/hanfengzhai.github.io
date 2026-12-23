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
    title: 'Time Integration',
    brandCode: 'TIME-INT',
    institution: '',
    badgeText: '',
    heroKicker: '',
    author: 'Hanfeng Zhai',
    department: 'Department of Mechanical Engineering, Stanford University',
    themeStorageKey: 'timeint_theme_v2',
    notesUrl: 'https://hanfengzhai.com/note',
    siteHomeUrl: 'https://hanfengzhai.com/',
    siteHomeLabel: 'Home',
    heroSubtitle: '',
    heroCtaLabel: 'Explore Slides →',
    heroSecondaryCta: { label: 'Method Atlas', targetId: 'method-atlas' },
    heroHint: '',
    heroLinks: [],
    overviewTitle: 'Time-Integration Methods & Stability (36 Slides)',
    atlasCta: {
      label: 'ME 300C Notes (PDF)',
      url: 'https://hanfengzhai.com/file/teaching/notes/ME300C_NumMeth.pdf'
    },
    closingKicker: '',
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
      title: 'Time Integration',
      plainTitle: 'Time Integration',
      subtitle: '',
      overviewHint: 'Title & Live Stability Gallery',
      lectureBadges: [],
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
      title: R`Marching $\dot{y} = f(t, y)$`,
      plainTitle: 'Marching y\' = f(t, y)',
      overviewHint: 'Target IVP & Discrete Flow Map',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\begin{aligned} \dot{y} &= f(t, y), \quad y(t_0) = y_0 \\ y_{n+1} &= \Phi_{\Delta t}(y_n) \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$y(t), y_n$</span> continuous &amp; discrete state</span>
            <span class="eq-key-item"><span class="eq-key-sym">$f(t, y)$</span> vector field</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\Delta t$</span> time step</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\Phi_{\Delta t}$</span> discrete map</span>
          </div>
        </div>
        <p class="slide-takeaway">Our goal is to convert continuous evolution $\dot{y} = f(t,y)$ from initial state $y(t_0) = y_0$ into discrete steps $\Phi_{\Delta t}$ without divergence, stalling, or drift.</p>
      `,
      symbols: [
        {
          sym: R`$y(t), \dot{y}$`,
          short: 'State & rate',
          desc: R`Continuous system state $y(t)$ and its time derivative $\dot{y} = \mathrm{d}y/\mathrm{d}t$.`
        },
        {
          sym: R`$t_0, y_0$`,
          short: 'Initial condition',
          desc: R`Starting time $t_0$ and prescribed initial state $y(t_0) = y_0$ of the IVP.`
        },
        {
          sym: R`$y_n, n$`,
          short: 'Discrete iterate',
          desc: R`Numerical approximation $y_n \approx y(t_n)$ at step index $n$ and grid time $t_n$.`
        },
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
      title: 'Six-Stage Roadmap',
      plainTitle: 'Six-Stage Roadmap',
      overviewHint: '6 Problem-Solving Stages',
      lectureBadges: [],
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
          summary: R`Stiff explicit failure, L-stability, BDF wedges, Gauss, Radau, and SDIRK.`,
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
      title: 'Local vs. Global Error',
      plainTitle: 'Local vs. Global Error',
      overviewHint: 'Order p Convergence & Equivalence',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\begin{aligned} \tau_n &= \mathcal{O}(\Delta t^{p+1}) \\ \|e_N\| &= \|y(t_N) - y_N\| = \mathcal{O}(\Delta t^p) \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\tau_n$</span> one-step defect</span>
            <span class="eq-key-item"><span class="eq-key-sym">$e_N$</span> global error at step $N$</span>
            <span class="eq-key-item"><span class="eq-key-sym">$p$</span> convergence order</span>
          </div>
        </div>
        <p class="slide-takeaway">Accumulating $N \propto 1/\Delta t$ local defects lowers global accuracy by one power of $\Delta t$, provided step errors do not amplify.</p>
      `,
      symbols: [
        {
          sym: R`$\tau_n$`,
          short: 'One-step local error',
          desc: R`One-step defect $y(t_n) - \Phi_{\Delta t}(y(t_{n-1})) = \mathcal{O}(\Delta t^{p+1})$ evaluated on the exact trajectory.`
        },
        {
          sym: R`$e_N$`,
          short: 'Global error',
          desc: R`Accumulated trajectory error $y(t_N) - y_N$ between exact state $y(t_N)$ and numerical state $y_N$.`
        },
        {
          sym: R`$N, t_N$`,
          short: 'Step count & final time',
          desc: R`Total number of discrete steps $N = (t_N - t_0)/\Delta t$ taken to reach time $t_N$.`
        },
        {
          sym: R`$p$`,
          short: 'Order of accuracy',
          desc: R`Asymptotic convergence exponent governing $\|e_N\| = \mathcal{O}(\Delta t^p)$ as $\Delta t \to 0$.`
        },
        {
          sym: R`$\Delta t$`,
          short: 'Time step',
          desc: R`Uniform step size controlling both local defect $\tau_n$ and total step count $N$.`
        },
        {
          sym: R`$L$`,
          short: 'Lipschitz constant',
          desc: R`Continuity bound $\|f(t,u)-f(t,v)\| \le L\|u-v\|$ controlling global error amplification.`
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
      title: 'Dahlquist Test Equation',
      plainTitle: 'Dahlquist Test Equation',
      overviewHint: 'Linear Amplification Factor R(z)',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\begin{aligned} \dot{y} &= \lambda y, \qquad z = \lambda\Delta t \\ y_{n+1} &= R(z)\,y_n \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\lambda \in \mathbb{C}$</span> eigenvalue</span>
            <span class="eq-key-item"><span class="eq-key-sym">$z = \lambda\Delta t$</span> scaled step</span>
            <span class="eq-key-item"><span class="eq-key-sym">$R(z)$</span> amplification factor</span>
          </div>
        </div>
        <p class="slide-takeaway">Linearizing a system decouples it into scalar test modes, each multiplied by one complex gain $R(z)$ whose magnitude governs stability.</p>
      `,
      symbols: [
        {
          sym: R`$\lambda$`,
          short: 'Eigenvalue',
          desc: R`Complex eigenvalue of the linearized Jacobian $\partial f/\partial y$, where $\operatorname{Re}(\lambda) \lt 0$ corresponds to physical decay.`
        },
        {
          sym: R`$z = \lambda\Delta t$`,
          short: 'Scaled mode',
          desc: R`Dimensionless stability-plane coordinate combining physical rate $\lambda$ and step size $\Delta t$.`
        },
        {
          sym: R`$R(z)$`,
          short: 'Amplification factor',
          desc: R`Polynomial (explicit RK) or rational (implicit RK) approximation to $e^z$ advancing $y_n$ to $y_{n+1}$.`
        },
        {
          sym: R`$y_n, \Delta t$`,
          short: 'Modal state & step',
          desc: R`Discrete modal amplitude $y_n$ at step $n$ marched with time increment $\Delta t$.`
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
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\begin{aligned} \mathcal{S} &= \{z \in \mathbb{C} : |R(z)| \le 1\} \\ \text{A-stable:} &\quad \mathbb{C}^- \subseteq \mathcal{S} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{S}$</span> stability region</span>
            <span class="eq-key-item"><span class="eq-key-sym">$R(z)$</span> gain factor</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathbb{C}^-$</span> left half-plane</span>
          </div>
        </div>
        <p class="slide-takeaway">Discrete iterates remain bounded whenever every scaled eigenvalue $z = \lambda\Delta t$ lies inside $\mathcal{S}$, starting with the two Euler baselines.</p>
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
        },
        {
          sym: R`$z, R(z)$`,
          short: 'Scaled mode & gain',
          desc: R`Complex coordinate $z = \lambda\Delta t$ and its per-step amplification factor $R(z)$.`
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
      title: 'Forward & Backward Euler',
      plainTitle: 'Forward & Backward Euler',
      overviewHint: 'Explicit Disk vs. Implicit Exterior',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$R_{\mathrm{FE}}(z) = 1 + z, \qquad R_{\mathrm{BE}}(z) = \frac{1}{1 - z}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{FE}$</span> disk $|1 + z| \le 1$</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{BE}$</span> A- and L-stable</span>
            <span class="eq-key-item"><span class="eq-key-sym">$z$</span> scaled step $\lambda\Delta t$</span>
          </div>
        </div>
        <p class="slide-takeaway">Forward Euler restricts $z$ to a bounded disk. Backward Euler remains stable for every decaying mode, motivating a weighted blend of both endpoints.</p>
      `,
      symbols: [
        {
          sym: R`$R_{\mathrm{FE}}(z), \mathrm{FE}$`,
          short: 'Forward Euler',
          desc: R`Explicit order-1 update $y_{n+1} = y_n + \Delta t f_n$ with gain $1+z$, stable on the disk $|1+z| \le 1$.`
        },
        {
          sym: R`$R_{\mathrm{BE}}(z), \mathrm{BE}$`,
          short: 'Backward Euler',
          desc: R`Implicit order-1 update $y_{n+1} = y_n + \Delta t f_{n+1}$ with gain $(1-z)^{-1}$, stable outside $|1-z| \lt 1$.`
        },
        {
          sym: R`$z$`,
          short: 'Scaled step',
          desc: R`Dimensionless test variable $z = \lambda\Delta t \in \mathbb{C}$ combining modal rate and step size.`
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
      title: R`Crank-Nicolson &amp; $\theta$-Method`,
      plainTitle: 'Crank-Nicolson & Theta',
      overviewHint: 'Blending Weight & Order 2',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$R_\theta(z) = \frac{1 + (1 - \theta)z}{1 - \theta z}, \qquad \theta \in [0, 1]$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\theta = \tfrac{1}{2}$</span> Crank-Nicolson</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\theta \ge \tfrac{1}{2}$</span> A-stable</span>
            <span class="eq-key-item"><span class="eq-key-sym">$R(\infty)$</span> stiff limit</span>
          </div>
        </div>
        <p class="slide-takeaway">Averaging start and end slopes ($\theta = \tfrac{1}{2}$) reaches second-order accuracy across all of $\mathbb{C}^-$. Higher explicit order requires sampling slopes inside the step.</p>
      `,
      symbols: [
        {
          sym: R`$\theta$`,
          short: 'Implicitness weight',
          desc: R`Convex weight in $[0,1]$ interpolating Forward Euler ($0$), Crank-Nicolson ($1/2$), and Backward Euler ($1$).`
        },
        {
          sym: R`$R_\theta(z), z$`,
          short: 'Theta gain & mode',
          desc: R`Rational amplification factor $R_\theta(z)$ evaluated at scaled eigenvalue $z = \lambda\Delta t$.`
        },
        {
          sym: R`$R(\infty)$`,
          short: 'Stiff damping limit',
          desc: R`Asymptotic value $-(1-\theta)/\theta$ as $\operatorname{Re}(z) \to -\infty$, equal to $-1$ for Crank-Nicolson and $0$ for Backward Euler.`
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
      title: 'Explicit Runge-Kutta',
      plainTitle: 'Explicit Runge-Kutta',
      overviewHint: 'Multi-Stage Slope Quadrature',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{aligned} k_i &= f\!\left(t_n + c_i\Delta t,\; y_n + \Delta t\sum_{j=1}^{i-1} a_{ij}k_j\right) \\ y_{n+1} &= y_n + \Delta t\sum_{i=1}^{s} b_i k_i \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$k_i$</span> stage slope</span>
            <span class="eq-key-item"><span class="eq-key-sym">$a_{ij}, b_i, c_i$</span> Butcher weights</span>
            <span class="eq-key-item"><span class="eq-key-sym">$s$</span> stage count</span>
          </div>
        </div>
        <p class="slide-takeaway">Explicit Runge-Kutta evaluates $s$ internal slopes to follow curved trajectories at high order without storing past states, organized in a Butcher tableau.</p>
      `,
      symbols: [
        {
          sym: R`$A, b, c$`,
          short: 'Butcher tableau',
          desc: R`Strictly lower-triangular stage matrix $a_{ij}$, quadrature weights $b_i$, and abscissae $c_i = \sum_{j=1}^{i-1} a_{ij}$.`
        },
        {
          sym: R`$k_i$`,
          short: 'Stage slope',
          desc: R`Explicit intermediate derivative evaluation of $f$ at stage node $t_n + c_i\Delta t$.`
        },
        {
          sym: R`$s$`,
          short: 'Stage count',
          desc: R`Number of internal right-hand-side evaluations $k_1, \dots, k_s$ computed per time step.`
        },
        {
          sym: R`$t_n, y_n, \Delta t$`,
          short: 'Grid state & step',
          desc: R`Current time $t_n$, numerical state $y_n$, and step increment $\Delta t$ advancing to $y_{n+1}$.`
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
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$R_p(z) = \sum_{j=0}^{p} \frac{z^j}{j!} \qquad (s = p \le 4)$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\text{RK4}$</span> $[-2.785,\; \pm 2.828i]$</span>
            <span class="eq-key-item"><span class="eq-key-sym">$p \ge 5$</span> needs $s \gt p$</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{SSP\text{-}RK3}$</span> convex TVD</span>
          </div>
        </div>
        <p class="slide-takeaway">Higher-order explicit methods widen the stability region up to $s = p = 4$, while orders above four need extra stages that also support embedded error estimates.</p>
      `,
      symbols: [
        {
          sym: R`$R_p(z), z$`,
          short: 'Taylor gain & mode',
          desc: R`Degree-$p$ truncated exponential stability polynomial in $z = \lambda\Delta t$ for explicit RK schemes with $s = p \le 4$.`
        },
        {
          sym: R`$s, p, j$`,
          short: 'Stages, order & index',
          desc: R`RHS evaluations per step $s$, convergence order $p$ ($s \ge p+1$ for $p \ge 5$), and series index $j$.`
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
      title: 'Embedded RK Errors',
      plainTitle: 'Embedded RK Errors',
      overviewHint: 'Shared Stages & FSAL Pairs',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\hat{e}_{n+1} = y_{n+1} - \hat{y}_{n+1} = \Delta t\sum_{i=1}^{s}(b_i - \hat{b}_i)\,k_i$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$b_i, \hat{b}_i$</span> paired weights</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\hat{e}_{n+1}$</span> local estimate</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{FSAL}$</span> stage reuse</span>
          </div>
        </div>
        <p class="slide-takeaway">Weighting the same stage slopes $k_i$ with two rows $b_i$ and $\hat{b}_i$ estimates local error at negligible cost for adaptive step control.</p>
      `,
      symbols: [
        {
          sym: R`$b_i, \hat{b}_i$`,
          short: 'Dual RK weights',
          desc: R`Higher-order ($p$) and embedded lower-order ($\hat{p}$) quadrature weights sharing stages $k_i$.`
        },
        {
          sym: R`$y_{n+1}, \hat{y}_{n+1}$`,
          short: 'Paired step states',
          desc: R`Order-$p$ advancing state $y_{n+1}$ and embedded order-$\hat{p}$ comparison state $\hat{y}_{n+1}$.`
        },
        {
          sym: R`$\hat{e}_{n+1}$`,
          short: 'Error estimate',
          desc: R`Local error estimate $y_{n+1} - \hat{y}_{n+1} = \mathcal{O}(\Delta t^{\hat{p}+1})$ guiding step acceptance.`
        },
        {
          sym: R`$k_i, s, \Delta t$`,
          short: 'Shared slopes & step',
          desc: R`Stage derivative evaluations $k_1, \dots, k_s$ across step size $\Delta t$.`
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
      title: 'Adaptive Step Control',
      plainTitle: 'Adaptive Step Control',
      overviewHint: 'Tolerance Scaling & PI Control',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\Delta t_{\mathrm{new}} = 0.9\,\Delta t\left(\frac{\mathrm{tol}}{\|\hat{e}_{n+1}\|}\right)^{\!\frac{1}{\hat{p}+1}}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{tol}$</span> mixed tolerance</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\hat{e}_{n+1}$</span> local estimate</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\hat{p}$</span> embedded order</span>
            <span class="eq-key-item"><span class="eq-key-sym">$0.9$</span> safety factor</span>
          </div>
        </div>
        <p class="slide-takeaway">The controller shrinks $\Delta t$ through sharp bends and stretches it across smooth segments automatically, until rapid decaying modes impose a stiffness ceiling.</p>
      `,
      symbols: [
        {
          sym: R`$\Delta t_{\mathrm{new}}, \Delta t$`,
          short: 'Proposed & current step',
          desc: R`Updated time step $\Delta t_{\mathrm{new}}$ scaled from current step $\Delta t$ by the error controller.`
        },
        {
          sym: R`$\mathrm{tol}$`,
          short: 'Error tolerance',
          desc: R`Target local error scale combining absolute and relative tolerances $\mathrm{atol} + \mathrm{rtol}\max(|y_n|, |y_{n+1}|)$.`
        },
        {
          sym: R`$\hat{e}_{n+1}, \hat{p}$`,
          short: 'Error estimate & embedded order',
          desc: R`Embedded error estimate scaling as $\mathcal{O}(\Delta t^{\hat{p}+1})$ with lower pair order $\hat{p}$ (for example $\hat{p}=4$ in DOPRI5(4)).`
        },
        {
          sym: R`$\mathrm{err}_{n+1}$`,
          short: 'Scaled error norm',
          desc: R`Dimensionless RMS ratio $\|\hat{e}_{n+1}\|/\mathrm{tol}$, accepted whenever $\mathrm{err}_{n+1} \le 1$.`
        },
        {
          sym: R`$\alpha, \beta, \eta$`,
          short: 'PI gains & safety',
          desc: R`PI controller exponents ($\alpha \gt \beta \ge 0$) and safety factor $\eta \approx 0.9$.`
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
      title: 'The Stiffness Problem',
      plainTitle: 'The Stiffness Problem',
      overviewHint: 'Timescale Separation & Stability Bottleneck',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{aligned} \kappa_s &= \frac{\max_i |\operatorname{Re}\,\lambda_i|}{\min_i |\operatorname{Re}\,\lambda_i|} \gg 1 \\ \Delta t_{\mathrm{stab}} &\ll \Delta t_{\mathrm{acc}} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\kappa_s$</span> stiffness ratio</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\lambda_i$</span> decaying eigenvalues</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\Delta t_{\mathrm{stab}}, \Delta t_{\mathrm{acc}}$</span> stability vs. accuracy step</span>
          </div>
        </div>
        <p class="slide-takeaway">A single rapidly decaying mode forces explicit solvers to take tiny steps even on a smooth trajectory, motivating implicit methods with strong damping.</p>
      `,
      symbols: [
        {
          sym: R`$\kappa_s$`,
          short: 'Stiffness ratio',
          desc: R`Ratio of fastest to slowest decaying Jacobian eigenvalues ($\kappa_s \gg 1$ signals stiffness).`
        },
        {
          sym: R`$\lambda_i$`,
          short: 'Jacobian eigenvalues',
          desc: R`Eigenvalues of $\partial f/\partial y$ with $\operatorname{Re}(\lambda_i) \lt 0$ setting physical relaxation rates.`
        },
        {
          sym: R`$\Delta t_{\mathrm{stab}}, \Delta t_{\mathrm{acc}}$`,
          short: 'Stability & accuracy steps',
          desc: R`Maximum step permitted by explicit stability versus the much larger step needed for accuracy.`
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
      title: 'A- vs. L-Stability',
      plainTitle: 'A- vs. L-Stability',
      overviewHint: 'Asymptotic Damping R(∞) = 0',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\text{L-stable: A-stable and } \lim_{\operatorname{Re}\,z \to -\infty} R(z) = 0$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{CN}$</span> $|R(\infty)| = 1$ rings</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{BE, BDF2}$</span> $R(\infty) = 0$ damps</span>
          </div>
        </div>
        <p class="slide-takeaway">L-stable schemes damp stiff transients cleanly ($R(\infty) = 0$) and eliminate Crank-Nicolson oscillations. Next, we reuse past states via multistep methods.</p>
      `,
      symbols: [
        {
          sym: R`$R(z), z$`,
          short: 'Stability gain & mode',
          desc: R`Amplification factor evaluated at scaled stiff mode $z = \lambda\Delta t$ in the left half-plane.`
        },
        {
          sym: R`$R(\infty)$`,
          short: 'Infinite-stiffness gain',
          desc: R`Asymptotic amplification as $\operatorname{Re}(z)\to -\infty$, where $R(\infty)=0$ defines L-stability.`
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
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{aligned} \sum_{j=0}^{k} \alpha_j y_{n+j} &= \Delta t\sum_{j=0}^{k} \beta_j f_{n+j} \\ z(\theta) &= \frac{\rho(e^{i\theta})}{\sigma(e^{i\theta})} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\alpha_j, \beta_j$</span> step weights</span>
            <span class="eq-key-item"><span class="eq-key-sym">$k$</span> step count</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\rho, \sigma$</span> characteristic polynomials</span>
            <span class="eq-key-item"><span class="eq-key-sym">$z(\theta)$</span> boundary locus</span>
          </div>
        </div>
        <p class="slide-takeaway">Multistep methods reuse $k$ earlier states and slopes to achieve high accuracy with one new evaluation per step, provided their parasitic roots remain stable.</p>
      `,
      symbols: [
        {
          sym: R`$\alpha_j, \beta_j$`,
          short: 'Multistep coefficients',
          desc: R`State weights $\alpha_j$ (normalized with $\alpha_k = 1$) and slope weights $\beta_j$ defining a $k$-step LMM.`
        },
        {
          sym: R`$k, y_{n+j}, f_{n+j}$`,
          short: 'History states & slopes',
          desc: R`Step count $k$ and stored states $y_{n+j}$ with derivatives $f_{n+j} = f(t_{n+j}, y_{n+j})$ across step size $\Delta t$.`
        },
        {
          sym: R`$\rho(\zeta), \sigma(\zeta)$`,
          short: 'Characteristic polynomials',
          desc: R`Generating polynomials $\rho(\zeta)=\sum_{j=0}^k\alpha_j\zeta^j$ and $\sigma(\zeta)=\sum_{j=0}^k\beta_j\zeta^j$.`
        },
        {
          sym: R`$z(\theta), \theta$`,
          short: 'Boundary locus & angle',
          desc: R`Parametric curve $\rho(e^{i\theta})/\sigma(e^{i\theta})$ over $\theta \in [0, 2\pi]$ tracing the stability boundary.`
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
      title: 'Zero-Stability',
      plainTitle: 'Zero-Stability',
      overviewHint: 'Unit Circle & 1st Barrier',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\begin{gathered} \rho(\zeta) = 0 \;\Longrightarrow\; |\zeta_i| \le 1 \\ |\zeta_i| = 1 \text{ simple} \end{gathered}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\zeta_1 = 1$</span> principal root</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\zeta_j$</span> parasitic modes</span>
          </div>
        </div>
        <p class="slide-takeaway">Any root outside the unit circle amplifies rounding noise exponentially and caps multistep order. Keeping only the future slope yields the stiff BDF family.</p>
      `,
      symbols: [
        {
          sym: R`$\rho(\zeta)$`,
          short: 'First characteristic polynomial',
          desc: R`Polynomial $\sum_{j=0}^k \alpha_j \zeta^j$ governing multistep behavior in the zero-step limit $\Delta t \to 0$.`
        },
        {
          sym: R`$\zeta_i$`,
          short: 'Amplification roots',
          desc: R`Roots of $\rho(\zeta) - z\sigma(\zeta) = 0$, with $z=0$ governing zero-stability and principal root $\zeta_1 = 1$.`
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
      title: 'BDF Stiff Solvers',
      plainTitle: 'BDF Stiff Solvers',
      overviewHint: 'BDF1-6 Implicit Stiff Family',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{aligned} \sum_{j=0}^{k} \alpha_j y_{n+j} &= \Delta t\,\beta_k f_{n+k} \\ z(\theta) &= \sum_{m=1}^{k}\frac{(1 - e^{-i\theta})^m}{m} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\alpha_j, \beta_k$</span> backward weights</span>
            <span class="eq-key-item"><span class="eq-key-sym">$f_{n+k}$</span> single implicit slope</span>
            <span class="eq-key-item"><span class="eq-key-sym">$k \le 6$</span> zero-stable range</span>
          </div>
        </div>
        <p class="slide-takeaway">Evaluating only the new slope $f_{n+k}$ opens large exterior stability regions suited to stiff systems, though order above two narrows the stable wedge.</p>
      `,
      symbols: [
        {
          sym: R`$\mathrm{BDF}\text{-}k$`,
          short: 'Backward differentiation',
          desc: R`Implicit $k$-step stiff formula fitting a degree-$k$ backward polynomial through $y_{n+k}$.`
        },
        {
          sym: R`$\alpha_j, y_{n+j}$`,
          short: 'History weights & states',
          desc: R`Backward-difference state coefficients $\alpha_j$ combining past iterates $y_{n+j}$ across step $\Delta t$.`
        },
        {
          sym: R`$\beta_k, f_{n+k}$`,
          short: 'Implicit weight & slope',
          desc: R`Single nonzero slope weight ($1, 2/3, 6/11, 12/25, 60/137, 60/147$ for BDF1–6) multiplying future derivative $f_{n+k}$.`
        },
        {
          sym: R`$z(\theta), \theta, m$`,
          short: 'Boundary locus & index',
          desc: R`Parametric BDF stability boundary over $\theta \in [0, 2\pi]$ summed across difference orders $m = 1, \dots, k$.`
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
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{aligned} \text{A-stable LMM} &\;\Longrightarrow\; p \le 2 \\ \mathcal{W}_\alpha &= \{z \in \mathbb{C} : |\arg(-z)| \lt \alpha\} \subseteq \mathcal{S} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{W}_\alpha$</span> left-plane wedge</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{BDF1-2}$</span> $\alpha = 90^\circ$</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{BDF3-6}$</span> $86^\circ \to 17.8^\circ$</span>
          </div>
        </div>
        <p class="slide-takeaway">No multistep method above order two covers all of $\mathbb{C}^-$, leaving BDF3–6 with narrowing wedges. Surpassing order two with full A-stability requires implicit Runge-Kutta.</p>
      `,
      symbols: [
        {
          sym: R`$\alpha$`,
          short: 'Wedge half-angle',
          desc: R`Maximum left-plane cone half-angle $\mathcal{W}_\alpha \subseteq \mathcal{S}$ ($90^\circ$ down to $17.8^\circ$ for BDF1–6).`
        },
        {
          sym: R`$\mathcal{W}_\alpha, \mathcal{S}$`,
          short: 'Stability wedge & region',
          desc: R`Angular sector $\mathcal{W}_\alpha$ of complex modes $z$ contained inside the stability region $\mathcal{S}$.`
        },
        {
          sym: R`$p$`,
          short: 'Method order',
          desc: R`Accuracy order capped at $p \le 2$ for any A-stable linear multistep method.`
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
      title: 'Implicit Runge-Kutta',
      plainTitle: 'Implicit Runge-Kutta',
      overviewHint: 'Coupled Stages & Rational R(z)',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{aligned} k_i &= f\!\left(t_n + c_i\Delta t,\; y_n + \Delta t\sum_{j=1}^{s} a_{ij}k_j\right) \\ R(z) &= 1 + z\,b^\top(I - zA)^{-1}\mathbf{1} \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$A, b, c$</span> full Butcher tableau</span>
            <span class="eq-key-item"><span class="eq-key-sym">$I, \mathbf{1}$</span> identity &amp; ones vector</span>
            <span class="eq-key-item"><span class="eq-key-sym">$R(z)$</span> rational Padé gain</span>
          </div>
        </div>
        <p class="slide-takeaway">Coupling all $s$ stages yields rational stability functions $R(z)$ that break past the order-two barrier. Choosing the collocation nodes separates Gauss-Legendre from Radau IIA.</p>
      `,
      symbols: [
        {
          sym: R`$A, b, c$`,
          short: 'Full Butcher tableau',
          desc: R`Dense $s \times s$ stage matrix $a_{ij}$, quadrature weights $b$, and collocation nodes $c_i \in [0,1]$.`
        },
        {
          sym: R`$k_i, s, \Delta t$`,
          short: 'Coupled slopes & step',
          desc: R`Implicit stage derivatives $k_1, \dots, k_s$ evaluated at $t_n + c_i\Delta t$ over step size $\Delta t$.`
        },
        {
          sym: R`$I, \mathbf{1}$`,
          short: 'Identity & ones vector',
          desc: R`$s \times s$ identity matrix $I$ and column vector $\mathbf{1} = [1, \dots, 1]^\top \in \mathbb{R}^s$.`
        },
        {
          sym: R`$R(z), R_{k,m}(z)$`,
          short: 'Rational Padé gain',
          desc: R`Degree-$(k,m)$ rational approximation to $e^z$ in $z = \lambda\Delta t$, where $k \lt m$ guarantees $R(\infty)=0$.`
        },
        {
          sym: R`$Y_i$`,
          short: 'Implicit stage state',
          desc: R`Internal stage state $y_n + \Delta t\sum_{j=1}^s a_{ij}k_j$ solving coupled nonlinear equations within each step.`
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
      title: 'Gauss vs. Radau IIA',
      plainTitle: 'Gauss vs. Radau IIA',
      overviewHint: 'Optimal Order 2s vs. L-Stable 2s-1',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{aligned} \text{Gauss:} &\quad R_{s,s}(z),\;\; p = 2s,\;\; |R(\infty)| = 1 \\ \text{Radau:} &\quad R_{s-1,s}(z),\;\; p = 2s-1,\;\; R(\infty) = 0 \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$s, p$</span> stages &amp; order</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Gauss}$</span> symplectic, A-stable</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Radau IIA}$</span> stiffly accurate, L-stable</span>
          </div>
        </div>
        <p class="slide-takeaway">Gauss-Legendre delivers peak order and preserves symplectic structure. Radau IIA trades one order for L-stability on stiff transients, though both require coupled stage solves.</p>
      `,
      symbols: [
        {
          sym: R`$R_{s,s}(z), R_{s-1,s}(z)$`,
          short: 'Padé stability functions',
          desc: R`Diagonal $(s,s)$ Padé gain of Gauss-Legendre and subdiagonal $(s-1,s)$ Padé gain of Radau IIA.`
        },
        {
          sym: R`$s, p$`,
          short: 'Stages & classical order',
          desc: R`Implicit stage count $s$ and classical convergence order $p$ ($2s$ for Gauss, $2s-1$ for Radau IIA).`
        },
        {
          sym: R`$R(\infty)$`,
          short: 'Stiff damping limit',
          desc: R`Asymptotic gain as $\operatorname{Re}(z) \to -\infty$, with $|R(\infty)|=1$ for Gauss and $R(\infty)=0$ for Radau IIA.`
        },
        {
          sym: R`$q$`,
          short: 'Stage order',
          desc: R`Accuracy order of internal stages $Y_i$, governing observed convergence under severe stiffness.`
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
      title: 'SDIRK Schemes',
      plainTitle: 'SDIRK Schemes',
      overviewHint: 'Single-Matrix LU Reuse',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\begin{gathered} (I - \gamma\,\Delta t\,J)\,\Delta k_i = -r_i \\ a_{ii} = \gamma \;\;(\forall i) \end{gathered}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\gamma$</span> constant diagonal</span>
            <span class="eq-key-item"><span class="eq-key-sym">$J$</span> system Jacobian</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\Delta k_i, r_i$</span> stage update &amp; residual</span>
          </div>
        </div>
        <p class="slide-takeaway">Sharing one diagonal entry $\gamma$ lets all stages reuse a single $d \times d$ matrix factorization. Next, we move from stiff decay to conservative mechanical systems.</p>
      `,
      symbols: [
        {
          sym: R`$\gamma, a_{ii}$`,
          short: 'SDIRK diagonal',
          desc: R`Constant diagonal Butcher entry $a_{ii}=\gamma \gt 0$ enabling single-matrix LU reuse across all stages.`
        },
        {
          sym: R`$I, J, \Delta t$`,
          short: 'Identity, Jacobian & step',
          desc: R`$d \times d$ identity matrix $I$, system Jacobian $J = \partial f/\partial y$, and time step $\Delta t$.`
        },
        {
          sym: R`$\Delta k_i, r_i$`,
          short: 'Newton increment & residual',
          desc: R`Newton correction $\Delta k_i$ and nonlinear stage residual $r_i$ solved sequentially for each stage $i$.`
        },
        {
          sym: R`$d$`,
          short: 'State dimension',
          desc: R`Number of scalar ODE components setting the $d \times d$ linear-solve size per SDIRK stage.`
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
      title: 'Hamiltonian Flow',
      plainTitle: 'Hamiltonian Flow',
      overviewHint: 'Canonical Flow & Symplectic 2-Form',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\begin{aligned} \dot{q} &= \frac{\partial H}{\partial p}, \qquad \dot{p} = -\frac{\partial H}{\partial q} \\ \det D\Phi_{\Delta t} &= 1 \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$q, p$</span> position &amp; momentum</span>
            <span class="eq-key-item"><span class="eq-key-sym">$H(q, p)$</span> Hamiltonian</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{d}q \wedge \mathrm{d}p$</span> phase area</span>
          </div>
        </div>
        <p class="slide-takeaway">Symplectic steppers preserve phase-space area identically so long orbits remain closed without spiraling, led by the Störmer-Verlet method.</p>
      `,
      symbols: [
        {
          sym: R`$q, p$`,
          short: 'Canonical coordinates',
          desc: R`Generalized positions $q$ and conjugate momenta $p$ with time derivatives $\dot{q}, \dot{p}$.`
        },
        {
          sym: R`$H(q, p)$`,
          short: 'Hamiltonian energy',
          desc: R`Total mechanical energy $T(p) + V(q)$ conserved exactly along continuous trajectories.`
        },
        {
          sym: R`$D\Phi_{\Delta t}$`,
          short: 'Flow-map Jacobian',
          desc: R`Derivative of the discrete step map $\Phi_{\Delta t}$, where $\det D\Phi_{\Delta t} = 1$ expresses phase-volume conservation (and symplecticity in 2D).`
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
      title: 'Störmer-Verlet',
      plainTitle: 'Störmer-Verlet',
      overviewHint: 'Kick-Drift-Kick & Bounded ΔH',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{aligned} p_{n+1/2} &= p_n - \tfrac{\Delta t}{2}\nabla V(q_n) \\ q_{n+1} &= q_n + \Delta t\,M^{-1}p_{n+1/2} \\ p_{n+1} &= p_{n+1/2} - \tfrac{\Delta t}{2}\nabla V(q_{n+1}) \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$V(q), M$</span> potential &amp; mass</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\tilde{H}$</span> shadow energy</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\omega\Delta t \lt 2$</span> stability bound</span>
          </div>
        </div>
        <p class="slide-takeaway">Reversible Verlet follows a nearby shadow Hamiltonian $\tilde{H}$, keeping energy error bounded with zero long-term drift. For damped structural finite elements, we turn to Newmark-$\beta$.</p>
      `,
      symbols: [
        {
          sym: R`$q_n, p_n, p_{n+1/2}$`,
          short: 'Position & staggered momentum',
          desc: R`Discrete position $q_n$, full-step momentum $p_n$, and half-step kick momentum $p_{n+1/2}$.`
        },
        {
          sym: R`$V(q), M$`,
          short: 'Potential & mass matrix',
          desc: R`Potential energy $V(q)$ generating conservative force $-\nabla V(q)$ and symmetric positive-definite mass matrix $M$.`
        },
        {
          sym: R`$\tilde{H}$`,
          short: 'Shadow Hamiltonian',
          desc: R`Modified energy $H + \Delta t^2 H_2 + \dots$ conserved over exponentially long horizons.`
        },
        {
          sym: R`$\omega, \Delta t$`,
          short: 'Natural frequency & step',
          desc: R`Oscillator angular frequency $\omega$ and time step $\Delta t$, requiring $\omega\Delta t \lt 2$ for linear stability.`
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
      title: R`Newmark-$\beta$ Method`,
      plainTitle: 'Newmark-beta Method',
      overviewHint: 'Second-Order Updates & Stability',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{gathered} M\ddot{u} + C\dot{u} + Ku = F(t) \\ u_{n+1} = u_n + \Delta t\,\dot{u}_n + \Delta t^2\bigl[(\tfrac{1}{2}-\beta)\ddot{u}_n + \beta\ddot{u}_{n+1}\bigr] \\ \dot{u}_{n+1} = \dot{u}_n + \Delta t\bigl[(1-\gamma)\ddot{u}_n + \gamma\ddot{u}_{n+1}\bigr] \end{gathered}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$M, C, K$</span> mass, damping, stiffness</span>
            <span class="eq-key-item"><span class="eq-key-sym">$2\beta \ge \gamma \ge \tfrac{1}{2}$</span> unconditional</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\gamma = \tfrac{1}{2}$</span> order 2</span>
          </div>
        </div>
        <p class="slide-takeaway">Average acceleration ($\beta=\tfrac{1}{4}, \gamma=\tfrac{1}{2}$) steps vibrating structures at order two with no step-size limit, yet leaves unresolved high mesh modes undamped.</p>
      `,
      symbols: [
        {
          sym: R`$M, C, K$`,
          short: 'Structural matrices',
          desc: R`Mass, viscous damping, and stiffness matrices of semi-discrete elastodynamics.`
        },
        {
          sym: R`$u, \dot{u}, \ddot{u}$`,
          short: 'Kinematics vectors',
          desc: R`Nodal displacement $u$, velocity $\dot{u}$, and acceleration $\ddot{u}$ evaluated at step $n$ and $n+1$.`
        },
        {
          sym: R`$F(t), \Delta t$`,
          short: 'External load & step',
          desc: R`Time-dependent external force vector $F(t)$ and discrete time increment $\Delta t$.`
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
      title: R`HHT-$\alpha$ Damping`,
      plainTitle: 'HHT-alpha Damping',
      overviewHint: 'High-Frequency Spectral Radius',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{aligned} \gamma &= \frac{1 - 2\alpha}{2}, \qquad \beta = \frac{(1 - \alpha)^2}{4} \\ \rho_\infty &= \frac{1 + \alpha}{1 - \alpha}, \qquad \alpha \in [-\tfrac{1}{3}, 0] \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\alpha$</span> damping weight</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\beta, \gamma$</span> linked Newmark weights</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\rho_\infty$</span> high-mode gain</span>
          </div>
        </div>
        <p class="slide-takeaway">HHT-$\alpha$ damps spurious high-frequency mesh oscillations while preserving second-order accuracy on physical motion. When distinct physics act together, we split the operators.</p>
      `,
      symbols: [
        {
          sym: R`$\alpha, \alpha_{\mathrm{HHT}}$`,
          short: 'HHT damping weight',
          desc: R`Stiffness-averaging weight $\alpha \in [-1/3, 0]$ controlling high-frequency dissipation.`
        },
        {
          sym: R`$\beta, \gamma$`,
          short: 'Linked Newmark weights',
          desc: R`Newmark parameters tied to $\alpha$ so HHT-$\alpha$ remains unconditionally stable and second-order accurate.`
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
      title: 'Lie vs. Strang Splitting',
      plainTitle: 'Lie vs. Strang Splitting',
      overviewHint: 'Symmetric Half-Step Splitting',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$e^{\Delta t(A+B)} = e^{\frac{\Delta t}{2}A}\,e^{\Delta t B}\,e^{\frac{\Delta t}{2}A} + \mathcal{O}(\Delta t^3)$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$A, B$</span> split sub-operators</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Lie}$</span> order 1, $[B, A]$ error</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Strang}$</span> order 2, symmetric</span>
          </div>
        </div>
        <p class="slide-takeaway">A symmetric half-full-half composition (Strang) reaches second-order accuracy at the same work per step as Lie splitting. When stiffness separates cleanly, IMEX couples terms directly.</p>
      `,
      symbols: [
        {
          sym: R`$A, B, \Delta t$`,
          short: 'Split operators & step',
          desc: R`Additive evolution operators $A, B$ in $\dot{y}=(A+B)y$ advanced by matrix exponentials over step $\Delta t$.`
        },
        {
          sym: R`$\varphi_{\Delta t}^{\mathcal{A}}, \varphi_{\Delta t}^{\mathcal{B}}$`,
          short: 'Sub-operator flows',
          desc: R`Exact or specialized propagators advancing individual nonlinear physical terms $\mathcal{A}$ and $\mathcal{B}$.`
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
      title: 'IMEX Schemes',
      plainTitle: 'IMEX Schemes',
      overviewHint: 'Explicit Transport, Implicit Diffusion',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\dot{y} = f_E(y) + f_I(y)$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$y, \dot{y}$</span> state &amp; rate</span>
            <span class="eq-key-item"><span class="eq-key-sym">$f_E(y)$</span> explicit transport</span>
            <span class="eq-key-item"><span class="eq-key-sym">$f_I(y)$</span> implicit diffusion</span>
          </div>
        </div>
        <p class="slide-takeaway">IMEX advances non-stiff transport explicitly and stiff diffusion implicitly, pairing speed with large time steps. Next, we apply stability theory to semi-discrete PDEs.</p>
      `,
      symbols: [
        {
          sym: R`$y, \dot{y}$`,
          short: 'State & time derivative',
          desc: R`Coupled multiphysics state vector $y(t)$ and its total time rate $\dot{y} = \mathrm{d}y/\mathrm{d}t$.`
        },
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
      title: 'Method of Lines',
      plainTitle: 'Method of Lines',
      overviewHint: 'Semi-Discrete ODE Eigenvalues',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{aligned} \dot{\mathbf{u}} &= A_h\mathbf{u}, \qquad z_k = \Delta t\,\lambda_k(A_h) \\ \lambda_k^{\mathrm{diff}} &= -\frac{4\alpha}{\Delta x^2}\sin^2\!\left(\frac{k\Delta x}{2}\right) \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{u}, A_h$</span> grid state &amp; operator</span>
            <span class="eq-key-item"><span class="eq-key-sym">$z_k$</span> scaled eigenvalue</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\alpha, k$</span> diffusivity &amp; wavenumber</span>
          </div>
        </div>
        <p class="slide-takeaway">Discretizing space first converts a PDE into an ODE system $\dot{\mathbf{u}} = A_h\mathbf{u}$ whose eigenvalues dictate time-step limits.</p>
      `,
      symbols: [
        {
          sym: R`$\mathbf{u}, \dot{\mathbf{u}}$`,
          short: 'Semi-discrete state',
          desc: R`Vector of spatial grid values $\mathbf{u}(t)$ and its continuous time derivative $\dot{\mathbf{u}}$.`
        },
        {
          sym: R`$A_h$`,
          short: 'Semi-discrete operator',
          desc: R`Spatial finite-difference or FEM matrix generated with continuous time.`
        },
        {
          sym: R`$\lambda_k(A_h), z_k$`,
          short: 'Discrete spectrum & scaled mode',
          desc: R`Eigenvalues $\lambda_k(A_h)$ (with diffusion branch $\lambda_k^{\mathrm{diff}}$) and scaled coordinates $z_k = \Delta t\,\lambda_k$.`
        },
        {
          sym: R`$\alpha, k, \Delta x$`,
          short: 'Diffusivity, wavenumber & spacing',
          desc: R`Physical diffusivity $\alpha$, spatial Fourier wavenumber $k$, and uniform mesh width $\Delta x$.`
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
      title: 'Spectra & Stability',
      plainTitle: 'Spectra & Stability',
      overviewHint: 'Spectral Inclusion & Mesh Scaling',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$\begin{gathered} \Delta t\,\lambda_k(A_h) \in \mathcal{S} \quad (\forall k) \\ \Delta t \propto \Delta x \;\;\text{(adv.)}, \qquad \Delta t \propto \Delta x^2 \;\;\text{(diff.)} \end{gathered}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{S}$</span> stability region</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Central}$</span> $i\mathbb{R}$ needs RK3/RK4</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\text{Diffusion}$</span> stiff $\Delta x^{-2}$ scaling</span>
          </div>
        </div>
        <p class="slide-takeaway">Every scaled grid eigenvalue must fit inside $\mathcal{S}$, tying mesh spacing directly to $\Delta t$. On uniform periodic grids, Fourier modes yield the exact Von Neumann test.</p>
      `,
      symbols: [
        {
          sym: R`$\lambda_k(A_h), \mathcal{S}$`,
          short: 'Spectrum & stable region',
          desc: R`Spatial eigenvalues $\lambda_k(A_h)$ whose scaled products $\Delta t\,\lambda_k$ must lie inside $\mathcal{S}$.`
        },
        {
          sym: R`$\Delta t, \Delta x$`,
          short: 'Temporal & spatial step',
          desc: R`Time step $\Delta t$ constrained linearly ($\Delta x$) for explicit advection and quadratically ($\Delta x^2$) for explicit diffusion.`
        },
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
      title: 'Von Neumann Stability',
      plainTitle: 'Von Neumann Stability',
      overviewHint: 'Fourier Amplification Factor G(ξ)',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\begin{aligned} u_j^n &= G(\xi)^n e^{ij\xi}, \qquad \xi = k\Delta x \\ |G(\xi)| &\le 1 \quad \forall\,\xi \in [-\pi, \pi] \end{aligned}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$u_j^n$</span> grid mode at $(j, n)$</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\xi = k\Delta x$</span> grid wavenumber</span>
            <span class="eq-key-item"><span class="eq-key-sym">$G(\xi)$</span> mode multiplier</span>
          </div>
        </div>
        <p class="slide-takeaway">A linear constant-coefficient grid scheme remains stable if every spatial frequency keeps $|G(\xi)| \le 1$. Splitting $G(\xi)$ into magnitude and phase reveals dissipation and dispersion.</p>
      `,
      symbols: [
        {
          sym: R`$u_j^n, j, n$`,
          short: 'Grid solution & indices',
          desc: R`Discrete PDE state $u_j^n \approx u(j\Delta x, n\Delta t)$ at spatial index $j$ and time step $n$.`
        },
        {
          sym: R`$\xi = k\Delta x$`,
          short: 'Grid wavenumber',
          desc: R`Dimensionless spatial Fourier frequency combining wavenumber $k$ and spacing $\Delta x$, from $0$ (long waves) to $\pi$ (Nyquist).`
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
      title: 'CFL & Dispersion',
      plainTitle: 'CFL & Dispersion',
      overviewHint: 'Courant Bound & Phase Speed',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$\begin{gathered} \nu = \frac{c\,\Delta t}{\Delta x}, \qquad |\nu| \le 1 \\ \frac{c_{\mathrm{num}}}{c} = -\frac{\arg G(\xi)}{\nu\,\xi} \end{gathered}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$\nu, c$</span> Courant number &amp; speed</span>
            <span class="eq-key-item"><span class="eq-key-sym">$|G| \lt 1$</span> amplitude dissipation</span>
            <span class="eq-key-item"><span class="eq-key-sym">$c_{\mathrm{num}}/c$</span> phase dispersion</span>
          </div>
        </div>
        <p class="slide-takeaway">Keeping $|\nu| \le 1$ ensures waves cross at most one cell per step while $|G(\xi)|$ and $c_{\mathrm{num}}/c$ track damping and speed lag. When spatial parallelism saturates, Parareal parallelizes across time.</p>
      `,
      symbols: [
        {
          sym: R`$\nu = c\Delta t/\Delta x$`,
          short: 'Courant number',
          desc: R`Advective CFL ratio of physical wave travel $c\Delta t$ per step to spatial grid width $\Delta x$.`
        },
        {
          sym: R`$c, c_{\mathrm{num}}$`,
          short: 'Physical & numerical speed',
          desc: R`Exact advection speed $c$ and discrete Fourier phase speed $c_{\mathrm{num}}$ inferred from $\arg G(\xi)$ at wavenumber $\xi$.`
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
      title: 'Parareal Idea',
      plainTitle: 'Parareal Idea',
      overviewHint: 'Coarse-Fine Predictor-Corrector',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero is-compact">
          <div class="eq-math">$$U_n^{k+1} = \mathcal{G}\bigl(U_{n-1}^{k+1}\bigr) + \mathcal{F}\bigl(U_{n-1}^k\bigr) - \mathcal{G}\bigl(U_{n-1}^k\bigr)$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$U_n^k$</span> slice $n$, sweep $k$</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{G}$</span> serial coarse solver</span>
            <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{F}$</span> parallel fine solver</span>
          </div>
        </div>
        <p class="slide-takeaway">A fast coarse solver sweeps serially while accurate fine solvers run in parallel across time slices, converging over $K$ sweeps to set wall-clock speedup.</p>
      `,
      symbols: [
        {
          sym: R`$U_n^k, n, k$`,
          short: 'Slice state & indices',
          desc: R`Approximate solution at time-slice boundary $t_n$ ($n = 1, \dots, P$) after Parareal correction sweep $k$.`
        },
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
      title: 'Parareal Speedup',
      plainTitle: 'Parareal Speedup',
      overviewHint: 'Finite Termination & Efficiency',
      lectureBadges: [],
      contentHtml: R`
        <div class="eq-hero">
          <div class="eq-math">$$S(P, K) \le \frac{P}{K + P / r_{\mathrm{cf}}} \lt \frac{P}{K}$$</div>
          <div class="eq-key-strip">
            <span class="eq-key-item"><span class="eq-key-sym">$S(P, K)$</span> parallel speedup</span>
            <span class="eq-key-item"><span class="eq-key-sym">$P, K$</span> slices &amp; sweeps</span>
            <span class="eq-key-item"><span class="eq-key-sym">$r_{\mathrm{cf}}$</span> fine/coarse cost ratio</span>
          </div>
        </div>
        <p class="slide-takeaway">Diffusive problems finish in a few sweeps for strong speedup, while oscillatory waves need more corrections. Next, we compare all solver families on work-precision benchmarks.</p>
      `,
      symbols: [
        {
          sym: R`$S(P, K)$`,
          short: 'Parallel speedup',
          desc: R`Ratio of serial fine wall-clock cost to Parareal wall-clock cost across $P$ slices and $K$ sweeps.`
        },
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
      title: 'Benchmark & Pareto Front',
      plainTitle: 'Benchmark & Pareto Front',
      overviewHint: 'Work-Precision Pareto Workbench',
      lectureBadges: [],
      contentHtml: '',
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
      title: 'Method Selection Guide',
      plainTitle: 'Method Selection Guide',
      overviewHint: '16 Families Across 4 Parts',
      lectureBadges: [],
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
      title: 'References',
      plainTitle: 'References',
      overviewHint: '8 Verified Classic Texts & Notes',
      lectureBadges: [],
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
      desc: R`Characteristic roots of $\rho(\zeta)-z\sigma(\zeta)=0$, where zero-stability demands $|\zeta_i(0)| \le 1$ (simple on the unit circle).`,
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
      desc: R`Infinite-stiffness amplification $\lim_{\operatorname{Re}(z)\to -\infty} R(z)$, equal to $0$ for L-stable schemes.`,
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
      desc: R`Von Neumann Fourier amplification factor, where $|G(\xi)| \le 1$ guarantees non-growing modes.`,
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
      citation: 'E. Hairer, S. P. Nørsett & G. Wanner (Vol. I, 2nd rev. ed., Springer, 1993) and E. Hairer & G. Wanner (Vol. II, 2nd rev. ed., Springer, 1996).',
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
      citation: 'J.-L. Lions, Y. Maday & G. Turinici, C. R. Acad. Sci. Paris 332(7):661-668 (2001) and M. J. Gander & S. Vandewalle, SIAM J. Sci. Comput. 29(2):556-578 (2007).',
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
