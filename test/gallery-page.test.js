import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { galleryCataloguePath, galleryPagePaths, galleryPageSize, renderGalleryCatalogue, renderGalleryPage } from '../scripts/gallery-page.js';
import { siteDiscovery } from '../scripts/site-discovery.js';
import { productionOrigin } from '../scripts/social-pages.js';
import { getArtworkGalleryCatalog } from '../src/artwork-gallery-data.js';
import { escape } from '../src/cartography.js';
import { loadAllLocales, LOCALES, localizePath } from '../src/i18n.js';
import { audioTours } from '../src/audio-tours-data.js';
import { createAudioTourStage, resolveStageCue, STAGE_CORNERS } from '../src/audio-tour-stage.js';

const projectRoot = new URL('../', import.meta.url);

test('gallery publishes localized search metadata and a sitemap matching the artwork in its HTML', async () => {
  await loadAllLocales(['core', 'catalogue', 'audio']);
  const catalog = getArtworkGalleryCatalog();
  const { contentType, render } = siteDiscovery.get('/sitemap-gallery.xml');
  const sitemap = render(productionOrigin);
  assert.equal(contentType, 'application/xml; charset=utf-8');
  assert.match(sitemap, /xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1"/);
  assert.ok(sitemap.includes(`<loc>${productionOrigin}/gallery/</loc>`));
  const urls = [...sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(([, url]) => url);
  assert.deepEqual(urls, catalog.map(({ src }) => escape(new URL(src, productionOrigin).href)));
  assert.equal(new Set(urls).size, urls.length);
  const sitemapPages = [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)];
  assert.deepEqual(sitemapPages.map(([, url]) => url), galleryPagePaths().map(path => productionOrigin + path));
  for (const [, , images] of sitemapPages) assert.ok([...images.matchAll(/<image:loc>/g)].length <= galleryPageSize);

  const titles = new Set();
  const descriptions = new Set();
  for (const locale of LOCALES) {
    const html = renderGalleryPage(productionOrigin, locale);
    const galleryUrl = new URL(localizePath('/gallery/', locale), productionOrigin).href;
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
    descriptions.add(html.match(/<meta name="description" content="([^"]+)">/)[1]);
    assert.ok(html.includes(`<link rel="canonical" href="${galleryUrl}">`));
    assert.ok(html.includes(`<meta property="og:image" content="${productionOrigin}/social/gallery.png">`));
    assert.match(html, /<meta name="robots" content="max-image-preview:large">/);
    const images = [...html.matchAll(/<img class="gallery-card-img" src="([^"]+)" alt="([^"]+)"[^>]+>/g)];
    assert.deepEqual(images.map(([, src]) => escape(new URL(src, productionOrigin).href)), urls.slice(0, galleryPageSize));
    assert.equal(images.filter(([tag]) => tag.includes('loading="eager"')).length, 1);
    const { '@graph': [gallery, image, breadcrumb] } =
      JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.equal(gallery['@type'], 'ImageGallery');
    assert.equal(gallery.url, galleryUrl);
    assert.equal(gallery.mainEntity.numberOfItems, galleryPageSize);
    assert.equal(gallery.primaryImageOfPage['@id'], image['@id']);
    assert.equal(image.contentUrl, urls[0]);
    assert.equal(gallery.breadcrumb['@id'], breadcrumb['@id']);
    assert.equal(breadcrumb.itemListElement.at(-1).item, galleryUrl);
    assert.ok(html.includes(`href="${localizePath('/gallery/page/2/', locale)}"`));
    assert.ok(html.includes(`data-gallery-catalogue="${localizePath(galleryCataloguePath, locale)}"`));
  }
  assert.equal(titles.size, LOCALES.length);
  assert.equal(descriptions.size, LOCALES.length);
});

test('Gallery page slices and the on-demand catalogue preserve every original artwork ID', () => {
  const expected = getArtworkGalleryCatalog().map(({ id }) => 'artwork-' + id);
  const artworkIds = html => [...html.matchAll(/id="(artwork-[^"]+)"/g)].map(([, id]) => id);
  const paths = galleryPagePaths();
  const allPageIds = paths.flatMap((path, index) => {
    const html = renderGalleryPage(productionOrigin, 'en', index + 1);
    assert.ok(html.includes(`<link rel="canonical" href="${productionOrigin + path}">`));
    assert.ok(artworkIds(html).length <= galleryPageSize);
    if (index > 0) assert.ok(html.includes(`href="${paths[index - 1]}" aria-label="Previous page"`));
    return artworkIds(html);
  });
  assert.deepEqual(allPageIds, expected);
  const { cardsHtml } = JSON.parse(renderGalleryCatalogue('fr'));
  assert.deepEqual(artworkIds(cardsHtml), expected);
  assert.doesNotMatch(cardsHtml, /loading="eager"/);
  assert.throws(() => renderGalleryPage(productionOrigin, 'en', paths.length + 1), RangeError);
});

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
    const header = readFileSync(fileUrl).subarray(0, 12);
    assert.equal(header.subarray(0, 4).toString('ascii'), 'RIFF', `gallery artwork has RIFF header: ${item.src}`);
    assert.equal(header.subarray(8, 12).toString('ascii'), 'WEBP', `gallery artwork is valid WebP: ${item.src}`);
    if (item.sourceType === 'official') {
      assert.ok(!item.sourceUrl || /^https:\/\//.test(item.sourceUrl), `artwork source links use HTTPS: ${item.src}`);
      assert.match(item.credit, /Blizzard Entertainment/i, `official art credits Blizzard: ${item.src}`);
    }
    if (item.sourceType === 'wowcosmos') {
      assert.equal(item.sourceUrl, null, `WoWCosmos art must not spoof external official URL: ${item.src}`);
      assert.match(item.credit, /^WoWCosmos (?:Concept|Original) Art$/i, `WoWCosmos art carries honest credit: ${item.src}`);
    }
  }

  // Canonical character artworks keep their character title rather than an incidental raid-fallback title
  const deathwing = catalog.find(item => item.src === '/src/audio-tours/art/deathwing.webp');
  assert.equal(deathwing?.title, 'Deathwing the Destroyer');
  assert.ok(deathwing?.tags.includes('Dragon Soul'), 'retains alternate raid title as searchable tag');
});

