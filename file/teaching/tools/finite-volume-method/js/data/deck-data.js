(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const R = String.raw;

  EduDeck.DECK_DATA = {
    meta: {
      storageKey: 'edudeck_finite_volume_method_theme_v1',
      defaultTheme: 'light',
      brandCode: 'FVM',
      kicker: 'Educational Tools · Conservation Laws',
      tag: 'Computational Mechanics Studio',
      title: 'Finite Volume Method',
      subtitle: 'Enforcing physical conservation inside every cell through balanced face fluxes, sharp shock capture, and flexible polygonal meshes.',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      heroAriaLabel: 'Animated control-volume polygon lattice with balanced face flux arrows and a smooth traveling wave front',
      heroCtaLabel: 'Start Exploring →',
      notesHref: 'https://hanfengzhai.com/note',
      homeHref: 'https://hanfengzhai.com/',
      homeLabel: 'Home',
      homeLabelShort: 'Home',
      overviewKicker: 'Deck Navigator',
      overviewTitle: 'Finite Volume Method Map (18 Slides)',
      helpFoot: 'Tip: Interact directly with the numerical labs (adjust face fluxes, Péclet numbers, shock speeds, limiters, or polygonal meshes). Manual interaction pauses autoplay automatically.',
      signoffKicker: 'Finite Volume Studio',
      signoffHeading: 'Conserve every flux.',
      signoffSub: 'Press <kbd>S</kbd> for the symbol glossary, <kbd>G</kbd> for the 18-slide overview grid, or <kbd>T</kbd> for dark studio mode.'
    },

    parts: {
      intro: {
        label: 'The Problem',
        shortLabel: 'The Problem',
        legendLabel: 'The Problem'
      },
      'part-1': {
        label: 'Part I · Balance',
        shortLabel: 'Part I · Balance',
        legendLabel: 'Part I: Balance'
      },
      'part-2': {
        label: 'Part II · Fluxes',
        shortLabel: 'Part II · Fluxes',
        legendLabel: 'Part II: Fluxes'
      },
      'part-3': {
        label: 'Part III · Shocks & Meshes',
        shortLabel: 'Part III · Shocks',
        legendLabel: 'Part III: Shocks & Meshes'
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
        labId: 'hero-fvm',
        title: 'Finite Volume Method',
        plainTitle: 'Finite Volume Method',
        subtitle: 'Enforcing physical conservation inside every cell through balanced face fluxes, sharp shock capture, and flexible polygonal meshes.',
        overviewHint: 'Control Volumes & Face Fluxes',
        symbols: []
      },

      /* 02 · The Problem: Conservation & Shocks */
      {
        id: 'problem',
        partId: 'intro',
        layout: 'split',
        labId: 'fvm-problem',
        title: 'Conservation &amp; shocks',
        plainTitle: 'Conservation & shocks',
        overviewHint: 'Why Naive Point Updates Lose Mass',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\frac{\partial u}{\partial t} + \frac{\partial}{\partial x}\!\left(\frac{1}{2}u^2\right) = 0$$</div>
          </div>
          <ul class="point-list">
            <li><strong>The obstacle:</strong> a naive point update $u_t + u u_x = 0$ loses total mass and places the shock behind its true position.</li>
            <li><strong>The goal:</strong> update cell averages using shared face fluxes so mass and shock speed stay exact.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Non-conservative: } &u_i^{n+1} = u_i^n - \frac{\Delta t}{\Delta x}\,u_i^n(u_i^n - u_{i-1}^n) \\[4pt] \text{Conservative FVM: } &\bar{u}_i^{n+1} = \bar{u}_i^n - \frac{\Delta t}{\Delta x}\bigl(F_{i+1/2} - F_{i-1/2}\bigr) \end{aligned}$$</div>
              <p>Across a step from $u_L = 1.0$ to $u_R = 0.2$, physical conservation sets the exact shock speed at $s = (u_L + u_R)/2 = 0.6$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u(x,t)$`,
            short: 'Conserved quantity',
            desc: R`Physical density such as fluid velocity, mass density, or thermal energy evolving in space and time.`
          },
          {
            sym: R`$f(u)$`,
            short: 'Physical flux',
            desc: R`Rate at which the conserved quantity crosses a point; here $f(u) = \frac{1}{2}u^2$.`
          },
          {
            sym: R`$x_s(t)$`,
            short: 'Shock location',
            desc: R`Position of the moving discontinuity advancing at speed $s = 0.6$ for the step from $1.0$ to $0.2$.`
          }
        ]
      },

      /* 03 · Roadmap Outline */
      {
        id: 'roadmap',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'FVM roadmap',
        plainTitle: 'FVM roadmap',
        lead: 'Four focused stages from integral cell balance to shock-capturing schemes on arbitrary meshes.',
        overviewHint: 'Deck Structure & Section Jumps',
        outlineItems: [
          {
            code: '01',
            partId: 'part-1',
            partTag: 'Part I · Balance',
            title: 'Control Volume Balance',
            summary: 'Integral conservation in a cell box, Gauss divergence theorem, cell averages, and telescoping flux cancellation.',
            targetId: 'control-volume'
          },
          {
            code: '02',
            partId: 'part-2',
            partTag: 'Part II · Fluxes',
            title: 'Diffusive &amp; Advective Fluxes',
            summary: 'Two-point face gradients, harmonic conductivity across jumps, upwind versus central interpolation, and the cell Péclet limit.',
            targetId: 'diffusive-flux'
          },
          {
            code: '03',
            partId: 'part-3',
            partTag: 'Part III · Shocks',
            title: 'Shocks, Limiters &amp; Meshes',
            summary: 'Nonlinear Burgers steepening, Rankine-Hugoniot speed, Godunov Riemann fluxes, MUSCL limiters, polygons, and TVD stability.',
            targetId: 'burgers-shock'
          },
          {
            code: '04',
            partId: 'synthesis',
            partTag: 'References',
            title: 'Textbooks &amp; Notes',
            summary: 'Canonical finite-volume references by LeVeque, Patankar, Versteeg &amp; Malalasekera, Moukalled et al., and Stanford course notes.',
            targetId: 'references'
          }
        ],
        symbols: []
      },

      /* 04 · Part I: Control Volume Balance */
      {
        id: 'control-volume',
        partId: 'part-1',
        layout: 'split',
        labId: 'fvm-balance',
        title: 'Control volume balance',
        plainTitle: 'Control volume balance',
        overviewHint: 'Inflow, Outflow & Internal Source',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\frac{d}{dt}\int_{\Omega_i} u\,dV = F_L - F_R + \int_{\Omega_i} S\,dV$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Accounting law:</strong> the stored amount inside cell $\Omega_i$ rises when inflow $F_L$ and source $S$ exceed outflow $F_R$.</li>
            <li><strong>Steady equilibrium:</strong> when net boundary flow balances the internal source, the cell average holds steady.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\frac{d\bar{u}_i}{dt} = \frac{F_L - F_R}{\Delta x} + \bar{S}_i, \qquad \bar{u}_i(t) = \frac{1}{|\Omega_i|}\int_{\Omega_i} u\,dV$$</div>
              <p>Dividing the integral budget by the cell volume $|\Omega_i| = \Delta x$ yields a direct ordinary differential equation for the cell average $\bar{u}_i$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\Omega_i$`,
            short: 'Control volume',
            desc: R`Fixed geometric cell region over which the integral conservation law is enforced.`
          },
          {
            sym: R`$F_L, F_R$`,
            short: 'Left & right fluxes',
            desc: R`Rates of flow entering through the left boundary face and leaving through the right boundary face.`
          },
          {
            sym: R`$S$`,
            short: 'Volumetric source',
            desc: R`Internal generation ($S \gt 0$) or sink ($S \lt 0$) rate per unit volume inside the cell.`
          }
        ]
      },

      /* 05 · Part I: Gauss Divergence Theorem */
      {
        id: 'gauss-theorem',
        partId: 'part-1',
        layout: 'split',
        labId: 'fvm-gauss',
        title: 'Gauss divergence theorem',
        plainTitle: 'Gauss divergence theorem',
        overviewHint: 'Volume Divergence to Face Sum',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\int_{\Omega_i} \nabla \cdot \mathbf{q}\,dV = \oint_{\partial\Omega_i} \mathbf{q}\cdot\mathbf{n}\,dA \approx \sum_{f \in \partial\Omega_i} (\mathbf{q}_f \cdot \mathbf{n}_f)\,|f|$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Boundary reduction:</strong> Gauss's theorem turns a 2D or 3D divergence integral into a finite sum across cell faces.</li>
            <li><strong>Normal projection:</strong> each face contributes only the outward component $\mathbf{q}_f \cdot \mathbf{n}_f$ weighted by face length $|f|$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{S}_f = |f|\,\mathbf{n}_f, \qquad \sum_{f \in \partial\Omega_i} \mathbf{S}_f = \mathbf{0}$$</div>
              <p>For any closed polygon, the outward face-area vectors $\mathbf{S}_f$ sum identically to zero, so a uniform vector field always yields zero net flux.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{q}$`,
            short: 'Flux vector field',
            desc: R`Vector density of transport at each point in space, combining advection and diffusion.`
          },
          {
            sym: R`$\mathbf{n}_f$`,
            short: 'Outward unit normal',
            desc: R`Unit vector perpendicular to face $f$ pointing strictly outside control volume $\Omega_i$.`
          },
          {
            sym: R`$|f|$`,
            short: 'Face length or area',
            desc: R`Geometric measure of cell face $f$ (edge length in 2D, polygon surface area in 3D).`
          }
        ]
      },

      /* 06 · Part I: Cell Averages & Face Flux */
      {
        id: 'cell-averages',
        partId: 'part-1',
        layout: 'split',
        labId: 'fvm-averages',
        title: 'Cell averages &amp; face flux',
        plainTitle: 'Cell averages & face flux',
        overviewHint: 'Piecewise-Constant Cell Projection',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \bar{u}_i^n = \frac{1}{\Delta x}\int_{x_{i-1/2}}^{x_{i+1/2}} u(x,t^n)\,dx \\[5pt] \bar{u}_i^{n+1} = \bar{u}_i^n - \frac{\Delta t}{\Delta x}\bigl(F_{i+1/2} - F_{i-1/2}\bigr) \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Stored unknowns:</strong> each cell stores a single flat average $\bar{u}_i$ carrying the exact integral area under $u(x)$.</li>
            <li><strong>Mesh refinement:</strong> increasing cell count $N$ shrinks $\Delta x$ and brings the staircase closer to smooth curves and jumps alike.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$F_{i+1/2} \approx \frac{1}{\Delta t}\int_{t^n}^{t^{n+1}} f\bigl(u(x_{i+1/2}, t)\bigr)\,dt$$</div>
              <p>Because $\sum_{i=1}^N \bar{u}_i \Delta x = \int_0^1 u(x)\,dx$ holds identically for every $N$, the projection preserves total domain mass at all resolutions.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\bar{u}_i^n$`,
            short: 'Cell average at step n',
            desc: R`Spatial mean of $u(x, t^n)$ over cell $i$ spanning $[x_{i-1/2}, x_{i+1/2}]$.`
          },
          {
            sym: R`$\Delta x$`,
            short: 'Cell width',
            desc: R`Spacing $L / N$ between consecutive cell interfaces $x_{i-1/2}$ and $x_{i+1/2}$.`
          },
          {
            sym: R`$F_{i+1/2}$`,
            short: 'Numerical face flux',
            desc: R`Time-averaged approximation of the physical flux crossing interface $x_{i+1/2}$.`
          }
        ]
      },

      /* 07 · Part I: Telescoping Conservation */
      {
        id: 'telescoping',
        partId: 'part-1',
        layout: 'split',
        labId: 'fvm-telescope',
        title: 'Telescoping conservation',
        plainTitle: 'Telescoping conservation',
        overviewHint: 'Interior Fluxes Cancel Identically',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\sum_{i=1}^{N}\bigl(F_{i+1/2} - F_{i-1/2}\bigr) = F_{N+1/2} - F_{1/2}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Shared faces:</strong> the exact flux $+F_{i+1/2}$ leaving cell $i$ enters cell $i+1$ as $-F_{i+1/2}$, canceling identically.</li>
            <li><strong>Exact global mass:</strong> total mass changes only through the outer domain boundaries $F_{1/2}$ and $F_{N+1/2}$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\sum_{i=1}^{N}\bar{u}_i^{n+1}\Delta x = \sum_{i=1}^{N}\bar{u}_i^{n}\Delta x - \Delta t\bigl(F_{N+1/2} - F_{1/2}\bigr)$$</div>
              <p>Telescoping holds to floating-point precision for any valid numerical flux formula, ensuring zero artificial mass creation inside the mesh.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$F_{1/2}, F_{N+1/2}$`,
            short: 'Domain boundary fluxes',
            desc: R`Leftmost and rightmost external fluxes governing total mass change across the domain.`
          },
          {
            sym: R`$M(t)$`,
            short: 'Discrete total mass',
            desc: R`Sum $\sum_{i=1}^{N} \bar{u}_i(t)\Delta x$ of the conserved quantity across all control volumes.`
          }
        ]
      },

      /* 08 · Part II: Diffusive Face Gradients */
      {
        id: 'diffusive-flux',
        partId: 'part-2',
        layout: 'split',
        labId: 'fvm-diffusion',
        title: 'Diffusive face gradients',
        plainTitle: 'Diffusive face gradients',
        overviewHint: 'Two-Point Flux & Tridiagonal Solve',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} F_{i+1/2} = -k\,\frac{\bar{u}_{i+1} - \bar{u}_i}{\Delta x} \\[5pt] F_{i+1/2} - F_{i-1/2} = S_i \Delta x \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Two-point flux:</strong> Fourier's or Fick's law approximates the slope at face $i+1/2$ directly from the two adjacent cell centers.</li>
            <li><strong>Symmetric balance:</strong> assembling all face balances forms a clean symmetric tridiagonal system solved in $\mathcal{O}(N)$ work.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$-\frac{k}{\Delta x}\bar{u}_{i-1} + \frac{2k}{\Delta x}\bar{u}_i - \frac{k}{\Delta x}\bar{u}_{i+1} = S_i \Delta x$$</div>
              <p>At Dirichlet boundaries ($x=0$ and $x=1$), the boundary face sits distance $\Delta x / 2$ from the adjacent cell center, giving a $2k/\Delta x$ wall conductance.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$k$`,
            short: 'Diffusivity / conductivity',
            desc: R`Material transport coefficient linking the spatial gradient $\partial u/\partial x$ to diffusive flux.`
          },
          {
            sym: R`$S_i$`,
            short: 'Cell source average',
            desc: R`Average internal heat or mass generation density inside control volume $i$.`
          }
        ]
      },

      /* 09 · Part II: Harmonic Conductivity */
      {
        id: 'harmonic-mean',
        partId: 'part-2',
        layout: 'split',
        labId: 'fvm-harmonic',
        title: 'Harmonic conductivity',
        plainTitle: 'Harmonic conductivity',
        overviewHint: 'Exact Flux Across a Material Jump',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} k_{i+1/2}^{\mathrm{harm}} = \frac{2 k_1 k_2}{k_1 + k_2} \\[5pt] F_{i+1/2} = -k_{i+1/2}^{\mathrm{harm}}\frac{\bar{u}_{i+1} - \bar{u}_i}{\Delta x} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Series resistance:</strong> flow crossing a material jump $k_1 \neq k_2$ passes through two half-cells in series, requiring the harmonic mean.</li>
            <li><strong>Exact interface flux:</strong> harmonic averaging reproduces the exact flux across a $100\times$ jump, keeping interface flow continuous.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$q = -k_1\frac{u_f - \bar{u}_i}{\Delta x/2} = -k_2\frac{\bar{u}_{i+1} - u_f}{\Delta x/2} \implies q = -\frac{2k_1 k_2}{k_1 + k_2}\frac{\bar{u}_{i+1} - \bar{u}_i}{\Delta x}$$</div>
              <p>Eliminating the unknown interface temperature $u_f$ from flux continuity immediately gives Patankar's harmonic face conductivity.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$k_1, k_2$`,
            short: 'Material conductivities',
            desc: R`Distinct diffusion coefficients in the left and right regions meeting at the composite seam.`
          },
          {
            sym: R`$k^{\mathrm{harm}}$`,
            short: 'Harmonic face mean',
            desc: R`Series conductance $2k_1 k_2 / (k_1 + k_2)$ that vanishes properly if either material is an insulator.`
          },
          {
            sym: R`$u_f$`,
            short: 'Interface value',
            desc: R`Continuous field value right on the shared material interface where the slope bends sharply.`
          }
        ]
      },

      /* 10 · Part II: Upwind vs. Central Flux */
      {
        id: 'advection-flux',
        partId: 'part-2',
        layout: 'split',
        labId: 'fvm-advect',
        title: 'Upwind vs. central flux',
        plainTitle: 'Upwind vs. central flux',
        overviewHint: 'Face Interpolation in Moving Flow',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$F_{i+1/2}^{\mathrm{adv}} = a\,u_{i+1/2}, \qquad u_{i+1/2} = \begin{cases} \bar{u}_i & \text{(Upwind, } a \gt 0\text{)} \\[3pt] \tfrac{1}{2}(\bar{u}_i + \bar{u}_{i+1}) & \text{(Central)} \end{cases}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Central face average:</strong> averages left and right neighbors for second-order accuracy when diffusion is strong.</li>
            <li><strong>Upwind face value:</strong> pulls $u_{i+1/2}$ from the upstream cell to follow flow direction and keep profiles smooth.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$q = a u - k\frac{du}{dx}, \qquad u_{\mathrm{exact}}(x) = \frac{e^{\mathrm{Pe}\,x} - 1}{e^{\mathrm{Pe}} - 1}, \qquad \mathrm{Pe} = \frac{a L}{k}$$</div>
              <p>Upwind introduces $\frac{1}{2}a\Delta x$ of first-order numerical diffusion, trading sharpness near steep layers for guaranteed monotonicity.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$a$`,
            short: 'Advection velocity',
            desc: R`Transport speed carrying the scalar field $u$ across control-volume faces.`
          },
          {
            sym: R`$u_{i+1/2}$`,
            short: 'Reconstructed face value',
            desc: R`Value of $u$ estimated at interface $x_{i+1/2}$ from neighboring cell averages.`
          },
          {
            sym: R`$\mathrm{Pe}$`,
            short: 'Domain Péclet number',
            desc: R`Global ratio $a L / k$ measuring convective steepening against diffusive smoothing.`
          }
        ]
      },

      /* 11 · Part II: Cell Péclet Oscillation */
      {
        id: 'peclet-number',
        partId: 'part-2',
        layout: 'split',
        labId: 'fvm-peclet',
        title: 'Cell Péclet oscillation',
        plainTitle: 'Cell Péclet oscillation',
        overviewHint: 'Exact Pe_Δ = 2 Stability Threshold',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\mathrm{Pe}_\Delta = \frac{a\,\Delta x}{k} \le 2 \iff a_E = \frac{k}{\Delta x}\!\left(1 - \frac{\mathrm{Pe}_\Delta}{2}\right) \ge 0$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Sign flip at two:</strong> when $\mathrm{Pe}_\Delta \gt 2$, the east neighbor weight $a_E$ turns negative and breaks the discrete maximum principle.</li>
            <li><strong>Clean remedies:</strong> refine $\Delta x$ until $\mathrm{Pe}_\Delta \le 2$, or switch to upwind fluxes whose neighbor weights stay strictly positive.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$a_P \bar{u}_i = a_W \bar{u}_{i-1} + a_E \bar{u}_{i+1}, \qquad a_W = D + \frac{a}{2}, \quad a_E = D - \frac{a}{2}, \quad D = \frac{k}{\Delta x}$$</div>
              <p>Positive off-diagonal weights ($a_W, a_E \ge 0$) guarantee that every interior cell value lies between its neighbors with zero spurious undershoots.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathrm{Pe}_\Delta$`,
            short: 'Cell Péclet number',
            desc: R`Local ratio $a\Delta x / k$ comparing cell-level convection to diffusion.`
          },
          {
            sym: R`$a_E, a_W$`,
            short: 'Neighbor stencil weights',
            desc: R`Matrix coefficients multiplying $\bar{u}_{i+1}$ and $\bar{u}_{i-1}$ in the discrete cell balance.`
          },
          {
            sym: R`$D$`,
            short: 'Diffusive conductance',
            desc: R`Face conductance ratio $k / \Delta x$ setting the baseline smoothing strength.`
          }
        ]
      },

      /* 12 · Part III: Nonlinear Burgers Shock */
      {
        id: 'burgers-shock',
        partId: 'part-3',
        layout: 'split',
        labId: 'fvm-burgers',
        title: 'Nonlinear Burgers shock',
        plainTitle: 'Nonlinear Burgers shock',
        overviewHint: 'Wave Steepening & Shock Formation',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \frac{\partial u}{\partial t} + \frac{\partial}{\partial x}\!\left(\frac{1}{2}u^2\right) = 0 \\[5pt] \frac{dx}{dt} = f'(u) = u \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Self-steepening:</strong> taller crests move faster than lower troughs because the wave speed equals the amplitude $u$.</li>
            <li><strong>Finite breaking time:</strong> even a perfectly smooth initial wave folds into a sharp shock at $t_b = -1/\min u_0'(x)$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u_0(x) = \frac{1}{2} + \frac{1}{2}\sin(2\pi x) \implies t_b = \frac{1}{\pi} \approx 0.318$$</div>
              <p>After $t_b$, classical derivatives fail at the front, so the weak integral form of FVM is essential to continue the evolution.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$f'(u)$`,
            short: 'Characteristic speed',
            desc: R`Local wave propagation speed $df/du$; for Burgers equation, $f'(u) = u$.`
          },
          {
            sym: R`$t_b$`,
            short: 'Wave-breaking time',
            desc: R`Earliest instant when faster crests catch slower troughs and form a discontinuity.`
          }
        ]
      },

      /* 13 · Part III: Rankine-Hugoniot Jump */
      {
        id: 'rankine-hugoniot',
        partId: 'part-3',
        layout: 'split',
        labId: 'fvm-rh',
        title: 'Rankine-Hugoniot jump',
        plainTitle: 'Rankine-Hugoniot jump',
        overviewHint: 'Shock Speed vs. Rarefaction Fan',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$s = \frac{f(u_R) - f(u_L)}{u_R - u_L} = \frac{[\![f(u)]\!]}{[\![u]\!]}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Colliding rays ($u_L \gt u_R$):</strong> characteristics run into a single shock line moving at the Rankine-Hugoniot speed $s = \frac{1}{2}(u_L + u_R)$.</li>
            <li><strong>Spreading rays ($u_L \lt u_R$):</strong> diverging characteristics open a smooth self-similar rarefaction fan $u(x,t) = x/t$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Lax Entropy: } &f'(u_L) \gt s \gt f'(u_R) \quad \text{(physical shock)} \\[4pt] \text{Rarefaction: } &u(x,t) = \frac{x}{t} \quad \text{for } u_L t \le x \le u_R t \end{aligned}$$</div>
              <p>Integral conservation fixes the exact speed of any jump, and the Lax entropy condition selects shocks where characteristics enter the front.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$s$`,
            short: 'Shock propagation speed',
            desc: R`Exact speed $[\![f(u)]\!] / [\![u]\!]$ mandated by integral conservation across a jump.`
          },
          {
            sym: R`$u_L, u_R$`,
            short: 'Left & right jump states',
            desc: R`Constant field values immediately to the left and right of the initial discontinuity.`
          },
          {
            sym: R`$[\![\cdot]\!]$`,
            short: 'Jump bracket',
            desc: R`Difference $(\cdot)_R - (\cdot)_L$ taken across a moving shock front.`
          }
        ]
      },

      /* 14 · Part III: Godunov Riemann Solver */
      {
        id: 'godunov-riemann',
        partId: 'part-3',
        layout: 'split',
        labId: 'fvm-godunov',
        title: 'Godunov Riemann solver',
        plainTitle: 'Godunov Riemann solver',
        overviewHint: 'Exact Local Interface Flux F^G',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$F_{i+1/2}^{G} = f\bigl(u^*(u_L, u_R)\bigr) = \begin{cases} \min_{u \in [u_L, u_R]} f(u) & (u_L \le u_R) \\[4pt] \max_{u \in [u_R, u_L]} f(u) & (u_L \gt u_R) \end{cases}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Local jump problem:</strong> every pair of neighboring flat cells $(u_L, u_R)$ defines an exact miniature Riemann problem at face $x_{i+1/2}$.</li>
            <li><strong>Automatic upwinding:</strong> Godunov evaluates $f(u^*)$ at the interface state $x/t = 0$, handling left shocks, right shocks, and sonic fans automatically.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u^*(0) = \begin{cases} u_L & \text{if } u_L \gt u_R \text{ and } s \gt 0 \\ u_R & \text{if } u_L \gt u_R \text{ and } s \le 0 \\ 0 & \text{if } u_L \lt 0 \lt u_R \text{ (sonic fan)} \end{cases}$$</div>
              <p>For convex scalar fluxes like Burgers $f(u) = \frac{1}{2}u^2$, the exact Riemann interface flux collapses to a clean min/max optimization over $[u_L, u_R]$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u^*$`,
            short: 'Riemann interface state',
            desc: R`Self-similar solution evaluated right along the cell face $x/t = 0$.`
          },
          {
            sym: R`$F_{i+1/2}^{G}$`,
            short: 'Godunov numerical flux',
            desc: R`Exact conservative face flux $f(u^*)$ from solving the local Riemann problem.`
          }
        ]
      },

      /* 15 · Part III: MUSCL Slope Limiters */
      {
        id: 'muscl-limiters',
        partId: 'part-3',
        layout: 'split',
        labId: 'fvm-muscl',
        title: 'MUSCL slope limiters',
        plainTitle: 'MUSCL slope limiters',
        overviewHint: 'High-Resolution Reconstruction Without Wiggles',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} u_{i+1/2}^{L} = \bar{u}_i + \frac{1}{2}\,\psi(r_i)\,(\bar{u}_i - \bar{u}_{i-1}) \\[5pt] r_i = \frac{\bar{u}_{i+1} - \bar{u}_i}{\bar{u}_i - \bar{u}_{i-1}} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Linear reconstruction:</strong> MUSCL fits a tilted line inside each cell to reach second-order accuracy on smooth waves.</li>
            <li><strong>Slope limiting:</strong> the limiter $\psi(r_i)$ flattens slopes near sharp corners to stop Gibbs overshoots cleanly.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Minmod: } &\psi(r) = \max\bigl(0, \min(1, r)\bigr) \\[4pt] \text{Superbee: } &\psi(r) = \max\bigl(0, \min(2r, 1), \min(r, 2)\bigr) \end{aligned}$$</div>
              <p>Near smooth peaks where $r \approx 1$, $\psi(1) = 1$ restores second-order accuracy; at extrema where $r \le 0$, $\psi(r) = 0$ reverts locally to monotone first-order Godunov.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$r_i$`,
            short: 'Consecutive slope ratio',
            desc: R`Ratio $(\bar{u}_{i+1}-\bar{u}_i)/(\bar{u}_i-\bar{u}_{i-1})$ measuring local smoothness of the discrete profile.`
          },
          {
            sym: R`$\psi(r)$`,
            short: 'Flux / slope limiter',
            desc: R`Nonlinear blending weight controlling how much linear slope is added inside cell $i$.`
          },
          {
            sym: R`$u_{i+1/2}^{L}$`,
            short: 'Left interface state',
            desc: R`Piecewise-linear extrapolated value approaching face $i+1/2$ from inside cell $i$.`
          }
        ]
      },

      /* 16 · Part III: Unstructured Polygons */
      {
        id: 'unstructured-mesh',
        partId: 'part-3',
        layout: 'split',
        labId: 'fvm-voronoi',
        title: 'Unstructured polygons',
        plainTitle: 'Unstructured polygons',
        overviewHint: 'Arbitrary Cells & Skewness Correction',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \mathbf{S}_f = \mathbf{E}_f + \mathbf{T}_f \\[5pt] \mathbf{E}_f = \frac{|\mathbf{S}_f|^2}{\mathbf{d}_{PN}\cdot\mathbf{S}_f}\,\mathbf{d}_{PN} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Any cell shape:</strong> integral face summation works identically on triangles, quads, and general Voronoi polygons.</li>
            <li><strong>Non-orthogonality split:</strong> splitting $\mathbf{S}_f$ into an aligned part $\mathbf{E}_f$ and cross-diffusion part $\mathbf{T}_f$ preserves accuracy on skewed cells.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$(\nabla u)_f \cdot \mathbf{S}_f = |\mathbf{E}_f|\,\frac{\bar{u}_N - \bar{u}_P}{|\mathbf{d}_{PN}|} + \overline{(\nabla u)}_f \cdot \mathbf{T}_f$$</div>
              <p>On an orthogonal Voronoi mesh, $\mathbf{d}_{PN}$ is strictly parallel to $\mathbf{S}_f$ so $\theta_f = 0$ and the explicit cross-diffusion term $\mathbf{T}_f$ vanishes identically.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{S}_f$`,
            short: 'Face area vector',
            desc: R`Outward normal scaled by face length $|f|\,\mathbf{n}_f$ on an unstructured polygon edge.`
          },
          {
            sym: R`$\mathbf{d}_{PN}$`,
            short: 'Centroid connector',
            desc: R`Vector joining owner cell centroid $P$ to adjacent neighbor centroid $N$.`
          },
          {
            sym: R`$\mathbf{E}_f, \mathbf{T}_f$`,
            short: 'Orthogonal & skew parts',
            desc: R`Over-relaxed decomposition splitting $\mathbf{S}_f$ along $\mathbf{d}_{PN}$ plus a tangent cross-diffusion correction.`
          },
          {
            sym: R`$\theta_f$`,
            short: 'Non-orthogonality angle',
            desc: R`Angle between face normal $\mathbf{S}_f$ and centroid vector $\mathbf{d}_{PN}$.`
          }
        ]
      },

      /* 17 · Part III: TVD Stability & Choice */
      {
        id: 'tvd-stability',
        partId: 'part-3',
        layout: 'split',
        labId: 'fvm-tvd',
        title: 'TVD stability &amp; choice',
        plainTitle: 'TVD stability & choice',
        overviewHint: 'Sweby Region & Limiter Selection',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \mathrm{TV}(u^{n+1}) \le \mathrm{TV}(u^n) \\[5pt] \mathrm{TV}(u) = \sum_{i}\bigl|\bar{u}_{i+1} - \bar{u}_i\bigr| \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>No new wiggles:</strong> a Total Variation Diminishing scheme guarantees that oscillations never grow as the wave advances.</li>
            <li><strong>Sweby recipe:</strong> any limiter $\psi(r)$ staying inside the shaded Sweby wedge achieves second-order accuracy with strict TVD stability.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\text{2nd-order TVD Sweby Region: } \quad \min(r, 1) \le \psi(r) \le \min(2r, 2) \quad (r \gt 0)$$</div>
              <p>Minmod hugs the lower boundary for maximum robustness, Superbee follows the upper boundary for crisp discontinuities, and Van Leer or MC offers a smooth middle balance.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathrm{TV}(u)$`,
            short: 'Total variation',
            desc: R`Sum $\sum_i |\bar{u}_{i+1} - \bar{u}_i|$ measuring total up-and-down oscillation across the mesh.`
          },
          {
            sym: R`$\psi(r)$`,
            short: 'Sweby limiter function',
            desc: R`Limiter curve plotted against slope ratio $r$; staying inside the Sweby wedge guarantees TVD stability.`
          }
        ]
      },

      /* 18 · References (Closing) */
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References',
        plainTitle: 'References',
        lead: 'Canonical finite-volume textbooks and Stanford course notes for further study.',
        overviewHint: 'Textbooks & Stanford Notes',
        symbols: []
      }
    ],

    atlasGroups: [],

    allSymbols: [
      {
        sym: R`$u(x,t), \bar{u}_i$`,
        short: 'Field & cell average',
        desc: R`Conserved field $u$ and its volume-averaged discrete unknown $\bar{u}_i = \frac{1}{|\Omega_i|}\int_{\Omega_i} u\,dV$.`,
        part: 'Part I · Balance'
      },
      {
        sym: R`$\Omega_i, \partial\Omega_i$`,
        short: 'Control volume & boundary',
        desc: R`Cell region $\Omega_i$ and its closed set of faces $\partial\Omega_i$ over which conservation holds.`,
        part: 'Part I · Balance'
      },
      {
        sym: R`$\mathbf{q}, \mathbf{n}_f, |f|$`,
        short: 'Flux vector, normal & area',
        desc: R`Transport flux vector $\mathbf{q}$, outward unit normal $\mathbf{n}_f$, and face length or area $|f|$.`,
        part: 'Part I · Balance'
      },
      {
        sym: R`$F_{i+1/2}$`,
        short: 'Shared face flux',
        desc: R`Conservative numerical flux crossing interface $x_{i+1/2}$, shared identically by cells $i$ and $i+1$.`,
        part: 'Part I · Balance'
      },
      {
        sym: R`$k, k^{\mathrm{harm}}$`,
        short: 'Conductivity & harmonic mean',
        desc: R`Material diffusivity $k$ and series interface mean $2 k_1 k_2 / (k_1 + k_2)$ across jumps.`,
        part: 'Part II · Fluxes'
      },
      {
        sym: R`$a, \mathrm{Pe}, \mathrm{Pe}_\Delta$`,
        short: 'Speed & Péclet numbers',
        desc: R`Advection velocity $a$, global ratio $a L/k$, and cell ratio $a \Delta x / k$ governing central stability.`,
        part: 'Part II · Fluxes'
      },
      {
        sym: R`$a_E, a_W$`,
        short: 'Discrete matrix weights',
        desc: R`East and west neighbor weights; $a_E \ge 0$ holds for central fluxes when $\mathrm{Pe}_\Delta \le 2$.`,
        part: 'Part II · Fluxes'
      },
      {
        sym: R`$s, [\![\cdot]\!]$`,
        short: 'Shock speed & jump',
        desc: R`Rankine-Hugoniot speed $s = [\![f(u)]\!] / [\![u]\!]$ derived from integral balance across a discontinuity.`,
        part: 'Part III · Shocks & Meshes'
      },
      {
        sym: R`$u^*, F_{i+1/2}^G$`,
        short: 'Riemann state & Godunov flux',
        desc: R`Local interface state at $x/t = 0$ and its exact conservative Godunov flux $f(u^*)$.`,
        part: 'Part III · Shocks & Meshes'
      },
      {
        sym: R`$r_i, \psi(r), \mathrm{TV}(u)$`,
        short: 'Slope ratio, limiter & TV',
        desc: R`MUSCL slope ratio $r_i$, Sweby limiter function $\psi(r)$, and total variation $\sum_i |\bar{u}_{i+1}-\bar{u}_i|$.`,
        part: 'Part III · Shocks & Meshes'
      },
      {
        sym: R`$\mathbf{S}_f, \mathbf{E}_f, \mathbf{T}_f$`,
        short: 'Unstructured face vectors',
        desc: R`Outward face-area vector split into orthogonal centroid component $\mathbf{E}_f$ and non-orthogonal skew part $\mathbf{T}_f$.`,
        part: 'Part III · Shocks & Meshes'
      }
    ],

    references: [
      {
        kind: 'Hyperbolic FVM',
        title: 'Finite Volume Methods for Hyperbolic Problems',
        citation: 'R. J. LeVeque, Cambridge University Press (2002).',
        url: 'https://doi.org/10.1017/CBO9780511791253',
        linkLabel: 'DOI'
      },
      {
        kind: 'Classic FVM',
        title: 'Numerical Heat Transfer and Fluid Flow',
        citation: 'S. V. Patankar, Hemisphere Publishing / CRC Press (1980).',
        url: 'https://doi.org/10.1201/9781482234213',
        linkLabel: 'DOI'
      },
      {
        kind: 'CFD Textbook',
        title: 'An Introduction to Computational Fluid Dynamics: The Finite Volume Method (2nd ed.)',
        citation: 'H. K. Versteeg & W. Malalasekera, Pearson / Prentice Hall (2007).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Unstructured FVM',
        title: 'The Finite Volume Method in Computational Fluid Dynamics: An Advanced Introduction with OpenFOAM and Matlab',
        citation: 'F. Moukalled, L. Mangani & M. Darwish, Springer (2016).',
        url: 'https://doi.org/10.1007/978-3-319-16874-6',
        linkLabel: 'DOI'
      },
      {
        kind: 'Course Notes',
        title: 'Finite Volume Method Notes',
        citation: 'Hanfeng Zhai, Stanford University.',
        url: 'https://hanfengzhai.com/file/teaching/notes/FVM.pdf',
        linkLabel: 'PDF'
      },
      {
        kind: 'Course Notes',
        title: 'Computational Fluid Dynamics Notes',
        citation: 'Hanfeng Zhai, Stanford University.',
        url: 'https://hanfengzhai.com/file/teaching/notes/CFD_note.pdf',
        linkLabel: 'PDF'
      }
    ]
  };
})();
