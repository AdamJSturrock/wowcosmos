export const DEFAULT_LOCALE = 'en';
export const LOCALES = ['en', 'fr', 'es', 'de', 'it'];
export const NON_DEFAULT_LOCALES = ['fr', 'es', 'de', 'it'];

export const LOCALE_META = {
  en: {
    code: 'en',
    bcp47: 'en-GB',
    ogLocale: 'en_GB',
    name: 'English',
    nativeName: 'English',
    short: 'EN',
    amazonHost: 'www.amazon.co.uk',
    amazonName: 'Amazon UK',
  },
  fr: {
    code: 'fr',
    bcp47: 'fr-FR',
    ogLocale: 'fr_FR',
    name: 'French',
    nativeName: 'Français',
    short: 'FR',
    amazonHost: 'www.amazon.fr',
    amazonName: 'Amazon.fr',
  },
  es: {
    code: 'es',
    bcp47: 'es-ES',
    ogLocale: 'es_ES',
    name: 'Spanish',
    nativeName: 'Español',
    short: 'ES',
    amazonHost: 'www.amazon.es',
    amazonName: 'Amazon.es',
  },
  de: {
    code: 'de',
    bcp47: 'de-DE',
    ogLocale: 'de_DE',
    name: 'German',
    nativeName: 'Deutsch',
    short: 'DE',
    amazonHost: 'www.amazon.de',
    amazonName: 'Amazon.de',
  },
  it: {
    code: 'it',
    bcp47: 'it-IT',
    ogLocale: 'it_IT',
    name: 'Italian',
    nativeName: 'Italiano',
    short: 'IT',
    amazonHost: 'www.amazon.it',
    amazonName: 'Amazon.it',
  },
};

const localePattern = new RegExp(`^\\/(${NON_DEFAULT_LOCALES.join('|')})(?=\\/|$)`);

const dictionaries = new Map();
let activeLocale = DEFAULT_LOCALE;

export function isSupportedLocale(value) {
  return LOCALES.includes(value);
}

export function localeMeta(locale = activeLocale) {
  return LOCALE_META[locale] || LOCALE_META[DEFAULT_LOCALE];
}

export function localeFromPath(pathname = typeof location !== 'undefined' ? location.pathname : '/') {
  const match = localePattern.exec(pathname || '/');
  return match ? match[1] : DEFAULT_LOCALE;
}

export function stripLocalePrefix(pathname = '/') {
  const stripped = (pathname || '/').replace(localePattern, '');
  return stripped ? (stripped.startsWith('/') ? stripped : '/' + stripped) : '/';
}

export function localizePath(path = '/', locale = activeLocale) {
  const normalized = stripLocalePrefix(path || '/');
  if (!locale || locale === DEFAULT_LOCALE) return normalized;
  return normalized === '/' ? `/${locale}/` : `/${locale}${normalized}`;
}

// Public state that each page knows how to restore after a language change.
// Do not forward unrelated parameters, session credentials, or tracking data.
const languagePageParams = {
  '/quests/': ['q', 'edition', 'type', 'zone', 'availability', 'page'],
  '/search/': ['q', 'type', 'edition', 'sort'],
  '/library/': ['q', 'category', 'group', 'sort', 'shelf'],
  '/videos/': ['q', 'creator', 'topic', 'group'],
  '/gallery/': ['q', 'source', 'type'],
  '/tours/': ['q', 'category'],
  '/community/': ['tab', 'role', 'sort', 'q', 'category', 'siteSort', 'sq'],
  '/store/': ['q', 'dept', 'collection', 'retailer', 'subcat', 'sort'],
  '/boss-quiz/': ['variant', 'challenge'],
  '/boss-quiz/party/': ['code', 'party'],
  '/wowguesser/': ['challenge'],
  '/models/': ['model', 'boss', 'variant', 'tint', 'wield', 'bg', 'plinth', 'style', 'lighting',
    'camera', 'yaw', 'pitch', 'zoom', 'panX', 'panY', 'compare', 'cscale', 'chsrc', 'cvariant', 'ctint', 'cwield', 'splash'],
};

