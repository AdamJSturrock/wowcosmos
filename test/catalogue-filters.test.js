import assert from 'node:assert/strict';
import test from 'node:test';

function element(dataset = {}, textContent = '') {
  return Object.assign(new EventTarget(), {
    dataset, textContent, value: '', hidden: false,
    setAttribute(key, value) { this[key] = value; },
    toggleAttribute(key, value) { this[key] = value; },
    scrollIntoView() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    classList: { toggle() {} },
    focus() { this.focused = true; },
  });
}

function catalogue(t, path, selectors) {
  const globals = {
    window: new EventTarget(),
    location: new URL(path, 'https://atlas.example'),
    history: {
      state: { page: 'catalogue' },
      replaceState(state, _, url) {
        assert.equal(state, this.state);
        location.href = url.href;
      },
    },
    document: Object.assign(new EventTarget(), {
      documentElement: { lang: 'en' },
      querySelector: selector => selectors[selector] || null,
      querySelectorAll: selector => selectors[selector] || [],
      getElementById: () => null,
    }),
  };
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
    globalThis[key] = value;
  }
}

test('tour search restores deep links and keeps category, query and browser navigation in sync', async t => {
  const search = element();
  const all = element({ tourFilter: 'all' });
  const raid = element({ tourFilter: 'raid-chronicle' });
  const cards = [
    element({ tourCategory: 'raid-chronicle' }, 'Firelands'),
    element({ tourCategory: 'raid-chronicle' }, 'Molten Core'),
    element({ tourCategory: 'character-saga' }, 'Arthas'),
  ];
  catalogue(t, '/tours/?category=raid-chronicle&q=fire#list', {
    '[data-tour-search]': search, '[data-tour-filter]': [all, raid], '[data-tour-category]': cards,
  });
  await import('../src/tours-preview.js');
  assert.deepEqual(cards.map(c => c.hidden), [false, true, true]);
  search.value = 'Arthas';
  search.dispatchEvent(new Event('input'));
  all.dispatchEvent(new Event('click'));
  assert.equal(location.search + location.hash, '?q=Arthas#list');
  assert.deepEqual(cards.map(c => c.hidden), [true, true, false]);
  location.search = '?category=raid-chronicle';
  window.dispatchEvent(new Event('popstate'));
  assert.equal(raid['aria-pressed'], 'true');
  assert.equal(search.value, '');
  assert.deepEqual(cards.map(c => c.hidden), [false, false, true]);
});

test('gallery reset removes stale deep link filters and leaves unrelated URL parameters intact', async t => {
  const search = element();
  const reset = element();
  const official = element({ gallerySource: 'official' });
  const scenes = element({ galleryCategory: 'scenes' });
  const card = element({ source: 'official', category: 'scenes', search: 'eversong' });
  catalogue(t, '/gallery/?ref=atlas&source=official&type=scenes&q=zzz', {
    '[data-gallery-search]': search, '[data-gallery-reset]': reset,
    '[data-gallery-source]': [official], '[data-gallery-category]': [scenes],
    '[data-gallery-card]': [card],
  });
  await import('../src/gallery-page.js');
  assert.equal(card.hidden, true);
  reset.dispatchEvent(new Event('click'));
  assert.equal(location.search, '?ref=atlas');
  assert.equal(search.focused, true);
  assert.equal(card.hidden, false);
  official.dispatchEvent(new Event('click'));
  scenes.dispatchEvent(new Event('click'));
  search.value = 'Eversong';
  search.dispatchEvent(new Event('input'));
  assert.equal(location.search, '?ref=atlas&source=official&type=scenes&q=Eversong');
});

