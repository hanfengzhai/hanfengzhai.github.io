(function () {
  'use strict';

  const R = String.raw;
  const DECK = (window.SLIDE_DECK = window.SLIDE_DECK || {});

  DECK.DECK_DATA = {
    meta: {
      brandCode: 'DDD',
      title: 'Dislocation Dynamics',
      subtitle: 'Predicting how atomic line defects bend, tangle, and harden metals across 3D networks.',
      institution: 'Stanford University · Mechanical Engineering',
      kicker: 'Interactive Educational Tool',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      themeStorageKey: 'ddd_slides_theme_v2',
      startCtaLabel: 'Start Interactive Studio →',
      canvasHint: 'Move pointer across the crystal to apply resolved shear stress to the 3D dislocation network.',
      overviewTitle: 'Dislocation Dynamics Studio (37 Slides)',
      closingKicker: 'Educational Tools · Dislocation Dynamics',
      closingHeading: 'Explore & Experiment.',
      closingSub: 'Explore every live simulation, open the notation glossary with <kbd>S</kbd>, or toggle dark studio mode with <kbd>T</kbd>.',
      links: [
        { label: 'Defects Notes (PDF)', url: '/file/teaching/notes/defects_notes.pdf' },
        { label: 'Elasticity Slides', url: '/file/teaching/intros/me340/' },
        { label: 'FEA Slides', url: '/file/teaching/intros/me335/' },
        { label: 'All Notes', url: '/note' }
      ],
      siteHomeUrl: 'https://hanfengzhai.com/note'
    },

    parts: {
      intro: { label: 'The Problem', shortLabel: 'Problem' },
      'part-1': { label: 'Part I · Describing Lines & Stress Fields', shortLabel: 'Part I · Fields' },
      'part-2': { label: 'Part II · Moving & Reacting Dislocations', shortLabel: 'Part II · Motion' },
      'part-3': { label: 'Part III · Solving 3D Networks (DDD)', shortLabel: 'Part III · Algorithms' },
      'part-4': { label: 'Part IV · Predicting Macroscopic Hardening', shortLabel: 'Part IV · Collective' },
      synthesis: { label: 'Multiscale Synthesis', shortLabel: 'Synthesis' }
    },

    slides: [
      // 01. Hero
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-dislocation-network',
        labOpts: {},
        title: 'Dislocation Dynamics',
        plainTitle: 'Dislocation Dynamics',
        subtitle: 'Predicting how atomic line defects bend, tangle, and harden metals across 3D networks.',
        overviewHint: '3D Network & Overview',
        symbols: []
      },

      // 02. The Problem: Predicting Crystal Yield & Hardening
      {
        id: 'why-dislocations',
        partId: 'intro',
        layout: 'split',
        labId: 'slip-wave-lab',
        labOpts: {},
        title: 'The problem: predicting crystal yield &amp; hardening',
        plainTitle: 'The problem: crystal yield & hardening',
        lectureBadges: ['The Problem · Ideal vs. Real Yield'],
        overviewHint: 'Ideal vs. Dislocation Slip',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Ideal vs. Real Yield</div>
            <div>$$\tau_{\mathrm{th}} \approx \frac{\mu}{2\pi} \;\gg\; \tau_y \sim 10^{-4}\mu$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Yield gap:</strong> sliding a whole sheet needs $\sim\mu/(2\pi)$, while one moving line defect bends metal $1000\times$ easier.</li>
            <li><strong>The task:</strong> predict stress-strain hardening $\tau(\gamma)$ by evolving an interacting 3D line network.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\tau_{\mathrm{th}}$`, short: 'Theoretical strength', desc: R`Frenkel ideal shear stress $\approx \mu/(2\pi)$ for simultaneous slip of an entire crystal plane.` },
          { sym: R`$\tau_y$`, short: 'Crystal yield stress', desc: R`Observed single-crystal shear yield stress ($\sim 10^{-4}\mu$) enabled by dislocation glide.` },
          { sym: R`$\mu$`, short: 'Shear modulus', desc: R`Isotropic elastic shear modulus setting the crystal stiffness scale.` }
        ]
      },

      // 03. Four Steps to Solve Crystal Plasticity
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Four steps to solve crystal plasticity',
        plainTitle: 'Four steps to solve plasticity',
        lead: 'Build single-line fields, motion rules, fast 3D network solvers, and emergent hardening laws.',
        overviewHint: '4 Problem-Solving Steps',
        outlineItems: [
          {
            partId: 'part-1',
            partTag: 'Step 1 · Fields',
            title: 'Describe Lines & Stress Fields',
            summary: R`What dislocations look like, their long-range stress fields, and the forces pushing them.`,
            targetId: 'burgers-vector'
          },
          {
            partId: 'part-2',
            partTag: 'Step 2 · Motion',
            title: 'Move & React Dislocations',
            summary: R`How lines glide, multiply loops, squeeze past obstacles, lock into tangles, and escape.`,
            targetId: 'fcc-phonon-drag'
          },
          {
            partId: 'part-3',
            partTag: 'Step 3 · Simulate',
            title: 'Solve 3D Networks (DDD)',
            summary: R`How computers track 3D defect networks fast with remeshing, multipoles, and boundaries.`,
            targetId: 'nodal-kirchhoff'
          },
          {
            partId: 'part-4',
            partTag: 'Step 4 · Upscale',
            title: 'Predict Hardening & Continuum',
            summary: R`How tangled networks explain work hardening and scale up into engineering models.`,
            targetId: 'taylor-orowan'
          }
        ],
        symbols: []
      },

      // 04. Burgers Circuit & Topology
      {
        id: 'burgers-vector',
        partId: 'part-1',
        layout: 'split',
        labId: 'burgers-circuit-lab',
        labOpts: { initialMode: 'edge', hideFcc: true },
        title: 'Burgers Circuit &amp; Topology',
        plainTitle: 'Burgers Circuit & Topology',
        lectureBadges: ['I.1 · Burgers Vector'],
        overviewHint: 'Burgers Circuit Closure',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Burgers Circuit</div>
            <div>$$\mathbf{b} = \oint_C \mathrm{d}\mathbf{u}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Slip step $\mathbf{b}$:</strong> stays identical along a line, so dislocations form closed loops.</li>
            <li><strong>Glide plane:</strong> line direction $\boldsymbol{\xi}$ and step $\mathbf{b}$ set the sliding plane.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{b}$`, short: 'Burgers vector', desc: R`Topological closure failure $\oint_C \mathrm{d}\mathbf{u}$ quantifying the lattice slip jump.` },
          { sym: R`$\mathbf{u}$`, short: 'Displacement field', desc: R`Elastic crystal displacement integrated around a closed Burgers circuit $C$.` },
          { sym: R`$\boldsymbol{\xi}$`, short: 'Line tangent', desc: R`Unit tangent vector orienting the dislocation curve and sign convention.` }
        ]
      },

      // 05. Edge, Screw & Mixed Character
      {
        id: 'edge-screw-mixed',
        partId: 'part-1',
        layout: 'split',
        labId: 'burgers-circuit-lab',
        labOpts: { initialMode: 'mixed', hideFcc: true, focusEnergy: true },
        title: 'Edge, Screw &amp; Mixed Character',
        plainTitle: 'Edge, Screw & Mixed Character',
        lectureBadges: ['I.2 · Character & Energy'],
        overviewHint: 'Character Angle & Energy',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Character &amp; Energy</div>
            <div>$$\begin{aligned} \cos\theta &= \hat{\mathbf{b}}\cdot\hat{\boldsymbol{\xi}} \\ E(\theta) &\propto \mu b^2\frac{1 - \nu\cos^2\theta}{1 - \nu} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Two extremes:</strong> edge lines stay on one plane; screw lines can hop onto crossing planes.</li>
            <li><strong>Energy cost:</strong> edge lines store roughly $1.5\times$ more elastic strain energy than screws.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\theta$`, short: 'Character angle', desc: R`Angle between $\hat{\mathbf{b}}$ and $\hat{\boldsymbol{\xi}}$ ($\theta = 0^\circ$ screw, $\theta = 90^\circ$ edge).` },
          { sym: R`$E(\theta)$`, short: 'Line energy', desc: R`Elastic strain energy per unit length scaling with $\mu b^2(1 - \nu\cos^2\theta)/(1 - \nu)$.` },
          { sym: R`$\mu, \nu$`, short: 'Elastic moduli', desc: R`Isotropic shear modulus $\mu$ and Poisson's ratio $\nu$.` }
        ]
      },

      // 06. FCC {111}<110> Slip Systems
      {
        id: 'fcc-slip-systems',
        partId: 'part-1',
        layout: 'split',
        labId: 'burgers-circuit-lab',
        labOpts: { initialMode: 'fcc', lockMode: true },
        title: R`FCC $\{111\}\langle 110\rangle$ Slip Systems`,
        plainTitle: 'FCC {111}<110> Slip Systems',
        lectureBadges: ['I.3 · Thompson Tetrahedron'],
        overviewHint: '12 FCC Slip Systems',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">FCC Slip Multiplicity</div>
            <div>$$\begin{gathered} b = \frac{a_0}{\sqrt{2}} \\ 4\text{ planes} \times 3\text{ directions} = 12\text{ systems} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Easiest paths:</strong> atoms slide along dense $\{111\}$ planes in the shortest $\langle 110\rangle$ hops.</li>
            <li><strong>12 choices:</strong> four dense planes with three directions each make FCC metals ductile.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$a_0$`, short: 'Lattice parameter', desc: R`Cubic unit cell edge length defining the FCC slip vector $b = a_0/\sqrt{2}$.` },
          { sym: R`$b$`, short: 'Burgers magnitude', desc: R`Shortest lattice translation vector along close-packed $\langle 110\rangle$ directions.` }
        ]
      },

      // 07. Edge Dislocation Stress Field
      {
        id: 'edge-stress-field',
        partId: 'part-1',
        layout: 'split',
        labId: 'stress-field-lab',
        labOpts: { initialType: 'edge', lockType: true, initialA: 0.25, showProfile: false },
        title: 'Edge Dislocation Stress Field',
        plainTitle: 'Edge Dislocation Stress Field',
        lectureBadges: ['I.4 · Plane-Strain Volterra'],
        overviewHint: 'Plane-Strain Edge Stress',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Edge Glide Shear</div>
            <div>$$\sigma_{xy} = \frac{\mu b}{2\pi(1-\nu)}\frac{x(x^2 - y^2)}{r^4}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Squeeze &amp; stretch:</strong> extra atoms compress above the line and stretch below, trapping solutes.</li>
            <li><strong>Long reach:</strong> stress decays slowly as $1/r$, letting distant defects feel each other.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\sigma_{xy}$`, short: 'Edge glide shear', desc: R`Plane-strain shear stress component around a straight edge dislocation along $z$.` },
          { sym: R`$r$`, short: 'Radial distance', desc: R`Distance $\sqrt{x^2 + y^2}$ measured perpendicular to the dislocation line.` },
          { sym: R`$\mu, \nu$`, short: 'Elastic moduli', desc: R`Isotropic shear modulus $\mu$ and Poisson's ratio $\nu$.` }
        ]
      },

      // 08. Screw Dislocation Stress Field
      {
        id: 'screw-stress-field',
        partId: 'part-1',
        layout: 'split',
        labId: 'stress-field-lab',
        labOpts: { initialType: 'screw', lockType: true, initialA: 0.25, showProfile: false },
        title: 'Screw Dislocation Stress Field',
        plainTitle: 'Screw Dislocation Stress Field',
        lectureBadges: ['I.5 · Anti-Plane Volterra'],
        overviewHint: 'Anti-Plane Screw Stress',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Anti-Plane Shear</div>
            <div>$$\sigma_{\theta z} = \frac{\mu b}{2\pi r}, \qquad \mathrm{tr}\,\boldsymbol{\sigma} = 0$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Pure twist:</strong> spiral ramp creates shear with zero volume squeeze ($\mathrm{tr}\,\boldsymbol{\sigma}=0$).</li>
            <li><strong>Circular symmetry:</strong> shear strength depends only on distance $r$ from the line.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\sigma_{\theta z}$`, short: 'Screw shear stress', desc: R`Axisymmetric anti-plane shear field of a straight screw dislocation along $z$.` },
          { sym: R`$\mathrm{tr}\,\boldsymbol{\sigma}$`, short: 'Stress trace', desc: R`Hydrostatic stress invariant; identically zero for an isotropic screw dislocation.` }
        ]
      },

      // 09. Non-Singular Core Theory
      {
        id: 'cai-nonsingular',
        partId: 'part-1',
        layout: 'split',
        labId: 'stress-field-lab',
        labOpts: { initialType: 'edge', lockType: false, initialA: 1.2, showProfile: true },
        title: 'Non-Singular Core Theory',
        plainTitle: 'Non-Singular Core Theory',
        lectureBadges: ['I.6 · Cai et al. (2006)'],
        overviewHint: 'Cai Non-Singular Core',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Cai (2006) Core</div>
            <div>$$\begin{aligned} r_a &= \sqrt{r^2 + a^2} \\ \sigma_{\theta z}^{\mathrm{ns}} &= \frac{\mu b}{2\pi}\frac{r}{r_a^2}\!\left(1 + \frac{a^2}{r_a^2}\right) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>No infinity:</strong> smearing the core over width $a$ removes the $1/r$ spike at the center.</li>
            <li><strong>Exact far away:</strong> matches classic elasticity for $r \gg a$ while keeping 3D simulations stable.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$a, r_a$`, short: 'Core radius & distance', desc: R`Isotropic core spreading width $a$ and regularized radius $r_a = \sqrt{r^2 + a^2}$.` },
          { sym: R`$\sigma_{\theta z}^{\mathrm{ns}}$`, short: 'Non-singular shear', desc: R`Regularized screw shear stress finite everywhere in Cai et al. (2006).` }
        ]
      },

      // 10. Peierls Core & Lattice Friction
      {
        id: 'peierls-core',
        partId: 'part-1',
        layout: 'split',
        labId: 'peierls-partial-lab',
        labOpts: { initialMode: 'pn', lockMode: true },
        title: 'Peierls Core &amp; Lattice Friction',
        plainTitle: 'Peierls Core & Lattice Friction',
        lectureBadges: ['I.7 · Peierls-Nabarro Model'],
        overviewHint: 'Peierls-Nabarro Barrier',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Peierls Stress</div>
            <div>$$\begin{aligned} \phi(x) &= \frac{b}{\pi}\arctan\!\left(\frac{x}{w}\right) + \frac{b}{2}, \;\; w = \frac{d}{2(1-\nu)} \\ \tau_P &\approx \frac{2\mu}{1-\nu}\exp\!\left(-\frac{2\pi w}{b}\right) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Wide cores glide easily:</strong> FCC metals spread slip over wide rows, giving tiny friction.</li>
            <li><strong>Narrow cores resist:</strong> tight BCC screw cores feel strong lattice bumps at low temperature.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\phi(x), w$`, short: 'Disregistry & core width', desc: R`Slip disregistry across the glide plane and Peierls-Nabarro core half-width $w$.` },
          { sym: R`$\tau_P$`, short: 'Peierls stress', desc: R`Intrinsic zero-Kelvin lattice resistance to rigid dislocation translation.` },
          { sym: R`$d$`, short: 'Interplanar spacing', desc: R`Perpendicular spacing between adjacent crystal glide planes.` }
        ]
      },

      // 11. FCC Shockley Partials
      {
        id: 'shockley-partials',
        partId: 'part-1',
        layout: 'split',
        labId: 'peierls-partial-lab',
        labOpts: { initialMode: 'partials', lockMode: true },
        title: 'FCC Shockley Partials',
        plainTitle: 'FCC Shockley Partials',
        lectureBadges: ['I.8 · Stacking Fault Ribbon'],
        overviewHint: 'Partial Dissociation & SFE',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Shockley Dissociation</div>
            <div>$$\begin{aligned} \tfrac{a_0}{2}[1\bar{1}0] &\to \tfrac{a_0}{6}[2\bar{1}\bar{1}] + \tfrac{a_0}{6}[1\bar{2}1] \\ d_{\mathrm{eq}} &= \frac{\mu b_p^2}{8\pi \gamma_{\mathrm{sf}}}\frac{2-\nu}{1-\nu}\!\left(1 - \frac{2\nu\cos 2\beta}{2-\nu}\right) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Two half-steps:</strong> splitting one hop into two smaller partials cuts elastic energy by a third.</li>
            <li><strong>Ribbon width:</strong> repulsion pushes partials apart while the stacking fault ribbon pulls them together.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\gamma_{\mathrm{sf}}$`, short: 'Stacking fault energy', desc: R`Area energy penalty of the intrinsic FCC stacking fault ribbon.` },
          { sym: R`$d_{\mathrm{eq}}$`, short: 'Partial separation', desc: R`Equilibrium width separating two Shockley partials of Burgers magnitude $b_p = b/\sqrt{3}$.` },
          { sym: R`$\beta$`, short: 'Full-line angle', desc: R`Character angle of the parent full dislocation ($\beta = 0^\circ$ screw, $90^\circ$ edge).` }
        ]
      },

      // 12. Peach-Koehler Force
      {
        id: 'peach-koehler',
        partId: 'part-1',
        layout: 'split',
        labId: 'peach-koehler-lab',
        labOpts: { initialMode: 'single', lockMode: true, focusCurvature: false },
        title: 'Peach-Koehler Force',
        plainTitle: 'Peach-Koehler Force',
        lectureBadges: ['I.9 · Configurational Force'],
        overviewHint: 'Configurational PK Force',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Peach-Koehler Force</div>
            <div>$$\mathbf{f}_{\mathrm{PK}} = (\boldsymbol{\sigma}\cdot\mathbf{b})\times\boldsymbol{\xi}, \quad f_{\mathrm{glide}} = \tau_{\mathrm{rss}}\,b$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Push on a line:</strong> stress pushes the defect sideways whenever motion lowers stored energy.</li>
            <li><strong>Resolved shear:</strong> only shear along the slip plane ($\tau_{\mathrm{rss}}$) drives sliding.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{f}_{\mathrm{PK}}$`, short: 'Peach-Koehler force', desc: R`Configurational force per unit length $(\boldsymbol{\sigma}\cdot\mathbf{b})\times\boldsymbol{\xi}$.` },
          { sym: R`$\tau_{\mathrm{rss}}$`, short: 'Resolved shear stress', desc: R`Stress tensor projected onto slip plane normal $\mathbf{n}$ and slip direction $\hat{\mathbf{b}}$.` },
          { sym: R`$\boldsymbol{\sigma}$`, short: 'Total stress tensor', desc: R`Sum of applied external stress and internal dislocation stress fields.` }
        ]
      },

      // 13. Line Tension & Curvature
      {
        id: 'line-tension',
        partId: 'part-1',
        layout: 'split',
        labId: 'peach-koehler-lab',
        labOpts: { initialMode: 'single', lockMode: true, focusCurvature: true },
        title: 'Line Tension &amp; Curvature',
        plainTitle: 'Line Tension & Curvature',
        lectureBadges: ['I.10 · Orientation Stiffness'],
        overviewHint: 'de Wit-Koehler Line Tension',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Line Tension</div>
            <div>$$f_{\mathrm{LT}} = -\mathcal{T}\kappa, \quad \mathcal{T}(\theta) = E(\theta) + \frac{\mathrm{d}^2 E}{\mathrm{d}\theta^2}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Elastic string:</strong> bending a dislocation makes it longer, so tension pulls it straight.</li>
            <li><strong>Direction matters:</strong> screw segments resist bowing harder than edge segments.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathcal{T}(\theta)$`, short: 'Line tension', desc: R`Orientation-dependent curvature stiffness $E(\theta) + E''(\theta)$ resisting bowing.` },
          { sym: R`$\kappa$`, short: 'Local curvature', desc: R`Inverse bowing radius $1/R$ along a curved dislocation segment.` }
        ]
      },

      // 14. Pairwise Elastic Interaction
      {
        id: 'pair-interaction',
        partId: 'part-1',
        layout: 'split',
        labId: 'peach-koehler-lab',
        labOpts: { initialMode: 'pair', lockMode: true },
        title: 'Pairwise Elastic Interaction',
        plainTitle: 'Pairwise Elastic Interaction',
        lectureBadges: ['I.11 · Dipoles & Tilt Walls'],
        overviewHint: 'Dipoles & Tilt Walls',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Pair Glide Force</div>
            <div>$$f_x^{(12)} = b_2\,\sigma_{xy}^{(1)}(x, y)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Push &amp; pull:</strong> neighboring edge lines attract or repel depending on their relative angle.</li>
            <li><strong>Self-assembly:</strong> same-sign lines stack into vertical walls; opposite lines lock at $45^\circ$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$f_x^{(12)}$`, short: 'Pair glide force', desc: R`Glide force per unit length exerted on dislocation 2 by dislocation 1.` },
          { sym: R`$\sigma_{xy}^{(1)}$`, short: 'Partner shear field', desc: R`Plane-strain glide shear generated by dislocation 1 at relative offset $(x, y)$.` }
        ]
      },

      // 15. FCC Phonon Drag Kinetics
      {
        id: 'fcc-phonon-drag',
        partId: 'part-2',
        layout: 'split',
        labId: 'mobility-law-lab',
        labOpts: { initialMode: 'fcc', lockMode: true },
        title: 'FCC Phonon Drag Kinetics',
        plainTitle: 'FCC Phonon Drag Kinetics',
        lectureBadges: ['II.1 · Overdamped Glide'],
        overviewHint: 'Linear FCC Phonon Drag',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">FCC Phonon Drag</div>
            <div>$$v_{\mathrm{FCC}} = \frac{\tau b}{B(T)} \;\lt\; c_s$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Instant response:</strong> lines have tiny mass, so speed follows applied stress almost immediately.</li>
            <li><strong>Heat drag:</strong> hotter atomic vibrations slow glide linearly ($B \propto T$) up to wave speed $c_s$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$B(T)$`, short: 'Phonon drag', desc: R`Viscous drag coefficient (Pa·s) scaling linearly with temperature in FCC metals.` },
          { sym: R`$c_s$`, short: 'Shear wave speed', desc: R`Transverse elastic wave speed $\sqrt{\mu/\rho_{\mathrm{mass}}}$ bounding subsonic glide.` }
        ]
      },

      // 16. BCC Kink-Pair Activation
      {
        id: 'bcc-kink-pairs',
        partId: 'part-2',
        layout: 'split',
        labId: 'mobility-law-lab',
        labOpts: { initialMode: 'bcc', lockMode: false },
        title: 'BCC Kink-Pair Activation',
        plainTitle: 'BCC Kink-Pair Activation',
        lectureBadges: ['II.2 · Thermally Activated Glide'],
        overviewHint: 'BCC Thermal Kink Pairs',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Kink-Pair Mobility</div>
            <div>$$\begin{aligned} v_{\mathrm{BCC}} &= v_0\exp\!\left(-\frac{\Delta G(\tau)}{k_B T}\right) \\ \Delta G(\tau) &= \Delta G_0\!\left[1 - \left(\frac{\tau}{\tau_P}\right)^p\right]^q \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Heat helps hop:</strong> BCC screw lines inch forward by throwing out thermal kink pairs.</li>
            <li><strong>Long screws:</strong> fast edges zip away, leaving straight slow screw lines controlling yield.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\Delta G(\tau)$`, short: 'Kink-pair enthalpy', desc: R`Stress-dependent activation enthalpy governing thermally activated BCC screw glide.` },
          { sym: R`$k_B T$`, short: 'Thermal energy', desc: R`Boltzmann constant times absolute temperature controlling Arrhenius escape rates.` },
          { sym: R`$p, q$`, short: 'Barrier exponents', desc: R`Peierls potential shape exponents (typically $p \approx 0.5\text{-}0.8$, $q \approx 1.2\text{-}1.5$).` }
        ]
      },

      // 17. Frank-Read Multiplication
      {
        id: 'frank-read-source',
        partId: 'part-2',
        layout: 'split',
        labId: 'frank-read-lab',
        labOpts: { initialMode: 'fr', lockMode: true },
        title: 'Frank-Read Multiplication',
        plainTitle: 'Frank-Read Multiplication',
        lectureBadges: ['II.3 · Loop Emission'],
        overviewHint: 'Frank-Read Loop Source',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Frank-Read Source</div>
            <div>$$R = \frac{\mathcal{T}}{\tau b}, \qquad \tau_c = \frac{2\mathcal{T}}{b L} \approx \frac{\mu b}{L}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Bubble blower:</strong> once a pinned line bows past a semicircle, it loops around and pinches off.</li>
            <li><strong>Endless factory:</strong> each emitted ring resets the pinned segment to blow another loop.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$R$`, short: 'Bowing radius', desc: R`Equilibrium arc radius $\mathcal{T}/(\tau b)$ balancing stress against line tension.` },
          { sym: R`$L$`, short: 'Pinned length', desc: R`Distance between pinning junctions anchoring a Frank-Read source segment.` },
          { sym: R`$\tau_c$`, short: 'Critical stress', desc: R`Activation shear stress $2\mathcal{T}/(bL)$ triggering unstable loop emission.` }
        ]
      },

      // 18. Orowan Precipitate Bypass
      {
        id: 'orowan-bypass',
        partId: 'part-2',
        layout: 'split',
        labId: 'frank-read-lab',
        labOpts: { initialMode: 'orowan', lockMode: true },
        title: 'Orowan Precipitate Bypass',
        plainTitle: 'Orowan Precipitate Bypass',
        lectureBadges: ['II.4 · Dispersion Hardening'],
        overviewHint: 'Orowan Bypass Loops',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Orowan Strengthening</div>
            <div>$$\Delta\tau_{\mathrm{Or}} = \frac{\mu b}{L - D}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Squeezing past:</strong> hard particles force lines to bow through narrow gaps $L - D$.</li>
            <li><strong>Tightening rings:</strong> each bypass leaves a loop around the particle, making the next pass harder.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\Delta\tau_{\mathrm{Or}}$`, short: 'Orowan stress', desc: R`Strengthening increment $\mu b/(L - D)$ required to bow past unshearable particles.` },
          { sym: R`$D, L$`, short: 'Size & spacing', desc: R`Precipitate diameter $D$ and center-to-center obstacle spacing $L$ on the glide plane.` }
        ]
      },

      // 19. Edge Dipole Trapping
      {
        id: 'edge-dipoles',
        partId: 'part-2',
        layout: 'split',
        labId: 'junction-lab',
        labOpts: { initialMode: 'dipole', lockMode: true },
        title: 'Edge Dipole Trapping',
        plainTitle: 'Edge Dipole Trapping',
        lectureBadges: ['II.5 · Passing Stress'],
        overviewHint: 'Dipole Lock & Passing',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Dipole Passing Stress</div>
            <div>$$\tau_{\mathrm{pass}} = \frac{\mu b}{8\pi(1-\nu)\,h}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Mutual trap:</strong> opposite edges on nearby planes lock at $45^\circ$ and stall each other.</li>
            <li><strong>Breaking free:</strong> tighter spacing $h$ needs stronger shear $\tau_{\mathrm{pass}} \propto 1/h$ to pass.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\tau_{\mathrm{pass}}$`, short: 'Passing stress', desc: R`Minimum resolved shear stress $\mu b/[8\pi(1-\nu)h]$ needed to separate an edge dipole.` },
          { sym: R`$h$`, short: 'Dipole height', desc: R`Perpendicular distance between parallel slip planes of opposite-sign edges.` }
        ]
      },

      // 20. FCC Forest Junctions
      {
        id: 'forest-junctions',
        partId: 'part-2',
        layout: 'split',
        labId: 'junction-lab',
        labOpts: { initialMode: 'junction', lockMode: true },
        title: 'FCC Forest Junctions',
        plainTitle: 'FCC Forest Junctions',
        lectureBadges: ['II.6 · Binary Reactions'],
        overviewHint: 'Four FCC Junctions',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Frank Criterion</div>
            <div>$$\mathbf{b}_3 = \mathbf{b}_1 + \mathbf{b}_2, \qquad b_3^2 \lt b_1^2 + b_2^2$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Zipping locks:</strong> intersecting lines merge when $b_3^2 \lt b_1^2 + b_2^2$ lowers energy.</li>
            <li><strong>Why metals harden:</strong> unzipping these tangled locks requires extra stress.</li>
          </ul>
          <details class="math-drawer">
            <summary>FCC $\{111\}\langle 110\rangle$ Binary Reaction Burgers Sums</summary>
            <div class="math-drawer-body">
              <p><strong>Collinear:</strong> $\mathbf{b}_1 + \mathbf{b}_2 = \mathbf{0}$ (complete segment annihilation).</p>
              <p><strong>Lomer-Cottrell:</strong> $\frac{a_0}{2}[10\bar{1}] + \frac{a_0}{2}[011] = \frac{a_0}{2}[110]$ on sessile $(001)$.</p>
              <p><strong>Glissile:</strong> resultant $\mathbf{b}_3$ lies inside an active $\{111\}$ slip plane.</p>
              <p><strong>Hirth:</strong> $\frac{a_0}{2}[01\bar{1}] + \frac{a_0}{2}[011] = a_0[010]$ on $(001)$ (line-tension stabilized).</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\mathbf{b}_3$`, short: 'Junction Burgers vector', desc: R`Conserved sum $\mathbf{b}_1 + \mathbf{b}_2$ formed when two forest lines zip together.` },
          { sym: R`$a_0$`, short: 'Lattice parameter', desc: R`Cubic unit cell edge length used in FCC reaction indices.` }
        ]
      },

      // 21. Screw Cross-Slip
      {
        id: 'screw-cross-slip',
        partId: 'part-2',
        layout: 'split',
        labId: 'cross-slip-lab',
        labOpts: { initialMode: 'crossslip', lockMode: true },
        title: 'Screw Cross-Slip',
        plainTitle: 'Screw Cross-Slip',
        lectureBadges: ['II.7 · Friedel-Escaig Constriction'],
        overviewHint: 'Friedel-Escaig Cross-Slip',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Cross-Slip Rate</div>
            <div>$$\nu_{\mathrm{cs}} = \nu_0\frac{L}{L_0}\exp\!\left(-\frac{\Delta H_{\mathrm{cs}}(\gamma_{\mathrm{sf}}, \tau_E, \tau_{\mathrm{cs}})}{k_B T}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Changing lanes:</strong> screw lines pinch their partials together to hop onto a crossing plane.</li>
            <li><strong>Obstacle escape:</strong> lane switching lets dislocations dodge traffic jams and soften hardening.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\nu_{\mathrm{cs}}$`, short: 'Cross-slip rate', desc: R`Probabilistic rate of conservative screw plane switching along segment length $L$.` },
          { sym: R`$\Delta H_{\mathrm{cs}}$`, short: 'Constriction enthalpy', desc: R`Friedel-Escaig activation barrier for partial constriction and redissociation.` },
          { sym: R`$\tau_E, \tau_{\mathrm{cs}}$`, short: 'Escaig & glide stress', desc: R`Primary-plane Escaig stress tuning $d_{\mathrm{eq}}$ and resolved shear on the cross-slip plane.` }
        ]
      },

      // 22. Edge Vacancy Climb
      {
        id: 'edge-climb',
        partId: 'part-2',
        layout: 'split',
        labId: 'cross-slip-lab',
        labOpts: { initialMode: 'climb', lockMode: true },
        title: 'Edge Vacancy Climb',
        plainTitle: 'Edge Vacancy Climb',
        lectureBadges: ['II.8 · Diffusion-Controlled Creep'],
        overviewHint: 'Vacancy Climb & Creep',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Climb Potential</div>
            <div>$$\Delta\mu = k_B T\ln\!\left(\frac{c_v}{c_v^{\mathrm{eq}}}\right) + \frac{f_c\,\Omega}{b}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Atom hopping:</strong> absorbing or emitting vacancies lets an edge line climb off its slip plane.</li>
            <li><strong>Hot creep:</strong> high temperature speeds vacancy diffusion, unlocking trapped dipoles.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\Delta\mu$`, short: 'Chemical potential', desc: R`Combined osmotic and mechanical driving force for vacancy exchange at an edge core.` },
          { sym: R`$c_v / c_v^{\mathrm{eq}}$`, short: 'Vacancy supersaturation', desc: R`Ratio of local vacancy concentration to thermal equilibrium concentration.` },
          { sym: R`$f_c, \Omega$`, short: 'Climb force & vol.', desc: R`Normal Peach-Koehler climb force $-\sigma_n b$ and atomic volume $\Omega$.` }
        ]
      },

      // 23. Nodal Forces & Kirchhoff Law
      {
        id: 'nodal-kirchhoff',
        partId: 'part-3',
        layout: 'split',
        labId: 'ddd-mesh-lab',
        labOpts: { initialMode: 'triple', lockMode: true },
        title: 'Nodal Forces &amp; Kirchhoff Law',
        plainTitle: 'Nodal Forces & Kirchhoff Law',
        lectureBadges: ['III.1 · Parametric Line Mesh'],
        overviewHint: 'Nodal Force & Kirchhoff',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Nodal Force &amp; Kirchhoff</div>
            <div>$$\begin{aligned} \mathbf{F}_i &= \sum_{e\ni i}\int_e N_i(s)\,\mathbf{f}_{\mathrm{PK}}\,\mathrm{d}s \\ \sum_{e\ni i}\mathbf{b}_e &= \mathbf{0} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Connected sticks:</strong> curved lines become straight segments whose forces lump onto nodes.</li>
            <li><strong>Zero net leak:</strong> Burgers vectors sum to zero at every node, like current in a circuit.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{F}_i$`, short: 'Nodal force', desc: R`Lumped configurational force at node $i$ integrated over all attached segments $e \ni i$.` },
          { sym: R`$N_i(s)$`, short: 'Shape function', desc: R`Linear parametric interpolation weight projecting distributed force along arc coordinate $s$.` },
          { sym: R`$\sum_{e\ni i}\mathbf{b}_e = \mathbf{0}$`, short: 'Kirchhoff law', desc: R`Exact zero-sum conservation of outgoing Burgers vectors at every node.` }
        ]
      },

      // 24. Adaptive Segment Remeshing
      {
        id: 'adaptive-remeshing',
        partId: 'part-3',
        layout: 'split',
        labId: 'ddd-mesh-lab',
        labOpts: { initialMode: 'loop', lockMode: true },
        title: 'Adaptive Segment Remeshing',
        plainTitle: 'Adaptive Segment Remeshing',
        lectureBadges: ['III.2 · Refinement & Coarsening'],
        overviewHint: 'Segment Length Bounds',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Segment Bounds</div>
            <div>$$\ell_{\min} \le \ell_e \le \ell_{\max}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Split where curved:</strong> divide long segments to capture tight bowing accurately.</li>
            <li><strong>Merge where straight:</strong> remove tiny flat links so time steps stay fast.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\ell_e$`, short: 'Segment length', desc: R`Euclidean length of discrete straight dislocation segment $e$.` },
          { sym: R`$\ell_{\min}, \ell_{\max}$`, short: 'Remeshing bounds', desc: R`Minimum and maximum segment length thresholds controlling coarsening and bisection.` }
        ]
      },

      // 25. Fast Multipole Partitioning
      {
        id: 'fmm-quadtree',
        partId: 'part-3',
        layout: 'split',
        labId: 'fmm-stress-lab',
        labOpts: { initialView: 'quadtree' },
        title: 'Fast Multipole Partitioning',
        plainTitle: 'Fast Multipole Partitioning',
        lectureBadges: ['III.3 · Octree Near/Far Split'],
        overviewHint: 'Octree Near/Far Split',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Near/Far Split</div>
            <div>$$\begin{aligned} \boldsymbol{\sigma}(\mathbf{x}) &= \boldsymbol{\sigma}^{\mathrm{ext}} + \sum_{\text{near}}\boldsymbol{\sigma}_j^{\mathrm{ns}} + \sum_{\text{far}}\boldsymbol{\sigma}_{\text{cell}}^{\mathrm{MP}} \\ \frac{s}{r} &\lt \theta_{\mathrm{MAC}} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Nearby exact:</strong> compute exact segment-to-segment forces for close neighbors.</li>
            <li><strong>Distant grouped:</strong> lump far-away clusters into one smooth multipole approximation.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\sigma}_j^{\mathrm{ns}}$`, short: 'Near-field kernel', desc: R`Closed-form Cai (2006) non-singular stress generated by nearby segment $j$.` },
          { sym: R`$\boldsymbol{\sigma}_{\text{cell}}^{\mathrm{MP}}$`, short: 'Multipole stress', desc: R`Compressed far-field stress evaluated from octree cell multipole moments.` },
          { sym: R`$\theta_{\mathrm{MAC}}$`, short: 'Acceptance ratio', desc: R`Box-size to distance ratio $s/r \lt \theta_{\mathrm{MAC}}$ separating near and far cells.` }
        ]
      },

      // 26. Scaling: Direct, FMM & FFT
      {
        id: 'stress-scaling-fft',
        partId: 'part-3',
        layout: 'split',
        labId: 'fmm-stress-lab',
        labOpts: { initialView: 'scaling' },
        title: 'Scaling: Direct, FMM &amp; FFT',
        plainTitle: 'Scaling: Direct, FMM & FFT',
        lectureBadges: ['III.4 · Asymptotic Complexity'],
        overviewHint: 'O(N²), FMM O(N), FFT',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Solver Complexity</div>
            <div>$$\begin{aligned} \text{Direct: } &\mathcal{O}(N^2) \;\to\; \text{FMM: }\mathcal{O}(N) \\ \text{FFT: } &\mathcal{O}(M\log M) \;\text{ via }\;\hat{\boldsymbol{\Gamma}}(\mathbf{k}) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Why direct stalls:</strong> checking every pair costs $\mathcal{O}(N^2)$; FMM cuts it to linear $\mathcal{O}(N)$.</li>
            <li><strong>Grid shortcut:</strong> periodic boxes can solve smooth internal stress fast with FFT.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$N, M$`, short: 'Segments & voxels', desc: R`Total dislocation segments $N$ (FMM) and 3D periodic FFT grid voxels $M$.` },
          { sym: R`$\hat{\boldsymbol{\Gamma}}(\mathbf{k})$`, short: 'Spectral Green operator', desc: R`Wavevector-space Eshelby-Green operator solving periodic equilibrium via FFT.` }
        ]
      },

      // 27. Stiff Time Integration
      {
        id: 'time-integration',
        partId: 'part-3',
        layout: 'split',
        labId: 'ddd-sim-lab',
        labOpts: { initialIntegrator: 'euler', initialDt: 1.5, focusMode: 'integrator' },
        title: 'Stiff Time Integration',
        plainTitle: 'Stiff Time Integration',
        lectureBadges: ['III.5 · Euler vs. Trapezoidal'],
        overviewHint: 'Euler vs. Trapezoidal',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Implicit Trapezoid</div>
            <div>$$\mathbf{r}_i^{n+1} = \mathbf{r}_i^n + \frac{\Delta t}{2}\bigl(\mathbf{v}_i^n + \mathbf{v}_i^{n+1}\bigr)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Close-range jitter:</strong> steep $1/r$ forces make simple Euler steps overshoot and bounce.</li>
            <li><strong>Steady advance:</strong> averaging start and end velocities damps bounce cleanly.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{r}_i^n, \mathbf{v}_i^n$`, short: 'Nodal state', desc: R`Position and overdamped velocity of node $i$ at discrete time level $n$.` },
          { sym: R`$\Delta t$`, short: 'Time step', desc: R`Integration step advancing nodal coordinates under stiff elastic forces.` }
        ]
      },

      // 28. Collisions & Network Evolution
      {
        id: 'topology-evolution',
        partId: 'part-3',
        layout: 'split',
        labId: 'ddd-sim-lab',
        labOpts: { initialIntegrator: 'heun', initialDt: 0.7, initialTau: 75, focusMode: 'topology' },
        title: 'Collisions &amp; Network Evolution',
        plainTitle: 'Collisions & Network Evolution',
        lectureBadges: ['III.6 · Live 2D DDD Ensemble'],
        overviewHint: 'Live 2D DDD Ensemble',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Step Control</div>
            <div>$$\Delta t \le \min\!\left(\frac{\Delta r_{\max}}{v_{\max}},\; \Delta t_{\mathrm{coll}}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Collision rules:</strong> close lines snap together to zip junctions or cancel opposite pairs.</li>
            <li><strong>Unzipping:</strong> multi-arm nodes split back apart whenever separating releases more energy.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\Delta r_{\max}$`, short: 'Displacement cap', desc: R`Maximum allowed nodal displacement per step preserving trajectory accuracy.` },
          { sym: R`$\Delta t_{\mathrm{coll}}$`, short: 'Collision step cap', desc: R`Time-step ceiling preventing fast lines from crossing without topological detection.` },
          { sym: R`$r_{\mathrm{ann}}$`, short: 'Capture radius', desc: R`Critical segment separation triggering junction zipping or dipole annihilation.` }
        ]
      },

      // 29. Free-Surface Image Forces
      {
        id: 'free-surface-image',
        partId: 'part-3',
        layout: 'split',
        labId: 'image-stress-lab',
        labOpts: { initialBoundary: 'free', lockBoundary: true },
        title: 'Free-Surface Image Forces',
        plainTitle: 'Free-Surface Image Forces',
        lectureBadges: ['III.7 · Micro-Pillar Starvation'],
        overviewHint: 'Free-Surface Image Pull',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Image Attraction</div>
            <div>$$\begin{aligned} f_{\mathrm{img}}^{\mathrm{screw}} &= -\frac{\mu b^2}{4\pi d} \\ f_{\mathrm{img}}^{\mathrm{edge}} &= -\frac{\mu b^2}{4\pi(1-\nu)d} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Mirror pull:</strong> a free surface acts like an opposite mirror defect pulling lines outward.</li>
            <li><strong>Smaller is stronger:</strong> tiny pillars lose dislocations to the surface, raising yield stress.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$f_{\mathrm{img}}$`, short: 'Image force', desc: R`Attractive configurational force per unit length pulling a dislocation toward a free surface.` },
          { sym: R`$d$`, short: 'Surface standoff', desc: R`Perpendicular distance from the dislocation core to the free boundary.` }
        ]
      },

      // 30. Interfaces & DDD-FEM Coupling
      {
        id: 'bimaterial-dddfem',
        partId: 'part-3',
        layout: 'split',
        labId: 'image-stress-lab',
        labOpts: { initialBoundary: 'stiff', lockBoundary: false },
        title: 'Interfaces &amp; DDD-FEM Coupling',
        plainTitle: 'Interfaces & DDD-FEM Coupling',
        lectureBadges: ['III.8 · Superposition Principle'],
        overviewHint: 'Modulus Contrast & DDD-FEM',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">DDD-FEM Superposition</div>
            <div>$$\boldsymbol{\sigma} = \boldsymbol{\sigma}^{\infty} + \hat{\boldsymbol{\sigma}}^{\mathrm{FEM}}, \quad K_\mu = \frac{\mu_2 - \mu_1}{\mu_2 + \mu_1}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Real shapes:</strong> add a smooth FEM correction so DDD works inside any part geometry.</li>
            <li><strong>Coatings:</strong> stiffer layers push dislocations away; softer coatings pull them in.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\hat{\boldsymbol{\sigma}}^{\mathrm{FEM}}$`, short: 'FEM correction stress', desc: R`Smooth finite-element image field enforcing prescribed boundary tractions on $\partial\Omega$.` },
          { sym: R`$K_\mu$`, short: 'Modulus contrast', desc: R`Dimensionless shear modulus mismatch $(\mu_2 - \mu_1)/(\mu_2 + \mu_1)$ across a bi-material interface.` }
        ]
      },

      // 31. Taylor Law & Orowan Rate
      {
        id: 'taylor-orowan',
        partId: 'part-4',
        layout: 'split',
        labId: 'hardening-lab',
        labOpts: { initialMode: 'taylor', lockMode: true },
        title: 'Taylor Law &amp; Orowan Rate',
        plainTitle: 'Taylor Law & Orowan Rate',
        lectureBadges: ['IV.1 · Forest Resistance'],
        overviewHint: 'Taylor & Orowan Laws',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Taylor &amp; Orowan</div>
            <div>$$\tau_f = \alpha\,\mu b\sqrt{\rho}, \qquad \dot{\gamma}_p = \rho_m\,b\,\bar{v}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>More tangles, higher strength:</strong> flow stress grows with $\sqrt{\rho}$ as spacing shrinks.</li>
            <li><strong>Slip speed:</strong> macroscopic bending rate equals mobile density times average glide speed.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\tau_f, \alpha$`, short: 'Taylor strength & factor', desc: R`Forest flow stress $\alpha\mu b\sqrt{\rho}$ with dimensionless junction factor $\alpha$.` },
          { sym: R`$\rho, \rho_m$`, short: 'Dislocation density', desc: R`Total and mobile dislocation line length per unit crystal volume ($\mathrm{m}^{-2}$).` },
          { sym: R`$\dot{\gamma}_p, \bar{v}$`, short: 'Slip rate & velocity', desc: R`Macroscopic plastic shear rate $\rho_m b \bar{v}$ and mean glide velocity $\bar{v}$.` }
        ]
      },

      // 32. Kocks-Mecking Evolution
      {
        id: 'kocks-mecking',
        partId: 'part-4',
        layout: 'split',
        labId: 'hardening-lab',
        labOpts: { initialMode: 'km', lockMode: true },
        title: 'Kocks-Mecking Evolution',
        plainTitle: 'Kocks-Mecking Evolution',
        lectureBadges: ['IV.2 · Storage vs. Recovery'],
        overviewHint: 'Kocks-Mecking Kinetics',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Kocks-Mecking Law</div>
            <div>$$\begin{aligned} \frac{\mathrm{d}\rho}{\mathrm{d}\gamma} &= k_1\sqrt{\rho} - k_2\rho \\ \tau_{\mathrm{sat}} &= \tau_0 + \alpha\mu b\frac{k_1}{k_2} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Buildup:</strong> tangling stores new line length ($k_1\sqrt{\rho}$), hardening the metal steadily.</li>
            <li><strong>Plateau:</strong> cross-slip annihilation ($-k_2\rho$) balances storage so stress levels off.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$k_1, k_2$`, short: 'Storage & recovery', desc: R`Athermal forest storage rate $k_1$ and thermally activated dynamic recovery rate $k_2$.` },
          { sym: R`$\tau_{\mathrm{sat}}$`, short: 'Saturation stress', desc: R`Steady-state flow stress reached when dynamic recovery balances forest storage.` }
        ]
      },

      // 33. Link-Length Statistics
      {
        id: 'link-statistics',
        partId: 'part-4',
        layout: 'split',
        labId: 'hardening-lab',
        labOpts: { initialMode: 'links', lockMode: true },
        title: 'Link-Length Statistics',
        plainTitle: 'Link-Length Statistics',
        lectureBadges: ['IV.3 · Beyond Scalar Density'],
        overviewHint: 'Link-Length PDF P(l)',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Link-Length PDF</div>
            <div>$$\begin{aligned} P_{\mathrm{in}}(\ell) &= \lambda e^{-\lambda\ell} \\ P_{\mathrm{act}}(\ell) &= w_1\lambda_1 e^{-\lambda_1\ell} + w_2\lambda_2 e^{-\lambda_2\ell} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Quiet planes:</strong> random forest pinning creates one simple exponential length curve.</li>
            <li><strong>Active planes:</strong> bowing mobile links split lengths into two distinct scales (2026).</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P(\ell)$`, short: 'Link-length PDF', desc: R`Probability density of pinned segment lengths $\ell$ across inactive and active planes.` },
          { sym: R`$\lambda_1, \lambda_2$`, short: 'Decay rates', desc: R`Inverse characteristic lengths of short junction links and long bowing arms.` }
        ]
      },

      // 34. Kröner-Nye Density Tensor
      {
        id: 'nye-tensor',
        partId: 'part-4',
        layout: 'split',
        labId: 'nye-tensor-lab',
        labOpts: { initialField: 'nye', initialFssd: 0.15, lockField: true },
        title: 'Kröner-Nye Density Tensor',
        plainTitle: 'Kröner-Nye Density Tensor',
        lectureBadges: ['IV.4 · Continuum Dislocations'],
        overviewHint: 'Kröner-Nye Tensor Field',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Kröner-Nye Tensor</div>
            <div>$$\begin{aligned} \boldsymbol{\alpha} &= \nabla\times\boldsymbol{\beta}^p = \sum_s \boldsymbol{\xi}_s\otimes\mathbf{b}_s\,\delta(\mathbf{x}-\mathbf{x}_s) \\ \nabla\cdot\boldsymbol{\alpha} &= \mathbf{0} \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Zooming out:</strong> blur discrete lines into a smooth tensor field $\boldsymbol{\alpha}$ measuring net slip.</li>
            <li><strong>Still closed:</strong> $\nabla\cdot\boldsymbol{\alpha}=\mathbf{0}$ means continuum defect lines cannot end mid-crystal.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\alpha}$`, short: 'Kröner-Nye tensor', desc: R`Second-order dislocation density tensor $\nabla\times\boldsymbol{\beta}^p$ measuring net Burgers flux.` },
          { sym: R`$\boldsymbol{\beta}^p$`, short: 'Plastic distortion', desc: R`Incompatible plastic displacement gradient whose curl gives local dislocation density.` }
        ]
      },

      // 35. GND vs. SSD Cancellation
      {
        id: 'gnd-ssd-transport',
        partId: 'part-4',
        layout: 'split',
        labId: 'nye-tensor-lab',
        labOpts: { initialField: 'rho', initialFssd: 0.65, lockField: false },
        title: 'GND vs. SSD Cancellation',
        plainTitle: 'GND vs. SSD Cancellation',
        lectureBadges: ['IV.5 · Coarse-Graining & Transport'],
        overviewHint: 'GND/SSD & Curl Transport',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Split &amp; Transport</div>
            <div>$$\begin{aligned} \rho_{\mathrm{tot}} &= \rho_{\mathrm{SSD}} + \rho_{\mathrm{GND}} \\ \frac{\partial\boldsymbol{\alpha}}{\partial t} &= -\nabla\times(\mathbf{v}\times\boldsymbol{\alpha}) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Paired vs. excess:</strong> opposite pairs cancel out into $\rho_{\mathrm{SSD}}$; excess bending lines form $\rho_{\mathrm{GND}}$.</li>
            <li><strong>Continuum flow:</strong> curl transport moves $\boldsymbol{\alpha}$ forward while keeping lines closed.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\rho_{\mathrm{GND}}$`, short: 'GND density', desc: R`Geometrically necessary dislocation density accommodating net lattice curvature.` },
          { sym: R`$\rho_{\mathrm{SSD}}$`, short: 'SSD density', desc: R`Statistically stored dislocation density whose signed Burgers vectors cancel.` },
          { sym: R`$\mathbf{v}$`, short: 'Transport velocity', desc: R`Continuum dislocation glide velocity advecting the Kröner-Nye field.` }
        ]
      },

      // 36. Multiscale DDD Pipeline
      {
        id: 'ddd-workflow',
        partId: 'synthesis',
        layout: 'flow',
        labId: 'workflow-pipeline-lab',
        labOpts: {},
        title: 'Multiscale DDD Pipeline',
        plainTitle: 'Multiscale DDD Pipeline',
        lectureBadges: ['Synthesis · DFT/MD → DDD → CPFEM'],
        overviewHint: '6-Stage Multiscale Pipeline',
        contentHtml: R`
          <ol class="point-list is-numbered">
            <li data-workflow-step="0" tabindex="0"><strong>Atoms:</strong> get elastic constants, core width, and drag.</li>
            <li data-workflow-step="1" tabindex="0"><strong>Seed network:</strong> place closed dislocation loops.</li>
            <li data-workflow-step="2" tabindex="0"><strong>Compute forces:</strong> add applied, FMM, and boundary stresses.</li>
            <li data-workflow-step="3" tabindex="0"><strong>Advance:</strong> step nodes, remesh, and apply reactions.</li>
            <li data-workflow-step="4" tabindex="0"><strong>Extract laws:</strong> measure strength, density, and link lengths.</li>
            <li data-workflow-step="5" tabindex="0"><strong>Scale up:</strong> calibrate engineering crystal plasticity models.</li>
          </ol>
        `,
        symbols: [
          { sym: R`$\mathbb{C}, a$`, short: 'Atomistic inputs', desc: R`Ab initio elastic tensor and core regularization width calibrated from DFT and MD.` },
          { sym: R`$\mathbf{F}_i$`, short: 'Nodal forces', desc: R`Assembled Peach-Koehler nodal force combining external, segment, and image stresses.` },
          { sym: R`$\tau(\gamma)$`, short: 'Hardening curve', desc: R`Macroscopic shear stress-strain response integrated from collective dislocation glide.` },
          { sym: R`$\boldsymbol{\alpha}$`, short: 'Continuum field', desc: R`Coarse-grained Kröner-Nye dislocation density tensor bridging DDD to CPFEM.` }
        ]
      },

      // 37. References & Further Reading
      {
        id: 'closing',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References &amp; Further Reading',
        plainTitle: 'References & Further Reading',
        lead: 'Foundational monographs, non-singular theory, open simulators, and course notes.',
        overviewHint: 'Monographs, Papers & OpenDiS',
        symbols: []
      }
    ],

    allSymbols: [
      // Overview & Part I · Geometry & Fields
      { sym: R`$\tau_{\mathrm{th}}, \tau_y$`, desc: R`Frenkel theoretical shear strength $\approx \mu/(2\pi)$ and real crystal yield stress $\sim 10^{-4}\mu$.`, part: 'Overview' },
      { sym: R`$\mathbf{b}$`, desc: R`Burgers vector $\oint_C \mathrm{d}\mathbf{u}$ quantifying the topological lattice displacement invariant.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\boldsymbol{\xi}$`, desc: R`Unit tangent vector along the dislocation curve setting the right-hand Burgers convention.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\theta$`, desc: R`Character angle between $\hat{\mathbf{b}}$ and $\hat{\boldsymbol{\xi}}$ ($\theta = 0^\circ$ screw, $\theta = 90^\circ$ edge).`, part: 'Part I · Geometry & Fields' },
      { sym: R`$E(\theta)$`, desc: R`Mixed-character elastic line energy per unit length scaling with $\mu b^2(1-\nu\cos^2\theta)/(1-\nu)$.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\mu, \nu$`, desc: R`Isotropic shear modulus $\mu$ and Poisson's ratio $\nu$ governing linear elastic fields.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$a, r_a$`, desc: R`Cai (2006) core spreading width $a$ and regularized radial distance $r_a = \sqrt{r^2 + a^2}$.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\sigma_{xy}, \sigma_{\theta z}$`, desc: R`Plane-strain edge glide shear stress and axisymmetric anti-plane screw shear stress.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\phi(x), w$`, desc: R`Peierls-Nabarro core slip disregistry profile and core half-width $w = d/[2(1-\nu)]$.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\tau_P$`, desc: R`Intrinsic Peierls lattice friction stress $\approx \frac{2\mu}{1-\nu}\exp(-2\pi w/b)$.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\gamma_{\mathrm{sf}}, d_{\mathrm{eq}}$`, desc: R`Intrinsic stacking fault energy and equilibrium separation between FCC Shockley partials.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\mathbf{f}_{\mathrm{PK}}, \tau_{\mathrm{rss}}$`, desc: R`Peach-Koehler force $(\boldsymbol{\sigma}\cdot\mathbf{b})\times\boldsymbol{\xi}$ and resolved shear stress $\mathbf{n}\cdot\boldsymbol{\sigma}\cdot\hat{\mathbf{b}}$.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\mathcal{T}(\theta), \kappa$`, desc: R`Orientation-dependent line tension $E(\theta) + E''(\theta)$ and local line curvature $\kappa = 1/R$.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$f_x^{(12)}$`, desc: R`Pairwise glide interaction force $b_2\sigma_{xy}^{(1)}(x, y)$ between parallel edge dislocations.`, part: 'Part I · Geometry & Fields' },

      // Part II · Motion & Reactions
      { sym: R`$B(T), c_s$`, desc: R`FCC linear phonon drag coefficient $B(T)$ and elastic shear wave speed limit $c_s$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\Delta G(\tau), k_B T$`, desc: R`Stress-dependent BCC kink-pair activation enthalpy $\Delta G_0[1-(\tau/\tau_P)^p]^q$ and thermal energy.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$R, L, \tau_c$`, desc: R`Equilibrium bowing radius $\mathcal{T}/(\tau b)$, pinned source length $L$, and critical stress $2\mathcal{T}/(bL)$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\Delta\tau_{\mathrm{Or}}, D$`, desc: R`Orowan precipitate bypass strengthening $\mu b/(L-D)$ for impenetrable particles of diameter $D$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\tau_{\mathrm{pass}}, h$`, desc: R`Edge dipole passing stress $\mu b/[8\pi(1-\nu)h]$ for parallel slip planes separated by height $h$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\mathbf{b}_3, a_0$`, desc: R`Resultant forest junction Burgers vector $\mathbf{b}_1 + \mathbf{b}_2$ and cubic lattice constant $a_0$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\nu_{\mathrm{cs}}, \Delta H_{\mathrm{cs}}$`, desc: R`Screw cross-slip rate and Friedel-Escaig activation enthalpy for Shockley partial constriction.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\tau_E, \tau_{\mathrm{cs}}$`, desc: R`Escaig constriction stress on the primary plane and resolved shear stress on the cross-slip plane.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\Delta\mu, f_c, c_v, \Omega$`, desc: R`Climb chemical potential, normal climb force $-\sigma_n b$, vacancy concentration $c_v$, and atomic volume $\Omega$.`, part: 'Part II · Motion & Reactions' },

      // Part III · DDD Algorithms
      { sym: R`$\mathbf{F}_i, N_i(s)$`, desc: R`Projected nodal Peach-Koehler force $\sum_{e\ni i}\int_e N_i(s)\mathbf{f}_{\mathrm{PK}}\,\mathrm{d}s$ and linear segment shape function.`, part: 'Part III · DDD Algorithms' },
      { sym: R`$\sum_{e\ni i}\mathbf{b}_e = \mathbf{0}$`, desc: R`Kirchhoff conservation of Burgers vector enforced at every discretization and junction node.`, part: 'Part III · DDD Algorithms' },
      { sym: R`$\ell_{\min}, \ell_{\max}$`, desc: R`Lower and upper segment length bounds controlling adaptive coarsening and refinement.`, part: 'Part III · DDD Algorithms' },
      { sym: R`$\boldsymbol{\sigma}_j^{\mathrm{ns}}, \boldsymbol{\sigma}_{\text{cell}}^{\mathrm{MP}}$`, desc: R`Analytical near-field non-singular segment stress and compressed far-field multipole stress.`, part: 'Part III · DDD Algorithms' },
      { sym: R`$N, M$`, desc: R`Dislocation segment count $N$ (FMM $\mathcal{O}(N)$) and periodic 3D grid size $M$ (FFT $\mathcal{O}(M\log M)$).`, part: 'Part III · DDD Algorithms' },
      { sym: R`$\theta_{\mathrm{MAC}}$`, desc: R`Fast Multipole acceptance threshold $s/r \lt \theta_{\mathrm{MAC}}$ partitioning near-field and far-field cells.`, part: 'Part III · DDD Algorithms' },
      { sym: R`$\hat{\boldsymbol{\Gamma}}(\mathbf{k})$`, desc: R`Fourier-space elastic Green operator computing periodic internal stress from eigenstrain.`, part: 'Part III · DDD Algorithms' },
      { sym: R`$\mathbf{r}_i, \mathbf{v}_i, \Delta t$`, desc: R`Nodal position, overdamped velocity, and adaptive implicit trapezoidal time step.`, part: 'Part III · DDD Algorithms' },
      { sym: R`$\Delta r_{\max}, r_{\mathrm{ann}}$`, desc: R`Maximum displacement cap per step and critical segment collision/annihilation radius.`, part: 'Part III · DDD Algorithms' },
      { sym: R`$\hat{\boldsymbol{\sigma}}^{\mathrm{FEM}}, f_{\mathrm{img}}, K_\mu$`, desc: R`FEM boundary correction stress, half-space image force, and bi-material factor $(\mu_2-\mu_1)/(\mu_2+\mu_1)$.`, part: 'Part III · DDD Algorithms' },

      // Part IV · Hardening & Continuum
      { sym: R`$\rho, \rho_m$`, desc: R`Total and mobile dislocation line length density per unit crystal volume ($\mathrm{m}^{-2}$).`, part: 'Part IV · Hardening & Continuum' },
      { sym: R`$\alpha$`, desc: R`Dimensionless Taylor forest-hardening coefficient in $\tau_f = \alpha\mu b\sqrt{\rho}$.`, part: 'Part IV · Hardening & Continuum' },
      { sym: R`$\dot{\gamma}_p, \bar{v}$`, desc: R`Orowan plastic shear strain rate $\rho_m b \bar{v}$ and mean glide velocity $\bar{v}$.`, part: 'Part IV · Hardening & Continuum' },
      { sym: R`$k_1, k_2, \tau_{\mathrm{sat}}$`, desc: R`Kocks-Mecking storage ($k_1\sqrt{\rho}$), dynamic recovery ($-k_2\rho$), and saturation flow stress.`, part: 'Part IV · Hardening & Continuum' },
      { sym: R`$P(\ell)$`, desc: R`Dislocation link-length probability density separating single-exponential inactive and double-exponential active planes.`, part: 'Part IV · Hardening & Continuum' },
      { sym: R`$\boldsymbol{\alpha}$`, desc: R`Kröner-Nye continuum dislocation density tensor $\nabla\times\boldsymbol{\beta}^p$ obeying $\nabla\cdot\boldsymbol{\alpha}=\mathbf{0}$.`, part: 'Part IV · Hardening & Continuum' },
      { sym: R`$\boldsymbol{\beta}^p$`, desc: R`Incompatible continuum plastic distortion tensor encoding local crystal slip.`, part: 'Part IV · Hardening & Continuum' },
      { sym: R`$\rho_{\mathrm{GND}}, \rho_{\mathrm{SSD}}$`, desc: R`Geometrically necessary (net curvature) and statistically stored (zero net Burgers) dislocation densities.`, part: 'Part IV · Hardening & Continuum' }
    ],

    references: [
      {
        kind: 'Foundational Monograph',
        title: 'Theory of Dislocations (2nd ed.)',
        citation: 'J. P. Hirth & J. Lothe, John Wiley & Sons (1982) / Krieger Publishing (1992).',
        url: null
      },
      {
        kind: 'DDD Monograph',
        title: 'Computer Simulations of Dislocations',
        citation: 'V. V. Bulatov & W. Cai, Oxford University Press (2006).',
        url: null
      },
      {
        kind: 'Defects Textbook',
        title: 'Imperfections in Crystalline Solids',
        citation: 'W. Cai & W. D. Nix, Cambridge University Press (2016).',
        url: null
      },
      {
        kind: 'Non-Singular Theory',
        title: 'A non-singular continuum theory of dislocations',
        citation: 'W. Cai, A. Arsenlis, C. R. Weinberger & V. V. Bulatov, J. Mech. Phys. Solids 54(3), 561-587 (2006).',
        url: 'https://doi.org/10.1016/j.jmps.2005.09.005',
        linkLabel: 'DOI'
      },
      {
        kind: 'DDD Methodology',
        title: 'Enabling strain hardening simulations with dislocation dynamics',
        citation: 'A. Arsenlis, W. Cai, M. Tang, M. Rhee, T. Oppelstrup, G. Hommes, T. G. Pierce & V. V. Bulatov, Modelling Simul. Mater. Sci. Eng. 15(6), 553-595 (2007).',
        url: 'https://doi.org/10.1088/0965-0393/15/6/001',
        linkLabel: 'DOI'
      },
      {
        kind: 'Open Simulator',
        title: 'OpenDiS: Open Dislocation Simulator (PyDiS / ExaDiS)',
        citation: 'Community open-source Python/GPU framework for discrete dislocation dynamics.',
        url: 'https://github.com/OpenDiS/OpenDiS',
        linkLabel: 'GitHub'
      },
      {
        kind: 'Recent Research',
        title: 'Link Statistics of Dislocation Network during Strain Hardening',
        citation: 'Sh. Akhondzadeh, H. Zhai, W. Jian, R. B. Sills, N. Bertin & W. Cai, J. Mech. Phys. Solids 210, 106533 (2026).',
        url: 'https://doi.org/10.1016/j.jmps.2026.106533',
        linkLabel: 'DOI'
      },
      {
        kind: 'Course Notes',
        title: "Materials' Defects & Disorders (Lecture Notes)",
        citation: 'Hanfeng Zhai, Stanford Mechanical Engineering companion study notes.',
        url: '/file/teaching/notes/defects_notes.pdf',
        linkLabel: 'Open PDF'
      }
    ]
  };
})();
