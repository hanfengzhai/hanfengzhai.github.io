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
      homeHref: 'https://hanfengzhai.com/',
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
        title: 'Solving Ax = b at scale',
        plainTitle: 'Solving Ax = b at scale',
        lead: 'As $Ax = b$ grows from hundreds to millions of unknowns, choose the solver family that matches dimension, sparsity, and conditioning.',
        overviewHint: 'Solving Ax = b: Scaling Bottlenecks',
        contentHtml: R`
          <article class="bento-card">
            <span class="bento-card-kicker">01 · Small &amp; Dense</span>
            <h3 class="bento-card-title">Direct factorizations</h3>
            <p class="bento-card-body">LU, Cholesky, and QR solve dense systems to machine accuracy in $\mathcal{O}(n^3)$ work.</p>
          </article>
          <article class="bento-card">
            <span class="bento-card-kicker">02 · Large &amp; Sparse</span>
            <h3 class="bento-card-title">Sparse reordering</h3>
            <p class="bento-card-body">Compressed storage and graph permutations limit fill-in during sparse elimination.</p>
          </article>
          <article class="bento-card">
            <span class="bento-card-kicker">03 · Very Large Systems</span>
            <h3 class="bento-card-title">Iterative Krylov solvers</h3>
            <p class="bento-card-body">CG, MINRES, GMRES, and BiCGSTAB refine $x$ using matrix-vector products alone.</p>
          </article>
          <article class="bento-card">
            <span class="bento-card-kicker">04 · Ill-Conditioned Operators</span>
            <h3 class="bento-card-title">Preconditioning</h3>
            <p class="bento-card-body">ILU, multigrid, and Schwarz cluster eigenvalues to reach optimal $\mathcal{O}(n)$ work.</p>
          </article>
        `,
        symbols: [
          {
            sym: R`$A, x, b$`,
            short: 'Linear system',
            desc: R`Coefficient matrix $A \in \mathbb{R}^{n \times n}$, unknown vector $x \in \mathbb{R}^n$, and right-hand side $b \in \mathbb{R}^n$.`
          },
          {
            sym: R`$n, \mathrm{nnz}$`,
            short: 'Size & nonzeros',
            desc: R`System dimension $n$ and total stored nonzero entries $\mathrm{nnz}(A)$.`
          },
          {
            sym: R`$\kappa_2(A)$`,
            short: 'Condition number',
            desc: R`Spectral ratio $\sigma_1 / \sigma_n$ governing error sensitivity and Krylov convergence.`
          },
          {
            sym: R`$\mathcal{O}(\cdot)$`,
            short: 'Asymptotic scaling',
            desc: R`Leading operation or memory growth rate as system size $n$ increases.`
          }
        ]
      },

      /* 03 · Part I: SVD & Conditioning (Diagnose Ax = b first) */
      {
        id: 'conditioning-svd',
        partId: 'part-1',
        layout: 'split',
        labId: 'conditioning-svd-lab',
        title: 'SVD &amp; conditioning',
        plainTitle: 'SVD & conditioning',
        overviewHint: 'Singular Values, κ₂ & Tikhonov',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Condition Bound</span>
            <div class="eq-math">$$\begin{aligned} A &= U\Sigma V^\top, \qquad \kappa_2(A) = \frac{\sigma_1}{\sigma_n} \\[4pt] \frac{\|\delta x\|_2}{\|x\|_2} &\le \kappa_2(A)\frac{\|\delta b\|_2}{\|b\|_2} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$U, V$</span> orthogonal singular bases</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Sigma$</span> diagonal singular values $\sigma_1 \ge \dots \ge \sigma_n$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\kappa_2(A)$</span> 2-norm condition number</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\delta b, \delta x$</span> data and solution perturbations</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Diagnose sensitivity first:</strong> before choosing a solver, note that $\kappa_2(A) \approx 10^k$ can erode up to $k$ digits of accuracy under perturbations $\delta b$.</li>
            <li><strong>Tikhonov damping:</strong> adding regularization weight $\lambda > 0$ attenuates small singular modes $\sigma_i \ll \lambda$ to stabilize noisy systems before factorization.</li>
          </ul>
          <details class="math-drawer">
            <summary>Tikhonov Spectral Filter</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$x_\lambda = \sum_{i=1}^{n}\frac{\sigma_i}{\sigma_i^2 + \lambda^2}(u_i^\top b)\,v_i$$</div>
              <p>Minimizes $\|Ax - b\|_2^2 + \lambda^2\|x\|_2^2$ by damping left and right singular modes $(u_i, v_i)$ with <span class="nowrap">$\sigma_i \ll \lambda$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A, x, b$`,
            short: 'Linear system',
            desc: R`Matrix $A \in \mathbb{R}^{n \times n}$, exact solution $x$, and right-hand side vector $b$.`
          },
          {
            sym: R`$U, \Sigma, V$`,
            short: 'SVD factors',
            desc: R`Orthogonal singular vector matrices $U = [u_1,\dots,u_n]$, $V = [v_1,\dots,v_n]$ and diagonal matrix $\Sigma = \mathrm{diag}(\sigma_1,\dots,\sigma_n)$.`
          },
          {
            sym: R`$\sigma_1, \dots, \sigma_n$`,
            short: 'Singular values',
            desc: R`Ordered nonnegative stretching factors $\sigma_1 \ge \dots \ge \sigma_n \ge 0$ of the linear map $A$.`
          },
          {
            sym: R`$\kappa_2(A)$`,
            short: 'Condition number',
            desc: R`2-norm condition number $\sigma_1 / \sigma_n$ bounding relative error amplification.`
          },
          {
            sym: R`$\delta b, \delta x$`,
            short: 'Perturbations',
            desc: R`Input perturbation $\delta b$ and induced solution error $\delta x$ measured in the Euclidean norm $\|\cdot\|_2$.`
          },
          {
            sym: R`$\lambda, x_\lambda$`,
            short: 'Tikhonov solution',
            desc: R`Regularization weight $\lambda$ and damped solution $x_\lambda$ filtering singular modes by $\sigma_i^2 / (\sigma_i^2 + \lambda^2)$.`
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
          <div class="eq-card">
            <span class="eq-label">Factorization</span>
            <div class="eq-math">$$PA = LU, \qquad \frac{2}{3}n^3\text{ flops}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$P$</span> row permutation matrix</span>
              <span class="eq-key-item"><span class="eq-key-sym">$L$</span> unit lower triangular factor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$U$</span> upper triangular factor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$n$</span> system dimension</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Control pivot growth:</strong> once a dense system is well-conditioned, swapping the largest column entry into the pivot keeps multipliers bounded by $1$ and prevents rounding instability.</li>
            <li><strong>Reuse factors across right-hand sides:</strong> after one $\tfrac{2}{3}n^3$ factorization, forward and back triangular solves cost only $2n^2$ flops per new vector $b$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Backward Error &amp; Growth Factor</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \frac{\|\Delta A\|_\infty}{\|A\|_\infty} &\le c_n\,\rho_n\,\varepsilon_{\mathrm{mach}} \\[4pt] \rho_n &= \frac{\max_{i,j,k}|a_{ij}^{(k)}|}{\max_{i,j}|a_{ij}|} \end{aligned}$$</div>
              <p>Here $\Delta A$ is the equivalent backward perturbation, $a_{ij}^{(k)}$ denotes elimination step-$k$ entries, and $c_n$ is a low-degree polynomial in $n$. Partial pivoting keeps $\rho_n = \mathcal{O}(1)$ in practice, with worst case <span class="nowrap">$2^{n-1}$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A, n$`,
            short: 'Matrix & size',
            desc: R`Dense nonsingular coefficient matrix $A \in \mathbb{R}^{n \times n}$ of dimension $n$.`
          },
          {
            sym: R`$P, L, U$`,
            short: 'Permutation & factors',
            desc: R`Row permutation $P$, unit lower triangular $L$, and upper triangular $U$ satisfying $PA = LU$.`
          },
          {
            sym: R`$\Delta A, \|\cdot\|_\infty$`,
            short: 'Backward perturbation',
            desc: R`Equivalent perturbation $\Delta A$ in $(A + \Delta A)\hat{x} = b$ measured in the infinity matrix norm.`
          },
          {
            sym: R`$\rho_n, a_{ij}^{(k)}$`,
            short: 'Growth factor',
            desc: R`Peak ratio of step-$k$ elimination entries $a_{ij}^{(k)}$ to $\max |a_{ij}|$ controlling backward stability.`
          },
          {
            sym: R`$c_n$`,
            short: 'Dimension constant',
            desc: R`Modest polynomial factor in $n$ entering the LU backward error bound.`
          },
          {
            sym: R`$\varepsilon_{\mathrm{mach}}$`,
            short: 'Machine epsilon',
            desc: R`IEEE-754 double-precision unit roundoff ($\approx 1.11 \times 10^{-16}$).`
          }
        ]
      },

      /* 05 · Part I: Cholesky (SPD) */
      {
        id: 'cholesky-spd',
        partId: 'part-1',
        layout: 'split',
        labId: 'cholesky-spd-lab',
        title: 'Cholesky (SPD)',
        plainTitle: 'Cholesky (SPD)',
        overviewHint: 'LLᵀ, LDLᵀ & Energy Bowl',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">SPD Factor</span>
            <div class="eq-math">$$\begin{aligned} A &= A^\top \succ 0 \;\Longrightarrow\; A = L L^\top \\[4pt] \text{Cost} &= \tfrac{1}{3}n^3\text{ flops} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$A \succ 0$</span> symmetric positive definite</span>
              <span class="eq-key-item"><span class="eq-key-sym">$L$</span> lower triangular Cholesky factor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$n$</span> system dimension</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Exploit symmetry:</strong> when $A$ is symmetric positive definite, Cholesky halves both operation count and factor storage relative to general LU.</li>
            <li><strong>Pivot-free stability:</strong> strict convexity of $\phi(x) = \tfrac{1}{2}x^\top A x - b^\top x$ keeps every pivot positive, so row swaps are unnecessary and breakdown certifies non-SPD structure.</li>
          </ul>
          <details class="math-drawer">
            <summary>Column Recursion &amp; Root-Free LDLᵀ</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} L_{kk} &= \sqrt{A_{kk} - \sum_{j=1}^{k-1} L_{kj}^2} \\[4pt] L_{ik} &= \frac{1}{L_{kk}}\!\left(A_{ik} - \sum_{j=1}^{k-1} L_{ij} L_{kj}\right), \quad i > k \end{aligned}$$</div>
              <p>A non-positive radicand at column $k$ signals loss of positive definiteness. For general symmetric matrices, root-free $LDL^\top$ avoids square roots and reveals inertia through the signs of $D$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A \succ 0, n$`,
            short: 'SPD matrix & size',
            desc: R`Symmetric positive definite matrix $A = A^\top \in \mathbb{R}^{n \times n}$ satisfying $x^\top A x > 0$ for all $x \neq 0$.`
          },
          {
            sym: R`$L, D$`,
            short: 'Cholesky & diagonal',
            desc: R`Lower triangular factor $L$ in $LL^\top$, or unit lower $L$ and diagonal matrix $D$ in root-free $LDL^\top$.`
          },
          {
            sym: R`$A_{ik}, L_{ik}$`,
            short: 'Matrix entries',
            desc: R`Row-$i$, column-$k$ entries of $A$ and $L$ updated across prior columns $j = 1, \dots, k-1$.`
          },
          {
            sym: R`$\phi(x)$`,
            short: 'Quadratic energy',
            desc: R`Strictly convex energy $\frac{1}{2}x^\top A x - b^\top x$ whose unique minimizer solves $Ax = b$.`
          }
        ]
      },

      /* 06 · Part I: QR Orthogonalization */
      {
        id: 'qr-orthog',
        partId: 'part-1',
        layout: 'split',
        labId: 'qr-orthog-lab',
        title: 'QR orthogonalization',
        plainTitle: 'QR orthogonalization',
        overviewHint: 'Householder, Givens, CGS & MGS',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Householder QR</span>
            <div class="eq-math">$$\begin{aligned} A &= QR, \qquad Q^\top Q = I \\[4pt] H &= I - 2\frac{vv^\top}{v^\top v} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$Q$</span> orthonormal columns</span>
              <span class="eq-key-item"><span class="eq-key-sym">$R$</span> upper triangular factor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$H, v$</span> reflector and normal vector</span>
              <span class="eq-key-item"><span class="eq-key-sym">$I$</span> identity matrix</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Preserve conditioning:</strong> orthogonal maps $Q$ solve square and least-squares systems while avoiding the $\kappa_2(A)^2$ squaring of normal equations.</li>
            <li><strong>Backward-stable orthogonality:</strong> Householder reflectors $H$ and Givens rotations $G$ retain $\|Q^\top Q - I\|_F = \mathcal{O}(\varepsilon_{\mathrm{mach}})$ where Gram-Schmidt drifts.</li>
          </ul>
          <details class="math-drawer">
            <summary>Orthogonality Loss Across Algorithms</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\|Q^\top Q - I\|_F \sim \begin{cases} \mathcal{O}(\varepsilon_{\mathrm{mach}}) & \text{Householder / Givens} \\ \mathcal{O}(\kappa_2(A)\,\varepsilon_{\mathrm{mach}}) & \text{MGS} \\ \mathcal{O}(\kappa_2(A)^2\,\varepsilon_{\mathrm{mach}}) & \text{CGS} \end{cases}$$</div>
              <p>Normal equations square $\kappa_2(A)$ and lose precision early. Householder and Givens remain backward stable in Frobenius norm $\|\cdot\|_F$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A, Q, R$`,
            short: 'QR factorization',
            desc: R`Matrix $A$ factored into orthonormal columns $Q$ ($Q^\top Q = I$) and upper triangular $R$ solving $\min_x \|Ax - b\|_2$.`
          },
          {
            sym: R`$H, v$`,
            short: 'Householder reflector',
            desc: R`Orthogonal mirror operator $H = I - 2vv^\top/(v^\top v)$ determined by nonzero normal vector $v$.`
          },
          {
            sym: R`$G$`,
            short: 'Givens rotation',
            desc: R`Sparse plane rotation $G(i, j, \theta)$ zeroing a single subdiagonal entry.`
          },
          {
            sym: R`$I, \|\cdot\|_F$`,
            short: 'Identity & Frobenius norm',
            desc: R`Identity matrix $I$ and Frobenius norm measuring orthogonality loss $\|Q^\top Q - I\|_F$.`
          },
          {
            sym: R`$\kappa_2(A), \varepsilon_{\mathrm{mach}}$`,
            short: 'Condition & roundoff',
            desc: R`2-norm condition number $\kappa_2(A)$ and machine unit roundoff $\varepsilon_{\mathrm{mach}}$.`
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
          <div class="eq-card">
            <span class="eq-label">CSR &amp; SpMV</span>
            <div class="eq-math">$$\begin{aligned} \text{CSR} &: (\texttt{row\_ptr},\;\texttt{col\_idx},\;\texttt{val}) \\[4pt] I_{\mathrm{SpMV}} &\approx \frac{2\,\mathrm{nnz}}{12\,\mathrm{nnz} + 12n} \lt 0.17\;\frac{\text{flop}}{\text{byte}} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{nnz}, n$</span> nonzeros and dimension</span>
              <span class="eq-key-item"><span class="eq-key-sym">$I_{\mathrm{SpMV}}$</span> arithmetic intensity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\texttt{row\_ptr}, \texttt{col\_idx}, \texttt{val}$</span> CSR buffers</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Move past dense $\mathcal{O}(n^2)$ memory:</strong> CSR stores only nonzero rows contiguously for streaming $y = Ax$, where 8-byte values and 4-byte indices make SpMV memory-bandwidth bound.</li>
            <li><strong>Exploit coupled blocks:</strong> BSR groups dense $b \times b$ tiles under shared block indices, reducing index traffic for multi-component systems.</li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$\mathrm{nnz}, n$`,
            short: 'Nonzeros & size',
            desc: R`Count of explicitly stored nonzero entries $\mathrm{nnz}$ and matrix dimension $n$, with CSR memory scaling as $\mathcal{O}(\mathrm{nnz} + n)$.`
          },
          {
            sym: R`$\texttt{row\_ptr}, \texttt{col\_idx}, \texttt{val}$`,
            short: 'CSR storage arrays',
            desc: R`Row start offsets of length $n + 1$, column indices of length $\mathrm{nnz}$, and nonzero floating-point values.`
          },
          {
            sym: R`$I_{\mathrm{SpMV}}$`,
            short: 'Arithmetic intensity',
            desc: R`Flops executed per byte moved from memory in $y = Ax$. CSR SpMV stays below $1/6 \approx 0.17$ flop/byte.`
          },
          {
            sym: R`$y = Ax, b$`,
            short: 'SpMV & block size',
            desc: R`Sparse matrix-vector product $y = Ax$ and small dense tile size $b \times b$ in BSR format.`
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
          <div class="eq-card">
            <span class="eq-label">Clique Rule</span>
            <div class="eq-math">$$\begin{aligned} \text{Eliminate } v_k &\;\Longrightarrow\; \text{clique on } \mathrm{Adj}(v_k) \\[4pt] \mathrm{Fill} &= \frac{\mathrm{nnz}(L+U)}{\mathrm{nnz}(A)} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$v_k$</span> vertex eliminated at step $k$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{Adj}(v_k)$</span> active uneliminated neighbors</span>
              <span class="eq-key-item"><span class="eq-key-sym">$L+U$</span> combined factor sparsity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{Fill}$</span> factor growth ratio</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Eliminating a high-degree hub creates fill:</strong> once sparse storage holds $A$, running elimination on a well-connected vertex links every pair in $\mathrm{Adj}(v_k)$ and populates zero entries in $L$ and $U$.</li>
            <li><strong>Order dictates memory:</strong> eliminating degree-$1$ leaves before the hub produces zero fill-in, motivating systematic graph reorderings next.</li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$v_k$`,
            short: 'Pivot vertex',
            desc: R`Graph vertex corresponding to row and column $k$ eliminated at step $k$.`
          },
          {
            sym: R`$\mathrm{Adj}(v_k)$`,
            short: 'Active neighbors',
            desc: R`Uneliminated vertices adjacent to $v_k$ at elimination step $k$, connected into a clique.`
          },
          {
            sym: R`$A, L, U$`,
            short: 'Matrix & factors',
            desc: R`Original sparse matrix $A$ and triangular factors whose combined pattern $L + U$ tracks fill-in.`
          },
          {
            sym: R`$\mathrm{Fill}, \mathrm{nnz}$`,
            short: 'Fill-in ratio',
            desc: R`Ratio $\mathrm{nnz}(L+U)/\mathrm{nnz}(A)$ measuring factor memory growth over the original sparsity pattern.`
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
          <div class="eq-card">
            <span class="eq-label">Symmetric Permutation</span>
            <div class="eq-math">$$\begin{aligned} (P A P^\top)(P x) &= P b, \qquad P^\top P = I \\[4pt] \mathrm{nnz}(L)_{\text{ND, 2D}} &= \mathcal{O}(n\log n) \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$P$</span> permutation matrix ($P^\top P = I$)</span>
              <span class="eq-key-item"><span class="eq-key-sym">$PAP^\top$</span> symmetrically reordered matrix</span>
              <span class="eq-key-item"><span class="eq-key-sym">$L$</span> sparse triangular factor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$n$</span> graph vertex count</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Suppress fill before factoring:</strong> RCM shrinks half-bandwidth $\beta(A)$ toward the diagonal, while AMD greedily eliminates minimum-degree vertices.</li>
            <li><strong>Divide graphs recursively:</strong> nested dissection cuts separators last for parallel solves, reaching $\mathcal{O}(n\log n)$ fill in 2D while 3D still grows as $\mathcal{O}(n^{4/3})$, motivating iterative solvers.</li>
          </ul>
          <details class="math-drawer">
            <summary>2D vs. 3D Separator Complexity</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{2D graph: } &\mathcal{O}(n\log n)\text{ nnz},\quad \mathcal{O}(n^{3/2})\text{ flops} \\[4pt] \text{3D graph: } &\mathcal{O}(n^{4/3})\text{ nnz},\quad \mathcal{O}(n^2)\text{ flops} \end{aligned}$$</div>
              <p>Distributed <code>mpiaij</code> direct solves delegate reordered factorization to MUMPS or SuperLU_DIST.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$P, I$`,
            short: 'Permutation & identity',
            desc: R`Orthogonal permutation matrix $P$ satisfying $P^\top P = I$ that renumbers unknowns and equations.`
          },
          {
            sym: R`$P A P^\top$`,
            short: 'Symmetric reordering',
            desc: 'Simultaneous row and column permutation preserving symmetry and positive definiteness.'
          },
          {
            sym: R`$A, x, b$`,
            short: 'Permuted system',
            desc: R`Original sparse system $Ax = b$ solved in reordered coordinates $Px$ and right-hand side $Pb$.`
          },
          {
            sym: R`$L, n$`,
            short: 'Factor & dimension',
            desc: R`Sparse Cholesky factor $L$ of $PAP^\top$ and total number of unknowns $n$.`
          },
          {
            sym: R`$\beta(A)$`,
            short: 'Half-bandwidth',
            desc: R`Maximum index distance $\max_{a_{ij}\neq 0} |i - j|$ over nonzeros, directly reduced by RCM.`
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
          <div class="eq-card">
            <span class="eq-label">Matrix Splitting</span>
            <div class="eq-math">$$\begin{aligned} A &= M - N, \qquad G = M^{-1}N, \qquad \rho(G) \lt 1 \\[4pt] x^{(k+1)} &= G x^{(k)} + M^{-1}b \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$M, N$</span> additive splitting of $A$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$G$</span> iteration matrix $M^{-1}N$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\rho(G)$</span> spectral radius</span>
              <span class="eq-key-item"><span class="eq-key-sym">$x^{(k)}$</span> iterate at sweep $k$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Contract error without factoring:</strong> fixed splittings avoid 3D fill-in and converge from any initial guess whenever $\rho(G) < 1$.</li>
            <li><strong>Smooth high-frequency modes:</strong> damped Jacobi rapidly eliminates oscillatory error components while leaving smooth modes slow, making it an effective multigrid smoother and motivating polynomial Krylov acceleration.</li>
          </ul>
          <details class="math-drawer">
            <summary>Jacobi, Gauss-Seidel &amp; Optimal SOR</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} A &= D + L + U, \qquad M_{\mathrm{J}} = D, \qquad M_{\mathrm{GS}} = D + L \\[4pt] M_{\mathrm{SOR}} &= \tfrac{1}{\omega}D + L, \qquad \omega_{\mathrm{opt}} = \frac{2}{1 + \sqrt{1 - \rho_J^2}} \end{aligned}$$</div>
              <p>Here $D$, $L$, and $U$ are the diagonal, strictly lower, and strictly upper parts of $A$, and $\rho_J = \rho(D^{-1}(L+U))$. For $T_n = \mathrm{tridiag}(-1,2,-1)$, damped Jacobi with $\omega = 2/3$ bounds all upper-half eigenmodes by <span class="nowrap">$1/3$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A, M, N, b$`,
            short: 'Matrix splitting',
            desc: R`Coefficient matrix split as $A = M - N$ with easily invertible $M$ and right-hand side $b$.`
          },
          {
            sym: R`$G, \rho(G)$`,
            short: 'Iteration map & radius',
            desc: R`Error propagator $G = M^{-1}N$ and its spectral radius $\max_i |\lambda_i(G)|$, requiring $\rho(G) \lt 1$ for convergence.`
          },
          {
            sym: R`$x^{(k)}$`,
            short: 'Sweep iterate',
            desc: R`Approximate solution vector after $k$ stationary relaxation sweeps.`
          },
          {
            sym: R`$D, L, U$`,
            short: 'Triangular parts',
            desc: R`Diagonal $D$, strictly lower $L$, and strictly upper $U$ parts satisfying $A = D + L + U$.`
          },
          {
            sym: R`$\omega, \omega_{\mathrm{opt}}, \rho_J$`,
            short: 'Relaxation & Jacobi radius',
            desc: R`Relaxation weight $\omega \in (0,2)$, Young optimal SOR weight $\omega_{\mathrm{opt}}$, and Jacobi spectral radius $\rho_J$.`
          },
          {
            sym: R`$T_n$`,
            short: 'Model tridiagonal',
            desc: R`Symmetric positive definite $n \times n$ tridiagonal operator $\mathrm{tridiag}(-1, 2, -1)$.`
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
          <div class="eq-card">
            <span class="eq-label">Energy Bound</span>
            <div class="eq-math">$$\begin{aligned} x_k &= \arg\min_{x \in x_0 + \mathcal{K}_k} \|x - x^*\|_A \\[4pt] \frac{\|e_k\|_A}{\|e_0\|_A} &\le 2\left(\frac{\sqrt{\kappa_2(A)} - 1}{\sqrt{\kappa_2(A)} + 1}\right)^k \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$x^*, x_0, x_k$</span> exact, initial, and $k$-th iterates</span>
              <span class="eq-key-item"><span class="eq-key-sym">$e_k$</span> error $x_k - x^*$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{K}_k$</span> Krylov subspace</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\|\cdot\|_A, \kappa_2(A)$</span> energy norm and condition number</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Optimal SPD descent:</strong> $A$-conjugate directions $p_k$ eliminate prior error components once using only four work vectors and one SpMV per step.</li>
            <li><strong>Square-root scaling:</strong> convergence takes at most $\mathcal{O}(\sqrt{\kappa_2(A)})$ steps and accelerates further when eigenvalues cluster, though symmetry and positive definiteness are strictly required.</li>
          </ul>
          <details class="math-drawer">
            <summary>CG Three-Term Recurrence</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \alpha_k &= \frac{r_k^\top r_k}{p_k^\top A p_k}, \quad x_{k+1} = x_k + \alpha_k p_k \\[4pt] r_{k+1} &= r_k - \alpha_k A p_k, \quad \beta_k = \frac{r_{k+1}^\top r_{k+1}}{r_k^\top r_k} \\[4pt] p_{k+1} &= r_{k+1} + \beta_k p_k \end{aligned}$$</div>
              <p>Starting from $p_0 = r_0 = b - A x_0$, step length $\alpha_k$ and conjugacy weight $\beta_k$ ensure exact termination in at most $n$ steps or the number of distinct eigenvalues.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A, x^*, x_0, x_k$`,
            short: 'SPD system & iterates',
            desc: R`SPD matrix $A$, exact solution $x^*$, initial guess $x_0$, and iterate $x_k$ after $k$ CG steps.`
          },
          {
            sym: R`$\mathcal{K}_k(A,r_0)$`,
            short: 'Krylov subspace',
            desc: R`Span $\{r_0, Ar_0, \dots, A^{k-1}r_0\}$ built solely from matrix-vector products.`
          },
          {
            sym: R`$e_k, \|e\|_A$`,
            short: 'Error & A-energy norm',
            desc: R`Iteration error $e_k = x_k - x^*$ measured in the induced SPD norm $\sqrt{e^\top A e}$.`
          },
          {
            sym: R`$\kappa_2(A), k$`,
            short: 'Condition & step count',
            desc: R`Spectral condition number $\lambda_{\max}(A)/\lambda_{\min}(A)$ and iteration index $k$.`
          },
          {
            sym: R`$r_k, p_k$`,
            short: 'Residual & direction',
            desc: R`Residual $r_k = b - A x_k$ and $A$-conjugate search direction $p_k$ satisfying $p_i^\top A p_j = 0$ for $i \neq j$.`
          },
          {
            sym: R`$\alpha_k, \beta_k$`,
            short: 'CG scalar weights',
            desc: R`Exact line-search step length $\alpha_k$ and Gram-Schmidt conjugacy coefficient $\beta_k$.`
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
          <div class="eq-card">
            <span class="eq-label">Arnoldi Minimization</span>
            <div class="eq-math">$$\begin{aligned} A Q_k &= Q_{k+1} \bar{H}_k, \qquad Q_k^\top Q_k = I_k \\[4pt] x_k &= \arg\min_{x \in x_0 + \mathcal{K}_k} \|b - Ax\|_2 \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$Q_k$</span> orthonormal Arnoldi basis</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\bar{H}_k$</span> $(k+1)\times k$ upper Hessenberg</span>
              <span class="eq-key-item"><span class="eq-key-sym">$I_k$</span> $k\times k$ identity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$x_k$</span> minimum-residual iterate</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Handle nonsymmetric systems:</strong> when $A \neq A^\top$, Arnoldi builds an orthonormal Krylov basis $Q_k$ so full GMRES keeps the residual norm $\|r_k\|_2$ monotonically non-increasing.</li>
            <li><strong>Balance memory with restart $m$:</strong> discarding the basis every $m$ steps caps storage at $\mathcal{O}(mn)$, though strong skew-symmetry can slow restarted convergence.</li>
          </ul>
          <details class="math-drawer">
            <summary>Hessenberg Least Squares &amp; Cost</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} y_k &= \arg\min_{y \in \mathbb{R}^k}\big\|\,\|r_0\|_2 e_1 - \bar{H}_k y\,\big\|_2 \\[4pt] \text{RAM: } &\mathcal{O}(mn), \qquad \text{Orthog.: } \mathcal{O}(m^2 n) \end{aligned}$$</div>
              <p>Here $x_k = x_0 + Q_k y_k$ with first canonical vector $e_1$. Raising skew weight $\gamma$ in $A = A_{\mathrm{sym}} + \gamma S$ spreads imaginary eigenvalues and increases restart sensitivity.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A, b, x_0, x_k$`,
            short: 'General system & iterates',
            desc: R`General nonsingular matrix $A$, right-hand side $b$, initial guess $x_0$, and iterate $x_k \in x_0 + \mathcal{K}_k$.`
          },
          {
            sym: R`$Q_k, \bar{H}_k, I_k$`,
            short: 'Arnoldi factors',
            desc: R`Orthonormal Krylov basis $Q_k$ ($Q_k^\top Q_k = I_k$) and $(k+1)\times k$ upper Hessenberg projection $\bar{H}_k$.`
          },
          {
            sym: R`$\mathcal{K}_k, r_k$`,
            short: 'Subspace & residual',
            desc: R`Krylov subspace $\mathcal{K}_k(A, r_0)$ and residual vector $r_k = b - A x_k$.`
          },
          {
            sym: R`$y_k, e_1$`,
            short: 'Reduced coordinates',
            desc: R`Reduced least-squares coordinate vector $y_k \in \mathbb{R}^k$ and first canonical basis vector $e_1$.`
          },
          {
            sym: R`$m, n$`,
            short: 'Restart & dimension',
            desc: R`GMRES restart window $m$ (<code>-ksp_gmres_restart</code>, default 30) and system size $n$.`
          },
          {
            sym: R`$\gamma, A_{\mathrm{sym}}, S$`,
            short: 'Skew-symmetric split',
            desc: R`Nonsymmetry weight $\gamma$ scaling skew-symmetric matrix $S$ ($S^\top = -S$) added to symmetric $A_{\mathrm{sym}}$.`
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
          <div class="eq-card">
            <span class="eq-label">Symmetric Lanczos</span>
            <div class="eq-math">$$\begin{aligned} A Q_k &= Q_{k+1} \bar{T}_k, \qquad A = A^\top \\[4pt] x_k &= \arg\min_{x \in x_0 + \mathcal{K}_k} \|b - Ax\|_2 \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$A = A^\top$</span> symmetric indefinite matrix</span>
              <span class="eq-key-item"><span class="eq-key-sym">$Q_k$</span> orthonormal Lanczos basis</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\bar{T}_k$</span> $(k+1)\times k$ tridiagonal factor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$x_k$</span> minimum-residual iterate</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Solve mixed-sign spectra safely:</strong> when $A$ is symmetric indefinite, CG can hit $p_k^\top A p_k \le 0$ and break down, whereas MINRES minimizes $\|b - Ax\|_2$ reliably.</li>
            <li><strong>Recover constant memory from symmetry:</strong> Arnoldi collapses to three-term Lanczos, holding storage to five fixed vectors regardless of iteration count.</li>
          </ul>
          <details class="math-drawer">
            <summary>Indefinite Block Structure</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \mathcal{A} &= \begin{bmatrix} K & B^\top \\ B & 0 \end{bmatrix} \\[4pt] \lambda_{\min}(\mathcal{A}) &\lt 0 \lt \lambda_{\max}(\mathcal{A}) \end{aligned}$$</div>
              <p>Saddle-point blocks pair an SPD leading block $K$ with constraint coupling $B$, yielding both negative and positive eigenvalues. Preconditioned MINRES requires an SPD preconditioner <span class="nowrap">$M$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A, b, x_0, x_k$`,
            short: 'Symmetric system & iterates',
            desc: R`Symmetric matrix $A = A^\top$, right-hand side $b$, initial guess $x_0$, and iterate $x_k \in x_0 + \mathcal{K}_k$.`
          },
          {
            sym: R`$Q_k, \bar{T}_k$`,
            short: 'Lanczos basis & tridiagonal',
            desc: R`Orthonormal Lanczos basis $Q_k$ and $(k+1)\times k$ symmetric tridiagonal projection $\bar{T}_k$.`
          },
          {
            sym: R`$\mathcal{K}_k$`,
            short: 'Krylov subspace',
            desc: R`Krylov subspace $\mathcal{K}_k(A, r_0)$ over which MINRES minimizes the 2-norm residual.`
          },
          {
            sym: R`$\mathcal{A}, K, B$`,
            short: 'Indefinite block matrix',
            desc: R`Saddle-point block operator $\mathcal{A}$ combining SPD block $K$ and constraint block $B$.`
          },
          {
            sym: R`$\lambda_{\min}, \lambda_{\max}, M$`,
            short: 'Spectral bounds & PC',
            desc: R`Extreme eigenvalues $\lambda_{\min} < 0 < \lambda_{\max}$ and SPD preconditioner $M$ required by preconditioned MINRES.`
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
          <div class="eq-card">
            <span class="eq-label">Stabilized Update</span>
            <div class="eq-math">$$\begin{aligned} r_k &= \psi_k(A)\,\phi_k(A)\,r_0 \\[4pt] \omega_k &= \frac{(As_k)^\top s_k}{(As_k)^\top (As_k)}, \quad \text{2 SpMVs / iter} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\phi_k, \psi_k$</span> BiCG and stabilizing polynomials</span>
              <span class="eq-key-item"><span class="eq-key-sym">$r_k, s_k$</span> full and half-step residuals</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\omega_k$</span> degree-1 residual step</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Constant memory for nonsymmetric $A$:</strong> when GMRES($m$) basis storage grows expensive, BiCGSTAB holds only six vectors at the cost of two SpMVs per iteration.</li>
            <li><strong>Non-monotone residual trade-off:</strong> residuals can oscillate and stall if $\omega_k$ approaches zero, pointing to preconditioning as the decisive lever for hard spectra.</li>
          </ul>
          <details class="math-drawer">
            <summary>BiCGSTAB Update Recursion</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \alpha_k &= \frac{\tilde{r}_0^\top r_k}{\tilde{r}_0^\top A p_k}, \qquad s_k = r_k - \alpha_k A p_k \\[4pt] x_{k+1} &= x_k + \alpha_k p_k + \omega_k s_k \\[4pt] r_{k+1} &= s_k - \omega_k A s_k \end{aligned}$$</div>
              <p>Fixed shadow residual $\tilde{r}_0$ defines BiCG step $\alpha_k$ along direction $p_k$, followed by a degree-1 minimum-residual correction along $s_k$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A, x_k, r_k, r_0$`,
            short: 'System & residuals',
            desc: R`Nonsymmetric matrix $A$, iterate $x_k$, residual $r_k = b - Ax_k$, and initial residual $r_0$.`
          },
          {
            sym: R`$\phi_k, \psi_k$`,
            short: 'Residual polynomials',
            desc: R`Degree-$k$ BiCG polynomial $\phi_k(A)$ and stabilizing product $\psi_k(A) = \prod_{j<k}(I - \omega_j A)$.`
          },
          {
            sym: R`$s_k, \omega_k$`,
            short: 'Half-step & damping',
            desc: R`Intermediate residual $s_k = r_k - \alpha_k A p_k$ and step $\omega_k$ minimizing $\|s_k - \omega A s_k\|_2$.`
          },
          {
            sym: R`$\tilde{r}_0, p_k, \alpha_k$`,
            short: 'Shadow & BiCG update',
            desc: R`Fixed shadow vector $\tilde{r}_0$, search direction $p_k$, and biorthogonal step length $\alpha_k$.`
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
          <div class="eq-card">
            <span class="eq-label">Split &amp; Spectrum</span>
            <div class="eq-math">$$\begin{aligned} \text{Left: } &M^{-1}Ax = M^{-1}b \\[4pt] \text{Right: } &AM^{-1}y = b, \quad x = M^{-1}y, \quad \Lambda(M^{-1}A) \approx \{1\} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$M^{-1}$</span> approximate inverse</span>
              <span class="eq-key-item"><span class="eq-key-sym">$y$</span> right-preconditioned variable ($x = M^{-1}y$)</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Lambda(M^{-1}A)$</span> preconditioned spectrum</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Cluster the spectrum near unity:</strong> applying an inexpensive operator $M^{-1} \approx A^{-1}$ compresses $\Lambda(M^{-1}A)$ around $(1, 0)$ to reduce Krylov iterations sharply.</li>
            <li><strong>Monitor true residuals on the right:</strong> right preconditioning leaves the stopping norm $\|r_k\|_2 = \|b - Ax_k\|_2$ unaltered and permits variable inner preconditioners in <code>fgmres</code>.</li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$A, x, b, y$`,
            short: 'Original & scaled vectors',
            desc: R`Linear system $Ax = b$ and transformed unknown $y = Mx$ used in right preconditioning.`
          },
          {
            sym: R`$M^{-1}$`,
            short: 'Preconditioner operator',
            desc: R`Inexpensive approximate inverse of $A$ applied once per Krylov iteration.`
          },
          {
            sym: R`$\Lambda(M^{-1}A)$`,
            short: 'Preconditioned spectrum',
            desc: R`Eigenvalue set of $M^{-1}A$ (identical to $\Lambda(AM^{-1})$), whose clustering around $(1, 0)$ governs convergence.`
          },
          {
            sym: R`$r_k$`,
            short: 'True residual',
            desc: R`Unpreconditioned residual $r_k = b - Ax_k$ directly minimized by right-preconditioned GMRES.`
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
          <div class="eq-card">
            <span class="eq-label">Level-k Fill</span>
            <div class="eq-math">$$\begin{aligned} A &= \tilde{L}\tilde{U} + R, \qquad \text{keep } \ell(i,j) \le k \\[4pt] \ell(i,j) &\leftarrow \min\bigl(\ell(i,j),\;\ell(i,m)+\ell(m,j)+1\bigr) \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\tilde{L}, \tilde{U}$</span> incomplete triangular factors</span>
              <span class="eq-key-item"><span class="eq-key-sym">$R$</span> dropped fill residual</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\ell(i,j)$</span> fill level via pivot $m$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k$</span> fill-level cap</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Build $M = \tilde{L}\tilde{U}$ directly from $A$:</strong> ILU($0$) preserves the original sparsity pattern for rapid setup and triangular solves.</li>
            <li><strong>Trade fill for iteration count:</strong> raising $k$ from $0$ to $1$ or $2$ lowers Krylov steps at modest setup cost, while grid-independent scaling still calls for multilevel coarsening.</li>
          </ul>
          <details class="math-drawer">
            <summary>ICC(k) &amp; Parallel Block Wrapping</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} &\texttt{-pc\_type bjacobi -sub\_pc\_type ilu} \\ &\texttt{-sub\_pc\_factor\_levels 1} \end{aligned}$$</div>
              <p>For distributed MPI matrices, wrap serial ILU or symmetric incomplete Cholesky (ICC) inside local blocks of <code>bjacobi</code> or <code>asm</code>.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A, \tilde{L}, \tilde{U}, R$`,
            short: 'Incomplete factors & error',
            desc: R`Matrix $A$ approximated by sparse triangular factors $\tilde{L}, \tilde{U}$ with dropped residual $R = A - \tilde{L}\tilde{U}$.`
          },
          {
            sym: R`$\ell(i,j)$`,
            short: 'Level of fill',
            desc: R`Symbolic fill depth initialized to $0$ on nonzeros of $A$ and $\infty$ on zeros, retained when $\ell(i,j) \le k$.`
          },
          {
            sym: R`$k, i, j, m$`,
            short: 'Cap & matrix indices',
            desc: R`Fill-level cap $k$, row and column indices $(i, j)$, and elimination pivot index $m < \min(i, j)$.`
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
          <div class="eq-card">
            <span class="eq-label">Two-Level V-Cycle</span>
            <div class="eq-math">$$\begin{aligned} r_c &= R(b - A x), \qquad A_c e_c = r_c \\[4pt] x &\leftarrow x + P e_c, \qquad A_c = R A P \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$R, P$</span> restriction and prolongation</span>
              <span class="eq-key-item"><span class="eq-key-sym">$r_c, e_c$</span> coarse residual and error</span>
              <span class="eq-key-item"><span class="eq-key-sym">$A_c$</span> Galerkin coarse operator</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Couple complementary scales:</strong> fine-level smoothers damp high-frequency errors, while the coarse operator $A_c = RAP$ resolves smooth global modes.</li>
            <li><strong>Achieve mesh-independent $\mathcal{O}(n)$ work:</strong> recursive V-cycles hold iteration counts flat as $n$ grows, pairing naturally with parallel subdomain solvers.</li>
          </ul>
          <details class="math-drawer">
            <summary>Two-Level Error Operator &amp; O(n) Work</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} E_{\mathrm{TG}} &= S^{\nu_2}\bigl(I - P A_c^{-1} R A\bigr) S^{\nu_1} \\[4pt] W_{\mathrm{V}} &= W_0\sum_{\ell=0}^{L} c^\ell \le \frac{W_0}{1 - c} = \mathcal{O}(n) \end{aligned}$$</div>
              <p>With $R = P^\top$ and SPD $A$, the Galerkin matrix $A_c = P^\top A P$ stays SPD. Pre/post-smoothing counts $(\nu_1, \nu_2)$ and coarsening ratio $c < 1$ across $L$ levels bound total work $W_{\mathrm{V}}$ to <span class="nowrap">$\mathcal{O}(n)$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A, x, b, n$`,
            short: 'Fine-grid system',
            desc: R`Fine-level matrix $A$, current iterate $x$, right-hand side $b$, and fine unknown count $n$.`
          },
          {
            sym: R`$R, P$`,
            short: 'Restrict & prolongate',
            desc: R`Transfer matrices mapping residuals fine-to-coarse ($R$) and corrections coarse-to-fine ($P$).`
          },
          {
            sym: R`$A_c, r_c, e_c$`,
            short: 'Coarse problem',
            desc: R`Projected coarse matrix $A_c = R A P$, restricted residual $r_c$, and coarse correction $e_c$.`
          },
          {
            sym: R`$E_{\mathrm{TG}}, S, \nu_1, \nu_2, I$`,
            short: 'Two-level error map',
            desc: R`Error propagator $E_{\mathrm{TG}}$, smoother $S$ applied $\nu_1$ pre- and $\nu_2$ post-sweeps, and identity $I$.`
          },
          {
            sym: R`$W_{\mathrm{V}}, W_0, L, \ell, c$`,
            short: 'V-cycle work bound',
            desc: R`Total V-cycle work $W_{\mathrm{V}}$, fine-level work $W_0$, level index $\ell = 0, \dots, L$, and coarsening factor $c < 1$.`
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
          <div class="eq-card">
            <span class="eq-label">Schwarz Operator</span>
            <div class="eq-math">$$\begin{aligned} M_{\mathrm{ASM}}^{-1} &= \sum_{s=1}^{P} R_s^\top A_s^{-1} R_s \\[4pt] \kappa(M_{\mathrm{ASM},2}^{-1} A) &\le C\!\left(1 + \frac{H}{\delta}\right) \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$P$</span> subdomain count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$R_s, A_s$</span> restriction and local block $R_s A R_s^\top$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$H, \delta$</span> subdomain width and overlap</span>
              <span class="eq-key-item"><span class="eq-key-sym">$M_{\mathrm{ASM},2}^{-1}$</span> two-level Schwarz</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Parallelize local solves:</strong> each processor restricts residuals via $R_s$, solves its local block $A_s = R_s A R_s^\top$ concurrently, and sums corrections back.</li>
            <li><strong>Exchange boundary information via overlap $\delta$:</strong> widening the halo ($\delta = 0$ recovers <code>bjacobi</code>) and adding a coarse space yield the two-level bound $\kappa \le C(1 + H/\delta)$, ready to compose in PETSc.</li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$P, s$`,
            short: 'Subdomains & index',
            desc: R`Total number of parallel subdomains $P$ indexed by $s = 1, \dots, P$.`
          },
          {
            sym: R`$R_s, A_s$`,
            short: 'Block restriction & operator',
            desc: R`Boolean restriction $R_s$ selecting overlapping subdomain $s$ and local matrix $A_s = R_s A R_s^\top$.`
          },
          {
            sym: R`$M_{\mathrm{ASM}}^{-1}, M_{\mathrm{ASM},2}^{-1}$`,
            short: 'One- & two-level ASM',
            desc: R`Additive Schwarz preconditioner $M_{\mathrm{ASM}}^{-1}$ and its two-level form $M_{\mathrm{ASM},2}^{-1}$ augmented with a coarse solve.`
          },
          {
            sym: R`$H, \delta, C, \kappa$`,
            short: 'Domain & condition bound',
            desc: R`Subdomain diameter $H$, overlap width $\delta$ (<code>-pc_asm_overlap</code>), mesh-independent constant $C$, and condition number $\kappa$.`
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
        lead: 'Combine matrix classes, Krylov methods, and preconditioners at runtime to verify mathematical compatibility and convergence.',
        overviewHint: 'Interactive PETSc Workbench',
        symbols: [
          {
            sym: R`$\texttt{Mat}$`,
            short: 'Matrix operator object',
            desc: 'PETSc sparse matrix representation encoding symmetry, definiteness, and parallel storage layout.'
          },
          {
            sym: R`$\texttt{KSP}$`,
            short: 'Krylov solver object',
            desc: 'PETSc linear solver context controlling iteration method, preconditioning side, restart length, and tolerances.'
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
        lead: 'Foundational numerical linear algebra textbooks, PETSc documentation, and Stanford course notes for further study.',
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
        sym: R`$\phi_k, \psi_k, \omega_k, \tilde{r}_0$`,
        short: 'BiCGSTAB operators',
        desc: R`BiCG and stabilizing polynomials $\phi_k, \psi_k$, degree-1 step $\omega_k$, and fixed shadow residual $\tilde{r}_0$.`,
        part: 'Part III · Iterative & Krylov'
      },
      {
        sym: R`$M^{-1}, \Lambda(M^{-1}A)$`,
        short: 'Preconditioner & spectrum',
        desc: R`Approximate inverse $M^{-1}$ clustering eigenvalues $\Lambda(M^{-1}A)$ around $(1, 0)$.`,
        part: 'Part IV · Preconditioning'
      },
      {
        sym: R`$\ell(i,j), \tilde{L}, \tilde{U}, R$`,
        short: 'ILU fill level & error',
        desc: R`Symbolic fill depth $\ell(i,j) \le k$ defining incomplete factors $\tilde{L}\tilde{U}$ with dropped residual $R = A - \tilde{L}\tilde{U}$.`,
        part: 'Part IV · Preconditioning'
      },
      {
        sym: R`$R, P, A_c, E_{\mathrm{TG}}$`,
        short: 'Multigrid operators',
        desc: R`Restriction $R$, prolongation $P$, projected coarse matrix $A_c = R A P$, and two-level error map $E_{\mathrm{TG}}$.`,
        part: 'Part IV · Preconditioning'
      },
      {
        sym: R`$R_s, A_s, H, \delta$`,
        short: 'Schwarz overlap',
        desc: R`Subdomain restriction $R_s$, local block $A_s = R_s A R_s^\top$, subdomain width $H$, and halo overlap $\delta$ (<code>-pc_asm_overlap</code>).`,
        part: 'Part IV · Preconditioning'
      },
      {
        sym: R`$\texttt{Mat}, \texttt{KSP}, \texttt{PC}$`,
        short: 'PETSc solver objects',
        desc: 'PETSc sparse matrix (<code>Mat</code>), Krylov solver (<code>KSP</code>), and preconditioner (<code>PC</code>) contexts configured at runtime.',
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
