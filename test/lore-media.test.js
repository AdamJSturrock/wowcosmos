import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import {
  CUTOUT_REVEALS,
  STAGE_CORNERS,
  STAGE_REVEALS,
  createAudioTourStage,
  resolveStageCue,
} from '../src/audio-tour-stage.js';
import { editions } from '../src/editions.js';
import { expansionAt, expansionById, expansions } from '../src/expansion-timeline.js';
import { locationKeywords, locationLore, locationMetaDescription, locationPageTitle } from '../src/location-lore.js';
import { loreReferences, placeMedia } from '../src/lore-media.js';
import { canonicalSocialEntries, socialDestination, socialPath } from '../src/social-catalog.js';

test('lore galleries exclude the atlas maps at every level and in every edition', () => {
  for (const catalog of Object.values(editions)) {
    const expansion = expansionAt(catalog.id);
    for (const place of [...catalog.regions, ...catalog.zones]) {
      const region = catalog.regionById.get(place.region);
      const media = placeMedia({ id: place.id, place, catalog, expansion });
      for (const frame of media.frames) {
        assert.ok(frame.name && frame.credit && frame.image, place.id);
        assert.notEqual(frame.image, place.image, place.id);
        assert.notEqual(frame.image, region?.image, place.id);
        assert.notEqual(frame.image, catalog.image, place.id);
        assert.doesNotMatch(frame.image, /lore-uncharted-world/);
      }
    }
    for (const era of catalog.id === 'retail' ? expansions.filter(era => era.regions || era.id === 'midnight') : [expansion]) {
      assert.deepEqual(placeMedia({ id: 'worlds', catalog, expansion: era }).frames, []);
    }
  }
});

test('the Emerald Dream uses published scenery and the earlier chart has no scenery gallery', () => {
  const catalog = editions.retail;
  const expansion = expansionAt('retail');
  const media = id => placeMedia({ id, place: catalog.regionById.get(id), catalog, expansion });
  const [dream] = media('emerald-dream-echo').frames;
  assert.match(dream.image, /WMV150BYV40T1693945699734\.png$/);
  assert.equal(dream.credit, 'Blizzard Entertainment');
  assert.notEqual(dream.image, media('emerald-dream').frames[0].image);
  assert.deepEqual(media('emerald-dream-early').frames, []);
});

test('existing atlas illustrations have destination-specific artwork and credits', async () => {
  const catalog = editions.retail;
  const expansion = expansionAt('retail');
  for (const [id, asset] of [['argus', 'argus-skybox'], ['netherlight-temple', 'world-surface-netherlight-temple']]) {
    const [frame] = placeMedia({ id, place: catalog.regionById.get(id), catalog, expansion }).frames;
    assert.equal(frame.image, new URL(`../src/${asset}.webp`, import.meta.url).href);
    assert.equal(frame.credit, 'WoWCosmos · AI illustration');
    await access(new URL(frame.image));
  }
});

