import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFinderIndex, findAtlasEntries } from '../src/finder-index.js';
import { createFinder } from '../src/finder.js';
import { distantWorldCatalog } from '../src/distant-world-catalog.js';
import { skyRecords } from '../src/worlds-sky-catalog.js';
import { sightings } from '../src/celestial-sightings-data.js';

const index = createFinderIndex();
const find = (query, category = 'all', era = 'midnight') => findAtlasEntries(index, query, category, era);

test('Finder includes all distant worlds and sky records from the merged catalogs', () => {
  const distant = find('Distant worlds', 'worlds');
  assert.deepEqual(new Set(distant.map(entry => entry.distantWorld)), new Set(distantWorldCatalog.map(world => world.id)));
  for (const record of skyRecords) {
    assert.ok(find(record.name, 'sky').some(entry => entry.record === record));
  }
  assert.equal(find('Turalyons Hammer')[0].record.name, 'Turalyon’s Hammer');
  assert.equal(find('k aresh').find(entry => entry.name === 'K’aresh')?.path, '#retail/karesh');
});

test('Finder retains the active era and links to other eras or detail panels when needed', () => {
  assert.equal(find('Northrend', 'places', 'wrath')[0].path, '#retail/era/wrath/northrend');
  assert.equal(find('Northrend', 'places', 'forever')[0].path, '#retail/northrend');
  assert.match(find('Classic Stormwind')[0].path, /^#classic\//);
  assert.equal(find('blue child', 'sky', 'forever')[0].path, '#worlds/moon/blue-child');
  assert.equal(find('Grommash Hold')[0].action, 'landmark');
  assert.ok(find('Menethil Theramore', 'travel').some(entry => entry.action === 'route'));
  assert.ok(find('Dark Portal', 'travel', 'burning-crusade').some(entry => entry.path === '#retail/era/burning-crusade/outland'));
});

test('Finder cannot surface the hidden sighting or ship entries', () => {
  const hiddenSightingNames = sightings
    .filter(({ id }) => id !== 'fel-hammer')
    .map(({ name }) => name);
  for (const query of [...hiddenSightingNames, 'Uluu', 'Everdrifter', 'Draenei ship', 'Vindicaar']) {
    assert.deepEqual(find(query), [], query);
  }
  assert.ok(find('The Fel Hammer').some(entry => entry.path.endsWith('/the-fel-hammer')));
  assert.ok(find('Exodar').some(entry => entry.path.endsWith('/the-exodar')));
  assert.ok(find('ship', 'travel').some(entry => entry.action === 'route'));
});

test('Finder defers optional downloads, preserves keyboard focus and ignores outdated searches', async t => {
  const original = { window: globalThis.window, document: globalThis.document };
  t.after(() => Object.assign(globalThis, original));
  const element = () => Object.assign(new EventTarget(), {
    children: [], dataset: {}, style: { removeProperty() {} },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    setAttribute() {},
    focus() { document.activeElement = this; },
    click() { this.dispatchEvent(new Event('click')); },
  });
  const launcher = element();
  const search = element();
  const filters = element();
  let retry;
  const status = Object.assign(element(), { after(button) { retry = button; } });
  const list = Object.assign(element(), {
    parentElement: element(),
    querySelectorAll() { return this.children.map(row => row.children[0]); },
    contains(node) { return this.querySelectorAll().includes(node); },
  });
  Object.defineProperty(list, 'lastElementChild', { get() { return this.children.at(-1); } });
  const more = element();
  const selectors = {
    input: search, '.finder-filters': filters, '.finder-status': status, '.finder-results': list,
    '.finder-more': more, '.finder-browse': element(),
    '.finder-record': Object.assign(element(), { querySelector: element }),
  };
  const dialog = Object.assign(element(), {
    querySelector: selector => selectors[selector],
    showModal() { this.open = true; },
    close() { this.open = false; this.dispatchEvent(new Event('close')); },
  });
  globalThis.window = new EventTarget();
  globalThis.document = Object.assign(new EventTarget(), {
    querySelectorAll: () => [launcher], createElement: element,
  });
  const requests = [];
  const flush = () => new Promise(resolve => setImmediate(resolve));
  const enter = value => {
    search.value = value;
    search.dispatchEvent(new Event('input'));
  };
  createFinder(dialog, {
    getExpansion: () => 'midnight', getSceneEntries: () => [],
    searchDiscovery: () => [],
    onOpenDiscovery: () => new Promise(resolve => requests.push(resolve)),
  });
  launcher.click();
  enter('a');
  assert.equal(more.hidden, false);
  const lastRow = list.lastElementChild;
  lastRow.firstElementChild = lastRow.children[0];
  const up = new Event('keydown', { cancelable: true });
  Object.defineProperty(up, 'key', { value: 'ArrowUp' });
  more.focus();
  more.dispatchEvent(up);
  assert.equal(document.activeElement, lastRow.firstElementChild);
  assert.equal(up.defaultPrevented, true);
  await flush();
  assert.equal(requests.length, 0);
  enter('Northrend');
  const first = list.querySelectorAll()[0];
  first.focus();
  await flush();
  requests[0]({});
  await flush();
  assert.equal(document.activeElement, list.querySelectorAll()[0]);
  assert.equal(document.activeElement.dataset.resultKey, first.dataset.resultKey);
  const searchResource = () => {
    dialog.close();
    launcher.click();
    filters.children.find(button => button.dataset.category === 'discover').click();
    enter('missing');
  };
  searchResource();
  await flush();
  searchResource();
  await flush();
  requests[1](null);
  await flush();
  assert.equal(status.textContent, 'Searching resources…');
  requests[2](null);
  await flush();
  assert.match(status.textContent, /Some resources could not load/);
  assert.equal(retry.hidden, false);
  filters.children.find(button => button.dataset.category === 'all').click();
  enter('Northrend');
  assert.match(status.textContent, /result.*Some resources could not load/);
  assert.ok(list.children.length, 'other Finder results stay available');
  retry.click();
  await flush();
  assert.equal(retry.hidden, true);
  assert.equal(search.value, 'Northrend');
  assert.match(status.textContent, /Searching resources/);
  requests[3]({ poiShard: {}, questShard: {} });
  await flush();
  assert.doesNotMatch(status.textContent, /Searching resources|could not load/);
});
