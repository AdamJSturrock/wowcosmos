import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import test from 'node:test';
import { renderCommunityPage } from '../scripts/community-page.js';
import {
  communityCreators, communitySites, creatorRoleById, interactiveMaps, siteCategoryById,
} from '../src/community-data.js';

test('community creators catalog is comprehensive, scored, ranked, and backed by local WebP avatars', () => {
  assert.ok(communityCreators.length >= 30, `expected 30+ creators, got ${communityCreators.length}`);
  assert.equal(new Set(communityCreators.map(c => c.id)).size, communityCreators.length);
  assert.equal(new Set(communityCreators.map(c => c.popularityRank)).size, communityCreators.length);

  for (const creator of communityCreators) {
    assert.ok(creator.name && creator.handle && creator.bio && creator.knownFor, creator.id);
    assert.ok(creatorRoleById.has(creator.primaryRole), `${creator.id} primaryRole`);
    assert.ok(creator.roles.includes(creator.primaryRole), `${creator.id} includes primaryRole`);
    for (const role of creator.roles) {
      assert.ok(creatorRoleById.has(role), `${creator.id} unknown role ${role}`);
    }
    assert.ok(creator.wowcosmosScore >= 70 && creator.wowcosmosScore <= 100, `${creator.id} score`);
    assert.ok(creator.popularityRank >= 1 && creator.popularityRank <= communityCreators.length, `${creator.id} rank`);
    assert.match(creator.avatar, /^\/src\/community\/[a-z0-9-]+\.webp$/);
    const stat = statSync(new URL('..' + creator.avatar, import.meta.url));
    assert.ok(stat.size > 500, `${creator.avatar} should be a non-empty WebP avatar`);

    for (const [key, url] of Object.entries(creator.links)) {
      if (key === 'videos') assert.match(url, /^\/videos\/\?creator=[a-z0-9-]+$/);
      else assert.match(url, /^https:\/\//, `${creator.id}.${key}`);
    }
  }

  for (const loreId of ['nobbel87', 'platinum-wow', 'karazhan-library', 'hirumaredx', 'doronsmovies', 'flying-buttress']) {
    const creator = communityCreators.find(c => c.id === loreId);
    assert.ok(creator, `missing lore creator ${loreId}`);
    assert.ok(creator.roles.includes('lore'), `${loreId} tagged lore`);
    assert.ok(creator.links.videos, `${loreId} linked to /videos/`);
  }
});

test('community fan sites and interactive maps are ranked and valid', () => {
  assert.ok(communitySites.length >= 20, `expected 20+ sites, got ${communitySites.length}`);
  assert.equal(new Set(communitySites.map(s => s.id)).size, communitySites.length);
  assert.equal(new Set(communitySites.map(s => s.popularityRank)).size, communitySites.length);

  for (const site of communitySites) {
    assert.ok(siteCategoryById.has(site.category), `${site.id} category`);
    assert.match(site.url, /^https:\/\//, site.id);
    assert.ok(site.highlights.length >= 2, site.id);
    assert.match(site.icon, /^\/src\/community\/site-icon-[a-z0-9-]+\.webp$/);
    assert.match(site.preview, /^\/src\/community\/site-preview-[a-z0-9-]+\.webp$/);
    assert.ok(statSync(new URL('..' + site.icon, import.meta.url)).size > 500, `${site.icon} non-empty`);
    assert.ok(statSync(new URL('..' + site.preview, import.meta.url)).size > 2000, `${site.preview} non-empty`);
  }

  assert.equal(communitySites.find(s => s.id === 'wowhead')?.popularityRank, 1);
  assert.ok(communitySites.some(s => s.id === 'mmo-champion'));
  assert.ok(communitySites.some(s => s.id === 'warcraft-wiki'));

  assert.ok(interactiveMaps.length >= 6);
  assert.equal(new Set(interactiveMaps.map(m => m.id)).size, interactiveMaps.length);
  for (const map of interactiveMaps) {
    if (!map.internal) assert.match(map.url, /^https:\/\//, map.id);
    assert.ok(map.useCase && map.bestFor, `${map.id} should describe what it is good for`);
    assert.ok(Array.isArray(map.highlights) && map.highlights.length >= 3, `${map.id} should include 3+ highlights`);
    assert.match(map.icon, /^\/src\/community\/map-icon-[a-z0-9-]+\.webp$/);
    assert.match(map.preview, /^\/src\/community\/map-preview-[a-z0-9-]+\.webp$/);
    assert.ok(statSync(new URL('..' + map.icon, import.meta.url)).size > 500, `${map.icon} non-empty`);
    assert.ok(statSync(new URL('..' + map.preview, import.meta.url)).size > 2000, `${map.preview} non-empty`);
  }
});

test('community page renders accessible tabs, all cards, and canonical metadata', () => {
  const html = renderCommunityPage('https://atlas.example');
  assert.match(html, /<link rel="canonical" href="https:\/\/atlas\.example\/community\/">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/atlas\.example\/social\/community\.png">/);
  assert.match(html, /<meta name="keywords" content="/);
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
  assert.ok(graph.some(node => node['@type'] === 'BreadcrumbList'));
  const lists = graph.filter(node => node['@type'] === 'ItemList');
  assert.equal(lists.length, 3);
  for (const list of lists) {
    assert.equal(list.numberOfItems, list.itemListElement.length);
  }
  assert.match(html, /href="\/community\/" aria-current="page">Community<\/a>/);
  assert.match(html, /role="tablist" focusgroup="tablist nomemory"/);
  assert.match(html, /id="tab-creators"[^>]*aria-selected="true"/);
  assert.match(html, /id="panel-sites"[^>]*hidden="until-found"/);
  assert.match(html, /id="panel-maps"[^>]*hidden="until-found"/);
  assert.equal([...html.matchAll(/data-creator-card/g)].length, communityCreators.length);
  assert.equal([...html.matchAll(/data-site-card/g)].length, communitySites.length);
  assert.equal([...html.matchAll(/class="site-preview"/g)].length, communitySites.length);
  assert.equal([...html.matchAll(/class="site-favicon"/g)].length, communitySites.length);
  assert.equal([...html.matchAll(/class="map-card-item"/g)].length, interactiveMaps.length);
  assert.equal([...html.matchAll(/class="map-preview"/g)].length, interactiveMaps.length);
  assert.equal([...html.matchAll(/class="map-favicon"/g)].length, interactiveMaps.length);
  assert.equal([...html.matchAll(/class="map-use-case"/g)].length, interactiveMaps.length);
  assert.equal([...html.matchAll(/class="map-highlights"/g)].length, interactiveMaps.length);
  assert.match(html, /Bellular/);
  assert.match(html, /Asmongold/);
  assert.match(html, /Wowhead/);
  assert.match(html, /MMO-Champion/);
  assert.match(html, /WOWMAP\.GG/);
  assert.match(html, /World of MapCraft/);
  assert.match(html, /Wago\.tools World Map Viewer/);
  assert.doesNotMatch(html, /href="https:\/\/wago\.tools\/maps"/);
  assert.doesNotMatch(html, /—/);
});
