import {
  alternateLinksHtml,
  DEFAULT_LOCALE,
  localizePath,
  ogLocaleMetaHtml,
  renderLanguageSwitcher,
  tr,
} from '../src/i18n.js';
import { formatTemplate } from './catalogue-page.js';
import { instanceOverview, renderInstanceOverview } from '../src/instance-overview.js';
import { searchCopy } from '../src/search-copy.js';
import * as archiveCatalog from '../src/archives-catalog.js';
import { archiveText } from '../src/archives-copy.js';
import { bookPath } from '../src/library-paths.js';
import { mergeBookLinks } from '../src/library-links.js';
import { placeBookIndex } from './library-catalog.js';
import { atlasArchiveShelf } from '../src/atlas-archives.js';
import { atlasTravelLabels } from '../src/atlas-travel-locales.js';
import { canonicalSocialEntries, socialDestination, socialDestinationForPath, socialEntries, socialPath } from '../src/social-catalog.js';
import * as locationLoreApi from '../src/location-lore.js';

const { locationLore, locationPageTitle, renderLocationLore } = locationLoreApi;

export const productionOrigin = 'https://wowcosmos.com';
export const socialCardWidth = 1200;
export const socialCardHeight = 630;

const cards = new Map();
const canonicalByPath = new Map();
const canonicalChildrenByPath = new Map();
const eraWorldsEntries = [];

for (const entry of canonicalSocialEntries()) {
  const path = socialImagePath(entry);
  if (!cards.has(path)) cards.set(path, entry);
  canonicalByPath.set(socialPath(entry), entry);
}

for (const entry of canonicalSocialEntries()) {
  const entryPath = socialPath(entry);
  if (entryPath === '/atlas/') continue;
  const segments = entryPath.split('/').filter(Boolean);
  if (segments.length === 2 && segments[1] === 'worlds') eraWorldsEntries.push(entry);
  let parentPath = '/atlas/';
  for (let depth = segments.length - 1; depth >= 1; depth--) {
    const candidate = `/${segments.slice(0, depth).join('/')}/`;
    if (canonicalByPath.has(candidate)) {
      parentPath = candidate;
      break;
    }
  }
  const bucket = canonicalChildrenByPath.get(parentPath);
  if (bucket) bucket.push(entry);
  else canonicalChildrenByPath.set(parentPath, [entry]);
}

