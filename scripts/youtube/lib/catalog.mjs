import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_HEROES,
  ALL_RAID_BOSSES,
  BOSS_QUIZ_DIFFICULTIES,
  QUIZ_VARIANTS,
  buildBattlePetPool,
  buildWorldBossPool,
  encodeBossChallengeUrl,
  hashSeed,
  selectRoundBosses,
} from '../../../src/boss-quiz-logic.js';
import {
  cleanQuizSpokenName,
  hasRecordedQuizNameAudio,
  quizAudioSlugForName,
} from '../../../src/boss-quiz-audio.js';
import {
  CATALOG_SHARDS_DIR,
  DATA_DIR,
  GAME_URL,
  PRODUCTION_ORIGIN,
  THEMES_DIR,
} from './paths.mjs';

const RAID_THEME_BY_ID = Object.freeze({
  'molten-core': 'raid-molten-core.mp3',
  'blackwing-lair': 'raid-blackwing-lair.mp3',
  'temple-of-ahnqiraj': 'raid-temple-of-ahnqiraj.mp3',
  'ruins-of-ahnqiraj': 'raid-temple-of-ahnqiraj.mp3',
  naxxramas: 'raid-naxxramas.mp3',
  karazhan: 'raid-karazhan.mp3',
  'black-temple': 'raid-black-temple.mp3',
  'sunwell-plateau': 'raid-sunwell-plateau.mp3',
  ulduar: 'raid-ulduar.mp3',
  'icecrown-citadel': 'raid-icecrown-citadel.mp3',
  firelands: 'raid-firelands.mp3',
  'dragon-soul': 'raid-dragon-soul.mp3',
  'throne-of-thunder': 'raid-throne-of-thunder.mp3',
  'siege-of-orgrimmar': 'raid-siege-of-orgrimmar.mp3',
  'blackrock-foundry': 'raid-blackrock-foundry.mp3',
  'hellfire-citadel': 'raid-hellfire-citadel.mp3',
  'the-nighthold': 'raid-the-nighthold.mp3',
  'tomb-of-sargeras': 'raid-tomb-of-sargeras.mp3',
  'antorus-the-burning-throne': 'raid-antorus.mp3',
  'the-eternal-palace': 'raid-the-eternal-palace.mp3',
  'nyalotha-the-waking-city': 'raid-nyalotha.mp3',
  'castle-nathria': 'raid-castle-nathria.mp3',
  'sepulcher-of-the-first-ones': 'raid-sepulcher.mp3',
  'amirdrassil-the-dreams-hope': 'raid-amirdrassil.mp3',
  'nerub-ar-palace': 'raid-nerub-ar-palace.mp3',
  'the-voidspire': 'raid-the-voidspire.mp3',
  'march-on-queldanas': 'raid-march-on-queldanas.mp3',
});

const EXPANSION_THEME = Object.freeze({
  classic: 'raid-molten-core.mp3',
  'burning-crusade': 'shattered-outland.mp3',
  wrath: 'northrend-frozen-roof.mp3',
  cataclysm: 'raid-firelands.mp3',
  mists: 'pandaria-mists.mp3',
  warlords: 'raid-blackrock-foundry.mp3',
  legion: 'broken-isles-legion.mp3',
  'battle-for-azeroth': 'great-sea-empires.mp3',
  shadowlands: 'realms-of-death-and-elements.mp3',
  dragonflight: 'dragon-isles-awakening.mp3',
  'the-war-within': 'khaz-algar-worldsoul.mp3',
  midnight: 'raid-march-on-queldanas.mp3',
});

const HERO_THEME_BY_SLUG = Object.freeze({
  'arthas-lich-king': 'arthas-menethil.mp3',
  'illidan-stormrage': 'illidan-stormrage.mp3',
  'sylvanas-windrunner': 'sylvanas-windrunner.mp3',
  thrall: 'thrall-son-of-frostwolf.mp3',
  'anduin-high-king': 'anduin-wrynn.mp3',
  brann: 'bronzebeard-legacy.mp3',
  'magni-bronzebeard': 'bronzebeard-legacy.mp3',
});

const AVAILABLE_THEMES = new Set(
  fs.existsSync(THEMES_DIR)
    ? fs.readdirSync(THEMES_DIR).filter((f) => f.endsWith('.mp3'))
    : [],
);

