/**
 * Great Dark Beyond — Warcraft Starship Progression, Talent Tree & Upgrade Forge Engine
 * Dependency-free, SSR/Node-safe ES module powering Pilot XP & Leveling (1–60),
 * Warcraft rank titles, Astral Shards currency, 3-tree starship talents,
 * and Mk I–Mk V Starship Upgrade Forge persistence.
 */

export const STORAGE_KEY = 'wowcosmos-space-progression-v1';
export const MAX_LEVEL = 60;
export const STARTER_TALENT_POINTS = 1;
export const STARTER_SHARDS = 150;
export const LEVEL_UP_TALENT_POINTS = 1;
export const LEVEL_UP_SHARDS = 200;

export const UPGRADE_COSTS = Object.freeze([120, 260, 480, 820]);
export const MK_LABELS = Object.freeze(['Mk I', 'Mk II', 'Mk III', 'Mk IV', 'Mk V']);

// ── Warcraft Pilot Rank Titles ─────────────────────────────────────────
export const RANK_TIERS = Object.freeze([
  Object.freeze({ minLevel: 1, maxLevel: 3, title: 'Astral Initiate' }),
  Object.freeze({ minLevel: 4, maxLevel: 7, title: 'Skyguard Pilot' }),
  Object.freeze({ minLevel: 8, maxLevel: 12, title: 'Starlight Vanguard' }),
  Object.freeze({ minLevel: 13, maxLevel: 19, title: 'Vindicaar Commander' }),
  Object.freeze({ minLevel: 20, maxLevel: 29, title: 'High Exarch' }),
  Object.freeze({ minLevel: 30, maxLevel: 44, title: 'Astral Archon' }),
  Object.freeze({ minLevel: 45, maxLevel: 59, title: 'Pantheon Champion' }),
  Object.freeze({ minLevel: 60, maxLevel: 60, title: 'Titanforged Admiral' }),
]);

/**
 * Smooth arcade XP curve for advancing from `level` to `level + 1`.
 * Level 1 -> 2 = 300 XP (~2–3 kills + a planetary scan).
 * Level 2 -> 3 = 450 XP, Level 3 -> 4 = 630 XP, Level 4 -> 5 = 830 XP
 * (comfortably reaches Level 3–5 inside a 5-minute flight session).
 * Returns 0 once at MAX_LEVEL (60).
 */
export function xpForLevel(level) {
  const num = Number(level);
  if (!Number.isFinite(num)) return 300;
  const lvl = Math.floor(num);
  if (lvl < 1) return 300;
  if (lvl >= MAX_LEVEL) return 0;
  const delta = lvl - 1;
  const raw = 300 + delta * 115 + Math.pow(delta, 1.62) * 32;
  return Math.round(raw / 10) * 10;
}

/**
 * Resolve Warcraft pilot rank title for a given pilot level (1–60).
 */
export function getRankTitle(level) {
  const num = Number(level);
  const clamped = Number.isFinite(num)
    ? Math.max(1, Math.min(MAX_LEVEL, Math.floor(num)))
    : 1;
  for (let i = 0; i < RANK_TIERS.length; i += 1) {
    const tier = RANK_TIERS[i];
    if (clamped >= tier.minLevel && clamped <= tier.maxLevel) {
      return tier.title;
    }
  }
  return 'Astral Initiate';
}

/**
 * Format an upgrade rank (0..4) into its Roman Mk tier label ('Mk I'..'Mk V').
 */
export function getMkLabel(rank) {
  const idx = Math.max(0, Math.min(MK_LABELS.length - 1, Math.floor(Number(rank) || 0)));
  return MK_LABELS[idx];
}

