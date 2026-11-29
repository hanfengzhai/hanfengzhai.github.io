(function () {
  'use strict';

  const R = String.raw;
  const ME335 = (window.ME335 = window.ME335 || {});

  ME335.DECK_DATA = {
    meta: {
      title: 'Finite Element Analysis',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      term: 'Winter 2025',
      exploreUrl: 'https://explorecourses.stanford.edu/search?q=ME335A&view=catalog&filter-coursestatus-Active=on&academicYear=20242025',
      webSlidesUrl: 'https://hanfengzhai.com/file/teaching/intros/me335/',
      pdfUrl: 'https://hanfengzhai.com/file/teaching/intros/ME335_Intro.pdf',
      notesUrl: 'https://hanfengzhai.com/file/teaching/notes/FEA_notes.pdf',
      probSessAllUrl: 'https://hanfengzhai.com/file/teaching/notes/ProbSess_FEA.pdf',
      summaryPdfUrl: 'https://hanfengzhai.com/file/teaching/fea/FEARev.pdf',
      nonlinNotesUrl: 'https://hanfengzhai.com/file/teaching/notes/NonlinFEA_note.pdf',
      firedrakeUrl: 'https://hanfengzhai.com/file/teaching/fea/Firedrake_tutorial.pdf',
      fenicsUrl: 'https://hanfengzhai.com/file/teaching/fea/FEniCS_tutorial.pdf',
      siteHomeUrl: 'https://hanfengzhai.com/note'
    },

    parts: {
      intro: { label: 'Overview', shortLabel: 'Intro' },
      'part-1': { label: 'Part I · Variational & 1D', shortLabel: 'Part I · Variational' },
      'part-2': { label: 'Part II · 2D/3D & Solvers', shortLabel: 'Part II · Elements' },
      'part-3': { label: 'Part III · Math Theory', shortLabel: 'Part III · Theory' },
      synthesis: { label: 'Workflow & Synthesis', shortLabel: 'Synthesis' }
    },

    slides: [
      // 01. Hero
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-fem-mesh',
        title: 'Finite Element Analysis',
        plainTitle: 'Finite Element Analysis',
        subtitle: 'A clean visual tour of Stanford ME 335A: turning physics into meshes, matrices, and accurate solutions.',
        overviewHint: 'Title & Live FEM Mesh',
        symbols: []
      },

      // 02. Course at a glance
      {
        id: 'glance',
        partId: 'intro',
        layout: 'bento',
        labId: 'domain-dimensions',
        title: 'The problem & course at a glance',
        plainTitle: 'The problem & course at a glance',
        lead: 'How do we solve heat and solid mechanics PDEs accurately on curved 2D and 3D engineering shapes?',
        overviewHint: 'Course Scope & Study Guide',
        contentHtml: R`
          <article class="bento-card">
            <div class="bento-card-kicker">Course</div>
            <h3 class="bento-card-title">Stanford ME 335A</h3>
            <p class="bento-card-body">Intro to Finite Elements (<a href="https://explorecourses.stanford.edu/search?q=ME335A&amp;view=catalog&amp;filter-coursestatus-Active=on&amp;academicYear=20242025" target="_blank" rel="noopener">ExploreCourses ↗</a>) for heat and solids.</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">Three Parts</div>
            <h3 class="bento-card-title">Idea to Code</h3>
            <p class="bento-card-body">Weak forms $\to$ 2D/3D meshes $\to$ accuracy guarantees.</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">Tools &amp; Text</div>
            <h3 class="bento-card-title">MATLAB &amp; Python</h3>
            <p class="bento-card-body">Hand assembly in MATLAB, Firedrake/FEniCS; Hughes (2000).</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">Notes</div>
            <h3 class="bento-card-title">Study Links</h3>
            <p class="bento-card-body"><a href="https://hanfengzhai.com/file/teaching/notes/FEA_notes.pdf" target="_blank" rel="noopener">Notes ↗</a> · <a href="https://hanfengzhai.com/file/teaching/notes/ProbSess_FEA.pdf" target="_blank" rel="noopener">PS 1–9 ↗</a> · <a href="https://hanfengzhai.com/file/teaching/fea/FEARev.pdf" target="_blank" rel="noopener">Review ↗</a></p>
          </article>
        `,
        symbols: [
          { sym: R`$\Omega, \Omega_e$`, short: 'Domain & element', desc: R`Continuous physical domain $\Omega$ partitioned into non-overlapping finite elements $\Omega_e$ (or $K_e$).` },
          { sym: R`$\Gamma_D, \Gamma_N$`, short: 'Boundary partition', desc: R`Disjoint Dirichlet ($\Gamma_D$, or $\Gamma_g$) and Neumann ($\Gamma_N$, or $\Gamma_h$) subsets of $\partial\Omega$.` },
          { sym: R`$a(u,v)$`, short: 'Bilinear form', desc: R`Energy bilinear form in the weak formulation $a(u,v) = \ell(v)$ (trial $u$, test $v$).` },
          { sym: R`$\mathrm{LG}(a,e)$`, short: 'Connectivity map', desc: R`Local-to-global DOF table mapping local shape function $a$ on element $e$ to global DOF $A$.` }
        ]
      },

      // 03. Three-part course structure
      {
        id: 'structure',
        partId: 'intro',
        layout: 'flow',
        labId: 'fem-pipeline',
        title: 'Three-part course structure',
        plainTitle: 'Three-part course structure',
        overviewHint: 'Variational → Elements → Theory',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Pipeline</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">BVP $\to$ $a(u,v)=\ell(v)$ $\to$ $\mathbf{K}\mathbf{U}=\mathbf{F}$ $\to$ $\mathcal{O}(h^p)$</span>
            </div>
          </div>
          <div class="mini-stat-grid">
            <div class="mini-stat part-part-1">
              <strong class="mini-stat-val">I. Core Idea &amp; 1D</strong>
              <span class="mini-stat-label">Weak forms, hat shapes, beams.</span>
            </div>
            <div class="mini-stat part-part-2">
              <strong class="mini-stat-val">II. 2D/3D Meshes</strong>
              <span class="mini-stat-label">Triangles, Gauss rules, solids, code.</span>
            </div>
            <div class="mini-stat part-part-3">
              <strong class="mini-stat-val">III. Accuracy</strong>
              <span class="mini-stat-label">Energy norms and convergence rates.</span>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$\mathcal{S}, \mathcal{V}$`, short: 'Trial & test spaces', desc: R`Affine trial space $\mathcal{S}$ satisfying $u|_{\Gamma_D}=u_D$ and linear test space $\mathcal{V}$ with $v|_{\Gamma_D}=0$.` },
          { sym: R`$\mathbf{K}\mathbf{U}=\mathbf{F}$`, short: 'Discrete system', desc: R`Assembled global linear system solved for nodal degrees of freedom $\mathbf{U}$.` },
          { sym: R`$\alpha, M$`, short: 'Coercivity & continuity', desc: R`Coercivity lower bound $\alpha \gt 0$ and continuity upper bound $M$ governing Lax-Milgram well-posedness.` },
          { sym: R`$\mathcal{O}(h^p)$`, short: 'Convergence rate', desc: R`Asymptotic error decay with mesh size $h$ ($p=k$ in $H^1$, $p=k+1$ in $L^2$ for smooth $u$).` }
        ]
      },

      // 04. Course outline
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Course outline',
        plainTitle: 'Outline',
        lead: 'Eight visual modules from weak forms to 2D meshes, elasticity, and accuracy.',
        overviewHint: '8 Course Modules',
        outlineItems: [
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Weak forms & energy',
            summary: R`How averaging PDEs softens corners and handles boundary loads naturally.`,
            targetId: 'strong-to-weak'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: '1D shapes, assembly & beams',
            summary: R`Hat functions, flow wiggles, building global matrices, and smooth beam bending.`,
            targetId: 'galerkin-1d'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Elements & Gauss integration',
            summary: R`Curved triangles/quads mapped to simple reference shapes and integrated fast.`,
            targetId: 'element-families'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: '2D triangle assembly & heat fin',
            summary: R`Stitching 2D triangles together and solving a 4-material heat fin.`,
            targetId: 'assembly-2d-p1'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Elasticity & locking',
            summary: R`Extending scalar heat FEM to 2D/3D solids and fixing rubber-like locking.`,
            targetId: 'elasticity-locking'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Constraints & modern code',
            summary: R`Penalties vs. Lagrange multipliers, plus writing weak forms in Firedrake/FEniCS.`,
            targetId: 'constraints-solvers'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Accuracy & convergence',
            summary: R`Measuring value and slope error, near-best guarantees, and corner singularities.`,
            targetId: 'sobolev-norms'
          },
          {
            partId: 'synthesis',
            partTag: 'Synthesis',
            title: 'Workflow & study map',
            summary: '7-step FEA checklist, clickable Problem Sessions 1–9 atlas, and references.',
            targetId: 'workflow'
          }
        ],
        symbols: []
      },

      // 05. Strong form, residuals, and weak form
      {
        id: 'strong-to-weak',
        partId: 'part-1',
        layout: 'split',
        labId: 'weighted-residuals',
        title: 'Strong form, residuals, and weak form',
        plainTitle: 'Strong form, residuals, and weak form',
        lectureBadges: ['FEARev §2 · PS1 · Variational Form'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Weak Form</div>
            <div>$$a(u, v) = \ell(v) \qquad \forall v \in \mathcal{V}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Big idea:</strong> average the PDE against smooth test shapes $v$ over the domain.</li>
            <li><strong>Why it helps:</strong> integration by parts softens sharp corners and adds boundary fluxes automatically.</li>
          </ul>
          <details class="math-drawer">
            <summary>Explicit Poisson Weak Form &amp; PS1 Example</summary>
            <div class="math-drawer-body">
              <div>$$-\Delta u = f \;\Longrightarrow\; \int_\Omega \nabla u \cdot \nabla v\,\mathrm{d}\Omega = \int_\Omega f v\,\mathrm{d}\Omega + \int_{\Gamma_N} t_N v\,\mathrm{d}s$$</div>
              <p>For $u'''=f$ with $u(a)=1$, $u'(b)=2$, and $u''(a)=3$, one integration by parts gives $-\int_a^b u'' v'\,\mathrm{d}x = \int_a^b f v\,\mathrm{d}x + 3v(a)$ with $v(b)=0$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$R_\Omega$`, short: 'Strong residual', desc: R`Pointwise PDE residual $R_\Omega = \mathcal{L}\hat{u} - f$ left by an approximate trial function $\hat{u}$.` },
          { sym: R`$u, v$`, short: 'Trial & test fields', desc: R`Unknown trial solution $u \in \mathcal{S}$ and arbitrary admissible weighting function $v \in \mathcal{V}$.` },
          { sym: R`$a(u,v)$`, short: 'Bilinear form', desc: R`Linear operator in both arguments encoding internal diffusion, advection, or stiffness energy.` },
          { sym: R`$\ell(v)$`, short: 'Linear functional', desc: R`Load functional combining body source $f$ and natural boundary flux $t_N$ (also written $L(v)$).` },
          { sym: R`$t_N$`, short: 'Neumann flux', desc: R`Prescribed boundary flux $k\nabla u\cdot\mathbf{n} = t_N$ on $\Gamma_N$ (also written $h$ on $\Gamma_h$).` }
        ]
      },

      // 06. Function spaces and calculus of variations
      {
        id: 'spaces-variations',
        partId: 'part-1',
        layout: 'split',
        labId: 'spaces-nitsche',
        title: 'Function spaces and calculus of variations',
        plainTitle: 'Function spaces and calculus of variations',
        lectureBadges: ['PS2 · Vector Spaces, Euler-Lagrange, Ex. 2.20'],
        contentHtml: R`
          <div class="content-tabs">
            <div class="content-tab-bar" role="tablist">
              <button type="button" class="content-tab-btn is-active" data-content-tab="spaces" role="tab" aria-selected="true">Spaces &amp; Variations</button>
              <button type="button" class="content-tab-btn" data-content-tab="nitsche" role="tab" aria-selected="false">PS2 Ex. 2.20 · Nitsche</button>
            </div>
            <div class="content-tab-panel is-active" data-content-panel="spaces">
              <div class="eq-card is-accent">
                <div class="eq-card-label">Boundary Shift &amp; Energy Minimum</div>
                <div>$$\mathcal{S} = \bar{u} + \mathcal{V}, \qquad \delta P(u) = 0$$</div>
              </div>
              <ul class="point-list">
                <li><strong>Shift by $\bar{u}$:</strong> match fixed boundary values once so test shapes $v$ vanish on $\Gamma_D$.</li>
                <li><strong>Minimum energy:</strong> the weak solution is the shape minimizing total potential energy $P$.</li>
              </ul>
            </div>
            <div class="content-tab-panel" data-content-panel="nitsche">
              <div class="eq-card is-accent">
                <div class="eq-card-label">Nitsche Weak Boundary Method</div>
                <div>$$\int_0^L u'v'\,\mathrm{d}x + u'(0)v(0) + u(0)v'(0) + \mu u(0)v(0) = \text{RHS}$$</div>
              </div>
              <ul class="point-list">
                <li><strong>Weak enforcement:</strong> enforces fixed edge values inside the integral without adding extra unknowns.</li>
              </ul>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$\mathcal{S}, \bar{u}$`, short: 'Affine space & lift', desc: R`Affine trial set $\mathcal{S} = \bar{u} + \mathcal{V}$ shifted from linear subspace $\mathcal{V}$ by a lifting function $\bar{u}$.` },
          { sym: R`$\mathcal{V}, \mathcal{V}_h$`, short: 'Test subspace', desc: R`Linear vector space of homogeneous test functions ($v|_{\Gamma_D} = 0$) and its finite-dimensional subspace $\mathcal{V}_h$.` },
          { sym: R`$\delta P$`, short: 'First variation', desc: R`Directional Gateaux derivative $\left.\frac{\mathrm{d}}{\mathrm{d}\epsilon}P(u+\epsilon v)\right|_{\epsilon=0} = 0$ yielding Euler-Lagrange equations.` },
          { sym: R`$\mu$`, short: 'Nitsche parameter', desc: R`Boundary stabilization constant in Nitsche's symmetric weak Dirichlet formulation (must exceed trace inverse threshold).` },
          { sym: R`$g_0, d_L$`, short: 'Ex. 2.20 boundary data', desc: R`Prescribed Dirichlet value $u(0)=g_0$ and right-end Neumann slope $u'(L)=d_L$ in PS2 Ex. 2.20.` }
        ]
      },

      // 07. 1D Galerkin and advection-diffusion
      {
        id: 'galerkin-1d',
        partId: 'part-1',
        layout: 'split',
        labId: 'advection-diffusion-1d',
        title: '1D Galerkin and advection-diffusion',
        plainTitle: '1D Galerkin and advection-diffusion',
        lectureBadges: ['PS3 · Hat Basis & Non-Symmetric Stiffness'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Flow vs. Diffusion Ratio</div>
            <div>$$-D u'' + \mu u' = f, \qquad \mathrm{Pe}_h = \frac{\mu \Delta x}{2D}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Hat functions:</strong> each tent overlaps only its neighbors, keeping $\mathbf{K}$ sparse and tridiagonal.</li>
            <li><strong>Wiggles ($\mathrm{Pe}_h \gt 1$):</strong> fast flow on coarse meshes oscillates; refine or add upwinding.</li>
          </ul>
          <details class="math-drawer">
            <summary>PS3 Exact Layer &amp; N = 3 Matrix K</summary>
            <div class="math-drawer-body">
              <div>$$u(x) = \frac{1}{\mu}\!\left(x - \frac{1 - e^{(\mu/D)x}}{1 - e^{\mu/D}}\right)$$</div>
              <div>$$\mathbf{K} = \begin{bmatrix} 2D/\Delta x & \mu/2 - D/\Delta x \\ -\mu/2 - D/\Delta x & 2D/\Delta x \end{bmatrix}$$</div>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$N_a(x)$`, short: 'Hat shape function', desc: R`Global piecewise-linear $C^0$ basis function satisfying $N_a(x_b) = \delta_{ab}$ with local support $[x_{a-1}, x_{a+1}]$.` },
          { sym: R`$D, \mu$`, short: 'Diffusion & advection', desc: R`Diffusivity $D \gt 0$ and convective velocity $\mu$ in 1D advection-diffusion (PS3).` },
          { sym: R`$K_{ab}$`, short: 'Stiffness entry', desc: R`Global matrix entry $K_{ab} = a(N_b, N_a)$ with trial function $N_b$ in the first slot and test $N_a$ in the second.` },
          { sym: R`$\mathrm{Pe}_h$`, short: 'Element Péclet number', desc: R`Dimensionless mesh convection ratio $\mathrm{Pe}_h = \mu\Delta x / (2D)$; $\mathrm{Pe}_h \gt 1$ triggers Galerkin oscillations.` },
          { sym: R`$\text{SUPG}$`, short: 'Upwind stabilization', desc: R`Streamline-Upwind Petrov-Galerkin method adding consistent streamline diffusion to suppress oscillations.` }
        ]
      },

      // 08. Local-to-global map (LG) and assembly
      {
        id: 'lg-assembly',
        partId: 'part-1',
        layout: 'split',
        labId: 'lg-assembly-lab',
        title: 'Local-to-global map (LG) and assembly',
        plainTitle: 'Local-to-global map (LG) and assembly',
        lectureBadges: ['PS4 · LG(a,e), Ex. 3.11 P2 & Scatter'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Element-by-Element Assembly</div>
            <div>$$\mathbf{K} = \sum_{e=1}^{n_{\mathrm{el}}} \mathbf{L}_e^\top \mathbf{k}^e \mathbf{L}_e, \qquad K_{\mathrm{LG}(a,e),\,\mathrm{LG}(b,e)} \mathrel{+}= k_{ab}^e$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Local to global:</strong> compute each tiny element matrix $\mathbf{k}^e$, then add it into global $\mathbf{K}$.</li>
            <li><strong><code>LG(a, e)</code> map:</strong> lookup table telling every local node its global index.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathrm{LG}(a,e)$`, short: 'Local-to-global map', desc: R`Connectivity array returning the global DOF number $A$ of local shape function $a$ on element $e$.` },
          { sym: R`$N_a^e, N_A$`, short: 'Local & global basis', desc: R`Element-restricted shape function $N_a^e$ stitched across shared nodes into global basis $N_A$.` },
          { sym: R`$\mathbf{k}^e, \mathbf{L}_e$`, short: 'Element matrix & gather', desc: R`Local element stiffness $\mathbf{k}^e$ and boolean gather/scatter operator $\mathbf{L}_e$ assembling $\mathbf{K}$.` },
          { sym: R`$T_h^g$`, short: 'Discrete Dirichlet lift', desc: R`Known discrete boundary function matching prescribed nodal values on $\Gamma_D$.` }
        ]
      },

      // 09. C1 Hermite elements and beams
      {
        id: 'hermite-beam',
        partId: 'part-1',
        layout: 'split',
        labId: 'hermite-beam-lab',
        title: R`$C^1$ Hermite elements and beams`,
        plainTitle: 'C1 Hermite elements and beams',
        lectureBadges: ['PS5 · Eqns. 4.29, Ex. 4.8 & Euler-Bernoulli'],
        contentHtml: R`
          <div class="content-tabs">
            <div class="content-tab-bar" role="tablist">
              <button type="button" class="content-tab-btn is-active" data-content-tab="beam" role="tab" aria-selected="true">C¹ Beam &amp; Basis</button>
              <button type="button" class="content-tab-btn" data-content-tab="matrices" role="tab" aria-selected="false">4×4 kᵉ &amp; fᵉ Matrices</button>
            </div>
            <div class="content-tab-panel is-active" data-content-panel="beam">
              <div class="eq-card is-accent">
                <div class="eq-card-label">Beam Bending Weak Form</div>
                <div>$$\int_0^1 u_h''\, EI\, v_h''\,\mathrm{d}x = \int_0^1 f v_h\,\mathrm{d}x$$</div>
              </div>
              <ul class="point-list">
                <li><strong>Smooth bending:</strong> beam curvature needs both height $u$ and slope $\theta = u'$ continuous across nodes.</li>
                <li><strong>Cubic shapes:</strong> matching position and slope at both ends tracks smooth deflections accurately.</li>
              </ul>
            </div>
            <div class="content-tab-panel" data-content-panel="matrices">
              <div class="eq-card">
                <div class="eq-card-label">Element Stiffness Matrix $\mathbf{k}^e$</div>
                <div>$$\mathbf{k}^e = \frac{EI}{l_e^3}\begin{bmatrix} 12 & 6l_e & -12 & 6l_e \\ 6l_e & 4l_e^2 & -6l_e & 2l_e^2 \\ -12 & -6l_e & 12 & -6l_e \\ 6l_e & 2l_e^2 & -6l_e & 4l_e^2 \end{bmatrix}$$</div>
              </div>
              <div class="eq-card is-accent">
                <div class="eq-card-label">Consistent Load $\mathbf{f}^e$ &amp; Right-Node Basis</div>
                <div>$$\mathbf{f}^e = f\begin{bmatrix} l_e/2 \\ l_e^2/12 \\ l_e/2 \\ -l_e^2/12 \end{bmatrix}, \qquad \begin{aligned} N_3^e &= \xi^2(3-2\xi) \\ N_4^e &= l_e\xi^2(\xi-1) \end{aligned}$$</div>
              </div>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$EI$`, short: 'Flexural rigidity', desc: R`Product of Young's modulus $E$ and cross-sectional moment of inertia $I$ resisting bending.` },
          { sym: R`$u_A, \theta_A$`, short: 'Deflection & slope', desc: R`Two Hermite DOFs at each beam node: transverse displacement $u_A$ and rotation $\theta_A = u'(x_A)$.` },
          { sym: R`$N_1^e..N_4^e$`, short: 'Cubic Hermite basis', desc: R`Four local cubic polynomials on $\xi \in [0,1]$ interpolating nodal values and slopes ($C^1$ continuous).` },
          { sym: R`$H^2(\Omega)$`, short: '2nd-order Sobolev space', desc: R`Function space with square-integrable second weak derivatives required for fourth-order bending.` }
        ]
      },

      // 10. Essential vs. natural boundary conditions
      {
        id: 'bcs-essential-natural',
        partId: 'part-1',
        layout: 'compare',
        labId: 'bc-methods-compare',
        title: 'Essential vs. natural boundary conditions',
        plainTitle: 'Essential vs. natural boundary conditions',
        lectureBadges: ['PS1-PS2 · FEA Notes · Dirichlet Enforcement'],
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Boundary Partition $\partial\Omega = \Gamma_D \cup \Gamma_N$ ($\Gamma_g \cup \Gamma_h$)</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">$\Gamma_D \cap \Gamma_N = \emptyset,$</span>
              <span class="eq-token">$u = u_D \text{ on } \Gamma_D,$</span>
              <span class="eq-token">$k\nabla u\cdot\mathbf{n} = t_N \text{ on } \Gamma_N$</span>
            </div>
          </div>
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">Fixed Value on $\Gamma_D$</div>
              <h3>Essential BCs</h3>
              <p>Locks the temperature or position $u$ directly at the edge.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">Fixed Flux on $\Gamma_N$</div>
              <h3>Natural BCs</h3>
              <p>Sets heat flux or force; integration by parts adds it automatically.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\Gamma_D, \Gamma_g$`, short: 'Dirichlet boundary', desc: R`Essential boundary subset where primary field $u = u_D$ (or $g$) is prescribed.` },
          { sym: R`$\Gamma_N, \Gamma_h$`, short: 'Neumann boundary', desc: R`Natural boundary subset where normal flux $k\nabla u\cdot\mathbf{n} = t_N$ (or $h$) enters $\ell(v)$.` },
          { sym: R`$\beta$`, short: 'Penalty weight', desc: R`Large diagonal weight $\beta \gg 1$ enforcing $u(0)\approx g_0$ with $\mathcal{O}(\beta^{-1})$ error and $\mathcal{O}(\beta)$ conditioning.` },
          { sym: R`$\lambda$`, short: 'Lagrange multiplier', desc: R`Extra unknown enforcing $\mathbf{C}\mathbf{U}=\mathbf{g}$ exactly via an indefinite saddle-point system; equals reaction flux.` }
        ]
      },

      // 11. Standard elements and isoparametric maps
      {
        id: 'element-families',
        partId: 'part-2',
        layout: 'lab-wide',
        labId: 'isoparametric-gallery',
        title: 'Standard elements and isoparametric maps',
        plainTitle: 'Standard elements and isoparametric maps',
        lectureBadges: ['Hughes Ch. 3 · Standard Elements · P1/P2/Q4'],
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Isoparametric Map</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">$\mathbf{x}(\boldsymbol{\xi}) = \sum_a \mathbf{X}_a N_a(\boldsymbol{\xi}),$</span>
              <span class="eq-token">$\nabla_{\mathbf{x}} N_a = \mathbf{J}^{-\top}\nabla_{\boldsymbol{\xi}} N_a,$</span>
              <span class="eq-token">$\mathrm{d}\Omega = |\det\mathbf{J}|\,\mathrm{d}\boldsymbol{\xi}$</span>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$\hat{\Omega}, \boldsymbol{\xi}$`, short: 'Reference element', desc: R`Parent reference cell ($\xi,\eta \in [-1,1]$ or unit triangle) where standard shape functions $N_a(\boldsymbol{\xi})$ are defined.` },
          { sym: R`$\mathbf{J}$`, short: 'Jacobian matrix', desc: R`Geometric mapping Jacobian $J_{ij} = \partial x_i / \partial \xi_j$ transforming parent gradients and area elements.` },
          { sym: R`$\det\mathbf{J}$`, short: 'Mapping determinant', desc: R`Local area or volume stretch factor; must stay strictly positive ($\det\mathbf{J} \gt 0$) to avoid element inversion.` },
          { sym: R`$P_1, P_2, Q_4$`, short: 'Element families', desc: R`Linear triangle ($P_1$, 3 nodes), quadratic triangle ($P_2$, 6 nodes), and bilinear quad ($Q_4$, 4 nodes).` }
        ]
      },

      // 12. Gauss-Legendre quadrature and integration
      {
        id: 'gauss-quadrature',
        partId: 'part-2',
        layout: 'split',
        labId: 'gauss-quadrature-lab',
        title: 'Gauss-Legendre quadrature and integration',
        plainTitle: 'Gauss-Legendre quadrature and integration',
        lectureBadges: ['Hughes Ch. 3-4 · Quadrature & Reduced Integration'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Gauss Integration</div>
            <div>$$\int_{-1}^{1} g(\xi)\,\mathrm{d}\xi \approx \sum_{q=1}^{Q} w_q\, g(\xi_q)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Smart points:</strong> $Q$ special sample points integrate polynomials up to degree $2Q-1$ exactly.</li>
            <li><strong>Too few points:</strong> 1 point on a quad misses checkerboard bending ("hourglassing").</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\xi_q, w_q$`, short: 'Gauss nodes & weights', desc: R`Quadrature sample locations $\xi_q \in (-1,1)$ and positive weights $w_q$ on the reference domain.` },
          { sym: R`$Q, 2Q-1$`, short: 'Exactness order', desc: R`Number of 1D Gauss points $Q$ integrating polynomials up to degree $2Q-1$ exactly.` },
          { sym: R`$\nabla_{\mathbf{x}} N_a$`, short: 'Physical gradient', desc: R`Spatial shape-function gradient $\mathbf{J}^{-\top}\nabla_{\boldsymbol{\xi}}N_a$ evaluated at each quadrature point.` }
        ]
      },

      // 13. 2D assembly with P1 triangles
      {
        id: 'assembly-2d-p1',
        partId: 'part-2',
        layout: 'split',
        labId: 'assembly-2d-lab',
        title: '2D assembly with P1 triangles',
        plainTitle: '2D assembly with P1 triangles',
        lectureBadges: ['PS6 · 2D Advection-Diffusion · LG & Reduced LGe'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">2D Triangle Integral</div>
            <div>$$k_{ab}^e = \int_{\Omega_e} k\,\nabla N_b^e \cdot \nabla N_a^e\,\mathrm{d}\Omega$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Flat triangles:</strong> linear triangles have constant slope inside, making area integrals simple.</li>
            <li><strong>Local sparsity:</strong> two nodes couple in $\mathbf{K}$ only when they share a triangle.</li>
          </ul>
          <details class="math-drawer">
            <summary>PS6 Full 3×4 LG &amp; Reduced LG<sup>e</sup> Matrices</summary>
            <div class="math-drawer-body">
              <div>$$\mathrm{LG} = \begin{bmatrix} 1 & 2 & 4 & 4 \\ 3 & 3 & 3 & 5 \\ 2 & 4 & 5 & 6 \end{bmatrix}, \qquad \mathrm{LG}^e = \begin{bmatrix} 0 & 0 & 2 & 2 \\ 1 & 1 & 1 & 0 \\ 0 & 2 & 0 & 0 \end{bmatrix}$$</div>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\mathrm{LV}$`, short: 'Local-to-vertex map', desc: R`Counter-clockwise vertex ordering per triangle ensuring positive signed area $A \gt 0$.` },
          { sym: R`$\mathrm{LG}^e$`, short: 'Reduced connectivity', desc: R`Free-DOF connectivity table mapping Dirichlet nodes to 0 and interior unknowns to $\{1,\dots,n_{\mathrm{free}}\}$.` },
          { sym: R`$T_{,i}, v_i$`, short: 'Gradient & velocity', desc: R`Spatial temperature gradient $\partial T/\partial x_i$ and 2D advection velocity components $v_i$.` },
          { sym: R`$g_b^e$`, short: 'Element Dirichlet data', desc: R`Prescribed boundary temperatures at element nodes lifted into the element RHS $\ell_a^e$.` }
        ]
      },

      // 14. Capstone: 2D heterogeneous heat transfer
      {
        id: 'heat-fin-2d',
        partId: 'part-2',
        layout: 'split',
        labId: 'heat-fin-solver',
        title: 'Capstone: 2D heterogeneous heat transfer',
        plainTitle: 'Capstone: 2D heterogeneous heat transfer',
        lectureBadges: ['PS9 Final Review · 4-Triangle Fin · P1 & P2'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">4-Triangle Heat Fin</div>
            <div>$$-\nabla\cdot\bigl(k^e\nabla T\bigr) = 0 \;\Longrightarrow\; u_5 = \frac{675}{13} \approx 51.9^\circ\mathrm{C}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Mixed materials:</strong> each triangle carries its own conductivity $k^e$; only Node 5 is free.</li>
            <li><strong>Quick check:</strong> stiffness rows sum to zero so constant temperature gives zero heat flow.</li>
          </ul>
          <details class="math-drawer">
            <summary>Closed-Form P1 Basis N<sub>1</sub><sup>e</sup>(x<sub>1</sub>, x<sub>2</sub>)</summary>
            <div class="math-drawer-body">
              <div>$$N_1^e(x_1, x_2) = \frac{-(X_2^3 - X_2^2)(x_1 - X_1^2) + (X_1^3 - X_1^2)(x_2 - X_2^2)}{2A}$$</div>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$k^e$`, short: 'Element conductivity', desc: R`Piecewise-constant thermal conductivity on triangle $\Omega_e$ ($k^1=14, k^2=27, k^3=45, k^4=27$).` },
          { sym: R`$A$`, short: 'Triangle area', desc: R`Positive signed area $A = \frac{1}{2}\det[\mathbf{X}^2-\mathbf{X}^1,\;\mathbf{X}^3-\mathbf{X}^1]$ of each $P_1$ triangle.` },
          { sym: R`$u_5$`, short: 'Free nodal temperature', desc: R`Unknown temperature at Node 5 $(3,0)$ solving $78A\,u_5 = 4050A \implies u_5 = 675/13 \approx 51.923^\circ\mathrm{C}$.` },
          { sym: R`$\mathbf{q}^e$`, short: 'Element heat flux', desc: R`Fourier heat flux vector $\mathbf{q}^e = -k^e\nabla T_h$, constant inside each $P_1$ triangle.` }
        ]
      },

      // 15. From scalar PDEs to linear elasticity
      {
        id: 'elasticity-locking',
        partId: 'part-2',
        layout: 'split',
        labId: 'elasticity-locking-lab',
        title: 'From scalar PDEs to linear elasticity',
        plainTitle: 'From scalar PDEs to linear elasticity',
        lectureBadges: ['Hughes Ch. 2 & 4 · Linear Elasticity & Locking'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Elastic Stiffness Matrix</div>
            <div>$$\mathbf{k}^e = \int_{\Omega_e} \mathbf{B}^\top \mathbf{D} \mathbf{B}\,\mathrm{d}\Omega$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Same recipe:</strong> replace scalar slope with strain matrix $\mathbf{B}$ and stiffness $\mathbf{D}$.</li>
            <li><strong>Locking ($\nu \to 0.5$):</strong> rubber-like volume limits freeze simple meshes; use higher-order or mixed elements.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\varepsilon}(\mathbf{u})$`, short: 'Infinitesimal strain', desc: R`Symmetric displacement gradient $\frac{1}{2}(\nabla\mathbf{u} + \nabla\mathbf{u}^\top)$ in linear elasticity.` },
          { sym: R`$\mathbf{B}, \mathbf{D}$`, short: 'Voigt strain & elasticity', desc: R`Strain-displacement matrix $\mathbf{B}$ mapping nodal DOFs to Voigt strain and constitutive matrix $\mathbf{D}$.` },
          { sym: R`$\nu, \lambda$`, short: 'Poisson & Lamé', desc: R`Poisson's ratio $\nu$ and Lamé parameter $\lambda$; $\lambda \to \infty$ as $\nu \to 0.5$ causes volumetric locking.` },
          { sym: R`$\text{SRI} / \bar{B}$`, short: 'Anti-locking split', desc: R`Selective Reduced Integration under-integrating only the volumetric bulk term to prevent locking.` }
        ]
      },

      // 16. Constraints and modern FEM software
      {
        id: 'constraints-solvers',
        partId: 'part-2',
        layout: 'split',
        labId: 'constraints-ufl-lab',
        title: 'Constraints and modern FEM software',
        plainTitle: 'Constraints and modern FEM software',
        lectureBadges: ['ExploreCourses · Week 7 Firedrake & FEniCS Tutorials'],
        contentHtml: R`
          <div class="content-tabs">
            <div class="content-tab-bar" role="tablist">
              <button type="button" class="content-tab-btn is-active" data-content-tab="constraints" role="tab" aria-selected="true">Penalty vs. LM</button>
              <button type="button" class="content-tab-btn" data-content-tab="ufl" role="tab" aria-selected="false">UFL &amp; Week 7 Benchmarks</button>
            </div>
            <div class="content-tab-panel is-active" data-content-panel="constraints">
              <div class="eq-card is-accent">
                <div class="eq-card-label">Lagrange Multiplier System</div>
                <div>$$\begin{bmatrix} \mathbf{K} & \mathbf{C}^\top \\ \mathbf{C} & \mathbf{0} \end{bmatrix}\begin{bmatrix}\mathbf{U}\\ \boldsymbol{\lambda}\end{bmatrix} = \begin{bmatrix}\mathbf{F}\\ \mathbf{g}\end{bmatrix}$$</div>
              </div>
              <ul class="point-list">
                <li><strong>Penalty:</strong> attach stiff springs $\beta$; simple, yet huge $\beta$ hurts solver accuracy.</li>
                <li><strong>Multipliers:</strong> add reaction forces $\boldsymbol{\lambda}$ to satisfy constraints exactly.</li>
              </ul>
            </div>
            <div class="content-tab-panel" data-content-panel="ufl">
              <div class="eq-card is-accent">
                <div class="eq-card-label">Write Math Directly in Python</div>
                <div>$$\texttt{a = k * dot(grad(u), grad(v)) * dx}$$</div>
              </div>
              <ul class="point-list">
                <li><strong>Firedrake &amp; FEniCS:</strong> translate symbolic weak forms directly into fast compiled FEM solvers.</li>
              </ul>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$\mathbf{C}, \mathbf{g}$`, short: 'Constraint operator', desc: R`Linear constraint matrix $\mathbf{C}$ and target vector $\mathbf{g}$ expressing multipoint or Dirichlet constraints $\mathbf{C}\mathbf{U}=\mathbf{g}$.` },
          { sym: R`$\beta, \kappa$`, short: 'Penalty & condition no.', desc: R`Penalty stiffness $\beta$ and matrix condition number $\kappa(\mathbf{K}_\beta) \sim \mathcal{O}(\beta)$.` },
          { sym: R`$\boldsymbol{\lambda}$`, short: 'Multiplier vector', desc: R`Lagrange multipliers enforcing $\mathbf{C}\mathbf{U}=\mathbf{g}$ exactly; physically represent constraint reaction forces.` },
          { sym: R`$\text{UFL}$`, short: 'Unified Form Language', desc: R`Domain-specific Python syntax in Firedrake and FEniCS expressing weak forms $a(u,v)=L(v)$ symbolically.` }
        ]
      },

      // 17. Norms and Sobolev spaces (L2, H1)
      {
        id: 'sobolev-norms',
        partId: 'part-3',
        layout: 'split',
        labId: 'sobolev-norms-lab',
        title: 'Norms and Sobolev spaces ($L^2$, $H^1$)',
        plainTitle: 'Norms and Sobolev spaces (L2, H1)',
        lectureBadges: ['PS8 · Appendix B Defs B.1-B.11'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Value ($L^2$) &amp; Energy ($H^1$) Size</div>
            <div>$$\|v\|_{H^1}^2 = \underbrace{\int_\Omega v^2\,\mathrm{d}\Omega}_{L^2\text{ size}} + \underbrace{\int_\Omega |\nabla v|^2\,\mathrm{d}\Omega}_{\text{slope energy}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Two rulers:</strong> $L^2$ checks average value; $H^1$ also checks slope energy.</li>
            <li><strong>Why FEM uses $H^1$:</strong> connected hat shapes have finite energy, while jumps break it.</li>
          </ul>
          <details class="math-drawer">
            <summary>Appendix B Norm Axioms (Defs B.1–B.2)</summary>
            <div class="math-drawer-body">
              <p>A norm $\|\cdot\|$ satisfies positivity/definiteness ($\|v\|\ge 0$, $\|v\|=0 \Leftrightarrow v=0$), homogeneity $\|\alpha v\|=|\alpha|\|v\|$, and the triangle inequality $\|u+v\|\le \|u\|+\|v\|$, giving $H^1(\Omega) \subset L^2(\Omega)$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\|v\|_{0,2}$`, short: 'L2 norm', desc: R`Square-integrable root-mean magnitude $\left(\int_\Omega v^2\,\mathrm{d}\Omega\right)^{1/2}$ defining $L^2(\Omega)$.` },
          { sym: R`$|v|_{1,2}$`, short: 'H1 seminorm', desc: R`Gradient energy norm $\left(\int_\Omega |\nabla v|^2\,\mathrm{d}\Omega\right)^{1/2}$; vanishes on constant functions.` },
          { sym: R`$\|v\|_{1,2}$`, short: 'H1 Sobolev norm', desc: R`Full first-order Sobolev norm $\left(\|v\|_{0,2}^2 + |v|_{1,2}^2\right)^{1/2}$ defining $H^1(\Omega)$.` },
          { sym: R`$H^1(\Omega)$`, short: 'Energy function space', desc: R`Hilbert space of $L^2$ functions whose weak first derivatives also belong to $L^2(\Omega)$.` }
        ]
      },

      // 18. Coercivity, Galerkin orthogonality, and Céa's lemma
      {
        id: 'cea-coercivity',
        partId: 'part-3',
        layout: 'split',
        labId: 'cea-orthogonality-lab',
        title: "Coercivity, Galerkin orthogonality, and Céa's lemma",
        plainTitle: "Coercivity, Galerkin orthogonality, and Céa's lemma",
        lectureBadges: ['PS8 · FEA_notes p. 133 · Fundamental Theorem'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Céa's Near-Best Guarantee</div>
            <div>$$\|u - u_h\|_{H^1} \le \left(1 + \frac{M}{\alpha}\right) \min_{w_h \in \mathcal{S}_h} \|u - w_h\|_{H^1}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Near-best fit:</strong> FEM stays within a fixed factor of the best possible mesh approximation.</li>
            <li><strong>Symmetric bonus:</strong> for symmetric physics, FEM literally finds the closest curve in energy.</li>
          </ul>
          <details class="math-drawer">
            <summary>Affine Stability Bound (FEA_notes p. 133)</summary>
            <div class="math-drawer-body">
              <p>For bounded load functional $|\ell(v)| \le m\|v\|$, Lax-Milgram on affine $\mathcal{S}_h = \bar{u}_h + \mathcal{V}_h$ guarantees:</p>
              <div>$$\|u_h\| \le \frac{m}{\alpha} + \left(1 + \frac{M}{\alpha}\right)\min_{w_h \in \mathcal{S}_h}\|w_h\|$$</div>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$M$`, short: 'Continuity constant', desc: R`Boundedness constant in $|a(u,v)| \le M\|u\|\|v\|$ on $H^1(\Omega)$.` },
          { sym: R`$\alpha$`, short: 'Coercivity constant', desc: R`Strict ellipticity lower bound $a(v,v) \ge \alpha\|v\|^2$ ($\alpha \gt 0$) ensuring unique solvability.` },
          { sym: R`$\|v\|_a$`, short: 'Energy norm', desc: R`Problem-induced energy norm $\sqrt{a(v,v)}$ for symmetric coercive bilinear forms.` },
          { sym: R`$1 + M/\alpha$`, short: "Céa's quasi-optimality", desc: R`Affine-space Céa's lemma multiplier bounding Galerkin error relative to best approximation in $\mathcal{S}_h$.` }
        ]
      },

      // 19. A priori convergence, duality, and singularities
      {
        id: 'convergence-rates',
        partId: 'part-3',
        layout: 'split',
        labId: 'convergence-rates-lab',
        title: 'A priori convergence, duality, and singularities',
        plainTitle: 'A priori convergence, duality, and singularities',
        lectureBadges: ['PS8 · Convergence & Aubin-Nitsche Duality'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">How Fast Error Shrinks</div>
            <div>$$\|u - u_h\|_{H^1} = \mathcal{O}(h^k), \qquad \|u - u_h\|_{L^2} = \mathcal{O}(h^{k+1})$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Smooth fields:</strong> halving mesh size $h$ cuts linear error $2\times$ in slope and $4\times$ in value.</li>
            <li><strong>Sharp corners:</strong> singularities slow uniform grids; pack smaller elements near corners.</li>
          </ul>
          <details class="math-drawer">
            <summary>Halving-Factor Verification (-u'' = sin πx)</summary>
            <div class="math-drawer-body">
              <p>Halving mesh size ($h \to h/2$) cuts $P_1$ errors by $2\times$ ($H^1$) and $4\times$ ($L^2$); quadratic $P_2$ cuts them by $4\times$ ($H^1$) and $8\times$ ($L^2$).</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$h, k$`, short: 'Mesh size & degree', desc: R`Characteristic element diameter $h$ and complete polynomial degree $k$ of the finite element basis.` },
          { sym: R`$\gamma$`, short: 'Singularity exponent', desc: R`Power singularity exponent: 1D $x^\gamma \in H^{\gamma+1/2-\epsilon}$ gives $H^1$ rate $\gamma - 1/2$, while 2D radial corner $r^\gamma \in H^{1+\gamma-\epsilon}$ gives $H^1$ rate $\gamma$ ($\gamma = 2/3$ for L-corner, $\gamma = 1/2$ for slit crack).` },
          { sym: R`$\|e\|_{L^1}$`, short: 'L1 error norm', desc: R`Absolute error integral $\int_\Omega |u - u_h|\,\mathrm{d}\Omega$, bounded by $|\Omega|^{1/2}\|u - u_h\|_{0,2} = \mathcal{O}(h^{k+1})$.` },
          { sym: R`$hp\text{-FEM}$`, short: 'Adaptive refinement', desc: R`Simultaneous mesh grading ($h$) toward singularities and higher polynomial order ($p$) in smooth regions.` }
        ]
      },

      // 20. Standard 7-step FEA workflow
      {
        id: 'workflow',
        partId: 'synthesis',
        layout: 'split',
        labId: 'workflow-stepper-fea',
        title: 'Standard 7-step FEA workflow',
        plainTitle: 'Standard 7-step FEA workflow',
        lectureBadges: ['FEARev §3 · Verification Mindset'],
        contentHtml: R`
          <ul class="point-list is-numbered">
            <li class="is-step-active" data-workflow-step="0" tabindex="0"><strong>Write physics:</strong> PDE and boundary conditions.</li>
            <li data-workflow-step="1" tabindex="0"><strong>Make weak form:</strong> integrate against test shapes.</li>
            <li data-workflow-step="2" tabindex="0"><strong>Build mesh:</strong> split shape into elements.</li>
            <li data-workflow-step="3" tabindex="0"><strong>Element math:</strong> integrate local $\mathbf{k}^e, \mathbf{f}^e$.</li>
            <li data-workflow-step="4" tabindex="0"><strong>Assemble:</strong> add into $\mathbf{K}$ and set fixed edges.</li>
            <li data-workflow-step="5" tabindex="0"><strong>Solve:</strong> find $\mathbf{U}$ and recover fluxes.</li>
            <li data-workflow-step="6" tabindex="0"><strong>Verify:</strong> refine mesh and check error slope.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\text{MMS}$`, short: 'Manufactured solution', desc: R`Method of Manufactured Solutions choosing a known smooth $u_{\mathrm{ex}}$, deriving $f = \mathcal{L}u_{\mathrm{ex}}$, and verifying exact $\mathcal{O}(h^p)$ slopes.` },
          { sym: R`$\sum_B K_{AB}=0$`, short: 'Row-sum check', desc: R`Partition-of-unity check verifying that stiffness matrix rows sum to zero for pure diffusion/elasticity.` },
          { sym: R`$\text{Patch test}$`, short: 'Consistency test', desc: R`Constant-gradient benchmark ensuring distorted meshes reproduce linear fields exactly.` }
        ]
      },

      // 21. Problem session & resource map
      {
        id: 'session-map',
        partId: 'synthesis',
        layout: 'atlas',
        labId: null,
        title: 'Problem session &amp; resource map',
        plainTitle: 'Problem session & resource map',
        lead: "Navigate Hanfeng Zhai's Stanford ME 335A problem sessions, tutorials, and notes, and jump straight to the matching interactive slide.",
        overviewHint: 'Interactive Session & PDF Atlas',
        symbols: []
      },

      // 22. Takeaways
      {
        id: 'takeaways',
        partId: 'synthesis',
        layout: 'bento',
        labId: 'takeaways-fem-bridge',
        title: 'Takeaways',
        plainTitle: 'Takeaways',
        overviewHint: 'Four Core Pillars',
        contentHtml: R`
          <article class="bento-card">
            <div class="bento-card-kicker">01 · Core Idea</div>
            <h3 class="bento-card-title">Weak Forms</h3>
            <p class="bento-card-body">Heat, beams, and solids share one unified recipe: $a(u,v)=\ell(v)$.</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">02 · Building</div>
            <h3 class="bento-card-title">Element Assembly</h3>
            <p class="bento-card-body">Integrate simple pieces with Gauss points, then add into global $\mathbf{K}$.</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">03 · Accuracy</div>
            <h3 class="bento-card-title">Guaranteed Rates</h3>
            <p class="bento-card-body">Finer meshes shrink error predictably ($\mathcal{O}(h^k)$ slope, $\mathcal{O}(h^{k+1})$ value).</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">04 · Next Steps</div>
            <h3 class="bento-card-title">Time &amp; Nonlinear</h3>
            <p class="bento-card-body">The same mesh tools power vibration (ME 335B) and large-strain solids (335C).</p>
          </article>
        `,
        symbols: [
          { sym: R`$\mathbf{M}$`, short: 'Mass matrix', desc: R`Consistent mass matrix $M_{ab} = \int_\Omega \rho N_b N_a\,\mathrm{d}\Omega$ entering linear elastodynamics (ME 335B).` },
          { sym: R`$\mathbf{K}_T, \mathbf{R}$`, short: 'Tangent & residual', desc: R`Consistent tangent stiffness $\mathbf{K}_T = \partial\mathbf{R}/\partial\mathbf{U}$ and out-of-balance residual $\mathbf{R}(\mathbf{U})$ in nonlinear FEA (ME 335C).` },
          { sym: R`$a(u,v)=\ell(v)$`, short: 'Variational core', desc: R`Unified weak-form template spanning scalar diffusion, beams, elasticity, and time-dependent PDEs.` }
        ]
      },

      // 23. References & resources
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References &amp; resources',
        plainTitle: 'References',
        lead: 'Personal ME 335A notes, foundational FEA textbooks, and open variational solver frameworks.',
        overviewHint: 'Books & Course Links',
        symbols: []
      }
    ],

    lectureMap: [
      {
        partId: 'part-1',
        kicker: 'Part I',
        title: 'Variational & 1D',
        lectures: [
          {
            num: 1,
            code: 'PS1',
            title: 'Variational formulations (Ex. 1.10)',
            targetId: 'strong-to-weak',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/fea/ProbSess1.pdf'
          },
          {
            num: 2,
            code: 'PS2',
            title: 'Vector spaces, Euler-Lagrange & Nitsche',
            targetId: 'spaces-variations',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/fea/ProbSess2.pdf'
          },
          {
            num: 3,
            code: 'PS3',
            title: '1D advection-diffusion & hat basis',
            targetId: 'galerkin-1d',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/fea/ProbSess3.pdf'
          },
          {
            num: 4,
            code: 'PS4',
            title: 'LG map (P1, P2 Ex. 3.11) & 1D assembly',
            targetId: 'lg-assembly',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/fea/ProbSess4.pdf'
          },
          {
            num: 5,
            code: 'PS5',
            title: 'C1 Hermite elements & beam bending',
            targetId: 'hermite-beam',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/fea/ProbSess5.pdf'
          }
        ]
      },
      {
        partId: 'part-2',
        kicker: 'Part II',
        title: '2D/3D & Solvers',
        lectures: [
          {
            num: 6,
            code: 'PS6',
            title: '2D P1 assembly & reduced LGe',
            targetId: 'assembly-2d-p1',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/fea/ProbSess6.pdf'
          },
          {
            num: 7,
            code: 'TUT A',
            title: 'Firedrake 2D Poisson (Colab)',
            targetId: 'constraints-solvers',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/fea/Firedrake_tutorial.pdf'
          },
          {
            num: 8,
            code: 'TUT B',
            title: 'FEniCS + Gmsh 2D Poisson',
            targetId: 'constraints-solvers',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/fea/FEniCS_tutorial.pdf'
          },
          {
            num: 9,
            code: 'PS9',
            title: 'Final review, 2D heterogeneous heat fin',
            targetId: 'heat-fin-2d',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/fea/ProbSess9.pdf'
          }
        ]
      },
      {
        partId: 'part-3',
        kicker: 'Part III',
        title: 'Theory & Summaries',
        lectures: [
          {
            num: 10,
            code: 'PS8',
            title: "L2/H1 norms, coercivity & Céa's lemma",
            targetId: 'sobolev-norms',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/fea/ProbSess8.pdf'
          },
          {
            num: 11,
            code: 'REV',
            title: 'Short Introduction to FEA (5 pp.)',
            targetId: 'workflow',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/fea/FEARev.pdf'
          },
          {
            num: 12,
            code: 'NOTE',
            title: 'Complete ME 335A Lecture Notes (133 pp.)',
            targetId: 'cea-coercivity',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/notes/FEA_notes.pdf'
          },
          {
            num: 13,
            code: 'ALL',
            title: 'Compiled Sessions Omnibus (67 pp.)',
            targetId: 'glance',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/notes/ProbSess_FEA.pdf'
          },
          {
            num: 14,
            code: 'NL',
            title: 'Nonlinear FEA Extension (85 pp.)',
            targetId: 'takeaways',
            pdfUrl: 'https://hanfengzhai.com/file/teaching/notes/NonlinFEA_note.pdf'
          }
        ]
      }
    ],

    allSymbols: [
      // Overview & Part I · Variational & 1D
      { sym: R`$\Omega, \Omega_e$`, desc: R`Physical PDE domain $\Omega$ partitioned into non-overlapping finite elements $\Omega_e$ (or $K_e$).`, part: 'Part I · Variational & 1D' },
      { sym: R`$\Gamma_D, \Gamma_N$`, desc: R`Disjoint Dirichlet ($\Gamma_D$ or $\Gamma_g$) and Neumann ($\Gamma_N$ or $\Gamma_h$) boundary subsets ($\partial\Omega = \Gamma_D \cup \Gamma_N$).`, part: 'Part I · Variational & 1D' },
      { sym: R`$u_D, t_N$`, desc: R`Prescribed Dirichlet value $u|_{\Gamma_D} = u_D$ (or $g$) and prescribed Neumann flux $k\nabla u\cdot\mathbf{n}|_{\Gamma_N} = t_N$ (or $h$).`, part: 'Part I · Variational & 1D' },
      { sym: R`$R_\Omega$`, desc: R`Pointwise strong-form residual $R_\Omega = \mathcal{L}\hat{u} - f$ minimized in weighted projections.`, part: 'Part I · Variational & 1D' },
      { sym: R`$a(u,v), \ell(v)$`, desc: R`Bilinear energy form (trial $u$ first, test $v$ second) and linear load functional (also written $L(v)$).`, part: 'Part I · Variational & 1D' },
      { sym: R`$\mathcal{S}, \mathcal{V}$`, desc: R`Affine trial space $\mathcal{S} = \bar{u} + \mathcal{V}$ ($u|_{\Gamma_D} = u_D$) and linear test vector space $\mathcal{V}$ ($v|_{\Gamma_D} = 0$).`, part: 'Part I · Variational & 1D' },
      { sym: R`$\mathcal{W}_h, \mathcal{S}_h, \mathcal{V}_h$`, desc: R`Finite-dimensional discrete base, trial, and test finite element spaces on a mesh of size $h$.`, part: 'Part I · Variational & 1D' },
      { sym: R`$\delta P$`, desc: R`First variation of potential energy functional $P(u)$ yielding Euler-Lagrange equilibrium.`, part: 'Part I · Variational & 1D' },
      { sym: R`$\mu$`, desc: R`Nitsche boundary stabilization parameter (PS2 Ex. 2.20) or 1D advection velocity (PS3).`, part: 'Part I · Variational & 1D' },
      { sym: R`$N_A, N_a^e$`, desc: R`Global nodal shape function $N_A$ ($N_A(\mathbf{x}_B)=\delta_{AB}$) stitched from local element shape functions $N_a^e$.`, part: 'Part I · Variational & 1D' },
      { sym: R`$K_{ab} = a(N_b,N_a)$`, desc: R`Trial-first global stiffness matrix entry ensuring correct sign on non-symmetric advection terms.`, part: 'Part I · Variational & 1D' },
      { sym: R`$\mathbf{K}\mathbf{U}=\mathbf{F}$`, desc: R`Assembled discrete finite element matrix system solving for global nodal DOF vector $\mathbf{U}$.`, part: 'Part I · Variational & 1D' },
      { sym: R`$\mathrm{Pe}_h$`, desc: R`Element Péclet number $\mu\Delta x/(2D)$; $\mathrm{Pe}_h \gt 1$ produces spurious Galerkin oscillations.`, part: 'Part I · Variational & 1D' },
      { sym: R`$\text{SUPG}$`, desc: R`Streamline-Upwind Petrov-Galerkin consistent stabilization removing advection oscillations.`, part: 'Part I · Variational & 1D' },
      { sym: R`$\mathrm{LG}(a,e)$`, desc: R`Local-to-global DOF connectivity table mapping local basis index $a$ on element $e$ to global DOF $A$.`, part: 'Part I · Variational & 1D' },
      { sym: R`$\mathbf{k}^e, \mathbf{L}_e$`, desc: R`Local element stiffness matrix $\mathbf{k}^e$ and boolean scatter operator assembling $\mathbf{K} = \sum_e \mathbf{L}_e^\top \mathbf{k}^e \mathbf{L}_e$.`, part: 'Part I · Variational & 1D' },
      { sym: R`$T_h^g$`, desc: R`Discrete Dirichlet lifting field moving known boundary values to the right-hand side.`, part: 'Part I · Variational & 1D' },
      { sym: R`$EI, u_A, \theta_A$`, desc: R`Euler-Bernoulli beam flexural rigidity $EI$ and nodal Hermite DOFs (deflection $u_A$, slope $\theta_A = u'_A$).`, part: 'Part I · Variational & 1D' },
      { sym: R`$H^2(\Omega)$`, desc: R`Sobolev space with square-integrable second weak derivatives required by $C^1$ beam elements.`, part: 'Part I · Variational & 1D' },

      // Part II · 2D/3D & Solvers
      { sym: R`$\hat{\Omega}, \boldsymbol{\xi}$`, desc: R`Reference parent element domain and natural coordinates $\boldsymbol{\xi} = (\xi, \eta)$ for isoparametric mapping.`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$\mathbf{J}, \det\mathbf{J}$`, desc: R`Isoparametric Jacobian $J_{ij} = \partial x_i/\partial \xi_j$ and area/volume determinant ($\det\mathbf{J} \gt 0$ required).`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$P_1, P_2, Q_4$`, desc: R`Standard 2D Lagrange elements: linear triangle ($P_1$), quadratic triangle ($P_2$), and bilinear quad ($Q_4$).`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$\xi_q, w_q, Q$`, desc: R`Gauss-Legendre quadrature nodes and weights integrating polynomials of degree $\le 2Q-1$ exactly.`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$\mathrm{LV}, \mathrm{LG}^e$`, desc: R`Counter-clockwise local-to-vertex table $\mathrm{LV}$ and reduced free-DOF connectivity $\mathrm{LG}^e$ (Dirichlet entries set to 0).`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$k^e, \mathbf{q}^e$`, desc: R`Element thermal conductivity $k^e$ and post-processed Fourier heat flux $\mathbf{q}^e = -k^e\nabla T_h$ (PS9).`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$\boldsymbol{\varepsilon}(\mathbf{u}), \mathbb{C}$`, desc: R`Symmetric small-strain tensor $\frac{1}{2}(\nabla\mathbf{u}+\nabla\mathbf{u}^\top)$ and fourth-order linear elasticity tensor.`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$\mathbf{B}, \mathbf{D}$`, desc: R`Voigt strain-displacement matrix $\mathbf{B}$ and constitutive matrix $\mathbf{D}$ forming $\mathbf{k}^e = \int_{\Omega_e}\mathbf{B}^\top\mathbf{D}\mathbf{B}\,\mathrm{d}\Omega$.`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$\nu, \lambda$`, desc: R`Poisson's ratio $\nu$ and Lamé constant $\lambda = E\nu/[(1+\nu)(1-2\nu)]$; $\nu\to 0.5$ induces volumetric locking.`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$\text{SRI} / \bar{B}$`, desc: R`Selective Reduced Integration splitting deviatoric and volumetric integrals to cure incompressible locking.`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$\mathbf{C}, \beta, \boldsymbol{\lambda}$`, desc: R`Linear constraint matrix $\mathbf{C}\mathbf{U}=\mathbf{g}$, penalty weight $\beta$, and exact Lagrange multipliers $\boldsymbol{\lambda}$.`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$\kappa(\mathbf{K})$`, desc: R`Matrix condition number measuring sensitivity of $\mathbf{K}\mathbf{U}=\mathbf{F}$ to roundoff and solver iterations.`, part: 'Part II · 2D/3D & Solvers' },
      { sym: R`$\text{UFL}$`, desc: R`Unified Form Language used by Firedrake and FEniCS to compile symbolic weak forms into C/PETSc kernels.`, part: 'Part II · 2D/3D & Solvers' },

      // Part III · Math Theory
      { sym: R`$\|v\|_{0,2}$`, desc: R`Square-integrable $L^2(\Omega)$ norm $\left(\int_\Omega v^2\,\mathrm{d}\Omega\right)^{1/2}$.`, part: 'Part III · Math Theory' },
      { sym: R`$|v|_{1,2}, \|v\|_{1,2}$`, desc: R`Sobolev $H^1$ seminorm $\left(\int_\Omega |\nabla v|^2\,\mathrm{d}\Omega\right)^{1/2}$ and full $H^1$ norm $\sqrt{\|v\|_{0,2}^2 + |v|_{1,2}^2}$.`, part: 'Part III · Math Theory' },
      { sym: R`$M, \alpha$`, desc: R`Bilinear continuity upper bound $M$ and coercivity lower bound $\alpha \gt 0$ in Lax-Milgram theorem.`, part: 'Part III · Math Theory' },
      { sym: R`$\|v\|_a$`, desc: R`Energy norm $\sqrt{a(v,v)}$ minimized exactly by symmetric Galerkin projection $u_h$.`, part: 'Part III · Math Theory' },
      { sym: R`$1 + M/\alpha$`, desc: R`Prof. Lew's affine Céa's lemma quasi-optimality constant bounding $\|u - u_h\|_{H^1}$.`, part: 'Part III · Math Theory' },
      { sym: R`$h, k$`, desc: R`Maximum element diameter $h$ and complete element polynomial degree $k$ setting $\mathcal{O}(h^k)$ and $\mathcal{O}(h^{k+1})$ rates.`, part: 'Part III · Math Theory' },
      { sym: R`$\gamma$`, desc: R`Power singularity exponent: 1D $x^\gamma \in H^{\gamma+1/2-\epsilon}$ gives $H^1$ rate $\min(k, \gamma - 1/2)$, while 2D radial corner $r^\gamma \in H^{1+\gamma-\epsilon}$ gives $H^1$ rate $\min(k, \gamma)$ ($\gamma = 2/3$ for L-corner, $\gamma = 1/2$ for slit crack).`, part: 'Part III · Math Theory' },

      // Workflow & Synthesis
      { sym: R`$\text{MMS}$`, desc: R`Method of Manufactured Solutions verifying solver assembly and theoretical convergence slopes.`, part: 'Workflow & Synthesis' },
      { sym: R`$\mathbf{M}$`, desc: R`Consistent mass matrix in ME 335B linear dynamics ($\mathbf{M}\ddot{\mathbf{U}} + \mathbf{K}\mathbf{U} = \mathbf{F}$).`, part: 'Workflow & Synthesis' },
      { sym: R`$\mathbf{K}_T, \mathbf{R}$`, desc: R`Tangent stiffness and residual vector in ME 335C Newton-Raphson nonlinear FEA ($\mathbf{K}_T\Delta\mathbf{U} = -\mathbf{R}$).`, part: 'Workflow & Synthesis' }
    ],

    references: [
      {
        kind: 'Primary Textbook',
        title: 'The Finite Element Method: Linear Static and Dynamic Finite Element Analysis',
        citation: 'T. J. R. Hughes, Prentice-Hall (1987) / Dover Publications (2000/2003).',
        url: null
      },
      {
        kind: 'Mathematical Theory',
        title: 'Numerical Solution of PDEs by FEM & Mathematical Theory of FEM',
        citation: 'C. Johnson (Dover, 2009); S. C. Brenner & L. R. Scott (3rd ed., Springer, 2008); G. Strang & G. J. Fix (2nd ed., 2008).',
        url: null
      },
      {
        kind: 'Lecture Notes',
        title: 'ME 335A Finite Element Analysis Notes (133 pp.)',
        citation: 'Hanfeng Zhai, Stanford ME 335A (Prof. Adrian J. Lew).',
        url: 'https://hanfengzhai.com/file/teaching/notes/FEA_notes.pdf',
        linkLabel: 'PDF'
      },
      {
        kind: 'Problem Sessions',
        title: 'Winter 2025 Sessions Omnibus & Short FEA Review',
        citation: 'Hanfeng Zhai, PS1–PS9 and Firedrake/FEniCS tutorials (67 pp.).',
        url: 'https://hanfengzhai.com/file/teaching/notes/ProbSess_FEA.pdf',
        linkLabel: 'PDF'
      },
      {
        kind: 'Open Solvers',
        title: 'Firedrake & FEniCSx (UFL Documentation)',
        citation: 'High-level Python and UFL finite element frameworks.',
        url: 'https://www.firedrakeproject.org/',
        linkLabel: 'Firedrake'
      },
      {
        kind: 'Printable Edition',
        title: 'ME 335A Intro Slides (PDF) & Short Summary',
        citation: 'Archival printable monograph matching this interactive deck.',
        url: 'https://hanfengzhai.com/file/teaching/intros/ME335_Intro.pdf',
        linkLabel: 'Intro PDF'
      }
    ]
  };
})();
