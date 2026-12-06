import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCinematicMode } from '../src/cinematic-mode.js';
import { createCinematicStage, resolveCinematicArtwork } from '../src/cinematic-stage.js';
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

test('cinematic mode supports toggling main theme music via button click and M key', async () => {
  const { shell, controls, dispatch } = createFakeDom();
  let toggles = 0;
  const cinematic = createCinematicMode({
    shell,
    controls,
    idleDelay: 5000,
    onMusicToggle() { toggles++; },
    async playShot(_shot, { shown }) { shown(); },
  });

  cinematic.start([{ id: 'azeroth', duration: 60000 }]);
  await new Promise(resolve => setTimeout(resolve, 0));

  dispatch('controls', 'click', { target: { closest: () => ({ dataset: { tour: 'music' } }) } });
  assert.equal(toggles, 1);

  dispatch('document', 'keydown', { key: 'm', defaultPrevented: false, preventDefault() {}, target: { closest: () => null } });
  assert.equal(toggles, 2);

  dispatch('document', 'keydown', { key: 'M', defaultPrevented: false, preventDefault() {}, target: { closest: () => null } });
  assert.equal(toggles, 3);

  cinematic.stop();
});

test('cinematic mode loops main theme soundtrack and restores loop preference on exit', async () => {
  const { createRegionSoundtrack } = await import('../src/region-soundtrack.js');
  const prevAudio = globalThis.Audio;
  const prevDocument = globalThis.document;
  const prevWindow = globalThis.window;

  const audioInstances = [];
  globalThis.Audio = class FakeAudio {
    constructor() {
      this.loop = false;
      this.volume = 1;
      this.paused = true;
      this.ended = false;
      this.src = '';
      this.currentTime = 0;
      this.listeners = new Map();
      audioInstances.push(this);
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      this.listeners.get(type).push(fn);
    }
    emit(type) { for (const fn of this.listeners.get(type) || []) fn(); }
    play() {
      this.paused = false;
      this.emit('play');
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
      this.emit('pause');
    }
  };
  globalThis.document = { hidden: false, addEventListener() {} };
  globalThis.window = { addEventListener() {} };

  try {
    const toggleBtn = { setAttribute() {}, addEventListener() {}, focus() {} };
    const panel = { hidden: true };
    const playButton = { textContent: 'Play', addEventListener() {} };
    const loopInput = { checked: false, addEventListener() {} };
    const status = { textContent: '' };
    const root = {
      hidden: true,
      dataset: {},
      contains: () => false,
      addEventListener() {},
      querySelector(sel) {
        if (sel.includes('aria-controls')) return toggleBtn;
        if (sel === '#soundtrack-panel') return panel;
        if (sel.includes('data-soundtrack-play')) return playButton;
        if (sel === 'input') return loopInput;
        if (sel.includes('status')) return status;
        return null;
      },
    };

    const update = createRegionSoundtrack(root);
    const states = [];
    update.onStateChange(active => states.push(active));
    const audio = audioInstances[0];
    assert.equal(audio.loop, false);

    // Entering cinematic mode starts the main theme on loop even if the panel loop checkbox is unchecked.
    update(true, { cinematic: true });
    assert.equal(audio.loop, true);
    assert.equal(audio.paused, false);
    assert.equal(states.at(-1), true);

    // Toggling mutes and unmutes cleanly.
    assert.equal(update.toggle(), false);
    assert.equal(audio.paused, true);
    assert.equal(states.at(-1), false);
    assert.equal(update.toggle(), true);
    assert.equal(audio.paused, false);
    assert.equal(states.at(-1), true);

    // Exiting cinematic mode pauses playback and restores the user's loop checkbox preference.
    update(false, { cinematic: false });
    assert.equal(audio.paused, true);
    assert.equal(audio.loop, false);
    assert.equal(states.at(-1), false);
  } finally {
    globalThis.Audio = prevAudio;
    globalThis.document = prevDocument;
    globalThis.window = prevWindow;
  }
});

