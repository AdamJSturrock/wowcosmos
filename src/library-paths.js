import { DEFAULT_LOCALE, localeMeta, localizePath, t } from './i18n.js';

export const atlasRootPath = '/atlas/';
export const libraryPath = '/library/';
export const videosPath = '/videos/';
export const merchandisePath = '/merchandise/';
export const communityPath = '/community/';
export const bookPath = (id, locale = DEFAULT_LOCALE) => localizePath(`${libraryPath}${id}/`, locale);

export const STORE_REGIONS = {
  uk: { code: 'uk', label: 'United Kingdom (UK)', amazonHost: 'www.amazon.co.uk', amazonName: 'Amazon UK', gearHost: 'gear.blizzard.com', gearName: 'Blizzard Gear Store' },
  us: { code: 'us', label: 'United States (US)', amazonHost: 'www.amazon.com', amazonName: 'Amazon.com', gearHost: 'gear.blizzard.com', gearName: 'Blizzard Gear Store (US)' },
  ca: { code: 'ca', label: 'Canada (CA)', amazonHost: 'www.amazon.ca', amazonName: 'Amazon.ca', gearHost: 'gear.blizzard.com', gearName: 'Blizzard Gear Store' },
  fr: { code: 'fr', label: 'France (FR)', amazonHost: 'www.amazon.fr', amazonName: 'Amazon.fr', gearHost: 'eu.gear.blizzard.com', gearName: 'Blizzard Gear EU' },
  de: { code: 'de', label: 'Germany (DE)', amazonHost: 'www.amazon.de', amazonName: 'Amazon.de', gearHost: 'eu.gear.blizzard.com', gearName: 'Blizzard Gear EU' },
  es: { code: 'es', label: 'Spain (ES)', amazonHost: 'www.amazon.es', amazonName: 'Amazon.es', gearHost: 'eu.gear.blizzard.com', gearName: 'Blizzard Gear EU' },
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

export function amazonStoreLink(amazonUrl, query, locale = DEFAULT_LOCALE) {
  const { amazonHost, amazonName } = localeMeta(locale);
  if (!locale || locale === DEFAULT_LOCALE) {
    if (amazonUrl) return { url: amazonUrl, label: `View on ${amazonName}` };
    if (!query) return undefined;
    const url = new URL(`https://${amazonHost}/s`);
    url.searchParams.set('k', query);
    return { url: url.href, label: `Find on ${amazonName}` };
  }
  if (query) {
    const url = new URL(`https://${amazonHost}/s`);
    url.searchParams.set('k', query);
    return { url: url.href, label: resolveTemplate('amazon.find', 'Find on {store}', { store: amazonName }, locale) };
  }
  if (amazonUrl) {
    const url = new URL(amazonUrl);
    if (url.hostname === 'www.amazon.co.uk') url.hostname = amazonHost;
    return { url: url.href, label: resolveTemplate('amazon.view', 'View on {store}', { store: amazonName }, locale) };
  }
  return undefined;
}

export function amazonListing(book, locale = DEFAULT_LOCALE) {
  const { amazonUrl, isbn13, isbn10 } = book.edition;
  return amazonStoreLink(amazonUrl, isbn13 || isbn10, locale);
}