function buildMetaKeywords(entry, lore, locale) {
  if (typeof locationLoreApi.locationKeywords === 'function') {
    const generated = locationLoreApi.locationKeywords(entry, locale);
    if (Array.isArray(generated) && generated.length) return generated.join(', ');
    if (typeof generated === 'string' && generated) return generated;
  }
  const entryTitle = tr(entry.title, locale);
  const expansionName = tr(entry.expansionName, locale);
  const landmarkNames = (lore.landmarks || []).slice(0, 4).map(item => item.name).filter(Boolean);
  const parts = [
    entryTitle,
    expansionName,
    lore.context,
    ...landmarkNames,
    'World of Warcraft',
    'Warcraft lore',
    'Warcraft map',
    'WoWCosmos',
  ];
  const seen = new Set();
  const unique = [];
  for (const part of parts) {
    const clean = String(part || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(clean);
  }
  return unique.join(', ');
}

function renderChildDirectoryHtml(basePath, entry, isHome, locale) {
  const directChildren = canonicalChildrenByPath.get(basePath) || [];
  const seen = new Set();
  const items = [];
  const addItem = child => {
    const childPath = socialPath(child);
    if (seen.has(childPath) || childPath === basePath) return;
    seen.add(childPath);
    const segments = childPath.split('/').filter(Boolean);
    const rawLabel = child.launchEventId
      ? `${tr('Patch', locale)} ${child.patch} · ${tr(child.title, locale)}`
      : segments.length === 1
        ? `${tr(child.expansionName, locale)} · ${tr(child.title, locale)}`
        : segments.length === 2 && segments[1] === 'worlds'
          ? `${tr(child.expansionName, locale)} · ${tr('Great Dark Beyond', locale)}`
          : tr(child.title, locale);
    const href = localizePath(childPath, locale);
    items.push(`<li><a href="${escapeHtml(href)}" data-atlas-route="${escapeHtml(child.hash)}">${escapeHtml(rawLabel)}</a></li>`);
  };

  for (const child of directChildren) addItem(child);
  if (isHome) {
    for (const worldsEntry of eraWorldsEntries) addItem(worldsEntry);
  }

  const childrenNav = items.length
    ? `<nav class="atlas-lore-index-children" aria-label="${escapeHtml(tr(isHome ? 'World of Warcraft eras and worlds' : 'Explore this era', locale))}"><h3>${escapeHtml(tr(isHome ? 'Expansions & Worlds' : `Explore ${tr(entry.title, locale)}`, locale))}</h3><ul>${items.join('')}</ul></nav>`
    : '';

  const siteHubs = [
    ['/atlas/', 'Atlas'],
    ['/tours/', 'Audio Tours'],
    ['/library/', 'Library'],
    ['/videos/', 'Videos'],
    ['/store/', 'Store'],
    ['/community/', 'Community'],
  ];
  const hubsNav = `<nav class="atlas-lore-index-hubs" aria-label="${escapeHtml(tr('Explore WoWCosmos', locale))}"><h3>${escapeHtml(tr('Explore WoWCosmos', locale))}</h3><ul>${siteHubs.map(([href, label]) =>
    `<li><a href="${escapeHtml(localizePath(href, locale))}">${escapeHtml(tr(label, locale))}</a></li>`).join('')}</ul></nav>`;

  return childrenNav + hubsNav;
}

export function socialImagePath(entry) {
  return `/social/${entry.cardKey}.png`;
}

export function socialPageForPath(path) {
  return socialDestinationForPath(path);
}

export const legacyAtlasPaths = {
  ...Object.fromEntries(socialEntries()
    .filter(entry => entry.hash).map(entry => [entry.key, socialPath(entry)])),
  ...Object.fromEntries(['molten-front', 'anvil-of-conflagration', 'sulfuron-keep'].flatMap(id => [
    [`retail--${id}`, `/cataclysm/firelands/${id}/`],
    [`retail--era--cataclysm--${id}`, `/cataclysm/firelands/${id}/`],
  ])),
};

export function socialCardForPath(path) {
  return cards.get(path);
}

export function socialCards() {
  return cards.entries();
}

const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => htmlEntities[character]);

function translateLore(lore, locale) {
  if (!locale || locale === DEFAULT_LOCALE) return lore;
  return {
    ...lore,
    title: tr(lore.title, locale),
    context: lore.context ? tr(lore.context, locale) : lore.context,
    lead: lore.lead ? tr(lore.lead, locale) : lore.lead,
    sections: (lore.sections || []).map(section => ({
      ...section,
      heading: tr(section.heading, locale),
      paragraphs: (section.paragraphs || []).map(p => tr(p, locale)),
    })),
    historyTitle: lore.historyTitle ? tr(lore.historyTitle, locale) : lore.historyTitle,
    history: lore.history ? tr(lore.history, locale) : lore.history,
    note: lore.note ? tr(lore.note, locale) : lore.note,
    chartNote: lore.chartNote ? tr(lore.chartNote, locale) : lore.chartNote,
    facts: (lore.facts || []).map(([label, value]) => [tr(label, locale), tr(value, locale)]),
    landmarks: (lore.landmarks || []).map(item => ({
      ...item,
      name: tr(item.name, locale),
      description: item.description ? tr(item.description, locale) : item.description,
    })),
    references: (lore.references || []).map(ref => ({ ...ref, label: tr(ref.label, locale) })),
  };
}

