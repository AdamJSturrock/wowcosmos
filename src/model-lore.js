import { instanceById, instanceModelCatalog } from './instances-data.js';
import { expansionById } from './expansion-timeline.js';
import { boss3DManifest } from './boss-3d-manifest.js';
import { showcase3DManifest } from './showcase-3d-manifest.js';
import { SHOWCASE_MODEL_LORE } from './model-lore-showcase.js';
import { BOSS_EXTRA_LORE } from './model-lore-bosses.js';

const instanceBossMap = new Map();
for (const inst of instanceModelCatalog) {
  for (const boss of inst.bosses || []) {
    instanceBossMap.set(String(boss.id), {
      boss,
      instance: inst,
    });
  }
}

export function defaultWikiSlug(name) {
  return String(name || '')
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .trim()
    .replace(/\s+/g, '_');
}

export function getShowcaseLore(slug) {
  const entry = SHOWCASE_MODEL_LORE[slug];
  const manifest = showcase3DManifest[slug];
  if (!entry && !manifest) return null;
  return {
    title: entry?.title || '',
    faction: entry?.faction || '',
    origin: entry?.origin || '',
    era: entry?.era || '',
    lore: entry?.lore || '',
    wiki: entry?.wiki || defaultWikiSlug(manifest?.name || slug),
  };
}

export function getBossLore(bossId) {
  const idStr = String(bossId || '').replace(/^boss-/i, '').split('-')[0];
  const manifest = boss3DManifest[idStr];
  const instInfo = instanceBossMap.get(idStr);
  const inst = instInfo?.instance || (manifest?.instanceId ? instanceById.get(manifest.instanceId) : null);
  const expId = manifest?.expansion || inst?.expansion || 'classic';
  const expName = expansionById.get(expId)?.name || expId;
  const rawSummary = (instInfo?.boss?.summary || '').trim();
  const lore = (BOSS_EXTRA_LORE[idStr] && rawSummary.length < 50 ? BOSS_EXTRA_LORE[idStr] : (rawSummary || BOSS_EXTRA_LORE[idStr] || '')).trim();
  const isRaid = inst?.kind === 'raid';
  const name = manifest?.name || instInfo?.boss?.name || `Boss #${idStr}`;

  return {
    title: inst ? `${isRaid ? 'Raid Boss' : 'Dungeon Boss'} of ${inst.name}` : (isRaid ? 'Raid Boss' : 'Dungeon Boss'),
    faction: inst?.name || '',
    origin: inst ? `${inst.name}${inst.zone ? `, ${inst.zone}` : ''}` : expName,
    era: expName,
    lore,
    wiki: defaultWikiSlug(name),
  };
}

export function getModelLore(idOrSlug) {
  if (!idOrSlug) return null;
  const clean = String(idOrSlug).trim().toLowerCase();
  if (Object.hasOwn(SHOWCASE_MODEL_LORE, clean) || Object.hasOwn(showcase3DManifest, clean)) {
    return getShowcaseLore(clean);
  }
  const bossMatch = /^(?:boss-)?(\d+)(?:-(\d+))?$/.exec(clean);
  if (bossMatch && boss3DManifest[bossMatch[1]]) {
    return getBossLore(bossMatch[1]);
  }
  return null;
}
