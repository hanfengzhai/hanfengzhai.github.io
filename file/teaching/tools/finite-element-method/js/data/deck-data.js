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
          </div>
          <ul class="point-list">
            <li><strong>The engineering problem:</strong> real structures have circular holes, fillets, and curved rims where stress peaks sharply.</li>
            <li><strong>Why FEM exists:</strong> unstructured triangles hug curved walls closely and cluster small elements around stress risers.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\sigma_{\theta\theta}(r, \theta) = \frac{\sigma_0}{2}\!\left(1 + \frac{R^2}{r^2}\right) - \frac{\sigma_0}{2}\!\left(1 + \frac{3R^4}{r^4}\right)\cos(2\theta)$$</div>
              <p>At the top rim ($r = R, \theta = \pi/2$), hoop stress reaches $3\sigma_0$. A Cartesian stair-step grid approximates curved area at $\mathcal{O}(h)$ with jagged perimeter error; a body-fitted triangular mesh reduces area error at $\mathcal{O}(h^2)$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\Omega, \Omega_h$`,
            short: 'True & discrete domain',
            desc: R`Continuous physical geometry $\Omega$ and its triangulated mesh approximation $\Omega_h$.`
          },
          {
            sym: R`$E_{\Omega}$`,
            short: 'Boundary area error',
            desc: R`Relative geometric area mismatch $\big||\Omega_h| - |\Omega|\big| / |\Omega|$ between mesh and curved boundary.`
          },
          {
            sym: R`$\sigma_{\theta\theta}$`,
            short: 'Hoop stress',
            desc: R`Circumferential stress around a circular cutout, peaking at $3\sigma_0$ under uniaxial tension $\sigma_0$.`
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
        lead: 'Four clear stages turn a PDE on a curved domain into an accurate sparse linear system.',
        overviewHint: 'Four-Part Deck Guide',
        outlineItems: [
          {
            partId: 'part-1',
            title: 'Weak Form &amp; Basis',
            summary: 'Weight the PDE residual, integrate by parts to allow corners, and build piecewise hat functions.',
            targetId: 'strong-vs-weak'
          },
          {
            partId: 'part-2',
            title: 'Quadrature &amp; Assembly',
            summary: 'Map each piece onto one reference interval, integrate with Gauss points, and scatter into global K.',
            targetId: 'reference-map'
          },
          {
            partId: 'part-3',
            title: '2D Meshes &amp; Theory',
            summary: 'Build linear triangles, curved isoparametric maps, live 2D solvers, and energy-norm convergence bounds.',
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
          </div>
          <ul class="point-list">
            <li><strong>Weighted average:</strong> multiply the PDE residual $R(x) = -u'' - f$ by a smooth test function $v(x)$ and integrate to zero.</li>
            <li><strong>Full equivalence:</strong> requiring the integral to vanish for every test shape forces a smooth residual to vanish everywhere.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$R(x) = -u''(x) - f(x), \qquad \int_0^L R(x)\,v(x)\,dx = 0 \;\forall v \in C_0^\infty(0,L) \iff R \equiv 0$$</div>
              <p>A single test function $v_1$ can cancel positive and negative residual lobes accidentally. Testing against every independent mode eliminates hidden error modes.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$R(x)$`,
            short: 'PDE residual',
            desc: R`Pointwise imbalance $-u''(x) - f(x)$ measuring how far a trial curve deviates from the strong PDE.`
          },
          {
            sym: R`$v(x)$`,
            short: 'Test function',
            desc: R`Weighting shape chosen from the admissible test space $V$ satisfying homogeneous essential BCs.`
          },
          {
            sym: R`$f(x)$`,
            short: 'Source load',
            desc: R`Distributed heat source or body force driving the differential equation on $(0, L)$.`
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
          </div>
          <ul class="point-list">
            <li><strong>Share derivatives:</strong> moving one derivative from $u$ onto $v$ lowers the smooth requirement from $u''$ down to first slopes $u'$.</li>
            <li><strong>Corners welcome:</strong> piecewise straight lines have kinks where $u''$ spikes to infinity, and their slope energy $\int u' v'\,dx$ stays finite.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$H^1(0, L) = \left\{\, u \in L^2(0, L) : \int_0^L (u'(x))^2\,dx \lt \infty \,\right\}$$</div>
              <p>Integration by parts turns an asymmetric second-derivative operator into a symmetric bilinear energy form $a(u, v) = \int_0^L k\,u' v'\,dx$ valid for continuous piecewise polynomials.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u'(x)$`,
            short: 'First weak slope',
            desc: R`First spatial derivative of $u$; piecewise constant and square-integrable on linear elements.`
          },
          {
            sym: R`$H^1(\Omega)$`,
            short: 'Sobolev energy space',
            desc: R`Function space of square-integrable fields whose first weak derivatives also have finite $L^2$ energy.`
          },
          {
            sym: R`$a(u, v)$`,
            short: 'Bilinear energy form',
            desc: R`Symmetric integral $\int_\Omega k\,\nabla u \cdot \nabla v\,d\Omega$ representing internal virtual work.`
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
          </div>
          <ul class="point-list">
            <li><strong>Local tents:</strong> each hat $\phi_i(x)$ equals $1$ at node $x_i$, slopes linearly to $0$ at neighboring nodes, and vanishes outside.</li>
            <li><strong>Direct weights:</strong> the unknown $u_i$ is directly the solution height at node $x_i$, and every hat only overlaps immediate neighbors.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\phi_i(x) = \begin{cases} (x - x_{i-1}) / (x_i - x_{i-1}) & x \in [x_{i-1}, x_i] \\ (x_{i+1} - x) / (x_{i+1} - x_i) & x \in [x_i, x_{i+1}] \\ 0 & \text{otherwise} \end{cases}, \qquad \sum_{i=0}^{N} \phi_i(x) = 1$$</div>
              <p>Compact support keeps almost every pair $\phi_i, \phi_j$ disjoint, guaranteeing a sparse stiffness matrix.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\phi_i(x)$`,
            short: 'Nodal hat basis',
            desc: R`Piecewise-linear shape function peaking at $1$ on node $x_i$ and vanishing at all other nodes.`
          },
          {
            sym: R`$u_i$`,
            short: 'Nodal unknown',
            desc: R`Degree of freedom giving the exact value $u_h(x_i)$ of the discrete approximation at node $i$.`
          },
          {
            sym: R`$\delta_{ij}$`,
            short: 'Kronecker delta',
            desc: R`Equals $1$ when $i = j$ and $0$ when $i \neq j$, giving the nodal interpolation property.`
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
          </div>
          <ul class="point-list">
            <li><strong>Same space:</strong> picking both trial curves $u_h$ and test functions $v_h$ from $V_h$ turns the weak form into $\mathbf{K}\mathbf{u} = \mathbf{f}$.</li>
            <li><strong>Right-angle error:</strong> subtracting discrete and exact weak forms shows the error $e = u - u_h$ is orthogonal to all of $V_h$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$K_{ij} = a(\phi_j, \phi_i) = \int_0^L k\,\phi_j'(x)\,\phi_i'(x)\,dx, \qquad f_i = \ell(\phi_i) = \int_0^L f(x)\,\phi_i(x)\,dx$$</div>
              <p>Orthogonality $a(u - u_h, u_h) = 0$ immediately implies the Pythagorean energy identity $\|u\|_E^2 = \|u_h\|_E^2 + \|u - u_h\|_E^2$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$V_h$`,
            short: 'Finite element space',
            desc: R`Finite-dimensional subspace spanned by the nodal basis functions $\{\phi_1, \dots, \phi_n\}$.`
          },
          {
            sym: R`$\mathbf{K}, \mathbf{f}$`,
            short: 'Stiffness & load',
            desc: R`Global symmetric positive-definite stiffness matrix $K_{ij} = a(\phi_j, \phi_i)$ and load vector $f_i = \ell(\phi_i)$.`
          },
          {
            sym: R`$e(x)$`,
            short: 'Discretization error',
            desc: R`Difference $u(x) - u_h(x)$, orthogonal to every shape $v_h \in V_h$ in the bilinear form $a(\cdot, \cdot)$.`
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
            <div class="eq-math">$$\begin{gathered} x(\xi) = \frac{1 - \xi}{2}\,x_a + \frac{1 + \xi}{2}\,x_b \\[5pt] J = \frac{dx}{d\xi} = \frac{h_e}{2} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>One master template:</strong> map every physical segment $[x_a, x_b]$ onto one fixed parent interval $\xi \in [-1, 1]$.</li>
            <li><strong>Chain rule scaling:</strong> the Jacobian $J = h_e / 2$ converts lengths via $dx = J\,d\xi$ and slopes via $\frac{d}{dx} = J^{-1}\frac{d}{d\xi}$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$K^e_{ab} = \int_{x_a}^{x_b} k_e\,\frac{dN_a}{dx}\frac{dN_b}{dx}\,dx = \int_{-1}^{1} k_e\,\left(\frac{1}{J}\frac{d\hat{N}_a}{d\xi}\right)\!\left(\frac{1}{J}\frac{d\hat{N}_b}{d\xi}\right) J\,d\xi$$</div>
              <p>Writing formulas once on $[-1, 1]$ lets one uniform code routine integrate elements of any size or location.</p>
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
            sym: R`$J$`,
            short: 'Element Jacobian',
            desc: R`Derivative $dx / d\xi = h_e / 2$ measuring local stretching from reference space to physical space.`
          },
          {
            sym: R`$h_e$`,
            short: 'Element length',
            desc: R`Physical span $x_b - x_a$ of element $e$ in the mesh.`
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
            <div class="eq-math">$$\begin{gathered} \int_{-1}^{1} g(\xi)\,d\xi \approx \sum_{q=1}^{n_q} w_q\,g(\xi_q) \\[5pt] (\text{exact for } \deg \le 2n_q - 1) \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Optimal nodes:</strong> optimizing both sample points $\xi_q$ and weights $w_q$ integrates polynomials up to degree $2n_q - 1$ exactly.</li>
            <li><strong>Fast element loops:</strong> two or three Gauss evaluations compute each element matrix and load integral to machine precision.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} n_q = 1: &\quad \xi_1 = 0, \quad w_1 = 2 \\[3pt] n_q = 2: &\quad \xi_{1,2} = \pm \tfrac{1}{\sqrt{3}}, \quad w_{1,2} = 1 \\[3pt] n_q = 3: &\quad \xi = \{-\sqrt{\tfrac{3}{5}},\, 0,\, \sqrt{\tfrac{3}{5}}\}, \quad w = \{\tfrac{5}{9},\, \tfrac{8}{9},\, \tfrac{5}{9}\} \end{aligned}$$</div>
              <p>The quadrature points $\xi_q$ are the roots of the Legendre polynomial $P_{n_q}(\xi)$, and all weights are strictly positive with $\sum_q w_q = 2$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$n_q$`,
            short: 'Quadrature points',
            desc: R`Number of Gauss-Legendre sample evaluations inside the reference element $[-1, 1]$.`
          },
          {
            sym: R`$\xi_q, w_q$`,
            short: 'Gauss node & weight',
            desc: R`Optimal sample coordinate $\xi_q \in (-1, 1)$ and positive integration weight $w_q$ summing to $2$.`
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
            <div class="eq-math">$$\mathbf{K}^e = \int_{x_a}^{x_b} k_e\,\mathbf{B}^T\mathbf{B}\,dx = \frac{k_e}{h_e}\begin{bmatrix} 1 & -1 \\ -1 & 1 \end{bmatrix}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Local physics block:</strong> each element builds a small symmetric positive-semidefinite matrix linking its own nodal forces and values.</li>
            <li><strong>Free rigid mode:</strong> shifting all nodes equally causes zero gradient, so every row sums to zero ($\mathbf{K}^e \mathbf{1} = \mathbf{0}$) before pinning BCs.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{B}_{P1} = \frac{1}{h_e}\begin{bmatrix} -1 & 1 \end{bmatrix}, \qquad \mathbf{K}^e_{P2} = \frac{k_e}{3 h_e}\begin{bmatrix} 7 & -8 & 1 \\ -8 & 16 & -8 \\ 1 & -8 & 7 \end{bmatrix}$$</div>
              <p>For linear $P_1$, $\mathbf{B}$ is constant so $1$-point Gauss is exact. For quadratic $P_2$, $\mathbf{B}(\xi)$ is linear so $\mathbf{B}^T\mathbf{B}$ is quadratic and needs $2$-point Gauss.</p>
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
            desc: R`Row vector or matrix of shape-function spatial derivatives $[N_1'(x), \dots, N_{n_{\text{en}}}'(x)]$.`
          },
          {
            sym: R`$k_e$`,
            short: 'Element conductivity',
            desc: R`Material conductivity or axial stiffness constant inside element $e$.`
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
          </div>
          <ul class="point-list">
            <li><strong>Scatter and add:</strong> the connectivity table $I = \mathrm{LM}(e, a)$ maps each local node $a$ to its global index $I$ and adds entries into $\mathbf{K}$.</li>
            <li><strong>Sparse bands:</strong> shared nodes sum contributions from touching elements, keeping all non-neighbor entries strictly zero.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$a(u_h, v_h) = \sum_{e=1}^{N_e} \int_{\Omega^e} k_e\,u_h' v_h'\,dx = \sum_{e=1}^{N_e} (\mathbf{v}^e)^T \mathbf{K}^e \mathbf{u}^e = \mathbf{v}^T \mathbf{K} \mathbf{u}$$</div>
              <p>Because integrals split cleanly across elements, total virtual energy is the direct sum of local element energies.</p>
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
            desc: R`Connectivity lookup table mapping local node $a$ of element $e$ to its global equation number $I$.`
          },
          {
            sym: R`$N_e$`,
            short: 'Element count',
            desc: R`Total number of non-overlapping finite elements partitioning the domain $\Omega_h$.`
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
          </div>
          <ul class="point-list">
            <li><strong>Essential BCs:</strong> prescribed values like $u(0) = g_0$ constrain the solution directly by row-column elimination and load lifting.</li>
            <li><strong>Natural BCs:</strong> prescribed fluxes $\bar{q}$ enter the right-hand side $\mathbf{f}$ directly through the boundary term $[k u' v]_0^L$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\tilde{f}_i = f_i - K_{i, 0}\,g_0 \quad (i \ge 1), \qquad R_0 = \bigl(\mathbf{K}_{\text{raw}}\mathbf{u} - \mathbf{f}_{\text{raw}}\bigr)_0$$</div>
              <p>Eliminating fixed columns preserves symmetry of $\tilde{\mathbf{K}}$, and substituting the solved $\mathbf{u}$ back into the unreduced row recovers the exact support reaction $R_0$.</p>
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
            sym: R`$R_0$`,
            short: 'Support reaction',
            desc: R`Post-processed boundary flux force required to hold the Dirichlet pin at $u(0) = g_0$.`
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
          </div>
          <ul class="point-list">
            <li><strong>Barycentric tents:</strong> each linear basis $N_a(x, y)$ equals the opposite sub-triangle area ratio, peaking at $1$ on vertex $a$.</li>
            <li><strong>Constant gradient:</strong> because $N_a$ is a flat tilted plane, its gradient $\nabla N_a$ is constant across the entire triangle.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$K^e_{ab} = \int_{T} k_e\,\nabla N_a \cdot \nabla N_b\,dA = k_e A\,(\nabla N_a \cdot \nabla N_b)$$</div>
              <p>Since $\nabla N_a$ scales like $1 / (2A)$, sliver triangles with tiny angles inflate stiffness entries and degrade matrix conditioning.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$N_a(x, y)$`,
            short: 'Triangle shape function',
            desc: R`2D linear barycentric basis peaking at vertex $a$ and vanishing along the opposite edge $bc$.`
          },
          {
            sym: R`$A, A_a$`,
            short: 'Total & sub-triangle area',
            desc: R`Area $A$ of triangle $T$ and opposite sub-area $A_a(x, y)$ formed with interior point $(x, y)$.`
          },
          {
            sym: R`$\nabla N_a$`,
            short: 'Constant basis gradient',
            desc: R`Vector perpendicular to edge $bc$ with magnitude inversely proportional to the triangle altitude.`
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
          </div>
          <ul class="point-list">
            <li><strong>Isoparametric map:</strong> reuse the exact same quadratic shape functions to curve the element edges and interpolate the field.</li>
            <li><strong>Positivity guard:</strong> pushing a mid-side node past the quarter-point flips $\det\mathbf{J} \le 0$ and folds the element inside out.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{J} = \begin{bmatrix} \partial x/\partial \xi & \partial y/\partial \xi \\ \partial x/\partial \eta & \partial y/\partial \eta \end{bmatrix}, \qquad \nabla_{\mathbf{x}} N_a = \mathbf{J}^{-1}\,\nabla_{\boldsymbol{\xi}} N_a$$</div>
              <p>Curved $Q_8$ or $P_2$ edges capture circular arcs to $\mathcal{O}(h^3)$ geometric accuracy with far fewer elements than straight-sided meshes.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{x}(\xi, \eta)$`,
            short: 'Isoparametric map',
            desc: R`Mapping from the parent square $[-1, 1]^2$ to a curved physical element using nodal coordinates $\mathbf{x}_a$.`
          },
          {
            sym: R`$\mathbf{J}$`,
            short: '2D Jacobian matrix',
            desc: R`Local $2 \times 2$ derivative matrix transforming area elements by $dA = \det\mathbf{J}\,d\xi\,d\eta$.`
          },
          {
            sym: R`$\det\mathbf{J}$`,
            short: 'Jacobian determinant',
            desc: R`Local area scaling factor that must remain strictly positive at every quadrature point.`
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
          </div>
          <ul class="point-list">
            <li><strong>Scalar to vector:</strong> heat assigns one temperature $u$ per node; 2D elasticity assigns two displacements $(u_x, u_y)$ per node.</li>
            <li><strong>Unified engine:</strong> every triangle computes its local stiffness $\mathbf{K}^e$ and scatters into one sparse symmetric global system.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{C}_{\text{plane stress}} = \frac{E}{1 - \nu^2}\begin{bmatrix} 1 & \nu & 0 \\ \nu & 1 & 0 \\ 0 & 0 & \frac{1-\nu}{2} \end{bmatrix}, \qquad \mathbf{K}^e = t A\,\mathbf{B}^T\mathbf{C}\mathbf{B}$$</div>
              <p>For a constant-strain triangle (CST), the $3 \times 6$ strain-displacement matrix $\mathbf{B}$ is constant over the element, producing exact $6 \times 6$ element stiffness blocks.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\boldsymbol{\varepsilon}(\mathbf{u})$`,
            short: 'Linear strain tensor',
            desc: R`Symmetric displacement gradient $\frac{1}{2}(\nabla \mathbf{u} + \nabla \mathbf{u}^T)$ written in Voigt form $[\varepsilon_{xx}, \varepsilon_{yy}, \gamma_{xy}]^T$.`
          },
          {
            sym: R`$\mathbf{C}$`,
            short: 'Elasticity tensor',
            desc: R`Constitutive material matrix mapping engineering strains to stresses via Young's modulus $E$ and Poisson's ratio $\nu$.`
          },
          {
            sym: R`$\mathbf{t}$`,
            short: 'Surface traction',
            desc: R`External force per unit edge length applied along the natural boundary $\Gamma_t$.`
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
          </div>
          <ul class="point-list">
            <li><strong>Optimal projection:</strong> for symmetric coercive PDEs, Galerkin FEM achieves the lowest possible energy error over all shapes in $V_h$.</li>
            <li><strong>Interpolation bridge:</strong> because $u_h$ beats the nodal interpolant $I_h u$, simple polynomial error bounds guarantee FEM accuracy.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\|u - v_h\|_E^2 = \|(u - u_h) + (u_h - v_h)\|_E^2 = \|u - u_h\|_E^2 + \|u_h - v_h\|_E^2$$</div>
              <p>The cross term $2a(u - u_h, u_h - v_h)$ vanishes by Galerkin orthogonality. For variable conductivity $k(x)$, $u_h$ deliberately shifts off nodal values $I_h u$ to minimize total energy error.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\|\cdot\|_E$`,
            short: 'Energy norm',
            desc: R`Induced norm $\sqrt{a(w, w)} = \left(\int_\Omega k\,|\nabla w|^2\,d\Omega\right)^{1/2}$ measuring gradient error.`
          },
          {
            sym: R`$I_h u$`,
            short: 'Nodal interpolant',
            desc: R`Piecewise polynomial in $V_h$ forced to match the exact function values $u(x_i)$ at every mesh node.`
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
            <div class="eq-math">$$\begin{gathered} \|u - u_h\|_{H^1} \le C\,h^{\min(p,\, s)}\,\|u\|_{H^{s+1}} \\[5pt] \|u - u_h\|_{L^2} \le C\,h^{p+1} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>h-refinement:</strong> shrinking mesh spacing $h$ reduces error algebraically at slope $p$ in energy and $p + 1$ in $L^2$.</li>
            <li><strong>p-refinement:</strong> raising degree $p$ converges exponentially on smooth fields; re-entrant corners cap the algebraic rate at $s$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u(r) \sim r^{2/3} \implies s = \frac{2}{3}, \qquad \|u - u_h\|_{H^1} \sim N_{\text{dof}}^{-\alpha}$$</div>
              <p>Aubin-Nitsche duality adds one extra order in $L^2$ on smooth convex domains. Near sharp re-entrant corners, combining small graded elements with high degree ($hp$-FEM) restores exponential convergence.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$p$`,
            short: 'Polynomial degree',
            desc: R`Order of the local basis polynomials inside each finite element ($p = 1$ linear, $p = 2$ quadratic).`
          },
          {
            sym: R`$s$`,
            short: 'Solution regularity',
            desc: R`Smoothness index of the true PDE solution; equals $2/3$ near a $270^\circ$ L-shaped re-entrant corner.`
          },
          {
            sym: R`$N_{\text{dof}}$`,
            short: 'Degrees of freedom',
            desc: R`Total number of free nodal or modal unknowns solved in the discrete global system.`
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
        sym: R`$\Omega, \Omega_h$`,
        short: 'True & discrete domain',
        desc: R`Continuous physical geometry $\Omega$ and its triangulated mesh approximation $\Omega_h$.`,
        part: 'The Problem'
      },
      {
        sym: R`$E_{\Omega}$`,
        short: 'Boundary area error',
        desc: R`Relative geometric area mismatch $\big||\Omega_h| - |\Omega|\big| / |\Omega|$ on curved geometries.`,
        part: 'The Problem'
      },
      {
        sym: R`$\sigma_{\theta\theta}$`,
        short: 'Hoop stress',
        desc: R`Circumferential stress concentration around a circular cutout, peaking at $3\sigma_0$.`,
        part: 'The Problem'
      },
      {
        sym: R`$R(x), v(x)$`,
        short: 'Residual & test function',
        desc: R`Strong PDE residual $R = -u'' - f$ weighted against admissible test functions $v \in V$.`,
        part: 'Part I · Weak Form'
      },
      {
        sym: R`$H^1(\Omega), a(u,v)$`,
        short: 'Energy space & form',
        desc: R`Sobolev space of finite-slope fields and symmetric bilinear energy form $\int_\Omega k\,\nabla u \cdot \nabla v\,d\Omega$.`,
        part: 'Part I · Weak Form'
      },
      {
        sym: R`$\phi_i(x), \delta_{ij}$`,
        short: 'Hat basis & Kronecker delta',
        desc: R`Piecewise-linear nodal basis functions satisfying $\phi_i(x_j) = \delta_{ij}$ and $\sum_i \phi_i(x) = 1$.`,
        part: 'Part I · Weak Form'
      },
      {
        sym: R`$V_h, \mathbf{K}, \mathbf{f}$`,
        short: 'FEM space & linear system',
        desc: R`Discrete basis subspace $V_h$ producing global stiffness $\mathbf{K}\mathbf{u} = \mathbf{f}$ with $a(u - u_h, v_h) = 0$.`,
        part: 'Part I · Weak Form'
      },
      {
        sym: R`$\xi, J, h_e$`,
        short: 'Reference map & Jacobian',
        desc: R`Parent coordinate $\xi \in [-1, 1]$, physical length $h_e$, and Jacobian $J = dx/d\xi = h_e/2$.`,
        part: 'Part II · Assembly'
      },
      {
        sym: R`$n_q, \xi_q, w_q$`,
        short: 'Gauss quadrature rule',
        desc: R`Optimal sample points and weights integrating polynomials of degree $\le 2n_q - 1$ exactly.`,
        part: 'Part II · Assembly'
      },
      {
        sym: R`$\mathbf{K}^e, \mathbf{B}$`,
        short: 'Element stiffness & gradient',
        desc: R`Local element matrix $\mathbf{K}^e = \int k_e \mathbf{B}^T\mathbf{B}\,dx$ built from shape derivatives $\mathbf{B}$.`,
        part: 'Part II · Assembly'
      },
      {
        sym: R`$\mathbf{A}, \mathrm{LM}(e, a)$`,
        short: 'Assembly & connectivity',
        desc: R`Direct stiffness scatter-add operator mapping local nodes $(e, a)$ into global DOFs $I$.`,
        part: 'Part II · Assembly'
      },
      {
        sym: R`$g_0, \bar{q}, R_0$`,
        short: 'Dirichlet, Neumann & reaction',
        desc: R`Essential boundary value $g_0$, natural boundary flux $\bar{q}$, and support reaction force $R_0$.`,
        part: 'Part II · Assembly'
      },
      {
        sym: R`$N_a(x,y), \nabla N_a$`,
        short: '2D barycentric basis',
        desc: R`Linear triangle area-ratio tent function and its constant element gradient vector.`,
        part: 'Part III · 2D & Theory'
      },
      {
        sym: R`$\mathbf{x}(\xi,\eta), \det\mathbf{J}$`,
        short: 'Isoparametric map & det(J)',
        desc: R`Curved quadratic coordinate transformation requiring positive area scaling $\det\mathbf{J} \gt 0$.`,
        part: 'Part III · 2D & Theory'
      },
      {
        sym: R`$\boldsymbol{\varepsilon}, \mathbf{C}, \mathbf{t}$`,
        short: 'Strain, elasticity & traction',
        desc: R`Plane-stress Voigt strain vector, constitutive stiffness matrix, and boundary traction vector.`,
        part: 'Part III · 2D & Theory'
      },
      {
        sym: R`$\|\cdot\|_E, I_h u$`,
        short: 'Energy norm & interpolant',
        desc: R`Bilinear energy norm minimized by Galerkin $u_h$ relative to the nodal interpolant $I_h u$.`,
        part: 'Part III · 2D & Theory'
      },
      {
        sym: R`$p, s, N_{\text{dof}}$`,
        short: 'Degree, regularity & DOFs',
        desc: R`Polynomial order $p$, Sobolev smoothness $s$, and total unknown count governing $h$- and $p$-convergence.`,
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
        citation: 'G. Strang & G. J. Fix, Prentice-Hall (1973; 2nd ed., Wellesley-Cambridge Press, 2008).',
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
