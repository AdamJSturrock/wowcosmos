import {
  OG_ALIASES,
  OG_BACKDROPS,
  OG_BOSSES,
  OG_CANONICAL_OVERRIDES,
  OG_CATEGORIES,
  OG_EXPANSIONS,
  OG_INSTANCES,
  OG_SHOWCASE,
  OG_SUBMODELS,
} from './model-og-index.js';
import { modelAtlasPath } from '../src/library-paths.js';
import { itemPageForModel } from '../src/items-data.js';

export const CANONICAL_ORIGIN = 'https://wowcosmos.com';
export const MODEL_OG_CDN_BASE = 'https://models.wowcosmos.com/og';
export const MODEL_CDN_BASE = 'https://models.wowcosmos.com';
export const MODEL_DOSSIER_MANIFEST = '/models-dossier.json';
export const MODEL_OG_IMAGE_RE = /^\/og\/model\/([a-z0-9-]+)\.(jpg|jpeg|png|svg)$/i;
export const MODELS_PAGE_RE = /^(\/(?:fr|es|de|it))?\/models(?:\/(?:index\.html)?)?$/;
export const MODELS_SLUG_RE = /^(\/(?:fr|es|de|it))?\/models\/([a-z0-9-]+)(\/?)$/i;
export const MODELS_ALIAS_RE = MODELS_SLUG_RE;

const RESERVED_MODEL_SUBPATHS = new Set(['embed', 'embed-docs', 'index', 'index.html']);
const SUPPORTED_LOCALES = ['en', 'fr', 'es', 'de', 'it'];

const CATEGORY_LABELS = {
  raid: 'Raid Boss',
  dungeon: 'Dungeon Boss',
  hero: 'Character Saga Hero',
  weapon: 'Legendary Weapon',
  mount: 'Iconic Mount',
  'world-boss': 'World Boss',
  starship: 'Warcraft Starship',
  monument: 'Warcraft Monument',
};

// Build reverse lookup: clean boss slug -> numeric bossId string
const OG_SLUG_TO_BOSS = new Map();
for (const [bossId, tuple] of Object.entries(OG_BOSSES)) {
  const slug = tuple[5];
  if (slug) OG_SLUG_TO_BOSS.set(slug, bossId);
}

export function categoryDisplayLabel(category) {
  return CATEGORY_LABELS[category] || '3D Model';
}

export function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function trimMetaText(text, maxLen = 158) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const idx = cut.lastIndexOf(' ');
  return `${(idx > 60 ? cut.slice(0, idx) : cut).replace(/[,;:\s]+$/, '')}...`;
}

function buildMetaRecord({
  id,
  canonicalSlug,
  param,
  ogId,
  parentOgId = '',
  kind,
  name,
  category,
  expansion,
  instance,
  backdropTuple,
  parentName = '',
}) {
  const [backdropId, accentHex, bgHex] = backdropTuple || ['azeroth-sanctuary', '#efc98e', '#13111c'];
  const categoryLabel = categoryDisplayLabel(category);
  const subtitleParts = [];
  if (parentName && parentName !== name) subtitleParts.push(parentName);
  if (instance) subtitleParts.push(instance);
  else subtitleParts.push(categoryLabel);
  if (expansion) subtitleParts.push(expansion);

  return {
    id,
    canonicalSlug: canonicalSlug || id,
    param: param || id,
    ogId: ogId || id,
    parentOgId: parentOgId || ogId || id,
    kind,
    name,
    subtitle: subtitleParts.join(' · '),
    category,
    categoryLabel,
    expansion: expansion || '',
    instance: instance || '',
    backdropId,
    accentHex,
    bgHex,
  };
}

/**
 * Resolve any model identifier (boss-1636, 1636, the-lich-king, boss-154-1,
 * arthas-lich-king, lich-king, vindicaar, dalaran, etc.) into normalized OG & SEO metadata.
 * Returns null if the identifier does not exist in the catalog.
 */
