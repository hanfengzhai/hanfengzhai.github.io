(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  const R = String.raw;

  EduDeck.DECK_DATA = {
    meta: {
      storageKey: 'edudeck_rnn_arch_theme_v1',
      defaultTheme: 'light',
      brandCode: 'RNN-ARCH',
      kicker: 'Educational Tools · Sequence Modeling',
      tag: 'Recurrent Architecture Studio',
      title: 'Recurrent Neural Networks',
      subtitle: 'Passing hidden memory across time, from Elman loops and LSTM gates to ConvLSTM fields and Mamba state spaces.',
      author: 'Hanfeng Zhai',
      department: 'Department of Mechanical Engineering, Stanford University',
      heroAriaLabel: 'Animated recurrent chain passing hidden states alongside a 2D ConvLSTM wave pulse',
      heroCtaLabel: 'Start Exploring →',
      homeHref: 'https://hanfengzhai.com/',
      notesHref: 'https://hanfengzhai.com/note',
      homeLabel: 'Home',
      homeLabelShort: 'Home',
      overviewKicker: 'Deck Navigator',
      overviewTitle: 'Recurrent Neural Networks Map (19 Slides)',
      helpFoot: 'Tip: Interact directly with each recurrent lab (tune weights, gates, spectral radius, attention focus, or 2D kernels). Manual interaction pauses autoplay automatically.',
      signoffKicker: 'Recurrent Architecture Studio',
      signoffHeading: 'Memory across time.',
      signoffSub: 'Press <kbd>S</kbd> for the symbol glossary, <kbd>G</kbd> for the overview grid, or <kbd>T</kbd> for studio mode.'
    },

    parts: {
      intro: {
        label: 'The Problem',
        shortLabel: 'The Problem',
        legendLabel: 'The Problem'
      },
      'part-1': {
        label: 'Part I · Core RNN',
        shortLabel: 'Part I · Core',
        legendLabel: 'Part I: Core RNN'
      },
      'part-2': {
        label: 'Part II · Gated Cells',
        shortLabel: 'Part II · Gated',
        legendLabel: 'Part II: Gated Cells'
      },
      'part-3': {
        label: 'Part III · Conv & Beyond',
        shortLabel: 'Part III · Conv',
        legendLabel: 'Part III: Conv & Beyond'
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
        labId: 'hero-rnn',
        title: 'Recurrent Neural Networks',
        plainTitle: 'Recurrent Neural Networks',
        subtitle: 'Passing hidden memory across time, from Elman loops and LSTM gates to ConvLSTM fields and Mamba state spaces.',
        overviewHint: 'Title & Live Recurrent Chain',
        symbols: []
      },

      /* 02 · The Problem: Learning from sequences */
      {
        id: 'rnn-problem',
        partId: 'intro',
        layout: 'split',
        labId: 'rnn-problem',
        title: 'Learning from sequences',
        plainTitle: 'Learning from sequences',
        overviewHint: 'Why Order & Memory Matter',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \hat{y}_t = f_{\theta}\bigl(x_t, h_{t-1}\bigr) \\[5pt] h_t = g_{\theta}\bigl(x_t, h_{t-1}\bigr) \end{gathered}$$</div>
            <p>Input $x_t$ and prior memory $h_{t-1}$ enter transition map $g_{\theta}$ and readout map $f_{\theta}$ with learned parameters $\theta$ to yield state $h_t$ and prediction $\hat{y}_t$.</p>
          </div>
          <ul class="point-list">
            <li><strong>The obstacle:</strong> a single observation $x_t$ can lie on a rising or falling branch, so a memoryless MLP predicts the midpoint and misses the trajectory.</li>
            <li><strong>The remedy:</strong> passing a hidden state $h_{t-1}$ forward summarizes past context, motivating the family of recurrent architectures mapped next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$p(x_{1:T}) = \prod_{t=1}^{T} p\bigl(x_t \mid x_{1:t-1}\bigr) \approx \prod_{t=1}^{T} p\bigl(x_t \mid h_{t-1}\bigr)$$</div>
              <p>Here $p(x_{1:T})$ is the joint distribution over a length-$T$ sequence starting from initial state $h_0$. Compressing the history $x_{1:t-1}$ into a fixed-size vector $h_{t-1}$ gives constant $\mathcal{O}(1)$ update cost per time step $t$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$x_t$`,
            short: 'Input at step t',
            desc: R`Observation vector, token embedding, or physical field frame arriving at discrete time step $t$.`
          },
          {
            sym: R`$h_t, h_{t-1}$`,
            short: 'Hidden memory state',
            desc: R`Fixed-dimensional summary vector carrying sequence history from step $t-1$ to step $t$, initialized at $h_0$.`
          },
          {
            sym: R`$\hat{y}_t$`,
            short: 'Predicted output',
            desc: R`Model prediction at step $t$, conditioned on both current input $x_t$ and stored state $h_{t-1}$.`
          },
          {
            sym: R`$f_{\theta}, g_{\theta}, \theta$`,
            short: 'Readout, transition & parameters',
            desc: R`Learned readout map $f_{\theta}$ and state-update map $g_{\theta}$ parameterized by shared network weights $\theta$.`
          },
          {
            sym: R`$t, T, p(x_{1:T})$`,
            short: 'Step, horizon & sequence probability',
            desc: R`Discrete time index $t \in \{1,\dots,T\}$, total sequence length $T$, and joint probability $p(x_{1:T})$ over observations $x_1,\dots,x_T$.`
          }
        ]
      },

      /* 03 · Roadmap (Outline / Index) */
      {
        id: 'rnn-roadmap',
        partId: 'intro',
        layout: 'index',
        labId: null,
        title: 'RNN family roadmap',
        plainTitle: 'RNN family roadmap',
        lead: 'Three architectural stages covering core recurrence, gated memory, and spatial or state-space scaling, followed by foundational literature.',
        overviewHint: 'Four-Part Deck Map',
        outlineItems: [
          {
            code: '01',
            partId: 'part-1',
            partTag: 'Part I · Core RNN',
            title: 'Core Recurrence &amp; BPTT',
            summary: 'Elman hidden state loops, unrolling across time, vanishing gradients, and norm clipping.',
            targetId: 'rnn-vanilla'
          },
          {
            code: '02',
            partId: 'part-2',
            partTag: 'Part II · Gated Cells',
            title: 'LSTM, GRU &amp; Depth',
            summary: 'Additive memory highways, forget and input gates, compact GRU updates, and bidirectional stacks.',
            targetId: 'rnn-lstm-forget'
          },
          {
            code: '03',
            partId: 'part-3',
            partTag: 'Part III · Conv & Beyond',
            title: 'Attention, ConvRNN &amp; SSMs',
            summary: 'Seq2Seq bottlenecks, attention maps, 2D ConvLSTM grids, reservoirs, and selective Mamba SSMs.',
            targetId: 'rnn-seq2seq'
          },
          {
            code: '04',
            partId: 'synthesis',
            partTag: 'References',
            title: 'Canonical Papers',
            summary: 'Original foundational papers from Elman (1990) and Hochreiter (1997) to Gu &amp; Dao (2023).',
            targetId: 'references'
          }
        ],
        symbols: []
      },

      /* 04 · Part I: Vanilla RNN & state */
      {
        id: 'rnn-vanilla',
        partId: 'part-1',
        layout: 'split',
        labId: 'rnn-vanilla',
        title: 'Vanilla RNN &amp; state',
        plainTitle: 'Vanilla RNN & state',
        overviewHint: 'Elman Cell & State Dynamics',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$h_t = \tanh\bigl(W_h h_{t-1} + W_x x_t + b\bigr)$$</div>
            <p>Recurrent matrix $W_h$, input matrix $W_x$, and bias $b$ combine prior state $h_{t-1}$ with input $x_t$ inside $\tanh$ to update $h_t$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Concrete transition:</strong> the Elman cell implements $g_{\theta}$ by linearly blending stored memory $W_h h_{t-1}$ with new input $W_x x_t$.</li>
            <li><strong>Bounded dynamics:</strong> $\tanh$ confines every unit to $(-1, 1)$, while the scale of $W_h$ governs decay, oscillation, or saturation before we unroll the loop for training.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\hat{y}_t = W_y h_t + b_y, \qquad h_0 = \mathbf{0}$$</div>
              <p>Readout matrix $W_y$ and output bias $b_y$ map $h_t$ to prediction $\hat{y}_t$, starting from zero vector $h_0 = \mathbf{0}$. In the scalar 1D cell shown in the lab, $|W_h| \lt 1$ decays impulses smoothly, negative $W_h$ alternates sign each step, and $|W_h| \gt 1$ drives $h_t$ toward $\pm 1$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$W_h$`,
            short: 'Recurrent weight matrix',
            desc: R`Square matrix mapping the previous hidden state $h_{t-1}$ into the next step pre-activation.`
          },
          {
            sym: R`$W_x$`,
            short: 'Input projection matrix',
            desc: R`Weight matrix projecting the incoming observation $x_t$ into the hidden state space.`
          },
          {
            sym: R`$b$`,
            short: 'Hidden bias vector',
            desc: R`Learned additive offset shifting the pre-activation of each hidden unit.`
          },
          {
            sym: R`$\tanh$`,
            short: 'Hyperbolic tangent',
            desc: R`Smooth zero-centered activation mapping $\mathbb{R} \to (-1, 1)$ with maximum slope $1$ at zero.`
          },
          {
            sym: R`$W_y, b_y, h_0$`,
            short: 'Readout weights & initial state',
            desc: R`Output projection matrix $W_y$, output bias $b_y$, and zero initial hidden vector $h_0 = \mathbf{0}$.`
          }
        ]
      },

      /* 05 · Part I: Unrolling through time */
      {
        id: 'rnn-unroll',
        partId: 'part-1',
        layout: 'split',
        labId: 'rnn-unroll',
        title: 'Unrolling through time',
        plainTitle: 'Unrolling through time',
        overviewHint: 'Folded Loop vs T-Step Graph',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \mathcal{L} = \sum_{t=1}^{T} \ell\bigl(\hat{y}_t, y_t\bigr) \\[5pt] \frac{\partial \mathcal{L}}{\partial W_h} = \sum_{t=1}^{T} \frac{\partial \mathcal{L}}{\partial W_h^{(t)}} \end{gathered}$$</div>
            <p>Total loss $\mathcal{L}$ sums step losses $\ell(\hat{y}_t, y_t)$ against targets $y_t$ over $T$ steps, and gradients from every step copy $W_h^{(t)}$ sum into one update.</p>
          </div>
          <ul class="point-list">
            <li><strong>Weight tying:</strong> unrolling the Elman feedback loop produces a $T$-step graph that reuses identical $(W_h, W_x, W_y)$ at every step.</li>
            <li><strong>Fixed parameter budget:</strong> total weights stay independent of horizon $T$, though accumulating backward derivatives across $T$ steps exposes a severe gradient hazard next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$P_{\text{RNN}} = d_h^2 + d_h d_x + d_y d_h + d_h + d_y$$</div>
              <p>For input dimension $d_x$, hidden width $d_h$, and output dimension $d_y$, $P_{\text{RNN}}$ counts all parameters in $(W_h, W_x, W_y, b, b_y)$. During Backpropagation Through Time (BPTT), partial derivatives with respect to each step copy $W_h^{(t)}$ sum into the shared matrix $W_h$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$T$`,
            short: 'Sequence horizon',
            desc: R`Number of discrete time steps across which the recurrent cell is unrolled.`
          },
          {
            sym: R`$\mathcal{L}, \ell(\hat{y}_t, y_t)$`,
            short: 'Total & step loss',
            desc: R`Sequence loss $\mathcal{L}$ formed by summing per-step loss $\ell$ between prediction $\hat{y}_t$ and target $y_t$.`
          },
          {
            sym: R`$W_h^{(t)}$`,
            short: 'Step-t copy of W_h',
            desc: R`Reference to the shared recurrent matrix $W_h$ as applied at unrolled time step $t$ during BPTT.`
          },
          {
            sym: R`$W_y$`,
            short: 'Readout weight matrix',
            desc: R`Shared output matrix mapping hidden state $h_t$ to prediction $\hat{y}_t$ at every time step.`
          },
          {
            sym: R`$P_{\text{RNN}}, d_x, d_h, d_y$`,
            short: 'Parameter count & widths',
            desc: R`Total parameter count $P_{\text{RNN}}$ determined by input width $d_x$, hidden width $d_h$, and output width $d_y$.`
          }
        ]
      },

      /* 06 · Part I: Vanishing gradients */
      {
        id: 'rnn-bptt',
        partId: 'part-1',
        layout: 'split',
        labId: 'rnn-bptt',
        title: 'Vanishing gradients',
        plainTitle: 'Vanishing gradients',
        overviewHint: 'BPTT Jacobian Product & Spectral Radius',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\frac{\partial h_T}{\partial h_k} = \prod_{j=k+1}^{T} \operatorname{diag}\!\bigl(1 - h_j^2\bigr)\,W_h$$</div>
            <p>Sensitivity of state $h_T$ to earlier state $h_k$ multiplies $(T - k)$ step Jacobians built from $\tanh$ slopes $\operatorname{diag}(1 - h_j^2)$ and $W_h$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Exponential decay:</strong> when spectral radius $\rho(W_h) \lt 1$ (and $\gamma\|W_h\|_2 \lt 1$), the product shrinks exponentially with lag $(T - k)$ and erases distant cues.</li>
            <li><strong>Exponential blowup:</strong> raising $\rho(W_h) \gt 1$ amplifies backward signals across long horizons until updates explode, motivating gradient clipping next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\left\|\frac{\partial h_T}{\partial h_k}\right\|_2 \le \bigl(\gamma\,\|W_h\|_2\bigr)^{T-k}, \qquad \gamma = \max_{j}\,\bigl\|\operatorname{diag}(1 - h_j^2)\bigr\|_2 \le 1$$</div>
              <p>Here the matrix product runs left-ordered from $j = T$ down to $k + 1$, $\|W_h\|_2$ is the largest singular value of $W_h$ (satisfying $\rho(W_h) \le \|W_h\|_2$), and $\gamma$ bounds the derivative $\tanh'(z) = 1 - \tanh^2(z) \le 1$ across pre-activations $z$. Any saturated unit pushes the backward signal further toward zero.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\frac{\partial h_T}{\partial h_k}$`,
            short: 'State Jacobian',
            desc: R`Sensitivity of step-$T$ hidden state to an earlier step-$k$ state across lag $(T-k)$ steps.`
          },
          {
            sym: R`$j, k, T$`,
            short: 'Time step indices',
            desc: R`Final step $T$, earlier source step $k \lt T$, and intermediate product index $j \in \{k+1,\dots,T\}$.`
          },
          {
            sym: R`$\operatorname{diag}(1 - h_j^2)$`,
            short: 'Activation Jacobian',
            desc: R`Diagonal matrix holding elementwise derivatives $\tanh'(z_j) = 1 - h_j^2$ at step $j$.`
          },
          {
            sym: R`$\rho(W_h), \|W_h\|_2$`,
            short: 'Spectral radius & norm',
            desc: R`Largest eigenvalue magnitude $\rho(W_h) = \max_i |\lambda_i(W_h)|$ and largest singular value $\|W_h\|_2$ governing long-range growth or decay.`
          },
          {
            sym: R`$\gamma$`,
            short: 'Max activation slope',
            desc: R`Upper bound $\max_j \|\operatorname{diag}(1 - h_j^2)\|_2 \le 1$ on the $\tanh$ Jacobian norm over the trajectory.`
          }
        ]
      },

      /* 07 · Part I: Gradient clipping */
      {
        id: 'rnn-clip',
        partId: 'part-1',
        layout: 'split',
        labId: 'rnn-clip',
        title: 'Gradient clipping',
        plainTitle: 'Gradient clipping',
        overviewHint: 'Rescaling Steep Loss Cliffs',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\mathbf{g} \leftarrow \min\!\left(1,\; \frac{\tau}{\|\mathbf{g}\|_2}\right)\mathbf{g}$$</div>
            <p>Whenever the Euclidean norm $\|\mathbf{g}\|_2$ of parameter gradient $\mathbf{g}$ exceeds threshold $\tau$, the entire vector rescales uniformly to norm $\tau$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Taming steep cliffs:</strong> repeated matrix powers from BPTT create sudden steep walls in the loss surface that fling unclipped steps far off course.</li>
            <li><strong>Direction preserved:</strong> norm clipping caps step length while keeping the exact descent direction, stabilizing blowups so Part II can focus on curing vanishing memory.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\theta_{n+1} = \theta_n - \eta\,\hat{\mathbf{g}}_n, \qquad \|\hat{\mathbf{g}}_n\|_2 \le \tau$$</div>
              <p>At optimizer iteration $n$, parameters $\theta_n$ step with learning rate $\eta$ along the clipped gradient $\hat{\mathbf{g}}_n$ (left unchanged whenever $\|\mathbf{g}_n\|_2 \le \tau$). Clipping stops exploding updates reliably, while preventing vanishing gradients requires an additive memory path inside the cell.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{g}, \|\mathbf{g}\|_2$`,
            short: 'Gradient & Euclidean norm',
            desc: R`Concatenated parameter gradient $\nabla_{\theta}\mathcal{L}$ from BPTT and its $L_2$ magnitude $\|\mathbf{g}\|_2$.`
          },
          {
            sym: R`$\tau$`,
            short: 'Clip threshold',
            desc: R`Maximum permitted Euclidean gradient norm before uniform rescaling is triggered.`
          },
          {
            sym: R`$\hat{\mathbf{g}}_n$`,
            short: 'Clipped gradient',
            desc: R`Rescaled gradient vector at iteration $n$ satisfying $\|\hat{\mathbf{g}}_n\|_2 \le \tau$.`
          },
          {
            sym: R`$\theta_n, \eta, n$`,
            short: 'Parameters, learning rate & step',
            desc: R`Model parameter vector $\theta_n$ updated at optimizer iteration $n$ using step size $\eta$.`
          }
        ]
      },

      /* 08 · Part II: LSTM cell & forget gate */
      {
        id: 'rnn-lstm-forget',
        partId: 'part-2',
        layout: 'split',
        labId: 'rnn-lstm-forget',
        title: 'LSTM cell &amp; forget gate',
        plainTitle: 'LSTM cell & forget gate',
        overviewHint: 'Additive Cell Highway & Gradient Flow',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} c_t = f_t \odot c_{t-1} + i_t \odot \tilde{c}_t \\[5pt] \frac{\partial c_t}{\partial c_{t-1}} \approx \operatorname{diag}(f_t) \end{gathered}$$</div>
            <p>Cell state $c_t$ retains $c_{t-1}$ via forget gate $f_t$ and adds candidate memory $\tilde{c}_t$ scaled by input gate $i_t$ using elementwise product $\odot$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Additive highway:</strong> updating $c_t$ by elementwise addition bypasses the repeated $W_h$ multiplications and $\tanh$ squashing that collapsed vanilla RNN gradients.</li>
            <li><strong>Open retention:</strong> keeping $f_t \approx 1$ carries both stored memory and gradients across $40+$ steps, while the input and output gates detailed next govern writing and reading.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$f_t = \sigma\bigl(W_f [h_{t-1}, x_t] + b_f\bigr), \qquad \frac{\partial c_T}{\partial c_k} \approx \prod_{j=k+1}^{T} \operatorname{diag}(f_j)$$</div>
              <p>Here $\sigma$ is the logistic sigmoid, $[h_{t-1}, x_t]$ concatenates the prior hidden state and current input, and $(W_f, b_f)$ are the forget-gate weights and bias. Initializing $b_f \gt 0$ (such as $b_f = 1$) starts training with open gates so long-range gradients flow across lag $(T - k)$ immediately.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$c_t, c_{t-1}$`,
            short: 'LSTM cell state',
            desc: R`Internal additive memory conveyor carrying long-range context from step $t-1$ to step $t$.`
          },
          {
            sym: R`$f_t$`,
            short: 'Forget gate',
            desc: R`Sigmoid mask in $(0, 1)^{d_h}$ controlling how much of $c_{t-1}$ remains on the memory highway.`
          },
          {
            sym: R`$i_t, \tilde{c}_t$`,
            short: 'Input gate & candidate',
            desc: R`Write gate $i_t \in (0,1)^{d_h}$ and proposed update $\tilde{c}_t \in (-1,1)^{d_h}$ added onto $c_t$.`
          },
          {
            sym: R`$\odot$`,
            short: 'Elementwise product',
            desc: R`Hadamard product multiplying two vectors component by component.`
          },
          {
            sym: R`$\sigma, W_f, b_f$`,
            short: 'Sigmoid & forget parameters',
            desc: R`Logistic sigmoid $\sigma(u) = (1 + e^{-u})^{-1}$ with forget-gate weight matrix $W_f$ and bias $b_f$ acting on concatenated $[h_{t-1}, x_t]$.`
          }
        ]
      },

      /* 09 · Part II: LSTM input & output gates */
      {
        id: 'rnn-lstm-gates',
        partId: 'part-2',
        layout: 'split',
        labId: 'rnn-lstm-gates',
        title: 'LSTM input &amp; output gates',
        plainTitle: 'LSTM input & output gates',
        overviewHint: 'Write, Keep & Read Gate Control',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} i_t &= \sigma\bigl(W_i [h_{t-1}, x_t] + b_i\bigr), & \tilde{c}_t &= \tanh\bigl(W_c [h_{t-1}, x_t] + b_c\bigr) \\[4pt] o_t &= \sigma\bigl(W_o [h_{t-1}, x_t] + b_o\bigr), & h_t &= o_t \odot \tanh(c_t) \end{aligned}$$</div>
            <p>Learned gate weights $(W_i, W_c, W_o)$ and biases $(b_i, b_c, b_o)$ act on $[h_{t-1}, x_t]$ to compute write gate $i_t$, candidate $\tilde{c}_t$, read gate $o_t$, and hidden output $h_t$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Selective writing:</strong> the input gate $i_t$ admits candidate values $\tilde{c}_t$ onto the cell highway $c_t$ only when incoming observations carry useful evidence.</li>
            <li><strong>Protected reading:</strong> the output gate $o_t$ exposes only the relevant portion of $\tanh(c_t)$ to $h_t$, though four full gate blocks motivate the leaner GRU cell next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$P_{\text{LSTM}} = 4\,d_h\,(d_h + d_x + 1)$$</div>
              <p>Excluding any external readout layer, cell parameter count $P_{\text{LSTM}}$ spans four linear projections of width $d_h$ from input width $d_x$ and hidden width $d_h$ plus biases. Stacking all four blocks into one $4 d_h$ matrix multiply improves GPU throughput.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$i_t$`,
            short: 'Input gate',
            desc: R`Sigmoid write valve in $(0, 1)^{d_h}$ scaling how much candidate memory $\tilde{c}_t$ enters $c_t$.`
          },
          {
            sym: R`$\tilde{c}_t$`,
            short: 'Candidate memory',
            desc: R`Proposed cell update produced by $\tanh$ from current input $x_t$ and prior hidden state $h_{t-1}$.`
          },
          {
            sym: R`$o_t$`,
            short: 'Output gate',
            desc: R`Sigmoid read valve filtering $\tanh(c_t)$ into the externally visible hidden state $h_t$.`
          },
          {
            sym: R`$W_i, W_c, W_o, b_i, b_c, b_o$`,
            short: 'Gate weights & biases',
            desc: R`Weight matrices and bias vectors driving the input gate, candidate cell, and output gate projections.`
          },
          {
            sym: R`$P_{\text{LSTM}}, d_h, d_x$`,
            short: 'Cell parameters & widths',
            desc: R`Total LSTM cell parameter count across all four gate blocks for hidden width $d_h$ and input width $d_x$.`
          }
        ]
      },

      /* 10 · Part II: GRU simplified gating */
      {
        id: 'rnn-gru',
        partId: 'part-2',
        layout: 'split',
        labId: 'rnn-gru',
        title: 'GRU simplified gating',
        plainTitle: 'GRU simplified gating',
        overviewHint: 'Update & Reset Gates, 3/4 Params',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} h_t &= (1 - z_t) \odot h_{t-1} + z_t \odot \tilde{h}_t \\[4pt] \tilde{h}_t &= \tanh\bigl(W_h (r_t \odot h_{t-1}) + W_x x_t + b\bigr) \end{aligned}$$</div>
            <p>Update gate $z_t$ interpolates prior state $h_{t-1}$ and candidate $\tilde{h}_t$, while reset gate $r_t$ scales $h_{t-1}$ before matrices $(W_h, W_x)$ and bias $b$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Coupled gating:</strong> tying retention $(1 - z_t)$ directly to writing $z_t$ merges cell state and hidden state into a single vector $h_t$.</li>
            <li><strong>Compact budget:</strong> dropping the fourth gate block cuts cell weights to $3/4\times$ of an equal-width LSTM, leaving directional context and layer depth as the next step.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$z_t = \sigma\bigl(W_z [h_{t-1}, x_t] + b_z\bigr), \quad r_t = \sigma\bigl(W_r [h_{t-1}, x_t] + b_r\bigr), \quad P_{\text{GRU}} = 3\,d_h(d_h + d_x + 1)$$</div>
              <p>Gate parameters $(W_z, b_z)$ and $(W_r, b_r)$ yield total cell parameter count $P_{\text{GRU}}$ for widths $d_h$ and $d_x$. When $r_t \to 0$, candidate $\tilde{h}_t$ ignores prior state and behaves like the opening step of a new segment.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$z_t$`,
            short: 'GRU update gate',
            desc: R`Sigmoid interpolation gate in $(0, 1)^{d_h}$ tying keep weight $(1 - z_t)$ directly to write weight $z_t$.`
          },
          {
            sym: R`$r_t$`,
            short: 'GRU reset gate',
            desc: R`Sigmoid gate modulating how much of $h_{t-1}$ contributes when forming candidate state $\tilde{h}_t$.`
          },
          {
            sym: R`$\tilde{h}_t$`,
            short: 'GRU candidate state',
            desc: R`Proposed hidden state computed from $x_t$ and the reset-masked prior state $r_t \odot h_{t-1}$.`
          },
          {
            sym: R`$W_z, W_r, W_h, W_x, b_z, b_r, b$`,
            short: 'GRU weights & biases',
            desc: R`Linear weights and biases parameterizing the update gate, reset gate, and candidate projection.`
          },
          {
            sym: R`$P_{\text{GRU}}, d_h, d_x$`,
            short: 'GRU parameter count',
            desc: R`Total GRU cell weights across three blocks for hidden width $d_h$ and input width $d_x$.`
          }
        ]
      },

      /* 11 · Part II: Bidirectional & deep RNN */
      {
        id: 'rnn-bi-deep',
        partId: 'part-2',
        layout: 'split',
        labId: 'rnn-bi-deep',
        title: 'Bidirectional &amp; deep RNN',
        plainTitle: 'Bidirectional & deep RNN',
        overviewHint: 'Past + Future Context & Stacked Layers',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} h_t^{(\ell)} = \bigl[\,\overrightarrow{h}_t^{(\ell)} \;\|\; \overleftarrow{h}_t^{(\ell)}\,\bigr] \\[5pt] \ell = 1, \dots, L \end{gathered}$$</div>
            <p>At each layer $\ell \in \{1, \dots, L\}$, vector concatenation $[\,\cdot \;\|\; \cdot\,]$ joins forward state $\overrightarrow{h}_t^{(\ell)}$ and backward state $\overleftarrow{h}_t^{(\ell)}$ into $h_t^{(\ell)}$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Two-way context:</strong> pairing a left-to-right pass with a right-to-left pass lets any gated cell (LSTM or GRU) inspect both past and future tokens at step $t$.</li>
            <li><strong>Hierarchical depth:</strong> stacking $L$ layers extracts multi-scale sequence features, setting the stage for Part III when input and output lengths differ.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\overrightarrow{h}_t^{(\ell)} = \mathrm{Cell}_{\rightarrow}\bigl(h_t^{(\ell-1)}, \overrightarrow{h}_{t-1}^{(\ell)}\bigr), \quad \overleftarrow{h}_t^{(\ell)} = \mathrm{Cell}_{\leftarrow}\bigl(h_t^{(\ell-1)}, \overleftarrow{h}_{t+1}^{(\ell)}\bigr), \quad h_t^{(0)} = x_t$$</div>
              <p>Separate recurrent cells $\mathrm{Cell}_{\rightarrow}$ and $\mathrm{Cell}_{\leftarrow}$ consume layer-$(\ell-1)$ features (with base input $h_t^{(0)} = x_t$). Bidirectional stacks suit offline encoding tasks where the complete sequence is available upfront.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\overrightarrow{h}_t^{(\ell)}, \overleftarrow{h}_t^{(\ell)}$`,
            short: 'Forward & backward states',
            desc: R`Layer-$\ell$ hidden states sweeping left-to-right from step $1$ and right-to-left from step $T$.`
          },
          {
            sym: R`$h_t^{(\ell)}, [\cdot \,\|\, \cdot]$`,
            short: 'Concatenated layer state',
            desc: R`Combined layer-$\ell$ output formed by vector concatenation $[\,\cdot \;\|\; \cdot\,]$, with base input $h_t^{(0)} = x_t$.`
          },
          {
            sym: R`$\ell, L$`,
            short: 'Layer index & stack depth',
            desc: R`Current layer index $\ell$ running from $1$ up to total stacked recurrent depth $L$.`
          },
          {
            sym: R`$\mathrm{Cell}_{\rightarrow}, \mathrm{Cell}_{\leftarrow}$`,
            short: 'Directional recurrent cells',
            desc: R`Independent forward and backward recurrent cells (such as LSTM or GRU) operating at layer $\ell$.`
          }
        ]
      },

      /* 12 · Part III: Seq2Seq encoder-decoder */
      {
        id: 'rnn-seq2seq',
        partId: 'part-3',
        layout: 'split',
        labId: 'rnn-seq2seq',
        title: 'Seq2Seq encoder-decoder',
        plainTitle: 'Seq2Seq encoder-decoder',
        overviewHint: 'Variable Length & Fixed Bottleneck',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$c = h_S^{\mathrm{enc}}, \qquad s_t = \mathrm{Dec}\bigl(s_{t-1}, y_{t-1}, c\bigr)$$</div>
            <p>Final encoder state $h_S^{\mathrm{enc}}$ after $S$ source steps forms fixed context $c$, which guides decoder cell $\mathrm{Dec}$ from state $s_{t-1}$ and token $y_{t-1}$ to $s_t$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Variable-length mapping:</strong> decoupling encoder length $S$ from decoder rollout length $T$ extends stacked RNNs to translation and multi-step forecasting.</li>
            <li><strong>Compression bottleneck:</strong> squeezing an entire source sequence into one fixed vector $c \in \mathbb{R}^d$ causes recall to drop as $S$ grows, motivating attention next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$p(y_{1:T} \mid x_{1:S}) = \prod_{t=1}^{T} p\bigl(y_t \mid y_{1:t-1}, c\bigr)$$</div>
              <p>Here $x_{1:S}$ is the length-$S$ source sequence, $y_{1:T}$ is the length-$T$ target sequence initialized by start token $y_0$, and $d$ is the width of $c$. Reversing the source order shortens early input-output paths while leaving fixed-vector compression unresolved.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$c, h_S^{\mathrm{enc}}, d$`,
            short: 'Context bottleneck & width',
            desc: R`Final encoder hidden state $h_S^{\mathrm{enc}} \in \mathbb{R}^d$ passed to the decoder as the fixed source summary.`
          },
          {
            sym: R`$s_t, \mathrm{Dec}$`,
            short: 'Decoder state & cell',
            desc: R`Autoregressive decoder hidden state $s_t$ updated by recurrent cell $\mathrm{Dec}$ to generate each target step.`
          },
          {
            sym: R`$S, T$`,
            short: 'Source & target lengths',
            desc: R`Number of source steps $S$ read by the encoder and target steps $T$ produced by the decoder.`
          },
          {
            sym: R`$x_{1:S}, y_{1:T}, y_{t-1}$`,
            short: 'Source & target sequences',
            desc: R`Input sequence $x_{1:S}$ and output tokens $y_{1:T}$, where prior token $y_{t-1}$ feeds step $t$ (starting from $y_0$).`
          }
        ]
      },

      /* 13 · Part III: Attention over states */
      {
        id: 'rnn-attention',
        partId: 'part-3',
        layout: 'split',
        labId: 'rnn-attention',
        title: 'Attention over states',
        plainTitle: 'Attention over states',
        overviewHint: 'Dynamic Alignment Weights α_{t,s}',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} c_t = \sum_{s=1}^{S} \alpha_{t,s}\, h_s^{\mathrm{enc}} \\[5pt] \alpha_{t,s} = \frac{\exp(e_{t,s})}{\sum_{j=1}^{S} \exp(e_{t,j})} \end{gathered}$$</div>
            <p>Softmax normalizes alignment scores $e_{t,s}$ across source indices $j = 1, \dots, S$ into weights $\alpha_{t,s}$ that blend encoder states $h_s^{\mathrm{enc}}$ into dynamic context $c_t$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Breaking the bottleneck:</strong> replacing static $c$ with a fresh weighted sum $c_t$ at every decoder step $t$ preserves sharp recall even on long sequences.</li>
            <li><strong>Direct gradient shortcuts:</strong> weights $\alpha_{t,s}$ create single-hop links back to every source step $s$, completing 1D sequence models before we extend recurrence to 2D grids.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Bahdanau (additive): } & e_{t,s} = v^{\top} \tanh\bigl(W_q s_{t-1} + W_k h_s^{\mathrm{enc}}\bigr) \\[4pt] \text{Luong (general): } & e_{t,s} = s_t^{\top} W_a h_s^{\mathrm{enc}} \end{aligned}$$</div>
              <p>Learned scoring parameters $(v, W_q, W_k)$ or bilinear matrix $W_a$ measure compatibility between decoder state ($s_{t-1}$ or $s_t$) and encoder state $h_s^{\mathrm{enc}}$. Extending this scoring mechanism to all-pairs self-attention later yielded the Transformer.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\alpha_{t,s}$`,
            short: 'Attention weight',
            desc: R`Normalized probability weight placing decoder focus at step $t$ onto source position $s$.`
          },
          {
            sym: R`$e_{t,s}$`,
            short: 'Alignment score',
            desc: R`Unnormalized compatibility score between the decoder query state and encoder state $h_s^{\mathrm{enc}}$.`
          },
          {
            sym: R`$c_t$`,
            short: 'Dynamic context vector',
            desc: R`Step-specific weighted average of all encoder states $h_1^{\mathrm{enc}}, \dots, h_S^{\mathrm{enc}}$ at step $t$.`
          },
          {
            sym: R`$h_s^{\mathrm{enc}}, s, j$`,
            short: 'Encoder states & indices',
            desc: R`Encoder hidden state at source position $s$, with summation indices $s, j \in \{1, \dots, S\}$.`
          },
          {
            sym: R`$v, W_q, W_k, W_a$`,
            short: 'Alignment parameters',
            desc: R`Learned scoring vector $v$ and projection matrices $W_q, W_k$ (Bahdanau) or bilinear matrix $W_a$ (Luong).`
          }
        ]
      },

      /* 14 · Part III: ConvRNN & ConvLSTM */
      {
        id: 'rnn-convlstm',
        partId: 'part-3',
        layout: 'split',
        labId: 'rnn-convlstm',
        title: 'ConvRNN &amp; ConvLSTM',
        plainTitle: 'ConvRNN & ConvLSTM',
        overviewHint: '2D Spatial Convolutions Inside Gates',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} I_t &= \sigma\bigl(W_{xi} * X_t + W_{hi} * H_{t-1} + b_i\bigr) \\[4pt] C_t &= F_t \odot C_{t-1} + I_t \odot \tilde{C}_t, \qquad H_t = O_t \odot \tanh(C_t) \end{aligned}$$</div>
            <p>Spatial convolution $*$ with kernels $(W_{xi}, W_{hi})$ and channel bias $b_i$ produces 2D gate maps $(I_t, F_t, O_t)$ and candidate $\tilde{C}_t$ updating grid tensors $C_t$ and $H_t$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Native 2D states:</strong> replacing dense 1D matrix products with spatial convolutions keeps images, radar maps, and PDE fields on their original mesh.</li>
            <li><strong>Local wave tracking:</strong> a $k \times k$ stencil reads neighboring motion at every step, while its four 2D gate blocks motivate leaner and cross-layer variants next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$X_t \in \mathbb{R}^{d_{\mathrm{in}} \times M \times N}, \quad H_t, C_t \in \mathbb{R}^{d_h \times M \times N}, \quad W_{xi} \in \mathbb{R}^{d_h \times d_{\mathrm{in}} \times k \times k}, \quad W_{hi} \in \mathbb{R}^{d_h \times d_h \times k \times k}$$</div>
              <p>On an $M \times N$ spatial grid with $d_{\mathrm{in}}$ input channels and $d_h$ hidden channels, flattening a $64 \times 64$ field into a dense LSTM requires millions of weights and destroys locality. Sharing $k \times k$ kernels (analogously for $F_t, O_t, \tilde{C}_t$) preserves translation equivariance across every grid cell.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$*$`,
            short: '2D spatial convolution',
            desc: R`Local $k \times k$ convolutional operator coupling adjacent pixels or mesh cells inside each gate.`
          },
          {
            sym: R`$X_t, H_t, C_t$`,
            short: 'Spatiotemporal tensors',
            desc: R`Channel-by-height-by-width tensors preserving $M \times N$ grid geometry for input, hidden, and cell states.`
          },
          {
            sym: R`$I_t, F_t, O_t, \tilde{C}_t$`,
            short: 'Spatial gate & candidate maps',
            desc: R`Grid-valued input, forget, and output gates in $(0,1)^{d_h \times M \times N}$ alongside candidate map $\tilde{C}_t$.`
          },
          {
            sym: R`$W_{xi}, W_{hi}, b_i$`,
            short: 'Convolutional gate parameters',
            desc: R`Spatial $k \times k$ filter banks and per-channel bias $b_i$ computing the input gate (with matching filters for $F_t, O_t, \tilde{C}_t$).`
          },
          {
            sym: R`$d_{\mathrm{in}}, d_h, M, N, k$`,
            short: 'Channels, grid & kernel size',
            desc: R`Input channels $d_{\mathrm{in}}$, hidden channels $d_h$, spatial height $M$, spatial width $N$, and square kernel width $k$.`
          }
        ]
      },

      /* 15 · Part III: ConvGRU & PredRNN */
      {
        id: 'rnn-convgru',
        partId: 'part-3',
        layout: 'split',
        labId: 'rnn-convgru',
        title: 'ConvGRU &amp; PredRNN',
        plainTitle: 'ConvGRU & PredRNN',
        overviewHint: 'Lighter Spatial Gates & Zigzag Memory',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} H_t^{\ell} &= (1 - Z_t^{\ell}) \odot H_{t-1}^{\ell} + Z_t^{\ell} \odot \tilde{H}_t^{\ell} \quad \text{(ConvGRU)} \\[4pt] M_t^{\ell} &= F_t' \odot M_t^{\ell-1} + I_t' \odot G_t', \qquad M_t^{0} = M_{t-1}^{L} \quad \text{(PredRNN)} \end{aligned}$$</div>
            <p>ConvGRU blends $H_{t-1}^{\ell}$ and candidate $\tilde{H}_t^{\ell}$ via spatial update gate $Z_t^{\ell}$, while PredRNN updates zigzag memory $M_t^{\ell}$ using primed gates $(F_t', I_t', G_t')$ across $L$ layers.</p>
          </div>
          <ul class="point-list">
            <li><strong>ConvGRU efficiency:</strong> removing separate cell tensor $C_t^{\ell}$ and one spatial gate cuts convolutional parameters and compute by $25\%$ relative to ConvLSTM.</li>
            <li><strong>PredRNN zigzag:</strong> routing $M_t^{\ell}$ vertically through depth $L$ and diagonally into $M_{t+1}^{0}$ couples fine detail with high-level motion, before we examine BPTT-free reservoirs next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$H_t^{\ell} = O_t^{\ell} \odot \tanh\!\Bigl(W_{1\times 1} * \bigl[C_t^{\ell},\; M_t^{\ell}\bigr]\Bigr)$$</div>
              <p>In PredRNN, layer-$\ell$ output gate $O_t^{\ell}$ and $1 \times 1$ fusion convolution $W_{1\times 1}$ merge horizontal temporal memory $C_t^{\ell}$ with zigzag spatiotemporal memory $M_t^{\ell}$. Unlike stacked ConvLSTM where layer memories stay isolated, this couples fine bottom-layer texture directly with top-layer dynamics.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$H_t^{\ell}, \tilde{H}_t^{\ell}, Z_t^{\ell}$`,
            short: 'ConvGRU state, candidate & gate',
            desc: R`Layer-$\ell$ spatial hidden tensor $H_t^{\ell}$, candidate map $\tilde{H}_t^{\ell}$, and pixelwise update gate $Z_t^{\ell}$.`
          },
          {
            sym: R`$M_t^{\ell}$`,
            short: 'PredRNN zigzag memory',
            desc: R`Cross-layer spatiotemporal memory flowing vertically from $\ell=1$ to $L$ and handing off via $M_t^{0} = M_{t-1}^{L}$.`
          },
          {
            sym: R`$F_t', I_t', G_t'$`,
            short: 'PredRNN spatiotemporal gates',
            desc: R`Primed forget gate $F_t'$, input gate $I_t'$, and candidate modulation $G_t'$ updating $M_t^{\ell}$ at layer $\ell$.`
          },
          {
            sym: R`$C_t^{\ell}, O_t^{\ell}, W_{1\times 1}$`,
            short: 'Temporal memory, output gate & fusion',
            desc: R`Horizontal cell state $C_t^{\ell}$, output gate $O_t^{\ell}$, and $1\times 1$ convolutional kernel fusing $[C_t^{\ell}, M_t^{\ell}]$.`
          },
          {
            sym: R`$\ell, L$`,
            short: 'Layer index & stack depth',
            desc: R`Spatial recurrent layer index $\ell \in \{1, \dots, L\}$ within an $L$-layer stacked network.`
          }
        ]
      },

      /* 16 · Part III: Echo state & reservoirs */
      {
        id: 'rnn-esn',
        partId: 'part-3',
        layout: 'split',
        labId: 'rnn-esn',
        title: 'Echo state &amp; reservoirs',
        plainTitle: 'Echo state & reservoirs',
        overviewHint: 'Fixed Sparse Reservoir & Ridge Readout',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{aligned} h_t &= (1 - \alpha) h_{t-1} + \alpha \tanh\bigl(W_{\mathrm{res}} h_{t-1} + W_{\mathrm{in}} x_t\bigr) \\[4pt] W_{\mathrm{out}} &= Y H^{\top}\bigl(H H^{\top} + \lambda I\bigr)^{-1} \end{aligned}$$</div>
            <p>Leaking rate $\alpha$ blends fixed sparse reservoir $W_{\mathrm{res}}$ and input matrix $W_{\mathrm{in}}$, while ridge penalty $\lambda$ with identity $I$ fits readout $W_{\mathrm{out}}$ from state matrix $H$ and targets $Y$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Zero BPTT:</strong> random sparse weights $(W_{\mathrm{res}}, W_{\mathrm{in}})$ stay frozen, so training reduces to one closed-form convex ridge regression for $W_{\mathrm{out}}$.</li>
            <li><strong>Echo state property:</strong> scaling $\rho(W_{\mathrm{res}}) \lt 1$ lets initial transients fade while retaining rich echoes, before modern linear SSMs restore learnable parallel dynamics next.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\hat{y}_t = W_{\mathrm{out}} h_t, \qquad \rho(W_{\mathrm{res}}) \approx 0.85 \text{ to } 0.98$$</div>
              <p>Columns of $H$ and $Y$ stack collected states $h_t$ and targets $y_t$ after an initial washout window, yielding predictions $\hat{y}_t = W_{\mathrm{out}} h_t$. Memory capacity peaks near the stability boundary ($\rho \to 1^-$), whereas $\rho \gt 1$ triggers self-sustained chaotic drift.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$W_{\mathrm{res}}, W_{\mathrm{in}}$`,
            short: 'Frozen reservoir & input weights',
            desc: R`Untrained sparse recurrent matrix $W_{\mathrm{res}}$ scaled to spectral radius $\rho$ and fixed input matrix $W_{\mathrm{in}}$.`
          },
          {
            sym: R`$\alpha$`,
            short: 'Leaking rate',
            desc: R`Update speed in $(0, 1]$ balancing smooth low-pass state persistence against fast response.`
          },
          {
            sym: R`$W_{\mathrm{out}}$`,
            short: 'Linear readout weights',
            desc: R`Only trained parameter matrix, mapping reservoir states $h_t$ to predictions $\hat{y}_t$.`
          },
          {
            sym: R`$H, Y$`,
            short: 'Collected state & target matrices',
            desc: R`Matrices stacking post-washout reservoir state vectors $h_t$ and target outputs $y_t$ column by column.`
          },
          {
            sym: R`$\lambda, I$`,
            short: 'Ridge penalty & identity',
            desc: R`Tikhonov regularization strength $\lambda \gt 0$ multiplying the $d_h \times d_h$ identity matrix $I$ for numerical stability.`
          }
        ]
      },

      /* 17 · Part III: Linear RNNs & Mamba SSM */
      {
        id: 'rnn-ssm',
        partId: 'part-3',
        layout: 'split',
        labId: 'rnn-ssm',
        title: 'Linear RNNs &amp; Mamba SSM',
        plainTitle: 'Linear RNNs & Mamba SSM',
        overviewHint: 'Parallel Scan & Selective Gating',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} h_t = \bar{A}_t h_{t-1} + \bar{B}_t x_t, \quad y_t = C_t h_t \\[5pt] \bar{A}_t = \exp(\Delta_t A) \end{gathered}$$</div>
            <p>Continuous decay matrix $A$ and step size $\Delta_t$ discretize into transition $\bar{A}_t$ and input map $\bar{B}_t$, while readout $C_t$ projects linear state $h_t$ to output $y_t$.</p>
          </div>
          <ul class="point-list">
            <li><strong>Parallel training:</strong> removing the inner nonlinearity makes linear recurrences associative, enabling $\mathcal{O}(\log T)$ parallel prefix scans while keeping every weight trainable.</li>
            <li><strong>Selective Mamba:</strong> conditioning step size $\Delta_t$ (alongside $\bar{B}_t, C_t$) on input $x_t$ filters noise and latches salient tokens at $\mathcal{O}(1)$ inference cost, completing our architecture spectrum.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{ZOH and LTI Kernel: } & \bar{B}_t = (\Delta_t A)^{-1}(\bar{A}_t - I)\,\Delta_t B, \qquad y = K * x, \quad K_k = C \bar{A}^k \bar{B} \\[4pt] \text{Selective step: } & \Delta_t = \operatorname{softplus}\bigl(w_{\Delta}^{\top} x_t + b_{\Delta}\bigr) \end{aligned}$$</div>
              <p>In time-invariant SSMs (constant $\bar{A}, \bar{B}, C$), the output equals convolution $*$ with impulse kernel $K_k$ at lag $k$. In selective Mamba, learned $(w_{\Delta}, b_{\Delta})$ inside $\operatorname{softplus}(u) = \ln(1 + e^u)$ make small $\Delta_t \to 0$ yield $\bar{A}_t \to I$ (holding memory and ignoring $x_t$), while large $\Delta_t$ resets prior state and writes the new token cleanly.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\bar{A}_t, \bar{B}_t, A, B$`,
            short: 'Continuous & discrete SSM matrices',
            desc: R`Continuous-time state matrices $(A, B)$ discretized via zero-order hold over $\Delta_t$ into $(\bar{A}_t, \bar{B}_t)$.`
          },
          {
            sym: R`$C_t, y_t$`,
            short: 'SSM readout & output',
            desc: R`Output projection $C_t$ (input-selective in Mamba) mapping hidden state $h_t$ to sequence output $y_t$.`
          },
          {
            sym: R`$\Delta_t, w_{\Delta}, b_{\Delta}$`,
            short: 'Selective step & parameters',
            desc: R`Positive discretization interval $\Delta_t = \operatorname{softplus}(w_{\Delta}^{\top} x_t + b_{\Delta})$ acting as a continuous-time forget and write gate.`
          },
          {
            sym: R`$K, K_k, k$`,
            short: 'Global LTI kernel & lag',
            desc: R`Time-invariant impulse response $K_k = C\bar{A}^k\bar{B}$ at lag $k \ge 0$ enabling FFT convolution $y = K * x$.`
          },
          {
            sym: R`$\operatorname{softplus}$`,
            short: 'Smooth positive activation',
            desc: R`Smooth map $\ln(1 + e^u) \gt 0$ ensuring step size $\Delta_t$ remains strictly positive.`
          }
        ]
      },

      /* 18 · Part III: RNN family comparison */
      {
        id: 'rnn-compare',
        partId: 'part-3',
        layout: 'split',
        labId: 'rnn-compare',
        title: 'RNN family comparison',
        plainTitle: 'RNN family comparison',
        overviewHint: '8 Architectures Side by Side',
        contentHtml: R`
          <div class="eq-card">
            <div class="eq-math">$$\begin{gathered} \text{Inference: } \mathcal{O}(1)/\text{step} \\[5pt] \text{Train depth: } \mathcal{O}(T) \text{ vs. } \mathcal{O}(\log T) \end{gathered}$$</div>
            <p>Every causal recurrent model streams at $\mathcal{O}(1)$ cost per step, while parallel training depth over length $T$ drops from $\mathcal{O}(T)$ in nonlinear cells to $\mathcal{O}(\log T)$ in linear SSMs.</p>
          </div>
          <ul class="point-list">
            <li><strong>Match the structure:</strong> choose GRU or LSTM for compact 1D series, ConvLSTM or ConvGRU for 2D grids, and ESN for tiny fast dynamical fits.</li>
            <li><strong>Scale long horizons:</strong> selective linear SSMs (Mamba) unite $\mathcal{O}(\log T)$ parallel scan training with constant-memory streaming inference, closing our tour before canonical references.</li>
          </ul>
          <details class="math-drawer">
            <summary>Selection Rules of Thumb</summary>
            <div class="math-drawer-body">
              <p><strong>1D online control:</strong> GRU or LSTM. <strong>Offline sequence tagging:</strong> BiLSTM. <strong>2D PDE or radar forecasting:</strong> ConvGRU or PredRNN. <strong>Fast chaotic time-series:</strong> ESN. <strong>Ultra-long sequences ($T \gt 10^4$):</strong> Selective SSM / Mamba.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathcal{O}(1)$`,
            short: 'Constant step inference',
            desc: R`Fixed memory and compute per generated step because state size stays independent of total history length $T$.`
          },
          {
            sym: R`$\mathcal{O}(T)$`,
            short: 'Sequential training depth',
            desc: R`Linear step-by-step BPTT depth required when inner nonlinearities prevent associative parallel scans across horizon $T$.`
          },
          {
            sym: R`$\mathcal{O}(\log T)$`,
            short: 'Parallel scan depth',
            desc: R`Logarithmic parallel tree depth achieved by associative linear recurrences and state-space models across length $T$.`
          },
          {
            sym: R`$T$`,
            short: 'Sequence length',
            desc: R`Total number of time steps processed during training or streaming inference.`
          }
        ]
      },

      /* 19 · Synthesis: References (Closing) */
      {
        id: 'references',
        partId: 'synthesis',
        layout: 'closing',
        labId: null,
        title: 'References',
        plainTitle: 'References',
        lead: 'Seven landmark papers tracing recurrent neural networks from Elman cells to selective state spaces.',
        overviewHint: 'Canonical Literature',
        symbols: []
      }
    ],

    atlasGroups: [],

    allSymbols: [
      {
        sym: R`$x_t, h_t, \hat{y}_t$`,
        short: 'Input, state & prediction',
        desc: R`Sequence input $x_t$, recurrent hidden state $h_t$, and model prediction $\hat{y}_t$ produced by $(f_{\theta}, g_{\theta})$ at step $t$.`,
        part: 'The Problem'
      },
      {
        sym: R`$W_h, W_x, W_y$`,
        short: 'Shared RNN weights',
        desc: R`Recurrent, input, and readout matrices tied identically across all $T$ unrolled steps minimizing total loss $\mathcal{L}$.`,
        part: 'Part I · Core RNN'
      },
      {
        sym: R`$\rho(W_h), \|W_h\|_2$`,
        short: 'Spectral radius & norm',
        desc: R`Largest eigenvalue magnitude and singular value of $W_h$ governing vanishing or exploding BPTT gradients.`,
        part: 'Part I · Core RNN'
      },
      {
        sym: R`$\mathbf{g}, \tau, \eta$`,
        short: 'Gradient, clip norm & step size',
        desc: R`BPTT gradient rescaled when $\|\mathbf{g}\|_2 \gt \tau$ before updating parameters $\theta_n$ with learning rate $\eta$.`,
        part: 'Part I · Core RNN'
      },
      {
        sym: R`$c_t, f_t, i_t, o_t$`,
        short: 'LSTM state & gates',
        desc: R`Additive cell highway $c_t$ regulated by sigmoid forget $f_t$, input $i_t$, and output $o_t$ gates.`,
        part: 'Part II · Gated Cells'
      },
      {
        sym: R`$z_t, r_t, \tilde{h}_t$`,
        short: 'GRU gates & candidate',
        desc: R`Coupled update gate $z_t$, reset gate $r_t$, and candidate hidden state $\tilde{h}_t$ using $3/4\times$ LSTM parameters.`,
        part: 'Part II · Gated Cells'
      },
      {
        sym: R`$\overrightarrow{h}_t^{(\ell)}, \overleftarrow{h}_t^{(\ell)}$`,
        short: 'Bidirectional layer states',
        desc: R`Forward and backward passes concatenated at each layer $\ell = 1, \dots, L$ for full past and future context.`,
        part: 'Part II · Gated Cells'
      },
      {
        sym: R`$\alpha_{t,s}, e_{t,s}, c_t$`,
        short: 'Attention scores & context',
        desc: R`Softmax-normalized weights $\alpha_{t,s}$ from scores $e_{t,s}$ forming dynamic decoder context $c_t = \sum_s \alpha_{t,s} h_s^{\mathrm{enc}}$.`,
        part: 'Part III · Conv & Beyond'
      },
      {
        sym: R`$W * X_t, M_t^{\ell}$`,
        short: 'ConvLSTM & PredRNN memory',
        desc: R`2D spatial convolutions inside recurrent gates on $M \times N$ grids and PredRNN cross-layer zigzag memory $M_t^{\ell}$.`,
        part: 'Part III · Conv & Beyond'
      },
      {
        sym: R`$W_{\mathrm{res}}, W_{\mathrm{out}}, \alpha, \lambda$`,
        short: 'Reservoir & ridge readout',
        desc: R`Frozen sparse reservoir with leaking rate $\alpha$ paired with closed-form ridge readout $W_{\mathrm{out}}$ regularized by $\lambda$.`,
        part: 'Part III · Conv & Beyond'
      },
      {
        sym: R`$\bar{A}_t, \bar{B}_t, C_t, \Delta_t$`,
        short: 'Selective SSM operators',
        desc: R`Discretized linear state-space matrices parameterized by input-selective step size $\Delta_t$ and readout $C_t$ in Mamba.`,
        part: 'Part III · Conv & Beyond'
      }
    ],

    references: [
      {
        kind: 'Vanilla RNN',
        title: 'Finding Structure in Time',
        citation: 'J. L. Elman, Cognitive Science 14(2), 179-211 (1990).',
        url: 'https://doi.org/10.1016/0364-0213(90)90002-E',
        linkLabel: 'DOI'
      },
      {
        kind: 'LSTM',
        title: 'Long Short-Term Memory',
        citation: 'S. Hochreiter & J. Schmidhuber, Neural Computation 9(8), 1735-1780 (1997).',
        url: 'https://doi.org/10.1162/neco.1997.9.8.1735',
        linkLabel: 'DOI'
      },
      {
        kind: 'GRU & Seq2Seq',
        title: 'Learning Phrase Representations using RNN Encoder-Decoder for Statistical Machine Translation',
        citation: 'K. Cho, B. van Merrienboer, C. Gulcehre, D. Bahdanau, F. Bougares, H. Schwenk & Y. Bengio, EMNLP (2014).',
        url: 'https://arxiv.org/abs/1406.1078',
        linkLabel: 'arXiv'
      },
      {
        kind: 'Attention',
        title: 'Neural Machine Translation by Jointly Learning to Align and Translate',
        citation: 'D. Bahdanau, K. Cho & Y. Bengio, ICLR (2015).',
        url: 'https://arxiv.org/abs/1409.0473',
        linkLabel: 'arXiv'
      },
      {
        kind: 'ConvLSTM',
        title: 'Convolutional LSTM Network: A Machine Learning Approach for Precipitation Nowcasting',
        citation: 'X. Shi, Z. Chen, H. Wang, D.-Y. Yeung, W.-K. Wong & W.-C. Woo, NeurIPS (2015).',
        url: 'https://arxiv.org/abs/1506.04214',
        linkLabel: 'arXiv'
      },
      {
        kind: 'Reservoir Computing',
        title: 'The "Echo State" Approach to Analysing and Training Recurrent Neural Networks',
        citation: 'H. Jaeger, GMD Report 148, German National Research Center for Information Technology (2001).',
        url: null,
        linkLabel: null
      },
      {
        kind: 'Selective SSM',
        title: 'Mamba: Linear-Time Sequence Modeling with Selective State Spaces',
        citation: 'A. Gu & T. Dao, arXiv:2312.00752 (2023).',
        url: 'https://arxiv.org/abs/2312.00752',
        linkLabel: 'arXiv'
      }
    ]
  };
})();
