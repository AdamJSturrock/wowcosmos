import './report-issue.js';
import './search-dialog.js';
import { syncLanguageSwitcher } from './i18n.js';
import { installPopoverFallback } from './popover-fallback.js';

// ── Responsive Site Navigation (Width-Measured Inline <-> Popover) ──────────
const masthead = document.querySelector('.site-masthead');
const inner = masthead?.querySelector('.site-masthead-inner');
const navMenu = document.getElementById('site-nav-menu');
const navToggle = masthead?.querySelector('.site-menu-toggle');
const langSwitcher = document.querySelector('[data-lang-switcher]');
const dropdownItems = [...(masthead?.querySelectorAll('[data-nav-dropdown]') || [])].map((item) => ({
  item,
  trigger: item.querySelector('.site-nav-dropdown-trigger'),
  submenu: item.querySelector('.site-nav-dropdown-list'),
  hoverPreview: false,
})).filter((entry) => entry.trigger && entry.submenu);

const canHover = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover)');

function isPopoverOpen(el) {
  if (!el) return false;
  try {
    if (el.matches?.(':popover-open')) return true;
  } catch { /* Safari < 17 / Firefox < 125 throws SyntaxError for :popover-open */ }
  return Boolean(el.classList?.contains(':popover-open'));
}

function positionSubmenu(trigger, submenu) {
  // A programmatically opened hover preview does not always have an implicit
  // CSS anchor, even in browsers that support position-area.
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
  submenu.setAttribute('data-nav-positioned', '');
}

function clearSubmenuPosition(submenu) {
  submenu.style.top = '';
  submenu.style.left = '';
  submenu.removeAttribute('data-nav-positioned');
}

function openSubmenu(entry) {
  const { trigger, submenu } = entry;
  if (langSwitcher?.open) langSwitcher.open = false;
  for (const other of dropdownItems) {
    if (other !== entry && isPopoverOpen(other.submenu)) other.submenu.hidePopover();
  }
  submenu.removeAttribute('data-nav-positioned');
  try {
    submenu.showPopover({ source: trigger });
  } catch {
    try { submenu.showPopover(); } catch { return false; }
  }
  if (!isPopoverOpen(submenu)) return false;
  // The open menu participates in layout while hidden. Reveal it at its final coordinates.
  if (!submenu.hasAttribute('data-nav-positioned')) positionSubmenu(trigger, submenu);
  return true;
}

