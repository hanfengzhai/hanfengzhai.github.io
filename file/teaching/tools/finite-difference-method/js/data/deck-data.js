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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u(x), u_i$</span> continuous &amp; nodal temperature</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\alpha$</span> thermal diffusivity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$q(x)$</span> heat source per heat capacity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$T_0, T_L$</span> end temperatures at $0, L$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$x_i, h, N$</span> grid nodes, step $L/N$, intervals</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Continuous to discrete:</strong> represent the steady temperature curve $u(x)$ along a heated rod of length $L$ by $N + 1$ nodal values $u_i$ spaced by $h$.</li>
            <li><strong>The FDM strategy:</strong> replace continuous derivatives with local neighbor arithmetic on the grid, following the four-part roadmap ahead.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$h = \frac{L}{N}, \qquad u_0 = T_0, \qquad u_N = T_L$$</div>
              <p>Dividing Fourier's steady heat equation by volumetric heat capacity yields $-\alpha u'' = q(x)$. Closed-form formulas handle simple $q(x)$, while grid equations extend directly to general sources and unsteady PDEs.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u(x), u_i$`,
            short: 'Temperature & nodal value',
            desc: R`Continuous rod temperature $u(x)$ and its discrete numerical approximation $u_i$ at node $x_i$.`
          },
          {
            sym: R`$\alpha$`,
            short: 'Thermal diffusivity',
            desc: R`Material heat-conduction constant $k / (\rho c_p)$ with units of length squared per time.`
          },
          {
            sym: R`$q(x)$`,
            short: 'Heat source term',
            desc: R`Distributed volumetric heat generation rate divided by volumetric heat capacity along the rod.`
          },
          {
            sym: R`$L, T_0, T_L$`,
            short: 'Rod length & boundary values',
            desc: R`Total rod length $L$ and prescribed end temperatures $T_0 = u(0)$ and $T_L = u(L)$.`
          },
          {
            sym: R`$x_i, i, N, h$`,
            short: 'Uniform grid coordinates',
            desc: R`Grid node $x_i = i h$ for index $i = 0, \dots, N$, with $N$ intervals of uniform spacing $h = L / N$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u(x)$</span> smooth function at anchor $x$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> spatial step to neighbor $x + h$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u', u'', u'''$</span> derivatives at $x$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{O}(h^4)$</span> fourth-order remainder</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Local bridge:</strong> Taylor expansion expresses a neighbor value $u(x + h)$ directly in terms of derivatives evaluated at $x$.</li>
            <li><strong>Path to stencils:</strong> shrinking $h$ makes higher powers vanish rapidly, letting us solve for $u'(x)$ and form one-sided differences next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} u(x + h) &= \sum_{k=0}^{m} \frac{h^k}{k!} u^{(k)}(x) + \frac{h^{m+1}}{(m+1)!} u^{(m+1)}(\xi) \\[4pt] u(x - h) &= u(x) - h\,u'(x) + \frac{h^2}{2}u''(x) - \frac{h^3}{6}u'''(x) + \mathcal{O}(h^4) \end{aligned}$$</div>
              <p>Here $m$ is the truncation degree, $k$ indexes each term, and $\xi$ lies strictly between $x$ and $x + h$. Alternating signs in $u(x - h)$ allow neighbor combinations that isolate any derivative order.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u(x), x, h$`,
            short: 'Function, anchor & step',
            desc: R`Smooth field $u$ expanded from anchor point $x$ to neighboring location $x \pm h$.`
          },
          {
            sym: R`$u^{(k)}(x)$`,
            short: 'k-th derivative',
            desc: R`Exact $k$-th spatial derivative of $u$ evaluated at anchor point $x$ (including $u', u'', u'''$).`
          },
          {
            sym: R`$\mathcal{O}(h^p)$`,
            short: 'Truncation order',
            desc: R`Asymptotic remainder bounded in magnitude by a constant multiple of $h^p$ as $h \to 0$.`
          },
          {
            sym: R`$m, k, \xi$`,
            short: 'Expansion degree, index & remainder point',
            desc: R`Polynomial truncation degree $m$, summation index $k$, and intermediate point $\xi$ between $x$ and $x + h$ in Lagrange's remainder.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$D_+, D_-$</span> forward &amp; backward slope operators</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_i, u_{i\pm 1}$</span> node value &amp; neighbors</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> uniform step size</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u'(x_i)$</span> exact tangent slope at $x_i$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Secant slopes:</strong> rearranging the $u(x_i \pm h)$ Taylor series produces forward ($D_+$) and backward ($D_-$) chords across one step $h$.</li>
            <li><strong>First-order bias:</strong> halving $h$ cuts the error in half because leading errors $\pm\frac{h}{2}u''(x_i)$ have opposite signs, which we cancel next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \tau_h^+ &= D_+ u(x_i) - u'(x_i) = +\frac{h}{2} u''(x_i) + \frac{h^2}{6} u'''(x_i) + \dots \\[4pt] \tau_h^- &= D_- u(x_i) - u'(x_i) = -\frac{h}{2} u''(x_i) + \frac{h^2}{6} u'''(x_i) - \dots \end{aligned}$$</div>
              <p>On any curved graph with $u''(x_i) \ne 0$, forward and backward secants lean to opposite sides of the true tangent by equal leading amounts.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$D_+ u_i$`,
            short: 'Forward difference',
            desc: R`One-sided slope $(u_{i+1} - u_i)/h$ using node $x_i$ and its right neighbor $x_{i+1}$.`
          },
          {
            sym: R`$D_- u_i$`,
            short: 'Backward difference',
            desc: R`One-sided slope $(u_i - u_{i-1})/h$ using node $x_i$ and its left neighbor $x_{i-1}$.`
          },
          {
            sym: R`$u_i, u_{i\pm 1}, h$`,
            short: 'Nodal values & spacing',
            desc: R`Grid values at $x_i$ and adjacent nodes $x_i \pm h$ separated by spacing $h$.`
          },
          {
            sym: R`$u'(x_i), u''(x_i), u'''(x_i)$`,
            short: 'Exact derivatives at node',
            desc: R`First, second, and third spatial derivatives of $u$ evaluated at $x_i$.`
          },
          {
            sym: R`$\tau_h^\pm$`,
            short: 'Truncation error',
            desc: R`Local error $D_\pm u(x_i) - u'(x_i)$ between a one-sided stencil and the exact derivative.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$D_0 u_i$</span> central slope operator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_{i\pm 1}$</span> left &amp; right neighbors</span>
              <span class="eq-key-item"><span class="eq-key-sym">$2h$</span> centered span across $x_i$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u'(x_i), u'''(x_i)$</span> 1st &amp; 3rd derivatives</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Symmetric cancellation:</strong> averaging $D_+$ and $D_-$ subtracts $u(x_i - h)$ from $u(x_i + h)$ and eliminates the linear $h\,u''$ bias completely.</li>
            <li><strong>Quadratic speedup:</strong> halving $h$ cuts the error by $4\times$ (slope $p = 2$). Adding the same two expansions next isolates curvature $u''$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u(x_i+h) - u(x_i-h) = 2h\,u'(x_i) + \frac{2h^3}{6}u'''(x_i) + \frac{2h^5}{120}u^{(5)}(x_i) + \dots$$</div>
              <p>Dividing by $2h$ leaves only even powers of $h$, confirming $D_0 = \frac{1}{2}(D_+ + D_-)$ has second-order accuracy $p = 2$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$D_0 u_i$`,
            short: 'Central difference',
            desc: R`Symmetric second-order first derivative $(u_{i+1} - u_{i-1}) / (2h)$ equal to $\frac{1}{2}(D_+ + D_-)$.`
          },
          {
            sym: R`$u_{i\pm 1}, h$`,
            short: 'Neighbor values & step',
            desc: R`Grid values at $x_i \pm h$ spanning width $2h$ centered at node $x_i$.`
          },
          {
            sym: R`$u'(x_i), u'''(x_i), u^{(5)}(x_i)$`,
            short: 'Odd derivatives at node',
            desc: R`Exact first, third, and fifth derivatives of $u$ at $x_i$ surviving the antisymmetric difference.`
          },
          {
            sym: R`$p$`,
            short: 'Order of accuracy',
            desc: R`Log-log error slope where truncation error scales as $C h^p$ ($p = 2$ for $D_0$).`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$D^2 u_i$</span> 3-point second difference</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_{i-1}, u_i, u_{i+1}$</span> stencil node values</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h^2$</span> squared grid spacing</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u'', u^{(4)}$</span> 2nd &amp; 4th derivatives at $x_i$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Curvature probe:</strong> adding $u(x_i + h)$ and $u(x_i - h)$ cancels all odd derivatives, yielding weights $[1, -2, 1]/h^2$ that measure sag from the neighbor chord.</li>
            <li><strong>Finite-precision caution:</strong> both $D_0$ and $D^2$ converge at $\mathcal{O}(h^2)$ in exact math, yet shrinking $h$ too far in computer floats triggers roundoff next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} u(x_i+h) + u(x_i-h) &= 2u(x_i) + h^2 u''(x_i) + \frac{h^4}{12}u^{(4)}(x_i) + \mathcal{O}(h^6) \\[4pt] D^2 u_i &= D_+(D_- u_i) = \frac{2}{h^2}\left(\frac{u_{i-1} + u_{i+1}}{2} - u_i\right) \end{aligned}$$</div>
              <p>Positive $D^2 u_i$ means the center node $u_i$ sits below the midpoint average of $u_{i-1}$ and $u_{i+1}$, signaling upward curvature.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$D^2 u_i$`,
            short: 'Second difference',
            desc: R`Three-point curvature approximation $(u_{i-1} - 2u_i + u_{i+1}) / h^2$, equal to $D_+(D_- u_i)$.`
          },
          {
            sym: R`$u_{i-1}, u_i, u_{i+1}$`,
            short: 'Three-point stencil values',
            desc: R`Nodal values at $x_i - h$, $x_i$, and $x_i + h$ weighted by $[1, -2, 1]/h^2$.`
          },
          {
            sym: R`$h$`,
            short: 'Grid spacing',
            desc: R`Uniform node spacing appearing squared in the denominator $h^2$ of $D^2$.`
          },
          {
            sym: R`$u''(x_i), u^{(4)}(x_i)$`,
            short: 'Even derivatives at node',
            desc: R`Exact curvature $u''$ and leading fourth-derivative truncation coefficient $u^{(4)}$ at $x_i$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$E_{\text{total}}(h)$</span> combined numerical error</span>
              <span class="eq-key-item"><span class="eq-key-sym">$C, p$</span> truncation constant &amp; order</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\varepsilon_{\text{mach}}$</span> float64 precision ($\approx 2.2\times 10^{-16}$)</span>
              <span class="eq-key-item"><span class="eq-key-sym">$|u|, h_{\text{opt}}$</span> function scale &amp; optimal step</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Competing limits:</strong> truncation falls as $C h^p$ when $h$ shrinks, while subtracting nearly equal floats amplifies rounding error by $1/h$.</li>
            <li><strong>Sweet spot &amp; next step:</strong> IEEE 754 precision places $h_{\text{opt}}$ near $10^{-8}$ ($D_+$) or $10^{-5}$ ($D_0$). Next, Part II assembles $D^2$ across a full domain.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\frac{d}{dh}\!\left(C h^p + \frac{2\,\varepsilon_{\text{mach}}\,|u|}{h}\right) = 0 \implies h_{\text{opt}} = \left(\frac{2\,\varepsilon_{\text{mach}}\,|u|}{p\,C}\right)^{1/(p+1)}$$</div>
              <p>For $D^2 u$ dividing by $h^2$, roundoff rises steeper as $4\,\varepsilon_{\text{mach}}\,|u|/h^2$, placing its optimal spacing near $h_{\text{opt}} \sim \varepsilon_{\text{mach}}^{1/4} \approx 10^{-4}$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$E_{\text{total}}(h)$`,
            short: 'Total approximation error',
            desc: R`Sum of Taylor truncation error $C h^p$ and floating-point cancellation error at step size $h$.`
          },
          {
            sym: R`$C, p$`,
            short: 'Truncation constant & order',
            desc: R`Derivative-dependent prefactor $C$ and order of accuracy $p$ ($p = 1$ for $D_+$, $p = 2$ for $D_0$).`
          },
          {
            sym: R`$\varepsilon_{\text{mach}}$`,
            short: 'Machine epsilon',
            desc: R`Relative floating-point precision ($2^{-52} \approx 2.22 \times 10^{-16}$ in 64-bit IEEE 754).`
          },
          {
            sym: R`$|u|, h, h_{\text{opt}}$`,
            short: 'Scale, step & optimal spacing',
            desc: R`Local function magnitude $|u|$, step spacing $h$, and optimal spacing $h_{\text{opt}}$ minimizing total error.`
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
            <div class="eq-math">$$\begin{gathered} \frac{-u_{i-1} + 2u_i - u_{i+1}}{h^2} = f_i \quad (i = 1, \dots, N) \\[5pt] \Longrightarrow \quad A\,\mathbf{u} = \mathbf{f} \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u_i, f_i$</span> interior unknowns &amp; source values</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h, N$</span> spacing &amp; interior node count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$A$</span> $N\times N$ tridiagonal operator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{u}, \mathbf{f}$</span> unknown &amp; forcing vectors</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Tridiagonal sparsity:</strong> writing $-D^2 u_i = f_i$ at $N$ interior nodes (with $u_0 = u_{N+1} = 0$) produces a symmetric matrix with three nonzero diagonals.</li>
            <li><strong>Linear-time solve:</strong> Thomas elimination solves $A\mathbf{u} = \mathbf{f}$ in $\mathcal{O}(N)$ operations. Next, we handle general nonzero wall conditions.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$A = \frac{1}{h^2}\begin{bmatrix} 2 & -1 & & \\ -1 & 2 & \ddots & \\ & \ddots & \ddots & -1 \\ & & -1 & 2 \end{bmatrix}, \qquad \mathrm{nnz}(A) = 3N - 2$$</div>
              <p>With uniform spacing $h = L/(N+1)$, $A$ is symmetric positive definite and irreducibly diagonally dominant, so Thomas elimination needs no pivoting.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$A$`,
            short: 'Tridiagonal stiffness matrix',
            desc: R`Sparse $N\times N$ symmetric positive definite matrix encoding $-D^2$ on interior nodes.`
          },
          {
            sym: R`$\mathbf{u}, \mathbf{f}$`,
            short: 'Solution & source vectors',
            desc: R`Vectors of interior unknowns $u_1,\dots,u_N$ and forcing samples $f_1,\dots,f_N$.`
          },
          {
            sym: R`$u_i, f_i, i$`,
            short: 'Nodal unknown, source & index',
            desc: R`Discrete solution $u_i$ and right-hand source $f_i = f(x_i)$ at interior index $i = 1,\dots,N$ with $u_0 = u_{N+1} = 0$.`
          },
          {
            sym: R`$h, N, \mathrm{nnz}(A)$`,
            short: 'Spacing, size & nonzeros',
            desc: R`Grid spacing $h = L/(N+1)$, count $N$ of interior unknowns, and total nonzero count $3N - 2$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$g_D, g_N$</span> prescribed wall value &amp; slope</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_{-1}$</span> virtual exterior ghost node at $-h$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_0, u_1$</span> wall &amp; first interior node</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> grid spacing</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Value vs. flux:</strong> Dirichlet pins the boundary value directly into the right-hand side, while Neumann prescribes slope and Robin blends both.</li>
            <li><strong>Second-order ghost node:</strong> eliminating one virtual node $u_{-1}$ preserves $\mathcal{O}(h^2)$ accuracy at walls. Next, we extend $D^2$ into 2D.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \frac{-u_{-1} + 2u_0 - u_1}{h^2} &= f_0 \quad\Longrightarrow\quad \frac{2u_0 - 2u_1}{h^2} = f_0 - \frac{2 g_N}{h} \\[4pt] \text{Robin: } &\beta\,u_0 - \frac{u_1 - u_{-1}}{2h} = g_R \end{aligned}$$</div>
              <p>Here $f_0 = f(0)$ is the source at the left wall, $\beta$ weights the Robin value term, and $g_R$ is the prescribed mixed flux. Eliminating $u_{-1}$ folds the boundary condition cleanly into row $0$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u_{-1}$`,
            short: 'Ghost node',
            desc: R`Fictitious exterior node at $x = -h$ eliminated through a centered boundary derivative.`
          },
          {
            sym: R`$u_0, u_1, h$`,
            short: 'Wall node, neighbor & spacing',
            desc: R`Boundary value $u_0 = u(0)$, first interior value $u_1 = u(h)$, and uniform step size $h$.`
          },
          {
            sym: R`$g_D, g_N, g_R$`,
            short: 'Boundary data',
            desc: R`Prescribed boundary value (Dirichlet $g_D$), slope (Neumann $g_N$), or mixed flux (Robin $g_R$).`
          },
          {
            sym: R`$f_0, \beta$`,
            short: 'Wall source & Robin weight',
            desc: R`Forcing value $f_0 = f(0)$ at the boundary and Robin transfer coefficient $\beta$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\nabla_h^2$</span> discrete 2D Laplacian</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_{i,j}, f_{i,j}$</span> field &amp; source at node $(i,j)$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$i, j$</span> grid indices in $x$ and $y$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> uniform spacing $\Delta x = \Delta y$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Compass stencil:</strong> summing the 1D $D^2$ stencil along $x$ and $y$ couples each node $(i, j)$ to its four orthogonal neighbors.</li>
            <li><strong>Iterative sweeps:</strong> Gauss-Seidel and SOR update the 2D grid until the residual vanishes. Next, we raise spatial order beyond $\mathcal{O}(h^2)$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} u_{i,j}^{\text{GS}} &= \frac{1}{4}\bigl(u_{i-1,j} + u_{i+1,j} + u_{i,j-1} + u_{i,j+1} + h^2 f_{i,j}\bigr) \\[4pt] u_{i,j}^{(k+1)} &= (1 - \omega)\,u_{i,j}^{(k)} + \omega\,u_{i,j}^{\text{GS}}, \qquad \omega_{\text{opt}} = \frac{2}{1 + \sin(\pi/N)} \end{aligned}$$</div>
              <p>On an $N$-interval square grid, Successive Over-Relaxation ($1 \lt \omega \lt 2$) blends sweep $k$ with the Gauss-Seidel update $u_{i,j}^{\text{GS}}$ to accelerate convergence markedly.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\nabla_h^2$`,
            short: 'Discrete 2D Laplacian',
            desc: R`Five-point finite difference approximation to $\partial_{xx} + \partial_{yy}$ on a uniform grid.`
          },
          {
            sym: R`$u_{i,j}, f_{i,j}$`,
            short: '2D nodal field & source',
            desc: R`Discrete solution $u_{i,j}$ and forcing value $f_{i,j}$ at grid coordinates $(i h, j h)$.`
          },
          {
            sym: R`$i, j, h, N$`,
            short: 'Grid indices, spacing & intervals',
            desc: R`Horizontal and vertical indices $i, j$, uniform step $h = 1/N$, and $N$ intervals per side.`
          },
          {
            sym: R`$\omega, \omega_{\text{opt}}, k, u_{i,j}^{\text{GS}}$`,
            short: 'SOR factor, sweep & GS target',
            desc: R`Relaxation weight $\omega \in (1, 2)$, optimal weight $\omega_{\text{opt}}$, sweep counter $k$, and Gauss-Seidel update $u_{i,j}^{\text{GS}}$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u''(x_i)$</span> exact curvature at $x_i$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$u_{i\pm 1}, u_{i\pm 2}$</span> one- &amp; two-step neighbors</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> uniform grid spacing</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{O}(h^4)$</span> fourth-order truncation error</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Wider footprint:</strong> combining neighbors at $\pm h$ and $\pm 2h$ cancels the $h^2 u^{(4)}$ error to reach fourth order, dropping error $16\times$ when $h$ halves.</li>
            <li><strong>Bandwidth trade:</strong> matrix bandwidth grows from $b_w = 3$ to $5$ diagonals and needs boundary care. Next, Part III brings in time evolution.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} D_4^2 u_i &= \frac{4}{3} D_h^2 u_i - \frac{1}{3} D_{2h}^2 u_i = u''(x_i) - \frac{h^4}{90}u^{(6)}(x_i) + \dots \\[4pt] D_4^1 u_i &= \frac{u_{i-2} - 8u_{i-1} + 8u_{i+1} - u_{i+2}}{12 h} = u'(x_i) + \mathcal{O}(h^4) \end{aligned}$$</div>
              <p>Richardson extrapolation combining the spacing-$h$ stencil $D_h^2$ and spacing-$2h$ stencil $D_{2h}^2$ yields the exact 5-point fourth-order weights automatically.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$D_4^2 u_i, D_4^1 u_i$`,
            short: '4th-order stencils',
            desc: R`Five-point $\mathcal{O}(h^4)$ approximations to $u''(x_i)$ and $u'(x_i)$ using offsets $\pm h$ and $\pm 2h$.`
          },
          {
            sym: R`$u_{i\pm 1}, u_{i\pm 2}, h$`,
            short: 'Stencil neighbors & spacing',
            desc: R`Nodal values one and two grid steps away from $x_i$ on uniform spacing $h$.`
          },
          {
            sym: R`$D_h^2, D_{2h}^2, u^{(6)}$`,
            short: 'Extrapolation terms',
            desc: R`Second-order curvature stencils on steps $h$ and $2h$, plus the leading sixth-derivative error term $u^{(6)}(x_i)$.`
          },
          {
            sym: R`$b_w$`,
            short: 'Matrix bandwidth',
            desc: R`Count of active diagonals in the discrete operator ($b_w = 3$ for 2nd order, $b_w = 5$ for 4th order).`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u_i^n$</span> temperature at node $i$, time step $n$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$r$</span> dimensionless diffusion number</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\alpha$</span> thermal diffusivity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta t, \Delta x$</span> time step &amp; spatial spacing</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Direct marching:</strong> pairing forward time ($D_{+,t}$) with central space ($D^2$) advances $u_t = \alpha u_{xx}$ from step $n$ to $n + 1$ with no linear solves.</li>
            <li><strong>Strict barrier:</strong> crossing $r = 0.5$ turns the center weight $1 - 2r$ negative and triggers sawtooth blowup, which Fourier modes explain next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u_i^{n+1} = r\,u_{i-1}^n + (1 - 2r)\,u_i^n + r\,u_{i+1}^n, \qquad \Delta t \le \frac{\Delta x^2}{2\alpha}$$</div>
              <p>For $0 \le r \le 1/2$, all three convex weights stay nonnegative and sum to $1$, keeping updates bounded. Halving $\Delta x$ forces a $4\times$ smaller $\Delta t$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u_i^n, i, n$`,
            short: 'Discrete state & indices',
            desc: R`Numerical temperature $u(x_i, t_n)$ at spatial node $i$ and time level $n$.`
          },
          {
            sym: R`$r$`,
            short: 'Diffusion number',
            desc: R`Dimensionless parabolic stability ratio $\alpha\,\Delta t / \Delta x^2$ (stable for $r \le 1/2$).`
          },
          {
            sym: R`$\Delta t, \Delta x$`,
            short: 'Time & space steps',
            desc: R`Time increment $\Delta t$ advancing $u^n$ to $u^{n+1}$ and uniform spatial spacing $\Delta x$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u_j^n$</span> mode at node $j$, step $n$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$G(\theta)$</span> single-step amplification factor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\theta = k\Delta x$</span> grid phase angle in $[0, \pi]$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$i, r$</span> imaginary unit $\sqrt{-1}$ &amp; diffusion ratio</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Mode-by-mode test:</strong> substituting a Fourier wave $e^{i j \theta}$ into the stencil yields the single-step gain $G(\theta)$ for every grid frequency.</li>
            <li><strong>Nyquist trigger:</strong> the sawtooth mode ($\theta = \pi$) drives $|G|$ past $1$ first at $r = 1/2$. Implicit stepping removes this ceiling next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Heat FTCS: } &G(\theta) = 1 - 4r\sin^2(\theta/2) \implies |G(\pi)| = |1 - 4r| \le 1 \iff r \le \tfrac{1}{2} \\[4pt] \text{Upwind adv: } &G(\theta) = 1 - \nu(1 - e^{-i\theta}) \implies |G| \le 1 \iff 0 \le \nu \le 1 \end{aligned}$$</div>
              <p>Here $\nu = c\Delta t/\Delta x$ is the advection CFL ratio. By Parseval's theorem, $|G(\theta)| \le 1$ across $\theta \in [0, \pi]$ guarantees $\ell^2$ stability of periodic linear schemes.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u_j^n, j, n, i$`,
            short: 'Fourier mode & indices',
            desc: R`Grid solution at spatial index $j$ and time step $n$, with imaginary unit $i = \sqrt{-1}$.`
          },
          {
            sym: R`$G(\theta)$`,
            short: 'Amplification factor',
            desc: R`Complex per-step multiplier scaling Fourier mode $\theta$. Stability requires $|G(\theta)| \le 1$.`
          },
          {
            sym: R`$\theta = k\Delta x$`,
            short: 'Grid phase angle',
            desc: R`Dimensionless wavenumber (physical wavenumber $k$ times $\Delta x$) from $0$ to Nyquist $\pi$.`
          },
          {
            sym: R`$r, \nu$`,
            short: 'Diffusion & CFL numbers',
            desc: R`Parabolic ratio $r = \alpha\Delta t/\Delta x^2$ for heat flow and hyperbolic ratio $\nu = c\Delta t/\Delta x$ for advection.`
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
            <div class="eq-math">$$\begin{gathered} \bigl(I - \theta_t\,\alpha\,\Delta t\,D^2\bigr)\mathbf{u}^{n+1} = \bigl(I + (1 - \theta_t)\,\alpha\,\Delta t\,D^2\bigr)\mathbf{u}^n \\[5pt] |G(\theta)| \le 1 \quad (\forall r = \alpha\Delta t/\Delta x^2 \gt 0) \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$I, D^2$</span> identity &amp; discrete Laplacian</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\theta_t$</span> implicit weight ($1/2$ CN, $1$ BE)</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{u}^n, \alpha, \Delta t$</span> state vector, diffusivity &amp; step</span>
              <span class="eq-key-item"><span class="eq-key-sym">$G(\theta), r$</span> mode gain &amp; diffusion number</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>No step ceiling:</strong> evaluating $D^2$ at step $n + 1$ keeps Backward Euler ($\theta_t = 1$) and Crank-Nicolson ($\theta_t = 1/2$) stable for every $r \gt 0$.</li>
            <li><strong>Tridiagonal cost:</strong> each step solves one $\mathcal{O}(N)$ Thomas system so accuracy sets $\Delta t$. Next, we turn from diffusion to directional wave transport.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} G_{\text{BE}}(\theta) &= \frac{1}{1 + 4r\sin^2(\theta/2)} \in (0, 1] \\[4pt] G_{\text{CN}}(\theta) &= \frac{1 - 2r\sin^2(\theta/2)}{1 + 2r\sin^2(\theta/2)} \in (-1, 1] \end{aligned}$$</div>
              <p>Because $\alpha\Delta t\,D^2$ scales Fourier mode $\theta$ by $-4r\sin^2(\theta/2)$, both schemes stay bounded in $[-1, 1]$. Crank-Nicolson reaches $\mathcal{O}(\Delta t^2 + \Delta x^2)$, while Backward Euler damps sharp jumps strongly when $r \gg 1$.</p>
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
            sym: R`$I, D^2, \mathbf{u}^n$`,
            short: 'Operators & state vector',
            desc: R`Identity matrix $I$, discrete second-derivative operator $D^2$, and grid vector $\mathbf{u}^n$ at step $n$.`
          },
          {
            sym: R`$\alpha, \Delta t, \Delta x, r$`,
            short: 'Diffusivity, steps & ratio',
            desc: R`Thermal diffusivity $\alpha$, time and space steps $\Delta t, \Delta x$, and diffusion number $r = \alpha\Delta t/\Delta x^2$.`
          },
          {
            sym: R`$G_{\text{BE}}, G_{\text{CN}}, \theta$`,
            short: 'Implicit gains & phase',
            desc: R`Backward Euler and Crank-Nicolson amplification factors across grid phase angle $\theta = k\Delta x$, bounded in $[-1, 1]$ for all $r \gt 0$.`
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
            <div class="eq-math">$$\begin{gathered} u_t + c\,u_x = 0, \qquad \nu = \frac{c\,\Delta t}{\Delta x} \\[5pt] |\nu| \le 1 \quad (\text{CFL}) \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$u_t, u_x$</span> time &amp; space derivatives</span>
              <span class="eq-key-item"><span class="eq-key-sym">$c$</span> wave advection speed</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta t, \Delta x$</span> time step &amp; cell width</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\nu$</span> CFL number (cells crossed per step)</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Follow the flow:</strong> hyperbolic waves travel along one direction at speed $c$, requiring $|\nu| \le 1$ and upstream dependence for explicit stability.</li>
            <li><strong>Smearing vs. ripples:</strong> Upwind damps steep edges smoothly while Lax-Wendroff leaves trailing oscillations, which spectral analysis explains next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Upwind ($c \gt 0$): } &u_i^{n+1} = u_i^n - \nu(u_i^n - u_{i-1}^n) \\[4pt] \text{Lax-Wendroff: } &u_i^{n+1} = u_i^n - \frac{\nu}{2}(u_{i+1}^n - u_{i-1}^n) + \frac{\nu^2}{2}(u_{i+1}^n - 2u_i^n + u_{i-1}^n) \end{aligned}$$</div>
              <p>Centered FTCS advection has amplification $|G(\theta)|^2 = 1 + \nu^2 \sin^2\theta \gt 1$ and blows up for every positive $\Delta t$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u_t, u_x, u_i^n$`,
            short: 'Derivatives & grid state',
            desc: R`Partial derivatives $\partial u/\partial t$, $\partial u/\partial x$, and discrete value $u_i^n$ at node $i$ and step $n$.`
          },
          {
            sym: R`$c$`,
            short: 'Wave speed',
            desc: R`Constant advection velocity translating the initial profile as $u(x, t) = u_0(x - c t)$.`
          },
          {
            sym: R`$\nu, \Delta t, \Delta x$`,
            short: 'CFL number & grid steps',
            desc: R`Courant-Friedrichs-Lewy ratio $c\,\Delta t / \Delta x$ measuring grid cells crossed per time step $\Delta t$ on spacing $\Delta x$.`
          },
          {
            sym: R`$G(\theta), \theta$`,
            short: 'Amplification & phase angle',
            desc: R`Fourier step multiplier $G(\theta)$ at dimensionless wavenumber $\theta = k\Delta x$.`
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$k^*\Delta x$</span> modified wavenumber of $D_0$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\theta = k\Delta x$</span> exact grid phase angle</span>
              <span class="eq-key-item"><span class="eq-key-sym">$c_{\text{num}}/c$</span> relative numerical phase speed</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\arg G(\theta), \nu$</span> step phase shift &amp; CFL ratio</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Two wave errors:</strong> $|G(\theta)| \lt 1$ drains amplitude (dissipation, as in Upwind), while $c_{\text{num}} \ne c$ splits wave timing (dispersion, as in Lax-Wendroff).</li>
            <li><strong>Resolution rule:</strong> short waves near $k\Delta x \to \pi$ slow down strongly, so faithful wave propagation requires $10+$ grid points per wavelength.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{2nd-order } D_0:\quad &k^*\Delta x = \sin\theta \\[4pt] \text{4th-order } D_4^1:\quad &k^*\Delta x = \frac{4}{3}\sin\theta - \frac{1}{6}\sin(2\theta) \end{aligned}$$</div>
              <p>Even with zero dissipation ($|G| = 1$), dispersive schemes break a wave packet into trailing ripples because each wavenumber travels at a distinct numerical speed.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$k^*\Delta x$`,
            short: 'Modified wavenumber',
            desc: R`Effective discrete wavenumber seen by a spatial stencil such as $D_0$ or $D_4^1$ on spacing $\Delta x$.`
          },
          {
            sym: R`$\theta = k\Delta x$`,
            short: 'Exact grid phase angle',
            desc: R`Product of physical wavenumber $k$ and grid spacing $\Delta x$ ranging over $[0, \pi]$.`
          },
          {
            sym: R`$c_{\text{num}} / c$`,
            short: 'Relative phase speed',
            desc: R`Ratio of numerical wave speed $c_{\text{num}}$ to exact speed $c$. Values below $1$ lag behind the true wave.`
          },
          {
            sym: R`$G(\theta), \arg G(\theta), \nu$`,
            short: 'Gain, phase & CFL number',
            desc: R`Complex amplification factor $G(\theta)$, its phase angle $\arg G(\theta)$, and CFL number $\nu = c\Delta t/\Delta x$.`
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
        sym: R`$\alpha, q(x)$`,
        short: 'Diffusivity & heat source',
        desc: R`Thermal diffusivity $\alpha = k/(\rho c_p)$ and volumetric heat source per heat capacity $q(x)$ along a rod of length $L$.`,
        part: 'The Problem'
      },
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
        sym: R`$u_{-1}, g_D, g_N, g_R$`,
        short: 'Ghost node & wall data',
        desc: R`Virtual exterior node $u_{-1}$ and prescribed Dirichlet ($g_D$), Neumann ($g_N$), or Robin ($g_R$) boundary data.`,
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
        sym: R`$\theta_t$`,
        short: 'Implicitness weight',
        desc: R`Time-stepping blend: $0$ (explicit FTCS), $1/2$ (Crank-Nicolson), and $1$ (Backward Euler).`,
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
