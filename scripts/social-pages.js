import { canonicalSocialEntries, socialDestination, socialDestinationForPath, socialEntries, socialPath } from '../src/social-catalog.js';
import { locationLore, locationPageTitle, renderLocationLore } from '../src/location-lore.js';

export const productionOrigin = 'https://wowcosmos.com';
export const socialCardWidth = 1200;
export const socialCardHeight = 630;

const cards = new Map();
for (const entry of canonicalSocialEntries()) {
  const path = socialImagePath(entry);
  if (!cards.has(path)) cards.set(path, entry);
}

export function socialImagePath(entry) {
  return `/social/${entry.cardKey}.png`;
}

export function socialPageForPath(path) {
  return socialDestinationForPath(path);
}

export const legacyAtlasPaths = Object.fromEntries(socialEntries()
  .filter(entry => entry.hash).map(entry => [entry.key, socialPath(entry)]));

export function socialCardForPath(path) {
  return cards.get(path);
}

export function socialCards() {
  return cards.entries();
}

const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = value => value.replace(/[&<>"']/g, character => htmlEntities[character]);

export function renderSocialPage(template, entry = socialDestination(''), origin = productionOrigin) {
  const isHome = !entry.hash;
  const title = isHome ? 'WoWCosmos · A World of Warcraft atlas' : `${entry.title}${(entry.expansionLogo || entry.mapSubject) ? ` · ${entry.expansionName}` : ''} · WoWCosmos`;
  const canonical = new URL(socialPath(entry), origin).href;
  const image = new URL(socialImagePath(entry), origin).href;
  const imageAlt = isHome ? 'The WoWCosmos crest above the full Retail Great Dark Beyond galaxy map' :
    entry.artLayout === 'panorama' ? `${entry.title} in ${entry.expansionName} on WoWCosmos` : `${entry.cardTitle || entry.title} on the WoWCosmos atlas`;
  const meta = (attribute, name, value) => `  <meta ${attribute}="${name}" content="${escapeHtml(value)}">`;
  const socialHead = [
    `  <title>${escapeHtml(locationPageTitle(entry))}</title>`,
    meta('name', 'description', entry.description),
    `  <link rel="canonical" href="${escapeHtml(canonical)}">`,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', 'WoWCosmos'),
    meta('property', 'og:title', title),
    meta('property', 'og:description', entry.description),
    meta('property', 'og:url', canonical),
    meta('property', 'og:image', image),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', String(socialCardWidth)),
    meta('property', 'og:image:height', String(socialCardHeight)),
    meta('property', 'og:image:alt', imageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', entry.description),
    meta('name', 'twitter:image', image),
    meta('name', 'twitter:image:alt', imageAlt),
  ];
  if (!isHome) socialHead.unshift('  <base href="/">', meta('name', 'atlas-route', entry.hash));

  const loreEntry = isHome ? socialDestination('#retail/worlds') : entry;
  const lore = locationLore(loreEntry);
  const ancestors = ['/'];
  const segments = socialPath(entry).split('/').filter(Boolean);
  for (let depth = 1; depth < segments.length; depth++) ancestors.push('/' + segments.slice(0, depth).join('/') + '/');
  const breadcrumbs = isHome ? '' : ancestors.map(path => {
    const ancestor = socialDestinationForPath(path);
    if (!ancestor) return '';
    return `<a href="${escapeHtml(path)}">${escapeHtml(ancestor.hash ? ancestor.title : 'Worlds')}</a><span aria-hidden="true">›</span>`;
  }).join('') + `<span aria-current="page">${escapeHtml(entry.title)}</span>`;
  return template
    .replace(/^  <meta name="description"[^>]*>\r?\n/m, '')
    .replace(/^  <title>[^<]*<\/title>/m, socialHead.join('\n'))
    .replace('<h1 id="map-title"></h1>', () => `<h1 id="map-title">${escapeHtml(isHome ? 'Great Dark Beyond' : entry.title)}</h1>`)
    .replace('<p id="map-description"></p>', () => `<p id="map-description">${escapeHtml(entry.description)}</p>`)
    .replace('aria-label="Map location"></nav>', () => `aria-label="Map location">${breadcrumbs}</nav>`)
    .replace('id="location-lore" class=', () => `id="location-lore" data-route="${escapeHtml(loreEntry.hash)}" class=`)
    .replace('<p class="location-lore-context"></p>', () => `<p class="location-lore-context">${escapeHtml(lore.context || '')}</p>`)
    .replace('autofocus></h2>', () => `autofocus>${escapeHtml(lore.title)}</h2>`)
    .replace('<article class="location-lore-article"></article>', () => `<article class="location-lore-article">${renderLocationLore(lore)}</article>`);
}
