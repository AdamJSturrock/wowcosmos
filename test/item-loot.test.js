import assert from 'node:assert/strict';
import test from 'node:test';
import { compareGearPath, gearComparison, gearItemId, itemEncounterPath } from '../src/item-gear.js';
import { renderItemComparePage } from '../scripts/item-compare-page.js';
import { itemLootNames, itemLootShards, renderItemLootPage } from '../scripts/item-loot-page.js';
import { itemPaths, renderItemsPage } from '../scripts/items-page.js';
import { itemLootDataPath, itemLootNamesPath, matchingLootNames, normalizeLootName } from '../src/item-loot.js';
import { itemPageForId, items } from '../src/items-data.js';
import { itemBrowsePaths, renderItemBrowsePage } from '../scripts/item-browse-page.js';
import { siteDiscovery } from '../scripts/site-discovery.js';
import worker from '../server/worker.js';
import { itemBrowsePagePath, itemRecordPath } from '../src/library-paths.js';

test('Arachnofrost Vest lookup leads to its encounter, map, and dedicated item guide', () => {
  const id = 221176;
  const origin = 'https://atlas.example';
  const path = itemPageForId(id, 'retail');
  assert.equal(path, '/items/arachnofrost-vest/');
  const shard = JSON.parse(itemLootShards().get(itemLootDataPath(id)));
  const [name, [encounterIndex]] = shard.items[id];
  const [instance, boss, , map, model] = shard.encounters[encounterIndex];
  assert.equal(name, 'Arachnofrost Vest');
  assert.equal(instance, 'City of Threads');
  assert.equal(boss, 'Fangs of the Queen');
  assert.match(map, /city-of-threads/);
  assert.equal(model, 'fangs-of-the-queen');
  const detail = renderItemsPage(path, origin);
  assert.ok(detail.includes('Twins Nx and Vx'));
  assert.ok(detail.includes('/models/embed/?model=fangs-of-the-queen&amp;controls=minimal'));
  assert.ok(detail.includes(`rel="canonical" href="${origin}${path}"`));
  assert.ok(renderItemLootPage(origin).includes('href="/items/browse/"'));
});

test('loot search includes curated guides with no indexed encounter and normalizes apostrophes', () => {
  const shards = itemLootShards();
  const names = JSON.parse(shards.get(itemLootNamesPath));
  assert.deepEqual(matchingLootNames(names, "Mimiron's Head")[0].slice(0, 2), [45693, 'Mimiron’s Head']);
  assert.deepEqual(matchingLootNames(names, 'Thunderfury')[0].slice(0, 2), [19019, 'Thunderfury, Blessed Blade of the Windseeker']);
  assert.deepEqual(matchingLootNames(names, 'Time-Lost Proto-Drake')[0].slice(0, 2), [44168, 'Reins of the Time-Lost Proto-Drake']);
  for (const id of [19019, 44168]) {
    const [name, sources] = JSON.parse(shards.get(itemLootDataPath(id))).items[id];
    assert.deepEqual([name, sources], [names.find(([key]) => key === id)[1], []]);
    assert.ok(itemPageForId(id, 'retail'));
  }
});