// ── 3-Tree Warcraft Starship Talent System ─────────────────────────────
export const TALENT_TREES = Object.freeze({
  gunnery: Object.freeze({
    id: 'gunnery',
    name: 'Lightforged Gunnery',
    subtitle: 'Solar cannons, seeker ordnance & Lightforged fury',
    theme: 'gold',
    accentHex: '#f5b942',
    secondaryHex: '#ff8a2b',
    talents: Object.freeze([
      Object.freeze({
        id: 'overcharged-plasma',
        treeId: 'gunnery',
        name: 'Overcharged Plasma',
        tier: 1,
        maxRank: 3,
        requiresPoints: 0,
        isCapstone: false,
        description: '+10% Primary Cannon damage per rank',
        flavor: 'Channels concentrated Argunite plasma through forward emitter coils.',
        icon: 'plasma',
      }),
      Object.freeze({
        id: 'cryo-manifolds',
        treeId: 'gunnery',
        name: 'Cryo-Vent Manifolds',
        tier: 1,
        maxRank: 3,
        requiresPoints: 0,
        isCapstone: false,
        description: '+16% faster weapon cooling per rank',
        flavor: 'Frost-rune heat exchangers purge thermal buildup between salvos.',
        icon: 'cryo',
      }),
      Object.freeze({
        id: 'seeker-swarm',
        treeId: 'gunnery',
        name: 'Seeker Swarm',
        tier: 2,
        maxRank: 2,
        requiresPoints: 2,
        isCapstone: false,
        description: '+1 homing missile per salvo & -12% missile cooldown per rank',
        flavor: 'Expands wingtip racks with synchronized Light-guided micro-missiles.',
        icon: 'missiles',
      }),
      Object.freeze({
        id: 'avatar-of-judgment',
        treeId: 'gunnery',
        name: 'Avatar of Judgment',
        tier: 3,
        maxRank: 1,
        requiresPoints: 4,
        isCapstone: true,
        description: '-25% Ultimate cooldown & +35% Ultimate damage',
        flavor: 'Calls down the unrestrained wrath of the Army of the Light.',
        icon: 'judgment',
      }),
    ]),
  }),

  astromancy: Object.freeze({
    id: 'astromancy',
    name: 'Slipstream Astromancy',
    subtitle: 'Dimensional thrust, zero-G agility & arcane phase shifts',
    theme: 'cyan',
    accentHex: '#4be4ff',
    secondaryHex: '#9d7dff',
    talents: Object.freeze([
      Object.freeze({
        id: 'dimensional-thrusters',
        treeId: 'astromancy',
        name: 'Dimensional Thrusters',
        tier: 1,
        maxRank: 3,
        requiresPoints: 0,
        isCapstone: false,
        description: '+8% Max Speed & Afterburner Boost Speed per rank',
        flavor: 'Folds local slipstream currents around the main exhaust nacelles.',
        icon: 'thrusters',
      }),
      Object.freeze({
        id: 'zerog-gyros',
        treeId: 'astromancy',
        name: 'Zero-G Gyroscopes',
        tier: 1,
        maxRank: 3,
        requiresPoints: 0,
        isCapstone: false,
        description: '+10% pitch, yaw & roll agility per rank',
        flavor: 'Arcane-balanced reaction wheels snap the hull onto bearing instantaneously.',
        icon: 'gyros',
      }),
      Object.freeze({
        id: 'ley-capacitors',
        treeId: 'astromancy',
        name: 'Ley-Core Capacitors',
        tier: 2,
        maxRank: 2,
        requiresPoints: 2,
        isCapstone: false,
        description: '+22% faster Boost energy recharge per rank',
        flavor: 'Harvests ambient Great Dark ley currents to replenish boost cells.',
        icon: 'capacitors',
      }),
      Object.freeze({
        id: 'blink-afterburner',
        treeId: 'astromancy',
        name: 'Blink Afterburner',
        tier: 3,
        maxRank: 1,
        requiresPoints: 4,
        isCapstone: true,
        description: 'Igniting Boost grants 1.0s phase evasion (60% damage reduction) & speed surge',
        flavor: 'Briefly slips the hull halfway into the Twisting Nether on ignition.',
        icon: 'blink',
      }),
    ]),
  }),

  aegis: Object.freeze({
    id: 'aegis',
    name: 'Naaru Aegis',
    subtitle: 'Crystalline armor, harmonic shields & radiant resilience',
    theme: 'emerald',
    accentHex: '#3ce8a4',
    secondaryHex: '#f5d469',
    talents: Object.freeze([
      Object.freeze({
        id: 'crystalline-plating',
        treeId: 'aegis',
        name: 'Crystalline Plating',
        tier: 1,
        maxRank: 3,
        requiresPoints: 0,
        isCapstone: false,
        description: '+12% Max Shield & Max Hull integrity per rank',
        flavor: 'Reinforces bulkheads with lattice-grown Draenei crystal armor.',
        icon: 'plating',
      }),
      Object.freeze({
        id: 'harmonic-regen',
        treeId: 'aegis',
        name: 'Harmonic Regeneration',
        tier: 1,
        maxRank: 3,
        requiresPoints: 0,
        isCapstone: false,
        description: '+18% Shield regeneration & -15% regen delay per rank',
        flavor: 'Naaru chime resonance knits fractured deflector matrices back together.',
        icon: 'harmonic',
      }),
      Object.freeze({
        id: 'conduit-mastery',
        treeId: 'aegis',
        name: 'Power Conduit Mastery',
        tier: 2,
        maxRank: 2,
        requiresPoints: 2,
        isCapstone: false,
        description: '+15% stronger WEP/ENG/SHD Power Triangle bonuses per rank',
        flavor: 'Over-tunes reactor bus relays for amplified subsystem diversion.',
        icon: 'conduit',
      }),
      Object.freeze({
        id: 'lights-bastion',
        treeId: 'aegis',
        name: "Light's Bastion",
        tier: 3,
        maxRank: 1,
        requiresPoints: 4,
        isCapstone: true,
        description: 'Fatal hull blow triggers emergency 45% Shield Restoration (60s cooldown)',
        flavor: 'At the brink of destruction, a Radiant Ward refuses to let the ship fall.',
        icon: 'bastion',
      }),
    ]),
  }),
});

