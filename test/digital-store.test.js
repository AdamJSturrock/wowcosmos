import assert from 'node:assert/strict';
import test from 'node:test';
import { renderDigitalStorePage, renderStoreHubPage } from '../scripts/digital-store-page.js';
import { digitalCategories, digitalCategoryById, digitalProducts } from '../src/digital-store-data.js';
import { AWIN_MERCHANTS, AWIN_PUBLISHER_ID, g2aDeAwinUrl } from '../src/library-paths.js';

test('digital store catalog covers WoW game time, Battle.net cards, Warcraft RTS, and Blizzard titles with live Awin G2A DE links', () => {
  assert.ok(digitalProducts.length >= 18);
  assert.equal(new Set(digitalProducts.map(p => p.id)).size, digitalProducts.length);

  for (const item of digitalProducts) {
    assert.ok(digitalCategoryById.has(item.category), item.id);
    assert.ok(item.title && item.titleDe && item.description && item.descriptionDe, item.id);
    assert.match(item.officialUrl, /^https:\/\/.*battle\.net\//, item.id);
    const awinUrl = new URL(g2aDeAwinUrl(item.g2aDeQuery));
    assert.equal(awinUrl.hostname, 'www.awin1.com');
    assert.equal(awinUrl.searchParams.get('awinmid'), AWIN_MERCHANTS.g2aDe);
    assert.equal(awinUrl.searchParams.get('awinaffid'), AWIN_PUBLISHER_ID);
    assert.match(awinUrl.searchParams.get('ued'), /^https:\/\/www\.g2a\.com\/de-de\/search\?query=/);
  }

  for (const cat of digitalCategories) {
    assert.ok(digitalProducts.some(p => p.category === cat.id), `category ${cat.id} has items`);
  }
});

test('digital store and store hub render unified Store navigation and localized German G2A DE Awin links', () => {
  const deHtml = renderDigitalStorePage('https://wowcosmos.com', 'de');
  assert.match(deHtml, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/de\/store\/digital\/">/);
  assert.match(deHtml, /awinmid=12798&amp;awinaffid=3173066/);
  assert.match(deHtml, /Auf G2A\.de ansehen/);
  assert.match(deHtml, /href="\/de\/store\/library\/"/);
  assert.match(deHtml, /href="\/de\/store\/merchandise\/"/);
  assert.match(deHtml, /href="\/de\/store\/digital\/" aria-current="page"/);
  assert.equal([...deHtml.matchAll(/data-digital-card/g)].length, digitalProducts.length);

  const hubHtml = renderStoreHubPage('https://wowcosmos.com', 'en');
  assert.match(hubHtml, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/store\/">/);
  assert.match(hubHtml, /href="\/store\/library\/"/);
  assert.match(hubHtml, /href="\/store\/merchandise\/"/);
  assert.match(hubHtml, /href="\/store\/digital\/"/);
});