export function resolveModelOgMeta(rawId, variant = null) {
  if (rawId == null) return null;
  const cleaned = String(rawId).trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!cleaned || cleaned.length > 120) return null;

  const variantNum = Math.max(0, Number.parseInt(String(variant || 0), 10) || 0);

  // 1. Check showcase aliases & direct showcase slugs
  const aliased = Object.hasOwn(OG_ALIASES, cleaned) ? OG_ALIASES[cleaned] : cleaned;
  if (Object.hasOwn(OG_SHOWCASE, aliased)) {
    const tuple = OG_SHOWCASE[aliased];
    const [name, catIdx, expIdx, bdIdx, instIdx = 0] = tuple;
    const canonicalSlug = (OG_CANONICAL_OVERRIDES && Object.hasOwn(OG_CANONICAL_OVERRIDES, aliased))
      ? OG_CANONICAL_OVERRIDES[aliased]
      : aliased;
    return buildMetaRecord({
      id: aliased,
      canonicalSlug,
      param: aliased,
      ogId: aliased,
      kind: 'showcase',
      name,
      category: OG_CATEGORIES[catIdx] || 'hero',
      expansion: OG_EXPANSIONS[expIdx] || '',
      instance: OG_INSTANCES[instIdx] || '',
      backdropTuple: OG_BACKDROPS[bdIdx],
    });
  }

  // 2. Check clean canonical boss slugs (e.g. 'the-lich-king', 'ragnaros-firelands', 'cthun')
  if (OG_SLUG_TO_BOSS.has(cleaned)) {
    const bossNum = OG_SLUG_TO_BOSS.get(cleaned);
    const parentTuple = OG_BOSSES[bossNum];
    if (parentTuple) {
      const [name, catIdx, expIdx, instIdx, bdIdx, bossSlug] = parentTuple;
      if (variantNum > 0) {
        const subKey = `${bossNum}-${variantNum}`;
        if (Object.hasOwn(OG_SUBMODELS, subKey)) {
          const [subName] = OG_SUBMODELS[subKey];
          return buildMetaRecord({
            id: `boss-${subKey}`,
            canonicalSlug: bossSlug || cleaned,
            param: `boss-${subKey}`,
            ogId: `boss-${bossNum}`,
            parentOgId: `boss-${bossNum}`,
            kind: 'boss',
            name: subName,
            parentName: name,
            category: OG_CATEGORIES[catIdx] || 'raid',
            expansion: OG_EXPANSIONS[expIdx] || '',
            instance: OG_INSTANCES[instIdx] || '',
            backdropTuple: OG_BACKDROPS[bdIdx],
          });
        }
      }
      return buildMetaRecord({
        id: `boss-${bossNum}`,
        canonicalSlug: bossSlug || cleaned,
        param: `boss-${bossNum}`,
        ogId: `boss-${bossNum}`,
        kind: 'boss',
        name,
        category: OG_CATEGORIES[catIdx] || 'raid',
        expansion: OG_EXPANSIONS[expIdx] || '',
        instance: OG_INSTANCES[instIdx] || '',
        backdropTuple: OG_BACKDROPS[bdIdx],
      });
    }
  }

  // 3. Check boss IDs: boss-1636, 1636, boss-154-1, 154-1, or boss-154 + variant=1
  const bossMatch = /^(?:boss-)?(\d+)(?:-(\d+))?$/.exec(cleaned);
  if (bossMatch) {
    const bossNum = bossMatch[1];
    const subIdx = variant == null && bossMatch[2] != null ? Number.parseInt(bossMatch[2], 10) : variantNum;

    if (subIdx > 0) {
      const subKey = `${bossNum}-${subIdx}`;
      if (Object.hasOwn(OG_SUBMODELS, subKey)) {
        const [subName, parentId] = OG_SUBMODELS[subKey];
        const parentTuple = OG_BOSSES[parentId];
        if (parentTuple) {
          const [parentName, catIdx, expIdx, instIdx, bdIdx, bossSlug] = parentTuple;
          return buildMetaRecord({
            id: `boss-${subKey}`,
            canonicalSlug: bossSlug || `boss-${parentId}`,
            param: `boss-${subKey}`,
            ogId: `boss-${parentId}`,
            parentOgId: `boss-${parentId}`,
            kind: 'boss',
            name: subName,
            parentName,
            category: OG_CATEGORIES[catIdx] || 'raid',
            expansion: OG_EXPANSIONS[expIdx] || '',
            instance: OG_INSTANCES[instIdx] || '',
            backdropTuple: OG_BACKDROPS[bdIdx],
          });
        }
      }
    }

    if (Object.hasOwn(OG_BOSSES, bossNum)) {
      const [name, catIdx, expIdx, instIdx, bdIdx, bossSlug] = OG_BOSSES[bossNum];
      return buildMetaRecord({
        id: `boss-${bossNum}`,
        canonicalSlug: bossSlug || `boss-${bossNum}`,
        param: `boss-${bossNum}`,
        ogId: `boss-${bossNum}`,
        kind: 'boss',
        name,
        category: OG_CATEGORIES[catIdx] || 'raid',
        expansion: OG_EXPANSIONS[expIdx] || '',
        instance: OG_INSTANCES[instIdx] || '',
        backdropTuple: OG_BACKDROPS[bdIdx],
      });
    }
  }

  return null;
}

function localeFromPrefix(prefix) {
  const clean = String(prefix || '').replace(/^\/+|\/+$/g, '').toLowerCase();
  return SUPPORTED_LOCALES.includes(clean) ? clean : 'en';
}

/**
 * Route incoming `/models/<slug>/` (or localized) requests:
 * - Canonical slug with trailing slash -> `{ action: 'render', meta, locale, localePrefix, basePath, canonicalPath }`
 * - Alias, boss-ID slug, or missing trailing slash -> `{ action: 'redirect', meta, location }` (301 to canonical `/models/<slug>/`)
 * - Reserved subpath (`embed`, `embed-docs`) or unknown slug -> `null`
 */
