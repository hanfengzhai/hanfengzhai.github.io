(function () {
  'use strict';

  const R = String.raw;
  const DMD = (window.DMD = window.DMD || {});

  DMD.DECK_DATA = {
    meta: {
      title: 'Dynamic Mode Decomposition',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      badge: 'Interactive Studio',
      notesPageUrl: 'https://hanfengzhai.com/note',
      siteHomeUrl: 'https://hanfengzhai.com/'
    },

    parts: {
      intro: { label: 'The Problem', shortLabel: 'Problem' },
      'part-1': { label: 'Part I · Linear Snapshot Dynamics', shortLabel: 'Part I · Core DMD' },
      'part-2': { label: 'Part II · Nonlinear Lifting (Koopman)', shortLabel: 'Part II · Koopman' },
      'part-3': { label: 'Part III · Control, Noise & Physics', shortLabel: 'Part III · Extensions' },
      synthesis: { label: 'Solving Your Dataset', shortLabel: 'Synthesis' }
    },

    slides: [
      // 01. Hero
      {
        id: 'hero',
        partId: 'intro',
        layout: 'hero',
        labId: 'hero-dmd-field',
        title: 'Dynamic Mode Decomposition',
        plainTitle: 'Dynamic Mode Decomposition',
        subtitle: 'Extracting coupled spatial patterns, frequencies, and forecasts straight from snapshot data.',
        overviewHint: 'Title & Live Spectral Wavefield',
        symbols: []
      },

      // 02. The Problem: Extracting Dynamics from Snapshots (POD vs. FFT vs. DMD)
      {
        id: 'pod-fft-dmd',
        partId: 'intro',
        layout: 'compare',
        labId: 'pod-fft-dmd-lab',
        title: 'The problem: extracting dynamics from snapshots',
        plainTitle: 'The problem: POD vs. FFT vs. DMD',
        lectureBadges: ['Schmid 2010 · Spatiotemporal Decomposition'],
        overviewHint: 'Why POD & FFT Fall Short',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Target Decomposition</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">$\mathbf{x}_k \approx \sum_{j=1}^{r} \boldsymbol{\phi}_j \mu_j^k b_j,$</span>
              <span class="eq-token">$\mu_j = e^{(\sigma_j + i\,2\pi f_j)\Delta t}$</span>
            </div>
          </div>
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">Space (POD) · Time (FFT)</div>
              <h3>Separate Views</h3>
              <p>POD ranks spatial shapes; FFT separates frequencies on fixed waves.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">Space + Time Together</div>
              <h3>DMD Pairs Both</h3>
              <p>Each spatial pattern $\boldsymbol{\phi}_j$ gets one clean frequency $f_j$ and growth rate $\sigma_j$.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\mathbf{U}, \boldsymbol{\Sigma}, \mathbf{V}$`, short: 'POD / SVD factors', desc: R`Orthogonal spatial modes $\mathbf{U}$, singular values $\boldsymbol{\Sigma}$, and temporal histories $\mathbf{V}$.` },
          { sym: R`$\boldsymbol{\phi}_j$`, short: 'DMD spatial mode', desc: R`Coherent spatial structure evolving with a single complex eigenvalue $\mu_j$.` },
          { sym: R`$\sigma_j, f_j$`, short: 'Growth & frequency', desc: R`Exponential growth/decay rate $\sigma_j$ and temporal frequency $f_j$ in Hz.` }
        ]
      },

      // 03. The DMD Solution Pipeline
      {
        id: 'roadmap',
        partId: 'intro',
        layout: 'flow',
        labId: 'dmd-pipeline-lab',
        title: 'The DMD solution pipeline',
        plainTitle: 'The DMD solution pipeline',
        overviewHint: 'Core Pipeline & Three Parts',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Pipeline</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">$\mathbf{X}, \mathbf{X}' \to$ SVD $\to \tilde{\mathbf{A}} \to (\mu_j, \boldsymbol{\phi}_j) \to \mathbf{x}(t)$</span>
            </div>
          </div>
          <div class="mini-stat-grid">
            <div class="mini-stat part-part-1">
              <strong class="mini-stat-val">I. Core DMD</strong>
              <span class="mini-stat-label">Find spatial patterns &amp; frequencies.</span>
            </div>
            <div class="mini-stat part-part-2">
              <strong class="mini-stat-val">II. Nonlinear</strong>
              <span class="mini-stat-label">Feature lifting &amp; time delays.</span>
            </div>
            <div class="mini-stat part-part-3">
              <strong class="mini-stat-val">III. Real Data</strong>
              <span class="mini-stat-label">Control, noise, sparsity, physics.</span>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$\mathbf{X}, \mathbf{X}'$`, short: 'Snapshot pairs', desc: R`Time-shifted data matrices $\mathbf{X}=[\mathbf{x}_1,\dots,\mathbf{x}_{m-1}]$ and $\mathbf{X}'=[\mathbf{x}_2,\dots,\mathbf{x}_m]$.` },
          { sym: R`$\mathbf{A}, \tilde{\mathbf{A}}$`, short: 'Linear operators', desc: R`Full best-fit propagator $\mathbf{A}=\mathbf{X}'\mathbf{X}^+$ and compact $r\times r$ POD projection $\tilde{\mathbf{A}}$.` },
          { sym: R`$\boldsymbol{\phi}_j, \mu_j$`, short: 'Mode & eigenvalue', desc: R`Coherent spatial DMD mode $\boldsymbol{\phi}_j$ evolving by discrete multiplier $\mu_j$ per step.` },
          { sym: R`$\mathbf{x}(t)$`, short: 'State forecast', desc: R`Continuous-time modal superposition $\sum_{j=1}^r \boldsymbol{\phi}_j e^{\omega_j t} b_j$.` }
        ]
      },

      // 04. Tools We Build to Solve It
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'Tools we build to solve it',
        plainTitle: 'Tools we build to solve it',
        lead: 'Eight visual tools from basic linear snapshots to nonlinear lifting and real noisy data.',
        overviewHint: '8 Problem-Solving Tools',
        outlineItems: [
          {
            partId: 'intro',
            partTag: 'The Problem',
            title: 'POD, FFT, and DMD',
            summary: R`How DMD pairs each spatial pattern with its own clean frequency and growth rate.`,
            targetId: 'pod-fft-dmd'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'SVD and Exact DMD',
            summary: R`Compressing huge snapshots with SVD to find modes via a tiny eigenproblem.`,
            targetId: 'exact-dmd'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Spectrum and forecasting',
            summary: R`Reading decay vs. growth on the unit circle and predicting future states fast.`,
            targetId: 'eigen-plane'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: '2D flow decomposition',
            summary: R`Separating steady wakes from oscillating vortex-shedding patterns.`,
            targetId: 'wake-modes'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Koopman operator and EDMD',
            summary: R`Making nonlinear systems look linear by tracking smart measurement functions.`,
            targetId: 'koopman-theory'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Time-delay Hankel DMD',
            summary: R`Stacking past readings to unfold hidden dynamics from a single sensor.`,
            targetId: 'hankel-delay'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Control, noise, and sparsity',
            summary: R`Handling external inputs, fixing sensor-noise bias, and pruning weak modes.`,
            targetId: 'dmdc-control'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Physics constraints and workflow',
            summary: R`Baking physical conservation laws into DMD plus a 7-step practical checklist.`,
            targetId: 'pidmd-constraints'
          }
        ],
        symbols: []
      },

      // 05. Snapshot matrices and SVD rank
      {
        id: 'snapshot-svd',
        partId: 'part-1',
        layout: 'split',
        labId: 'svd-truncation-lab',
        title: 'Snapshot matrices and SVD rank',
        plainTitle: 'Snapshot matrices and SVD rank',
        lectureBadges: ['Kutz et al. 2016 · Gavish-Donoho Threshold'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Best Linear Step &amp; Low-Rank SVD</div>
            <div>$$\mathbf{X}' \approx \mathbf{A}\mathbf{X}, \qquad \mathbf{X} \approx \mathbf{U}_r \boldsymbol{\Sigma}_r \mathbf{V}_r^*$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Step rule:</strong> find the single linear matrix $\mathbf{A}$ advancing each snapshot to the next.</li>
            <li><strong>Denoising:</strong> keep only the top $r$ SVD patterns standing above sensor noise.</li>
          </ul>
          <details class="math-drawer">
            <summary>Eckart-Young Bound &amp; Optimal Threshold ω(β)</summary>
            <div class="math-drawer-body">
              <p>Truncating at rank $r$ attains $\|\mathbf{X}-\mathbf{X}_r\|_F = \bigl(\sum_{j \gt r}\sigma_j^2\bigr)^{1/2}$. For aspect ratio $\beta = m/n \le 1$, Gavish-Donoho approximates $\omega(\beta) \approx 0.56\beta^3 - 0.95\beta^2 + 1.82\beta + 1.43$.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\mathbf{X}, \mathbf{X}'$`, short: 'Snapshot matrices', desc: R`Data matrices of consecutive $n$-dimensional states shifted by one time step $\Delta t$.` },
          { sym: R`$\mathbf{X}^+$`, short: 'Pseudoinverse', desc: R`Moore-Penrose pseudoinverse computed via truncated SVD $\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}\mathbf{U}_r^*$.` },
          { sym: R`$\mathbf{U}_r, \boldsymbol{\Sigma}_r, \mathbf{V}_r$`, short: 'Rank-r SVD', desc: R`Leading $r$ left singular vectors, singular values, and right singular vectors of $\mathbf{X}$.` },
          { sym: R`$\sigma_j, \tau$`, short: 'Singular values & cutoff', desc: R`Singular values $\sigma_1 \ge \dots \ge \sigma_r$ and Gavish-Donoho denoising threshold $\tau$.` }
        ]
      },

      // 06. Exact DMD algorithm
      {
        id: 'exact-dmd',
        partId: 'part-1',
        layout: 'split',
        labId: 'exact-dmd-stepper',
        title: 'Exact DMD algorithm',
        plainTitle: 'Exact DMD algorithm',
        lectureBadges: ['Tu et al. 2014 · Projected Operator'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Compact $r \times r$ Eigenproblem</div>
            <div>$$\tilde{\mathbf{A}} = \mathbf{U}_r^* \mathbf{X}' \mathbf{V}_r \boldsymbol{\Sigma}_r^{-1}, \qquad \boldsymbol{\Phi} = \mathbf{X}' \mathbf{V}_r \boldsymbol{\Sigma}_r^{-1} \mathbf{W}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Avoid huge matrices:</strong> solve a tiny $r \times r$ eigenproblem without building $n \times n$ matrix $\mathbf{A}$.</li>
            <li><strong>Full modes:</strong> project reduced eigenvectors $\mathbf{W}$ back into full spatial shapes $\boldsymbol{\Phi}$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Exact Eigenvector Proof (Tu et al. 2014)</summary>
            <div class="math-drawer-body">
              <div>$$\mathbf{A}\boldsymbol{\Phi}_{\mathrm{exact}} = (\mathbf{X}'\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}\mathbf{U}_r^*)(\mathbf{X}'\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}\mathbf{W}) = \mathbf{X}'\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}\tilde{\mathbf{A}}\mathbf{W} = \boldsymbol{\Phi}_{\mathrm{exact}}\boldsymbol{\Lambda}$$</div>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\tilde{\mathbf{A}}$`, short: 'Reduced operator', desc: R`Compact $r\times r$ projection of $\mathbf{A}$ onto the leading POD subspace $\mathrm{span}(\mathbf{U}_r)$.` },
          { sym: R`$\mathbf{W}, \boldsymbol{\Lambda}$`, short: 'Reduced eigenpairs', desc: R`Eigenvectors $\mathbf{W}$ and diagonal eigenvalue matrix $\boldsymbol{\Lambda}=\mathrm{diag}(\mu_1,\dots,\mu_r)$ of $\tilde{\mathbf{A}}$.` },
          { sym: R`$\boldsymbol{\Phi}_{\mathrm{exact}}$`, short: 'Exact DMD modes', desc: R`Full-state eigenvectors $\mathbf{X}'\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}\mathbf{W}$ living in the column space of $\mathbf{X}'$.` },
          { sym: R`$\boldsymbol{\Phi}_{\mathrm{proj}}$`, short: 'Projected modes', desc: R`Orthogonally projected modes $\mathbf{U}_r\mathbf{W}$ confined to the column space of $\mathbf{X}$.` }
        ]
      },

      // 07. Discrete vs. continuous spectrum
      {
        id: 'eigen-plane',
        partId: 'part-1',
        layout: 'split',
        labId: 'eigen-unit-circle',
        title: 'Discrete vs. continuous spectrum',
        plainTitle: 'Discrete vs. continuous spectrum',
        lectureBadges: ['Spectral Stability · Unit Circle to Half-Plane'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Growth Rate &amp; Frequency</div>
            <div>$$\omega_j = \frac{\ln \mu_j}{\Delta t} = \underbrace{\sigma_j}_{\text{growth}} + i\,\underbrace{2\pi f_j}_{\text{frequency}}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Unit circle test:</strong> inside ($|\mu_j|\lt 1$) decays, on the circle oscillates steadily, outside grows.</li>
            <li><strong>Sampling limit:</strong> waves faster than $1/(2\Delta t)$ fold back as fake slower frequencies.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mu_j$`, short: 'Discrete eigenvalue', desc: R`Complex multiplier per step $\Delta t$; radius $|\mu_j|$ sets stability and angle sets frequency.` },
          { sym: R`$\omega_j$`, short: 'Continuous eigenvalue', desc: R`Logarithmic continuous-time rate $\omega_j = (\ln\mu_j)/\Delta t = \sigma_j + i\,2\pi f_j$.` },
          { sym: R`$\Delta t$`, short: 'Sampling interval', desc: R`Uniform time increment between consecutive columns of $\mathbf{X}$ and $\mathbf{X}'$.` },
          { sym: R`$f_{\mathrm{Nyq}}$`, short: 'Nyquist frequency', desc: R`Maximum unaliased frequency $(2\Delta t)^{-1}$ resolved at sampling step $\Delta t$.` }
        ]
      },

      // 08. Mode amplitudes and forecasting
      {
        id: 'amplitudes-forecast',
        partId: 'part-1',
        layout: 'split',
        labId: 'vandermonde-forecast-lab',
        title: 'Mode amplitudes and forecasting',
        plainTitle: 'Mode amplitudes and forecasting',
        lectureBadges: ['Initial Projection vs. Optimal Vandermonde Fit'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Instant Time Forecast</div>
            <div>$$\mathbf{x}(t) \approx \sum_{j=1}^{r} \boldsymbol{\phi}_j\, e^{\omega_j t}\, b_j$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Direct prediction:</strong> jump to any future time $t$ by evaluating one weighted sum of modes.</li>
            <li><strong>Better weights:</strong> fitting $b_j$ across every frame beats trusting one noisy starting snapshot.</li>
          </ul>
          <details class="math-drawer">
            <summary>Closed-Form Normal Equation for b<sub>opt</sub> (Jovanović 2014)</summary>
            <div class="math-drawer-body">
              <div>$$\mathbf{P}\mathbf{b}_{\mathrm{opt}} = \mathbf{q}, \quad \mathbf{P} = (\boldsymbol{\Phi}^*\boldsymbol{\Phi}) \circ \overline{(\mathbf{V}_{\mathrm{and}}\mathbf{V}_{\mathrm{and}}^*)}, \quad \mathbf{q} = \overline{\mathrm{diag}(\mathbf{V}_{\mathrm{and}}\mathbf{X}^*\boldsymbol{\Phi})}$$</div>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\mathbf{b}, b_j$`, short: 'Mode amplitudes', desc: R`Initial modal weights combining spatial modes $\boldsymbol{\phi}_j$ in the spectral expansion.` },
          { sym: R`$\mathbf{V}_{\mathrm{and}}$`, short: 'Vandermonde matrix', desc: R`Temporal evolution matrix with entries $(\mathbf{V}_{\mathrm{and}})_{jk} = \mu_j^{k-1}$.` },
          { sym: R`$\mathbf{P}, \mathbf{q}$`, short: 'Amplitude Gram system', desc: R`Positive-semidefinite matrix $\mathbf{P}$ and vector $\mathbf{q}$ giving optimal weights $\mathbf{b}_{\mathrm{opt}}=\mathbf{P}^{-1}\mathbf{q}$.` },
          { sym: R`$\circ$`, short: 'Hadamard product', desc: R`Elementwise matrix product combining spatial Gram $\boldsymbol{\Phi}^*\boldsymbol{\Phi}$ and temporal Gram $\mathbf{V}_{\mathrm{and}}\mathbf{V}_{\mathrm{and}}^*$.` }
        ]
      },

      // 09. 2D coherent flow decomposition
      {
        id: 'wake-modes',
        partId: 'part-1',
        layout: 'split',
        labId: 'vortex-wake-lab',
        title: '2D coherent flow decomposition',
        plainTitle: '2D coherent flow decomposition',
        lectureBadges: ['Fluid Mechanics · Cylinder Wake Harmonics'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Wake Harmonics</div>
            <div>$$\omega(\mathbf{r}, t) \approx \boldsymbol{\phi}_0(\mathbf{r}) + 2\,\mathrm{Re}\!\sum_{h=1}^{H} b_h\,\boldsymbol{\phi}_h(\mathbf{r})\,e^{i\,2\pi h f_{\mathrm{St}} t}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Mean + shedding:</strong> $\mu_0 = 1$ pulls out the steady wake; pairs isolate oscillating vortices.</li>
            <li><strong>Moving eddies:</strong> mode phase shows how vortices travel downstream over time.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathrm{vec}(\cdot)$`, short: 'Spatial stacking', desc: R`Column-wise flattening of a 2D/3D field snapshot onto a vector in $\mathbb{R}^{N_x N_y}$.` },
          { sym: R`$\mathrm{St}$`, short: 'Strouhal number', desc: R`Dimensionless shedding frequency $\mathrm{St} = f_{\mathrm{St}} D / U_\infty$ behind a bluff body.` },
          { sym: R`$\boldsymbol{\phi}_0, \boldsymbol{\phi}_h$`, short: 'Mean & harmonic modes', desc: R`Time-averaged wake mode ($\mu_0=1$) and $h$-th vortex-shedding spatial harmonic.` },
          { sym: R`$\arg(\boldsymbol{\phi}_h)$`, short: 'Spatial phase field', desc: R`Complex mode phase encoding traveling wave direction and convective speed.` }
        ]
      },

      // 10. Koopman operator theory
      {
        id: 'koopman-theory',
        partId: 'part-2',
        layout: 'split',
        labId: 'koopman-lifting-lab',
        title: 'Koopman operator theory',
        plainTitle: 'Koopman operator theory',
        lectureBadges: ['Rowley et al. 2009 · Global Linearization'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Linear View of Nonlinear Motion</div>
            <div>$$\mathbf{x}_{k+1} = \mathbf{F}(\mathbf{x}_k) \;\Longrightarrow\; (\mathcal{K} g)(\mathbf{x}) = g\bigl(\mathbf{F}(\mathbf{x})\bigr)$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Big idea:</strong> nonlinear dynamics become linear when you track the right measurements $g(\mathbf{x})$.</li>
            <li><strong>Exact lift:</strong> tracking $[x_1, x_2, x_1^2]^\top$ turns a quadratic ODE into a $3\times 3$ linear system.</li>
          </ul>
          <details class="math-drawer">
            <summary>Exact 3×3 Lifted Linear Generator</summary>
            <div class="math-drawer-body">
              <div>$$\frac{\mathrm{d}}{\mathrm{d}t}\begin{bmatrix} x_1 \\ x_2 \\ x_1^2 \end{bmatrix} = \begin{bmatrix} \lambda_1 & 0 & 0 \\ 0 & \lambda_2 & -\lambda_2 \\ 0 & 0 & 2\lambda_1 \end{bmatrix}\begin{bmatrix} x_1 \\ x_2 \\ x_1^2 \end{bmatrix}$$</div>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\mathbf{F}(\mathbf{x})$`, short: 'Nonlinear flow map', desc: R`Discrete-time state transition map $\mathbf{x}_{k+1}=\mathbf{F}(\mathbf{x}_k)$ of a nonlinear system.` },
          { sym: R`$\mathcal{K}$`, short: 'Koopman operator', desc: R`Infinite-dimensional linear operator advancing scalar observables via $(\mathcal{K}g)(\mathbf{x}) = g(\mathbf{F}(\mathbf{x}))$.` },
          { sym: R`$g(\mathbf{x})$`, short: 'Observable function', desc: R`Measurement function mapping state space into $\mathbb{C}$ (e.g., polynomials or sensor readings).` },
          { sym: R`$\varphi_j, \mathbf{v}_j$`, short: 'Koopman eigenpair & mode', desc: R`Intrinsic linear coordinate $\varphi_j(\mathbf{x})$ ($\mathcal{K}\varphi_j=\mu_j\varphi_j$) and its vector Koopman mode $\mathbf{v}_j$.` }
        ]
      },

      // 11. Extended DMD and observable lifting
      {
        id: 'edmd-observables',
        partId: 'part-2',
        layout: 'split',
        labId: 'edmd-dictionary-lab',
        title: 'Extended DMD and observable lifting',
        plainTitle: 'Extended DMD and observable lifting',
        lectureBadges: ['Williams et al. 2015 · Finite Dictionary Projection'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">DMD on Nonlinear Features</div>
            <div>$$\mathbf{K} = \boldsymbol{\Psi}_{\mathbf{X}'} \boldsymbol{\Psi}_{\mathbf{X}}^+, \qquad \boldsymbol{\psi}(\mathbf{x}) = \begin{bmatrix} \psi_1(\mathbf{x}) & \cdots & \psi_p(\mathbf{x}) \end{bmatrix}^\top$$</div>
          </div>
          <ul class="point-list">
            <li><strong>How it works:</strong> compute nonlinear features $\boldsymbol{\psi}(\mathbf{x})$ (like polynomials) and run standard DMD.</li>
            <li><strong>Balance:</strong> too few features miss curvature; too many features overfit noise.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\psi}(\mathbf{x})$`, short: 'Observable dictionary', desc: R`Vector of $p$ nonlinear feature functions spanning the finite approximation subspace.` },
          { sym: R`$\boldsymbol{\Psi}_{\mathbf{X}}, \boldsymbol{\Psi}_{\mathbf{X}'}$`, short: 'Lifted snapshots', desc: R`Dictionary evaluations across snapshot pairs $\mathbf{X}$ and $\mathbf{X}'$.` },
          { sym: R`$\mathbf{K}$`, short: 'Finite Koopman matrix', desc: R`Least-squares projection $\boldsymbol{\Psi}_{\mathbf{X}'}\boldsymbol{\Psi}_{\mathbf{X}}^+$ approximating $\mathcal{K}$ on $\mathrm{span}(\boldsymbol{\psi})$.` },
          { sym: R`$\mathbf{G}$`, short: 'Observable Gram matrix', desc: R`Empirical inner-product matrix $\frac{1}{m}\boldsymbol{\Psi}_{\mathbf{X}}\boldsymbol{\Psi}_{\mathbf{X}}^*$ governing EDMD conditioning.` }
        ]
      },

      // 12. Time-delay and Hankel DMD
      {
        id: 'hankel-delay',
        partId: 'part-2',
        layout: 'split',
        labId: 'hankel-delay-lab',
        title: 'Time-delay and Hankel DMD',
        plainTitle: 'Time-delay and Hankel DMD',
        lectureBadges: ['Brunton et al. 2017 · Takens Embedding & HAVOK'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Stacking Past Measurements</div>
            <div>$$\mathbf{H} = \begin{bmatrix} \mathbf{x}_1 & \mathbf{x}_2 & \cdots & \mathbf{x}_{m-q+1} \\ \vdots & \vdots & \ddots & \vdots \\ \mathbf{x}_q & \mathbf{x}_{q+1} & \cdots & \mathbf{x}_m \end{bmatrix} = \mathbf{U}\boldsymbol{\Sigma}\mathbf{V}^*$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Hidden states:</strong> stacking $q$ time-shifted copies unfolds full dynamics from a single sensor.</li>
            <li><strong>Automatic basis:</strong> delay SVD creates linear coordinates without hand-picking features.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{H}$`, short: 'Hankel delay matrix', desc: R`Block-Hankel matrix formed by stacking $q$ time-shifted copies of snapshot trajectories.` },
          { sym: R`$q$`, short: 'Delay embedding depth', desc: R`Number of lagged copies stacked per column to unfold hidden phase-space states.` },
          { sym: R`$\mathbf{v}_{1:r-1}, v_r$`, short: 'Delay & forcing coords', desc: R`Leading linear eigen-time-delay coordinates $\mathbf{v}_{1:r-1}$ and intermittent nonlinear forcing $v_r$.` }
        ]
      },

      // 13. DMD with control (DMDc)
      {
        id: 'dmdc-control',
        partId: 'part-3',
        layout: 'split',
        labId: 'dmdc-control-lab',
        title: 'DMD with control (DMDc)',
        plainTitle: 'DMD with control (DMDc)',
        lectureBadges: ['Proctor et al. 2016 · Disambiguating Actuation'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Natural Motion + Control Push</div>
            <div>$$\mathbf{x}_{k+1} = \mathbf{A}\mathbf{x}_k + \mathbf{B}\mathbf{u}_k$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Separate steering:</strong> including input $\mathbf{u}_k$ keeps external pushes from corrupting natural modes $\mathbf{A}$.</li>
            <li><strong>Learn both:</strong> stacking states and inputs recovers both system behavior $\mathbf{A}$ and control gain $\mathbf{B}$.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\mathbf{u}_k, \boldsymbol{\Upsilon}$`, short: 'Control inputs', desc: R`Exogenous actuation vector $\mathbf{u}_k$ and control snapshot matrix $\boldsymbol{\Upsilon}=[\mathbf{u}_1,\dots,\mathbf{u}_{m-1}]$.` },
          { sym: R`$\mathbf{B}$`, short: 'Actuation matrix', desc: R`Linear control operator mapping inputs $\mathbf{u}_k$ into state transitions.` },
          { sym: R`$\boldsymbol{\Omega}$`, short: 'Augmented data matrix', desc: R`Stacked state-and-control matrix $[\mathbf{X}^\top, \boldsymbol{\Upsilon}^\top]^\top$ factored by input-space SVD.` },
          { sym: R`$\hat{\mathbf{U}}$`, short: 'Output-space basis', desc: R`Left singular vectors of $\mathbf{X}' \approx \hat{\mathbf{U}}\hat{\boldsymbol{\Sigma}}\hat{\mathbf{V}}^*$ projecting $\mathbf{A}$ and $\mathbf{B}$.` }
        ]
      },

      // 14. Noise bias: fbDMD and TLS-DMD
      {
        id: 'noise-debiasing',
        partId: 'part-3',
        layout: 'split',
        labId: 'noise-bias-lab',
        title: 'Noise bias: fbDMD and TLS-DMD',
        plainTitle: 'Noise bias: fbDMD and TLS-DMD',
        lectureBadges: ['Dawson et al. 2016 · Hemati et al. 2017'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Forward-Backward Bias Fix</div>
            <div>$$\mathbf{A}_{\mathrm{fb}} = \bigl(\mathbf{A}_{\mathrm{fwd}}\,\mathbf{A}_{\mathrm{bwd}}^{-1}\bigr)^{1/2}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Noise trap:</strong> noisy measurements pull standard DMD eigenvalues inward, faking extra damping.</li>
            <li><strong>Clean fix:</strong> averaging forward and backward fits (or total least squares) cancels the bias.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$\sigma_n^2$`, short: 'Noise variance', desc: R`Additive isotropic measurement noise variance causing systematic eigenvalue attenuation.` },
          { sym: R`$\mathbf{A}_{\mathrm{fb}}$`, short: 'Forward-backward DMD', desc: R`Geometric average $(\mathbf{A}_{\mathrm{fwd}}\mathbf{A}_{\mathrm{bwd}}^{-1})^{1/2}$ canceling opposite forward and backward noise biases.` },
          { sym: R`$\mathbf{Z}, \mathbf{P}_r$`, short: 'TLS matrix & projector', desc: R`Vertically augmented snapshot pair $\mathbf{Z}$ and rank-$r$ row-space projector $\mathbf{P}_r = \mathbf{V}_{Z,r}\mathbf{V}_{Z,r}^*$.` }
        ]
      },

      // 15. Sparsity-promoting and multi-resolution DMD
      {
        id: 'sparsity-mrdmd',
        partId: 'part-3',
        layout: 'split',
        labId: 'spdmd-mrdmd-lab',
        title: 'Sparsity-promoting and multi-resolution DMD',
        plainTitle: 'Sparsity-promoting and multi-resolution DMD',
        lectureBadges: ['Jovanović et al. 2014 · Kutz et al. 2016'],
        contentHtml: R`
          <div class="content-tabs">
            <div class="content-tab-bar" role="tablist">
              <button type="button" class="content-tab-btn is-active" data-content-tab="spdmd" role="tab" aria-selected="true">spDMD</button>
              <button type="button" class="content-tab-btn" data-content-tab="mrdmd" role="tab" aria-selected="false">mrDMD</button>
            </div>
            <div class="content-tab-panel is-active" data-content-panel="spdmd">
              <div class="eq-card is-accent">
                <div class="eq-card-label">Keep Only Essential Modes</div>
                <div>$$\min_{\mathbf{b}} \; \bigl\|\mathbf{X} - \boldsymbol{\Phi}\,\mathrm{diag}(\mathbf{b})\,\mathbf{V}_{\mathrm{and}}\bigr\|_F^2 + \gamma \sum_{j=1}^{r} |b_j|$$</div>
              </div>
              <ul class="point-list">
                <li><strong>Trim clutter:</strong> raising penalty $\gamma$ drops weak noisy modes and keeps the key patterns.</li>
              </ul>
            </div>
            <div class="content-tab-panel" data-content-panel="mrdmd">
              <div class="eq-card is-accent">
                <div class="eq-card-label">Zoom In Across Time Windows</div>
                <div>$$|\omega_k| \lt \rho_\ell \;\Longrightarrow\; \text{subtract slow modes, split } T \to T/2$$</div>
              </div>
              <ul class="point-list">
                <li><strong>Short bursts:</strong> peeling slow trends and splitting windows catches brief transient events.</li>
              </ul>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$\gamma$`, short: 'Sparsity weight', desc: R`Regularization scalar $\gamma \ge 0$ controlling the number of nonzero mode amplitudes in spDMD.` },
          { sym: R`$\mathcal{S}_\gamma$`, short: 'Active mode support', desc: R`Selected subset of non-zero mode indices polished via constrained least squares.` },
          { sym: R`$\ell, \rho_\ell$`, short: 'mrDMD level & cutoff', desc: R`Dyadic refinement level $\ell$ and frequency cutoff $\rho_\ell$ separating slow and fast dynamics.` }
        ]
      },

      // 16. Physics-informed DMD (piDMD)
      {
        id: 'pidmd-constraints',
        partId: 'part-3',
        layout: 'split',
        labId: 'pidmd-manifold-lab',
        title: 'Physics-informed DMD (piDMD)',
        plainTitle: 'Physics-informed DMD (piDMD)',
        lectureBadges: ['Baddoo et al. 2023 · Matrix Manifolds'],
        contentHtml: R`
          <div class="eq-card is-accent">
            <div class="eq-card-label">Enforce Known Physics Laws</div>
            <div>$$\mathbf{A}_{\mathrm{pi}} = \arg\min_{\mathbf{A} \in \mathcal{M}} \|\mathbf{X}' - \mathbf{A}\mathbf{X}\|_F$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Exact laws:</strong> restricting $\mathbf{A}$ enforces energy conservation, symmetry, or shift invariance.</li>
            <li><strong>Needs less data:</strong> known structure cuts free parameters and blocks noise overfitting.</li>
          </ul>
          <details class="math-drawer">
            <summary>Locality &amp; Hamiltonian Manifolds (Banded, Skew-Symmetric)</summary>
            <div class="math-drawer-body">
              <p>Banded/tridiagonal $\mathcal{M}$ enforces local stencil couplings like finite differences; skew-symmetric $\mathbf{A}=-\mathbf{A}^*$ enforces Hamiltonian conservation with purely imaginary continuous spectra.</p>
            </div>
          </details>
        `,
        symbols: [
          { sym: R`$\mathcal{M}$`, short: 'Physics matrix manifold', desc: R`Structured operator set encoding physical laws (orthogonal, symmetric, circulant, banded, causal).` },
          { sym: R`$\mathbf{A}_{\mathrm{orth}}$`, short: 'Orthogonal Procrustes', desc: R`Energy-preserving unitary operator with all eigenvalues locked exactly to $|\mu_j|=1$.` },
          { sym: R`$\mathcal{F}$`, short: 'Discrete Fourier matrix', desc: R`Unitary DFT matrix diagonalizing shift-invariant circulant operators.` }
        ]
      },

      // 17. 7-step DMD workflow and variant guide
      {
        id: 'workflow-selector',
        partId: 'synthesis',
        layout: 'split',
        labId: 'dmd-workflow-lab',
        title: '7-step DMD workflow and variant guide',
        plainTitle: '7-step DMD workflow and variant guide',
        lectureBadges: ['Practical Checklist · Variant Diagnostics'],
        contentHtml: R`
          <ul class="point-list is-numbered">
            <li class="is-step-active" data-workflow-step="0" tabindex="0"><strong>Collect frames:</strong> stack snapshots evenly in time.</li>
            <li data-workflow-step="1" tabindex="0"><strong>Add coordinates:</strong> lift features or stack time delays if needed.</li>
            <li data-workflow-step="2" tabindex="0"><strong>Denoise:</strong> pick SVD rank $r$ above the noise floor.</li>
            <li data-workflow-step="3" tabindex="0"><strong>Fit model:</strong> pick Exact, control, debiased, or physics-guided DMD.</li>
            <li data-workflow-step="4" tabindex="0"><strong>Read spectrum:</strong> check decay rates and frequencies.</li>
            <li data-workflow-step="5" tabindex="0"><strong>Weight modes:</strong> fit amplitudes across all frames.</li>
            <li data-workflow-step="6" tabindex="0"><strong>Test forecast:</strong> check error on held-out future times.</li>
          </ul>
        `,
        symbols: [
          { sym: R`$r_{\mathrm{GD}}$`, short: 'Optimal truncation rank', desc: R`Noise-optimal SVD rank selected by Gavish-Donoho singular-value hard thresholding.` },
          { sym: R`$\Delta t_{\mathrm{Nyq}}$`, short: 'Sampling criterion', desc: R`Maximum time step $\Delta t \lt (2 f_{\max})^{-1}$ needed to resolve highest modal frequency.` },
          { sym: R`$\mathbf{e}(t)$`, short: 'Held-out rollout error', desc: R`Relative forecast discrepancy $\|\mathbf{x}(t)-\hat{\mathbf{x}}(t)\|_2 / \|\mathbf{x}(t)\|_2$ outside the training window.` }
        ]
      },

      // 18. References and further reading
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References and further reading',
        plainTitle: 'References and further reading',
        lead: 'Foundational papers and monographs covering Exact DMD, Koopman theory, control, noise debiasing, and physics constraints.',
        overviewHint: '10 Key Papers & Monographs',
        symbols: []
      }
    ],

    allSymbols: [
      // Part I · Core DMD
      { sym: R`$\mathbf{x}_k \in \mathbb{R}^n$`, desc: R`High-dimensional state snapshot vector recorded at discrete time $t_k = k\Delta t$.`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{X}, \mathbf{X}'$`, desc: R`Time-shifted snapshot matrices ($\mathbf{X}=[\mathbf{x}_1,\dots,\mathbf{x}_{m-1}]$, $\mathbf{X}'=[\mathbf{x}_2,\dots,\mathbf{x}_m]$).`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{A}$`, desc: R`Best-fit linear propagation operator $\mathbf{A}=\mathbf{X}'\mathbf{X}^+$ minimizing $\|\mathbf{X}'-\mathbf{A}\mathbf{X}\|_F$.`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{X}^+$`, desc: R`Moore-Penrose pseudoinverse yielding the minimum-norm Frobenius least-squares fit.`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{U}_r, \boldsymbol{\Sigma}_r, \mathbf{V}_r$`, desc: R`Rank-$r$ truncated SVD factors approximating $\mathbf{X} \approx \mathbf{U}_r\boldsymbol{\Sigma}_r\mathbf{V}_r^*$.`, part: 'Part I · Core DMD' },
      { sym: R`$\sigma_j, \tau$`, desc: R`Singular values of $\mathbf{X}$ and Gavish-Donoho hard threshold $\tau = \omega(\beta)\sigma_{\mathrm{med}}$.`, part: 'Part I · Core DMD' },
      { sym: R`$\tilde{\mathbf{A}}$`, desc: R`Compact $r\times r$ POD-projected operator $\tilde{\mathbf{A}}=\mathbf{U}_r^*\mathbf{X}'\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}$.`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{W}, \boldsymbol{\Lambda}$`, desc: R`Reduced eigenvectors $\mathbf{W}$ and diagonal eigenvalues $\boldsymbol{\Lambda}=\mathrm{diag}(\mu_1,\dots,\mu_r)$ of $\tilde{\mathbf{A}}$.`, part: 'Part I · Core DMD' },
      { sym: R`$\boldsymbol{\Phi}, \boldsymbol{\phi}_j$`, desc: R`Spatial DMD modes: Exact ($\mathbf{X}'\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}\mathbf{W}$) or Projected ($\mathbf{U}_r\mathbf{W}$).`, part: 'Part I · Core DMD' },
      { sym: R`$\mu_j$`, desc: R`Discrete-time DMD eigenvalue governing per-step amplification $|\mu_j|$ and phase rotation $\arg(\mu_j)$.`, part: 'Part I · Core DMD' },
      { sym: R`$\omega_j = \sigma_j + i\,2\pi f_j$`, desc: R`Continuous-time eigenvalue $\omega_j=(\ln\mu_j)/\Delta t$ combining growth rate $\sigma_j$ and frequency $f_j$.`, part: 'Part I · Core DMD' },
      { sym: R`$\Delta t, f_{\mathrm{Nyq}}$`, desc: R`Uniform sampling interval $\Delta t$ and Nyquist aliasing bound $f_{\mathrm{Nyq}}=(2\Delta t)^{-1}$.`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{b}, \mathbf{V}_{\mathrm{and}}$`, desc: R`Mode amplitude weights $\mathbf{b}$ and temporal Vandermonde matrix $(\mathbf{V}_{\mathrm{and}})_{jk}=\mu_j^{k-1}$.`, part: 'Part I · Core DMD' },
      { sym: R`$\mathrm{St}$`, desc: R`Strouhal number $\mathrm{St}=f_{\mathrm{St}}D/U_\infty$ characterizing periodic bluff-body vortex shedding.`, part: 'Part I · Core DMD' },

      // Part II · Koopman & Delay
      { sym: R`$\mathbf{F}(\mathbf{x})$`, desc: R`Underlying discrete-time nonlinear flow map advancing $\mathbf{x}_{k+1}=\mathbf{F}(\mathbf{x}_k)$.`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\mathcal{K}$`, desc: R`Infinite-dimensional linear Koopman operator acting on observables via $(\mathcal{K}g)(\mathbf{x})=g(\mathbf{F}(\mathbf{x}))$.`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\varphi_j(\mathbf{x}), \mathbf{v}_j$`, desc: R`Koopman eigenfunction ($\mathcal{K}\varphi_j=\mu_j\varphi_j$) and associated vector-valued Koopman mode.`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\boldsymbol{\psi}(\mathbf{x})$`, desc: R`Finite dictionary of $p$ nonlinear observable functions used in Extended DMD (EDMD).`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\boldsymbol{\Psi}_{\mathbf{X}}, \boldsymbol{\Psi}_{\mathbf{X}'}$`, desc: R`Lifted snapshot matrices formed by applying dictionary $\boldsymbol{\psi}$ to $\mathbf{X}$ and $\mathbf{X}'$.`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\mathbf{K}, \mathbf{G}$`, desc: R`Finite EDMD Koopman matrix $\mathbf{K}=\boldsymbol{\Psi}_{\mathbf{X}'}\boldsymbol{\Psi}_{\mathbf{X}}^+$ and observable Gram matrix $\mathbf{G}$.`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\mathbf{H}, q$`, desc: R`Time-delay Hankel matrix stacking $q$ consecutive shifted snapshots for Takens embedding.`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\mathbf{v}_{1:r-1}, v_r$`, desc: R`Eigen-time-delay linear coordinates and intermittent nonlinear forcing signal in HAVOK.`, part: 'Part II · Koopman & Delay' },

      // Part III · Control, Noise & Physics
      { sym: R`$\mathbf{u}_k, \boldsymbol{\Upsilon}$`, desc: R`Control input vector $\mathbf{u}_k$ and actuation snapshot matrix $\boldsymbol{\Upsilon}=[\mathbf{u}_1,\dots,\mathbf{u}_{m-1}]$.`, part: 'Part III · Control, Noise & Physics' },
      { sym: R`$\mathbf{B}, \boldsymbol{\Omega}$`, desc: R`Actuation operator $\mathbf{B}$ and stacked state-input matrix $\boldsymbol{\Omega}=[\mathbf{X}^\top,\boldsymbol{\Upsilon}^\top]^\top$ in DMDc.`, part: 'Part III · Control, Noise & Physics' },
      { sym: R`$\hat{\mathbf{U}}$`, desc: R`Output-space POD basis from $\mathbf{X}'\approx \hat{\mathbf{U}}\hat{\boldsymbol{\Sigma}}\hat{\mathbf{V}}^*$ projecting reduced DMDc operators.`, part: 'Part III · Control, Noise & Physics' },
      { sym: R`$\sigma_n^2$`, desc: R`Measurement noise variance inducing inward unit-circle eigenvalue bias in standard DMD.`, part: 'Part III · Control, Noise & Physics' },
      { sym: R`$\mathbf{A}_{\mathrm{fb}}$`, desc: R`Forward-backward DMD estimator $(\mathbf{A}_{\mathrm{fwd}}\mathbf{A}_{\mathrm{bwd}}^{-1})^{1/2}$ canceling sensor-noise damping.`, part: 'Part III · Control, Noise & Physics' },
      { sym: R`$\mathbf{Z}, \mathbf{P}_r$`, desc: R`Augmented TLS pair $[\mathbf{X}^\top,(\mathbf{X}')^\top]^\top$ and shared rank-$r$ row-space projector $\mathbf{V}_{Z,r}\mathbf{V}_{Z,r}^*$.`, part: 'Part III · Control, Noise & Physics' },
      { sym: R`$\gamma, \mathcal{S}_\gamma$`, desc: R`Sparsity-promoting $\ell_1$ weight $\gamma$ and selected active mode support $\mathcal{S}_\gamma$ in spDMD.`, part: 'Part III · Control, Noise & Physics' },
      { sym: R`$\ell, \rho_\ell$`, desc: R`Multi-resolution DMD dyadic level $\ell$ and slow-mode frequency threshold $\rho_\ell$.`, part: 'Part III · Control, Noise & Physics' },
      { sym: R`$\mathcal{M}, \mathbf{A}_{\mathrm{pi}}$`, desc: R`Structured matrix manifold (orthogonal, symmetric, circulant, banded) constraining piDMD.`, part: 'Part III · Control, Noise & Physics' },

      // Workflow & Synthesis
      { sym: R`$\mathcal{F}$`, desc: R`Unitary discrete Fourier transform matrix diagonalizing shift-invariant circulant piDMD operators.`, part: 'Workflow & Synthesis' },
      { sym: R`$\mathbf{e}(t)$`, desc: R`Held-out rollout error $\|\mathbf{x}(t)-\hat{\mathbf{x}}(t)\|_2 / \|\mathbf{x}(t)\|_2$ validating spectral forecasts.`, part: 'Workflow & Synthesis' }
    ],

    references: [
      {
        kind: 'Foundational DMD',
        title: 'Dynamic mode decomposition of numerical and experimental data',
        citation: 'P. J. Schmid, Journal of Fluid Mechanics, 656, 5–28 (2010).',
        url: 'https://doi.org/10.1017/S0022112010001217',
        linkLabel: 'DOI'
      },
      {
        kind: 'Koopman Connection',
        title: 'Spectral analysis of nonlinear flows',
        citation: 'C. W. Rowley, I. Mezić, S. Bagheri, P. Schlatter, & D. S. Henningson, Journal of Fluid Mechanics, 641, 115–127 (2009).',
        url: 'https://doi.org/10.1017/S0022112009992059',
        linkLabel: 'DOI'
      },
      {
        kind: 'Exact DMD Theory',
        title: 'On dynamic mode decomposition: Theory and applications',
        citation: 'J. H. Tu, C. W. Rowley, D. M. Luchtenburg, S. L. Brunton, & J. N. Kutz, Journal of Computational Dynamics, 1(2), 391–421 (2014).',
        url: 'https://doi.org/10.3934/jcd.2014.1.391',
        linkLabel: 'DOI'
      },
      {
        kind: 'Primary Monograph',
        title: 'Dynamic Mode Decomposition: Data-Driven Modeling of Complex Systems',
        citation: 'J. N. Kutz, S. L. Brunton, B. W. Brunton, & J. L. Proctor, SIAM (2016).',
        url: 'https://doi.org/10.1137/1.9781611974508',
        linkLabel: 'SIAM'
      },
      {
        kind: 'Sparsity-Promoting DMD',
        title: 'Sparsity-promoting dynamic mode decomposition',
        citation: 'M. R. Jovanović, P. J. Schmid, & J. W. Nichols, Physics of Fluids, 26(2), 024103 (2014).',
        url: 'https://doi.org/10.1063/1.4863670',
        linkLabel: 'DOI'
      },
      {
        kind: 'Extended DMD (EDMD)',
        title: 'A data-driven approximation of the Koopman operator: Extending dynamic mode decomposition',
        citation: 'M. O. Williams, I. G. Kevrekidis, & C. W. Rowley, Journal of Nonlinear Science, 25(6), 1307–1346 (2015).',
        url: 'https://doi.org/10.1007/s00332-015-9258-5',
        linkLabel: 'DOI'
      },
      {
        kind: 'DMD with Control',
        title: 'Dynamic mode decomposition with control',
        citation: 'J. L. Proctor, S. L. Brunton, & J. N. Kutz, SIAM Journal on Applied Dynamical Systems, 15(1), 142–161 (2016).',
        url: 'https://doi.org/10.1137/15M1013857',
        linkLabel: 'DOI'
      },
      {
        kind: 'Noise Debiasing',
        title: 'Characterizing and correcting for the effect of sensor noise in the dynamic mode decomposition',
        citation: 'S. T. M. Dawson, M. S. Hemati, M. O. Williams, & C. W. Rowley, Experiments in Fluids, 57(3), 42 (2016).',
        url: 'https://doi.org/10.1007/s00348-016-2127-7',
        linkLabel: 'DOI'
      },
      {
        kind: 'Hankel & HAVOK',
        title: 'Chaos as an intermittently forced linear system',
        citation: 'S. L. Brunton, B. W. Brunton, J. L. Proctor, E. Kaiser, & J. N. Kutz, Nature Communications, 8, 19 (2017).',
        url: 'https://doi.org/10.1038/s41467-017-00030-8',
        linkLabel: 'DOI'
      },
      {
        kind: 'Physics-Informed DMD',
        title: 'Physics-informed dynamic mode decomposition',
        citation: 'P. J. Baddoo, B. Herrmann, B. J. McKeon, J. N. Kutz, & S. L. Brunton, Proceedings of the Royal Society A, 479(2271), 20220576 (2023).',
        url: 'https://doi.org/10.1098/rspa.2022.0576',
        linkLabel: 'DOI'
      }
    ]
  };
})();
