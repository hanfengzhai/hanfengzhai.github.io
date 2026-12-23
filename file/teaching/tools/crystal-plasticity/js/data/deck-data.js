(function () {
  'use strict';

  const R = String.raw;
  const CPDECK = (window.CPDECK = window.CPDECK || {});

  CPDECK.DECK_DATA = {
    meta: {
      title: 'Crystal Plasticity',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      term: 'Interactive Studio',
      links: [
        { label: 'Notes Page', url: 'https://hanfengzhai.com/note' },
        { label: 'Elasticity Notes', url: 'https://hanfengzhai.com/file/teaching/notes/elasticity_notes.pdf' },
        { label: 'Defects Notes', url: 'https://hanfengzhai.com/file/teaching/notes/defects_notes.pdf' },
        { label: 'Nonlinear FEA', url: 'https://hanfengzhai.com/file/teaching/notes/NonlinFEA_note.pdf' }
      ]
    },

    parts: {
      intro: { label: 'The Problem', shortLabel: 'Problem' },
      'part-1': { label: 'Part I · Describing Crystal Slip', shortLabel: 'Part I · Slip' },
      'part-2': { label: 'Part II · Modeling Hardening & Lattice Physics', shortLabel: 'Part II · Hardening' },
      'part-3': { label: 'Part III · Solving Grains to Parts', shortLabel: 'Part III · Solvers' },
      synthesis: { label: 'Solving Your Problem', shortLabel: 'Selection' }
    },

    slides: [
      // 01. Hero
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-polycrystal',
        title: 'Crystal Plasticity',
        plainTitle: 'Crystal Plasticity',
        subtitle: 'Predicting how atomic slip inside metal crystals adds up to polycrystal yield, hardening, and texture.',
        overviewHint: 'Title & Live Polycrystal',
        symbols: []
      },

      // 02. The problem: predicting polycrystal plasticity
      {
        id: 'landscape',
        partId: 'intro',
        layout: 'flow',
        labId: 'model-landscape',
        title: 'Predicting crystal yield',
        plainTitle: 'Predicting crystal yield',
        lead: 'Given macroscopic loads on anisotropic grains, choose which physics tier captures yield, hardening, and texture.',
        overviewHint: 'The Polycrystal Prediction Problem',
        contentHtml: '',
        symbols: [
          { sym: R`$\mathbf{F}=\mathbf{F}^e\mathbf{F}^p$`, short: 'Multiplicative split', desc: R`Decomposes total deformation gradient into elastic lattice stretch and rotation $\mathbf{F}^e$ and plastic slip $\mathbf{F}^p$.` },
          { sym: R`$\tau^\alpha$`, short: 'Resolved shear stress', desc: R`Driving shear stress projected onto slip system $\alpha$ via the Schmid tensor $\mathbf{s}^\alpha \otimes \mathbf{m}^\alpha$.` },
          { sym: R`$\rho_S, \rho_G$`, short: 'SSD & GND densities', desc: R`Statistically stored ($\rho_S$) and geometrically necessary ($\rho_G$) dislocation densities.` },
          { sym: R`$\ell$`, short: 'Material length scale', desc: R`Intrinsic microstructural length governing size-dependent hardening in strain-gradient theories.` }
        ]
      },

      // 03. How we solve it: eight building blocks
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Eight building blocks',
        plainTitle: 'Eight building blocks',
        lead: 'To build and choose among these tiers, we assemble eight blocks from single-crystal slip to polycrystal solvers.',
        overviewHint: '8 Problem-Solving Tools',
        outlineItems: [
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Kinematics and slip',
            summary: R`Splitting stretch from slip and how planes start sliding.`,
            targetId: 'kinematics-split'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Flow kinetics',
            summary: R`Sharp yield corners vs. smooth viscoplastic power laws.`,
            targetId: 'rate-laws'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Phenomenological hardening',
            summary: R`Curve fits for how crystals grow stronger under slip.`,
            targetId: 'phenom-hardening'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Dislocation density',
            summary: R`How tangled dislocations multiply, block glide, and cancel out.`,
            targetId: 'taylor-passing'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'BCC, twinning, cyclic',
            summary: R`Tension-compression differences, mirror twins, and reverse yielding.`,
            targetId: 'bcc-non-schmid'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Strain gradients',
            summary: R`Why uneven bending makes smaller grains and micron parts stronger.`,
            targetId: 'gradient-gnd'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Homogenization and solvers',
            summary: R`Scaling from single grains to polycrystals via VPSC, FEM, and FFT.`,
            targetId: 'homogenization'
          },
          {
            partId: 'synthesis',
            partTag: 'Synthesis',
            title: 'Selection and references',
            summary: R`Six-step model checklist and classic papers.`,
            targetId: 'selector-workflow'
          }
        ],
        symbols: []
      },

      // 04. Multiplicative split
      {
        id: 'kinematics-split',
        partId: 'part-1',
        layout: 'split',
        labId: 'fp-fe-decomp',
        title: 'Multiplicative split',
        plainTitle: 'Multiplicative split',
        lectureBadges: ['Lee (1969) · Asaro (1983)'],
        overviewHint: 'F = Fe Fp Decomposition',
        contentHtml: R`
          <div class="eq-hero">
            <div class="eq-card-label">Multiplicative Kinematics</div>
            <div class="eq-math">$$\mathbf{F} = \mathbf{F}^e \mathbf{F}^p, \qquad \det\mathbf{F}^p = 1$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{F}$</span> total gradient</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{F}^p$</span> plastic slip</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{F}^e$</span> lattice stretch &amp; spin</span>
            </div>
          </div>
          <p class="slide-takeaway">Isochoric slip ($\mathbf{F}^p$) reshapes the crystal at fixed orientation, while elastic stretch and spin ($\mathbf{F}^e$) deform the lattice. Next, we express the rate of $\mathbf{F}^p$ across slip planes.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{F}$`, short: 'Deformation gradient', desc: R`Total continuum mapping from reference to deformed crystal configuration.` },
          { sym: R`$\mathbf{F}^p$`, short: 'Plastic deformation', desc: R`Isochoric dislocation slip gradient ($\det\mathbf{F}^p = 1$) at fixed lattice orientation.` },
          { sym: R`$\mathbf{F}^e$`, short: 'Elastic lattice map', desc: R`Elastic lattice stretch and rigid rotation carrying stress in the crystal.` }
        ]
      },

      // 05. Plastic velocity gradient
      {
        id: 'slip-velocity-grad',
        partId: 'part-1',
        layout: 'split',
        labId: 'slip-tensor-lab',
        title: 'Plastic velocity gradient',
        plainTitle: 'Plastic velocity gradient',
        lectureBadges: ['Asaro (1983)'],
        overviewHint: 'Slip Dyadic Tensor Sum',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Crystallographic Slip Sum</div>
            <div class="eq-math">$$\mathbf{L}^p = \dot{\mathbf{F}}^p(\mathbf{F}^p)^{-1} = \sum_{\alpha} \dot{\gamma}^\alpha \, \mathbf{s}^\alpha \otimes \mathbf{m}^\alpha$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{L}^p$</span> plastic velocity gradient</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\dot{\gamma}^\alpha$</span> slip rate</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{s}^\alpha, \mathbf{m}^\alpha$</span> direction &amp; normal</span>
            </div>
          </div>
          <p class="slide-takeaway">Total plastic flow sums simple shear across active slip systems $\alpha$, keeping volume constant because $\mathbf{s}^\alpha \cdot \mathbf{m}^\alpha = 0$. To decide which planes slide, we next resolve lattice stress onto each system.</p>
          <details class="math-drawer">
            <summary>Elastic Stiffness Law</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{E}^e = \frac{1}{2}\bigl((\mathbf{F}^e)^\top \mathbf{F}^e - \mathbf{I}\bigr), \qquad \mathbf{S} = \mathbb{C} : \mathbf{E}^e$$</div>
              <p>With second-order identity $\mathbf{I}$, Green-Lagrange lattice strain $\mathbf{E}^e$ drives 2nd Piola-Kirchhoff stress $\mathbf{S}$ through anisotropic elastic stiffness $\mathbb{C}$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\mathbf{L}^p$`, short: 'Plastic velocity gradient', desc: R`Rate of plastic flow $\dot{\mathbf{F}}^p(\mathbf{F}^p)^{-1}$ summed across all active slip systems.` },
          { sym: R`$\alpha$`, short: 'Slip system index', desc: R`Index enumerating the crystallographic slip systems (for example, 12 systems in FCC).` },
          { sym: R`$\dot{\gamma}^\alpha$`, short: 'Slip shear rate', desc: R`Crystallographic shear rate on slip system $\alpha$ in the intermediate lattice.` },
          { sym: R`$\mathbf{s}^\alpha, \mathbf{m}^\alpha$`, short: 'Slip direction & normal', desc: R`Orthogonal unit slip direction $\mathbf{s}^\alpha$ and plane normal $\mathbf{m}^\alpha$ ($\mathbf{s}^\alpha \cdot \mathbf{m}^\alpha = 0$).` },
          { sym: R`$\mathbf{E}^e, \mathbf{I}$`, short: 'Elastic strain & identity', desc: R`Green-Lagrange elastic lattice strain $\mathbf{E}^e$ and second-order identity tensor $\mathbf{I}$.` },
          { sym: R`$\mathbf{S}, \mathbb{C}$`, short: '2nd PK stress & stiffness', desc: R`Work-conjugate 2nd Piola-Kirchhoff stress $\mathbf{S}$ and fourth-order anisotropic elastic stiffness $\mathbb{C}$.` }
        ]
      },

      // 06. Schmid law & slip systems
      {
        id: 'schmid-law',
        partId: 'part-1',
        layout: 'split',
        labId: 'schmid-fcc-bcc',
        title: 'Schmid law &amp; slip systems',
        plainTitle: 'Schmid law & slip systems',
        lectureBadges: ['FCC · BCC · HCP'],
        overviewHint: 'Schmid Tensor & Slip Families',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Resolved Shear Stress</div>
            <div class="eq-math">$$\tau^\alpha = \mathbf{M} : (\mathbf{s}^\alpha \otimes \mathbf{m}^\alpha), \qquad \tau^\alpha_{\mathrm{uni}} = \sigma \cos\phi \cos\lambda$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{M}$</span> Mandel stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\tau^\alpha$</span> resolved shear</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\sigma, \phi, \lambda$</span> uniaxial load &amp; angles</span>
              <span class="eq-key-item"><span class="eq-key-sym">$g^\alpha$</span> threshold</span>
            </div>
          </div>
          <p class="slide-takeaway">A plane activates when its resolved shear $|\tau^\alpha|$ reaches slip resistance $g^\alpha$. Next, flow kinetics specify how fast each active system shears.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{M}$`, short: 'Mandel stress', desc: R`Intermediate-configuration stress $\mathbf{M} = (\mathbf{F}^e)^\top\mathbf{F}^e\mathbf{S}$ work-conjugate to $\mathbf{L}^p$.` },
          { sym: R`$\mathbf{P}^\alpha$`, short: 'Schmid tensor', desc: R`Dyadic slip-system projector $\mathbf{s}^\alpha \otimes \mathbf{m}^\alpha$ with $\operatorname{tr}\mathbf{P}^\alpha = 0$.` },
          { sym: R`$\tau^\alpha, \tau^\alpha_{\mathrm{uni}}$`, short: 'Resolved shear stress', desc: R`Shear stress driving glide on system $\alpha$, reducing to $\tau^\alpha_{\mathrm{uni}} = \sigma\cos\phi\cos\lambda$ under uniaxial tension.` },
          { sym: R`$\sigma, \phi, \lambda$`, short: 'Uniaxial stress & angles', desc: R`Applied uniaxial stress $\sigma$, angle $\phi$ to plane normal $\mathbf{m}^\alpha$, and angle $\lambda$ to slip direction $\mathbf{s}^\alpha$.` },
          { sym: R`$g^\alpha$`, short: 'Slip resistance (CRSS)', desc: R`Critical resolved shear stress threshold required to activate glide on system $\alpha$.` }
        ]
      },

      // 07. Rate-independent vs. viscoplastic flow
      {
        id: 'rate-laws',
        partId: 'part-1',
        layout: 'compare',
        labId: 'rate-indep-vs-visco',
        title: 'Rate &amp; viscoplastic flow',
        plainTitle: 'Rate & viscoplastic flow',
        lectureBadges: ['Hill-Rice vs. Asaro-Needleman'],
        overviewHint: 'Yield Vertices vs. Power Law',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Plastic Flow</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">$\mathbf{L}^p = \sum_{\alpha} \dot{\gamma}^\alpha \mathbf{P}^\alpha$</span>
            </div>
          </div>
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">Rate-Independent (Hill-Rice)</div>
              <div class="eq-math">$$|\tau^\alpha| \le g^\alpha,\quad (|\tau^\alpha| - g^\alpha)\dot{\gamma}^\alpha = 0$$</div>
              <p>Sharp yield corners allow multiple slip combinations to tie at vertices.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">Viscoplastic Power Law (Asaro-Needleman)</div>
              <div class="eq-math">$$\dot{\gamma}^\alpha = \dot{\gamma}_0 \left|\frac{\tau^\alpha}{g^\alpha}\right|^{1/m} \operatorname{sgn}(\tau^\alpha)$$</div>
              <p>Smooth rate regularization uniquely determines every slip rate and removes vertex ambiguity.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\mathbf{L}^p, \mathbf{P}^\alpha$`, short: 'Plastic rate & Schmid tensor', desc: R`Plastic velocity gradient $\mathbf{L}^p$ assembled from slip rates $\dot{\gamma}^\alpha$ and Schmid projectors $\mathbf{P}^\alpha = \mathbf{s}^\alpha \otimes \mathbf{m}^\alpha$.` },
          { sym: R`$\tau^\alpha, g^\alpha$`, short: 'Resolved shear & CRSS', desc: R`Driving shear stress $\tau^\alpha$ and current slip resistance $g^\alpha$ governing activation on system $\alpha$.` },
          { sym: R`$\dot{\gamma}^\alpha$`, short: 'Slip rate', desc: R`Signed crystallographic shear rate on slip system $\alpha$ (satisfying $\tau^\alpha \dot{\gamma}^\alpha \ge 0$).` },
          { sym: R`$\dot{\gamma}_0$`, short: 'Reference shear rate', desc: R`Material rate scale at $|\tau^\alpha| = g^\alpha$ in the viscoplastic power law.` },
          { sym: R`$m$`, short: 'Rate sensitivity', desc: R`Strain-rate sensitivity exponent ($m \approx 0.01\text{--}0.05$ for metals, with $m \to 0$ recovering rate-independent yield).` }
        ]
      },

      // 08. Phenomenological hardening
      {
        id: 'phenom-hardening',
        partId: 'part-2',
        layout: 'split',
        labId: 'hardening-laws-lab',
        title: 'Phenomenological hardening',
        plainTitle: 'Phenomenological hardening',
        lectureBadges: ['Voce-Kalidindi · PAN · Latent q'],
        overviewHint: 'Voce, PAN & Latent Matrix',
        contentHtml: R`
          <div class="content-tabs">
            <div class="content-tab-bar" role="tablist">
              <button type="button" class="content-tab-btn is-active" data-content-tab="voce" role="tab" aria-selected="true">Voce-Kalidindi</button>
              <button type="button" class="content-tab-btn" data-content-tab="pan" role="tab" aria-selected="false">PAN sech²</button>
              <button type="button" class="content-tab-btn" data-content-tab="latent" role="tab" aria-selected="false">Latent q</button>
            </div>
            <div class="content-tab-panel is-active" data-content-panel="voce">
              <div class="eq-hero is-compact">
                <div class="eq-card-label">Voce-Kalidindi Power Law</div>
                <div class="eq-math">$$\dot{g}^\alpha = \sum_{\beta} h_{\alpha\beta} |\dot{\gamma}^\beta|, \quad h_{\alpha\beta} = q_{\alpha\beta}\, h_0 \left|1 - \frac{g^\beta}{g_\infty}\right|^a \operatorname{sgn}\!\left(1 - \frac{g^\beta}{g_\infty}\right)$$</div>
                <div class="eq-key-strip">
                  <span class="eq-key-item"><span class="eq-key-sym">$h_0$</span> initial slope</span>
                  <span class="eq-key-item"><span class="eq-key-sym">$g_\infty$</span> saturation CRSS</span>
                  <span class="eq-key-item"><span class="eq-key-sym">$a$</span> Voce exponent</span>
                  <span class="eq-key-item"><span class="eq-key-sym">$q_{\alpha\beta}$</span> latent ratio</span>
                </div>
              </div>
            </div>
            <div class="content-tab-panel" data-content-panel="pan">
              <div class="eq-hero is-compact">
                <div class="eq-card-label">Peirce-Asaro-Needleman Law</div>
                <div class="eq-math">$$\dot{g}^\alpha = \sum_{\beta} h_{\alpha\beta} |\dot{\gamma}^\beta|, \quad h_{\alpha\beta} = q_{\alpha\beta}\, h_0 \operatorname{sech}^2\!\left(\frac{h_0 \Gamma}{g_\infty - g_0}\right)$$</div>
                <div class="eq-key-strip">
                  <span class="eq-key-item"><span class="eq-key-sym">$\Gamma$</span> cumulative shear</span>
                  <span class="eq-key-item"><span class="eq-key-sym">$g_0, g_\infty$</span> initial &amp; saturation</span>
                </div>
              </div>
            </div>
            <div class="content-tab-panel" data-content-panel="latent">
              <div class="eq-hero is-compact">
                <div class="eq-card-label">Self vs. Latent Interaction</div>
                <div class="eq-math">$$q_{\alpha\beta} = \begin{cases} 1.0 & \text{coplanar } (\mathbf{m}^\alpha \parallel \mathbf{m}^\beta) \\ q \in [1.0,\, 1.4] & \text{non-coplanar (latent)} \end{cases}$$</div>
                <div class="eq-key-strip">
                  <span class="eq-key-item"><span class="eq-key-sym">$q_{\alpha\beta}$</span> latent ratio</span>
                  <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{m}^\alpha, \mathbf{m}^\beta$</span> slip-plane normals</span>
                </div>
              </div>
            </div>
          </div>
          <p class="slide-takeaway">Now that flow kinetics are set, phenomenological laws evolve $g^\alpha$ smoothly with slip. Next, we ground slip resistance directly in physical dislocation forests.</p>
        `,
        symbols: [
          { sym: R`$h_{\alpha\beta}$`, short: 'Hardening matrix', desc: R`Incremental slip-hardening modulus relating slip rate $|\dot{\gamma}^\beta|$ to resistance rate $\dot{g}^\alpha$.` },
          { sym: R`$\dot{\gamma}^\beta, g^\beta$`, short: 'Active slip & resistance', desc: R`Slip shear rate and current resistance on interacting system $\beta$ driving evolution of $g^\alpha$.` },
          { sym: R`$g_0, g_\infty$`, short: 'Initial & saturation CRSS', desc: R`Initial slip resistance $g_0$ and asymptotic saturation resistance $g_\infty$ in PAN and Voce laws.` },
          { sym: R`$h_0, a$`, short: 'Slope & Voce exponent', desc: R`Initial hardening modulus $h_0$ and curvature exponent $a$ in Voce-Kalidindi hardening.` },
          { sym: R`$q_{\alpha\beta}, \mathbf{m}^\alpha$`, short: 'Latent ratio & normals', desc: R`Interaction matrix $q_{\alpha\beta}$ distinguishing coplanar ($\mathbf{m}^\alpha \parallel \mathbf{m}^\beta$) from non-coplanar slip planes.` },
          { sym: R`$\Gamma$`, short: 'Cumulative shear', desc: R`Total accumulated crystallographic slip $\sum_\alpha \int |\dot{\gamma}^\alpha|\,\mathrm{d}t$ across all systems.` }
        ]
      },

      // 09. Taylor dislocation passing stress
      {
        id: 'taylor-passing',
        partId: 'part-2',
        layout: 'split',
        labId: 'taylor-forest-lab',
        title: 'Taylor passing stress',
        plainTitle: 'Taylor passing stress',
        lectureBadges: ['Taylor (1934) · Madec · Franciosi'],
        overviewHint: 'Taylor Forest Hardening',
        contentHtml: R`
          <div class="eq-hero">
            <div class="eq-card-label">Taylor Forest Law</div>
            <div class="eq-math">$$\tau_c^\alpha = \mu b \sqrt{\sum_{\beta} a_{\alpha\beta}\,\rho^\beta}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\tau_c^\alpha$</span> passing stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\rho^\beta$</span> forest density</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a_{\alpha\beta}$</span> interaction matrix</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu, b$</span> modulus &amp; Burgers</span>
            </div>
          </div>
          <p class="slide-takeaway">Tangled forest dislocations block glide in proportion to $\sqrt{\rho}$ (isotropic limit $\tau_c = \alpha_{\mathrm{T}}\mu b\sqrt{\rho}$). Next, we track how dislocation density $\rho^\alpha$ multiplies and recovers with strain.</p>
          <details class="math-drawer">
            <summary>6 FCC Interaction Classes ($a_{\alpha\beta}$)</summary>
            <div class="math-drawer-body">
              <p><strong>Self:</strong> $0.122$ · <strong>Coplanar:</strong> $0.122$ · <strong>Collinear:</strong> $0.625$ · <strong>Hirth:</strong> $0.070$ · <strong>Glissile:</strong> $0.137$ · <strong>Lomer:</strong> $0.122$. Each $a_{\alpha\beta}$ already embeds the squared Taylor prefactor ($\alpha_{\mathrm{T}} = \sqrt{a_{\mathrm{self}}} \approx 0.35$).</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\tau_c^\alpha$`, short: 'Taylor passing stress', desc: R`Athermal forest obstacle resistance $\mu b\sqrt{\sum_\beta a_{\alpha\beta}\rho^\beta}$ on system $\alpha$.` },
          { sym: R`$\rho^\beta$`, short: 'Forest density', desc: R`Dislocation line length per unit volume on intersecting slip system $\beta$ ($\mathrm{m}^{-2}$).` },
          { sym: R`$a_{\alpha\beta}, \alpha_{\mathrm{T}}$`, short: 'Interaction & Taylor scale', desc: R`Dimensionless junction matrix $a_{\alpha\beta}$ across the six FCC pair classes, embedding the Taylor factor $\alpha_{\mathrm{T}} \approx 0.35$.` },
          { sym: R`$\mu, b$`, short: 'Shear modulus & Burgers', desc: R`Crystal shear modulus $\mu$ and Burgers vector magnitude $b$ setting elastic line tension.` }
        ]
      },

      // 10. Kocks-Mecking storage & recovery
      {
        id: 'kocks-mecking',
        partId: 'part-2',
        layout: 'split',
        labId: 'kocks-mecking-lab',
        title: 'Kocks-Mecking hardening',
        plainTitle: 'Kocks-Mecking hardening',
        lectureBadges: ['Kocks-Mecking (2003) · Ma-Roters'],
        overviewHint: 'Storage-Recovery Evolution ODE',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Dislocation Density Evolution</div>
            <div class="eq-math">$$\dot{\rho}^\alpha = \frac{|\dot{\gamma}^\alpha|}{b}\!\left(\frac{\sqrt{\sum_\beta c_{\alpha\beta}\rho^\beta}}{K} - 2 y_c\,\rho^\alpha\right)$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$K$</span> storage constant</span>
              <span class="eq-key-item"><span class="eq-key-sym">$y_c$</span> annihilation distance</span>
              <span class="eq-key-item"><span class="eq-key-sym">$c_{\alpha\beta}$</span> forest projection</span>
            </div>
          </div>
          <p class="slide-takeaway">Dislocation storage hardens the crystal while dipole annihilation drives Stage III saturation. In BCC crystals, however, screw dislocation cores add non-Schmid stress sensitivity and a steep Peierls barrier.</p>
          <details class="math-drawer">
            <summary>Orowan Thermal Activation</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\dot{\gamma}^\alpha = \rho_m^\alpha b v_0 \exp\!\left[-\frac{\Delta F}{k_B T}\!\left(1 - \left(\frac{\tau_{\mathrm{eff}}^\alpha}{\tau_{\mathrm{sol}}}\right)^p\right)^q\right]\operatorname{sgn}(\tau^\alpha)$$</div>
              <p>Thermally activated glide with reference velocity $v_0$, Boltzmann constant $k_B$, absolute temperature $T$, and obstacle profile exponents $p, q$ captures rate and temperature sensitivity over barrier $\Delta F$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\rho^\alpha, \rho_m^\alpha$`, short: 'Dislocation densities', desc: R`Total ($\rho^\alpha$) and mobile ($\rho_m^\alpha$) dislocation line lengths per unit volume ($\mathrm{m}^{-2}$).` },
          { sym: R`$\dot{\gamma}^\alpha, b$`, short: 'Slip rate & Burgers', desc: R`Slip shear rate $\dot{\gamma}^\alpha$ on system $\alpha$ and Burgers vector magnitude $b$.` },
          { sym: R`$c_{\alpha\beta}$`, short: 'Forest projection matrix', desc: R`Geometric projection weights counting forest dislocations on system $\beta$ that limit mean free path on $\alpha$.` },
          { sym: R`$K, y_c$`, short: 'Storage & recovery', desc: R`Mean-free-path storage constant $K$ and critical dipole annihilation distance $y_c$.` },
          { sym: R`$\Delta F, \tau_{\mathrm{eff}}^\alpha, \tau_{\mathrm{sol}}$`, short: 'Barrier & effective stress', desc: R`Activation energy barrier $\Delta F$, effective stress $\langle |\tau^\alpha| - \tau_c^\alpha \rangle_+$, and zero-Kelvin short-range threshold $\tau_{\mathrm{sol}}$.` },
          { sym: R`$v_0, k_B, T, p, q$`, short: 'Thermal kinetic parameters', desc: R`Reference dislocation velocity $v_0$, Boltzmann constant $k_B$, temperature $T$, and KAA barrier exponents $p, q$.` }
        ]
      },

      // 11. BCC non-Schmid plasticity
      {
        id: 'bcc-non-schmid',
        partId: 'part-2',
        layout: 'split',
        labId: 'bcc-nonschmid-lab',
        title: 'BCC non-Schmid plasticity',
        plainTitle: 'BCC non-Schmid plasticity',
        lectureBadges: ['Qin-Bassani · Vitek · KAA'],
        overviewHint: 'Non-Schmid & Kink-Pair Barrier',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Qin-Bassani Effective Stress</div>
            <div class="eq-math">$$\tau^*_\alpha = \tau^\alpha + a_1 \tau_{\mathrm{mr}}^\alpha + a_2 \tau_{\mathrm{ng}}^\alpha + a_3 \tau_{\mathrm{cb}}^\alpha$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\tau^\alpha$</span> Schmid shear</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\tau_{\mathrm{mr}}^\alpha$</span> twin/anti-twin shear</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\tau_{\mathrm{ng}}^\alpha, \tau_{\mathrm{cb}}^\alpha$</span> non-glide shears</span>
              <span class="eq-key-item"><span class="eq-key-sym">$a_1, a_2, a_3$</span> core weights</span>
            </div>
          </div>
          <p class="slide-takeaway">Three-dimensional screw cores make BCC crystals yield differently in tension and compression. Next, we examine another polar crystal mechanism: deformation twinning.</p>
          <details class="math-drawer">
            <summary>KAA Peierls Kink-Pair Enthalpy</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\Delta G(\tau^*_\alpha) = \Delta F_0 \left[1 - \left(\frac{\tau^*_\alpha}{\hat{\tau}_P}\right)^p\right]^q$$</div>
              <p>Double-kink nucleation over the Peierls barrier $\hat{\tau}_P$ (shaped by KAA exponents $p, q$) drives strong thermal softening below the athermal temperature $T_a$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\tau^*_\alpha, \tau^\alpha$`, short: 'Effective & Schmid stress', desc: R`Non-Schmid effective driving stress $\tau^*_\alpha$ built from Schmid glide shear $\tau^\alpha$ and core stress projections.` },
          { sym: R`$\tau_{\mathrm{mr}}^\alpha, \tau_{\mathrm{ng}}^\alpha, \tau_{\mathrm{cb}}^\alpha$`, short: 'Non-Schmid stress terms', desc: R`Shear $\tau_{\mathrm{mr}}^\alpha$ on the $60^\circ$ twinning plane plus non-glide edge-core shears $\tau_{\mathrm{ng}}^\alpha, \tau_{\mathrm{cb}}^\alpha$.` },
          { sym: R`$a_1, a_2, a_3$`, short: 'Non-Schmid weights', desc: R`Material coefficients weighting twinning/anti-twinning ($a_1$) and non-glide core components ($a_2, a_3$).` },
          { sym: R`$\Delta G, \Delta F_0, p, q$`, short: 'Kink-pair enthalpy', desc: R`Stress-dependent activation enthalpy $\Delta G$, zero-stress double-kink barrier $\Delta F_0$, and profile exponents $p, q$.` },
          { sym: R`$\hat{\tau}_P, T_a$`, short: 'Peierls stress & athermal T', desc: R`Zero-Kelvin Peierls lattice barrier $\hat{\tau}_P$ and athermal transition temperature $T_a$.` }
        ]
      },

      // 12. Deformation twinning & TWIP
      {
        id: 'twinning-trip',
        partId: 'part-2',
        layout: 'split',
        labId: 'twinning-twip-lab',
        title: 'Twinning &amp; TWIP',
        plainTitle: 'Twinning & TWIP',
        lectureBadges: ['Kalidindi (1998) · Low-SFE FCC & HCP'],
        overviewHint: 'Polar Twinning & Dynamic Hall-Petch',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Slip-Twin Plastic Velocity Gradient</div>
            <div class="eq-math">$$\mathbf{L}^p = (1 - f_{\mathrm{tw}})\sum_{\alpha} \dot{\gamma}^\alpha \mathbf{P}^\alpha + \sum_{\beta} \dot{f}^\beta \gamma_{\mathrm{tw}} \mathbf{P}_{\mathrm{tw}}^\beta$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$f_{\mathrm{tw}}$</span> twin fraction</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\gamma_{\mathrm{tw}}$</span> twin shear</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{P}_{\mathrm{tw}}^\beta$</span> twin Schmid tensor</span>
            </div>
          </div>
          <p class="slide-takeaway">Mirror-flipped twin bands slice grains finer, boosting strength and ductility under monotonic load. Next, we see how internal backstress governs load reversal and cyclic fatigue.</p>
          <details class="math-drawer">
            <summary>Polar Twin Rate &amp; Dynamic Hall-Petch</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\dot{f}^\beta = \frac{\dot{\gamma}_0}{\gamma_{\mathrm{tw}}}\left(\frac{\langle \tau^\beta \rangle_+}{s_{\mathrm{tw}}^\beta}\right)^{1/m}, \qquad \Lambda_{\mathrm{tw}} = d_{\mathrm{tw}} \frac{1 - f_{\mathrm{tw}}}{f_{\mathrm{tw}}}$$</div>
              <p>Macaulay bracket $\langle \tau^\beta \rangle_+ = \max(\tau^\beta, 0)$ restricts twinning to forward shear at rate scale $\dot{\gamma}_0$ and sensitivity $m$, refining mean free path $\Lambda_{\mathrm{tw}}$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\mathbf{L}^p, \dot{\gamma}^\alpha, \mathbf{P}^\alpha$`, short: 'Matrix slip terms', desc: R`Plastic velocity gradient $\mathbf{L}^p$, parent-matrix slip rate $\dot{\gamma}^\alpha$, and slip Schmid tensor $\mathbf{P}^\alpha$.` },
          { sym: R`$f^\beta, f_{\mathrm{tw}}$`, short: 'Twin volume fractions', desc: R`Volume fraction on twin system $\beta$ and cumulative twinned fraction $f_{\mathrm{tw}} = \sum_\beta f^\beta$.` },
          { sym: R`$\gamma_{\mathrm{tw}}, \mathbf{P}_{\mathrm{tw}}^\beta$`, short: 'Twin shear & tensor', desc: R`Lattice-fixed twinning shear $\gamma_{\mathrm{tw}}$ ($1/\sqrt{2}$ in FCC) and twinning Schmid projector $\mathbf{s}_{\mathrm{tw}}^\beta \otimes \mathbf{m}_{\mathrm{tw}}^\beta$.` },
          { sym: R`$\tau^\beta, s_{\mathrm{tw}}^\beta$`, short: 'Twin shear & CRSS', desc: R`Resolved shear stress $\tau^\beta$ and critical resistance $s_{\mathrm{tw}}^\beta$ controlling twin nucleation on system $\beta$.` },
          { sym: R`$\dot{\gamma}_0, m$`, short: 'Rate scale & sensitivity', desc: R`Reference shear rate $\dot{\gamma}_0$ and rate-sensitivity exponent $m$ in the polar twin-rate law.` },
          { sym: R`$\Lambda_{\mathrm{tw}}, d_{\mathrm{tw}}$`, short: 'Twin spacing & thickness', desc: R`Mean free path $\Lambda_{\mathrm{tw}}$ between twin lamellae of average thickness $d_{\mathrm{tw}}$.` }
        ]
      },

      // 13. Cyclic plasticity & backstress
      {
        id: 'cyclic-kinematic',
        partId: 'part-2',
        layout: 'split',
        labId: 'cyclic-backstress-lab',
        title: 'Cyclic backstress',
        plainTitle: 'Cyclic backstress',
        lectureBadges: ['Armstrong-Frederick · Chaboche'],
        overviewHint: 'Backstress & Bauschinger Loops',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Armstrong-Frederick Kinematic Hardening</div>
            <div class="eq-math">$$\tau_{\mathrm{eff}}^\alpha = \tau^\alpha - \chi^\alpha, \qquad \dot{\chi}^\alpha = c\,\dot{\gamma}^\alpha - d\,\chi^\alpha |\dot{\gamma}^\alpha|$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\chi^\alpha$</span> slip backstress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$c$</span> kinematic modulus</span>
              <span class="eq-key-item"><span class="eq-key-sym">$d$</span> recovery rate</span>
            </div>
          </div>
          <p class="slide-takeaway">Dislocation pile-ups build internal backstress $\chi^\alpha$, lowering the reverse yield point (Bauschinger effect). To capture spatial pile-ups near grain boundaries directly, Part III introduces strain gradients.</p>
          <details class="math-drawer">
            <summary>Shifted Viscoplastic Flow Rule</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\dot{\gamma}^\alpha = \dot{\gamma}_0 \left|\frac{\tau^\alpha - \chi^\alpha}{g^\alpha}\right|^{1/m} \operatorname{sgn}(\tau^\alpha - \chi^\alpha)$$</div>
              <p>Replacing $\tau^\alpha$ with effective driving stress $\tau_{\mathrm{eff}}^\alpha = \tau^\alpha - \chi^\alpha$ shifts the elastic domain center inside isotropic threshold $g^\alpha$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\tau^\alpha, \tau_{\mathrm{eff}}^\alpha$`, short: 'Resolved & effective shear', desc: R`Applied resolved shear stress $\tau^\alpha$ and backstress-shifted driving shear $\tau_{\mathrm{eff}}^\alpha = \tau^\alpha - \chi^\alpha$.` },
          { sym: R`$\chi^\alpha$`, short: 'Kinematic backstress', desc: R`Directional internal shear stress on system $\alpha$ shifting the elastic domain center.` },
          { sym: R`$c, d$`, short: 'Hardening & recovery', desc: R`Direct kinematic modulus $c$ and Armstrong-Frederick dynamic recovery parameter $d$ (saturation $c/d$).` },
          { sym: R`$\dot{\gamma}^\alpha, \dot{\gamma}_0, m$`, short: 'Slip kinetics', desc: R`Signed slip rate $\dot{\gamma}^\alpha$, reference shear rate $\dot{\gamma}_0$, and rate sensitivity $m$.` },
          { sym: R`$g^\alpha$`, short: 'Isotropic resistance', desc: R`Non-directional slip threshold expanding or contracting symmetrically during cyclic loading.` }
        ]
      },

      // 14. Strain-gradient CP & Nye tensor
      {
        id: 'gradient-gnd',
        partId: 'part-3',
        layout: 'split',
        labId: 'gnd-nye-lab',
        title: 'Nye tensor &amp; GNDs',
        plainTitle: 'Nye tensor & GNDs',
        lectureBadges: ['Arsenlis-Parks · Gurtin · Evers'],
        overviewHint: 'Nye Tensor & Higher-Order Microforce',
        contentHtml: R`
          <div class="eq-hero">
            <div class="eq-card-label">Nye Dislocation Density Tensor</div>
            <div class="eq-math">$$\boldsymbol{\Lambda} = -\bigl(\nabla \times (\mathbf{F}^p)^\top\bigr)^\top$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\Lambda}$</span> Nye GND tensor</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{F}^p$</span> plastic distortion</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\rho_G$</span> geometric density</span>
            </div>
          </div>
          <p class="slide-takeaway">Non-uniform plastic gradients pack geometrically necessary dislocations near grain boundaries, strengthening smaller domains. Next, MSG plasticity condenses this gradient physics into one continuum length scale.</p>
          <details class="math-drawer">
            <summary>Energetic Microforce &amp; Backstress</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\tau^\alpha - \tau_{\mathrm{back}}^\alpha = g^\alpha(\rho_S, \rho_G), \qquad \tau_{\mathrm{back}}^\alpha = -\ell_{\mathrm{en}}^2 \mu\,\nabla \cdot (\nabla_{\mathrm{sl}}\gamma^\alpha)$$</div>
              <p>Quadratic defect energy over energetic length $\ell_{\mathrm{en}}$ and shear modulus $\mu$ generates long-range backstress $\tau_{\mathrm{back}}^\alpha$ from in-plane slip gradients $\nabla_{\mathrm{sl}}\gamma^\alpha$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\Lambda}, \mathbf{F}^p$`, short: 'Nye tensor & plastic map', desc: R`Curl of plastic distortion $-(\nabla \times (\mathbf{F}^p)^\top)^\top$ measuring net GND Burgers vector per unit area.` },
          { sym: R`$\rho_S, \rho_G$`, short: 'SSD & GND densities', desc: R`Statistically stored ($\rho_S$) and geometrically necessary ($\rho_G$, edge $\perp$ and screw $\odot$) dislocation densities.` },
          { sym: R`$\tau^\alpha, \tau_{\mathrm{back}}^\alpha, g^\alpha$`, short: 'Shear, backstress & CRSS', desc: R`Resolved shear $\tau^\alpha$, energetic gradient backstress $\tau_{\mathrm{back}}^\alpha$, and total slip resistance $g^\alpha(\rho_S, \rho_G)$.` },
          { sym: R`$\ell_{\mathrm{en}}, \mu$`, short: 'Energetic length & modulus', desc: R`Constitutive length $\ell_{\mathrm{en}}$ governing defect energy and shear modulus $\mu$.` },
          { sym: R`$\nabla_{\mathrm{sl}}\gamma^\alpha$`, short: 'In-plane slip gradient', desc: R`Spatial gradient of slip $\gamma^\alpha$ projected onto the slip plane along $\mathbf{s}^\alpha$ and $\mathbf{t}^\alpha$.` }
        ]
      },

      // 15. MSG continuum bridge
      {
        id: 'msg-continuum',
        partId: 'part-3',
        layout: 'split',
        labId: 'msg-size-lab',
        title: 'MSG continuum bridge',
        plainTitle: 'MSG continuum bridge',
        lectureBadges: ['Gao-Huang (1999-2000)'],
        overviewHint: 'Intrinsic Length Scale & Size Effects',
        contentHtml: R`
          <div class="eq-hero">
            <div class="eq-card-label">Mechanism-Based Strain Gradient</div>
            <div class="eq-math">$$\sigma_e = \sigma_Y \sqrt{f^2(\varepsilon^p) + \ell\,\eta^p}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\sigma_e, \sigma_Y$</span> flow &amp; yield stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$f(\varepsilon^p)$</span> uniaxial hardening</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\eta^p$</span> strain gradient</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\ell = 18\alpha_{\mathrm{T}}^2(\mu/\sigma_Y)^2 b$</span> intrinsic length</span>
            </div>
          </div>
          <p class="slide-takeaway">One intrinsic length $\ell$ brings micro-scale size effects into continuum plasticity. Next, we scale single-crystal laws up to full polycrystals via homogenization.</p>
          <details class="math-drawer">
            <summary>Total Density Closure</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\rho_T = \rho_S + \rho_G = \frac{\bar{r}\bigl(f^2(\varepsilon^p) + \ell\,\eta^p\bigr)}{\ell b}$$</div>
              <p>With Nye factor $\bar{r} \approx 1.90$ and Taylor factor $M \approx 3.06$ ($\bar{r}M^2 \approx 18$), total density $\rho_T$ couples SSD hardening $f(\varepsilon^p)$ and GND gradient $\eta^p$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\sigma_e, \sigma_Y$`, short: 'Flow & yield stress', desc: R`Size-dependent effective flow stress $\sigma_e$ and macroscopic uniaxial reference yield strength $\sigma_Y$.` },
          { sym: R`$f(\varepsilon^p), \varepsilon^p$`, short: 'Hardening & plastic strain', desc: R`Dimensionless uniaxial hardening curve $f(\varepsilon^p)$ as a function of equivalent plastic strain $\varepsilon^p$.` },
          { sym: R`$\ell, \alpha_{\mathrm{T}}, \mu, b$`, short: 'MSG intrinsic length', desc: R`Material length $18\alpha_{\mathrm{T}}^2(\mu/\sigma_Y)^2 b$ (typically $1\text{--}10\,\mu\mathrm{m}$) built from Taylor factor $\alpha_{\mathrm{T}}$, modulus $\mu$, and Burgers $b$.` },
          { sym: R`$\eta^p, \bar{r}$`, short: 'Gradient & Nye factor', desc: R`Effective plastic strain gradient norm $\eta^p$ and Nye factor $\bar{r} \approx 1.90$ converting curvature into $\rho_G$.` },
          { sym: R`$\rho_T, \rho_S, \rho_G$`, short: 'Total, SSD & GND density', desc: R`Combined dislocation density $\rho_T = \rho_S + \rho_G$ entering Taylor strengthening.` }
        ]
      },

      // 16. Mean-field homogenization
      {
        id: 'homogenization',
        partId: 'part-3',
        layout: 'compare',
        labId: 'homogenization-lab',
        title: 'Mean-field homogenization',
        plainTitle: 'Mean-field homogenization',
        lectureBadges: ['Sachs · Taylor · VPSC'],
        overviewHint: 'Sachs, Taylor & VPSC Bounds',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">VPSC Eshelby</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">$\dot{\boldsymbol{\varepsilon}}_g - \bar{\dot{\boldsymbol{\varepsilon}}} = -\tilde{\mathbf{M}} : (\boldsymbol{\sigma}_g - \bar{\boldsymbol{\sigma}})$</span>
            </div>
          </div>
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">Sachs (Lower Bound)</div>
              <div class="eq-math">$$\boldsymbol{\sigma}_g = \bar{\boldsymbol{\sigma}}$$</div>
              <p>Every grain carries the same stress, activating its single softest slip plane first.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">Taylor (Upper Bound)</div>
              <div class="eq-math">$$\mathbf{L}_g = \bar{\mathbf{L}}$$</div>
              <p>Every grain shares the macroscopic velocity gradient, activating five independent slip systems.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\tilde{\mathbf{M}}$`, short: 'Eshelby interaction', desc: R`Self-consistent compliance tensor coupling grain deviation $(\boldsymbol{\sigma}_g - \bar{\boldsymbol{\sigma}})$ to strain rate.` },
          { sym: R`$\boldsymbol{\sigma}_g, \bar{\boldsymbol{\sigma}}$`, short: 'Grain & macro stress', desc: R`Local grain stress $\boldsymbol{\sigma}_g$ and volume-averaged polycrystal stress $\bar{\boldsymbol{\sigma}}$.` },
          { sym: R`$\mathbf{L}_g, \bar{\mathbf{L}}$`, short: 'Grain & macro gradient', desc: R`Local grain velocity gradient $\mathbf{L}_g$ and prescribed macroscopic velocity gradient $\bar{\mathbf{L}}$.` },
          { sym: R`$\dot{\boldsymbol{\varepsilon}}_g, \bar{\dot{\boldsymbol{\varepsilon}}}$`, short: 'Grain & macro strain rate', desc: R`Symmetric plastic strain-rate tensors of individual grain $g$ and effective medium.` }
        ]
      },

      // 17. Full-field CPFEM
      {
        id: 'cpfem-rve',
        partId: 'part-3',
        layout: 'split',
        labId: 'cpfem-rve-lab',
        title: 'Full-field CPFEM',
        plainTitle: 'Full-field CPFEM',
        lectureBadges: ['Abaqus UMAT · MOOSE'],
        overviewHint: 'Total-Lagrangian Weak Form',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Total-Lagrangian Weak Form</div>
            <div class="eq-math">$$\int_{\Omega_0} \mathbf{P} : \nabla_0 \delta\mathbf{u}\,\mathrm{d}V_0 = \int_{\partial\Omega_t} \bar{\mathbf{t}} \cdot \delta\mathbf{u}\,\mathrm{d}S_0$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{P}$</span> 1st PK stress</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\delta\mathbf{u}$</span> virtual displacement</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\bar{\mathbf{t}}$</span> surface traction</span>
            </div>
          </div>
          <p class="slide-takeaway">Moving past mean-field averages, finite elements resolve real part shapes, free surfaces, and grain-boundary stress hot spots. For periodic 3D grain blocks, spectral FFT solvers accelerate this step dramatically.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{P}$`, short: '1st Piola-Kirchhoff stress', desc: R`Nominal stress tensor $\mathbf{P} = J\boldsymbol{\sigma}\mathbf{F}^{-\top}$ (with $J = \det\mathbf{F}$ and Cauchy stress $\boldsymbol{\sigma}$) entering reference equilibrium.` },
          { sym: R`$\delta\mathbf{u}, \nabla_0$`, short: 'Virtual field & gradient', desc: R`Admissible virtual displacement $\delta\mathbf{u}$ and reference-configuration gradient operator $\nabla_0$.` },
          { sym: R`$\Omega_0, \partial\Omega_t$`, short: 'Reference domain & boundary', desc: R`Reference volume $\Omega_0$ ($\mathrm{d}V_0$) and Neumann traction boundary $\partial\Omega_t$ ($\mathrm{d}S_0$).` },
          { sym: R`$\bar{\mathbf{t}}$`, short: 'Prescribed traction', desc: R`External nominal surface traction applied over the Neumann boundary $\partial\Omega_t$.` }
        ]
      },

      // 18. FFT spectral solver (DAMASK)
      {
        id: 'fft-spectral',
        partId: 'part-3',
        layout: 'split',
        labId: 'fft-scaling-lab',
        title: 'FFT spectral solver',
        plainTitle: 'FFT spectral solver',
        lectureBadges: ['Moulinec-Suquet · DAMASK FFT'],
        overviewHint: 'Lippmann-Schwinger Spectral RVE',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Lippmann-Schwinger Equation</div>
            <div class="eq-math">$$\mathbf{F}(\mathbf{x}) = \bar{\mathbf{F}} - \boldsymbol{\Gamma}^0 * \bigl(\mathbf{P}(\mathbf{F}) - \mathbb{C}^0 : \mathbf{F}\bigr)$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\bar{\mathbf{F}}$</span> macro gradient</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\Gamma}^0$</span> periodic Green operator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbb{C}^0$</span> reference stiffness</span>
            </div>
          </div>
          <p class="slide-takeaway">Spectral FFT solves periodic 3D grain blocks in $O(M\log M)$ time with zero matrix assembly. Both CPFEM and FFT rely next on a stable local stress update at every point.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{F}(\mathbf{x}), \bar{\mathbf{F}}$`, short: 'Local & macro gradient', desc: R`Pointwise deformation gradient $\mathbf{F}(\mathbf{x})$ at position $\mathbf{x}$ and prescribed volume average $\bar{\mathbf{F}}$.` },
          { sym: R`$\boldsymbol{\Gamma}^0, *$`, short: 'Green operator & convolution', desc: R`Periodic compatibility Green operator $\boldsymbol{\Gamma}^0$ convolved ($*$) with stress polarization via FFT.` },
          { sym: R`$\mathbb{C}^0$`, short: 'Reference stiffness', desc: R`Homogeneous elastic reference medium splitting stress polarization in spectral iterations.` },
          { sym: R`$\mathbf{P}(\mathbf{F})$`, short: '1st Piola-Kirchhoff stress', desc: R`Local constitutive nominal stress evaluated pointwise at every RVE voxel.` }
        ]
      },

      // 19. Implicit integration & tangent
      {
        id: 'time-integration',
        partId: 'part-3',
        layout: 'split',
        labId: 'cp-integrator-lab',
        title: 'Implicit stress update',
        plainTitle: 'Implicit stress update',
        lectureBadges: ['Kalidindi-Bronkhorst-Anand (1992)'],
        overviewHint: 'Exponential Map & Consistent Tangent',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Volume-Preserving Exponential Map</div>
            <div class="eq-math">$$\mathbf{F}^p_{n+1} = \exp\!\left(\Delta t \sum_{\alpha} \dot{\gamma}^\alpha_{n+1}\,\mathbf{P}^\alpha\right)\mathbf{F}^p_n$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\exp(\cdot)$</span> preserves $\det\mathbf{F}^p = 1$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta t$</span> implicit step</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{P}^\alpha$</span> Schmid tensor</span>
            </div>
          </div>
          <p class="slide-takeaway">Implicit exponential updates stay stable at stiff rate exponents and preserve plastic volume exactly. With physics and solvers assembled, we conclude with a practical model-selection checklist.</p>
          <details class="math-drawer">
            <summary>Two-Level Newton &amp; Consistent Tangent</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mathbf{R}_S(\mathbf{S}_{n+1}) = \mathbf{0}, \qquad \mathbb{C}^{\mathrm{alg}} = \frac{\partial \mathbf{P}_{n+1}}{\partial \mathbf{F}_{n+1}}$$</div>
              <p>The inner Newton loop solves residual $\mathbf{R}_S$ for updated 2nd PK stress $\mathbf{S}_{n+1}$ (written $\mathbf{T}^*$ in KBA 1992), while consistent tangent $\mathbb{C}^{\mathrm{alg}}$ preserves quadratic global convergence.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\mathbf{F}^p_n, \mathbf{F}^p_{n+1}$`, short: 'Plastic gradients', desc: R`Previous-step ($\mathbf{F}^p_n$) and implicitly updated ($\mathbf{F}^p_{n+1}$) plastic deformation gradients preserving $\det\mathbf{F}^p = 1$.` },
          { sym: R`$\Delta t, \dot{\gamma}^\alpha_{n+1}, \mathbf{P}^\alpha$`, short: 'Step, rate & Schmid', desc: R`Discrete time step $\Delta t$, end-of-step slip rate $\dot{\gamma}^\alpha_{n+1}$, and traceless Schmid tensor $\mathbf{P}^\alpha$.` },
          { sym: R`$\mathbf{R}_S(\mathbf{S}_{n+1})$`, short: 'Stress residual', desc: R`Inner-loop nonlinear residual solved via Newton-Raphson for updated intermediate 2nd PK stress $\mathbf{S}_{n+1}$.` },
          { sym: R`$\mathbb{C}^{\mathrm{alg}}, \mathbf{P}_{n+1}, \mathbf{F}_{n+1}$`, short: 'Consistent tangent', desc: R`Algorithmic stiffness modulus $\partial\mathbf{P}_{n+1}/\partial\mathbf{F}_{n+1}$ linking updated 1st PK stress to deformation gradient.` }
        ]
      },

      // 20. Choosing a model
      {
        id: 'selector-workflow',
        partId: 'synthesis',
        layout: 'split',
        labId: 'model-selector-lab',
        title: 'Choosing a model',
        plainTitle: 'Choosing a model',
        lectureBadges: ['6-Step Modeling Checklist'],
        overviewHint: '6-Step Model Selection Guide',
        contentHtml: R`
          <ul class="point-list is-numbered">
            <li class="is-step-active" data-workflow-step="0" tabindex="0"><strong>Crystal:</strong> pick FCC, BCC, or HCP slip planes.</li>
            <li data-workflow-step="1" tabindex="0"><strong>Hardening:</strong> choose curve fit, density $\rho$, or backstress.</li>
            <li data-workflow-step="2" tabindex="0"><strong>Grain size:</strong> standard local model vs. size-effect gradient.</li>
            <li data-workflow-step="3" tabindex="0"><strong>Solver:</strong> fast average (VPSC), FFT grid, or full FEM.</li>
            <li data-workflow-step="4" tabindex="0"><strong>Calibrate:</strong> match stress-strain tests and grain texture.</li>
            <li data-workflow-step="5" tabindex="0"><strong>Verify:</strong> check constant plastic volume and energy balance.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\rho$`, short: 'Dislocation density', desc: R`Total dislocation line length per unit volume ($\mathrm{m}^{-2}$) tracking physical forest hardening.` },
          { sym: R`$D / \ell$`, short: 'Scale separation ratio', desc: R`Ratio of grain or feature size $D$ to intrinsic length $\ell$, where $D \sim \ell$ requires gradient CP or MSG.` },
          { sym: R`$\mathrm{RVE}$`, short: 'Representative volume', desc: R`Periodic polycrystal volume element capturing statistically representative grain statistics.` },
          { sym: R`$\mathrm{EBSD}$`, short: 'Orientation mapping', desc: R`Electron backscatter diffraction measuring grain morphology and crystallographic texture.` },
          { sym: R`$\det\mathbf{F}^p = 1$`, short: 'Isochoric invariant', desc: R`Exact plastic volume conservation check verifying numerical slip integration integrity.` }
        ]
      },

      // 21. References & open-source tools
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References &amp; tools',
        plainTitle: 'References & tools',
        lead: 'Foundational crystal plasticity papers and open-source tools.',
        overviewHint: 'Papers & Open Codes',
        symbols: []
      }
    ],

    allSymbols: [
      // Part I · Kinematics & Slip
      { sym: R`$\mathbf{F}, \mathbf{F}^e, \mathbf{F}^p$`, desc: R`Total, elastic lattice, and isochoric plastic ($\det\mathbf{F}^p = 1$) deformation gradients in $\mathbf{F} = \mathbf{F}^e\mathbf{F}^p$.`, part: 'Part I · Kinematics & Slip' },
      { sym: R`$\mathbf{L}^p$`, desc: R`Plastic velocity gradient $\dot{\mathbf{F}}^p(\mathbf{F}^p)^{-1} = \sum_\alpha \dot{\gamma}^\alpha \mathbf{s}^\alpha \otimes \mathbf{m}^\alpha$ in the intermediate configuration.`, part: 'Part I · Kinematics & Slip' },
      { sym: R`$\mathbf{s}^\alpha, \mathbf{m}^\alpha$`, desc: R`Orthogonal unit slip direction and slip-plane normal of crystallographic slip system $\alpha$.`, part: 'Part I · Kinematics & Slip' },
      { sym: R`$\mathbf{P}^\alpha$`, desc: R`Traceless Schmid tensor $\mathbf{s}^\alpha \otimes \mathbf{m}^\alpha$ projecting stress and plastic slip rate.`, part: 'Part I · Kinematics & Slip' },
      { sym: R`$\mathbf{E}^e, \mathbf{S}$`, desc: R`Elastic Green-Lagrange strain $\frac{1}{2}((\mathbf{F}^e)^\top\mathbf{F}^e - \mathbf{I})$ and 2nd Piola-Kirchhoff stress $\mathbb{C}:\mathbf{E}^e$.`, part: 'Part I · Kinematics & Slip' },
      { sym: R`$\mathbf{M}, \tau^\alpha$`, desc: R`Mandel stress $\mathbf{M} = (\mathbf{F}^e)^\top\mathbf{F}^e\mathbf{S}$ and resolved shear stress $\tau^\alpha = \mathbf{M}:\mathbf{P}^\alpha$ ($\sigma\cos\phi\cos\lambda$ uniaxially).`, part: 'Part I · Kinematics & Slip' },
      { sym: R`$g^\alpha$`, desc: R`Critical resolved shear stress (slip resistance) opposing glide on system $\alpha$.`, part: 'Part I · Kinematics & Slip' },
      { sym: R`$\dot{\gamma}^\alpha, \dot{\gamma}_0, m$`, desc: R`Slip rate, reference shear rate $\dot{\gamma}_0$, and rate sensitivity $m$ ($m \to 0$ recovers rate-independent plasticity).`, part: 'Part I · Kinematics & Slip' },

      // Part II · Constitutive Models
      { sym: R`$h_{\alpha\beta}, q_{\alpha\beta}$`, desc: R`Hardening modulus matrix $h_{\alpha\beta}$ and self/latent interaction matrix $q_{\alpha\beta}$ ($1$ coplanar, $q \in [1, 1.4]$ latent).`, part: 'Part II · Constitutive Models' },
      { sym: R`$g_0, g_\infty, h_0, a$`, desc: R`Initial resistance, saturation resistance, initial modulus, and Voce-Kalidindi curvature exponent.`, part: 'Part II · Constitutive Models' },
      { sym: R`$\Gamma$`, desc: R`Accumulated crystallographic shear $\sum_\alpha \int |\dot{\gamma}^\alpha|\,\mathrm{d}t$ driving PAN $\operatorname{sech}^2$ hardening.`, part: 'Part II · Constitutive Models' },
      { sym: R`$\rho^\alpha, \rho_m^\alpha$`, desc: R`Total and mobile dislocation line densities on slip system $\alpha$ ($\mathrm{m}^{-2}$).`, part: 'Part II · Constitutive Models' },
      { sym: R`$\tau_c^\alpha, a_{\alpha\beta}, \alpha_{\mathrm{T}}$`, desc: R`Taylor passing stress $\mu b\sqrt{\sum_\beta a_{\alpha\beta}\rho^\beta}$ with six-class interaction matrix $a_{\alpha\beta}$ embedding Taylor scale $\alpha_{\mathrm{T}} \approx 0.35$.`, part: 'Part II · Constitutive Models' },
      { sym: R`$K, y_c, c_{\alpha\beta}$`, desc: R`Kocks-Mecking mean-free-path storage constant $K$, dipole annihilation distance $y_c$, and forest projection matrix $c_{\alpha\beta}$.`, part: 'Part II · Constitutive Models' },
      { sym: R`$\Delta F, \tau_{\mathrm{eff}}^\alpha$`, desc: R`Thermal activation barrier $\Delta F$ and effective shear stress $\langle |\tau^\alpha| - \tau_c^\alpha \rangle_+$.`, part: 'Part II · Constitutive Models' },
      { sym: R`$\tau^*_\alpha, a_1, a_2, a_3$`, desc: R`BCC non-Schmid effective driving stress with twin/anti-twin weight $a_1$ and non-glide core weights $a_2, a_3$.`, part: 'Part II · Constitutive Models' },
      { sym: R`$\Delta G, \hat{\tau}_P, T_a$`, desc: R`Kink-pair activation enthalpy $\Delta G(\tau^*)$, Peierls barrier $\hat{\tau}_P$, and athermal temperature $T_a$.`, part: 'Part II · Constitutive Models' },
      { sym: R`$f^\beta, \gamma_{\mathrm{tw}}, \Lambda_{\mathrm{tw}}$`, desc: R`Twin volume fraction, characteristic twin shear $\gamma_{\mathrm{tw}}$, and dynamic Hall-Petch mean free path.`, part: 'Part II · Constitutive Models' },
      { sym: R`$\chi^\alpha, c, d$`, desc: R`Kinematic backstress on system $\alpha$, direct hardening modulus $c$, and dynamic recovery constant $d$.`, part: 'Part II · Constitutive Models' },

      // Part III · Scale & Solvers
      { sym: R`$\boldsymbol{\Lambda}$`, desc: R`Nye dislocation density tensor $-(\nabla \times (\mathbf{F}^p)^\top)^\top$ encoding net GND Burgers vector content.`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\rho_S, \rho_G$`, desc: R`Statistically stored (SSD) and geometrically necessary (GND) dislocation densities ($\rho_T = \rho_S + \rho_G$).`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\tau_{\mathrm{back}}^\alpha, \ell_{\mathrm{en}}$`, desc: R`Higher-order energetic defect backstress and energetic strain-gradient length scale $\ell_{\mathrm{en}}$.`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\sigma_e, \sigma_Y, \eta^p, \ell$`, desc: R`MSG flow stress, yield strength, plastic strain gradient $\eta^p$, and intrinsic length $\ell = 18\alpha_{\mathrm{T}}^2(\mu/\sigma_Y)^2 b$.`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\tilde{\mathbf{M}}, \boldsymbol{\sigma}_g, \bar{\boldsymbol{\sigma}}$`, desc: R`VPSC Eshelby interaction tensor, grain stress $\boldsymbol{\sigma}_g$, and macroscopic average stress $\bar{\boldsymbol{\sigma}}$.`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\mathbf{P}, \boldsymbol{\Gamma}^0, \mathbb{C}^0$`, desc: R`1st Piola-Kirchhoff stress, periodic Green's operator $\boldsymbol{\Gamma}^0$, and reference stiffness $\mathbb{C}^0$ in FFT solvers.`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\mathbf{R}_S(\mathbf{S}_{n+1}), \mathbb{C}^{\mathrm{alg}}$`, desc: R`Implicit inner-loop stress residual for updated 2nd PK stress $\mathbf{S}_{n+1}$ and consistent tangent $\partial\mathbf{P}/\partial\mathbf{F}$.`, part: 'Part III · Scale & Solvers' },

      // Selection & References
      { sym: R`$D / \ell$`, desc: R`Microstructural feature-to-intrinsic length ratio separating local CP ($D \gg \ell$) from gradient theories ($D \sim \ell$).`, part: 'Selection & References' },
      { sym: R`$\mathrm{RVE}, \mathrm{EBSD}$`, desc: R`Representative volume element for full-field polycrystal solves and electron backscatter diffraction texture data.`, part: 'Selection & References' }
    ],

    references: [
      {
        kind: 'Foundational Review',
        title: 'Micromechanics of Crystals and Polycrystals',
        citation: 'R. J. Asaro, Adv. Appl. Mech. 23, 1-115 (1983).',
        url: null
      },
      {
        kind: 'CPFEM & Open Platform',
        title: 'CPFEM Overview & DAMASK Multi-Physics Kit',
        citation: 'F. Roters et al., Acta Mater. 58 (2010) and Comput. Mater. Sci. 158 (2019).',
        url: 'https://damask-multiphysics.org/',
        linkLabel: 'DAMASK'
      },
      {
        kind: 'Implicit Integration',
        title: 'Crystallographic Texture Evolution in FCC Metals',
        citation: 'S. R. Kalidindi, C. A. Bronkhorst, L. Anand, JMPS 40, 537-569 (1992).',
        url: null
      },
      {
        kind: 'Dislocation Hardening',
        title: 'Physics and Phenomenology of Strain Hardening',
        citation: 'U. F. Kocks & H. Mecking, Prog. Mater. Sci. 48, 171-273 (2003).',
        url: null
      },
      {
        kind: 'Strain-Gradient MSG',
        title: 'Mechanism-Based Strain Gradient Plasticity: I. Theory',
        citation: 'H. Gao, Y. Huang, W. D. Nix, J. W. Hutchinson, JMPS 47, 1239-1263 (1999).',
        url: null
      },
      {
        kind: 'Self-Consistent VPSC',
        title: 'Self-Consistent Anisotropic Polycrystal Plasticity',
        citation: 'R. A. Lebensohn & C. N. Tomé, Acta Metall. Mater. 41, 2611-2624 (1993).',
        url: null
      },
      {
        kind: 'Course Notes',
        title: 'Elasticity, Crystal Defects & Continuum Notes',
        citation: 'Hanfeng Zhai, Stanford Mechanical Engineering.',
        url: 'https://hanfengzhai.com/file/teaching/notes/elasticity_notes.pdf',
        linkLabel: 'Elasticity PDF'
      },
      {
        kind: 'Interactive Tool',
        title: 'Hydrogen-MSG Strain-Gradient Explorer',
        citation: 'Hanfeng Zhai, interactive MSG plasticity simulator.',
        url: 'https://hanfengzhai.com/HydrogenMSG.html',
        linkLabel: 'Hydrogen-MSG'
      }
    ]
  };
})();