export function resolveModelPageRoute(url) {
  const match = MODELS_SLUG_RE.exec(url.pathname);
  if (!match) return null;
  const localePrefix = match[1]?.toLowerCase() || '';
  const rawSlug = match[2].toLowerCase();
  if (RESERVED_MODEL_SUBPATHS.has(rawSlug)) return null;

  const variantParam = url.searchParams.get('variant');
  const meta = resolveModelOgMeta(rawSlug, variantParam);
  if (!meta) return null;

  const canonicalPath = `${localePrefix}/models/${meta.canonicalSlug}/`;
  const locale = localeFromPrefix(localePrefix);

  if (url.pathname !== canonicalPath) {
    const target = new URL(canonicalPath, url.origin);
    for (const [k, v] of url.searchParams.entries()) {
      if (k !== 'model' && k !== 'boss') target.searchParams.append(k, v);
    }
    // A legacy submodel suffix is absent from the canonical boss path.
    if (variantParam == null && meta.kind === 'boss') {
      const submodelIndex = /^boss-\d+-(\d+)$/.exec(meta.param)?.[1];
      if (submodelIndex) target.searchParams.set('variant', submodelIndex);
    }
    return {
      action: 'redirect',
      meta,
      locale,
      localePrefix,
      location: target.toString(),
    };
  }

  return {
    action: 'render',
    meta,
    locale,
    localePrefix,
    basePath: `${localePrefix}/models/`,
    canonicalPath,
  };
}

/**
 * Legacy helper kept for backward compatibility: returns a redirect object when
 * `/models/<slug>` is a non-canonical alias or missing trailing slash.
 */
export function resolveModelsAliasRedirect(url) {
  const route = resolveModelPageRoute(url);
  if (route && route.action === 'redirect') {
    return { meta: route.meta, location: route.location };
  }
  return null;
}

/**
 * Resolve model OG metadata for a legacy `/models/?model=<id>` (or localized) request.
 */
export function resolveModelsPageRequestMeta(url) {
  const match = MODELS_PAGE_RE.exec(url.pathname);
  if (!match) return null;
  const localePrefix = match[1] || '';
  const rawModel = url.searchParams.get('model') || url.searchParams.get('boss');
  if (!rawModel) return null;
  const meta = resolveModelOgMeta(rawModel, url.searchParams.get('variant'));
  if (!meta) return null;
  return {
    meta,
    locale: localeFromPrefix(localePrefix),
    localePrefix,
    pathname: `${localePrefix}/models/`,
    canonicalPath: `${localePrefix}/models/${meta.canonicalSlug}/`,
  };
}

function replaceMetaTag(html, regex, replacement) {
  if (regex.test(html)) {
    return html.replace(regex, () => replacement);
  }
  return html.replace(/<\/head>/i, () => `  ${replacement}\n</head>`);
}

function formatHeightDisplay(meters) {
  const m = Number(meters);
  if (!Number.isFinite(m) || m <= 0) return '';
  const feet = Math.round(m * 3.28084);
  const mStr = m >= 100 ? Math.round(m).toLocaleString('en-US') : m.toFixed(1);
  return `${mStr}m (${feet.toLocaleString('en-US')} ft)`;
}

/**
 * Render the crawlable, styled SSR HTML for `<section id="model-dossier">`.
 */
