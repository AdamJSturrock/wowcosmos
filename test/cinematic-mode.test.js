import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCinematicMode } from '../src/cinematic-mode.js';
import { adjacentExpansion, cinematicScaleBand, cinematicSurfaceKey, tourStops } from '../src/cinematic-tour.js';
import { displayMapRegion, editions, focusFor } from '../src/editions.js';
import { expansions, foreverExpansion } from '../src/expansion-timeline.js';
import { retailDetailReveal } from '../src/retail-overview.js';
import { nativeDetailReveal } from '../src/retail-native-detail.js';
import { dornCutawayReveal, khazDetailReveal } from '../src/retail-dorn-surface.js';

function createFakeDom() {
  const listeners = new Map();
  const attrs = new Set();
  const dataset = {};

  function addListener(target, type, fn) {
    const key = `${target}:${type}`;
    if (!listeners.has(key)) listeners.set(key, []);
    listeners.get(key).push(fn);
  }
  function dispatch(target, type, event = {}) {
    const key = `${target}:${type}`;
    for (const fn of listeners.get(key) || []) fn(event);
  }

  const fakeWindow = {
    matchMedia: () => ({ matches: false }),
    setTimeout,
    clearTimeout,
    performance: { now: () => performance.now() },
  };
  const fakeDocument = {
    defaultView: fakeWindow,
    hidden: false,
    activeElement: null,
    addEventListener: (type, fn) => addListener('document', type, fn),
  };
  const shell = {
    ownerDocument: fakeDocument,
    dataset,
    toggleAttribute(name, force) {
      const next = force === undefined ? !attrs.has(name) : Boolean(force);
      if (next) attrs.add(name);
      else attrs.delete(name);
      return next;
    },
    hasAttribute: name => attrs.has(name),
  };
  const autoplayAttrs = new Map();
  const buttons = {
    pause: { textContent: 'Pause', focus() {} },
    explore: { disabled: false, focus() {} },
    exit: { focus() {} },
    autoplay: {
      setAttribute: (k, v) => autoplayAttrs.set(k, v),
      getAttribute: k => autoplayAttrs.get(k),
      focus() {},
    },
  };
  const controls = {
    querySelector: selector => {
      if (selector.includes('pause')) return buttons.pause;
      if (selector.includes('explore')) return buttons.explore;
      if (selector.includes('exit')) return buttons.exit;
      if (selector.includes('autoplay')) return buttons.autoplay;
      return null;
    },
    addEventListener: (type, fn) => addListener('controls', type, fn),
  };

  return { shell, controls, buttons, dispatch };
}

test('cinematic mode hides library, videos, and language switcher buttons in CSS', () => {
  const cinematicCss = readFileSync(new URL('../src/cinematic-mode.css', import.meta.url), 'utf8');
  const placeLoreCss = readFileSync(new URL('../src/place-lore.css', import.meta.url), 'utf8');
  assert.match(cinematicCss, /\.workspace\[data-cinematic\][\s\S]*\.atlas-library/);
  assert.match(cinematicCss, /\.workspace\[data-cinematic\][\s\S]*\.atlas-videos/);
  assert.match(cinematicCss, /\.workspace\[data-cinematic\][\s\S]*\.lang-switcher--atlas/);
  assert.doesNotMatch(placeLoreCss, /\.workspace\[data-cinematic\]\s+\.atlas-library/);
  assert.doesNotMatch(placeLoreCss, /\.workspace\[data-cinematic\]\s+\.atlas-videos/);
  assert.doesNotMatch(placeLoreCss, /\.workspace\[data-cinematic\]\s+\.lang-switcher--atlas/);
});

test('cinematic mode fades controls after pointer idle and wakes on movement or stop', async () => {
  const { shell, controls, dispatch } = createFakeDom();
  const cinematic = createCinematicMode({
    shell,
    controls,
    idleDelay: 35,
    async playShot(_shot, { shown }) { shown(); },
  });

  cinematic.start([{ id: 'azeroth', duration: 60000 }]);
  assert.equal(shell.hasAttribute('data-cinematic-idle'), false);

  await new Promise(resolve => setTimeout(resolve, 60));
  assert.equal(shell.hasAttribute('data-cinematic-idle'), true);

  // Moving the pointer wakes the UI.
  dispatch('document', 'pointermove', { clientX: 120, clientY: 240 });
  assert.equal(shell.hasAttribute('data-cinematic-idle'), false);

  // Repeated pointermove at the exact same coordinates should not keep waking it.
  await new Promise(resolve => setTimeout(resolve, 20));
  dispatch('document', 'pointermove', { clientX: 120, clientY: 240 });
  await new Promise(resolve => setTimeout(resolve, 35));
  assert.equal(shell.hasAttribute('data-cinematic-idle'), true);

  // Keydown wakes the UI again.
  dispatch('document', 'keydown', { key: 'Shift', defaultPrevented: false, target: { closest: () => null } });
  assert.equal(shell.hasAttribute('data-cinematic-idle'), false);

  // Exiting cinematic mode clears the idle state and timer.
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.equal(shell.hasAttribute('data-cinematic-idle'), true);
  cinematic.stop();
  assert.equal(shell.hasAttribute('data-cinematic-idle'), false);
});

