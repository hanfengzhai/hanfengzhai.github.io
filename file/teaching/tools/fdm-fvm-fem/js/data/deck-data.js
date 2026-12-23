(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const R = String.raw;

  EduDeck.DECK_DATA = {
    meta: {
      storageKey: 'edudeck_fdm_fvm_fem_theme_v2',
      defaultTheme: 'light',
      brandCode: 'PDE-DISC',
      kicker: 'Educational Tools · PDE Discretization',
      tag: 'Computational Methods Studio',
      title: 'FDM vs. FVM vs. FEM',
      subtitle: 'Discretizing one governing PDE three ways: grid nodes, control volumes, and weighted basis functions.',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      heroAriaLabel: 'Live comparison canvas overlaying FDM nodes, FVM control volumes, and FEM hat segments',
      heroCtaLabel: 'Explore Methods →',
      heroSecondaryCta: {
        label: 'Side-by-Side Arena',
        targetId: 'side-by-side'
      },
      heroHint: 'Move pointer across the stage to refine resolution and compare discrete views.',
      heroLinks: [
        {
          label: 'FEA Notes (PDF)',
          href: 'https://hanfengzhai.com/file/teaching/notes/FEA_notes.pdf',
          external: true
        },
        {
          label: 'FVM Notes (PDF)',
          href: 'https://hanfengzhai.com/file/teaching/notes/FVM.pdf',
          external: true
        },
        {
          label: 'CFD Notes (PDF)',
          href: 'https://hanfengzhai.com/file/teaching/notes/CFD_note.pdf',
          external: true
        }
      ],
      homeHref: 'https://hanfengzhai.com/',
      homeLabel: 'Home',
      homeLabelShort: 'Home',
      overviewKicker: 'Deck Navigator',
      overviewTitle: 'FDM vs. FVM vs. FEM Map (10 Slides)',
      helpFoot: 'Tip: Adjust resolution, switch stencils or basis functions, or inspect fluxes and meshes directly in each lab. Manual interaction pauses autoplay automatically.',
      signoffKicker: 'PDE Discretization Studio',
      signoffHeading: 'Ready to discretize.',
      signoffSub: 'Press <kbd>S</kbd> for the symbol glossary, <kbd>G</kbd> for the overview grid, or <kbd>T</kbd> for studio mode.'
    },

    parts: {
      intro: {
        label: 'The Problem',
        shortLabel: 'The Problem',
        legendLabel: 'The Problem'
      },
      'part-1': {
        label: 'Part I · Three Discretization Tools',
        shortLabel: 'Part I · Tools',
        legendLabel: 'Part I: Tools'
      },
      'part-2': {
        label: 'Part II · Testing Hard Cases',
        shortLabel: 'Part II · Tests',
        legendLabel: 'Part II: Tests'
      },
      synthesis: {
        label: 'Solve & Compare',
        shortLabel: 'Compare',
        legendLabel: 'Compare'
      }
    },

    slides: [
      /* 01 · Hero */
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-three-views',
        title: 'FDM vs. FVM vs. FEM',
        plainTitle: 'FDM vs. FVM vs. FEM',
        subtitle: 'Discretizing one governing PDE three ways: grid nodes, control volumes, and weighted basis functions.',
        overviewHint: 'Title & Three Discrete Views',
        symbols: []
      },

      /* 02 · The Problem: The PDE We Want to Solve */
      {
        id: 'model-bvp',
        partId: 'intro',
        layout: 'split',
        labId: 'model-bvp-lab',
        title: 'The PDE we want to solve',
        plainTitle: 'The PDE we want to solve',
        overviewHint: 'Target BVP: Strong, Integral & Weak',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Target 1D Conservation PDE</span>
            <div class="eq-math">$$\begin{aligned} \frac{dq}{dx} &= f(x), \qquad q(x) = a u - k\frac{du}{dx} \\[4pt] u(0) &= 0, \quad u(1) = 1, \quad \mathrm{Pe} = \frac{a L}{k} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u(x)$</span> scalar field on $[0, L]$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$q(x)$</span> total flux</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f(x)$</span> source term</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a, k$</span> advection &amp; diffusivity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$L, \mathrm{Pe}$</span> length ($L=1$) &amp; Péclet ratio</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Boundary-layer challenge:</strong> increasing $\mathrm{Pe}$ compresses gradients of $u(x)$ into a steep layer near $x = 1$.</li>
            <li><strong>Three equivalent statements:</strong> strong, integral, and weak forms describe the same solution and lead directly to FDM, FVM, and FEM.</li>
          </ul>
          <details class="math-drawer">
            <summary>Strong, Integral &amp; Weak Statements</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Strong: } &-k u'' + a u' = f \\[4pt] \text{Integral: } &q(x_R) - q(x_L) = \int_{x_L}^{x_R} f\,dx \\[4pt] \text{Weak: } &\int_0^1 \bigl(k u' v' + a u' v\bigr)\,dx = \int_0^1 f v\,dx \end{aligned}$$</div>
              <p>Here $u'$ and $u''$ denote first and second spatial derivatives, $[x_L, x_R]$ is any control volume, and $v(x)$ is a smooth test function with $v(0)=v(1)=0$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$x, L$`,
            short: 'Coordinate & length',
            desc: R`Spatial position $x \in [0, L]$ with unit domain length $L = 1$.`
          },
          {
            sym: R`$u(x), u', u''$`,
            short: 'Field & derivatives',
            desc: R`Unknown scalar field $u(x)$ with first derivative $u' = du/dx$ and second derivative $u'' = d^2u/dx^2$.`
          },
          {
            sym: R`$q(x)$`,
            short: 'Total flux',
            desc: R`Combined advective and diffusive flux $q = a u - k u'$, constant when $f = 0$.`
          },
          {
            sym: R`$f(x)$`,
            short: 'Source term',
            desc: R`Distributed volumetric source or forcing rate on the right-hand side.`
          },
          {
            sym: R`$a, k$`,
            short: 'Advection & diffusivity',
            desc: R`Transport speed $a$ and positive diffusion coefficient $k$.`
          },
          {
            sym: R`$\mathrm{Pe}$`,
            short: 'Péclet number',
            desc: R`Dimensionless ratio $a L / k$ comparing advective transport $a$ against diffusion $k$.`
          },
          {
            sym: R`$x_L, x_R$`,
            short: 'Control-volume faces',
            desc: R`Left and right endpoints of an arbitrary control volume $V = [x_L, x_R]$.`
          },
          {
            sym: R`$v(x), v'$`,
            short: 'Test function',
            desc: R`Smooth weighting function vanishing at $x = 0$ and $x = 1$, with derivative $v' = dv/dx$.`
          }
        ]
      },

      /* 03 · Part I: Finite Difference Method (FDM) */
      {
        id: 'fdm-stencils',
        partId: 'part-1',
        layout: 'split',
        labId: 'fdm-taylor-lab',
        title: 'Finite Difference (FDM)',
        plainTitle: 'FDM: Taylor stencils',
        overviewHint: 'Pointwise Nodes & Truncation Error',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Central Stencil</span>
            <div class="eq-math">$$\begin{aligned} u''(x_i) &= \frac{u_{i-1} - 2u_i + u_{i+1}}{h^2} + \mathcal{O}(h^2) \\[4pt] u'(x_i) &= \frac{u_{i+1} - u_{i-1}}{2h} + \mathcal{O}(h^2) \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$x_i, i$</span> node coordinate &amp; index</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_i$</span> nodal value $u(x_i)$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> uniform spacing $L/N$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{O}(h^2)$</span> truncation error</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Strong-form stencils:</strong> Taylor expansions replace derivatives at each node $x_i$, though pointwise equations do not enforce cell flux balance automatically.</li>
            <li><strong>Cell Péclet limit:</strong> central stencils oscillate when $\mathrm{Pe}_h \gt 2$, while first-order upwind stays monotone by biasing upstream.</li>
          </ul>
          <details class="math-drawer">
            <summary>Upwind Stencil &amp; Cell Péclet Limit</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} u'(x_i) &= \frac{u_i - u_{i-1}}{h} + \mathcal{O}(h) \qquad (a \gt 0) \\[4pt] \mathrm{Pe}_h &= \frac{a h}{k} \le 2 \quad \text{(monotone central stencil)} \end{aligned}$$</div>
              <p>Upwind differencing introduces numerical diffusivity $k_{\mathrm{num}} = \tfrac{1}{2} a h$, damping grid-scale oscillations at first-order accuracy $\mathcal{O}(h)$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$x_i, i$`,
            short: 'Grid node & index',
            desc: R`Discrete node coordinate $x_i = i h$ indexed by $i = 0, \dots, N$.`
          },
          {
            sym: R`$u_i$`,
            short: 'Nodal approximation',
            desc: R`Discrete solution value approximating $u(x_i)$ at node $x_i$.`
          },
          {
            sym: R`$h$`,
            short: 'Grid spacing',
            desc: R`Uniform distance $L / N$ between adjacent grid nodes $x_i$ and $x_{i+1}$.`
          },
          {
            sym: R`$\mathcal{O}(h^2), \mathcal{O}(h)$`,
            short: 'Truncation error',
            desc: R`Leading Taylor remainder of the central ($\mathcal{O}(h^2)$) and upwind ($\mathcal{O}(h)$) derivative stencils.`
          },
          {
            sym: R`$\mathrm{Pe}_h$`,
            short: 'Cell Péclet number',
            desc: R`Local ratio $a h / k$. Central differences remain monotone when $\mathrm{Pe}_h \le 2$.`
          },
          {
            sym: R`$a, k$`,
            short: 'Advection & diffusivity',
            desc: R`Advection velocity $a$ and physical diffusivity $k$ setting $\mathrm{Pe}_h$ and upwind damping $k_{\mathrm{num}} = \tfrac{1}{2} a h$.`
          }
        ]
      },

      /* 04 · Part I: Finite Volume Method (FVM) */
      {
        id: 'fvm-conservation',
        partId: 'part-1',
        layout: 'split',
        labId: 'fvm-flux-lab',
        title: 'Finite Volume (FVM)',
        plainTitle: 'FVM: Conservative fluxes',
        overviewHint: 'Control Volumes & Flux Cancellation',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Cell Balance</span>
            <div class="eq-math">$$\begin{aligned} F_{i+1/2} - F_{i-1/2} &= \int_{x_{i-1/2}}^{x_{i+1/2}} f(x)\,dx \\[4pt] \sum_{i=1}^{N}(F_{i+1/2} - F_{i-1/2}) &= F_{N+1/2} - F_{1/2} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$i, N$</span> cell index &amp; cell count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$x_{i\pm 1/2}$</span> cell faces</span>
              <span class="eq-key-item"><span class="eq-key-sym">$F_{i\pm 1/2}$</span> face fluxes</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f(x)$</span> cell source density</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Integral balance:</strong> discretizing the integral form tracks the cell average $\bar{u}_i$ inside each control volume $V_i = [x_{i-1/2}, x_{i+1/2}]$.</li>
            <li><strong>Exact conservation:</strong> each shared interior flux $F_{i+1/2}$ cancels identically between neighbors, leaving only the outer boundary fluxes $F_{1/2}$ and $F_{N+1/2}$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Shared Numerical Face Flux</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$F_{i+1/2} = a\,\bar{u}_{i+1/2} - k_{i+1/2}\frac{\bar{u}_{i+1} - \bar{u}_i}{h}$$</div>
              <p>Using reconstructed face state $\bar{u}_{i+1/2}$, face diffusivity $k_{i+1/2}$, speed $a$, and cell width $h$, one unique flux $F_{i+1/2}$ leaves cell $i$ and enters cell $i+1$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$i, N$`,
            short: 'Cell index & count',
            desc: R`Control-volume index $i = 1, \dots, N$ partitioning the domain into $N$ cells.`
          },
          {
            sym: R`$x_{i\pm 1/2}$`,
            short: 'Cell face locations',
            desc: R`Left ($x_{i-1/2}$) and right ($x_{i+1/2}$) boundary coordinates of control volume $V_i$.`
          },
          {
            sym: R`$\bar{u}_i, \bar{u}_{i+1/2}$`,
            short: 'Cell avg & face state',
            desc: R`Control-volume average $\bar{u}_i = \frac{1}{|V_i|}\int_{V_i} u\,dx$ and reconstructed value $\bar{u}_{i+1/2}$ on face $x_{i+1/2}$.`
          },
          {
            sym: R`$F_{i\pm 1/2}$`,
            short: 'Numerical face fluxes',
            desc: R`Conservative numerical fluxes across faces $x_{i-1/2}$ and $x_{i+1/2}$, with domain boundary fluxes $F_{1/2}$ and $F_{N+1/2}$.`
          },
          {
            sym: R`$f(x)$`,
            short: 'Source density',
            desc: R`Distributed source integrated exactly over each control volume $V_i$.`
          },
          {
            sym: R`$a, k_{i+1/2}, h$`,
            short: 'Speed, face k & width',
            desc: R`Advection velocity $a$, effective face diffusivity $k_{i+1/2}$, and uniform cell width $h$.`
          }
        ]
      },

      /* 05 · Part I: Finite Element Method (FEM) */
      {
        id: 'fem-variational',
        partId: 'part-1',
        layout: 'split',
        labId: 'fem-basis-lab',
        title: 'Finite Element (FEM)',
        plainTitle: 'FEM: Weak form & basis',
        overviewHint: 'Galerkin Projection & Hat Basis',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Galerkin Weak Form</span>
            <div class="eq-math">$$\begin{aligned} u_h(x) &= \sum_{j=1}^{M} U_j N_j(x) \\[4pt] a(u_h, v_h) &= \ell(v_h) \qquad (\forall v_h \in V_h) \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u_h, U_j$</span> approximation &amp; weights</span>
              <span class="eq-key-item"><span class="eq-key-sym">$N_j, M$</span> local basis &amp; DOF count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a(\cdot,\cdot), \ell(\cdot)$</span> bilinear &amp; load forms</span>
              <span class="eq-key-item"><span class="eq-key-sym">$v_h \in V_h$</span> test function &amp; FE space</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Weak-form expansion:</strong> construct $u_h(x)$ from compact piecewise polynomial basis functions $N_j(x)$ and test the variational residual against every $v_h \in V_h$.</li>
            <li><strong>Galerkin optimality:</strong> for pure diffusion, Galerkin orthogonality minimizes the energy-norm error in $V_h$, preparing us to stress-test all three methods next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Galerkin Orthogonality &amp; Element Matrix</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} a(u - u_h, v_h) &= 0 \qquad (\forall v_h \in V_h) \\[4pt] K_{ij}^{(e)} &= \int_{e} k\, N_i'(x) N_j'(x)\,dx \end{aligned}$$</div>
              <p>Here $u$ is the exact weak solution, $e$ is a single element with diffusivity $k$, and $K_{ij}^{(e)}$ is its local diffusion stiffness entry built from shape derivatives $N_i', N_j'$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u_h(x), u$`,
            short: 'Discrete & exact field',
            desc: R`Continuous piecewise polynomial finite element solution $u_h$ approximating the exact weak solution $u$.`
          },
          {
            sym: R`$U_j, j, M$`,
            short: 'DOFs & index',
            desc: R`Unknown nodal expansion coefficients $U_j$ indexed by $j = 1, \dots, M$ across $M$ basis degrees of freedom.`
          },
          {
            sym: R`$N_j(x), N_j'$`,
            short: 'Basis function & slope',
            desc: R`Local piecewise polynomial shape function satisfying $N_j(x_i) = \delta_{ij}$ and $\sum_j N_j(x) = 1$, with derivative $N_j'$.`
          },
          {
            sym: R`$a(\cdot,\cdot), \ell(\cdot)$`,
            short: 'Weak bilinear & load',
            desc: R`Bilinear operator $a(u, v) = \int_0^1 (k u' v' + a u' v)\,dx$ and linear load functional $\ell(v) = \int_0^1 f v\,dx$.`
          },
          {
            sym: R`$v_h, V_h$`,
            short: 'Test function & space',
            desc: R`Discrete test function $v_h$ drawn from the finite element space $V_h$ spanned by $P_1$ or $P_2$ shape functions.`
          },
          {
            sym: R`$K_{ij}^{(e)}, e, k$`,
            short: 'Element stiffness',
            desc: R`Local stiffness entry on element $e$ integrating diffusivity $k$ times shape derivatives $N_i' N_j'$.`
          }
        ]
      },

      /* 06 · Part II: Geometry and Mesh Conformity */
      {
        id: 'geometry-meshes',
        partId: 'part-2',
        layout: 'split',
        labId: 'geometry-mesh-lab',
        title: 'Geometry &amp; meshes',
        plainTitle: 'Geometry & meshes',
        overviewHint: 'Curved Boundaries & Area Error',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Boundary Area Error</span>
            <div class="eq-math">$$\begin{aligned} E_{\Omega} &= \frac{\bigl|\,|\Omega_h| - |\Omega|\,\bigr|}{|\Omega|} \\[4pt] E_{\Omega} &\sim \begin{cases} \mathcal{O}(h) & \text{staircase grid} \\ \mathcal{O}(h^2) & \text{fitted boundary} \end{cases} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\Omega, \Omega_h$</span> exact &amp; discrete domains</span>
              <span class="eq-key-item"><span class="eq-key-sym">$|\Omega|, |\Omega_h|$</span> domain areas</span>
              <span class="eq-key-item"><span class="eq-key-sym">$E_{\Omega}$</span> relative area error</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> mesh spacing</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Cartesian grids (FDM):</strong> curved walls become jagged staircases whose geometric error shrinks slowly at <span class="nowrap">$\mathcal{O}(h)$.</span></li>
            <li><strong>Body-fitted meshes (FVM &amp; FEM):</strong> cut-cell polygons and conforming triangles capture curved boundaries at $\mathcal{O}(h^2)$ before we next examine internal material jumps.</li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$\Omega, \Omega_h$`,
            short: 'True & discrete domain',
            desc: R`Continuous physical domain $\Omega$ and its discrete mesh representation $\Omega_h$.`
          },
          {
            sym: R`$|\Omega|, |\Omega_h|$`,
            short: 'Domain areas',
            desc: R`Exact area $|\Omega|$ of the continuous plate with hole and total discrete mesh area $|\Omega_h|$.`
          },
          {
            sym: R`$E_{\Omega}$`,
            short: 'Boundary area error',
            desc: R`Relative geometric area mismatch $\big||\Omega_h| - |\Omega|\big| / |\Omega|$ on curved geometries.`
          },
          {
            sym: R`$h, \mathcal{O}(h), \mathcal{O}(h^2)$`,
            short: 'Spacing & decay rates',
            desc: R`Characteristic mesh size $h$ with first-order staircase error $\mathcal{O}(h)$ and second-order fitted error $\mathcal{O}(h^2)$.`
          }
        ]
      },

      /* 07 · Part II: Discontinuous Diffusivity Jump */
      {
        id: 'material-jump',
        partId: 'part-2',
        layout: 'split',
        labId: 'discontinuity-lab',
        title: 'Material jump k₁ ≠ k₂',
        plainTitle: 'Material jump k₁ ≠ k₂',
        overviewHint: 'Interface Flux & Harmonic Mean',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Interface Conditions</span>
            <div class="eq-math">$$\begin{aligned} [\![ u ]\!] &= 0, \qquad \bigl[\!\bigl[ k\,u' \bigr]\!\bigr] = 0 \\[4pt] k_{i+1/2}^{\mathrm{harm}} &= \frac{2 k_1 k_2}{k_1 + k_2} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$[\![\cdot]\!]$</span> interface jump across $x_*$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u, k u'$</span> field &amp; diffusive flux</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k_1, k_2$</span> left &amp; right diffusivities</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k_{i+1/2}^{\mathrm{harm}}$</span> harmonic face mean</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Internal seam:</strong> continuous flux across $x_*$ forces a slope kink that naive nodal FDM fails to preserve when $k_1 \neq k_2$.</li>
            <li><strong>Flux-consistent discretizations:</strong> FVM harmonic face averaging and interface-aligned FEM capture both jump conditions identically.</li>
          </ul>
          <details class="math-drawer">
            <summary>Exact Two-Material Interface Profile</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u(x_*) = \frac{k_2}{k_1 + k_2}, \qquad -k u' = -\frac{2 k_1 k_2}{k_1 + k_2}$$</div>
              <p>For $-(k u')' = 0$ with $u(0)=0$, $u(1)=1$, and interface at $x_* = 1/2$, continuity of flux sets the slope ratio <span class="nowrap">$u'_+ / u'_- = k_1 / k_2$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$[\![\cdot]\!], x_*$`,
            short: 'Jump & interface',
            desc: R`Difference between right and left limits across the material interface at $x_* = 1/2$.`
          },
          {
            sym: R`$u, u', k u'$`,
            short: 'Field, slope & flux',
            desc: R`Continuous field $u$, piecewise slope $u'$ (with ratio $u'_+ / u'_- = k_1 / k_2$), and continuous diffusive flux $-k u'$.`
          },
          {
            sym: R`$k_1, k_2$`,
            short: 'Phase diffusivities',
            desc: R`Constant diffusivities on the left ($x \lt x_*$) and right ($x \gt x_*$) sides of the seam.`
          },
          {
            sym: R`$k_{i+1/2}^{\mathrm{harm}}$`,
            short: 'Harmonic diffusivity',
            desc: R`Series conductance average $2 k_1 k_2 / (k_1 + k_2)$ at face $i+1/2$ preserving exact FVM interface flux.`
          }
        ]
      },

      /* 08 · Part II: Convergence Rates vs. Spacing h */
      {
        id: 'convergence-rates',
        partId: 'part-2',
        layout: 'split',
        labId: 'convergence-rate-lab',
        title: 'Convergence rates',
        plainTitle: 'Convergence rates',
        overviewHint: 'Log-Log L² Error Slope p',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Asymptotic Order</span>
            <div class="eq-math">$$\begin{aligned} \|u - u_h\|_{L^2} &= C\,h^p \\[4pt] p &= \frac{\log(e_{h_1} / e_{h_2})}{\log(h_1 / h_2)} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\|u - u_h\|_{L^2}$</span> $L^2$ error norm</span>
              <span class="eq-key-item"><span class="eq-key-sym">$C, p$</span> prefactor &amp; order of accuracy</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h, h_1, h_2$</span> mesh spacings</span>
              <span class="eq-key-item"><span class="eq-key-sym">$e_{h_1}, e_{h_2}$</span> errors at $h_1, h_2$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Smooth solutions:</strong> halving $h$ cuts $L^2$ error by $4\times$ ($p = 2$) for FDM, FVM, and $P_1$ FEM, and by $8\times$ ($p = 3$) for $P_2$ FEM.</li>
            <li><strong>Unaligned jumps:</strong> when a diffusivity jump cuts inside a cell or element, regularity drops to <span class="nowrap">$p \le 1$,</span> motivating our direct side-by-side arena next.</li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$u, u_h$`,
            short: 'Exact & discrete field',
            desc: R`Exact analytic solution $u(x)$ and numerical approximation $u_h(x)$ computed at spacing $h$.`
          },
          {
            sym: R`$\|u - u_h\|_{L^2}$`,
            short: 'L² discretization error',
            desc: R`Root-mean-square error $\left(\int_0^1 |u(x) - u_h(x)|^2\,dx\right)^{1/2}$ over the domain.`
          },
          {
            sym: R`$C$`,
            short: 'Error prefactor',
            desc: R`Mesh-independent constant depending on solution derivatives and the chosen scheme.`
          },
          {
            sym: R`$p$`,
            short: 'Order of accuracy',
            desc: R`Log-log convergence slope relating error reduction to mesh spacing refinement $h$.`
          },
          {
            sym: R`$h_1, h_2, e_{h_1}, e_{h_2}$`,
            short: 'Refinement pair',
            desc: R`Two consecutive mesh spacings $h_1, h_2$ and their measured $L^2$ errors $e_{h_1}, e_{h_2}$.`
          }
        ]
      },

      /* 09 · Synthesis: Side-by-Side Arena (Lab-Wide) */
      {
        id: 'side-by-side',
        partId: 'synthesis',
        layout: 'lab-wide',
        labId: 'discretization-arena-lab',
        title: 'Side-by-side arena',
        plainTitle: 'Side-by-side arena',
        lead: 'Compare FDM, FVM, and P1 FEM across smooth, sharp-layer, and material-jump regimes for L² error, flux conservation, and monotonicity.',
        overviewHint: 'Live Three-Method Arena',
        symbols: [
          {
            sym: R`$u_h$`,
            short: 'Discrete solution',
            desc: 'Numerical approximation computed by FDM nodes, FVM cell averages, or FEM basis functions.'
          },
          {
            sym: R`$\|u - u_h\|_{L^2}$`,
            short: 'L² discretization error',
            desc: R`Integral root-mean-square error against the exact analytic solution $u(x)$.`
          },
          {
            sym: R`$h, N$`,
            short: 'Spacing & resolution',
            desc: R`Mesh spacing $h = 1 / N$ controlled by the number of grid intervals, cells, or elements $N$.`
          },
          {
            sym: R`$\mathrm{Pe}, k_2/k_1$`,
            short: 'Regime parameters',
            desc: R`Péclet number $\mathrm{Pe} = 24$ in the sharp-layer case and diffusivity ratio $k_2 / k_1 = 20$ in the jump case.`
          }
        ]
      },

      /* 10 · Synthesis: Summary & References (Closing) */
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'Summary &amp; References',
        plainTitle: 'Summary & References',
        lead: 'Foundational textbooks and Stanford course notes for further study of finite difference, finite volume, and finite element methods.',
        overviewHint: 'Textbooks & Course Notes',
        symbols: []
      }
    ],

    atlasGroups: [],

    allSymbols: [
      {
        sym: R`$u(x), q(x), f(x)$`,
        short: 'Field, flux & source',
        desc: R`Scalar solution $u(x)$, total flux $q = a u - k u'$, and source density $f(x)$ on $[0, L]$.`,
        part: 'Overview'
      },
      {
        sym: R`$a, k, L$`,
        short: 'Advection, diffusivity & length',
        desc: R`Convection speed $a$, positive diffusion coefficient $k$, and unit domain length $L = 1$.`,
        part: 'Overview'
      },
      {
        sym: R`$\mathrm{Pe}, \mathrm{Pe}_h$`,
        short: 'Global & cell Péclet',
        desc: R`Domain ratio $a L / k$ and cell ratio $a h / k$ governing boundary layers and stencil oscillations.`,
        part: 'Overview'
      },
      {
        sym: R`$x_i, u_i, h$`,
        short: 'Grid node, value & spacing',
        desc: R`Discrete coordinate $x_i = i h$, nodal approximation $u_i$, and uniform spacing $h = L / N$.`,
        part: 'Part I · Methods'
      },
      {
        sym: R`$\bar{u}_i, F_{i\pm 1/2}$`,
        short: 'Cell average & face fluxes',
        desc: R`Control-volume average $\bar{u}_i$ and conservative fluxes $F_{i\pm 1/2}$ across faces $x_{i\pm 1/2}$ in FVM.`,
        part: 'Part I · Methods'
      },
      {
        sym: R`$N_j(x), U_j, V_h$`,
        short: 'Shape basis, DOFs & space',
        desc: R`Piecewise polynomial shape functions $N_j$, nodal weights $U_j$, and finite element space $V_h$.`,
        part: 'Part I · Methods'
      },
      {
        sym: R`$a(\cdot,\cdot), \ell(\cdot), K_{ij}^{(e)}$`,
        short: 'Weak forms & stiffness',
        desc: R`Bilinear operator $a(u, v)$, load functional $\ell(v)$, and local element diffusion stiffness matrix $K_{ij}^{(e)}$.`,
        part: 'Part I · Methods'
      },
      {
        sym: R`$\Omega, \Omega_h, E_{\Omega}$`,
        short: 'Domains & area error',
        desc: R`Continuous domain $\Omega$, discrete mesh domain $\Omega_h$, and relative boundary area mismatch $E_{\Omega}$.`,
        part: 'Part II · Properties'
      },
      {
        sym: R`$[\![\cdot]\!], k_1, k_2, k^{\mathrm{harm}}$`,
        short: 'Jump & harmonic mean',
        desc: R`Interface jump across $x_*$, phase diffusivities $k_1, k_2$, and harmonic mean $2 k_1 k_2 / (k_1 + k_2)$.`,
        part: 'Part II · Properties'
      },
      {
        sym: R`$\|u - u_h\|_{L^2}, C, p$`,
        short: 'L² error, prefactor & rate',
        desc: R`Integral $L^2$ discretization error, error constant $C$, and asymptotic convergence order $p$ vs. spacing $h$.`,
        part: 'Part II · Properties'
      }
    ],

    references: [
      {
        kind: 'Finite Difference',
        title: 'Finite Difference Methods for Ordinary and Partial Differential Equations',
        citation: 'R. J. LeVeque, SIAM (2007).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Finite Volume',
        title: 'Finite Volume Methods for Hyperbolic Problems',
        citation: 'R. J. LeVeque, Cambridge University Press (2002).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Finite Element',
        title: 'The Finite Element Method: Linear Static and Dynamic Finite Element Analysis',
        citation: 'T. J. R. Hughes, Dover Publications (2000).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'CFD Reference',
        title: 'Computational Methods for Fluid Dynamics (3rd ed.)',
        citation: 'J. H. Ferziger & M. Perić, Springer (2002).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Course Notes',
        title: 'Finite Element Analysis Notes',
        citation: 'Hanfeng Zhai, Stanford University.',
        url: 'https://hanfengzhai.com/file/teaching/notes/FEA_notes.pdf',
        linkLabel: 'PDF'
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
