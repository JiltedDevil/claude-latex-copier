(function () {
  'use strict';

  const DRAG_THRESHOLD_PX = 5;
  const TOOLTIP_DURATION_MS = 1200;
  const TOOLTIP_FADE_MS = 200;
  const OBSERVER_THROTTLE_MS = 100;

  // Shared drag-detection state. Mouse events on a given .katex element fire
  // mousedown -> mouseup -> click synchronously, so a single shared variable
  // is safe even with many bound elements.
  let dragStartX = 0;
  let dragStartY = 0;
  let lastWasDrag = false;

  function extractLatex(katexEl) {
    const annotation = katexEl.querySelector(
      'annotation[encoding="application/x-tex"]'
    );
    return annotation?.textContent?.trim() ?? null;
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      // Fallback: hidden textarea + execCommand. Used when the page is not
      // focused or the Clipboard API is otherwise unavailable.
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.cssText =
        'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none;';
      document.body.appendChild(textarea);
      textarea.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (_) {
        ok = false;
      }
      textarea.remove();
      return ok;
    }
  }

  function showTooltip(anchorEl, message) {
    const tooltip = document.createElement('div');
    tooltip.className = 'latex-copier-tooltip';
    tooltip.textContent = message;
    document.body.appendChild(tooltip);

    const rect = anchorEl.getBoundingClientRect();
    tooltip.style.left = `${rect.left + rect.width / 2 + window.scrollX}px`;
    tooltip.style.top = `${rect.top + window.scrollY}px`;

    requestAnimationFrame(() =>
      tooltip.classList.add('latex-copier-tooltip--visible')
    );

    setTimeout(() => {
      tooltip.classList.remove('latex-copier-tooltip--visible');
      setTimeout(() => tooltip.remove(), TOOLTIP_FADE_MS);
    }, TOOLTIP_DURATION_MS);
  }

  function onMouseDown(e) {
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    lastWasDrag = false;
    e.stopPropagation();
  }

  function onMouseUp(e) {
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
      lastWasDrag = true;
    }
    e.stopPropagation();
  }

  async function onClick(e) {
    e.stopPropagation();
    if (lastWasDrag) {
      lastWasDrag = false;
      return;
    }
    const katex = e.target.closest('.katex');
    if (!katex) return;

    const latex = extractLatex(katex);
    if (!latex) {
      console.warn(
        '[Claude LaTeX Copier] no <annotation> found inside .katex',
        katex
      );
      showTooltip(katex, 'No LaTeX found');
      return;
    }

    const formatted = `$${latex}$`;
    const ok = await copyToClipboard(formatted);
    showTooltip(katex, ok ? 'Copied!' : 'Copy failed');
  }

  function attach(katexEl) {
    if (katexEl.dataset.latexCopierAttached) return;
    katexEl.dataset.latexCopierAttached = 'true';
    katexEl.addEventListener('mousedown', onMouseDown);
    katexEl.addEventListener('mouseup', onMouseUp);
    katexEl.addEventListener('click', onClick);
  }

  function scanAndAttach() {
    const candidates = document.querySelectorAll(
      '.katex:not([data-latex-copier-attached])'
    );
    candidates.forEach(attach);
  }

  // Trailing-edge throttle: coalesce bursts of mutations into a single scan
  // every OBSERVER_THROTTLE_MS at most.
  let throttleScheduled = false;
  function scheduleScan() {
    if (throttleScheduled) return;
    throttleScheduled = true;
    setTimeout(() => {
      throttleScheduled = false;
      scanAndAttach();
    }, OBSERVER_THROTTLE_MS);
  }

  // Pick up formulas that already exist when the script first runs.
  scanAndAttach();

  const observer = new MutationObserver(scheduleScan);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
})();