export function renderModelDossierHtml(meta, dossier, { localePrefix = '', origin = CANONICAL_ORIGIN } = {}) {
  const modelsBase = `${localePrefix}/models/`;
  const atlasHref = modelAtlasPath(dossier, localePrefix.slice(1));
  const itemHref = !localePrefix && itemPageForModel(meta.canonicalSlug);
  const tourHref = dossier?.tourId ? `${localePrefix}/tours/${encodeURIComponent(dossier.tourId)}/` : '';
  const wikiUrl = dossier?.wiki
    ? `https://warcraft.wiki.gg/wiki/${encodeURIComponent(dossier.wiki)}`
    : `https://warcraft.wiki.gg/wiki/${encodeURIComponent(String(meta.name || '').replace(/\s+/g, '_'))}`;

  const eyebrow = [meta.categoryLabel, dossier?.era || meta.expansion].filter(Boolean).join(' · ');
  const loreText = dossier?.lore
    || (meta.subtitle
      ? `Inspect ${meta.name} (${meta.subtitle}) in full interactive 3D on WoWCosmos, complete with skeletal animations, Warcraft chamber backdrops, Borderlands comic splash mode, and true-scale comparisons.`
      : `Inspect ${meta.name} in full interactive 3D on WoWCosmos with live skeletal animations, lighting presets, and true-scale comparisons.`);

  const heightStr = formatHeightDisplay(dossier?.height);
  const anims = Array.isArray(dossier?.anims) ? dossier.anims : [];
  const emitters = Number(dossier?.emitters || 0);
  const related = Array.isArray(dossier?.related) ? dossier.related : [];
  const compareTarget = meta.canonicalSlug === 'anduin-high-king' ? 'deathwing-cataclysm' : 'anduin-high-king';
  const compareLabel = compareTarget === 'anduin-high-king' ? 'Compare vs Human' : 'Compare vs Deathwing';

  const factsRows = [
    meta.categoryLabel ? `<div class="model-dossier-fact"><dt>Category</dt><dd>${escapeHtmlAttr(meta.categoryLabel)}</dd></div>` : '',
    (dossier?.era || meta.expansion) ? `<div class="model-dossier-fact"><dt>Expansion Era</dt><dd>${escapeHtmlAttr(dossier?.era || meta.expansion)}</dd></div>` : '',
    (dossier?.origin || meta.instance) ? `<div class="model-dossier-fact"><dt>Origin</dt><dd>${escapeHtmlAttr(dossier?.origin || meta.instance)}</dd></div>` : '',
    dossier?.faction ? `<div class="model-dossier-fact"><dt>${meta.kind === 'boss' ? 'Instance' : 'Affiliation'}</dt><dd>${escapeHtmlAttr(dossier.faction)}</dd></div>` : '',
    heightStr ? `<div class="model-dossier-fact"><dt>True Warcraft Scale</dt><dd><span>${escapeHtmlAttr(heightStr)}</span> <button type="button" class="model-dossier-inline-btn" data-dossier-compare="${escapeHtmlAttr(compareTarget)}">${escapeHtmlAttr(compareLabel)}</button></dd></div>` : '',
    anims.length ? `<div class="model-dossier-fact"><dt>Animations (${anims.length})</dt><dd class="model-dossier-pills">${anims.map(a => `<span class="model-dossier-pill">${escapeHtmlAttr(a)}</span>`).join('')}</dd></div>` : `<div class="model-dossier-fact"><dt>Model Type</dt><dd>Static 3D Display</dd></div>`,
    emitters > 0 ? `<div class="model-dossier-fact"><dt>Particle FX</dt><dd>${emitters} live M2 emitter${emitters === 1 ? '' : 's'}</dd></div>` : '',
  ].filter(Boolean).join('\n          ');

  const relatedHtml = related.length
    ? `
      <div class="model-dossier-related" data-dossier-related>
        <h3 class="model-dossier-subhead">Related 3D Models</h3>
        <div class="model-dossier-related-grid">
          ${related.map(rel => `
          <a class="model-dossier-rel-card" href="${escapeHtmlAttr(`${modelsBase}${rel.s}/`)}" data-dossier-rel-slug="${escapeHtmlAttr(rel.s)}">
            <span class="model-dossier-rel-name">${escapeHtmlAttr(rel.n)}</span>
            <span class="model-dossier-rel-cat">${escapeHtmlAttr(categoryDisplayLabel(rel.c))}</span>
          </a>`).join('')}
        </div>
      </div>`
    : '';

  return `<section id="model-dossier" class="model-dossier" data-model-dossier data-dossier-slug="${escapeHtmlAttr(meta.canonicalSlug)}" aria-labelledby="dossier-heading">
    <div class="model-dossier-inner">
      <header class="model-dossier-head">
        <span class="model-dossier-eyebrow" data-dossier-eyebrow>${escapeHtmlAttr(eyebrow)}</span>
        <h2 id="dossier-heading" class="model-dossier-title" data-dossier-title>${escapeHtmlAttr(meta.name)}</h2>
        ${dossier?.title ? `<p class="model-dossier-epithet" data-dossier-epithet>${escapeHtmlAttr(dossier.title)}</p>` : `<p class="model-dossier-epithet" data-dossier-epithet hidden></p>`}
        ${dossier?.tagline ? `<blockquote class="model-dossier-tagline" data-dossier-tagline>&ldquo;${escapeHtmlAttr(dossier.tagline)}&rdquo;</blockquote>` : `<blockquote class="model-dossier-tagline" data-dossier-tagline hidden></blockquote>`}
      </header>

      <div class="model-dossier-grid">
        <article class="model-dossier-story">
          <h3 class="model-dossier-subhead">Warcraft Lore</h3>
          <p class="model-dossier-lore" data-dossier-lore>${escapeHtmlAttr(loreText)}</p>
          <div class="model-dossier-links" data-dossier-links>
            <a class="model-dossier-link model-dossier-link--primary" href="${escapeHtmlAttr(atlasHref)}">Explore in Atlas &rarr;</a>
            ${itemHref ? `<a class="model-dossier-link" href="${escapeHtmlAttr(itemHref)}">How to get it</a>` : ''}
            ${tourHref ? `<a class="model-dossier-link model-dossier-link--tour" href="${escapeHtmlAttr(tourHref)}">Listen to Audio Tour: ${escapeHtmlAttr(dossier.tourTitle || 'Story')}</a>` : ''}
            <a class="model-dossier-link" href="${escapeHtmlAttr(wikiUrl)}" target="_blank" rel="noopener noreferrer">Warcraft Wiki &nearr;</a>
            <button type="button" class="model-dossier-link" data-dossier-embed>Embed 3D Model</button>
          </div>
        </article>

        <aside class="model-dossier-specs">
          <h3 class="model-dossier-subhead">3D Model Dossier</h3>
          <dl class="model-dossier-facts" data-dossier-facts>
          ${factsRows}
          </dl>
        </aside>
      </div>
      ${relatedHtml}
    </div>
  </section>`;
}

