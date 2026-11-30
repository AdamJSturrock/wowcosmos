import test from 'node:test';
import assert from 'node:assert/strict';
import { editions } from '../src/editions.js';
import { expansionAt, expansions } from '../src/expansion-timeline.js';
import { loreReferences, placeMedia } from '../src/lore-media.js';

test('lore galleries exclude the atlas maps at every level and in every edition', () => {
  for (const catalog of Object.values(editions)) {
    const expansion = expansionAt(catalog.id);
    for (const place of [...catalog.regions, ...catalog.zones]) {
      const region = catalog.regionById.get(place.region);
      const media = placeMedia({ id: place.id, place, catalog, expansion, region });
      for (const frame of media.frames) {
        assert.ok(frame.name && frame.credit && frame.image, place.id);
        assert.notEqual(frame.image, place.image, place.id);
        assert.notEqual(frame.image, region?.image, place.id);
        assert.notEqual(frame.image, catalog.image, place.id);
      }
    }
    for (const era of catalog.id === 'retail' ? expansions.filter(era => era.regions || era.id === 'midnight') : [expansion]) {
      assert.deepEqual(placeMedia({ id: 'worlds', catalog, expansion: era }).frames, []);
    }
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
