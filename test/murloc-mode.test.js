import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isMurlocMode,
  murlocize,
  setMurlocMode,
  subscribeMurlocMode,
  toggleMurlocMode,
} from '../src/murloc-mode.js';
import { availableAtExpansion, expansionById, foreverExpansion, worldsForExpansion } from '../src/expansion-timeline.js';
import { editions } from '../src/editions.js';
import { drawWorldConnections, projectWorldLayout } from '../src/worlds-camera.js';

test('canonical Blizzard Azmerloth and Mrrglblight glossary entries translate accurately and idempotently', () => {
  const canonical = [
    ['Azeroth', 'Azmerloth'],
    ['Dragonblight', 'Mrrglblight'],
    ['Wyrmrest Temple', 'Ergbrgls Flrgmrbbl'],
    ['Wintergrasp', 'Mrgbrrrs'],
    ['Icecrown', 'Brrrrrgl'],
    ['Icecrown Citadel', 'Brrrrrgl Citadrrgl'],
    ['Naxxramas', 'Glmrgglrms'],
    ['Agmar’s Hammer', 'Dorgglls Splrky'],
    ["Agmar's Hammer", 'Dorgglls Splrky'],
    ['Azjol-Nerub', 'Mrshy Blggrb'],
    ['Icemist Village', 'Bjorrlurglki'],
    ['Stars’ Rest', 'Splurbl'],
    ["Stars' Rest", 'Splurbl'],
    ['Moa’ki Harbor', 'Fllrgkr'],
    ["Moa'ki Harbor", 'Fllrgkr'],
    ['New Hearthglen', 'Mgl Fllrkr'],
    ['The Forgotten Shore', 'Fllrshy'],
    ['Venomspite', 'Gibbleglbbl'],
    ['Wintergarde Keep', 'Mrgbrrgl Mglgee'],
    ['Light’s Trust', 'Grglliky'],
    ["Light's Trust", 'Grglliky'],
    ['The Crystal Vice', 'Bmurglgr'],
    ['Galakrond’s Rest', 'Glrlurglokr'],
    ["Galakrond's Rest", 'Glrlurglokr'],
    ['Varian Wrynn', 'Varian Wryngrrlgulgll'],
    ['Anduin Wrynn', 'Finduin Wryngrrlgulgll'],
    ['Thrall', 'Thrallgrulgulgul'],
    ['Deathwing', 'Deathwingurlugull'],
    ['Gul’dan', 'Gill’dan'],
    ["Gul'dan", 'Gill’dan'],
    ['Illidan', 'Gillidan'],
    ['Alexstrasza', 'Alulgultasza de Urgl-Blalul'],
    ['Kirin Tor', 'Krrrn Trr'],
    ['Cenarion Circle', 'Cenrrrn Cirrgl'],
    ['SI:7', 'MR-7'],
    ['Alliance', 'Finlliance'],
    ['Horde', 'Mrrglde'],
    ['Azmerloth', 'Azmerloth'],
    ['Mrrglblight', 'Mrrglblight'],
    ['Murloc timeline · Mrrglblight', 'Mrrgl timeline · Mrrglblight'],
  ];

  for (const [source, expected] of canonical) {
    const translated = murlocize(source);
    assert.equal(translated, expected, `${source} -> ${expected}`);
    assert.equal(murlocize(translated), translated, `idempotent for ${source}`);
  }
});

