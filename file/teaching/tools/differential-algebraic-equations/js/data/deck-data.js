(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const R = String.raw;

  EduDeck.DECK_DATA = {
    meta: {
      storageKey: 'edudeck_dae_theme_v1',
      defaultTheme: 'light',
      brandCode: 'DAE',
      kicker: 'Educational Tools · Constrained Dynamics',
      tag: 'Differential Algebraic Equations Studio',
      title: 'Differential Algebraic Equations',
      subtitle: 'Coupling differential laws with hard algebraic constraints, from index analysis to stabilized solvers.',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      heroAriaLabel: 'Animated constrained pendulum gliding on a circular algebraic manifold with normal Lagrange force vectors',
      heroCtaLabel: 'Start Exploring →',
      homeHref: 'https://hanfengzhai.com/',
      notesHref: 'https://hanfengzhai.com/note',
      homeLabel: 'Home',
      homeLabelShort: 'Home',
      overviewKicker: 'Deck Navigator',
      overviewTitle: 'Differential Algebraic Equations (18 Slides)',
      helpFoot: 'Tip: Drag initial states, tune stabilization gains, or compare implicit DAE solvers directly inside each lab. Manual interaction pauses autoplay automatically.',
      signoffKicker: 'Differential Algebraic Equations',
      signoffHeading: 'Constrained dynamics, solved cleanly.',
      signoffSub: 'Press <kbd>S</kbd> for the symbol glossary, <kbd>G</kbd> for the overview grid, or <kbd>T</kbd> for studio mode.'
    },

    parts: {
      intro: {
        label: 'The Problem',
        shortLabel: 'The Problem',
        legendLabel: 'The Problem'
      },
      'part-1': {
        label: 'Part I · Structure',
        shortLabel: 'Part I · Structure',
        legendLabel: 'Part I: Structure'
      },
      'part-2': {
        label: 'Part II · Index',
        shortLabel: 'Part II · Index',
        legendLabel: 'Part II: Index'
      },
      'part-3': {
        label: 'Part III · Solvers',
        shortLabel: 'Part III · Solvers',
        legendLabel: 'Part III: Solvers'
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
        labId: 'hero-dae',
        title: 'Differential Algebraic Equations',
        plainTitle: 'Differential Algebraic Equations',
        subtitle: 'Coupling differential laws with hard algebraic constraints, from index analysis to stabilized solvers.',
        overviewHint: 'Title & Constraint Manifold',
        symbols: []
      },

      /* 02 · Intro: Motivating Real-World Problem */
      {
        id: 'dae-problem',
        partId: 'intro',
        layout: 'split',
        labId: 'dae-problem',
        title: 'Motion with hard rules',
        plainTitle: 'Motion with hard rules',
        overviewHint: 'Free Fall vs. Constrained Pendulum',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} m\ddot{x} &= -2\lambda x, \qquad m\ddot{y} = -mg_0 - 2\lambda y \\[4pt] g(x,y) &= x^2 + y^2 - L^2 = 0 \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$m$</span> mass</span>
              <span class="eq-key-item"><span class="eq-key-sym">$(x,y)$</span> bob coordinates</span>
              <span class="eq-key-item"><span class="eq-key-sym">$g_0$</span> gravity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$L$</span> rod length</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\lambda(t)$</span> tension multiplier</span>
              <span class="eq-key-item"><span class="eq-key-sym">$g(x,y)$</span> constraint</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>The physical system:</strong> gravity pulls a mass $m$ downward while a rigid rod locks $(x, y)$ onto a circle of radius $L$.</li>
            <li><strong>Why DAEs arise:</strong> differential motion laws couple directly to an algebraic constraint $g(x, y) = 0$ that must hold at every instant.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{F}_c = -\lambda\,\nabla g(x,y) = -2\lambda\begin{pmatrix}x\\y\end{pmatrix}, \qquad T = 2\lambda L$$</div>
              <p>The multiplier $\lambda(t)$ supplies the exact signed inward rod tension $T$ (with magnitude $\|\mathbf{F}_c\| = 2|\lambda|L$) required to enforce $x^2 + y^2 = L^2$ continuously.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$m$`,
            short: 'Bob mass',
            desc: R`Inertial mass of the constrained pendulum bob.`
          },
          {
            sym: R`$(x, y)$`,
            short: 'Cartesian coordinates',
            desc: R`Horizontal and vertical bob position measured from the pivot at $(0, 0)$, with accelerations $(\ddot{x}, \ddot{y})$.`
          },
          {
            sym: R`$g_0$`,
            short: 'Gravitational acceleration',
            desc: R`Downward acceleration due to gravity ($g_0 \approx 9.81\text{ m/s}^2$).`
          },
          {
            sym: R`$L$`,
            short: 'Rod length',
            desc: R`Fixed rigid radius of the circular constraint manifold.`
          },
          {
            sym: R`$g(x,y)$`,
            short: 'Constraint function',
            desc: R`Algebraic manifold equation $x^2 + y^2 - L^2 = 0$ locking the mass at distance $L$ from the pivot.`
          },
          {
            sym: R`$\lambda(t)$`,
            short: 'Lagrange multiplier',
            desc: R`Unknown algebraic scalar generating the normal constraint force $\mathbf{F}_c = -\lambda \nabla g$.`
          },
          {
            sym: R`$\mathbf{F}_c, T$`,
            short: 'Constraint force & tension',
            desc: R`Normal rod reaction $\mathbf{F}_c = -\lambda\nabla g$ and signed inward tension $T = 2\lambda L$ with magnitude $\|\mathbf{F}_c\| = 2|\lambda|L$.`
          }
        ]
      },

      /* 03 · Intro: Roadmap (layout: 'index' renders outlineItems cards) */
      {
        id: 'dae-roadmap',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'DAE roadmap',
        plainTitle: 'DAE roadmap',
        lead: 'From the constrained pendulum, we develop DAE theory across structure, differential index, and stabilized implicit solvers.',
        overviewHint: 'Four-Part Deck Navigator',
        outlineItems: [
          {
            code: '01',
            partId: 'part-1',
            partTag: 'Part I · Slides 04-07',
            title: 'Structure &amp; models',
            summary: 'Singular mass matrices, semi-explicit form, Kirchhoff circuits, and Lagrange pendulums.',
            targetId: 'dae-vs-ode'
          },
          {
            code: '02',
            partId: 'part-2',
            partTag: 'Part II · Slides 08-11',
            title: 'Differential index',
            summary: 'Differentiation steps, noise amplification, consistent initial states, and hidden constraints.',
            targetId: 'diff-index'
          },
          {
            code: '03',
            partId: 'part-3',
            partTag: 'Part III · Slides 12-17',
            title: 'Stabilization &amp; solvers',
            summary: 'Constraint drift, Baumgarte damping, GGL index-2 reduction, BDF, Radau IIA, and workflow guide.',
            targetId: 'constraint-drift'
          },
          {
            code: '04',
            partId: 'synthesis',
            partTag: 'Closing · Slide 18',
            title: 'References',
            summary: 'Six canonical DAE textbooks and landmark papers with verified DOI links.',
            targetId: 'references'
          }
        ],
        symbols: []
      },

      /* 04 · Part I: Explicit ODE vs. DAE */
      {
        id: 'dae-vs-ode',
        partId: 'part-1',
        layout: 'split',
        labId: 'dae-vs-ode',
        title: 'Explicit ODE vs. DAE',
        plainTitle: 'Explicit ODE vs. DAE',
        overviewHint: 'Singular Mass Matrix Limit ε → 0',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$M\,\dot{y} = f(t, y), \qquad M = \begin{pmatrix} 1 & 0 \\ 0 & \varepsilon \end{pmatrix} \xrightarrow{\;\varepsilon \to 0\;} \det M = 0$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$M$</span> mass matrix</span>
              <span class="eq-key-item"><span class="eq-key-sym">$y=(x,z)^T$</span> state vector</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f=(f_1,g)^T$</span> vector field</span>
              <span class="eq-key-item"><span class="eq-key-sym">$t$</span> time</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\varepsilon$</span> fast timescale</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Singular limit:</strong> sending $\varepsilon \to 0$ collapses fast relaxation in $z$ into an instantaneous algebraic law $g(x, z) = 0$.</li>
            <li><strong>No matrix inverse:</strong> once $\det M = 0$, $M^{-1}$ fails to exist, motivating the explicit split of $y$ into differential and algebraic parts.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\dot{x} = f_1(x, z), \qquad \varepsilon\,\dot{z} = g(x, z)$$</div>
              <p>For small $\varepsilon \gt 0$, the fast state $z$ crosses a boundary layer of duration $\mathcal{O}(\varepsilon)$ onto the slow manifold $g(x,z) = 0$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$M$`,
            short: 'Mass matrix',
            desc: R`Matrix multiplying $\dot{y}$ in $M\dot{y} = f(t,y)$. It is invertible for ODEs and singular ($\det M = 0$) for DAEs.`
          },
          {
            sym: R`$y(t), \dot{y}$`,
            short: 'Full state & time rate',
            desc: R`Combined state vector $y = (x, z)^T$ pairing differential state $x$ with fast or algebraic state $z$.`
          },
          {
            sym: R`$f(t, y)$`,
            short: 'Right-hand side',
            desc: R`Coupled governing field $f = (f_1, g)^T$ evaluated at time $t$ and state $y$.`
          },
          {
            sym: R`$\varepsilon$`,
            short: 'Perturbation parameter',
            desc: R`Fast relaxation timescale separating stiff ODE transients of duration $\mathcal{O}(\varepsilon)$ from the exact DAE limit $\varepsilon = 0$.`
          },
          {
            sym: R`$f_1, g$`,
            short: 'Slow & constraint components',
            desc: R`Differential rate $f_1(x, z)$ for $\dot{x}$ and fast residual $g(x, z)$ collapsing to $g(x, z) = 0$ at $\varepsilon = 0$.`
          }
        ]
      },

      /* 05 · Part I: Semi-explicit DAE form */
      {
        id: 'semi-explicit',
        partId: 'part-1',
        layout: 'split',
        labId: 'dae-semi',
        title: 'Semi-explicit DAE form',
        plainTitle: 'Semi-explicit DAE form',
        overviewHint: 'Differential x & Algebraic z',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\dot{x} = f(t, x, z), \qquad 0 = g(t, x, z)$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$x(t)$</span> differential state</span>
              <span class="eq-key-item"><span class="eq-key-sym">$z(t)$</span> algebraic state</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f$</span> evolution law</span>
              <span class="eq-key-item"><span class="eq-key-sym">$g$</span> constraint</span>
              <span class="eq-key-item"><span class="eq-key-sym">$t$</span> time</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Two distinct roles:</strong> differential states $x$ evolve smoothly via $\dot{x} = f$, while algebraic states $z$ satisfy $g = 0$ directly.</li>
            <li><strong>Instant slaving:</strong> wherever the Jacobian $g_z = \partial g / \partial z$ is invertible, $z$ tracks a unique branch $z = \phi(t, x)$ with zero lag.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\det\!\left(\frac{\partial g}{\partial z}\right) \neq 0 \implies \frac{\partial \phi}{\partial x} = -\left(\frac{\partial g}{\partial z}\right)^{-1}\frac{\partial g}{\partial x}$$</div>
              <p>By the implicit function theorem, $g(t, x, \phi(t,x)) = 0$ locally whenever $g_z$ is nonsingular. At a fold point where $\det(g_z) = 0$, local uniqueness breaks down and structural difficulty increases.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$x(t)$`,
            short: 'Differential variable',
            desc: R`State whose time derivative $\dot{x}$ appears explicitly in the governing equations.`
          },
          {
            sym: R`$z(t)$`,
            short: 'Algebraic variable',
            desc: R`State determined instantaneously by the algebraic constraint $g(t, x, z) = 0$.`
          },
          {
            sym: R`$f(t, x, z)$`,
            short: 'Differential right-hand side',
            desc: R`Vector field governing the time evolution $\dot{x} = f(t, x, z)$ at time $t$.`
          },
          {
            sym: R`$g(t, x, z)$`,
            short: 'Algebraic constraint',
            desc: R`Equation $g(t, x, z) = 0$ restricting $(x, z)$ to the constraint manifold.`
          },
          {
            sym: R`$g_z, g_x$`,
            short: 'Constraint Jacobians',
            desc: R`Partial derivative matrices $\partial g / \partial z$ and $\partial g / \partial x$. Invertible $g_z$ defines an index-1 semi-explicit DAE.`
          },
          {
            sym: R`$\phi(t, x)$`,
            short: 'Local manifold map',
            desc: R`Implicit branch solving $g(t, x, \phi(t, x)) = 0$ near any point with $\det(g_z) \neq 0$.`
          }
        ]
      },

      /* 06 · Part I: Circuit Kirchhoff DAE */
      {
        id: 'circuit-dae',
        partId: 'part-1',
        layout: 'split',
        labId: 'dae-circuit',
        title: 'Circuit Kirchhoff DAE',
        plainTitle: 'Circuit Kirchhoff DAE',
        overviewHint: 'RC / RLC Nodal Network',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} C\,\dot{v}_C &= \frac{v_1 - v_C}{R_2} \\[4pt] 0 &= \frac{v_1 - v_{\mathrm{in}}(t)}{R_1} + \frac{v_1 - v_C}{R_2} + \frac{v_1}{R_3} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$C$</span> capacitance</span>
              <span class="eq-key-item"><span class="eq-key-sym">$v_C$</span> capacitor voltage</span>
              <span class="eq-key-item"><span class="eq-key-sym">$v_1$</span> algebraic node</span>
              <span class="eq-key-item"><span class="eq-key-sym">$v_{\mathrm{in}}$</span> source input</span>
              <span class="eq-key-item"><span class="eq-key-sym">$R_1, R_2, R_3$</span> resistances</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Invertible algebraic block:</strong> capacitors obey ODEs while resistor junctions satisfy Kirchhoff current balance with nonzero $\partial g / \partial v_1$.</li>
            <li><strong>Instant node jump:</strong> algebraic voltage $v_1(t)$ jumps immediately at step inputs while differential voltage $v_C(t)$ stays continuous.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{pmatrix} C & 0 \\ 0 & 0 \end{pmatrix}\begin{pmatrix}\dot{v}_C \\ \dot{v}_1\end{pmatrix} = \begin{pmatrix} -G_2 & G_2 \\ G_2 & -(G_1 + G_2 + G_3) \end{pmatrix}\begin{pmatrix}v_C \\ v_1\end{pmatrix} + \begin{pmatrix} 0 \\ G_1 v_{\mathrm{in}}(t) \end{pmatrix}$$</div>
              <p>Here $G_k = 1 / R_k$ is conductance. Adding an inductor $L$ with current $i_L$ appends $L\dot{i}_L = v_1 - v_C - R_2 i_L$ while keeping node 1 algebraic.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$C$`,
            short: 'Capacitance',
            desc: R`Energy storage parameter linking current to voltage rate via $C\dot{v}_C = i_C$.`
          },
          {
            sym: R`$v_C(t)$`,
            short: 'Capacitor voltage',
            desc: R`Differential state evolving smoothly according to charge conservation.`
          },
          {
            sym: R`$v_1(t)$`,
            short: 'Algebraic node voltage',
            desc: R`Resistive junction voltage fixed instantaneously by Kirchhoff current balance (KCL).`
          },
          {
            sym: R`$v_{\mathrm{in}}(t)$`,
            short: 'Input source voltage',
            desc: R`External driving waveform applied to resistor $R_1$ at time $t$.`
          },
          {
            sym: R`$R_k, G_k$`,
            short: 'Resistance & conductance',
            desc: R`Branch resistances $R_1, R_2, R_3$ and corresponding conductances $G_k = 1/R_k$.`
          },
          {
            sym: R`$L, i_L$`,
            short: 'Inductance & branch current',
            desc: R`Optional series inductor $L$ and differential current $i_L(t)$ in the RLC circuit mode.`
          }
        ]
      },

      /* 07 · Part I: Pendulum Lagrange DAE */
      {
        id: 'pendulum-dae',
        partId: 'part-1',
        layout: 'split',
        labId: 'dae-pendulum',
        title: 'Pendulum Lagrange DAE',
        plainTitle: 'Pendulum Lagrange DAE',
        overviewHint: 'Cartesian States & Tension λ(t)',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} \dot{x} &= u, \qquad m\dot{u} = -2\lambda x \\[3pt] \dot{y} &= v, \qquad m\dot{v} = -mg_0 - 2\lambda y \\[3pt] 0 &= x^2 + y^2 - L^2 \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$(x,y)$</span> position</span>
              <span class="eq-key-item"><span class="eq-key-sym">$(u,v)$</span> velocity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$m$</span> mass</span>
              <span class="eq-key-item"><span class="eq-key-sym">$g_0$</span> gravity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$L$</span> rod length</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\lambda(t)$</span> multiplier</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Dynamic tension:</strong> $\lambda(t)$ peaks at the bottom of the swing and can turn negative (compression) near the top.</li>
            <li><strong>Singular algebraic Jacobian:</strong> unlike node voltage $v_1$ in a circuit, $\lambda$ is absent from $g = 0$ ($\partial g/\partial \lambda = 0$), raising structural difficulty.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\lambda(t) = \frac{m}{2 L^2}\bigl(u^2 + v^2 - g_0\,y\bigr)$$</div>
              <p>Because $\partial g / \partial \lambda = 0$, recovering $\lambda$ requires differentiating the position constraint twice, motivating the differential index next.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$(x, y)$`,
            short: 'Bob position',
            desc: R`Cartesian coordinates of the pendulum mass measured from the pivot at $(0, 0)$.`
          },
          {
            sym: R`$(u, v)$`,
            short: 'Bob velocity',
            desc: R`Horizontal and vertical velocity components $(\dot{x}, \dot{y})$.`
          },
          {
            sym: R`$m, g_0, L$`,
            short: 'Physical parameters',
            desc: R`Pendulum mass $m$, gravitational acceleration $g_0$, and fixed rigid rod length $L$.`
          },
          {
            sym: R`$\lambda(t)$`,
            short: 'Tension multiplier',
            desc: R`Algebraic multiplier proportional to signed radial rod tension $T = 2\lambda L$.`
          }
        ]
      },

      /* 08 · Part II: Differential index */
      {
        id: 'diff-index',
        partId: 'part-2',
        layout: 'split',
        labId: 'dae-index',
        title: 'Differential index',
        plainTitle: 'Differential index',
        overviewHint: 'Counting d/dt Steps to Explicit ODE',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\nu = \min\Bigl\{\, k \in \mathbb{N}_0 \;\Big|\; \bigl\{F, \tfrac{dF}{dt}, \dots, \tfrac{d^k F}{dt^k}\bigr\} = 0 \;\Longrightarrow\; \dot{y} = \Phi(t, y) \,\Bigr\}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\nu$</span> differential index</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k$</span> derivative count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$F$</span> DAE residual</span>
              <span class="eq-key-item"><span class="eq-key-sym">$y, \dot{y}$</span> state &amp; rate</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Phi$</span> explicit ODE field</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Counting derivatives:</strong> the index $\nu$ counts how many total time differentiations uncover an explicit ODE for every variable.</li>
            <li><strong>Pendulum is index 3:</strong> differentiating $g = 0$ three times yields velocity, acceleration (solving $\lambda$), and finally $\dot{\lambda}$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} k=0:\; &x^2 + y^2 = L^2 \quad (\text{position}) \\ k=1:\; &xu + yv = 0 \quad (\text{velocity}) \\ k=2:\; &u^2 + v^2 - g_0 y - \tfrac{2\lambda}{m}L^2 = 0 \quad (\text{gives } \lambda) \\ k=3:\; &\dot{\lambda} = -\tfrac{3 m g_0}{2 L^2} v \quad (\text{explicit ODE}) \end{aligned}$$</div>
              <p>An ordinary ODE has $\nu = 0$, a regular circuit with invertible $g_z$ has $\nu = 1$, and holonomic rigid mechanics has $\nu = 3$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\nu$`,
            short: 'Differential index',
            desc: R`Minimum number of total time differentiations $k \in \mathbb{N}_0$ needed to derive an explicit ODE $\dot{y} = \Phi(t, y)$.`
          },
          {
            sym: R`$k, \mathbb{N}_0$`,
            short: 'Differentiation count',
            desc: R`Nonnegative integer order $k \in \{0, 1, 2, \dots\}$ of time differentiation applied to $F = 0$.`
          },
          {
            sym: R`$F(t,y,\dot{y})$`,
            short: 'Implicit DAE residual',
            desc: R`General fully implicit formulation combining differential and algebraic equations at time $t$.`
          },
          {
            sym: R`$\Phi(t, y)$`,
            short: 'Underlying ODE field',
            desc: R`Explicit right-hand side obtained once $\dot{y}$ is isolated for every differential and algebraic component.`
          }
        ]
      },

      /* 09 · Part II: Index-1 vs. index-2 & 3 */
      {
        id: 'index-compare',
        partId: 'part-2',
        layout: 'split',
        labId: 'dae-index-compare',
        title: 'Index-1 vs. index-2 &amp; 3',
        plainTitle: 'Index-1 vs. index-2 & 3',
        overviewHint: 'Derivative Noise Amplification',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} z_1 = \delta(t)\;(\nu=1), \quad z_2 = \dot{\delta}(t)\;(\nu=2) \\[5pt] z_3 = \ddot{\delta}(t)\;(\nu=3) \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$z_1, z_2, z_3$</span> error responses</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\delta(t)$</span> input ripple</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\nu$</span> index</span>
              <span class="eq-key-item"><span class="eq-key-sym">$A, \omega$</span> amplitude &amp; frequency</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Hidden differentiation:</strong> an index-$\nu$ DAE differentiates constraint perturbations $\nu - 1$ times internally.</li>
            <li><strong>Noise amplification:</strong> a small ripple $\delta(t) = A\sin(\omega t)$ grows by $\omega^{\nu-1}$, making index-3 problems severely ill-conditioned.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$N\,\dot{y} + y = q(t), \quad N^{\nu} = 0 \implies y(t) = \sum_{k=0}^{\nu - 1} (-N)^k\, q^{(k)}(t)$$</div>
              <p>For a nilpotent Jordan block $N$ of index $\nu$ driven by input $q(t)$, roundoff or step-size noise in $q(t)$ is differentiated up to $\nu - 1$ times.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$z_1, z_2, z_3$`,
            short: 'Index error responses',
            desc: R`Perturbation responses of algebraic variables in index-1, index-2, and index-3 DAEs.`
          },
          {
            sym: R`$\delta(t)$`,
            short: 'Input perturbation',
            desc: R`Small oscillatory error $A\sin(\omega t)$ injected into the algebraic constraint right-hand side.`
          },
          {
            sym: R`$A, \omega$`,
            short: 'Amplitude & frequency',
            desc: R`Magnitude $A$ and angular frequency $\omega$ of the ripple, amplified by $\omega^{\nu - 1}$ in an index-$\nu$ DAE.`
          },
          {
            sym: R`$N, q(t)$`,
            short: 'Nilpotent block & forcing',
            desc: R`Strictly upper-triangular matrix satisfying $N^{\nu} = 0$ and forcing $q(t)$ with $k$-th derivative $q^{(k)}(t)$.`
          }
        ]
      },

      /* 10 · Part II: Consistent initial values */
      {
        id: 'consistent-ic',
        partId: 'part-2',
        layout: 'split',
        labId: 'dae-ic',
        title: 'Consistent initial values',
        plainTitle: 'Consistent initial values',
        overviewHint: 'Projecting onto Tangent Bundle',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$g(x_0, y_0) = 0, \qquad \nabla g(x_0, y_0) \cdot \begin{pmatrix}u_0 \\ v_0\end{pmatrix} = 0$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$(x_0, y_0)$</span> initial position</span>
              <span class="eq-key-item"><span class="eq-key-sym">$(u_0, v_0)$</span> initial velocity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$g$</span> constraint</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\nabla g$</span> manifold normal</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Admissible starts only:</strong> hidden derivatives force initial position onto $g = 0$ and initial velocity tangent to it.</li>
            <li><strong>Projection step:</strong> any inconsistent guess requires nonlinear projection onto the tangent bundle before time integration begins.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{q}^* = \frac{L}{\|\mathbf{q}_0\|}\,\mathbf{q}_0, \qquad \mathbf{v}^* = \mathbf{v}_0 - \frac{\mathbf{v}_0 \cdot \mathbf{n}}{\|\mathbf{n}\|^2}\,\mathbf{n}$$</div>
              <p>With $\mathbf{q}_0 = (x_0, y_0)^T$, $\mathbf{v}_0 = (u_0, v_0)^T$, and normal $\mathbf{n} = \mathbf{q}^*$, removing the radial velocity places $(\mathbf{q}^*, \mathbf{v}^*)$ on the tangent bundle $T\mathcal{M}$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$(x_0, y_0), (u_0, v_0)$`,
            short: 'Initial position & velocity',
            desc: R`Starting Cartesian coordinates $\mathbf{q}_0 = (x_0, y_0)^T$ and velocity $\mathbf{v}_0 = (u_0, v_0)^T$ at $t = 0$.`
          },
          {
            sym: R`$\nabla g, \mathbf{n}$`,
            short: 'Manifold normal',
            desc: R`Constraint gradient $\nabla g$ perpendicular to $g = 0$, parallel to radial normal $\mathbf{n} = \mathbf{q}^*$.`
          },
          {
            sym: R`$(\mathbf{q}^*, \mathbf{v}^*)$`,
            short: 'Projected consistent state',
            desc: R`Nearest position on the circle $\|\mathbf{q}\| = L$ paired with its orthogonally projected tangent velocity.`
          },
          {
            sym: R`$T\mathcal{M}$`,
            short: 'Tangent bundle',
            desc: R`Set of all consistent position-velocity pairs satisfying $g = 0$ and $\nabla g \cdot \mathbf{v} = 0$.`
          }
        ]
      },

      /* 11 · Part II: Hidden constraints */
      {
        id: 'hidden-constraints',
        partId: 'part-2',
        layout: 'split',
        labId: 'dae-hidden',
        title: 'Hidden constraints',
        plainTitle: 'Hidden constraints',
        overviewHint: 'Position, Velocity & Acceleration',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} g &= x^2 + y^2 - L^2 = 0 \\[3pt] \dot{g} &= 2(xu + yv) = 0 \\[3pt] \ddot{g} &= 2\bigl(u^2 + v^2 - g_0 y - \tfrac{2\lambda}{m}L^2\bigr) = 0 \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$g, \dot{g}, \ddot{g}$</span> invariants</span>
              <span class="eq-key-item"><span class="eq-key-sym">$(x,y), (u,v)$</span> pos. &amp; vel.</span>
              <span class="eq-key-item"><span class="eq-key-sym">$L, m, g_0$</span> rod, mass, gravity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\lambda$</span> multiplier</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Nested invariants:</strong> every smooth pendulum trajectory obeys position, velocity, and acceleration constraints simultaneously.</li>
            <li><strong>Hidden structure:</strong> $\dot{g} = 0$ restricts $(u, v)$ to the tangent line while $\ddot{g} = 0$ pins $\lambda$ uniquely, raising a key solver question next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathcal{M}_0 = \{g = 0\} \;\supset\; \mathcal{M}_1 = \{g = \dot{g} = 0\} \;\supset\; \mathcal{M}_2 = \{g = \dot{g} = \ddot{g} = 0\}$$</div>
              <p>Each differentiation narrows the admissible state space from $\mathcal{M}_0$ to $\mathcal{M}_2$ until the algebraic multiplier $\lambda$ is uniquely pinned.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$g = 0$`,
            short: 'Position constraint',
            desc: R`Primary geometric invariant $x^2 + y^2 - L^2 = 0$ defining manifold $\mathcal{M}_0$.`
          },
          {
            sym: R`$\dot{g} = 0$`,
            short: 'Velocity constraint',
            desc: R`First hidden invariant $2(xu + yv) = 0$ enforcing zero radial velocity on $\mathcal{M}_1$.`
          },
          {
            sym: R`$\ddot{g} = 0$`,
            short: 'Acceleration constraint',
            desc: R`Second hidden invariant balancing centripetal acceleration, gravity $g_0$, mass $m$, and tension multiplier $\lambda$ on $\mathcal{M}_2$.`
          },
          {
            sym: R`$\mathcal{M}_0, \mathcal{M}_1, \mathcal{M}_2$`,
            short: 'Nested constraint manifolds',
            desc: R`Successively smaller admissible state spaces enforced by $g = 0$, $\dot{g} = 0$, and $\ddot{g} = 0$.`
          }
        ]
      },

      /* 12 · Part III: Constraint drift problem */
      {
        id: 'constraint-drift',
        partId: 'part-3',
        layout: 'split',
        labId: 'dae-drift',
        title: 'Constraint drift problem',
        plainTitle: 'Constraint drift problem',
        overviewHint: 'Quadratic Drift in Naive Index-1',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\ddot{g} = 0 \;\Longrightarrow\; g(t) = g(0) + \dot{g}(0)\,t + \mathcal{O}(h^p\, t^2)$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$g(t)$</span> position residual</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\dot{g}(0)$</span> initial rate error</span>
              <span class="eq-key-item"><span class="eq-key-sym">$t$</span> time</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> step size</span>
              <span class="eq-key-item"><span class="eq-key-sym">$p$</span> method order</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Naive reduction:</strong> replacing $g = 0$ with $\ddot{g} = 0$ yields an index-1 DAE (or reduced ODE) that discards position feedback.</li>
            <li><strong>Quadratic growth:</strong> numerical step errors enter $\dot{g}$ and integrate twice, driving the rod steadily off the circle.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\frac{d}{dt}\begin{pmatrix} g \\ \dot{g} \end{pmatrix} = \begin{pmatrix} 0 & 1 \\ 0 & 0 \end{pmatrix}\begin{pmatrix} g \\ \dot{g} \end{pmatrix} + \begin{pmatrix} 0 \\ r_h(t) \end{pmatrix}$$</div>
              <p>The double zero eigenvalue causes any discretization residual $r_h(t) = \mathcal{O}(h^p)$ to integrate twice into secular drift proportional to $t^2$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$g(t), \dot{g}, \ddot{g}$`,
            short: 'Constraint residual & rates',
            desc: R`Position violation $x(t)^2 + y(t)^2 - L^2$ and its first and second time derivatives.`
          },
          {
            sym: R`$h, p$`,
            short: 'Step size & method order',
            desc: R`Discrete time step $h$ and integrator accuracy order $p$ setting error size $\mathcal{O}(h^p)$.`
          },
          {
            sym: R`$r_h(t)$`,
            short: 'Discretization residual',
            desc: R`Small numerical forcing entering $\ddot{g} = r_h(t)$ at every time step.`
          }
        ]
      },

      /* 13 · Part III: Baumgarte stabilization */
      {
        id: 'baumgarte',
        partId: 'part-3',
        layout: 'split',
        labId: 'dae-baumgarte',
        title: 'Baumgarte stabilization',
        plainTitle: 'Baumgarte stabilization',
        overviewHint: 'Damped Constraint Attractor',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\ddot{g} + 2\alpha\,\dot{g} + \beta^2\,g = 0 \qquad (\alpha \gt 0,\; \beta \gt 0)$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$g, \dot{g}, \ddot{g}$</span> residual &amp; rates</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\alpha$</span> damping gain</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\beta$</span> restoring frequency</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Damped feedback:</strong> adding linear damping $2\alpha\dot{g}$ and spring $\beta^2 g$ replaces the double zero root with a stable attractor.</li>
            <li><strong>Gain trade-off:</strong> choosing $\alpha = \beta$ ($\zeta = 1$) gives critical damping, while overly large gains introduce numerical stiffness.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\lambda = \frac{m}{2(x^2+y^2)}\Bigl(u^2 + v^2 - g_0 y + 2\alpha(xu+yv) + \tfrac{1}{2}\beta^2(x^2+y^2-L^2)\Bigr)$$</div>
              <p>The characteristic roots are $s = -\alpha \pm \sqrt{\alpha^2 - \beta^2}$. Explicit solvers require $\alpha h$ and $\beta h$ to remain inside the stability region.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$g, \dot{g}, \ddot{g}$`,
            short: 'Constraint error & rates',
            desc: R`Position residual $g$ and its velocity and acceleration rates driven back toward zero.`
          },
          {
            sym: R`$\alpha$`,
            short: 'Velocity damping gain',
            desc: R`Feedback coefficient damping radial velocity drift $\dot{g}$ toward zero.`
          },
          {
            sym: R`$\beta$`,
            short: 'Position stiffness gain',
            desc: R`Natural frequency restoring position violation $g$ back onto the manifold.`
          },
          {
            sym: R`$\zeta$`,
            short: 'Damping ratio',
            desc: R`Dimensionless ratio $\alpha / \beta$. Setting $\zeta = 1$ yields the fastest non-oscillatory decay.`
          },
          {
            sym: R`$s, h$`,
            short: 'Error roots & step size',
            desc: R`Characteristic eigenvalues $s = -\alpha \pm \sqrt{\alpha^2 - \beta^2}$ and integration step $h$.`
          }
        ]
      },

      /* 14 · Part III: Index reduction & GGL */
      {
        id: 'index-reduction-ggl',
        partId: 'part-3',
        layout: 'split',
        labId: 'dae-ggl',
        title: 'Index reduction &amp; GGL',
        plainTitle: 'Index reduction & GGL',
        overviewHint: 'Stabilized Index-2 Mechanics',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} \dot{q} &= v - G(q)^T \mu, & M\dot{v} &= f(q) - G(q)^T \lambda \\[4pt] 0 &= g(q), & 0 &= G(q)\,v \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$q, v$</span> position &amp; velocity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$M$</span> mass matrix</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f(q)$</span> applied force</span>
              <span class="eq-key-item"><span class="eq-key-sym">$G(q)$</span> $\partial g / \partial q$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\lambda, \mu$</span> multipliers</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Gain-free stabilization:</strong> adding auxiliary multiplier $\mu$ lowers index to 2 while enforcing both $g(q) = 0$ and $G(q)v = 0$ directly.</li>
            <li><strong>Zero drift:</strong> exact solutions satisfy $\mu(t) \equiv 0$, while implicit discrete steps stay locked on both surfaces.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$G(q) = \frac{\partial g}{\partial q} = \begin{pmatrix} 2x & 2y \end{pmatrix}, \qquad G(q)\,G(q)^T\,\mu = G(q)v - \dot{g} = 0$$</div>
              <p>Gear, Gupta, and Leimkuhler (1985) showed that adding $-G^T\mu$ removes constraint drift without tuning arbitrary stabilization gains.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$q, v$`,
            short: 'Generalized state',
            desc: R`Position coordinates $q = (x, y)^T$ and velocity vector $v = (u, v)^T$.`
          },
          {
            sym: R`$M, f(q)$`,
            short: 'Inertia & applied force',
            desc: R`Symmetric positive-definite mass matrix $M$ and external force vector $f(q)$.`
          },
          {
            sym: R`$g(q), G(q)$`,
            short: 'Constraint & Jacobian',
            desc: R`Position constraint $g(q) = 0$ and Jacobian $G(q) = \partial g / \partial q$ giving $\dot{g} = G(q)v$.`
          },
          {
            sym: R`$\lambda(t)$`,
            short: 'Force multiplier',
            desc: R`Lagrange multiplier enforcing the velocity invariant $G(q)v = 0$ through force $-G(q)^T\lambda$.`
          },
          {
            sym: R`$\mu(t)$`,
            short: 'GGL velocity multiplier',
            desc: R`Auxiliary multiplier projecting positions onto $g(q) = 0$. It vanishes identically on exact solutions.`
          }
        ]
      },

      /* 15 · Part III: BDF for index-1 DAEs */
      {
        id: 'bdf-dae',
        partId: 'part-3',
        layout: 'split',
        labId: 'dae-bdf',
        title: 'BDF for index-1 DAEs',
        plainTitle: 'BDF for index-1 DAEs',
        overviewHint: 'Implicit Multistep Manifold Solve',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \sum_{j=0}^{k} \alpha_j\, x_{n+1-j} = h\,\beta_0\, f(x_{n+1}, z_{n+1}) \\[5pt] 0 = g(x_{n+1}, z_{n+1}) \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$k$</span> BDF order</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\alpha_j, \beta_0$</span> step weights</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> step size</span>
              <span class="eq-key-item"><span class="eq-key-sym">$x_{n+1}, z_{n+1}$</span> next states</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f, g$</span> DAE fields</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Direct manifold solve:</strong> each BDF step solves the differential and algebraic equations simultaneously via coupled Newton iteration.</li>
            <li><strong>Standard workhorse:</strong> variable-order BDF (DASSL, SUNDIALS IDA) handles large sparse stiff index-1 DAEs efficiently.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$J = \begin{pmatrix} \alpha_0 I - h\beta_0 f_x & -h\beta_0 f_z \\ g_x & g_z \end{pmatrix}$$</div>
              <p>BDF-1 uses $x_{n+1} - x_n = h f_{n+1}$, while BDF-2 uses $\tfrac{3}{2}x_{n+1} - 2x_n + \tfrac{1}{2}x_{n-1} = h f_{n+1}$ for second-order accuracy.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$k, j$`,
            short: 'Order & history index',
            desc: R`Multistep order $k \in \{1, \dots, 5\}$ and backward history index $j = 0, \dots, k$.`
          },
          {
            sym: R`$\alpha_j, \beta_0$`,
            short: 'BDF coefficients',
            desc: R`Linear multistep weights defining order-$k$ backward differentiation formulas.`
          },
          {
            sym: R`$h$`,
            short: 'Time step size',
            desc: R`Step increment advancing the discrete state from $t_n$ to $t_{n+1} = t_n + h$.`
          },
          {
            sym: R`$x_{n+1}, z_{n+1}$`,
            short: 'Next-step states',
            desc: R`Unknown differential and algebraic states solved jointly at time $t_{n+1}$.`
          },
          {
            sym: R`$J, I$`,
            short: 'Newton Jacobian & identity',
            desc: R`Coupled block matrix built from identity $I$ and partials $f_x, f_z, g_x, g_z$ at each implicit step.`
          }
        ]
      },

      /* 16 · Part III: Implicit RK (Radau IIA) */
      {
        id: 'radau-dae',
        partId: 'part-3',
        layout: 'split',
        labId: 'dae-radau',
        title: 'Implicit RK (Radau IIA)',
        plainTitle: 'Implicit RK (Radau IIA)',
        overviewHint: 'Stiffly Accurate Stages on Manifold',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$M\,(Y_i - y_n) = h \sum_{j=1}^{s} a_{ij}\, f(t_n + c_j h, Y_j), \qquad y_{n+1} = Y_s$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$M$</span> mass matrix</span>
              <span class="eq-key-item"><span class="eq-key-sym">$Y_i$</span> stage $i$ state</span>
              <span class="eq-key-item"><span class="eq-key-sym">$y_n, y_{n+1}$</span> step states</span>
              <span class="eq-key-item"><span class="eq-key-sym">$s$</span> stage count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a_{ij}, c_j$</span> RK tableau</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> step size</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Stiff accuracy:</strong> setting $b^T = e_s^T A$ ($c_s = 1$) places the updated step $y_{n+1} = Y_s$ directly on $g = 0$ with zero extrapolation error.</li>
            <li><strong>High stability:</strong> Radau IIA is one-step, A-stable, and L-stable across stiff index-1 and index-2 DAEs.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$c = \begin{pmatrix} 1/3 \\ 1 \end{pmatrix}, \qquad A = \begin{pmatrix} 5/12 & -1/12 \\ 3/4 & 1/4 \end{pmatrix}, \qquad b^T = \begin{pmatrix} 3/4 & 1/4 \end{pmatrix}$$</div>
              <p>Because the last row of $A$ equals $b^T$, the algebraic equation $g(X_2, Z_2) = 0$ holds directly at $t_{n+1}$ with zero extrapolation drift.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$M$`,
            short: 'Mass matrix',
            desc: R`Singular descriptor matrix multiplying stage increments $Y_i - y_n$.`
          },
          {
            sym: R`$Y_i, s$`,
            short: 'Internal RK stages',
            desc: R`Implicit stage states $Y_1, \dots, Y_s$ at times $t_n + c_i h$ satisfying $g(Y_i) = 0$.`
          },
          {
            sym: R`$y_n, y_{n+1}$`,
            short: 'Discrete states',
            desc: R`Solution at current time $t_n$ and updated time $t_{n+1} = t_n + h$, with $y_{n+1} = Y_s$.`
          },
          {
            sym: R`$a_{ij}, b_j, c_i$`,
            short: 'Butcher tableau entries',
            desc: R`Runge-Kutta matrix $A$, weights $b$, and nodes $c$. Stiff accuracy holds when $c_s = 1$ and $b^T = e_s^T A$.`
          },
          {
            sym: R`$e_s$`,
            short: 'Last unit vector',
            desc: R`Standard basis vector $(0, \dots, 0, 1)^T$ selecting the final row of $A$.`
          }
        ]
      },

      /* 17 · Part III: Practical DAE checklist */
      {
        id: 'practical-guide',
        partId: 'part-3',
        layout: 'split',
        labId: 'dae-guide',
        title: 'Practical DAE checklist',
        plainTitle: 'Practical DAE checklist',
        overviewHint: 'Applications, Index & Solver Map',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\text{Check } \nu \;\longrightarrow\; \text{Reduce if } \nu \ge 2 \;\longrightarrow\; \text{Consistent } (y_0, \dot{y}_0) \;\longrightarrow\; \text{BDF / Radau}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\nu$</span> differential index</span>
              <span class="eq-key-item"><span class="eq-key-sym">$(y_0, \dot{y}_0)$</span> consistent initial pair</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{rank}(M)$</span> differential count</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Diagnose first:</strong> inspect mass-matrix rank and differential index $\nu$ before choosing a time integrator.</li>
            <li><strong>Match the solver:</strong> use variable-order BDF (IDA) for large sparse index-1 systems and Radau IIA or GGL for tight-tolerance mechanics.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <p>Circuits and chemical equilibria are naturally index 1. Incompressible Navier-Stokes has pressure as an index-2 multiplier. Rigid multibody mechanics starts at index 3 and reduces cleanly via GGL to index 2.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\nu$`,
            short: 'Differential index',
            desc: R`Structural difficulty count guiding whether index reduction (such as GGL) is needed before solving.`
          },
          {
            sym: R`$\mathrm{rank}(M)$`,
            short: 'Differential dimension',
            desc: R`Number of independent differential equations, while the nullity of $M$ counts the algebraic constraints.`
          },
          {
            sym: R`$(y_0, \dot{y}_0)$`,
            short: 'Consistent initial pair',
            desc: R`Initial state and time derivative satisfying $F(t_0, y_0, \dot{y}_0) = 0$ plus all hidden index constraints.`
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
        lead: 'Six canonical textbooks and landmark papers on differential algebraic equations.',
        overviewHint: 'Canonical DAE Literature',
        symbols: []
      }
    ],

    atlasGroups: [],

    allSymbols: [
      {
        sym: R`$M\dot{y} = f(t,y)$`,
        short: 'Descriptor DAE',
        desc: R`Linear-derivative system with singular mass matrix ($\det M = 0$).`,
        part: 'Part I · Structure'
      },
      {
        sym: R`$x(t), z(t)$`,
        short: 'Differential & algebraic states',
        desc: R`Smooth differential state $x$ coupled with instantaneously constrained algebraic state $z$.`,
        part: 'Part I · Structure'
      },
      {
        sym: R`$g(t, x, z) = 0$`,
        short: 'Algebraic constraint',
        desc: R`Manifold equation that every valid solution must obey at every instant.`,
        part: 'Part I · Structure'
      },
      {
        sym: R`$g_z = \partial g / \partial z$`,
        short: 'Algebraic Jacobian',
        desc: R`Partial derivative matrix whose invertibility characterizes index-1 semi-explicit DAEs.`,
        part: 'Part I · Structure'
      },
      {
        sym: R`$\lambda(t)$`,
        short: 'Lagrange multiplier',
        desc: R`Algebraic variable supplying the normal constraint force $\mathbf{F}_c = -\lambda \nabla g$.`,
        part: 'Part I · Structure'
      },
      {
        sym: R`$g_0$`,
        short: 'Gravitational acceleration',
        desc: R`Downward acceleration due to gravity ($g_0 \approx 9.81\text{ m/s}^2$), distinct from constraint $g$.`,
        part: 'Part I · Structure'
      },
      {
        sym: R`$v_C, v_1$`,
        short: 'Circuit voltages',
        desc: R`Differential capacitor voltage $v_C$ and algebraic Kirchhoff resistor-node voltage $v_1$.`,
        part: 'Part I · Structure'
      },
      {
        sym: R`$\nu$`,
        short: 'Differential index',
        desc: R`Minimum count of $d/dt$ differentiations needed to obtain an explicit ODE $\dot{y} = \Phi(t,y)$.`,
        part: 'Part II · Index'
      },
      {
        sym: R`$\delta(t), \omega$`,
        short: 'Perturbation & frequency',
        desc: R`Small oscillatory error amplified by $\omega^{\nu - 1}$ in an index-$\nu$ DAE.`,
        part: 'Part II · Index'
      },
      {
        sym: R`$T\mathcal{M}$`,
        short: 'Constraint tangent bundle',
        desc: R`Set of consistent initial pairs $(q_0, v_0)$ satisfying $g(q_0)=0$ and $G(q_0)v_0=0$.`,
        part: 'Part II · Index'
      },
      {
        sym: R`$\dot{g}, \ddot{g}$`,
        short: 'Hidden constraints',
        desc: R`Velocity and acceleration invariants implied by differentiating $g(q) = 0$ along trajectories.`,
        part: 'Part II · Index'
      },
      {
        sym: R`$\alpha, \beta$`,
        short: 'Baumgarte gains',
        desc: R`Feedback damping and stiffness coefficients pulling drift back onto $g = 0$.`,
        part: 'Part III · Solvers'
      },
      {
        sym: R`$\mu(t)$`,
        short: 'GGL multiplier',
        desc: R`Second multiplier in the Gear-Gupta-Leimkuhler stabilized index-2 formulation.`,
        part: 'Part III · Solvers'
      },
      {
        sym: R`$\alpha_j, \beta_0$`,
        short: 'BDF weights',
        desc: R`Multistep coefficients in implicit Backward Differentiation Formulas for stiff DAEs.`,
        part: 'Part III · Solvers'
      },
      {
        sym: R`$Y_i, a_{ij}, b_j, c_i$`,
        short: 'Radau IIA stages & tableau',
        desc: R`Stiffly accurate implicit Runge-Kutta stages placing $y_{n+1} = Y_s$ directly on $g = 0$.`,
        part: 'Part III · Solvers'
      }
    ],

    references: [
      {
        kind: 'Canonical Textbook',
        title: 'Numerical Solution of Initial-Value Problems in Differential-Algebraic Equations',
        citation: 'K. E. Brenan, S. L. Campbell & L. R. Petzold, SIAM Classics in Applied Mathematics, Vol. 14 (1996).',
        url: 'https://doi.org/10.1137/1.9781611971224',
        linkLabel: 'DOI'
      },
      {
        kind: 'Canonical Textbook',
        title: 'Solving Ordinary Differential Equations II: Stiff and Differential-Algebraic Problems (2nd ed.)',
        citation: 'E. Hairer & G. Wanner, Springer Series in Computational Mathematics, Vol. 14 (1996).',
        url: 'https://doi.org/10.1007/978-3-642-05221-7',
        linkLabel: 'DOI'
      },
      {
        kind: 'Textbook',
        title: 'Computer Methods for Ordinary Differential Equations and Differential-Algebraic Equations',
        citation: 'U. M. Ascher & L. R. Petzold, SIAM (1998).',
        url: 'https://doi.org/10.1137/1.9781611971392',
        linkLabel: 'DOI'
      },
      {
        kind: 'Theory & Solvers',
        title: 'Differential-Algebraic Equations: Analysis and Numerical Solution',
        citation: 'P. Kunkel & V. Mehrmann, European Mathematical Society (2006).',
        url: 'https://doi.org/10.4171/017',
        linkLabel: 'DOI'
      },
      {
        kind: 'Stabilization Paper',
        title: 'Automatic integration of Euler-Lagrange equations with constraints',
        citation: 'C. W. Gear, B. Leimkuhler & G. K. Gupta, Journal of Computational and Applied Mathematics, Vol. 12-13, pp. 77-90 (1985).',
        url: 'https://doi.org/10.1016/0377-0427(85)90008-1',
        linkLabel: 'DOI'
      },
      {
        kind: 'Landmark Paper',
        title: "Differential/Algebraic Equations are not ODE's",
        citation: 'L. R. Petzold, SIAM Journal on Scientific and Statistical Computing, Vol. 3, No. 3, pp. 367-384 (1982).',
        url: 'https://doi.org/10.1137/0903023',
        linkLabel: 'DOI'
      }
    ]
  };
})();