export function pickThemeForItem(item, variantId = 'raid-boss') {
  const candidates = [
    item?.slug && HERO_THEME_BY_SLUG[item.slug],
    item?.raidId && RAID_THEME_BY_ID[item.raidId],
    item?.expansion && EXPANSION_THEME[item.expansion],
    variantId === 'world-boss' && 'ancient-kalimdor.mp3',
    variantId === 'hero' && 'stormwind-first-war.mp3',
    variantId === 'battle-pet' && 'pandaria-mists.mp3',
    'raid-firelands.mp3',
  ].filter(Boolean);

  for (const file of candidates) {
    if (AVAILABLE_THEMES.has(file)) return file;
  }
  return 'raid-firelands.mp3';
}

export function loadAllVariantPools() {
  const wbPath = path.join(CATALOG_SHARDS_DIR, 'world-bosses.json');
  const petPath = path.join(CATALOG_SHARDS_DIR, 'pets.json');
  const wbRaw = fs.existsSync(wbPath) ? JSON.parse(fs.readFileSync(wbPath, 'utf8')) : {};
  const petRaw = fs.existsSync(petPath) ? JSON.parse(fs.readFileSync(petPath, 'utf8')) : {};
  return {
    'raid-boss': ALL_RAID_BOSSES,
    'world-boss': buildWorldBossPool(wbRaw.entries || wbRaw),
    hero: ALL_HEROES,
    'battle-pet': buildBattlePetPool(petRaw.entries || petRaw),
  };
}

/**
 * Single-pass reverse-index seed discovery: scans seeds once per (variant, difficulty)
 * and maps every encountered voiced Round-1 item to its first deterministic seed.
 * Runs in <0.5s across all 4 variants & all 4 difficulties!
 */
export function buildSeedIndex(pool, difficulty, { maxSeeds = 3500, startSeed = 100 } = {}) {
  const map = new Map();
  for (let i = 0; i < maxSeeds; i++) {
    const seed = startSeed + i;
    const picked = selectRoundBosses(difficulty, seed, 1, new Set(), pool);
    if (!picked.length) break;
    const first = picked[0];
    if (!map.has(first.id) && hasRecordedQuizNameAudio(first.name)) {
      map.set(first.id, seed);
    }
  }
  return map;
}

/**
 * Find a deterministic seed where ALL `roundCount` rounds have recorded Kai audio
 * and have minimal overlap with previously used gauntlet seeds.
 */
export function findVoicedMultiRoundSeed({
  difficulty,
  roundCount,
  pool,
  usedSeedKeys,
  startSeed = 1000,
  maxTries = 8000,
}) {
  for (let i = 0; i < maxTries; i++) {
    const seed = startSeed + i;
    const key = `${difficulty}:${roundCount}:${seed}`;
    if (usedSeedKeys.has(key)) continue;
    const picked = selectRoundBosses(difficulty, seed, roundCount, new Set(), pool);
    if (picked.length < roundCount) continue;
    if (picked.every((item) => hasRecordedQuizNameAudio(item.name))) {
      usedSeedKeys.add(key);
      return { seed, rounds: picked };
    }
  }
  return null;
}

function difficultyHook(difficultyId) {
  switch (difficultyId) {
    case 'easy': return 'EASY';
    case 'medium': return 'MEDIUM';
    case 'hard': return 'HARD';
    case 'insane': return 'INSANE (Rotated 3D!)';
    default: return difficultyId.toUpperCase();
  }
}

function difficultyHashtag(difficultyId) {
  return difficultyId === 'insane' ? '#InsaneMode' : `#${difficultyId[0].toUpperCase()}${difficultyId.slice(1)}Mode`;
}

function variantHashtags(variantId) {
  switch (variantId) {
    case 'raid-boss': return ['#WorldOfWarcraft', '#WoW', '#RaidBoss', '#WoWQuiz', '#WoWCosmos'];
    case 'world-boss': return ['#WorldOfWarcraft', '#WoW', '#WorldBoss', '#WoWQuiz', '#WoWCosmos'];
    case 'hero': return ['#WorldOfWarcraft', '#WoW', '#WarcraftLore', '#WoWQuiz', '#WoWCosmos'];
    case 'battle-pet': return ['#WorldOfWarcraft', '#WoW', '#BattlePets', '#WoWQuiz', '#WoWCosmos'];
    default: return ['#WorldOfWarcraft', '#WoW', '#WoWCosmos'];
  }
}

