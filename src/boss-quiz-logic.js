// Pure game logic, deterministic PRNG, 4 playable Warcraft quiz variants
// (Raid Boss, World Boss, Hero, Battle Pet), popularity tiers, smart distractors,
// scoring, ranked tiers, Lore Rivals AI, Warcraft book matching, Challenge URL codec,
// and share-card formatting for "Who's That Raid Boss?!" & Variants.
// Zero DOM dependencies so it runs identically in browser and Node tests.

import { raidInstances } from './instances-data.js';
import { boss3DManifest } from './boss-3d-manifest.js';
import { bossRenderUrl, bossRendersById } from './boss-renders.js';
import { showcase3DManifest } from './showcase-3d-manifest.js';
import { canonicalSlugForBoss, SHOWCASE_CANONICAL_OVERRIDES } from './model-slugs.js';
import { buildSocialShareLinks } from './game-social-share.js';

export const EXPANSION_LABELS = Object.freeze({
  classic: 'Classic',
  'burning-crusade': 'The Burning Crusade',
  wrath: 'Wrath of the Lich King',
  cataclysm: 'Cataclysm',
  mists: 'Mists of Pandaria',
  warlords: 'Warlords of Draenor',
  legion: 'Legion',
  'battle-for-azeroth': 'Battle for Azeroth',
  shadowlands: 'Shadowlands',
  dragonflight: 'Dragonflight',
  'the-war-within': 'The War Within',
  midnight: 'Midnight',
});

// ── 4 Playable Pokémon × WoW Variants with Custom Mashup Logos ──────────────

export const QUIZ_VARIANTS = Object.freeze({
  'raid-boss': Object.freeze({
    id: 'raid-boss',
    shortLabel: 'Raid Boss',
    title: "Who's That Raid Boss?!",
    promptTop: "WHO'S THAT",
    promptMain: 'RAID BOSS?!',
    catchphrase: "GOTTA WIPE 'EM ALL!",
    logoSrc: '/src/quiz-logo-raid-boss.webp',
    logoAlt: "Who's That Raid Boss?! — Gotta Wipe 'Em All!",
    nounSingular: 'Raid Boss',
    nounPlural: 'Raid Bosses',
    accent: '#ffd836',
    secondaryAccent: '#e61e2a',
    shardId: null,
    estimatedTotal: 439,
    description: '439 iconic raid bosses across all 66 raids from Molten Core to Midnight.',
  }),
  'world-boss': Object.freeze({
    id: 'world-boss',
    shortLabel: 'World Boss',
    title: "Who's That World Boss?!",
    promptTop: "WHO'S THAT",
    promptMain: 'WORLD BOSS?!',
    catchphrase: 'A WILD BOSS APPEARED!',
    logoSrc: '/src/quiz-logo-world-boss.webp',
    logoAlt: "Who's That World Boss?! — A Wild Boss Appeared!",
    nounSingular: 'World Boss',
    nounPlural: 'World Bosses',
    accent: '#2ee58a',
    secondaryAccent: '#16a34a',
    shardId: 'world-bosses',
    estimatedTotal: 81,
    description: '80+ colossal roaming legends from Azuregos & Fel Reaver to Sha of Anger & Oondasta.',
  }),
  hero: Object.freeze({
    id: 'hero',
    shortLabel: 'Hero',
    title: "Who's That Hero?!",
    promptTop: "WHO'S THAT",
    promptMain: 'HERO?!',
    catchphrase: 'I CHOOSE YOU, CHAMPION!',
    logoSrc: '/src/quiz-logo-hero.webp',
    logoAlt: "Who's That Hero?! — I Choose You, Champion!",
    nounSingular: 'Hero',
    nounPlural: 'Heroes',
    accent: '#38d9ff',
    secondaryAccent: '#1b4fd8',
    shardId: null,
    estimatedTotal: 103,
    description: '100+ legendary Warcraft heroes, Aspects, Titans & villains across every era.',
  }),
  'battle-pet': Object.freeze({
    id: 'battle-pet',
    shortLabel: 'Battle Pet',
    title: "Who's That Battle Pet?!",
    promptTop: "WHO'S THAT",
    promptMain: 'BATTLE PET?!',
    catchphrase: "GOTTA CAGE 'EM ALL!",
    logoSrc: '/src/quiz-logo-battle-pet.webp',
    logoAlt: "Who's That Battle Pet?! — Gotta Cage 'Em All!",
    nounSingular: 'Battle Pet',
    nounPlural: 'Battle Pets',
    accent: '#ff9426',
    secondaryAccent: '#f97316',
    shardId: 'pets',
    estimatedTotal: 2982,
    description: 'Nearly 3,000 live 3D Battle Pets — from Murky & Pepe to obscure critter lookalikes!',
  }),
});

export const QUIZ_VARIANT_LIST = Object.freeze([
  QUIZ_VARIANTS['raid-boss'],
  QUIZ_VARIANTS['world-boss'],
  QUIZ_VARIANTS.hero,
  QUIZ_VARIANTS['battle-pet'],
]);

export const BOSS_QUIZ_DIFFICULTIES = Object.freeze({
  easy: Object.freeze({
    id: 'easy',
    label: 'Easy',
    badge: 'LFR Legend',
    tagline: 'Iconic Legends · 25s · Era Hint',
    description: 'Only the most iconic fan-favorite legends with distinct cross-era choices.',
    timerSec: 25,
    showExpansionHint: true,
    allowFiftyFifty: true,
    twistAngle: false,
    multiplier: 1.0,
    maxBasePerRound: 1000,
    accent: '#39e58c',
    tiers: Object.freeze([1]),
  }),
  medium: Object.freeze({
    id: 'medium',
    label: 'Medium',
    badge: 'Normal Raider',
    tagline: 'Iconic & Memorable · 20s',
    description: 'Well-known classics & memorable favorites across every expansion with mixed choices.',
    timerSec: 20,
    showExpansionHint: false,
    allowFiftyFifty: true,
    twistAngle: false,
    multiplier: 1.25,
    maxBasePerRound: 1250,
    accent: '#38d9ff',
    tiers: Object.freeze([1, 2]),
  }),
  hard: Object.freeze({
    id: 'hard',
    label: 'Hard',
    badge: 'Heroic Veteran',
    tagline: 'Deep Roster · Confusable Choices · 15s',
    description: 'Veteran deep roster with same-era, same-family & same-silhouette trick answers.',
    timerSec: 15,
    showExpansionHint: false,
    allowFiftyFifty: true,
    twistAngle: false,
    multiplier: 1.5,
    maxBasePerRound: 1500,
    accent: '#f59e0b',
    tiers: Object.freeze([1, 2, 3]),
  }),
  insane: Object.freeze({
    id: 'insane',
    label: 'Insane',
    badge: 'Mythic Hall of Fame',
    tagline: 'Full Catalog · Lookalikes · Rotated Silhouette · 12s',
    description: 'Deepest cuts, same-raid/family lookalikes, off-angle 3D silhouettes, and a brutal 12s clock.',
    timerSec: 12,
    showExpansionHint: false,
    allowFiftyFifty: false,
    twistAngle: true,
    multiplier: 2.0,
    maxBasePerRound: 2000,
    accent: '#ff3355',
    tiers: Object.freeze([1, 2, 3, 4]),
  }),
});

export const BOSS_QUIZ_DIFFICULTY_LIST = Object.freeze([
  BOSS_QUIZ_DIFFICULTIES.easy,
  BOSS_QUIZ_DIFFICULTIES.medium,
  BOSS_QUIZ_DIFFICULTIES.hard,
  BOSS_QUIZ_DIFFICULTIES.insane,
]);

export const BOSS_QUIZ_MODES = Object.freeze({
  daily: Object.freeze({
    id: 'daily',
    label: 'Daily Challenge',
    rounds: 5,
    tagline: 'One shared 5-round global seed per variant & difficulty · Resets 00:00 UTC',
  }),
  ranked: Object.freeze({
    id: 'ranked',
    label: 'Ranked 10-Round',
    rounds: 10,
    tagline: '10-round ranked ladder match · Lore Rivals · Competitive Rank Tiers',
  }),
  endless: Object.freeze({
    id: 'endless',
    label: 'Endless Survival',
    rounds: Infinity,
    tagline: 'Survive back-to-back silhouettes · 3 Wipes (1 on Insane)',
  }),
});

export const DAILY_EPOCH_UTC_MS = Date.UTC(2026, 3, 1);

