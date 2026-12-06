import {
  OG_ALIASES,
  OG_BACKDROPS,
  OG_BOSSES,
  OG_CATEGORIES,
  OG_EXPANSIONS,
  OG_INSTANCES,
  OG_SHOWCASE,
  OG_SUBMODELS,
} from './model-og-index.js';

export const CANONICAL_ORIGIN = 'https://wowcosmos.com';
export const MODEL_OG_CDN_BASE = 'https://models.wowcosmos.com/og';
export const MODEL_OG_IMAGE_RE = /^\/og\/model\/([a-z0-9-]+)\.(jpg|jpeg|png|svg)$/i;
export const MODELS_PAGE_RE = /^(\/(?:fr|es|de|it))?\/models(?:\/(?:index\.html)?)?$/;
export const MODELS_ALIAS_RE = /^(\/(?:fr|es|de|it))?\/models\/([a-z0-9-]+)\/?$/i;

const RESERVED_MODEL_SUBPATHS = new Set(['embed', 'embed-docs', 'index.html']);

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

function buildMetaRecord({ id, kind, name, category, expansion, instance, backdropTuple, parentName = '' }) {
  const [backdropId, accentHex, bgHex] = backdropTuple || ['azeroth-sanctuary', '#efc98e', '#13111c'];
  const categoryLabel = categoryDisplayLabel(category);
  const subtitleParts = [];
  if (parentName && parentName !== name) subtitleParts.push(parentName);
  if (instance) subtitleParts.push(instance);
  else subtitleParts.push(categoryLabel);
  if (expansion) subtitleParts.push(expansion);

  return {
    id,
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
 * Resolve any model identifier (boss-1636, 1636, boss-154-1, arthas-lich-king,
 * lich-king, vindicaar, dalaran, etc.) into normalized OG metadata.
 * Returns null if the identifier does not exist in the catalog.
 */
export function resolveModelOgMeta(rawId, variant = 0) {
  if (rawId == null) return null;
  const cleaned = String(rawId).trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!cleaned || cleaned.length > 120) return null;

  const variantNum = Math.max(0, Number.parseInt(String(variant || 0), 10) || 0);

  // 1. Check showcase aliases & direct showcase slugs
  const aliased = Object.hasOwn(OG_ALIASES, cleaned) ? OG_ALIASES[cleaned] : cleaned;
  if (Object.hasOwn(OG_SHOWCASE, aliased)) {
    const tuple = OG_SHOWCASE[aliased];
    const [name, catIdx, expIdx, bdIdx, instIdx = 0] = tuple;
    return buildMetaRecord({
      id: aliased,
      kind: 'showcase',
      name,
      category: OG_CATEGORIES[catIdx] || 'hero',
      expansion: OG_EXPANSIONS[expIdx] || '',
      instance: OG_INSTANCES[instIdx] || '',
      backdropTuple: OG_BACKDROPS[bdIdx],
    });
  }

  // 2. Check boss IDs: boss-1636, 1636, boss-154-1, 154-1, or boss-154 + variant=1
  const bossMatch = /^(?:boss-)?(\d+)(?:-(\d+))?$/.exec(cleaned);
  if (bossMatch) {
    const bossNum = bossMatch[1];
    const subIdx = bossMatch[2] != null ? Number.parseInt(bossMatch[2], 10) : variantNum;

    if (subIdx > 0) {
      const subKey = `${bossNum}-${subIdx}`;
      if (Object.hasOwn(OG_SUBMODELS, subKey)) {
        const [subName, parentId] = OG_SUBMODELS[subKey];
        const parentTuple = OG_BOSSES[parentId];
        if (parentTuple) {
          const [parentName, catIdx, expIdx, instIdx, bdIdx] = parentTuple;
          return buildMetaRecord({
            id: `boss-${subKey}`,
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
      const [name, catIdx, expIdx, instIdx, bdIdx] = OG_BOSSES[bossNum];
      return buildMetaRecord({
        id: `boss-${bossNum}`,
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

/**
 * Check whether an incoming URL is a clean shareable model alias (`/models/<id>`)
 * that should redirect to `/models/?model=<canonicalId>`.
 */
export function resolveModelsAliasRedirect(url) {
  const match = MODELS_ALIAS_RE.exec(url.pathname);
  if (!match) return null;
  const localePrefix = match[1] || '';
  const slug = match[2].toLowerCase();
  if (RESERVED_MODEL_SUBPATHS.has(slug)) return null;

  const meta = resolveModelOgMeta(slug, url.searchParams.get('variant'));
  if (!meta) return null;

  const target = new URL(`${localePrefix}/models/`, url.origin);
  for (const [k, v] of url.searchParams.entries()) {
    if (k !== 'model' && k !== 'boss') target.searchParams.append(k, v);
  }
  target.searchParams.set('model', meta.id);
  return { meta, location: target.toString() };
}

/**
 * Resolve model OG metadata for a `/models/?model=<id>` (or localized) request.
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
    pathname: `${localePrefix}/models/`,
  };
}

function replaceMetaTag(html, regex, replacement) {
  if (regex.test(html)) {
    return html.replace(regex, () => replacement);
  }
  return html.replace(/<\/head>/i, () => `  ${replacement}\n</head>`);
}

/**
 * Rewrite `<title>`, `<link rel="canonical">`, Open Graph, and Twitter Card
 * meta tags on the `/models/` HTML document for a specific 3D model.
 */
export function rewriteModelsPageOgHtml(html, meta, { pathname = '/models/', origin = CANONICAL_ORIGIN } = {}) {
  if (!meta || typeof html !== 'string') return html;

  const cleanOrigin = String(origin || CANONICAL_ORIGIN).replace(/\/+$/, '');
  const normPath = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const encodedId = encodeURIComponent(meta.id);
  const pageUrl = `${cleanOrigin}${normPath}?model=${encodedId}`;
  const ogImageUrl = `${cleanOrigin}/og/model/${encodedId}.jpg`;

  const titleText = `${meta.name} — 3D Model Viewer | WoWCosmos`;
  const ogTitleText = `${meta.name} — Interactive 3D Model | WoWCosmos`;
  const metaDesc = meta.subtitle
    ? `Inspect ${meta.name} (${meta.subtitle}) in interactive 3D with animations, Warcraft chamber backdrops, and 360° turntable on WoWCosmos.`
    : `Inspect ${meta.name} in interactive 3D with animations, Warcraft chamber backdrops, and 360° turntable on WoWCosmos.`;
  const ogDesc = meta.subtitle
    ? `Inspect ${meta.name} (${meta.subtitle}) in interactive 3D with live animations and Warcraft backdrops on WoWCosmos.`
    : `Inspect ${meta.name} in interactive 3D with live animations and Warcraft backdrops on WoWCosmos.`;
  const imageAlt = `${meta.name} 3D model preview on WoWCosmos`;

  let out = html;
  out = replaceMetaTag(out, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlAttr(titleText)}</title>`);
  out = replaceMetaTag(out, /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escapeHtmlAttr(metaDesc)}">`);
  out = replaceMetaTag(out, /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeHtmlAttr(pageUrl)}">`);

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
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, maxCharsPerLine + 1).trim()}…`;
  }
  return lines;
}

/**
 * Render a branded 1200x630 Warcraft-styled SVG fallback OG card for any model.
 * Used for `/og/model/:id.svg` and as a zero-404 fallback when an R2 3D JPEG
 * has not been rendered yet.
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

  <!-- Right-side stylized 3D Sanctuary Pedestal & Arcane Emblem -->
  <g transform="translate(915, 318)">
    <ellipse cx="0" cy="148" rx="190" ry="38" fill="url(#plinthGlow)"/>
    <ellipse cx="0" cy="142" rx="158" ry="28" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.5"/>
    <ellipse cx="0" cy="142" rx="120" ry="20" fill="none" stroke="#f3d89c" stroke-opacity="0.4" stroke-width="1.2" stroke-dasharray="6 6"/>
    <circle cx="0" cy="-16" r="144" fill="none" stroke="${accent}" stroke-opacity="0.22" stroke-width="1.2"/>
    <circle cx="0" cy="-16" r="112" fill="none" stroke="#f3d89c" stroke-opacity="0.28" stroke-width="1.2" stroke-dasharray="10 7"/>
    <!-- 3D Wireframe Octahedron Crest -->
    <polygon points="0,-138 96,-16 0,104 -96,-16" fill="${accent}" fill-opacity="0.09" stroke="${accent}" stroke-opacity="0.72" stroke-width="2"/>
    <polygon points="0,-138 38,-16 0,104 -38,-16" fill="#fff7e2" fill-opacity="0.06" stroke="#f3d89c" stroke-opacity="0.65" stroke-width="1.5"/>
    <line x1="-96" y1="-16" x2="96" y2="-16" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.4"/>
    <circle cx="0" cy="-16" r="10" fill="#fff6de" fill-opacity="0.9"/>
    <circle cx="0" cy="-16" r="22" fill="${accent}" fill-opacity="0.25"/>
  </g>

  <!-- Subtle atmospheric dust motes -->
  <g fill="#f7e6bf" opacity="0.45">
    <circle cx="720" cy="128" r="2.2"/><circle cx="812" cy="96" r="1.5"/>
    <circle cx="1064" cy="148" r="2.0"/><circle cx="1110" cy="240" r="1.6"/>
    <circle cx="758" cy="465" r="1.8"/><circle cx="1080" cy="485" r="2.2"/>
  </g>

  <!-- Ornate double Warcraft border frame -->
  <rect x="20" y="20" width="1160" height="590" rx="14" fill="none" stroke="url(#goldBorder)" stroke-width="1.6"/>
  <rect x="30" y="30" width="1140" height="570" rx="10" fill="none" stroke="#d4af64" stroke-opacity="0.18" stroke-width="1"/>
  <path d="M20 52 L20 20 L52 20 M1148 20 L1180 20 L1180 52 M20 578 L20 610 L52 610 M1148 610 L1180 610 L1180 578" fill="none" stroke="#f3d89c" stroke-opacity="0.75" stroke-width="2.4" stroke-linecap="round"/>

  <!-- Brand Header -->
  <text x="76" y="92" font-family="Cinzel, Georgia, serif" font-size="20" font-weight="700" fill="#f3d89c" letter-spacing="4.2">✦ WOWCOSMOS</text>
  <line x1="76" y1="110" x2="290" y2="110" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.2"/>

  <!-- Category & Expansion Eyebrow Pill -->
  <rect x="76" y="152" width="${pillWidth}" height="38" rx="19" fill="${accent}" fill-opacity="0.15" stroke="${accent}" stroke-opacity="0.52" stroke-width="1.2"/>
  <text x="98" y="177" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="14" font-weight="700" fill="${accent}" letter-spacing="1.8">${escapeHtmlAttr(eyebrow)}</text>

  <!-- Model Title -->
  ${titleSvg}

  <!-- Subtitle -->
  <text x="76" y="${subtitleY}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="23" font-weight="500" fill="#d8deea" fill-opacity="0.9">${escapeHtmlAttr(subtitle)}</text>

  <!-- Bottom Interactive CTA Pill -->
  <rect x="76" y="502" width="420" height="52" rx="26" fill="#0d111a" fill-opacity="0.88" stroke="#d4af64" stroke-opacity="0.65" stroke-width="1.5"/>
  <text x="104" y="534" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="17" font-weight="700" fill="#f5deaa" letter-spacing="1.1">✦ INTERACTIVE 3D MODEL · WOWCOSMOS.COM</text>
</svg>`;
}

/**
 * Handle `/og/model/:id.(jpg|png|svg)` requests with Cloudflare Edge Cache,
 * R2 pre-rendered real-3D WebGL JPEG proxy, and zero-404 Warcraft SVG fallback.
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

  const cacheKey = edgeCache
    ? new Request(`${CANONICAL_ORIGIN}/og/model/${encodeURIComponent(meta.id)}.jpg`, { method: 'GET' })
    : null;

  if (edgeCache && cacheKey && request.method === 'GET') {
    const cached = await edgeCache.match(cacheKey);
    if (cached) return cached;
  }

  const cdnBase = (options.cdnBase || MODEL_OG_CDN_BASE).replace(/\/+$/, '');
  const fetchFn = options.fetchFn || fetch;
  const r2Url = `${cdnBase}/${encodeURIComponent(meta.id)}.jpg`;

  try {
    const upstream = await fetchFn(r2Url, { method: isHead ? 'HEAD' : 'GET' });
    if (upstream && upstream.ok) {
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
        const putPromise = edgeCache.put(cacheKey, response.clone());
        if (options.ctx?.waitUntil) options.ctx.waitUntil(putPromise);
        else await putPromise;
      }
      return response;
    }
  } catch {
    // Fall through to instant branded SVG fallback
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
