import { boss3DManifest } from './boss-3d-manifest.js';
import { showcase3DAliases, showcase3DManifest } from './showcase-3d-manifest.js';

export function slugifyModelName(name) {
  return String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’"`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const RESERVED_SLUGS = new Set(['embed', 'embed-docs', 'index', 'index.html']);

/**
 * Showcase slugs that share the exact same GLB file with a primary showcase slug.
 * They remain valid URLs / aliases, while canonical SEO & sitemaps point to the primary slug.
 */
export const SHOWCASE_CANONICAL_OVERRIDES = {
  'arthas-menethil': 'arthas-lich-king',
  'anduin-domination': 'anduin-wrynn',
  'azshara-naga': 'queen-azshara',
  'deathwing-madness': 'deathwing-earth-warder',
  'illidan-legion': 'illidan-stormrage',
  'jaina-lord-admiral': 'jaina-proudmoore',
  'kaelthas-tempest-keep': 'kaelthas-sunstrider',
  'khadgar-archmage': 'khadgar',
  'magni-diamond': 'magni-bronzebeard',
  'medivh-legion': 'medivh',
  'sylvanas-mawsworn': 'sylvanas-windrunner',
  'thrall-modern': 'thrall',
  'xalatath-harbinger': 'xalatath',
};

function buildModelSlugIndex() {
  const showcaseKeys = Object.keys(showcase3DManifest).sort();
  const bossBaseCounts = new Map();
  for (const [, entry] of Object.entries(boss3DManifest)) {
    const base = slugifyModelName(entry.name);
    bossBaseCounts.set(base, (bossBaseCounts.get(base) || 0) + 1);
  }

  const reserved = new Set([
    ...RESERVED_SLUGS,
    ...showcaseKeys,
    ...Object.keys(showcase3DAliases || {}),
  ]);
  const used = new Set(reserved);

  /** @type {Map<string, string>} bossId -> clean canonical slug */
  const bossIdToSlug = new Map();
  /** @type {Map<string, string>} clean slug -> bossId */
  const slugToBossId = new Map();

  const sortedBossIds = Object.keys(boss3DManifest).sort((a, b) => Number(a) - Number(b));
  for (const bossId of sortedBossIds) {
    const entry = boss3DManifest[bossId];
    const base = slugifyModelName(entry.name) || `boss-${bossId}`;
    let slug = base;
    if (reserved.has(base) || (bossBaseCounts.get(base) || 0) > 1 || used.has(base)) {
      const instPart = slugifyModelName(entry.instanceId);
      slug = instPart ? `${base}-${instPart}` : `${base}-${bossId}`;
    }
    if (used.has(slug)) {
      slug = `${slug}-${bossId}`;
    }
    used.add(slug);
    bossIdToSlug.set(bossId, slug);
    slugToBossId.set(slug, bossId);
  }

  /** @type {Array<{ slug: string, ogId: string, kind: 'showcase'|'boss', param: string, bossId?: string }>} */
  const canonicalModels = [];

  for (const slug of showcaseKeys) {
    if (Object.hasOwn(SHOWCASE_CANONICAL_OVERRIDES, slug)) continue;
    canonicalModels.push({
      slug,
      ogId: slug,
      kind: 'showcase',
      param: slug,
    });
  }

  for (const bossId of sortedBossIds) {
    const slug = bossIdToSlug.get(bossId);
    canonicalModels.push({
      slug,
      ogId: `boss-${bossId}`,
      kind: 'boss',
      param: `boss-${bossId}`,
      bossId,
    });
  }

  return {
    bossIdToSlug,
    slugToBossId,
    canonicalModels,
  };
}

const slugIndex = buildModelSlugIndex();

export const bossIdToSlug = slugIndex.bossIdToSlug;
export const slugToBossId = slugIndex.slugToBossId;
export const canonicalModelEntries = slugIndex.canonicalModels;

export function canonicalSlugForShowcase(slug) {
  const clean = String(slug || '').trim().toLowerCase();
  const aliased = Object.hasOwn(showcase3DAliases, clean) ? showcase3DAliases[clean] : clean;
  if (!Object.hasOwn(showcase3DManifest, aliased)) return null;
  return SHOWCASE_CANONICAL_OVERRIDES[aliased] || aliased;
}

export function canonicalSlugForBoss(bossId) {
  const num = String(bossId || '').replace(/^boss-/i, '').split('-')[0];
  return bossIdToSlug.get(num) || null;
}

export function canonicalSlugForModelParam(rawParam) {
  if (!rawParam) return null;
  const clean = String(rawParam).trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean) return null;
  const sc = canonicalSlugForShowcase(clean);
  if (sc) return sc;
  if (slugToBossId.has(clean)) return clean;
  const bossMatch = /^(?:boss-)?(\d+)(?:-(\d+))?$/.exec(clean);
  if (bossMatch) {
    return bossIdToSlug.get(bossMatch[1]) || null;
  }
  return null;
}

export function resolveModelPathSlug(rawSlug) {
  const clean = String(rawSlug || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!clean || RESERVED_SLUGS.has(clean)) return null;

  // Showcase slug or alias
  const aliased = Object.hasOwn(showcase3DAliases, clean) ? showcase3DAliases[clean] : clean;
  if (Object.hasOwn(showcase3DManifest, aliased)) {
    const canonicalSlug = SHOWCASE_CANONICAL_OVERRIDES[aliased] || aliased;
    return {
      kind: 'showcase',
      slug: canonicalSlug,
      requestedSlug: aliased,
      param: aliased,
      ogId: aliased,
      isCanonical: clean === canonicalSlug,
    };
  }

  // Clean boss slug
  if (slugToBossId.has(clean)) {
    const bossId = slugToBossId.get(clean);
    return {
      kind: 'boss',
      slug: clean,
      bossId,
      param: `boss-${bossId}`,
      ogId: `boss-${bossId}`,
      isCanonical: true,
    };
  }

  // Raw boss-1636 or 1636 -> redirect to canonical boss slug
  const bossMatch = /^(?:boss-)?(\d+)(?:-(\d+))?$/.exec(clean);
  if (bossMatch && bossIdToSlug.has(bossMatch[1])) {
    const bossId = bossMatch[1];
    const subIdx = bossMatch[2] ? Number.parseInt(bossMatch[2], 10) : 0;
    return {
      kind: 'boss',
      slug: bossIdToSlug.get(bossId),
      bossId,
      subIndex: subIdx,
      param: subIdx > 0 ? `boss-${bossId}-${subIdx}` : `boss-${bossId}`,
      ogId: subIdx > 0 ? `boss-${bossId}-${subIdx}` : `boss-${bossId}`,
      isCanonical: false,
    };
  }

  return null;
}

/** Resolve the explicit variant first, then the suffix used by legacy boss links. */
export function modelVariantFromSelection(rawModel, explicitVariant) {
  const variant = explicitVariant ?? resolveModelPathSlug(rawModel)?.subIndex;
  return Math.max(0, Number.parseInt(String(variant ?? 0), 10) || 0);
}
