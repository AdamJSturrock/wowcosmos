import assert from 'node:assert/strict';
import test from 'node:test';
import { expansionById } from '../src/expansion-timeline.js';
import { defaultGatheringState } from '../src/gathering.js';
import { createGatheringController, searchWorldDiscovery } from '../src/gathering-ui.js';

class Panel extends EventTarget {
  innerHTML = '';
  scrollTop = 0;
  querySelector() { return null; }
  closest() { return null; }
}

function setup(t, props = {}, nodeCardEl) {
  t.mock.method(globalThis, 'fetch', url => fetchAsset(url));
  const originalDocument = globalThis.document;
  globalThis.document = new EventTarget();
  t.after(() => {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  });
  const state = {
    edition: 'retail',
    expansion: expansionById.get('burning-crusade'),
    tab: 'resources',
    catalog: {
      regionById: new Map([
        ['outland', { id: 'outland', name: 'Outland' }],
        ['northrend', { id: 'northrend', name: 'Northrend' }],
      ]),
      zoneById: new Map([
        ['hellfire', { name: 'Hellfire Peninsula', region: 'outland' }],
        ['zangarmarsh', { name: 'Zangarmarsh', region: 'outland' }],
        ['borean', { name: 'Borean Tundra', region: 'northrend' }],
      ]),
    },
    gathering: defaultGatheringState(),
    ...props,
  };
  const panel = new Panel();
  const ui = createGatheringController({ state, panelEl: panel, nodeCardEl, onStateChange() {} });
  let fetchAsset = () => Promise.reject(new Error('Unexpected asset fetch'));
  return { state, panel, ui, useFetch: replacement => { fetchAsset = replacement; } };
}

const response = data => Promise.resolve({ ok: true, json: async () => data });
const empty = { zones: {}, quests: {} };

test('discovery ranks prefix matches and respects the era and focused zone', async t => {
  const nodeCard = new Panel();
  nodeCard.hidden = false;
  nodeCard.classList = { remove() {} };
  const { state, panel, ui, useFetch } = setup(t, {}, nodeCard);
  const pois = Array.from({ length: 130 }, (_, i) => ({ n: `Guard near Dark Portal ${i}`, t: 'repair', x: 500, y: 500 }));
  pois.push({
    n: 'Dark Portal Trainer', t: 'prof-trainer', s: 'alchemy', f: 'H', x: 400, y: 550,
    q: [['Alchemy Basics', 22, 104], ['Alchemy Advanced', 24, 105], ['Alchemy Retirement', 26, 106]],
  });
  const quests = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [i + 1, { n: `Through Dark Portal ${i}`, z: 'hellfire' }]));
  quests[101] = { n: 'Dark Portal Supply Run', z: 'hellfire' };
  quests[102] = { n: 'Dark Portal in Northrend', z: 'borean' };
  quests[104] = { n: 'Alchemy Basics', z: 'hellfire' };
  useFetch(url => {
    if (url.endsWith('/catalog.json')) return response({ nodes: { 1: { name: 'Cobalt Deposit', cat: 'mine' } } });
    if (url.endsWith('/tbc-wrath.json')) return response({ zones: { borean: { nodes: [1, 500, 500] } } });
    if (url.endsWith('/quests-tbc-wrath.json')) return response({ quests });
    if (url.endsWith('/pois-tbc-wrath.json')) return response({ zones: { hellfire: { mapId: 100, pois }, borean: { pois: [{ n: 'Dark Portal in Northrend', t: 'repair' }] } } });
    return response(empty);
  });
  await ui.ensureLoaded();
  assert.deepEqual(searchWorldDiscovery(state, 'dark portal', 2).map(result => result.name),
    ['Dark Portal Supply Run', 'Dark Portal Trainer']);
  assert.deepEqual(searchWorldDiscovery(state, 'alchemy').map(result => [result.name, result.discovery.kind]),
    [['Alchemy Basics', 'quest'], ['Alchemy Advanced', 'poi'], ['Alchemy Retirement', 'poi'], ['Dark Portal Trainer', 'poi']]);
  assert.deepEqual(searchWorldDiscovery(state, 'cobalt'), []);
  state.expansion = expansionById.get('wrath');
  assert.deepEqual(searchWorldDiscovery(state, 'cobalt').map(result => result.name), ['Cobalt Deposit']);

  state.gathering.poiFaction = 'A';
  const trainer = searchWorldDiscovery(state, 'dark portal trainer')[0].discovery;
  ui.applyFinderSelection(trainer);
  assert.equal(nodeCard.hidden, true);
  assert.equal(state.gathering.poiFaction, 'A');
  assert.equal(state.gathering.poiCategories['prof-trainer'], false);
  assert.equal(state.gathering.pinnedSearch.label, 'Dark Portal Trainer');

  await ui.restoreLinkedQuest(99999, () => true);
  assert.equal(state.gathering.activeQuestId, null);
  assert.equal(state.gathering.pinnedSearch.label, 'Dark Portal Trainer');

  await ui.restoreLinkedQuest(101, () => false);
  assert.equal(state.gathering.activeQuestId, null);

  const previousWindow = globalThis.window;
  globalThis.window = { innerWidth: 600 };
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });
  nodeCard.classList.add = () => {};
  nodeCard.style = { setProperty() {} };
  nodeCard.dataset = {};
  await ui.restoreLinkedQuest(101, () => true);
  assert.equal(state.gathering.activeQuestId, 101);
  assert.equal(state.gathering.pinnedSearch, null);
  assert.equal(nodeCard.hidden, false);
  assert.match(nodeCard.innerHTML, /Dark Portal Supply Run/);
  await ui.restoreLinkedQuest(null, () => true);
  assert.equal(state.gathering.activeQuestId, null);
  assert.equal(nodeCard.hidden, true);

  state.region = 'outland';
  state.zone = 'zangarmarsh';
  ui.renderPanel();
  assert.match(panel.innerHTML, /class="gath-scope-place">Zangarmarsh/);
  assert.match(panel.innerHTML, /General &amp; NPCs<\/span>\s*<\/button>\s*<span class="gath-sec-count">0/);
});

