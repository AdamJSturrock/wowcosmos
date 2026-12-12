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

test('tour catalogue counts distinct current chapters and refreshes after another tab or a cached return', async t => {
  const badge = element({ label: '{heard} / {total} heard' });
  const card = Object.assign(element({ tourCategory: 'character-saga', tourId: 'arthas', tourStopIds: 'first second' }), {
    querySelector: () => badge,
  });
  let saved = { audioTourStops: ['arthas/first', 'arthas/first', 'arthas/removed'] };
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => originalStorage ? Object.defineProperty(globalThis, 'localStorage', originalStorage) : delete globalThis.localStorage);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => JSON.stringify(saved) } });
  catalogue(t, '/tours/', { '[data-tour-category]': [card] });
  await import('../src/tours-preview.js?progress');
  assert.equal(badge.textContent, '1 / 2 heard');
  saved.audioTourStops.push('arthas/second');
  window.dispatchEvent(Object.assign(new Event('storage'), { key: 'wowcosmos-achievements-v1' }));
  assert.equal(badge.textContent, '2 / 2 heard');
  saved = {};
  window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  assert.equal(badge.hidden, true);
});

test('a stalled standalone tour preview exposes retry and keeps its position', async t => {
  const play = element({ pauseLabel: 'Pause' });
  play['aria-label'] = 'Play preview';
  play.getAttribute = key => play[key];
  const range = element();
  const time = element();
  const status = element({ loadingLabel: 'Loading', errorLabel: 'Try again' });
  const controls = { '[data-preview-play]': play, '[data-preview-range]': range, '[data-preview-time]': time, '[data-preview-status]': status };
  const preview = Object.assign(element({ tourPreview: '/fixture.mp3' }), { querySelector: selector => controls[selector] });
  catalogue(t, '/tours/arthas/', { '[data-tour-preview]': preview });
  const originalAudio = globalThis.Audio;
  t.after(() => { globalThis.Audio = originalAudio; });
  let audio;
  globalThis.Audio = class extends EventTarget {
    paused = true;
    duration = 60;
    currentTime = 32;
    constructor() { super(); audio = this; }
    load() { this.currentTime = 0; }
    play() { this.paused = false; this.dispatchEvent(new Event('play')); return Promise.resolve(); }
    pause() { this.paused = true; this.dispatchEvent(new Event('pause')); }
  };
  let onTimeout;
  const schedule = globalThis.setTimeout;
  t.mock.method(globalThis, 'setTimeout', (handler, delay) => {
    if (delay === 12_000) { onTimeout = handler; return 1; }
    return schedule(handler, delay);
  });
  await import('../src/tours-preview.js?stall');
  play.dispatchEvent(new Event('click'));
  audio.dispatchEvent(new Event('waiting'));
  assert.equal(status.textContent, 'Loading');
  onTimeout();
  assert.equal(status.textContent, 'Try again');
  assert.equal(play['aria-pressed'], 'false');
  play.dispatchEvent(new Event('click'));
  assert.equal(audio.currentTime, 32);
  assert.equal(audio.paused, false);
});

test('standalone preview only seeks when a dragged slider is released', async t => {
  const play = Object.assign(element({ pauseLabel: 'Pause' }), { getAttribute: () => 'Play' });
  const range = element();
  const time = element();
  const status = element();
  const controls = { '[data-preview-play]': play, '[data-preview-range]': range, '[data-preview-time]': time, '[data-preview-status]': status };
  const preview = Object.assign(element({ tourPreview: '/fixture.mp3' }), { querySelector: selector => controls[selector] });
  catalogue(t, '/tours/arthas/', { '[data-tour-preview]': preview });

  const originalAudio = globalThis.Audio;
  t.after(() => { globalThis.Audio = originalAudio; });
  let audio;
  globalThis.Audio = class extends EventTarget {
    duration = 60;
    currentTime = 10;
    constructor() { super(); audio = this; }
  };
  const pointer = (type, pointerId) => Object.assign(new Event(type), { pointerId, isPrimary: true, button: 0 });
  await import('../src/tours-preview.js?scrub');
  assert.equal(time.textContent, '0:10 / 1:00');
  range.dispatchEvent(pointer('pointerdown', 2));
  range.value = '700';
  range.dispatchEvent(new Event('input'));
  audio.dispatchEvent(new Event('timeupdate'));
  assert.equal(range.value, '700');
  assert.equal(audio.currentTime, 10);
  assert.equal(time.textContent, '0:42 / 1:00');
  window.dispatchEvent(pointer('pointerup', 3));
  assert.equal(audio.currentTime, 10);
  window.dispatchEvent(pointer('pointerup', 2));
  assert.equal(audio.currentTime, 42);

  audio.duration = 50;
  audio.dispatchEvent(new Event('durationchange'));
  assert.equal(time.textContent, '0:42 / 0:50');
  range.value = '400';
  range.dispatchEvent(new Event('input'));
  assert.equal(audio.currentTime, 20);
});

test('gallery reset removes stale deep link filters and leaves unrelated URL parameters intact', async t => {
  const search = element();
  const reset = element();
  const official = Object.assign(element({ gallerySource: 'official' }), { querySelector: () => element({}, 'Official') });
  const scenes = Object.assign(element({ galleryCategory: 'scenes' }), { querySelector: () => element({}, 'Scenes') });
  const card = Object.assign(element({ source: 'official', category: 'scenes', search: 'eversong' }), { id: 'artwork-eversong' });
  const grid = Object.assign(element(), {
    children: [card],
    querySelectorAll: () => [card],
    replaceChildren(...cards) { this.children = cards; },
    removeAttribute(key) { delete this[key]; },
  });
  const localControls = {
    '[data-gallery-search]': search, '[data-gallery-grid]': grid, '[data-gallery-more]': element(),
    '[data-gallery-clear]': element(), '[data-gallery-retry]': element(),
    '[data-gallery-load-status]': element({ loading: 'Loading', error: 'Retry' }),
  };
  const root = Object.assign(element({ galleryPageSize: '48', galleryCatalogue: '/gallery/catalogue.json' }), {
    querySelector: selector => localControls[selector] || null,
  });
  catalogue(t, '/gallery/?ref=atlas&source=official&type=scenes&q=zzz', {
    '[data-gallery-root]': root, '[data-gallery-reset]': reset,
    '[data-gallery-source]': [official], '[data-gallery-category]': [scenes],
    '[data-gallery-filter-summary]': element(), '[data-gallery-empty]': element(),
    '[data-gallery-empty-copy]': element(), '[data-gallery-count]': element({ countFormat: '{shown} of {total}' }, '1'),
  });
  document.createElement = () => ({ content: { querySelectorAll: () => [card] } });
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ cardsHtml: '', tours: [] }) }));
  await import('../src/gallery-page.js');
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(grid.children, []);
  reset.dispatchEvent(new Event('click'));
  assert.equal(location.search, '?ref=atlas');
  assert.equal(search.focused, true);
  assert.deepEqual(grid.children, [card]);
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
