import { talentRoutes } from './talent-catalogue.js';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { archivePaths } from '../src/archives-catalog.js';
import { DEFAULT_LOCALE, LOCALES, localizePath } from '../src/i18n.js';
import { dataAtlasPath, faqPath, galleryPath, itemBrowsePath, itemComparePath, itemLootPath, searchPath, triviaPath, videoWatchPath } from '../src/library-paths.js';
import { loreVideos } from '../src/lore-videos.js';
import { itemBrowsePaths } from './item-browse-page.js';
import { newsPaths } from './atlas-news-page.js';
import { expansionReleasePaths } from './expansion-pages.js';
import { guideRoutes } from './guide-catalogue.js';
import { classPaths } from './class-catalogue.js';
import { itemPaths } from './items-page.js';
import { questChainPaths } from './quest-chains.js';
import { questHelpPaths } from './quest-help-content.js';
import { wowAchievementPaths } from './wow-achievements-page.js';

const editorialPaths = [
  dataAtlasPath, faqPath, triviaPath, ...questChainPaths, ...guideRoutes.keys(), ...talentRoutes.keys(), ...classPaths,
  ...itemPaths, ...newsPaths, ...expansionReleasePaths, ...wowAchievementPaths,
];
const localizedPaths = [
  ...archivePaths, galleryPath, ...questHelpPaths,
  ...loreVideos.map(video => videoWatchPath(video.id)),
];

const metaNames = [
  'description', 'keywords',
  'og:type', 'og:site_name', 'og:locale', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:type', 'og:image:alt',
  'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt',
];
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const unescape = value => value.replace(/&(amp|lt|gt|quot|#39);/g, (_, key) => entities[key]);

const attributes = tag => Object.fromEntries(
  Array.from(tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g),
    ([, name, double, single]) => [name.toLowerCase(), unescape(double ?? single)]),
);

function htmlTags(head, tag) {
  return Array.from(head.matchAll(new RegExp('<' + tag + '\\b[^>]*>', 'gi')), ([value]) => attributes(value));
}

export function inspectEditorialPage(html, { origin, basePath, locale = DEFAULT_LOCALE, localized = false, noindex = false }) {
  const path = localizePath(basePath, locale);
  const canonical = new URL(path, origin).href;
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? '';
  const problems = [];
  const byName = new Map();
  for (const tag of htmlTags(head, 'meta')) {
    const name = tag.name ?? tag.property;
    if (!name) continue;
    if (!byName.has(name)) byName.set(name, []);
    byName.get(name).push(tag.content);
  }
  const get = name => byName.get(name)?.[0];

  const titles = [...head.matchAll(/<title\b[^>]*>([^<]*)<\/title>/gi)];
  if (titles.length !== 1 || !titles[0][1].trim()) problems.push('expected one nonempty title');

  const links = htmlTags(head, 'link');
  const canonicalLinks = links.filter(link => link.rel === 'canonical');
  if (canonicalLinks.length !== 1 || canonicalLinks[0].href !== canonical) problems.push('wrong or duplicate canonical URL');
  const alternatives = links.filter(link => link.rel === 'alternate' && link.hreflang);
  if (localized) {
    const expected = [
      ...LOCALES.map(code => [code, new URL(localizePath(basePath, code), origin).href]),
      ['x-default', new URL(basePath, origin).href],
    ];
    const actual = new Map(alternatives.map(({ hreflang, href }) => [hreflang, href]));
    if (alternatives.length !== expected.length || expected.some(([code, href]) => actual.get(code) !== href)) {
      problems.push('missing or incorrect language alternates');
    }
  } else if (alternatives.length) {
    problems.push('English-only route declares language alternates');
  }

  for (const name of metaNames) {
    if (byName.get(name)?.length !== 1 || !get(name)?.trim()) {
      problems.push('expected one nonempty ' + name);
    }
  }
  if (get('og:url') !== canonical) problems.push('Open Graph URL differs from canonical');
  if (get('twitter:card') !== 'summary_large_image') problems.push('expected a large Twitter card');
  if (get('og:image') !== get('twitter:image')) problems.push('Twitter and Open Graph images differ');
  const robots = get('robots')?.toLowerCase().split(/[,\s]+/) ?? [];
  if (robots.includes('noindex') !== noindex) problems.push('unexpected indexing directive');

  const scripts = [...head.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs]) => attributes(attrs).type === 'application/ld+json');
  const structured = [];
  for (const [, , body] of scripts) {
    try {
      const data = JSON.parse(body);
      if (data['@context'] !== 'https://schema.org') problems.push('invalid JSON-LD context');
      structured.push(...(data['@graph'] ?? [data]));
    } catch {
      problems.push('invalid JSON-LD document');
    }
  }
  const page = structured.find(node => node?.url === canonical && [node['@type']].flat()
    .some(type => typeof type === 'string' && (type.endsWith('Page') || type === 'ImageGallery')));
  if (!page?.name || !page?.description || page.inLanguage !== locale) {
    problems.push('missing canonical page JSON-LD with name, description and language');
  }
  const breadcrumb = structured.find(node => node?.['@type'] === 'BreadcrumbList');
  const crumbs = breadcrumb?.itemListElement;
  if (!Array.isArray(crumbs) || crumbs.length < 2 || crumbs.some((crumb, index) =>
    crumb['@type'] !== 'ListItem' || crumb.position !== index + 1 || !crumb.name)
    || (crumbs.at(-1).item && crumbs.at(-1).item !== canonical)) {
    problems.push('missing or invalid JSON-LD breadcrumbs');
  }

  let image;
  try {
    image = new URL(get('og:image'));
    if (image.origin !== origin && image.protocol !== 'https:') throw new Error('insecure image URL');
  } catch {
    problems.push('image URL must be absolute and HTTPS');
  }
  return {
    problems,
    image,
    width: Number(get('og:image:width')),
    height: Number(get('og:image:height')),
    type: get('og:image:type'),
  };
}