test('store restores filters, drops incompatible subcategories, and reopens the sidebar on desktop', async t => {
  const search = element();
  const reset = element();
  const sort = Object.assign(element(), { options: [{ value: 'featured' }, { value: 'title-desc' }] });
  const disclosure = element();
  const narrow = Object.assign(new EventTarget(), { matches: true });
  const book = element({ department: 'library', subcat: 'book-novel', retailers: 'amazon audible', search: 'arthas' });
  const game = element({ department: 'digital', subcat: 'digital-game-time', retailers: 'g2a', search: 'game time' });
  const library = Object.assign(element(), { value: 'library' });
  const digital = element({ deptTab: 'digital' });
  const retailer = Object.assign(element(), { value: 'audible' });
  const novel = Object.assign(element(), {
    value: 'book-novel', closest: () => ({ dataset: { subcatDept: 'library' } }),
  });
  const controls = {
    '.store-sidebar-disclosure': disclosure, '#store-search': search, '#store-empty-reset': reset,
    '#store-sort': sort, 'input[name="store-dept"]': [library], 'input[name="store-retailer"]': [retailer],
    'input[name="store-subcat"]': [novel], '[data-store-card]': [book, game], '[data-dept-tab]': [digital],
  };
  const catalog = Object.assign(element(), {
    querySelector: key => controls[key] || null, querySelectorAll: key => controls[key] || [],
  });
  catalogue(t, '/store/?ref=atlas&q=arthas&dept=library&retailer=audible&subcat=book-novel#store-catalog', {
    '#store-catalog': catalog,
  });
  window.matchMedia = () => narrow;
  await import('../src/store-page.js');
  assert.equal(search.value, 'arthas');
  assert.deepEqual([library.checked, retailer.checked, novel.checked], [true, true, true]);
  assert.deepEqual([book.hidden, game.hidden], [false, true]);
  assert.equal(disclosure.open, false);
  narrow.matches = false;
  narrow.dispatchEvent(new Event('change'));
  assert.equal(disclosure.open, true);
  digital.dispatchEvent(new Event('click'));
  assert.equal(novel.checked, false);
  assert.equal(location.searchParams.has('subcat'), false);
  reset.dispatchEvent(new Event('click'));
  assert.equal(location.search + location.hash, '?ref=atlas#store-catalog');
  assert.deepEqual([book.hidden, game.hidden], [false, false]);
  sort.value = 'title-desc';
  sort.dispatchEvent(new Event('change'));
  assert.equal(location.searchParams.get('sort'), 'title-desc');
  location.search = '?q=game';
  window.dispatchEvent(new Event('popstate'));
  assert.equal(sort.value, 'featured');
  assert.deepEqual([book.hidden, game.hidden], [true, false]);
});

test('community panel links select the right tab and delayed transitions cannot undo newer searches', async t => {
  const creators = element({ tabId: 'creators' });
  const maps = element({ tabId: 'maps' });
  const mapsPanel = element({ tabPanel: 'maps' });
  const role = element({ roleFilter: 'lore' });
  const search = element();
  const arthas = element({ roles: '["lore"]', search: 'arthas' });
  const other = element({ roles: '["lore"]', search: 'other' });
  const grid = Object.assign(element(), { querySelectorAll: () => [arthas, other], append() {} });
  catalogue(t, '/community/#panel-maps', {
    '.community-tablist [role="tab"]': [creators, maps], '[data-tab-panel]': [mapsPanel],
    '#creator-search': search, '#creators-grid': grid, '[data-role-filter]': [role],
  });
  let queued;
  document.startViewTransition = callback => { queued = callback; };
  await import('../src/community-page.js');
  assert.equal(maps['aria-selected'], 'true');
  assert.equal(mapsPanel.hidden, false);
  creators.dispatchEvent(new Event('click'));
  assert.equal(location.hash, '#panel-creators');
  role.dispatchEvent(new Event('click'));
  search.value = 'arthas';
  search.dispatchEvent(new Event('input'));
  queued();
  assert.equal(location.searchParams.get('q'), 'arthas');
  assert.deepEqual([arthas.hidden, other.hidden], [false, true]);
  location.hash = '#panel-maps';
  window.dispatchEvent(new Event('hashchange'));
  assert.equal(maps['aria-selected'], 'true');
  assert.equal(location.searchParams.get('tab'), 'maps');
});