// ── Starship Upgrade Forge (Mk I -> Mk V) ──────────────────────────────
export const SHIP_UPGRADES = Object.freeze({
  weapons: Object.freeze({
    id: 'weapons',
    name: 'Plasma Array',
    description: '+10% cannon & missile damage per Mk',
    maxLevel: 4,
    costs: UPGRADE_COSTS,
    mkLabels: MK_LABELS,
    accentHex: '#f5b942',
    icon: 'weapons',
  }),
  engines: Object.freeze({
    id: 'engines',
    name: 'Dimensional Drive',
    description: '+7% speed & +10% boost regen per Mk',
    maxLevel: 4,
    costs: UPGRADE_COSTS,
    mkLabels: MK_LABELS,
    accentHex: '#4be4ff',
    icon: 'engines',
  }),
  shields: Object.freeze({
    id: 'shields',
    name: 'Aegis Matrix',
    description: '+14% max shield & +12% regen per Mk',
    maxLevel: 4,
    costs: UPGRADE_COSTS,
    mkLabels: MK_LABELS,
    accentHex: '#3ce8a4',
    icon: 'shields',
  }),
  hull: Object.freeze({
    id: 'hull',
    name: 'Titanforged Hull',
    description: '+15% max hull per Mk',
    maxLevel: 4,
    costs: UPGRADE_COSTS,
    mkLabels: MK_LABELS,
    accentHex: '#e6a85c',
    icon: 'hull',
  }),
  ordnance: Object.freeze({
    id: 'ordnance',
    name: 'Seeker Rack',
    description: '-10% missile cooldown & +12% missile damage per Mk',
    maxLevel: 4,
    costs: UPGRADE_COSTS,
    mkLabels: MK_LABELS,
    accentHex: '#ff6f61',
    icon: 'ordnance',
  }),
});

