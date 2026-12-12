import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { atlasRoute, atlasUrl, tourSearch } from '../src/atlas-url.js';
import { atlasTravelAnswers } from '../src/atlas-travel-answers.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { locationLore } from '../src/location-lore.js';
import { legacyAtlasPaths, renderSocialPage, socialCardForPath, socialImagePath, socialPageForPath } from '../scripts/social-pages.js';
import worker from '../server/worker.js';

const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('the atlas root page includes a crawlable card, canonical URL, keywords, structured data, and app icons', () => {
  const page = renderSocialPage(template);
  assert.doesNotMatch(page, /<base\b/i);
  assert.match(page, /href="\/src\/atlas\.css"/);
  assert.match(page, /src="\/src\/app\.js"/);
  assert.match(page, /<meta property="og:url" content="https:\/\/wowcosmos.com\/atlas\/">/);
  assert.match(page, /<meta property="og:image" content="https:\/\/wowcosmos.com\/social\/atlas\.png">/);
  assert.match(page, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(page, /<meta name="keywords" content="[^"]+">/);
  assert.match(page, /href="\/brand\/site\.webmanifest"/);
  assert.match(page, /href="\/tours\/"/);
  assert.match(page, /href="\/store\/"/);
  assert.match(page, /<section id="atlas-lore-index"[^>]*hidden="until-found"/);
  assert.equal((page.match(/name="description"/g) || []).length, 1);
  assert.doesNotMatch(page, /name="atlas-route"/);
  assert.doesNotMatch(page, /<h[1-6]\b[^>]*>\s*<\/h[1-6]>/i);

  const ldMatch = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch);
  const ld = JSON.parse(ldMatch[1]);
  assert.ok(Array.isArray(ld['@graph']));
  assert.ok(ld['@graph'].some(node => node['@type'] === 'WebSite'));
  assert.ok(ld['@graph'].some(node => node['@type'] === 'BreadcrumbList'));
  const webPage = ld['@graph'].find(node => node['@type'] === 'WebPage');
  assert.equal(webPage.author.name, 'Adam Sturrock');
  assert.equal(webPage.publisher.name, 'WoWCosmos');
  assert.equal(webPage.dateModified, undefined);
});

test('a classic region opens the correct map and serves an absolute social image without <base>', () => {
  const path = '/classic/kalimdor/';
  const entry = socialPageForPath(path);
  assert.equal(entry.hash, '#classic/kalimdor');
  assert.equal(socialPageForPath(path.slice(0, -1)), entry);
  assert.equal(atlasUrl(entry.hash, '?ref=share'), `${socialPath(entry)}?ref=share`);
  assert.ok(socialCardForPath(socialImagePath(entry)));
  const page = renderSocialPage(template, entry, 'https://preview.example');
  assert.doesNotMatch(page, /<base\b/i);
  assert.match(page, /<meta name="atlas-route" content="#classic\/kalimdor">/);
  assert.match(page, /<meta name="keywords" content="[^"]*Kalimdor[^"]*">/);
  assert.match(page, /<meta property="og:title" content="Kalimdor · Classic · WoWCosmos">/);
  assert.match(page, /<meta property="og:url" content="https:\/\/preview.example\/classic\/kalimdor\/">/);
  assert.match(page, /<meta property="og:image" content="https:\/\/preview.example\/social\/.+\.png">/);
  assert.match(page, /<h1 id="map-title">Kalimdor<\/h1>/);
  assert.doesNotMatch(page, /<h[1-6]\b[^>]*>\s*<\/h[1-6]>/i);
  assert.equal(socialPageForPath('/share/unknown/'), undefined);
  assert.equal(socialCardForPath('/social/unknown.png'), undefined);

  const ld = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const article = ld['@graph'].find(node => Array.isArray(node['@type']) && node['@type'].includes('Article'));
  assert.ok(article);
  assert.equal(article.author.name, 'Adam Sturrock');
  assert.equal(article.publisher.name, 'WoWCosmos');
  assert.equal(article.dateModified, undefined);
  const crumbs = ld['@graph'].find(node => node['@type'] === 'BreadcrumbList');
  assert.ok(crumbs.itemListElement.length >= 3);
  assert.equal(crumbs.itemListElement.at(-1).name, 'Kalimdor');

  const frPage = renderSocialPage(template, entry, 'https://preview.example', 'fr');
  assert.match(frPage, /href="\/fr\/tours\/"/);
  assert.match(frPage, /href="\/fr\/store\/"/);
});