export const BOSS_LORE_RIVALS = Object.freeze([
  Object.freeze({
    id: 'brann',
    name: 'Brann Bronzebeard',
    shortName: 'Brann',
    title: 'Titan Raid Archaeologist',
    monogram: 'BB',
    accent: '#f5a623',
    specialtyExpansions: Object.freeze(['wrath', 'classic', 'cataclysm', 'the-war-within']),
    baseSkill: 0.78,
    quips: Object.freeze({
      correct: "Knew that silhouette from me field journal!",
      wrong: "Blast it, too dark in that chamber!",
    }),
  }),
  Object.freeze({
    id: 'chromie',
    name: 'Chromie',
    shortName: 'Chromie',
    title: 'Bronze Lore Historian',
    monogram: 'CH',
    accent: '#38d9ff',
    specialtyExpansions: Object.freeze(['dragonflight', 'burning-crusade', 'cataclysm', 'midnight']),
    baseSkill: 0.84,
    quips: Object.freeze({
      correct: "Oh! I bumped into them next Thursday!",
      wrong: "Wait—was that the Classic timeline or the Remastered one?",
    }),
  }),
  Object.freeze({
    id: 'khadgar',
    name: 'Archmage Khadgar',
    shortName: 'Khadgar',
    title: 'Guardian of Karazhan',
    monogram: 'KH',
    accent: '#c084fc',
    specialtyExpansions: Object.freeze(['burning-crusade', 'warlords', 'legion', 'the-war-within']),
    baseSkill: 0.86,
    quips: Object.freeze({
      correct: "A textbook silhouette. Bring me 4,986 more.",
      wrong: "Hmm. Fel smoke obscured my scrying crystal.",
    }),
  }),
  Object.freeze({
    id: 'cho',
    name: 'Lorewalker Cho',
    shortName: 'Cho',
    title: 'Keeper of the Scrolls',
    monogram: 'LC',
    accent: '#4ade80',
    specialtyExpansions: Object.freeze(['mists', 'battle-for-azeroth', 'shadowlands', 'dragonflight']),
    baseSkill: 0.81,
    quips: Object.freeze({
      correct: "Ah! A legendary tale told in shadow and steel!",
      wrong: "Even a Lorewalker must double-check the scrolls.",
    }),
  }),
  Object.freeze({
    id: 'millhouse',
    name: 'Millhouse Manastorm',
    shortName: 'Millhouse',
    title: 'Self-Proclaimed Mythic Lead',
    monogram: 'MM',
    accent: '#fb7185',
    specialtyExpansions: Object.freeze(['classic', 'burning-crusade', 'shadowlands']),
    baseSkill: 0.58,
    quips: Object.freeze({
      correct: "HAHA! I'M GONNA LIGHT THIS QUIZ UP, SWEET CHEEKS!",
      wrong: "Hey, the shadow looked JUST like me! Honest mistake!",
    }),
  }),
]);

// ── Curated Popularity Sets ─────────────────────────────────────────────────

const DUPLICATE_OR_NON_CHARACTER_IDS = new Set([
  '1764', '1627', '881', '2344', '2341',
]);

const TIER_1_BOSS_IDS = new Set([
  '1528', '1536', '1551', '1651', '90008', '2670',
  '1590', '1576', '1572', '1581', '1596', '1565', '1566', '1563', '90016',
  '1636', '1615', '1649', '1650', '1647', '1635', '1631', '1624', '1623', '1617', '1610', '1614', '1619',
  '333', '318', '198', '167', '155', '168', '174',
  '869', '832', '709', '726',
  '959', '1438', '1395', '1197',
  '1737', '1726', '1829', '1819', '1750', '1743', '1898', '2031', '1984',
  '2361', '2343', '2147', '2335', '2334', '2368', '2375',
  '2424', '2441', '2464', '2469',
  '2499', '2519', '2520', '2523',
  '2602', '2646', '2691', '2601',
  '2738', '2739', '2740',
]);

const TIER_2_BOSS_IDS = new Set([
  '1524', '1527', '1520', '1522', '1530', '1535', '1529', '1549', '1546', '1550', '1543', '90004', '90005', '90007',
  '1553', '1554', '1557', '1559', '1561', '1556', '1568', '1569', '1573', '1574', '1583', '1585', '1587', '1588', '1589', '1591', '1592', '1593', '1594', '1595', '90011', '90015',
  '1603', '1605', '1606', '1609', '1613', '1616', '1637', '1640', '1642', '1644', '1645', '1646', '1648', '1625', '1628', '1629', '1630', '1632', '1633', '1634', '1652',
  '170', '171', '169', '157', '192', '193', '194', '195', '196', '197', '331', '332',
  '743', '742', '819', '828', '824', '831', '818', '852', '867', '868', '850', '851', '865', '853',
  '1128', '971', '1195', '1155', '1122', '1161', '1147', '1162', '1203', '1396', '1372', '1433', '1427', '1391', '1447',
  '1703', '1738', '1667', '1704', '1731', '1751', '1762', '1713', '1732', '1862', '1861', '1897', '1873', '1992', '1987', '2025', '2009', '2004', '1986', '1983',
  '2168', '2167', '2195', '2194', '2325', '2342', '2337', '2332', '2353', '2354', '2349', '2374', '2370', '2364', '2366',
  '2393', '2429', '2422', '2418', '2426', '2394', '2425', '2435', '2442', '2444', '2443', '2447', '2440', '2463', '2457', '2467', '2460', '2461',
  '2480', '2500', '2482', '2491', '2493', '2522', '2525', '2532', '2527', '2564', '2557', '2553', '2556', '2563', '2565',
  '2607', '2611', '2609', '2612', '2608', '2639', '2641', '2642', '2644', '2645', '2687', '2688', '2690',
  '2795', '2733', '2736', '2895', '2896',
]);

const TIER_4_RAID_IDS = new Set([
  'baradin-hold', 'vault-of-archavon', 'ruins-of-ahnqiraj', 'blackrock-depths-raid',
  'crucible-of-storms', 'sporefall', 'the-tidebound-grotto', 'the-venomous-abyss',
  'the-unbinding-of-kithix', 'the-voidspire',
]);

// Iconic Hero Tier 1 (Primary canonical forms — no duplicate character versions in Easy!)
const TIER_1_HERO_SLUGS = new Set([
  'arthas-lich-king', 'illidan-stormrage', 'sylvanas-windrunner', 'thrall',
  'jaina-proudmoore', 'alexstrasza', 'deathwing-cataclysm', 'anduin-high-king',
  'varian', 'xalatath', 'sargeras', 'khadgar', 'chromie', 'brann',
  'guldan', 'garrosh-hellscream', 'grommash-hellscream', 'queen-azshara',
  'alleria-windrunner', 'kaelthas-sunstrider', 'medivh', 'prophet-velen',
  'tyrande', 'malfurion', 'voljin', 'bwonsamdi', 'chen-stormstout',
  'bolvar-lich-king', 'genn-greymane', 'baine-bloodhoof', 'uther', 'tirion',
  'maiev', 'magni-bronzebeard', 'durotan', 'nozdormu-dragon', 'ysera-dragon',
  'kalecgos-dragon', 'amanthul', 'aggramar', 'eonar', 'turalyon', 'wrathion',
  'rexxar', 'lor-themar', 'lorthemar', 'darion-mograine', 'adal-naaru',
]);

// Iconic World Boss names (Tier 1 Easy pool)
const TIER_1_WORLD_BOSS_NAMES = new Set([
  'azuregos', 'doomwalker', 'fel reaver', 'fel reaver hellfire colossus',
  'supreme lord kazzak', 'lord kazzak', 'sha of anger', 'nalak the storm lord',
  'oondasta', 'galleon', 'rukhmar', 'ysondre', 'ysondre dragon of nightmare',
  'emeriss', 'lethon', 'taerar', 'ordos', 'supreme lord kazzak',
  'drov the ruiner', 'tarlna the ageless', 'nithogg', 'withered jim',
  'na zak the fiend', 'j i rak', 't zane', 'kraulok', 'dunegorger kraulok',
  'mortanis', 'nurgash muckformed', 'oranomonos the everbranching', 'valinor',
  'basrikron', 'bazual', 'liskanoth', 'strunraan', 'aurostor', 'kordac',
]);

