import './report-issue.js';

// Feature-detect native Popover API and conditionally load polyfill only when missing.
if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
}

// ── Responsive Site Navigation (Width-Measured Inline <-> Popover) ──────────
const masthead = document.querySelector('.site-masthead');
const inner = masthead?.querySelector('.site-masthead-inner');
const navMenu = document.getElementById('site-nav-menu');
const navToggle = masthead?.querySelector('.site-menu-toggle');
const dropdownItems = [...(masthead?.querySelectorAll('[data-nav-dropdown]') || [])].map((item) => ({
  item,
  trigger: item.querySelector('.site-nav-dropdown-trigger'),
  submenu: item.querySelector('.site-nav-dropdown-list'),
  hoverPreview: false,
})).filter((entry) => entry.trigger && entry.submenu);

const supportsPositionArea = typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
  && CSS.supports('position-area', 'block-end');
const canHover = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover)');

function isPopoverOpen(el) {
  if (!el) return false;
  try {
    if (el.matches?.(':popover-open')) return true;
  } catch { /* Safari < 17 / Firefox < 125 throws SyntaxError for :popover-open */ }
  return Boolean(el.classList?.contains(':popover-open'));
}

function positionSubmenuFallback(trigger, submenu) {
  if (supportsPositionArea) return;
  const triggerRect = trigger.getBoundingClientRect();
  const subRect = submenu.getBoundingClientRect();
  const gap = 8;
  let top = triggerRect.bottom + gap;
  if (top + subRect.height > window.innerHeight - 12 && triggerRect.top - subRect.height - gap >= 12) {
    top = triggerRect.top - subRect.height - gap;
  }
  const maxLeft = Math.max(12, window.innerWidth - subRect.width - 12);
  const preferredLeft = submenu.dataset.dropdownLayout === 'list'
    ? triggerRect.left
    : triggerRect.left + triggerRect.width / 2 - subRect.width / 2;
  const left = Math.max(12, Math.min(preferredLeft, maxLeft));
  submenu.style.top = `${Math.round(top)}px`;
  submenu.style.left = `${Math.round(left)}px`;
}

function clearSubmenuFallbackPosition(submenu) {
  submenu.style.top = '';
  submenu.style.left = '';
}

if (masthead && inner && navMenu && navToggle) {
  let lastHeaderWidth = 0;

  const syncDropdownModes = (isWide) => {
    for (const entry of dropdownItems) {
      entry.hoverPreview = false;
      clearSubmenuFallbackPosition(entry.submenu);
      if (isWide) {
        entry.submenu.setAttribute('popover', 'auto');
        entry.submenu.hidden = false;
        entry.trigger.setAttribute('aria-expanded', 'false');
      } else {
        entry.submenu.removeAttribute('popover');
        entry.submenu.hidden = true;
        entry.trigger.setAttribute('aria-expanded', 'false');
      }
    }
  };

  const syncNavMode = (forceMeasure = false) => {
    const currentWidth = masthead.getBoundingClientRect().width;
    const currentlyWide = masthead.classList.contains('is-wide');
    if (!forceMeasure && (currentWidth === lastHeaderWidth || (!currentlyWide && currentWidth < lastHeaderWidth))) {
      lastHeaderWidth = currentWidth;
      return;
    }
    lastHeaderWidth = currentWidth;

    const wasOpen = !currentlyWide && isPopoverOpen(navMenu);
    const focusedLink = wasOpen && navMenu.contains(document.activeElement) ? document.activeElement : null;
    masthead.classList.add('is-measuring');
    navMenu.removeAttribute('popover');
    masthead.classList.add('is-wide');

    const fits = inner.scrollWidth <= inner.clientWidth + 1;

    if (fits) {
      navToggle.setAttribute('aria-expanded', 'false');
      syncDropdownModes(true);
    } else {
      masthead.classList.remove('is-wide');
      navMenu.setAttribute('popover', 'auto');
      syncDropdownModes(false);
      if (wasOpen) {
        try { navMenu.showPopover(); } catch {}
      }
      navToggle.setAttribute('aria-expanded', String(wasOpen));
    }
    focusedLink?.focus({ preventScroll: true });

    requestAnimationFrame(() => {
      masthead.classList.remove('is-measuring');
    });
  };

  syncNavMode(true);
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => syncNavMode(true)).catch(() => {});
  }

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(() => syncNavMode(false));
    observer.observe(masthead);
  } else {
    window.addEventListener('resize', () => syncNavMode(true));
  }

  navMenu.addEventListener('toggle', (event) => {
    navToggle.setAttribute('aria-expanded', event.newState === 'open' ? 'true' : 'false');
  });

  // ── Nested Dropdown Submenus (Inline disclosure when narrow, anchored popover when wide)
  for (const entry of dropdownItems) {
    const { item, trigger, submenu } = entry;

    trigger.addEventListener('click', (event) => {
      const isWide = masthead.classList.contains('is-wide');
      if (!isWide) {
        event.preventDefault();
        const nextOpen = submenu.hidden;
        submenu.hidden = !nextOpen;
        trigger.setAttribute('aria-expanded', String(nextOpen));
        return;
      }
      if (entry.hoverPreview && isPopoverOpen(submenu)) {
        // Clicking while hover-previewing pins the dropdown open instead of closing it.
        entry.hoverPreview = false;
        event.preventDefault();
      }
    });

    submenu.addEventListener('toggle', (event) => {
      const open = event.newState === 'open';
      trigger.setAttribute('aria-expanded', String(open));
      if (open && masthead.classList.contains('is-wide')) {
        positionSubmenuFallback(trigger, submenu);
      } else {
        entry.hoverPreview = false;
        clearSubmenuFallbackPosition(submenu);
      }
    });

    item.addEventListener('pointerenter', (event) => {
      if (!masthead.classList.contains('is-wide')) return;
      if (!canHover?.matches || event.pointerType === 'touch') return;
      if (!isPopoverOpen(submenu)) {
        entry.hoverPreview = true;
        try {
          submenu.showPopover({ source: trigger });
        } catch {
          try { submenu.showPopover(); } catch {}
        }
      }
    });

    item.addEventListener('pointerleave', (event) => {
      if (!masthead.classList.contains('is-wide')) return;
      if (!entry.hoverPreview || event.pointerType === 'touch') return;
      entry.hoverPreview = false;
      if (isPopoverOpen(submenu)) {
        try { submenu.hidePopover(); } catch {}
      }
    });

    item.addEventListener('focusout', (event) => {
      if (!masthead.classList.contains('is-wide')) return;
      const next = event.relatedTarget;
      if (next && !item.contains(next) && isPopoverOpen(submenu)) {
        entry.hoverPreview = false;
        try { submenu.hidePopover(); } catch {}
      }
    });
  }
}

// ── Language Switcher Dismissal (click-outside & Escape) ────────────────────
const langSwitcher = document.querySelector('[data-lang-switcher]');
if (langSwitcher) {
  document.addEventListener('click', (event) => {
    if (langSwitcher.open && !langSwitcher.contains(event.target)) {
      langSwitcher.open = false;
    }
  });
  langSwitcher.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && langSwitcher.open) {
      langSwitcher.open = false;
      langSwitcher.querySelector('summary')?.focus();
    }
  });
}
