import { DEFAULT_LOCALE, localeMeta, localizePath, t } from './i18n.js';

export const atlasRootPath = '/atlas/';
export const expansionsPath = '/expansions/';
export const faqPath = '/faq/';
export const dataAtlasPath = '/data/';
export const questHelpPath = '/quests/';
export const questChainsPath = '/quest-chains/';
export const defiasChainPath = editionId => `${questHelpPath}chains/defias-brotherhood/${editionId}/`;
export const guidesPath = '/guides/';
export const talentsPath = '/talents/';
export const classesPath = '/classes/';
export const classPath = id => classesPath + id + '/';
export const guideClassAnchor = (id, edition) => 'guide-class-' + edition + '-' + id;
export const wowAchievementsPath = '/wow-achievements/';
export const fieldGuidePath = `${guidesPath}field-guide/`;
export const itemsPath = '/items/';
export const itemComparePath = `${itemsPath}compare/`;
export const itemLootPath = `${itemsPath}loot/`;
export const itemBrowsePath = `${itemsPath}browse/`;
export const itemBrowsePageSize = 120;
export const itemBrowsePagePath = position => position < itemBrowsePageSize
  ? itemBrowsePath : `${itemBrowsePath}${Math.floor(position / itemBrowsePageSize) + 1}/`;
export const itemRecordRoot = `${itemsPath}id/`;
export const itemRecordPath = id => `${itemRecordRoot}${id}/`;
export const newsPath = '/news/';
export const searchPath = '/search/';
export const triviaPath = '/trivia/';
export const playPath = '/wowguesser/';
export const bossQuizPath = '/boss-quiz/';
export const bossQuizPartyPath = '/boss-quiz/party/';
export const shipHuntPath = '/atlas/?hunt=1#retail/worlds';
export const spacePath = '/space/';
export const addonPath = '/addon/';
export const toursPath = '/tours/';
export const modelsPath = '/models/';
export const modelsEmbedPath = '/models/embed/';
export const modelsEmbedDocsPath = '/models/embed-docs/';
export const libraryPath = '/library/';
export const videosPath = '/videos/';
export const galleryPath = '/gallery/';
export const merchandisePath = '/merchandise/';
export const communityPath = '/community/';
export const storePath = '/store/';
export const storeLibraryPath = '/store/library/';
export const storeMerchandisePath = '/store/merchandise/';
export const storeDigitalPath = '/store/digital/';
export const tourPath = (id, locale = DEFAULT_LOCALE) => localizePath(`${toursPath}${id}/`, locale);
export const bookPath = (id, locale = DEFAULT_LOCALE) => localizePath(`${libraryPath}${id}/`, locale);
export const videoWatchPath = (id, locale = DEFAULT_LOCALE) => localizePath(`${videosPath}${id}/`, locale);

export function modelAtlasPath(dossier, locale = DEFAULT_LOCALE, fallbackRoute = '') {
  const path = dossier?.atlasPath || `${atlasRootPath}${dossier?.atlas || fallbackRoute}`;
  return localizePath(path, locale);
}

export const AWIN_PUBLISHER_ID = '3173066';
export const AWIN_MERCHANTS = {
  g2aUk: '15562',
  g2aDe: '12798',
  g2aEs: '10814',
  g2aPl: '15563',
};

export const G2A_STORES = {
  uk: {
    code: 'uk',
    merchantId: AWIN_MERCHANTS.g2aUk,
    localePath: 'en-gb',
    label: 'G2A UK (United Kingdom)',
    shortLabel: 'G2A UK',
    ctaLabel: 'View on G2A UK',
  },
  de: {
    code: 'de',
    merchantId: AWIN_MERCHANTS.g2aDe,
    localePath: 'de-de',
    label: 'G2A Deutschland (DE)',
    shortLabel: 'G2A DE',
    ctaLabel: 'Auf G2A.de ansehen',
  },
  es: {
    code: 'es',
    merchantId: AWIN_MERCHANTS.g2aEs,
    localePath: 'es-es',
    label: 'G2A España (ES)',
    shortLabel: 'G2A ES',
    ctaLabel: 'Ver en G2A ES',
  },
  pl: {
    code: 'pl',
    merchantId: AWIN_MERCHANTS.g2aPl,
    localePath: 'pl-pl',
    label: 'G2A Polska (PL)',
    shortLabel: 'G2A PL',
    ctaLabel: 'Zobacz na G2A PL',
  },
};