test('cinematic mode supports toggling zone artwork via button click and A key', async () => {
  const { shell, controls, dispatch } = createFakeDom();
  let toggles = 0;
  const cinematic = createCinematicMode({
    shell,
    controls,
    idleDelay: 5000,
    onArtworkToggle() { toggles++; },
    async playShot(_shot, { shown }) { shown(); },
  });

  cinematic.start([{ id: 'azeroth', duration: 60000 }]);
  await new Promise(resolve => setTimeout(resolve, 0));

  dispatch('controls', 'click', { target: { closest: () => ({ dataset: { tour: 'artwork' } }) } });
  assert.equal(toggles, 1);

  dispatch('document', 'keydown', { key: 'a', defaultPrevented: false, preventDefault() {}, target: { closest: () => null } });
  assert.equal(toggles, 2);

  dispatch('document', 'keydown', { key: 'A', defaultPrevented: false, preventDefault() {}, target: { closest: () => null } });
  assert.equal(toggles, 3);

  cinematic.stop();
});

test('resolveCinematicArtwork resolves zone media, curated stop art, and avoids consecutive duplicate fallbacks', () => {
  const classic = expansions.find(e => e.id === 'classic');
  const classicStops = tourStops(editions.classic, classic, (k, id) => `#classic/${k}/${id || ''}`, () => 'lore');
  const elwynn = classicStops.find(s => s.id === 'elwynn-forest');
  const elwynnArt = resolveCinematicArtwork({ shot: elwynn, catalog: editions.classic, expansion: classic });
  assert.ok(elwynnArt.length >= 1, 'Elwynn Forest should resolve zone artwork');
  assert.equal(elwynnArt[0].source, 'zone');

  const worldsArt = resolveCinematicArtwork({ shot: { id: 'worlds', kind: 'worlds', name: 'Great Dark Beyond' } });
  assert.equal(worldsArt.length, 1);
  assert.equal(worldsArt[0].source, 'curated');

  // Repeating the same curated fallback back-to-back returns empty so the stage fades out cleanly.
  const repeated = resolveCinematicArtwork({
    shot: { id: 'worlds', kind: 'worlds', name: 'Great Dark Beyond' },
    previousSrc: worldsArt[0].src,
  });
  assert.equal(repeated.length, 0);
});