// Famous Battle Pet name patterns for Tier 1 Easy & Tier 2 Medium!
const TIER_1_PET_PATTERNS = [
  /^murky$/i, /^grunty$/i, /^pepe$/i, /^lil' ragnaros$/i, /^lil' kt$/i, /^lil' xt$/i,
  /^lil' deathwing$/i, /^lil' tarecgosa$/i, /^cinder kitten$/i, /^anubisath idol$/i,
  /^unborn val'kyr$/i, /^chrominius$/i, /^ikky$/i, /^core hound pup$/i,
  /^mechanical squirrel$/i, /^clockwork gnome$/i, /^disgusting oozeling$/i,
  /^mini diablo$/i, /^zergling$/i, /^panda cub$/i, /^netherwhelp$/i,
  /^molten corgi$/i, /^alterac brew-pup$/i, /^argi$/i, /^baa'l$/i, /^uuna$/i,
  /^jenafur$/i, /^soul of the aspects$/i, /^moonkin hatchling$/i, /^pandaren monk$/i,
  /^cenarion hatchling$/i, /^bananas$/i, /^hippogryph hatchling$/i,
  /^feline familiar$/i, /^sinister squashling$/i, /^willy$/i, /^mr\. chilly$/i,
  /^mr\. bigglesworth$/i, /^perky pug$/i, /^onyxian whelpling$/i,
  /^emerald proto-whelp$/i, /^iron starlette$/i, /^teroclaw hatchling$/i,
  /^graves$/i, /^squirky$/i, /^daisy$/i, /^dottie$/i, /^corgi pup$/i,
  /^fossilized hatchling$/i, /^spectral tiger cub$/i, /^phoenix hatchling$/i,
  /^magical crawdad$/i, /^egbert$/i, /^peanut$/i, /^mojo$/i, /^jubling$/i,
  /^sprite darter hatchling$/i, /^darkmoon tonk$/i, /^darkmoon zeppelin$/i,
  /^pygmy cow$/i, /^bombay cat$/i, /^siamese cat$/i, /^calico cat$/i,
  /^crimson whelpling$/i, /^dark whelpling$/i, /^emerald whelpling$/i,
  /^azure whelpling$/i, /^mechanical chicken$/i, /^lil' smoky$/i, /^pet bombling$/i,
  /^tranquil mechanical yeti$/i, /^curious wolvar pup$/i, /^curious oracle hatchling$/i,
  /^mini tyrael$/i, /^gurky$/i, /^lurky$/i, /^murkablo$/i, /^murkalot$/i,
  /^deathy$/i, /^blossoming ancient$/i, /^brightpaw$/i, /^mischief$/i,
  /^shadow$/i, /^whomper$/i, /^daisy$/i, /^cap'n crackers$/i, /^crackers$/i,
  /^tottle$/i, /^baboon$/i, /^lil' nefarian$/i, /^lil' ursoc$/i,
];

const TIER_2_PET_KEYWORDS = /whelp|murloc|corgi|kitten|cat|pup|dragon|phoenix|elemental|mechanical|yeti|infernal|imp|void|fel|sha|pandaren|gnome|goblin|proto|nether|spectral|ghost|val'kyr|anubisath|darkmoon|lil'|mini|baby|hatchling|cub|spirit/i;

function normalizeName(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/['’"`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function classifySizeClass(entry) {
  const h = Number(entry?.height || 0);
  if (h >= 35) return 'colossal';
  if (h >= 12) return 'large';
  if (h >= 4) return 'medium';
  return 'small';
}

// ── Deterministic Hashing & PRNG ────────────────────────────────────────────

export function hashSeed(input) {
  const str = String(input ?? '');
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let state = (typeof seed === 'number' && Number.isFinite(seed))
    ? (seed >>> 0)
    : hashSeed(seed);
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function utcDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dailySeedForDate(date = new Date(), difficulty = 'medium', variant = 'raid-boss') {
  const diffId = BOSS_QUIZ_DIFFICULTIES[difficulty] ? difficulty : 'medium';
  const varId = QUIZ_VARIANTS[variant] ? variant : 'raid-boss';
  // Keep raid-boss seed cleanly namespaced while giving each variant its own daily set
  return varId === 'raid-boss'
    ? hashSeed(`wowcosmos:boss-quiz:daily:${utcDateKey(date)}:${diffId}`)
    : hashSeed(`wowcosmos:boss-quiz:daily:${utcDateKey(date)}:${varId}:${diffId}`);
}

export function dailyNumberForDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const dayStart = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const diffDays = Math.floor((dayStart - DAILY_EPOCH_UTC_MS) / 86400000);
  return Math.max(1, diffDays + 1);
}

export function msUntilNextUtcMidnight(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const nextMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
  return Math.max(0, nextMidnight - d.getTime());
}

function deterministicShuffle(items, rng) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

// ── Pool Builders for All 4 Variants ────────────────────────────────────────

function classifyBossTier(bossId, raid, isEndBoss, indexInRaid) {
  if (TIER_1_BOSS_IDS.has(bossId)) return 1;
  if (TIER_2_BOSS_IDS.has(bossId)) return 2;
  if (TIER_4_RAID_IDS.has(raid.id) && !isEndBoss) return 4;
  if (isEndBoss) return 2;
  if (indexInRaid === 0 || raid.bosses.length <= 4) return 3;
  const h = hashSeed(`tier:${raid.id}:${bossId}`);
  return (h % 10) < 4 ? 4 : 3;
}

export function buildRaidBossPool() {
  const seenIds = new Set();
  const pool = [];

  for (const raid of raidInstances) {
    const bosses = Array.isArray(raid.bosses) ? raid.bosses : [];
    const lastIdx = bosses.length - 1;

    bosses.forEach((boss, idx) => {
      const id = String(boss.id);
      if (seenIds.has(id) || DUPLICATE_OR_NON_CHARACTER_IDS.has(id)) return;
      const m3d = boss3DManifest[id];
      if (!m3d) return;
      seenIds.add(id);

      const isEndBoss = idx === lastIdx;
      const slug = canonicalSlugForBoss(id) || `boss-${id}`;
      const tier = classifyBossTier(id, raid, isEndBoss, idx);
      const rawRender = bossRendersById[id];
      let renderUrl = '';
      if (typeof rawRender === 'number') {
        renderUrl = bossRenderUrl(rawRender);
      } else if (Array.isArray(rawRender) && rawRender[0]?.[0]) {
        renderUrl = bossRenderUrl(rawRender[0][0]);
      } else if (rawRender && typeof rawRender === 'object' && rawRender.src) {
        renderUrl = rawRender.src;
      }

      pool.push(Object.freeze({
        id,
        variant: 'raid-boss',
        resolveKind: 'boss',
        name: boss.name,
        normalizedName: normalizeName(boss.name),
        groupId: raid.id,
        groupName: raid.name,
        raidId: raid.id,
        raidName: raid.name,
        expansion: raid.expansion,
        expansionLabel: EXPANSION_LABELS[raid.expansion] || raid.expansion,
        parentRegion: raid.parentRegion || '',
        parentZone: raid.parentZone || '',
        slug,
        isEndBoss,
        tier,
        humanoid: Boolean(m3d.humanoid),
        height: Number(m3d.height || 0),
        sizeClass: classifySizeClass(m3d),
        glbFile: m3d.file,
        renderUrl,
        modelPath: `/models/${slug}/`,
        atlasHash: `#retail/${raid.id}`,
      }));
    });
  }

  return pool;
}

export function buildHeroPool() {
  const pool = [];
  const seenSlugs = new Set();

  for (const [slug, entry] of Object.entries(showcase3DManifest)) {
    if (entry.category !== 'hero') continue;
    if (Object.hasOwn(SHOWCASE_CANONICAL_OVERRIDES, slug)) continue;
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const exp = entry.expansion || 'classic';
    const isAltForm = /\([^)]+\)/.test(entry.name || '');
    const tier = TIER_1_HERO_SLUGS.has(slug)
      ? 1
      : (!isAltForm ? 2 : (hashSeed(`hero-tier:${slug}`) % 10 < 5 ? 3 : 4));

    const factionOrOrigin = entry.faction || entry.subtitle || entry.origin || 'Azeroth Hero';
    const cdiRender = entry.cdiId ? bossRenderUrl(entry.cdiId) : '';

    pool.push(Object.freeze({
      id: `hero:${slug}`,
      variant: 'hero',
      resolveKind: 'showcase',
      name: entry.name || slug,
      normalizedName: normalizeName(entry.name || slug),
      groupId: normalizeName(factionOrOrigin) || exp,
      groupName: factionOrOrigin,
      raidId: '',
      raidName: factionOrOrigin,
      expansion: exp,
      expansionLabel: EXPANSION_LABELS[exp] || exp,
      parentRegion: '',
      parentZone: '',
      slug,
      tier,
      humanoid: Number(entry.height || 0) < 8,
      height: Number(entry.height || 0),
      sizeClass: classifySizeClass(entry),
      glbFile: entry.file || '',
      renderUrl: cdiRender,
      modelPath: `/models/${slug}/`,
      atlasHash: entry.atlasRoute || '#retail/world',
    }));
  }

  return pool;
}