test('gallery page renders search, source/category filters, native modal lightbox, and Modern Web Guidance CSS/JS compliance', async () => {
  const [html, galleryCss, galleryJs] = await Promise.all([
    Promise.resolve(renderGalleryPage(productionOrigin, 'en')),
    readFile(new URL('../src/gallery.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/gallery-page.js', import.meta.url), 'utf8'),
  ]);

  // Clean <head> markup with no array-interpolation commas prematurely closing <head>
  const headHtml = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
  assert.doesNotMatch(headHtml, />\s*,\s*</, 'gallery <head> must not contain stray array-join commas');
  assert.match(headHtml, /<link rel="stylesheet" href="\/src\/gallery\.css">/, 'gallery.css stays inside <head>');

  // Filters & search controls
  assert.match(html, /data-gallery-search/);
  const activeSources = new Set(['all', ...getArtworkGalleryCatalog().map(item => item.sourceType)]);
  for (const source of activeSources) {
    assert.match(html, new RegExp(`data-gallery-source="${source}"`), `renders source filter ${source}`);
  }
  if (!activeSources.has('community')) assert.doesNotMatch(html, /data-gallery-source="community"/);
  assert.match(html, /<details class="gallery-filter-options">/);
  for (const category of ['all', 'characters', 'scenes', 'cgi', 'painting', 'bosses', 'title-cards']) {
    assert.match(html, new RegExp(`data-gallery-category="${category}"`), `renders category filter ${category}`);
  }

  // Image dimensions, LCP priority on first eager card only, and resilient filter/retry handling
  const firstImgMatch = html.match(/<img class="gallery-card-img"[^>]+>/);
  assert.ok(firstImgMatch, 'renders card images');
  assert.match(firstImgMatch[0], /width="640" height="400"/);
  assert.match(firstImgMatch[0], /loading="eager"/);
  assert.match(firstImgMatch[0], /fetchpriority="high"/);
  assert.doesNotMatch(html, /loading="lazy"[^>]*fetchpriority="high"/, 'never combines fetchpriority="high" with loading="lazy"');
  assert.match(galleryJs, /classList\.toggle\('gallery-card-deferred', index >= 12\)/);
  assert.match(galleryJs, /retryCardImage/);

  // Native dialog semantics with a heading below the page's main title.
  assert.match(html, /<dialog id="gallery-lightbox"[^>]*closedby="any"[^>]*aria-labelledby="gallery-lightbox-title">/);
  assert.match(html, /<h2 id="gallery-lightbox-title"[^>]*aria-live="polite"/);
  assert.match(html, /data-lightbox-error hidden/);
  assert.match(html, /data-lightbox-copy/);
  const artworkIds = [...html.matchAll(/id="(artwork-[^"]+)"/g)].map(([, id]) => id);
  assert.equal(artworkIds.length, galleryPageSize);
  assert.equal(new Set(artworkIds).size, artworkIds.length);
  assert.doesNotMatch(html, /<dialog[^>]*role="dialog"/);
  assert.doesNotMatch(html, /<dialog[^>]*aria-modal/);

  // Scroll containment & scoped open display on native <dialog> (flex column avoids Safari WebKit grid height stretch)
  assert.match(galleryCss, /dialog\.gallery-lightbox\[open\]\s*\{[^}]*display:\s*flex/s);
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

    // 1st cue -> right, no echoes yet
    stage.show({ src: '/src/one.webp', title: 'Zone Backdrop', kind: 'concept' }, { force: true });
    await new Promise(r => setTimeout(r, 15));
    assert.equal(container.dataset.corner, 'right');
    assert.equal(echo0.hidden, true);
    assert.equal(echo1.hidden, true);

    // 2nd cue -> left; echo lingers on the opposite (right) side with caption
    stage.show({ src: '/src/two.webp', title: 'Hero Portrait', kind: 'concept' }, { force: true });
    await new Promise(r => setTimeout(r, 15));
    assert.equal(container.dataset.corner, 'left');
    assert.equal(echo0.hidden, false);
    assert.equal(echo0.dataset.corner, 'right');
    assert.equal(echo0.caption.textContent, 'Zone Backdrop');
    assert.equal(echo1.hidden, true);

    // 3rd cue -> back to right; previous right echo is cleared and ONLY one echo lingers on left (zero vertical overlap!)
    stage.show({ src: '/src/three.webp', title: 'Climax Keyframe', kind: 'concept' }, { force: true });
    await new Promise(r => setTimeout(r, 15));
    assert.equal(container.dataset.corner, 'right');
    const visibleEchoes = [echo0, echo1].filter(e => !e.hidden);
    assert.equal(visibleEchoes.length, 1);
    assert.equal(visibleEchoes[0].dataset.corner, 'left');
    assert.equal(visibleEchoes[0].caption.textContent, 'Hero Portrait');

    // Expanding left player clears the left echo while keeping the active right slot intact!
    stage.setPanelExpanded(true);
    assert.equal(echo0.hidden, true);
    assert.equal(echo1.hidden, true);
    assert.equal(container.dataset.corner, 'right');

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

test('audio tour stage commits each cue once as either 3D model or 2D concept art without flashing 2D before 3D', async () => {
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
  const slotA = makeSlot();
  const slotB = makeSlot();
  const host3D = { hidden: true, dataset: {} };
  const captionTitle = { textContent: '' };
  const container = {
    hidden: true,
    dataset: {},
    classList: makeClassList(),
    offsetWidth: 100,
    querySelector(sel) {
      if (sel === '[data-stage-slot="a"]') return slotA;
      if (sel === '[data-stage-slot="b"]') return slotB;
      if (sel === '.audio-stage-3d-host') return host3D;
      if (sel === '.audio-stage-title') return captionTitle;
      if (sel === '.audio-stage-echo') return echo0;
      return null;
    },
    querySelectorAll(sel) {
      return sel === '.audio-stage-echo' ? [echo0] : [];
    },
  };

  let mountDelayMs = 30;
  let shouldMountFail = false;
  let resizeCount = 0;
  const shownDescriptors = [];

  const mockLoad3DUI = async () => ({
    async getShowcase3DEntry(slug) {
      if (slug === 'missing-model') return null;
      return { id: slug, url: `https://example.invalid/${slug}.glb` };
    },
    async getBoss3DEntry(bossId) {
      return { id: bossId, url: `https://example.invalid/boss-${bossId}.glb` };
    },
    createAmbient3DController() {
      return {
        async show(descriptor) {
          shownDescriptors.push(descriptor);
          await new Promise(r => setTimeout(r, mountDelayMs));
          return !shouldMountFail;
        },
        hide() { host3D.hidden = true; },
        resize() { resizeCount += 1; },
        setPaused() {},
        dispose() {},
      };
    },
  });

  const origImage = globalThis.Image;
  const origRaf = globalThis.requestAnimationFrame;
  const origMatchMedia = globalThis.matchMedia;
  const loaded2DSrcs = [];
  globalThis.requestAnimationFrame = fn => { fn(); return 1; };
  globalThis.matchMedia = query => ({ matches: query.includes('prefers-reduced-motion') });
  globalThis.Image = class MockImage {
    constructor() { this.naturalWidth = 1280; this.naturalHeight = 720; }
    set src(val) {
      this._src = val;
      loaded2DSrcs.push(val);
      queueMicrotask(() => this.onload?.());
    }
    get src() { return this._src; }
    decode() { return Promise.resolve(); }
  };

  try {
    const stage = createAudioTourStage(container, { load3DUI: mockLoad3DUI });

    // 1. First cue is 3D-capable: must stay hidden while 3D loads, NEVER flash 2D concept art, then reveal directly in 3D.
    const lichKingCue = {
      src: '/src/audio-tours/art/arthas-lich-king.webp',
      title: 'Arthas, the Lich King',
      kind: 'character',
      model3d: { type: 'showcase', showcaseSlug: 'arthas-lich-king', lighting: 'frost' },
    };
    stage.show(lichKingCue, { force: true });

    // Mid-load (10ms < 30ms): 2D concept art must NOT have been shown!
    await new Promise(r => setTimeout(r, 10));
    // Repeated time updates can request the same artwork before its model is ready.
    stage.show(lichKingCue);
    stage.show(lichKingCue, { force: true });
    assert.equal(slotA.classList.contains('is-visible'), false, '2D slotA never flashes while 3D loads');
    assert.equal(slotB.classList.contains('is-visible'), false, '2D slotB never flashes while 3D loads');
    assert.equal(loaded2DSrcs.length, 0, '2D image is not even committed when 3D succeeds');

    // After 3D finishes mounting: directly in live3d mode, 2D slots still hidden, resize called.
    await new Promise(r => setTimeout(r, 45));
    assert.equal(container.dataset.live3d, 'true');
    assert.equal(host3D.hidden, false);
    assert.equal(captionTitle.textContent, 'Arthas, the Lich King');
    assert.equal(shownDescriptors.length, 1, 'identical pending cues should share one load');
    assert.equal(slotA.classList.contains('is-visible'), false);
    assert.equal(slotB.classList.contains('is-visible'), false);
    assert.ok(resizeCount > 0, 'ambient 3D stage resizes once revealed');

    // 2. Second cue is also 3D-capable (3D -> 3D): stays cleanly in 3D without flashing 2D concept art or spawning a 2D echo.
    stage.show({
      src: '/src/audio-tours/art/sylvanas-banshee-queen.webp',
      title: 'Sylvanas Windrunner',
      kind: 'character',
      model3d: { type: 'showcase', showcaseSlug: 'sylvanas-banshee-queen', lighting: 'void' },
    }, { force: true });
    await new Promise(r => setTimeout(r, 10));
    assert.equal(container.dataset.live3d, 'true', 'stays in 3D while next 3D model loads');
    assert.equal(slotA.classList.contains('is-visible'), false);
    assert.equal(slotB.classList.contains('is-visible'), false);

    await new Promise(r => setTimeout(r, 45));
    assert.equal(container.dataset.live3d, 'true');
    assert.equal(captionTitle.textContent, 'Sylvanas Windrunner');
    assert.equal(echo0.hidden, true, 'does not spawn a 2D echo for an outgoing 3D-only cue');
    assert.equal(loaded2DSrcs.length, 0);

    // 3. Third cue has 3D descriptor whose mount fails: falls back cleanly to 2D concept art only.
    shouldMountFail = true;
    mountDelayMs = 15;
    stage.show({
      src: '/src/audio-tours/art/jaina-proudmoore.webp',
      title: 'Jaina Proudmoore',
      kind: 'character',
      model3d: { type: 'showcase', showcaseSlug: 'jaina-lord-admiral', lighting: 'frost' },
    }, { force: true });
    await new Promise(r => setTimeout(r, 45));
    assert.equal(container.dataset.live3d, undefined, 'live3d is off when 3D mount fails');
    assert.equal(host3D.hidden, true);
    assert.equal(captionTitle.textContent, 'Jaina Proudmoore');
    assert.ok(slotA.classList.contains('is-visible') || slotB.classList.contains('is-visible'), 'falls back cleanly to 2D artwork');
    assert.deepEqual(loaded2DSrcs, ['/src/audio-tours/art/jaina-proudmoore.webp']);

    stage.clear();
  } finally {
    globalThis.Image = origImage;
    globalThis.requestAnimationFrame = origRaf;
    globalThis.matchMedia = origMatchMedia;
  }
});