if (masthead && inner && navMenu && navToggle) {
  let lastHeaderWidth = 0;
  let initialized = false;
  installPopoverFallback(navToggle, navMenu);

  const syncDropdownModes = (isWide) => {
    for (const entry of dropdownItems) {
      entry.hoverPreview = false;
      if (isPopoverOpen(entry.submenu)) entry.submenu.hidePopover();
      clearSubmenuPosition(entry.submenu);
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

    // Never flash the desktop links on a phone while fonts and stylesheets
    // are still arriving. Keep the open disclosure and its focus intact.
    const compact = currentWidth <= 420;
    if (compact && !currentlyWide) {
      if (!initialized) syncDropdownModes(false);
      initialized = true;
      return;
    }
    const wasOpen = !currentlyWide && isPopoverOpen(navMenu);
    const focusedLink = navMenu.contains(document.activeElement) ? document.activeElement : null;
    masthead.classList.add('is-measuring');
    if (wasOpen) navMenu.hidePopover();
    navMenu.removeAttribute('popover');
    masthead.classList.add('is-wide');

    const fits = !compact && inner.scrollWidth <= inner.clientWidth + 1;

    if (fits) {
      navToggle.setAttribute('aria-expanded', 'false');
      if (!currentlyWide || !initialized) {
        syncDropdownModes(true);
      } else {
        for (const { trigger, submenu } of dropdownItems) {
          if (isPopoverOpen(submenu)) positionSubmenu(trigger, submenu);
        }
      }
    } else {
      masthead.classList.remove('is-wide');
      navMenu.setAttribute('popover', 'auto');
      if (currentlyWide || !initialized) syncDropdownModes(false);
      if (wasOpen) {
        try { navMenu.showPopover({ source: navToggle }); } catch {}
      }
      navToggle.setAttribute('aria-expanded', String(wasOpen));
    }
    initialized = true;
    if (focusedLink && !(fits && currentlyWide)) {
      const focusTarget = fits
        ? focusedLink.closest('[data-nav-dropdown]')?.querySelector('button') || focusedLink
        : wasOpen ? focusedLink : navToggle;
      focusTarget.focus({ preventScroll: true });
    }

    requestAnimationFrame(() => {
      masthead.classList.remove('is-measuring');
    });
  };

  syncNavMode(true);
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => syncNavMode(true)).catch(() => {});
  }

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(() => requestAnimationFrame(() => syncNavMode(false)));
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
    let closeTimer;

    trigger.addEventListener('click', (event) => {
      const isWide = masthead.classList.contains('is-wide');
      if (!isWide) {
        event.preventDefault();
        const nextOpen = submenu.hidden;
        submenu.hidden = !nextOpen;
        trigger.setAttribute('aria-expanded', String(nextOpen));
        return;
      }
      event.preventDefault();
      clearTimeout(closeTimer);
      if (isPopoverOpen(submenu)) {
        // Clicking while hover-previewing pins the dropdown open instead of closing it.
        if (entry.hoverPreview) entry.hoverPreview = false;
        else submenu.hidePopover();
      } else {
        openSubmenu(entry);
      }
    });

    installPopoverFallback(trigger, submenu);
    submenu.addEventListener('focusin', () => { entry.hoverPreview = false; });
    item.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !masthead.classList.contains('is-wide') || !isPopoverOpen(submenu)) return;
      event.preventDefault();
      event.stopPropagation();
      entry.hoverPreview = false;
      submenu.hidePopover();
      trigger.focus({ preventScroll: true });
    });
    submenu.addEventListener('beforetoggle', (event) => {
      if (event.newState === 'open') submenu.removeAttribute('data-nav-positioned');
    });
    submenu.addEventListener('toggle', () => {
      const open = isPopoverOpen(submenu);
      trigger.setAttribute('aria-expanded', String(open));
      if (open && masthead.classList.contains('is-wide')) {
        if (!submenu.hasAttribute('data-nav-positioned')) positionSubmenu(trigger, submenu);
      } else {
        // Keep placement while the closing popover is still in the top layer.
        entry.hoverPreview = false;
      }
    });

    item.addEventListener('pointerenter', (event) => {
      clearTimeout(closeTimer);
      if (!masthead.classList.contains('is-wide')) return;
      if (!canHover?.matches || event.pointerType === 'touch') return;
      if (!isPopoverOpen(submenu)) entry.hoverPreview = openSubmenu(entry);
    });

    item.addEventListener('pointerleave', (event) => {
      if (!masthead.classList.contains('is-wide')) return;
      if (!entry.hoverPreview || event.pointerType === 'touch') return;
      // Let the pointer cross the gap between the trigger and the scrollable menu.
      closeTimer = setTimeout(() => {
        if (!entry.hoverPreview || submenu.contains(document.activeElement)) return;
        entry.hoverPreview = false;
        if (isPopoverOpen(submenu)) submenu.hidePopover();
      }, 180);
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
if (langSwitcher) {
  syncLanguageSwitcher(langSwitcher);
  const dismissOutside = (event) => {
    if (langSwitcher.open && !langSwitcher.contains(event.target)) {
      langSwitcher.open = false;
    }
  };
  document.addEventListener('pointerdown', dismissOutside);
  document.addEventListener('focusin', dismissOutside);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.defaultPrevented && langSwitcher.open) {
      event.preventDefault();
      langSwitcher.open = false;
      langSwitcher.querySelector('summary')?.focus();
    }
  });
}
