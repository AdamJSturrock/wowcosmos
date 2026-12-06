#!/usr/bin/env node
/**
 * Build compact per-model Open Graph metadata index (`server/model-og-index.js`)
 * from `src/boss-3d-manifest.js`, `src/showcase-3d-manifest.js`,
 * `src/instances-data.js`, `src/expansion-timeline.js`, and optionally
 * `src/chamber-backdrops.js` (if present).
 *
 * Output is kept lightweight (<160 KB) using shared string/palette lookup tables
 * so Cloudflare Worker cold start stays near-instant.
 *
 * Usage:
 *   node scripts/build-model-og-index.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DAliases, showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { bossIdToSlug, SHOWCASE_CANONICAL_OVERRIDES } from '../src/model-slugs.js';
import { instanceById } from '../src/instances-data.js';
import { expansionById } from '../src/expansion-timeline.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'server', 'model-og-index.js');

// Attempt optional integration with src/chamber-backdrops.js (graceful fallback if not yet present).
let chamberBackdropsMod = null;
try {
  chamberBackdropsMod = await import('../src/chamber-backdrops.js');
} catch {
  chamberBackdropsMod = null;
}

const BACKDROP_PALETTES = {
  'icecrown':           { accentHex: '#7dd3fc', bgHex: '#091524' },
  'firelands':          { accentHex: '#fb923c', bgHex: '#200d07' },
  'black-temple':       { accentHex: '#4ade80', bgHex: '#0a1d14' },
  'nyalotha':           { accentHex: '#c084fc', bgHex: '#170b26' },
  'argus':              { accentHex: '#f5d07a', bgHex: '#1a150b' },
  'dalaran':            { accentHex: '#a78bfa', bgHex: '#121029' },
  'stormwind':          { accentHex: '#f4c977', bgHex: '#151828' },
  'orgrimmar':          { accentHex: '#f97316', bgHex: '#21100a' },
  'maw':                { accentHex: '#94a3b8', bgHex: '#0f131a' },
  'emerald-dream':      { accentHex: '#34d399', bgHex: '#081e18' },
  'ulduar':             { accentHex: '#efc98e', bgHex: '#151822' },
  'karazhan':           { accentHex: '#c084fc', bgHex: '#150f24' },
  'nazjatar':           { accentHex: '#38bdf8', bgHex: '#071b27' },
  'dragon-soul':        { accentHex: '#fb7185', bgHex: '#220b10' },
  'castle-nathria':     { accentHex: '#f87171', bgHex: '#210b10' },
  'pandaria':           { accentHex: '#34d399', bgHex: '#0b1d19' },
  'dark-portal':        { accentHex: '#4ade80', bgHex: '#0b1c12' },
  'nerubar':            { accentHex: '#a855f7', bgHex: '#160b24' },
  'dragon-isles':       { accentHex: '#fbbf24', bgHex: '#1c1209' },
  'molten-core':        { accentHex: '#fb923c', bgHex: '#210c06' },
  'naxxramas':          { accentHex: '#4ade80', bgHex: '#0d1914' },
  'sunwell':            { accentHex: '#fcd34d', bgHex: '#201609' },
  'tempest-keep':       { accentHex: '#c084fc', bgHex: '#1a1026' },
  'silvermoon':         { accentHex: '#f87171', bgHex: '#220d10' },
  'silithus':           { accentHex: '#f59e0b', bgHex: '#1f140a' },
  'twisting-nether':    { accentHex: '#a855f7', bgHex: '#140b22' },
};

const LIGHTING_TO_BACKDROP = {
  frost: 'icecrown',
  fel: 'black-temple',
  ember: 'firelands',
  void: 'nyalotha',
  gold: 'ulduar',
  arcane: 'dalaran',
  nature: 'emerald-dream',
  blood: 'castle-nathria',
};

const EXPANSION_TO_BACKDROP = {
  classic: 'molten-core',
  'burning-crusade': 'black-temple',
  wrath: 'icecrown',
  cataclysm: 'firelands',
  mists: 'pandaria',
  warlords: 'dark-portal',
  legion: 'argus',
  'battle-for-azeroth': 'nazjatar',
  shadowlands: 'maw',
  dragonflight: 'dragon-isles',
  'the-war-within': 'nerubar',
  midnight: 'nyalotha',
};

const INSTANCE_TO_BACKDROP = {
  'icecrown-citadel': 'icecrown',
  'halls-of-reflection': 'icecrown',
  'pit-of-saron': 'icecrown',
  'the-forge-of-souls': 'icecrown',
  'naxxramas': 'naxxramas',
  'ulduar': 'ulduar',
  'halls-of-stone': 'ulduar',
  'halls-of-lightning': 'ulduar',
  'the-obsidian-sanctum': 'dragon-soul',
  'the-ruby-sanctum': 'dragon-soul',
  'molten-core': 'molten-core',
  'blackwing-lair': 'molten-core',
  'blackrock-depths': 'molten-core',
  'blackrock-caverns': 'molten-core',
  'blackwing-descent': 'molten-core',
  'firelands': 'firelands',
  'dragon-soul': 'dragon-soul',
  'the-bastion-of-twilight': 'nyalotha',
  'black-temple': 'black-temple',
  'sunwell-plateau': 'sunwell',
  'magisters-terrace': 'sunwell',
  'karazhan': 'karazhan',
  'return-to-karazhan': 'karazhan',
  'the-eye': 'tempest-keep',
  'the-nighthold': 'dalaran',
  'tomb-of-sargeras': 'black-temple',
  'antorus-the-burning-throne': 'argus',
  'the-emerald-nightmare': 'emerald-dream',
  'siege-of-orgrimmar': 'orgrimmar',
  'hellfire-citadel': 'dark-portal',
  'blackrock-foundry': 'molten-core',
  'battle-of-dazaralor': 'nazjatar',
  'the-eternal-palace': 'nazjatar',
  'nyalotha-the-waking-city': 'nyalotha',
  'castle-nathria': 'castle-nathria',
  'sanctum-of-domination': 'maw',
  'sepulcher-of-the-first-ones': 'ulduar',
  'vault-of-the-incarnates': 'dragon-isles',
  'aberrus-the-shadowed-crucible': 'dragon-soul',
  'amirdrassil-the-dreams-hope': 'emerald-dream',
  'nerubar-palace': 'nerubar',
  'liberation-of-undermine': 'orgrimmar',
  'manaforge-omega': 'twisting-nether',
  'temple-of-ahnqiraj': 'silithus',
  'ruins-of-ahnqiraj': 'silithus',
};

const SHOWCASE_EXPANSIONS = {
  'arthas-paladin': 'wrath',
  'arthas-death-knight': 'wrath',
  'arthas-lich-king': 'wrath',
  'arthas-menethil': 'wrath',
  'muradin': 'wrath',
  'brann': 'wrath',
  'dalaran': 'wrath',
  'illidan-kaldorei': 'burning-crusade',
  'illidan-tbc': 'burning-crusade',
  'illidan-legion': 'legion',
  'illidan-stormrage': 'burning-crusade',
  'kaelthas-sunstrider': 'burning-crusade',
  'kaelthas-tempest-keep': 'burning-crusade',
  'kaelthas-fel': 'burning-crusade',
  'kaelthas-revendreth': 'shadowlands',
  'medivh': 'burning-crusade',
  'medivh-classic': 'burning-crusade',
  'medivh-legion': 'legion',
  'medivh-raven': 'burning-crusade',
  'tempest-keep': 'burning-crusade',
  'the-exodar': 'burning-crusade',
  'the-genedar': 'burning-crusade',
  'dark-portal': 'burning-crusade',
  'guldan': 'legion',
  'khadgar': 'legion',
  'khadgar-archmage': 'legion',
  'malfurion': 'legion',
  'varian': 'legion',
  'the-vindicaar': 'legion',
  'the-xenedar': 'legion',
  'the-fel-hammer': 'legion',
  'xalatath-blade': 'legion',
  'deathwing-cataclysm': 'cataclysm',
  'deathwing-earth-warder': 'cataclysm',
  'deathwing-madness': 'cataclysm',
  'deathwing-neltharion': 'dragonflight',
  'thrall': 'cataclysm',
  'thrall-modern': 'the-war-within',
  'thrall-warchief': 'cataclysm',
  'thrall-world-shaman': 'cataclysm',
  'magni-king': 'classic',
  'magni-bronzebeard': 'the-war-within',
  'magni-diamond': 'the-war-within',
  'azshara-highborne': 'cataclysm',
  'azshara-naga': 'battle-for-azeroth',
  'queen-azshara': 'battle-for-azeroth',
  'garrosh-hellscream': 'mists',
  'anduin-boy-king': 'mists',
  'anduin-high-king': 'battle-for-azeroth',
  'anduin-domination': 'shadowlands',
  'anduin-wrynn': 'shadowlands',
  'anduin-tww': 'the-war-within',
  'jaina-young': 'cataclysm',
  'jaina-archmage': 'mists',
  'jaina-lord-admiral': 'battle-for-azeroth',
  'jaina-proudmoore': 'battle-for-azeroth',
  'sylvanas-banshee-queen': 'wrath',
  'sylvanas-warchief': 'battle-for-azeroth',
  'sylvanas-mawsworn': 'shadowlands',
  'sylvanas-ranger-general': 'shadowlands',
  'sylvanas-restored': 'shadowlands',
  'sylvanas-windrunner': 'shadowlands',
  'tyrande': 'shadowlands',
  'alexstrasza': 'dragonflight',
  'alexstrasza-dragon': 'dragonflight',
  'xalatath': 'midnight',
  'xalatath-harbinger': 'midnight',
};

const SHOWCASE_BACKDROPS = {
  'arthas-paladin': 'stormwind',
  'arthas-death-knight': 'icecrown',
  'arthas-lich-king': 'icecrown',
  'arthas-menethil': 'icecrown',
  'frostmourne': 'icecrown',
  'invincible': 'icecrown',
  'illidan-kaldorei': 'karazhan',
  'illidan-tbc': 'black-temple',
  'illidan-legion': 'black-temple',
  'illidan-stormrage': 'black-temple',
  'warglaives-of-azzinoth': 'black-temple',
  'dark-portal': 'dark-portal',
  'the-fel-hammer': 'black-temple',
  'guldan': 'black-temple',
  'sword-of-sargeras': 'silithus',
  'ashbringer': 'stormwind',
  'doomhammer': 'orgrimmar',
  'gorehowl': 'orgrimmar',
  'sulfuras': 'molten-core',
  'thunderfury': 'molten-core',
  'dalaran': 'dalaran',
  'khadgar': 'dalaran',
  'khadgar-archmage': 'dalaran',
  'medivh': 'karazhan',
  'medivh-classic': 'karazhan',
  'medivh-legion': 'karazhan',
  'medivh-raven': 'karazhan',
  'tempest-keep': 'tempest-keep',
  'the-exodar': 'argus',
  'the-genedar': 'argus',
  'the-vindicaar': 'argus',
  'the-xenedar': 'argus',
  'alexstrasza': 'dragon-isles',
  'alexstrasza-dragon': 'dragon-isles',
  'deathwing-cataclysm': 'firelands',
  'deathwing-earth-warder': 'dragon-soul',
  'deathwing-madness': 'dragon-soul',
  'deathwing-neltharion': 'dragon-isles',
  'anduin-boy-king': 'stormwind',
  'anduin-high-king': 'stormwind',
  'anduin-tww': 'stormwind',
  'anduin-domination': 'maw',
  'anduin-wrynn': 'maw',
  'varian': 'stormwind',
  'thrall': 'orgrimmar',
  'thrall-modern': 'orgrimmar',
  'thrall-warchief': 'orgrimmar',
  'thrall-world-shaman': 'orgrimmar',
  'garrosh-hellscream': 'orgrimmar',
  'jaina-young': 'dalaran',
  'jaina-archmage': 'dalaran',
  'jaina-lord-admiral': 'nazjatar',
  'jaina-proudmoore': 'nazjatar',
  'kaelthas-sunstrider': 'tempest-keep',
  'kaelthas-tempest-keep': 'tempest-keep',
  'kaelthas-fel': 'sunwell',
  'kaelthas-revendreth': 'castle-nathria',
  'sylvanas-banshee-queen': 'maw',
  'sylvanas-warchief': 'maw',
  'sylvanas-mawsworn': 'maw',
  'sylvanas-ranger-general': 'silvermoon',
  'sylvanas-restored': 'maw',
  'sylvanas-windrunner': 'maw',
  'tyrande': 'emerald-dream',
  'malfurion': 'emerald-dream',
  'magni-king': 'ulduar',
  'magni-bronzebeard': 'ulduar',
  'magni-diamond': 'ulduar',
  'muradin': 'ulduar',
  'brann': 'ulduar',
  'azshara-highborne': 'nazjatar',
  'azshara-naga': 'nazjatar',
  'queen-azshara': 'nazjatar',
  'xalatath': 'nyalotha',
  'xalatath-blade': 'nyalotha',
  'xalatath-harbinger': 'nyalotha',
};

function resolveBackdropFromModule(meta) {
  if (!chamberBackdropsMod) return null;
  try {
    const fn = chamberBackdropsMod.resolveChamberBackdrop
      || chamberBackdropsMod.getChamberBackdrop
      || chamberBackdropsMod.backdropForModel
      || chamberBackdropsMod.selectChamberBackdrop;
    if (typeof fn === 'function') {
      const result = fn(meta);
      if (result && typeof result === 'object' && (result.id || result.backdropId)) {
        const id = result.id || result.backdropId;
        const fallback = BACKDROP_PALETTES[id] || BACKDROP_PALETTES['ulduar'];
        return {
          backdropId: id,
          accentHex: result.accentHex || result.accent || fallback.accentHex,
          bgHex: result.bgHex || result.bg || fallback.bgHex,
        };
      }
      if (typeof result === 'string' && result) {
        const fallback = BACKDROP_PALETTES[result] || BACKDROP_PALETTES['ulduar'];
        return { backdropId: result, ...fallback };
      }
    }
  } catch {
    // Graceful fallback below
  }
  return null;
}

function resolveBackdrop({ slug, instanceId, expansionId, lighting, category }) {
  const fromMod = resolveBackdropFromModule({ slug, instanceId, expansionId, lighting, category });
  if (fromMod) return fromMod;

  let backdropId = null;
  if (slug && SHOWCASE_BACKDROPS[slug]) backdropId = SHOWCASE_BACKDROPS[slug];
  else if (instanceId && INSTANCE_TO_BACKDROP[instanceId]) backdropId = INSTANCE_TO_BACKDROP[instanceId];
  else if (lighting && LIGHTING_TO_BACKDROP[lighting]) backdropId = LIGHTING_TO_BACKDROP[lighting];
  else if (expansionId && EXPANSION_TO_BACKDROP[expansionId]) backdropId = EXPANSION_TO_BACKDROP[expansionId];
  else backdropId = 'ulduar';

  const palette = BACKDROP_PALETTES[backdropId] || BACKDROP_PALETTES['ulduar'];
  return {
    backdropId,
    accentHex: palette.accentHex,
    bgHex: palette.bgHex,
  };
}

function makeTable() {
  const list = [];
  const index = new Map();
  return {
    list,
    intern(val) {
      const key = val ?? '';
      if (index.has(key)) return index.get(key);
      const id = list.length;
      list.push(key);
      index.set(key, id);
      return id;
    },
  };
}

function makeBackdropTable() {
  const list = [];
  const index = new Map();
  return {
    list,
    intern(b) {
      const key = `${b.backdropId}|${b.accentHex}|${b.bgHex}`;
      if (index.has(key)) return index.get(key);
      const id = list.length;
      list.push([b.backdropId, b.accentHex, b.bgHex]);
      index.set(key, id);
      return id;
    },
  };
}

function normalizeCategory(raw) {
  const c = String(raw || 'hero').toLowerCase().trim();
  if (c === 'worldboss') return 'world-boss';
  return c || 'hero';
}

function buildIndex() {
  const categories = makeTable();
  const expansions = makeTable();
  const instances = makeTable();
  const backdrops = makeBackdropTable();

  // Pre-seed expansion index 0 as empty string
  expansions.intern('');
  instances.intern('');

  const showcase = {};
  const bosses = {};
  const submodels = {};

  // 1. Showcase entries (Heroes, Weapons, Mounts, World Bosses, Starships, Monuments)
  for (const [slug, entry] of Object.entries(showcase3DManifest)) {
    const cat = normalizeCategory(entry.category);
    const expId = entry.expansion || SHOWCASE_EXPANSIONS[slug] || '';
    const expName = expansionById.get(expId)?.name || (expId ? expId : '');
    const inst = entry.instanceId ? instanceById.get(entry.instanceId) : null;
    const instName = inst?.name || '';
    const backdrop = resolveBackdrop({
      slug,
      instanceId: entry.instanceId || '',
      expansionId: expId,
      lighting: entry.lighting || '',
      category: cat,
    });

    const catIdx = categories.intern(cat);
    const expIdx = expansions.intern(expName);
    const instIdx = instances.intern(instName);
    const bdIdx = backdrops.intern(backdrop);

    // Compact tuple: [name, catIdx, expIdx, bdIdx] or [name, catIdx, expIdx, bdIdx, instIdx] if instIdx > 0
    showcase[slug] = instIdx > 0
      ? [entry.name || slug, catIdx, expIdx, bdIdx, instIdx]
      : [entry.name || slug, catIdx, expIdx, bdIdx];
  }

  // 2. Boss entries & council sub-models
  const sortedBossIds = Object.keys(boss3DManifest).sort((a, b) => Number(a) - Number(b));
  for (const bossId of sortedBossIds) {
    const entry = boss3DManifest[bossId];
    const inst = instanceById.get(entry.instanceId);
    const expId = entry.expansion || inst?.expansion || 'classic';
    const expName = expansionById.get(expId)?.name || '';
    const instName = inst?.name || (entry.instanceId ? entry.instanceId.replace(/-/g, ' ') : '');
    const cat = inst?.kind === 'raid' ? 'raid' : 'dungeon';
    const backdrop = resolveBackdrop({
      slug: `boss-${bossId}`,
      instanceId: entry.instanceId || '',
      expansionId: expId,
      lighting: entry.lighting || '',
      category: cat,
    });

    const catIdx = categories.intern(cat);
    const expIdx = expansions.intern(expName);
    const instIdx = instances.intern(instName);
    const bdIdx = backdrops.intern(backdrop);

    bosses[bossId] = [entry.name || `Boss #${bossId}`, catIdx, expIdx, instIdx, bdIdx, bossIdToSlug.get(bossId) || `boss-${bossId}`];

    if (Array.isArray(entry.models)) {
      for (const sub of entry.models) {
        if (sub && sub.index != null) {
          const subKey = `${bossId}-${sub.index}`;
          submodels[subKey] = [sub.name || `${entry.name} (${sub.index})`, bossId];
        }
      }
    }
  }

  const aliases = { ...showcase3DAliases };
  const canonicalOverrides = { ...SHOWCASE_CANONICAL_OVERRIDES };

  const header = `// Auto-generated by scripts/build-model-og-index.mjs — do not edit manually.
// Compact lookup index for per-model Open Graph metadata & clean slugs (${Object.keys(showcase).length} showcase, ${Object.keys(bosses).length} bosses, ${Object.keys(submodels).length} sub-models, ${Object.keys(aliases).length} aliases).
`;

  const body = `${header}
export const OG_CATEGORIES = ${JSON.stringify(categories.list)};
export const OG_EXPANSIONS = ${JSON.stringify(expansions.list)};
export const OG_INSTANCES = ${JSON.stringify(instances.list)};
export const OG_BACKDROPS = ${JSON.stringify(backdrops.list)};
export const OG_SHOWCASE = ${JSON.stringify(showcase)};
export const OG_BOSSES = ${JSON.stringify(bosses)};
export const OG_SUBMODELS = ${JSON.stringify(submodels)};
export const OG_ALIASES = ${JSON.stringify(aliases)};
export const OG_CANONICAL_OVERRIDES = ${JSON.stringify(canonicalOverrides)};
`;

  fs.writeFileSync(OUT_FILE, body, 'utf8');
  const bytes = Buffer.byteLength(body, 'utf8');
  const kb = (bytes / 1024).toFixed(1);
  console.log(`Built ${path.relative(ROOT, OUT_FILE)}: ${kb} KB (${Object.keys(showcase).length} showcase, ${Object.keys(bosses).length} bosses, ${Object.keys(submodels).length} sub-models, ${Object.keys(aliases).length} aliases)`);
  if (bytes > 160 * 1024) {
    console.warn(`WARNING: ${OUT_FILE} exceeds 160 KB budget (${kb} KB)!`);
  }
}

buildIndex();
