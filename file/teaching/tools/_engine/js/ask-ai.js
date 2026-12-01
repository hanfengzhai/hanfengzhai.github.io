/* ==========================================================================
   Shared Slide Assistant ("Ask AI")
   Domain-agnostic deck-wide retrieval, live Wikipedia/Crossref references,
   optional Chrome Built-in AI / BYOK LLM, and 1-click Google AI / ChatGPT /
   Claude / Perplexity / Gemini context handoff.
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'slide_ask_ai_prefs_v2';
  const LEGACY_STORAGE_KEY = 'slide_ask_ai_prefs_v1';
  const DEFAULT_MODEL_ID = 'google';

  const MODEL_CATALOG = [
    {
      id: 'google',
      label: 'Google AI',
      selectLabel: 'Google AI',
      handoff: true,
      apiKeyId: null,
      buildUrl: function (ctx) {
        return 'https://www.google.com/search?udm=50&q=' + encodeURIComponent(ctx.googleQ);
      }
    },
    {
      id: 'gemini',
      label: 'Gemini',
      selectLabel: 'Gemini',
      handoff: true,
      copyPrompt: true,
      apiKeyId: 'gemini',
      buildUrl: function () {
        return 'https://gemini.google.com/app';
      }
    },
    {
      id: 'chatgpt',
      label: 'ChatGPT',
      selectLabel: 'ChatGPT',
      handoff: true,
      apiKeyId: 'openai',
      buildUrl: function (ctx) {
        return 'https://chatgpt.com/?q=' + encodeURIComponent(ctx.shortPrompt);
      }
    },
    {
      id: 'claude',
      label: 'Claude',
      selectLabel: 'Claude',
      handoff: true,
      apiKeyId: null,
      buildUrl: function (ctx) {
        return 'https://claude.ai/new?q=' + encodeURIComponent(ctx.shortPrompt);
      }
    },
    {
      id: 'perplexity',
      label: 'Perplexity',
      selectLabel: 'Perplexity',
      handoff: true,
      apiKeyId: null,
      buildUrl: function (ctx) {
        return 'https://www.perplexity.ai/search?q=' + encodeURIComponent(ctx.shortPrompt);
      }
    },
    {
      id: 'browser',
      label: 'Browser AI',
      selectLabel: 'Browser AI',
      handoff: false,
      apiKeyId: null
    },
    {
      id: 'openrouter',
      label: 'OpenRouter',
      selectLabel: 'OpenRouter',
      handoff: false,
      apiKeyId: 'openrouter'
    }
  ];

  const API_PROVIDER_MODEL_MAP = {
    gemini: 'gemini',
    openai: 'chatgpt',
    openrouter: 'openrouter'
  };

  function getModelDef(id) {
    for (let i = 0; i < MODEL_CATALOG.length; i++) {
      if (MODEL_CATALOG[i].id === id) return MODEL_CATALOG[i];
    }
    return MODEL_CATALOG[0];
  }
  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'what', 'why', 'how', 'when', 'where', 'which', 'who', 'whom', 'whose',
    'do', 'does', 'did', 'can', 'could', 'would', 'should', 'will', 'shall',
    'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'about',
    'into', 'through', 'between', 'under', 'over', 'and', 'or', 'but', 'if',
    'then', 'so', 'than', 'that', 'this', 'these', 'those', 'it', 'its',
    'they', 'them', 'their', 'we', 'our', 'you', 'your', 'me', 'my',
    'mean', 'means', 'meaning', 'define', 'definition', 'explain', 'tell',
    'give', 'show', 'simply', 'simple', 'plain', 'english', 'brief', 'short',
    'slide', 'slides', 'deck', 'here', 'topic', 'concept', 'term', 'used',
    'use', 'using', 'work', 'works', 'doesnt', 'dont', 'please', 'more'
  ]);

  const LATEX_MAP = {
    alpha: 'alpha', beta: 'beta', gamma: 'gamma', delta: 'delta',
    epsilon: 'epsilon', varepsilon: 'epsilon', zeta: 'zeta', eta: 'eta',
    theta: 'theta', vartheta: 'theta', iota: 'iota', kappa: 'kappa',
    lambda: 'lambda', mu: 'mu', nu: 'nu', xi: 'xi', pi: 'pi', rho: 'rho',
    sigma: 'sigma', tau: 'tau', upsilon: 'upsilon', phi: 'phi', varphi: 'phi',
    chi: 'chi', psi: 'psi', omega: 'omega', Gamma: 'Gamma', Delta: 'Delta',
    Theta: 'Theta', Lambda: 'Lambda', Xi: 'Xi', Pi: 'Pi', Sigma: 'Sigma',
    Phi: 'Phi', Psi: 'Psi', Omega: 'Omega', nabla: 'nabla gradient',
    partial: 'partial derivative', infty: 'infinity', cdot: 'dot', times: 'times',
    otimes: 'tensor product', approx: 'approx', le: 'le', ge: 'ge', to: 'to',
    sum: 'sum', int: 'integral', oint: 'contour integral'
  };

  const state = {
    isOpen: false,
    settingsOpen: false,
    index: null,
    indexDeckRef: null,
    chromeAiAvailable: false,
    prefs: {
      model: DEFAULT_MODEL_ID,
      apiProvider: 'gemini',
      apiKeys: { gemini: '', openai: '', openrouter: '' }
    },
    lastSlideIdx: -1
  };

  function fetchWithTimeout(url, options, timeoutMs) {
    const ms = timeoutMs || 5000;
    if (typeof AbortController !== 'function') {
      return withTimeout(fetch(url, options || {}), ms);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(function () { ctrl.abort(); }, ms);
    const opts = Object.assign({}, options || {}, { signal: ctrl.signal });
    return fetch(url, opts).finally(function () {
      clearTimeout(timer);
    });
  }

  function withTimeout(promise, timeoutMs) {
    return new Promise(function (resolve, reject) {
      let settled = false;
      const timer = setTimeout(function () {
        if (!settled) {
          settled = true;
          reject(new Error('timeout'));
        }
      }, timeoutMs);
      Promise.resolve(promise).then(function (val) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(val);
        }
      }, function (err) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(err);
        }
      });
    });
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function decodeEntities(str) {
    return String(str || '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/&times;/g, '×')
      .replace(/&alpha;/g, 'α')
      .replace(/&beta;/g, 'β')
      .replace(/&gamma;/g, 'γ')
      .replace(/&sigma;/g, 'σ')
      .replace(/&tau;/g, 'τ')
      .replace(/&lambda;/g, 'λ')
      .replace(/&mu;/g, 'μ')
      .replace(/&kappa;/g, 'κ');
  }

  function stripTags(html) {
    return decodeEntities(String(html || '').replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
  }

  const GREEK_UNICODE = {
    'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta', 'ε': 'epsilon',
    'ϵ': 'epsilon', 'ζ': 'zeta', 'η': 'eta', 'θ': 'theta', 'ι': 'iota',
    'κ': 'kappa', 'λ': 'lambda', 'μ': 'mu', 'ν': 'nu', 'ξ': 'xi',
    'π': 'pi', 'ρ': 'rho', 'σ': 'sigma', 'τ': 'tau', 'υ': 'upsilon',
    'φ': 'phi', 'ϕ': 'phi', 'χ': 'chi', 'ψ': 'psi', 'ω': 'omega',
    'Γ': 'gamma', 'Δ': 'delta', 'Θ': 'theta', 'Λ': 'lambda', 'Ξ': 'xi',
    'Π': 'pi', 'Σ': 'sigma', 'Φ': 'phi', 'Ψ': 'psi', 'Ω': 'omega',
    '∇': 'nabla', '∂': 'partial'
  };

  function foldDiacritics(str) {
    let s = String(str || '');
    if (typeof s.normalize === 'function') {
      s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    return s.replace(/[α-ωΑ-Ωϵϕ∇∂]/g, function (ch) {
      return GREEK_UNICODE[ch] ? ' ' + GREEK_UNICODE[ch] + ' ' : ch;
    });
  }

  function latexToPlain(str) {
    let s = String(str || '');
    s = s.replace(/\$\$?/g, ' ').replace(/\\\[|\\\]|\\\(|\\\)/g, ' ');
    s = s.replace(/\\(?:mathbf|boldsymbol|mathrm|mathcal|mathbb|text|operatorname|hat|bar|tilde|dot|vec|overline|underline)\{([^}]*)\}/g, ' $1 ');
    s = s.replace(/\\([A-Za-z]+)/g, function (_, cmd) {
      return ' ' + (LATEX_MAP[cmd] || cmd) + ' ';
    });
    s = foldDiacritics(s);
    s = s.replace(/[{}_^\\]/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }

  function compactSymbolForms(raw) {
    let s = String(raw || '').trim();
    s = s.replace(/\$\$?/g, '').replace(/\\\[|\\\]|\\\(|\\\)/g, '');
    s = s.replace(/\\(?:mathbf|boldsymbol|mathrm|mathcal|mathbb|text|operatorname|hat|bar|tilde|dot|vec|overline|underline)\{([^}]*)\}/g, '$1');
    s = s.replace(/\\([A-Za-z]+)/g, function (_, cmd) {
      return LATEX_MAP[cmd] ? LATEX_MAP[cmd].split(' ')[0] : cmd;
    });
    s = foldDiacritics(s).toLowerCase();
    s = s.replace(/[{}()\[\]\s\\]+/g, '');
    const scriptForm = s.replace(/[^a-z0-9^_+-]/g, '');
    const alnumForm = scriptForm.replace(/[^a-z0-9]/g, '');
    return { script: scriptForm, alnum: alnumForm };
  }

  function extractSubSymbolKeys(symRaw) {
    const clean = String(symRaw || '').replace(/\$\$?/g, '');
    const chunks = clean.split(/[,;]|\\quad|\\qquad|\s+and\s+/i);
    const scripts = new Set();
    const alnums = new Set();
    const full = compactSymbolForms(clean);
    if (full.script) scripts.add(full.script);
    if (full.alnum) alnums.add(full.alnum);
    chunks.forEach(function (ch) {
      const f = compactSymbolForms(ch);
      if (f.script) scripts.add(f.script);
      if (f.alnum) alnums.add(f.alnum);
      if (ch.indexOf('=') !== -1) {
        ch.split('=').forEach(function (side) {
          const sf = compactSymbolForms(side);
          if (sf.script) scripts.add(sf.script);
          if (sf.alnum) alnums.add(sf.alnum);
        });
      }
    });
    return {
      scripts: Array.from(scripts),
      alnums: Array.from(alnums)
    };
  }

  function tokenize(str) {
    const plain = latexToPlain(stripTags(str)).toLowerCase();
    const raw = plain.match(/[a-z0-9][a-z0-9\-'+]*/g) || [];
    return raw.filter(function (w) {
      return w.length >= 2 && !STOP_WORDS.has(w);
    });
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function getHost() {
    if (window.__DECK_AI_HOST__ && typeof window.__DECK_AI_HOST__.getDeck === 'function') {
      return window.__DECK_AI_HOST__;
    }
    return null;
  }

  function getCurrentSlideIndex() {
    const host = getHost();
    if (host && typeof host.getCurrentIndex === 'function') {
      return host.getCurrentIndex();
    }
    const counter = document.getElementById('slide-counter');
    if (counter) {
      const m = counter.textContent.match(/(\d+)/);
      if (m) return Math.max(0, parseInt(m[1], 10) - 1);
    }
    return 0;
  }

  function goToSlide(idx) {
    const host = getHost();
    if (host && typeof host.goToSlide === 'function') {
      host.goToSlide(idx);
      return;
    }
    window.location.hash = '#' + (idx + 1);
  }

  function renderMath(el) {
    if (!el) return;
    const host = getHost();
    if (host && typeof host.renderMath === 'function') {
      try {
        host.renderMath(el);
        return;
      } catch (e) {}
    }
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '\\[', right: '\\]', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false }
          ],
          throwOnError: false,
          strict: false
        });
      } catch (e) {}
    }
  }

  function buildDeckIndex() {
    const host = getHost();
    const deck = host ? host.getDeck() : null;
    if (!deck || !Array.isArray(deck.slides)) return null;
    if (state.index && state.indexDeckRef === deck) return state.index;

    const meta = deck.meta || {};
    const parts = deck.parts || {};
    const rawTitle = stripTags(meta.title || (deck.slides[0] && deck.slides[0].title) || document.title || '');
    const deckTitle = rawTitle.replace(/\s*[|·].*$/, '').trim() || 'Interactive Slides';

    const slides = deck.slides.map(function (s, idx) {
      const html = String(s.contentHtml || '');
      const drawers = [];
      const htmlNoDrawer = html.replace(/<details\b[^>]*class="[^"]*math-drawer[^"]*"[^>]*>([\s\S]*?)<\/details>/gi, function (_, body) {
        const cleanBody = body.replace(/<summary[\s\S]*?<\/summary>/i, ' ');
        const txt = stripTags(cleanBody);
        if (txt) drawers.push(txt);
        return ' ';
      });

      const equations = [];
      const eqRe = /\$\$([\s\S]*?)\$\$|\\\[([\s\S]*?)\\\]/g;
      let mEq;
      while ((mEq = eqRe.exec(htmlNoDrawer)) !== null) {
        const expr = (mEq[1] || mEq[2] || '').trim();
        if (expr && equations.length < 2) equations.push(expr);
      }

      const takeaways = [];
      const takeMatches = htmlNoDrawer.match(/<(?:p\b[^>]*class="[^"]*slide-takeaway[^"]*"|li\b|p\b[^>]*class="[^"]*bento-card-body[^"]*"|p\b[^>]*class="[^"]*compare-card-body[^"]*")[^>]*>[\s\S]*?<\/(?:p|li)>/gi) || [];
      takeMatches.forEach(function (blk) {
        const clean = decodeEntities(blk.replace(/<(?!\/?strong\b|\/?em\b|\/?code\b)[^>]+>/gi, ' '))
          .replace(/\s+/g, ' ')
          .trim();
        if (clean && clean.length > 8) takeaways.push(clean);
      });

      const titlePlain = stripTags(s.plainTitle || s.title || '');
      const leadPlain = stripTags(s.lead || '');
      const partInfo = parts[s.partId] || {};
      const partLabel = stripTags(partInfo.label || s.partLabel || '');

      const symbols = (s.symbols || []).map(function (symObj) {
        const symRaw = String(symObj.sym || '');
        const symPlain = latexToPlain(symRaw);
        const shortTxt = stripTags(symObj.short || '');
        const descTxt = stripTags(symObj.desc || '');
        const keys = extractSubSymbolKeys(symRaw);
        return {
          sym: symRaw,
          symPlain: symPlain,
          short: shortTxt,
          desc: descTxt,
          scriptKeys: keys.scripts,
          alnumKeys: keys.alnums,
          tokens: tokenize(symPlain + ' ' + shortTxt + ' ' + descTxt)
        };
      });

      const titleTokens = tokenize(titlePlain + ' ' + partLabel);
      const bodyTokens = tokenize(leadPlain + ' ' + takeaways.join(' ') + ' ' + drawers.join(' '));
      const symbolTokens = [];
      symbols.forEach(function (sy) {
        sy.tokens.forEach(function (t) { symbolTokens.push(t); });
      });

      return {
        index: idx,
        number: pad2(idx + 1),
        id: s.id || String(idx + 1),
        layout: s.layout || 'split',
        partLabel: partLabel,
        title: titlePlain,
        lead: leadPlain,
        equations: equations,
        takeaways: takeaways,
        deepMath: drawers,
        symbols: symbols,
        titleTokens: titleTokens,
        bodyTokens: bodyTokens,
        symbolTokens: symbolTokens,
        fullPlain: (titlePlain + ' ' + leadPlain + ' ' + takeaways.map(stripTags).join(' ') + ' ' + drawers.join(' ')).toLowerCase()
      };
    });

    // Collect references from deck.references or closing/refs slides
    const refMap = new Map();
    function addRefs(list) {
      if (!Array.isArray(list)) return;
      list.forEach(function (r) {
        if (!r || !r.title) return;
        const key = String(r.title).toLowerCase();
        if (!refMap.has(key)) {
          refMap.set(key, {
            title: stripTags(r.title),
            citation: stripTags(r.citation || ''),
            kind: stripTags(r.kind || 'Reference'),
            url: r.url || '',
            linkLabel: stripTags(r.linkLabel || 'Open'),
            tokens: tokenize((r.title || '') + ' ' + (r.citation || '') + ' ' + (r.kind || ''))
          });
        }
      });
    }
    addRefs(deck.references);
    deck.slides.forEach(function (s) { addRefs(s.references); });

    // Compute inverse document frequencies across slides
    const docFreq = Object.create(null);
    slides.forEach(function (sl) {
      const uniq = new Set(sl.titleTokens.concat(sl.bodyTokens, sl.symbolTokens));
      uniq.forEach(function (tok) {
        docFreq[tok] = (docFreq[tok] || 0) + 1;
      });
    });

    state.indexDeckRef = deck;
    state.index = {
      title: deckTitle,
      total: slides.length,
      slides: slides,
      references: Array.from(refMap.values()),
      docFreq: docFreq
    };
    return state.index;
  }

  function extractCoreTerm(query) {
    let q = String(query || '').trim();
    q = q.replace(/[?!.]+$/g, '').trim();
    q = q.replace(/^(?:please\s+)?(?:can you\s+|could you\s+)?(?:explain|define|describe|summarize|clarify|tell me about|what\s+is|what\s+are|what\s+does|what\s+do|meaning\s+of|how\s+does|how\s+do|why\s+does|why\s+do|why\s+is|why\s+are)\s+/i, '');
    q = q.replace(/^(?:the\s+|a\s+|an\s+|this\s+)/i, '');
    q = q.replace(/\s+(?:mean|means|meaning|work|works|here|in this slide|on this slide)$/i, '');
    return q.trim();
  }

  function detectIntent(query) {
    const ql = String(query || '').toLowerCase().trim();
    if (/(?:explain|summarize|summary|walk me through|intuition|break down|overview).*(?:this slide|this deck|these slides|slide|deck|here|covers)|^explain(?:\s+simply)?$|^summarize$/i.test(ql)) {
      return 'explain-current';
    }
    if (/(?:further reading|references?|papers?|textbooks?|books?|read more|where to learn|notes)/i.test(ql)) {
      return 'reading';
    }
    if (/(?:how does this connect|connect to other|roadmap|big picture|other slides|next slide|previous slide)/i.test(ql)) {
      return 'connect';
    }
    return 'term-or-question';
  }

  function retrieveFromDeck(index, query, currentIdx) {
    const qTokens = tokenize(query);
    const coreTerm = extractCoreTerm(query);
    const coreFold = latexToPlain(coreTerm).toLowerCase();
    const coreCompact = compactSymbolForms(coreTerm);
    const N = Math.max(1, index.total);

    // 1. Score symbols across all slides (exact LaTeX, scripts like F^p, Greek, and 1-char symbols)
    const symbolMatches = [];
    const matchedSymSlides = new Map();
    const seenSym = new Set();
    index.slides.forEach(function (sl) {
      sl.symbols.forEach(function (sy) {
        let score = 0;
        const sp = sy.symPlain.toLowerCase();
        const sh = foldDiacritics(sy.short).toLowerCase();
        const ds = foldDiacritics(sy.desc).toLowerCase();

        if (coreCompact.script && sy.scriptKeys && sy.scriptKeys.indexOf(coreCompact.script) !== -1) {
          score += 36;
        } else if (coreCompact.alnum && coreCompact.alnum.length >= 2 && sy.alnumKeys && sy.alnumKeys.indexOf(coreCompact.alnum) !== -1) {
          score += 28;
        } else if (coreFold && coreFold.length >= 1) {
          if (sp === coreFold || sh === coreFold) score += 28;
          else if (coreFold.length >= 2 && (sp.indexOf(coreFold) !== -1 || sh.indexOf(coreFold) !== -1)) score += 16;
          else if (coreFold.length >= 3 && ds.indexOf(coreFold) !== -1) score += 10;
        }

        const multiTok = qTokens.length >= 2;
        qTokens.forEach(function (tok) {
          if (sp === tok) score += (multiTok ? 7 : 14);
          else if (sy.alnumKeys && sy.alnumKeys.indexOf(tok) !== -1) score += (multiTok ? 5 : 14);
          else if (sh.indexOf(tok) !== -1) score += 8;
          else if (ds.indexOf(tok) !== -1) score += 4;
        });
        if (score > 0 && sl.index === currentIdx) score += 5;

        if (score >= 8) {
          const prevSlideBoost = matchedSymSlides.get(sl.index) || 0;
          if (score > prevSlideBoost) matchedSymSlides.set(sl.index, score);
          const dedupKey = sp + '|' + sh;
          if (!seenSym.has(dedupKey)) {
            seenSym.add(dedupKey);
            symbolMatches.push({
              score: score,
              slideIndex: sl.index,
              slideNumber: sl.number,
              slideTitle: sl.title,
              sym: sy.sym,
              short: sy.short,
              desc: sy.desc
            });
          }
        }
      });
    });
    symbolMatches.sort(function (a, b) { return b.score - a.score; });

    // 2. Score all slides across deck using TF-IDF weighted matching + matched symbol slides
    const slideScores = [];
    index.slides.forEach(function (sl) {
      if (sl.layout === 'hero' || sl.layout === 'closing' || sl.layout === 'refs') return;
      let score = 0;
      const titleFold = foldDiacritics(sl.title).toLowerCase();
      if (coreFold.length >= 3 && titleFold.indexOf(coreFold) !== -1) score += 22;
      if (coreFold.length >= 3 && sl.fullPlain.indexOf(coreFold) !== -1) score += 10;

      const symBoost = matchedSymSlides.get(sl.index) || 0;
      if (symBoost > 0) score += symBoost * 0.65;

      const tSet = new Set(sl.titleTokens);
      const sSet = new Set(sl.symbolTokens);
      const bSet = new Set(sl.bodyTokens);

      qTokens.forEach(function (tok) {
        const df = index.docFreq[tok] || 1;
        const idf = Math.log(1 + N / df);
        if (tSet.has(tok)) score += 5.5 * idf;
        if (sSet.has(tok)) score += 4.5 * idf;
        if (bSet.has(tok)) score += 2.2 * idf;
      });

      if (score > 0 && sl.index === currentIdx) score *= 1.35;
      if (score > 1.5) {
        slideScores.push({ score: score, slide: sl });
      }
    });
    slideScores.sort(function (a, b) { return b.score - a.score; });

    // 3. Score curated deck references
    const currentSlide = index.slides[currentIdx] || index.slides[0];
    const refTokens = new Set(qTokens.concat(currentSlide ? currentSlide.titleTokens.slice(0, 4) : []));
    const refMatches = index.references.map(function (ref) {
      let sc = ref.url ? 1.5 : 0;
      ref.tokens.forEach(function (t) {
        if (refTokens.has(t)) sc += 3;
      });
      if (/notes|pdf|book|guide/i.test(ref.kind)) sc += 0.5;
      return { score: sc, ref: ref };
    }).sort(function (a, b) { return b.score - a.score; });

    return {
      coreTerm: coreTerm,
      qTokens: qTokens,
      symbols: symbolMatches.slice(0, 3),
      slides: slideScores.slice(0, 3).map(function (x) { return x.slide; }),
      references: refMatches.filter(function (x) { return x.ref.url; }).slice(0, 2).map(function (x) { return x.ref; })
    };
  }

  function trimToSentences(text, maxChars) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (clean.length <= maxChars) return clean;
    const slice = clean.slice(0, maxChars);
    const lastEnd = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('? '), slice.lastIndexOf('! '));
    if (lastEnd > maxChars * 0.45) return slice.slice(0, lastEnd + 1);
    return slice.replace(/\s+\S*$/, '') + '...';
  }

  async function fetchWikipediaSummary(query, deckTitle, currentSlideTitle) {
    const core = extractCoreTerm(query);
    if (!core || core.length < 2) return null;
    const topicHint = deckTitle.replace(/\b(?:models?|methods?|in|and|&|the|of|for)\b/gi, ' ').replace(/\s+/g, ' ').trim();
    const candidates = [core];
    if (core.split(/\s+/).length <= 2 && topicHint) {
      candidates.unshift(core + ' ' + topicHint.split(/\s+/).slice(0, 3).join(' '));
    }

    const coreWords = tokenize(core);
    const topicWords = new Set(tokenize(deckTitle + ' ' + (currentSlideTitle || '')));

    // Fast path: direct Wikipedia title/redirect lookup for canonical terms and acronyms
    if (core.length >= 3 && core.split(/\s+/).length <= 4) {
      try {
        const directRes = await fetchWithTimeout('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(core.replace(/ /g, '_')), null, 4500);
        if (directRes.ok) {
          const directData = await directRes.json();
          if (directData && directData.type !== 'disambiguation' && directData.extract &&
              !/\((?:film|song|album|band|novel|tv series|video game|disambiguation)\)/i.test(directData.title || '')) {
            const extTokens = tokenize((directData.title || '') + ' ' + (directData.description || '') + ' ' + directData.extract);
            let topicOverlap = 0;
            extTokens.forEach(function (w) { if (topicWords.has(w)) topicOverlap++; });
            const isAcronymOrMulti = /^[A-Z0-9-]{3,}$/.test(core) || core.split(/\s+/).length >= 2;
            if (topicOverlap >= 1 || (isAcronymOrMulti && /(?:mathematics|physics|engineering|mechanics|computing|algorithm|numerical|matrix|operator|equation|method|hardware)/i.test((directData.description || '') + ' ' + directData.extract))) {
              return {
                title: directData.title || core,
                extract: trimToSentences(directData.extract, 320),
                url: (directData.content_urls && directData.content_urls.desktop && directData.content_urls.desktop.page) ||
                  ('https://en.wikipedia.org/wiki/' + encodeURIComponent((directData.title || core).replace(/ /g, '_')))
              };
            }
          }
        }
      } catch (e) {}
    }

    for (let i = 0; i < candidates.length; i++) {
      try {
        const searchUrl = 'https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=' +
          encodeURIComponent(candidates[i]) + '&srlimit=4&format=json&origin=*';
        const res = await fetchWithTimeout(searchUrl, null, 4500);
        if (!res.ok) continue;
        const data = await res.json();
        const hits = (data && data.query && data.query.search) || [];
        if (!hits.length) continue;

        let best = null;
        let bestScore = -1;
        hits.forEach(function (h, rank) {
          const titleL = String(h.title || '').toLowerCase();
          const snipL = stripTags(h.snippet || '').toLowerCase();
          if (/\((?:film|song|album|band|novel|tv series|video game|disambiguation)\)/i.test(h.title)) return;
          let sc = 4 - rank;
          coreWords.forEach(function (w) {
            if (titleL.indexOf(w) !== -1) sc += 5;
            if (snipL.indexOf(w) !== -1) sc += 2;
          });
          topicWords.forEach(function (w) {
            if (titleL.indexOf(w) !== -1 || snipL.indexOf(w) !== -1) sc += 2;
          });
          if (sc > bestScore) {
            bestScore = sc;
            best = h;
          }
        });

        if (!best || bestScore < 4) continue;
        const sumUrl = 'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(best.title.replace(/ /g, '_'));
        const sumRes = await fetchWithTimeout(sumUrl, null, 4500);
        if (!sumRes.ok) continue;
        const sumData = await sumRes.json();
        if (!sumData || sumData.type === 'disambiguation' || !sumData.extract) continue;
        return {
          title: sumData.title || best.title,
          extract: trimToSentences(sumData.extract, 320),
          url: (sumData.content_urls && sumData.content_urls.desktop && sumData.content_urls.desktop.page) ||
            ('https://en.wikipedia.org/wiki/' + encodeURIComponent(best.title.replace(/ /g, '_')))
        };
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  async function fetchCrossrefPapers(query, deckTitle) {
    const core = extractCoreTerm(query);
    if (!core || core.length < 3) return [];
    const searchTerm = core.split(/\s+/).length <= 2 ? (core + ' ' + deckTitle) : core;
    try {
      const url = 'https://api.crossref.org/works?query=' + encodeURIComponent(searchTerm) +
        '&rows=2&select=DOI,title,author,published-print,published-online,URL';
      const res = await fetchWithTimeout(url, null, 4500);
      if (!res.ok) return [];
      const data = await res.json();
      const items = (data && data.message && data.message.items) || [];
      return items.map(function (it) {
        const title = Array.isArray(it.title) ? it.title[0] : (it.title || '');
        if (!title) return null;
        let author = '';
        if (Array.isArray(it.author) && it.author.length) {
          author = it.author[0].family || it.author[0].name || '';
          if (it.author.length > 1 && author) author += ' et al.';
        }
        const dp = (it['published-print'] && it['published-print']['date-parts'] && it['published-print']['date-parts'][0]) ||
          (it['published-online'] && it['published-online']['date-parts'] && it['published-online']['date-parts'][0]);
        const year = dp && dp[0] ? String(dp[0]) : '';
        const href = it.DOI ? ('https://doi.org/' + it.DOI) : (it.URL || '');
        if (!href) return null;
        return {
          title: stripTags(title),
          meta: [author, year].filter(Boolean).join(', '),
          url: href
        };
      }).filter(Boolean);
    } catch (e) {
      return [];
    }
  }

  function buildContextPrompt(index, currentIdx, query, retrieval, compact) {
    const cur = index.slides[currentIdx] || index.slides[0];
    const lines = [];
    lines.push('Context: Interactive slides on "' + index.title + '".');
    if (cur) {
      lines.push('Current slide (' + cur.number + '/' + pad2(index.total) + '): ' + cur.title);
      if (cur.equations.length) lines.push('Key equation: ' + cur.equations[0].replace(/\s+/g, ' ').slice(0, 140));
      if (cur.takeaways.length) lines.push('Slide summary: ' + stripTags(cur.takeaways[0]).slice(0, 180));
    }
    if (!compact && retrieval && retrieval.slides.length) {
      const others = retrieval.slides.filter(function (s) { return !cur || s.index !== cur.index; }).slice(0, 2);
      others.forEach(function (sl) {
        lines.push('Related slide (' + sl.number + '): ' + sl.title + (sl.takeaways[0] ? ' - ' + stripTags(sl.takeaways[0]).slice(0, 120) : ''));
      });
    }
    lines.push('Question: ' + query);
    lines.push('Please give a concise, accurate, beginner-friendly explanation with links for further reading.');
    return lines.join('\n');
  }

  function buildSystemPrompt(index, currentIdx, retrieval) {
    const cur = index.slides[currentIdx] || index.slides[0];
    const parts = [
      'You are a concise, accurate tutor inside an interactive slide deck on "' + index.title + '".',
      'Answer in 3 to 5 short plain-English sentences suited for a beginner.',
      'Use inline LaTeX ($...$) for math symbols when helpful, and cite relevant slide numbers like Slide 04.',
      'Do not use em dashes.'
    ];
    if (cur) {
      parts.push('\nCurrent Slide ' + cur.number + ': ' + cur.title);
      if (cur.equations.length) parts.push('Equations: ' + cur.equations.join(' ; '));
      if (cur.takeaways.length) parts.push('Points: ' + cur.takeaways.map(stripTags).join(' '));
      if (cur.symbols.length) {
        parts.push('Symbols: ' + cur.symbols.map(function (s) { return s.sym + ' (' + s.short + ': ' + s.desc + ')'; }).join('; '));
      }
      if (cur.deepMath.length) parts.push('Extra notes: ' + cur.deepMath.join(' ').slice(0, 500));
    }
    if (retrieval && retrieval.slides.length) {
      parts.push('\nRelated slides in this deck:');
      retrieval.slides.forEach(function (sl) {
        if (cur && sl.index === cur.index) return;
        parts.push('Slide ' + sl.number + ' (' + sl.title + '): ' + sl.takeaways.map(stripTags).join(' ').slice(0, 260));
      });
    }
    if (retrieval && retrieval.symbols.length) {
      parts.push('\nMatched glossary symbols: ' + retrieval.symbols.map(function (sy) {
        return sy.sym + ' on Slide ' + sy.slideNumber + ' (' + sy.short + '): ' + sy.desc;
      }).join('; '));
    }
    return parts.join('\n');
  }

  async function detectChromeAi() {
    try {
      if (window.LanguageModel && typeof window.LanguageModel.availability === 'function') {
        const avail = await window.LanguageModel.availability();
        state.chromeAiAvailable = avail === 'available' || avail === 'readily';
        return state.chromeAiAvailable;
      }
      if (window.ai && window.ai.languageModel && typeof window.ai.languageModel.capabilities === 'function') {
        const cap = await window.ai.languageModel.capabilities();
        state.chromeAiAvailable = cap && cap.available === 'readily';
        return state.chromeAiAvailable;
      }
    } catch (e) {}
    state.chromeAiAvailable = false;
    return false;
  }

  async function queryChromeAi(systemPrompt, userQuery) {
    let session = null;
    try {
      if (window.LanguageModel && typeof window.LanguageModel.create === 'function') {
        session = await withTimeout(window.LanguageModel.create({ systemPrompt: systemPrompt }), 5000);
        return await withTimeout(session.prompt(userQuery), 8000);
      }
      if (window.ai && window.ai.languageModel && typeof window.ai.languageModel.create === 'function') {
        session = await withTimeout(window.ai.languageModel.create({ systemPrompt: systemPrompt }), 5000);
        return await withTimeout(session.prompt(userQuery), 8000);
      }
      return null;
    } finally {
      if (session && typeof session.destroy === 'function') {
        try { session.destroy(); } catch (e) {}
      }
    }
  }

  async function queryByokLlm(provider, apiKey, systemPrompt, userQuery) {
    if (!apiKey) return null;
    if (provider === 'gemini') {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey);
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userQuery }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 420 }
        })
      }, 15000);
      if (!res.ok) throw new Error('Gemini API returned ' + res.status);
      const data = await res.json();
      const txt = data && data.candidates && data.candidates[0] && data.candidates[0].content &&
        data.candidates[0].content.parts && data.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('');
      return txt || null;
    }

    const endpoint = provider === 'openrouter'
      ? 'https://openrouter.ai/api/v1/chat/completions'
      : 'https://api.openai.com/v1/chat/completions';
    const model = provider === 'openrouter' ? 'google/gemini-2.0-flash-exp:free' : 'gpt-4o-mini';
    const res = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userQuery }
        ],
        temperature: 0.3,
        max_tokens: 420
      })
    }, 15000);
    if (!res.ok) throw new Error(provider + ' API returned ' + res.status);
    const data = await res.json();
    return (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || null;
  }

  function extractMathAndCode(src) {
    const text = String(src || '');
    const tokens = [];
    let out = '';
    let i = 0;
    const n = text.length;

    function pushToken(kind, raw, content) {
      const id = tokens.length;
      tokens.push({ kind: kind, raw: raw, content: content != null ? content : raw });
      return '%%AITOK' + id + '%%';
    }

    while (i < n) {
      if (text[i] === '\\' && text[i + 1] === '$') {
        out += text.slice(i, i + 2);
        i += 2;
        continue;
      }
      if (text.slice(i, i + 3) === '```') {
        const fenceEnd = text.indexOf('```', i + 3);
        if (fenceEnd !== -1) {
          const innerCode = text.slice(i + 3, fenceEnd).replace(/^[A-Za-z0-9_+-]*\r?\n/, '').replace(/\r?\n$/, '');
          out += '\n' + pushToken('codeblock', text.slice(i, fenceEnd + 3), innerCode) + '\n';
          i = fenceEnd + 3;
          continue;
        }
      }
      if (text[i] === '`') {
        const tickEnd = text.indexOf('`', i + 1);
        if (tickEnd !== -1 && text.slice(i + 1, tickEnd).indexOf('\n') === -1) {
          out += pushToken('inlinecode', text.slice(i, tickEnd + 1), text.slice(i + 1, tickEnd));
          i = tickEnd + 1;
          continue;
        }
      }
      if (text[i] === '$' && text[i + 1] === '$') {
        let j = i + 2;
        let foundDouble = -1;
        while (j < n - 1) {
          if (text[j] === '\\') { j += 2; continue; }
          if (text[j] === '$' && text[j + 1] === '$') { foundDouble = j; break; }
          j++;
        }
        if (foundDouble !== -1) {
          out += '\n' + pushToken('displaymath', text.slice(i, foundDouble + 2)) + '\n';
          i = foundDouble + 2;
          continue;
        }
      }
      if (text[i] === '\\' && text[i + 1] === '[') {
        const closeBr = text.indexOf('\\]', i + 2);
        if (closeBr !== -1) {
          out += '\n' + pushToken('displaymath', text.slice(i, closeBr + 2)) + '\n';
          i = closeBr + 2;
          continue;
        }
      }
      if (text[i] === '\\' && text[i + 1] === '(') {
        const closePar = text.indexOf('\\)', i + 2);
        if (closePar !== -1) {
          out += pushToken('inlinemath', text.slice(i, closePar + 2));
          i = closePar + 2;
          continue;
        }
      }
      if (text[i] === '\\' && text.slice(i, i + 7) === '\\begin{') {
        const envMatch = text.slice(i).match(/^\\begin\{(equation\*?|align\*?|gather\*?)\}/);
        if (envMatch) {
          const endTag = '\\end{' + envMatch[1] + '}';
          const endPos = text.indexOf(endTag, i + envMatch[0].length);
          if (endPos !== -1) {
            const rawEnv = text.slice(i, endPos + endTag.length);
            out += '\n' + pushToken('displaymath', '$$\n' + rawEnv + '\n$$') + '\n';
            i = endPos + endTag.length;
            continue;
          }
        }
      }
      if (text[i] === '$' && text[i + 1] !== '$' && text[i + 1] && !/\s/.test(text[i + 1])) {
        let k = i + 1;
        let foundSingle = -1;
        while (k < n && text[k] !== '\n' && text[k] !== '\r') {
          if (text[k] === '\\') { k += 2; continue; }
          if (text[k] === '$') {
            const prevCh = text[k - 1];
            const nextCh = text[k + 1] || '';
            if (k > i + 1 && !/\s/.test(prevCh) && nextCh !== '$' && !/\d/.test(nextCh)) {
              foundSingle = k;
              break;
            }
          }
          k++;
        }
        if (foundSingle !== -1) {
          out += pushToken('inlinemath', text.slice(i, foundSingle + 1));
          i = foundSingle + 1;
          continue;
        }
      }
      out += text[i];
      i++;
    }
    return { text: out, tokens: tokens };
  }

  function renderMarkdownLite(text) {
    const extracted = extractMathAndCode(text);
    const tokens = extracted.tokens;
    const lines = extracted.text.split(/\r?\n/);
    const out = [];
    let listTag = '';

    function closeList() {
      if (listTag) {
        out.push('</' + listTag + '>');
        listTag = '';
      }
    }

    function restoreTokens(html) {
      return html.replace(/%%AITOK(\d+)%%/g, function (_, idx) {
        const tok = tokens[Number(idx)];
        if (!tok) return '';
        if (tok.kind === 'inlinecode') return '<code>' + escapeHtml(tok.content) + '</code>';
        if (tok.kind === 'codeblock') return '<pre><code>' + escapeHtml(tok.content) + '</code></pre>';
        return escapeHtml(tok.raw);
      });
    }

    function inlineFmt(s) {
      const formatted = escapeHtml(s)
        .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
      return restoreTokens(formatted);
    }

    lines.forEach(function (ln) {
      const trimmed = ln.trim();
      if (!trimmed) {
        closeList();
        return;
      }
      const standaloneTok = trimmed.match(/^%%AITOK(\d+)%%$/);
      if (standaloneTok) {
        const tok = tokens[Number(standaloneTok[1])];
        if (tok && tok.kind === 'displaymath') {
          closeList();
          out.push('<div class="ai-eq-box">' + escapeHtml(tok.raw) + '</div>');
          return;
        }
        if (tok && tok.kind === 'codeblock') {
          closeList();
          out.push('<pre><code>' + escapeHtml(tok.content) + '</code></pre>');
          return;
        }
      }
      const headingMatch = trimmed.match(/^#{1,4}\s+(.*)$/);
      if (headingMatch) {
        closeList();
        out.push('<p><strong>' + inlineFmt(headingMatch[1]) + '</strong></p>');
        return;
      }
      const ulMatch = trimmed.match(/^[-*•]\s+(.*)$/);
      if (ulMatch) {
        if (listTag !== 'ul') { closeList(); out.push('<ul>'); listTag = 'ul'; }
        out.push('<li>' + inlineFmt(ulMatch[1]) + '</li>');
        return;
      }
      const olMatch = trimmed.match(/^\d+[.)]\s+(.*)$/);
      if (olMatch) {
        if (listTag !== 'ol') { closeList(); out.push('<ol>'); listTag = 'ol'; }
        out.push('<li>' + inlineFmt(olMatch[1]) + '</li>');
        return;
      }
      closeList();
      out.push('<p>' + inlineFmt(trimmed) + '</p>');
    });
    closeList();
    return out.join('');
  }

  function buildLocalAnswerHtml(index, currentIdx, query, intent, retrieval) {
    const cur = index.slides[currentIdx] || index.slides[0];
    const blocks = [];
    const jumpSlides = [];
    const seenJump = new Set();

    function addJump(sl) {
      if (!sl || seenJump.has(sl.index)) return;
      seenJump.add(sl.index);
      jumpSlides.push(sl);
    }

    if (intent === 'explain-current' && cur) {
      if (cur.layout === 'hero') {
        const firstContent = index.slides.find(function (sl) { return sl.layout !== 'hero' && sl.layout !== 'closing' && sl.layout !== 'refs'; });
        const partNames = [];
        index.slides.forEach(function (sl) {
          if (sl.partLabel && partNames.indexOf(sl.partLabel) === -1 && sl.layout !== 'hero' && sl.layout !== 'closing' && sl.layout !== 'refs') {
            partNames.push(sl.partLabel);
          }
        });
        blocks.push('<p><strong>' + escapeHtml(index.title) + ':</strong> ' +
          (cur.lead ? escapeHtml(cur.lead) : 'An interactive ' + index.total + '-slide visual guide.') + '</p>');
        if (firstContent && firstContent.takeaways.length) {
          blocks.push('<p><strong>Starting problem (Slide ' + firstContent.number + '):</strong> ' + firstContent.takeaways[0] + '</p>');
        }
        if (partNames.length) {
          blocks.push('<p><strong>Main sections:</strong> ' + partNames.slice(0, 5).map(escapeHtml).join(' · ') + '.</p>');
        }
        if (firstContent) addJump(firstContent);
      } else {
        blocks.push('<p><strong>Slide ' + cur.number + ' (' + escapeHtml(cur.title) + '):</strong>' +
          (cur.lead ? ' ' + escapeHtml(cur.lead) : '') + '</p>');
        if (cur.equations.length) {
          blocks.push('<div class="ai-eq-box">$$' + cur.equations[0] + '$$</div>');
        }
        if (cur.takeaways.length) {
          blocks.push('<ul>' + cur.takeaways.slice(0, 3).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>');
        }
        if (cur.symbols.length) {
          blocks.push('<p><strong>Key notation:</strong> ' + cur.symbols.slice(0, 3).map(function (sy) {
            return sy.sym + ' (' + escapeHtml(sy.short || sy.desc) + ')';
          }).join('; ') + '.</p>');
        }
        if (cur.index > 0) addJump(index.slides[cur.index - 1]);
        if (cur.index + 1 < index.total) addJump(index.slides[cur.index + 1]);
      }
    } else if (intent === 'reading') {
      blocks.push('<p>Here are the core references in this deck and live search links for deeper reading on <strong>' +
        escapeHtml(cur ? cur.title : index.title) + '</strong>.</p>');
      if (cur) addJump(cur);
    } else if (intent === 'connect' && cur) {
      blocks.push('<p><strong>Slide ' + cur.number + '</strong> sits in <strong>' + escapeHtml(cur.partLabel || index.title) + '</strong>.</p>');
      const rel = [];
      if (cur.index > 1) {
        const prev = index.slides[cur.index - 1];
        rel.push('<li><strong>Before this:</strong> Slide ' + prev.number + ' covers ' + escapeHtml(prev.title) + '.</li>');
        addJump(prev);
      }
      if (cur.index + 1 < index.total) {
        const next = index.slides[cur.index + 1];
        rel.push('<li><strong>Next step:</strong> Slide ' + next.number + ' moves to ' + escapeHtml(next.title) + '.</li>');
        addJump(next);
      }
      retrieval.slides.forEach(function (sl) {
        if (sl.index !== cur.index && !seenJump.has(sl.index)) {
          rel.push('<li><strong>Related (Slide ' + sl.number + '):</strong> ' + escapeHtml(sl.title) + '.</li>');
          addJump(sl);
        }
      });
      if (rel.length) blocks.push('<ul>' + rel.join('') + '</ul>');
    } else {
      // Term lookup or general question across all slides
      if (retrieval.symbols.length) {
        const topSym = retrieval.symbols[0];
        const topSl = retrieval.slides[0];
        if (topSym.score >= 16 || !topSl || topSym.slideIndex === topSl.index) {
          blocks.push('<p><strong>' + topSym.sym + ' (' + escapeHtml(topSym.short) + '):</strong> ' + escapeHtml(topSym.desc) + '</p>');
          const symSlide = index.slides[topSym.slideIndex];
          if (symSlide) addJump(symSlide);
        }
      }
      if (retrieval.slides.length) {
        const topSlide = retrieval.slides[0];
        addJump(topSlide);
        if (topSlide.equations.length) {
          blocks.push('<div class="ai-eq-box">$$' + topSlide.equations[0] + '$$</div>');
        }
        if (topSlide.takeaways.length) {
          blocks.push('<ul>' + topSlide.takeaways.slice(0, 2).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>');
        } else if (topSlide.lead) {
          blocks.push('<p>' + escapeHtml(topSlide.lead) + '</p>');
        }
        retrieval.slides.slice(1).forEach(addJump);
      } else if (!retrieval.symbols.length) {
        blocks.push('<p>No exact term match appeared in this deck for <strong>' + escapeHtml(retrieval.coreTerm || query) + '</strong>. Checking live reference sources below, or launch your AI with full slide context.</p>');
      }
    }

    return { html: blocks.join(''), jumpSlides: jumpSlides };
  }

  function resolveSearchTopic(index, currentIdx, query, intent, retrieval) {
    const cur = index.slides[currentIdx] || index.slides[0];
    if (intent === 'explain-current' || intent === 'reading' || intent === 'connect') {
      return (cur && cur.layout !== 'hero' && cur.layout !== 'closing' && cur.layout !== 'refs')
        ? cur.title
        : index.title;
    }
    const core = (retrieval && retrieval.coreTerm) || extractCoreTerm(query) || query;
    const isMathSymbol = core.length <= 2 || /[\^_\\]/.test(core) || /^[α-ωΑ-Ω]$/.test(core);
    if (isMathSymbol && retrieval && retrieval.symbols && retrieval.symbols.length && retrieval.symbols[0].short) {
      return retrieval.symbols[0].short;
    }
    return core || (cur ? cur.title : index.title);
  }

  function buildHandoffContext(index, currentIdx, query, intent, retrieval) {
    const prompt = buildContextPrompt(index, currentIdx, query, retrieval, false);
    const shortPrompt = buildContextPrompt(index, currentIdx, query, retrieval, true);
    const topic = resolveSearchTopic(index, currentIdx, query, intent, retrieval);
    return {
      prompt: prompt,
      shortPrompt: shortPrompt,
      googleQ: topic + ' ' + index.title
    };
  }

  function renderHandoffButton(mDef, ctx, isPrimary) {
    const cls = isPrimary ? 'ai-handoff-btn is-primary' : 'ai-handoff-btn';
    const text = isPrimary ? ('Ask ' + mDef.label + ' ↗') : (mDef.label + ' ↗');
    if (mDef.copyPrompt) {
      return '<button type="button" class="' + cls + '" data-gemini-copy="' + escapeHtml(ctx.prompt) + '">' + escapeHtml(text) + '</button>';
    }
    return '<a class="' + cls + '" href="' + escapeHtml(mDef.buildUrl(ctx)) + '" target="_blank" rel="noopener">' + escapeHtml(text) + '</a>';
  }

  function buildHandoffHtml(ctx, activeModelId) {
    const selected = getModelDef(activeModelId || state.prefs.model);
    const primary = selected.handoff ? selected : getModelDef(DEFAULT_MODEL_ID);
    const others = MODEL_CATALOG.filter(function (m) {
      return m.handoff && m.id !== primary.id;
    });

    return (
      '<div class="ai-handoff-block">' +
        '<div class="ai-handoff-bar">' +
          renderHandoffButton(primary, ctx, true) +
          '<details class="ai-other-models">' +
            '<summary class="ai-other-summary">Other models</summary>' +
            '<div class="ai-handoff-row">' +
              others.map(function (m) { return renderHandoffButton(m, ctx, false); }).join('') +
            '</div>' +
          '</details>' +
        '</div>' +
      '</div>'
    );
  }

  function refreshOpenHandoffs() {
    const stream = document.getElementById('ai-stream');
    if (!stream) return;
    const cards = stream.querySelectorAll('.ai-exchange');
    cards.forEach(function (ex) {
      if (!ex._handoffCtx) return;
      const slot = ex.querySelector('[data-role="handoff"]');
      if (slot) slot.innerHTML = buildHandoffHtml(ex._handoffCtx, state.prefs.model);
    });
  }

  function buildFurtherReadingHtml(index, currentIdx, query, intent, retrieval, wiki, papers) {
    const items = [];
    const core = resolveSearchTopic(index, currentIdx, query, intent, retrieval);

    if (wiki && wiki.url) {
      items.push('<li class="ai-reading-item"><span class="ai-reading-tag">[Wiki]</span><a href="' + escapeHtml(wiki.url) + '" target="_blank" rel="noopener">' + escapeHtml(wiki.title) + ' ↗</a></li>');
    }
    (retrieval.references || []).forEach(function (ref) {
      items.push('<li class="ai-reading-item"><span class="ai-reading-tag">[' + escapeHtml(ref.kind || 'Deck') + ']</span><a href="' + escapeHtml(ref.url) + '" target="_blank" rel="noopener">' + escapeHtml(ref.title) + ' ↗</a>' + (ref.citation ? ' (' + escapeHtml(ref.citation.slice(0, 72)) + ')' : '') + '</li>');
    });
    (papers || []).forEach(function (p) {
      items.push('<li class="ai-reading-item"><span class="ai-reading-tag">[DOI]</span><a href="' + escapeHtml(p.url) + '" target="_blank" rel="noopener">' + escapeHtml(p.title) + ' ↗</a>' + (p.meta ? ' (' + escapeHtml(p.meta) + ')' : '') + '</li>');
    });

    const scholarUrl = 'https://scholar.google.com/scholar?q=' + encodeURIComponent(core + ' ' + index.title);
    items.push('<li class="ai-reading-item"><span class="ai-reading-tag">[Search]</span><a href="' + escapeHtml(scholarUrl) + '" target="_blank" rel="noopener">Google Scholar: ' + escapeHtml(core) + ' ↗</a></li>');

    return (
      '<div class="ai-reading-block">' +
        '<div class="ai-section-label">Further Reading</div>' +
        '<ul class="ai-reading-list">' + items.join('') + '</ul>' +
      '</div>'
    );
  }

  function hasAnyApiKey() {
    const keys = state.prefs.apiKeys || {};
    return Boolean(keys.gemini || keys.openai || keys.openrouter);
  }

  function getApiKeyForModel(modelDef) {
    if (!modelDef || !modelDef.apiKeyId) return '';
    return (state.prefs.apiKeys && state.prefs.apiKeys[modelDef.apiKeyId]) || '';
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          state.prefs.model = getModelDef(parsed.model || DEFAULT_MODEL_ID).id;
          state.prefs.apiProvider = parsed.apiProvider || 'gemini';
          if (parsed.apiKeys && typeof parsed.apiKeys === 'object') {
            state.prefs.apiKeys = {
              gemini: String(parsed.apiKeys.gemini || ''),
              openai: String(parsed.apiKeys.openai || ''),
              openrouter: String(parsed.apiKeys.openrouter || '')
            };
          }
          return;
        }
      }
      // Clean migration from v1 prefs: preserve any saved BYOK key, otherwise default to Google AI
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        if (legacy && legacy.provider && legacy.provider !== 'auto' && legacy.apiKey) {
          const prov = legacy.provider;
          if (state.prefs.apiKeys.hasOwnProperty(prov)) {
            state.prefs.apiKeys[prov] = String(legacy.apiKey);
            state.prefs.apiProvider = prov;
            state.prefs.model = API_PROVIDER_MODEL_MAP[prov] || DEFAULT_MODEL_ID;
          }
        }
      }
    } catch (e) {}
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.prefs));
    } catch (e) {}
  }

  function getActiveModeLabel() {
    const mDef = getModelDef(state.prefs.model);
    if (mDef.apiKeyId && getApiKeyForModel(mDef)) {
      return mDef.label + ' Live';
    }
    return mDef.label;
  }

  function syncModelSelectOptions() {
    const sel = document.getElementById('ai-model-select');
    if (!sel) return;
    const current = getModelDef(state.prefs.model).id;
    const opts = MODEL_CATALOG.filter(function (m) {
      if (m.id === 'browser') return state.chromeAiAvailable || current === 'browser';
      return true;
    }).map(function (m) {
      const hasKey = Boolean(getApiKeyForModel(m));
      const suffix = hasKey ? ' · Live' : '';
      return '<option value="' + m.id + '">' + escapeHtml(m.selectLabel + suffix) + '</option>';
    });
    sel.innerHTML = opts.join('');
    sel.value = current;

    const apiBtn = document.getElementById('btn-ai-settings');
    if (apiBtn) apiBtn.classList.toggle('is-configured', hasAnyApiKey());

    const hintEl = document.getElementById('ai-composer-hint');
    if (hintEl) {
      const mDef = getModelDef(current);
      const live = Boolean(getApiKeyForModel(mDef));
      hintEl.textContent = (live ? 'Live API: ' : 'Model: ') + mDef.label + ' · Enter to ask';
    }
  }

  function buildSuggestions(index, currentIdx) {
    const cur = index && index.slides[currentIdx];
    const isHero = cur && cur.layout === 'hero';
    const chips = [isHero ? 'Explain what this deck covers' : 'Explain this slide simply'];
    if (isHero && index) {
      const firstSymSlide = index.slides.find(function (sl) { return sl.symbols && sl.symbols.length; });
      if (firstSymSlide) {
        const s1 = firstSymSlide.symbols[0];
        const lbl1 = s1.short ? s1.short : s1.symPlain;
        if (lbl1) chips.push('What is ' + lbl1 + '?');
      }
    } else if (cur && cur.symbols && cur.symbols.length) {
      const s1 = cur.symbols[0];
      const lbl1 = s1.short ? s1.short : s1.symPlain;
      if (lbl1) chips.push('What is ' + lbl1 + '?');
      if (cur.symbols.length > 1) {
        const s2 = cur.symbols[1];
        const lbl2 = s2.short ? s2.short : s2.symPlain;
        if (lbl2 && lbl2 !== lbl1) chips.push('What is ' + lbl2 + '?');
      }
    } else if (cur && cur.title) {
      chips.push('How does this connect to other slides?');
    }
    chips.push('Further reading on this topic');
    return chips.slice(0, 4);
  }

  function injectDrawerDom() {
    if (document.getElementById('ask-ai-drawer')) return;
    const aside = document.createElement('aside');
    aside.id = 'ask-ai-drawer';
    aside.className = 'ai-drawer';
    aside.setAttribute('role', 'dialog');
    aside.setAttribute('aria-modal', 'true');
    aside.setAttribute('aria-label', 'Ask AI slide assistant');
    aside.setAttribute('aria-hidden', 'true');

    aside.innerHTML =
      '<div class="ai-drawer-header">' +
        '<div>' +
          '<div class="drawer-kicker">Slide Assistant</div>' +
          '<h3 class="drawer-title">Ask AI</h3>' +
        '</div>' +
        '<div class="ai-drawer-header-actions">' +
          '<button id="btn-ai-settings" class="ai-mini-btn" type="button" aria-expanded="false" title="Optional API key for direct live answers">API</button>' +
          '<button id="btn-close-ask-ai" class="icon-close-btn" type="button" aria-label="Close Ask AI drawer">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="ai-context-bar">' +
        '<div class="ai-context-label">' +
          '<span class="ai-context-dot" aria-hidden="true"></span>' +
          '<span id="ai-context-num">01</span>' +
          '<span id="ai-context-title" class="ai-context-title">Current slide</span>' +
        '</div>' +
        '<div class="ai-model-switch">' +
          '<select id="ai-model-select" class="ai-model-select" aria-label="AI model"></select>' +
        '</div>' +
      '</div>' +
      '<div id="ai-settings-panel" class="ai-settings-panel" aria-hidden="true">' +
        '<p class="ai-settings-note">Defaults to Google AI with instant deck answers and live references. Optionally save your own API key in this browser for direct live LLM replies here.</p>' +
        '<div class="ai-settings-row">' +
          '<select id="ai-provider-select" class="ai-select" aria-label="API provider">' +
            '<option value="gemini">Google Gemini (Free API Key)</option>' +
            '<option value="openai">OpenAI / ChatGPT (API Key)</option>' +
            '<option value="openrouter">OpenRouter (Free / Paid Key)</option>' +
          '</select>' +
        '</div>' +
        '<div class="ai-settings-row">' +
          '<input id="ai-key-input" class="ai-key-input" type="password" placeholder="Optional API key (stored locally only)" autocomplete="off" aria-label="Optional API key">' +
          '<button id="btn-ai-save-key" class="ai-mini-btn" type="button">Save</button>' +
          '<button id="btn-ai-clear-key" class="ai-mini-btn" type="button">Clear</button>' +
        '</div>' +
        '<p id="ai-settings-status" class="ai-settings-status"></p>' +
      '</div>' +
      '<div id="ai-stream" class="ai-stream"></div>' +
      '<div class="ai-composer">' +
        '<form id="ai-form" class="ai-form">' +
          '<textarea id="ai-input" class="ai-input" rows="1" placeholder="Ask about this slide or any term..." aria-label="Ask a question about these slides"></textarea>' +
          '<button id="ai-submit" class="ai-submit-btn" type="submit">Ask</button>' +
        '</form>' +
        '<div class="ai-composer-foot">' +
          '<span id="ai-composer-hint">Model: Google AI · Enter to ask</span>' +
          '<button id="btn-ai-clear-chat" class="ai-clear-btn" type="button" style="display:none;">Clear</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(aside);
    syncModelSelectOptions();
  }

  function renderWelcome() {
    const stream = document.getElementById('ai-stream');
    if (!stream) return;
    const index = buildDeckIndex();
    const curIdx = getCurrentSlideIndex();
    const chips = buildSuggestions(index, curIdx);
    const clearBtn = document.getElementById('btn-ai-clear-chat');
    if (clearBtn) clearBtn.style.display = 'none';

    stream.innerHTML =
      '<div class="ai-welcome">' +
        '<p class="ai-welcome-text">Ask about any symbol, equation, or concept across all ' +
          (index ? index.total : '') + ' slides. Instant answers and references load here with Google AI as default; switch models above anytime.</p>' +
        '<div class="ai-suggestions">' +
          '<div class="ai-suggestions-kicker">Suggested for this slide</div>' +
          '<div class="ai-chip-list">' +
            chips.map(function (c) {
              return '<button type="button" class="ai-chip" data-ai-prompt="' + escapeHtml(c) + '">' + escapeHtml(c) + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function updateContextBar() {
    const index = buildDeckIndex();
    const curIdx = getCurrentSlideIndex();
    const numEl = document.getElementById('ai-context-num');
    const titleEl = document.getElementById('ai-context-title');
    syncModelSelectOptions();
    if (!index) return;
    const cur = index.slides[curIdx] || index.slides[0];
    if (numEl && cur) numEl.textContent = 'SLIDE ' + cur.number + '/' + pad2(index.total);
    if (titleEl && cur) titleEl.textContent = cur.title;

    if (curIdx !== state.lastSlideIdx) {
      state.lastSlideIdx = curIdx;
      const stream = document.getElementById('ai-stream');
      if (stream && stream.querySelector('.ai-welcome')) {
        renderWelcome();
      }
    }
  }

  function setSettingsOpen(open) {
    const settingsBtn = document.getElementById('btn-ai-settings');
    const settingsPanel = document.getElementById('ai-settings-panel');
    if (!settingsBtn || !settingsPanel) return;
    state.settingsOpen = Boolean(open);
    settingsPanel.classList.toggle('is-open', state.settingsOpen);
    settingsPanel.setAttribute('aria-hidden', state.settingsOpen ? 'false' : 'true');
    settingsBtn.classList.toggle('is-active', state.settingsOpen);
    settingsBtn.setAttribute('aria-expanded', state.settingsOpen ? 'true' : 'false');
  }

  function setDrawerOpen(open) {
    const drawer = document.getElementById('ask-ai-drawer');
    const btn = document.getElementById('btn-ask-ai');
    if (!drawer) return;
    state.isOpen = Boolean(open);
    if (state.isOpen) {
      // Close any other open deck drawer/modal cleanly
      ['btn-close-drawer', 'btn-close-overview', 'btn-close-help'].forEach(function (cid) {
        const closeBtn = document.getElementById(cid);
        if (!closeBtn) return;
        const parent = closeBtn.closest('.is-open');
        if (parent) closeBtn.click();
      });
      updateContextBar();
      const stream = document.getElementById('ai-stream');
      if (stream && !stream.children.length) renderWelcome();
    }
    drawer.classList.toggle('is-open', state.isOpen);
    drawer.setAttribute('aria-hidden', state.isOpen ? 'false' : 'true');
    if (btn) {
      btn.classList.toggle('is-active', state.isOpen);
      btn.setAttribute('aria-expanded', state.isOpen ? 'true' : 'false');
    }
    if (state.isOpen) {
      setTimeout(function () {
        const inp = document.getElementById('ai-input');
        if (inp) inp.focus();
      }, 120);
    }
  }

  function handleAsk(rawQuery) {
    const query = String(rawQuery || '').trim();
    if (!query) return;
    const index = buildDeckIndex();
    if (!index) return;

    const stream = document.getElementById('ai-stream');
    if (!stream) return;
    if (stream.querySelector('.ai-welcome')) {
      stream.innerHTML = '';
    }
    const clearBtn = document.getElementById('btn-ai-clear-chat');
    if (clearBtn) clearBtn.style.display = 'inline-block';

    const curIdx = getCurrentSlideIndex();
    const curSlide = index.slides[curIdx] || index.slides[0];
    const intent = detectIntent(query);
    const retrieval = retrieveFromDeck(index, query, curIdx);
    const local = buildLocalAnswerHtml(index, curIdx, query, intent, retrieval);
    const handoffCtx = buildHandoffContext(index, curIdx, query, intent, retrieval);

    const activeModel = getModelDef(state.prefs.model);
    const apiKey = getApiKeyForModel(activeModel);
    const useByok = Boolean(activeModel.apiKeyId && apiKey);
    const useChrome = activeModel.id === 'browser' && state.chromeAiAvailable;

    let liveBannerHtml = '';
    if (useByok) {
      liveBannerHtml = '<div class="ai-live-banner" data-role="banner">Refining answer with ' + escapeHtml(activeModel.label) + ' Live...</div>';
    } else if (useChrome) {
      liveBannerHtml = '<div class="ai-live-banner" data-role="banner">Refining answer with Browser AI...</div>';
    } else if (activeModel.id === 'browser' && !state.chromeAiAvailable) {
      liveBannerHtml = '<div class="ai-live-banner is-muted" data-role="banner">Browser AI unavailable here; showing slide answer.</div>';
    } else if (activeModel.id === 'openrouter' && !apiKey) {
      liveBannerHtml = '<div class="ai-live-banner is-muted" data-role="banner">Add an OpenRouter key via API above for live answers.</div>';
    }

    const modeBadge = useByok
      ? (activeModel.label + ' Live')
      : (useChrome ? 'Browser AI' : ('Slides · ' + activeModel.label));

    const exchange = document.createElement('div');
    exchange.className = 'ai-exchange';
    exchange._handoffCtx = handoffCtx;
    exchange._llmApplied = false;

    const jumpsHtml = local.jumpSlides.length
      ? '<div class="ai-slide-jumps">' +
          local.jumpSlides.map(function (sl) {
            return '<button type="button" class="ai-slide-pill" data-jump-slide="' + sl.index + '"><span class="ai-slide-pill-text">Slide ' + sl.number + ' · ' + escapeHtml(sl.title.slice(0, 32)) + '</span><span aria-hidden="true">→</span></button>';
          }).join('') +
        '</div>'
      : '';

    // Instant render: deck answer, slide jumps, and default model button appear with 0ms wait
    exchange.innerHTML =
      '<div class="ai-user-q">' + escapeHtml(query) + '</div>' +
      '<div class="ai-answer-card">' +
        '<div class="ai-answer-meta">' +
          '<span data-role="mode">' + escapeHtml(modeBadge) + '</span>' +
          '<span>Slide ' + (curSlide ? curSlide.number : '01') + '</span>' +
        '</div>' +
        liveBannerHtml +
        '<div class="ai-answer-body" data-role="body">' + local.html + '</div>' +
        '<div data-role="wiki"></div>' +
        jumpsHtml +
        '<div data-role="handoff">' + buildHandoffHtml(handoffCtx, activeModel.id) + '</div>' +
        '<div data-role="reading"><div class="ai-loading-note">Loading live references...</div></div>' +
      '</div>';

    stream.appendChild(exchange);
    renderMath(exchange);
    stream.scrollTop = stream.scrollHeight;

    const bodyEl = exchange.querySelector('[data-role="body"]');
    const modeEl = exchange.querySelector('[data-role="mode"]');
    const bannerEl = exchange.querySelector('[data-role="banner"]');
    const wikiEl = exchange.querySelector('[data-role="wiki"]');
    const readingEl = exchange.querySelector('[data-role="reading"]');

    const needWiki = intent !== 'explain-current' && intent !== 'connect';
    const searchTopic = resolveSearchTopic(index, curIdx, query, intent, retrieval);

    // Decoupled async live references (strict 4.5s timeout, never blocked by any LLM)
    const wikiPromise = fetchWikipediaSummary(searchTopic, index.title, curSlide ? curSlide.title : '').catch(function () { return null; });
    const paperPromise = fetchCrossrefPapers(searchTopic, index.title).catch(function () { return []; });

    wikiPromise.then(function (wiki) {
      if (wiki && wiki.extract && needWiki && !exchange._llmApplied && wikiEl) {
        wikiEl.innerHTML =
          '<div class="ai-wiki-block">' +
            '<div class="ai-wiki-head">' +
              '<span class="ai-wiki-kicker">Reference Summary</span>' +
              '<a class="ai-inline-link" href="' + escapeHtml(wiki.url) + '" target="_blank" rel="noopener">Wikipedia: ' + escapeHtml(wiki.title) + ' ↗</a>' +
            '</div>' +
            '<p>' + escapeHtml(wiki.extract) + '</p>' +
          '</div>';
        renderMath(wikiEl);
      }
    });

    Promise.all([wikiPromise, paperPromise]).then(function (refRes) {
      if (readingEl) {
        readingEl.innerHTML = buildFurtherReadingHtml(index, curIdx, query, intent, retrieval, refRes[0], refRes[1]);
      }
    });

    // Optional live LLM enhancement (strict timeout; never blocks instant slide answer or references)
    if (useByok || useChrome) {
      const sysPrompt = buildSystemPrompt(index, curIdx, retrieval);
      const llmCall = useByok
        ? queryByokLlm(activeModel.apiKeyId, apiKey, sysPrompt, query)
        : queryChromeAi(sysPrompt, query);

      llmCall.then(function (llmText) {
        if (bannerEl) bannerEl.remove();
        if (llmText && bodyEl) {
          exchange._llmApplied = true;
          bodyEl.innerHTML = renderMarkdownLite(llmText);
          renderMath(bodyEl);
          if (wikiEl) wikiEl.innerHTML = '';
        } else if (modeEl) {
          modeEl.textContent = 'Slides · ' + activeModel.label;
        }
      }).catch(function () {
        if (bannerEl) {
          bannerEl.className = 'ai-live-banner is-muted';
          bannerEl.textContent = activeModel.label + ' did not respond in time; showing slide answer.';
        }
        if (modeEl) modeEl.textContent = 'Slides · ' + activeModel.label;
      });
    }
  }

  function wireEvents() {
    const toggleBtn = document.getElementById('btn-ask-ai');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        setDrawerOpen(!state.isOpen);
      });
    }

    // Close Ask AI if user clicks Symbols, Grid, or Help buttons
    ['btn-symbols', 'btn-overview', 'btn-help'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', function () {
          if (state.isOpen) setDrawerOpen(false);
        });
      }
    });

    const closeBtn = document.getElementById('btn-close-ask-ai');
    if (closeBtn) closeBtn.addEventListener('click', function () { setDrawerOpen(false); });

    const modelSel = document.getElementById('ai-model-select');
    const settingsBtn = document.getElementById('btn-ai-settings');
    const provSel = document.getElementById('ai-provider-select');
    const keyInp = document.getElementById('ai-key-input');
    const statusEl = document.getElementById('ai-settings-status');

    function syncApiInputs() {
      if (!provSel || !keyInp) return;
      const prov = provSel.value || state.prefs.apiProvider || 'gemini';
      keyInp.value = (state.prefs.apiKeys && state.prefs.apiKeys[prov]) || '';
    }

    if (provSel) {
      provSel.value = state.prefs.apiProvider || 'gemini';
      syncApiInputs();
      provSel.addEventListener('change', function () {
        state.prefs.apiProvider = provSel.value;
        syncApiInputs();
        if (statusEl) statusEl.textContent = '';
      });
    }

    if (modelSel) {
      modelSel.addEventListener('change', function () {
        const nextId = getModelDef(modelSel.value).id;
        state.prefs.model = nextId;
        savePrefs();
        syncModelSelectOptions();
        refreshOpenHandoffs();

        const mDef = getModelDef(nextId);
        if (nextId === 'openrouter' && !getApiKeyForModel(mDef)) {
          if (provSel) provSel.value = 'openrouter';
          state.prefs.apiProvider = 'openrouter';
          syncApiInputs();
          setSettingsOpen(true);
          if (statusEl) statusEl.textContent = 'Paste an OpenRouter API key below for direct live replies.';
        }
      });
    }

    if (settingsBtn) {
      settingsBtn.addEventListener('click', function () {
        setSettingsOpen(!state.settingsOpen);
      });
    }

    const saveKeyBtn = document.getElementById('btn-ai-save-key');
    if (saveKeyBtn) {
      saveKeyBtn.addEventListener('click', function () {
        const prov = provSel ? provSel.value : 'gemini';
        const val = keyInp ? keyInp.value.trim() : '';
        state.prefs.apiProvider = prov;
        state.prefs.apiKeys[prov] = val;
        if (val && API_PROVIDER_MODEL_MAP[prov]) {
          state.prefs.model = API_PROVIDER_MODEL_MAP[prov];
        }
        savePrefs();
        syncModelSelectOptions();
        refreshOpenHandoffs();
        if (statusEl) {
          statusEl.textContent = val
            ? ('Saved in this browser (' + getActiveModeLabel() + ').')
            : 'No key entered. Using ' + getActiveModeLabel() + '.';
        }
      });
    }

    const clearKeyBtn = document.getElementById('btn-ai-clear-key');
    if (clearKeyBtn) {
      clearKeyBtn.addEventListener('click', function () {
        const prov = provSel ? provSel.value : 'gemini';
        state.prefs.apiKeys[prov] = '';
        if (keyInp) keyInp.value = '';
        if (API_PROVIDER_MODEL_MAP[prov] === state.prefs.model) {
          state.prefs.model = DEFAULT_MODEL_ID;
        }
        savePrefs();
        syncModelSelectOptions();
        refreshOpenHandoffs();
        if (statusEl) statusEl.textContent = 'Cleared. Using ' + getActiveModeLabel() + '.';
      });
    }

    const form = document.getElementById('ai-form');
    const input = document.getElementById('ai-input');
    if (form && input) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const val = input.value.trim();
        if (!val) return;
        input.value = '';
        input.style.height = 'auto';
        handleAsk(val);
      });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          form.dispatchEvent(new Event('submit', { cancelable: true }));
        }
      });
    }

    const clearChatBtn = document.getElementById('btn-ai-clear-chat');
    if (clearChatBtn) {
      clearChatBtn.addEventListener('click', function () {
        renderWelcome();
      });
    }

    const stream = document.getElementById('ai-stream');
    if (stream) {
      stream.addEventListener('click', function (e) {
        const chip = e.target.closest('[data-ai-prompt]');
        if (chip) {
          handleAsk(chip.getAttribute('data-ai-prompt'));
          return;
        }
        const jumpBtn = e.target.closest('[data-jump-slide]');
        if (jumpBtn) {
          const targetIdx = parseInt(jumpBtn.getAttribute('data-jump-slide'), 10);
          if (!isNaN(targetIdx)) {
            goToSlide(targetIdx);
            setTimeout(updateContextBar, 60);
          }
          return;
        }
        const gemBtn = e.target.closest('[data-gemini-copy]');
        if (gemBtn) {
          const prompt = gemBtn.getAttribute('data-gemini-copy') || '';
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(prompt).catch(function () {});
          }
          const orig = gemBtn.textContent;
          gemBtn.textContent = 'Copied! Opening Gemini ↗';
          window.open('https://gemini.google.com/app', '_blank', 'noopener');
          setTimeout(function () { gemBtn.textContent = orig; }, 2400);
        }
      });
    }

    // Keyboard shortcuts: I to toggle Ask AI, Escape to close
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.isOpen) {
        e.preventDefault();
        setDrawerOpen(false);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
      if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        setDrawerOpen(!state.isOpen);
      }
    });

    // Observe slide changes so context bar & suggestions always stay live
    const counter = document.getElementById('slide-counter');
    if (counter && typeof MutationObserver === 'function') {
      const obs = new MutationObserver(function () {
        if (state.isOpen) updateContextBar();
      });
      obs.observe(counter, { childList: true, characterData: true, subtree: true });
    }
    window.addEventListener('hashchange', function () {
      if (state.isOpen) setTimeout(updateContextBar, 60);
    });
  }

  function init() {
    loadPrefs();
    injectDrawerDom();
    wireEvents();
    detectChromeAi().then(function () {
      updateContextBar();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.SlideAskAI = {
    open: function () { setDrawerOpen(true); },
    close: function () { setDrawerOpen(false); },
    ask: handleAsk,
    setModel: function (modelId) {
      state.prefs.model = getModelDef(modelId).id;
      savePrefs();
      syncModelSelectOptions();
      refreshOpenHandoffs();
    },
    getModel: function () { return state.prefs.model; },
    _test: {
      extractCoreTerm: extractCoreTerm,
      detectIntent: detectIntent,
      buildDeckIndex: buildDeckIndex,
      retrieveFromDeck: retrieveFromDeck,
      latexToPlain: latexToPlain,
      MODEL_CATALOG: MODEL_CATALOG
    }
  };
})();
