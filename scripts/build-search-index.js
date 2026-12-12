import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { DEFAULT_LOCALE, LOCALES, localizePath, stripLocalePrefix, tr } from '../src/i18n.js';
import { modelsPath } from '../src/library-paths.js';
import { canonicalModelEntries } from '../src/model-slugs.js';
import { showcase3DAliases } from '../src/showcase-3d-manifest.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import { resolveModelOgMeta } from '../server/model-og.js';
import { questChainPages } from './quest-chains.js';
import { guideSearchChapters } from './guides-page.js';
import { searchResultEdition, searchResultType } from '../src/site-search.js';
import { itemPath, items } from '../src/items-data.js';
import { questGuides } from '../src/quest-help-links.js';

const sectionTypes = new Map([
  ['atlas', 'atlas'], ['faq', 'guide'], ['guides', 'guide'], ['talents', 'guide'], ['classes', 'guide'], ['expansions', 'guide'],
  ['quests', 'guide'], ['wow-achievements', 'guide'], ['gallery', 'gallery'],
  ['models', 'model'], ['videos', 'video'], ['tours', 'tour'], ['library', 'library'],
  ['archives', 'archive'], ['items', 'item'], ['news', 'news'],
]);
const entities = new Map(Object.entries({ amp: '&', apos: "'", quot: '"', lt: '<', gt: '>', nbsp: ' ' }));
const dayPattern = /^\d{4}-\d{2}-\d{2}(?=T|$)/;
const staticImagePattern = /^\/(?:social|src|covers|brand)\/[a-z0-9_./-]+\.(?:avif|webp|jpeg|jpg|png)$/i;
const genericImage = '/social/home.png';
const genericKeywords = new Set(['world of warcraft', 'warcraft lore', 'warcraft map', 'wowcosmos']);
const contentEditions = new Map([
  ...items.map(item => [itemPath(item), item.editions]),
  ...questGuides.map(quest => [quest.path, [...new Set(quest.maps.map(({ edition }) => edition))]]),
]);

function decode(value = '') {
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, key) => {
    const normalized = key.toLowerCase();
    if (normalized[0] !== '#') return entities.get(normalized) ?? entity;
    const hex = normalized[1] === 'x';
    const code = Number.parseInt(normalized.slice(hex ? 2 : 1), hex ? 16 : 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  });
}

