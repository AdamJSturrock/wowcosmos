import { DEFAULT_LOCALE, localeMeta, localizePath, t } from './i18n.js';

export const libraryPath = '/library/';
export const videosPath = '/videos/';
export const merchandisePath = '/merchandise/';
export const communityPath = '/community/';
export const bookPath = (id, locale = DEFAULT_LOCALE) => localizePath(`${libraryPath}${id}/`, locale);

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
