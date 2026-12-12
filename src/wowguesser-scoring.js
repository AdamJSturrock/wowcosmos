// Pure game logic, deterministic PRNG, scoring math, Lore Rivals AI,
// serverless Challenge URL codec, and share-card formatting for WoWGuesser.
// Zero DOM dependencies so it runs identically in browser and Node tests.

export const DIFFICULTIES = Object.freeze({
  normal: Object.freeze({
    id: 'normal',
    label: 'Normal',
    tagline: 'Terrain + Labels · 45s',
    timerSec: 45,
    showLabels: true,
    showTerrain: true,
    allowZoom: true,
    multiplier: 1.0,
  }),
  heroic: Object.freeze({
    id: 'heroic',
    label: 'Heroic',
    tagline: 'No Labels · 30s',
    timerSec: 30,
    showLabels: false,
    showTerrain: true,
    allowZoom: true,
    multiplier: 1.0,
  }),
  mythic: Object.freeze({
    id: 'mythic',
    label: 'Mythic',
    tagline: 'Bare Outlines · 20s · No Zoom',
    timerSec: 20,
    showLabels: false,
    showTerrain: false,
    allowZoom: false,
    multiplier: 1.0,
  }),
});

export const DIFFICULTY_LIST = Object.freeze([
  DIFFICULTIES.normal,
  DIFFICULTIES.heroic,
  DIFFICULTIES.mythic,
]);

export const REGION_POOLS = Object.freeze({
  all: Object.freeze({
    id: 'all',
    label: 'All of Azeroth',
    shortLabel: 'All Realms',
    description: 'Every charted continent across Azeroth, Outland, and Draenor.',
    regions: null,
  }),
  classic: Object.freeze({
    id: 'classic',
    label: 'Classic · EK & Kalimdor',
    shortLabel: 'Classic',
    description: 'Eastern Kingdoms and Kalimdor heartlands.',
    regions: Object.freeze(['eastern-kingdoms', 'kalimdor']),
  }),
  'outland-draenor': Object.freeze({
    id: 'outland-draenor',
    label: 'Outland & Draenor',
    shortLabel: 'Outland / Draenor',
    description: 'Beyond the Dark Portal, shattered and unbroken.',
    regions: Object.freeze(['outland', 'draenor']),
  }),
  northrend: Object.freeze({
    id: 'northrend',
    label: 'Northrend',
    shortLabel: 'Northrend',
    description: 'Frozen wastes, Titan vaults, and Icecrown.',
    regions: Object.freeze(['northrend']),
  }),
  pandaria: Object.freeze({
    id: 'pandaria',
    label: 'Pandaria',
    shortLabel: 'Pandaria',
    description: 'Misty peaks, golden valleys, and ancient shrines.',
    regions: Object.freeze(['pandaria']),
  }),
  'broken-isles': Object.freeze({
    id: 'broken-isles',
    label: 'Broken Isles',
    shortLabel: 'Broken Isles',
    description: 'Ancient nightborne spires and Legion battlegrounds.',
    regions: Object.freeze(['broken-isles']),
  }),
  bfa: Object.freeze({
    id: 'bfa',
    label: 'Kul Tiras & Zandalar',
    shortLabel: 'Kul Tiras / Zandalar',
    description: 'Maritime kingdoms and golden Zandalari pyramids.',
    regions: Object.freeze(['kul-tiras', 'zandalar']),
  }),
  modern: Object.freeze({
    id: 'modern',
    label: "Dragon Isles, Khaz Algar & Quel'Thalas",
    shortLabel: 'Modern Realms',
    description: "Ancestral dragonflights, subterranean Khaz Algar, and Midnight Quel'Thalas.",
    regions: Object.freeze(['dragon-isles', 'khaz-algar', 'quelthalas']),
  }),
  capitals: Object.freeze({
    id: 'capitals',
    label: 'Capitals & Landmarks',
    shortLabel: 'Capitals',
    description: 'Great cities, fortresses, and world wonders.',
    regions: null,
    capitalsOnly: true,
  }),
});

export const REGION_POOL_LIST = Object.freeze(Object.values(REGION_POOLS));

