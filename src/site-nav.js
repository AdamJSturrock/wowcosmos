// Feature-detect native Popover API and conditionally load polyfill only when missing.
if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
}

// ── Responsive Site Navigation (Width-Measured Inline <-> Popover) ──────────
const masthead = document.querySelector('.site-masthead');
const inner = masthead?.querySelector('.site-masthead-inner');
const navMenu = document.getElementById('site-nav-menu');
const navToggle = masthead?.querySelector('.site-menu-toggle');

if (masthead && inner && navMenu && navToggle) {
  let lastHeaderWidth = 0;

  const syncNavMode = (forceMeasure = false) => {
    const currentWidth = masthead.getBoundingClientRect().width;
    const currentlyWide = masthead.classList.contains('is-wide');
    if (!forceMeasure && (currentWidth === lastHeaderWidth || (!currentlyWide && currentWidth < lastHeaderWidth))) {
      lastHeaderWidth = currentWidth;
      return;
    }
    lastHeaderWidth = currentWidth;

    const wasOpen = !currentlyWide && navMenu.matches(':is(:popover-open, .\\:popover-open)');
    const focusedLink = wasOpen && navMenu.contains(document.activeElement) ? document.activeElement : null;
    masthead.classList.add('is-measuring');
    navMenu.removeAttribute('popover');
    masthead.classList.add('is-wide');

    const fits = inner.scrollWidth <= inner.clientWidth + 1;

    if (fits) {
      navToggle.setAttribute('aria-expanded', 'false');
    } else {
      masthead.classList.remove('is-wide');
      navMenu.setAttribute('popover', 'auto');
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