/**
 * Build the World Boss pool from showcase3DManifest + optional R2 shard entries (`world-bosses.json`).
 */
export function buildWorldBossPool(shardEntries = null) {
  const pool = [];
  const seenNames = new Set();

  const pushWb = (slug, entry, isShowcase) => {
    const name = entry?.name || slug;
    const norm = normalizeName(name);
    if (!norm || seenNames.has(norm)) return;
    seenNames.add(norm);

    const exp = entry.expansion || 'classic';
    const zone = entry.zone || entry.origin || entry.subtitle || 'Azeroth World Boss';
    const isT1 = isShowcase || TIER_1_WORLD_BOSS_NAMES.has(norm);
    const tier = isT1 ? 1 : (['mists', 'wrath', 'classic', 'burning-crusade', 'warlords', 'legion'].includes(exp) ? 2 : (hashSeed(`wb:${slug}`) % 10 < 4 ? 4 : 3));
    const renderUrl = entry.cdiId ? bossRenderUrl(entry.cdiId) : '';

    pool.push(Object.freeze({
      id: `wb:${slug}`,
      variant: 'world-boss',
      resolveKind: isShowcase ? 'showcase' : 'shard',
      shardId: isShowcase ? null : 'world-bosses',
      name,
      normalizedName: norm,
      groupId: normalizeName(zone) || exp,
      groupName: zone,
      raidId: '',
      raidName: zone,
      expansion: exp,
      expansionLabel: EXPANSION_LABELS[exp] || exp,
      parentRegion: '',
      parentZone: normalizeName(zone).replaceAll(' ', '-'),
      slug,
      tier,
      humanoid: Number(entry.height || 0) < 6,
      height: Number(entry.height || 0),
      sizeClass: classifySizeClass(entry),
      glbFile: entry.file || '',
      renderUrl,
      modelPath: isShowcase ? `/models/${slug}/` : `/models/?model=${encodeURIComponent(slug)}`,
      atlasHash: entry.atlasRoute || '#retail/world',
    }));
  };

  for (const [slug, entry] of Object.entries(showcase3DManifest)) {
    if (entry.category !== 'world-boss') continue;
    if (Object.hasOwn(SHOWCASE_CANONICAL_OVERRIDES, slug)) continue;
    pushWb(slug, entry, true);
  }

  if (shardEntries && typeof shardEntries === 'object') {
    for (const [slug, entry] of Object.entries(shardEntries)) {
      pushWb(slug, entry, false);
    }
  }

  return pool;
}

/**
 * Build the Battle Pet pool from R2 shard entries (`pets.json`, ~2,982 live 3D Battle Pets!).
 */
export function buildBattlePetPool(shardEntries = null) {
  if (!shardEntries || typeof shardEntries !== 'object') return [];
  const pool = [];
  const seenNames = new Set();

  for (const [slug, entry] of Object.entries(shardEntries)) {
    const name = String(entry?.name || '').trim();
    const norm = normalizeName(name);
    if (!norm || seenNames.has(norm)) continue;
    seenNames.add(norm);

    const exp = entry.expansion || 'classic';
    const family = entry.subtitle || 'Battle Pet';
    let tier = 4;
    if (TIER_1_PET_PATTERNS.some((re) => re.test(name))) {
      tier = 1;
    } else if (TIER_2_PET_KEYWORDS.test(name)) {
      tier = (hashSeed(`pet2:${slug}`) % 10) < 5 ? 2 : 3;
    } else {
      tier = (hashSeed(`pet3:${slug}`) % 10) < 4 ? 3 : 4;
    }

    const renderUrl = entry.cdiId ? bossRenderUrl(entry.cdiId) : '';

    pool.push(Object.freeze({
      id: `pet:${slug}`,
      variant: 'battle-pet',
      resolveKind: 'shard',
      shardId: 'pets',
      name,
      normalizedName: norm,
      groupId: normalizeName(family) || 'pet',
      groupName: family,
      raidId: '',
      raidName: family,
      expansion: exp,
      expansionLabel: EXPANSION_LABELS[exp] || exp,
      parentRegion: '',
      parentZone: '',
      slug,
      tier,
      humanoid: /humanoid/i.test(family),
      height: Number(entry.height || 0),
      sizeClass: classifySizeClass(entry),
      glbFile: entry.file || '',
      renderUrl,
      modelPath: `/models/?model=${encodeURIComponent(slug)}`,
      atlasHash: '#retail/world',
    }));
  }

  return pool;
}

export const ALL_RAID_BOSSES = Object.freeze(buildRaidBossPool());
export const ALL_HEROES = Object.freeze(buildHeroPool());
export const SHOWCASE_WORLD_BOSSES = Object.freeze(buildWorldBossPool());
export const RAID_BOSS_BY_ID = new Map(ALL_RAID_BOSSES.map((b) => [b.id, b]));

// ── Difficulty Pools & Smart Distractor Generation (Works for ALL 4 Variants!) ──

export function getPoolForDifficulty(difficultyId = 'medium', allItems = ALL_RAID_BOSSES) {
  const diff = BOSS_QUIZ_DIFFICULTIES[difficultyId] || BOSS_QUIZ_DIFFICULTIES.medium;
  const allowed = new Set(diff.tiers);
  const filtered = allItems.filter((b) => allowed.has(b.tier));
  // Ensure even small variants always have enough items to play a 10-round match
  if (filtered.length >= 12 || allItems.length <= filtered.length) return filtered;
  return allItems;
}

export function selectRoundBosses(
  difficultyId = 'medium',
  seed = 1,
  count = 10,
  excludeIds = new Set(),
  allItems = ALL_RAID_BOSSES,
) {
  const rng = mulberry32(seed);
  const pool = getPoolForDifficulty(difficultyId, allItems).filter((b) => !excludeIds.has(b.id));
  if (!pool.length) return [];

  let ordered;
  if (difficultyId === 'insane') {
    const deepCuts = deterministicShuffle(pool.filter((b) => b.tier >= 3), rng);
    const known = deterministicShuffle(pool.filter((b) => b.tier < 3), rng);
    ordered = [];
    let di = 0;
    let ki = 0;
    while (di < deepCuts.length || ki < known.length) {
      for (let k = 0; k < 4 && di < deepCuts.length; k += 1) ordered.push(deepCuts[di++]);
      if (ki < known.length) ordered.push(known[ki++]);
    }
  } else if (difficultyId === 'hard') {
    const midDeep = deterministicShuffle(pool.filter((b) => b.tier >= 2), rng);
    const icons = deterministicShuffle(pool.filter((b) => b.tier === 1), rng);
    ordered = [];
    let mi = 0;
    let ii = 0;
    while (mi < midDeep.length || ii < icons.length) {
      for (let k = 0; k < 3 && mi < midDeep.length; k += 1) ordered.push(midDeep[mi++]);
      if (ii < icons.length) ordered.push(icons[ii++]);
    }
  } else {
    ordered = deterministicShuffle(pool, rng);
  }

  const picked = [];
  const usedGroups = new Set();
  const usedNames = new Set();

  for (const item of ordered) {
    if (picked.length >= count) break;
    if (usedGroups.has(item.groupId) || usedNames.has(item.normalizedName)) continue;
    picked.push(item);
    if (item.groupId) usedGroups.add(item.groupId);
    usedNames.add(item.normalizedName);
  }
  for (const item of ordered) {
    if (picked.length >= count) break;
    if (usedNames.has(item.normalizedName)) continue;
    picked.push(item);
    usedNames.add(item.normalizedName);
  }

  return picked;
}

