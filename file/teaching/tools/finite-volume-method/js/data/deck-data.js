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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u(x,t)$</span> conserved velocity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$x,\, t$</span> space and time</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f(u)=\tfrac{1}{2}u^2$</span> physical flux</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>The obstacle:</strong> rewriting the law in point form $u_t + u u_x = 0$ breaks discrete mass balance and leaves the shock trailing its exact front $x_s(t)$.</li>
            <li><strong>The remedy:</strong> updating cell averages $\bar{u}_i^n$ through shared face fluxes $F_{i\pm 1/2}$ preserves total mass and locks the shock onto its true speed $s$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Non-conservative: } &u_i^{n+1} = u_i^n - \frac{\Delta t}{\Delta x}\,u_i^n(u_i^n - u_{i-1}^n) \\[4pt] \text{Conservative FVM: } &\bar{u}_i^{n+1} = \bar{u}_i^n - \frac{\Delta t}{\Delta x}\bigl(F_{i+1/2} - F_{i-1/2}\bigr) \end{aligned}$$</div>
              <p>Here index $i$ labels each cell of width $\Delta x$, superscript $n$ marks the time level separated by step $\Delta t$, and $F_{i\pm 1/2}$ are the fluxes at the right and left faces. Across a jump from $u_L = 1.0$ to $u_R = 0.2$, integral conservation fixes the exact shock speed at $s = (u_L + u_R)/2 = 0.6$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u(x,t)$`,
            short: 'Conserved quantity',
            desc: R`Physical density such as fluid velocity, mass density, or thermal energy evolving over space $x$ and time $t$.`
          },
          {
            sym: R`$f(u)$`,
            short: 'Physical flux',
            desc: R`Rate at which the conserved quantity crosses a point. For inviscid Burgers flow, $f(u) = \frac{1}{2}u^2$.`
          },
          {
            sym: R`$\bar{u}_i^n,\, u_i^n$`,
            short: 'Cell average & point value',
            desc: R`Discrete cell-averaged state $\bar{u}_i^n$ and point sample $u_i^n$ at cell $i$ and time level $n$.`
          },
          {
            sym: R`$F_{i\pm 1/2}$`,
            short: 'Shared face fluxes',
            desc: R`Numerical fluxes crossing the right interface $x_{i+1/2}$ and left interface $x_{i-1/2}$ of cell $i$.`
          },
          {
            sym: R`$\Delta x,\, \Delta t$`,
            short: 'Grid & time steps',
            desc: R`Uniform spatial cell width $\Delta x$ and discrete marching time step $\Delta t$.`
          },
          {
            sym: R`$x_s(t),\, s$`,
            short: 'Shock position & speed',
            desc: R`Location $x_s(t)$ and propagation speed $s = (u_L + u_R)/2 = 0.6$ for the step from left state $u_L = 1.0$ to right state $u_R = 0.2$.`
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
        lead: 'Four structured stages building from integral cell conservation to shock-capturing fluxes on arbitrary meshes.',
        overviewHint: 'Deck Structure & Section Jumps',
        outlineItems: [
          {
            code: '01',
            partId: 'part-1',
            partTag: 'Part I · Balance',
            title: 'Control Volume Balance',
            summary: 'Integral conservation in one cell box, Gauss divergence theorem, cell averages, and telescoping flux cancellation.',
            targetId: 'control-volume'
          },
          {
            code: '02',
            partId: 'part-2',
            partTag: 'Part II · Fluxes',
            title: 'Diffusive &amp; Advective Fluxes',
            summary: 'Two-point face gradients, harmonic conductivity across material jumps, upwind and central interpolation, and the cell Péclet limit.',
            targetId: 'diffusive-flux'
          },
          {
            code: '03',
            partId: 'part-3',
            partTag: 'Part III · Shocks',
            title: 'Shocks, Limiters &amp; Meshes',
            summary: 'Nonlinear Burgers steepening, Rankine-Hugoniot speed, Godunov Riemann fluxes, MUSCL limiters, polygonal meshes, and TVD stability.',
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\Omega_i,\, dV$</span> control volume and element</span>
              <span class="eq-key-item"><span class="eq-key-sym">$F_L, F_R$</span> left inflow &amp; right outflow</span>
              <span class="eq-key-item"><span class="eq-key-sym">$S$</span> volumetric source</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Integral accounting:</strong> to keep conservation exact from the start, the stored amount of $u$ inside $\Omega_i$ changes solely through boundary flow $F_L - F_R$ and internal generation $S$.</li>
            <li><strong>Steady equilibrium:</strong> whenever net face flow balances the internal source, the cell average $\bar{u}_i$ holds steady, motivating a general face-sum form for 2D and 3D cells next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\frac{d\bar{u}_i}{dt} = \frac{F_L - F_R}{\Delta x} + \bar{S}_i, \qquad \bar{u}_i(t) = \frac{1}{|\Omega_i|}\int_{\Omega_i} u\,dV, \qquad \bar{S}_i = \frac{1}{|\Omega_i|}\int_{\Omega_i} S\,dV$$</div>
              <p>In one dimension with unit cross-section, the cell measure is $|\Omega_i| = \Delta x$ and $dV = dx$. Dividing the integral budget by $|\Omega_i|$ yields a direct ordinary differential equation for the cell average $\bar{u}_i(t)$ driven by the cell-averaged source $\bar{S}_i$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\Omega_i,\, |\Omega_i|$`,
            short: 'Control volume & measure',
            desc: R`Fixed geometric cell region $\Omega_i$ with volume $|\Omega_i|$ (equal to cell width $\Delta x$ in 1D per unit area).`
          },
          {
            sym: R`$u,\, \bar{u}_i(t)$`,
            short: 'Field & cell average',
            desc: R`Conserved density $u$ and its volume average $\bar{u}_i(t)$ inside control volume $\Omega_i$ at time $t$.`
          },
          {
            sym: R`$dV$`,
            short: 'Volume element',
            desc: R`Infinitesimal integration measure inside $\Omega_i$ (reducing to $dx$ in 1D per unit cross-section).`
          },
          {
            sym: R`$F_L, F_R$`,
            short: 'Left & right face fluxes',
            desc: R`Rates of flow entering through the left boundary face and leaving through the right boundary face.`
          },
          {
            sym: R`$S,\, \bar{S}_i$`,
            short: 'Volumetric source & mean',
            desc: R`Internal generation ($S \gt 0$) or sink ($S \lt 0$) rate per unit volume and its cell average $\bar{S}_i$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{q}$</span> flux vector field</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\partial\Omega_i,\, dA$</span> cell boundary &amp; area</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{n}_f,\, |f|$</span> outward normal &amp; face size</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Boundary reduction:</strong> extending the 1D difference $F_R - F_L$ to arbitrary 2D and 3D polygons, Gauss's theorem converts the volume divergence $\nabla \cdot \mathbf{q}$ into a sum over closed faces $f \in \partial\Omega_i$.</li>
            <li><strong>Normal projection:</strong> each face contributes only its outward normal flux $\mathbf{q}_f \cdot \mathbf{n}_f$ weighted by face measure $|f|$, setting up discrete time updates for cell averages next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{S}_f = |f|\,\mathbf{n}_f, \qquad \sum_{f \in \partial\Omega_i} \mathbf{S}_f = \mathbf{0}$$</div>
              <p>Here $\mathbf{S}_f$ is the outward face-area vector of face $f$. For every closed polygon or polyhedron, these vectors sum identically to $\mathbf{0}$, so a uniform flux field produces zero net outflow, and evaluating $\mathbf{q}_f$ at each face midpoint is exact for linear fields.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{q},\, \mathbf{q}_f$`,
            short: 'Flux vector & face value',
            desc: R`Spatial transport vector field $\mathbf{q}$ and its value $\mathbf{q}_f$ evaluated at the midpoint of face $f$.`
          },
          {
            sym: R`$\nabla \cdot \mathbf{q}$`,
            short: 'Flux divergence',
            desc: R`Local net outflow rate per unit volume inside control volume $\Omega_i$.`
          },
          {
            sym: R`$\partial\Omega_i,\, dA$`,
            short: 'Cell boundary & area element',
            desc: R`Closed perimeter or surface enclosing $\Omega_i$ and its differential boundary measure $dA$.`
          },
          {
            sym: R`$\mathbf{n},\, \mathbf{n}_f$`,
            short: 'Outward unit normal',
            desc: R`Unit vector perpendicular to $\partial\Omega_i$ (or discrete face $f$) pointing strictly outward from $\Omega_i$.`
          },
          {
            sym: R`$f,\, |f|$`,
            short: 'Face index & measure',
            desc: R`Discrete face $f$ belonging to $\partial\Omega_i$ with edge length (2D) or surface area (3D) $|f|$.`
          },
          {
            sym: R`$\mathbf{S}_f$`,
            short: 'Outward face-area vector',
            desc: R`Product $|f|\,\mathbf{n}_f$ whose closed-cell sum vanishes identically for any closed polygon.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\bar{u}_i^n$</span> cell average at step $n$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$x_{i\pm 1/2}$</span> cell interface locations</span>
              <span class="eq-key-item"><span class="eq-key-sym">$F_{i\pm 1/2}$</span> time-averaged face fluxes</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Discrete unknowns:</strong> applying the face-flux balance over one time step $\Delta t$ advances each flat cell average $\bar{u}_i^n$, which carries the exact integral area of $u(x,t^n)$ on $[x_{i-1/2}, x_{i+1/2}]$.</li>
            <li><strong>Exact projection at every resolution:</strong> refining cell count $N$ shrinks $\Delta x$ toward smooth profiles and jumps alike while preserving total area, preparing the global cancellation property on the next slide.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$F_{i+1/2} \approx \frac{1}{\Delta t}\int_{t^n}^{t^{n+1}} f\bigl(u(x_{i+1/2}, t)\bigr)\,dt$$</div>
              <p>Over a domain of length $L$ partitioned into $N$ cells of width $\Delta x = L/N$, the sum $\sum_{i=1}^N \bar{u}_i^n \Delta x = \int_0^L u(x,t^n)\,dx$ holds identically for every $N$ (with $L = 1$ in the interactive lab).</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\bar{u}_i^n,\, \bar{u}_i^{n+1}$`,
            short: 'Cell averages at steps n, n+1',
            desc: R`Spatial mean of $u(x, t)$ over cell $i$ spanning $[x_{i-1/2}, x_{i+1/2}]$ at time levels $t^n$ and $t^{n+1} = t^n + \Delta t$.`
          },
          {
            sym: R`$x_{i\pm 1/2}$`,
            short: 'Cell interface coordinates',
            desc: R`Left interface $x_{i-1/2}$ and right interface $x_{i+1/2}$ bounding control volume $i$.`
          },
          {
            sym: R`$\Delta x,\, \Delta t$`,
            short: 'Cell width & time step',
            desc: R`Spatial spacing $\Delta x = L / N$ across $N$ cells on $[0, L]$ and discrete step $\Delta t = t^{n+1} - t^n$.`
          },
          {
            sym: R`$F_{i\pm 1/2}$`,
            short: 'Numerical face fluxes',
            desc: R`Time-averaged approximations of the physical flux $f(u)$ crossing interfaces $x_{i+1/2}$ and $x_{i-1/2}$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$N$</span> total number of cells</span>
              <span class="eq-key-item"><span class="eq-key-sym">$F_{i\pm 1/2}$</span> interior shared fluxes</span>
              <span class="eq-key-item"><span class="eq-key-sym">$F_{1/2}, F_{N+1/2}$</span> outer domain fluxes</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Shared-face cancellation:</strong> summing the cell update over all $N$ cells cancels every interior face identically because flux leaving cell $i$ as $-F_{i+1/2}$ enters cell $i+1$ as $+F_{i+1/2}$.</li>
            <li><strong>Exact global budget:</strong> discrete total mass $M(t)$ changes strictly through the domain boundaries $F_{1/2}$ and $F_{N+1/2}$, leaving Part II free to design accurate physical formulas for $F_{i+1/2}$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$M^{n+1} = M^n - \Delta t\bigl(F_{N+1/2} - F_{1/2}\bigr), \qquad M^n = \sum_{i=1}^{N}\bar{u}_i^{n}\Delta x$$</div>
              <p>Because each interior interface stores one single-valued flux $F_{i+1/2}$, telescoping holds to floating-point precision for every consistent flux formula with zero artificial mass creation inside the mesh.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$i,\, N$`,
            short: 'Cell index & count',
            desc: R`Control volume index running from $1$ to total cell count $N$.`
          },
          {
            sym: R`$F_{i\pm 1/2}$`,
            short: 'Interior face fluxes',
            desc: R`Single-valued numerical fluxes shared by adjacent control volumes across interior faces.`
          },
          {
            sym: R`$F_{1/2}, F_{N+1/2}$`,
            short: 'Domain boundary fluxes',
            desc: R`Leftmost inflow boundary flux and rightmost outflow boundary flux governing global mass change.`
          },
          {
            sym: R`$M^n,\, M(t)$`,
            short: 'Discrete total mass',
            desc: R`Total conserved quantity $\sum_{i=1}^{N} \bar{u}_i^n\Delta x$ summed across all $N$ cells over time step $\Delta t$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$k$</span> uniform diffusivity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\bar{u}_i, \bar{u}_{i+1}$</span> adjacent cell averages</span>
              <span class="eq-key-item"><span class="eq-key-sym">$S_i$</span> cell source average</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Two-point diffusive flux:</strong> beginning Part II with steady conduction, Fourier's or Fick's law approximates the gradient at face $i+1/2$ directly from the two neighboring cell centers separated by $\Delta x$.</li>
            <li><strong>Symmetric tridiagonal solve:</strong> inserting $F_{i\pm 1/2}$ into every cell balance produces a symmetric tridiagonal matrix solved in $\mathcal{O}(N)$ work, assuming uniform $k$ before we handle material jumps next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$-\frac{k}{\Delta x}\bar{u}_{i-1} + \frac{2k}{\Delta x}\bar{u}_i - \frac{k}{\Delta x}\bar{u}_{i+1} = S_i \Delta x$$</div>
              <p>Here $\bar{u}_{i-1}, \bar{u}_i, \bar{u}_{i+1}$ are three consecutive cell averages. At Dirichlet walls ($x=0$ and $x=1$), each boundary face sits distance $\Delta x / 2$ from the adjacent cell center, giving a wall conductance of $2k/\Delta x$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$F_{i\pm 1/2}$`,
            short: 'Diffusive face fluxes',
            desc: R`Two-point discrete fluxes crossing the right and left faces of cell $i$.`
          },
          {
            sym: R`$k$`,
            short: 'Diffusivity / conductivity',
            desc: R`Material transport coefficient linking the spatial gradient $\partial u/\partial x$ to diffusive flux.`
          },
          {
            sym: R`$\bar{u}_{i-1}, \bar{u}_i, \bar{u}_{i+1}$`,
            short: 'Neighbor cell averages',
            desc: R`Cell-averaged field values in the three-point stencil centered on control volume $i$.`
          },
          {
            sym: R`$\Delta x,\, N$`,
            short: 'Cell width & count',
            desc: R`Uniform spacing between adjacent cell centers across $N$ control volumes.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$k_1, k_2$</span> left &amp; right conductivities</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k_{i+1/2}^{\mathrm{harm}}$</span> series face conductivity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$F_{i+1/2}$</span> continuous interface flux</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Series resistance:</strong> when diffusivity jumps from $k_1$ to $k_2$ across a composite seam, transport passes through two half-cells of width $\Delta x/2$ in series, yielding the harmonic mean.</li>
            <li><strong>Exact seam flux:</strong> harmonic averaging reproduces the exact heat flux even across a $100\times$ contrast and vanishes when either side insulates, completing diffusion before we add fluid advection next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$q = -k_1\frac{u_f - \bar{u}_i}{\Delta x/2} = -k_2\frac{\bar{u}_{i+1} - u_f}{\Delta x/2} \implies q = -\frac{2k_1 k_2}{k_1 + k_2}\frac{\bar{u}_{i+1} - \bar{u}_i}{\Delta x}$$</div>
              <p>Equating the continuous left and right half-cell fluxes $q$ eliminates the unknown seam value $u_f$ and recovers Patankar's harmonic face conductivity directly.</p>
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
            sym: R`$k_{i+1/2}^{\mathrm{harm}}$`,
            short: 'Harmonic face conductivity',
            desc: R`Series conductance $2k_1 k_2 / (k_1 + k_2)$ that vanishes properly if either material is an insulator.`
          },
          {
            sym: R`$F_{i+1/2},\, q$`,
            short: 'Interface diffusive flux',
            desc: R`Discrete face flux $F_{i+1/2}$ matching the continuous steady flux $q$ across the material seam.`
          },
          {
            sym: R`$\bar{u}_i, \bar{u}_{i+1}, \Delta x$`,
            short: 'Cell values & spacing',
            desc: R`Adjacent cell averages on either side of the seam separated by uniform cell width $\Delta x$.`
          },
          {
            sym: R`$u_f$`,
            short: 'Interface value',
            desc: R`Continuous field value directly on the shared material seam where the spatial slope bends.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$F_{i+1/2}^{\mathrm{adv}}$</span> advective face flux</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a$</span> flow velocity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_{i+1/2}$</span> face-interpolated state</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Directional transport:</strong> adding bulk flow speed $a$ to diffusion requires reconstructing the scalar value $u_{i+1/2}$ at each cell face from adjacent cell averages $\bar{u}_i$ and $\bar{u}_{i+1}$.</li>
            <li><strong>Accuracy and monotonicity trade-off:</strong> central averaging achieves second-order accuracy when diffusion dominates, while upwind follows the upstream flow to suppress oscillations whose exact threshold appears next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$q = a u - k\frac{du}{dx}, \qquad u_{\mathrm{exact}}(x) = \frac{e^{\mathrm{Pe}\,x/L} - 1}{e^{\mathrm{Pe}} - 1}, \qquad \mathrm{Pe} = \frac{a L}{k}$$</div>
              <p>On a domain of length $L$ ($L=1$ in the lab) with diffusivity $k$ and total flux $q$, first-order upwind adds $\frac{1}{2}a\Delta x$ of numerical diffusion, trading boundary-layer sharpness for strict monotonicity.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$F_{i+1/2}^{\mathrm{adv}}$`,
            short: 'Advective face flux',
            desc: R`Convective transport rate $a\,u_{i+1/2}$ crossing cell interface $x_{i+1/2}$.`
          },
          {
            sym: R`$a$`,
            short: 'Advection velocity',
            desc: R`Constant transport speed carrying the scalar field $u$ across control-volume faces.`
          },
          {
            sym: R`$u_{i+1/2},\, \bar{u}_i, \bar{u}_{i+1}$`,
            short: 'Face & cell values',
            desc: R`Interface value $u_{i+1/2}$ estimated from left cell average $\bar{u}_i$ and right cell average $\bar{u}_{i+1}$.`
          },
          {
            sym: R`$q,\, k,\, L$`,
            short: 'Total flux, diffusivity & length',
            desc: R`Combined advection-diffusion flux $q$, diffusivity $k$, and domain length $L$ spanning $x \in [0, L]$.`
          },
          {
            sym: R`$\mathrm{Pe},\, u_{\mathrm{exact}}(x)$`,
            short: 'Domain Péclet & exact profile',
            desc: R`Global ratio $a L / k$ governing the steep boundary layer in the exact solution $u_{\mathrm{exact}}(x)$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{Pe}_\Delta$</span> cell Péclet number</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a_E$</span> east neighbor weight</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a, \Delta x, k$</span> speed, cell width, diffusivity</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Sign flip at two:</strong> explaining the central wiggles seen on the previous slide, exceeding $\mathrm{Pe}_\Delta = 2$ turns the east weight $a_E$ negative and violates the discrete maximum principle.</li>
            <li><strong>Monotone remedies:</strong> refining $\Delta x$ until $\mathrm{Pe}_\Delta \le 2$ or switching to upwind keeps every neighbor weight positive, concluding linear fluxes before Part III turns to nonlinear shocks.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$a_P \bar{u}_i = a_W \bar{u}_{i-1} + a_E \bar{u}_{i+1}, \qquad a_W = D + \frac{a}{2}, \quad a_E = D - \frac{a}{2}, \quad a_P = a_W + a_E = 2D$$</div>
              <p>With diffusive face conductance $D = k/\Delta x$ and positive velocity $a \gt 0$, non-negative neighbor weights ($a_W, a_E \ge 0$) ensure that $\bar{u}_i$ is a convex average of $\bar{u}_{i-1}$ and $\bar{u}_{i+1}$ with zero spurious undershoots.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathrm{Pe}_\Delta$`,
            short: 'Cell Péclet number',
            desc: R`Local dimensionless ratio $a\Delta x / k$ comparing cell-level convection to diffusion.`
          },
          {
            sym: R`$a_P, a_W, a_E$`,
            short: 'Stencil matrix weights',
            desc: R`Center weight $a_P = a_W + a_E$ and west/east neighbor coefficients multiplying $\bar{u}_{i-1}$ and $\bar{u}_{i+1}$.`
          },
          {
            sym: R`$D$`,
            short: 'Diffusive conductance',
            desc: R`Face conductance ratio $k / \Delta x$ setting the baseline diffusive coupling.`
          },
          {
            sym: R`$a,\, \Delta x,\, k$`,
            short: 'Velocity, width & diffusivity',
            desc: R`Advection speed $a \gt 0$, uniform grid spacing $\Delta x$, and diffusivity $k$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u(x,t)$</span> wave amplitude &amp; speed</span>
              <span class="eq-key-item"><span class="eq-key-sym">$dx/dt$</span> characteristic ray slope</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f'(u)$</span> flux derivative $df/du$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Self-steepening:</strong> moving from constant speed $a$ in Part II to nonlinear flux $f(u) = \frac{1}{2}u^2$, taller crests outrun lower troughs because the local wave speed equals $u$.</li>
            <li><strong>Finite breaking time:</strong> every smooth wave with a negative slope folds into a shock at $t_b = -1/\min u_0'(x)$, where classical derivatives fail and the jump relation on the next slide takes over.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u_0(x) = \frac{1}{2} + \frac{1}{2}\sin(2\pi x) \implies t_b = -\frac{1}{\min_x u_0'(x)} = \frac{1}{\pi} \approx 0.318$$</div>
              <p>Here $u_0(x) = u(x,0)$ is the initial wave profile and $u_0'(x)$ is its spatial slope. Once $t \ge t_b$, smooth derivatives cease to exist at the front, so the integral control-volume balance is required to evolve the wave.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u(x,t),\, u_0(x)$`,
            short: 'Field & initial profile',
            desc: R`Nonlinear velocity field $u(x,t)$ over position $x$ and time $t$, starting from smooth profile $u_0(x) = u(x,0)$.`
          },
          {
            sym: R`$f(u),\, f'(u)$`,
            short: 'Flux & characteristic speed',
            desc: R`Nonlinear flux $f(u) = \frac{1}{2}u^2$ and local wave propagation speed $dx/dt = df/du = u$.`
          },
          {
            sym: R`$t_b,\, u_0'(x)$`,
            short: 'Breaking time & initial slope',
            desc: R`Earliest time $t_b = -1/\min_x u_0'(x)$ when faster crests overtake slower troughs to form a shock.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$s$</span> shock propagation speed</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_L, u_R$</span> left &amp; right states</span>
              <span class="eq-key-item"><span class="eq-key-sym">$[\![\cdot]\!]$</span> jump $(\cdot)_R - (\cdot)_L$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Colliding rays ($u_L \gt u_R$):</strong> integral conservation across a post-breaking discontinuity pins the shock speed to $s = \frac{1}{2}(u_L + u_R)$ for Burgers flux $f(u) = \frac{1}{2}u^2$.</li>
            <li><strong>Spreading rays ($u_L \lt u_R$):</strong> diverging characteristics open a smooth self-similar rarefaction fan $u(x,t) = x/t$, supplying the exact local solution that Godunov's face flux uses next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Lax Entropy: } &f'(u_L) \gt s \gt f'(u_R) \quad \text{(physical shock)} \\[4pt] \text{Rarefaction: } &u(x,t) = \frac{x}{t} \quad \text{for } u_L t \le x \le u_R t \end{aligned}$$</div>
              <p>Here $f'(u_L)$ and $f'(u_R)$ are the characteristic speeds on the left and right sides of the initial jump at $x = 0$. The Lax entropy inequality selects physical shocks into which characteristics converge as time $t$ advances.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$s$`,
            short: 'Shock propagation speed',
            desc: R`Exact front speed $[\![f(u)]\!] / [\![u]\!]$ mandated by integral conservation across a discontinuity.`
          },
          {
            sym: R`$u_L, u_R$`,
            short: 'Left & right jump states',
            desc: R`Constant field values immediately to the left and right of the initial discontinuity at $x = 0$.`
          },
          {
            sym: R`$f(u),\, f'(u)$`,
            short: 'Flux & wave speed',
            desc: R`Physical flux function $f(u)$ and characteristic speed $f'(u)$ evaluated at left and right states.`
          },
          {
            sym: R`$[\![\cdot]\!]$`,
            short: 'Jump bracket',
            desc: R`Difference $(\cdot)_R - (\cdot)_L$ measured across a moving discontinuity over space $x$ and time $t$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$F_{i+1/2}^{G}$</span> Godunov face flux</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u^*$</span> interface state at $x/t = 0$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_L, u_R$</span> adjacent cell states</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Local Riemann problem:</strong> treating every adjacent cell pair $(u_L, u_R)$ as a miniature jump problem from the previous slide yields an exact self-similar state $u^*$ right along face $x_{i+1/2}$.</li>
            <li><strong>Automatic upwinding:</strong> evaluating $f(u^*)$ handles left shocks, right shocks, and sonic rarefaction fans without tuning, though flat cells remain first-order accurate until we add linear slopes next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u^*(0) = \begin{cases} u_L & \text{if } (u_L \gt u_R \text{ and } s \gt 0) \text{ or } (0 \le u_L \le u_R) \\ u_R & \text{if } (u_L \gt u_R \text{ and } s \le 0) \text{ or } (u_L \le u_R \le 0) \\ 0 & \text{if } u_L \lt 0 \lt u_R \text{ (sonic fan)} \end{cases}$$</div>
              <p>For inviscid Burgers flux $f(u) = \frac{1}{2}u^2$ with shock speed $s = \frac{1}{2}(u_L + u_R)$, evaluating $f(u^*(0))$ at the face ray $x/t = 0$ simplifies identically to the min/max rule over $[u_L, u_R]$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$F_{i+1/2}^{G}$`,
            short: 'Godunov numerical flux',
            desc: R`Exact conservative face flux $f(u^*)$ obtained by solving the local Riemann problem at face $x_{i+1/2}$.`
          },
          {
            sym: R`$u^*,\, u^*(0)$`,
            short: 'Riemann interface state',
            desc: R`Self-similar Riemann solution evaluated directly along the stationary cell interface $x/t = 0$.`
          },
          {
            sym: R`$u_L, u_R$`,
            short: 'Left & right cell values',
            desc: R`Adjacent piecewise-constant states feeding the local jump problem across interface $x_{i+1/2}$.`
          },
          {
            sym: R`$f(u),\, s$`,
            short: 'Physical flux & shock speed',
            desc: R`Convex flux $f(u) = \frac{1}{2}u^2$ and Rankine-Hugoniot shock speed $s = \frac{1}{2}(u_L + u_R)$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u_{i+1/2}^{L}$</span> extrapolated left state</span>
              <span class="eq-key-item"><span class="eq-key-sym">$r_i$</span> consecutive slope ratio</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\psi(r_i)$</span> nonlinear slope limiter</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Linear cell reconstruction:</strong> to raise Godunov's method from first-order to second-order accuracy on smooth waves, MUSCL replaces flat cell averages with tilted linear profiles feeding each interface.</li>
            <li><strong>Controlled slope limiting:</strong> the limiter $\psi(r_i)$ scales down slopes near steep edges to prevent Gibbs overshoots, completing 1D high-resolution fluxes before we examine arbitrary polygonal meshes next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Minmod: } &\psi(r) = \max\bigl(0, \min(1, r)\bigr) \\[4pt] \text{Superbee: } &\psi(r) = \max\bigl(0, \min(2r, 1), \min(r, 2)\bigr) \end{aligned}$$</div>
              <p>Here $\bar{u}_{i-1}, \bar{u}_i, \bar{u}_{i+1}$ are consecutive cell averages and $r$ denotes the local slope ratio $r_i$. Near smooth regions where $r \approx 1$, setting $\psi(1) = 1$ restores second-order accuracy. At local extrema where $r \le 0$, setting $\psi(r) = 0$ reverts locally to monotone first-order Godunov.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u_{i+1/2}^{L}$`,
            short: 'Left interface state',
            desc: R`Piecewise-linear extrapolated value approaching interface $x_{i+1/2}$ from inside cell $i$.`
          },
          {
            sym: R`$\bar{u}_{i-1}, \bar{u}_i, \bar{u}_{i+1}$`,
            short: 'Consecutive cell averages',
            desc: R`Adjacent cell-averaged values used to measure local slope and smoothness around cell $i$.`
          },
          {
            sym: R`$r_i,\, r$`,
            short: 'Consecutive slope ratio',
            desc: R`Ratio $(\bar{u}_{i+1}-\bar{u}_i)/(\bar{u}_i-\bar{u}_{i-1})$ comparing adjacent discrete differences.`
          },
          {
            sym: R`$\psi(r)$`,
            short: 'Slope / flux limiter',
            desc: R`Nonlinear blending weight controlling how much linear slope is retained inside cell $i$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{S}_f$</span> face-area vector</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{d}_{PN}$</span> centroid connector</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{E}_f, \mathbf{T}_f$</span> orthogonal &amp; skew parts</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Arbitrary cell geometry:</strong> moving beyond 1D intervals to complex 2D and 3D domains, Gauss's face-flux balance applies identically to triangles, quadrilaterals, and general Voronoi polygons.</li>
            <li><strong>Non-orthogonality correction:</strong> splitting $\mathbf{S}_f$ into an aligned component $\mathbf{E}_f$ and cross-diffusion vector $\mathbf{T}_f$ preserves flux accuracy on skewed cells, leaving only formal limiter stability to close Part III.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$(\nabla u)_f \cdot \mathbf{S}_f = |\mathbf{E}_f|\,\frac{\bar{u}_N - \bar{u}_P}{|\mathbf{d}_{PN}|} + \overline{(\nabla u)}_f \cdot \mathbf{T}_f$$</div>
              <p>Here $\bar{u}_P$ and $\bar{u}_N$ are cell averages in owner cell $P$ and neighbor cell $N$, and $\overline{(\nabla u)}_f$ is the interpolated face gradient. On an orthogonal Voronoi mesh, $\mathbf{d}_{PN}$ aligns with $\mathbf{S}_f$, so the non-orthogonality angle $\theta_f = 0$ and the explicit skew term $\mathbf{T}_f$ vanishes.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{S}_f$`,
            short: 'Face-area vector',
            desc: R`Outward unit normal scaled by face measure $|f|\,\mathbf{n}_f$ on an unstructured polygon edge.`
          },
          {
            sym: R`$\mathbf{d}_{PN}$`,
            short: 'Centroid connector',
            desc: R`Displacement vector joining owner cell centroid $P$ to neighbor cell centroid $N$.`
          },
          {
            sym: R`$\mathbf{E}_f, \mathbf{T}_f$`,
            short: 'Orthogonal & skew parts',
            desc: R`Over-relaxed decomposition splitting $\mathbf{S}_f$ along $\mathbf{d}_{PN}$ plus a cross-diffusion correction vector.`
          },
          {
            sym: R`$\bar{u}_P, \bar{u}_N$`,
            short: 'Owner & neighbor averages',
            desc: R`Discrete cell-averaged field values stored at owner cell $P$ and adjacent cell $N$.`
          },
          {
            sym: R`$(\nabla u)_f,\, \overline{(\nabla u)}_f$`,
            short: 'Face gradient & interpolation',
            desc: R`Exact gradient at face $f$ and its linearly interpolated cell-gradient estimate used in the skew term.`
          },
          {
            sym: R`$\theta_f$`,
            short: 'Non-orthogonality angle',
            desc: R`Angle between outward face vector $\mathbf{S}_f$ and centroid connector $\mathbf{d}_{PN}$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{TV}(u)$</span> discrete total variation</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u^n, u^{n+1}$</span> states at steps $n, n+1$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\bar{u}_i, \bar{u}_{i+1}$</span> adjacent cell averages</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Monotone evolution:</strong> returning to the MUSCL limiters introduced earlier, a Total Variation Diminishing scheme guarantees that spurious oscillations never grow from step $n$ to $n+1$.</li>
            <li><strong>Sweby design criterion:</strong> any slope limiter $\psi(r)$ passing through $(1,1)$ inside the shaded Sweby wedge achieves second-order smooth accuracy with strict TVD stability across shocks.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\text{2nd-order TVD Sweby Region: } \quad \min(r, 1) \le \psi(r) \le \max\bigl(\min(2r, 1),\, \min(r, 2)\bigr) \quad (r \gt 0)$$</div>
              <p>Here $r$ is the consecutive slope ratio and $\psi(r)$ is the limiter weight, with the broader first-order TVD bound $0 \le \psi(r) \le \min(2r, 2)$ and $\psi(r) = 0$ for $r \le 0$. Minmod follows the lower edge for strongest damping, Superbee follows the upper edge for crisp discontinuities, and Van Leer or MC offers a smooth middle balance.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathrm{TV}(u)$`,
            short: 'Total variation',
            desc: R`Sum $\sum_i |\bar{u}_{i+1} - \bar{u}_i|$ over all cells $i$, measuring total discrete up-and-down variation.`
          },
          {
            sym: R`$u^n, u^{n+1}$`,
            short: 'Discrete states at steps n, n+1',
            desc: R`Full mesh vectors of cell averages $\bar{u}_i$ at consecutive time levels $n$ and $n+1$.`
          },
          {
            sym: R`$r$`,
            short: 'Consecutive slope ratio',
            desc: R`Local ratio of adjacent cell-average differences measuring profile smoothness.`
          },
          {
            sym: R`$\psi(r)$`,
            short: 'Sweby limiter function',
            desc: R`Limiter curve plotted against slope ratio $r$. Staying inside the Sweby wedge guarantees second-order TVD stability.`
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
        sym: R`$a_P, a_E, a_W$`,
        short: 'Discrete matrix weights',
        desc: R`Center and east/west neighbor weights. For central fluxes, $a_E \ge 0$ holds when $\mathrm{Pe}_\Delta \le 2$.`,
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