test('canonical instance pages describe their map, image, and one geographic breadcrumb trail', () => {
  for (const [id, name, kind] of [
    ['lower-blackrock-spire', 'Lower Blackrock Spire', 'Donjon'],
    ['molten-core', 'Molten Core', 'Raid'],
  ]) {
    const path = `/atlas/retail/${id}/`;
    const entry = socialPageForPath(path);
    const html = renderSocialPage(template, entry, 'https://preview.example', 'fr');
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    const page = graph.find(node => node['@type'] === 'WebPage');
    const place = graph.find(node => node['@id'] === page.mainEntity['@id']);
    const preview = graph.find(node => node['@id'] === page.primaryImageOfPage['@id']);
    const crumbs = graph.find(node => node['@type'] === 'BreadcrumbList').itemListElement;
    assert.equal(page.url, `https://preview.example/fr${path}`);
    assert.equal(place.name, name);
    assert.equal(place.additionalProperty[0].value, kind);
    assert.equal(preview.contentUrl, `https://preview.example/social/retail--${id}.png`);
    assert.deepEqual([preview.width, preview.height], [1200, 630]);
    assert.equal(crumbs.filter(crumb => crumb.item === 'https://preview.example/fr/atlas/').length, 1);
    assert.equal(crumbs.at(-1).item, page.url);
    assert.equal(new Set(crumbs.map(crumb => crumb.item)).size, crumbs.length);
    assert.ok(crumbs.every(crumb => crumb.item.startsWith('https://preview.example/fr/')));
    assert.match(html, /<nav id="breadcrumbs"[^>]*>.*?href="\/fr\/atlas\/"/);
    const floorSection = page.hasPart.find(part => part['@id'] === `${page.url}#instance-floors`);
    const encounters = page.hasPart.find(part => part['@id'] === `${page.url}#instance-encounters`);
    const lore = locationLore(entry, 'fr');
    assert.equal(floorSection.mainEntity.numberOfItems, lore.instanceMeta.floorCount);
    assert.equal(encounters.mainEntity.numberOfItems, lore.instanceMeta.bossCount);
    assert.ok(page.significantLink.includes(crumbs.at(-2).item));
    for (const item of floorSection.mainEntity.itemListElement) {
      const { pathname, search } = new URL(item.url);
      assert.ok(html.includes(`href="${pathname}${search}" data-instance-floor-link`), item.url);
    }
    const hero = graph.find(node => node['@id'] === `${page.url}#guide-artwork`);
    assert.ok(hero && html.includes(`src="${new URL(hero.contentUrl).pathname}"`));

  }
});

test('instance guides collapse identical mapped encounters and preserve different locations under the same name', () => {
  const partByPath = path => {
    const html = renderSocialPage(template, socialPageForPath(path));
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    return data['@graph'].find(node => node['@type'] === 'WebPage').hasPart
      .find(part => part['@id'].endsWith('#instance-encounters')).mainEntity;
  };
  const deadmines = partByPath('/atlas/retail/deadmines-dungeon/');
  assert.equal(deadmines.itemListElement.filter(item => item.name === 'Glubtok').length, 1);
  assert.equal(deadmines.numberOfItems, 13);
  const icecrown = partByPath('/atlas/retail/icecrown-citadel/');
  assert.equal(icecrown.itemListElement.filter(item => item.name === 'Icecrown Gunship Battle').length, 2);
});

test('authored travel answers use canonical map URLs and survive client navigation', () => {
  assert.equal(atlasTravelAnswers.size, 8);
  for (const [path, travelAnswer] of atlasTravelAnswers) {
    const entry = socialPageForPath(path);
    assert.ok(entry, path);
    const page = renderSocialPage(template, entry);
    assert.ok(page.includes(`<p id="map-description">${travelAnswer.description}</p>`), path);
    assert.match(page, /data-open-location-lore[^>]*>Travel &amp; lore<\/button>/);
    for (const { question, waypoint } of travelAnswer.answers) {
      assert.ok(page.includes(`<h4>${question}</h4>`), question);
      if (waypoint) assert.ok(page.includes(`<code>${waypoint}</code>`), waypoint);
    }
    for (const { href } of travelAnswer.links) assert.ok(page.includes(`href="${href}"`), href);
    assert.equal(locationLore(entry, 'en').travelAnswer, travelAnswer);
  }
  for (const path of ['/midnight/quelthalas/harandar/', '/atlas/retail/the-voidspire/', '/forever/kalimdor/mount-hyjal/']) {
    const entry = socialPageForPath(path);
    for (const locale of ['fr', 'es', 'de', 'it']) {
      const translated = locationLore(entry, locale).travelAnswer;
      assert.ok(translated.answers.length > 0);
      assert.notEqual(translated.description, atlasTravelAnswers.get(path).description);
      assert.match(renderSocialPage(template, entry, 'https://wowcosmos.com', locale), /data-atlas-travel/);
    }
  }
  const classic = socialPageForPath('/classic/kalimdor/desolace/');
  assert.equal(locationLore(classic, 'fr').travelAnswer, undefined);
  assert.doesNotMatch(renderSocialPage(template, socialPageForPath('/classic/kalimdor/')), /data-atlas-travel/);
});