function clampTitle(str, maxLen = 98) {
  const clean = str.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

const SINGLE_HOOK_TEMPLATES = [
  (v, d, item) => `Who's That ${v.nounSingular}?! ${d === 'insane' ? 'INSANE Rotated 3D' : `${d.toUpperCase()} Mode`} | WoW Silhouette Quiz #Shorts`,
  (v, d, item) => `Can You Name This ${item.expansionLabel} ${v.nounSingular} in 5 Seconds?! (${d.toUpperCase()}) #Shorts`,
  (v, d, item) => `Only True WoW Veterans Know This ${v.nounSingular}! (${d.toUpperCase()}) #Shorts`,
  (v, d, item) => `Guess the 3D WoW ${v.nounSingular} Silhouette! ${d === 'insane' ? 'INSANE' : `${d.toUpperCase()} Tier`} #Shorts`,
  (v, d, item) => `Who's That ${v.nounSingular}?! ${item.expansionLabel} Edition (${d.toUpperCase()}) #Shorts`,
];

export function buildVideoMetadata({
  id,
  format,
  variant,
  difficulty,
  mode,
  seed,
  rounds,
  episodeNumber,
}) {
  const vMeta = QUIZ_VARIANTS[variant];
  const dMeta = BOSS_QUIZ_DIFFICULTIES[difficulty];
  const first = rounds[0];
  const challengeUrl = encodeBossChallengeUrl(PRODUCTION_ORIGIN, {
    seed,
    difficulty,
    mode: mode === 'ranked' ? 'ranked' : 'daily',
    variant,
    rivalName: 'WoWCosmos',
    rivalScore: Math.round(rounds.length * dMeta.maxBasePerRound * 0.88),
  });

  const isShort = format === 'short-single' || format === 'short-gauntlet';
  const tags = [
    'World of Warcraft',
    'WoW',
    "Who's That Raid Boss",
    vMeta.title,
    vMeta.nounPlural,
    'WoW Quiz',
    'Warcraft Trivia',
    'WoWCosmos',
    dMeta.label,
    dMeta.badge,
    first?.expansionLabel,
    ...(isShort ? ['Shorts', 'YouTube Shorts', 'Gaming Shorts'] : ['WoW Trivia', 'Gaming Quiz']),
    ...rounds.slice(0, 5).map((r) => cleanQuizSpokenName(r.name)),
  ].filter(Boolean);

  // Dedupe tags case-insensitively and keep within YouTube's 500-char tag budget
  const dedupedTags = [];
  const seenTag = new Set();
  let tagChars = 0;
  for (const t of tags) {
    const clean = String(t).replace(/[<>]/g, '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seenTag.has(key)) continue;
    if (tagChars + clean.length + 2 > 440) break;
    seenTag.add(key);
    dedupedTags.push(clean);
    tagChars += clean.length + 2;
  }

  let title = '';
  let description = '';
  let pinnedComment = '';

  if (format === 'short-single') {
    const tmpl = SINGLE_HOOK_TEMPLATES[hashSeed(id) % SINGLE_HOOK_TEMPLATES.length];
    title = clampTitle(tmpl(vMeta, difficulty, first));
    const modelUrl = first.modelPath ? `${PRODUCTION_ORIGIN}${first.modelPath}` : `${PRODUCTION_ORIGIN}/models/`;
    description = [
      `❓ ${vMeta.title} — ${dMeta.label} Difficulty (${dMeta.badge})`,
      `Can you name this live 3D ${first.expansionLabel} ${vMeta.nounSingular} silhouette before the reveal?!`,
      '',
      `🎮 Play FREE in your browser (no sign-up):`,
      `👉 ${GAME_URL}`,
      '',
      `⚔️ Play this EXACT seeded challenge:`,
      `👉 ${challengeUrl}`,
      '',
      `🧊 Inspect the live 3D model:`,
      `👉 ${modelUrl}`,
      '',
      `Modes: Raid Bosses (439) · World Bosses (80+) · Heroes (103) · Battle Pets (2,900+)`,
      `Difficulties: Easy → Medium → Hard → Insane (Rotated 3D silhouettes & 12s clock!)`,
      '',
      `Did you get it before the reveal? Comment your guess below! 👇`,
      '',
      `Fan-made World of Warcraft project · Not affiliated with or endorsed by Blizzard Entertainment.`,
      '',
      [...variantHashtags(variant), difficultyHashtag(difficulty), '#Shorts'].join(' '),
    ].join('\n');
    pinnedComment = `Did you nail this ${dMeta.label} ${vMeta.nounSingular} before the reveal?! Play free at wowcosmos.com/boss-quiz`;
  } else if (format === 'short-gauntlet') {
    title = clampTitle(
      `Can You Go 3/3?! ${vMeta.title} ${difficultyHook(difficulty)} Gauntlet #${episodeNumber} #Shorts`,
    );
    description = [
      `❓ ${vMeta.title} — 3-Round ${dMeta.label} Gauntlet (${dMeta.badge})!`,
      `3 back-to-back live 3D silhouettes — how many can you name before the Borderlands reveal?!`,
      `Drop your score in the comments: 0/3 · 1/3 · 2/3 · 3/3! 👇`,
      '',
      `🎮 Play FREE in your browser (no sign-up):`,
      `👉 ${GAME_URL}`,
      '',
      `⚔️ Play this EXACT challenge seed:`,
      `👉 ${challengeUrl}`,
      '',
      `4 Playable Variants: 439 Raid Bosses · 80+ World Bosses · 103 Heroes · 2,982 Battle Pets`,
      `3 Modes: Daily Global Seed · Ranked 10-Round · Endless Survival`,
      '',
      `Fan-made World of Warcraft project · Not affiliated with or endorsed by Blizzard Entertainment.`,
      '',
      [...variantHashtags(variant), difficultyHashtag(difficulty), '#Shorts'].join(' '),
    ].join('\n');
    pinnedComment = `How many did you get — 0/3, 1/3, 2/3, or 3/3?! Play this exact seed free at wowcosmos.com/boss-quiz`;
  } else if (format === 'video-daily') {
    title = clampTitle(
      `${vMeta.title} — 5-Round ${dMeta.label} Daily Challenge #${episodeNumber} | WoW 3D Silhouette Quiz`,
    );
    description = [
      `❓ ${vMeta.title} — Full 5-Round ${dMeta.label} Daily Challenge (${dMeta.badge})!`,
      `Can you go 5/5 against live 3D Warcraft silhouettes, lookalike choices, and the countdown clock?`,
      `Play along and comment your score out of 5 below! 👇`,
      '',
      `🎮 Play FREE in your browser (no sign-up):`,
      `👉 ${GAME_URL}`,
      '',
      `⚔️ Play THIS EXACT 5-Round Challenge Seed & try to beat our score:`,
      `👉 ${challengeUrl}`,
      '',
      `✨ What's inside WoWCosmos Boss Quiz:`,
      `• 4 Variants: 439 Raid Bosses · 80+ World Bosses · 103 Iconic Heroes · 2,982 Battle Pets`,
      `• 3 Modes: Daily Global Seed · Ranked 10-Round Ladder · Endless Survival`,
      `• 4 Difficulties: Easy (LFR) · Medium (Normal) · Hard (Heroic) · Insane (Mythic Rotated 3D + 12s Clock)`,
      `• Full Pokémon-style voice announcer, Borderlands comic reveals & global leaderboards!`,
      '',
      `Fan-made World of Warcraft project · Not affiliated with or endorsed by Blizzard Entertainment.`,
      '',
      [...variantHashtags(variant), difficultyHashtag(difficulty)].join(' '),
    ].join('\n');
    pinnedComment = `What was your score out of 5?! Play this exact 5-round seed here: ${challengeUrl}`;
  } else {
    title = clampTitle(
      `${vMeta.title} — 10-Round ${dMeta.label} Ranked Gauntlet #${episodeNumber} | Can You Go 10/10?!`,
    );
    description = [
      `❓ ${vMeta.title} — Full 10-Round ${dMeta.label} Ranked Gauntlet (${dMeta.badge})!`,
      `Ten back-to-back live 3D Warcraft silhouettes with Borderlands comic reveals and full voice announcer.`,
      `Can you go 10/10 and claim Cutting Edge Legend? Comment your score below! 👇`,
      '',
      `🎮 Play FREE in your browser (no sign-up):`,
      `👉 ${GAME_URL}`,
      '',
      `⚔️ Play THIS EXACT 10-Round Ranked Seed & beat our score:`,
      `👉 ${challengeUrl}`,
      '',
      `✨ Explore more on WoWCosmos:`,
      `• Boss Quiz: ${GAME_URL}`,
      `• Live 3D Model Viewer (5,000+ Models): ${PRODUCTION_ORIGIN}/models/`,
      `• Interactive Lore Atlas: ${PRODUCTION_ORIGIN}/atlas/`,
      '',
      `Fan-made World of Warcraft project · Not affiliated with or endorsed by Blizzard Entertainment.`,
      '',
      [...variantHashtags(variant), difficultyHashtag(difficulty)].join(' '),
    ].join('\n');
    pinnedComment = `Did anyone go 10/10 on ${dMeta.label}?! Try this exact 10-round seed: ${challengeUrl}`;
  }

  return {
    title,
    description,
    tags: dedupedTags,
    categoryId: '20', // Gaming
    pinnedComment,
    playUrl: GAME_URL,
    challengeUrl,
    isShort,
  };
}

/**
 * Assign the best showcase difficulty for a single-boss Short based on its tier,
 * while also cycling Easy/Medium/Hard/Insane across Tier 1 & 2 icons so viewers
 * experience every difficulty mode (including Insane rotated 3D silhouettes!).
 */
function difficultyForSingleBoss(item, index, variantId) {
  if (variantId === 'battle-pet') {
    // Voiced battle pets are Tier 1 & 2 -> Easy & Medium guarantee instant voiced Round-1 seeds
    return item.tier === 1 && index % 2 === 0 ? 'easy' : 'medium';
  }
  if (item.tier === 1) return ['easy', 'medium', 'hard', 'insane'][index % 4];
  if (item.tier === 2) return ['medium', 'hard', 'insane'][index % 3];
  if (item.tier === 3) return index % 2 === 0 ? 'hard' : 'insane';
  return 'insane';
}

export function generateVideoQueue({
  singleShortsCount = 260,
  gauntletShortsCount = 64,
  dailyVideosCount = 48,
  rankedVideosCount = 32,
  includeTrailer = true,
} = {}) {
  const pools = loadAllVariantPools();
  const usedSeedKeys = new Set();

  const buckets = {
    singleShorts: [],
    gauntletShorts: [],
    dailyVideos: [],
    rankedVideos: [],
  };

  // Pre-build reverse seed indexes once per (variant, difficulty) — blazing fast (<0.5s total!)
  const variantOrder = ['raid-boss', 'world-boss', 'hero', 'battle-pet'];
  const diffs = ['easy', 'medium', 'hard', 'insane'];
  const seedIndexes = new Map();
  for (const v of variantOrder) {
    const vDiffs = v === 'battle-pet' ? ['easy', 'medium'] : diffs;
    for (const d of vDiffs) {
      const maxSeeds = v === 'raid-boss' ? 3500 : v === 'battle-pet' ? 1800 : 1200;
      seedIndexes.set(`${v}:${d}`, buildSeedIndex(pools[v], d, { maxSeeds, startSeed: 100 }));
    }
  }

  // ── 1. Single-Boss 9:16 Shorts (Never repeating a boss!) ────────────────
  // Interleave iconic Tier 1 with Tier 2, Tier 3 & Tier 4 deep cuts so Easy, Medium, Hard & Insane
  // all shine right from the opening wave of Shorts!
  const variantLists = {};
  for (const v of variantOrder) {
    const voiced = pools[v].filter((item) => hasRecordedQuizNameAudio(item.name));
    const byTier = [1, 2, 3, 4].map((t) =>
      voiced
        .filter((item) => item.tier === t)
        .sort((a, b) => hashSeed(`order:${v}:${a.id}`) - hashSeed(`order:${v}:${b.id}`)),
    );
    const tierPattern = v === 'battle-pet' ? [0, 1, 0, 1] : [0, 1, 2, 0, 1, 3, 0, 2];
    const tCur = [0, 0, 0, 0];
    const interleaved = [];
    let step = 0;
    while (interleaved.length < voiced.length && step < voiced.length * 4) {
      const ti = tierPattern[step % tierPattern.length];
      step++;
      if (tCur[ti] < byTier[ti].length) {
        interleaved.push(byTier[ti][tCur[ti]++]);
      } else {
        const fb = byTier.findIndex((arr, idx) => tCur[idx] < arr.length);
        if (fb === -1) break;
        interleaved.push(byTier[fb][tCur[fb]++]);
      }
    }
    variantLists[v] = interleaved;
  }

  // Weighted round-robin: Raid Bosses (~50%), Heroes (~18%), World Bosses (~14%), Battle Pets (~18%)
  const rrPattern = [
    'raid-boss', 'raid-boss', 'hero', 'raid-boss', 'world-boss',
    'raid-boss', 'battle-pet', 'raid-boss', 'hero', 'battle-pet',
    'raid-boss', 'world-boss',
  ];
  const cursors = { 'raid-boss': 0, 'world-boss': 0, hero: 0, 'battle-pet': 0 };

  let singleIdx = 0;
  let safety = 0;
  while (buckets.singleShorts.length < singleShortsCount && safety < singleShortsCount * 6) {
    safety++;
    const variant = rrPattern[safety % rrPattern.length];
    const list = variantLists[variant];
    if (cursors[variant] >= list.length) continue;
    const item = list[cursors[variant]++];
    const preferredDiff = difficultyForSingleBoss(item, singleIdx, variant);
    const fallbackDiffs = variant === 'battle-pet'
      ? [preferredDiff, 'medium', 'easy']
      : [preferredDiff, 'insane', 'hard', 'medium', 'easy'];

    let difficulty = preferredDiff;
    let seed = null;
    for (const candDiff of fallbackDiffs) {
      const idxMap = seedIndexes.get(`${variant}:${candDiff}`);
      if (idxMap && idxMap.has(item.id)) {
        difficulty = candDiff;
        seed = idxMap.get(item.id);
        break;
      }
    }
    if (seed == null) continue;

    singleIdx++;
    const slug = quizAudioSlugForName(item.name);
    const id = `short-${String(singleIdx).padStart(4, '0')}-${variant}-${difficulty}-${slug}`;
    const theme = pickThemeForItem(item, variant);
    const rounds = [
      {
        id: item.id,
        name: item.name,
        spokenName: cleanQuizSpokenName(item.name),
        audioSlug: slug,
        raidName: item.raidName,
        expansionLabel: item.expansionLabel,
        tier: item.tier,
        modelPath: item.modelPath,
      },
    ];
    const meta = buildVideoMetadata({
      id,
      format: 'short-single',
      variant,
      difficulty,
      mode: 'daily',
      seed,
      rounds,
      episodeNumber: singleIdx,
    });
    buckets.singleShorts.push({
      id,
      format: 'short-single',
      aspect: '9:16',
      width: 1080,
      height: 1920,
      variant,
      difficulty,
      mode: 'daily',
      seed,
      theme,
      rounds,
      meta,
      status: 'pending',
      outputPath: `shorts/${id}.mp4`,
      thumbnailPath: null,
      youtubeVideoId: null,
      youtubeUrl: null,
      renderedAt: null,
      uploadedAt: null,
      scheduledPublishAt: null,
    });
  }

  // ── 2. 3-Round Gauntlet 9:16 Shorts (All 4 variants × All 4 difficulties!) ──
  for (let i = 0; i < gauntletShortsCount; i++) {
    const variant = variantOrder[i % variantOrder.length];
    // Rotate difficulty on every episode so Easy/Medium/Hard/Insane appear immediately!
    const rawDiff = diffs[(i + Math.floor(i / variantOrder.length)) % diffs.length];
    const difficulty = variant === 'battle-pet' ? diffs[i % 2] : rawDiff;
    const found = findVoicedMultiRoundSeed({
      difficulty,
      roundCount: 3,
      pool: pools[variant],
      usedSeedKeys,
      startSeed: 70000 + i * 37,
    });
    if (!found) continue;
    const ep = i + 1;
    const id = `gauntlet-${String(ep).padStart(3, '0')}-${variant}-${difficulty}`;
    const rounds = found.rounds.map((r) => ({
      id: r.id,
      name: r.name,
      spokenName: cleanQuizSpokenName(r.name),
      audioSlug: quizAudioSlugForName(r.name),
      raidName: r.raidName,
      expansionLabel: r.expansionLabel,
      tier: r.tier,
      modelPath: r.modelPath,
    }));
    const theme = pickThemeForItem(found.rounds[0], variant);
    const meta = buildVideoMetadata({
      id,
      format: 'short-gauntlet',
      variant,
      difficulty,
      mode: 'daily',
      seed: found.seed,
      rounds,
      episodeNumber: ep,
    });
    buckets.gauntletShorts.push({
      id,
      format: 'short-gauntlet',
      aspect: '9:16',
      width: 1080,
      height: 1920,
      variant,
      difficulty,
      mode: 'daily',
      seed: found.seed,
      theme,
      rounds,
      meta,
      status: 'pending',
      outputPath: `shorts/${id}.mp4`,
      thumbnailPath: null,
      youtubeVideoId: null,
      youtubeUrl: null,
      renderedAt: null,
      uploadedAt: null,
      scheduledPublishAt: null,
    });
  }

  // ── 3. Full 5-Round Daily Challenge 16:9 Videos ─────────────────────────
  for (let i = 0; i < dailyVideosCount; i++) {
    const variant = variantOrder[i % variantOrder.length];
    const rawDiff = diffs[(i + Math.floor(i / variantOrder.length)) % diffs.length];
    const difficulty = variant === 'battle-pet' ? diffs[i % 2] : rawDiff;
    const found = findVoicedMultiRoundSeed({
      difficulty,
      roundCount: 5,
      pool: pools[variant],
      usedSeedKeys,
      startSeed: 120000 + i * 53,
    });
    if (!found) continue;
    const ep = i + 1;
    const id = `daily5-${String(ep).padStart(3, '0')}-${variant}-${difficulty}`;
    const rounds = found.rounds.map((r) => ({
      id: r.id,
      name: r.name,
      spokenName: cleanQuizSpokenName(r.name),
      audioSlug: quizAudioSlugForName(r.name),
      raidName: r.raidName,
      expansionLabel: r.expansionLabel,
      tier: r.tier,
      modelPath: r.modelPath,
    }));
    const theme = pickThemeForItem(found.rounds[0], variant);
    const meta = buildVideoMetadata({
      id,
      format: 'video-daily',
      variant,
      difficulty,
      mode: 'daily',
      seed: found.seed,
      rounds,
      episodeNumber: ep,
    });
    buckets.dailyVideos.push({
      id,
      format: 'video-daily',
      aspect: '16:9',
      width: 1920,
      height: 1080,
      variant,
      difficulty,
      mode: 'daily',
      seed: found.seed,
      theme,
      rounds,
      meta,
      status: 'pending',
      outputPath: `videos/${id}.mp4`,
      thumbnailPath: `thumbnails/${id}.png`,
      youtubeVideoId: null,
      youtubeUrl: null,
      renderedAt: null,
      uploadedAt: null,
      scheduledPublishAt: null,
    });
  }

  // ── 4. Full 10-Round Ranked Gauntlet 16:9 Videos ────────────────────────
  for (let i = 0; i < rankedVideosCount; i++) {
    const variant = variantOrder[i % variantOrder.length];
    const rawDiff = diffs[(i + Math.floor(i / variantOrder.length)) % diffs.length];
    const difficulty = variant === 'battle-pet' ? diffs[i % 2] : rawDiff;
    const found = findVoicedMultiRoundSeed({
      difficulty,
      roundCount: 10,
      pool: pools[variant],
      usedSeedKeys,
      startSeed: 220000 + i * 71,
    });
    if (!found) continue;
    const ep = i + 1;
    const id = `ranked10-${String(ep).padStart(3, '0')}-${variant}-${difficulty}`;
    const rounds = found.rounds.map((r) => ({
      id: r.id,
      name: r.name,
      spokenName: cleanQuizSpokenName(r.name),
      audioSlug: quizAudioSlugForName(r.name),
      raidName: r.raidName,
      expansionLabel: r.expansionLabel,
      tier: r.tier,
      modelPath: r.modelPath,
    }));
    const theme = pickThemeForItem(found.rounds[0], variant);
    const meta = buildVideoMetadata({
      id,
      format: 'video-ranked',
      variant,
      difficulty,
      mode: 'ranked',
      seed: found.seed,
      rounds,
      episodeNumber: ep,
    });
    buckets.rankedVideos.push({
      id,
      format: 'video-ranked',
      aspect: '16:9',
      width: 1920,
      height: 1080,
      variant,
      difficulty,
      mode: 'ranked',
      seed: found.seed,
      theme,
      rounds,
      meta,
      status: 'pending',
      outputPath: `videos/${id}.mp4`,
      thumbnailPath: `thumbnails/${id}.png`,
      youtubeVideoId: null,
      youtubeUrl: null,
      renderedAt: null,
      uploadedAt: null,
      scheduledPublishAt: null,
    });
  }

  // ── 5. Interleave into a balanced, binge-worthy channel schedule ────────
  const items = [];

  // Optional Video #0: Official 30s Trailer (already rendered!)
  const trailerFile = path.join(DATA_DIR, 'video-exports', 'boss-quiz-trailer-16x9.mp4');
  const trailerThumb = path.join(DATA_DIR, 'video-exports', 'boss-quiz-trailer-thumbnail.png');
  if (includeTrailer && fs.existsSync(trailerFile)) {
    items.push({
      id: 'trailer-000-official-30s',
      format: 'trailer',
      aspect: '16:9',
      width: 1920,
      height: 1080,
      variant: 'raid-boss',
      difficulty: 'easy',
      mode: 'daily',
      seed: 47,
      theme: 'raid-firelands.mp3',
      rounds: [],
      meta: {
        title: "Who's That Raid Boss?! — Official 3D Warcraft Silhouette Quiz Trailer (Free in Browser!)",
        description: [
          "❓ Who's That Raid Boss?! — Gotta Wipe 'Em All!",
          'A free browser-based 3D World of Warcraft silhouette quiz with full Pokémon-style voice announcer, Borderlands comic ink reveals, Daily global seeds, Ranked 10-Round ladders, and Endless Survival.',
          '',
          `🎮 Play FREE right now (no sign-up):`,
          `👉 ${GAME_URL}`,
          '',
          '✨ 4 Playable Variants · 3,600+ Live 3D Models:',
          '• 439 Raid Bosses (Molten Core to Midnight)',
          '• 80+ Colossal World Bosses',
          '• 103 Iconic Warcraft Heroes & Villains',
          '• 2,982 Live 3D Battle Pets',
          '',
          '4 Difficulties: Easy (LFR) → Medium (Normal) → Hard (Heroic Lookalikes) → Insane (Mythic Rotated 3D Silhouettes + 12s Clock!)',
          '',
          'Fan-made World of Warcraft project · Not affiliated with or endorsed by Blizzard Entertainment.',
          '',
          '#WorldOfWarcraft #WoW #RaidBoss #WoWQuiz #WoWCosmos #Warcraft',
        ].join('\n'),
        tags: [
          'World of Warcraft', 'WoW', "Who's That Raid Boss", 'WoW Quiz', 'Warcraft Trivia',
          'WoWCosmos', 'Raid Bosses', 'World Bosses', 'Battle Pets', 'Illidan', 'Lich King',
        ],
        categoryId: '20',
        pinnedComment: `Play FREE in your browser right now (no sign-up!): ${GAME_URL}`,
        playUrl: GAME_URL,
        challengeUrl: GAME_URL,
        isShort: false,
      },
      status: 'rendered',
      outputPath: '../boss-quiz-trailer-16x9.mp4',
      thumbnailPath: fs.existsSync(trailerThumb) ? '../boss-quiz-trailer-thumbnail.png' : null,
      youtubeVideoId: null,
      youtubeUrl: null,
      renderedAt: fs.statSync(trailerFile).mtime.toISOString(),
      uploadedAt: null,
      scheduledPublishAt: null,
    });
  }

  // Interleave pattern per 10 uploads:
  // 5 single-boss Shorts + 2 3-round Gauntlet Shorts + 2 5-round 16:9 Videos + 1 10-round 16:9 Video
  const pattern = [
    'singleShorts',
    'singleShorts',
    'gauntletShorts',
    'singleShorts',
    'dailyVideos',
    'singleShorts',
    'gauntletShorts',
    'singleShorts',
    'dailyVideos',
    'rankedVideos',
  ];
  const idx = { singleShorts: 0, gauntletShorts: 0, dailyVideos: 0, rankedVideos: 0 };
  const totalTarget =
    buckets.singleShorts.length +
    buckets.gauntletShorts.length +
    buckets.dailyVideos.length +
    buckets.rankedVideos.length;

  let p = 0;
  while (items.length - (includeTrailer && fs.existsSync(trailerFile) ? 1 : 0) < totalTarget) {
    const key = pattern[p % pattern.length];
    p++;
    if (idx[key] < buckets[key].length) {
      items.push(buckets[key][idx[key]++]);
    } else {
      // Pull from whichever bucket still has items
      const fallback = Object.keys(buckets).find((k) => idx[k] < buckets[k].length);
      if (!fallback) break;
      items.push(buckets[fallback][idx[fallback]++]);
    }
  }

  return {
    version: 1,
    channelHandle: '@wowcosmosatlas',
    channelId: 'UCuiRtE7aN3oeKORoZPe_l6w',
    gameUrl: GAME_URL,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    summary: {
      total: items.length,
      trailer: includeTrailer && fs.existsSync(trailerFile) ? 1 : 0,
      shortSingle: buckets.singleShorts.length,
      shortGauntlet: buckets.gauntletShorts.length,
      videoDaily: buckets.dailyVideos.length,
      videoRanked: buckets.rankedVideos.length,
    },
    items,
  };
}