test('cinematic mode auto-advances across expansions when All eras is on and loops when off', async () => {
  const { shell, controls, buttons, dispatch } = createFakeDom();
  const played = [];
  const eraSteps = [];
  const cinematic = createCinematicMode({
    shell,
    controls,
    idleDelay: 5000,
    async playShot(shot, { shown }) {
      played.push(shot.id);
      shown();
    },
    onEraStep(dir, meta) {
      eraSteps.push({ dir, ...meta });
      cinematic.select([{ id: dir > 0 ? 'next-era-1' : 'prev-era-last', duration: 60000 }], dir < 0 && meta.fromBoundary ? -1 : 0);
      return true;
    },
  });

  cinematic.start([{ id: 'stop-1', duration: 60000 }, { id: 'stop-2', duration: 60000 }]);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(buttons.autoplay.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(played, ['stop-1']);

  // Stepping past the last stop auto-advances to the next expansion.
  dispatch('controls', 'click', { target: { closest: () => ({ dataset: { tour: 'next' } }) } });
  await new Promise(resolve => setTimeout(resolve, 0));
  dispatch('controls', 'click', { target: { closest: () => ({ dataset: { tour: 'next' } }) } });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(eraSteps.length, 1);
  assert.deepEqual(eraSteps[0], { dir: 1, fromBoundary: true });
  assert.equal(played.at(-1), 'next-era-1');

  // Explicit prev-era / next-era shortcuts work via keyboard '[' and ']'.
  dispatch('document', 'keydown', { key: '[', defaultPrevented: false, preventDefault() {}, target: { closest: () => null } });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.deepEqual(eraSteps.at(-1), { dir: -1, fromBoundary: false });

  // Toggling All eras off keeps playback looping inside the current era.
  dispatch('controls', 'click', { target: { closest: () => ({ dataset: { tour: 'autoplay' } }) } });
  assert.equal(buttons.autoplay.getAttribute('aria-pressed'), 'false');
  const countBefore = eraSteps.length;
  dispatch('controls', 'click', { target: { closest: () => ({ dataset: { tour: 'next' } }) } });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(eraSteps.length, countBefore);
  cinematic.stop();
});

test('all expansion tours are comprehensive and avoid Great Dark Beyond repeats', () => {
  const allTours = expansions.map(era => ({
    era,
    stops: tourStops(editions[era.edition || 'retail'], era, (k, id) => `#${era.id}/${k}/${id || ''}`, () => 'lore'),
  }));

  for (const { era, stops } of allTours) {
    assert.ok(stops.length >= 7, `${era.id} should have a rich multi-stop tour (got ${stops.length})`);
    const worldsStops = stops.filter(stop => stop.kind === 'worlds');
    assert.ok(worldsStops.length <= 1, `${era.id} should have at most 1 Great Dark Beyond stop (got ${worldsStops.length})`);
    assert.notEqual(
      stops[0].kind === 'worlds' && stops.at(-1).kind === 'worlds',
      true,
      `${era.id} should never both start and end on the Great Dark Beyond`,
    );
  }

  // Adjacent expansions on the infinite main-timeline loop never play Great Dark Beyond back-to-back.
  for (let i = 0; i < allTours.length; i++) {
    const current = allTours[i];
    const next = allTours[(i + 1) % allTours.length];
    assert.notEqual(
      current.stops.at(-1).kind === 'worlds' && next.stops[0].kind === 'worlds',
      true,
      `${current.era.id} -> ${next.era.id} should not play Great Dark Beyond back-to-back`,
    );
  }

  // Forever has its own full tour including Zephras Isle and no Great Dark Beyond.
  const foreverStops = tourStops(editions.forever, foreverExpansion, (k, id) => `#forever/${k}/${id || ''}`, () => 'lore');
  assert.ok(foreverStops.length >= 25);
  assert.equal(foreverStops.filter(s => s.kind === 'worlds').length, 0);
  assert.equal(foreverStops.at(-1).id, 'zephras-isle');
});

test('adjacentExpansion loops the main timeline and bridges Forever cleanly', () => {
  assert.equal(adjacentExpansion(expansions.at(-1), 1).id, expansions[0].id);
  assert.equal(adjacentExpansion(expansions[0], -1).id, expansions.at(-1).id);
  assert.equal(adjacentExpansion(foreverExpansion, 1).id, 'burning-crusade');
  assert.equal(adjacentExpansion(foreverExpansion, -1).id, 'classic');
});

test('cinematicScaleBand keeps globe shots strictly outside world/continent/zone transition blur bands', () => {
  const inBand = (value, [lo, hi]) => value > lo && value < hi;
  for (const era of [...expansions, foreverExpansion]) {
    const catalog = editions[era.edition || 'retail'];
    const stops = tourStops(catalog, era, (k, id) => `#${era.id}/${k}/${id || ''}`, () => 'lore');
    for (const shot of stops) {
      if (shot.kind === 'worlds') continue;
      const region = shot.region;
      const place = shot.place;
      const display = region ? displayMapRegion(region, place) : undefined;
      if (display?.projection === 'plane') continue;
      const { scale } = region ? focusFor(region, place) : { scale: 1 };
      const band = cinematicScaleBand(shot, scale, display);
      assert.ok(band.min <= band.target && band.target <= band.max, `${era.id}/${shot.id} band order`);
      const onAzeroth = !region || !region.world || region.world === 'azeroth';
      for (const s of [band.min, band.target, band.max]) {
        if (onAzeroth) {
          assert.equal(inBand(s, retailDetailReveal), false, `${era.id}/${shot.id} scale ${s} enters retailDetailReveal`);
        }
        if (shot.kind === 'zone' || shot.kind === 'city') {
          if (place?.id === 'isle-of-dorn') {
            assert.equal(inBand(s, dornCutawayReveal), false, `isle-of-dorn scale ${s} enters dornCutawayReveal`);
            assert.equal(inBand(s, khazDetailReveal), false, `isle-of-dorn scale ${s} enters khazDetailReveal`);
          } else {
            assert.equal(inBand(s, nativeDetailReveal), false, `${era.id}/${shot.id} scale ${s} enters nativeDetailReveal`);
            assert.equal(inBand(s, [2.1, 3.25]), false, `${era.id}/${shot.id} scale ${s} enters zone reveal`);
          }
        }
        if (shot.kind === 'region' && !region?.seaIsland && !region?.surface) {
          assert.equal(inBand(s, [2.1, 3.25]), false, `${era.id}/${shot.id} region scale ${s} enters zone reveal`);
        }
      }
    }
  }
});

test('cinematicSurfaceKey enables continuous multi-zone glides on shared surfaces and fade cuts across worlds', () => {
  const wrathStops = tourStops(editions.retail, expansions.find(e => e.id === 'wrath'), (k, id) => `#wrath/${k}/${id || ''}`, () => 'lore');
  const fjord = wrathStops.find(s => s.id === 'howling-fjord');
  const grizzly = wrathStops.find(s => s.id === 'grizzly-hills');
  assert.equal(cinematicSurfaceKey(fjord, displayMapRegion), 'globe:azeroth');
  assert.equal(cinematicSurfaceKey(grizzly, displayMapRegion), 'globe:azeroth');

  const tbcStops = tourStops(editions.retail, expansions.find(e => e.id === 'burning-crusade'), (k, id) => `#tbc/${k}/${id || ''}`, () => 'lore');
  const hellfire = tbcStops.find(s => s.id === 'hellfire-peninsula');
  const nagrand = tbcStops.find(s => s.id === 'nagrand');
  assert.equal(cinematicSurfaceKey(hellfire, displayMapRegion), 'plane:outland');
  assert.equal(cinematicSurfaceKey(nagrand, displayMapRegion), 'plane:outland');

  const slStops = tourStops(editions.retail, expansions.find(e => e.id === 'shadowlands'), (k, id) => `#sl/${k}/${id || ''}`, () => 'lore');
  const bastion = slStops.find(s => s.id === 'bastion');
  const ardenweald = slStops.find(s => s.id === 'ardenweald');
  assert.notEqual(cinematicSurfaceKey(bastion, displayMapRegion), cinematicSurfaceKey(ardenweald, displayMapRegion));
});
