import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath, renderLanguageSwitcher, t, tr } from '../src/i18n.js';
import {
  atlasRootPath, communityPath, libraryPath, merchandisePath,
  storeDigitalPath, storePath, toursPath, videosPath,
} from '../src/library-paths.js';

export function formatTemplate(key, fallback, vars = undefined, locale = DEFAULT_LOCALE) {
  const result = locale && locale !== DEFAULT_LOCALE ? t(key, vars, locale) : key;
  if (result !== key) return result;
  if (!vars) return fallback;
  return fallback.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => (
    Object.hasOwn(vars, name) && vars[name] != null ? String(vars[name]) : match
  ));
}

export function renderCataloguePage({ page, basePath = '/', locale = DEFAULT_LOCALE, head, assets = '', body }) {
  const navigation = [
    ['Atlas', atlasRootPath],
    ['Audio Tours', toursPath],
    ['Videos', videosPath],
    ['Community', communityPath],
  ];
  const storeSections = [
    ['Library', libraryPath],
    ['Merchandise', merchandisePath],
    ['Digital', storeDigitalPath],
  ];
  const isStorePage = page === 'Store' || storeSections.some(([label]) => label === page);
  const storeMenu = `<details class="store-nav-menu"${isStorePage ? ' data-active="true"' : ''}>
        <summary>${escape(tr('Store', locale))} <span class="store-nav-caret" aria-hidden="true">▾</span></summary>
        <div class="store-nav-dropdown">
          <a href="${escape(localizePath(storePath, locale))}"${page === 'Store' ? ' aria-current="page"' : ''}>${escape(tr('All Store', locale))}</a>
          ${storeSections.map(([label, href]) => `<a href="${escape(localizePath(href, locale))}"${page === label ? ' aria-current="page"' : ''}>${escape(tr(label, locale))}</a>`).join('')}
        </div>
      </details>`;
  const storeSubnav = isStorePage
    ? `<nav class="store-subnav" aria-label="${escape(tr('Store sections', locale))}">
      <div class="store-subnav-inner">
        <a class="store-subnav-label" href="${escape(localizePath(storePath, locale))}"${page === 'Store' ? ' aria-current="page"' : ''}>${escape(tr('Store', locale))}</a>
        ${storeSections.map(([label, href]) => `<a href="${escape(localizePath(href, locale))}"${page === label ? ' aria-current="page"' : ''}>${escape(tr(label, locale))}</a>`).join('')}
      </div>
    </nav>`
    : '';
  return `<!doctype html>
<html lang="${escape(locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#14101c">
  ${head.trimStart()}
  <link rel="describedby" href="/llms.txt">
  <link rel="icon" href="/brand/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/brand/icon-32.png" type="image/png" sizes="32x32">
  <link rel="icon" href="/brand/icon.svg" type="image/svg+xml" sizes="any">
  <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" sizes="180x180">
  <link rel="manifest" href="/brand/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=DM+Sans:wght@400;500;600;700&display=swap">
  <link rel="stylesheet" href="/src/library.css">
  <script type="module" src="/src/analytics.js"></script>
  ${assets}
</head>
<body>
  <header class="library-masthead">
    <nav aria-label="WoWCosmos">
      <a class="library-brand" href="${escape(localizePath('/', locale))}" aria-label="${escape(tr('WoWCosmos atlas', locale))}"><img src="/src/brand-masthead.webp" width="128" height="43" alt=""></a>
      <div class="library-nav">${navigation.map(([label, href]) => `<a href="${escape(localizePath(href, locale))}"${page === label ? ' aria-current="page"' : ''}>${escape(tr(label, locale))}</a>`).join('')}${storeMenu}${renderLanguageSwitcher({ basePath, locale, variant: 'catalogue' })}</div>
    </nav>
  </header>${storeSubnav}
  <main>${body}</main>
  <footer class="library-footer">
    <nav aria-label="${escape(tr('Site information', locale))}"><a href="${escape(localizePath('/', locale))}">${escape(tr('WoWCosmos atlas', locale))}</a> · <a href="${escape(localizePath(storePath, locale))}">${escape(tr('Store', locale))}</a> · <a href="${escape(localizePath('/terms/', locale))}">${escape(tr('Terms', locale))}</a> · <a href="${escape(localizePath('/privacy/', locale))}">${escape(tr('Privacy', locale))}</a> · <a href="${escape(`${localizePath('/privacy/', locale)}#analytics`)}">${escape(tr('Analytics & Privacy', locale))}</a></nav>
    <p>${escape(tr('Warcraft and its artwork belong to Blizzard Entertainment and their respective rights holders.', locale))}</p>
    <p>${escape(tr('As an Amazon Associate we earn from qualifying purchases.', locale))} ${escape(tr('WoWCosmos also participates in the Awin affiliate network.', locale))}</p>
  </footer>
</body>
</html>\n`;
}
