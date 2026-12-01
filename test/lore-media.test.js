import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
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

  // Continents use Classic vs Legion/Retail loading screens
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