test('Items schema follows visible guide order and references real on-page images', () => {
  const origin = 'https://atlas.example';
  for (const path of itemPaths) {
    const html = renderItemsPage(path, origin);
    const { '@graph': graph } = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    const [page, breadcrumbs, image, entity] = graph;
    assert.equal(page.url, origin + path);
    assert.equal(page.primaryImageOfPage['@id'], image['@id']);
    assert.ok(html.includes(`src="${new URL(image.contentUrl).pathname}"`));
    assert.equal(breadcrumbs.itemListElement.at(-1).item, origin + path);
    assert.equal(page.mainEntity['@id'], entity['@id']);
    if (path === '/items/') {
      assert.equal(page['@type'], 'CollectionPage');
      const visibleGuides = Array.from(html.matchAll(/class="items-card-title" href="([^"]+)"/g), match => origin + match[1]);
      assert.deepEqual(entity.itemListElement.map(row => row.item['@id']), visibleGuides);
      assert.equal(entity.numberOfItems, itemPaths.length - 1);
    } else {
      assert.equal(page['@type'], 'ItemPage');
      assert.ok(html.includes(`<dd>${entity.identifier}</dd>`));
      assert.equal(Boolean(entity.image), path !== '/items/arachnofrost-vest/');
    }
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`));
  }
});

test('base armor tooltips use exact item stats and keep unknown gear out of swap totals', () => {
  const shards = itemLootShards();
  const item = id => JSON.parse(shards.get(itemLootDataPath(id))).items[id];
  const vest = item(221176)[2];
  const tunic = item(221095)[2];
  assert.deepEqual(vest, [74, 5, 1, 3, 1, 68, 15, {5: 17, 7: 25, 32: 20, 36: 14}, 'nerubian-cloth-chest']);
  const detail = renderItemsPage('/items/arachnofrost-vest/', 'https://atlas.example');
  assert.match(detail, /Item Level 74/);
  assert.match(detail, /15 Armor/);
  assert.match(detail, /\+17 Intellect/);
  assert.match(detail, /\+25 Stamina/);
  assert.match(detail, /\+20 Critical Strike/);
  assert.match(detail, /\+14 Haste/);
  assert.match(detail, /href="\/items\/compare\/\?a=221176"/);
  assert.match(detail, /href="\/items\/compare\/\?a=221176&amp;b=221095"/);
  assert.match(detail, /class="item-gear-identity gear-quality-3"[^>]*>\s*<span class="item-icon"[^>]*><\/span>\s*<div>\s*<h1[^>]*>Arachnofrost Vest<\/h1>/);
  assert.ok(detail.indexOf('15 Armor') < detail.indexOf('Compare gear'));
  assert.ok(detail.includes('href="/models/?model=item-armor-221176" data-item-model-link'));
  assert.deepEqual(gearComparison(vest, tunic), {
    comparable: true,
    rows: [
      ['Item level', 74, 74], ['Armor', 15, 15], ['Intellect', 17, 17], ['Stamina', 25, 25],
      ['Critical Strike', 20, 0], ['Haste', 14, 14], ['Versatility', 0, 20],
    ],
  });
  assert.equal(gearComparison(vest, [74, 1, ...tunic.slice(2)]).comparable, false);
  assert.equal(gearComparison(vest, item(45693)[2]), null);
  assert.equal(gearComparison(vest, undefined), null);
});

test('comparison route exposes shareable, accessible item selection', () => {
  const html = renderItemComparePage('https://atlas.example');
  assert.match(html, /<form [^>]*method="get" action="\/items\/compare\/"/);
  assert.match(html, /<label for="gear-compare-a">First item/);
  assert.match(html, /<label for="gear-compare-b">Second item/);
  assert.match(html, /src="\/src\/item-compare.js"/);
  assert.match(html, /href="\/items\/compare\/\?a=221176&amp;b=221095"/);
  assert.match(html, /<label for="gear-compare-stat">Your primary stat<\/label>/);
});

test('item links use published base IDs and primary-stat choices apply hybrid attributes', () => {
  assert.equal(gearItemId('|cff0070dd|Hitem:221176:0:0:0|h[Arachnofrost Vest]|h|r'), 221176);
  assert.equal(gearItemId('item:221095:0:0'), 221095);
  assert.equal(gearItemId(' 221176 '), 221176);
  assert.equal(gearItemId('https://example.test/item:221095'), null);
  assert.equal(gearItemId('item:221095x'), null);
  assert.equal(compareGearPath(221176, 221095, 'intellect'), '/items/compare/?a=221176&b=221095&stat=intellect');
  assert.equal(compareGearPath(221176, 221095, '__proto__'), '/items/compare/?a=221176&b=221095');

  const first = [74, 5, 1, 3, 1, 68, 15, { 73: 17, 7: 25 }];
  const second = [74, 5, 1, 3, 1, 68, 15, { 5: 15, 7: 25 }];
  assert.ok(gearComparison(first, second, 'intellect').rows.some(row => row.join(',') === 'Intellect,17,15'));
  assert.ok(gearComparison(first, second, 'agility').rows.some(row => row.join(',') === 'Agility,17,0'));
  assert.ok(gearComparison(first, second, 'strength').rows.some(row => row.join(',') === 'Strength,0,0'));
  assert.deepEqual(gearComparison(first, second, 'invalid'), gearComparison(first, second));
});

test('encounter links retain an existing floor and edition when adding a boss id', () => {
  const map = '/atlas/retail/black-temple/?floor=2#burning-crusade/outland/black-temple';
  assert.equal(itemEncounterPath(map, 1522), '/atlas/retail/black-temple/?floor=2&boss=1522#burning-crusade/outland/black-temple');
  assert.equal(itemEncounterPath(map, 'classic-edwin-vancleef'), '/atlas/retail/black-temple/?floor=2&boss=classic-edwin-vancleef#burning-crusade/outland/black-temple');
  assert.equal(itemEncounterPath(map, undefined), map);
  assert.equal(itemEncounterPath(map, 'not valid'), map);
});

test('every searchable ID has its own catalogue link, item record and sitemap URL', () => {
  const names = itemLootNames();
  assert.ok(names.length >= 18101);
  const shards = new Map([...itemLootShards()].map(([path, body]) => [path, JSON.parse(body)]));
  const byId = new Map(names.map(([id, name]) => [id, name]));
  for (const [position, [id, name]] of names.entries()) {
    const shard = shards.get(itemLootDataPath(id));
    const [recordName, encounters, , details] = shard.items[id];
    assert.equal(recordName, name);
    assert.equal(details.position, position);
    assert.deepEqual(details.previous, names[position - 1]?.slice(0, 2));
    assert.deepEqual(details.next, names[position + 1]?.slice(0, 2));
    assert.ok(details.sameName.every(other => other !== id && normalizeLootName(byId.get(other)) === normalizeLootName(name)));
    for (const index of encounters) {
      const [instance, boss, floor, path, , loot] = shard.encounters[index];
      for (const [otherId, otherName] of loot) {
        assert.equal(byId.get(otherId), otherName);
        const otherShard = shards.get(itemLootDataPath(otherId));
        assert.ok(otherShard.items[otherId][1].some(otherIndex => {
          const [otherInstance, otherBoss, otherFloor, otherPath] = otherShard.encounters[otherIndex];
          return otherInstance === instance && otherBoss === boss && otherFloor === floor && otherPath === path;
        }));
      }
    }
  }

  const origin = 'https://atlas.example';
  const expected = names.map(([id]) => itemRecordPath(id));
  const browseLinks = itemBrowsePaths().flatMap(path => [...renderItemBrowsePage(path, origin).matchAll(/href="(\/items\/id\/\d+\/)"/g)]
    .map(([, href]) => href));
  assert.deepEqual(browseLinks, expected);
  assert.equal(new Set(browseLinks).size, names.length);
  const sitemap = siteDiscovery.get('/sitemap-items.xml').render(origin);
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, location]) => location);
  assert.deepEqual(locations, expected.map(path => origin + path));
  const hub = renderItemsPage('/items/', origin);
  assert.ok(hub.includes(`Browse ${new Intl.NumberFormat('en').format(names.length)} Retail items`));
  const browse = renderItemBrowsePage('/items/browse/', origin);
  assert.match(browse, /<details class="item-browse-jump">\s*<summary>Jump to letter<\/summary>/);
  assert.match(browse, /Retail encounter items and selected quest, mount, and gear rewards/);
});

test('the Worker serves full Retail item documents and preserves the acquisition guides', async () => {
  const origin = 'https://wowcosmos.com';
  const shards = itemLootShards();
  const fetches = [];
  const env = {
    ASSETS: {
      async fetch(request) {
        const path = new URL(request.url).pathname;
        fetches.push(path);
        return shards.has(path) ? new Response(shards.get(path)) : new Response(null, { status: 404 });
      },
    },
  };
  const path = itemRecordPath(221176);
  const response = await worker.fetch(new Request(origin + path), env);
  assert.equal(response.status, 200);
  assert.deepEqual(fetches, [itemLootDataPath(221176)]);
  const html = await response.text();
  assert.match(html, /<h1 id="item-record-title">Arachnofrost Vest<\/h1>/);
  assert.ok(html.includes('Fangs of the Queen'));
  assert.match(html, /href="\/atlas\/retail\/city-of-threads\/\?boss=2595">Open City of Threads map/);
  assert.ok(html.includes('/models/embed/?model=fangs-of-the-queen&amp;controls=minimal'));
  assert.ok(html.includes('Open encounter in Model Viewer'));
  assert.ok(html.includes('More loot from this encounter'));
  assert.ok(!html.includes('id="item-model"'));
  const position = itemLootNames().findIndex(([id]) => id === 221176);
  assert.ok(html.includes(`href="${itemBrowsePagePath(position)}#item-221176"`));
  assert.ok(renderItemBrowsePage(itemBrowsePagePath(position), origin).includes('id="item-221176"'));
  assert.ok(html.includes('href="/items/arachnofrost-vest/"'));
  assert.ok(html.includes('Item Level 74'));
  assert.ok(html.indexOf('15 Armor') < html.indexOf('Compare gear'));
  assert.ok(html.indexOf('Compare gear') < html.indexOf('<dt>Item ID</dt>'));
  assert.ok(html.includes('href="/models/?model=item-armor-221176" data-item-model-link'));
  assert.ok(html.includes('class="item-icon"'));
  assert.ok(html.includes('data-item-model-src="/models/embed/?model=item-armor-221176&amp;controls=minimal"'));

  const cap = await worker.fetch(new Request(origin + itemRecordPath(221070)), env);
  const capHtml = await cap.text();
  const browse = renderItemBrowsePage('/items/browse/', origin);
  const capRow = browse.split('id="item-221070"')[1].split('</li>')[0];
  const capIcon = /background-image:url\(\/src\/item-icons-\d+\.webp\);background-position:[^"]+/.exec(capRow)?.[0];
  assert.ok(capIcon);
  assert.ok(capHtml.includes(capIcon));
  assert.ok(capRow.includes('Mail head · Rare · Item Level 74'));
  assert.ok(capRow.includes('href="/models/?model=item-armor-221070"'));
  assert.ok(html.includes('href="/items/compare/?a=221176"'));
  assert.ok(html.includes('<link rel="canonical" href="' + origin + path + '">'));

  const older = await worker.fetch(new Request(origin + itemRecordPath(19019)), env);
  assert.equal(older.status, 200);
  const olderHtml = await older.text();
  assert.ok(olderHtml.includes('Thunderfury, Blessed Blade of the Windseeker'));
  assert.ok(olderHtml.includes('href="/items/thunderfury/"'));
  assert.ok(olderHtml.includes('How to get it'));
  assert.ok(olderHtml.includes('Highlord Demitrian'));
  assert.ok(olderHtml.includes('href="/items/id/18564/"'));
  assert.ok(olderHtml.includes('href="/items/id/18563/"'));
  assert.ok(olderHtml.includes('href="/atlas/retail/molten-core/?boss=1522"'));
  assert.ok(olderHtml.includes('href="/atlas/retail/molten-core/?boss=1524"'));
  assert.ok(!olderHtml.includes('Drop locations are unavailable for this item.'));
  const binding = await worker.fetch(new Request(origin + itemRecordPath(18564)), env);
  assert.equal(binding.status, 200);
  const bindingHtml = await binding.text();
  assert.ok(bindingHtml.includes('Used in a quest chain'));
  assert.ok(bindingHtml.includes('href="/items/id/19019/"'));
  for (const item of items.filter(entry => entry.modelSlug)) {
    const detail = await worker.fetch(new Request(origin + itemRecordPath(item.id)), env);
    const markup = await detail.text();
    const guide = renderItemsPage(itemPageForId(item.id, 'retail'), origin);
    for (const page of [markup, guide]) {
      assert.ok(page.includes('id="item-model"'));
      assert.ok(page.includes(`src="/src/item-art-${item.slug}.webp"`));
      assert.ok(page.includes(`href="/models/${item.modelSlug}/" data-item-model-link`));
      assert.ok(page.includes(`data-item-model-src="/models/embed/?model=${item.modelSlug}&amp;controls=minimal"`));
      assert.ok(!page.includes(`src="/models/embed/?model=${item.modelSlug}&amp;controls=minimal" loading=`));
    }
  }

  const head = await worker.fetch(new Request(origin + path, { method: 'HEAD' }), env);
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  const redirect = await worker.fetch(new Request(origin + path.slice(0, -1) + '?ref=atlas'), env);
  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get('Location'), origin + path + '?ref=atlas');
  for (const unavailable of [itemRecordPath(9999999999), '/items/id/invalid/']) {
    const missing = await worker.fetch(new Request(origin + unavailable), env);
    assert.equal(missing.status, 404);
    assert.match(await missing.text(), /<h1>Item not found<\/h1>/);
  }
  const offline = await worker.fetch(new Request(origin + path), { ASSETS: { fetch: async () => new Response(null, { status: 404 }) } });
  assert.equal(offline.status, 503);
});
