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
            <li><strong>Safe design limits:</strong> keep the von Mises stress $\sigma_{\mathrm{vM}}(\mathbf{x})$ below yield strength $\sigma_Y$ divided by safety factor $\mathrm{FS}$ at every point $\mathbf{x}$, and keep peak deflection $|w_{\max}|$ within limit $w_{\mathrm{allow}}$.</li>
            <li><strong>Three linked tools:</strong> computing these fields combines strain (shape change), equilibrium (force balance), and Hooke's law (stiffness), organized in the roadmap next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\sigma_{\mathrm{vM}} = \sqrt{\sigma_{xx}^2 - \sigma_{xx}\sigma_{yy} + \sigma_{yy}^2 + 3\tau_{xy}^2}, \qquad \mathrm{FS} = \frac{\sigma_Y}{\max_{\mathbf{x}} \sigma_{\mathrm{vM}}(\mathbf{x})}$$</div>
              <p>For a 2D plane-stress member with normal stresses $\sigma_{xx}, \sigma_{yy}$ and shear stress $\tau_{xy}$, the von Mises equivalent stress reduces the tensor to one scalar compared against uniaxial yield strength $\sigma_Y$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\sigma_{\mathrm{vM}}$`,
            short: 'von Mises stress',
            desc: R`Scalar equivalent stress measuring distortional loading intensity at point $\mathbf{x}$.`
          },
          {
            sym: R`$\mathbf{x}$`,
            short: 'Spatial position',
            desc: R`Coordinate vector locating a material point inside the loaded structure.`
          },
          {
            sym: R`$\sigma_Y$`,
            short: 'Yield strength',
            desc: R`Uniaxial stress threshold where permanent plastic deformation begins.`
          },
          {
            sym: R`$\mathrm{FS}$`,
            short: 'Factor of safety',
            desc: R`Ratio $\sigma_Y / \max_{\mathbf{x}} \sigma_{\mathrm{vM}}(\mathbf{x})$ measuring margin before yielding.`
          },
          {
            sym: R`$w_{\max}, w_{\mathrm{allow}}$`,
            short: 'Peak & allowable deflection',
            desc: R`Largest structural displacement magnitude and its permitted serviceability limit.`
          },
          {
            sym: R`$\sigma_{xx}, \sigma_{yy}, \tau_{xy}$`,
            short: 'In-plane stress components',
            desc: R`Normal stresses along $x, y$ and in-plane shear stress entering 2D $\sigma_{\mathrm{vM}}$.`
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
            summary: 'Classic continuum elasticity textbooks and Stanford solid mechanics lecture notes for deeper study.',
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
            <li><strong>Material tracking:</strong> starting with kinematics, each point moves from reference position $\mathbf{X}$ by displacement vector $\mathbf{u}(\mathbf{X})$ to deformed position $\mathbf{x}$.</li>
            <li><strong>Why gradients matter:</strong> a uniform shift moves every point equally, while spatial variation in $\mathbf{u}$ stretches edges and tilts corners, which we quantify next as strain.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$d\mathbf{x} = \mathbf{F}\,d\mathbf{X}, \qquad \mathbf{F} = \frac{\partial \mathbf{x}}{\partial \mathbf{X}} = \mathbf{I} + \nabla \mathbf{u}$$</div>
              <p>The deformation gradient $\mathbf{F}$ maps an infinitesimal reference line element $d\mathbf{X}$ to $d\mathbf{x}$, where $\mathbf{I}$ is the identity tensor and $\nabla\mathbf{u}$ is the displacement gradient. For small deformations ($\|\nabla \mathbf{u}\| \ll 1$), derivatives with respect to $\mathbf{X}$ and $\mathbf{x}$ coincide to first order.</p>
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
          },
          {
            sym: R`$\mathbf{F}, \mathbf{I}, \nabla\mathbf{u}$`,
            short: 'Deformation & displacement gradients',
            desc: R`Linear map $\mathbf{F} = \mathbf{I} + \nabla\mathbf{u}$ carrying $d\mathbf{X}$ to $d\mathbf{x}$, with identity tensor $\mathbf{I}$.`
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
            <li><strong>Normal strain:</strong> from displacement components $(u_x, u_y)$ in coordinates $(x, y)$, derivatives $\varepsilon_{xx}$ and $\varepsilon_{yy}$ record fractional length changes along horizontal and vertical edges.</li>
            <li><strong>Engineering shear:</strong> $\gamma_{xy} = 2\varepsilon_{xy}$ equals the right-angle decrease between perpendicular lines, though gradients can also spin a block rigidly as separated next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\varepsilon_{ij} = \frac{1}{2}\left(\frac{\partial u_i}{\partial x_j} + \frac{\partial u_j}{\partial x_i}\right), \qquad \varepsilon_v = \varepsilon_{xx} + \varepsilon_{yy} + \varepsilon_{zz}$$</div>
              <p>With indices $i, j \in \{x, y, z\}$, the symmetric strain tensor $\boldsymbol{\varepsilon}$ has components $\varepsilon_{ij}$. Including the out-of-plane normal strain $\varepsilon_{zz}$, its trace $\varepsilon_v = \mathrm{tr}(\boldsymbol{\varepsilon})$ equals the linearized fractional volume change $\Delta V / V_0$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$u_x, u_y$`,
            short: 'Displacement components',
            desc: R`Scalar components of displacement $\mathbf{u}$ along Cartesian axes $x$ and $y$.`
          },
          {
            sym: R`$\varepsilon_{xx}, \varepsilon_{yy}, \varepsilon_{zz}$`,
            short: 'Normal strains',
            desc: R`Dimensionless fractional elongations $\Delta L / L_0$ along the $x$, $y$, and $z$ axes.`
          },
          {
            sym: R`$\gamma_{xy}, \varepsilon_{xy}$`,
            short: 'Engineering & tensor shear',
            desc: R`Total right-angle change $\gamma_{xy}$ (in radians) and tensor component $\varepsilon_{xy} = \gamma_{xy}/2$.`
          },
          {
            sym: R`$\varepsilon_{ij}$`,
            short: 'Strain tensor components',
            desc: R`Symmetric small-strain entries $\frac{1}{2}(\partial u_i/\partial x_j + \partial u_j/\partial x_i)$ for $i, j \in \{x,y,z\}$.`
          },
          {
            sym: R`$\varepsilon_v$`,
            short: 'Volumetric strain',
            desc: R`Trace $\mathrm{tr}(\boldsymbol{\varepsilon})$ measuring small relative volume change $\Delta V / V_0$.`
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
            <li><strong>Unique split:</strong> every small displacement gradient $\nabla\mathbf{u}$ separates into symmetric strain $\boldsymbol{\varepsilon}$ and skew-symmetric spin $\boldsymbol{\omega}$, where $T$ denotes matrix transpose.</li>
            <li><strong>Zero stress from spin:</strong> turning a solid rigidly gives nonzero $\nabla\mathbf{u}$ while keeping $\boldsymbol{\varepsilon} = \mathbf{0}$, raising the next question of which strain fields fit together without gaps.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\boldsymbol{\omega} = \begin{bmatrix} 0 & -\theta_z \\ \theta_z & 0 \end{bmatrix}, \qquad \theta_z = \frac{1}{2}\left(\frac{\partial u_y}{\partial x} - \frac{\partial u_x}{\partial y}\right)$$</div>
              <p>Here $\theta_z$ is the small counterclockwise rigid rotation angle about the $z$-axis. For simple shear $u_x = \gamma y$ of magnitude $\gamma$, half the gradient gives symmetric distortion ($\varepsilon_{xy} = \gamma/2$) and half gives clockwise rotation ($\theta_z = -\gamma/2$).</p>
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
          },
          {
            sym: R`$\theta_z, \gamma$`,
            short: 'Spin angle & simple shear',
            desc: R`Counterclockwise in-plane rotation $\theta_z$ about $z$, and simple shear magnitude $\gamma$.`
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
            <li><strong>Overdetermined system:</strong> three 2D strain fields ($\varepsilon_{xx}, \varepsilon_{yy}, \varepsilon_{xy}$) derive from only two displacement components ($u_x, u_y$) over coordinates $(x, y)$.</li>
            <li><strong>Geometric glue:</strong> satisfying Saint-Venant's compatibility PDE guarantees deformed squares assemble without gaps or overlaps, completing kinematics before we turn to internal stress.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\eta = \frac{\partial^2 \varepsilon_{xx}}{\partial y^2} + \frac{\partial^2 \varepsilon_{yy}}{\partial x^2} - 2\frac{\partial^2 \varepsilon_{xy}}{\partial x\,\partial y} = 0$$</div>
              <p>Eliminating $u_x$ and $u_y$ by cross-differentiation shows the incompatibility residual $\eta$ must vanish, and on any simply connected domain $\eta = 0$ guarantees a single-valued displacement field $\mathbf{u}$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\varepsilon_{xx}, \varepsilon_{yy}$`,
            short: '2D normal strains',
            desc: R`Longitudinal strains along $x$ and $y$ linked by second derivatives in compatibility.`
          },
          {
            sym: R`$\varepsilon_{xy}$`,
            short: 'Tensor shear strain',
            desc: R`Off-diagonal component $\frac{1}{2}(\partial_y u_x + \partial_x u_y) = \gamma_{xy}/2$.`
          },
          {
            sym: R`$u_x, u_y$`,
            short: '2D displacement field',
            desc: R`Two scalar displacement components from which all three 2D strain fields derive.`
          },
          {
            sym: R`$\eta$`,
            short: 'Incompatibility residual',
            desc: R`Scalar $\partial_{yy}\varepsilon_{xx} + \partial_{xx}\varepsilon_{yy} - 2\partial_{xy}\varepsilon_{xy}$ measuring geometric mismatch.`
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
            <li><strong>Imaginary cut:</strong> entering Part II on internal forces, slicing a body along outward unit normal $\mathbf{n}$ exposes the force per area, or traction vector $\mathbf{t}(\mathbf{n})$.</li>
            <li><strong>Cauchy's theorem:</strong> one stress tensor $\boldsymbol{\sigma}$ determines the normal pull $\sigma_n$ and shear magnitude $\tau_n$ on every plane, and next we prove $\boldsymbol{\sigma}$ must be symmetric.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{bmatrix} t_x \\ t_y \end{bmatrix} = \begin{bmatrix} \sigma_{xx} & \tau_{xy} \\ \tau_{xy} & \sigma_{yy} \end{bmatrix} \begin{bmatrix} \cos\theta \\ \sin\theta \end{bmatrix}$$</div>
              <p>Balancing forces on a shrinking Cauchy tetrahedron proves $\mathbf{t}(\mathbf{n})$ is linear in $\mathbf{n} = (\cos\theta, \sin\theta)^T$. Here $(t_x, t_y)$ are traction components, $\theta$ is the normal angle, $\tau_{xy} = \sigma_{xy} = \sigma_{yx}$ by moment balance (next slide), and in 2D the signed shear projection is $\mathbf{m}\cdot\mathbf{t}$ along plane tangent $\mathbf{m} = (-\sin\theta, \cos\theta)^T$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{t}(\mathbf{n})$`,
            short: 'Traction vector',
            desc: R`Internal force per unit area with components $(t_x, t_y)$ acting across a cut plane.`
          },
          {
            sym: R`$\boldsymbol{\sigma}$`,
            short: 'Cauchy stress tensor',
            desc: R`Second-order tensor with entries $\sigma_{xx}, \sigma_{yy}, \tau_{xy}$ mapping $\mathbf{n}$ to $\mathbf{t}(\mathbf{n})$.`
          },
          {
            sym: R`$\mathbf{n}, \theta$`,
            short: 'Unit normal & cut angle',
            desc: R`Outward unit vector $(\cos\theta, \sin\theta)^T$ perpendicular to the cutting plane at angle $\theta$.`
          },
          {
            sym: R`$\sigma_n, \tau_n$`,
            short: 'Normal & shear tractions',
            desc: R`Perpendicular pull $\mathbf{n}\cdot\mathbf{t}$ and tangential shear projection magnitude $\|\mathbf{t} - \sigma_n\mathbf{n}\|$.`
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
            <li><strong>Torque balance:</strong> summing moments $M_z$ about $z$ on a block of edges $dx, dy, dz$ forces vertical-face shear $\sigma_{xy}$ and horizontal-face shear $\sigma_{yx}$ to match, yielding $\boldsymbol{\sigma} = \boldsymbol{\sigma}^T$.</li>
            <li><strong>Six entries and real axes:</strong> symmetry trims nine 3D components to six (three in 2D) and guarantees orthogonal shear-free principal planes, which we locate next via Mohr's circle.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$I_z \alpha_z = (\sigma_{xy} - \sigma_{yx})\,dx\,dy\,dz \implies \alpha_z \sim \frac{\sigma_{xy} - \sigma_{yx}}{\rho\,dx^2}$$</div>
              <p>Here $I_z$ is the block's rotational inertia about $z$, $\alpha_z$ is its angular acceleration, and $\rho$ is mass density. Without body couples, any mismatch $\sigma_{xy} \neq \sigma_{yx}$ drives infinite angular acceleration as $dx \to 0$.</p>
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
          },
          {
            sym: R`$M_z, dx, dy, dz$`,
            short: 'Moment & element edges',
            desc: R`Torque $M_z$ about the $z$-axis acting on an infinitesimal box of side lengths $dx, dy, dz$.`
          },
          {
            sym: R`$I_z, \alpha_z, \rho$`,
            short: 'Inertia, spin rate & density',
            desc: R`Element rotational inertia $I_z$, angular acceleration $\alpha_z$, and material mass density $\rho$.`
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
            <li><strong>Principal planes:</strong> from coordinate stresses $(\sigma_{xx}, \sigma_{yy}, \tau_{xy})$, rotating by principal angle $\theta_p$ removes shear stress and exposes extreme normal values $\sigma_1$ and $\sigma_2$.</li>
            <li><strong>Mohr's circle:</strong> rotating a plane by $\theta$ traces angle $2\theta$ around a circle of radius $\tau_{\max}$, describing stress at one point before we balance spatial stress variations next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \sigma_{x'}(\theta) &= \sigma_{\mathrm{avg}} + \frac{\sigma_{xx} - \sigma_{yy}}{2}\cos 2\theta + \tau_{xy}\sin 2\theta \\[4pt] \tau_{x'y'}(\theta) &= -\frac{\sigma_{xx} - \sigma_{yy}}{2}\sin 2\theta + \tau_{xy}\cos 2\theta, \qquad \tan 2\theta_p = \frac{2\tau_{xy}}{\sigma_{xx} - \sigma_{yy}} \end{aligned}$$</div>
              <p>On rotated axes $(x', y')$ at angle $\theta$, the transformed normal and shear stresses $(\sigma_{x'}, \tau_{x'y'})$ satisfy $(\sigma_{x'} - \sigma_{\mathrm{avg}})^2 + \tau_{x'y'}^2 = R^2$, with center $\sigma_{\mathrm{avg}} = (\sigma_{xx}+\sigma_{yy})/2$ and radius $R = \tau_{\max}$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\sigma_{xx}, \sigma_{yy}, \tau_{xy}$`,
            short: 'Coordinate stresses',
            desc: R`Known normal and shear stress components in the reference $(x, y)$ frame.`
          },
          {
            sym: R`$\sigma_1, \sigma_2$`,
            short: 'Principal stresses',
            desc: R`Maximum and minimum normal stresses (eigenvalues of $\boldsymbol{\sigma}$) on shear-free planes.`
          },
          {
            sym: R`$\sigma_{\mathrm{avg}}, R, \tau_{\max}$`,
            short: 'Circle center & radius',
            desc: R`Mean in-plane stress $\sigma_{\mathrm{avg}} = (\sigma_{xx}+\sigma_{yy})/2$ and maximum shear $R = \tau_{\max} = (\sigma_1 - \sigma_2)/2$.`
          },
          {
            sym: R`$\theta, \theta_p$`,
            short: 'Cut & principal angles',
            desc: R`Element rotation angle $\theta$ and principal orientation $\theta_p$ where $\tau_{x'y'} = 0$.`
          },
          {
            sym: R`$\sigma_{x'}, \tau_{x'y'}$`,
            short: 'Rotated stress components',
            desc: R`Normal and shear stress on a plane rotated counterclockwise by angle $\theta$.`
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
            <li><strong>Local force balance:</strong> across a region, spatial stress gradients $\nabla\cdot\boldsymbol{\sigma}$ on opposite faces must counter distributed body forces $\mathbf{b}$ such as gravity.</li>
            <li><strong>Universal yet open:</strong> this PDE governs every static solid, yet equilibrium alone cannot predict deformation until a material law connects stress to strain next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\frac{\partial \sigma_{xx}}{\partial x} + \frac{\partial \sigma_{xy}}{\partial y} + b_x = 0, \qquad \frac{\partial \sigma_{xy}}{\partial x} + \frac{\partial \sigma_{yy}}{\partial y} + b_y = 0$$</div>
              <p>Here $(b_x, b_y)$ are body-force components per unit volume. Applying the divergence theorem to $\int_{\partial\Omega} \boldsymbol{\sigma}\mathbf{n}\,dS + \int_{\Omega} \mathbf{b}\,dV = \mathbf{0}$ over any volume $\Omega$ with boundary $\partial\Omega$, area element $dS$, and volume element $dV$ yields the pointwise PDE.</p>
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
            sym: R`$\mathbf{b}, (b_x, b_y)$`,
            short: 'Body force density',
            desc: R`Distributed external force per unit volume such as self-weight $\rho\mathbf{g}$, with components $b_x, b_y$.`
          },
          {
            sym: R`$\Omega, \partial\Omega, dV, dS$`,
            short: 'Control volume & boundary',
            desc: R`Arbitrary material region $\Omega$ with volume element $dV$, surface $\partial\Omega$, and area element $dS$.`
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
            <li><strong>Two material constants:</strong> opening Part III, isotropic Hooke's law ties $\boldsymbol{\sigma}$ to strain $\boldsymbol{\varepsilon}$ and trace $\mathrm{tr}(\boldsymbol{\varepsilon})\,\mathbf{I}$ via Lamé constants $\mu$ (shear modulus $G$) and $\lambda$, set by Young's modulus $E$ and Poisson's ratio $\nu$.</li>
            <li><strong>Stability window:</strong> positive elastic energy requires $E \gt 0$ and $-1 \lt \nu \lt 0.5$, motivating the strain energy density formalized on the next slide.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$G = \mu = \frac{E}{2(1+\nu)}, \qquad K = \frac{E}{3(1-2\nu)}, \qquad \lambda = \frac{E\nu}{(1+\nu)(1-2\nu)}$$</div>
              <p>Here $\mathbf{I}$ is the identity tensor and $K$ is the bulk modulus measuring resistance to volume change. As $\nu \to 0.5^-$, both $K$ and $\lambda$ diverge, making volume change energetically impossible.</p>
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
            sym: R`$G, \mu, K, \lambda$`,
            short: 'Shear, bulk & Lamé moduli',
            desc: R`Isotropic elastic constants measuring resistance to shear ($G = \mu$), volume change ($K$), and dilation coupling ($\lambda$).`
          },
          {
            sym: R`$\mathrm{tr}(\boldsymbol{\varepsilon}), \mathbf{I}$`,
            short: 'Strain trace & identity',
            desc: R`Volumetric strain $\varepsilon_{xx} + \varepsilon_{yy} + \varepsilon_{zz}$ multiplying the second-order identity tensor $\mathbf{I}$.`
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
            <li><strong>Reversible storage:</strong> integrating Hooke's law gives energy density $W(\boldsymbol{\varepsilon})$ via the double-dot product $\boldsymbol{\sigma}:\boldsymbol{\varepsilon} = \sum_{i,j}\sigma_{ij}\varepsilon_{ij}$, recovered completely when unloaded.</li>
            <li><strong>Volume and shape split:</strong> $W$ divides into hydrostatic compression $W_{\mathrm{vol}}$ and shear distortion $W_{\mathrm{dist}}$, before we reduce 3D elasticity to 2D plane models next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$W_{\mathrm{vol}} = \frac{1}{2} K \varepsilon_v^2 = \frac{p^2}{2K}, \qquad W_{\mathrm{dist}} = G\,\mathbf{e}:\mathbf{e} = \frac{\sigma_{\mathrm{vM}}^2}{6G}$$</div>
              <p>Here $K$ is bulk modulus, $G$ is shear modulus, $\varepsilon_v = \mathrm{tr}(\boldsymbol{\varepsilon})$ is volumetric strain, $p = \frac{1}{3}\mathrm{tr}(\boldsymbol{\sigma})$ is mean stress, $\mathbf{e} = \boldsymbol{\varepsilon} - \frac{1}{3}\varepsilon_v\mathbf{I}$ is deviatoric strain, and $\sigma_{\mathrm{vM}}$ is the von Mises stress.</p>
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
            sym: R`$\boldsymbol{\sigma} : \boldsymbol{\varepsilon}$`,
            short: 'Tensor double-dot product',
            desc: R`Full index contraction $\sum_{i,j} \sigma_{ij}\varepsilon_{ij}$ yielding scalar work density.`
          },
          {
            sym: R`$W_{\mathrm{vol}}, W_{\mathrm{dist}}$`,
            short: 'Volumetric & distortional energy',
            desc: R`Parts of $W$ stored by hydrostatic volume change ($W_{\mathrm{vol}}$) and constant-volume shear ($W_{\mathrm{dist}}$).`
          },
          {
            sym: R`$p, \mathbf{e}, K, G$`,
            short: 'Mean stress, deviator & moduli',
            desc: R`Hydrostatic stress $p = \frac{1}{3}\mathrm{tr}(\boldsymbol{\sigma})$, deviatoric strain $\mathbf{e}$, bulk modulus $K$, and shear modulus $G$.`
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
            <li><strong>Thin plates:</strong> to reduce 3D elasticity to 2D, free faces keep out-of-plane stress $\sigma_{zz} = 0$, letting the plate thin via $\varepsilon_{zz} = -\frac{\nu}{E}(\sigma_{xx}+\sigma_{yy})$.</li>
            <li><strong>Thick constrained walls:</strong> surrounding material locks thickness strain $\varepsilon_{zz} = 0$, inducing $\sigma_{zz} = \nu(\sigma_{xx}+\sigma_{yy})$ and raising stiffness as we form the 2D governing PDEs next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$E_{\mathrm{eff}} = \frac{E}{1 - \nu^2}, \qquad \nu_{\mathrm{eff}} = \frac{\nu}{1 - \nu}$$</div>
              <p>Replacing Young's modulus $E$ and Poisson's ratio $\nu$ by the effective plane-strain constants $(E_{\mathrm{eff}}, \nu_{\mathrm{eff}})$ converts any 2D plane-stress formula directly into its plane-strain counterpart.</p>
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
          },
          {
            sym: R`$\sigma_{xx}, \sigma_{yy}$`,
            short: 'In-plane normal stresses',
            desc: R`Normal stresses in the $(x, y)$ plane driving out-of-plane Poisson contraction or constraint.`
          },
          {
            sym: R`$E_{\mathrm{eff}}, \nu_{\mathrm{eff}}$`,
            short: 'Effective plane-strain moduli',
            desc: R`Substituted stiffness $E/(1-\nu^2)$ and ratio $\nu/(1-\nu)$ mapping plane stress to plane strain.`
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
            <li><strong>Automatic equilibrium:</strong> in 2D with zero body force, setting $\sigma_{xx} = \phi_{,yy}$, $\sigma_{yy} = \phi_{,xx}$, and $\sigma_{xy} = -\phi_{,xy}$ (comma subscripts denote partial derivatives of Airy potential $\phi$) satisfies $\nabla\cdot\boldsymbol{\sigma} = \mathbf{0}$ identically.</li>
            <li><strong>One scalar PDE:</strong> adding strain compatibility collapses all 2D stress equations into the biharmonic PDE $\nabla^4\phi = 0$, unlocking exact beam and hole solutions next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\mu \nabla^2 \mathbf{u} + (\lambda + \mu)\nabla(\nabla\cdot\mathbf{u}) + \mathbf{b} = \mathbf{0}$$</div>
              <p>Eliminating stress directly in favor of displacement $\mathbf{u}$ gives the Navier-Cauchy vector PDE with Lamé constants $(\lambda, \mu)$, Laplacian $\nabla^2$, divergence $\nabla\cdot\mathbf{u}$, and body force $\mathbf{b}$. Airy's scalar potential $\phi(x, y)$ solves 2D zero-body-force problems analytically.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\phi(x, y)$`,
            short: 'Airy stress function',
            desc: R`Scalar 2D potential whose second partial derivatives ($\phi_{,yy}, \phi_{,xx}, -\phi_{,xy}$) give equilibrated stresses.`
          },
          {
            sym: R`$\nabla^4, \nabla^2$`,
            short: 'Biharmonic & Laplacian',
            desc: R`Repeated Laplacian $\nabla^4\phi = \nabla^2(\nabla^2\phi)$ from compatibility, and vector Laplacian $\nabla^2\mathbf{u}$.`
          },
          {
            sym: R`$\lambda, \mu, \mathbf{u}, \mathbf{b}$`,
            short: 'Navier-Cauchy variables',
            desc: R`Lamé constants $(\lambda, \mu)$, displacement vector $\mathbf{u}$, and body-force density $\mathbf{b}$.`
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
            <li><strong>Plane cross-sections:</strong> for flexural stiffness $EI$ under distributed load $q(x)$, flat slices stay normal to the deflected centerline $w(x)$, giving linear stress $\sigma_{xx}$ across height $y$ from bending moment $M(x)$.</li>
            <li><strong>Neutral axis:</strong> fiber stress vanishes at $y = 0$ and peaks at the top and bottom faces, whereas cutouts next create sharp local stress concentrations.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\kappa(x) = \frac{d^2 w}{dx^2} = \frac{M(x)}{EI}, \qquad I = \int_A y^2\,dA = \frac{b h^3}{12}$$</div>
              <p>With $w(x)$, $q(x)$, and $y$ positive upward, centerline curvature $\kappa(x)$ scales linearly with moment $M(x)$. Integrating $y^2$ over cross-sectional area $A$ gives $I = bh^3/12$ for a rectangle of width $b$ and height $h$, so doubling $h$ cuts peak stress by four and deflection by eight.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$w(x), q(x)$`,
            short: 'Deflection & distributed load',
            desc: R`Upward centerline displacement $w(x)$ and transverse load per unit length $q(x)$ along span $x$.`
          },
          {
            sym: R`$M(x), \kappa(x)$`,
            short: 'Bending moment & curvature',
            desc: R`Internal resisting moment $M(x)$ and centerline curvature $\kappa(x) = d^2w/dx^2 = M/(EI)$.`
          },
          {
            sym: R`$E, I, b, h$`,
            short: 'Stiffness & section geometry',
            desc: R`Young's modulus $E$ and second moment of area $I = \int_A y^2\,dA = bh^3/12$ for width $b$, height $h$.`
          },
          {
            sym: R`$\sigma_{xx}(x, y), y$`,
            short: 'Bending stress & fiber height',
            desc: R`Axial normal stress $\sigma_{xx} = -My/I$ at vertical distance $y$ above the neutral axis.`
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
            <li><strong>Triple the far-field load:</strong> cutting a circular hole of radius $a$ into a plate under far-field tension $\sigma_0$ raises rim hoop stress $\sigma_{\theta\theta}$ to $\sigma_{\max} = 3\sigma_0$ at polar angle $\theta = \pm 90^\circ$ ($K_t = 3$).</li>
            <li><strong>Rapid local decay:</strong> stress flows smoothly around the hole and relaxes back near $\sigma_0$ within a few radii ($r \approx 3a$), completing our core tour before references.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\sigma_{\theta\theta}(r, \theta) = \frac{\sigma_0}{2}\left(1 + \frac{a^2}{r^2}\right) - \frac{\sigma_0}{2}\left(1 + 3\frac{a^4}{r^4}\right)\cos 2\theta$$</div>
              <p>Derived from a polar biharmonic Airy potential at radial distance $r \ge a$ and angle $\theta$ from the load axis, the Kirsch solution predicts both the $3\sigma_0$ tensile peak at the crown and $-\sigma_0$ compression at $\theta = 0^\circ, 180^\circ$.</p>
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
            sym: R`$\sigma_0, \sigma_{\max}$`,
            short: 'Far-field & peak stresses',
            desc: R`Remote uniaxial tensile stress $\sigma_0$ and maximum rim stress $\sigma_{\max} = 3\sigma_0$.`
          },
          {
            sym: R`$K_t$`,
            short: 'Stress concentration factor',
            desc: R`Ratio $\sigma_{\max} / \sigma_0$ measuring peak local stress amplification around a cutout.`
          },
          {
            sym: R`$a, r, \theta$`,
            short: 'Hole radius & polar coords',
            desc: R`Circular cutout radius $a$, radial distance $r \ge a$, and angle $\theta$ from the load axis. Remarkably, $K_t = 3$ is independent of $a$ in a wide plate.`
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
        sym: R`$\mathrm{FS}, w_{\max}, w_{\mathrm{allow}}$`,
        short: 'Safety factor & deflection limits',
        desc: R`Yield margin $\sigma_Y / \max_{\mathbf{x}}\sigma_{\mathrm{vM}}(\mathbf{x})$ and peak versus allowable deflection.`,
        part: 'The Problem'
      },
      {
        sym: R`$\mathbf{X}, \mathbf{x}, \mathbf{u}, \mathbf{F}$`,
        short: 'Coordinates, displacement & gradient',
        desc: R`Material map $\mathbf{x}(\mathbf{X}) = \mathbf{X} + \mathbf{u}(\mathbf{X})$ and deformation gradient $\mathbf{F} = \mathbf{I} + \nabla\mathbf{u}$.`,
        part: 'Part I · Strain'
      },
      {
        sym: R`$\varepsilon_{xx}, \varepsilon_{yy}, \gamma_{xy}, \varepsilon_v$`,
        short: 'Normal, shear & volumetric strain',
        desc: R`Fractional edge elongations, corner angle reduction $\gamma_{xy} = 2\varepsilon_{xy}$, and volume trace $\varepsilon_v$.`,
        part: 'Part I · Strain'
      },
      {
        sym: R`$\boldsymbol{\varepsilon}, \boldsymbol{\omega}, \theta_z$`,
        short: 'Strain, rotation & spin angle',
        desc: R`Symmetric and skew-symmetric parts of $\nabla\mathbf{u}$, with in-plane spin angle $\theta_z$.`,
        part: 'Part I · Strain'
      },
      {
        sym: R`$\eta$`,
        short: 'Compatibility residual',
        desc: R`Scalar $\partial_{yy}\varepsilon_{xx} + \partial_{xx}\varepsilon_{yy} - 2\partial_{xy}\varepsilon_{xy}$ vanishing for continuous fields.`,
        part: 'Part I · Strain'
      },
      {
        sym: R`$\mathbf{t}(\mathbf{n}), \mathbf{n}, \sigma_n, \tau_n$`,
        short: 'Traction, normal & components',
        desc: R`Internal force per area $\mathbf{t} = \boldsymbol{\sigma}\mathbf{n}$ split into normal pull $\sigma_n$ and shear $\tau_n$.`,
        part: 'Part II · Stress'
      },
      {
        sym: R`$\boldsymbol{\sigma}$`,
        short: 'Cauchy stress tensor',
        desc: R`Symmetric stress tensor ($\boldsymbol{\sigma} = \boldsymbol{\sigma}^T$) mapping surface normals to traction vectors.`,
        part: 'Part II · Stress'
      },
      {
        sym: R`$\sigma_1, \sigma_2, \tau_{\max}, \theta_p$`,
        short: 'Principal stress, shear & angle',
        desc: R`Eigenvalues of $\boldsymbol{\sigma}$, Mohr's circle radius $(\sigma_1 - \sigma_2)/2$, and principal angle $\theta_p$.`,
        part: 'Part II · Stress'
      },
      {
        sym: R`$\nabla\cdot\boldsymbol{\sigma}, \mathbf{b}$`,
        short: 'Stress divergence & body force',
        desc: R`Equilibrium balance $\nabla\cdot\boldsymbol{\sigma} + \mathbf{b} = \mathbf{0}$ per unit volume.`,
        part: 'Part II · Stress'
      },
      {
        sym: R`$E, \nu, G, K, \lambda, \mu$`,
        short: 'Isotropic elastic moduli',
        desc: R`Young's modulus $E$, Poisson's ratio $\nu$, shear modulus $G=\mu$, bulk modulus $K$, and Lamé constant $\lambda$.`,
        part: 'Part III · Laws'
      },
      {
        sym: R`$W, W_{\mathrm{vol}}, W_{\mathrm{dist}}$`,
        short: 'Strain energy densities',
        desc: R`Total reversible elastic energy $\frac{1}{2}\boldsymbol{\sigma}:\boldsymbol{\varepsilon}$ split into volumetric and shape parts.`,
        part: 'Part III · Laws'
      },
      {
        sym: R`$\sigma_{zz}, \varepsilon_{zz}, E_{\mathrm{eff}}, \nu_{\mathrm{eff}}$`,
        short: 'Plane stress & plane strain',
        desc: R`Out-of-plane state ($\sigma_{zz}=0$ or $\varepsilon_{zz}=0$) and effective plane-strain moduli.`,
        part: 'Part III · Laws'
      },
      {
        sym: R`$\phi(x, y), \nabla^4$`,
        short: 'Airy potential & biharmonic',
        desc: R`Scalar 2D stress potential satisfying $\nabla^4\phi = 0$ for equilibrated compatible stress.`,
        part: 'Part III · Laws'
      },
      {
        sym: R`$w(x), q(x), M(x), I$`,
        short: 'Beam deflection, load, moment & inertia',
        desc: R`Euler-Bernoulli variables obeying $EI w'''' = q$, $\kappa = M/(EI)$, and $\sigma_{xx} = -My/I$.`,
        part: 'Part III · Laws'
      },
      {
        sym: R`$\sigma_{\theta\theta}, \sigma_0, K_t, a$`,
        short: 'Hoop stress, far-field, SCF & radius',
        desc: R`Kirsch polar stress concentration peaking at $K_t = 3$ for a uniaxial circular hole of radius $a$.`,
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
