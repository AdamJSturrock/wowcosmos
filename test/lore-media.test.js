import test from 'node:test';
import assert from 'node:assert/strict';
import { editions } from '../src/editions.js';
import { expansionAt, expansions } from '../src/expansion-timeline.js';
import { loreReferences, placeMedia } from '../src/lore-media.js';

test('every atlas map has a credited lore image or a fallback', () => {
  for (const catalog of Object.values(editions)) {
    const expansion = expansionAt(catalog.id);
    for (const place of [...catalog.regions, ...catalog.zones]) {
      const media = placeMedia({ id: place.id, place, catalog, expansion, region: catalog.regionById.get(place.region) });
      assert.ok(media.frames.length, place.id);
      assert.ok(media.frames.every(frame => frame.name && frame.credit && frame.image), place.id);
      assert.ok(media.fallback.image);
    }
    for (const era of catalog.id === 'retail' ? expansions.filter(era => era.regions || era.id === 'midnight') : [expansion]) {
      assert.ok(placeMedia({ id: 'worlds', catalog, expansion: era }).frames.length);
    }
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
