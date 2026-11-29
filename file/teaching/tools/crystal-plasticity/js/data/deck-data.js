(function () {
  'use strict';

  const R = String.raw;
  const CPDECK = (window.CPDECK = window.CPDECK || {});

  CPDECK.DECK_DATA = {
    meta: {
      title: 'Crystal Plasticity Models',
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
      intro: { label: 'Overview', shortLabel: 'Intro' },
      'part-1': { label: 'Part I · Kinematics & Slip', shortLabel: 'Part I · Slip' },
      'part-2': { label: 'Part II · Constitutive Models', shortLabel: 'Part II · Models' },
      'part-3': { label: 'Part III · Scale & Solvers', shortLabel: 'Part III · Solvers' },
      synthesis: { label: 'Selection & References', shortLabel: 'Synthesis' }
    },

    slides: [
      // 01. Hero
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-polycrystal',
        title: 'Crystal Plasticity Models',
        plainTitle: 'Crystal Plasticity Models',
        subtitle: 'Kinematics, slip kinetics, hardening laws, strain-gradient theories, homogenization, and numerical solvers.',
        overviewHint: 'Title & Live Polycrystal',
        symbols: []
      },

      // 02. Model hierarchy at a glance
      {
        id: 'landscape',
        partId: 'intro',
        layout: 'flow',
        labId: 'model-landscape',
        title: 'Model hierarchy at a glance',
        plainTitle: 'Model hierarchy at a glance',
        lead: 'Five crystal plasticity tiers trade microstructural physics against computational cost.',
        overviewHint: 'Five-Tier Model Map',
        contentHtml: R`
          <div class="mini-stat-grid">
            <div class="mini-stat part-part-1">
              <strong class="mini-stat-val">I. Kinematics &amp; Slip</strong>
              <span class="mini-stat-label">$\mathbf{F}=\mathbf{F}^e\mathbf{F}^p$, Schmid stress $\tau^\alpha$, and rate-independent vs. viscoplastic flow.</span>
            </div>
            <div class="mini-stat part-part-2">
              <strong class="mini-stat-val">II. Constitutive Families</strong>
              <span class="mini-stat-label">Phenomenological Voce, dislocation-density CP, BCC non-Schmid, twinning, and cyclic backstress.</span>
            </div>
            <div class="mini-stat part-part-3">
              <strong class="mini-stat-val">III. Scale &amp; Solvers</strong>
              <span class="mini-stat-label">GNDs and Nye tensor, MSG continua, Taylor/VPSC homogenization, FFT/CPFEM, and implicit integration.</span>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$\mathbf{F}=\mathbf{F}^e\mathbf{F}^p$`, short: 'Multiplicative split', desc: R`Decomposes total deformation gradient into elastic lattice stretch/rotation $\mathbf{F}^e$ and plastic slip $\mathbf{F}^p$.` },
          { sym: R`$\tau^\alpha$`, short: 'Resolved shear stress', desc: R`Driving shear stress projected onto slip system $\alpha$ via the Schmid tensor $\mathbf{s}^\alpha \otimes \mathbf{m}^\alpha$.` },
          { sym: R`$\rho_S, \rho_G$`, short: 'SSD & GND densities', desc: R`Statistically stored ($\rho_S$) and geometrically necessary ($\rho_G$) dislocation densities.` },
          { sym: R`$\ell$`, short: 'Material length scale', desc: R`Intrinsic microstructural length governing size-dependent hardening in strain-gradient theories.` }
        ]
      },

      // 03. Deck map
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Deck map',
        plainTitle: 'Deck map',
        lead: 'Eight modules across kinematics, constitutive families, size effects, homogenization, and integration.',
        overviewHint: '8 Core Modules',
        outlineItems: [
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Kinematics and Schmid slip',
            summary: R`$\mathbf{F}=\mathbf{F}^e\mathbf{F}^p$, isochoric slip $\mathbf{L}^p$, and FCC/BCC/HCP slip systems.`,
            targetId: 'kinematics'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Flow kinetics',
            summary: R`Rate-independent yield vertices vs. regularized viscoplastic power laws.`,
            targetId: 'rate-laws'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Phenomenological hardening',
            summary: R`PAN $\operatorname{sech}^2$, Voce-Kalidindi evolution, and latent matrix $q_{\alpha\beta}$.`,
            targetId: 'phenom-hardening'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Dislocation-density CP',
            summary: R`Taylor passing stress, Kocks-Mecking storage-recovery, and Orowan activation.`,
            targetId: 'dislocation-density'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'BCC, twinning, and cyclic CP',
            summary: R`Non-Schmid screw cores, TWIP/TRIP twinning, and Armstrong-Frederick backstress.`,
            targetId: 'bcc-non-schmid'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Size effects: GNDs and MSG',
            summary: R`Nye tensor $\boldsymbol{\Lambda}$, energetic backstress, and Gao-Huang MSG continua.`,
            targetId: 'gradient-gnd'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Homogenization and solvers',
            summary: R`Sachs/Taylor/VPSC bounds, CPFEM vs. FFT spectral, and implicit updates.`,
            targetId: 'homogenization'
          },
          {
            partId: 'synthesis',
            partTag: 'Synthesis',
            title: 'Selection and references',
            summary: R`Six-step modeling checklist, foundational papers, and open-source tools.`,
            targetId: 'selector-workflow'
          }
        ],
        symbols: []
      },

      // 04. Multiplicative kinematics
      {
        id: 'kinematics',
        partId: 'part-1',
        layout: 'split',
        labId: 'fp-fe-decomp',
        title: 'Multiplicative kinematics',
        plainTitle: 'Multiplicative kinematics',
        lectureBadges: ['Lee (1969) · Asaro (1983)'],
        overviewHint: 'F = Fe Fp Decomposition',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Multiplicative Split &amp; Plastic Velocity Gradient</div>
            <div class="eq-math">$$\begin{aligned} \mathbf{F} &= \mathbf{F}^e \mathbf{F}^p, \qquad \det\mathbf{F}^p = 1 \\ \mathbf{L}^p &= \dot{\mathbf{F}}^p (\mathbf{F}^p)^{-1} = \sum_{\alpha} \dot{\gamma}^\alpha \, \mathbf{s}^\alpha \otimes \mathbf{m}^\alpha \end{aligned}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Elastic Strain &amp; 2nd Piola-Kirchhoff Stress</div>
            <div class="eq-math">$$\mathbf{E}^e = \frac{1}{2}\bigl((\mathbf{F}^e)^\top \mathbf{F}^e - \mathbf{I}\bigr), \qquad \mathbf{S} = \mathbb{C} : \mathbf{E}^e$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Intermediate configuration:</strong> $\mathbf{F}^p$ shears material along fixed lattice planes ($\det\mathbf{F}^p = 1$).</li>
            <li><strong>Lattice stretch &amp; spin:</strong> $\mathbf{F}^e$ elastically distorts and rotates the crystal lattice, driving $\mathbf{S}$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{F}^e, \mathbf{F}^p$`, short: 'Elastic & plastic gradients', desc: R`Lattice stretch/rotation $\mathbf{F}^e$ and isochoric dislocation-slip deformation $\mathbf{F}^p$ ($\det\mathbf{F}^p = 1$).` },
          { sym: R`$\mathbf{L}^p$`, short: 'Plastic velocity gradient', desc: R`Rate of plastic flow $\dot{\mathbf{F}}^p(\mathbf{F}^p)^{-1}$ summed across all crystallographic slip systems.` },
          { sym: R`$\mathbf{s}^\alpha, \mathbf{m}^\alpha$`, short: 'Slip direction & normal', desc: R`Orthogonal unit slip direction $\mathbf{s}^\alpha$ and plane normal $\mathbf{m}^\alpha$ in the intermediate lattice.` },
          { sym: R`$\mathbf{E}^e, \mathbf{S}$`, short: 'Elastic strain & 2nd PK', desc: R`Green-Lagrange elastic lattice strain $\mathbf{E}^e$ and work-conjugate 2nd Piola-Kirchhoff stress $\mathbf{S}$.` }
        ]
      },

      // 05. Schmid law & crystal slip systems
      {
        id: 'schmid-law',
        partId: 'part-1',
        layout: 'split',
        labId: 'schmid-fcc-bcc',
        title: 'Schmid law &amp; crystal slip systems',
        plainTitle: 'Schmid law & crystal slip systems',
        lectureBadges: ['FCC · BCC · HCP'],
        overviewHint: 'Schmid Tensor & Slip Families',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Mandel Stress &amp; Schmid Projection</div>
            <div class="eq-math">$$\mathbf{M} = (\mathbf{F}^e)^\top \mathbf{F}^e \mathbf{S}, \qquad \tau^\alpha = \mathbf{M} : (\mathbf{s}^\alpha \otimes \mathbf{m}^\alpha)$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Uniaxial Schmid Factor &amp; Activation</div>
            <div class="eq-math">$$\tau^\alpha = \sigma \cos\phi \cos\lambda, \qquad |\tau^\alpha| \ge g^\alpha$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Cubic lattices:</strong> FCC uses $12$ $\{111\}\langle 110\rangle$ systems; BCC uses $\{110\}/\{112\}\langle 111\rangle$ pencil glide.</li>
            <li><strong>Hexagonal HCP:</strong> soft basal $\{0001\}\langle 11\bar{2}0\rangle$ and prismatic slip require hard pyramidal $\langle c+a\rangle$ modes.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{M}$`, short: 'Mandel stress', desc: R`Intermediate-configuration stress $\mathbf{M} = (\mathbf{F}^e)^\top\mathbf{F}^e\mathbf{S}$ work-conjugate to $\mathbf{L}^p$.` },
          { sym: R`$\mathbf{P}^\alpha$`, short: 'Schmid tensor', desc: R`Dyadic slip-system projector $\mathbf{s}^\alpha \otimes \mathbf{m}^\alpha$ with $\operatorname{tr}\mathbf{P}^\alpha = 0$.` },
          { sym: R`$\tau^\alpha$`, short: 'Resolved shear stress', desc: R`Shear stress driving glide on system $\alpha$; reduces to $\sigma\cos\phi\cos\lambda$ under uniaxial tension.` },
          { sym: R`$g^\alpha$`, short: 'Slip resistance (CRSS)', desc: R`Critical resolved shear stress threshold required to activate glide on system $\alpha$.` }
        ]
      },

      // 06. Rate-independent vs. viscoplastic flow
      {
        id: 'rate-laws',
        partId: 'part-1',
        layout: 'compare',
        labId: 'rate-indep-vs-visco',
        title: 'Rate-independent vs. viscoplastic flow',
        plainTitle: 'Rate-independent vs. viscoplastic flow',
        lectureBadges: ['Hill-Rice vs. Asaro-Needleman'],
        overviewHint: 'Yield Vertices vs. Power Law',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Plastic Velocity Gradient</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">$\mathbf{L}^p = \sum_{\alpha} \dot{\gamma}^\alpha \mathbf{P}^\alpha,$</span>
              <span class="eq-token">$\mathbf{P}^\alpha = \mathbf{s}^\alpha \otimes \mathbf{m}^\alpha$</span>
            </div>
          </div>
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">Rate-Independent (Hill-Rice)</div>
              <h3>Yield Polyhedron &amp; Vertices</h3>
              <div class="eq-math">$$|\tau^\alpha| \le g^\alpha, \qquad \dot{\gamma}^\alpha \ge 0, \qquad \dot{\gamma}^\alpha(|\tau^\alpha| - g^\alpha) = 0$$</div>
              <p>Sharp yield threshold creates active-set non-uniqueness at multi-slip yield vertices.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">Viscoplastic Power Law (Asaro-Needleman)</div>
              <h3>Smooth Regularized Flow</h3>
              <div class="eq-math">$$\dot{\gamma}^\alpha = \dot{\gamma}_0 \left|\frac{\tau^\alpha}{g^\alpha}\right|^{1/m} \operatorname{sgn}(\tau^\alpha)$$</div>
              <p>Yields unique slip rates for all systems and approaches rate independence as $m \to 0$.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\dot{\gamma}^\alpha$`, short: 'Slip rate', desc: R`Crystallographic shear rate on slip system $\alpha$ driven by resolved shear stress $\tau^\alpha$.` },
          { sym: R`$\dot{\gamma}_0$`, short: 'Reference shear rate', desc: R`Material rate scale at $|\tau^\alpha| = g^\alpha$ in the viscoplastic power law.` },
          { sym: R`$m$`, short: 'Rate sensitivity', desc: R`Strain-rate sensitivity exponent ($m \approx 0.01\text{--}0.05$ for metals; $m \to 0$ recovers rate-independent yield).` },
          { sym: R`$g^\alpha$`, short: 'Slip resistance', desc: R`Current critical resolved shear stress controlling the yield facet of system $\alpha$.` }
        ]
      },

      // 07. Phenomenological hardening laws
      {
        id: 'phenom-hardening',
        partId: 'part-2',
        layout: 'split',
        labId: 'hardening-laws-lab',
        title: 'Phenomenological hardening laws',
        plainTitle: 'Phenomenological hardening laws',
        lectureBadges: ['PAN · Voce-Kalidindi · DAMASK'],
        overviewHint: 'PAN, Voce & Latent Matrix',
        contentHtml: R`
          <div class="content-tabs">
            <div class="content-tab-bar" role="tablist">
              <button type="button" class="content-tab-btn is-active" data-content-tab="voce" role="tab" aria-selected="true">PAN &amp; Voce</button>
              <button type="button" class="content-tab-btn" data-content-tab="latent" role="tab" aria-selected="false">Latent Matrix q</button>
            </div>
            <div class="content-tab-panel is-active" data-content-panel="voce">
              <div class="eq-card">
                <div class="eq-card-label">Peirce-Asaro-Needleman (PAN) Law</div>
                <div class="eq-math">$$\dot{g}^\alpha = \sum_{\beta} h_{\alpha\beta} |\dot{\gamma}^\beta|, \qquad h_{\alpha\alpha} = h_0 \operatorname{sech}^2\!\left(\frac{h_0 \Gamma}{g_\infty - g_0}\right)$$</div>
              </div>
              <div class="eq-card is-accent">
                <div class="eq-card-label">Voce-Kalidindi Power Law (DAMASK)</div>
                <div class="eq-math">$$h_{\alpha\beta} = q_{\alpha\beta}\, h_0 \left|1 - \frac{g^\beta}{g_\infty}\right|^a \operatorname{sgn}\!\left(1 - \frac{g^\beta}{g_\infty}\right)$$</div>
              </div>
              <ul class="point-list">
                <li><strong>Saturation resistance:</strong> slip resistance rises from $g_0$ toward $g_\infty$ at initial slope $h_0$.</li>
                <li><strong>Exponent $a$:</strong> shapes hardening curvature ($a \approx 2$ in FCC) with rapid empirical calibration.</li>
              </ul>
            </div>
            <div class="content-tab-panel" data-content-panel="latent">
              <div class="eq-card">
                <div class="eq-card-label">Self vs. Latent Interaction Matrix $q_{\alpha\beta}$</div>
                <div class="eq-math">$$q_{\alpha\beta} = \begin{cases} 1.0 & \text{coplanar } (\mathbf{m}^\alpha \parallel \mathbf{m}^\beta) \\ q \in [1.0,\, 1.4] & \text{non-coplanar (latent)} \end{cases}$$</div>
              </div>
              <div class="eq-card is-accent">
                <div class="eq-card-label">Bassani-Wu Cross-Hardening</div>
                <div class="eq-math">$$h_{\alpha\alpha} = F(\gamma^\alpha)\!\left[1 + \sum_{\beta \neq \alpha} f_{\alpha\beta}\tanh\!\left(\frac{\gamma^\beta}{\gamma_0}\right)\right]$$</div>
              </div>
              <ul class="point-list">
                <li><strong>Latent ratio $q$:</strong> non-coplanar forest intersections harden inactive systems faster than active glide.</li>
                <li><strong>Stage I to II:</strong> Bassani-Wu cross-terms $f_{\alpha\beta}$ capture easy-glide transition and latent overshoot.</li>
              </ul>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$h_{\alpha\beta}$`, short: 'Hardening matrix', desc: R`Incremental slip-hardening modulus relating slip rate $|\dot{\gamma}^\beta|$ to resistance rate $\dot{g}^\alpha$.` },
          { sym: R`$g_0, g_\infty$`, short: 'Initial & saturation CRSS', desc: R`Initial slip resistance $g_0$ and asymptotic saturation resistance $g_\infty$ in PAN and Voce laws.` },
          { sym: R`$h_0, a$`, short: 'Slope & Voce exponent', desc: R`Initial hardening modulus $h_0$ and curvature exponent $a$ in Voce-Kalidindi hardening.` },
          { sym: R`$q_{\alpha\beta}$`, short: 'Latent hardening ratio', desc: R`Matrix distinguishing coplanar ($1.0$) and non-coplanar ($q \in [1.0, 1.4]$) slip-system interactions.` },
          { sym: R`$\Gamma$`, short: 'Cumulative shear', desc: R`Total accumulated crystallographic slip $\sum_\alpha \int |\dot{\gamma}^\alpha|\,\mathrm{d}t$ across all systems.` }
        ]
      },

      // 08. Dislocation-density CP (Kocks-Mecking)
      {
        id: 'dislocation-density',
        partId: 'part-2',
        layout: 'split',
        labId: 'kocks-mecking-lab',
        title: 'Dislocation-density CP (Kocks-Mecking)',
        plainTitle: 'Dislocation-density CP (Kocks-Mecking)',
        lectureBadges: ['Physics-Based · Ma-Roters'],
        overviewHint: 'Taylor Stress & Kocks-Mecking ODE',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Taylor Passing Stress &amp; Kocks-Mecking Evolution</div>
            <div class="eq-math">$$\begin{aligned} \tau_c^\alpha &= \alpha \mu b \sqrt{\sum_{\beta} a_{\alpha\beta}\rho^\beta} \\ \dot{\rho}^\alpha &= \frac{|\dot{\gamma}^\alpha|}{b}\!\left(\frac{\sqrt{\sum_{\beta} c_{\alpha\beta}\rho^\beta}}{K} - 2 y_c \rho^\alpha\right) \end{aligned}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Orowan Thermally Activated Slip Rate</div>
            <div class="eq-math">$$\dot{\gamma}^\alpha = \rho_m^\alpha b v_0 \exp\!\left[-\frac{\Delta F}{k_B T}\!\left(1 - \left(\frac{\tau_{\mathrm{eff}}^\alpha}{\tau_{\mathrm{sol}}}\right)^p\right)^q\right]\operatorname{sgn}(\tau^\alpha)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Storage vs. recovery:</strong> forest trapping grows $\rho^\alpha$ while cross-slip annihilates dipoles within $y_c$.</li>
            <li><strong>Rate &amp; temperature:</strong> thermal activation over short-range barriers predicts $T$ and $\dot{\varepsilon}$ dependence physically.</li>
          </ul>
          <details class="math-drawer">
            <summary>6 FCC Dislocation Interaction Coefficients ($a_{\alpha\beta}$)</summary>
            <div class="math-drawer-body">
              <p>FCC $\{111\}\langle 110\rangle$ slip pairs fall into six symmetric classes: <strong>self</strong>, <strong>coplanar</strong>, <strong>Hirth lock</strong>, <strong>glissile junction</strong>, <strong>Lomer lock</strong>, and <strong>collinear</strong> (strongest annihilation junction).</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\tau_c^\alpha$`, short: 'Taylor passing stress', desc: R`Athermal forest obstacle resistance $\alpha\mu b\sqrt{\sum_\beta a_{\alpha\beta}\rho^\beta}$ on system $\alpha$.` },
          { sym: R`$\rho^\alpha, \rho_m^\alpha$`, short: 'Dislocation densities', desc: R`Total ($\rho^\alpha$) and mobile ($\rho_m^\alpha$) dislocation line lengths per unit volume ($\mathrm{m}^{-2}$).` },
          { sym: R`$a_{\alpha\beta}$`, short: 'Interaction matrix', desc: R`Dimensionless junction strength coefficients across the six FCC slip-pair interaction classes.` },
          { sym: R`$K, y_c$`, short: 'Storage & recovery', desc: R`Mean-free-path constant $K$ and critical dipole annihilation distance $y_c$ governing Stage III saturation.` },
          { sym: R`$\Delta F, \tau_{\mathrm{eff}}^\alpha$`, short: 'Activation barrier & stress', desc: R`Obstacle energy barrier $\Delta F$ and effective stress $\langle |\tau^\alpha| - \tau_c^\alpha \rangle_+$ over solid-solution threshold $\tau_{\mathrm{sol}}$.` }
        ]
      },

      // 09. BCC non-Schmid & kink-pair plasticity
      {
        id: 'bcc-non-schmid',
        partId: 'part-2',
        layout: 'split',
        labId: 'bcc-nonschmid-lab',
        title: 'BCC non-Schmid &amp; kink-pair plasticity',
        plainTitle: 'BCC non-Schmid & kink-pair plasticity',
        lectureBadges: ['Qin-Bassani · Vitek · KAA'],
        overviewHint: 'Non-Schmid & Kink-Pair Barrier',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Qin-Bassani Non-Schmid Driving Stress</div>
            <div class="eq-math">$$\tau^*_\alpha = \tau^\alpha + a_1 \tau_{\mathrm{ng}}^\alpha + a_2 \tau_{\mathrm{mr}}^\alpha + a_3 \tau_{\mathrm{cb}}^\alpha$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Kocks-Argon-Ashby Kink-Pair Enthalpy</div>
            <div class="eq-math">$$\Delta G(\tau^*_\alpha) = \Delta F_0 \left[1 - \left(\frac{\tau^*_\alpha}{\hat{\tau}_P}\right)^p\right]^q$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Non-planar screw core:</strong> threefold $\frac{1}{2}\langle 111\rangle$ core spreading produces tension-compression asymmetry.</li>
            <li><strong>Peierls lattice friction:</strong> high $\hat{\tau}_P$ drives strong thermal softening below athermal temperature $T_a$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\tau^*_\alpha$`, short: 'Effective non-Schmid stress', desc: R`Effective stress combining Schmid glide stress $\tau^\alpha$ with non-glide shear projections.` },
          { sym: R`$a_1, a_2, a_3$`, short: 'Non-Schmid weights', desc: R`Material coefficients weighting non-glide ($\tau_{\mathrm{ng}}^\alpha$) and edge/core stress components ($\tau_{\mathrm{mr}}^\alpha, \tau_{\mathrm{cb}}^\alpha$).` },
          { sym: R`$\Delta G, \Delta F_0$`, short: 'Kink-pair enthalpy', desc: R`Stress-dependent activation enthalpy $\Delta G$ and zero-stress double-kink nucleation barrier $\Delta F_0$.` },
          { sym: R`$\hat{\tau}_P, T_a$`, short: 'Peierls stress & athermal T', desc: R`Zero-Kelvin Peierls lattice barrier $\hat{\tau}_P$ and athermal transition temperature $T_a$.` }
        ]
      },

      // 10. Deformation twinning & TWIP/TRIP
      {
        id: 'twinning-trip',
        partId: 'part-2',
        layout: 'split',
        labId: 'twinning-twip-lab',
        title: 'Deformation twinning &amp; TWIP/TRIP',
        plainTitle: 'Deformation twinning & TWIP/TRIP',
        lectureBadges: ['Kalidindi (1998) · Low-SFE FCC & HCP'],
        overviewHint: 'Polar Twinning & Dynamic Hall-Petch',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Slip-Twin Plastic Velocity Gradient</div>
            <div class="eq-math">$$\mathbf{L}^p = (1 - f_{\mathrm{tw}})\sum_{\alpha} \dot{\gamma}^\alpha \mathbf{P}^\alpha + \sum_{\beta} \dot{f}^\beta \gamma_{\mathrm{tw}} \mathbf{P}_{\mathrm{tw}}^\beta$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Polar Twin Rate &amp; Dynamic Hall-Petch Path</div>
            <div class="eq-math">$$\dot{f}^\beta = \frac{\dot{\gamma}_0}{\gamma_{\mathrm{tw}}}\left(\frac{\langle \tau^\beta \rangle_+}{s_{\mathrm{tw}}^\beta}\right)^{1/m}, \qquad \Lambda_{\mathrm{tw}} = d_{\mathrm{tw}} \frac{1 - f_{\mathrm{tw}}}{f_{\mathrm{tw}}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Unidirectional shear:</strong> Macaulay bracket $\langle \tau^\beta \rangle_+$ restricts twinning strictly to forward shear polarity.</li>
            <li><strong>Dynamic Hall-Petch:</strong> twin lamellae shrink mean free path $\Lambda_{\mathrm{tw}}$, sustaining high TWIP/TRIP hardening.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$f^\beta, f_{\mathrm{tw}}$`, short: 'Twin volume fractions', desc: R`Volume fraction on twin system $\beta$ and cumulative twinned fraction $f_{\mathrm{tw}} = \sum_\beta f^\beta$.` },
          { sym: R`$\gamma_{\mathrm{tw}}$`, short: 'Characteristic twin shear', desc: R`Lattice-fixed twinning shear magnitude ($\gamma_{\mathrm{tw}} = 1/\sqrt{2}$ in FCC $\{111\}\langle 11\bar{2}\rangle$).` },
          { sym: R`$s_{\mathrm{tw}}^\beta$`, short: 'Twin resistance', desc: R`Critical resolved shear stress required to nucleate and thicken twin system $\beta$.` },
          { sym: R`$\Lambda_{\mathrm{tw}}, d_{\mathrm{tw}}$`, short: 'Twin spacing & thickness', desc: R`Mean free path $\Lambda_{\mathrm{tw}}$ between twin lamellae of average thickness $d_{\mathrm{tw}}$.` }
        ]
      },

      // 11. Cyclic plasticity & kinematic backstress
      {
        id: 'cyclic-kinematic',
        partId: 'part-2',
        layout: 'split',
        labId: 'cyclic-backstress-lab',
        title: 'Cyclic plasticity &amp; kinematic backstress',
        plainTitle: 'Cyclic plasticity & kinematic backstress',
        lectureBadges: ['Armstrong-Frederick · Chaboche'],
        overviewHint: 'Backstress & Bauschinger Loops',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Backstress-Shifted Viscoplastic Slip Rate</div>
            <div class="eq-math">$$\dot{\gamma}^\alpha = \dot{\gamma}_0 \left|\frac{\tau^\alpha - \chi^\alpha}{g^\alpha}\right|^{1/m} \operatorname{sgn}(\tau^\alpha - \chi^\alpha)$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Armstrong-Frederick Kinematic Hardening</div>
            <div class="eq-math">$$\dot{\chi}^\alpha = c\,\dot{\gamma}^\alpha - d\,\chi^\alpha |\dot{\gamma}^\alpha|$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Bauschinger effect:</strong> polarized dislocation pile-ups build internal $\chi^\alpha$, triggering early reverse flow.</li>
            <li><strong>Dynamic recovery $d$:</strong> saturates backstress at $c/d$, controlling loop shape and cyclic ratcheting.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\chi^\alpha$`, short: 'Kinematic backstress', desc: R`Directional internal shear stress on system $\alpha$ shifting the elastic domain center.` },
          { sym: R`$c, d$`, short: 'Hardening & recovery', desc: R`Direct kinematic modulus $c$ and Armstrong-Frederick dynamic recovery parameter $d$ (saturation $c/d$).` },
          { sym: R`$g^\alpha$`, short: 'Isotropic resistance', desc: R`Non-directional slip threshold expanding or contracting symmetrically during cyclic loading.` }
        ]
      },

      // 12. Strain-gradient CP & Nye tensor
      {
        id: 'gradient-gnd',
        partId: 'part-3',
        layout: 'split',
        labId: 'gnd-nye-lab',
        title: 'Strain-gradient CP &amp; Nye tensor',
        plainTitle: 'Strain-gradient CP & Nye tensor',
        lectureBadges: ['Arsenlis-Parks · Gurtin · Evers'],
        overviewHint: 'Nye Tensor & Higher-Order Microforce',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Nye Dislocation Density Tensor</div>
            <div class="eq-math">$$\boldsymbol{\Lambda} = -\bigl(\nabla \times (\mathbf{F}^p)^\top\bigr)^\top = \sum_{\alpha} \bigl(\rho_{\mathrm{G},\perp}^\alpha\,\mathbf{b}^\alpha \otimes \mathbf{t}^\alpha + \rho_{\mathrm{G},\odot}^\alpha\,\mathbf{b}^\alpha \otimes \mathbf{s}^\alpha\bigr)$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Energetic Microforce &amp; Defect Backstress</div>
            <div class="eq-math">$$\tau^\alpha - \tau_{\mathrm{back}}^\alpha = g^\alpha(\rho_S, \rho_G), \qquad \tau_{\mathrm{back}}^\alpha = -\ell_{\mathrm{en}}^2 \mu\,\nabla \cdot (\nabla_{\mathrm{sl}}\gamma^\alpha)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Geometric necessity:</strong> spatial slip gradients induce edge and screw GNDs encoded by $\boldsymbol{\Lambda}$.</li>
            <li><strong>Micro-hard grain boundaries:</strong> blocking slip ($\dot{\gamma}^\alpha = 0$) builds pile-ups and Hall-Petch size effects.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\Lambda}$`, short: 'Nye tensor', desc: R`Curl of plastic distortion $-(\nabla \times (\mathbf{F}^p)^\top)^\top$ measuring net Burgers vector per unit area.` },
          { sym: R`$\rho_{\mathrm{G},\perp}^\alpha, \rho_{\mathrm{G},\odot}^\alpha$`, short: 'Edge & screw GNDs', desc: R`Signed edge ($\perp$, line $\mathbf{t}^\alpha$) and screw ($\odot$, line $\mathbf{s}^\alpha$) GND densities on system $\alpha$.` },
          { sym: R`$\tau_{\mathrm{back}}^\alpha$`, short: 'Energetic backstress', desc: R`Long-range internal stress from gradient defect energy balancing resolved shear stress $\tau^\alpha$.` },
          { sym: R`$\ell_{\mathrm{en}}$`, short: 'Energetic length scale', desc: R`Constitutive length governing quadratic defect energy and boundary-layer width.` }
        ]
      },

      // 13. MSG continuum bridge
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
          <div class="eq-card">
            <div class="eq-card-label">Mechanism-Based Strain Gradient Flow Law</div>
            <div class="eq-math">$$\sigma_e = \sigma_Y \sqrt{f^2(\varepsilon^p) + \ell\,\eta^p}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Intrinsic Length Scale &amp; Total Dislocation Density</div>
            <div class="eq-math">$$\ell = 3 \alpha^2 \left(\frac{\mu}{\sigma_Y}\right)^2 b, \qquad \rho_T = \rho_S + \rho_G = \frac{f^2(\varepsilon^p) + \ell\,\eta^p}{\ell b}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Continuum bridge:</strong> links Taylor GND physics to $J_2$ plasticity through one intrinsic length $\ell$.</li>
            <li><strong>Micron size effects:</strong> captures micro-torsion, thin-foil bending, and indentation hardness scaling cleanly.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\sigma_e, \sigma_Y$`, short: 'Flow & yield stress', desc: R`Size-dependent effective flow stress $\sigma_e$ and macroscopic uniaxial yield strength $\sigma_Y$.` },
          { sym: R`$\ell$`, short: 'MSG intrinsic length', desc: R`Material length $3\alpha^2(\mu/\sigma_Y)^2 b$ (typically $1\text{--}10\,\mu\mathrm{m}$ for pure metals).` },
          { sym: R`$\eta^p$`, short: 'Plastic strain gradient', desc: R`Effective norm of the spatial plastic strain gradient tensor driving GND storage.` },
          { sym: R`$\rho_T$`, short: 'Total dislocation density', desc: R`Combined SSD and GND density $\rho_S + \rho_G$ entering Taylor strengthening.` }
        ]
      },

      // 14. Mean-field polycrystal homogenization
      {
        id: 'homogenization',
        partId: 'part-3',
        layout: 'compare',
        labId: 'homogenization-lab',
        title: 'Mean-field polycrystal homogenization',
        plainTitle: 'Mean-field polycrystal homogenization',
        lectureBadges: ['Sachs · Taylor · VPSC'],
        overviewHint: 'Sachs, Taylor & VPSC Bounds',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">VPSC Eshelby Interaction</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">$\dot{\boldsymbol{\varepsilon}}_g - \bar{\dot{\boldsymbol{\varepsilon}}} = -\tilde{\mathbf{M}} : (\boldsymbol{\sigma}_g - \bar{\boldsymbol{\sigma}})$</span>
            </div>
          </div>
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">Iso-Stress Lower Bound</div>
              <h3>Sachs Model</h3>
              <div class="eq-math">$$\boldsymbol{\sigma}_g = \bar{\boldsymbol{\sigma}}$$</div>
              <p>Uniform stress activates the softest slip system per grain, violating intergranular compatibility.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">Iso-Strain Upper Bound</div>
              <h3>Taylor Model</h3>
              <div class="eq-math">$$\mathbf{L}_g = \bar{\mathbf{L}}$$</div>
              <p>Uniform strain enforces compatibility via $5$ active systems; VPSC interpolates between bounds.</p>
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

      // 15. Full-field solvers: CPFEM vs. FFT spectral
      {
        id: 'full-field-solvers',
        partId: 'part-3',
        layout: 'split',
        labId: 'cpfem-vs-fft-lab',
        title: 'Full-field solvers: CPFEM vs. FFT spectral',
        plainTitle: 'Full-field solvers: CPFEM vs. FFT spectral',
        lectureBadges: ['Abaqus/MOOSE vs. DAMASK FFT'],
        overviewHint: 'CPFEM Weak Form vs. FFT Spectral',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">CPFEM Total-Lagrangian Weak Form</div>
            <div class="eq-math">$$\int_{\Omega_0} \mathbf{P} : \nabla_0 \delta\mathbf{u}\,\mathrm{d}V_0 = \int_{\partial\Omega_t} \bar{\mathbf{t}} \cdot \delta\mathbf{u}\,\mathrm{d}S_0$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Lippmann-Schwinger FFT Spectral Equation</div>
            <div class="eq-math">$$\mathbf{F}(\mathbf{x}) = \bar{\mathbf{F}} - \boldsymbol{\Gamma}^0 * \bigl(\mathbf{P}(\mathbf{F}) - \mathbb{C}^0 : \mathbf{F}\bigr)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>CPFEM versatility:</strong> resolves arbitrary component geometries, free surfaces, and mechanical contact.</li>
            <li><strong>FFT spectral speed:</strong> solves periodic voxel RVEs directly from 3D EBSD in $\mathcal{O}(N\log N)$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{P}$`, short: '1st Piola-Kirchhoff stress', desc: R`Nominal stress tensor $\mathbf{P} = J\boldsymbol{\sigma}\mathbf{F}^{-\top}$ entering reference equilibrium.` },
          { sym: R`$\delta\mathbf{u}$`, short: 'Virtual displacement', desc: R`Admissible displacement variation vanishing on Dirichlet boundaries in CPFEM.` },
          { sym: R`$\boldsymbol{\Gamma}^0, \mathbb{C}^0$`, short: 'Green operator & reference', desc: R`Periodic compatibility Green's operator $\boldsymbol{\Gamma}^0$ associated with homogeneous stiffness $\mathbb{C}^0$.` },
          { sym: R`$\bar{\mathbf{F}}$`, short: 'Macroscopic gradient', desc: R`Volume-averaged deformation gradient prescribed across a periodic spectral RVE.` }
        ]
      },

      // 16. Implicit integration & consistent tangent
      {
        id: 'time-integration',
        partId: 'part-3',
        layout: 'split',
        labId: 'cp-integrator-lab',
        title: 'Implicit integration &amp; consistent tangent',
        plainTitle: 'Implicit integration & consistent tangent',
        lectureBadges: ['Kalidindi-Bronkhorst-Anand (1992)'],
        overviewHint: 'Exponential Map & Consistent Tangent',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Volume-Preserving Exponential Map</div>
            <div class="eq-math">$$\mathbf{F}^p_{n+1} = \exp\!\left(\Delta t \sum_{\alpha} \dot{\gamma}^\alpha_{n+1}\mathbf{P}^\alpha\right)\mathbf{F}^p_n, \qquad \det\mathbf{F}^p_{n+1} = 1$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Two-Level Newton Residual &amp; Consistent Tangent</div>
            <div class="eq-math">$$\mathbf{R}_S(\mathbf{T}^*) = \mathbf{0}, \qquad \mathbb{C}^{\mathrm{alg}} = \frac{\partial \mathbf{P}_{n+1}}{\partial \mathbf{F}_{n+1}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Power-law stiffness:</strong> large exponent $1/m \in [20, 50]$ destabilizes explicit Euler under practical steps.</li>
            <li><strong>Quadratic convergence:</strong> implicit backward Euler with exact $\mathbb{C}^{\mathrm{alg}}$ preserves fast global Newton solves.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{F}^p_{n+1}$`, short: 'Updated plastic gradient', desc: R`Implicitly updated plastic deformation gradient preserving $\det\mathbf{F}^p_{n+1} = 1$ exactly via $\exp(\cdot)$.` },
          { sym: R`$\mathbf{R}_S(\mathbf{T}^*)$`, short: 'Stress residual', desc: R`Inner-loop nonlinear residual solved via Newton-Raphson for intermediate 2nd PK stress $\mathbf{T}^*$.` },
          { sym: R`$\mathbb{C}^{\mathrm{alg}}$`, short: 'Consistent tangent', desc: R`Algorithmic stiffness modulus $\partial\mathbf{P}_{n+1}/\partial\mathbf{F}_{n+1}$ ensuring quadratic global convergence.` },
          { sym: R`$\Delta t$`, short: 'Time increment', desc: R`Discrete time step size governing stability of explicit schemes and accuracy of implicit updates.` }
        ]
      },

      // 17. Selecting a crystal plasticity model
      {
        id: 'selector-workflow',
        partId: 'synthesis',
        layout: 'split',
        labId: 'model-selector-lab',
        title: 'Selecting a crystal plasticity model',
        plainTitle: 'Selecting a crystal plasticity model',
        lectureBadges: ['6-Step Modeling Checklist'],
        overviewHint: '6-Step Model Selection Guide',
        contentHtml: R`
          <ul class="point-list is-numbered">
            <li class="is-step-active" data-workflow-step="0" tabindex="0"><strong>Lattice &amp; modes:</strong> choose FCC, BCC, or HCP slip and twin systems.</li>
            <li data-workflow-step="1" tabindex="0"><strong>Hardening law:</strong> phenomenological Voce vs. dislocation-density vs. kinematic backstress.</li>
            <li data-workflow-step="2" tabindex="0"><strong>Length scale:</strong> local CP ($D \gg \ell$) vs. strain-gradient GND/MSG ($D \sim \ell$).</li>
            <li data-workflow-step="3" tabindex="0"><strong>Spatial coupling:</strong> Taylor/VPSC mean-field vs. FFT periodic RVE vs. CPFEM part.</li>
            <li data-workflow-step="4" tabindex="0"><strong>Calibration:</strong> fit uniaxial/cyclic curves, EBSD texture, or DDD/MD constants.</li>
            <li data-workflow-step="5" tabindex="0"><strong>Verification:</strong> confirm $\det\mathbf{F}^p = 1$, energy balance, and step/mesh convergence.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$D / \ell$`, short: 'Scale separation ratio', desc: R`Ratio of grain or feature size $D$ to intrinsic length $\ell$; $D \sim \ell$ requires gradient CP or MSG.` },
          { sym: R`$\mathrm{RVE}$`, short: 'Representative volume', desc: R`Periodic polycrystal volume element capturing statistically representative grain statistics.` },
          { sym: R`$\mathrm{EBSD}$`, short: 'Orientation mapping', desc: R`Electron backscatter diffraction measuring grain morphology and crystallographic texture.` },
          { sym: R`$\det\mathbf{F}^p = 1$`, short: 'Isochoric invariant', desc: R`Exact plastic volume conservation check verifying numerical slip integration integrity.` }
        ]
      },

      // 18. References & open-source tools
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References &amp; open-source tools',
        plainTitle: 'References & open-source tools',
        lead: 'Foundational crystal plasticity papers, textbooks, and open simulation platforms.',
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
      { sym: R`$\tau_c^\alpha, a_{\alpha\beta}$`, desc: R`Taylor passing stress $\alpha\mu b\sqrt{\sum_\beta a_{\alpha\beta}\rho^\beta}$ and six-class dislocation interaction matrix.`, part: 'Part II · Constitutive Models' },
      { sym: R`$K, y_c$`, desc: R`Kocks-Mecking mean-free-path storage constant $K$ and critical dipole annihilation distance $y_c$.`, part: 'Part II · Constitutive Models' },
      { sym: R`$\Delta F, \tau_{\mathrm{eff}}^\alpha$`, desc: R`Thermal activation barrier $\Delta F$ and effective shear stress $\langle |\tau^\alpha| - \tau_c^\alpha \rangle_+$.`, part: 'Part II · Constitutive Models' },
      { sym: R`$\tau^*_\alpha, a_1, a_2, a_3$`, desc: R`BCC non-Schmid effective driving stress and non-glide stress projection coefficients.`, part: 'Part II · Constitutive Models' },
      { sym: R`$\Delta G, \hat{\tau}_P, T_a$`, desc: R`Kink-pair activation enthalpy $\Delta G(\tau^*)$, Peierls barrier $\hat{\tau}_P$, and athermal temperature $T_a$.`, part: 'Part II · Constitutive Models' },
      { sym: R`$f^\beta, \gamma_{\mathrm{tw}}, \Lambda_{\mathrm{tw}}$`, desc: R`Twin volume fraction, characteristic twin shear $\gamma_{\mathrm{tw}}$, and dynamic Hall-Petch mean free path.`, part: 'Part II · Constitutive Models' },
      { sym: R`$\chi^\alpha, c, d$`, desc: R`Kinematic backstress on system $\alpha$, direct hardening modulus $c$, and dynamic recovery constant $d$.`, part: 'Part II · Constitutive Models' },

      // Part III · Scale & Solvers
      { sym: R`$\boldsymbol{\Lambda}$`, desc: R`Nye dislocation density tensor $-(\nabla \times (\mathbf{F}^p)^\top)^\top$ encoding net GND Burgers vector content.`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\rho_S, \rho_G$`, desc: R`Statistically stored (SSD) and geometrically necessary (GND) dislocation densities ($\rho_T = \rho_S + \rho_G$).`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\tau_{\mathrm{back}}^\alpha, \ell_{\mathrm{en}}$`, desc: R`Higher-order energetic defect backstress and energetic strain-gradient length scale $\ell_{\mathrm{en}}$.`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\sigma_e, \sigma_Y, \eta^p, \ell$`, desc: R`MSG flow stress, yield strength, plastic strain gradient $\eta^p$, and intrinsic length $\ell = 3\alpha^2(\mu/\sigma_Y)^2 b$.`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\tilde{\mathbf{M}}, \boldsymbol{\sigma}_g, \bar{\boldsymbol{\sigma}}$`, desc: R`VPSC Eshelby interaction tensor, grain stress $\boldsymbol{\sigma}_g$, and macroscopic average stress $\bar{\boldsymbol{\sigma}}$.`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\mathbf{P}, \boldsymbol{\Gamma}^0, \mathbb{C}^0$`, desc: R`1st Piola-Kirchhoff stress, periodic Green's operator $\boldsymbol{\Gamma}^0$, and reference stiffness $\mathbb{C}^0$ in FFT solvers.`, part: 'Part III · Scale & Solvers' },
      { sym: R`$\mathbf{R}_S(\mathbf{T}^*), \mathbb{C}^{\mathrm{alg}}$`, desc: R`Implicit inner-loop stress residual for 2nd PK stress $\mathbf{T}^*$ and consistent tangent $\partial\mathbf{P}/\partial\mathbf{F}$.`, part: 'Part III · Scale & Solvers' },

      // Selection & References
      { sym: R`$D / \ell$`, desc: R`Microstructural feature-to-intrinsic length ratio separating local CP ($D \gg \ell$) from gradient theories ($D \sim \ell$).`, part: 'Selection & References' },
      { sym: R`$\mathrm{RVE}, \mathrm{EBSD}$`, desc: R`Representative volume element for full-field polycrystal solves and electron backscatter diffraction texture data.`, part: 'Selection & References' }
    ],

    references: [
      {
        kind: 'Foundational Review',
        title: 'Micromechanics of Crystals and Polycrystals',
        citation: 'R. J. Asaro, Advances in Applied Mechanics 23, 1-115 (1983).',
        url: null
      },
      {
        kind: 'CPFEM & Open Platform',
        title: 'CPFEM Overview (2010) & DAMASK Multi-Physics Kit (2019)',
        citation: 'F. Roters et al., Acta Materialia 58, 1152-1211 (2010); F. Roters et al., Computational Materials Science 158, 420-478 (2019).',
        url: 'https://damask-multiphysics.org/',
        linkLabel: 'DAMASK'
      },
      {
        kind: 'Implicit Integration',
        title: 'Crystallographic Texture Evolution in Bulk Deformation Processing of FCC Metals',
        citation: 'S. R. Kalidindi, C. A. Bronkhorst, and L. Anand, Journal of the Mechanics and Physics of Solids 40, 537-569 (1992).',
        url: null
      },
      {
        kind: 'Dislocation Hardening',
        title: 'Physics and Phenomenology of Strain Hardening: The FCC Case',
        citation: 'U. F. Kocks and H. Mecking, Progress in Materials Science 48, 171-273 (2003).',
        url: null
      },
      {
        kind: 'Strain-Gradient MSG',
        title: 'Mechanism-Based Strain Gradient Plasticity: I. Theory',
        citation: 'H. Gao, Y. Huang, W. D. Nix, and J. W. Hutchinson, Journal of the Mechanics and Physics of Solids 47, 1239-1263 (1999).',
        url: null
      },
      {
        kind: 'Self-Consistent VPSC',
        title: 'A Self-Consistent Anisotropic Approach for Plastic Deformation and Texture Development of Polycrystals',
        citation: 'R. A. Lebensohn and C. N. Tomé, Acta Metallurgica et Materialia 41, 2611-2624 (1993).',
        url: null
      },
      {
        kind: 'Course Notes',
        title: 'Elasticity, Crystal Defects & Continuum Mechanics Notes',
        citation: 'Hanfeng Zhai, Stanford Mechanical Engineering lecture notes.',
        url: 'https://hanfengzhai.com/file/teaching/notes/elasticity_notes.pdf',
        linkLabel: 'Elasticity PDF'
      },
      {
        kind: 'Interactive Tool',
        title: 'Hydrogen-MSG Strain-Gradient Plasticity Explorer',
        citation: 'Hanfeng Zhai, interactive web simulator for mechanism-based strain-gradient plasticity.',
        url: 'https://hanfengzhai.com/HydrogenMSG.html',
        linkLabel: 'Hydrogen-MSG'
      }
    ]
  };
})();
