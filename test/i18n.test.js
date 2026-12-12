import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  DEFAULT_LOCALE,
  LOCALES,
  NON_DEFAULT_LOCALES,
  getPolicyTranslation,
  languagePagePath,
  loadAllLocales,
  localeFromPath,
  localeMeta,
  localeStrings,
  localizePath,
  stripLocalePrefix,
  t,
  tr,
} from '../src/i18n.js';
import { atlasRoute, atlasUrl } from '../src/atlas-url.js';
import { amazonListing, amazonStoreLink, bookPath } from '../src/library-paths.js';
import { booksById } from '../scripts/library-catalog.js';
import { renderLibraryPage } from '../scripts/library-pages.js';
import { renderHomePage } from '../scripts/home-page.js';
import { renderSiteHeader } from '../scripts/site-nav.js';
import { renderDigitalStorePage, renderStoreHubPage } from '../scripts/digital-store-page.js';
import { merchandise, renderMerchandisePage } from '../scripts/merchandise-page.js';
import { renderNotFoundPage } from '../scripts/not-found-page.js';
import { renderCommunityPage } from '../scripts/community-page.js';
import { renderAddonPage } from '../scripts/addon-page.js';
import { renderPolicyPage } from '../scripts/policy-pages.js';
import { productionOrigin, renderSocialPage } from '../scripts/social-pages.js';
import { renderVideosPage } from '../scripts/videos-page.js';
import { audioTours } from '../src/audio-tours-data.js';
import { communityCreators, communitySites, interactiveMaps } from '../src/community-data.js';
import { digitalCategories, digitalProducts } from '../src/digital-store-data.js';
import { loreVideos } from '../src/lore-videos.js';
import { socialDestination, socialEntries } from '../src/social-catalog.js';
import { locationMetaDescription } from '../src/location-lore.js';
import { placeLore } from '../src/place-lore.js';

await loadAllLocales(['core', 'lore', 'catalogue', 'videos', 'community', 'audio', 'instances']);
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

test('language changes preserve public filters, invitations, model choices and section anchors', () => {
  const cases = [
    ['/gallery/', '/fr/gallery/?q=arthas&type=map&utm_source=nav', '/de/gallery/?q=arthas&type=map'],
    ['/library/', '/it/library?group=author&shelf=Christie+Golden#bookshelves', '/de/library/?group=author&shelf=Christie+Golden#bookshelves'],
    ['/library', '/fr/library?group=era&shelf=War+of+the+Ancients', '/de/library/?group=era&shelf=War+of+the+Ancients'],
    ['/videos/', '/videos/?creator=nobbel87&group=creator', '/de/videos/?creator=nobbel87&group=creator'],
    ['/videos/2gzICQiAVmY/', '/fr/videos/2gzICQiAVmY/?t=4431&utm_source=nav', '/de/videos/2gzICQiAVmY/?t=4431'],
    ['/videos/2gzICQiAVmY/', '/fr/videos/2gzICQiAVmY/?t=invalid', '/de/videos/2gzICQiAVmY/'],
    ['/models/', '/fr/models/the-lich-king/?variant=2&compare=frostmourne', '/de/models/the-lich-king/?variant=2&compare=frostmourne'],
    ['/boss-quiz/party/', '/boss-quiz/party/?code=ABCDE&token=private&playerId=123', '/de/boss-quiz/party/?code=ABCDE'],
    ['/boss-quiz/party/', '/boss-quiz/party/?code=unexpected-long-token', '/de/boss-quiz/party/'],
    ['/boss-quiz/', '/boss-quiz/?variant=battle-pet&challenge=xyz', '/de/boss-quiz/?variant=battle-pet&challenge=xyz'],
    ['/wowguesser/', '/wowguesser/?challenge=xyz&code=ABCDE', '/de/wowguesser/?challenge=xyz'],
    ['/privacy/', '/es/privacy/#analytics', '/de/privacy/#analytics'],
    ['/quests/', '/fr/quests/?q=Defias&edition=classic&type=chain&zone=westfall&token=skip#chains',
      '/de/quests/?q=Defias&edition=classic&type=chain&zone=westfall#chains'],
    ['/', '/fr/not-found/?q=foo', '/de/'],
  ];
  for (const [base, source, expected] of cases) {
    assert.equal(languagePagePath(base, 'de', new URL(source, productionOrigin)), expected, source);
  }
});