export function buildQuestionChoices(target, difficultyId = 'medium', roundSeed = 1, allItems = ALL_RAID_BOSSES) {
  const rng = mulberry32(hashSeed(`choices:${difficultyId}:${target.id}:${roundSeed}`));
  const pool = getPoolForDifficulty(difficultyId, allItems);
  const candidates = pool.filter(
    (b) => b.id !== target.id && b.normalizedName !== target.normalizedName,
  );
  const fallbackAll = allItems.filter(
    (b) => b.id !== target.id && b.normalizedName !== target.normalizedName,
  );

  const chosen = [];
  const usedNames = new Set([target.normalizedName]);
  const usedGroups = new Set();

  const tryPick = (list, limit, { allowSameGroup = true } = {}) => {
    const shuffled = deterministicShuffle(list, rng);
    for (const b of shuffled) {
      if (chosen.length >= limit) break;
      if (usedNames.has(b.normalizedName)) continue;
      if (!allowSameGroup && b.groupId && (b.groupId === target.groupId || usedGroups.has(b.groupId))) continue;
      chosen.push(b);
      usedNames.add(b.normalizedName);
      if (b.groupId) usedGroups.add(b.groupId);
    }
  };

  if (difficultyId === 'easy') {
    const diffExp = candidates.filter((b) => b.expansion !== target.expansion);
    tryPick(diffExp, 3, { allowSameGroup: false });
    tryPick(candidates, 3, { allowSameGroup: false });
    tryPick(fallbackAll, 3, { allowSameGroup: true });
  } else if (difficultyId === 'medium') {
    const sameExp = candidates.filter((b) => b.expansion === target.expansion && b.groupId !== target.groupId);
    const diffExp = candidates.filter((b) => b.expansion !== target.expansion);
    tryPick(sameExp, 1, { allowSameGroup: false });
    tryPick(diffExp, 3, { allowSameGroup: false });
    tryPick(candidates, 3, { allowSameGroup: true });
    tryPick(fallbackAll, 3, { allowSameGroup: true });
  } else if (difficultyId === 'hard') {
    const sameExpAndShape = candidates.filter(
      (b) => b.expansion === target.expansion && (b.humanoid === target.humanoid || b.sizeClass === target.sizeClass || b.groupId === target.groupId),
    );
    const sameExp = candidates.filter((b) => b.expansion === target.expansion);
    const sameShape = candidates.filter(
      (b) => b.humanoid === target.humanoid && b.sizeClass === target.sizeClass,
    );
    tryPick(sameExpAndShape, 2, { allowSameGroup: true });
    tryPick(sameExp, 3, { allowSameGroup: true });
    tryPick(sameShape, 3, { allowSameGroup: true });
    tryPick(candidates, 3, { allowSameGroup: true });
    tryPick(fallbackAll, 3, { allowSameGroup: true });
  } else {
    // INSANE: Same raid / same pet family / same faction lookalikes first!
    const sameGroup = fallbackAll.filter((b) => target.groupId && b.groupId === target.groupId);
    const sameExpAndShape = fallbackAll.filter(
      (b) => b.expansion === target.expansion && b.humanoid === target.humanoid && b.sizeClass === target.sizeClass,
    );
    const sameExp = fallbackAll.filter((b) => b.expansion === target.expansion);
    tryPick(sameGroup, 2, { allowSameGroup: true });
    tryPick(sameExpAndShape, 3, { allowSameGroup: true });
    tryPick(sameExp, 3, { allowSameGroup: true });
    tryPick(fallbackAll, 3, { allowSameGroup: true });
  }

  const rawOptions = [target, ...chosen.slice(0, 3)];
  const shuffled = deterministicShuffle(rawOptions, rng);

  return shuffled.map((item, idx) => ({
    letter: ['A', 'B', 'C', 'D'][idx],
    bossId: item.id,
    name: item.name,
    raidName: item.groupName || item.raidName || '',
    expansionLabel: item.expansionLabel,
    isCorrect: item.id === target.id,
  }));
}

export function silhouetteYawTwist(difficultyId, itemId, seed) {
  if (difficultyId !== 'insane') return 0;
  const rng = mulberry32(hashSeed(`yaw:${itemId}:${seed}`));
  const sign = rng() < 0.5 ? -1 : 1;
  const deg = 45 + rng() * 90;
  return (sign * deg * Math.PI) / 180;
}

// ── Scoring, Streaks & Rank Tiers ───────────────────────────────────────────

export function quizTimeRemaining(timerSec, startedAt, now) {
  return Math.max(0, Math.min(timerSec, timerSec - (now - startedAt) / 1000));
}

export function scoreBossAnswer({
  correct = false,
  difficultyId = 'medium',
  timeRemainingSec = 0,
  streakAfter = 0,
  usedFiftyFifty = false,
} = {}) {
  if (!correct) {
    return {
      points: 0,
      basePoints: 0,
      speedBonus: 0,
      streakBonus: 0,
      multiplier: BOSS_QUIZ_DIFFICULTIES[difficultyId]?.multiplier || 1,
    };
  }
  const diff = BOSS_QUIZ_DIFFICULTIES[difficultyId] || BOSS_QUIZ_DIFFICULTIES.medium;
  const clampedTime = Math.max(0, Math.min(diff.timerSec, Number(timeRemainingSec) || 0));
  const speedRatio = diff.timerSec > 0 ? clampedTime / diff.timerSec : 0;

  const basePoints = 600;
  const speedBonus = Math.round(speedRatio * 400);
  const streakBonus = Math.min(Math.max(0, streakAfter - 1), 5) * 50;
  const lifelineMult = usedFiftyFifty ? 0.75 : 1;
  const points = Math.round((basePoints + speedBonus + streakBonus) * diff.multiplier * lifelineMult);

  return { points, basePoints, speedBonus, streakBonus, multiplier: diff.multiplier };
}

export function maxPossibleScore(roundsCount = 5, difficultyId = 'medium') {
  const diff = BOSS_QUIZ_DIFFICULTIES[difficultyId] || BOSS_QUIZ_DIFFICULTIES.medium;
  let total = 0;
  for (let i = 1; i <= roundsCount; i += 1) {
    total += scoreBossAnswer({
      correct: true,
      difficultyId,
      timeRemainingSec: diff.timerSec,
      streakAfter: i,
    }).points;
  }
  return total;
}

export function computeRankTier({ accuracy = 0, totalScore = 0, maxScore = 1, difficultyId = 'medium' } = {}) {
  const pct = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
  if (difficultyId === 'insane' && accuracy >= 80 && pct >= 65) {
    return { id: 'hall-of-fame', title: 'Hall of Fame Mythic', short: 'HOF', color: '#ff3355', badge: '👑' };
  }
  if (accuracy >= 90 && pct >= 70) {
    return { id: 'cutting-edge', title: 'Cutting Edge Legend', short: 'CE', color: '#f59e0b', badge: '🏆' };
  }
  if (accuracy >= 75) {
    return { id: 'aotc', title: 'Ahead of the Curve', short: 'AOTC', color: '#c084fc', badge: '⚔️' };
  }
  if (accuracy >= 60) {
    return { id: 'heroic', title: 'Heroic Champion', short: 'HEROIC', color: '#38d9ff', badge: '🛡️' };
  }
  if (accuracy >= 40) {
    return { id: 'normal', title: 'Azeroth Veteran', short: 'NORMAL', color: '#39e58c', badge: '🔥' };
  }
  return { id: 'lfr', title: 'LFR Floor Tank', short: 'LFR', color: '#94a3b8', badge: '💀' };
}

export function simulateRivalsRound(target, difficultyId = 'medium', roundIndex = 0, seed = 1, prevStreaks = {}) {
  const diff = BOSS_QUIZ_DIFFICULTIES[difficultyId] || BOSS_QUIZ_DIFFICULTIES.medium;
  const diffPenalty = { easy: 0.1, medium: 0, hard: -0.1, insane: -0.22 }[difficultyId] ?? 0;

  return BOSS_LORE_RIVALS.map((rival) => {
    const rng = mulberry32(hashSeed(`rival:${rival.id}:${target.id}:${roundIndex}:${seed}`));
    const isSpecialty = rival.specialtyExpansions.includes(target.expansion);
    const tierAdj = target.tier === 1 ? 0.1 : target.tier === 2 ? 0.03 : target.tier === 3 ? -0.06 : -0.14;
    const hitChance = Math.max(0.22, Math.min(0.96, rival.baseSkill + diffPenalty + tierAdj + (isSpecialty ? 0.1 : 0)));
    const correct = rng() < hitChance;
    const prevStreak = prevStreaks[rival.id] || 0;
    const streakAfter = correct ? prevStreak + 1 : 0;
    const timeRemainingSec = correct ? diff.timerSec * (0.28 + rng() * 0.62) : 0;
    const scored = scoreBossAnswer({ correct, difficultyId, timeRemainingSec, streakAfter });
    return {
      rivalId: rival.id,
      name: rival.name,
      shortName: rival.shortName,
      title: rival.title,
      monogram: rival.monogram,
      accent: rival.accent,
      correct,
      points: scored.points,
      streakAfter,
      quip: correct ? rival.quips.correct : rival.quips.wrong,
    };
  });
}