test('curated worlds, continents, capitals, moons, and compound strings translate cleanly', () => {
  const places = [
    ['Great Dark Beyond', 'Great Drrgl Beyrrgld'],
    ['Kalimdor', 'Kalimrrgl'],
    ['Eastern Kingdoms', 'Eastern Kingdrrgls'],
    ['Northrend', 'Northrrgl'],
    ['Pandaria', 'Pandarrgla'],
    ['Broken Isles', 'Brokrrgl Isles'],
    ['Kul Tiras', 'Grrl Tiras'],
    ['Zandalar', 'Zandrrglar'],
    ['Dragon Isles', 'Mrrglon Isles'],
    ['Khaz Algar', 'Khaz Mrrglar'],
    ['Quel’Thalas', 'Grrl’Thalas'],
    ["Quel'Thalas", 'Grrl’Thalas'],
    ['The Maelstrom', 'The Mrrglstrom'],
    ['Outland', 'Outlrrgl'],
    ['Draenor', 'Draenrrgl'],
    ['Argus', 'Argrrgl'],
    ['Shadowlands', 'Shadrrgllands'],
    ['Emerald Dream', 'Emerrgld Drgglm'],
    ['K’aresh', 'K’arrglsh'],
    ["K'aresh", 'K’arrglsh'],
    ['Predacea', 'Predrrglea'],
    ['Caverns of Time', 'Cavrrgls of Mrrgl'],
    ['Stormwind City', 'Stormwrrgl City'],
    ['Stormwind', 'Stormwrrgl'],
    ['Orgrimmar', 'Orgrimmrrgl'],
    ['Ironforge', 'Ironfrrgl'],
    ['Thunder Bluff', 'Thundrrgl Blrrgl'],
    ['Darnassus', 'Darnrrglsus'],
    ['Undercity', 'Underrglcity'],
    ['Silvermoon City', 'Silvermrrgl City'],
    ['Dalaran', 'Dalarrgl'],
    ['Valdrakken', 'Valdrrglken'],
    ['Dornogal', 'Dornrrgl'],
    ['Shattrath City', 'Shattrrgl City'],
    ['Oribos', 'Oribblgl'],
    ['Boralus', 'Borrrglus'],
    ['Dazar’alor', 'Dazarrglor'],
    ['The Exodar', 'The Exodrrgl'],
    ['Thaldraszus', 'Thaldrrglszus'],
    ['Tanaris', 'Tanarrgls'],
    ['Elwynn Forest', 'Elwrrgl Forrglst'],
    ['Durotar', 'Durrgltar'],
    ['Zaralek Cavern', 'Zarrgllek Cavrrgl'],
    ['White Lady', 'White Mrrgldy'],
    ['Blue Child', 'Blrrgl Chrrgld'],
    ['Sun', 'Srrgl'],
    ['Worlds', 'Wrrglds'],
    ['The worldsoul', 'The mrrglsoul'],
  ];

  for (const [source, expected] of places) {
    assert.equal(murlocize(source), expected, source);
    assert.equal(murlocize(expected), expected, `idempotent for ${source}`);
  }

  // Preserves uppercase/lowercase variants and compound separators
  assert.equal(murlocize('AZEROTH'), 'AZMERLOTH');
  assert.equal(murlocize('azeroth'), 'azmerloth');
  assert.equal(murlocize('Kalimdor → Eastern Kingdoms'), 'Kalimrrgl → Eastern Kingdrrgls');
  assert.equal(murlocize('Outland ↔ Draenor'), 'Outlrrgl ↔ Draenrrgl');
  assert.equal(murlocize('Stormwind / Orgrimmar'), 'Stormwrrgl / Orgrimmrrgl');
  assert.ok(murlocize('Timeways · Tanaris').endsWith(' · Tanarrgls'));
  assert.ok(murlocize('Azeroth’s sky').startsWith('Azmerloth’s '));
  assert.equal(murlocize(''), '');
  assert.equal(murlocize(null), null);
});

test('deterministic fallback murlocizes arbitrary Warcraft zones reliably and idempotently', () => {
  const zones = [
    'Elwynn Forest',
    'Howling Fjord',
    'Stranglethorn Vale',
    'Zangarmarsh',
    'Shadowmoon Valley',
    'Bastion',
    'The Waking Shores',
    'Isle of Dorn',
    'Plaguelands',
    'Eversong Woods',
    'Un’Goro Crater',
    'Zul’Aman',
  ];

  for (const zone of zones) {
    const first = murlocize(zone);
    const second = murlocize(zone);
    const doubleApplied = murlocize(first);

    assert.ok(first.length > 0, `${zone} produces non-empty output`);
    assert.notEqual(first, zone, `${zone} is transformed`);
    assert.equal(first, second, `${zone} is deterministic`);
    assert.equal(doubleApplied, first, `${zone} is idempotent (never double-murlocized)`);
  }

  // Short connectors stay intact for readable comedy
  assert.ok(murlocize('The Waking Shores').startsWith('The '));
  assert.ok(murlocize('Isle of Dorn').includes(' of '));
});

