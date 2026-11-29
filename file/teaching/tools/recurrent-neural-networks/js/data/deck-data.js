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
          </div>
          <ul class="point-list">
            <li><strong>The obstacle:</strong> a single value $x_t$ can point upward or downward, so a memoryless MLP guesses the midpoint and misses the trend.</li>
            <li><strong>The remedy:</strong> a hidden state $h_{t-1}$ summarizes past inputs so the network knows where the sequence is heading.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$p(x_{1:T}) = \prod_{t=1}^{T} p\bigl(x_t \mid x_{1:t-1}\bigr) \approx \prod_{t=1}^{T} p\bigl(x_t \mid h_{t-1}\bigr)$$</div>
              <p>Compressing an arbitrary-length history $x_{1:t-1}$ into a fixed-size vector $h_{t-1}$ gives constant $O(1)$ update cost per step.</p>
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
            sym: R`$h_t$`,
            short: 'Hidden memory state',
            desc: R`Fixed-dimensional summary vector carrying sequence history from step $t$ to step $t+1$.`
          },
          {
            sym: R`$\hat{y}_t$`,
            short: 'Predicted output',
            desc: R`Model prediction at step $t$, conditioned on both current input $x_t$ and stored state $h_{t-1}$.`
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
        lead: 'Four stages built to solve sequence memory, gradient stability, spatial grids, and fast long-context scaling.',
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
          </div>
          <ul class="point-list">
            <li><strong>Two inputs:</strong> each step blends the previous memory $W_h h_{t-1}$ with the new observation $W_x x_t$.</li>
            <li><strong>Bounded state:</strong> $\tanh$ keeps activations inside $(-1, 1)$, while the size of $W_h$ sets decay, oscillation, or latching.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\hat{y}_t = W_y h_t + b_y, \qquad h_0 = \mathbf{0}$$</div>
              <p>Small $|W_h| \lt 1$ forgets impulses smoothly. Negative $W_h$ flips sign each step, and $|W_h| \gt 1$ pushes $h_t$ toward the saturated tails $\pm 1$.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$W_h$`,
            short: 'Recurrent weight matrix',
            desc: R`Square matrix mapping the previous hidden state $h_{t-1}$ into the next step's pre-activation.`
          },
          {
            sym: R`$W_x$`,
            short: 'Input projection matrix',
            desc: R`Weight matrix projecting the incoming observation $x_t$ into the hidden state space.`
          },
          {
            sym: R`$\tanh$`,
            short: 'Hyperbolic tangent',
            desc: R`Smooth zero-centered activation mapping $\mathbb{R} \to (-1, 1)$ with maximum slope $1$ at zero.`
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
          </div>
          <ul class="point-list">
            <li><strong>Weight tying:</strong> unrolling turns one feedback loop into a $T$-layer graph that reuses the exact same $(W_h, W_x, W_y)$ at every step.</li>
            <li><strong>Any length:</strong> parameter count stays independent of horizon $T$, so one trained cell handles short and long sequences alike.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$P_{\text{RNN}} = d_h^2 + d_h d_x + d_y d_h + d_h + d_y$$</div>
              <p>During Backpropagation Through Time (BPTT), gradients from all $T$ copies sum into one shared update for $W_h$.</p>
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
            sym: R`$\mathcal{L}$`,
            short: 'Total sequence loss',
            desc: R`Sum of per-step prediction losses $\ell(\hat{y}_t, y_t)$ across the unrolled graph.`
          },
          {
            sym: R`$W_y$`,
            short: 'Readout weight matrix',
            desc: R`Shared output matrix mapping hidden state $h_t$ to prediction $\hat{y}_t$ at every time step.`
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
          </div>
          <ul class="point-list">
            <li><strong>Exponential decay:</strong> multiplying $(T - k)$ Jacobians shrinks the gradient like $\rho(W_h)^{T-k}$ when $\rho(W_h) \lt 1$, erasing distant cues.</li>
            <li><strong>Exponential blowup:</strong> raising $\rho(W_h) \gt 1$ amplifies gradients across long horizons until training diverges.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\left\|\frac{\partial h_T}{\partial h_k}\right\|_2 \le \bigl(\gamma\,\|W_h\|_2\bigr)^{T-k}, \qquad \gamma = \max_j |1 - h_j^2| \le 1$$</div>
              <p>Because $\tanh'(z) = 1 - \tanh^2(z) \le 1$, any saturated unit shrinks the backward signal even further toward zero.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\rho(W_h)$`,
            short: 'Spectral radius',
            desc: R`Largest eigenvalue magnitude $\max_i |\lambda_i(W_h)|$ governing long-range gradient growth or decay.`
          },
          {
            sym: R`$\frac{\partial h_T}{\partial h_k}$`,
            short: 'State Jacobian',
            desc: R`Sensitivity of step-$T$ hidden state to an earlier step-$k$ state across $(T-k)$ steps.`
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
          </div>
          <ul class="point-list">
            <li><strong>Cliff walls:</strong> repeated matrix powers create sudden steep walls in the loss surface that launch unclipped steps far off course.</li>
            <li><strong>Direction intact:</strong> global norm clipping caps step length at $\tau$ while preserving the exact descent direction.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\theta_{n+1} = \theta_n - \eta\,\hat{\mathbf{g}}_n, \qquad \|\hat{\mathbf{g}}_n\|_2 \le \tau$$</div>
              <p>Norm clipping cures exploding gradients reliably. Curing vanishing gradients still requires a new cell architecture with an additive memory path.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\mathbf{g}$`,
            short: 'Parameter gradient',
            desc: R`Concatenated gradient vector $\nabla_{\theta}\mathcal{L}$ computed by BPTT over a batch.`
          },
          {
            sym: R`$\tau$`,
            short: 'Clip threshold',
            desc: R`Maximum allowed Euclidean norm $\|\mathbf{g}\|_2$ before uniform rescaling is applied.`
          },
          {
            sym: R`$\eta$`,
            short: 'Learning rate',
            desc: R`Optimizer step size multiplying the clipped gradient vector during parameter updates.`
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
            <div class="eq-math">$$\begin{gathered} c_t = f_t \odot c_{t-1} + i_t \odot \tilde{c}_t \\[5pt] \frac{\partial c_t}{\partial c_{t-1}} \approx f_t \end{gathered}$$</div>
          </div>
          <ul class="point-list">
            <li><strong>Memory highway:</strong> the cell state $c_t$ updates by elementwise addition, avoiding repeated matrix multiplications and $\tanh$ squashing.</li>
            <li><strong>Open gate:</strong> setting $f_t \approx 1$ carries both stored memory and gradients cleanly across $40+$ steps.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$f_t = \sigma\bigl(W_f [h_{t-1}, x_t] + b_f\bigr), \qquad \frac{\partial c_T}{\partial c_k} \approx \prod_{j=k+1}^{T} f_j$$</div>
              <p>Initializing the forget bias $b_f \gt 0$ (for example $b_f = 1$) starts training with open gates so long-range dependencies flow from epoch one.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$c_t$`,
            short: 'LSTM cell state',
            desc: R`Internal additive memory conveyor carrying long-range context across time steps.`
          },
          {
            sym: R`$f_t$`,
            short: 'Forget gate',
            desc: R`Sigmoid mask in $(0, 1)$ controlling how much of $c_{t-1}$ stays on the memory highway.`
          },
          {
            sym: R`$\odot$`,
            short: 'Elementwise product',
            desc: R`Hadamard product multiplying two vectors component by component.`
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
          </div>
          <ul class="point-list">
            <li><strong>Selective writing:</strong> the input gate $i_t$ decides when to admit candidate content $\tilde{c}_t$ onto the cell highway.</li>
            <li><strong>Protected reading:</strong> the output gate $o_t$ exposes only the needed slice of $\tanh(c_t)$ to $h_t$, keeping long-term memory shielded.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$P_{\text{LSTM}} = 4\,d_h\,(d_h + d_x + 1)$$</div>
              <p>All four linear projections stack into a single matrix multiply of width $4 d_h$, improving GPU throughput.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$i_t$`,
            short: 'Input gate',
            desc: R`Sigmoid write valve in $(0, 1)$ scaling how much candidate memory $\tilde{c}_t$ enters $c_t$.`
          },
          {
            sym: R`$\tilde{c}_t$`,
            short: 'Candidate memory',
            desc: R`Proposed cell update produced by $\tanh$ from the current input $x_t$ and hidden state $h_{t-1}$.`
          },
          {
            sym: R`$o_t$`,
            short: 'Output gate',
            desc: R`Sigmoid read valve filtering $\tanh(c_t)$ into the externally visible hidden state $h_t$.`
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
          </div>
          <ul class="point-list">
            <li><strong>Coupled update:</strong> one gate $z_t$ balances keeping $h_{t-1}$ and writing $\tilde{h}_t$, merging cell and hidden state into one vector.</li>
            <li><strong>Leaner cell:</strong> using $3$ gate blocks cuts parameter count to $3/4\times$ of an equal-width LSTM with matched memory horizon.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$z_t = \sigma(W_z [h_{t-1}, x_t]), \qquad r_t = \sigma(W_r [h_{t-1}, x_t]), \qquad P_{\text{GRU}} = 3\,d_h(d_h + d_x + 1)$$</div>
              <p>When $r_t \to 0$, the candidate $\tilde{h}_t$ drops old history and acts like reading the very first token of a new segment.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$z_t$`,
            short: 'GRU update gate',
            desc: R`Interpolation gate in $(0, 1)$ tying forget weight $(1 - z_t)$ directly to write weight $z_t$.`
          },
          {
            sym: R`$r_t$`,
            short: 'GRU reset gate',
            desc: R`Gate modulating how much of $h_{t-1}$ contributes when forming the new candidate $\tilde{h}_t$.`
          },
          {
            sym: R`$\tilde{h}_t$`,
            short: 'GRU candidate state',
            desc: R`Proposed hidden state computed from $x_t$ and the reset-masked prior state $r_t \odot h_{t-1}$.`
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
          </div>
          <ul class="point-list">
            <li><strong>Two directions:</strong> concatenating a forward pass $\overrightarrow{h}_t$ with a backward pass $\overleftarrow{h}_t$ gives every token full past and future context.</li>
            <li><strong>Stacked hierarchy:</strong> feeding layer $\ell - 1$ outputs into layer $\ell$ builds multi-scale features from local patterns to global structure.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\overrightarrow{h}_t^{(\ell)} = \mathrm{Cell}_{\rightarrow}\bigl(h_t^{(\ell-1)}, \overrightarrow{h}_{t-1}^{(\ell)}\bigr), \qquad \overleftarrow{h}_t^{(\ell)} = \mathrm{Cell}_{\leftarrow}\bigl(h_t^{(\ell-1)}, \overleftarrow{h}_{t+1}^{(\ell)}\bigr)$$</div>
              <p>Bidirectional layers fit offline encoding tasks (tagging, translation encoders, audio analysis) where the entire sequence is available upfront.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\overrightarrow{h}_t, \overleftarrow{h}_t$`,
            short: 'Forward & backward states',
            desc: R`Hidden representations sweeping left-to-right from step $1$ and right-to-left from step $T$.`
          },
          {
            sym: R`$L$`,
            short: 'Stack depth',
            desc: R`Number of recurrent layers stacked vertically to extract hierarchical temporal features.`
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
          </div>
          <ul class="point-list">
            <li><strong>Flexible lengths:</strong> an encoder reads $S$ source steps into one summary vector $c$, and a decoder rolls out $T$ target steps.</li>
            <li><strong>The bottleneck:</strong> cramming an entire long sequence into one fixed vector $c \in \mathbb{R}^d$ causes accuracy to fall sharply as $S$ grows.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$p(y_{1:T} \mid x_{1:S}) = \prod_{t=1}^{T} p\bigl(y_t \mid y_{1:t-1}, c\bigr)$$</div>
              <p>Reversing the source order places early input tokens closer to the start of decoding, reducing initial path length while leaving long-sequence compression unresolved.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$c$`,
            short: 'Context bottleneck',
            desc: R`Final encoder hidden state $h_S^{\mathrm{enc}}$ handed to the decoder as the sole source summary.`
          },
          {
            sym: R`$s_t$`,
            short: 'Decoder state',
            desc: R`Autoregressive hidden state generating target token $y_t$ one step at a time.`
          },
          {
            sym: R`$S$`,
            short: 'Source length',
            desc: R`Number of input tokens or frames consumed by the encoder before decoding begins.`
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
          </div>
          <ul class="point-list">
            <li><strong>Breaking the bottleneck:</strong> at every step $t$, the decoder computes a custom weighted sum $c_t$ over all encoder states $h_1^{\mathrm{enc}}, \dots, h_S^{\mathrm{enc}}$.</li>
            <li><strong>Direct shortcuts:</strong> alignment weights $\alpha_{t,s}$ give gradients a single-hop link from decoder step $t$ back to source position $s$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{Bahdanau (additive): } & e_{t,s} = v^{\top} \tanh\bigl(W_q s_{t-1} + W_k h_s^{\mathrm{enc}}\bigr) \\[4pt] \text{Luong (dot): } & e_{t,s} = s_t^{\top} W_a h_s^{\mathrm{enc}} \end{aligned}$$</div>
              <p>Replacing the recurrent backbone with self-attention across all pairs directly led to the Transformer architecture.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\alpha_{t,s}$`,
            short: 'Attention weight',
            desc: R`Normalized probability weight placing decoder focus at step $t$ onto encoder position $s$.`
          },
          {
            sym: R`$e_{t,s}$`,
            short: 'Alignment score',
            desc: R`Unnormalized compatibility score between decoder query state and encoder state $h_s^{\mathrm{enc}}$.`
          },
          {
            sym: R`$c_t$`,
            short: 'Dynamic context vector',
            desc: R`Step-specific weighted average of encoder states formed fresh for each decoder step $t$.`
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
          </div>
          <ul class="point-list">
            <li><strong>2D tensor states:</strong> replacing dense products with spatial convolutions ($*$) keeps images, radar maps, and PDE fields on their native grid.</li>
            <li><strong>Local propagation:</strong> a $k \times k$ kernel lets each cell read neighboring grid motion at every step, tracking travelling waves cleanly.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$X_t, H_t, C_t \in \mathbb{R}^{C \times H \times W}, \qquad W_{xi}, W_{hi} \in \mathbb{R}^{C_{\text{out}} \times C_{\text{in}} \times k \times k}$$</div>
              <p>Flattening a $64 \times 64$ grid into a standard LSTM needs millions of weights and discards 2D locality. A $3 \times 3$ ConvLSTM shares tiny kernels across every grid point.</p>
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
            short: '3D spatiotemporal tensors',
            desc: R`Channel-by-height-by-width tensors preserving 2D grid geometry through time.`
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
          </div>
          <ul class="point-list">
            <li><strong>ConvGRU efficiency:</strong> drops one spatial gate tensor and separate $C_t$, cutting convolutional memory and compute by $25\%$.</li>
            <li><strong>PredRNN zigzag:</strong> threads a dedicated spatiotemporal memory $M_t^{\ell}$ up through every layer and back into layer $1$ at $t + 1$.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$H_t^{\ell} = O_t^{\ell} \odot \tanh\!\Bigl(W_{1\times 1} * \bigl[C_t^{\ell},\; M_t^{\ell}\bigr]\Bigr)$$</div>
              <p>In stacked ConvLSTM, layer memories $C_t^{\ell}$ stay isolated horizontally. PredRNN couples fine bottom-layer detail directly with top-layer motion dynamics.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$Z_t^{\ell}$`,
            short: 'ConvGRU update map',
            desc: R`Pixelwise spatial update gate tensor blending previous grid state $H_{t-1}^{\ell}$ with candidate $\tilde{H}_t^{\ell}$.`
          },
          {
            sym: R`$M_t^{\ell}$`,
            short: 'PredRNN zigzag memory',
            desc: R`Cross-layer spatiotemporal memory state flowing vertically across depth and diagonally into the next time step.`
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
          </div>
          <ul class="point-list">
            <li><strong>Zero BPTT:</strong> random sparse weights $W_{\mathrm{res}}$ stay frozen; training solves a single convex ridge regression for $W_{\mathrm{out}}$.</li>
            <li><strong>Echo state property:</strong> scaling $\rho(W_{\mathrm{res}}) \lt 1$ ensures initial conditions fade out cleanly while rich nonlinear echoes persist.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\hat{y}_t = W_{\mathrm{out}} h_t, \qquad \rho(W_{\mathrm{res}}) \approx 0.85 \text{ to } 0.98$$</div>
              <p>Near the edge of stability ($\rho \to 1^-$), reservoir memory capacity peaks. Pushing $\rho \gt 1$ triggers self-sustained chaotic drift that ruins generalization.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$W_{\mathrm{res}}$`,
            short: 'Fixed reservoir matrix',
            desc: R`Sparse random recurrent matrix scaled to spectral radius $\rho$ and left untrained.`
          },
          {
            sym: R`$\alpha$`,
            short: 'Leaking rate',
            desc: R`Update speed in $(0, 1]$ balancing smooth low-pass state persistence against rapid response.`
          },
          {
            sym: R`$W_{\mathrm{out}}$`,
            short: 'Linear readout weights',
            desc: R`Only trained parameter matrix, solved in closed form via Tikhonov ridge regularization $\lambda$.`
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
          </div>
          <ul class="point-list">
            <li><strong>Parallel training:</strong> removing the inner nonlinearity makes linear recurrences associative, enabling $O(\log T)$ parallel prefix scans and convolutions.</li>
            <li><strong>Selective Mamba:</strong> making step size $\Delta_t(x_t)$ input-dependent lets the state compress noise and latch important tokens while keeping $O(1)$ inference.</li>
          </ul>
          <details class="math-drawer">
            <summary>Derivation &amp; Details</summary>
            <div class="math-drawer-body">
              <div class="eq-math">$$\begin{aligned} \text{LTI Kernel: } & y = K * x, \qquad K_k = C \bar{A}^k \bar{B} \\[4pt] \text{Selective step: } & \Delta_t = \operatorname{softplus}\bigl(w_{\Delta}^{\top} x_t + b_{\Delta}\bigr) \end{aligned}$$</div>
              <p>Small $\Delta_t \to 0$ yields $\bar{A}_t \to I$ (hold memory, ignore $x_t$); large $\Delta_t$ resets old state and writes the new token cleanly.</p>
            </div>
          </details>
        `,
        symbols: [
          {
            sym: R`$\bar{A}_t, \bar{B}_t$`,
            short: 'Discretized SSM matrices',
            desc: R`Zero-order hold discrete transition $\exp(\Delta_t A)$ and input projection derived from step size $\Delta_t$.`
          },
          {
            sym: R`$\Delta_t$`,
            short: 'Selective time step',
            desc: R`Input-conditioned discretization interval acting as a continuous-time forget and write gate.`
          },
          {
            sym: R`$K$`,
            short: 'Global SSM kernel',
            desc: R`Impulse response vector $(C\bar{B}, C\bar{A}\bar{B}, \dots)$ enabling FFT convolution in time-invariant SSMs.`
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
          </div>
          <ul class="point-list">
            <li><strong>Match the physics:</strong> use GRU or LSTM for compact 1D series, ConvLSTM or ConvGRU for 2D grids, and ESN for tiny fast dynamical fits.</li>
            <li><strong>Scale long horizons:</strong> selective linear SSMs (Mamba) combine parallel scan training with constant-memory streaming inference.</li>
          </ul>
          <details class="math-drawer">
            <summary>Selection Rules of Thumb</summary>
            <div class="math-drawer-body">
              <p><strong>1D online control:</strong> GRU or LSTM. <strong>Offline sequence tagging:</strong> BiLSTM. <strong>2D PDE / radar forecasting:</strong> ConvGRU or PredRNN. <strong>Fast chaotic time-series:</strong> ESN. <strong>Ultra-long sequences ($T \gt 10^4$):</strong> Selective SSM / Mamba.</p>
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
            sym: R`$\mathcal{O}(\log T)$`,
            short: 'Parallel scan depth',
            desc: R`Parallel tree depth achievable by associative linear recurrences and state-space models during training.`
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
        desc: R`Sequence input $x_t$, recurrent hidden state $h_t$, and model prediction $\hat{y}_t$ at step $t$.`,
        part: 'The Problem'
      },
      {
        sym: R`$W_h, W_x, W_y$`,
        short: 'Shared RNN weights',
        desc: R`Recurrent, input, and readout matrices tied identically across all $T$ unrolled steps.`,
        part: 'Part I · Core RNN'
      },
      {
        sym: R`$\rho(W_h)$`,
        short: 'Spectral radius',
        desc: R`Largest eigenvalue magnitude of $W_h$ controlling vanishing ($\rho \lt 1$) or exploding ($\rho \gt 1$) BPTT gradients.`,
        part: 'Part I · Core RNN'
      },
      {
        sym: R`$\mathbf{g}, \tau$`,
        short: 'Gradient & clip norm',
        desc: R`BPTT gradient vector rescaled when $\|\mathbf{g}\|_2 \gt \tau$ to prevent cliff-wall divergence.`,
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
        sym: R`$\overrightarrow{h}_t, \overleftarrow{h}_t$`,
        short: 'Bidirectional states',
        desc: R`Forward and backward hidden passes concatenated to provide full past and future sequence context.`,
        part: 'Part II · Gated Cells'
      },
      {
        sym: R`$\alpha_{t,s}, c_t$`,
        short: 'Attention weights & context',
        desc: R`Normalized alignment weights $\alpha_{t,s}$ forming dynamic decoder context $c_t = \sum_s \alpha_{t,s} h_s^{\mathrm{enc}}$.`,
        part: 'Part III · Conv & Beyond'
      },
      {
        sym: R`$W * X_t, M_t^{\ell}$`,
        short: 'ConvLSTM & PredRNN memory',
        desc: R`2D spatial convolutions inside recurrent gates and PredRNN cross-layer zigzag memory $M_t^{\ell}$.`,
        part: 'Part III · Conv & Beyond'
      },
      {
        sym: R`$W_{\mathrm{res}}, W_{\mathrm{out}}$`,
        short: 'Reservoir & ridge readout',
        desc: R`Frozen sparse random reservoir with $\rho \lt 1$ paired with closed-form linear readout $W_{\mathrm{out}}$.`,
        part: 'Part III · Conv & Beyond'
      },
      {
        sym: R`$\bar{A}_t, \bar{B}_t, \Delta_t$`,
        short: 'Selective SSM operators',
        desc: R`Discretized linear state-space matrices parameterized by input-selective step size $\Delta_t$ in Mamba.`,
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
