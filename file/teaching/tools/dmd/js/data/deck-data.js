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
      notesPageUrl: 'https://hanfengzhai.com/note'
    },

    parts: {
      intro: { label: 'The Problem', shortLabel: 'Problem' },
      'part-1': { label: 'Part I · Linear Snapshot Dynamics', shortLabel: 'Part I · Core DMD' },
      'part-2': { label: 'Part II · Nonlinear Lifting & Delay', shortLabel: 'Part II · Koopman' },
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
        subtitle: 'Extracting coupled spatial patterns, frequencies, and forecasts directly from snapshot data.',
        overviewHint: 'Title & Live Spectral Wavefield',
        symbols: []
      },

      // 02. The problem: coupled patterns in space and time
      {
        id: 'problem-mixed-field',
        partId: 'intro',
        layout: 'split',
        labId: 'pod-fft-dmd-lab',
        labOptions: { defaultView: 'field', views: ['field', 'dmd'] },
        title: 'Mixed space-time patterns',
        plainTitle: 'Mixed space-time patterns',
        lectureBadges: ['Schmid 2010 · Spatiotemporal Snapshots'],
        overviewHint: 'Overlapping Waves in Snapshot Data',
        contentHtml: R`
          <div class="eq-hero">
            <div class="eq-card-label">Modal Superposition</div>
            <div class="eq-math">$$\mathbf{x}_k \approx \sum_{j=1}^{r} \boldsymbol{\phi}_j \, \mu_j^k \, b_j$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{x}_k$</span> state at step $k$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\phi}_j$</span> spatial pattern</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mu_j$</span> step multiplier</span>
              <span class="eq-key-item"><span class="eq-key-sym">$b_j$</span> mode amplitude</span>
            </div>
          </div>
          <p class="slide-takeaway">Real measurements blend several moving waves together. DMD untangles each spatial shape with its own rate of oscillation and decay, solving a core limitation of separate space or time transforms.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{x}_k$`, short: 'State snapshot', desc: R`Spatial field recorded as a vector in $\mathbb{R}^n$ at discrete step $k = 0, 1, \dots$.` },
          { sym: R`$r, j$`, short: 'Mode count & index', desc: R`Number of retained dynamic modes $r$ and mode index $j \in \{1, \dots, r\}$.` },
          { sym: R`$\boldsymbol{\phi}_j$`, short: 'DMD spatial mode', desc: R`Coherent spatial structure evolving with one complex multiplier $\mu_j$.` },
          { sym: R`$\mu_j$`, short: 'Discrete eigenvalue', desc: R`Complex per-step factor encoding both amplification $|\mu_j|$ and oscillation frequency.` },
          { sym: R`$b_j$`, short: 'Mode weight', desc: R`Initial amplitude weighting spatial mode $\boldsymbol{\phi}_j$ in the superposition.` }
        ]
      },

      // 03. Why POD and FFT fall short alone
      {
        id: 'pod-fft-dmd',
        partId: 'intro',
        layout: 'compare',
        labId: 'pod-fft-dmd-lab',
        labOptions: { defaultView: 'pod', views: ['pod', 'fft', 'dmd'] },
        title: 'Why POD &amp; FFT fall short',
        plainTitle: 'Why POD & FFT fall short',
        lectureBadges: ['Space vs. Time vs. Coupled Modes'],
        overviewHint: 'POD Mixing vs. FFT vs. Exact DMD',
        contentHtml: R`
          <div class="airy-banner-card">
            <span class="eq-card-label">Coupled Mode</span>
            <div class="airy-eq-tokens">
              <span class="eq-token">$\mu_j = e^{(\sigma_j + i\,2\pi f_j)\Delta t}$</span>
            </div>
          </div>
          <div class="compare-cols">
            <article class="compare-card is-stress">
              <div class="eq-card-label">Space (POD) · Time (FFT)</div>
              <h3>Separate Views</h3>
              <p>POD ranks orthogonal spatial shapes that mix distinct frequencies. FFT isolates frequencies while assuming fixed zero-growth sine waves.</p>
            </article>
            <article class="compare-card is-strain">
              <div class="eq-card-label">Space + Time Together</div>
              <h3>DMD Pairs Both</h3>
              <p>Each spatial pattern $\boldsymbol{\phi}_j$ receives one frequency $f_j$ and one exponential growth or decay rate $\sigma_j$ over sampling interval $\Delta t$.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\mu_j$`, short: 'Discrete eigenvalue', desc: R`Complex per-step multiplier $e^{(\sigma_j + i\,2\pi f_j)\Delta t}$ advancing mode $j$ across one step $\Delta t$.` },
          { sym: R`$\sigma_j, f_j$`, short: 'Growth & frequency', desc: R`Exponential growth or decay rate $\sigma_j$ and temporal oscillation frequency $f_j$ in Hz.` },
          { sym: R`$\Delta t$`, short: 'Sampling interval', desc: R`Uniform time increment between consecutive snapshots.` },
          { sym: R`$\boldsymbol{\phi}_j$`, short: 'DMD spatial mode', desc: R`Coherent spatial shape linked to frequency $f_j$ and growth rate $\sigma_j$.` },
          { sym: R`$\mathbf{U}, \boldsymbol{\Sigma}, \mathbf{V}$`, short: 'POD / SVD factors', desc: R`Orthogonal spatial modes $\mathbf{U}$, singular values $\boldsymbol{\Sigma}$, and temporal histories $\mathbf{V}$.` }
        ]
      },

      // 04. The four-step DMD pipeline
      {
        id: 'roadmap',
        partId: 'intro',
        layout: 'flow',
        labId: 'dmd-pipeline-lab',
        title: 'Four-step DMD pipeline',
        plainTitle: 'Four-step DMD pipeline',
        overviewHint: 'Snapshots → SVD → Reduced Ã → Forecast',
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
              <span class="mini-stat-label">Linear snapshot dynamics &amp; spectra.</span>
            </div>
            <div class="mini-stat part-part-2">
              <strong class="mini-stat-val">II. Nonlinear</strong>
              <span class="mini-stat-label">Koopman lifting &amp; delay coordinates.</span>
            </div>
            <div class="mini-stat part-part-3">
              <strong class="mini-stat-val">III. Real Data</strong>
              <span class="mini-stat-label">Control, noise, sparsity &amp; physics.</span>
            </div>
          </div>
        `,
        symbols: [
          { sym: R`$\mathbf{X}, \mathbf{X}'$`, short: 'Snapshot pairs', desc: R`Time-shifted data matrices $\mathbf{X}=[\mathbf{x}_1,\dots,\mathbf{x}_{m-1}]$ and $\mathbf{X}'=[\mathbf{x}_2,\dots,\mathbf{x}_m]$.` },
          { sym: R`$\mathbf{A}, \tilde{\mathbf{A}}$`, short: 'Linear operators', desc: R`Full best-fit propagator $\mathbf{A}=\mathbf{X}'\mathbf{X}^+$ and compact $r\times r$ POD projection $\tilde{\mathbf{A}}$.` },
          { sym: R`$\mu_j, \boldsymbol{\phi}_j$`, short: 'Modal eigenpairs', desc: R`Discrete eigenvalues $\mu_j$ and corresponding spatial DMD modes $\boldsymbol{\phi}_j$ extracted from $\tilde{\mathbf{A}}$.` },
          { sym: R`$\mathbf{x}(t)$`, short: 'State forecast', desc: R`Continuous-time modal superposition $\sum_{j=1}^r \boldsymbol{\phi}_j e^{\omega_j t} b_j$ with rates $\omega_j = (\ln\mu_j)/\Delta t$ and weights $b_j$.` }
        ]
      },

      // 05. Tools we build to solve it
      {
        id: 'outline',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'DMD roadmap',
        plainTitle: 'DMD roadmap',
        lead: 'Eight structured modules progressing from linear snapshot matrices to nonlinear lifting and noisy real measurements.',
        overviewHint: '8 Problem-Solving Modules',
        outlineItems: [
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Snapshots and SVD rank',
            summary: R`Pairing shifted frames and filtering sensor noise with low-rank SVD.`,
            targetId: 'snapshot-pairs'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Exact DMD algorithm',
            summary: R`Compressing $\mathbf{A}$ to an $r\times r$ eigenproblem and lifting modes back.`,
            targetId: 'reduced-operator'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: 'Spectrum and forecasting',
            summary: R`Unit-circle stability, Nyquist bounds, and optimal Vandermonde weights.`,
            targetId: 'unit-circle-stability'
          },
          {
            partId: 'part-1',
            partTag: 'Part I',
            title: '2D coherent flows',
            summary: R`Flattening 2D vorticity frames into mean wakes, shedding harmonics, and phase.`,
            targetId: 'vectorizing-2d-fields'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Koopman theory and EDMD',
            summary: R`Lifting nonlinear motion into linear observable spaces and ridge regularization.`,
            targetId: 'koopman-operator'
          },
          {
            partId: 'part-2',
            partTag: 'Part II',
            title: 'Time-delay Hankel and HAVOK',
            summary: R`Stacking past measurements to unfold standing waves and chaotic attractors.`,
            targetId: 'hankel-standing'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Control, noise, and sparsity',
            summary: R`Separating actuation (DMDc), canceling noise bias (fbDMD/TLS), and pruning modes.`,
            targetId: 'actuation-bias'
          },
          {
            partId: 'part-3',
            partTag: 'Part III',
            title: 'Physics laws and workflow',
            summary: R`Enforcing conservation manifolds (piDMD) and a seven-step practical guide.`,
            targetId: 'pidmd-formulation'
          }
        ],
        symbols: []
      },

      // ======================================================================
      // PART I · LINEAR SNAPSHOT DYNAMICS (Slides 06 - 16)
      // ======================================================================

      // 06. Shifted snapshot pairs and the linear step
      {
        id: 'snapshot-pairs',
        partId: 'part-1',
        layout: 'split',
        labId: 'snapshot-pairs-lab',
        title: 'Shifted snapshot pairs',
        plainTitle: 'Shifted snapshot pairs',
        lectureBadges: ['Tu et al. 2014 · Least-Squares Propagator'],
        overviewHint: 'Building X, X\' and Best-Fit A',
        contentHtml: R`
          <div class="eq-hero">
            <div class="eq-card-label">Best-Fit Linear Step</div>
            <div class="eq-math">$$\mathbf{X}' \approx \mathbf{A}\mathbf{X}, \qquad \mathbf{A} = \mathbf{X}'\mathbf{X}^+$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{X}$</span> frames $1 \dots m{-}1$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{X}'$</span> frames $2 \dots m$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{A}$</span> linear propagator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{X}^+$</span> pseudoinverse</span>
            </div>
          </div>
          <p class="slide-takeaway">Stack consecutive snapshots one time step apart and seek the linear matrix $\mathbf{A}$ minimizing $\|\mathbf{X}' - \mathbf{A}\mathbf{X}\|_F$. When states are large or noisy, we compress $\mathbf{X}$ with SVD before fitting.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{X}, \mathbf{X}'$`, short: 'Snapshot matrices', desc: R`Matrices of consecutive $n$-dimensional states shifted by one uniform step $\Delta t$, with $m$ total frames.` },
          { sym: R`$\mathbf{A}$`, short: 'Linear propagator', desc: R`Best-fit $n\times n$ matrix mapping $\mathbf{x}_k$ to $\mathbf{x}_{k+1}$ in Frobenius norm $\|\cdot\|_F$.` },
          { sym: R`$\mathbf{X}^+$`, short: 'Pseudoinverse', desc: R`Moore-Penrose pseudoinverse solving the minimum-norm least-squares regression.` },
          { sym: R`$n, m$`, short: 'Data dimensions', desc: R`Spatial state dimension $n$ per snapshot and total number of recorded snapshots $m$.` }
        ]
      },

      // 07. Low-rank SVD and noise thresholding
      {
        id: 'svd-rank',
        partId: 'part-1',
        layout: 'split',
        labId: 'svd-truncation-lab',
        title: 'Low-rank SVD &amp; cutoff',
        plainTitle: 'Low-rank SVD & cutoff',
        lectureBadges: ['Gavish & Donoho 2014 · Optimal Rank'],
        overviewHint: 'Truncated SVD & Gavish-Donoho Cutoff',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Truncated SVD Denoising</div>
            <div class="eq-math">$$\begin{gathered}\mathbf{X} \approx \mathbf{U}_r \boldsymbol{\Sigma}_r \mathbf{V}_r^* \\[4pt] \tau = \omega(\beta)\,\sigma_{\mathrm{med}}\end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{U}_r, \mathbf{V}_r$</span> rank-$r$ singular bases</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\Sigma}_r$</span> leading singular values</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\tau, \sigma_{\mathrm{med}}$</span> cutoff &amp; median value</span>
            </div>
          </div>
          <p class="slide-takeaway">Retaining only singular values above the Gavish-Donoho cutoff $\tau$ removes sensor noise and yields the compact basis $\mathbf{U}_r$ for operator projection.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{X}$`, short: 'Snapshot matrix', desc: R`Data matrix of $n\times (m-1)$ snapshots approximated at truncation rank $r$.` },
          { sym: R`$\mathbf{U}_r, \boldsymbol{\Sigma}_r, \mathbf{V}_r$`, short: 'Rank-r SVD', desc: R`Leading $r$ left singular vectors, diagonal singular values, and right singular vectors of $\mathbf{X}$ ($*$ denotes conjugate transpose).` },
          { sym: R`$\sigma_{\mathrm{med}}, \tau$`, short: 'Median & cutoff', desc: R`Median singular value $\sigma_{\mathrm{med}}$ of $\mathbf{X}$ and Gavish-Donoho hard denoising threshold $\tau$.` },
          { sym: R`$\omega(\beta)$`, short: 'Aspect factor', desc: R`Optimal hard-threshold coefficient depending on matrix aspect ratio $\beta = \min(n, m{-}1)/\max(n, m{-}1) \le 1$.` }
        ]
      },

      // 08. Projecting onto the compact r x r operator
      {
        id: 'reduced-operator',
        partId: 'part-1',
        layout: 'split',
        labId: 'exact-dmd-stepper',
        labOptions: { defaultStep: 'atilde', hideStepBar: true, hideModeType: true },
        title: 'Reduced r × r operator',
        plainTitle: 'Reduced r × r operator',
        lectureBadges: ['Exact DMD · Step 2'],
        overviewHint: 'POD Projection to Tiny Ã',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">POD-Projected Operator</div>
            <div class="eq-math">$$\tilde{\mathbf{A}} = \mathbf{U}_r^* \mathbf{X}' \mathbf{V}_r \boldsymbol{\Sigma}_r^{-1} \in \mathbb{R}^{r \times r}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\tilde{\mathbf{A}}$</span> compact $r \times r$ map</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{U}_r, \boldsymbol{\Sigma}_r, \mathbf{V}_r$</span> rank-$r$ SVD</span>
              <span class="eq-key-item"><span class="eq-key-sym">$r \ll n$</span> subspace rank</span>
            </div>
          </div>
          <p class="slide-takeaway">Projecting $\mathbf{A}$ onto the $r$ leading POD vectors avoids forming the large $n \times n$ matrix in memory and prepares a compact eigenproblem.</p>
        `,
        symbols: [
          { sym: R`$\tilde{\mathbf{A}}$`, short: 'Reduced operator', desc: R`Compact $r\times r$ projection of $\mathbf{A}=\mathbf{X}'\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}\mathbf{U}_r^*$ onto $\mathrm{span}(\mathbf{U}_r)$.` },
          { sym: R`$\mathbf{U}_r, \boldsymbol{\Sigma}_r, \mathbf{V}_r$`, short: 'Rank-r SVD factors', desc: R`Truncated SVD components of $\mathbf{X}$ defining the projection basis and pseudoinverse weights.` },
          { sym: R`$\mathbf{X}'$`, short: 'Shifted snapshots', desc: R`Next-step snapshot matrix $[\mathbf{x}_2, \dots, \mathbf{x}_m]$ mapped into POD coordinates.` },
          { sym: R`$r, n$`, short: 'Rank & state size', desc: R`Number of retained POD modes $r$ compared to the full spatial dimension $n$ ($r \ll n$).` }
        ]
      },

      // 09. Eigenpairs of the reduced operator
      {
        id: 'reduced-eigenproblem',
        partId: 'part-1',
        layout: 'split',
        labId: 'exact-dmd-stepper',
        labOptions: { defaultStep: 'eig', hideStepBar: true, hideModeType: true },
        title: 'Reduced eigenpairs',
        plainTitle: 'Reduced eigenpairs',
        lectureBadges: ['Exact DMD · Step 3'],
        overviewHint: 'Solving Ã W = W Λ',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Compact Eigenproblem</div>
            <div class="eq-math">$$\begin{gathered}\tilde{\mathbf{A}}\mathbf{W} = \mathbf{W}\boldsymbol{\Lambda} \\[4pt] \boldsymbol{\Lambda} = \operatorname{diag}(\mu_1, \dots, \mu_r)\end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\tilde{\mathbf{A}}$</span> reduced $r\times r$ operator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{W}$</span> reduced eigenvectors</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\Lambda}, \mu_j$</span> DMD eigenvalues</span>
            </div>
          </div>
          <p class="slide-takeaway">Every nonzero eigenvalue of the compact $r \times r$ matrix $\tilde{\mathbf{A}}$ is an exact eigenvalue of the full operator $\mathbf{A}$. Next we lift $\mathbf{W}$ back to full spatial modes.</p>
        `,
        symbols: [
          { sym: R`$\tilde{\mathbf{A}}$`, short: 'Reduced operator', desc: R`POD-projected $r\times r$ linear operator whose nonzero spectrum matches the full operator $\mathbf{A}$.` },
          { sym: R`$\mathbf{W}$`, short: 'Reduced eigenvectors', desc: R`Columns $\mathbf{w}_j$ of $\mathbf{W} \in \mathbb{C}^{r\times r}$ solving $\tilde{\mathbf{A}}\mathbf{w}_j = \mu_j \mathbf{w}_j$.` },
          { sym: R`$\boldsymbol{\Lambda}, \mu_j$`, short: 'Eigenvalues', desc: R`Diagonal matrix $\boldsymbol{\Lambda}$ holding the $r$ discrete-time eigenvalues $\mu_1, \dots, \mu_r$.` }
        ]
      },

      // 10. Lifting eigenvectors back to full spatial modes
      {
        id: 'exact-vs-projected',
        partId: 'part-1',
        layout: 'compare',
        labId: 'exact-dmd-stepper',
        labOptions: { defaultStep: 'modes', hideStepBar: true },
        title: 'Exact vs. projected modes',
        plainTitle: 'Exact vs. projected modes',
        lectureBadges: ['Tu et al. 2014 vs. Schmid 2010'],
        overviewHint: 'Exact vs. Projected Mode Residuals',
        contentHtml: R`
          <div class="compare-cols">
            <article class="compare-card is-strain">
              <div class="eq-card-label">Exact DMD Modes (Tu 2014)</div>
              <div class="eq-math">$$\boldsymbol{\Phi}_{\mathrm{exact}} = \mathbf{X}'\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}\mathbf{W}$$</div>
              <p>True eigenvectors satisfying $\mathbf{A}\boldsymbol{\phi}_j = \mu_j\boldsymbol{\phi}_j$ in the column space of $\mathbf{X}'$.</p>
            </article>
            <article class="compare-card is-stress">
              <div class="eq-card-label">Projected Modes (Schmid 2010)</div>
              <div class="eq-math">$$\boldsymbol{\Phi}_{\mathrm{proj}} = \mathbf{U}_r\mathbf{W}$$</div>
              <p>Faster orthogonal projection confined strictly to the column space of $\mathbf{X}$.</p>
            </article>
          </div>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\Phi}_{\mathrm{exact}}$`, short: 'Exact DMD modes', desc: R`Full-state eigenvectors $\mathbf{X}'\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}\mathbf{W}$ achieving zero residual $\|\mathbf{A}\boldsymbol{\phi}_j-\mu_j\boldsymbol{\phi}_j\|_2$.` },
          { sym: R`$\boldsymbol{\Phi}_{\mathrm{proj}}$`, short: 'Projected modes', desc: R`Orthogonally projected modes $\mathbf{U}_r\mathbf{W}$ matching Exact modes when $\mathrm{range}(\mathbf{X}') \subseteq \mathrm{range}(\mathbf{X})$.` },
          { sym: R`$\mathbf{U}_r, \boldsymbol{\Sigma}_r, \mathbf{V}_r$`, short: 'Rank-r SVD factors', desc: R`Truncated SVD matrices of $\mathbf{X}$ mapping between reduced and full state spaces.` },
          { sym: R`$\mathbf{W}$`, short: 'Reduced eigenvectors', desc: R`Eigenvectors of $\tilde{\mathbf{A}}$ lifted to full spatial dimension $n$.` },
          { sym: R`$\mathbf{X}', \mathbf{A}, \mu_j$`, short: 'Shifted data & eigenpair', desc: R`Next-step snapshots $\mathbf{X}'$, rank-$r$ propagator $\mathbf{A}$, and discrete eigenvalue $\mu_j$.` }
        ]
      },

      // 11. Reading stability on the complex unit circle
      {
        id: 'unit-circle-stability',
        partId: 'part-1',
        layout: 'split',
        labId: 'eigen-unit-circle',
        labOptions: { viewMode: 'discrete', defaultPreset: 'decay' },
        title: 'Unit-circle stability',
        plainTitle: 'Unit-circle stability',
        lectureBadges: ['Discrete Spectrum · z-Plane'],
        overviewHint: 'Drag μ on the Complex Unit Circle',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Discrete Growth Criterion</div>
            <div class="eq-math">$$\begin{aligned}|\mu_j| \lt 1 &\;\Rightarrow\; \text{decay} \\ |\mu_j| = 1 &\;\Rightarrow\; \text{neutral / steady} \\ |\mu_j| \gt 1 &\;\Rightarrow\; \text{growth}\end{aligned}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$|\mu_j|$</span> gain per frame</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\arg(\mu_j)$</span> phase angle per frame</span>
            </div>
          </div>
          <p class="slide-takeaway">With modes and eigenvalues extracted, location on the complex plane governs stability: inside the unit circle decays, on the rim persists, and outside grows exponentially.</p>
        `,
        symbols: [
          { sym: R`$\mu_j$`, short: 'Discrete eigenvalue', desc: R`Complex per-step multiplier of mode $j$ in the discrete $z$-plane.` },
          { sym: R`$|\mu_j|$`, short: 'Eigenvalue radius', desc: R`Amplitude scaling factor per discrete step $\Delta t$. Stability requires $|\mu_j| \le 1$.` },
          { sym: R`$\arg(\mu_j)$`, short: 'Eigenvalue phase', desc: R`Polar angle in $(-\pi, \pi]$ giving radians rotated per time step $\Delta t$.` }
        ]
      },

      // 12. Continuous rates and the Nyquist limit
      {
        id: 'continuous-nyquist',
        partId: 'part-1',
        layout: 'split',
        labId: 'eigen-unit-circle',
        labOptions: { viewMode: 'full', defaultPreset: 'nyquist' },
        title: 'Rates &amp; Nyquist limit',
        plainTitle: 'Rates & Nyquist limit',
        lectureBadges: ['Logarithmic Map · Aliasing Limit'],
        overviewHint: 'z-Plane to s-Plane & Nyquist Folding',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Continuous Eigenvalue Map</div>
            <div class="eq-math">$$\begin{gathered}\omega_j = \frac{\ln \mu_j}{\Delta t} = \sigma_j + i\,2\pi f_j \\[4pt] f_{\mathrm{Nyq}} = \frac{1}{2\Delta t}\end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\omega_j$</span> continuous rate</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\sigma_j, f_j$</span> growth &amp; frequency</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\Delta t, f_{\mathrm{Nyq}}$</span> step &amp; aliasing bound</span>
            </div>
          </div>
          <p class="slide-takeaway">Taking the complex logarithm maps the unit disk into the stable left half-plane. Waves faster than $1/(2\Delta t)$ alias into slower frequencies.</p>
        `,
        symbols: [
          { sym: R`$\omega_j$`, short: 'Continuous eigenvalue', desc: R`Logarithmic continuous-time rate $\omega_j = (\ln\mu_j)/\Delta t = \sigma_j + i\,2\pi f_j$.` },
          { sym: R`$\mu_j$`, short: 'Discrete eigenvalue', desc: R`Per-step complex multiplier mapped into the continuous $s$-plane by $\ln(\mu_j)/\Delta t$.` },
          { sym: R`$\sigma_j, f_j$`, short: 'Growth & frequency', desc: R`Continuous exponential growth rate $\sigma_j = \operatorname{Re}(\omega_j)$ and oscillation frequency $f_j = \operatorname{Im}(\omega_j)/(2\pi)$ in Hz.` },
          { sym: R`$\Delta t$`, short: 'Sampling interval', desc: R`Uniform time increment between consecutive columns of $\mathbf{X}$ and $\mathbf{X}'$.` },
          { sym: R`$f_{\mathrm{Nyq}}$`, short: 'Nyquist frequency', desc: R`Maximum unaliased frequency $(2\Delta t)^{-1}$ resolvable at sampling step $\Delta t$.` }
        ]
      },

      // 13. Direct forecasting by modal superposition
      {
        id: 'spectral-forecast',
        partId: 'part-1',
        layout: 'split',
        labId: 'vandermonde-forecast-lab',
        labOptions: { defaultMethod: 'init', defaultNoise1: 0.00, viewMode: 'superposition' },
        title: 'Direct modal forecast',
        plainTitle: 'Direct modal forecast',
        lectureBadges: ['Closed-Form Rollout · Initial Projection'],
        overviewHint: 'Instant Time Evaluation x(t)',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Closed-Form Time Rollout</div>
            <div class="eq-math">$$\begin{gathered}\mathbf{x}(t) \approx \sum_{j=1}^{r} \boldsymbol{\phi}_j \, e^{\omega_j t} \, b_j \\[4pt] \mathbf{b}_0 = \boldsymbol{\Phi}^+ \mathbf{x}_1\end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\phi}_j, e^{\omega_j t}$</span> modes &amp; time factors</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{b}_0, \mathbf{x}_1$</span> initial weights &amp; frame</span>
            </div>
          </div>
          <p class="slide-takeaway">With spatial modes and continuous rates in hand, evaluating any future time $t$ takes one weighted sum without stepping frame by frame.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{x}(t)$`, short: 'Continuous forecast', desc: R`Predicted full state vector evaluated analytically at arbitrary time $t$ measured from $\mathbf{x}_1$ ($t = 0$).` },
          { sym: R`$\boldsymbol{\Phi}, \boldsymbol{\phi}_j$`, short: 'Spatial mode matrix', desc: R`Matrix $\boldsymbol{\Phi} = [\boldsymbol{\phi}_1, \dots, \boldsymbol{\phi}_r]$ of spatial modes and its pseudoinverse $\boldsymbol{\Phi}^+$.` },
          { sym: R`$\omega_j$`, short: 'Continuous eigenvalue', desc: R`Complex rate governing the closed-form time evolution $e^{\omega_j t}$ of mode $j$.` },
          { sym: R`$\mathbf{b}_0, b_j$`, short: 'Initial amplitudes', desc: R`Modal weight vector $\mathbf{b}_0 = \boldsymbol{\Phi}^+\mathbf{x}_1$ obtained by projecting the first snapshot $\mathbf{x}_1$.` }
        ]
      },

      // 14. Optimal Vandermonde mode amplitudes
      {
        id: 'optimal-amplitudes',
        partId: 'part-1',
        layout: 'split',
        labId: 'vandermonde-forecast-lab',
        labOptions: { defaultMethod: 'opt', defaultNoise1: 0.22, viewMode: 'compare' },
        title: 'Optimal mode amplitudes',
        plainTitle: 'Optimal mode amplitudes',
        lectureBadges: ['Jovanović et al. 2014 · Trajectory Fit'],
        overviewHint: 'All-Frame b_opt vs. Noisy Frame-1 b_0',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Global Trajectory Fit</div>
            <div class="eq-math">$$\min_{\mathbf{b}} \; \bigl\|\mathbf{X} - \boldsymbol{\Phi}\,\operatorname{diag}(\mathbf{b})\,\mathbf{V}_{\mathrm{and}}\bigr\|_F^2$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{X}, \boldsymbol{\Phi}$</span> data &amp; spatial modes</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{V}_{\mathrm{and}}$</span> Vandermonde powers $\mu_j^{k-1}$</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{b}_{\mathrm{opt}}$</span> all-frame weights</span>
            </div>
          </div>
          <p class="slide-takeaway">Projecting only frame 1 leaves $\mathbf{b}_0$ sensitive to initial noise. Fitting amplitudes across the full snapshot history keeps forecasts accurate.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{X}, \boldsymbol{\Phi}$`, short: 'Snapshots & modes', desc: R`Recorded snapshot matrix $\mathbf{X}$ and spatial DMD mode matrix $\boldsymbol{\Phi}$.` },
          { sym: R`$\mathbf{V}_{\mathrm{and}}$`, short: 'Vandermonde matrix', desc: R`Temporal evolution matrix with entries $(\mathbf{V}_{\mathrm{and}})_{jk} = \mu_j^{k-1}$ across snapshot index $k$.` },
          { sym: R`$\mathbf{b}, \mathbf{b}_{\mathrm{opt}}$`, short: 'Optimal amplitudes', desc: R`Mode amplitude vector $\mathbf{b}$ and its global least-squares minimizer $\mathbf{b}_{\mathrm{opt}}$ over all frames.` }
        ]
      },

      // 15. Stacking 2D flow fields into snapshots
      {
        id: 'vectorizing-2d-fields',
        partId: 'part-1',
        layout: 'split',
        labId: 'vortex-wake-lab',
        labOptions: { defaultView: 'live', viewSubset: ['live', 'mean', 'h1'] },
        title: 'Stacking 2D flow fields',
        plainTitle: 'Stacking 2D flow fields',
        lectureBadges: ['Cylinder Wake · Mean & Shedding'],
        overviewHint: '2D Vorticity Flattening & Mean Mode',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Field Vectorization</div>
            <div class="eq-math">$$\begin{gathered}\mathbf{x}_k = \operatorname{vec}\!\bigl(\omega(\cdot, t_k)\bigr) \in \mathbb{R}^{N_x N_y} \\[4pt] \mu_0 = 1 \;\Rightarrow\; \text{steady mean wake}\end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\omega(\cdot, t_k)$</span> 2D vorticity grid</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\operatorname{vec}(\cdot)$</span> grid to column</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\phi}_0, \mu_0$</span> steady mean wake</span>
            </div>
          </div>
          <p class="slide-takeaway">Applying Core DMD to 2D fluid flows starts by flattening each $N_x \times N_y$ vorticity grid into a snapshot column, separating the steady mean wake ($\mu_0 = 1$) from alternating vortex shedding.</p>
        `,
        symbols: [
          { sym: R`$\omega(\cdot, t_k)$`, short: 'Vorticity field', desc: R`2D fluid vorticity field sampled at time $t_k$ on an $N_x \times N_y$ spatial grid (distinct from continuous eigenvalue $\omega_j$).` },
          { sym: R`$\operatorname{vec}(\cdot)$`, short: 'Spatial stacking', desc: R`Column-wise flattening of a 2D or 3D field snapshot into a vector $\mathbf{x}_k \in \mathbb{R}^{N_x N_y}$.` },
          { sym: R`$N_x, N_y$`, short: 'Grid dimensions', desc: R`Number of streamwise ($N_x$) and cross-stream ($N_y$) grid points per flow snapshot.` },
          { sym: R`$\boldsymbol{\phi}_0, \mu_0$`, short: 'Mean wake mode', desc: R`Time-invariant background recirculation mode $\boldsymbol{\phi}_0$ tied to the unit real pole $\mu_0 = 1$.` }
        ]
      },

      // 16. Harmonics and traveling spatial phase
      {
        id: 'wake-harmonics-phase',
        partId: 'part-1',
        layout: 'split',
        labId: 'vortex-wake-lab',
        labOptions: { defaultView: 'phase', viewSubset: ['h1', 'h2', 'phase', 'live'] },
        title: 'Harmonics &amp; wave phase',
        plainTitle: 'Harmonics & wave phase',
        lectureBadges: ['Strouhal Harmonics · Convective Phase'],
        overviewHint: 'Primary f_St, 2f_St & Traveling Phase',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Harmonic Wake Expansion</div>
            <div class="eq-math">$$\omega(\mathbf{r}, t) \approx \boldsymbol{\phi}_0 + 2\operatorname{Re}\!\sum_{h=1}^{H} b_h\boldsymbol{\phi}_h e^{i\,2\pi h f_{\mathrm{St}} t}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$f_{\mathrm{St}}$</span> Strouhal shedding rate</span>
              <span class="eq-key-item"><span class="eq-key-sym">$h, H$</span> harmonic index &amp; count</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\arg(\boldsymbol{\phi}_h)$</span> traveling phase</span>
            </div>
          </div>
          <p class="slide-takeaway">Beyond the steady mean wake, complex mode phase encodes downstream vortex convection while higher harmonics at $2f_{\mathrm{St}}$ sharpen shear layers.</p>
        `,
        symbols: [
          { sym: R`$\omega(\mathbf{r}, t)$`, short: 'Vorticity field', desc: R`Scalar vorticity at spatial position $\mathbf{r}=(x,y)$ and time $t$ reconstructed from real conjugate pairs.` },
          { sym: R`$\boldsymbol{\phi}_0, \boldsymbol{\phi}_h, b_h$`, short: 'Wake modes & weights', desc: R`Steady mean wake $\boldsymbol{\phi}_0$, complex $h$-th harmonic spatial mode $\boldsymbol{\phi}_h$, and amplitude $b_h$ for $h = 1, \dots, H$.` },
          { sym: R`$f_{\mathrm{St}}, \mathrm{St}$`, short: 'Strouhal frequency', desc: R`Primary vortex-shedding frequency $f_{\mathrm{St}}$ and dimensionless Strouhal number $\mathrm{St} = f_{\mathrm{St}} D / U_\infty$.` },
          { sym: R`$\arg(\boldsymbol{\phi}_h)$`, short: 'Spatial phase field', desc: R`Complex mode phase showing traveling-wave direction and convective speed.` }
        ]
      },

      // ======================================================================
      // PART II · NONLINEAR LIFTING & DELAY COORDINATES (Slides 17 - 22)
      // ======================================================================

      // 17. The Koopman operator: lifting nonlinear motion
      {
        id: 'koopman-operator',
        partId: 'part-2',
        layout: 'split',
        labId: 'koopman-lifting-lab',
        labOptions: { viewMode: 'state-only' },
        title: 'The Koopman operator',
        plainTitle: 'The Koopman operator',
        lectureBadges: ['Rowley et al. 2009 · Observable Space'],
        overviewHint: 'Nonlinear State vs. Linear Observables',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Koopman Composition Law</div>
            <div class="eq-math">$$\begin{gathered}\mathbf{x}_{k+1} = \mathbf{F}(\mathbf{x}_k) \\[4pt] (\mathcal{K}g)(\mathbf{x}) = g\bigl(\mathbf{F}(\mathbf{x})\bigr)\end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{F}$</span> nonlinear state flow</span>
              <span class="eq-key-item"><span class="eq-key-sym">$g(\mathbf{x})$</span> measurement function</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{K}$</span> linear operator</span>
            </div>
          </div>
          <p class="slide-takeaway">Linear snapshot operators fail when dynamics curve nonlinearly. Trading raw states $\mathbf{x}$ for well-chosen observables $g(\mathbf{x})$ restores exact global linearity.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{x}_k, \mathbf{x}$`, short: 'Nonlinear state', desc: R`State vector evolving under the nonlinear discrete-time map $\mathbf{x}_{k+1} = \mathbf{F}(\mathbf{x}_k)$.` },
          { sym: R`$\mathbf{F}(\mathbf{x})$`, short: 'Nonlinear flow map', desc: R`Discrete-time state transition map $\mathbf{x}_{k+1} = \mathbf{F}(\mathbf{x}_k)$ of a nonlinear system.` },
          { sym: R`$\mathcal{K}$`, short: 'Koopman operator', desc: R`Infinite-dimensional linear operator advancing scalar observables via $(\mathcal{K}g)(\mathbf{x}) = g(\mathbf{F}(\mathbf{x}))$.` },
          { sym: R`$g(\mathbf{x})$`, short: 'Observable function', desc: R`Scalar measurement function mapping state space into $\mathbb{C}$.` }
        ]
      },

      // 18. Exact finite-dimensional Koopman closure
      {
        id: 'koopman-closure',
        partId: 'part-2',
        layout: 'split',
        labId: 'koopman-lifting-lab',
        labOptions: { viewMode: 'dual' },
        title: 'Exact Koopman closure',
        plainTitle: 'Exact Koopman closure',
        lectureBadges: ['Invariant Subspace · Eigenfunctions'],
        overviewHint: 'Straightening Curved Orbits into (φ₁, φ₂)',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Closed 3 × 3 Linear Generator</div>
            <div class="eq-math">$$\frac{\mathrm{d}}{\mathrm{d}t}\begin{bmatrix} x_1 \\ x_2 \\ x_1^2 \end{bmatrix} = \begin{bmatrix} \lambda_1 & 0 & 0 \\ 0 & \lambda_2 & -\lambda_2 \\ 0 & 0 & 2\lambda_1 \end{bmatrix}\begin{bmatrix} x_1 \\ x_2 \\ x_1^2 \end{bmatrix}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\varphi_1 = x_1$</span> linear mode</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\varphi_2 = x_2 - b x_1^2$</span> curved eigenfunction</span>
              <span class="eq-key-item"><span class="eq-key-sym">$b = \frac{\lambda_2}{\lambda_2 - 2\lambda_1}$</span> manifold slope</span>
            </div>
          </div>
          <p class="slide-takeaway">Adding $x_1^2$ closes this quadratic ODE into an exact $3 \times 3$ linear system whose eigenfunctions straighten curved trajectories.</p>
        `,
        symbols: [
          { sym: R`$x_1, x_2$`, short: 'State coordinates', desc: R`Two-dimensional nonlinear states satisfying $\dot{x}_1 = \lambda_1 x_1$ and $\dot{x}_2 = \lambda_2(x_2 - x_1^2)$.` },
          { sym: R`$\lambda_1, \lambda_2$`, short: 'Linear decay rates', desc: R`Continuous-time eigenvalues of the primary modes $x_1$ and $\varphi_2$ ($\lambda_2 \ne 2\lambda_1$).` },
          { sym: R`$\varphi_j(\mathbf{x})$`, short: 'Koopman eigenfunction', desc: R`Intrinsic nonlinear coordinate evolving purely linearly via $\dot{\varphi}_j = \lambda_j \varphi_j$ ($\mathcal{K}\varphi_j = \mu_j \varphi_j$).` },
          { sym: R`$b$`, short: 'Manifold coefficient', desc: R`Quadratic coupling weight $b = \lambda_2/(\lambda_2 - 2\lambda_1)$ defining the slow invariant parabola $x_2 = b x_1^2$.` },
          { sym: R`$2\lambda_1$`, short: 'Lifted eigenvalue', desc: R`Exact continuous rate of the quadratic observable $x_1^2$ closing the invariant subspace.` }
        ]
      },

      // 19. Extended DMD on nonlinear feature dictionaries
      {
        id: 'edmd-observables',
        partId: 'part-2',
        layout: 'split',
        labId: 'edmd-dictionary-lab',
        labOptions: { defaultDict: 'poly3', defaultBeta: 1.25, defaultRegSlider: 25 },
        title: 'Extended DMD (EDMD)',
        plainTitle: 'Extended DMD (EDMD)',
        lectureBadges: ['Williams et al. 2015 · Feature Lifting'],
        overviewHint: 'Polynomial & RBF Lifting on Duffing',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Lifted Regression</div>
            <div class="eq-math">$$\begin{gathered}\mathbf{K} = \boldsymbol{\Psi}_{\mathbf{X}'} \boldsymbol{\Psi}_{\mathbf{X}}^+ \\[4pt] \boldsymbol{\psi}(\mathbf{x}) = \begin{bmatrix} \psi_1(\mathbf{x}) & \cdots & \psi_p(\mathbf{x}) \end{bmatrix}^\top\end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\psi}(\mathbf{x})$</span> $p$-feature dictionary</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\Psi}_{\mathbf{X}}, \boldsymbol{\Psi}_{\mathbf{X}'}$</span> lifted snapshot pairs</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{K}$</span> finite Koopman matrix</span>
            </div>
          </div>
          <p class="slide-takeaway">When an exact closure is unknown, Extended DMD lifts every snapshot through a dictionary of $p$ polynomials or radial basis functions and fits a linear map.</p>
        `,
        symbols: [
          { sym: R`$\boldsymbol{\psi}(\mathbf{x}), p$`, short: 'Observable dictionary', desc: R`Column vector of $p$ nonlinear feature functions $\psi_1, \dots, \psi_p$ spanning the approximation subspace.` },
          { sym: R`$\boldsymbol{\Psi}_{\mathbf{X}}, \boldsymbol{\Psi}_{\mathbf{X}'}$`, short: 'Lifted snapshots', desc: R`Dictionary evaluations across snapshot pairs $\mathbf{X}$ and $\mathbf{X}'$, with pseudoinverse $\boldsymbol{\Psi}_{\mathbf{X}}^+$.` },
          { sym: R`$\mathbf{K}$`, short: 'Finite Koopman matrix', desc: R`Least-squares $p\times p$ propagator approximating $\mathcal{K}$ via $\boldsymbol{\psi}(\mathbf{x}_{k+1}) \approx \mathbf{K}\boldsymbol{\psi}(\mathbf{x}_k)$.` }
        ]
      },

      // 20. Closure error, conditioning, and ridge damping
      {
        id: 'edmd-regularization',
        partId: 'part-2',
        layout: 'split',
        labId: 'edmd-dictionary-lab',
        labOptions: { defaultDict: 'rbf8', defaultBeta: 1.75, defaultRegSlider: 8 },
        title: 'EDMD closure &amp; ridge',
        plainTitle: 'EDMD closure & ridge',
        lectureBadges: ['Bias-Variance Trade-Off · Stability'],
        overviewHint: 'Stabilizing EDMD with Ridge α',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Regularized EDMD</div>
            <div class="eq-math">$$\mathbf{K}_\alpha = \boldsymbol{\Psi}_{\mathbf{X}'}\boldsymbol{\Psi}_{\mathbf{X}}^*\bigl(\boldsymbol{\Psi}_{\mathbf{X}}\boldsymbol{\Psi}_{\mathbf{X}}^* + \alpha \mathbf{I}\bigr)^{-1}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{G} = \boldsymbol{\Psi}_{\mathbf{X}}\boldsymbol{\Psi}_{\mathbf{X}}^*$</span> observable Gram matrix</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\alpha$</span> ridge penalty</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{K}_\alpha$</span> regularized propagator</span>
            </div>
          </div>
          <p class="slide-takeaway">Too few features miss nonlinear curvature. Too many features create ill-conditioned Gram matrices that require ridge damping $\alpha$ to keep rollouts stable.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{K}_\alpha$`, short: 'Regularized Koopman map', desc: R`Ridge-damped finite Koopman matrix solving $\min_{\mathbf{K}} \|\boldsymbol{\Psi}_{\mathbf{X}'} - \mathbf{K}\boldsymbol{\Psi}_{\mathbf{X}}\|_F^2 + \alpha\|\mathbf{K}\|_F^2$.` },
          { sym: R`$\mathbf{G}$`, short: 'Observable Gram matrix', desc: R`Empirical inner-product matrix $\boldsymbol{\Psi}_{\mathbf{X}}\boldsymbol{\Psi}_{\mathbf{X}}^*$ governing EDMD numerical conditioning.` },
          { sym: R`$\alpha, \mathbf{I}$`, short: 'Ridge penalty & identity', desc: R`Tikhonov regularization scalar $\alpha \ge 0$ multiplying the $p\times p$ identity matrix $\mathbf{I}$ to suppress spurious unstable poles $|\mu| \gt 1$.` }
        ]
      },

      // 21. Time-delay Hankel embedding for hidden states
      {
        id: 'hankel-standing',
        partId: 'part-2',
        layout: 'split',
        labId: 'hankel-delay-lab',
        labOptions: { lockMode: 'wave', defaultQ: 1, defaultR: 2 },
        title: 'Hankel delay embedding',
        plainTitle: 'Hankel delay embedding',
        lectureBadges: ['Takens Theorem · Standing Wave Fix'],
        overviewHint: 'Unfolding Rank-1 Standing Waves',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Block-Hankel Matrix</div>
            <div class="eq-math">$$\mathbf{H} = \begin{bmatrix} \mathbf{x}_1 & \mathbf{x}_2 & \cdots & \mathbf{x}_{m-q+1} \\ \vdots & \vdots & \ddots & \vdots \\ \mathbf{x}_q & \mathbf{x}_{q+1} & \cdots & \mathbf{x}_m \end{bmatrix} = \mathbf{U}\boldsymbol{\Sigma}\mathbf{V}^*$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{H}$</span> stacked delay matrix</span>
              <span class="eq-key-item"><span class="eq-key-sym">$q$</span> delay depth</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{U}, \boldsymbol{\Sigma}, \mathbf{V}$</span> delay SVD factors</span>
            </div>
          </div>
          <p class="slide-takeaway">When full states are unobserved, a scalar standing wave looks rank-1 to plain DMD. Raising delay depth $q \ge 2$ unfolds its missing conjugate pair on the unit circle.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{H}$`, short: 'Hankel delay matrix', desc: R`Matrix formed by stacking $q$ time-shifted copies of snapshot trajectories across $m$ frames.` },
          { sym: R`$q, m$`, short: 'Delay depth & frames', desc: R`Number of lagged snapshots $q$ stacked per column and total available time samples $m$.` },
          { sym: R`$\mathbf{U}, \boldsymbol{\Sigma}, \mathbf{V}$`, short: 'Delay SVD factors', desc: R`Eigen-time-delay basis $\mathbf{U}$, singular values $\boldsymbol{\Sigma}$, and delay time histories $\mathbf{V}$.` }
        ]
      },

      // 22. HAVOK: chaos as intermittently forced linear motion
      {
        id: 'havok-chaos',
        partId: 'part-2',
        layout: 'split',
        labId: 'hankel-delay-lab',
        labOptions: { lockMode: 'lorenz', defaultQ: 10, defaultR: 5 },
        title: 'HAVOK chaotic delay',
        plainTitle: 'HAVOK chaotic delay',
        lectureBadges: ['Brunton et al. 2017 · Lorenz Attractor'],
        overviewHint: 'Lorenz Delay Attractor & Forcing Spikes',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Eigen-Time-Delay Dynamics</div>
            <div class="eq-math">$$\frac{\mathrm{d}}{\mathrm{d}t}\mathbf{v}_{1:r-1} \approx \mathbf{A}_{\mathrm{H}}\,\mathbf{v}_{1:r-1} + \mathbf{b}_{\mathrm{H}}\,v_r(t)$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{v}_{1:r-1}$</span> linear delay modes</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{A}_{\mathrm{H}}, \mathbf{b}_{\mathrm{H}}$</span> delay map &amp; forcing gain</span>
              <span class="eq-key-item"><span class="eq-key-sym">$v_r(t)$</span> sparse forcing bursts</span>
            </div>
          </div>
          <p class="slide-takeaway">Extending Hankel SVD to a single chaotic Lorenz sensor unfolds the butterfly attractor and isolates rare forcing spikes in $v_r(t)$ just before lobe switches.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{v}_{1:r-1}$`, short: 'Delay coordinates', desc: R`Leading $r-1$ eigen-time-delay coordinates from $\mathbf{V}$ evolving nearly linearly.` },
          { sym: R`$\mathbf{A}_{\mathrm{H}}, \mathbf{b}_{\mathrm{H}}$`, short: 'HAVOK operators', desc: R`Linear delay-space dynamics matrix $\mathbf{A}_{\mathrm{H}}$ and forcing coupling vector $\mathbf{b}_{\mathrm{H}}$ fitted by regression.` },
          { sym: R`$v_r(t)$`, short: 'Intermittent forcing', desc: R`Trailing $r$-th delay coordinate whose rare bursts signal chaotic lobe transitions.` }
        ]
      },

      // ======================================================================
      // PART III · CONTROL, NOISE, SPARSITY & PHYSICS (Slides 23 - 31)
      // ======================================================================

      // 23. Why external actuation corrupts standard DMD
      {
        id: 'actuation-bias',
        partId: 'part-3',
        layout: 'split',
        labId: 'dmdc-control-lab',
        labOptions: { defaultInput: 'prbs', defaultBGain: 1.15, hideDmdcCurve: true },
        title: 'Actuation bias in DMD',
        plainTitle: 'Actuation bias in DMD',
        lectureBadges: ['Forced Systems · Confounded Poles'],
        overviewHint: 'How Control Inputs Shift Naive Poles',
        contentHtml: R`
          <div class="eq-hero">
            <div class="eq-card-label">Forced Linear Dynamics</div>
            <div class="eq-math">$$\mathbf{x}_{k+1} = \mathbf{A}\mathbf{x}_k + \mathbf{B}\mathbf{u}_k$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{A}$</span> natural plant dynamics</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{u}_k$</span> external control push</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{B}$</span> actuation matrix</span>
            </div>
          </div>
          <p class="slide-takeaway">In real engineered systems, external actuators continuously drive the state. Running plain DMD forces $\mathbf{A}$ to absorb $\mathbf{B}\mathbf{u}_k$, shifting estimated poles away from truth.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{x}_k, \mathbf{A}$`, short: 'State & natural plant', desc: R`State snapshot $\mathbf{x}_k$ and autonomous unforced dynamics matrix $\mathbf{A}$.` },
          { sym: R`$\mathbf{u}_k$`, short: 'Control input', desc: R`Known exogenous actuation vector applied to the system at time step $k$.` },
          { sym: R`$\mathbf{B}$`, short: 'Actuation matrix', desc: R`Linear operator mapping control inputs $\mathbf{u}_k$ into state transitions.` }
        ]
      },

      // 24. Disambiguating plant and actuation with DMDc
      {
        id: 'dmdc-control',
        partId: 'part-3',
        layout: 'split',
        labId: 'dmdc-control-lab',
        labOptions: { defaultInput: 'prbs', defaultBGain: 0.85, hideDmdcCurve: false },
        title: 'DMD with control (DMDc)',
        plainTitle: 'DMD with control (DMDc)',
        lectureBadges: ['Proctor et al. 2016 · Two-SVD Separation'],
        overviewHint: 'Recovering Exact A and B Separately',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Augmented Control Regression</div>
            <div class="eq-math">$$\mathbf{X}' = \begin{bmatrix}\mathbf{A} & \mathbf{B}\end{bmatrix}\boldsymbol{\Omega}, \qquad \boldsymbol{\Omega} = \begin{bmatrix}\mathbf{X} \\ \boldsymbol{\Upsilon}\end{bmatrix}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{A}, \mathbf{B}$</span> plant &amp; control maps</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\Upsilon}$</span> recorded inputs</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\boldsymbol{\Omega}$</span> stacked state-input data</span>
            </div>
          </div>
          <p class="slide-takeaway">Stacking recorded inputs beneath the state snapshots lets DMDc separate the true unforced plant $\mathbf{A}$ from the actuation matrix $\mathbf{B}$.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{X}, \mathbf{X}'$`, short: 'State snapshots', desc: R`Time-shifted state matrices related by $\mathbf{X}' = \mathbf{A}\mathbf{X} + \mathbf{B}\boldsymbol{\Upsilon}$.` },
          { sym: R`$\mathbf{A}, \mathbf{B}$`, short: 'Plant & actuation', desc: R`Unforced dynamics operator $\mathbf{A}$ and control input matrix $\mathbf{B}$ identified jointly.` },
          { sym: R`$\boldsymbol{\Upsilon}$`, short: 'Control snapshot matrix', desc: R`Matrix $[\mathbf{u}_1, \dots, \mathbf{u}_{m-1}]$ collecting actuation vectors aligned with $\mathbf{X}$.` },
          { sym: R`$\boldsymbol{\Omega}$`, short: 'Augmented data matrix', desc: R`Stacked state-and-control matrix $[\mathbf{X}^\top, \boldsymbol{\Upsilon}^\top]^\top$ factored by input-space SVD.` },
          { sym: R`$\hat{\mathbf{U}}$`, short: 'Output-space basis', desc: R`Left singular vectors of $\mathbf{X}'$ used in the second SVD to project reduced DMDc operators.` }
        ]
      },

      // 25. Sensor noise pulls DMD eigenvalues inward
      {
        id: 'noise-inward-bias',
        partId: 'part-3',
        layout: 'split',
        labId: 'noise-bias-lab',
        labOptions: { defaultFilter: 'std', hideFilterBar: true },
        title: 'Noise damping bias',
        plainTitle: 'Noise damping bias',
        lectureBadges: ['Dawson et al. 2016 · Errors-in-Variables'],
        overviewHint: 'False Extra Damping Under Noise',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Systematic Attenuation Bias</div>
            <div class="eq-math">$$\mathbb{E}\bigl[\mathbf{X}'\mathbf{X}^+\bigr] \approx \mathbf{A}\Bigl(\mathbf{I} + (m{-}1)\sigma_n^2\,(\mathbf{X}_0\mathbf{X}_0^*)^{-1}\Bigr)^{-1}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\sigma_n^2$</span> sensor noise variance</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{X}_0$</span> clean snapshots ($m{-}1$ cols)</span>
              <span class="eq-key-item"><span class="eq-key-sym">$|\hat{\mu}_j| \lt |\mu_j|$</span> inward pole drift</span>
            </div>
          </div>
          <p class="slide-takeaway">Even without external actuation, sensor noise in $\mathbf{X}$ inflates $\mathbf{X}\mathbf{X}^*$ by $(m{-}1)\sigma_n^2\mathbf{I}$, pulling standard DMD poles inward and faking extra damping even as $m$ grows.</p>
        `,
        symbols: [
          { sym: R`$\mathbb{E}[\cdot], \mathbf{I}$`, short: 'Expectation & identity', desc: R`Expected value over sensor noise realizations and the $n\times n$ identity matrix $\mathbf{I}$.` },
          { sym: R`$\sigma_n^2$`, short: 'Noise variance', desc: R`Additive isotropic sensor noise variance causing persistent inward eigenvalue bias.` },
          { sym: R`$\mathbf{X}_0, m{-}1$`, short: 'Clean data & pair count', desc: R`Noise-free snapshot matrix $\mathbf{X}_0$ containing $m{-}1$ snapshot columns before measurement corruption.` },
          { sym: R`$\hat{\mu}_j, \mu_j$`, short: 'Biased vs. true poles', desc: R`Noisy DMD eigenvalue estimate $\hat{\mu}_j$ systematically attenuated inside the true pole radius $|\mu_j|$.` }
        ]
      },

      // 26. Forward-backward DMD cancels noise bias
      {
        id: 'fbdmd-debiasing',
        partId: 'part-3',
        layout: 'split',
        labId: 'noise-bias-lab',
        labOptions: { defaultFilter: 'fb', filterSubset: ['std', 'fb'] },
        title: 'Forward-backward DMD',
        plainTitle: 'Forward-backward DMD',
        lectureBadges: ['Dawson et al. 2016 · Time-Reversal Symmetry'],
        overviewHint: 'Geometric Average of Forward & Backward Fits',
        contentHtml: R`
          <div class="eq-hero">
            <div class="eq-card-label">Time-Symmetric Debiasing</div>
            <div class="eq-math">$$\mathbf{A}_{\mathrm{fb}} = \bigl(\mathbf{A}_{\mathrm{fwd}}\,\mathbf{A}_{\mathrm{bwd}}^{-1}\bigr)^{1/2}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{A}_{\mathrm{fb}}$</span> debiased operator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{A}_{\mathrm{fwd}}$</span> biases $|\mu|$ inward</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{A}_{\mathrm{bwd}}^{-1}$</span> biases $|\mu|$ outward</span>
            </div>
          </div>
          <p class="slide-takeaway">Running DMD backward in time shifts eigenvalues outward by the opposite factor. Taking the geometric mean cancels the leading-order noise bias.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{A}_{\mathrm{fb}}$`, short: 'Forward-backward DMD', desc: R`Geometric average $(\mathbf{A}_{\mathrm{fwd}}\mathbf{A}_{\mathrm{bwd}}^{-1})^{1/2}$ canceling opposite forward and backward biases.` },
          { sym: R`$\mathbf{A}_{\mathrm{fwd}}$`, short: 'Forward propagator', desc: R`Standard forward DMD operator mapping $\mathbf{X} \mapsto \mathbf{X}'$ with inward eigenvalue attenuation.` },
          { sym: R`$\mathbf{A}_{\mathrm{bwd}}$`, short: 'Backward propagator', desc: R`Least-squares operator mapping $\mathbf{X}' \mapsto \mathbf{X}$ backward by one step.` }
        ]
      },

      // 27. Total least-squares DMD (TLS-DMD)
      {
        id: 'tls-dmd',
        partId: 'part-3',
        layout: 'split',
        labId: 'noise-bias-lab',
        labOptions: { defaultFilter: 'all' },
        title: 'Total least-squares DMD',
        plainTitle: 'Total least-squares DMD',
        lectureBadges: ['Hemati et al. 2017 · Symmetric Projection'],
        overviewHint: 'Comparing Std DMD, fbDMD & TLS-DMD',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Joint Subspace Projection</div>
            <div class="eq-math">$$\begin{gathered}\mathbf{Z} = \begin{bmatrix}\mathbf{X} \\ \mathbf{X}'\end{bmatrix} \approx \mathbf{U}_{Z,r}\boldsymbol{\Sigma}_{Z,r}\mathbf{V}_{Z,r}^* \\[4pt] \mathbf{P}_r = \mathbf{V}_{Z,r}\mathbf{V}_{Z,r}^*\end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{Z}$</span> joint snapshot pair</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{V}_{Z,r}$</span> shared right singular basis</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{P}_r$</span> clean row-space projector</span>
            </div>
          </div>
          <p class="slide-takeaway">Projecting both $\mathbf{X}$ and $\mathbf{X}'$ onto their shared rank-$r$ row space treats noise symmetrically without inverting $\mathbf{A}_{\mathrm{bwd}}$.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{Z}$`, short: 'Augmented TLS matrix', desc: R`Vertically stacked snapshot pair $[\mathbf{X}^\top, (\mathbf{X}')^\top]^\top$ denoised jointly.` },
          { sym: R`$\mathbf{U}_{Z,r}, \boldsymbol{\Sigma}_{Z,r}, \mathbf{V}_{Z,r}$`, short: 'Joint rank-r SVD', desc: R`Truncated rank-$r$ SVD factors of the stacked matrix $\mathbf{Z}$.` },
          { sym: R`$\mathbf{P}_r$`, short: 'Row-space projector', desc: R`Orthogonal projector $\mathbf{V}_{Z,r}\mathbf{V}_{Z,r}^*$ filtering noise equally from $\mathbf{X}$ and $\mathbf{X}'$.` }
        ]
      },

      // 28. Sparsity-promoting DMD (spDMD)
      {
        id: 'spdmd-sparsity',
        partId: 'part-3',
        layout: 'split',
        labId: 'spdmd-mrdmd-lab',
        labOptions: { lockMode: 'spdmd' },
        title: 'Sparsity-promoting DMD',
        plainTitle: 'Sparsity-promoting DMD',
        lectureBadges: ['Jovanović et al. 2014 · ℓ₁ Mode Pruning'],
        overviewHint: 'Pareto Frontier & Active Mode Support',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Sparse Amplitude Selection</div>
            <div class="eq-math">$$\min_{\mathbf{b}} \; \bigl\|\mathbf{X} - \boldsymbol{\Phi}\,\operatorname{diag}(\mathbf{b})\,\mathbf{V}_{\mathrm{and}}\bigr\|_F^2 + \gamma \sum_{j=1}^{r} |b_j|$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{b}, b_j$</span> mode amplitudes</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\gamma$</span> $\ell_1$ sparsity weight</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{S}_\gamma$</span> kept active modes</span>
            </div>
          </div>
          <p class="slide-takeaway">Even after debiasing the operator, many extracted modes carry little energy. Raising $\gamma$ prunes weak modes and polishes the remaining weights along the accuracy-sparsity Pareto curve.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{b}, b_j$`, short: 'Mode amplitudes', desc: R`Vector of $r$ complex modal weights penalized by the $\ell_1$ sum $\sum_{j=1}^r |b_j|$.` },
          { sym: R`$\boldsymbol{\Phi}, \mathbf{V}_{\mathrm{and}}$`, short: 'Modes & Vandermonde', desc: R`Spatial DMD mode matrix $\boldsymbol{\Phi}$ and temporal power matrix $\mathbf{V}_{\mathrm{and}}$ reconstructing $\mathbf{X}$.` },
          { sym: R`$\gamma$`, short: 'Sparsity weight', desc: R`Regularization scalar $\gamma \ge 0$ controlling the number of nonzero mode amplitudes in spDMD.` },
          { sym: R`$\mathcal{S}_\gamma$`, short: 'Active mode support', desc: R`Selected subset of nonzero mode indices polished via constrained least squares.` }
        ]
      },

      // 29. Multi-resolution DMD (mrDMD) for bursts
      {
        id: 'mrdmd-multiresolution',
        partId: 'part-3',
        layout: 'split',
        labId: 'spdmd-mrdmd-lab',
        labOptions: { lockMode: 'mrdmd' },
        title: 'Multi-resolution DMD',
        plainTitle: 'Multi-resolution DMD',
        lectureBadges: ['Kutz et al. 2016 · Dyadic Time Windows'],
        overviewHint: 'Peeling Slow Trends to Catch Transients',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Recursive Dyadic Peeling</div>
            <div class="eq-math">$$\begin{gathered}|\omega_k| \lt \rho_\ell \;\Longrightarrow\; \text{peel slow modes} \\[4pt] \text{split window } T \to T/2\end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\omega_k$</span> mode frequency rate</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\ell, \rho_\ell$</span> level &amp; slow cutoff</span>
              <span class="eq-key-item"><span class="eq-key-sym">$T$</span> window duration</span>
            </div>
          </div>
          <p class="slide-takeaway">Global DMD smears short bursts across the entire record. Recursively peeling slow drifts and halving time windows isolates brief transients.</p>
        `,
        symbols: [
          { sym: R`$\omega_k$`, short: 'Continuous eigenvalue', desc: R`Complex continuous-time rate of mode $k$ inside the current time window.` },
          { sym: R`$\ell, \rho_\ell$`, short: 'mrDMD level & cutoff', desc: R`Dyadic refinement level $\ell$ and frequency threshold $\rho_\ell$ separating slow and fast scales.` },
          { sym: R`$T$`, short: 'Time window length', desc: R`Duration of the active time segment halved recursively into $T/2$ sub-windows.` }
        ]
      },

      // 30. Physics-informed DMD on matrix manifolds
      {
        id: 'pidmd-formulation',
        partId: 'part-3',
        layout: 'split',
        labId: 'pidmd-manifold-lab',
        labOptions: { defaultManifold: 'orthogonal', manifoldSubset: ['unconstrained', 'orthogonal'] },
        title: 'Physics-informed DMD',
        plainTitle: 'Physics-informed DMD',
        lectureBadges: ['Baddoo et al. 2023 · Orthogonal Procrustes'],
        overviewHint: 'Enforcing Exact Energy Conservation',
        contentHtml: R`
          <div class="eq-hero">
            <div class="eq-card-label">Constrained Matrix Regression</div>
            <div class="eq-math">$$\mathbf{A}_{\mathrm{pi}} = \arg\min_{\mathbf{A} \in \mathcal{M}} \bigl\|\mathbf{X}' - \mathbf{A}\mathbf{X}\bigr\|_F$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{M}$</span> physics matrix manifold</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{A}_{\mathrm{pi}}$</span> constrained operator</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{X}, \mathbf{X}'$</span> snapshot pairs</span>
            </div>
          </div>
          <p class="slide-takeaway">When physical conservation laws are known, restricting $\mathbf{A}$ to an orthogonal manifold enforces exact energy preservation and locks every pole to $|\mu_j| = 1$ even under noise.</p>
        `,
        symbols: [
          { sym: R`$\mathcal{M}$`, short: 'Physics matrix manifold', desc: R`Structured operator set encoding physical laws such as energy conservation or symmetry.` },
          { sym: R`$\mathbf{A}_{\mathrm{pi}}$`, short: 'Constrained operator', desc: R`Optimal Frobenius-norm propagator restricted to the physical matrix manifold $\mathcal{M}$.` },
          { sym: R`$\mathbf{A}_{\mathrm{orth}}$`, short: 'Orthogonal Procrustes', desc: R`Energy-preserving unitary piDMD solution keeping all eigenvalues strictly on $|\mu_j| = 1$.` },
          { sym: R`$\mathbf{X}, \mathbf{X}'$`, short: 'Snapshot pairs', desc: R`Consecutive state matrices fitted under the physical constraint $\mathbf{A} \in \mathcal{M}$.` }
        ]
      },

      // 31. Conservation, symmetry, and shift invariance
      {
        id: 'pidmd-manifolds',
        partId: 'part-3',
        layout: 'split',
        labId: 'pidmd-manifold-lab',
        labOptions: { defaultManifold: 'circulant' },
        title: 'Symmetry manifolds',
        plainTitle: 'Symmetry manifolds',
        lectureBadges: ['Unitary · Symmetric · Skew · Circulant'],
        overviewHint: 'Comparing 5 Structured Manifolds',
        contentHtml: R`
          <div class="eq-hero is-compact">
            <div class="eq-card-label">Closed-Form Physics Manifolds</div>
            <div class="eq-math">$$\begin{gathered}\mathbf{A}^\top\mathbf{A} = \mathbf{I}, \qquad \mathbf{A} = \pm\mathbf{A}^\top \\[4pt] \mathbf{A} = \mathcal{F}^*\mathbf{D}\mathcal{F}\end{gathered}$$</div>
            <div class="eq-key-strip">
              <span class="eq-key-item"><span class="eq-key-sym">$\mathbf{A}^\top\mathbf{A}=\mathbf{I}$</span> conservative</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\pm\mathbf{A}^\top$</span> self-adjoint / skew-symmetric</span>
              <span class="eq-key-item"><span class="eq-key-sym">$\mathcal{F}^*\mathbf{D}\mathcal{F}$</span> shift-invariant</span>
            </div>
          </div>
          <p class="slide-takeaway">Each physical symmetry yields a closed-form matrix fit, cutting free parameters and preventing noise overfitting across diverse PDEs.</p>
        `,
        symbols: [
          { sym: R`$\mathbf{A}, \mathbf{I}$`, short: 'Operator & identity', desc: R`Structured linear operator $\mathbf{A}$ constrained by orthogonality ($\mathbf{A}^\top\mathbf{A}=\mathbf{I}$), symmetry ($\mathbf{A}=\mathbf{A}^\top$), or skew-symmetry ($\mathbf{A}=-\mathbf{A}^\top$).` },
          { sym: R`$\mathcal{F}$`, short: 'Discrete Fourier matrix', desc: R`Unitary DFT matrix diagonalizing translation-invariant circulant operators.` },
          { sym: R`$\mathbf{D}$`, short: 'Fourier multiplier', desc: R`Diagonal matrix of wavenumber transfer factors learned in circulant piDMD.` }
        ]
      },

      // ======================================================================
      // SYNTHESIS · SOLVING YOUR DATASET (Slides 32 - 33)
      // ======================================================================

      // 32. 7-step DMD workflow and variant guide
      {
        id: 'workflow-selector',
        partId: 'synthesis',
        layout: 'split',
        labId: 'dmd-workflow-lab',
        title: 'DMD workflow &amp; guide',
        plainTitle: 'DMD workflow & guide',
        lectureBadges: ['Practical Checklist · Variant Diagnostics'],
        overviewHint: 'Interactive Variant Recommender',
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
          { sym: R`$\mathbf{e}(t)$`, short: 'Held-out rollout error', desc: R`Relative forecast discrepancy $\|\mathbf{x}(t)-\hat{\mathbf{x}}(t)\|_2 / \|\mathbf{x}(t)\|_2$ between truth $\mathbf{x}(t)$ and DMD prediction $\hat{\mathbf{x}}(t)$ outside the training window.` }
        ]
      },

      // 33. References and further reading
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References',
        plainTitle: 'References',
        lead: 'Foundational papers and monographs covering Exact DMD, Koopman theory, control, noise debiasing, and physics constraints.',
        overviewHint: '10 Key Papers & Monographs',
        symbols: []
      }
    ],

    allSymbols: [
      // Part I · Core DMD
      { sym: R`$\mathbf{x}_k \in \mathbb{R}^n$`, desc: R`High-dimensional state snapshot vector recorded at uniform discrete step $k$ ($t_k = (k-1)\Delta t$ for 1-indexed frames).`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{X}, \mathbf{X}'$`, desc: R`Time-shifted snapshot matrices ($\mathbf{X}=[\mathbf{x}_1,\dots,\mathbf{x}_{m-1}]$, $\mathbf{X}'=[\mathbf{x}_2,\dots,\mathbf{x}_m]$).`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{A}$`, desc: R`Best-fit linear propagation operator $\mathbf{A}=\mathbf{X}'\mathbf{X}^+$ minimizing $\|\mathbf{X}'-\mathbf{A}\mathbf{X}\|_F$.`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{X}^+$`, desc: R`Moore-Penrose pseudoinverse yielding the minimum-norm Frobenius least-squares fit.`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{U}_r, \boldsymbol{\Sigma}_r, \mathbf{V}_r$`, desc: R`Rank-$r$ truncated SVD factors approximating $\mathbf{X} \approx \mathbf{U}_r\boldsymbol{\Sigma}_r\mathbf{V}_r^*$.`, part: 'Part I · Core DMD' },
      { sym: R`$\sigma_j, \tau$`, desc: R`Singular values of $\mathbf{X}$ and Gavish-Donoho hard threshold $\tau = \omega(\beta)\sigma_{\mathrm{med}}$.`, part: 'Part I · Core DMD' },
      { sym: R`$\tilde{\mathbf{A}}$`, desc: R`Compact $r\times r$ POD-projected operator $\tilde{\mathbf{A}}=\mathbf{U}_r^*\mathbf{X}'\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}$.`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{W}, \boldsymbol{\Lambda}$`, desc: R`Reduced eigenvectors $\mathbf{W}$ and diagonal eigenvalues $\boldsymbol{\Lambda}=\operatorname{diag}(\mu_1,\dots,\mu_r)$ of $\tilde{\mathbf{A}}$.`, part: 'Part I · Core DMD' },
      { sym: R`$\boldsymbol{\Phi}, \boldsymbol{\phi}_j$`, desc: R`Spatial DMD modes: Exact ($\mathbf{X}'\mathbf{V}_r\boldsymbol{\Sigma}_r^{-1}\mathbf{W}$) or Projected ($\mathbf{U}_r\mathbf{W}$).`, part: 'Part I · Core DMD' },
      { sym: R`$\mu_j$`, desc: R`Discrete-time DMD eigenvalue governing per-step amplification $|\mu_j|$ and phase rotation $\arg(\mu_j)$.`, part: 'Part I · Core DMD' },
      { sym: R`$\omega_j = \sigma_j + i\,2\pi f_j$`, desc: R`Continuous-time eigenvalue $\omega_j=(\ln\mu_j)/\Delta t$ combining growth rate $\sigma_j$ and frequency $f_j$.`, part: 'Part I · Core DMD' },
      { sym: R`$\Delta t, f_{\mathrm{Nyq}}$`, desc: R`Uniform sampling interval $\Delta t$ and Nyquist aliasing bound $f_{\mathrm{Nyq}}=(2\Delta t)^{-1}$.`, part: 'Part I · Core DMD' },
      { sym: R`$\mathbf{b}, \mathbf{V}_{\mathrm{and}}$`, desc: R`Mode amplitude weights $\mathbf{b}$ and temporal Vandermonde matrix $(\mathbf{V}_{\mathrm{and}})_{jk}=\mu_j^{k-1}$.`, part: 'Part I · Core DMD' },
      { sym: R`$\mathrm{St}$`, desc: R`Strouhal number $\mathrm{St}=f_{\mathrm{St}}D/U_\infty$ characterizing periodic bluff-body vortex shedding.`, part: 'Part I · Core DMD' },

      // Part II · Koopman & Delay
      { sym: R`$\mathbf{F}(\mathbf{x})$`, desc: R`Underlying discrete-time nonlinear flow map advancing $\mathbf{x}_{k+1}=\mathbf{F}(\mathbf{x}_k)$.`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\mathcal{K}$`, desc: R`Infinite-dimensional linear Koopman operator acting on observables via $(\mathcal{K}g)(\mathbf{x})=g(\mathbf{F}(\mathbf{x}))$.`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\varphi_j(\mathbf{x})$`, desc: R`Koopman eigenfunction evolving purely linearly via $\mathcal{K}\varphi_j=\mu_j\varphi_j$.`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\boldsymbol{\psi}(\mathbf{x})$`, desc: R`Finite dictionary of $p$ nonlinear observable functions used in Extended DMD (EDMD).`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\boldsymbol{\Psi}_{\mathbf{X}}, \boldsymbol{\Psi}_{\mathbf{X}'}$`, desc: R`Lifted snapshot matrices formed by applying dictionary $\boldsymbol{\psi}$ to $\mathbf{X}$ and $\mathbf{X}'$.`, part: 'Part II · Koopman & Delay' },
      { sym: R`$\mathbf{K}, \mathbf{G}, \alpha$`, desc: R`Finite EDMD Koopman matrix, empirical Gram matrix $\mathbf{G}=\boldsymbol{\Psi}_{\mathbf{X}}\boldsymbol{\Psi}_{\mathbf{X}}^*$, and Tikhonov ridge damping $\alpha$.`, part: 'Part II · Koopman & Delay' },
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
      { sym: R`$\mathcal{M}, \mathbf{A}_{\mathrm{pi}}$`, desc: R`Structured matrix manifold (orthogonal, symmetric, circulant, skew-symmetric) constraining piDMD.`, part: 'Part III · Control, Noise & Physics' },

      // Workflow & Synthesis
      { sym: R`$\mathcal{F}, \mathbf{D}$`, desc: R`Unitary discrete Fourier transform matrix and diagonal wavenumber multiplier in circulant piDMD.`, part: 'Workflow & Synthesis' },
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
