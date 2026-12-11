import { isSupportedLocale, loadLocale, localeFromPath, setLocale, t, tr } from './i18n.js';
import { syncCatalogueFilters } from './catalogue-filters.js';

const pathLocale = localeFromPath(location.pathname);
const docLocale = document.documentElement.lang;
const locale = pathLocale !== 'en' ? pathLocale : (isSupportedLocale(docLocale) ? docLocale : 'en');
setLocale(locale);
if (locale !== 'en') await loadLocale(locale, ['core', 'community']);

function formatTpl(key, fallback, vars) {
  const result = locale !== 'en' ? t(key, vars, locale) : key;
  if (result !== key) return result;
  if (!vars) return fallback;
  return fallback.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => (
    Object.hasOwn(vars, name) && vars[name] != null ? String(vars[name]) : match
  ));
}

const tablist = document.querySelector('.community-tablist');
const tabs = [...document.querySelectorAll('.community-tablist [role="tab"]')];
const panels = [...document.querySelectorAll('[data-tab-panel]')];
const jumpButtons = [...document.querySelectorAll('[data-jump-tab]')];

const creatorSearch = document.querySelector('#creator-search');
const creatorSort = document.querySelector('#creator-sort');
const creatorStatus = document.querySelector('#creator-status');
const creatorGrid = document.querySelector('#creators-grid');
const creatorEmpty = document.querySelector('#creators-empty');
const roleButtons = [...document.querySelectorAll('[data-role-filter]')];

const siteSearch = document.querySelector('#site-search');
const siteSort = document.querySelector('#site-sort');
const siteStatus = document.querySelector('#site-status');
const siteGrid = document.querySelector('#sites-grid');
const siteEmpty = document.querySelector('#sites-empty');
const siteButtons = [...document.querySelectorAll('[data-site-filter]')];

function reorderNodes(container, orderedNodes) {
  const move = typeof container.moveBefore === 'function'
    ? node => container.moveBefore(node, null)
    : node => container.append(node);
  for (const node of orderedNodes) move(node);
}

const latestUpdates = new WeakMap();

function reorderWithTransition(container, update, animate) {
  // An input event can arrive before a pending sort transition invokes its callback.
  latestUpdates.set(container, update);
  const owner = typeof container.startViewTransition === 'function' ? container : document;
  if (!animate || typeof owner.startViewTransition !== 'function') return update();
  owner.startViewTransition(() => {
    if (latestUpdates.get(container) === update) update();
  });
}

let activeTab = 'creators';
let activeRole = 'all';
let activeSiteCategory = 'all';

