(function () {
  'use strict';

  const R = String.raw;
  const DECK = (window.PDELA = window.PDELA || {});

  DECK.DECK_DATA = {
    meta: {
      title: 'FDM, FVM & FEM in Linear Algebra',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      tag: 'FDM · FVM · FEM · PETSc',
      notesPageUrl: 'https://hanfengzhai.com/note',
      petscUrl: 'https://petsc.org/release/manual/ksp/',
      me335Url: 'https://hanfengzhai.com/file/teaching/intros/me335/'
    },

    parts: {
      intro: { label: 'Model PDE', shortLabel: 'Intro' },
      'part-1': { label: 'Part I · Discretizations', shortLabel: 'Discretizations' },
      'part-2': { label: 'Part II · Sparse & Direct', shortLabel: 'Sparse & Direct' },
      'part-3': { label: 'Part III · Krylov & PETSc', shortLabel: 'Krylov & PETSc' },
      synthesis: { label: 'Solver Guide', shortLabel: 'Guide' }
    },

    slides: [
      // 01. Hero
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-matrix-field',
        title: R`PDEs to $A\mathbf{x}=\mathbf{b}$`,
        plainTitle: 'PDEs to Ax = b',
        subtitle: 'FDM, FVM, and FEM through sparse matrices, direct factorizations, Krylov solvers, and PETSc.',
        overviewHint: 'Live Mesh → Matrix A',
        symbols: []
      },

      // 02. Roadmap
      {
        id: 'roadmap',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Roadmap',
        plainTitle: 'Roadmap',
        overviewHint: '6 Visual Modules',
        outlineItems: [
          {
            partId: 'intro',
            partTag: 'Intro',
            title: 'Model PDE',
            summary: R`Navier–Stokes $\to$ $\partial_t u + c\,\partial_x u = 0$.`,
            targetId: 'model-pde'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'FDM · FVM · FEM',
            summary: R`Stencils, fluxes, and weak forms $\to$ $A\mathbf{x}=\mathbf{b}$.`,
            targetId: 'fdm'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Sparse Storage',
            summary: R`COO, CSR (<code>MatAIJ</code>), and CSC memory layouts.`,
            targetId: 'sparse-formats'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'LU, Cholesky & QR',
            summary: R`$PA=LU$, $A=LL^\top$, $A=QR$, and stability.`,
            targetId: 'lu-cholesky'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Fill-In & Reordering',
            summary: R`Permute $PAP^\top$ via RCM, AMD, and Nested Dissection.`,
            targetId: 'fillin-reordering'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Krylov, MG & PETSc',
            summary: R`CG, GMRES, ILU, AMG, and live <code>KSP</code> + <code>PC</code>.`,
            targetId: 'iterative-krylov'
          }
        ],
        symbols: []
      },

      // 03. From Navier-Stokes to Model PDE
      {
        id: 'model-pde',
        partId: 'intro',
        layout: 'split',
        labId: 'pde-reduction-lab',
        title: 'From Navier–Stokes to Model PDE',
        plainTitle: 'Model PDE Reduction',
        lectureBadges: ['NS → Euler → 1D Advection'],
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Incompressible Navier–Stokes ($\nabla\cdot\mathbf{v}=0$)</div>
            <div>$$\rho_0\!\left(\frac{\partial \mathbf{v}}{\partial t} + (\mathbf{v}\cdot\nabla)\mathbf{v}\right) = -\nabla p + \mu\Delta\mathbf{v} + \rho_0\mathbf{b}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Plug Flow ($\mu=0,\;\mathbf{v}=c\mathbf{e}_x$)</div>
            <div>$$\frac{\partial u}{\partial t} + c\frac{\partial u}{\partial x} = 0 \;\Longleftrightarrow\; \frac{\partial u}{\partial t} + \frac{\partial(cu)}{\partial x} = 0$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Exact transport:</strong> $u(x,t) = u_{\mathrm{IC}}(x - ct)$.</li>
            <li><strong>Dual form:</strong> $\nabla\cdot\mathbf{v}=0$ equates convective $(\mathbf{v}\cdot\nabla)u$ and flux $\nabla\cdot(u\mathbf{v})$.</li>
          </ul>
          <details class="math-drawer">
            <summary>5-step reduction from mass balance</summary>
            <div class="math-drawer-body">
              <p>1. $\partial_t\rho + \nabla\cdot(\rho\mathbf{v})=0$ with $\rho\equiv\rho_0 \implies \nabla\cdot\mathbf{v}=0$.</p>
              <p>2. $\nabla\cdot(u\mathbf{v}) = (\mathbf{v}\cdot\nabla)u + u(\nabla\cdot\mathbf{v}) = (\mathbf{v}\cdot\nabla)u$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\mathbf{v}, c$`, desc: R`Velocity field $\mathbf{v}$ and 1D plug speed $c \gt 0$.`, part: 'Model PDE' },
          { sym: R`$\nabla\cdot\mathbf{v}=0$`, desc: R`Incompressibility constraint equating convective and conservative forms.`, part: 'Model PDE' },
          { sym: R`$\mu$`, desc: R`Dynamic viscosity ($\mu=0$ gives Euler / pure convection).`, part: 'Model PDE' }
        ]
      },

      // 04. FDM
      {
        id: 'fdm',
        partId: 'part-1',
        layout: 'split',
        labId: 'fdm-stencil-lab',
        title: 'FDM: Pointwise Stencils',
        plainTitle: 'FDM: Pointwise Stencils',
        lectureBadges: ['Grid Nodes u_i^n'],
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Upwind Finite Difference ($\nu = c\Delta t/\Delta x$)</div>
            <div>$$\frac{u_i^{n+1}-u_i^n}{\Delta t} + c\frac{u_i^n - u_{i-1}^n}{\Delta x} = 0$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Linear System $A\mathbf{u}^{n+1} = \mathbf{b}$</div>
            <div>$$\begin{aligned} \text{Explicit:} \quad & A = I,\quad b_i = (1-\nu)u_i^n + \nu u_{i-1}^n \\ \text{Implicit:} \quad & A = I + \nu D_-,\quad \mathbf{b} = \mathbf{u}^n \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Explicit CFL:</strong> stable iff $0 \le \nu \le 1$. Drag $\nu \gt 1$ to trigger blow-up.</li>
            <li><strong>Implicit trade:</strong> removes CFL cap; requires solving banded $A$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$u_i^n$`, desc: R`Pointwise grid unknown approximating $u(i\Delta x, n\Delta t)$.`, part: 'Discretizations' },
          { sym: R`$\nu$`, desc: R`CFL number $\nu = c\Delta t / \Delta x$.`, part: 'Discretizations' },
          { sym: R`$D_-$`, desc: R`Backward upwind difference matrix (lower bidiagonal).`, part: 'Discretizations' }
        ]
      },

      // 05. FVM
      {
        id: 'fvm',
        partId: 'part-1',
        layout: 'split',
        labId: 'fvm-flux-lab',
        title: 'FVM: Cell Averages & Fluxes',
        plainTitle: 'FVM: Cell Averages & Fluxes',
        lectureBadges: ['Control Volume I_i'],
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Cell Balance on $I_i = [x_{i-1/2}, x_{i+1/2}]$</div>
            <div>$$\Delta x_i\,\frac{\mathrm{d}\bar{u}_i}{\mathrm{d}t} + F_{i+1/2} - F_{i-1/2} = 0$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Upwind Flux ($c \gt 0$)</div>
            <div>$$F_{i+1/2} = c\,\bar{u}_i \;\Longrightarrow\; A\bar{\mathbf{u}}^{n+1} = \mathbf{b}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Exact conservation:</strong> interior fluxes cancel pairwise on any mesh.</li>
            <li><strong>Uniform vs. stretched:</strong> identical to FDM on uniform grids; zero mass drift on stretched cells.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\bar{u}_i$`, desc: R`Cell average $\frac{1}{\Delta x_i}\int_{I_i} u\,\mathrm{d}x$.`, part: 'Discretizations' },
          { sym: R`$F_{i+1/2}$`, desc: R`Numerical flux across shared face $x_{i+1/2}$.`, part: 'Discretizations' }
        ]
      },

      // 06. FEM
      {
        id: 'fem',
        partId: 'part-1',
        layout: 'split',
        labId: 'fem-galerkin-lab',
        title: 'FEM: Weak Form & Mass Matrix',
        plainTitle: 'FEM: Weak Form & Mass Matrix',
        lectureBadges: ['Galerkin u_h = ∑ U_j φ_j'],
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Galerkin Semi-Discrete System</div>
            <div>$$M\frac{\mathrm{d}\mathbf{U}}{\mathrm{d}t} + c\,C\mathbf{U} = \mathbf{0}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Backward Euler $A\mathbf{U}^{n+1} = \mathbf{b}$</div>
            <div>$$A = \frac{1}{\Delta t}M + c\,C, \qquad \mathbf{b} = \frac{1}{\Delta t}M\mathbf{U}^n$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Coupled mass $M$:</strong> tridiagonal SPD ($\frac{h}{6}[1,4,1]$), coupling every time step.</li>
            <li><strong>Skew convection $C$:</strong> $C^\top = -C$ breaks symmetry and causes dispersion without SUPG.</li>
          </ul>
          <details class="math-drawer">
            <summary>Element integrals $M_{ij}$ and $C_{ij}$</summary>
            <div class="math-drawer-body">
              <div>$$M_{ij} = \int \varphi_i\varphi_j\,\mathrm{d}x, \qquad C_{ij} = \int \varphi_i\frac{\mathrm{d}\varphi_j}{\mathrm{d}x}\,\mathrm{d}x$$</div>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$M_{ij}$`, desc: R`Consistent mass matrix $\int \varphi_i \varphi_j\,\mathrm{d}x$ (SPD).`, part: 'Discretizations' },
          { sym: R`$C_{ij}$`, desc: R`Convection matrix $\int \varphi_i \varphi_j'\,\mathrm{d}x$ (skew-symmetric).`, part: 'Discretizations' },
          { sym: R`$\varphi_i$`, desc: R`Piecewise-linear hat basis function with local support.`, part: 'Discretizations' }
        ]
      },

      // 07. Side-by-Side Comparison Arena
      {
        id: 'compare-methods',
        partId: 'part-1',
        layout: 'lab-wide',
        labId: 'compare-arena-lab',
        title: R`All Three Become $A\mathbf{x}=\mathbf{b}$`,
        plainTitle: 'FDM vs FVM vs FEM Matrix Arena',
        lectureBadges: ['Matrix Anatomy'],
        contentHtml: R`
          <span><strong>FDM:</strong> $u_i$ (5-pt) &nbsp;·&nbsp; <strong>FVM:</strong> $\bar{u}_i$ (5-pt flux) &nbsp;·&nbsp; <strong>FEM:</strong> $U_j$ (9-pt $Q_1$)</span>
          <span>Sparsity, symmetry, and $\kappa(A)$ dictate the linear solver.</span>
        `,
        symbols: [
          { sym: R`$\mathrm{nnz}(A)$`, desc: R`Total number of stored nonzero matrix entries.`, part: 'Discretizations' },
          { sym: R`$\kappa(A)$`, desc: R`Condition number $\|A\|\|A^{-1}\|$; scales as $\mathcal{O}(h^{-2})$ for 2nd-order PDEs.`, part: 'Discretizations' }
        ]
      },

      // 08. Sparse Storage Formats
      {
        id: 'sparse-formats',
        partId: 'part-2',
        layout: 'split',
        labId: 'sparse-storage-lab',
        title: 'Sparsity & Storage: COO, CSR, CSC',
        plainTitle: 'Sparse Matrix Storage',
        lectureBadges: ['PETSc MatAIJ'],
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Storage Cost ($N$ DOFs, $\mathrm{nnz} \sim cN$)</div>
            <div>$$\begin{aligned} \text{Dense:} &\;\; N^2 \text{ floats} \\ \text{CSR / CSC:} &\;\; \mathrm{nnz} \text{ floats} + (\mathrm{nnz}+N+1) \text{ ints} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>COO:</strong> triplets <code>(row, col, val)</code> for flexible assembly.</li>
            <li><strong>CSR (PETSc <code>MATAIJ</code>):</strong> contiguous rows for fast $A\mathbf{x}$ products.</li>
            <li><strong>CSC:</strong> contiguous columns used by sparse direct solvers (UMFPACK, SuperLU).</li>
          </ul>
          <div class="spec-strip">
            <span class="spec-item"><span class="spec-k">PETSc</span><span class="spec-v">-mat_type aij</span></span>
            <span class="spec-item"><span class="spec-k">SpMV</span><span class="spec-v">O(nnz)</span></span>
          </div>
        `,
        symbols: [
          { sym: R`<code>CSR</code>`, desc: R`Compressed Sparse Row: <code>row_ptr</code>, <code>col_idx</code>, <code>val</code> (PETSc default <code>MatAIJ</code>).`, part: 'Sparse & Direct' },
          { sym: R`<code>COO</code>`, desc: R`Coordinate list of <code>(i, j, v)</code> triplets used during assembly.`, part: 'Sparse & Direct' },
          { sym: R`<code>CSC</code>`, desc: R`Compressed Sparse Column: column pointers for sparse LU/QR.`, part: 'Sparse & Direct' }
        ]
      },

      // 09. Direct Solvers I: LU & Cholesky
      {
        id: 'lu-cholesky',
        partId: 'part-2',
        layout: 'split',
        labId: 'lu-cholesky-lab',
        title: 'Direct I: LU & Cholesky',
        plainTitle: 'LU & Cholesky Factorizations',
        lectureBadges: ['PETSc -pc_type lu | cholesky'],
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">General vs. SPD Factorization</div>
            <div>$$\begin{aligned} PA &= LU \;\Longrightarrow\; L\mathbf{y}=P\mathbf{b},\; U\mathbf{x}=\mathbf{y} \\ A &= LL^\top \quad (\text{SPD: } \tfrac{1}{2}\text{ flops, } \tfrac{1}{2}\text{ RAM}) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Pivoting $P$:</strong> required for indefinite saddle points and non-diagonally-dominant systems.</li>
            <li><strong>Cholesky break:</strong> fails immediately on non-symmetric advection or negative pivots.</li>
          </ul>
          <div class="spec-strip">
            <span class="spec-item"><span class="spec-k">PETSc</span><span class="spec-v">-ksp_type preonly -pc_type lu</span></span>
            <span class="spec-item"><span class="spec-k">Packages</span><span class="spec-v">MUMPS · SuperLU_DIST</span></span>
          </div>
        `,
        symbols: [
          { sym: R`$PA=LU$`, desc: R`Gaussian elimination with partial pivoting permutation $P$.`, part: 'Sparse & Direct' },
          { sym: R`$LL^\top$`, desc: R`Cholesky factorization for symmetric positive definite (SPD) matrices.`, part: 'Sparse & Direct' },
          { sym: R`<code>preonly</code>`, desc: R`PETSc KSP applying the preconditioner (e.g., direct LU) once.`, part: 'PETSc' }
        ]
      },

      // 10. Direct Solvers II: QR & Orthogonalization
      {
        id: 'qr-factorization',
        partId: 'part-2',
        layout: 'split',
        labId: 'qr-lab',
        title: 'Direct II: QR & Orthogonalization',
        plainTitle: 'QR & Orthogonalization',
        lectureBadges: ['Householder · Givens · Gram-Schmidt'],
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Orthogonal Factorization</div>
            <div>$$A = QR,\quad Q^\top Q = I \;\Longrightarrow\; R\mathbf{x} = Q^\top\mathbf{b}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Reflectors &amp; Rotations</div>
            <div>$$H = I - 2\frac{\mathbf{v}\mathbf{v}^\top}{\mathbf{v}^\top\mathbf{v}}, \qquad G(\theta)=\begin{bmatrix}c & -s \\ s & c\end{bmatrix}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Conditioning:</strong> avoids squaring $\kappa(A)$ in least-squares ($A^\top A$).</li>
            <li><strong>Krylov link:</strong> Modified Gram-Schmidt + Givens QR power GMRES Arnoldi steps.</li>
          </ul>
          <div class="spec-strip">
            <span class="spec-item"><span class="spec-k">PETSc</span><span class="spec-v">-pc_type qr (SuiteSparseQR)</span></span>
          </div>
        `,
        symbols: [
          { sym: R`$A=QR$`, desc: R`Factorization into orthogonal $Q$ and upper triangular $R$.`, part: 'Sparse & Direct' },
          { sym: R`$H, G(\theta)$`, desc: R`Householder reflector (zeros column) and Givens rotation (zeros single entry).`, part: 'Sparse & Direct' },
          { sym: R`$\text{MGS}$`, desc: R`Modified Gram-Schmidt orthogonalization used inside Arnoldi/GMRES.`, part: 'Sparse & Direct' }
        ]
      },

      // 11. Fill-In & Reordering
      {
        id: 'fillin-reordering',
        partId: 'part-2',
        layout: 'lab-wide',
        labId: 'reordering-lab',
        title: 'Sparse Fill-In & Graph Reordering',
        plainTitle: 'Fill-In & Reordering',
        lectureBadges: ['RCM · AMD · Nested Dissection'],
        contentHtml: R`
          <span><strong>Symmetric permutation:</strong> $PAP^\top = LU$ &nbsp;·&nbsp; Eliminating high-degree nodes creates cliques (fill-in).</span>
          <span>PETSc: <code>-pc_factor_mat_ordering_type rcm | amd | nd</code></span>
        `,
        symbols: [
          { sym: R`$PAP^\top$`, desc: R`Symmetric renumbering of mesh DOFs preserving symmetry and eigenvalues.`, part: 'Sparse & Direct' },
          { sym: R`<code>RCM</code>`, desc: R`Reverse Cuthill-McKee ordering: minimizes matrix bandwidth.`, part: 'Sparse & Direct' },
          { sym: R`<code>AMD / ND</code>`, desc: R`Approximate Minimum Degree and Nested Dissection: minimize LU fill-in.`, part: 'Sparse & Direct' }
        ]
      },

      // 12. Krylov Subspace Methods
      {
        id: 'iterative-krylov',
        partId: 'part-3',
        layout: 'split',
        labId: 'krylov-lab',
        title: 'Krylov Solvers: CG, GMRES & BiCGSTAB',
        plainTitle: 'Krylov Subspace Solvers',
        lectureBadges: ['PETSc KSP'],
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Krylov Subspace (Only Matrix-Vector $A\mathbf{v}$)</div>
            <div>$$\mathcal{K}_m(A,\mathbf{r}_0) = \operatorname{span}\{\mathbf{r}_0, A\mathbf{r}_0, \dots, A^{m-1}\mathbf{r}_0\}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>CG (SPD):</strong> minimizes $\|\mathbf{e}_k\|_A$; 3-term recurrence; fails if $A \neq A^\top$.</li>
            <li><strong>GMRES($m$) (General):</strong> minimizes $\|\mathbf{r}_k\|_2$ via Arnoldi + Givens QR; stores $m$ vectors.</li>
            <li><strong>BiCGSTAB (General):</strong> constant memory; non-monotone residuals.</li>
          </ul>
          <div class="spec-strip">
            <span class="spec-item"><span class="spec-k">PETSc</span><span class="spec-v">-ksp_type cg | gmres | bicgstab</span></span>
          </div>
        `,
        symbols: [
          { sym: R`$\mathcal{K}_m$`, desc: R`Order-$m$ Krylov subspace built strictly from matrix-vector products $A\mathbf{v}$.`, part: 'Krylov & PETSc' },
          { sym: R`<code>cg</code>`, desc: R`Conjugate Gradient: optimal iterative solver for SPD matrices.`, part: 'PETSc' },
          { sym: R`<code>gmres</code>`, desc: R`Generalized Minimal Residual: workhorse solver for non-symmetric PDEs.`, part: 'PETSc' }
        ]
      },

      // 13. Preconditioning
      {
        id: 'preconditioning',
        partId: 'part-3',
        layout: 'split',
        labId: 'precond-lab',
        title: 'Preconditioning: Clustering the Spectrum',
        plainTitle: 'Preconditioning & Spectrum',
        lectureBadges: ['PETSc PC'],
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Left / Right Preconditioned System</div>
            <div>$$M^{-1}A\mathbf{x} = M^{-1}\mathbf{b}, \qquad A M^{-1}\mathbf{y} = \mathbf{b}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Design Goal</div>
            <div>$$M \approx A,\quad \kappa(M^{-1}A) \ll \kappa(A),\quad \lambda(M^{-1}A) \to 1$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Cheap local:</strong> Jacobi ($D^{-1}$), SSOR, ILU($k$) (drops fill beyond level $k$).</li>
            <li><strong>Scalable global:</strong> Multigrid couples all scales across the domain.</li>
          </ul>
          <div class="spec-strip">
            <span class="spec-item"><span class="spec-k">PETSc</span><span class="spec-v">-pc_type jacobi | sor | ilu | gamg</span></span>
          </div>
        `,
        symbols: [
          { sym: R`$M^{-1}$`, desc: R`Preconditioner operator approximating $A^{-1}$ cheaply.`, part: 'Krylov & PETSc' },
          { sym: R`<code>ILU(k)</code>`, desc: R`Incomplete LU factorization keeping only fill entries up to level $k$.`, part: 'PETSc' }
        ]
      },

      // 14. Multigrid
      {
        id: 'multigrid',
        partId: 'part-3',
        layout: 'split',
        labId: 'multigrid-lab',
        title: R`Multigrid: Breaking $\mathcal{O}(h^{-2})$ Scaling`,
        plainTitle: 'Multigrid & O(N) Scaling',
        lectureBadges: ['PETSc -pc_type gamg | hypre'],
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Two-Grid V-Cycle</div>
            <div>$$\begin{aligned} \mathbf{r}_{2h} &= R(\mathbf{b}_h - A_h\mathbf{u}_h) \\ A_{2h}\mathbf{e}_{2h} &= \mathbf{r}_{2h}, \qquad \mathbf{u}_h \leftarrow \mathbf{u}_h + P\mathbf{e}_{2h} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Smoother (Jacobi/GS):</strong> eliminates high-frequency error in 2 sweeps.</li>
            <li><strong>Coarse grid ($2h$):</strong> smooth error looks oscillatory on $2h$ and disappears in 1 solve.</li>
            <li><strong>Result:</strong> mesh-independent iterations $\implies \mathcal{O}(N)$ total cost.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$R, P$`, desc: R`Restriction (fine $\to$ coarse) and Prolongation (coarse $\to$ fine) transfer operators.`, part: 'Krylov & PETSc' },
          { sym: R`<code>gamg</code>`, desc: R`PETSc native Geometric-Algebraic Multigrid preconditioner.`, part: 'PETSc' }
        ]
      },

      // 15. PETSc Live Workbench
      {
        id: 'petsc-workbench',
        partId: 'part-3',
        layout: 'lab-wide',
        labId: 'petsc-workbench-lab',
        title: 'PETSc Live Solver Workbench',
        plainTitle: 'PETSc Live Workbench',
        lectureBadges: ['Discretization × KSP × PC'],
        contentHtml: R`
          <span>Pick any discretization, <code>-ksp_type</code>, and <code>-pc_type</code> to run the live solver and test compatibility.</span>
        `,
        symbols: [
          { sym: R`<code>-ksp_type</code>`, desc: R`Selects Krylov outer iteration (<code>cg</code>, <code>gmres</code>, <code>bicgstab</code>, <code>minres</code>, <code>preonly</code>).`, part: 'PETSc' },
          { sym: R`<code>-pc_type</code>`, desc: R`Selects preconditioner or direct factorizer (<code>ilu</code>, <code>gamg</code>, <code>lu</code>, <code>cholesky</code>, <code>qr</code>).`, part: 'PETSc' }
        ]
      },

      // 16. Closing Decision Matrix & References
      {
        id: 'closing',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'PETSc Decision Matrix & References',
        plainTitle: 'Decision Matrix & References',
        overviewHint: 'Cheat Sheet & Texts',
        symbols: []
      }
    ],

    decisionRows: [
      { kind: 'SPD (Diffusion / Elasticity FEM)', direct: '-ksp_type preonly -pc_type cholesky', iterative: '-ksp_type cg -pc_type gamg' },
      { kind: 'Non-Sym (FDM / FVM / FEM Adv)', direct: '-ksp_type preonly -pc_type lu (MUMPS)', iterative: '-ksp_type gmres -pc_type ilu | hypre' },
      { kind: 'Sym Indefinite (Stokes / Mixed)', direct: '-ksp_type preonly -pc_type lu', iterative: '-ksp_type minres -pc_type fieldsplit' },
      { kind: 'Ill-Conditioned / Least-Squares', direct: '-ksp_type preonly -pc_type qr', iterative: '-ksp_type lsqr -pc_type jacobi' }
    ],

    allSymbols: [
      { sym: R`$\nu$`, desc: R`CFL number $\nu = c\Delta t / \Delta x$ (explicit upwind stable iff $0 \le \nu \le 1$).`, part: 'Discretizations' },
      { sym: R`$u_i^n,\;\bar{u}_i,\;U_j$`, desc: R`Pointwise FDM, cell-averaged FVM, and nodal Galerkin FEM unknowns.`, part: 'Discretizations' },
      { sym: R`$M, C, K$`, desc: R`FEM mass (SPD), convection (skew), and stiffness (SPD) matrices.`, part: 'Discretizations' },
      { sym: R`<code>COO / CSR / CSC</code>`, desc: R`Sparse matrix storage formats; PETSc <code>MATAIJ</code> uses CSR.`, part: 'Sparse & Direct' },
      { sym: R`$PA=LU,\; LL^\top$`, desc: R`Direct pivoted LU and SPD Cholesky factorizations.`, part: 'Sparse & Direct' },
      { sym: R`$A=QR$`, desc: R`Orthogonal factorization via Householder reflectors or Givens rotations.`, part: 'Sparse & Direct' },
      { sym: R`<code>RCM / AMD / ND</code>`, desc: R`Graph orderings reducing bandwidth and LU fill-in in $PAP^\top$.`, part: 'Sparse & Direct' },
      { sym: R`$\mathcal{K}_m(A,\mathbf{r}_0)$`, desc: R`Krylov subspace underlying CG, MINRES, GMRES, and BiCGSTAB.`, part: 'Krylov & PETSc' },
      { sym: R`$M^{-1}A$`, desc: R`Preconditioned operator engineered to cluster eigenvalues near $1$.`, part: 'Krylov & PETSc' },
      { sym: R`<code>-ksp_type</code>`, desc: R`PETSc Krylov solver flag (<code>cg</code>, <code>gmres</code>, <code>bicgstab</code>, <code>minres</code>, <code>preonly</code>).`, part: 'PETSc' },
      { sym: R`<code>-pc_type</code>`, desc: R`PETSc preconditioner flag (<code>jacobi</code>, <code>sor</code>, <code>ilu</code>, <code>gamg</code>, <code>lu</code>, <code>cholesky</code>, <code>qr</code>).`, part: 'PETSc' }
    ],

    references: [
      {
        kind: 'Software Manual',
        title: 'PETSc/TAO Users Manual (KSP, PC & Mat)',
        citation: 'Balay, Abhyankar, Adams, Benson, Brown, Brune, Buschelman et al., Argonne National Laboratory.',
        url: 'https://petsc.org/release/manual/ksp/',
        linkLabel: 'PETSc Docs'
      },
      {
        kind: 'Sparse Iterative Solvers',
        title: 'Iterative Methods for Sparse Linear Systems (2nd ed.)',
        citation: 'Yousef Saad, SIAM, 2003.',
        url: 'https://www-users.cse.umn.edu/~saad/IterMethBook_2ndEd.pdf',
        linkLabel: 'Open Book'
      },
      {
        kind: 'Numerical Linear Algebra',
        title: 'Numerical Linear Algebra',
        citation: 'Lloyd N. Trefethen & David Bau III, SIAM, 1997.',
        url: 'https://epubs.siam.org/doi/book/10.1137/1.9780898719574',
        linkLabel: 'SIAM'
      },
      {
        kind: 'Sparse Direct Solvers',
        title: 'Direct Methods for Sparse Linear Systems',
        citation: 'Timothy A. Davis, SIAM, 2006.',
        url: 'https://epubs.siam.org/doi/book/10.1137/1.9780898718881',
        linkLabel: 'SIAM'
      },
      {
        kind: 'FVM & FEM Foundations',
        title: 'Finite Volume Methods for Hyperbolic Problems · The Finite Element Method',
        citation: 'Randall J. LeVeque (Cambridge, 2002) · Thomas J. R. Hughes (Dover, 2000).',
        url: 'https://hanfengzhai.com/note',
        linkLabel: 'Notes'
      }
    ]
  };
})();
