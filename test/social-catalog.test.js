import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import test from 'node:test';
import { cachedSourceName } from '../scripts/render-social-card.js';
import { expansionById, expansions, foreverExpansion } from '../src/expansion-timeline.js';
import { atlasPath, socialDestination, socialEntries, socialPath } from '../src/social-catalog.js';

test('share locations preserve the active map, edition, and era', () => {
  const legion = expansionById.get('legion');
  const krokuun = socialDestination(atlasPath('zone', 'krokuun', 'retail', legion));
  assert.equal(krokuun.hash, '#retail/era/legion/argus/krokuun');
  assert.equal(krokuun.title, 'Krokuun');
  assert.equal(krokuun.kicker, 'Argus');
  assert.equal(socialPath(krokuun), '/share/retail--era--legion--argus--krokuun/');
  assert.deepEqual(krokuun.hashtags, ['WoWCosmos', 'WorldOfWarcraft', 'Krokuun', 'Argus']);
  assert.notEqual(krokuun.cardKey, socialDestination('#retail/argus/krokuun').cardKey);
  assert.equal(krokuun.expansionLogo, 'src/era-logo-legion.webp');
  assert.equal(socialDestination('#retail/argus/krokuun').expansionLogo, 'src/era-logo-midnight.webp');

  const city = socialDestination('#classic/eastern-kingdoms/elwynn-forest/stormwind-city');
  assert.equal(city.title, 'Stormwind City');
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

test('the homepage uses the full Retail galaxy and every era has its own overview cards', () => {
  const home = socialDestination('');
  const retail = socialDestination('#retail/worlds');
  assert.equal(home.art, retail.art);
  assert.equal(home.artLayout, 'panorama');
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
      assert.equal(landing.kicker, era.name);
      assert.equal(landing.cardKey, landing.key);
    }
  }
  assert.equal(overviewCards.size, 2 * (expansions.length + 1));
});

test('the share catalog only exposes known atlas headings and safe local assets', async () => {
  const home = socialDestination('');
  assert.equal(socialPath(home), '/');
  for (const hash of ['#missing', '#retail/era/cataclysm/argus', '#worlds/moon/unknown', '#<script>']) {
    assert.equal(socialDestination(hash), home);
  }

  const paths = new Set();
  const cards = new Set();
  const assets = new Set();
  for (const entry of socialEntries()) {
    const path = socialPath(entry);
    assert.ok(!paths.has(path), path);
    paths.add(path);
    assert.match(entry.key, /^[a-z0-9-]+$/);
    assert.match(entry.cardKey, /^[a-z0-9-]+$/);
    assert.ok(entry.description.length <= 155);
    assert.ok(!cards.has(entry.cardKey), entry.cardKey);
    cards.add(entry.cardKey);
    assets.add(entry.expansionLogo);
    if (entry.art) {
      assert.match(entry.art, /^src\/[a-z-]+\.webp$/);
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

test('maps and world inspections use the destination artwork', () => {
  const island = socialDestination('#retail/eastern-kingdoms/darkmoon-island');
  assert.equal(island.art, 'src/darkmoon-island.webp');
  assert.equal(island.art, socialDestination('#retail/darkmoon-island').art);
  assert.match(socialDestination('#retail/outland').sourceArt, /-2\.jpg$/);
  assert.match(socialDestination('#retail/northrend').sourceArt, /-5\.jpg$/);
  assert.equal(socialDestination('#retail/naigtal').art, 'src/invasion-naigtal.webp');
  const world = socialDestination('#retail/era/legion/worlds/world/nashabor');
  assert.equal(world.surface, 'nashabor');
  assert.equal(world.expansionLogo, 'src/era-logo-legion.webp');
  assert.equal(socialDestination('#retail/the-maelstrom/the-motherlode').title, 'The Motherlode');
});
