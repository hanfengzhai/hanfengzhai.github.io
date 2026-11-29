(function () {
  'use strict';

  const R = String.raw;
  const DECK = (window.SLIDE_DECK = window.SLIDE_DECK || {});

  DECK.DECK_DATA = {
    meta: {
      brandCode: 'DDD',
      title: 'Dislocation Dynamics',
      subtitle: 'Mesoscale physics, elastic interactions, and discrete simulation of crystal plasticity.',
      institution: 'Stanford University · Mechanical Engineering',
      kicker: 'Interactive Educational Tool',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      themeStorageKey: 'ddd_slides_theme',
      startCtaLabel: 'Start Interactive Studio →',
      canvasHint: 'Move pointer across the crystal to apply resolved shear stress to the 3D dislocation network.',
      overviewTitle: 'Dislocation Dynamics Studio (18 Slides)',
      closingKicker: 'Educational Tools · Dislocation Dynamics',
      closingHeading: 'Explore & Experiment.',
      closingSub: 'Manipulate every live simulation, press S for notation, G for the 18-slide grid, or T to switch Studio and Paper themes.',
      links: [
        { label: 'Defects Notes (PDF)', url: '/file/teaching/notes/defects_notes.pdf' },
        { label: 'Elasticity Slides', url: '/file/teaching/intros/me340/' },
        { label: 'FEA Slides', url: '/file/teaching/intros/me335/' },
        { label: 'All Notes', url: '/note' }
      ],
      siteHomeUrl: 'https://hanfengzhai.com/'
    },

    parts: {
      intro: { label: 'Overview', shortLabel: 'Intro' },
      'part-1': { label: 'Part I · Geometry & Fields', shortLabel: 'Part I · Fields' },
      'part-2': { label: 'Part II · Motion & Reactions', shortLabel: 'Part II · Motion' },
      'part-3': { label: 'Part III · DDD Algorithms', shortLabel: 'Part III · Algorithms' },
      'part-4': { label: 'Part IV · Hardening & Continuum', shortLabel: 'Part IV · Collective' },
      synthesis: { label: 'Multiscale Synthesis', shortLabel: 'Synthesis' }
    },

    slides: [
      // 01. Hero
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-dislocation-network',
        title: 'Dislocation Dynamics',
        plainTitle: 'Dislocation Dynamics',
        subtitle: 'Mesoscale physics, elastic interactions, and discrete simulation of crystal plasticity.',
        overviewHint: '3D Network & Overview',
        symbols: []
      },

      // 02. Studio Roadmap
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Studio Roadmap',
        plainTitle: 'Studio Roadmap',
        lead: 'Four modules from single-line elasticity to collective crystal plasticity.',
        overviewHint: '4 Studio Modules',
        outlineItems: [
          {
            partId: 'part-1',
            partTag: 'Part I · Slides 03-06',
            title: 'Geometry & Fields',
            summary: R`Burgers circuits, FCC $\{111\}\langle 110\rangle$ slip, non-singular Volterra stress, Peierls cores, and Peach-Koehler forces.`,
            targetId: 'burgers-crystal'
          },
          {
            partId: 'part-2',
            partTag: 'Part II · Slides 07-10',
            title: 'Motion & Reactions',
            summary: R`FCC drag and BCC kink-pair kinetics, Frank-Read multiplication, Orowan bypass, junctions, cross-slip, and climb.`,
            targetId: 'mobility-laws'
          },
          {
            partId: 'part-3',
            partTag: 'Part III · Slides 11-14',
            title: 'DDD Algorithms',
            summary: R`Nodal remeshing, Kirchhoff conservation, Fast Multipole and spectral FFT stress, stiff integration, and image forces.`,
            targetId: 'ddd-discretization'
          },
          {
            partId: 'part-4',
            partTag: 'Part IV · Slides 15-17',
            title: 'Hardening & Continuum',
            summary: R`Taylor hardening, Kocks-Mecking evolution, link-length statistics $P(\ell)$, Nye tensor fields, and multiscale DDD-CPFEM.`,
            targetId: 'taylor-kocks-mecking'
          }
        ],
        symbols: []
      },

      // 03. Burgers Vector & Slip Geometry
      {
        id: 'burgers-crystal',
        partId: 'part-1',
        layout: 'split',
        labId: 'burgers-circuit-lab',
        title: 'Burgers Vector &amp; Slip Geometry',
        plainTitle: 'Burgers Vector & Slip Geometry',
        lectureBadges: ['I.1 · Topology & FCC {111}<110>'],
        overviewHint: 'Burgers Circuit & FCC Slip',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Burgers Circuit &amp; Character Angle</div>
            <div>$$\mathbf{b} = \oint_C \mathrm{d}\mathbf{u}, \qquad \cos\theta = \hat{\mathbf{b}}\cdot\hat{\boldsymbol{\xi}}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Elastic Self-Energy per Unit Length</div>
            <div>$$E(\theta) = \frac{\mu b^2}{4\pi}\frac{1 - \nu\cos^2\theta}{1 - \nu}\ln\!\left(\frac{R}{r_0}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Topological invariant:</strong> $\mathbf{b}$ stays constant along a continuous dislocation line; slip plane normal is $\mathbf{n} = (\boldsymbol{\xi}\times\mathbf{b})/|\boldsymbol{\xi}\times\mathbf{b}|$.</li>
            <li><strong>Edge vs. screw character:</strong> $\theta = 90^\circ$ ($\mathbf{b}\perp\boldsymbol{\xi}$) confines glide to one plane; $\theta = 0^\circ$ ($\mathbf{b}\parallel\boldsymbol{\xi}$) enables cross-slip.</li>
            <li><strong>FCC slip systems:</strong> 12 close-packed $\{111\}\langle 110\rangle$ systems minimize $b = a_0/\sqrt{2}$ and elastic line energy $E \propto \mu b^2$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{b}$`, short: 'Burgers vector', desc: R`Topological closure failure $\oint_C \mathrm{d}\mathbf{u}$ quantifying the lattice displacement jump across the slip plane.` },
          { sym: R`$\boldsymbol{\xi}$`, short: 'Line tangent', desc: R`Unit tangent vector orienting the dislocation curve and fixing the FS/RH Burgers sign convention.` },
          { sym: R`$\theta$`, short: 'Character angle', desc: R`Angle between $\hat{\mathbf{b}}$ and $\hat{\boldsymbol{\xi}}$ ($\theta = 0^\circ$ screw, $\theta = 90^\circ$ edge).` },
          { sym: R`$E(\theta)$`, short: 'Line energy', desc: R`Elastic strain energy per unit length scaling with $\mu b^2 (1 - \nu\cos^2\theta)/(1 - \nu)$.` }
        ]
      },

      // 04. Volterra & Non-Singular Stress Fields
      {
        id: 'elastic-fields',
        partId: 'part-1',
        layout: 'compare',
        labId: 'stress-field-lab',
        title: 'Volterra &amp; Non-Singular Stress Fields',
        plainTitle: 'Volterra & Non-Singular Stress Fields',
        lectureBadges: ['I.2 · Continuum Elasticity & Cai (2006)'],
        overviewHint: 'Edge, Screw & Cai Core',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Cai et al. (2006) Regularization ($r_a = \sqrt{r^2 + a^2}$)</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">$\tilde{w}(R) = \frac{15a^4}{8\pi(R^2+a^2)^{7/2}},$</span>
              <span class="eq-token">$\sigma_{xy}^{\mathrm{ns}} = \frac{\mu b}{2\pi(1-\nu)}\frac{x(x^2-y^2+a^2)}{r_a^4},$</span>
              <span class="eq-token">$\sigma_{\theta z}^{\mathrm{ns}} = \frac{\mu b}{2\pi}\frac{r}{r_a^2}\!\left(1 + \frac{a^2}{r_a^2}\right)$</span>
            </div>
          </div>
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">Plane Strain · $\mathbf{b} \perp \boldsymbol{\xi}$</div>
              <h3>Edge Dislocation</h3>
              <div>$$\sigma_{xy} = \frac{\mu b}{2\pi(1-\nu)}\frac{x(x^2 - y^2)}{r^4}, \quad \sigma_{xx} = -\frac{\mu b}{2\pi(1-\nu)}\frac{y(3x^2 + y^2)}{r^4}$$</div>
              <p>Compression above the slip plane ($y \gt 0$) and tension below ($y \lt 0$) couple to solute size misfit.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">Anti-Plane Shear · $\mathbf{b} \parallel \boldsymbol{\xi}$</div>
              <h3>Screw Dislocation</h3>
              <div>$$\sigma_{\theta z} = \frac{\mu b}{2\pi r}, \qquad \sigma_{xz} = -\frac{\mu b}{2\pi}\frac{y}{r^2}, \qquad \sigma_{yz} = \frac{\mu b}{2\pi}\frac{x}{r^2}$$</div>
              <p>Pure axisymmetric shear with zero hydrostatic stress ($\mathrm{tr}\,\boldsymbol{\sigma} = 0$); finite $a$ removes the $1/r$ core divergence.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$a, r_a$`, short: 'Core radius & distance', desc: R`Isotropic Burgers spreading width $a$ and regularized radial distance $r_a = \sqrt{r^2 + a^2}$ in Cai et al. (2006).` },
          { sym: R`$\sigma_{xy}, \sigma_{xx}$`, short: 'Edge stress components', desc: R`Plane-strain glide shear and normal stress fields of an edge dislocation along $z$ with $\mathbf{b} = (b,0,0)$.` },
          { sym: R`$\sigma_{\theta z}$`, short: 'Screw shear stress', desc: R`Axisymmetric anti-plane shear field of a straight screw dislocation along $z$.` },
          { sym: R`$\mu, \nu$`, short: 'Elastic moduli', desc: R`Isotropic shear modulus $\mu$ and Poisson's ratio $\nu$ governing elastic interactions.` }
        ]
      },

      // 05. Peierls Core & Shockley Partials
      {
        id: 'peierls-partials',
        partId: 'part-1',
        layout: 'split',
        labId: 'peierls-partial-lab',
        title: 'Peierls Core &amp; Shockley Partials',
        plainTitle: 'Peierls Core & Shockley Partials',
        lectureBadges: ['I.3 · Core Width & Stacking Faults'],
        overviewHint: 'Peierls Barrier & Partials',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Peierls-Nabarro Core &amp; Lattice Friction</div>
            <div>$$\begin{aligned} \phi(x) &= \frac{b}{\pi}\arctan\!\left(\frac{x}{w}\right) + \frac{b}{2}, \qquad w = \frac{d}{2(1-\nu)} \\ \tau_P &\approx \frac{2\mu}{1-\nu}\exp\!\left(-\frac{2\pi w}{b}\right) \end{aligned}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">FCC Shockley Dissociation &amp; Equilibrium Width</div>
            <div>$$\begin{aligned} \tfrac{a_0}{2}[1\bar{1}0] &\to \tfrac{a_0}{6}[2\bar{1}\bar{1}] + \tfrac{a_0}{6}[1\bar{2}1] \\ d_{\mathrm{eq}} &= \frac{\mu b_p^2}{8\pi \gamma_{\mathrm{sf}}}\frac{2-\nu}{1-\nu}\!\left(1 - \frac{2\nu\cos 2\beta}{2-\nu}\right) \end{aligned}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Exponential core sensitivity:</strong> wide close-packed cores ($w \gtrsim b$) yield $\tau_P \sim 10^{-5}\mu$ in FCC; narrow BCC screw cores yield $\tau_P \sim 10^{-2}\mu$.</li>
            <li><strong>Frank energy reduction:</strong> splitting into two Shockley partials lowers elastic energy ($2b_p^2 = \frac{2}{3}b^2 \lt b^2$) bound by stacking fault energy $\gamma_{\mathrm{sf}}$.</li>
            <li><strong>Character dependence:</strong> edge partials ($\beta = 90^\circ$) separate wider than screw partials ($\beta = 0^\circ$), raising cross-slip constriction barriers at low $\gamma_{\mathrm{sf}}$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\phi(x), w$`, short: 'Disregistry & core width', desc: R`Slip disregistry across the glide plane and Peierls-Nabarro core half-width $w = d/[2(1-\nu)]$.` },
          { sym: R`$\tau_P$`, short: 'Peierls stress', desc: R`Intrinsic zero-Kelvin lattice resistance to rigid dislocation translation across atomic rows.` },
          { sym: R`$\gamma_{\mathrm{sf}}$`, short: 'Stacking fault energy', desc: R`Area energy penalty of the intrinsic FCC stacking fault ribbon separating Shockley partials.` },
          { sym: R`$d_{\mathrm{eq}}, \beta$`, short: 'Partial spacing & angle', desc: R`Equilibrium separation between Shockley partials of magnitude $b_p = b/\sqrt{3}$ at full-dislocation angle $\beta$.` }
        ]
      },

      // 06. Peach-Koehler Force & Line Tension
      {
        id: 'peach-koehler',
        partId: 'part-1',
        layout: 'split',
        labId: 'peach-koehler-lab',
        title: 'Peach-Koehler Force &amp; Line Tension',
        plainTitle: 'Peach-Koehler Force & Line Tension',
        lectureBadges: ['I.4 · Configurational Forces'],
        overviewHint: 'PK Force & Line Tension',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Peach-Koehler Force &amp; Glide/Climb Split</div>
            <div>$$\mathbf{f}_{\mathrm{PK}} = (\boldsymbol{\sigma}\cdot\mathbf{b})\times\boldsymbol{\xi}, \qquad f_{\mathrm{glide}} = \tau_{\mathrm{rss}}\,b, \qquad f_{\mathrm{climb}} = -\sigma_n\,b$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Line Tension Restoring Force</div>
            <div>$$f_{\mathrm{LT}} = -\mathcal{T}\,\kappa, \qquad \mathcal{T}(\theta) = E(\theta) + \frac{\mathrm{d}^2 E}{\mathrm{d}\theta^2} \approx \frac{\mu b^2}{4\pi}\ln\!\left(\frac{R}{r_0}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Configurational driving force:</strong> $\mathbf{f}_{\mathrm{PK}} = -\delta \Pi / \delta \mathbf{r}$ acts strictly perpendicular to $\boldsymbol{\xi}$ and measures elastic energy release per swept area.</li>
            <li><strong>Glide vs. climb projection:</strong> resolved shear $\tau_{\mathrm{rss}} = \mathbf{n}\cdot\boldsymbol{\sigma}\cdot\hat{\mathbf{b}}$ drives conservative glide; normal stress $\sigma_n$ drives vacancy climb.</li>
            <li><strong>Orientation stiffness:</strong> the de Wit-Koehler curvature term $E + E''$ makes screw segments ($\theta = 0^\circ$) stiffer against bowing than edge segments.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{f}_{\mathrm{PK}}$`, short: 'Peach-Koehler force', desc: R`Configurational force per unit length $(\boldsymbol{\sigma}\cdot\mathbf{b})\times\boldsymbol{\xi}$ acting on a dislocation element.` },
          { sym: R`$\tau_{\mathrm{rss}}$`, short: 'Resolved shear stress', desc: R`Stress tensor projected onto the slip plane normal $\mathbf{n}$ and slip direction $\hat{\mathbf{b}}$.` },
          { sym: R`$\mathcal{T}$`, short: 'Line tension', desc: R`Effective curvature stiffness $E(\theta) + E''(\theta)$ resisting bowing of a curved dislocation line.` },
          { sym: R`$\kappa$`, short: 'Local curvature', desc: R`Inverse radius of curvature $1/R$ of a bowed dislocation segment in its glide plane.` }
        ]
      },

      // 07. Mobility Laws: Drag vs. Kink Pairs
      {
        id: 'mobility-laws',
        partId: 'part-2',
        layout: 'split',
        labId: 'mobility-law-lab',
        title: 'Mobility Laws: Drag vs. Kink Pairs',
        plainTitle: 'Mobility Laws: Drag vs. Kink Pairs',
        lectureBadges: ['II.1 · FCC vs. BCC Kinetics'],
        overviewHint: 'FCC Drag & BCC Kinks',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Overdamped Mobility &amp; FCC Phonon Drag</div>
            <div>$$\mathbf{v} = \mathcal{M}(\boldsymbol{\sigma}, \mathbf{b}, \boldsymbol{\xi}, T)\,\mathbf{f}_{\mathrm{PK}}, \qquad v_{\mathrm{FCC}} = \frac{\tau b}{B(T)} \;\lt\; c_s$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">BCC Screw Thermal Kink-Pair Activation</div>
            <div>$$v_{\mathrm{BCC}} = v_0 \exp\!\left(-\frac{\Delta G(\tau)}{k_B T}\right), \qquad \Delta G(\tau) = \Delta G_0\!\left[1 - \left(\frac{\tau}{\tau_P}\right)^p\right]^q$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Overdamped kinetics:</strong> tiny effective dislocation mass allows steady velocity within picoseconds, mapping nodal force directly to velocity.</li>
            <li><strong>FCC viscous drag:</strong> thermal phonon scattering gives linear drag $B(T) \propto T$ up to the elastic shear-wave radiation limit $c_s$.</li>
            <li><strong>BCC screw sluggishness:</strong> compact non-planar $\frac{1}{2}\langle 111\rangle$ cores glide by thermally activated kink pairs ($p \approx 0.5\text{-}0.8$, $q \approx 1.2\text{-}1.5$), producing strong $T$ and $\dot{\varepsilon}$ sensitivity.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathcal{M}$`, short: 'Mobility operator', desc: R`Crystal- and character-dependent kinetic law mapping Peach-Koehler force $\mathbf{f}_{\mathrm{PK}}$ to glide velocity $\mathbf{v}$.` },
          { sym: R`$B(T)$`, short: 'Phonon drag', desc: R`Viscous drag coefficient (Pa·s) scaling linearly with temperature in high-symmetry FCC metals.` },
          { sym: R`$c_s$`, short: 'Shear wave speed', desc: R`Transverse elastic wave velocity $\sqrt{\mu/\rho_{\mathrm{mass}}}$ bounding subsonic dislocation glide.` },
          { sym: R`$\Delta G(\tau)$`, short: 'Kink-pair enthalpy', desc: R`Stress-dependent activation free enthalpy governing thermally activated BCC screw glide.` },
          { sym: R`$k_B T$`, short: 'Thermal energy', desc: R`Boltzmann constant times absolute temperature controlling Arrhenius escape rates.` }
        ]
      },

      // 08. Frank-Read Sources & Orowan Bowing
      {
        id: 'frank-read',
        partId: 'part-2',
        layout: 'split',
        labId: 'frank-read-lab',
        title: 'Frank-Read Sources &amp; Orowan Bowing',
        plainTitle: 'Frank-Read Sources & Orowan Bowing',
        lectureBadges: ['II.2 · Multiplication & Bypass'],
        overviewHint: 'Frank-Read & Orowan Loop',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Equilibrium Bowing &amp; Critical Source Stress</div>
            <div>$$R = \frac{\mathcal{T}}{\tau b}, \qquad \tau_c = \frac{2\mathcal{T}}{b L} \approx \frac{\mu b}{L}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Orowan Precipitate Bypass Strengthening</div>
            <div>$$\Delta\tau_{\mathrm{Or}} = \frac{\mu b}{L - D}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Critical semicircle:</strong> for $\tau \lt \tau_c$, line tension stabilizes a bowed arc; once $R = L/2$, the segment expands unstably and pinches off a closed loop.</li>
            <li><strong>Self-regenerating multiplication:</strong> each pinch-off restores the original pinned link $L$, multiplying line length and plastic strain rapidly.</li>
            <li><strong>Orowan dispersion hardening:</strong> unshearable precipitates of diameter $D$ and spacing $L$ leave residual Orowan loops that further narrow the open channel.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$R$`, short: 'Bowing radius', desc: R`Equilibrium arc radius $\mathcal{T}/(\tau b)$ set by balancing Peach-Koehler force against line tension.` },
          { sym: R`$L$`, short: 'Pinned link length', desc: R`Distance between pinning junctions or center-to-center obstacle spacing along the slip plane.` },
          { sym: R`$\tau_c$`, short: 'Source activation stress', desc: R`Critical resolved shear stress $2\mathcal{T}/(bL)$ triggering unstable Frank-Read loop emission.` },
          { sym: R`$\Delta\tau_{\mathrm{Or}}, D$`, short: 'Orowan stress & size', desc: R`Strengthening increment $\mu b/(L-D)$ required to bow past impenetrable precipitates of diameter $D$.` }
        ]
      },

      // 09. Dipoles & Forest Junctions
      {
        id: 'interactions-junctions',
        partId: 'part-2',
        layout: 'split',
        labId: 'junction-lab',
        title: 'Dipoles &amp; Forest Junctions',
        plainTitle: 'Dipoles & Forest Junctions',
        lectureBadges: ['II.3 · Short-Range Reactions'],
        overviewHint: 'Dipoles & FCC Junctions',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Edge Dipole Passing Stress &amp; Frank Criterion</div>
            <div>$$\tau_{\mathrm{pass}} = \frac{\mu b}{8\pi(1-\nu)\,h}, \qquad \mathbf{b}_3 = \mathbf{b}_1 + \mathbf{b}_2, \quad b_3^2 \lt b_1^2 + b_2^2$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Dipole trapping:</strong> opposite-sign edge dislocations on parallel planes separated by $h$ lock at $45^\circ$ until $\tau \gt \tau_{\mathrm{pass}}$.</li>
            <li><strong>Four FCC binary junctions:</strong> Lomer-Cottrell (sessile lock), Glissile (mobile on a third $\{111\}$ plane), Hirth (weak orthogonal lock), and Collinear (annihilation, strongest hardening).</li>
            <li><strong>Zipping &amp; unzipping:</strong> elastic energy savings zip intersecting forest lines into stable junctions whose unzipping stress sets Taylor hardening.</li>
          </ul>
          <details class="math-drawer">
            <summary>FCC $\{111\}\langle 110\rangle$ Binary Reaction Burgers Sums</summary>
            <div class="math-drawer-body">
              <p><strong>Collinear:</strong> $\mathbf{b}_1 + \mathbf{b}_2 = \mathbf{0}$ (complete segment annihilation).</p>
              <p><strong>Lomer-Cottrell:</strong> $\frac{a_0}{2}[10\bar{1}] + \frac{a_0}{2}[011] = \frac{a_0}{2}[110]$ on sessile $(001)$.</p>
              <p><strong>Glissile:</strong> resultant $\mathbf{b}_3$ lies inside an active $\{111\}$ slip plane.</p>
              <p><strong>Hirth:</strong> $\frac{a_0}{2}[01\bar{1}] + \frac{a_0}{2}[011] = a_0[010]$ on $(001)$ ($b_3^2 = b_1^2 + b_2^2$, weakly stabilized by line tension).</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\tau_{\mathrm{pass}}$`, short: 'Dipole passing stress', desc: R`Minimum shear stress $\mu b/[8\pi(1-\nu)h]$ needed to separate an edge dipole.` },
          { sym: R`$h$`, short: 'Dipole plane height', desc: R`Perpendicular separation between parallel slip planes of two opposite-sign dislocations.` },
          { sym: R`$\mathbf{b}_3$`, short: 'Junction Burgers vector', desc: R`Conserved sum $\mathbf{b}_1 + \mathbf{b}_2$ formed when two forest dislocations react.` },
          { sym: R`$a_0$`, short: 'Lattice parameter', desc: R`Cubic unit cell edge length defining FCC slip vector magnitude $b = a_0/\sqrt{2}$.` }
        ]
      },

      // 10. Cross-Slip & Climb Recovery
      {
        id: 'cross-slip-climb',
        partId: 'part-2',
        layout: 'compare',
        labId: 'cross-slip-lab',
        title: 'Cross-Slip &amp; Climb Recovery',
        plainTitle: 'Cross-Slip & Climb Recovery',
        lectureBadges: ['II.4 · Out-of-Plane Motion'],
        overviewHint: 'Cross-Slip vs. Climb',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Out-of-Plane Escape Mechanisms</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">$\text{Screw } (\mathbf{b}\parallel\boldsymbol{\xi}): \text{ conservative cross-slip},$</span>
              <span class="eq-token">$\text{Edge } (\mathbf{b}\perp\boldsymbol{\xi}): \text{ vacancy-mediated climb}$</span>
            </div>
          </div>
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">Conservative · Friedel-Escaig Constriction</div>
              <h3>Screw Cross-Slip</h3>
              <div>$$\nu_{\mathrm{cs}} = \nu_0 \frac{L}{L_0}\exp\!\left(-\frac{\Delta H_{\mathrm{cs}}(\gamma_{\mathrm{sf}}, \tau_E, \tau_{\mathrm{cs}})}{k_B T}\right)$$</div>
              <p>Shockley partials constrict to redissociate onto an intersecting $\{111\}$ plane; Escaig stress $\tau_E$ narrows $d_{\mathrm{eq}}$ while $\tau_{\mathrm{cs}}$ drives glide.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">Non-Conservative · Vacancy Diffusion</div>
              <h3>Edge Vacancy Climb</h3>
              <div>$$\Delta\mu = k_B T\ln\!\left(\frac{c_v}{c_v^{\mathrm{eq}}}\right) + \frac{f_c\,\Omega}{b}, \qquad v_c \propto \frac{D_v\,c_v^{\mathrm{eq}}}{b}\,\frac{\Delta\mu}{k_B T}$$</div>
              <p>Vacancy absorption or emission shifts the extra half-plane normal to glide, controlling high-temperature creep and dipole annihilation.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\Delta H_{\mathrm{cs}}$`, short: 'Cross-slip barrier', desc: R`Thermal activation enthalpy for Friedel-Escaig partial constriction and redissociation.` },
          { sym: R`$\tau_E, \tau_{\mathrm{cs}}$`, short: 'Escaig & cross-slip stress', desc: R`Non-glide Escaig stress tuning partial width and resolved shear stress on the cross-slip plane.` },
          { sym: R`$f_c$`, short: 'Climb force', desc: R`Out-of-plane Peach-Koehler normal force $-\sigma_n b$ driving vacancy chemical potential shift.` },
          { sym: R`$c_v / c_v^{\mathrm{eq}}$`, short: 'Vacancy supersaturation', desc: R`Ratio of local vacancy concentration to thermal equilibrium concentration.` },
          { sym: R`$D_v, \Omega$`, short: 'Diffusivity & atomic vol.', desc: R`Vacancy diffusion coefficient $D_v(T)$ and atomic volume $\Omega$ governing climb mobility.` }
        ]
      },

      // 11. Nodal Discretization & Remeshing
      {
        id: 'ddd-discretization',
        partId: 'part-3',
        layout: 'split',
        labId: 'ddd-mesh-lab',
        title: 'Nodal Discretization &amp; Remeshing',
        plainTitle: 'Nodal Discretization & Remeshing',
        lectureBadges: ['III.1 · Parametric Line Networks'],
        overviewHint: 'Nodal Mesh & Kirchhoff Law',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Nodal Force Projection &amp; Kirchhoff Burgers Law</div>
            <div>$$\mathbf{F}_i = \sum_{e \ni i}\int_e N_i(s)\,\mathbf{f}_{\mathrm{PK}}(s)\,\mathrm{d}s, \qquad \sum_{e \ni i}\mathbf{b}_e = \mathbf{0}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Adaptive Remeshing Controls</div>
            <div>$$\ell_{\min} \le \ell_e \le \ell_{\max}, \qquad A_{\triangle} = \tfrac{1}{2}\bigl|(\mathbf{r}_j - \mathbf{r}_i)\times(\mathbf{r}_k - \mathbf{r}_i)\bigr|$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Parametric line network:</strong> curved dislocation lines are discretized into straight segments joining 2-arm mesh nodes and multi-arm junction nodes.</li>
            <li><strong>Exact Burgers conservation:</strong> enforcing $\sum_{e\ni i}\mathbf{b}_e = \mathbf{0}$ at every node maintains a closed, solenoidal network across all topological operations.</li>
            <li><strong>Mesh adaptivity:</strong> bisect segments exceeding $\ell_{\max}$ or curvature area threshold $A_{\max}$; coarsen collinear segments below $\ell_{\min}$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{F}_i$`, short: 'Nodal force vector', desc: R`Lumped configurational force at discretization node $i$ integrated over all attached segments $e \ni i$.` },
          { sym: R`$N_i(s)$`, short: 'Segment shape function', desc: R`Linear parametric interpolation weight along arc coordinate $s$ projecting distributed $\mathbf{f}_{\mathrm{PK}}(s)$ to endpoints.` },
          { sym: R`$\sum \mathbf{b}_e = \mathbf{0}$`, short: 'Kirchhoff conservation', desc: R`Zero net Burgers vector sum over all outgoing segments at every network node.` },
          { sym: R`$\ell_{\min}, \ell_{\max}$`, short: 'Remeshing bounds', desc: R`Minimum and maximum allowed segment lengths balancing curvature resolution against time-step stiffness.` }
        ]
      },

      // 12. Long-Range Stress: Direct, FMM & FFT
      {
        id: 'long-range-stress',
        partId: 'part-3',
        layout: 'split',
        labId: 'fmm-stress-lab',
        title: 'Long-Range Stress: Direct, FMM &amp; FFT',
        plainTitle: 'Long-Range Stress: Direct, FMM & FFT',
        lectureBadges: ['III.2 · Fast Multipole & Spectral'],
        overviewHint: 'Direct O(N²), FMM O(N), FFT',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Elastic Superposition &amp; Multipole Acceptance</div>
            <div>$$\boldsymbol{\sigma}(\mathbf{x}) = \boldsymbol{\sigma}^{\mathrm{ext}} + \sum_{j=1}^{N}\boldsymbol{\sigma}_j^{\mathrm{ns}}(\mathbf{x}; a), \qquad \frac{s}{r} \lt \theta_{\mathrm{MAC}}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Asymptotic Complexity Scaling</div>
            <div>$$\text{Direct: }\mathcal{O}(N^2) \quad\longrightarrow\quad \text{FMM: }\mathcal{O}(N) \quad\big|\quad \text{FFT: }\mathcal{O}(M\log M)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Pairwise $1/r$ bottleneck:</strong> direct non-singular segment-to-segment summation scales as $\mathcal{O}(N^2)$ and limits dense strain-hardening networks.</li>
            <li><strong>Octree Fast Multipole (FMM):</strong> computes near-field neighbors analytically and compresses well-separated boxes ($s/r \lt \theta_{\mathrm{MAC}}$) via multipole-to-local Taylor expansions in $\mathcal{O}(N)$.</li>
            <li><strong>Spectral FFT elasticity:</strong> regularizes plastic eigenstrain onto an $M$-voxel grid and evaluates the Fourier Green operator $\hat{\boldsymbol{\Gamma}}(\mathbf{k})$ in $\mathcal{O}(M\log M)$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\sigma}_j^{\mathrm{ns}}$`, short: 'Segment stress kernel', desc: R`Closed-form Cai (2006) non-singular elastic stress field generated by straight segment $j$.` },
          { sym: R`$N, M$`, short: 'Segments & grid size', desc: R`Total number of dislocation segments $N$ and 3D FFT grid voxels $M$ setting solver cost.` },
          { sym: R`$\theta_{\mathrm{MAC}}$`, short: 'Acceptance ratio', desc: R`Octree multipole criterion $s/r \lt \theta_{\mathrm{MAC}}$ separating analytical near-field from far-field expansions.` },
          { sym: R`$\hat{\boldsymbol{\Gamma}}(\mathbf{k})$`, short: 'Spectral Green operator', desc: R`Wavevector-space Eshelby-Green operator solving periodic equilibrium in Fourier space.` }
        ]
      },

      // 13. Time Integration & Topology Rules
      {
        id: 'time-topology',
        partId: 'part-3',
        layout: 'split',
        labId: 'ddd-sim-lab',
        title: 'Time Integration &amp; Topology Rules',
        plainTitle: 'Time Integration & Topology Rules',
        lectureBadges: ['III.3 · Stiff Subcycling & Collisions'],
        overviewHint: 'Trapezoid Integrator & Collisions',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Overdamped Nodal ODE &amp; Implicit Trapezoid Step</div>
            <div>$$\dot{\mathbf{r}}_i = \mathcal{M}_i(\mathbf{F}_i), \qquad \mathbf{r}_i^{n+1} = \mathbf{r}_i^n + \frac{\Delta t}{2}\bigl(\mathbf{v}_i^n + \mathbf{v}_i^{n+1}\bigr)$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Adaptive Time-Step &amp; Subcycling Control</div>
            <div>$$\Delta t \le \min\!\left(\frac{\Delta r_{\max}}{v_{\max}},\; \Delta t_{\mathrm{coll}},\; \Delta t_{\mathrm{err}}\right)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Stiff local interactions:</strong> closely spaced segments produce large $1/r$ gradients; implicit trapezoidal updates and force-group subcycling prevent oscillations.</li>
            <li><strong>Collision &amp; annihilation:</strong> proximity detection merges approaching lines within capture radius $r_{\mathrm{ann}}$ to form junctions or annihilate dipoles.</li>
            <li><strong>Multi-node splitting:</strong> trial virtual-work evaluations split high-connectivity nodes whenever dissipation power $\sum \mathbf{F}_i\cdot\mathbf{v}_i$ increases.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{r}_i, \mathbf{v}_i$`, short: 'Node state & velocity', desc: R`3D position and overdamped velocity of discretization node $i$ at time level $n$.` },
          { sym: R`$\Delta t$`, short: 'Adaptive time step', desc: R`Integration step bounded by maximum nodal displacement, collision distance, and error tolerance.` },
          { sym: R`$\Delta r_{\max}$`, short: 'Max displacement cap', desc: R`Upper limit on nodal motion per time step preserving integration stability.` },
          { sym: R`$r_{\mathrm{ann}}$`, short: 'Capture radius', desc: R`Critical segment-to-segment distance triggering topological merging or dipole annihilation.` }
        ]
      },

      // 14. Boundary Conditions & Image Stress
      {
        id: 'boundaries-surfaces',
        partId: 'part-3',
        layout: 'split',
        labId: 'image-stress-lab',
        title: 'Boundary Conditions &amp; Image Stress',
        plainTitle: 'Boundary Conditions & Image Stress',
        lectureBadges: ['III.4 · Finite Domains & DDD-FEM'],
        overviewHint: 'Image Forces & DDD-FEM',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">DDD-FEM Boundary Superposition</div>
            <div>$$\boldsymbol{\sigma} = \boldsymbol{\sigma}^{\infty} + \hat{\boldsymbol{\sigma}}^{\mathrm{FEM}}, \qquad \hat{\boldsymbol{\sigma}}^{\mathrm{FEM}}\cdot\mathbf{n} = \mathbf{t}_0 - \boldsymbol{\sigma}^{\infty}\cdot\mathbf{n} \;\;\text{on } \partial\Omega$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Half-Space Image Force &amp; Bi-Material Contrast</div>
            <div>$$f_{\mathrm{img}}^{\mathrm{screw}} = -\frac{\mu b^2}{4\pi d}, \qquad f_{\mathrm{img}}^{\mathrm{edge}} = -\frac{\mu b^2}{4\pi(1-\nu)d}, \qquad K_{\mu} = \frac{\mu_2 - \mu_1}{\mu_2 + \mu_1}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Periodic bulk cells:</strong> periodic boundary conditions with far-field image sums represent bulk crystals while preventing finite-box artifacts.</li>
            <li><strong>Free surfaces &amp; micro-pillars:</strong> image attraction pulls dislocations out of free boundaries ($K_\mu = -1$), inducing dislocation starvation and size effects.</li>
            <li><strong>Bi-material interfaces:</strong> modulus contrast $K_\mu$ repels dislocations from stiffer phases ($\mu_2 \gt \mu_1$) and attracts them toward softer coatings.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\hat{\boldsymbol{\sigma}}^{\mathrm{FEM}}$`, short: 'Image correction field', desc: R`Smooth finite-element stress solution canceling unwanted infinite-medium tractions on $\partial\Omega$.` },
          { sym: R`$f_{\mathrm{img}}$`, short: 'Image force', desc: R`Configurational force per unit length exerted on a dislocation by a free surface or phase interface.` },
          { sym: R`$d$`, short: 'Surface standoff', desc: R`Perpendicular distance from the dislocation core to a free surface or bi-material boundary.` },
          { sym: R`$K_\mu$`, short: 'Modulus contrast factor', desc: R`Dimensionless shear modulus mismatch $(\mu_2 - \mu_1)/(\mu_2 + \mu_1)$ setting interface repulsion or attraction.` }
        ]
      },

      // 15. Taylor Hardening & Link Statistics
      {
        id: 'taylor-kocks-mecking',
        partId: 'part-4',
        layout: 'split',
        labId: 'hardening-lab',
        title: 'Taylor Hardening &amp; Link Statistics',
        plainTitle: 'Taylor Hardening & Link Statistics',
        lectureBadges: ['IV.1 · Collective Forest Evolution'],
        overviewHint: 'Taylor, Kocks-Mecking & P(l)',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Taylor Forest Law &amp; Orowan Plastic Rate</div>
            <div>$$\tau_f = \alpha\,\mu b\sqrt{\rho}, \qquad \dot{\gamma}_p = \rho_m\,b\,\bar{v}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Kocks-Mecking Evolution &amp; Link-Length Statistics</div>
            <div>$$\frac{\mathrm{d}\rho}{\mathrm{d}\gamma} = k_1\sqrt{\rho} - k_2\rho, \qquad P(\ell) \sim \begin{cases} \lambda e^{-\lambda\ell} & \text{(inactive)} \\ w_1\lambda_1 e^{-\lambda_1\ell} + w_2\lambda_2 e^{-\lambda_2\ell} & \text{(active)} \end{cases}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Stage II athermal hardening:</strong> forest storage $k_1\sqrt{\rho}$ paired with Taylor scaling $\tau_f \propto \sqrt{\rho}$ yields constant hardening rate $\Theta_{\mathrm{II}} \approx \mu/200$.</li>
            <li><strong>Stage III recovery:</strong> cross-slip and annihilation term $-k_2\rho$ drives stress saturation at $\tau_{\mathrm{sat}} = \alpha\mu b(k_1/k_2)$.</li>
            <li><strong>Link-length distributions:</strong> inactive slip planes follow a single exponential $P(\ell)$, while active planes exhibit a double exponential governed by mobile link bowing (Akhondzadeh, Zhai et al., 2026).</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\rho, \rho_m$`, short: 'Dislocation density', desc: R`Total and mobile dislocation line length per unit crystal volume ($\mathrm{m}^{-2}$).` },
          { sym: R`$\alpha$`, short: 'Taylor interaction factor', desc: R`Dimensionless forest hardening strength ($\approx 0.3\text{-}0.5$) encoding junction reaction geometry.` },
          { sym: R`$\dot{\gamma}_p$`, short: 'Plastic shear rate', desc: R`Macroscopic slip rate $\rho_m b \bar{v}$ swept by mobile dislocations at mean velocity $\bar{v}$.` },
          { sym: R`$k_1, k_2$`, short: 'Kocks-Mecking rates', desc: R`Athermal dislocation storage constant $k_1$ and thermally activated dynamic recovery constant $k_2$.` },
          { sym: R`$P(\ell)$`, short: 'Link-length PDF', desc: R`Probability density of pinned dislocation link lengths $\ell$ distinguishing inactive and active slip systems.` }
        ]
      },

      // 16. Nye Tensor & Continuum Dislocation Density
      {
        id: 'nye-continuum',
        partId: 'part-4',
        layout: 'split',
        labId: 'nye-tensor-lab',
        title: 'Nye Tensor &amp; Continuum Dislocation Density',
        plainTitle: 'Nye Tensor & Continuum Dislocation Density',
        lectureBadges: ['IV.2 · Coarse-Graining & GND/SSD'],
        overviewHint: 'Nye Tensor & GND/SSD Split',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Kröner-Nye Tensor &amp; Solenoidal Law</div>
            <div>$$\boldsymbol{\alpha} = \nabla \times \boldsymbol{\beta}^p = \sum_s \boldsymbol{\xi}_s \otimes \mathbf{b}_s\,\delta(\mathbf{x} - \mathbf{x}_s), \qquad \nabla \cdot \boldsymbol{\alpha} = \mathbf{0}$$</div>
          </div>
          <div class="eq-card is-accent">
            <div class="eq-card-label">Continuum Transport &amp; GND/SSD Decomposition</div>
            <div>$$\frac{\partial \boldsymbol{\alpha}}{\partial t} = -\nabla \times (\mathbf{v} \times \boldsymbol{\alpha}), \qquad \rho_{\mathrm{tot}} = \rho_{\mathrm{SSD}} + \rho_{\mathrm{GND}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Net Burgers flux:</strong> integrating $\boldsymbol{\alpha}^\top\cdot\mathbf{n}$ over any surface patch yields the net Burgers vector piercing that patch.</li>
            <li><strong>Coarse-graining cancellation:</strong> opposite-sign dipoles cancel inside $\boldsymbol{\alpha}$ as statistically stored $\rho_{\mathrm{SSD}}$, leaving net lattice curvature in $\rho_{\mathrm{GND}} \sim \|\boldsymbol{\alpha}\|/b$.</li>
            <li><strong>Continuum conservation:</strong> the curl transport PDE preserves $\nabla\cdot\boldsymbol{\alpha} = \mathbf{0}$ and feeds strain-gradient crystal plasticity models.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\alpha}$`, short: 'Kröner-Nye tensor', desc: R`Second-order continuum dislocation density tensor $\nabla\times\boldsymbol{\beta}^p$ measuring net Burgers flux per unit area.` },
          { sym: R`$\boldsymbol{\beta}^p$`, short: 'Plastic distortion', desc: R`Incompatible plastic displacement gradient whose curl defines local dislocation content.` },
          { sym: R`$\rho_{\mathrm{GND}}$`, short: 'GND density', desc: R`Geometrically necessary dislocation density accommodating macroscopic lattice curvature and strain gradients.` },
          { sym: R`$\rho_{\mathrm{SSD}}$`, short: 'SSD density', desc: R`Statistically stored dislocation density whose signed Burgers vectors cancel upon coarse-graining.` }
        ]
      },

      // 17. Multiscale DDD Simulation Pipeline
      {
        id: 'ddd-workflow',
        partId: 'synthesis',
        layout: 'flow',
        labId: 'workflow-pipeline-lab',
        title: 'Multiscale DDD Simulation Pipeline',
        plainTitle: 'Multiscale DDD Simulation Pipeline',
        lectureBadges: ['Synthesis · DFT/MD → DDD → CPFEM'],
        overviewHint: '6-Stage Multiscale Pipeline',
        contentHtml: R`
          <ol class="point-list is-numbered">
            <li data-workflow-step="0" tabindex="0"><strong>Atomistic calibration (DFT/MD):</strong> extract elastic tensor $\mathbb{C}$, core width $a$, stacking fault $\gamma_{\mathrm{sf}}$, and mobility $\mathcal{M}(T)$.</li>
            <li data-workflow-step="1" tabindex="0"><strong>Network initialization:</strong> seed Frank-Read sources or relaxed 3D loops obeying Kirchhoff conservation $\sum \mathbf{b}_e = \mathbf{0}$.</li>
            <li data-workflow-step="2" tabindex="0"><strong>Stress &amp; Peach-Koehler:</strong> assemble $\boldsymbol{\sigma}^{\mathrm{ext}} + \boldsymbol{\sigma}^{\mathrm{FMM/FFT}} + \hat{\boldsymbol{\sigma}}^{\mathrm{FEM}}$ and project nodal forces $\mathbf{F}_i$.</li>
            <li data-workflow-step="3" tabindex="0"><strong>Time &amp; topology step:</strong> advance nodes via adaptive trapezoidal stepping, remeshing, cross-slip, and junction zipping.</li>
            <li data-workflow-step="4" tabindex="0"><strong>Collective observables:</strong> measure flow stress $\tau(\gamma)$, density $\rho(\gamma)$, link statistics $P(\ell)$, and Nye tensor $\boldsymbol{\alpha}$.</li>
            <li data-workflow-step="5" tabindex="0"><strong>Continuum handoff (CPFEM/FEM):</strong> calibrate latent hardening matrices, Kocks-Mecking laws, and strain-gradient plasticity.</li>
          </ol>
        `,
        symbols: [
          { sym: R`$\mathbb{C}, a$`, short: 'Atomistic inputs', desc: R`Ab initio elastic constants and core regularization radius calibrated from DFT and MD.` },
          { sym: R`$\mathbf{F}_i$`, short: 'Nodal forces', desc: R`Assembled Peach-Koehler nodal force vector combining external, segment, and image stresses.` },
          { sym: R`$\tau(\gamma)$`, short: 'Hardening curve', desc: R`Macroscopic shear stress-strain response integrated from collective dislocation glide.` },
          { sym: R`$\boldsymbol{\alpha}$`, short: 'Continuum field', desc: R`Coarse-grained Kröner-Nye dislocation density tensor bridging DDD to CPFEM.` }
        ]
      },

      // 18. References & Further Reading
      {
        id: 'closing',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References &amp; Further Reading',
        plainTitle: 'References & Further Reading',
        lead: 'Foundational monographs, non-singular DDD theory, open simulation frameworks, and course notes.',
        overviewHint: 'Monographs, Papers & OpenDiS',
        symbols: []
      }
    ],

    allSymbols: [
      // Part I · Geometry & Fields
      { sym: R`$\mathbf{b}$`, desc: R`Burgers vector $\oint_C \mathrm{d}\mathbf{u}$ quantifying the topological lattice displacement invariant.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\boldsymbol{\xi}$`, desc: R`Unit tangent vector along the dislocation curve setting the right-hand Burgers convention.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\theta$`, desc: R`Character angle between $\hat{\mathbf{b}}$ and $\hat{\boldsymbol{\xi}}$ ($\theta = 0^\circ$ screw, $\theta = 90^\circ$ edge).`, part: 'Part I · Geometry & Fields' },
      { sym: R`$E(\theta)$`, desc: R`Mixed-character elastic line energy per unit length $\frac{\mu b^2}{4\pi}\frac{1-\nu\cos^2\theta}{1-\nu}\ln(R/r_0)$.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\mu, \nu$`, desc: R`Isotropic shear modulus $\mu$ and Poisson's ratio $\nu$ governing linear elastic fields.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$a, r_a$`, desc: R`Cai (2006) core spreading width $a$ and regularized radial distance $r_a = \sqrt{r^2 + a^2}$.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\sigma_{xy}, \sigma_{xx}$`, desc: R`Plane-strain glide shear and normal stress components around an edge dislocation.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\sigma_{\theta z}$`, desc: R`Axisymmetric anti-plane shear stress component around a straight screw dislocation.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\phi(x), w$`, desc: R`Peierls-Nabarro core slip disregistry profile and core half-width $w = d/[2(1-\nu)]$.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\tau_P$`, desc: R`Intrinsic Peierls lattice friction stress $\approx \frac{2\mu}{1-\nu}\exp(-2\pi w/b)$.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\gamma_{\mathrm{sf}}, d_{\mathrm{eq}}$`, desc: R`Intrinsic stacking fault energy and equilibrium separation between FCC Shockley partials.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\mathbf{f}_{\mathrm{PK}}, \tau_{\mathrm{rss}}$`, desc: R`Peach-Koehler force $(\boldsymbol{\sigma}\cdot\mathbf{b})\times\boldsymbol{\xi}$ and resolved shear stress $\mathbf{n}\cdot\boldsymbol{\sigma}\cdot\hat{\mathbf{b}}$.`, part: 'Part I · Geometry & Fields' },
      { sym: R`$\mathcal{T}, \kappa$`, desc: R`Orientation-dependent line tension $E(\theta) + E''(\theta)$ and local line curvature $\kappa = 1/R$.`, part: 'Part I · Geometry & Fields' },

      // Part II · Motion & Reactions
      { sym: R`$\mathcal{M}$`, desc: R`Crystal-specific overdamped mobility operator mapping $\mathbf{f}_{\mathrm{PK}}$ to nodal velocity $\mathbf{v}$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$B(T), c_s$`, desc: R`FCC linear phonon drag coefficient $B(T)$ and elastic shear wave speed limit $c_s$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\Delta G(\tau), k_B T$`, desc: R`Stress-dependent BCC kink-pair activation enthalpy $\Delta G_0[1-(\tau/\tau_P)^p]^q$ and thermal energy.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$R, L$`, desc: R`Equilibrium bowing radius $\mathcal{T}/(\tau b)$ and pinned Frank-Read segment length $L$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\tau_c$`, desc: R`Critical Frank-Read source activation stress $2\mathcal{T}/(bL) \approx \mu b/L$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\Delta\tau_{\mathrm{Or}}, D$`, desc: R`Orowan precipitate bypass strengthening $\mu b/(L-D)$ for impenetrable particles of diameter $D$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\tau_{\mathrm{pass}}, h$`, desc: R`Edge dipole passing stress $\mu b/[8\pi(1-\nu)h]$ for parallel slip planes separated by height $h$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\mathbf{b}_3, a_0$`, desc: R`Resultant forest junction Burgers vector $\mathbf{b}_1 + \mathbf{b}_2$ and cubic lattice constant $a_0$.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\Delta H_{\mathrm{cs}}$`, desc: R`Friedel-Escaig activation enthalpy for Shockley partial constriction during screw cross-slip.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$\tau_E, \tau_{\mathrm{cs}}$`, desc: R`Escaig constriction stress on the primary plane and resolved shear stress on the cross-slip plane.`, part: 'Part II · Motion & Reactions' },
      { sym: R`$f_c, c_v, D_v, \Omega$`, desc: R`Climb force $-\sigma_n b$, vacancy concentration $c_v$, vacancy diffusivity $D_v$, and atomic volume $\Omega$.`, part: 'Part II · Motion & Reactions' },

      // Part III · DDD Algorithms
      { sym: R`$\mathbf{F}_i, N_i(s)$`, desc: R`Projected nodal Peach-Koehler force $\sum_{e\ni i}\int_e N_i(s)\mathbf{f}_{\mathrm{PK}}\,\mathrm{d}s$ and linear segment shape function.`, part: 'Part III · DDD Algorithms' },
      { sym: R`$\sum_{e\ni i}\mathbf{b}_e = \mathbf{0}$`, desc: R`Kirchhoff conservation of Burgers vector enforced at every discretization and junction node.`, part: 'Part III · DDD Algorithms' },
      { sym: R`$\ell_{\min}, \ell_{\max}$`, desc: R`Lower and upper segment length bounds controlling adaptive coarsening and refinement.`, part: 'Part III · DDD Algorithms' },
      { sym: R`$\boldsymbol{\sigma}_j^{\mathrm{ns}}$`, desc: R`Non-singular analytical elastic stress field of straight dislocation segment $j$.`, part: 'Part III · DDD Algorithms' },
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
      { sym: R`$k_1, k_2$`, desc: R`Kocks-Mecking athermal storage ($k_1\sqrt{\rho}$) and dynamic recovery ($-k_2\rho$) parameters.`, part: 'Part IV · Hardening & Continuum' },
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