export function g2aStoreForLocale(locale = DEFAULT_LOCALE) {
  if (locale === 'de') return 'de';
  if (locale === 'es') return 'es';
  if (locale === 'pl') return 'pl';
  return 'uk';
}

export function g2aStoreForRegion(regionCode = 'uk') {
  if (regionCode === 'de' || regionCode === 'es' || regionCode === 'pl') return regionCode;
  return 'uk';
}

export function g2aCtaLabel(storeCode = 'uk', locale = DEFAULT_LOCALE) {
  const store = G2A_STORES[storeCode] || G2A_STORES.uk;
  if (locale === 'de') {
    return store.code === 'de' ? 'Auf G2A.de ansehen' : `Auf ${store.shortLabel} ansehen`;
  }
  if (locale === 'es') {
    return store.code === 'es' ? 'Ver en G2A ES' : `Ver en ${store.shortLabel}`;
  }
  if (locale === 'pl') {
    return store.code === 'pl' ? 'Zobacz na G2A PL' : `Zobacz na ${store.shortLabel}`;
  }
  return `View on ${store.shortLabel}`;
}

export function awinDeepLink(merchantId, destinationUrl) {
  const url = new URL('https://www.awin1.com/cread.php');
  url.searchParams.set('awinmid', String(merchantId));
  url.searchParams.set('awinaffid', AWIN_PUBLISHER_ID);
  url.searchParams.set('ued', destinationUrl);
  return url.href;
}

export function g2aAwinUrl(query, storeCode = 'uk') {
  const store = G2A_STORES[storeCode] || G2A_STORES.uk;
  const dest = new URL(`https://www.g2a.com/${store.localePath}/search`);
  dest.searchParams.set('query', query);
  return awinDeepLink(store.merchantId, dest.href);
}

export function g2aDeAwinUrl(query) {
  return g2aAwinUrl(query, 'de');
}

export const STORE_REGIONS = {
  uk: { code: 'uk', label: 'United Kingdom (UK)', amazonHost: 'www.amazon.co.uk', amazonName: 'Amazon UK', gearHost: 'gear.blizzard.com', gearName: 'Blizzard Gear Store' },
  us: { code: 'us', label: 'United States (US)', amazonHost: 'www.amazon.com', amazonName: 'Amazon.com', gearHost: 'gear.blizzard.com', gearName: 'Blizzard Gear Store (US)' },
  ca: { code: 'ca', label: 'Canada (CA)', amazonHost: 'www.amazon.ca', amazonName: 'Amazon.ca', gearHost: 'gear.blizzard.com', gearName: 'Blizzard Gear Store' },
  fr: { code: 'fr', label: 'France (FR)', amazonHost: 'www.amazon.fr', amazonName: 'Amazon.fr', gearHost: 'eu.gear.blizzard.com', gearName: 'Blizzard Gear EU' },
  de: { code: 'de', label: 'Germany (DE)', amazonHost: 'www.amazon.de', amazonName: 'Amazon.de', gearHost: 'eu.gear.blizzard.com', gearName: 'Blizzard Gear EU' },
  es: { code: 'es', label: 'Spain (ES)', amazonHost: 'www.amazon.es', amazonName: 'Amazon.es', gearHost: 'eu.gear.blizzard.com', gearName: 'Blizzard Gear EU' },
  pl: { code: 'pl', label: 'Poland (PL)', amazonHost: 'www.amazon.pl', amazonName: 'Amazon.pl', gearHost: 'eu.gear.blizzard.com', gearName: 'Blizzard Gear EU' },
  it: { code: 'it', label: 'Italy (IT)', amazonHost: 'www.amazon.it', amazonName: 'Amazon.it', gearHost: 'eu.gear.blizzard.com', gearName: 'Blizzard Gear EU' },
};

export function regionForLocale(locale = DEFAULT_LOCALE) {
  if (locale === 'fr' || locale === 'de' || locale === 'es' || locale === 'it') return locale;
  return 'uk';
}

