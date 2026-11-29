(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const R = String.raw;

  EduDeck.DECK_DATA = {
    meta: {
      storageKey: 'edudeck_basic_elasticity_theme_v1',
      defaultTheme: 'light',
      brandCode: 'ELASTICITY',
      kicker: 'Educational Tools · Solid Mechanics',
      tag: 'Solid Mechanics Studio',
      title: 'Basic Elasticity Theory',
      subtitle: 'From continuum deformation and Cauchy stress to Hooke\'s law, Airy potentials, and exact structural solutions.',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      heroAriaLabel: 'Animated elastic continuum grid breathing under uniaxial tension and shear with principal stress crosses',
      heroCtaLabel: 'Start Exploring →',
      homeHref: 'https://hanfengzhai.com/',
      notesHref: 'https://hanfengzhai.com/note',
      homeLabel: 'Home',
      homeLabelShort: 'Home',
      overviewKicker: 'Deck Navigator',
      overviewTitle: 'Basic Elasticity Theory Map (18 Slides)',
      helpFoot: 'Tip: Drag sliders and switch presets inside each lab to explore strain, Mohr\'s circle, Hooke\'s law, beams, and Kirsch peaks. Manual interaction pauses autoplay automatically.',
      signoffKicker: 'Basic Elasticity Studio',
      signoffHeading: 'Thank you.',
      signoffSub: 'Press <kbd>S</kbd> for the symbol glossary, <kbd>G</kbd> for the 18-slide overview grid, or <kbd>T</kbd> for studio mode.'
    },

    parts: {
      intro: {
        label: 'The Problem',
        shortLabel: 'The Problem',
        legendLabel: 'The Problem'
      },
      'part-1': {
        label: 'Part I · Kinematics & Strain',
        shortLabel: 'Part I · Strain',
        legendLabel: 'Part I: Strain'
      },
      'part-2': {
        label: 'Part II · Stress & Balance',
        shortLabel: 'Part II · Stress',
        legendLabel: 'Part II: Stress'
      },
      'part-3': {
        label: 'Part III · Laws & Solutions',
        shortLabel: 'Part III · Laws',
        legendLabel: 'Part III: Laws'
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
        labId: 'hero-elast',
        title: 'Basic Elasticity Theory',
        plainTitle: 'Basic Elasticity Theory',
        subtitle: 'From continuum deformation and Cauchy stress to Hooke\'s law, Airy potentials, and exact structural solutions.',
        overviewHint: 'Title & Elastic Continuum',
        symbols: []
      },

      /* 02 · The Problem: Why structures hold load */
      {
        id: 'why-structures-hold',
        partId: 'intro',
        layout: 'split',
        labId: 'el-problem',
        title: 'Why structures hold load',
        plainTitle: 'Why structures hold load',
        overviewHint: 'Deflection, Hotspots & Safety Margin',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \sigma_{\mathrm{vM}}(\mathbf{x}) \le \frac{\sigma_Y}{\mathrm{FS}} \\[5pt] |w_{\max}| \le w_{\mathrm{allow}} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>The engineering task:</strong> predict how far a loaded solid bends and locate the highest internal stress before yielding.</li>
            <li><strong>Three linked tools:</strong> strain measures shape change, equilibrium balances internal forces, and Hooke's law ties them together.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\sigma_{\mathrm{vM}} = \sqrt{\sigma_{xx}^2 - \sigma_{xx}\sigma_{yy} + \sigma_{yy}^2 + 3\tau_{xy}^2}, \qquad \mathrm{FS} = \frac{\sigma_Y}{\max_{\mathbf{x}} \sigma_{\mathrm{vM}}(\mathbf{x})}$$</div>
              <p>For a 2D plane-stress member, the von Mises equivalent stress reduces the full stress tensor to a single scalar compared against the uniaxial yield strength $\sigma_Y$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\sigma_{\mathrm{vM}}$`,
            short: 'von Mises stress',
            desc: R`Scalar equivalent stress measuring distortional loading intensity at a point $\mathbf{x}$.`
          },
          {
            sym: R`$\sigma_Y$`,
            short: 'Yield strength',
            desc: R`Material stress threshold where permanent plastic deformation begins.`
          },
          {
            sym: R`$\mathrm{FS}$`,
            short: 'Factor of safety',
            desc: R`Ratio $\sigma_Y / \sigma_{\mathrm{vM},\max}$ measuring margin before material yield.`
          }
        ]
      },

      /* 03 · Intro: Elasticity roadmap (layout: 'index' renders buildOutlineSlide) */
      {
        id: 'roadmap',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Elasticity roadmap',
        plainTitle: 'Elasticity roadmap',
        overviewHint: 'Four-Part Deck Navigator',
        outlineItems: [
          {
            partId: 'part-1',
            code: '01',
            title: 'Kinematics &amp; Strain',
            summary: 'Track material motion through displacement fields, normal and shear strain, rigid rotation, and compatibility.',
            targetId: 'displacement-field'
          },
          {
            partId: 'part-2',
            code: '02',
            title: 'Stress &amp; Balance',
            summary: 'Build Cauchy traction vectors, prove stress tensor symmetry, rotate planes on Mohr\'s circle, and state equilibrium.',
            targetId: 'cauchy-traction'
          },
          {
            partId: 'part-3',
            code: '03',
            title: 'Laws &amp; Solutions',
            summary: 'Connect stress and strain with Hooke\'s law, strain energy, Airy functions, beam bending, and Kirsch holes.',
            targetId: 'hookes-law'
          },
          {
            partId: 'synthesis',
            code: '04',
            title: 'References',
            summary: 'Canonical continuum elasticity textbooks and Stanford solid mechanics lecture notes for deeper study.',
            targetId: 'references'
          }
        ],
        symbols: []
      },

      /* 04 · Part I: Displacement field u(X) */
      {
        id: 'displacement-field',
        partId: 'part-1',
        layout: 'split',
        labId: 'el-disp',
        title: 'Displacement field u(X)',
        plainTitle: 'Displacement field u(X)',
        overviewHint: 'Reference Grid vs. Deformed Grid',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\mathbf{x}(\mathbf{X}) = \mathbf{X} + \mathbf{u}(\mathbf{X})$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Material tracking:</strong> each point starts at reference position $\mathbf{X}$ and moves by vector $\mathbf{u}(\mathbf{X})$ to $\mathbf{x}$.</li>
            <li><strong>Why gradients matter:</strong> a uniform shift moves every point equally, while spatial variation in $\mathbf{u}$ bends or stretches the body.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$d\mathbf{x} = \mathbf{F}\,d\mathbf{X}, \qquad \mathbf{F} = \frac{\partial \mathbf{x}}{\partial \mathbf{X}} = \mathbf{I} + \nabla \mathbf{u}$$</div>
              <p>In small-deformation elasticity, $\|\nabla \mathbf{u}\| \ll 1$, so derivatives with respect to $\mathbf{X}$ and $\mathbf{x}$ coincide to first order.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{X}$`,
            short: 'Reference position',
            desc: R`Coordinates of a material point in the undeformed configuration.`
          },
          {
            sym: R`$\mathbf{x}$`,
            short: 'Deformed position',
            desc: R`Coordinates of the same material point after load is applied.`
          },
          {
            sym: R`$\mathbf{u}(\mathbf{X})$`,
            short: 'Displacement vector',
            desc: R`Vector shift $\mathbf{x} - \mathbf{X}$ mapping each material point from reference to deformed shape.`
          }
        ]
      },

      /* 05 · Part I: Normal & shear strain */
      {
        id: 'normal-shear-strain',
        partId: 'part-1',
        layout: 'split',
        labId: 'el-strain',
        title: 'Normal &amp; shear strain',
        plainTitle: 'Normal & shear strain',
        overviewHint: 'Unit Square Stretch & Angle Change',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \varepsilon_{xx} = \frac{\partial u_x}{\partial x} \\[5pt] \varepsilon_{yy} = \frac{\partial u_y}{\partial y}, \quad \gamma_{xy} = \frac{\partial u_x}{\partial y} + \frac{\partial u_y}{\partial x} \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Normal strain:</strong> $\varepsilon_{xx}$ and $\varepsilon_{yy}$ record fractional length changes along the horizontal and vertical edges.</li>
            <li><strong>Engineering shear:</strong> $\gamma_{xy} = 2\varepsilon_{xy}$ equals the total decrease in the right angle between two perpendicular lines.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\varepsilon_{ij} = \frac{1}{2}\left(\frac{\partial u_i}{\partial x_j} + \frac{\partial u_j}{\partial x_i}\right), \qquad \varepsilon_v = \varepsilon_{xx} + \varepsilon_{yy} + \varepsilon_{zz}$$</div>
              <p>The trace $\varepsilon_v = \mathrm{tr}(\boldsymbol{\varepsilon})$ gives the linearized fractional change in volume $\Delta V / V_0$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\varepsilon_{xx}, \varepsilon_{yy}$`,
            short: 'Normal strains',
            desc: R`Dimensionless fractional elongations $\Delta L / L_0$ along the $x$ and $y$ axes.`
          },
          {
            sym: R`$\gamma_{xy}$`,
            short: 'Engineering shear strain',
            desc: R`Total angular distortion (in radians) of an initially $90^\circ$ corner, equal to $2\varepsilon_{xy}$.`
          },
          {
            sym: R`$\varepsilon_v$`,
            short: 'Volumetric strain',
            desc: R`Trace $\mathrm{tr}(\boldsymbol{\varepsilon})$ measuring small relative volume or area change.`
          }
        ]
      },

      /* 06 · Part I: Strain vs. rigid rotation */
      {
        id: 'strain-vs-rotation',
        partId: 'part-1',
        layout: 'split',
        labId: 'el-rot',
        title: 'Strain vs. rigid rotation',
        plainTitle: 'Strain vs. rigid rotation',
        overviewHint: 'Symmetric Strain + Skew Spin',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\nabla \mathbf{u} = \underbrace{\frac{1}{2}\bigl(\nabla \mathbf{u} + \nabla \mathbf{u}^T\bigr)}_{\boldsymbol{\varepsilon}} + \underbrace{\frac{1}{2}\bigl(\nabla \mathbf{u} - \nabla \mathbf{u}^T\bigr)}_{\boldsymbol{\omega}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Unique split:</strong> every small displacement gradient separates cleanly into symmetric stretch $\boldsymbol{\varepsilon}$ and skew-symmetric spin $\boldsymbol{\omega}$.</li>
            <li><strong>Zero stress from spin:</strong> turning a solid rigidly gives nonzero $\nabla\mathbf{u}$ while keeping $\boldsymbol{\varepsilon} = \mathbf{0}$ everywhere.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\boldsymbol{\omega} = \begin{bmatrix} 0 & -\theta_z \\ \theta_z & 0 \end{bmatrix}, \qquad \theta_z = \frac{1}{2}\left(\frac{\partial u_y}{\partial x} - \frac{\partial u_x}{\partial y}\right)$$</div>
              <p>For simple shear $u_x = \gamma y$, half the gradient produces symmetric distortion ($\varepsilon_{xy} = \gamma/2$) and half produces clockwise rigid rotation ($\theta_z = -\gamma/2$).</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\nabla \mathbf{u}$`,
            short: 'Displacement gradient',
            desc: R`Tensor of partial derivatives $\partial u_i / \partial x_j$ describing local affine deformation.`
          },
          {
            sym: R`$\boldsymbol{\varepsilon}$`,
            short: 'Infinitesimal strain tensor',
            desc: R`Symmetric part $\frac{1}{2}(\nabla\mathbf{u} + \nabla\mathbf{u}^T)$ governing stretch and angle distortion.`
          },
          {
            sym: R`$\boldsymbol{\omega}$`,
            short: 'Infinitesimal rotation tensor',
            desc: R`Skew-symmetric part $\frac{1}{2}(\nabla\mathbf{u} - \nabla\mathbf{u}^T)$ representing local rigid-body spin.`
          }
        ]
      },

      /* 07 · Part I: Strain compatibility */
      {
        id: 'strain-compatibility',
        partId: 'part-1',
        layout: 'split',
        labId: 'el-compat',
        title: 'Strain compatibility',
        plainTitle: 'Strain compatibility',
        overviewHint: 'Preventing Gaps & Overlaps',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\frac{\partial^2 \varepsilon_{xx}}{\partial y^2} + \frac{\partial^2 \varepsilon_{yy}}{\partial x^2} = 2\frac{\partial^2 \varepsilon_{xy}}{\partial x\,\partial y}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Overdetermined system:</strong> three 2D strain components come from only two displacement functions $u_x$ and $u_y$.</li>
            <li><strong>Geometric glue:</strong> satisfying Saint-Venant's compatibility PDE guarantees deformed squares assemble with zero gaps or overlaps.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\eta = \frac{\partial^2 \varepsilon_{xx}}{\partial y^2} + \frac{\partial^2 \varepsilon_{yy}}{\partial x^2} - 2\frac{\partial^2 \varepsilon_{xy}}{\partial x\,\partial y} = 0$$</div>
              <p>Eliminating $u_x$ and $u_y$ by cross-differentiation proves $\eta = 0$ is necessary, and on any simply connected domain it is also sufficient for a single-valued $\mathbf{u}$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\eta$`,
            short: 'Incompatibility scalar',
            desc: R`Residual $\partial_{yy}\varepsilon_{xx} + \partial_{xx}\varepsilon_{yy} - 2\partial_{xy}\varepsilon_{xy}$ measuring geometric mismatch.`
          },
          {
            sym: R`$\varepsilon_{xy}$`,
            short: 'Tensor shear strain',
            desc: R`Off-diagonal component $\frac{1}{2}(\partial_y u_x + \partial_x u_y) = \gamma_{xy}/2$.`
          }
        ]
      },

      /* 08 · Part II: Cauchy traction vector */
      {
        id: 'cauchy-traction',
        partId: 'part-2',
        layout: 'split',
        labId: 'el-traction',
        title: 'Cauchy traction vector',
        plainTitle: 'Cauchy traction vector',
        overviewHint: 'Cutting Planes & Normal/Shear Split',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \mathbf{t}(\mathbf{n}) = \boldsymbol{\sigma}\mathbf{n} \\[5pt] \sigma_n = \mathbf{n}\cdot\mathbf{t}, \quad \tau_n = \|\mathbf{t} - \sigma_n \mathbf{n}\| \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Imaginary cut:</strong> slicing a loaded body along unit normal $\mathbf{n}$ exposes the internal force per area $\mathbf{t}(\mathbf{n})$.</li>
            <li><strong>Cauchy's theorem:</strong> one stress tensor $\boldsymbol{\sigma}$ at a point predicts the exact normal pull $\sigma_n$ and shear slide $\tau_n$ on every plane.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{bmatrix} t_x \\ t_y \end{bmatrix} = \begin{bmatrix} \sigma_{xx} & \sigma_{xy} \\ \sigma_{yx} & \sigma_{yy} \end{bmatrix} \begin{bmatrix} \cos\theta \\ \sin\theta \end{bmatrix}$$</div>
              <p>Balancing forces on an infinitesimal Cauchy tetrahedron as its volume shrinks faster than its face areas proves $\mathbf{t}(\mathbf{n})$ depends linearly on $\mathbf{n}$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{t}(\mathbf{n})$`,
            short: 'Traction vector',
            desc: R`Internal force per unit area acting across a cut plane with outward unit normal $\mathbf{n}$.`
          },
          {
            sym: R`$\mathbf{n}$`,
            short: 'Unit surface normal',
            desc: R`Unit vector $(\cos\theta, \sin\theta)$ perpendicular to the imaginary cutting plane.`
          },
          {
            sym: R`$\sigma_n, \tau_n$`,
            short: 'Normal & shear tractions',
            desc: R`Perpendicular and tangential projections of $\mathbf{t}$ onto the cut plane.`
          }
        ]
      },

      /* 09 · Part II: Stress tensor symmetry */
      {
        id: 'stress-symmetry',
        partId: 'part-2',
        layout: 'split',
        labId: 'el-stress',
        title: 'Stress tensor symmetry',
        plainTitle: 'Stress tensor symmetry',
        overviewHint: 'Moment Balance Forces σ_xy = σ_yx',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\sum M_z = (\sigma_{xy} - \sigma_{yx})\,dx\,dy\,dz = 0 \implies \boldsymbol{\sigma} = \boldsymbol{\sigma}^T$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Torque balance:</strong> shear forces on vertical faces create a couple that must be cancelled by shear forces on horizontal faces.</li>
            <li><strong>Six components in 3D:</strong> symmetry cuts nine stress entries down to six independent values (and just three in 2D).</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$I_z \alpha_z = (\sigma_{xy} - \sigma_{yx})\,dx\,dy\,dz \implies \alpha_z \sim \frac{\sigma_{xy} - \sigma_{yx}}{\rho\,dx^2}$$</div>
              <p>In the absence of body couples, any mismatch $\sigma_{xy} \neq \sigma_{yx}$ would cause infinite angular acceleration as element size $dx \to 0$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\boldsymbol{\sigma}$`,
            short: 'Cauchy stress tensor',
            desc: R`Symmetric second-order tensor whose entry $\sigma_{ij}$ is stress on the $i$-face in the $j$-direction.`
          },
          {
            sym: R`$\sigma_{xy}, \sigma_{yx}$`,
            short: 'Complementary shear stresses',
            desc: R`Paired shear stresses on orthogonal faces forced to be equal by angular momentum balance.`
          }
        ]
      },

      /* 10 · Part II: Principal stress & Mohr */
      {
        id: 'principal-stress-mohr',
        partId: 'part-2',
        layout: 'split',
        labId: 'el-mohr',
        title: 'Principal stress &amp; Mohr',
        plainTitle: 'Principal stress & Mohr',
        overviewHint: 'Live Mohr Circle & Rotated Element',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\sigma_{1,2} = \frac{\sigma_{xx} + \sigma_{yy}}{2} \pm \sqrt{\left(\frac{\sigma_{xx} - \sigma_{yy}}{2}\right)^2 + \tau_{xy}^2}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Principal planes:</strong> rotating the element by angle $\theta_p$ eliminates all shear stress and exposes peak normal values $\sigma_1$ and $\sigma_2$.</li>
            <li><strong>Mohr's circle:</strong> every rotated plane at physical angle $\theta$ maps to a point rotated by $2\theta$ around one circle of radius $\tau_{\max}$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \sigma_{x'}(\theta) &= \sigma_{\mathrm{avg}} + \frac{\sigma_{xx} - \sigma_{yy}}{2}\cos 2\theta + \tau_{xy}\sin 2\theta \\[4pt] \tau_{x'y'}(\theta) &= -\frac{\sigma_{xx} - \sigma_{yy}}{2}\sin 2\theta + \tau_{xy}\cos 2\theta, \qquad \tan 2\theta_p = \frac{2\tau_{xy}}{\sigma_{xx} - \sigma_{yy}} \end{aligned}$$</div>
              <p>Eliminating $2\theta$ yields $(\sigma_{x'} - \sigma_{\mathrm{avg}})^2 + \tau_{x'y'}^2 = R^2$, with circle center $\sigma_{\mathrm{avg}}$ and radius $R = \tau_{\max}$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\sigma_1, \sigma_2$`,
            short: 'Principal stresses',
            desc: R`Maximum and minimum normal stresses (eigenvalues of $\boldsymbol{\sigma}$) occurring on shear-free planes.`
          },
          {
            sym: R`$\tau_{\max}$`,
            short: 'Maximum in-plane shear',
            desc: R`Radius $R = (\sigma_1 - \sigma_2)/2$ of Mohr's circle, reached at $45^\circ$ from principal axes.`
          },
          {
            sym: R`$\theta_p$`,
            short: 'Principal angle',
            desc: R`Element rotation angle aligning coordinate faces with the principal directions.`
          }
        ]
      },

      /* 11 · Part II: Force equilibrium PDE */
      {
        id: 'force-equilibrium',
        partId: 'part-2',
        layout: 'split',
        labId: 'el-equil',
        title: 'Force equilibrium PDE',
        plainTitle: 'Force equilibrium PDE',
        overviewHint: 'Stress Gradients Balance Body Forces',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\nabla \cdot \boldsymbol{\sigma} + \mathbf{b} = \mathbf{0}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Local force balance:</strong> slight stress differences across opposite faces of a small block must counter body forces like gravity $\mathbf{b}$.</li>
            <li><strong>Universal law:</strong> this PDE holds for every static continuum regardless of whether the solid is steel, rubber, or rock.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\frac{\partial \sigma_{xx}}{\partial x} + \frac{\partial \sigma_{xy}}{\partial y} + b_x = 0, \qquad \frac{\partial \sigma_{xy}}{\partial x} + \frac{\partial \sigma_{yy}}{\partial y} + b_y = 0$$</div>
              <p>Applying the divergence theorem to $\int_{\partial\Omega} \boldsymbol{\sigma}\mathbf{n}\,dS + \int_{\Omega} \mathbf{b}\,dV = \mathbf{0}$ recovers the pointwise PDE.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\nabla \cdot \boldsymbol{\sigma}$`,
            short: 'Stress divergence',
            desc: R`Net internal surface force per unit volume arising from spatial gradients of stress.`
          },
          {
            sym: R`$\mathbf{b}$`,
            short: 'Body force density',
            desc: R`Distributed external force per unit volume such as self-weight $\rho \mathbf{g}$.`
          }
        ]
      },

      /* 12 · Part III: Hooke's law & moduli */
      {
        id: 'hookes-law',
        partId: 'part-3',
        layout: 'split',
        labId: 'el-hooke',
        title: "Hooke's law &amp; moduli",
        plainTitle: "Hooke's law & moduli",
        overviewHint: 'Young E, Poisson ν, Shear G & Bulk K',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\boldsymbol{\sigma} = 2\mu\,\boldsymbol{\varepsilon} + \lambda\,\mathrm{tr}(\boldsymbol{\varepsilon})\,\mathbf{I}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Two material constants:</strong> any isotropic linear elastic solid is completely defined by stiffness $E$ and lateral contraction ratio $\nu$.</li>
            <li><strong>Stability window:</strong> positive strain energy requires $E \gt 0$ and $-1 \lt \nu \lt 0.5$, spanning auxetic foams to nearly incompressible rubber.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$G = \mu = \frac{E}{2(1+\nu)}, \qquad K = \frac{E}{3(1-2\nu)}, \qquad \lambda = \frac{E\nu}{(1+\nu)(1-2\nu)}$$</div>
              <p>As $\nu \to 0.5^-$, both bulk modulus $K$ and Lamé constant $\lambda$ diverge, making volume changes energetically impossible.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$E$`,
            short: "Young's modulus",
            desc: R`Uniaxial tensile stiffness ratio $\sigma_{xx} / \varepsilon_{xx}$ in a free bar.`
          },
          {
            sym: R`$\nu$`,
            short: "Poisson's ratio",
            desc: R`Negative ratio $-\varepsilon_{yy} / \varepsilon_{xx}$ of lateral contraction to axial stretch.`
          },
          {
            sym: R`$G, K, \lambda$`,
            short: 'Shear, bulk & Lamé moduli',
            desc: R`Isotropic elastic constants measuring resistance to shear ($G=\mu$), volume change ($K$), and coupling ($\lambda$).`
          }
        ]
      },

      /* 13 · Part III: Strain energy density */
      {
        id: 'strain-energy',
        partId: 'part-3',
        layout: 'split',
        labId: 'el-energy',
        title: 'Strain energy density',
        plainTitle: 'Strain energy density',
        overviewHint: 'Reversible Work: Volumetric vs. Shape',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$W(\boldsymbol{\varepsilon}) = \frac{1}{2}\,\boldsymbol{\sigma} : \boldsymbol{\varepsilon} = W_{\mathrm{vol}} + W_{\mathrm{dist}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Reversible storage:</strong> the triangular area under the linear stress-strain line is recovered completely when load is removed.</li>
            <li><strong>Volume and shape split:</strong> stored energy separates into isotropic compression $W_{\mathrm{vol}}$ and shape-changing distortion $W_{\mathrm{dist}}$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$W_{\mathrm{vol}} = \frac{1}{2} K \varepsilon_v^2 = \frac{p^2}{2K}, \qquad W_{\mathrm{dist}} = G\,\mathbf{e}:\mathbf{e} = \frac{\sigma_{\mathrm{vM}}^2}{6G}$$</div>
              <p>Here $p = \frac{1}{3}\mathrm{tr}(\boldsymbol{\sigma})$ is mean stress and $\mathbf{e} = \boldsymbol{\varepsilon} - \frac{1}{3}\varepsilon_v\mathbf{I}$ is deviatoric strain. Yield criteria such as von Mises bound $W_{\mathrm{dist}}$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$W$`,
            short: 'Strain energy density',
            desc: R`Reversible elastic work stored per unit volume, satisfying $\boldsymbol{\sigma} = \partial W / \partial \boldsymbol{\varepsilon}$.`
          },
          {
            sym: R`$W_{\mathrm{vol}}$`,
            short: 'Volumetric energy',
            desc: R`Portion of elastic energy stored by hydrostatic dilation or compression.`
          },
          {
            sym: R`$W_{\mathrm{dist}}$`,
            short: 'Distortional energy',
            desc: R`Portion of elastic energy stored by constant-volume shear distortion.`
          }
        ]
      },

      /* 14 · Part III: Plane stress vs. strain */
      {
        id: 'plane-stress-strain',
        partId: 'part-3',
        layout: 'split',
        labId: 'el-plane',
        title: 'Plane stress vs. strain',
        plainTitle: 'Plane stress vs. strain',
        overviewHint: 'Thin Plate vs. Thick Constrained Wall',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \text{Plane stress: } \sigma_{zz} = 0 \\[5pt] \text{Plane strain: } \varepsilon_{zz} = 0 \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Thin plates:</strong> free top and bottom faces keep $\sigma_{zz} = 0$, allowing the sheet to thin freely via $\varepsilon_{zz} = -\frac{\nu}{E}(\sigma_{xx}+\sigma_{yy})$.</li>
            <li><strong>Thick walls and dams:</strong> surrounding material locks $\varepsilon_{zz} = 0$, generating out-of-plane stress $\sigma_{zz} = \nu(\sigma_{xx}+\sigma_{yy})$ and higher in-plane stiffness.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$E_{\mathrm{eff}} = \frac{E}{1 - \nu^2}, \qquad \nu_{\mathrm{eff}} = \frac{\nu}{1 - \nu}$$</div>
              <p>Replacing $(E, \nu)$ by $(E_{\mathrm{eff}}, \nu_{\mathrm{eff}})$ converts any 2D plane-stress formula directly into its plane-strain counterpart.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\sigma_{zz}$`,
            short: 'Out-of-plane stress',
            desc: R`Zero in thin plates (plane stress) and equal to $\nu(\sigma_{xx}+\sigma_{yy})$ in thick constrained slices.`
          },
          {
            sym: R`$\varepsilon_{zz}$`,
            short: 'Out-of-plane strain',
            desc: R`Thickness strain equal to $-\frac{\nu}{E}(\sigma_{xx}+\sigma_{yy})$ in plane stress and zero in plane strain.`
          }
        ]
      },

      /* 15 · Part III: Navier-Cauchy & Airy */
      {
        id: 'navier-cauchy-airy',
        partId: 'part-3',
        layout: 'split',
        labId: 'el-airy',
        title: 'Navier-Cauchy &amp; Airy',
        plainTitle: 'Navier-Cauchy & Airy',
        overviewHint: 'Biharmonic Stress Potential φ(x, y)',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\nabla^4 \phi = \frac{\partial^4 \phi}{\partial x^4} + 2\frac{\partial^4 \phi}{\partial x^2 \partial y^2} + \frac{\partial^4 \phi}{\partial y^4} = 0$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Automatic equilibrium:</strong> defining $\sigma_{xx} = \phi_{,yy}$, $\sigma_{yy} = \phi_{,xx}$, and $\sigma_{xy} = -\phi_{,xy}$ satisfies $\nabla\cdot\boldsymbol{\sigma} = \mathbf{0}$ identically.</li>
            <li><strong>One scalar PDE:</strong> enforcing strain compatibility collapses all 2D stress equations into the biharmonic equation $\nabla^4\phi = 0$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mu \nabla^2 \mathbf{u} + (\lambda + \mu)\nabla(\nabla\cdot\mathbf{u}) + \mathbf{b} = \mathbf{0}$$</div>
              <p>Solving directly for displacements gives the Navier-Cauchy vector PDE above, while Airy's scalar potential $\phi$ solves 2D zero-body-force stress problems analytically.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\phi(x, y)$`,
            short: 'Airy stress function',
            desc: R`Scalar 2D potential whose second derivatives produce equilibrated stress components.`
          },
          {
            sym: R`$\nabla^4$`,
            short: 'Biharmonic operator',
            desc: R`Repeated Laplacian $\nabla^2(\nabla^2 \phi)$ arising from compatibility of Airy stresses.`
          }
        ]
      },

      /* 16 · Part III: Euler-Bernoulli bending */
      {
        id: 'euler-bernoulli',
        partId: 'part-3',
        layout: 'split',
        labId: 'el-beam',
        title: 'Euler-Bernoulli bending',
        plainTitle: 'Euler-Bernoulli bending',
        overviewHint: 'Deflection w(x), Moment M(x) & σ_xx',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$EI\,\frac{d^4 w}{dx^4} = q(x), \qquad \sigma_{xx}(x, y) = -\frac{M(x)\,y}{I}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Plane cross-sections:</strong> slender beams bend so flat slices stay perpendicular to the centerline, giving linear stress across thickness $y$.</li>
            <li><strong>Neutral axis:</strong> fiber stress vanishes at $y = 0$ and peaks at the top and bottom surfaces in opposite tension and compression.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\kappa(x) = \frac{d^2 w}{dx^2} = \frac{M(x)}{EI}, \qquad I = \int_A y^2\,dA = \frac{b h^3}{12}$$</div>
              <p>Doubling beam height $h$ multiplies the area moment of inertia $I$ by eight, sharply reducing both deflection and peak bending stress.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$w(x)$`,
            short: 'Transverse deflection',
            desc: R`Vertical displacement of the beam centerline along span coordinate $x$.`
          },
          {
            sym: R`$M(x)$`,
            short: 'Bending moment',
            desc: R`Internal resisting torque across the cross-section at station $x$.`
          },
          {
            sym: R`$I$`,
            short: 'Second moment of area',
            desc: R`Cross-sectional geometric bending stiffness $\int_A y^2\,dA$ about the neutral axis.`
          }
        ]
      },

      /* 17 · Part III: Hole stress concentration */
      {
        id: 'kirsch-hole',
        partId: 'part-3',
        layout: 'split',
        labId: 'el-kirsch',
        title: 'Hole stress concentration',
        plainTitle: 'Hole stress concentration',
        overviewHint: 'Exact Kirsch Solution & Kt = 3 Peak',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \sigma_{\theta\theta}(a, \theta) = \sigma_0\,(1 - 2\cos 2\theta) \\[5pt] K_t = \frac{\sigma_{\max}}{\sigma_0} = 3 \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Triple the far-field load:</strong> cutting even a tiny circular hole into a pulled plate concentrates hoop stress to $3\sigma_0$ at $\theta = \pm 90^\circ$.</li>
            <li><strong>Rapid local decay:</strong> stress flows smoothly around the hole and relaxes back near $\sigma_0$ within a few radii $r \approx 3a$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\sigma_{\theta\theta}(r, \theta) = \frac{\sigma_0}{2}\left(1 + \frac{a^2}{r^2}\right) - \frac{\sigma_0}{2}\left(1 + 3\frac{a^4}{r^4}\right)\cos 2\theta$$</div>
              <p>Derived from a polar biharmonic Airy potential, the Kirsch solution predicts both the $3\sigma_0$ tensile peak at the crown and $-\sigma_0$ compression at $\theta = 0^\circ, 180^\circ$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\sigma_{\theta\theta}$`,
            short: 'Hoop stress',
            desc: R`Circumferential normal stress acting tangent to concentric circles around the hole.`
          },
          {
            sym: R`$K_t$`,
            short: 'Stress concentration factor',
            desc: R`Ratio $\sigma_{\max} / \sigma_0$ measuring peak local stress amplification around a cutout.`
          },
          {
            sym: R`$a$`,
            short: 'Hole radius',
            desc: R`Radius of the circular cutout; remarkably, $K_t = 3$ is independent of $a$ in a wide plate.`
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
        lead: 'Classic continuum elasticity textbooks and Stanford course notes for deeper study.',
        overviewHint: 'Textbooks & Stanford Notes',
        symbols: []
      }
    ],

    atlasGroups: [],

    allSymbols: [
      {
        sym: R`$\sigma_{\mathrm{vM}}, \sigma_Y$`,
        short: 'von Mises & yield stress',
        desc: R`Equivalent distortional stress compared against uniaxial yield strength $\sigma_Y$.`,
        part: 'The Problem'
      },
      {
        sym: R`$\mathrm{FS}$`,
        short: 'Factor of safety',
        desc: R`Ratio $\sigma_Y / \sigma_{\mathrm{vM},\max}$ measuring margin before yielding.`,
        part: 'The Problem'
      },
      {
        sym: R`$\mathbf{X}, \mathbf{x}, \mathbf{u}$`,
        short: 'Reference, current & displacement',
        desc: R`Material coordinates linked by $\mathbf{x}(\mathbf{X}) = \mathbf{X} + \mathbf{u}(\mathbf{X})$.`,
        part: 'Part I · Strain'
      },
      {
        sym: R`$\varepsilon_{xx}, \varepsilon_{yy}, \gamma_{xy}$`,
        short: 'Normal & shear strains',
        desc: R`Fractional edge elongations and corner angle reduction $\gamma_{xy} = 2\varepsilon_{xy}$.`,
        part: 'Part I · Strain'
      },
      {
        sym: R`$\boldsymbol{\varepsilon}, \boldsymbol{\omega}$`,
        short: 'Strain & rotation tensors',
        desc: R`Symmetric and skew-symmetric parts of the displacement gradient $\nabla\mathbf{u}$.`,
        part: 'Part I · Strain'
      },
      {
        sym: R`$\eta$`,
        short: 'Compatibility residual',
        desc: R`Scalar $\partial_{yy}\varepsilon_{xx} + \partial_{xx}\varepsilon_{yy} - 2\partial_{xy}\varepsilon_{xy}$ vanishing for continuous fields.`,
        part: 'Part I · Strain'
      },
      {
        sym: R`$\mathbf{t}(\mathbf{n}), \mathbf{n}$`,
        short: 'Traction & normal vector',
        desc: R`Internal force per area $\mathbf{t} = \boldsymbol{\sigma}\mathbf{n}$ on a cut plane with unit normal $\mathbf{n}$.`,
        part: 'Part II · Stress'
      },
      {
        sym: R`$\boldsymbol{\sigma}$`,
        short: 'Cauchy stress tensor',
        desc: R`Symmetric stress tensor ($\boldsymbol{\sigma} = \boldsymbol{\sigma}^T$) mapping surface normals to traction vectors.`,
        part: 'Part II · Stress'
      },
      {
        sym: R`$\sigma_1, \sigma_2, \tau_{\max}$`,
        short: 'Principal & max shear stress',
        desc: R`Eigenvalues of $\boldsymbol{\sigma}$ and Mohr's circle radius $(\sigma_1 - \sigma_2)/2$.`,
        part: 'Part II · Stress'
      },
      {
        sym: R`$\nabla\cdot\boldsymbol{\sigma}, \mathbf{b}$`,
        short: 'Stress divergence & body force',
        desc: R`Equilibrium balance $\nabla\cdot\boldsymbol{\sigma} + \mathbf{b} = \mathbf{0}$ per unit volume.`,
        part: 'Part II · Stress'
      },
      {
        sym: R`$E, \nu$`,
        short: "Young's modulus & Poisson's ratio",
        desc: R`Primary isotropic tensile stiffness and lateral contraction ratio.`,
        part: 'Part III · Laws'
      },
      {
        sym: R`$G, K, \lambda$`,
        short: 'Shear, bulk & Lamé constants',
        desc: R`Derived isotropic elastic moduli governing shear, hydrostatic, and coupled response.`,
        part: 'Part III · Laws'
      },
      {
        sym: R`$W, W_{\mathrm{vol}}, W_{\mathrm{dist}}$`,
        short: 'Strain energy densities',
        desc: R`Total reversible elastic energy split into volumetric and shape-distortion parts.`,
        part: 'Part III · Laws'
      },
      {
        sym: R`$\phi(x, y), \nabla^4$`,
        short: 'Airy potential & biharmonic',
        desc: R`Scalar 2D stress potential satisfying $\nabla^4\phi = 0$ for equilibrated compatible stress.`,
        part: 'Part III · Laws'
      },
      {
        sym: R`$w(x), M(x), I$`,
        short: 'Deflection, moment & inertia',
        desc: R`Euler-Bernoulli beam variables obeying $EI w'''' = q$ and $\sigma_{xx} = -My/I$.`,
        part: 'Part III · Laws'
      },
      {
        sym: R`$\sigma_{\theta\theta}, K_t, a$`,
        short: 'Hoop stress, SCF & hole radius',
        desc: R`Kirsch polar stress concentration peaking at $K_t = 3$ for a uniaxial circular hole.`,
        part: 'Part III · Laws'
      }
    ],

    references: [
      {
        kind: 'Classic Textbook',
        title: 'Theory of Elasticity (3rd ed.)',
        citation: 'S. P. Timoshenko & J. N. Goodier, McGraw-Hill (1970).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Textbook',
        title: 'Elasticity: Theory, Applications, and Numerics (4th ed.)',
        citation: 'M. H. Sadd, Academic Press / Elsevier (2020).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Textbook',
        title: 'Elasticity (4th ed.)',
        citation: 'J. R. Barber, Springer, Solid Mechanics and Its Applications (2022).',
        url: 'https://doi.org/10.1007/978-3-031-15214-6',
        linkLabel: 'DOI'
      },
      {
        kind: 'Textbook',
        title: 'The Linearized Theory of Elasticity',
        citation: 'W. S. Slaughter, Birkhäuser Boston (2002).',
        url: 'https://doi.org/10.1007/978-1-4612-0093-2',
        linkLabel: 'DOI'
      },
      {
        kind: 'Course Notes',
        title: 'Elasticity Theory Lecture Notes',
        citation: 'Hanfeng Zhai, Department of Mechanical Engineering, Stanford University.',
        url: 'https://hanfengzhai.com/file/teaching/notes/Elasticity_Notes.pdf',
        linkLabel: 'PDF'
      },
      {
        kind: 'Course Intro',
        title: 'Stanford ME 340: Elasticity in Microscopic Structures',
        citation: 'Course overview and study guide, Stanford University.',
        url: 'https://hanfengzhai.com/file/teaching/intros/me340/',
        linkLabel: 'Open Page'
      }
    ]
  };
})();
