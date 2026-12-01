import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  DEFAULT_LOCALE,
  LOCALES,
  NON_DEFAULT_LOCALES,
  getPolicyTranslation,
  loadAllLocales,
  localeFromPath,
  localeMeta,
  localizePath,
  stripLocalePrefix,
  t,
  tr,
} from '../src/i18n.js';
import { atlasRoute, atlasUrl } from '../src/atlas-url.js';
import { amazonListing, amazonStoreLink, bookPath } from '../src/library-paths.js';
import { booksById } from '../scripts/library-catalog.js';
import { renderLibraryPage } from '../scripts/library-pages.js';
import { merchandise, renderMerchandisePage } from '../scripts/merchandise-page.js';
import { renderCommunityPage } from '../scripts/community-page.js';
import { renderPolicyPage } from '../scripts/policy-pages.js';
import { productionOrigin, renderSocialPage } from '../scripts/social-pages.js';
import { renderVideosPage } from '../scripts/videos-page.js';
import { audioTours } from '../src/audio-tours-data.js';
import { communityCreators, communitySites, interactiveMaps } from '../src/community-data.js';
import { loreVideos } from '../src/lore-videos.js';
import { socialDestination } from '../src/social-catalog.js';

await loadAllLocales(['core', 'lore', 'catalogue', 'videos', 'community', 'audio']);
const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('locale path helpers default to English unprefixed and prefix fr/es/de/it cleanly', () => {
  assert.equal(localeFromPath('/'), 'en');
  assert.equal(localeFromPath('/classic/kalimdor/'), 'en');
  assert.equal(localeFromPath('/fr/'), 'fr');
  assert.equal(localeFromPath('/es/classic/kalimdor/'), 'es');
  assert.equal(localeFromPath('/de/library/'), 'de');
  assert.equal(localeFromPath('/it/privacy/'), 'it');

  assert.equal(stripLocalePrefix('/fr/'), '/');
  assert.equal(stripLocalePrefix('/de/classic/kalimdor/'), '/classic/kalimdor/');
  assert.equal(stripLocalePrefix('/classic/kalimdor/'), '/classic/kalimdor/');

  assert.equal(localizePath('/', 'en'), '/');
  assert.equal(localizePath('/', 'fr'), '/fr/');
  assert.equal(localizePath('/library/', 'es'), '/es/library/');
  assert.equal(localizePath('/fr/library/', 'de'), '/de/library/');
});

test('atlasUrl and atlasRoute preserve and strip locale prefixes without breaking English', () => {
  assert.equal(atlasUrl('#classic/kalimdor', '', 'en'), '/classic/kalimdor/');
  assert.equal(atlasUrl('#classic/kalimdor', '', 'fr'), '/fr/classic/kalimdor/');
  assert.equal(atlasUrl('#classic/kalimdor', '', 'de'), '/de/classic/kalimdor/');
  assert.equal(atlasRoute('/fr/classic/kalimdor/', '', null), '#classic/kalimdor');
  assert.equal(atlasRoute('/it/classic/eastern-kingdoms/', '', null), '#classic/eastern-kingdoms');
});

test('all four non-English locales load core, lore, catalogue, and policy translations', () => {
  for (const locale of NON_DEFAULT_LOCALES) {
    assert.notEqual(tr('Eastern Kingdoms', locale), 'Eastern Kingdoms', `${locale} translates Eastern Kingdoms`);
    assert.notEqual(tr('Outland', locale), 'Outland', `${locale} translates Outland`);
    assert.notEqual(tr('Library', locale), 'Library', `${locale} translates Library`);
    assert.notEqual(t('site.title.home', undefined, locale), 'site.title.home', `${locale} has home title template`);
    assert.ok(t('library.book.languageNotice', { store: localeMeta(locale).amazonName }, locale).includes(localeMeta(locale).amazonName));
    const terms = getPolicyTranslation(locale, 'terms');
    const privacy = getPolicyTranslation(locale, 'privacy');
    assert.ok(terms?.title && terms?.content, `${locale} has translated Terms`);
    assert.ok(privacy?.title && privacy?.content?.includes('id="analytics-opt-out"'), `${locale} has translated Privacy with opt-out`);
  }
});

test('atlas pages emit localized lang, canonical, hreflang alternates, og:locale, and language switcher', () => {
  const entry = socialDestination('#classic/eastern-kingdoms');
  for (const locale of LOCALES) {
    const html = renderSocialPage(template, entry, productionOrigin, locale);
    const expectedCanonical = new URL(localizePath('/classic/eastern-kingdoms/', locale), productionOrigin).href;
    assert.match(html, new RegExp(`<html lang="${locale}">`));
    assert.ok(html.includes(`<link rel="canonical" href="${expectedCanonical}">`));
    assert.ok(html.includes(`hreflang="x-default" href="https://wowcosmos.com/classic/eastern-kingdoms/"`));
    assert.ok(html.includes(`<meta property="og:locale" content="${localeMeta(locale).ogLocale}">`));
    assert.ok(html.includes('data-lang-switcher'));
    for (const alt of LOCALES) {
      assert.ok(html.includes(`hreflang="${alt}"`));
    }
  }
  const frHtml = renderSocialPage(template, entry, productionOrigin, 'fr');
  assert.ok(frHtml.includes('Royaumes de l'));
  const deHtml = renderSocialPage(template, entry, productionOrigin, 'de');
  assert.ok(deHtml.includes('Östliche Königreiche'));
});

