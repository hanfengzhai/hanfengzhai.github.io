(function () {
  'use strict';

  const R = String.raw;
  const ME346A = (window.ME346A = window.ME346A || {});

  ME346A.DECK_DATA = {
    meta: {
      title: 'Introduction to Statistical Mechanics',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      term: 'Winter 2027',
      exploreUrl: 'https://explorecourses.stanford.edu/search?q=ME346A&view=timeschedule&filter-coursestatus-Active=on&academicYear=20262027',
      notesUrl: 'https://hanfengzhai.com/file/teaching/notes/ME346A_CourseSummary.pdf',
      pdfUrl: 'https://hanfengzhai.com/file/teaching/notes/ME346A_CourseSummary.pdf'
    },

    parts: {
      intro: { label: 'Overview', shortLabel: 'Intro' },
      'part-1': { label: 'Part I · Ensembles', shortLabel: 'Part I · Ensembles' },
      'part-2': { label: 'Part II · Ising Models', shortLabel: 'Part II · Ising' },
      'part-3': { label: 'Part III · Quantum & DOS', shortLabel: 'Part III · Quantum' },
      synthesis: { label: 'Workflow & Resources', shortLabel: 'Synthesis' }
    },

    slides: [
      // 01. Hero
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-ensemble',
        title: 'Introduction to Statistical Mechanics',
        plainTitle: 'Introduction to Statistical Mechanics',
        subtitle: 'A visual guide to Stanford ME 346A (Winter 2027): how microscopic fluctuations govern macroscopic thermodynamics and phase behavior.',
        overviewHint: 'Title & Live Thermal Gas',
        symbols: []
      },

      // 02. Course at a glance
      {
        id: 'glance',
        partId: 'intro',
        layout: 'bento',
        labId: 'ensemble-mini',
        title: 'Course at a glance',
        plainTitle: 'Course at a glance',
        lead: 'How do macroscopic laws of temperature, pressure, and phase transitions emerge from $10^{23}$ fluctuating particles?',
        overviewHint: 'Scope & Course Links',
        contentHtml: R`
          <article class="bento-card">
            <div class="bento-card-kicker">Course</div>
            <h3 class="bento-card-title">Stanford ME 346A</h3>
            <p class="bento-card-body">Winter 2027, 3 units (<a href="https://explorecourses.stanford.edu/search?q=ME346A&amp;view=timeschedule&amp;filter-coursestatus-Active=on&amp;academicYear=20262027" target="_blank" rel="noopener">ExploreCourses ↗</a>). Instructor: Prof. Wei Cai.</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">Core Arc</div>
            <h3 class="bento-card-title">Micro to Macro</h3>
            <p class="bento-card-body">Ensembles &amp; counting $\to$ interacting Ising spins $\to$ quantum gases.</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">Preparation</div>
            <h3 class="bento-card-title">Molecular Simulation</h3>
            <p class="bento-card-body">Builds the theoretical foundation for ME 346B and ME 346C simulations.</p>
          </article>
          <article class="bento-card">
            <div class="bento-card-kicker">Study Aid</div>
            <h3 class="bento-card-title">Course Summary</h3>
            <p class="bento-card-body"><a href="https://hanfengzhai.com/file/teaching/notes/ME346A_CourseSummary.pdf" target="_blank" rel="noopener">Review PDF ↗</a> · <a href="https://hanfengzhai.com/note" target="_blank" rel="noopener">All Notes ↗</a></p>
          </article>
        `,
        symbols: [
          { sym: R`$\Omega$`, short: 'Microstate count', desc: 'Number of accessible microstates consistent with fixed isolated energy, volume, and particle number.' },
          { sym: R`$Z$`, short: 'Canonical partition function', desc: R`Sum of Boltzmann weights $Z = \sum_i e^{-\beta E_i}$ normalizing canonical microstate probabilities.` },
          { sym: R`$k_B$`, short: 'Boltzmann constant', desc: R`Fundamental constant linking thermal energy $k_B T$ to Kelvin temperature ($1.381 \times 10^{-23}\,\mathrm{J/K}$).` },
          { sym: R`$\beta$`, short: 'Inverse temperature', desc: R`Thermodynamic inverse temperature $\beta = (k_B T)^{-1}$.` }
        ]
      },

      // 03. Three-step workflow
      {
        id: 'structure',
        partId: 'intro',
        layout: 'flow',
        labId: 'three-step-pipeline',
        title: 'The three-step workflow',
        plainTitle: 'Three-step workflow',
        overviewHint: 'Ensemble → Counting → Derivatives',
        contentHtml: R`
          <div class="mini-stat-grid">
            <div class="mini-stat part-part-1">
              <strong class="mini-stat-val">1. Ensemble</strong>
              <span class="mini-stat-label">Match fixed $(N,V,E)$, $(N,V,T)$, or $(V,T,\mu)$.</span>
            </div>
            <div class="mini-stat part-part-2">
              <strong class="mini-stat-val">2. Count</strong>
              <span class="mini-stat-label">Build $\Omega$ or $Z$ with exact symmetry factors.</span>
            </div>
            <div class="mini-stat part-part-3">
              <strong class="mini-stat-val">3. Differentiate</strong>
              <span class="mini-stat-label">Extract $A, \langle E \rangle, S, C_V$ from $\ln Z$.</span>
            </div>
          </div>
          <p class="slide-takeaway"><strong>Recurring recipe:</strong> Fix constraints $\to$ compute $\ln Z$ $\to$ differentiate for macroscopic observables.</p>
        `,
        symbols: [
          { sym: R`$N, V, E$`, short: 'Isolated state variables', desc: 'Particle number $N$, system volume $V$, and total energy $E$ held fixed in the microcanonical ensemble.' },
          { sym: R`$T, \mu$`, short: 'Bath control knobs', desc: 'Absolute temperature $T$ and chemical potential $\mu$ imposed by thermal and particle reservoirs.' },
          { sym: R`$A$`, short: 'Helmholtz free energy', desc: R`Canonical thermodynamic potential $A = -k_B T \ln Z = \langle E \rangle - TS$.` },
          { sym: R`$C_V$`, short: 'Heat capacity', desc: R`Constant-volume heat capacity $C_V = (\partial \langle E \rangle / \partial T)_{V,N}$ driven by energy fluctuations.` }
        ]
      },

      // 04. Course outline
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Course outline',
        plainTitle: 'Outline',
        lead: 'Six core modules taking us from isolated state counting to interacting spins and quantum gases.',
        overviewHint: '6 Course Modules',
        outlineItems: [
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Microstates & Boltzmann entropy',
            summary: R`Isolated systems, equal a priori probability, and why thermal equilibrium maximizes $\Omega$.`,
            targetId: 'microcanonical'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Canonical ensemble & partition function',
            summary: R`Coupling to a heat bath yields $p_i = e^{-\beta E_i}/Z$ and all potentials from $\ln Z$.`,
            targetId: 'canonical'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Degeneracy & particle counting',
            summary: R`Distinguishable vs. identical particles, the $1/N!$ factor, and quantum occupancy limits.`,
            targetId: 'counting'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: '1D Ising model & transfer matrix',
            summary: R`Exact partition function via matrix eigenvalues and why 1D chains stay disordered at $T \gt 0$.`,
            targetId: 'ising-1d'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: '2D Ising phase transition & Monte Carlo',
            summary: R`Onsager critical temperature $T_c$ and Metropolis single-spin sampling.`,
            targetId: 'ising-2d'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Density of states & quantum gases',
            summary: R`General $k$-space counting for electrons, phonons, and photons under Fermi and Bose rules.`,
            targetId: 'dos'
          }
        ]
      },

      // 05. Microcanonical ensemble
      {
        id: 'microcanonical',
        partId: 'part-1',
        layout: 'split',
        labId: 'boltzmann-entropy',
        title: 'Microstates, macrostates & entropy',
        plainTitle: 'Microcanonical Entropy',
        overviewHint: 'Boltzmann Entropy & Equilibrium',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Boltzmann Entropy &amp; Temperature</div>
            $$S = k_B \ln \Omega(E, V, N), \qquad \frac{1}{T} = \left(\frac{\partial S}{\partial E}\right)_{V,N}$$
          </div>
          <ul class="bullet-list">
            <li><strong>Equal probability postulate:</strong> an isolated system at fixed $(N, V, E)$ samples every accessible microstate with identical probability $1/\Omega$.</li>
            <li><strong>Why equilibrium forms:</strong> when two subsystems share energy $E = E_1 + E_2$, total multiplicity $\Omega_1(E_1)\Omega_2(E_2)$ peaks sharply where $\partial S_1/\partial E_1 = \partial S_2/\partial E_2$, defining equal temperature $T_1 = T_2$.</li>
          </ul>
          <p class="slide-takeaway">Next, we couple a small system to a large thermal reservoir at fixed $T$ to obtain the canonical ensemble.</p>
        `,
        symbols: [
          { sym: R`$S$`, short: 'Boltzmann entropy', desc: R`Macroscopic entropy $S = k_B \ln \Omega$ measuring the log-count of accessible microstates.` },
          { sym: R`$\Omega(E,V,N)$`, short: 'Multiplicity', desc: 'Total number of microstates in a thin energy shell around total energy $E$.' },
          { sym: R`$E_1, E_2$`, short: 'Subsystem energies', desc: 'Energy partition between two weakly coupled subsystems whose sum $E = E_1 + E_2$ is conserved.' },
          { sym: R`$T$`, short: 'Absolute temperature', desc: R`Thermodynamic temperature defined via $1/T = (\partial S / \partial E)_{V,N}$.` }
        ]
      },

      // 06. Canonical ensemble
      {
        id: 'canonical',
        partId: 'part-1',
        layout: 'split',
        labId: 'boltzmann-weights',
        title: 'Canonical ensemble & partition function',
        plainTitle: 'Canonical Ensemble',
        overviewHint: 'Boltzmann Weights & ln Z',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Boltzmann Distribution &amp; Free Energy</div>
            $$p_i = \frac{e^{-\beta E_i}}{Z}, \qquad Z = \sum_i e^{-\beta E_i}, \qquad A = -k_B T \ln Z$$
          </div>
          <ul class="bullet-list">
            <li><strong>Heat bath coupling:</strong> at fixed $(N, V, T)$, microstate $i$ carries energy $E_i$ with Boltzmann probability $p_i = e^{-\beta E_i}/Z$, where $\beta = (k_B T)^{-1}$.</li>
            <li><strong>Observables from $\ln Z$:</strong> differentiating $\ln Z$ directly yields mean energy $\langle E \rangle = -\partial \ln Z / \partial \beta$ and heat capacity $C_V = k_B \beta^2 (\langle E^2 \rangle - \langle E \rangle^2)$.</li>
          </ul>
          <p class="slide-takeaway">Building $Z$ accurately requires counting degenerate states without overcounting identical particles, which we examine next.</p>
        `,
        symbols: [
          { sym: R`$p_i, E_i$`, short: 'Microstate weight & energy', desc: 'Boltzmann probability $p_i$ and exact energy $E_i$ of microstate $i$.' },
          { sym: R`$\langle E \rangle$`, short: 'Mean internal energy', desc: R`Canonical ensemble average energy $-\partial \ln Z / \partial \beta$.` },
          { sym: R`$A$`, short: 'Helmholtz free energy', desc: R`Canonical potential $A = -k_B T \ln Z$ whose derivatives give $S$ and pressure $p$.` }
        ]
      },

      // 07. Particle counting
      {
        id: 'counting',
        partId: 'part-1',
        layout: 'split',
        labId: 'particle-counting',
        title: 'Degeneracy & particle counting',
        plainTitle: 'State Counting',
        overviewHint: 'Distinguishable vs. Identical',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Partition Sums &amp; Degeneracy</div>
            $$Z_{\mathrm{dist}} = z^N, \qquad Z_{\mathrm{class,id}} = \frac{z^N}{N!}, \qquad Z = \sum_E g(E)\,e^{-\beta E}$$
          </div>
          <ul class="bullet-list">
            <li><strong>Distinguishability matters:</strong> localized spins on fixed lattice sites are distinguishable ($Z = z^N$), whereas identical gas molecules require dividing by $N!$ to avoid Gibbs overcounting.</li>
            <li><strong>Quantum occupancy rules:</strong> when energy levels are discrete, degeneracy $g(E)$ depends on whether particles allow multiple occupancy (bosons) or obey Pauli exclusion (fermions).</li>
          </ul>
          <p class="slide-takeaway">So far particles were non-interacting; next we add nearest-neighbor couplings in the 1D Ising model.</p>
        `,
        symbols: [
          { sym: R`$z$`, short: 'Single-particle partition sum', desc: 'Partition function of one isolated particle or localized spin before forming an $N$-body product.' },
          { sym: R`$N!$`, short: 'Gibbs permutation factor', desc: 'Divisor removing $N!$ redundant label permutations of identical classical particles.' },
          { sym: R`$g(E)$`, short: 'Level degeneracy', desc: 'Number of distinct quantum microstates sharing the exact same energy $E$.' }
        ]
      },

      // 08. 1D Ising model
      {
        id: 'ising-1d',
        partId: 'part-2',
        layout: 'split',
        labId: 'transfer-matrix',
        title: '1D Ising model & transfer matrix',
        plainTitle: '1D Ising & Transfer Matrix',
        overviewHint: 'Exact Eigenvalues λ±',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">1D Chain &amp; Transfer Matrix</div>
            $$H = -J \sum_{i=1}^{N} s_i s_{i+1} - h \sum_{i=1}^{N} s_i, \qquad Z_{\mathrm{per}} = \mathrm{Tr}(\mathbf{P}^N) = \lambda_+^N + \lambda_-^N$$
          </div>
          <ul class="bullet-list">
            <li><strong>Transfer matrix trick:</strong> factoring the Boltzmann weight of each nearest-neighbor bond $(s_i, s_{i+1})$ into a $2\times 2$ matrix $\mathbf{P}$ turns the $2^N$-term sum into matrix multiplication.</li>
            <li><strong>Why 1D has no $T_c \gt 0$:</strong> at zero field ($h=0$), $\lambda_+ = 2\cosh(\beta J) \gt \lambda_- = 2\sinh(\beta J)$ for all finite $\beta$, so free energy per spin $f = -k_B T \ln \lambda_+$ stays analytic with zero spontaneous magnetization.</li>
          </ul>
          <p class="slide-takeaway">Adding a second spatial dimension creates domain-wall tension that stabilizes a true phase transition at $T_c \gt 0$.</p>
        `,
        symbols: [
          { sym: R`$s_i \in \{\pm 1\}$`, short: 'Ising spin variable', desc: 'Discrete up ($+1$) or down ($-1$) magnetic moment at lattice site $i$.' },
          { sym: R`$J$`, short: 'Exchange coupling', desc: 'Nearest-neighbor interaction strength favoring aligned spins when $J \gt 0$.' },
          { sym: R`$h$`, short: 'External magnetic field', desc: 'Uniform field biasing spins toward $+1$ ($h \gt 0$) or $-1$ ($h \lt 0$).' },
          { sym: R`$\mathbf{P}, \lambda_\pm$`, short: 'Transfer matrix & eigenvalues', desc: 'Local bond-weight matrix $\mathbf{P}$ whose largest eigenvalue $\lambda_+$ dominates $Z$ as $N \to \infty$.' }
        ]
      },

      // 09. 2D Ising model & Monte Carlo
      {
        id: 'ising-2d',
        partId: 'part-2',
        layout: 'split',
        labId: 'ising-2d-mc',
        title: '2D Ising phase transition & Monte Carlo',
        plainTitle: '2D Ising & Monte Carlo',
        overviewHint: 'Onsager Tc & Metropolis',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Onsager Critical Point &amp; Metropolis Rule</div>
            $$k_B T_c = \frac{2J}{\ln(1+\sqrt{2})} \approx 2.269\,J, \qquad P_{\mathrm{acc}} = \min\!\left(1,\, e^{-\beta\Delta E}\right)$$
          </div>
          <ul class="bullet-list">
            <li><strong>Spontaneous symmetry breaking:</strong> on a 2D square lattice, Onsager's exact critical temperature $T_c$ separates an ordered ferromagnetic phase ($T \lt T_c$, $|M| \gt 0$) from a disordered paramagnet ($T \gt T_c$).</li>
            <li><strong>Metropolis sampling:</strong> when exact sums are intractable, single-spin flips accepted with probability $\min(1, e^{-\beta\Delta E})$ sample the canonical Boltzmann distribution.</li>
          </ul>
          <p class="slide-takeaway">Having seen classical spin models, we turn in Part III to quantum energy spectra and density of states.</p>
        `,
        symbols: [
          { sym: R`$T_c$`, short: 'Critical temperature', desc: 'Onsager phase-transition temperature $2J / [k_B \ln(1+\sqrt{2})]$ in the 2D square-lattice Ising model.' },
          { sym: R`$M$`, short: 'Magnetization per spin', desc: R`Order parameter $M = N^{-1}\sum_i s_i$ vanishing above $T_c$ at zero field.` },
          { sym: R`$\Delta E$`, short: 'Trial flip energy change', desc: 'Energy difference caused by flipping one candidate spin during a Metropolis Monte Carlo step.' }
        ]
      },

      // 10. Density of states
      {
        id: 'dos',
        partId: 'part-3',
        layout: 'split',
        labId: 'kspace-dos',
        title: 'Density of states in k-space',
        plainTitle: 'Density of States',
        overviewHint: 'Electrons, Phonons & Photons',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Master 3D k-Space Counting</div>
            $$g(E) = \frac{dN}{dE} = \frac{V}{2\pi^2}\,\frac{k^2}{v_g}, \qquad v_g = \frac{dE}{dk}$$
          </div>
          <ul class="bullet-list">
            <li><strong>Universal $k$-space counting:</strong> counting standing waves in a 3D box of volume $V$ replaces discrete mode sums with a single integral weighted by the density of states $g(E)$.</li>
            <li><strong>Dispersion sets the scaling:</strong> quadratic electrons ($E = \hbar^2 k^2/2m$) give $g(E) \propto \sqrt{E}$, while linear phonons ($E = \hbar c_s k$) and photons ($E = \hbar c k$) both give $g(E) \propto E^2$.</li>
          </ul>
          <p class="slide-takeaway">Combining $g(E)$ with the mean occupation per mode determines all thermodynamic properties of quantum gases next.</p>
        `,
        symbols: [
          { sym: R`$g(E)$`, short: 'Density of states', desc: 'Number of quantum states per unit energy interval at energy $E$.' },
          { sym: R`$k$`, short: 'Wavevector magnitude', desc: 'Spatial wavevector modulus $k = 2\pi/\lambda$ indexing plane-wave modes in $k$-space.' },
          { sym: R`$v_g$`, short: 'Energy slope', desc: 'Derivative $dE/dk$ relating energy shell thickness $dE$ to wavevector shell $dk$.' },
          { sym: R`$\hbar, c_s, c$`, short: 'Planck constant & wave speeds', desc: 'Reduced Planck constant $\hbar$, sound speed $c_s$ (phonons), and light speed $c$ (photons).' }
        ]
      },

      // 11. Quantum occupations
      {
        id: 'quantum-gases',
        partId: 'part-3',
        layout: 'split',
        labId: 'quantum-occupations',
        title: 'Fermi–Dirac & Bose–Einstein statistics',
        plainTitle: 'Quantum Statistics',
        overviewHint: 'FD, BE & Classical Limit',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-card-label">Mean Mode Occupation</div>
            $$\bar{n}(\epsilon) = \frac{1}{e^{\beta(\epsilon - \mu)} \pm 1} \;\xrightarrow{\beta(\epsilon-\mu)\gg 1}\; e^{-\beta(\epsilon-\mu)}$$
          </div>
          <ul class="bullet-list">
            <li><strong>Fermions ($+$) vs. bosons ($-$):</strong> Pauli exclusion caps Fermi–Dirac occupancy at $1$, forming a sharp Fermi surface near $\mu$ at low $T$, while Bose–Einstein occupancy can grow unboundedly as $\epsilon \to \mu$.</li>
            <li><strong>Classical recovery:</strong> at high temperature or low density where $e^{\beta(\epsilon-\mu)} \gg 1$, both quantum laws collapse onto the classical Maxwell–Boltzmann tail.</li>
          </ul>
          <p class="slide-takeaway">Together, ensembles, state counting, Ising models, and quantum distributions form the unified ME 346A toolkit.</p>
        `,
        symbols: [
          { sym: R`$\bar{n}(\epsilon)$`, short: 'Mean mode occupation', desc: 'Average number of particles occupying a single-particle quantum state of energy $\epsilon$.' },
          { sym: R`$\epsilon$`, short: 'Single-particle energy', desc: 'Energy of an individual orbital or normal-mode excitation.' },
          { sym: R`$\mu$`, short: 'Chemical potential', desc: 'Energy cost to add one particle to the system, setting the Fermi level at $T \to 0$ for fermions.' }
        ]
      },

      // 12. Synthesis & Resources
      {
        id: 'synthesis',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'Course workflow & resources',
        plainTitle: 'Synthesis & Resources',
        lead: 'Keep the three-step canonical recipe handy for every problem set, exam, and molecular simulation.',
        overviewHint: 'Summary & Study Links',
        symbols: []
      }
    ],

    references: [
      {
        kind: 'Course Catalog',
        title: 'ME 346A: Introduction to Statistical Mechanics (Winter 2027)',
        citation: 'Stanford ExploreCourses (Instructor: Prof. Wei Cai; TA: Hanfeng Zhai).',
        url: 'https://explorecourses.stanford.edu/search?q=ME346A&view=timeschedule&filter-coursestatus-Active=on&academicYear=20262027',
        linkLabel: 'Open ExploreCourses'
      },
      {
        kind: 'Study Companion',
        title: 'ME 346A Course Review & Formula Summary',
        citation: 'Hanfeng Zhai, Stanford Mechanical Engineering.',
        url: 'https://hanfengzhai.com/file/teaching/notes/ME346A_CourseSummary.pdf',
        linkLabel: 'Open Course Summary PDF'
      },
      {
        kind: 'All Teaching Notes',
        title: 'Problem Sessions, Reviews & Interactive Tools',
        citation: 'Hanfeng Zhai Teaching Notes Archive.',
        url: 'https://hanfengzhai.com/note',
        linkLabel: 'Open Notes Page'
      }
    ],

    allSymbols: [
      { sym: R`$N, V, E$`, desc: 'Fixed particle number $N$, volume $V$, and total energy $E$ in the microcanonical ensemble.', part: 'Part I · Ensembles' },
      { sym: R`$\Omega(E, V, N)$`, desc: 'Microstate multiplicity counting accessible states in a thin shell around energy $E$.', part: 'Part I · Ensembles' },
      { sym: R`$S$`, desc: R`Boltzmann entropy $S = k_B \ln \Omega$ measuring microstate multiplicity.`, part: 'Part I · Ensembles' },
      { sym: R`$k_B, T, \beta$`, desc: R`Boltzmann constant $k_B$, absolute temperature $T$, and inverse temperature $\beta = (k_B T)^{-1}$.`, part: 'Part I · Ensembles' },
      { sym: R`$p_i, E_i$`, desc: 'Canonical Boltzmann probability $p_i = e^{-\beta E_i}/Z$ and energy $E_i$ of microstate $i$.', part: 'Part I · Ensembles' },
      { sym: R`$Z, z$`, desc: 'Full $N$-body canonical partition function $Z$ and single-particle partition sum $z$.', part: 'Part I · Ensembles' },
      { sym: R`$A$`, desc: R`Helmholtz free energy $A = -k_B T \ln Z = \langle E \rangle - TS$.`, part: 'Part I · Ensembles' },
      { sym: R`$C_V$`, desc: R`Constant-volume heat capacity $C_V = k_B\beta^2(\langle E^2\rangle - \langle E\rangle^2)$.`, part: 'Part I · Ensembles' },
      { sym: R`$g(E)$`, desc: 'Energy-level degeneracy (discrete) or density of states per unit energy (continuum).', part: 'Part I · Ensembles' },
      { sym: R`$s_i, J, h$`, desc: 'Ising spin $s_i \in \{\pm 1\}$, nearest-neighbor coupling $J$, and external magnetic field $h$.', part: 'Part II · Ising Models' },
      { sym: R`$\mathbf{P}, \lambda_\pm$`, desc: '1D Ising transfer matrix $\mathbf{P}$ and its two eigenvalues $\lambda_+, \lambda_-$.', part: 'Part II · Ising Models' },
      { sym: R`$T_c, M$`, desc: R`Onsager 2D critical temperature $T_c \approx 2.269\,J/k_B$ and magnetization per spin $M$.`, part: 'Part II · Ising Models' },
      { sym: R`$\Delta E$`, desc: 'Single-spin flip energy change in Metropolis Monte Carlo sampling.', part: 'Part II · Ising Models' },
      { sym: R`$k, v_g$`, desc: 'Wavevector magnitude $k$ and energy dispersion slope $v_g = dE/dk$ in 3D $k$-space.', part: 'Part III · Quantum & DOS' },
      { sym: R`$\bar{n}(\epsilon), \epsilon, \mu$`, desc: 'Mean occupation $\bar{n}(\epsilon)$ at single-particle energy $\epsilon$ and chemical potential $\mu$.', part: 'Part III · Quantum & DOS' }
    ]
  };
})();