/**
 * Rewrite `<title>`, `<meta name="description">`, `<link rel="canonical">`,
 * 5-locale `hreflang` alternates, Open Graph, Twitter Card, JSON-LD (`3DModel` + `BreadcrumbList`),
 * stage `<h1>` / badges, and full SSR Lore Dossier on the `/models/` HTML document
 * for a specific 3D model.
 */
export function rewriteModelsPageOgHtml(
  html,
  meta,
  { pathname = '/models/', origin = CANONICAL_ORIGIN, locale = 'en', dossier = null } = {},
) {
  if (!meta || typeof html !== 'string') return html;

  const cleanOrigin = String(origin || CANONICAL_ORIGIN).replace(/\/+$/, '');
  const localePrefix = locale && locale !== 'en'
    ? `/${locale}`
    : (/^\/(fr|es|de|it)\//.test(pathname) ? pathname.slice(0, 3) : '');
  const activeLocale = localeFromPrefix(localePrefix);

  const canonicalPath = `${localePrefix}/models/${encodeURIComponent(meta.canonicalSlug)}/`;
  const pageUrl = `${cleanOrigin}${canonicalPath}`;
  const ogImageUrl = `${cleanOrigin}/og/model/${encodeURIComponent(meta.ogId)}.jpg`;

  const titleText = `${meta.name} · Interactive 3D Model & Lore · WoWCosmos`;
  const ogTitleText = `${meta.name} · Interactive 3D Model · WoWCosmos`;
  const loreLead = dossier?.lore ? trimMetaText(dossier.lore, 156) : '';
  const metaDesc = loreLead
    || (meta.subtitle
      ? `Inspect ${meta.name} (${meta.subtitle}) in interactive 3D with animations, Warcraft chamber backdrops, lore dossier, and 360-degree turntable on WoWCosmos.`
      : `Inspect ${meta.name} in interactive 3D with animations, Warcraft chamber backdrops, lore dossier, and 360-degree turntable on WoWCosmos.`);
  const ogDesc = loreLead
    || (meta.subtitle
      ? `Inspect ${meta.name} (${meta.subtitle}) in interactive 3D with live animations, lore dossier, and Borderlands splash art on WoWCosmos.`
      : `Inspect ${meta.name} in interactive 3D with live animations, lore dossier, and Borderlands splash art on WoWCosmos.`);
  const imageAlt = `${meta.name} Borderlands comic splash 3D model preview on WoWCosmos`;

  let out = html;
  out = replaceMetaTag(out, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(titleText)}</title>`);
  out = replaceMetaTag(out, /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escapeHtmlAttr(metaDesc)}">`);
  out = replaceMetaTag(out, /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeHtmlAttr(pageUrl)}">`);

  // Rewrite all 5 locale hreflang alternates + x-default to point at this model's clean slug URL
  const alternateTags = [
    ...SUPPORTED_LOCALES.map(code => {
      const pfx = code === 'en' ? '' : `/${code}`;
      const href = `${cleanOrigin}${pfx}/models/${encodeURIComponent(meta.canonicalSlug)}/`;
      return `  <link rel="alternate" hreflang="${code}" href="${escapeHtmlAttr(href)}">`;
    }),
    `  <link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(`${cleanOrigin}/models/${encodeURIComponent(meta.canonicalSlug)}/`)}">`,
  ].join('\n');
  out = out.replace(/(?:^[ \t]*<link\s+rel="alternate"\s+hreflang="[^"]+"\s+href="[^"]+"\s*\/?>\r?\n?)+/gm, () => `${alternateTags}\n`);

  out = replaceMetaTag(out, /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeHtmlAttr(ogTitleText)}">`);
  out = replaceMetaTag(out, /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escapeHtmlAttr(ogDesc)}">`);
  out = replaceMetaTag(out, /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escapeHtmlAttr(pageUrl)}">`);
  out = replaceMetaTag(out, /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}">`);
  out = replaceMetaTag(out, /<meta\s+property="og:image:type"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image:type" content="image/jpeg">`);
  out = replaceMetaTag(out, /<meta\s+property="og:image:width"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image:width" content="1200">`);
  out = replaceMetaTag(out, /<meta\s+property="og:image:height"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image:height" content="630">`);
  out = replaceMetaTag(out, /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image:alt" content="${escapeHtmlAttr(imageAlt)}">`);

  out = replaceMetaTag(out, /<meta\s+name="twitter:card"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:card" content="summary_large_image">`);
  out = replaceMetaTag(out, /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escapeHtmlAttr(ogTitleText)}">`);
  out = replaceMetaTag(out, /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${escapeHtmlAttr(ogDesc)}">`);
  out = replaceMetaTag(out, /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}">`);
  out = replaceMetaTag(out, /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image:alt" content="${escapeHtmlAttr(imageAlt)}">`);

  // Replace JSON-LD with model-specific 3DModel + BreadcrumbList @graph
  const homeUrl = `${cleanOrigin}${localePrefix || ''}/`;
  const modelsIndexUrl = `${cleanOrigin}${localePrefix}/models/`;
  const modelSchema = {
    '@type': '3DModel',
    name: meta.name,
    description: dossier?.lore || metaDesc,
    url: pageUrl,
    image: ogImageUrl,
    inLanguage: activeLocale,
    isAccessibleForFree: true,
    encodingFormat: 'model/gltf-binary',
    ...(dossier?.file ? { contentUrl: `${MODEL_CDN_BASE}/${dossier.file}` } : {}),
    publisher: {
      '@type': 'Organization',
      name: 'WoWCosmos',
      url: cleanOrigin,
    },
  };
  const breadcrumbSchema = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'WoWCosmos', item: homeUrl },
      { '@type': 'ListItem', position: 2, name: '3D Model Viewer', item: modelsIndexUrl },
      { '@type': 'ListItem', position: 3, name: meta.name, item: pageUrl },
    ],
  };
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [modelSchema, breadcrumbSchema],
  }).replaceAll('<', '\\u003c');
  out = replaceMetaTag(
    out,
    /<script\s+type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">${jsonLd}</script>`,
  );

  // Inject initial model & slug attributes on main shell
  out = out.replace(/data-initial-model="[^"]*"/, () => `data-initial-model="${escapeHtmlAttr(meta.param)}"`);
  out = out.replace(/data-initial-slug="[^"]*"/, () => `data-initial-slug="${escapeHtmlAttr(meta.canonicalSlug)}"`);

  // Rewrite SSR visible <h1>, mirror title, badges, and subtitle
  out = out.replace(
    /(<h1\b[^>]*data-model-title[^>]*>)[\s\S]*?(<\/h1>)/i,
    (_, open, close) => `${open}${escapeHtmlAttr(meta.name)}${close}`,
  );
  out = out.replace(
    /(<strong\b[^>]*data-model-title-mirror[^>]*>)[\s\S]*?(<\/strong>)/i,
    (_, open, close) => `${open}${escapeHtmlAttr(meta.name)}${close}`,
  );
  out = out.replace(
    /(<span\b[^>]*data-model-badge[^>]*>)[\s\S]*?(<\/span>)/i,
    (_, open, close) => `${open}${escapeHtmlAttr(meta.categoryLabel)}${close}`,
  );
  if (meta.expansion) {
    out = out.replace(
      /(<span\b[^>]*data-model-exp[^>]*>)[\s\S]*?(<\/span>)/i,
      (_, open, close) => `${open}${escapeHtmlAttr(meta.expansion)}${close}`,
    );
  }
  if (meta.subtitle) {
    out = out.replace(
      /(<p\b[^>]*data-model-subtitle[^>]*>)[\s\S]*?(<\/p>)/i,
      (_, open, close) => `${open}${escapeHtmlAttr(meta.subtitle)}${close}`,
    );
  }

  // Inject full crawlable SSR Lore & Dossier HTML block
  const dossierHtml = renderModelDossierHtml(meta, dossier, { localePrefix, origin: cleanOrigin });
  if (/<!--MODEL_DOSSIER_START-->[\s\S]*?<!--MODEL_DOSSIER_END-->/.test(out)) {
    out = out.replace(
      /<!--MODEL_DOSSIER_START-->[\s\S]*?<!--MODEL_DOSSIER_END-->/,
      () => `<!--MODEL_DOSSIER_START-->\n${dossierHtml}\n  <!--MODEL_DOSSIER_END-->`,
    );
  }

  return out;
}

function wrapTitleLines(text, maxCharsPerLine, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        break;
      }
    }
  }
  const usedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  if (lines.length < maxLines) {
    const remainder = words.slice(usedWords).join(' ');
    if (remainder) lines.push(remainder);
  }
  if (lines.length === maxLines && lines[maxLines - 1].length > maxCharsPerLine + 4) {
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, maxCharsPerLine + 1).trim()}...`;
  }
  return lines;
}

/**
 * Render a branded 1200x630 Warcraft-styled SVG fallback OG card for any model.
 * Used for `/og/model/:id.svg` and fallback when no raster asset binding is available.
 */
export function renderFallbackModelOgSvg(meta) {
  const name = meta?.name || 'WoWCosmos 3D Model';
  const accent = /^#[0-9a-f]{6}$/i.test(meta?.accentHex || '') ? meta.accentHex : '#efc98e';
  const bg = /^#[0-9a-f]{6}$/i.test(meta?.bgHex || '') ? meta.bgHex : '#13111c';
  const eyebrow = [meta?.categoryLabel || '3D Model', meta?.expansion || ''].filter(Boolean).join(' · ').toUpperCase();
  const subtitle = meta?.subtitle
    ? `${meta.subtitle} · Interactive 3D Model`
    : 'Interactive 3D Model · WoWCosmos';

  const longTitle = name.length > 26;
  const fontSize = name.length > 36 ? 44 : longTitle ? 52 : 62;
  const maxChars = name.length > 36 ? 24 : longTitle ? 20 : 17;
  const lines = wrapTitleLines(name, maxChars, 2);
  const lineHeight = Math.round(fontSize * 1.16);
  const titleBaseY = lines.length === 1 ? 295 : 262;
  const subtitleY = titleBaseY + (lines.length - 1) * lineHeight + 54;
  const pillWidth = Math.min(540, Math.max(210, eyebrow.length * 10.2 + 44));

  const titleSvg = lines
    .map((line, i) => `<text x="76" y="${titleBaseY + i * lineHeight}" font-family="Cinzel, Georgia, 'Times New Roman', serif" font-size="${fontSize}" font-weight="700" fill="url(#titleGrad)" letter-spacing="0.6">${escapeHtmlAttr(line)}</text>`)
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${escapeHtmlAttr(name)} 3D model preview on WoWCosmos">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07080e"/>
      <stop offset="55%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="#06070c"/>
    </linearGradient>
    <radialGradient id="chamberGlow" cx="76%" cy="50%" r="48%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
      <stop offset="48%" stop-color="${accent}" stop-opacity="0.11"/>
      <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="plinthGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.48"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="titleGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff8e7"/>
      <stop offset="65%" stop-color="#f3d89c"/>
      <stop offset="100%" stop-color="#d4af64"/>
    </linearGradient>
    <linearGradient id="goldBorder" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f3d89c" stop-opacity="0.62"/>
      <stop offset="50%" stop-color="${accent}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#d4af64" stop-opacity="0.62"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bgGrad)"/>
  <rect width="1200" height="630" fill="url(#chamberGlow)"/>

  <g transform="translate(915, 318)">
    <ellipse cx="0" cy="148" rx="190" ry="38" fill="url(#plinthGlow)"/>
    <ellipse cx="0" cy="142" rx="158" ry="28" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.5"/>
    <ellipse cx="0" cy="142" rx="120" ry="20" fill="none" stroke="#f3d89c" stroke-opacity="0.4" stroke-width="1.2" stroke-dasharray="6 6"/>
    <circle cx="0" cy="-16" r="144" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="1.2"/>
    <circle cx="0" cy="-16" r="112" fill="none" stroke="#f3d89c" stroke-opacity="0.28" stroke-width="1.2" stroke-dasharray="10 7"/>
    <polygon points="0,-138 96,-16 0,104 -96,-16" fill="${accent}" fill-opacity="0.09" stroke="${accent}" stroke-opacity="0.72" stroke-width="2"/>
    <polygon points="0,-138 38,-16 0,104 -38,-16" fill="#fff7e2" fill-opacity="0.06" stroke="#f3d89c" stroke-opacity="0.65" stroke-width="1.5"/>
    <line x1="-96" y1="-16" x2="96" y2="-16" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.4"/>
    <circle cx="0" cy="-16" r="10" fill="#fff6de" fill-opacity="0.9"/>
    <circle cx="0" cy="-16" r="22" fill="${accent}" fill-opacity="0.25"/>
  </g>

  <rect x="20" y="20" width="1160" height="590" rx="14" fill="none" stroke="url(#goldBorder)" stroke-width="1.6"/>
  <rect x="30" y="30" width="1140" height="570" rx="10" fill="none" stroke="#d4af64" stroke-opacity="0.18" stroke-width="1"/>
  <path d="M20 52 L20 20 L52 20 M1148 20 L1180 20 L1180 52 M20 578 L20 610 L52 610 M1148 610 L1180 610 L1180 578" fill="none" stroke="#f3d89c" stroke-opacity="0.75" stroke-width="2.4" stroke-linecap="round"/>

  <text x="76" y="92" font-family="Cinzel, Georgia, serif" font-size="20" font-weight="700" fill="#f3d89c" letter-spacing="4.2">✦ WOWCOSMOS</text>
  <line x1="76" y1="110" x2="290" y2="110" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.2"/>

  <rect x="76" y="152" width="${pillWidth}" height="38" rx="19" fill="${accent}" fill-opacity="0.15" stroke="${accent}" stroke-opacity="0.52" stroke-width="1.2"/>
  <text x="98" y="177" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="14" font-weight="700" fill="${accent}" letter-spacing="1.8">${escapeHtmlAttr(eyebrow)}</text>

  ${titleSvg}

  <text x="76" y="${subtitleY}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="23" font-weight="500" fill="#d8deea" fill-opacity="0.9">${escapeHtmlAttr(subtitle)}</text>

  <rect x="76" y="502" width="420" height="52" rx="26" fill="#0d111a" fill-opacity="0.88" stroke="#d4af64" stroke-opacity="0.65" stroke-width="1.5"/>
  <text x="104" y="534" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="17" font-weight="700" fill="#f5deaa" letter-spacing="1.1">✦ INTERACTIVE 3D MODEL · WOWCOSMOS.COM</text>
</svg>`;
}