export function languagePagePath(basePath, locale, current) {
  const base = stripLocalePrefix(basePath).replace(/\/?$/, '/');
  const path = stripLocalePrefix(current.pathname).replace(/\/?$/, '/');
  // Model details use the same server-rendered header as the model index.
  const detail = base === '/models/' && /^\/models\/[a-z0-9-]+\/$/i.test(path);
  if (base !== path && !detail) return localizePath(base, locale);
  const query = new URLSearchParams();
  const source = new URLSearchParams(current.search);
  const videoWatch = /^\/videos\/[A-Za-z0-9_-]{11}\/$/.test(base);
  const archiveBrowse = /^\/archives\/(?:collections\/[a-z0-9-]+\/)?$/.test(base);
  const galleryBrowse = /^\/gallery\/page\/\d+\/$/.test(base);
  const supportedParams = videoWatch ? ['t']
    : archiveBrowse ? ['q', 'kind', 'origin', 'creator', 'sort', 'page']
      : languagePageParams[galleryBrowse ? '/gallery/' : base] || [];
  for (const key of supportedParams) {
    const value = source.get(key);
    if (!value) continue;
    if (base === '/boss-quiz/party/' && !/^[a-z0-9]{4,8}$/i.test(value)) continue;
    if (videoWatch && !/^\d{1,6}$/.test(value)) continue;
    query.set(key, value);
  }
  const hash = /^#[a-zA-Z][\w-]*$/.test(current.hash) ? current.hash : '';
  const search = query.toString();
  return localizePath(path, locale) + (search ? '?' + search : '') + hash;
}

export function syncLanguageSwitcher(switcher) {
  const links = [...switcher.querySelectorAll('[data-locale-link]')];
  if (!links.length) return;
  const base = links[0].pathname;
  const sync = () => {
    for (const link of links) link.href = languagePagePath(base, link.dataset.localeLink, location);
  };
  sync();
  // Filters and model selection update the URL with replaceState, without popstate.
  switcher.addEventListener('toggle', sync);
  switcher.addEventListener('click', sync, true);
  switcher.addEventListener('pointerdown', sync, true);
  switcher.addEventListener('contextmenu', sync, true);
  switcher.addEventListener('focusin', sync);
}

export function getLocale() {
  return activeLocale;
}

export function setLocale(locale) {
  activeLocale = isSupportedLocale(locale) ? locale : DEFAULT_LOCALE;
  return activeLocale;
}

export function registerLocaleData(locale, data) {
  if (!isSupportedLocale(locale) || !data) return;
  const existing = dictionaries.get(locale) || { strings: {}, templates: {}, policy: {} };
  if (data.strings) Object.assign(existing.strings, data.strings);
  if (data.templates) Object.assign(existing.templates, data.templates);
  if (data.policy) Object.assign(existing.policy, data.policy);
  dictionaries.set(locale, existing);
}

const localeBundles = new Map();

export async function loadLocale(locale, bundles = ['core', 'lore', 'instances']) {
  setLocale(locale);
  if (locale === DEFAULT_LOCALE) return;
  const requested = bundles.includes('lore') && !bundles.includes('instances')
    ? ['instances', ...bundles]
    : bundles;
  const tasks = [];
  for (const bundle of requested) {
    const key = `${locale}:${bundle}`;
    if (!localeBundles.has(key)) {
      const suffix = bundle === 'core' ? '' : `-${bundle}`;
      const ready = import(`./i18n/${locale}${suffix}.js`)
        .then(mod => registerLocaleData(locale, mod.default || mod))
        .catch(() => { localeBundles.delete(key); });
      localeBundles.set(key, ready);
    }
    tasks.push(localeBundles.get(key));
  }
  await Promise.all(tasks);
}

export async function loadAllLocales(bundles = ['core', 'lore', 'catalogue', 'videos', 'community', 'audio', 'instances']) {
  await Promise.all(NON_DEFAULT_LOCALES.map(locale => loadLocale(locale, bundles)));
  setLocale(DEFAULT_LOCALE);
}

function interpolate(template, vars) {
  if (!vars) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => (
    Object.hasOwn(vars, key) && vars[key] != null ? String(vars[key]) : match
  ));
}

const dynamicPatterns = {
  fr: {
    returnTo: place => `Retour vers ${place}`,
    boss: n => `${n} boss`,
    floor: n => `Étage ${n}`,
    floors: n => `${n} étages`,
    outlandSky: name => `${name} dans le ciel de l’Outreterre`,
  },
  es: {
    returnTo: place => `Volver a ${place}`,
    boss: n => (n === 1 ? '1 jefe' : `${n} jefes`),
    floor: n => `Planta ${n}`,
    floors: n => `${n} plantas`,
    outlandSky: name => `${name} en el cielo de Terrallende`,
  },
  de: {
    returnTo: place => `Zurück nach ${place}`,
    boss: n => (n === 1 ? '1 Boss' : `${n} Bosse`),
    floor: n => `Ebene ${n}`,
    floors: n => `${n} Ebenen`,
    outlandSky: name => `${name} am Himmel der Scherbenwelt`,
  },
  it: {
    returnTo: place => `Torna a ${place}`,
    boss: n => `${n} boss`,
    floor: n => `Piano ${n}`,
    floors: n => `${n} piani`,
    outlandSky: name => `${name} nel cielo delle Terre Esterne`,
  },
};