// ── Internal Lookup Indexes ────────────────────────────────────────────
const TALENT_BY_ID = new Map();
const TREE_IDS = Object.keys(TALENT_TREES);
for (const treeId of TREE_IDS) {
  for (const talent of TALENT_TREES[treeId].talents) {
    TALENT_BY_ID.set(talent.id, talent);
  }
}

const UPGRADE_IDS = Object.keys(SHIP_UPGRADES);

const STAT_ALIASES = Object.freeze({
  totalKills: 'totalKills',
  kill: 'totalKills',
  kills: 'totalKills',
  totalScans: 'totalScans',
  scan: 'totalScans',
  scans: 'totalScans',
  totalBosses: 'totalBosses',
  boss: 'totalBosses',
  bosses: 'totalBosses',
  mpKills: 'mpKills',
  mpKill: 'mpKills',
  'mp-kill': 'mpKills',
  mpWins: 'mpWins',
  mpWin: 'mpWins',
  'mp-win': 'mpWins',
});

// Fallback in-memory store for SSR / Node environments without localStorage
const memoryStorage = new Map();

function resolveStorage(customStorage) {
  if (customStorage && typeof customStorage.getItem === 'function' && typeof customStorage.setItem === 'function') {
    return customStorage;
  }
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Accessing localStorage can throw SecurityError in restricted iframes/privacy modes
  }
  return {
    getItem(key) {
      return memoryStorage.has(key) ? memoryStorage.get(key) : null;
    },
    setItem(key, value) {
      memoryStorage.set(key, String(value));
    },
    removeItem(key) {
      memoryStorage.delete(key);
    },
  };
}

function round4(value) {
  return Math.round(value * 10000) / 10000;
}

function toNonNegInt(value, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.floor(n);
}

function createDefaultRawState() {
  const talents = {};
  for (const talentId of TALENT_BY_ID.keys()) {
    talents[talentId] = 0;
  }
  const upgrades = {};
  for (const upgradeId of UPGRADE_IDS) {
    upgrades[upgradeId] = 0;
  }
  return {
    level: 1,
    xp: 0,
    talentPoints: STARTER_TALENT_POINTS,
    shards: STARTER_SHARDS,
    talents,
    upgrades,
    totalKills: 0,
    totalScans: 0,
    totalBosses: 0,
    mpKills: 0,
    mpWins: 0,
  };
}

function countSpentPointsInTree(talents, treeId) {
  const tree = TALENT_TREES[treeId];
  if (!tree) return 0;
  let total = 0;
  for (const talent of tree.talents) {
    total += toNonNegInt(talents[talent.id], 0);
  }
  return total;
}

function countTotalSpentPoints(talents) {
  let total = 0;
  for (const talentId of TALENT_BY_ID.keys()) {
    total += toNonNegInt(talents[talentId], 0);
  }
  return total;
}

