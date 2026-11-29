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
      subtitle: 'Solving one continuous PDE three simple ways: grid points, cell boxes, or weighted shapes.',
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
      homeHref: 'https://hanfengzhai.com/note',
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
        subtitle: 'Solving one continuous PDE three simple ways: grid points, cell boxes, or weighted shapes.',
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
          </div>
          <ul class="point-list">
            <li><strong>The task:</strong> solve $u(x)$ cleanly as large $\mathrm{Pe}$ sharpens the right-wall bend.</li>
            <li><strong>Three routes:</strong> point (FDM), box (FVM), or weighted average (FEM).</li>
          </ul>
          <details class="math-drawer">
            <summary>Strong, Integral &amp; Weak Statements</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Strong: } &-k u'' + a u' = f \\[4pt] \text{Integral: } &q(x_R) - q(x_L) = \int_{x_L}^{x_R} f\,dx \\[4pt] \text{Weak: } &\int_0^1 \bigl(k u' v' + a u' v\bigr)\,dx = \int_0^1 f v\,dx \end{aligned}$$</div>
              <p>All three describe the same smooth curve, each leading to a different numerical method.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$q(x)$`,
            short: 'Total flux',
            desc: R`Combined advective and diffusive flux $q = a u - k u'$, constant when $f = 0$.`
          },
          {
            sym: R`$\mathrm{Pe}$`,
            short: 'Péclet number',
            desc: R`Dimensionless ratio $a L / k$ comparing convection speed $a$ against diffusivity $k$.`
          }
        ]
      },

      /* 03 · Part I: Finite Difference Method (FDM) */
      {
        id: 'fdm-stencils',
        partId: 'part-1',
        layout: 'split',
        labId: 'fdm-taylor-lab',
        title: 'Finite Difference Method (FDM)',
        plainTitle: 'FDM: Taylor stencils',
        overviewHint: 'Pointwise Nodes & Truncation Error',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Central Stencil</span>
            <div class="eq-math">$$\begin{aligned} u''(x_i) &= \frac{u_{i-1} - 2u_i + u_{i+1}}{h^2} + \mathcal{O}(h^2) \\[4pt] u'(x_i) &= \frac{u_{i+1} - u_{i-1}}{2h} + \mathcal{O}(h^2) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Core idea:</strong> approximate slopes at grid dots from neighbor values.</li>
            <li><strong>Stay smooth:</strong> central differences wiggle for $\mathrm{Pe}_h \gt 2$; upwind looks upstream.</li>
          </ul>
          <details class="math-drawer">
            <summary>Upwind Stencil &amp; Cell Péclet Limit</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} u'(x_i) &= \frac{u_i - u_{i-1}}{h} + \mathcal{O}(h) \qquad (a \gt 0) \\[4pt] \mathrm{Pe}_h &= \frac{a h}{k} \le 2 \quad \text{(non-oscillatory central)} \end{aligned}$$</div>
              <p>Looking upstream adds gentle artificial smoothing ($\frac{1}{2} a h\, u''$) to stop wiggles.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$h$`,
            short: 'Grid spacing',
            desc: R`Uniform distance $L / N$ between adjacent grid nodes $x_i$ and $x_{i+1}$.`
          },
          {
            sym: R`$\mathrm{Pe}_h$`,
            short: 'Cell Péclet number',
            desc: R`Local ratio $a h / k$; central differences remain monotone when $\mathrm{Pe}_h \le 2$.`
          }
        ]
      },

      /* 04 · Part I: Finite Volume Method (FVM) */
      {
        id: 'fvm-conservation',
        partId: 'part-1',
        layout: 'split',
        labId: 'fvm-flux-lab',
        title: 'Finite Volume Method (FVM)',
        plainTitle: 'FVM: Conservative fluxes',
        overviewHint: 'Control Volumes & Flux Cancellation',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Cell Balance</span>
            <div class="eq-math">$$\begin{aligned} F_{i+1/2} - F_{i-1/2} &= \int_{x_{i-1/2}}^{x_{i+1/2}} f(x)\,dx \\[4pt] \sum_{i=1}^{N}(F_{i+1/2} - F_{i-1/2}) &= F_{N+1/2} - F_{1/2} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Core idea:</strong> track the average inside each cell box.</li>
            <li><strong>Exact balance:</strong> shared face fluxes keep total amount conserved.</li>
          </ul>
          <details class="math-drawer">
            <summary>Shared Numerical Face Flux</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$F_{i+1/2} = a\,\bar{u}_{i+1/2} - k_{i+1/2}\frac{\bar{u}_{i+1} - \bar{u}_i}{h}$$</div>
              <p>One unique flux $F_{i+1/2}$ leaves cell $i$ and enters cell $i+1$ identically.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\bar{u}_i$`,
            short: 'Cell average',
            desc: R`Integral mean $\frac{1}{|V_i|}\int_{V_i} u(x)\,dx$ stored per control volume $V_i$.`
          },
          {
            sym: R`$F_{i+1/2}$`,
            short: 'Face flux',
            desc: R`Conservative numerical flux shared identically by cells $i$ and $i+1$.`
          }
        ]
      },

      /* 05 · Part I: Finite Element Method (FEM) */
      {
        id: 'fem-variational',
        partId: 'part-1',
        layout: 'split',
        labId: 'fem-basis-lab',
        title: 'Finite Element Method (FEM)',
        plainTitle: 'FEM: Weak form & basis',
        overviewHint: 'Galerkin Projection & Hat Basis',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Galerkin Weak Form</span>
            <div class="eq-math">$$\begin{aligned} u_h(x) &= \sum_{j=1}^{M} U_j N_j(x) \\[4pt] a(u_h, v_h) &= \ell(v_h) \qquad (\forall v_h \in V_h) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Core idea:</strong> build the curve by adding small local hat shapes.</li>
            <li><strong>Best fit:</strong> the Galerkin weights give the lowest possible energy error.</li>
          </ul>
          <details class="math-drawer">
            <summary>Galerkin Orthogonality &amp; Element Matrix</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} a(u - u_h, v_h) &= 0 \qquad (\forall v_h \in V_h) \\[4pt] K_{ij}^{(e)} &= \int_{e} k\, N_i'(x) N_j'(x)\,dx \end{aligned}$$</div>
              <p>For symmetric positive bilinear form $a(\cdot,\cdot)$, $u_h$ is the exact energy-norm projection.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$N_j(x)$`,
            short: 'Basis function',
            desc: R`Piecewise polynomial shape function satisfying $N_j(x_i) = \delta_{ij}$ and $\sum_j N_j(x) = 1$.`
          },
          {
            sym: R`$V_h$`,
            short: 'Finite element space',
            desc: R`Finite-dimensional trial and test space spanned by piecewise $P_1$ or $P_2$ basis functions.`
          }
        ]
      },

      /* 06 · Part II: Geometry and Mesh Conformity */
      {
        id: 'geometry-meshes',
        partId: 'part-2',
        layout: 'split',
        labId: 'geometry-mesh-lab',
        title: 'Geometry and mesh conformity',
        plainTitle: 'Geometry & meshes',
        overviewHint: 'Curved Boundaries & Area Error',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Boundary Area Error</span>
            <div class="eq-math">$$\begin{aligned} E_{\Omega} &= \frac{\bigl|\,|\Omega_h| - |\Omega|\,\bigr|}{|\Omega|} \\[4pt] E_{\Omega} &\sim \begin{cases} \mathcal{O}(h) & \text{staircase grid} \\ \mathcal{O}(h^2) & \text{fitted boundary} \end{cases} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Square grids (FDM):</strong> curved walls become jagged steps shrinking at <span class="nowrap">$\mathcal{O}(h)$.</span></li>
            <li><strong>Flexible meshes:</strong> FVM polygons and FEM triangles hug curves cleanly.</li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$\Omega, \Omega_h$`,
            short: 'True & discrete domain',
            desc: R`Continuous domain $\Omega$ and its discrete geometric approximation $\Omega_h$.`
          },
          {
            sym: R`$E_{\Omega}$`,
            short: 'Boundary area error',
            desc: R`Relative area mismatch $\big||\Omega_h| - |\Omega|\big| / |\Omega|$ on curved geometries.`
          }
        ]
      },

      /* 07 · Part II: Discontinuous Diffusivity Jump */
      {
        id: 'material-jump',
        partId: 'part-2',
        layout: 'split',
        labId: 'discontinuity-lab',
        title: 'Discontinuous diffusivity jump',
        plainTitle: 'Material jump k₁ ≠ k₂',
        overviewHint: 'Interface Flux & Harmonic Mean',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Interface Conditions</span>
            <div class="eq-math">$$\begin{aligned} [\![ u ]\!] &= 0, \qquad \bigl[\!\bigl[ k\,u' \bigr]\!\bigr] = 0 \\[4pt] k_{i+1/2}^{\mathrm{harm}} &= \frac{2 k_1 k_2}{k_1 + k_2} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Sharp seam:</strong> standard FDM loses flux balance where material $k$ jumps.</li>
            <li><strong>Built for jumps:</strong> FVM harmonic means and FEM keep flow continuous.</li>
          </ul>
          <details class="math-drawer">
            <summary>Exact Two-Material Interface Profile</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$u(x_*) = \frac{k_2}{k_1 + k_2}, \qquad -k u' = -\frac{2 k_1 k_2}{k_1 + k_2}$$</div>
              <p>For $-(k u')' = 0$ with $u(0)=0, u(1)=1$ and jump at $x_* = 1/2$, slope jumps by <span class="nowrap">$k_1/k_2$.</span></p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$[\![\cdot]\!]$`,
            short: 'Interface jump',
            desc: R`Difference between right and left limits across a material interface $x_*$.`
          },
          {
            sym: R`$k^{\mathrm{harm}}$`,
            short: 'Harmonic diffusivity',
            desc: R`Series conductance average $2 k_1 k_2 / (k_1 + k_2)$ preserving exact FVM interface flux.`
          }
        ]
      },

      /* 08 · Part II: Convergence Rates vs. Spacing h */
      {
        id: 'convergence-rates',
        partId: 'part-2',
        layout: 'split',
        labId: 'convergence-rate-lab',
        title: 'Convergence rates vs. spacing h',
        plainTitle: 'Convergence rates',
        overviewHint: 'Log-Log L² Error Slope p',
        contentHtml: R`
          <div class="eq-card">
            <span class="eq-label">Asymptotic Order</span>
            <div class="eq-math">$$\begin{aligned} \|u - u_h\|_{L^2} &= C\,h^p \\[4pt] p &= \frac{\log(e_{h_1} / e_{h_2})}{\log(h_1 / h_2)} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Smooth curves:</strong> halving $h$ cuts error $4\times$ ($p = 2$) for FDM/FVM/P1, $8\times$ for P2.</li>
            <li><strong>Sharp kinks:</strong> an unaligned material seam drops accuracy to <span class="nowrap">$p \le 1$.</span></li>
          </ul>
        `,
        symbols: [
          {
            sym: R`$\|u - u_h\|_{L^2}$`,
            short: 'L² discretization error',
            desc: R`Root-mean-square error $\left(\int_0^1 |u(x) - u_h(x)|^2\,dx\right)^{1/2}$.`
          },
          {
            sym: R`$p$`,
            short: 'Order of accuracy',
            desc: R`Log-log convergence slope relating error reduction to mesh spacing refinement $h$.`
          }
        ]
      },

      /* 09 · Synthesis: Side-by-Side Arena (Lab-Wide) */
      {
        id: 'side-by-side',
        partId: 'synthesis',
        layout: 'lab-wide',
        labId: 'discretization-arena-lab',
        title: 'FDM, FVM, and FEM side by side',
        plainTitle: 'Side-by-side arena',
        lead: 'Test all three methods side by side to compare accuracy, wiggles, and balance.',
        overviewHint: 'Live Three-Method Arena',
        symbols: [
          {
            sym: R`$u_h$`,
            short: 'Discrete solution',
            desc: 'Numerical approximation computed by FDM nodes, FVM cell averages, or FEM basis functions.'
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
        lead: 'Classic textbooks and Stanford notes if you want to dig deeper.',
        overviewHint: 'Textbooks & Course Notes',
        symbols: []
      }
    ],

    atlasGroups: [],

    allSymbols: [
      {
        sym: R`$q(x)$`,
        short: 'Total flux',
        desc: R`Combined advective and diffusive flux $q = a u - k u'$, constant when $f = 0$.`,
        part: 'Overview'
      },
      {
        sym: R`$\mathrm{Pe}, \mathrm{Pe}_h$`,
        short: 'Global & cell Péclet',
        desc: R`Domain ratio $a L / k$ and cell ratio $a h / k$ governing boundary layers and stencil oscillations.`,
        part: 'Overview'
      },
      {
        sym: R`$h$`,
        short: 'Grid spacing',
        desc: R`Characteristic node, cell, or element spacing $L / N$.`,
        part: 'Part I · Methods'
      },
      {
        sym: R`$\bar{u}_i, F_{i+1/2}$`,
        short: 'Cell average & flux',
        desc: R`Control-volume average $\bar{u}_i$ and conservative interface flux $F_{i+1/2}$ in FVM.`,
        part: 'Part I · Methods'
      },
      {
        sym: R`$N_j(x), V_h$`,
        short: 'Shape basis & space',
        desc: R`Local piecewise polynomial basis functions $N_j$ spanning the finite element space $V_h$.`,
        part: 'Part I · Methods'
      },
      {
        sym: R`$\Omega_h, E_{\Omega}$`,
        short: 'Discrete domain & error',
        desc: R`Discrete mesh geometry $\Omega_h$ and relative boundary area mismatch $E_{\Omega}$.`,
        part: 'Part II · Properties'
      },
      {
        sym: R`$[\![\cdot]\!], k^{\mathrm{harm}}$`,
        short: 'Jump & harmonic mean',
        desc: R`Interface jump bracket and harmonic diffusivity $2 k_1 k_2 / (k_1 + k_2)$.`,
        part: 'Part II · Properties'
      },
      {
        sym: R`$\|u - u_h\|_{L^2}, p$`,
        short: 'L² error & rate',
        desc: R`Integral $L^2$ discretization error and asymptotic convergence order $p$ vs. spacing $h$.`,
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