test('clean paths resolve direct entries while history retains the browsing era', () => {
  const clean = '/burning-crusade/outland/blades-edge-mountains/';
  const release = '#retail/era/burning-crusade/outland/blades-edge-mountains';
  const remembered = '#retail/era/wrath/outland/blades-edge-mountains';
  assert.equal(atlasRoute(clean, '', null), release);
  assert.equal(atlasRoute(clean, '', remembered), remembered);
  assert.equal(atlasRoute(clean, '', '#classic/kalimdor'), release);
  assert.equal(atlasUrl(remembered), clean);

  assert.equal(tourSearch('?ref=home&autoplay=1', 'arthas-menethil', 'stratholme'), '?ref=home&tour=arthas-menethil&stop=stratholme');
  assert.equal(tourSearch('?ref=home&tour=arthas-menethil&stop=stratholme&autoplay=1', null, null), '?ref=home');
  assert.equal(tourSearch('?tour=arthas-menethil&autoplay=1', null, null), '');
});

test('each canonical destination ships with substantive lore, hidden-until-found SEO index, zero empty headings, and zero orphan pages', () => {
  const canonicalEntries = canonicalSocialEntries();
  const canonicalPaths = new Set(canonicalEntries.map(socialPath));
  const adjacency = new Map();

  for (const entry of canonicalEntries) {
    const path = socialPath(entry);
    const page = renderSocialPage(template, entry);
    assert.doesNotMatch(page, /<h[1-6]\b[^>]*>\s*<\/h[1-6]>/i, `empty heading on ${path}`);
    assert.match(page, /<section id="atlas-lore-index"[^>]*hidden="until-found"/, path);
    if (entry.instanceId) assert.match(page, /<h2 id="instance-overview-title">[^<]+<\/h2>/, path);
    else assert.match(page, /<article class="atlas-lore-index-article"><h2>[^<]+<\/h2>/, path);

    const links = new Set();
    for (const match of page.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)"/g)) {
      const target = match[1].endsWith('/') ? match[1] : `${match[1]}/`;
      if (canonicalPaths.has(target)) links.add(target);
    }
    adjacency.set(path, links);

    if (entry.placeId) {
      const lore = locationLore(entry);
      assert.ok(lore.lead || lore.history, path);
      assert.ok(lore.sections?.length, path);
      assert.ok(lore.references.length, path);
      assert.ok(lore.related.every(related => socialPageForPath(socialPath(related))), path);
      assert.match(page, /<dialog id="location-lore" data-route="#[^"]+"[^>]*>/, path);
      assert.match(page, /<article class="location-lore-article">\s*<(?:p|section)[ >]/, path);
    }
  }

  // BFS from /atlas/ proves 100% of all canonical EN atlas pages are reachable via static <a href> links (0 orphans)
  const visited = new Set(['/atlas/']);
  const queue = ['/atlas/'];
  while (queue.length) {
    const current = queue.shift();
    for (const next of (adjacency.get(current) || [])) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  const orphans = [...canonicalPaths].filter(p => !visited.has(p));
  assert.deepEqual(orphans, [], `Found ${orphans.length} orphan atlas pages`);
  assert.equal(visited.size, canonicalPaths.size);

  const page = renderSocialPage(template, socialPageForPath('/classic/eastern-kingdoms/elwynn-forest/'));
  assert.match(page, /<title>Elwynn Forest · Classic Map &amp; Lore · WoWCosmos<\/title>/);
  assert.match(page, /<a href="\/classic\/eastern-kingdoms\/">Eastern Kingdoms<\/a>/);
  assert.match(page, /<section class="lore-dossier-section"><h3>Origins &amp; History<\/h3>/);

  const nathreza = socialPageForPath('/midnight/worlds/nathreza/');
  assert.ok(nathreza);
  assert.ok(socialCardForPath(socialImagePath(nathreza)));
  const nathrezaPage = renderSocialPage(template, nathreza);
  assert.match(nathrezaPage, /<title>Nathreza · Midnight Map &amp; Lore · WoWCosmos<\/title>/);
  assert.match(nathrezaPage, /Illidan shattered the dreadlords/);
  assert.match(nathrezaPage, /The atlas depicts a surviving fragment\./);
});

test('the Worker permanently redirects legacy share URLs and preserves query strings', async () => {
  const assets = {
    fetch(request) {
      return new URL(request.url).pathname === '/atlas-redirects.json'
        ? Response.json(legacyAtlasPaths)
        : new Response(null, { status: 404 });
    },
  };
  const response = await worker.fetch(new Request('https://wowcosmos.com/share/classic--kalimdor?ref=old'), { ASSETS: assets });
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('Location'), '/classic/kalimdor/?ref=old');
  const home = await worker.fetch(new Request('https://wowcosmos.com/share/retail--worlds/'), { ASSETS: assets });
  assert.equal(home.headers.get('Location'), '/atlas/');
  for (const locale of ['fr', 'es', 'de', 'it']) {
    const localized = await worker.fetch(new Request(`https://wowcosmos.com/${locale}/share/classic--kalimdor/?ref=old`), { ASSETS: assets });
    assert.equal(localized.status, 301);
    assert.equal(localized.headers.get('Location'), `/${locale}/classic/kalimdor/?ref=old`);
  }
  const unknown = await worker.fetch(new Request('https://wowcosmos.com/share/no-such-zone/'), { ASSETS: assets });
  assert.equal(unknown.status, 404);
});