test('the shared header shows the language switcher only when the page has translations', () => {
  const englishOnlyHeader = renderSiteHeader({ page: 'WoW Guides', basePath: '/guides/', localized: false });
  assert.doesNotMatch(englishOnlyHeader, /data-lang-switcher/);

  const localizedHeader = renderSiteHeader({ page: 'Videos', basePath: '/videos/', locale: 'fr' });
  assert.match(localizedHeader, /href="\/de\/videos\/"[^>]+data-locale-link="de"/);
});

test('atlas, addon and directory links reach the intended page in every language', () => {
  for (const locale of LOCALES) {
    const atlas = renderSocialPage(template, undefined, productionOrigin, locale);
    const play = localizePath('/wowguesser/', locale);
    assert.equal(atlas.split(`href="${play}"`).length - 1, 2, 'atlas footer and More menu');
    const addon = renderAddonPage(productionOrigin, locale);
    assert.ok(addon.includes(`class="addon-btn addon-btn--secondary" href="${localizePath('/boss-quiz/', locale)}"`));
    const community = renderCommunityPage(productionOrigin, locale);
    const path = localizePath('/atlas/', locale);
    assert.ok(community.includes(`class="card-link" href="${path}"`));
    const footer = community.split('<footer class="site-footer">')[1];
    assert.ok(footer.includes(`href="${path}"`));
    assert.ok(footer.includes('href="/faq/" lang="en" hreflang="en"'));
    assert.ok(footer.includes('href="/guides/" lang="en" hreflang="en"'));
    assert.ok(footer.includes('href="/guides/field-guide/" lang="en" hreflang="en"'));
    assert.ok(footer.includes(`href="${localizePath('/quests/', locale)}"`));
    assert.doesNotMatch(footer, /href="\/quest-chains\/"/);
    for (const englishPath of ['/items/', '/trivia/', '/news/']) {
      assert.ok(footer.includes(`href="${englishPath}" lang="en" hreflang="en"`));
    }
    assert.ok(footer.includes(`href="${localizePath('/midnight/', locale)}"`));
    assert.ok(footer.includes(`href="${localizePath('/atlas/?sv=ek-stormwind-gates#retail/world', locale)}"`));
    assert.ok(footer.includes(`href="${localizePath('/tours/arthas-menethil/', locale)}"`));
    assert.ok(footer.includes(`href="${localizePath('/privacy/', locale)}#analytics"`));

    for (const [destination, hash] of [
      ['/midnight/quelthalas/eversong-woods/silvermoon-city/', '#retail/quelthalas/eversong-woods/silvermoon-city'],
      ['/atlas/retail/icecrown-citadel/', '#retail/icecrown-citadel'],
      ['/classic/eastern-kingdoms/elwynn-forest/stormwind-city/', '#classic/eastern-kingdoms/elwynn-forest/stormwind-city'],
      ['/forever/zephras-isle/', '#zephras-isle'],
    ]) {
      const href = localizePath(destination, locale);
      assert.ok(footer.includes(`href="${href}"`));
      assert.equal(atlasRoute(href, '', null), hash);
    }
  }
});

test('atlasUrl and atlasRoute preserve and strip locale prefixes without breaking English', () => {
  assert.equal(atlasUrl('#classic/kalimdor', '', 'en'), '/classic/kalimdor/');
  assert.equal(atlasUrl('#classic/kalimdor', '', 'fr'), '/fr/classic/kalimdor/');
  assert.equal(atlasUrl('#classic/kalimdor', '', 'de'), '/de/classic/kalimdor/');
  assert.equal(atlasRoute('/fr/classic/kalimdor/', '', null), '#classic/kalimdor');
  assert.equal(atlasRoute('/it/classic/eastern-kingdoms/', '', null), '#classic/eastern-kingdoms');
});