function sanitizeLoadedState(parsed) {
  const clean = createDefaultRawState();
  if (!parsed || typeof parsed !== 'object') return clean;

  const rawLevel = Number(parsed.level);
  clean.level = Number.isFinite(rawLevel)
    ? Math.max(1, Math.min(MAX_LEVEL, Math.floor(rawLevel)))
    : 1;

  const xpCap = xpForLevel(clean.level);
  if (clean.level >= MAX_LEVEL || xpCap <= 0) {
    clean.xp = 0;
  } else {
    clean.xp = Math.min(xpCap - 1, toNonNegInt(parsed.xp, 0));
  }

  clean.shards = toNonNegInt(parsed.shards, STARTER_SHARDS);

  if (parsed.talents && typeof parsed.talents === 'object') {
    for (const [talentId, def] of TALENT_BY_ID.entries()) {
      const rank = toNonNegInt(parsed.talents[talentId], 0);
      clean.talents[talentId] = Math.min(def.maxRank, rank);
    }
  }

  // Enforce tree tier prerequisites on loaded data (tier 1 -> tier 2 -> tier 3)
  for (const treeId of TREE_IDS) {
    const tree = TALENT_TREES[treeId];
    let spentSoFar = 0;
    for (let tier = 1; tier <= 3; tier += 1) {
      let tierAdded = 0;
      for (const talent of tree.talents) {
        if (talent.tier !== tier) continue;
        if (spentSoFar < talent.requiresPoints) {
          clean.talents[talent.id] = 0;
        } else {
          tierAdded += clean.talents[talent.id];
        }
      }
      spentSoFar += tierAdded;
    }
  }

  const spent = countTotalSpentPoints(clean.talents);
  const totalEarnedPoints = STARTER_TALENT_POINTS + (clean.level - 1) * LEVEL_UP_TALENT_POINTS;
  if (Number.isFinite(Number(parsed.talentPoints)) && Number(parsed.talentPoints) >= 0) {
    // Keep saved points if consistent, otherwise reconcile to earned - spent
    const savedPts = Math.floor(Number(parsed.talentPoints));
    clean.talentPoints = savedPts + spent <= totalEarnedPoints
      ? Math.max(savedPts, Math.max(0, totalEarnedPoints - spent))
      : Math.max(0, totalEarnedPoints - spent);
  } else {
    clean.talentPoints = Math.max(0, totalEarnedPoints - spent);
  }

  if (parsed.upgrades && typeof parsed.upgrades === 'object') {
    for (const upgradeId of UPGRADE_IDS) {
      const def = SHIP_UPGRADES[upgradeId];
      clean.upgrades[upgradeId] = Math.min(def.maxLevel, toNonNegInt(parsed.upgrades[upgradeId], 0));
    }
  }

  clean.totalKills = toNonNegInt(parsed.totalKills, 0);
  clean.totalScans = toNonNegInt(parsed.totalScans, 0);
  clean.totalBosses = toNonNegInt(parsed.totalBosses, 0);
  clean.mpKills = toNonNegInt(parsed.mpKills, 0);
  clean.mpWins = toNonNegInt(parsed.mpWins, 0);

  return clean;
}

/**
 * Create a Warcraft Starship Progression Manager backed by localStorage
 * (with automatic SSR/Node in-memory fallback).
 *
 * @param {object} [options]
 * @param {string} [options.storageKey] Optional custom storage key (defaults to STORAGE_KEY)
 * @param {Storage} [options.storage] Optional custom storage adapter
 */
