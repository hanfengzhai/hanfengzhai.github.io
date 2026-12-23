(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const R = String.raw;

  EduDeck.DECK_DATA = {
    meta: {
      storageKey: 'edudeck_finite_element_method_theme_v1',
      defaultTheme: 'light',
      brandCode: 'FEM',
      kicker: 'Educational Tools · Numerical PDEs',
      tag: 'Computational Mechanics Studio',
      title: 'Finite Element Method',
      subtitle: 'From curved engineering domains and weak integrals to assembled stiffness matrices and 2D solvers.',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      heroAriaLabel: 'Animated unstructured triangular mesh over a curved domain with gentle nodal basis pulse',
      heroCtaLabel: 'Start Exploring →',
      notesHref: 'https://hanfengzhai.com/note',
      homeHref: 'https://hanfengzhai.com/',
      homeLabel: 'Home',
      homeLabelShort: 'Home',
      overviewKicker: 'Deck Navigator',
      overviewTitle: 'Finite Element Method Map (18 Slides)',
      helpFoot: 'Tip: Drag nodes, refine meshes, toggle boundary conditions, and inspect stiffness assembly directly in each lab. Manual interaction pauses autoplay automatically.',
      signoffKicker: 'Finite Element Method',
      signoffHeading: 'Ready to assemble.',
      signoffSub: 'Explore the interactive numerical labs, press <kbd>S</kbd> for the notation glossary, <kbd>G</kbd> for the slide grid, or <kbd>T</kbd> for studio mode.'
    },

    parts: {
      intro: {
        label: 'The Problem',
        shortLabel: 'The Problem',
        legendLabel: 'The Problem'
      },
      'part-1': {
        label: 'Part I · Weak Form',
        shortLabel: 'Part I · Weak',
        legendLabel: 'Part I: Weak Form'
      },
      'part-2': {
        label: 'Part II · Assembly',
        shortLabel: 'Part II · Assembly',
        legendLabel: 'Part II: Assembly'
      },
      'part-3': {
        label: 'Part III · 2D & Theory',
        shortLabel: 'Part III · 2D',
        legendLabel: 'Part III: 2D & Theory'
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
        labId: 'hero-fem',
        title: 'Finite Element Method',
        plainTitle: 'Finite Element Method',
        subtitle: 'From curved domains and weighted integrals to sparse stiffness assembly and 2D solvers.',
        overviewHint: 'Title & Triangular Mesh Pulse',
        symbols: []
      },

      /* 02 · The Problem: Curved Shapes & Stress */
      {
        id: 'fem-problem',
        partId: 'intro',
        layout: 'split',
        labId: 'fem-problem',
        title: 'Curved shapes &amp; stress',
        plainTitle: 'Curved shapes & stress',
        overviewHint: 'Plate with Hole: Staircase vs. FEM',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} -\nabla \cdot (k\,\nabla u) = f \text{ in } \Omega \\[5pt] E_{\Omega} = \frac{\bigl|\,|\Omega_h| - |\Omega|\,\bigr|}{|\Omega|} \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u$</span> unknown field</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k$</span> conductivity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f$</span> source load</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Omega, \Omega_h$</span> true &amp; mesh domains</span>
              <span class="eq-key-item"><span class="eq-key-sym">$E_{\Omega}$</span> area mismatch</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Geometric barrier:</strong> engineering parts contain holes and curved rims where stress peaks sharply, while Cartesian grids leave jagged staircase errors.</li>
            <li><strong>Unstructured meshes:</strong> body-fitted triangles conform to curved walls and concentrate resolution near stress risers, motivating an integral PDE formulation next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\sigma_{\theta\theta}(r, \theta) = \frac{\sigma_0}{2}\!\left(1 + \frac{R^2}{r^2}\right) - \frac{\sigma_0}{2}\!\left(1 + \frac{3R^4}{r^4}\right)\cos(2\theta)$$</div>
              <p>At the top rim ($r = R, \theta = \pi/2$), the circumferential hoop stress $\sigma_{\theta\theta}$ reaches $3\sigma_0$ under remote tension $\sigma_0$. A Cartesian stair-step grid of cell size $h$ approximates curved area at $\mathcal{O}(h)$. A body-fitted triangular mesh improves area accuracy to $\mathcal{O}(h^2)$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u, k, f$`,
            short: 'Field, conductivity & source',
            desc: R`Scalar solution field $u$, material conductivity $k$, and distributed source load $f$ in $-\nabla \cdot (k\nabla u) = f$.`
          },
          {
            sym: R`$\nabla$`,
            short: 'Spatial gradient operator',
            desc: R`Vector of partial derivatives $(\partial/\partial x, \partial/\partial y)$, with $\nabla \cdot$ denoting divergence.`
          },
          {
            sym: R`$\Omega, \Omega_h$`,
            short: 'True & discrete domain',
            desc: R`Continuous physical geometry $\Omega$ with area $|\Omega|$ and its triangulated mesh $\Omega_h$ with area $|\Omega_h|$.`
          },
          {
            sym: R`$E_{\Omega}$`,
            short: 'Boundary area error',
            desc: R`Relative geometric area mismatch $\big||\Omega_h| - |\Omega|\big| / |\Omega|$ between mesh and curved boundary.`
          },
          {
            sym: R`$\sigma_{\theta\theta}, \sigma_0$`,
            short: 'Hoop & remote stress',
            desc: R`Circumferential stress $\sigma_{\theta\theta}$ around a circular cutout of radius $R$, peaking at $3\sigma_0$ under uniaxial tension $\sigma_0$.`
          },
          {
            sym: R`$r, \theta, R, h$`,
            short: 'Polar coordinates & mesh size',
            desc: R`Radial distance $r$, polar angle $\theta$, hole radius $R$, and characteristic element size $h$.`
          }
        ]
      },

      /* 03 · FEM Roadmap (Outline Cards) */
      {
        id: 'fem-roadmap',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'FEM roadmap',
        plainTitle: 'FEM roadmap',
        lead: 'Three core stages turn a PDE on a curved domain into a convergent sparse linear system, followed by canonical references.',
        overviewHint: 'Four-Part Deck Guide',
        outlineItems: [
          {
            partId: 'part-1',
            title: 'Weak Form &amp; Basis',
            summary: 'Weight the PDE residual, integrate by parts to admit corners, and build piecewise hat functions.',
            targetId: 'strong-vs-weak'
          },
          {
            partId: 'part-2',
            title: 'Quadrature &amp; Assembly',
            summary: 'Map each element onto one reference interval, integrate with Gauss points, and assemble the global matrix.',
            targetId: 'reference-map'
          },
          {
            partId: 'part-3',
            title: '2D Meshes &amp; Theory',
            summary: 'Construct linear triangles, curved isoparametric maps, live 2D solvers, and energy-norm convergence bounds.',
            targetId: 'linear-triangles'
          },
          {
            partId: 'synthesis',
            title: 'References',
            summary: 'Canonical finite element textbooks and Stanford course notes for deeper study.',
            targetId: 'references'
          }
        ],
        symbols: []
      },

      /* 04 · Part I: Strong vs. Weak Form */
      {
        id: 'strong-vs-weak',
        partId: 'part-1',
        layout: 'split',
        labId: 'fem-weak-form',
        title: 'Strong vs. weak form',
        plainTitle: 'Strong vs. weak form',
        overviewHint: 'Weighted Residual Integral',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\int_0^L \bigl(-u''(x) - f(x)\bigr)\,v(x)\,dx = 0 \qquad (\forall\, v \in V)$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$x \in (0,L)$</span> 1D bar domain</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u''(x)$</span> second derivative</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f(x)$</span> source load</span>
              <span class="eq-key-item"><span class="eq-key-sym">$v(x) \in V$</span> test function</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Weighted residual:</strong> starting from the 1D unit-conductivity model $-u'' = f$ on $(0, L)$, multiply the residual $R(x) = -u'' - f$ by a test function $v(x)$ and integrate to zero.</li>
            <li><strong>Exact equivalence:</strong> requiring this integral to vanish for every test shape in $V$ forces a continuous residual to vanish pointwise, setting up integration by parts next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$R(x) = -u''(x) - f(x), \qquad \int_0^L R(x)\,v(x)\,dx = 0 \;\forall v \in C_0^\infty(0,L) \iff R \equiv 0$$</div>
              <p>A single test mode $v_1$ can cancel positive and negative lobes of $R(x)$ accidentally. Testing against every smooth compactly supported function in $C_0^\infty(0, L)$ eliminates all hidden error modes.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$x, L$`,
            short: 'Coordinate & domain length',
            desc: R`Spatial position $x$ along the 1D model interval $(0, L)$ of total length $L$.`
          },
          {
            sym: R`$u(x), u''(x)$`,
            short: 'Solution & curvature',
            desc: R`Unknown scalar field $u(x)$ and its second spatial derivative $u''(x)$ in the strong ODE.`
          },
          {
            sym: R`$R(x)$`,
            short: 'PDE residual',
            desc: R`Pointwise imbalance $-u''(x) - f(x)$ measuring how far a trial curve deviates from the strong PDE.`
          },
          {
            sym: R`$v(x), V$`,
            short: 'Test function & space',
            desc: R`Weighting function $v(x)$ chosen from the admissible test space $V$ satisfying homogeneous essential boundary conditions.`
          },
          {
            sym: R`$f(x)$`,
            short: 'Source load',
            desc: R`Distributed heat source or body force driving the differential equation on $(0, L)$.`
          },
          {
            sym: R`$C_0^\infty(0, L)$`,
            short: 'Smooth test subspace',
            desc: R`Infinitely differentiable functions with compact support strictly inside $(0, L)$.`
          }
        ]
      },

      /* 05 · Part I: Integration by Parts */
      {
        id: 'integration-by-parts',
        partId: 'part-1',
        layout: 'split',
        labId: 'fem-ibp',
        title: 'Integration by parts',
        plainTitle: 'Integration by parts',
        overviewHint: 'Sharing Derivatives & Kinks',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\int_0^L k\,u'(x)\,v'(x)\,dx = \int_0^L f(x)\,v(x)\,dx + \Bigl[k\,u'\,v\Bigr]_0^L$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$k$</span> conductivity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u', v'$</span> first slopes</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f, v$</span> load &amp; test</span>
              <span class="eq-key-item"><span class="eq-key-sym">$[k u' v]_0^L$</span> boundary flux term</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Shared derivatives:</strong> integrating the weighted residual of $-(k u')' = f$ by parts moves one derivative from $u$ onto $v$, relaxing smoothness from $u''$ to $u'$.</li>
            <li><strong>Admitting corners:</strong> piecewise-linear curves have kinks where $u''$ diverges, yet their slope energy $\int_0^L k\,u'v'\,dx$ stays finite and admits the hat basis next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$H^1(0, L) = \left\{\, u \in L^2(0, L) : \int_0^L (u'(x))^2\,dx \lt \infty \,\right\}$$</div>
              <p>Integration by parts converts the second-derivative operator into the symmetric bilinear energy form $a(u, v) = \int_0^L k\,u' v'\,dx$, which is well defined on $H^1(0, L)$ for continuous piecewise polynomials.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$k$`,
            short: 'Material conductivity',
            desc: R`Positive thermal conductivity or axial stiffness coefficient appearing in $-(k u')' = f$.`
          },
          {
            sym: R`$u'(x), v'(x)$`,
            short: 'First weak slopes',
            desc: R`First spatial derivatives of trial field $u$ and test function $v$, piecewise constant and square-integrable on linear elements.`
          },
          {
            sym: R`$[k u' v]_0^L$`,
            short: 'Boundary flux term',
            desc: R`Endpoint difference $k u'(L)v(L) - k u'(0)v(0)$ produced by integration by parts, introducing natural flux conditions.`
          },
          {
            sym: R`$L^2(0, L)$`,
            short: 'Square-integrable space',
            desc: R`Space of functions $w$ on $(0, L)$ with finite squared integral $\int_0^L w(x)^2\,dx \lt \infty$.`
          },
          {
            sym: R`$H^1(0, L)$`,
            short: 'Sobolev energy space',
            desc: R`Function space of square-integrable fields whose first weak derivatives also have finite $L^2$ energy.`
          },
          {
            sym: R`$a(u, v)$`,
            short: 'Bilinear energy form',
            desc: R`Symmetric integral $\int_0^L k\,u'v'\,dx$ (or $\int_\Omega k\,\nabla u \cdot \nabla v\,d\Omega$) representing internal virtual work.`
          }
        ]
      },

      /* 06 · Part I: Piecewise Hat Functions */
      {
        id: 'hat-functions',
        partId: 'part-1',
        layout: 'split',
        labId: 'fem-hats',
        title: 'Piecewise hat functions',
        plainTitle: 'Piecewise hat functions',
        overviewHint: 'Local Nodal Basis & Kronecker Delta',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$u_h(x) = \sum_{i=0}^{N} u_i\,\phi_i(x), \qquad \phi_i(x_j) = \delta_{ij}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u_h(x)$</span> discrete field</span>
              <span class="eq-key-item"><span class="eq-key-sym">$N$</span> element count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_i$</span> nodal value</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\phi_i(x)$</span> hat basis</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\delta_{ij}$</span> Kronecker delta</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Local tents in $H^1$:</strong> because the weak form requires only finite slopes, we build $u_h$ from hats $\phi_i(x)$ that equal $1$ at node $x_i$ and vanish at all other nodes $x_j$.</li>
            <li><strong>Sparse overlap:</strong> each weight $u_i$ equals the nodal value $u_h(x_i)$, and each hat overlaps only adjacent neighbors to keep the coming Galerkin matrix sparse.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\phi_i(x) = \begin{cases} (x - x_{i-1}) / (x_i - x_{i-1}) & x \in [x_{i-1}, x_i] \\ (x_{i+1} - x) / (x_{i+1} - x_i) & x \in [x_i, x_{i+1}] \\ 0 & \text{otherwise} \end{cases}, \qquad \sum_{i=0}^{N} \phi_i(x) = 1$$</div>
              <p>Every hat is supported only on the two elements touching node $x_i$, so nearly all basis pairs are disjoint and yield zero stiffness coupling.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u_h(x)$`,
            short: 'Discrete FEM field',
            desc: R`Continuous piecewise-linear approximation formed as a weighted sum of nodal hat functions.`
          },
          {
            sym: R`$x_i, N$`,
            short: 'Mesh nodes & elements',
            desc: R`Ordered grid nodes $x_0, x_1, \dots, x_N$ partitioning $[0, L]$ into $N$ elements.`
          },
          {
            sym: R`$\phi_i(x)$`,
            short: 'Nodal hat basis',
            desc: R`Piecewise-linear shape function peaking at $1$ on node $x_i$ and vanishing outside $[x_{i-1}, x_{i+1}]$.`
          },
          {
            sym: R`$u_i$`,
            short: 'Nodal unknown',
            desc: R`Degree of freedom giving the exact value $u_h(x_i)$ of the discrete approximation at node $i$.`
          },
          {
            sym: R`$\delta_{ij}$`,
            short: 'Kronecker delta',
            desc: R`Equals $1$ when indices $i = j$ and $0$ when $i \neq j$, giving the nodal interpolation property.`
          }
        ]
      },

      /* 07 · Part I: Galerkin Projection */
      {
        id: 'galerkin-projection',
        partId: 'part-1',
        layout: 'split',
        labId: 'fem-galerkin',
        title: 'Galerkin projection',
        plainTitle: 'Galerkin projection',
        overviewHint: 'Ku = f & Error Orthogonality',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$a(u_h, v_h) = \ell(v_h) \implies a(u - u_h, v_h) = 0 \qquad (\forall\, v_h \in V_h)$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$a(\cdot,\cdot)$</span> energy form</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\ell(\cdot)$</span> load functional</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u, u_h$</span> exact &amp; FEM fields</span>
              <span class="eq-key-item"><span class="eq-key-sym">$v_h \in V_h$</span> discrete test space</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Linear system:</strong> drawing both trial curves $u_h$ and test functions $v_h$ from the hat space $V_h$ turns the weak form into $\mathbf{K}\mathbf{u} = \mathbf{f}$.</li>
            <li><strong>Right-angle error:</strong> subtracting discrete and exact weak forms makes the error $e = u - u_h$ energy-orthogonal to $V_h$, leaving element-level integration of $\mathbf{K}$ as our next step.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$K_{ij} = a(\phi_j, \phi_i) = \int_0^L k\,\phi_j'(x)\,\phi_i'(x)\,dx, \qquad f_i = \ell(\phi_i) = \int_0^L f(x)\,\phi_i(x)\,dx$$</div>
              <p>With energy norm $\|w\|_E = \sqrt{a(w, w)}$, orthogonality $a(u - u_h, u_h) = 0$ immediately yields the Pythagorean identity $\|u\|_E^2 = \|u_h\|_E^2 + \|u - u_h\|_E^2$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$a(\cdot, \cdot), \ell(\cdot)$`,
            short: 'Bilinear & linear forms',
            desc: R`Internal energy form $a(w, v) = \int_0^L k w' v'\,dx$ and external load functional $\ell(v) = \int_0^L f v\,dx$.`
          },
          {
            sym: R`$u_h, v_h, V_h$`,
            short: 'Discrete functions & space',
            desc: R`Trial solution $u_h$ and test function $v_h$ in the finite-dimensional space $V_h = \mathrm{span}\{\phi_1, \dots, \phi_n\}$.`
          },
          {
            sym: R`$\mathbf{K}, \mathbf{u}, \mathbf{f}$`,
            short: 'Stiffness, DOFs & load',
            desc: R`Global symmetric positive-definite matrix $K_{ij} = a(\phi_j, \phi_i)$, nodal vector $\mathbf{u}$, and load vector $f_i = \ell(\phi_i)$.`
          },
          {
            sym: R`$e(x)$`,
            short: 'Discretization error',
            desc: R`Difference $u(x) - u_h(x)$, orthogonal to every shape $v_h \in V_h$ in the bilinear form $a(\cdot, \cdot)$.`
          },
          {
            sym: R`$\|\cdot\|_E$`,
            short: 'Energy norm',
            desc: R`Induced norm $\|w\|_E = \sqrt{a(w, w)}$ measuring solution size and error in terms of gradient energy.`
          }
        ]
      },

      /* 08 · Part II: Reference Element Map */
      {
        id: 'reference-map',
        partId: 'part-2',
        layout: 'split',
        labId: 'fem-ref-map',
        title: 'Reference element map',
        plainTitle: 'Reference element map',
        overviewHint: 'Parent Interval & Jacobian J',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} x(\xi) = \frac{1 - \xi}{2}\,x_1 + \frac{1 + \xi}{2}\,x_2 \\[5pt] J = \frac{dx}{d\xi} = \frac{h_e}{2} \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\xi \in [-1, 1]$</span> parent coordinate</span>
              <span class="eq-key-item"><span class="eq-key-sym">$x_1, x_2$</span> element endpoints</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h_e = x_2 - x_1$</span> element length</span>
              <span class="eq-key-item"><span class="eq-key-sym">$J$</span> Jacobian scale</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>One master template:</strong> to evaluate the Galerkin integrals on any mesh size, map every physical segment $[x_1, x_2]$ onto the fixed parent interval $[-1, 1]$.</li>
            <li><strong>Chain rule scaling:</strong> the Jacobian $J = h_e / 2$ maps lengths via $dx = J\,d\xi$ and slopes via $\frac{d}{dx} = J^{-1}\frac{d}{d\xi}$, ready for Gauss quadrature next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$K^e_{ab} = \int_{x_1}^{x_2} k_e\,\frac{dN_a}{dx}\frac{dN_b}{dx}\,dx = \int_{-1}^{1} k_e\,\left(\frac{1}{J}\frac{d\hat{N}_a}{d\xi}\right)\!\left(\frac{1}{J}\frac{d\hat{N}_b}{d\xi}\right) J\,d\xi$$</div>
              <p>Writing local shape functions $\hat{N}_a(\xi)$ once on $[-1, 1]$ lets one uniform routine compute every element matrix entry $K^e_{ab}$ regardless of physical position or size.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\xi$`,
            short: 'Parent coordinate',
            desc: R`Dimensionless coordinate running across the master reference interval $[-1, 1]$.`
          },
          {
            sym: R`$x_1, x_2$`,
            short: 'Element endpoints',
            desc: R`Physical left and right nodal coordinates bounding element $e$ along the 1D domain.`
          },
          {
            sym: R`$h_e$`,
            short: 'Element length',
            desc: R`Physical span $x_2 - x_1$ of element $e$ in the mesh.`
          },
          {
            sym: R`$J$`,
            short: 'Element Jacobian',
            desc: R`Derivative $dx / d\xi = h_e / 2$ measuring local stretching from reference space to physical space.`
          },
          {
            sym: R`$N_a, \hat{N}_a$`,
            short: 'Physical & parent shapes',
            desc: R`Local shape function $N_a(x)$ and its reference counterpart $\hat{N}_a(\xi)$ for local node index $a \in \{1, 2\}$.`
          },
          {
            sym: R`$K^e_{ab}, k_e$`,
            short: 'Element entry & conductivity',
            desc: R`Local stiffness entry linking local nodes $a$ and $b$ in element $e$ with material conductivity $k_e$.`
          }
        ]
      },

      /* 09 · Part II: Gauss Quadrature */
      {
        id: 'gauss-quadrature',
        partId: 'part-2',
        layout: 'split',
        labId: 'fem-gauss',
        title: 'Gauss quadrature',
        plainTitle: 'Gauss quadrature',
        overviewHint: 'Exact Polynomial Integration',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \int_{-1}^{1} g(\xi)\,d\xi \approx \sum_{q=1}^{n_q} w_q\,g(\xi_q) \\[5pt] (\text{exact for } \deg g \le 2n_q - 1) \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$g(\xi)$</span> mapped integrand</span>
              <span class="eq-key-item"><span class="eq-key-sym">$n_q$</span> Gauss point count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\xi_q$</span> sample node</span>
              <span class="eq-key-item"><span class="eq-key-sym">$w_q$</span> quadrature weight</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Optimal nodes:</strong> once an integral is mapped onto $[-1, 1]$, choosing both nodes $\xi_q$ and weights $w_q$ integrates polynomials up to degree $2n_q - 1$ exactly.</li>
            <li><strong>Fast element loops:</strong> just one to three Gauss evaluations compute each element stiffness matrix $\mathbf{K}^e$ and load vector to machine precision next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} n_q = 1: &\quad \xi_1 = 0, \quad w_1 = 2 \\[3pt] n_q = 2: &\quad \xi_{1,2} = \pm \tfrac{1}{\sqrt{3}}, \quad w_{1,2} = 1 \\[3pt] n_q = 3: &\quad \xi = \{-\sqrt{\tfrac{3}{5}},\, 0,\, \sqrt{\tfrac{3}{5}}\}, \quad w = \{\tfrac{5}{9},\, \tfrac{8}{9},\, \tfrac{5}{9}\} \end{aligned}$$</div>
              <p>The quadrature points $\xi_q$ are the roots of the degree-$n_q$ Legendre polynomial $P_{n_q}(\xi)$, and every weight $w_q$ is strictly positive with $\sum_{q=1}^{n_q} w_q = 2$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$g(\xi)$`,
            short: 'Reference integrand',
            desc: R`Function pulled back onto the master interval $[-1, 1]$ for numerical integration.`
          },
          {
            sym: R`$n_q, q$`,
            short: 'Quadrature count & index',
            desc: R`Total number $n_q$ of Gauss-Legendre sample points and summation index $q = 1, \dots, n_q$.`
          },
          {
            sym: R`$\xi_q, w_q$`,
            short: 'Gauss node & weight',
            desc: R`Optimal sample coordinate $\xi_q \in (-1, 1)$ and positive integration weight $w_q$ summing to $2$.`
          },
          {
            sym: R`$P_{n_q}(\xi)$`,
            short: 'Legendre polynomial',
            desc: R`Orthogonal polynomial of degree $n_q$ on $[-1, 1]$ whose roots determine the Gauss nodes $\xi_q$.`
          }
        ]
      },

      /* 10 · Part II: Element Stiffness Matrix */
      {
        id: 'element-stiffness',
        partId: 'part-2',
        layout: 'split',
        labId: 'fem-ke',
        title: 'Element stiffness matrix',
        plainTitle: 'Element stiffness matrix',
        overviewHint: 'Local P1 (2×2) vs. P2 (3×3) Blocks',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\mathbf{K}^e = \int_{x_1}^{x_2} k_e\,\mathbf{B}^T\mathbf{B}\,dx = \frac{k_e}{h_e}\begin{bmatrix} 1 & -1 \\ -1 & 1 \end{bmatrix}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{K}^e$</span> local stiffness</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k_e$</span> conductivity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{B}$</span> slope vector</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h_e$</span> element length</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Local physics block:</strong> applying Gauss quadrature to the gradient product $k_e\,\mathbf{B}^T\mathbf{B}$ produces a small symmetric positive-semidefinite matrix on element $e$.</li>
            <li><strong>Free rigid mode:</strong> shifting all element nodes equally produces zero slope ($\mathbf{K}^e \mathbf{1} = \mathbf{0}$), so local blocks must be assembled globally and pinned next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{B}_{P1} = \frac{1}{h_e}\begin{bmatrix} -1 & 1 \end{bmatrix}, \qquad \mathbf{K}^e_{P2} = \frac{k_e}{3 h_e}\begin{bmatrix} 7 & -8 & 1 \\ -8 & 16 & -8 \\ 1 & -8 & 7 \end{bmatrix}$$</div>
              <p>For linear $P_1$ elements ($n_{\text{en}} = 2$), $\mathbf{B}$ is constant so $1$-point Gauss is exact. For quadratic $P_2$ elements ($n_{\text{en}} = 3$), $\mathbf{B}(\xi)$ is linear so $\mathbf{B}^T\mathbf{B}$ is quadratic and requires $2$-point Gauss.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{K}^e$`,
            short: 'Element stiffness',
            desc: R`Local $n_{\text{en}} \times n_{\text{en}}$ symmetric matrix storing energy couplings within element $e$.`
          },
          {
            sym: R`$\mathbf{B}$`,
            short: 'Gradient matrix',
            desc: R`Row vector of shape-function spatial derivatives $[N_1'(x), \dots, N_{n_{\text{en}}}'(x)]$.`
          },
          {
            sym: R`$k_e, h_e$`,
            short: 'Conductivity & length',
            desc: R`Material conductivity $k_e$ and physical span $h_e = x_2 - x_1$ of element $e$.`
          },
          {
            sym: R`$\mathbf{1}, \mathbf{0}$`,
            short: 'Constant & zero vectors',
            desc: R`Vector $\mathbf{1}$ of ones representing a uniform rigid shift that lies in the null space $\mathbf{K}^e \mathbf{1} = \mathbf{0}$.`
          },
          {
            sym: R`$P_1, P_2, n_{\text{en}}$`,
            short: 'Element order & local nodes',
            desc: R`Linear ($P_1$, $n_{\text{en}} = 2$) and quadratic ($P_2$, $n_{\text{en}} = 3$) Lagrange elements.`
          }
        ]
      },

      /* 11 · Part II: Local-to-Global Assembly */
      {
        id: 'local-global-assembly',
        partId: 'part-2',
        layout: 'split',
        labId: 'fem-assembly',
        title: 'Local-to-global assembly',
        plainTitle: 'Local-to-global assembly',
        overviewHint: 'Scattering Element Blocks into K',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \mathbf{K} = \overset{N_e}{\underset{e=1}{\mathbf{A}}}\,\mathbf{K}^e \\[5pt] K_{I, J} \mathrel{+}= K^e_{a, b} \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{A}$</span> scatter-add operator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$N_e$</span> element count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a, b$</span> local indices</span>
              <span class="eq-key-item"><span class="eq-key-sym">$I, J$</span> global indices</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Scatter and add:</strong> the location map $I = \mathrm{LM}(e, a)$ and $J = \mathrm{LM}(e, b)$ routes every local block $\mathbf{K}^e$ into the global matrix $\mathbf{K}$.</li>
            <li><strong>Sparse bands:</strong> shared nodes sum contributions from adjacent elements while distant entries remain zero, leaving boundary conditions to remove the global rigid mode next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$a(u_h, v_h) = \sum_{e=1}^{N_e} \int_{\Omega^e} k_e\,u_h' v_h'\,dx = \sum_{e=1}^{N_e} (\mathbf{v}^e)^T \mathbf{K}^e \mathbf{u}^e = \mathbf{v}^T \mathbf{K} \mathbf{u}$$</div>
              <p>Because integrals split additively across elements $\Omega^e$, global virtual energy $\mathbf{v}^T\mathbf{K}\mathbf{u}$ equals the sum of local element energies $(\mathbf{v}^e)^T\mathbf{K}^e\mathbf{u}^e$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{A}$`,
            short: 'Assembly operator',
            desc: R`Direct stiffness scatter-add loop placing every element matrix $\mathbf{K}^e$ into global $\mathbf{K}$.`
          },
          {
            sym: R`$\mathrm{LM}(e, a)$`,
            short: 'Location matrix',
            desc: R`Connectivity lookup table mapping local node $a$ of element $e$ to its global index $I$.`
          },
          {
            sym: R`$a, b, I, J$`,
            short: 'Local & global indices',
            desc: R`Element-local node numbers $a, b$ and their corresponding global degree-of-freedom indices $I, J$.`
          },
          {
            sym: R`$N_e, \Omega^e$`,
            short: 'Element count & subdomain',
            desc: R`Total number $N_e$ of non-overlapping finite elements $\Omega^e$ partitioning $\Omega_h$.`
          },
          {
            sym: R`$\mathbf{u}^e, \mathbf{v}^e$`,
            short: 'Element nodal vectors',
            desc: R`Restrictions of the global trial vector $\mathbf{u}$ and test vector $\mathbf{v}$ to the nodes of element $e$.`
          }
        ]
      },

      /* 12 · Part II: Essential & Natural BCs */
      {
        id: 'boundary-conditions',
        partId: 'part-2',
        layout: 'split',
        labId: 'fem-bcs',
        title: 'Essential &amp; natural BCs',
        plainTitle: 'Essential & natural BCs',
        overviewHint: 'Dirichlet Lifting vs. Neumann Flux',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} u(0) &= g_0 \qquad (\text{essential / Dirichlet}) \\[4pt] k\,u'(L) &= \bar{q} \qquad (\text{natural / Neumann}) \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$g_0$</span> prescribed value</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k\,u'(L)$</span> right-end flux</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\bar{q}$</span> applied flux</span>
              <span class="eq-key-item"><span class="eq-key-sym">$L$</span> bar length</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Essential BCs:</strong> fixing $u(0) = g_0$ eliminates the global null mode from $\mathbf{K}$ through symmetric row-column lifting to yield a positive-definite system $\tilde{\mathbf{K}}\mathbf{u} = \tilde{\mathbf{f}}$.</li>
            <li><strong>Natural BCs:</strong> prescribed flux $\bar{q}$ enters $\mathbf{f}$ directly via the boundary term $[k u' v]_0^L$, completing the 1D workflow before extending to 2D triangles next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\tilde{f}_i = f_i - K_{i, 0}\,g_0 \quad (i \ge 1), \qquad R_0 = \bigl(\mathbf{K}_{\text{raw}}\mathbf{u} - \mathbf{f}_{\text{raw}}\bigr)_0$$</div>
              <p>Lifting fixed columns preserves symmetry of $\tilde{\mathbf{K}}$, and substituting the solved nodal vector $\mathbf{u}$ back into the unreduced system $(\mathbf{K}_{\text{raw}}, \mathbf{f}_{\text{raw}})$ recovers the exact support reaction $R_0$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$g_0$`,
            short: 'Dirichlet value',
            desc: R`Essential boundary condition fixing the nodal unknown $u(0) = g_0$ directly in the trial space.`
          },
          {
            sym: R`$\bar{q}$`,
            short: 'Neumann flux',
            desc: R`Natural boundary flux $k u'(L)$ added directly to the boundary entry of the load vector $\mathbf{f}$.`
          },
          {
            sym: R`$\tilde{\mathbf{K}}, \tilde{\mathbf{f}}$`,
            short: 'Modified system',
            desc: R`Symmetric stiffness matrix and lifted right-hand side obtained after enforcing essential boundary conditions.`
          },
          {
            sym: R`$\mathbf{K}_{\text{raw}}, \mathbf{f}_{\text{raw}}$`,
            short: 'Unconstrained system',
            desc: R`Assembled global stiffness matrix and load vector prior to Dirichlet row-column elimination.`
          },
          {
            sym: R`$R_0$`,
            short: 'Support reaction',
            desc: R`Post-processed boundary flux force required to maintain the Dirichlet pin at $u(0) = g_0$.`
          }
        ]
      },

      /* 13 · Part III: 2D Linear Triangles */
      {
        id: 'linear-triangles',
        partId: 'part-3',
        layout: 'split',
        labId: 'fem-2d-tri',
        title: '2D linear triangles',
        plainTitle: '2D linear triangles',
        overviewHint: 'Barycentric Tents & Constant ∇N',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$N_a(x, y) = \frac{A_a(x, y)}{A}, \qquad \nabla N_a = \frac{1}{2A}\begin{bmatrix} y_b - y_c \\ x_c - x_b \end{bmatrix}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$N_a(x, y)$</span> vertex-$a$ tent</span>
              <span class="eq-key-item"><span class="eq-key-sym">$A, A_a$</span> total &amp; opposite areas</span>
              <span class="eq-key-item"><span class="eq-key-sym">$(x_b, y_b), (x_c, y_c)$</span> opposite vertices</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\nabla N_a$</span> constant gradient</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>2D barycentric tents:</strong> extending 1D hats to 2D meshes gives linear triangle functions $N_a(x, y)$ equal to the opposite sub-triangle area ratio for cyclic vertices $(a, b, c)$.</li>
            <li><strong>Constant gradient:</strong> each $N_a$ is a flat tilted plane with constant $\nabla N_a$, while straight edges approximate curved boundaries as chords and motivate curved maps next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$K^e_{ab} = \int_{T} k_e\,\nabla N_a \cdot \nabla N_b\,dA = k_e A\,(\nabla N_a \cdot \nabla N_b)$$</div>
              <p>With counterclockwise vertices $(a, b, c)$ on triangle $T$, $\nabla N_a$ scales like $1 / (2A)$. Sliver triangles with tiny angles inflate stiffness entries and degrade matrix conditioning.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$N_a(x, y)$`,
            short: 'Triangle shape function',
            desc: R`2D linear barycentric basis peaking at $1$ on vertex $a$ and vanishing along the opposite edge $bc$.`
          },
          {
            sym: R`$A, A_a$`,
            short: 'Total & sub-triangle area',
            desc: R`Area $A$ of triangle $T$ and opposite sub-area $A_a(x, y)$ formed with interior point $(x, y)$.`
          },
          {
            sym: R`$(x_a, y_a), (x_b, y_b), (x_c, y_c)$`,
            short: 'Counterclockwise vertices',
            desc: R`Cyclic physical coordinates of the three corners bounding linear triangle $T$.`
          },
          {
            sym: R`$\nabla N_a$`,
            short: 'Constant basis gradient',
            desc: R`Vector perpendicular to edge $bc$ with magnitude inversely proportional to the triangle altitude.`
          },
          {
            sym: R`$T, k_e, K^e_{ab}$`,
            short: 'Triangle, conductivity & stiffness',
            desc: R`Triangular element domain $T$, constant element conductivity $k_e$, and local stiffness entry $K^e_{ab}$.`
          }
        ]
      },

      /* 14 · Part III: Quadratic & Curved Maps */
      {
        id: 'curved-elements',
        partId: 'part-3',
        layout: 'split',
        labId: 'fem-curved',
        title: 'Quadratic &amp; curved maps',
        plainTitle: 'Quadratic & curved maps',
        overviewHint: 'Isoparametric Q8 & det(J) > 0',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \mathbf{x}(\xi, \eta) = \sum_{a=1}^{n_{\text{en}}} N_a(\xi, \eta)\,\mathbf{x}_a \\[5pt] \det\mathbf{J}(\xi, \eta) \gt 0 \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\xi, \eta$</span> parent coordinates</span>
              <span class="eq-key-item"><span class="eq-key-sym">$n_{\text{en}}$</span> element node count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$N_a, \mathbf{x}_a$</span> shape &amp; node position</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\det\mathbf{J}$</span> local area scale</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Isoparametric map:</strong> beyond straight linear triangles, the same quadratic shape functions $N_a(\xi, \eta)$ bend element edges onto curved geometry and interpolate the field.</li>
            <li><strong>Positivity guard:</strong> moving a mid-side node past the quarter-point flips $\det\mathbf{J} \le 0$ and folds the element, ensuring valid 2D meshes for the live PDE solvers next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{J} = \begin{bmatrix} \partial x/\partial \xi & \partial y/\partial \xi \\ \partial x/\partial \eta & \partial y/\partial \eta \end{bmatrix}, \qquad \nabla_{\mathbf{x}} N_a = \mathbf{J}^{-1}\,\nabla_{\boldsymbol{\xi}} N_a$$</div>
              <p>Curved $Q_8$ quadrilaterals ($n_{\text{en}} = 8$) and $P_2$ triangles ($n_{\text{en}} = 6$) capture circular arcs to $\mathcal{O}(h^3)$ boundary accuracy with far fewer elements than straight-sided meshes.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\xi, \eta$`,
            short: 'Parent square coordinates',
            desc: R`Reference coordinates $(\xi, \eta) \in [-1, 1]^2$ on the master parent element.`
          },
          {
            sym: R`$\mathbf{x}(\xi, \eta), \mathbf{x}_a$`,
            short: 'Isoparametric map & nodes',
            desc: R`Physical position $\mathbf{x} = (x, y)^T$ mapped from parent space using nodal positions $\mathbf{x}_a$ ($a = 1, \dots, n_{\text{en}}$).`
          },
          {
            sym: R`$N_a(\xi, \eta), n_{\text{en}}$`,
            short: 'Parent shapes & node count',
            desc: R`Quadratic shape functions on the reference element with $n_{\text{en}} = 8$ for $Q_8$ or $6$ for $P_2$.`
          },
          {
            sym: R`$\mathbf{J}, \det\mathbf{J}$`,
            short: '2D Jacobian & determinant',
            desc: R`Coordinate derivative matrix $\mathbf{J}$ transforming gradients via $\mathbf{J}^{-1}$ and areas via $dA = \det\mathbf{J}\,d\xi\,d\eta \gt 0$.`
          },
          {
            sym: R`$\nabla_{\mathbf{x}}, \nabla_{\boldsymbol{\xi}}$`,
            short: 'Physical & parent gradients',
            desc: R`Gradient operators with respect to physical coordinates $(x, y)$ and reference coordinates $(\xi, \eta)$.`
          }
        ]
      },

      /* 15 · Part III: 2D Heat & Elasticity */
      {
        id: '2d-fem-solver',
        partId: 'part-3',
        layout: 'split',
        labId: 'fem-2d-solve',
        title: '2D heat &amp; elasticity',
        plainTitle: '2D heat & elasticity',
        overviewHint: 'Live 2D P1 Poisson & Beam Solver',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} \int_\Omega k\,\nabla u \cdot \nabla v\,d\Omega &= \int_\Omega f\,v\,d\Omega \\[4pt] \int_\Omega \boldsymbol{\varepsilon}(\mathbf{v}) : \mathbf{C} : \boldsymbol{\varepsilon}(\mathbf{u})\,d\Omega &= \int_{\Gamma_t} \mathbf{t} \cdot \mathbf{v}\,d\Gamma \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u, v$</span> scalar field &amp; test</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{u}, \mathbf{v}$</span> vector displacement &amp; test</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\varepsilon}, \mathbf{C}$</span> strain &amp; stiffness tensor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{t}, \Gamma_t$</span> boundary traction &amp; edge</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Scalar to vector:</strong> combining 2D elements with global assembly solves both scalar heat ($1$ temperature $u$ per node) and 2D elasticity ($2$ displacements $u_x, u_y$ per node).</li>
            <li><strong>Unified engine:</strong> every triangle builds its local stiffness $\mathbf{K}^e$ and scatters into one sparse symmetric system, raising our next question of guaranteed solution accuracy.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{C}_{\text{plane stress}} = \frac{E}{1 - \nu^2}\begin{bmatrix} 1 & \nu & 0 \\ \nu & 1 & 0 \\ 0 & 0 & \frac{1-\nu}{2} \end{bmatrix}, \qquad \mathbf{K}^e = t A\,\mathbf{B}^T\mathbf{C}\mathbf{B}$$</div>
              <p>For a constant-strain triangle (CST) of thickness $t$ and area $A$, the $3 \times 6$ strain-displacement matrix $\mathbf{B}$ is constant over the element and yields exact $6 \times 6$ stiffness blocks.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u, v, k, f$`,
            short: 'Scalar heat variables',
            desc: R`Temperature field $u$, scalar test function $v$, conductivity $k$, and volumetric heat source $f$ on $\Omega$.`
          },
          {
            sym: R`$\mathbf{u}, \mathbf{v}$`,
            short: 'Displacement & virtual shift',
            desc: R`2D displacement vector $(u_x, u_y)^T$ and admissible virtual displacement field $\mathbf{v}$.`
          },
          {
            sym: R`$\boldsymbol{\varepsilon}(\mathbf{u})$`,
            short: 'Linear strain tensor',
            desc: R`Symmetric displacement gradient $\frac{1}{2}(\nabla \mathbf{u} + \nabla \mathbf{u}^T)$ written in Voigt form $[\varepsilon_{xx}, \varepsilon_{yy}, \gamma_{xy}]^T$.`
          },
          {
            sym: R`$\mathbf{C}, E, \nu$`,
            short: 'Elasticity matrix & moduli',
            desc: R`Plane-stress constitutive matrix mapping engineering strains to stresses via Young's modulus $E$ and Poisson's ratio $\nu$.`
          },
          {
            sym: R`$\mathbf{t}, \Gamma_t$`,
            short: 'Surface traction & boundary',
            desc: R`External force per unit boundary length $\mathbf{t}$ applied along the natural traction boundary $\Gamma_t$.`
          },
          {
            sym: R`$t, A, \mathbf{B}$`,
            short: 'Thickness, area & strain map',
            desc: R`Out-of-plane plate thickness $t$, triangle area $A$, and $3 \times 6$ constant-strain gradient matrix $\mathbf{B}$.`
          }
        ]
      },

      /* 16 · Part III: Energy Norm & Céa's Lemma */
      {
        id: 'energy-norm-cea',
        partId: 'part-3',
        layout: 'split',
        labId: 'fem-cea',
        title: "Energy norm &amp; Céa's lemma",
        plainTitle: "Energy norm & Céa's lemma",
        overviewHint: 'Best Approximation in Energy Norm',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\|u - u_h\|_E = \min_{v_h \in V_h}\,\|u - v_h\|_E \le \|u - I_h u\|_E$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u, u_h$</span> exact &amp; FEM fields</span>
              <span class="eq-key-item"><span class="eq-key-sym">$v_h \in V_h$</span> any discrete candidate</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\|\cdot\|_E$</span> energy norm</span>
              <span class="eq-key-item"><span class="eq-key-sym">$I_h u$</span> nodal interpolant</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Optimal projection:</strong> recalling Galerkin orthogonality, a symmetric coercive PDE ensures $u_h$ attains the smallest possible energy error over all candidates $v_h \in V_h$.</li>
            <li><strong>Interpolation bridge:</strong> because $u_h$ outperforms the nodal interpolant $I_h u$, polynomial interpolation bounds directly predict mesh convergence rates next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\|u - v_h\|_E^2 = \|(u - u_h) + (u_h - v_h)\|_E^2 = \|u - u_h\|_E^2 + \|u_h - v_h\|_E^2$$</div>
              <p>The cross term $2a(u - u_h, u_h - v_h)$ vanishes by Galerkin orthogonality. For spatially varying conductivity $k(x)$, $u_h$ deliberately shifts off nodal values $I_h u$ to minimize total energy error.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u, u_h, v_h$`,
            short: 'Exact, FEM & trial fields',
            desc: R`True PDE solution $u$, Galerkin approximation $u_h$, and any competing discrete function $v_h \in V_h$.`
          },
          {
            sym: R`$\|\cdot\|_E$`,
            short: 'Energy norm',
            desc: R`Induced norm $\sqrt{a(w, w)} = \left(\int_\Omega k\,|\nabla w|^2\,d\Omega\right)^{1/2}$ measuring gradient error.`
          },
          {
            sym: R`$I_h u$`,
            short: 'Nodal interpolant',
            desc: R`Piecewise polynomial in $V_h$ forced to match the exact function values $u(x_i)$ at every mesh node.`
          },
          {
            sym: R`$V_h, k(x)$`,
            short: 'FEM space & conductivity',
            desc: R`Finite element subspace $V_h$ and spatially varying conductivity $k(x)$ weighting the energy integral.`
          }
        ]
      },

      /* 17 · Part III: Mesh Refinement (h vs. p) */
      {
        id: 'hp-refinement',
        partId: 'part-3',
        layout: 'split',
        labId: 'fem-hp',
        title: 'Mesh refinement (h vs. p)',
        plainTitle: 'Mesh refinement (h vs. p)',
        overviewHint: 'Log-Log Convergence & Singularities',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \|u - u_h\|_{H^1} \le C\,h^{\min(p,\, s)}\,\|u\|_{H^{s+1}} \\[5pt] \|u - u_h\|_{L^2} \le C\,h^{p+1}\,\|u\|_{H^{p+1}} \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> mesh size</span>
              <span class="eq-key-item"><span class="eq-key-sym">$p$</span> polynomial degree</span>
              <span class="eq-key-item"><span class="eq-key-sym">$s$</span> solution smoothness</span>
              <span class="eq-key-item"><span class="eq-key-sym">$C$</span> mesh-independent constant</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>h-refinement:</strong> applying interpolation bounds to Céa's lemma shows that shrinking $h$ reduces error algebraically at rate $p$ in $H^1$ and $p + 1$ in $L^2$ on smooth convex domains.</li>
            <li><strong>p-refinement:</strong> raising degree $p$ converges exponentially on smooth fields, while re-entrant corners cap the uniform algebraic rate at regularity $s$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u(r) \sim r^{2/3} \implies s = \frac{2}{3}, \qquad \|u - u_h\|_{H^1} \sim N_{\text{dof}}^{-\alpha}$$</div>
              <p>Aubin-Nitsche duality grants one extra order in $L^2$ on smooth convex domains. Near a sharp $270^\circ$ re-entrant corner at distance $r$, combining graded small elements with higher degree ($hp$-FEM) restores exponential convergence with respect to $N_{\text{dof}}$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$h, C$`,
            short: 'Mesh size & constant',
            desc: R`Maximum element diameter $h$ and constant $C$ independent of $h$ and the exact solution $u$.`
          },
          {
            sym: R`$p$`,
            short: 'Polynomial degree',
            desc: R`Order of the local basis polynomials inside each finite element ($p = 1$ linear, $p = 2$ quadratic).`
          },
          {
            sym: R`$s$`,
            short: 'Solution regularity',
            desc: R`Smoothness index of the true PDE solution, equaling $2/3$ near a $270^\circ$ L-shaped re-entrant corner.`
          },
          {
            sym: R`$\|\cdot\|_{H^1}, \|\cdot\|_{L^2}$`,
            short: 'Sobolev & L2 norms',
            desc: R`Energy-equivalent $H^1$ gradient norm and square-integrable $L^2$ value norm measuring discretization error.`
          },
          {
            sym: R`$N_{\text{dof}}, \alpha, r$`,
            short: 'DOFs, rate & corner radius',
            desc: R`Total free unknowns $N_{\text{dof}}$, algebraic convergence slope $\alpha$, and radial distance $r$ from a sharp corner.`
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
        lead: 'Canonical finite element textbooks and Stanford course notes for deeper study.',
        overviewHint: 'Textbooks & Course Notes',
        symbols: []
      }
    ],

    atlasGroups: [],

    allSymbols: [
      {
        sym: R`$u, k, f, \nabla$`,
        short: 'Field, conductivity & gradient',
        desc: R`Unknown scalar field $u$, conductivity $k$, source load $f$, and spatial gradient $\nabla$ in $-\nabla \cdot (k\nabla u) = f$.`,
        part: 'The Problem'
      },
      {
        sym: R`$\Omega, \Omega_h, E_{\Omega}$`,
        short: 'Domains & area error',
        desc: R`Continuous geometry $\Omega$, mesh $\Omega_h$, and relative boundary area mismatch $\big||\Omega_h| - |\Omega|\big| / |\Omega|$.`,
        part: 'The Problem'
      },
      {
        sym: R`$\sigma_{\theta\theta}, \sigma_0, R$`,
        short: 'Hoop & remote stress',
        desc: R`Circumferential stress $\sigma_{\theta\theta}(r, \theta)$ around a hole of radius $R$, peaking at $3\sigma_0$ under uniaxial tension $\sigma_0$.`,
        part: 'The Problem'
      },
      {
        sym: R`$R(x), v(x), V$`,
        short: 'Residual & test space',
        desc: R`Strong PDE residual $R = -u'' - f$ weighted against admissible test functions $v \in V$ on $(0, L)$.`,
        part: 'Part I · Weak Form'
      },
      {
        sym: R`$H^1(\Omega), L^2(\Omega), a(u,v)$`,
        short: 'Energy spaces & form',
        desc: R`Square-integrable space $L^2$, finite-slope Sobolev space $H^1$, and symmetric bilinear form $\int_\Omega k\,\nabla u \cdot \nabla v\,d\Omega$.`,
        part: 'Part I · Weak Form'
      },
      {
        sym: R`$\phi_i(x), u_i, \delta_{ij}$`,
        short: 'Hat basis & Kronecker delta',
        desc: R`Piecewise-linear nodal basis functions satisfying $\phi_i(x_j) = \delta_{ij}$ and nodal values $u_i = u_h(x_i)$.`,
        part: 'Part I · Weak Form'
      },
      {
        sym: R`$V_h, \mathbf{K}, \mathbf{u}, \mathbf{f}$`,
        short: 'FEM space & linear system',
        desc: R`Discrete basis subspace $V_h$ producing global stiffness $\mathbf{K}\mathbf{u} = \mathbf{f}$ with $a(u - u_h, v_h) = 0$.`,
        part: 'Part I · Weak Form'
      },
      {
        sym: R`$\xi, J, h_e, x_1, x_2$`,
        short: 'Reference map & Jacobian',
        desc: R`Parent coordinate $\xi \in [-1, 1]$, physical endpoints $[x_1, x_2]$, length $h_e$, and Jacobian $J = dx/d\xi = h_e/2$.`,
        part: 'Part II · Assembly'
      },
      {
        sym: R`$g(\xi), n_q, \xi_q, w_q$`,
        short: 'Gauss quadrature rule',
        desc: R`Integrand $g(\xi)$ evaluated at $n_q$ optimal points $\xi_q$ and weights $w_q$, exact for $\deg g \le 2n_q - 1$.`,
        part: 'Part II · Assembly'
      },
      {
        sym: R`$\mathbf{K}^e, \mathbf{B}, n_{\text{en}}$`,
        short: 'Element stiffness & gradient',
        desc: R`Local $n_{\text{en}} \times n_{\text{en}}$ element matrix $\mathbf{K}^e = \int k_e \mathbf{B}^T\mathbf{B}\,dx$ built from shape derivatives $\mathbf{B}$.`,
        part: 'Part II · Assembly'
      },
      {
        sym: R`$\mathbf{A}, \mathrm{LM}(e, a), N_e$`,
        short: 'Assembly & connectivity',
        desc: R`Direct stiffness scatter-add operator mapping local nodes $(e, a)$ across $N_e$ elements into global DOFs $I$.`,
        part: 'Part II · Assembly'
      },
      {
        sym: R`$g_0, \bar{q}, R_0, \tilde{\mathbf{K}}$`,
        short: 'Dirichlet, Neumann & reaction',
        desc: R`Essential value $g_0$, natural flux $\bar{q}$, lifted symmetric matrix $\tilde{\mathbf{K}}$, and support reaction $R_0$.`,
        part: 'Part II · Assembly'
      },
      {
        sym: R`$N_a(x,y), A_a, \nabla N_a$`,
        short: '2D barycentric basis',
        desc: R`Linear triangle area-ratio tent function $A_a / A$ and its constant element gradient vector.`,
        part: 'Part III · 2D & Theory'
      },
      {
        sym: R`$\mathbf{x}(\xi,\eta), \mathbf{J}, \det\mathbf{J}$`,
        short: 'Isoparametric map & det(J)',
        desc: R`Curved quadratic coordinate transformation requiring positive area scaling $\det\mathbf{J} \gt 0$.`,
        part: 'Part III · 2D & Theory'
      },
      {
        sym: R`$\boldsymbol{\varepsilon}, \mathbf{C}, \mathbf{t}, \Gamma_t$`,
        short: 'Strain, elasticity & traction',
        desc: R`Plane-stress Voigt strain vector, constitutive matrix ($E, \nu$), and traction $\mathbf{t}$ on boundary $\Gamma_t$.`,
        part: 'Part III · 2D & Theory'
      },
      {
        sym: R`$\|\cdot\|_E, I_h u$`,
        short: 'Energy norm & interpolant',
        desc: R`Bilinear energy norm minimized by Galerkin $u_h$ relative to the nodal interpolant $I_h u$.`,
        part: 'Part III · 2D & Theory'
      },
      {
        sym: R`$h, p, s, N_{\text{dof}}$`,
        short: 'Size, degree, regularity & DOFs',
        desc: R`Mesh size $h$, polynomial order $p$, Sobolev smoothness $s$, and unknown count governing $h$- and $p$-convergence.`,
        part: 'Part III · 2D & Theory'
      }
    ],

    references: [
      {
        kind: 'Textbook',
        title: 'The Finite Element Method: Linear Static and Dynamic Finite Element Analysis',
        citation: 'T. J. R. Hughes, Dover Publications (2000).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Mathematical Theory',
        title: 'An Analysis of the Finite Element Method',
        citation: 'G. Strang & G. J. Fix, Prentice-Hall (1973, 2nd ed., Wellesley-Cambridge Press, 2008).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Mathematical Theory',
        title: 'The Mathematical Theory of Finite Element Methods (3rd ed.)',
        citation: 'S. C. Brenner & L. R. Scott, Springer (2008).',
        url: 'https://doi.org/10.1007/978-0-387-75934-0',
        linkLabel: 'DOI'
      },
      {
        kind: 'Engineering Reference',
        title: 'The Finite Element Method: Its Basis and Fundamentals (7th ed.)',
        citation: 'O. C. Zienkiewicz, R. L. Taylor & J. Z. Zhu, Butterworth-Heinemann (2013).',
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
        kind: 'Course Introduction',
        title: 'Stanford ME 335A: Finite Element Analysis Introduction',
        citation: 'Hanfeng Zhai, Stanford University.',
        url: 'https://hanfengzhai.com/file/teaching/intros/me335/',
        linkLabel: 'Guide'
      }
    ]
  };
})();
