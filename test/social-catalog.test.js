import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import sharp from 'sharp';
import { cachedSourceName, mapArtworkPlacement, panoramaHeight, panoramaWidth } from '../scripts/render-social-card.js';
import { expansionById, expansions, foreverExpansion } from '../src/expansion-timeline.js';
import { celestialCatalog } from '../src/celestial-catalog.js';
import { atlasPath, canonicalSocialEntries, socialDestination, socialEntries, socialPath } from '../src/social-catalog.js';

test('share locations preserve the active map, edition, and era', () => {
  const legion = expansionById.get('legion');
  const krokuun = socialDestination(atlasPath('zone', 'krokuun', 'retail', legion));
  assert.equal(krokuun.hash, '#retail/era/legion/argus/krokuun');
  assert.equal(krokuun.title, 'Krokuun');
  assert.equal(krokuun.kicker, 'Argus');
  assert.equal(socialPath(krokuun), '/legion/argus/krokuun/');
  assert.deepEqual(krokuun.hashtags, ['WoWCosmos', 'WorldOfWarcraft', 'Krokuun', 'Argus']);
  const retail = socialDestination('#retail/argus/krokuun');
  assert.equal(socialPath(retail), socialPath(krokuun));
  assert.equal(krokuun.cardKey, retail.cardKey);
  assert.equal(krokuun.expansionLogo, 'src/era-logo-legion.webp');
  assert.equal(retail.expansionLogo, krokuun.expansionLogo);

  const city = socialDestination('#classic/eastern-kingdoms/elwynn-forest/stormwind-city');
  assert.equal(city.title, 'Stormwind City');
  assert.equal(socialPath(city), '/classic/eastern-kingdoms/elwynn-forest/stormwind-city/');
  assert.equal(city.kicker, 'Elwynn Forest');
  assert.equal(socialDestination('#zephras-isle').title, 'Zephras Isle');
  assert.ok(socialDestination('#retail/karesh').hashtags.includes('Karesh'));
});

test('moon share paths retain the inspector selection and distinct imagery', () => {
  const pale = socialDestination('#worlds/moon/white-lady');
  const blue = socialDestination('#retail/era/cataclysm/worlds/moon/blue-child');
  assert.equal(pale.title, 'White Lady');
  assert.equal(blue.title, 'Blue Child');
  assert.equal(blue.kicker, 'Moon of Azeroth');
  assert.equal(blue.art, pale.art);
  assert.notDeepEqual(blue.artCrop, pale.artCrop);
});

test('Uluu has a share page as a Hearthstone sighting on the current Retail chart', () => {
  const entry = socialDestination('#retail/worlds/world/uluu');
  assert.equal(socialPath(entry), '/midnight/worlds/uluu/');
  assert.equal(entry.kicker, 'Hearthstone sighting');
  assert.equal(entry.art, 'src/uluu-everdrifter.webp');
  assert.equal(socialPath(socialDestination('#retail/era/legion/worlds/world/uluu')), socialPath(entry));
});

test('the homepage uses the full Retail galaxy and every era has its own overview cards', () => {
  const home = socialDestination('');
  const retail = socialDestination('#retail/worlds');
  assert.equal(home.art, retail.art);
  assert.equal(home.artLayout, 'panorama');
  const wrath = socialDestination('#retail/era/wrath/world');
  assert.equal(wrath.title, 'Azeroth');
  assert.equal(wrath.cardTitle, 'Northrend');
  assert.equal(wrath.sourceArt, socialDestination('#retail/era/wrath/northrend').sourceArt);
  assert.equal(wrath.artLayout, 'map');
  const overviewCards = new Set();
  for (const era of [...expansions, foreverExpansion]) {
    const edition = era.edition || 'retail';
    const galaxy = socialDestination(atlasPath('worlds', undefined, edition, era));
    assert.equal(galaxy.art, `src/social-galaxy-${era.id}.webp`);
    assert.equal(galaxy.artLayout, 'panorama');
    overviewCards.add(galaxy.cardKey);
    overviewCards.add(socialDestination(atlasPath('world', undefined, edition, era)).cardKey);
    if (era.regions) {
      const landing = socialDestination(atlasPath('region', era.regions[0], edition, era));
      assert.ok(landing.mapSubject);
      if (landing.title !== era.name && landing.cardKey === landing.key) assert.equal(landing.kicker, era.name);
    }
  }
  assert.equal(overviewCards.size, 2 * (expansions.length + 1));
});