test('library book pages use Amazon Global Earning links and show edition language + warning notice on non-English pages', () => {
  const book = booksById.get('chronicle-volume-1');
  assert.ok(book);

  const enListing = amazonListing(book, 'en');
  assert.ok(enListing.url.includes('www.amazon.com'));
  assert.ok(enListing.url.includes('tag=wowcosmos-20'));
  const enPage = renderLibraryPage(productionOrigin, book, undefined, 'en');
  assert.match(enPage, /<html lang="en">/);
  assert.ok(enPage.includes('Edition language'));
  assert.doesNotMatch(enPage, /class="book-language-notice"/);

  for (const locale of NON_DEFAULT_LOCALES) {
    const listing = amazonListing(book, locale);
    const meta = localeMeta(locale);
    assert.ok(listing.url.includes('www.amazon.com'), `${locale} book links to Amazon Global Earning host`);
    assert.ok(listing.url.includes('tag=wowcosmos-20'), `${locale} book includes wowcosmos-20 tag`);
    const page = renderLibraryPage(productionOrigin, book, undefined, locale);
    assert.match(page, new RegExp(`<html lang="${locale}">`));
    assert.ok(page.includes(`rel="canonical" href="${new URL(bookPath(book.id, locale), productionOrigin).href}"`));
    assert.ok(page.includes('class="book-language-notice"'), `${locale} book page shows language notice`);
    assert.ok(page.includes(meta.amazonName), `${locale} book page mentions ${meta.amazonName}`);
    assert.ok(page.includes('data-lang-switcher'), `${locale} book page includes language switcher`);
  }
});

test('merchandise and policy pages localize URLs, Amazon links, hreflang tags, and language switcher', () => {
  for (const locale of LOCALES) {
    const merch = renderMerchandisePage(productionOrigin, locale);
    assert.match(merch, new RegExp(`<html lang="${locale}">`));
    assert.ok(merch.includes('www.amazon.com'));
    assert.ok(merch.includes('tag=wowcosmos-20'));
    assert.ok(merch.includes('hreflang="x-default"'));
    assert.ok(merch.includes('data-lang-switcher'));

    const terms = renderPolicyPage('/terms/', productionOrigin, locale);
    const privacy = renderPolicyPage('/privacy/', productionOrigin, locale);
    assert.match(terms, new RegExp(`<html lang="${locale}">`));
    assert.match(privacy, new RegExp(`<html lang="${locale}">`));
    assert.ok(privacy.includes('id="analytics-opt-out"'));
    assert.ok(terms.includes('data-lang-switcher'));
  }

  const esMerchLink = amazonStoreLink(undefined, 'World of Warcraft Funko', 'es');
  assert.ok(esMerchLink.url.startsWith('https://www.amazon.com/s?'));
  assert.ok(esMerchLink.url.includes('tag=wowcosmos-20'));
  assert.equal(DEFAULT_LOCALE, 'en');
});

test('videos, community, merchandise items, audio tours, and atlas nav links are localized in fr/es/de/it', () => {
  const entry = socialDestination('#classic/eastern-kingdoms');
  for (const locale of NON_DEFAULT_LOCALES) {
    const atlasHtml = renderSocialPage(template, entry, productionOrigin, locale);
    assert.ok(atlasHtml.includes(`href="/${locale}/videos/"`), `${locale} atlas localizes /videos/ link`);
    assert.ok(atlasHtml.includes(`href="/${locale}/merchandise/"`), `${locale} atlas localizes /merchandise/ link`);
    assert.ok(atlasHtml.includes(`href="/${locale}/community/"`), `${locale} atlas localizes /community/ link`);

    const videosHtml = renderVideosPage(productionOrigin, locale);
    assert.match(videosHtml, new RegExp(`<html lang="${locale}">`));
    assert.ok(videosHtml.includes(`href="/${locale}/library/"`), `${locale} videos page localizes /library/ link`);
    assert.ok(videosHtml.includes(`href="/${locale}/community/?role=lore"`), `${locale} videos page localizes /community/ link`);
    assert.ok(!videosHtml.includes('>Curated Lore Video Library<'), `${locale} videos page translates hero kicker`);
    for (const video of loreVideos) {
      assert.notEqual(tr(video.summary, locale), video.summary, `${locale} translates video summary for ${video.id}`);
    }

    const communityHtml = renderCommunityPage(productionOrigin, locale);
    assert.match(communityHtml, new RegExp(`<html lang="${locale}">`));
    assert.ok(communityHtml.includes(`href="/${locale}/videos/"`), `${locale} community page localizes /videos/ link`);
    assert.ok(!communityHtml.includes('>Azeroth Community Directory<'), `${locale} community page translates hero kicker`);
    for (const creator of communityCreators) {
      assert.notEqual(tr(creator.bio, locale), creator.bio, `${locale} translates creator bio for ${creator.id}`);
    }
    for (const site of communitySites) {
      assert.notEqual(tr(site.tagline, locale), site.tagline, `${locale} translates site tagline for ${site.id}`);
    }
    for (const map of interactiveMaps) {
      assert.notEqual(tr(map.description, locale), map.description, `${locale} translates map description for ${map.id}`);
    }

    for (const item of merchandise) {
      assert.notEqual(tr(item.description, locale), item.description, `${locale} translates merchandise description for ${item.id}`);
    }

    for (const tour of audioTours) {
      assert.notEqual(tr(tour.summary, locale), tour.summary, `${locale} translates audio tour summary for ${tour.id}`);
      assert.notEqual(tr(tour.title, locale), tour.title, `${locale} translates audio tour title for ${tour.id}`);
    }
  }
});
