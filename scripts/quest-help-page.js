import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localizePath, ogLocaleMetaHtml } from '../src/i18n.js';
import { faqPath, questChainsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { questHelpPath, questHelpPaths, questGuides, questCopy } from './quest-help-content.js';

const publishedPaths = new Set(questHelpPaths);
const editions = [...new Set(questGuides.flatMap(guide => guide.maps.map(map => map.edition)))];

function questText(guide, copy, field) {
  return copy[guide.key + field];
}

function mapLinks(guide, copy, locale) {
  return guide.maps.map(({ edition, path, zoneKey }) =>
    `<a class="quest-help-map" href="${escape(localizePath(path, locale))}">
      ${brandIcon('pin', { size: 18 })}
      <span>${escape(copy.atlas)} <small>${escape(copy[edition])} · ${escape(copy[zoneKey])}</small></span>
    </a>`).join('');
}

function faqLink(copy, locale) {
  const language = locale === DEFAULT_LOCALE ? '' : ' <span lang="en">EN</span>';
  return `<a class="quest-help-faq" hreflang="en" href="${escape(faqPath)}">${escape(copy.faq)}${language}</a>`;
}

function renderBreadcrumbs(crumbs, copy) {
  return `<nav class="quest-help-breadcrumbs" aria-label="${escape(copy.breadcrumb)}">
    <ol>${crumbs.map(({ label, href, lang }, index) => index === crumbs.length - 1
      ? `<li><span aria-current="page"${lang ? ` lang="${lang}"` : ''}>${escape(label)}</span></li>`
      : `<li><a href="${escape(href)}">${escape(label)}</a></li>`).join('')}</ol>
  </nav>`;
}

function questTags(guide, copy) {
  const zones = [...new Set(guide.maps.map(map => map.zoneKey))];
  return [...guide.maps.map(map => copy[map.edition]), ...zones.map(zone => copy[zone])].map(label =>
    `<li>${escape(label)}</li>`).join('');
}

function renderGuideCard(guide, copy, locale) {
  const gameEditions = guide.maps.map(map => map.edition).join(' ');
  return `<li class="quest-help-card" data-quest-card data-quest-editions="${escape(gameEditions)}" data-quest-terms="${escape(guide.terms)}">
    <ul class="quest-help-tags">${questTags(guide, copy)}</ul>
    <h2><a href="${escape(localizePath(guide.path, locale))}">${escape(questText(guide, copy, 'Title'))}</a></h2>
    <p class="quest-help-game-name" lang="en">${escape(guide.name)}</p>
    <p>${escape(questText(guide, copy, 'Hint'))}</p>
  </li>`;
}

function renderIndex(copy, locale, crumbs) {
  const editionOptions = editions.map(edition => `<option value="${escape(edition)}">${escape(copy[edition])}</option>`).join('');
  return `<div class="quest-help library-content">
    ${renderBreadcrumbs(crumbs, copy)}
    <header class="quest-help-hero">
      <h1>${escape(copy.hub)}</h1>
      <p>${escape(copy.intro)}</p>
      <div class="quest-help-filters" role="search" data-quest-filters hidden>
        <div>
          <label for="quest-help-search">${escape(copy.search)}</label>
          <div class="quest-help-search">
            ${brandIcon('search', { size: 19 })}
            <input id="quest-help-search" type="search" autocomplete="off" aria-controls="quest-help-results">
          </div>
        </div>
        <div>
          <label for="quest-help-edition">${escape(copy.filters)}</label>
          <select id="quest-help-edition" aria-controls="quest-help-results">
            <option value="">${escape(copy.all)}</option>
            ${editionOptions}
          </select>
        </div>
      </div>
    </header>
    <ul class="quest-help-grid" id="quest-help-results">${questGuides.map(guide => renderGuideCard(guide, copy, locale)).join('')}</ul>
    <p class="quest-help-empty" role="status" data-no-results="${escape(copy.noResults)}"></p>
    ${faqLink(copy, locale)}
  </div>`;
}

function renderWaypoint({ waypoint, waypointMap }, copy) {
  if (!waypoint) return '';
  if (!waypointMap) return `<p class="quest-help-waypoint"><code>${escape(waypoint.join(', '))}</code></p>`;
  const command = `/way #${waypointMap} ${waypoint.join(' ')}`;
  return `<div class="quest-help-waypoint">
    <code>${escape(command)}</code>
    <button type="button" data-quest-copy="${escape(command)}" data-copy-success="${escape(copy.copied)}" hidden>${escape(copy.copy)}</button>
    <span role="status"></span>
  </div>`;
}

function renderDetail(guide, copy, locale, crumbs) {
  const related = questGuides.filter(other => other !== guide).map(other =>
    `<li><a href="${escape(localizePath(other.path, locale))}">${escape(questText(other, copy, 'Title'))}</a></li>`).join('');
  return `<article class="quest-help library-content">
    ${renderBreadcrumbs(crumbs, copy)}
    <header class="quest-help-hero">
      <ul class="quest-help-tags">${questTags(guide, copy)}</ul>
      <h1>${escape(questText(guide, copy, 'Title'))}</h1>
      <p class="quest-help-game-name" lang="en">${escape(guide.name)}</p>
      <p class="quest-help-answer">${escape(questText(guide, copy, 'Answer'))}</p>
      <div class="quest-help-maps">${mapLinks(guide, copy, locale)}</div>
    </header>
    <div class="quest-help-details">
      <section class="quest-help-panel" aria-labelledby="quest-help-steps">
        <h2 id="quest-help-steps">${escape(copy.steps)}</h2>
        <p>${escape(questText(guide, copy, 'End'))}</p>
        ${renderWaypoint(guide, copy)}
      </section>
      <nav class="quest-help-panel quest-help-related" aria-labelledby="quest-help-related">
        <h2 id="quest-help-related">${escape(copy.related)}</h2>
        <ul>${related}${guide.id === 155 ? `<li><a href="${questChainsPath}" lang="en" hreflang="en">The Defias Brotherhood Quest Chain</a></li>` : ''}</ul>
        ${faqLink(copy, locale)}
      </nav>
    </div>
  </article>`;
}

function makeHead({ guide, headline, description, path, url, origin, locale, crumbs, copy }) {
  const image = new URL('/social/home.png', origin).href;
  const crumbId = url + '#breadcrumbs';
  const name = headline + ' · WoWCosmos';
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': guide ? 'WebPage' : 'CollectionPage',
        '@id': url,
        url,
        name: headline,
        description,
        inLanguage: locale,
        breadcrumb: { '@id': crumbId },
        mainEntity: guide ? { '@id': url + '#guide' } : {
          '@type': 'ItemList',
          itemListElement: questGuides.map((record, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: questText(record, copy, 'Title'),
            url: new URL(localizePath(record.path, locale), origin).href,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': crumbId,
        itemListElement: crumbs.map(({ label, href }, index) => ({
          '@type': 'ListItem', position: index + 1, name: label, item: new URL(href, origin).href,
        })),
      },
      ...(guide ? [{
        '@type': 'Article',
        '@id': url + '#guide',
        headline,
        description,
        inLanguage: locale,
        mainEntityOfPage: { '@id': url },
        author: { '@type': 'Organization', name: 'WoWCosmos', url: new URL('/', origin).href },
        image,
      }] : []),
    ],
  };
  return [
    '<title>' + escape(name) + '</title>',
    '<meta name="description" content="' + escape(description) + '">',
    '<link rel="canonical" href="' + escape(url) + '">',
    ...alternateLinksHtml(path, origin),
    ...ogLocaleMetaHtml(locale),
    '<meta property="og:type" content="' + (guide ? 'article' : 'website') + '">',
    '<meta property="og:site_name" content="WoWCosmos">',
    '<meta property="og:title" content="' + escape(name) + '">',
    '<meta property="og:description" content="' + escape(description) + '">',
    '<meta property="og:url" content="' + escape(url) + '">',
    '<meta property="og:image" content="' + escape(image) + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<script type="application/ld+json">' + JSON.stringify(data).replaceAll('<', '\\u003c') + '</script>',
  ].join('\n  ');
}

export function renderQuestHelpPage(path, origin, locale = DEFAULT_LOCALE) {
  if (!publishedPaths.has(path) || !Object.hasOwn(questCopy, locale)) return null;
  const copy = questCopy[locale];
  const guide = questGuides.find(candidate => candidate.path === path);
  const headline = guide ? questText(guide, copy, 'Title') : copy.hub;
  const url = new URL(localizePath(path, locale), origin).href;
  const crumbs = [
    { label: 'WoWCosmos', href: localizePath('/', locale) },
    { label: copy.hub, href: localizePath(questHelpPath, locale) },
    ...(guide ? [{ label: guide.name, href: localizePath(path, locale), lang: 'en' }] : []),
  ];
  return renderCataloguePage({
    page: 'Quest Help',
    basePath: path,
    locale,
    head: makeHead({ guide, headline, description: guide ? questText(guide, copy, 'Answer') : copy.intro, path, url, origin, locale, crumbs, copy }),
    assets: '<link rel="stylesheet" href="/src/quest-help.css">\n<script type="module" src="/src/quest-help.js"></script>',
    body: guide ? renderDetail(guide, copy, locale, crumbs) : renderIndex(copy, locale, crumbs),
  });
}