test('the share catalog only exposes known atlas headings and safe local assets', async () => {
  const home = socialDestination('');
  assert.equal(socialPath(home), '/atlas/');
  for (const hash of ['#missing', '#retail/era/cataclysm/argus', '#worlds/moon/unknown', '#<script>']) {
    assert.equal(socialDestination(hash), home);
  }

  const paths = new Set();
  const cards = new Map();
  const assets = new Set();
  for (const entry of canonicalSocialEntries()) {
    const path = socialPath(entry);
    assert.ok(!paths.has(path), path);
    paths.add(path);
    assert.match(entry.key, /^[a-z0-9-]+$/);
    assert.match(entry.cardKey, /^[a-z0-9-]+$/);
    assert.ok(entry.description.length <= 155);
    const { title, kicker, art, artCrop, artLayout, sourceArt, surface, backdrop, expansionLogo, mapFocus } = entry;
    const artwork = { title, kicker, art, artCrop, artLayout, sourceArt, surface, backdrop, expansionLogo, mapFocus };
    const previous = cards.get(entry.cardKey);
    if (previous) assert.deepEqual(artwork, previous, entry.cardKey);
    cards.set(entry.cardKey, artwork);
    if (expansionLogo) assets.add(expansionLogo);
    if (backdrop) assets.add(backdrop);
    if (entry.art) {
      assert.match(entry.art, /^src\/(?:instances\/)?[a-z-]+\.webp$/);
      assets.add(entry.art);
    } else if (entry.surface) {
      assets.add(`brand/social/card-art/world-${entry.surface}.webp`);
    } else {
      assert.match(entry.sourceArt, /^https:\/\//);
      assets.add(`brand/social/card-art/${cachedSourceName(entry.sourceArt)}`);
    }
  }
  await Promise.all([...assets].map(asset => access(new URL(`../${asset}`, import.meta.url))));
});

test('unchanged zone art shares a card across eras while changed charts retain distinct cards', () => {
  const depths = socialEntries().filter(entry => entry.title === 'Abyssal Depths');
  assert.ok(depths.length > 1);
  assert.equal(new Set(depths.map(entry => entry.cardKey)).size, 1);
  assert.ok(depths.every(entry => entry.expansionLogo === 'src/era-logo-cataclysm.webp'));
  const classic = socialDestination('#classic/kalimdor/darkshore');
  const retail = socialDestination('#retail/kalimdor/darkshore');
  assert.notEqual(classic.sourceArt, retail.sourceArt);
  assert.notEqual(classic.cardKey, retail.cardKey);
  assert.equal(retail.expansionLogo, undefined);
});

test('shared expansion maps use their release logo across all timeline links', () => {
  const expected = {
    outland: 'burning-crusade',
    'outland/blades-edge-mountains': 'burning-crusade',
    northrend: 'wrath',
    'the-maelstrom': 'cataclysm',
    'the-maelstrom/the-motherlode': 'battle-for-azeroth',
    pandaria: 'mists',
    draenor: 'warlords',
    'broken-isles': 'legion',
    shadowlands: 'shadowlands',
    'dragon-isles': 'dragonflight',
    'khaz-algar': 'the-war-within',
  };
  for (const [path, expansion] of Object.entries(expected)) {
    const current = socialDestination(`#retail/${path}`);
    const matching = socialEntries().filter(entry => entry.cardKey === current.cardKey);
    assert.ok(matching.length > 1, path);
    assert.ok(matching.every(entry => entry.expansionLogo === `src/era-logo-${expansion}.webp`), path);
  }
});

test('map artwork frames the named subject in the right panel', () => {
  const span = socialDestination('#classic/kalimdor/darkshore').mapFocus;
  const placement = mapArtworkPlacement(1024, 683, span);
  const origin = placement.left - placement.inset;
  const subjectCenter = origin + placement.scaledWidth * (span[0] + span[1]) / 2;
  assert.ok(Math.abs(subjectCenter - 875) < 1);
  assert.equal(placement.left + placement.width, 1200);
});

test('maps and world inspections use the destination artwork', () => {
  const island = socialDestination('#retail/eastern-kingdoms/darkmoon-island');
  assert.equal(island.art, 'src/darkmoon-island.webp');
  assert.equal(island.art, socialDestination('#retail/darkmoon-island').art);
  assert.equal(socialDestination('#retail/outland').art, 'src/adventure-outland.webp');
  assert.equal(socialDestination('#retail/northrend').art, 'src/adventure-northrend.webp');
  assert.match(socialDestination('#retail/dragon-isles').sourceArt, /-13\.jpg$/);
  const naigtal = socialDestination('#retail/naigtal');
  assert.equal(naigtal.art, 'src/invasion-naigtal.webp');
  assert.equal(naigtal.cardKey, socialDestination('#retail/era/legion/invasion-naigtal').cardKey);
  assert.equal(naigtal.expansionLogo, 'src/era-logo-legion.webp');
  const telogrus = socialDestination('#retail/telogrus-rift');
  assert.equal(telogrus.art, 'src/telogrus-rift-chart.webp');
  assert.equal(telogrus.backdrop, 'src/telogrus-sky.webp');
  const world = socialDestination('#retail/era/legion/worlds/world/nashabor');
  assert.equal(world.surface, 'nashabor');
  assert.equal(world.expansionLogo, undefined);
  const absolarn = socialEntries().filter(entry => entry.title === 'Absolarn');
  assert.ok(absolarn.length > 1);
  assert.equal(new Set(absolarn.map(entry => entry.cardKey)).size, 1);
  assert.ok(absolarn.every(entry => !entry.expansionLogo));
  assert.equal(socialDestination('#retail/shadowlands').backdrop, 'src/shadowlands-mist.webp');
  assert.equal(socialDestination('#retail/the-maelstrom/the-motherlode').title, 'The Motherlode');
});

test('panorama source art fills the framed opening without bars or cropping', async () => {
  const art = new Set(socialEntries().filter(entry => entry.artLayout === 'panorama').map(entry => entry.art));
  for (const path of art) {
    const { width, height } = await sharp(await readFile(new URL(`../${path}`, import.meta.url))).metadata();
    assert.equal(width * panoramaHeight, height * panoramaWidth, path);
  }
});

test('canonical URLs retain different editions and consolidate reused Retail map versions', () => {
  const page = hash => socialPath(socialDestination(hash));
  assert.equal(page('#retail/worlds'), '/atlas/');
  assert.equal(page('#retail/world'), '/midnight/');
  assert.equal(page('#classic/kalimdor'), '/classic/kalimdor/');
  assert.equal(page('#kalimdor'), '/forever/kalimdor/');
  assert.equal(page('#retail/kalimdor'), '/midnight/kalimdor/');
  assert.equal(page('#retail/outland/blades-edge-mountains'), '/burning-crusade/outland/blades-edge-mountains/');
  assert.equal(page('#retail/era/wrath/outland/blades-edge-mountains'), '/burning-crusade/outland/blades-edge-mountains/');
});

test('Nathreza and all celestial lore objects have canonical pages, routes, and imagery', () => {
  const nathreza = socialDestination('#retail/worlds/world/nathreza');
  assert.equal(nathreza.title, 'Nathreza');
  assert.equal(socialPath(nathreza), '/midnight/worlds/nathreza/');
  assert.equal(nathreza.kicker, 'Twisting Nether');
  assert.equal(nathreza.art, 'src/distant-surfaces.webp');
  assert.deepEqual(nathreza.artCrop, [768, 0, 768, 384]);

  const sunClassic = socialDestination('#classic/worlds/world/sun');
  assert.equal(socialPath(sunClassic), '/classic/worlds/sun/');
  const sunRetail = socialDestination('#retail/worlds/world/sun');
  assert.equal(socialPath(sunRetail), '/midnight/worlds/sun/');

  for (const item of celestialCatalog) {
    const entry = socialDestination(`#retail/worlds/world/${item.id}`);
    assert.equal(entry.placeId, item.id, item.id);
    assert.equal(socialPath(entry), `/midnight/worlds/${item.id}/`, item.id);
    assert.ok(entry.art, item.id);
  }
});
