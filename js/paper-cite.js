/* ==========================================================================
   Expandable Triangle "Cite" & 1-Click LaTeX/BibTeX Clipboard Copy
   ========================================================================== */
(function () {
  'use strict';

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function showCopiedFeedback(btn) {
    var labelEl = btn.querySelector('.paper-cite-copy-label');
    if (!btn._origLabel) {
      btn._origLabel = labelEl ? labelEl.textContent : btn.textContent;
    }
    if (btn._copyTimer) clearTimeout(btn._copyTimer);
    btn.classList.add('is-copied');
    if (labelEl) labelEl.textContent = 'Copied!';
    else btn.textContent = 'Copied!';
    btn._copyTimer = setTimeout(function () {
      btn.classList.remove('is-copied');
      if (labelEl) labelEl.textContent = btn._origLabel;
      else btn.textContent = btn._origLabel;
      btn._copyTimer = null;
    }, 2000);
  }

  document.addEventListener('click', function (e) {
    var toggleBtn = e.target.closest('.paper-cite-btn');
    if (toggleBtn) {
      var targetId = toggleBtn.getAttribute('aria-controls');
      var note = targetId ? document.getElementById(targetId) : null;
      if (!note) return;
      var nextOpen = toggleBtn.getAttribute('aria-expanded') !== 'true';
      toggleBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      note.hidden = !nextOpen;
      return;
    }

    var copyBtn = e.target.closest('.paper-cite-copy-btn');
    if (copyBtn) {
      var card = copyBtn.closest('.paper-cite-note');
      var codeEl = card ? card.querySelector('.paper-cite-code') : null;
      if (!codeEl) return;
      var bibtex = (codeEl.textContent || '').trim();
      if (!bibtex) return;
      copyText(bibtex).then(function (ok) {
        if (ok) showCopiedFeedback(copyBtn);
      });
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var active = document.activeElement;
    if (!active) return;
    var note = active.closest('.paper-cite-note');
    if (!note || !note.id) return;
    note.hidden = true;
    var btn = document.querySelector('.paper-cite-btn[aria-controls="' + note.id + '"]');
    if (btn) {
      btn.setAttribute('aria-expanded', 'false');
      btn.focus();
    }
  });
})();