/**
 * Handle `/og/model/:id.(jpg|png|svg)` requests with Cloudflare Edge Cache,
 * R2 pre-rendered Borderlands 3D WebGL JPEG proxy, raster PNG fallback for social crawlers,
 * and SVG fallback when requested explicitly or without an ASSETS binding.
 */
export async function handleModelOgImageRequest(request, options = {}) {
  const url = new URL(request.url);
  const match = MODEL_OG_IMAGE_RE.exec(url.pathname);
  if (!match) return null;

  const rawId = match[1];
  const ext = match[2].toLowerCase();
  const meta = resolveModelOgMeta(rawId);
  if (!meta) {
    return new Response('Model OG image not found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      },
    });
  }

  const isHead = request.method === 'HEAD';

  if (ext === 'svg') {
    const svg = renderFallbackModelOgSvg(meta);
    return new Response(isHead ? null : svg, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
        'X-WoWCosmos-OG-Source': 'svg',
      },
    });
  }

  const edgeCache = options.edgeCache !== undefined
    ? options.edgeCache
    : (request.method === 'GET' && typeof caches !== 'undefined' ? caches.default : null);

  const ogKey = meta.ogId || meta.id;
  const cacheKey = edgeCache
    ? new Request(`${CANONICAL_ORIGIN}/og/model/${encodeURIComponent(ogKey)}.jpg?v=borderlands1`, { method: 'GET' })
    : null;

  if (edgeCache && cacheKey && !isHead && request.method === 'GET') {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) return cached;
    } catch { /* A cache error must not make the image unavailable. */ }
  }

  const cdnBase = (options.cdnBase || MODEL_OG_CDN_BASE).replace(/\/+$/, '');
  const fetchFn = options.fetchFn || fetch;
  const r2Url = `${cdnBase}/${encodeURIComponent(ogKey)}.jpg`;

  try {
    const upstream = await fetchFn(r2Url, { method: isHead ? 'HEAD' : 'GET' });
    const mime = (upstream?.headers?.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const jpegType = !mime || mime === 'image/jpeg' || mime === 'application/octet-stream';
    if (upstream?.ok && jpegType && (isHead || upstream.body)) {
      const headers = new Headers({
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=2592000',
        'X-WoWCosmos-OG-Source': 'r2-3d',
      });
      const etag = upstream.headers?.get?.('etag');
      if (etag) headers.set('ETag', etag);
      const len = upstream.headers?.get?.('content-length');
      if (len) headers.set('Content-Length', len);

      const response = new Response(isHead ? null : upstream.body, {
        status: 200,
        headers,
      });

      if (edgeCache && cacheKey && request.method === 'GET') {
        const putPromise = Promise.resolve().then(() => edgeCache.put(cacheKey, response.clone())).catch(() => {});
        if (options.ctx?.waitUntil) options.ctx.waitUntil(putPromise);
        else await putPromise;
      }
      return response;
    }
  } catch {
    // Fall through to raster or SVG fallback
  }

  // Prefer raster /social/models.png fallback when ASSETS binding is available
  // so social scrapers (X, Discord, Facebook, Slack) never fail on SVG-over-.jpg.
  if (options.assets?.fetch) {
    try {
      const fallbackAsset = await options.assets.fetch(new Request(new URL('/social/models.png', url)));
      if (fallbackAsset?.ok && (fallbackAsset.headers.get('content-type') || '').startsWith('image/png')) {
        return new Response(isHead ? null : fallbackAsset.body, {
          status: 200,
          headers: {
            'Content-Type': 'image/png',
            'Cache-Control': 'public, max-age=3600',
            'X-WoWCosmos-OG-Source': 'raster-fallback',
          },
        });
      }
    } catch {
      // Fall through to SVG fallback
    }
  }

  const svg = renderFallbackModelOgSvg(meta);
  return new Response(isHead ? null : svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-WoWCosmos-OG-Source': 'svg-fallback',
    },
  });
}
