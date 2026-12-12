import { escape } from '../src/cartography.js';
import { localizePath } from '../src/i18n.js';
import { atlasRootPath, guidesPath, itemBrowsePath, itemLootPath, questHelpPath, searchPath,
  wowAchievementsPath } from '../src/library-paths.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';
import { searchCopy, searchEditionLabel, searchTypeLabel } from '../src/search-copy.js';
import { queryLimit, searchEditions } from '../src/site-search.js';
import { renderSiteFooter } from './site-footer.js';
import { renderSiteHeader } from './site-nav.js';

export { searchPath };
export const searchIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.25 4.25"/></svg>';

const taskLinks = [
  { type: 'atlas', href: atlasRootPath, localized: true, image: '/src/home-hero-cosmos.webp' },
  { type: 'quest', href: questHelpPath, localized: true, image: '/src/quest-art/frontier.webp', queryPath: questHelpPath },
  { type: 'item', href: itemBrowsePath, image: '/src/item-art-ashes-of-alar.webp', queryPath: itemLootPath },
  { type: 'guide', href: guidesPath, image: '/src/home-tour-illidan.webp', queryPath: guidesPath },
  { type: 'achievement', href: wowAchievementsPath, image: '/src/wow-achievements-hero.webp' },
];
const suggested = ['19019', 'Mythic+', 'Silvermoon', 'Black Temple entrance'];

export function playerSearchLinks(locale) {
  return taskLinks.map(({ type, href, image, localized, queryPath }) => ({
    type, image, title: searchTypeLabel(type, locale),
    href: localized ? localizePath(href, locale) : href,
    queryPath: queryPath && (localized ? localizePath(queryPath, locale) : queryPath),
    englishOnly: !localized && locale !== 'en',
  }));
}

export function renderSearchPage(locale = 'en', origin = 'https://wowcosmos.com') {
  const copy = searchCopy(locale);
  const path = localizePath(searchPath, locale);
  const t = key => escape(copy[key]);
  const links = playerSearchLinks(locale);

  return `<!doctype html>
<html lang="${locale}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#100e18">
  ${renderEditorialHead({
    origin, path: searchPath, locale, localized: true, noindex: true,
    title: `${copy.title} · WoWCosmos`, description: copy.summary,
    schemaName: copy.title, pageType: 'SearchResultsPage',
    image: pageSocialCard(searchPath),
    keywords: [copy.title, 'WoWCosmos', 'World of Warcraft'],
    breadcrumbs: [{ name: 'WoWCosmos', path: localizePath('/', locale) }, { name: copy.title, path }],
  })}
  <link rel="icon" href="/favicon.ico">
  <link rel="stylesheet" href="/src/site-nav.css">
  <link rel="stylesheet" href="/src/site-footer.css">
  <link rel="stylesheet" href="/src/search-page.css">
  <script type="module" src="/src/site-nav.js"></script>
  <script type="module" src="/src/search-page.js"></script>
</head>
<body class="search-page">
  ${renderSiteHeader({ page: 'Search', basePath: searchPath, locale })}
  <main class="search-main" id="content">
    <header class="search-hero">
      <div class="search-hero-inner">
        <h1>${t('title')}</h1>
        <p>${t('summary')}</p>
        <form class="search-form" role="search" action="${escape(path)}" method="get" aria-label="${t('title')}">
          ${searchIcon}
          <input type="search" name="q" maxlength="${queryLimit}" autocomplete="off" enterkeyhint="search" placeholder="${t('placeholder')}" aria-label="${t('title')}" required>
          <button type="reset" class="search-clear" aria-label="${t('clear')}" hidden>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8"/></svg>
          </button>
          <button type="submit" class="search-submit"><span>${t('search')}</span>${searchIcon}</button>
        </form>
        <div class="search-suggestions">
          <span>${t('try')}</span>
          ${suggested.map(query => `<a href="${escape(path)}?q=${encodeURIComponent(query)}" data-search-example>${escape(query)}</a>`).join('')}
        </div>
      </div>
    </header>
    <noscript><p class="search-noscript">${t('noScript')}</p></noscript>
    <section class="search-browse" aria-labelledby="search-browse-title">
      <h2 id="search-browse-title">${t('browse')}</h2>
      <div class="search-browse-grid">
        ${links.map(({ href, image, title, englishOnly }) => `<a href="${escape(href)}"${englishOnly ? ' hreflang="en"' : ''}>
          <img src="${image}" alt="" width="360" height="160" decoding="async" loading="lazy">
          <span>${escape(title)}<span aria-hidden="true">›</span></span>
        </a>`).join('')}
      </div>
    </section>
    <section class="search-results" aria-labelledby="search-results-title" hidden>
      <div class="search-results-header">
        <div>
          <h2 id="search-results-title" tabindex="-1" aria-live="polite" aria-atomic="true"></h2>
          <p class="search-correction" hidden></p>
        </div>
        <div class="search-controls" hidden>
          <label class="search-mobile-type">
            <span>${t('type')}</span>
            <select name="type"><option value="">${t('all')}</option></select>
          </label>
          <label>
            <span>${t('edition')}</span>
            <select name="edition">
              <option value="">${t('allEditions')}</option>
              ${searchEditions.map(edition => `<option value="${edition}">${escape(searchEditionLabel(edition))}</option>`).join('')}
            </select>
          </label>
          <label>
            <span>${t('sort')}</span>
            <select name="sort">
              <option value="relevance">${t('relevance')}</option>
              <option value="az">${t('az')}</option>
              <option value="recent">${t('recent')}</option>
            </select>
          </label>
        </div>
      </div>
      <div class="search-results-layout">
        <aside class="search-facets" aria-label="${t('type')}" hidden>
          <h3>${t('type')}</h3>
          <div class="search-facet-options"></div>
        </aside>
        <div class="search-results-body">
          <div class="search-message" hidden></div>
          <nav class="search-recovery" aria-label="${t('recovery')}" hidden>
            ${links.filter(({ type }) => type !== 'atlas').map(({ type, href, title, queryPath, englishOnly }) => `<a href="${escape(href)}" data-search-recovery="${type}"${queryPath ? ` data-query-path="${escape(queryPath)}"` : ''}${englishOnly ? ' hreflang="en"' : ''}>${escape(title)}</a>`).join('')}
          </nav>
          <ol class="search-result-list"></ol>
          <nav class="search-pagination" aria-label="${t('pagination')}" hidden></nav>
        </div>
      </div>
    </section>
  </main>
  ${renderSiteFooter({ locale, basePath: searchPath })}
</body>
</html>`;
}