function selectTab(tabId, { focus = false, scrollIntoView = true, sync = true } = {}) {
  const target = tabs.find(tab => tab.dataset.tabId === tabId) || tabs[0];
  if (!target) return;
  activeTab = target.dataset.tabId;

  for (const tab of tabs) {
    const selected = tab === target;
    tab.setAttribute('aria-selected', String(selected));
    tab.toggleAttribute('focusgroupstart', selected);
    tab.tabIndex = selected ? 0 : -1;
  }

  for (const panel of panels) {
    const visible = panel.dataset.tabPanel === activeTab;
    if (visible) {
      panel.hidden = false;
    } else {
      panel.hidden = 'until-found';
    }
  }

  if (scrollIntoView) {
    try {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
    } catch {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }
  if (focus) target.focus();
  if (sync) syncUrl();
}

// Sync tab when browser Find-in-Page reveals a hidden="until-found" panel
for (const panel of panels) {
  panel.addEventListener('beforematch', () => {
    selectTab(panel.dataset.tabPanel, { focus: false, scrollIntoView: true, sync: true });
  });
}

// Tab click & keyboard navigation (fallback for browsers without native focusgroup)
for (const tab of tabs) {
  tab.addEventListener('click', () => {
    selectTab(tab.dataset.tabId, { focus: true, scrollIntoView: true, sync: true });
  });
}

tablist?.addEventListener('keydown', event => {
  const index = tabs.indexOf(document.activeElement);
  if (index === -1) return;
  let nextIndex = -1;
  if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
  else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
  else if (event.key === 'Home') nextIndex = 0;
  else if (event.key === 'End') nextIndex = tabs.length - 1;
  if (nextIndex !== -1) {
    event.preventDefault();
    selectTab(tabs[nextIndex].dataset.tabId, { focus: true, scrollIntoView: true, sync: true });
  }
});

for (const btn of jumpButtons) {
  btn.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    selectTab(btn.dataset.jumpTab, { focus: true, scrollIntoView: true, sync: true });
    tablist?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

// Creators filtering & dynamic sorting
const creatorItems = creatorGrid
  ? [...creatorGrid.querySelectorAll('[data-creator-card]')].map(node => ({
      node,
      rankBadge: node.querySelector('[data-rank-badge]'),
      name: node.dataset.name || '',
      primaryRole: node.dataset.primaryRole || '',
      roles: JSON.parse(node.dataset.roles || '[]'),
      score: Number(node.dataset.score || 0),
      popularity: Number(node.dataset.popularity || 999),
      search: (node.dataset.search || '').toLowerCase(),
    }))
  : [];

const sortLabels = {
  score: 'WoWCosmos Score',
  popularity: 'Audience Popularity',
  lore: 'Lore Creators first',
  name: 'Name (A–Z)',
};

function compareCreators(a, b, mode) {
  if (mode === 'popularity') return a.popularity - b.popularity || b.score - a.score;
  if (mode === 'lore') {
    const aLore = a.roles.includes('lore') ? (a.primaryRole === 'lore' ? 0 : 1) : 2;
    const bLore = b.roles.includes('lore') ? (b.primaryRole === 'lore' ? 0 : 1) : 2;
    return aLore - bLore || b.score - a.score || a.popularity - b.popularity;
  }
  if (mode === 'name') return a.name.localeCompare(b.name);
  return b.score - a.score || a.popularity - b.popularity;
}

function updateCreators({ animate = false } = {}) {
  if (!creatorGrid) return;
  const terms = (creatorSearch?.value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const mode = creatorSort?.value || 'score';

  const sorted = [...creatorItems].sort((a, b) => compareCreators(a, b, mode));
  const matched = [];
  const unmatched = [];

  for (const item of sorted) {
    const matchesRole = activeRole === 'all' || item.roles.includes(activeRole);
    const matchesSearch = terms.every(term => item.search.includes(term));
    if (matchesRole && matchesSearch) matched.push(item);
    else unmatched.push(item);
  }

  const applyDom = () => {
    matched.forEach((item, idx) => {
      item.node.hidden = false;
      if (item.rankBadge) {
        item.rankBadge.textContent = mode === 'popularity' ? `#${item.popularity}` : `#${idx + 1}`;
      }
    });
    for (const item of unmatched) item.node.hidden = true;
    reorderNodes(creatorGrid, [...matched, ...unmatched].map(i => i.node));
  };

  reorderWithTransition(creatorGrid, applyDom, animate);

  if (creatorEmpty) creatorEmpty.hidden = matched.length > 0;
  if (creatorStatus) {
    const sortText = tr(sortLabels[mode] || mode, locale);
    creatorStatus.textContent = matched.length === 1
      ? formatTpl('community.creatorsStatusOne', '1 creator · sorted by {sort}', { count: 1, sort: sortText })
      : formatTpl('community.creatorsStatus', '{count} creators · sorted by {sort}', { count: matched.length, sort: sortText });
  }
  for (const btn of roleButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.roleFilter === activeRole));
  }
}

// Community Sites filtering & dynamic sorting
const siteItems = siteGrid
  ? [...siteGrid.querySelectorAll('[data-site-card]')].map(node => ({
      node,
      rankBadge: node.querySelector('[data-site-rank]'),
      name: node.dataset.name || '',
      category: node.dataset.category || '',
      popularity: Number(node.dataset.popularity || 999),
      score: Number(node.dataset.score || 0),
      search: (node.dataset.search || '').toLowerCase(),
    }))
  : [];

const siteSortLabels = {
  popularity: 'website popularity',
  score: 'WoWCosmos Score',
  name: 'name (A–Z)',
};

function compareSites(a, b, mode) {
  if (mode === 'score') return b.score - a.score || a.popularity - b.popularity;
  if (mode === 'name') return a.name.localeCompare(b.name);
  return a.popularity - b.popularity;
}

function updateSites({ animate = false } = {}) {
  if (!siteGrid) return;
  const terms = (siteSearch?.value || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const mode = siteSort?.value || 'popularity';

  const sorted = [...siteItems].sort((a, b) => compareSites(a, b, mode));
  const matched = [];
  const unmatched = [];

  for (const item of sorted) {
    const matchesCat = activeSiteCategory === 'all' || item.category === activeSiteCategory;
    const matchesSearch = terms.every(term => item.search.includes(term));
    if (matchesCat && matchesSearch) matched.push(item);
    else unmatched.push(item);
  }

  const applyDom = () => {
    matched.forEach((item, idx) => {
      item.node.hidden = false;
      if (item.rankBadge) {
        item.rankBadge.textContent = mode === 'popularity' ? `#${item.popularity}` : `#${idx + 1}`;
      }
    });
    for (const item of unmatched) item.node.hidden = true;
    reorderNodes(siteGrid, [...matched, ...unmatched].map(i => i.node));
  };

  reorderWithTransition(siteGrid, applyDom, animate);

  if (siteEmpty) siteEmpty.hidden = matched.length > 0;
  if (siteStatus) {
    const sortText = tr(siteSortLabels[mode] || mode, locale);
    siteStatus.textContent = matched.length === 1
      ? formatTpl('community.sitesStatusOne', '1 community site · sorted by {sort}', { count: 1, sort: sortText })
      : formatTpl('community.sitesStatus', '{count} community sites · sorted by {sort}', { count: matched.length, sort: sortText });
  }
  for (const btn of siteButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.siteFilter === activeSiteCategory));
  }
}

