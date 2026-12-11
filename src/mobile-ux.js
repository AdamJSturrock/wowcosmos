// Mobile-first unobstructed atlas chrome controller (active at <= 780px).
// Manages collapsible bottom info sheet, on-demand map layers drawer,
// compact era switcher bar, clean-view HUD toggle, and canvas auto-dismiss.

import { installPopoverFallback } from './popover-fallback.js';

const MOBILE_QUERY = '(max-width: 780px)';

export function createMobileUx({
  workspace,
  mapShell,
  globeElement,
  worldsElement,
  timelineEl,
  atlasOverflow,
  closeAtlasOverflow,
  onOpenResourcesTab,
}) {
  if (atlasOverflow && typeof atlasOverflow.showPopover !== 'function') {
    for (const trigger of document.querySelectorAll('[popovertarget="atlas-overflow"]')) {
      installPopoverFallback(trigger, atlasOverflow);
    }
  }

  const mql = window.matchMedia(MOBILE_QUERY);
  const layersToggle = document.querySelector('#mobile-layers-toggle');
  const layersDot = layersToggle?.querySelector('.mobile-layers-dot');
  const layersClose = document.querySelector('[data-close-mobile-layers]');
  const mapTools = document.querySelector('#map-tools-panel');
  const sidebarLayers = document.querySelector('#sidebar-layers-box .sidebar-layers-body');
  const resources = document.querySelector('#resources-tab-pane');
  const originalToolsSibling = mapTools?.nextSibling;
  const mapTitle = document.querySelector('.map-title');
  const sheetToggle = document.querySelector('[data-mobile-sheet-toggle]');
  const cleanToggle = document.querySelector('[data-toggle-mobile-clean]');
  const hudRestore = document.querySelector('#mobile-hud-restore');

  const eraToggle = document.querySelector('#mobile-era-toggle');
  const eraLogo = eraToggle?.querySelector('.mobile-era-logo');
  const eraName = eraToggle?.querySelector('.mobile-era-name');
  const eraYear = eraToggle?.querySelector('.mobile-era-year');
  const eraPrev = document.querySelector('[data-mobile-era-step="-1"]');
  const eraNext = document.querySelector('[data-mobile-era-step="1"]');
  const eraScroll = document.querySelector('#era-scroll');

  let sheetOpen = false;
  let layersOpen = false;
  let eraOpen = false;
  let cleanMode = false;

  function isMobile() {
    return mql.matches;
  }

  function setSheet(open) {
    sheetOpen = Boolean(open) && isMobile();
    if (sheetOpen) {
      setLayers(false);
      setEra(false);
    }
    mapShell.dataset.mobileSheet = sheetOpen ? 'expanded' : 'collapsed';
    if (sheetToggle) {
      sheetToggle.setAttribute('aria-expanded', String(sheetOpen));
      sheetToggle.setAttribute('aria-label', sheetOpen ? 'Hide place details' : 'Show place details');
    }
  }

  function setLayers(open) {
    layersOpen = Boolean(open) && isMobile();
    if (layersOpen) {
      setSheet(false);
      setEra(false);
    }
    mapShell.dataset.mobileLayers = layersOpen ? 'open' : 'closed';
    layersToggle?.setAttribute('aria-expanded', String(layersOpen));

    const worldsTools = worldsElement?.querySelector('.worlds-tools');
    if (worldsTools) {
      if (layersOpen && mapShell.dataset.worlds === 'true') {
        worldsTools.setAttribute('data-expanded', '');
      } else {
        worldsTools.removeAttribute('data-expanded');
      }
      const worldsMore = worldsTools.querySelector('.worlds-tools-more');
      worldsMore?.setAttribute('aria-expanded', String(layersOpen && mapShell.dataset.worlds === 'true'));
    }
  }

  function setEra(open) {
    eraOpen = Boolean(open) && isMobile();
    if (eraOpen) {
      setSheet(false);
      setLayers(false);
    }
    if (timelineEl) {
      timelineEl.dataset.mobileEra = eraOpen ? 'expanded' : 'collapsed';
    }
    eraToggle?.setAttribute('aria-expanded', String(eraOpen));
    if (eraOpen) {
      requestAnimationFrame(() => {
        if (!eraOpen) return;
        const current = eraScroll?.querySelector('.era-node[aria-current]');
        current?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'instant' });
      });
    }
  }

  function setCleanMode(active) {
    cleanMode = Boolean(active) && isMobile();
    if (cleanMode) {
      setSheet(false);
      setLayers(false);
      setEra(false);
      workspace.dataset.mobileClean = 'true';
    } else {
      delete workspace.dataset.mobileClean;
    }
    cleanToggle?.setAttribute('aria-pressed', String(cleanMode));
    if (hudRestore) hudRestore.hidden = !cleanMode;
  }

  function collapseAll() {
    if (sheetOpen) setSheet(false);
    if (layersOpen) setLayers(false);
    if (eraOpen) setEra(false);
  }

  function syncLayersIndicator() {
    if (!layersDot) return;
    if (mapShell.dataset.worlds === 'true') {
      const worldsLabels = worldsElement?.querySelector('#worlds-labels-toggle');
      const worldsDepth = worldsElement?.querySelector('#worlds-depth-toggle');
      const labelsOn = worldsLabels?.getAttribute('aria-pressed') === 'true';
      const flatView = worldsDepth?.getAttribute('aria-pressed') === 'false';
      layersDot.hidden = !(labelsOn || flatView);
      return;
    }
    const labelsOff = document.querySelector('#labels-toggle')?.getAttribute('aria-pressed') === 'false';
    const levelsOn = document.querySelector('#levels-toggle')?.getAttribute('aria-pressed') === 'true';
    const hubsOff = document.querySelector('#hubs-toggle')?.getAttribute('aria-pressed') === 'false';
    const factionsOn = document.querySelector('#faction-toggle')?.getAttribute('aria-pressed') === 'true';
    const routesOn = document.querySelector('#routes-toggle')?.getAttribute('aria-pressed') === 'true';
    const flightsOn = document.querySelector('#flights-toggle')?.getAttribute('aria-pressed') === 'true';
    const capitalsOn = document.querySelector('#capitals-toggle')?.getAttribute('aria-pressed') === 'true';
    const gatheringOn = Boolean(document.querySelector('#gathering-panel .gath-clear-all'));
    const activeInst = document.querySelector('#instances-filter [aria-pressed="true"]')?.dataset?.instancesFilter;
    const customInst = activeInst && activeInst !== 'all';
    layersDot.hidden = !(labelsOff || levelsOn || hubsOff || factionsOn || routesOn || flightsOn || capitalsOn || gatheringOn || customInst);
  }

  function syncEraSummary() {
    if (!timelineEl || !eraToggle) return;
    const nodes = [...timelineEl.querySelectorAll('.era-track .era-node')];
    const currentIndex = nodes.findIndex(n => n.hasAttribute('aria-current'));
    const current = currentIndex >= 0 ? nodes[currentIndex] : nodes[0];
    if (current) {
      const img = current.querySelector('.era-node-art img');
      const name = current.querySelector('.era-node-name')?.textContent?.trim() || '';
      const year = current.querySelector('.era-node-year')?.textContent?.trim() || '';
      if (eraLogo && img) {
        const src = img.getAttribute('src') || '';
        if (src) {
          eraLogo.src = src;
          eraLogo.hidden = false;
        }
      }
      if (eraName) eraName.textContent = name;
      if (eraYear) eraYear.textContent = year;
    }
    if (eraPrev) eraPrev.disabled = currentIndex <= 0;
    if (eraNext) eraNext.disabled = currentIndex < 0 || currentIndex >= nodes.length - 1;
  }

  function stepEra(delta) {
    if (!timelineEl) return;
    const nodes = [...timelineEl.querySelectorAll('.era-track .era-node')];
    const currentIndex = nodes.findIndex(n => n.hasAttribute('aria-current'));
    const target = nodes[currentIndex + delta];
    if (target) target.click();
  }

  function sync() {
    // The mobile Layers button opens Resources. Keep the actual projection
    // controls there, preserving their event handlers across rotations.
    if (onOpenResourcesTab && mapTools && sidebarLayers) {
      if (isMobile() && mapTools.parentElement !== sidebarLayers) sidebarLayers.append(mapTools);
      if (!isMobile() && mapTools.parentElement === sidebarLayers) mapShell.insertBefore(mapTools, originalToolsSibling);
    }
    if (!isMobile()) {
      delete mapShell.dataset.mobileSheet;
      delete mapShell.dataset.mobileLayers;
      delete workspace.dataset.mobileClean;
      if (timelineEl) delete timelineEl.dataset.mobileEra;
      if (hudRestore) hudRestore.hidden = true;
      return;
    }
    if (!mapShell.dataset.mobileSheet) mapShell.dataset.mobileSheet = 'collapsed';
    if (!mapShell.dataset.mobileLayers) mapShell.dataset.mobileLayers = 'closed';
    if (timelineEl && !timelineEl.dataset.mobileEra) timelineEl.dataset.mobileEra = 'collapsed';
    if (layersOpen && mapShell.dataset.worlds === 'true' && worldsElement?.hasAttribute('data-browsing')) {
      setLayers(false);
    }
    const controls = mapShell.dataset.worlds === 'true' ? worldsElement : onOpenResourcesTab ? resources : mapTools;
    if (controls?.id) layersToggle?.setAttribute('aria-controls', controls.id);
    syncLayersIndicator();
    syncEraSummary();
  }

  layersToggle?.addEventListener('click', () => {
    if (mapShell.dataset.worlds === 'true' || !onOpenResourcesTab) {
      setLayers(!layersOpen);
      return;
    }
    collapseAll();
    onOpenResourcesTab();
    if (resources && !resources.hidden) document.querySelector('[data-tab="resources"]')?.focus({ preventScroll: true });
  });
  layersClose?.addEventListener('click', () => setLayers(false));

  sheetToggle?.addEventListener('click', event => {
    event.stopPropagation();
    setSheet(!sheetOpen);
  });

  mapTitle?.addEventListener('click', event => {
    if (!isMobile()) return;
    if (event.target.closest('button, a, select, input, #map-tour-menu')) return;
    setSheet(!sheetOpen);
  });

  eraToggle?.addEventListener('click', () => setEra(!eraOpen));
  eraPrev?.addEventListener('click', () => stepEra(-1));
  eraNext?.addEventListener('click', () => stepEra(1));

  eraScroll?.addEventListener('click', event => {
    if (!isMobile()) return;
    if (event.target.closest('.era-node')) setEra(false);
  });

  cleanToggle?.addEventListener('click', () => {
    closeAtlasOverflow?.();
    setCleanMode(!cleanMode);
    if (cleanMode) hudRestore?.focus({ preventScroll: true });
  });

  function restoreHud() {
    setCleanMode(false);
    document.querySelector('#atlas-more')?.focus({ preventScroll: true });
  }
  hudRestore?.addEventListener('click', restoreHud);

  mapTools?.addEventListener('click', () => requestAnimationFrame(syncLayersIndicator));
  document.querySelector('#sidebar-layers-box')?.addEventListener('click', () => requestAnimationFrame(syncLayersIndicator));
  worldsElement?.addEventListener('click', event => {
    if (event.target.closest('.worlds-camera-reset') && layersOpen) {
      setLayers(false);
    }
    if (event.target.closest('.worlds-tools')) requestAnimationFrame(syncLayersIndicator);
  });

  const CANVAS_UI_SELECTOR = '.worlds-tools, .celestial-detail, .worlds-browser, .globe-inset, .legion-invasions, dialog';
  let dragStart = null;
  function onCanvasPointerDown(event) {
    if (!isMobile()) return;
    if (event.target instanceof Element && event.target.closest(CANVAS_UI_SELECTOR)) return;
    dragStart = { x: event.clientX, y: event.clientY };
    if (layersOpen || eraOpen || sheetOpen) collapseAll();
  }
  function onCanvasPointerMove(event) {
    if (!dragStart || !isMobile()) return;
    if (Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > 8) {
      collapseAll();
      dragStart = null;
    }
  }
  function onCanvasPointerUp() {
    dragStart = null;
  }

  for (const surface of [globeElement, worldsElement].filter(Boolean)) {
    surface.addEventListener('pointerdown', onCanvasPointerDown, { passive: true });
    surface.addEventListener('pointermove', onCanvasPointerMove, { passive: true });
    surface.addEventListener('pointerup', onCanvasPointerUp, { passive: true });
    surface.addEventListener('pointercancel', onCanvasPointerUp, { passive: true });
  }

  document.addEventListener('pointerdown', event => {
    if (!isMobile()) return;
    const target = event.target;
    if (layersOpen && !target.closest('#map-tools-panel, #mobile-layers-toggle, .worlds-tools')) {
      setLayers(false);
    }
    if (eraOpen && !target.closest('.era-timeline')) {
      setEra(false);
    }
  }, { passive: true });

  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.key !== 'Escape' || !isMobile()) return;
    if (document.querySelector('dialog[open]')) return;
    if (cleanMode) { restoreHud(); return; }
    const toggle = layersOpen ? layersToggle : sheetOpen ? sheetToggle : eraOpen ? eraToggle : null;
    if (toggle) {
      collapseAll();
      toggle.focus({ preventScroll: true });
    }
  });

  mql.addEventListener('change', () => {
    if (!isMobile()) {
      collapseAll();
      setCleanMode(false);
    }
    sync();
  });

  const isPopoverOpen = el => {
    if (!el) return false;
    try {
      if (el.matches?.(':popover-open')) return true;
    } catch { /* Safari < 17 / Firefox < 125 throws SyntaxError for :popover-open */ }
    return Boolean(el.classList?.contains(':popover-open'));
  };

  atlasOverflow?.addEventListener('toggle', () => {
    if (isMobile() && isPopoverOpen(atlasOverflow)) collapseAll();
  });

  sync();

  return {
    sync,
    collapseAll,
    setSheet,
    setLayers,
    setEra,
    setCleanMode,
  };
}