test('the Hinterlands and Eastern Plaguelands use credited in-game scenery', () => {
  const catalog = editions.retail;
  for (const [id, file] of [['the-hinterlands', 'lore-hinterlands'], ['eastern-plaguelands', 'lore-eastern-plaguelands']]) {
    const place = catalog.zoneById.get(id);
    const [frame] = placeMedia({ id, place, catalog, expansion: expansionAt('retail') }).frames;
    assert.ok(frame.image.endsWith(`/${file}.webp`), id);
    assert.match(frame.fullImage, /^https:\/\/warcraft\.wiki\.gg\/images\//);
    assert.match(frame.url, /wiki\/File:/);
    assert.equal(frame.credit, 'Blizzard · Warcraft Wiki');
  }
});

test('Hellfire Peninsula uses local Peter Lee concept art on disk with full-res expansion', async () => {
  const catalog = editions.retail;
  const place = catalog.zoneById.get('hellfire-peninsula');
  const media = placeMedia({ id: place.id, place, catalog, expansion: expansionAt('retail') });
  const [frame] = media.frames;
  assert.ok(frame.image.endsWith('/lore-hellfire-peninsula.webp'));
  assert.equal(frame.fullImage, frame.image);
  assert.equal(frame.credit, 'Peter Lee / Blizzard Entertainment');
  assert.ok(media.references.some(ref => ref.provider === 'Warcraft Wiki'));
  await access(new URL(frame.image));
});

test('Midnight Eversong uses real featured art and keeps image URLs out of Learn more', () => {
  const catalog = editions.retail;
  const place = catalog.zoneById.get('eversong-woods');
  const media = placeMedia({ id: place.id, place, catalog, expansion: expansionAt('retail') });
  assert.match(media.frames[0].image, /lore-eversong\.webp$/);
  assert.equal(media.frames[0].credit, 'Blizzard Entertainment');
  assert.ok(media.references.some(ref => ref.provider === 'Wowhead'));
  assert.ok(media.references.some(ref => ref.provider === 'Warcraft Wiki'));
  assert.deepEqual(loreReferences([
    ['Published map', 'https://wow.zamimg.com/images/wow/maps/enus/original/139.jpg'],
    ['Map provider', 'https://gearhunter.net/api/maphub-explorer.php'],
  ]), []);
});

test('Classic and Retail transformed zones display era-appropriate concept art', () => {
  const classic = editions.classic;
  const retail = editions.retail;
  const classicExp = expansionAt('classic');
  const retailExp = expansionAt('retail');

  const transformedZones = [
    'silithus', 'thousand-needles', 'orgrimmar', 'stormwind-city',
    'loch-modan', 'hillsbrad-foothills', 'darkshore', 'desolace',
    'azshara', 'arathi-highlands', 'western-plaguelands', 'teldrassil',
    'badlands', 'blasted-lands',
  ];

  for (const id of transformedZones) {
    const classicPlace = classic.zoneById.get(id);
    const retailPlace = retail.zoneById.get(id);
    const classicMedia = placeMedia({ id, place: classicPlace, catalog: classic, expansion: classicExp });
    const retailMedia = placeMedia({ id, place: retailPlace, catalog: retail, expansion: retailExp });
    assert.ok(classicMedia.frames.length > 0, `Missing Classic art for ${id}`);
    assert.ok(retailMedia.frames.length > 0, `Missing Retail art for ${id}`);
    assert.notEqual(classicMedia.frames[0].image, retailMedia.frames[0].image, `${id} should have distinct Classic vs Retail artwork`);
  }

  // Continents use era-specific artwork between Classic and Retail
  for (const regionId of ['kalimdor', 'eastern-kingdoms']) {
    const classicArt = placeMedia({ id: regionId, place: classic.regionById.get(regionId), catalog: classic, expansion: classicExp }).frames[0];
    const retailArt = placeMedia({ id: regionId, place: retail.regionById.get(regionId), catalog: retail, expansion: retailExp }).frames[0];
    assert.notEqual(classicArt.image, retailArt.image, `${regionId} should use era-specific continent art`);
  }

  // TBC vs Midnight Eversong Woods & Silvermoon City
  const tbc = expansionById.get('burning-crusade');
  for (const id of ['eversong-woods', 'silvermoon-city']) {
    const place = retail.zoneById.get(id);
    const tbcFrame = placeMedia({ id, place, catalog: retail, expansion: tbc }).frames[0];
    const midnightFrame = placeMedia({ id, place, catalog: retail, expansion: retailExp }).frames[0];
    assert.ok(tbcFrame?.image && midnightFrame?.image, id);
    assert.notEqual(tbcFrame.image, midnightFrame.image, `${id} should differ between TBC and Midnight`);
  }
});

test('all canonical EN atlas pages have unique titles, unique 110–155 char descriptions, and era-specific lore', () => {
  const entries = canonicalSocialEntries();
  const titles = new Set();
  const descriptions = new Set();
  const metaDescriptions = new Set();

  for (const entry of entries) {
    const path = socialPath(entry);
    const title = locationPageTitle(entry, 'en');
    assert.ok(!titles.has(title), `Duplicate EN title: ${title} (${path})`);
    titles.add(title);

    assert.ok(entry.description.length >= 110 && entry.description.length <= 155,
      `Entry description length out of range (${entry.description.length}) at ${path}: ${entry.description}`);
    assert.ok(!descriptions.has(entry.description), `Duplicate EN description at ${path}: ${entry.description}`);
    descriptions.add(entry.description);

    const metaDesc = locationMetaDescription(entry, 'en');
    assert.ok(metaDesc.length >= 110 && metaDesc.length <= 155,
      `Meta description length out of range (${metaDesc.length}) at ${path}: ${metaDesc}`);
    assert.ok(!metaDescriptions.has(metaDesc), `Duplicate EN metaDescription at ${path}: ${metaDesc}`);
    metaDescriptions.add(metaDesc);

    const keywords = locationKeywords(entry, 'en');
    assert.ok(keywords.length >= 4, `Expected keywords for ${path}`);
  }

  // Amirdrassil variants have distinct titles
  const wakingTree = socialDestination('#retail/era/dragonflight/dragon-isles/amirdrassil');
  const dreamTree = socialDestination('#retail/era/dragonflight/emerald-dream/amirdrassil-in-the-dream');
  assert.notEqual(locationPageTitle(wakingTree, 'en'), locationPageTitle(dreamTree, 'en'));

  // Multi-era zones have distinct era-specific leads & In This Era sections
  const classicSilithus = locationLore(socialDestination('#classic/kalimdor/silithus'), 'en');
  const retailSilithus = locationLore(socialDestination('#retail/kalimdor/silithus'), 'en');
  assert.notEqual(classicSilithus.lead, retailSilithus.lead);
  assert.equal(classicSilithus.sections[0].heading, 'In This Era');
  assert.equal(retailSilithus.sections[0].heading, 'In This Era');
  assert.notEqual(classicSilithus.sections[0].paragraphs[0], retailSilithus.sections[0].paragraphs[0]);
});

test('audio tour stage and wiki media contain zero WoW loading screens and lock stage framing cleanly', async () => {
  const loadingScreenPattern = /loadscreen|loading[_ -]?screen/i;
  const purgedLoadingScreenAssets = [
    'antorus.webp',
    'auchindoun.webp',
    'black-temple.webp',
    'castle-nathria.webp',
    'dragon-soul.webp',
    'eredath.webp',
    'naxxramas.webp',
    'nazjatar.webp',
    'sunwell-plateau.webp',
    'trial-of-the-crusader.webp',
    'vault-of-the-incarnates.webp',
  ];

  const [stageJs, wikiMediaJs, audioToursCss] = await Promise.all([
    readFile(new URL('../src/audio-tour-stage.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/lore-wiki-media.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/audio-tours.css', import.meta.url), 'utf8'),
  ]);

  // Exclude the defensive regex declaration line itself when scanning stageJs for loading screen URLs/filenames.
  const stageSourcesOnly = stageJs.replace(/const EXCLUDED_SPLASH_RE\s*=\s*[^;\n]+;/, '');
  assert.doesNotMatch(stageSourcesOnly, loadingScreenPattern, 'src/audio-tour-stage.js must contain zero loading screen URLs/filenames');
  assert.doesNotMatch(wikiMediaJs, loadingScreenPattern, 'src/lore-wiki-media.js must contain zero loading screen URLs/filenames');

  for (const filename of purgedLoadingScreenAssets) {
    assert.ok(
      !stageJs.includes(`/src/audio-tours/art/${filename}`),
      `src/audio-tour-stage.js must not reference loading-screen asset ${filename}`,
    );
  }

  // resolveStageCue defensively rejects loading-screen placeMediaFrame images and falls back cleanly.
  const cue = resolveStageCue({
    tour: { id: 'expansion-classic', title: 'World of Warcraft: Classic', stops: [{ id: 'kalimdor-stop', placeName: 'Kalimdor' }] },
    stop: { id: 'kalimdor-stop', placeName: 'Kalimdor' },
    stopIndex: 0,
    sentence: 'Across ancient plains.',
    ratio: 0.1,
    placeMediaFrame: { image: 'https://warcraft.wiki.gg/images/thumb/Classic_Kalimdor_loading_screen.jpg/560px-Classic_Kalimdor_loading_screen.jpg', name: 'Classic Kalimdor' },
  });
  assert.ok(cue?.src);
  assert.doesNotMatch(cue.src, loadingScreenPattern);

  // Portrait concept art fills its own portrait-proportioned veil with object-fit: cover so all four
  // edges dissolve seamlessly through the feathered mask without rectangular borders or blurred side wings.
  assert.match(audioToursCss, /\[data-orientation="portrait"\][^{]*\.audio-stage-veil\s*\{[^}]*aspect-ratio:\s*4\s*\/\s*5/s);
  assert.match(audioToursCss, /\.audio-stage-img\[data-orientation="portrait"\]\s*\{[^}]*object-fit:\s*cover/);
  assert.doesNotMatch(audioToursCss, /\.audio-stage-backdrop\b/);

  // Both launching and immersive audio tour chrome-hiding blocks suppress Great Dark Beyond celestial-focus chrome.
  const launchingBlock = audioToursCss.match(/html\[data-audio-tour-launching="true"\]\s+\.workspace\s+:is\(([\s\S]*?)\)\s*\{/)?.[1] || '';
  const immersiveBlock = audioToursCss.match(/\.workspace\[data-audio-tour-immersive\]\s+:is\(([\s\S]*?)\)\s*\{/)?.[1] || '';
  for (const selector of ['.celestial-lore-dock', '.celestial-lore', '.celestial-title', '.celestial-close']) {
    assert.ok(launchingBlock.includes(selector), `launching block must hide ${selector}`);
    assert.ok(immersiveBlock.includes(selector), `immersive block must hide ${selector}`);
  }
});

test('createAudioTourStage crossfades landscape and portrait slots independently without mutating outgoing slot framing', async () => {
  const makeClassList = () => {
    const set = new Set();
    return {
      add: name => set.add(name),
      remove: name => set.delete(name),
      contains: name => set.has(name),
    };
  };
  const makeNode = (extra = {}) => ({
    hidden: false,
    src: '',
    alt: '',
    textContent: '',
    className: '',
    dataset: {},
    classList: makeClassList(),
    offsetWidth: 0,
    setAttribute() {},
    removeAttribute(attr) { if (attr === 'src') this.src = ''; },
    addEventListener() {},
    ...extra,
  });

  const children = [];
  const slotA = makeNode({ dataset: { stageSlot: 'a' } });
  const slotB = makeNode({ dataset: { stageSlot: 'b' } });
  children.push(slotA, slotB);
  const viewport = {
    querySelector(sel) {
      const m = sel.match(/data-stage-backdrop="(a|b)"/);
      return m ? children.find(el => el.dataset.stageBackdrop === m[1]) || null : null;
    },
    insertBefore(node, ref) {
      const idx = children.indexOf(ref);
      children.splice(idx >= 0 ? idx : children.length, 0, node);
    },
  };
  const container = makeNode({
    hidden: true,
    ownerDocument: { createElement: () => makeNode() },
    querySelector(sel) {
      if (sel === '.audio-stage-veil') return viewport;
      if (sel === '[data-stage-slot="a"]') return slotA;
      if (sel === '[data-stage-slot="b"]') return slotB;
      return null;
    },
  });

  const origImage = globalThis.Image;
  const origRaf = globalThis.requestAnimationFrame;
  const loadedImages = [];
  globalThis.requestAnimationFrame = fn => fn();
  globalThis.Image = class FakeImage {
    constructor() {
      this.naturalWidth = 1280;
      this.naturalHeight = 720;
      this._src = '';
      loadedImages.push(this);
    }
    set src(val) {
      this._src = val;
      if (val.includes('portrait')) {
        this.naturalWidth = 570;
        this.naturalHeight = 760;
      } else {
        this.naturalWidth = 1280;
        this.naturalHeight = 720;
      }
      queueMicrotask(() => this.onload?.());
    }
    get src() { return this._src; }
    decode() { return Promise.resolve(); }
  };

  try {
    const stage = createAudioTourStage(container);
    assert.equal(viewport.querySelector('[data-stage-backdrop="a"]'), null, 'no blurred backdrop element is injected');
    assert.equal(viewport.querySelector('[data-stage-backdrop="b"]'), null, 'no blurred backdrop element is injected');

    // First cue: landscape -> lands on slot B (since activeSlot starts at 0).
    stage.show({ src: '/src/test-landscape.webp', title: 'Landscape', kind: 'concept' }, { force: true });
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.equal(slotB.dataset.orientation, 'landscape');
    assert.equal(slotB.classList.contains('is-visible'), true);

    // Second cue: portrait -> fades out completely BEFORE changing container aspect ratio/orientation, then fades in.
    stage.show({ src: '/src/test-portrait.webp', title: 'Portrait', kind: 'character' }, { force: true });
    await new Promise(resolve => setTimeout(resolve, 15));
    assert.equal(container.classList.contains('is-active'), false, 'stage must fade out completely before aspect ratio change');
    assert.equal(container.dataset.swapping, 'true');
    assert.equal(container.dataset.orientation, 'landscape', 'container must retain outgoing aspect ratio during fade-out');
    assert.equal(slotB.dataset.orientation, 'landscape', 'outgoing slot must retain its original orientation while fading out');

    // After fade-out finishes, container switches to portrait while invisible and fades the new slot in cleanly.
    await new Promise(resolve => setTimeout(resolve, 400));
    assert.equal(container.dataset.swapping, undefined);
    assert.equal(container.dataset.orientation, 'portrait');
    assert.equal(container.classList.contains('is-active'), true);
    assert.equal(slotA.dataset.orientation, 'portrait');
    assert.equal(slotA.classList.contains('is-visible'), true);
    assert.equal(slotB.classList.contains('is-visible'), false);

    // Third cue: boss-cutout -> also fades out before switching to cutout framing, then swaps cleanly.
    stage.show({ src: '/src/audio-tours/art/boss-moroes.webp', title: 'Moroes · Karazhan', kind: 'boss-cutout' }, { force: true });
    await new Promise(resolve => setTimeout(resolve, 15));
    assert.equal(container.classList.contains('is-active'), false);
    assert.equal(container.dataset.cutout, undefined, 'container must not flip to cutout while portrait is still fading out');
    await new Promise(resolve => setTimeout(resolve, 400));
    assert.equal(container.dataset.cutout, 'true');
    assert.equal(container.classList.contains('is-active'), true);
    assert.equal(slotB.dataset.cutout, 'true');
    assert.equal(slotB.classList.contains('is-visible'), true);
    assert.equal(slotA.classList.contains('is-visible'), false);
  } finally {
    globalThis.Image = origImage;
    globalThis.requestAnimationFrame = origRaf;
  }
});

test('resolveStageCue preserves chapter continuity and avoids repeating earlier tour concept art', () => {
  const tour = {
    id: 'expansion-classic',
    title: 'World of Warcraft: Classic',
    stops: [{ id: 'stop-a', placeName: 'Elwynn Forest' }],
  };
  const stop = tour.stops[0];
  const zoneFrame = { image: '/src/lore-elwynn.webp', name: 'Elwynn Forest', credit: 'Blizzard Entertainment' };
  const seenSrcs = new Set();

  // Beat 1 opens with zone concept art.
  const opening = resolveStageCue({
    tour,
    stop,
    stopIndex: 0,
    sentence: 'Lanterns glow along the forest road.',
    ratio: 0.05,
    placeMediaFrame: zoneFrame,
    seenSrcs,
    currentCue: null,
  });
  assert.equal(opening.src, '/src/lore-elwynn.webp');
  assert.equal(opening.tier, 'zone');
  seenSrcs.add(opening.src);

  // Mid-chapter topic match switches to Stormwind.
  const stormwind = resolveStageCue({
    tour,
    stop,
    stopIndex: 0,
    sentence: 'Bannermen march toward Stormwind before dusk.',
    ratio: 0.35,
    placeMediaFrame: zoneFrame,
    seenSrcs,
    currentCue: opening,
  });
  assert.equal(stormwind.src, '/src/audio-tours/art/stormwind-city.webp');
  assert.equal(stormwind.tier, 'topic');
  seenSrcs.add(stormwind.src);

  // Subsequent sentence with no new regex match holds Stormwind instead of reverting to Elwynn/fallback.
  const held = resolveStageCue({
    tour,
    stop,
    stopIndex: 0,
    sentence: 'The bells echo across the valley in silence.',
    ratio: 0.55,
    placeMediaFrame: zoneFrame,
    seenSrcs,
    currentCue: stormwind,
  });
  assert.equal(held.src, stormwind.src, 'unmatched sentence must hold current chapter artwork instead of reverting');

  // Sentence matching both an already-seen cue (Stormwind) and an unseen cue (Orgrimmar) picks the fresh unseen cue.
  const freshPick = resolveStageCue({
    tour,
    stop,
    stopIndex: 0,
    sentence: 'Envoys travel between Stormwind and Orgrimmar.',
    ratio: 0.72,
    placeMediaFrame: zoneFrame,
    seenSrcs,
    currentCue: held,
  });
  assert.equal(freshPick.src, '/src/audio-tours/art/orgrimmar.webp');
  seenSrcs.add(freshPick.src);

  // A later sentence mentioning only an already-seen cue (Stormwind) must not jump backward from Orgrimmar.
  const noJumpBack = resolveStageCue({
    tour,
    stop,
    stopIndex: 0,
    sentence: 'Riders return to Stormwind at dawn.',
    ratio: 0.88,
    placeMediaFrame: zoneFrame,
    seenSrcs,
    currentCue: freshPick,
  });
  assert.equal(noJumpBack.src, freshPick.src, 'must not jump back to already-seen art while a specific topic cue is active');

  // On a new chapter whose zone art was already seen earlier in the tour, Beat 1 prefers a fresh topic cue.
  const beatOneFresh = resolveStageCue({
    tour,
    stop,
    stopIndex: 0,
    sentence: 'Shadows gather over Undercity.',
    ratio: 0.08,
    placeMediaFrame: zoneFrame,
    seenSrcs,
    currentCue: null,
  });
  assert.equal(beatOneFresh.src, '/src/audio-tours/art/undercity.webp');
});

test('createAudioTourStage alternates desktop corners, hands off lingering echo, cycles painterly reveals, and respects expanded panel & dwell hold', async () => {
  const makeClassList = () => {
    const set = new Set();
    return {
      add: (...names) => names.forEach(n => set.add(n)),
      remove: (...names) => names.forEach(n => set.delete(n)),
      contains: name => set.has(name),
    };
  };
  const makeNode = (extra = {}) => ({
    hidden: false,
    src: '',
    alt: '',
    textContent: '',
    style: {},
    dataset: {},
    classList: makeClassList(),
    offsetWidth: 0,
    setAttribute() {},
    removeAttribute(attr) { if (attr === 'src') this.src = ''; },
    addEventListener() {},
    ...extra,
  });

  const slotA = makeNode({ dataset: { stageSlot: 'a' } });
  const slotB = makeNode({ dataset: { stageSlot: 'b' } });
  const echoImg = makeNode();
  const echoEl = makeNode({
    hidden: true,
    querySelector(sel) { return sel === '.audio-stage-echo-img' ? echoImg : null; },
  });
  const container = makeNode({
    hidden: true,
    querySelector(sel) {
      if (sel === '[data-stage-slot="a"]') return slotA;
      if (sel === '[data-stage-slot="b"]') return slotB;
      if (sel === '.audio-stage-echo') return echoEl;
      return null;
    },
  });

  const origImage = globalThis.Image;
  const origRaf = globalThis.requestAnimationFrame;
  const origMatchMedia = globalThis.matchMedia;
  globalThis.requestAnimationFrame = fn => fn();
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.Image = class FakeImage {
    constructor() {
      this.naturalWidth = 1280;
      this.naturalHeight = 720;
      this._src = '';
    }
    set src(val) {
      this._src = val;
      queueMicrotask(() => this.onload?.());
    }
    get src() { return this._src; }
    decode() { return Promise.resolve(); }
  };

  try {
    const stage = createAudioTourStage(container);

    // 1st cue -> right, first painterly reveal
    stage.show({ src: '/src/test-1.webp', title: 'One', kind: 'concept' }, { force: true });
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.deepEqual(STAGE_CORNERS, ['right', 'left']);
    assert.equal(container.dataset.corner, 'right');
    assert.equal(container.dataset.reveal, STAGE_REVEALS[0]);
    assert.equal(echoEl.hidden, true);

    // Immediate non-forced cue is held/queued rather than cutting away instantly.
    stage.show({ src: '/src/test-queued.webp', title: 'Queued', kind: 'concept' });
    await new Promise(resolve => setTimeout(resolve, 25));
    assert.equal(container.dataset.corner, 'right', 'concept art should dwell instead of immediately replacing');

    // 2nd forced cue -> moves to left and hands outgoing image to desktop echo on right.
    stage.show({ src: '/src/test-2.webp', title: 'Two', kind: 'concept' }, { force: true });
    await new Promise(resolve => setTimeout(resolve, 10));
    assert.equal(container.dataset.corner, 'left');
    assert.equal(container.dataset.reveal, STAGE_REVEALS[1]);
    assert.equal(echoEl.hidden, false);
    assert.equal(echoEl.dataset.corner, 'right');
    assert.equal(echoImg.src, '/src/test-1.webp');
    assert.equal(echoEl.classList.contains('is-lingering'), true);

    // Expanding the left player immediately vacates left to right and clears any colliding echo.
    stage.setPanelExpanded(true);
    assert.equal(container.dataset.corner, 'right');
    assert.equal(echoEl.hidden, true);

    // Subsequent cues stay strictly on right while the left panel is expanded.
    const seenWhileExpanded = new Set();
    for (let i = 3; i <= 5; i++) {
      stage.show({ src: `/src/test-${i}.webp`, title: `Cue ${i}`, kind: 'concept' }, { force: true });
      await new Promise(resolve => setTimeout(resolve, 10));
      seenWhileExpanded.add(container.dataset.corner);
      assert.notEqual(container.dataset.corner, 'left', 'expanded panel must keep left clear');
    }
    assert.deepEqual([...seenWhileExpanded], ['right']);

    // Cutout cue uses CUTOUT_REVEALS.
    stage.setPanelExpanded(false);
    stage.show({ src: '/src/audio-tours/art/boss-moroes.webp', title: 'Moroes', kind: 'boss-cutout' }, { force: true });
    await new Promise(resolve => setTimeout(resolve, 420));
    assert.equal(container.dataset.cutout, 'true');
    assert.equal(container.dataset.reveal, CUTOUT_REVEALS[0]);

    stage.clear();
  } finally {
    globalThis.Image = origImage;
    globalThis.requestAnimationFrame = origRaf;
    globalThis.matchMedia = origMatchMedia;
  }
});

test('audio tours HTML and CSS wire painterly reveals, desktop echo, mobile single-slot portrait framing, and reduced-motion guards', async () => {
  const [indexHtml, audioToursCss] = await Promise.all([
    readFile(new URL('../index.html', import.meta.url), 'utf8'),
    readFile(new URL('../src/audio-tours.css', import.meta.url), 'utf8'),
  ]);

  assert.match(indexHtml, /class="audio-stage-echo"[^>]*aria-hidden="true"/);
  assert.match(indexHtml, /class="audio-stage-echo-img"/);

  for (const reveal of STAGE_REVEALS) {
    assert.ok(audioToursCss.includes(`[data-reveal="${reveal}"]`), `missing CSS reveal rule for ${reveal}`);
  }
  for (const reveal of CUTOUT_REVEALS) {
    assert.ok(audioToursCss.includes(`[data-reveal="${reveal}"]`), `missing CSS cutout reveal rule for ${reveal}`);
  }
  for (const corner of STAGE_CORNERS) {
    assert.ok(audioToursCss.includes(`[data-corner="${corner}"]`), `missing CSS corner rule for ${corner}`);
  }

  assert.match(audioToursCss, /@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{[\s\S]*data-reveal="brush-sweep"[\s\S]*data-reveal="ink-splatch"/);
  assert.match(audioToursCss, /@media\s*\(max-width:\s*960px\)\s*\{[\s\S]*\.audio-stage-echo\s*\{[^}]*display:\s*none/s);
  assert.match(audioToursCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*\.audio-stage-echo\s*\{[^}]*display:\s*none/s);
  assert.match(audioToursCss, /@media\s*\(max-width:\s*780px\)\s*\{[\s\S]*\[data-orientation="portrait"\][^{]*\.audio-stage-veil\s*\{[^}]*aspect-ratio:\s*4\s*\/\s*5/s);
  assert.doesNotMatch(indexHtml, /audio-stage-3d-actions|data-stage-3d="/, 'audio tour stage must not render 2D/3D toggle or Inspect 3D buttons');
  assert.doesNotMatch(audioToursCss, /\.audio-stage-3d-(?:actions|btn)\b/, 'audio tour CSS must not keep removed 3D action button styles');
});

test('Arthas Chapter 3 (The Culling of Stratholme) never shows Northrend artwork early even when prior characters are already seen', async () => {
  const { audioTours } = await import('../src/audio-tours-data.js');
  const arthasTour = audioTours.find(t => t.id === 'arthas-menethil');
  const cullingStop = arthasTour.stops[2];
  assert.equal(cullingStop.id, 'stratholme-culling');

  const seenSrcs = new Set([
    '/src/audio-tours/art/malganis.webp',
    '/src/audio-tours/art/arthas-prince.webp',
    '/src/audio-tours/art/stratholme.webp',
  ]);
  const finalSentence = 'Left alone with his wrath, Arthas marched through burning streets, slaying innocents and undead alike until Mal’Ganis taunted him from the smoke, daring him to follow across the northern sea to the frozen waste of Northrend.';
  const cue = resolveStageCue({
    tour: arthasTour,
    stop: cullingStop,
    stopIndex: 2,
    sentence: finalSentence,
    ratio: 0.85,
    seenSrcs,
    currentCue: { src: '/src/audio-tours/art/stratholme.webp', title: 'Stratholme', tier: 'topic' },
  });
  assert.notEqual(cue?.title, 'Northrend');
  assert.notEqual(cue?.src, '/src/audio-tours/art/wyrmrest-temple.webp');
});
