import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { renderGalleryPage } from '../scripts/gallery-page.js';
import { productionOrigin } from '../scripts/social-pages.js';
import { getArtworkGalleryCatalog } from '../src/artwork-gallery-data.js';
import { audioTours } from '../src/audio-tours-data.js';
import { createAudioTourStage, resolveStageCue, STAGE_CORNERS } from '../src/audio-tour-stage.js';

const projectRoot = new URL('../', import.meta.url);

test('artwork gallery catalog covers official, WoWCosmos concept, and atlas art with valid files on disk and honest attribution', () => {
  const catalog = getArtworkGalleryCatalog();
  assert.ok(catalog.length >= 250, `expected rich gallery catalog, got ${catalog.length}`);

  const sources = new Set(catalog.map(item => item.sourceType));
  assert.ok(sources.has('official'), 'gallery includes Official Blizzard Art');
  assert.ok(sources.has('wowcosmos'), 'gallery includes WoWCosmos Concept Art');
  assert.ok(sources.has('atlas'), 'gallery includes WoWCosmos Atlas');

  for (const item of catalog) {
    const fileUrl = new URL(item.src.replace(/^\//, ''), projectRoot);
    assert.ok(existsSync(fileUrl), `gallery artwork exists on disk: ${item.src}`);
    if (item.sourceType === 'official') {
      assert.ok(item.sourceUrl && /^https:\/\//.test(item.sourceUrl), `official art must link to external source: ${item.src}`);
      assert.match(item.credit, /Blizzard Entertainment/i, `official art credits Blizzard: ${item.src}`);
    }
    if (item.sourceType === 'wowcosmos') {
      assert.equal(item.sourceUrl, null, `WoWCosmos art must not spoof external official URL: ${item.src}`);
      assert.match(item.credit, /^WoWCosmos (?:Concept|Original) Art$/i, `WoWCosmos art carries honest credit: ${item.src}`);
    }
  }
});

test('gallery page renders search, source/category filters, native modal lightbox, and Modern Web Guidance CSS/JS compliance', async () => {
  const [html, galleryCss, galleryJs] = await Promise.all([
    Promise.resolve(renderGalleryPage(productionOrigin, 'en')),
    readFile(new URL('../src/gallery.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/gallery-page.js', import.meta.url), 'utf8'),
  ]);

  // Filters & search controls
  assert.match(html, /data-gallery-search/);
  for (const source of ['all', 'wowcosmos', 'official', 'atlas', 'community']) {
    assert.match(html, new RegExp(`data-gallery-source="${source}"`), `renders source filter ${source}`);
  }
  for (const category of ['all', 'characters', 'scenes', 'cgi', 'painting', 'bosses', 'title-cards']) {
    assert.match(html, new RegExp(`data-gallery-category="${category}"`), `renders category filter ${category}`);
  }

  // Native <dialog> lightbox compliance (no role="dialog", no aria-modal, closedby="any", <h1> title)
  assert.match(html, /<dialog id="gallery-lightbox"[^>]*closedby="any"[^>]*aria-labelledby="gallery-lightbox-title">/);
  assert.match(html, /<h1 id="gallery-lightbox-title"/);
  assert.doesNotMatch(html, /<dialog[^>]*role="dialog"/);
  assert.doesNotMatch(html, /<dialog[^>]*aria-modal/);

  // Scroll containment & scoped open display on native <dialog>
  assert.match(galleryCss, /dialog\.gallery-lightbox\[open\]\s*\{[^}]*display:\s*grid/s);
  assert.match(galleryCss, /dialog:modal\s*\{[^}]*overscroll-behavior:\s*contain/s);
  assert.match(galleryCss, /dialog::backdrop\s*\{[^}]*overflow:\s*hidden[^}]*overscroll-behavior:\s*contain/s);

  // content-visibility: auto paired with contain-intrinsic-size strictly on below-the-fold cards
  assert.match(galleryCss, /\.gallery-card-deferred\s*\{[^}]*content-visibility:\s*auto[^}]*contain-intrinsic-size:/s);
  const firstCardMatch = html.match(/<li class="([^"]+)"\s+data-gallery-card/);
  assert.ok(firstCardMatch, 'renders gallery cards');
  assert.equal(firstCardMatch[1], 'gallery-card', 'above-the-fold initial cards must not receive content-visibility: auto');
  assert.match(html, /<li class="gallery-card gallery-card-deferred"/, 'below-the-fold cards receive deferred rendering class');

  // Safari light-dismiss fallback when closedBy is unsupported
  assert.match(galleryJs, /'closedBy' in HTMLDialogElement\.prototype/);
});

