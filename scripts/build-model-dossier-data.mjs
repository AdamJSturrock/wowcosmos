#!/usr/bin/env node
/**
 * Build compact per-model Lore & Dossier JSON (`src/models-dossier.json`)
 * used by both Cloudflare Worker Edge-SSR (`/models/<slug>/`) and client-side
 * 3D Studio Lore Dossier drawer (`src/models-page.js`).
 *
 * Usage:
 *   node scripts/build-model-dossier-data.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { boss3DManifest } from '../src/boss-3d-manifest.js';
import { showcase3DManifest } from '../src/showcase-3d-manifest.js';
import { instanceById } from '../src/instances-data.js';
import { expansionById } from '../src/expansion-timeline.js';
import { audioTourById } from '../src/audio-tours-data.js';
import { bossIdToSlug, canonicalModelEntries, SHOWCASE_CANONICAL_OVERRIDES } from '../src/model-slugs.js';
import { getBossLore, getShowcaseLore } from '../src/model-lore.js';
import { BOSS_SPLASH_CURATED, SHOWCASE_SPLASH_CURATED } from '../src/splash-curated.js';
import { atlasNavigationUrl } from '../src/atlas-url.js';
import { socialDestination } from '../src/social-catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'src', 'models-dossier.json');

const SHOWCASE_ROUTES = {
  'arthas-paladin': '#retail/eastern-kingdoms/tirisfal-glades',
  'arthas-death-knight': '#retail/northrend/icecrown',
  'arthas-lich-king': '#retail/icecrown-citadel',
  'arthas-menethil': '#retail/icecrown-citadel',
  'illidan-kaldorei': '#retail/kalimdor/mount-hyjal',
  'illidan-tbc': '#retail/black-temple',
  'illidan-legion': '#retail/argus',
  'illidan-stormrage': '#retail/black-temple',
  'sylvanas-ranger-general': '#retail/eastern-kingdoms/eversong-woods',
  'sylvanas-banshee-queen': '#retail/eastern-kingdoms/tirisfal-glades/undercity',
  'sylvanas-warchief': '#retail/kalimdor/durotar/orgrimmar',
  'sylvanas-mawsworn': '#retail/sanctum-of-domination',
  'sylvanas-restored': '#retail/shadowlands',
  'sylvanas-windrunner': '#retail/sanctum-of-domination',
  'jaina-young': '#retail/kalimdor/dustwallow-marsh',
  'jaina-archmage': '#retail/broken-isles/dalaran',
  'jaina-lord-admiral': '#retail/kul-tiras/tiragarde-sound/boralus',
  'jaina-proudmoore': '#retail/kul-tiras/tiragarde-sound/boralus',
  'anduin-boy-king': '#retail/eastern-kingdoms/elwynn-forest/stormwind-city',
  'anduin-high-king': '#retail/eastern-kingdoms/elwynn-forest/stormwind-city',
  'anduin-domination': '#retail/sepulcher-of-the-first-ones',
  'anduin-tww': '#retail/khaz-algar/hallowfall',
  'anduin-wrynn': '#retail/sepulcher-of-the-first-ones',
  'thrall': '#retail/kalimdor/durotar/orgrimmar',
  'thrall-warchief': '#retail/kalimdor/durotar/orgrimmar',
  'thrall-world-shaman': '#retail/maelstrom',
  'deathwing-neltharion': '#retail/dragon-isles/zaralek-cavern',
  'deathwing-cataclysm': '#retail/deepholm',
  'deathwing-earth-warder': '#retail/dragon-soul',
  'queen-azshara': '#retail/the-eternal-palace',
  'azshara-highborne': '#retail/well-of-eternity',
  'kaelthas-sunstrider': '#retail/the-eye',
  'kaelthas-fel': '#retail/magisters-terrace',
  'kaelthas-revendreth': '#retail/castle-nathria',
  'medivh': '#retail/karazhan',
  'medivh-classic': '#retail/karazhan',
  'medivh-raven': '#retail/karazhan',
  'khadgar': '#retail/broken-isles/dalaran',
  'xalatath': '#retail/khaz-algar',
  'alexstrasza': '#retail/dragon-isles/thaldraszus/valdrakken',
  'alexstrasza-dragon': '#retail/dragon-isles/thaldraszus/valdrakken',
  'the-vindicaar': '#retail/argus',
  'the-xenedar': '#retail/argus',
  'the-exodar': '#retail/kalimdor/azuremyst-isle/the-exodar',
  'tempest-keep': '#retail/outland/netherstorm',
  'the-fel-hammer': '#retail/mardum',
  'dark-portal': '#retail/eastern-kingdoms/blasted-lands',
  'dalaran': '#retail/broken-isles/dalaran',
  'icecrown-citadel': '#retail/icecrown-citadel',
  'naxxramas': '#retail/naxxramas',
  'nordrassil': '#retail/kalimdor/mount-hyjal',
  'sword-of-sargeras': '#retail/kalimdor/silithus',
  'beledar': '#retail/khaz-algar/hallowfall',
  'frostmourne': '#retail/icecrown-citadel',
  'invincible': '#retail/icecrown-citadel',
  'ashes-of-alar': '#retail/the-eye',
  'mimirons-head': '#retail/ulduar',
  'sulfuras': '#retail/molten-core',
  'ashbringer': '#retail/eastern-kingdoms/eastern-plaguelands',
};

const TOUR_RULES = [
  { pattern: /^(arthas|frostmourne|invincible|shadowmourne|helm-of-domination|frozen-throne|icecrown-citadel|boss-1636)/, tourId: 'arthas-menethil' },
  { pattern: /^(illidan|warglaive|the-fel-hammer|maiev|boss-1590)/, tourId: 'illidan-stormrage' },
  { pattern: /^(sylvanas|raeshalare|boss-2441|boss-323)/, tourId: 'sylvanas-windrunner' },
  { pattern: /^(anduin|shalamayne|kingsmourne|varian|boss-2469)/, tourId: 'anduin-wrynn' },
  { pattern: /^(thrall|doomhammer|durotan|grommash|garrosh|gorehowl|varok)/, tourId: 'thrall-son-of-frostwolf' },
  { pattern: /^(jaina|boss-2343|boss-285)/, tourId: 'jaina-proudmoore' },
  { pattern: /^(medivh|atiesh|karazhan|khadgar)/, tourId: 'medivh-last-guardian' },
  { pattern: /^(azshara|queen-azshara|boss-2361|boss-291)/, tourId: 'queen-azshara' },
  { pattern: /^(deathwing|boss-318|boss-333|boss-2523)/, tourId: 'deathwing-earth-warder' },
  { pattern: /^(kaelthas|ashes-of-alar|felomelorn|tempest-keep|the-sunwell|boss-1576|boss-533)/, tourId: 'kaelthas-sunstrider' },
  { pattern: /^(xalatath|dark-heart|alleria|arator)/, tourId: 'xalatath-harbinger' },
  { pattern: /^(magni|muradin|brann|moira|boss-606|boss-1627)/, tourId: 'bronzebeard-legacy' },
  { pattern: /^(alexstrasza|kalecgos|nozdormu|ysera|ebyssian|vyranoth|sabellian|murozond|chromie)/, tourId: 'dragon-aspects-wyrmrest' },
  { pattern: /^(sargeras|amanthul|aggramar|eonar|golganneth|khazgoroth|norgannon|sword-of-sargeras|taeshalach|scythe-of-the-unmaker)/, tourId: 'titan-pantheon-ordering' },
];

const HERO_FAMILIES = [
  ['arthas-paladin', 'arthas-death-knight', 'arthas-lich-king', 'frostmourne', 'invincible', 'helm-of-domination', 'frozen-throne', 'icecrown-citadel'],
  ['illidan-kaldorei', 'illidan-tbc', 'illidan-stormrage', 'warglaives-of-azzinoth', 'maiev-shadowsong', 'the-fel-hammer'],
  ['sylvanas-ranger-general', 'sylvanas-banshee-queen', 'sylvanas-warchief', 'sylvanas-windrunner', 'sylvanas-restored', 'raeshalare'],
  ['anduin-boy-king', 'anduin-high-king', 'anduin-wrynn', 'anduin-tww', 'shalamayne', 'kingsmourne', 'varian'],
  ['jaina-young', 'jaina-archmage', 'jaina-proudmoore'],
  ['thrall', 'thrall-warchief', 'thrall-world-shaman', 'doomhammer', 'durotan', 'grommash-hellscream', 'garrosh-hellscream', 'gorehowl'],
  ['deathwing-neltharion', 'deathwing-cataclysm', 'deathwing-earth-warder', 'alexstrasza', 'alexstrasza-dragon', 'nozdormu-dragon', 'kalecgos-dragon'],
  ['kaelthas-sunstrider', 'kaelthas-fel', 'kaelthas-revendreth', 'ashes-of-alar', 'felomelorn', 'tempest-keep', 'the-sunwell'],
  ['medivh', 'medivh-classic', 'medivh-raven', 'atiesh', 'khadgar'],
  ['xalatath', 'xalatath-blade', 'dark-heart', 'alleria-windrunner', 'arator'],
  ['sargeras', 'amanthul', 'aggramar', 'eonar', 'golganneth', 'khazgoroth', 'norgannon', 'sword-of-sargeras', 'taeshalach'],
  ['the-vindicaar', 'the-xenedar', 'the-exodar', 'the-genedar', 'tempest-keep', 'prophet-velen', 'adal-naaru'],
  ['magni-king', 'magni-bronzebeard', 'muradin', 'brann', 'moira-thaurissan'],
  ['queen-azshara', 'azshara-highborne', 'neptulon'],
  ['ysera-visage', 'ysera-ardenweald', 'ysera-nightmare', 'malfurion', 'tyrande', 'nordrassil'],
];

function findMatchingTour(idOrSlug, instanceId = '') {
  for (const rule of TOUR_RULES) {
    if (rule.pattern.test(idOrSlug)) {
      const tour = audioTourById.get(rule.tourId);
      if (tour) return tour;
    }
  }
  if (instanceId) {
    const direct = audioTourById.get(`raid-${instanceId}`) || audioTourById.get(instanceId);
    if (direct) return direct;
  }
  return null;
}

function dossierAtlasFields(atlas) {
  const hashStart = atlas.indexOf('#');
  if (hashStart < 0) return { atlas };
  const search = atlas.slice(0, hashStart);
  const hash = atlas.slice(hashStart);
  if ((search && !search.startsWith('?')) || socialDestination(hash).hash !== hash) return { atlas };
  return { atlas, atlasPath: atlasNavigationUrl(hash, search, 'en') };
}

export function buildModelDossierData() {
  // Index bosses by instance for fast related-boss lookups
  const bossesByInstance = new Map();
  for (const [bossId, entry] of Object.entries(boss3DManifest)) {
    const instId = entry.instanceId || '';
    if (!instId) continue;
    if (!bossesByInstance.has(instId)) bossesByInstance.set(instId, []);
    bossesByInstance.get(instId).push({
      bossId,
      slug: bossIdToSlug.get(bossId),
      name: entry.name,
    });
  }

  // Index canonical showcase models by category
  const showcaseByCategory = new Map();
  for (const [slug, entry] of Object.entries(showcase3DManifest)) {
    if (Object.hasOwn(SHOWCASE_CANONICAL_OVERRIDES, slug)) continue;
    const cat = String(entry.category || 'hero').toLowerCase();
    if (!showcaseByCategory.has(cat)) showcaseByCategory.set(cat, []);
    showcaseByCategory.get(cat).push({ slug, name: entry.name, cat });
  }

  const dossiers = {};

  for (const item of canonicalModelEntries) {
    if (item.kind === 'showcase') {
      const slug = item.slug;
      const entry = showcase3DManifest[slug];
      const loreInfo = getShowcaseLore(slug);
      const curated = SHOWCASE_SPLASH_CURATED[slug];
      const tour = findMatchingTour(slug, entry.instanceId || '');
      const cat = String(entry.category || 'hero').toLowerCase();

      // Build up to 6 related canonical showcase models (same family first, then same category)
      const related = [];
      const seenRel = new Set([slug]);
      for (const fam of HERO_FAMILIES) {
        if (fam.includes(slug)) {
          for (const relSlug of fam) {
            const canon = SHOWCASE_CANONICAL_OVERRIDES[relSlug] || relSlug;
            if (!seenRel.has(canon) && showcase3DManifest[canon]) {
              seenRel.add(canon);
              related.push({ s: canon, n: showcase3DManifest[canon].name, c: showcase3DManifest[canon].category || 'hero' });
            }
          }
        }
      }
      if (related.length < 6) {
        const peers = showcaseByCategory.get(cat) || [];
        const idx = peers.findIndex(p => p.slug === slug);
        for (let offset = 1; offset <= peers.length && related.length < 6; offset++) {
          const peer = peers[(Math.max(0, idx) + offset) % peers.length];
          if (peer && !seenRel.has(peer.slug)) {
            seenRel.add(peer.slug);
            related.push({ s: peer.slug, n: peer.name, c: peer.cat });
          }
        }
      }

      dossiers[slug] = {
        lore: loreInfo?.lore || '',
        title: loreInfo?.title || '',
        faction: loreInfo?.faction || '',
        origin: loreInfo?.origin || '',
        era: loreInfo?.era || '',
        wiki: loreInfo?.wiki || '',
        tagline: curated?.tagline || '',
        height: Number((Number(entry.height) || 0).toFixed(2)),
        anims: Array.isArray(entry.animations) ? entry.animations : [],
        emitters: Number(entry.m2Emitters || 0),
        file: entry.file || '',
        ...dossierAtlasFields(entry.atlasRoute || SHOWCASE_ROUTES[slug] || ''),
        tourId: tour?.id || '',
        tourTitle: tour?.title || '',
        related: related.slice(0, 6),
      };
    } else {
      const bossId = item.bossId;
      const slug = item.slug;
      const entry = boss3DManifest[bossId];
      const loreInfo = getBossLore(bossId);
      const curated = BOSS_SPLASH_CURATED[bossId];
      const inst = instanceById.get(entry.instanceId);
      const expId = entry.expansion || inst?.expansion || 'classic';
      const expName = expansionById.get(expId)?.name || expId;
      const tour = findMatchingTour(`boss-${bossId}`, entry.instanceId || '');
      const cat = inst?.kind === 'raid' ? 'raid' : 'dungeon';

      // Related models: other bosses in the exact same raid/dungeon!
      const peers = bossesByInstance.get(entry.instanceId) || [];
      const related = peers
        .filter(p => p.slug && p.slug !== slug)
        .slice(0, 6)
        .map(p => ({ s: p.slug, n: p.name, c: cat }));

      dossiers[slug] = {
        lore: loreInfo?.lore || '',
        title: loreInfo?.title || '',
        faction: inst?.name || '',
        origin: loreInfo?.origin || expName,
        era: expName,
        wiki: loreInfo?.wiki || '',
        tagline: curated?.tagline || '',
        height: Number((Number(entry.height) || 0).toFixed(2)),
        anims: Array.isArray(entry.animations) ? entry.animations : [],
        emitters: Number(entry.m2Emitters || 0),
        file: entry.file || '',
        ...dossierAtlasFields(entry.instanceId ? `#retail/${entry.instanceId}` : ''),
        tourId: tour?.id || '',
        tourTitle: tour?.title || '',
        related,
      };
    }
  }

  const json = JSON.stringify(dossiers);
  fs.writeFileSync(OUT_FILE, json, 'utf8');
  const kb = (Buffer.byteLength(json, 'utf8') / 1024).toFixed(1);
  console.log(`Built ${path.relative(ROOT, OUT_FILE)}: ${kb} KB (${Object.keys(dossiers).length} canonical model dossiers)`);
  return { count: Object.keys(dossiers).length, bytes: Buffer.byteLength(json, 'utf8') };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildModelDossierData();
}
