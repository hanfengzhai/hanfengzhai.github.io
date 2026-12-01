/* ==========================================================================
   Paper Assistant ("Ask AI") for Publications
   Declarative paper knowledge loaded from /data/papers-ai.json with automatic
   DOM fallback, shared model/API preferences with slide decks (Google AI
   default), live Wikipedia/Crossref references, and 1-click multi-model handoff.
   ========================================================================== */
(function () {
  'use strict';

  var DATA_URL = '/data/papers-ai.json?v=3';
  var STORAGE_KEY = 'slide_ask_ai_prefs_v2';
  var DEFAULT_MODEL_ID = 'google';
  var KATEX_CDNS = [
    'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/',
    'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.11/'
  ];
  var KATEX_RENDER_OPTIONS = {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '\\[', right: '\\]', display: true },
      { left: '$', right: '$', display: false },
      { left: '\\(', right: '\\)', display: false }
    ],
    ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
    ignoredClasses: ['katex', 'katex-display', 'katex-mathml', 'katex-html'],
    throwOnError: false,
    strict: 'ignore',
    output: 'htmlAndMathml'
  };
  var LATEX_PLAIN_MAP = {
    alpha: 'alpha', beta: 'beta', gamma: 'gamma', delta: 'delta',
    epsilon: 'epsilon', varepsilon: 'epsilon', zeta: 'zeta', eta: 'eta',
    theta: 'theta', vartheta: 'theta', iota: 'iota', kappa: 'kappa',
    lambda: 'lambda', mu: 'mu', nu: 'nu', xi: 'xi', pi: 'pi', rho: 'rho',
    sigma: 'sigma', tau: 'tau', upsilon: 'upsilon', phi: 'phi', varphi: 'phi',
    chi: 'chi', psi: 'psi', omega: 'omega', Gamma: 'Gamma', Delta: 'Delta',
    Theta: 'Theta', Lambda: 'Lambda', Xi: 'Xi', Pi: 'Pi', Sigma: 'Sigma',
    Phi: 'Phi', Psi: 'Psi', Omega: 'Omega', nabla: 'nabla', partial: 'partial',
    infty: 'infinity', times: 'x', cdot: 'dot', sim: '', approx: 'approx'
  };

  var MODEL_CATALOG = [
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

  var API_PROVIDER_MODEL_MAP = {
    gemini: 'gemini',
    openai: 'chatgpt',
    openrouter: 'openrouter'
  };

  var STOP_WORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'what', 'why', 'how', 'when', 'where', 'which', 'who', 'whom', 'whose',
    'do', 'does', 'did', 'can', 'could', 'would', 'should', 'will', 'shall',
    'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'about',
    'into', 'through', 'between', 'under', 'over', 'and', 'or', 'but', 'if',
    'then', 'so', 'than', 'that', 'this', 'these', 'those', 'it', 'its',
    'they', 'them', 'their', 'we', 'our', 'you', 'your', 'me', 'my',
    'paper', 'study', 'work', 'article', 'authors', 'explain', 'tell',
    'simply', 'brief', 'short', 'please', 'more', 'used', 'use', 'using'
  ]);

  var state = {
    isOpen: false,
    settingsOpen: false,
    catalog: null,
    catalogPromise: null,
    katexPromise: null,
    siteOrigin: 'https://hanfengzhai.com',
    activePaper: null,
    triggerBtn: null,
    chromeAiAvailable: false,
    prefs: {
      model: DEFAULT_MODEL_ID,
      apiProvider: 'gemini',
      apiKeys: { gemini: '', openai: '', openrouter: '' }
    }
  };

  function getModelDef(id) {
    for (var i = 0; i < MODEL_CATALOG.length; i++) {
      if (MODEL_CATALOG[i].id === id) return MODEL_CATALOG[i];
    }
    return MODEL_CATALOG[0];
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fetchWithTimeout(url, options, timeoutMs) {
    var ms = timeoutMs || 4500;
    if (typeof AbortController !== 'function') {
      return withTimeout(fetch(url, options || {}), ms);
    }
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, ms);
    var opts = Object.assign({}, options || {}, { signal: ctrl.signal });
    return fetch(url, opts).finally(function () {
      clearTimeout(timer);
    });
  }

  function withTimeout(promise, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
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

  function latexToPlain(str) {
    var s = String(str || '');
    s = s.replace(/\$\$?/g, ' ').replace(/\\\[|\\\]|\\\(|\\\)/g, ' ');
    s = s.replace(/\\(?:mathbf|boldsymbol|mathrm|mathcal|mathbb|text|operatorname|hat|bar|tilde|dot|vec|overline|underline)\{([^}]*)\}/g, ' $1 ');
    s = s.replace(/\\([A-Za-z]+)/g, function (_, cmd) {
      return ' ' + (LATEX_PLAIN_MAP.hasOwnProperty(cmd) ? LATEX_PLAIN_MAP[cmd] : cmd) + ' ';
    });
    s = s.replace(/[{}_^\\]/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }

  function loadStylesheetOnce(href) {
    if (!href || !document.head) return;
    if (document.querySelector('link[rel="stylesheet"][href="' + href + '"]')) return;
    if (document.querySelector('link[rel="stylesheet"][href*="katex"][data-loaded="1"]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.crossOrigin = 'anonymous';
    link.onload = function () { link.setAttribute('data-loaded', '1'); };
    link.onerror = function () { if (link.parentNode) link.parentNode.removeChild(link); };
    document.head.appendChild(link);
  }

  function loadScriptOnce(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing) {
        if (existing.getAttribute('data-loaded') === '1') {
          resolve();
          return;
        }
        existing.addEventListener('load', function () { resolve(); }, { once: true });
        existing.addEventListener('error', function () { reject(new Error('Failed to load ' + src)); }, { once: true });
        return;
      }
      var script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.onload = function () {
        script.setAttribute('data-loaded', '1');
        resolve();
      };
      script.onerror = function () {
        reject(new Error('Failed to load ' + src));
      };
      document.head.appendChild(script);
    });
  }

  function loadKatexFromBase(baseUrl) {
    loadStylesheetOnce(baseUrl + 'katex.min.css');
    var coreReady = (typeof window.katex !== 'undefined')
      ? Promise.resolve()
      : loadScriptOnce(baseUrl + 'katex.min.js');
    return coreReady.then(function () {
      if (typeof window.renderMathInElement === 'function') return true;
      return loadScriptOnce(baseUrl + 'contrib/auto-render.min.js').then(function () {
        return typeof window.renderMathInElement === 'function';
      });
    });
  }

  function ensureKatexLoaded() {
    if (typeof window.katex !== 'undefined' && typeof window.renderMathInElement === 'function') {
      loadStylesheetOnce(KATEX_CDNS[0] + 'katex.min.css');
      return Promise.resolve(true);
    }
    if (state.katexPromise) return state.katexPromise;
    state.katexPromise = loadKatexFromBase(KATEX_CDNS[0])
      .catch(function () {
        return loadKatexFromBase(KATEX_CDNS[1]);
      })
      .catch(function () {
        state.katexPromise = null;
        return false;
      });
    return state.katexPromise;
  }

  function renderMathNow(el) {
    if (!el || typeof window.renderMathInElement !== 'function') return;
    try {
      window.renderMathInElement(el, KATEX_RENDER_OPTIONS);
    } catch (e) {}
  }

  function renderMath(el) {
    if (!el) return;
    if (typeof window.renderMathInElement === 'function') {
      renderMathNow(el);
      return;
    }
    ensureKatexLoaded().then(function (ok) {
      if (ok && el && el.isConnected) {
        renderMathNow(el);
      }
    });
  }

  function tokenize(str) {
    return latexToPlain(str)
      .toLowerCase()
      .replace(/[^a-z0-9²³]+/g, ' ')
      .split(/\s+/)
      .filter(function (w) { return w.length > 1 && !STOP_WORDS.has(w); });
  }

  function loadCatalog() {
    if (state.catalog) return Promise.resolve(state.catalog);
    if (state.catalogPromise) return state.catalogPromise;
    state.catalogPromise = fetchWithTimeout(DATA_URL, { headers: { Accept: 'application/json' } }, 4500)
      .then(function (res) {
        if (!res.ok) throw new Error('catalog load failed');
        return res.json();
      })
      .then(function (data) {
        if (data && data.siteOrigin) state.siteOrigin = data.siteOrigin;
        state.catalog = (data && data.papers) ? data.papers : {};
        return state.catalog;
      })
      .catch(function () {
        state.catalog = {};
        return state.catalog;
      });
    return state.catalogPromise;
  }

  function extractPaperFromDom(btn) {
    var container = btn.closest('article.paper-item, li');
    var titleEl = container ? container.querySelector('.paper-title a, .research-paper-title a, .paper-title, .research-paper-title') : null;
    var authorsEl = container ? container.querySelector('.paper-authors, .research-paper-authors') : null;
    var venueEl = container ? container.querySelector('.paper-venue, .research-paper-venue') : null;
    var tldrEl = container ? container.querySelector('.paper-tldr-body p') : null;
    var bibEl = container ? container.querySelector('.paper-cite-code') : null;

    var title = titleEl ? titleEl.textContent.trim() : 'Research Paper';
    var authors = authorsEl ? authorsEl.textContent.replace(/\s+/g, ' ').trim() : '';
    var venue = venueEl ? venueEl.textContent.replace(/\s+/g, ' ').trim() : '';
    var tldr = tldrEl ? tldrEl.textContent.replace(/\s+/g, ' ').trim() : '';

    var doiUrl = '';
    var arxivUrl = '';
    var pdfPath = '';
    if (container) {
      var links = container.querySelectorAll('a[href]');
      links.forEach(function (a) {
        var href = a.getAttribute('href') || '';
        var label = a.textContent.trim().toLowerCase();
        if (!doiUrl && (label === 'doi' || href.indexOf('doi.org/') !== -1 && href.indexOf('arXiv') === -1)) {
          doiUrl = href;
        }
        if (!arxivUrl && (label === 'arxiv' || href.indexOf('arxiv.org') !== -1 || href.indexOf('arXiv') !== -1)) {
          arxivUrl = href;
        }
        if (!pdfPath && (label === 'pdf' || href.toLowerCase().slice(-4) === '.pdf')) {
          pdfPath = href;
        }
      });
    }

    var doi = '';
    if (doiUrl && doiUrl.indexOf('doi.org/') !== -1) {
      doi = doiUrl.split('doi.org/')[1].replace(/^\/+/, '');
    } else if (bibEl) {
      var mDoi = (bibEl.textContent || '').match(/DOI\s*=\s*\{([^}]+)\}/i);
      if (mDoi) doi = mDoi[1].trim();
    }

    var yearMatch = (venue + ' ' + (bibEl ? bibEl.textContent : '')).match(/\b(20\d{2})\b/);
    var year = yearMatch ? Number(yearMatch[1]) : '';

    return {
      id: btn.getAttribute('data-paper-ai') || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32),
      title: title,
      shortTitle: title.length > 42 ? title.slice(0, 40).trim() + '…' : title,
      authors: authors,
      venue: venue,
      shortVenue: venue ? venue.split(/[,\d(]/)[0].trim().slice(0, 16) : 'Paper',
      year: year,
      theme: '',
      doi: doi,
      doiUrl: doiUrl || (doi ? ('https://doi.org/' + doi) : ''),
      arxivUrl: arxivUrl,
      pdfPath: pdfPath,
      tldr: tldr,
      problem: '',
      methods: '',
      findings: [],
      glossary: [],
      suggestedQuestions: [
        'Summarize this paper simply',
        'What problem does this paper solve?',
        'What methods and findings are reported?',
        'Related literature for further reading'
      ]
    };
  }

  function resolvePaper(paperId, btn) {
    var fallback = btn ? extractPaperFromDom(btn) : null;
    if (state.catalog && paperId && state.catalog[paperId]) {
      var rec = Object.assign({}, state.catalog[paperId]);
      if (fallback) {
        if (!rec.pdfPath && fallback.pdfPath) rec.pdfPath = fallback.pdfPath;
        if (!rec.doiUrl && fallback.doiUrl) rec.doiUrl = fallback.doiUrl;
        if (!rec.arxivUrl && fallback.arxivUrl) rec.arxivUrl = fallback.arxivUrl;
      }
      return rec;
    }
    return fallback;
  }

  function getAbsolutePdfUrl(paper) {
    if (!paper || !paper.pdfPath) return '';
    if (/^https?:\/\//i.test(paper.pdfPath)) return paper.pdfPath;
    var origin = (window.location && /^https?:$/i.test(window.location.protocol))
      ? window.location.origin
      : state.siteOrigin;
    return origin.replace(/\/$/, '') + '/' + paper.pdfPath.replace(/^\/+/, '');
  }

  function hasAnyApiKey() {
    var keys = state.prefs.apiKeys || {};
    return Boolean(keys.gemini || keys.openai || keys.openrouter);
  }

  function getApiKeyForModel(modelDef) {
    if (!modelDef || !modelDef.apiKeyId) return '';
    return (state.prefs.apiKeys && state.prefs.apiKeys[modelDef.apiKeyId]) || '';
  }

  function loadPrefs() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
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
    var mDef = getModelDef(state.prefs.model);
    if (mDef.apiKeyId && getApiKeyForModel(mDef)) {
      return mDef.label + ' Live';
    }
    return mDef.label;
  }

  function detectChromeAi() {
    return new Promise(function (resolve) {
      try {
        if (typeof window.LanguageModel !== 'undefined' && typeof window.LanguageModel.availability === 'function') {
          window.LanguageModel.availability().then(function (avail) {
            state.chromeAiAvailable = (avail === 'available' || avail === 'readily');
            resolve(state.chromeAiAvailable);
          }).catch(function () { resolve(false); });
          return;
        }
        if (window.ai && window.ai.languageModel && typeof window.ai.languageModel.capabilities === 'function') {
          window.ai.languageModel.capabilities().then(function (cap) {
            state.chromeAiAvailable = Boolean(cap && cap.available === 'readily');
            resolve(state.chromeAiAvailable);
          }).catch(function () { resolve(false); });
          return;
        }
      } catch (e) {}
      resolve(false);
    });
  }

  function detectIntent(query) {
    var q = latexToPlain(query).toLowerCase();
    if (/\b(equation|equations|formula|formulas|latex|math|mathematical|symbol|symbols|governing|ode|pde|derivation|expression)\b/.test(q)) return 'equations';
    if (/\b(summar|overview|tldr|tl;dr|about|simply|plain english|takeaway|gist)\b/.test(q)) return 'summary';
    if (/\b(problem|motivat|why|gap|challenge|goal)\b/.test(q) && !/\bwhy do\b/.test(q)) return 'problem';
    if (/\b(method|approach|how does|how do|model|algorithm|simulat|framework|train|architect|comput)\b/.test(q)) return 'methods';
    if (/\b(finding|result|conclus|discover|accuracy|speedup|improv|quantit|how much|compare|versus|vs\.?|limit|weakness)\b/.test(q)) return 'findings';
    if (/\b(read|reference|cite|related|literature|further|follow[- ]?up)\b/.test(q)) return 'reading';
    return 'general';
  }

  function normPhrase(str) {
    return latexToPlain(str).toLowerCase().replace(/[-–—]/g, ' ').replace(/[^a-z0-9²³\s]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function matchGlossary(paper, query) {
    var list = (paper && paper.glossary) || [];
    if (!list.length) return [];
    var qNorm = normPhrase(query);
    var qTokens = tokenize(query);
    var scored = [];

    list.forEach(function (item) {
      var score = 0;
      var termNorm = normPhrase(item.term);
      var termNoParen = normPhrase(String(item.term || '').replace(/\([^)]*\)/g, ' '));
      if (termNorm && qNorm.indexOf(termNorm) !== -1) score += 30;
      else if (termNoParen && termNoParen.length > 4 && qNorm.indexOf(termNoParen) !== -1) score += 26;

      var bestAlias = 0;
      (item.aliases || []).forEach(function (al) {
        var alNorm = normPhrase(al);
        if (alNorm && qNorm.indexOf(alNorm) !== -1) {
          bestAlias = Math.max(bestAlias, alNorm.indexOf(' ') !== -1 ? 18 : 12);
        }
      });
      score += bestAlias;

      var headTokens = tokenize(item.term + ' ' + (item.aliases || []).join(' '));
      var expTokens = tokenize(item.explanation);
      qTokens.forEach(function (qt) {
        if (headTokens.indexOf(qt) !== -1) score += 6;
        else if (expTokens.indexOf(qt) !== -1) score += 2;
      });
      if (score >= 8) scored.push({ item: item, score: score });
    });

    scored.sort(function (a, b) { return b.score - a.score; });
    return scored;
  }

  function scoreFindings(paper, query) {
    var list = (paper && paper.findings) || [];
    var qTokens = tokenize(query);
    if (!list.length || !qTokens.length) return [];
    var scored = [];
    list.forEach(function (f) {
      var fTokens = tokenize(f);
      var hits = 0;
      qTokens.forEach(function (qt) {
        if (fTokens.indexOf(qt) !== -1) hits++;
      });
      if (hits > 0) scored.push({ text: f, hits: hits });
    });
    scored.sort(function (a, b) { return b.hits - a.hits; });
    return scored.map(function (s) { return s.text; });
  }

  function findRelatedCatalogPapers(paper) {
    if (!state.catalog || !paper) return [];
    var all = Object.keys(state.catalog).map(function (k) { return state.catalog[k]; });
    return all.filter(function (p) {
      return p.id !== paper.id && (!paper.theme || p.theme === paper.theme);
    }).slice(0, 2);
  }

  function buildEquationsHtml(paper, limit) {
    var eqs = (paper && paper.equations) || [];
    if (!eqs.length) return '';
    var maxItems = limit ? Math.min(limit, eqs.length) : eqs.length;
    var out = [];
    for (var i = 0; i < maxItems; i++) {
      var eq = eqs[i];
      if (!eq || !eq.latex) continue;
      out.push(
        '<div class="paper-ai-eq-block">' +
          (eq.label ? '<div class="paper-ai-eq-label">' + escapeHtml(eq.label) + '</div>' : '') +
          '<div class="paper-ai-eq-math">$$' + escapeHtml(eq.latex) + '$$</div>' +
        '</div>'
      );
    }
    return out.join('');
  }

  function buildLocalPaperAnswer(paper, query) {
    var intent = detectIntent(query);
    var glossScored = matchGlossary(paper, query);
    var topGloss = glossScored.length ? glossScored[0].item : null;
    var topGlossScore = glossScored.length ? glossScored[0].score : 0;
    var findingMatches = scoreFindings(paper, query);
    var blocks = [];

    if (intent === 'equations') {
      var eqHtml = buildEquationsHtml(paper);
      if (eqHtml) {
        blocks.push('<p><strong>Key mathematical formulation:</strong></p>');
        blocks.push(eqHtml);
      }
      if (topGloss) {
        blocks.push('<p><strong>' + escapeHtml(topGloss.term) + ':</strong> ' + escapeHtml(topGloss.explanation) + '</p>');
      } else if (paper.methods) {
        blocks.push('<p><strong>Methodology:</strong> ' + escapeHtml(paper.methods) + '</p>');
      } else if (paper.tldr) {
        blocks.push('<p><strong>Summary:</strong> ' + escapeHtml(paper.tldr) + '</p>');
      }
      return {
        html: blocks.join(''),
        searchTopic: topGloss ? latexToPlain(topGloss.term) : (paper.shortTitle || paper.title),
        needWiki: Boolean(topGloss)
      };
    }

    if (topGloss && intent !== 'summary' && intent !== 'reading' && (topGlossScore >= 16 || intent === 'general' || /\b(what is|what are|define|meaning|explain)\b/i.test(query))) {
      blocks.push('<p><strong>' + escapeHtml(topGloss.term) + ':</strong> ' + escapeHtml(topGloss.explanation) + '</p>');
      var glossEq = buildEquationsHtml(paper, 1);
      if (glossEq) blocks.push(glossEq);
      if (findingMatches.length) {
        blocks.push('<ul>' + findingMatches.slice(0, 2).map(function (f) {
          return '<li>' + escapeHtml(f) + '</li>';
        }).join('') + '</ul>');
      } else if (paper.tldr) {
        blocks.push('<p><strong>In this paper:</strong> ' + escapeHtml(paper.tldr) + '</p>');
      }
      return { html: blocks.join(''), searchTopic: latexToPlain(topGloss.term), needWiki: true };
    }

    if (intent === 'summary') {
      if (paper.tldr) {
        blocks.push('<p><strong>Summary:</strong> ' + escapeHtml(paper.tldr) + '</p>');
      }
      if (paper.problem) {
        blocks.push('<p><strong>Motivation:</strong> ' + escapeHtml(paper.problem) + '</p>');
      }
      if (paper.findings && paper.findings.length) {
        blocks.push('<ul>' + paper.findings.slice(0, 3).map(function (f) {
          return '<li>' + escapeHtml(f) + '</li>';
        }).join('') + '</ul>');
      }
      return { html: blocks.join(''), searchTopic: paper.shortTitle || paper.title, needWiki: false };
    }

    if (intent === 'problem') {
      if (paper.problem) blocks.push('<p><strong>Problem &amp; Motivation:</strong> ' + escapeHtml(paper.problem) + '</p>');
      if (paper.tldr) blocks.push('<p><strong>Core contribution:</strong> ' + escapeHtml(paper.tldr) + '</p>');
      return { html: blocks.join(''), searchTopic: paper.shortTitle || paper.title, needWiki: false };
    }

    if (intent === 'methods') {
      if (paper.methods) blocks.push('<p><strong>Methodology:</strong> ' + escapeHtml(paper.methods) + '</p>');
      var methEq = buildEquationsHtml(paper, 2);
      if (methEq) blocks.push(methEq);
      if (findingMatches.length) {
        blocks.push('<ul>' + findingMatches.slice(0, 2).map(function (f) {
          return '<li>' + escapeHtml(f) + '</li>';
        }).join('') + '</ul>');
      } else if (topGloss) {
        blocks.push('<p><strong>Key concept (' + escapeHtml(topGloss.term) + '):</strong> ' + escapeHtml(topGloss.explanation) + '</p>');
      }
      return { html: blocks.join(''), searchTopic: topGloss ? latexToPlain(topGloss.term) : paper.shortTitle, needWiki: Boolean(topGloss) };
    }

    if (intent === 'findings') {
      if (findingMatches.length) {
        blocks.push('<p><strong>Relevant findings in this paper:</strong></p>');
        blocks.push('<ul>' + findingMatches.slice(0, 4).map(function (f) {
          return '<li>' + escapeHtml(f) + '</li>';
        }).join('') + '</ul>');
      } else if (paper.findings && paper.findings.length) {
        blocks.push('<p><strong>Key quantitative findings:</strong></p>');
        blocks.push('<ul>' + paper.findings.map(function (f) {
          return '<li>' + escapeHtml(f) + '</li>';
        }).join('') + '</ul>');
      } else if (paper.tldr) {
        blocks.push('<p>' + escapeHtml(paper.tldr) + '</p>');
      }
      return { html: blocks.join(''), searchTopic: paper.shortTitle || paper.title, needWiki: false };
    }

    if (intent === 'reading') {
      blocks.push('<p>Direct links to this paper (PDF, DOI, arXiv) and related literature appear below. You can also launch Google AI or another model with the paper context.</p>');
      return { html: blocks.join(''), searchTopic: paper.shortTitle || paper.title, needWiki: false };
    }

    // General question: combine highest-relevance paper matches
    if (findingMatches.length) {
      blocks.push('<p><strong>From this paper:</strong></p>');
      blocks.push('<ul>' + findingMatches.slice(0, 3).map(function (f) {
        return '<li>' + escapeHtml(f) + '</li>';
      }).join('') + '</ul>');
      if (paper.methods && tokenize(paper.methods).some(function (w) { return tokenize(query).indexOf(w) !== -1; })) {
        blocks.push('<p><strong>Method context:</strong> ' + escapeHtml(paper.methods) + '</p>');
      }
    } else if (paper.tldr) {
      blocks.push('<p><strong>Paper overview:</strong> ' + escapeHtml(paper.tldr) + '</p>');
      if (paper.methods) blocks.push('<p><strong>Methods:</strong> ' + escapeHtml(paper.methods) + '</p>');
    } else {
      blocks.push('<p>Launch Google AI or another model below with this paper&#39;s citation and links preloaded to explore <strong>' + escapeHtml(query) + '</strong> in depth.</p>');
    }

    var coreTokens = tokenize(query);
    return {
      html: blocks.join(''),
      searchTopic: coreTokens.length ? coreTokens.slice(0, 4).join(' ') : (paper.shortTitle || paper.title),
      needWiki: coreTokens.length > 0 && coreTokens.length <= 4
    };
  }

  function buildPaperPrompt(paper, query, isShort) {
    var absPdf = getAbsolutePdfUrl(paper);
    var lines = [];
    lines.push('Paper: "' + paper.title + '"');
    if (paper.authors) lines.push('Authors: ' + paper.authors);
    if (paper.venue) lines.push('Venue: ' + paper.venue);
    if (paper.doiUrl) lines.push('DOI: ' + paper.doiUrl);
    else if (paper.doi) lines.push('DOI: https://doi.org/' + paper.doi);
    if (paper.arxivUrl) lines.push('arXiv: ' + paper.arxivUrl);
    if (absPdf) lines.push('PDF: ' + absPdf);
    if (paper.tldr) lines.push('Summary: ' + paper.tldr);
    if (!isShort) {
      if (paper.methods) lines.push('Methods: ' + paper.methods);
      if (paper.findings && paper.findings.length) {
        lines.push('Key findings: ' + paper.findings.slice(0, 3).join(' '));
      }
    }
    lines.push('');
    lines.push('Question: ' + (query || 'Summarize the key contributions, methods, and main findings of this paper clearly and concisely.'));
    lines.push('Please give a concise, accurate explanation grounded in this paper.');
    return lines.join('\n');
  }

  function buildHandoffContext(paper, query) {
    var q = String(query || '').trim();
    var prompt = buildPaperPrompt(paper, q, false);
    var shortPrompt = buildPaperPrompt(paper, q, true);
    var googleParts = [];
    if (q) googleParts.push(q);
    googleParts.push('"' + paper.title + '"');
    if (paper.shortVenue) googleParts.push(paper.shortVenue);
    if (paper.year) googleParts.push(String(paper.year));
    if (paper.doi) googleParts.push(paper.doi);
    return {
      prompt: prompt,
      shortPrompt: shortPrompt,
      googleQ: googleParts.join(' ')
    };
  }

  function renderHandoffButton(mDef, ctx, isPrimary, customPrimaryLabel) {
    var cls = isPrimary ? 'paper-ai-handoff-btn is-primary' : 'paper-ai-handoff-btn';
    var text = isPrimary ? ((customPrimaryLabel || ('Ask ' + mDef.label)) + ' ↗') : (mDef.label + ' ↗');
    if (mDef.copyPrompt) {
      return '<button type="button" class="' + cls + '" data-paper-gemini-copy="' + escapeHtml(ctx.prompt) + '">' + escapeHtml(text) + '</button>';
    }
    return '<a class="' + cls + '" href="' + escapeHtml(mDef.buildUrl(ctx)) + '" target="_blank" rel="noopener">' + escapeHtml(text) + '</a>';
  }

  function buildHandoffHtml(ctx, activeModelId, customPrimaryPrefix) {
    var selected = getModelDef(activeModelId || state.prefs.model);
    var primary = selected.handoff ? selected : getModelDef(DEFAULT_MODEL_ID);
    var others = MODEL_CATALOG.filter(function (m) {
      return m.handoff && m.id !== primary.id;
    });
    var primaryLabel = customPrimaryPrefix ? (customPrimaryPrefix + ' ' + primary.label) : ('Ask ' + primary.label);

    return (
      '<div class="paper-ai-handoff-block">' +
        '<div class="paper-ai-handoff-bar">' +
          renderHandoffButton(primary, ctx, true, primaryLabel) +
          '<details class="paper-ai-other-models">' +
            '<summary class="paper-ai-other-summary">Other models</summary>' +
            '<div class="paper-ai-handoff-row">' +
              others.map(function (m) { return renderHandoffButton(m, ctx, false); }).join('') +
            '</div>' +
          '</details>' +
        '</div>' +
      '</div>'
    );
  }

  function fetchWikipediaSummary(topic) {
    var clean = latexToPlain(topic).trim();
    if (!clean || clean.length < 2) return Promise.resolve(null);
    var searchUrl = 'https://en.wikipedia.org/w/api.php?action=opensearch&search=' + encodeURIComponent(clean) + '&limit=1&format=json&origin=*';
    return fetchWithTimeout(searchUrl, { headers: { Accept: 'application/json' } }, 4500)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (arr) {
        if (!arr || !arr[1] || !arr[1][0]) return null;
        var title = arr[1][0];
        var sumUrl = 'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title.replace(/\s+/g, '_'));
        return fetchWithTimeout(sumUrl, { headers: { Accept: 'application/json' } }, 4500)
          .then(function (r2) { return r2.ok ? r2.json() : null; })
          .then(function (data) {
            if (!data || !data.extract || data.type === 'disambiguation') return null;
            return {
              title: data.title || title,
              extract: data.extract.length > 340 ? data.extract.slice(0, 338).trim() + '…' : data.extract,
              url: (data.content_urls && data.content_urls.desktop && data.content_urls.desktop.page) || ('https://en.wikipedia.org/wiki/' + encodeURIComponent(title.replace(/\s+/g, '_')))
            };
          });
      })
      .catch(function () { return null; });
  }

  function fetchCrossrefRelated(topic, paperTitle, excludeDoi) {
    var baseTitle = String(paperTitle || '').trim();
    var cleanTopic = String(topic || '').trim();
    var queryStr = cleanTopic && baseTitle && cleanTopic.toLowerCase() !== baseTitle.toLowerCase()
      ? (cleanTopic + ' ' + baseTitle)
      : (baseTitle || cleanTopic);
    if (!queryStr || queryStr.length < 3) return Promise.resolve([]);
    var domainTokens = tokenize(baseTitle + ' ' + cleanTopic).filter(function (w) { return w.length >= 4; });
    var url = 'https://api.crossref.org/works?query.bibliographic=' + encodeURIComponent(queryStr) + '&rows=6&select=DOI,title,author,published-print,published-online,container-title';
    return fetchWithTimeout(url, { headers: { Accept: 'application/json' } }, 4500)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var items = (data && data.message && data.message.items) || [];
        var excl = String(excludeDoi || '').toLowerCase();
        var out = [];
        for (var i = 0; i < items.length && out.length < 2; i++) {
          var it = items[i];
          var doi = String(it.DOI || '');
          if (excl && doi.toLowerCase() === excl) continue;
          var t = Array.isArray(it.title) ? it.title[0] : (it.title || '');
          if (!t || !doi) continue;
          if (domainTokens.length) {
            var tTokens = tokenize(t);
            var overlap = domainTokens.filter(function (dt) { return tTokens.indexOf(dt) !== -1; }).length;
            if (overlap < 1) continue;
          }
          var yr = (it['published-print'] && it['published-print']['date-parts'] && it['published-print']['date-parts'][0][0]) ||
                   (it['published-online'] && it['published-online']['date-parts'] && it['published-online']['date-parts'][0][0]) || '';
          var journal = Array.isArray(it['container-title']) ? it['container-title'][0] : '';
          out.push({
            title: t,
            url: 'https://doi.org/' + doi,
            meta: [journal, yr].filter(Boolean).join(', ')
          });
        }
        return out;
      })
      .catch(function () { return []; });
  }

  function buildFurtherReadingHtml(paper, wiki, crossrefPapers) {
    var items = [];
    if (paper.pdfPath) {
      items.push('<li class="paper-ai-reading-item"><span class="paper-ai-reading-tag">[PDF]</span><a href="' + escapeHtml(paper.pdfPath) + '" target="_blank" rel="noopener">Full paper PDF ↗</a></li>');
    }
    if (paper.doiUrl) {
      items.push('<li class="paper-ai-reading-item"><span class="paper-ai-reading-tag">[DOI]</span><a href="' + escapeHtml(paper.doiUrl) + '" target="_blank" rel="noopener">' + escapeHtml(paper.doi || 'Publisher page') + ' ↗</a></li>');
    }
    if (paper.arxivUrl) {
      items.push('<li class="paper-ai-reading-item"><span class="paper-ai-reading-tag">[arXiv]</span><a href="' + escapeHtml(paper.arxivUrl) + '" target="_blank" rel="noopener">Preprint on arXiv ↗</a></li>');
    }
    if (wiki && wiki.url) {
      items.push('<li class="paper-ai-reading-item"><span class="paper-ai-reading-tag">[Wiki]</span><a href="' + escapeHtml(wiki.url) + '" target="_blank" rel="noopener">' + escapeHtml(wiki.title) + ' ↗</a></li>');
    }
    (crossrefPapers || []).forEach(function (p) {
      items.push('<li class="paper-ai-reading-item"><span class="paper-ai-reading-tag">[Ref]</span><a href="' + escapeHtml(p.url) + '" target="_blank" rel="noopener">' + escapeHtml(p.title) + ' ↗</a>' + (p.meta ? ' (' + escapeHtml(p.meta) + ')' : '') + '</li>');
    });
    var scholarUrl = 'https://scholar.google.com/scholar?q=' + encodeURIComponent('"' + paper.title + '"');
    items.push('<li class="paper-ai-reading-item"><span class="paper-ai-reading-tag">[Scholar]</span><a href="' + escapeHtml(scholarUrl) + '" target="_blank" rel="noopener">Google Scholar &amp; citing works ↗</a></li>');

    return (
      '<div class="paper-ai-reading-block">' +
        '<div class="paper-ai-section-label">Paper Links &amp; Further Reading</div>' +
        '<ul class="paper-ai-reading-list">' + items.join('') + '</ul>' +
      '</div>'
    );
  }

  function extractMathAndCode(src) {
    var text = String(src || '');
    var tokens = [];
    var out = '';
    var i = 0;
    var n = text.length;

    function pushToken(kind, raw, content) {
      var id = tokens.length;
      tokens.push({ kind: kind, raw: raw, content: content != null ? content : raw });
      return '%%AITOK' + id + '%%';
    }

    while (i < n) {
      // Escaped dollar stays literal and never opens math
      if (text[i] === '\\' && text[i + 1] === '$') {
        out += text.slice(i, i + 2);
        i += 2;
        continue;
      }

      // Fenced code block ```...```
      if (text.slice(i, i + 3) === '```') {
        var fenceEnd = text.indexOf('```', i + 3);
        if (fenceEnd !== -1) {
          var innerCode = text.slice(i + 3, fenceEnd).replace(/^[A-Za-z0-9_+-]*\r?\n/, '').replace(/\r?\n$/, '');
          out += '\n' + pushToken('codeblock', text.slice(i, fenceEnd + 3), innerCode) + '\n';
          i = fenceEnd + 3;
          continue;
        }
      }

      // Inline code `...`
      if (text[i] === '`') {
        var tickEnd = text.indexOf('`', i + 1);
        if (tickEnd !== -1 && text.slice(i + 1, tickEnd).indexOf('\n') === -1) {
          out += pushToken('inlinecode', text.slice(i, tickEnd + 1), text.slice(i + 1, tickEnd));
          i = tickEnd + 1;
          continue;
        }
      }

      // Display math $$...$$
      if (text[i] === '$' && text[i + 1] === '$') {
        var j = i + 2;
        var foundDouble = -1;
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

      // Display math \[...\]
      if (text[i] === '\\' && text[i + 1] === '[') {
        var closeBr = text.indexOf('\\]', i + 2);
        if (closeBr !== -1) {
          out += '\n' + pushToken('displaymath', text.slice(i, closeBr + 2)) + '\n';
          i = closeBr + 2;
          continue;
        }
      }

      // Inline math \(...\)
      if (text[i] === '\\' && text[i + 1] === '(') {
        var closePar = text.indexOf('\\)', i + 2);
        if (closePar !== -1) {
          out += pushToken('inlinemath', text.slice(i, closePar + 2));
          i = closePar + 2;
          continue;
        }
      }

      // Bare LaTeX display environments \begin{equation|align|gather}...\end{...}
      if (text[i] === '\\' && text.slice(i, i + 7) === '\\begin{') {
        var envMatch = text.slice(i).match(/^\\begin\{(equation\*?|align\*?|gather\*?)\}/);
        if (envMatch) {
          var endTag = '\\end{' + envMatch[1] + '}';
          var endPos = text.indexOf(endTag, i + envMatch[0].length);
          if (endPos !== -1) {
            var rawEnv = text.slice(i, endPos + endTag.length);
            out += '\n' + pushToken('displaymath', '$$\n' + rawEnv + '\n$$') + '\n';
            i = endPos + endTag.length;
            continue;
          }
        }
      }

      // Inline math $...$ (single-line, guards against currency like $5 and $10)
      if (text[i] === '$' && text[i + 1] !== '$' && text[i + 1] && !/\s/.test(text[i + 1])) {
        var k = i + 1;
        var foundSingle = -1;
        while (k < n && text[k] !== '\n' && text[k] !== '\r') {
          if (text[k] === '\\') { k += 2; continue; }
          if (text[k] === '$') {
            var prevCh = text[k - 1];
            var nextCh = text[k + 1] || '';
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

  function renderMarkdownLite(md) {
    var extracted = extractMathAndCode(md);
    var tokens = extracted.tokens;
    var lines = extracted.text.split(/\r?\n/);
    var out = [];
    var listTag = '';

    function closeList() {
      if (listTag) {
        out.push('</' + listTag + '>');
        listTag = '';
      }
    }

    function restoreTokens(html) {
      return html.replace(/%%AITOK(\d+)%%/g, function (_, idx) {
        var tok = tokens[Number(idx)];
        if (!tok) return '';
        if (tok.kind === 'inlinecode') return '<code>' + escapeHtml(tok.content) + '</code>';
        if (tok.kind === 'codeblock') return '<pre class="paper-ai-code-block"><code>' + escapeHtml(tok.content) + '</code></pre>';
        return escapeHtml(tok.raw);
      });
    }

    function inlineFmt(s) {
      var formatted = escapeHtml(s)
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>');
      return restoreTokens(formatted);
    }

    lines.forEach(function (raw) {
      var line = raw.trim();
      if (!line) {
        closeList();
        return;
      }

      var standaloneTok = line.match(/^%%AITOK(\d+)%%$/);
      if (standaloneTok) {
        var tok = tokens[Number(standaloneTok[1])];
        if (tok && tok.kind === 'displaymath') {
          closeList();
          out.push('<div class="paper-ai-eq-block">' + escapeHtml(tok.raw) + '</div>');
          return;
        }
        if (tok && tok.kind === 'codeblock') {
          closeList();
          out.push('<pre class="paper-ai-code-block"><code>' + escapeHtml(tok.content) + '</code></pre>');
          return;
        }
      }

      var headingMatch = line.match(/^#{1,4}\s+(.*)$/);
      if (headingMatch) {
        closeList();
        out.push('<p class="paper-ai-md-heading"><strong>' + inlineFmt(headingMatch[1]) + '</strong></p>');
        return;
      }

      var ulMatch = line.match(/^[-*•]\s+(.*)$/);
      if (ulMatch) {
        if (listTag !== 'ul') {
          closeList();
          out.push('<ul>');
          listTag = 'ul';
        }
        out.push('<li>' + inlineFmt(ulMatch[1]) + '</li>');
        return;
      }

      var olMatch = line.match(/^\d+[.)]\s+(.*)$/);
      if (olMatch) {
        if (listTag !== 'ol') {
          closeList();
          out.push('<ol>');
          listTag = 'ol';
        }
        out.push('<li>' + inlineFmt(olMatch[1]) + '</li>');
        return;
      }

      closeList();
      out.push('<p>' + inlineFmt(line) + '</p>');
    });
    closeList();
    return out.join('');
  }

  function buildSystemPrompt(paper) {
    var parts = [
      'You are a concise, accurate scientific research paper assistant.',
      'Answer clearly in plain language grounded strictly in the provided paper context. Use short paragraphs or 2-4 concise bullet points.',
      'Use LaTeX with $...$ for inline math symbols and $$...$$ for display equations whenever equations or mathematical notation are helpful.',
      'Paper Title: ' + paper.title
    ];
    if (paper.authors) parts.push('Authors: ' + paper.authors);
    if (paper.venue) parts.push('Venue: ' + paper.venue);
    if (paper.tldr) parts.push('Summary: ' + paper.tldr);
    if (paper.problem) parts.push('Problem: ' + paper.problem);
    if (paper.methods) parts.push('Methods: ' + paper.methods);
    if (paper.equations && paper.equations.length) {
      parts.push('Key equations:\n' + paper.equations.map(function (eq) {
        return '- ' + (eq.label ? eq.label + ': ' : '') + '$$' + eq.latex + '$$';
      }).join('\n'));
    }
    if (paper.findings && paper.findings.length) parts.push('Findings:\n- ' + paper.findings.join('\n- '));
    if (paper.glossary && paper.glossary.length) {
      parts.push('Key terms:\n' + paper.glossary.map(function (g) { return '- ' + g.term + ': ' + g.explanation; }).join('\n'));
    }
    return parts.join('\n');
  }

  function queryChromeAi(sysPrompt, question) {
    var task = (async function () {
      if (typeof window.LanguageModel !== 'undefined' && typeof window.LanguageModel.create === 'function') {
        var session = await window.LanguageModel.create({ systemPrompt: sysPrompt });
        try { return await session.prompt(question); }
        finally { if (session && typeof session.destroy === 'function') session.destroy(); }
      }
      if (window.ai && window.ai.languageModel && typeof window.ai.languageModel.create === 'function') {
        var s2 = await window.ai.languageModel.create({ systemPrompt: sysPrompt });
        try { return await s2.prompt(question); }
        finally { if (s2 && typeof s2.destroy === 'function') s2.destroy(); }
      }
      return '';
    })();
    return withTimeout(task, 14000);
  }

  function queryByokLlm(provider, apiKey, sysPrompt, question) {
    if (provider === 'gemini') {
      var url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey);
      return fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sysPrompt }] },
          contents: [{ role: 'user', parts: [{ text: question }] }]
        })
      }, 15000).then(function (r) {
        if (!r.ok) throw new Error('Gemini error');
        return r.json();
      }).then(function (d) {
        var c = d && d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts;
        return c ? c.map(function (p) { return p.text || ''; }).join('\n').trim() : '';
      });
    }
    var endpoint = provider === 'openrouter'
      ? 'https://openrouter.ai/api/v1/chat/completions'
      : 'https://api.openai.com/v1/chat/completions';
    var model = provider === 'openrouter' ? 'google/gemini-2.0-flash-exp:free' : 'gpt-4o-mini';
    return fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: 'system', content: sysPrompt },
          { role: 'user', content: question }
        ],
        max_tokens: 420
      })
    }, 15000).then(function (r) {
      if (!r.ok) throw new Error('LLM API error');
      return r.json();
    }).then(function (d) {
      return (d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content || '').trim();
    });
  }

  function injectDrawerDom() {
    if (document.getElementById('paper-ask-ai-drawer')) return;

    var backdrop = document.createElement('div');
    backdrop.id = 'paper-ai-backdrop';
    backdrop.className = 'paper-ai-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(backdrop);

    var aside = document.createElement('aside');
    aside.id = 'paper-ask-ai-drawer';
    aside.className = 'paper-ai-drawer';
    aside.setAttribute('role', 'dialog');
    aside.setAttribute('aria-modal', 'true');
    aside.setAttribute('aria-label', 'Ask AI paper assistant');
    aside.setAttribute('aria-hidden', 'true');

    aside.innerHTML =
      '<div class="paper-ai-header">' +
        '<div>' +
          '<div class="paper-ai-kicker">Paper Assistant</div>' +
          '<h3 class="paper-ai-title">Ask AI</h3>' +
        '</div>' +
        '<div class="paper-ai-header-actions">' +
          '<button id="btn-paper-ai-settings" class="paper-ai-mini-btn" type="button" aria-expanded="false" title="Optional API key for direct live answers">API</button>' +
          '<button id="btn-close-paper-ai" class="paper-ai-close-btn" type="button" aria-label="Close Ask AI drawer">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="paper-ai-context-bar">' +
        '<div class="paper-ai-context-label">' +
          '<span class="paper-ai-context-dot" aria-hidden="true"></span>' +
          '<span id="paper-ai-context-venue" class="paper-ai-context-venue">PAPER</span>' +
          '<span id="paper-ai-context-title" class="paper-ai-context-title">Selected Paper</span>' +
        '</div>' +
        '<div class="paper-ai-model-switch">' +
          '<select id="paper-ai-model-select" class="paper-ai-model-select" aria-label="AI model"></select>' +
        '</div>' +
      '</div>' +
      '<div id="paper-ai-settings-panel" class="paper-ai-settings-panel" aria-hidden="true">' +
        '<p class="paper-ai-settings-note">Defaults to Google AI with instant paper-grounded answers and live references. Optionally save your own API key in this browser for direct live LLM replies here.</p>' +
        '<div class="paper-ai-settings-row">' +
          '<select id="paper-ai-provider-select" class="paper-ai-select" aria-label="API provider">' +
            '<option value="gemini">Google Gemini (Free API Key)</option>' +
            '<option value="openai">OpenAI / ChatGPT (API Key)</option>' +
            '<option value="openrouter">OpenRouter (Free / Paid Key)</option>' +
          '</select>' +
        '</div>' +
        '<div class="paper-ai-settings-row">' +
          '<input id="paper-ai-key-input" class="paper-ai-key-input" type="password" placeholder="Optional API key (stored locally only)" autocomplete="off" aria-label="Optional API key">' +
          '<button id="btn-paper-ai-save-key" class="paper-ai-mini-btn" type="button">Save</button>' +
          '<button id="btn-paper-ai-clear-key" class="paper-ai-mini-btn" type="button">Clear</button>' +
        '</div>' +
        '<p id="paper-ai-settings-status" class="paper-ai-settings-status"></p>' +
      '</div>' +
      '<div id="paper-ai-stream" class="paper-ai-stream"></div>' +
      '<div class="paper-ai-composer">' +
        '<form id="paper-ai-form" class="paper-ai-form">' +
          '<textarea id="paper-ai-input" class="paper-ai-input" rows="1" placeholder="Ask about this paper..." aria-label="Ask a question about this paper"></textarea>' +
          '<button id="paper-ai-submit" class="paper-ai-submit-btn" type="submit">Ask</button>' +
        '</form>' +
        '<div class="paper-ai-composer-foot">' +
          '<span id="paper-ai-composer-hint">Model: Google AI · Enter to ask</span>' +
          '<button id="btn-paper-ai-clear-chat" class="paper-ai-clear-btn" type="button" style="display:none;">Clear</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(aside);
    syncModelSelectOptions();
  }

  function syncModelSelectOptions() {
    var sel = document.getElementById('paper-ai-model-select');
    if (!sel) return;
    var current = getModelDef(state.prefs.model).id;
    var opts = MODEL_CATALOG.filter(function (m) {
      if (m.id === 'browser') return state.chromeAiAvailable || current === 'browser';
      return true;
    }).map(function (m) {
      var hasKey = Boolean(getApiKeyForModel(m));
      var suffix = hasKey ? ' · Live' : '';
      return '<option value="' + m.id + '">' + escapeHtml(m.selectLabel + suffix) + '</option>';
    });
    sel.innerHTML = opts.join('');
    sel.value = current;

    var apiBtn = document.getElementById('btn-paper-ai-settings');
    if (apiBtn) apiBtn.classList.toggle('is-configured', hasAnyApiKey());

    var hintEl = document.getElementById('paper-ai-composer-hint');
    if (hintEl) {
      var mDef = getModelDef(current);
      var live = Boolean(getApiKeyForModel(mDef));
      hintEl.textContent = (live ? 'Live API: ' : 'Model: ') + mDef.label + ' · Enter to ask';
    }
  }

  function refreshOpenHandoffs() {
    var stream = document.getElementById('paper-ai-stream');
    if (!stream) return;
    var slots = stream.querySelectorAll('[data-paper-handoff-host]');
    slots.forEach(function (host) {
      if (!host._handoffCtx) return;
      var slot = host.querySelector('[data-role="handoff"]');
      if (slot) slot.innerHTML = buildHandoffHtml(host._handoffCtx, state.prefs.model, host._handoffPrefix || '');
    });
  }

  function updateContextBar() {
    syncModelSelectOptions();
    var paper = state.activePaper;
    if (!paper) return;
    var venueEl = document.getElementById('paper-ai-context-venue');
    var titleEl = document.getElementById('paper-ai-context-title');
    if (venueEl) {
      var badge = [paper.shortVenue, paper.year].filter(Boolean).join(' · ') || 'PAPER';
      venueEl.textContent = badge;
    }
    if (titleEl) {
      titleEl.textContent = paper.shortTitle || paper.title;
      titleEl.title = paper.title;
    }
  }

  function renderWelcome() {
    var stream = document.getElementById('paper-ai-stream');
    var paper = state.activePaper;
    if (!stream || !paper) return;

    var clearBtn = document.getElementById('btn-paper-ai-clear-chat');
    if (clearBtn) clearBtn.style.display = 'none';

    var quickLinks = [];
    if (paper.pdfPath) quickLinks.push('<a href="' + escapeHtml(paper.pdfPath) + '" target="_blank" rel="noopener">[PDF ↗]</a>');
    if (paper.doiUrl) quickLinks.push('<a href="' + escapeHtml(paper.doiUrl) + '" target="_blank" rel="noopener">[DOI ↗]</a>');
    if (paper.arxivUrl) quickLinks.push('<a href="' + escapeHtml(paper.arxivUrl) + '" target="_blank" rel="noopener">[arXiv ↗]</a>');

    var chips = (paper.suggestedQuestions && paper.suggestedQuestions.length)
      ? paper.suggestedQuestions
      : ['Summarize this paper simply', 'What problem does it solve?', 'What are the main findings?', 'Related literature'];

    var quickCtx = buildHandoffContext(paper, 'Summarize the key methods and findings of this paper');

    stream.innerHTML =
      '<div class="paper-ai-welcome" data-paper-handoff-host="1">' +
        '<div class="paper-ai-paper-card">' +
          '<p class="paper-ai-paper-card-title">' + escapeHtml(paper.title) + '</p>' +
          (paper.authors || paper.venue
            ? '<p class="paper-ai-paper-card-meta">' + escapeHtml([paper.authors, paper.venue].filter(Boolean).join(' · ')) + '</p>'
            : '') +
          (quickLinks.length ? '<div class="paper-ai-paper-card-links">' + quickLinks.join('') + '</div>' : '') +
        '</div>' +
        '<p class="paper-ai-welcome-text">Ask about this paper&#39;s motivation, methods, findings, or technical terms. Grounded answers load here immediately with Google AI as default; switch models above anytime.</p>' +
        '<div class="paper-ai-suggestions">' +
          '<div class="paper-ai-section-label">Suggested questions</div>' +
          '<div class="paper-ai-chip-list">' +
            chips.map(function (c) {
              return '<button type="button" class="paper-ai-chip" data-paper-prompt="' + escapeHtml(c) + '"><span class="paper-ai-chip-label">' + escapeHtml(c) + '</span></button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div data-role="handoff">' + buildHandoffHtml(quickCtx, state.prefs.model, 'Open in') + '</div>' +
      '</div>';

    var host = stream.querySelector('[data-paper-handoff-host]');
    if (host) {
      host._handoffCtx = quickCtx;
      host._handoffPrefix = 'Open in';
    }
    renderMath(stream);
    stream.scrollTop = 0;
  }

  function handleAsk(rawQuery) {
    var query = String(rawQuery || '').trim();
    var paper = state.activePaper;
    if (!query || !paper) return;

    var stream = document.getElementById('paper-ai-stream');
    if (!stream) return;
    if (stream.querySelector('.paper-ai-welcome')) {
      stream.innerHTML = '';
    }
    var clearBtn = document.getElementById('btn-paper-ai-clear-chat');
    if (clearBtn) clearBtn.style.display = 'inline-block';

    var local = buildLocalPaperAnswer(paper, query);
    var handoffCtx = buildHandoffContext(paper, query);
    var related = findRelatedCatalogPapers(paper);

    var activeModel = getModelDef(state.prefs.model);
    var apiKey = getApiKeyForModel(activeModel);
    var useByok = Boolean(activeModel.apiKeyId && apiKey);
    var useChrome = activeModel.id === 'browser' && state.chromeAiAvailable;

    var liveBannerHtml = '';
    if (useByok) {
      liveBannerHtml = '<div class="paper-ai-live-banner" data-role="banner">Refining answer with ' + escapeHtml(activeModel.label) + ' Live...</div>';
    } else if (useChrome) {
      liveBannerHtml = '<div class="paper-ai-live-banner" data-role="banner">Refining answer with Browser AI...</div>';
    } else if (activeModel.id === 'browser' && !state.chromeAiAvailable) {
      liveBannerHtml = '<div class="paper-ai-live-banner is-muted" data-role="banner">Browser AI unavailable here; showing paper answer.</div>';
    } else if (activeModel.id === 'openrouter' && !apiKey) {
      liveBannerHtml = '<div class="paper-ai-live-banner is-muted" data-role="banner">Add an OpenRouter key via API above for live answers.</div>';
    }

    var modeBadge = useByok
      ? (activeModel.label + ' Live')
      : (useChrome ? 'Browser AI' : ('Paper · ' + activeModel.label));

    var relatedHtml = related.length
      ? '<div class="paper-ai-related">' +
          related.map(function (rp) {
            return '<button type="button" class="paper-ai-paper-pill" data-switch-paper="' + escapeHtml(rp.id) + '"><span class="paper-ai-paper-pill-text">Related: ' + escapeHtml(rp.shortTitle || rp.title) + '</span><span aria-hidden="true">→</span></button>';
          }).join('') +
        '</div>'
      : '';

    var exchange = document.createElement('div');
    exchange.className = 'paper-ai-exchange';
    exchange.setAttribute('data-paper-handoff-host', '1');
    exchange._handoffCtx = handoffCtx;
    exchange._handoffPrefix = '';
    exchange._llmApplied = false;

    exchange.innerHTML =
      '<div class="paper-ai-user-q">' + escapeHtml(query) + '</div>' +
      '<div class="paper-ai-answer-card">' +
        '<div class="paper-ai-answer-meta">' +
          '<span data-role="mode">' + escapeHtml(modeBadge) + '</span>' +
          '<span>' + escapeHtml([paper.shortVenue, paper.year].filter(Boolean).join(' · ') || 'Paper') + '</span>' +
        '</div>' +
        liveBannerHtml +
        '<div class="paper-ai-answer-body" data-role="body">' + local.html + '</div>' +
        '<div data-role="wiki"></div>' +
        relatedHtml +
        '<div data-role="handoff">' + buildHandoffHtml(handoffCtx, activeModel.id) + '</div>' +
        '<div data-role="reading"><div class="paper-ai-loading-note">Loading live references...</div></div>' +
      '</div>';

    stream.appendChild(exchange);
    renderMath(exchange);
    stream.scrollTop = stream.scrollHeight;

    var bodyEl = exchange.querySelector('[data-role="body"]');
    var modeEl = exchange.querySelector('[data-role="mode"]');
    var bannerEl = exchange.querySelector('[data-role="banner"]');
    var wikiEl = exchange.querySelector('[data-role="wiki"]');
    var readingEl = exchange.querySelector('[data-role="reading"]');

    var wikiPromise = local.needWiki
      ? fetchWikipediaSummary(local.searchTopic).catch(function () { return null; })
      : Promise.resolve(null);
    var refPromise = fetchCrossrefRelated(local.searchTopic, paper.title, paper.doi).catch(function () { return []; });

    wikiPromise.then(function (wiki) {
      if (wiki && wiki.extract && !exchange._llmApplied && wikiEl) {
        wikiEl.innerHTML =
          '<div class="paper-ai-wiki-block">' +
            '<div class="paper-ai-wiki-head">' +
              '<span class="paper-ai-section-label">Reference Summary</span>' +
              '<a class="paper-ai-inline-link" href="' + escapeHtml(wiki.url) + '" target="_blank" rel="noopener">Wikipedia: ' + escapeHtml(wiki.title) + ' ↗</a>' +
            '</div>' +
            '<p>' + escapeHtml(wiki.extract) + '</p>' +
          '</div>';
        renderMath(wikiEl);
      }
    });

    Promise.all([wikiPromise, refPromise]).then(function (res) {
      if (readingEl) {
        readingEl.innerHTML = buildFurtherReadingHtml(paper, res[0], res[1]);
      }
    });

    if (useByok || useChrome) {
      var sysPrompt = buildSystemPrompt(paper);
      var llmCall = useByok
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
          modeEl.textContent = 'Paper · ' + activeModel.label;
        }
      }).catch(function () {
        if (bannerEl) {
          bannerEl.className = 'paper-ai-live-banner is-muted';
          bannerEl.textContent = activeModel.label + ' did not respond in time; showing paper answer.';
        }
        if (modeEl) modeEl.textContent = 'Paper · ' + activeModel.label;
      });
    }
  }

  function setSettingsOpen(open) {
    var settingsBtn = document.getElementById('btn-paper-ai-settings');
    var settingsPanel = document.getElementById('paper-ai-settings-panel');
    if (!settingsBtn || !settingsPanel) return;
    state.settingsOpen = Boolean(open);
    if (state.settingsOpen) {
      var provSel = document.getElementById('paper-ai-provider-select');
      var keyInp = document.getElementById('paper-ai-key-input');
      var prov = state.prefs.apiProvider || 'gemini';
      if (provSel) provSel.value = prov;
      if (keyInp) keyInp.value = (state.prefs.apiKeys && state.prefs.apiKeys[prov]) || '';
    }
    settingsPanel.classList.toggle('is-open', state.settingsOpen);
    settingsPanel.setAttribute('aria-hidden', state.settingsOpen ? 'false' : 'true');
    settingsBtn.classList.toggle('is-active', state.settingsOpen);
    settingsBtn.setAttribute('aria-expanded', state.settingsOpen ? 'true' : 'false');
  }

  function setActiveTriggerHighlight(btn) {
    document.querySelectorAll('.paper-ask-ai-btn.is-active').forEach(function (el) {
      el.classList.remove('is-active');
    });
    if (btn) btn.classList.add('is-active');
  }

  function setDrawerOpen(open) {
    var drawer = document.getElementById('paper-ask-ai-drawer');
    var backdrop = document.getElementById('paper-ai-backdrop');
    if (!drawer) return;
    state.isOpen = Boolean(open);
    drawer.classList.toggle('is-open', state.isOpen);
    drawer.setAttribute('aria-hidden', state.isOpen ? 'false' : 'true');
    if (backdrop) {
      backdrop.classList.toggle('is-open', state.isOpen);
      backdrop.setAttribute('aria-hidden', state.isOpen ? 'false' : 'true');
    }
    if (!state.isOpen) {
      setActiveTriggerHighlight(null);
      if (state.triggerBtn && typeof state.triggerBtn.focus === 'function') {
        state.triggerBtn.focus();
      }
    } else {
      setTimeout(function () {
        var inp = document.getElementById('paper-ai-input');
        if (inp) inp.focus();
      }, 120);
    }
  }

  function openPaperAssistant(paperId, triggerBtn) {
    injectDrawerDom();
    ensureKatexLoaded();
    state.triggerBtn = triggerBtn || state.triggerBtn;
    setActiveTriggerHighlight(triggerBtn);

    // Show immediately with cached catalog or DOM fallback, then enrich if catalog finishes loading
    var initialPaper = resolvePaper(paperId, triggerBtn);
    state.activePaper = initialPaper;
    updateContextBar();
    renderWelcome();
    setDrawerOpen(true);

    if (!state.catalog) {
      loadCatalog().then(function () {
        var enriched = resolvePaper(paperId, triggerBtn);
        if (enriched && state.activePaper && state.activePaper.id === (initialPaper && initialPaper.id)) {
          state.activePaper = enriched;
          updateContextBar();
          var stream = document.getElementById('paper-ai-stream');
          if (stream && stream.querySelector('.paper-ai-welcome')) {
            renderWelcome();
          }
        }
      });
    }
  }

  function wireEvents() {
    // Delegate clicks on any Ask AI paper trigger button
    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('.paper-ask-ai-btn');
      if (trigger) {
        e.preventDefault();
        var pid = trigger.getAttribute('data-paper-ai') || '';
        if (state.isOpen && state.activePaper && state.activePaper.id === pid && state.triggerBtn === trigger) {
          setDrawerOpen(false);
          return;
        }
        openPaperAssistant(pid, trigger);
        return;
      }

      if (e.target && e.target.id === 'paper-ai-backdrop') {
        setDrawerOpen(false);
        return;
      }

      var closeBtn = e.target.closest('#btn-close-paper-ai');
      if (closeBtn) {
        setDrawerOpen(false);
        return;
      }

      var settingsBtn = e.target.closest('#btn-paper-ai-settings');
      if (settingsBtn) {
        setSettingsOpen(!state.settingsOpen);
        return;
      }

      var saveKeyBtn = e.target.closest('#btn-paper-ai-save-key');
      if (saveKeyBtn) {
        var provSel = document.getElementById('paper-ai-provider-select');
        var keyInp = document.getElementById('paper-ai-key-input');
        var statusEl = document.getElementById('paper-ai-settings-status');
        var prov = provSel ? provSel.value : 'gemini';
        var val = keyInp ? keyInp.value.trim() : '';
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
        return;
      }

      var clearKeyBtn = e.target.closest('#btn-paper-ai-clear-key');
      if (clearKeyBtn) {
        var provSel2 = document.getElementById('paper-ai-provider-select');
        var keyInp2 = document.getElementById('paper-ai-key-input');
        var statusEl2 = document.getElementById('paper-ai-settings-status');
        var prov2 = provSel2 ? provSel2.value : 'gemini';
        state.prefs.apiKeys[prov2] = '';
        if (keyInp2) keyInp2.value = '';
        if (API_PROVIDER_MODEL_MAP[prov2] === state.prefs.model) {
          state.prefs.model = DEFAULT_MODEL_ID;
        }
        savePrefs();
        syncModelSelectOptions();
        refreshOpenHandoffs();
        if (statusEl2) statusEl2.textContent = 'Cleared. Using ' + getActiveModeLabel() + '.';
        return;
      }

      var clearChatBtn = e.target.closest('#btn-paper-ai-clear-chat');
      if (clearChatBtn) {
        renderWelcome();
        return;
      }

      var chip = e.target.closest('[data-paper-prompt]');
      if (chip) {
        handleAsk(chip.getAttribute('data-paper-prompt'));
        return;
      }

      var switchPill = e.target.closest('[data-switch-paper]');
      if (switchPill) {
        var nextId = switchPill.getAttribute('data-switch-paper');
        var nextBtn = document.querySelector('.paper-ask-ai-btn[data-paper-ai="' + nextId + '"]');
        openPaperAssistant(nextId, nextBtn || state.triggerBtn);
        return;
      }

      var gemBtn = e.target.closest('[data-paper-gemini-copy]');
      if (gemBtn) {
        var prompt = gemBtn.getAttribute('data-paper-gemini-copy') || '';
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(prompt).catch(function () {});
        }
        var orig = gemBtn.textContent;
        gemBtn.textContent = 'Copied! Opening Gemini ↗';
        window.open('https://gemini.google.com/app', '_blank', 'noopener');
        setTimeout(function () { gemBtn.textContent = orig; }, 2400);
      }
    });

    document.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'paper-ai-provider-select') {
        var prov = e.target.value || 'gemini';
        state.prefs.apiProvider = prov;
        var keyInp = document.getElementById('paper-ai-key-input');
        var statusEl = document.getElementById('paper-ai-settings-status');
        if (keyInp) keyInp.value = (state.prefs.apiKeys && state.prefs.apiKeys[prov]) || '';
        if (statusEl) statusEl.textContent = '';
        return;
      }

      if (e.target && e.target.id === 'paper-ai-model-select') {
        var nextId = getModelDef(e.target.value).id;
        state.prefs.model = nextId;
        savePrefs();
        syncModelSelectOptions();
        refreshOpenHandoffs();

        var mDef = getModelDef(nextId);
        if (nextId === 'openrouter' && !getApiKeyForModel(mDef)) {
          var provSel = document.getElementById('paper-ai-provider-select');
          var keyInp2 = document.getElementById('paper-ai-key-input');
          var statusEl2 = document.getElementById('paper-ai-settings-status');
          if (provSel) provSel.value = 'openrouter';
          state.prefs.apiProvider = 'openrouter';
          if (keyInp2) keyInp2.value = state.prefs.apiKeys.openrouter || '';
          setSettingsOpen(true);
          if (statusEl2) statusEl2.textContent = 'Paste an OpenRouter API key below for direct live replies.';
        }
      }
    });

    document.addEventListener('submit', function (e) {
      if (!e.target || e.target.id !== 'paper-ai-form') return;
      e.preventDefault();
      var input = document.getElementById('paper-ai-input');
      if (!input) return;
      var val = input.value.trim();
      if (!val) return;
      input.value = '';
      input.style.height = 'auto';
      handleAsk(val);
    });

    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'paper-ai-input') {
        e.target.style.height = 'auto';
        e.target.style.height = Math.min(e.target.scrollHeight, 108) + 'px';
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.isOpen) {
        e.preventDefault();
        setDrawerOpen(false);
        return;
      }
      if (e.target && e.target.id === 'paper-ai-input' && e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        var form = document.getElementById('paper-ai-form');
        if (form) form.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });
  }

  function init() {
    loadPrefs();
    wireEvents();
    detectChromeAi().then(function () {
      syncModelSelectOptions();
    });
    // Warm the lightweight paper metadata catalog once idle
    if (document.querySelector('.paper-ask-ai-btn')) {
      loadCatalog();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.PaperAskAI = {
    open: openPaperAssistant,
    close: function () { setDrawerOpen(false); },
    ask: handleAsk,
    renderMath: renderMath,
    renderMarkdownLite: renderMarkdownLite,
    ensureKatexLoaded: ensureKatexLoaded
  };
})();