export function gearStoreLink(item, regionCode = 'uk') {
  if (!item?.gearHandle) return undefined;
  const region = STORE_REGIONS[regionCode] || STORE_REGIONS.uk;
  const wantsEu = region.gearHost === 'eu.gear.blizzard.com';
  const useEu = wantsEu ? item.euGearAvailable !== false : !item.usGearAvailable && item.euGearAvailable;
  const host = useEu ? 'eu.gear.blizzard.com' : 'gear.blizzard.com';
  const label = useEu ? 'Blizzard Gear EU' : 'Blizzard Gear Store';
  return {
    url: `https://${host}/products/${item.gearHandle}`,
    label,
    host,
  };
}

function resolveTemplate(key, fallback, vars, locale) {
  const result = locale && locale !== DEFAULT_LOCALE ? t(key, vars, locale) : key;
  if (result !== key) return result;
  return fallback.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => (
    Object.hasOwn(vars, name) && vars[name] != null ? String(vars[name]) : match
  ));
}

export const AMAZON_ASSOCIATE_TAG = 'wowcosmos-20';
export const AMAZON_GLOBAL_HOST = 'www.amazon.com';
export const AMAZON_STORE_NAME = 'Amazon';
export const AUDIBLE_TRIAL_URL = `https://${AMAZON_GLOBAL_HOST}/hz/audible/mlp/membership/premiumplus?tag=${AMAZON_ASSOCIATE_TAG}`;

export function amazonStoreLink(amazonUrl, query, locale = DEFAULT_LOCALE) {
  if (amazonUrl) {
    const url = new URL(amazonUrl);
    url.hostname = AMAZON_GLOBAL_HOST;
    url.searchParams.set('tag', AMAZON_ASSOCIATE_TAG);
    const label = !locale || locale === DEFAULT_LOCALE
      ? `View on ${AMAZON_STORE_NAME}`
      : resolveTemplate('amazon.view', 'View on {store}', { store: AMAZON_STORE_NAME }, locale);
    return { url: url.href, label };
  }
  if (!query) return undefined;
  const url = new URL(`https://${AMAZON_GLOBAL_HOST}/s`);
  url.searchParams.set('k', query);
  url.searchParams.set('tag', AMAZON_ASSOCIATE_TAG);
  const label = !locale || locale === DEFAULT_LOCALE
    ? `Find on ${AMAZON_STORE_NAME}`
    : resolveTemplate('amazon.find', 'Find on {store}', { store: AMAZON_STORE_NAME }, locale);
  return { url: url.href, label };
}

export function amazonListing(book, locale = DEFAULT_LOCALE) {
  const { amazonUrl, isbn13, isbn10 } = book.edition;
  return amazonStoreLink(amazonUrl, isbn13 || isbn10, locale);
}

const AUDIBLE_EXTRA_IDS = new Set([
  'crossroads-the-war-within-anthology',
  'folk-and-fairy-tales-of-azeroth',
  'the-voices-within',
  'warcraft-durotan',
  'warcraft-the-official-movie-novelization',
]);

export function audibleListing(book, locale = DEFAULT_LOCALE) {
  const { audibleUrl } = book.edition || {};
  const eligible = Boolean(audibleUrl) || book.category === 'Novel' || AUDIBLE_EXTRA_IDS.has(book.id);
  if (!eligible) return undefined;
  const label = !locale || locale === DEFAULT_LOCALE
    ? 'Listen on Audible'
    : resolveTemplate('audible.listen', 'Listen on Audible', {}, locale);
  if (audibleUrl) {
    const url = new URL(audibleUrl);
    url.hostname = AMAZON_GLOBAL_HOST;
    url.searchParams.set('tag', AMAZON_ASSOCIATE_TAG);
    return { url: url.href, label };
  }
  const hasWarcraft = /warcraft|azeroth/i.test(book.title);
  const query = hasWarcraft ? book.title : `${book.title} World of Warcraft`;
  const url = new URL(`https://${AMAZON_GLOBAL_HOST}/s`);
  url.searchParams.set('k', query);
  url.searchParams.set('i', 'audible');
  url.searchParams.set('tag', AMAZON_ASSOCIATE_TAG);
  return { url: url.href, label };
}