export async function verifyEditorialDist(dist, origin) {
  if (!origin) {
    const home = await readFile(new URL('index.html', dist), 'utf8');
    const homeHead = home.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? '';
    origin = new URL(htmlTags(homeHead, 'link').find(link => link.rel === 'canonical')?.href).origin;
  }
  const pages = [
    ...editorialPaths.map(basePath => ({ basePath, locale: DEFAULT_LOCALE })),
    ...itemBrowsePaths().map(basePath => ({ basePath, locale: DEFAULT_LOCALE, sitemap: basePath === itemBrowsePath })),
    ...[itemLootPath, itemComparePath].map(basePath => ({ basePath, locale: DEFAULT_LOCALE, noindex: true })),
    ...LOCALES.flatMap(locale => [
      ...localizedPaths.map(basePath => ({ basePath, locale, localized: true })),
      { basePath: searchPath, locale, localized: true, noindex: true },
    ]),
  ];
  const sitemapByLocale = new Map(await Promise.all(LOCALES.map(async locale => {
    const xml = await readFile(new URL('sitemap-' + locale + '.xml', dist), 'utf8');
    return [locale, new Set(Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), ([, href]) => unescape(href)))];
  })));
  const images = new Map();
  const failures = [];
  let index = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (index < pages.length) {
      const page = pages[index++];
      const { basePath, locale, noindex } = page;
      const path = localizePath(basePath, locale);
      let html;
      try {
        html = await readFile(new URL('.' + path + 'index.html', dist), 'utf8');
      } catch {
        failures.push(path + ' — generated page is missing');
        continue;
      }
      const { problems, image, width, height, type } = inspectEditorialPage(html, { ...page, origin });
      const listed = sitemapByLocale.get(locale).has(new URL(path, origin).href);
      const expectedInSitemap = page.sitemap ?? !noindex;
      if (listed !== expectedInSitemap) {
        problems.push(expectedInSitemap ? 'canonical route is missing from sitemap' : 'unexpected route in sitemap');
      }
      if (image?.origin === origin) {
        const pathname = image.pathname;
        if (!images.has(pathname)) {
          const imagePath = fileURLToPath(new URL('.' + pathname, dist));
          images.set(pathname, sharp(imagePath).metadata().catch(() => null));
        }
        const file = await images.get(pathname);
        if (!file) {
          problems.push('preview image missing or invalid (' + pathname + ')');
        } else {
          if (file.width !== width || file.height !== height) problems.push('preview dimensions differ from metadata');
          const format = file.format === 'heif' && file.compression === 'av1' ? 'avif' : file.format;
          if (type !== 'image/' + format) problems.push('preview file type differs from metadata');
        }
      }
      if (problems.length) failures.push(path + ' — ' + problems.join(', '));
    }
  }));
  if (failures.length) {
    throw new Error('Editorial SEO verification failed for ' + failures.length + ' pages.\n  ' + failures.sort().slice(0, 20).join('\n  '));
  }
  return { pageCount: pages.length, localImageCount: images.size };
}
