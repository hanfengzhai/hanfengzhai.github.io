(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const R = String.raw;

  EduDeck.DECK_DATA = {
    meta: {
      storageKey: 'edudeck_finite_difference_method_theme_v1',
      defaultTheme: 'light',
      brandCode: 'FDM',
      kicker: 'Educational Tools · Numerical PDEs',
      tag: 'Numerical PDE Studio',
      title: 'Finite Difference Method',
      subtitle: 'Replace derivatives with local grid arithmetic to solve steady boundary problems and time-evolving PDEs.',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      heroAriaLabel: 'Animated 2D finite difference grid with pulsing five-point stencil',
      heroCtaLabel: 'Start Exploring →',
      notesHref: 'https://hanfengzhai.com/note',
      homeHref: 'https://hanfengzhai.com/',
      homeLabel: 'Home',
      homeLabelShort: 'Home',
      overviewKicker: 'Deck Navigator',
      overviewTitle: 'Finite Difference Method (18 Slides)',
      helpFoot: 'Tip: Interact directly with the numerical labs by adjusting grid spacing, stencil order, boundary conditions, or time step size. Manual interaction pauses autoplay automatically.',
      signoffKicker: 'Finite Difference Method',
      signoffHeading: 'Ready to discretize.',
      signoffSub: 'Press <kbd>S</kbd> for the symbol glossary, <kbd>G</kbd> for the 18-slide overview grid, or <kbd>T</kbd> for studio mode.'
    },

    parts: {
      intro: {
        label: 'The Problem',
        shortLabel: 'The Problem',
        legendLabel: 'The Problem'
      },
      'part-1': {
        label: 'Part I · Stencils',
        shortLabel: 'Part I · Stencils',
        legendLabel: 'Part I: Stencils'
      },
      'part-2': {
        label: 'Part II · BVPs',
        shortLabel: 'Part II · BVPs',
        legendLabel: 'Part II: BVPs'
      },
      'part-3': {
        label: 'Part III · Time & Stability',
        shortLabel: 'Part III · Time',
        legendLabel: 'Part III: Time'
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
        labId: 'hero-fdm',
        title: 'Finite Difference Method',
        plainTitle: 'Finite Difference Method',
        subtitle: 'Replace derivatives with local grid arithmetic to solve steady boundary problems and time-evolving PDEs.',
        overviewHint: 'Title & 2D Stencil Grid',
        symbols: []
      },

      /* 02 · The Problem: Heat along a metal rod */
      {
        id: 'heat-rod',
        partId: 'intro',
        layout: 'split',
        labId: 'fdm-problem',
        title: 'Heat along a metal rod',
        plainTitle: 'Heat along a metal rod',
        overviewHint: 'Continuous PDE vs. Discrete Grid',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} -\alpha \frac{d^2 u}{dx^2} &= q(x), \qquad u(0) = T_0, \quad u(L) = T_L \\[4pt] x_i &= i\,h, \qquad u_i \approx u(x_i), \qquad i = 0, 1, \dots, N \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>The task:</strong> find the steady temperature curve $u(x)$ along a heated rod using a finite list of node values $u_i$.</li>
            <li><strong>The FDM plan:</strong> trade continuous derivatives for simple neighbor differences on a regular spacing $h$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$h = \frac{L}{N}, \qquad u_0 = T_0, \qquad u_N = T_L$$</div>
              <p>Closed-form formulas cover simple heat sources $q(x)$, while discrete point equations handle arbitrary sources, varying properties, and time evolution.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u(x), u_i$`,
            short: 'Temperature & nodal value',
            desc: R`Continuous rod temperature $u(x)$ and its discrete numerical value $u_i$ at node $x_i$.`
          },
          {
            sym: R`$h$`,
            short: 'Grid spacing',
            desc: R`Uniform step size $L / N$ separating adjacent grid nodes $x_i$ and $x_{i+1}$.`
          },
          {
            sym: R`$q(x)$`,
            short: 'Heat source',
            desc: R`Distributed thermal source rate along the rod scaled by thermal diffusivity $\alpha$.`
          }
        ]
      },

      /* 03 · Roadmap (index layout renders clickable outline cards) */
      {
        id: 'roadmap',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'FDM roadmap',
        plainTitle: 'FDM roadmap',
        lead: 'Four stages from single-point Taylor formulas to stable PDE solvers.',
        overviewHint: 'Four-Part Deck Guide',
        outlineItems: [
          {
            partId: 'part-1',
            code: '01',
            title: 'Part I · Stencils',
            summary: 'Derive forward, backward, central, and curvature stencils from Taylor series and map truncation against roundoff error.',
            targetId: 'taylor-basics'
          },
          {
            partId: 'part-2',
            code: '02',
            title: 'Part II · BVPs',
            summary: 'Assemble sparse 1D and 2D linear systems, enforce Dirichlet, Neumann, and Robin boundaries, and compare higher-order stencils.',
            targetId: 'poisson-1d'
          },
          {
            partId: 'part-3',
            code: '03',
            title: 'Part III · Time &amp; Stability',
            summary: 'March heat and advection PDEs in time, diagnose blowup via von Neumann modes, and analyze wave dispersion and damping.',
            targetId: 'ftcs-heat'
          },
          {
            partId: 'synthesis',
            code: '04',
            title: 'References',
            summary: 'Canonical finite difference textbooks and Stanford course notes for further reading.',
            targetId: 'references'
          }
        ],
        symbols: []
      },

      /* 04 · Part I: Taylor series basics */
      {
        id: 'taylor-basics',
        partId: 'part-1',
        layout: 'split',
        labId: 'fdm-taylor',
        title: 'Taylor series basics',
        plainTitle: 'Taylor series basics',
        overviewHint: 'Polynomial Expansion at x + h',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$u(x + h) = u(x) + h\,u'(x) + \frac{h^2}{2}u''(x) + \frac{h^3}{6}u'''(x) + \mathcal{O}(h^4)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Local bridge:</strong> Taylor expansion writes a neighbor value $u(x+h)$ using derivatives evaluated at $x$.</li>
            <li><strong>Small steps dominate:</strong> shrinking $h$ makes higher powers $h^2, h^3$ vanish quickly near the anchor point.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} u(x + h) &= \sum_{k=0}^{m} \frac{h^k}{k!} u^{(k)}(x) + \frac{h^{m+1}}{(m+1)!} u^{(m+1)}(\xi) \\[4pt] u(x - h) &= u(x) - h\,u'(x) + \frac{h^2}{2}u''(x) - \frac{h^3}{6}u'''(x) + \mathcal{O}(h^4) \end{aligned}$$</div>
              <p>Alternating signs in $u(x-h)$ let us add or subtract neighbor expansions to isolate any derivative order.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u^{(k)}(x)$`,
            short: 'k-th derivative',
            desc: R`Exact $k$-th spatial derivative of $u$ evaluated at anchor point $x$.`
          },
          {
            sym: R`$\mathcal{O}(h^p)$`,
            short: 'Truncation order',
            desc: R`Asymptotic remainder bounded by $C h^p$ as grid spacing $h \to 0$.`
          }
        ]
      },

      /* 05 · Part I: Forward & backward diffs */
      {
        id: 'one-sided',
        partId: 'part-1',
        layout: 'split',
        labId: 'fdm-one-sided',
        title: 'Forward &amp; backward diffs',
        plainTitle: 'Forward & backward diffs',
        overviewHint: 'First-Order Secant Slopes',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} D_+ u_i &= \frac{u_{i+1} - u_i}{h} = u'(x_i) + \mathcal{O}(h) \\[4pt] D_- u_i &= \frac{u_i - u_{i-1}}{h} = u'(x_i) + \mathcal{O}(h) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Secant slope:</strong> each one-sided formula takes the straight chord across a single step of width $h$.</li>
            <li><strong>First-order error:</strong> halving $h$ cuts the slope error in half because the leading remainder scales linearly with $h$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} D_+ u(x) - u'(x) &= +\frac{h}{2} u''(x) + \frac{h^2}{6} u'''(x) + \dots \\[4pt] D_- u(x) - u'(x) &= -\frac{h}{2} u''(x) + \frac{h^2}{6} u'''(x) - \dots \end{aligned}$$</div>
              <p>On a curved graph with $u''(x) \ne 0$, forward and backward chords lean to opposite sides of the true tangent.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$D_+ u_i$`,
            short: 'Forward difference',
            desc: R`One-sided slope $(u_{i+1} - u_i)/h$ looking right from node $x_i$.`
          },
          {
            sym: R`$D_- u_i$`,
            short: 'Backward difference',
            desc: R`One-sided slope $(u_i - u_{i-1})/h$ looking left from node $x_i$.`
          },
          {
            sym: R`$\tau_h$`,
            short: 'Truncation error',
            desc: R`Difference between the finite difference formula and the exact derivative.`
          }
        ]
      },

      /* 06 · Part I: Central difference O(h²) */
      {
        id: 'central-diff',
        partId: 'part-1',
        layout: 'split',
        labId: 'fdm-central',
        title: 'Central difference O(h²)',
        plainTitle: 'Central difference O(h²)',
        overviewHint: 'Symmetric Cancellation & Slope 2',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$D_0 u_i = \frac{u_{i+1} - u_{i-1}}{2h} = u'(x_i) + \frac{h^2}{6} u'''(x_i) + \mathcal{O}(h^4)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Symmetric cancellation:</strong> subtracting $u(x-h)$ from $u(x+h)$ eliminates the linear $h\,u''$ bias completely.</li>
            <li><strong>Quadratic speedup:</strong> halving $h$ cuts the error by $4\times$, creating a clean slope of $2$ on a log-log plot.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u(x+h) - u(x-h) = 2h\,u'(x) + \frac{2h^3}{6}u'''(x) + \frac{2h^5}{120}u^{(5)}(x) + \dots$$</div>
              <p>Dividing by $2h$ leaves only even powers of $h$, and note that $D_0 = \frac{1}{2}(D_+ + D_-)$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$D_0 u_i$`,
            short: 'Central difference',
            desc: R`Symmetric second-order first derivative $(u_{i+1} - u_{i-1}) / (2h)$.`
          },
          {
            sym: R`$p$`,
            short: 'Order of accuracy',
            desc: R`Log-log error slope where error scales as $C h^p$.`
          }
        ]
      },

      /* 07 · Part I: Second derivative stencil */
      {
        id: 'second-deriv',
        partId: 'part-1',
        layout: 'split',
        labId: 'fdm-second',
        title: 'Second derivative stencil',
        plainTitle: 'Second derivative stencil',
        overviewHint: '3-Point Curvature Probe',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$D^2 u_i = \frac{u_{i-1} - 2u_i + u_{i+1}}{h^2} = u''(x_i) + \frac{h^2}{12}u^{(4)}(x_i) + \mathcal{O}(h^4)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Curvature probe:</strong> the weights $[1, -2, 1]/h^2$ compare $u_i$ against the midpoint average of its left and right neighbors.</li>
            <li><strong>Even symmetry:</strong> adding $u(x+h)$ and $u(x-h)$ cancels every odd derivative automatically to reach $\mathcal{O}(h^2)$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} u(x+h) + u(x-h) &= 2u(x) + h^2 u''(x) + \frac{h^4}{12}u^{(4)}(x) + \mathcal{O}(h^6) \\[4pt] D^2 u_i &= D_+(D_- u_i) = \frac{2}{h^2}\left(\frac{u_{i-1} + u_{i+1}}{2} - u_i\right) \end{aligned}$$</div>
              <p>Positive $D^2 u_i$ means the center node dips below its neighbor chord, indicating upward curvature.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$D^2 u_i$`,
            short: 'Second difference',
            desc: R`Three-point curvature approximation $(u_{i-1} - 2u_i + u_{i+1}) / h^2$.`
          },
          {
            sym: R`$[1,-2,1]$`,
            short: '3-point stencil weights',
            desc: R`Coefficients multiplying $(u_{i-1}, u_i, u_{i+1})$ in the second-order Laplacian.`
          }
        ]
      },

      /* 08 · Part I: Truncation vs. roundoff */
      {
        id: 'roundoff',
        partId: 'part-1',
        layout: 'split',
        labId: 'fdm-roundoff',
        title: 'Truncation vs. roundoff',
        plainTitle: 'Truncation vs. roundoff',
        overviewHint: 'Machine Epsilon V-Curve',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} E_{\text{total}}(h) \approx C\,h^p + \frac{2\,\varepsilon_{\text{mach}}\,|u|}{h} \\[5pt] h_{\text{opt}} \sim \varepsilon_{\text{mach}}^{1/(p+1)} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Competing limits:</strong> truncation shrinks as $h$ gets smaller, while subtracting nearly equal floats amplifies roundoff by $1/h$.</li>
            <li><strong>Double-precision floor:</strong> IEEE 754 precision ($\varepsilon_{\text{mach}} \approx 2.2\times 10^{-16}$) creates a V-curve minimum near $h \approx 10^{-8}$ or $10^{-5}$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\frac{d}{dh}\!\left(C h^p + \frac{\varepsilon}{h}\right) = 0 \implies h_{\text{opt}} = \left(\frac{\varepsilon}{p\,C}\right)^{1/(p+1)}$$</div>
              <p>For $D^2 u$ dividing by $h^2$, roundoff rises even steeper as $\varepsilon_{\text{mach}}/h^2$, shifting its sweet spot near $h \approx 10^{-4}$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\varepsilon_{\text{mach}}$`,
            short: 'Machine epsilon',
            desc: R`Relative floating-point rounding unit ($2^{-52} \approx 2.22 \times 10^{-16}$ in 64-bit IEEE 754).`
          },
          {
            sym: R`$h_{\text{opt}}$`,
            short: 'Optimal step size',
            desc: R`Step spacing minimizing combined truncation and floating-point cancellation error.`
          }
        ]
      },

      /* 09 · Part II: 1D Poisson tridiagonal */
      {
        id: 'poisson-1d',
        partId: 'part-2',
        layout: 'split',
        labId: 'fdm-poisson-1d',
        title: '1D Poisson tridiagonal',
        plainTitle: '1D Poisson tridiagonal',
        overviewHint: 'Sparse Matrix & Thomas Solve',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \frac{-u_{i-1} + 2u_i - u_{i+1}}{h^2} = f_i \\[5pt] \Longrightarrow \quad A\,\mathbf{u} = \mathbf{f} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Tridiagonal sparsity:</strong> writing one equation per interior node produces a symmetric matrix with only three nonzero diagonals.</li>
            <li><strong>Linear-time solve:</strong> the Thomas algorithm runs Gaussian elimination along the three bands in $\mathcal{O}(N)$ operations.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$A = \frac{1}{h^2}\begin{bmatrix} 2 & -1 & & \\ -1 & 2 & \ddots & \\ & \ddots & \ddots & -1 \\ & & -1 & 2 \end{bmatrix}, \qquad \mathrm{nnz}(A) = 3N - 2$$</div>
              <p>Because $A$ is symmetric positive definite and strictly diagonally dominant on boundary rows, Thomas elimination needs zero pivoting.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A$`,
            short: 'Stiffness matrix',
            desc: R`Sparse $N\times N$ tridiagonal operator encoding $-D^2$ on interior nodes.`
          },
          {
            sym: R`$\mathbf{u}, \mathbf{f}$`,
            short: 'Solution & source vectors',
            desc: R`Vectors of interior unknowns $u_1,\dots,u_N$ and right-hand side source values $f_i$.`
          }
        ]
      },

      /* 10 · Part II: Dirichlet & Neumann BCs */
      {
        id: 'boundary-bcs',
        partId: 'part-2',
        layout: 'split',
        labId: 'fdm-bcs',
        title: 'Dirichlet &amp; Neumann BCs',
        plainTitle: 'Dirichlet & Neumann BCs',
        overviewHint: 'Ghost Nodes at Domain Walls',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} \text{Dirichlet: } &u(0) = g_D, \qquad \text{Neumann: } u'(0) = g_N \\[4pt] \text{Ghost node: } &\frac{u_1 - u_{-1}}{2h} = g_N \implies u_{-1} = u_1 - 2h\,g_N \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Value vs. flux:</strong> Dirichlet pins the wall temperature directly, while Neumann sets the slope and Robin blends both.</li>
            <li><strong>Virtual ghost node:</strong> placing one extra node $u_{-1}$ outside the wall keeps $\mathcal{O}(h^2)$ accuracy at flux boundaries.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \frac{-u_{-1} + 2u_0 - u_1}{h^2} &= f_0 \;\Longrightarrow\; \frac{2u_0 - 2u_1}{h^2} = f_0 - \frac{2 g_N}{h} \\[4pt] \text{Robin: } &\beta\,u_0 - \frac{u_1 - u_{-1}}{2h} = g_R \end{aligned}$$</div>
              <p>Eliminating $u_{-1}$ folds the boundary flux cleanly into row $0$ of the tridiagonal system.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u_{-1}$`,
            short: 'Ghost node',
            desc: R`Fictitious exterior node at $x = -h$ eliminated using a centered boundary derivative.`
          },
          {
            sym: R`$g_D, g_N, g_R$`,
            short: 'Boundary data',
            desc: R`Prescribed boundary value (Dirichlet), slope (Neumann), or mixed flux (Robin).`
          }
        ]
      },

      /* 11 · Part II: 2D five-point Laplacian */
      {
        id: 'laplacian-2d',
        partId: 'part-2',
        layout: 'split',
        labId: 'fdm-laplacian-2d',
        title: '2D five-point Laplacian',
        plainTitle: '2D five-point Laplacian',
        overviewHint: 'Cross Stencil & SOR Relaxation',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$-\nabla_h^2 u_{i,j} = \frac{4 u_{i,j} - u_{i-1,j} - u_{i+1,j} - u_{i,j-1} - u_{i,j+1}}{h^2} = f_{i,j}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Compass stencil:</strong> adding the $x$ and $y$ curvature formulas couples each node to its four orthogonal neighbors.</li>
            <li><strong>Iterative sweeps:</strong> Gauss-Seidel and SOR update nodes across the 2D grid repeatedly until the residual drops to zero.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} u_{i,j}^{\text{GS}} &= \frac{1}{4}\bigl(u_{i-1,j} + u_{i+1,j} + u_{i,j-1} + u_{i,j+1} + h^2 f_{i,j}\bigr) \\[4pt] u_{i,j}^{(k+1)} &= (1 - \omega)\,u_{i,j}^{(k)} + \omega\,u_{i,j}^{\text{GS}}, \qquad \omega_{\text{opt}} = \frac{2}{1 + \sin(\pi/N)} \end{aligned}$$</div>
              <p>Successive Over-Relaxation ($1 \lt \omega \lt 2$) cuts iteration counts dramatically compared with Jacobi or plain Gauss-Seidel.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\nabla_h^2$`,
            short: 'Discrete 2D Laplacian',
            desc: R`Five-point finite difference approximation to $\partial_{xx} + \partial_{yy}$.`
          },
          {
            sym: R`$\omega$`,
            short: 'SOR relaxation factor',
            desc: R`Over-relaxation parameter ($1 \lt \omega \lt 2$) accelerating Gauss-Seidel convergence.`
          }
        ]
      },

      /* 12 · Part II: Higher-order stencils */
      {
        id: 'high-order',
        partId: 'part-2',
        layout: 'split',
        labId: 'fdm-high-order',
        title: 'Higher-order stencils',
        plainTitle: 'Higher-order stencils',
        overviewHint: '3-Point O(h²) vs. 5-Point O(h⁴)',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$u''(x_i) = \frac{-u_{i-2} + 16u_{i-1} - 30u_i + 16u_{i+1} - u_{i+2}}{12 h^2} + \mathcal{O}(h^4)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Wider footprint:</strong> combining neighbors at $\pm h$ and $\pm 2h$ cancels the $h^2 u^{(4)}$ error to reach fourth order.</li>
            <li><strong>Bandwidth trade:</strong> halving $h$ drops error $16\times$, while the matrix grows from $3$ to $5$ diagonals and needs extra wall treatment.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} D_4^2 u_i &= \frac{4}{3} D_h^2 u_i - \frac{1}{3} D_{2h}^2 u_i = u''(x_i) - \frac{h^4}{90}u^{(6)}(x_i) + \dots \\[4pt] D_4^1 u_i &= \frac{u_{i-2} - 8u_{i-1} + 8u_{i+1} - u_{i+2}}{12 h} = u'(x_i) + \mathcal{O}(h^4) \end{aligned}$$</div>
              <p>Richardson extrapolation of $D_h^2$ and $D_{2h}^2$ produces the exact 5-point fourth-order weights automatically.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$D_4^2 u_i$`,
            short: '4th-order curvature',
            desc: R`Five-point stencil $[-1, 16, -30, 16, -1]/(12 h^2)$ achieving $\mathcal{O}(h^4)$ error.`
          },
          {
            sym: R`$b_w$`,
            short: 'Matrix bandwidth',
            desc: R`Number of active diagonals in the assembled linear operator ($3$ for 2nd order, $5$ for 4th order).`
          }
        ]
      },

      /* 13 · Part III: Explicit FTCS heat flow */
      {
        id: 'ftcs-heat',
        partId: 'part-3',
        layout: 'split',
        labId: 'fdm-ftcs',
        title: 'Explicit FTCS heat flow',
        plainTitle: 'Explicit FTCS heat flow',
        overviewHint: 'Diffusion Limit r ≤ 0.5',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} u_i^{n+1} = u_i^n + r\bigl(u_{i-1}^n - 2u_i^n + u_{i+1}^n\bigr) \\[5pt] r = \frac{\alpha\,\Delta t}{\Delta x^2} \le \frac{1}{2} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Direct update:</strong> Forward-Time Central-Space marches straight from step $n$ to $n+1$ with zero linear solves.</li>
            <li><strong>Strict time barrier:</strong> crossing $r = 0.5$ turns the center weight $1 - 2r$ negative and triggers rapid sawtooth blowup.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u_i^{n+1} = r\,u_{i-1}^n + (1 - 2r)\,u_i^n + r\,u_{i+1}^n, \qquad \Delta t \le \frac{\Delta x^2}{2\alpha}$$</div>
              <p>When $0 \le r \le 1/2$, all three weights stay nonnegative and sum to $1$, guaranteeing bounded averages. Halving $\Delta x$ forces $4\times$ smaller $\Delta t$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$r$`,
            short: 'Diffusion number',
            desc: R`Dimensionless parabolic stability ratio $\alpha\,\Delta t / \Delta x^2$.`
          },
          {
            sym: R`$\Delta t$`,
            short: 'Time step',
            desc: R`Duration advancing discrete state $u^n$ to $u^{n+1}$.`
          },
          {
            sym: R`$\alpha$`,
            short: 'Thermal diffusivity',
            desc: R`Physical rate constant governing heat spreading in $u_t = \alpha u_{xx}$.`
          }
        ]
      },

      /* 14 · Part III: Von Neumann stability */
      {
        id: 'von-neumann',
        partId: 'part-3',
        layout: 'split',
        labId: 'fdm-von-neumann',
        title: 'Von Neumann stability',
        plainTitle: 'Von Neumann stability',
        overviewHint: 'Fourier Amplification |G(θ)| ≤ 1',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} u_j^n = G^n e^{i j \theta} \\[5pt] G_{\text{FTCS}}(\theta) = 1 - 4r\sin^2\!\left(\frac{\theta}{2}\right), \quad |G(\theta)| \le 1 \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Mode-by-mode test:</strong> plug a Fourier wave $e^{i j \theta}$ ($\theta = k\Delta x$) into the stencil to measure its single-step gain $G(\theta)$.</li>
            <li><strong>Nyquist danger:</strong> the highest grid frequency ($\theta = \pi$) drives $|G|$ past $1$ first, predicting exact blowup thresholds.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Heat FTCS: } &G(\theta) = 1 - 4r\sin^2(\theta/2) \implies |G(\pi)| = |1 - 4r| \le 1 \iff r \le \tfrac{1}{2} \\[4pt] \text{Upwind adv: } &G(\theta) = 1 - \nu(1 - e^{-i\theta}) \implies |G| \le 1 \iff 0 \le \nu \le 1 \end{aligned}$$</div>
              <p>By Parseval's theorem, keeping $|G(\theta)| \le 1$ across $\theta \in [0, \pi]$ guarantees $\ell^2$ stability of any periodic linear scheme.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$G(\theta)$`,
            short: 'Amplification factor',
            desc: R`Complex multiplier scaling Fourier mode $\theta = k\Delta x$ at each time step.`
          },
          {
            sym: R`$\theta = k\Delta x$`,
            short: 'Grid phase angle',
            desc: R`Dimensionless wavenumber ranging from $0$ (constant mode) to $\pi$ (sawtooth Nyquist mode).`
          }
        ]
      },

      /* 15 · Part III: Implicit & Crank-Nicolson */
      {
        id: 'implicit-cn',
        partId: 'part-3',
        layout: 'split',
        labId: 'fdm-implicit',
        title: 'Implicit &amp; Crank-Nicolson',
        plainTitle: 'Implicit & Crank-Nicolson',
        overviewHint: 'Unconditionally Stable Stepping',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \bigl(I - \theta_t\,r\,D^2\bigr)\mathbf{u}^{n+1} = \bigl(I + (1 - \theta_t)\,r\,D^2\bigr)\mathbf{u}^n \\[5pt] |G| \le 1 \; (\forall r \gt 0) \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>No step ceiling:</strong> Backward Euler ($\theta_t = 1$) and Crank-Nicolson ($\theta_t = 1/2$) remain stable for arbitrarily large $r$.</li>
            <li><strong>Fast implicit solve:</strong> each step solves one tridiagonal system in $\mathcal{O}(N)$ work, letting accuracy pick $\Delta t$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} G_{\text{BE}}(\theta) &= \frac{1}{1 + 4r\sin^2(\theta/2)} \in (0, 1] \\[4pt] G_{\text{CN}}(\theta) &= \frac{1 - 2r\sin^2(\theta/2)}{1 + 2r\sin^2(\theta/2)} \in (-1, 1] \end{aligned}$$</div>
              <p>Crank-Nicolson reaches $\mathcal{O}(\Delta t^2 + \Delta x^2)$ accuracy, while Backward Euler strongly damps sharp discontinuities when $r \gg 1$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\theta_t$`,
            short: 'Implicitness weight',
            desc: R`Time-stepping blend: $\theta_t = 0$ (FTCS), $\theta_t = 1/2$ (Crank-Nicolson), $\theta_t = 1$ (Backward Euler).`
          },
          {
            sym: R`$G_{\text{BE}}, G_{\text{CN}}$`,
            short: 'Implicit gains',
            desc: R`Amplification factors staying bounded inside $[-1, 1]$ for every $r \gt 0$.`
          }
        ]
      },

      /* 16 · Part III: Upwind vs. Lax-Wendroff */
      {
        id: 'advection',
        partId: 'part-3',
        layout: 'split',
        labId: 'fdm-advection',
        title: 'Upwind vs. Lax-Wendroff',
        plainTitle: 'Upwind vs. Lax-Wendroff',
        overviewHint: 'CFL Condition & Wave Transport',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} u_t + c\,u_x = 0, \quad \nu = \frac{c\,\Delta t}{\Delta x} \\[5pt] |\nu| \le 1 \; (\text{CFL}) \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Follow the flow:</strong> waves travel at speed $c$, so explicit advection requires $|\nu| \le 1$ and upstream dependence.</li>
            <li><strong>Smearing vs. ripples:</strong> Upwind damps sharp edges smoothly, while Lax-Wendroff keeps fronts steep with trailing oscillations.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Upwind ($c \gt 0$): } &u_i^{n+1} = u_i^n - \nu(u_i^n - u_{i-1}^n) \\[4pt] \text{Lax-Wendroff: } &u_i^{n+1} = u_i^n - \frac{\nu}{2}(u_{i+1}^n - u_{i-1}^n) + \frac{\nu^2}{2}(u_{i+1}^n - 2u_i^n + u_{i-1}^n) \end{aligned}$$</div>
              <p>Centered FTCS advection has $|G|^2 = 1 + \nu^2 \sin^2\theta \gt 1$ and blows up for every positive $\Delta t$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$c$`,
            short: 'Wave speed',
            desc: R`Constant advection velocity translating the profile $u(x, t) = u_0(x - c t)$.`
          },
          {
            sym: R`$\nu$`,
            short: 'CFL number',
            desc: R`Courant-Friedrichs-Lewy ratio $c\,\Delta t / \Delta x$ measuring cells crossed per time step.`
          }
        ]
      },

      /* 17 · Part III: Dispersion & dissipation */
      {
        id: 'dispersion',
        partId: 'part-3',
        layout: 'split',
        labId: 'fdm-dispersion',
        title: 'Dispersion &amp; dissipation',
        plainTitle: 'Dispersion & dissipation',
        overviewHint: 'Modified Wavenumber & Phase Speed',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} k^*\Delta x = \sin(k\Delta x) \quad (D_0) \\[5pt] \frac{c_{\text{num}}}{c} = \frac{-\arg G(\theta)}{\nu\,\theta} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Two wave errors:</strong> $|G(\theta)| \lt 1$ drains wave amplitude (dissipation), while $c_{\text{num}} \ne c$ shifts wave timing (dispersion).</li>
            <li><strong>Grid resolution rule:</strong> short waves near $k\Delta x \to \pi$ slow down strongly, so clean wave transport needs $10+$ points per wavelength.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{2nd-order } D_0:\quad &k^*\Delta x = \sin\theta \\[4pt] \text{4th-order } D_4^1:\quad &k^*\Delta x = \frac{4}{3}\sin\theta - \frac{1}{6}\sin(2\theta) \end{aligned}$$</div>
              <p>Even with zero dissipation ($|G| = 1$), dispersive schemes separate wave packets into trailing ripples because each wavenumber travels at a different numerical speed.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$k^*\Delta x$`,
            short: 'Modified wavenumber',
            desc: R`Effective discrete wavenumber seen by a finite difference derivative operator.`
          },
          {
            sym: R`$c_{\text{num}} / c$`,
            short: 'Relative phase speed',
            desc: R`Ratio of numerical wave propagation speed to exact speed $c$; values below $1$ lag behind.`
          }
        ]
      },

      /* 18 · Synthesis: References (Closing) */
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References',
        plainTitle: 'References',
        lead: 'Canonical textbooks and Stanford course notes for further study in finite difference methods.',
        overviewHint: 'Textbooks & Course Notes',
        symbols: []
      }
    ],

    atlasGroups: [],

    allSymbols: [
      {
        sym: R`$h, \Delta x$`,
        short: 'Spatial grid spacing',
        desc: R`Uniform distance between neighboring grid nodes $x_i$ and $x_{i+1}$.`,
        part: 'Part I · Stencils'
      },
      {
        sym: R`$D_+, D_-, D_0$`,
        short: 'First-derivative stencils',
        desc: R`Forward ($\mathcal{O}(h)$), backward ($\mathcal{O}(h)$), and central ($\mathcal{O}(h^2)$) slope operators.`,
        part: 'Part I · Stencils'
      },
      {
        sym: R`$D^2, D_4^2$`,
        short: 'Curvature stencils',
        desc: R`Second-order 3-point $[1,-2,1]/h^2$ and fourth-order 5-point $[-1,16,-30,16,-1]/(12 h^2)$ operators.`,
        part: 'Part I · Stencils'
      },
      {
        sym: R`$\varepsilon_{\text{mach}}, h_{\text{opt}}$`,
        short: 'Roundoff & optimal step',
        desc: R`IEEE 754 floating-point precision ($2.22\times 10^{-16}$) and optimal step minimizing truncation plus cancellation.`,
        part: 'Part I · Stencils'
      },
      {
        sym: R`$A\mathbf{u} = \mathbf{f}$`,
        short: 'Discrete BVP system',
        desc: R`Sparse banded linear system assembled from finite difference equations on interior nodes.`,
        part: 'Part II · BVPs'
      },
      {
        sym: R`$u_{-1}$`,
        short: 'Ghost node',
        desc: R`Virtual exterior point enforcing $\mathcal{O}(h^2)$ Neumann or Robin boundary conditions.`,
        part: 'Part II · BVPs'
      },
      {
        sym: R`$\nabla_h^2, \omega$`,
        short: '2D Laplacian & SOR factor',
        desc: R`Five-point compass stencil on 2D grids and relaxation weight $1 \lt \omega \lt 2$ for SOR sweeps.`,
        part: 'Part II · BVPs'
      },
      {
        sym: R`$r = \alpha\Delta t/\Delta x^2$`,
        short: 'Parabolic diffusion number',
        desc: R`Ratio governing explicit FTCS stability ($r \le 1/2$) for the 1D heat equation.`,
        part: 'Part III · Time & Stability'
      },
      {
        sym: R`$G(\theta), \theta = k\Delta x$`,
        short: 'Amplification & grid phase',
        desc: R`Per-step Fourier multiplier $G(\theta)$ tested across $\theta \in [0, \pi]$ for von Neumann stability.`,
        part: 'Part III · Time & Stability'
      },
      {
        sym: R`$\nu = c\Delta t/\Delta x$`,
        short: 'CFL number',
        desc: R`Courant-Friedrichs-Lewy ratio bounding explicit wave advection stability ($|\nu| \le 1$).`,
        part: 'Part III · Time & Stability'
      },
      {
        sym: R`$k^*\Delta x, c_{\text{num}}/c$`,
        short: 'Modified wavenumber & speed',
        desc: R`Spectral diagnostics quantifying numerical dispersion and amplitude dissipation vs. grid resolution.`,
        part: 'Part III · Time & Stability'
      }
    ],

    references: [
      {
        kind: 'Textbook',
        title: 'Finite Difference Methods for Ordinary and Partial Differential Equations',
        citation: 'R. J. LeVeque, SIAM (2007).',
        url: 'https://doi.org/10.1137/1.9780898717839',
        linkLabel: 'SIAM DOI'
      },
      {
        kind: 'Textbook',
        title: 'Finite Difference Schemes and Partial Differential Equations (2nd ed.)',
        citation: 'J. C. Strikwerda, SIAM (2004).',
        url: 'https://doi.org/10.1137/1.9780898717938',
        linkLabel: 'SIAM DOI'
      },
      {
        kind: 'Textbook',
        title: 'Fundamentals of Engineering Numerical Analysis (2nd ed.)',
        citation: 'P. Moin, Cambridge University Press (2010).',
        url: 'https://doi.org/10.1017/CBO9780511781438',
        linkLabel: 'Cambridge DOI'
      },
      {
        kind: 'Textbook',
        title: 'Numerical Partial Differential Equations: Finite Difference Methods',
        citation: 'J. W. Thomas, Springer Texts in Applied Mathematics 22 (1995).',
        url: 'https://doi.org/10.1007/978-1-4899-7278-1',
        linkLabel: 'Springer DOI'
      },
      {
        kind: 'Textbook',
        title: 'Numerical Solution of Partial Differential Equations (2nd ed.)',
        citation: 'K. W. Morton & D. F. Mayers, Cambridge University Press (2005).',
        url: 'https://doi.org/10.1017/CBO9780511812248',
        linkLabel: 'Cambridge DOI'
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