// ── Curated Warcraft Books Mapping (Guaranteed relevant books for EVERY entry!) ──

const BOSS_SPECIFIC_BOOKS = Object.freeze({
  '1590': [{ id: 'illidan', title: 'Illidan' }],
  '1576': [{ id: 'illidan', title: 'Illidan' }, { id: 'sunwell-ultimate-edition', title: 'Warcraft: The Sunwell Trilogy – Ultimate Edition' }],
  '1572': [{ id: 'illidan', title: 'Illidan' }, { id: 'the-sundering', title: 'The Sundering' }],
  '1581': [{ id: 'the-sundering', title: 'The Sundering' }, { id: 'chronicle-volume-3', title: 'World of Warcraft: Chronicle Volume 3' }],
  '1596': [{ id: 'sunwell-ultimate-edition', title: 'Warcraft: The Sunwell Trilogy – Ultimate Edition' }, { id: 'rise-of-the-horde', title: 'Rise of the Horde' }],
  '1591': [{ id: 'sunwell-ultimate-edition', title: 'Warcraft: The Sunwell Trilogy – Ultimate Edition' }],
  '1636': [{ id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' }, { id: 'chronicle-volume-3', title: 'World of Warcraft: Chronicle Volume 3' }],
  '1615': [{ id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' }, { id: 'ashbringer', title: 'World of Warcraft: Ashbringer' }],
  '1609': [{ id: 'ashbringer', title: 'World of Warcraft: Ashbringer' }],
  '1635': [{ id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' }, { id: 'the-demon-soul', title: 'The Demon Soul' }],
  '1617': [{ id: 'the-demon-soul', title: 'The Demon Soul' }, { id: 'dawn-of-the-aspects', title: 'Dawn of the Aspects' }],
  '1651': [{ id: 'wow-comic-2', title: 'World of Warcraft: Book Two' }, { id: 'day-of-the-dragon', title: 'Day of the Dragon' }],
  '1536': [{ id: 'day-of-the-dragon', title: 'Day of the Dragon' }, { id: 'chronicle-volume-3', title: 'World of Warcraft: Chronicle Volume 3' }],
  '174':  [{ id: 'the-shattering', title: 'The Shattering: Prelude to Cataclysm' }, { id: 'day-of-the-dragon', title: 'Day of the Dragon' }],
  '318':  [{ id: 'thrall-twilight-of-the-aspects', title: 'Thrall: Twilight of the Aspects' }, { id: 'the-shattering', title: 'The Shattering: Prelude to Cataclysm' }],
  '333':  [{ id: 'thrall-twilight-of-the-aspects', title: 'Thrall: Twilight of the Aspects' }, { id: 'the-demon-soul', title: 'The Demon Soul' }],
  '168':  [{ id: 'night-of-the-dragon', title: 'Night of the Dragon' }],
  '167':  [{ id: 'wow-comic-4', title: 'World of Warcraft: Book Four' }, { id: 'tides-of-darkness', title: 'Tides of Darkness' }],
  '869':  [{ id: 'war-crimes', title: 'War Crimes' }, { id: 'jaina-proudmoore-tides-of-war', title: 'Jaina Proudmoore: Tides of War' }],
  '959':  [{ id: 'rise-of-the-horde', title: 'Rise of the Horde' }, { id: 'chronicle-volume-2', title: 'World of Warcraft: Chronicle Volume 2' }],
  '1726': [{ id: 'stormrage', title: 'Stormrage' }, { id: 'the-well-of-eternity', title: 'The Well of Eternity' }],
  '1750': [{ id: 'stormrage', title: 'Stormrage' }, { id: 'the-sundering', title: 'The Sundering' }],
  '1737': [{ id: 'rise-of-the-horde', title: 'Rise of the Horde' }, { id: 'tides-of-darkness', title: 'Tides of Darkness' }],
  '2343': [{ id: 'jaina-proudmoore-tides-of-war', title: 'Jaina Proudmoore: Tides of War' }, { id: 'before-the-storm', title: 'Before the Storm' }],
  '2361': [{ id: 'the-well-of-eternity', title: 'The Well of Eternity' }, { id: 'the-sundering', title: 'The Sundering' }],
  '2441': [{ id: 'sylvanas', title: 'Sylvanas' }, { id: 'before-the-storm', title: 'Before the Storm' }],
  '2469': [{ id: 'before-the-storm', title: 'Before the Storm' }, { id: 'shadows-rising', title: 'Shadows Rising' }],
  '2464': [{ id: 'sylvanas', title: 'Sylvanas' }, { id: 'grimoire-of-the-shadowlands-and-beyond', title: 'World of Warcraft: Grimoire of the Shadowlands and Beyond' }],
  '2424': [{ id: 'grimoire-of-the-shadowlands-and-beyond', title: 'World of Warcraft: Grimoire of the Shadowlands and Beyond' }],
  '2499': [{ id: 'war-of-the-scaleborn', title: 'War of the Scaleborn' }, { id: 'the-dragonflight-codex', title: 'World of Warcraft: The Dragonflight Codex' }],
  '2519': [{ id: 'war-of-the-scaleborn', title: 'War of the Scaleborn' }, { id: 'the-dragonflight-codex', title: 'World of Warcraft: The Dragonflight Codex' }],
  '2523': [{ id: 'war-of-the-scaleborn', title: 'War of the Scaleborn' }, { id: 'dawn-of-the-aspects', title: 'Dawn of the Aspects' }],
  '2602': [{ id: 'crossroads-the-war-within-anthology', title: 'Crossroads: The War Within Anthology' }, { id: 'chronicle-volume-4', title: 'World of Warcraft: Chronicle Volume 4' }],
  '2738': [{ id: 'blood-ties', title: 'Blood Ties' }, { id: 'beyond-the-dark-portal', title: 'Beyond the Dark Portal' }],
});

const HERO_KEYWORD_BOOKS = [
  [/arthas|lich king|bolvar|darion|uther/i, { id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' }],
  [/illidan|maiev/i, { id: 'illidan', title: 'Illidan' }],
  [/sylvanas/i, { id: 'sylvanas', title: 'Sylvanas' }],
  [/jaina/i, { id: 'jaina-proudmoore-tides-of-war', title: 'Jaina Proudmoore: Tides of War' }],
  [/thrall|durotan|orgrim|grommash|garrosh/i, { id: 'lord-of-the-clans', title: 'Lord of the Clans' }],
  [/medivh|khadgar/i, { id: 'the-last-guardian', title: 'The Last Guardian' }],
  [/deathwing|neltharion|alexstrasza|ysera|nozdormu|kalecgos|malygos/i, { id: 'dawn-of-the-aspects', title: 'Dawn of the Aspects' }],
  [/azshara|tyrande|malfurion/i, { id: 'the-well-of-eternity', title: 'The Well of Eternity' }],
  [/alleria|turalyon|arator|xal'atath/i, { id: 'blood-ties', title: 'Blood Ties' }],
  [/anduin|varian|genn|baine/i, { id: 'before-the-storm', title: 'Before the Storm' }],
  [/vol'jin|bwonsamdi/i, { id: 'voljin-shadows-of-the-horde', title: 'Vol’jin: Shadows of the Horde' }],
  [/chen|shaohao/i, { id: 'exploring-azeroth-pandaria', title: 'World of Warcraft: Exploring Azeroth - Pandaria' }],
];

const RAID_SPECIFIC_BOOKS = Object.freeze({
  karazhan: [{ id: 'the-last-guardian', title: 'The Last Guardian' }],
  'black-temple': [{ id: 'illidan', title: 'Illidan' }],
  'sunwell-plateau': [{ id: 'sunwell-ultimate-edition', title: 'Warcraft: The Sunwell Trilogy – Ultimate Edition' }],
  'battle-for-mount-hyjal': [{ id: 'the-sundering', title: 'The Sundering' }],
  naxxramas: [{ id: 'ashbringer', title: 'World of Warcraft: Ashbringer' }],
  'icecrown-citadel': [{ id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' }],
  ulduar: [{ id: 'exploring-azeroth-northrend', title: 'World of Warcraft: Exploring Azeroth - Northrend' }],
  'dragon-soul': [{ id: 'thrall-twilight-of-the-aspects', title: 'Thrall: Twilight of the Aspects' }],
  firelands: [{ id: 'the-shattering', title: 'The Shattering: Prelude to Cataclysm' }],
  'siege-of-orgrimmar': [{ id: 'war-crimes', title: 'War Crimes' }, { id: 'jaina-proudmoore-tides-of-war', title: 'Jaina Proudmoore: Tides of War' }],
  'the-emerald-nightmare': [{ id: 'stormrage', title: 'Stormrage' }],
  'battle-of-dazaralor': [{ id: 'before-the-storm', title: 'Before the Storm' }],
  'castle-nathria': [{ id: 'grimoire-of-the-shadowlands-and-beyond', title: 'World of Warcraft: Grimoire of the Shadowlands and Beyond' }],
  'sanctum-of-domination': [{ id: 'sylvanas', title: 'Sylvanas' }],
  'sepulcher-of-the-first-ones': [{ id: 'grimoire-of-the-shadowlands-and-beyond', title: 'World of Warcraft: Grimoire of the Shadowlands and Beyond' }],
  'vault-of-the-incarnates': [{ id: 'war-of-the-scaleborn', title: 'War of the Scaleborn' }],
  'aberrus-the-shadowed-crucible': [{ id: 'war-of-the-scaleborn', title: 'War of the Scaleborn' }],
  'amirdrassil-the-dreams-hope': [{ id: 'the-dragonflight-codex', title: 'World of Warcraft: The Dragonflight Codex' }],
});

const EXPANSION_FALLBACK_BOOKS = Object.freeze({
  classic: [{ id: 'chronicle-volume-3', title: 'World of Warcraft: Chronicle Volume 3' }, { id: 'exploring-azeroth-eastern-kingdoms', title: 'World of Warcraft: Exploring Azeroth - The Eastern Kingdoms' }],
  'burning-crusade': [{ id: 'illidan', title: 'Illidan' }, { id: 'beyond-the-dark-portal', title: 'Beyond the Dark Portal' }],
  wrath: [{ id: 'arthas-rise-of-the-lich-king', title: 'Arthas: Rise of the Lich King' }, { id: 'exploring-azeroth-northrend', title: 'World of Warcraft: Exploring Azeroth - Northrend' }],
  cataclysm: [{ id: 'the-shattering', title: 'The Shattering: Prelude to Cataclysm' }, { id: 'chronicle-volume-4', title: 'World of Warcraft: Chronicle Volume 4' }],
  mists: [{ id: 'voljin-shadows-of-the-horde', title: 'Vol’jin: Shadows of the Horde' }, { id: 'exploring-azeroth-pandaria', title: 'World of Warcraft: Exploring Azeroth - Pandaria' }],
  warlords: [{ id: 'rise-of-the-horde', title: 'Rise of the Horde' }, { id: 'chronicle-volume-4', title: 'World of Warcraft: Chronicle Volume 4' }],
  legion: [{ id: 'illidan', title: 'Illidan' }, { id: 'chronicle-volume-4', title: 'World of Warcraft: Chronicle Volume 4' }],
  'battle-for-azeroth': [{ id: 'before-the-storm', title: 'Before the Storm' }, { id: 'shadows-rising', title: 'Shadows Rising' }],
  shadowlands: [{ id: 'grimoire-of-the-shadowlands-and-beyond', title: 'World of Warcraft: Grimoire of the Shadowlands and Beyond' }, { id: 'sylvanas', title: 'Sylvanas' }],
  dragonflight: [{ id: 'war-of-the-scaleborn', title: 'War of the Scaleborn' }, { id: 'the-dragonflight-codex', title: 'World of Warcraft: The Dragonflight Codex' }],
  'the-war-within': [{ id: 'crossroads-the-war-within-anthology', title: 'Crossroads: The War Within Anthology' }, { id: 'the-voices-within', title: 'The Voices Within' }],
  midnight: [{ id: 'blood-ties', title: 'Blood Ties' }, { id: 'chronicle-volume-1', title: 'World of Warcraft: Chronicle Volume 1' }],
});

export function booksForRaidBoss(item, libraryIndex = null, maxBooks = 3) {
  if (!item) return [];
  const out = [];
  const seen = new Set();

  const pushBook = (entry) => {
    if (!entry?.id || seen.has(entry.id) || out.length >= maxBooks) return;
    seen.add(entry.id);
    out.push({ id: entry.id, title: entry.title });
  };

  for (const b of BOSS_SPECIFIC_BOOKS[item.id] || []) pushBook(b);
  for (const [pattern, book] of HERO_KEYWORD_BOOKS) {
    if (pattern.test(item.name || '')) pushBook(book);
  }
  if (item.variant === 'battle-pet') {
    pushBook({ id: 'a-is-for-azeroth', title: 'A Is for Azeroth: The ABC’s of World of Warcraft' });
    pushBook({ id: 'folk-and-fairy-tales-of-azeroth', title: 'Folk & Fairy Tales of Azeroth' });
  }
  for (const b of RAID_SPECIFIC_BOOKS[item.raidId] || []) pushBook(b);

  if (libraryIndex && typeof libraryIndex === 'object') {
    for (const key of [item.raidId, item.parentZone, item.parentRegion]) {
      if (!key) continue;
      for (const b of libraryIndex[key] || []) pushBook(b);
    }
  }

  for (const b of EXPANSION_FALLBACK_BOOKS[item.expansion] || []) pushBook(b);
  if (!out.length) {
    pushBook({ id: 'chronicle-volume-1', title: 'World of Warcraft: Chronicle Volume 1' });
  }
  return out;
}

// ── Serverless Challenge URL Codec ──────────────────────────────────────────

function toBase64Url(text) {
  if (typeof btoa === 'function' && typeof TextEncoder === 'function') {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  return Buffer.from(text, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token) {
  const normalized = String(token || '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  if (typeof atob === 'function' && typeof TextDecoder === 'function') {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function encodeBossChallengeUrl(
  origin = 'https://wowcosmos.com',
  {
    seed,
    difficulty = 'medium',
    mode = 'ranked',
    variant = 'raid-boss',
    rivalScore = null,
    rivalMax = null,
    rivalName = '',
    rivalRank = '',
    rivalAccuracy = null,
    rivalStreak = null,
    rivalGrid = '',
    dailyNum = null,
    path = '/boss-quiz/',
  } = {},
) {
  const d = BOSS_QUIZ_DIFFICULTIES[difficulty] ? difficulty : 'medium';
  const m = Object.hasOwn(BOSS_QUIZ_MODES, mode) ? mode : 'ranked';
  const vr = QUIZ_VARIANTS[variant] ? variant : 'raid-boss';
  const s = (typeof seed === 'number' && Number.isFinite(seed)) ? (seed >>> 0) : hashSeed(seed ?? Date.now());

  const payload = { v: 2, s, d, m, vr };
  if (Number.isFinite(rivalScore)) payload.rs = Math.round(rivalScore);
  if (Number.isFinite(rivalMax)) payload.rm = Math.round(rivalMax);
  if (typeof rivalName === 'string' && rivalName.trim()) {
    payload.rn = rivalName.trim().slice(0, 28);
  }
  if (typeof rivalRank === 'string' && rivalRank.trim()) {
    payload.rr = rivalRank.trim().slice(0, 32);
  }
  if (Number.isFinite(rivalAccuracy)) {
    payload.ra = Math.max(0, Math.min(100, Math.round(rivalAccuracy)));
  }
  if (Number.isFinite(rivalStreak) && rivalStreak > 0) {
    payload.rk = Math.min(999, Math.round(rivalStreak));
  }
  if (typeof rivalGrid === 'string' && rivalGrid.trim()) {
    // Store compact ASCII grid (F=fast ⚡, G=hit 🟩, R=miss 🟥) to keep URLs short
    const compact = Array.from(rivalGrid)
      .map((ch) => (ch === '⚡' || ch === 'F' ? 'F' : ch === '🟩' || ch === 'G' ? 'G' : ch === '🟥' || ch === 'R' ? 'R' : ''))
      .filter(Boolean)
      .slice(0, 12)
      .join('');
    if (compact) payload.rg = compact;
  }
  if (m === 'daily' && Number.isFinite(dailyNum) && dailyNum > 0) {
    payload.dn = Math.round(dailyNum);
  }

  const token = toBase64Url(JSON.stringify(payload));
  const base = String(origin || 'https://wowcosmos.com').replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}?challenge=${token}`;
}

export function decodeBossChallengeParams(search) {
  if (!search) return null;
  let token = '';
  if (typeof search === 'string') {
    const trimmed = search.trim();
    if (trimmed.includes('://')) {
      try {
        token = new URL(trimmed).searchParams.get('challenge') || '';
      } catch {
        return null;
      }
    } else if (trimmed.startsWith('?') || trimmed.includes('=')) {
      const params = new URLSearchParams(trimmed.startsWith('?') ? trimmed.slice(1) : trimmed);
      token = params.get('challenge') || '';
    } else {
      token = trimmed;
    }
  } else if (search instanceof URLSearchParams) {
    token = search.get('challenge') || '';
  }
  if (!token) return null;

  try {
    const raw = JSON.parse(fromBase64Url(token));
    if (!raw || typeof raw !== 'object') return null;
    const seed = Number(raw.s);
    if (!Number.isFinite(seed)) return null;
    const difficulty = BOSS_QUIZ_DIFFICULTIES[raw.d] ? raw.d : 'medium';
    const mode = Object.hasOwn(BOSS_QUIZ_MODES, raw.m) ? raw.m : 'ranked';
    const variant = QUIZ_VARIANTS[raw.vr] ? raw.vr : 'raid-boss';
    const result = {
      seed: seed >>> 0,
      difficulty,
      mode,
      variant,
      rivalScore: Number.isFinite(Number(raw.rs)) ? Math.round(Number(raw.rs)) : null,
      rivalMax: Number.isFinite(Number(raw.rm)) ? Math.round(Number(raw.rm)) : null,
      rivalName: typeof raw.rn === 'string' ? raw.rn.slice(0, 28) : '',
    };
    if (typeof raw.rr === 'string' && raw.rr.trim()) {
      result.rivalRank = raw.rr.trim().slice(0, 32);
    }
    if (raw.ra != null && Number.isFinite(Number(raw.ra))) {
      result.rivalAccuracy = Math.max(0, Math.min(100, Math.round(Number(raw.ra))));
    }
    if (raw.rk != null && Number.isFinite(Number(raw.rk)) && Number(raw.rk) > 0) {
      result.rivalStreak = Math.min(999, Math.round(Number(raw.rk)));
    }
    if (typeof raw.rg === 'string' && /^[FGR]+$/.test(raw.rg)) {
      result.rivalGrid = raw.rg
        .slice(0, 12)
        .split('')
        .map((c) => (c === 'F' ? '⚡' : c === 'G' ? '🟩' : '🟥'))
        .join('');
    }
    if (raw.dn != null && Number.isFinite(Number(raw.dn)) && Number(raw.dn) > 0) {
      result.dailyNum = Math.round(Number(raw.dn));
    }
    return result;
  } catch {
    return null;
  }
}

export function buildBossRoundGrid(rounds = [], difficulty = 'medium') {
  const diff = BOSS_QUIZ_DIFFICULTIES[difficulty] || BOSS_QUIZ_DIFFICULTIES.medium;
  return rounds.map((r) => {
    if (!r.correct) return '🟥';
    if (r.timeTakenSec != null && r.timeTakenSec <= diff.timerSec * 0.35) return '⚡';
    return '🟩';
  }).join('');
}

export function formatBossShareCard({
  mode = 'ranked',
  variant = 'raid-boss',
  dailyNum = null,
  difficulty = 'medium',
  rounds = [],
  totalScore = 0,
  maxTotal = 0,
  bestStreak = 0,
  rankTitle = '',
  challengeUrl = '',
} = {}) {
  const diff = BOSS_QUIZ_DIFFICULTIES[difficulty] || BOSS_QUIZ_DIFFICULTIES.medium;
  const vMeta = QUIZ_VARIANTS[variant] || QUIZ_VARIANTS['raid-boss'];
  const header = mode === 'daily' && Number.isFinite(dailyNum)
    ? `${vMeta.title} · Daily #${dailyNum}`
    : mode === 'endless'
      ? `${vMeta.title} · Endless (${rounds.filter((r) => r.correct).length} Correct)`
      : `${vMeta.title} · Ranked 10-Round`;

  const correctCount = rounds.filter((r) => r.correct).length;
  const grid = buildBossRoundGrid(rounds, difficulty);

  const lines = [
    `❓ ${header}`,
    `${vMeta.catchphrase} · ${diff.label} (${diff.badge}) · ${rankTitle || 'Champion'}`,
    `Score: ${Math.round(totalScore).toLocaleString('en-US')}${maxTotal > 0 ? ` / ${Math.round(maxTotal).toLocaleString('en-US')}` : ''} · ${correctCount}/${rounds.length} · 🔥 ${bestStreak}x`,
    grid,
  ];

  if (challengeUrl) {
    lines.push('', `Can you beat my silhouettes? ${challengeUrl}`);
  } else {
    lines.push('', 'Play on WoWCosmos: https://wowcosmos.com/boss-quiz/');
  }
  return lines.join('\n');
}

export function formatBossSocialShare({
  mode = 'ranked',
  variant = 'raid-boss',
  dailyNum = null,
  difficulty = 'medium',
  rounds = [],
  totalScore = 0,
  maxTotal = 0,
  bestStreak = 0,
  rankTitle = 'Champion',
  callsign = '',
  challengeUrl = 'https://wowcosmos.com/boss-quiz/',
} = {}) {
  const diff = BOSS_QUIZ_DIFFICULTIES[difficulty] || BOSS_QUIZ_DIFFICULTIES.medium;
  const vMeta = QUIZ_VARIANTS[variant] || QUIZ_VARIANTS['raid-boss'];
  const correctCount = rounds.filter((r) => r.correct).length;
  const grid = buildBossRoundGrid(rounds, difficulty);
  const roundedScore = Math.round(totalScore).toLocaleString('en-US');
  const scoreFraction = maxTotal > 0
    ? `${roundedScore} / ${Math.round(maxTotal).toLocaleString('en-US')}`
    : `${roundedScore} pts`;
  const modeLabel = mode === 'daily' && Number.isFinite(dailyNum)
    ? `Daily #${dailyNum}`
    : mode === 'endless'
      ? `Endless (${correctCount} Correct)`
      : 'Ranked 10-Round';

  const card = formatBossShareCard({
    mode,
    variant,
    dailyNum,
    difficulty,
    rounds,
    totalScore,
    maxTotal,
    bestStreak,
    rankTitle,
    challengeUrl,
  });

  const shortText = [
    `❓ ${vMeta.title} · ${modeLabel} (${diff.label})`,
    `🏆 ${rankTitle || 'Champion'} · ${scoreFraction} (${correctCount}/${rounds.length}) · 🔥 ${bestStreak}x`,
    grid,
    'Can you beat my silhouettes?',
  ].filter(Boolean).join('\n');

  const playerPrefix = callsign && callsign !== 'Champion' ? `${callsign} scored` : 'I scored';
  const redditTitle = `${playerPrefix} ${scoreFraction} (${rankTitle || 'Champion'}) in ${vMeta.title} — ${modeLabel} · ${diff.label} · Can you beat my silhouettes?`;
  const discordText = [
    `❓ **${vMeta.title} · ${modeLabel}**`,
    `🏆 **${rankTitle || 'Champion'}** · ${diff.label} (${diff.badge})`,
    `⚔️ Score: **${scoreFraction}** · ${correctCount}/${rounds.length} correct · 🔥 ${bestStreak}x streak`,
    grid,
    `Can you beat my silhouettes? ${challengeUrl}`,
  ].filter(Boolean).join('\n');

  const hashtags = ['WorldOfWarcraft', 'WoW', 'WoWCosmos'];
  const links = buildSocialShareLinks({
    title: redditTitle,
    text: card,
    shortText,
    url: challengeUrl,
    hashtags,
    discordText,
  });

  return {
    card,
    grid,
    redditTitle,
    discordText,
    challengeUrl,
    hashtags,
    links,
  };
}