function linkedTab() {
  return tabs.find(tab => location.hash === '#panel-' + tab.dataset.tabId)?.dataset.tabId;
}

function syncUrl() {
  syncCatalogueFilters({
    tab: activeTab === 'creators' ? '' : activeTab,
    role: activeRole === 'all' ? '' : activeRole,
    sort: creatorSort?.value === 'score' ? '' : (creatorSort?.value || ''),
    q: (creatorSearch?.value || '').trim(),
    category: activeSiteCategory === 'all' ? '' : activeSiteCategory,
    siteSort: siteSort?.value === 'popularity' ? '' : (siteSort?.value || ''),
    sq: (siteSearch?.value || '').trim(),
  }, { hash: linkedTab() ? '#panel-' + activeTab : location.hash });
}

function readUrl() {
  const params = new URLSearchParams(location.search);
  const tabParam = linkedTab() || params.get('tab');
  const roleParam = params.get('role');
  const sortParam = params.get('sort');
  const catParam = params.get('category');
  const siteSortParam = params.get('siteSort');

  activeRole = roleButtons.some(b => b.dataset.roleFilter === roleParam) ? roleParam : 'all';
  if (creatorSort) {
    creatorSort.value = ['score', 'popularity', 'lore', 'name'].includes(sortParam) ? sortParam : 'score';
  }
  if (creatorSearch) creatorSearch.value = params.get('q') || '';

  activeSiteCategory = siteButtons.some(b => b.dataset.siteFilter === catParam) ? catParam : 'all';
  if (siteSort) {
    siteSort.value = ['popularity', 'score', 'name'].includes(siteSortParam) ? siteSortParam : 'popularity';
  }
  if (siteSearch) siteSearch.value = params.get('sq') || '';

  updateCreators({ animate: false });
  updateSites({ animate: false });

  const initialTab = tabs.some(tab => tab.dataset.tabId === tabParam) ? tabParam : 'creators';
  selectTab(initialTab, { focus: false, scrollIntoView: false, sync: false });
}

for (const btn of roleButtons) {
  btn.addEventListener('click', () => {
    activeRole = btn.dataset.roleFilter;
    updateCreators({ animate: true });
    syncUrl();
  });
}
creatorSort?.addEventListener('change', () => {
  updateCreators({ animate: true });
  syncUrl();
});
creatorSearch?.addEventListener('input', () => {
  updateCreators({ animate: false });
  syncUrl();
});

for (const btn of siteButtons) {
  btn.addEventListener('click', () => {
    activeSiteCategory = btn.dataset.siteFilter;
    updateSites({ animate: true });
    syncUrl();
  });
}
siteSort?.addEventListener('change', () => {
  updateSites({ animate: true });
  syncUrl();
});
siteSearch?.addEventListener('input', () => {
  updateSites({ animate: false });
  syncUrl();
});

window.addEventListener('popstate', readUrl);
window.addEventListener('hashchange', () => {
  const requested = linkedTab();
  if (requested && requested !== activeTab) selectTab(requested);
});
readUrl();