export function createProgressionManager(options = {}) {
  const storageKey = typeof options.storageKey === 'string' && options.storageKey
    ? options.storageKey
    : STORAGE_KEY;
  const storage = resolveStorage(options.storage);
  const listeners = new Set();

  let state = loadState();

  function loadState() {
    try {
      const raw = storage.getItem(storageKey);
      if (!raw) return createDefaultRawState();
      return sanitizeLoadedState(JSON.parse(raw));
    } catch {
      return createDefaultRawState();
    }
  }

  function saveState() {
    try {
      storage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Swallow storage quota or security errors gracefully
    }
  }

  function notify() {
    if (listeners.size === 0) return;
    const snapshot = getState();
    for (const fn of listeners) {
      try {
        fn(snapshot);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  function getState() {
    const xpToNext = xpForLevel(state.level);
    const xpPct = xpToNext > 0
      ? Math.max(0, Math.min(1, round4(state.xp / xpToNext)))
      : 1;
    const spentTalentPoints = countTotalSpentPoints(state.talents);

    return {
      level: state.level,
      xp: state.xp,
      xpToNext,
      xpPct,
      rankTitle: getRankTitle(state.level),
      talentPoints: state.talentPoints,
      spentTalentPoints,
      shards: state.shards,
      talents: { ...state.talents },
      upgrades: { ...state.upgrades },
      totalKills: state.totalKills,
      totalScans: state.totalScans,
      totalBosses: state.totalBosses,
      mpKills: state.mpKills,
      mpWins: state.mpWins,
    };
  }

  function awardReward({ xp = 0, shards = 0, reason = '', stat = null } = {}) {
    const xpGain = Math.max(0, Math.round(Number(xp) || 0));
    const shardGain = Math.max(0, Math.round(Number(shards) || 0));

    if (shardGain > 0) {
      state.shards += shardGain;
    }

    if (typeof stat === 'string' && stat) {
      const statField = STAT_ALIASES[stat];
      if (statField) {
        state[statField] += 1;
      }
    }

    let levelsGained = 0;
    let gainedTalentPoints = 0;
    let gainedShards = 0;

    if (xpGain > 0 && state.level < MAX_LEVEL) {
      state.xp += xpGain;
      while (state.level < MAX_LEVEL) {
        const needed = xpForLevel(state.level);
        if (needed <= 0 || state.xp < needed) break;
        state.xp -= needed;
        state.level += 1;
        levelsGained += 1;
        gainedTalentPoints += LEVEL_UP_TALENT_POINTS;
        gainedShards += LEVEL_UP_SHARDS;
        state.talentPoints += LEVEL_UP_TALENT_POINTS;
        state.shards += LEVEL_UP_SHARDS;
      }
      if (state.level >= MAX_LEVEL) {
        state.level = MAX_LEVEL;
        state.xp = 0;
      }
    }

    saveState();
    notify();

    const snapshot = getState();
    return {
      leveledUp: levelsGained > 0,
      newLevel: snapshot.level,
      levelsGained,
      gainedTalentPoints,
      gainedShards,
      rankTitle: snapshot.rankTitle,
      xpAwarded: xpGain,
      shardsAwarded: shardGain,
      totalShardsGained: shardGain + gainedShards,
      reason: typeof reason === 'string' ? reason : '',
      state: snapshot,
    };
  }

  function canUnlockTalent(talentId) {
    const talent = TALENT_BY_ID.get(talentId);
    if (!talent) {
      return { ok: false, reason: 'Unknown talent.' };
    }

    const currentRank = state.talents[talentId] || 0;
    if (currentRank >= talent.maxRank) {
      return { ok: false, reason: `${talent.name} is already at maximum rank (${talent.maxRank}/${talent.maxRank}).` };
    }

    if (state.talentPoints < 1) {
      return { ok: false, reason: 'No unspent talent points available.' };
    }

    if (talent.requiresPoints > 0) {
      const treeSpent = countSpentPointsInTree(state.talents, talent.treeId);
      if (treeSpent < talent.requiresPoints) {
        const treeName = TALENT_TREES[talent.treeId].name;
        return {
          ok: false,
          reason: `Requires ${talent.requiresPoints} points in ${treeName} (${treeSpent}/${talent.requiresPoints}).`,
        };
      }
    }

    return { ok: true, reason: '' };
  }

  function spendTalentPoint(talentId) {
    const check = canUnlockTalent(talentId);
    if (!check.ok) {
      return {
        ok: false,
        rank: state.talents[talentId] || 0,
        state: getState(),
        error: check.reason,
      };
    }

    state.talents[talentId] = (state.talents[talentId] || 0) + 1;
    state.talentPoints -= 1;

    saveState();
    notify();

    return {
      ok: true,
      rank: state.talents[talentId],
      state: getState(),
      error: null,
    };
  }

  function respecTalents() {
    let refunded = 0;
    for (const talentId of TALENT_BY_ID.keys()) {
      refunded += state.talents[talentId] || 0;
      state.talents[talentId] = 0;
    }
    state.talentPoints += refunded;

    saveState();
    notify();

    return {
      ok: true,
      refundedPoints: refunded,
      state: getState(),
    };
  }

  function getUpgradeCost(upgradeId) {
    const upgrade = SHIP_UPGRADES[upgradeId];
    if (!upgrade) return null;
    const currentLevel = state.upgrades[upgradeId] || 0;
    if (currentLevel >= upgrade.maxLevel) return null;
    return upgrade.costs[currentLevel] ?? null;
  }

  function buyUpgrade(upgradeId) {
    const upgrade = SHIP_UPGRADES[upgradeId];
    if (!upgrade) {
      return {
        ok: false,
        level: 0,
        state: getState(),
        error: 'Unknown ship upgrade.',
      };
    }

    const currentLevel = state.upgrades[upgradeId] || 0;
    const cost = getUpgradeCost(upgradeId);
    if (cost === null) {
      return {
        ok: false,
        level: currentLevel,
        state: getState(),
        error: `${upgrade.name} is already at maximum tier (${getMkLabel(currentLevel)}).`,
      };
    }

    if (state.shards < cost) {
      return {
        ok: false,
        level: currentLevel,
        state: getState(),
        error: `Requires ${cost} Astral Shards (you have ${state.shards}).`,
      };
    }

    state.shards -= cost;
    state.upgrades[upgradeId] = currentLevel + 1;

    saveState();
    notify();

    return {
      ok: true,
      level: state.upgrades[upgradeId],
      mkLabel: getMkLabel(state.upgrades[upgradeId]),
      cost,
      state: getState(),
      error: null,
    };
  }

  function getModifiers() {
    const t = (id) => state.talents[id] || 0;
    const u = (id) => state.upgrades[id] || 0;

    const speedMult = round4(
      (1 + t('dimensional-thrusters') * 0.08) * (1 + u('engines') * 0.07)
    );

    return {
      cannonDamage: round4((1 + t('overcharged-plasma') * 0.10) * (1 + u('weapons') * 0.10)),
      weaponCooling: round4(1 + t('cryo-manifolds') * 0.16),
      missileDamage: round4((1 + u('weapons') * 0.10) * (1 + u('ordnance') * 0.12)),
      missileCooldown: round4((1 - t('seeker-swarm') * 0.12) * (1 - u('ordnance') * 0.10)),
      extraMissiles: t('seeker-swarm'),
      ultCooldown: round4(1 - t('avatar-of-judgment') * 0.25),
      ultDamage: round4(1 + t('avatar-of-judgment') * 0.35),
      maxSpeed: speedMult,
      boostSpeed: speedMult,
      turnRate: round4(1 + t('zerog-gyros') * 0.10),
      boostRegen: round4((1 + t('ley-capacitors') * 0.22) * (1 + u('engines') * 0.10)),
      maxShield: round4((1 + t('crystalline-plating') * 0.12) * (1 + u('shields') * 0.14)),
      maxHull: round4((1 + t('crystalline-plating') * 0.12) * (1 + u('hull') * 0.15)),
      shieldRegen: round4((1 + t('harmonic-regen') * 0.18) * (1 + u('shields') * 0.12)),
      shieldRegenDelay: round4(1 - t('harmonic-regen') * 0.15),
      powerTriangleBoost: round4(1 + t('conduit-mastery') * 0.15),
      hasBlinkBoost: t('blink-afterburner') > 0,
      hasLightsBastion: t('lights-bastion') > 0,
    };
  }

  function getTreePoints(treeId) {
    return countSpentPointsInTree(state.talents, treeId);
  }

  function resetProgress() {
    state = createDefaultRawState();
    saveState();
    notify();
    return getState();
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  return {
    getState,
    awardReward,
    canUnlockTalent,
    spendTalentPoint,
    respecTalents,
    getUpgradeCost,
    buyUpgrade,
    getModifiers,
    getTreePoints,
    resetProgress,
    subscribe,
  };
}