function clean(value = '', length = Infinity) {
  const normalized = decode(value.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  if (normalized.length <= length) return normalized;
  const cropped = normalized.slice(0, length - 1);
  const boundary = cropped.lastIndexOf(' ');
  return `${boundary > length * 0.8 ? cropped.slice(0, boundary) : cropped}…`;
}

function attributes(markup) {
  return Object.fromEntries(Array.from(markup.matchAll(/([^\s=<>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g),
    ([, name, doubleQuoted, singleQuoted]) => [name.toLowerCase(), doubleQuoted ?? singleQuoted]));
}

function localPath(value, origin) {
  if (!value || value.startsWith('//')) return undefined;
  try {
    const url = new URL(decode(value), origin);
    if (url.origin === origin && !url.username && !url.password && !url.search && !url.hash
      && !url.pathname.startsWith('//')) return url.pathname;
  } catch {
    return undefined;
  }
}

function structuredNodes(head) {
  return Array.from(head.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi), ([, body]) => {
    try {
      const data = JSON.parse(body);
      return Array.isArray(data) ? data : data?.['@graph'] ?? [data];
    } catch {
      return [];
    }
  }).flat().filter(Boolean);
}

function metaTags(head) {
  const meta = new Map();
  for (const [tag] of head.matchAll(/<meta\b[^>]*>/gi)) {
    const { name, property, content } = attributes(tag);
    const key = (name || property)?.toLowerCase();
    if (key && content && !meta.has(key)) meta.set(key, content);
  }
  return meta;
}

function crawlablePaths(xml, origin) {
  return [...new Set(Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => localPath(url.trim(), origin))
    .filter(path => path?.endsWith('/')))];
}

function publicationDate(...values) {
  return values.map(value => typeof value === 'string' && dayPattern.exec(value)?.[0]).find(Boolean);
}

function textFrom(markup, pattern) {
  return markup.match(pattern)?.[1] || '';
}

function contextFrom(nodes) {
  const breadcrumbs = nodes.find(node => node['@type'] === 'BreadcrumbList')?.itemListElement;
  return Array.isArray(breadcrumbs) && breadcrumbs.length > 2 ? breadcrumbs.at(-2)?.name : undefined;
}

function pageImage(path, meta, origin) {
  const image = localPath(meta.get('og:image') || meta.get('twitter:image'), origin);
  if (image && staticImagePattern.test(image) && (path === '/' || image !== genericImage)) return image;
}

function shortTitle(value = '') {
  return clean(value, 140).replace(/\s+·\s+WoWCosmos$/i, '');
}

function fragmentRecord(page, id, title, description, keywords = '') {
  const anchorTitle = shortTitle(title);
  if (!id || !/^[a-z][a-z0-9-]*$/i.test(id) || !anchorTitle || anchorTitle === page.title) return undefined;
  return {
    url: `${page.url}#${id}`,
    title: anchorTitle,
    type: page.type,
    edition: page.edition,
    editions: page.editions,
    era: page.era,
    context: page.title,
    description: clean(description, 190) || undefined,
    keywords: clean(keywords, 200) || undefined,
  };
}

function innerResults(page, html, origin) {
  const path = stripLocalePrefix(page.url);
  const records = [];
  if (path === '/faq/') {
    for (const [, tag, summary, body] of html.matchAll(/(<details\b[^>]*\bdata-faq-answer\b[^>]*>)\s*<summary>([^<]+)<\/summary>([\s\S]*?)(?=<details\b[^>]*\bdata-faq-answer\b|$)/gi)) {
      const { id, 'data-terms': terms } = attributes(tag);
      const answer = textFrom(body, /<p\b[^>]*\bdata-faq-text\b[^>]*>([\s\S]*?)<\/p>/i);
      records.push(fragmentRecord(page, id, summary, answer, terms));
    }
  } else if (path.startsWith('/guides/')) {
    for (const { id, heading, paragraphs, table } of guideSearchChapters(path)) {
      records.push(fragmentRecord(page, id, heading, paragraphs?.[0] ?? table?.caption,
        table?.rows.map(([label]) => label).join(', ')));
    }
  }
  if (questChainPages.has(path)) {
    for (const [, tag, body] of html.matchAll(/(<li\b[^>]*\sdata-chain-step\s*=[^>]*>)([\s\S]*?)(?=<li\b[^>]*\sdata-chain-step\s*=|$)/gi)) {
      const { id } = attributes(tag);
      if (!/^step-\d+$/.test(id)) continue;
      const title = textFrom(body, /<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/i);
      const description = textFrom(body, /<p\b[^>]*>([\s\S]*?)<\/p>/i);
      records.push(fragmentRecord(page, id, title, description, [page.title, page.context].filter(Boolean).join(' ')));
    }
  }
  if (/^\/gallery\/(?:page\/[1-9][0-9]*\/)?$/.test(path)) {
    const seen = new Set();
    for (const [, tag, card] of html.matchAll(/(<li\s[^>]*\bdata-gallery-card\b[^>]*>)([\s\S]*?)<\/li>/gi)) {
      const title = shortTitle(textFrom(card, /<h2 class="gallery-card-title">([\s\S]*?)<\/h2>/i));
      const key = title.toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const imageTag = textFrom(card, /(<img class="gallery-card-img"[^>]*>)/i);
      const image = localPath(attributes(imageTag).src, origin);
      const { id } = attributes(tag);
      records.push({
        url: /^artwork-[a-z0-9-]+$/i.test(id ?? '') ? `${page.url}#${id}`
          : `${page.url}?${new URLSearchParams({ q: title })}`,
        title, type: 'gallery',
        image: image && staticImagePattern.test(image) ? image : undefined,
      });
    }
  }
  return records.filter(Boolean);
}

export function indexSearchPage(path, html, origin, atlasEntry, locale = DEFAULT_LOCALE) {
  const head = textFrom(html, /<head\b[^>]*>([\s\S]*?)<\/head>/i);
  const meta = metaTags(head);
  const canonical = Array.from(head.matchAll(/<link\b[^>]*>/gi), ([link]) => attributes(link))
    .find(link => link.rel === 'canonical');
  if (meta.get('robots')?.match(/\bnoindex\b/i) || localPath(canonical?.href, origin) !== path) return [];

  const basePath = stripLocalePrefix(path);
  const type = atlasEntry ? 'atlas' : searchResultType(basePath, sectionTypes.get(basePath.split('/')[1]) ?? 'site');
  const edition = basePath === '/' ? undefined : atlasEntry?.edition ?? searchResultEdition(basePath, type);
  const heading = textFrom(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const htmlTitle = textFrom(head, /<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = basePath === '/' ? 'WoWCosmos' : shortTitle(heading || meta.get('og:title') || htmlTitle);
  if (!title) return [];

  const nodes = structuredNodes(head);
  const questContext = questChainPages.get(basePath)?.title;
  const context = atlasEntry ? tr(atlasEntry.expansionName, locale) : (questContext || contextFrom(nodes));
  const date = publicationDate(meta.get('article:published_time'), ...nodes.flatMap(node => [node.datePublished, node.uploadDate]));
  const description = clean(meta.get('description') || meta.get('og:description') || '', 220);
  const keywords = clean((meta.get('keywords') || '').split(',')
    .map(keyword => keyword.trim())
    .filter(keyword => !genericKeywords.has(keyword.toLowerCase())).join(', '), 165);
  const record = {
    url: path, title, type, edition, editions: contentEditions.get(basePath),
    ...(atlasEntry?.placeId && {
      entity: atlasEntry.placeKind ? `${atlasEntry.placeKind}:${atlasEntry.placeId}` : atlasEntry.placeId,
      era: atlasEntry.expansion,
    }),
    description: description || undefined,
    image: pageImage(path, meta, origin),
    context: context !== title ? context : undefined,
    keywords: keywords || undefined,
    date,
  };
  return [record, ...innerResults(record, html, origin)];
}

function modelCatalog() {
  const aliases = new Map();
  for (const alias of Object.keys(showcase3DAliases)) {
    const slug = resolveModelOgMeta(alias)?.canonicalSlug;
    if (!slug) continue;
    if (!aliases.has(slug)) aliases.set(slug, []);
    aliases.get(slug).push(alias.replaceAll('-', ' '));
  }
  return canonicalModelEntries.map(({ slug }) => {
    const model = resolveModelOgMeta(slug);
    if (!model || model.canonicalSlug !== slug) throw new Error(`Search index cannot resolve model ${slug}`);
    return { slug, model, keywords: clean(aliases.get(slug)?.join(', '), 165) || undefined };
  });
}

function modelResults(catalog, locale) {
  return catalog.map(({ slug, model, keywords }) => {
    return {
      url: localizePath(`${modelsPath}${slug}/`, locale),
      title: model.name,
      type: 'model',
      context: [tr(model.categoryLabel, locale), model.instance, model.expansion].filter(Boolean).join(' · '),
      keywords,
    };
  });
}

async function renderRecords(output, paths, origin, atlas, locale) {
  const results = [];
  for (let offset = 0; offset < paths.length; offset += 48) {
    const batch = await Promise.all(paths.slice(offset, offset + 48).map(async path => {
      const html = await readFile(new URL(`${path.slice(1)}index.html`, output), 'utf8');
      return indexSearchPage(path, html, origin, atlas.get(stripLocalePrefix(path)), locale);
    }));
    results.push(...batch.flat());
  }
  return results;
}

async function buildThumbnails(output, records) {
  const directory = new URL('search-thumbnails/', output);
  await mkdir(directory, { recursive: true });
  const paths = new Set(records.map(record => record.image).filter(Boolean)).values();
  const thumbnails = new Map();
  const written = new Set();
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (const path of paths) {
      let preview;
      try {
        const original = await readFile(new URL(path.slice(1), output));
        preview = await sharp(original).resize(224, 140, { fit: 'cover' }).webp({ quality: 74 }).toBuffer();
      } catch {
        continue;
      }
      const name = createHash('sha256').update(preview).digest('hex').slice(0, 24) + '.webp';
      if (!written.has(name)) {
        written.add(name);
        await writeFile(new URL(name, directory), preview);
      }
      thumbnails.set(path, `/search-thumbnails/${name}`);
    }
  }));
  return thumbnails;
}