test('createCinematicStage crossfades A/B slots, falls back on error, pauses, and fades out before shot end', async () => {
  function makeClassList() {
    const set = new Set();
    return {
      add: name => set.add(name),
      remove: name => set.delete(name),
      contains: name => set.has(name),
    };
  }
  const slotA = { src: '', alt: '', classList: makeClassList() };
  const slotB = { src: '', alt: '', classList: makeClassList() };
  const titleEl = { textContent: '' };
  const creditEl = { textContent: '', hidden: false };
  const container = {
    hidden: true,
    dataset: {},
    classList: makeClassList(),
    ownerDocument: {
      defaultView: {
        setTimeout,
        clearTimeout,
        performance: { now: () => performance.now() },
        requestAnimationFrame: fn => fn(),
      },
    },
    querySelector(sel) {
      if (sel.includes('"a"')) return slotA;
      if (sel.includes('"b"')) return slotB;
      if (sel.includes('title')) return titleEl;
      if (sel.includes('credit')) return creditEl;
      return null;
    },
  };

  class FakeImage {
    set src(url) {
      this._src = url;
      queueMicrotask(() => {
        if (url.includes('broken')) {
          this.onerror?.();
          return;
        }
        this.naturalWidth = url.includes('portrait') ? 400 : 1200;
        this.naturalHeight = url.includes('portrait') ? 600 : 750;
        this.onload?.();
      });
    }
    get src() { return this._src; }
  }

  const states = [];
  const stage = createCinematicStage(container, {
    ImageCtor: FakeImage,
    leadInMs: 10,
    fadeOutMarginMs: 25,
    onStateChange: enabled => states.push(enabled),
  });

  // First candidate fails; second succeeds as landscape and fades in.
  stage.show([
    { src: 'https://example.test/broken.jpg', title: 'Broken', credit: 'None' },
    { src: 'https://example.test/elwynn.jpg', title: 'Elwynn Forest', credit: 'Blizzard' },
  ], { duration: 1900, reducedMotion: false });

  await new Promise(resolve => setTimeout(resolve, 35));
  assert.equal(container.hidden, false);
  assert.equal(container.classList.contains('is-active'), true);
  assert.equal(container.dataset.orientation, 'landscape');
  assert.equal(slotB.classList.contains('is-visible'), true);
  assert.equal(slotB.src, 'https://example.test/elwynn.jpg');
  assert.equal(titleEl.textContent, 'Elwynn Forest');
  assert.equal(creditEl.textContent, 'Blizzard');

  // Next shot with motion enabled fades out fully before swapping aspect ratio from landscape to portrait.
  stage.show([
    { src: 'https://example.test/portrait-cover.webp', title: 'Northrend', credit: 'Exploring Azeroth' },
  ], { duration: 1900, reducedMotion: false });

  await new Promise(resolve => setTimeout(resolve, 25));
  assert.equal(container.classList.contains('is-active'), false);
  assert.equal(container.dataset.swapping, 'true');
  assert.equal(container.dataset.orientation, 'landscape');

  await new Promise(resolve => setTimeout(resolve, 410));
  assert.equal(container.dataset.swapping, undefined);
  assert.equal(container.dataset.orientation, 'portrait');
  assert.equal(container.classList.contains('is-active'), true);
  assert.equal(slotA.classList.contains('is-visible'), true);
  assert.equal(slotB.classList.contains('is-visible'), false);

  // Reduced-motion mode swaps immediately without waiting for the fade-out delay.
  stage.show([
    { src: 'https://example.test/nagrand.jpg', title: 'Nagrand', credit: 'Blizzard' },
  ], { duration: 1900, reducedMotion: true });

  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(container.dataset.orientation, 'landscape');
  assert.equal(slotB.classList.contains('is-visible'), true);
  assert.equal(slotA.classList.contains('is-visible'), false);

  // Pausing sets data-paused and toggling off fades out, then toggling back on restores.
  stage.setPaused(true);
  assert.equal(container.dataset.paused, 'true');
  assert.equal(stage.toggle(), false);
  assert.equal(container.classList.contains('is-active'), false);
  assert.equal(states.at(-1), false);

  assert.equal(stage.toggle(), true);
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(container.classList.contains('is-active'), true);
  assert.equal(states.at(-1), true);

  stage.clear();
  assert.equal(container.hidden, true);
  assert.equal(container.classList.contains('is-active'), false);
  assert.equal(stage.currentSrc, '');
});

test('cinematic zone artwork uses standard CSS feathered edge masking without vendor prefixes', () => {
  const css = readFileSync(new URL('../src/cinematic-mode.css', import.meta.url), 'utf8');
  assert.match(css, /\.cinematic-art-veil\s*\{[\s\S]*mask-image:/);
  assert.match(css, /\.cinematic-art-veil\s*\{[\s\S]*mask-composite:\s*intersect;/);
  assert.doesNotMatch(css, /-webkit-mask-image/);
});

test('cinematic mode pre-stages native zone maps for glides, fade-cuts, cities, and all editions', () => {
  const appJs = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const globeJs = readFileSync(new URL('../src/globe.js', import.meta.url), 'utf8');
  assert.match(appJs, /globe\.cinematicDetail\(point,\s*scale,\s*shot,\s*\{\s*stage:\s*true\s*\}\)/);
  assert.match(appJs, /if\s*\(ready\s*&&\s*shot\.kind\s*!==\s*'worlds'\s*&&\s*shot\.kind\s*!==\s*'world'\)/);
  assert.doesNotMatch(globeJs, /atlas\.requestNative\s*=\s*!retail/);
  assert.match(globeJs, /atlas\.stageNative\s*=/);
  assert.match(globeJs, /atlas\.applyStagedNative\s*=/);
  assert.match(globeJs, /state\.edition\s*===\s*'retail'\s*&&\s*nativeTileIds/);
});
