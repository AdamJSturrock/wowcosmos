import { canonicalSocialEntries, socialDestination, socialDestinationForPath, socialPath } from '../src/social-catalog.js';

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
    `  <title>${escapeHtml(title)}</title>`,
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

  return template
    .replace(/^  <meta name="description"[^>]*>\r?\n/m, '')
    .replace(/^  <title>[^<]*<\/title>/m, socialHead.join('\n'))
    .replace('<h1 id="map-title"></h1>', () => `<h1 id="map-title">${escapeHtml(isHome ? 'Great Dark Beyond' : entry.title)}</h1>`)
    .replace('<p id="map-description"></p>', () => `<p id="map-description">${escapeHtml(entry.description)}</p>`);
}