test('Wave 3 Character Saga masterworks resolve cleanly with honest WoWCosmos attribution and no cross-era leaks', () => {
  const byId = id => audioTours.find(t => t.id === id);

  const checks = [
    ['arthas-menethil', 'howling-fjord-landfall', 'Rather than yield, Arthas hired mercenaries in secret to burn his own fleet in the harbor.', '/src/audio-tours/art/arthas-burning-ships.webp'],
    ['arthas-menethil', 'dragonblight-frostmourne', 'Arthas and Muradin fought their way into a frozen cavern where a rune-carved sword stood suspended in jagged ice.', '/src/audio-tours/art/arthas-frostmourne-cavern.webp'],
    ['arthas-menethil', 'undercity-patricide', 'Yet the figure who strode into the throne room bore pale skin, frost-bleached hair, and hollow eyes.', '/src/audio-tours/art/arthas-lordaeron-patricide.webp'],
    ['jaina-proudmoore', 'theramore-mana-bomb', 'He dropped an arcane mana bomb empowered by the Focusing Iris straight onto the white citadel.', '/src/audio-tours/art/theramore-mana-bomb.webp'],
    ['queen-azshara', 'maelstrom-sundering-bargain', 'As oceans crashed down upon Zin-Azshari, Azshara held the crushing sea at bay with a shimmering barrier of pure willpower.', '/src/audio-tours/art/azshara-sundering-bargain.webp'],
    ['medivh-last-guardian', 'stormwind-guardian-fall', 'In the desperate duel that followed, Medivh drained Khadgar’s youth in a blast of fel-tainted sorcery.', '/src/audio-tours/art/medivh-karazhan-duel.webp'],
    ['deathwing-earth-warder', 'stormwind-cataclysm-fire', 'Sweeping down out of a crimson sky over Stormwind City, the Worldbreaker gripped the great marble towers.', '/src/audio-tours/art/deathwing-cataclysm-stormwind.webp'],
    ['illidan-stormrage', 'felwood-skull-of-guldan', 'Illidan shattered the skull and drank its fel power straight into his own veins, sprouting horns and leathery wings.', '/src/audio-tours/art/illidan-skull-of-guldan.webp'],
    ['bronzebeard-legacy', 'ironforge-diamond-king', 'King Magni descended into Old Ironforge and performed an ancient Earthen ritual taken from the tablets of Ulduar.', '/src/audio-tours/art/magni-diamond-ritual.webp'],
    ['bronzebeard-legacy', 'silithus-speaker-of-azeroth', 'Sargeras had driven his colossal blade straight into the planet’s crust.', '/src/audio-tours/art/sword-of-sargeras.webp'],
    ['thrall-son-of-frostwolf', 'nagrand-garrosh-reckoning', 'Thrall confronted his former protégé beneath the Stones of Prophecy in Nagrand.', '/src/audio-tours/art/thrall-garrosh-makgora.webp'],
    ['sylvanas-windrunner', 'eversong-ranger-general', 'When Arthas’s Scourge marched north toward Silvermoon, she outmaneuvered the undead at every river and gate.', '/src/audio-tours/art/sylvanas-silvermoon-stand.webp'],
  ];

  for (const [tourId, stopId, sentence, expectedSrc] of checks) {
    const tour = byId(tourId);
    assert.ok(tour, `tour ${tourId} exists`);
    const stopIndex = tour.stops.findIndex(s => s.id === stopId);
    assert.ok(stopIndex >= 0, `stop ${stopId} exists in ${tourId}`);
    const cue = resolveStageCue({ tour, stop: tour.stops[stopIndex], stopIndex, sentence, ratio: 0.45 });
    assert.equal(cue?.src, expectedSrc, `${tourId}/${stopId} resolves ${expectedSrc}`);
    assert.equal(cue?.credit, 'WoWCosmos Concept Art', `${expectedSrc} carries honest WoWCosmos credit`);
    assert.ok(existsSync(new URL(expectedSrc.replace(/^\//, ''), projectRoot)), `${expectedSrc} exists on disk`);
  }

  // Verify Dornogal no longer leaks into Magni's Old Ironforge Earthen ritual
  const bronzebeard = byId('bronzebeard-legacy');
  const magniStopIdx = bronzebeard.stops.findIndex(s => s.id === 'ironforge-diamond-king');
  const magniCue = resolveStageCue({
    tour: bronzebeard,
    stop: bronzebeard.stops[magniStopIdx],
    stopIndex: magniStopIdx,
    sentence: 'An ancient Earthen ritual shook the deep vaults.',
    ratio: 0.5,
  });
  assert.notEqual(magniCue?.src, '/src/audio-tours/art/dornogal.webp');
});

test('desktop audio tour stage supports 2 lingering corner echoes with captions while mobile stays strictly single-artwork', async () => {
  const makeClassList = () => {
    const set = new Set();
    return {
      add: (...cls) => cls.forEach(c => set.add(c)),
      remove: (...cls) => cls.forEach(c => set.delete(c)),
      contains: c => set.has(c),
    };
  };
  const makeEcho = () => {
    const img = { src: '' };
    const caption = { textContent: '', hidden: true };
    return {
      hidden: true,
      dataset: {},
      classList: makeClassList(),
      offsetWidth: 100,
      img,
      caption,
      querySelector(sel) {
        if (sel === '.audio-stage-echo-img') return img;
        if (sel === '.audio-stage-echo-caption') return caption;
        return null;
      },
    };
  };
  const makeSlot = () => ({ dataset: {}, classList: makeClassList(), style: {}, offsetWidth: 100, src: '', alt: '' });

  const echo0 = makeEcho();
  const echo1 = makeEcho();
  const slotA = makeSlot();
  const slotB = makeSlot();
  const container = {
    hidden: true,
    dataset: {},
    classList: makeClassList(),
    offsetWidth: 100,
    querySelector(sel) {
      if (sel === '[data-stage-slot="a"]') return slotA;
      if (sel === '[data-stage-slot="b"]') return slotB;
      if (sel === '.audio-stage-echo') return echo0;
      return null;
    },
    querySelectorAll(sel) {
      return sel === '.audio-stage-echo' ? [echo0, echo1] : [];
    },
  };

  let isMobile = false;
  const origImage = globalThis.Image;
  const origRaf = globalThis.requestAnimationFrame;
  const origMatchMedia = globalThis.matchMedia;
  globalThis.requestAnimationFrame = fn => { fn(); return 1; };
  globalThis.matchMedia = query => ({
    matches: query.includes('max-width: 960px') ? isMobile : false,
  });
  globalThis.Image = class MockImage {
    constructor() { this.naturalWidth = 1360; this.naturalHeight = 759; }
    set src(val) { this._src = val; queueMicrotask(() => this.onload?.()); }
    get src() { return this._src; }
    decode() { return Promise.resolve(); }
  };

  try {
    const stage = createAudioTourStage(container);

    // 1st cue -> top-right, no echoes yet
    stage.show({ src: '/src/one.webp', title: 'Zone Backdrop', kind: 'concept' }, { force: true });
    await new Promise(r => setTimeout(r, 15));
    assert.equal(container.dataset.corner, STAGE_CORNERS[0]);
    assert.equal(echo0.hidden, true);
    assert.equal(echo1.hidden, true);

    // 2nd cue -> bottom-left; echo0 lingers in top-right with caption
    stage.show({ src: '/src/two.webp', title: 'Hero Portrait', kind: 'concept' }, { force: true });
    await new Promise(r => setTimeout(r, 15));
    assert.equal(container.dataset.corner, STAGE_CORNERS[1]);
    assert.equal(echo0.hidden, false);
    assert.equal(echo0.dataset.corner, STAGE_CORNERS[0]);
    assert.equal(echo0.caption.textContent, 'Zone Backdrop');
    assert.equal(echo1.hidden, true);

    // 3rd cue -> top-left; BOTH echo0 (top-right, aged) and echo1 (bottom-left, fresh) linger simultaneously!
    stage.show({ src: '/src/three.webp', title: 'Climax Keyframe', kind: 'concept' }, { force: true });
    await new Promise(r => setTimeout(r, 15));
    assert.equal(container.dataset.corner, STAGE_CORNERS[2]);
    assert.equal(echo0.hidden, false);
    assert.equal(echo0.classList.contains('is-aged'), true);
    assert.equal(echo1.hidden, false);
    assert.equal(echo1.dataset.corner, STAGE_CORNERS[1]);
    assert.equal(echo1.caption.textContent, 'Hero Portrait');

    // Expanding bottom-left player clears ONLY the colliding bottom-left echo while keeping top-right intact!
    stage.setPanelExpanded(true);
    assert.equal(echo1.hidden, true);
    assert.equal(echo0.hidden, false);

    // Mobile mode -> never spawns any echoes (strictly 1 concept at a time)
    stage.clear();
    isMobile = true;
    stage.show({ src: '/src/m1.webp', title: 'Mobile 1', kind: 'concept' }, { force: true });
    await new Promise(r => setTimeout(r, 15));
    stage.show({ src: '/src/m2.webp', title: 'Mobile 2', kind: 'concept' }, { force: true });
    await new Promise(r => setTimeout(r, 15));
    assert.equal(echo0.hidden, true);
    assert.equal(echo1.hidden, true);

    stage.clear();
  } finally {
    globalThis.Image = origImage;
    globalThis.requestAnimationFrame = origRaf;
    globalThis.matchMedia = origMatchMedia;
  }
});
