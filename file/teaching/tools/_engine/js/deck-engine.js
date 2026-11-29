(function () {
  'use strict';

  const EduDeck = (window.EduDeck = window.EduDeck || {});
  EduDeck.labs = EduDeck.labs || {};

  const PALETTES = {
    dark: {
      theme: 'dark',
      bg: '#141413',
      bgElevated: '#1A1A18',
      surface: '#1C1C1A',
      surface2: '#242421',
      canvasBg: '#111110',
      grid: 'rgba(236, 232, 224, 0.028)',
      axis: 'rgba(236, 232, 224, 0.42)',
      text: '#ECE8DF',
      textMuted: '#9E988C',
      ink: '#E6E2D8',
      inkStrong: '#F5F2EB',
      inkMuted: '#9E988C',
      cardinal: '#D14D41',
      cardinalSoft: 'rgba(209, 77, 65, 0.16)',
      teal: '#52A391',
      tealSoft: 'rgba(82, 163, 145, 0.16)',
      amber: '#D49B38',
      amberSoft: 'rgba(212, 155, 56, 0.16)',
      blue: '#6B96C2',
      blueSoft: 'rgba(107, 150, 194, 0.16)',
      border: 'rgba(236, 232, 224, 0.14)',
      borderStrong: 'rgba(236, 232, 224, 0.28)',
      white: '#F5F2EB'
    },
    light: {
      theme: 'light',
      bg: '#F6F4EE',
      bgElevated: '#EFECE4',
      surface: '#FFFFFF',
      surface2: '#EAE6DC',
      canvasBg: '#FCFBF8',
      grid: 'rgba(26, 25, 23, 0.028)',
      axis: 'rgba(26, 25, 23, 0.42)',
      text: '#1A1917',
      textMuted: '#5C5850',
      ink: '#1A1917',
      inkStrong: '#0F0E0D',
      inkMuted: '#5C5850',
      cardinal: '#8C1515',
      cardinalSoft: 'rgba(140, 21, 21, 0.11)',
      teal: '#175E54',
      tealSoft: 'rgba(23, 94, 84, 0.11)',
      amber: '#9A5A12',
      amberSoft: 'rgba(154, 90, 18, 0.11)',
      blue: '#23538A',
      blueSoft: 'rgba(35, 83, 138, 0.11)',
      border: 'rgba(26, 25, 23, 0.14)',
      borderStrong: 'rgba(26, 25, 23, 0.28)',
      white: '#FFFFFF'
    }
  };

  const state = {
    initialized: false,
    currentIndex: 0,
    theme: 'light',
    autoplay: false,
    autoplayDurationMs: 8000,
    autoplayStartMs: 0,
    drawerOpen: false,
    drawerMode: 'slide',
    overviewOpen: false,
    helpOpen: false,
    lastInputWasPointer: false,
    slideEls: [],
    mountedLabs: new Map(),
    animLoops: new Map(),
    rafId: null,
    lastRafMs: 0,
    resizeObserver: null
  };

  EduDeck.registerLab = function (labId, factoryFn) {
    EduDeck.labs[labId] = factoryFn;
  };

  EduDeck.getThemePalette = function () {
    return PALETTES[state.theme] || PALETTES.light;
  };

  EduDeck.getState = function () {
    const deck = getDeck();
    return {
      currentIndex: state.currentIndex,
      totalSlides: (deck.slides && deck.slides.length) || 0,
      theme: state.theme,
      autoplay: state.autoplay
    };
  };

  EduDeck.renderMath = function (el) {
    if (!el || typeof window.renderMathInElement !== 'function') return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '\\[', right: '\\]', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false }
        ],
        throwOnError: false,
        strict: 'ignore',
        output: 'htmlAndMathml'
      });
    } catch (err) {
      console.warn('KaTeX render warning:', err);
    }
  };

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stripTags(str) {
    return String(str == null ? '' : str).replace(/<[^>]+>/g, '');
  }

  function getDeck() {
    return EduDeck.DECK_DATA || {
      meta: {},
      parts: {},
      slides: [],
      atlasGroups: [],
      allSymbols: [],
      references: []
    };
  }

  function getStorageKey(deck) {
    return (deck && deck.meta && deck.meta.storageKey) || 'edudeck_theme';
  }

  function getPartInfo(deck, partId, fallbackLabel) {
    if (deck && deck.parts && partId && deck.parts[partId]) {
      return deck.parts[partId];
    }
    return {
      label: fallbackLabel || '',
      shortLabel: fallbackLabel || ''
    };
  }

  function getSlideBadges(slide) {
    if (!slide) return [];
    if (Array.isArray(slide.badges)) return slide.badges;
    if (Array.isArray(slide.lectureBadges)) return slide.lectureBadges;
    return [];
  }

  function parseInitialSlide(slides) {
    const hash = window.location.hash || '';
    if (!hash || !slides || !slides.length) return 0;
    const revealMatch = hash.match(/^#\/(\d+)/);
    if (revealMatch) {
      const idx = parseInt(revealMatch[1], 10);
      return Math.max(0, Math.min(slides.length - 1, idx));
    }
    const numMatch = hash.match(/^#(\d+)$/);
    if (numMatch) {
      const idx = parseInt(numMatch[1], 10) - 1;
      return Math.max(0, Math.min(slides.length - 1, idx));
    }
    const clean = hash.replace(/^#\/?/, '');
    const byId = slides.findIndex(function (s) { return s.id === clean; });
    return byId >= 0 ? byId : 0;
  }

  function createLabApi(slideIndex) {
    return {
      getPalette: function () {
        return EduDeck.getThemePalette();
      },
      goToSlide: function (target) {
        EduDeck.goToSlide(target);
      },
      renderMath: function (el) {
        EduDeck.renderMath(el);
      },
      registerAnimationLoop: function (fn) {
        if (!state.animLoops.has(slideIndex)) {
          state.animLoops.set(slideIndex, new Set());
        }
        const bucket = state.animLoops.get(slideIndex);
        bucket.add(fn);
        ensureRafLoop();
        return function unregister() {
          bucket.delete(fn);
        };
      }
    };
  }

  function ensureRafLoop() {
    if (state.rafId !== null) return;
    state.lastRafMs = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - state.lastRafMs) / 1000));
      state.lastRafMs = now;
      const timeSec = now / 1000;

      if (!document.hidden) {
        const activeBucket = state.animLoops.get(state.currentIndex);
        if (activeBucket && activeBucket.size > 0) {
          activeBucket.forEach(function (fn) {
            try {
              fn(dt, timeSec);
            } catch (e) {
              console.error('Lab loop error:', e);
            }
          });
        }
        if (state.autoplay) {
          tickAutoplay(now);
        }
      }

      const hasLoops = Array.from(state.animLoops.values()).some(function (s) { return s.size > 0; });
      if (hasLoops || state.autoplay) {
        state.rafId = requestAnimationFrame(frame);
      } else {
        state.rafId = null;
      }
    }
    state.rafId = requestAnimationFrame(frame);
  }

  function mountLabForSlide(slideIndex) {
    const deck = getDeck();
    const slide = deck.slides[slideIndex];
    if (!slide || !slide.labId) return;
    if (state.mountedLabs.has(slideIndex)) return;

    const factory = EduDeck.labs[slide.labId];
    const slideEl = state.slideEls[slideIndex];
    if (!factory || !slideEl) return;

    const mountEl = slideEl.querySelector('.lab-mount[data-lab="' + slide.labId + '"]');
    if (!mountEl) return;

    try {
      const instance = factory(mountEl, createLabApi(slideIndex)) || {};
      state.mountedLabs.set(slideIndex, instance);
      EduDeck.renderMath(mountEl);
      if (state.resizeObserver) {
        state.resizeObserver.observe(mountEl);
      }
    } catch (err) {
      console.error('Failed to mount lab', slide.labId, err);
      mountEl.innerHTML = '<div class="lab-fallback">Interactive lab unavailable (' + escapeHtml(slide.labId) + ').</div>';
    }
  }

  function renderFlagStrip(flags) {
    if (!Array.isArray(flags) || flags.length === 0) return '';
    const pills = flags.map(function (flag) {
      if (typeof flag === 'string') {
        return '<code class="flag-pill">' + escapeHtml(flag) + '</code>';
      }
      if (!flag || !flag.text) return '';
      const cls = 'flag-pill' + (flag.accent ? ' is-accent' : '');
      const titleAttr = flag.title ? ' title="' + escapeHtml(flag.title) + '"' : '';
      return '<code class="' + cls + '"' + titleAttr + '>' + escapeHtml(flag.text) + '</code>';
    }).join('');
    return pills ? '<div class="flag-strip">' + pills + '</div>' : '';
  }

  function buildHeroSlide(slide, deck) {
    const meta = deck.meta || {};
    const heroKicker = slide.kicker || meta.kicker || '';
    const heroTag = slide.tag || meta.tag || meta.term || '';
    const heroTitle = slide.title || meta.title || '';
    const heroSubtitle = slide.subtitle || meta.subtitle || '';
    const heroAriaLabel = slide.heroAriaLabel || meta.heroAriaLabel || 'Interactive canvas';
    const heroCtaLabel = slide.ctaLabel || meta.heroCtaLabel || 'Start Deck →';
    const heroHint = slide.hint || meta.heroHint || '';
    const heroLinks = Array.isArray(slide.heroLinks)
      ? slide.heroLinks
      : (Array.isArray(meta.heroLinks) ? meta.heroLinks : []);

    const bgLabHtml = slide.labId
      ? '<div class="hero-bg-lab lab-mount" data-lab="' + escapeHtml(slide.labId) + '" aria-label="' + escapeHtml(heroAriaLabel) + '"></div>'
      : '';

    const topRowHtml = (heroKicker || heroTag)
      ? (
        '<div class="hero-top-pill-row">' +
          (heroKicker ? '<span class="hero-course-pill"><span class="hero-course-text">' + heroKicker + '</span></span>' : '') +
          (heroTag ? '<span class="hero-term-pill">' + escapeHtml(heroTag) + '</span>' : '') +
        '</div>'
      )
      : '';

    const linksHtml = heroLinks.length
      ? (
        '<div class="hero-meta-links">' +
          heroLinks.map(function (link) {
            if (!link || !link.href) return '';
            const href = String(link.href);
            const isExt = link.external !== undefined
              ? Boolean(link.external)
              : /^https?:\/\//i.test(href);
            const extAttrs = isExt ? ' target="_blank" rel="noopener"' : '';
            return '<a class="hero-link-pill" href="' + escapeHtml(href) + '"' + extAttrs + '>' + escapeHtml(link.label || href) + '</a>';
          }).join('') +
        '</div>'
      )
      : '';

    const authorHtml = (meta.author || meta.department)
      ? (
        '<div class="hero-author-card">' +
          '<div class="hero-author-text">' +
            (meta.author ? '<div class="hero-author-name">' + escapeHtml(meta.author) + '</div>' : '') +
            (meta.department ? '<div class="hero-author-dept">' + escapeHtml(meta.department) + '</div>' : '') +
          '</div>' +
        '</div>'
      )
      : '';

    const secondaryCta = slide.secondaryCta || meta.heroSecondaryCta;
    let secondaryBtnHtml = '';
    if (secondaryCta && secondaryCta.label) {
      if (secondaryCta.targetId) {
        secondaryBtnHtml = '<button type="button" class="btn-ghost" data-jump="' + escapeHtml(secondaryCta.targetId) + '">' + escapeHtml(secondaryCta.label) + '</button>';
      } else if (secondaryCta.action) {
        secondaryBtnHtml = '<button type="button" class="btn-ghost" data-action="' + escapeHtml(secondaryCta.action) + '">' + escapeHtml(secondaryCta.label) + '</button>';
      }
    }

    return (
      bgLabHtml +
      '<div class="hero-scrim" aria-hidden="true"></div>' +
      '<div class="hero-foreground">' +
        topRowHtml +
        '<h1 class="hero-title">' + heroTitle + '</h1>' +
        (heroSubtitle ? '<p class="hero-subtitle">' + heroSubtitle + '</p>' : '') +
        linksHtml +
        authorHtml +
        '<div class="hero-cta-row">' +
          '<button type="button" class="btn-primary" data-action="start-deck">' + escapeHtml(heroCtaLabel) + '</button>' +
          secondaryBtnHtml +
        '</div>' +
        (heroHint ? '<p class="hero-canvas-hint">' + escapeHtml(heroHint) + '</p>' : '') +
      '</div>'
    );
  }

  function buildStandardHeader(slide, idx, total, deck) {
    const partInfo = getPartInfo(deck, slide.partId, slide.partLabel || (deck.meta && deck.meta.brandCode) || '');
    const badges = getSlideBadges(slide).map(function (b) {
      return '<span class="meta-pill">' + escapeHtml(b) + '</span>';
    }).join('');
    const flagsHtml = renderFlagStrip(slide.flags);

    return (
      '<div class="slide-header">' +
        '<div class="slide-meta-row">' +
          (partInfo.label ? '<span class="part-pill part-' + escapeHtml(slide.partId || 'intro') + '">' + escapeHtml(partInfo.label) + '</span>' : '') +
          badges +
          '<span class="slide-index-tag">' + pad2(idx + 1) + ' / ' + pad2(total) + '</span>' +
        '</div>' +
        '<h2 class="slide-title">' + slide.title + '</h2>' +
        (slide.lead ? '<p class="slide-lead">' + slide.lead + '</p>' : '') +
        flagsHtml +
      '</div>'
    );
  }

  function buildOutlineSlide(slide, idx, total, deck) {
    const cards = (slide.outlineItems || []).map(function (item, k) {
      const partInfo = getPartInfo(deck, item.partId, '');
      const partTag = item.partTag || partInfo.shortLabel || partInfo.label || '';
      const numLabel = item.code ? escapeHtml(item.code) : pad2(k + 1);
      return (
        '<button type="button" class="outline-card part-' + escapeHtml(item.partId || 'part-1') + '" data-jump="' + escapeHtml(item.targetId || '') + '">' +
          '<div class="outline-card-top">' +
            '<span class="outline-num">' + numLabel + '</span>' +
            (partTag ? '<span class="outline-part-tag">' + escapeHtml(partTag) + '</span>' : '') +
          '</div>' +
          '<h3 class="outline-card-title">' + item.title + '</h3>' +
          (item.summary ? '<p class="outline-card-desc">' + item.summary + '</p>' : '') +
          '<span class="outline-jump-hint">Open section →</span>' +
        '</button>'
      );
    }).join('');
    return (
      '<div class="slide-inner">' +
        buildStandardHeader(slide, idx, total, deck) +
        '<div class="slide-body">' +
          '<div class="outline-grid">' + cards + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function buildAtlasSlide(slide, idx, total, deck) {
    const rawGroups = Array.isArray(slide.atlasGroups)
      ? slide.atlasGroups
      : (Array.isArray(deck.atlasGroups) ? deck.atlasGroups : (Array.isArray(deck.lectureMap) ? deck.lectureMap : []));

    const groups = rawGroups.map(function (g) {
      return {
        id: g.id || g.partId || '',
        partId: g.partId || 'part-1',
        title: g.title || '',
        badge: g.badge || g.kicker || '',
        items: Array.isArray(g.items) ? g.items : (Array.isArray(g.lectures) ? g.lectures : [])
      };
    });

    const totalCount = groups.reduce(function (acc, g) {
      return acc + g.items.length;
    }, 0);

    const seenParts = [];
    const filterButtonsHtml = [
      '<button type="button" class="lab-pill is-active" data-atlas-filter="all">All (' + totalCount + ')</button>'
    ];
    groups.forEach(function (grp) {
      const pid = grp.partId;
      if (!pid || seenParts.indexOf(pid) !== -1) return;
      seenParts.push(pid);
      const partInfo = getPartInfo(deck, pid, '');
      const label = partInfo.filterLabel || partInfo.shortLabel || partInfo.label || grp.badge || grp.title || pid;
      filterButtonsHtml.push(
        '<button type="button" class="lab-pill" data-atlas-filter="' + escapeHtml(pid) + '">' + escapeHtml(label) + '</button>'
      );
    });

    const colsHtml = groups.map(function (grp) {
      const partInfo = getPartInfo(deck, grp.partId, '');
      const kicker = grp.badge || partInfo.shortLabel || partInfo.label || '';
      const rows = grp.items.map(function (item, itemIdx) {
        const jumpAttr = item.targetId ? ' data-jump="' + escapeHtml(item.targetId) + '"' : '';
        const clickable = item.targetId ? ' is-clickable' : '';
        const linkHref = item.href || item.url || item.pdfUrl || '';
        const linkText = item.linkLabel || (item.pdfUrl ? 'PDF ↗' : 'Link ↗');
        const linkHtml = linkHref
          ? '<a class="atlas-link-badge" href="' + escapeHtml(linkHref) + '" target="_blank" rel="noopener">' + escapeHtml(linkText) + '</a>'
          : '';
        const codeLabel = item.code != null
          ? escapeHtml(item.code)
          : (item.num != null ? pad2(item.num) : pad2(itemIdx + 1));

        const subHtml = item.sub
          ? '<span class="atlas-sub">' + String(item.sub).split(/\s+/).map(function (tok) {
              return '<span class="nowrap">' + escapeHtml(tok) + '</span>';
            }).join(' ') + '</span>'
          : '';

        return (
          '<div class="atlas-row-wrap">' +
            '<button type="button" class="atlas-row' + clickable + '"' + jumpAttr + '>' +
              '<span class="atlas-code">' + codeLabel + '</span>' +
              '<span class="atlas-item-body">' +
                '<span class="atlas-name">' + escapeHtml(item.title || '') + '</span>' +
                subHtml +
              '</span>' +
              (item.targetId ? '<span class="atlas-arrow" aria-hidden="true">→</span>' : '') +
            '</button>' +
            linkHtml +
          '</div>'
        );
      }).join('');

      return (
        '<div class="atlas-col part-' + escapeHtml(grp.partId) + '" data-atlas-part="' + escapeHtml(grp.partId) + '">' +
          '<div class="atlas-col-head">' +
            (kicker ? '<span class="atlas-col-kicker">' + escapeHtml(kicker) + '</span>' : '') +
            '<h3 class="atlas-col-title">' + escapeHtml(grp.title) + '</h3>' +
          '</div>' +
          '<div class="atlas-list">' + rows + '</div>' +
        '</div>'
      );
    }).join('');

    const actionLink = slide.atlasLink || (deck.meta && deck.meta.atlasLink);
    const actionLinkHtml = (actionLink && actionLink.href)
      ? '<a class="hero-link-pill" href="' + escapeHtml(actionLink.href) + '" target="_blank" rel="noopener">' + escapeHtml(actionLink.label || actionLink.href) + '</a>'
      : '';

    return (
      '<div class="slide-inner">' +
        buildStandardHeader(slide, idx, total, deck) +
        '<div class="slide-body">' +
          '<div class="atlas-toolbar">' +
            '<div class="lab-pill-group" role="group" aria-label="Filter sections">' +
              filterButtonsHtml.join('') +
            '</div>' +
            actionLinkHtml +
          '</div>' +
          '<div class="atlas-columns">' + colsHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function buildClosingSlide(slide, idx, total, deck) {
    const meta = deck.meta || {};
    const firstSlideId = (deck.slides && deck.slides[0] && deck.slides[0].id) || 0;
    const refs = (deck.references || []).map(function (ref, k) {
      const linkHtml = ref.url
        ? '<a class="ref-link" href="' + escapeHtml(ref.url) + '" target="_blank" rel="noopener">' + escapeHtml(ref.linkLabel || 'Open resource') + ' ↗</a>'
        : '';
      return (
        '<article class="ref-card">' +
          '<div class="ref-num">' + pad2(k + 1) + '</div>' +
          '<div class="ref-body">' +
            '<div class="ref-top-row">' +
              (ref.kind ? '<span class="ref-kind">' + escapeHtml(ref.kind) + '</span>' : '') +
              linkHtml +
            '</div>' +
            '<h3 class="ref-title">' + escapeHtml(ref.title || '') + '</h3>' +
            (ref.citation ? '<p class="ref-authors">' + escapeHtml(ref.citation) + '</p>' : '') +
          '</div>' +
        '</article>'
      );
    }).join('');

    const signoffKicker = slide.signoffKicker || meta.signoffKicker || meta.brandCode || meta.kicker || '';
    const signoffHeading = slide.signoffHeading || meta.signoffHeading || 'Thank you.';
    const signoffSub = slide.signoffSub || meta.signoffSub ||
      'Explore the interactive numerical labs, open the notation glossary with <kbd>S</kbd>, or switch to archival paper mode with <kbd>T</kbd> for printing.';

    return (
      '<div class="slide-inner">' +
        buildStandardHeader(slide, idx, total, deck) +
        '<div class="slide-body">' +
          '<div class="closing-grid">' +
            '<div class="ref-list">' + refs + '</div>' +
            '<div class="closing-signoff">' +
              (signoffKicker ? '<div class="signoff-kicker">' + escapeHtml(signoffKicker) + '</div>' : '') +
              '<h3 class="signoff-heading">' + escapeHtml(signoffHeading) + '</h3>' +
              '<p class="signoff-sub">' + signoffSub + '</p>' +
              '<div class="signoff-actions">' +
                '<button type="button" class="btn-primary" data-jump="' + escapeHtml(firstSlideId) + '">↺ Back to Start</button>' +
                '<button type="button" class="btn-ghost" data-action="open-overview">Browse All ' + total + ' Slides</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function buildStandardSlide(slide, idx, total, deck) {
    const layout = slide.layout || 'split';
    let bodyInner = '';

    if (layout === 'split') {
      bodyInner =
        '<div class="split-grid">' +
          '<div class="col-content">' + (slide.contentHtml || '') + '</div>' +
          '<div class="col-lab">' +
            '<div class="lab-mount" data-lab="' + escapeHtml(slide.labId || '') + '"></div>' +
          '</div>' +
        '</div>';
    } else if (layout === 'bento') {
      bodyInner =
        '<div class="bento-grid">' +
          '<div class="bento-content">' + (slide.contentHtml || '') + '</div>' +
          '<div class="bento-lab">' +
            '<div class="lab-mount" data-lab="' + escapeHtml(slide.labId || '') + '"></div>' +
          '</div>' +
        '</div>';
    } else if (layout === 'compare') {
      bodyInner =
        '<div class="compare-layout">' +
          '<div class="compare-equations">' + (slide.contentHtml || '') + '</div>' +
          '<div class="compare-lab">' +
            '<div class="lab-mount" data-lab="' + escapeHtml(slide.labId || '') + '"></div>' +
          '</div>' +
        '</div>';
    } else if (layout === 'flow') {
      bodyInner =
        '<div class="flow-layout">' +
          '<div class="flow-lab-wrap">' +
            '<div class="lab-mount" data-lab="' + escapeHtml(slide.labId || '') + '"></div>' +
          '</div>' +
          '<div class="flow-story">' + (slide.contentHtml || '') + '</div>' +
        '</div>';
    } else if (layout === 'lab-wide') {
      bodyInner =
        '<div class="lab-wide-layout">' +
          (slide.contentHtml ? '<div class="wide-header-note">' + slide.contentHtml + '</div>' : '') +
          '<div class="lab-mount lab-mount-wide" data-lab="' + escapeHtml(slide.labId || '') + '"></div>' +
        '</div>';
    } else {
      bodyInner = '<div class="single-col">' + (slide.contentHtml || '') + '</div>';
    }

    return (
      '<div class="slide-inner">' +
        buildStandardHeader(slide, idx, total, deck) +
        '<div class="slide-body">' + bodyInner + '</div>' +
      '</div>'
    );
  }

  function hydrateShellFromMeta(deck) {
    const meta = deck.meta || {};
    const total = (deck.slides && deck.slides.length) || 0;

    if (typeof meta.autoplayDurationMs === 'number' && meta.autoplayDurationMs >= 1500) {
      state.autoplayDurationMs = meta.autoplayDurationMs;
    }

    const brandCodeEl = document.getElementById('topbar-brand-code') || document.querySelector('.topbar-brand .brand-code');
    if (brandCodeEl && meta.brandCode) {
      brandCodeEl.textContent = meta.brandCode;
    }

    const overviewKickerEl = document.getElementById('overview-kicker');
    if (overviewKickerEl && meta.overviewKicker) {
      overviewKickerEl.textContent = meta.overviewKicker;
    }

    const overviewTitleEl = document.getElementById('overview-title');
    if (overviewTitleEl) {
      overviewTitleEl.textContent = meta.overviewTitle ||
        ((meta.title || meta.brandCode || 'Slide Overview') + ' (' + total + ' Slides)');
    }

    const overviewLegendEl = document.getElementById('overview-legend');
    if (overviewLegendEl) {
      const partKeys = deck.parts && Object.keys(deck.parts).length
        ? Object.keys(deck.parts)
        : Array.from(new Set((deck.slides || []).map(function (s) { return s.partId; }).filter(Boolean)));
      overviewLegendEl.innerHTML = partKeys.map(function (pid) {
        const info = getPartInfo(deck, pid, pid);
        if (info.hideInLegend) return '';
        const text = info.legendLabel || info.shortLabel || info.label || pid;
        return '<span class="legend-dot part-' + escapeHtml(pid) + '">' + escapeHtml(text) + '</span>';
      }).join('');
    }

    const helpOverviewLabel = document.getElementById('help-overview-label');
    if (helpOverviewLabel && total > 0) {
      helpOverviewLabel.textContent = 'Open ' + total + '-slide overview grid';
    }

    const helpFootEl = document.getElementById('help-foot');
    if (helpFootEl && meta.helpFoot) {
      helpFootEl.innerHTML = meta.helpFoot;
    }

    const notesBtn = document.getElementById('btn-site-notes');
    if (notesBtn && meta.notesHref) {
      notesBtn.setAttribute('href', meta.notesHref);
    }
    const homeBtn = document.getElementById('btn-site-home');
    if (homeBtn) {
      if (meta.homeHref) {
        homeBtn.setAttribute('href', meta.homeHref);
      }
      if (meta.homeLabel) {
        const fullLabel = homeBtn.querySelector('.home-label-full');
        if (fullLabel) {
          fullLabel.textContent = meta.homeLabel;
          homeBtn.setAttribute('title', meta.homeLabel);
          homeBtn.setAttribute('aria-label', meta.homeLabel);
        } else {
          const spans = homeBtn.querySelectorAll('span:not(.home-link-arrow):not(.home-label-short)');
          if (spans.length > 0) {
            spans[spans.length - 1].textContent = meta.homeLabel;
            homeBtn.setAttribute('title', meta.homeLabel);
            homeBtn.setAttribute('aria-label', meta.homeLabel);
          } else if (!homeBtn.textContent.trim()) {
            homeBtn.textContent = meta.homeLabel;
          }
        }
      }
      if (meta.homeLabelShort) {
        const shortLabel = homeBtn.querySelector('.home-label-short');
        if (shortLabel) shortLabel.textContent = meta.homeLabelShort;
      }
    }

    const track = document.getElementById('progress-track');
    if (track) {
      track.setAttribute('aria-valuemin', '1');
      track.setAttribute('aria-valuemax', String(Math.max(1, total)));
    }

    const counter = document.getElementById('slide-counter');
    if (counter) {
      counter.textContent = pad2(1) + ' / ' + pad2(total);
    }
  }

  function renderAllSlides() {
    const deck = getDeck();
    const stage = document.getElementById('stage');
    if (!stage) return;
    stage.innerHTML = '';
    state.slideEls = [];

    const total = deck.slides.length;
    deck.slides.forEach(function (slide, idx) {
      const sec = document.createElement('section');
      sec.className = 'slide layout-' + (slide.layout || 'split') + ' part-' + (slide.partId || 'part-1');
      sec.dataset.index = String(idx);
      sec.dataset.id = slide.id || ('slide-' + (idx + 1));
      sec.setAttribute('aria-hidden', 'true');

      if (slide.layout === 'hero') {
        sec.innerHTML = buildHeroSlide(slide, deck);
      } else if (slide.layout === 'index') {
        sec.innerHTML = buildOutlineSlide(slide, idx, total, deck);
      } else if (slide.layout === 'atlas') {
        sec.innerHTML = buildAtlasSlide(slide, idx, total, deck);
      } else if (slide.layout === 'closing') {
        sec.innerHTML = buildClosingSlide(slide, idx, total, deck);
      } else {
        sec.innerHTML = buildStandardSlide(slide, idx, total, deck);
      }

      stage.appendChild(sec);
      state.slideEls.push(sec);
    });

    EduDeck.renderMath(stage);
    wireSlideInteractions(stage);
  }

  function wireSlideInteractions(stage) {
    stage.addEventListener('click', function (e) {
      const jumpBtn = e.target.closest('[data-jump]');
      if (jumpBtn) {
        const target = jumpBtn.dataset.jump;
        if (target !== '') {
          const num = /^\d+$/.test(target) ? parseInt(target, 10) : target;
          EduDeck.goToSlide(num);
        }
        return;
      }

      const actionBtn = e.target.closest('[data-action]');
      if (actionBtn) {
        const action = actionBtn.dataset.action;
        if (action === 'start-deck') {
          EduDeck.goToSlide(1);
        } else if (action === 'open-overview') {
          toggleOverview(true);
        } else if (action === 'open-symbols') {
          openSymbolDrawer('all');
        }
        return;
      }

      const symChip = e.target.closest('.sym-chip');
      if (symChip) {
        const idx = parseInt(symChip.dataset.symIdx, 10);
        openSymbolDrawer('slide', idx);
        return;
      }

      const filterBtn = e.target.closest('[data-atlas-filter]');
      if (filterBtn) {
        const filter = filterBtn.dataset.atlasFilter;
        const container = filterBtn.closest('.slide-body');
        if (!container) return;
        container.querySelectorAll('[data-atlas-filter]').forEach(function (b) {
          b.classList.toggle('is-active', b === filterBtn);
        });
        container.querySelectorAll('.atlas-col').forEach(function (col) {
          const match = filter === 'all' || col.dataset.atlasPart === filter;
          col.classList.toggle('is-hidden', !match);
        });
        return;
      }

      const contentTabBtn = e.target.closest('[data-content-tab]');
      if (contentTabBtn) {
        const tabId = contentTabBtn.dataset.contentTab;
        const tabsRoot = contentTabBtn.closest('.content-tabs');
        if (!tabsRoot) return;
        tabsRoot.querySelectorAll('[data-content-tab]').forEach(function (btn) {
          const active = btn === contentTabBtn;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        tabsRoot.querySelectorAll('[data-content-panel]').forEach(function (panel) {
          panel.classList.toggle('is-active', panel.dataset.contentPanel === tabId);
        });
        return;
      }

      const wfStep = e.target.closest('[data-workflow-step]');
      if (wfStep) {
        const idx = parseInt(wfStep.dataset.workflowStep, 10);
        if (!isNaN(idx)) {
          const slideRoot = wfStep.closest('.slide');
          if (slideRoot) {
            slideRoot.querySelectorAll('[data-workflow-step]').forEach(function (li) {
              li.classList.toggle('is-step-active', parseInt(li.dataset.workflowStep, 10) === idx);
            });
          }
          window.dispatchEvent(new CustomEvent('edudeck:workflow-step', { detail: { step: idx } }));
        }
        return;
      }
    });

    stage.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      const wfStep = e.target.closest('[data-workflow-step]');
      if (wfStep) {
        e.preventDefault();
        wfStep.click();
      }
    });

    stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.lab-mount')) {
        if (state.autoplay) setAutoplay(false);
      }
    });
  }

  function updateChrome() {
    const deck = getDeck();
    const total = deck.slides.length;
    const slide = deck.slides[state.currentIndex];
    if (!slide) return;

    const partInfo = getPartInfo(deck, slide.partId, slide.partLabel || (deck.meta && deck.meta.brandCode) || '');
    const topPart = document.getElementById('topbar-part');
    const topTitle = document.getElementById('topbar-title');
    const counter = document.getElementById('slide-counter');
    const symCount = document.getElementById('symbol-count');
    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');
    const fill = document.getElementById('progress-fill');
    const track = document.getElementById('progress-track');

    if (topPart) {
      topPart.textContent = partInfo.shortLabel || partInfo.label || '';
      topPart.className = 'topbar-part-badge part-' + (slide.partId || 'intro');
    }
    if (topTitle) {
      topTitle.textContent = slide.plainTitle || stripTags(slide.title);
    }
    if (counter) {
      counter.textContent = pad2(state.currentIndex + 1) + ' / ' + pad2(total);
    }
    if (symCount) {
      const count = (slide.symbols && slide.symbols.length) || 0;
      symCount.textContent = String(count);
      symCount.classList.toggle('is-empty', count === 0);
    }
    if (btnPrev) btnPrev.disabled = state.currentIndex <= 0;
    if (btnNext) btnNext.disabled = state.currentIndex >= total - 1;

    const pct = total > 1 ? (state.currentIndex / (total - 1)) * 100 : 100;
    if (fill) fill.style.width = pct + '%';
    if (track) {
      track.setAttribute('aria-valuemax', String(Math.max(1, total)));
      track.setAttribute('aria-valuenow', String(state.currentIndex + 1));
    }

    document.querySelectorAll('.progress-tick').forEach(function (tick, i) {
      tick.classList.toggle('is-current', i === state.currentIndex);
      tick.classList.toggle('is-visited', i < state.currentIndex);
    });

    document.querySelectorAll('.overview-card').forEach(function (card, i) {
      card.classList.toggle('is-current', i === state.currentIndex);
    });

    if (state.drawerOpen && state.drawerMode === 'slide') {
      renderSymbolDrawerList();
    }
  }

  EduDeck.goToSlide = function (target, opts) {
    const deck = getDeck();
    const total = deck.slides.length;
    if (!total) return;

    let nextIdx = state.currentIndex;
    if (typeof target === 'number') {
      nextIdx = target;
    } else if (typeof target === 'string') {
      const byId = deck.slides.findIndex(function (s) { return s.id === target; });
      if (byId >= 0) nextIdx = byId;
    }
    nextIdx = Math.max(0, Math.min(total - 1, nextIdx));

    const prevIdx = state.currentIndex;
    const isInitial = opts && opts.initial;
    if (!isInitial && nextIdx === prevIdx) return;

    const dir = nextIdx >= prevIdx ? 'dir-next' : 'dir-prev';

    if (!isInitial && state.mountedLabs.has(prevIdx)) {
      const prevLab = state.mountedLabs.get(prevIdx);
      if (prevLab && typeof prevLab.onSlideLeave === 'function') {
        prevLab.onSlideLeave();
      }
    }

    state.currentIndex = nextIdx;

    state.slideEls.forEach(function (el, i) {
      el.classList.remove('dir-next', 'dir-prev', 'is-leaving');
      if (i === nextIdx) {
        el.classList.add('is-active', dir);
        el.setAttribute('aria-hidden', 'false');
        el.scrollTop = 0;
      } else {
        if (!isInitial && i === prevIdx) {
          el.classList.add('is-leaving', dir);
        }
        el.classList.remove('is-active');
        el.setAttribute('aria-hidden', 'true');
      }
    });

    mountLabForSlide(nextIdx);
    if (nextIdx + 1 < total) mountLabForSlide(nextIdx + 1);
    if (nextIdx - 1 >= 0) mountLabForSlide(nextIdx - 1);

    const activeLab = state.mountedLabs.get(nextIdx);
    if (activeLab) {
      if (typeof activeLab.onResize === 'function') activeLab.onResize();
      if (typeof activeLab.onSlideEnter === 'function') activeLab.onSlideEnter();
    }

    if (state.autoplay) {
      state.autoplayStartMs = performance.now();
    }

    const desiredHash = '#' + (nextIdx + 1);
    if (window.location.hash !== desiredHash) {
      try {
        history.replaceState(null, '', desiredHash);
      } catch (e) {
        window.location.hash = desiredHash;
      }
    }

    updateChrome();
    ensureRafLoop();
  };

  function buildProgressTicks() {
    const deck = getDeck();
    const wrap = document.getElementById('progress-ticks');
    const track = document.getElementById('progress-track');
    const tooltip = document.getElementById('progress-tooltip');
    if (!wrap || !track) return;

    wrap.innerHTML = '';
    const total = deck.slides.length;
    deck.slides.forEach(function (slide, i) {
      const plain = slide.plainTitle || stripTags(slide.title);
      const pctNum = total > 1 ? (i / (total - 1)) * 100 : 0;
      const tick = document.createElement('button');
      tick.type = 'button';
      tick.className = 'progress-tick part-' + (slide.partId || 'part-1');
      tick.style.left = pctNum + '%';
      tick.setAttribute('aria-label', 'Slide ' + (i + 1) + ': ' + plain);
      tick.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (state.autoplay) setAutoplay(false);
        EduDeck.goToSlide(i);
      });
      tick.addEventListener('mouseenter', function () {
        if (!tooltip) return;
        tooltip.textContent = pad2(i + 1) + ' · ' + plain;
        tooltip.style.left = Math.max(8, Math.min(92, pctNum)) + '%';
        tooltip.classList.add('is-visible');
      });
      tick.addEventListener('mouseleave', function () {
        if (tooltip) tooltip.classList.remove('is-visible');
      });
      wrap.appendChild(tick);
    });

    track.addEventListener('click', function (ev) {
      const rect = track.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
      const targetIdx = Math.round(frac * Math.max(0, total - 1));
      if (state.autoplay) setAutoplay(false);
      EduDeck.goToSlide(targetIdx);
    });
  }

  function buildOverviewGrid() {
    const deck = getDeck();
    const grid = document.getElementById('overview-grid');
    if (!grid) return;
    grid.innerHTML = '';

    deck.slides.forEach(function (slide, i) {
      const partInfo = getPartInfo(deck, slide.partId, slide.partLabel || '');
      const badges = getSlideBadges(slide);
      const subtitleText = badges.length
        ? badges[0]
        : (slide.overviewHint || partInfo.shortLabel || partInfo.label || '');

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'overview-card part-' + (slide.partId || 'part-1');
      card.innerHTML =
        '<div class="overview-card-head">' +
          '<span class="overview-num">' + pad2(i + 1) + '</span>' +
          '<span class="overview-part">' + escapeHtml(partInfo.shortLabel || partInfo.label || '') + '</span>' +
          (slide.labId ? '<span class="overview-lab-dot" title="Interactive numerical lab">LAB</span>' : '') +
        '</div>' +
        '<div class="overview-card-title">' + escapeHtml(slide.plainTitle || stripTags(slide.title)) + '</div>' +
        (subtitleText ? '<div class="overview-card-meta">' + escapeHtml(subtitleText) + '</div>' : '');

      card.addEventListener('click', function (e) {
        toggleOverview(false, { viaPointer: isPointerClick(e) });
        EduDeck.goToSlide(i);
      });
      grid.appendChild(card);
    });
  }

  function renderSymbolDrawerList(highlightIndex) {
    const deck = getDeck();
    const listEl = document.getElementById('symbol-list');
    const searchEl = document.getElementById('symbol-search');
    if (!listEl) return;

    const query = (searchEl && searchEl.value || '').trim().toLowerCase();
    const currentSlide = deck.slides[state.currentIndex];
    const items = state.drawerMode === 'slide'
      ? (currentSlide && currentSlide.symbols ? currentSlide.symbols : [])
      : (deck.allSymbols || []);

    const filtered = items.filter(function (item) {
      if (!query) return true;
      const hay = ((item.sym || '') + ' ' + (item.desc || '') + ' ' + (item.short || '') + ' ' + (item.part || '')).toLowerCase();
      return hay.indexOf(query) !== -1;
    });

    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="symbol-empty">No matching symbols on this view. Switch to "All Symbols" to browse the full notation guide.</div>';
      return;
    }

    listEl.innerHTML = filtered.map(function (item, idx) {
      const hl = highlightIndex === idx ? ' is-highlighted' : '';
      return (
        '<div class="symbol-item' + hl + '">' +
          '<div class="symbol-math-badge">' + item.sym + '</div>' +
          '<div class="symbol-desc-col">' +
            '<div class="symbol-desc-text">' + item.desc + '</div>' +
            (item.part ? '<div class="symbol-part-meta">' + escapeHtml(item.part) + '</div>' : '') +
          '</div>' +
        '</div>'
      );
    }).join('');

    EduDeck.renderMath(listEl);
  }

  function openSymbolDrawer(mode, highlightIdx) {
    state.drawerOpen = true;
    if (mode) state.drawerMode = mode;

    const drawer = document.getElementById('symbol-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    const btn = document.getElementById('btn-symbols');
    const tabSlide = document.getElementById('tab-sym-slide');
    const tabAll = document.getElementById('tab-sym-all');

    if (tabSlide) {
      tabSlide.classList.toggle('is-active', state.drawerMode === 'slide');
      tabSlide.setAttribute('aria-selected', state.drawerMode === 'slide' ? 'true' : 'false');
    }
    if (tabAll) {
      tabAll.classList.toggle('is-active', state.drawerMode === 'all');
      tabAll.setAttribute('aria-selected', state.drawerMode === 'all' ? 'true' : 'false');
    }
    if (drawer) {
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
    }
    if (backdrop) {
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
    }
    if (btn) btn.setAttribute('aria-expanded', 'true');

    renderSymbolDrawerList(highlightIdx);
  }

  function isPointerClick(ev) {
    return Boolean((ev && ev.detail > 0) || state.lastInputWasPointer);
  }

  function hasHorizontalScrollAncestor(el, stopEl) {
    let node = el;
    while (node && node !== stopEl && node !== document.body) {
      if (node.scrollWidth > node.clientWidth + 2) {
        const style = window.getComputedStyle(node);
        const ox = style && style.overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
      node = node.parentElement;
    }
    return false;
  }

  function closeSymbolDrawer(opts) {
    state.drawerOpen = false;
    const drawer = document.getElementById('symbol-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    const btn = document.getElementById('btn-symbols');
    if (drawer) {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
    }
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (opts && opts.viaPointer) {
      if (btn && document.activeElement === btn) btn.blur();
      if (drawer && drawer.contains(document.activeElement) && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    }
  }

  function toggleOverview(force, opts) {
    const next = typeof force === 'boolean' ? force : !state.overviewOpen;
    state.overviewOpen = next;
    const modal = document.getElementById('overview-modal');
    const btn = document.getElementById('btn-overview');
    if (modal) {
      modal.classList.toggle('is-open', next);
      modal.setAttribute('aria-hidden', next ? 'false' : 'true');
    }
    if (btn) btn.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (next && state.autoplay) setAutoplay(false);
    if (!next && opts && opts.viaPointer) {
      if (btn && document.activeElement === btn) btn.blur();
      if (modal && modal.contains(document.activeElement) && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    }
  }

  function toggleHelp(force, opts) {
    const next = typeof force === 'boolean' ? force : !state.helpOpen;
    state.helpOpen = next;
    const modal = document.getElementById('help-modal');
    const btn = document.getElementById('btn-help');
    if (modal) {
      modal.classList.toggle('is-open', next);
      modal.setAttribute('aria-hidden', next ? 'false' : 'true');
    }
    if (!next && opts && opts.viaPointer) {
      if (btn && document.activeElement === btn) btn.blur();
      if (modal && modal.contains(document.activeElement) && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    }
  }

  function applyTheme(theme, persist) {
    const deck = getDeck();
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    if (persist) {
      try {
        localStorage.setItem(getStorageKey(deck), state.theme);
      } catch (e) {}
    }

    const icon = document.getElementById('theme-icon');
    const label = document.getElementById('theme-label');
    if (icon) icon.textContent = state.theme === 'dark' ? '☀' : '☾';
    if (label) label.textContent = state.theme === 'dark' ? 'Paper' : 'Studio';

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', state.theme === 'light' ? '#F6F4EE' : '#141413');
    }

    const palette = EduDeck.getThemePalette();
    state.mountedLabs.forEach(function (lab) {
      if (lab && typeof lab.onThemeChange === 'function') {
        lab.onThemeChange(palette);
      }
    });
  }

  function setAutoplay(enabled) {
    state.autoplay = Boolean(enabled);
    const btn = document.getElementById('btn-autoplay');
    const arc = document.getElementById('autoplay-arc');
    if (btn) {
      btn.classList.toggle('is-active', state.autoplay);
      btn.setAttribute('aria-pressed', state.autoplay ? 'true' : 'false');
    }
    if (state.autoplay) {
      state.autoplayStartMs = performance.now();
      ensureRafLoop();
    } else if (arc) {
      arc.style.strokeDashoffset = '50.265';
    }
  }

  function tickAutoplay(now) {
    const deck = getDeck();
    const elapsed = now - state.autoplayStartMs;
    const frac = Math.min(1, elapsed / state.autoplayDurationMs);
    const arc = document.getElementById('autoplay-arc');
    if (arc) {
      arc.style.strokeDashoffset = String(50.265 * (1 - frac));
    }
    if (elapsed >= state.autoplayDurationMs) {
      if (state.currentIndex < deck.slides.length - 1) {
        EduDeck.goToSlide(state.currentIndex + 1);
      } else {
        setAutoplay(false);
      }
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const root = document.documentElement;
      if (root.requestFullscreen) {
        root.requestFullscreen().catch(function () {});
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  }

  function wireControls() {
    const bind = function (id, fn) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };

    const blurIfPointer = function (e) {
      if (isPointerClick(e) && e && e.currentTarget && document.activeElement === e.currentTarget) {
        e.currentTarget.blur();
      }
    };

    document.addEventListener('pointerdown', function () {
      state.lastInputWasPointer = true;
    }, { capture: true, passive: true });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ' || e.key === 'Escape' || e.key.indexOf('Arrow') === 0) {
        state.lastInputWasPointer = false;
      }
    }, true);

    bind('btn-home', function (e) {
      if (state.autoplay) setAutoplay(false);
      EduDeck.goToSlide(0);
      blurIfPointer(e);
    });
    bind('btn-prev', function (e) {
      if (state.autoplay) setAutoplay(false);
      EduDeck.goToSlide(state.currentIndex - 1);
      blurIfPointer(e);
    });
    bind('btn-next', function (e) {
      if (state.autoplay) setAutoplay(false);
      EduDeck.goToSlide(state.currentIndex + 1);
      blurIfPointer(e);
    });
    bind('btn-symbols', function (e) {
      const viaPointer = isPointerClick(e);
      if (state.drawerOpen) {
        closeSymbolDrawer({ viaPointer: viaPointer });
      } else {
        openSymbolDrawer('slide');
        if (viaPointer) blurIfPointer(e);
      }
    });
    bind('btn-close-drawer', function (e) {
      closeSymbolDrawer({ viaPointer: isPointerClick(e) });
    });
    bind('drawer-backdrop', function () {
      closeSymbolDrawer({ viaPointer: true });
    });
    bind('tab-sym-slide', function (e) {
      state.drawerMode = 'slide';
      openSymbolDrawer('slide');
      blurIfPointer(e);
    });
    bind('tab-sym-all', function (e) {
      state.drawerMode = 'all';
      openSymbolDrawer('all');
      blurIfPointer(e);
    });

    const searchEl = document.getElementById('symbol-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        renderSymbolDrawerList();
      });
    }

    bind('btn-overview', function (e) {
      const viaPointer = isPointerClick(e);
      toggleOverview(undefined, { viaPointer: viaPointer });
      if (viaPointer) blurIfPointer(e);
    });
    bind('btn-close-overview', function (e) {
      toggleOverview(false, { viaPointer: isPointerClick(e) });
    });
    const overviewModal = document.getElementById('overview-modal');
    if (overviewModal) {
      overviewModal.addEventListener('click', function (e) {
        if (e.target === overviewModal) toggleOverview(false, { viaPointer: true });
      });
    }

    bind('btn-help', function (e) {
      const viaPointer = isPointerClick(e);
      toggleHelp(undefined, { viaPointer: viaPointer });
      if (viaPointer) blurIfPointer(e);
    });
    bind('btn-close-help', function (e) {
      toggleHelp(false, { viaPointer: isPointerClick(e) });
    });
    const helpModal = document.getElementById('help-modal');
    if (helpModal) {
      helpModal.addEventListener('click', function (e) {
        if (e.target === helpModal) toggleHelp(false, { viaPointer: true });
      });
    }

    bind('btn-theme', function (e) {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
      blurIfPointer(e);
    });
    bind('btn-autoplay', function (e) {
      setAutoplay(!state.autoplay);
      blurIfPointer(e);
    });
    bind('btn-fullscreen', function (e) {
      toggleFullscreen();
      blurIfPointer(e);
    });

    document.addEventListener('keydown', function (e) {
      const target = e.target;
      const tag = (target && target.tagName) || '';
      const inputType = tag === 'INPUT' ? String(target.type || 'text').toLowerCase() : '';
      const isRange = tag === 'INPUT' && inputType === 'range';
      const isTyping = tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !isRange && inputType !== 'button' && inputType !== 'checkbox' && inputType !== 'radio');

      if (e.key === 'Escape') {
        if (state.helpOpen) toggleHelp(false);
        else if (state.overviewOpen) toggleOverview(false);
        else if (state.drawerOpen) closeSymbolDrawer();
        return;
      }

      if (isTyping) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isRange && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Home' || e.key === 'End')) {
        return;
      }
      if (e.key === ' ' && (tag === 'BUTTON' || tag === 'SUMMARY' || tag === 'A')) {
        return;
      }

      if (state.overviewOpen || state.helpOpen) {
        if (e.key === 'g' || e.key === 'G' || e.key === 'o' || e.key === 'O') {
          e.preventDefault();
          toggleOverview(false);
        } else if (e.key === '?' || e.key === 'h' || e.key === 'H') {
          e.preventDefault();
          toggleHelp(false);
        }
        return;
      }

      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
        case ' ':
          e.preventDefault();
          if (state.autoplay) setAutoplay(false);
          EduDeck.goToSlide(state.currentIndex + 1);
          break;
        case 'ArrowLeft':
        case 'PageUp':
          e.preventDefault();
          if (state.autoplay) setAutoplay(false);
          EduDeck.goToSlide(state.currentIndex - 1);
          break;
        case 'Home':
          e.preventDefault();
          if (state.autoplay) setAutoplay(false);
          EduDeck.goToSlide(0);
          break;
        case 'End':
          e.preventDefault();
          if (state.autoplay) setAutoplay(false);
          EduDeck.goToSlide(getDeck().slides.length - 1);
          break;
        case 'a':
        case 'A':
          e.preventDefault();
          setAutoplay(!state.autoplay);
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'g':
        case 'G':
        case 'o':
        case 'O':
          e.preventDefault();
          toggleOverview();
          break;
        case 's':
        case 'S':
          e.preventDefault();
          if (state.drawerOpen) closeSymbolDrawer();
          else openSymbolDrawer('slide');
          break;
        case 't':
        case 'T':
          e.preventDefault();
          applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
          break;
        case '?':
        case 'h':
        case 'H':
          e.preventDefault();
          toggleHelp();
          break;
      }
    });

    let touchStartX = 0;
    let touchStartY = 0;
    let touchIgnored = false;
    const stage = document.getElementById('stage');
    if (stage) {
      stage.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1 || state.drawerOpen || state.overviewOpen || state.helpOpen) {
          touchIgnored = true;
          return;
        }
        const rawTarget = e.target;
        const target = rawTarget && rawTarget.nodeType === 1 ? rawTarget : (rawTarget && rawTarget.parentElement);
        touchIgnored = Boolean(
          target && (
            target.closest('.lab-stage, .lab-toolbar, .lab-controls-grid, input, select, textarea, .symbol-list, .katex-display, .eq-math, .banner-eq-math, .compare-footnote') ||
            hasHorizontalScrollAncestor(target, stage)
          )
        );
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });

      stage.addEventListener('touchcancel', function () {
        touchIgnored = true;
      }, { passive: true });

      stage.addEventListener('touchend', function (e) {
        if (touchIgnored || e.changedTouches.length !== 1) return;
        if (state.drawerOpen || state.overviewOpen || state.helpOpen) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.8) {
          if (state.autoplay) setAutoplay(false);
          if (dx < 0) EduDeck.goToSlide(state.currentIndex + 1);
          else EduDeck.goToSlide(state.currentIndex - 1);
        }
      }, { passive: true });
    }

    window.addEventListener('hashchange', function () {
      const idx = parseInitialSlide(getDeck().slides);
      if (idx !== state.currentIndex) {
        EduDeck.goToSlide(idx);
      }
    });

    if (typeof ResizeObserver === 'function') {
      let roRaf = 0;
      state.resizeObserver = new ResizeObserver(function () {
        if (roRaf) cancelAnimationFrame(roRaf);
        roRaf = requestAnimationFrame(function () {
          roRaf = 0;
          const activeLab = state.mountedLabs.get(state.currentIndex);
          if (activeLab && typeof activeLab.onResize === 'function') {
            activeLab.onResize();
          }
        });
      });
    }

    window.addEventListener('resize', function () {
      const activeLab = state.mountedLabs.get(state.currentIndex);
      if (activeLab && typeof activeLab.onResize === 'function') {
        activeLab.onResize();
      }
    });

    window.addEventListener('beforeprint', function () {
      document.querySelectorAll('details.math-drawer').forEach(function (d) {
        d.open = true;
      });
      const deck = getDeck();
      for (let i = 0; i < deck.slides.length; i++) {
        mountLabForSlide(i);
        const lab = state.mountedLabs.get(i);
        if (lab && typeof lab.onResize === 'function') {
          try { lab.onResize(); } catch (e) {}
        }
      }
    });
  }

  EduDeck.init = function () {
    if (state.initialized) return;
    const deck = getDeck();
    if (!deck.slides || deck.slides.length === 0) {
      console.error('EduDeck.DECK_DATA is empty or missing.');
      return;
    }
    state.initialized = true;

    let savedTheme = (deck.meta && (deck.meta.defaultTheme === 'light' || deck.meta.defaultTheme === 'dark'))
      ? deck.meta.defaultTheme
      : 'light';
    try {
      const stored = localStorage.getItem(getStorageKey(deck));
      if (stored === 'light' || stored === 'dark') savedTheme = stored;
    } catch (e) {}

    hydrateShellFromMeta(deck);
    renderAllSlides();
    buildProgressTicks();
    buildOverviewGrid();
    wireControls();
    applyTheme(savedTheme, false);

    const startIdx = parseInitialSlide(deck.slides);
    EduDeck.goToSlide(startIdx, { initial: true });

    window.addEventListener('load', function () {
      const stage = document.getElementById('stage');
      if (stage) EduDeck.renderMath(stage);
    });
  };

  document.addEventListener('DOMContentLoaded', function () {
    EduDeck.init();
  });
})();