export const LORE_RIVALS = Object.freeze([
  Object.freeze({
    id: 'brann',
    name: 'Brann Bronzebeard',
    shortName: 'Brann',
    title: "Explorers' League Founder",
    monogram: 'BB',
    accent: '#e8a849',
    specialtyRegions: Object.freeze(['northrend', 'khaz-algar', 'eastern-kingdoms', 'kalimdor']),
    baseSkill: 0.84,
    quips: Object.freeze({
      bullseye: 'Recognized that stonework from three leagues away!',
      close: 'Right in me field journal, lad!',
      far: 'Blast it, the Titan strata threw me compass off.',
      miss: 'Wait a minute... wrong continent altogether!',
    }),
  }),
  Object.freeze({
    id: 'chromie',
    name: 'Chromie',
    shortName: 'Chromie',
    title: 'Keeper of the Timeways',
    monogram: 'CH',
    accent: '#5cd6c8',
    specialtyRegions: Object.freeze(['dragon-isles', 'kalimdor', 'pandaria', 'broken-isles']),
    baseSkill: 0.87,
    quips: Object.freeze({
      bullseye: 'Oh! I was just here next Tuesday!',
      close: 'Pretty sure this timeline lines up right about here.',
      far: 'Oops, I think I remembered how this ridge looked ten thousand years ago.',
      miss: 'Wrong century AND wrong sea? Classic Bronze problem.',
    }),
  }),
  Object.freeze({
    id: 'harrison',
    name: 'Harrison Jones',
    shortName: 'Harrison',
    title: 'Relic Hunter of Azeroth',
    monogram: 'HJ',
    accent: '#e27b58',
    specialtyRegions: Object.freeze(['kalimdor', 'kul-tiras', 'zandalar', 'eastern-kingdoms']),
    baseSkill: 0.8,
    quips: Object.freeze({
      bullseye: 'X always marks the spot. Belongs in a museum.',
      close: 'Traced the coastline from an old expedition chart.',
      far: 'Too many traps, not enough landmarks.',
      miss: 'My map was upside down in the saddlebag.',
    }),
  }),
  Object.freeze({
    id: 'khadgar',
    name: 'Archmage Khadgar',
    shortName: 'Khadgar',
    title: 'Archmage of the Kirin Tor',
    monogram: 'KH',
    accent: '#b490ff',
    specialtyRegions: Object.freeze(['outland', 'draenor', 'broken-isles', 'eastern-kingdoms', 'quelthalas']),
    baseSkill: 0.85,
    quips: Object.freeze({
      bullseye: 'A straightforward scrying alignment. Elementary.',
      close: 'The ley lines hum unmistakably near this coordinate.',
      far: 'Residual fel interference distorted my crystal.',
      miss: 'Ah. That portal landed us on the wrong world entirely.',
    }),
  }),
]);

// Launch epoch for Daily Azeroth numbering (#1 = 2026-04-01 UTC).
export const DAILY_EPOCH_UTC_MS = Date.UTC(2026, 3, 1);

export const BULLSEYE_RADIUS_YARDS = 25;
export const DEFAULT_BASE_POINTS = 150;
export const DEFAULT_CONTINENT_SPAN_YARDS = 12000;

/**
 * Round a finite number to exact 0.01 precision (two decimal places).
 */
