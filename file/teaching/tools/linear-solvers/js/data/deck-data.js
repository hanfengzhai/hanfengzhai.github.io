(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const R = String.raw;

  EduDeck.DECK_DATA = {
    meta: {
      storageKey: 'edudeck_linear_solvers_theme_v2',
      defaultTheme: 'light',
      brandCode: 'LIN-SOLV',
      kicker: 'Educational Tools · Numerical Linear Algebra',
      tag: 'Computational Methods Studio',
      title: 'Linear Solvers',
      subtitle: 'Solving <span class="nowrap">$Ax = b$</span> at scale: how conditioning, sparsity, Krylov steps, and PETSc preconditioners make giant systems fast.',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      heroAriaLabel: 'Live sparse lattice and Krylov energy trajectory canvas',
      heroCtaLabel: 'Start Deck →',
      heroSecondaryCta: {
        label: 'PETSc Composer',
        targetId: 'petsc-composer'
      },
      heroHint: 'Move pointer across the stage to perturb x0 and watch Krylov trajectories converge.',
      heroLinks: [
        {
          label: 'PETSc Manual',
          href: 'https://petsc.org/release/manual/',
          external: true
        },
        {
          label: 'Linear Algebra Notes (PDF)',
          href: 'https://hanfengzhai.com/file/teaching/notes/ME300A_LinAlg.pdf',
          external: true
        },
        {
          label: 'Numerical Methods Notes (PDF)',
          href: 'https://hanfengzhai.com/file/teaching/notes/ME300C_NumMeth.pdf',
          external: true
        }
      ],
      homeHref: 'https://hanfengzhai.com/note',
      homeLabel: 'Home',
      homeLabelShort: 'Home',
      overviewKicker: 'Deck Navigator',
      overviewTitle: 'Linear Solvers Map (20 Slides)',
      helpFoot: 'Tip: Adjust sliders, toggle PETSc flags, or inspect sparse buffers directly in each lab. Manual interaction pauses autoplay automatically.',
      signoffKicker: 'Linear Solvers Studio',
      signoffHeading: 'Ready to solve.',
      signoffSub: 'Press <kbd>S</kbd> for the symbol glossary, <kbd>G</kbd> for the overview grid, or <kbd>T</kbd> for studio mode.'
    },

    parts: {
      intro: {
        label: 'The Problem',
        shortLabel: 'Problem',
        legendLabel: 'Problem'
      },
      'part-1': {
        label: 'Part I · Conditioning & Direct Tools',
        shortLabel: 'Part I · Direct',
        legendLabel: 'Part I: Direct'
      },
      'part-2': {
        label: 'Part II · Exploiting Sparsity',
        shortLabel: 'Part II · Sparse',
        legendLabel: 'Part II: Sparse'
      },
      'part-3': {
        label: 'Part III · Iterative & Krylov Tools',
        shortLabel: 'Part III · Krylov',
        legendLabel: 'Part III: Krylov'
      },
      'part-4': {
        label: 'Part IV · Preconditioning the Spectrum',
        shortLabel: 'Part IV · Precond',
        legendLabel: 'Part IV: Precond'
      },
      synthesis: {
        label: 'Solving in PETSc',
        shortLabel: 'PETSc',
        legendLabel: 'PETSc'
      }
    },

    slides: [
      /* 01 · Hero */
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-sparse-krylov',
        title: 'Linear Solvers',
        plainTitle: 'Linear Solvers',
        subtitle: 'Solving <span class="nowrap">$Ax = b$</span> at scale: how conditioning, sparsity, Krylov steps, and PETSc preconditioners make giant systems fast.',
        overviewHint: 'Title & Live Krylov Canvas',
        symbols: []
      },

      /* 02 · The Problem: Solving Ax = b at Scale (Bento) */
      {
        id: 'landscape',
        partId: 'intro',
        layout: 'bento',
        labId: 'complexity-scaling',
        title: 'The problem: solving Ax = b at scale',
        plainTitle: 'The problem: solving Ax = b',
        lead: 'To solve $Ax = b$ as size $n$ grows, sparsity, symmetry, and conditioning dictate which tools work.',
        overviewHint: 'Solving Ax = b: Scaling Bottlenecks',
        contentHtml: R`
          <article class="bento-card">
            <span class="bento-card-kicker">01 · Small &amp; Dense</span>
            <h3 class="bento-card-title">Direct: LU, Cholesky, QR</h3>
            <p class="bento-card-body">Exact splitting for small dense systems ($\mathcal{O}(n^3)$ work).</p>
          </article>
          <article class="bento-card">
            <span class="bento-card-kicker">02 · Large &amp; Sparse</span>
            <h3 class="bento-card-title">Exploit nnz &amp; Reorder</h3>
            <p class="bento-card-body">Smart row ordering keeps factors lean: $\mathcal{O}(n^{3/2})$ in 2D, $\mathcal{O}(n^2)$ in 3D.</p>
          </article>
          <article class="bento-card">
            <span class="bento-card-kicker">03 · Too Big to Factor</span>
            <h3 class="bento-card-title">Krylov: CG, MINRES, GMRES</h3>
            <p class="bento-card-body">Improve a guess step by step with fast $\mathcal{O}(\mathrm{nnz})$ products.</p>
          </article>
          <article class="bento-card">
            <span class="bento-card-kicker">04 · Ill-Conditioned</span>
            <h3 class="bento-card-title">Precondition: ILU, GAMG, ASM</h3>
            <p class="bento-card-body">Reshape the spectrum near $1$ so solvers finish in <span class="nowrap">$\mathcal{O}(n)$.</span></p>
          </article>
        `,
        symbols: [
          {
            sym: R`$n, \mathrm{nnz}$`,
            short: 'Size & nonzeros',
            desc: R`System dimension $n$ and total stored nonzero entries $\mathrm{nnz}(A)$.`
          },
          {
            sym: R`$\kappa_2(A)$`,
            short: 'Condition number',
            desc: R`Spectral ratio $\sigma_1 / \sigma_n$ governing error sensitivity and Krylov convergence.`
          }
        ]
      },

      /* 03 · Part I: SVD & Conditioning (Diagnose Ax = b first) */
      {
        id: 'conditioning-svd',
        partId: 'part-1',
        layout: 'split',
        labId: 'conditioning-svd-lab',
        title: 'How sensitive is Ax = b? SVD &amp; conditioning',
        plainTitle: 'SVD & conditioning',
        overviewHint: 'Singular Values, κ₂ & Tikhonov',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-ksp_compute_singularvalues</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Condition Bound</span>
            <div class="eq-math">$$\begin{aligned} A &= U\Sigma V^\top, \qquad \kappa_2(A) = \frac{\sigma_1}{\sigma_n} \\[4pt] \frac{\|\delta x\|}{\|x\|} &\le \kappa_2(A)\frac{\|\delta b\|}{\|b\|} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Sensitivity rule:</strong> a condition number of $10^k$ roughly wipes out $k$ answer digits.</li>
            <li><strong>Tikhonov damping:</strong> a small $\lambda$ tames tiny singular values so noise stays quiet.</li>
          </ul>
          <details class="math-drawer">
            <summary>Tikhonov Spectral Filter</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$x_\lambda = \sum_{i=1}^{n}\frac{\sigma_i}{\sigma_i^2 + \lambda^2}(u_i^\top b)\,v_i$$</div>
              <p>Minimizes $\|Ax - b\|_2^2 + \lambda^2\|x\|_2^2$ by attenuating modes with <span class="nowrap">$\sigma_i \ll \lambda$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$U, \Sigma, V$`,
            short: 'SVD factors',
            desc: R`Orthogonal singular vector bases $U, V$ and diagonal singular values $\sigma_1 \ge \dots \ge \sigma_n \ge 0$.`
          },
          {
            sym: R`$\lambda$`,
            short: 'Tikhonov parameter',
            desc: R`Regularization weight filtering singular modes via $\sigma_i^2 / (\sigma_i^2 + \lambda^2)$.`
          }
        ]
      },

      /* 04 · Part I: LU & Partial Pivoting */
      {
        id: 'lu-pivoting',
        partId: 'part-1',
        layout: 'split',
        labId: 'lu-pivoting-lab',
        title: 'LU &amp; partial pivoting',
        plainTitle: 'LU & partial pivoting',
        overviewHint: 'PA = LU & Growth Factor',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-ksp_type preonly</code>
            <code class="flag-pill">-pc_type lu</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Factorization</span>
            <div class="eq-math">$$PA = LU, \qquad \frac{2}{3}n^3\text{ flops}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Swap rows first:</strong> picking the biggest pivot stops rounding errors from blowing up.</li>
            <li><strong>Factor once:</strong> solving for a new right-hand side takes only $2n^2$ work.</li>
          </ul>
          <details class="math-drawer">
            <summary>Backward Error &amp; Growth Factor</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \frac{\|\Delta A\|_\infty}{\|A\|_\infty} &\le c_n\,\rho_n\,\varepsilon_{\mathrm{mach}} \\[4pt] \rho_n &= \frac{\max_{i,j,k}|a_{ij}^{(k)}|}{\max_{i,j}|a_{ij}|} \end{aligned}$$</div>
              <p>Partial pivoting keeps growth $\rho_n = \mathcal{O}(1)$ in practice, with worst case <span class="nowrap">$2^{n-1}$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$P, L, U$`,
            short: 'Permutation & factors',
            desc: R`Row permutation $P$, unit lower triangular $L$, and upper triangular $U$ satisfying $PA = LU$.`
          },
          {
            sym: R`$\rho_n$`,
            short: 'Growth factor',
            desc: R`Peak ratio of intermediate elimination entries to $\max |a_{ij}|$ controlling backward stability.`
          },
          {
            sym: R`$\varepsilon_{\mathrm{mach}}$`,
            short: 'Machine epsilon',
            desc: R`IEEE-754 double-precision unit roundoff ($\approx 1.11 \times 10^{-16}$).`
          }
        ]
      },

      /* 04 · Part I: Cholesky (SPD) */
      {
        id: 'cholesky-spd',
        partId: 'part-1',
        layout: 'split',
        labId: 'cholesky-spd-lab',
        title: 'Cholesky (SPD)',
        plainTitle: 'Cholesky (SPD)',
        overviewHint: 'LLᵀ, LDLᵀ & Energy Bowl',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-pc_type cholesky</code>
            <code class="flag-pill">-mat_type sbaij</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">SPD Factor</span>
            <div class="eq-math">$$\begin{aligned} A &= A^\top \succ 0 \;\Longrightarrow\; A = L L^\top \\[4pt] \text{Cost} &= \tfrac{1}{3}n^3\text{ flops} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Half the work:</strong> symmetry cuts both time and memory in half.</li>
            <li><strong>Naturally safe:</strong> every pivot stays positive, so row swaps are unnecessary.</li>
          </ul>
          <details class="math-drawer">
            <summary>Column Recursion &amp; Root-Free LDLᵀ</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} L_{kk} &= \sqrt{A_{kk} - \sum_{j=1}^{k-1} L_{kj}^2} \\[4pt] L_{ik} &= \frac{1}{L_{kk}}\!\left(A_{ik} - \sum_{j=1}^{k-1} L_{ij} L_{kj}\right) \end{aligned}$$</div>
              <p>First non-positive radicand signals indefiniteness; root-free $LDL^\top$ avoids square roots.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\phi(x)$`,
            short: 'Quadratic energy',
            desc: R`Strictly convex bowl $\frac{1}{2}x^\top A x - b^\top x$ whose unique minimizer solves $Ax = b$.`
          },
          {
            sym: R`$L, D$`,
            short: 'Cholesky & diagonal',
            desc: R`Lower triangular factor $L$ ($LL^\top$) or unit lower $L$ plus diagonal $D$ ($LDL^\top$).`
          }
        ]
      },

      /* 05 · Part I: QR Orthogonalization */
      {
        id: 'qr-orthog',
        partId: 'part-1',
        layout: 'split',
        labId: 'qr-orthog-lab',
        title: 'QR orthogonalization',
        plainTitle: 'QR orthogonalization',
        overviewHint: 'Householder, Givens, CGS & MGS',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-pc_type qr</code>
            <code class="flag-pill">-pc_factor_mat_solver_type spqr</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Householder QR</span>
            <div class="eq-math">$$\begin{aligned} A &= QR, \qquad Q^\top Q = I \\[4pt] H &= I - 2\frac{vv^\top}{v^\top v} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Safe sensitivity:</strong> rigid rotations $Q$ avoid squaring <span class="nowrap">$\kappa_2(A)$.</span></li>
            <li><strong>Mirror steps:</strong> Householder reflections stay accurate to full machine precision.</li>
          </ul>
          <details class="math-drawer">
            <summary>Orthogonality Loss Across Algorithms</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\|Q^\top Q - I\|_F \sim \begin{cases} \mathcal{O}(\varepsilon_{\mathrm{mach}}) & \text{Householder / Givens} \\ \mathcal{O}(\kappa_2(A)\,\varepsilon_{\mathrm{mach}}) & \text{MGS} \\ \mathcal{O}(\kappa_2(A)^2\,\varepsilon_{\mathrm{mach}}) & \text{CGS} \end{cases}$$</div>
              <p>Normal equations square $\kappa_2(A)$; Householder and Givens remain backward stable.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$Q, R$`,
            short: 'Orthogonal & triangular',
            desc: R`Orthonormal columns $Q^\top Q = I$ and upper triangular $R$ solving $\min_x \|Ax - b\|_2$.`
          },
          {
            sym: R`$H, G$`,
            short: 'Householder & Givens',
            desc: R`Orthogonal reflector $H = I - 2vv^\top/(v^\top v)$ and plane rotation $G(i,j,\theta)$.`
          }
        ]
      },

      /* 07 · Part II: Sparse Storage Formats */
      {
        id: 'sparse-formats',
        partId: 'part-2',
        layout: 'split',
        labId: 'sparse-formats-lab',
        title: 'Sparse storage formats',
        plainTitle: 'Sparse storage formats',
        overviewHint: 'COO, CSR, CSC, BSR & PETSc Mat',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-mat_type seqaij</code>
            <code class="flag-pill">-mat_type baij</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">CSR &amp; SpMV</span>
            <div class="eq-math">$$\begin{aligned} \text{CSR} &: (\texttt{row\_ptr},\;\texttt{col\_idx},\;\texttt{val}) \\[4pt] I_{\mathrm{SpMV}} &\approx \frac{2\,\mathrm{nnz}}{12\,\mathrm{nnz} + 12n} \lt 0.17\;\frac{\text{flop}}{\text{byte}} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Skip zeros (CSR):</strong> packs nonzero rows together for fast <span class="nowrap">$y = Ax$.</span></li>
            <li><strong>Group blocks (BSR):</strong> stores tiny $b \times b$ tiles together to save index lookups.</li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$\mathrm{nnz}$`,
            short: 'Nonzero count',
            desc: R`Number of explicitly stored nonzero entries; storage scales as $\mathcal{O}(\mathrm{nnz} + n)$.`
          },
          {
            sym: R`$I_{\mathrm{SpMV}}$`,
            short: 'Arithmetic intensity',
            desc: 'Flops executed per byte transferred from DRAM; SpMV sits below hardware compute roofs.'
          }
        ]
      },

      /* 08 · Part II: Elimination Fill-In */
      {
        id: 'fill-in-graph',
        partId: 'part-2',
        layout: 'split',
        labId: 'fill-in-graph-lab',
        title: 'Elimination fill-in',
        plainTitle: 'Elimination fill-in',
        overviewHint: 'Clique Fill & Arrow vs. Lattice',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-mat_view draw</code>
            <code class="flag-pill">-ksp_view</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Clique Rule</span>
            <div class="eq-math">$$\begin{aligned} \text{Eliminate } v_k &\;\Longrightarrow\; \text{clique on } \mathrm{Adj}(v_k) \\[4pt] \mathrm{Fill} &= \frac{\mathrm{nnz}(L+U)}{\mathrm{nnz}(A)} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Hub first:</strong> eliminating a busy node links all its neighbors, filling the matrix.</li>
            <li><strong>Leaves first:</strong> eliminating outer nodes first creates zero extra nonzeros.</li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$\mathrm{Adj}(v_k)$`,
            short: 'Active neighbors',
            desc: R`Uneliminated vertices adjacent to $v_k$ at elimination step $k$, turned into a clique.`
          },
          {
            sym: R`$\mathrm{Fill}$`,
            short: 'Fill-in ratio',
            desc: R`Ratio $\mathrm{nnz}(L+U)/\mathrm{nnz}(A)$ measuring factor memory growth over original $A$.`
          }
        ]
      },

      /* 09 · Part II: Fill-Reducing Reorderings */
      {
        id: 'reordering',
        partId: 'part-2',
        layout: 'split',
        labId: 'reordering-lab',
        title: 'Fill-reducing reorderings',
        plainTitle: 'Fill-reducing reorderings',
        overviewHint: 'PAPᵀ: RCM, AMD & Nested Dissection',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-pc_factor_mat_ordering_type nd</code>
            <code class="flag-pill">-pc_factor_mat_solver_type mumps</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Symmetric Permutation</span>
            <div class="eq-math">$$\begin{aligned} (P A P^\top)(P x) &= P b, \qquad P^\top P = I \\[4pt] \mathrm{nnz}(L)_{\text{ND, 2D}} &= \mathcal{O}(n\log n) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>RCM &amp; AMD:</strong> renumber nodes to pull nonzeros tight around the diagonal.</li>
            <li><strong>Nested dissection:</strong> split the graph in half repeatedly for parallel solves.</li>
          </ul>
          <details class="math-drawer">
            <summary>2D vs. 3D Separator Complexity</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{2D graph: } &\mathcal{O}(n\log n)\text{ nnz},\quad \mathcal{O}(n^{3/2})\text{ flops} \\[4pt] \text{3D graph: } &\mathcal{O}(n^{4/3})\text{ nnz},\quad \mathcal{O}(n^2)\text{ flops} \end{aligned}$$</div>
              <p>Distributed <code>mpiaij</code> direct solves delegate to MUMPS or SuperLU_DIST.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\beta(A)$`,
            short: 'Half-bandwidth',
            desc: R`Maximum index distance $\max |i - j|$ over nonzeros, directly minimized by RCM.`
          },
          {
            sym: R`$P A P^\top$`,
            short: 'Symmetric reordering',
            desc: 'Simultaneous row and column permutation preserving symmetry and positive definiteness.'
          }
        ]
      },

      /* 10 · Part III: Stationary Splittings */
      {
        id: 'stationary-smoothers',
        partId: 'part-3',
        layout: 'split',
        labId: 'stationary-smoothers-lab',
        title: 'Stationary splittings',
        plainTitle: 'Stationary splittings',
        overviewHint: 'Jacobi, GS, SOR & Eigenmodes',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-pc_type jacobi</code>
            <code class="flag-pill">-pc_type sor</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Matrix Splitting</span>
            <div class="eq-math">$$\begin{aligned} A &= M - N, \qquad \rho(M^{-1}N) \lt 1 \\[4pt] x^{(k+1)} &= M^{-1}N x^{(k)} + M^{-1}b \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Shrinking error:</strong> fixed updates converge when every error multiplier stays under <span class="nowrap">$1$.</span></li>
            <li><strong>Great smoothers:</strong> damped Jacobi rapidly irons out jagged ripples for multigrid.</li>
          </ul>
          <details class="math-drawer">
            <summary>Jacobi, Gauss-Seidel &amp; Optimal SOR</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} M_{\mathrm{J}} &= D, \qquad M_{\mathrm{GS}} = D + L \\[4pt] M_{\mathrm{SOR}} &= \tfrac{1}{\omega}D + L \\[4pt] \omega_{\mathrm{opt}} &= \frac{2}{1 + \sqrt{1 - \rho_J^2}} \end{aligned}$$</div>
              <p>For $T_n = \mathrm{tridiag}(-1,2,-1)$, weight $\omega = 2/3$ bounds top-half eigenmodes at <span class="nowrap">$1/3$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\rho(G)$`,
            short: 'Spectral radius',
            desc: R`Largest eigenvalue magnitude $\max_i |\lambda_i(M^{-1}N)|$; must satisfy $\rho(G) \lt 1$.`
          },
          {
            sym: R`$\omega$`,
            short: 'Relaxation weight',
            desc: R`Damping or over-relaxation parameter ($\omega \in (0,2)$ required for SOR convergence).`
          }
        ]
      },

      /* 11 · Part III: Conjugate Gradient */
      {
        id: 'conjugate-gradient',
        partId: 'part-3',
        layout: 'split',
        labId: 'cg-vs-sd-lab',
        title: 'Conjugate Gradient',
        plainTitle: 'Conjugate Gradient',
        overviewHint: 'A-Conjugacy & Chebyshev Bound',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-ksp_type cg</code>
            <code class="flag-pill">-ksp_rtol 1e-10</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Energy Bound</span>
            <div class="eq-math">$$\begin{aligned} x_k &= \arg\min_{x \in x_0 + \mathcal{K}_k} \|x - x^*\|_A \\[4pt] \frac{\|e_k\|_A}{\|e_0\|_A} &\le 2\left(\frac{\sqrt{\kappa_2(A)} - 1}{\sqrt{\kappa_2(A)} + 1}\right)^k \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Never backtrack:</strong> $A$-orthogonal steps keep progress clean using just four vectors.</li>
            <li><strong>Square-root speed:</strong> finishes in $\mathcal{O}(\sqrt{\kappa})$ steps, faster when eigenvalues cluster.</li>
          </ul>
          <details class="math-drawer">
            <summary>CG Three-Term Recurrence</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \alpha_k &= \frac{r_k^\top r_k}{p_k^\top A p_k}, \quad x_{k+1} = x_k + \alpha_k p_k \\[4pt] r_{k+1} &= r_k - \alpha_k A p_k, \quad \beta_k = \frac{r_{k+1}^\top r_{k+1}}{r_k^\top r_k} \\[4pt] p_{k+1} &= r_{k+1} + \beta_k p_k \end{aligned}$$</div>
              <p>Exact arithmetic terminates in at most $n$ steps or the count of distinct eigenvalues.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{K}_k(A,r_0)$`,
            short: 'Krylov subspace',
            desc: R`Span $\{r_0, Ar_0, \dots, A^{k-1}r_0\}$ explored using only matrix-vector products.`
          },
          {
            sym: R`$\|e\|_A$`,
            short: 'A-energy norm',
            desc: R`Induced SPD norm $\sqrt{e^\top A e}$ minimized monotonically by CG at every step.`
          },
          {
            sym: R`$p_k$`,
            short: 'Search direction',
            desc: R`$A$-conjugate descent vector satisfying $p_i^\top A p_j = 0$ for all $i \neq j$.`
          }
        ]
      },

      /* 12 · Part III: GMRES & Restarts */
      {
        id: 'gmres-arnoldi',
        partId: 'part-3',
        layout: 'split',
        labId: 'gmres-arnoldi-lab',
        title: 'GMRES &amp; restarts',
        plainTitle: 'GMRES & restarts',
        overviewHint: 'Arnoldi Basis & Restart m',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-ksp_type gmres</code>
            <code class="flag-pill">-ksp_gmres_restart 30</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Arnoldi Minimization</span>
            <div class="eq-math">$$\begin{aligned} A Q_k &= Q_{k+1} \bar{H}_k, \qquad Q_k^\top Q_k = I_k \\[4pt] x_k &= \arg\min_{x \in x_0 + \mathcal{K}_k} \|b - Ax\|_2 \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Steady drop:</strong> full GMRES guarantees the error $\|r_k\|_2$ shrinks every step.</li>
            <li><strong>Restart $m$:</strong> clearing memory every $m$ steps saves RAM, though skewed systems slow down.</li>
          </ul>
          <details class="math-drawer">
            <summary>Hessenberg Least Squares &amp; Cost</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} y_k &= \arg\min_{y \in \mathbb{R}^k}\big\|\,\|r_0\|_2 e_1 - \bar{H}_k y\,\big\|_2 \\[4pt] \text{RAM: } &\mathcal{O}(mn), \qquad \text{Orthog.: } \mathcal{O}(m^2 n) \end{aligned}$$</div>
              <p>Raising skew weight $\gamma$ in $A = A_{\mathrm{sym}} + \gamma S$ spreads imaginary eigenvalues.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$Q_k, \bar{H}_k$`,
            short: 'Arnoldi basis & Hessenberg',
            desc: R`Orthonormal Krylov basis $Q_k$ and $(k+1)\times k$ upper Hessenberg projection $\bar{H}_k$.`
          },
          {
            sym: R`$m$`,
            short: 'GMRES restart length',
            desc: 'Maximum Krylov basis size before restarting (<code>-ksp_gmres_restart</code>, default 30).'
          },
          {
            sym: R`$\gamma$`,
            short: 'Skew-symmetry weight',
            desc: R`Nonsymmetry parameter scaling skew-symmetric term $\gamma S$ ($S^\top = -S$) in $A = A_{\mathrm{sym}} + \gamma S$.`
          }
        ]
      },

      /* 13 · Part III: MINRES (Sym. Indefinite) */
      {
        id: 'minres-indefinite',
        partId: 'part-3',
        layout: 'split',
        labId: 'minres-indefinite-lab',
        title: 'MINRES (sym. indefinite)',
        plainTitle: 'MINRES (sym. indefinite)',
        overviewHint: 'Symmetric Lanczos & Indefinite Spectrum',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-ksp_type minres</code>
            <code class="flag-pill">-ksp_rtol 1e-10</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Symmetric Lanczos</span>
            <div class="eq-math">$$\begin{aligned} A Q_k &= Q_{k+1} \bar{T}_k, \qquad A = A^\top \\[4pt] x_k &= \arg\min_{x \in x_0 + \mathcal{K}_k} \|b - Ax\|_2 \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Mixed signs:</strong> works on symmetric indefinite systems where CG breaks.</li>
            <li><strong>Tiny memory:</strong> symmetry keeps updates to three short vectors.</li>
          </ul>
          <details class="math-drawer">
            <summary>Indefinite Block Structure</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \mathcal{A} &= \begin{bmatrix} K & B^\top \\ B & 0 \end{bmatrix} \\[4pt] \lambda_{\min}(\mathcal{A}) &\lt 0 \lt \lambda_{\max}(\mathcal{A}) \end{aligned}$$</div>
              <p>Eigenvalues span negative and positive intervals; preconditioned MINRES requires SPD <span class="nowrap">$M$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\bar{T}_k$`,
            short: 'Lanczos tridiagonal',
            desc: R`$(k+1)\times k$ symmetric tridiagonal matrix projecting symmetric $A$ onto $\mathcal{K}_k(A, r_0)$.`
          },
          {
            sym: R`$\mathcal{A}$`,
            short: 'Indefinite block matrix',
            desc: R`Symmetric indefinite block matrix $\begin{bmatrix} K & B^\top \\ B & 0 \end{bmatrix}$ with positive and negative eigenvalues.`
          }
        ]
      },

      /* 14 · Part III: BiCGSTAB */
      {
        id: 'bicgstab-short',
        partId: 'part-3',
        layout: 'split',
        labId: 'bicgstab-short-lab',
        title: 'BiCGSTAB',
        plainTitle: 'BiCGSTAB',
        overviewHint: 'O(1) Memory & Dual Matvec',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-ksp_type bcgs</code>
            <code class="flag-pill">-ksp_rtol 1e-10</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Stabilized Update</span>
            <div class="eq-math">$$\begin{aligned} r_k &= \psi_k(A)\,\phi_k(A)\,r_0 \\[4pt] \omega_k &= \frac{(As_k)^\top s_k}{(As_k)^\top (As_k)}, \quad \text{2 SpMVs / iter} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Fixed memory:</strong> solves nonsymmetric systems with a few fixed vectors.</li>
            <li><strong>Bumpy path:</strong> error can jump, and stalls if $\omega_k$ nears zero.</li>
          </ul>
          <details class="math-drawer">
            <summary>BiCGSTAB Update Recursion</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \alpha_k &= \frac{\tilde{r}_0^\top r_k}{\tilde{r}_0^\top A p_k}, \qquad s_k = r_k - \alpha_k A p_k \\[4pt] x_{k+1} &= x_k + \alpha_k p_k + \omega_k s_k \\[4pt] r_{k+1} &= s_k - \omega_k A s_k \end{aligned}$$</div>
              <p>Fixed shadow residual $\tilde{r}_0$ pairs BiCG with a degree-1 residual minimizer.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\omega_k$`,
            short: 'Stabilizing step',
            desc: R`Minimum-residual degree-1 step minimizing $\|s_k - \omega A s_k\|_2$ at each BiCGSTAB iteration.`
          },
          {
            sym: R`$\tilde{r}_0$`,
            short: 'Shadow residual',
            desc: R`Fixed auxiliary vector defining biorthogonal inner products $\tilde{r}_0^\top r_k$.`
          }
        ]
      },

      /* 15 · Part IV: Preconditioning */
      {
        id: 'preconditioning-spectrum',
        partId: 'part-4',
        layout: 'split',
        labId: 'precond-spectrum-lab',
        title: 'Preconditioning',
        plainTitle: 'Preconditioning',
        overviewHint: 'Left vs. Right & Spectrum Clustering',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-ksp_pc_side left|right</code>
            <code class="flag-pill">-ksp_type fgmres</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Split &amp; Spectrum</span>
            <div class="eq-math">$$\begin{aligned} \text{Left: } &M^{-1}Ax = M^{-1}b \\[4pt] \text{Right: } &AM^{-1}y = b, \quad \Lambda(M^{-1}A) \approx \{1\} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Reshape the problem:</strong> a cheap inverse $M^{-1}$ clusters eigenvalues near $1$ to slash steps.</li>
            <li><strong>Right side tracks truth:</strong> monitors exact $\|r_k\|_2$ and supports flexible <code>fgmres</code>.</li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$M^{-1}$`,
            short: 'Preconditioner operator',
            desc: R`Cheap approximate inverse of $A$ applied at every Krylov iteration.`
          },
          {
            sym: R`$\Lambda(M^{-1}A)$`,
            short: 'Preconditioned spectrum',
            desc: 'Eigenvalue set of the preconditioned operator; tight clustering around $(1, 0)$ accelerates convergence.'
          }
        ]
      },

      /* 16 · Part IV: Incomplete LU: ILU(k) */
      {
        id: 'ilu-icc',
        partId: 'part-4',
        layout: 'split',
        labId: 'ilu-fill-lab',
        title: 'Incomplete LU: ILU(k)',
        plainTitle: 'Incomplete LU: ILU(k)',
        overviewHint: 'Level-of-Fill & GMRES Speedup',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-pc_type ilu</code>
            <code class="flag-pill">-pc_factor_levels k</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Level-k Fill</span>
            <div class="eq-math">$$\begin{aligned} A &= \tilde{L}\tilde{U} + R, \qquad \text{keep } \ell(i,j) \le k \\[4pt] \ell(i,j) &= \min\bigl(\ell(i,j),\;\ell(i,k)+\ell(k,j)+1\bigr) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Drop fill:</strong> ILU(0) reuses the sparsity of $A$ for fast factors.</li>
            <li><strong>Tune $k$:</strong> slightly more fill cuts solver steps for modest setup.</li>
          </ul>
          <details class="math-drawer">
            <summary>ICC(k) &amp; Parallel Block Wrapping</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} &\texttt{-pc\_type bjacobi -sub\_pc\_type ilu} \\ &\texttt{-sub\_pc\_factor\_levels 1} \end{aligned}$$</div>
              <p>Wrap serial ILU or SPD ICC inside <code>bjacobi</code> or <code>asm</code> for MPI matrices.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\ell(i,j)$`,
            short: 'Level of fill',
            desc: R`Symbolic fill-in depth ($0$ for original nonzeros of $A$, $\infty$ for zeros); kept when $\ell \le k$.`
          },
          {
            sym: R`$\tilde{L}, \tilde{U}$`,
            short: 'Incomplete factors',
            desc: R`Sparse approximate triangular factors satisfying $A = \tilde{L}\tilde{U} + R$.`
          }
        ]
      },

      /* 17 · Part IV: Multigrid V-Cycle */
      {
        id: 'multigrid-vcycle',
        partId: 'part-4',
        layout: 'split',
        labId: 'multigrid-vcycle-lab',
        title: 'Multigrid V-cycle',
        plainTitle: 'Multigrid V-cycle',
        overviewHint: 'Two-Level V-Cycle & O(1) Scaling',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-pc_type gamg</code>
            <code class="flag-pill">-mg_levels_pc_type sor</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Two-Level V-Cycle</span>
            <div class="eq-math">$$\begin{aligned} r_c &= R(b - A x), \qquad A_c e_c = r_c \\[4pt] x &\leftarrow x + P e_c, \qquad A_c = R A P \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Two scales:</strong> smooth jagged errors finely, fix broad waves coarsely.</li>
            <li><strong>Optimal speed:</strong> cycle count stays flat even as $n$ grows huge.</li>
          </ul>
          <details class="math-drawer">
            <summary>Two-Level Error Operator &amp; O(n) Work</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} E_{\mathrm{TG}} &= S^{\nu_2}\bigl(I - P A_c^{-1} R A\bigr) S^{\nu_1} \\[4pt] W_{\mathrm{V}} &= W_0\sum_{\ell=0}^{L} c^\ell \le \frac{W_0}{1 - c} = \mathcal{O}(n) \end{aligned}$$</div>
              <p>Congruence coarse matrix $A_c = P^\top A P$ stays SPD; coarsening factor $c \lt 1$ bounds work to <span class="nowrap">$\mathcal{O}(n)$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$R, P$`,
            short: 'Restrict & prolongate',
            desc: 'Transfer matrices mapping residuals fine-to-coarse ($R$) and corrections coarse-to-fine ($P$).'
          },
          {
            sym: R`$A_c$`,
            short: 'Coarse operator',
            desc: R`Projected coarse matrix $A_c = R A P$, remaining SPD when $A$ is SPD and $R = P^\top$ has full rank.`
          },
          {
            sym: R`$E_{\mathrm{TG}}$`,
            short: 'Two-level error map',
            desc: R`Error propagation operator combining pre/post-smoothing $S^{\nu}$ and coarse subspace projection.`
          }
        ]
      },

      /* 18 · Part IV: Additive Schwarz (ASM) */
      {
        id: 'additive-schwarz',
        partId: 'part-4',
        layout: 'split',
        labId: 'additive-schwarz-lab',
        title: 'Additive Schwarz (ASM)',
        plainTitle: 'Additive Schwarz (ASM)',
        overviewHint: 'Overlapping Subdomains & Halo δ',
        contentHtml: R`
          <div class="flag-strip">
            <code class="flag-pill is-accent">-pc_type asm</code>
            <code class="flag-pill">-pc_asm_overlap 1</code>
          </div>
          <div class="eq-card">
            <span class="eq-label">Schwarz Operator</span>
            <div class="eq-math">$$\begin{aligned} M_{\mathrm{ASM}}^{-1} &= \sum_{s=1}^{P} R_s^\top A_s^{-1} R_s \\[4pt] \kappa(M_{\mathrm{ASM},2}^{-1} A) &\le C\!\left(1 + \frac{H}{\delta}\right) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Divide and conquer:</strong> solve overlapping domain chunks in parallel.</li>
            <li><strong>Overlap halo $\delta$:</strong> wider borders share neighbor info faster ($\delta = 0$ is <code>bjacobi</code>).</li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$R_s$`,
            short: 'Block restriction map',
            desc: R`Boolean restriction matrix selecting indices in overlapping subdomain block $s$ ($s = 1, \dots, P$).`
          },
          {
            sym: R`$\delta$`,
            short: 'Block overlap width',
            desc: R`Halo overlap thickness in Additive Schwarz (<code>-pc_asm_overlap</code>); $\delta = 0$ equals Block Jacobi.`
          }
        ]
      },

      /* 19 · Synthesis: PETSc Solver Composer (Lab-Wide) */
      {
        id: 'petsc-composer',
        partId: 'synthesis',
        layout: 'lab-wide',
        labId: 'petsc-composer-lab',
        title: 'PETSc solver composer',
        plainTitle: 'PETSc solver composer',
        lead: 'Mix matrix types, Krylov solvers, and preconditioners to see which pairs work best.',
        overviewHint: 'Interactive PETSc Workbench',
        symbols: [
          {
            sym: R`$\texttt{KSP}$`,
            short: 'Krylov solver object',
            desc: 'PETSc linear solver context controlling iteration method, side, restart, and stopping tolerances.'
          },
          {
            sym: R`$\texttt{PC}$`,
            short: 'Preconditioner object',
            desc: 'PETSc preconditioner context composable at runtime without recompiling application code.'
          }
        ]
      },

      /* 20 · Synthesis: Closing References */
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References',
        plainTitle: 'References',
        lead: 'Classic linear algebra books, PETSc docs, and Stanford notes for deeper study.',
        overviewHint: 'Books & Linear Algebra Notes',
        symbols: []
      }
    ],

    atlasGroups: [],

    allSymbols: [
      {
        sym: R`$n, \mathrm{nnz}$`,
        short: 'Dimension & nonzeros',
        desc: R`Linear system size $n$ and stored nonzero count $\mathrm{nnz}(A)$.`,
        part: 'Overview'
      },
      {
        sym: R`$P, L, U$`,
        short: 'LU factorization',
        desc: R`Row permutation $P$, unit lower triangular $L$, and upper triangular $U$ satisfying $PA = LU$.`,
        part: 'Part I · Direct & Conditioning'
      },
      {
        sym: R`$\rho_n$`,
        short: 'Growth factor',
        desc: R`Ratio of peak intermediate elimination entry to $\max |a_{ij}|$ controlling LU backward error.`,
        part: 'Part I · Direct & Conditioning'
      },
      {
        sym: R`$\varepsilon_{\mathrm{mach}}$`,
        short: 'Unit roundoff',
        desc: R`Floating-point machine precision ($\approx 1.11 \times 10^{-16}$ in IEEE-754 double).`,
        part: 'Part I · Direct & Conditioning'
      },
      {
        sym: R`$\phi(x)$`,
        short: 'SPD quadratic energy',
        desc: R`Convex energy functional $\frac{1}{2}x^\top A x - b^\top x$ minimized at $Ax = b$ for SPD $A$.`,
        part: 'Part I · Direct & Conditioning'
      },
      {
        sym: R`$L L^\top, L D L^\top$`,
        short: 'Symmetric factors',
        desc: R`Cholesky ($LL^\top$) and square-root-free symmetric factorization ($LDL^\top$).`,
        part: 'Part I · Direct & Conditioning'
      },
      {
        sym: R`$Q, R, H, G$`,
        short: 'Orthogonal QR',
        desc: R`Orthonormal $Q$, upper triangular $R$, Householder reflector $H$, and Givens rotation $G$.`,
        part: 'Part I · Direct & Conditioning'
      },
      {
        sym: R`$U, \Sigma, V$`,
        short: 'SVD decomposition',
        desc: R`Singular value decomposition $A = U\Sigma V^\top$ with singular values $\sigma_1 \ge \dots \ge \sigma_n \ge 0$.`,
        part: 'Part I · Direct & Conditioning'
      },
      {
        sym: R`$\kappa_2(A)$`,
        short: '2-norm condition number',
        desc: R`Ratio $\sigma_1 / \sigma_n$ bounding forward error amplification from perturbations.`,
        part: 'Part I · Direct & Conditioning'
      },
      {
        sym: R`$\lambda$`,
        short: 'Tikhonov weight',
        desc: R`Regularization parameter damping small singular values via $\sigma_i^2/(\sigma_i^2+\lambda^2)$.`,
        part: 'Part I · Direct & Conditioning'
      },
      {
        sym: R`$I_{\mathrm{SpMV}}$`,
        short: 'SpMV intensity',
        desc: R`Flops per byte transferred in sparse matrix-vector multiply (below $0.17$ flop/byte in CSR).`,
        part: 'Part II · Sparse & Fill-In'
      },
      {
        sym: R`$\mathrm{Adj}(v_k)$`,
        short: 'Elimination neighborhood',
        desc: R`Active neighbors of eliminated vertex $v_k$ joined into a clique, producing fill-in edges.`,
        part: 'Part II · Sparse & Fill-In'
      },
      {
        sym: R`$\mathrm{Fill}, \beta(A)$`,
        short: 'Fill ratio & bandwidth',
        desc: R`Factor growth $\mathrm{nnz}(L+U)/\mathrm{nnz}(A)$ and half-bandwidth $\max_{a_{ij}\neq 0}|i-j|$.`,
        part: 'Part II · Sparse & Fill-In'
      },
      {
        sym: R`$P A P^\top$`,
        short: 'Symmetric permutation',
        desc: 'Fill-reducing graph ordering (RCM, AMD/QMD, or nested dissection) preserving symmetry.',
        part: 'Part II · Sparse & Fill-In'
      },
      {
        sym: R`$\rho(G), \omega$`,
        short: 'Spectral radius & SOR',
        desc: R`Iteration spectral radius $\rho(M^{-1}N) \lt 1$ and relaxation weight $\omega \in (0,2)$.`,
        part: 'Part III · Iterative & Krylov'
      },
      {
        sym: R`$\mathcal{K}_k(A,r_0)$`,
        short: 'Krylov subspace',
        desc: R`Polynomial subspace $\mathrm{span}\{r_0, Ar_0, \dots, A^{k-1}r_0\}$ built via SpMVs.`,
        part: 'Part III · Iterative & Krylov'
      },
      {
        sym: R`$\|e\|_A, p_k$`,
        short: 'Energy norm & directions',
        desc: R`SPD energy norm $\sqrt{e^\top A e}$ and $A$-conjugate directions ($p_i^\top A p_j = 0$).`,
        part: 'Part III · Iterative & Krylov'
      },
      {
        sym: R`$Q_k, \bar{H}_k, m$`,
        short: 'Arnoldi & restart',
        desc: R`Orthonormal basis $Q_k$, Hessenberg matrix $\bar{H}_k$, and GMRES($m$) restart window.`,
        part: 'Part III · Iterative & Krylov'
      },
      {
        sym: R`$\gamma$`,
        short: 'Skew-symmetry weight',
        desc: R`Nonsymmetry parameter scaling skew-symmetric matrix $S$ ($S^\top = -S$) in $A = A_{\mathrm{sym}} + \gamma S$.`,
        part: 'Part III · Iterative & Krylov'
      },
      {
        sym: R`$\bar{T}_k, \mathcal{A}$`,
        short: 'Lanczos & indefinite block',
        desc: R`Symmetric tridiagonal Lanczos factor $\bar{T}_k$ and symmetric indefinite block matrix $\mathcal{A}$.`,
        part: 'Part III · Iterative & Krylov'
      },
      {
        sym: R`$\omega_k, \tilde{r}_0$`,
        short: 'BiCGSTAB step & shadow',
        desc: R`Degree-1 stabilizing step $\omega_k$ and fixed shadow residual $\tilde{r}_0$ in BiCGSTAB.`,
        part: 'Part III · Iterative & Krylov'
      },
      {
        sym: R`$M^{-1}, \Lambda(M^{-1}A)$`,
        short: 'Preconditioner & spectrum',
        desc: R`Approximate inverse $M^{-1}$ clustering eigenvalues $\Lambda(M^{-1}A)$ around $(1, 0)$.`,
        part: 'Part IV · Preconditioning'
      },
      {
        sym: R`$\ell(i,j), \tilde{L}, \tilde{U}$`,
        short: 'ILU fill level',
        desc: R`Symbolic fill depth $\ell(i,j) \le k$ defining incomplete factors $\tilde{L}\tilde{U} \approx A$.`,
        part: 'Part IV · Preconditioning'
      },
      {
        sym: R`$R, P, A_c, E_{\mathrm{TG}}$`,
        short: 'Multigrid operators',
        desc: R`Restriction $R$, prolongation $P$, projected coarse matrix $A_c = R A P$, and two-level error map $E_{\mathrm{TG}}$.`,
        part: 'Part IV · Preconditioning'
      },
      {
        sym: R`$R_s, \delta$`,
        short: 'Schwarz overlap',
        desc: R`Subdomain block restriction $R_s$ and halo width $\delta$ in Additive Schwarz (<code>-pc_asm_overlap</code>).`,
        part: 'Part IV · Preconditioning'
      },
      {
        sym: R`$\texttt{KSP}, \texttt{PC}$`,
        short: 'PETSc solver objects',
        desc: 'PETSc Krylov solver (<code>KSP</code>) and preconditioner (<code>PC</code>) contexts configured via runtime flags.',
        part: 'Synthesis & PETSc'
      }
    ],

    references: [
      {
        kind: 'Core Textbook',
        title: 'Numerical Linear Algebra',
        citation: 'L. N. Trefethen & D. Bau III, SIAM (1997).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Reference Monograph',
        title: 'Matrix Computations (4th ed.)',
        citation: 'G. H. Golub & C. F. Van Loan, Johns Hopkins University Press (2013).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Iterative Solvers',
        title: 'Iterative Methods for Sparse Linear Systems (2nd ed.)',
        citation: 'Y. Saad, SIAM (2003).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Sparse Direct',
        title: 'Direct Methods for Sparse Linear Systems',
        citation: 'T. A. Davis, SIAM (2006).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Solver Library',
        title: 'PETSc/TAO Users Manual',
        citation: 'S. Balay et al., Argonne National Laboratory (KSP, PC, Mat reference).',
        url: 'https://petsc.org/release/manual/',
        linkLabel: 'PETSc Manual'
      },
      {
        kind: 'Course Notes',
        title: 'Linear Algebra Notes (ME 300A)',
        citation: 'Hanfeng Zhai, Stanford University.',
        url: 'https://hanfengzhai.com/file/teaching/notes/ME300A_LinAlg.pdf',
        linkLabel: 'PDF'
      },
      {
        kind: 'Course Notes',
        title: 'Numerical Methods Notes (ME 300C)',
        citation: 'Hanfeng Zhai, Stanford University.',
        url: 'https://hanfengzhai.com/file/teaching/notes/ME300C_NumMeth.pdf',
        linkLabel: 'PDF'
      }
    ]
  };
})();