export async function buildSearchIndexes(output, origin) {
  const canonicalOrigin = new URL(origin).origin;
  const directory = new URL('search-index/', output);
  const atlas = new Map(canonicalSocialEntries().map(entry => [socialPath(entry), entry]));
  const models = modelCatalog();
  const paths = new Map(await Promise.all(LOCALES.map(async locale => {
    const xml = await readFile(new URL(`sitemap-${locale}.xml`, output), 'utf8');
    return [locale, crawlablePaths(xml, canonicalOrigin)];
  })));
  const englishPaths = paths.get(DEFAULT_LOCALE);
  const englishRecords = await renderRecords(output, englishPaths, canonicalOrigin, atlas, DEFAULT_LOCALE);
  const indexes = new Map();
  await mkdir(directory, { recursive: true });
  for (const locale of LOCALES) {
    const available = paths.get(locale);
    const localizedPaths = new Set(available.map(stripLocalePrefix));
    const records = locale === DEFAULT_LOCALE ? englishRecords : [
      ...await renderRecords(output, available, canonicalOrigin, atlas, locale),
      ...englishRecords.filter(record => !localizedPaths.has(record.url.split(/[?#]/u)[0]))
        .map(record => ({ ...record, lang: DEFAULT_LOCALE })),
    ];
    const documents = [...records, ...modelResults(models, locale)];
    const unique = new Map(documents.map(record => [record.url, record]));
    if (unique.size !== documents.length) throw new Error(`Duplicate search URLs for ${locale}`);
    indexes.set(locale, documents);
  }
  const thumbnails = await buildThumbnails(output, [...indexes.values()].flat());
  const counts = {};
  for (const [locale, documents] of indexes) {
    const indexed = documents.map(record => ({ ...record, image: thumbnails.get(record.image) }));
    await writeFile(new URL(`${locale}.json`, directory), JSON.stringify(indexed));
    counts[locale] = indexed.length;
  }
  return counts;
}
