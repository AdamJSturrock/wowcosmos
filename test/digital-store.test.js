import assert from 'node:assert/strict';
import test from 'node:test';
import { renderDigitalStorePage, renderStoreHubPage } from '../scripts/digital-store-page.js';
import { libraryBooks } from '../scripts/library-catalog.js';
import { merchandise } from '../scripts/merchandise-page.js';
import { digitalCategories, digitalCategoryById, digitalProducts } from '../src/digital-store-data.js';
import {
  AWIN_MERCHANTS, AWIN_PUBLISHER_ID, G2A_STORES,
  g2aAwinUrl, g2aDeAwinUrl, g2aStoreForLocale, g2aStoreForRegion,
} from '../src/library-paths.js';

test('digital store catalog covers WoW game time, Battle.net cards, Warcraft RTS, and Blizzard titles with live Awin G2A UK, DE, ES, and PL links', () => {
  assert.ok(digitalProducts.length >= 18);
  assert.equal(new Set(digitalProducts.map(p => p.id)).size, digitalProducts.length);

  assert.equal(AWIN_MERCHANTS.g2aUk, '15562');
  assert.equal(AWIN_MERCHANTS.g2aDe, '12798');
  assert.equal(AWIN_MERCHANTS.g2aEs, '10814');
  assert.equal(AWIN_MERCHANTS.g2aPl, '15563');

  assert.equal(g2aStoreForLocale('en'), 'uk');
  assert.equal(g2aStoreForLocale('de'), 'de');
  assert.equal(g2aStoreForLocale('es'), 'es');
  assert.equal(g2aStoreForLocale('pl'), 'pl');
  assert.equal(g2aStoreForRegion('pl'), 'pl');
  assert.equal(g2aStoreForRegion('fr'), 'uk');

  for (const item of digitalProducts) {
    assert.ok(digitalCategoryById.has(item.category), item.id);
    assert.ok(item.title && item.titleDe && item.description && item.descriptionDe, item.id);
    assert.match(item.officialUrl, /^https:\/\/.*battle\.net\//, item.id);
    for (const store of Object.values(G2A_STORES)) {
      const awinUrl = new URL(g2aAwinUrl(item.g2aDeQuery, store.code));
      assert.equal(awinUrl.hostname, 'www.awin1.com');
      assert.equal(awinUrl.searchParams.get('awinmid'), store.merchantId);
      assert.equal(awinUrl.searchParams.get('awinaffid'), AWIN_PUBLISHER_ID);
      assert.ok(
        awinUrl.searchParams.get('ued').startsWith(`https://www.g2a.com/${store.localePath}/search?query=`),
        `${item.id} (${store.code})`,
      );
    }
    assert.equal(g2aDeAwinUrl(item.g2aDeQuery), g2aAwinUrl(item.g2aDeQuery, 'de'));
  }

  for (const cat of digitalCategories) {
    assert.ok(digitalProducts.some(p => p.category === cat.id), `category ${cat.id} has items`);
  }
});

test('digital store and store hub render unified Store navigation and localized G2A UK, DE, ES, and PL Awin links', () => {
  const enHtml = renderDigitalStorePage('https://wowcosmos.com', 'en');
  assert.match(enHtml, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/store\/digital\/">/);
  assert.match(enHtml, /awinmid=15562&amp;awinaffid=3173066/);
  assert.match(enHtml, /View on G2A UK/);
  assert.match(enHtml, /id="digital-g2a-store"/);
  assert.match(enHtml, /value="uk" selected/);
  assert.match(enHtml, /value="de"/);
  assert.match(enHtml, /value="es"/);
  assert.match(enHtml, /value="pl"/);
  assert.equal(
    [...enHtml.matchAll(/data-digital-amazon-link/g)].length,
    digitalProducts.filter(p => p.amazonQuery).length,
  );
  assert.match(enHtml, /https:\/\/www\.amazon\.com\/s\?k=[^"]+tag=wowcosmos-20/);

  const deHtml = renderDigitalStorePage('https://wowcosmos.com', 'de');
  assert.match(deHtml, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/de\/store\/digital\/">/);
  assert.match(deHtml, /<meta property="og:image" content="https:\/\/wowcosmos\.com\/social\/digital-store\.png">/);
  assert.match(deHtml, /<meta name="keywords" content="/);
  assert.match(deHtml, /"@type":"BreadcrumbList"/);
  assert.match(deHtml, /awinmid=12798&amp;awinaffid=3173066/);
  assert.match(deHtml, /Auf G2A\.de ansehen/);
  assert.match(deHtml, /value="de" selected/);
  assert.match(deHtml, /href="\/de\/library\/"/);
  assert.match(deHtml, /href="\/de\/store\/"/);
  assert.doesNotMatch(deHtml, /href="\/de\/store\/library\/"/);
  assert.doesNotMatch(deHtml, /href="\/de\/store\/merchandise\/"/);
  const deNav = deHtml.match(/<ul id="site-nav-menu"[\s\S]*?<\/ul>/)?.[0] || '';
  assert.doesNotMatch(deNav, /\/store\/digital\//);
  assert.doesNotMatch(deNav, /\/merchandise\//);
  assert.equal([...deHtml.matchAll(/data-digital-card/g)].length, digitalProducts.length);
  assert.doesNotMatch(deHtml, /—/);

  const esHtml = renderDigitalStorePage('https://wowcosmos.com', 'es');
  assert.match(esHtml, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/es\/store\/digital\/">/);
  assert.match(esHtml, /awinmid=10814&amp;awinaffid=3173066/);
  assert.match(esHtml, /Ver en G2A ES/);
  assert.match(esHtml, /value="es" selected/);

  const hubHtml = renderStoreHubPage('https://wowcosmos.com', 'en');
  assert.match(hubHtml, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/store\/">/);
  assert.match(hubHtml, /<meta property="og:image" content="https:\/\/wowcosmos\.com\/social\/store\.png">/);
  assert.match(hubHtml, /<meta name="keywords" content="/);
  assert.match(hubHtml, /"@type":"BreadcrumbList"/);
  assert.match(hubHtml, /awinmid=15562&amp;awinaffid=3173066/);
  assert.equal(
    [...hubHtml.matchAll(/data-digital-amazon-link/g)].length,
    digitalProducts.filter(p => p.amazonQuery).length,
  );
  assert.match(hubHtml, /href="\/library\/"/);
  assert.match(hubHtml, /href="\/merchandise\/"/);
  assert.doesNotMatch(hubHtml, /href="\/store\/library\/"/);
  assert.doesNotMatch(hubHtml, /href="\/store\/merchandise\/"/);
  assert.match(hubHtml, /href="\/store\/digital\/"/);
  assert.match(hubHtml, /data-store-amazon-cta/);
  assert.match(hubHtml, /data-store-audible-cta/);
  assert.match(hubHtml, /fetchpriority="high"/);
  assert.match(hubHtml, /id="store-search"/);
  assert.match(hubHtml, /id="store-sort"/);
  assert.match(hubHtml, /id="store-region"/);
  assert.equal(
    [...hubHtml.matchAll(/data-store-card/g)].length,
    libraryBooks.length + merchandise.length + digitalProducts.length,
  );
  assert.doesNotMatch(hubHtml, /—/);
});

test('digital product links start with their visible monogram and badge in reading order', () => {
  const html = renderDigitalStorePage('https://wowcosmos.com', 'de');
  const links = [...html.matchAll(/<a class="digital-card-media"[^>]* aria-label="([^"]+)">([\s\S]*?)<\/a>/g)];
  assert.equal(links.length, digitalProducts.length);
  let badged = 0;
  for (const [, label, body] of links) {
    const monogram = body.match(/<span class="digital-media-monogram"[^>]*>([^<]+)<\/span>/)?.[1];
    const badge = body.match(/<span class="digital-media-badge">([^<]+)<\/span>/)?.[1];
    assert.ok(monogram, label);
    const visibleText = badge ? `${monogram} ${badge}` : monogram;
    assert.ok(label.startsWith(visibleText + ' '), label);
    if (badge) badged++;
  }
  assert.ok(badged > 0);
});
