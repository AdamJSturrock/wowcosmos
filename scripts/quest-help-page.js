import { brandIcon } from '../src/brand-icons.js';
import { escape } from '../src/cartography.js';
import { DEFAULT_LOCALE, localizePath } from '../src/i18n.js';
import { defiasChainPath, faqPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';
import { questHelpPath, questHelpPaths, questGuides, questCopy } from './quest-help-content.js';
import { defiasArt, questHeroArt, questHubLinks, renderQuestHub } from './quest-hub.js';

const publishedPaths = new Set(questHelpPaths);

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
  const chainLinks = guide.id === 155 ? guide.maps.map(map => `
    <li><a href="${defiasChainPath(map.edition)}#step-6" lang="en" hreflang="en">The Defias Brotherhood · ${escape(copy[map.edition])}</a></li>`).join('') : '';
  const image = guide.id === 155 ? defiasArt : questHeroArt;
  return `<article class="quest-help quest-detail${guide.id === 155 ? ' quest-detail--portrait' : ''} library-content" style="--quest-art:url('${image}')">
    ${renderBreadcrumbs(crumbs, copy)}
    <header class="quest-help-hero">
      <ul class="quest-help-tags">${questTags(guide, copy)}</ul>
      <h1>${escape(guide.name)}</h1>
      <h2 class="quest-guide-question">${escape(questText(guide, copy, 'Title'))}</h2>
      <p class="quest-help-answer">${escape(questText(guide, copy, 'Answer'))}</p>
      <div class="quest-help-maps">${mapLinks(guide, copy, locale)}</div>
    </header>
    <nav class="quest-detail-links" aria-label="${escape(copy.breadcrumb)}">
      <a href="#quest-help-steps">${escape(copy.steps)}</a>
      <a href="#quest-help-related">${escape(copy.related)}</a>
    </nav>
    <div class="quest-help-details">
      <section class="quest-help-panel" aria-labelledby="quest-help-steps">
        <h2 id="quest-help-steps">${escape(copy.steps)}</h2>
        <p>${escape(questText(guide, copy, 'End'))}</p>
        ${renderWaypoint(guide, copy)}
      </section>
      <nav class="quest-help-panel quest-help-related" aria-labelledby="quest-help-related">
        <h2 id="quest-help-related">${escape(copy.related)}</h2>
        <ul>${chainLinks}${related}</ul>
        ${faqLink(copy, locale)}
      </nav>
    </div>
  </article>`;
}

function makeHead({ guide, headline, description, path, url, origin, locale, crumbs }) {
  const card = pageSocialCard(path);
  const image = new URL(card.path, origin).href;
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
        primaryImageOfPage: { '@type': 'ImageObject', contentUrl: image },
        mainEntity: guide ? { '@id': url + '#guide' } : {
          '@type': 'ItemList',
          itemListElement: questHubLinks(locale).map((record, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: record.name,
            url: new URL(record.path, origin).href,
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
  return renderEditorialHead({
    origin, path, locale, localized: true, title: name, socialTitle: headline, description,
    image: { ...card, alt: headline }, ogType: guide ? 'article' : 'website',
    keywords: [guide?.name || 'World of Warcraft quests', 'WoWCosmos', 'World of Warcraft', 'Atlas'],
    schema: data,
  });
}

export function renderQuestHelpPage(path, origin, locale = DEFAULT_LOCALE) {
  if (!publishedPaths.has(path) || !Object.hasOwn(questCopy, locale)) return null;
  const copy = questCopy[locale];
  const guide = questGuides.find(candidate => candidate.path === path);
  const headline = guide ? `${guide.name} · ${questText(guide, copy, 'Title')}` : copy.hub;
  const url = new URL(localizePath(path, locale), origin).href;
  const crumbs = [
    { label: 'WoWCosmos', href: localizePath('/', locale) },
    { label: copy.hub, href: localizePath(questHelpPath, locale) },
    ...(guide ? [{ label: guide.name, href: localizePath(path, locale), lang: 'en' }] : []),
  ];
  return renderCataloguePage({
    page: 'Quests',
    basePath: path,
    locale,
    head: makeHead({ guide, headline, description: guide ? questText(guide, copy, 'Answer') : copy.intro, path, url, origin, locale, crumbs }),
    assets: `<link rel="stylesheet" href="/src/quest-help.css">
      <link rel="stylesheet" href="/src/quest-catalog.css">
      <script type="module" src="/src/${guide ? 'quest-help' : 'quest-catalog'}.js"></script>`,
    body: guide ? renderDetail(guide, copy, locale, crumbs) : renderQuestHub(copy, locale, renderBreadcrumbs(crumbs, copy)),
  });
}
