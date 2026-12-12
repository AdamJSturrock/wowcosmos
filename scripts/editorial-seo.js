import { escape } from '../src/cartography.js';
import { alternateLinksHtml, DEFAULT_LOCALE, localeMeta, localizePath, ogLocaleMetaHtml } from '../src/i18n.js';

const meta = (name, value, attribute = 'name') => `<meta ${attribute}="${name}" content="${escape(value)}">`;
const openGraph = (name, value) => meta(`og:${name}`, value, 'property');

function renderEditorialSocial({
  title, socialTitle = title, twitterTitle = socialTitle, description, url, image,
  locale = DEFAULT_LOCALE, localized = false, ogType = 'website',
}) {
  const imageUrl = new URL(image.path, url).href;
  return [
    openGraph('type', ogType),
    openGraph('site_name', 'WoWCosmos'),
    ...(localized ? ogLocaleMetaHtml(locale) : [openGraph('locale', localeMeta(locale).ogLocale)]),
    openGraph('title', socialTitle),
    openGraph('description', description),
    openGraph('url', url),
    openGraph('image', imageUrl),
    ...(image.type ? [openGraph('image:type', image.type)] : []),
    ...(image.width && image.height ? [
      openGraph('image:width', image.width),
      openGraph('image:height', image.height),
    ] : []),
    openGraph('image:alt', image.alt),
    meta('twitter:card', 'summary_large_image'),
    meta('twitter:title', twitterTitle),
    meta('twitter:description', description),
    meta('twitter:image', imageUrl),
    meta('twitter:image:alt', image.alt),
  ].join('\n  ');
}

const webPageTypes = new Set([
  'WebPage', 'AboutPage', 'CollectionPage', 'ContactPage', 'FAQPage', 'ImageGallery', 'ItemPage', 'ProfilePage', 'SearchResultsPage',
]);

function schemaNodes(schema) {
  const nodes = Array.isArray(schema) ? schema : schema['@graph'] ?? [schema];
  return nodes.map(({ '@context': context, ...node }) => node);
}

function types(node) {
  return Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
}

function renderEditorialSchema({
  title, schemaName = title, description, url, origin = new URL(url).origin, image, locale = DEFAULT_LOCALE,
  pageType = 'WebPage', schema = [], breadcrumbs = [], keywords = [], mainEntity,
}) {
  const nodes = schemaNodes(schema);
  const pageId = `${url}#webpage`;
  const existingPage = nodes.find(node => types(node).some(type => webPageTypes.has(type))
    && (node.url === url || node['@id'] === url || node['@id'] === pageId || (!node.url && !node['@id'])));
  const existingBreadcrumb = nodes.find(node => types(node).includes('BreadcrumbList'));
  const breadcrumbId = existingBreadcrumb?.['@id'] ?? `${url}#breadcrumb`;
  const imageUrl = image && new URL(image.schemaPath ?? image.path, url).href;
  const page = {
    '@type': pageType,
    '@id': pageId,
    url,
    name: schemaName,
    description,
    inLanguage: locale,
    isPartOf: { '@id': new URL('/#website', origin).href },
    ...(keywords.length ? { keywords } : {}),
    ...(mainEntity ? { mainEntity } : {}),
    ...(imageUrl ? { image: imageUrl } : {}),
    ...(existingBreadcrumb?.['@id'] || breadcrumbs.length > 1 ? { breadcrumb: { '@id': breadcrumbId } } : {}),
  };

  if (existingPage) {
    nodes[nodes.indexOf(existingPage)] = { ...page, ...existingPage };
  } else {
    nodes.push(page);
  }

  if (!existingBreadcrumb && breadcrumbs.length > 1) {
    nodes.push({
      '@type': 'BreadcrumbList',
      '@id': breadcrumbId,
      itemListElement: breadcrumbs.map(({ path, name }, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name,
        item: new URL(path, origin).href,
      })),
    });
  }
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replaceAll('<', '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

export function renderEditorialHead(options) {
  const { origin, path, title, description, locale = DEFAULT_LOCALE, localized = false, keywords = [], noindex = false } = options;
  const url = new URL(localized ? localizePath(path, locale) : path, origin).href;
  const page = { ...options, url };
  return [
    `<title>${escape(title)}</title>`,
    meta('description', description),
    ...(keywords.length ? [meta('keywords', keywords.join(', '))] : []),
    meta('robots', noindex ? 'noindex, follow' : 'max-image-preview:large'),
    `<link rel="canonical" href="${escape(url)}">`,
    ...(localized ? alternateLinksHtml(path, origin) : []),
    renderEditorialSocial(page),
    renderEditorialSchema(page),
  ].join('\n  ');
}