test('a second request for an in-flight bundle waits for the translated text', async () => {
  const fresh = await import('../src/i18n.js?concurrent-bundles');
  const first = fresh.loadLocale('fr', ['core']);
  await fresh.loadLocale('fr', ['core']);
  assert.notEqual(fresh.t('home.title', undefined, 'fr'), 'home.title');
  await first;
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
    assert.ok(atlasHtml.includes(`href="/${locale}/addon/"`), `${locale} atlas localizes /addon/ link`);
    assert.ok(atlasHtml.includes(`href="/${locale}/models/"`), `${locale} atlas localizes /models/ link`);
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

test('home, store, digital store, merchandise UI, and 404 templates and strings are localized in fr/es/de/it', () => {
  const requiredTemplates = [
    'home.title',
    'home.description',
    'home.keywords',
    'home.imageAlt',
    'store.title',
    'store.description',
    'store.keywords',
    'store.imageAlt',
    'digital.title',
    'digital.description',
    'digital.keywords',
    'digital.imageAlt',
    'merch.keywords',
    'merch.imageAlt',
    'videos.keywords',
    'videos.imageAlt',
    'community.keywords',
    'community.imageAlt',
    'library.keywords',
    'tours.keywords',
    'policy.keywords',
    'site.title.notFound',
    'site.description.notFound',
  ];

  const keyHomepageStrings = [
    'Interactive Warcraft Observatory',
    'Choose Your',
    'World',
    'Open Atlas',
    'Cinematic Mode & Audio Tours',
    'Relive Every Expansion & Legendary Saga',
    'Sit Back as Azeroth Tells Its Own Story',
    'More Than a Map. A Living Observatory.',
    'Hunt 8 Hidden Starships & Earn 57 Achievements',
    'The Complete Warcraft Companion',
    'Ready to Chart the Cosmos?',
    'Step Into the WoWCosmos Observatory',
    'Open Interactive Atlas',
    'Pause motion',
    'Resume motion',
    'Take audio tour',
    'Audio tours',
    'Audio tours for this place',
  ];

  const enHomeHtml = renderHomePage(productionOrigin, 'en');
  const enStoreHtml = renderStoreHubPage(productionOrigin, 'en');
  const enDigitalHtml = renderDigitalStorePage(productionOrigin, 'en');

  for (const locale of NON_DEFAULT_LOCALES) {
    for (const key of requiredTemplates) {
      assert.notEqual(t(key, undefined, locale), key, `${locale} defines template ${key}`);
    }
    for (const phrase of keyHomepageStrings) {
      assert.notEqual(tr(phrase, locale), phrase, `${locale} translates homepage string "${phrase}"`);
    }

    const homeHtml = renderHomePage(productionOrigin, locale);
    assert.match(homeHtml, new RegExp(`<html lang="${locale}">`));
    assert.notEqual(homeHtml, enHomeHtml, `${locale} homepage differs from English`);
    assert.ok(!homeHtml.includes('>Interactive Warcraft Observatory<'), `${locale} homepage translates eyebrow`);
    assert.ok(!homeHtml.includes('Choose Your <span class="gold-word">World</span>'), `${locale} homepage translates H1`);
    assert.ok(!homeHtml.includes('>Ready to Chart the Cosmos?<'), `${locale} homepage translates closing kicker`);
    assert.doesNotMatch(homeHtml, /—/, `${locale} homepage avoids em-dash`);

    const storeHtml = renderStoreHubPage(productionOrigin, locale);
    assert.match(storeHtml, new RegExp(`<html lang="${locale}">`));
    assert.notEqual(storeHtml, enStoreHtml, `${locale} store hub differs from English`);
    assert.ok(!storeHtml.includes('>Shop by category<'), `${locale} store hub translates Shop by category`);
    assert.ok(!storeHtml.includes('>Filter Store<'), `${locale} store hub translates Filter Store`);
    assert.doesNotMatch(storeHtml, /—/, `${locale} store hub avoids em-dash`);

    const digitalHtml = renderDigitalStorePage(productionOrigin, locale);
    assert.match(digitalHtml, new RegExp(`<html lang="${locale}">`));
    assert.notEqual(digitalHtml, enDigitalHtml, `${locale} digital store differs from English`);
    assert.ok(!digitalHtml.includes('>Warcraft &amp; Battle.net digital store<'), `${locale} digital store translates H1`);
    assert.doesNotMatch(digitalHtml, /—/, `${locale} digital store avoids em-dash`);

    for (const cat of digitalCategories) {
      assert.notEqual(tr(cat.label, locale), cat.label, `${locale} translates digital category label ${cat.id}`);
      assert.notEqual(tr(cat.description, locale), cat.description, `${locale} translates digital category description ${cat.id}`);
    }
    for (const item of digitalProducts) {
      assert.notEqual(tr(item.description, locale), item.description, `${locale} translates digital product description ${item.id}`);
      if (item.badge) {
        assert.notEqual(tr(item.badge, locale), item.badge, `${locale} translates digital product badge ${item.badge}`);
      }
    }

    const merchHtml = renderMerchandisePage(productionOrigin, locale);
    assert.ok(!merchHtml.includes('>Official Blizzard Gear &amp; Partner Collectibles<'), `${locale} merchandise translates kicker`);
    assert.ok(!merchHtml.includes('>Search merchandise<'), `${locale} merchandise translates search label`);

    const notFoundHtml = renderNotFoundPage(productionOrigin, locale);
    assert.match(notFoundHtml, new RegExp(`<html lang="${locale}">`));
    assert.ok(!notFoundHtml.includes('>Lost in the Twisting Nether<'), `${locale} 404 translates H1`);
    assert.ok(!notFoundHtml.includes('>Emergency Escape Portals<'), `${locale} 404 translates portals heading`);
  }
});

test('Argus UI, Invasion Points, Instances filter, Cosmic Forces, Azeroth sky, and all 4,260 map descriptions localize in fr/es/de/it', async () => {
  const requiredUiPhrases = [
    'The Vindicaar',
    'The Vindicaar · Lightforged vessel',
    'Invasion Points',
    'Dungeons and raids',
    'All',
    'Off',
    'Gates of Valor',
    'The Deaths of Chromie',
    'Select a force or element to explore its connections.',
    'The Embrace',
    'Bring the moons together',
    'Return to Ashenvale',
    'Dungeon · 8 bosses',
    'Raid · 10 bosses',
    '3 floors',
  ];
  const loanwordOkKeys = ['Raids', 'Dungeons'];
  const entries = socialEntries();
  for (const locale of NON_DEFAULT_LOCALES) {
    const dict = localeStrings(locale);
    for (const key of loanwordOkKeys) {
      assert.ok(Object.hasOwn(dict, key), `${locale} defines key "${key}"`);
    }
    for (const phrase of requiredUiPhrases) {
      assert.notEqual(tr(phrase, locale), phrase, `${locale} translates "${phrase}"`);
    }
    const argusDesc = locationMetaDescription(socialDestination('#retail/era/legion/argus'), locale);
    assert.ok(!argusDesc.includes('Argus was home to the eredar'), `${locale} translates Argus description`);
    let untranslated = 0;
    for (const entry of entries) {
      if (locationMetaDescription(entry, locale) === entry.description) untranslated++;
    }
    assert.equal(untranslated, 0, `${locale} translates 100% of social/map meta descriptions (${entries.length})`);
  }

  // Verify instance placeLore preserves the letter 's' (regression for /s+/g typo).
  const bfd = placeLore('blackfathom-deeps');
  assert.ok(bfd.note.includes('Classic') || bfd.note.includes('s'), 'instance placeLore note preserves s characters');
  assert.doesNotMatch(bfd.note, /Cla ic/, 'instance placeLore note does not strip letter s');

  // Verify Argus Invasion Points sit cleanly below the dungeon/raid filter bar and lore drawer stays closed on clicks.
  const [atlasCss, instancesCss, appJs, celestialDetailJs] = await Promise.all([
    readFile(new URL('../src/atlas.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/instances.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/app.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/celestial-detail.js', import.meta.url), 'utf8'),
  ]);
  const filterTop = Number(/\.instances-filter\s*\{[^}]*top:\s*(\d+)px/.exec(instancesCss)?.[1]);
  const invasionTop = Number(/\.legion-invasions\s*\{[^}]*top:\s*(\d+)px/.exec(atlasCss)?.[1]);
  assert.ok(Number.isFinite(filterTop) && Number.isFinite(invasionTop), 'found desktop top offsets for instances-filter and legion-invasions');
  assert.ok(invasionTop >= filterTop + 34, `legion-invasions top (${invasionTop}px) sits cleanly below instances-filter (${filterTop}px)`);
  assert.ok(!appJs.includes('setPlaceLore(true, false)'), 'app.js does not auto-open top-right lore panel on world click');
  assert.ok(celestialDetailJs.includes('setLoreOpen(false)'), 'celestial-detail.js starts celestial lore panel closed');
});