function lookupExact(dict, key) {
  if (Object.hasOwn(dict.strings, key)) return dict.strings[key];
  if (key.includes('’')) {
    const straight = key.replaceAll('’', "'");
    if (Object.hasOwn(dict.strings, straight)) return dict.strings[straight];
  } else if (key.includes("'")) {
    const curly = key.replaceAll("'", '’');
    if (Object.hasOwn(dict.strings, curly)) return dict.strings[curly];
  }
  return undefined;
}

function translateDynamic(text, locale) {
  const fmt = dynamicPatterns[locale];
  if (!fmt) return undefined;
  const returnMatch = /^Return to (.+)$/.exec(text);
  if (returnMatch) {
    const rawPlace = returnMatch[1];
    const capPlace = rawPlace.startsWith('the ') ? `The ${rawPlace.slice(4)}` : rawPlace;
    const translated = tr(capPlace, locale);
    const place = translated !== capPlace ? translated : tr(rawPlace, locale);
    return fmt.returnTo(place);
  }
  const instSubMatch = /^(Dungeon|Raid) · (\d+) boss(?:es)?$/.exec(text);
  if (instSubMatch) {
    const kind = tr(instSubMatch[1], locale);
    return `${kind} · ${fmt.boss(Number(instSubMatch[2]))}`;
  }
  const bossCountMatch = /^(\d+) boss(?:es)?$/.exec(text);
  if (bossCountMatch) return fmt.boss(Number(bossCountMatch[1]));
  const floorsCountMatch = /^(\d+) floors$/.exec(text);
  if (floorsCountMatch) return fmt.floors(Number(floorsCountMatch[1]));
  const floorNumMatch = /^Floor (\d+)$/.exec(text);
  if (floorNumMatch) return fmt.floor(Number(floorNumMatch[1]));
  const wikiMatch = /^Warcraft Wiki · (.+)$/.exec(text);
  if (wikiMatch) return `Warcraft Wiki · ${tr(wikiMatch[1], locale)}`;
  const outlandSkyMatch = /^(.+) in Outland[’']s sky$/.exec(text);
  if (outlandSkyMatch) return fmt.outlandSky(tr(outlandSkyMatch[1], locale));
  return undefined;
}

export function tr(text, locale = activeLocale) {
  if (typeof text !== 'string' || !text || !locale || locale === DEFAULT_LOCALE) return text;
  const dict = dictionaries.get(locale);
  if (!dict) return text;
  const exact = lookupExact(dict, text);
  if (exact !== undefined) return exact;
  const trimmed = text.trim();
  if (trimmed !== text) {
    const trimmedExact = lookupExact(dict, trimmed);
    if (trimmedExact !== undefined) return text.replace(trimmed, trimmedExact);
  }
  const dynamic = translateDynamic(trimmed, locale);
  if (dynamic !== undefined) return trimmed !== text ? text.replace(trimmed, dynamic) : dynamic;
  return text;
}

export function t(key, vars = undefined, locale = activeLocale) {
  const dict = locale && locale !== DEFAULT_LOCALE ? dictionaries.get(locale) : undefined;
  const template = dict?.templates?.[key] ?? key;
  return interpolate(template, vars);
}

export function getPolicyTranslation(locale, pageKey) {
  if (!locale || locale === DEFAULT_LOCALE) return undefined;
  return dictionaries.get(locale)?.policy?.[pageKey];
}

export function localeStrings(locale = activeLocale) {
  return dictionaries.get(locale)?.strings || {};
}

const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeAttr = value => String(value).replace(/[&<>"']/g, ch => htmlEntities[ch]);

export function alternateLinksHtml(basePath, origin) {
  const normalized = stripLocalePrefix(basePath);
  const links = LOCALES.map(locale => {
    const href = new URL(localizePath(normalized, locale), origin).href;
    return `  <link rel="alternate" hreflang="${locale}" href="${escapeAttr(href)}">`;
  });
  const defaultHref = new URL(localizePath(normalized, DEFAULT_LOCALE), origin).href;
  links.push(`  <link rel="alternate" hreflang="x-default" href="${escapeAttr(defaultHref)}">`);
  return links;
}

export function ogLocaleMetaHtml(locale = DEFAULT_LOCALE) {
  const current = localeMeta(locale).ogLocale;
  const tags = [`  <meta property="og:locale" content="${current}">`];
  for (const other of LOCALES) {
    if (other === locale) continue;
    tags.push(`  <meta property="og:locale:alternate" content="${localeMeta(other).ogLocale}">`);
  }
  return tags;
}

const LOCALE_FLAGS = {
  en: '<svg class="lang-flag" viewBox="0 0 18 12" width="18" height="12" aria-hidden="true"><rect width="18" height="12" fill="#012169"/><path d="M0 0l18 12M18 0L0 12" stroke="#fff" stroke-width="2.4"/><path d="M0 0l18 12M18 0L0 12" stroke="#C8102E" stroke-width="1.2"/><path d="M9 0v12M0 6h18" stroke="#fff" stroke-width="3.6"/><path d="M9 0v12M0 6h18" stroke="#C8102E" stroke-width="2"/></svg>',
  fr: '<svg class="lang-flag" viewBox="0 0 18 12" width="18" height="12" aria-hidden="true"><rect width="6" height="12" fill="#002654"/><rect x="6" width="6" height="12" fill="#fff"/><rect x="12" width="6" height="12" fill="#CE1126"/></svg>',
  es: '<svg class="lang-flag" viewBox="0 0 18 12" width="18" height="12" aria-hidden="true"><rect width="18" height="12" fill="#AA151B"/><rect y="3" width="18" height="6" fill="#F1BF00"/><rect x="4" y="4.5" width="2.2" height="3" rx="0.5" fill="#AA151B"/></svg>',
  de: '<svg class="lang-flag" viewBox="0 0 18 12" width="18" height="12" aria-hidden="true"><rect width="18" height="4" fill="#000"/><rect y="4" width="18" height="4" fill="#DD0000"/><rect y="8" width="18" height="4" fill="#FFCE00"/></svg>',
  it: '<svg class="lang-flag" viewBox="0 0 18 12" width="18" height="12" aria-hidden="true"><rect width="6" height="12" fill="#009246"/><rect x="6" width="6" height="12" fill="#fff"/><rect x="12" width="6" height="12" fill="#CE2B37"/></svg>',
};

export function localeFlagSvg(locale = DEFAULT_LOCALE) {
  return LOCALE_FLAGS[locale] || LOCALE_FLAGS[DEFAULT_LOCALE];
}

export function renderLanguageSwitcher({ basePath = '/', locale = DEFAULT_LOCALE, variant = 'atlas' } = {}) {
  const normalized = stripLocalePrefix(basePath);
  const current = localeMeta(locale);
  const label = tr('Language', locale);
  const items = LOCALES.map(code => {
    const meta = LOCALE_META[code];
    const href = localizePath(normalized, code);
    const active = code === locale;
    return `<a href="${escapeAttr(href)}" hreflang="${code}" lang="${code}" data-locale-link="${code}"${active ? ' aria-current="true"' : ''}><span class="lang-label">${localeFlagSvg(code)}<span>${meta.nativeName}</span></span><span class="lang-code" aria-hidden="true">${meta.short}</span></a>`;
  }).join('');

  if (variant === 'overflow') {
    return `<div class="lang-switcher-inline" role="group" aria-label="${escapeAttr(label)}">${LOCALES.map(code => {
      const meta = LOCALE_META[code];
      const href = localizePath(normalized, code);
      const active = code === locale;
      return `<a href="${escapeAttr(href)}" hreflang="${code}" lang="${code}" data-locale-link="${code}"${active ? ' aria-current="true"' : ''}>${localeFlagSvg(code)}<span>${meta.short}</span></a>`;
    }).join('')}</div>`;
  }

  return `<details class="lang-switcher lang-switcher--${variant}" data-lang-switcher>
    <summary class="${variant === 'atlas' ? 'atlas-header-button ' : ''}lang-switcher-toggle" aria-label="${escapeAttr(`${current.short} · ${label} (${current.nativeName})`)}" title="${escapeAttr(label)}">
      ${localeFlagSvg(locale)}
      <span>${current.short}</span>
    </summary>
    <nav class="lang-switcher-menu" aria-label="${escapeAttr(label)}">${items}</nav>
  </details>`;
}
