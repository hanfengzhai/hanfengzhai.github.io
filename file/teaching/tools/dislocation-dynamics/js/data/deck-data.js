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
      siteHomeUrl: 'https://hanfengzhai.com/'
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
        title: 'Predicting crystal yield',
        plainTitle: 'Predicting crystal yield',
        lectureBadges: ['The Problem · Ideal vs. Real Yield'],
        overviewHint: 'Ideal vs. Dislocation Slip',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Ideal vs. Real Yield</div>
            <div>$$\tau_{\mathrm{th}} \approx \frac{\mu}{2\pi} \;\gg\; \tau_y \sim 10^{-4}\mu$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\tau_{\mathrm{th}}$</span> ideal shear strength</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu$</span> shear modulus</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\tau_y$</span> observed crystal yield stress</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Strength gap:</strong> shearing an entire atomic plane at once requires $\tau_{\mathrm{th}} \approx \mu/(2\pi)$, whereas gliding one line defect yields crystals at $\tau_y \sim 10^{-4}\mu$.</li>
            <li><strong>Modeling goal:</strong> predict macroscopic hardening $\tau(\gamma)$ by evolving a 3D network of interacting dislocation lines across four systematic stages.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\tau_{\mathrm{th}}$`, short: 'Theoretical strength', desc: R`Frenkel ideal shear stress $\approx \mu/(2\pi)$ for simultaneous slip of an entire crystal plane.` },
          { sym: R`$\tau_y$`, short: 'Crystal yield stress', desc: R`Observed single-crystal shear yield stress ($\sim 10^{-4}\mu$) enabled by dislocation glide.` },
          { sym: R`$\mu$`, short: 'Shear modulus', desc: R`Isotropic elastic shear modulus setting the crystal stiffness scale.` },
          { sym: R`$\tau, \gamma$`, short: 'Stress & shear strain', desc: R`Macroscopic resolved shear stress $\tau$ and accumulated plastic shear strain $\gamma$.` }
        ]
      },

      // 03. Four Steps to Solve Crystal Plasticity
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Four-step roadmap',
        plainTitle: 'Four-step roadmap',
        lead: 'Progress from single-line geometry and stress fields to motion rules, 3D network solvers, and macroscopic hardening.',
        overviewHint: '4 Problem-Solving Steps',
        outlineItems: [
          {
            partId: 'part-1',
            partTag: 'Step 1 · Fields',
            title: 'Describe Lines & Stress Fields',
            summary: R`Define dislocation topology, long-range elastic stress fields, and the configurational forces acting on each line.`,
            targetId: 'burgers-vector'
          },
          {
            partId: 'part-2',
            partTag: 'Step 2 · Motion',
            title: 'Move & React Dislocations',
            summary: R`Formulate mobility laws, loop multiplication, obstacle bypass, forest junctions, cross-slip, and vacancy climb.`,
            targetId: 'fcc-phonon-drag'
          },
          {
            partId: 'part-3',
            partTag: 'Step 3 · Simulate',
            title: 'Solve 3D Networks (DDD)',
            summary: R`Discretize 3D line networks with nodal forces, adaptive remeshing, fast multipoles, stiff integrators, and boundary corrections.`,
            targetId: 'nodal-kirchhoff'
          },
          {
            partId: 'part-4',
            partTag: 'Step 4 · Upscale',
            title: 'Predict Hardening & Continuum',
            summary: R`Extract Taylor scaling, Kocks-Mecking kinetics, link-length statistics, and continuum Kröner-Nye fields.`,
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{b}$</span> Burgers vector</span>
              <span class="eq-key-item"><span class="eq-key-sym">$C$</span> closed Burgers circuit</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{u}$</span> elastic displacement field</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Topological invariant:</strong> the slip step $\mathbf{b}$ remains constant along a dislocation line, so lines must close into loops or end at boundaries.</li>
            <li><strong>Glide plane:</strong> whenever $\mathbf{b}$ is not parallel to line tangent $\boldsymbol{\xi}$, their cross product sets the unique slip plane and motivates character classification next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{b}$`, short: 'Burgers vector', desc: R`Topological closure failure $\oint_C \mathrm{d}\mathbf{u}$ quantifying the discrete lattice slip jump.` },
          { sym: R`$C$`, short: 'Burgers circuit', desc: R`Closed directed loop encircling the dislocation core in the right-hand sense around $\boldsymbol{\xi}$.` },
          { sym: R`$\mathbf{u}$`, short: 'Displacement field', desc: R`Elastic crystal displacement integrated around the closed Burgers circuit $C$.` },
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
        title: 'Edge, Screw &amp; Mixed',
        plainTitle: 'Edge, Screw & Mixed',
        lectureBadges: ['I.2 · Character & Energy'],
        overviewHint: 'Character Angle & Energy',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Character &amp; Energy</div>
            <div>$$\begin{aligned} \cos\theta &= \hat{\mathbf{b}}\cdot\hat{\boldsymbol{\xi}} \\ E(\theta) &\propto \mu b^2\frac{1 - \nu\cos^2\theta}{1 - \nu} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\theta$</span> character angle</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\hat{\mathbf{b}}, \hat{\boldsymbol{\xi}}$</span> unit Burgers &amp; tangent vectors</span>
              <span class="eq-key-item"><span class="eq-key-sym">$E(\theta)$</span> line energy</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu, \nu, b$</span> moduli &amp; Burgers magnitude</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Two geometric limits:</strong> edge lines ($\theta = 90^\circ$) stay confined to one glide plane, whereas screw lines ($\theta = 0^\circ$) share multiple planes and can cross-slip.</li>
            <li><strong>Energy scaling:</strong> edge segments store roughly $1.5\times$ more elastic energy than screws, and the $b^2$ scaling selects the shortest crystal slip vectors next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\theta$`, short: 'Character angle', desc: R`Angle between $\hat{\mathbf{b}}$ and $\hat{\boldsymbol{\xi}}$ ($\theta = 0^\circ$ screw, $\theta = 90^\circ$ edge).` },
          { sym: R`$\hat{\mathbf{b}}, \hat{\boldsymbol{\xi}}$`, short: 'Unit directions', desc: R`Unit vectors along the Burgers vector $\mathbf{b}$ and dislocation line tangent $\boldsymbol{\xi}$.` },
          { sym: R`$E(\theta)$`, short: 'Line energy', desc: R`Elastic strain energy per unit length scaling with $\mu b^2(1 - \nu\cos^2\theta)/(1 - \nu)$.` },
          { sym: R`$\mu, \nu$`, short: 'Elastic moduli', desc: R`Isotropic shear modulus $\mu$ and Poisson's ratio $\nu$.` },
          { sym: R`$b$`, short: 'Burgers magnitude', desc: R`Scalar length $\|\mathbf{b}\|$ of the lattice slip vector.` }
        ]
      },

      // 06. FCC {111}<110> Slip Systems
      {
        id: 'fcc-slip-systems',
        partId: 'part-1',
        layout: 'split',
        labId: 'burgers-circuit-lab',
        labOpts: { initialMode: 'fcc', lockMode: true },
        title: R`FCC $\{111\}$ Slip Systems`,
        plainTitle: 'FCC {111} Slip Systems',
        lectureBadges: ['I.3 · Thompson Tetrahedron'],
        overviewHint: '12 FCC Slip Systems',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">FCC Slip Multiplicity</div>
            <div>$$\begin{gathered} b = \frac{a_0}{\sqrt{2}} \\ 4\text{ planes} \times 3\text{ directions} = 12\text{ systems} \end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$b$</span> shortest Burgers length</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a_0$</span> cubic lattice constant</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\{111\}\langle 110\rangle$</span> close-packed planes &amp; directions</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Minimum-energy slip:</strong> because line energy scales with $b^2$, FCC slip favors close-packed $\{111\}$ planes and shortest $\frac{a_0}{2}\langle 110\rangle$ steps.</li>
            <li><strong>Twelve slip systems:</strong> four $\{111\}$ planes with three $\langle 110\rangle$ directions each grant FCC metals broad ductility, setting the stage for their elastic stress fields.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$a_0$`, short: 'Lattice parameter', desc: R`Cubic unit cell edge length defining the FCC slip vector magnitude $b = a_0/\sqrt{2}$.` },
          { sym: R`$b$`, short: 'Burgers magnitude', desc: R`Shortest lattice translation length along close-packed $\langle 110\rangle$ directions.` },
          { sym: R`$\{111\}, \langle 110\rangle$`, short: 'Slip family', desc: R`Miller indices of the four close-packed octahedral planes and three slip directions per plane.` }
        ]
      },

      // 07. Edge Dislocation Stress Field
      {
        id: 'edge-stress-field',
        partId: 'part-1',
        layout: 'split',
        labId: 'stress-field-lab',
        labOpts: { initialType: 'edge', lockType: true, initialA: 0.25, showProfile: false },
        title: 'Edge Stress Field',
        plainTitle: 'Edge Stress Field',
        lectureBadges: ['I.4 · Plane-Strain Volterra'],
        overviewHint: 'Plane-Strain Edge Stress',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Edge Glide Shear</div>
            <div>$$\sigma_{xy} = \frac{\mu b}{2\pi(1-\nu)}\frac{x(x^2 - y^2)}{r^4}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\sigma_{xy}$</span> glide shear stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu, \nu$</span> elastic moduli</span>
              <span class="eq-key-item"><span class="eq-key-sym">$b$</span> Burgers magnitude</span>
              <span class="eq-key-item"><span class="eq-key-sym">$x, y, r$</span> core coordinates ($r=\sqrt{x^2+y^2}$)</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Dilatational contrast:</strong> the extra half-plane compresses atoms above the glide plane and stretches those below, interacting strongly with solute atoms.</li>
            <li><strong>Long-range decay:</strong> stress falls slowly as $1/r$, coupling distant dislocations across the crystal in contrast to the purely shear screw field next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\sigma_{xy}$`, short: 'Edge glide shear', desc: R`Plane-strain shear stress component around a straight edge dislocation along $z$.` },
          { sym: R`$x, y, r$`, short: 'Core coordinates', desc: R`In-plane coordinates relative to the edge core with radial distance $r = \sqrt{x^2 + y^2}$.` },
          { sym: R`$b$`, short: 'Burgers magnitude', desc: R`Slip magnitude along $x$ setting the elastic stress amplitude.` },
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
        title: 'Screw Stress Field',
        plainTitle: 'Screw Stress Field',
        lectureBadges: ['I.5 · Anti-Plane Volterra'],
        overviewHint: 'Anti-Plane Screw Stress',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Anti-Plane Shear</div>
            <div>$$\sigma_{\theta z} = \frac{\mu b}{2\pi r}, \qquad \mathrm{tr}\,\boldsymbol{\sigma} = 0$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\sigma_{\theta z}$</span> anti-plane shear stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu, b$</span> shear modulus &amp; Burgers magnitude</span>
              <span class="eq-key-item"><span class="eq-key-sym">$r$</span> radial distance</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathrm{tr}\,\boldsymbol{\sigma}$</span> hydrostatic trace</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Pure shear symmetry:</strong> the helical ramp generates axisymmetric anti-plane shear with zero hydrostatic pressure ($\mathrm{tr}\,\boldsymbol{\sigma} = 0$).</li>
            <li><strong>Core singularity:</strong> both edge and screw Volterra fields diverge as $1/r$ at the core, motivating non-singular regularization on the next slide.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\sigma_{\theta z}$`, short: 'Screw shear stress', desc: R`Axisymmetric anti-plane shear field of a straight screw dislocation along $z$.` },
          { sym: R`$\mu, b, r$`, short: 'Modulus, step & radius', desc: R`Shear modulus $\mu$, Burgers magnitude $b$, and radial distance $r$ from the line.` },
          { sym: R`$\mathrm{tr}\,\boldsymbol{\sigma}$`, short: 'Stress trace', desc: R`Hydrostatic stress invariant that vanishes identically for an isotropic screw dislocation.` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$a$</span> core spreading width</span>
              <span class="eq-key-item"><span class="eq-key-sym">$r, r_a$</span> radial &amp; regularized distance</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\sigma_{\theta z}^{\mathrm{ns}}$</span> non-singular shear</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu, b$</span> shear modulus &amp; Burgers magnitude</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Finite core stress:</strong> spreading the Burgers vector over width $a$ removes the $1/r$ divergence while preserving self-consistent elasticity.</li>
            <li><strong>Exact far field:</strong> for $r \gg a$, the field recovers classical Volterra elasticity, while atomic core width sets lattice friction on the next slide.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$a, r_a$`, short: 'Core radius & distance', desc: R`Isotropic core spreading width $a$ and regularized radius $r_a = \sqrt{r^2 + a^2}$.` },
          { sym: R`$r$`, short: 'Radial distance', desc: R`Perpendicular distance from the dislocation center line.` },
          { sym: R`$\sigma_{\theta z}^{\mathrm{ns}}$`, short: 'Non-singular shear', desc: R`Regularized screw shear stress finite everywhere in Cai et al. (2006).` },
          { sym: R`$\mu, b$`, short: 'Modulus & slip step', desc: R`Shear modulus $\mu$ and Burgers vector magnitude $b$.` }
        ]
      },

      // 10. Peierls Core & Lattice Friction
      {
        id: 'peierls-core',
        partId: 'part-1',
        layout: 'split',
        labId: 'peierls-partial-lab',
        labOpts: { initialMode: 'pn', lockMode: true },
        title: 'Peierls Lattice Friction',
        plainTitle: 'Peierls Lattice Friction',
        lectureBadges: ['I.7 · Peierls-Nabarro Model'],
        overviewHint: 'Peierls-Nabarro Barrier',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Peierls Stress</div>
            <div>$$\begin{aligned} \phi(x) &= \frac{b}{\pi}\arctan\!\left(\frac{x}{w}\right) + \frac{b}{2}, \;\; w = \frac{d}{2(1-\nu)} \\ \tau_P &\approx \frac{2\mu}{1-\nu}\exp\!\left(-\frac{2\pi w}{b}\right) \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\phi(x)$</span> slip disregistry at $x$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$w, d$</span> core half-width &amp; plane spacing</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\tau_P$</span> Peierls friction stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu, \nu, b$</span> moduli &amp; Burgers magnitude</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Exponential sensitivity:</strong> wide FCC cores spread slip across many atomic rows and glide with minimal lattice resistance.</li>
            <li><strong>Core splitting:</strong> narrow BCC screw cores face high $\tau_P$, while FCC cores lower energy further by splitting into Shockley partials next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\phi(x), x$`, short: 'Slip disregistry', desc: R`Relative slip displacement across the glide plane as a function of core coordinate $x$.` },
          { sym: R`$w, d$`, short: 'Core width & spacing', desc: R`Peierls-Nabarro edge core half-width $w = d/[2(1-\nu)]$ and glide plane spacing $d$.` },
          { sym: R`$\tau_P$`, short: 'Peierls stress', desc: R`Intrinsic zero-Kelvin lattice resistance to rigid dislocation translation.` },
          { sym: R`$\mu, \nu, b$`, short: 'Moduli & slip step', desc: R`Shear modulus $\mu$, Poisson's ratio $\nu$, and Burgers vector magnitude $b$.` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$a_0, b_p$</span> lattice constant &amp; partial magnitude</span>
              <span class="eq-key-item"><span class="eq-key-sym">$d_{\mathrm{eq}}$</span> equilibrium ribbon width</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\gamma_{\mathrm{sf}}$</span> stacking fault energy</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\beta, \mu, \nu$</span> character angle &amp; moduli</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Energy reduction:</strong> dissociating a full FCC vector into two Shockley partials reduces elastic self-energy ($b^2 \to \frac{2}{3}b^2$).</li>
            <li><strong>Force balance:</strong> elastic repulsion pushes the partials apart until balanced by stacking fault tension $\gamma_{\mathrm{sf}}$, leading to the general force law next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$a_0, b_p$`, short: 'Lattice & partial step', desc: R`Cubic lattice constant $a_0$ and Shockley partial Burgers magnitude $b_p = b/\sqrt{3}$.` },
          { sym: R`$\gamma_{\mathrm{sf}}$`, short: 'Stacking fault energy', desc: R`Area energy penalty of the intrinsic FCC stacking fault ribbon.` },
          { sym: R`$d_{\mathrm{eq}}$`, short: 'Partial separation', desc: R`Equilibrium width separating two dissociated Shockley partials.` },
          { sym: R`$\beta$`, short: 'Full-line angle', desc: R`Character angle of the parent full dislocation ($\beta = 0^\circ$ screw, $90^\circ$ edge).` },
          { sym: R`$\mu, \nu$`, short: 'Elastic moduli', desc: R`Isotropic shear modulus $\mu$ and Poisson's ratio $\nu$.` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{f}_{\mathrm{PK}}$</span> force per unit length</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\sigma}$</span> local stress tensor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{b}, \boldsymbol{\xi}$</span> Burgers &amp; tangent vectors</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f_{\mathrm{glide}}, \tau_{\mathrm{rss}}$</span> glide force &amp; resolved shear</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Configurational drive:</strong> the stress tensor $\boldsymbol{\sigma}$ exerts a sideways force per unit length whenever line motion lowers total elastic energy.</li>
            <li><strong>Resolved glide:</strong> only shear resolved onto the slip plane ($\tau_{\mathrm{rss}}$) drives glide, which must overcome curvature restoring tension on the next slide.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{f}_{\mathrm{PK}}$`, short: 'Peach-Koehler force', desc: R`Configurational force per unit length $(\boldsymbol{\sigma}\cdot\mathbf{b})\times\boldsymbol{\xi}$.` },
          { sym: R`$\boldsymbol{\sigma}$`, short: 'Total stress tensor', desc: R`Sum of applied external stress and internal dislocation stress fields.` },
          { sym: R`$\mathbf{b}, b, \boldsymbol{\xi}$`, short: 'Line vectors', desc: R`Burgers vector $\mathbf{b}$ (magnitude $b$) and unit line tangent $\boldsymbol{\xi}$.` },
          { sym: R`$f_{\mathrm{glide}}, \tau_{\mathrm{rss}}$`, short: 'Glide force & shear', desc: R`In-plane glide force $\tau_{\mathrm{rss}} b$ driven by resolved shear stress $\tau_{\mathrm{rss}} = \mathbf{n}\cdot\boldsymbol{\sigma}\cdot\hat{\mathbf{b}}$.` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$f_{\mathrm{LT}}$</span> restoring force per length</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{T}(\theta)$</span> orientation line tension</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\kappa$</span> local curvature $1/R$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$E(\theta), \theta$</span> line energy &amp; character angle</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Curvature resistance:</strong> bowing a dislocation increases its line length, generating a restoring force proportional to local curvature $\kappa$.</li>
            <li><strong>Anisotropic stiffness:</strong> because $E''(\theta)$ is positive near $\theta = 0^\circ$, screw segments resist bowing much more strongly than edge segments.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$f_{\mathrm{LT}}$`, short: 'Line tension force', desc: R`Curvature restoring force per unit length $-\mathcal{T}\kappa$ pulling bowed lines straight.` },
          { sym: R`$\mathcal{T}(\theta)$`, short: 'Line tension', desc: R`Orientation-dependent curvature stiffness $E(\theta) + E''(\theta)$ resisting bowing.` },
          { sym: R`$\kappa$`, short: 'Local curvature', desc: R`Inverse bowing radius $1/R$ along a curved dislocation segment.` },
          { sym: R`$E(\theta), \theta$`, short: 'Energy & angle', desc: R`Character-dependent line energy $E(\theta)$ and angle $\theta$ between $\hat{\mathbf{b}}$ and $\hat{\boldsymbol{\xi}}$.` }
        ]
      },

      // 14. Pairwise Elastic Interaction
      {
        id: 'pair-interaction',
        partId: 'part-1',
        layout: 'split',
        labId: 'peach-koehler-lab',
        labOpts: { initialMode: 'pair', lockMode: true },
        title: 'Elastic Interactions',
        plainTitle: 'Elastic Interactions',
        lectureBadges: ['I.11 · Dipoles & Tilt Walls'],
        overviewHint: 'Dipoles & Tilt Walls',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Pair Glide Force</div>
            <div>$$f_x^{(12)} = b_2\,\sigma_{xy}^{(1)}(x, y)$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$f_x^{(12)}$</span> glide force on line 2 by line 1</span>
              <span class="eq-key-item"><span class="eq-key-sym">$b_2$</span> Burgers magnitude of line 2</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\sigma_{xy}^{(1)}$</span> shear field of line 1 at $(x, y)$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Angular attraction:</strong> substituting one dislocation's stress field into the Peach-Koehler law produces alternating octants of attraction and repulsion.</li>
            <li><strong>Equilibrium patterns:</strong> same-sign edges align into vertical tilt walls and opposite edges lock at $45^\circ$, completing Part I before turning to motion kinetics.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$f_x^{(12)}$`, short: 'Pair glide force', desc: R`Glide force per unit length exerted on dislocation 2 by dislocation 1.` },
          { sym: R`$b_2$`, short: 'Target Burgers step', desc: R`Signed Burgers magnitude of dislocation 2 experiencing the field of dislocation 1.` },
          { sym: R`$\sigma_{xy}^{(1)}(x, y)$`, short: 'Partner shear field', desc: R`Plane-strain glide shear generated by dislocation 1 at relative offset $(x, y)$.` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$v_{\mathrm{FCC}}$</span> glide velocity</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\tau, b$</span> resolved shear &amp; Burgers step</span>
              <span class="eq-key-item"><span class="eq-key-sym">$B(T)$</span> phonon drag at temperature $T$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$c_s$</span> shear wave speed</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Overdamped glide:</strong> negligible effective mass means velocity responds almost instantaneously to the Peach-Koehler force $\tau b$.</li>
            <li><strong>Thermal drag:</strong> lattice vibrations increase drag linearly ($B \propto T$) up to the shear wave limit $c_s$, whereas BCC screws require thermal activation next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$v_{\mathrm{FCC}}$`, short: 'FCC glide velocity', desc: R`Overdamped dislocation glide speed proportional to resolved shear stress in FCC metals.` },
          { sym: R`$\tau, b$`, short: 'Shear & Burgers step', desc: R`Resolved shear stress $\tau$ and Burgers vector magnitude $b$ driving glide.` },
          { sym: R`$B(T), T$`, short: 'Phonon drag & temp.', desc: R`Viscous phonon drag coefficient (Pa·s) scaling linearly with absolute temperature $T$.` },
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$v_{\mathrm{BCC}}, v_0$</span> screw speed &amp; prefactor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta G, \Delta G_0$</span> stress-dependent &amp; zero-stress barrier</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\tau, \tau_P$</span> shear &amp; Peierls stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k_B T, p, q$</span> thermal energy &amp; shape exponents</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Thermally assisted glide:</strong> narrow BCC screw cores advance across Peierls valleys by nucleating thermal kink pairs over barrier $\Delta G(\tau)$.</li>
            <li><strong>Rate-limiting screws:</strong> mobile edges glide rapidly away and leave long straight screw segments, raising the question of how lines multiply next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$v_{\mathrm{BCC}}, v_0$`, short: 'BCC velocity & scale', desc: R`Thermally activated BCC screw velocity and characteristic attempt velocity prefactor $v_0$.` },
          { sym: R`$\Delta G(\tau), \Delta G_0$`, short: 'Kink-pair enthalpy', desc: R`Stress-dependent activation enthalpy and zero-stress kink-pair formation barrier $\Delta G_0$.` },
          { sym: R`$\tau, \tau_P$`, short: 'Applied & Peierls stress', desc: R`Resolved shear stress $\tau$ normalized by zero-Kelvin Peierls lattice barrier $\tau_P$.` },
          { sym: R`$k_B T$`, short: 'Thermal energy', desc: R`Boltzmann constant $k_B$ times absolute temperature $T$ governing Arrhenius escape rates.` },
          { sym: R`$p, q$`, short: 'Barrier exponents', desc: R`Peierls potential shape exponents (typically $p \approx 0.5\text{--}0.8$, $q \approx 1.2\text{--}1.5$).` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$R$</span> equilibrium arc radius</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{T}, \mu$</span> line tension &amp; shear modulus</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\tau, \tau_c$</span> applied &amp; critical shear</span>
              <span class="eq-key-item"><span class="eq-key-sym">$b, L$</span> Burgers step &amp; pinned span</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Critical bow-out:</strong> once resolved shear exceeds $\tau_c = 2\mathcal{T}/(bL)$, a pinned segment bows past the semicircular instability ($R = L/2$).</li>
            <li><strong>Cyclic emission:</strong> the expanding arms self-annihilate behind the pins to release a closed loop and regenerate the source, a balance that also governs obstacle bypass next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$R$`, short: 'Bowing radius', desc: R`Equilibrium arc radius $\mathcal{T}/(\tau b)$ balancing resolved shear against line tension.` },
          { sym: R`$\mathcal{T}, \mu$`, short: 'Tension & modulus', desc: R`Line tension $\mathcal{T} \approx \frac{1}{2}\mu b^2$ and isotropic shear modulus $\mu$.` },
          { sym: R`$\tau, \tau_c$`, short: 'Applied & critical stress', desc: R`Applied shear stress $\tau$ and activation threshold $\tau_c = 2\mathcal{T}/(bL)$ triggering loop emission.` },
          { sym: R`$b, L$`, short: 'Burgers & span length', desc: R`Burgers magnitude $b$ and pinning separation $L$ anchoring the Frank-Read segment.` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta\tau_{\mathrm{Or}}$</span> Orowan bypass stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu, b$</span> shear modulus &amp; Burgers step</span>
              <span class="eq-key-item"><span class="eq-key-sym">$L, D$</span> particle spacing &amp; diameter</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Clear-gap bowing:</strong> unshearable precipitates force gliding lines to bow through surface-to-surface spacing $L - D$ with the same semicircular threshold.</li>
            <li><strong>Residual Orowan loops:</strong> each bypass deposits a closed shear loop around the particle, shrinking the effective gap before we examine dislocation-dislocation trapping next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\Delta\tau_{\mathrm{Or}}$`, short: 'Orowan stress', desc: R`Strengthening increment $\mu b/(L - D)$ required to bow past unshearable particles.` },
          { sym: R`$\mu, b$`, short: 'Modulus & slip step', desc: R`Isotropic shear modulus $\mu$ and Burgers vector magnitude $b$.` },
          { sym: R`$L, D$`, short: 'Spacing & diameter', desc: R`Center-to-center precipitate spacing $L$ and particle diameter $D$ on the glide plane.` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\tau_{\mathrm{pass}}$</span> critical passing stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu, \nu$</span> elastic moduli</span>
              <span class="eq-key-item"><span class="eq-key-sym">$b$</span> Burgers magnitude</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h$</span> slip-plane separation</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Parallel trapping:</strong> opposite-sign edges on nearby planes lock into a stable $45^\circ$ dipole whenever applied shear remains below $\tau_{\mathrm{pass}}$.</li>
            <li><strong>Height scaling:</strong> closer planes raise the escape barrier as $1/h$, while lines meeting on intersecting planes react into forest junctions next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\tau_{\mathrm{pass}}$`, short: 'Passing stress', desc: R`Minimum resolved shear stress $\mu b/[8\pi(1-\nu)h]$ needed to separate an edge dipole.` },
          { sym: R`$\mu, \nu, b$`, short: 'Moduli & slip step', desc: R`Shear modulus $\mu$, Poisson's ratio $\nu$, and Burgers magnitude $b$.` },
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{b}_1, \mathbf{b}_2$</span> reacting Burgers vectors</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{b}_3$</span> resultant junction vector</span>
              <span class="eq-key-item"><span class="eq-key-sym">$b_1, b_2, b_3$</span> Burgers magnitudes</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Energetic zipping:</strong> intersecting forest lines combine along their plane intersection whenever $b_3^2 \lt b_1^2 + b_2^2$ lowers elastic self-energy.</li>
            <li><strong>Forest strengthening:</strong> sessile locks such as Lomer-Cottrell junctions anchor the network until stress unzips them or lines escape out of plane next.</li>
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
          { sym: R`$\mathbf{b}_1, \mathbf{b}_2$`, short: 'Parent Burgers vectors', desc: R`Burgers vectors (magnitudes $b_1, b_2$) of two intersecting slip dislocations.` },
          { sym: R`$\mathbf{b}_3, b_3$`, short: 'Junction Burgers vector', desc: R`Conserved sum $\mathbf{b}_1 + \mathbf{b}_2$ (magnitude $b_3$) formed along the zipped junction.` },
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\nu_{\mathrm{cs}}, \nu_0$</span> cross-slip &amp; attempt rates</span>
              <span class="eq-key-item"><span class="eq-key-sym">$L, L_0$</span> segment &amp; reference lengths</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta H_{\mathrm{cs}}$</span> constriction enthalpy</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\gamma_{\mathrm{sf}}, \tau_E, \tau_{\mathrm{cs}}, k_B T$</span> SFE, stresses &amp; thermal energy</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Conservative plane transfer:</strong> screw segments constrict their dissociated partials to transfer onto an intersecting $\{111\}$ plane.</li>
            <li><strong>Dynamic recovery:</strong> cross-slip lets screws bypass pile-ups and annihilate opposite lines, while edges require diffusive vacancy climb next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\nu_{\mathrm{cs}}, \nu_0$`, short: 'Cross-slip & attempt rate', desc: R`Probabilistic rate of screw plane switching and reference attempt frequency $\nu_0$.` },
          { sym: R`$L, L_0$`, short: 'Segment & ref. length', desc: R`Active screw segment length $L$ normalized by reference length $L_0$.` },
          { sym: R`$\Delta H_{\mathrm{cs}}, \gamma_{\mathrm{sf}}$`, short: 'Barrier & fault energy', desc: R`Friedel-Escaig activation enthalpy governed by stacking fault energy $\gamma_{\mathrm{sf}}$.` },
          { sym: R`$\tau_E, \tau_{\mathrm{cs}}$`, short: 'Escaig & glide stress', desc: R`Primary-plane Escaig stress tuning $d_{\mathrm{eq}}$ and resolved shear on the cross-slip plane.` },
          { sym: R`$k_B T$`, short: 'Thermal energy', desc: R`Boltzmann constant times absolute temperature controlling thermal activation.` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta\mu$</span> vacancy chemical potential</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k_B T$</span> thermal energy</span>
              <span class="eq-key-item"><span class="eq-key-sym">$c_v, c_v^{\mathrm{eq}}$</span> local &amp; equilibrium vacancies</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f_c, \Omega, b$</span> climb force, atomic vol. &amp; slip step</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Non-conservative motion:</strong> absorbing or emitting lattice vacancies shifts the extra half-plane normal to the glide plane.</li>
            <li><strong>High-temperature creep:</strong> vacancy diffusion unlocks pinned dipoles at elevated temperature, concluding Part II before we discretize 3D networks in Part III.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\Delta\mu$`, short: 'Chemical potential', desc: R`Combined osmotic and mechanical driving force per vacancy exchanged at an edge core.` },
          { sym: R`$k_B T$`, short: 'Thermal energy', desc: R`Boltzmann constant times absolute temperature $T$.` },
          { sym: R`$c_v / c_v^{\mathrm{eq}}$`, short: 'Vacancy supersaturation', desc: R`Ratio of local vacancy concentration to thermal equilibrium concentration.` },
          { sym: R`$f_c, \Omega, b$`, short: 'Climb force, vol. & step', desc: R`Normal Peach-Koehler climb force $-\sigma_n b$, atomic volume $\Omega$, and Burgers magnitude $b$.` }
        ]
      },

      // 23. Nodal Forces & Kirchhoff Law
      {
        id: 'nodal-kirchhoff',
        partId: 'part-3',
        layout: 'split',
        labId: 'ddd-mesh-lab',
        labOpts: { initialMode: 'triple', lockMode: true },
        title: 'Nodal Forces',
        plainTitle: 'Nodal Forces',
        lectureBadges: ['III.1 · Parametric Line Mesh'],
        overviewHint: 'Nodal Force & Kirchhoff',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Nodal Force &amp; Kirchhoff</div>
            <div>$$\begin{aligned} \mathbf{F}_i &= \sum_{e\ni i}\int_e N_i(s)\,\mathbf{f}_{\mathrm{PK}}\,\mathrm{d}s \\ \sum_{e\ni i}\mathbf{b}_e &= \mathbf{0} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{F}_i$</span> force at node $i$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$e \ni i$</span> segments incident on node $i$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$N_i(s), s$</span> linear shape weight &amp; arc coordinate</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{f}_{\mathrm{PK}}, \mathbf{b}_e$</span> PK force &amp; segment Burgers vector</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Segment discretization:</strong> curved dislocation lines become piecewise-linear segments whose distributed Peach-Koehler forces project onto discrete nodes.</li>
            <li><strong>Burgers conservation:</strong> outgoing Burgers vectors sum to zero at every node, while segment stretching requires adaptive remeshing on the next slide.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{F}_i, i$`, short: 'Nodal force & index', desc: R`Lumped configurational force at discretization node $i$ summed over attached segments $e \ni i$.` },
          { sym: R`$N_i(s), s$`, short: 'Shape weight & arc', desc: R`Linear parametric shape function projecting distributed force along segment arc coordinate $s$.` },
          { sym: R`$\mathbf{f}_{\mathrm{PK}}$`, short: 'Peach-Koehler force', desc: R`Distributed configurational force per unit length integrated along each segment $e$.` },
          { sym: R`$\sum_{e\ni i}\mathbf{b}_e = \mathbf{0}$`, short: 'Kirchhoff law', desc: R`Exact zero-sum conservation of outgoing segment Burgers vectors $\mathbf{b}_e$ at every node.` }
        ]
      },

      // 24. Adaptive Segment Remeshing
      {
        id: 'adaptive-remeshing',
        partId: 'part-3',
        layout: 'split',
        labId: 'ddd-mesh-lab',
        labOpts: { initialMode: 'loop', lockMode: true },
        title: 'Adaptive Remeshing',
        plainTitle: 'Adaptive Remeshing',
        lectureBadges: ['III.2 · Refinement & Coarsening'],
        overviewHint: 'Segment Length Bounds',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Segment Bounds</div>
            <div>$$\ell_{\min} \le \ell_e \le \ell_{\max}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\ell_e$</span> length of segment $e$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\ell_{\min}$</span> coarsening threshold</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\ell_{\max}$</span> bisection threshold</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Curvature refinement:</strong> segments longer than $\ell_{\max}$ are bisected so bowing arcs and junction arms stay geometrically accurate.</li>
            <li><strong>Flat coarsening:</strong> short collinear links below $\ell_{\min}$ are merged to prevent tiny time steps, leaving fast stress evaluation as the next bottleneck.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\ell_e, e$`, short: 'Segment length & index', desc: R`Euclidean length of discrete straight dislocation segment $e$.` },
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
        title: 'Fast Multipole Method',
        plainTitle: 'Fast Multipole Method',
        lectureBadges: ['III.3 · Octree Near/Far Split'],
        overviewHint: 'Octree Near/Far Split',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Near/Far Split</div>
            <div>$$\begin{aligned} \boldsymbol{\sigma}(\mathbf{x}) &= \boldsymbol{\sigma}^{\mathrm{ext}} + \sum_{\text{near}}\boldsymbol{\sigma}_j^{\mathrm{ns}} + \sum_{\text{far}}\boldsymbol{\sigma}_{\text{cell}}^{\mathrm{MP}} \\ \frac{s}{r} &\lt \theta_{\mathrm{MAC}} \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\sigma}(\mathbf{x}), \boldsymbol{\sigma}^{\mathrm{ext}}$</span> total &amp; applied stress at $\mathbf{x}$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\sigma}_j^{\mathrm{ns}}$</span> exact near segment $j$ stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\sigma}_{\text{cell}}^{\mathrm{MP}}$</span> far-cell multipole stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$s, r, \theta_{\mathrm{MAC}}$</span> cell size, distance &amp; acceptance ratio</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Near-field exactness:</strong> stresses from nearby segments are summed directly using analytical Cai non-singular kernels.</li>
            <li><strong>Far-field compression:</strong> well-separated octree cells ($s/r \lt \theta_{\mathrm{MAC}}$) are compressed into multipole expansions, transforming asymptotic cost on the next slide.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\sigma}(\mathbf{x}), \boldsymbol{\sigma}^{\mathrm{ext}}$`, short: 'Total & external stress', desc: R`Total local Cauchy stress at position $\mathbf{x}$ and externally applied stress tensor.` },
          { sym: R`$\boldsymbol{\sigma}_j^{\mathrm{ns}}$`, short: 'Near-field kernel', desc: R`Closed-form Cai (2006) non-singular stress generated by nearby segment $j$.` },
          { sym: R`$\boldsymbol{\sigma}_{\text{cell}}^{\mathrm{MP}}$`, short: 'Multipole stress', desc: R`Compressed far-field stress evaluated from octree cell multipole moments.` },
          { sym: R`$s, r, \theta_{\mathrm{MAC}}$`, short: 'Cell size, distance & MAC', desc: R`Octree box width $s$, cell-to-target distance $r$, and acceptance threshold $\theta_{\mathrm{MAC}}$.` }
        ]
      },

      // 26. Scaling: Direct, FMM & FFT
      {
        id: 'stress-scaling-fft',
        partId: 'part-3',
        layout: 'split',
        labId: 'fmm-stress-lab',
        labOpts: { initialView: 'scaling' },
        title: 'Direct, FMM &amp; FFT',
        plainTitle: 'Direct, FMM & FFT',
        lectureBadges: ['III.4 · Asymptotic Complexity'],
        overviewHint: 'O(N²), FMM O(N), FFT',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Solver Complexity</div>
            <div>$$\begin{aligned} \text{Direct: } &\mathcal{O}(N^2) \;\to\; \text{FMM: }\mathcal{O}(N) \\ \text{FFT: } &\mathcal{O}(M\log M) \;\text{ via }\;\hat{\boldsymbol{\Gamma}}(\mathbf{k}) \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$N$</span> dislocation segment count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$M$</span> 3D FFT voxel count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\hat{\boldsymbol{\Gamma}}(\mathbf{k})$</span> spectral Green operator at wavevector $\mathbf{k}$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Linear network scaling:</strong> direct pairwise summation scales as $\mathcal{O}(N^2)$ and stalls at large $N$, whereas FMM reduces force assembly to $\mathcal{O}(N)$.</li>
            <li><strong>Spectral alternative:</strong> periodic cells can also evaluate smooth internal stress in $\mathcal{O}(M\log M)$ via FFT before advancing nodal positions in time next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$N, M$`, short: 'Segments & voxels', desc: R`Total dislocation segments $N$ (FMM) and 3D periodic FFT grid voxels $M$.` },
          { sym: R`$\hat{\boldsymbol{\Gamma}}(\mathbf{k}), \mathbf{k}$`, short: 'Green operator & wavevector', desc: R`Fourier-space Eshelby-Green operator at wavevector $\mathbf{k}$ solving periodic equilibrium via FFT.` },
          { sym: R`$\mathcal{O}(\cdot)$`, short: 'Asymptotic scaling', desc: R`Leading-order computational operation count as network or grid size grows.` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{r}_i^n, \mathbf{v}_i^n$</span> position &amp; velocity of node $i$ at step $n$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta t$</span> integration time step</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Short-range stiffness:</strong> steep $1/r$ interactions cause explicit forward Euler steps to overshoot and oscillate violently.</li>
            <li><strong>Trapezoidal stability:</strong> averaging start and end velocities (approximated via subcycled Heun in the lab) damps oscillations before handling segment collisions next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{r}_i^n, \mathbf{v}_i^n$`, short: 'Nodal state', desc: R`Position and overdamped velocity of node $i$ at discrete time level $n$.` },
          { sym: R`$i, n$`, short: 'Node & step indices', desc: R`Index $i$ labeling each discretization node and index $n$ labeling the time step.` },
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
        title: 'Network Collisions',
        plainTitle: 'Network Collisions',
        lectureBadges: ['III.6 · Live 2D DDD Ensemble'],
        overviewHint: 'Live 2D DDD Ensemble',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Step Control</div>
            <div>$$\Delta t \le \min\!\left(\frac{\Delta r_{\max}}{v_{\max}},\; \Delta t_{\mathrm{coll}}\right)$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta t$</span> adaptive time step</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta r_{\max}, v_{\max}$</span> displacement cap &amp; peak speed</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta t_{\mathrm{coll}}$</span> collision step ceiling</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Topological reactions:</strong> segments approaching within capture radius $r_{\mathrm{ann}}$ merge to zip junctions or annihilate opposite pairs.</li>
            <li><strong>Node splitting:</strong> multi-arm nodes split back apart whenever dissociation lowers energy, completing bulk dynamics before adding finite crystal boundaries next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\Delta t$`, short: 'Adaptive time step', desc: R`Largest step satisfying both accuracy and collision-detection limits.` },
          { sym: R`$\Delta r_{\max}, v_{\max}$`, short: 'Step cap & max speed', desc: R`Maximum allowed nodal displacement per step and peak instantaneous nodal speed.` },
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$f_{\mathrm{img}}^{\mathrm{screw}}, f_{\mathrm{img}}^{\mathrm{edge}}$</span> surface image force per length</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu, \nu, b$</span> moduli &amp; Burgers magnitude</span>
              <span class="eq-key-item"><span class="eq-key-sym">$d$</span> distance to free surface</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Traction-free pull:</strong> enforcing zero surface traction acts like an opposite image dislocation at $-d$ pulling lines outward.</li>
            <li><strong>Dislocation starvation:</strong> sub-micron pillars lose mobile lines to free surfaces, motivating general boundary coupling with FEM on the next slide.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$f_{\mathrm{img}}^{\mathrm{screw}}, f_{\mathrm{img}}^{\mathrm{edge}}$`, short: 'Image forces', desc: R`Attractive configurational force per unit length pulling a screw or edge dislocation toward a free surface.` },
          { sym: R`$\mu, \nu, b$`, short: 'Moduli & slip step', desc: R`Shear modulus $\mu$, Poisson's ratio $\nu$, and Burgers magnitude $b$.` },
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
        title: 'DDD-FEM Coupling',
        plainTitle: 'DDD-FEM Coupling',
        lectureBadges: ['III.8 · Superposition Principle'],
        overviewHint: 'Modulus Contrast & DDD-FEM',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">DDD-FEM Superposition</div>
            <div>$$\boldsymbol{\sigma} = \boldsymbol{\sigma}^{\infty} + \hat{\boldsymbol{\sigma}}^{\mathrm{FEM}}, \quad K_\mu = \frac{\mu_2 - \mu_1}{\mu_2 + \mu_1}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\sigma}, \boldsymbol{\sigma}^{\infty}$</span> finite-body &amp; infinite-medium stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\hat{\boldsymbol{\sigma}}^{\mathrm{FEM}}$</span> FEM boundary correction</span>
              <span class="eq-key-item"><span class="eq-key-sym">$K_\mu$</span> modulus contrast factor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu_1, \mu_2$</span> crystal &amp; coating shear moduli</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Boundary superposition:</strong> adding a smooth finite-element correction $\hat{\boldsymbol{\sigma}}^{\mathrm{FEM}}$ enforces exact tractions on arbitrary 3D geometries.</li>
            <li><strong>Interface contrast:</strong> stiffer coatings ($K_\mu \gt 0$) repel dislocations while compliant layers attract them, completing the Part III solver before extracting collective laws in Part IV.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\sigma}, \boldsymbol{\sigma}^{\infty}$`, short: 'Total & infinite stress', desc: R`Finite-body stress field $\boldsymbol{\sigma}$ decomposed from infinite-medium dislocation stress $\boldsymbol{\sigma}^{\infty}$.` },
          { sym: R`$\hat{\boldsymbol{\sigma}}^{\mathrm{FEM}}$`, short: 'FEM correction stress', desc: R`Smooth finite-element image field enforcing prescribed boundary tractions on $\partial\Omega$.` },
          { sym: R`$K_\mu, \mu_1, \mu_2$`, short: 'Modulus contrast', desc: R`Dimensionless screw reflection factor $(\mu_2 - \mu_1)/(\mu_2 + \mu_1)$ across crystal ($\mu_1$) and coating ($\mu_2$).` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\tau_f, \alpha$</span> forest strength &amp; junction factor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu, b$</span> shear modulus &amp; Burgers step</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\rho, \rho_m$</span> total &amp; mobile line density</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\dot{\gamma}_p, \bar{v}$</span> plastic shear rate &amp; mean speed</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Forest hardening:</strong> as total dislocation density $\rho$ rises, mean obstacle spacing shrinks as $1/\sqrt{\rho}$ and raises flow stress proportionally.</li>
            <li><strong>Kinematic slip rate:</strong> Orowan's relation links macroscopic shear rate $\dot{\gamma}_p$ to mobile density $\rho_m$ and average speed $\bar{v}$, requiring an evolution law for $\rho(\gamma)$ next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\tau_f, \alpha$`, short: 'Taylor strength & factor', desc: R`Forest flow stress $\alpha\mu b\sqrt{\rho}$ with dimensionless junction strength factor $\alpha$.` },
          { sym: R`$\mu, b$`, short: 'Modulus & slip step', desc: R`Isotropic shear modulus $\mu$ and Burgers vector magnitude $b$.` },
          { sym: R`$\rho, \rho_m$`, short: 'Dislocation density', desc: R`Total and mobile dislocation line length per unit crystal volume ($\mathrm{m}^{-2}$).` },
          { sym: R`$\dot{\gamma}_p, \bar{v}$`, short: 'Slip rate & velocity', desc: R`Macroscopic plastic shear strain rate $\rho_m b \bar{v}$ and mean glide velocity $\bar{v}$.` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\rho, \gamma$</span> dislocation density &amp; shear strain</span>
              <span class="eq-key-item"><span class="eq-key-sym">$k_1, k_2$</span> storage &amp; dynamic recovery rates</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\tau_{\mathrm{sat}}, \tau_0$</span> saturation &amp; lattice friction stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\alpha, \mu, b$</span> Taylor factor, modulus &amp; slip step</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Athermal storage:</strong> forest intersections store new line length at rate $k_1\sqrt{\rho}$, producing Stage II linear hardening.</li>
            <li><strong>Dynamic recovery:</strong> cross-slip annihilation ($-k_2\rho$) balances storage at $\tau_{\mathrm{sat}}$, while deeper DDD analysis reveals full link-length statistics next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\rho, \gamma$`, short: 'Density & shear strain', desc: R`Total dislocation line density $\rho$ evolving with macroscopic plastic shear strain $\gamma$.` },
          { sym: R`$k_1, k_2$`, short: 'Storage & recovery', desc: R`Athermal forest storage rate $k_1$ and thermally activated dynamic recovery rate $k_2$.` },
          { sym: R`$\tau_{\mathrm{sat}}, \tau_0$`, short: 'Saturation & base stress', desc: R`Steady-state saturation flow stress $\tau_{\mathrm{sat}}$ and baseline lattice friction stress $\tau_0$.` },
          { sym: R`$\alpha, \mu, b$`, short: 'Taylor parameters', desc: R`Dimensionless junction factor $\alpha$, shear modulus $\mu$, and Burgers magnitude $b$.` }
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
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$P_{\mathrm{in}}, P_{\mathrm{act}}$</span> inactive &amp; active link-length PDFs</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\ell$</span> pinned link length</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\lambda, \lambda_1, \lambda_2$</span> inverse characteristic lengths</span>
              <span class="eq-key-item"><span class="eq-key-sym">$w_1, w_2$</span> mixture weights ($w_1+w_2=1$)</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Inactive slip planes:</strong> random forest intersections yield a single-exponential length distribution $P_{\mathrm{in}}(\ell)$ governed by one scale $1/\lambda$.</li>
            <li><strong>Active slip planes:</strong> bowing mobile links split into short junction arms and long active sources (2026), before we upscale discrete lines into continuum tensors next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$P_{\mathrm{in}}(\ell), P_{\mathrm{act}}(\ell)$`, short: 'Link-length PDFs', desc: R`Probability densities of pinned segment lengths $\ell$ on inactive and active slip planes.` },
          { sym: R`$\ell$`, short: 'Link length', desc: R`Arc length separating consecutive pinning nodes along a dislocation network.` },
          { sym: R`$\lambda, \lambda_1, \lambda_2$`, short: 'Decay rates', desc: R`Inverse characteristic lengths of inactive links ($\lambda$), short junctions ($\lambda_1$), and long bowing arms ($\lambda_2$).` },
          { sym: R`$w_1, w_2$`, short: 'Mixture weights', desc: R`Normalized population weights ($w_1 + w_2 = 1$) blending short and long active link populations.` }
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
            <div>$$\begin{aligned} \boldsymbol{\alpha} &= \nabla\times\boldsymbol{\beta}^p, \qquad \nabla\cdot\boldsymbol{\alpha} = \mathbf{0} \\ \boldsymbol{\alpha}(\mathbf{x}) &= \sum_s \int_{C_s} \boldsymbol{\xi}_s\otimes\mathbf{b}_s\,\delta(\mathbf{x}-\mathbf{x}_s)\,\mathrm{d}s \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\alpha}$</span> Kröner-Nye density tensor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\beta}^p$</span> plastic distortion tensor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\xi}_s, \mathbf{b}_s$</span> tangent &amp; Burgers vector on curve $C_s$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\delta(\mathbf{x}-\mathbf{x}_s)$</span> 3D Dirac delta along arc $\mathrm{d}s$</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Continuum coarse-graining:</strong> smoothing discrete curves $C_s$ produces the tensor field $\boldsymbol{\alpha}$, capturing net Burgers vector flux across any surface.</li>
            <li><strong>Solenoidal closure:</strong> the divergence-free law $\nabla\cdot\boldsymbol{\alpha} = \mathbf{0}$ preserves loop closure in the continuum and exposes opposite-sign cancellation next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\alpha}$`, short: 'Kröner-Nye tensor', desc: R`Second-order dislocation density tensor $\nabla\times\boldsymbol{\beta}^p$ measuring net Burgers flux per unit area.` },
          { sym: R`$\boldsymbol{\beta}^p$`, short: 'Plastic distortion', desc: R`Incompatible plastic displacement gradient whose curl defines local dislocation density.` },
          { sym: R`$\boldsymbol{\xi}_s, \mathbf{b}_s, C_s$`, short: 'Discrete line geometry', desc: R`Unit tangent $\boldsymbol{\xi}_s$, Burgers vector $\mathbf{b}_s$, and curve $C_s$ parameterized by arc length $\mathrm{d}s$.` },
          { sym: R`$\delta(\mathbf{x}-\mathbf{x}_s)$`, short: 'Dirac delta', desc: R`Three-dimensional Dirac distribution localizing line $C_s$ at position $\mathbf{x}_s$ relative to field point $\mathbf{x}$.` }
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
            <div>$$\begin{aligned} \rho_{\mathrm{tot}} &= \rho_{\mathrm{SSD}} + \rho_{\mathrm{GND}} \\ \frac{\partial\boldsymbol{\alpha}}{\partial t} &= \nabla\times(\mathbf{v}\times\boldsymbol{\alpha}) \end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\rho_{\mathrm{tot}}$</span> total dislocation density</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\rho_{\mathrm{SSD}}, \rho_{\mathrm{GND}}$</span> statistically stored &amp; geometrically necessary density</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\alpha}, \mathbf{v}, t$</span> Nye tensor, glide velocity &amp; time</span>
            </div>
          </div>
          <ul class="point-list">
            <li><strong>Cancellation split:</strong> opposite-sign pairs cancel in $\boldsymbol{\alpha}$ and contribute to $\rho_{\mathrm{SSD}}$, whereas net excess curvature lines form $\rho_{\mathrm{GND}}$.</li>
            <li><strong>Curl advection:</strong> evolving $\boldsymbol{\alpha}$ by $\nabla\times(\mathbf{v}\times\boldsymbol{\alpha})$ preserves $\nabla\cdot\boldsymbol{\alpha} = \mathbf{0}$ identically, linking directly to the full multiscale pipeline next.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\rho_{\mathrm{tot}}$`, short: 'Total density', desc: R`Sum of statistically stored and geometrically necessary dislocation line densities.` },
          { sym: R`$\rho_{\mathrm{GND}}$`, short: 'GND density', desc: R`Geometrically necessary dislocation density accommodating net lattice curvature.` },
          { sym: R`$\rho_{\mathrm{SSD}}$`, short: 'SSD density', desc: R`Statistically stored dislocation density whose signed Burgers vectors cancel upon coarse-graining.` },
          { sym: R`$\boldsymbol{\alpha}, \mathbf{v}, t$`, short: 'Nye tensor, velocity & time', desc: R`Kröner-Nye tensor $\boldsymbol{\alpha}$ advected in time $t$ by continuum glide velocity $\mathbf{v}$.` }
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
            <li data-workflow-step="0" tabindex="0"><strong>Atomistics (DFT/MD):</strong> calibrate elastic moduli $\mathbb{C}$, core width $a$, stacking fault energy, and mobility.</li>
            <li data-workflow-step="1" tabindex="0"><strong>Network initialization:</strong> seed closed Frank-Read networks obeying Kirchhoff conservation at every node.</li>
            <li data-workflow-step="2" tabindex="0"><strong>Force assembly:</strong> combine applied, near-field Cai, far-field FMM, and FEM boundary stresses into $\mathbf{F}_i$.</li>
            <li data-workflow-step="3" tabindex="0"><strong>Time &amp; topology:</strong> integrate nodal motion, remesh segments, and execute junction and cross-slip reactions.</li>
            <li data-workflow-step="4" tabindex="0"><strong>Microstructural observables:</strong> extract flow curves $\tau(\gamma)$, density evolution, link PDFs, and Nye fields $\boldsymbol{\alpha}$.</li>
            <li data-workflow-step="5" tabindex="0"><strong>Continuum upscaling:</strong> calibrate crystal plasticity finite-element (CPFEM) constitutive laws for engineering parts.</li>
          </ol>
        `,
        symbols: [
          { sym: R`$\mathbb{C}, a$`, short: 'Atomistic inputs', desc: R`Ab initio elastic stiffness tensor $\mathbb{C}$ and core regularization width $a$ calibrated from DFT and MD.` },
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
        title: 'References',
        plainTitle: 'References',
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