export function renderSocialPage(template, entry = socialDestination(''), origin = productionOrigin, locale = DEFAULT_LOCALE) {
  const isHome = !entry.hash;
  const basePath = socialPath(entry);
  const localizedPath = localizePath(basePath, locale);
  const entryTitle = tr(entry.title, locale);
  const cardTitle = tr(entry.cardTitle || entry.title, locale);
  const expansionName = tr(entry.expansionName, locale);
  const loreEntry = isHome ? socialDestination('#retail/worlds') : entry;
  const lore = translateLore(locationLore(loreEntry, locale), locale);
  const rawDescription = tr(entry.description, locale);
  const fallbackDescription = isHome && locale !== DEFAULT_LOCALE && rawDescription === entry.description
    ? formatTemplate('site.description.home', entry.description, undefined, locale)
    : rawDescription;
  const customDescription = typeof locationLoreApi.locationMetaDescription === 'function'
    ? locationLoreApi.locationMetaDescription(entry, locale)
    : '';
  const description = customDescription || fallbackDescription;
  const keywords = buildMetaKeywords(entry, lore, locale);
  const title = isHome
    ? formatTemplate('site.title.home', 'WoWCosmos · A World of Warcraft atlas', undefined, locale)
    : entry.launchEventId
      ? formatTemplate('site.title.pageEra', '{title} · {expansion} · WoWCosmos', {
        title: `${tr('Patch', locale)} ${entry.patch}: ${entryTitle}`,
        expansion: expansionName,
      }, locale)
      : (entry.expansionLogo || entry.mapSubject)
        ? formatTemplate('site.title.pageEra', '{title} · {expansion} · WoWCosmos', { title: entryTitle, expansion: expansionName }, locale)
        : formatTemplate('site.title.page', '{title} · WoWCosmos', { title: entryTitle }, locale);
  let pageTitle = locale === DEFAULT_LOCALE ? locationPageTitle(entry) : locationPageTitle(entry, locale);
  if (locale !== DEFAULT_LOCALE) {
    if (isHome) pageTitle = title;
    else if (pageTitle === locationPageTitle(entry)) {
      pageTitle = formatTemplate(
        'site.title.pageEra',
        '{title} · {expansion} · WoWCosmos',
        { title: entryTitle, expansion: expansionName },
        locale,
      );
    }
  }
  const canonical = new URL(localizedPath, origin).href;
  const siteHomeUrl = new URL(localizePath('/', locale), origin).href;
  const image = new URL(socialImagePath(entry), origin).href;
  const imageAlt = isHome
    ? formatTemplate('site.imageAlt.home', 'The WoWCosmos crest above the full Retail Great Dark Beyond galaxy map', undefined, locale)
    : entry.launchEventId
      ? formatTemplate('site.imageAlt.panorama', '{title} in {expansion} on WoWCosmos', {
        title: `${tr('Patch', locale)} ${entry.patch}: ${entryTitle}`,
        expansion: expansionName,
      }, locale)
      : entry.artLayout === 'panorama'
        ? formatTemplate('site.imageAlt.panorama', '{title} in {expansion} on WoWCosmos', { title: entryTitle, expansion: expansionName }, locale)
        : formatTemplate('site.imageAlt.default', '{title} on the WoWCosmos atlas', { title: cardTitle }, locale);
  const placeName = isHome ? lore.title : entryTitle;
  const overview = entry.instanceId ? instanceOverview(entry, lore, locale) : null;
  const instancePage = Boolean(overview);

  if (instancePage) {
    pageTitle = formatTemplate(
      'instances.metaTitle',
      '{name} · {kind} Map & Bosses · WoWCosmos',
      { name: entryTitle, kind: lore.instanceMeta.kindLabel },
      locale,
    );
  }

  const ancestors = new Set(['/atlas/']);
  const segments = basePath.split('/').filter(Boolean);
  for (let depth = 1; depth < segments.length; depth++) {
    ancestors.add(`/${segments.slice(0, depth).join('/')}/`);
  }

  const breadcrumbEntries = [];
  for (const path of ancestors) {
    const ancestor = socialDestinationForPath(path);
    if (!ancestor || path === basePath) continue;
    const name = tr(path === '/atlas/' ? 'Atlas' : ancestor.title, locale);
    const href = localizePath(path, locale);
    breadcrumbEntries.push({ name, href, url: new URL(href, origin).href });
  }
  const entrance = instancePage ? lore.instanceMeta.entrance : null;
  if (entrance?.href && entrance.name && !breadcrumbEntries.some(item => item.href === entrance.href)) {
    breadcrumbEntries.push({ name: entrance.name, href: entrance.href, url: new URL(entrance.href, origin).href });
  }
  const breadcrumbs = isHome ? '' : breadcrumbEntries.map(({ name, href }) =>
    `<a href="${escapeHtml(href)}">${escapeHtml(name)}</a><span aria-hidden="true">›</span>`
  ).join('') + `<span aria-current="page">${escapeHtml(entryTitle)}</span>`;

  const jsonLdBreadcrumbs = [
    { name: 'WoWCosmos', url: siteHomeUrl },
    ...(isHome
      ? [{ name: tr('Atlas', locale), url: canonical }]
      : [...breadcrumbEntries, { name: entryTitle, url: canonical }]),
  ];

  const linkedData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteHomeUrl}#website`,
        name: 'WoWCosmos',
        url: siteHomeUrl,
        inLanguage: locale,
      },
      {
        '@type': isHome || instancePage ? 'WebPage' : ['WebPage', 'Article'],
        '@id': `${canonical}#webpage`,
        name: pageTitle,
        headline: instancePage ? entryTitle : isHome ? title : `${entryTitle} · ${expansionName}`,
        description,
        url: canonical,
        image,
        inLanguage: locale,
        author: {
          '@type': 'Person',
          name: 'Adam Sturrock',
          url: 'https://www.linkedin.com/in/adamsturrock/',
        },
        publisher: {
          '@type': 'Organization',
          name: 'WoWCosmos',
          url: origin,
          logo: {
            '@type': 'ImageObject',
            url: new URL('/brand/icon-512.png', origin).href,
          },
        },
        about: {
          '@type': 'Place',
          name: placeName,
          ...(lore.context && lore.context !== placeName ? { containedInPlace: { '@type': 'Place', name: lore.context } } : {}),
          ...(lore.instanceMeta ? {
            additionalProperty: [
              { '@type': 'PropertyValue', name: 'Type', value: lore.instanceMeta.kindLabel },
              { '@type': 'PropertyValue', name: 'Expansion', value: lore.instanceMeta.expansionName },
              { '@type': 'PropertyValue', name: 'Floors', value: lore.instanceMeta.floorCount },
              { '@type': 'PropertyValue', name: 'Bosses', value: overview?.encounters.length ?? lore.instanceMeta.bossCount },
              ...(lore.instanceMeta.entrance?.name ? [{ '@type': 'PropertyValue', name: 'Entrance', value: lore.instanceMeta.entrance.name }] : []),
            ],
          } : {}),
        },
        breadcrumb: { '@id': `${canonical}#breadcrumbs` },
        isPartOf: { '@id': `${siteHomeUrl}#website` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonical}#breadcrumbs`,
        itemListElement: jsonLdBreadcrumbs.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          item: item.url,
        })),
      },
    ],
  };

  if (instancePage) {
    const page = linkedData['@graph'][1];
    const place = { ...page.about, '@id': `${canonical}#instance` };
    const preview = {
      '@type': 'ImageObject',
      '@id': `${canonical}#map-preview`,
      contentUrl: image,
      caption: imageAlt,
      width: socialCardWidth,
      height: socialCardHeight,
    };
    page.about = { '@id': place['@id'] };
    page.mainEntity = { '@id': place['@id'] };
    page.primaryImageOfPage = { '@id': preview['@id'] };
    place.mainEntityOfPage = { '@id': page['@id'] };
    if (overview.image) {
      const artwork = {
        '@type': 'ImageObject',
        '@id': `${canonical}#guide-artwork`,
        contentUrl: new URL(overview.image.href, origin).href,
        caption: overview.image.alt,
        width: overview.image.width,
        height: overview.image.height,
      };
      page.image = [image, { '@id': artwork['@id'] }];
      linkedData['@graph'].push(artwork);
    }
    const navigation = [overview.entrance?.href, overview.tourHref, ...overview.related.map(item => item.href)].filter(Boolean);
    if (navigation.length) page.significantLink = navigation.map(href => new URL(href, origin).href);
    const sections = [
      ['instance-floors', 'Floors', overview.floors],
      ['instance-encounters', 'Encounters', overview.encounters.map(item => ({
        ...item, href: `#instance-encounter-${item.id}`,
      }))],
      ['instance-related', 'Related maps', overview.related],
    ].filter(([, , items]) => items.length);
    if (sections.length) {
      page.hasPart = sections.map(([id, name, items]) => ({
        '@type': 'WebPageElement',
        '@id': `${canonical}#${id}`,
        name: tr(name, locale),
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: items.length,
          itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            url: new URL(item.href, item.href.startsWith('#') ? canonical : origin).href,
          })),
        },
      }));
    }
    linkedData['@graph'].push(place, preview);
  }

  const meta = (attribute, name, value) => `  <meta ${attribute}="${name}" content="${escapeHtml(value)}">`;
  const shareTitle = instancePage ? pageTitle : title;
  const socialHead = [
    `  <title>${escapeHtml(pageTitle)}</title>`,
    meta('name', 'description', description),
    meta('name', 'keywords', keywords),
    `  <link rel="canonical" href="${escapeHtml(canonical)}">`,
    ...alternateLinksHtml(basePath, origin),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', 'WoWCosmos'),
    ...ogLocaleMetaHtml(locale),
    meta('property', 'og:title', shareTitle),
    meta('property', 'og:description', description),
    meta('property', 'og:url', canonical),
    meta('property', 'og:image', image),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', String(socialCardWidth)),
    meta('property', 'og:image:height', String(socialCardHeight)),
    meta('property', 'og:image:alt', imageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', shareTitle),
    meta('name', 'twitter:description', description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', imageAlt),
    `  <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>`,
  ];
  socialHead.unshift(meta('name', 'atlas-locale', locale));
  if (!isHome) socialHead.unshift(meta('name', 'atlas-route', entry.hash));

  let loreHtml = renderLocationLore(lore, locale, basePath);
  if (locale !== DEFAULT_LOCALE) {
    loreHtml = loreHtml
      .replace(/href="(\/(?!guides\/)[^"]*)"/g, (_, href) => `href="${escapeHtml(localizePath(href, locale))}"`)
      .replace(/(<a\b[^>]*\bdata-atlas-route="([^"]+)"[^>]*>)([^<]*)(<\/a>)/g, (_, open, route, text, close) => {
        const dest = socialDestination(route);
        return `${open}${escapeHtml(dest ? tr(dest.title, locale) : text)}${close}`;
      })
      .replace(/<h3>(Landmarks|Explore nearby and connected places|Sources|Bosses &amp; Encounters)<\/h3>/g, (_, heading) => `<h3>${escapeHtml(tr(heading.replace('&amp;', '&'), locale))}</h3>`);
  }

  const childDirectoryHtml = renderChildDirectoryHtml(basePath, entry, isHome, locale);
  const archiveShelf = atlasArchiveShelf(archiveCatalog, lore.id, { edition: loreEntry.edition, expansion: loreEntry.expansion, locale });
  const books = mergeBookLinks(placeBookIndex, lore.id).filter(book => {
    const href = `href="${bookPath(book.id, locale)}"`;
    return !loreHtml.includes(href) && !archiveShelf.includes(href);
  });
  const reading = books.length ? `<section><h3>${escapeHtml(tr('On the bookshelf', locale))}</h3>
    <ul>${books.map(book => `<li><a href="${escapeHtml(bookPath(book.id, locale))}">${escapeHtml(tr(book.title, locale))}</a>
      <p>${escapeHtml(tr(book.note, locale))}</p></li>`).join('')}</ul></section>` : '';
  const atlasSeoContent = overview
    ? `<article class="atlas-lore-index-article">${renderInstanceOverview(overview, locale)}${archiveShelf}${reading}
        <details class="instance-guide-story"><summary>${escapeHtml(tr('Full lore', locale))}</summary>${loreHtml}</details>${childDirectoryHtml}</article>`
    : `<article class="atlas-lore-index-article"><h2>${escapeHtml(lore.title)}</h2>${loreHtml}${archiveShelf}${reading}${childDirectoryHtml}</article>`;

  const desktopSwitcher = renderLanguageSwitcher({ basePath, locale, variant: 'atlas' });
  const mobileSwitcher = renderLanguageSwitcher({ basePath, locale, variant: 'overflow' });
  let html = template
    .replace(/<html\s+lang="[^"]*">/, `<html lang="${escapeHtml(locale)}">`)
    .replace(/^[ \t]*<meta name="description"[^>]*>\r?\n/m, '')
    .replace(/^[ \t]*<title>[^<]*<\/title>/m, socialHead.join('\n'));
  if (locale !== DEFAULT_LOCALE) {
    html = html
      .replace(/(<a\b[^>]*\bclass="[^"]*\batlas-brand\b[^"]*"[^>]*\bhref=")\//g, `$1${escapeHtml(localizePath('/', locale))}`)
      .replace(/\bhref="\/(tours|models|addon|store|library|videos|archives|gallery|wowguesser|play|merchandise|community|terms|privacy)\/(#analytics)?"/g, (_, segment, hash = '') => `href="${escapeHtml(localizePath(`/${segment}/`, locale))}${hash}"`)
      .replace('>Azeroth Archives</a>', `>${escapeHtml(archiveText('Azeroth Archives', locale))}</a>`);
  }
  if (html.includes('<!--LANGUAGE_SWITCHER-->')) {
    html = html.replace('<!--LANGUAGE_SWITCHER-->', () => desktopSwitcher);
  } else if (!html.includes('lang-switcher--atlas')) {
    html = html.replace('<a class="atlas-header-button atlas-library"', () => `${desktopSwitcher}\n      <a class="atlas-header-button atlas-library"`);
  }
  if (html.includes('<!--LANGUAGE_SWITCHER_MOBILE-->')) {
    html = html.replace('<!--LANGUAGE_SWITCHER_MOBILE-->', () => mobileSwitcher);
  } else if (!html.includes('lang-switcher-inline')) {
    html = html.replace(/(<div id="atlas-overflow"[^>]*>[\s\S]*?)(<\/div>)/, (_, inner, close) => `${inner}  ${mobileSwitcher}\n        ${close}`);
  }
  if (lore.travelAnswer) {
    html = html.replaceAll('>Read more lore</button>', `>${escapeHtml(atlasTravelLabels(locale).action)}</button>`);
  }
  return html
    .replace('<!--ATLAS_SEO_CONTENT-->', () => atlasSeoContent)
    .replace('<!--SITE_SEARCH_LINK-->', () => `<a href="${escapeHtml(localizePath('/search/', locale))}">${escapeHtml(searchCopy(locale).title)}</a>`)
    .replace('<h1 id="map-title"></h1>', () => `<h1 id="map-title">${escapeHtml(isHome ? tr('Great Dark Beyond', locale) : entryTitle)}</h1>`)
    .replace('<p id="map-description"></p>', () => `<p id="map-description">${escapeHtml(description)}</p>`)
    .replace('aria-label="Map location"></nav>', () => `aria-label="${escapeHtml(tr('Map location', locale))}">${breadcrumbs}</nav>`)
    .replace('id="location-lore" class=', () => `id="location-lore" data-route="${escapeHtml(loreEntry.hash)}" data-locale="${escapeHtml(locale)}" class=`)
    .replace('<p class="location-lore-context"></p>', () => `<p class="location-lore-context">${escapeHtml(lore.context || '')}</p>`)
    .replace('autofocus></h2>', () => `autofocus>${escapeHtml(lore.title)}</h2>`)
    .replace('<article class="location-lore-article"></article>', () => `<article class="location-lore-article">${loreHtml}</article>`);
}