test('failed assets expose a retry for their own edition and preserve partial data', async t => {
  const { state, panel, ui, useFetch } = setup(t, { edition: 'classic', expansion: expansionById.get('classic') });
  let failClassic;
  useFetch(url => {
    if (url.endsWith('/classic.json')) return new Promise((_resolve, reject) => { failClassic = reject; });
    if (url.endsWith('/pois-forever.json')) return Promise.reject(new Error('Temporary failure'));
    return response(empty);
  });
  const classicLoad = ui.ensureLoaded();
  assert.equal(ui.ensureLoaded(), classicLoad);
  state.edition = 'forever';
  const foreverLoad = ui.ensureLoaded();
  state.edition = 'classic';
  assert.equal(ui.ensureLoaded(), classicLoad);
  state.edition = 'forever';
  const foreverData = await foreverLoad;
  assert.equal(foreverData.poiShard, null);
  assert.match(panel.innerHTML, /Could not load NPCs and items/);
  assert.match(panel.innerHTML, /data-gath-retry/);
  assert.match(panel.innerHTML, /Farming Route/);

  failClassic(new Error('Older request failed'));
  const classicData = await classicLoad;
  assert.equal(classicData.shard, null);
  assert.ok(classicData.poiShard && classicData.questShard);
  assert.match(panel.innerHTML, /Could not load NPCs and items/);
  assert.doesNotMatch(panel.innerHTML, /Could not load resources/);
  useFetch(() => response(empty));
  assert.ok((await ui.ensureLoaded()).poiShard);
  assert.doesNotMatch(panel.innerHTML, /data-gath-retry/);
});

test('delayed quests stay dismissed and historic quest links open without tracking', async t => {
  const nodeCard = new Panel();
  nodeCard.hidden = true;
  nodeCard.classList = { remove() {} };
  const { state, ui, useFetch } = setup(t, { expansion: expansionById.get('midnight') }, nodeCard);
  let resolveQuests;
  useFetch(() => new Promise(resolve => { resolveQuests = resolve; }));

  const request = ui.showQuestDossier(25);
  ui.closeNodeCard();
  resolveQuests(await response({ quests: {
    25: { n: 'A delayed quest' },
    4921: { n: 'Lost in Battle', z: 'northern-barrens', l: 70, s: ['Mankrik', 'northern-barrens', 520, 316] },
  } }));
  await request;
  assert.equal(state.gathering.activeQuestId, null);
  assert.equal(ui.getSelectedNodeKey(), null);
  assert.equal(nodeCard.hidden, true);

  useFetch(() => response(empty));
  const previousWindow = globalThis.window;
  globalThis.window = { innerWidth: 600 };
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });
  nodeCard.classList.add = () => {};
  nodeCard.style = { setProperty() {} };
  nodeCard.dataset = {};
  await ui.ensureLoaded();
  await ui.restoreLinkedQuest(4921, () => true);
  assert.equal(state.gathering.activeQuestId, null);
  assert.equal(nodeCard.hidden, false);
  assert.match(nodeCard.innerHTML, /Removed in patch 4\.0\.3a/);
  assert.match(nodeCard.innerHTML, /availability=playable/);
  assert.doesNotMatch(nodeCard.innerHTML, /Level 70|Copy Quest \/way|Quest Giver/);
  await ui.restoreLinkedQuest(null, () => true);
  assert.equal(nodeCard.hidden, true);
});

test('clipboard denial leaves selectable waypoints and Escape dismisses the top dialog first', async t => {
  const nodeCard = new Panel();
  nodeCard.hidden = false;
  nodeCard.dataset = { way: '/way #100 10.0 20.0 Peacebloom' };
  nodeCard.classList = { remove() {} };
  setup(t, {}, nodeCard);
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async () => { throw new Error('Access denied'); } },
  });
  t.after(() => {
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else delete navigator.clipboard;
  });

  let selected;
  document.createElement = tagName => ({
    tagName, style: {}, setAttribute() {}, remove() {},
    select() { selected = this; },
    focus() { document.activeElement = this; },
    append(child) { this.child = child; },
  });
  document.body = { appendChild() {} };
  document.execCommand = () => false;
  const actions = { after(element) { this.nextElementSibling = element; } };
  const button = {
    isConnected: true, parentElement: actions,
    closest(selector) { return selector === '[data-gath-card-copy]' ? this : null; },
    hasAttribute() { return false; },
    setAttribute() {},
    removeAttribute() {},
    focus() { document.activeElement = this; },
  };
  button.focus();
  const click = new Event('click');
  Object.defineProperty(click, 'target', { value: button });
  nodeCard.dispatchEvent(click);
  await new Promise(resolve => setImmediate(resolve));
  assert.match(actions.nextElementSibling.textContent, /Copy these waypoints manually/);
  assert.equal(selected, actions.nextElementSibling.child);
  assert.equal(selected.value, nodeCard.dataset.way);

  const escape = () => {
    const event = new Event('keydown', { cancelable: true });
    Object.defineProperty(event, 'key', { value: 'Escape' });
    document.dispatchEvent(event);
    return event;
  };
  document.querySelector = selector => selector === 'dialog[open]' ? {} : null;
  assert.equal(escape().defaultPrevented, false);
  assert.equal(nodeCard.hidden, false);
  document.querySelector = () => null;
  assert.equal(escape().defaultPrevented, true);
  assert.equal(nodeCard.hidden, true);
});