test('Murloc mode state toggles, notifies subscribers only on change, and cleans up', () => {
  try {
    setMurlocMode(false);
    assert.equal(isMurlocMode(), false);

    const events = [];
    const unsubscribe = subscribeMurlocMode(state => events.push(state));

    assert.equal(setMurlocMode(false), false);
    assert.deepEqual(events, []);

    assert.equal(setMurlocMode(true), true);
    assert.equal(isMurlocMode(), true);
    assert.deepEqual(events, [true]);

    assert.equal(setMurlocMode(true), true);
    assert.deepEqual(events, [true]);

    assert.equal(toggleMurlocMode(), false);
    assert.equal(isMurlocMode(), false);
    assert.deepEqual(events, [true, false]);

    assert.equal(toggleMurlocMode(), true);
    assert.equal(isMurlocMode(), true);
    assert.deepEqual(events, [true, false, true]);

    unsubscribe();
    setMurlocMode(false);
    assert.deepEqual(events, [true, false, true]);
  } finally {
    setMurlocMode(false);
  }
  assert.equal(isMurlocMode(), false);
});

test('Azmerloth unlocks from Dragonflight onward and links to Caverns of Time in the Worlds camera', () => {
  for (const era of ['burning-crusade', 'wrath', 'cataclysm', 'mists', 'warlords', 'legion', 'battle-for-azeroth', 'shadowlands']) {
    assert.equal(availableAtExpansion(expansionById.get(era), 'azmerloth'), false, `${era} should not unlock Azmerloth`);
  }
  for (const era of ['dragonflight', 'the-war-within', 'midnight']) {
    assert.equal(availableAtExpansion(expansionById.get(era), 'azmerloth'), true, `${era} should unlock Azmerloth`);
  }
  assert.equal(worldsForExpansion(editions.classic, expansionById.get('classic')).includes('azmerloth'), false);
  assert.equal(worldsForExpansion(editions.retail, expansionById.get('shadowlands')).includes('azmerloth'), false);
  assert.equal(worldsForExpansion(editions.retail, expansionById.get('dragonflight')).includes('azmerloth'), true);
  assert.equal(worldsForExpansion(editions.retail, expansionById.get('midnight')).includes('azmerloth'), true);
  assert.equal(worldsForExpansion(editions.forever, foreverExpansion).includes('azmerloth'), false);

  const layout = {
    azeroth: [.445, .423, .24],
    'caverns-of-time': [.709, .114, .075],
    azmerloth: [.626, .098, .054],
  };
  const projected = projectWorldLayout(layout, { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 }, 1.5);
  assert.equal(projected.azmerloth[3], -.38);
  assert.ok(projected.azmerloth[2] < projected['caverns-of-time'][2]);

  // Verify drawWorldConnections draws an arc from Caverns of Time to Azmerloth without a direct Azeroth -> Azmerloth line.
  const curves = [];
  const gradientStub = { addColorStop() {} };
  const fakeCtx = {
    clearRect() {},
    save() {},
    restore() {},
    beginPath() { this._start = null; },
    moveTo(x, y) { this._start = [x, y]; },
    quadraticCurveTo(_cx, _cy, x, y) { curves.push({ from: this._start, to: [x, y], stroke: this.strokeStyle, shadow: this.shadowColor }); },
    setLineDash() {},
    stroke() {},
    createLinearGradient() { return gradientStub; },
  };
  const available = new Set(['azeroth', 'caverns-of-time', 'azmerloth']);
  drawWorldConnections(fakeCtx, 1000, 1000, projected, available, 1200, [], false);

  const azmPoint = [projected.azmerloth[0] * 1000, projected.azmerloth[1] * 1000];
  const cotPoint = [projected['caverns-of-time'][0] * 1000, projected['caverns-of-time'][1] * 1000];
  const azPoint = [projected.azeroth[0] * 1000, projected.azeroth[1] * 1000];
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;

  assert.ok(
    curves.some(c => near(c.from, cotPoint) && near(c.to, azmPoint)),
    'should draw timeway arc from Caverns of Time to Azmerloth',
  );
  assert.equal(
    curves.some(c => near(c.from, azPoint) && near(c.to, azmPoint)),
    false,
    'should not draw a direct connection from Azeroth to Azmerloth',
  );
});