export function roundToHundredth(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Deterministic 32-bit FNV-1a string hash returning an unsigned 32-bit integer.
 */
export function hashSeed(input) {
  const str = String(input ?? '');
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Mulberry32 deterministic PRNG. Returns a function yielding floats in [0, 1).
 */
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

/**
 * Normalize a Date (or timestamp/ISO string) to a UTC YYYY-MM-DD key.
 */
export function utcDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Deterministic seed for the Daily Azeroth challenge on a given UTC date.
 */
export function dailySeedForDate(date = new Date()) {
  return hashSeed(`wowcosmos:wowguesser:daily:${utcDateKey(date)}`);
}

/**
 * Sequential daily challenge number (#1, #2, ...) for a given UTC date.
 */
export function dailyNumberForDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const dayStart = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const diffDays = Math.floor((dayStart - DAILY_EPOCH_UTC_MS) / 86400000);
  return Math.max(1, diffDays + 1);
}

/**
 * Milliseconds remaining until the next UTC midnight reset.
 */
export function msUntilNextUtcMidnight(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const nextMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
  return Math.max(0, nextMidnight - d.getTime());
}

function getNodeRegion(node) {
  return node?.region || node?.regionId || node?.continent || '';
}

function getNodeZone(node) {
  return node?.zoneId || node?.zone || node?.zoneName || '';
}

export function isCapitalOrLandmark(node) {
  if (!node) return false;
  if (node.isCapital || node.isLandmark) return true;
  const kind = String(node.kind || node.category || node.type || '').toLowerCase();
  if (['capital', 'city', 'landmark', 'wonder', 'hub', 'citadel'].includes(kind)) return true;
  if (Array.isArray(node.tags)) {
    return node.tags.some(tag => ['capital', 'city', 'landmark', 'hub', 'wonder'].includes(String(tag).toLowerCase()));
  }
  return false;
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

/**
 * Deterministically select `count` match nodes from `nodes` for a given seed and pool,
 * maximizing zone (and continent) variety before allowing repeats.
 */
export function selectMatchNodes(nodes, { seed = 1, count = 5, pool = 'all' } = {}) {
  if (!Array.isArray(nodes) || nodes.length === 0 || count <= 0) return [];

  const poolDef = REGION_POOLS[pool] || REGION_POOLS.all;
  let eligible = nodes;

  if (poolDef.capitalsOnly) {
    const caps = nodes.filter(isCapitalOrLandmark);
    if (caps.length > 0) eligible = caps;
  } else if (Array.isArray(poolDef.regions) && poolDef.regions.length > 0) {
    const allowed = new Set(poolDef.regions);
    const matching = nodes.filter(node => allowed.has(getNodeRegion(node)));
    if (matching.length > 0) eligible = matching;
  }

  const rng = mulberry32(typeof seed === 'number' ? seed : hashSeed(`${seed}:${pool}`));
  const shuffled = deterministicShuffle(eligible, rng);
  const targetCount = Math.min(count, shuffled.length);

  const selected = [];
  const usedIds = new Set();
  const usedZones = new Set();
  const usedRegions = new Set();

  // Pass 1: maximize both region and zone variety (great for multi-continent pools).
  const distinctRegions = new Set(shuffled.map(getNodeRegion).filter(Boolean));
  if (distinctRegions.size > 1) {
    for (const node of shuffled) {
      if (selected.length >= targetCount) break;
      const id = node.id ?? node.slug ?? selected.length;
      const zone = getNodeZone(node);
      const region = getNodeRegion(node);
      if (usedIds.has(id)) continue;
      if (region && usedRegions.has(region)) continue;
      if (zone && usedZones.has(zone)) continue;
      selected.push(node);
      usedIds.add(id);
      if (zone) usedZones.add(zone);
      if (region) usedRegions.add(region);
    }
  }

  // Pass 2: maximize unique zones.
  for (const node of shuffled) {
    if (selected.length >= targetCount) break;
    const id = node.id ?? node.slug ?? selected.length;
    const zone = getNodeZone(node);
    if (usedIds.has(id)) continue;
    if (zone && usedZones.has(zone)) continue;
    selected.push(node);
    usedIds.add(id);
    if (zone) usedZones.add(zone);
  }

  // Pass 3: fill any remaining slots with unused nodes from the eligible pool.
  for (const node of shuffled) {
    if (selected.length >= targetCount) break;
    const id = node.id ?? node.slug ?? selected.length;
    if (usedIds.has(id)) continue;
    selected.push(node);
    usedIds.add(id);
  }

  // Pass 4: if the pool itself had fewer than `count` nodes, fill from remaining global nodes.
  if (selected.length < count && eligible.length < nodes.length) {
    const rest = deterministicShuffle(
      nodes.filter(n => !usedIds.has(n.id ?? n.slug)),
      rng,
    );
    for (const node of rest) {
      if (selected.length >= count) break;
      selected.push(node);
      usedIds.add(node.id ?? node.slug);
    }
  }

  return selected;
}

function extractXY(pos) {
  if (!pos) return null;
  if (Array.isArray(pos) && pos.length >= 2) {
    const x = Number(pos[0]);
    const y = Number(pos[1]);
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
  }
  if (typeof pos === 'object') {
    const x = Number(pos.x ?? pos.u);
    const y = Number(pos.y ?? pos.v);
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
  }
  return null;
}

/**
 * Compute exact hundredth-precision round score for a guess against the true world position.
 */
export function calculateRoundScore({
  guessWorldPos,
  trueWorldPos,
  sameRegion,
  sameZone = false,
  basePoints = DEFAULT_BASE_POINTS,
  continentSpanYards = DEFAULT_CONTINENT_SPAN_YARDS,
} = {}) {
  const maxScore = roundToHundredth(Math.max(0, Number(basePoints) || DEFAULT_BASE_POINTS));
  const guess = extractXY(guessWorldPos);
  const truth = extractXY(trueWorldPos);

  if (!sameRegion || !guess || !truth) {
    return {
      score: 0,
      maxScore,
      distanceYards: null,
      bullseye: false,
      tier: 'miss',
    };
  }

  const span = Math.max(100, Number(continentSpanYards) || DEFAULT_CONTINENT_SPAN_YARDS);
  const rawDist = Math.hypot(guess.x - truth.x, guess.y - truth.y);
  const distanceYards = roundToHundredth(rawDist);

  if (rawDist <= BULLSEYE_RADIUS_YARDS) {
    return {
      score: maxScore,
      maxScore,
      distanceYards,
      bullseye: true,
      tier: 'bullseye',
    };
  }

  let rawScore = maxScore * Math.exp(-(rawDist - BULLSEYE_RADIUS_YARDS) / (0.14 * span));

  if (sameZone && rawDist < span * 0.45) {
    rawScore = Math.max(rawScore, maxScore * 0.15);
  }

  const score = roundToHundredth(Math.min(maxScore, Math.max(0, rawScore)));
  const ratio = maxScore > 0 ? score / maxScore : 0;

  let tier = 'far';
  if (ratio >= 0.8) tier = 'excellent';
  else if (ratio >= 0.55) tier = 'great';
  else if (ratio >= 0.3) tier = 'good';
  else if (score === 0) tier = 'miss';

  return {
    score,
    maxScore,
    distanceYards,
    bullseye: false,
    tier,
  };
}

/**
 * Deterministically simulate guesses and scores for all 4 iconic Lore Rivals on a given round.
 */
export function simulateLoreRivals(
  trueNode,
  {
    seed = 1,
    difficulty = 'normal',
    roundIndex = 0,
    basePoints,
    continentSpanYards = DEFAULT_CONTINENT_SPAN_YARDS,
    availableRegions,
  } = {},
) {
  const region = getNodeRegion(trueNode) || 'eastern-kingdoms';
  const truth = extractXY(trueNode?.worldPos || trueNode?.worldCoords || trueNode?.pos || { x: 0, y: 0 }) || { x: 0, y: 0 };
  const mapTruth = extractXY(trueNode?.mapPos || trueNode?.continentPos);
  const points = Number.isFinite(basePoints)
    ? basePoints
    : (Number.isFinite(trueNode?.basePoints) ? trueNode.basePoints : DEFAULT_BASE_POINTS);
  const span = Math.max(500, Number(continentSpanYards) || DEFAULT_CONTINENT_SPAN_YARDS);

  const diffSpread = difficulty === 'mythic' ? 1.38 : difficulty === 'heroic' ? 1.15 : 1.0;
  const fallbackRegions = Array.isArray(availableRegions) && availableRegions.length > 1
    ? availableRegions.filter(r => r !== region)
    : ['eastern-kingdoms', 'kalimdor', 'northrend', 'pandaria', 'broken-isles', 'outland'].filter(r => r !== region);

  return LORE_RIVALS.map((rival) => {
    const rng = mulberry32(hashSeed(`rival:${seed}:${roundIndex}:${difficulty}:${rival.id}`));
    const isSpecialty = rival.specialtyRegions.includes(region);
    const skill = Math.min(0.96, rival.baseSkill + (isSpecialty ? 0.09 : -0.04));

    // Small probability of missing the continent entirely (lower for specialty regions).
    const missChance = (isSpecialty ? 0.025 : 0.09) * diffSpread;
    const wrongContinent = rng() < missChance;

    if (wrongContinent) {
      const guessedRegion = fallbackRegions[Math.floor(rng() * fallbackRegions.length)] || 'kalimdor';
      return {
        rivalId: rival.id,
        name: rival.name,
        shortName: rival.shortName,
        title: rival.title,
        monogram: rival.monogram,
        accent: rival.accent,
        isSpecialty,
        region: guessedRegion,
        sameRegion: false,
        sameZone: false,
        guessWorldPos: null,
        guessMapPos: null,
        score: 0,
        maxScore: roundToHundredth(points),
        distanceYards: null,
        bullseye: false,
        tier: 'miss',
        quip: rival.quips.miss,
      };
    }

    // Skewed radial distribution: specialty rivals often land near bullseye or same zone.
    const u1 = Math.max(1e-6, rng());
    const u2 = rng();
    const angle = u2 * Math.PI * 2;

    const bullseyeChance = (isSpecialty ? 0.14 : 0.04) / diffSpread;
    let distYards;
    if (rng() < bullseyeChance) {
      distYards = 4 + rng() * (BULLSEYE_RADIUS_YARDS - 5);
    } else {
      const scale = span * (1 - skill) * 0.62 * diffSpread;
      // Exponential-like draw clamped to continent span
      distYards = Math.min(span * 0.65, BULLSEYE_RADIUS_YARDS + (-Math.log(u1)) * scale);
    }

    const dx = Math.cos(angle) * distYards;
    const dy = Math.sin(angle) * distYards;
    const guessWorldPos = {
      x: roundToHundredth(truth.x + dx),
      y: roundToHundredth(truth.y + dy),
    };

    const sameZone = distYards < span * 0.11;
    const result = calculateRoundScore({
      guessWorldPos,
      trueWorldPos: truth,
      sameRegion: true,
      sameZone,
      basePoints: points,
      continentSpanYards: span,
    });

    let guessMapPos = null;
    if (mapTruth) {
      const normDx = dx / span;
      const normDy = dy / span;
      guessMapPos = [
        Math.min(0.96, Math.max(0.04, mapTruth.x + normDx)),
        Math.min(0.96, Math.max(0.04, mapTruth.y + normDy)),
      ];
    }

    const quip = result.bullseye
      ? rival.quips.bullseye
      : result.score >= points * 0.55
        ? rival.quips.close
        : rival.quips.far;

    return {
      rivalId: rival.id,
      name: rival.name,
      shortName: rival.shortName,
      title: rival.title,
      monogram: rival.monogram,
      accent: rival.accent,
      isSpecialty,
      region,
      sameRegion: true,
      sameZone,
      guessWorldPos,
      guessMapPos,
      ...result,
      quip,
    };
  });
}

// ── Serverless Challenge URL Codec ─────────────────────────────────────────

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(token) {
  const clean = String(token || '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(padded, 'base64').toString('utf8');
}

/**
 * Encode a seeded match challenge into a compact serverless `/wowguesser/?challenge=...` URL.
 */
export function encodeChallengeUrl(
  origin = 'https://wowcosmos.com',
  {
    seed,
    difficulty = 'normal',
    pool = 'all',
    rivalScore = null,
    rivalMax = null,
    rivalName = '',
    mode,
    nodeIds,
    path = '/wowguesser/',
  } = {},
) {
  const normalizedDifficulty = DIFFICULTIES[difficulty] ? difficulty : 'normal';
  const normalizedPool = REGION_POOLS[pool] ? pool : 'all';
  const normalizedSeed = (typeof seed === 'number' && Number.isFinite(seed))
    ? (seed >>> 0)
    : hashSeed(seed ?? Date.now());

  const payload = {
    v: 1,
    s: normalizedSeed,
    d: normalizedDifficulty,
    p: normalizedPool,
  };
  if (mode === 'daily' || mode === 'streak') payload.m = mode;
  if (Array.isArray(nodeIds) && nodeIds.length >= 1 && nodeIds.length <= 5) payload.n = nodeIds;
  if (Number.isFinite(rivalScore)) payload.rs = roundToHundredth(rivalScore);
  if (Number.isFinite(rivalMax)) payload.rm = roundToHundredth(rivalMax);
  if (typeof rivalName === 'string' && rivalName.trim()) {
    payload.rn = rivalName.trim().slice(0, 32);
  }

  const token = toBase64Url(JSON.stringify(payload));
  const base = String(origin || 'https://wowcosmos.com').replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}?challenge=${token}`;
}

/**
 * Decode challenge parameters from a URL search string, full URL, or URLSearchParams.
 * Returns null if no valid challenge parameter is present.
 */
export function decodeChallengeParams(search) {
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

  if (!token || token.length > 2048) return null;

  try {
    const raw = JSON.parse(fromBase64Url(token));
    if (!raw || typeof raw !== 'object') return null;
    const seed = Number(raw.s);
    if (!Number.isFinite(seed)) return null;
    const difficulty = DIFFICULTIES[raw.d] ? raw.d : 'normal';
    const pool = REGION_POOLS[raw.p] ? raw.p : 'all';
    const mode = raw.m === 'daily' || raw.m === 'streak' ? raw.m : null;
    const nodeIds = Array.isArray(raw.n) && raw.n.length >= 1 && raw.n.length <= 5
      && raw.n.every(id => typeof id === 'string' && /^[a-zA-Z0-9_.-]{1,120}$/.test(id)) ? raw.n : null;
    return {
      seed: seed >>> 0,
      difficulty,
      pool,
      rivalScore: Number.isFinite(Number(raw.rs)) ? roundToHundredth(Number(raw.rs)) : null,
      rivalMax: Number.isFinite(Number(raw.rm)) ? roundToHundredth(Number(raw.rm)) : null,
      rivalName: typeof raw.rn === 'string' ? raw.rn.slice(0, 32) : '',
      ...(mode ? { mode } : {}),
      ...(nodeIds ? { nodeIds } : {}),
    };
  } catch {
    return null;
  }
}

// ── Share Card Formatter ───────────────────────────────────────────────────

function roundMeter(score, maxScore, bullseye) {
  if (bullseye) return '[★★★★★]';
  const ratio = maxScore > 0 ? score / maxScore : 0;
  const filled = Math.max(0, Math.min(5, Math.round(ratio * 5)));
  return `[${'★'.repeat(filled)}${'☆'.repeat(5 - filled)}]`;
}

/**
 * Format a clean, copy-ready text summary card for sharing results.
 */
export function formatShareCard({
  mode = 'classic',
  dailyNum = null,
  difficulty = 'normal',
  poolLabel = 'All of Azeroth',
  rounds = [],
  totalScore = 0,
  maxTotal = 0,
  challengeUrl = '',
} = {}) {
  const diffLabel = DIFFICULTIES[difficulty]?.label || String(difficulty || 'Normal');
  const title = mode === 'daily' && Number.isFinite(dailyNum)
    ? `WoWGuesser · Daily Azeroth #${dailyNum}`
    : mode === 'streak'
      ? `WoWGuesser · Endless Streak (${rounds.length} ${rounds.length === 1 ? 'Round' : 'Rounds'})`
      : `WoWGuesser · ${rounds.length || 5}-Round Expedition`;

  const lines = [
    `◈ ${title}`,
    `${diffLabel} · ${poolLabel}`,
    `Score: ${roundToHundredth(totalScore).toFixed(2)} / ${roundToHundredth(maxTotal).toFixed(2)}`,
    '',
  ];

  rounds.forEach((r, index) => {
    const score = roundToHundredth(r.score ?? 0);
    const maxScore = roundToHundredth(r.maxScore ?? DEFAULT_BASE_POINTS);
    const meter = roundMeter(score, maxScore, Boolean(r.bullseye));
    const dist = r.bullseye
      ? `${Math.round(r.distanceYards ?? 0)} yd · BULLSEYE`
      : Number.isFinite(r.distanceYards)
        ? `${Math.round(r.distanceYards).toLocaleString('en-US')} yd`
        : 'Wrong Continent';
    lines.push(`R${index + 1} ${meter} ${score.toFixed(2)}/${maxScore.toFixed(2)} (${dist})`);
  });

  if (challengeUrl) {
    lines.push('', `Beat my score: ${challengeUrl}`);
  } else {
    lines.push('', 'Play on WoWCosmos: https://wowcosmos.com/wowguesser/');
  }

  return lines.join('\n');
}
